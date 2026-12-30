// ABOUTME: The live charts of counterexamples.html: a theorem with one condition dropped, where the reader moves points of
// ABOUTME: the figure to break its conclusion and to repair it, with goals (MVTeach); a mode per widget (data-mode).
// @ts-check
//
// The markup is in counterexamples.html, a hand-written page; its static
// form is put there by scripts/test-dropped-condition.mjs --write. The mathematics is in
// dropped-charts-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { GOALS, MARKS, chartOf, describe, moved, nudged, opening, pointAt, readoutTeX, scene } from './dropped-charts-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';

/** @typedef {import('./dropped-charts-scene.mjs').Mode} Mode */

const DESCRIPTIONS = {
  slope: 'The graph of a function with two points a and b on it, joined by a dashed line. Pink circles mark points without a derivative, and a green line touches the graph where its slope is the average slope.',
  limit: 'The first eight functions of a sequence in blue, and the smallest function above all of them in yellow.',
};
const KEYS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  let state = opening();
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {any} */ let goals = null;

  function draw() {
    redraw();
    if (mode === 'limit') { el('k').value = String(state.k); el('k-v').textContent = String(state.k); }
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {import('./dropped-charts-scene.mjs').State} next */
  function change(next) { state = next; draw(); goals?.update(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'A theorem with one condition dropped', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (mark, at) => change(moved(mode, state, mark, pointAt(cur, chartOf(mode, state), at))),
    onKey: (mark, e) => {
      const by = KEYS[/** @type {keyof typeof KEYS} */ (e.key)];
      if (by) change(nudged(mode, state, mark, by));
      return !!by;
    },
    describe: (mark) => describe(mode, state, mark),
  });
  if (mode === 'limit') el('k').addEventListener('input', () => change({ ...state, k: +el('k').value }));
  el('reset').addEventListener('click', () => change(opening(state.goal)));
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode].map((g, i) => ({ ...g, setup: () => { state = opening(i); draw(); } })), state: () => state });
  draw();
}

mountAll('dropped-charts', mount);
