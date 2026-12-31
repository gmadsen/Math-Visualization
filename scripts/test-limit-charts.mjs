#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on asymptotic methods (js/figures/limit-charts-scene.mjs), without a browser:
// ABOUTME: the model series, two hills, the spiral, the layer against its equation, goals, readouts, the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, SLIDERS, best, errors, exact, flat, gap, hills, joined, laplace, opening, outer, path, readoutTeX, scene, set, sizeOf, solution, total, valley } from '../js/figures/limit-charts-scene.mjs';

const MODES = ['series', 'hills', 'phase', 'layer'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode]; yield opening(mode);
  for (let x = one.min; x <= one.max + 1e-9; x += one.step) for (let y = two.min; y <= two.max + 1e-9; y += two.step) yield set(mode, set(mode, opening(mode), one.key, x), two.key, y);
}

test('the model integral: x e^x E1(x) by a continued fraction, and errors below the first omitted term', () => {
  for (let x = 2; x <= 12; x++) {
    let f = 0; for (let k = 200; k >= 1; k--) f = k / (1 + k / (x + f)); // E1(x) e^x = 1/(x + 1/(1 + 1/(x + 2/(1 + 2/(x + …
    assert.ok(Math.abs(x / (x + f) - exact(x)) < 1e-8, `${x}`);
    let term = 1; errors(x).forEach((e, i) => { term *= (i + 1) / x; assert.ok(e < term + 1e-9); }); assert.ok(Math.abs(best(x) - x) <= 1);
  }
  assert.ok(Math.min(...errors(10)) < 2e-4); assert.ok(Math.min(...errors(4)) > 0.03);
});

test('two hills: the valleys, the ratio, and Laplace for large x', () => {
  for (const s of states('hills')) {
    for (const t of flat(s.a)) assert.ok(Math.abs(4 * t ** 3 - 4 * t + s.a) < 1e-12);
    const h = hills(s); assert.ok(h.share > 0 && h.share < 1);
    if (s.x >= 20 && (s.a === 0 || Math.abs(s.a * s.x) >= 3)) assert.ok(Math.abs(laplace(s) / h.area - 1) < 0.04, JSON.stringify(s));
    if (s.a) assert.ok(Math.abs(Math.log(h.share / (1 - h.share)) + 2 * s.a * s.x) < 0.35, JSON.stringify(s));
  }
  assert.ok(valley(0.1, -1) < valley(0.1, 1));
});

test('the spiral: a finer sum gives the same end, and the ends of the interval give 1/x', () => {
  for (const s of states('phase')) {
    let re = 0, im = 0; const N = 20000, h = 4 / N; for (let i = 0; i <= N; i++) { const p = s.x * (-2 + i * h - s.c) ** 2, w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2; re += w * Math.cos(p); im += w * Math.sin(p); }
    const end = path(s)[1200]; assert.ok(Math.hypot((re * h) / 3 - end[0], (im * h) / 3 - end[1]) < 2e-3, JSON.stringify(s));
    if (Math.abs(s.c) === 3) assert.ok(total(s) < 1 / s.x);
  }
});

test('the layer: equation, conditions, limits', () => {
  for (const s of states('layer')) {
    assert.ok(Math.abs(solution(s, 0) - 1) < 1e-9 && Math.abs(solution(s, 1) - 1) < 1e-9);
    for (const t of [0.05, 0.3, 0.5, 0.97]) { const d = 1e-4, [a, b, c] = [solution(s, t - d), solution(s, t), solution(s, t + d)]; assert.ok(Math.abs((s.e * (a - 2 * b + c)) / d ** 2 + (s.b * (c - a)) / (2 * d) + b) < 1e-2 * (1 + Math.abs(c - a) / d), JSON.stringify(s)); }
    assert.equal(outer(s, s.b > 0 ? 1 : 0), 1); assert.ok(Math.abs(joined(s, s.b > 0 ? 0 : 1) - 1) < 1e-12); assert.ok(gap(s) < 4 * s.e);
  }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, mode === 'phase' ? 520 : 290]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id} ${JSON.stringify(s)}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
