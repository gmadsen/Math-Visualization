// ABOUTME: The live moving-observer figure (mobius-transformations w-sky): the reader says where a star will be seen, then
// ABOUTME: changes the speed, the heading and the star, on the sky as a sphere and as the complex plane.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-sky"; markup and static
// form come from widgets/mobius-sky/index.mjs. Nothing moves by itself.
// Without WebGL the plane and all controls still work.

import { inSky } from './celestial.mjs';
import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { finite, value } from './projective-line.mjs';
import { AXES, HALF, MARKS, REACH, START, TICK_PX, VIEW, answer, pointAt, readoutTeX, scene, solid } from './mobius-sky-scene.mjs';
import { startStage } from './stage.mjs';

const KEY_STEP = 0.1, FINE_STEP = 0.01;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const guess = /** @type {HTMLSelectElement} */ (el('guess')), axis = /** @type {HTMLSelectElement} */ (el('axis')), speed = /** @type {HTMLInputElement} */ (el('eta'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {ReturnType<typeof startStage> | null} */ let stage = null;
  let state = { ...START };

  function draw() {
    redraw();
    stage?.draw();
    el('check').disabled = state.revealed || !guess.value;
    el('show').disabled = guess.disabled = state.revealed;
    speed.value = String(state.eta);
    speed.setAttribute('aria-valuetext', `rapidity ${state.eta}, ${Math.tanh(state.eta).toFixed(2)} of the speed of light`);
    setReadout(el('out'), readoutTeX(state));
  }
  /** @param {Partial<typeof state>} change */
  function set(change) { state = { ...state, ...change, said: '' }; draw(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Where do you see the star?',
    description: 'The sky as the complex plane: each star is a dot. S is the star to move. Once the guess is checked, pink dots show where a moving observer sees the stars.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (_, p) => set({ S: pointAt(cur, p) }),
    onKey: (_, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], v = value(state.S);
      if (!dir || !v) return false;
      const by = e.shiftKey ? FINE_STEP : KEY_STEP, [x, y] = dir.map((d, i) => Math.min(HALF, Math.max(-HALF, +(v[i] + d * by).toFixed(6))) + 0);
      set({ S: finite(x, y) });
      return true;
    },
    describe: () => `S, a star at z = ${plain(value(state.S))}; the heading is ${plain(value(inSky(AXES[state.axis].u)))}. Arrow keys move it.`,
  });
  const flat = (/** @type {unknown} */ err) => {
    widget.dataset.stage = 'none';
    console.info(`figure mobius-sky (#${id}): the plane only:`, err);
  };
  try {
    stage = startStage(el('stage'), {
      failed: flat,
      label: 'The sky as a sphere with you in the middle. Lines run from the star S, as seen standing still and as seen moving, to you.',
      solid: () => solid(state), view: VIEW, reach: REACH,
    });
  } catch (err) { flat(err); }
  for (const [part, view] of /** @type {[string, [number, number]][]} */ ([['above', [-90, 89.9]], ['home', VIEW]])) el(part).addEventListener('click', () => stage?.look(...view));

  guess.addEventListener('change', draw);
  el('check').addEventListener('click', () => {
    publish(widget, 'prediction', guess.value === answer(state) ? 'correct' : 'wrong');
    state = { ...state, revealed: true, said: guess.value };
    draw();
  });
  el('show').addEventListener('click', () => { publish(widget, 'prediction', 'shown'); state = { ...state, revealed: true }; draw(); });
  speed.addEventListener('input', () => set({ eta: +speed.value }));
  el('turn').addEventListener('click', () => set({ eta: -state.eta + 0 }));
  // A new heading is a new question.
  axis.addEventListener('change', () => { guess.value = ''; set({ axis: axis.value, revealed: false }); });
  el('reset').addEventListener('click', () => { guess.value = ''; stage?.look(...VIEW); set({ ...START, axis: axis.value }); });
  draw();
}

mountAll('mobius-sky', mount);
