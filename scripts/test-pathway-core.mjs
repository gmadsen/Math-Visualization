#!/usr/bin/env node
// ABOUTME: Unit tests for js/pathway-core.js, the logic behind pathway.html: the route to a goal in study order,
// ABOUTME: grouped by topic, the next concept to study, what fits on screen, the goal a visit opens on, the copied plan.
//
// js/pathway-core.js is a browser IIFE; it is loaded here under a stub window,
// the way test-topics-core.mjs loads js/topics-core.js.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = new Function('window', readFileSync(join(repoRoot, 'js', 'pathway-core.js'), 'utf8') + '\nreturn window.MVPathwayCore;')({});

// A concept graph: id -> { topic, prereqs }, page order = insertion order per topic.
function graph(rows) {
  const m = new Map();
  for (const [id, topic, prereqs = []] of rows) m.set(id, { id, topic, prereqs });
  return m;
}
const byTitle = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

test('closure: the goal and every concept it needs, transitively; unknown prereqs ignored', () => {
  const g = graph([['a', 'T'], ['b', 'T', ['a']], ['c', 'U', ['b', 'ghost']], ['x', 'U']]);
  assert.deepEqual([...P.closure('c', g)].sort(), ['a', 'b', 'c']);
  assert.deepEqual([...P.closure('a', g)], ['a']);
});

test('route: prerequisites first, each topic kept together, page order inside a topic, goal last on its own', () => {
  // Topic Alg: a1 -> a2 ; topic Top: t1 ; topic Goal: g1 (needs a2, t1) -> goal
  const g = graph([
    ['a2', 'Alg', ['a1']], ['a1', 'Alg'],
    ['t1', 'Top'],
    ['g1', 'Goal', ['a2', 't1']], ['goal', 'Goal', ['g1']],
  ]);
  const r = P.route('goal', g, byTitle);
  assert.deepEqual(r.groups.map((x) => [x.topic, x.ids]), [['Alg', ['a1', 'a2']], ['Top', ['t1']], ['Goal', ['g1']]]);
  assert.equal(r.goal, 'goal');
  assert.deepEqual(r.order, ['a1', 'a2', 't1', 'g1', 'goal']);
});

test('route: a topic-level cycle still yields an order that respects every prerequisite', () => {
  // A's second concept needs B's first, B's second needs A's first.
  const g = graph([
    ['a1', 'A'], ['a2', 'A', ['b1']],
    ['b1', 'B'], ['b2', 'B', ['a1']],
    ['goal', 'G', ['a2', 'b2']],
  ]);
  const r = P.route('goal', g, byTitle);
  const pos = new Map(r.order.map((id, i) => [id, i]));
  for (const id of r.order) for (const p of g.get(id).prereqs) assert.ok(pos.get(p) < pos.get(id), `${p} before ${id}`);
  // Every concept appears once, in some group, and the goal is not in any group.
  assert.deepEqual(r.groups.flatMap((x) => x.ids).sort(), ['a1', 'a2', 'b1', 'b2']);
});

test('route: a goal with no prerequisites is a route of one, no groups', () => {
  const r = P.route('a', graph([['a', 'T']]), byTitle);
  assert.deepEqual(r.groups, []);
  assert.deepEqual(r.order, ['a']);
});

test('route: topics with nothing between them are ordered by the topic comparator', () => {
  const g = graph([['z1', 'Zeta'], ['m1', 'Alpha'], ['goal', 'G', ['z1', 'm1']]]);
  assert.deepEqual(P.route('goal', g, byTitle).groups.map((x) => x.topic), ['Alpha', 'Zeta']);
  const rev = (a, b) => byTitle(b, a);
  assert.deepEqual(P.route('goal', g, rev).groups.map((x) => x.topic), ['Zeta', 'Alpha']);
});

test('nextStep: the first ready concept in route order, or null when none is ready', () => {
  const st = { a: 'mastered', b: 'ready', c: 'ready', d: 'locked' };
  assert.equal(P.nextStep(['a', 'b', 'c', 'd'], (id) => st[id]), 'b');
  assert.equal(P.nextStep(['a', 'd'], (id) => st[id]), null);
});

test('counts: mastered, ready and locked over a list', () => {
  const st = { a: 'mastered', b: 'ready', c: 'locked', d: 'locked' };
  assert.deepEqual(P.counts(['a', 'b', 'c', 'd'], (id) => st[id]), { total: 4, mastered: 1, ready: 1, locked: 2 });
});

