#!/usr/bin/env node
// ABOUTME: Unit tests for the linear algebra page's plane figures (js/figures/linear-plane-scene.mjs), without a browser:
// ABOUTME: the mathematics, that each goal can be met or never, and labels in frame and apart in sampled states.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { FRAME, GOALS, HANDLES, MATRICES, MENUS, REACH, apply, at, combination, coordinates, det, direction, dot, inBasis, invariantLines, kernelDirection, lineAngle, mapParts, moved, nearest, norm, opening, pointAt, rank, readoutTeX, scene, singular, W } from '../js/figures/linear-plane-scene.mjs';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
const MODES = Object.keys(HANDLES);
/** A repeatable stream of numbers in [0, 1). */
const random = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const grid = (half, step) => Array.from({ length: Math.round((2 * half) / step) + 1 }, (_, i) => -half + i * step);
/** Random matrices with entries in half-integers, singular ones among them. */
function* matrices(count) {
  const r = random(7), entry = () => Math.round((r() * 8 - 4) * 2) / 2;
  for (let i = 0; i < count; i++) {
    const a = [entry(), entry()];
    yield [a, i % 4 === 0 ? [a[0] * 2, a[1] * 2] : [entry(), entry()]];
  }
}

test('the kernel direction goes to 0, for every matrix of rank 1', () => {
  let seen = 0;
  for (const m of matrices(400)) if (rank(m) === 1) { seen++; near(norm(apply(m, kernelDirection(m))), 0, 1e-9); near(norm(kernelDirection(m)), 1); }
  assert.ok(seen > 50);
});

test('the lines found are kept, and no other direction is', () => {
  for (const m of [...matrices(200), ...Object.values(MATRICES).map((x) => x.cols)]) {
    const found = invariantLines(m);
    if (found !== 'every') for (const { value, dir } of found) { const y = apply(m, dir); near(y[0], value * dir[0], 1e-6); near(y[1], value * dir[1], 1e-6); }
    for (let a = 0.5; a < 180; a += 1) {
      const x = direction(a), y = apply(m, x), kept = Math.abs(x[0] * y[1] - x[1] * y[0]) < 1e-9;
      if (kept) assert.ok(found === 'every' || found.some((l) => lineAngle(l.dir, x) < 1e-4), `${JSON.stringify(m)} keeps ${a}° unannounced`);
    }
  }
  const count = (k) => { const f = invariantLines(MATRICES[k].cols); return f === 'every' ? f : f.length; };
  assert.deepEqual(['shear', 'swap', 'turn', 'project', 'symmetric', 'scalar'].map(count), [1, 2, 0, 2, 2, 'every']);
});

test('no unit vector is stretched more than the first singular direction, and the two images are perpendicular', () => {
  for (const m of matrices(200)) {
    const { v1, v2, s1, s2 } = singular(m);
    for (let a = 0; a < 180; a += 3) assert.ok(norm(apply(m, direction(a))) <= s1 + 1e-9);
    near(dot(apply(m, v1), apply(m, v2)), 0, 1e-7);
    near(s1 * s2, Math.abs(det(m)), 1e-7);
  }
  near(singular(MATRICES.shear.cols).s1, (1 + Math.sqrt(5)) / 2);
});

test('coordinates rebuild the vector, and determinant and trace do not depend on the basis', () => {
  const S = MATRICES.swap.cols;
  for (const [b1, b2] of matrices(200)) {
    const c = coordinates([3, 1], b1, b2);
    if (!c) { assert.equal(inBasis(S, b1, b2), null); continue; }
    near(c[0] * b1[0] + c[1] * b2[0], 3); near(c[0] * b1[1] + c[1] * b2[1], 1);
    const k = inBasis(S, b1, b2);
    near(det(k), -1, 1e-6); near(k[0][0] + k[1][1], 0, 1e-6);
  }
});

test('the nearest point of the line leaves a perpendicular difference', () => {
  for (const v of [[1, 3], [-2, 4], [2, 1], [0, 0]]) { const t = nearest(v); near(dot([v[0] - t * W[0], v[1] - t * W[1]], W), 0); }
});

test('v goes only where p can reach the nearest point', () => {
  const s = opening('project');
  let refused = 0, kept = 0;
  for (const x of grid(4, 0.5)) for (const y of grid(4, 0.5)) {
    const next = moved('project', s, 'v', [x, y]);
    if (!next) { refused++; assert.ok(Math.abs(nearest([x, y])) > REACH); continue; }
    kept++;
    const t = moved('project', next, 't', [nearest(next.v) * W[0], nearest(next.v) * W[1]]).t;
    assert.ok(Math.abs(t - nearest(next.v)) <= 0.1 + 1e-9, `v=${next.v}: p stops at ${t}`);
  }
  assert.deepEqual([refused, kept], [12, 277]);
});

