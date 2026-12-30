// ABOUTME: The live "linear map becomes a fraction" figure (mobius-transformations w-lines): the reader turns a line
// ABOUTME: through 0, edits the matrix, and predicts the number the image line stands for.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-lines"; markup and static
// form come from widgets/mobius-lines/index.mjs.

import { mountAll } from './board.mjs';
import { field, parse, plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { mul, scale } from './projective-line.mjs';
import { CATCH, EXAMPLES, HALF, MARKS, NEAR, START, TICK_PX, isReal, opening, placeAt, readoutTeX, scene, verdict } from './mobius-lines-scene.mjs';

/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** @typedef {import('./projective-line.mjs').Mat} Mat */
const KEY_STEP = 0.1, FINE_STEP = 0.01, MAX_TYPED = 1e6;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const example = /** @type {HTMLSelectElement} */ (el('example')), view = /** @type {HTMLSelectElement} */ (el('view'));
  const check = /** @type {HTMLButtonElement} */ (el('check')), show = /** @type {HTMLButtonElement} */ (el('show'));
  const entries = /** @type {HTMLInputElement[]} */ (['a', 'b', 'c', 'd'].map(el));
  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = opening(START), guessed = false;
  /** An entry as the reader typed it (1/3, not 0.333…), until the matrix is changed some other way. @type {(string | undefined)[]} */
  let typed = [];
  let offers = 'infinity';

  function draw() {
    redraw();
    const has = verdict(state) !== undefined;
    check.disabled = !state.revealed && (!guessed || !has);
    check.textContent = state.revealed ? 'Hide the answer' : 'Check my guess';
    show.disabled = state.revealed || !has;
    view.value = state.view;
    // G at infinity has no dot to drag, so the same button brings it back.
    const offer = state.guess ? 'infinity' : 'number';
    if (offer !== offers) { offers = offer; setReadout(el('ginf'), offer === 'number' ? 'Guess a number' : 'Guess $\\infty$'); }
    /** @type {HTMLOptionElement} */ (view.options[0]).disabled = !isReal(state.m.flat());
    state.m.flat().forEach((z, k) => { if (document.activeElement !== entries[k]) { entries[k].value = typed[k] ?? field(z); entries[k].removeAttribute('aria-invalid'); } });
    setReadout(el('out'), readoutTeX(state));
  }
  /** @param {number} within */
  function settle(within) {
    const v = verdict(state), right = !!v && v.off !== null && v.off <= within;
    if (v && right) state.guess = v.forced;
    return right;
  }
  /** Moves v (as a vector, or as the value z), or G. @param {string} q @param {Cx} to */
  function move(q, to) {
    const lines = state.view === 'lines';
    if (q === 'G') {
      state.guess = lines ? [to[0], 0] : to;
      guessed = true;
      if (state.revealed) settle(CATCH);
    } else if (!lines) state.v = [to, [1, 0]];
    else if (to[0] !== 0 || to[1] !== 0) state.v = [[to[0], 0], [to[1], 0]]; // the zero vector spans no line
    draw();
  }
  const placeOf = (/** @type {string} */ q) => /** @type {Cx | null} */ (q === 'G' ? state.guess : state.view === 'lines' ? [state.v[0][0], state.v[1][0]] : state.v[1][0] === 0 && state.v[1][1] === 0 ? null : state.v[0]);

  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'From a matrix to a fraction',
    description: 'Two panels. On the left a line through the origin, spanned by a vector v, meets the line Y = 1 at x. On the right its image under the matrix M meets Y = 1 at T(x), with G, your guess for that point.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (q, p) => move(q, placeAt(cur, q === 'G' ? 1 : 0, p)),
    onKey: (q, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], z = placeOf(q);
      if (!dir || !z) return false;
      const step = e.shiftKey ? FINE_STEP : KEY_STEP;
      const [x, y] = dir.map((v, k) => Math.min(HALF, Math.max(-HALF, +(z[k] + v * step).toFixed(6))));
      move(q, [x, y]);
      return true;
    },
    describe: (q) => { const z = placeOf(q); return q === 'G' ? `G, your guess, = ${plain(z)}. Arrow keys move it.` : state.view === 'lines' ? `v = (${plain([z?.[0] ?? 0, 0])}, ${plain([z?.[1] ?? 0, 0])}). Arrow keys move it.` : `z = ${plain(z)}. Arrow keys move it.`; },
  });

  check.addEventListener('click', () => {
    if (state.revealed) { state.revealed = false; guessed = false; draw(); return; }
    publish(widget, 'prediction', settle(NEAR) ? 'correct' : 'wrong');
    state.revealed = true;
    draw();
  });
  show.addEventListener('click', () => { publish(widget, 'prediction', 'shown'); state.revealed = true; draw(); });
  el('ginf').addEventListener('click', () => {
    const back = /** @type {Cx} */ (EXAMPLES[example.value].guess);
    state.guess = state.guess ? null : state.view === 'lines' ? [back[0], 0] : back;
    guessed = true;
    draw();
  });
  el('scale').addEventListener('click', () => {
    const by = Math.max(...state.m.flat().map((z) => Math.hypot(...z))) < 100 ? -3 : -1 / 3;
    state.m = /** @type {Mat} */ (state.m.map((row) => row.map((z) => /** @type {Cx} */ (scale(z, by).map((v) => +v.toFixed(9) + 0)))));
    typed = [];
    draw();
  });
  entries.forEach((input, k) => {
    input.addEventListener('change', () => {
      const z = parse(input.value);
      if (!z || Math.hypot(...z) > MAX_TYPED) { input.setAttribute('aria-invalid', 'true'); return; }
      input.removeAttribute('aria-invalid');
      const m = /** @type {Mat} */ (state.m.map((row) => row.slice()));
      m[k >> 1][k & 1] = z;
      typed[k] = input.value.trim();
      state.m = m;
      if (!isReal(m.flat())) look('chart');
      draw();
    });
    input.addEventListener('blur', () => draw());
  });
  /** @param {string} to */
  function look(to) {
    if (state.view === to) return;
    const [X, Y] = state.v;
    state.view = /** @type {import('./mobius-lines-scene.mjs').View} */ (to);
    // The chart shows z itself; the plane needs a real vector, short enough to be seen.
    if (to === 'chart') { if (Y[0] !== 0) state.v = [scale(mul(X, [Y[0], -Y[1]]), 1 / (Y[0] ** 2 + Y[1] ** 2)), [1, 0]]; }
    else { if (!isReal([X, Y])) state.v = [[X[0], 0], [1, 0]]; if (state.guess) state.guess = [state.guess[0], 0]; }
  }
  view.addEventListener('change', () => { look(view.value); draw(); });
  const restart = () => { state = opening(example.value); guessed = false; typed = []; draw(); };
  example.addEventListener('change', restart);
  el('reset').addEventListener('click', restart);
  draw();
}

mountAll('mobius-lines', mount);
