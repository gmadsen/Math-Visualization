// ABOUTME: The live three-point rigidity figure (mobius-transformations w-rigid) on JSXGraph: the reader moves two
// ABOUTME: triples and a guess for the image of a fourth point (drag, arrow keys, typed coordinates), then checks it.
// @ts-check
//
// The page loads this module (scripts/lib/topic-shell.mjs) because a widget
// says data-figure="mobius-three-points"; the widget's markup, static form
// included, comes from widgets/mobius-three-points/index.mjs.

import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { CATCH, HALF, HANDLES, MARKS, NEAR, START, TICK_PX, collision, opening, readoutTeX, scene, valueAt, verdict } from './mobius-three-points-scene.mjs';

/** @typedef {import('./mobius-three-points-scene.mjs').Id} Id */
/** @typedef {import('./complex-text.mjs').Val} Val */

const KEY_STEP = 0.1, FINE_STEP = 0.01;
const MAX_TYPED = 1e6; // projective-line.mjs: far inside the range where a value stays distinct from infinity

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const host = /** @type {HTMLElement} */ (el('board')), out = /** @type {HTMLElement} */ (el('out'));
  const example = /** @type {HTMLSelectElement} */ (el('example')), menu = /** @type {HTMLSelectElement} */ (el('point'));
  const re = /** @type {HTMLInputElement} */ (el('re')), im = /** @type {HTMLInputElement} */ (el('im'));
  const check = /** @type {HTMLButtonElement} */ (el('check')), show = /** @type {HTMLButtonElement} */ (el('show'));

  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = opening(START), chosen = /** @type {Id} */ ('G'), guessed = false;

  function draw() {
    redraw();
    fields();
    const hasMap = !collision(state);
    check.disabled = !state.revealed && (!guessed || !hasMap);
    check.textContent = state.revealed ? 'Hide the answer' : 'Check my guess';
    show.disabled = state.revealed || !hasMap;
    setReadout(out, readoutTeX(state));
  }

  // The typed coordinates follow the chosen point; a field being typed in is left alone.
  function fields() {
    menu.value = chosen;
    const z = state.at[chosen];
    [re, im].forEach((input, k) => {
      if (document.activeElement === input && z && input.value !== '' && +input.value === z[k]) return;
      input.value = z ? String(+z[k].toFixed(6)) : '';
      input.placeholder = z ? '' : '∞';
    });
  }

  /** @param {Id} q @param {Val} z */
  function set(q, z) {
    chosen = q;
    if (q === 'G') guessed = true;
    state.at[q] = z;
    // Once D′ is shown, G brought to it takes its place exactly.
    if (q === 'G' && state.revealed) settle(CATCH);
    draw();
  }
  /** @param {number} within */
  function settle(within) {
    const v = verdict(state), right = !!v && v.off !== null && v.off <= within;
    if (v && right) state.at.G = v.forced;
    return right;
  }
  function reveal() {
    state.revealed = true;
    draw();
  }

  const redraw = startPanels(host, {
    title: widget.querySelector('.ttl')?.textContent || 'Three points decide a Möbius map',
    description: 'Two charts of the complex plane: a square grid with points A, B, C, D, and its image under the Möbius map taking A, B, C to A′, B′, C′, with G, your guess for the image of D.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (q, p) => set(/** @type {Id} */ (q), valueAt(cur, HANDLES.find((x) => x.id === q)?.chart ?? 0, p)),
    onKey: (id, e) => {
      const q = /** @type {Id} */ (id), dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], z = state.at[q];
      if (!dir || !z) return false;
      const step = e.shiftKey ? FINE_STEP : KEY_STEP;
      // Kept in the chart: a point stepped out of it would lose the keyboard focus with its drawing.
      const [x, y] = dir.map((v, k) => Math.min(HALF, Math.max(-HALF, +(z[k] + v * step).toFixed(6))));
      set(q, [x, y]);
      return true;
    },
    onFocus: (q) => { chosen = /** @type {Id} */ (q); fields(); },
    describe: (q) => `${HANDLES.find((x) => x.id === q)?.name} = ${plain(state.at[/** @type {Id} */ (q)])}. Arrow keys move it.`,
  });

  check.addEventListener('click', () => {
    if (state.revealed) { state.revealed = false; guessed = false; draw(); return; }
    const right = settle(NEAR);
    publish(widget, 'prediction', right ? 'correct' : 'wrong');
    reveal();
  });
  show.addEventListener('click', () => {
    publish(widget, 'prediction', 'shown');
    reveal();
  });
  const restart = () => { state = opening(example.value); chosen = 'G'; guessed = false; draw(); };
  example.addEventListener('change', restart);
  el('reset').addEventListener('click', restart);
  menu.addEventListener('change', () => { chosen = /** @type {Id} */ (menu.value); fields(); });
  for (const input of [re, im]) {
    input.addEventListener('change', () => {
      const [x, y] = [re, im].map((f) => (f.value === '' ? 0 : +f.value));
      if ([x, y].every((v) => Number.isFinite(v) && Math.abs(v) <= MAX_TYPED)) set(chosen, [x, y]); else fields();
    });
  }
  el('inf').addEventListener('click', () => set(chosen, null));
  draw();
}

mountAll('mobius-three-points', mount);
