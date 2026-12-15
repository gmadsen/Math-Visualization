#!/usr/bin/env node
// Unit tests for scripts/audit-doc-drift.mjs's corpus-snapshot gate.
//
// `checkCorpusSnapshot()` is the structural-prevention layer this PR adds
// to keep PLAN.md / README.md / AGENTS.md numerical claims from drifting
// silently. Three concerns:
//   1. `computeCorpusTruth(rootDir)` walks concepts/ + quizzes/ and returns
//      a fixed shape. A regression that breaks the prereq-counting loop
//      (or quiz-tier counting) would silently zero out drift detection.
//   2. `detectSnapshotDrift({planText, ...})` is the regex-matching layer.
//      A regression where one of the snapshot regexes silently fails to
//      match means future drift goes uncaught (the audit reports nothing
//      and exits clean).
//   3. The two layers compose into the CI gate; verify both work alone
//      and the wrapper catches injected drift.

import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { topicPagePath } from './lib/site-files.mjs';
import {
  computeCorpusTruth,
  detectSnapshotDrift,
  extractRebuildProseList,
  findStorageKeyDrift,
  storageCodeFiles,
} from './audit-doc-drift.mjs';

const failures = [];
function check(name, cond, detail) {
  if (cond) {
    console.log(`  ok  ${name}`);
  } else {
    failures.push(`${name}${detail ? ': ' + detail : ''}`);
    console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`);
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Build a synthetic repo root with a controlled corpus.

function makeFakeRepo() {
  const root = mkdtempSync(join(tmpdir(), 'mvnb-doc-drift-'));
  mkdirSync(join(root, 'concepts'));
  mkdirSync(join(root, 'quizzes'));
  writeFileSync(join(root, 'concepts', 'index.json'), JSON.stringify({
    topics: ['alpha', 'beta'],
  }));
  writeFileSync(join(root, 'concepts', 'sections.json'), JSON.stringify({
    sections: [
      { id: 's1', title: 'One', topics: ['alpha'] },
      { id: 's2', title: 'Two', topics: ['beta'] },
    ],
  }));
  writeFileSync(join(root, 'concepts', 'capstones.json'), JSON.stringify({
    capstones: [{ id: 'cap-1', title: 'Capstone' }],
  }));
  // alpha: 2 concepts, alpha-2 prereqs alpha-1. beta: 1 concept, prereqs alpha-1 (cross-topic).
  writeFileSync(join(root, 'concepts', 'alpha.json'), JSON.stringify({
    concepts: [
      { id: 'alpha-1', title: 'A1', anchor: 'a1', prereqs: [], blurb: '' },
      { id: 'alpha-2', title: 'A2', anchor: 'a2', prereqs: ['alpha-1'], blurb: '' },
    ],
  }));
  writeFileSync(join(root, 'concepts', 'beta.json'), JSON.stringify({
    concepts: [
      { id: 'beta-1', title: 'B1', anchor: 'b1', prereqs: ['alpha-1'], blurb: '' },
    ],
  }));
  // Quizzes: alpha-1 has v1+hard, alpha-2 has v1 only, beta-1 has v1+hard+expert.
  writeFileSync(join(root, 'quizzes', 'alpha.json'), JSON.stringify({
    quizzes: {
      'alpha-1': { questions: [{}, {}, {}], hard: [{}] },
      'alpha-2': { questions: [{}, {}] },
    },
  }));
  writeFileSync(join(root, 'quizzes', 'beta.json'), JSON.stringify({
    quizzes: {
      'beta-1': { questions: [{}], hard: [{}, {}], expert: [{}] },
    },
  }));
  return root;
}

// ─────────────────────────────────────────────────────────────────────────
// computeCorpusTruth shape + arithmetic.

{
  const root = makeFakeRepo();
  const truth = computeCorpusTruth(root);
  check('truth: topic count = 2', truth.topics === 2, `got ${truth.topics}`);
  check('truth: section count = 2', truth.sections === 2, `got ${truth.sections}`);
  check('truth: capstone count = 1', truth.capstones === 1, `got ${truth.capstones}`);
  check('truth: concept count = 3', truth.concepts === 3, `got ${truth.concepts}`);
  check('truth: prereq edge count = 2', truth.prereqs === 2, `got ${truth.prereqs}`);
  check('truth: cross-topic edge count = 1', truth.crossTopic === 1, `got ${truth.crossTopic}`);
  check('truth: v1 quiz count = 6', truth.v1 === 6, `got ${truth.v1}`);
  check('truth: hard quiz count = 3', truth.hard === 3, `got ${truth.hard}`);
  check('truth: expert quiz count = 1', truth.expert === 1, `got ${truth.expert}`);
  // alpha-2 lacks hard; beta-1 has hard. So 3 concepts, 2 with hard → 1 lacking.
  check('truth: lackingHard = 1', truth.lackingHard === 1, `got ${truth.lackingHard}`);
}

// Missing-files path: returns null, doesn't throw.
{
  const root = mkdtempSync(join(tmpdir(), 'mvnb-doc-drift-empty-'));
  const truth = computeCorpusTruth(root);
  check('truth: missing concept files returns null', truth === null,
    JSON.stringify(truth));
}

// ─────────────────────────────────────────────────────────────────────────
// detectSnapshotDrift — regex layer.

const TRUTH_FAKE = {
  topics: 5, sections: 2, capstones: 1, concepts: 10, prereqs: 12,
  crossTopic: 3, v1: 30, hard: 8, expert: 0, lackingHard: 4,
};

// Clean state: zero drift.
{
  const planText = `
- 5 topics, 10 concepts, 12 prereq edges (3 cross-topic), 1 capstones
- Quiz tiers: v1 = 30, hard = 8, expert = 0
- (4 concepts lack hard tier)
`;
  const readmeText = `pick any of the 1 capstones … the entire 10-concept graph`;
  const agentsText = `The 2 sections:`;
  const drifts = detectSnapshotDrift({ planText, readmeText, agentsText, truth: TRUTH_FAKE });
  check('clean snapshot: zero drifts', drifts.length === 0,
    `${drifts.length} drift(s): ${drifts.map(d => d.label).join(',')}`);
}

// Drifted: every numeric is wrong; every match should fire.
{
  const planText = `
- 9 topics, 99 concepts, 99 prereq edges (9 cross-topic), 9 capstones
- Quiz tiers: v1 = 99, hard = 99, expert = 9
- (9 concepts lack hard tier)
`;
  const readmeText = `pick any of the 9 capstones … the entire 99-concept graph`;
  const agentsText = `The 9 sections:`;
  const drifts = detectSnapshotDrift({ planText, readmeText, agentsText, truth: TRUTH_FAKE });
  // Expected drift labels:
  const expected = new Set([
    'topic count', 'concept count', 'prereq edges', 'cross-topic edges', 'capstone count',
    'v1 quiz count', 'hard quiz count', 'expert quiz count',
    'concepts lacking hard tier',
    'capstone count', 'concept-graph size',
    'section count',
  ]);
  // capstone count appears in both PLAN and README: total 12 distinct labels-by-file.
  check('drifted snapshot: PLAN topic count flagged',
    drifts.some(d => d.file === 'PLAN.md' && d.label === 'topic count'));
  check('drifted snapshot: PLAN v1 quiz count flagged',
    drifts.some(d => d.file === 'PLAN.md' && d.label === 'v1 quiz count'));
  check('drifted snapshot: PLAN concepts lacking hard flagged',
    drifts.some(d => d.file === 'PLAN.md' && d.label === 'concepts lacking hard tier'));
  check('drifted snapshot: README capstone count flagged',
    drifts.some(d => d.file === 'README.md' && d.label === 'capstone count'));
  check('drifted snapshot: README concept-graph size flagged',
    drifts.some(d => d.file === 'README.md' && d.label === 'concept-graph size'));
  check('drifted snapshot: AGENTS section count flagged',
    drifts.some(d => d.file === 'AGENTS.md' && d.label === 'section count'));
  check('drifted snapshot: at least 9 drifts reported',
    drifts.length >= 9, `${drifts.length} drift(s)`);
}

// Partial drift: only one number wrong; only that one should fire.
{
  const planText = `
- 5 topics, 99 concepts, 12 prereq edges (3 cross-topic), 1 capstones
- Quiz tiers: v1 = 30, hard = 8, expert = 0
- (4 concepts lack hard tier)
`;
  const drifts = detectSnapshotDrift({ planText, readmeText: '', agentsText: '', truth: TRUTH_FAKE });
  check('single-drift: exactly one finding',
    drifts.length === 1, `${drifts.length} drifts: ${drifts.map(d => d.label).join(',')}`);
  check('single-drift: it is the concept count',
    drifts[0] && drifts[0].label === 'concept count' && Number(drifts[0].claim) === 99,
    JSON.stringify(drifts[0]));
}

// Missing PLAN.md snapshot line: zero drifts (reported nothing to compare).
{
  const planText = `Random other prose with no snapshot line.`;
  const drifts = detectSnapshotDrift({ planText, readmeText: '', agentsText: '', truth: TRUTH_FAKE });
  check('missing snapshot line: zero drifts (no false positive)',
    drifts.length === 0, `${drifts.length} drift(s)`);
}

// ─────────────────────────────────────────────────────────────────────────
// extractRebuildProseList: the numbered step list must be read to its full
// extent, not a fixed char window. Regression for the bug where a >2000-char
// list silently dropped its tail (same class as the extractOnlyList fix #521).
{
  const items = [];
  for (let i = 1; i <= 60; i++) items.push(`${i}. \`script-${i}-with-a-deliberately-long-name.mjs --fix\``);
  const readme = `## All-in-one verification: the rebuild step list\n\n${items.join('\n')}\n\nSome trailing prose after the list.\n`;
  // Sanity: the list is well past the old 2000-char cap.
  const listChars = readme.indexOf('Some trailing') - readme.indexOf('1. `');
  check('prose-list fixture exceeds the old 2000-char window', listChars > 2000, `${listChars} chars`);
  const names = extractRebuildProseList(readme);
  check('prose-list captures all 60 entries (tail not truncated)',
    names && names.length === 60, `got ${names ? names.length : 'null'}`);
  check('prose-list captures the LAST entry (would fall off a fixed window)',
    !!names && names[names.length - 1] === 'script-60-with-a-deliberately-long-name',
    names ? names[names.length - 1] : 'null');
  check('prose-list stops at the first non-numbered line (no trailing-prose bleed)',
    !!names && names.every((n) => n.startsWith('script-')));
}

