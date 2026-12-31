// ABOUTME: The live charts of the page on arithmetic dynamics: rational points with finite orbits, orbits on a clock,
// ABOUTME: the canonical height as a limit, and a 2-adic map read as odd and even, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="orbit-charts"; its markup comes from
// widgets/orbit-charts/index.mjs. All mathematics is in
// orbit-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set } from './orbit-charts-scene.mjs';

/** @typedef {import('./orbit-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./orbit-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  points: 'A line of numbers. Each marked fraction has a finite orbit, and an arrow leads to its image. Yellow points lie on cycles, blue ones do not.',
  clock: 'The values of the orbit of 0 on a clock, one step after the other. The blue part comes once, the yellow part is the cycle, the pink point is the first value that comes again.',
  height: 'The height after n steps, divided by 2 to the power n, for n from 0 to 8. A dashed line marks the limit.',
  bits: 'Two rows of eight circles, one for x and one for y. A filled circle is an odd number of the orbit, an empty one an even number. A dashed line marks the first difference.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Arithmetic dynamics', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('orbit-charts', mount);
