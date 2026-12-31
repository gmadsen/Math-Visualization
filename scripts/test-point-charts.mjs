#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on discrete geometry (js/figures/point-charts-scene.mjs), without a browser:
// ABOUTME: lines, hulls, unit distances and the seven colours against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, PLACES, SLIDERS, cellAt, colour, describe, ends, hull, inLine, linesOf, middle, moved, nudged, opening, ordinary, other, place, quads, readoutTeX, scene, set, sizeOf, squares, units } from '../js/figures/point-charts-scene.mjs';

const MODES = ['lines', 'convex', 'unit', 'plane'], KEY = { lines: 'p', convex: 'c', unit: 'n' };
let seed = 7; const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
/** Points all different, drawn at random from a list. */
const draw = (from, n) => { const left = [...from]; return Array.from({ length: n }, () => left.splice(rnd(left.length), 1)[0]); };
const NET = Array.from({ length: 99 }, (_, i) => [(i % 11) - 5, Math.floor(i / 11) - 4]), NEAR = PLACES.filter(([i, j]) => Math.hypot(...place([i, j])) < 1.8);
const FOUR = [[0, 0], [3, 0], [0, 3], [-1, 0], [0, 1], [1, 2]], STAR = [[-4, -2], [3, -4], [4, 3], [0, 0], [1, 1]], HEXAGON = [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
/** States of a mode: a random sample of positions, with the special ones; all of them for the coloured plane, in larger steps. */
function* states(mode) {
  const s = opening(mode); yield s;
  if (mode === 'plane') { for (let d = 0.6; d < 1.31; d += 0.05) for (let x = -18; x <= 18; x += 3) for (let y = -18; y <= 18; y += 3) for (let g = 0; g < 360; g += 15) yield { ...s, d: +d.toFixed(2), a: [x / 20, y / 20], g }; return; }
  const key = KEY[mode]; yield { ...s, [key]: { lines: FOUR, convex: STAR, unit: HEXAGON }[mode] };
  if (mode === 'convex') yield { ...s, c: [[0, 4], [4, 1], [3, -4], [-3, -4], [-4, 1]] };
  if (mode === 'lines') { yield { ...s, p: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]] }; yield { ...s, p: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 2]] }; }
  for (let i = 0; i < 6000; i++) yield { ...s, [key]: draw(mode === 'unit' ? (i % 2 ? NEAR : PLACES) : i % 2 ? NET.filter(([x, y]) => Math.abs(x) < 3 && Math.abs(y) < 2) : NET, s[key].length) };
}

test('lines: the pairs are counted once, and Sylvester–Gallai holds, with at least 3 ordinary lines', () => {
  for (const s of states('lines')) {
    const L = linesOf(s.p); assert.equal(L.reduce((n, l) => n + (l.length * (l.length - 1)) / 2, 0), 15);
    if (L.length > 1) assert.ok(ordinary(s) >= 3, JSON.stringify(s.p));
  }
  assert.equal(ordinary({ p: FOUR }), 3); assert.equal(linesOf(FOUR).length, 7);
});

test('five points: 1, 3 or 5 convex quadrilaterals for an outer triangle, quadrilateral or pentagon', () => {
  for (const s of states('convex')) if (!inLine(s.c)) assert.equal(quads(s.c).length, 2 * hull(s.c).length - 5);
});

test('unit distances: whole squares, and at most 12 pairs', () => {
  for (const s of states('unit')) { assert.ok(units(s) <= 12); squares(s.n).forEach((v) => assert.ok(Number.isInteger(v) && v > 0)); }
  assert.equal(units({ n: HEXAGON }), 12); assert.equal(new Set(squares(HEXAGON)).size, 3);
  const [p, q] = [place([2, -1]), place([-1, 3])]; assert.ok(Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) ** 2 - squares([[2, -1], [-1, 3]])[0]) < 1e-9);
});

test('the coloured plane: neighbours differ, cells are found, and no equal ends between 0.8 and 0.95', () => {
  for (const [i, j] of [[1, 0], [0, 1], [-1, 1]]) assert.notEqual(colour(0, 0), colour(i, j));
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) assert.deepEqual(cellAt(0.8, middle(0.8, i, j)), [i, j]);
  for (const s of states('plane')) { const e = ends(s), b = other(s); assert.ok(Math.abs(Math.hypot(b[0] - s.a[0], b[1] - s.a[1]) - 1) < 1e-9); if (e.one) assert.ok(s.d > 0.99); else if (e.x === e.y) assert.ok(s.d < 0.78 || s.d > 0.99); }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(!/undefined|NaN|Infinity|true/.test(v), v); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('points follow the pointer and the keys, never two in one place', () => {
  assert.deepEqual(moved('lines', opening('lines'), 'p1', [2.2, 9]).p[0], [2, 4]); assert.deepEqual(moved('lines', opening('lines'), 'p1', [-1, 4]).p[0], [-4, 2]);
  assert.equal(moved('plane', opening('plane'), 'B', [-0.4, 3]).g, 90);
  for (const mode of ['lines', 'convex', 'unit']) { let i = 0; for (const s of states(mode)) { if (i++ > 300) break; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = nudged(mode, s, 'p2', x, y)[KEY[mode]]; assert.equal(new Set(q.map(String)).size, q.length); if (mode === 'unit') assert.ok(q.every(([a, b]) => PLACES.some(([c, d]) => a === c && b === d))); } } }
  for (const [mode, id] of [['lines', 'p1'], ['convex', 'p1'], ['unit', 'p3'], ['plane', 'A']]) { let s = opening(mode); for (let k = 0; k < 8; k++) s = nudged(mode, s, id, 1, 0); assert.notDeepEqual(s, opening(mode)); assert.ok(describe(mode, s)); }
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256]]) { let i = 0; for (const s of states(mode)) {
    if (i++ % { lines: 29, convex: 29, unit: 29, plane: 211 }[mode]) continue; // a sample is enough where there are thousands
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, j) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(j + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  } }
  for (const { key, min, max } of SLIDERS.plane) { const v = opening('plane')[key]; assert.ok(v >= min && v <= max); assert.equal(set('plane', opening('plane'), key, max)[key], max); }
});
