// ABOUTME: Two theorems with one condition dropped, as charts for counterexamples.html: the mean value theorem on an interval
// ABOUTME: the reader chooses, and a limit of integrals for a sequence whose heights the reader chooses. Goals, readout, picture.
// @ts-check
//
// No DOM and no library; the live figure is dropped-charts.mjs. Unit tests:
// scripts/test-dropped-condition.mjs. Each goal has its own function: the
// state carries the number of the goal.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'slope' | 'limit'} Mode */
/** @typedef {{ goal: number, a: number, b: number, k: number }} State  slope: the interval; limit: the exponent k of the height n^k */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** slope: one function per goal, with the points where it has no derivative. @type {{ f: (x: number) => number, bad: number[] }[]} */
export const CURVES = [
  { f: Math.abs, bad: [0] },
  { f: (x) => Math.abs(x * x - 1) / 2, bad: [-1, 1] },
  { f: Math.cbrt, bad: [0] },
];
/** @param {State} s */
export const average = ({ goal, a, b }) => +((CURVES[goal].f(b) - CURVES[goal].f(a)) / (b - a)).toFixed(12) + 0; // rounded, so that a slope of exactly 1 is 1
/** The points strictly between a and b without a derivative. @param {State} s */
export const corners = ({ goal, a, b }) => CURVES[goal].bad.filter((x) => a < x && x < b);
/** Points strictly between a and b at which the slope is the average slope; for a straight piece, its middle. @param {State} s @returns {number[]} */
export function witnesses(s) {
  const m = average(s), { a, b } = s;
  const all = s.goal === 0 ? (a >= 0 || b <= 0 ? [(a + b) / 2] : [])
    : s.goal === 1 ? [...(Math.abs(m) > 1 ? [m] : []), ...(Math.abs(m) < 1 ? [-m] : [])]
      : [-1, 1].map((q) => q * (3 * m) ** -1.5);
  return all.filter((c) => a + 1e-9 < c && c < b - 1e-9); // an end does not count, and rounding must not let it in
}

/** limit: goals 1 and 2 are about n^k x^n on [0, 1], goal 3 about a box of width 1 and height n^k that starts at n. @param {State} s */
const boxes = (s) => s.goal === 2;
/** What the integral of f_n tends to. @param {State} s */
export const limit = (s) => (s.k > (boxes(s) ? 0 : 1) ? Infinity : s.k === (boxes(s) ? 0 : 1) ? 1 : 0);
/** Is there a function with a finite integral above all f_n? The smallest candidate is their supremum: near 1 it grows like (1 - x)^-k, and for the boxes its integral is the sum of n^k. @param {State} s */
export const dominated = (s) => (boxes(s) ? s.k < -1 : s.k < 1);
/** f_n(x). @param {State} s @param {number} n @param {number} x */
export const term = (s, n, x) => (boxes(s) ? (n <= x && x < n + 1 ? n ** s.k : 0) : n ** s.k * x ** n);
/** The supremum of all f_n at x < 1; n^k x^n is largest near n = -k / ln x. @param {State} s @param {number} x */
export function top(s, x) {
  if (boxes(s)) return x < 1 ? 0 : Math.floor(x) ** s.k;
  const n = s.k > 0 && x > 0 ? -s.k / Math.log(x) : 1;
  return Math.max(term(s, 1, x), term(s, Math.max(1, Math.floor(n)), x), term(s, Math.ceil(n) || 1, x));
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @param {Mode} mode @param {State} s @returns {import('./chart-scene.mjs').ChartSpec} */
export const chartOf = (mode, s) => (mode === 'slope'
  ? { x: [-2.5, 2.5], y: [-1.6, 2.8], title: 'the graph of f', every: { x: 1, y: 1 } }
  : boxes(s)
    ? { x: [0, 9], y: [0, 4.5], title: 'f₁ to f₈ in blue, and g above all of them', every: { x: 1, y: 1 } }
    : { x: [0, 1.1], y: [0, 4.5], title: 'f₁ to f₈ in blue, and g above all of them', every: { x: 0.25, y: 1 } });
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  slope: [{ id: 'a', name: 'a', chart: 0 }, { id: 'b', name: 'b', chart: 0 }],
  limit: [{ id: 'n-g', chart: 0, bare: true }, { id: 'k', name: 'height of f₄', chart: 0 }],
};
const START = [[0.5, 2], [-2, 1.5], [-1, 1]];
/** The first state of a goal. @param {number} [goal] @returns {State} */
export const opening = (goal = 0) => ({ goal, a: START[goal][0], b: START[goal][1], k: goal === 2 ? 0 : -0.5 });
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
const APART = 0.3;
/** @param {number} k */
const quarter = (k) => Math.round(clamp(k, -2, 1) * 4) / 4 + 0;
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'limit') return { ...s, k: quarter(Math.log(Math.max(z[1], 0.01)) / Math.log(4)) };
  const x = +z[0].toFixed(1) + 0;
  return id === 'a' ? { ...s, a: +clamp(x, -2.5, s.b - APART).toFixed(1) + 0 } : { ...s, b: +clamp(x, s.a + APART, 2.5).toFixed(1) + 0 };
}
/** The state after `by` steps with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @returns {State} */
export const nudged = (mode, s, id, by) => (mode === 'limit' ? { ...s, k: quarter(s.k + by / 4) } : moved(mode, s, id, [(id === 'a' ? s.a : s.b) + by / 10, 0]));

