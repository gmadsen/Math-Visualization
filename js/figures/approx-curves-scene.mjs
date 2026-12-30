// ABOUTME: The charts of the approximation theory page as data: four modes (coins, interpolate, nodes, line), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (approx-curves.mjs) uses the same call. Unit tests:
// scripts/test-approx-curves.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'coins' | 'interpolate' | 'nodes' | 'line'} Mode */
/**
 * @typedef {object} State
 * @property {number} n  coins: the degree; interpolate: the number of nodes
 * @property {number} x  coins, interpolate: where the error is read off
 * @property {number} t  interpolate: 0 for equal distances, 1 for Chebyshev's nodes
 * @property {number[]} z  nodes: the three zeros
 * @property {number} a  line: its height at 0
 * @property {number} b  line: its height at 1
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The function with a corner that Bernstein's polynomials approach on [0, 1]. @param {number} x */
export const corner = (x) => Math.abs(2 * x - 1);
/** Bernstein's polynomial of degree n of that function: the mean of f(S/n) for n throws with chance x. @param {number} n @param {number} x */
export function bernstein(n, x) {
  if (x <= 0 || x >= 1) return corner(x);
  let sum = 0, log = n * Math.log(1 - x);
  for (let k = 0; k <= n; k++) { sum += corner(k / n) * Math.exp(log); log += Math.log(((n - k) * x) / ((k + 1) * (1 - x)) || 1); }
  return sum;
}
/** Runge's function. @param {number} x */
export const runge = (x) => 1 / (1 + 25 * x * x);
/** n nodes in [-1, 1], from equal distances (t = 0) to Chebyshev's nodes (t = 1). @param {number} n @param {number} t */
export const nodesOf = (n, t) => Array.from({ length: n }, (_, i) => (1 - t) * (-1 + (2 * i) / (n - 1)) - t * Math.cos(((2 * i + 1) * Math.PI) / (2 * n)));
/** The polynomial of degree below n that agrees with g at the nodes. @param {number[]} at @param {(x: number) => number} g */
export function interpolant(at, g) {
  const w = at.map((u, i) => 1 / at.reduce((p, v, j) => (i === j ? p : p * (u - v)), 1)), y = at.map(g);
  return (/** @type {number} */ x) => {
    let up = 0, down = 0;
    for (let i = 0; i < at.length; i++) { const d = x - at[i]; if (Math.abs(d) < 1e-13) return y[i]; up += (w[i] / d) * y[i]; down += w[i] / d; }
    return up / down;
  };
}
/** @type {Map<string, number>} */
const seen = new Map();
/** The largest error of the interpolant of Runge's function on [-1, 1]. @param {number} n @param {number} t */
export function worst(n, t) {
  const key = `${n}|${t}`, old = seen.get(key);
  if (old !== undefined) return old;
  const p = interpolant(nodesOf(n, t), runge);
  let m = 0;
  for (let i = 0; i <= 2000; i++) { const x = i / 2000; m = Math.max(m, Math.abs(p(x) - runge(x))); }
  seen.set(key, m);
  return m;
}
/** (x - z1)(x - z2)(x - z3). @param {number[]} z @param {number} x */
export const cubic = (z, x) => (x - z[0]) * (x - z[1]) * (x - z[2]);
/** The largest absolute value of that cubic on [-1, 1]: at an end or where its derivative is 0. @param {number[]} z */
export function height(z) {
  const s = z[0] + z[1] + z[2], q = z[0] * z[1] + z[0] * z[2] + z[1] * z[2], r = Math.sqrt(Math.max(0, s * s - 3 * q)) / 3;
  return Math.max(...[-1, 1, s / 3 - r, s / 3 + r].map((x) => Math.abs(cubic(z, x))));
}
/** The largest distance between √x and the line from (0, a) to (1, b): at an end or where the slopes agree. @param {number} a @param {number} b */
export function gap(a, b) {
  const m = b - a, inner = m > 0.5 ? Math.abs(1 / (4 * m) - a) : 0;
  return Math.max(Math.abs(a), Math.abs(1 - b), inner);
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  coins: [{ x: [0, 1], y: [0, 1.4], title: 'x across, value up', every: { x: 0.2, y: 0.2 } }],
  interpolate: [{ x: [-1, 1], y: [-1, 2], title: 'x across, value up', every: { x: 0.5, y: 0.5 } }],
  nodes: [{ x: [-1, 1], y: [-1, 1], title: 'x across, (x−x₁)(x−x₂)(x−x₃) up', every: { x: 0.5, y: 0.5 } }],
  line: [{ x: [-0.1, 1.1], y: [-0.2, 1.4], title: '√x and the line', every: { x: 0.5, y: 0.5 } }, { x: [-0.1, 1.1], y: [-0.4, 0.4], title: '√x − line', every: { x: 0.5, y: 0.2 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  coins: [{ id: 'x', name: 'x', chart: 0 }, { id: 'n-f', chart: 0, bare: true }, { id: 'n-p', chart: 0, bare: true }],
  interpolate: [{ id: 'x', name: 'x', chart: 0 }, { id: 'n-f', chart: 0, bare: true }, { id: 'n-p', chart: 0, bare: true }],
  nodes: [{ id: 'z0', name: 'x₁', chart: 0 }, { id: 'z1', name: 'x₂', chart: 0 }, { id: 'z2', name: 'x₃', chart: 0 }],
  line: [{ id: 'a', name: 'a', chart: 0 }, { id: 'b', name: 'b', chart: 0 }],
};
/** @typedef {{ key: 'n' | 't', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  coins: [{ key: 'n', label: 'degree $n$', min: 1, max: 100, step: 1, digits: 0 }],
  interpolate: [{ key: 'n', label: 'nodes $n$', min: 2, max: 21, step: 1, digits: 0 }, { key: 't', label: 'towards the ends', min: 0, max: 1, step: 0.05, digits: 2 }],
  nodes: [],
  line: [],
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ n: mode === 'coins' ? 10 : 11, x: mode === 'coins' ? 0.5 : 0.9, t: 0, z: [-0.6, 0, 0.6], a: 0, b: 1 });
const clamp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => Math.min(b, Math.max(a, x));
const NUDGE = 0.025;
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'line') return { ...s, [id]: +(NUDGE * Math.round((id === 'a' ? clamp(-0.2, 0.4, z[1]) : clamp(0.8, 1.4, z[1])) / NUDGE)).toFixed(3) + 0 };
  const x = +clamp(CHARTS[mode][0].x[0], 1, z[0]).toFixed(2) + 0;
  return mode === 'nodes' ? { ...s, z: s.z.map((v, i) => (id === `z${i}` ? x : v)) } : { ...s, x };
}
/** The state after `by` steps with the arrow keys, right and up counted forwards. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} _up @returns {State} */
export const nudged = (mode, s, id, by, _up) => moved(mode, s, id, mode === 'line' ? [0, s[/** @type {'a' | 'b'} */ (id)] + NUDGE * by] : [(mode === 'nodes' ? s.z[+id[1]] : s.x) + by / 100, 0]);

const num = (/** @type {number} */ v, d = 2) => v.toFixed(d);
const errorAt = (/** @type {Mode} */ mode, /** @type {State} */ s) => (mode === 'coins' ? bernstein(s.n, s.x) - corner(s.x) : interpolant(nodesOf(s.n, s.t), runge)(s.x) - runge(s.x));
const size = (/** @type {number} */ v) => { const u = Math.abs(v); return u < 5e-13 ? '0' : u < 0.0005 ? '<0.0005' : num(u, u < 10 ? 3 : 1); };
const off = (/** @type {number} */ v) => (size(v) === '0' ? 'nothing' : size(v)[0] === '<' ? 'less than $0.0005$' : `$${size(v)}$`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'coins') return `Degree $${s.n}$: at $x=${num(s.x)}$ the polynomial is off by ${off(errorAt(mode, s))}. The largest error is $${num(bernstein(s.n, 0.5), 3)}$, at $x=0.5$.`;
  if (mode === 'interpolate') return `$${s.n}$ nodes: at $x=${num(s.x)}$ the polynomial is off by ${off(errorAt(mode, s))}. The largest error between $-1$ and $1$ is $${size(worst(s.n, s.t))}$.`;
  if (mode === 'nodes') return `Zeros at $${num(s.z[0])}$, $${num(s.z[1])}$ and $${num(s.z[2])}$. The largest distance of the curve from $0$ is $${num(height(s.z), 3)}$.`;
  return `The line goes from height $${num(s.a, 3)}$ to $${num(s.b, 3)}$. Its largest distance from $\\sqrt x$ is $${num(gap(s.a, s.b), 3)}$.`;
}
/** @param {Mode} mode @param {State} s @param {string} [id] */
export function describe(mode, s, id = '') {
  if (mode === 'line') return `${id === 'b' ? `right end at height ${num(s.b, 3)}` : `left end at height ${num(s.a, 3)}`}, largest distance ${num(gap(s.a, s.b), 3)}. Up and down arrow keys move it.`;
  const at = mode === 'nodes' ? `zero at ${num(s.z[+id[1] || 0])}, largest distance from 0 ${num(height(s.z), 3)}` : `x ${num(s.x)}, error ${num(Math.abs(errorAt(mode, s)), 3)}`;
  return `${at}. Left and right arrow keys move it.`;
}

const EPS = 1e-9;
const HALF = bernstein(10, 0.5) / 2;
/** @param {(v: number) => number} f @param {number} v @param {number} step */
const least = (f, v, step) => f(v) <= f(v - step) + EPS && f(v) <= f(v + step) + EPS;
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  coins: [
    {
      goal: 'Find the smallest degree for which the polynomial is nowhere off by more than $0.1$.',
      check: ({ n }) => (bernstein(n, 0.5) > 0.1 ? `the largest error is $${num(bernstein(n, 0.5), 3)}$.` : bernstein(n - 1, 0.5) > 0.1 || 'a smaller degree is enough.'),
      why: 'It always works in the end, but slowly. The largest error is at the corner, and it is about $0.8/\\sqrt n$.',
      hint: 'Move only the slider.',
    },
    {
      goal: 'At $x=0.5$ the error for $n=10$ was $0.246$. Find the smallest degree for which it is at most half of that.',
      check: ({ n, x }) => (x !== 0.5 ? 'the point is not at $x=0.5$.' : bernstein(n, 0.5) > HALF + EPS ? `the error is $${num(bernstein(n, 0.5), 3)}$, and half of $0.246$ is $0.123$.` : bernstein(n - 1, 0.5) > HALF + EPS || 'a smaller degree is enough.'),
      why: 'The degree must be about four times as large. The error comes from chance: the part of heads in $n$ throws misses $x$ by about $1/\\sqrt n$.',
      hint: 'If the error is like $1/\\sqrt n$, by which factor must $n$ grow?',
    },
    {
      goal: 'Find a degree and an $x$ where the polynomial is below the function.',
      impossible: true,
      check: (s) => { const e = errorAt('coins', s); return e < 5e-13 ? 'both values are equal there.' : `it is above by ${off(e)}.`; },
      why: 'The function is convex: the mean of its values at $S/n$ is never less than its value at the mean of $S/n$, and that is $x$. This is Jensen\'s inequality.',
    },
  ],
  interpolate: [
    {
      goal: 'Keep equal distances. Find the number of nodes with the smallest largest error.',
      check: ({ n, t }) => { if (t !== 0) return 'the distances are not equal.'; let best = 2; for (let k = 2; k <= 21; k++) if (worst(k, 0) < worst(best, 0)) best = k; return n === best || `the largest error is $${size(worst(n, 0))}$, and less is possible.`; },
      why: 'With $8$ nodes the largest error is $0.247$. With more nodes the polynomial fits better in the middle, but near the ends it swings more and more.',
      hint: 'Try even numbers too.',
    },
    {
      goal: 'Take $21$ nodes and make the largest error less than $0.05$.',
      check: ({ n, t }) => (n !== 21 ? `there are $${n}$ nodes.` : worst(21, t) < 0.05 || `the largest error is $${size(worst(21, t))}$.`),
      why: 'The same number of values, but more of them near the ends. With equal distances the error was about $60$.',
      hint: 'Use the second slider.',
    },
    {
      goal: 'Keep equal distances and make the largest error less than $0.2$.',
      impossible: true,
      check: ({ n, t }) => (t !== 0 ? 'the distances are not equal.' : `the largest error is $${size(worst(n, 0))}$.`),
      why: 'It is never less than $0.247$, and for more than $21$ nodes it grows without end. More data do not help here. This is Runge\'s phenomenon.',
    },
  ],
  nodes: [
    {
      goal: 'Place the three zeros so that the curve stays within $0.27$ of $0$ between $-1$ and $1$.',
      check: ({ z }) => height(z) <= 0.27 + EPS || `the largest distance is $${num(height(z), 3)}$.`,
      why: 'All hills and valleys and both ends must be equally high. The best zeros are $0$ and $\\pm\\tfrac{\\sqrt3}2\\approx\\pm0.866$, close to the ends but not at the ends.',
      hint: 'If an end is too high, move a zero towards it.',
    },
    {
      goal: 'Now let two of the zeros be at $-1$ and $1$. Make the largest distance as small as possible.',
      check: ({ z }) => { const s = [...z].sort((u, v) => u - v); return s[0] !== -1 || s[2] !== 1 ? 'the ends are not both zeros.' : least((v) => height([-1, v, 1]), s[1], 0.01) || `the largest distance is $${num(height(z), 3)}$, and less is possible.`; },
      why: 'The best place for the third is the middle, and the distance is then $0.385$. Zeros at the ends are a waste: they also keep the curve small outside, where it does not matter.',
      hint: 'Two zeros are fixed. Where should the third one be?',
    },
    {
      goal: 'Make the largest distance less than $\\tfrac14$.',
      impossible: true,
      check: ({ z }) => `it is $${num(height(z), 4)}$.`,
      why: 'No cubic of the form $x^3+\\dots$ can do this. The proof is below: a better one would have to cross the best one three times, and their difference has degree at most $2$.',
    },
  ],
  line: [
    {
      goal: 'Keep the left end at height $0$. Make the largest distance as small as possible.',
      check: ({ a, b }) => (a !== 0 ? 'the left end is not at $0$.' : least((v) => gap(0, v), b, NUDGE) || `the largest distance is $${num(gap(a, b), 3)}$, and less is possible.`),
      why: 'Now the line is about as much too low in the middle as it is too high at the right end. But at the left end the error is $0$. There is still room.',
      hint: 'Look at the right chart: make the hill and the right end equally large.',
    },
    {
      goal: 'Move both ends. Find the best line of all.',
      check: ({ a, b }) => gap(a, b) <= 0.125 + EPS || `the largest distance is $${num(gap(a, b), 3)}$, and less is possible.`,
      why: 'The line $x+\\tfrac18$ is off by exactly $\\tfrac18$ three times: too high at $0$, too low at $\\tfrac14$, too high at $1$.',
      hint: 'In the right chart all three extreme points should touch the dashed lines.',
    },
    {
      goal: 'Make the largest distance less than $\\tfrac18$.',
      impossible: true,
      check: ({ a, b }) => `it is $${num(gap(a, b), 3)}$.`,
      why: 'A better line would be below $x+\\tfrac18$ at $0$, above it at $\\tfrac14$ and below it at $1$. But two lines cross only once.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig;
  const key = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ x, /** @type {number} */ y) => {
    const span = CHARTS[mode][0].x[1] - CHARTS[mode][0].x[0];
    curve(`k-${id}`, 0, [[x, y], [x + 0.05 * span, y]], `stroke:var(--${hue});stroke-width:2.5`, false);
    mark(id, name, hue, 0, [[x + 0.06 * span, y]], 'right');
  };
  /** @param {(x: number) => number} f @param {number} a @param {number} b */
  const graph = (f, a, b) => Array.from({ length: 501 }, (_, i) => { const x = a + ((b - a) * i) / 500; return /** @type {V} */ ([x, f(x)]); });
  const GREY = 'stroke:var(--mute);stroke-width:2', BLUE = 'stroke:var(--blue);stroke-width:2.8', DASH = 'stroke:var(--pink);stroke-width:1.5;stroke-dasharray:5 4';
  const beside = (/** @type {V} */ [x, y], /** @type {number} */ up) => [0, 1, 2].map((i) => /** @type {V} */ ([x, y + i * up]));
  if (mode === 'coins') {
    curve('f', 0, graph(corner, 0, 1), GREY); curve('p', 0, graph((x) => bernstein(s.n, x), 0, 1), BLUE);
    key('n-f', '|2x − 1|', 'mute', 0.33, 1.32); key('n-p', `degree ${s.n}`, 'blue', 0.33, 1.17);
    mark('x', 'x', 'yellow', 0, beside([s.x, bernstein(s.n, s.x)], 0.07));
  } else if (mode === 'interpolate') {
    const at = nodesOf(s.n, s.t), p = interpolant(at, runge);
    curve('f', 0, graph(runge, -1, 1), GREY); curve('p', 0, graph(p, -1, 1), BLUE);
    for (let i = 0; i < 21; i++) curve(`node${i}`, 0, i < s.n ? [[at[i], runge(at[i])], [at[i], runge(at[i])]] : [], 'stroke:var(--blue);stroke-width:7;stroke-linecap:round', false);
    key('n-f', '1/(1 + 25x²)', 'mute', -0.38, 1.83); key('n-p', `${s.n} nodes`, 'blue', -0.38, 1.5);
    mark('x', `x${p(s.x) > 1.95 ? ' ↑' : p(s.x) < -0.95 ? ' ↓' : ''}`, 'yellow', 0, beside([s.x, clamp(-0.95, 1.95, p(s.x))], 0.12));
  } else if (mode === 'nodes') {
    curve('up', 0, [[-1, 0.25], [1, 0.25]], DASH, false); curve('down', 0, [[-1, -0.25], [1, -0.25]], DASH, false);
    curve('p', 0, graph((x) => cubic(s.z, x), -1, 1), BLUE);
    s.z.forEach((v, i) => mark(`z${i}`, `x${'₁₂₃'[i]}`, 'yellow', 0, beside([v, 0], 0.12)));
  } else {
    const line = (/** @type {number} */ x) => s.a + (s.b - s.a) * x, g = gap(s.a, s.b);
    // Points closer together where the root is steep.
    const root = (/** @type {(x: number) => number} */ f) => Array.from({ length: 301 }, (_, i) => /** @type {V} */ ([(i / 300) ** 2, f((i / 300) ** 2)]));
    curve('f', 0, root(Math.sqrt), GREY); curve('p', 0, [[0, s.a], [1, s.b]], BLUE);
    curve('up', 1, [[0, g], [1, g]], DASH, false); curve('down', 1, [[0, -g], [1, -g]], DASH, false); curve('zero', 1, [[0, 0], [1, 0]], 'stroke:var(--mute);stroke-width:1', false);
    curve('e', 1, root((x) => Math.sqrt(x) - line(x)), BLUE);
    mark('a', 'a', 'yellow', 0, [[0, s.a]]); mark('b', 'b', 'yellow', 0, [[1, s.b]]);
  }
  return fig.finish();
}

/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
