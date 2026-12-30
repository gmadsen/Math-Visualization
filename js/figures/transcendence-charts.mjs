// ABOUTME: The live charts of the transcendence page: a line turned and a prime moved, with a slider in one of them, and
// ABOUTME: goals from the shared teaching patterns (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="transcendence-charts"; its markup comes from
// widgets/transcendence-charts/index.mjs. All mathematics is in
// transcendence-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDER, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './transcendence-charts-scene.mjs';

/** @typedef {import('./transcendence-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./transcendence-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  rate: 'For fractions near root 2 and near Liouville\'s number L, the digits of agreement against the digits of the denominator. The points of root 2 follow a line of slope 2, the points of L rise faster and faster.',
  trap: 'The upper bound for the integer N against the prime p. For degree 4 it rises at first. In the end it falls below 1 for every degree.',
};

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  const slider = SLIDER[mode];
  let state = opening();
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
    title: widget.querySelector('.ttl')?.textContent || 'Transcendence', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = /** @type {Record<string, [number, number]>} */ ({ ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowLeft: [-1, 0], ArrowDown: [0, -1], PageUp: [0, 10], PageDown: [0, -10] })[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, ...by));
      return true;
    },
    describe: () => describe(mode, state),
  });
  if (slider) el(slider.key).addEventListener('input', () => change({ ...state, [slider.key]: +el(slider.key).value }));
  el('reset').addEventListener('click', () => change(opening()));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('transcendence-charts', mount);
