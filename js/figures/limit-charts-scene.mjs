// ABOUTME: The charts of the page on asymptotic methods as data: four modes (series, hills, phase, layer), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (limit-charts.mjs) uses the same call. Unit tests:
// scripts/test-limit-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'series' | 'hills' | 'phase' | 'layer'} Mode */
/**
 * @typedef {object} State
 * @property {number} x  series, hills, phase: the large number
 * @property {number} n  series: the number of terms
 * @property {number} a  hills: the tilt
 * @property {number} c  phase: the place where the phase is stationary
 * @property {number} e  layer: the small number
 * @property {number} b  layer: the direction of the drift, 1 or −1
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** Simpson's rule. @param {(t: number) => number} f @param {number} a @param {number} b @param {number} n even */
export function simpson(f, a, b, n) { const h = (b - a) / n; let sum = f(a) + f(b); for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h); return (sum * h) / 3; }

export const TERMS = 20;
/** The integral of e^(−t)/(1 + t/x) over t from 0 to infinity. @param {number} x */
export const exact = (x) => simpson((t) => Math.exp(-t) / (1 + t / x), 0, 45, 3000);
/** The errors of the first 1, 2, …, TERMS terms of 1 − 1/x + 2!/x² − 3!/x³ + … @param {number} x */
export function errors(x) { const v = exact(x), out = []; let sum = 0, term = 1; for (let n = 1; n <= TERMS; n++) { sum += term; term *= -n / x; out.push(Math.abs(sum - v)); } return out; }
/** The number of terms with the smallest error. @param {number} x */
export function best(x) { const e = errors(x); return e.indexOf(Math.min(...e)) + 1; }

/** The height function with two valleys. @param {number} a @param {number} t */
export const valley = (a, t) => (t * t - 1) ** 2 + a * t;
/** Its three stationary points, from left to right: a valley, the pass between, a valley. @param {number} a */
export const flat = (a) => [-1, 0, 1].map((t) => { for (let i = 0; i < 30; i++) t -= (4 * t ** 3 - 4 * t + a) / (12 * t * t - 4); return t; });
/** The share of the right hill of e^(−x h) in the whole area, and the lowest value of h. @param {State} s */
export function hills({ x, a }) {
  const [l, m, r] = flat(a), low = Math.min(valley(a, l), valley(a, r)), f = (/** @type {number} */ t) => Math.exp(-x * (valley(a, t) - low));
  const left = simpson(f, -3, m, 600), right = simpson(f, m, 3, 600); return { share: right / (left + right), area: left + right, low, top: valley(a, l) <= valley(a, r) ? l : r };
}
/** Laplace's formula for the same area with the highest hill only (with both, if they are equal). @param {State} s */
export const laplace = (s) => (s.a === 0 ? 2 : 1) * Math.sqrt((2 * Math.PI) / (s.x * (12 * hills(s).top ** 2 - 4)));

const HALF = 2;
/** The integrals of e^(i x (t−c)²) from −2 to T, for T up to 2: a path in the plane. @param {State} s @returns {V[]} */
export function path({ x, c }) { const N = 1200, h = (2 * HALF) / N;
  /** @type {V[]} */ const out = [[0, 0]]; let re = 0, im = 0; for (let i = 0; i < N; i++) { const p = x * (-HALF + (i + 0.5) * h - c) ** 2; re += Math.cos(p) * h; im += Math.sin(p) * h; out.push([re, im]); } return out; }
/** The size of the whole integral. @param {State} s */
export const total = (s) => { const p = path(s); return Math.hypot(...p[p.length - 1]); };
/** What the method of stationary phase predicts for a stationary point inside. @param {number} x */
export const predicted = (x) => Math.sqrt(Math.PI / x);

