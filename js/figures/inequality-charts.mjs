// ABOUTME: The live charts of the page on inequalities: power means, two areas over a rectangle, triples that are more or less
// ABOUTME: even, and averages of a sequence, with points to drag, sliders and goals (MVTeach).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="inequality-charts"; its markup comes from
// widgets/inequality-charts/index.mjs. All mathematics is in
// inequality-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, describe, moved, nudged, opening, pointAt, readoutTeX, scene, set, shown } from './inequality-charts-scene.mjs';

/** @typedef {import('./inequality-charts-scene.mjs').Mode} Mode */
/** @typedef {import('./inequality-charts-scene.mjs').State} State */

const DESCRIPTIONS = {
  means: 'On the left two green bars for the numbers a and b and a pink line at the height of their mean. On the right the mean for each power p, a yellow curve that rises from the smaller number to the larger one, which are dashed lines, with a pink point at the chosen p.',
  young: 'On the left a yellow curve that starts at 0 and rises, a blue area below it, a green area to the left of it, and a dashed rectangle with the corner (u, v). The two areas cover the rectangle. On the right a bar for the product u v and a bar for the sum of the two areas.',
  spread: 'On the left a triangle with the points x and y and a pink polygon whose corners are the six orders of x. On the right two broken lines from 0 to 12 for the sums of the largest numbers of x and of y.',
  hardy: 'On the left ten yellow bars that become shorter and ten blue points for the averages, which lie above the bars. On the right the ratio of the two sums of squares, a yellow curve that rises with the number of terms and stays below a dashed line at 4.',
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
    title: widget.querySelector('.ttl')?.textContent || 'Inequalities', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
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

mountAll('inequality-charts', mount);
