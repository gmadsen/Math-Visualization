// ABOUTME: The charts of the page on differential Galois theory as data: four modes (loops, series, integral, triangle), each
// ABOUTME: with its numbers, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (monodromy-charts.mjs) uses the same call. Unit tests:
// scripts/test-monodromy-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'loops' | 'series' | 'integral' | 'triangle'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  loops: the numerator of the exponent
 * @property {number} b  loops: its denominator
 * @property {number} k  loops: how many rounds the point has made
 * @property {number} c  series: the number c in y'' = (x^2 + c) y
 * @property {number} t  series: 0 for y(0) = 1, y'(0) = 0, and 1 for y(0) = 0, y'(0) = 1
 * @property {V} w  integral: the exponents (p, q)
 * @property {number} l  triangle: the angles are pi/l, pi/m, pi/n
 * @property {number} m  triangle
 * @property {number} n  triangle
 */
/** @typedef {'a' | 'b' | 'k' | 'c' | 't' | 'l' | 'm' | 'n'} Key */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** @param {number} a @param {number} b @returns {number} */
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** The number of different factors e^(2 pi i k a/b). @param {State} s */
export const order = ({ a, b }) => b / gcd(a, b);
/** The part of a full turn after k rounds. @param {State} s @param {number} k */
export const part = ({ a, b }, k) => ((a * k) % b) / b;

/** The coefficients of P in the solution P(x) e^(x^2/2) for c > 0 and P(x) e^(-x^2/2) for c <= 0. @param {State} s @param {number} count */
export function coefficients({ c, t }, count) {
  /** @type {number[]} */
  const a = Array.from({ length: count }, (_, i) => (i === t ? 1 : 0));
  for (let k = t; k + 2 < count; k += 2) a[k + 2] = (a[k] * (c > 0 ? c - 1 - 2 * k : 2 * k + 1 + c)) / ((k + 1) * (k + 2));
  return a.map((v) => v + 0);
}
/** The degree of P if it is a polynomial, or -1. @param {State} s */
export function degree({ c, t }) { const d = (Math.abs(c) - 1) / 2; return Number.isInteger(d) && d >= 0 && d % 2 === t ? d : -1; }
/** The solution of y'' = (x^2 + c) y with the chosen start. @param {State} s @param {number} x */
export function solution(s, x) { return coefficients(s, 130).reduceRight((sum, a) => sum * x + a, 0) * Math.exp(((s.c > 0 ? 1 : -1) * x * x) / 2); }

/** Is v a whole number? @param {number} v */
const whole = (v) => Math.abs(v - Math.round(v)) < 1e-9;
/** Chebyshev: can the integral of x^p (1 - x)^q be written with elementary functions? @param {V} w */
export const elementary = ([p, q]) => whole(p) || whole(q) || whole(p + q);

