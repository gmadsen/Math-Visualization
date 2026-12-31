// ABOUTME: The live charts of the page on spectral sequences: a small filtered complex page by page, circle bundles, loops on
// ABOUTME: spheres, and the Adams sequence up to column 15, with sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="sequence-charts"; its markup comes from
// widgets/sequence-charts/index.mjs. All mathematics is in
// sequence-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './sequence-charts-scene.mjs';

/** @typedef {import('./sequence-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./sequence-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  pages: 'Five named points: a and b in the upper row, u, v and w in the lower row, each at its level. Arrows lead from a to u and from b to v. A dashed arrow waits for a later page, a pink one acts now, and after that both of its ends are gone.',
  bundle: 'Two tables with two rows. On the left page 2 with blue points for the integers and pink arrows. On the right the last page, where yellow points are finite groups.',
  loops: 'Two columns of points, blue at 0 and yellow at n. On page n pink arrows lead from each yellow point to a blue one further up.',
  adams: 'Points in columns from 0 to 15. Vertical lines join points to towers. The marked column is shaded, and pink arrows lead from column 15 to column 14.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Spectral sequences', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('sequence-charts', mount);
