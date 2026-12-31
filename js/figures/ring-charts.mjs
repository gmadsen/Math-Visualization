// ABOUTME: The live charts of the page on noncommutative rings: squares of matrices without an inverse, block matrices and
// ABOUTME: the radical, the ordered form of ∂^m x^n, and words that avoid others, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="ring-charts"; its markup comes from
// widgets/ring-charts/index.mjs. All mathematics is in
// ring-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './ring-charts-scene.mjs';

/** @typedef {import('./ring-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./ring-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  square: 'A circle, a dashed blue line that is sent to 0, a yellow line with all images, and a pink piece of it with the images of the images.',
  blocks: 'A square of 36 small squares. Yellow blocks stand on the diagonal, and the squares above them are pink.',
  weyl: 'Bars over the powers of x. The height is the share of the number of each term. The blue bar is the term that would be alone if the order did not count.',
  words: 'Bars over the lengths from 0 to 8. The height is the number of words of this length that contain no forbidden word. A bar with an arrow is higher than the frame.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Noncommutative rings', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('ring-charts', mount);
