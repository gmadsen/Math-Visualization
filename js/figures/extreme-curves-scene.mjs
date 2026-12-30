// ABOUTME: The charts of the extreme value theory page as data: three modes (max, shape, flood), each with its mathematics,
// ABOUTME: its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (extreme-curves.mjs) uses the same call. Unit tests:
// scripts/test-extreme-curves.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'max' | 'shape' | 'flood'} Mode */
/**
 * @typedef {object} State
 * @property {number} x  max, shape: the marked value
 * @property {number} k  max: the maximum is taken over 2^k values
 * @property {number} s  shape: the parameter ξ
 * @property {number} T  flood: the return period in years
 * @property {number} N  flood: for how many years we look
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** P(the largest of n exponential values with mean 1 is at most x). @param {number} n @param {number} x */
export const below = (n, x) => (x <= 0 ? 0 : (1 - Math.exp(-x)) ** n);
/** The value that the largest of n stays below with probability p. @param {number} n @param {number} p */
export const quantile = (n, p) => -Math.log(-Math.expm1(Math.log(p) / n));
/** The length of the range from the 5 % point to the 95 % point. @param {number} n */
export const range = (n) => quantile(n, 0.95) - quantile(n, 0.05);
/** t(x) = (1+ξx)^(-1/ξ), or e^(-x) for ξ = 0; the limit law is e^(-t). @param {number} s @param {number} x */
const tail = (s, x) => (s === 0 ? Math.exp(-x) : 1 + s * x <= 1e-12 ? (s > 0 ? Infinity : 0) : (1 + s * x) ** (-1 / s));
/** The density of the limit law. @param {number} s @param {number} x */
export const density = (s, x) => { const t = tail(s, x); return t === Infinity || t === 0 ? 0 : t ** (s + 1) * Math.exp(-t); };
/** P(a value above x) for the limit law. @param {number} s @param {number} x */
export const above = (s, x) => -Math.expm1(-tail(s, x));
/** P(at least one flood in N years) when each year has the probability 1/T. @param {number} T @param {number} N */
export const chance = (T, N) => 1 - (1 - 1 / T) ** N;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  max: [{ x: [0, 12], y: [0, 1], title: 'x across, P(largest ≤ x) up', every: { x: 2, y: 0.2 } }],
  shape: [{ x: [-4, 8], y: [0, 0.6], title: 'x across, density up', every: { x: 2, y: 0.2 } }],
  flood: [{ x: [0, 1000], y: [0, 1], title: 'T in years across, chance up', every: { x: 200, y: 0.2 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  max: [{ id: 'x', name: 'x', chart: 0 }, { id: 'n-one', chart: 0, bare: true }, { id: 'n-more', chart: 0, bare: true }, { id: 'n-range', chart: 0, bare: true }],
  shape: [{ id: 'x', name: 'x', chart: 0 }, { id: 'n-zero', chart: 0, bare: true }, { id: 'n-shape', chart: 0, bare: true }],
  flood: [{ id: 'T', name: 'T', chart: 0 }, { id: 'n-years', chart: 0, bare: true }],
};
/** @type {Record<Mode, { key: 'k' | 's' | 'N', label: string, min: number, max: number, step: number, digits: number, show: (v: number) => string }>} */
export const SLIDER = {
  max: { key: 'k', label: 'number of values $n$', min: 0, max: 10, step: 1, digits: 0, show: (v) => String(2 ** v) },
  shape: { key: 's', label: 'shape $\\xi$', min: -0.5, max: 1, step: 0.05, digits: 2, show: (v) => v.toFixed(2).replace('-', '−') },
  flood: { key: 'N', label: 'years $N$', min: 1, max: 100, step: 1, digits: 0, show: String },
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ x: mode === 'max' ? 3 : 2, k: 2, s: 0, T: 100, N: 30 });
const clamp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => Math.min(b, Math.max(a, x));
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export const moved = (mode, s, _id, z) => (mode === 'flood' ? { ...s, T: clamp(25, 1000, 25 * Math.round(z[0] / 25)) } : { ...s, x: +clamp(CHARTS[mode][0].x[0], CHARTS[mode][0].x[1], z[0]).toFixed(1) + 0 });
/** The state after `by` steps to the right with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} _up @returns {State} */
export const nudged = (mode, s, id, by, _up) => moved(mode, s, id, [mode === 'flood' ? s.T + 25 * by : s.x + by / 10, 0]);
/** A probability in words with maths. @param {number} p */
const prob = (p) => (p > 0 && p < 0.0005 ? 'less than $0.0005$' : p > 0.9995 && p < 1 ? 'more than $0.999$' : `$${p === 0 || p === 1 ? p : p.toFixed(3)}$`);
const percent = (/** @type {number} */ p) => `$${(100 * p).toFixed(p < 0.1 ? 1 : 0)}\\,\\%$`;

/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'max') { const n = 2 ** s.k; return `${n === 1 ? 'One value' : `The largest of $${n}$ values`} is at most $${s.x.toFixed(1)}$ with probability ${prob(below(n, s.x))}. With probability $90\\,\\%$ it is between $${quantile(n, 0.05).toFixed(2)}$ and $${quantile(n, 0.95).toFixed(2)}$.`; }
  if (mode === 'shape') return `Shape $\\xi=${s.s.toFixed(2)}$ (${s.s === 0 ? 'Gumbel' : s.s > 0 ? 'Fréchet' : 'Weibull'}): a value above $${s.x.toFixed(1)}$ has probability ${prob(above(s.s, s.x))}. ${s.s === 0 ? 'Every number is possible.' : `No value is ${s.s < 0 ? 'above' : 'below'} $${(-1 / s.s).toFixed(2)}$.`}`;
  return `A flood that comes once in $${s.T}$ years on average: the chance to see at least one in $${s.N}$ ${s.N === 1 ? 'year' : 'years'} is ${percent(chance(s.T, s.N))}.`;
}
/** @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'flood' ? `return period ${s.T} years, chance ${(100 * chance(s.T, s.N)).toFixed(0)} percent.` : `x ${s.x.toFixed(1)}, probability ${(mode === 'max' ? below(2 ** s.k, s.x) : above(s.s, s.x)).toFixed(3)}.`) + ' Left and right arrow keys move the point.';

const EPS = 1e-9;
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  max: [
    {
      goal: 'Take $n=64$. Find the $x$, to one decimal, for which $P(\\text{largest}\\le x)$ is as close to $\\tfrac12$ as possible.',
      check: ({ k, x }) => { const off = (/** @type {number} */ u) => Math.abs(below(64, u) - 0.5); return k !== 6 ? `there are $${2 ** k}$ values, not $64$.` : off(x) < Math.min(off(x - 0.1), off(x + 0.1)) || `the probability is ${prob(below(64, x))}.`; },
      why: 'One value is above $4.5$ only with probability $0.011$. But with $64$ values there are $64$ chances, and $(1-0.011)^{64}\\approx\\tfrac12$.',
      hint: 'Set $n$ first. Then move the point to the height $0.5$.',
    },
    {
      goal: 'Put the point at $x=5$. Find the smallest $n$ on the slider for which the largest value is above $5$ with probability at least $\\tfrac12$.',
      check: ({ k, x }) => (x !== 5 ? 'the point is not at $x=5$.' : below(2 ** k, 5) > 0.5 ? `with $${2 ** k}$ values this probability is only $${(1 - below(2 ** k, 5)).toFixed(3)}$.` : below(2 ** (k - 1), 5) > 0.5 || 'fewer values are enough.'),
      why: 'Each time $n$ is doubled, the curve moves to the right by about $\\ln2\\approx0.69$. So the largest value grows only like $\\ln n$.',
      hint: 'The point must be at the height $\\tfrac12$ or below.',
    },
    {
      goal: 'Find an $n$ for which the pink range, which contains the largest value with probability $90\\,\\%$, is longer than $5$.',
      impossible: true,
      check: ({ k }) => `for $n=${2 ** k}$ its length is $${range(2 ** k).toFixed(2)}$.`,
      why: 'The curve moves to the right, but its form settles down. The length of the range comes closer and closer to $4.07$ and never passes it. Section 3 finds the limiting form.',
    },
  ],
  shape: [
    {
      goal: 'Find the shape for which values up to $4$ are possible, but no value above $4$.',
      check: ({ s }) => (s >= 0 ? 'arbitrarily large values are possible.' : Math.abs(-1 / s - 4) < EPS || `the largest possible value is $${(-1 / s).toFixed(2)}$.`),
      why: 'For $\\xi<0$ the law ends at $-1/\\xi$, where $1+\\xi x$ becomes $0$. With $\\xi=-\\tfrac14$ this is $4$.',
      hint: 'Only shapes on one side of $0$ have an end on the right.',
    },
    {
      goal: 'Put the point at $x=4$. Find the smallest shape on the slider for which a value above $4$ has probability at least $10\\,\\%$.',
      check: ({ s, x }) => (x !== 4 ? 'the point is not at $x=4$.' : above(s, 4) < 0.1 ? `this probability is ${prob(above(s, 4))}.` : above(+(s - 0.05).toFixed(2), 4) < 0.1 || 'a smaller shape is enough.'),
      why: 'For $\\xi=0$ it was about $2\\,\\%$. Near $x=0$ the two curves look almost alike, but far away they differ by a factor of six. The shape decides about the extremes.',
      hint: 'A larger $\\xi$ makes the right end heavier.',
    },
    {
      goal: 'Take a shape of $0.20$ or more. Find an $x$ such that no value above $x$ is possible.',
      impossible: true,
      check: ({ s, x }) => (s < 0.2 - EPS ? 'the shape is less than $0.20$.' : `a value above $${x.toFixed(1)}$ has probability ${prob(above(s, x))}.`),
      why: 'For $\\xi>0$ and large $x$ the probability is about $(\\xi x)^{-1/\\xi}$. This is a power of $x$. It becomes small, but it is never $0$, and it falls much more slowly than $e^{-x}$.',
    },
  ],
  flood: [
    {
      goal: 'A house will stand for $50$ years. Find the smallest $T$ for which the chance of a flood in this time is at most $20\\,\\%$.',
      check: ({ T, N }) => (N !== 50 ? 'we do not look at $50$ years.' : chance(T, 50) > 0.2 ? `the chance is ${percent(chance(T, 50))}.` : chance(T - 25, 50) > 0.2 || 'a smaller $T$ is enough.'),
      why: 'The house must be safe against a flood that comes once in $225$ years on average, although it stands only for $50$.',
      hint: 'Set the years first. Then move the point down to the height $0.2$.',
    },
    {
      goal: 'Take the flood with $T=100$. After how many years is it more likely than not that it has come at least once?',
      check: ({ T, N }) => (T !== 100 ? '$T$ is not $100$.' : chance(100, N) <= 0.5 ? `the chance is ${percent(chance(100, N))}.` : chance(100, N - 1) <= 0.5 || 'fewer years are enough.'),
      why: '$0.99^{69}$ is just below $\\tfrac12$. In general it takes about $T\\ln2\\approx0.69\\,T$ years.',
      hint: 'Put $T$ at $100$ and move the slider.',
    },
    {
      goal: 'Let $N=T$, so that we look for as many years as the flood needs on average. Make the chance less than $60\\,\\%$.',
      impossible: true,
      check: ({ T, N }) => (N !== T ? '$N$ and $T$ are different.' : `the chance is $${(100 * chance(T, N)).toFixed(1)}\\,\\%$.`),
      why: 'The chance that nothing happens is $(1-\\tfrac1T)^T$. This is always less than $e^{-1}\\approx0.37$. So the chance of a flood is always above $63\\,\\%$, and it never reaches certainty.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig, [x0, x1] = CHARTS[mode][0].x;
  const key = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ x, /** @type {number} */ y) => {
    const span = x1 - x0;
    curve(`k-${id}`, 0, [[x, y], [x + 0.05 * span, y]], `stroke:var(--${hue});stroke-width:2.5`, false);
    mark(id, name, hue, 0, [[x + 0.06 * span, y]], 'right');
  };
  /** @param {(x: number) => number} f @param {number} [a] @param {number} [b] */
  const graph = (f, a = x0, b = x1) => Array.from({ length: 601 }, (_, i) => { const x = a + ((b - a) * i) / 600; return /** @type {V} */ ([x, f(x)]); });
  const beside = (/** @type {V} */ [x, y], /** @type {number} */ up) => [0, 1, 2].map((i) => /** @type {V} */ ([x, y + i * up]));
  if (mode === 'max') {
    const n = 2 ** s.k;
    curve('one', 0, graph((x) => below(1, x)), 'stroke:var(--mute);stroke-width:1.8');
    curve('range', 0, [[quantile(n, 0.05), 0.012], [quantile(n, 0.95), 0.012]], 'stroke:var(--pink);stroke-width:5', false);
    curve('more', 0, graph((x) => below(n, x)), 'stroke:var(--blue);stroke-width:2.8');
    key('n-one', 'one value', 'mute', 8.4, 0.42);
    key('n-more', n === 1 ? 'the same' : `n = ${n}`, 'blue', 8.4, 0.31);
    key('n-range', '90 %', 'pink', 8.4, 0.2);
    mark('x', `x = ${s.x.toFixed(1)}`, 'yellow', 0, beside([s.x, below(n, s.x)], -0.06));
  } else if (mode === 'shape') {
    const from = s.s > 0 ? Math.max(x0, -1 / s.s) : x0, to = s.s < 0 ? Math.min(x1, -1 / s.s) : x1;
    curve('zero', 0, graph((x) => density(0, x)), 'stroke:var(--mute);stroke-width:1.8');
    curve('shape', 0, graph((x) => density(s.s, x), from, to), 'stroke:var(--blue);stroke-width:2.8');
    key('n-zero', 'ξ = 0', 'mute', 2.6, 0.55);
    key('n-shape', s.s === 0 ? 'the same' : `ξ = ${SLIDER.shape.show(s.s)}`, 'blue', 2.6, 0.48);
    curve('drop', 0, [[s.x, 0], [s.x, density(s.s, s.x)]], 'stroke:var(--yellow);stroke-width:1.5;stroke-dasharray:4 3', false);
    mark('x', `x = ${s.x.toFixed(1).replace('-', '−')}`, 'yellow', 0, beside([s.x, density(s.s, s.x)], 0.035));
  } else {
    curve('years', 0, graph((T) => chance(T, s.N), 1, x1), 'stroke:var(--blue);stroke-width:2.8');
    key('n-years', `N = ${s.N}`, 'blue', 620, 0.9);
    mark('T', `T = ${s.T}`, 'yellow', 0, beside([s.T, chance(s.T, s.N)], 0.06));
  }
  return fig.finish();
}

/** The point under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
