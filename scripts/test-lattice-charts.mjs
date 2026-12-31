#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on the geometry of numbers (js/figures/lattice-charts-scene.mjs), without a browser:
// ABOUTME: ellipses, bases, densities and the moving lattice against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { ALPHAS, GOALS, HEX, POINTS, SLIDERS, area, cells, density, describe, form, inside, isPoint, moved, moving, nearest, nudged, opening, readoutTeX, scene, set, shortest, sizeOf } from '../js/figures/lattice-charts-scene.mjs';

const MODES = ['body', 'basis', 'pack', 'flow'];
const grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + step * i).toFixed(4));
/** All states of a mode that the reader can reach. */
function* states(mode) {
  const s = opening(mode);
  if (mode === 'basis') { for (const u of POINTS) for (const v of POINTS) yield { ...s, u, v }; return; }
  if (mode === 'pack') { for (let x = -20; x <= 20; x++) for (let y = 6; y <= 32; y++) yield moved('pack', s, 'z', [x / 20, y / 20]); return; }
  let all = [s]; for (const l of SLIDERS[mode]) all = all.flatMap((t) => grid(l).map((v) => set(mode, t, l.key, v))); yield* all;
}
const close = (u, v, e = 1e-6) => assert.ok(Math.abs(u - v) < e, `${u} ${v}`);

test('ellipses: Minkowski’s bound, and points in pairs', () => {
  let best = 0;
  for (const s of states('body')) { const n = inside(s).length; assert.equal(n % 2, 0); if (!n) best = Math.max(best, area(s)); }
  assert.ok(best > 3 && best <= (2 * Math.PI) / Math.sqrt(3), best);
  close(form({ a: 2, b: 1, d: 90 }, [0, 2]), 1); close(form({ a: 2, b: 1, d: 0 }, [0, 2]), 4);
});

test('the lattice of the second figure: its points, whole numbers of cells, reduced and other bases', () => {
  assert.ok(isPoint([3, 0]) && isPoint([1, 2]) && isPoint([-2, 2]) && !isPoint([1, 0]) && !isPoint([2, 2]));
  assert.equal(POINTS.length, 18); // with 0 there are 19, and the frame has the area of about 20 cells
  for (const s of states('basis')) assert.ok(Number.isInteger(cells(s)));
  assert.equal(cells({ u: [1, 2], v: [-2, 2] }), 1); assert.equal(cells({ u: [5, 4], v: [4, 2] }), 1); assert.equal(cells(opening('basis')), 3);
});

test('densities: the square, the regular triangles, and nothing denser', () => {
  const at = (z) => ({ ...opening('pack'), z });
  close(density(at([0, 1])), Math.PI / 4); close(density(at(HEX)), Math.PI / (2 * Math.sqrt(3))); assert.equal(shortest(at(HEX)).touch, 6); assert.equal(shortest(at([0.5, 0.6])).touch, 4); assert.equal(shortest(at([0, 1])).touch, 4);
  for (const s of states('pack')) { assert.ok(density(s) <= Math.PI / (2 * Math.sqrt(3)) + 1e-9); assert.ok([2, 4, 6].includes(shortest(s).touch)); }
});

test('the moving lattice: Hermite’s bound, the best fractions, and a bounded orbit', () => {
  const length = (s) => Math.hypot(...nearest(s).at);
  for (const s of states('flow')) { assert.ok(length(s) <= Math.sqrt(2 / Math.sqrt(3)) + 1e-9); if (s.k === 2 || s.k === 3) assert.ok(length(s) > 0.7); }
  const pi = nearest({ ...opening('flow'), k: 4, t: 3.35 }); assert.deepEqual([pi.q, pi.p], [7, 22]);
  const third = nearest({ ...opening('flow'), k: 1, t: 4 }); assert.deepEqual([third.q, third.p], [3, 1]); assert.equal(ALPHAS.length, 4);
  const n = moving({ ...opening('flow'), k: 3, t: 2 }, 2.4).length + 1; assert.ok(Math.abs(n - 4.8 ** 2) < 6, n); // as many points as the area says
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(!/undefined|NaN|Infinity/.test(v), v); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('points follow the pointer and the keys', () => {
  assert.deepEqual(moved('basis', opening('basis'), 'u', [1.2, 1.7]).u, [1, 2]); assert.deepEqual(nudged('basis', opening('basis'), 'u', 1, 0).u, [4, 2]); assert.deepEqual(nudged('basis', opening('basis'), 'u', -1, 0).u, [1, 2]);
  assert.deepEqual(moved('pack', opening('pack'), 'z', [0.51, 0.86]).z, HEX); assert.deepEqual(nudged('pack', { ...opening('pack'), z: HEX }, 'z', 0, 1).z, [0.5, 0.9]);
  for (const s of states('basis')) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(isPoint(nudged('basis', s, 'v', x, y).v));
  for (const [mode, id] of [['basis', 'u'], ['pack', 'z']]) assert.notEqual(describe(mode, opening(mode)), describe(mode, nudged(mode, opening(mode), id, -1, 0)));
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256]]) { let i = 0; for (const s of states(mode)) {
    if (i++ % { body: 97, basis: 1, pack: 5, flow: 5 }[mode]) continue; // a sample is enough where there are thousands
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, j) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(j + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  } }
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