/** The solution of e y″ + b y′ + y = 0 with y(0) = y(1) = 1. @param {State} s @param {number} t */
export function solution({ e, b }, t) {
  const u = b > 0 ? t : 1 - t, d = Math.sqrt(1 - 4 * e), slow = (-1 + d) / (2 * e), fast = (-1 - d) / (2 * e), den = Math.exp(slow) - Math.exp(fast);
  return ((1 - Math.exp(fast)) * Math.exp(slow * u) + (Math.exp(slow) - 1) * Math.exp(fast * u)) / den;
}
/** The outer solution. @param {State} s @param {number} t */
export const outer = ({ b }, t) => Math.exp(b > 0 ? 1 - t : t);
/** Outer solution and layer together. @param {State} s @param {number} t */
export const joined = (s, t) => outer(s, t) + (1 - Math.E) * Math.exp(-(s.b > 0 ? t : 1 - t) / s.e);
/** The largest difference between the two. @param {State} s */
export function gap(s) { let m = 0; for (let i = 0; i <= 400; i++) m = Math.max(m, Math.abs(solution(s, i / 400) - joined(s, i / 400))); return m; }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  series: [{ x: [0, TERMS + 0.5], y: [-5.6, 2.2], title: 'terms across, error up', every: { x: 5, y: 1 } }],
  hills: [{ x: [-2, 2], y: [0, 1.15], title: 'the function, scaled to height 1', every: { x: 1, y: 0.5 } }],
  phase: [{ x: [-2, 2], y: [-1.15, 1.15], title: 'cos x(t − c)²', every: { x: 1, y: 1 } }, { x: [-0.6, 1.5], y: [-0.45, 1.25], title: 'the way of the sum', every: { x: 1, y: 1 } }],
  layer: [{ x: [0, 1], y: [0, 3], title: 'three curves over the interval', every: { x: 0.2, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [640, 300];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { series: [], hills: [], phase: [], layer: [] };
/** @typedef {{ key: 'x' | 'n' | 'a' | 'c' | 'e' | 'b', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  series: [{ key: 'x', label: '$x$', min: 2, max: 12, step: 1, digits: 0 }, { key: 'n', label: 'terms', min: 1, max: TERMS, step: 1, digits: 0 }],
  hills: [{ key: 'x', label: '$x$', min: 1, max: 40, step: 1, digits: 0 }, { key: 'a', label: 'tilt $a$', min: -0.3, max: 0.3, step: 0.05, digits: 2 }],
  phase: [{ key: 'x', label: '$x$', min: 2, max: 12, step: 1, digits: 0 }, { key: 'c', label: '$c$', min: -3, max: 3, step: 0.5, digits: 1 }],
  layer: [{ key: 'e', label: '$\\varepsilon$', min: 0.01, max: 0.2, step: 0.01, digits: 2 }, { key: 'b', label: '$b$', min: -1, max: 1, step: 2, digits: 0 }],
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ x: mode === 'hills' ? 10 : 4, n: 6, a: 0.1, c: 0.5, e: 0.15, b: 1 });
const EPS = 1e-9;
/** @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: Math.abs(v) < EPS ? 0 : Math.round(v * 100) / 100 });
/** No point of these charts can be dragged. @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z @returns {State} */
export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _by @param {number} _up @returns {State} */
export const nudged = (_mode, s, _id, _by, _up) => s;
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

/** What a screen reader says about moving points: there are none. @param {Mode} _mode @param {State} _s */
export const describe = (_mode, _s) => '';
/** A number with three digits that matter, in TeX. @param {number} v */
export function sig(v) { if (v >= 0.01 && v < 1000) return String(Number(v.toPrecision(3))); const k = Math.floor(Math.log10(v)); return `${(v / 10 ** k).toFixed(1)}\\cdot10^{${k}}`; }
/** Hundredths. @param {number} v */
const per = (v) => (v > 0.99 ? 'more than $99\\%$' : v < 0.01 ? 'less than $1\\%$' : `$${Math.round(100 * v)}\\%$`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'series') return `With $${s.n}$ ${s.n === 1 ? 'term' : 'terms'} the error is $${sig(errors(s.x)[s.n - 1])}$. The best choice for $x=${s.x}$ is $${best(s.x)}$ terms, with the error $${sig(Math.min(...errors(s.x)))}$.`;
  if (mode === 'hills') { const h = hills(s); return `The left hill holds ${per(1 - h.share)} of the area, the right one ${per(h.share)}. The formula gives $${(laplace(s) / h.area).toFixed(3)}$ times the true area.`; }
  if (mode === 'phase') return `The size of the integral is $${total(s).toFixed(3)}$. For comparison, $\\sqrt{\\pi/x}=${predicted(s.x).toFixed(3)}$.`;
  return `The layer is at the ${s.b > 0 ? 'left' : 'right'} end. The joined approximation differs from the solution by at most $${gap(s).toFixed(3)}$ on the interval.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  series: [
    {
      goal: 'Make the error smaller than one thousandth.',
      check: (s) => errors(s.x)[s.n - 1] < 1e-3 || `the error is $${sig(errors(s.x)[s.n - 1])}$.`,
      why: 'For $x\\ge9$ some number of terms does it. The larger $x$ is, the more the series can give.',
      hint: 'Make $x$ larger first.',
    },
    {
      goal: 'Take $x\\ge6$ and spoil the result: with your number of terms the error is larger than $1$.',
      check: (s) => (s.x < 6 ? '$x$ is too small.' : errors(s.x)[s.n - 1] > 1 || `the error is only $${sig(errors(s.x)[s.n - 1])}$.`),
      why: 'After some place each further term makes things worse. The factorial $n!$ beats each power $x^n$ in the end.',
      hint: 'More terms are not better.',
    },
    {
      goal: 'Take $x=4$ and make the error smaller than one hundredth.',
      impossible: true,
      check: (s) => (s.x !== 4 ? '$x$ is not $4$.' : `the error is $${sig(errors(4)[s.n - 1])}$.`),
      why: 'For $x=4$ no number of terms does better than about $0.04$. The series itself sets a limit, of the size $e^{-x}$ times a small factor that grows slowly.',
    },
  ],
  hills: [
    {
      goal: 'Let the right hill hold more than $99\\%$ of the area.',
      check: (s) => hills(s).share > 0.99 || `it holds ${per(hills(s).share)}.`,
      why: 'Even a small tilt decides, if $x$ is large. The ratio of the two hills is about $e^{2|a|x}$.',
      hint: 'For which sign of $a$ is the right valley of $h$ deeper?',
    },
    {
      goal: 'Take a tilt that is not $0$, but let each hill hold at least $40\\%$.',
      check: (s) => (s.a === 0 ? 'there is no tilt.' : Math.min(hills(s).share, 1 - hills(s).share) >= 0.4 || `the smaller one holds ${per(Math.min(hills(s).share, 1 - hills(s).share))}.`),
      why: 'If $x$ is not large, the difference of the heights hardly counts. The formula is a statement about large $x$ only.',
      hint: 'Make $x$ small.',
    },
    {
      goal: 'Let the lower hill hold more than half of the area.',
      impossible: true,
      check: (s) => (s.a === 0 ? 'both hills are equally high.' : `the lower hill holds ${per(Math.min(hills(s).share, 1 - hills(s).share))}.`),
      why: 'Here the lower hill is only a little wider, and this cannot make up for the height when $x\\ge1$.',
    },
  ],
  phase: [
    {
      goal: 'Make the size of the integral smaller than $0.2$.',
      check: (s) => total(s) < 0.2 || `the size is $${total(s).toFixed(3)}$.`,
      why: 'If $c$ is outside, the function swings everywhere, and nearly everything cancels. What remains comes from the two ends and is about as large as $\\tfrac1x$.',
      hint: 'Move $c$ out of the interval.',
    },
    {
      goal: 'Take $x\\ge6$ and come within $0.05$ of $\\sqrt{\\pi/x}$.',
      check: (s) => (s.x < 6 ? '$x$ is too small.' : Math.abs(total(s) - predicted(s.x)) <= 0.05 || `the difference is $${Math.abs(total(s) - predicted(s.x)).toFixed(3)}$.`),
      why: 'Only the piece near $c$, where the swinging pauses, brings the sum forward. The two spirals before and after it hardly do.',
      hint: 'Put $c$ near the middle, and try a larger $x$.',
    },
    {
      goal: 'Take $c$ between $-1$ and $1$ and make the size smaller than $0.3$.',
      impossible: true,
      check: (s) => (Math.abs(s.c) > 1 ? '$c$ is outside of this range.' : `the size is $${total(s).toFixed(3)}$.`),
      why: 'The piece near $c$ gives about $\\sqrt{\\pi/x}$, and this is more than $0.5$ for $x\\le12$. The ends cannot cancel so much.',
    },
  ],
  layer: [
    {
      goal: 'Put the layer at the right end.',
      check: (s) => s.b < 0 || 'it is at the left end.',
      why: 'The sign of $b$ decides. The fast solution must fade when one goes from the layer into the interval.',
      hint: 'Change the sign of $b$.',
    },
    {
      goal: 'Let the joined approximation be nowhere more than $0.05$ away from the solution.',
      check: (s) => gap(s) <= 0.05 || `the largest difference is $${gap(s).toFixed(3)}$.`,
      why: 'The error is about as large as $\\varepsilon$ times a constant. For a thin layer the two pieces fit well.',
      hint: 'Make the layer thinner.',
    },
    {
      goal: 'Let the blue curve have the value $1$ at both ends.',
      impossible: true,
      check: (s) => `at the ${s.b > 0 ? 'left' : 'right'} end it has the value $e\\approx2.72$.`,
      why: 'The blue curve solves an equation of first order. Such a solution has one free constant, so it can satisfy only one of the two conditions.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, strokes, px } = fig;
  /** Round spots. @param {string} id @param {number} chart @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, chart, at, color, size) => strokes.push({ id, chart, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(chart, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** A function as a curve. @param {(t: number) => number} f @param {number} a @param {number} b @param {number} n @returns {V[]} */
  const graph = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [t, f(t)]; });
  const DASH = ';stroke-dasharray:6 5';
  if (mode === 'series') {
    const at = errors(s.x).map((v, i) => /** @type {V} */ ([i + 1, Math.log10(v)])), top = CHARTS.series[0].y[1], shown = at.filter((z) => z[1] <= top), k = best(s.x);
    const last = at[shown.length], from = at[shown.length - 1]; // the curve leaves through the upper edge
    curve('errors', 0, last ? [...shown, [from[0] + (top - from[1]) / (last[1] - from[1]), top]] : shown, 'stroke:var(--blue);stroke-width:2', false); dots('dots', 0, shown, 'blue', 8); dots('best', 0, [at[k - 1]], 'green', 13);
    if (at[s.n - 1][1] <= top) dots('chosen', 0, [at[s.n - 1]], 'yellow', 9); else { const [x, y] = px(0, [s.n, top]); strokes.push({ id: 'above', chart: 0, css: 'stroke:var(--yellow);stroke-width:3;fill:none', d: `M${x.toFixed(1)},${(y + 24).toFixed(1)}L${x.toFixed(1)},${(y + 4).toFixed(1)}M${(x - 6).toFixed(1)},${(y + 11).toFixed(1)}L${x.toFixed(1)},${(y + 4).toFixed(1)}L${(x + 6).toFixed(1)},${(y + 11).toFixed(1)}` }); }
  } else if (mode === 'hills') {
    const { low, top } = hills(s), w = 12 * top * top - 4;
    curve('hills', 0, graph((t) => Math.exp(-s.x * (valley(s.a, t) - low)), -2, 2, 240), 'stroke:var(--blue);stroke-width:2.6', false);
    for (const [id, t0] of s.a === 0 ? /** @type {[string, number][]} */ ([['bell', -1], ['bell-2', 1]]) : /** @type {[string, number][]} */ ([['bell', top]])) curve(id, 0, graph((t) => Math.exp((-s.x * w * (t - t0) ** 2) / 2), -2, 2, 240), `stroke:var(--yellow);stroke-width:2${DASH}`, false);
  } else if (mode === 'phase') {
    const p = path(s), part = (/** @type {number} */ t) => Math.round(((Math.max(-HALF, Math.min(HALF, t)) + HALF) / (2 * HALF)) * 1200), r = 1.2 / Math.sqrt(s.x), i = part(s.c - r), j = part(s.c + r);
    const wave = graph((t) => Math.cos(s.x * (t - s.c) ** 2), -HALF, HALF, 1200);
    curve('wave', 0, wave, 'stroke:var(--blue);stroke-width:1.5', false); curve('way', 1, p, 'stroke:var(--blue);stroke-width:1.8', false);
    if (j > i) { curve('calm', 0, wave.slice(i, j + 1), 'stroke:var(--yellow);stroke-width:3', false); curve('forward', 1, p.slice(i, j + 1), 'stroke:var(--yellow);stroke-width:3', false); }
    curve('sum', 1, [p[0], p[1200]], `stroke:var(--pink);stroke-width:2${DASH}`, false); dots('ends', 1, [p[0], p[1200]], 'pink', 9);
  } else {
    curve('outer', 0, graph((t) => outer(s, t), 0, 1, 120), 'stroke:var(--blue);stroke-width:2.2', false);
    curve('joined', 0, graph((t) => joined(s, t), 0, 1, 400), `stroke:var(--pink);stroke-width:2.4${DASH}`, false); curve('solution', 0, graph((t) => solution(s, t), 0, 1, 400), 'stroke:var(--yellow);stroke-width:2.2', false);
  }
  return fig.finish();
}
