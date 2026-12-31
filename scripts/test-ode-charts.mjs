#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on ordinary differential equations (js/figures/ode-charts-scene.mjs), without a
// ABOUTME: browser: solutions against their equations, Picard steps, resonance, zeros, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, MARKS, SLIDERS, amplitude, iterate, moved, nudged, opening, peak, pointAt, readoutTeX, scene, shot, sizeOf, step, through, waiting, zeros } from '../js/figures/ode-charts-scene.mjs';

const MODES = ['slope', 'wait', 'iterate', 'resonance', 'shoot'];
const near = (a, b, d = 1e-4) => assert.ok(Math.abs(a - b) < d * (1 + Math.abs(b)), `${a} and ${b}`);
const slope = (f, t, h = 1e-5) => (f(t + h) - f(t - h)) / (2 * h);
const grid = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + d * i).toFixed(2));
function* states(mode) {
  const o = opening(mode);
  if (mode === 'slope') for (const t of grid(-1, 3, 0.1)) for (const x of grid(-2, 4, 0.1)) yield { ...o, p: [t, x] };
  if (mode === 'wait') for (const c of grid(0, 4, 0.1)) yield { ...o, c };
  if (mode === 'iterate') for (let n = 0; n <= 6; n++) for (const t of grid(0, 1.4, 0.05)) yield { ...o, n, t };
  if (mode === 'resonance') for (const g of grid(0.1, 1, 0.05)) for (const w of grid(0, 3, 0.05)) yield { ...o, g, w };
  if (mode === 'shoot') for (const l of grid(0.5, 17, 0.5)) yield { ...o, l };
}

test('the solutions satisfy their equations and start where they should', () => {
  for (const p of [[0, 0.5], [1, -2], [2.5, 3.5]]) { near(through(p, p[0]), p[1]); for (const t of [-0.5, 1, 2]) near(slope((s) => through(p, s), t), through(p, t) - t); }
  for (const c of [0, 1.3]) for (const t of [0.4, 1.7, 3]) near(slope((s) => waiting(c, s), t), 2 * Math.sqrt(waiting(c, t)), 1e-3);
  for (const l of [0.5, 7, 16]) for (const t of [0.3, 2]) near((shot(l, t + 1e-3) - 2 * shot(l, t) + shot(l, t - 1e-3)) / 1e-6, -l * shot(l, t), 1e-3);
});

test('Picard steps: each is the integral of one plus the square of the one before, and they rise towards tan', () => {
  assert.deepEqual(step(2), [0, 1, 0, 1 / 3]);
  for (let n = 0; n < 6; n++) for (const t of [0.4, 1, 1.4]) { near(slope((s) => iterate(n + 1, s), t), 1 + iterate(n, t) ** 2); assert.ok(iterate(n, t) < iterate(n + 1, t) && iterate(n + 1, t) < Math.tan(t)); }
});

test('resonance: the size agrees with a long numerical run, and the peak is where the formula says', () => {
  for (const [g, w] of [[0.3, 0.5], [0.5, 1.4], [1, 1]]) {
    let x = 0, v = 0, top = 0; const h = 0.002, f = (t, a, b) => Math.cos(w * t) - 2 * g * b - a;
    for (let t = 0; t < 80; t += h) { const k1 = f(t, x, v), xm = x + (h / 2) * v, vm = v + (h / 2) * k1; x += h * vm; v += h * f(t + h / 2, xm, vm); if (t > 50) top = Math.max(top, Math.abs(x)); }
    near(top, amplitude(g, w), 2e-3);
  }
  for (const g of grid(0.1, 1, 0.05)) for (const w of grid(0, 3, 0.05)) assert.ok(amplitude(g, w) <= amplitude(g, peak(g)) + 1e-12);
});

test('zeros are counted as a walk along the solution counts them', () => {
  for (const { l } of states('shoot')) { let n = 0; for (let i = 1; i < 5000; i++) if (Math.sin(Math.sqrt(l) * ((i * Math.PI) / 5000)) * Math.sin(Math.sqrt(l) * (((i + 1) * Math.PI) / 5000)) < 0 && Math.sqrt(l) * ((i + 1) / 5000) < Math.sqrt(l) - 1e-9) n++; assert.equal(zeros(l), n, `λ = ${l}`); }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN|Infinity/.test(v)); }
    if (mode === 'iterate' && i === 0) assert.deepEqual(met.map((s) => s.n), [5]);
    if (mode === 'shoot' && i < 2) assert.ok(met.every((s) => (i ? s.l > 1 && s.l < 4 : s.l === 9)));
  });
});

test('readouts are short, points land where their pixels say, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256]]) {
    let bad = 0, all = 0;
    for (const s of [...states(mode)].filter((_, i) => mode !== 'slope' || i % 7 === 0)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
      for (const m of MARKS[mode]) if (!m.bare) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.deepEqual(nudged('slope', opening('slope'), 'p', 10, 1).p, [1, 0.1]); assert.equal(nudged('wait', opening('wait'), 'c', -10, 0).c, 0);
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
