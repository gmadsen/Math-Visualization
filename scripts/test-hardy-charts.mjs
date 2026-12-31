#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on Hardy spaces (js/figures/hardy-charts-scene.mjs), without a browser:
// ABOUTME: means on circles, Blaschke products, coefficients of an inverse, products of distances, goals and the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, SLIDERS, apart, coefficient, height, inside, limit, mean, moved, norm, nudged, onCircle, opening, product, readoutTeX, scene, set, sizeOf, total, turns, when } from '../js/figures/hardy-charts-scene.mjs';

const MODES = ['means', 'zeros', 'inverse', 'spread'], TAU = 2 * Math.PI;
/** All states of the sliders, and points on a coarse grid. */
function* states(mode) {
  let all = [opening(mode)]; const spots = [[0, 0], [0.5, 0], [-0.5, 0], [0.3, 0.4], [0.9, 0], [-0.6, -0.6], [0, -0.9], [0.1, 0.7]];
  for (const { key, min, max, step } of SLIDERS[mode]) all = all.flatMap((s) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => set(mode, s, key, +(min + i * step).toFixed(2))));
  if (mode === 'zeros') all = spots.flatMap((u) => spots.map((v) => ({ ...opening(mode), u, v })));
  if (mode === 'inverse') all = [...spots, [1, 0], [0.6, 0.8], [0, -1], [1.4, 0], [0.9, 0.9], [-1.4, 0], [0.8, -1.1], [1, 0.1]].map((c) => ({ ...opening(mode), c }));
  yield opening(mode); yield* all;
}
const near = (a, b, e = 1e-7) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);

test('means: the same by an integral, they never fall, and the limit', () => {
  for (const s of states('means')) { const { a, p, r } = s, N = 800; let t = 0; for (let i = 0; i < N; i++) t += height(a, r, (TAU * i) / N) ** p; near((t / N) ** (1 / p), mean(a, p, r)); if (r) assert.ok(mean(a, p, r) > mean(a, p, r - 0.05)); }
  for (const [a, p] of [[0.4, 1], [0.1, 4], [0.2, 2], [0.3, 3]]) { assert.ok(inside(a, p)); assert.ok(mean(a, p, 0.95) < norm(a, p)); assert.ok(norm(a, p) - mean(a, p, 0.9999) < 0.5 * (norm(a, p) - mean(a, p, 0.9))); }
  near(norm(0.5, 1), 1.18034059901609622604); assert.equal(inside(0.5, 2), false); assert.equal(norm(0.5, 2), Infinity);
});

test('zeros: the turns, compared with the product itself, and points at equal steps', () => {
  const times = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], over = (z, [c, d]) => times(z, [c / (c * c + d * d), -d / (c * c + d * d)]);
  const factor = ([x, y], [p, q]) => over([p - x, q - y], [1 - (x * p + y * q), -(x * q - y * p)]);
  for (const s of states('zeros')) {
    const B = (t) => { const z = [Math.cos(t), Math.sin(t)]; return times(factor(s.u, z), factor(s.v, z)); }, b0 = B(0); let last = 0;
    for (let i = 1; i <= 60; i++) { const t = (TAU * i) / 60, w = turns(s, t), z = over(B(t), b0); near(Math.hypot(...z), 1); near(z[0], Math.cos(TAU * w)); near(z[1], Math.sin(TAU * w)); assert.ok(w > last); last = w; }
    near(last, 2); near(turns(s, when(s, 0.625)), 0.625);
  }
});

test('inverse: the coefficients and their sum, by an integral', () => {
  for (const { c } of states('inverse')) { if (onCircle(c)) continue; const N = 4000; let sum = 0;
    for (let n = -300; n < 300; n++) sum += coefficient(c, n); if (Math.abs(Math.hypot(...c) - 1) > 0.09) near(sum, total(c), 1e-6);
    for (const n of [-3, -1, 0, 2]) { let x = 0, y = 0; for (let i = 0; i < N; i++) { const t = (TAU * i) / N, p = Math.cos(t) - c[0], q = Math.sin(t) - c[1], m = p * p + q * q, C = Math.cos(n * t), S = Math.sin(n * t); x += (p * C - q * S) / m; y -= (q * C + p * S) / m; } near(Math.hypot(x, y) / N, coefficient(c, n), 1e-6); } }
});

test('spread: distances from the definition, and the limit of the products', () => {
  for (const { q } of states('spread')) { for (const [m, n] of [[1, 2], [3, 1], [2, 4]]) { const z = 1 - q ** m, w = 1 - q ** n; near(Math.abs(z - w) / (1 - z * w), apart(q, m, n), 1e-6); } if (q < 0.8) near(product(q, 120), limit(q), 1e-6); for (let n = 1; n < 10; n++) assert.ok(product(q, n) > limit(q)); }
});

test('points keep to the grid and to their disc', () => {
  const s = opening('zeros'); for (let i = 0; i < 60; i++) { const z = [2 * Math.cos(i), 2 * Math.sin(i)]; assert.ok(Math.hypot(...moved('zeros', s, 'u', z).u) <= 0.9 + 1e-9); assert.ok(Math.hypot(...moved('inverse', s, 'c', z).c) <= 1.4 + 1e-9); }
  assert.deepEqual(nudged('zeros', s, 'v', -1, 0).v, [-0.6, 0]); assert.equal(nudged('zeros', { ...s, v: [0.9, 0] }, 'v', 0, 1).v[1], 0);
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
    if (mode === 'means' && (s.r * 20) % 5 > 0.01) continue;
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
