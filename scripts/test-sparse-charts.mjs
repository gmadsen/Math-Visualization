#!/usr/bin/env node
// ABOUTME: Unit tests for the compressed sensing page's charts (js/figures/sparse-charts-scene.mjs), without a browser: the
// ABOUTME: point of least norm, coherence, the recovery table and soft thresholding, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { CHARTS, GOALS, MARKS, RECOVERED, SIZE, SLIDER, TRIALS, coherence, cost, moved, nearest, nudged, opening, pointAt, readoutTeX, scene, sizeOf, soft, unit } from '../js/figures/sparse-charts-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = Object.keys(CHARTS);
const steps = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + i * step).toFixed(2));
function* states(mode) {
  const s = opening(mode);
  if (mode === 'ball') for (let turn = 0; turn < 360; turn++) for (const p of steps(SLIDER.ball)) yield { ...s, turn, p };
  if (mode === 'frame') for (let a = 0; a < 360; a += 20) for (let b = 0; b < 360; b += 10) for (let c = 0; c < 360; c += 15) yield { ...s, ang: [a, b, c] };
  if (mode === 'phase') for (const k of steps(SLIDER.phase)) for (let m = 1; m <= SIZE; m++) yield { ...s, k, m };
  if (mode === 'soft') for (const lam of steps(SLIDER.soft)) for (let b = -40; b <= 40; b++) yield { ...s, b: b / 10, lam };
}
const norm = ([x, y], p) => (Math.abs(x) ** p + Math.abs(y) ** p) ** (1 / p);

test('the point of least norm is on the line and no other point of the line beats it', () => {
  for (const { turn, p } of states('ball')) {
    const a = unit(turn), { z, r } = nearest(turn, p);
    near(a[0] * z[0] + a[1] * z[1], 1); near(norm(z, p), r, 1e-9, `turn ${turn} p ${p}`);
    for (let t = -30; t <= 30; t++) assert.ok(norm([a[0] - (t / 10) * a[1], a[1] + (t / 10) * a[0]], p) >= r - 1e-9);
  }
});

test('the coherence of three lines in the plane is at least 1/2', () => {
  for (const { ang } of states('frame')) {
    const v = ang.map(unit), dot = (i, j) => Math.abs(v[i][0] * v[j][0] + v[i][1] * v[j][1]);
    near(coherence(ang), Math.max(dot(0, 1), dot(0, 2), dot(1, 2)), 1e-9); assert.ok(coherence(ang) >= 0.5);
  }
});

test('the recovery table: counts of 400, nothing below m = k, rising with m and falling with k up to chance', () => {
  RECOVERED.forEach((row, i) => { assert.equal(row.length, SIZE); row.forEach((v, j) => { assert.ok(Number.isInteger(v) && v >= 0 && v <= TRIALS); if (j + 1 < i + 1) assert.equal(v, 0); if (j) assert.ok(v >= row[j - 1] - 12); if (i) assert.ok(v <= RECOVERED[i - 1][j] + 12); }); });
});

test('soft thresholding gives the lowest cost', () => {
  for (const { b, lam } of states('soft')) for (let z = -40; z <= 40; z++) assert.ok(cost(z / 10, b, lam) >= cost(soft(b, lam), b, lam) - 1e-9);
});

test('each possible goal is met by some state the reader can reach, and no impossible one is', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const all = [...states(mode)], met = all.filter((s) => g.check(s) === true);
    if (mode === 'frame' && i === 1 && g.check({ ...opening(mode), ang: [0, 60, 120] }) === true) met.push(0);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}: ${met.length} states meet it`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} is met before the reader does anything`);
  });
  const at = (i) => [...states('phase')].filter((s) => GOALS.phase[i].check(s) === true).map((s) => [s.k, s.m]);
  assert.deepEqual(at(0), [[5, 19]]); assert.deepEqual(at(1), [[8, 20]]);
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), mode === 'soft' ? [320, 640] : mode === 'phase' ? [320, 256] : [320, 320]]) {
    const ids = scene(mode, opening(mode), w, h).strokes.map((s) => s.id).join();
    let bad = 0, all = 0, n = 0;
    for (const s of states(mode)) {
      if (n++ % 3) continue;
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|-0\b(?!\.)/.test(t) && t.split(' ').length <= 40, t);
      assert.equal(sc.strokes.map((x) => x.id).join(), ids);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      for (const m of MARKS[mode]) if (m.name) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.equal(nudged('ball', { ...opening('ball'), turn: 0 }, 'turn', -1).turn, 359);
});
