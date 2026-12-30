// ABOUTME: The live charts of the compressed sensing page: points moved in the plane or along a curve, one slider, with
// ABOUTME: goals from the shared teaching patterns (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="sparse-charts"; its markup comes from
// widgets/sparse-charts/index.mjs. All mathematics is in
// sparse-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDER, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './sparse-charts-scene.mjs';

/** @typedef {import('./sparse-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./sparse-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  ball: 'A line of solutions and the ball of a norm, just large enough to touch it.',
  frame: 'Three unit vectors in the plane, each with the line it lies on.',
  phase: 'The share of random vectors that were recovered, against the number of measurements, for a chosen number of entries.',
  soft: 'On the left the estimate against the data, zero on an interval and then parallel to the diagonal. On the right the cost against z, with its lowest point.',
};

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  const slider = SLIDER[mode];
  let state = opening(mode);
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {any} */ let goals = null;

  function draw() {
    redraw();
    if (slider) { el(slider.key).value = String(state[slider.key]); el(`${slider.key}-v`).textContent = String(state[slider.key]); }
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {State} next */
  function change(next) { state = next; draw(); goals?.update(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Compressed sensing', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, by));
      return true;
    },
    describe: (mark) => describe(mode, state, mark),
  });
  if (slider) el(slider.key).addEventListener('input', () => change({ ...state, [slider.key]: +(+el(slider.key).value).toFixed(2) }));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('sparse-charts', mount);
