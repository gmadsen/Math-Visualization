#!/usr/bin/env node
// ABOUTME: Unit tests for the queueing theory page's charts (js/figures/queue-curves-scene.mjs), without a browser: the waits
// ABOUTME: against the balance equations and a simulation, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, MARKS, SLIDER, moved, mustWait, nudged, opening, pointAt, readoutTeX, scene, sizeOf, spreadWait, wait } from '../js/figures/queue-curves-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = ['load', 'spread'];
/** Whether a path of straight pieces enters a box. */
const crosses = (d, b) => {
  const ps = [...d.matchAll(/([-\d.]+),([-\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  return ps.some(([x, y], i) => { const [u, v] = ps[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(x - u, y - v) / 2) + 1; for (let k = 0; k <= n; k++) { const p = u + ((x - u) * k) / n, q = v + ((y - v) * k) / n; if (p > b.x && p < b.x + b.w && q > b.y && q < b.y + b.h) return true; } return false; });
};
function* states(mode) {
  if (mode === 'load') for (let c = 1; c <= 10; c++) for (let i = 0; i <= 98; i++) yield { ...opening(mode), c, r: i / 100 };
  else for (let i = 10; i <= 18; i++) for (let j = 0; j <= 50; j++) yield { ...opening(mode), r: +(i / 20).toFixed(2), v: j / 10 };
}

test('load: the formulas agree with the balance equations', () => {
  for (const c of [1, 2, 3, 7, 10]) for (const r of [0.2, 0.6, 0.9]) {
    // p(n+1) · min(n+1, c) = p(n) · c·r, with service rate 1.
    const p = [1]; for (let n = 0; n < 1200; n++) p.push((p[n] * c * r) / Math.min(n + 1, c));
    const sum = p.reduce((a, b) => a + b, 0);
    near(mustWait(c, r), p.slice(c).reduce((a, b) => a + b, 0) / sum, 1e-9);
    const line = p.reduce((a, q, n) => a + q * Math.max(0, n - c), 0) / sum;
    near(wait(c, r), line / (c * r), 1e-8);
  }
  near(wait(1, 0.8), 4); near(wait(1, 0.9), 9);
});

test('spread: the formula agrees with a long run of one server', () => {
  let seed = 7; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  // Service times: 1 always; or 1/2 and 3 with mean 1 (chances 4/5 and 1/5), so v = 1.
  for (const [v, serve] of [[0, () => 1], [1, () => (rnd() < 0.8 ? 0.5 : 3)]]) {
    const r = 0.6; let w = 0, sum = 0; const N = 2e6;
    for (let i = 0; i < N; i++) { sum += w; w = Math.max(0, w + serve() + Math.log(rnd()) / r); }
    near(sum / N, spreadWait(r, v), 0.02 * spreadWait(r, v), `v=${v}`);
  }
  near(spreadWait(0.8, 1), wait(1, 0.8));
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    if (i === 0) assert.equal(met.length, 1);
  });
  assert.deepEqual([...states('load')].filter((s) => GOALS.load[1].check(s) === true).map((s) => s.c), [8]);
});

test('readouts are short, points land where their pixels say, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256]]) {
    let bad = 0, all = 0, far = 0;
    for (const s of states(mode)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      for (const m of MARKS[mode]) if (!m.bare) assert.deepEqual(moved(mode, s, m.id, pointAt(mode, sc, sc.dots.find((d) => d.id === m.id).p)), s);
      // No curve runs through a name of the key, and the point's name stays beside its point.
      for (const l of sc.labels) if (MARKS[mode].find((m) => m.id === l.id)?.bare) for (const x of sc.strokes) assert.ok(!crosses(x.d, l.box), `${mode}: ${x.id} runs through ${l.id}`);
      for (const d of sc.dots) { const b = sc.labels.find((l) => l.id === d.id).box, dx = Math.max(b.x - d.p[0], d.p[0] - b.x - b.w, 0), dy = Math.max(b.y - d.p[1], d.p[1] - b.y - b.h, 0); far = Math.max(far, Math.hypot(dx, dy)); }
      sc.labels.forEach((l, i) => { all++; if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++; });
    }
    assert.ok(far < 32, `${mode} at ${w}×${h}: a name is ${far.toFixed(0)} px from its point`);
    assert.ok(bad <= 0.03 * all, `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
  assert.equal(nudged('load', opening('load'), 'r', 1, 0).r, 0.61); assert.equal(nudged('spread', opening('spread'), 'v', -1, 0).v, 0.9);
  for (const mode of MODES) { const { key, min, max } = SLIDER[mode], v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
