#!/usr/bin/env node
// ABOUTME: Unit tests for the figure modules' pure parts (js/figures/layout.mjs and the mean value theorem's scene),
// ABOUTME: run without a browser: ticks, clipping, label placement, and every label of w-mvt in frame and clear.
//
// The label sweep uses the scene's own estimated label sizes, the ones the
// static form is drawn with; the browser test (test-browser-smoke.mjs,
// real-analysis) checks the live figure with the sizes Firefox measures.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { niceStep, tickValues, clipLine, boxesOverlap, segmentHitsBox, placeLabels, aroundPoint, alongSegment } from '../js/figures/layout.mjs';
import { FNS, A_MIN, A_MAX, meanValuePoint, secantSlope, scene, readoutTeX } from '../js/figures/mean-value-theorem-scene.mjs';

test('niceStep picks 1, 2 or 5 times a power of ten with at least the asked spacing', () => {
  assert.equal(niceStep(3.5, 640, 70), 0.5);
  assert.equal(niceStep(3.5, 330, 70), 1);
  assert.equal(niceStep(5.4, 340, 40), 1);
  assert.equal(niceStep(3.2, 340, 40), 0.5);
  assert.equal(niceStep(200, 500, 50), 20);
});

test('tickValues lists the multiples of the step inside the range, without zero and without -0', () => {
  assert.deepEqual(tickValues(-0.3, 3.2, 0.5), [0.5, 1, 1.5, 2, 2.5, 3]);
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
    frame,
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
  const stuck = placeLabels({ frame, lines: [], boxes: [], labels: [{ id: 'x', w: 300, h: 14, candidates: [[100, 50]] }] });
  assert.equal(stuck.x.ok, false);
});

test('alongSegment offers both sides of a segment, the upper side first', () => {
  const c = alongSegment([0, 50], [200, 50], 20, 10, 4, [0.5]);
  assert.equal(c.length, 2);
  assert.ok(c[0][1] < 50 && c[1][1] > 50);
});

test('the mean value point matches the closed forms to the scan resolution', () => {
  const step = 3 / 400;
  assert.ok(Math.abs(meanValuePoint(FNS.sin) - Math.acos(Math.sin(3) / 3)) <= step);
  assert.ok(Math.abs(meanValuePoint(FNS.poly) - Math.sqrt(3)) <= step);
  assert.ok(Math.abs(meanValuePoint(FNS.exp) - 2 * Math.log(2 * (Math.exp(1.5) - 1) / 3)) <= step);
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
// window, and phones, where css/figure.css keeps the board at least 230 px tall.
const SIZES = [[640, 340], [480, 255], [330, 230], [300, 230]];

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
