// ABOUTME: The live charts of the page on elasticity: a strained square, the stress on a cut, a column that buckles, a plate with a
// ABOUTME: hole and a rubber balloon, with sliders and goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="solid-charts"; its markup comes from
// widgets/solid-charts/index.mjs. All mathematics is in
// solid-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './solid-charts-scene.mjs';

/** @typedef {import('./solid-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./solid-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  strain: 'A square with a grid and a circle in it, after a small shift of its points; the old square is dashed.',
  cut: 'On the left a body with a cut and arrows for the pull and the shear across it. On the right these two numbers as a point on a circle.',
  column: 'On the left a column under a load. On the right the angle at its ends for each load: one branch up to the critical load, three beyond it.',
  hole: 'On the left a plate with an elliptic hole, pulled up and down. On the right the stress along the rim of the hole.',
  balloon: 'On the left a balloon beside its size at the start. On the right its pressure for each stretch.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Elasticity', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change({ ...state, [key]: +(+el(key).value).toFixed(digits) }));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('solid-charts', mount);
