// ABOUTME: The charts of the page on Hardy spaces as data: four modes (means, zeros, inverse, spread), each with its
// ABOUTME: numbers, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (hardy-charts.mjs) uses the same call. Unit tests:
// scripts/test-hardy-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'means' | 'zeros' | 'inverse' | 'spread'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  means: the power in (1 - z)^(-a)
 * @property {number} p  means: the power of the mean
 * @property {number} r  means: the radius
 * @property {V} u  zeros: the first zero
 * @property {V} v  zeros: the second zero
 * @property {V} c  inverse: the zero of z - c
 * @property {number} q  spread: the points are 1 - q^n
 */
/** @typedef {'a' | 'p' | 'r' | 'q'} Key */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The size of (1 - z)^(-a) at z = r e^(it). @param {number} a @param {number} r @param {number} t */
export const height = (a, r, t) => (1 - 2 * r * Math.cos(t) + r * r) ** (-a / 2);
/** The mean M_p(r) of (1 - z)^(-a), from the power series of (1 - z)^(-ap/2). @param {number} a @param {number} p @param {number} r */
export function mean(a, p, r) { const b = (a * p) / 2; let sum = 0, t = 1; for (let k = 1; t > 1e-13 && k < 40000; k++) { sum += t; t *= (((b + k - 1) / k) * r) ** 2; } return sum ** (1 / p); }
/** @param {number} x  between 0 and 1 */
const gamma = (x) => { let y = 1; for (; x < 9; x++) y /= x; return y * Math.sqrt((2 * Math.PI) / x) * (x / Math.E) ** x * Math.exp(1 / (12 * x) - 1 / (360 * x ** 3) + 1 / (1260 * x ** 5)); };
/** Is (1 - z)^(-a) in H^p? @param {number} a @param {number} p */
export const inside = (a, p) => a * p < 1 - 1e-9;
/** The norm in H^p, or Infinity. @param {number} a @param {number} p */
export const norm = (a, p) => (inside(a, p) ? (gamma(1 - a * p) / gamma(1 - (a * p) / 2) ** 2) ** (1 / p) : Infinity);

/** How far (z - a)/(1 - ā z) has turned when z goes from 1 to e^(it), in full turns. @param {V} a @param {number} t */
export function turnsOf([x, y], t) { const f = (/** @type {number} */ s) => s + 2 * Math.atan2(x * Math.sin(s) - y * Math.cos(s), 1 - x * Math.cos(s) - y * Math.sin(s)); return (f(t) - f(0)) / (2 * Math.PI); }
/** The same for the product of both factors. @param {State} s @param {number} t */
export const turns = (s, t) => turnsOf(s.u, t) + turnsOf(s.v, t);
/** The t at which the product has made w turns. @param {State} s @param {number} w */
export function when(s, w) { let lo = 0, hi = 2 * Math.PI; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (turns(s, m) < w) lo = m; else hi = m; } return (lo + hi) / 2; }
/** |B(0)|. @param {State} s */
export const atZero = (s) => Math.hypot(...s.u) * Math.hypot(...s.v);

/** The size of the coefficient of z^n of 1/(z - c) on the unit circle. @param {V} c @param {number} n */
export function coefficient(c, n) { const m = Math.hypot(...c); return m < 1 ? (n < 0 ? m ** (-n - 1) : 0) : n < 0 ? 0 : m ** (-n - 1); }
/** Does c lie on the unit circle? @param {V} c */
export const onCircle = (c) => Math.abs(Math.hypot(...c) - 1) < 1e-9;
/** The sum of all these sizes. @param {V} c */
export const total = (c) => 1 / Math.abs(Math.hypot(...c) - 1);

/** The pseudohyperbolic distance of 1 - q^m and 1 - q^n. @param {number} q @param {number} m @param {number} n */
export const apart = (q, m, n) => Math.abs(q ** m - q ** n) / (q ** m + q ** n - q ** (m + n));
/** The product of the distances of point n to all others. @param {number} q @param {number} n */
export function product(q, n) { let y = 1; for (let j = 1; j < 400; j++) if (j !== n) { if (j > n && q ** (j - n) < 1e-14) break; y *= apart(q, j, n); } return y; }
/** The limit of these products for large n. @param {number} q */
export function limit(q) { let y = 1; for (let j = 1; j < 400; j++) y *= ((1 - q ** j) / (1 + q ** j)) ** 2; return y; }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

