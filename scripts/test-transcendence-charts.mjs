#!/usr/bin/env node
// ABOUTME: Unit tests for the transcendence page's charts (js/figures/transcendence-charts-scene.mjs), without a browser: the
// ABOUTME: fractions with exact integers, Hermite's integer and its bound, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, LIOUVILLE, MARKS, PRIMES, ROOT, SIZE, above, bound, closes, first, moved, nudged, opening, pointAt, readoutTeX, scene, sizeOf } from '../js/figures/transcendence-charts-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = ['rate', 'trap'];
function* states(mode) {
  if (mode === 'rate') for (let i = 10; i <= 60; i++) yield { ...opening(), m: i / 10 };
  else for (const n of [1, 2, 3, 4]) for (const p of PRIMES) yield { ...opening(), n, p };
}
/** log10 of a positive integer. */
const digits = (v) => { const t = String(v); return t.length - 1 + Math.log10(+`${t[0]}.${t.slice(1, 16) || 0}`); };

test('rate: the points are the distances of the fractions, computed with integers of 200 digits', () => {
  const E = 10n ** 200n; let r = E * 3n / 2n; for (let i = 0; i < 12; i++) r = (r + (2n * E * E) / r) / 2n;
  let a = 3n, q = 2n;
  for (const [x, y] of ROOT) { const d = r - (a * E) / q; near(x, digits(q)); near(y, 200 - digits(d < 0n ? -d : d), 1e-6); [a, q] = [a + 2n * q, a + q]; }
  const F = [1, 2, 6, 24, 120], L = F.reduce((s, f) => s + 10n ** BigInt(200 - f), 0n);
  LIOUVILLE.forEach(([x, y], i) => { const d = L - F.slice(0, i + 1).reduce((s, f) => s + 10n ** BigInt(200 - f), 0n); assert.equal(x, F[i]); near(y, 200 - digits(d), 1e-6); });
  assert.equal(above(ROOT, 2), ROOT.length); assert.ok(above(ROOT, 2.1) < ROOT.length);
});

/** F(k) = f(k) + f'(k) + … for Hermite's f, as an exact integer. */
function F(n, p, k) {
  let c = [1n]; const times = (d) => { const out = Array(c.length + 1).fill(0n); c.forEach((v, i) => { out[i + 1] += v; out[i] -= v * BigInt(d); }); c = out; };
  for (let i = 1; i < p; i++) times(0);
  for (let j = 1; j <= n; j++) for (let i = 0; i < p; i++) times(j);
  let sum = 0n, fact = 1n; for (let i = 2n; i < BigInt(p); i++) fact *= i;
  while (c.length) { sum += c.reduce((s, v, i) => s + v * BigInt(k) ** BigInt(i), 0n); c = c.slice(1).map((v, i) => v * BigInt(i + 1)); }
  assert.equal(sum % fact, 0n); return sum / fact;
}

test('trap: p divides F(1), …, F(n) and not F(0) when p > n', () => {
  for (const n of [1, 2, 3, 4]) for (const p of [2, 3, 5, 7, 11]) { for (let k = 1; k <= n; k++) assert.equal(F(n, p, k) % BigInt(p), 0n); if (p > n) assert.notEqual(F(n, p, 0) % BigInt(p), 0n); }
});

test('trap: the bound holds for the integrals, and the first primes are 5, 5, 11, 19', () => {
  for (const n of [1, 2, 3, 4]) for (const p of [5, 11, 19]) {
    let g = 1; for (let i = 2; i < p; i++) g *= i;
    let sum = 0;
    for (let k = 1; k <= n; k++) { let I = 0; for (let i = 0; i < 4000; i++) { const x = (k * (i + 0.5)) / 4000; let t = x ** (p - 1); for (let j = 1; j <= n; j++) t *= Math.abs(x - j) ** p; I += (Math.exp(-x) * t * k) / 4000 / g; } sum += SIZE * Math.exp(k) * I; }
    assert.ok(Math.log10(sum) < bound(n, p));
  }
  assert.deepEqual([1, 2, 3, 4].map(first), [5, 5, 11, 19]);
  for (const n of [1, 2, 3, 4]) for (const p of PRIMES) { assert.equal(closes(n, p), p >= first(n)); assert.ok(Math.abs(bound(n, p)) > 0.05); }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    assert.equal([...states(mode)].some((s) => g.check(s) === true), !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening()), true);
  });
  assert.deepEqual([...states('rate')].filter((s) => GOALS.rate[0].check(s) === true).map((s) => s.m), [2]);
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256]]) {
    let bad = 0, all = 0;
    for (const s of states(mode)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      for (const m of MARKS[mode]) if (!m.bare) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.equal(nudged('rate', opening(), 'm', 0, 1).m, 3.6); assert.equal(nudged('trap', opening(), 'p', 1, 0).p, 7);
});
