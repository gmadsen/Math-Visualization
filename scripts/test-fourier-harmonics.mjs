#!/usr/bin/env node
// ABOUTME: Unit and jsdom interaction tests for harmonic-analysis-fourier w-ha-series showcase (#846):
// ABOUTME: Parseval orthogonality, phasor-to-waveform vertical sync, selection/mute, cutoff handling, and reduced-motion.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

import * as F from '../js/figures/fourier-harmonics-scene.mjs';
import { renderMarkup } from '../widgets/fourier-harmonics/index.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

test('rotating phasor tip vertical height matches active partial sum identically across targets, phases, and mutes', () => {
  for (const target of /** @type {const} */ (['jump', 'tent'])) {
    for (const mutedKs of [[], [1], [3, 7]]) {
      for (const phase of [-0.45, -0.17, 0, 0.125, 0.25, 0.41]) {
        const state = { target, nTerms: 5, selectedK: 3, mutedKs, phase };
        const { tip, segs } = F.phasorChain(state);
        const sum = F.activeSum(state, phase);
        assert.ok(Math.abs(tip[1] - sum) < 1e-12, `${target} phase=${phase}: tip.y=${tip[1]} vs sum=${sum}`);
        for (const s of segs) {
          const len = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]);
          assert.ok(Math.abs(len - s.coeff) < 1e-12, `phasor k=${s.k} length ${len} vs coeff ${s.coeff}`);
        }
      }
    }
  }
});

test('Parseval L^2 mean-square error increases by exactly c_k^2 / 2 when harmonic k is muted', () => {
  for (const target of /** @type {const} */ (['jump', 'tent'])) {
    const full = { target, nTerms: 6, selectedK: 1, mutedKs: [], phase: 0.2 };
    const eFull = F.meanSquareError(full);
    for (const k of [1, 3, 5, 11]) {
      const muted = { ...full, mutedKs: [k] };
      const eMuted = F.meanSquareError(muted);
      const expectedDelta = 0.5 * F.coeffOf(target, k) ** 2;
      assert.ok(Math.abs((eMuted - eFull) - expectedDelta) < 1e-12, `${target} k=${k}: delta=${eMuted - eFull} vs ${expectedDelta}`);
    }
  }
});

test('cutoff normalization clamps selectedK and reports muted terms that fall outside the new m', () => {
  const norm = F.normalizeState({ target: 'jump', nTerms: 2, selectedK: 7, mutedKs: [1, 7, 9], phase: 0.1 });
  assert.equal(norm.clampedSelected, true);
  assert.equal(norm.state.selectedK, 3);
  assert.deepEqual(norm.state.mutedKs, [1]);
  assert.deepEqual(norm.droppedMuted, [7, 9]);
});

test('every reachable chain of m <= 8 arrows stays inside the phasor plotFrame with unclamped affine vertical scale', () => {
  const { wave, phasor } = F.plotFrames();
  const pp = phasor.plot;
  const wp = wave.plot;

  // Worst-case horizontal reach: jump wave with N=8 at x=0 (all cos(2πk·0) = +1, reach ≈ 2.574).
  for (const target of /** @type {const} */ (['jump', 'tent'])) {
    for (const phase of [-0.5, -0.25, 0, 0.125, 0.25, 0.5]) {
      const state = { target, nTerms: F.N_MAX, selectedK: 1, mutedKs: [], phase };
      const { segs, tip } = F.phasorChain(state);
      for (const pt of [...segs.flatMap((s) => [s.from, s.to]), tip]) {
        const [px, py] = F.phasorPointPx(pt[0], pt[1]);
        assert.ok(px >= pp.x && px <= pp.x + pp.w, `${target} phase=${phase}: px=${px} outside [${pp.x}, ${pp.x + pp.w}]`);
        assert.ok(py >= pp.y && py <= pp.y + pp.h, `${target} phase=${phase}: py=${py} outside [${pp.y}, ${pp.y + pp.h}]`);
      }
    }
  }

  // Unclamped affine check: N=8, x=0.25, harmonics 3,7,11,15 muted -> active sum ≈ 1.7673 > 1.5.
  const highState = { target: /** @type {const} */ ('jump'), nTerms: 8, selectedK: 1, mutedKs: [3, 7, 11, 15], phase: 0.25 };
  const val = F.activeSum(highState, 0.25);
  assert.ok(val > 1.75, `expected active sum > 1.75, got ${val}`);
  const [, y15] = F.wavePointPx(0.25, 1.5);
  const [, yVal] = F.wavePointPx(0.25, val);
  const [, pVal] = F.phasorPointPx(0, val);
  assert.ok(yVal < y15 - 5, `yVal (${yVal}) must be strictly above y(1.5) (${y15}) with no clamping`);
  assert.ok(yVal >= wp.y && yVal <= wp.y + wp.h, `yVal (${yVal}) must remain inside waveform plot`);
  assert.ok(Math.abs(yVal - pVal) < 1e-9, 'waveform y and phasor y must share exact affine scale');
});

