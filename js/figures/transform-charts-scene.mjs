// ABOUTME: The charts of the page on integral transforms and equations as data: three modes (laplace, steps, ripple), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (transform-charts.mjs) uses the same call. Unit tests:
// scripts/test-transform-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'laplace' | 'steps' | 'ripple'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  laplace: the growth rate of f
 * @property {number} s  laplace: the rate of the damping
 * @property {number} l  steps: the number λ
 * @property {number} n  steps: the number of steps
 * @property {number} e  ripple: the height of the error
 * @property {number} w  ripple: how fast the error swings
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The Laplace transform of e^{at} at s, or Infinity. @param {number} a @param {number} s */
export const transform = (a, s) => (s - a > 1e-9 ? 1 / (s - a) : Infinity);
/** The slope of the n-th step for x(t) = t + λ·∫₀¹ t·s·x(s) ds, starting with x₀(t) = t. Every step is a multiple of t. @param {number} l @param {number} n */
export function slope(l, n) { let v = 1; for (let k = 0; k < n; k++) v = 1 + (l * v) / 3; return v; }
/** The slope of the solution, or null for λ = 3, where there is none. @param {number} l */
export const solution = (l) => (l === 3 ? null : 1 / (1 - l / 3));
/** The data without the error, and with it. @param {State} s @param {number} t */
export const data = (s, t) => (t * t) / 2 + s.e * Math.sin(s.w * t);
/** The derivative of the data. @param {State} s @param {number} t */
export const answer = (s, t) => t + s.e * s.w * Math.cos(s.w * t);

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  laplace: [{ x: [0, 6], y: [0, 4.2], title: 'time t across, height up', every: { x: 1, y: 1 } }],
  steps: [{ x: [0, 1], y: [-5, 8.4], title: 't across, x up', every: { x: 0.5, y: 2 } }],
  ripple: [{ x: [0, 2], y: [-0.4, 2.8], title: 'data g', every: { x: 1, y: 1 } }, { x: [0, 2], y: [-2.6, 4.6], title: 'answer x', every: { x: 1, y: 2 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
const bare = (/** @type {string} */ id) => ({ id, chart: 0, bare: true });
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { laplace: [bare('n-f'), bare('n-d')], steps: [bare('n-x'), bare('n-n')], ripple: [] };
/** @typedef {{ key: 'a' | 's' | 'l' | 'n' | 'e' | 'w', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  laplace: [{ key: 'a', label: 'growth $a$', min: -1, max: 1, step: 0.25, digits: 2 }, { key: 's', label: 'damping $s$', min: 0, max: 3, step: 0.25, digits: 2 }],
  steps: [{ key: 'l', label: '$\\lambda$', min: -4, max: 4, step: 0.5, digits: 1 }, { key: 'n', label: 'step $n$', min: 0, max: 8, step: 1, digits: 0 }],
  ripple: [{ key: 'e', label: 'height $\\varepsilon$', min: 0, max: 0.1, step: 0.01, digits: 2 }, { key: 'w', label: 'speed $\\omega$', min: 1, max: 25, step: 1, digits: 0 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 0.25, s: 1, l: 1, n: 1, e: 0.03, w: 10 });
// No point of these charts is the reader's to move.
/** @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z */ export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _dx @param {number} _dy */ export const nudged = (_mode, s, _id, _dx, _dy) => s;
/** @param {Mode} _mode @param {any} _sc @param {V} _at @returns {V} */ export const pointAt = (_mode, _sc, _at) => [0, 0];
export const describe = () => '';

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'laplace') { const F = transform(s.a, s.s); return `$f(t)=e^{${num(s.a)}t}$, damping $e^{-${num(s.s)}t}$. ${F === Infinity ? 'The area over all $t\\ge0$ is infinite.' : `The area over all $t\\ge0$ is $F(${num(s.s)})=${num(F, 3)}$.`}`; }
  if (mode === 'steps') { const x = solution(s.l); return `$\\lambda=${num(s.l, 1)}$: the step $x_{${s.n}}$ is $${num(slope(s.l, s.n), 3)}\\,t.$ ${x === null ? 'The equation has no solution.' : `The solution is $${num(x, 3)}\\,t.$`}`; }
  return `The data are wrong by at most $${num(s.e)}$. The answer is wrong by up to $${num(s.e * s.w)}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  laplace: [
    {
      goal: 'Make the area exactly $2$.',
      check: ({ a, s }) => transform(a, s) === 2 || `the area is ${transform(a, s) === Infinity ? 'infinite' : `$${num(transform(a, s), 3)}$`}.`,
      why: 'The area is $\\tfrac1{s-a}$, so we need $s-a=\\tfrac12$. Only the difference counts.',
      hint: 'The area under $e^{-ct}$ is $\\tfrac1c$.',
    },
    {
      goal: 'Take a function that grows, $a>0$, and make the area less than $0.5$.',
      check: ({ a, s }) => (a <= 0 ? '$f$ does not grow.' : transform(a, s) < 0.5 || `the area is ${transform(a, s) === Infinity ? 'infinite' : `$${num(transform(a, s), 3)}$`}.`),
      why: 'Strong damping wins against exponential growth. So also functions that grow have a Laplace transform, for large $s$.',
      hint: 'Use more damping.',
    },
    {
      goal: 'Find a finite area with $s\\le a$.',
      impossible: true,
      check: ({ a, s }) => (s > a ? 'here $s>a$.' : 'the area is infinite.'),
      why: 'Then $e^{-st}f(t)=e^{(a-s)t}\\ge1$ for all $t$. The transform lives only on the side $s>a$.',
    },
  ],
  steps: [
    {
      goal: 'Keep $\\lambda=1$ and find the first step that differs from the solution by less than $0.01$ on the whole interval.',
      check: ({ l, n }) => { const d = (/** @type {number} */ k) => Math.abs(slope(l, k) - 1.5); return l !== 1 ? 'this is not $\\lambda=1$.' : d(n) >= 0.01 ? `it differs by up to $${num(d(n), 4)}$.` : d(n - 1) >= 0.01 || 'an earlier step is enough.'; },
      why: 'Each step divides the difference by $3$, because $\\int_0^1s\\cdot s\\,ds=\\tfrac13$.',
      hint: 'Raise $n$ one by one.',
    },
    {
      goal: 'Find a $\\lambda$ for which there is a solution, but the steps move away from it.',
      check: ({ l }) => (l === 3 ? 'for $\\lambda=3$ there is no solution.' : l === -3 ? 'the steps jump between two lines and stay equally far away.' : Math.abs(l) > 3 || 'the steps come closer.'),
      why: 'For $|\\lambda|>3$ each step makes the difference larger, by the factor $|\\lambda|/3$. The solution is still there. The method fails, not the equation.',
      hint: 'By which factor does one step change the difference?',
    },
    {
      goal: 'Find a step for $\\lambda=3$ that solves the equation.',
      impossible: true,
      check: ({ l }) => (l !== 3 ? 'this is not $\\lambda=3$.' : 'putting it in gives $x_n(t)+t$ and not $x_n(t)$.'),
      why: 'Let $m=\\int_0^1s\\,x(s)\\,ds$. A solution would be $x(t)=t+3tm$, and then $m=\\tfrac13+m$. No number does this.',
    },
  ],
  ripple: [
    {
      goal: 'Keep the error of the data at $0.05$ or less and make the error of the answer at least $1$.',
      check: ({ e, w }) => (e > 0.05 + 1e-9 ? 'the data are wrong by more than $0.05$.' : e * w >= 1 - 1e-9 || `the answer is wrong by up to $${num(e * w)}$.`),
      why: 'The derivative multiplies the error by $\\omega$. A small fast ripple becomes a large one.',
      hint: 'Make the ripple faster.',
    },
    {
      goal: 'With $\\varepsilon=0.1$, keep the error of the answer at $0.3$ or less.',
      check: ({ e, w }) => (Math.abs(e - 0.1) > 1e-9 ? 'this is not $\\varepsilon=0.1$.' : e * w <= 0.3 + 1e-9 || `the answer is wrong by up to $${num(e * w)}$.`),
      why: 'If we know that the error is slow, we can trust the answer. Extra knowledge is what makes such problems solvable.',
      hint: 'Make the ripple slow.',
    },
    {
      goal: 'With $\\varepsilon>0$, make the error of the answer smaller than the error of the data.',
      impossible: true,
      check: ({ e, w }) => (e === 0 ? 'here $\\varepsilon=0$.' : `the answer is wrong by up to $${num(e * w)}$, the data by up to $${num(e)}$.`),
      why: 'Here $\\omega\\ge1$, so $\\varepsilon\\omega\\ge\\varepsilon$. To undo an integral never calms such an error.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig, { x: X } = CHARTS[mode][0];
  const key = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ x, /** @type {number} */ y, more = '') => {
    curve(`k-${id}`, 0, [[x, y], [x + 0.05 * (X[1] - X[0]), y]], `stroke:var(--${hue});stroke-width:2.5${more}`, false);
    mark(id, name, hue, 0, [[x + 0.06 * (X[1] - X[0]), y]], 'right');
  };
  // Every graph here is inside its chart on one interval.
  const along = (/** @type {number} */ k, /** @type {(t: number) => number} */ f) => { const c = CHARTS[mode][k]; return Array.from({ length: 401 }, (_, i) => { const t = c.x[0] + ((c.x[1] - c.x[0]) * i) / 400; return /** @type {V} */ ([t, f(t)]); }).filter((z) => z[1] >= c.y[0] && z[1] <= c.y[1]); };
  const below = (/** @type {V[]} */ zs, /** @type {number} */ top) => zs.filter((z) => z[1] <= top);
  const MAIN = 'stroke:var(--blue);stroke-width:2.6', DASH = 'stroke:var(--green);stroke-width:2.6;stroke-dasharray:7 4', AXIS = 'stroke:var(--mute);stroke-width:1.2';
  if (mode === 'laplace') {
    const top = 3.5, f = (/** @type {number} */ t) => Math.exp((s.a - s.s) * t); // the names stand above the height 3.5
    for (let i = 0; i <= 90; i++) { const t = i / 15; curve(`h${i}`, 0, [[t, 0], [t, Math.min(top, f(t))]], 'stroke:var(--blue);stroke-width:2;stroke-opacity:0.35', false); }
    curve('f', 0, along(0, (t) => Math.exp(s.a * t)).filter((z) => z[1] <= top), DASH);
    curve('d', 0, along(0, f).filter((z) => z[1] <= top), MAIN);
    key('n-f', 'f', 'green', 0.4, 3.9, ';stroke-dasharray:7 4'); key('n-d', 'damped f', 'blue', 2.2, 3.9);
  } else if (mode === 'steps') {
    const x = solution(s.l), top = 6.4; // the names stand above this height
    curve('zero', 0, [[0, 0], [1, 0]], AXIS);
    for (let k = 0; k < 8; k++) curve(`p${k}`, 0, k < s.n ? below(along(0, (t) => slope(s.l, k) * t), top) : [], 'stroke:var(--green);stroke-width:1.2;stroke-opacity:0.55', false);
    curve('x', 0, x === null ? [] : below(along(0, (t) => x * t), top), MAIN);
    curve('n', 0, below(along(0, (t) => slope(s.l, s.n) * t), top), DASH);
    key('n-x', 'solution', 'blue', 0.06, 7.5); key('n-n', 'step n', 'green', 0.55, 7.5, ';stroke-dasharray:7 4');
  } else {
    curve('g0', 0, along(0, (t) => (t * t) / 2), AXIS, false);
    curve('g', 0, along(0, (t) => data(s, t)), MAIN);
    curve('x0', 1, along(1, (t) => t), AXIS, false);
    curve('x', 1, along(1, (t) => answer(s, t)), 'stroke:var(--pink);stroke-width:2.6');
  }
  return fig.finish();
}
