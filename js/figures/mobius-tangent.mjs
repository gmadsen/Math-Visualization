// ABOUTME: The live tangent figure (mobius-transformations w-tangent): the reader turns a unit vector looking for every
// ABOUTME: vector whose line has a given slope, and finds two, half a turn apart.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-tangent"; markup and
// static form come from widgets/mobius-tangent/index.mjs.

import { mountAll } from './board.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, START, TICK_PX, angleAt, meets, nearby, readoutTeX, scene, slope, wrap } from './mobius-tangent-scene.mjs';

const KEY_STEP = 5, FINE_STEP = 1;
// Dragged this close, in degrees, to a vector of the wanted slope, v takes it exactly.
const CATCH = 2;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const menu = /** @type {HTMLSelectElement} */ (el('goal'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  let state = { ...START };

  function draw() {
    redraw();
    setReadout(el('out'), readoutTeX(state));
  }
  /** @param {number} deg @param {number} [reach] @param {boolean} [shown]  `shown`: the figure moved v, not the reader */
  function turnTo(deg, reach = 0, shown = false) {
    const caught = nearby(deg, state.goal, reach), to = caught ?? wrap(deg);
    const found = meets(to, state.goal) && !state.found.includes(to) ? [...state.found, to].sort((a, b) => a - b) : state.found;
    if (found.length === 2 && state.found.length === 1 && !shown) publish(widget, 'goal', 'met', Object.keys(GOALS).indexOf(state.goal) + 1);
    state = { ...state, deg: to, found };
    draw();
  }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Which vectors have this slope?',
    description: 'On the left a unit vector v on the unit circle and the line it spans, which meets the line x = 1 at the height of its slope. On the right the graph of the tangent over a full turn, with the angle of v marked.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (_, p) => { const deg = angleAt(cur, p); if (deg !== null) turnTo(deg, CATCH); },
    onKey: (_, e) => {
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!dir) return false;
      // To the next multiple of the step, so that the keys never pass over a wanted angle or over 90°.
      const step = e.shiftKey ? FINE_STEP : KEY_STEP, at = state.deg / step;
      turnTo(step * (dir > 0 ? Math.floor(at + 1e-9) + 1 : Math.ceil(at - 1e-9) - 1));
      return true;
    },
    describe: () => { const t = slope(state.deg); return `v at ${state.deg} degrees, slope ${t === null ? 'infinity' : +t.toFixed(2)}. Arrow keys turn it.`; },
  });
  el('turn').addEventListener('click', () => turnTo(state.deg + 45));
  el('show').addEventListener('click', () => {
    const d = GOALS[state.goal].deg, next = [d, wrap(d + 180)].find((x) => !state.found.includes(x)) ?? wrap(state.deg + 180);
    turnTo(next, 0, true);
  });
  menu.addEventListener('change', () => { state = { ...START, goal: menu.value }; draw(); });
  el('reset').addEventListener('click', () => { state = { ...START, goal: menu.value }; draw(); });
  draw();
}

mountAll('mobius-tangent', mount);
