#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/page-history.mjs: what counts as a reader-visible change to a page,
// ABOUTME: which commits a changelog lists, and the git reading end to end on throwaway repos (hermetic).
//
// The synthetic documents below mirror the kinds of commit this repo's history
// actually contains: widget markup moved into a registry block, auto-inserted
// "See also" / "Used in" asides, aria-label passes, script-only edits, new quiz
// questions, new prose, typo fixes, and the three page shapes a topic has had
// (hand-written HTML, the early content-JSON render, today's template).

import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  changedWords, changelogCommits, datingCommit, htmlChangedWords, MIN_CHANGED_WORDS, parseGitLog,
  readableHtml, readableQuiz, readPageHistories, storyFiles, topicFiles, words,
} from './lib/page-history.mjs';

const failures = [];
let suites = 0;
async function suite(fn) { suites++; await fn(); }
function check(name, cond, detail) {
  if (!cond) failures.push(`${name}${detail ? ': ' + detail : ''}`);
}
const commit = (message, words, date = '2026-01-01') => ({ date, message, words });
const messages = (list) => JSON.stringify(list.map((c) => c.message));
const isUpdate = (n) => n >= MIN_CHANGED_WORDS;

// A topic page around `body` (the hero plus its numbered sections), in each
// shape the page has had. The reader-visible text is the body's in all three.
const SECTIONS = `<section class="hero">
  <h1>Galois theory</h1>
  <p class="sub">Symmetries of roots decide solvability.</p>
</section>

<section id="intro">
<h2>1. Symmetry of roots</h2>
<p>The roots of $x^2-2$ can be swapped without changing any rational relation.</p>
<div class="quiz" data-concept="galois-intro"></div>
</section>

<section id="quintic">
<h2>2. The quintic</h2>
<p>No formula in radicals solves the general quintic.</p>
</section>
`;
const handWrittenPage = (body) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Galois theory</title>
<style>body{color:var(--ink)}</style></head>
<body>
<script>const $ = (s)=>document.querySelector(s);</script>
<nav class="toc"><a href="./index.html">← Notebook</a>
  <a href="#intro">1&nbsp;Symmetry&nbsp;of&nbsp;roots</a>
  <a href="#quintic">2&nbsp;The&nbsp;quintic</a>
</nav>
<aside class="sidetoc" aria-label="Table of contents"></aside>
<main>
${body}
</main>
<script>/* sidebar TOC builder */ title.textContent = 'On this page';</script>
<details class="changelog">
  <summary>changelog</summary>
  <table><tbody><tr><td>2026-04-20</td><td>audit complete, new topics</td></tr></tbody></table>
