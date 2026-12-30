// ABOUTME: The charts of the Teichmüller theory page as data: three modes (torus, stretch, twist), each with its mathematics,
// ABOUTME: its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (teich-charts.mjs) uses the same call. Unit tests:
// scripts/test-teich-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'torus' | 'stretch' | 'twist'} Mode */
/**
 * @typedef {object} State
 * @property {V} tau  torus, stretch: the point of the upper half-plane
 * @property {number} l  twist: the length of the curve γ
 * @property {number} t  twist: how far the two sides of γ are shifted
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The point of the standard region with the same torus: |Re| ≤ 1/2, |τ| ≥ 1. @param {V} tau @returns {V} */
export function reduce([x, y]) {
  for (let i = 0; i < 200; i++) {
    x -= Math.round(x);
    const r = x * x + y * y;
    if (r >= 1 - 1e-9) break;
    x = -x / r; y /= r;
  }
  return [x + 0, y];
}
/** The shortest vector of the lattice of 1 and τ, by Gauss's algorithm. @param {V} tau @returns {V} */
export function shortest(tau) {
  /** @type {V} */ let u = [1, 0];
  /** @type {V} */ let v = tau;
  for (let i = 0; i < 200; i++) {
    if (Math.hypot(...v) < Math.hypot(...u) - 1e-12) [u, v] = [v, u];
    const k = Math.round((u[0] * v[0] + u[1] * v[1]) / (u[0] ** 2 + u[1] ** 2));
    if (!k) break;
    v = [v[0] - k * u[0], v[1] - k * u[1]];
  }
  return u;
}
/** The length of the shortest closed curve on the torus of τ, scaled to area 1. @param {V} tau */
export const girth = (tau) => Math.hypot(...shortest(tau)) / Math.sqrt(tau[1]);
/** The dilatation of the linear map that keeps 1 and takes i to τ: long axis over short axis of the image of a circle. @param {V} tau */
export function dilatation([x, y]) {
  const small = Math.hypot(x, y - 1), large = Math.hypot(x, y + 1);
  return (large + small) / (large - small);
}
/** On the torus with one cusp: the length of the curve that crosses γ once, for γ of length l and shift t. @param {number} l @param {number} t */
export const crossing = (l, t) => 2 * Math.acosh(Math.cosh(t / 2) / Math.tanh(l / 2));

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** The lattice chart reaches this far each way: the vector τ/√(Im τ) of every τ the reader can take is shorter. */
export const LATTICE = 3.5;
/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  torus: [{ x: [-1.5, 1.5], y: [0, 3], square: true, title: 'the point τ', every: { x: 0.5, y: 0.5 } }, { x: [-LATTICE, LATTICE], y: [-LATTICE, LATTICE], square: true, title: 'area 1; green: the shortest vector', every: { x: 1, y: 1 } }],
  stretch: [{ x: [-1.5, 1.5], y: [0, 3], square: true, title: 'the point τ', every: { x: 0.5, y: 0.5 } }, { x: [-3.4, 3.4], y: [-3.4, 3.4], square: true, title: 'a circle and its image', every: { x: 1, y: 1 } }],
  twist: [{ x: [-4, 4], y: [0, 8], title: 'shift t across, length up', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => [640, mode === 'twist' ? 360 : 320];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  torus: [{ id: 'tau', name: 'τ', chart: 0 }, { id: 'n-r', chart: 0, bare: true }],
  stretch: [{ id: 'tau', name: 'τ', chart: 0 }, { id: 'n-i', chart: 0, bare: true }],
  twist: [{ id: 't', name: 't', chart: 0 }, { id: 'n-g', chart: 0, bare: true }, { id: 'n-d', chart: 0, bare: true }, { id: 'n-e', chart: 0, bare: true }],
};
/** @typedef {{ key: 'l', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = { torus: [], stretch: [], twist: [{ key: 'l', label: 'length of $\\gamma$', min: 0.4, max: 3, step: 0.05, digits: 2 }] };
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ tau: mode === 'torus' ? [0.3, 1.2] : [0.5, 1.5], l: 1, t: 1.5 });

const clamp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => Math.min(b, Math.max(a, x));
const STEP = 0.05;
const snap = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => +(STEP * Math.round(clamp(a, b, x) / STEP)).toFixed(2) + 0;
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export const moved = (mode, s, _id, z) => (mode === 'twist' ? { ...s, t: snap(-4, 4, z[0]) } : { ...s, tau: [snap(-1.5, 1.5, z[0]), snap(mode === 'torus' ? 0.2 : 0.3, 3, z[1])] });
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export const nudged = (mode, s, id, by, up) => moved(mode, s, id, mode === 'twist' ? [s.t + STEP * (by + up), 0] : [s.tau[0] + STEP * by, s.tau[1] + STEP * up]);

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
/** @param {V} z */
const complex = ([x, y]) => (+num(x) === 0 ? `${num(y)}i` : `${num(x)}+${num(y)}i`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'torus') return `$\\tau=${complex(s.tau)}$ gives the same torus as $\\tau_0=${complex(reduce(s.tau))}$. At area $1$ its shortest closed curve that cannot be shrunk has length $${num(girth(s.tau), 3)}$.`;
  if (mode === 'stretch') { const k = dilatation(s.tau); return `$\\tau=${complex(s.tau)}$. The ellipse is $K=${num(k, 3)}$ times as long as wide. The distance from $i$ is $\\tfrac12\\ln K=${num(Math.log(k) / 2, 3)}$.`; }
  return `$\\gamma$ has length $${num(s.l)}$ and the shift is $t=${num(s.t)}$. Then $\\delta$ has length $${num(crossing(s.l, s.t))}$, and $\\delta'$ has length $${num(crossing(s.l, s.t + s.l))}$.`;
}
/** @param {Mode} mode @param {State} s */
export function describe(mode, s) {
  if (mode === 'twist') return `shift ${num(s.t)}, length of the crossing curve ${num(crossing(s.l, s.t))}. Left and right arrow keys move it.`;
  const what = mode === 'torus' ? `shortest closed curve ${num(girth(s.tau), 3)}` : `K ${num(dilatation(s.tau), 3)}`;
  return `tau ${num(s.tau[0])} + ${num(s.tau[1])} i, ${what}. Arrow keys move it.`;
}

