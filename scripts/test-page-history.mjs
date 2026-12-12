#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/page-history.mjs: which commits a page's changelog lists and which
// ABOUTME: one dates a topic in "Recently updated", driven by synthetic histories (no git repo needed).
//
// Each history is one page's commits, newest first, as the builders see them:
// `footprint` is how many distinct pages of the same kind (topics, or meta
// pages) the commit touched.

import {
  changelogCommits, datingCommit, metaPageOf, parsePageHistories, topicOf, SWEEP_MIN_PAGES,
} from './lib/page-history.mjs';

const failures = [];
let suites = 0;
function suite(fn) { suites++; fn(); }
function check(name, cond, detail) {
  if (!cond) failures.push(`${name}${detail ? ': ' + detail : ''}`);
}
const commit = (message, footprint, date = '2026-01-01') => ({ date, message, footprint });
const messages = (list) => JSON.stringify(list.map((c) => c.message));

// --- datingCommit: the commit that dates a topic ---------------------------

// 1. A corpus sweep on top of a real edit: the real edit dates the topic.
suite(() => {
  const edit = commit('fix(galois-theory): correct the Artin lemma proof', 1);
  const history = [
    commit('feat(tours): tour-guide banner on stop pages (?tour= + sessionStorage handoff) (#534)', 38),
    edit,
    commit('feat: galois-theory — new topic', 4),
  ];
  check('sweep over real edit → real edit', datingCommit(history) === edit, datingCommit(history)?.message);
});

// 2. A topic whose only commit is its creation in a multi-topic PR (new topics
//    plus callback asides in their neighbours) surfaces with that commit, even
//    when the PR's footprint is sweep-sized.
suite(() => {
  const small = commit('feat: 3 more gap topics', 3);
  check('created in 3-topic PR → creation', datingCommit([small]) === small, datingCommit([small])?.message);
  const wide = commit('feat: 6 new topics + cross-links', SWEEP_MIN_PAGES + 4);
  check('created in sweep-sized PR → creation', datingCommit([wide]) === wide, datingCommit([wide])?.message);
});

// 3. A topic touched only by sweeps since its creation has not been updated
//    since it was created, so the creation commit dates it.
suite(() => {
  const creation = commit('feat: spectral-graph-theory — new topic', 4, '2026-04-26');
  const history = [
    commit('feat: big rearchitecture', 211, '2026-12-01'),
    commit('chore(content): re-extract every topic', 211, '2026-08-01'),
    creation,
  ];
  check('only sweeps since creation → creation', datingCommit(history) === creation, datingCommit(history)?.message);
});

// 4. A squash-merged sweep under a non-mechanical title must not date the topic.
suite(() => {
  const edit = commit('feat(widgets): drag the Frobenius orbit', 2, '2026-06-01');
  const history = [commit('feat: big rearchitecture', 211, '2026-12-01'), edit];
  check('non-mechanical-title sweep ignored', datingCommit(history) === edit, datingCommit(history)?.message);
});

// 5. Threshold boundary: one page short of a sweep still dates.
suite(() => {
  const edge = commit('fix(quizzes): author real questions across banks', SWEEP_MIN_PAGES - 1);
  const history = [commit('fix: batch pass', SWEEP_MIN_PAGES), edge, commit('feat: new topic', 1)];
  check('footprint < SWEEP_MIN_PAGES dates', datingCommit(history) === edge, datingCommit(history)?.message);
});

// 6. No history → null (the builder skips the topic).
suite(() => check('empty history → null', datingCommit([]) === null));

// 7. The subject line plays no part: a narrow commit dates its topic whatever
//    it is called.
suite(() => {
  const narrow = commit('chore(content): normalize escapes', 2);
  const history = [narrow, commit('feat: new topic', 1)];
  check('narrow commit dates regardless of title', datingCommit(history) === narrow, datingCommit(history)?.message);
});

// --- changelogCommits: the rows a page's changelog lists --------------------

// 8. Every non-sweep commit, newest first; sweeps are dropped wherever they sit.
suite(() => {
  const a = commit('fix(galois): typo in §3', 1, '2026-06-02');
  const b = commit('feat(galois): primitive-element widget', 1, '2026-05-23');
  const creation = commit('feat: galois — new topic', 3, '2026-04-18');
  const history = [
    commit('feat(shell): one shared template', 211, '2026-12-01'),
    a,
    commit('fix: Codex backlog', SWEEP_MIN_PAGES, '2026-05-30'),
    b,
    creation,
  ];
  const rows = changelogCommits(history);
  check('changelog: non-sweeps newest first', rows.length === 3 && rows[0] === a && rows[1] === b && rows[2] === creation,
    messages(rows));
});

