#!/usr/bin/env node
// ABOUTME: Unit tests for the figure modules' pure parts (js/figures/layout.mjs and the two figures' scenes),
// ABOUTME: run without a browser: ticks, clipping, label placement, and every label of w-mvt in frame and clear.
//
// The label sweep uses the scene's own estimated label sizes, the ones the
// static form is drawn with; the browser test (test-browser-smoke.mjs,
// real-analysis) checks the live figure with the sizes Firefox measures.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { niceStep, tickValues, clipLine, clipSegment, boxesOverlap, segmentHitsBox, placeLabels, aroundPoint, alongSegment, plotFrame, clampView, viewContaining, viewOfBBox, zoomOf, MAX_ZOOM, MIN_ZOOM } from '../js/figures/layout.mjs';
import { FNS, X_MIN, X_MAX, PAD, START, averageSlope, homeView, meanValuePoints, scene, readoutTeX } from '../js/figures/mean-value-theorem-scene.mjs';
import { SERIES, TERMS, partialSums, planeAt, planeX, planeY, verdict } from '../js/figures/dirichlet-half-planes-scene.mjs';
import { PAIRS, RUNS, SOURCES, START as BELL_START, TABLES, combine, crossing, estimates, singlet, spread } from '../js/figures/bell-samples-scene.mjs';
import { BOUNDS, CURVES, DEGREES, averages, limit, staysAway, trace } from '../js/figures/sato-tate-moments-scene.mjs';
import { FNS as CAUCHY_FNS, GOALS as CAUCHY_GOALS, K_MAX, bound, radius, scene as cauchyScene } from '../js/figures/cauchy-bound-scene.mjs';
import { GOALS as POWER_GOALS, MARKS as POWER_MARKS, PLACES, POWERS, integral, scene as powerScene } from '../js/figures/power-tails-scene.mjs';
import { GOALS as DELTA_GOALS, K_MAX as DELTA_K, PHIS, gap, pairing, scene as deltaScene } from '../js/figures/delta-bumps-scene.mjs';
import { MOST, binEdges, meanCount, tournament } from '../js/figures/tournament-paths-scene.mjs';

test('niceStep picks 1, 2 or 5 times a power of ten with at least the asked spacing', () => {
  assert.equal(niceStep(3.5, 640, 70), 0.5);
  assert.equal(niceStep(3.5, 330, 70), 1);
  assert.equal(niceStep(5.4, 340, 40), 1);
  assert.equal(niceStep(3.2, 340, 40), 0.5);
  assert.equal(niceStep(200, 500, 50), 20);
});

test('tickValues lists the multiples of the step inside the range, zero only when asked, never -0', () => {
  assert.deepEqual(tickValues(-0.3, 3.2, 0.5), [0.5, 1, 1.5, 2, 2.5, 3]);
  assert.deepEqual(tickValues(0, 3, 1, { zero: true }), [0, 1, 2, 3]);
  assert.deepEqual(tickValues(-1.65, 1.65, 0.5), [-1.5, -1, -0.5, 0.5, 1, 1.5]);
  assert.ok(tickValues(-1, 1, 0.1).every((v) => !Object.is(v, -0) && v !== 0));
});

test('clipLine keeps the part of an infinite line inside a rectangle', () => {
  const r = { x: 0, y: 0, w: 100, h: 50 };
  assert.deepEqual(clipLine([0, 25], [1, 0], r), [[0, 25], [100, 25]]);
  const d = clipLine([0, 0], [1, 1], r);
  assert.deepEqual(d, [[0, 0], [50, 50]]);
  assert.equal(clipLine([0, 80], [1, 0], r), null);
});

test('clipSegment keeps the part of a segment inside a rectangle', () => {
  const r = { x: 0, y: 0, w: 100, h: 50 };
  assert.deepEqual(clipSegment([-50, 25], [50, 25], r), [[0, 25], [50, 25]]);
  assert.equal(clipSegment([-50, 80], [50, 80], r), null);
});

