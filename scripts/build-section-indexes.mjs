#!/usr/bin/env node
// Write what follows from the fields on topics.html:
//
//   - sections/<slug>.html, one per field: a redirect to topics.html#<field id>.
//     They were one-field topic lists; nothing links to them any more, and
//     bookmarks and links from outside still arrive at them.
//
//   - the home page's fields index in index.html (one link per field into
//     topics.html#<section id>, with its topic count and accent colour),
//     between the fences
//       <!-- section-links-auto-begin --> ... <!-- section-links-auto-end -->
//
// Mirrors the file-level style of scripts/audit-callbacks.mjs. Zero dependencies.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(__filename), '..');
const topicsPath = join(repoRoot, 'topics.html');
const indexPath = join(repoRoot, 'index.html');
const sectionsDir = join(repoRoot, 'sections');

// --fix writes; default mode compares desired vs on-disk bytes and exits 1
// on drift. CI (`rebuild.mjs --no-fix`) must stay read-only so committed
// section-index drift surfaces as a build failure rather than being silently
// regenerated and passing.
const FIX = process.argv.includes('--fix');
const driftedFiles = [];

// ----- Each field's id and colour, by display title (concepts/sections.json) -----
const sectionsJsonPath = join(repoRoot, 'concepts', 'sections.json');
const SECTION_COLORS = Object.create(null);
const SECTION_IDS = Object.create(null);
{
  let data;
  try {
    data = JSON.parse(readFileSync(sectionsJsonPath, 'utf8'));
  } catch (e) {
    console.error(
      `build-section-indexes: failed to read concepts/sections.json — ${e.message}.\n` +
      `  Run \`node scripts/validate-schema.mjs\` first for a schema-aware error.`
    );
    process.exit(1);
  }
  for (const sec of data.sections || []) {
    if (sec && sec.title) {
      SECTION_COLORS[sec.title] = sec.color || 'b';
      SECTION_IDS[sec.title] = sec.id;
    }
  }
}

