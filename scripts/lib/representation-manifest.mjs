// ABOUTME: Validator and live corpus-inventory derivation for widgets/representations.json (#637 item 7).
// ABOUTME: Derives widget slugs, section anchors, concept titles, and registered-vs-used counts directly from sources.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { storySlugs, topicSlugs } from './site-files.mjs';
import { walkWidgetBlocks } from './widget-instances.mjs';

export const ALLOWED_REPRESENTATION_KINDS = Object.freeze([
  'plot-frame',
  'interactive-plane',
  'multi-chart-panels',
  'cell-board',
  'coordinated-svg',
  'sphere-3d',
  'diagram-editor',
  'parametric-plot',
  'proof-scrubber',
]);

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/**
 * Derive live widget inventory directly from widgets/<slug>/schema.json, content/*.json,
 * and stories/*.json. Cleanly separates registered modules from used slugs so counts
 * never drift from reality.
 */
export function deriveWidgetInventory(repoRoot) {
  const widgetsDir = join(repoRoot, 'widgets');
  const registeredSlugs = existsSync(widgetsDir)
    ? readdirSync(widgetsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(widgetsDir, d.name, 'schema.json')))
      .map((d) => d.name)
      .sort()
    : [];

  const usageBySlug = new Map();
  let totalInstances = 0;
  let truthyBodyScriptOrMarkup = 0;

  const sources = [
    ...topicSlugs(repoRoot).map((slug) => ({ kind: 'topic', slug, path: join(repoRoot, 'content', `${slug}.json`) })),
    ...storySlugs(repoRoot).map((slug) => ({ kind: 'story', slug, path: join(repoRoot, 'stories', `${slug}.json`) })),
  ];

  for (const src of sources) {
    if (!existsSync(src.path)) continue;
    const doc = readJson(src.path);
    walkWidgetBlocks(doc, (b) => {
      if (!b.slug) return;
      totalInstances++;
      const p = b.params || {};
      if (p.bodyScript || p.bodyMarkup) truthyBodyScriptOrMarkup++;
      usageBySlug.set(b.slug, (usageBySlug.get(b.slug) || 0) + 1);
    });
  }

  const usedSlugs = [...usageBySlug.keys()].sort();
  const usedSet = new Set(usedSlugs);
  const registeredSet = new Set(registeredSlugs);
  const registeredUnusedSlugs = registeredSlugs.filter((s) => !usedSet.has(s));
  const unregisteredUsedSlugs = usedSlugs.filter((s) => !registeredSet.has(s));
  const singleUseSlugs = usedSlugs.filter((s) => usageBySlug.get(s) === 1);
  const multiUseSlugs = usedSlugs.filter((s) => usageBySlug.get(s) >= 2);

  const topSlugs = [...usageBySlug.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([slug, count]) => ({ slug, count }));

  return {
    registeredCount: registeredSlugs.length,
    usedSlugCount: usedSlugs.length,
    registeredUnusedCount: registeredUnusedSlugs.length,
    registeredUnusedSlugs,
    unregisteredUsedSlugs,
    singleUseSlugCount: singleUseSlugs.length,
    multiUseSlugCount: multiUseSlugs.length,
    totalInstances,
    truthyBodyScriptOrMarkup,
    topSlugs,
  };
}

/**
 * Collect all widget blocks in a topic JSON with their owning section ID and widgetId.
 */
function indexTopicWidgets(doc) {
  const byId = new Map();
  for (const sec of doc.sections || []) {
    walkWidgetBlocks(sec, (b) => {
      const wid = b.params?.widgetId || b.params?.id || b.id;
      if (wid) byId.set(wid, { widgetId: wid, slug: b.slug, sectionId: sec.id || '' });
    });
  }
  return byId;
}

/**
 * Validate widgets/representations.json against live content/, concepts/, and scripts/,
 * enriching every entry with derived widget slug, section anchor, and concept title.
 */
