#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on singularity theory (js/figures/germ-charts-scene.mjs), without a browser: levels,
// ABOUTME: Milnor numbers, the ball, the caustic and the monodromy against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, SLIDERS, caustic, cubic, describe, height, level, milnor, moved, moves, nudged, opening, rays, readoutTeX, roll, scene, set, simple, sizeOf, valleys, way } from '../js/figures/germ-charts-scene.mjs';

const MODES = ['split', 'newton', 'valley', 'cup', 'turn'];
const grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + step * i).toFixed(2) + 0);
function* states(mode) {
  const [p, q] = SLIDERS[mode];
  for (const u of grid(p)) for (const v of grid(q)) {
    const s = set(mode, set(mode, opening(mode), p.key, u), q.key, v);
    if (mode !== 'newton') yield s; else for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (x + y) yield { ...s, p: x, q: y };
  }
}
const close = (u, v, e = 1e-6) => assert.ok(Math.abs(u - v) < e, `${u} ${v}`);

test('the roots of a cubic, and the levels of the perturbed cusp', () => {
  for (const p of [-3, -1.2, 0, 0.7]) for (const q of [-2, -0.3, 0, 1.1, 2]) { const r = cubic(p, q); for (const x of r) close(x ** 3 + p * x + q, 0, 1e-6); const d = -4 * p ** 3 - 27 * q * q; assert.equal(r.length, d > 1e-9 ? 3 : Math.abs(d) < 1e-9 && p ? 2 : 1); }
  assert.deepEqual([[0, 0], [1, 2], [1, -2], [0.25, 0.25], [1, 0], [1, 3], [-1, 0], [0, 1]].map(([e, t]) => level({ e, t })), ['cusp', 'cross', 'dot', 'cross', 'oval', 'plain', 'plain', 'plain']);
});

test('Milnor numbers and names of known singularities', () => {
  const far = { p: 7, q: 7 };
  for (const [m, n] of [[2, 2], [3, 4], [5, 5], [7, 6]]) assert.equal(milnor({ m, n, ...far }), (m - 1) * (n - 1));
  for (const [m, n, p, q, name] of [[2, 6, 7, 7, 'A_{5}'], [3, 3, 7, 7, 'D_{4}'], [5, 3, 2, 1, 'D_{4}'], [7, 4, 2, 1, 'D_{5}'], [7, 5, 2, 1, 'D_{6}'], [3, 4, 7, 7, 'E_6'], [3, 5, 7, 7, 'E_8'], [3, 7, 1, 3, 'E_7'], [3, 6, 7, 7, ''], [4, 4, 2, 2, ''], [4, 4, 1, 1, 'A_{1}'], [5, 5, 1, 0, '']]) assert.equal(simple({ m, n, p, q }), name, `${m} ${n} ${p} ${q}`);
  assert.equal(milnor({ m: 3, n: 6, ...far }), 10); assert.equal(milnor({ m: 4, n: 4, p: 2, q: 2 }), 9);
});

test('the ball stays in its valley and jumps only on the border', () => {
  const s = opening('valley'), over = roll(s, -2, 0.6); assert.ok(over.x > 0 && over.j === 0 && height(over, over.x) > height(over, valleys(over)[0]));
  const gone = roll(over, -2, 1.2); assert.ok(gone.x < 0 && gone.j === 1); const back = roll(gone, -2, -1.2); assert.equal(back.j, 2);
  const round = roll(roll(roll(roll(s, 1, -0.6), 1, 0.6), -2, 0.6), -2, 0.6); assert.ok(round.x < 0 && round.j === 0); // around the tip: no jump, the other valley
  for (const t of states('valley')) { close(t.x ** 3 + t.a * t.x + t.b, 0, 1e-6); assert.ok(3 * t.x ** 2 + t.a > -1e-6); }
});

test('light in the cup: rays reflect, the way is stationary, three rays only beyond the caustic', () => {
  for (const s of states('cup')) {
    const r = rays(s); assert.ok(r.length >= 1 && r.length <= 3);
    for (const w of r) { close((way(s, w + 1e-4) - way(s, w - 1e-4)) / 2e-4, 0, 1e-4); const d = [s.u - Math.cos(w), s.v - Math.sin(w)], n = Math.hypot(...d); close(d[0] / n, -Math.cos(2 * w)); close(d[1] / n, -Math.sin(2 * w)); }
  }
  close(caustic(0)[0], 0.5); assert.equal(rays({ u: 0.7, v: 0 }).length, 3); assert.equal(rays({ u: 0.45, v: 0 }).length, 1); assert.equal(rays({ u: 0.55, v: 0 }).length, 3);
  for (const w of [-1, -0.4, 0.3, 0.9]) { const [u, v] = caustic(w), f = (x) => way({ u, v }, x), e = 1e-3; close((f(w + e) - 2 * f(w) + f(w - e)) / e ** 2, 0, 1e-3); }
});

test('the points of the fibre are at home after n turns and not before', () => {
  for (let k = 2; k <= 6; k++) for (let i = 1; i <= k; i++) assert.equal(moves({ k, s: i }) === 0, i === k);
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
  assert.deepEqual([moved('newton', opening('newton'), 'pq', [2.2, 0.9])].map((s) => [s.p, s.q])[0], [2, 1]); assert.equal(moved('newton', opening('newton'), 'pq', [0, 0]).p, 4);
  assert.equal(nudged('cup', opening('cup'), 'P', 1, 0).u, 0.05); assert.equal(nudged('valley', opening('valley'), 'ab', 0, 1).a, -1.9);
  for (const mode of ['newton', 'valley', 'cup']) assert.notEqual(describe(mode, opening(mode)), describe(mode, nudged(mode, opening(mode), '', -1, 0)));
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256], [320, 420]]) for (const s of states(mode)) {
    if (mode === 'newton' && (s.p * 3 + s.q) % 5) continue; // a fifth of the additional terms is enough for the picture
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    for (const d of sc.dots) { const p = sc.charts.find((c) => d.p[0] >= c.plot.x - 1 && d.p[0] <= c.plot.x + c.plot.w + 1 && d.p[1] >= c.plot.y - 1 && d.p[1] <= c.plot.y + c.plot.h + 1); assert.ok(p, `${mode} ${d.id} outside: ${JSON.stringify(s)}`); }
    sc.labels.forEach((l, i) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(i + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w}`));
  }
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
