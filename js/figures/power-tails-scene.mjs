// ABOUTME: The powers x^-a and their squares on (0, 1] and on [1, ∞) (measure-theory w-lp-powers) as data: which
// ABOUTME: integrals are finite, the goals, the readout, and the picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (power-tails.mjs) uses the same call. Unit tests:
// scripts/test-figure-layout.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {'near' | 'far'} Place */
/** @typedef {{ on: Place, a: number }} State  the interval and the exponent */

/** The exponents and the intervals on offer, with their TeX. @type {[number, string][]} */
export const POWERS = [[0.25, '\\tfrac14'], [0.5, '\\tfrac12'], [0.75, '\\tfrac34'], [1, '1'], [1.5, '\\tfrac32']];
/** @type {[Place, string][]} */
export const PLACES = [['near', '(0,1]'], ['far', '[1,\\infty)']];
/** @type {State} */
export const START = { on: 'near', a: 0.25 };

/** The integral of x^(-ap) over the interval. @param {State} s @param {number} p */
export const integral = ({ on, a }, p) => ((on === 'near' ? a * p < 1 : a * p > 1) ? 1 / Math.abs(1 - a * p) : Infinity);
/** Whether f is in L^p of the interval. @param {State} s @param {number} p */
export const inLp = (s, p) => integral(s, p) < Infinity;

/** n/d in lowest terms for the integrals here, all quotients by an even eighth. @param {number} v */
function tex(v) {
  if (v === Infinity) return '\\infty';
  for (const d of [1, 2, 3]) if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return d === 1 ? String(Math.round(v)) : `\\tfrac{${Math.round(v * d)}}{${d}}`;
  return v.toFixed(3);
}
/** @param {State} s */
export function readoutTeX(s) {
  const line = (/** @type {string} */ name, /** @type {number} */ p) => `${name} has integral $${tex(integral(s, p))}$, so $f$ is ${inLp(s, p) ? '' : 'not '}in $L^${p}$.`;
  return `${line('Blue: $f$', 1)}\n${line('Pink: $f^2$', 2)}`;
}

const say = (/** @type {State} */ s) => `$f$ is ${inLp(s, 1) ? '' : 'not '}in $L^1$, and ${inLp(s, 2) ? '' : 'not '}in $L^2$.`;
/** @type {{ on: Place, goal: string, check: (s: State) => true | string, why: string, impossible?: boolean }[]} */
export const GOALS = [
  {
    on: 'near', goal: 'On $(0,1]$, find $f(x)=x^{-a}$ in $L^1$ but not in $L^2$.',
    check: (s) => (s.on !== 'near' ? 'use the interval $(0,1]$.' : (inLp(s, 1) && !inLp(s, 2)) || say(s)),
    why: '$\\int_0^1x^{-a}\\,dx$ is finite for $a\\lt1$, and $\\int_0^1x^{-2a}\\,dx$ only for $a\\lt\\tfrac12$. Squaring makes a peak worse.',
  },
  {
    on: 'far', goal: 'On $[1,\\infty)$, find $f$ in $L^2$ but not in $L^1$.',
    check: (s) => (s.on !== 'far' ? 'use $[1,\\infty)$.' : (inLp(s, 2) && !inLp(s, 1)) || say(s)),
    why: 'Here $f\\le1$, and squaring makes small values smaller. The tail of $x^{-2a}$ has finite area for $a\\gt\\tfrac12$, the tail of $x^{-a}$ only for $a\\gt1$.',
  },
  {
    on: 'near', impossible: true, goal: 'On $(0,1]$, find $f$ in $L^2$ but not in $L^1$.',
    check: (s) => (s.on !== 'near' ? 'use the interval $(0,1]$.' : say(s)),
    why: 'This holds for every $f$, not only for powers. On a space of total measure $1$, Hölder’s inequality with $g=1$ gives $\\|f\\|_1\\le\\|f\\|_2$. A set of finite measure has no room for a long tail.',
  },
];

/** @type {import('./chart-scene.mjs').FigureMark[]} */
export const MARKS = [{ id: 'f', chart: 0, bare: true }, { id: 'sq', chart: 0, bare: true }];

/**
 * The two graphs in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(s, w, h, { measure } = {}) {
  const near = s.on === 'near', [x0, x1] = near ? [0, 1] : [1, 8];
  const sc = chartScene([{ x: [x0, x1], y: near ? [0, 6] : [0, 1.2], title: near ? 'x from 0 to 1' : 'x from 1 to 8; the graphs go on to the right', every: near ? { x: 0.5, y: 2 } : { x: 1, y: 0.5 } }], w, h, measure);
  const at = (/** @type {number} */ p) => (/** @type {number} */ x) => /** @type {[number, number]} */ ([x, x ** (-s.a * p)]);
  // Closer together near the left end, where a peak at 0 is steep.
  const xs = range(200).map((t) => x0 + (x1 - x0) * Math.max(t * t, near ? 1e-4 : 0));
  sc.curve('sq', 0, xs.map(at(2)), 'stroke:var(--pink);stroke-width:3');
  sc.curve('f', 0, xs.map(at(1)), 'stroke:var(--cyan);stroke-width:3');
  const places = (near ? [0.5, 0.35, 0.65, 0.25, 0.8, 0.15] : [0.35, 0.2, 0.5, 0.7, 0.9]).map((t) => x0 + (x1 - x0) * t);
  sc.mark('f', 'f', 'cyan', 0, places.map(at(1)), true);
  sc.mark('sq', 'f²', 'pink', 0, places.map(at(2)), true);
  return sc.finish();
}