// ----- Utilities -----
function slugify(title) {
  // "Geometry & topology" -> "geometry-and-topology"
  // "Modular forms & L-functions" -> "modular-forms-and-l-functions"
  return title
    .toLowerCase()
    .replace(/&amp;/g, 'and')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function decodeEntities(s) {
  // Minimal: we only need &amp; for display titles in topics.html (e.g. "Geometry &amp; topology").
  return s.replace(/&amp;/g, '&');
}

// ----- Parse topics.html into sections{title, cardCount} -----
const topicsHtml = readFileSync(topicsPath, 'utf8');

// Collect all `.sec` headers and their absolute offsets.
const secRe = /<div class="sec">([\s\S]*?)<\/div>/g;
const secHeaders = [];
let m;
while ((m = secRe.exec(topicsHtml)) !== null) {
  secHeaders.push({ title: decodeEntities(m[1].trim()), start: m.index, headerEnd: m.index + m[0].length });
}

if (secHeaders.length === 0) {
  console.error('FAIL: no <div class="sec"> headers found in topics.html');
  process.exit(1);
}

// For each section, the associated cards live inside the very next
// <div class="grid">…</div> block. That grid is closed by the next </div>
// at its own nesting level. Because cards are built with <a>…</a> (not <div>),
// the first top-level </div> after the opening <div class="grid"> closes it.
function extractGridBlock(html, afterOffset) {
  const openRe = /<div class="grid">/g;
  openRe.lastIndex = afterOffset;
  const om = openRe.exec(html);
  if (!om) return null;
  const gridInnerStart = om.index + om[0].length;

  // Walk forward counting nested <div>…</div>. Cards use <a class="card …">,
  // but their internal .thumb/.body are <div>s — so a naive first-</div> scan
  // would close too early. Track depth across <div> opens and closes.
  let depth = 1;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = gridInnerStart;
  let gridInnerEnd = -1;
  let gridBlockEnd = -1;
  let t;
  while ((t = tagRe.exec(html)) !== null) {
    if (t[0].startsWith('</')) {
      depth--;
      if (depth === 0) {
        gridInnerEnd = t.index;
        gridBlockEnd = t.index + t[0].length;
        break;
      }
    } else {
      depth++;
    }
  }
  if (gridInnerEnd === -1) return null;
  return {
    gridOpenStart: om.index,
    gridInnerStart,
    gridInnerEnd,
    gridBlockEnd,
    innerHtml: html.slice(gridInnerStart, gridInnerEnd),
  };
}

// Count cards in a grid by <a class="card …"> occurrences.
function countCards(innerHtml) {
  const cre = /<a\s+class="card\b/g;
  let n = 0;
  while (cre.exec(innerHtml) !== null) n++;
  return n;
}

const parsedSections = secHeaders.map((h, i) => {
  const next = secHeaders[i + 1];
  const searchFrom = h.headerEnd;
  const grid = extractGridBlock(topicsHtml, searchFrom);
  if (!grid) return { ...h, cardCount: 0, empty: true };
  // Sanity: grid must start before the next `.sec` header.
  if (next && grid.gridOpenStart >= next.start) {
    return { ...h, cardCount: 0, empty: true };
  }
  return {
    ...h,
    cardCount: countCards(grid.innerHtml),
    empty: countCards(grid.innerHtml) === 0,
  };
});

// ----- Build each sections/<slug>.html -----
mkdirSync(sectionsDir, { recursive: true });

const summary = [];
const emptySections = [];

for (const sec of parsedSections) {
  const slug = slugify(sec.title);
  // Relative, so it works from file:// and under any base path; the link is
  // for a browser that does not follow it.
  const to = `../topics.html#${SECTION_IDS[sec.title] || slug}`;
  const title = sec.title.replace(/&/g, '&amp;');
  const out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta http-equiv="refresh" content="0; url=${to}">
<title>${title} · Interactive Mathematics Notebook</title>
</head>
<body>
<p>${title} is now on the All topics page: <a href="${to}">${title}</a>.</p>
</body>
</html>
`;

  const outPath = join(sectionsDir, `${slug}.html`);
  const existing = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null;
  if (existing !== out) {
    if (FIX) {
      writeFileSync(outPath, out);
    } else {
      driftedFiles.push(`sections/${slug}.html`);
    }
  }

  summary.push({ slug, title: sec.title, cardCount: sec.cardCount, path: outPath });
  if (sec.empty) emptySections.push(sec.title);
}

// ----- The home page's fields index, in index.html -----
// One link per field: name, topic count, and the field's accent colour (a
// c-<letter> class index.html styles). Each opens that field on topics.html
// (topics.html#<section id>, where js/topics-page.js groups it by level).
// Regenerated whole between the fences, so the counts follow topics.html.
const fieldsHtml = [
  '<!-- section-links-auto-begin -->',
  '      <ul class="fields">',
  ...summary.map(
    (s) =>
      `        <li class="c-${SECTION_COLORS[s.title] || 'b'}"><a href="./topics.html#${SECTION_IDS[s.title] || s.slug}">` +
      `<span class="f-name">${s.title.replace(/&/g, '&amp;')}</span> ` +
      `<span class="f-count">${s.cardCount} ${s.cardCount === 1 ? 'topic' : 'topics'}</span></a></li>`
  ),
  '      </ul>',
  '      <!-- section-links-auto-end -->',
].join('\n');

const indexHtml = readFileSync(indexPath, 'utf8');
const fenceRe = /<!-- section-links-auto-begin -->[\s\S]*?<!-- section-links-auto-end -->/;
if (!fenceRe.test(indexHtml)) {
  console.error('FAIL: index.html has no <!-- section-links-auto-begin/end --> fences for the fields index');
  process.exit(1);
}
const newIndex = indexHtml.replace(fenceRe, fieldsHtml);

if (newIndex !== indexHtml) {
  if (FIX) {
    writeFileSync(indexPath, newIndex);
  } else {
    driftedFiles.push('index.html');
  }
}

// ----- Summary -----
const totalCards = summary.reduce((a, s) => a + s.cardCount, 0);
const verb = FIX ? 'wrote' : 'checked';
console.log(`build-section-indexes: ${verb} ${summary.length} page(s), ${totalCards} card(s) distributed`);
for (const s of summary) {
  console.log(`  - sections/${s.slug}.html  (${s.cardCount} card${s.cardCount === 1 ? '' : 's'}) — ${s.title}`);
}
if (emptySections.length > 0) {
  console.log(`  empty sections: ${emptySections.join(', ')}`);
} else {
  console.log('  no empty sections.');
}
console.log(`  index.html: fields index ${FIX ? 'refreshed' : 'compared'}.`);

if (driftedFiles.length > 0) {
  console.error(
    `\nbuild-section-indexes: ${driftedFiles.length} file(s) drifted from desired bytes:`
  );
  for (const f of driftedFiles) console.error(`  - ${f}`);
  console.error('Re-run with --fix to apply.');
  process.exit(1);
}

process.exit(0);
