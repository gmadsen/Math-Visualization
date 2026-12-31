// ABOUTME: The live charts of the page on asymptotic methods: errors of a divergent series, two hills for Laplace's method,
// ABOUTME: the spiral of stationary phase, and a boundary layer, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="limit-charts"; its markup comes from
// widgets/limit-charts/index.mjs. All mathematics is in
// limit-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set } from './limit-charts-scene.mjs';

/** @typedef {import('./limit-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./limit-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  series: 'The error of the sum against the number of terms, on a scale of powers of ten. The points fall and then rise. A green point marks the best number of terms, a yellow one the chosen number.',
  hills: 'A blue curve with two hills over the interval from minus 2 to 2, and a dashed yellow bell curve at the highest hill.',
  phase: 'On the left a wave that swings quickly except near c. On the right the path of the integral in the complex plane, with spirals before and after a nearly straight piece.',
  layer: 'Three curves over the interval from 0 to 1: the solution in yellow, the outer solution in blue, and the joined approximation as a dashed pink curve.',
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
    for (const { key, digits } of SLIDERS[mode]) { el(key).value = String(state[key]); el(`${key}-v`).textContent = state[key].toFixed(digits); }
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {State} next */
  function change(next) { state = next; draw(); goals?.update(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Asymptotic methods', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('limit-charts', mount);
