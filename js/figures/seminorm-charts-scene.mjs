// ABOUTME: The charts of the page on topological vector spaces as data: four modes (gauge, waves, balls, polar), each with its
// ABOUTME: numbers, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (seminorm-charts.mjs) uses the same call. Unit tests:
// scripts/test-seminorm-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'gauge' | 'waves' | 'balls' | 'polar'} Mode */
/**
 * @typedef {object} State
 * @property {V} x  gauge: the point
 * @property {number} c  gauge: the centre (c, 0) of the disc with the radius 1
 * @property {number} a  waves: the power in the height
 * @property {number} m  waves: which derivative
 * @property {number} n  waves: the number of the function
 * @property {number} p  balls: the power
 * @property {number} k  balls: how many points are averaged
 * @property {number} u  polar: half the width of the rectangle
 * @property {number} v  polar: half its height
 */
/** @typedef {'c' | 'a' | 'm' | 'n' | 'p' | 'k' | 'u' | 'v'} Key */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The least t > 0 with x in t·C, where C is the disc with the centre (c, 0) and the radius 1. @param {number} c @param {V} x */
export const gauge = (c, [x, y]) => (Math.sqrt(c * c * x * x + (1 - c * c) * (x * x + y * y)) - c * x) / (1 - c * c);
/** The largest value of the m-th derivative of n^(-a) sin(nx). @param {number} a @param {number} m @param {number} n */
export const size = (a, m, n) => n ** (m - a);
/** The first m for which these sizes do not tend to 0. @param {number} a */
export const first = (a) => Math.ceil(a);
/** The size of the average of k unit vectors of ℓ^p. @param {number} p @param {number} k */
export const average = (p, k) => k ** (1 / p - 1);

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

