// ABOUTME: The live charts of the conformal field theory page: correlations in the plane and on a cylinder, the cross-ratio of
// ABOUTME: four points, and energies on a ring, with points the reader moves and goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="conformal-charts"; its markup comes from
// widgets/conformal-charts/index.mjs. All mathematics is in
// conformal-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './conformal-charts-scene.mjs';

/** @typedef {import('./conformal-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./conformal-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  ring: 'The correlation of two spins against their distance: in the plane it falls like a power, on a cylinder exponentially.',
  cross: 'Left, three fixed points on a circle and a fourth one. Right, the cross-ratio of the four points in the complex plane.',
  levels: 'The three lowest energies of the critical magnet on a ring against its length. All of them go to 0 like 1 over the length, the lowest one from below.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Conformal field theory', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('conformal-charts', mount);
