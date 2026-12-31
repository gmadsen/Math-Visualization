#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on linear algebraic groups (js/figures/borel-charts-scene.mjs), without a browser:
// ABOUTME: kept lines, orbits, flags and roots against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, SLIDERS, SQUARES, branches, describe, det, fixed, flags, moved, nudged, opening, orbit, pair, readoutTeX, scene, set, sizeOf, system, whole } from '../js/figures/borel-charts-scene.mjs';

const MODES = ['matrix', 'orbit', 'flags', 'roots'];
/** All states of a mode. */
function* states(mode) {
  const s = opening(mode); yield s;
  if (mode === 'matrix') { for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) for (let b = -3; b <= 3; b++) for (let d = -3; d <= 3; d++) if ((a || c) && (b || d)) yield { ...s, u: [a, c], v: [b, d] }; }
  if (mode === 'orbit') { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) yield { ...s, a, b, z: [x / 2, y / 2] }; }
  if (mode === 'flags') { for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) for (let k = -5; k <= 5; k++) for (let l = -4; l <= 4; l++) if (i !== k || j !== l) yield { ...s, q: [i, j], r: [k, l] }; }
  if (mode === 'roots') { for (let g = 0; g < 360; g += 15) for (let l = 0; l < SQUARES.length; l++) yield { ...s, g, l }; }
}

test('kept lines: each one is an eigenvector, and their number follows the discriminant', () => {
  for (const s of states('matrix')) {
    const f = fixed(s), [a, c] = s.u, [b, d] = s.v; if (f === 'all') { assert.ok(!b && !c && a === d); continue; }
    assert.equal(f.length, 1 + Math.sign((a + d) ** 2 - 4 * det(s.u, s.v)));
    for (const [x, y] of f) assert.ok(Math.abs(det([a * x + b * y, c * x + d * y], [x, y])) < 1e-9 && Math.abs(Math.hypot(x, y) - 1) < 1e-9);
  }
});

test('orbits: they stay on their curve, and at most one point is missing', () => {
  for (const s of states('orbit')) {
    const { a, b, z } = s, o = orbit(s);
    if (o.add) { const near = [-1, 1].map((e) => { const t = Math.exp(e * 40); return Math.hypot(z[0] * t ** a - o.add[0], z[1] * t ** b - o.add[1]); }); assert.ok(Math.min(...near) < 1e-9 && !(o.add[0] === z[0] && o.add[1] === z[1])); }
    if (!o.point && a * z[0] && b * z[1]) for (const p of branches(s, 3).flat().filter((_, i) => i % 40 === 0)) { const l = b * Math.log(Math.abs(p[0] / z[0])) - a * Math.log(Math.abs(p[1] / z[1])); assert.ok(Math.abs(l) < 1e-6); }
  }
  // The page takes closures with polynomials: a polynomial that is 0 on the drawn points must not be 0 at real points that are left out.
  for (const [a, b] of [[2, 2], [1, 1], [-2, -2]]) { const two = branches({ ...opening('orbit'), z: [1, 1], a, b }, 3); assert.ok(two[0].some((p) => p[0] > 1) && two[1].some((p) => p[0] < -1)); }
  { const two = branches({ ...opening('orbit'), z: [1, 1], a: 2, b: -2 }, 3); assert.ok(two[1].some((p) => p[0] < 0 && p[1] < 0)); }
  for (const s of states('orbit')) for (const p of branches(s, 3).flat().filter((_, i) => i % 97 === 0)) { const { a, b, z } = s; // each drawn point is t·z for a complex t
    const u = z[0] ? p[0] / z[0] : 1, v = z[1] ? p[1] / z[1] : 1, w = z[0] ? a : 0, x = z[1] ? b : 0; if (!w && !x) continue;
    const e = w || x, c = w ? u : v, size = Math.abs(c) ** (1 / e), turn = (c < 0 ? Math.PI : 0) / e; assert.ok(Array.from({ length: Math.abs(e) }, (_, j) => turn + (2 * Math.PI * j) / e).some((f) => Math.hypot(size ** w * Math.cos(w * f) - u, size ** w * Math.sin(w * f)) < 1e-6 * (1 + Math.abs(u)) && Math.hypot(size ** x * Math.cos(x * f) - v, size ** x * Math.sin(x * f)) < 1e-6 * (1 + Math.abs(v))), JSON.stringify([s, p])); }
  assert.deepEqual(orbit({ z: [2, 3], a: 1, b: -1 }), { point: false, add: null }); assert.equal(orbit({ z: [0, 0], a: 1, b: 1 }).point, true);
});

test('flags: exactly six types, with the dimensions 0, 1, 1, 2, 2, 3', () => {
  const types = new Map(); for (const s of states('flags')) { const f = flags(s); types.set(JSON.stringify([f.at, f.line, f.on, f.through]), f.dim); }
  assert.deepEqual([...types.values()].sort(), [0, 1, 1, 2, 2, 3]);
});

test('roots: integers only at the known angles, and 4, 6, 8 or 12 vectors', () => {
  const size = { 0: 4, 1: 6, 2: 8, 3: 12 };
  for (const s of states('roots')) { if (!whole(s)) continue; const [m, n] = pair(s), k = m * n; assert.ok(Math.abs(k - 4 * Math.cos((s.g * Math.PI) / 180) ** 2) < 1e-9); if (s.g % 180) { assert.ok(k < 4); assert.equal(system(s).length, size[k]); } }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(!/undefined|NaN|Infinity|true/.test(v), v); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('points follow the pointer and the keys and stay in their places', () => {
  assert.deepEqual(moved('matrix', opening('matrix'), 'u', [2.2, 9]).u, [2, 3]); assert.deepEqual(moved('matrix', opening('matrix'), 'u', [0.1, 0.2]).u, [2, 1]);
  assert.deepEqual(nudged('matrix', { ...opening('matrix'), u: [1, 0] }, 'u', -1, 0).u, [-1, 0]); assert.deepEqual(moved('flags', opening('flags'), 'q', [3, 1]).q, [-2, 3]);
  const t = moved('roots', opening('roots'), 'b', [-0.52, 0.85]); assert.deepEqual([t.g, t.l], [120, 0]);
  for (const [mode, id] of [['matrix', 'v'], ['orbit', 'z'], ['flags', 'r'], ['roots', 'b']]) { let s = opening(mode); for (let k = 0; k < 5; k++) s = nudged(mode, s, id, -1, 0); assert.notDeepEqual(s, opening(mode)); assert.ok(describe(mode, s)); }
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256]]) { let i = 0; for (const s of states(mode)) {
    if (i++ % { matrix: 7, orbit: 5, flags: 31, roots: 1 }[mode]) continue; // a sample is enough where there are thousands
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id} ${JSON.stringify(s)}`); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, j) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(j + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  } }
  for (const { key, min, max } of SLIDERS.orbit) { const v = opening('orbit')[key]; assert.ok(v >= min && v <= max); assert.equal(set('orbit', opening('orbit'), key, max)[key], max); }
});
