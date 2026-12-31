#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on inequalities (js/figures/inequality-charts-scene.mjs), without a browser:
// ABOUTME: power means, the two areas, comparing triples, averages of powers, goals and the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, SLIDERS, TRIPLES, areas, below, gap, mean, moved, nudged, opening, partner, place, ratio, ratios, readoutTeX, scene, set, sizeOf, squares } from '../js/figures/inequality-charts-scene.mjs';

const MODES = ['means', 'young', 'spread', 'hardy'];
/** All states of the sliders, and some places of the points. */
function* states(mode) {
  let all = [opening(mode)];
  for (const { key, min, max, step } of SLIDERS[mode]) all = all.flatMap((s) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => set(mode, s, key, +(min + i * step).toFixed(2))));
  if (mode === 'young') { const g = [0, 0.05, 0.25, 0.5, 0.9, 1, 1.2, 1.5]; all = all.flatMap((s) => g.flatMap((u) => g.map((v) => ({ ...s, w: [u, v] })))); }
  if (mode === 'spread') all = TRIPLES.filter((_, i) => i % 5 === 0).flatMap((x) => TRIPLES.map((y) => ({ ...opening(mode), x, y })));
  yield opening(mode); yield* all;
}
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);

test('means: they grow with p, stay between the numbers, and p = 0 is the limit', () => {
  for (const s of states('means')) { const { a, b, m } = s, v = mean(a, b, m); assert.ok(v >= Math.min(a, b) - 1e-9 && v <= Math.max(a, b) + 1e-9); if (a !== b) assert.ok(mean(a, b, m + 0.5) > v); near(mean(a, b, 1e-6), mean(a, b, 0), 1e-5); near(mean(a, b, -m), 1 / mean(1 / a, 1 / b, m)); }
  near(mean(1, 9, -1), 1.8); near(mean(2, 8, 0), 4);
});

test('young: the areas by adding strips, and equality exactly on the curve', () => {
  for (const s of states('young')) {
    const [u, v] = s.w, N = 4000; let A = 0, B = 0; for (let i = 0; i < N; i++) { A += (((i + 0.5) / N) * u) ** (s.p - 1); B += (((i + 0.5) / N) * v) ** (1 / (s.p - 1)); }
    const [a, b] = areas(s.p, s.w); near((A * u) / N, a, 1e-3); near((B * v) / N, b, 1e-3); near(1 / s.p + 1 / partner(s.p), 1); assert.ok(gap(s) > -1e-12); assert.equal(Math.abs(gap(s)) < 1e-9, Math.abs(v - u ** (s.p - 1)) < 1e-9);
  }
});

test('spread: comparing by sums is the same as lying in the hull of all orders, and convex sums agree', () => {
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  for (const { x, y } of states('spread')) {
    const [a, b, c] = [...x].sort((i, j) => j - i), hull = [[a, b, c], [b, a, c], [c, a, b], [c, b, a], [b, c, a], [a, c, b]].map(place), p = place(y); // counterclockwise
    const inside = a === c ? y.every((v) => v === 4) : hull.every((h, i) => cross(h, hull[(i + 1) % 6], p) >= -1e-9);
    assert.equal(below(y, x), inside, `${x} ${y}`); if (below(y, x)) for (const f of [(t) => t * t, (t) => 2 ** t, (t) => Math.max(t - 5, 0)]) assert.ok(y.reduce((q, t) => q + f(t), 0) <= x.reduce((q, t) => q + f(t), 0) + 1e-9);
  }
  assert.equal(squares([1, 7, 4]), 66);
});

test('hardy: the ratio by its definition, always below 4', () => {
  for (const s of [0, 0.35, 0.6, 1, 1.5]) for (const k of [1, 2, 3]) { let one = 0, two = 0; const a = Array.from({ length: 10 ** k }, (_, i) => 1 / (i + 1) ** s); let t = 0; a.forEach((v, i) => { t += v; one += v * v; two += (t / (i + 1)) ** 2; }); near(ratio({ ...opening('hardy'), s, k }), two / one, 1e-9); }
  for (const s of states('hardy')) for (const v of ratios(s.s)) assert.ok(v >= 1 - 1e-12 && v < 3.5);
});

test('points keep to the grid and to the triangle', () => {
  const s = opening('spread'); for (let i = 0; i < 60; i++) { const z = [9 * Math.cos(i), 9 * Math.sin(i)], t = moved('spread', s, 'y', z).y; assert.ok(t.every((v) => v >= 0 && Number.isInteger(v))); assert.equal(t[0] + t[1] + t[2], 12); }
  for (const t of TRIPLES) { assert.deepEqual(moved('spread', s, 'x', place(t)).x, t); for (const [by, up] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = nudged('spread', { ...s, x: t }, 'x', by, up).x; assert.ok(n.every((v) => v >= 0)); assert.equal(n[0] + n[1] + n[2], 12); if (n !== t) { const p = place(t), q = place(n); assert.ok(by * (q[0] - p[0]) + up * (q[1] - p[1]) > 0.5); } } }
  assert.deepEqual(moved('young', opening('young'), 'w', [3, -1]).w, [1.5, 0]); assert.deepEqual(nudged('young', opening('young'), 'w', 0, 1).w, [1.2, 0.95]);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true|false/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 520]]) { let n = 0; for (const s of states(mode)) {
    if (mode !== 'hardy' && n++ % 7) continue;
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  } }
});
