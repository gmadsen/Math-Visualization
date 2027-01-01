#!/usr/bin/env node
// ABOUTME: Unit tests for js/figures/drag.mjs (frame batching, final-position flush on pointerup, pointercancel &
// ABOUTME: lostpointercapture cleanup, multi-pointer isolation) and scripts/lib/redraw-latency.mjs.

import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { JSDOM } from 'jsdom';
import { createFrameBatcher, dragAcross, dragPoints } from '../js/figures/drag.mjs';
import { formatLatencyMarkdown, percentile, summarizeDurations, summarizeLatencyReport } from './lib/redraw-latency.mjs';

let dom;
let rafQueue;
let nextRafId;
let origRaf;
let origCancelRaf;

function flushFrames() {
  const pending = [...rafQueue.entries()];
  rafQueue.clear();
  for (const [, cb] of pending) cb(16);
}

function makePointer(type, init = {}) {
  const ev = new dom.window.Event(type, { bubbles: true, cancelable: true });
  Object.assign(ev, {
    isPrimary: true,
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
    shiftKey: false,
    ctrlKey: false,
    clientX: 0,
    clientY: 0,
    ...init,
  });
  return ev;
}

function makeHost(left = 100, top = 50) {
  const host = dom.window.document.createElement('div');
  dom.window.document.body.appendChild(host);
  host.getBoundingClientRect = () => ({ left, top, width: 400, height: 300, right: left + 400, bottom: top + 300 });
  const captured = new Set();
  host.setPointerCapture = (id) => captured.add(id);
  host.hasPointerCapture = (id) => captured.has(id);
  host.releasePointerCapture = (id) => captured.delete(id);
  host._captured = captured;
  return host;
}

beforeEach(() => {
  dom = new JSDOM('<!doctype html><html><body></body></html>');
  rafQueue = new Map();
  nextRafId = 1;
  origRaf = globalThis.requestAnimationFrame;
  origCancelRaf = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (cb) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    rafQueue.delete(id);
  };
});

afterEach(() => {
  globalThis.requestAnimationFrame = origRaf;
  globalThis.cancelAnimationFrame = origCancelRaf;
  dom.window.close();
});

test('createFrameBatcher coalesces rapid updates, preserves falsy 0, flushes once, and cancels cleanly', () => {
  const seen = [];
  const batch = createFrameBatcher((v) => seen.push(v));

  batch.schedule(10);
  batch.schedule(20);
  batch.schedule(0);
  assert.equal(seen.length, 0);
  assert.equal(rafQueue.size, 1);
  assert.equal(batch.isPending(), true);

  flushFrames();
  assert.deepEqual(seen, [0], 'falsy final value 0 must be preserved');
  assert.equal(batch.isPending(), false);

  batch.schedule(42);
  batch.schedule(99);
  batch.flush();
  assert.deepEqual(seen, [0, 99], 'flush commits final queued value synchronously');
  assert.equal(rafQueue.size, 0, 'flush cancels pending rAF');
  flushFrames();
  assert.deepEqual(seen, [0, 99], 'no duplicate callback after flush');

  batch.schedule(123);
  batch.cancel();
  assert.equal(rafQueue.size, 0);
  assert.equal(batch.isPending(), false);
  flushFrames();
  assert.deepEqual(seen, [0, 99], 'cancel discards pending value without committing');
});

test('dragAcross batches rapid pointermoves to one update per frame and preserves final position on pointerup', () => {
  const host = makeHost(100, 50);
  let pos = 50;
  const moves = [];
  let grabs = 0;
  dragAcross(host, {
    handleAt: () => pos,
    moveTo: (px) => { pos = px; moves.push(px); },
    grab: () => { grabs++; },
  });

  // Press directly on handle (clientX = 154 => local x = 54, offset = +4 within ON_HANDLE=12)
  host.dispatchEvent(makePointer('pointerdown', { clientX: 154 }));
  assert.equal(grabs, 1);
  assert.deepEqual(moves, [50], 'pressing within ON_HANDLE preserves offset');

  // Burst 10 rapid moves inside a single frame
  for (let i = 1; i <= 10; i++) {
    host.dispatchEvent(makePointer('pointermove', { clientX: 154 + i * 5 }));
  }
  assert.deepEqual(moves, [50], 'pointermoves are batched until animation frame');
  assert.equal(rafQueue.size, 1);

  flushFrames();
  assert.deepEqual(moves, [50, 100], 'frame delivers exact last pointermove position (offset preserved)');

  // Move again and release in the SAME frame (synthetic pointerup at clientX = 0 must NOT corrupt position)
  host.dispatchEvent(makePointer('pointermove', { clientX: 234 })); // target = 130
  host.dispatchEvent(makePointer('pointermove', { clientX: 104 })); // target = 0 (falsy!)
  host.dispatchEvent(makePointer('pointerup', { clientX: 0 }));
  assert.deepEqual(moves, [50, 100, 0], 'pointerup flushes final queued position synchronously');
  assert.equal(rafQueue.size, 0, 'pointerup cancels pending rAF');
  flushFrames();
  assert.deepEqual(moves, [50, 100, 0], 'no extra callback after pointerup');

  // Subsequent pointermove after pointerup is ignored
  host.dispatchEvent(makePointer('pointermove', { clientX: 300 }));
  flushFrames();
  assert.deepEqual(moves, [50, 100, 0], 'no active drag after pointerup');
});