const BOX = 1.4, TOP = 7;
/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
const CHARTS = {
  gauge: [{ x: [-2, 2], y: [-2, 2], square: true, title: 'the set C' }, { x: [-2, 2], y: [0, TOP], title: 'p on this line', every: { x: 1, y: 1 } }],
  waves: [{ x: [0, 3.2], y: [-2.2, 2.2], title: 'the derivative', every: { x: 1, y: 1 } }, { x: [0, 10.9], y: [0, 4.3], title: 'size for each n', every: { x: 2, y: 1 } }],
  balls: [{ x: [-1.25, 1.25], y: [-1.25, 1.25], square: true, title: 'the unit ball' }, { x: [0, 10.9], y: [0, 6.4], title: 'size of averages', every: { x: 2, y: 1 } }],
  polar: [{ x: [-2.7, 2.7], y: [-2.7, 2.7], square: true, title: 'the set A', every: { x: 2, y: 2 } }, { x: [-2.7, 2.7], y: [-2.7, 2.7], square: true, title: 'its polar', every: { x: 2, y: 2 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [640, 320];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { gauge: [{ id: 'x', name: 'the point x', chart: 0 }], waves: [], balls: [], polar: [] };
/** @typedef {{ key: Key, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  gauge: [{ key: 'c', label: 'centre $c$', min: 0, max: 0.7, step: 0.1, digits: 1 }],
  waves: [{ key: 'a', label: '$a$', min: 0, max: 4, step: 0.5, digits: 1 }, { key: 'm', label: '$m$', min: 0, max: 4, step: 1, digits: 0 }, { key: 'n', label: '$n$', min: 1, max: 10, step: 1, digits: 0 }],
  balls: [{ key: 'p', label: '$p$', min: 0.3, max: 2, step: 0.1, digits: 1 }, { key: 'k', label: '$n$', min: 1, max: 10, step: 1, digits: 0 }],
  polar: [{ key: 'u', label: '$a$', min: 0.4, max: 2, step: 0.1, digits: 1 }, { key: 'v', label: '$b$', min: 0.4, max: 2, step: 0.1, digits: 1 }],
};
/** What stands beside a slider. @param {Key} key @param {number} v */
export const shown = (key, v) => (key === 'm' || key === 'n' || key === 'k' ? String(v) : v.toFixed(1));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ x: [1, 1], c: 0.5, a: 1.5, m: 1, n: 4, p: 0.5, k: 2, u: 1, v: 1.5 });
/** @param {Mode} _mode @param {State} s @param {Key} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
const clamp = (/** @type {number} */ v) => Math.min(BOX, Math.max(-BOX, Math.round(v * 10) / 10)) + 0;
/** The state after a point was moved to z; x stays away from 0. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) { if (mode !== 'gauge' || id !== 'x') return s; const x = /** @type {V} */ ([clamp(z[0]), clamp(z[1])]); return x[0] || x[1] ? { ...s, x } : s; }
/** @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) { const t = moved(mode, s, id, [s.x[0] + by / 10, s.x[1] + up / 10]); return t === s ? moved(mode, s, id, [s.x[0] + by / 5, s.x[1] + up / 5]) : t; }
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const flip = (/** @type {V} */ [x, y]) => /** @type {V} */ ([-x, -y]);
/** What a screen reader says about the moving point. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'gauge' ? `x = (${s.x[0]}, ${s.x[1]})` : '');
/** @param {number} v */
const num = (v) => (v >= 1000 ? String(Math.round(v)) : v >= 100 ? v.toFixed(0) : v.toFixed(2));
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'gauge') { const p = gauge(s.c, s.x); return `$x=(${s.x[0]},${s.x[1]})$, $p(x)=${num(p)}$, $p(-x)=${num(gauge(s.c, flip(s.x)))}$. $x$ lies ${Math.abs(p - 1) < 1e-9 ? 'on the border of' : p < 1 ? 'inside' : 'outside of'} $C$.`; }
  if (mode === 'waves') return `$f_{${s.n}}(x)=${s.n}^{-${s.a}}\\sin ${s.n === 1 ? '' : s.n}x$ and $p_${s.m}(f_{${s.n}})=${num(size(s.a, s.m, s.n))}$. For $n\\to\\infty$ the sizes $p_${s.m}(f_n)$ ${s.m < s.a ? 'tend to $0$' : s.m === s.a ? 'stay equal to $1$' : 'grow without a bound'}.`;
  if (mode === 'balls') return `The average of ${s.k === 1 ? 'one unit vector' : `$${s.k}$ unit vectors`} has the size $${num(average(s.p, s.k))}$. The unit ball is ${s.p >= 1 ? '' : 'not '}convex.`;
  return `Areas: $${num(4 * s.u * s.v)}$ for $A$ and $${num(2 / (s.u * s.v))}$ for the polar. The polar has the corners $(\\pm${num(1 / s.u)},0)$ and $(0,\\pm${num(1 / s.v)})$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  gauge: [
    {
      goal: 'Put $x$ exactly on the border of $C$.',
      check: (s) => Math.abs(gauge(s.c, s.x) - 1) < 1e-9 || `$p(x)=${gauge(s.c, s.x).toFixed(3)}$.`,
      why: 'On the border $p(x)=1$. Inside it is smaller, and outside it is larger.',
      hint: 'For $c=0.5$ the highest point of the disc is $(0.5,1)$.',
    },
    {
      goal: 'Find a point with $p(-x)=3\\,p(x)$.',
      check: (s) => { const q = gauge(s.c, flip(s.x)) / gauge(s.c, s.x); return Math.abs(q - 3) < 1e-9 || `$p(-x)$ is $${q.toFixed(2)}$ times $p(x)$.`; },
      why: 'The disc reaches three times as far in one direction as in the opposite one. So here $p$ is not a seminorm: a seminorm has $p(-x)=p(x)$.',
      hint: 'Put $x$ on the horizontal axis.',
    },
    {
      goal: 'For $c=0$, find a point with $p(-x)\\ne p(x)$.',
      impossible: true,
      check: (s) => (s.c ? 'here $c$ is not $0$.' : '$p(-x)=p(x)$.'),
      why: 'For $c=0$ the set contains $-x$ whenever it contains $x$. Then the gauge is a seminorm. Here it is the usual length.',
    },
  ],
  waves: [
    {
      goal: 'For your $a$, choose the smallest $m$ for which the sizes $p_m(f_n)$ do not tend to $0$.',
      check: (s) => (s.m < s.a ? 'the sizes tend to $0$.' : s.m > first(s.a) ? 'a smaller $m$ is enough.' : true),
      why: 'Each derivative brings a factor $n$. So $p_m(f_n)=n^{m-a}$, and this tends to $0$ only for $m\\lt a$.',
      hint: 'Compare $m$ with $a$.',
    },
    {
      goal: 'Choose $a$ and $m\\ge2$ so that $p_m(f_n)=1$ for each $n$.',
      check: (s) => (s.m < 2 ? '$m$ is too small.' : s.m === s.a || 'the sizes are not all equal to $1$.'),
      why: 'For $m=a$ the powers of $n$ cancel. Yet $f_n$ itself tends to $0$ quickly.',
      hint: 'When is $n^{m-a}=1$?',
    },
    {
      goal: 'Choose $a$ so that $p_m(f_n)\\to0$ for each $m=0,1,2,\\dots$',
      impossible: true,
      check: (s) => `$p_{${first(s.a)}}(f_n)$ does not tend to $0$.`,
      why: 'For each $a$ take a derivative with $m\\ge a$. No power of $n$ is small enough for all derivatives. But $f_n=2^{-n}\\sin nx$ would do it.',
    },
  ],
  balls: [
    {
      goal: 'Make the unit ball convex.',
      check: (s) => s.p >= 1 || 'the middle of the two tips lies outside.',
      why: 'For $p\\ge1$ the size satisfies the triangle inequality, and its balls are convex.',
      hint: 'Make $p$ larger.',
    },
    {
      goal: 'Find unit vectors whose average has a size of at least $5$.',
      check: (s) => average(s.p, s.k) >= 5 - 1e-9 || `the size is $${num(average(s.p, s.k))}$.`,
      why: 'For $p\\lt1$ averages of small vectors can be large. This is why convex sets are so useless in these spaces.',
      hint: 'Take a small $p$ and many vectors.',
    },
    {
      goal: 'For $p\\ge1$, make the average of the unit vectors larger than $1$.',
      impossible: true,
      check: (s) => (s.p < 1 ? 'here $p$ is below $1$.' : `the size is $${num(average(s.p, s.k))}$.`),
      why: 'The unit ball is convex now, so it contains each average of its points.',
    },
  ],
  polar: [
    {
      goal: 'Change $A$ so that its polar contains the point $(2,0)$.',
      check: (s) => s.u <= 0.5 || `the polar ends at $(${num(1 / s.u)},0)$.`,
      why: 'The functional $(2,0)$ sends $(x,y)$ to $2x$. It stays between $-1$ and $1$ on $A$ if $|x|\\le\\tfrac12$ there. The smaller $A$ is, the larger is its polar.',
      hint: 'Which functional belongs to $(2,0)$?',
    },
    {
      goal: 'Make the polar exactly twice as wide as it is high.',
      check: (s) => Math.abs(s.v - 2 * s.u) < 1e-9 || `its width is $${num(s.v / s.u)}$ times its height.`,
      why: 'The polar turns the shape around: where $A$ is long, the polar is short.',
      hint: 'Then $A$ must be twice as high as it is wide.',
    },
    {
      goal: 'Make the product of the two areas different from $8$.',
      impossible: true,
      check: () => 'the product is $8$.',
      why: 'The areas are $4ab$ and $\\tfrac2{ab}$. Stretching $A$ shrinks the polar by the same factor. In 1939 Kurt Mahler proved that $8$ is the smallest value for all convex sets in the plane that are symmetric about $0$.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
/** The parts of a line of points with |y| or y within bounds, cut at the bounds. @param {V[]} zs @param {number} lo @param {number} hi @returns {V[][]} */
export function within(zs, lo, hi) {
  /** @type {V[][]} */ const out = [];
  /** @type {V[]} */ let part = [];
  const at = (/** @type {V} */ a, /** @type {V} */ b, /** @type {number} */ v) => /** @type {V} */ ([a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]), v]);
  zs.forEach((z, i) => {
    const q = zs[i - 1], here = z[1] >= lo && z[1] <= hi;
    if (q) { const cuts = [lo, hi].filter((v) => (q[1] - v) * (z[1] - v) < 0).map((v) => at(q, z, v)).sort((a, b) => Math.abs(a[1] - q[1]) - Math.abs(b[1] - q[1])); for (const c of cuts) { part.push(c); if (part.length > 1) { out.push(part); part = []; } } }
    if (here) part.push(z); else if (part.length > 1) { out.push(part); part = []; }
  });
  if (part.length > 1) out.push(part);
  return out;
}
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark, strokes, px } = fig;
  /** Round spots. @param {string} id @param {number} c @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, c, at, color, size) => strokes.push({ id, chart: c, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(c, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** Several curves in one stroke. @param {string} id @param {number} c @param {V[][]} list @param {string} css */
  const pieces = (id, c, list, css) => strokes.push({ id, chart: c, css, d: list.map((zs) => zs.map((z, i) => { const p = px(c, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')).join('') });
  const area = (/** @type {string} */ color) => `fill:color-mix(in srgb, var(--${color}) 18%, transparent);stroke:var(--${color});stroke-width:2.2`, flat = 'stroke:var(--blue);stroke-width:2.2;stroke-dasharray:6 5', bold = 'stroke:var(--yellow);stroke-width:3;stroke-linejoin:round;stroke-linecap:round';
  if (mode === 'gauge') {
    const p = gauge(s.c, s.x), r = Math.hypot(...s.x), e = /** @type {V} */ ([s.x[0] / r, s.x[1] / r]), ring = (/** @type {number} */ t) => range(240).map((u) => /** @type {V} */ ([t * (s.c + Math.cos(2 * Math.PI * u)), t * Math.sin(2 * Math.PI * u)]));
    curve('set', 0, ring(1), area('yellow')); curve('near', 0, ring(p).filter((z) => Math.hypot(z[0] - s.x[0], z[1] - s.x[1]) < 0.5 && Math.max(Math.abs(z[0]), Math.abs(z[1])) <= 2), 'stroke:none'); // names keep off both
    const swap = (/** @type {V[]} */ zs) => zs.map(([a, b]) => /** @type {V} */ ([b, a])); pieces('scaled', 0, within(ring(p), -2, 2).flatMap((zs) => within(swap(zs), -2, 2).map(swap)), flat);
    const far = 2 / Math.max(Math.abs(e[0]), Math.abs(e[1])); curve('line', 0, [[-far * e[0], -far * e[1]], [far * e[0], far * e[1]]], 'stroke:var(--mute);stroke-width:1.4'); dots('origin', 0, [[0, 0]], 'ink', 6); mark('x', 'x', 'pink', 0, [s.x]);
    pieces('on-line', 1, within([-2, 0, 2].map((t) => /** @type {V} */ ([t, gauge(s.c, [t * e[0], t * e[1]])])), 0, TOP), bold); dots('here', 1, [[r, p]], 'pink', 12);
  } else if (mode === 'waves') {
    const d = size(s.a, s.m, s.n); curve('axis', 0, [[0, 0], [3.2, 0]], 'stroke:var(--mute);stroke-width:1', false);
    pieces('wave', 0, within(range(400).map((u) => /** @type {V} */ ([Math.PI * u, d * Math.sin(s.n * Math.PI * u + (s.m * Math.PI) / 2)])), -2.2, 2.2), bold);
    const all = Array.from({ length: 10 }, (_, i) => /** @type {V} */ ([i + 1, size(s.a, s.m, i + 1)])).filter((z) => z[1] <= 4); dots('sizes', 1, all, 'blue', 9); dots('here', 1, all.filter((z) => z[0] === s.n), 'pink', 13);
  } else if (mode === 'balls') {
    const q = (/** @type {number} */ t) => Math.sign(t) * Math.abs(t) ** (2 / s.p); pieces('ball', 0, [range(240).map((u) => /** @type {V} */ ([q(Math.cos(2 * Math.PI * u)), q(Math.sin(2 * Math.PI * u))]))], area('yellow'));
    curve('chord', 0, [[1, 0], [0, 1]], 'stroke:var(--mute);stroke-width:1.6;stroke-dasharray:4 4', false); dots('tips', 0, [[1, 0], [0, 1]], 'yellow', 10); dots('middle', 0, [[0.5, 0.5]], 'pink', 10);
    curve('one', 1, [[0, 1], [10.9, 1]], 'stroke:var(--mute);stroke-width:1.4;stroke-dasharray:4 4', false);
    const all = Array.from({ length: 10 }, (_, i) => /** @type {V} */ ([i + 1, average(s.p, i + 1)])).filter((z) => z[1] <= 6); dots('sizes', 1, all, 'blue', 9); dots('here', 1, all.filter((z) => z[0] === s.k), 'pink', 13);
  } else {
    const { u, v } = s; pieces('set', 0, [[[u, v], [-u, v], [-u, -v], [u, -v], [u, v]]], area('yellow')); pieces('polar', 1, [[[1 / u, 0], [0, 1 / v], [-1 / u, 0], [0, -1 / v], [1 / u, 0]]], area('green'));
    for (const c of [0, 1]) dots(`origin-${c}`, c, [[0, 0]], 'ink', 6);
  }
  const out = fig.finish();
  if (mode === 'gauge' || mode === 'balls') { const c = out.charts[0]; c.spines = []; c.ticks = []; c.tickLabels = []; } // a picture, not a plot: no axes
  return out;
}
