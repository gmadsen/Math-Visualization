#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on topological vector spaces (js/figures/seminorm-charts-scene.mjs), without a
// ABOUTME: browser: gauges, derivatives of waves, averages of unit vectors, polars, goals and the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, SLIDERS, average, first, gauge, moved, nudged, opening, readoutTeX, scene, set, shown, size, sizeOf } from '../js/figures/seminorm-charts-scene.mjs';

const MODES = ['gauge', 'waves', 'balls', 'polar'];
/** All states of a mode; for the gauge also points on a coarse grid. */
function* states(mode) {
  let all = [opening(mode)];
  for (const { key, min, max, step } of SLIDERS[mode]) all = all.flatMap((s) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => set(mode, s, key, +(min + i * step).toFixed(2))));
  if (mode === 'gauge') all = all.flatMap((s) => [[1.4, 1.4], [-1.4, 0.3], [0.1, 0], [-0.2, -1.4], [0.5, 1], [1.2, 0], [-1.4, -1.4], [0, 0.7]].map((x) => ({ ...s, x })));
  yield opening(mode); yield* all;
}
const near = (a, b, e = 1e-7) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);

test('gauge: the scaled border goes through the point, and the gauge is sublinear', () => {
  for (const { c, x } of states('gauge')) {
    const p = gauge(c, x); near(Math.hypot(x[0] / p - c, x[1] / p), 1, 1e-9); near(gauge(c, [2 * x[0], 2 * x[1]]), 2 * p);
    for (const y of [[1, 0], [-1, 0.3], [0.2, -1.4]]) assert.ok(gauge(c, [x[0] + y[0], x[1] + y[1]]) <= p + gauge(c, y) + 1e-9);
  }
});

test('waves: the sizes, found from derivatives by differences', () => {
  for (const s of states('waves')) { const { a, m, n } = s; if (m > 2) continue; let f = Array.from({ length: 8001 }, (_, i) => n ** -a * Math.sin((n * i * Math.PI) / 8000)); for (let j = 0; j < m; j++) f = f.slice(1).map((v, i) => ((v - f[i]) * 8000) / Math.PI); near(Math.max(...f.map(Math.abs)), size(a, m, n), 1e-4); }
  assert.equal(first(1.5), 2); assert.equal(first(2), 2);
});

test('balls: the size of an average, from the definition; polars, from the corners', () => {
  for (const { p, k } of states('balls')) near((k * (1 / k) ** p) ** (1 / p), average(p, k), 1e-9);
  for (const { u, v } of states('polar')) for (const [x, y] of [[1 / u, 0], [0, 1 / v], [0.5 / u, 0.5 / v]]) near(Math.max(...[[u, v], [-u, v], [u, -v], [-u, -v]].map(([a, b]) => a * x + b * y)), 1);
});

test('the point keeps to its grid and away from 0', () => {
  const s = opening('gauge'); assert.deepEqual(moved('gauge', s, 'x', [0.02, -0.03]), s); assert.deepEqual(moved('gauge', s, 'x', [9, 0.52]).x, [1.4, 0.5]);
  assert.deepEqual(nudged('gauge', { ...s, x: [0.1, 0] }, 'x', -1, 0).x, [-0.1, 0]); assert.equal(shown('m', 2), '2');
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
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
