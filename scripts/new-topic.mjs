#!/usr/bin/env node
// Scaffold a new topic: content JSON (rendered to its untracked HTML page) + concept stub + quiz stub + index.json entry.
//
// Usage:
//   node scripts/new-topic.mjs <topic-slug> <section>
//
// Where:
//   <topic-slug> is kebab-case and becomes the filename (<slug>.html) and
//                the topic id used by MVQuiz.init, quizzes/<slug>.json, and
//                concepts/<slug>.json.
//   <section>    is one of the 13 section titles in concepts/sections.json
//                (SECTIONS below; run with no args to list them) or a
//                short alias such as "foundations".
//
// Produces:
//   1. content/<slug>.json    — the page source: title, a TODO hero, an intro
//                               and a connections stub section. <slug>.html is
//                               rendered from it (scripts/lib/topic-shell.mjs
//                               supplies the shell), a build output git
//                               ignores, and concepts/sections.json gains the
//                               slug, which the shell needs.
//   2. concepts/<slug>.json   — one placeholder concept owning #intro.
//   3. quizzes/<slug>.json    — a one-question bank for that concept.
//   4. concepts/index.json    — append <slug> under the matching section, in
//                               the existing formatted layout, and give it a
//                               "standard" entry in `levels`. Idempotent:
//                               bails non-zero if <slug> is already listed.
//   5. topics.html             — append a draft <a class="card"> block under
//                               the matching <div class="sec"> header, in
//                               the trailing <div class="grid"> of that
//                               section. Idempotent: if a card with the same
//                               href already exists, or the section header
//                               can't be located, the scaffolder skips this
//                               step with a warning and does NOT abort the
//                               overall scaffold — the other four artifacts
//                               are still written.
//   6. README.md              — append a `- [Title](<site>/<slug>.html) — blurb`
//                               bullet under the matching `### <Section>`
//                               header. Same soft-fail / idempotent contract
//                               as step 5.
//
// Refuses to overwrite any of 1–3 if present. Safely skips steps 5 and 6 on
// unrecognized-section / malformed-markup; the user can hand-author them.
//
// Zero dependencies.

import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc } from './lib/render-doc.mjs';
import { topicPagePath } from './lib/site-files.mjs';

const __filename = fileURLToPath(import.meta.url);
const scriptsDir = dirname(__filename);
const repoRoot = resolve(scriptsDir, '..');
// Topic pages are build outputs, not files in the repository, so the README
// links each topic at the deployed site, not at a relative path.
const SITE_URL = 'https://gmadsen.github.io/Math-Visualization';

// ----- Sections: canonical name -> ordered list of existing slugs it owns.
// These match the 7 groups in AGENTS.md § "Index sections" and the blank-line
// groupings inside concepts/index.json. Order within each section determines
// where a new slug lands on append.
const SECTIONS = [
  'Logic & Foundations',
  'Algebra & homological',
  'Higher categories & toposes',
  'Analysis',
  'Probability & statistics',
  'Geometry & topology',
  'Number theory',
  'Modular forms & L-functions',
  'Algebraic geometry',
  'Combinatorics & graph theory',
  'Mathematical physics',
  'Control theory & optimization',
  'Learning theory & data science',
];

// Per-section default card color palette for the placeholder thumb. The
// authoring agent is free to swap to a different accent later; we just need a
// harmonious-by-default choice (see AGENTS.md § "Index sections" for the color
// hints in parentheses after each section name). Values are the one-letter
// suffix on `<a class="card X">` (y/b/g/p/v/c) and the matching CSS variable
// used inside the inline SVG.
const SECTION_PALETTE = new Map([
  ['Logic & Foundations',          { klass: 'b', cssVar: '--blue'   }],
  ['Algebra & homological',        { klass: 'y', cssVar: '--yellow' }],
  ['Higher categories & toposes',  { klass: 'c', cssVar: '--cyan'   }],
  ['Analysis',                     { klass: 'p', cssVar: '--pink'   }],
  ['Probability & statistics',     { klass: 'g', cssVar: '--green'  }],
  ['Geometry & topology',          { klass: 'v', cssVar: '--violet' }],
  ['Number theory',                { klass: 'y', cssVar: '--yellow' }],
  ['Modular forms & L-functions',  { klass: 'c', cssVar: '--cyan'   }],
  ['Algebraic geometry',           { klass: 'g', cssVar: '--green'  }],
  ['Mathematical physics',         { klass: 'p', cssVar: '--pink'   }],
  ['Combinatorics & graph theory', { klass: 'v', cssVar: '--violet' }],
  ['Control theory & optimization', { klass: 'p', cssVar: '--pink'  }],
  ['Learning theory & data science', { klass: 'b', cssVar: '--blue' }],
]);

