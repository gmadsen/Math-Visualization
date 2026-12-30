// ABOUTME: The live repeated-map figure (mobius-transformations w-orbit): the reader says what an orbit will do, then
// ABOUTME: steps the map, moves the starting point and moves the fixed points.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-orbit"; markup and static
// form come from widgets/mobius-orbit/index.mjs. Play takes one step at a
// time and nothing slides, so it is the same with reduced motion. Without
// WebGL the two charts and all controls still work, and the sphere is left out.

import { mountAll } from './board.mjs';
import { plain } from './complex-text.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { INFINITY, distance, finite, value } from './projective-line.mjs';
import { HALF, MARKS, MOST, START, TICK_PX, REACH, VIEW, ZERO, answer, coordinate, moved, named, pointAt, pointIn, readoutTeX, scene, solid } from './mobius-orbit-scene.mjs';
import { startStage } from './stage.mjs';

const KEY_STEP = 0.1, FINE_STEP = 0.01, BEAT_MS = 700;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const guess = /** @type {HTMLSelectElement} */ (el('guess')), map = /** @type {HTMLSelectElement} */ (el('map')), cloud = /** @type {HTMLInputElement} */ (el('cloud'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {ReturnType<typeof startStage> | null} */ let stage = null;
  let state = { ...START }, timer = 0, offers = 'apart';
  const home = () => distance(state.P, ZERO) < 1e-9 && distance(state.Q, INFINITY) < 1e-9;

  function draw() {
    redraw();
    stage?.draw();
    if (state.n >= MOST) halt();
    el('check').disabled = state.revealed || !guess.value;
    el('show').disabled = guess.disabled = state.revealed;
    el('step').disabled = el('play').disabled = !state.revealed || state.n >= MOST;
    el('back').disabled = !state.n;
    el('play').textContent = timer ? 'Pause' : 'Play';
    for (const o of guess.options) if (o.value === 'P' || o.value === 'Q') o.disabled = !named(state).includes(o.value);
    const offer = home() ? 'apart' : 'home';
    if (offer !== offers) { offers = offer; setReadout(el('move'), offer === 'home' ? 'Put $P$ at $0$ and $Q$ at $\\infty$' : 'Move $P$ to $-1$ and $Q$ to $1$'); }
    setReadout(el('out'), readoutTeX(state));
  }
  function halt() { clearInterval(timer); timer = 0; }
  /** @param {number} by */
  function step(by) { state = { ...state, n: Math.min(MOST, Math.max(0, state.n + by)) }; draw(); }
  /** A mark's id is a point's name and the chart it is drawn in. @param {string} mark @param {import('./projective-line.mjs').P1} to */
  function moveTo(mark, to) { state = moved(state, mark[0], to); draw(); }
  const at = (/** @type {string} */ mark) => state[/** @type {'P' | 'Q' | 'z'} */ (mark[0])];

  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Where does the orbit go?',
    description: 'The same points in two charts: on the left z, with 0 in the middle; on the right 1/z, with infinity in the middle. P and Q are the fixed points of the map, and z is the starting point. Each step adds the next point of the orbit to both.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (mark, p) => moveTo(mark, pointAt(cur, +mark[1], p)),
    onKey: (mark, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], k = +mark[1], v = coordinate(at(mark), k);
      if (!dir || !v) return false;
      const by = e.shiftKey ? FINE_STEP : KEY_STEP;
      const [x, y] = dir.map((d, i) => Math.min(HALF, Math.max(-HALF, +(v[i] + d * by).toFixed(6))) + 0);
      moveTo(mark, pointIn([x, y], k));
      return true;
    },
    describe: (mark) => `${mark[0]} = ${plain(value(at(mark)))}, in the chart ${mark[1] === '1' ? '1/z' : 'z'}. Arrow keys move it.`,
  });

  const flat = (/** @type {unknown} */ err) => {
    widget.dataset.stage = 'none';
    console.info(`figure mobius-orbit (#${id}): the two charts only:`, err);
  };
  try {
    stage = startStage(el('stage'), {
      failed: flat,
      label: 'The same points on the sphere, with 0 at the bottom and infinity at the top. Once the guess is checked a curve shows the way the orbit runs.',
      solid: () => solid(state), view: VIEW, reach: REACH,
    });
  } catch (err) { flat(err); }
  for (const [part, view] of /** @type {[string, [number, number]][]} */ ([['above', [-90, 89.9]], ['home', VIEW]])) el(part).addEventListener('click', () => stage?.look(...view));

  guess.addEventListener('change', draw);
  el('check').addEventListener('click', () => {
    publish(widget, 'prediction', guess.value === answer(state).key ? 'correct' : 'wrong');
    state = { ...state, revealed: true, said: guess.value };
    draw();
  });
  el('show').addEventListener('click', () => { publish(widget, 'prediction', 'shown'); state = { ...state, revealed: true }; draw(); });
  el('step').addEventListener('click', () => { halt(); step(1); });
  el('back').addEventListener('click', () => { halt(); step(-1); });
  el('play').addEventListener('click', () => {
    if (timer) { halt(); draw(); return; }
    timer = window.setInterval(() => step(1), BEAT_MS);
    step(1);
  });
  // Out of sight the steps stop where they are; the reader starts them again.
  new IntersectionObserver((seen) => { if (timer && !seen[seen.length - 1].isIntersecting) { halt(); draw(); } }).observe(widget);
  el('move').addEventListener('click', () => { state = { ...state, ...(home() ? { P: finite(-1), Q: finite(1) } : { P: ZERO, Q: INFINITY }), said: '' }; draw(); });
  cloud.addEventListener('change', () => { state = { ...state, cloud: cloud.checked }; draw(); });
  map.addEventListener('change', () => { halt(); guess.value = ''; state = { ...state, map: map.value, n: 0, revealed: false, said: '' }; draw(); });
  el('reset').addEventListener('click', () => { halt(); guess.value = ''; state = { ...START, map: map.value, cloud: cloud.checked }; draw(); });
  draw();
}

mountAll('mobius-orbit', mount);