test('plotFrame puts tick numbers in the margins, zero included, and a zero line inside', () => {
  const f = plotFrame({ w: 640, h: 340, pad: { left: 44, right: 12, top: 10, bottom: 28 }, x: [0, 3], y: [-1.6, 1.75], tickPx: 12, measure: (t) => [t.length * 7, 16] });
  assert.deepEqual(f.plot, { x: 44, y: 10, w: 584, h: 302 });
  assert.deepEqual(f.tickLabels.filter((t) => t.axis === 'x').map((t) => t.text), ['0', '0.5', '1', '1.5', '2', '2.5', '3']);
  assert.ok(f.tickLabels.some((t) => t.axis === 'y' && t.text === '0'));
  assert.ok(f.tickLabels.some((t) => t.text === '\u22121.5'), 'negative numbers use the minus sign');
  for (const t of f.tickLabels) {
    const inPlot = t.box.x < f.plot.x + f.plot.w && t.box.x + t.box.w > f.plot.x && t.box.y < f.plot.y + f.plot.h && t.box.y + t.box.h > f.plot.y;
    assert.ok(!inPlot, `tick ${t.text} reaches into the plotted rectangle`);
  }
  assert.ok(f.zero && Math.abs(f.zero[0][1] - f.px(0, 0)[1]) < 1e-9);
  assert.deepEqual(f.px(0, 1.75), [44, 10]);
});

test('boxesOverlap and segmentHitsBox', () => {
  const b = { x: 10, y: 10, w: 20, h: 10 };
  assert.ok(boxesOverlap(b, { x: 25, y: 15, w: 10, h: 10 }));
  assert.ok(!boxesOverlap(b, { x: 31, y: 10, w: 10, h: 10 }));
  assert.ok(segmentHitsBox([0, 15], [100, 15], b));
  assert.ok(!segmentHitsBox([0, 0], [100, 0], b));
  assert.ok(segmentHitsBox([15, 12], [16, 13], b), 'a segment wholly inside counts');
});

test('placeLabels avoids lines, boxes, other labels and the frame edge, and says when it could not', () => {
  const frame = { w: 200, h: 100 };
  const line = [[0, 50], [200, 50]];
  const placed = placeLabels({
    frame: { x: 0, y: 0, ...frame },
    lines: [line],
    boxes: [{ x: 90, y: 20, w: 20, h: 20 }],
    labels: [
      { id: 'p', w: 30, h: 14, candidates: aroundPoint([100, 50], 6, 30, 14) },
      { id: 'q', w: 30, h: 14, candidates: aroundPoint([100, 50], 6, 30, 14) },
      { id: 'edge', w: 30, h: 14, candidates: [[2, 2], [190, 95], [40, 80]] },
    ],
  });
  for (const id of ['p', 'q', 'edge']) assert.ok(placed[id].ok, `${id} placed`);
  assert.ok(!boxesOverlap(placed.p.box, placed.q.box));
  assert.deepEqual([placed.edge.cx, placed.edge.cy], [40, 80]);
  const stuck = placeLabels({ frame: { x: 0, y: 0, ...frame }, lines: [], boxes: [], labels: [{ id: 'x', w: 300, h: 14, candidates: [[100, 50]] }] });
  assert.equal(stuck.x.ok, false);
});

test('placeLabels takes a clear place inside `prefer` over one outside it', () => {
  const frame = { x: 0, y: 0, w: 200, h: 100 }, prefer = { x: 50, y: 0, w: 150, h: 100 };
  const placed = placeLabels({ frame, prefer, lines: [], boxes: [], labels: [{ id: 'p', w: 20, h: 10, candidates: [[20, 50], [100, 50]] }] });
  assert.deepEqual([placed.p.cx, placed.p.ok], [100, true]);
  const outside = placeLabels({ frame, prefer, lines: [], boxes: [], labels: [{ id: 'p', w: 20, h: 10, candidates: [[20, 50]] }] });
  assert.deepEqual([outside.p.cx, outside.p.ok], [20, true]);
});