test('the eigenvector readout never calls a turned vector unturned', () => {
  for (const { cols } of Object.values(MATRICES)) for (let angle = 0; angle < 360; angle++) {
    const said = readoutTeX('eigen', { ...opening('eigen'), cols, angle });
    assert.ok(!said.includes('$0^\\circ$ off'), `${JSON.stringify(cols)} at ${angle}: ${said}`);
  }
});

test('every possible goal can be met with the handles, no goal is met at the start, and the impossible ones never are', () => {
  const solutions = { kernel: [{ c2: [2, 0] }, { c2: [2, 0] }], det: [{ c1: [3, 0], c2: [0, 1] }, { c1: [0, 2], c2: [1, 0] }], basis: [{ b1: [2, 0], b2: [1, 1] }, { b1: [1, 1], b2: [1, -1] }] };
  for (const [mode, goals] of Object.entries(GOALS)) {
    const possible = goals.filter((g) => !g.impossible);
    possible.forEach((g, i) => {
      let s = opening(mode);
      assert.notEqual(g.check(s), true, `${mode} goal ${i + 1} is met at the start`);
      for (const [id, z] of Object.entries(solutions[mode][i])) s = moved(mode, s, id, z);
      assert.equal(g.check(s), true, `${mode} goal ${i + 1}`);
    });
    const [p, q] = mode === 'basis' ? ['b1', 'b2'] : ['c1', 'c2'], steps = grid(4, 1);
    for (const g of goals.filter((x) => x.impossible)) {
      for (const a of steps) for (const b of steps) for (const c of steps) for (const d of steps) {
        const s = moved(mode, moved(mode, opening(mode), p, [a, b]), q, [c, d]);
        assert.equal(typeof g.check(s), 'string');
      }
    }
  }
});

test('in the map figure the image of x can always be reached by the guess', () => {
  const r = random(3);
  let s = opening('map');
  for (let i = 0; i < 2000; i++) {
    const h = HANDLES.map[Math.floor(r() * 4)], next = moved('map', s, h.id, [r() * 10 - 5, r() * 10 - 5]);
    if (next) s = next;
    const y = apply(s.cols, s.x), g = moved('map', s, 'g', y);
    assert.deepEqual(g.g, y.map((v) => v + 0));
  }
});

test('the readout does not give the answer away before the check', () => {
  assert.ok(!readoutTeX('map', opening('map')).includes('(1,\\,-1)'));
  assert.ok(!/\|Tx\|/.test(readoutTeX('stretch', opening('stretch'))));
  assert.ok(!/\|v-p\|/.test(readoutTeX('project', opening('project'))));
});

test('combinations are written the way a person writes them', () => {
  assert.deepEqual([[2, -1], [1, 1], [0, -3], [-1, 0], [0, 0], [0.5, 2]].map((c) => combination(c, 'a', 'b')), ['2a - b', 'a + b', '-3b', '-a', '0', '0.5a + 2b']);
});

test('pointAt undoes the chart, and handles stay inside it', () => {
  for (const mode of MODES) {
    const s = opening(mode), [w, h] = FRAME[mode].charts === 2 ? [760, 392] : [440, 440], sc = scene(mode, s, w, h);
    for (const q of HANDLES[mode]) {
      const z = pointAt(sc, q.chart, sc.dots.find((d) => d.handle && d.id === q.id).p), want = at(mode, s, q.id);
      near(z[0], want[0], 1e-6); near(z[1], want[1], 1e-6);
      const far = at(mode, moved(mode, s, q.id, [99, 98]) ?? s, q.id);
      assert.ok(far.every((v) => Math.abs(v) <= FRAME[mode].half + 1e-9), `${mode} ${q.id} left the chart: ${far}`);
    }
  }
});

