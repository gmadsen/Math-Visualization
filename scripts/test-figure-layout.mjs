#!/usr/bin/env node
// ABOUTME: Unit tests for the figure modules' pure parts (js/figures/layout.mjs and the mean value theorem's scene),
// ABOUTME: run without a browser: ticks, clipping, label placement, and every label of w-mvt in frame and clear.
//
// The label sweep uses the scene's own estimated label sizes, the ones the
// static form is drawn with; the browser test (test-browser-smoke.mjs,
// real-analysis) checks the live figure with the sizes Firefox measures.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { niceStep, tickValues, clipLine, clipSegment, boxesOverlap, segmentHitsBox, placeLabels, aroundPoint, alongSegment, plotFrame, clampView, viewContaining, viewOfBBox, zoomOf, MAX_ZOOM, MIN_ZOOM } from '../js/figures/layout.mjs';
import { FNS, A_MIN, A_MAX, PAD, homeView, meanValuePoint, secantSlope, scene, readoutTeX } from '../js/figures/mean-value-theorem-scene.mjs';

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

test('the mean value point matches the closed forms', () => {
  assert.ok(Math.abs(meanValuePoint(FNS.sin) - Math.acos(Math.sin(3) / 3)) < 1e-9);
  assert.ok(Math.abs(meanValuePoint(FNS.poly) - Math.sqrt(3)) < 1e-9);
  assert.ok(Math.abs(meanValuePoint(FNS.exp) - 2 * Math.log(2 * (Math.exp(1.5) - 1) / 3)) < 1e-9);
  assert.ok(Math.abs(secantSlope(FNS.poly) - 0.5) < 1e-12);
});

test('the readout states the function, both slopes and c', () => {
  const t = readoutTeX('poly', 1.2);
  assert.match(t, /f'\(x\) = \\tfrac\{x\^2\}\{2\} - 1/);
  assert.match(t, /a = 1\.20/);
  assert.match(t, /f'\(a\) = -0\.2800/);
  assert.match(t, /= 0\.5000/);
  assert.match(t, /c \\approx 1\.73/);
  assert.ok(!/\$[^$]*\$\$/.test(t), 'no empty formula');
});

// The pixel sizes the figure meets: the page's 640 px figure, a narrower
// window, and phones, where css/figure.css keeps the board at least 270 px tall.
const SIZES = [[640, 340], [520, 276], [330, 270], [300, 270]];

test('every label of w-mvt sits inside the frame, clear of other labels, tick numbers and lines, for every a', () => {
  const bad = [];
  for (const [w, h] of SIZES) {
    for (const key of Object.keys(FNS)) {
      for (let i = 0; i <= 280; i++) {
        const a = +(A_MIN + (A_MAX - A_MIN) * i / 280).toFixed(4);
        const s = scene(key, a, w, h);
        for (const l of s.labels) {
          if (!l.ok) bad.push(`${w}x${h} ${key} a=${a}: ${l.id} has no clear place`);
          const b = l.box;
          if (b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h) bad.push(`${w}x${h} ${key} a=${a}: ${l.id} leaves the frame`);
        }
        for (let p = 0; p < s.labels.length; p++) {
          for (let q = p + 1; q < s.labels.length; q++) {
            if (boxesOverlap(s.labels[p].box, s.labels[q].box)) bad.push(`${w}x${h} ${key} a=${a}: ${s.labels[p].id} overlaps ${s.labels[q].id}`);
          }
          for (const t of s.tickLabels) {
            if (boxesOverlap(s.labels[p].box, t.box)) bad.push(`${w}x${h} ${key} a=${a}: ${s.labels[p].id} overlaps tick ${t.text}`);
          }
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} problems`);
});

test('no line of w-mvt reaches a tick number, for every a', () => {
  const bad = [];
  for (const [w, h] of SIZES) {
    for (const key of Object.keys(FNS)) {
      for (let i = 0; i <= 56; i++) {
        const a = A_MIN + (A_MAX - A_MIN) * i / 56, s = scene(key, a, w, h);
        const lines = [s.curve, s.secant, ...(s.tangent ? [s.tangent] : []), ...(s.cTangent ? [s.cTangent] : []), ...(s.zero ? [s.zero] : [])];
        for (const t of s.tickLabels) {
          for (const pl of lines) for (let j = 1; j < pl.length; j++) if (segmentHitsBox(pl[j - 1], pl[j], t.box)) { bad.push(`${w}x${h} ${key} a=${a.toFixed(2)}: tick ${t.text}`); break; }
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
          const a = A_MIN + (A_MAX - A_MIN) * i / 14, fa = FNS[key].f(a);
          const rx = (home.x[1] - home.x[0]) / zoom / 2, ry = (home.y[1] - home.y[0]) / zoom / 2;
          const s = scene(key, a, w, h, undefined, clampView({ x: [a - rx, a + rx], y: [fa - ry, fa + ry] }, home));
          const at = `${w}x${h} ${key} zoom ${zoom} a=${a.toFixed(2)}`;
          const inside = ([x, y]) => x >= s.plot.x - 0.01 && y >= s.plot.y - 0.01 && x <= s.plot.x + s.plot.w + 0.01 && y <= s.plot.y + s.plot.h + 0.01;
          for (const seg of [s.secant, s.tangent, s.cTangent]) if (seg && !seg.every(inside)) bad.push(`${at}: a line leaves the plot`);
          if (!s.inPlot(s.point)) bad.push(`${at}: a is out of view`);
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
  const s = scene('poly', 0.2, 640, 340, undefined, { x: [0.1, 0.4], y: [-0.5, 0] });
  assert.ok(!s.labels.some((l) => l.id === 'c'));
  assert.ok(s.labels.some((l) => l.id === 'a'));
});

test('the readout gives a third decimal of a only when a has one', () => {
  assert.match(readoutTeX('poly', 1.234), /a = 1\.234/);
  assert.match(readoutTeX('poly', 1.2), /a = 1\.20\$/);
});
