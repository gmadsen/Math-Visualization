// ABOUTME: The live charts of the page on probabilistic number theory: pairs without a common factor, the number of prime
// ABOUTME: factors, smooth numbers with Dickman's function, and first digits of powers, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="integer-charts"; its markup comes from
// widgets/integer-charts/index.mjs. All mathematics is in
// integer-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './integer-charts-scene.mjs';

/** @typedef {import('./integer-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./integer-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  sight: 'A square of points. Yellow points are pairs of numbers without a common factor among the tested primes, the others are dim.',
  factors: 'Bars for the numbers with 0, 1, 2 and more different prime factors, yellow inside the window and blue outside, and a green bell curve.',
  smooth: 'A yellow line of steps that falls from 1 towards 0, a little above the dashed blue curve of Dickman. A pink point marks the chosen u.',
  digits: 'Nine bars for the first digits 1 to 9, and pink points at the values of the law, which fall from 30 to 5 percent.',
};

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  let state = opening(mode);
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {any} */ let goals = null;

  function draw() {
    redraw();
    for (const { key } of SLIDERS[mode]) { el(key).value = String(state[key]); el(`${key}-v`).textContent = shown(key, state[key]); }
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {State} next */
  function change(next) { state = next; draw(); goals?.update(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Probabilistic number theory', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = /** @type {Record<string, [number, number]>} */ ({ ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowLeft: [-1, 0], ArrowDown: [0, -1], PageUp: [10, 0], PageDown: [-10, 0] })[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, ...by));
      return true;
    },
    describe: () => describe(mode, state),
  });
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change(set(mode, state, key, +(+el(key).value).toFixed(digits))));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('integer-charts', mount);
