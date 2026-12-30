// ABOUTME: The live charts of the fluid dynamics page: points moved in the plane or along a line, one slider, with
// ABOUTME: goals from the shared teaching patterns (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="fluid-charts"; its markup comes from
// widgets/fluid-charts/index.mjs. All mathematics is in
// fluid-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDER, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './fluid-charts-scene.mjs';

/** @typedef {import('./fluid-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./fluid-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  lines: 'A flow whose direction changes with time: streamlines of this moment, the path of one particle from the left edge, and a line of dye released there.',
  loop: 'Three vortices of strength plus 2, plus 1 and minus 3, and a circular loop.',
  pair: 'Two vortices with arrows for their velocities, and the circles or lines they travel along.',
  pipe: 'The speed of a fluid across a pipe, a parabola that is zero at both walls. The dashed curve is the profile at the start.',
  stretch: 'The vorticity of a vortex against the distance from its axis, a bell shape. The dashed curve is the one at the start.',
  zoom: 'The power one minus d over p against p, for the dimensions 2, 3 and 4, with the chosen one marked.',
};

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  const slider = SLIDER[mode];
  let state = opening();
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {any} */ let goals = null;

  function draw() {
    redraw();
    el(slider.key).value = String(state[slider.key]); el(`${slider.key}-v`).textContent = String(state[slider.key]);
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {State} next */
  function change(next) { state = next; draw(); goals?.update(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Fluid dynamics', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(mode, cur, at))),
    onKey: (mark, e) => {
      const by = /** @type {Record<string, [number, number]>} */ ({ ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowLeft: [-1, 0], ArrowDown: [0, -1], PageUp: [0, 10], PageDown: [0, -10] })[e.key];
      if (!by) return false;
      change(nudged(mode, state, mark, ...by));
      return true;
    },
    describe: () => describe(mode, state),
  });
  el(slider.key).addEventListener('input', () => change({ ...state, [slider.key]: +(+el(slider.key).value).toFixed(2) }));
  el('reset').addEventListener('click', () => change(opening()));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  draw();
}

mountAll('fluid-charts', mount);