test('dragAcross leaves no active drag after pointercancel, lostpointercapture, or second-finger pinch', () => {
  for (const abortType of ['pointercancel', 'lostpointercapture']) {
    const host = makeHost(0, 0);
    let pos = 10;
    const moves = [];
    dragAcross(host, {
      handleAt: () => pos,
      moveTo: (px) => { pos = px; moves.push(px); },
      grab: () => {},
    });

    host.dispatchEvent(makePointer('pointerdown', { pointerId: 7, clientX: 80 }));
    assert.deepEqual(moves, [80]);
    host.dispatchEvent(makePointer('pointermove', { pointerId: 7, clientX: 140 }));
    assert.equal(rafQueue.size, 1);

    // Non-matching pointerId must NOT abort active drag
    host.dispatchEvent(makePointer(abortType, { pointerId: 99 }));
    assert.equal(rafQueue.size, 1, `${abortType} for another pointer must not cancel active drag`);

    // Matching pointerId cancels pending frame and clears drag + capture
    host.dispatchEvent(makePointer(abortType, { pointerId: 7 }));
    assert.equal(rafQueue.size, 0, `${abortType} must cancel queued rAF`);
    assert.equal(host._captured.has(7), false, `${abortType} releases capture`);
    flushFrames();
    assert.deepEqual(moves, [80], `${abortType} discards unrendered pending move`);

    // Further moves do nothing until a fresh pointerdown
    host.dispatchEvent(makePointer('pointermove', { pointerId: 7, clientX: 220 }));
    flushFrames();
    assert.deepEqual(moves, [80], `post-${abortType} pointermove must be ignored`);

    // Fresh drag works cleanly
    host.dispatchEvent(makePointer('pointerdown', { pointerId: 8, clientX: 120 }));
    assert.deepEqual(moves, [80, 120]);
  }

  // Second finger (pinch) cancels dragAcross cleanly
  const host = makeHost(0, 0);
  const moves = [];
  dragAcross(host, { handleAt: () => 0, moveTo: (px) => moves.push(px), grab: () => {} });
  host.dispatchEvent(makePointer('pointerdown', { pointerId: 1, isPrimary: true, clientX: 40 }));
  host.dispatchEvent(makePointer('pointermove', { pointerId: 1, isPrimary: true, clientX: 90 }));
  host.dispatchEvent(makePointer('pointerdown', { pointerId: 2, isPrimary: false, clientX: 120 }));
  assert.equal(rafQueue.size, 0, 'second finger cancels pending rAF');
  flushFrames();
  host.dispatchEvent(makePointer('pointermove', { pointerId: 1, isPrimary: true, clientX: 200 }));
  flushFrames();
  assert.deepEqual(moves, [40], 'pinch leaves no active drag');
});

