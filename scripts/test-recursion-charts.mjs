#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on difference and functional equations (js/figures/recursion-charts-scene.mjs),
// ABOUTME: without a browser: formulas with roots, the gamma function, the invariant curve, additive graphs, goals, the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, SLIDERS, fixed, gammaOf, graph, invariant, level, lyness, opening, period, readoutTeX, roots, scene, set, shown, size, sizeOf, terms, wave } from '../js/figures/recursion-charts-scene.mjs';

const MODES = ['roots', 'gamma', 'lyness', 'additive'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode], n = (x) => Math.round((x.max - x.min) / x.step); yield opening(mode);
  for (let i = 0; i <= n(one); i++) for (let j = 0; j <= n(two); j++) yield set(mode, set(mode, opening(mode), one.key, +(one.min + i * one.step).toFixed(2)), two.key, +(two.min + j * two.step).toFixed(2));
}
const near = (a, b, e = 1e-7) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);

test('terms from the powers of the roots', () => {
  for (const s of states('roots')) {
    const [r, t] = roots(s), a = terms(s, 12);
    if (r[1]) { const m = Math.hypot(...r), w = Math.atan2(r[1], r[0]), B = (1 - m * Math.cos(w)) / (m * Math.sin(w)); a.forEach((v, n) => near(m ** n * (Math.cos(n * w) + B * Math.sin(n * w)), v)); }
    else if (r[0] !== t[0]) { const A = (1 - t[0]) / (r[0] - t[0]); a.forEach((v, n) => near(A * r[0] ** n + (1 - A) * t[0] ** n, v)); }
    if (size(s) < 0.99) assert.ok(Math.abs(terms(s, 3000)[3000]) < 1e-6);
  }
  for (const [p, q] of [[1, -0.5], [1.5, -0.75]]) assert.equal(GOALS.roots[1].check({ ...opening('roots'), p, q }), true); // an exact 0 stands between the signs
  assert.equal(period({ ...opening('roots'), p: 1, q: -1 }), 6); assert.equal(period({ ...opening('roots'), p: -1, q: -1 }), 3);
});

test('the gamma function by an integral, and the equation for every wave', () => {
  for (const x of [1.25, 2, 3.5, 4.4]) { let t = 0; const h = 0.001; for (let i = 1; i < 60000; i++) t += (i % 2 ? 4 : 2) * (i * h) ** (x - 1) * Math.exp(-i * h); near((t * h) / 3, gammaOf(x), 1e-4); }
  for (const s of states('gamma')) for (const x of [0.3, 1, 1.7, 2.9]) near(gammaOf(x + 1) * wave(s, x + 1), x * gammaOf(x) * wave(s, x));
  for (const s of states('gamma')) { const h = 1e-3, f = (x) => Math.log(gammaOf(x) * wave(s, x)); let low = 1; for (let x = 0.5; x < 60; x += 0.05) low = Math.min(low, f(x + h) - 2 * f(x) + f(x - h)); assert.equal(low > 0, s.c === 0, JSON.stringify(s)); }
});

test('Lyness: the invariant, the curve, five and six steps', () => {
  for (const s of states('lyness')) {
    const x = lyness(s), v = invariant(s.a, s.s, s.s); for (let i = 1; i < x.length; i++) near(invariant(s.a, x[i - 1], x[i]), v, 1e-6);
    for (const [p, q] of level(s)) near(invariant(s.a, p, q), v, 1e-6);
    if (s.a === 1) for (let i = 0; i < 20; i++) near(x[i + 5], x[i], 1e-9);
    if (s.a === 0) for (let i = 0; i < 20; i++) near(x[i + 6], x[i], 1e-9);
    const set5 = new Set(x.slice(1).map((y, i) => `${x[i].toFixed(6)} ${y.toFixed(6)}`)).size; if (GOALS.lyness[0].check(s) === true) assert.ok(set5 === 5 && Math.abs(s.s - fixed(1)) > 0.01); else assert.notEqual(set5, 5, JSON.stringify(s));
  }
});

test('additive: sums of points of the graph are points of the graph', () => {
  for (const s of states('additive')) { if (s.n > 8) continue; const g = graph({ ...s, n: 3 }), all = graph({ ...s, n: 6 }); for (const [x, y] of g) for (const [u, v] of g) if (Math.abs(x + u) <= 1) assert.ok(all.some(([p, q]) => Math.abs(p - x - u) < 1e-9 && Math.abs(q - y - v) < 1e-9)); }
  assert.equal(shown('v', 3), '√2'); assert.equal(shown('p', 1), '1.00');
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true|false/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, mode === 'roots' ? 520 : 290]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
