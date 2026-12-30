#!/usr/bin/env node
// ABOUTME: Unit tests for the percolation page's charts (js/figures/percolation-curves-scene.mjs), without a browser: path
// ABOUTME: counts, the tree and the crossing table against direct computation, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { CHARTS, GOALS, MARKS, MAX_N, SLIDER, WALKS, boundPaths, chance, crossing, dies, meanPaths, moved, opening, pAt, readoutTeX, scene, sizeOf, step, theta } from '../js/figures/percolation-curves-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = Object.keys(CHARTS);
const ps = Array.from({ length: 101 }, (_, k) => k / 100);
function* states(mode) {
  if (mode === 'paths') { for (let k = 20; k <= 50; k++) yield { ...opening(mode), p: k / 100 }; return; }
  for (const n of mode === 'crossing' ? Array.from({ length: MAX_N }, (_, i) => i + 1) : [1]) for (const p of ps) yield { p, n };
}

test('the path counts are right and stay under the bound', () => {
  const walk = (seen, x, y, left) => { if (!left) return 1; let c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + a},${y + b}`; if (!seen.has(k)) { seen.add(k); c += walk(seen, x + a, y + b, left - 1); seen.delete(k); } } return c; };
  for (let n = 1; n <= 9; n++) assert.equal(walk(new Set(['0,0']), 0, 0, n), WALKS[n - 1]);
  for (let n = 1; n <= 12; n++) { assert.ok(meanPaths(0.4, n) <= boundPaths(0.4, n) + 1e-12); near(boundPaths(0.4, n), (4 / 3) * 1.2 ** n, 1e-9); }
});

test('the tree: q is the limit of the steps from 0, and θ is what the page says', () => {
  for (const p of ps) {
    let q = 0; for (let i = 0; i < 200000 && Math.abs(step(p, q) - q) > 1e-13; i++) q = step(p, q);
    near(q, dies(p), p === 0.5 ? 1e-2 : 1e-6, `p=${p}`);
    if (p >= 0.5) near(theta(p), (2 * p - 1) / p ** 2, 1e-12); else assert.equal(theta(p), 0);
  }
  near(theta(2 - Math.SQRT2), 0.5); near(theta(0.501) / 0.001, 8, 0.05);
});

test('the crossing table agrees with the transfer matrix', () => {
  // Column by column: which of the n points are joined to one another and to the left side (label 1).
  const canon = (s) => { const m = new Map([[1, 1]]); return s.map((x) => { if (!m.has(x)) m.set(x, m.size + 1); return m.get(x); }); };
  const chanceOf = (n, p) => {
    let st = new Map([[Array(n).fill(1).join(), 1]]);
    const next = (f) => { const out = new Map(), add = (s, v) => { const k = s.join(); out.set(k, (out.get(k) ?? 0) + v); }; for (const [k, v] of st) f(k.split(',').map(Number), v, add); st = out; };
    for (let c = 1; c <= n; c++) {
      for (let j = 0; j < n; j++) next((s, v, add) => { add(s, v * p); const t = [...s]; t[j] = 99; add(canon(t), v * (1 - p)); });
      for (const k of [...st.keys()]) if (!k.split(',').includes('1')) st.delete(k);
      if (c < n) for (let j = 0; j + 1 < n; j++) next((s, v, add) => { add(s, v * (1 - p)); const lo = Math.min(s[j], s[j + 1]), hi = Math.max(s[j], s[j + 1]); add(canon(s.map((x) => (x === hi ? lo : x))), v * p); });
    }
    return [...st.values()].reduce((x, y) => x + y, 0);
  };
  for (let n = 1; n <= MAX_N; n++) for (const p of n < 7 ? [0.05, 0.3, 0.4, 0.5, 0.77] : [0.4, 0.5]) near(crossing(n, p), chanceOf(n, p), 6e-6, `n=${n} p=${p}`);
  for (let n = 1; n <= MAX_N; n++) { near(crossing(n, 0.5), 0.5); for (let k = 1; k <= 100; k++) assert.ok(crossing(n, k / 100) >= crossing(n, (k - 1) / 100)); }
  // A chance that the table rounds to 0 or 1 is not one: every pattern has positive probability.
  for (let n = 1; n <= MAX_N; n++) for (let k = 1; k < 100; k++) { const c = crossing(n, k / 100); assert.ok(c > 0 && c < 1 && !/\$[01]\$/.test(chance(c)), `n=${n} k=${k}`); }
});

test('each possible goal is met by some state the reader can reach, and no impossible one is', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}: ${met.length} states meet it`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} is met before the reader does anything`);
  });
  const at = (mode, i) => [...states(mode)].filter((s) => GOALS[mode][i].check(s) === true).map((s) => s.p);
  assert.deepEqual(at('paths', 0), [0.33]); assert.deepEqual(at('paths', 1), [0.34, 0.35, 0.36, 0.37]);
  assert.deepEqual(at('tree', 0), [0.5]); assert.deepEqual(at('tree', 1), [0.59]);
});

test('a chance is never written as 0 or 1 unless it is, and readouts are short', () => {
  assert.deepEqual([0, 0.0001, 0.5, 0.9999, 1].map(chance), ['$0$', 'less than $0.001$', '$0.500$', 'more than $0.999$', '$1$']);
  for (const mode of MODES) for (const s of states(mode)) { const t = readoutTeX(mode, s); assert.ok(!/NaN|undefined/.test(t) && t.split(' ').length <= 40, t); }
});

test('the reader’s point lands where its pixel says; strokes keep their ids; labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), mode === 'tree' ? [340, 707] : [340, 340]]) {
    const ids = scene(mode, opening(mode), w, h).strokes.map((s) => s.id).join();
    let bad = 0, all = 0;
    for (const s of states(mode)) {
      const sc = scene(mode, s, w, h);
      assert.equal(sc.strokes.map((x) => x.id).join(), ids);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      if (MARKS[mode].some((m) => m.name)) assert.equal(moved(s, pAt(mode, sc, sc.dots.find((d) => d.id === 'p').p)).p, s.p);
      sc.labels.forEach((l, i) => {
        all++;
        assert.ok(l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h, `${mode} ${l.id} leaves the frame`);
        if (!l.ok || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++;
      });
    }
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  for (const { key, min, max } of Object.values(SLIDER)) assert.ok(opening('paths')[key] >= min && opening('paths')[key] <= max);
});
