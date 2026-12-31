#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on thermodynamics and heat (js/figures/heat-charts-scene.mjs), without a browser:
// ABOUTME: energy balance of a cycle, Carnot's engine, van der Waals' curve, heat in a rod, goals and the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, SLIDERS, areas, balance, gain, mean, nudged, opening, pressure, readoutTeX, scene, set, share, sides, sizeOf, volumes, warmth } from '../js/figures/heat-charts-scene.mjs';

const MODES = ['cycle', 'engine', 'vapour', 'rod'];
/** All states of the sliders and of the point; for the rod every fifth time. */
function* states(mode) {
  let all = [opening(mode)];
  for (const { key, min, max, step } of SLIDERS[mode]) all = all.flatMap((s) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => set(mode, s, key, +(min + i * step).toFixed(2))));
  if (mode === 'rod') all = all.filter((s) => Math.round(100 * s.t) % 10 === 0);
  if (mode === 'cycle') { const g = Array.from({ length: 8 }, (_, i) => (i + 1) / 2); all = g.flatMap((v) => g.map((p) => ({ ...opening(mode), c: [v, p] }))); }
  yield opening(mode); yield* all;
}
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);

test('cycle: heat by adding small steps of dU + p dV, and what comes in is work and what goes back', () => {
  for (const { c } of states('cycle')) {
    const [v, p] = c, P = [[1, 1], [1, p], [v, p], [v, 1], [1, 1]]; let work = 0;
    sides(c).forEach((q, i) => { const [a, b] = [P[i], P[i + 1]], N = 200; let heat = 0; for (let k = 0; k < N; k++) { const V = (u) => a[0] + (u * (b[0] - a[0])) / N, Q = (u) => a[1] + (u * (b[1] - a[1])) / N; const w = Q(k + 0.5) * (V(k + 1) - V(k)); work += w; heat += 1.5 * (V(k + 1) * Q(k + 1) - V(k) * Q(k)) + w; } near(heat, q, 1e-9); });
    const b = balance(c); near(b.work, work, 1e-9); near(b.got - b.gave, b.work); if (b.work > 0) assert.ok(b.work / b.got < 0.4);
  }
  assert.deepEqual(nudged('cycle', opening('cycle'), 'c', 1, -1).c, [3.5, 2.5]);
});

test('engine: an ideal gas on two isotherms and two adiabats has the same share', () => {
  for (const s of states('engine')) { if (s.h === s.l) { assert.equal(share(s), 0); continue; }
    const V1 = 1, V2 = 2, k = (s.h / s.l) ** 1.5, N = 2000; let work = 0; const add = (a, b, p) => { for (let i = 0; i < N; i++) { const v = a * (b / a) ** ((i + 0.5) / N); work += p(v) * v * (Math.log(b / a) / N); } };
    add(V1, V2, (v) => s.h / v); add(V2, V2 * k, (v) => (s.h * V2 ** (2 / 3)) / v ** (5 / 3)); add(V2 * k, V1 * k, (v) => s.l / v); add(V1 * k, V1, (v) => (s.h * V1 ** (2 / 3)) / v ** (5 / 3)); near(work / (s.h * Math.log(2)), share(s), 1e-5); }
});

test('vapour: the volumes solve the equation, the areas by adding strips', () => {
  for (const s of states('vapour')) {
    const v = volumes(s.T, s.p); assert.ok(v.length === 1 || v.length === 3, `${s.T} ${s.p} ${v}`); for (const x of v) near(pressure(s.T, x), s.p, 1e-7);
    if (v.length === 3 && Math.round(100 * s.p) % 10 === 0) { const strip = (a, b) => { let sum = 0; const N = 2000; for (let i = 0; i < N; i++) sum += (pressure(s.T, a + ((i + 0.5) * (b - a)) / N) - s.p) * ((b - a) / N); return sum; }, [A, B] = areas(s); near(A, -strip(v[0], v[1]), 1e-4); near(B, strip(v[1], v[2]), 1e-4); assert.ok(A > 0 && B > 0); }
    if (s.T >= 1) assert.equal(v.length, 1);
  }
});

test('rod: the temperature by a small-step scheme, no loss of heat, growing entropy', () => {
  const s = { ...opening('rod'), a: 4, f: 0.3 }, N = 100, dt = 0.00004; let u = Array.from({ length: N }, (_, i) => ((i + 0.5) / N < s.f ? s.a : 1));
  for (let k = 1; k <= 2500; k++) { u = u.map((x, i) => x + dt * N * N * ((u[i - 1] ?? x) - 2 * x + (u[i + 1] ?? x))); if (k % 500 === 0) for (const i of [0, 20, 50, 99]) near(warmth({ ...s, t: k * dt }, (i + 0.5) / N), u[i], 3e-3); }
  for (const r of states('rod')) { let sum = 0; for (let i = 0; i < 200; i++) sum += warmth(r, (i + 0.5) / 200) / 200; near(sum, mean(r), 1e-3); if (r.t) assert.ok(gain(r) >= gain({ ...r, t: r.t - 0.01 }) - 1e-9 && warmth(r, 0) <= r.a + 1e-9 && warmth(r, 1) >= 1 - 1e-9); }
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
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 60, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
