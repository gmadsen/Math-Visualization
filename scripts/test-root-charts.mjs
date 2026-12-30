#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on perfectoid spaces (js/figures/root-charts-scene.mjs), without a browser:
// ABOUTME: valuations and the different against direct computation, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, MARKS, SLIDERS, TOP, different, moved, nudged, opening, pointAt, readoutTeX, scene, set, sizeOf, val } from '../js/figures/root-charts-scene.mjs';

const MODES = ['values', 'different'];
function* states(mode) {
  const o = opening(mode);
  if (mode === 'values') for (let n = 0; n <= TOP.values; n++) for (let k = 0; k <= 2 ** n; k++) yield { ...o, n, k };
  else for (let n = 0; n <= TOP.different; n++) for (let e = 3; e <= 15; e += 2) yield { ...o, n, e };
}

test('different: the valuation of the derivative of the equation xᵉ = π at its root, with π of valuation 1/2ⁿ', () => {
  for (const { n, e } of states('different')) { const root = 1 / (e * 2 ** n); assert.ok(Math.abs(different(n, e) - (e - 1) * root) < 1e-12); assert.ok(different(n, e) > 0 && different(n, e) < 2 ** -n); }
});

test('values: a slider keeps the point where it can', () => {
  for (const s of states('values')) for (let n = 0; n <= TOP.values; n++) { const t = set('values', s, 'n', n); assert.ok(Math.abs(val(t) - val(s)) <= 2 ** -(n + 1)); if (n >= s.n) assert.equal(val(t), val(s)); }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN/.test(v)); }
    if (mode === 'different' && i < 2) assert.ok(met.every((s) => s.n === [5, 7][i]));
    if (mode === 'values' && i < 2) assert.equal(Math.min(...met.map((s) => s.n)), [3, 6][i]);
  });
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256]]) {
    let bad = 0, all = 0;
    for (const s of states(mode)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      for (const m of MARKS[mode]) if (!m.bare) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.equal(nudged('values', opening('values'), 'x', 10).k, 4); assert.equal(nudged('different', opening('different'), 'n', -3).n, 0);
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
