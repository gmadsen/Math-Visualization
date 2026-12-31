#!/usr/bin/env node
// Smoke test for topic HTML pages.
//
// For every page at the site root, topic and hand-written (minus index/pathway), checks:
//   - <title> present and non-empty
//   - a link home to ./index.html naming the Notebook
//   - KaTeX CSS + auto-render JS included
//   - js/progress.js included (mastery store)
//   - If the page has <div class="quiz" data-concept="..."> placeholders:
//       * js/quiz.js included
//       * quizzes/<topic>.js (the page's own quiz bundle) included
//       * MVQuiz.init('<topic>') called
//       * quizzes/<topic>.json bank exists on disk
//       * every placeholder's data-concept resolves to a key in the bank
//       * every key in the bank has a placeholder (a quiz left out of the page
//         can never be answered, so its concept can never be mastered)
//   - Widget count (<svg> or class="widget") > 0 on content pages
//   - Quiz bank exists but page has no placeholders → warning (orphan bank)
//
// Exit 0 if clean, 1 if any error. Warnings never flip the exit code.
//
// Zero dependencies: parses with regex + string checks, runs from stock node.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContentModel } from './lib/content-model.mjs';
import { allPages } from './lib/site-files.mjs';
import { STORY_BASE_PATH, storyChangelog } from './lib/story-shell.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(__filename), '..');

// Pages we don't smoke-test the same way (index is the search-first home, topics the card grid, pathway is the DAG,
// gallery and widgets are filled at runtime: gallery from gallery/*.js, widgets is the catalog page populated at runtime from widgets/bundle.js,
// mindmap is the free-explore concept-graph view).
const SPECIAL = new Set(['index.html', 'topics.html', 'pathway.html', 'gallery.html', 'widgets.html', 'mindmap.html', 'tags.html', 'search.html', 'updates.html', 'whos-who.html', 'open-problems.html', 'counterexamples.html']);

const errors = []; // [{ page, msg }]
const warnings = [];
const perPage = new Map(); // page -> { checks: [{ok,msg}], widgets }

const push = (arr, page, msg) => arr.push({ page, msg });

function read(path) {
  try { return readFileSync(path, 'utf8'); }
  catch (e) { return null; }
}

