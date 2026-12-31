#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on special functions (js/figures/function-charts-scene.mjs), without a browser:
// ABOUTME: Gamma, Legendre and Bessel values, areas and rules against sums, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, MARKS, SLIDERS, area, bend, bessel, far, gamma, legendre, miss, moved, multipole, nudged, opening, pointAt, potential, readoutTeX, rival, scene, sizeOf, weights } from '../js/figures/function-charts-scene.mjs';

const MODES = ['gamma', 'product', 'nodes', 'multipole', 'bessel'];
const near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) < d * (1 + Math.abs(b)), `${a} and ${b}`);
const integral = (f, n = 2000) => { let v = 0; for (let i = 0; i < n; i++) v += f(-1 + (2 * i + 1) / n); return (2 * v) / n; };
const grid = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + d * i).toFixed(2) + 0);
function* states(mode) {
  const o = opening(mode);
  if (mode === 'gamma') for (const s of grid(-0.8, 0.8, 0.1)) yield { ...o, s };
  if (mode === 'product') for (let m = 0; m <= 6; m++) for (let n = 0; n <= 6; n++) yield { ...o, m, n };
  if (mode === 'nodes') for (let k = 1; k <= 4; k++) for (const a of grid(-1, 0.9, 0.02)) for (const b of grid(a + 0.1, 1, 0.02)) yield { ...o, k, a, b };
  if (mode === 'multipole') for (const t of grid(0, 1.3, 0.1)) for (let l = 0; l <= 8; l++) yield { ...o, t, l };
  if (mode === 'bessel') for (let n = 0; n <= 6; n++) for (const x of grid(0.2, 20, 0.1)) yield { ...o, n, x };
}

test('Gamma: known values, the rule f(x+1) = x·f(x) for every rival, and only Gamma has a convex logarithm', () => {
  near(gamma(0.5), Math.sqrt(Math.PI)); [1, 1, 2, 6, 24].forEach((v, i) => near(gamma(i + 1), v));
  for (const s of [-0.8, 0, 0.5]) for (const x of [0.6, 1.3, 2.9]) near(rival(s, x + 1), x * rival(s, x));
  for (const { s } of states('gamma')) assert.equal(grid(0.5, 4, 0.01).every((x) => bend(s, x) > 0), s === 0, `s = ${s}`);
});

test('Legendre: value 1 at 1, the differential equation, and the areas', () => {
  for (let n = 0; n <= 6; n++) {
    near(legendre(n, 1), 1);
    for (const x of [-0.7, 0.2, 0.9]) { const h = 1e-4, d = (legendre(n, x + h) - legendre(n, x - h)) / (2 * h), e = (legendre(n, x + h) - 2 * legendre(n, x) + legendre(n, x - h)) / (h * h); near((1 - x * x) * e - 2 * x * d + n * (n + 1) * legendre(n, x), 0, 1e-4); }
    for (let m = 0; m <= 6; m++) near(integral((x) => legendre(m, x) * legendre(n, x)), area(m, n), 1e-4);
  }
});

test('the rule with two nodes is the area under the line, and is exact for lines', () => {
  for (const [a, b] of [[-0.8, 0.3], [0.2, 0.9], [-1, 1]]) {
    near(weights(a, b)[0] + weights(a, b)[1], 2); near(miss(a, b, 1), 0);
    for (let k = 1; k <= 4; k++) near(integral((x) => a ** k + ((b ** k - a ** k) * (x - a)) / (b - a)) - integral((x) => x ** k), miss(a, b, k), 1e-5);
  }
  const r = 1 / Math.sqrt(3); near(miss(-r, r, 2), 0); near(miss(-r, r, 3), 0); near(miss(-r, r, 4), 2 / 9 - 2 / 5);
});

test('multipole series: it tends to the potential for t < 1', () => {
  for (const x of [-1, 0.3, 1]) near(multipole(80, 0.7, x), potential(0.7, x));
});

test('Bessel: known values, the equation, the sum of squares, and the wave far out', () => {
  near(bessel(0, 1), 0.7651976865579666); near(bessel(1, 1), 0.4400505857449335); near(bessel(0, 2.404825557695773), 0); near(bessel(6, 20), -0.05508604956366, 1e-6);
  for (const n of [0, 3, 6]) for (const x of [0.5, 4, 17]) { const h = 1e-3, d = (bessel(n, x + h) - bessel(n, x - h)) / (2 * h), e = (bessel(n, x + h) - 2 * bessel(n, x) + bessel(n, x - h)) / (h * h); near(x * x * e + x * d + (x * x - n * n) * bessel(n, x), 0, 1e-2); }
  for (const x of [0.5, 5, 9]) { let v = bessel(0, x) ** 2; for (let n = 1; n < 25; n++) v += 2 * bessel(n, x) ** 2; near(v, 1); }
  for (const x of [15, 18, 20]) near(bessel(0, x), far(0, x), 3e-3);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN|Infinity/.test(v)); }
    if (mode === 'multipole' && i === 0) assert.deepEqual(met.map((s) => s.l), [5]);
    if (mode === 'nodes' && i === 1) assert.ok(met.every((s) => Math.abs(s.b - 0.577) < 0.02 && Math.abs(s.a + 0.577) < 0.02));
  });
});

test('readouts are short, points land where their pixels say, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256]]) {
    let bad = 0, all = 0;
    for (const s of [...states(mode)].filter((_, i) => mode !== 'nodes' || i % 29 === 0)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
      for (const m of MARKS[mode]) if (!m.bare) { const p = pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p); assert.deepEqual(moved(mode, s, m.id, p), s); }
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.equal(nudged('nodes', opening('nodes'), 'a', -1, 0).a, -0.82); assert.equal(moved('nodes', opening('nodes'), 'a', [0.9, 0]).a, 0.2);
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
