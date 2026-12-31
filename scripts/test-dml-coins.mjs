#!/usr/bin/env node
// ABOUTME: Unit and jsdom interaction tests for the probability-theory w-dml showcase (#848):
// ABOUTME: exact Binomial(n,1/2) PMF & area invariants, density convergence, pinned comparison, playback & reduced-motion.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

import * as D from '../js/figures/dml-coins-scene.mjs';
import { renderMarkup } from '../widgets/dml-coins/index.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

test('exact Binomial(n, 1/2) PMF sums to 1, is symmetric, and has unit total bar area', () => {
  for (let n = D.N_MIN; n <= D.N_MAX; n++) {
    const probs = D.binomPMF(n);
    assert.equal(probs.length, n + 1);
    const sum = probs.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12, `n=${n}: PMF sum ${sum}`);
    for (let k = 0; k <= n; k++) {
      assert.ok(Math.abs(probs[k] - probs[n - k]) < 1e-12, `n=${n}, k=${k}: symmetry`);
    }
    const { bars } = D.standardizedBars(n);
    const area = bars.reduce((a, b) => a + b.height * b.width, 0);
    assert.ok(Math.abs(area - 1) < 1e-12, `n=${n}: total bar area ${area}`);
  }
});

test('exact check values at n = 4 and local de Moivre-Laplace density convergence to N_MAX', () => {
  const s4 = D.standardizedBars(4);
  assert.equal(s4.sigma, 1);
  assert.equal(s4.stepZ, 1);
  assert.deepEqual(
    s4.bars.map((b) => b.z),
    [-2, -1, 0, 1, 2],
  );
  assert.ok(Math.abs(s4.bars[2].height - 6 / 16) < 1e-12);
  assert.ok(Math.abs(D.normalPdf(0) - 1 / Math.sqrt(2 * Math.PI)) < 1e-12);

  const gap4 = D.maxDensityGap(4);
  const gap16 = D.maxDensityGap(16);
  const gap40 = D.maxDensityGap(40);
  assert.ok(gap4 > gap16 && gap16 > gap40, `gaps should shrink: ${gap4}, ${gap16}, ${gap40}`);
  assert.ok(gap40 < 0.004, `n=40 max density gap should be < 0.004, got ${gap40}`);
});

test('stepping back restores identical SVG bars and readout; pinned reference overlays dashed profile', () => {
  const svg4a = D.drawSvgInner({ n: 4, refN: null });
  const svg20 = D.drawSvgInner({ n: 20, refN: null });
  const svg4b = D.drawSvgInner({ n: 4, refN: null });
  assert.notEqual(svg4a, svg20);
  assert.equal(svg4a, svg4b);
  assert.equal(D.readoutTeX({ n: 4, refN: null }), D.readoutTeX({ n: 4, refN: null }));

  const pinned = D.drawSvgInner({ n: 32, refN: 4 });
  assert.match(pinned, /data-layer="ref" data-ref-n="4"/);
  assert.match(pinned, /stroke-dasharray="6 4"/);
  assert.match(pinned, /pinned: 4 flips/);
  assert.match(D.readoutTeX({ n: 32, refN: 4 }), /Pinned, \$n=4\$/);
});

