// ABOUTME: The live charts of the online learning page: a point moved along a curve, one slider, with goals or a
// ABOUTME: prediction from the shared teaching patterns (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="bandit-curves"; its markup comes from
// widgets/bandit-curves/index.mjs. All mathematics is in
// bandit-curves-scene.mjs.

import { mountAll } from './board.mjs';
import { TICK_PX } from './chart-scene.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, QUESTION, SLIDER, describe, moved, opening, readoutTeX, scene, xAt } from './bandit-curves-scene.mjs';

/** @typedef {import('./bandit-curves-scene.mjs').Mode} Mode */
/** @typedef {import('./bandit-curves-scene.mjs').State} State */

const DESCRIPTIONS = {
  game: 'The chance of a goal against the probability p that the keeper jumps left: one line for a kicker who shoots left, one for a kicker who shoots right. The higher of the two is marked.',
  commit: 'On the left the regret against the number m of trials of each arm, for one gap. On the right the regret against the gap, for one m, with its highest point.',
  race: 'The mean regret of four rules against the number of pulls.',
  weigh: 'The two values of the estimate, with the probability of each, and a dashed line at the mean.',
};

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  const slider = SLIDER[mode];
  let state = opening(mode);
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {any} */ let goals = null;

  function draw() {
    redraw();
    if (slider) { el(slider.key).value = String(state[slider.key]); el(`${slider.key}-v`).textContent = state[slider.key].toFixed(2); }
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {State} next */
  function change(next) { state = next; draw(); goals?.update(); }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Bandits', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (_, at) => change(moved(mode, state, xAt(mode, cur, at))),
    onKey: (_, e) => {
      const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (!by) return false;
      change(mode === 'game' ? moved(mode, state, state.p + by / 100) : moved(mode, state, state.m + by));
      return true;
    },
    describe: () => describe(mode, state),
  });
  if (slider) el(slider.key).addEventListener('input', () => change({ ...state, [slider.key]: +(+el(slider.key).value).toFixed(2) }));
  el('reset').addEventListener('click', () => change({ ...opening(mode), shown: state.shown }));
  if (GOALS[mode]) goals = MVTeach.targets(el('teach'), { targets: GOALS[mode], state: () => state });
  else {
    MVTeach.commit(el('teach'), { prompt: QUESTION.prompt, options: QUESTION.options, answer: () => QUESTION.answer, explain: () => QUESTION.explain, onReveal: () => change({ ...opening(mode), shown: true }) });
  }
  draw();
}

mountAll('bandit-curves', mount);