</details>
<footer>Part of the Interactive Math Notebook</footer>
</body>
</html>`;
const earlyRenderPage = (body) => `<!DOCTYPE html>
<html lang="en"><head><title>Galois theory</title>
<!-- breadcrumb-head-auto-begin --><script src="./js/breadcrumb.js" defer></script><!-- breadcrumb-head-auto-end -->
</head>
<body data-section="number-theory">
<nav class="toc"><a href="./index.html">← Notebook</a><!-- breadcrumb-nav-auto-begin --><div class="breadcrumb">Number theory › Galois</div><!-- breadcrumb-nav-auto-end -->
<!-- toc-auto-begin --><a href="#intro">1 Symmetry of roots</a><!-- toc-auto-end --></nav>
<main>
${body}
</main>
<details class="changelog"><summary>changelog</summary><details class="changelog-rest"><summary>older</summary>
<table><tr><td>2026-04-18</td><td>interactive pages</td></tr></table></details></details>
</body>
</html>`;
const templatePage = (body) => `<!DOCTYPE html>
<html lang="en"><head><title>Galois theory — Interactive Mathematics Notebook</title></head>
<body data-section="number-theory" data-level="standard">
<nav class="toc"><a href="./index.html">← Notebook</a><a href="#intro">1 Symmetry of roots</a></nav>
<aside class="sidetoc" aria-label="Table of contents"></aside>
<main>
${body.replace('<section id="intro">', '<aside class="tours-featured"><span class="ttl">Featured in 1 guided tour:</span> <a href="./tours.html#solv">Solvability</a></aside>\n\n<section id="intro">')}
</main>
<details class="changelog"><summary>Changelog</summary></details>
<script src="./changelogs/galois.js"></script>
</body>
</html>`;

// --- readable text: what a reader of the page can read ----------------------

await suite(() => {
  const text = readableHtml(handWrittenPage(SECTIONS));
  check('readable: prose kept', text.includes('No formula in radicals solves the general quintic.'), text);
  check('readable: hero kept', text.includes('Galois theory') && text.includes('Symmetries of roots'), text);
  check('readable: TeX source kept', text.includes('$x^2-2$'), text);
  for (const gone of ['On this page', 'audit complete', 'querySelector', 'color:var', 'Notebook', 'Table of contents', 'Part of the']) {
    check(`readable: page shell dropped (${gone})`, !text.includes(gone), text);
  }
});

// Each historical page shape reads the same: the hand-written page, the early
// render of content JSON (fenced breadcrumb/TOC regions, nested changelog) and
// today's template (tours aside, changelog loader).
await suite(() => {
  const shapes = { handWrittenPage, earlyRenderPage, templatePage };
  const base = readableHtml(handWrittenPage(SECTIONS));
  for (const [name, shape] of Object.entries(shapes)) {
    const n = htmlChangedWords(handWrittenPage(SECTIONS), shape(SECTIONS));
    check(`shape: ${name} reads like the hand-written page`, n === 0, `${n} words differ: ${readableHtml(shape(SECTIONS))} vs ${base}`);
  }
});

// Widget markup moved from a raw block into a registry widget: the renderer
// emits different wrappers, ids, attributes and script, the same words.
await suite(() => {
  const inline = SECTIONS.replace('<p>No formula', `<div class="widget" id="w-tower">
  <div class="hd"><div class="ttl">Tower of fields</div><div class="hint">click a field</div></div>
  <svg id="tower-svg" viewBox="0 0 640 240"><title>Tower of subfields of Q(zeta_5)</title><text x="10" y="20">Q</text></svg>
  <div class="row"><button id="tw-go">step</button></div>
  <div class="readout" id="tower-out">pick a field</div>
</div>
<script>
(function(){ const svg = $('#tower-svg'); svg.textContent = 'drawn later'; })();
</script>
<p>No formula`);
  const registry = SECTIONS.replace('<p>No formula', `<div class="widget" id="w-tower" data-slug="button-stepper">
  <div class="hd"><div class="ttl">Tower of fields</div><div class="hint">click a field</div></div>
  <div class="row"><button class="z-step active" id="tw-go" aria-label="step">step</button></div>
  <svg id="tower-svg" viewBox="0 0 640 240" role="img"><title>Subfield tower</title><text x="10" y="20">Q</text></svg>
  <div class="readout" id="tower-out" aria-live="polite">pick a field</div>
</div>
<script>
(function(){ MVButtonStepper.mount('w-tower', { steps: 4 }); })();
</script>
<p>No formula`);
  const n = htmlChangedWords(templatePage(inline), templatePage(registry));
  check('widget raw → registry block is not an update', n === 0, `${n} words`);
});

// The "See also" / "Used in" asides the injectors write into neighbours,
// fenced (today) and unfenced (before the fences existed).
await suite(() => {
  const aside = `<!-- callback-auto-begin --><aside class="callback"><div class="ttl">See also</div><a href="./field-theory.html#ext">Field extensions</a> · <a href="./groups.html#solv">Solvable groups</a></aside><!-- callback-auto-end -->
