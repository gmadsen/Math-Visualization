// ABOUTME: The live charts of the page on perfectoid spaces: the values of the fields with more and more roots of 2, and the
// ABOUTME: different of an extension of them, with points, sliders and goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="root-charts"; its markup comes from
// widgets/root-charts/index.mjs. All mathematics is in
// root-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set } from './root-charts-scene.mjs';

/** @typedef {import('./root-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./root-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  values: 'For each step n a row of marks at the valuations of the elements between 1 and 2. Each step halves the gaps. A dashed line stands at one third.',
  different: 'The valuation of the different of an extension against the step n. It is halved at each step and never becomes 0. The dashed curve is one half to the power n.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Perfectoid spaces', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = /** @type {Record<string, [number, number]>} */ ({ ArrowRight: [1, 0], ArrowUp: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [-1, 0], PageUp: [10, 0], PageDown: [-10, 0] })[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, by[0]));
      return true;
    },
    describe: () => describe(mode, state),
  });
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change(set(mode, state, key, +(+el(key).value).toFixed(digits))));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('root-charts', mount);