test('dragPoints batches updates, preserves final coordinates on release, and clears on cancel/buttons=0', () => {
  const host = makeHost(20, 30);
  const pts = { A: [100, 100], B: [250, 120] };
  const calls = [];
  const grabbed = [];
  dragPoints(host, {
    pick: ([x, y], reach) => {
      for (const [id, [px, py]] of Object.entries(pts)) {
        if (Math.hypot(x - px, y - py) <= reach) return id;
      }
      return null;
    },
    at: (id) => pts[id],
    inPlot: () => true,
    moveTo: (id, p) => { pts[id] = p; calls.push([id, p]); },
    grab: (id) => grabbed.push(id),
  });

  // Press 4px right, 2px down from A (local [104, 102] => client [124, 132])
  host.dispatchEvent(makePointer('pointerdown', { pointerId: 3, clientX: 124, clientY: 132 }));
  assert.deepEqual(grabbed, ['A']);
  assert.equal(calls.length, 0);

  // Rapid burst of moves inside one frame
  host.dispatchEvent(makePointer('pointermove', { pointerId: 3, clientX: 134, clientY: 142 }));
  host.dispatchEvent(makePointer('pointermove', { pointerId: 3, clientX: 154, clientY: 162 }));
  host.dispatchEvent(makePointer('pointermove', { pointerId: 3, clientX: 174, clientY: 182 }));
  assert.equal(calls.length, 0);
  assert.equal(rafQueue.size, 1);

  // Unrelated secondary pointerup must NOT end primary drag
  host.dispatchEvent(makePointer('pointerup', { pointerId: 9, isPrimary: false }));
  assert.equal(rafQueue.size, 1);

  // Primary pointerup flushes exact final position [150, 150] (client [174, 182] - host [20, 30] - off [4, 2])
  host.dispatchEvent(makePointer('pointerup', { pointerId: 3, clientX: 0, clientY: 0 }));
  assert.deepEqual(calls, [['A', [150, 150]]]);
  assert.equal(rafQueue.size, 0);

  // Pointercancel clears drag and pending rAF without applying unrendered move
  host.dispatchEvent(makePointer('pointerdown', { pointerId: 4, clientX: 270, clientY: 150 })); // hits B [250, 120]
  host.dispatchEvent(makePointer('pointermove', { pointerId: 4, clientX: 300, clientY: 180 }));
  host.dispatchEvent(makePointer('pointercancel', { pointerId: 4 }));
  assert.equal(rafQueue.size, 0);
  flushFrames();
  host.dispatchEvent(makePointer('pointermove', { pointerId: 4, clientX: 340, clientY: 200 }));
  flushFrames();
  assert.deepEqual(calls, [['A', [150, 150]]], 'pointercancel leaves no active drag in dragPoints');

  // buttons === 0 flushes last held position and ends drag cleanly
  host.dispatchEvent(makePointer('pointerdown', { pointerId: 5, clientX: 270, clientY: 150 }));
  host.dispatchEvent(makePointer('pointermove', { pointerId: 5, clientX: 280, clientY: 160, buttons: 1 }));
  host.dispatchEvent(makePointer('pointermove', { pointerId: 5, clientX: 390, clientY: 290, buttons: 0 }));
  assert.deepEqual(calls, [['A', [150, 150]], ['B', [260, 130]]], 'buttons=0 flushes last held move and ignores unpressed coords');
  assert.equal(host._captured.has(5), false);
  host.dispatchEvent(makePointer('pointermove', { pointerId: 5, clientX: 400, clientY: 300, buttons: 1 }));
  flushFrames();
  assert.deepEqual(calls, [['A', [150, 150]], ['B', [260, 130]]], 'no active drag remains after buttons=0');
});

