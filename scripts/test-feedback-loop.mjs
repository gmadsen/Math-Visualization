#!/usr/bin/env node
// ABOUTME: Unit tests for the feedback control page's figures (js/figures/feedback-loop-scene.mjs), without a browser: the
// ABOUTME: mathematics against direct computation, that each goal can be met or never, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { CHARTS, FIRST, GOALS, MARKS, SLIDERS, SYSTEMS, at, closedPoles, corrected, cube, fate, gainPoles, motion, moved, opening, peak, pend, planned, pointAt, positive, rate, reachRank, readoutTeX, reply, response, responseTeX, sameOutput, scene, sign, sizeOf, sum, turns, whichWorks } from '../js/figures/feedback-loop-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const range = (lo, hi, step) => Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => +(lo + i * step).toFixed(6));
const MODES = Object.keys(CHARTS);
const D = 1e-4, slope = (f, t) => (f(t + D) - f(t - D)) / (2 * D), bend = (f, t) => (f(t + D) - 2 * f(t) + f(t - D)) / (D * D);

/** Every state a mode's points and sliders can reach from `s`, thinned to one in `skip`. */
function* states(mode, s, skip = 1) {
  let n = 0;
  if (mode === 'plan') { for (const a of range(0.5, 1.5, 0.1)) for (const k of range(0, 4, 0.25)) if (n++ % skip === 0) yield { ...s, a, k }; return; }
  if (mode === 'poles') {
    for (const re of range(-3, 3, 0.25)) for (const im of range(-3, 3, 0.25)) if (n++ % skip === 0) yield moved('poles', s, 'p1', [re, im]);
    const real = moved('poles', s, 'p1', [0, 0]);
    for (const a of range(-3, 3, 0.25)) for (const b of range(-3, 3, 0.25)) if (n++ % skip === 0) yield moved('poles', moved('poles', real, 'p1', [a, 0]), 'p2', [b, 0]);
    return;
  }
  const m = MARKS[mode].find((x) => x.name), c = CHARTS[mode][m.chart];
  for (const zeta of mode === 'frequency' ? range(0.15, 1, 0.05) : [s.zeta]) {
    for (const x of range(...c.x, m.step[0])) for (const y of m.step[1] ? range(...c.y, m.step[1]) : [0]) {
      if (n++ % skip) continue;
      const next = moved(mode, { ...s, zeta }, m.id, [x, y]);
      if (next) yield next;
    }
  }
}

test('the plan and the feedback solve their equations, and whichWorks says which go to 0', () => {
  for (const s of states('plan', opening())) {
    const p = (t) => planned(s.a, t), f = (t) => corrected(s.a, s.k, t);
    near(p(0), 1); near(f(0), 1);
    near(slope(p, 1), s.a * p(1) - 2 * Math.exp(-1), 1e-6); near(slope(f, 1), (s.a - s.k) * f(1), 1e-6);
    const goes = (g) => Math.abs(g(200)) < 1e-3, want = whichWorks(s);
    assert.equal(goes(p), want === 'planned' || want === 'both', `plan at a=${s.a}`);
    assert.equal(goes(f), want === 'feedback' || want === 'both', `feedback at a=${s.a}, k=${s.k}`);
  }
});

test('the response solves the equation its poles belong to', () => {
  for (const { p1, p2 } of states('poles', opening())) {
    assert.ok(p1[1] === 0 ? p2[1] === 0 : p1[0] === p2[0] && p1[1] === -p2[1], `${p1} and ${p2} are not real or conjugate`);
    const b = -(p1[0] + p2[0]), c = p1[0] * p2[0] - p1[1] * p2[1], x = (t) => response(p1, p2, t);
    near(x(0), 1); near(slope(x, 0), 0, 1e-5);
    near(bend(x, 0.7) + b * slope(x, 0.7) + c * x(0.7), 0, 1e-4, `${p1} ${p2}`);
  }
});

