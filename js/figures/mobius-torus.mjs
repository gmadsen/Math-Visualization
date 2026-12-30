// ABOUTME: The live two-period figure (mobius-transformations w-torus): the reader finds a point's place in the
// ABOUTME: parallelogram of a lattice they can reshape, and rolls the parallelogram up into a torus.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-torus"; markup and static
// form come from widgets/mobius-torus/index.mjs.

import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { MARKS, POINTS, START, STEP, TAU_STEP, TICK_PX, combo, coordinates, inView, meant, pointAt, readoutTeX, reduce, scene, snapGuess, snapTau, snapZ, verdict } from './mobius-torus-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
// Checked or dragged this many grid steps from the right place, G takes it exactly.
const NEAR = 1;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const check = /** @type {HTMLButtonElement} */ (el('check')), show = /** @type {HTMLButtonElement} */ (el('show')), glue = /** @type {HTMLInputElement} */ (el('glue'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = { ...START }, guessed = false, asked = 0;

  function draw() {
    redraw();
    check.disabled = !state.revealed && !guessed;
    check.textContent = state.revealed ? 'Hide the answer' : 'Check my guess';
    show.disabled = state.revealed;
    glue.setAttribute('aria-valuetext', state.glue === 0 ? 'flat' : state.glue === 1 ? 'a cylinder' : state.glue === 2 ? 'a torus' : 'part way');
    setReadout(el('out'), readoutTeX(state));
  }
  const settle = () => { state.guess = meant(state, NEAR) ?? state.guess; };
  /** @param {Pt} st */
  function moveZ(st) { const to = snapZ(st); if (inView(to, state.tau)) state = { ...state, z: to }; draw(); }
  /** @param {Pt} st */
  function moveG(st) { state = { ...state, guess: snapGuess(st) }; guessed = true; if (state.revealed) settle(); draw(); }
  /** @param {Pt} p */
  function moveTau(p) {
    const tau = snapTau(p);
    // z keeps its lattice coordinates; if that takes it out of view, its place in the parallelogram stands for it.
    state = { ...state, tau, z: inView(state.z, tau) ? state.z : reduce(state.z) };
    draw();
  }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Which point of the parallelogram is this?',
    description: 'On the left the lattice of all whole combinations of 1 and τ, one parallelogram of it with its opposite edges named a and b, a point z, and your guess G inside the parallelogram. On the right the parallelogram glued along a and then along b into a torus, with the point z on it.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (which, px) => {
      const p = pointAt(cur, px);
      if (which === 'tau') moveTau(p); else (which === 'G' ? moveG : moveZ)(coordinates(p, state.tau));
    },
    onKey: (which, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!dir) return false;
      if (which === 'tau') moveTau([state.tau[0] + dir[0] * TAU_STEP, state.tau[1] + dir[1] * TAU_STEP]);
      else {
        const [a, b] = which === 'G' ? state.guess : state.z, by = e.shiftKey ? 5 * STEP : STEP;
        (which === 'G' ? moveG : moveZ)([a + dir[0] * by, b + dir[1] * by]);
      }
      return true;
    },
    describe: (which) => (which === 'tau' ? `τ = ${plain(state.tau)}. Arrow keys move it.`
      : `${which === 'G' ? 'G, your guess,' : 'z'} = ${combo(which === 'G' ? state.guess : state.z, 'τ').replaceAll('-', '−')}. Left and right change the first number, up and down the multiple of τ.`),
  });

  check.addEventListener('click', () => {
    if (state.revealed) { state.revealed = false; guessed = false; draw(); return; }
    settle();
    publish(widget, 'prediction', verdict(state).equal ? 'correct' : 'wrong');
    state.revealed = true;
    draw();
  });
  show.addEventListener('click', () => { publish(widget, 'prediction', 'shown'); state.revealed = true; draw(); });
  el('next').addEventListener('click', () => {
    do asked = (asked + 1) % POINTS.length; while (!inView(POINTS[asked], state.tau));
    state = { ...state, z: POINTS[asked], guess: START.guess, revealed: false };
    guessed = false;
    draw();
  });
  glue.addEventListener('input', () => { state = { ...state, glue: +glue.value }; draw(); });
  el('reset').addEventListener('click', () => { state = { ...START }; guessed = false; asked = 0; glue.value = String(START.glue); draw(); });
  draw();
}

mountAll('mobius-torus', mount);
