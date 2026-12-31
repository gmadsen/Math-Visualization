#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on complex dynamics (js/figures/julia-charts-scene.mjs), without a browser: orbits,
// ABOUTME: cycles and basins against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, ROOTS, SLIDERS, critical, descent, describe, escape, fate, moved, near, newton, nudged, opening, pointAt, orbit, readoutTeX, scene, sizeOf } from '../js/figures/julia-charts-scene.mjs';

const MODES = ['spiral', 'pair', 'newton'];
function* states(mode) {
  const [p, q] = SLIDERS[mode], grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + step * i).toFixed(2) + 0);
  for (const u of grid(p)) for (const v of grid(q)) yield { ...opening(mode), [p.key]: u, [q.key]: v };
}

test('0 attracts exactly for |λ| < 1, and the orbit follows λz + z²', () => {
  for (const s of states('spiral')) {
    if (s.r < 1) assert.equal(fate(s), 'zero'); else assert.notEqual(fate(s), 'zero');
    const a = (s.d * Math.PI) / 180, o = orbit(s, 3), [x, y] = o[1], l = [s.r * Math.cos(a), s.r * Math.sin(a)];
    assert.ok(Math.abs(o[2][0] - (l[0] * x - l[1] * y + x * x - y * y)) < 1e-12 && Math.abs(o[2][1] - (l[0] * y + l[1] * x + 2 * x * y)) < 1e-12);
  }
});

test('the heart has a fixed point, the disc |c + 1| < 1/4 a cycle of 2, and |c| > 2 is outside', () => {
  for (const s of states('pair')) {
    const { out, cycle } = critical(s.p, s.q), n = Math.hypot(1 - 4 * s.p, 4 * s.q), re = Math.sqrt((n + 1 - 4 * s.p) / 2), im = Math.sqrt(Math.max(0, (n - 1 + 4 * s.p) / 2));
    const small = Math.hypot(1 - re, im); // the size of 1 − √(1 − 4c), the smaller multiplier
    if (small < 0.98) assert.equal(cycle, 1, `${s.p} ${s.q}`);
    if (Math.hypot(s.p + 1, s.q) < 0.245) assert.equal(cycle, 2);
    // At c = −2 and c = i the orbit of 0 lands on a cycle that repels.
    if ((s.p === -2 && s.q === 0) || (s.p === 0 && s.q === 1)) { assert.equal(cycle, s.q ? 2 : 1); continue; }
    if (small > 1.02 && Math.hypot(s.p + 1, s.q) > 0.255) assert.ok(cycle !== 1 && cycle !== 2);
    if (Math.hypot(s.p, s.q) > 2) assert.notEqual(out, null);
    if (out === null) assert.equal(escape(0, 0, s.p, s.q, 200), 200);
  }
});

test('thin sets are drawn: the interval for c = -2, the set for c = i, and the needle of M', () => {
  const runs = (s, id, chart) => {
    const sc = scene('pair', { ...opening('pair'), ...s }, 640, 360), c = sc.charts[chart], [ox, oy] = c.px(0, 0);
    return [...sc.strokes.find((x) => x.id === id).d.matchAll(/M([\d.]+),([\d.]+)L([\d.]+),/g)].map(([, l, y, r]) => [(l - ox) / c.kx, (r - ox) / c.kx, (oy - y) / c.ky]);
  };
  const line = runs({ p: -2, q: 0 }, 'K', 1);
  assert.ok(Math.min(...line.map((r) => r[0])) < -1.95 && Math.max(...line.map((r) => r[1])) > 1.95 && line.every((r) => Math.abs(r[2]) < 0.05));
  assert.ok(runs({ p: 0, q: 1 }, 'K', 1).length > 60);
  assert.ok(Math.min(...runs({}, 'M', 0).map((r) => r[0])) < -1.97);
  assert.ok(near(0, 0.01, -2, 0, 60, 0.03) && !near(0, 0.1, -2, 0, 60, 0.03) && !near(0, 0, 0.6, 0.6, 200, 0.02, true));
});

test('the path of Newton steps comes back into the frame', () => {
  const at = (id) => scene('newton', { ...opening('newton'), x: 0.25, y: 0.25 }, 640, 360).strokes.find((s) => s.id === id).d;
  assert.ok(at('path').split('L').length > 4 && at('dots').split('M').length > 4);
  assert.match(readoutTeX('newton', { ...opening('newton'), x: -0.5, y: 0 }), /\$1\$ step to/);
});

test('a dragged point lands on the steps of the sliders, and pointAt undoes px', () => {
  assert.deepEqual([moved('pair', opening('pair'), 'c', [0.13, 0.77]).p, moved('pair', opening('pair'), 'c', [0.13, 0.77]).q], [0.15, 0.75]);
  assert.equal(describe('pair', opening('pair')), 'c = -0.50+0.50i');
  assert.equal(nudged('newton', opening('newton'), 'start', -1, 0).x, 1.25);
  for (const mode of ['pair', 'newton']) { const sc = scene(mode, opening(mode), 640, 360), p = sc.charts[0].px(0.4, 0.8), z = pointAt(mode, sc, p); assert.ok(Math.hypot(z[0] - 0.4, z[1] - 0.8) < 1e-9); }
});

test('Newton steps solve the tangent equation, and turning by a third turn permutes the basins', () => {
  for (const s of states('newton')) {
    const z = [s.x, s.y], n = newton(z), { root } = descent(z);
    if (!n) { assert.equal(root, -1); continue; }
    const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sq = mul(z, z), cube = mul(sq, z), step = mul([3 * sq[0], 3 * sq[1]], [z[0] - n[0], z[1] - n[1]]);
    assert.ok(Math.hypot(step[0] - cube[0] + 1, step[1] - cube[1]) < 1e-9);
    assert.ok(root >= 0); assert.equal(descent([s.x, -s.y]).root, [0, 2, 1][root]);
  }
  for (const z of [[1.3, 0.4], [-0.9, 0.3], [0.2, 1.4]]) { const a = ROOTS[1], w = [z[0] * a[0] - z[1] * a[1], z[0] * a[1] + z[1] * a[0]]; assert.equal(descent(w).root, (descent(z).root + 1) % 3); }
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
