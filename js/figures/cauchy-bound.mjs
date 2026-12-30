// ABOUTME: The live figure of Cauchy's bound on larger and larger circles (complex-analysis w-liouville) on JSXGraph:
// ABOUTME: the reader picks a function and moves the radius, with goals from the shared teaching patterns (MVTeach).
// @ts-check
//
// The page loads this module because a widget says data-figure="cauchy-bound";
// its markup comes from widgets/cauchy-bound/index.mjs. All mathematics is in
// cauchy-bound-scene.mjs.

import { mountAll } from './board.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { GOALS, MARKS, START, radius, readoutTeX, scene } from './cauchy-bound-scene.mjs';

/** @typedef {import('./cauchy-bound-scene.mjs').State} State */

/** @param {HTMLElement} widget */
function mount(widget) {
  const el = (/** @type {string} */ part) => /** @type {HTMLElement} */ (document.getElementById(`${widget.id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  let state = START;
  /** @type {any} */ let goals = null;
  const slider = /** @type {HTMLInputElement} */ (el('k')), buttons = /** @type {HTMLButtonElement[]} */ ([...widget.querySelectorAll('button[data-fn]')]);

  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Cauchy’s bound', description: 'The bound for the derivative at 0 against the radius of the circle, with a power-of-two scale on both axes.',
    marks: MARKS, tickPx: TICK_PX, scene: (w, h, measure) => scene(state, w, h, { measure }),
    moveTo: () => {}, onKey: () => false, describe: () => '',
  });
  function draw() {
    redraw();
    for (const b of buttons) {
      const on = b.dataset.fn === state.fn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    }
    slider.value = String(state.k);
    slider.setAttribute('aria-valuetext', `R = ${radius(state)}`);
    el('k-v').textContent = `R = ${radius(state)}`;
    setReadout(el('out'), readoutTeX(state));
  }
  const change = (/** @type {State} */ next) => { state = next; draw(); goals?.update(); };
  for (const b of buttons) b.addEventListener('click', () => change({ ...state, fn: /** @type {State['fn']} */ (b.dataset.fn) }));
  slider.addEventListener('input', () => change({ ...state, k: +slider.value }));
  goals = MVTeach.targets(el('teach'), {
    targets: GOALS.map((g) => ({ ...g, setup: () => { state = { fn: g.fn, k: 0 }; } })),
    state: () => state,
    onSelect: draw,
  });
  draw();
}

mountAll('cauchy-bound', mount);
