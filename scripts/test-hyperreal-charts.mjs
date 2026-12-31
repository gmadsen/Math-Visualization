#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on nonstandard analysis (js/figures/hyperreal-charts-scene.mjs), without a browser:
// ABOUTME: sizes of products, periodic sequences, tangents under the microscope, walks, goals and the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, SLIDERS, bend, corner, curveAt, kind, length, opening, path, readoutTeX, scene, set, sizeOf, slope, typical, wave } from '../js/figures/hyperreal-charts-scene.mjs';

const MODES = ['sizes', 'vote', 'zoom', 'walk'];
function* states(mode) {
  let all = [opening(mode)];
  for (const { key, min, max, step } of SLIDERS[mode]) all = all.flatMap((s) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => set(mode, s, key, +(min + i * step).toFixed(2) + 0)));
  yield opening(mode); yield* all;
}
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);

test('sizes: the kind of a power agrees with its terms far out', () => {
  for (const s of states('sizes')) for (const [c, p] of [[1, s.p], [s.c, s.q], [s.c, s.p + s.q]]) { const v = c * 1e12 ** p; assert.equal(kind(p), v < 1e-4 ? 'infinitesimal' : v > 1e4 ? 'unlimited' : 'finite'); }
});

test('vote: the sequence is the cosine, and one remainder decides one value', () => {
  for (let k = 1; k <= 3; k++) for (let n = 0; n < 40; n++) { near(wave(k, n), Math.cos((Math.PI * k * n) / 3), 1e-9); assert.equal(wave(k, n), wave(k, n % 6)); }
});

test('zoom: slopes by a small quotient, and the bend halves with each step', () => {
  for (const s of states('zoom')) { if (corner(s.a)) { assert.ok(Math.abs(curveAt(s.a + 1e-7) / 1e-7 - 2) < 1e-5 && Math.abs(curveAt(s.a - 1e-7) / 1e-7 - 2) < 1e-5); continue; } near((curveAt(s.a + 1e-7) - curveAt(s.a - 1e-7)) / 2e-7, slope(s.a), 1e-5); if (2 ** -s.z < Math.abs(Math.abs(s.a) - 1)) near(bend(s), 2 ** -s.z, 1e-9); }
});

test('walk: the typical end is the root of the mean square over all walks', () => {
  for (const e of [0.25, 0.5, 0.8, 1]) for (const j of [1, 2]) { const N = 4 ** j, d = N ** -e; let sum = 0; for (let m = 0; m < 2 ** N; m++) { let y = 0; for (let i = 0; i < N; i++) y += (m >> i) & 1 ? d : -d; sum += y * y; } near(Math.sqrt(sum / 2 ** N), typical(e, j)); }
  for (const s of states('walk')) { const p = path(s); assert.equal(p.length, 4 ** s.j + 1); let l = 0; for (let i = 1; i < p.length; i++) l += Math.abs(p[i][1] - p[i - 1][1]); near(l, length(s.e, s.j), 1e-6); }
  const end = path({ ...opening('walk'), e: 0.5, j: 6 }).at(-1); assert.ok(Math.abs(end[1]) < 2.5 && Math.abs(end[1]) > 0.2, String(end[1]));
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true|false/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 520]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