// Accept shorthand aliases for convenience. Map them to the canonical name.
const SECTION_ALIASES = new Map([
  ['foundations', 'Logic & Foundations'],
  ['logic', 'Logic & Foundations'],
  ['logic-and-foundations', 'Logic & Foundations'],
  ['logic & foundations', 'Logic & Foundations'],
  ['algebra', 'Algebra & homological'],
  ['algebra-and-homological', 'Algebra & homological'],
  ['algebra & homological', 'Algebra & homological'],
  ['higher-categories', 'Higher categories & toposes'],
  ['higher-categories-and-toposes', 'Higher categories & toposes'],
  ['higher categories & toposes', 'Higher categories & toposes'],
  ['toposes', 'Higher categories & toposes'],
  ['analysis', 'Analysis'],
  ['probability', 'Probability & statistics'],
  ['probability-and-statistics', 'Probability & statistics'],
  ['probability & statistics', 'Probability & statistics'],
  ['statistics', 'Probability & statistics'],
  ['geometry', 'Geometry & topology'],
  ['geometry-topology', 'Geometry & topology'],
  ['geometry & topology', 'Geometry & topology'],
  ['number-theory', 'Number theory'],
  ['number theory', 'Number theory'],
  ['modular-forms', 'Modular forms & L-functions'],
  ['modular forms', 'Modular forms & L-functions'],
  ['modular-forms-l-functions', 'Modular forms & L-functions'],
  ['modular forms & l-functions', 'Modular forms & L-functions'],
  ['algebraic-geometry', 'Algebraic geometry'],
  ['algebraic geometry', 'Algebraic geometry'],
  ['combinatorics', 'Combinatorics & graph theory'],
  ['combinatorics-graph-theory', 'Combinatorics & graph theory'],
  ['combinatorics-and-graph-theory', 'Combinatorics & graph theory'],
  ['combinatorics & graph theory', 'Combinatorics & graph theory'],
  ['combinatorics and graph theory', 'Combinatorics & graph theory'],
  ['graph-theory', 'Combinatorics & graph theory'],
  ['mathematical-physics', 'Mathematical physics'],
  ['mathematical physics', 'Mathematical physics'],
  ['math-physics', 'Mathematical physics'],
  ['physics', 'Mathematical physics'],
  ['control', 'Control theory & optimization'],
  ['control-theory', 'Control theory & optimization'],
  ['control theory', 'Control theory & optimization'],
  ['control-theory-and-optimization', 'Control theory & optimization'],
  ['control theory & optimization', 'Control theory & optimization'],
  ['control and optimization', 'Control theory & optimization'],
  ['optimization', 'Control theory & optimization'],
  ['learning-theory-and-data-science', 'Learning theory & data science'],
  ['learning theory & data science', 'Learning theory & data science'],
  ['learning-theory', 'Learning theory & data science'],
  ['learning theory', 'Learning theory & data science'],
  ['data-science', 'Learning theory & data science'],
  ['machine-learning', 'Learning theory & data science'],
  ['ml', 'Learning theory & data science'],
]);

// concepts/index.json layout: blank-line-separated groups. The first 13
// correspond to the 13 sections in SECTIONS above; the trailing
// group is Capstones (sato-tate, bsd, modularity-and-flt, etale-cohomology…).
// Capstones are not pickable via --section: the scaffolder places a new topic
// in one of the 13 regular sections, and if the topic is also a capstone the
// authoring agent manually migrates it to the capstones group + adds an
// entry to concepts/capstones.json.
const CAPSTONES_GROUP_INDEX = 13; // 0-based, immediately after the 13 SECTIONS

function usage() {
  console.error('usage: node scripts/new-topic.mjs <topic-slug> <section>');
  console.error('  <section> is one of:');
  for (const s of SECTIONS) console.error(`    - ${s}`);
  console.error('  (aliases like "geometry", "number-theory", "algebraic-geometry" also work)');
}

// ----- Parse args -----
const argv = process.argv.slice(2);
if (argv.length < 2) {
  usage();
  process.exit(2);
}
const slug = argv[0];
const sectionArg = argv.slice(1).join(' ');

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  console.error(`new-topic: invalid slug "${slug}". Use kebab-case: lower-case, digits, hyphens.`);
  process.exit(2);
}

