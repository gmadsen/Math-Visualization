#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on electromagnetism (js/figures/field-charts-scene.mjs), without a browser:
// ABOUTME: flux, polarisation, invariants and field lines against direct calculations, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, SLIDERS, WIRES, inside, onRing, opening, readoutTeX, scene, seen, sizeOf, strengths, swing, wireField } from '../js/figures/field-charts-scene.mjs';

const MODES = ['loop', 'polar', 'observer', 'news'];
const near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) < d * (1 + Math.abs(b)), `${a} and ${b}`);
function* states(mode) {
  const [p, q] = SLIDERS[mode], grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + step * i).toFixed(2) + 0);
  for (const u of grid(p)) for (const v of grid(q)) yield { ...opening(mode), [p.key]: u, [q.key]: v };
}

test('the flux out of the loop is the charge inside', () => {
  for (const s of states('loop')) {
    let f = 0; const N = 4000;
    for (let i = 0; i < N; i++) { const p = (2 * Math.PI * i) / N, e = wireField([s.c + s.r * Math.cos(p), s.r * Math.sin(p)]); f += ((e[0] * Math.cos(p) + e[1] * Math.sin(p)) * s.r * 2 * Math.PI) / N; }
    near(f, inside(s)); assert.ok(WIRES.every((w) => Math.abs(Math.abs(w.x - s.c) - s.r) > 0.2));
  }
});

test('the strengths are the extremes of the field in one turn', () => {
  for (const s of states('polar')) {
    const l = Array.from({ length: 7200 }, (_, i) => Math.hypot(...swing(s, (Math.PI * i) / 3600))), [p, q] = strengths(s);
    near(Math.max(...l), p, 1e-3); assert.ok(Math.abs(Math.min(...l) - q) < 1e-3);
  }
});

test('all observers agree on E² − B², and speeds add up as in relativity', () => {
  for (const s of states('observer')) { const [e, b] = seen(s.b, s.v); near(e * e - b * b, 1 - s.b * s.b); const g = 1 / Math.sqrt(1 - s.v ** 2); near(g * (e + s.v * b), 1); near(g * (b + s.v * e), s.b); }
});

test('the lines inside the ring are straight from the present place, squeezed by the factor γ', () => {
  for (const v of [0.1, 0.5, 0.9]) for (const p of [0.3, 1, 2, -2.5]) {
    const q = onRing(p, v), g = 1 / Math.sqrt(1 - v * v); // direction from (v, 0) to the point of the ring of radius 1
    near(Math.sin(q) * Math.cos(p), g * Math.sin(p) * (Math.cos(q) - v));
    assert.ok(Math.sign(Math.sin(q)) === Math.sign(Math.sin(p)));
  }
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

test('no line runs through a name in a key', () => {
  const hits = ([x0, y0], [x1, y1], b) => { for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40, y = y0 + ((y1 - y0) * i) / 40; if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true; } return false; };
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256], [320, 420]]) for (const s of states(mode)) {
    const sc = scene(mode, s, w, h), keys = sc.labels.filter((l) => l.id.startsWith('n-'));
    for (const x of sc.strokes) if (!x.id.startsWith('k-')) { const ps = [...x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]); for (let i = 1; i < ps.length; i++) for (const l of keys) assert.ok(!hits(ps[i - 1], ps[i], l.box), `${mode} ${x.id} through ${l.id} at ${w}`); }
  }
});

test('arrows in the smallest loops leave room in the middle, and a stronger field gives a longer arrow', () => {
  for (const s of states('loop')) {
    const [w, h] = sizeOf(), sc = scene('loop', s, w, h), px = (id) => [...sc.strokes.find((x) => x.id === id).d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
    const loop = px('loop'), mid = [(loop[0][0] + loop[60][0]) / 2, loop[0][1]], R = (loop[0][0] - loop[60][0]) / 2, list = [], n = s.r < 1 ? 8 : 14;
    for (let i = 0; i < n; i++) {
      const [p, q] = px(`e${i}`), a = (2 * Math.PI * (i + 0.5)) / n;
      assert.ok(Math.hypot(q[0] - mid[0], q[1] - mid[1]) > 0.35 * R, `${s.c} ${s.r} ${i}`);
      list.push([Math.hypot(...wireField([s.c + s.r * Math.cos(a), s.r * Math.sin(a)])), Math.hypot(p[0] - q[0], p[1] - q[1])]);
    }
    list.sort((x, y) => x[0] - y[0]); for (let i = 1; i < n; i++) assert.ok(list[i][1] > list[i - 1][1] - 0.3);
  }
});
