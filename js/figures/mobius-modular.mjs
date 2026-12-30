// ABOUTME: The live modular-invariance figure (mobius-transformations w-modular): the reader carries a point into the
// ABOUTME: standard domain with the moves S and T, watching q change and j stay.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-modular"; markup and
// static form come from widgets/mobius-modular/index.mjs.

import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { MARKS, MOST, START, STEP, TICK_PX, arrival, finish, pointAt, readoutTeX, scene, settled, snap } from './mobius-modular-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./mobius-modular-scene.mjs').Move} Move */
const NAMED = { i: /** @type {Pt} */ ([0, 1]), rho: /** @type {Pt} */ ([-0.5, Math.sqrt(3) / 2]) };

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const group = /** @type {HTMLSelectElement} */ (el('group')), letters = /** @type {HTMLInputElement} */ (el('letters'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = { ...START };

  function draw() {
    redraw();
    const full = state.moves.length >= MOST;
    el('T').disabled = el('t').disabled = full;
    el('S').disabled = full || state.group === 'shift';
    el('undo').disabled = !state.moves.length;
    el('show').disabled = !finish(state).length;
    letters.disabled = state.group === 'shift';
    setReadout(el('out'), readoutTeX(state));
    // The covariance figure offers to go on with this point.
    widget.dataset.point = settled(state).join(' ');
  }
  /** @param {Move} m */
  function apply(m) {
    const before = arrival(state);
    state = { ...state, moves: [...state.moves, m] };
    if (before === 'out' && arrival(state) !== 'out') publish(widget, 'goal', 'met', state.group === 'both' ? 1 : 2);
    draw();
  }
  /** @param {Pt} z */
  function moveTo(z) { state = { ...state, z }; draw(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Which number survives every move?',
    description: 'On the left the upper half-plane cut into tiles, with the standard domain shaded: width 1 about the imaginary axis, outside the unit circle. A point z and w, where the moves have carried it. On the right two disks, one with q and one with j, before and after the moves.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (_, p) => moveTo(pointAt(cur, p)),
    onKey: (_, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!dir) return false;
      const by = e.shiftKey ? 4 * STEP : STEP;
      moveTo(snap([state.z[0] + dir[0] * by, state.z[1] + dir[1] * by]));
      return true;
    },
    describe: () => `z = ${plain(state.z)}. Arrow keys move it.`,
  });
  for (const m of /** @type {const} */ (['T', 't', 'S'])) el(m).addEventListener('click', () => apply(m));
  el('undo').addEventListener('click', () => { state = { ...state, moves: state.moves.slice(0, -1) }; draw(); });
  // One move at a time: the reader sees each step and can take over.
  el('show').addEventListener('click', () => { const [next] = finish(state); if (next) { state = { ...state, moves: [...state.moves, next] }; draw(); } });
  for (const [part, z] of Object.entries(NAMED)) el(part).addEventListener('click', () => { state = { ...state, z, moves: [] }; draw(); });
  group.addEventListener('change', () => { state = { ...state, group: group.value, moves: [] }; draw(); });
  letters.addEventListener('input', () => { state = { ...state, letters: +letters.value }; draw(); });
  el('reset').addEventListener('click', () => { state = { ...START, group: group.value }; letters.value = String(START.letters); draw(); });
  draw();
}

mountAll('mobius-modular', mount);
