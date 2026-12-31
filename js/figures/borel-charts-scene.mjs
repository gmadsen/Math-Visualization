// ABOUTME: The charts of the page on linear algebraic groups as data: four modes (matrix, orbit, flags, roots), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (borel-charts.mjs) uses the same call. Unit tests:
// scripts/test-borel-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'matrix' | 'orbit' | 'flags' | 'roots'} Mode */
/**
 * @typedef {object} State
 * @property {V} u  matrix: the first column, the image of (1, 0)
 * @property {V} v  matrix: the second column, the image of (0, 1)
 * @property {V} z  orbit: the start point
 * @property {number} a  orbit: the exponent at x
 * @property {number} b  orbit: the exponent at y
 * @property {V} q  flags: the point of the second flag
 * @property {V} r  flags: a second point on its line
 * @property {number} g  roots: the angle between α and β in degrees
 * @property {number} l  roots: the place of the squared length of β in the list SQUARES
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const same = (/** @type {V} */ p, /** @type {V} */ q) => p[0] === q[0] && p[1] === q[1];
export const det = (/** @type {V} */ p, /** @type {V} */ q) => p[0] * q[1] - p[1] * q[0];
/** The real lines through 0 that the matrix with the columns u, v keeps, as directions, or 'all'. @param {State} s @returns {V[] | 'all'} */
export function fixed({ u, v }) {
  const [a, c] = u, [b, d] = v, D = (a - d) ** 2 + 4 * b * c;
  if (!b && !c && a === d) return 'all';
  if (D < 0) return [];
  return (D ? [1, -1] : [0]).map((e) => { const m = (a + d + e * Math.sqrt(D)) / 2, w = /** @type {V} */ (Math.abs(b) + Math.abs(a - m) > 1e-9 ? [b, m - a] : [m - d, c]), n = Math.hypot(...w); return /** @type {V} */ ([w[0] / n, w[1] / n]); });
}
/** What the orbit of z under t·(x, y) = (t^a x, t^b y) is, with the one point that its closure may add. @param {State} s @returns {{ point: boolean, add: V | null }} */
export function orbit({ z, a, b }) {
  const w = [z[0] ? a : 0, z[1] ? b : 0], one = (/** @type {number} */ e, /** @type {number} */ x) => (e ? 0 : x);
  if (!w[0] && !w[1]) return { point: true, add: null };
  return { point: false, add: w[0] * w[1] < 0 ? null : [one(w[0], z[0]), one(w[1], z[1])] };
}
export const P = /** @type {V} */ ([0, 0]);
/** How the flag (q, line qr) lies to the flag (P, x-axis). @param {State} s */
export function flags({ q, r }) {
  const at = same(q, P), line = q[1] === 0 && r[1] === 0, on = q[1] === 0, through = det(q, r) === 0;
  return { at, line, on, through, dim: at ? (line ? 0 : 1) : line ? 1 : on || through ? 2 : 3 };
}
export const SQUARES = [1, 1.5, 2, 2.5, 3];
/** The two numbers 2(α,β)/(α,α) and 2(α,β)/(β,β) for |α| = 1. @param {State} s @returns {V} */
export function pair({ g, l }) { const c = Math.cos((g * Math.PI) / 180), n = Math.sqrt(SQUARES[l]), tidy = (/** @type {number} */ x) => (Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) + 0 : x); return [tidy(2 * c * n), tidy((2 * c) / n)]; }
export const whole = (/** @type {State} */ s) => pair(s).every(Number.isInteger);
export const beta = (/** @type {State} */ { g, l }) => /** @type {V} */ ([Math.sqrt(SQUARES[l]) * Math.cos((g * Math.PI) / 180), Math.sqrt(SQUARES[l]) * Math.sin((g * Math.PI) / 180)]);
/** The reflection of x in the line perpendicular to m. @param {V} m @param {V} x @returns {V} */
export const mirror = (m, x) => { const k = (2 * (m[0] * x[0] + m[1] * x[1])) / (m[0] * m[0] + m[1] * m[1]); return [x[0] - k * m[0], x[1] - k * m[1]]; };
/** All vectors that the reflections make from α and β. @param {State} s @returns {V[]} */
export function system(s) {
  const all = [/** @type {V} */ ([1, 0]), beta(s)], has = (/** @type {V} */ x) => all.some((y) => Math.hypot(x[0] - y[0], x[1] - y[1]) < 1e-6);
  if (has([1, 0]) && Math.hypot(all[0][0] - all[1][0], all[0][1] - all[1][1]) < 1e-6) all.pop();
  for (let i = 0; i < all.length && all.length < 60; i++) for (let j = 0; j <= i; j++) for (const x of [mirror(all[i], all[j]), mirror(all[j], all[i])]) if (!has(x)) all.push(x);
  return all;
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  matrix: [{ x: [-3.5, 3.5], y: [-3.5, 3.5], square: true, title: '' }],
  orbit: [{ x: [-3, 3], y: [-3, 3], square: true, title: '' }],
  flags: [{ x: [-5.4, 5.4], y: [-5.4, 5.4], square: true, title: '' }],
  roots: [{ x: [-2.2, 2.2], y: [-2.2, 2.2], square: true, title: '' }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [420, 400];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  matrix: [{ id: 'n-u', chart: 0, bare: true }, { id: 'n-v', chart: 0, bare: true }, { id: 'u', name: 'the first column u', chart: 0 }, { id: 'v', name: 'the second column v', chart: 0 }], orbit: [{ id: 'z', name: 'the start point z', chart: 0 }],
  flags: [{ id: 'n-p', chart: 0, bare: true }, { id: 'n-q', chart: 0, bare: true }, { id: 'q', name: 'the point q', chart: 0 }, { id: 'r', name: 'a second point on the line m', chart: 0 }],
  roots: [{ id: 'n-a', chart: 0, bare: true }, { id: 'n-b', chart: 0, bare: true }, { id: 'b', name: 'the end of β', chart: 0 }],
};
/** @typedef {{ key: 'a' | 'b', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = { matrix: [], orbit: [{ key: 'a', label: 'exponent a', min: -3, max: 3, step: 1, digits: 0 }, { key: 'b', label: 'exponent b', min: -3, max: 3, step: 1, digits: 0 }], flags: [], roots: [] };
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ u: [2, 1], v: [1, 2], z: [1, 1], a: 0, b: 1, q: [-2, 3], r: [3, 1], g: 75, l: 1 });
/** The state after a slider moved. @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v)) + 0;
/** The nearest point with integer coordinates in a box, or with halves. @param {V} z @param {number} x @param {number} y @param {number} [k] @returns {V} */
const snap = (z, x, y, k = 1) => [clamp(Math.round(z[0] * k) / k, -x, x), clamp(Math.round(z[1] * k) / k, -y, y)];
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'matrix') { const w = snap(z, 3, 3); return id === 'u' || id === 'v' ? (same(w, P) ? s : { ...s, [id]: w }) : s; }
  if (mode === 'orbit') return id === 'z' ? { ...s, z: snap(z, 2, 2, 2) } : s;
  if (mode === 'flags') { const w = snap(z, 5, 4); return (id === 'q' && !same(w, s.r)) || (id === 'r' && !same(w, s.q)) ? { ...s, [id]: w } : s; }
  if (id !== 'b') return s;
  const n = z[0] * z[0] + z[1] * z[1], g = Math.round((Math.atan2(z[1], z[0]) * 12) / Math.PI) * 15;
  return { ...s, g: ((g % 360) + 360) % 360, l: SQUARES.reduce((k, v, i) => (Math.abs(Math.sqrt(v) - Math.sqrt(n)) < Math.abs(Math.sqrt(SQUARES[k]) - Math.sqrt(n)) ? i : k), 0) };
}
/** The state after `by` steps right and `up` steps up with the arrow keys. A place that is taken is jumped over. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'orbit') return moved(mode, s, id, [s.z[0] + by / 2, s.z[1] + up / 2]);
  if (mode === 'roots') return id === 'b' ? { ...s, g: (s.g - 15 * by + 720) % 360, l: clamp(s.l + up, 0, SQUARES.length - 1) } : s;
  if (id !== 'u' && id !== 'v' && id !== 'q' && id !== 'r') return s;
  const p = s[id], t = moved(mode, s, id, [p[0] + by, p[1] + up]);
  return t === s ? moved(mode, s, id, [p[0] + 2 * by, p[1] + 2 * up]) : t;
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const xy = (/** @type {V} */ z) => `(${z[0]},${z[1]})`, num = (/** @type {number} */ v) => (Number.isInteger(v) ? String(v) : v.toFixed(2));
const LINES = ['no line is kept', 'exactly one line is kept', 'exactly two lines are kept'];
const kept = (/** @type {State} */ s) => { const f = fixed(s); return f === 'all' ? 'all lines are kept' : LINES[f.length]; };
/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'matrix' ? `u = ${xy(s.u)}, v = ${xy(s.v)}` : mode === 'orbit' ? `z = ${xy(s.z)}` : mode === 'flags' ? `q = ${xy(s.q)}, the line m goes through ${xy(s.r)}` : `angle ${s.g > 180 ? 360 - s.g : s.g} degrees, squared length ${SQUARES[s.l]}`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'matrix') { const D = det(s.u, s.v); return D ? `$\\det g=${D}$, and ${kept(s)}.` : '$\\det g=0$, so $g$ has no inverse.'; }
  if (mode === 'orbit') { const o = orbit(s); return `The orbit of $${xy(s.z)}$ ${o.point ? 'is a single point' : o.add ? `is a curve. Its closure has one more point, $${xy(o.add)}$` : 'is a curve, and it is closed'}.`; }
  if (mode === 'flags') { const f = flags(s); return `$q${f.at ? '=' : '\\ne '}p$, $m${f.line ? '=' : '\\ne'}\\ell$, $q$ is ${f.on ? '' : 'not '}on $\\ell$, $p$ is ${f.through ? '' : 'not '}on $m$. Dimension $${f.dim}$.`; }
  const [m, n] = pair(s); return `Angle $${s.g > 180 ? 360 - s.g : s.g}$ degrees. The two numbers are $${num(m)}$ and $${num(n)}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @param {number} k @returns {Goal['check']} */
const keeps = (k) => (s) => { const f = fixed(s); return !det(s.u, s.v) ? 'this matrix has no inverse.' : (f !== 'all' && f.length === k) || `${kept(s)}.`; };
const line = (/** @type {State} */ s) => s.g % 180 === 0, INT = 'the two numbers are not both integers.';
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  matrix: [
    {
      goal: 'Find an invertible $g$ that keeps exactly one line.',
      check: keeps(1),
      why: 'Then $g$ has only one eigenvalue $\\lambda$, but it is not $\\lambda$ times the identity. So $g$ cannot be made diagonal. Its semisimple part is $\\lambda$ times the identity.',
      hint: 'Leave $u$ on the $x$-axis, and choose $v$ so that both eigenvalues are equal.',
    },
    {
      goal: 'Find an invertible $g$ that keeps no real line.',
      check: keeps(0),
      why: 'The eigenvalues are not real. Over the complex numbers $g$ keeps two lines, so it is semisimple.',
      hint: 'Think of a rotation.',
    },
    {
      goal: 'Find a $g$ that keeps at least three lines, but not all of them.',
      impossible: true,
      check: (s) => String(keeps(3)(s)),
      why: 'Take vectors $x,y$ on two of the lines. A third line contains some $x+cy$ with $c\\ne0$. If it is kept, the two eigenvalues are equal, and then $g$ keeps every line.',
    },
  ],
  orbit: [
    {
      goal: 'Find an orbit that is a curve and is closed, so that its closure has no other point.',
      check: (s) => { const o = orbit(s); return o.point ? 'the orbit is a single point.' : !o.add || `the closure also contains $${xy(o.add)}$.`; },
      why: 'With exponents of opposite signs, the orbit is a curve like $xy=1$. One coordinate goes to infinity when the other one goes to $0$.',
      hint: 'Choose exponents of opposite signs.',
    },
    {
      goal: 'Find an orbit that is a curve whose closure also contains $(0,0)$.',
      check: (s) => { const o = orbit(s); return o.point ? 'the orbit is a single point.' : !o.add ? 'the orbit is closed.' : same(o.add, P) || `the additional point is $${xy(o.add)}$.`; },
      why: 'Both coordinates go to $0$ together. The added point is an orbit of its own, of a smaller dimension.',
      hint: 'Let both coordinates get small together.',
    },
    {
      goal: 'Find an orbit whose closure has two additional points.',
      impossible: true,
      check: (s) => { const o = orbit(s); return o.point ? 'the orbit is a single point.' : o.add ? 'there is only one additional point.' : 'the orbit is closed.'; },
      why: 'New points can only appear for $t\\to0$ and for $t\\to\\infty$. If a power $t^a$ with $a\\ne0$ stays bounded at one of these ends, it does not at the other one.',
    },
  ],
  flags: [
    {
      goal: 'Let $m=\\ell$, but $q\\ne p$.',
      check: (s) => { const f = flags(s); return !f.line ? '$m$ is not the line $\\ell$.' : !f.at || '$q=p$.'; },
      why: 'Only the point can still move, along $\\ell$. So these flags have the dimension $1$.',
      hint: 'Put both points of $m$ on the blue line.',
    },
    {
      goal: 'Let $m$ go through $p$, with $q$ not on $\\ell$.',
      check: (s) => { const f = flags(s); return !f.through ? '$m$ does not go through $p$.' : !f.on || '$q$ is on $\\ell$.'; },
      why: 'You can choose $q$ freely outside of $\\ell$. This gives two dimensions. Then $m$ is the line through $p$ and $q$.',
      hint: 'First choose $q$. Then $p$ decides where $m$ must go.',
    },
    {
      goal: 'Let $q$ be on $\\ell$ and $p$ be on $m$, with $q\\ne p$ and $m\\ne\\ell$.',
      impossible: true,
      check: (s) => { const f = flags(s); return f.at ? '$q=p$.' : f.line ? '$m=\\ell$.' : !f.on ? '$q$ is not on $\\ell$.' : '$p$ is not on $m$.'; },
      why: 'Both lines would go through the two points $p$ and $q$. So there are only six types, as many as permutations of three things.',
    },
  ],
  roots: [
    {
      goal: 'Get two integers, with $\\beta$ as long as $\\alpha$ and neither parallel nor perpendicular to it.',
      check: (s) => (line(s) ? '$\\beta$ is parallel to $\\alpha$.' : s.g % 90 === 0 ? '$\\beta$ is perpendicular to $\\alpha$.' : s.l ? 'the lengths are different.' : whole(s) || INT),
      why: 'The angle is $60$ or $120$ degrees. The reflections give six vectors. This is the root system $A_2$ of $SL_3$.',
      hint: 'Both numbers are $2\\cos\\theta$ for the angle $\\theta$.',
    },
    {
      goal: 'Get two integers whose product is $3$.',
      check: (s) => { const [m, n] = pair(s); return !whole(s) ? INT : m * n === 3 || `the product is $${m * n}$.`; },
      why: 'The angle is $30$ or $150$ degrees, and the squared lengths have the ratio $3$. The reflections give twelve vectors. This is the root system $G_2$.',
      hint: 'The product is $4\\cos^2\\theta$. For which angle is it $3$?',
    },
    {
      goal: 'Get two integers at an angle of $75$ degrees.',
      impossible: true,
      check: (s) => (s.g === 75 || s.g === 285 ? INT : 'the angle is not $75$ degrees.'),
      why: 'The product would be $4\\cos^2\\theta\\approx0.27$, and this is not an integer. The product must be $0$, $1$, $2$, $3$ or $4$, and this leaves few angles.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TITLES = { matrix: 'the columns of g and the lines it keeps', orbit: 'the orbit of z', flags: 'two flags', roots: 'two vectors and their reflections' };
/** The part of the line through two points with |x|, |y| ≤ r. @param {V} p @param {V} q @param {number} r @returns {[V, V]} */
function across(p, q, r) { const e = [q[0] - p[0], q[1] - p[1]]; let lo = -Infinity, hi = Infinity; for (const i of [0, 1]) if (e[i]) { const u = (-r - p[i]) / e[i], v = (r - p[i]) / e[i]; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); } return [[p[0] + lo * e[0], p[1] + lo * e[1]], [p[0] + hi * e[0], p[1] + hi * e[1]]]; }
/** The greatest common divisor. @param {number} m @param {number} n @returns {number} */
const gcd = (m, n) => (n ? gcd(n, m % n) : Math.abs(m));
/**
 * The real points of the orbit over the complex numbers, in the square with half side r, as two branches. If g divides both
 * exponents, then t^g takes every value other than 0, so t^g = u runs through the real numbers u > 0 and u < 0. The exponent
 * of a coordinate 0 plays no part.
 * @param {State} s @param {number} r @returns {V[][]}
 */
export function branches({ z, a: m, b: n }, r) {
  const g = gcd(z[0] ? m : 0, z[1] ? n : 0) || 1, a = z[0] ? m / g : 0, b = z[1] ? n / g : 0;
  return [1, -1].map((sign) => {
    const out = /** @type {V[]} */ ([]);
    for (let k = -400; k <= 400; k++) { const t = Math.exp(k / 60), p = /** @type {V} */ ([z[0] * sign ** a * t ** a, z[1] * sign ** b * t ** b]); if (Math.abs(p[0]) <= r && Math.abs(p[1]) <= r) out.push(p); }
    return out;
  });
}
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode].map((c) => ({ ...c, title: TITLES[mode] })), w, h, measure), { curve, mark, strokes, px } = fig;
  const DASH = ';stroke-dasharray:5 4';
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const spots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  /** Many separate lines as one stroke. @param {string} id @param {[V, V][]} pairs @param {string} css */
  const lines = (id, pairs, css) => strokes.push({ id, chart: 0, css, d: pairs.map(([a, b]) => { const p = px(0, a), q = px(0, b); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  /** Closed polygons as one stroke. @param {string} id @param {V[][]} all @param {string} css */
  const loops = (id, all, css) => strokes.push({ id, chart: 0, css, d: all.filter((zs) => zs.length > 2).map((zs) => `${zs.map((z, i) => { const p = px(0, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')}Z`).join('') });
  /** An arrow from 0 to z. @param {string} id @param {V} z @param {string} color @param {number} width */
  const arrow = (id, z, color, width, gap = 0) => {
    const o = px(0, P), q = px(0, z), n = Math.hypot(q[0] - o[0], q[1] - o[1]), e = [(q[0] - o[0]) / n, (q[1] - o[1]) / n], p = [q[0] - gap * e[0], q[1] - gap * e[1]], k = 4 + 2 * width, m = [p[0] - k * 1.6 * e[0], p[1] - k * 1.6 * e[1]], f = (/** @type {number} */ x) => x.toFixed(1);
    strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${width}`, d: `M${f(o[0])},${f(o[1])}L${f(m[0])},${f(m[1])}` });
    strokes.push({ id: `${id}-head`, chart: 0, css: `stroke:none;fill:var(--${color})`, d: `M${f(p[0])},${f(p[1])}L${f(m[0] - (k / 1.6) * e[1])},${f(m[1] + (k / 1.6) * e[0])}L${f(m[0] + (k / 1.6) * e[1])},${f(m[1] - (k / 1.6) * e[0])}Z` });
  };
  /** The segments that a name must not touch, and the names. @type {[V, V][]} */
  const walls = [], names = /** @type {{ id: string, text: string, color: string, at: V }[]} */ ([]);
  const wall = (/** @type {V} */ a, /** @type {V} */ b) => { walls.push([px(0, a), px(0, b)]); };
  const net = (/** @type {number} */ x, /** @type {number} */ y, k = 1) => { const all = /** @type {V[]} */ ([]); for (let i = -x * k; i <= x * k; i++) for (let j = -y * k; j <= y * k; j++) all.push([i / k, j / k]); spots('net', all, 'line', 3); };
  const axes = (/** @type {number} */ r) => lines('axes', [[[-r, 0], [r, 0]], [[0, -r], [0, r]]], 'stroke:var(--line);stroke-width:1');
  if (mode === 'matrix') {
    axes(3.5); net(3, 3); const f = det(s.u, s.v) ? fixed(s) : [];
    if (f === 'all') lines('kept', [0, 1, 2, 3, 4, 5, 6, 7].map((k) => across(P, [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)], 3.5)), 'stroke:var(--green);stroke-width:1.5'); else lines('kept', f.map((w) => across(P, w, 3.5)), 'stroke:var(--green);stroke-width:2.5');
    arrow('au', s.u, 'yellow', 3, 7); arrow('av', s.v, 'pink', 3, 7); mark('u', '', 'yellow', 0, [s.u]); mark('v', '', 'pink', 0, [s.v]);
    wall(P, s.u); wall(P, s.v); if (f !== 'all') f.forEach((w) => wall(...across(P, w, 3.5)));
    if (same(s.u, s.v)) names.push({ id: 'n-u', text: 'u = v', color: 'yellow', at: s.u }); else names.push({ id: 'n-u', text: 'u', color: 'yellow', at: s.u }, { id: 'n-v', text: 'v', color: 'pink', at: s.v });
  } else if (mode === 'orbit') {
    axes(3); net(2, 2, 2); const o = orbit(s);
    if (!o.point) branches(s, 3).forEach((zs, i) => { if (zs.length > 1) curve(`orbit${i}`, 0, zs, 'stroke:var(--green);stroke-width:3'); });
    if (o.add) { const p = px(0, o.add), R = 6; strokes.push({ id: 'add', chart: 0, css: 'stroke:var(--pink);stroke-width:2.5;fill:var(--panel)', d: `M${(p[0] - R).toFixed(1)},${p[1].toFixed(1)}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0Z` }); }
    mark('z', 'z', 'yellow', 0, [s.z]);
  } else if (mode === 'flags') {
    net(5, 4); curve('l', 0, [[-5.4, 0], [5.4, 0]], 'stroke:var(--blue);stroke-width:3'); curve('m', 0, across(s.q, s.r, 5.4), `stroke:var(--green);stroke-width:3${flags(s).line ? ';stroke-dasharray:8 8' : ''}`);
    spots('p', [P], 'blue', 13); mark('r', '', 'green', 0, [s.r]); mark('q', '', 'yellow', 0, [s.q]);
    wall([-5.4, 0], [5.4, 0]); wall(...across(s.q, s.r, 5.4)); wall(s.r, s.r);
    if (same(s.q, P)) names.push({ id: 'n-q', text: 'p = q', color: 'yellow', at: P }); else names.push({ id: 'n-p', text: 'p', color: 'blue', at: P }, { id: 'n-q', text: 'q', color: 'yellow', at: s.q });
  } else {
    const b = beta(s), A = /** @type {V} */ ([1, 0]);
    lines('mirror', [[[0, -2.1], [0, 2.1]], across(P, [-b[1], b[0]], 2.1)], `stroke:var(--mute);stroke-width:1${DASH}`);
    if (whole(s)) system(s).slice(line(s) ? 1 : 2).forEach((z, i) => arrow(`x${i}`, z, 'green', 2)); else { arrow('x0', mirror(A, b), 'mute', 2); arrow('x1', mirror(b, A), 'mute', 2); }
    arrow('aa', A, 'blue', 3); if (!line(s) || s.g || s.l) arrow('ab', b, 'yellow', 3, 7); mark('b', '', 'yellow', 0, [b]);
    wall([0, -2.1], [0, 2.1]); wall(...across(P, [-b[1], b[0]], 2.1)); wall(P, A); wall(P, b); if (whole(s)) system(s).forEach((z) => wall(P, z)); else { wall(P, mirror(A, b)); wall(P, mirror(b, A)); }
    names.push({ id: 'n-b', text: 'β', color: 'yellow', at: b }); if (!line(s) || s.g) names.push({ id: 'n-a', text: 'α', color: 'blue', at: A });
  }
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t) => /** @type {[number, number]} */ ([8 * t.length, 17]));
  /** How far a point is from a segment. @param {V} z @param {[V, V]} ab */
  const far = (z, [a, b]) => { const e = [b[0] - a[0], b[1] - a[1]], n = e[0] * e[0] + e[1] * e[1], t = n ? clamp(((z[0] - a[0]) * e[0] + (z[1] - a[1]) * e[1]) / n, 0, 1) : 0; return Math.hypot(z[0] - a[0] - t * e[0], z[1] - a[1] - t * e[1]); };
  // Each name goes to the free place near its point that is farthest from all lines, points and earlier names.
  for (const { id, text, color, at } of names) {
    const c = px(0, at), [a, b] = size(text, 14), others = names.filter((n) => n.id !== id).map((n) => px(0, n.at)), done = out.labels.filter((l) => l.text); let best = /** @type {V} */ ([0, 0]), most = -Infinity;
    for (let k = 0; k < 24; k++) for (const d of [17, 21]) {
      const z = /** @type {V} */ ([c[0] + (d + a / 4) * Math.cos((k * Math.PI) / 12), c[1] + d * Math.sin((k * Math.PI) / 12)]); if (z[0] - a / 2 < 1 || z[0] + a / 2 > w - 1 || z[1] - b / 2 < 24 || z[1] + b / 2 > h - 1) continue;
      const v = Math.min(...walls.map((x) => far(z, x)), ...others.map((x) => Math.hypot(z[0] - x[0], z[1] - x[1]) - 6), ...done.map((l) => Math.hypot(z[0] - l.cx, z[1] - l.cy) - 10)) - d / 8; if (v > most + 1e-9) { most = v; best = z; }
    }
    out.labels.push({ id, text, color, cx: best[0], cy: best[1], box: { x: best[0] - a / 2, y: best[1] - b / 2, w: a, h: b }, ok: true });
  }
  for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // pictures, not plots: no axes
  return out;
}
