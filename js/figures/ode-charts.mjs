// ABOUTME: The live charts of the page on ordinary differential equations: a slope field, waiting solutions, Picard steps,
// ABOUTME: resonance and shooting, with points, sliders and goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="ode-charts"; its markup comes from
// widgets/ode-charts/index.mjs. All mathematics is in
// ode-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './ode-charts-scene.mjs';

/** @typedef {import('./ode-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./ode-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  slope: 'Short strokes show the slope x minus t at many points. A curve follows them from the start point in both directions.',
  wait: 'A solution that is 0 up to a time c and then a parabola. Fainter curves show other solutions with the same start.',
  iterate: 'The tangent function, which solves the equation, and a polynomial from a number of Picard steps. The polynomial stays below.',
  resonance: 'The size of the oscillation against the frequency of the force. With little friction there is a high hill near frequency 1. A dashed line stands at height 1.',
  shoot: 'A solution that starts at 0 and is followed up to pi. Dots mark its zeros on the way and its end.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Ordinary differential equations', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('ode-charts', mount);
