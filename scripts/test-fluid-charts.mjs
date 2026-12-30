#!/usr/bin/env node
// ABOUTME: Unit tests for the fluid dynamics page's charts (js/figures/fluid-charts-scene.mjs), without a browser: each
// ABOUTME: formula against the equation it solves, computed numerically, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { CHARTS, FIRST, GOALS, MARKS, SLIDER, VORTICES, centre, circulation, flux, inside, moved, nudged, opening, particle, pointAt, power, pull, push, readoutTeX, scene, sizeOf, speed, vorticity } from '../js/figures/fluid-charts-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = Object.keys(CHARTS);
const steps = (min, max, step) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + i * step).toFixed(2) + 0);
function* states(mode) {
  const s = opening(), { key, min, max, step } = SLIDER[mode];
  const grid = mode === 'loop' ? steps(-3, 3, 0.3) : steps(-4, 4, 0.5);
  const points = { lines: steps(0, 8, 0.1).map((T) => ({ T })), pipe: steps(0.5, 2, 0.1).map((R) => ({ R })), stretch: steps(0.5, 2, 0.1).map((core) => ({ core })), zoom: steps(1, 6, 0.5).map((p) => ({ p })) }[mode]
    ?? grid.flatMap((x) => grid.map((y) => (mode === 'loop' ? { c: [x, y] } : { b: [x, y] })));
  for (const v of steps(min, max, step)) for (const q of points) if (!q.b || Math.hypot(q.b[0] - FIRST[0], q.b[1] - FIRST[1]) >= 0.45) yield { ...s, ...q, [key]: v };
}

test('lines: a particle moves with the velocity (1, A cos t)', () => {
  const e = 1e-5;
  for (const A of [0, 0.5, 1]) for (const s of [0, 1.3]) for (const t of [2, 5.5]) { const a = particle(A, s, t - e), b = particle(A, s, t + e); near((b[0] - a[0]) / (2 * e), 1, 1e-6); near((b[1] - a[1]) / (2 * e), A * Math.cos(t), 1e-6); }
});

test('loop: the circulation is the line integral of the velocity', () => {
  let n = 0;
  for (const s of states('loop')) {
    if (n++ % 41 || VORTICES.some((v) => Math.abs(Math.hypot(v.at[0] - s.c[0], v.at[1] - s.c[1]) - s.r) < 0.15)) continue;
    let sum = 0; const K = 2000;
    for (let i = 0; i < K; i++) { const t = (2 * Math.PI * i) / K, x = [s.c[0] + s.r * Math.cos(t), s.c[1] + s.r * Math.sin(t)]; for (const v of VORTICES) { const u = push(v.g, v.at, x); sum += ((-u[0] * Math.sin(t) + u[1] * Math.cos(t)) * 2 * Math.PI * s.r) / K; } }
    near(sum, circulation(s), 1e-6);
  }
});

test('pair: both vortices move at right angles to the line from the centre, at the same rate, and the centre rests', () => {
  for (const s of states('pair')) {
    const va = push(s.g, s.b, FIRST), vb = push(1, FIRST, s.b), o = centre(s);
    near(va[0] + s.g * vb[0], 0); near(va[1] + s.g * vb[1], 0);
    if (!o) { near(va[0], vb[0]); near(va[1], vb[1]); continue; }
    const d2 = (s.b[0] - FIRST[0]) ** 2 + (s.b[1] - FIRST[1]) ** 2, rate = (1 + s.g) / (2 * Math.PI * d2);
    for (const [at, v] of [[FIRST, va], [s.b, vb]]) { near(v[0], -rate * (at[1] - o[1])); near(v[1], rate * (at[0] - o[0])); }
  }
});

test('pair: the lengths of the two arrows compare the two speeds', () => {
  const drawn = (sc, id) => { const [a, b] = sc.strokes.find((c) => c.id === id).d.slice(1).split('L').map((p) => p.split(',').map(Number)); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
  let k = 0;
  for (const s of states('pair')) {
    if (s.g === 0 || k++ % 7) continue;
    const sc = scene('pair', s, 440, 440), va = Math.hypot(...push(s.g, s.b, FIRST)), vb = Math.hypot(...push(1, FIRST, s.b));
    near(drawn(sc, 'go-a') * vb, drawn(sc, 'go-b') * va, 0.2);
  }
});

test('pipe and stretch: the profiles solve their equations, and the totals are the integrals', () => {
  const e = 1e-3, lap = (f, x) => (f(x + e) - 2 * f(x) + f(x - e)) / e ** 2 + (f(x + e) - f(x - e)) / (2 * e * x);
  for (const s of states('pipe')) { near(s.mu * lap((x) => speed(s, x), s.R / 2), -4, 1e-4); let q = 0; for (let i = 0; i < 2000; i++) { const x = ((i + 0.5) * s.R) / 2000; q += (speed(s, x) * 2 * Math.PI * x * s.R) / 2000; } near(q, flux(s), 1e-4); }
  for (const s of states('stretch')) {
    // Steady vorticity equation: -(αr/2) ω' = αω + ν Δω.
    const a = pull(s), f = (x) => vorticity(s, x), x = 0.7;
    near(-((a * x) / 2) * ((f(x + e) - f(x - e)) / (2 * e)), a * f(x) + s.nu * lap(f, x), 1e-2 * Math.max(1, a));
    let q = 0; for (let i = 0; i < 6000; i++) { const r = (i + 0.5) / 500; q += (f(r) * 2 * Math.PI * r) / 500; } near(q, Math.PI, 1e-4);
  }
});

test('each possible goal is met by some state the reader can reach, no impossible one is, and none is met at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}: ${met.length} states meet it`);
    assert.notEqual(g.check(opening()), true, `${mode} goal ${i + 1} is met before the reader does anything`);
  });
  assert.equal(power(3, 3), 0); assert.equal(inside(opening()).length, 0);
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), mode === 'loop' || mode === 'pair' ? [320, 320] : [320, 256]]) {
    const ids = scene(mode, opening(), w, h).strokes.map((s) => s.id).join();
    let bad = 0, all = 0, n = 0;
    for (const s of states(mode)) {
      if (n++ % 3) continue;
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
      assert.equal(sc.strokes.map((x) => x.id).join(), ids);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`);
      for (const l of sc.labels) assert.ok(MARKS[mode].some((m) => m.id === l.id));
      for (const m of MARKS[mode]) if (m.name) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      const seen = sc.labels.filter((l) => l.id !== 'mid' || (l.cx > 0 && l.cx < w && l.cy > 0 && l.cy < h));
      seen.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || seen.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.deepEqual(nudged('pair', opening(), 'b', 0, 1).b, [2, 1.1]);
});

test('no name covers the point of another one, down to the size of a phone', () => {
  const cover = (box, [x, y]) => x > box.x - 3 && x < box.x + box.w + 3 && y > box.y - 3 && y < box.y + box.h + 3;
  let bad = 0, all = 0;
  for (const w of [260, 280, 300, 320, 440]) {
    const covered = (s) => { const sc = scene('pair', s, w, w); return sc.labels.some((l) => sc.dots.some((d) => cover(l.box, d.p))); };
    assert.ok(!covered(opening()), `the opening state at ${w} px`);
    states('pair').forEach((s, i) => { if (i % 7) return; all++; if (covered(s)) bad++; });
  }
  assert.ok(bad <= 0.01 * all, `${bad} of ${all}`);
});
