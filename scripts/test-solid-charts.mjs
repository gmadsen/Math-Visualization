#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on elasticity (js/figures/solid-charts-scene.mjs), without a browser: stresses, the
// ABOUTME: buckled column, the hole and the balloon against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, SLIDERS, across, column, elliptic, height, opening, pressure, readoutTeX, rim, rises, scene, sizeOf, split, tilt } from '../js/figures/solid-charts-scene.mjs';

const MODES = ['strain', 'cut', 'column', 'hole', 'balloon'];
function* states(mode) {
  const [p, q] = SLIDERS[mode], grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + step * i).toFixed(2) + 0);
  for (const u of grid(p)) for (const v of grid(q)) yield { ...opening(mode), [p.key]: u, [q.key]: v };
}

const close = (u, v, e = 1e-6) => assert.ok(Math.abs(u - v) < e, `${u} ${v}`);

test('strain and turn add up to the gradient, and the stress on a cut lies on the circle', () => {
  for (const s of states('strain')) { const { mixed, turn } = split(s); close(mixed - turn, s.a); close(mixed + turn, s.b); }
  for (const s of states('cut')) { const { normal, shear } = across(s); close(Math.hypot(normal - (2 + s.s) / 2, shear), (2 - s.s) / 2, 1e-9); assert.ok(normal <= 2 + 1e-9 && normal >= s.s - 1e-9); }
});

test('the bent column: elliptic integrals, both ends on one line, the known height', () => {
  close(elliptic(0)[0], Math.PI / 2); close(elliptic(0)[1], Math.PI / 2); close(elliptic(Math.SQRT1_2)[0], 1.8540747, 1e-6); close(elliptic(Math.SQRT1_2)[1], 1.3506439, 1e-6);
  for (const s of states('column')) {
    const c = column(s), end = c[c.length - 1]; close(end[0], 0, 2e-3);
    if (s.p > 1 && s.f) { const [K, E] = elliptic(Math.sin(tilt(s.p) / 2)); close((2 * K) / Math.PI, Math.sqrt(s.p)); close(end[1], (2 * E) / K - 1, 2e-3); assert.ok(height(s) < 1); } else close(end[1], 1, 1e-9);
  }
  close(tilt(1.001) ** 2 / 8, 0.001, 1e-5); // p ≈ 1 + α²/8 just above the critical load
});

test('the rim of the hole: 1 + 2a/b at the side, −1 at the top, and Kirsch for the circle', () => {
  for (const s of states('hole')) { close(rim(s, 0), 1 + (2 * s.h) / s.k); close(rim(s, Math.PI / 2), -1); for (let i = 1; i <= 20; i++) assert.ok(rim(s, (i * Math.PI) / 40) < rim(s, ((i - 1) * Math.PI) / 40) + 1e-9); }
  for (const t of [0.2, 0.9, 1.3]) close(rim({ h: 1, k: 1 }, t), 1 + 2 * Math.cos(2 * t));
});

test('the balloon: the top at the sixth root of 7, and no bump for c above 0.22', () => {
  const l = 7 ** (1 / 6); for (const d of [-0.01, 0.01]) assert.ok(pressure(l + d, 0) < pressure(l, 0));
  assert.ok(!rises(0.2) && rises(0.22) && rises(0.3));
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN|Infinity/.test(v)); }
  });
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256], [320, 420]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, i) => assert.ok(l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box)), `${mode} ${l.id} at ${w}`));
  }
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
