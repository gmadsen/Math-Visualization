// ABOUTME: The charts of the compressed sensing page as data: four modes (ball, frame, phase, soft), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (sparse-charts.mjs) uses the same call. Unit tests:
// scripts/test-sparse-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'ball' | 'frame' | 'phase' | 'soft'} Mode */
/**
 * @typedef {object} State
 * @property {number} turn  ball: the direction of the line's normal, in degrees
 * @property {number} p  ball: which norm is made small
 * @property {[number, number, number]} ang  frame: the directions of the three unit vectors, in degrees
 * @property {number} k @property {number} m  phase: entries different from 0, and measurements
 * @property {number} b @property {number} lam  soft: the data, and the weight of the l1 norm
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** A unit vector; exact on the axes and diagonals. @param {number} deg @returns {V} */
export function unit(deg) {
  const c = (/** @type {number} */ d) => { const r = ((d % 360) + 360) % 360; return r === 90 || r === 270 ? 0 : Math.cos((r * Math.PI) / 180); };
  return [c(deg), c(deg - 90)];
}
/** Whether the l1 norm is smallest on a whole segment of the line. @param {State} s */
export const tie = (s) => s.p === 1 && s.turn % 90 === 45;
/**
 * The point of the line a·z = 1, with a = unit(turn), at which the p-norm is
 * smallest, and that norm; for p = 1 and a tie, one end of the segment.
 * @param {number} turn @param {number} p @returns {{ z: V, r: number }}
 */
export function nearest(turn, p) {
  const a = unit(turn), abs = /** @type {V} */ ([Math.abs(a[0]), Math.abs(a[1])]);
  if (p === 1) { const i = abs[0] >= abs[1] - 1e-12 ? 0 : 1, z = /** @type {V} */ ([0, 0]); z[i] = 1 / a[i]; return { z, r: 1 / abs[i] }; }
  const q = p / (p - 1), sum = abs[0] ** q + abs[1] ** q;
  return { z: /** @type {V} */ (a.map((x, i) => (Math.sign(x) * abs[i] ** (q - 1)) / sum)), r: sum ** (-1 / q) };
}

/** The angle between two lines, from 0 to 90 degrees. @param {number} u @param {number} v */
const between = (u, v) => { const d = (((u - v) % 180) + 180) % 180; return Math.min(d, 180 - d); };
/** The smallest angle between two of the three lines. @param {number[]} ang */
export const closest = (ang) => Math.min(between(ang[0], ang[1]), between(ang[0], ang[2]), between(ang[1], ang[2]));
/** The coherence: the largest |⟨a, b⟩| for two of the vectors. @param {number[]} ang */
export const coherence = (ang) => (closest(ang) === 60 ? 0.5 : Math.abs(unit(closest(ang))[0]));

export const SIZE = 40, TRIALS = 400;
/**
 * In how many of 400 random trials the vector of least l1 norm was the right
 * one: n = 40 unknowns, k of them different from 0 (rows, 1 to 12), m
 * measurements (columns, 1 to 40), all entries normal. Each trial was solved
 * as a linear program (HiGHS); recovered means equal to within 0.00001.
 */
export const RECOVERED = [
  [10, 40, 116, 185, 238, 303, 349, 375, 390, 394, 398, 399, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 9, 30, 59, 98, 169, 247, 279, 327, 359, 381, 391, 395, 398, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 2, 7, 17, 41, 92, 134, 177, 232, 296, 331, 367, 382, 391, 396, 398, 400, 399, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 2, 8, 28, 42, 77, 132, 173, 204, 282, 310, 347, 369, 381, 390, 398, 400, 400, 399, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 0, 0, 0, 12, 24, 54, 71, 126, 171, 203, 272, 310, 353, 371, 379, 393, 396, 396, 399, 399, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 0, 0, 0, 3, 7, 13, 27, 55, 90, 122, 185, 227, 290, 313, 352, 375, 382, 388, 394, 398, 398, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 9, 20, 31, 53, 94, 153, 194, 241, 285, 323, 351, 371, 382, 389, 395, 397, 398, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 1, 13, 23, 46, 77, 117, 165, 214, 258, 318, 340, 365, 381, 388, 395, 397, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 7, 18, 23, 62, 95, 118, 162, 241, 287, 332, 351, 373, 385, 389, 399, 397, 400, 399, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 3, 7, 23, 53, 93, 121, 187, 209, 269, 319, 356, 370, 380, 394, 396, 400, 399, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 2, 12, 21, 35, 72, 109, 153, 218, 245, 296, 338, 376, 381, 392, 393, 398, 400, 400, 400, 400, 400, 400, 400, 400],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 5, 6, 13, 41, 68, 95, 155, 200, 268, 300, 327, 355, 376, 391, 394, 398, 399, 400, 400, 400, 400, 400, 400],
];
/** @param {number} k @param {number} m */
export const rate = (k, m) => RECOVERED[k - 1][m - 1] / TRIALS;

