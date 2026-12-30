// ABOUTME: The live figures of the feedback control page: points moved by drag or arrow keys and sliders, with goals and
// ABOUTME: predictions from the shared teaching patterns (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module (scripts/lib/topic-shell.mjs) because a widget
// says data-figure="feedback-loop"; the widget's markup, static form included,
// comes from widgets/feedback-loop/index.mjs. All mathematics is in
// feedback-loop-scene.mjs.

import { mountAll } from './board.mjs';
import { setReadout, startPanels } from './panels.mjs';
import { GOALS, MARKS, SLIDERS, TICK_PX, at, closedPoles, corrected, describe, moved, opening, planned, pointAt, readoutTeX, scene, turns, whichWorks } from './feedback-loop-scene.mjs';

/** @typedef {import('./feedback-loop-scene.mjs').Mode} Mode */
/** @typedef {import('./feedback-loop-scene.mjs').State} State */

const DESCRIPTIONS = {
  plan: 'The quantity x against time: what the plan expects, and after the prediction what the plan and the feedback do to the true system.',
  poles: 'On the left the complex plane with the two poles, the left half shaded. On the right the solution x against time.',
  gains: 'On the left the gains k and d as a point K. On the right the two poles of the closed loop, the left half of the plane shaded, and the lines on which they move when k changes.',
  reach: 'The plane of states of the pendulum with its two eigenlines, the vectors B and AB from the origin, and the states that can be reached in green.',
  hidden: 'On the left the plane of states with two starting states a and b. On the right the output measured from each.',
  frequency: 'On the left the size of the output for each frequency. On the right the input and the output against time.',
  nyquist: 'On the left the closed curve G(iω) and the point −1/k on the real axis. On the right the poles of the closed loop, once revealed.',
  lyapunov: 'On the left the coefficients c and m of V, with the curve m = c². On the right a level curve of V with the direction of motion across it, green where V falls and pink where it does not, and one motion.',
};
const COUNT = ['none', 'one', 'two'];

/** The question of a mode the reader answers before seeing. @param {Mode} mode @param {() => State} now */
function question(mode, now) {
  if (mode === 'plan') {
    return {
      prompt: 'Which of the two brings the true system to $0$ and keeps it there?',
      options: [{ value: 'planned', label: 'the plan' }, { value: 'feedback', label: 'the feedback' }, { value: 'both', label: 'both' }, { value: 'neither', label: 'neither' }],
      answer: () => whichWorks(now()),
      explain: () => {
        const { a, k } = now(), p = planned(a, 6), f = corrected(a, k, 6);
        const plan = Math.abs(a - 1) < 1e-9 ? 'The plan fits this system exactly.' : `The plan was made for $a=1$, and by $t=6$ it has let $x$ reach $${Math.abs(p) >= 10 ? p.toFixed(0) : p.toFixed(1)}$.`;
        const feed = Math.abs(a - k) < 1e-9 ? "With feedback $x'=0$, so $x$ stays at $1$." : f > 1 ? `With feedback $x'=${+(a - k).toFixed(2)}\\,x$, which still grows.` : `With feedback $x'=${+(a - k).toFixed(2)}\\,x$, which decays.`;
        return `${plan} ${feed}`;
      },
    };
  }
  if (mode === 'nyquist') {
    return {
      prompt: 'Count how often the whole curve runs clockwise round $-1/k$. How many poles of the closed loop have positive real part?',
      options: COUNT.map((label, value) => ({ value, label })),
      answer: () => closedPoles(-1 / now().q).filter((z) => z[0] > 0).length,
      explain: () => { const n = turns(now().q); return `The curve runs round the point ${['no times', 'once', 'twice'][n]}, and ${COUNT[n]} of the three poles ${n === 2 ? 'have' : 'has'} positive real part. The closed loop is ${n ? 'unstable' : 'stable'}.`; },
    };
  }
  return null;
}

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  const sliders = SLIDERS[mode] ?? [];
  let state = opening();
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {any} */ let ask = null;
  /** @type {any} */ let goals = null;

  function draw() {
    redraw();
    for (const { key } of sliders) { el(key).value = String(state[key]); el(`${key}-v`).textContent = String(state[key]); }
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {State | null} next */
  function change(next) {
    if (!next || JSON.stringify(next) === JSON.stringify(state)) return;
    // A new situation is a new question, asked with the answer hidden again.
    state = ask ? { ...next, revealed: false } : next;
    draw();
    ask?.reset();
    goals?.update();
    // The region of good gains shows once the reader has found one.
    if (mode === 'gains' && !state.revealed && goals.done[1]) { state = { ...state, revealed: true }; draw(); }
  }
  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Feedback', description: DESCRIPTIONS[mode], marks: MARKS[mode], tickPx: TICK_PX,
    scene: (w, h, measure) => (cur = scene(mode, state, w, h, { measure })),
    moveTo: (which, p) => change(moved(mode, state, which, pointAt(mode, cur, MARKS[mode].find((m) => m.id === which)?.chart ?? 0, p))),
    onKey: (which, e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], step = MARKS[mode].find((m) => m.id === which)?.step;
      if (!dir || !step || (dir[1] && !step[1])) return false;
      const z = at(state, which);
      // Two steps where one may not stop.
      for (const n of [1, 2]) {
        const next = moved(mode, state, which, [z[0] + n * dir[0] * step[0], z[1] + n * dir[1] * step[1]]);
        if (next) { change(next); break; }
      }
      return true;
    },
    describe: (which) => describe(mode, state, which),
  });
  for (const { key } of sliders) el(key).addEventListener('input', () => change({ ...state, [key]: +el(key).value }));

  const q = question(mode, () => state);
  if (q) {
    ask = MVTeach.commit(el('teach'), {
      ...q,
      onReveal: () => { state = { ...state, revealed: true }; draw(); },
      onHide: () => { if (state.revealed) { state = { ...state, revealed: false }; draw(); } },
    });
  } else {
    const list = GOALS[mode] ?? [];
    goals = MVTeach.targets(el('teach'), {
      targets: list.map((g) => ({ ...g, setup: g.start && (() => { state = { ...state, ...g.start }; draw(); }) })),
      state: () => state,
    });
  }
  el('reset').addEventListener('click', () => {
    const start = goals ? GOALS[mode]?.[goals.index].start : null;
    change({ ...opening(), ...start, revealed: mode === 'gains' && state.revealed });
  });
  draw();
}

mountAll('feedback-loop', mount);
