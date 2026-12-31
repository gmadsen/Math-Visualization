// ABOUTME: The live charts of the page on differential Galois theory: factors after walks around 0, a series that may break off,
// ABOUTME: Chebyshev's integrals and Schwarz's triangles, with sliders, a point to drag and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="monodromy-charts"; its markup comes from
// widgets/monodromy-charts/index.mjs. All mathematics is in
// monodromy-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './monodromy-charts-scene.mjs';

/** @typedef {import('./monodromy-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./monodromy-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  loops: 'On the left a circle with a yellow point for each factor that the solution can get, blue lines from each factor to the next, and a pink point for the present one. On the right the part of a full turn after each round.',
  series: 'On the left the solution of the equation, a yellow curve between -3 and 3. On the right the first coefficients of the series P as blue sticks with yellow points; pink points mark coefficients that are 0 because the series has broken off.',
  integral: 'On the left the plane of the exponents with yellow lines where p, q or p + q is a whole number, and a point to drag. On the right the function x^p (1-x)^q between 0 and 1 with the area below it.',
  triangle: 'On the left a pink triangle with straight or curved sides and its grey mirror images around one corner. On the right a stack of the three fractions 1/l, 1/m, 1/n beside a dashed line at 1.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Differential Galois theory', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = /** @type {Record<string, [number, number]>} */ ({ ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowLeft: [-1, 0], ArrowDown: [0, -1], PageUp: [10, 0], PageDown: [-10, 0] })[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, ...by));
      return true;
    },
    describe: (mark) => describe(mode, state, mark),
  });
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change(set(mode, state, key, +(+el(key).value).toFixed(digits))));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('monodromy-charts', mount);
