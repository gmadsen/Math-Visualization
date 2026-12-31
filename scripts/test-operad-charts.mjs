#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on operads (js/figures/operad-charts-scene.mjs), without a browser: the pentagon of
// ABOUTME: trees, the discs and the series of operads against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { CORNERS, GAP, GOALS, OPERADS, SLIDERS, bracketed, corner, describe, into, lengths, mirrored, moved, nudged, opening, readoutTeX, scene, set, sideOf, sizeOf, slide, tree } from '../js/figures/operad-charts-scene.mjs';

const MODES = ['graft', 'pentagon', 'swap', 'mirror'];
const grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + step * i);
/** All states of the sliders; for the points a net, reached the way a reader reaches it. */
function* states(mode) {
  const s = opening(mode);
  if (mode === 'pentagon') { for (let x = -1; x <= 1.001; x += 0.1) for (let y = -1; y <= 1.001; y += 0.1) yield moved(mode, s, 'at', [x, y]); return; }
  if (mode === 'swap') { for (const r of [0.35, 0.5, 0.65]) for (const way of [1, -1]) { let t = slide(s, [r, 0]); yield t; for (let k = 1; k <= 24; k++) { const a = (way * k * Math.PI) / 12; t = slide(t, [+(r * Math.cos(a)).toFixed(6) + 0, +(r * Math.sin(a)).toFixed(6) + 0]); yield t; } } return; }
  let all = [s]; for (const l of SLIDERS[mode]) all = all.flatMap((t) => grid(l).map((v) => set(mode, t, l.key, v))); yield* all;
}
const close = (u, v, e = 1e-6) => assert.ok(Math.abs(u - v) < e, `${u} ${v}`);

test('the pentagon: corners carry two brackets, sides one of length 1, neighbours differ by one bracket', () => {
  CORNERS.forEach((c, k) => {
    const l = lengths(corner(k)); assert.deepEqual(Object.keys(l).sort(), [...c.pair].sort()); assert.ok(Object.values(l).every((v) => v === 1));
    const a = corner(k), b = corner((k + 1) % 5), mid = lengths([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); assert.deepEqual(mid, { [sideOf(k)]: 1 });
  });
  assert.equal(new Set(CORNERS.map((_, k) => sideOf(k))).size, 5); assert.deepEqual(lengths([0, 0]), {});
  CORNERS.forEach((c, k) => assert.equal(bracketed(lengths(corner(k))), c.name));
  for (const s of states('pentagon')) for (const v of Object.values(lengths([s.x, s.y]))) assert.ok(v > 0 && v <= 1);
  close(Math.hypot(...into([0, 5])), 1);
});

test('the trees: every vertex has at least two branches', () => {
  for (const s of states('pentagon')) { const t = tree(lengths([s.x, s.y])); for (const k of Object.keys(t.at)) assert.ok(t.leaf.filter((p) => p === k).length + Object.values(t.up).filter((p) => p === k).length >= 2, k); }
});

test('the discs stay apart and inside, and count their turns', () => {
  for (const s of states('swap')) { const r = Math.hypot(s.u, s.v); assert.ok(2 * r >= 2 * GAP - 1e-5 && r + GAP <= 1 + 1e-5); }
  const s = opening('swap'), across = slide(s, [-0.5, 0]); assert.ok(across.u > 0 && across.flat); // the way through the middle is blocked
  let t = s; for (const z of [[0, 0.5], [-0.5, 0], [0, -0.5], [0.5, 0]]) t = slide(t, z); close(t.turn, 360, 1e-6); for (const z of [[0, -0.5], [-0.5, 0], [0, 0.5], [0.5, 0]]) t = slide(t, z); close(t.turn, 0, 1e-6);
});

test('the numbers of operations are the coefficients of the series, and partners are inverse to each other', () => {
  const N = 7, fact = (n) => (n < 2 ? 1 : n * fact(n - 1)), coef = (o) => Array.from({ length: N + 1 }, (_, n) => (n ? o.dims(n) / fact(n) : 0));
  const mul = (a, b) => { const c = Array(N + 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { if (i + j <= N) c[i + j] += x * y; })); return c; };
  const at = (a, b) => { let p = [1, ...Array(N).fill(0)], out = Array(N + 1).fill(0); for (let n = 1; n <= N; n++) { p = mul(p, b); out = out.map((x, i) => x + a[n] * p[i]); } return out; };
  for (const o of OPERADS) { let v = 0; coef(o).forEach((c, n) => { v += c * 0.05 ** n; }); close(v, o.f(0.05), 1e-7); }
  OPERADS.forEach((o, i) => OPERADS.forEach((d, j) => {
    const g = coef(d).map((c, n) => -c * (-1) ** n), r = at(g, coef(o)), inverse = r.every((c, n) => Math.abs(c - (n === 1 ? 1 : 0)) < 1e-9);
    assert.equal(inverse, mirrored({ ...opening('mirror'), p: i + 1, q: j + 1 }), `${o.name} ${d.name}`);
  }));
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN|Infinity/.test(v)); }
  });
});

test('points follow the pointer and the keys', () => {
  assert.deepEqual([moved('pentagon', opening('pentagon'), 'at', [0.04, 0.03])].map((s) => [s.x, s.y])[0], [0, 0]);
  assert.equal(nudged('swap', opening('swap'), 'two', 0, 1).v, 0.05); assert.equal(set('graft', { ...opening('graft'), m: 4, i: 4 }, 'm', 3).i, 3);
  for (const mode of ['pentagon', 'swap']) assert.notEqual(describe(mode, opening(mode)), describe(mode, nudged(mode, opening(mode), '', 1, 0)));
  for (const s of [opening('pentagon'), moved('pentagon', opening('pentagon'), 'at', [0, 0])]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.notEqual(describe('pentagon', s), describe('pentagon', nudged('pentagon', s, 'at', a, b)));
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256], [320, 614]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, i) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(i + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  }
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
