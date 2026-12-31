// ABOUTME: The live charts of the page on electromagnetism: flux out of a loop, polarised light, a moving observer and the field of a
// ABOUTME: pushed charge, with sliders and goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="field-charts"; its markup comes from
// widgets/field-charts/index.mjs. All mathematics is in
// field-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './field-charts-scene.mjs';

/** @typedef {import('./field-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./field-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  loop: 'Two charged wires seen from the end, and a circle. Arrows on the circle show the electric field, green for outward and pink for inward.',
  polar: 'The path of the electric field vector of a light wave at one place, with spokes at equal steps of time.',
  observer: 'A plane with the electric field across and the magnetic field up. A violet curve shows what observers with different speeds measure, with a violet point for the observer at rest and a yellow one for the chosen observer.',
  news: 'Twelve field lines of a charge that was pushed. Inside a ring they come from its present place, outside from the old one; on the ring they are joined by arcs.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Electromagnetism', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = /** @type {Record<string, [number, number]>} */ ({ ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowLeft: [-1, 0], ArrowDown: [0, -1], PageUp: [10, 0], PageDown: [-10, 0] })[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, ...by));
      return true;
    },
    describe,
  });
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change({ ...state, [key]: +(+el(key).value).toFixed(digits) }));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('field-charts', mount);
