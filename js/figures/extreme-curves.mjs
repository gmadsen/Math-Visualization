// ABOUTME: The live charts of the extreme value theory page: the largest of n values, the shapes of the limit law, and the
// ABOUTME: chance of a flood, with a point the reader moves, a slider, and goals (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="extreme-curves"; its markup comes from
// widgets/extreme-curves/index.mjs. All mathematics is in
// extreme-curves-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDER, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './extreme-curves-scene.mjs';

/** @typedef {import('./extreme-curves-scene.mjs').Mode} Mode */
/** @typedef {import('./extreme-curves-scene.mjs').State} State */

const DESCRIPTIONS = {
  max: 'The probability that the largest of n values is at most x, a curve that rises from 0 to 1. For more values it moves to the right and keeps its form.',
  shape: 'The density of the limit law for the chosen shape, and for shape 0. For a negative shape it ends on the right. For a positive shape its right end is heavy.',
  flood: 'The chance of at least one flood in N years against the return period T. It falls when T grows, and rises with N.',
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
    el(slider.key).value = String(state[slider.key]); el(`${slider.key}-v`).textContent = slider.show(state[slider.key]);
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {State} next */
  function change(next) { state = next; draw(); goals?.update(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Extreme value theory', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = /** @type {Record<string, [number, number]>} */ ({ ArrowRight: [1, 0], ArrowUp: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [-1, 0], PageUp: [10, 0], PageDown: [-10, 0] })[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, ...by));
      return true;
    },
    describe: () => describe(mode, state),
  });
  el(slider.key).addEventListener('input', () => change({ ...state, [slider.key]: +(+el(slider.key).value).toFixed(slider.digits) + 0 }));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('extreme-curves', mount);
