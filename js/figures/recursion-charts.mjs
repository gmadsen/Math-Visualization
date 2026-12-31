// ABOUTME: The live charts of the page on difference and functional equations: a linear recursion and its roots, solutions of
// ABOUTME: f(x+1) = x f(x), the Lyness recursion, and an additive function, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="recursion-charts"; its markup comes from
// widgets/recursion-charts/index.mjs. All mathematics is in
// recursion-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './recursion-charts-scene.mjs';

/** @typedef {import('./recursion-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./recursion-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  roots: 'On the left the first terms of a sequence as points joined by lines. On the right the two roots as points of the plane, with the circle of radius 1.',
  gamma: 'A yellow curve that swings around the dashed blue curve of the gamma function. Both pass through the green points at 1, 2, 3 and 4.',
  lyness: 'Points on a closed curve around the fixed point. The start is pink, and dashed lines join the first points.',
  additive: 'The points of the graph with x between minus 1 and 1. They lie on a line only if f of the root of 2 is the root of 2. Two dashed lines bound a narrow strip around x equal to 0.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Difference and functional equations', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('recursion-charts', mount);