const TOP = 5;
/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
const CHARTS = {
  means: [{ x: [-Math.PI, Math.PI], y: [0, TOP], title: 'size on the circle', every: { x: 2, y: 1 } }, { x: [0, 1], y: [0, TOP], title: 'mean for each r', every: { x: 0.5, y: 1 } }],
  zeros: [{ x: [-1.12, 1.12], y: [-1.12, 1.12], square: true, title: 'the disc' }, { x: [0, 1.04], y: [0, 2.1], title: 'turns of B', every: { x: 0.5, y: 1 } }],
  inverse: [{ x: [-1.5, 1.5], y: [-1.5, 1.5], square: true, title: 'the zero c' }, { x: [-8.8, 8.8], y: [0, 1.15], title: 'sizes for each n', every: { x: 4, y: 1 } }],
  spread: [{ x: [-1.12, 1.12], y: [-1.12, 1.12], square: true, title: 'the points' }, { x: [0, 10.9], y: [0, 1.05], title: 'products', every: { x: 2, y: 0.5 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [640, 320];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { means: [], zeros: [{ id: 'u', name: 'the zero a', chart: 0 }, { id: 'v', name: 'the zero b', chart: 0 }], inverse: [{ id: 'c', name: 'the point c', chart: 0 }], spread: [] };
/** @typedef {{ key: Key, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  means: [{ key: 'a', label: '$a$', min: 0.1, max: 1, step: 0.1, digits: 1 }, { key: 'p', label: '$p$', min: 0.5, max: 4, step: 0.5, digits: 1 }, { key: 'r', label: '$r$', min: 0, max: 0.95, step: 0.05, digits: 2 }],
  zeros: [], inverse: [],
  spread: [{ key: 'q', label: '$q$', min: 0.05, max: 0.9, step: 0.05, digits: 2 }],
};
/** What stands beside a slider. @param {Key} key @param {number} v */
export const shown = (key, v) => v.toFixed(key === 'r' || key === 'q' ? 2 : 1);
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 0.4, p: 1, r: 0.5, u: [0.5, 0.2], v: [-0.5, 0], c: [0.5, 0.3], q: 0.5 });
/** @param {Mode} _mode @param {State} s @param {Key} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
const near = (/** @type {number} */ v) => Math.round(v * 10) / 10 + 0;
/** The point of the grid nearest to z that is at most `far` from 0. @param {V} z @param {number} far @returns {V} */
function onGrid(z, far) { const m = Math.hypot(...z), t = m > far ? far / m : 1; let w = /** @type {V} */ ([near(z[0] * t), near(z[1] * t)]); while (Math.hypot(...w) > far + 1e-9) w = Math.abs(w[0]) > Math.abs(w[1]) ? [near(w[0] - Math.sign(w[0]) / 10), w[1]] : [w[0], near(w[1] - Math.sign(w[1]) / 10)]; return w; }
/** The state after a point was moved to z; the zeros of B stay inside the disc. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) { if (mode === 'zeros' && (id === 'u' || id === 'v')) return { ...s, [id]: onGrid(z, 0.9) }; if (mode === 'inverse' && id === 'c') return { ...s, c: onGrid(z, 1.4) }; return s; }
/** @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) { const z = id === 'u' ? s.u : id === 'v' ? s.v : s.c, w = /** @type {V} */ ([near(z[0] + by / 10), near(z[1] + up / 10)]); return Math.hypot(...w) > (mode === 'zeros' ? 0.9 : 1.4) + 1e-9 ? s : moved(mode, s, id, w); }
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const pair = (/** @type {V} */ [x, y]) => `(${x}, ${y})`;
/** What a screen reader says about the moving point. @param {Mode} mode @param {State} s @param {string} [id] */
export const describe = (mode, s, id) => (mode === 'zeros' ? (id === 'v' ? `b = ${pair(s.v)}` : `a = ${pair(s.u)}`) : mode === 'inverse' ? `c = ${pair(s.c)}` : '');
/** @param {number} v */
const num = (v) => (v >= 100 ? v.toFixed(0) : v < 0.1 && v >= 0.01 ? v.toFixed(3) : v >= 0.1 || v === 0 ? v.toFixed(2) : v >= 0.0001 ? v.toFixed(4) : 'below 0.0001');
/** A complex number in TeX. @param {V} z */
const cx = ([x, y]) => (!y ? String(x) : `${x || ''}${y < 0 ? '-' : x ? '+' : ''}${Math.abs(y) === 1 ? '' : Math.abs(y)}i`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'means') return `$M_{${s.p}}(${s.r})=${num(mean(s.a, s.p, s.r))}$ and $ap=${+(s.a * s.p).toFixed(2)}$. For $r\\to1$ the means ${inside(s.a, s.p) ? `tend to $${num(norm(s.a, s.p))}$, so $f$ lies in $H^{${s.p}}$` : `grow without a bound, so $f$ does not lie in $H^{${s.p}}$`}.`;
  if (mode === 'zeros') return `$a=${cx(s.u)}$, $b=${cx(s.v)}$ and $|B(0)|=|a|\\,|b|=${atZero(s).toFixed(3)}$. When $z$ goes around once, $B(z)$ goes around twice.`;
  if (mode === 'inverse') return onCircle(s.c) ? `$c=${cx(s.c)}$ lies on the circle. There $f(c)=0$, so $1/f$ is not a continuous function on the circle.` : `$c=${cx(s.c)}$ and $|c|=${Math.hypot(...s.c).toFixed(3)}$. In $1/f$ only powers $z^n$ with $${Math.hypot(...s.c) < 1 ? 'n\\lt0' : 'n\\ge0'}$ occur. The sum of the sizes is $${num(total(s.c))}$.`;
  const all = Array.from({ length: 10 }, (_, i) => product(s.q, i + 1)), t = (/** @type {number} */ v) => (v < 0.0001 ? `is ${num(v)}` : `is $${num(v)}$`);
  return `The largest of the ten products ${t(Math.max(...all))}, the smallest ${t(Math.min(...all))}.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  means: [
    {
      goal: 'Take $p=2$ and make the means grow without a bound.',
      check: (s) => (s.p !== 2 ? '$p$ is not $2$.' : !inside(s.a, 2) || 'the means have a finite limit.'),
      why: 'For $p=2$ the function lies in $H^2$ exactly if $a\\lt\\tfrac12$.',
      hint: 'Compare $ap$ with $1$.',
    },
    {
      goal: 'Choose $a$ and $p$ so that $f$ lies in $H^p$ but not in $H^{p+1}$.',
      check: (s) => (!inside(s.a, s.p) ? '$f$ does not lie in $H^p$.' : !inside(s.a, s.p + 1) || '$f$ lies in $H^{p+1}$, too.'),
      why: 'This needs $ap\\lt1\\le a(p+1)$. Each $f$ of this family has its own border $1/a$ for $p$.',
      hint: 'Make $ap$ a little smaller than $1$.',
    },
    {
      goal: 'Find $a$ and $p$ for which the mean becomes smaller when $r$ grows.',
      impossible: true,
      check: () => 'the yellow curve only rises.',
      why: 'Hardy proved in 1915 that these means never fall, whatever holomorphic function one takes.',
    },
  ],
  zeros: [
    {
      goal: 'Make $|B(0)|$ equal to $0.25$.',
      check: (s) => Math.abs(atZero(s) - 0.25) < 1e-9 || `$|B(0)|=${atZero(s).toFixed(3)}$.`,
      why: 'At $0$ the factor with the zero $a$ has the size $|a|$. So $|B(0)|=|a|\\,|b|$.',
      hint: 'Put both zeros at the distance $0.5$ from the centre.',
    },
    {
      goal: 'Make $B$ turn with constant speed.',
      check: (s) => atZero({ ...s, v: s.u }) + atZero({ ...s, u: s.v }) < 1e-9 || 'the yellow curve is not a straight line.',
      why: 'Now $B(z)=z^2$. A zero away from the centre makes $B$ turn faster near it.',
      hint: 'The figure must look the same from all sides.',
    },
    {
      goal: 'Place the zeros so that $B$ goes around only once.',
      impossible: true,
      check: () => '$B$ goes around twice.',
      why: 'By the argument principle the number of turns is the number of zeros in the disc, and both zeros stay there.',
    },
  ],
  inverse: [
    {
      goal: 'Make $1/f$ a series with powers $z^n$, $n\\ge0$, only.',
      check: (s) => (onCircle(s.c) ? '$c$ lies on the circle.' : Math.hypot(...s.c) > 1 || 'only negative powers occur.'),
      why: 'Then $f$ has no zero in the closed disc, and $1/f$ is holomorphic inside.',
      hint: 'Where may the zero of $f$ lie?',
    },
    {
      goal: 'Make the sum of all sizes exactly $2$.',
      check: (s) => (onCircle(s.c) ? '$c$ lies on the circle.' : Math.abs(total(s.c) - 2) < 1e-9 || `the sum is $${num(total(s.c))}$.`),
      why: 'The sizes form a geometric series with the sum $\\dfrac1{|\\,|c|-1\\,|}$. The nearer $c$ is to the circle, the larger is the sum.',
      hint: 'Put $c$ at the distance $0.5$ from the circle.',
    },
    {
      goal: 'Give $f$ no zero on the circle, but make the sum of the sizes infinite.',
      impossible: true,
      check: (s) => (onCircle(s.c) ? 'here $f$ has a zero on the circle.' : `the sum is $${num(total(s.c))}$.`),
      why: 'Wiener’s lemma forbids it, for this $f$ and for each other one with a finite sum.',
    },
  ],
  spread: [
    {
      goal: 'Make each of the ten products at least $0.5$.',
      check: (s) => { const m = Math.min(...Array.from({ length: 10 }, (_, i) => product(s.q, i + 1))); return m >= 0.5 || `the smallest product is ${m < 0.0001 ? num(m) : `$${num(m)}$`}.`; },
      why: 'For a small $q$ each point is much closer to the circle than the one before it. Then the points are far apart in this distance.',
      hint: 'Let the points run to the circle faster.',
    },
    {
      goal: 'Make each of the ten products smaller than $0.01$.',
      check: (s) => { const m = Math.max(...Array.from({ length: 10 }, (_, i) => product(s.q, i + 1))); return m < 0.01 || `the largest product is $${num(m)}$.`; },
      why: 'The points are crowded now. One can still choose the values freely, but the function may have to be very large.',
      hint: 'Let the points run to the circle slowly.',
    },
    {
      goal: 'Choose $q$ so that the products come as near to $0$ as one likes when $n$ grows.',
      impossible: true,
      check: (s) => { const v = limit(s.q); return `for large $n$ they tend to a positive number, ${v < 0.0001 ? num(v) : `about $${num(v)}$`}.`; },
      why: 'For each $q\\lt1$ the products have a positive lower bound. So each of these sequences is interpolating.',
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
  const flat = 'stroke:var(--blue);stroke-width:2.2;stroke-dasharray:6 5', bold = 'stroke:var(--yellow);stroke-width:3;stroke-linejoin:round;stroke-linecap:round';
  const ring = range(180).map((u) => /** @type {V} */ ([Math.cos(2 * Math.PI * u), Math.sin(2 * Math.PI * u)])), thin = 'stroke:var(--mute);stroke-width:1.6';
  if (mode === 'means') {
    pieces('size', 0, within(range(400).map((u) => /** @type {V} */ ([Math.PI * (2 * u - 1), height(s.a, s.r, Math.PI * (2 * u - 1))])), 0, TOP), bold);
    const m = norm(s.a, s.p), here = mean(s.a, s.p, s.r); curve('limit', 1, m <= TOP ? [[0, m], [1, m]] : [], flat, false);
    pieces('mean', 1, within(range(99).map((u) => /** @type {V} */ ([0.99 * u, mean(s.a, s.p, 0.99 * u)])), 0, TOP), bold); dots('here', 1, here <= TOP ? [[s.r, here]] : [], 'pink', 12);
  } else if (mode === 'zeros') {
    curve('circle', 0, ring, thin); dots('steps', 0, Array.from({ length: 16 }, (_, i) => { const t = when(s, i / 8); return /** @type {V} */ ([Math.cos(t), Math.sin(t)]); }), 'yellow', 9);
    mark('u', 'a', 'pink', 0, [s.u]); mark('v', 'b', 'blue', 0, [s.v]);
    curve('even', 1, [[0, 0], [1, 2]], flat, false); curve('turns', 1, range(200).map((u) => /** @type {V} */ ([u, turns(s, 2 * Math.PI * u)])), bold);
  } else if (mode === 'inverse') {
    curve('circle', 0, ring, bold); dots('origin', 0, [[0, 0]], 'ink', 6); curve('clear', 0, [[-0.12, 0], [0.12, 0]], 'stroke:none'); mark('c', 'c', 'pink', 0, [s.c]);
    const all = onCircle(s.c) ? [] : Array.from({ length: 17 }, (_, i) => i - 8).map((n) => /** @type {V} */ ([n, coefficient(s.c, n)])); pieces('sizes', 1, all.filter((z) => z[1] > 0).map(([n, y]) => [[n, 0], [n, y]]), 'stroke:var(--blue);stroke-width:4.5');
  } else {
    curve('circle', 0, ring, thin); dots('points', 0, Array.from({ length: 10 }, (_, i) => /** @type {V} */ ([1 - s.q ** (i + 1), 0])), 'pink', 8); dots('origin', 0, [[0, 0]], 'ink', 5);
    const m = limit(s.q); curve('limit', 1, [[0, m], [10.9, m]], flat, false); dots('products', 1, Array.from({ length: 10 }, (_, i) => /** @type {V} */ ([i + 1, product(s.q, i + 1)])), 'blue', 9);
  }
  const out = fig.finish();
  if (mode !== 'means') { const c = out.charts[0]; c.spines = []; c.ticks = []; c.tickLabels = []; } // a picture, not a plot: no axes
  return out;
}