const sectionKey = sectionArg.toLowerCase();
const sectionName = SECTION_ALIASES.get(sectionKey)
  ?? (SECTIONS.includes(sectionArg) ? sectionArg : null);
if (!sectionName) {
  console.error(`new-topic: unknown section "${sectionArg}".`);
  usage();
  process.exit(2);
}

// ----- Target paths -----
const htmlPath = topicPagePath(repoRoot, slug);
const conceptPath = join(repoRoot, 'concepts', `${slug}.json`);
const quizPath = join(repoRoot, 'quizzes', `${slug}.json`);
const indexPath = join(repoRoot, 'concepts', 'index.json');
const topicsHtmlPath = join(repoRoot, 'topics.html');
const contentPath = join(repoRoot, 'content', `${slug}.json`);
const sectionsPath = join(repoRoot, 'concepts', 'sections.json');

// ----- Preflight: refuse to overwrite -----
for (const p of [htmlPath, contentPath, conceptPath, quizPath]) {
  if (existsSync(p)) {
    console.error(`new-topic: refusing to overwrite existing file: ${p}`);
    process.exit(1);
  }
}
if (!existsSync(indexPath)) {
  console.error(`new-topic: concepts/index.json not found at ${indexPath}`);
  process.exit(1);
}

// ----- Check slug not already registered -----
const indexRaw = readFileSync(indexPath, 'utf8');
const indexData = JSON.parse(indexRaw);
if (!Array.isArray(indexData.topics)) {
  console.error('new-topic: concepts/index.json is missing a "topics" array.');
  process.exit(1);
}
if (indexData.topics.includes(slug)) {
  console.error(`new-topic: slug "${slug}" is already registered in concepts/index.json.`);
  process.exit(1);
}

// ----- Derive human-friendly title from slug -----
function slugToTitle(s) {
  // my-new-topic -> My new topic
  const first = s[0].toUpperCase() + s.slice(1);
  return first.replace(/-/g, ' ');
}
const humanTitle = slugToTitle(slug);

// ----- Build content/<slug>.json -----
// The page shell (head, nav, TOC, quiz wiring, changelog loader) comes from
// scripts/lib/topic-shell.mjs; the content JSON holds only per-topic data.
// The scaffold is a valid page from the start: one placeholder concept owns
// the intro section, with a quiz placeholder backed by a one-question bank,
// so the full rebuild chain passes before any real content is written.
const INTRO_CONCEPT = `${slug}-intro`;
const INTRO_OPEN = `<section id="intro">
<h2>1. Intro</h2>
<!-- TODO: content goes here — prose and widgets. Each concept section ends
     with its quiz placeholder, like the one below. -->
`;
const INTRO_QUIZ = `<div class="quiz" data-concept="${INTRO_CONCEPT}"></div>`;

// Connections outro: strong-corpus topics (measure-theory, functional-analysis,
// elliptic-curves, commutative-algebra) all end with a short "where this
// leads" section, and topics that skip it read as unfinished, so every new
// page starts with the stub.
const CONNECTIONS_SECTION = `<section id="connections">
<h2>Connections</h2>

<p><!-- TODO: 1-2 sentences naming the open frontier this topic opens onto.
What is being researched? What's still hard? What surprises a beginner who
expects the area to be settled? --></p>

<ul>
<!-- TODO: 3-5 sibling topics this one feeds into / reaches back from.
Format: <li><a href="./<other-topic>.html#<anchor>">Other topic — concept</a> — one-clause why this concept matters there.</li>
-->
</ul>
</section>
`;

// The changelog footer is a build output from `git log`
// (scripts/build-changelogs.mjs); it appears once the page has commits.
const topicDoc = {
  topic: slug,
  title: humanTitle,
  hero: `<section class="hero">
  <h1>${humanTitle}</h1>
  <p class="sub"><!-- TODO: one-sentence tagline. --></p>
</section>`,
  sections: [
    { id: 'intro', blocks: [
      { type: 'raw', html: INTRO_OPEN },
      { type: 'quiz', concept: INTRO_CONCEPT, html: INTRO_QUIZ },
      { type: 'raw', html: '\n</section>\n' },
    ] },
    { id: 'connections', blocks: [{ type: 'raw', html: CONNECTIONS_SECTION }] },
  ],
};