export function validateRepresentationManifest(repoRoot, manifestPath = join(repoRoot, 'widgets', 'representations.json')) {
  const errors = [];
  const enriched = [];
  const inventory = deriveWidgetInventory(repoRoot);

  if (!existsSync(manifestPath)) {
    return { entries: enriched, inventory, errors: [`manifest not found: ${manifestPath}`] };
  }

  let manifest;
  try {
    manifest = readJson(manifestPath);
  } catch (err) {
    return { entries: enriched, inventory, errors: [`invalid JSON in ${manifestPath}: ${err.message}`] };
  }

  if (!manifest || !Array.isArray(manifest.entries)) {
    return { entries: enriched, inventory, errors: ['manifest must contain an "entries" array'] };
  }

  const requiredStringFields = [
    'topic',
    'widgetId',
    'concept',
    'learningGoal',
    'representationKind',
    'expectedDecision',
    'invariant',
    'independentCheck',
  ];
  const allowedKinds = new Set(ALLOWED_REPRESENTATION_KINDS);
  const seenKeys = new Set();
  const topicWidgetCache = new Map();
  const topicConceptCache = new Map();

  for (let i = 0; i < manifest.entries.length; i++) {
    const entry = manifest.entries[i];
    const label = `entry[${i}] (${entry?.topic || '?'}/${entry?.widgetId || '?'})`;
    if (!entry || typeof entry !== 'object') {
      errors.push(`${label}: entry must be an object`);
      continue;
    }

    let missing = false;
    for (const field of requiredStringFields) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) {
        errors.push(`${label}: missing or empty required field "${field}"`);
        missing = true;
      }
    }
    if (missing) continue;

    if (!allowedKinds.has(entry.representationKind)) {
      errors.push(`${label}: unknown representationKind "${entry.representationKind}" (allowed: ${ALLOWED_REPRESENTATION_KINDS.join(', ')})`);
    }

    const key = `${entry.topic}#${entry.widgetId}`;
    if (seenKeys.has(key)) {
      errors.push(`${label}: duplicate entry for ${key}`);
    }
    seenKeys.add(key);

    if (!/^[a-z0-9-]+$/.test(entry.topic)) {
      errors.push(`${label}: invalid topic slug "${entry.topic}"`);
      continue;
    }

    // Derive widget slug & sectionId from live content/<topic>.json
    const contentPath = join(repoRoot, 'content', `${entry.topic}.json`);
    if (!existsSync(contentPath)) {
      errors.push(`${label}: topic content file content/${entry.topic}.json does not exist`);
      continue;
    }
    if (!topicWidgetCache.has(entry.topic)) {
      topicWidgetCache.set(entry.topic, indexTopicWidgets(readJson(contentPath)));
    }
    const widgetMeta = topicWidgetCache.get(entry.topic).get(entry.widgetId);
    if (!widgetMeta) {
      errors.push(`${label}: widgetId "${entry.widgetId}" not found in content/${entry.topic}.json`);
    }

    // Derive concept title & anchor from live concepts/<topic>.json
    const conceptPath = join(repoRoot, 'concepts', `${entry.topic}.json`);
    if (!existsSync(conceptPath)) {
      errors.push(`${label}: concept file concepts/${entry.topic}.json does not exist`);
      continue;
    }
    if (!topicConceptCache.has(entry.topic)) {
      const cdoc = readJson(conceptPath);
      const map = new Map();
      for (const c of cdoc.concepts || []) if (c.id) map.set(c.id, c);
      topicConceptCache.set(entry.topic, map);
    }
    const conceptMeta = topicConceptCache.get(entry.topic).get(entry.concept);
    if (!conceptMeta) {
      errors.push(`${label}: concept "${entry.concept}" not found in concepts/${entry.topic}.json`);
    }

    // Verify independentCheck is a repo-relative file inside scripts/
    const checkAbs = resolve(repoRoot, entry.independentCheck);
    const checkRel = relative(repoRoot, checkAbs);
    if (isAbsolute(entry.independentCheck) || checkRel.startsWith('..') || !checkRel.startsWith('scripts/')) {
      errors.push(`${label}: independentCheck "${entry.independentCheck}" must be a relative path under scripts/`);
    } else if (!existsSync(checkAbs) || !statSync(checkAbs).isFile()) {
      errors.push(`${label}: independentCheck "${entry.independentCheck}" does not exist on disk`);
    }

    if (widgetMeta && conceptMeta) {
      enriched.push({
        ...entry,
        derivedSlug: widgetMeta.slug,
        derivedSectionId: widgetMeta.sectionId,
        derivedConceptTitle: conceptMeta.title || '',
        derivedConceptAnchor: conceptMeta.anchor || '',
      });
    }
  }

  return { entries: enriched, inventory, errors };
}

/** Render a Markdown summary of live corpus counts and verified manifest entries. */
export function formatRepresentationMarkdown(report) {
  const inv = report.inventory;
  const lines = [
    '# Representation Manifest & Live Widget Inventory',
    '',
    `- Registered widget modules: **${inv.registeredCount}** (${inv.usedSlugCount} used in content/stories, ${inv.registeredUnusedCount} registered-but-unused)`,
    `- Used slug breakdown: **${inv.singleUseSlugCount}** single-use, **${inv.multiUseSlugCount}** multi-use (**${inv.totalInstances}** total widget instances; **${inv.truthyBodyScriptOrMarkup}** with \`bodyScript\`/\`bodyMarkup\`)`,
    `- Manifest entries verified: **${report.entries.length}** (**${report.errors.length}** error(s))`,
    '',
    '| Topic | Widget ID | Derived slug | Concept | Representation | Independent check |',
    '|---|---|---|---|---|---|',
  ];
  for (const e of report.entries) {
    lines.push(`| \`${e.topic}\` | \`${e.widgetId}\` | \`${e.derivedSlug}\` | \`${e.concept}\` | \`${e.representationKind}\` | \`${e.independentCheck}\` |`);
  }
  return lines.join('\n') + '\n';
}
