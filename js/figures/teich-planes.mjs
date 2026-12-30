// ABOUTME: The live charts of the Teichmüller theory page: the torus of a point of the half-plane, the least stretching between
// ABOUTME: two tori, and lengths under a twist, with points the reader moves and goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="teich-planes"; its markup comes from
// widgets/teich-planes/index.mjs. All mathematics is in
// teich-planes-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './teich-planes-scene.mjs';

/** @typedef {import('./teich-planes-scene.mjs').Mode} Mode */
/** @typedef {import('./teich-planes-scene.mjs').State} State */

const DESCRIPTIONS = {
  torus: 'Left, a point τ of the upper half-plane and the point τ₀ of the standard region that gives the same torus. Right, the lattice of 1 and τ at area 1, with its shortest vector.',
  stretch: 'Left, a point τ and the hyperbolic circle around i through it. Right, a circle and the ellipse to which the linear map from the torus of i to the torus of τ takes it.',
  twist: 'The length of the curve γ, which does not change with the shift t, and the lengths of two curves that cross it once. Both grow when t is far from their lowest point.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Teichmüller theory', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change({ ...state, [key]: +(+el(key).value).toFixed(digits) }));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('teich-planes', mount);