test('chooseOpen: everything if it fits, else the next step\'s topic and the ones after it while they fit', () => {
  const groups = [{ ids: ['a', 'b'] }, { ids: ['c', 'd', 'e'] }, { ids: ['f'] }, { ids: ['g', 'h', 'i', 'j'] }];
  // 4 headings + goal row = 5 rows; all concepts add 10.
  assert.deepEqual([...P.chooseOpen(groups, 15, 1)], [0, 1, 2, 3]);
  assert.deepEqual([...P.chooseOpen(groups, 9, 1)], [1, 2]);
  assert.deepEqual([...P.chooseOpen(groups, 8, 1)], [1]);
  assert.deepEqual([...P.chooseOpen(groups, 7, 1)], []);
  // A later topic that does not fit stops the run: topics stay open in one stretch.
  assert.deepEqual([...P.chooseOpen(groups, 12, 0)], [0, 1, 2]);
  assert.deepEqual([...P.chooseOpen(groups, 9, -1)], []);
});

test('resolveGoal: ?goal= concept, ?goal= or ?capstone= capstone id, then the stored goal, then the default', () => {
  const known = new Set(['g1', 'g2', 'c9']);
  const caps = new Map([['capstone-one', 'g1'], ['capstone-two', 'g2']]);
  const r = (q, stored) => P.resolveGoal(new URLSearchParams(q), stored, (id) => known.has(id), caps, 'g1');
  assert.equal(r('goal=c9'), 'c9');
  assert.equal(r('goal=capstone-two'), 'g2');
  assert.equal(r('capstone=capstone-two'), 'g2');
  assert.equal(r('goal=nope', 'g2'), 'g2');
  assert.equal(r('', 'c9'), 'c9');
  assert.equal(r('', 'stale'), 'g1');
  assert.equal(r(''), 'g1');
});

test('planMarkdown: a heading, then each topic in route order with links, goal last', () => {
  const g = graph([['a1', 'Alg'], ['goal', 'G', ['a1']]]);
  const r = P.route('goal', g, byTitle);
  const info = {
    a1: { title: 'Groups', href: 'abstract-algebra.html#groups' },
    goal: { title: 'Solvability', href: 'galois.html#solv' },
  };
  const md = P.planMarkdown('Galois solvability', r, (id) => info[id], (t) => ({ Alg: 'Abstract algebra' }[t]));
  assert.equal(md, [
    '# Route to Galois solvability', '',
    '2 concepts, prerequisites first.', '',
    '## Abstract algebra', '', '- [Groups](abstract-algebra.html#groups)', '',
    '## Goal', '', '- [Solvability](galois.html#solv)', '',
  ].join('\n'));
});

test('masteredMarkdown: mastered concepts by field, then topic, in the order given; none is an empty list', () => {
  const fields = [
    { title: 'Algebra', topics: [{ title: 'Groups', concepts: [{ title: 'Cosets', blurb: 'Left and right.', mastered: true }, { title: 'Sylow', mastered: false }] }] },
    { title: 'Analysis', topics: [{ title: 'Limits', concepts: [{ title: 'Epsilon', mastered: false }] }] },
  ];
  assert.equal(P.masteredMarkdown(fields, '2026-12-14'), [
    '# Concepts I have mastered', '', '1 concept, as of 2026-12-14.', '',
    '## Algebra', '', '### Groups', '', '- **Cosets**: Left and right.', '',
  ].join('\n'));
  assert.equal(P.masteredMarkdown([], '2026-12-14'), '# Concepts I have mastered\n\n0 concepts, as of 2026-12-14.\n');
});

test('uses: the later concepts that use one directly, in route order, each with its reason or none', () => {
  const g = graph([['a', 'T'], ['b', 'T', ['a']], ['c', 'U', ['b', 'a']], ['x', 'U', ['a']]]);
  const why = { c: { a: 'c divides by a.' } };
  const reason = (user, id) => (why[user] || {})[id];
  const order = P.route('c', g, byTitle).order;
  assert.deepEqual(P.uses('a', order, g, reason), [{ id: 'b', why: '' }, { id: 'c', why: 'c divides by a.' }]);
  assert.deepEqual(P.uses('c', order, g, reason), []);
});
