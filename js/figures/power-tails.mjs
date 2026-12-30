// ABOUTME: The live figure of powers and their squares (measure-theory w-lp-powers) on JSXGraph: the reader picks the
// ABOUTME: interval and the exponent, with goals from the shared teaching patterns (MVTeach).
// @ts-check
//
// The page loads this module because a widget says data-figure="power-tails";
// its markup comes from widgets/power-tails/index.mjs. All mathematics is in
// power-tails-scene.mjs.

import { mountAll } from './board.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { GOALS, MARKS, START, readoutTeX, scene } from './power-tails-scene.mjs';

/** @typedef {import('./power-tails-scene.mjs').State} State */

/** @param {HTMLElement} widget */
function mount(widget) {
  const el = (/** @type {string} */ part) => /** @type {HTMLElement} */ (document.getElementById(`${widget.id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  let state = START;
  /** @type {any} */ let goals = null;
  const buttons = /** @type {HTMLButtonElement[]} */ ([...widget.querySelectorAll('button[data-set]')]);

  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Powers', description: 'The graphs of a power of x and of its square, on the interval from 0 to 1 or from 1 to 8.',
    marks: MARKS, tickPx: TICK_PX, scene: (w, h, measure) => scene(state, w, h, { measure }),
    moveTo: () => {}, onKey: () => false, describe: () => '',
  });
  function draw() {
    redraw();
    for (const b of buttons) {
      const on = b.dataset.v === String(state[/** @type {'on' | 'a'} */ (b.dataset.set)]);
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    }
    setReadout(el('out'), readoutTeX(state));
  }
  for (const b of buttons) {
    b.addEventListener('click', () => {
      state = /** @type {State} */ (b.dataset.set === 'a' ? { ...state, a: +(b.dataset.v ?? 0) } : { ...state, on: b.dataset.v });
      draw();
      goals?.update();
    });
  }
  goals = MVTeach.targets(el('teach'), {
    targets: GOALS.map((g) => ({ ...g, setup: () => { state = { ...START, on: g.on }; } })),
    state: () => state,
    onSelect: draw,
  });
  draw();
}

mountAll('power-tails', mount);