// 9. The creation is listed even when it was a sweep-sized PR, exactly once.
suite(() => {
  const edit = commit('fix(gauge-theory): sign in the curvature form', 1, '2026-06-01');
  const creation = commit('feat: 3 math-physics capstones + 9 neighbours', SWEEP_MIN_PAGES + 2, '2026-05-02');
  const rows = changelogCommits([commit('chore: sweep', 200), edit, commit('chore: sweep 2', 150), creation]);
  check('changelog: sweep-sized creation kept last', rows.length === 2 && rows[0] === edit && rows[1] === creation,
    messages(rows));
  const single = commit('feat: new topic', 1);
  const one = changelogCommits([single]);
  check('changelog: non-sweep creation not duplicated', one.length === 1 && one[0] === single, messages(one));
});

// 10. A page only sweeps have touched since its creation lists just the
//     creation; a shallow clone (the grafted tip is every page's only, and
//     so creating, commit) lists just the tip. Empty history → no rows.
suite(() => {
  const creation = commit('feat: new topic', 2, '2026-04-26');
  const rows = changelogCommits([commit('sweep', 211), commit('sweep', 180), creation]);
  check('changelog: sweeps-only → creation alone', rows.length === 1 && rows[0] === creation, messages(rows));
  const tip = commit('feat(shell): one shared template', 211, '2026-12-12');
  const shallow = changelogCommits([tip]);
  check('changelog: shallow clone → the tip', shallow.length === 1 && shallow[0] === tip, messages(shallow));
  check('changelog: empty history → []', changelogCommits([]).length === 0);
});

// 11. One definition: the commit that dates a topic is its changelog's newest row.
suite(() => {
  const histories = [
    [commit('sweep', 211), commit('edit', 1), commit('creation', 3)],
    [commit('sweep', 211), commit('creation', 40)],
    [commit('edit', 2)],
  ];
  for (const h of histories) {
    check('datingCommit === changelogCommits()[0]', datingCommit(h) === changelogCommits(h)[0], messages(h));
  }
});

// --- parsePageHistories: one `git log --name-only` pass ---------------------

// 12. Topics: footprint counts distinct topics (content + quiz file of one
//     topic count once); non-topic paths are ignored.
suite(() => {
  const log =
    '\0' + '2026-06-14\tfeat(tours): banner\n\ncontent/a.json\nquizzes/a.json\ncontent/b.json\nquizzes/bundle.js\ntours.html\n\n' +
    '\0' + '2026-05-01\tfix(a): typo\n\nquizzes/a.json\n';
  const h = parsePageHistories(log, topicOf);
  const a = h.get('a') || [];
  check('parse: topic a has 2 commits newest first',
    a.length === 2 && a[0].message === 'feat(tours): banner' && a[1].message === 'fix(a): typo',
    JSON.stringify(a));
  check('parse: footprint counts distinct topics', a[0]?.footprint === 2 && a[1]?.footprint === 1,
    JSON.stringify(a));
  check('parse: date carried', a[1]?.date === '2026-05-01', JSON.stringify(a[1]));
  check('parse: non-topic paths ignored', !h.has('bundle') && !h.has('tours') && h.get('b')?.length === 1,
    JSON.stringify([...h.keys()]));
});

// 13. Meta pages: root and sections/ HTML that is not a topic page; the
//     footprint counts meta pages only, so a topic sweep that also touches one
//     meta page is a one-page commit for that meta page.
suite(() => {
  const log =
    '\0' + '2026-06-14\tfeat(tours): banner\n\ncontent/a.json\na.html\nb.html\ntours.html\nsections/analysis.html\nexamples/x.html\n\n' +
    '\0' + '2026-05-01\tfix(tours): copy\n\ntours.html\n';
  const h = parsePageHistories(log, metaPageOf(new Set(['a', 'b'])));
  const tours = h.get('tours') || [];
  check('parse meta: tours has 2 commits', tours.length === 2 && tours[1].message === 'fix(tours): copy', JSON.stringify(tours));
  check('parse meta: footprint counts meta pages only', tours[0]?.footprint === 2, JSON.stringify(tours[0]));
  check('parse meta: sections/ page keyed by path', h.get('sections/analysis')?.length === 1, JSON.stringify([...h.keys()]));
  check('parse meta: topic pages and other dirs excluded', !h.has('a') && !h.has('b') && !h.has('examples/x'),
    JSON.stringify([...h.keys()]));
});

if (failures.length) {
  console.error(`test-page-history: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  [x] ${f}`);
  process.exit(1);
}
console.log(`test-page-history: all ${suites} suites passed`);
process.exit(0);
