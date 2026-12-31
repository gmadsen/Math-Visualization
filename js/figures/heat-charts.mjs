// ABOUTME: The live charts of the page on thermodynamics and heat: a gas on a rectangular cycle, Carnot's engine, van der Waals'
// ABOUTME: curve with Maxwell's two areas and heat in a rod, with sliders, a point to drag and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="heat-charts"; its markup comes from
// widgets/heat-charts/index.mjs. All mathematics is in
// heat-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './heat-charts-scene.mjs';

/** @typedef {import('./heat-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./heat-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  cycle: 'On the left the plane of volume and pressure with a rectangle from the point (1, 1) to a corner to drag; pink sides take in heat, blue sides give it back. On the right bars for the heat taken in, the heat given back and the work.',
  engine: 'On the left a rectangle of temperature over entropy, its blue part below the low temperature and its yellow part between the two temperatures. On the right bars for the heat taken in, the heat given back and the work.',
  vapour: 'On the left the yellow pressure curve over the volume and a dashed blue level; the areas between them are green below the level and pink above it. On the right the two areas as bars.',
  rod: 'On the left the temperature along the rod as a yellow curve, the start in grey and the final temperature in blue, both dashed. On the right the gain of entropy over time as a green curve with a pink point for the present time.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Thermodynamics and heat', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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
  for (const { key, digits } of SLIDERS[mode]) el(key).addEventListener('input', () => change(set(mode, state, key, +(+el(key).value).toFixed(digits))));
  el('reset').addEventListener('click', () => change(opening(mode)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('heat-charts', mount);