test('the response formula in the readout has the values of the response', () => {
  const value = (tex, t) => {
    const js = tex.replace(/e\^\{([^}]*)t\}/g, (_, r) => `*E(${r === '' ? 1 : r === '-' ? -1 : r})`).replace(/\\(cos|sin) ([\d.]*)t/g, (_, f, w) => `*${f === 'cos' ? 'C' : 'S'}(${w || 1})`)
      .replace(/\\,/g, '').replace(/([\d.])t/g, '$1*T').replace(/(^|[ (+-])t/g, '$1T').replace(/(^|[(+-] ?)\*/g, '$1').replace(/\)\(/g, ')*(');
    return Function('E', 'C', 'S', 'T', `return ${js}`)((r) => Math.exp(r * t), (w) => Math.cos(w * t), (w) => Math.sin(w * t), t);
  };
  for (const { p1, p2 } of states('poles', opening())) near(value(responseTeX(p1, p2), 0.5), response(p1, p2, 0.5), 0.05, responseTeX(p1, p2));
  assert.equal(sum([[1, 'x'], [-1, 'y'], [0, 'z']]), 'x - y');
});

test('the pendulum comes to rest exactly when both poles are to the left', () => {
  for (const { K } of states('gains', opening())) {
    const [p, q] = gainPoles(K), right = Math.max(p[0], q[0]);
    near(p[0] + q[0], -K[1]); near(p[0] * q[0] - p[1] * q[1], K[0] - 1);
    assert.equal(fate(K) === 'rest', right < -1e-9, `K=${K}`);
    if (fate(K) === 'stops') assert.ok(p[0] === 0 && p[1] === 0 && q[0] < 0);
    if (fate(K) === 'swings') assert.ok(p[0] === 0 && p[1] !== 0);
    for (const z of [p, q]) assert.ok(z[0] >= -5 && z[0] <= 2 && Math.abs(z[1]) <= 3.5, `the pole ${z} is off the chart`);
  }
});

test('what the pendulum does at k = 1 depends on d', () => {
  assert.deepEqual([[1, 1], [1, 0], [1, -1], [0, 2], [2, 0], [2, 1]].map(fate), ['stops', 'falls', 'falls', 'falls', 'swings', 'rest']);
});

test('rank 1 happens exactly on the two eigenlines, which A keeps', () => {
  for (const { B } of states('reach', opening())) {
    const on = Math.abs(B[0]) === Math.abs(B[1]), zero = B[0] === 0 && B[1] === 0;
    assert.equal(reachRank(B), zero ? 0 : on ? 1 : 2);
    if (on) assert.equal(B[0] * pend(B)[1] - B[1] * pend(B)[0], 0);
  }
});

test('outputs agree in value exactly when sameOutput says so, and obey the system', () => {
  for (const sys of Object.keys(SYSTEMS)) {
    const { output } = SYSTEMS[sys];
    for (const s of states('hidden', { ...opening(), sys })) {
      const gap = Math.max(...[0, 0.4, 1, 1.5].map((t) => Math.abs(output(s.b, t) - output(FIRST, t))));
      assert.equal(gap < 1e-9, sameOutput(s), `${sys} ${s.b}`);
    }
  }
  // θ = θ₀cosh t + ω₀sinh t for the pendulum, so y is its derivative, or the sum of both.
  const th = (t) => 0.3 * Math.cosh(t) - 0.8 * Math.sinh(t);
  near(SYSTEMS.speed.output([0.3, -0.8], 0.9), slope(th, 0.9), 1e-6);
  near(SYSTEMS.sum.output([0.3, -0.8], 0.9), th(0.9) + slope(th, 0.9), 1e-6);
});

test('the steady output solves the equation, and the peak is the greatest enlargement', () => {
  for (const { zeta, f } of states('frequency', opening())) {
    const { size, lag } = reply(zeta, f), y = (t) => size * Math.cos(f * t - lag);
    near(bend(y, 1.3) + 2 * zeta * slope(y, 1.3) + y(1.3), Math.cos(f * 1.3), 1e-5);
    assert.ok(lag > 0 && lag < Math.PI && size <= peak(zeta) + 1e-9);
  }
  for (const z of [0.15, 0.4, 0.7, 0.75, 1]) near(Math.max(...range(0, 3, 0.001).map((w) => reply(z, w).size)), peak(z), 1e-4);
  assert.ok(peak(0.15) < CHARTS.frequency[0].y[1]);
});

test('the number of turns is the winding number, and the number of poles to the right', () => {
  for (const { q } of states('nyquist', opening())) {
    let angle = 0;
    const z = (i) => { const w = cube(Math.tan((i / 4000) * (Math.PI / 2))); return Math.atan2(w[1], w[0] - q); };
    for (let i = -4000; i < 4000; i++) { let d = z(i + 1) - z(i); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; angle += d; }
    near(-angle / (2 * Math.PI), turns(q), 1e-3, `q=${q}`);
    const poles = closedPoles(-1 / q);
    assert.equal(poles.filter((p) => p[0] > 0).length, turns(q), `q=${q}`);
    for (const [x, y] of poles) {
      const re = (x + 1) ** 3 - 3 * (x + 1) * y * y, im = 3 * (x + 1) ** 2 * y - y ** 3;
      near(re, 1 / q, 1e-6); near(im, 0, 1e-6);
      assert.ok(x >= -5 && x <= 3 && Math.abs(y) <= 4, `the pole ${x}, ${y} is off the chart`);
    }
  }
});

test('the rate of V is its derivative along the motion', () => {
  for (const damped of [true, false]) for (const { cm } of states('lyapunov', opening(), 7)) {
    const V = ([x, v]) => x * x + 2 * cm[0] * x * v + cm[1] * v * v, z = [0.7, -0.4], q = rate(cm, damped);
    near(slope((t) => V(motion(z, damped, t)), 0), q[0] * z[0] ** 2 + q[1] * z[0] * z[1] + q[2] * z[1] ** 2, 1e-6);
    if (sign(q) === 'negative') for (let a = 0; a < 180; a += 3) { const [x, v] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; assert.ok(q[0] * x * x + q[1] * x * v + q[2] * v * v < 0); }
  }
  // The solution of the Lyapunov equation the page gives: V = (3x² + 2xv + 2v²)/2, V′ = −x² − v².
  rate([1 / 3, 2 / 3], true).forEach((v, i) => near(1.5 * v, [-1, 0, -1][i]));
  near(motion([1.8, 0], true, 0)[0], 1.8);
});

test('each possible goal is met by some state the reader can reach, and no impossible one is', () => {
  for (const [mode, goals] of Object.entries(GOALS)) goals.forEach((g, i) => {
    const met = [...states(mode, { ...opening(), ...g.start })].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}: ${met.length} states meet it`);
    assert.notEqual(g.check({ ...opening(), ...g.start }), true, `${mode} goal ${i + 1} is met before the reader does anything`);
  });
  assert.deepEqual([...states('gains', opening())].filter((s) => GOALS.gains[1].check(s) === true).map((s) => s.K), [[3, 2]]);
  // Meeting the second goal of lyapunov needs V positive as well.
  for (const s of states('lyapunov', opening())) if (GOALS.lyapunov[1].check(s) === true) assert.ok(positive(s.cm));
});

test('a point lands where its pixel says, and p₁ and p₂ part on the real axis', () => {
  for (const mode of MODES) for (const m of MARKS[mode].filter((x) => x.name)) {
    const s = opening(), sc = scene(mode, s, ...sizeOf(mode)), p = sc.dots.find((d) => d.id === m.id).p, z = pointAt(mode, sc, m.chart, p), want = at(s, m.id);
    near(z[0], want[0], 1e-6); near(z[1], want[1], 1e-6);
  }
  const met = moved('poles', opening(), 'p1', [-1, 0]);
  assert.deepEqual([met.p1, met.p2], [[-1, 0], [-1, 0]]);
  assert.deepEqual(moved('poles', met, 'p2', [-2, 0]).p1, [-1, 0]);
  assert.equal(moved('nyquist', opening(), 'q', [0.01, 0]), null);
});

test('every state has the same strokes and captions, finite paths, and a short readout', () => {
  for (const mode of MODES) {
    const base = scene(mode, opening(), 760, 392).strokes.map((x) => x.id).join();
    for (const s0 of states(mode, opening(), 5)) for (const revealed of [false, true]) {
      const s = { ...s0, revealed }, sc = scene(mode, s, 760, 392);
      assert.equal(sc.strokes.map((x) => x.id).join(), base);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`);
      for (const d of sc.dots) assert.ok(MARKS[mode].some((m) => m.id === d.id), `${mode}: no mark ${d.id}`);
      assert.ok(!/NaN|undefined|--/.test(readoutTeX(mode, s)), readoutTeX(mode, s));
    }
  }
  for (const list of Object.values(SLIDERS)) for (const { key, min, max } of list) assert.ok(opening()[key] >= min && opening()[key] <= max);
});

test('labels stay in the frame and apart, on a desktop and on a phone', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), mode === 'plan' || mode === 'reach' ? [340, 340] : [340, 707]]) {
    let bad = 0, all = 0;
    for (const s0 of states(mode, opening(), 3)) for (const revealed of [false, true]) {
      const sc = scene(mode, { ...s0, revealed }, w, h);
      sc.labels.forEach((l, i) => {
        all++;
        assert.ok(l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h, `${mode} ${l.id} leaves the frame`);
        if (!l.ok || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++;
      });
    }
    assert.ok(bad <= 0.02 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
});
