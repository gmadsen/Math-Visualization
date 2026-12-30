#!/usr/bin/env node
// ABOUTME: Unit tests for the Teichmüller theory page's charts (js/figures/teich-charts-scene.mjs), without a browser: lattices,
// ABOUTME: dilatation and lengths against direct computation, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, LATTICE, MARKS, SLIDERS, crossing, dilatation, girth, moved, nudged, opening, pointAt, readoutTeX, reduce, scene, sizeOf } from '../js/figures/teich-charts-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = ['torus', 'stretch', 'twist'];
const steps = (a, b, d) => Array.from({ length: Math.floor((b - a) / d + 1e-9) + 1 }, (_, i) => +(a + i * d).toFixed(2) + 0);
function* states(mode, coarse = false) {
  const o = opening(mode), d = coarse ? 0.15 : 0.05;
  if (mode === 'twist') for (const l of steps(0.4, 3, coarse ? 0.2 : 0.05)) for (const t of steps(-4, 4, coarse ? 0.2 : 0.05)) yield { ...o, l, t };
  else for (const x of steps(-1.5, 1.5, d)) for (const y of steps(mode === 'torus' ? 0.2 : 0.3, 3, d)) yield { ...o, tau: [x, y] };
}

test('torus: the shortest vector by search, the reduced point in the standard region, and both agree', () => {
  for (const { tau: [x, y] } of states('torus')) {
    let m = 9; for (let p = -12; p <= 12; p++) for (let q = -8; q <= 8; q++) if (p || q) m = Math.min(m, Math.hypot(p + q * x, q * y));
    near(girth([x, y]), m / Math.sqrt(y), 1e-9, `${x} ${y}`);
    const r = reduce([x, y]); assert.ok(Math.abs(r[0]) <= 0.5 + 1e-9 && Math.hypot(...r) > 1 - 1e-6);
    near(girth([x, y]), 1 / Math.sqrt(r[1]), 1e-6); assert.ok(girth([x, y]) < 1.0747);
  }
});

test('torus: the vectors 1 and τ at area 1 end inside the lattice chart for every τ', () => {
  for (const { tau: [x, y] } of states('torus')) assert.ok(Math.max(1, Math.abs(x), y) / Math.sqrt(y) < LATTICE, `${x} ${y}`);
});

test('stretch: K is the ratio of the axes, and ln K is the hyperbolic distance from i', () => {
  for (const { tau: [x, y] } of states('stretch', true)) {
    let lo = 1e9, hi = 0; for (let i = 0; i < 3600; i++) { const a = (i * Math.PI) / 3600, r = Math.hypot(Math.cos(a) + x * Math.sin(a), y * Math.sin(a)); lo = Math.min(lo, r); hi = Math.max(hi, r); }
    near(dilatation([x, y]), hi / lo, 1e-3 * hi / lo); near(Math.log(dilatation([x, y])), Math.acosh(1 + (x * x + (y - 1) ** 2) / (2 * y)), 1e-6);
  }
  near(dilatation([1, Math.SQRT2]), 1 + Math.SQRT2);
});

test('twist: the traces of γ, δ and δ\' satisfy the equation of the torus with a cusp, and short curves do not cross', () => {
  for (const { l, t } of states('twist')) {
    const [x, y, z] = [l, crossing(l, t), crossing(l, t + l)].map((u) => 2 * Math.cosh(u / 2));
    near((x * x + y * y + z * z) / (x * y * z), 1, 1e-9);
    assert.ok(Math.sinh(l / 2) * Math.sinh(crossing(l, t) / 2) >= 1 - 1e-9);
  }
  near(crossing(1, 0), 2.81, 0.005); near(2 * Math.asinh(1), 1.76, 0.005);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    for (const s of states(mode, true)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN/.test(v)); }
    if (mode === 'stretch' && i === 1) assert.deepEqual(met.map((s) => s.tau), [[1, 1.4]]);
    if (mode === 'twist' && i === 1) assert.ok(met.every((s) => Math.abs(s.l - 1.92) < 0.06), JSON.stringify(met));
  });
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 512]]) {
    let bad = 0, all = 0;
    for (const s of states(mode, true)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity|-0\.00/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      assert.equal(sc.strokes.length, scene(mode, opening(mode), w, h).strokes.length);
      for (const m of MARKS[mode]) if (!m.bare) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.deepEqual(nudged('torus', opening('torus'), 'tau', -1, 2).tau, [0.25, 1.3]); assert.equal(nudged('twist', opening('twist'), 't', 10, 0).t, 2);
  for (const { key, min, max } of SLIDERS.twist) assert.ok(opening('twist')[key] >= min && opening('twist')[key] <= max);
});