// ─────────────────────────────────────────────────────────────────────────
// findStorageKeyDrift: every quoted mvnb.* key in code must be listed in
// AGENTS.md; prefix keys match a placeholder-suffixed doc entry.
{
  const codeFiles = [
    { path: 'js/a.js', text: `var KEY = 'mvnb.listed.v1'; localStorage.getItem("mvnb.unlisted");` },
    { path: 'b.html', text: `<script>const k = 'mvnb.layout.v5.' + hash; const u = 'mvnb.unlisted';</script>` },
    { path: 'js/c.js', text: `// prose mentioning mvnb.unquoted.key is not a key` },
  ];
  const agentsText = 'Keys: `mvnb.listed.v1` (x), `mvnb.layout.v5.<hash>` (y), `mvnb.stale` (z).';
  const { undocumented, unused } = findStorageKeyDrift({ codeFiles, agentsText });
  check('storage keys: the one unlisted key is reported',
    undocumented.length === 1 && undocumented[0].key === 'mvnb.unlisted', JSON.stringify(undocumented));
  check('storage keys: report names every file using it',
    undocumented[0] && undocumented[0].files.join(',') === 'b.html,js/a.js', JSON.stringify(undocumented[0]));
  check('storage keys: prefix key matches a `<placeholder>`-suffixed doc entry',
    !undocumented.some((u) => u.key === 'mvnb.layout.v5.'));
  check('storage keys: unquoted mention is not treated as a key',
    !undocumented.some((u) => u.key === 'mvnb.unquoted.key'));
  check('storage keys: a listed key no code uses is reported as unused',
    unused.length === 1 && unused[0] === 'mvnb.stale', JSON.stringify(unused));
  const clean = findStorageKeyDrift({ codeFiles: codeFiles.slice(0, 1), agentsText: agentsText + ' `mvnb.unlisted`' });
  check('storage keys: fully listed code reports nothing undocumented', clean.undocumented.length === 0);
}