test('labels stay in the frame and off one another, at the page\'s size and a phone\'s', () => {
  const r = random(11), bad = [];
  for (const mode of MODES) {
    const sizes = FRAME[mode].charts === 2 ? [[760, 392], [330, 686]] : [[440, 440], [330, 330]];
    for (const key of MENUS[mode] ?? [null]) for (let i = 0; i < 60; i++) {
      let s = opening(mode);
      if (key) s.cols = MATRICES[key].cols.map((c) => [...c]);
      for (const q of HANDLES[mode]) if (i > 0) s = moved(mode, s, q.id, [r() * 8 - 4, r() * 8 - 4]) ?? s;
      s.revealed = i % 2 === 1;
      for (const [w, h] of sizes) {
        const { labels } = scene(mode, s, w, h);
        for (const l of labels) if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h) bad.push(`${mode} ${w}: ${l.id} out of frame`);
        labels.forEach((a, j) => labels.slice(j + 1).forEach((b) => { if (boxesOverlap(a.box, b.box)) bad.push(`${mode} ${w}: ${a.id} on ${b.id}`); }));
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('map showcase (#847): hidden before check, steps 1->2->3 highlight each contribution, handles negative coeff, rank-1 collapse, and coinciding guess', () => {
  const base = opening('map'); // shear [[1,0],[1,1]], x = [2,-1] (negative coeff!), Tx = [1,-1]
  // Hidden before Check: no y dot, no bold contribution arrows.
  const hidden = scene('map', base, 760, 392);
  assert.equal(hidden.dots.some((d) => d.id === 'y'), false);
  assert.equal(hidden.arrows.some((a) => a.bold), false);

  // Step 1: highlights only x1*Te1 (blue bold), hides x2*Te2 and y.
  const s1 = scene('map', { ...base, revealed: true, step: 1 }, 760, 392);
  assert.equal(s1.dots.some((d) => d.id === 'y'), false);
  assert.deepEqual(s1.arrows.filter((a) => a.bold).map((a) => a.color), ['blue']);

  // Step 2: highlights x2*Te2 (violet bold), keeps x1*Te1 dashed reference, still before final y dot.
  const s2 = scene('map', { ...base, revealed: true, step: 2 }, 760, 392);
  assert.equal(s2.dots.some((d) => d.id === 'y'), false);
  assert.deepEqual(s2.arrows.filter((a) => a.bold).map((a) => a.color), ['violet']);

  // Step 3 (direct jump to result): shows green bold resultant and y dot.
  const s3 = scene('map', { ...base, revealed: true, step: 3 }, 760, 392);
  assert.equal(s3.dots.some((d) => d.id === 'y'), true);
  assert.deepEqual(s3.arrows.filter((a) => a.bold).map((a) => a.color), ['green']);

  // Negative coefficient formatting in mapParts.
  const parts = mapParts(base);
  assert.deepEqual(parts.term1, [2, 0]);
  assert.deepEqual(parts.term2, [-1, -1]);
  assert.deepEqual(parts.sum, [1, -1]);
  assert.match(parts.c2Text, /\(−1\)·Te₂ = \(−1, −1\)/);

  // Coinciding guess and result emit distinct match ring and keep labels non-overlapping at desktop and phone sizes.
  const exact = { ...base, g: /** @type {[number, number]} */ ([1, -1]), revealed: true, step: 3 };
  assert.equal(mapParts(exact).coincides, true);
  for (const [w, h] of [[760, 392], [330, 686]]) {
    const sc = scene('map', exact, w, h);
    assert.equal(sc.shapes.some((sh) => sh.cls === 'mv-match-ring'), true);
    assert.equal(sc.dots.some((d) => d.id === 'g' && d.hollow), true);
    assert.equal(sc.dots.some((d) => d.id === 'y' && !d.hollow), true);
    sc.labels.forEach((a, i) => sc.labels.slice(i + 1).forEach((b) => {
      assert.equal(boxesOverlap(a.box, b.box), false, `coinciding labels overlap at ${w}x${h}: ${a.id} vs ${b.id}`);
    }));
  }

  // Rank-1 collapse (projection onto the x-axis): collapsed flag true, term2 = [0,0], result stays on x-axis.
  const proj = { ...base, cols: MATRICES.project.cols.map((c) => [...c]), x: /** @type {[number, number]} */ ([2, -2]), g: /** @type {[number, number]} */ ([2, 0]), revealed: true, step: 3 };
  const pParts = mapParts(proj);
  assert.equal(pParts.collapsed, true);
  assert.deepEqual(pParts.term2, [0, 0]);
  assert.deepEqual(pParts.sum, [2, 0]);
  assert.equal(pParts.coincides, true);
  const pScene = scene('map', proj, 330, 686);
  assert.equal(pScene.dots.some((d) => d.id === 'y'), true);
  assert.equal(pScene.shapes.some((sh) => sh.cls === 'mv-match-ring'), true);
});