const two = (/** @type {number} */ v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace(/\.?0+$/, '');
const list = (/** @type {number[]} */ xs) => xs.map((x) => `$${two(x)}$`).join(' and ');
/** @param {State} s */
const found = (s) => { const c = witnesses(s); return c.length ? `$f'(c)=${two(average(s))}$ at $c=${two(c[0])}$${s.goal === 0 ? ' and all other points between' : c.length > 1 ? ` and at $${two(c[1])}$` : ''}.` : 'No point between has this slope.'; };
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'slope') { const bad = corners(s); return `Between $a=${two(s.a)}$ and $b=${two(s.b)}$, $f$ ${bad.length ? `has no derivative at ${list(bad)}` : 'has a derivative everywhere'}. Average slope $${two(average(s))}$. ${found(s)}`; }
  const to = limit(s);
  return `$f_n$ has the height $n^{${two(s.k)}}$. $\\int f_n\\to${to === Infinity ? '\\infty' : to}$. The integral of $g$ is ${dominated(s) ? 'finite' : 'infinite'}.`;
}
/** @param {Mode} mode @param {State} s @param {string} id */
export const describe = (mode, s, id) => (mode === 'limit' ? `the height of f n is n to the power ${s.k}. Arrow keys change it.` : `${id} is at ${id === 'a' ? s.a : s.b}. Left and right arrow keys move it.`);

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  slope: [
    {
      goal: '$f(x)=|x|$. Choose $a$ and $b$ so that no point between them has the average slope.',
      check: (s) => !witnesses(s).length || 'there is such a point.',
      why: 'With the corner between $a$ and $b$ the average slope is greater than $-1$ and less than $1$. The graph has only the slopes $-1$ and $1$. It jumps over all others at the corner.',
      hint: 'Which slopes does this graph have? Get an average that is none of them.',
    },
    {
      goal: 'Repair it for $f(x)=\\tfrac12|x^2-1|$. Choose $a$ and $b$ at least $2$ apart so that the theorem applies.',
      check: (s) => (s.b - s.a < 2 - 1e-9 ? `they are only $${two(s.b - s.a)}$ apart.` : !corners(s).length || `$f$ has no derivative at ${list(corners(s))}.`),
      why: 'Both corners are now at the ends. The theorem asks for a derivative only strictly between $a$ and $b$. At the ends $f$ just has to be continuous.',
      hint: 'Read the condition again. Which points may be corners?',
    },
    {
      goal: '$f(x)=\\sqrt[3]x$ has no derivative at $0$. Choose $a\\lt0\\lt b$ so that no point between has the average slope.',
      impossible: true,
      check: (s) => (corners(s).length ? 'there is such a point.' : '$0$ is not between $a$ and $b$.'),
      why: 'The graph is vertical at $0$, and on the longer side its slope falls from $\\infty$ to less than the average. So some point has the average slope. The theorem does not apply here, but what it says is still true.',
    },
  ],
  limit: [
    {
      goal: '$f_n(x)=n^kx^n$ for $0\\le x\\le1$. Choose $k$ so that the integrals do not tend to $0$, although $f_n(x)\\to0$ for every $x\\lt1$.',
      check: (s) => limit(s) !== 0 || 'the integrals tend to $0$.',
      why: 'For $k=1$ the integral is $\\frac n{n+1}$. At each fixed $x\\lt1$ the powers win and $f_n(x)\\to0$. The area is still there. It is squeezed against the point $1$.',
      hint: 'The integral of $x^n$ is $\\frac1{n+1}$. What balances it?',
    },
    {
      goal: 'Repair it: find the greatest $k$ on the slider for which $g$ has a finite integral.',
      check: (s) => (!dominated(s) ? 'the integral of $g$ is infinite.' : s.k === 0.75 || 'a greater $k$ is possible.'),
      why: 'Near $1$ the graph of $g$ grows like $(1-x)^{-k}$. The area under it is finite for every $k\\lt1$. So the theorem applies, and the integrals tend to $0$.',
      hint: 'Move $k$ one step at a time and watch the readout.',
    },
    {
      goal: 'Now $f_n$ is a box of width $1$ that starts at $n$, with the height $n^k$. Make the integrals tend to $0$, although $g$ has an infinite integral.',
      check: (s) => (limit(s) !== 0 ? 'the integrals do not tend to $0$.' : !dominated(s) || 'the integral of $g$ is finite.'),
      why: 'For $-1\\le k\\lt0$ each box is smaller than the one before, but all together have infinite area, as in $1+\\frac12+\\frac13+\\dots$ The theorem does not apply here, but what it says is still true.',
      hint: 'The area under $g$ is the sum of all boxes. When is a sum of powers of $n$ infinite although its terms tend to $0$?',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** @param {Mode} mode */
export const sizeOf = (mode) => /** @type {[number, number]} */ (mode === 'slope' ? [640, 400] : [640, 360]);
const N = 8;

/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene([chartOf(mode, s)], w, h, measure), { curve, mark } = fig;
  if (mode === 'slope') {
    const { f } = CURVES[s.goal], m = average(s), at = (/** @type {number} */ x) => /** @type {V} */ ([x, f(x)]);
    // Finer near 0, where the cube root is steep; the corners are points of the curve.
    curve('f', 0, [...range(200).map((q) => 2.5 * (2 * q - 1) ** 3), ...CURVES[s.goal].bad].sort((x, y) => x - y).map(at), 'stroke:var(--blue);stroke-width:2.5');
    curve('chord', 0, [at(s.a), at(s.b)], 'stroke:var(--yellow);stroke-width:2;stroke-dasharray:6 4', false);
    const c = witnesses(s)[0], t = 0.7 / Math.hypot(1, m);
    curve('tangent', 0, c === undefined ? [] : [[c - t, f(c) - m * t], [c + t, f(c) + m * t]], 'stroke:var(--green);stroke-width:4');
    for (const i of [0, 1]) {
      const x = corners(s)[i], r = 9, [px, py] = x === undefined ? [0, 0] : fig.px(0, at(x));
      fig.strokes.push({ id: `bad${i}`, chart: 0, css: 'stroke:var(--pink);stroke-width:2.5', d: x === undefined ? '' : `M${px - r},${py}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0` });
    }
    mark('a', 'a', 'yellow', 0, [at(s.a)]); mark('b', 'b', 'yellow', 0, [at(s.b)]);
  } else {
    const box = boxes(s);
    curve('g', 0, box ? range(N - 1).flatMap((q) => { const n = 1 + Math.round(q * (N - 1)); return /** @type {V[]} */ ([[n, n ** s.k], [n + 1, n ** s.k]]); }) : range(300).map((q) => { const x = 1 - (1 - q) ** 2 * 0.999 - 0.001; return /** @type {V} */ ([x, Math.min(20, top(s, x))]); }), 'stroke:var(--yellow);stroke-width:5');
    for (let n = 1; n <= N; n++) {
      const y = n ** s.k;
      curve(`f${n}`, 0, box ? [[n, 0], [n, y], [n + 1, y], [n + 1, 0]] : range(100).map((q) => [q, term(s, n, q)]), `stroke:color-mix(in srgb, var(--blue) ${n === 4 ? 100 : 60}%, var(--panel));stroke-width:${n === 4 ? 2.5 : 1.5}`);
    }
    mark('n-g', 'g', 'yellow', 0, box ? [[1.5, 1]] : [[0.05, Math.max(top(s, 0.05), 0.05)]], true);
    mark('k', 'f₄', 'blue', 0, [box ? [4, 4 ** s.k] : [1, 4 ** s.k]]);
  }
  return fig.finish();
}

/** The point under a pixel. @param {ReturnType<typeof scene>} sc @param {import('./chart-scene.mjs').ChartSpec} c @param {Pt} at @returns {V} */
export const pointAt = (sc, c, [x, y]) => [c.x[0] + (x - sc.charts[0].plot.x) / sc.charts[0].kx, c.y[1] - (y - sc.charts[0].plot.y) / sc.charts[0].ky];