// ----- Register the slug in concepts/sections.json -----
// The page template reads <body data-section> from this file, so the topic
// must be listed before its HTML can render. Text-level insertion keeps the
// file's existing formatting (it escapes non-ASCII, unlike JSON.stringify).
function appendToSectionsJson(raw, targetSection, newSlug) {
  const titleIdx = raw.indexOf(`"title": ${JSON.stringify(targetSection)}`);
  if (titleIdx === -1) throw new Error(`no section titled "${targetSection}"`);
  const topicsIdx = raw.indexOf('"topics": [', titleIdx);
  const closeIdx = raw.indexOf(']', topicsIdx);
  if (topicsIdx === -1 || closeIdx === -1) throw new Error('malformed topics array');
  const inner = raw.slice(topicsIdx + '"topics": ['.length, closeIdx);
  const lastLine = inner.trimEnd();
  const indent = (inner.match(/\n(\s*)"/) || [null, '        '])[1];
  const closingWs = inner.slice(lastLine.length);
  const head = raw.slice(0, topicsIdx + '"topics": ['.length);
  const body = lastLine.trim() === ''
    ? `\n${indent}"${newSlug}"`
    : `${lastLine},\n${indent}"${newSlug}"`;
  return head + body + closingWs + raw.slice(closeIdx);
}

// ----- Concept + quiz stubs -----
const conceptStub = {
  topic: slug,
  title: humanTitle,
  page: `${slug}.html`,
  concepts: [{
    id: INTRO_CONCEPT,
    title: `${humanTitle}: intro`,
    anchor: 'intro',
    prereqs: [],
    blurb: `Placeholder concept for the intro section of ${humanTitle}; replace it with the topic's first real concept.`,
  }],
};
const quizStub = {
  topic: slug,
  quizzes: {
    [INTRO_CONCEPT]: {
      title: `${humanTitle}: intro`,
      questions: [{
        type: 'mcq',
        q: 'Placeholder question: replace this bank with about three real questions.',
        choices: ['Replace me', 'Not this one'],
        answer: 0,
        explain: 'Scaffolded by scripts/new-topic.mjs.',
      }],
    },
  },
};

// ----- Update concepts/index.json idempotently, preserving its formatting -----
// The file is a JSON object with a "topics" array, laid out one slug per line
// with blank lines separating the 7 sections. We want to append the new slug
// at the end of the matching section. We do this via text-level insertion so
// the existing formatting (indentation, blank-line section gutters) is
// preserved exactly.
function appendToIndexJson(raw, targetSection, newSlug) {
  // Find the bounds of the topics array in the source text.
  const openIdx = raw.indexOf('"topics"');
  if (openIdx === -1) throw new Error('no "topics" key in index.json');
  const bracketIdx = raw.indexOf('[', openIdx);
  const closeIdx = raw.indexOf(']', bracketIdx);
  if (bracketIdx === -1 || closeIdx === -1) throw new Error('malformed topics array');

  const inner = raw.slice(bracketIdx + 1, closeIdx);
  // Split into "groups" on blank lines — these are the SECTIONS in declared
  // order, followed by the capstones group.
  const groups = inner.split(/\n\s*\n/); // each group keeps its leading/trailing whitespace
  const EXPECTED = SECTIONS.length + 1;

  // Bootstrap: when SECTIONS gains a new entry but no topic has landed there
  // yet, split() collapses the empty trailing-section gap and we see fewer
  // groups than EXPECTED. Insert empty placeholders just before the capstones
  // group (always last) so positional sectionIdx still resolves.
  if (groups.length < EXPECTED && groups.length >= 1) {
    const numMissing = EXPECTED - groups.length;
    const capstones = groups.pop();
    for (let i = 0; i < numMissing; i++) groups.push('');
    groups.push(capstones);
  }

  if (groups.length !== EXPECTED) {
    throw new Error(
      `concepts/index.json has ${groups.length} section group(s); expected ${EXPECTED} ` +
      `(${SECTIONS.length} sections + capstones). Has the layout drifted? ` +
      `Update new-topic.mjs alongside.`
    );
  }
  const sectionIdx = SECTIONS.indexOf(targetSection);
  if (sectionIdx === -1) throw new Error(`unknown section "${targetSection}"`);

  // Append a new line inside the target group. Each existing line in the
  // groups looks like:    `    "<slug>",`
  // (four-space indent, trailing comma). We match that style exactly.
  const group = groups[sectionIdx];

  // Empty (bootstrapped) group: emit a single line; the array re-join with
  // '\n\n' supplies the visual gap on either side.
  if (group === '' || group.trim() === '') {
    groups[sectionIdx] = `    "${newSlug}",`;
  } else {
    // Strip trailing newline/whitespace off this group so we can cleanly append.
    const trailingWsMatch = group.match(/\s*$/);
    const trailing = trailingWsMatch ? trailingWsMatch[0] : '';
    const groupContent = group.slice(0, group.length - trailing.length);

    // Each existing line is `    "slug",` (indent 4, trailing comma). All of
    // the SECTION groups currently end with a trailing comma (because the
    // capstones group follows them). The capstones group itself is not a
    // valid sectionIdx here, so we always append with a trailing comma.
    groups[sectionIdx] = groupContent + `\n    "${newSlug}",` + trailing;
  }

  const newInner = groups.join('\n\n');
  return addLevel(raw.slice(0, bracketIdx + 1) + newInner + raw.slice(closeIdx), newSlug);
}

// Every registered topic needs a `levels` entry (validate-concepts.mjs).
// Scaffold the default tier; NEW_TOPIC_LEVEL is printed in the next steps.
const NEW_TOPIC_LEVEL = 'standard';
function addLevel(raw, newSlug) {
  const levelsIdx = raw.indexOf('"levels": {');
  if (levelsIdx === -1) throw new Error('no "levels" map in index.json');
  const closeIdx = raw.indexOf('\n  }', levelsIdx);
  if (closeIdx === -1) throw new Error('malformed "levels" map');
  return raw.slice(0, closeIdx) + `,\n    "${newSlug}": "${NEW_TOPIC_LEVEL}"` + raw.slice(closeIdx);
}

let newIndexRaw;
try {
  newIndexRaw = appendToIndexJson(indexRaw, sectionName, slug);
} catch (e) {
  console.error(`new-topic: failed to update concepts/index.json: ${e.message}`);
  process.exit(1);
}

// ----- Insert a draft <a class="card"> into topics.html under the target
// section. Soft-fails: on any structural surprise, logs a warning and returns
// the original text so the overall scaffold still succeeds. Idempotent: if a
// card with the same href already exists in the section, returns the text
// unchanged with an explanatory note.
//
// The section headers in topics.html look like:
//
//     <div class="sec">Algebra</div>
//     <div class="grid">
//
//       <a class="card y" href="./algebra.html">
//         ...
//       </a>
//
//       ... more cards ...
//
//     </div>
//
// We locate the matching `<div class="sec">`, then the *next* `<div class="grid">`
// after it, then scan forward counting <div>/</div> depth to find the grid's
// closing `</div>`. The new card goes just before that closing tag.
//
// Returns { text, status, message } where status is one of:
//   'inserted'   — new card appended; `text` is the updated document.
//   'duplicate'  — card with this href already present; `text` === original.
//   'skipped'    — section header not found or markup unexpected; `text` === original.
function insertCardIntoTopicsHtml(raw, sectionName, newSlug, title, blurb) {
  const palette = SECTION_PALETTE.get(sectionName);
  if (!palette) {
    return { text: raw, status: 'skipped',
             message: `no palette mapping for section "${sectionName}"` };
  }

  // Section headers in topics.html HTML-escape '&' → '&amp;'. Build the exact
  // literal to search for.
  const sectionLabelHtml = sectionName.replace(/&/g, '&amp;');
  const secMarker = `<div class="sec">${sectionLabelHtml}</div>`;
  const secIdx = raw.indexOf(secMarker);
  if (secIdx === -1) {
    return { text: raw, status: 'skipped',
             message: `could not find <div class="sec">${sectionLabelHtml}</div> in topics.html` };
  }

  // Find the next `<div class="grid">` after the section header.
  const gridOpenMarker = '<div class="grid">';
  const gridOpenIdx = raw.indexOf(gridOpenMarker, secIdx);
  if (gridOpenIdx === -1) {
    return { text: raw, status: 'skipped',
             message: `could not find <div class="grid"> after section "${sectionName}"` };
  }
  // Sanity-check the grid really belongs to this section: nothing between the
  // two other than whitespace/newlines/comments should contain another `<div class="sec">`.
  const preamble = raw.slice(secIdx + secMarker.length, gridOpenIdx);
  if (/<div class="sec">/.test(preamble)) {
    return { text: raw, status: 'skipped',
             message: `no grid immediately follows section "${sectionName}"` };
  }

  // Walk forward from gridOpenIdx counting <div>/</div> to find the matching
  // closing `</div>` of the grid container. Only raw `<div` and `</div>` tokens
  // count — SVG self-closing tags never look like `<div`. We start at depth 1
  // (the grid's opening <div> itself).
  const divRe = /<div\b|<\/div>/g;
  divRe.lastIndex = gridOpenIdx + gridOpenMarker.length;
  let depth = 1;
  let gridCloseIdx = -1;
  let m;
  while ((m = divRe.exec(raw)) !== null) {
    if (m[0] === '</div>') {
      depth--;
      if (depth === 0) {
        gridCloseIdx = m.index;
        break;
      }
    } else {
      depth++;
    }
  }
  if (gridCloseIdx === -1) {
    return { text: raw, status: 'skipped',
             message: `unbalanced <div> in grid under section "${sectionName}"` };
  }

  const gridInner = raw.slice(gridOpenIdx + gridOpenMarker.length, gridCloseIdx);

  // Idempotency: if a card with this href already exists in the grid, skip.
  if (gridInner.includes(`href="./${newSlug}.html"`)) {
    return { text: raw, status: 'duplicate',
             message: `a card with href="./${newSlug}.html" already exists under "${sectionName}"` };
  }

  // Build the new card. Match neighbor indentation: cards live at 4-space
  // indent inside the grid, with inner content at 6-space indent. Use a
  // placeholder thumb (a simple outlined rounded rectangle with the section
  // color) — the authoring agent will replace it with something evocative.
  const safeTitle = escapeHtml(title);
  const safeBlurb = escapeHtml(blurb);
  const safeSection = escapeHtml(sectionName);
  const card =
`    <a class="card ${palette.klass}" href="./${newSlug}.html">
      <div class="thumb"><svg viewBox="0 0 100 80" width="90" height="74">
        <!-- TODO: replace this placeholder thumb with a motif evocative of the topic. -->
        <rect x="18" y="18" width="64" height="44" rx="6" fill="none" stroke="var(${palette.cssVar})" stroke-width="1.4"/>
        <text x="50" y="46" text-anchor="middle" font-size="10" fill="var(${palette.cssVar})" font-style="italic" font-family="serif">draft</text>
      </svg></div>
      <div class="body">
        <div class="tt">${safeTitle}</div>
        <div class="desc">${safeBlurb}</div>
        <span class="tag">${safeSection}</span>
      </div>
    </a>
`;

  // The grid's trailing-whitespace convention is: final card's `</a>` line,
  // one blank line, then the grid's closing `  </div>` at 2-space indent. We
  // want to insert our new card *before* that trailing blank/close, preserving
  // the convention. Strip the existing trailing whitespace from gridInner, add
  // the two-blank-line separator used between cards, append our card, and put
  // back a single trailing blank line.
  const trailWsMatch = gridInner.match(/[ \t]*\n?\s*$/); // everything from last non-whitespace to end
  const trail = trailWsMatch ? trailWsMatch[0] : '';
  const body = gridInner.slice(0, gridInner.length - trail.length);

  // If `body` is empty, the grid has no cards yet — emit a leading blank line
  // to match the open-grid convention and then the card.
  let newInner;
  if (body.trim() === '') {
    newInner = '\n\n' + card + '\n  ';
  } else {
    newInner = body + '\n\n\n' + card + '\n  ';
  }

  const newRaw =
    raw.slice(0, gridOpenIdx + gridOpenMarker.length) +
    newInner +
    raw.slice(gridCloseIdx);

  return { text: newRaw, status: 'inserted',
           message: `card inserted under section "${sectionName}"` };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ----- Append a `- [Title](<site>/<slug>.html) — <blurb>` bullet under the
// matching `### <Section>` header in README.md. Same soft-fail / idempotent
// contract as the topics.html card insertion.
//
// Returns { text, status, message } where status is one of:
//   'inserted'  — bullet appended.
//   'duplicate' — a bullet with this href already exists.
//   'skipped'   — section header missing or markup unexpected.
function appendBulletToReadme(raw, sectionName, newSlug, title, blurb) {
  const headerMarker = `### ${sectionName}`;
  const headerIdx = raw.indexOf(headerMarker);
  if (headerIdx === -1) {
    return { text: raw, status: 'skipped',
             message: `could not find "### ${sectionName}" in README.md` };
  }

  // Find the end of the section: the next `### ` or `## ` header, or EOF.
  const lineEnd = raw.indexOf('\n', headerIdx);
  const afterHeader = lineEnd === -1 ? raw.length : lineEnd + 1;
  const restRe = /\n(?:#{2,3}) /g;
  restRe.lastIndex = afterHeader;
  const next = restRe.exec(raw);
  const sectionEnd = next ? next.index + 1 : raw.length;
  const sectionBody = raw.slice(afterHeader, sectionEnd);

  // Idempotency: bullet already present.
  if (sectionBody.includes(`(${SITE_URL}/${newSlug}.html)`)) {
    return { text: raw, status: 'duplicate',
             message: `a bullet with (${SITE_URL}/${newSlug}.html) already exists under "${sectionName}"` };
  }

  // Trim trailing blank lines from the section body so the new bullet sits
  // flush with existing siblings, then re-add a single trailing blank.
  const trimmed = sectionBody.replace(/\n+$/, '');
  const bullet = `- [${title}](${SITE_URL}/${newSlug}.html) — ${blurb}`;
  const newBody = `${trimmed}\n${bullet}\n${next ? '\n' : ''}`;

  const newRaw = raw.slice(0, afterHeader) + newBody + raw.slice(sectionEnd);
  return { text: newRaw, status: 'inserted',
           message: `bullet appended under "${sectionName}"` };
}

// Attempt the topics.html insertion. Any surprise → warn and continue; never
// abort the overall scaffold on this step.
let topicsHtmlResult = { status: 'skipped', message: 'topics.html not present' };
let newTopicsHtmlRaw = null;
if (existsSync(topicsHtmlPath)) {
  try {
    const origTopicsHtml = readFileSync(topicsHtmlPath, 'utf8');
    const placeholderBlurb = 'Draft — fill in once the page has real content.';
    topicsHtmlResult = insertCardIntoTopicsHtml(
      origTopicsHtml, sectionName, slug, humanTitle, placeholderBlurb
    );
    if (topicsHtmlResult.status === 'inserted') {
      newTopicsHtmlRaw = topicsHtmlResult.text;
    }
  } catch (e) {
    topicsHtmlResult = { status: 'skipped',
                        message: `unexpected error: ${e.message}` };
  }
}

// Same soft-fail pattern for README.md.
const readmePath = join(repoRoot, 'README.md');
let readmeResult = { status: 'skipped', message: 'README.md not present' };
let newReadmeRaw = null;
if (existsSync(readmePath)) {
  try {
    const origReadme = readFileSync(readmePath, 'utf8');
    const placeholderBlurb = 'draft — fill in once the page has real content';
    readmeResult = appendBulletToReadme(
      origReadme, sectionName, slug, humanTitle, placeholderBlurb
    );
    if (readmeResult.status === 'inserted') {
      newReadmeRaw = readmeResult.text;
    }
  } catch (e) {
    readmeResult = { status: 'skipped',
                     message: `unexpected error: ${e.message}` };
  }
}

// Parse-check the result so we never leave a broken index.json behind.
try {
  const parsed = JSON.parse(newIndexRaw);
  if (!Array.isArray(parsed.topics) || !parsed.topics.includes(slug)) {
    throw new Error('post-edit index.json did not contain new slug');
  }
} catch (e) {
  console.error(`new-topic: post-edit index.json failed to parse: ${e.message}`);
  process.exit(1);
}

const newSectionsRaw = appendToSectionsJson(readFileSync(sectionsPath, 'utf8'), sectionName, slug);
try {
  const parsed = JSON.parse(newSectionsRaw);
  if (!parsed.sections.some((sec) => sec.topics.includes(slug))) {
    throw new Error('post-edit sections.json did not contain new slug');
  }
} catch (e) {
  console.error(`new-topic: post-edit concepts/sections.json failed to parse: ${e.message}`);
  process.exit(1);
}

// ----- Write everything -----
writeFileSync(contentPath, JSON.stringify(topicDoc, null, 2) + '\n');
writeFileSync(sectionsPath, newSectionsRaw);
writeFileSync(conceptPath, JSON.stringify(conceptStub, null, 2) + '\n');
writeFileSync(quizPath, JSON.stringify(quizStub, null, 2) + '\n');
writeFileSync(indexPath, newIndexRaw);
if (newTopicsHtmlRaw !== null) {
  writeFileSync(topicsHtmlPath, newTopicsHtmlRaw);
}
if (newReadmeRaw !== null) {
  writeFileSync(readmePath, newReadmeRaw);
}

// Render the page last: the template needs the sections.json entry written
// above (for <body data-section>).
let htmlWritten = false;
try {
  mkdirSync(dirname(htmlPath), { recursive: true });
  writeFileSync(htmlPath, await renderDoc(topicDoc));
  htmlWritten = true;
} catch (e) {
  console.error(`new-topic: could not render ${slug}.html yet: ${e.message}`);
}

// ----- Report -----
console.log(`new-topic: scaffolded "${slug}" in section "${sectionName}".`);
console.log('  wrote:');
console.log(`    content/${slug}.json   (the page's source of truth)`);
console.log(htmlWritten
  ? `    ${relative(repoRoot, htmlPath)}   (rendered from content/${slug}.json; a build output, not committed)`
  : `    ${relative(repoRoot, htmlPath)}   (NOT written — fix the error above, then run node scripts/rebuild.mjs)`);
console.log(`    concepts/${slug}.json`);
console.log(`    concepts/sections.json (appended "${slug}" under ${sectionName})`);
console.log(`    quizzes/${slug}.json`);
console.log(`    concepts/index.json  (appended "${slug}" under ${sectionName})`);
if (topicsHtmlResult.status === 'inserted') {
  console.log(`    topics.html           (card inserted under ${sectionName})`);
} else if (topicsHtmlResult.status === 'duplicate') {
  console.log(`    topics.html           (skipped — ${topicsHtmlResult.message})`);
} else {
  console.log(`    topics.html           (skipped — ${topicsHtmlResult.message})`);
}
if (readmeResult.status === 'inserted') {
  console.log(`    README.md            (bullet appended under ${sectionName})`);
} else if (readmeResult.status === 'duplicate') {
  console.log(`    README.md            (skipped — ${readmeResult.message})`);
} else {
  console.log(`    README.md            (skipped — ${readmeResult.message})`);
}
console.log('');
console.log('Next steps:');
if (topicsHtmlResult.status === 'inserted') {
  console.log(`  1. Refine the draft card in topics.html (thumb SVG, .desc copy).`);
} else {
  console.log(`  1. Add a card to topics.html under the "${sectionName}" section header`);
  console.log(`     (match the <a class="card"> shape of a neighbor).`);
}
console.log(`  2. Draft concept sections in content/${slug}.json — replace the "TODO" markers`);
console.log('     with numbered sections, widgets, and quiz placeholders like the intro\'s.');
console.log(`  3. Replace the placeholder concept "${INTRO_CONCEPT}" in concepts/${slug}.json`);
console.log(`     with real entries (id, title, anchor, prereqs, blurb) and its placeholder`);
console.log(`     question in quizzes/${slug}.json with the matching quiz banks.`);
console.log(`     The topic's level in concepts/index.json is "${NEW_TOPIC_LEVEL}"; change it if needed.`);
console.log('  4. If this is a capstone, add an entry (with "section") to concepts/capstones.json.');
console.log(`  5. Add the topic's subject codes to "topics" in concepts/subjects.json, e.g. "${slug}": ["14F"].`);
console.log('  6. Run:  node scripts/rebuild.mjs');
console.log('     (bundles + validates + audits + smoke-tests everything.) Its last step,');
console.log('     audit-doc-drift, names the hand-written concept counts in README.md and');
console.log('     PLAN.md that the new concepts changed; update them to the values it prints.');
console.log(`  7. Commit content/${slug}.json, concepts/, quizzes/${slug}.json, topics.html and README.md.`);
console.log(`     ${relative(repoRoot, htmlPath)} is a build output: git ignores it and every rebuild re-renders it.`);

// Non-fatal warning prefix on stderr for the skip case so it's visible in CI
// logs even when stdout is muted. The script still exits 0 in this case.
if (topicsHtmlResult.status === 'skipped' && topicsHtmlResult.message !== 'topics.html not present') {
  console.warn(`new-topic: warning — topics.html card insertion skipped (${topicsHtmlResult.message}); add the card by hand.`);
}
if (readmeResult.status === 'skipped' && readmeResult.message !== 'README.md not present') {
  console.warn(`new-topic: warning — README.md bullet append skipped (${readmeResult.message}); add the bullet by hand.`);
}