function hasKatexCss(html) {
  return /<link[^>]+href="[^"]*katex[^"]*\.css"/i.test(html);
}
function hasKatexJs(html) {
  return /<script[^>]+src="[^"]*katex[^"]*\.js"/i.test(html)
      && /auto-render/i.test(html);
}
function hasProgressJs(html) {
  return /<script[^>]+src="\.?\/?js\/progress\.js"/i.test(html);
}
function hasQuizJs(html) {
  return /<script[^>]+src="\.?\/?js\/quiz\.js"/i.test(html);
}
function hasQuizBundle(html, topic) {
  return html.includes(`<script src="./quizzes/${topic}.js"></script>`);
}
function mvQuizInitTopic(html) {
  const m = html.match(/MVQuiz\.init\(\s*['"]([a-zA-Z0-9_\-]+)['"]\s*\)/);
  return m ? m[1] : null;
}
// A link home: "← Notebook" on older shells, the notebook's name on the
// topic template's bar (<a class="toc-home" href="./index.html">…Notebook</a>).
function hasNotebookBacklink(html) {
  return /←(?:\s|<[^>]*>)*Notebook/.test(html) || /← Index/.test(html)
    || /<a\b[^>]*\bhref="\.\.?\/index\.html"[^>]*>(?:(?!<\/a>)[\s\S])*Notebook(?:(?!<\/a>)[\s\S])*<\/a>/.test(html);
}
function titleText(html) {
  const m = html.match(/<title>([^<]*)<\/title>/i);
  return m ? m[1].trim() : '';
}
function quizPlaceholders(html) {
  // <div class="quiz" data-concept="xxx"> — also allow additional classes/attrs around it
  const re = /<[^>]*class="[^"]*\bquiz\b[^"]*"[^>]*\bdata-concept="([^"]+)"/g;
  const ids = [];
  let m;
  while ((m = re.exec(html))) ids.push(m[1]);
  return ids;
}
function countWidgets(html) {
  // rough proxy: count <svg opening tags + class="widget" occurrences (diagrams + widget frames)
  const svgs = (html.match(/<svg\b/g) || []).length;
  const widgets = (html.match(/class="[^"]*\bwidget\b[^"]*"/g) || []).length;
  return { svgs, widgets };
}

const model = await loadContentModel();

// Quiz bank index: topic → Set<conceptId>. Mirrors legacy `quizBanks` shape.
// (Model's `quizBanks` stores the raw bank; we only need the concept-id set.)
const quizBanks = new Map();
for (const [topic, bank] of model.quizBanks) {
  if (!bank) continue;
  quizBanks.set(topic, new Set(Object.keys(bank.quizzes || {})));
}

// Concept-graph index keyed by topic — used for anchor + backlink checks.
const conceptGraphs = new Map();
for (const [topicId, topic] of model.topics) {
  const concepts = topic.conceptIds
    .map((id) => model.concepts.get(id))
    .filter(Boolean)
    .map((c) => ({ id: c.id, anchor: c.anchor, prereqs: c.prereqs.slice() }));
  conceptGraphs.set(topicId, { page: topic.page, concepts });
}
// conceptOwnerById comes straight from the model.
const conceptOwnerById = new Map();
for (const [id, owner] of model.ownerOf) conceptOwnerById.set(id, owner.topic);

// Cross-cutting: any file that renders in-browser or in GitHub's markdown viewer
// can be silently broken by NUL-byte padding. Scan the non-topic files up front.
const pages = allPages(repoRoot);
const allRenderedFiles = [
  ...pages,
  ...readdirSync(repoRoot).filter((f) => f.endsWith('.md')).map((name) => ({ name, path: join(repoRoot, name) })),
].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
for (const { name: f, path } of allRenderedFiles) {
  const raw = readFileSync(path);
  const nuls = raw.reduce((n, b) => (b === 0 ? n + 1 : n), 0);
  if (nuls > 0) push(errors, f, `file contains ${nuls} NUL byte(s) — breaks rendering`);
}

// Every page, excluding SPECIAL. Not all of these are
// registered topics (the stories, review.html, etc. aren't in the model).
const checkedPages = pages.filter((p) => !SPECIAL.has(p.name));
const htmlFiles = checkedPages.map((p) => p.name);

if (htmlFiles.length === 0) {
  console.log('smoke-test: no topic HTML files found.');
  process.exit(0);
}

const pagesWithIssues = [];

for (const { name: file, path: abs, story } of checkedPages) {
  const topic = file.replace(/\.html$/, '');
  // Must read raw HTML: model's DOM-parsed `html.toString()` loses self-
  // closing slashes and would mask our regex-level structural checks.
  const html = read(abs);
  if (html === null) {
    push(errors, file, 'unreadable');
    continue;
  }

  const checks = [];
  const fail = (msg) => { push(errors, file, msg); checks.push({ level: 'error', msg }); };
  const warn = (msg) => { push(warnings, file, msg); checks.push({ level: 'warn', msg }); };

  // File completeness — catch truncated writes (e.g. 0xNN bytes padding or cut-mid-line).
  if (!/<\/html>\s*$/i.test(html)) fail('file missing closing </html> — likely truncated');
  if (/\x00/.test(html))           fail('file contains NUL bytes — likely truncated/padded');

  // Title
  if (!titleText(html)) fail('missing <title>');

  // Backlink
  if (!hasNotebookBacklink(html)) fail('missing "← Notebook" backlink');

  // KaTeX
  if (!hasKatexCss(html)) fail('missing KaTeX CSS <link>');
  if (!hasKatexJs(html))  fail('missing KaTeX auto-render <script>');

  // Widgets
  const { svgs, widgets } = countWidgets(html);
  if (svgs === 0 && widgets === 0) warn('no <svg> or .widget elements found');

  // Concept anchors — pathway.html deep-links to `${page}#${anchor}`; a missing
  // id="..." silently breaks that jump.
  const graph = conceptGraphs.get(topic);
  if (graph) {
    for (const c of graph.concepts) {
      if (!c.anchor) {
        fail(`concept '${c.id}' in concepts/${topic}.json has no anchor field`);
        continue;
      }
      const re = new RegExp(`id="${c.anchor.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}"`);
      if (!re.test(html)) {
        fail(`concept '${c.id}' anchor "#${c.anchor}" has no matching id="..." on ${file}`);
      }
    }
  }

  // Quiz wiring
  const placeholders = quizPlaceholders(html);
  const initTopic = mvQuizInitTopic(html);
  const bank = quizBanks.get(topic);

  if (placeholders.length > 0) {
    if (!hasProgressJs(html)) fail('has quiz placeholders but missing js/progress.js include');
    if (!hasQuizJs(html))     fail('has quiz placeholders but missing js/quiz.js include');
    if (!hasQuizBundle(html, topic)) fail(`has quiz placeholders but missing quizzes/${topic}.js include`);
    if (!initTopic)           fail('has quiz placeholders but no MVQuiz.init(...) call');
    if (initTopic && initTopic !== topic) {
      fail(`MVQuiz.init('${initTopic}') does not match topic '${topic}'`);
    }
    if (!bank) {
      fail(`has quiz placeholders but quizzes/${topic}.json is missing`);
    } else {
      for (const id of placeholders) {
        if (!bank.has(id)) fail(`quiz placeholder data-concept="${id}" not in quizzes/${topic}.json`);
      }
      for (const id of bank) {
        if (!placeholders.includes(id)) fail(`quizzes/${topic}.json has a quiz "${id}", but the page has no place for it`);
      }
    }
  } else {
    if (bank && bank.size > 0) {
      warn(`quizzes/${topic}.json bank exists (${bank.size} quizzes) but page has no .quiz placeholders`);
    }
    if (initTopic) fail(`MVQuiz.init('${initTopic}') present but page has no .quiz placeholders`);
  }

  // Changelog footer guard — every topic page loads its own changelog rows
  // (the build output changelogs/<topic>.js) and the script that renders
  // them; the template emits both, so a miss means the shell regressed.
  const [root, changelog] = story ? [STORY_BASE_PATH, storyChangelog(story)] : ['./', topic];
  if (!html.includes(`<script src="${root}changelogs/${changelog}.js"></script>\n<script src="${root}js/changelog.js"></script>`)) {
    fail(`missing changelog loader (changelogs/${changelog}.js + js/changelog.js)`);
  }
  if (/<details\s+class=["']changelog["']/i.test(html)) fail('static <details class="changelog"> in the page — the footer is rendered by js/changelog.js');

  // Callback guard — pages whose concepts have cross-topic prereqs should
  // carry at least one <aside class="callback"> block. Specific anchor checks
  // are done by scripts/audit-callbacks.mjs; here we just catch a fully-stripped
  // page so the insertion pass can't silently rot.
  if (graph) {
    let hasCrossTopicPrereq = false;
    for (const c of graph.concepts) {
      for (const p of c.prereqs || []) {
        const owner = conceptOwnerById.get(p);
        if (owner && owner !== topic) { hasCrossTopicPrereq = true; break; }
      }
      if (hasCrossTopicPrereq) break;
    }
    if (hasCrossTopicPrereq) {
      const callbackCount = (html.match(/<aside\s+class=["']callback["']/gi) || []).length;
      if (callbackCount === 0) {
        fail('has cross-topic prereqs but no <aside class="callback"> block — run scripts/audit-callbacks.mjs --fix');
      }
    }
  }

  // Backlinks idempotency guard — scripts/inject-used-in-backlinks.mjs must
  // produce at most one <aside class="related"> per concept section. Duplicates
  // indicate the comment-fence strip failed and re-runs are piling up asides.
  // We check per-section by walking opens/closes of the fence pair.
  const openFences = (html.match(/<!--\s*backlinks-auto-begin\s*-->/gi) || []).length;
  const closeFences = (html.match(/<!--\s*backlinks-auto-end\s*-->/gi) || []).length;
  if (openFences !== closeFences) {
    fail(`unbalanced backlink fences: ${openFences} begin vs ${closeFences} end`);
  }
  if (graph) {
    for (const c of graph.concepts) {
      if (!c.anchor) continue;
      const anchorRe = c.anchor.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      // Grab a rough section body: from id="<anchor>" to the next id="…"
      // on a section/h2/h3/h4, or to </section>. Count aside.related occurrences.
      const openRe = new RegExp(`id="${anchorRe}"`);
      const om = openRe.exec(html);
      if (!om) continue;
      const after = html.slice(om.index);
      const boundaryRe = /<(?:section|h2|h3|h4)\b[^>]*\sid=["'][^"']+["']|<\/section>/i;
      const bm = boundaryRe.exec(after.slice(1));
      const endRel = bm ? bm.index + 1 : after.length;
      const section = after.slice(0, endRel);
      const relatedCount = (section.match(/<aside\s+class=["']related["']/gi) || []).length;
      if (relatedCount > 1) {
        fail(`section #${c.anchor} has ${relatedCount} <aside class="related"> blocks — expected ≤ 1 (run scripts/inject-used-in-backlinks.mjs --fix)`);
      }
    }
  }

  perPage.set(file, { title: titleText(html), checks, svgs, widgets, placeholders: placeholders.length });
  if (checks.some((c) => c.level === 'error')) pagesWithIssues.push(file);
}

// Orphan banks: quiz bank with no matching topic HTML at all.
for (const topic of quizBanks.keys()) {
  const file = `${topic}.html`;
  if (!htmlFiles.includes(file)) {
    push(warnings, `quizzes/${topic}.json`, `quiz bank has no matching ${file}`);
  }
}

// Report.
console.log(`smoke-test: ${htmlFiles.length} page(s), ${quizBanks.size} quiz bank(s)\n`);

// Per-page line.
for (const file of htmlFiles) {
  const info = perPage.get(file);
  if (!info) continue;
  const hasErr = info.checks.some((c) => c.level === 'error');
  const hasWarn = info.checks.some((c) => c.level === 'warn');
  const status = hasErr ? 'FAIL' : hasWarn ? 'WARN' : 'OK  ';
  const widgetTag = `svg=${info.svgs} widgets=${info.widgets}`;
  const quizTag = info.placeholders > 0 ? `quiz=${info.placeholders}` : 'quiz=-';
  console.log(`  ${status}  ${file.padEnd(42)} ${widgetTag.padEnd(22)} ${quizTag}`);
  for (const c of info.checks) {
    const prefix = c.level === 'error' ? '└─' : '└?';
    console.log(`         ${prefix} ${c.msg}`);
  }
}

console.log('');
if (errors.length) {
  console.log(`ERRORS (${errors.length}):`);
  for (const { page, msg } of errors) console.log(`  - ${page}: ${msg}`);
  console.log('');
}
if (warnings.length) {
  console.log(`WARNINGS (${warnings.length}):`);
  for (const { page, msg } of warnings) console.log(`  - ${page}: ${msg}`);
  console.log('');
}

if (errors.length === 0) {
  console.log('OK: all pages pass smoke test.');
  process.exit(0);
} else {
  console.log(`FAIL: ${errors.length} error(s) across ${pagesWithIssues.length} page(s).`);
  process.exit(1);
}