<!-- backlinks-auto-begin --><aside class="related"><div class="ttl">Used in</div><a href="./class-field-theory.html">Class field theory: the Artin map and reciprocity</a></aside><!-- backlinks-auto-end -->`;
  const fenced = SECTIONS.replace('</section>\n\n<section id="quintic">', `${aside}\n</section>\n\n<section id="quintic">`);
  check('fenced asides inserted: not an update', htmlChangedWords(templatePage(SECTIONS), templatePage(fenced)) === 0);
  const unfenced = SECTIONS.replace('</section>\n\n<section id="quintic">',
    `<aside class="callback"><div class="ttl">See also</div><a href="./field-theory.html">Field extensions and their degrees</a></aside>\n</section>\n\n<section id="quintic">`);
  check('unfenced callback aside inserted: not an update', htmlChangedWords(templatePage(SECTIONS), templatePage(unfenced)) === 0);
  const region = (n) => SECTIONS.replace('<h2>2. The quintic</h2>', `<h2>2. The quintic</h2>\n<!-- lineage-mount-auto-begin --><p>Generated: ${n} prerequisite pages lead here through field theory and group theory</p><!-- lineage-mount-auto-end -->`);
  check('any fenced generated region: not an update', htmlChangedWords(templatePage(region(3)), templatePage(region(7).replace('field', 'Galois'))) === 0);
});

// Attribute-only (aria-label wiring) and script-only edits.
await suite(() => {
  const aria = SECTIONS.replace('<h2>2. The quintic</h2>', '<h2>2. The quintic</h2>\n<input id="deg" type="range" aria-label="degree of the polynomial under test">');
  const plain = SECTIONS.replace('<h2>2. The quintic</h2>', '<h2>2. The quintic</h2>\n<input id="deg" type="range">');
  check('aria-label pass: not an update', htmlChangedWords(templatePage(plain), templatePage(aria)) === 0);
  const s1 = `${SECTIONS}<script>(function(){ out.textContent = 'the discriminant is ' + d; })();</script>`;
  const s2 = `${SECTIONS}<script>(function(){ out.innerHTML = 'the discriminant of this cubic polynomial equals ' + fmt(d); })();</script>`;
  check('script-only change: not an update', htmlChangedWords(templatePage(s1), templatePage(s2)) === 0);
});

// A readout's placeholder (scripts overwrite it on load) and TeX restyling
// (a macro spelled out, \rm → \mathrm) are not reader-visible words.
await suite(() => {
  const readout = (t) => SECTIONS.replace('<h2>2. The quintic</h2>', `<h2>2. The quintic</h2>\n<div class="readout" id="q-out">${t}</div>`);
  check('readout placeholder dropped by a widget migration: not an update',
    htmlChangedWords(templatePage(readout('drag the slider to watch the roots of the quintic move around the circle')), templatePage(readout(''))) === 0);
  const tex = (m) => SECTIONS.replace('<p>No formula', `<p>Here $${m}(L/K)$ acts on the roots and $${m === '\\Gal' ? '{\\rm d}' : '\\mathrm{d}'}x$ is a form.</p>\n<p>No formula`);
  check('TeX restyling (\\operatorname{Gal} → \\Gal, \\mathrm → \\rm): not an update',
    htmlChangedWords(templatePage(tex('\\operatorname{Gal}')), templatePage(tex('\\Gal'))) === 0);
  check('words: TeX command names that render words are kept', JSON.stringify(words('$\\Gal(L/K)$ and $\\alpha$')) === JSON.stringify(['Gal', 'L', 'K', 'and', 'alpha']),
    JSON.stringify(words('$\\Gal(L/K)$ and $\\alpha$')));
});

// New prose, a typo fix below the minimum, and a quiz question.
await suite(() => {
  const para = SECTIONS.replace('</section>\n\n<section id="quintic">',
    '<p>Each automorphism permutes the roots, so the Galois group embeds in a symmetric group.</p>\n</section>\n\n<section id="quintic">');
  const n = htmlChangedWords(templatePage(SECTIONS), templatePage(para));
  check('new prose paragraph: an update', isUpdate(n), `${n} words`);
  const typo = SECTIONS.replace('general quintic', 'generic quintic');
  const t = htmlChangedWords(templatePage(SECTIONS), templatePage(typo));
  check('one-word fix: below the minimum', t === 2 && !isUpdate(t), `${t} words`);

  const bank = { topic: 'galois', 'galois-intro': { title: 'Symmetry of roots', questions: [
    { type: 'mcq', q: 'How many automorphisms does $\\mathbb{Q}(\\sqrt2)$ have?', choices: ['1', '2', '4'], answer: 1, explain: 'Identity and $\\sqrt2\\mapsto-\\sqrt2$.' },
  ] } };
  const more = structuredClone(bank);
  more['galois-intro'].hard = [{ type: 'numeric', q: 'What is $[\\mathbb{Q}(\\sqrt[3]{2},\\omega):\\mathbb{Q}]$?', answer: 6, explain: 'Degree 3 times degree 2.' }];
  const q = changedWords(readableQuiz(JSON.stringify(bank)), readableQuiz(JSON.stringify(more)));
  check('new quiz question: an update', isUpdate(q), `${q} words`);
  const text = readableQuiz(JSON.stringify(bank));
  check('quiz: question, choices, explanation read; type/topic keys not', text.includes('automorphisms') && text.includes('Identity')
    && !/\bmcq\b/.test(text) && !/\bgalois\b/.test(text), text);
  const reformatted = JSON.stringify(bank, null, 2).replace(/\n/g, '\r\n');
  check('quiz: reformatting is not an update', changedWords(readableQuiz(JSON.stringify(bank)), readableQuiz(reformatted)) === 0);
});

// Skipping identical sections must give the whole-page answer, also when a
// script or comment straddles a section boundary (the chunking falls back).
await suite(() => {
  const straddle = (word) => templatePage(SECTIONS.replace('<section id="quintic">',
    `<script>const tpl = \`\n<section id="fake"><p>${word} inside a template string</p>\`;</script>\n<section id="quintic">`));
  check('chunking: script straddling a section boundary stays dropped',
    htmlChangedWords(straddle('alpha'), straddle('omega beta gamma delta epsilon zeta eta theta')) === 0);
  const page = templatePage(SECTIONS);
  const moved = templatePage(SECTIONS.replace(/(<section id="intro">[\s\S]*?<\/section>\n\n)(<section id="quintic">[\s\S]*?<\/section>\n)/, '$2\n$1'));
  check('chunking: reordered sections are not an update', htmlChangedWords(page, moved) === 0);
});