test('the narrow drawing for phones keeps its text readable and its arrows and wave inside their frames', () => {
  const { wave, phasor } = F.plotFrames('narrow');
  for (const target of /** @type {const} */ (['jump', 'tent'])) {
    for (const phase of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const state = { target, nTerms: F.N_MAX, selectedK: 1, mutedKs: [], phase };
      for (const s of F.phasorChain(state).segs) {
        const [x, y] = F.phasorPointPx(s.to[0], s.to[1], 'narrow');
        const p = phasor.plot;
        assert.ok(x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h, `${target} x=${phase} k=${s.k}`);
      }
    }
  }
  const svg = F.renderSvg({ ...F.START, mutedKs: [1] }, { title: 't', desc: 'd' });
  const [, narrow] = svg.split('data-layout="narrow"');
  const width = Number(/viewBox="0 0 (\d+)/.exec(narrow)?.[1]);
  // On a screen of 360 px the drawing is 270 px wide.
  for (const [, size] of narrow.matchAll(/font-size="(\d+)"/g)) assert.ok((Number(size) * 270) / width >= 11, `text of ${size}`);
  assert.ok(wave.plot.y > phasor.plot.y + phasor.plot.h, 'the wave stands below the arrows, next to the slider for x');
  const html = renderMarkup({ widgetId: 'w-x', title: 't', hint: 'h' });
  assert.ok(html.indexOf('id="w-x-phase"') < html.indexOf('id="w-x-expr"'), 'the slider for x comes first below the picture');
});

test('the text about the muted term k = 1 gives the values of the jump at x = 1/4', () => {
  assert.match(F.predictionWhy(), /from \$0\.92\$ to \$-0\.35\$/);
  assert.notEqual(F.PREDICTIONS[0].value, F.predictionAnswer());
});

test('the tent with 8 terms: its small error is not shown as zero, and its bars keep their true heights', () => {
  const tent = /** @type {import('../js/figures/fourier-harmonics-scene.mjs').State} */ ({ target: 'tent', nTerms: 8, selectedK: 1, mutedKs: [], phase: 0.25 });
  assert.match(F.readoutTeX(tent), /mean square error less than \$0\.001\$/);
  const heights = [...F.drawSvgInner(tent).matchAll(/data-spec-k[^>]* height="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.equal(heights.length, 8);
  assert.ok(heights[2] > heights[3] && heights[3] > heights[5], `bars: ${heights}`);
});

test('SVG includes non-colour selection/mute cues, distinct full vs. muted curves, and mean square error readout label', () => {
  const svgMuted = F.drawSvgInner({ target: 'jump', nTerms: 4, selectedK: 3, mutedKs: [3], phase: 0.25 });
  assert.match(svgMuted, /data-layer="full-sum"/);
  assert.match(svgMuted, /data-layer="active-sum"/);
  assert.match(svgMuted, /data-layer="sync-guide"/);
  assert.match(svgMuted, /data-layer="phasor-tip"/);
  assert.match(svgMuted, /▲× k=3/);
  assert.match(svgMuted, /sum without muted terms/);
  assert.match(svgMuted, /sum of all 4 terms/);

  assert.match(F.readoutTeX({ target: 'jump', nTerms: 4, selectedK: 1, mutedKs: [], phase: 0.25 }), /mean square error/);
  assert.match(F.readoutTeX({ target: 'jump', nTerms: 4, selectedK: 1, mutedKs: [1], phase: 0.25 }), /mean square error/);

  const html = renderMarkup({
    widgetId: 'w-ha-series',
    title: 'Build a wave one term at a time',
    hint: 'select a term',
  });
  assert.match(html, /data-figure="fourier-harmonics"/);
  assert.match(html, /data-fit="whole"/);
  assert.match(html, /data-runtime="MVTeach"/);
});

test('live fourier-harmonics controller handles selection, mute/restore preserving phase & target, scrub-pause, cutoff m, and reduced motion', async () => {
  const html = renderMarkup({
    widgetId: 'w-ha-series',
    title: 'Build a wave one term at a time',
    hint: 'select a term',
  });
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`, { runScripts: 'outside-only' });
  const { window } = dom;
  const { document } = window;

  let reduced = false;
  let docHidden = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => docHidden });
  /** @type {((ts: number) => void) | null} */
  let pendingFrame = null;
  let rafId = 1;
  window.matchMedia = () => /** @type {any} */ ({ matches: reduced });
  window.requestAnimationFrame = (cb) => {
    pendingFrame = cb;
    return ++rafId;
  };
  window.cancelAnimationFrame = () => {
    pendingFrame = null;
  };
  window.IntersectionObserver = /** @type {any} */ (class {
    observe() {}
  });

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

    const { mountFourierHarmonics } = await import('../js/figures/fourier-harmonics.mjs');
    const widget = /** @type {HTMLElement} */ (document.getElementById('w-ha-series'));
    mountFourierHarmonics(widget);

    assert.equal(widget.dataset.figureState, 'live');
    const expr = /** @type {HTMLElement} */ (document.getElementById('w-ha-series-expr'));
    const muteBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-ha-series-mute'));
    const restoreBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-ha-series-restore'));
    const playBtn = /** @type {HTMLButtonElement} */ (document.getElementById('w-ha-series-play'));
    const termsIn = /** @type {HTMLInputElement} */ (document.getElementById('w-ha-series-n'));
    const phaseIn = /** @type {HTMLInputElement} */ (document.getElementById('w-ha-series-phase'));
    const tentBtn = /** @type {HTMLButtonElement} */ (document.querySelector('#w-ha-series-target button[data-v="tent"]'));
    const out = /** @type {HTMLElement} */ (document.getElementById('w-ha-series-out'));

    // Switch target to tent and scrub phase to x = 0.10.
    tentBtn.click();
    phaseIn.value = '60';
    phaseIn.dispatchEvent(new window.Event('input'));

    // Select k = 5 chip (non-colour cue: ▸ prefix + aria-pressed="true") and mute it without losing phase/target.
    const k5 = /** @type {HTMLButtonElement} */ (expr.querySelector('button[data-k="5"]'));
    k5.click();
    const k5After = /** @type {HTMLButtonElement} */ (expr.querySelector('button[data-k="5"]'));
    assert.equal(k5After.getAttribute('aria-pressed'), 'true');
    assert.match(k5After.textContent || '', /^▸ /);
    muteBtn.click();
    assert.equal(restoreBtn.hidden, false);
    assert.equal(phaseIn.value, '60');
    assert.equal(tentBtn.getAttribute('aria-pressed'), 'true');
    assert.match(expr.querySelector('button[data-k="5"]')?.textContent || '', /\(muted\)/);

    // Lowering N to 2 drops k=5 outside cutoff and clamps selection cleanly to k=3.
    termsIn.value = '2';
    termsIn.dispatchEvent(new window.Event('input'));
    assert.equal(expr.querySelectorAll('button').length, 2);
    assert.equal(expr.querySelector('button[data-k="3"]')?.getAttribute('aria-pressed'), 'true');
    assert.match(out.textContent || '', /no longer in the sum/);

    // Play advances phase by elapsed time; manual phase scrub pauses immediately.
    playBtn.click();
    assert.equal(playBtn.textContent, 'Pause');
    assert.ok(pendingFrame);
    pendingFrame(1000);
    pendingFrame(1600); // +0.6s -> +0.10 period
    assert.notEqual(phaseIn.value, '60');
    phaseIn.value = '25';
    phaseIn.dispatchEvent(new window.Event('input'));
    assert.equal(playBtn.textContent, 'Play');

    // Reduced-motion play steps phase without scheduling rAF.
    reduced = true;
    pendingFrame = null;
    const beforePhase = phaseIn.value;
    playBtn.click();
    assert.equal(pendingFrame, null);
    assert.notEqual(phaseIn.value, beforePhase);
  } finally {
    /** @type {any} */ (globalThis).window = prevWindow;
    /** @type {any} */ (globalThis).document = prevDoc;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCaf;
    globalThis.IntersectionObserver = prevIO;
    /** @type {any} */ (globalThis).MVTeach = prevTeach;
  }
});
