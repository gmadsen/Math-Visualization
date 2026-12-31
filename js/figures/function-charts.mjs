// ABOUTME: The live charts of the page on special functions: rivals of the Gamma function, Legendre products, a rule with two
// ABOUTME: nodes, a multipole series and Bessel functions, with sliders, points and goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="function-charts"; its markup comes from
// widgets/function-charts/index.mjs. All mathematics is in
// function-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './function-charts-scene.mjs';

/** @typedef {import('./function-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./function-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  gamma: 'A function through the points (1,1), (2,1), (3,2) and (4,6). A dashed curve shows the Gamma function. Thick parts show where the logarithm bends down.',
  product: 'The product of two Legendre polynomials between minus 1 and 1. Strokes fill the area, in one color above the axis and in another below.',
  nodes: 'A power of x and the straight line that meets it at two nodes a and b.',
  multipole: 'The potential of a source and the sum of the first terms of its series, against the cosine of the angle.',
  bessel: 'A Bessel function and the simple wave that it approaches far out.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Special functions', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change({ ...state, [key]: +(+el(key).value).toFixed(digits) }));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('function-charts', mount);
