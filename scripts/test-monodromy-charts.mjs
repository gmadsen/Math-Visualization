#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on differential Galois theory (js/figures/monodromy-charts-scene.mjs), without a
// ABOUTME: browser: factors after rounds, solutions of a second order equation, Chebyshev's rule, triangles, goals and the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, SLIDERS, coefficients, degree, elementary, formula, nudged, opening, order, part, readoutTeX, scene, set, shape, size, sizeOf, solution, total, triangle } from '../js/figures/monodromy-charts-scene.mjs';

const MODES = ['loops', 'series', 'integral', 'triangle'];
/** All states of the sliders and of the point. */
function* states(mode) {
  let all = [opening(mode)];
  for (const { key, min, max, step } of SLIDERS[mode]) all = all.flatMap((s) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => set(mode, s, key, +(min + i * step).toFixed(2))));
  if (mode === 'integral') { const g = Array.from({ length: 10 }, (_, i) => i / 4 - 0.75); all = g.flatMap((p) => g.map((q) => ({ ...opening(mode), w: [p, q] }))); }
  yield opening(mode); yield* all;
}
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);

test('loops: the number of factors by collecting them', () => {
  for (const s of states('loops')) { const seen = new Set(); for (let k = 0; k < 60; k++) { near(Math.cos(2 * Math.PI * part(s, k)), Math.cos((2 * Math.PI * k * s.a) / s.b), 1e-9); seen.add(part(s, k).toFixed(9)); } assert.equal(seen.size, order(s)); }
});

test('series: the solution by taking small steps, and the formula by its values', () => {
  for (const s of states('series')) {
    let x = 0, y = 1 - s.t, v = s.t; const h = 0.01, f = (X, Y) => (X * X + s.c) * Y;
    for (let i = 0; i < 250; i++) { const k1 = v, l1 = f(x, y), k2 = v + (h * l1) / 2, l2 = f(x + h / 2, y + (h * k1) / 2), k3 = v + (h * l2) / 2, l3 = f(x + h / 2, y + (h * k2) / 2), k4 = v + h * l3, l4 = f(x + h, y + h * k3); y += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6; v += (h * (l1 + 2 * l2 + 2 * l3 + l4)) / 6; x += h; if ((i + 1) % 50 === 0) near(solution(s, x), y, 1e-5); }
    const d = degree(s), a = coefficients(s, 40); assert.equal(d >= 0, a.slice(-2).every((c) => c === 0)); if (d >= 0) { assert.ok(a[d] !== 0 && a.slice(d + 1).every((c) => c === 0)); assert.ok(!/NaN/.test(formula(s))); }
  }
  assert.equal(formula({ ...opening('series'), c: 3, t: 1 }), 'xe^{x^2/2}'); assert.equal(formula({ ...opening('series'), c: -1, t: 0 }), 'e^{-x^2/2}');
});

test('integral: the three kinds of whole numbers, and steps of a quarter', () => {
  assert.ok(elementary([0.5, 0.5]) && elementary([0.25, 0.75]) && elementary([1, 0.25]) && !elementary([0.5, 0.25]) && !elementary([0.25, 0.25]));
  assert.deepEqual(nudged('integral', opening('integral'), 'w', 1, -1).w, [0.75, 0]);
});

test('triangle: the angles measured in the picture, the orders of the finite groups', () => {
  const orders = new Set();
  for (const s of states('triangle')) {
    const T = triangle(s), n = T.length, at = (p, q, r) => { const a = Math.atan2(p[1] - q[1], p[0] - q[0]) - Math.atan2(r[1] - q[1], r[0] - q[0]); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
    near(at(T[1], T[0], T[n - 1]), Math.PI / s.l, 1e-6); near(at(T[0], T[1], T[2]), Math.PI / s.m, 0.05); near(at(T[0], T[n - 1], T[n - 2]), Math.PI / s.n, 0.05);
    assert.equal(shape(s) + 0, Math.sign(+(total(s) - 1).toFixed(9)) + 0); if (shape(s) > 0) { near(size(s), 2 / (total(s) - 1), 1e-9); orders.add(size(s)); }
  }
  assert.deepEqual([...orders].sort((a, b) => a - b), [4, 6, 8, 10, 12, 14, 24, 60]);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true|false/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 520]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 60, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