test('alongSegment offers both sides of a segment, the upper side first', () => {
  const c = alongSegment([0, 50], [200, 50], 20, 10, 4, [0.5]);
  assert.equal(c.length, 2);
  assert.ok(c[0][1] < 50 && c[1][1] > 50);
});

test('meanValuePoints finds every c, at the closed forms, and one function has two', () => {
  const want = {
    poly: [Math.sqrt(3)], cubic: [(3 - Math.sqrt(3)) / 2, (3 + Math.sqrt(3)) / 2],
    sin: [Math.acos(Math.sin(3) / 3)], exp: [2 * Math.log(2 * (Math.exp(1.5) - 1) / 3)],
  };
  assert.deepEqual(Object.keys(want).sort(), Object.keys(FNS).sort());
  for (const [key, cs] of Object.entries(want)) {
    const got = meanValuePoints(FNS[key]);
    assert.equal(got.length, cs.length, key);
    got.forEach((c, k) => assert.ok(Math.abs(c - cs[k]) < 1e-9, `${key}: ${c} vs ${cs[k]}`));
    for (const c of got) assert.ok(c > X_MIN && c < X_MAX, `${key}: c = ${c} is within reach of x`);
  }
});

test('each derivative is the derivative of its function', () => {
  for (const [key, F] of Object.entries(FNS)) {
    for (let x = 0.1; x < 3; x += 0.1) assert.ok(Math.abs((F.f(x + 1e-5) - F.f(x - 1e-5)) / 2e-5 - F.df(x)) < 1e-6, `${key} at ${x}`);
  }
});

test('the readout says how the slopes compare, and gives c away only where x is at it', () => {
  const below = readoutTeX('poly', 0.6);
  assert.match(below, /x = 0\.60\$: \$-0\.820/);
  assert.match(below, /\$0\.500\$/);
  assert.match(below, /Not equal: the slope at \$x\$ is too small/);
  assert.ok(!/1\.73|\bc\b/.test(below), 'no hint of c');
  assert.match(readoutTeX('poly', 2.5), /too large/);
  assert.match(readoutTeX('poly', 1.73), /Not equal/, 'close is not equal');
  const [c] = meanValuePoints(FNS.poly);
  assert.match(readoutTeX('poly', c, [c]), /approx 1\.732\$[\s\S]*Equal, so \$c = x\$ is a point the theorem promises\.$/);
  const [c1, c2] = meanValuePoints(FNS.cubic);
  assert.match(readoutTeX('cubic', c1, [c1]), /This curve has another\.$/);
  assert.match(readoutTeX('cubic', c2, [c1, c2]), /You have found both\.$/);
});

test('the opening picture does not mark c', () => {
  const s = scene(START.key, START.x, 640, 340);
  assert.equal(s.cPoints.length, 0);
  assert.equal(s.matched, false);
  assert.deepEqual(s.labels.filter((l) => l.ok).map((l) => l.id), ['x', 'a', 'b', 'slope', 'average']);
});

// The pixel sizes the figure meets: the page's 640 px figure, a narrower
// window, and phones, where css/figure.css keeps the board at least 270 px tall.
const SIZES = [[640, 340], [520, 276], [330, 270], [300, 270]];

// Every x the slider reaches and every point c, with each set of points c
// found that can go with it.
function* states(key, steps) {
  const cs = meanValuePoints(FNS[key]);
  const subsets = [[], ...cs.map((c) => [c]), ...(cs.length > 1 ? [cs] : [])];
  for (const found of subsets) {
    for (let i = 0; i <= steps; i++) yield { x: +(X_MIN + (X_MAX - X_MIN) * i / steps).toFixed(4), found };
    for (const c of found) yield { x: c, found };
  }
}

