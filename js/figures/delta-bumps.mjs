// ABOUTME: The live figure of boxes that shrink to a point mass (functional-analysis w-delta) on JSXGraph: the reader
// ABOUTME: picks a test function and a box, with goals from the shared teaching patterns (MVTeach).
// @ts-check
//
// The page loads this module because a widget says data-figure="delta-bumps";
// its markup comes from widgets/delta-bumps/index.mjs. All mathematics is in
// delta-bumps-scene.mjs.

import { mountAll } from './board.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { GOALS, MARKS, START, count, readoutTeX, scene } from './delta-bumps-scene.mjs';

/** @typedef {import('./delta-bumps-scene.mjs').State} State */

/** @param {HTMLElement} widget */
function mount(widget) {
  const el = (/** @type {string} */ part) => /** @type {HTMLElement} */ (document.getElementById(`${widget.id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  let state = START;
  /** @type {any} */ let goals = null;
  const slider = /** @type {HTMLInputElement} */ (el('k')), buttons = /** @type {HTMLButtonElement[]} */ ([...widget.querySelectorAll('button[data-phi]')]);

  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Boxes and test functions', description: 'On the left a box of area 1 beginning at 0; on the right a test function and its mean over the same interval.',
    marks: MARKS, tickPx: TICK_PX, scene: (w, h, measure) => scene(state, w, h, { measure }),
    moveTo: () => {}, onKey: () => false, describe: () => '',
  });
  function draw() {
    redraw();
    for (const b of buttons) {
      const on = b.dataset.phi === state.phi;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    }
    slider.value = String(state.k);
    slider.setAttribute('aria-valuetext', `n = ${count(state)}`);
    el('k-v').textContent = `n = ${count(state)}`;
    setReadout(el('out'), readoutTeX(state));
  }
  const change = (/** @type {State} */ next) => { state = next; draw(); goals?.update(); };
  for (const b of buttons) b.addEventListener('click', () => change({ ...state, phi: /** @type {State['phi']} */ (b.dataset.phi) }));
  slider.addEventListener('input', () => change({ ...state, k: +slider.value }));
  goals = MVTeach.targets(el('teach'), {
    targets: GOALS.map((g) => ({ ...g, setup: () => { state = { phi: g.phi, k: 0 }; } })),
    state: () => state,
    onSelect: draw,
  });
  draw();
}

mountAll('delta-bumps', mount);