// --- changelogCommits / datingCommit: rows from measured histories ----------

// `words` is the commit's reader-visible change to the page; null marks the
// page's creation (its oldest commit), which is listed without measuring.
await suite(() => {
  const big = MIN_CHANGED_WORDS + 40;
  const a = commit('fix(galois): rewrite §3 proof', big, '2026-06-02');
  const creation = commit('feat: galois — new topic', null, '2026-04-18');
  const history = [
    commit('feat(shell): one shared template', 0, '2026-12-01'),
    a,
    commit('refactor(widgets): normalize 9 widgets', 0, '2026-05-30'),
    commit('feat: neighbour topic (callback aside here)', 0, '2026-05-20'),
    commit('fix: typo', MIN_CHANGED_WORDS - 1, '2026-05-10'),
    creation,
  ];
  const rows = changelogCommits(history);
  check('changelog: updates newest first, then creation', rows.length === 2 && rows[0] === a && rows[1] === creation, messages(rows));
  check('dating: newest update', datingCommit(history) === a, datingCommit(history)?.message);
  const wide = commit('feat(quizzes): author real questions across 14 banks', big, '2026-07-01');
  check('dating: a wide commit that changes the page counts', datingCommit([wide, ...history]) === wide);
  const onlyChores = [commit('sweep', 0), commit('sweep 2', 3), creation];
  check('dating: no update since creation → creation', datingCommit(onlyChores) === creation && changelogCommits(onlyChores).length === 1);
  check('dating: empty history → null', datingCommit([]) === null && changelogCommits([]).length === 0);
  for (const h of [history, onlyChores, [creation]]) {
    check('datingCommit === changelogCommits()[0]', datingCommit(h) === changelogCommits(h)[0], messages(h));
  }
});

// --- parseGitLog -------------------------------------------------------------

