// ABOUTME: The live charts of the page on symbolic dynamics: walks on a graph, words from a line, the digits of a point
// ABOUTME: and the 256 smallest cellular automata, with a point to drag, sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="shift-charts"; its markup comes from
// widgets/shift-charts/index.mjs. All mathematics is in
// shift-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set } from './shift-charts-scene.mjs';

/** @typedef {import('./shift-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./shift-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  graph: 'A graph with the two vertices 1 and 2, and the arrows that you chose.',
  word: 'A line with a staircase below it on a grid. Under it, a row of cells: pink where the staircase goes up, blue where it does not. Beside it, the different words of the chosen length, one in a row; the first is framed, also under the staircase.',
  code: 'The graph of the map that doubles x, with the diagonal, and the way of the point x between them.',
  rule: 'Rows of cells. The yellow row at the top is given, and each blue row below comes from the row above it.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Symbolic dynamics', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('shift-charts', mount);
