// ABOUTME: The live charts of the page on survival analysis: hazard and survival function, the estimate of Kaplan and Meier,
// ABOUTME: Cox's partial likelihood, and a treatment in a group with frail persons, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="life-charts"; its markup comes from
// widgets/life-charts/index.mjs. All mathematics is in
// life-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set } from './life-charts-scene.mjs';

/** @typedef {import('./life-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./life-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  hazard: 'On the left a hazard over the time, on the right the share of those still alive, with a dashed line at the time lambda.',
  steps: 'On the left eight persons as lines that end with death or with leaving. On the right two falling staircases: blue if nobody leaves, yellow with the chosen leavers.',
  cox: 'On the left ten persons of two groups with their times. On the right the logarithm of the partial likelihood over beta, with a point at the chosen beta.',
  mix: 'On the left the hazards of two groups over the time, on the right the shares still alive. Blue without treatment, yellow with treatment.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Survival analysis', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('life-charts', mount);
