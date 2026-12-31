// ABOUTME: The live charts of the page on universal algebra: the table of an operation, a congruence on a ring of twelve
// ABOUTME: elements, three lattices and the functions of two inputs, with points to drag, sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="table-charts"; its markup comes from
// widgets/table-charts/index.mjs. All mathematics is in
// table-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set } from './table-charts-scene.mjs';

/** @typedef {import('./table-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./table-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  law: 'The table of an operation on the numbers 0 to 4, with a colour for each value.',
  glue: 'The numbers 0 to 11 in a ring, with arrows for the map. Elements of the same class are joined by a coloured line.',
  triple: 'A lattice with lines going up, and the points a, b and c at its elements. A green and a violet half ring mark the two results.',
  gate: 'The tables of the 16 functions of two inputs. The ones that can be made are green, and the two chosen ones have a yellow frame.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Universal algebra', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('table-charts', mount);
