// ABOUTME: The live image-of-a-circle figure (mobius-transformations w-invert): the reader says whether 1/z turns the
// ABOUTME: circle into a line or a circle, checks, and then moves the circle through the change.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-invert"; markup and static
// form come from widgets/mobius-invert/index.mjs.

import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { CIRCLES, MARKS, START, STEP, TICK_PX, answer, handle, moved, placeAt, readoutTeX, scene } from './mobius-invert-scene.mjs';

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const guess = /** @type {HTMLSelectElement} */ (el('guess'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = { ...START }, shown = 0;

  function draw() {
    redraw();
    el('check').disabled = !state.revealed && !guess.value;
    el('check').textContent = state.revealed ? 'Hide the image' : 'Check my guess';
    el('show').disabled = guess.disabled = state.revealed;
    setReadout(el('out'), readoutTeX(state));
  }
  /** @param {string} mark @param {import('./projective-line.mjs').Cx} to */
  function move(mark, to) {
    state = moved(state, mark === 'c' ? { c: to } : { r: Math.abs(to[0] - state.c[0]) });
    draw();
  }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Circle or line?',
    description: 'On the left a circle in the z plane, with its centre c, a handle r on its edge, and 0 marked. On the right its image under 1/z, once you have checked your guess.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (mark, p) => move(mark, placeAt(cur, p)),
    onKey: (mark, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!dir) return false;
      const by = e.shiftKey ? 4 * STEP : STEP;
      state = moved(state, mark === 'c' ? { c: [state.c[0] + dir[0] * by, state.c[1] + dir[1] * by] } : { r: state.r + (dir[0] + dir[1]) * by });
      draw();
      return true;
    },
    describe: (mark) => (mark === 'c' ? `c, the centre, = ${plain(state.c)}. Arrow keys move it.` : `r, the radius, = ${state.r}; its handle is at ${plain(handle(state))}. Arrow keys change it.`),
  });
  guess.addEventListener('change', draw);
  el('check').addEventListener('click', () => {
    if (state.revealed) { state = { ...state, revealed: false, said: '' }; guess.value = ''; draw(); return; }
    publish(widget, 'prediction', guess.value === answer(state) ? 'correct' : 'wrong');
    state = { ...state, revealed: true, said: guess.value };
    draw();
  });
  el('show').addEventListener('click', () => { publish(widget, 'prediction', 'shown'); state = { ...state, revealed: true, said: '' }; draw(); });
  /** @param {number} k */
  const open = (k) => { shown = k; guess.value = ''; state = { ...START, ...CIRCLES[k] }; draw(); };
  el('next').addEventListener('click', () => open((shown + 1) % CIRCLES.length));
  el('reset').addEventListener('click', () => open(0));
  draw();
}

mountAll('mobius-invert', mount);
