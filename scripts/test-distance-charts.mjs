#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on metric geometry (js/figures/distance-charts-scene.mjs), without a browser:
// ABOUTME: triangles on a sphere and a hyperboloid, distances on a cone, thin triangles, discs on a circle, goals, the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOUND, GOALS, SLIDERS, arc, chord, corner, corners, covers, gap, hausdorff, median, opening, readoutTeX, scene, set, shown, side, sizeOf, thinness, third } from '../js/figures/distance-charts-scene.mjs';

const MODES = ['triangle', 'cone', 'thin', 'net'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode], n = (x) => Math.round((x.max - x.min) / x.step); yield opening(mode);
  for (let i = 0; i <= n(one); i++) for (let j = 0; j <= n(two); j++) yield set(mode, set(mode, opening(mode), one.key, +(one.min + i * one.step).toFixed(2)), two.key, +(two.min + j * two.step).toFixed(2));
}
const near = (a, b, e = 1e-7) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);

test('triangles: points in space on the sphere and on the hyperboloid give the same distances', () => {
  for (const { k, s } of states('triangle')) {
    if (!k) { near(median(0, s), (Math.sqrt(3) / 2) * s); continue; }
    const w = Math.sqrt(Math.abs(k)), A = corner(k, s), pos = k > 0, S = pos ? Math.sin : Math.sinh, C = pos ? Math.cos : Math.cosh;
    const at = (r, f) => [S(w * r) * Math.cos(f), S(w * r) * Math.sin(f), C(w * r)], dot = (x, y) => (pos ? x[0] * y[0] + x[1] * y[1] + x[2] * y[2] : x[2] * y[2] - x[0] * y[0] - x[1] * y[1]), dist = (x, y) => (pos ? Math.acos(Math.min(1, dot(x, y))) : Math.acosh(Math.max(1, dot(x, y)))) / w;
    const B = at(s, -A / 2), D = at(s, A / 2); near(dist(B, D), s, 1e-6);
    const m = B.map((x, i) => x + D[i]), l = Math.sqrt(Math.abs(dot(m, m))), M = m.map((x) => x / l); near(dist(at(0, 0), M), median(k, s), 1e-6);
    for (const [x, y] of side(k, s)) { const P = at(Math.hypot(x, y), Math.atan2(x, y)); near(dist(B, P) + dist(P, D), s, 1e-5); }
    assert.equal(Math.sign(+(median(k, s) - median(0, s)).toFixed(9)), Math.sign(k));
  }
});

test('cones: the way through a polygon of small steps, and two known cases', () => {
  near(chord(gap({ a: 360, b: 90 })), Math.SQRT2); near(chord(gap({ a: 180, b: 90 })), Math.SQRT2); assert.equal(chord(gap({ a: 540, b: 270 })), 2);
  for (const s of states('cone')) { const d = chord(gap(s)); assert.ok(d <= 2 + 1e-12 && gap(s) <= s.a / 2 && gap(s) >= 0); if (gap(s) < 180) near(d * d, third(0, 1, 1, (gap(s) * Math.PI) / 180) ** 2, 1e-9); }
});

test('thin triangles: distances measured in the disc, and the bound', () => {
  const dist = (z, w) => Math.acosh(1 + (2 * ((z[0] - w[0]) ** 2 + (z[1] - w[1]) ** 2)) / ((1 - z[0] ** 2 - z[1] ** 2) * (1 - w[0] ** 2 - w[1] ** 2)));
  for (const l of [0.5, 2, 5, 8]) {
    const [p, q, r] = corners(l); near(dist(p, q), l, 1e-6); const base = arc(q, r); for (let i = 1; i < base.length; i++) near(dist(base[i - 1], base[i]), l / 48, 1e-4);
    const others = [...arc(p, q), ...arc(r, p)], worst = base.map((z) => Math.min(...others.map((w) => dist(z, w)))); const top = Math.max(...worst); assert.ok(Math.abs(top - worst[24]) < 1e-6 && top >= thinness(l) - 1e-6 && top < thinness(l) + l / 60, `${l} ${top} ${thinness(l)}`);
  }
  assert.ok(thinness(40) < BOUND + 1e-9 && thinness(40) > BOUND - 1e-6);
});

test('circle: the largest distance, found by looking at many points', () => {
  for (const n of [1, 2, 5, 8, 32]) { let far = 0; for (let i = 0; i < 7680; i++) { const f = (i * Math.PI) / 3840; far = Math.max(far, Math.min(...Array.from({ length: n }, (_, j) => Math.hypot(Math.cos(f) - Math.cos((2 * Math.PI * j) / n), Math.sin(f) - Math.sin((2 * Math.PI * j) / n))))); } near(far, hausdorff(n), 1e-5); }
  assert.ok(covers({ ...opening('net'), n: 32, e: 0.1 }) && !covers({ ...opening('net'), n: 31, e: 0.1 })); assert.equal(shown('a', 270), '270°'); assert.equal(shown('k', -1), '-1.00');
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true|false/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, mode === 'net' ? 330 : 520]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
