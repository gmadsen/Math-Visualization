// ABOUTME: The charts of the page on linear models as data: four modes (line, lever, groups, shrink), each with its mathematics, its
// ABOUTME: goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (regression-charts.mjs) uses the same call. Unit tests:
// scripts/test-regression-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'line' | 'lever' | 'groups' | 'shrink'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  line: the height of the line at x = 0
 * @property {number} b  line: its slope
 * @property {number} u  lever: the place x of the sixth point
 * @property {number} z  lever: its height y
 * @property {number} m  groups: the distance between neighbouring means
 * @property {number} w  groups: the spread inside each group
 * @property {number} t  shrink: the true coefficient
 * @property {number} l  shrink: the penalty λ
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** Five measurements; their best line is 1 + x/2, and its sum of squares is 1. @type {V[]} */
export const DATA = [[0, 1.5], [1, 1], [2, 1.5], [3, 3], [4, 3]];
/** The same heights one step to the right, for the lever. @type {V[]} */
export const FIVE = DATA.map(([x, y]) => [x + 1, y]);
/** The best line through the points: height at 0, slope, and the lever of the last point. @param {V[]} ps */
export function fit(ps) {
  const n = ps.length, mx = ps.reduce((t, p) => t + p[0], 0) / n, my = ps.reduce((t, p) => t + p[1], 0) / n;
  const sxx = ps.reduce((t, p) => t + (p[0] - mx) ** 2, 0), slope = ps.reduce((t, p) => t + (p[0] - mx) * (p[1] - my), 0) / sxx;
  return { at0: my - slope * mx, slope, lever: 1 / n + (ps[n - 1][0] - mx) ** 2 / sxx };
}
/** The sum of the squared residuals and the sum of the residuals of a line. @param {number} a @param {number} b */
export const errors = (a, b) => DATA.reduce(([q, r], [x, y]) => { const d = y - a - b * x; return [q + d * d, r + d]; }, [0, 0]);
/** Three groups of four measurements. @param {State} s @returns {number[][]} */
export const groups = (s) => [-1, 0, 1].map((k) => [-1.5, 0.5, -0.5, 1.5].map((d) => 5 + k * s.m + d * s.w));
/** The sums of squares between and within the groups, and their ratio per degree of freedom. @param {State} s */
export const parts = ({ m, w }) => ({ between: 8 * m * m, within: 15 * w * w, F: (8 * m * m) / 2 / ((15 * w * w) / 9) });
export const LIMIT = 4.26;
/** The parts of the mean squared error of the shrunk estimate y/(1+λ), for y with mean t and variance 1. @param {number} t @param {number} l */
export const risk = (t, l) => ({ bias: (t * l / (1 + l)) ** 2, noise: 1 / (1 + l) ** 2, sum: (t * t * l * l + 1) / (1 + l) ** 2 });

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  line: [{ x: [-0.4, 4.4], y: [-1, 6], title: 'x across, y up', every: { x: 1, y: 1 } }],
  lever: [{ x: [-0.6, 12.6], y: [-0.6, 7.4], title: 'x across, y up', every: { x: 2, y: 2 } }],
  groups: [{ x: [0.05, 4], y: [0, 10.6], title: 'three groups, value up', every: { x: 5, y: 2 } }],
  shrink: [{ x: [0, 5], y: [0, 3.7], title: 'penalty λ across, error up', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
const bare = (/** @type {string} */ id) => ({ id, chart: 0, bare: true }), dot = (/** @type {string} */ id) => ({ id, chart: 0 });
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  line: DATA.map((_, i) => dot(`p${i}`)),
  lever: [bare('n-old'), bare('n-new'), ...FIVE.map((_, i) => dot(`p${i}`)), dot('sixth')],
  groups: [0, 1, 2].flatMap((k) => [0, 1, 2, 3].map((i) => dot(`g${k}${i}`))),
  shrink: [bare('n-bias'), bare('n-noise'), bare('n-sum'), dot('now')],
};
/** @typedef {{ key: 'a' | 'b' | 'u' | 'z' | 'm' | 'w' | 't' | 'l', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  line: [{ key: 'a', label: 'height $a$', min: 0, max: 3, step: 0.25, digits: 2 }, { key: 'b', label: 'slope $b$', min: -0.5, max: 1.5, step: 0.25, digits: 2 }],
  lever: [{ key: 'u', label: 'place $x$', min: 0, max: 12, step: 1, digits: 0 }, { key: 'z', label: 'height $y$', min: 0, max: 6, step: 0.5, digits: 1 }],
  groups: [{ key: 'm', label: 'distance of means', min: 0, max: 2, step: 0.25, digits: 2 }, { key: 'w', label: 'spread', min: 0.25, max: 1.5, step: 0.25, digits: 2 }],
  shrink: [{ key: 't', label: 'true $\\beta$', min: 0.5, max: 2, step: 0.25, digits: 2 }, { key: 'l', label: 'penalty $\\lambda$', min: 0, max: 5, step: 0.25, digits: 2 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 1.5, b: 0, u: 6, z: 3.5, m: 0.5, w: 1, t: 1, l: 0 });
// No point of these charts is the reader's to move.
/** @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z */ export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _dx @param {number} _dy */ export const nudged = (_mode, s, _id, _dx, _dy) => s;
/** @param {Mode} _mode @param {any} _sc @param {V} _at @returns {V} */ export const pointAt = (_mode, _sc, _at) => [0, 0];
export const describe = () => '';

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const near = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) < 1e-9;
/** The line through six points, and how far the sixth is from the line through the other five and from the new one. @param {State} s */
export function sixth({ u, z }) { const old = fit(FIVE), now = fit([...FIVE, [u, z]]); return { old, now, far: Math.abs(z - old.at0 - old.slope * u), left: Math.abs(z - now.at0 - now.slope * u) }; }
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'line') { const [q, r] = errors(s.a, s.b); return `The squares of the residuals add up to $${num(q)}$, the residuals to $${num(r)}$.`; }
  if (mode === 'lever') { const { now, left } = sixth(s); return `The slope is $${num(now.slope)}$. The leverage of the pink point is $${num(now.lever)}$, and its residual has the size $${num(left)}$.`; }
  if (mode === 'groups') { const p = parts(s); return `Between: $${num(p.between)}$. Within: $${num(p.within)}$. $F=\\dfrac{${num(p.between)}/2}{${num(p.within)}/9}=${num(p.F)}$.`; }
  const r = risk(s.t, s.l); return `Bias squared $${num(r.bias, 3)}$ plus variance $${num(r.noise, 3)}$ is $${num(r.sum, 3)}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  line: [
    {
      goal: 'Find the line with the smallest sum of squares.',
      check: ({ a, b }) => (a === 1 && b === 0.5) || `the sum is $${num(errors(a, b)[0])}$, and some line does better.`,
      why: 'This is $y=1+\\tfrac12x$ with the sum $1$. Any other line gives more.',
      hint: 'Go down with one slider until the sum stops falling, then use the other one.',
    },
    {
      goal: 'Find a line for which the residuals add up to $0$ but which is not the best one.',
      check: ({ a, b }) => { const r = errors(a, b)[1]; return !near(r, 0) ? `the residuals add up to $${num(r)}$.` : b !== 0.5 || 'this is the best line.'; },
      why: 'The residuals add up to $0$ for every line through the center of the data, here $(2,2)$. So one condition is not enough. There are two unknowns, and we need two.',
      hint: 'Every line through the point $(2,2)$ will do.',
    },
    {
      goal: 'Make the sum of squares smaller than $1$.',
      impossible: true,
      check: ({ a, b }) => `the sum is $${num(errors(a, b)[0])}$.`,
      why: 'The best line leaves $1$. This rest is the square of the distance of the data from the plane of all lines, and no choice of $a$ and $b$ makes it smaller.',
    },
  ],
  lever: [
    {
      goal: 'With the pink point alone, make the line fall.',
      check: (s) => { const { now } = sixth(s); return now.slope < -1e-9 || `the slope is $${num(now.slope)}$.`; },
      why: 'Five points say that $y$ rises, and one point far away overrules them.',
      hint: 'Move the point far to the right and down.',
    },
    {
      goal: 'Put the pink point at least $2$ above or below the old line, so that its residual is less than $0.5$.',
      check: (s) => { const { far, left } = sixth(s); return far < 2 - 1e-9 ? `it is only $${num(far)}$ away from the old line.` : left < 0.5 || `its residual has the size $${num(left)}$.`; },
      why: 'A point with a large leverage pulls the line toward itself. So a bad measurement can hide behind a small residual.',
      hint: 'Which points pull the line most?',
    },
    {
      goal: 'Leave the pink point at $x=3$ and change the slope with it.',
      impossible: true,
      check: (s) => (s.u !== 3 ? 'the point is not at $x=3$.' : 'the slope is still $0.50$.'),
      why: 'The mean of the other places is $3$. A point there lifts the line or lowers it, but does not turn it. Its leverage is the smallest possible, $\\tfrac16$.',
    },
  ],
  groups: [
    {
      goal: 'Keep the spread $1$, and make $F$ larger than $4.26$.',
      check: (s) => (s.w !== 1 ? 'the spread is not $1$.' : parts(s).F > LIMIT || `$F$ is $${num(parts(s).F)}$.`),
      why: 'If all three true means were equal, $F$ would exceed $4.26$ in only $5\\%$ of all experiments of this size.',
      hint: 'Move the means apart.',
    },
    {
      goal: 'Keep the distance of the means at $0.5$, and make $F$ larger than $4.26$.',
      check: (s) => (s.m !== 0.5 ? 'the distance is not $0.5$.' : parts(s).F > LIMIT || `$F$ is $${num(parts(s).F)}$.`),
      why: 'The same small difference becomes visible when the measurements are more exact.',
      hint: 'Change only the spread.',
    },
    {
      goal: 'Make the three means equal and $F$ larger than $1$.',
      impossible: true,
      check: (s) => (s.m !== 0 ? 'the means are different.' : '$F$ is $0.00$.'),
      why: 'Here the part between the groups is $0$. In a real experiment the measured means differ a little by chance, even if the true means are equal, and then $F$ is about $1$ on average. It varies a lot: values between $0$ and $4$ are common.',
    },
  ],
  shrink: [
    {
      goal: 'Keep $\\beta=1$, and find the penalty with the smallest error.',
      check: ({ t, l }) => (t !== 1 ? 'this is not $\\beta=1$.' : l === 1 || `the error is $${num(risk(t, l).sum, 3)}$, and some other penalty does better.`),
      why: 'At $\\lambda=1$ the error is $0.5$, half of what least squares gives. In general the best penalty here is $\\lambda=1/\\beta^2$.',
      hint: 'Look for the lowest point of the yellow curve.',
    },
    {
      goal: 'Make the error $0.2$ or less.',
      check: ({ t, l }) => risk(t, l).sum <= 0.2 + 1e-9 || `the error is $${num(risk(t, l).sum, 3)}$.`,
      why: 'If the truth is small, a guess near $0$ is a good guess.',
      hint: 'Choose a small $\\beta$ and a large penalty.',
    },
    {
      goal: 'Find a $\\beta$ for which $\\lambda=0$ is the best penalty.',
      impossible: true,
      check: ({ l }) => (l !== 0 ? 'this is not $\\lambda=0$.' : 'a small penalty gives a smaller error.'),
      why: 'At $\\lambda=0$ the variance falls with the slope $-2$, while the bias begins with the slope $0$. So a little shrinking always helps. How much is best depends on $\\beta$, which we do not know.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig, { x: X, y: Y } = CHARTS[mode][0];
  const key = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ x, /** @type {number} */ y, more = '') => {
    curve(`k-${id}`, 0, [[x, y], [x + 0.05 * (X[1] - X[0]), y]], `stroke:var(--${hue});stroke-width:2.5${more}`, false);
    mark(id, name, hue, 0, [[x + 0.06 * (X[1] - X[0]), y]], 'right');
  };
  // Every graph here is inside its chart on one interval.
  const along = (/** @type {(x: number) => number} */ f, top = Y[1]) => Array.from({ length: 401 }, (_, i) => { const x = X[0] + ((X[1] - X[0]) * i) / 400; return /** @type {V} */ ([x, f(x)]); }).filter((z) => z[1] >= Y[0] && z[1] <= top);
  const MAIN = 'stroke:var(--yellow);stroke-width:2.6', DASH = ';stroke-dasharray:7 4', RES = 'stroke:var(--pink);stroke-width:2.2';
  const clip = (/** @type {number} */ y) => Math.min(Y[1], Math.max(Y[0], y));
  if (mode === 'line') {
    DATA.forEach(([x, y], i) => curve(`r${i}`, 0, [[x, y], [x, clip(s.a + s.b * x)]], RES));
    curve('line', 0, along((x) => s.a + s.b * x), MAIN);
    DATA.forEach((p, i) => mark(`p${i}`, '', 'blue', 0, [p]));
  } else if (mode === 'lever') {
    const { old, now } = sixth(s), top = 6.4; // the names stand above this height
    curve('old', 0, along((x) => old.at0 + old.slope * x, top), `stroke:var(--blue);stroke-width:2${DASH}`);
    curve('res', 0, [[s.u, s.z], [s.u, now.at0 + now.slope * s.u]], RES);
    curve('line', 0, along((x) => now.at0 + now.slope * x, top), MAIN);
    key('n-old', 'without pink', 'blue', 0.5, 6.95, DASH); key('n-new', 'with pink', 'yellow', 6.6, 6.95);
    FIVE.forEach((p, i) => mark(`p${i}`, '', 'blue', 0, [p])); mark('sixth', '', 'pink', 0, [[s.u, s.z]]);
  } else if (mode === 'groups') {
    curve('mean', 0, [[0.05, 5], [4, 5]], 'stroke:var(--mute);stroke-width:1.4;stroke-dasharray:4 4');
    groups(s).forEach((g, k) => {
      const hue = ['blue', 'green', 'violet'][k];
      curve(`m${k}`, 0, [[k + 0.6, 5 + (k - 1) * s.m], [k + 1.4, 5 + (k - 1) * s.m]], `stroke:var(--${hue});stroke-width:3`);
      g.forEach((y, i) => mark(`g${k}${i}`, '', hue, 0, [[k + 0.76 + 0.16 * i, y]]));
    });
  } else {
    const top = 3;
    curve('bias', 0, along((l) => risk(s.t, l).bias, top), 'stroke:var(--pink);stroke-width:2.2');
    curve('noise', 0, along((l) => risk(s.t, l).noise, top), 'stroke:var(--blue);stroke-width:2.2');
    curve('sum', 0, along((l) => risk(s.t, l).sum, top), MAIN);
    key('n-bias', 'bias\u00b2', 'pink', 0.15, 3.4); key('n-noise', 'variance', 'blue', 1.6, 3.4); key('n-sum', 'sum', 'yellow', 3.55, 3.4);
    mark('now', '', 'yellow', 0, [[s.l, risk(s.t, s.l).sum]]);
  }
  return fig.finish();
}
