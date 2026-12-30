// ABOUTME: The live covariance figure (mobius-transformations w-weight): the reader predicts the value of a modular form
// ABOUTME: at γz from its value at z, and sees it turned and stretched by a power of cz + d.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-weight"; markup and
// static form come from widgets/mobius-weight/index.mjs.

import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { FORMS, HIGHEST, MARKS, NEAR, START, STEP, TICK_PX, exact, guessAt, off, pointAt, readoutTeX, scene, snap } from './mobius-weight-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
const NAMED = { i: /** @type {Pt} */ ([0, 1]), rho: /** @type {Pt} */ ([-0.5, Math.sqrt(3) / 2]) };
const KEY_STEP = 0.05;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const form = /** @type {HTMLSelectElement} */ (el('form')), map = /** @type {HTMLSelectElement} */ (el('map'));
  const check = /** @type {HTMLButtonElement} */ (el('check')), show = /** @type {HTMLButtonElement} */ (el('show'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = { ...START }, guessed = false;
  const before = document.querySelector('[data-figure="mobius-modular"]');

  /** Where the reader left z in the figure of the section before, if this chart holds it. @returns {Pt | null} */
  function carried() {
    const p = /** @type {HTMLElement | null} */ (before)?.dataset.point?.split(' ').map(Number);
    return p && p[1] <= HIGHEST ? /** @type {Pt} */ (p) : null;
  }
  function draw() {
    redraw();
    el('carry').disabled = !carried();
    const real = !!FORMS[state.form].value;
    check.disabled = !real || (!state.revealed && !guessed);
    check.textContent = real && state.revealed ? 'Hide the answer' : 'Check my guess';
    show.disabled = !real || state.revealed;
    setReadout(el('out'), readoutTeX(state));
  }
  const settle = () => { const right = off(state) <= NEAR; if (right) state = { ...state, guess: exact(state) }; return right; };
  /** @param {string} which @param {Pt} to */
  function move(which, to) {
    if (which === 'G') { state = { ...state, guess: to }; guessed = true; if (state.revealed) settle(); } else state = { ...state, z: to };
    draw();
  }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Where does the value go?',
    description: 'On the left the upper half-plane with a point z, its image γz under a modular map, and the number cz + d as an arrow from 0. On the right the plane of values with f(z) and your guess G for f(γz).',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (which, p) => move(which, which === 'G' ? guessAt(cur, p) : pointAt(cur, p)),
    onKey: (which, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!dir) return false;
      const by = (which === 'G' ? KEY_STEP : STEP) * (e.shiftKey ? 4 : 1);
      if (which === 'G') move('G', /** @type {Pt} */ ([0, 1].map((k) => Math.min(1, Math.max(-1, +(state.guess[k] + dir[k] * by).toFixed(6))))));
      else move('z', snap([state.z[0] + dir[0] * by, state.z[1] + dir[1] * by]));
      return true;
    },
    describe: (which) => (which === 'z' ? `z = ${plain(state.z)}. Arrow keys move it.` : `G, your guess, = ${plain([state.guess[0] * cur.R, state.guess[1] * cur.R])}. Arrow keys move it.`),
  });

  check.addEventListener('click', () => {
    if (state.revealed) { state = { ...state, revealed: false }; guessed = false; draw(); return; }
    publish(widget, 'prediction', settle() ? 'correct' : 'wrong');
    state = { ...state, revealed: true };
    draw();
  });
  show.addEventListener('click', () => { publish(widget, 'prediction', 'shown'); state = { ...state, revealed: true }; draw(); });
  for (const menu of [form, map]) menu.addEventListener('change', () => { state = { ...state, form: form.value, map: map.value, revealed: false }; guessed = false; draw(); });
  for (const [part, z] of Object.entries(NAMED)) el(part).addEventListener('click', () => move('z', z));
  el('carry').addEventListener('click', () => { const z = carried(); if (z) move('z', z); });
  if (before) new MutationObserver(draw).observe(before, { attributes: true, attributeFilter: ['data-point'] });
  el('reset').addEventListener('click', () => { state = { ...START, form: form.value, map: map.value }; guessed = false; draw(); });
  draw();
}

mountAll('mobius-weight', mount);
