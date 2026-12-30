// ABOUTME: The live one-period figure (mobius-transformations w-period): the reader looks for a second point with the same
// ABOUTME: q = exp(2πiz), and watches the strips of the plane land on one cylinder and one punctured plane.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-period"; markup and
// static form come from widgets/mobius-period/index.mjs.

import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { MARKS, START, STEP, TICK_PX, inView, meant, pointAt, readoutTeX, scene, snap, verdict } from './mobius-period-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
// Checked or dragged this many grid steps from a right point, G takes it exactly.
const NEAR = 1;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const check = /** @type {HTMLButtonElement} */ (el('check')), show = /** @type {HTMLButtonElement} */ (el('show'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = { ...START }, guessed = false;
  const shifted = (/** @type {Pt} */ d) => /** @type {Pt} */ ([+(state.z[0] + d[0]).toFixed(6), +(state.z[1] + d[1]).toFixed(6)]);

  function draw() {
    redraw();
    check.disabled = !state.revealed && !guessed;
    check.textContent = state.revealed ? 'Hide the answer' : 'Check my guess';
    show.disabled = state.revealed;
    el('one').disabled = !inView(shifted([1, 0]));
    el('i').disabled = !inView(shifted([0, 1]));
    setReadout(el('out'), readoutTeX(state));
  }
  const settle = () => { state.guess = meant(state, NEAR) ?? state.guess; };
  /** @param {string} which @param {Pt} to */
  function move(which, to) {
    if (which === 'G') { state = { ...state, guess: to }; guessed = true; if (state.revealed) settle(); } else state = { ...state, z: to };
    draw();
  }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Which other points have this q?',
    description: 'On the left the plane cut into vertical strips of width 1, with a point z and your guess G. In the middle the cylinder made by gluing the two edges of a strip. On the right q = exp(2πiz), with the unit circle, the image of the real line, and a hole at 0.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (which, p) => move(which, pointAt(cur, p)),
    onKey: (which, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!dir) return false;
      const p = which === 'G' ? state.guess : state.z, by = e.shiftKey ? 4 * STEP : STEP;
      move(which, snap([p[0] + dir[0] * by, p[1] + dir[1] * by]));
      return true;
    },
    describe: (which) => `${which === 'G' ? 'G, your guess,' : 'z'} = ${plain(which === 'G' ? state.guess : state.z)}. Arrow keys move it.`,
  });

  check.addEventListener('click', () => {
    if (state.revealed) { state.revealed = false; guessed = false; draw(); return; }
    settle();
    publish(widget, 'prediction', verdict(state) === 'equal' ? 'correct' : 'wrong');
    state.revealed = true;
    draw();
  });
  show.addEventListener('click', () => { publish(widget, 'prediction', 'shown'); state.revealed = true; draw(); });
  el('one').addEventListener('click', () => move('z', shifted([1, 0])));
  el('i').addEventListener('click', () => move('z', shifted([0, 1])));
  el('reset').addEventListener('click', () => { state = { ...START }; guessed = false; draw(); });
  draw();
}

mountAll('mobius-period', mount);
