// ABOUTME: Cauchy's bound max|f| / R for |f'(0)| on circles of radius R = 2^k (complex-analysis w-liouville) as data:
// ABOUTME: three functions, the goals, the readout, and the picture in pixels with a power-of-two scale on both axes.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (cauchy-bound.mjs) uses the same call. Unit tests:
// scripts/test-figure-layout.mjs.

import { chartScene, range } from './chart-scene.mjs';
import { boxAt } from './layout.mjs';

/** @typedef {'two' | 'lin' | 'sin'} Fn */
/** @typedef {{ fn: Fn, k: number }} State  the function and the exponent of the radius 2^k */

/** max |f| on |z| = r, and |f'(0)|. For 'two' only |f| ≤ 2 is known. @type {Record<Fn, { tex: string, max: (r: number) => number, slope: number }>} */
export const FNS = {
  two: { tex: '$|f|\\le2$ everywhere', max: () => 2, slope: 0 },
  lin: { tex: '$1+\\tfrac z4$', max: (r) => 1 + r / 4, slope: 1 / 4 },
  sin: { tex: '$\\sin z$', max: Math.sinh, slope: 1 },
};
export const K_MAX = 8;
/** @type {State} */
export const START = { fn: 'two', k: 0 };

/** @param {State} s */
export const radius = (s) => 2 ** s.k;
/** The bound max|f| / R. @param {State} s */
export const bound = (s) => FNS[s.fn].max(radius(s)) / radius(s);

const num = (/** @type {number} */ v) => (v < 1e6 ? String(+v.toFixed(3)) : `\\text{about }10^{${Math.round(Math.log10(v))}}`);
/** @param {State} s */
export function readoutTeX(s) {
  const { max, slope } = FNS[s.fn], two = s.fn === 'two';
  return `On $|z|=${radius(s)}$ we have $|f(z)|\\le${num(max(radius(s)))}$, so $|f'(0)|\\le${num(bound(s))}$.\n${two ? 'This holds for every such $f$.' : `The true value is $|f'(0)|=${num(slope)}$.`}`;
}

const need = (/** @type {State} */ s, /** @type {Fn} */ fn) => (s.fn === fn ? null : fn === 'two' ? 'this goal is about a function with $|f|\\le2$.' : 'this goal is about $f(z)=1+\\tfrac z4$.');
const say = (/** @type {State} */ s) => `the bound is $${num(bound(s))}$.`;
/** @type {{ fn: Fn, goal: string, check: (s: State) => true | string, hint?: string, why: string, impossible?: boolean }[]} */
export const GOALS = [
  {
    fn: 'two', goal: 'You only know $|f|\\le2$ everywhere. Show that $|f\'(0)|\\lt0.02$.',
    check: (s) => need(s, 'two') || bound(s) < 0.02 || say(s), hint: 'You may use any circle.',
    why: 'On the circle of radius $R$ the bound is $\\tfrac2R$. As $R$ is as large as you like, $f\'(0)=0$. The same works at every other point, so $f$ is constant.',
  },
  {
    fn: 'lin', goal: 'For $f(z)=1+\\tfrac z4$, bring the bound below $0.3$.',
    check: (s) => need(s, 'lin') || bound(s) < 0.3 || say(s), hint: 'Make $R$ larger.',
    why: 'The bound is $\\tfrac1R+\\tfrac14$. The larger the circle, the closer it comes to the true value $\\tfrac14$.',
  },
  {
    fn: 'lin', impossible: true, goal: 'For $f(z)=1+\\tfrac z4$, bring the bound below $0.2$.',
    check: (s) => need(s, 'lin') || say(s),
    why: 'The bound is never smaller than the true value $|f\'(0)|=\\tfrac14$. If $f\'(0)\\ne0$, then $\\max|f|$ on the circle of radius $R$ is at least $R\\,|f\'(0)|$. So the function cannot be bounded.',
  },
];

/** @type {import('./chart-scene.mjs').FigureMark[]} */
export const MARKS = [{ id: 'slope', chart: 0, bare: true }, { id: 'bound', chart: 0 }];

const TOP = 4, BOTTOM = -7.6, power = (/** @type {number} */ v) => (v < 0 ? `1/${2 ** -v}` : String(2 ** v));

/**
 * The bound against the radius in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(s, w, h, { measure } = {}) {
  const sc = chartScene([{ x: [0, K_MAX], y: [BOTTOM, TOP], title: 'the bound max |f| / R, against the radius R', every: { x: 2, y: 2 }, left: 48 }], w, h, measure);
  // The charts count in exponents of 2; the numbers beside the axes are the powers themselves.
  const { plot, tickLabels } = sc.charts[0];
  for (const t of tickLabels) {
    const [tw, th] = [t.box.w * power(t.value).length / t.text.length, t.box.h];
    t.text = power(t.value);
    if (t.axis === 'y') t.cx = plot.x - 8 - tw / 2;
    t.box = boxAt(t.cx, t.cy, tw, th);
  }
  const { slope } = FNS[s.fn], at = (/** @type {number} */ k) => /** @type {[number, number]} */ ([k, Math.log2(bound({ fn: s.fn, k }))]);
  sc.curve('slope', 0, slope ? [[0, Math.log2(slope)], [K_MAX, Math.log2(slope)]] : [], 'stroke:var(--green);stroke-width:2.5;stroke-dasharray:7 4');
  sc.curve('bound', 0, range(160).map((t) => at(t * K_MAX)), 'stroke:var(--blue);stroke-width:3');
  if (slope) sc.mark('slope', '|f′(0)|', 'green', 0, [2, 4, 6, 1].map((k) => [k, Math.log2(slope)]), true);
  const [k, v] = at(s.k);
  if (v <= TOP) sc.mark('bound', 'bound', 'yellow', 0, [[k, v]]);
  return sc.finish();
}