// storageCodeFiles: the code that reads and writes browser storage is the
// static site's js/ and pages, and the web-app prototype's client source under
// app/src (its keys are listed in AGENTS.md too). The prototype's tests and
// installed packages quote keys without owning them.
{
  const root = mkdtempSync(join(tmpdir(), 'doc-drift-storage-'));
  const put = (rel, text) => { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), text); };
  put('js/a.js', `localStorage.getItem('mvnb.site.v1');`);
  put('page.html', `<script>sessionStorage.getItem('mvnb.page.v1')</script>`);
  put('content/topic.json', '{}');
  put(relative(root, topicPagePath(root, 'topic')), `<script>localStorage.getItem('mvnb.topic.v1')</script>`);
  put('sections/s.html', `<script>localStorage.getItem('mvnb.section.v1')</script>`);
  put('app/src/client/history.ts', `const QUEUE_KEY = 'mvnb.app.queue.v1';`);
  put('app/src/pages/index.astro', `<script>localStorage.getItem('mvnb.app.page.v1')</script>`);
  put('app/tests/browser/live.spec.ts', `const K = 'mvnb.test.only.v1';`);
  put('app/node_modules/pkg/index.js', `const K = 'mvnb.vendor.v1';`);
  const paths = storageCodeFiles(root).map((f) => f.path).sort();
  check('storage files: js/, root pages, sections/ and app/src are scanned',
    JSON.stringify(paths) === JSON.stringify(['app/src/client/history.ts', 'app/src/pages/index.astro', 'js/a.js', 'page.html', 'sections/s.html', 'topic.html']),
    JSON.stringify(paths));
  const agentsText = '`mvnb.site.v1` `mvnb.page.v1` `mvnb.topic.v1` `mvnb.section.v1` `mvnb.app.queue.v1` `mvnb.app.page.v1`';
  const { undocumented, unused } = findStorageKeyDrift({ codeFiles: storageCodeFiles(root), agentsText });
  check('storage files: a key only the web-app prototype uses is not reported unused',
    undocumented.length === 0 && unused.length === 0, JSON.stringify({ undocumented, unused }));
}