const EPS = 1e-6;
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  torus: [
    {
      goal: 'The square torus has $\\tau=i$. Find another $\\tau$ that gives the same torus.',
      check: ({ tau }) => { const r = reduce(tau); return Math.hypot(tau[0], tau[1] - 1) < EPS ? 'this is $i$ itself.' : Math.hypot(r[0], r[1] - 1) < EPS || `this torus is the one of $${complex(r)}$.`; },
      why: 'For example $1+i$: the vectors $1$ and $1+i$ give the same lattice as $1$ and $i$. There are infinitely many such points, and they crowd towards the real line.',
      hint: 'Take another pair of vectors in the square lattice.',
    },
    {
      goal: 'Find a torus of area $1$ with a closed curve that cannot be shrunk to a point and is shorter than $0.5$.',
      check: ({ tau }) => girth(tau) < 0.5 || `the shortest has length $${num(girth(tau), 3)}$.`,
      why: 'The torus is now long and thin. The green point has left the chart at the top. Such tori lie near the edge of the space of shapes.',
      hint: 'Go down towards the real line, but not just anywhere.',
    },
    {
      goal: 'Find a torus of area $1$ on which every closed curve that cannot be shrunk is longer than $1.1$.',
      impossible: true,
      check: ({ tau }) => `the shortest has length $${num(girth(tau), 3)}$.`,
      why: 'The best torus comes from the lattice of equilateral triangles, with $\\tau_0=\\tfrac12+\\tfrac{\\sqrt3}2i$. Its shortest curve has length $\\sqrt{2/\\sqrt3}\\approx1.075$.',
    },
  ],
  stretch: [
    {
      goal: 'Find a $\\tau$ with $K=2$ that is not straight above or below $i$.',
      check: ({ tau }) => (tau[0] === 0 ? 'the point is straight above or below $i$.' : Math.abs(dilatation(tau) - 2) < 0.02 || `here $K=${num(dilatation(tau), 3)}$.`),
      why: 'All points with the same $K$ lie on a circle around $i$ in the hyperbolic plane. To our eyes $i$ lies too low to be its centre.',
      hint: 'The dashed curve goes through all points with the same $K$. Where should it cut the line above $i$?',
    },
    {
      goal: 'Let the real part be $1$. Make $K$ as small as possible.',
      check: ({ tau }) => (tau[0] !== 1 ? 'the real part is not $1$.' : (dilatation(tau) <= dilatation([1, tau[1] - STEP]) && dilatation(tau) <= dilatation([1, tau[1] + STEP])) || `here $K=${num(dilatation(tau), 3)}$, and less is possible.`),
      why: 'The best point is $1+\\sqrt2\\,i$, not $1+i$. There $K=1+\\sqrt2\\approx2.414$. To lean over, it helps to grow a little.',
      hint: 'Move the point up and down on the line over $1$.',
    },
    {
      goal: 'Let the real part be $1$. Make $K$ less than $2.4$.',
      impossible: true,
      check: ({ tau }) => (tau[0] !== 1 ? 'the real part is not $1$.' : `here $K=${num(dilatation(tau), 3)}$.`),
      why: 'The distance from $i$ to the line over $1$ is $\\tfrac12\\ln(1+\\sqrt2)$. No linear map does better, and the next section shows that maps that are not linear do not help either.',
    },
  ],
  twist: [
    {
      goal: 'Let $\\gamma$ have length $1$. Make $\\delta$ as short as possible.',
      check: ({ l, t }) => (l !== 1 ? `$\\gamma$ has length $${num(l)}$.` : t === 0 || `$\\delta$ has length $${num(crossing(l, t))}$, and less is possible.`),
      why: 'Without a shift $\\delta$ goes straight across. But it still has length $2.81$: a short curve forces the curves that cross it to be long.',
      hint: 'Move only the point.',
    },
    {
      goal: 'Make $\\gamma$, $\\delta$ and $\\delta\'$ equally long, up to $0.05$.',
      check: ({ l, t }) => { const a = [l, crossing(l, t), crossing(l, t + l)], d = Math.max(...a) - Math.min(...a); return d <= 0.05 || `the lengths differ by up to $${num(d)}$.`; },
      why: 'This is the most symmetric torus with a cusp. All three lengths are $2\\operatorname{arcosh}\\tfrac32\\approx1.92$, and the shift is $-\\tfrac12$ of the length of $\\gamma$.',
      hint: 'When are $\\delta$ and $\\delta\'$ equally long? Then change the length of $\\gamma$.',
    },
    {
      goal: 'Make both $\\gamma$ and $\\delta$ shorter than $1.7$.',
      impossible: true,
      check: ({ l, t }) => `they have the lengths $${num(l)}$ and $${num(crossing(l, t))}$.`,
      why: 'Always $\\sinh\\tfrac{\\ell(\\gamma)}2\\cdot\\sinh\\tfrac{\\ell(\\delta)}2\\ge1$. So one of the two is at least $2\\operatorname{arsinh}1\\approx1.76$.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const DOTS = 70;
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig;
  const ring = (/** @type {(a: number) => V} */ f, from = 0, to = 2 * Math.PI) => Array.from({ length: 121 }, (_, i) => f(from + ((to - from) * i) / 120));
  const dot = (/** @type {V} */ z) => /** @type {V[]} */ ([z, z]);
  const GREY = 'stroke:var(--mute);stroke-width:1.6', ROUND = ';stroke-width:9;stroke-linecap:round';
  if (mode === 'torus') {
    const { tau } = s, r = reduce(tau), k = 1 / Math.sqrt(tau[1]), far = r[1] > 2.9;
    const same = Math.hypot(tau[0] - r[0], tau[1] - r[1]) < EPS;
    curve('left', 0, [[-0.5, 3], [-0.5, Math.sqrt(3) / 2]], GREY); curve('right', 0, [[0.5, Math.sqrt(3) / 2], [0.5, 3]], GREY);
    curve('arc', 0, ring((a) => [Math.cos(a), Math.sin(a)], Math.PI / 3, (2 * Math.PI) / 3), GREY);
    curve('same', 0, far || same ? [] : dot(r), `stroke:var(--green)${ROUND}`, false);
    let n = 0;
    const reach = Math.ceil(LATTICE / (k * tau[1])) + 1;
    for (let q = -reach; q <= reach; q++) for (let p = Math.ceil(-LATTICE / k - q * tau[0]); p <= LATTICE / k - q * tau[0]; p++) {
      const y = q * tau[1] * k;
      if (Math.abs(y) <= LATTICE && n < DOTS) curve(`p${n++}`, 1, dot([(p + q * tau[0]) * k, y]), 'stroke:var(--mute);stroke-width:6;stroke-linecap:round', false);
    }
    while (n < DOTS) curve(`p${n++}`, 1, [], 'stroke:var(--mute);stroke-width:6;stroke-linecap:round', false);
    const u = shortest(tau);
    curve('one', 1, [[0, 0], [k, 0]], 'stroke:var(--blue);stroke-width:2.6', false); curve('tau', 1, [[0, 0], [tau[0] * k, tau[1] * k]], 'stroke:var(--yellow);stroke-width:2.6', false);
    curve('short', 1, [[0, 0], [u[0] * k, u[1] * k]], 'stroke:var(--green);stroke-width:4;stroke-dasharray:3 4', false);
    mark('tau', 'τ', 'yellow', 0, [tau]);
    mark('n-r', far ? 'τ₀ ↑' : 'τ₀', 'green', 0, far ? [[0, 2.8], [0, 2.6]] : [r, [r[0], r[1] + 0.12], [r[0], r[1] - 0.12]], true);
  } else if (mode === 'stretch') {
    const { tau } = s, K = dilatation(tau), c = (K + 1 / K) / 2, r = (K - 1 / K) / 2, k = 1 / Math.sqrt(tau[1]);
    curve('level', 0, ring((a) => [r * Math.sin(a), c - r * Math.cos(a)]), 'stroke:var(--pink);stroke-width:1.6;stroke-dasharray:5 4');
    curve('i', 0, dot([0, 1]), `stroke:var(--mute)${ROUND}`, false);
    curve('circle', 1, ring((a) => [Math.cos(a), Math.sin(a)]), GREY, false);
    curve('image', 1, ring((a) => [k * (Math.cos(a) + tau[0] * Math.sin(a)), k * tau[1] * Math.sin(a)]), 'stroke:var(--blue);stroke-width:2.8', false);
    curve('one', 1, [[0, 0], [k, 0]], 'stroke:var(--blue);stroke-width:2', false); curve('tau', 1, [[0, 0], [tau[0] * k, tau[1] * k]], 'stroke:var(--yellow);stroke-width:2', false);
    mark('tau', 'τ', 'yellow', 0, [tau]); mark('n-i', 'i', 'mute', 0, [[0.07, 1], [-0.07, 1], [0, 1.1], [0, 0.9]], true);
  } else {
    const across = Array.from({ length: 161 }, (_, i) => -4 + i / 20);
    curve('g', 0, [[-4, s.l], [4, s.l]], 'stroke:var(--pink);stroke-width:2.2');
    curve('d', 0, across.map((t) => [t, crossing(s.l, t)]), 'stroke:var(--blue);stroke-width:2.8');
    curve('e', 0, across.map((t) => [t, crossing(s.l, t + s.l)]), 'stroke:var(--green);stroke-width:2.2;stroke-dasharray:6 4');
    curve('at', 0, [[s.t, 0], [s.t, 6.9]], 'stroke:var(--mute);stroke-width:1;stroke-dasharray:2 4', false);
    [['g', 'γ', 'pink'], ['d', 'δ', 'blue'], ['e', "δ'", 'green']].forEach(([id, name, hue], i) => {
      curve(`k-${id}`, 0, [[-1.1 + 0.9 * i, 7.5], [-0.8 + 0.9 * i, 7.5]], `stroke:var(--${hue});stroke-width:2.5${id === 'e' ? ';stroke-dasharray:6 4' : ''}`, false);
      mark(`n-${id}`, name, hue, 0, [[-0.78 + 0.9 * i, 7.5]], 'right');
    });
    const y = crossing(s.l, s.t);
    mark('t', 't', 'yellow', 0, [[s.t, y], [s.t, y + 0.4], [s.t, y - 0.4]]);
  }
  return fig.finish();
}

/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
