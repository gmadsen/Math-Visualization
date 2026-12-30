#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the descriptive set theory page (js/figures/borel-cells-scene.mjs), without a
// ABOUTME: browser: the coded sets against their meaning, the derivative of a point set, the game, goals and keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, OFTEN, TRIED, buttons, draw, left, levels, member, members, neighbour, opening, points, pressed, readoutTeX, settle, sizeOf, wins } from '../js/figures/borel-cells-scene.mjs';

const MODES = ['code', 'derive', 'game'];
function reachable(mode) {
  const seen = new Map(), queue = [opening(mode)];
  while (queue.length) { const s = queue.pop(), key = JSON.stringify(s); if (seen.has(key)) continue; seen.set(key, s); for (const k of buttons(mode, s)) queue.push(pressed(mode, s, k)); }
  return [...seen.values()];
}
const all = Object.fromEntries(MODES.map((m) => [m, reachable(m)]));

test('code: every form means what its operations say', () => {
  // What each sequence tried has: a digit, infinitely many of it, only finitely many of the other one; and its first digit.
  const FACTS = [['0', '0', 0], ['01', '0', 1], ['1', '1', 1], ['01', '1', 0], ['01', '01', 0], ['01', '01', 0]];
  assert.equal(all.code.length, 16);
  for (const { f } of all.code) TRIED.forEach((t, i) => {
    const [outer, inner, low, zero] = f, want = zero ? '0' : '1', other = zero ? '1' : '0', [has, often, first] = FACTS[i];
    const starts = String(first) === want;
    const truth = low
      ? (inner ? (outer ? !has.includes(other) : starts) : (outer ? starts : has.includes(want)))
      : (inner ? (outer ? !has.includes(other) : !often.includes(other)) : (outer ? often.includes(want) : has.includes(want)));
    assert.equal(member(f, t.at), truth, `${f} on ${t.name}`);
  });
  for (const t of TRIED) for (let m = 0; m < t.name.length - 1; m++) assert.equal(String(t.at(m)), t.name[m], `${t.name} at ${m}`);
});

test('code: the class comes from the first infinite operation', () => {
  assert.deepEqual(levels(OFTEN), ['open', 'G_\\delta']); assert.deepEqual(levels([false, true, false, false]), ['closed', 'F_\\sigma']);
  assert.deepEqual(levels([false, true, true, false]), ['clopen', 'open']); assert.deepEqual(levels([true, false, true, false]), ['clopen', 'closed']);
  assert.deepEqual([levels([false, false, false, false])[1], levels([true, true, false, false])[1]], ['open', 'closed']);
  assert.equal(all.code.filter((s) => members(s.f) === members(OFTEN)).length, 1);
});

test('derive: taking away the points of rank 0 gives the set one rank lower, and all points are apart', () => {
  for (const r of [1, 2, 3]) {
    const kept = points(r, 0, 400).filter(([, k]) => k > 0).map(([x, k]) => [x, k - 1]), lower = points(r - 1, 0, 400);
    for (const [x, k] of lower) if (k === r - 1) assert.ok(kept.some(([y, j]) => Math.abs(x - y) < 1e-9 && j === k));
    assert.equal(kept.filter(([, k]) => k === r - 1).length, 1);
    const xs = points(r, 0, 400).map(([x]) => x); assert.equal(new Set(xs).size, xs.length); assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= 400);
  }
  for (const s of all.derive) assert.equal(left(s) < 0, s.d === s.k + 1);
});

test('game: exactly one player has a strategy that beats every play of the other', () => {
  for (const { A } of all.game) {
    const at = (a, b, c) => A[4 * a + 2 * b + c], two = [0, 1];
    const one = two.some((a) => two.every((b) => two.some((c) => at(a, b, c)))), other = two.every((a) => two.some((b) => two.every((c) => !at(a, b, c))));
    assert.equal(wins(A), one); assert.equal(one, !other);
  }
  assert.equal(all.game.length, 256);
});

test('each possible goal can be met, no impossible one is, and none is met at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    assert.equal(all[mode].some((s) => g.check(s) === true), !g.impossible, `${mode} goal ${i + 1}`);
    for (const s of all[mode]) { const v = g.check(s); assert.ok(v === true || (typeof v === 'string' && !/undefined|NaN/.test(v))); }
    assert.notEqual(g.check(opening(mode)), true);
  });
});

test('readouts are short and the keyboard reaches every button', () => {
  for (const mode of MODES) for (const s of all[mode]) {
    const t = readoutTeX(mode, s), svg = draw(mode, s, 0), list = buttons(mode, s);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((m) => +m[1]).sort(), [...list].sort());
    assert.ok(!draw(mode, s).includes('data-cell'));
    if (!list.length) { assert.equal(settle(mode, s, 0), -1); continue; }
    let at = list[0]; const seen = new Set([at]);
    for (let i = 0; i < 8; i++) { at = neighbour(mode, at, 1, 0, s); seen.add(at); }
    assert.equal(seen.size, list.length); assert.ok(list.includes(settle(mode, s, 2))); assert.equal(sizeOf(mode)[0], 480);
  }
});
