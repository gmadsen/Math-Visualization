// ABOUTME: The live charts of the page on singularity theory: levels of a function, a Newton polygon, a ball in a landscape, light in
// ABOUTME: a cup and the monodromy of a power, with sliders, points to drag and goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="germ-charts"; its markup comes from
// widgets/germ-charts/index.mjs. All mathematics is in
// germ-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set } from './germ-charts-scene.mjs';

/** @typedef {import('./germ-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./germ-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  split: 'On the left a level of the function in the plane. On the right the values of the function on the x axis, with the level as a horizontal line.',
  newton: 'The powers of three terms as points of a grid, with the Newton polygon and the region under it.',
  valley: 'On the left the plane of the two controls with the border curve. On the right the landscape with a ball in a valley.',
  cup: 'On the left a round cup with light from the left, the bright curve, and the rays through a point. On the right the length of the way over each point of the wall.',
  turn: 'On the left the level on the unit circle. On the right the solutions of an equation as coloured points, with rings at their first places.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Singularity theory', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('germ-charts', mount);
