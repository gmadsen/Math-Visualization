#!/usr/bin/env node
// Bundle concepts/*.json + capstones.json into a single loadable .js file, and
// write each topic page's own part of it.
//
// Why: modern browsers block fetch() of local JSON files when the host page
// is opened via file:// (no server). The notebook's README explicitly says
// double-clicking index.html should work, so pathway.html can't rely on
// fetch. A <script src="./concepts/bundle.js"> tag works from file:// and
// exposes the same data as a window global.
//
// Usage:  node scripts/build-concepts-bundle.mjs
// Output: concepts/bundle.js, the whole graph without the concepts' blurbs, for the pages that draw or search it;
//         concepts/blurbs.js, the blurbs, for the few of those pages that show one (it adds them to the graph);
//         concepts/pages/<topic>.js, what one topic page needs (lib/page-concepts.mjs);
//         concepts/pages/story-<slug>.js, what one story page needs (lib/page-concepts.mjs)
//
// Run this whenever a concepts/*.json, capstones.json, a topic's inline concept links, or a story changes.

import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { graphWithoutBlurbs, linkedConceptIds, pageConcepts, pageMigrations, storyPageConcepts } from './lib/page-concepts.mjs';
import { storiesDir, storySlugs } from './lib/site-files.mjs';
import { storyConcepts } from './lib/story-shell.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = resolve(process.env.MV_REPO_ROOT || resolve(dirname(__filename), '..'));
const conceptsDir = join(repoRoot, 'concepts');
const outPath = join(conceptsDir, 'bundle.js');
const blurbsPath = join(conceptsDir, 'blurbs.js');

const indexRaw = readFileSync(join(conceptsDir, 'index.json'), 'utf8');
const index = JSON.parse(indexRaw);

const topics = {};
for (const t of index.topics) {
  const p = join(conceptsDir, `${t}.json`);
  topics[t] = JSON.parse(readFileSync(p, 'utf8'));
}

const capstones = JSON.parse(readFileSync(join(conceptsDir, 'capstones.json'), 'utf8'));
const sections = JSON.parse(readFileSync(join(conceptsDir, 'sections.json'), 'utf8'));

// Tag vocabulary for tags.html (cross-topic theme explorer). Shipped in the
// bundle so the explorer can render under file:// without fetch().
const tagsPath = join(conceptsDir, 'tags.json');
let tags = { tags: [] };
try {
  tags = JSON.parse(readFileSync(tagsPath, 'utf8'));
} catch {
  // tags.json is optional; tags.html falls back to "no themes registered yet".
}

