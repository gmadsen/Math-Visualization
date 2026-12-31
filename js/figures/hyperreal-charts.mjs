// ABOUTME: The live charts of the page on nonstandard analysis: products of small and large numbers, one piece that decides,
// ABOUTME: a curve under a microscope, and a walk with many small steps, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="hyperreal-charts"; its markup comes from
// widgets/hyperreal-charts/index.mjs. All mathematics is in
// hyperreal-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './hyperreal-charts-scene.mjs';

/** @typedef {import('./hyperreal-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./hyperreal-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  sizes: 'On the left the first 20 terms of two sequences, pink points for x and blue points for y. On the right yellow points for the terms of the product.',
  vote: 'On the left a hexagon whose corners are the remainders 0 to 5 modulo 6, with the chosen one in pink. On the right 18 terms of the sequence as points, those with the chosen remainder in pink.',
  zoom: 'On the left the curve |x^2 - 1|, a yellow line with corners at -1 and 1, and a pink window around the chosen point. On the right the window enlarged, with the curve in yellow and its tangent as a dashed line.',
  walk: 'On the left a yellow zigzag path from the time 0 to the time 1 that goes up or down by the same amount at each step. On the right the typical distance from 0 at the end for each number of steps, with a dashed line at 1.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Nonstandard analysis', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = /** @type {Record<string, [number, number]>} */ ({ ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowLeft: [-1, 0], ArrowDown: [0, -1], PageUp: [10, 0], PageDown: [-10, 0] })[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, ...by));
      return true;
    },
    describe: (mark) => describe(mode, state, mark),
  });
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change(set(mode, state, key, +(+el(key).value).toFixed(digits))));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('hyperreal-charts', mount);
