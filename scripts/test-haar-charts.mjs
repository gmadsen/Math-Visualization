#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on locally compact groups (js/figures/haar-charts-scene.mjs), without a browser:
// ABOUTME: invariant measures by integration, Fourier supports, borders of finite sets, goals, readouts, labels in frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { BOX, GOALS, N, SLIDERS, describe, exits, left, measure2, members, moved, nudged, opening, ratio, readoutTeX, right, scene, set, sizeOf, support, three, transform } from '../js/figures/haar-charts-scene.mjs';

const MODES = ['scale', 'affine', 'dual', 'border'];
/** All states of a mode. */
function* states(mode) {
  const s = opening(mode); yield s;
  if (mode === 'scale') for (let p = 0.5; p <= 3.75; p += 0.25) for (let q = p + 0.25; q <= 4; q += 0.25) for (let t = 0.5; t <= 2; t += 0.25) yield { ...s, p, q, t };
  if (mode === 'affine') for (let k = 0.5; k <= 2; k += 0.25) for (let r = -2; r <= 2; r += 0.5) yield { ...s, s: k, r };
  if (mode === 'dual') for (let d = 1; d <= 6; d++) for (let m = 1; m <= 12; m++) yield set('dual', { ...s, d }, 'm', m);
  if (mode === 'border') for (const g of [1, 2]) for (let n = 1; n <= 6; n++) yield { ...s, g, n };
}

test('the three left measures are what integration over the moved boxes gives', () => {
  const [b0, b1] = BOX.b, [a0, a1] = BOX.a; assert.ok(Math.abs(measure2(() => [b0, b1], a0, a1) - 1) < 1e-6);
  for (const s of states('affine')) {
    const v = three(s), edge = (move, a, inv) => [move(s, [b0, inv])[0], move(s, [b1, inv])[0]];
    assert.ok(Math.abs(measure2((a) => edge(left, a, a / s.s), s.s * a0, s.s * a1) - v.gB) < 1e-6); assert.ok(Math.abs(measure2((a) => edge(right, a, a / s.s), s.s * a0, s.s * a1) - v.Bg) < 1e-6);
    // g·h and h·g as maps: h after g, and g after h.
    const h = [0.3, 1.7], f = ([b, a], x) => a * x + b, g = [s.r, s.s]; assert.ok(Math.abs(f(left(s, h), 2) - f(g, f(h, 2))) < 1e-9 && Math.abs(f(right(s, h), 2) - f(h, f(g, 2))) < 1e-9);
  }
});

test('transforms: Parseval, the uncertainty principle, and equality for subgroups', () => {
  for (const s of states('dual')) { const A = members(s), F = transform(s); assert.equal(A.length, s.m); assert.ok(Math.abs(F.reduce((v, x) => v + x * x, 0) - N * A.length) < 1e-8); assert.ok(A.length * support(s) >= N); if (N % A.length === 0 && A.every((x) => x % (N / A.length) === 0)) assert.equal(A.length * support(s), N); }
});

test('borders: squares and balls counted one by one', () => {
  for (const s of states('border')) {
    const next = s.g === 1 ? (w) => { const [x, y] = w.split(',').map(Number); return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => `${x + a},${y + b}`); } : (w) => ['a', 'A', 'b', 'B'].map((c) => (w && w.at(-1) !== c && w.at(-1).toLowerCase() === c.toLowerCase() ? w.slice(0, -1) : w + c));
    let A = new Set(); if (s.g === 1) for (let i = 0; i < 2 * s.n; i++) for (let j = 0; j < 2 * s.n; j++) A.add(`${i},${j}`); else { A = new Set(['']); for (let i = 1; i < s.n; i++) for (const w of [...A]) next(w).forEach((x) => A.add(x)); }
    const e = exits(s); assert.equal(e.size, A.size); assert.equal(e.out, [...A].flatMap(next).filter((w) => !A.has(w)).length); if (s.g === 2) assert.ok(ratio(s) > 2);
  }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('the ends follow the pointer and the keys and keep their order', () => {
  const s = opening('scale'); assert.equal(moved('scale', s, 'p', [9, 0]).p, 1.75); assert.equal(moved('scale', s, 'p', [0, 0]).p, 0.5); assert.equal(moved('scale', s, 'q', [9, 0]).q, 4); assert.equal(nudged('scale', s, 'q', -1, 0).q, 1.75); assert.equal(nudged('scale', s, 'p', 0, 1).p, 1.25); assert.equal(describe('scale', s), 'from 1 to 2');
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); assert.equal(set(mode, opening(mode), key, max)[key], max); }
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, mode === 'dual' ? 420 : 256]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id} ${JSON.stringify(s)}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${JSON.stringify(s)}`); }
    sc.labels.forEach((l, j) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(j + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  }
});
