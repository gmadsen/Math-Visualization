#!/usr/bin/env node
// ABOUTME: Read-only PR change summary and topic-coupling analyzer (#637): separates authored changes from regenerated
// ABOUTME: cross-link churn, prints changed anchors/widgets/quizzes/figures, manual review paths, and fast affected checks.
//
// Usage:
//   node scripts/pr-review-summary.mjs [--base <ref>] [--head <ref>] [--preview-base <url>] [--json]
//   node scripts/pr-review-summary.mjs --working-tree [--preview-base <url>] [--json]
//   node scripts/pr-review-summary.mjs --topic-coupling [N] [--json]

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  affectedChecks,
  analyzeTopicCoupling,
  classifyChangedFiles,
  diffConceptFile,
  diffQuizBank,
  diffStoryDoc,
  diffTopicDoc,
  formatMarkdown,
  manualReviewPaths,
} from './lib/pr-review-summary.mjs';
import { storySlugs, topicSlugs } from './lib/site-files.mjs';

const __filename = fileURLToPath(import.meta.url);
const defaultRepoRoot = resolve(dirname(__filename), '..');

function git(repoRoot, args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    if (allowFail) return null;
    throw err;
  }
}

function readTextAtRef(repoRoot, ref, relPath) {
  if (!ref) {
    const abs = join(repoRoot, relPath);
    if (!existsSync(abs)) return null;
    try { return readFileSync(abs, 'utf8'); } catch { return null; }
  }
  return git(repoRoot, ['show', `${ref}:${relPath}`], { allowFail: true });
}

