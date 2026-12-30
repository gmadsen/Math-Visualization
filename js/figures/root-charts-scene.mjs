// ABOUTME: The charts of the page on perfectoid spaces as data: two modes (values, different) about the fields one gets from the
// ABOUTME: 2-adic numbers with roots of 2, each with its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (root-charts.mjs) uses the same call. Unit tests:
// scripts/test-root-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'values' | 'different'} Mode */
/**
 * @typedef {object} State
 * @property {number} n  the field is ℚ₂(2^(1/2ⁿ))
 * @property {number} k  values: the element 2^(k/2ⁿ)
 * @property {number} e  different: the root of 2 that is added, an odd number
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

export const TOP = { values: 6, different: 9 };
/** The valuation of 2^(k/2ⁿ), with v(2) = 1. @param {State} s */
export const val = ({ n, k }) => k / 2 ** n;
/** The valuation of the different when the e-th root of 2 is added to ℚ₂(2^(1/2ⁿ)), e odd. @param {number} n @param {number} e */
export const different = (n, e) => (e - 1) / (e * 2 ** n);

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  values: [{ x: [-0.02, 1.02], y: [-0.5, TOP.values + 0.95], title: 'valuation across, step n up', every: { x: 0.25, y: 1 } }],
  different: [{ x: [-0.3, TOP.different + 0.3], y: [-0.04, 1.04], title: 'step n across, valuation of the different up', every: { x: 1, y: 0.2 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  values: [{ id: 'x', name: 'x', chart: 0 }, { id: 'n-t', chart: 0, bare: true }],
  different: [{ id: 'n', name: 'n', chart: 0 }],
};
/** @typedef {{ key: 'n' | 'e', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  values: [{ key: 'n', label: 'step $n$', min: 0, max: TOP.values, step: 1, digits: 0 }],
  different: [{ key: 'e', label: 'degree $e$', min: 3, max: 15, step: 2, digits: 0 }],
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => (mode === 'values' ? { n: 2, k: 1, e: 3 } : { n: 1, k: 0, e: 3 });
const clamp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => Math.min(b, Math.max(a, x));
/** The state after a slider: the point stays where it is, or goes to the nearest one of the new step. @param {Mode} mode @param {State} s @param {'n' | 'e'} key @param {number} v @returns {State} */
export const set = (mode, s, key, v) => (mode === 'values' ? { ...s, n: v, k: Math.round(val(s) * 2 ** v) } : { ...s, [key]: v });
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export function moved(mode, s, _id, z) {
  if (mode === 'different') return { ...s, n: clamp(0, TOP.different, Math.round(z[0])) };
  const n = clamp(0, TOP.values, Math.round(z[1]));
  return { ...s, n, k: clamp(0, 2 ** n, Math.round(z[0] * 2 ** n)) };
}
/** The state after `by` steps with the arrow keys, right and up counted forwards. @param {Mode} mode @param {State} s @param {string} _id @param {number} by @returns {State} */
export const nudged = (mode, s, _id, by) => (mode === 'values' ? { ...s, k: clamp(0, 2 ** s.n, s.k + by) } : { ...s, n: clamp(0, TOP.different, s.n + by) });

const field = (/** @type {number} */ n) => (n ? `\\mathbb Q_2(2^{1/${2 ** n}})` : '\\mathbb Q_2');
const small = (/** @type {number} */ v) => v.toFixed(4);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'values') return `Step $n=${s.n}$, the field $${field(s.n)}$. The point is $x=2^{${s.k}/${2 ** s.n}}$, with the valuation $${val(s)}$. Neighbouring values are $\\tfrac1{${2 ** s.n}}$ apart.`;
  return `Step $n=${s.n}$: we add $\\sqrt[${s.e}]2$ to $${field(s.n)}$. The different has the valuation $\\tfrac{${s.e - 1}}{${s.e}}\\cdot\\tfrac1{${2 ** s.n}}\\approx${small(different(s.n, s.e))}$.`;
}
/** @param {Mode} mode @param {State} s */
export const describe = (mode, s) => `${mode === 'values' ? `valuation ${s.k} over ${2 ** s.n}` : `step ${s.n}, valuation of the different ${small(different(s.n, s.e))}`}. Left and right arrow keys move it.`;

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  values: [
    {
      goal: 'Find an element with the valuation $\\tfrac38$.',
      check: (s) => val(s) === 0.375 || `the valuation is $${val(s)}$.`,
      why: 'One needs at least the step $n=3$: it is $2^{3/8}$, the third power of $2^{1/8}$.',
      hint: 'How far apart are the values at the step $n$?',
    },
    {
      goal: 'Find an element whose valuation differs from $\\tfrac13$ by less than $0.01$.',
      check: (s) => Math.abs(val(s) - 1 / 3) < 0.01 || `it differs by $${Math.abs(val(s) - 1 / 3).toFixed(4)}$.`,
      why: 'At the step $n$ every number is at most $\\tfrac1{2^{n+1}}$ away from a value. So in the end the values come as close as we like to every number: they are dense.',
      hint: 'Take a larger step $n$ first.',
    },
    {
      goal: 'Find an element with the valuation exactly $\\tfrac13$.',
      impossible: true,
      check: (s) => `the valuation is $${val(s)}$.`,
      why: 'All values are fractions with a power of $2$ below. So $\\sqrt[3]2$ is not in any of these fields, and one can still add it.',
    },
  ],
  different: [
    {
      goal: 'Add $\\sqrt[3]2$. Find the first step at which the different has a valuation of less than $0.025$.',
      check: ({ n, e }) => (e !== 3 ? 'this is not the third root.' : different(n, e) >= 0.025 ? `it is $${small(different(n, e))}$.` : different(n - 1, e) >= 0.025 || 'an earlier step is enough.'),
      why: 'At the step $5$ it is $\\tfrac23\\cdot\\tfrac1{32}\\approx0.021$. Each step halves the number.',
      hint: 'Move the point to the right.',
    },
    {
      goal: 'Choose a degree $e$ of at least $9$. Find the first step for which $\\tfrac1{2^n}$ is less than $0.01$, and so the different is small for every $e$.',
      check: ({ n, e }) => (e < 9 ? 'the degree is less than $9$.' : n === 7 || (n < 7 ? `$\\tfrac1{${2 ** n}}$ is not less than $0.01$.` : 'an earlier step is enough.')),
      why: 'The factor $\\tfrac{e-1}e$ is always less than $1$. So at the step $7$ the valuation is less than $\\tfrac1{128}$, whatever root we add.',
      hint: 'Use the slider for the degree first.',
    },
    {
      goal: 'Find a step at which the different has the valuation $0$.',
      impossible: true,
      check: ({ n, e }) => `it is $${n > 7 ? different(n, e).toFixed(5) : small(different(n, e))}$.`,
      why: 'At every finite step the extension is ramified. Only its size goes to $0$. That is why one speaks of <em>almost</em> unramified extensions.',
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
  const GUIDE = 'stroke:var(--mute);stroke-width:1;stroke-dasharray:2 4', points = (/** @type {V[]} */ zs, /** @type {string} */ id, /** @type {string} */ css) => zs.forEach((z, i) => curve(`${id}${i}`, 0, [z, z], css, false));
  if (mode === 'values') {
    curve('third', 0, [[1 / 3, -0.5], [1 / 3, TOP.values + 0.9]], 'stroke:var(--pink);stroke-width:1.4;stroke-dasharray:5 4', false);
    for (let n = 0; n <= TOP.values; n++) {
      const on = n === s.n, r = 0.2;
      for (let k = 0; k <= 2 ** n; k++) curve(`t${n}-${k}`, 0, [[k / 2 ** n, n - r], [k / 2 ** n, n + r]], `stroke:var(--${on ? 'blue' : 'mute'});stroke-width:${on ? 2 : 1}`);
    }
    mark('n-t', '1/3', 'pink', 0, [[1 / 3, TOP.values + 0.62]], 'right');
    mark('x', 'x', 'yellow', 0, [[val(s), s.n]]);
  } else {
    const all = Array.from({ length: TOP.different + 1 }, (_, n) => n);
    curve('bound', 0, Array.from({ length: 181 }, (_, i) => /** @type {V} */ ([i / 20, 2 ** (-i / 20)])), 'stroke:var(--mute);stroke-width:1.4;stroke-dasharray:5 4');
    curve('at', 0, [[s.n, 0], [s.n, different(s.n, s.e)]], GUIDE, false);
    points(all.map((n) => [n, different(n, s.e)]), 'd', 'stroke:var(--blue);stroke-width:9;stroke-linecap:round');
    mark('n', 'n', 'yellow', 0, [[s.n, different(s.n, s.e)]]);
  }
  return fig.finish();
}

/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
