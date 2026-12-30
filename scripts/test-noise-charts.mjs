#!/usr/bin/env node
// ABOUTME: Unit tests for the stochastic PDE page's charts (js/figures/noise-charts-scene.mjs), without a browser: averages of
// ABOUTME: noise on all grids, the variances against their limits, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, MARKS, SLIDERS, SPREAD, average, moved, noise, normals, nudged, opening, pointAt, readoutTeX, scene, sizeOf, sum, variance } from '../js/figures/noise-charts-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = ['average', 'sum', 'dims'];
function* states(mode, coarse = false) {
  const o = opening(mode);
  if (mode === 'average') for (let m = 4; m <= 8; m++) for (let w = 1; w <= 16; w++) for (let s = 1; s <= 5; s++) yield { ...o, m, w: w / 16, s };
  if (mode === 'sum') for (let n = 1; n <= 60; n += coarse ? 7 : 1) for (let x = 0; x <= 100; x += coarse ? 5 : 1) for (let s = 1; s <= (coarse ? 5 : 1); s++) yield { ...o, n, x: x / 100, s };
  if (mode === 'dims') for (let n = 1; n <= 32; n++) yield { ...o, n };
}

test('average: a window has the same average on every grid, and values and averages have the stated sizes', () => {
  for (let s = 1; s <= 5; s++) for (let w = 1; w <= 16; w++) for (let m = 4; m <= 8; m++) near(average(s, m, w / 16), average(s, 8, w / 16), 1e-9);
  const z = normals(7, 40000); near(z.reduce((a, b) => a + b, 0) / z.length, 0, 0.02); near(z.reduce((a, b) => a + b * b, 0) / z.length, 1, 0.03);
  let v = 0; for (let s = 1; s <= 5; s++) v += noise(s, 8).reduce((a, b) => a + b * b, 0) / 1280; near(v / 256, 1, 0.15);
});

test('sum: the variance rises to x(1 − x), and the sum has zero ends', () => {
  for (const x of [0, 0.1, 0.37, 0.5, 1]) { for (let n = 2; n <= 60; n++) assert.ok(variance(n, x) >= variance(n - 1, x)); near(variance(20000, x), x * (1 - x), 1e-5); }
  for (let s = 1; s <= 5; s++) { near(sum(s, 60, 0), 0); near(sum(s, 60, 1), 0); }
});

test('dims: the sums against direct ones; bounded, logarithmic and linear growth', () => {
  let v = 0; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) for (let c = -5; c <= 5; c++) if (a || b || c) v += 1 / (4 * Math.PI ** 2 * (a * a + b * b + c * c)); near(SPREAD[2][5], v);
  assert.ok(SPREAD[0][32] < 1 / 12 && SPREAD[0][32] > 0.081);
  near(SPREAD[1][32] - SPREAD[1][16], Math.LN2 / (2 * Math.PI), 0.004); near((SPREAD[2][32] - SPREAD[2][16]) / 16, 0.39, 0.01);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    for (const s of states(mode, true)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN/.test(v)); }
    if (mode === 'average' && i === 0) assert.ok(met.every((s) => s.m === 7));
    if (mode === 'dims' && i < 2) assert.deepEqual(met.map((s) => s.n), [[3], [16]][i]);
  });
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256]]) {
    let bad = 0, all = 0;
    for (const s of states(mode, true)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity|-0\.00\$/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      for (const m of MARKS[mode]) if (!m.bare) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.equal(nudged('average', opening('average'), 'w', -4).w, 0.25); assert.equal(nudged('sum', opening('sum'), 'x', 10).x, 0.4); assert.equal(nudged('dims', opening('dims'), 'n', -10).n, 1);
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
