// ABOUTME: The live charts of the page on topological vector spaces: the gauge of a disc, waves and their derivatives, unit balls
// ABOUTME: that are not convex, and polar sets, with a point to drag, sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="seminorm-charts"; its markup comes from
// widgets/seminorm-charts/index.mjs. All mathematics is in
// seminorm-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './seminorm-charts-scene.mjs';

/** @typedef {import('./seminorm-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./seminorm-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  gauge: 'On the left a yellow disc, the point x, and the dashed blue border of the disc blown up until it reaches x. On the right the gauge along the line through 0 and x: two straight rays that start at 0.',
  waves: 'On the left a wave, the chosen derivative of the function number n. On the right blue points for the sizes of this derivative for n from 1 to 10, with the chosen one in pink.',
  balls: 'On the left the yellow unit ball for two coordinates with its tips and a pink point in the middle between two tips. On the right blue points for the size of the average of n unit vectors, with the chosen one in pink.',
  polar: 'On the left a yellow rectangle, on the right its polar, a green diamond. When the rectangle grows in one direction, the diamond shrinks in this direction.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Topological vector spaces', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('seminorm-charts', mount);