function readJsonAtRef(repoRoot, ref, relPath) {
  const raw = readTextAtRef(repoRoot, ref, relPath);
  if (raw === null) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

function listTreeFilesAtRef(repoRoot, ref, dirRel) {
  if (ref) {
    const out = git(repoRoot, ['ls-tree', '-r', '--name-only', ref, '--', dirRel], { allowFail: true }) || '';
    return out.split('\n').map((s) => s.trim()).filter(Boolean).sort();
  }
  const abs = join(repoRoot, dirRel);
  if (!existsSync(abs)) return [];
  const results = [];
  const walk = (sub) => {
    for (const entry of readdirSync(join(repoRoot, sub), { withFileTypes: true })) {
      const next = `${sub}/${entry.name}`;
      if (entry.isDirectory()) walk(next);
      else if (entry.isFile()) results.push(next);
    }
  };
  walk(dirRel);
  return results.sort();
}

/** Map js/figures/<name>.mjs -> matching scripts/test-*.mjs files that import or reference it. */
export function buildFigureTestMap(repoRoot) {
  const scriptsDir = join(repoRoot, 'scripts');
  const map = new Map();
  if (!existsSync(scriptsDir)) return map;
  for (const f of readdirSync(scriptsDir).filter((n) => /^test-.*\.mjs$/.test(n)).sort()) {
    const src = readFileSync(join(scriptsDir, f), 'utf8');
    for (const m of src.matchAll(/js\/figures\/([a-z0-9-]+\.mjs)/g)) {
      const fig = `js/figures/${m[1]}`;
      if (!map.has(fig)) map.set(fig, []);
      const list = map.get(fig);
      if (!list.includes(f)) list.push(f);
    }
  }
  return map;
}

/**
 * Resolve changed `js/figures/*.mjs` modules and `widgets/<slug>/*` renderers
 * back to the topic and story widget instances that host them at `ref`
 * (or from the working tree when `ref === null`).
 */
export function resolveAffectedInstances(repoRoot, buckets, ref = null) {
  if (!buckets.figures.length && !buckets.widgets.length) return [];

  // 1. Transitive import closure over js/figures/*.mjs at `ref` (file -> triggering changed file)
  const affectedFigFiles = new Map();
  for (const fig of buckets.figures) affectedFigFiles.set(fig, fig);

  if (affectedFigFiles.size) {
    const figSources = new Map();
    for (const rel of listTreeFilesAtRef(repoRoot, ref, 'js/figures').filter((f) => /^js\/figures\/[^/]+\.mjs$/.test(f))) {
      const src = readTextAtRef(repoRoot, ref, rel);
      if (src !== null) figSources.set(rel, src);
    }
    let grew = true;
    while (grew) {
      grew = false;
      for (const [rel, src] of figSources) {
        if (affectedFigFiles.has(rel)) continue;
        for (const m of src.matchAll(/from\s+['"]\.\/([a-z0-9-]+\.mjs)['"]/g)) {
          const dep = `js/figures/${m[1]}`;
          if (affectedFigFiles.has(dep)) {
            affectedFigFiles.set(rel, affectedFigFiles.get(dep));
            grew = true;
            break;
          }
        }
      }
    }
  }

  const affectedFigNames = new Map();
  for (const [rel, via] of affectedFigFiles) {
    const name = rel.slice('js/figures/'.length, -'.mjs'.length);
    affectedFigNames.set(name, via);
  }

  // 2. Map changed widgets/<slug>/* (excluding _shared), widgets/_shared/* consumers,
  //    AND widget renderers referencing affected figures at `ref` -> via
  const affectedWidgetSlugs = new Map();
  const affectedSharedHelpers = new Map();
  for (const wPath of buckets.widgets) {
    const slug = wPath.split('/')[1];
    if (!slug) continue;
    if (slug === '_shared') {
      const file = wPath.slice('widgets/_shared/'.length);
      if (file) affectedSharedHelpers.set(file, wPath);
    } else if (!affectedWidgetSlugs.has(slug)) {
      affectedWidgetSlugs.set(slug, wPath);
    }
  }
  // Transitive closure inside widgets/_shared/*.mjs
  if (affectedSharedHelpers.size) {
    const sharedSources = new Map();
    for (const rel of listTreeFilesAtRef(repoRoot, ref, 'widgets/_shared').filter((f) => f.endsWith('.mjs'))) {
      const src = readTextAtRef(repoRoot, ref, rel);
      if (src !== null) sharedSources.set(rel.slice('widgets/_shared/'.length), src);
    }
    let grew = true;
    while (grew) {
      grew = false;
      for (const [file, src] of sharedSources) {
        if (affectedSharedHelpers.has(file)) continue;
        for (const m of src.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)) {
          if (affectedSharedHelpers.has(m[1])) {
            affectedSharedHelpers.set(file, affectedSharedHelpers.get(m[1]));
            grew = true;
            break;
          }
        }
      }
    }
  }
  if (affectedFigFiles.size || affectedSharedHelpers.size) {
    for (const idxRel of listTreeFilesAtRef(repoRoot, ref, 'widgets').filter((f) => /^widgets\/[^/]+\/index\.mjs$/.test(f))) {
      const slug = idxRel.split('/')[1];
      if (!slug || slug === '_shared' || affectedWidgetSlugs.has(slug)) continue;
      const src = readTextAtRef(repoRoot, ref, idxRel);
      if (src === null) continue;
      for (const m of src.matchAll(/from\s+['"]\.\.\/_shared\/([^'"]+)['"]/g)) {
        if (affectedSharedHelpers.has(m[1])) {
          affectedWidgetSlugs.set(slug, affectedSharedHelpers.get(m[1]));
          break;
        }
      }
      if (affectedWidgetSlugs.has(slug)) continue;
      for (const m of src.matchAll(/js\/figures\/([a-z0-9-]+\.mjs)/g)) {
        const dep = `js/figures/${m[1]}`;
        if (affectedFigFiles.has(dep)) {
          affectedWidgetSlugs.set(slug, affectedFigFiles.get(dep));
          break;
        }
      }
      if (affectedWidgetSlugs.has(slug)) continue;
      for (const m of src.matchAll(/data-figure=["']([a-z0-9-]+)["']/g)) {
        if (affectedFigNames.has(m[1])) {
          affectedWidgetSlugs.set(slug, affectedFigNames.get(m[1]));
          break;
        }
      }
    }
  }

  if (!affectedWidgetSlugs.size && !affectedFigNames.size) return [];

  // 3. Walk topic and story docs at `ref` to locate matching widget instances
  const instances = [];
  const scanDoc = (kind, slug, doc) => {
    if (!doc || !Array.isArray(doc.sections)) return;
    for (const sec of doc.sections) {
      for (const b of sec.blocks || []) {
        if (!b || b.type !== 'widget') continue;
        const p = b.params || {};
        const figName = typeof p.figure === 'string' && p.figure
          ? p.figure
          : (JSON.stringify(p).match(/data-figure=\\?"([a-z0-9-]+)\\?"/) || [])[1] || null;
        const via = (b.slug && affectedWidgetSlugs.get(b.slug))
          || (figName && affectedFigNames.get(figName))
          || null;
        if (!via) continue;
        const widgetId = String(p.widgetId || b.id || `${b.slug || 'widget'}@${sec.id}`);
        instances.push({
          kind,
          slug,
          title: doc.title || slug,
          sectionId: sec.id,
          widgetId,
          widgetSlug: b.slug || null,
          figure: figName,
          via,
        });
      }
    }
  };

  const topicFiles = ref
    ? listTreeFilesAtRef(repoRoot, ref, 'content').filter((f) => /^content\/[^/]+\.json$/.test(f))
    : (existsSync(join(repoRoot, 'content')) ? topicSlugs(repoRoot).map((s) => `content/${s}.json`) : []);
  for (const rel of topicFiles) {
    const slug = rel.slice('content/'.length, -'.json'.length);
    scanDoc('topic', slug, readJsonAtRef(repoRoot, ref, rel));
  }

  const storyFiles = ref
    ? listTreeFilesAtRef(repoRoot, ref, 'stories').filter((f) => /^stories\/[^/]+\.json$/.test(f) && f !== 'stories/schema.json')
    : storySlugs(repoRoot).map((s) => `stories/${s}.json`);
  for (const rel of storyFiles) {
    const slug = rel.slice('stories/'.length, -'.json'.length);
    scanDoc('story', slug, readJsonAtRef(repoRoot, ref, rel));
  }

  return instances;
}

/** Build a structured summary for a git diff range or working tree in `repoRoot`. */
export function summarizeRepoDiff(repoRoot, { base = null, head = null, workingTree = false } = {}) {
  let effectiveBase = base;
  let effectiveHead = head;
  let rangeLabel = '';
  let changedFiles = [];

  if (workingTree) {
    effectiveBase = 'HEAD';
    effectiveHead = null;
    rangeLabel = 'HEAD..working-tree';
    const tracked = git(repoRoot, ['diff', '--name-only', 'HEAD'], { allowFail: true }) || '';
    const untracked = git(repoRoot, ['ls-files', '--others', '--exclude-standard'], { allowFail: true }) || '';
    changedFiles = [...new Set([...tracked.split('\n'), ...untracked.split('\n')].map((s) => s.trim()).filter(Boolean))].sort();
  } else {
    if (!effectiveBase) {
      effectiveBase = git(repoRoot, ['rev-parse', '--verify', 'origin/main'], { allowFail: true })
        ? 'origin/main'
        : 'HEAD~1';
    }
    if (!effectiveHead) effectiveHead = 'HEAD';
    const mergeBase = (git(repoRoot, ['merge-base', effectiveBase, effectiveHead], { allowFail: true }) || effectiveBase).trim();
    effectiveBase = mergeBase;
    rangeLabel = `${base || 'origin/main'}...${effectiveHead}`;
    const out = git(repoRoot, ['diff', '--name-only', `${mergeBase}..${effectiveHead}`]);
    changedFiles = out.split('\n').map((s) => s.trim()).filter(Boolean).sort();
  }

  const buckets = classifyChangedFiles(changedFiles);

  const topicDiffs = buckets.topics.map((rel) => {
    const slug = rel.slice('content/'.length, -'.json'.length);
    return diffTopicDoc(slug, readJsonAtRef(repoRoot, effectiveBase, rel), readJsonAtRef(repoRoot, effectiveHead, rel));
  });

  const storyDiffs = buckets.stories.map((rel) => {
    const slug = rel.slice('stories/'.length, -'.json'.length);
    return diffStoryDoc(slug, readJsonAtRef(repoRoot, effectiveBase, rel), readJsonAtRef(repoRoot, effectiveHead, rel));
  });

  const quizDiffs = buckets.quizzes
    .map((rel) => {
      const slug = rel.slice('quizzes/'.length, -'.json'.length);
      return diffQuizBank(slug, readJsonAtRef(repoRoot, effectiveBase, rel), readJsonAtRef(repoRoot, effectiveHead, rel));
    })
    .filter((q) => q.changes.length > 0);

  const conceptDiffs = buckets.concepts
    .map((rel) => {
      const slug = rel.slice('concepts/'.length, -'.json'.length);
      return diffConceptFile(slug, readJsonAtRef(repoRoot, effectiveBase, rel), readJsonAtRef(repoRoot, effectiveHead, rel));
    })
    .filter((c) => c.changes.length > 0);

  const affectedInstances = resolveAffectedInstances(repoRoot, buckets, effectiveHead);

  return {
    rangeLabel,
    totalFiles: changedFiles.length,
    changedFiles,
    buckets,
    topicDiffs,
    storyDiffs,
    quizDiffs,
    conceptDiffs,
    affectedInstances,
  };
}

/** Measure out-of-topic coupling across the last `limit` commits touching content/*.json. */
export function measureRepoTopicCoupling(repoRoot, limit = 100) {
  const raw = git(repoRoot, [
    'log',
    '-n', String(limit),
    '--no-merges',
    '--format=%x00%H%x09%s',
    '--name-only',
    '--',
    'content',
  ]);
  const hashes = raw.split('\0').slice(1).map((rec) => {
    const [header] = rec.split('\n');
    const [hash, ...subj] = header.split('\t');
    return { hash, subject: subj.join('\t') };
  });

  // Fetch the full file list for each of those commits (not restricted to content/).
  const commits = [];
  for (const { hash, subject } of hashes) {
    const filesOut = git(repoRoot, ['diff-tree', '--no-commit-id', '--name-only', '-r', hash], { allowFail: true }) || '';
    const files = filesOut.split('\n').map((s) => s.trim()).filter(Boolean);
    commits.push({ hash, subject, files });
  }
  return analyzeTopicCoupling(commits);
}

function parseArgs(argv) {
  const opts = { base: null, head: null, workingTree: false, json: false, previewBase: '', topicCoupling: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') opts.base = argv[++i];
    else if (a === '--head') opts.head = argv[++i];
    else if (a === '--working-tree') opts.workingTree = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--preview-base') opts.previewBase = argv[++i] || '';
    else if (a === '--topic-coupling') {
      const next = argv[i + 1];
      if (next && /^\d+$/.test(next)) { opts.topicCoupling = Number(next); i++; }
      else opts.topicCoupling = 100;
    } else if (a === '-h' || a === '--help') {
      console.log(
        'Usage:\n' +
        '  node scripts/pr-review-summary.mjs [--base <ref>] [--head <ref>] [--preview-base <url>] [--json]\n' +
        '  node scripts/pr-review-summary.mjs --working-tree [--preview-base <url>] [--json]\n' +
        '  node scripts/pr-review-summary.mjs --topic-coupling [N] [--json]',
      );
      process.exit(0);
    } else {
      console.error(`pr-review-summary: unknown argument "${a}"`);
      process.exit(2);
    }
  }
  return opts;
}

if (process.argv[1] && resolve(process.argv[1]) === __filename) {
  const repoRoot = process.env.MV_REPO_ROOT ? resolve(process.env.MV_REPO_ROOT) : defaultRepoRoot;
  const opts = parseArgs(process.argv.slice(2));

  if (opts.topicCoupling !== null) {
    const report = measureRepoTopicCoupling(repoRoot, opts.topicCoupling);
    if (opts.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`Topic-change coupling across last ${report.topicCommits} topic commit(s):`);
      console.log(`  - Isolated to content/concepts/quizzes: ${report.isolatedCommits} (${(100 - report.coupledPct).toFixed(1)}%)`);
      console.log(`  - Touched files outside topic:          ${report.coupledCommits} (${report.coupledPct.toFixed(1)}%)`);
      if (report.topExternalAreas.length) {
        console.log('  - Top external areas touched:');
        for (const { area, count, pct } of report.topExternalAreas.slice(0, 12)) {
          console.log(`      ${area.padEnd(28)} ${String(count).padStart(4)} commit(s) (${pct}%)`);
        }
      }
    }
    process.exit(0);
  }

  const summary = summarizeRepoDiff(repoRoot, opts);
  const figureTestsByModule = buildFigureTestMap(repoRoot);
  if (opts.json) {
    const checks = affectedChecks(summary, { figureTestsByModule });
    const reviewPaths = manualReviewPaths(summary, { previewBase: opts.previewBase });
    console.log(JSON.stringify({ ...summary, reviewPaths, checks }, null, 2));
  } else {
    process.stdout.write(formatMarkdown(summary, {
      rangeLabel: summary.rangeLabel,
      previewBase: opts.previewBase,
      figureTestsByModule,
    }));
  }
}
