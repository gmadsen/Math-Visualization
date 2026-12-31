#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on real algebraic geometry (js/figures/real-charts-scene.mjs), without a browser:
// ABOUTME: root counts, certificates and ovals against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { CHAIN, GOALS, LOW, SLIDERS, best, changes, cusp, describe, level, moved, nudged, opening, ovals, pieces, pointAt, quartic, readoutTeX, rest, roots, scene, single, sizeOf } from '../js/figures/real-charts-scene.mjs';

const MODES = ['sturm', 'cusp', 'bound', 'ovals'];
function* states(mode) {
  const [p, q] = SLIDERS[mode], grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + step * i).toFixed(2) + 0);
  for (const u of grid(p)) for (const v of grid(q)) yield { ...opening(mode), [p.key]: u, [q.key]: v };
}

test('the chain is made of remainders, and its sign changes count the roots', () => {
  for (const x of [-2.3, -0.4, 0.5, 1.9]) {
    assert.ok(Math.abs(CHAIN[0](x) - (x / 3) * CHAIN[1](x) + CHAIN[2](x)) < 1e-12);
    assert.ok(Math.abs(CHAIN[1](x) - (1.5 * x + 0.75) * CHAIN[2](x) + CHAIN[3](x)) < 1e-12);
  }
  const zeros = [1, 2, 4].map((k) => 2 * Math.cos((2 * Math.PI * k) / 9)); // the roots of x³ − 3x + 1
  for (const z of zeros) assert.ok(Math.abs(CHAIN[0](z)) < 1e-12);
  for (const s of states('sturm')) if (s.a < s.b) assert.equal(changes(s.a) - changes(s.b), zeros.filter((z) => z > s.a && z <= s.b).length);
});

test('the sign of 4p³ + 27q² counts the roots of the cubic', () => {
  for (const s of states('cusp')) {
    const l = roots(s), D = cusp(s); assert.equal(l.length, D < 0 ? 3 : D > 0 ? 1 : s.p === 0 ? 1 : 2);
    for (const x of l) assert.ok(Math.abs(x ** 3 + s.p * x + s.q) < 1e-9);
    l.forEach((x, i) => assert.ok(!i || x - l[i - 1] > 1e-6));
  }
});

test('the certificate is an identity, and its best bound is the smallest value', () => {
  for (const s of states('bound')) for (const x of [-1.7, -0.3, 0.8]) {
    const k = 2 * s.t - 2; assert.ok(Math.abs((x * x - s.t) ** 2 + k * (x + 1 / k) ** 2 + rest(s) - (quartic(x) - s.m)) < 1e-9);
  }
  const top = Math.max(...Array.from({ length: 20000 }, (_, i) => best(1.05 + i / 20000)));
  assert.ok(Math.abs(top - LOW) < 1e-6 && Math.abs(LOW - 0.793) < 1e-3);
  for (let x = -3; x <= 3; x += 0.01) assert.ok(quartic(x) >= LOW - 1e-9);
});

test('the ovals: four below the level 0, two nested ones up to 16, one above, never more than four', () => {
  for (const s of states('ovals')) {
    const o = ovals(s); if (o.crossed) continue; assert.ok(o.ovals <= 4);
    if (s.d === 0 && s.e !== 0 && s.e !== -9) assert.deepEqual([o.ovals, o.nested], s.e < -9 ? [0, false] : s.e < 0 ? [4, false] : s.e < 16 ? [2, true] : [1, false], `${s.e}`);
    if (s.e === -9 && s.d === 1) assert.equal(o.ovals, 3); // two of them are tiny
    for (const [p, q] of pieces(s)) assert.ok(Math.abs(level((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, s)) < 0.5);
    // Single points are drawn: they lie on the curve, and the level next to them has one sign.
    const lone = single(s); assert.equal(scene('ovals', s, 640, 360).strokes.some((x) => x.id === 'points' && x.d.split('M').length - 1 === lone.length), lone.length > 0);
    for (const [x, y] of lone) { assert.ok(Math.abs(level(x, y, s)) < 1e-9); assert.equal(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((k) => Math.sign(level(x + 0.05 * Math.cos((k * Math.PI) / 4), y + 0.05 * Math.sin((k * Math.PI) / 4), s)))).size, 1); }
    if (s.d === 0) assert.equal(lone.length, s.e === -9 ? 4 : s.e === 16 ? 1 : 0);
  }
});

test('a dragged point lands on the steps of the sliders, and pointAt undoes px', () => {
  assert.equal(moved('sturm', opening('sturm'), 'b', [1.3, 9]).b, 1.25);
  assert.deepEqual([moved('bound', opening('bound'), 'tm', [1.43, 0.66]).t, moved('bound', opening('bound'), 'tm', [1.43, 0.66]).m], [1.45, 0.7]);
  assert.equal(nudged('cusp', opening('cusp'), 'pq', -1, 0).p, -1.25); assert.equal(nudged('bound', opening('bound'), 'tm', 0, 1).m, -0.4);
  for (const mode of ['sturm', 'cusp', 'bound']) { const sc = scene(mode, opening(mode), 640, 360), p = sc.charts[mode === 'sturm' ? 0 : 1].px(1.1, 0.8), z = pointAt(mode, sc, p); assert.ok(Math.hypot(z[0] - 1.1, z[1] - 0.8) < 1e-9); assert.notEqual(describe(mode, opening(mode)), ''); }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN|Infinity/.test(v)); }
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
