#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on noncommutative geometry (js/figures/torus-charts-scene.mjs), without a browser:
// ABOUTME: orbits, the bands of the butterfly, slopes and frequencies against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, ROTATIONS, ROWS, SLIDERS, bands, density, describe, gaps, heights, moved, nearest, notes, nudged, opening, orbitSize, readoutTeX, scene, set, sizeOf, steepest } from '../js/figures/torus-charts-scene.mjs';

const MODES = ['orbit', 'butterfly', 'slope', 'hear'];
const grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + step * i);
/** The states of a mode: all slider values; for the butterfly a net of energies, for the function values in whole steps. */
function* states(mode) {
  const s = opening(mode);
  if (mode === 'butterfly') { for (let k = 0; k < ROWS.length; k++) for (let e = -40; e <= 40; e++) yield { ...s, k, e: e / 10 }; return; }
  if (mode === 'slope') { for (let i = 0; i < 7 ** 5; i++) { let v = i; yield { ...s, f: Array.from({ length: 5 }, () => { const d = (v % 7) - 3; v = Math.floor(v / 7); return d; }) }; } return; }
  let all = [s]; for (const l of SLIDERS[mode]) all = all.flatMap((t) => grid(l).map((v) => set(mode, t, l.key, v))); yield* all;
}
const close = (u, v, e = 1e-6) => assert.ok(Math.abs(u - v) < e, `${u} ${v}`);

test('orbits: rational ones close after q steps, the others never', () => {
  ROTATIONS.forEach(({ value, q }, i) => {
    if (q) { close(value * q, Math.round(value * q), 1e-12); const s = { ...opening('orbit'), w: i + 1, n: q }; assert.equal(nearest(s), 0); assert.equal(orbitSize(s), q); assert.ok(nearest({ ...s, n: q - 1 }) > 0.05); }
    else for (let n = 1; n <= 80; n++) assert.ok(nearest({ ...opening('orbit'), w: i + 1, n }) > 0.001);
  });
});

test('the bands: number, symmetry, known values, and the ends as zeros of the shifted polynomial', () => {
  assert.deepEqual(bands(0, 1).map((b) => b.map((v) => +v.toFixed(9))), [[-4, 4]]); bands(1, 2).flat().map(Math.abs).sort((a, b) => a - b).forEach((v, i) => close(v, i < 2 ? 0 : Math.sqrt(8)));
  const third = bands(1, 3); [-1 - Math.sqrt(3), -2, 1 - Math.sqrt(3), Math.sqrt(3) - 1, 2, 1 + Math.sqrt(3)].forEach((v, i) => close(third.flat()[i], v)); // zeros of E³ − 6E ± 4
  for (const { p, q } of ROWS) {
    const B = bands(p, q); assert.equal(B.length, q); assert.equal(gaps(p, q).length, q % 2 ? q - 1 : q - 2, `${p}/${q}`);
    B.forEach(([a, b], i) => { assert.ok(a <= b && a >= -4 - 1e-9 && b <= 4 + 1e-9); close(a, -B[q - 1 - i][1]); if (i) assert.ok(a >= B[i - 1][1] - 1e-9); });
    for (const g of gaps(p, q)) { assert.equal(g.m * q + g.n * p, g.below); assert.ok(Math.abs(g.n) <= q / 2); }
  }
});

test('the frequencies: an odd number, and close to the area for large discs', () => {
  for (const s of states('hear')) { const n = notes(s).length; assert.equal(n % 2, 1); if (s.r >= 5) assert.ok(Math.abs(density(s) / (s.a * s.b) - 1) < 0.25, JSON.stringify(s)); }
  assert.equal(notes({ a: 1, b: 1, r: 1 }).length, 5); assert.equal(notes({ a: 1, b: 1, r: 1.5 }).length, 9);
});

test('a function with slopes at most 1 stays below the distance', () => {
  for (const s of states('slope')) if (steepest(s) <= 1) heights(s).forEach((v, i) => assert.ok(Math.abs(v) <= Math.min(i, 6 - i)));
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(!/undefined|NaN|Infinity/.test(v), v); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('points follow the pointer and the keys', () => {
  const b = moved('butterfly', opening('butterfly'), 'at', [2.03, 0.501]); assert.equal(b.e, 2.05); assert.equal(ROWS[b.k].q, 2);
  assert.deepEqual(moved('slope', opening('slope'), 'f3', [0, 9]).f[2], 3); assert.equal(nudged('slope', opening('slope'), 'f1', 0, 1).f[0], 1);
  for (const mode of ['butterfly', 'slope']) assert.notEqual(describe(mode, opening(mode)), describe(mode, nudged(mode, opening(mode), mode === 'slope' ? 'f2' : 'at', 0, 1)));
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256]]) { let i = 0; for (const s of states(mode)) {
    if (i++ % { orbit: 1, butterfly: 13, slope: 41, hear: 7 }[mode]) continue; // a sample is enough where there are thousands
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, j) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(j + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  } }
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
