#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on survival analysis (js/figures/life-charts-scene.mjs), without a browser:
// ABOUTME: hazards, the Kaplan–Meier estimate by handing over weights, the log-rank numbers, mixtures, goals, readouts, the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACTOR, GOALS, PERSONS, ROBUST, SLIDERS, TEN, alive, crossing, group, hazard, kaplanMeier, leaving, logLik, opening, readoutTeX, scene, set, sizeOf, top } from '../js/figures/life-charts-scene.mjs';

const MODES = ['hazard', 'steps', 'cox', 'mix'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode]; yield opening(mode);
  for (let x = one.min; x <= one.max + 1e-9; x += one.step) for (let y = two.min; y <= two.max + 1e-9; y += two.step) yield set(mode, set(mode, opening(mode), one.key, x), two.key, y);
}

test('the hazard is minus the slope of log S', () => {
  for (const s of states('hazard')) for (const t of [0.5, 1, 2.5]) { const d = 1e-5, slope = (Math.log(alive(s, t - d)) - Math.log(alive(s, t + d))) / (2 * d); assert.ok(Math.abs(slope - hazard(s, t)) < 1e-4 * (1 + slope)); }
});

test('Kaplan–Meier: the same values if each leaver hands over the weight in equal parts', () => {
  for (const s of states('steps')) {
    const L = leaving(s), w = Array(PERSONS + 1).fill(1 / PERSONS); w[0] = 0; let left = 1; const v = [1];
    for (let t = 1; t <= PERSONS; t++) { if (L.includes(t)) { for (let u = t + 1; u <= PERSONS; u++) w[u] += w[t] / (PERSONS - t); } else left -= w[t]; v.push(left); }
    kaplanMeier(L).forEach((y, t) => { assert.ok(Math.abs(y - v[t]) < 1e-12); assert.ok(y >= kaplanMeier([])[t] - 1e-12); });
  }
});

test('Cox: the slope at 0 is O − E of the log-rank test, and the clock has no influence', () => {
  let O = 0, E = 0, V = 0; for (const p of TEN) if (p.died) { const at = TEN.filter((q) => q.t >= p.t), e = at.filter((q) => q.x).length / at.length; O += p.x; E += e; V += e * (1 - e); }
  assert.equal(O, 5); assert.equal(E.toFixed(2), '2.86'); assert.equal(V.toFixed(2), '1.64'); assert.equal(((O - E) / Math.sqrt(V)).toFixed(2), '1.67');
  assert.ok(Math.abs((logLik(1e-5, 1) - logLik(-1e-5, 1)) / 2e-5 - (O - E)) < 1e-6);
  for (const e of [0.5, 2, 3]) { assert.ok(Math.abs(logLik(0.7, e) - logLik(0.7, 1)) < 1e-12); assert.ok(Math.abs(top(e) - top(1)) < 1e-6); }
  assert.equal(top(1).toFixed(1), '1.3');
});

test('mixtures: the hazard of a group is minus the slope of log S, starts as a mean and falls', () => {
  for (const s of states('mix')) for (const treated of [false, true]) {
    const c = treated ? FACTOR : 1; assert.ok(Math.abs(group(s, 0, treated).hazard - c * (s.f * s.g + (1 - s.f) * ROBUST)) < 1e-12); let before = Infinity;
    for (let t = 0.1; t <= 6; t += 0.5) { const d = 1e-5, a = group(s, t, treated), slope = (Math.log(group(s, t - d, treated).alive) - Math.log(group(s, t + d, treated).alive)) / (2 * d); assert.ok(Math.abs(slope - a.hazard) < 1e-6); assert.ok(a.hazard <= before + 1e-12); before = a.hazard; assert.ok(group(s, t, true).alive > group(s, t, false).alive); }
  }
  assert.equal(crossing({ ...opening('mix'), f: 0 }), null);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 440]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id} ${JSON.stringify(s)}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