test('every label of w-mvt sits inside the frame, clear of other labels, tick numbers and lines, in every state', () => {
  const bad = [];
  for (const [w, h] of SIZES) {
    for (const key of Object.keys(FNS)) {
      for (const { x, found } of states(key, 280)) {
        const s = scene(key, x, w, h, { found }), at = `${w}x${h} ${key} x=${x.toFixed(3)} found ${found.length}`;
        for (const want of ['a', 'b', 'slope', 'average', s.matched ? 'xc' : 'x']) if (!s.labels.some((l) => l.id === want)) bad.push(`${at}: no label ${want}`);
        for (const l of s.labels) {
          if (!l.ok) bad.push(`${at}: ${l.id} has no clear place`);
          const b = l.box;
          if (b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h) bad.push(`${at}: ${l.id} leaves the frame`);
        }
        for (let p = 0; p < s.labels.length; p++) {
          for (let q = p + 1; q < s.labels.length; q++) if (boxesOverlap(s.labels[p].box, s.labels[q].box)) bad.push(`${at}: ${s.labels[p].id} overlaps ${s.labels[q].id}`);
          for (const t of s.tickLabels) if (boxesOverlap(s.labels[p].box, t.box)) bad.push(`${at}: ${s.labels[p].id} overlaps tick ${t.text}`);
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} problems`);
});

test('no line of w-mvt reaches a tick number, in every state', () => {
  const bad = [];
  for (const [w, h] of SIZES) {
    for (const key of Object.keys(FNS)) {
      for (const { x } of states(key, 56)) {
        const s = scene(key, x, w, h);
        for (const t of s.tickLabels) {
          for (const pl of [s.curve, s.average, s.slope, s.zero]) for (let j = 1; pl && j < pl.length; j++) if (segmentHitsBox(pl[j - 1], pl[j], t.box)) { bad.push(`${w}x${h} ${key} x=${x.toFixed(2)}: tick ${t.text}`); break; }
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} problems`);
});

test('every tick number sits inside the frame', () => {
  for (const [w, h] of SIZES) {
    for (const key of Object.keys(FNS)) {
      for (const t of scene(key, 1.2, w, h).tickLabels) {
        const b = t.box;
        assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, `${w}x${h} ${key}: tick ${t.text} leaves the frame`);
      }
    }
  }
});

const HOME = { x: [0, 3], y: [-1.6, 1.75] };
const near = (a, b) => [...a.x, ...a.y].every((v, i) => Math.abs(v - [...b.x, ...b.y][i]) < 1e-9);

test('clampView limits the zoom both ways and keeps the view on the drawing', () => {
  assert.ok(near(clampView(HOME, HOME), HOME));
  const deep = clampView({ x: [1, 1.001], y: [0, 0.001] }, HOME);
  assert.ok(Math.abs(zoomOf(deep, HOME) - MAX_ZOOM) < 1e-9);
  const wide = clampView({ x: [-50, 50], y: [-50, 50] }, HOME);
  assert.ok(Math.abs(zoomOf(wide, HOME) - MIN_ZOOM) < 1e-9);
  const gone = clampView({ x: [40, 43], y: [-1.6, 1.75] }, HOME);
  assert.ok(Math.abs((gone.x[1] - gone.x[0]) - 3) < 1e-9, 'panning keeps the scale');
  assert.ok(gone.x[0] <= 3, 'the drawing cannot be panned out of sight');
});

test('viewContaining moves a view only when the point is outside it, and keeps the scale', () => {
  const v = { x: [1, 1.5], y: [0, 0.5] };
  assert.equal(viewContaining(v, [1.2, 0.2]), v);
  const moved = viewContaining(v, [1.7, 0.2]);
  assert.ok(moved.x[0] < 1.7 && moved.x[1] > 1.7 && Math.abs(moved.x[1] - moved.x[0] - 0.5) < 1e-9);
  assert.deepEqual(moved.y, v.y);
});

test('viewOfBBox undoes the margins plotFrame adds', () => {
  const s = scene('poly', 1.2, 640, 340);
  assert.ok(near(viewOfBBox(s.bbox, 640, 340, PAD), homeView('poly')));
});

test('zoomed in or out, w-mvt keeps its lines in the plot, its tick numbers distinct and in frame, and drops a label with no clear place', () => {
  const bad = [];
  for (const [w, h] of SIZES) {
    for (const key of Object.keys(FNS)) {
      const home = homeView(key);
      for (const zoom of [MIN_ZOOM, 1.7, 5, MAX_ZOOM]) {
        for (let i = 0; i <= 14; i++) {
          const a = X_MIN + (X_MAX - X_MIN) * i / 14, fa = FNS[key].f(a);
          const rx = (home.x[1] - home.x[0]) / zoom / 2, ry = (home.y[1] - home.y[0]) / zoom / 2;
          const s = scene(key, a, w, h, { view: clampView({ x: [a - rx, a + rx], y: [fa - ry, fa + ry] }, home), found: meanValuePoints(FNS[key]) });
          const at = `${w}x${h} ${key} zoom ${zoom} x=${a.toFixed(2)}`;
          const inside = ([x, y]) => x >= s.plot.x - 0.01 && y >= s.plot.y - 0.01 && x <= s.plot.x + s.plot.w + 0.01 && y <= s.plot.y + s.plot.h + 0.01;
          for (const seg of [s.average, s.slope]) if (seg && !seg.every(inside)) bad.push(`${at}: a line leaves the plot`);
          if (!s.inPlot(s.point)) bad.push(`${at}: x is out of view`);
          for (const axis of ['x', 'y']) {
            const texts = s.tickLabels.filter((t) => t.axis === axis).map((t) => t.text);
            if (texts.length < 2 || new Set(texts).size !== texts.length) bad.push(`${at}: ${axis} ticks ${texts.join(' ')}`);
          }
          for (const { box: b, text } of s.tickLabels) if (b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h) bad.push(`${at}: tick ${text} leaves the frame`);
          const shown = s.labels.filter((l) => l.ok);
          for (const l of shown) if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h) bad.push(`${at}: ${l.id} leaves the frame`);
          for (let p = 0; p < shown.length; p++) for (let q = p + 1; q < shown.length; q++) if (boxesOverlap(shown[p].box, shown[q].box)) bad.push(`${at}: ${shown[p].id} overlaps ${shown[q].id}`);
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} problems`);
});

test('a label goes with what it names when that is out of view', () => {
  const s = scene('poly', 0.2, 640, 340, { view: { x: [0.1, 0.4], y: [-0.5, 0] }, found: meanValuePoints(FNS.poly) });
  for (const id of ['a', 'b', 'c1']) assert.ok(!s.labels.some((l) => l.id === id), id);
  assert.ok(s.labels.some((l) => l.id === 'x'));
});

test('tournament-paths: the mean over every tournament is n!/2^(n−1), the counts are odd, and the largest is the bound the bins use', () => {
  for (const n of [3, 4, 5]) {
    const m = (n * (n - 1)) / 2, counts = [];
    for (let code = 0; code < 1 << m; code++) {
      let k = 0;
      const t = tournament(n, () => ((code >> k++) & 1) === 1);
      assert.equal(new Set(t.path).size, n);
      for (let i = 1; i < n; i++) assert.ok(t.beats[t.path[i - 1]][t.path[i]], 'the marked path follows the edges');
      counts.push(t.count);
    }
    assert.equal(counts.reduce((a, b) => a + b, 0) / counts.length, meanCount(n));
    assert.ok(counts.every((c) => c % 2 === 1));
    assert.equal(Math.max(...counts), MOST[n]);
  }
});

test('tournament-paths: every possible count falls strictly inside a bin', () => {
  for (const n of Object.keys(MOST).map(Number)) {
    const edges = binEdges(n);
    assert.ok(edges[0] === 0 && edges[edges.length - 1] > MOST[n] && edges.length <= 36);
    assert.ok(edges.every((e) => e % 2 === 0));
  }
});

test('dirichlet-half-planes: the verdicts are the known half-planes, edges included', () => {
  const at = (key, ...sigmas) => sigmas.map((s) => verdict(key, s)).join(' ');
  assert.equal(at('eta', 0, 0.05, 1, 1.05), 'diverges conditional conditional absolute');
  assert.equal(at('zeta', 0.95, 1, 1.05), 'diverges diverges absolute');
  assert.equal(at('root', 0.5, 0.55, 1.5, 1.55), 'diverges conditional conditional absolute');
  assert.deepEqual(planeAt(planeX(0.35), planeY(-2.5)), { sigma: 0.35, t: -2.5 });
});

test('dirichlet-half-planes: the partial sums reach the known values, and rows cover every term count', () => {
  const end = (key, sigma, t) => partialSums(key, sigma, t).at(-1);
  const eta2 = end('eta', 2, 0), zeta2 = end('zeta', 2, 0), log2 = end('eta', 1, 0);
  for (const [row, value] of [[eta2, Math.PI ** 2 / 12], [log2, Math.LN2]]) assert.ok(row.lo <= value && value <= row.hi && row.hi - row.lo < 2e-5);
  assert.ok(Math.abs(zeta2.size - Math.PI ** 2 / 6) < 2 / TERMS && zeta2.size === zeta2.hi);
  const shifted = end('root', 1.5, 3), plain = end('eta', 1, 3);
  assert.ok(Math.abs(shifted.lo - plain.lo) < 1e-9, 'the third series is the first moved right by 1/2');
  for (const key of Object.keys(SERIES)) {
    const rows = partialSums(key, 0.5, 2);
    assert.ok(rows.every((r, i) => !i || (r.n > rows[i - 1].n && r.lo <= rows[i - 1].hi && r.hi >= rows[i - 1].lo)), `${key}: a gap between rows`);
  }
});

test('sato-tate-moments: a_p counts points, and the averages go where the limits say', () => {
  for (const { a, b } of Object.values(CURVES)) for (const p of [5, 7, 11, 13, 101]) {
    let points = 1; // the point at infinity
    for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((((y * y - x * x * x - a * x - b) % p) + p) % p === 0) points++;
    assert.equal(trace(a, b, p), p + 1 - points);
  }
  assert.equal(staysAway('plain'), '');
  for (const key of ['gauss', 'cube']) assert.equal(staysAway(key), '4,8');
  for (const key of Object.keys(CURVES)) {
    const { means } = averages(key, BOUNDS.at(-1));
    for (const n of DEGREES) assert.ok(Math.abs(means[n - 1] - limit(key, n)) < 0.07, `${key} n=${n}: ${means[n - 1]}`);
  }
});

test('bell-samples: the exact values, the largest singlet value, and samples that scatter as the spread says', () => {
  assert.equal(TABLES.length, 8);
  const [tables, within, best] = SOURCES.map((s) => combine(s.means));
  assert.equal(tables, 2);
  assert.ok(Math.abs(within - (Math.SQRT2 + Math.sqrt(3) / 2 - 1 / 2)) < 1e-12 && within < 2);
  assert.ok(Math.abs(best - 2 * Math.SQRT2) < 1e-12);
  let most = 0;
  for (let a = 0; a < 360; a += 15) for (let b = 0; b < 360; b += 15) for (let c = 0; c < 360; c += 15) most = Math.max(most, Math.abs(combine(singlet([0, a, b, c]))));
  assert.ok(Math.abs(most - best) < 1e-12, `a singlet setting gives ${most}`);
  assert.equal(crossing(estimates(PAIRS[BELL_START.step], BELL_START.seed)), 'tables,within,best');
  SOURCES.forEach((source, k) => {
    for (const n of PAIRS) {
      const runs = estimates(n, BELL_START.seed)[k], sd = spread(source, n), exact = combine(source.means);
      const mean = runs.reduce((x, y) => x + y, 0) / RUNS, rms = Math.sqrt(runs.reduce((x, y) => x + (y - exact) ** 2, 0) / RUNS);
      assert.ok(Math.abs(mean - exact) < (4 * sd) / Math.sqrt(RUNS), `${source.key} n=${n}: mean ${mean}`);
      assert.ok(rms > 0.55 * sd && rms < 1.45 * sd, `${source.key} n=${n}: rms ${rms} against ${sd}`);
      if (n === 1600) assert.equal(runs.some((s) => s > 2), source.key !== 'within');
    }
  });
});

test('delta-bumps: test functions, pairings that tend to φ(0), every goal, and the name in frame and clear', () => {
  const phis = /** @type {(keyof typeof PHIS)[]} */ (Object.keys(PHIS)), states = phis.flatMap((phi) => Array.from({ length: DELTA_K + 1 }, (_, k) => ({ phi, k })));
  for (const phi of phis) {
    assert.equal(PHIS[phi].f(-1.2), 0); assert.equal(PHIS[phi].f(1.3), 0);
    for (let k = 1; k <= DELTA_K; k++) assert.ok(gap({ phi, k }) <= gap({ phi, k: k - 1 }), `${phi} k=${k}`);
  }
  assert.ok(Math.abs(pairing({ phi: 'mid', k: 5 }) - 1) < 1e-3 && gap({ phi: 'mid', k: 5 }) > 1e-5);
  for (const s of states) for (const [w, h] of [[640, 260], [330, 420]]) for (const l of deltaScene(s, w, h).labels) assert.ok(l.ok, `${s.phi} k=${s.k} ${w}px: ${l.id}`);
  for (const g of DELTA_GOALS) assert.equal(states.some((s) => g.check(s) === true), !g.impossible, g.goal);
});

test('cauchy-bound: the bound never falls below the true value, every goal, and names in frame and clear at every radius', () => {
  const states = /** @type {(keyof typeof CAUCHY_FNS)[]} */ (Object.keys(CAUCHY_FNS)).flatMap((fn) => Array.from({ length: K_MAX + 1 }, (_, k) => ({ fn, k })));
  for (const s of states) {
    assert.ok(bound(s) >= CAUCHY_FNS[s.fn].slope, `${s.fn} k=${s.k}`);
    for (const [w, h] of [[640, 300], [330, 270]]) for (const l of cauchyScene(s, w, h).labels) assert.ok(l.ok, `${s.fn} k=${s.k} ${w}px: ${l.id}`);
  }
  // The maxima of |1 + z/4| and |sin z| over the circle, against a sample of it.
  for (const r of [1, 2, 4]) {
    let lin = 0, sin = 0;
    for (let i = 0; i < 720; i++) { const x = r * Math.cos(i * Math.PI / 360), y = r * Math.sin(i * Math.PI / 360); lin = Math.max(lin, Math.hypot(1 + x / 4, y / 4)); sin = Math.max(sin, Math.hypot(Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y))); }
    assert.ok(Math.abs(lin - CAUCHY_FNS.lin.max(r)) < 1e-9 && Math.abs(sin - CAUCHY_FNS.sin.max(r)) < 1e-9, `r=${r}`);
  }
  assert.equal(radius({ fn: 'two', k: 5 }), 32);
  for (const g of CAUCHY_GOALS) assert.equal(states.some((s) => g.check(s) === true), !g.impossible, g.goal);
});

test('power-tails: the integrals against sums, every goal, and both names in frame and clear at every setting', () => {
  const states = PLACES.flatMap(([on]) => POWERS.map(([a]) => ({ on, a })));
  for (const s of states) {
    for (const p of [1, 2]) {
      // With x = e^t the interval becomes a half-line and the integrand e^(ct), so the sum converges fast or not at all.
      const c = (s.on === 'near' ? -1 : 1) * (1 - s.a * p), n = 60000, step = 0.002;
      let sum = 0;
      for (let i = 0; i < n; i++) sum += Math.exp(c * (i + 0.5) * step) * step;
      const exact = integral(s, p);
      if (exact < Infinity) assert.ok(Math.abs(sum - exact) < 1e-3, `${s.on} a=${s.a} p=${p}: ${sum}`);
      else assert.ok(sum > 100, `${s.on} a=${s.a} p=${p}: ${sum}`);
    }
    for (const [w, h] of [[640, 300], [330, 270]]) {
      const sc = powerScene(s, w, h);
      assert.equal(sc.labels.length, POWER_MARKS.length);
      for (const l of sc.labels) assert.ok(l.ok, `${s.on} a=${s.a} ${w}px: ${l.id}`);
    }
  }
  for (const g of POWER_GOALS) assert.equal(states.some((s) => g.check(s) === true), !g.impossible, g.goal);
});
