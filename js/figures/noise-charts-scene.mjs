// ABOUTME: The charts of the stochastic PDE page as data: three modes (average, sum, dims), each with its mathematics, its
// ABOUTME: goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (noise-charts.mjs) uses the same call. The random numbers are
// the same on every visit. Unit tests: scripts/test-noise-charts.mjs.

import { chartScene } from './chart-scene.mjs';
import { random } from './percolation-grid-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'average' | 'sum' | 'dims'} Mode */
/**
 * @typedef {object} State
 * @property {number} m  average: the interval is cut into 2^m cells
 * @property {number} w  average: the right end of the window, which begins at 0
 * @property {number} n  sum: the number of waves; dims: the largest wave number in each direction
 * @property {number} x  sum: where the variance is read off
 * @property {number} s  average, sum: which random sample is shown
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const FINE = 256, WAVES = 60;
/** `n` independent standard normal numbers, the same for the same seed. @param {number} seed @param {number} n */
export function normals(seed, n) {
  const r = random(seed);
  return Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()));
}
/** @type {Record<number, number[]>} */
const steps = {}, /** @type {Record<number, number[]>} */ heights = {};
for (let s = 1; s <= 5; s++) { steps[s] = normals(100 + s, FINE); heights[s] = normals(200 + s, WAVES); }
/** White noise on 2^m cells of [0, 1]: each value is the integral over its cell divided by the length of the cell. @param {number} s @param {number} m */
export function noise(s, m) {
  const cells = 2 ** m, k = FINE / cells;
  return Array.from({ length: cells }, (_, i) => (steps[s].slice(i * k, (i + 1) * k).reduce((a, b) => a + b, 0) / Math.sqrt(FINE)) * cells);
}
/** The average of the noise over [0, w]. @param {number} s @param {number} m @param {number} w */
export function average(s, m, w) {
  const v = noise(s, m), k = Math.round(w * v.length);
  return v.slice(0, k).reduce((a, b) => a + b, 0) / k;
}
/** The first n waves of the solution in equilibrium on [0, 1], with ends held at 0. @param {number} s @param {number} n @param {number} x */
export function sum(s, n, x) {
  let u = 0;
  for (let k = 1; k <= n; k++) u += (heights[s][k - 1] * Math.SQRT2 * Math.sin(k * Math.PI * x)) / (k * Math.PI);
  return u;
}
/** The variance of that sum. @param {number} n @param {number} x */
export function variance(n, x) {
  let v = 0;
  for (let k = 1; k <= n; k++) v += (2 * Math.sin(k * Math.PI * x) ** 2) / (k * Math.PI) ** 2;
  return v;
}
const TOP = 32;
/** SPREAD[d][N]: the variance at a point of a torus of side 1 in dimension d, with all waves up to N in each direction. */
export const SPREAD = [1, 2, 3].map((d) => {
  const shell = Array(TOP + 1).fill(0);
  for (let a = 0; a <= TOP; a++) for (let b = 0; b <= (d > 1 ? TOP : 0); b++) for (let c = 0; c <= (d > 2 ? TOP : 0); c++) {
    if (a + b + c) shell[Math.max(a, b, c)] += ((a ? 2 : 1) * (b ? 2 : 1) * (c ? 2 : 1)) / (4 * Math.PI ** 2 * (a * a + b * b + c * c));
  }
  let v = 0;
  return shell.map((u) => (v += u));
});

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  average: [{ x: [0, 1], y: [-55, 55], title: 'place across, value of the noise up', every: { x: 0.25, y: 10 } }],
  sum: [{ x: [0, 1], y: [-1.6, 1.6], title: 'x across, u up', every: { x: 0.2, y: 0.5 } }],
  dims: [{ x: [1, TOP], y: [0, 3], title: 'N across, variance at a point up', every: { x: 5, y: 0.5 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  average: [{ id: 'w', name: 'w', chart: 0 }],
  sum: [{ id: 'x', name: 'x', chart: 0 }, { id: 'n-u', chart: 0, bare: true }, { id: 'n-b', chart: 0, bare: true }],
  dims: [{ id: 'n', name: 'N', chart: 0 }, { id: 'n-3', chart: 0, bare: true }, { id: 'n-2', chart: 0, bare: true }, { id: 'n-1', chart: 0, bare: true }],
};
/** @typedef {{ key: 'm' | 'n' | 's', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Slider} */
const SAMPLE = { key: 's', label: 'sample', min: 1, max: 5, step: 1, digits: 0 };
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  average: [{ key: 'm', label: 'cells $2^m$, $m$', min: 4, max: 8, step: 1, digits: 0 }, SAMPLE],
  sum: [{ key: 'n', label: 'waves $n$', min: 1, max: WAVES, step: 1, digits: 0 }, SAMPLE],
  dims: [],
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ m: 5, w: 0.5, n: mode === 'sum' ? 3 : 4, x: 0.3, s: 1 });
const clamp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => Math.min(b, Math.max(a, x));
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export function moved(mode, s, _id, z) {
  if (mode === 'average') return { ...s, w: clamp(1, 16, Math.round(16 * z[0])) / 16 };
  if (mode === 'sum') return { ...s, x: +clamp(0, 1, z[0]).toFixed(2) + 0 };
  return { ...s, n: clamp(1, TOP, Math.round(z[0])) };
}
/** The state after `by` steps with the arrow keys, right and up counted forwards. @param {Mode} mode @param {State} s @param {string} id @param {number} by @returns {State} */
export const nudged = (mode, s, id, by) => moved(mode, s, id, [mode === 'average' ? s.w + by / 16 : mode === 'sum' ? s.x + by / 100 : s.n + by, 0]);

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const size = (/** @type {number} */ m) => num(Math.sqrt(2 ** m), 1);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'average') return `$${2 ** s.m}$ cells: a value has the typical size $${size(s.m)}$. The average over the window of width $${num(s.w, 4)}$ is $${num(average(s.s, s.m, s.w))}$, and its typical size is $${num(1 / Math.sqrt(s.w))}$.`;
  if (mode === 'sum') return `${s.n === 1 ? 'One wave' : `$${s.n}$ waves`}: at $x=${num(s.x)}$ this sample has $u=${num(sum(s.s, s.n, s.x))}$. The variance there is $${num(variance(s.n, s.x), 4)}$, and with all waves $${num(s.x * (1 - s.x), 4)}$.`;
  return `Waves up to $N=${s.n}$: the variance is $${num(SPREAD[0][s.n], 4)}$ on the circle, $${num(SPREAD[1][s.n], 3)}$ on the torus and $${num(SPREAD[2][s.n], 3)}$ in three dimensions.`;
}
/** @param {Mode} mode @param {State} s */
export function describe(mode, s) {
  const at = mode === 'average' ? `window from 0 to ${num(s.w, 4)}, average ${num(average(s.s, s.m, s.w))}` : mode === 'sum' ? `x ${num(s.x)}, u ${num(sum(s.s, s.n, s.x))}` : `N ${s.n}, variances ${[0, 1, 2].map((d) => num(SPREAD[d][s.n], 3)).join(', ')}`;
  return `${at}. Left and right arrow keys move it.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  average: [
    {
      goal: 'Make the cells so small that a value has a typical size of more than $10$. Use no more cells than you need.',
      check: ({ m }) => (2 ** m <= 100 ? `the typical size is $${size(m)}$.` : 2 ** (m - 1) <= 100 || 'fewer cells are enough.'),
      why: 'With cells of length $h$ the typical size is $\\tfrac1{\\sqrt h}$. It grows without limit when the grid gets finer. So white noise has no value at a point.',
      hint: 'Use the slider for the cells.',
    },
    {
      goal: 'Choose a window over which the average has the typical size $2$.',
      check: ({ w }) => w === 0.25 || `the typical size is $${num(1 / Math.sqrt(w))}$.`,
      why: 'For a window of width $w$ the typical size is $\\tfrac1{\\sqrt w}$. A smaller window gives a wilder average.',
      hint: 'Which width $w$ has $\\tfrac1{\\sqrt w}=2$?',
    },
    {
      goal: 'Let the window have the width $\\tfrac14$. Choose a grid that changes the average of sample $1$.',
      impossible: true,
      check: ({ m, w, s }) => (w !== 0.25 ? 'the width is not $\\tfrac14$.' : s !== 1 ? 'this is another sample.' : `the average is $${num(average(s, m, w))}$, as on the other grids.`),
      why: 'The values change, but not their averages over fixed windows. These averages are what remains when the cells shrink to points.',
    },
  ],
  sum: [
    {
      goal: 'Take $x=0.5$. Find the smallest number of waves for which the variance there is at least $0.24$.',
      check: ({ n, x }) => (x !== 0.5 ? 'the point is not at $x=0.5$.' : variance(n, x) < 0.24 ? `the variance is $${num(variance(n, x), 4)}$.` : variance(n - 1, x) < 0.24 || 'fewer waves are enough.'),
      why: 'The whole variance is $\\tfrac14$. The first wave alone gives $\\tfrac2{\\pi^2}\\approx0.203$. The waves with even numbers are $0$ in the middle.',
      hint: 'Move the point first, then the slider.',
    },
    {
      goal: 'Find a place where the solution with all waves has the variance $0.16$.',
      check: ({ x }) => Math.abs(x * (1 - x) - 0.16) < 1e-9 || `there the variance is $${num(x * (1 - x), 4)}$.`,
      why: 'Solve $x(1-x)=0.16$: this gives $x=0.2$ or $x=0.8$. Near the ends the string is held, so it can move less.',
      hint: 'The variance with all waves is $x(1-x)$.',
    },
    {
      goal: 'Find an $x$ and a number of waves for which the variance is more than $0.25$.',
      impossible: true,
      check: ({ n, x }) => `the variance is $${num(variance(n, x), 4)}$.`,
      why: 'With all waves it is $x(1-x)\\le\\tfrac14$, and each wave only adds to it. So in one dimension the sum stays finite.',
    },
  ],
  dims: [
    {
      goal: 'Find the smallest $N$ for which the variance in three dimensions is more than $1$.',
      check: ({ n }) => (SPREAD[2][n] <= 1 ? `it is $${num(SPREAD[2][n], 3)}$.` : SPREAD[2][n - 1] <= 1 || 'a smaller $N$ is enough.'),
      why: 'In three dimensions the variance grows like $N$ itself.',
      hint: 'Look at the steepest curve.',
    },
    {
      goal: 'On the torus (two dimensions) the variance grows by $0.101$ from $N=4$ to $N=8$. Find the $N$ at which it has grown by the same amount once more, up to $0.005$.',
      check: ({ n }) => { const more = SPREAD[1][n] - SPREAD[1][8]; return Math.abs(more - (SPREAD[1][8] - SPREAD[1][4])) <= 0.005 || (more < 0 ? 'this $N$ is less than $8$.' : `since $N=8$ it has grown by $${num(more, 3)}$.`); },
      why: 'One must double $N$ again, and not add $4$. Each doubling adds about $\\tfrac{\\ln2}{2\\pi}\\approx0.11$. The variance grows like $\\tfrac1{2\\pi}\\ln N$: slowly, but without limit.',
      hint: 'Adding $4$ is not enough.',
    },
    {
      goal: 'Find an $N$ for which the variance on the circle (one dimension) is more than $\\tfrac1{12}$.',
      impossible: true,
      check: ({ n }) => `it is $${num(SPREAD[0][n], 4)}$, and $\\tfrac1{12}\\approx0.0833$.`,
      why: 'The sum of all $\\tfrac1{k^2}$ is finite, and here it gives exactly $\\tfrac1{12}$. Only in one dimension does the solution have a value at each point.',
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
  const key = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ x, /** @type {number} */ y, more = '') => {
    const c = CHARTS[mode][0], span = c.x[1] - c.x[0];
    curve(`k-${id}`, 0, [[x, y], [x + 0.05 * span, y]], `stroke:var(--${hue});stroke-width:2.5${more}`, false);
    mark(id, name, hue, 0, [[x + 0.06 * span, y]], 'right');
  };
  const DASH = ';stroke-dasharray:5 4';
  if (mode === 'average') {
    const v = noise(s.s, s.m), a = average(s.s, s.m, s.w);
    curve('zero', 0, [[0, 0], [1, 0]], 'stroke:var(--mute);stroke-width:1', false);
    curve('noise', 0, v.flatMap((y, i) => /** @type {V[]} */ ([[i / v.length, y], [(i + 1) / v.length, y]])), 'stroke:var(--blue);stroke-width:1.8;stroke-linejoin:round', false);
    curve('window', 0, [[0, -46], [0, 46], [s.w, 46], [s.w, -46], [0, -46]], `stroke:var(--mute);stroke-width:1.3${DASH}`, false);
    curve('mean', 0, [[0, a], [s.w, a]], 'stroke:var(--pink);stroke-width:4', false);
    mark('w', 'w', 'yellow', 0, [[s.w, 46], [s.w, 38]]);
  } else if (mode === 'sum') {
    const xs = Array.from({ length: 401 }, (_, i) => i / 400), sd = (/** @type {number} */ x) => Math.sqrt(x * (1 - x));
    for (const e of [1, -1]) curve(`band${e}`, 0, xs.map((x) => [x, e * sd(x)]), `stroke:var(--mute);stroke-width:1.6${DASH}`);
    curve('u', 0, xs.map((x) => [x, sum(s.s, s.n, x)]), 'stroke:var(--blue);stroke-width:2.4');
    key('n-u', s.n === 1 ? 'one wave' : `${s.n} waves`, 'blue', 0.04, 1.42); key('n-b', '±√(x(1−x))', 'mute', 0.45, 1.42, DASH);
    const y = sum(s.s, s.n, s.x);
    mark('x', 'x', 'yellow', 0, [[s.x, y], [s.x, y + 0.12], [s.x, y - 0.12]]);
  } else {
    const HUES = ['blue', 'green', 'pink'], y = SPREAD[2][s.n];
    curve('at', 0, [[s.n, 0], [s.n, Math.min(3, y)]], 'stroke:var(--mute);stroke-width:1;stroke-dasharray:2 4', false);
    SPREAD.forEach((v, d) => curve(`d${d + 1}`, 0, v.slice(1).map((u, i) => [i + 1, u]), `stroke:var(--${HUES[d]});stroke-width:2.6`));
    ['3 dimensions', '2 dimensions', '1 dimension'].forEach((name, i) => key(`n-${3 - i}`, name, HUES[2 - i], 16, 2.65 - 0.35 * i));
    mark('n', y > 2.95 ? 'N ↑' : 'N', 'yellow', 0, [[s.n, Math.min(2.95, y)], [s.n, Math.min(2.95, y) - 0.15]]);
  }
  return fig.finish();
}

/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
