#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the proof theory page (js/figures/proof-cells-scene.mjs), without a browser: the
// ABOUTME: sequent rules against truth tables, the copies of a lemma, the hydra's ordinals, the goals and the picture.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLAIMS, GOALS, buttons, chopped, closed, copied, cuts, draw, height, leaves, neighbour, opening, ordinal, pressed, readoutTeX, rule, settle, size, sizeOf, span, steps, stuck, written } from '../js/figures/proof-cells-scene.mjs';

const MODES = ['prove', 'copies', 'hydra'];
/** Every state the reader can reach from the opening state of a goal. */
function reachable(mode, goal) {
  const seen = new Map(), queue = [opening(mode, goal)];
  while (queue.length) { const s = queue.pop(), key = JSON.stringify(s); if (seen.has(key)) continue; seen.set(key, s); for (const k of buttons(mode, s)) queue.push(pressed(mode, s, k)); }
  return [...seen.values()];
}
const all = Object.fromEntries(MODES.map((m) => [m, [0, 1, 2].map((g) => reachable(m, g))]));
const value = (f, v) => (typeof f === 'string' ? v[f] : f[0] === '¬' ? !value(f[1], v) : f[0] === '→' ? !value(f[1], v) || value(f[2], v) : f[0] === '∧' ? value(f[1], v) && value(f[2], v) : value(f[1], v) || value(f[2], v));
const cases = [0, 1, 2, 3].map((i) => ({ p: !!(i & 1), q: !!(i & 2) }));
const holds = (s, v) => s.left.some((f) => !value(f, v)) || s.right.some((f) => value(f, v));

test('prove: a sequent holds in a case exactly when all premises of each of its rules do', () => {
  const small = ['p', 'q', ['¬', 'p'], ...['→', '∧', '∨'].map((o) => [o, 'p', 'q'])];
  for (const f of [...small, ...['→', '∧', '∨'].map((o) => [o, small[3], 'q'])]) for (const g of small) for (const side of ['left', 'right']) {
    if (typeof f === 'string') continue;
    const s = side === 'left' ? { left: [f], right: [g] } : { left: [g], right: [f] };
    for (const v of cases) assert.equal(holds(s, v), rule(s, side, 0).kids.every((k) => holds(k, v)));
  }
});

test('prove: a finished derivation proves the claim or shows a case in which it is false', () => {
  CLAIMS.forEach((claim, g) => {
    const valid = cases.every((v) => holds(claim, v)), ends = all.prove[g].filter((s) => !buttons('prove', s).length);
    assert.ok(ends.length && valid === (g !== 2));
    for (const s of ends) {
      assert.equal(leaves(s.tree).every(closed), valid);
      for (const q of leaves(s.tree).filter(stuck)) assert.ok(!holds(claim, { p: q.left.includes('p'), q: q.left.includes('q') }));
    }
  });
  assert.deepEqual([...new Set(all.prove[1].filter((s) => !buttons('prove', s).length).map((s) => size(s.tree)))].sort(), [5, 6]);
});

test('copies: every order ends with 16 steps after three to seven presses, and a copy has the cuts of the original', () => {
  const ends = all.copies[0].filter((s) => !cuts(s.apart).length);
  assert.ok(ends.every((s) => steps(s.apart) === 16));
  assert.deepEqual([...new Set(ends.map((s) => s.presses))].sort(), [3, 4, 5, 6, 7]);
  assert.deepEqual([cuts([]), steps([]), copied([], 1), cuts([1]), copied([2, 4], 1)], [[1, 2, 4], 2, [1], [2, 3, 4, 6], [1, 2, 3, 4, 6]]);
  assert.ok(written([1], 3) && !written([], 3));
});

test('hydra: each cut makes the ordinal smaller, and every battle takes ten to thirteen cuts', () => {
  const rank = (n) => [2, 1, 0].map((k) => n.filter((x) => x === k).length);
  for (const s of all.hydra[0]) for (const k of buttons('hydra', s)) { const a = rank(s.necks), b = rank(pressed('hydra', s, k).necks), i = a.findIndex((x, j) => x !== b[j]); assert.ok(b[i] < a[i]); }
  assert.deepEqual([...new Set(all.hydra[0].filter((s) => !s.necks.length).map((s) => s.presses))].sort(), [10, 11, 12, 13]);
  assert.deepEqual(chopped([2, 0], 1, 3), [1, 1, 1, 1, 0]);
  assert.deepEqual([[2], [1, 1], [1, 0, 0], []].map(ordinal), ['ω²', 'ω·2', 'ω + 2', '0']);
});

test('each possible goal can be met, no impossible one is, and none is met at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    assert.equal(all[mode][i].some((s) => g.check(s) === true), !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode, i)), true);
  });
});

test('readouts are short, the picture fits, and the keyboard reaches every button', () => {
  for (const mode of MODES) for (const s of all[mode].flat()) {
    const t = readoutTeX(mode, s), [W, H] = sizeOf(mode), svg = draw(mode, s, 0), list = buttons(mode, s);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((m) => +m[1]).sort((a, b) => a - b), [...list].sort((a, b) => a - b));
    assert.ok(!draw(mode, s).includes('data-cell'));
    if (mode === 'prove') for (const [, x] of svg.matchAll(/<text x="([\d.]+)"[^>]*font-size="13"[^>]*>[→∧∨¬]/g)) assert.ok(+x + 24 <= W, `the rule name at ${x} is cut off`);
    if (mode === 'prove') assert.ok(span(s.tree) + 10 <= W && height(s.tree) * 44 <= H, `${span(s.tree)} ${height(s.tree)}`);
    if (!list.length) { assert.equal(settle(mode, s, 0), -1); continue; }
    let at = settle(mode, s, 0); const seen = new Set([at]);
    while (neighbour(mode, at, -1, 0, s) !== at) at = neighbour(mode, at, -1, 0, s);
    for (;;) { seen.add(at); const next = neighbour(mode, at, 1, 0, s); if (next === at) break; at = next; }
    assert.equal(seen.size, list.length);
  }
});
