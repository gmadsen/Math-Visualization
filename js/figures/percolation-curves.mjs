// ABOUTME: The live charts of the percolation page: a point moved along a curve and one slider, with goals from the
// ABOUTME: shared teaching patterns (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="percolation-curves"; its markup comes from
// widgets/percolation-curves/index.mjs. All mathematics is in
// percolation-curves-scene.mjs.

import { mountAll } from './board.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDER, TICK_PX, describe, moved, opening, pAt, readoutTeX, scene } from './percolation-curves-scene.mjs';

/** @typedef {import('./percolation-curves-scene.mjs').Mode} Mode */
/** @typedef {import('./percolation-curves-scene.mjs').State} State */

const DESCRIPTIONS = {
  paths: 'The mean number of open paths with n links from a point, for n up to 12, and the bound for it.',
  tree: 'On the left the function f with the diagonal and the steps that lead from 0 to the first point where they meet. On the right the probability of an infinite cluster against p.',
  crossing: 'The probability of a crossing from left to right against p, for boxes of several sizes. All curves meet at p = 1/2.',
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
  function change(next) {
    if (next.p === state.p && next.n === state.n) return;
    state = next;
    draw();
    goals?.update();
  }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Percolation', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (_, at) => change(moved(state, pAt(mode, cur, at))),
    onKey: (_, e) => {
      const by = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01, PageUp: 0.1, PageDown: -0.1 }[e.key];
      if (!by) return false;
      change(moved(state, state.p + by));
      return true;
    },
    describe: () => describe(mode, state),
  });
  if (slider) el(slider.key).addEventListener('input', () => change({ ...state, [slider.key]: +el(slider.key).value }));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('percolation-curves', mount);
