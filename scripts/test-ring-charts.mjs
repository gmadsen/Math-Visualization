#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on noncommutative rings (js/figures/ring-charts-scene.mjs), without a browser:
// ABOUTME: squares of matrices, blocks, the order of ∂ and x on real polynomials, words by brute force, goals, readouts, the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, LONG, SIZE, SLIDERS, WORDS, counts, factor, matrix, opening, order, parts, readoutTeX, scene, set, shown, sizeOf, sizes } from '../js/figures/ring-charts-scene.mjs';

const MODES = ['square', 'blocks', 'weyl', 'words'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode]; yield opening(mode);
  for (let x = one.min; x <= one.max; x += one.step) for (let y = two.min; y <= two.max; y += two.step) yield set(mode, set(mode, opening(mode), one.key, x), two.key, y);
}
const times = (a, b) => a.map((r) => b[0].map((_, j) => r.reduce((t, v, k) => t + v * b[k][j], 0)));

test('the matrix sends its direction to 0, and A² = tA', () => {
  for (const s of states('square')) {
    const A = matrix(s), k = (s.k * Math.PI) / 180, z = times(A, [[Math.cos(k)], [Math.sin(k)]]); assert.ok(Math.hypot(z[0][0], z[1][0]) < 1e-12);
    times(A, A).forEach((r, i) => r.forEach((v, j) => assert.ok(Math.abs(v - factor(s) * A[i][j]) < 1e-12)));
  }
});

test('blocks: products stay inside, and products of parts above the diagonal end at 0', () => {
  for (const s of states('blocks')) {
    const z = sizes(s); assert.equal(z.reduce((a, b) => a + b), SIZE); const block = z.flatMap((n, i) => Array(n).fill(i));
    const all = block.map((p) => block.map((q) => +(p <= q))), up = block.map((p) => block.map((q) => +(p < q))), n = (m) => m.flat().filter(Boolean).length;
    assert.equal(n(up), parts(s).above); assert.equal(n(all) - n(up), parts(s).diagonal);
    times(all, all).forEach((r, i) => r.forEach((v, j) => assert.ok(!v || all[i][j]))); let p = up; for (let i = 1; i < z.length; i++) p = times(p, up); assert.equal(n(p), 0);
  }
});

test('the ordered form acts on t^e like ∂^m x^n', () => {
  const fall = (e, k) => { let r = 1; for (let i = 0; i < k; i++) r *= e - i; return r + 0; };
  for (let m = 0; m <= 6; m++) for (let n = 0; n <= 6; n++) for (let e = 0; e <= 8; e++) assert.equal(order(m, n).reduce((t, c, j) => t + c * fall(e, m - j), 0), fall(e + n, m) + 0, `${m} ${n} ${e}`);
});

test('words by listing all of them', () => {
  for (const s of states('words')) { const no = [WORDS[s.f], WORDS[s.g]].filter(Boolean), c = counts(s); for (let l = 0; l <= LONG; l++) { let n = 0; for (let b = 0; b < 2 ** l; b++) { const w = Array.from({ length: l }, (_, i) => 'xy'[(b >> i) & 1]).join(''); if (!no.some((q) => w.includes(q))) n++; } assert.equal(c[l], n); } }
  assert.equal(shown('f', 0), 'none'); assert.equal(shown('g', 1), 'xx'); assert.equal(shown('k', 15), '15');
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 290]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