test('the narrow drawing for phones keeps its text readable, and the right answer is not the longest or the first', () => {
  const [, narrow] = D.renderSvg(D.STATIC_STATE, { title: 't', desc: 'd' }).split('data-layout="narrow"');
  const width = Number(/viewBox="0 0 (\d+)/.exec(narrow)?.[1]);
  // On a screen of 360 px the drawing is about 270 px wide.
  for (const [, size] of narrow.matchAll(/font-size="(\d+)"/g)) assert.ok((Number(size) * 270) / width >= 11, `text of ${size}`);
  const right = D.PREDICTIONS.findIndex((p) => p.value === D.predictionAnswer());
  assert.ok(right > 0);
  assert.ok(D.PREDICTIONS.some((p, i) => i !== right && p.label.length >= D.PREDICTIONS[right].label.length));
});

test('static renderMarkup includes comparison SVG, data-fit=whole, controls, and MVTeach host', () => {
  const html = renderMarkup({
    widgetId: 'w-dml',
    title: 'Coin flips and the normal curve',
    hint: 'predict first, then step through $n$',
  });
  assert.match(html, /data-figure="dml-coins"/);
  assert.match(html, /data-fit="whole"/);
  assert.match(html, /id="w-dml-scrub"/);
  assert.match(html, /id="w-dml-play"/);
  assert.match(html, /id="w-dml-prev"/);
  assert.match(html, /id="w-dml-next"/);
  assert.match(html, /id="w-dml-pin"/);
  assert.match(html, /data-runtime="MVTeach"/);
  assert.match(html, /data-layer="ref" data-ref-n="4"/);
});

test('live dml-coins controller supports prediction, stepping, pinning, scrub-pause, offscreen stop, and reduced motion', async () => {
  const html = renderMarkup({
    widgetId: 'w-dml',
    title: 'Coin flips and the normal curve',
    hint: 'predict first',
  });
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`, { runScripts: 'outside-only' });
  const { window } = dom;
  const { document } = window;

  // Provide minimal rAF / IntersectionObserver / matchMedia / visibility stubs.
  let reduced = false;
  let docHidden = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => docHidden });
  /** @type {((ts: number) => void) | null} */
  let pendingFrame = null;
  let rafCounter = 1;
  /** @type {((entries: { isIntersecting: boolean }[]) => void) | null} */
  let ioCallback = null;

  window.matchMedia = () => /** @type {any} */ ({ matches: reduced });
  window.requestAnimationFrame = (cb) => {
    pendingFrame = cb;
    return ++rafCounter;
  };
  window.cancelAnimationFrame = () => {
    pendingFrame = null;
  };
  window.IntersectionObserver = /** @type {any} */ (class {
    /** @param {(entries: { isIntersecting: boolean }[]) => void} cb */
    constructor(cb) {
      ioCallback = cb;
    }
    observe() {}
  });

  // Load MVTeach inside jsdom and expose globals for the ES module mount function.
  const teachSrc = readFileSync(join(repoRoot, 'js', 'widget-teach.js'), 'utf8');
  window.eval(teachSrc);

  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;
  const prevIO = globalThis.IntersectionObserver;
  const prevTeach = /** @type {any} */ (globalThis).MVTeach;

  try {
    /** @type {any} */ (globalThis).window = window;
    /** @type {any} */ (globalThis).document = document;
    globalThis.requestAnimationFrame = window.requestAnimationFrame;
    globalThis.cancelAnimationFrame = window.cancelAnimationFrame;
    globalThis.IntersectionObserver = window.IntersectionObserver;
    /** @type {any} */ (globalThis).MVTeach = /** @type {any} */ (window).MVTeach;

    const { mountDmlCoins } = await import('../js/figures/dml-coins.mjs');
    const widget = /** @type {HTMLElement} */ (document.getElementById('w-dml'));
    mountDmlCoins(widget);

    assert.equal(widget.dataset.figureState, 'live');
    const scrub = /** @type {HTMLInputElement} */ (document.getElementById('w-dml-scrub'));
    const prevBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-dml-prev'));
    const nextBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-dml-next'));
    const playBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-dml-play'));
    const pinBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-dml-pin'));
    const unpinBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-dml-unpin'));
    const resetBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-dml-reset'));
    const out = /** @type {HTMLElement} */ (document.getElementById('w-dml-out'));

    // Starts paused at n = 4 with prediction UI mounted.
    assert.equal(scrub.value, '4');
    assert.equal(playBtn.textContent, 'Play');
    assert.equal(document.querySelectorAll('#w-dml-teach .mv-choice').length, 3);

    // Pin n = 4, step forward twice, step back twice -> exact restoration.
    const outAt4 = out.textContent;
    pinBtn.click();
    assert.equal(unpinBtn.hidden, false);
    assert.match(widget.innerHTML, /data-ref-n="4"/);
    nextBtn.click();
    assert.equal(scrub.value, '5');
    prevBtn.click();
    assert.equal(scrub.value, '4');
    unpinBtn.click();
    assert.equal(unpinBtn.hidden, true);
    assert.equal(out.textContent, outAt4);

    // Elapsed-time playback advances by STEP_MS and stops on manual scrub.
    playBtn.click();
    assert.equal(playBtn.textContent, 'Pause');
    assert.ok(pendingFrame);
    pendingFrame(1000);
    assert.ok(pendingFrame);
    pendingFrame(1250); // +250 ms >= 220 ms -> advances to n = 5
    assert.equal(scrub.value, '5');
    scrub.value = '18';
    scrub.dispatchEvent(new window.Event('input'));
    assert.equal(playBtn.textContent, 'Play');
    assert.equal(scrub.value, '18');

    // Out-of-view intersection and hidden tab both stop playback.
    playBtn.click();
    assert.equal(playBtn.textContent, 'Pause');
    ioCallback?.([{ isIntersecting: false }]);
    assert.equal(playBtn.textContent, 'Play');
    playBtn.click();
    assert.equal(playBtn.textContent, 'Pause');
    docHidden = true;
    document.dispatchEvent(new window.Event('visibilitychange'));
    assert.equal(playBtn.textContent, 'Play');
    docHidden = false;

    // Prediction reveal stays tied to prompt's fixed 4 -> 40 comparison even if user pinned 40 first.
    scrub.value = '40';
    scrub.dispatchEvent(new window.Event('input'));
    pinBtn.click();
    assert.match(widget.innerHTML, /data-ref-n="40"/);
    const choices = document.querySelectorAll('#w-dml-teach .mv-choice');
    /** @type {HTMLButtonElement} */ (choices[2]).click();
    /** @type {HTMLButtonElement} */ (document.querySelector('#w-dml-teach .mv-commit-reveal')).click();
    assert.equal(scrub.value, '40');
    assert.match(widget.innerHTML, /data-ref-n="4"/);
    assert.match(document.querySelector('#w-dml-teach .mv-commit-out')?.textContent || '', /for \$n=4\$ and \$0\.32\$ for \$n=40\$/);

    // Reduced-motion play toggles instant still comparison without starting rAF.
    resetBtn.click();
    assert.equal(scrub.value, '4');
    reduced = true;
    pendingFrame = null;
    playBtn.click();
    assert.equal(pendingFrame, null);
    assert.equal(scrub.value, '40');
    assert.match(widget.innerHTML, /data-ref-n="4"/);
  } finally {
    /** @type {any} */ (globalThis).window = prevWindow;
    /** @type {any} */ (globalThis).document = prevDoc;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCaf;
    globalThis.IntersectionObserver = prevIO;
    /** @type {any} */ (globalThis).MVTeach = prevTeach;
  }
});
