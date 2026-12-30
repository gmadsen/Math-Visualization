#!/usr/bin/env node
// ABOUTME: Unit tests for the conformal field theory page's charts (js/figures/conformal-charts-scene.mjs), without a browser:
// ABOUTME: cross-ratios and correlations under Möbius maps, the cylinder, energies, goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { FIXED, GOALS, MARKS, SLIDERS, cross, cylinder, energies, moved, nudged, opening, plane, pointAt, readoutTeX, scene, sizeOf, spins } from '../js/figures/conformal-charts-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = ['ring', 'cross', 'levels'];
function* states(mode, coarse = false) {
  const o = opening(mode);
  if (mode === 'ring') for (let l = 2; l <= 40; l += coarse ? 6 : 1) for (let u = 2; u <= 40; u += coarse ? 3 : 1) yield { ...o, l, u: u / 2 };
  if (mode === 'cross') for (let x = -40; x <= 40; x += coarse ? 5 : 1) for (let y = -40; y <= 40; y += coarse ? 5 : 1) yield { ...o, z: [+(x / 20).toFixed(2) + 0, +(y / 20).toFixed(2) + 0] };
  if (mode === 'levels') for (let l = 10; l <= 120; l++) yield { ...o, l: l / 10 };
}

test('ring: the cylinder is the plane seen through z = exp(2πw/L), and falls like exp(−πu/4L)', () => {
  for (const { u, l } of states('ring')) {
    const z = Math.exp((2 * Math.PI * u) / l), k = (2 * Math.PI) / l;
    near(cylinder(u, l), (k * k * z) ** 0.125 * (z - 1) ** -0.25, 1e-9); assert.ok(cylinder(u, l) < plane(u));
  }
  near(cylinder(60, 3) / cylinder(40, 3), Math.exp((-Math.PI * 20) / 12), 1e-9); near(cylinder(1, 1e4), 1, 1e-6);
});

test('cross: the correlation of four spins does not depend on the order of the points, and splits when two pairs are far apart', () => {
  const C = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], m = (a, b) => [a[0] - b[0], a[1] - b[1]], n = (a) => Math.hypot(...a);
  const G = ([a, b, c, d]) => { const den = C(m(a, c), m(b, d)), num = C(m(a, b), m(c, d)), q = den[0] ** 2 + den[1] ** 2, w = C(num, [den[0], -den[1]]), x = [w[0] / q, w[1] / q]; return ((n(m(a, c)) * n(m(b, d))) / (n(m(a, b)) * n(m(b, c)) * n(m(c, d)) * n(m(a, d)))) ** 0.25 * Math.sqrt((1 + n(x) + n(m([1, 0], x))) / 2); };
  for (const { z } of states('cross', true)) { if (FIXED.some((p) => n(m(p, z)) < 1e-9)) { assert.equal(spins(z), Infinity); continue; } const [a, b, c] = FIXED; near(spins(z), G([a, b, c, z]), 1e-9); near(spins(z), G([b, a, c, z]), 1e-9); near(spins(z), G([a, c, b, z]), 1e-9); }
  near(G([[0, 0], [1, 0], [1e5, 0], [1e5 + 2, 0]]), plane(1) * plane(2), 1e-4);
  near(cross([0, -1])[0], 0.5); near(cross([0, -1])[1], 0); assert.equal(cross([0, 1]), null);
});

test('levels: the energies of c = 1/2 with the dimensions 0, 1/8 and 1', () => {
  for (const { l } of states('levels')) { const [a, b, c] = energies(l); near(a, -Math.PI / (12 * l)); near(b - a, Math.PI / (4 * l)); near(c - a, (2 * Math.PI) / l); }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    for (const s of states(mode, true)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN/.test(v)); }
    if (mode === 'ring' && i < 2) assert.ok(met.every((s) => (i ? s.l === 4 : s.u === 16)));
    if (mode === 'cross' && i === 0) assert.deepEqual(met.map((s) => s.z), [[0, -1]]);
    if (mode === 'cross' && i === 1) assert.ok(met.every(({ z }) => Math.abs(Math.hypot(...z) - 1) < 1e-9));
  });
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), mode === 'cross' ? [320, 560] : [320, 256]]) {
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
  assert.equal(nudged('ring', opening('ring'), 'u', 2, 0).u, 5); assert.deepEqual(nudged('cross', opening('cross'), 'z', 0, -10).z, [1, -1.5]); assert.equal(nudged('levels', opening('levels'), 'l', -30, 0).l, 1);
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
