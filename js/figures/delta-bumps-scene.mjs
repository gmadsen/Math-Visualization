// ABOUTME: The boxes f_n = n on [0, 1/n] tested against three test functions (functional-analysis w-delta) as data:
// ABOUTME: the pairings, the goals, the readout, and the two charts in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (delta-bumps.mjs) uses the same call. Unit tests:
// scripts/test-figure-layout.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {'mid' | 'side' | 'flat'} Phi */
/** @typedef {{ phi: Phi, k: number }} State  the test function and the exponent of n = 2^k */

/** The standard bump: smooth, 1 at 0, and 0 for |u| ≥ 1. @param {number} u */
const bump = (u) => (Math.abs(u) < 1 ? Math.exp(1 - 1 / (1 - u * u)) : 0);
/** Smooth, 1 for t ≤ 0 and 0 for t ≥ 1. @param {number} t */
const down = (t) => { const e = (/** @type {number} */ s) => (s > 0 ? Math.exp(-1 / s) : 0); return e(1 - t) / (e(1 - t) + e(t)); };
/** @type {Record<Phi, { tex: string, f: (x: number) => number }>} */
export const PHIS = {
  mid: { tex: '$\\varphi_1$, a bump at $0$', f: (x) => bump(x) },
  side: { tex: '$\\varphi_2$, a bump beside $0$', f: (x) => bump((x - 0.5) / 0.75) },
  flat: { tex: '$\\varphi_3$, constant near $0$', f: (x) => down((Math.abs(x) - 0.55) / 0.6) },
};
export const K_MAX = 5;
/** @type {State} */
export const START = { phi: 'mid', k: 0 };

/** @param {State} s */
export const count = (s) => 2 ** s.k;
/** The pairing ∫ f_n φ, that is the mean of φ over [0, 1/n], by Simpson's rule. @param {State} s */
export function pairing(s) {
  const { f } = PHIS[s.phi], h = 1 / count(s), m = 200;
  let sum = f(0) + f(h);
  for (let i = 1; i < m; i++) sum += (i % 2 ? 4 : 2) * f((i * h) / m);
  return sum / (3 * m);
}
/** How far the pairing is from φ(0). @param {State} s */
export const gap = (s) => Math.abs(pairing(s) - PHIS[s.phi].f(0));

const NAME = { mid: '\\varphi_1', side: '\\varphi_2', flat: '\\varphi_3' };
/** @param {State} s */
export function readoutTeX(s) {
  const p = NAME[s.phi];
  return `$\\int f_{${count(s)}}\\,${p}\\,dx=${pairing(s).toFixed(3)}$, the mean of $${p}$ over the pink interval $[0,${count(s) === 1 ? 1 : `\\tfrac1{${count(s)}}`}]$.\n$${p}(0)=${PHIS[s.phi].f(0).toFixed(3)}$, so the difference is $${gap(s).toFixed(3)}$.`;
}

const EPS = 5e-4;
/** @type {{ phi: Phi, goal: string, check: (s: State) => true | string, hint?: string, why: string, impossible?: boolean }[]} */
export const GOALS = [
  {
    phi: 'side', goal: 'For $\\varphi_2$, bring the integral within $0.05$ of $\\varphi_2(0)$.',
    check: (s) => (s.phi !== 'side' ? 'this goal is about $\\varphi_2$.' : gap(s) < 0.05 || `the difference is $${gap(s).toFixed(3)}$.`), hint: 'Make the box narrow.',
    why: 'The integral is the mean of $\\varphi$ over $[0,\\tfrac1n]$. As $\\varphi$ is continuous, this mean tends to $\\varphi(0)$. So $f_n\\to\\delta_0$ in the sense of distributions.',
  },
  {
    phi: 'mid', goal: 'Choose a test function and an $n$ so that the integral is exactly $\\varphi(0)$.',
    check: (s) => (gap(s) < 1e-9 || `the difference is $${gap(s).toFixed(gap(s) < EPS ? 6 : 3)}$, not $0$.`), hint: 'Where is the mean equal to the value at the end point?',
    why: 'On $[0,\\tfrac12]$ the function $\\varphi_3$ is constant. So for $n\\ge2$ the test function $\\varphi_3$ cannot tell the box from $\\delta_0$.',
  },
  {
    phi: 'mid', impossible: true, goal: 'Choose an $n$ so that the integral is exactly $\\varphi(0)$ for all three test functions.',
    check: (s) => `for $\\varphi_1$ and this $n$ the difference is $${gap({ phi: 'mid', k: s.k }).toFixed(gap({ phi: 'mid', k: s.k }) < EPS ? 6 : 3)}$, not $0$.`,
    why: 'More is true: no locally integrable function $f$ has $\\int f\\varphi=\\varphi(0)$ for all test functions. Take bumps with $\\varphi(0)=1$ that get narrower and narrower. Then $\\int f\\varphi\\to0$, but $\\varphi(0)$ stays $1$. So $\\delta_0$ is not a function.',
  },
];

/** @type {import('./chart-scene.mjs').FigureMark[]} */
export const MARKS = [{ id: 'zero', chart: 1 }];

/**
 * The box and the test function in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(s, w, h, { measure } = {}) {
  const n = count(s), { f } = PHIS[s.phi], X = /** @type {[number, number]} */ ([-1.2, 1.4]);
  const sc = chartScene([{ x: X, y: [0, 34], title: `the box, height ${n}`, every: { x: 1, y: 10 } }, { x: X, y: [0, 1.2], title: 'the test function φ', every: { x: 1, y: 0.5 } }], w, h, measure);
  sc.curve('box', 0, [[X[0], 0], [0, 0], [0, n], [1 / n, n], [1 / n, 0], [X[1], 0]], 'stroke:var(--pink);stroke-width:3', false);
  sc.curve('mean', 1, [[0, 0], [0, pairing(s)], [1 / n, pairing(s)], [1 / n, 0]], 'stroke:var(--pink);stroke-width:2.5;fill:color-mix(in srgb, var(--pink) 25%, transparent)', false);
  sc.curve('phi', 1, range(240).map((t) => { const x = X[0] + t * (X[1] - X[0]); return [x, f(x)]; }), 'stroke:var(--blue);stroke-width:3');
  sc.mark('zero', 'φ(0)', 'yellow', 1, [[0, f(0)]]);
  return sc.finish();
}
