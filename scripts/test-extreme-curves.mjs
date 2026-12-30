#!/usr/bin/env node
// ABOUTME: Unit tests for the extreme value theory page's charts (js/figures/extreme-curves-scene.mjs), without a browser: the
// ABOUTME: laws against sums and random samples, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, MARKS, SLIDER, above, below, chance, density, moved, nudged, opening, pointAt, quantile, range, readoutTeX, scene, sizeOf } from '../js/figures/extreme-curves-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = ['max', 'shape', 'flood'];
/** Whether a path of straight pieces enters a box. */
const crosses = (d, b) => {
  const ps = [...d.matchAll(/([-\d.]+),([-\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  return ps.some(([x, y], i) => { const [u, v] = ps[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(x - u, y - v) / 2) + 1; for (let k = 0; k <= n; k++) { const p = u + ((x - u) * k) / n, q = v + ((y - v) * k) / n; if (p > b.x && p < b.x + b.w && q > b.y && q < b.y + b.h) return true; } return false; });
};
function* states(mode) {
  const o = opening(mode);
  if (mode === 'max') for (let k = 0; k <= 10; k++) for (let i = 0; i <= 120; i++) yield { ...o, k, x: i / 10 };
  if (mode === 'shape') for (let j = -10; j <= 20; j++) for (let i = -40; i <= 80; i++) yield { ...o, s: j / 20, x: i / 10 };
  if (mode === 'flood') for (let N = 1; N <= 100; N++) for (let T = 25; T <= 1000; T += 25) yield { ...o, N, T };
}

test('max: the law of the largest value agrees with random samples, and settles down after a shift', () => {
  let seed = 11; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (const n of [1, 8, 64]) for (const x of [2, 4.5]) {
    let hit = 0; const N = 40000;
    for (let i = 0; i < N; i++) { let m = 0; for (let j = 0; j < n; j++) m = Math.max(m, -Math.log(rnd())); if (m <= x) hit++; }
    near(hit / N, below(n, x), 0.012, `n=${n}, x=${x}`);
  }
  for (const n of [1, 10, 1024]) for (const p of [0.05, 0.5, 0.95]) near(below(n, quantile(n, p)), p);
  for (const x of [-1, 0, 2]) near(below(1e6, x + Math.log(1e6)), Math.exp(-Math.exp(-x)), 1e-5);
  // The length of the 90 % range grows towards ln(ln 0.05 / ln 0.95).
  const limit = Math.log(Math.log(0.05) / Math.log(0.95));
  near(limit, 4.067, 1e-3); near(range(2 ** 30), limit, 1e-6);
  for (let k = 0; k < 20; k++) assert.ok(range(2 ** k) < range(2 ** (k + 1)) && range(2 ** k) < limit);
});

test('shape: the density adds up to the law, and maxima of maxima have the same shape', () => {
  for (const s of [-0.5, -0.25, 0, 0.3, 1]) {
    for (const x of [-0.5, 1, 1.9]) { const h = 1e-5; near((above(s, x - h) - above(s, x + h)) / (2 * h), density(s, x), 1e-6, `ξ=${s}`); }
    // The largest of n values of the law is a shifted and stretched value of the same law.
    for (const n of [2, 7]) for (const x of [0.4, 1.5]) { const a = n ** s, b = s === 0 ? Math.log(n) : (a - 1) / s; near((1 - above(s, a * x + b)) ** n, 1 - above(s, x)); }
  }
  assert.equal(above(-0.25, 4), 0); assert.ok(above(-0.25, 3.9) > 0);
});

test('flood: the chance is the sum over the year of the first flood', () => {
  for (const T of [25, 100]) for (const N of [1, 40]) { let p = 0; for (let i = 0; i < N; i++) p += (1 - 1 / T) ** i / T; near(chance(T, N), p); }
  assert.ok(chance(100, 68) < 0.5 && chance(100, 69) > 0.5);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN/.test(v)); }
    if (mode === 'max' && i < 2) assert.deepEqual(met.map((s) => [s.k, s.x]), [[[6, 4.5]], [[7, 5]]][i]);
    if (mode === 'shape' && i === 0) assert.ok(met.every((s) => s.s === -0.25));
    if (mode === 'shape' && i === 1) assert.deepEqual(met.map((s) => s.s), [0.5]);
    if (mode === 'flood' && i < 2) assert.deepEqual(met.map((s) => [s.T, s.N]), [[[225, 50]], [[100, 69]]][i]);
  });
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256]]) {
    let bad = 0, all = 0;
    for (const s of states(mode)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity|-0\.0\$/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      for (const m of MARKS[mode]) if (!m.bare) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), { ...s, x: s.x + 0 });
      for (const l of sc.labels) if (MARKS[mode].find((m) => m.id === l.id)?.bare) for (const x of sc.strokes) assert.ok(!crosses(x.d, l.box), `${mode}: ${x.id} runs through ${l.id}, ${JSON.stringify(s)}`);
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.equal(nudged('max', opening('max'), 'x', 1, 0).x, 3.1); assert.equal(nudged('flood', opening('flood'), 'T', -1, 0).T, 75);
  for (const mode of MODES) { const { key, min, max } = SLIDER[mode], v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
