// ABOUTME: The live shadow-of-a-circle figure (mobius-transformations w-sphere): the reader moves the plane that cuts the
// ABOUTME: sphere until the shadow is a straight line, and turns the solid picture freely.
// @ts-check
//
// Loaded because a widget says data-figure="mobius-sphere"; markup and static
// form come from widgets/mobius-sphere/index.mjs. Without WebGL the side
// view and all controls still work, and the solid picture is left out.

import { mountAll } from './board.mjs';
import { publish, setReadout, startPanels } from './panels.mjs';
import { MARKS, POLE, REACH, START, TICK_PX, VIEW, angleAt, isLine, readoutTeX, scene, solid, throughN, turned } from './mobius-sphere-scene.mjs';
import { startStage } from './stage.mjs';

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const follow = /** @type {HTMLInputElement} */ (el('follow'));
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {ReturnType<typeof startStage> | null} */ let stage = null;
  let state = { ...START }, met = false;

  function draw() {
    redraw();
    stage?.draw();
    el('pole').disabled = isLine(state);
    setReadout(el('out'), readoutTeX(state));
  }
  /** @param {string} mark @param {number} deg */
  function turn(mark, deg) {
    state = turned(state, mark === 'A' ? 'a' : 'b', deg);
    if (isLine(state) && !met) { met = true; publish(widget, 'goal', 'met', 1); }
    draw();
  }
  const angle = (/** @type {string} */ mark) => (mark === 'A' ? state.a : state.b);
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'When is the shadow straight?',
    description: 'The sphere from the side: a circle with N at the top, cut by a level line, the plane. A and B are the ends of the cut, and dashed rays from N carry them to the plane.',
    marks: MARKS, tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(state, w, h, { measure })),
    moveTo: (mark, p) => turn(mark, angleAt(cur, p)),
    onKey: (mark, e) => {
      const dir = { ArrowUp: 1, ArrowLeft: 1, ArrowDown: -1, ArrowRight: -1 }[e.key];
      if (!dir) return false;
      // One step from N must get out of its catch.
      turn(mark, angle(mark) + dir * (e.shiftKey && angle(mark) !== POLE ? 1 : 5));
      return true;
    },
    describe: (mark) => `${mark}, an end of the cut, ${angle(mark) === POLE ? 'at N' : `${angle(mark)} degrees round the sphere; N is at 90`}. Arrow keys move it.`,
  });
  const flat = (/** @type {unknown} */ err) => {
    widget.dataset.stage = 'none';
    console.info(`figure mobius-sphere (#${id}): side view only:`, err);
  };
  try {
    stage = startStage(el('stage'), {
      failed: flat,
      label: 'The sphere on its plane, cut in a circle. Rays from N carry the circle to its shadow on the plane.',
      solid: () => solid(state), view: VIEW, reach: REACH * 1.08,
    });
  } catch (err) { flat(err); }
  for (const [part, view] of /** @type {[string, [number, number]][]} */ ([['above', [-90, 89.9]], ['home', VIEW]])) el(part).addEventListener('click', () => stage?.look(...view));
  el('pole').addEventListener('click', () => { state = throughN(state); draw(); });
  follow.addEventListener('input', () => { state = { ...state, c: +follow.value }; draw(); });
  el('reset').addEventListener('click', () => { state = { ...START }; follow.value = String(START.c); stage?.look(...VIEW); draw(); });
  draw();
}

mountAll('mobius-sphere', mount);