// ─────────────────────────────────────────────────────────────────────────
// Exit code: every finding the report marks a failure ([x]) gates; warnings
// ([!]) never do. Forks the real script against a fixture tree via
// MV_REPO_ROOT. A stale step list once printed [x] and exited 0.

{
  const auditScript = join(dirname(fileURLToPath(import.meta.url)), 'audit-doc-drift.mjs');
  const STEPS_SRC = `const STEPS = [
  { name: 'alpha', script: 'build-alpha.mjs', fix: false },
  { name: 'beta',  script: 'check-beta.mjs',  fix: false },
];\n`;
  const readmeFor = (stepLines, onlyNames, rows) =>
    `# scripts\n\n| Script | What |\n|---|---|\n${rows.map((r) => `| \`${r}\` | x |`).join('\n')}\n\n` +
    `### All-in-one verification\n\n${stepLines.map((l, i) => `${i + 1}. \`${l}\``).join('\n')}\n\n` +
    `\`--only <step>\` runs one step. Valid names: ${onlyNames.map((n) => `\`${n}\``).join(', ')}.\n`;
  const allScripts = ['build-alpha.mjs', 'check-beta.mjs', 'rebuild.mjs'];
  function fixture(readme, extraScripts = []) {
    const root = mkdtempSync(join(tmpdir(), 'mvnb-doc-drift-exit-'));
    mkdirSync(join(root, 'scripts'));
    mkdirSync(join(root, 'js'));
    mkdirSync(join(root, 'content'));
    writeFileSync(join(root, 'scripts', 'rebuild.mjs'), STEPS_SRC);
    for (const f of ['build-alpha.mjs', 'check-beta.mjs', ...extraScripts]) writeFileSync(join(root, 'scripts', f), '');
    writeFileSync(join(root, 'scripts', 'README.md'), readme);
    writeFileSync(join(root, 'AGENTS.md'), 'See `rebuild.mjs`.\n');
    writeFileSync(join(root, 'PLAN.md'), '# Plan\n');
    return root;
  }
  const run = (root) => spawnSync(process.execPath, [auditScript], {
    env: { ...process.env, MV_REPO_ROOT: root }, encoding: 'utf8',
  });

  const clean = run(fixture(readmeFor(['build-alpha.mjs', 'check-beta.mjs'], ['alpha', 'beta'], allScripts)));
  check('exit: in-sync docs exit 0', clean.status === 0, clean.stdout + clean.stderr);

  const staleSteps = run(fixture(readmeFor(['build-alpha.mjs'], ['alpha', 'beta'], allScripts)));
  check('exit: stale step list exits 1', staleSteps.status === 1, staleSteps.stdout);
  check('exit: stale step list is reported', /step list mismatch/.test(staleSteps.stdout), staleSteps.stdout);

  const staleOnly = run(fixture(readmeFor(['build-alpha.mjs', 'check-beta.mjs'], ['beta', 'alpha'], allScripts)));
  check('exit: stale --only list exits 1', staleOnly.status === 1, staleOnly.stdout);

  const ghost = run(fixture(readmeFor(['build-alpha.mjs', 'check-beta.mjs'], ['alpha', 'beta'], [...allScripts, 'gone.mjs'])));
  check('exit: reference to a missing script exits 1', ghost.status === 1, ghost.stdout);

  const advisory = run(fixture(readmeFor(['build-alpha.mjs', 'check-beta.mjs'], ['alpha', 'beta'], allScripts), ['uncatalogued.mjs']));
  check('exit: advisory-only findings (a missing catalog row) exit 0',
    advisory.status === 0 && /\[!\] row missing: uncatalogued\.mjs/.test(advisory.stdout), advisory.stdout);
}

console.log('');
if (failures.length === 0) {
  console.log(`test-doc-drift: all assertions passed.`);
  process.exit(0);
} else {
  console.error(`test-doc-drift: ${failures.length} failure(s):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