/** Soft thresholding: the z that makes (z − b)²/2 + λ|z| smallest. @param {number} b @param {number} lam */
export const soft = (b, lam) => { const v = Math.round((Math.abs(b) - lam) * 10) / 10; return v <= 0 ? 0 : Math.sign(b) * v; };
/** @param {number} z @param {number} b @param {number} lam */
export const cost = (z, b, lam) => (z - b) ** 2 / 2 + lam * Math.abs(z);

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  ball: [{ x: [-1.6, 1.6], y: [-1.6, 1.6], square: true, title: 'z₁ across, z₂ up', every: { x: 1, y: 1 } }],
  frame: [{ x: [-1.2, 1.2], y: [-1.2, 1.2], square: true, title: 'three unit vectors in the plane', every: { x: 1, y: 1 } }],
  phase: [{ x: [0, SIZE], y: [0, 1], title: 'm across, share of recovered vectors up', every: { x: 10, y: 0.5 } }],
  soft: [{ x: [-4, 4], y: [-4, 4], square: true, title: 'b across, estimate up', every: { x: 2, y: 2 } }, { x: [-4, 4], y: [0, 12], square: true, title: 'z across, cost up', every: { x: 2, y: 4 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'phase' ? [760, 340] : mode === 'soft' ? [760, 392] : [440, 440]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  ball: [{ id: 'z', chart: 0 }, { id: 'turn', name: 'turn', chart: 0 }],
  frame: [{ id: 'a', name: 'a', chart: 0 }, { id: 'b', name: 'b', chart: 0 }, { id: 'c', name: 'c', chart: 0 }],
  phase: [{ id: 'm', name: 'm', chart: 0 }],
  soft: [{ id: 'z', chart: 1 }, { id: 'b', name: 'b', chart: 0 }],
};
/** @type {Partial<Record<Mode, { key: 'p' | 'k' | 'lam', label: string, min: number, max: number, step: number }>>} */
export const SLIDER = {
  ball: { key: 'p', label: 'norm $p$', min: 1, max: 3, step: 0.25 },
  phase: { key: 'k', label: 'entries $k$', min: 1, max: RECOVERED.length, step: 1 },
  soft: { key: 'lam', label: 'weight $\\lambda$', min: 0, max: 3, step: 0.1 },
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ turn: 30, p: mode === 'ball' ? 2 : 1, ang: [20, 50, 160], k: 3, m: 20, b: 2.5, lam: 1 });
const deg = (/** @type {V} */ [x, y]) => (Math.round((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'ball') return Math.hypot(...z) < 1e-9 ? s : { ...s, turn: deg(z) };
  if (mode === 'frame') return Math.hypot(...z) < 1e-9 ? s : { ...s, ang: /** @type {State['ang']} */ (s.ang.map((v, i) => ('abc'[i] === id ? deg(z) : v))) };
  if (mode === 'phase') return { ...s, m: clamp(Math.round(z[0]), 1, SIZE) };
  return { ...s, b: +clamp(z[0], -4, 4).toFixed(1) + 0 };
}
/** The state after `by` steps with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @returns {State} */
export function nudged(mode, s, id, by) {
  const on = (/** @type {number} */ v) => (((v + by) % 360) + 360) % 360;
  if (mode === 'ball') return { ...s, turn: on(s.turn) };
  if (mode === 'frame') return { ...s, ang: /** @type {State['ang']} */ (s.ang.map((v, i) => ('abc'[i] === id ? on(v) : v))) };
  return moved(mode, s, id, mode === 'phase' ? [s.m + by, 0] : [s.b + by / 10, 0]);
}

const two = (/** @type {number} */ v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace(/\.?0+$/, '');
/** A number that is exactly 0 or 1 is written so, and any other one never looks like it. @param {number} v */
const near = (v) => (v === 0 || v === 1 ? String(v) : v < 0.0005 ? '\\lt 0.001' : v > 0.9995 ? '\\gt 0.999' : v.toFixed(3));
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'ball') {
    const { z, r } = nearest(s.turn, s.p);
    return tie(s) ? `$p=1$. The norm is smallest, $${two(r)}$, on a whole side of the ball.` : `$p=${s.p}$. The norm is smallest at $(${near2(z[0])},\\,${near2(z[1])})$, where it is $${two(r)}$.`;
  }
  if (mode === 'frame') return `The smallest angle between two of the lines is $${closest(s.ang)}^\\circ$. The coherence is $\\mu=${near(coherence(s.ang))}$.`;
  if (mode === 'phase') return `$n=${SIZE}$, $k=${s.k}$, $m=${s.m}$. Recovered: $${RECOVERED[s.k - 1][s.m - 1]}$ of $${TRIALS}$ random vectors.`;
  return `$b=${s.b}$, $\\lambda=${s.lam}$. The estimate is $${soft(s.b, s.lam)}$.`;
}
/** A coordinate: 0 only if it is 0. @param {number} v */
const near2 = (v) => (v === 0 ? '0' : Math.abs(v) < 0.005 ? `${v < 0 ? '-' : ''}0.00\\ldots` : v.toFixed(2));
/** @param {Mode} mode @param {State} s @param {string} id */
export function describe(mode, s, id) {
  const text = mode === 'ball' ? `the normal of the line points to ${s.turn} degrees` : mode === 'frame' ? `vector ${id} points to ${s.ang['abc'.indexOf(id)]} degrees` : mode === 'phase' ? `m = ${s.m}, ${RECOVERED[s.k - 1][s.m - 1]} of ${TRIALS} recovered` : `b = ${s.b}, estimate ${soft(s.b, s.lam)}`;
  return `${text}. Left and right arrow keys move it.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  ball: [
    {
      goal: 'Set $p=1$ and turn the line so that the solution has $z_1=0$.',
      check: (s) => (s.p !== 1 ? '$p$ is not $1$.' : tie(s) ? 'every point of a whole side is a solution.' : nearest(s.turn, 1).z[0] === 0 || 'the solution has $z_1\\ne0$ and $z_2=0$.'),
      why: 'The ball of the $\\ell^1$ norm has corners on the axes. When it grows, a corner meets the line first, for nearly every direction of the line. For all lines less steep than $45^\\circ$ it is a corner with $z_1=0$.',
      hint: 'Move the slider to $1$ and make the line less steep.',
    },
    {
      goal: 'Set $p=2$ and turn the line so that the solution has a zero.',
      check: (s) => (s.p !== 2 ? '$p$ is not $2$.' : s.turn % 90 === 0 || 'both coordinates are different from $0$.'),
      why: 'It works only when the line is parallel to an axis. A direction taken at random is never like this.',
      hint: 'Which lines touch a circle at a point of an axis?',
    },
    {
      goal: 'Set $p=1$ and turn the line so that there is exactly one solution, and both of its coordinates are different from $0$.',
      impossible: true,
      check: (s) => (s.p !== 1 ? '$p$ is not $1$.' : tie(s) ? 'there is more than one solution.' : 'the solution lies on an axis.'),
      why: 'A line that touches the square at a point inside a side contains that whole side. So a single solution is a corner.',
    },
  ],
  frame: [
    {
      goal: 'Make the coherence $1$ with three different vectors.',
      check: (s) => (new Set(s.ang).size < 3 ? 'two of the vectors are equal.' : closest(s.ang) === 0 || `the coherence is $${near(coherence(s.ang))}$.`),
      why: 'Two opposite vectors lie on one line, so a multiple of one is a multiple of the other. The data cannot tell which of the two entries is different from $0$. The sign does not help.',
      hint: 'The coherence uses the absolute value of the inner product.',
    },
    {
      goal: 'Make the coherence as small as $0.5$.',
      check: (s) => coherence(s.ang) <= 0.5 || `the coherence is $${near(coherence(s.ang))}$.`,
      why: 'The three lines are now at angles of $60^\\circ$, as far from one another as three lines in the plane can be.',
      hint: 'Think of the three lines, not of the three arrows.',
    },
    {
      goal: 'Make the coherence smaller than $0.5$.',
      impossible: true,
      check: (s) => `the coherence is $${near(coherence(s.ang))}$.`,
      why: 'Three lines through a point make three angles that add up to $180^\\circ$. So one of them is at most $60^\\circ$, and $\\cos60^\\circ=\\frac12$.',
    },
  ],
  phase: [
    {
      goal: 'Let $k=5$. Find the smallest number $m$ of measurements for which at least $90\\%$ of the vectors are recovered.',
      check: ({ k, m }) => (k !== 5 ? '$k$ is not $5$.' : rate(5, m) < 0.9 ? `only $${(100 * rate(5, m)).toFixed(0)}\\%$ are recovered.` : rate(5, m - 1) >= 0.9 ? 'fewer measurements will do.' : true),
      why: 'It takes $19$ measurements for $40$ unknowns. To know the five places in advance would save most of them: then $5$ would do.',
      hint: 'Move the point along the curve until it has nearly reached the top.',
    },
    {
      goal: 'You can afford $20$ measurements. Find the largest $k$ for which at least half of the vectors are recovered.',
      check: ({ k, m }) => (m !== 20 ? '$m$ is not $20$.' : rate(k, 20) < 0.5 ? `only $${(100 * rate(k, 20)).toFixed(0)}\\%$ are recovered.` : rate(k + 1, 20) >= 0.5 ? 'a larger $k$ will do.' : true),
      why: 'For $k=8$ it works in a little more than half of the trials, for $k=9$ in fewer than a third. The change from nearly always to nearly never is quick.',
    },
    {
      goal: 'Recover at least one vector with fewer measurements than it has entries different from $0$, that is, $m\\lt k$.',
      impossible: true,
      check: ({ k, m }) => (m >= k ? '$m$ is not less than $k$.' : `none of the $${TRIALS}$ vectors is recovered.`),
      why: 'If more than $m$ entries of $x$ are different from $0$, their columns are dependent. Then one can move from $x$ along the solutions without making the $\\ell^1$ norm larger. So $x$ is not the only solution of least norm.',
    },
  ],
  soft: [
    {
      goal: 'Let $|b|\\ge1$, and make the estimate exactly $0$.',
      check: ({ b, lam }) => (Math.abs(b) < 1 ? '$|b|$ is less than $1$.' : soft(b, lam) === 0 || `the estimate is $${soft(b, lam)}$.`),
      why: 'All data with $|b|\\le\\lambda$ give the estimate $0$. The cost has a corner at $z=0$, and a corner can be the lowest place for a whole range of $b$.',
      hint: 'Raise $\\lambda$, or make $|b|$ smaller.',
    },
    {
      goal: 'Make the estimate exactly half of $b$, with $b\\ne0$.',
      check: ({ b, lam }) => (b === 0 ? '$b$ is $0$.' : Math.abs(2 * soft(b, lam) - b) < 1e-9 || `the estimate is $${soft(b, lam)}$, and half of $b$ is $${+(b / 2).toFixed(2)}$.`),
      why: 'It happens for $|b|=2\\lambda$. The estimate subtracts the same amount from every large $|b|$, so in proportion it hurts the small ones most.',
      hint: 'The estimate is $|b|-\\lambda$, with the sign of $b$.',
    },
    {
      goal: 'Let $\\lambda>0$ and $b\\ne0$, and make the estimate equal to $b$.',
      impossible: true,
      check: ({ b, lam }) => (lam === 0 ? '$\\lambda$ is $0$.' : b === 0 ? '$b$ is $0$.' : `the estimate is $${soft(b, lam)}$.`),
      why: 'At $z=b$ the squared term is flat, and $\\lambda|z|$ still falls towards $0$. So a small step towards $0$ always lowers the cost. This is the price of the $\\ell^1$ norm: large entries come out too small, by $\\lambda$.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const CURVE = 'stroke-width:2.5', THIN = 'stroke:var(--mute);stroke-width:1.2';
const circle = Array.from({ length: 121 }, (_, i) => unit(3 * i));
/** The curve ‖z‖_p = r. @param {number} p @param {number} r @returns {V[]} */
const ball = (p, r) => circle.map(([c, s]) => [r * Math.sign(c) * Math.abs(c) ** (2 / p), r * Math.sign(s) * Math.abs(s) ** (2 / p)]);

/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig;
  if (mode === 'ball') {
    const a = unit(s.turn), { z, r } = nearest(s.turn, s.p), far = 4;
    curve('x', 0, [[-1.6, 0], [1.6, 0]], THIN); curve('y', 0, [[0, -1.6], [0, 1.6]], THIN);
    curve('ball', 0, ball(s.p, r), `stroke:var(--violet);${CURVE}`);
    curve('line', 0, [[a[0] - far * a[1], a[1] + far * a[0]], [a[0] + far * a[1], a[1] - far * a[0]]], `stroke:var(--blue);${CURVE}`);
    curve('side', 0, tie(s) ? [[1 / a[0], 0], [0, 1 / a[1]]] : [], 'stroke:var(--green);stroke-width:7');
    curve('normal', 0, [[0, 0], a], `${THIN};stroke-dasharray:4 4`);
    if (!tie(s)) mark('z', 'solution', 'green', 0, [z]);
    mark('turn', 'turn', 'yellow', 0, [a]);
  } else if (mode === 'frame') {
    curve('circle', 0, circle, THIN, false);
    const colors = /** @type {const} */ (['yellow', 'blue', 'green']);
    s.ang.forEach((d, i) => { const u = unit(d); curve(`axis-${'abc'[i]}`, 0, [[-u[0], -u[1]], [0, 0]], `stroke:var(--${colors[i]});stroke-width:1.5;stroke-dasharray:4 5`); curve(`ray-${'abc'[i]}`, 0, [[0, 0], u], `stroke:var(--${colors[i]});stroke-width:3`); });
    s.ang.forEach((d, i) => mark('abc'[i], 'abc'[i], colors[i], 0, [unit(d)]));
  } else if (mode === 'phase') {
    const row = (/** @type {number} */ k) => Array.from({ length: SIZE }, (_, i) => /** @type {V} */ ([i + 1, rate(k, i + 1)]));
    for (const k of [1, 4, 8, 12]) curve(`k${k}`, 0, row(k), 'stroke:color-mix(in srgb, var(--mute) 70%, var(--panel));stroke-width:1.2', false);
    curve('now', 0, row(s.k), `stroke:var(--green);${CURVE}`);
    mark('m', 'm', 'yellow', 0, [[s.m, rate(s.k, s.m)]]);
  } else {
    const est = soft(s.b, s.lam);
    curve('same', 0, [[-4, -4], [4, 4]], `${THIN};stroke-dasharray:3 5`);
    curve('soft', 0, [[-4, -4 + s.lam], [-s.lam, 0], [s.lam, 0], [4, 4 - s.lam]], `stroke:var(--green);${CURVE}`);
    curve('cost', 1, range(160).map((t) => { const z = 8 * t - 4; return [z, cost(z, s.b, s.lam)]; }), `stroke:var(--violet);${CURVE}`);
    mark('b', 'b', 'yellow', 0, [[s.b, est]]);
    mark('z', 'lowest', 'green', 1, [[est, cost(est, s.b, s.lam)]]);
  }
  return fig.finish();
}

/** The point under a pixel, in the first chart. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