// Read stories once so both per-story slices and legacyFile redirect expansion
// share the exact same source of truth.
const stories = storySlugs(repoRoot);
const storyDocs = new Map();
const storyLegacyPages = {};
for (const slug of stories) {
  const raw = readFileSync(join(storiesDir(repoRoot), `${slug}.json`), 'utf8');
  const doc = JSON.parse(raw);
  storyDocs.set(slug, { raw, doc });
  if (doc && typeof doc.legacyFile === 'string' && doc.legacyFile) {
    storyLegacyPages[doc.legacyFile.replace(/^\.\//, '')] = `stories/${slug}.html`;
  }
}

// Legacy page/fragment/concept migration table (concepts/migrations.json).
// Attached to bundle.js and per-page slices only when non-empty (zero bytes
// added while empty), so js/progress.js runs migrations offline too.
let migrations = { pages: {}, fragments: {}, concepts: {} };
try {
  const parsed = JSON.parse(readFileSync(join(conceptsDir, 'migrations.json'), 'utf8'));
  if (parsed && typeof parsed === 'object') {
    migrations = {
      pages: parsed.pages || {},
      fragments: parsed.fragments || {},
      concepts: parsed.concepts || {},
    };
  }
} catch {
  // migrations.json is optional in minimal test fixtures.
}
// Include story legacyFile redirects when expanding fragment aliases onto
// canonical destination pages so bookmarks like capstone-*.html#old resolve
// after the redirect preserves #old onto stories/<slug>.html.
const effectiveMigrations = {
  pages: { ...storyLegacyPages, ...migrations.pages },
  fragments: migrations.fragments,
  concepts: migrations.concepts,
};
const bundleMigrations = {};
if (Object.keys(effectiveMigrations.concepts).length) bundleMigrations.concepts = effectiveMigrations.concepts;
if (Object.keys(effectiveMigrations.fragments).length) {
  const expanded = { ...effectiveMigrations.fragments };
  for (const [fromKey, toVal] of Object.entries(effectiveMigrations.fragments)) {
    const hashIdx = fromKey.indexOf('#');
    if (hashIdx === -1) continue;
    let srcPage = fromKey.slice(0, hashIdx).replace(/^\.\//, '');
    const seen = new Set([srcPage]);
    while (Object.prototype.hasOwnProperty.call(effectiveMigrations.pages, srcPage)) {
      const next = effectiveMigrations.pages[srcPage].replace(/^\.\//, '');
      if (!next || seen.has(next)) break;
      seen.add(next);
      srcPage = next;
    }
    const canonicalKey = `${srcPage}#${fromKey.slice(hashIdx + 1)}`;
    if (!(canonicalKey in expanded)) expanded[canonicalKey] = toVal;
  }
  bundleMigrations.fragments = expanded;
}

// Promote `levels` (topic-difficulty map) to a top-level field on the bundle
// so consumers can do __MVConcepts.levels[topicId] without reaching into
// __MVConcepts.index.levels. The map lives in concepts/index.json — this is
// the single source of truth that pathway.html and audit-starter-concepts.mjs
// both read from.
const levels = index.levels || {};

// Promote `newArc` similarly. The list lives in concepts/index.json and
// drives audit-starter-concepts.mjs's THIN-NEW pass. Meant to shrink to zero
// as the THIN-NEW backfill completes; once empty, the field can be removed
// entirely (along with the THIN-NEW pass).
const newArc = Array.isArray(index.newArc) ? index.newArc.slice() : [];

// Half of the graph's bytes are the concepts' blurbs, which most pages never show.
const { graph, blurbs } = graphWithoutBlurbs(topics);
const payload = {
  index,
  topics: graph,
  capstones,
  sections,
  tags,
  levels,
  newArc,
  ...(Object.keys(bundleMigrations).length ? { migrations: bundleMigrations } : {}),
};
const body = JSON.stringify(payload);

const js =
`// Auto-generated by scripts/build-concepts-bundle.mjs — DO NOT EDIT.
// Regenerate with:  node scripts/build-concepts-bundle.mjs
// Source of truth: concepts/index.json + each registered topic + capstones.json + sections.json.
window.__MVConcepts = ${body};
`;

writeFileSync(outPath, js);

writeFileSync(blurbsPath,
`// Auto-generated by scripts/build-concepts-bundle.mjs — DO NOT EDIT.
// Load after concepts/bundle.js: gives every concept in window.__MVConcepts its blurb.
(function (blurbs) {
  var topics = (window.__MVConcepts && window.__MVConcepts.topics) || {};
  Object.keys(topics).forEach(function (t) {
    topics[t].concepts.forEach(function (c) { c.blurb = blurbs[c.id] || ''; });
  });
})(${JSON.stringify(blurbs)});
`);

const pagesDir = join(conceptsDir, 'pages');
mkdirSync(pagesDir, { recursive: true });
const validPages = new Set(index.topics);
let pageBytes = 0;
for (const t of index.topics) {
  const linked = linkedConceptIds(readFileSync(join(repoRoot, 'content', `${t}.json`), 'utf8'));
  const slice = pageConcepts(topics, index.topics, t, linked);
  const pageMig = pageMigrations(slice, `${t}.html`, effectiveMigrations);
  if (pageMig) slice.migrations = pageMig;
  const text = '// Auto-generated by scripts/build-concepts-bundle.mjs — DO NOT EDIT.\n' +
    `window.__MVConcepts = ${JSON.stringify(slice)};\n`;
  writeFileSync(join(pagesDir, `${t}.js`), text);
  pageBytes += Buffer.byteLength(text);
}
let storyBytes = 0;
for (const slug of stories) {
  const { raw, doc } = storyDocs.get(slug);
  const linked = linkedConceptIds(raw);
  const name = storyConcepts(slug);
  validPages.add(name);
  const slice = storyPageConcepts(topics, index.topics, doc.relatedTopics, linked);
  const storyMig = pageMigrations(slice, `stories/${slug}.html`, effectiveMigrations);
  if (storyMig) slice.migrations = storyMig;
  const text = '// Auto-generated by scripts/build-concepts-bundle.mjs — DO NOT EDIT.\n' +
    `window.__MVConcepts = ${JSON.stringify(slice)};\n`;
  writeFileSync(join(pagesDir, `${name}.js`), text);
  storyBytes += Buffer.byteLength(text);
}
for (const f of readdirSync(pagesDir)) {
  if (f.endsWith('.js') && !validPages.has(f.slice(0, -3))) unlinkSync(join(pagesDir, f));
}

const topicCount = Object.keys(topics).length;
const conceptCount = Object.values(topics).reduce(
  (n, t) => n + (t.concepts?.length || 0), 0);
console.log(`wrote ${outPath} — ${topicCount} topics, ${conceptCount} concepts, ${capstones.capstones.length} capstones`);
const avgTopicKb = index.topics.length ? (pageBytes / index.topics.length / 1024).toFixed(1) : '0.0';
const avgStoryKb = stories.length ? (storyBytes / stories.length / 1024).toFixed(1) : '0.0';
console.log(`wrote ${pagesDir}/ — ${index.topics.length} topic files (${avgTopicKb} KB avg) and ${stories.length} story files (${avgStoryKb} KB avg)`);
