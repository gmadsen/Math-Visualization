#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on integral transforms (js/figures/transform-charts-scene.mjs), without a browser:
// ABOUTME: areas, solutions and errors against numerical integrals, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, SLIDERS, answer, data, opening, readoutTeX, scene, sizeOf, slope, solution, transform } from '../js/figures/transform-charts-scene.mjs';

const MODES = ['laplace', 'steps', 'ripple'];
const near = (a, b, d = 1e-4) => assert.ok(Math.abs(a - b) < d * (1 + Math.abs(b)), `${a} and ${b}`);
const integral = (f, a, b, n = 20000) => { let v = 0; for (let i = 0; i < n; i++) v += f(a + ((i + 0.5) * (b - a)) / n); return (v * (b - a)) / n; };
function* states(mode) {
  const [p, q] = SLIDERS[mode], grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + step * i).toFixed(2) + 0);
  for (const u of grid(p)) for (const v of grid(q)) yield { ...opening(mode), [p.key]: u, [q.key]: v };
}

test('the area is the integral of the damped function', () => {
  for (const [a, s] of [[0.25, 1], [-1, 0], [1, 1.5]]) near(integral((t) => Math.exp((a - s) * t), 0, 60), transform(a, s));
  assert.equal(transform(0.5, 0.5), Infinity); assert.equal(transform(1, 0.25), Infinity);
});

test('the steps come from the integral equation, and the solution solves it', () => {
  for (const l of [-4, -1.5, 1, 4]) {
    for (let n = 0; n < 4; n++) near(1 + l * integral((s) => s * slope(l, n) * s, 0, 1), slope(l, n + 1));
    near(1 + l * integral((s) => s * solution(l) * s, 0, 1), solution(l));
  }
  assert.equal(solution(3), null);
});

test('the answer is the derivative of the data, and the errors are as large as the readout says', () => {
  for (const s of states('ripple')) if (s.w % 6 === 1) {
    for (const t of [0.3, 1.7]) near((data(s, t + 1e-5) - data(s, t - 1e-5)) / 2e-5, answer(s, t));
    let d = 0, a = 0; for (let i = 0; i <= 4000; i++) { const t = i / 2000; d = Math.max(d, Math.abs(data(s, t) - (t * t) / 2)); a = Math.max(a, Math.abs(answer(s, t) - t)); }
    near(d, s.e * (s.w === 1 ? Math.sin(Math.PI / 2) : 1), 1e-3); near(a, s.e * s.w, 1e-3);
  }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN|Infinity/.test(v)); }
    if (mode === 'steps' && i === 0) assert.deepEqual(met.map((s) => s.n), [4]);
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

test('no line runs through a name in a key', () => {
  const hits = ([x0, y0], [x1, y1], b) => { for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40, y = y0 + ((y1 - y0) * i) / 40; if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true; } return false; };
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256], [320, 420]]) for (const s of states(mode)) {
    const sc = scene(mode, s, w, h), keys = sc.labels.filter((l) => l.id.startsWith('n-'));
    for (const x of sc.strokes) if (!x.id.startsWith('k-')) { const ps = [...x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]); for (let i = 1; i < ps.length; i++) for (const l of keys) assert.ok(!hits(ps[i - 1], ps[i], l.box), `${mode} ${x.id} through ${l.id} at ${w}`); }
  }
});
