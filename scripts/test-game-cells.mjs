#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the combinatorial games page (js/figures/game-cells-scene.mjs), without a browser:
// ABOUTME: lost numbers, Nim, values, dominoes and stalks against a direct search, the goals, readouts and keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, LAST, STARTS, answer, buttons, cut, draw, fits, lost, mex, mirrored, neighbour, opening, outcome, parts, plain, pressed, readoutTeX, settle, sizeOf, value, winning, xor } from '../js/figures/game-cells-scene.mjs';

const MODES = ['marks', 'nim', 'mex', 'domino', 'stalk'];
/** Every state that can be reached in a goal. */
function reachable(mode, goal) {
  const seen = new Map(), queue = [opening(mode, goal)];
  while (queue.length) { const s = queue.pop(), key = JSON.stringify(s); if (seen.has(key)) continue; seen.set(key, s); for (const k of buttons(mode, s)) queue.push(pressed(mode, s, k)); }
  return [...seen.values()];
}
const all = Object.fromEntries(MODES.map((m) => [m, [0, 1, 2].map((g) => reachable(m, g))]));
const cached = (f) => { const m = new Map(); return (...a) => { const k = JSON.stringify(a); if (!m.has(k)) m.set(k, f(...a)); return m.get(k); }; };

test('marks: a number is lost exactly when no allowed move leads to a lost number', () => {
  assert.equal(all.marks[0].length, 64);
  const wins = cached((S, n) => S.some((ok, i) => ok && n >= i + 1 && !wins(S, n - i - 1)));
  for (const { S } of all.marks[0]) lost(S).forEach((v, n) => assert.equal(v, !wins(S, n)));
  assert.equal(lost([true]).length, LAST + 1);
});

test('nim: the mover loses exactly when all columns are even, and the computer never misses a win', () => {
  const wins = cached((h) => h.some((n, i) => Array.from({ length: n }, (_, j) => h.map((v, k) => (k === i ? j : v))).some((g) => !wins(g))));
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) {
    const h = [a, b, c];
    assert.equal(wins(h), xor(h) !== 0);
    if (!a && !b && !c) continue;
    const [i, left] = answer(h);
    assert.ok(left >= 0 && left < h[i]);
    if (xor(h)) assert.equal(xor(h.map((v, k) => (k === i ? left : v))), 0);
  }
  assert.deepEqual(STARTS.map((h) => xor(h) === 0), [false, false, true]);
  assert.equal(all.nim[0].filter((s) => GOALS.nim[0].check(s) === true).length, 1);
});

test('mex: with a heap beside it, the mover loses exactly when the value is the size of the heap', () => {
  // G has options that behave like heaps of 0, …, 4 coins.
  const heaps = cached((a, b) => { for (let i = 0; i < a; i++) if (!heaps(i, b)) return true; for (let i = 0; i < b; i++) if (!heaps(a, i)) return true; return false; });
  const G = cached((E, H) => E.some((v, i) => v && !heaps(i, H)) || Array.from({ length: H }, (_, i) => i).some((i) => !G(E, i)));
  for (const { E, H } of all.mex[0]) assert.equal(G(E, H), mex(E) !== H);
  assert.equal(all.mex[0].length, 32 * 6);
});

test('domino: the outcome agrees with a direct search, and the winning move shown wins', () => {
  const wins = cached((D, left) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const r2 = r + +left, c2 = c + +!left; if (r2 < 3 && c2 < 3 && D[3 * r + c] && D[3 * r2 + c2] && !wins(D.map((v, k) => v && k !== 3 * r + c && k !== 3 * r2 + c2), !left)) return true; } return false; });
  assert.equal(all.domino[0].length, 512);
  const swap = { Left: 'Right', Right: 'Left', first: 'first', second: 'second' };
  for (const { D } of all.domino[0]) {
    for (const left of [true, false]) {
      const w = winning(D, left); assert.equal(!!w, wins(D, left));
      if (w) assert.ok(fits(D, left).some(([a, b]) => a === w[0] && b === w[1]) && !wins(D.map((v, k) => v && !w.includes(k)), !left));
    }
    assert.equal(outcome(mirrored(D)), swap[outcome(D)]);
  }
});

test('stalk: the value is the simplest number between the best cuts, and adding values decides sums', () => {
  // The simplest number between two bounds, in units of 1/32: the integer nearest 0, or else the smallest denominator.
  const between = (l, r) => { for (let step = 32; step >= 1; step /= 2) for (let q = 0; q <= 8 * 32; q += step) for (const v of [q, -q]) if ((l === null || v > l) && (r === null || v < r)) return v; return NaN; };
  for (const { P } of all.stalk[0]) {
    assert.equal(value(P), between(cut(P, true), cut(P, false)), plain(value(P)));
    assert.equal(value(P.map((v) => !v)), -value(P)); assert.equal(parts(P).length, P.length);
  }
  assert.equal(all.stalk[0].length, 2 + 4 + 8 + 16 + 32 + 64);
  const wins = cached((stalks, left) => stalks.some((P, i) => P.some((c, j) => c === left && !wins(stalks.map((Q, k) => (k === i ? Q.slice(0, j) : Q)), !left))));
  const small = all.stalk[0].map((s) => s.P).filter((P) => P.length <= 3);
  for (const P of small) for (const Q of small) {
    const v = value(P) + value(Q);
    assert.equal(wins([P, Q], true), v > 0); assert.equal(wins([P, Q], false), v < 0);
  }
});

test('each possible goal can be met, no impossible one is, and none is met at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    assert.equal(all[mode][i].some((s) => g.check(s) === true), !g.impossible, `${mode} goal ${i + 1}`);
    for (const s of all[mode][i]) { const v = g.check(s); assert.ok(v === true || (typeof v === 'string' && !/undefined|NaN/.test(v))); }
    assert.notEqual(g.check(opening(mode, i)), true);
  });
});

test('readouts are short and the keyboard reaches every button', () => {
  for (const mode of MODES) for (const s of all[mode].flat()) {
    const t = readoutTeX(mode, s), svg = draw(mode, s, 0), list = buttons(mode, s);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((m) => +m[1]).sort((a, b) => a - b), [...list].sort((a, b) => a - b));
    assert.ok(!draw(mode, s).includes('data-cell'));
    if (!list.length) { assert.equal(settle(mode, s, 0), -1); continue; }
    const seen = new Set([list[0]]), queue = [list[0]];
    while (queue.length) { const k = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour(mode, k, dx, dy, s); assert.ok(list.includes(n)); if (!seen.has(n)) { seen.add(n); queue.push(n); } } }
    assert.equal(seen.size, list.length, `${mode} ${JSON.stringify(s)}`); assert.ok(list.includes(settle(mode, s, 2))); assert.equal(sizeOf(mode)[0], 480);
  }
});