test('redraw-latency summarizes percentiles by input type, checks budgets, and flags pointercancel failures', () => {
  assert.equal(percentile([], 0.95), 0);
  assert.equal(percentile([10, 20, 30, 40, 50], 0.5), 30);
  assert.equal(percentile([10, 20, 30, 40, 50], 0.95), 50);

  const empty = summarizeDurations([-5, NaN]);
  assert.equal(empty.count, 0);

  const samples = [
    { inputType: 'pointer-drag', page: 'real-analysis', widgetId: 'w-mvt', ms: 12 },
    { inputType: 'pointer-drag', page: 'real-analysis', widgetId: 'w-mvt', ms: 18 },
    { inputType: 'pointer-drag', page: 'linear-algebra', widgetId: 'w-lin', ms: 44 },
    { inputType: 'slider', page: 'real-analysis', widgetId: 'w-mvt', ms: 15 },
    { inputType: 'keyboard', page: 'linear-algebra', widgetId: 'w-lin', ms: 9 },
  ];
  const passReport = summarizeLatencyReport(samples, {
    pointerCancelChecks: [{ page: 'real-analysis', widgetId: 'w-mvt', ok: true, detail: 'no mutation after pointercancel' }],
    maxP95Ms: 50,
  });
  assert.equal(passReport.totalSamples, 5);
  assert.deepEqual(Object.keys(passReport.byInputType), ['pointer-drag', 'slider', 'keyboard']);
  assert.equal(passReport.byInputType['pointer-drag'].p50, 18);
  assert.equal(passReport.byInputType['pointer-drag'].p95, 44);
  assert.deepEqual(passReport.failures, []);

  const failReport = summarizeLatencyReport(samples, {
    pointerCancelChecks: [{ page: 'linear-algebra', widgetId: 'w-lin', ok: false, detail: 'board mutated' }],
    maxP95Ms: 30,
  });
  assert.equal(failReport.failures.length, 2);
  assert.match(failReport.failures[0], /pointer-drag p95 redraw latency 44\.0 ms exceeds budget 30\.0 ms/);
  assert.match(failReport.failures[1], /linear-algebra #w-lin: pointercancel left an active drag/);

  const md = formatLatencyMarkdown(failReport);
  assert.match(md, /\| `pointer-drag` \| 3 \|/);
  assert.match(md, /FAIL `linear-algebra` `#w-lin`/);
  assert.match(md, /## Failures/);
});

test('iPadOS Safari touch quirks: dragAcross and dragPoints survive buttons=0, lostpointercapture, and prevent touchmove scroll', () => {
  // 1. dragAcross: touch pointermove with buttons=0 + mid-drag lostpointercapture must NOT stop after one nudge
  const host = makeHost(0, 0);
  let pos = 50;
  const moves = [];
  dragAcross(host, {
    handleAt: () => pos,
    moveTo: (px) => { pos = px; moves.push(px); },
    grab: () => {},
  });

  host.dispatchEvent(makePointer('pointerdown', { pointerId: 11, pointerType: 'touch', clientX: 50 }));
  assert.equal(host.dataset.dragging, '1', 'active touch drag sets data-dragging');

  // Touchmove while dragging must call preventDefault() so iPadOS Safari cannot scroll-hijack
  const tm = new dom.window.Event('touchmove', { bubbles: true, cancelable: true });
  tm.touches = [{ clientX: 70, clientY: 120 }];
  host.dispatchEvent(tm);
  assert.equal(tm.defaultPrevented, true, 'single-finger touchmove during dragAcross is default-prevented');

  // First nudge with WebKit touch quirk buttons === 0
  dom.window.dispatchEvent(makePointer('pointermove', { pointerId: 11, pointerType: 'touch', buttons: 0, clientX: 75 }));
  flushFrames();
  assert.deepEqual(moves, [50, 75], 'touch buttons=0 must not terminate dragAcross');

  // Safari drops element pointer capture mid-drag (e.g. after focus shift or redraw)
  host.dispatchEvent(makePointer('lostpointercapture', { pointerId: 11, pointerType: 'touch' }));
  assert.equal(host.dataset.dragging, '1', 'touch drag survives lostpointercapture via window listeners');

  // Continued dragging via window keeps moving smoothly across multiple nudges
  dom.window.dispatchEvent(makePointer('pointermove', { pointerId: 11, pointerType: 'touch', buttons: 0, clientX: 140 }));
  flushFrames();
  dom.window.dispatchEvent(makePointer('pointermove', { pointerId: 11, pointerType: 'touch', buttons: 0, clientX: 210 }));
  dom.window.dispatchEvent(makePointer('pointerup', { pointerId: 11, pointerType: 'touch', clientX: 210 }));
  assert.deepEqual(moves, [50, 75, 140, 210], 'dragAcross tracks full touch gesture after lostpointercapture');
  assert.equal(host.dataset.dragging, undefined, 'data-dragging cleared on pointerup');

  // 2. dragPoints: same iPadOS Safari quirks + wide touch reach (30px off-center) + pointercancel cleanup
  const host2 = makeHost(0, 0);
  const pts = { A: [100, 100] };
  const pCalls = [];
  dragPoints(host2, {
    pick: ([x, y], reach) => (Math.hypot(x - pts.A[0], y - pts.A[1]) <= reach ? 'A' : null),
    at: (id) => pts[id],
    inPlot: () => true,
    moveTo: (id, p) => { pts[id] = p; pCalls.push([id, p]); },
    grab: () => {},
  });

  // Touch 30px away from small 6px handle (within TOUCH_REACH=34)
  host2.dispatchEvent(makePointer('pointerdown', { pointerId: 21, pointerType: 'touch', clientX: 130, clientY: 100 }));
  assert.equal(host2.dataset.dragging, '1', 'touch within 30px grabs handle and sets data-dragging');

  const tm2 = new dom.window.Event('touchmove', { bubbles: true, cancelable: true });
  tm2.touches = [{ clientX: 140, clientY: 140 }];
  dom.window.dispatchEvent(tm2);
  assert.equal(tm2.defaultPrevented, true, 'single-finger touchmove during dragPoints is default-prevented');

  // WebKit touch buttons=0 + mid-drag lostpointercapture
  dom.window.dispatchEvent(makePointer('pointermove', { pointerId: 21, pointerType: 'touch', buttons: 0, clientX: 150, clientY: 130 }));
  flushFrames();
  host2.dispatchEvent(makePointer('lostpointercapture', { pointerId: 21, pointerType: 'touch' }));
  dom.window.dispatchEvent(makePointer('pointermove', { pointerId: 21, pointerType: 'touch', buttons: 0, clientX: 180, clientY: 170 }));
  dom.window.dispatchEvent(makePointer('pointerup', { pointerId: 21, pointerType: 'touch', clientX: 180, clientY: 170 }));
  assert.deepEqual(pCalls, [['A', [120, 130]], ['A', [150, 170]]], 'dragPoints survives touch buttons=0 and lostpointercapture');
  assert.equal(host2.dataset.dragging, undefined);

  // pointercancel still cleanly aborts an active touch drag
  host2.dispatchEvent(makePointer('pointerdown', { pointerId: 22, pointerType: 'touch', clientX: 150, clientY: 170 }));
  dom.window.dispatchEvent(makePointer('pointermove', { pointerId: 22, pointerType: 'touch', buttons: 0, clientX: 200, clientY: 200 }));
  dom.window.dispatchEvent(makePointer('pointercancel', { pointerId: 22, pointerType: 'touch' }));
  flushFrames();
  assert.equal(host2.dataset.dragging, undefined);
  assert.equal(pCalls.length, 2, 'pointercancel aborts pending touch move cleanly');
});

test('MVDiagramEditor sustains continuous multi-move drags across SVG redraws', async () => {
  const { readFileSync } = await import('node:fs');
  const { dirname, join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const code = readFileSync(join(repoRoot, 'js', 'widget-diagram-editor.js'), 'utf8');

  const d = new JSDOM('<!doctype html><html><body><div id="w-diag"></div></body></html>', { runScripts: 'outside-only' });
  d.window.eval(code);
  const inst = d.window.MVDiagramEditor.init('#w-diag', {
    width: 560,
    height: 340,
    objects: [{ id: 'A', x: 100, y: 100, label: 'A' }, { id: 'B', x: 300, y: 100, label: 'B' }],
    morphisms: [{ from: 'A', to: 'B', label: 'f' }],
  });
  const circle = inst.svg.querySelector('[data-obj-id="A"] circle');
  assert.ok(circle, 'diagram renders draggable circle for A');

  const ptrEv = (type, init) => {
    const ev = new d.window.Event(type, { bubbles: true, cancelable: true });
    Object.assign(ev, { pointerId: 5, pointerType: 'touch', isPrimary: true, buttons: 0, ...init });
    return ev;
  };
  circle.dispatchEvent(ptrEv('pointerdown', { clientX: 100, clientY: 100 }));
  // Move 1 rebuilds the SVG DOM (destroying the original circle); moves 2 and 3 must still track!
  d.window.dispatchEvent(ptrEv('pointermove', { clientX: 120, clientY: 115 }));
  assert.notEqual(inst.svg.querySelector('[data-obj-id="A"] circle'), circle, 'draw() recreated circle node');
  d.window.dispatchEvent(ptrEv('pointermove', { clientX: 180, clientY: 160 }));
  d.window.dispatchEvent(ptrEv('pointermove', { clientX: 240, clientY: 205 }));
  d.window.dispatchEvent(ptrEv('pointerup', { clientX: 240, clientY: 205 }));

  const objA = inst._state.objects.find((o) => o.id === 'A');
  assert.equal(objA.x, 240, 'object A continues dragging past first redraw');
  assert.equal(objA.y, 205);

  // After pointerup, further moves do not move A
  d.window.dispatchEvent(ptrEv('pointermove', { clientX: 350, clientY: 250 }));
  assert.equal(objA.x, 240);
  d.window.close();
});
