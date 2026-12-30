#!/usr/bin/env node
// ABOUTME: Unit tests for the approximation theory page's charts (js/figures/approx-curves-scene.mjs), without a browser: the
// ABOUTME: polynomials against direct sums, the best nodes and the best line by search, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, MARKS, SLIDERS, bernstein, corner, cubic, gap, height, interpolant, moved, nodesOf, nudged, opening, pointAt, readoutTeX, runge, scene, sizeOf, worst } from '../js/figures/approx-curves-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = ['coins', 'interpolate', 'nodes', 'line'];
/** Whether a path of straight pieces enters a box. */
const asked = new Map();
const crosses = (d, b) => {
  const key = `${d}|${b.x}|${b.y}`;
  if (!asked.has(key)) asked.set(key, enters(d, b));
  return asked.get(key);
};
const enters = (d, b) => {
  const ps = [...d.matchAll(/([-\d.]+),([-\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  return ps.some(([x, y], i) => { const [u, v] = ps[Math.max(0, i - 1)]; if (Math.max(x, u) <= b.x || Math.min(x, u) >= b.x + b.w || Math.max(y, v) <= b.y || Math.min(y, v) >= b.y + b.h) return false; const n = Math.ceil(Math.hypot(x - u, y - v) / 2) + 1; for (let k = 0; k <= n; k++) { const p = u + ((x - u) * k) / n, q = v + ((y - v) * k) / n; if (p > b.x && p < b.x + b.w && q > b.y && q < b.y + b.h) return true; } return false; });
};
const cents = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => (a + i * step) / 100 + 0);
function* states(mode, coarse = false) {
  const o = opening(mode);
  if (mode === 'coins') for (let n = 1; n <= 100; n++) for (const x of cents(0, 100, coarse ? 10 : 1)) yield { ...o, n, x };
  if (mode === 'interpolate') for (let n = 2; n <= 21; n++) for (let t = 0; t <= 20; t += coarse ? 4 : 1) for (const x of coarse ? cents(-100, 100, 20) : [0.9]) yield { ...o, n, t: t / 20, x };
  if (mode === 'nodes') for (const a of cents(-100, 100, coarse ? 20 : 1)) for (const c of cents(-100, 100, coarse ? 20 : 1)) for (const b of coarse ? [-0.4, 0, 0.35] : [0]) yield { ...o, z: [a, b, c] };
  if (mode === 'line') for (let i = -8; i <= 16; i++) for (let j = 32; j <= 56; j++) yield { ...o, a: i / 40, b: j / 40 };
}

test('coins: the polynomial is the mean of f(S/n), lies above f, and is farthest from it in the middle', () => {
  const choose = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return c; };
  for (const n of [1, 2, 9, 30]) for (const x of [0, 0.13, 0.5, 1]) { let p = 0; for (let k = 0; k <= n; k++) p += corner(k / n) * choose(n, k) * x ** k * (1 - x) ** (n - k); near(bernstein(n, x), p, 1e-10); }
  for (let n = 1; n <= 100; n++) for (const x of cents(0, 100)) { const e = bernstein(n, x) - corner(x); assert.ok(e > -1e-12 && e <= bernstein(n, 0.5) + 1e-12, `${n} ${x}`); }
  near(bernstein(100, 0.5) * 10, 0.796, 1e-3);
});

test('interpolate: the polynomial has the right degree and values, and equal distances fail near the ends', () => {
  for (const n of [3, 8, 13]) for (const t of [0, 0.4, 1]) {
    const at = nodesOf(n, t), p = interpolant(at, (x) => x ** (n - 1) - 2 * x + 1);
    for (const x of [-0.97, 0.05, 0.6]) near(p(x), x ** (n - 1) - 2 * x + 1, 1e-9);
    assert.ok(at.every((v, i) => Math.abs(v) <= 1 && (!i || v > at[i - 1])));
    near(interpolant(at, runge)(at[1]), runge(at[1]));
  }
  near(worst(8, 0), 0.2474, 1e-4); assert.ok(worst(21, 0) > 59 && worst(21, 1) < 0.016);
  for (let n = 2; n <= 40; n++) assert.ok(worst(n, 0) > 0.247);
});

test('nodes: the height is the maximum over the interval, and never below 1/4', () => {
  let best = 1;
  for (const s of states('nodes', true)) { let m = 0; for (let i = -500; i <= 500; i++) m = Math.max(m, Math.abs(cubic(s.z, i / 500))); near(height(s.z), m, 2e-5); }
  for (const a of cents(-100, -70)) for (const b of cents(-10, 10)) for (const c of cents(70, 100)) best = Math.min(best, height([a, b, c]));
  assert.ok(best >= 0.25 && best < 0.256); near(height([-Math.sqrt(3) / 2, 0, Math.sqrt(3) / 2]), 0.25);
});

test('line: the gap is the maximum over the interval, and never below 1/8', () => {
  for (const s of states('line')) { let m = 0; for (let i = 0; i <= 1000; i++) { const x = (i / 1000) ** 2; m = Math.max(m, Math.abs(Math.sqrt(x) - s.a - (s.b - s.a) * x)); } near(gap(s.a, s.b), m, 1e-6); assert.ok(gap(s.a, s.b) >= 0.125); }
  near(gap(0.125, 1.125), 0.125);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    for (const s of states(mode, true)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN/.test(v)); }
    if (mode === 'coins' && i < 2) assert.ok(met.every((s) => s.n === [64, 42][i]));
    if (mode === 'interpolate' && i === 0) assert.ok(met.every((s) => s.n === 8 && s.t === 0));
    if (mode === 'line' && i < 2) assert.deepEqual(met.map((s) => [s.a, s.b]), [[[0, 1.2]], [[0.125, 1.125]]][i]);
  });
  assert.equal(GOALS.nodes[1].check({ ...opening('nodes'), z: [-1, 0, 1] }), true);
  assert.notEqual(GOALS.nodes[1].check({ ...opening('nodes'), z: [-1, 0.1, 1] }), true);
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256]]) {
    let bad = 0, all = 0;
    for (const s of states(mode, true)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity|-0\.00\$/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      for (const m of MARKS[mode]) if (!m.bare) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      for (const l of sc.labels) if (MARKS[mode].find((m) => m.id === l.id)?.bare) for (const x of sc.strokes) assert.ok(!crosses(x.d, l.box), `${mode}: ${x.id} runs through ${l.id}, ${JSON.stringify(s)}`);
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.equal(nudged('coins', opening('coins'), 'x', 1, 0).x, 0.51); assert.deepEqual(nudged('nodes', opening('nodes'), 'z2', -10, 0).z, [-0.6, 0, 0.5]); assert.equal(nudged('line', opening('line'), 'b', 1, 0).b, 1.025);
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
