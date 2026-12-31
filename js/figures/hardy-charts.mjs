// ABOUTME: The live charts of the page on Hardy spaces: means on circles, the turns of a Blaschke product, the coefficients of
// ABOUTME: an inverse, and products of distances, with points to drag, sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="hardy-charts"; its markup comes from
// widgets/hardy-charts/index.mjs. All mathematics is in
// hardy-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './hardy-charts-scene.mjs';

/** @typedef {import('./hardy-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./hardy-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  means: 'On the left a yellow curve with a peak in the middle: the size of the function on the circle with the radius r, over the angle. On the right the mean for each radius, a rising yellow curve, with a pink point at the chosen radius and a dashed line for the limit.',
  zeros: 'On the left the unit circle with the zeros a and b inside and sixteen yellow spots on the circle, which are close together near a zero. On the right the number of turns of the product, a yellow curve from 0 to 2, and a dashed straight line.',
  inverse: 'On the left the unit circle and the point c. On the right blue bars for the sizes of the coefficients of the inverse: on the left side of 0 if c lies inside the circle, and on the right side if it lies outside.',
  spread: 'On the left the unit circle with ten pink points on the radius to 1 that come closer and closer to the circle. On the right a blue point for the product of each of them, and a dashed line for the limit.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Hardy spaces', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('hardy-charts', mount);
