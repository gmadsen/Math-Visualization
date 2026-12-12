#!/usr/bin/env node
// ABOUTME: Unit tests for the "which commit dates this topic" decision in
// ABOUTME: scripts/build-recent-updates.mjs, driven by synthetic histories (no git repo needed).
//
// Each history is one topic's commits, newest first, as the builder sees them:
// `topicCount` is how many distinct topics' content/quiz files the commit
// touched (its footprint).

import { datingCommit, parseTopicHistories, SWEEP_MIN_TOPICS } from './build-recent-updates.mjs';

const failures = [];
function check(name, cond, detail) {
  if (!cond) failures.push(`${name}${detail ? ': ' + detail : ''}`);
}
const commit = (message, topicCount, date = '2026-01-01') => ({ date, message, topicCount });

// 1. A corpus sweep on top of a real edit: the real edit dates the topic.
{
  const edit = commit('fix(galois-theory): correct the Artin lemma proof', 1);
  const history = [
    commit('feat(tours): tour-guide banner on stop pages (?tour= + sessionStorage handoff) (#534)', 38),
    edit,
    commit('feat: galois-theory — new topic', 4),
  ];
  check('sweep over real edit → real edit', datingCommit(history) === edit, datingCommit(history)?.message);
}

// 2. A topic whose only commit is its creation in a multi-topic PR (new topics
//    plus callback asides in their neighbours) surfaces with that commit, even
//    when the PR's footprint is sweep-sized.
{
  const small = commit('feat: 3 more gap topics', 3);
  check('created in 3-topic PR → creation', datingCommit([small]) === small, datingCommit([small])?.message);
  const wide = commit('feat: 6 new topics + cross-links', SWEEP_MIN_TOPICS + 4);
  check('created in sweep-sized PR → creation', datingCommit([wide]) === wide, datingCommit([wide])?.message);
}

// 3. A topic touched only by sweeps since its creation has not been updated
//    since it was created, so the creation commit dates it. (The old fallback,
//    "newest commit", reported the latest sweep instead.)
{
  const creation = commit('feat: spectral-graph-theory — new topic', 4, '2026-04-26');
  const history = [
    commit('feat: big rearchitecture', 211, '2026-12-01'),
    commit('chore(content): re-extract every topic', 211, '2026-08-01'),
    creation,
  ];
  check('only sweeps since creation → creation', datingCommit(history) === creation, datingCommit(history)?.message);
}

// 4. The motivating case: a squash-merged sweep under a non-mechanical title
//    must not date the topic.
{
  const edit = commit('feat(widgets): drag the Frobenius orbit', 2, '2026-06-01');
  const history = [commit('feat: big rearchitecture', 211, '2026-12-01'), edit];
  check('non-mechanical-title sweep ignored', datingCommit(history) === edit, datingCommit(history)?.message);
}

// 5. Threshold boundary: one topic short of a sweep still dates.
{
  const edge = commit('fix(quizzes): author real questions across banks', SWEEP_MIN_TOPICS - 1);
  const history = [commit('fix: batch pass', SWEEP_MIN_TOPICS), edge, commit('feat: new topic', 1)];
  check('footprint < SWEEP_MIN_TOPICS dates', datingCommit(history) === edge, datingCommit(history)?.message);
}

// 6. No history → null (the builder skips the topic).
check('empty history → null', datingCommit([]) === null);

// 7. The subject line plays no part: a narrow commit dates its topic whatever
//    it is called.
{
  const narrow = commit('chore(content): normalize escapes', 2);
  const history = [narrow, commit('feat: new topic', 1)];
  check('narrow commit dates regardless of title', datingCommit(history) === narrow, datingCommit(history)?.message);
}

// 8. Parsing one `git log --name-only` pass into per-topic histories: footprint
//    counts distinct topics (content + quiz file of one topic count once), and
//    non-topic paths are ignored.
{
  const log =
    '\0' + '2026-06-14\tfeat(tours): banner\n\ncontent/a.json\nquizzes/a.json\ncontent/b.json\nquizzes/bundle.js\n\n' +
    '\0' + '2026-05-01\tfix(a): typo\n\nquizzes/a.json\n';
  const h = parseTopicHistories(log);
  const a = h.get('a') || [];
  check('parse: topic a has 2 commits newest first',
    a.length === 2 && a[0].message === 'feat(tours): banner' && a[1].message === 'fix(a): typo',
    JSON.stringify(a));
  check('parse: footprint counts distinct topics', a[0]?.topicCount === 2 && a[1]?.topicCount === 1,
    JSON.stringify(a));
  check('parse: date carried', a[1]?.date === '2026-05-01', JSON.stringify(a[1]));
  check('parse: non-topic paths ignored', !h.has('bundle') && h.get('b')?.length === 1, JSON.stringify([...h.keys()]));
}

if (failures.length) {
  console.error(`test-build-recent-updates: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  [x] ${f}`);
  process.exit(1);
}
console.log('test-build-recent-updates: all 8 suites passed');
process.exit(0);