/** The sum of the angles over pi. @param {State} s */
export const total = ({ l, m, n }) => 1 / l + 1 / m + 1 / n;
/** 1 for a triangle on the sphere, 0 in the plane, -1 in the hyperbolic plane; exactly. @param {State} s */
export const shape = ({ l, m, n }) => Math.sign(m * n + l * n + l * m - l * m * n);
/** The number of elements of the group, or Infinity. @param {State} s */
export const size = (s) => (shape(s) > 0 ? (2 * s.l * s.m * s.n) / (s.m * s.n + s.l * s.n + s.l * s.m - s.l * s.m * s.n) : Infinity);
/** The boundary of a triangle with the angles pi/l at 0, pi/m on the real axis and pi/n on the other line; the third side is an arc or a line. @param {State} s @returns {V[]} */
export function triangle(s) {
  const A = Math.PI / s.l, B = Math.PI / s.m, C = Math.PI / s.n, e = -shape(s);
  /** @type {V[]} */ let arc;
  if (!e) arc = [[Math.sin(C), 0], [Math.sin(B) * Math.cos(A), Math.sin(B) * Math.sin(A)]];
  else {
    const c = /** @type {V} */ ([(e * (Math.cos(C) + Math.cos(B) * Math.cos(A))) / Math.sin(A), e * Math.cos(B)]);
    const P = /** @type {V} */ ([c[0] - e * Math.sin(B), 0]), q = e * ((Math.cos(B) + Math.cos(C) * Math.cos(A)) / Math.sin(A) - Math.sin(C)), Q = /** @type {V} */ ([q * Math.cos(A), q * Math.sin(A)]);
    const from = Math.atan2(P[1] - c[1], P[0] - c[0]); let by = Math.atan2(Q[1] - c[1], Q[0] - c[0]) - from; by -= 2 * Math.PI * Math.round(by / (2 * Math.PI));
    arc = range(40).map((u) => [c[0] + Math.cos(from + u * by), c[1] + Math.sin(from + u * by)]);
  }
  const far = Math.max(...arc.map((z) => Math.hypot(...z)));
  return [[0, 0], ...arc.map((z) => /** @type {V} */ ([z[0] / far, z[1] / far]))];
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
const CHARTS = {
  loops: [{ x: [-1.35, 1.35], y: [-1.35, 1.35], square: true, title: 'the factors' }, { x: [-0.6, 12.6], y: [-0.05, 1.06], title: 'part of a turn', every: { x: 4, y: 0.5 } }],
  series: [{ x: [-3, 3], y: [-3, 3], title: 'the solution y', every: { x: 3, y: 1 } }, { x: [-0.7, 12.7], y: [-5, 5], title: 'coefficients of P', every: { x: 4, y: 2 } }],
  integral: [{ x: [-1, 1.75], y: [-1, 1.75], square: true, title: 'p and q', every: { x: 1, y: 1 } }, { x: [0, 1], y: [0, 3], title: 'the function', every: { x: 0.5, y: 1 } }],
  triangle: [{ x: [-1.05, 1.05], y: [-1.05, 1.05], square: true, title: 'the triangle' }, { x: [0, 2], y: [0, 1.6], title: 'sum of angles / π', every: { x: 1, y: 0.5 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [640, 320];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { loops: [], series: [], integral: [{ id: 'w', name: 'the exponents (p, q)', chart: 0 }], triangle: ['l', 'm', 'n'].map((id) => ({ id: `n${id}`, chart: 1, bare: true })) };
/** @typedef {{ key: Key, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  loops: [{ key: 'a', label: '$a$', min: 1, max: 11, step: 1, digits: 0 }, { key: 'b', label: '$b$', min: 1, max: 12, step: 1, digits: 0 }, { key: 'k', label: 'rounds', min: 0, max: 12, step: 1, digits: 0 }],
  series: [{ key: 'c', label: '$c$', min: -9, max: 9, step: 0.5, digits: 1 }, { key: 't', label: 'start', min: 0, max: 1, step: 1, digits: 0 }],
  integral: [],
  triangle: [{ key: 'l', label: '$l$', min: 2, max: 7, step: 1, digits: 0 }, { key: 'm', label: '$m$', min: 2, max: 7, step: 1, digits: 0 }, { key: 'n', label: '$n$', min: 2, max: 7, step: 1, digits: 0 }],
};
/** What stands beside a slider. @param {Key} key @param {number} v */
export const shown = (key, v) => (key === 'c' ? v.toFixed(1).replace('-', '−') : key === 't' ? (v ? '(0, 1)' : '(1, 0)') : String(v));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 1, b: 6, k: 4, c: -2, t: 0, w: [0.5, 0.25], l: 3, m: 3, n: 4 });
/** @param {Mode} _mode @param {State} s @param {Key} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
/** The nearest quarters within the frame. @param {number} v */
const quarter = (v) => Math.max(-0.75, Math.min(1.5, Math.round(4 * v) / 4)) + 0;
/** @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export const moved = (mode, s, id, z) => (mode === 'integral' && id === 'w' ? { ...s, w: [quarter(z[0]), quarter(z[1])] } : s);
/** @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export const nudged = (mode, s, id, by, up) => moved(mode, s, id, [s.w[0] + by / 4, s.w[1] + up / 4]);
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }
/** What a screen reader says about the moving point. @param {Mode} mode @param {State} s @param {string} [_id] */
export const describe = (mode, s, _id) => (mode === 'integral' ? `p = ${s.w[0]}, q = ${s.w[1]}` : '');

/** A quarter as a fraction in TeX. @param {number} v */
function frac(v) { const n = Math.round(4 * v), g = gcd(Math.abs(n), 4) || 4; return n % 4 === 0 ? String(n / 4) : `${n < 0 ? '-' : ''}\\tfrac{${Math.abs(n) / g}}{${4 / g}}`; }
/** A polynomial in TeX, times a number that makes the coefficients whole. @param {State} s */
export function formula(s) {
  const d = degree(s), a = coefficients(s, d + 1); let k = 1; while (!a.every((v) => Math.abs(v * k - Math.round(v * k)) < 1e-9)) k++;
  let out = '';
  for (let i = d; i >= 0; i--) { const v = Math.round(a[i] * k); if (v) out += `${v < 0 ? '-' : out ? '+' : ''}${Math.abs(v) === 1 && i ? '' : Math.abs(v)}${i ? `x${i > 1 ? `^{${i}}` : ''}` : ''}`; }
  const e = `e^{${s.c > 0 ? '' : '-'}x^2/2}`, many = /.[+-]/.test(out);
  return `${k > 1 ? `\\tfrac1{${k}}` : ''}${out === '1' ? '' : many ? `(${out})` : out}${e}`;
}
const WHERE = { 1: 'on the sphere', 0: 'in the plane', '-1': 'in the hyperbolic plane' };
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'loops') { const N = order(s), g = gcd(s.a, s.b); return `$\\lambda=\\tfrac{${s.a}}{${s.b}}${g > 1 ? `=${s.b / g === 1 ? s.a / g : `\\tfrac{${s.a / g}}{${s.b / g}}`}` : ''}$. After $${s.k}$ rounds $z^\\lambda$ has got the factor $e^{2\\pi i\\cdot${s.k * s.a}/${s.b}}${(s.k * s.a) % s.b ? '' : '=1'}$. ${N === 1 ? 'There is only one factor, so the group has one element.' : `There are $${N}$ different factors, so the group has $${N}$ elements.`}`; }
  if (mode === 'series') { const d = degree(s); return `$y''=(x^2${s.c < 0 ? '-' : s.c ? '+' : ''}${s.c ? Math.abs(s.c) : ''})\\,y$ with $y(0)=${1 - s.t}$, $y'(0)=${s.t}$. We write $y=P(x)\\,e^{${s.c > 0 ? '' : '-'}x^2/2}$. ${d < 0 ? 'The series for $P$ does not break off.' : `The series for $P$ breaks off, and $y=${formula(s)}$.`}`; }
  if (mode === 'integral') { const [p, q] = s.w; return `$p=${frac(p)}$, $q=${frac(q)}$, $p+q=${frac(p + q)}$. ${elementary(s.w) ? `${whole(p) ? '$p$' : whole(q) ? '$q$' : '$p+q$'} is a whole number, so the integral is elementary.` : 'None of the three is a whole number, so the integral is not elementary.'}`; }
  const e = shape(s); return `The angles are $\\frac\\pi{${s.l}},\\frac\\pi{${s.m}},\\frac\\pi{${s.n}}$, and $\\frac1{${s.l}}+\\frac1{${s.m}}+\\frac1{${s.n}}${e ? '\\approx' : '='}${e ? total(s).toFixed(3) : 1}$. Such a triangle lies ${WHERE[/** @type {1} */ (e)]}. The group ${e > 0 ? `has $${size(s)}$ elements` : 'is infinite'}.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  loops: [
    {
      goal: 'Find a $\\lambda$ whose group has exactly $5$ elements.',
      check: (s) => order(s) === 5 || `the group has $${order(s)}$ ${order(s) === 1 ? 'element' : 'elements'}.`,
      why: 'In lowest terms $\\lambda$ has the denominator $5$. Then $w=z^\\lambda$ is a root of the equation $w^5=z^a$, where $a$ is the numerator in lowest terms.',
      hint: 'Which denominator makes $5\\lambda$ a whole number?',
    },
    {
      goal: 'Take $b=12$ and make a group with only $3$ elements.',
      check: (s) => (s.b !== 12 ? '$b$ is not $12$.' : order(s) === 3 || `the group has $${order(s)}$ elements.`),
      why: '$\\tfrac4{12}=\\tfrac13$ and $\\tfrac8{12}=\\tfrac23$. Only the denominator in lowest terms counts.',
      hint: '$\\tfrac a{12}$ must be equal to a third or two thirds.',
    },
    {
      goal: 'Choose a fraction for which the factor is never $1$ again after the start.',
      impossible: true,
      check: (s) => `after $${order(s)}$ ${order(s) === 1 ? 'round' : 'rounds'} the factor is $1$ again.`,
      why: 'After $b$ rounds the factor is $e^{2\\pi ia}=1$. Only an irrational $\\lambda$ never comes back. Then the group of the walk is infinite.',
    },
  ],
  series: [
    {
      goal: 'Find a solution with a formula that tends to $0$ on both sides.',
      check: (s) => (degree(s) < 0 ? 'the series for $P$ does not break off.' : s.c < 0 || 'this solution grows without a bound.'),
      why: 'For $c=-1,-3,-5,\\dots$ one of the two starts gives a polynomial times $e^{-x^2/2}$. In physics these are the states of a vibrating particle.',
      hint: 'Try the odd negative numbers, with both starts.',
    },
    {
      goal: 'Take $c\\gt0$, and find a formula for a solution with $y(0)=0$.',
      check: (s) => (s.c <= 0 ? '$c$ is not positive.' : !s.t ? '$y(0)$ is $1$.' : degree(s) >= 0 || 'the series for $P$ does not break off.'),
      why: 'For $c=3$ it is $x\\,e^{x^2/2}$, and for $c=7$ the polynomial has the degree $3$.',
      hint: 'Differentiate $x\\,e^{x^2/2}$ twice.',
    },
    {
      goal: 'Find such a formula for an even number $c$.',
      impossible: true,
      check: (s) => (s.c % 2 ? '$c$ is not even.' : 'the series for $P$ does not break off.'),
      why: 'The coefficient $a_{k+2}$ is $a_k$ times $|c|-1-2k$, up to a sign and a positive factor. For an even $c$ this is odd, so never $0$. In fact there is no formula of any other kind either.',
    },
  ],
  integral: [
    {
      goal: 'Make the integral elementary, although neither $p$ nor $q$ is a whole number.',
      check: ({ w }) => (whole(w[0]) || whole(w[1]) ? `$${whole(w[0]) ? 'p' : 'q'}$ is a whole number.` : elementary(w) || '$p+q$ is not a whole number.'),
      why: 'If $p+q$ is a whole number, then $u=\\frac{1-x}x$ helps: the integrand becomes a power of $u$ times a rational function.',
      hint: 'The third kind of yellow line in the figure runs downwards.',
    },
    {
      goal: 'Take $p=q$ and make the integral not elementary.',
      check: ({ w }) => (w[0] !== w[1] ? '$p$ and $q$ are different.' : !elementary(w) || 'the integral is elementary.'),
      why: 'For example $\\int\\sqrt[4]{x(1-x)}\\,dx$ cannot be written with elementary functions, although $\\int\\sqrt{x(1-x)}\\,dx$ can.',
      hint: '$2p$ must not be a whole number.',
    },
    {
      goal: 'Let $p$ and $q$ be odd multiples of $\\tfrac12$, and make the integral not elementary.',
      impossible: true,
      check: ({ w }) => (w.some((v) => whole(v) || !whole(2 * v)) ? '$p$ and $q$ are not both odd multiples of $\\tfrac12$.' : 'the integral is elementary.'),
      why: 'The sum of two odd multiples of $\\tfrac12$ is a whole number.',
    },
  ],
  triangle: [
    {
      goal: 'Make a group with $60$ elements.',
      check: (s) => size(s) === 60 || (shape(s) > 0 ? `the group has $${size(s)}$ elements.` : 'the group is infinite.'),
      why: 'The numbers are $2$, $3$, $5$ in some order. This is the group of the rotations of the icosahedron.',
      hint: 'The sum must be only a little larger than $1$.',
    },
    {
      goal: 'Make a triangle in the plane with three different angles.',
      check: (s) => (shape(s) ? `the triangle lies ${WHERE[/** @type {1} */ (shape(s))]}.` : new Set([s.l, s.m, s.n]).size === 3 || 'two angles are equal.'),
      why: '$\\tfrac12+\\tfrac13+\\tfrac16=1$. The group is infinite: with its mirror images the triangle covers the whole plane.',
      hint: 'Two of the angles are $\\frac\\pi2$ and $\\frac\\pi3$.',
    },
    {
      goal: 'Make a finite group with $l$, $m$ and $n$ all at least $3$.',
      impossible: true,
      check: (s) => (Math.min(s.l, s.m, s.n) < 3 ? 'one of the numbers is $2$.' : 'the group is infinite.'),
      why: 'Then the sum is at most $\\tfrac13+\\tfrac13+\\tfrac13=1$. On a sphere it must be larger than $1$.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
/** The parts of a line of points with y within bounds, cut at the bounds. @param {V[]} zs @param {number} lo @param {number} hi @returns {V[][]} */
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
  /** @param {string} id @param {number} c @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, c, at, color, size) => strokes.push({ id, chart: c, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(c, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** @param {string} id @param {number} c @param {V[][]} list @param {string} css */
  const pieces = (id, c, list, css) => strokes.push({ id, chart: c, css, d: list.map((zs) => zs.map((z, i) => { const p = px(c, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')).join('') });
  const wash = (/** @type {string} */ color, by = 26) => `fill:color-mix(in srgb, var(--${color}) ${by}%, transparent);stroke:var(--${color});stroke-width:1.8;stroke-linejoin:round`;
  const flat = 'stroke:var(--blue);stroke-width:2.2;stroke-dasharray:6 5', bold = 'stroke:var(--yellow);stroke-width:3;stroke-linejoin:round;stroke-linecap:round';
  if (mode === 'loops') {
    const spot = (/** @type {number} */ k) => /** @type {V} */ ([Math.cos(2 * Math.PI * part(s, k)), Math.sin(2 * Math.PI * part(s, k))]), upTo = Array.from({ length: s.k + 1 }, (_, k) => k), N = order(s);
    pieces('circle', 0, [range(120).map((u) => [Math.cos(2 * Math.PI * u), Math.sin(2 * Math.PI * u)])], 'stroke:var(--mute);stroke-width:1.6'); pieces('jumps', 0, [upTo.map(spot)], 'stroke:var(--blue);stroke-width:1.6');
    dots('all', 0, Array.from({ length: N }, (_, k) => spot(k)), 'mute', 8); dots('seen', 0, upTo.map(spot), 'yellow', 11); dots('now', 0, [spot(s.k)], 'pink', 14);
    dots('turns', 1, upTo.map((k) => [k, part(s, k)]), 'yellow', 9); dots('last', 1, [[s.k, part(s, s.k)]], 'pink', 12);
  } else if (mode === 'series') {
    pieces('zero', 0, [[[-3, 0], [3, 0]]], 'stroke:var(--mute);stroke-width:1.2'); pieces('solution', 0, within(range(240).map((u) => /** @type {V} */ ([6 * u - 3, solution(s, 6 * u - 3)])), -3, 3), bold);
    const a = coefficients(s, 13), d = degree(s); pieces('level', 1, [[[-0.7, 0], [12.7, 0]]], 'stroke:var(--mute);stroke-width:1.2');
    pieces('sticks', 1, a.flatMap((v, k) => (v ? [[/** @type {V} */ ([k, 0]), /** @type {V} */ ([k, v])]] : [])), 'stroke:var(--blue);stroke-width:4'); dots('terms', 1, a.flatMap((v, k) => (k % 2 === s.t && (d < 0 || k <= d) ? [/** @type {V} */ ([k, v])] : [])), 'yellow', 9);
    dots('gone', 1, a.flatMap((v, k) => (k % 2 === s.t && d >= 0 && k > d ? [/** @type {V} */ ([k, 0])] : [])), 'pink', 7);
  } else if (mode === 'integral') {
    const lo = -1, hi = 1.75, [p, q] = s.w;
    /** @type {V[][]} */ const lines = [];
    for (const v of [0, 1]) lines.push([[v, lo], [v, hi]], [[lo, v], [hi, v]]);
    for (const v of [-1, 0, 1, 2, 3]) { const a = Math.max(lo, v - hi), b = Math.min(hi, v - lo); lines.push([[a, v - a], [b, v - b]]); }
    lines.forEach((l, i) => curve(`good${i}`, 0, l, 'stroke:var(--yellow);stroke-width:1.8')); mark('w', '(p, q)', 'pink', 0, [s.w]);
    const f = (/** @type {number} */ x) => x ** p * (1 - x) ** q, xs = range(300).slice(1, -1), top = xs.map((x) => /** @type {V} */ ([x, Math.min(3, f(x))]));
    pieces('area', 1, [[[0, 0], [0, p < 0 ? 3 : p ? 0 : 1], ...top, [1, q < 0 ? 3 : q ? 0 : 1], [1, 0]]], 'stroke:none;fill:color-mix(in srgb, var(--blue) 26%, transparent)'); pieces('function', 1, within(xs.map((x) => /** @type {V} */ ([x, f(x)])), 0, 3), bold);
  } else {
    const T = triangle(s), turn = (/** @type {V} */ [x, y], /** @type {number} */ k, /** @type {boolean} */ flip) => { const a = (2 * Math.PI * k) / s.l, v = flip ? -y : y; return /** @type {V} */ ([x * Math.cos(a) - v * Math.sin(a), x * Math.sin(a) + v * Math.cos(a)]); };
    pieces('mirrors', 0, Array.from({ length: 2 * s.l }, (_, k) => T.concat([T[0]]).map((z) => turn(z, Math.floor(k / 2), k % 2 === 1))), 'fill:none;stroke:var(--mute);stroke-width:1.2;stroke-linejoin:round'); pieces('triangle', 0, [T.concat([T[0]])], wash('pink'));
    let y = 0;
    /** @type {[string, number, string][]} */ const bars = [['l', s.l, 'yellow'], ['m', s.m, 'blue'], ['n', s.n, 'green']];
    for (const [id, v, color] of bars) { pieces(`b${id}`, 1, [[[0.6, y], [1.4, y], [1.4, y + 1 / v], [0.6, y + 1 / v], [0.6, y]]], wash(color)); mark(`n${id}`, `1/${v}`, 'ink', 1, [[1.42, y + 0.5 / v]], 'right'); y += 1 / v; }
    curve('one', 1, [[0, 1], [2, 1]], flat, false);
  }
  const out = fig.finish();
  if (mode === 'loops' || mode === 'triangle') { const c = out.charts[0]; c.spines = []; c.ticks = []; c.tickLabels = []; } // pictures, not plots: no axes
  if (mode === 'triangle') { const c = out.charts[1]; c.ticks = c.ticks.filter(([p, q]) => p[1] === q[1]); c.tickLabels = c.tickLabels.filter((t) => t.axis === 'y'); }
  return out;
}
