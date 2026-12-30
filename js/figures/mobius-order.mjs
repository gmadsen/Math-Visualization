// ABOUTME: The live order-of-composition figure (mobius-transformations w-order): the reader moves a number, watches it
// ABOUTME: pass through two maps, and predicts where it ends when the maps are swapped.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-order"; markup and static
// form come from widgets/mobius-order/index.mjs.

import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { CATCH, HALF, MARKS, NEAR, START, TICK_PX, numberAt, readoutTeX, scene, verdict } from './mobius-order-scene.mjs';

const KEY_STEP = 0.1, FINE_STEP = 0.01;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const first = /** @type {HTMLSelectElement} */ (el('first')), second = /** @type {HTMLSelectElement} */ (el('second'));
  const check = /** @type {HTMLButtonElement} */ (el('check')), show = /** @type {HTMLButtonElement} */ (el('show'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = { ...START }, guessed = false;

  function draw() {
    redraw();
    check.disabled = !state.revealed && !guessed;
    check.textContent = state.revealed ? 'Hide the answer' : 'Check my guess';
    show.disabled = state.revealed;
    setReadout(el('out'), readoutTeX(state));
  }
  /** @param {number} within */
  function settle(within) {
    const v = verdict(state), right = v.off !== null && v.off <= within;
    if (right) state.guess = v.forced;
    return right;
  }
  /** @param {string} q @param {number | null} to */
  function move(q, to) {
    if (q === 'G') { state.guess = to; guessed = true; if (state.revealed) settle(CATCH); } else state.x = to;
    draw();
  }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Does the order matter?',
    description: 'Two columns of three number lines. On the left a number z passes through P and then Q; on the right through Q and then P, with G, your guess for where it ends.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (q, p) => move(q, numberAt(cur, q === 'G' ? 1 : 0, p)),
    onKey: (q, e) => {
      const z = q === 'G' ? state.guess : state.x, step = e.shiftKey ? FINE_STEP : KEY_STEP;
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (e.key === 'End') move(q, null);
      else if (e.key === 'Home') move(q, 0);
      else if (!dir) return false;
      // Past the right end is infinity, and one step back from it the end again.
      else if (z === null) { if (dir < 0) move(q, HALF); } else if (z + dir * step > HALF + 1e-9) move(q, null);
      else move(q, Math.max(-HALF, +(z + dir * step).toFixed(6)));
      return true;
    },
    describe: (q) => { const z = q === 'G' ? state.guess : state.x; return `${q === 'G' ? 'G, your guess,' : 'z'} = ${plain(z === null ? null : [z, 0])}. Arrow keys move it, End sends it to infinity.`; },
  });

  check.addEventListener('click', () => {
    if (state.revealed) { state.revealed = false; guessed = false; draw(); return; }
    publish(widget, 'prediction', settle(NEAR) ? 'correct' : 'wrong');
    state.revealed = true;
    draw();
  });
  show.addEventListener('click', () => { publish(widget, 'prediction', 'shown'); state.revealed = true; draw(); });
  for (const menu of [first, second]) menu.addEventListener('change', () => { state = { ...state, first: first.value, second: second.value, revealed: false }; guessed = false; draw(); });
  el('reset').addEventListener('click', () => { state = { ...START, first: first.value, second: second.value }; guessed = false; draw(); });
  draw();
}

mountAll('mobius-order', mount);
