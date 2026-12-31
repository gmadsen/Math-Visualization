#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on statistical decision theory (js/figures/risk-charts-scene.mjs), without a browser:
// ABOUTME: risks by summation and simulation, the best rules, error probabilities by a recursion, goals, readouts, labels in frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, HIGH, SLIDERS, best, coinRisk, inverseSquare, meanRisks, opening, readoutTeX, rules, run, scene, set, shrinkRisk, sizeOf, test2 } from '../js/figures/risk-charts-scene.mjs';

const MODES = ['coin', 'rules', 'shrink', 'stop'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode]; yield opening(mode);
  for (let x = one.min; x <= one.max + 1e-9; x += one.step) for (let y = two.min; y <= two.max + 1e-9; y += two.step) yield set(mode, set(mode, opening(mode), one.key, x), two.key, y);
}

test('the risk for a coin is the sum over all numbers of heads', () => {
  const choose = (n, k) => { let v = 1; for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1); return v; };
  for (const n of [1, 7, 25]) for (const a of [0, 0.5, 2, 4]) for (const p of [0, 0.2, 0.5, 0.9]) {
    let sum = 0; for (let k = 0; k <= n; k++) sum += choose(n, k) * p ** k * (1 - p) ** (n - k) * ((k + a) / (n + 2 * a) - p) ** 2;
    assert.ok(Math.abs(sum - coinRisk(n, a, p)) < 1e-12);
  }
  for (const p of [0, 0.3, 1]) assert.ok(Math.abs(coinRisk(16, 2, p) - 1 / (4 * 25)) < 1e-12);
});

test('the best rules: no mixture has a smaller mean risk, and the opposite of the signal is never best', () => {
  for (const s of states('rules')) { const { low, names } = best(s); assert.ok(names.length >= 1 && !names.includes('O')); assert.ok(Math.abs(low - Math.min(1 - s.q, s.w, 1 - s.w)) < 1e-9); assert.ok(meanRisks(s).every((v) => v >= low - 1e-12)); assert.equal(rules(s).length, 4); }
});

test('the pull to 0: the risk agrees with a simulation, and the mean of 1/|X|² with its value at 0', () => {
  for (const d of [3, 5, 10]) assert.ok(Math.abs(inverseSquare(d, 0) - 1 / (d - 2)) < 1e-12);
  let x = 4711; const uni = () => { x = (x * 16807) % 2147483647; return x / 2147483647; }, normal = () => Math.sqrt(-2 * Math.log(uni())) * Math.cos(2 * Math.PI * uni());
  const d = 6, c = 4, theta = 2, N = 60000; let sum = 0;
  for (let i = 0; i < N; i++) { const v = Array.from({ length: d }, (_, k) => normal() + (k ? 0 : theta)), q = v.reduce((t, y) => t + y * y, 0); sum += v.reduce((t, y, k) => t + ((1 - c / q) * y - (k ? 0 : theta)) ** 2, 0); }
  assert.ok(Math.abs(sum / N - shrinkRisk(d, c, theta)) < 0.08, `${sum / N} ${shrinkRisk(d, c, theta)}`);
  for (const s of states('shrink')) for (const t of [0, 1, 3, 8]) { const r = shrinkRisk(s.d, s.c, t); assert.ok(r >= 2 - 1e-9); if (s.c && s.c < 2 * (s.d - 2)) assert.ok(r < s.d); }
});

test('the test with two bounds: errors and mean lengths follow from a recursion', () => {
  for (const s of [{ u: 4, l: 4 }, { u: 11, l: 4 }, { u: 1, l: 7 }]) for (const p of [HIGH, 1 - HIGH]) {
    let at = new Map([[0, 1]]), top = 0, mean = 0;
    for (let k = 0; k < 4000; k++) { const next = new Map(); for (const [y, w] of at) { mean += w; for (const [z, v] of [[y + 1, w * p], [y - 1, w * (1 - p)]]) if (z === s.u) top += v; else if (z !== -s.l) next.set(z, (next.get(z) ?? 0) + v); } at = next; }
    const t = test2(s); if (p === HIGH) { assert.ok(Math.abs(1 - top - t.high) < 1e-9); assert.ok(Math.abs(mean - t.nHigh) < 1e-6); } else { assert.ok(Math.abs(top - t.low) < 1e-9); assert.ok(Math.abs(mean - t.nLow) < 1e-6); }
  }
  // Wald: errors of 5 % need this many tosses on average.
  const D = 0.2 * Math.log(1.5), need = (0.95 * Math.log(19) + 0.05 * Math.log(1 / 19)) / D; assert.equal(need.toFixed(1), '32.7');
  const r = run({ u: 3, l: 3 }, 5, 0.5, 60); assert.ok(r.slice(1).every((y, i) => Math.abs(y - r[i]) === 1) && r.slice(0, -1).every((y) => Math.abs(y) < 3));
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id} ${JSON.stringify(s)}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
    sc.labels.forEach((l, j) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(j + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  }
});