await suite(() => {
  const z = '0'.repeat(40), b1 = '1'.repeat(40), b2 = '2'.repeat(40);
  const log =
    `\0${'a'.repeat(40)}\t2026-06-14\tfeat(x): two\ttabs in subject\n\n` +
    `:100644 100644 ${b1} ${b2} M\tgalois.html\n:000000 100644 ${z} ${b1} A\tquizzes/galois.json\n\n` +
    `\0${'b'.repeat(40)}\t2026-05-01\tinit\n\n:000000 100644 ${z} ${b1} A\tgalois.html\n`;
  const commits = parseGitLog(log);
  check('parse: two commits newest first', commits.length === 2 && commits[0].date === '2026-06-14' && commits[1].message === 'init',
    JSON.stringify(commits));
  check('parse: subject keeps its tabs', commits[0].message === 'feat(x): two\ttabs in subject', commits[0].message);
  check('parse: files with blob ids', commits[0].files.length === 2 && commits[0].files[0].path === 'galois.html'
    && commits[0].files[0].old === b1 && commits[0].files[0].new === b2 && commits[0].files[1].old === null, JSON.stringify(commits[0].files));
  check('parse: empty log', parseGitLog('').length === 0);
});

// --- readPageHistories on throwaway repositories -----------------------------

function git(cwd, ...args) {
  return execFileSync('git', args, {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' },
  });
}
function commitFiles(repo, date, message, files) {
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(repo, path, '..'), { recursive: true });
    writeFileSync(join(repo, path), body);
  }
  git(repo, 'add', '-A');
  execFileSync('git', ['commit', '-q', '-m', message], {
    cwd: repo, stdio: 'ignore',
    env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t',
      GIT_AUTHOR_DATE: `${date}T12:00:00Z`, GIT_COMMITTER_DATE: `${date}T12:00:00Z` },
  });
}

