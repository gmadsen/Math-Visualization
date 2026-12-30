#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the compressed sensing page (js/figures/sparse-cells-scene.mjs), without a browser:
// ABOUTME: what the measurements tell apart against direct computation, the goals, and the buttons of the picture.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COINS, GOALS, N, TOP, WEIGHINGS, buttons, chosen, column, confused, draw, neighbour, opening, period, pressed, readoutTeX, split } from '../js/figures/sparse-cells-scene.mjs';

const MODES = ['weigh', 'kernel', 'freq'];
const bits = (k, n) => Array.from({ length: n }, (_, i) => (k >> i) & 1);
/** All states of kernel and freq; for weigh the ways to give the seven coins seven of the eight columns, and some tables at random. */
function* states(mode) {
  const s = opening(mode);
  if (mode === 'freq') for (let k = 0; k < 1 << N; k++) yield { ...s, on: bits(k, N) };
  if (mode === 'kernel') for (let k = 0; k < (TOP + 1) ** 5; k++) yield { ...s, h: Array.from({ length: 5 }, (_, i) => Math.floor(k / (TOP + 1) ** i) % (TOP + 1)) };
  if (mode === 'weigh') {
    const table = (cols) => ({ ...s, on: Array.from({ length: WEIGHINGS * COINS }, (_, i) => (cols[i % COINS] >> Math.floor(i / COINS)) & 1) });
    for (let skip = 0; skip < 8; skip++) yield table([0, 1, 2, 3, 4, 5, 6, 7].filter((c) => c !== skip));
    for (let k = 0; k < 8 ** 3; k++) yield table([k % 8, Math.floor(k / 8) % 8, Math.floor(k / 64), 1, 2, 3, 0]);
  }
}

test('weigh: a coin is identified exactly when no other coin and no "all genuine" gives the same line of results', () => {
  for (const s of states('weigh')) for (let c = 0; c < COINS; c++) {
    const a = column(s.on, c), parallel = (b) => a.every((x, i) => a.every((y, j) => x * b[j] === y * b[i]));
    const bad = a.every((x) => x === 0) || Array.from({ length: COINS }, (_, d) => d).some((d) => d !== c && column(s.on, d).some(Boolean) && parallel(column(s.on, d)));
    assert.equal(confused(s.on).includes(c), bad);
  }
});

test('kernel: k entries are recovered exactly when k entries of h never outweigh the rest', () => {
  for (const s of states('kernel')) for (const k of [1, 2, 3]) {
    let ok = true;
    for (let set = 0; set < 32; set++) { const on = bits(set, 5); if (on.reduce((a, b) => a + b) !== k) continue; const a = s.h.reduce((t, v, i) => t + (on[i] ? v : 0), 0), b = s.h.reduce((t, v, i) => t + (on[i] ? 0 : v), 0); if (a >= b) ok = false; }
    const [a, b] = split(s.h, k);
    assert.equal(a < b, ok);
  }
});

test('freq: places look the same exactly when one spike can copy the data of the other', () => {
  for (const s of states('freq')) {
    const w = chosen(s.on), p = period(s.on);
    for (let t = 1; t < N; t++) assert.equal(new Set(w.map((x) => (x * t) % N)).size <= 1, t % p === 0, `${w} ${t}`);
  }
  assert.equal(period(bits(0b1001001001, N)), 4);
});

test('each possible goal can be met, no impossible one is, and none is met at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0;
    for (const s of states(mode)) if (g.check(s) === true) met++;
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}: ${met}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} is met before the reader does anything`);
  });
});

test('readouts are short; the picture has the buttons the keyboard reaches, and each press changes the state', () => {
  for (const mode of MODES) {
    let k = 0;
    for (const s of states(mode)) { if (k++ % 37) continue; const t = readoutTeX(mode, s); assert.ok(!/NaN|undefined/.test(t) && t.split(' ').length <= 40, t); assert.ok(!/NaN|undefined/.test(draw(mode, s, 0))); }
    assert.equal(draw(mode, opening(mode), 0).split('data-cell=').length - 1, buttons(mode));
    assert.ok(!draw(mode, opening(mode)).includes('data-cell'));
    const seen = new Set([0]), queue = [0];
    while (queue.length) { const at = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const to = neighbour(mode, at, dx, dy); if (!seen.has(to)) { seen.add(to); queue.push(to); } } }
    assert.equal(seen.size, buttons(mode), mode);
    for (let b = 0; b < buttons(mode); b++) assert.notDeepEqual(pressed(mode, opening(mode), b), opening(mode));
  }
});
