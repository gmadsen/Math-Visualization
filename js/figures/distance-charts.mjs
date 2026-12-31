// ABOUTME: The live charts of the page on metric geometry: comparison triangles, shortest paths on a cone, thin triangles of the
// ABOUTME: hyperbolic plane, and points that copy a circle, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="distance-charts"; its markup comes from
// widgets/distance-charts/index.mjs. All mathematics is in
// distance-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './distance-charts-scene.mjs';

/** @typedef {import('./distance-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./distance-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  triangle: 'On the left a yellow triangle with equal sides in the surface of curvature k, seen from the corner A, and the dashed blue flat triangle with the same sides. On the right the distance from A along the opposite side for both.',
  cone: 'On the left the smaller sector between A and B, spread flat, with the yellow shortest path. On the right the blue curve of the distance for each angle, with a yellow point at the chosen one.',
  thin: 'On the left a triangle in the disc model of the hyperbolic plane, with a pink line from the middle of a side to the nearest other side. On the right the length of this line for each side length: the yellow curve stays below 0.9, the dashed blue line for flat triangles grows.',
  net: 'A circle with yellow points at equal steps and a thin blue disc around each. The covered part of the circle is green, the gaps are pink.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Metric geometry', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('distance-charts', mount);