await suite(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'page-history-'));
  try {
    const repo = join(dir, 'repo');
    mkdirSync(repo);
    git(repo, 'init', '-q');
    const bank = (n) => JSON.stringify({ topic: 'galois', 'galois-intro': { questions: Array.from({ length: n }, (_, i) => (
      { type: 'mcq', q: `Question number ${i} about the splitting field of a separable polynomial?`, choices: ['yes', 'no'], answer: 0 })) } }, null, 2);
    const para = '<p>Each automorphism permutes the roots, so the Galois group embeds in a symmetric group.</p>\n';
    // The hand-written page comes first; its content JSON two days later.
    commitFiles(repo, '2026-04-18', 'interactive pages', { 'galois.html': handWrittenPage(SECTIONS) });
    commitFiles(repo, '2026-04-20', 'extract content', { 'content/galois.json': '{"topic":"galois"}', 'galois.html': earlyRenderPage(SECTIONS) });
    commitFiles(repo, '2026-04-21', 'quiz bank', { 'quizzes/galois.json': bank(2) });
    commitFiles(repo, '2026-05-01', 'feat(other): new topic + See-also aside in galois', {
      'other.html': templatePage('<section class="hero"><h1>Other</h1></section>'),
      'galois.html': earlyRenderPage(SECTIONS.replace('</section>\n\n<section id="quintic">',
        '<!-- callback-auto-begin --><aside class="callback"><a href="./other.html">Other topic entirely</a></aside><!-- callback-auto-end -->\n</section>\n\n<section id="quintic">')),
    });
    commitFiles(repo, '2026-05-02', 'feat(galois): explain the embedding', { 'galois.html': earlyRenderPage(SECTIONS.replace('<h2>2.', `${para}<h2>2.`)) });
    commitFiles(repo, '2026-05-03', 'feat(shell): one template for every page', { 'galois.html': templatePage(SECTIONS.replace('<h2>2.', `${para}<h2>2.`)), 'content/galois.json': '{"topic":"galois","hero":""}' });
    commitFiles(repo, '2026-05-04', 'fix(quizzes): two more questions', { 'quizzes/galois.json': bank(4) });
    commitFiles(repo, '2026-05-05', 'chore: content-only edit', { 'content/galois.json': '{"topic":"galois","hero":"x"}' });

    const pages = new Map([['galois', topicFiles('galois')], ['other', topicFiles('other')]]);
    const histories = await readPageHistories(repo, pages);
    const galois = histories.get('galois') || [];
    check('repo: every commit touching the page is in its history', galois.length === 8, messages(galois));
    const rows = changelogCommits(galois).map((c) => c.message);
    check('repo: rows are the reader-visible changes plus the HTML-era creation',
      JSON.stringify(rows) === JSON.stringify(['fix(quizzes): two more questions', 'feat(galois): explain the embedding', 'quiz bank', 'interactive pages']),
      JSON.stringify(rows));
    check('repo: creation is the commit that first added the HTML page', changelogCommits(galois).at(-1).date === '2026-04-18');
    check('repo: dating commit', datingCommit(galois)?.message === 'fix(quizzes): two more questions', datingCommit(galois)?.message);
    check('repo: neighbour created by the aside commit dates from it', datingCommit(histories.get('other') || [])?.message === 'feat(other): new topic + See-also aside in galois');

    // A depth-1 clone sees one commit: every page's history is the tip, listed once.
    const shallow = join(dir, 'shallow');
    git(dir, 'clone', '-q', '--depth', '1', `file://${repo}`, shallow);
    const sh = await readPageHistories(shallow, pages);
    const shRows = changelogCommits(sh.get('galois') || []);
    check('shallow clone: one row, the tip', shRows.length === 1 && shRows[0].message === 'chore: content-only edit', messages(shRows));
    check('shallow clone: neighbour also has the tip', changelogCommits(sh.get('other') || []).length === 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// After the cut-over: the rendered page is no longer tracked, so a topic's
// readable text at a commit is its content JSON rendered by today's renderers.
// The tracked HTML below is deliberately not what today's template writes, so
// the untracking commit would read as a change if the two were compared.
await suite(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'page-history-'));
  try {
    const repo = join(dir, 'repo');
    mkdirSync(repo);
    git(repo, 'init', '-q');
    const [hero, intro, quintic] = SECTIONS.split(/\n\n(?=<section)/);
    const doc = (introHtml, { split = false, widget = null } = {}) => JSON.stringify({
      topic: 'galois', title: 'Galois theory', hero: `${hero}\n`,
      sections: [
        { id: 'intro', blocks: split
          ? [{ type: 'raw', html: introHtml.slice(0, introHtml.indexOf('<p>')) }, { type: 'raw', html: `${introHtml.slice(introHtml.indexOf('<p>'))}\n` }]
          : [{ type: 'raw', html: `${introHtml}\n` }] },
        { id: 'quintic', blocks: [{ type: 'raw', html: quintic },
          ...(widget ? [{ type: 'widget', slug: widget, params: { widgetId: 'w-x', title: 'Radical towers' } }] : [])] },
      ],
    }, null, 2);
    const para = '<p>Each automorphism permutes the roots, so the Galois group embeds in a symmetric group.</p>\n';
    const more = '<p>A tower of radical extensions gives a solvable Galois group, and conversely in characteristic zero.</p>\n';
    const withPara = intro.replace('<div class="quiz"', `${para}<div class="quiz"`);
    const withMore = withPara.replace('<div class="quiz"', `${more}<div class="quiz"`);

    commitFiles(repo, '2026-04-18', 'feat: galois — new topic', { 'galois.html': templatePage(SECTIONS), 'content/galois.json': doc(intro) });
    commitFiles(repo, '2026-04-19', 'feat(galois): explain the embedding (tracked page)', {
      'galois.html': templatePage(SECTIONS.replace(intro, withPara)), 'content/galois.json': doc(withPara) });
    git(repo, 'rm', '-q', '--cached', 'galois.html');
    commitFiles(repo, '2026-04-20', 'build: topic pages become build outputs', { '.gitignore': '/*.html\n' });
    commitFiles(repo, '2026-04-21', 'feat(galois): radical towers (content only)', { 'content/galois.json': doc(withMore) });
    commitFiles(repo, '2026-04-22', 'refactor(galois): split the intro block', { 'content/galois.json': doc(withMore, { split: true }) });
    commitFiles(repo, '2026-04-23', 'feat(shell): template change', { 'scripts/lib/topic-shell.mjs': '// a template that renders differently\n' });
    commitFiles(repo, '2026-04-24', 'fix(galois): one word', { 'content/galois.json': doc(withMore.replace('conversely', 'vice versa'), { split: true }) });
    commitFiles(repo, '2026-04-25', 'feat(galois): a widget no renderer knows', {
      'content/galois.json': doc(withMore.replace('conversely', 'vice versa').replace('<div class="quiz"', '<p>The general quintic has Galois group the full symmetric group on five letters.</p>\n<div class="quiz"'),
        { split: true, widget: 'no-such-widget' }) });

    const warnings = [];
    const histories = await readPageHistories(repo, new Map([['galois', topicFiles('galois')]]), 'test', { warn: (m) => warnings.push(m) });
    const galois = histories.get('galois') || [];
    const byMessage = Object.fromEntries(galois.map((c) => [c.message, c.words]));
    check('cut-over: the template-only commit is not in the page history', !('feat(shell): template change' in byMessage), messages(galois));
    check('cut-over: untracking the page is not a change', byMessage['build: topic pages become build outputs'] === 0, JSON.stringify(byMessage));
    check('cut-over: a content-only edit is measured on the rendered page', isUpdate(byMessage['feat(galois): radical towers (content only)']), JSON.stringify(byMessage));
    check('cut-over: content re-plumbing with the same render is not a change', byMessage['refactor(galois): split the intro block'] === 0, JSON.stringify(byMessage));
    check('cut-over: a one-word content fix is below the minimum', byMessage['fix(galois): one word'] === 3, JSON.stringify(byMessage));
    check('cut-over: a blob that no longer renders is compared by its JSON text, not dropped',
      isUpdate(byMessage['feat(galois): a widget no renderer knows']), JSON.stringify(byMessage));
    check('cut-over: the unrenderable blob is reported once, naming the file',
      warnings.length === 1 && warnings[0].includes('content/galois.json') && warnings[0].includes('no-such-widget'), JSON.stringify(warnings));
    const rows = changelogCommits(galois).map((c) => c.message);
    check('cut-over: rows span both sides of the cut-over',
      JSON.stringify(rows) === JSON.stringify(['feat(galois): a widget no renderer knows', 'feat(galois): radical towers (content only)',
        'feat(galois): explain the embedding (tracked page)', 'feat: galois — new topic']), JSON.stringify(rows));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// A story's cut-over: its tracked page goes and its JSON arrives in one
// commit, which is no change however different today's template is.
await suite(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'page-history-'));
  try {
    const repo = join(dir, 'repo');
    mkdirSync(repo);
    git(repo, 'init', '-q');
    const story = (html) => JSON.stringify({
      slug: 'x', legacyFile: 'x-story.html', title: 'X', heading: 'X', byline: 'An essay', subtitle: 'A line.', accent: 'blue',
      contextHtml: '<p>Context rows that the old page worded in quite another way, as it happens.</p>',
      sections: [{ id: 'a', navLabel: 'A', heading: 'A', blocks: [{ type: 'raw', html }] }],
    });
    commitFiles(repo, '2026-04-18', 'feat: story x', { 'x-story.html': handWrittenPage('<h1>X</h1><p>The story.</p>') });
    git(repo, 'rm', '-q', 'x-story.html');
    commitFiles(repo, '2026-04-20', 'refactor: stories from JSON', { 'stories/x.json': story('<p>The story.</p>') });
    commitFiles(repo, '2026-04-21', 'feat(x): more', { 'stories/x.json': story('<p>The story.</p><p>One paragraph more, with a good number of new words.</p>') });
    const page = { slug: 'x', legacyFile: 'x-story.html' };
    const history = (await readPageHistories(repo, new Map([['x-story', storyFiles(page)]]))).get('x-story') || [];
    const rows = JSON.stringify(changelogCommits(history).map((c) => c.message));
    check('story: rows span the cut-over, which is not one', rows === '["feat(x): more","feat: story x"]', messages(history) + rows);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

if (failures.length) {
  console.error(`test-page-history: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  [x] ${f}`);
  process.exit(1);
}
console.log(`test-page-history: all ${suites} suites passed`);
process.exit(0);
