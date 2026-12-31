// ABOUTME: The charts of the page on singularity theory as data: five modes (split, newton, valley, cup, turn), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (germ-charts.mjs) uses the same call. Unit tests:
// scripts/test-germ-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'split' | 'newton' | 'valley' | 'cup' | 'turn'} Mode */
/**
 * @typedef {object} State
 * @property {number} e  split: the size of the perturbation
 * @property {number} t  split: the level
 * @property {number} m  newton: the power of x
 * @property {number} n  newton: the power of y
 * @property {number} p  newton: the power of x in the additional term
 * @property {number} q  newton: the power of y in the additional term
 * @property {number} a  valley: the first control, the factor of x²/2
 * @property {number} b  valley: the second control, the factor of x
 * @property {number} x  valley: the place of the ball
 * @property {number} j  valley: how often the ball has jumped
 * @property {number} u  cup: the point, to the right
 * @property {number} v  cup: the point, upward
 * @property {number} k  turn: the number of the points
 * @property {number} s  turn: the turns of the level
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The real roots of x³+px+q in order; a double root is named once. @param {number} p @param {number} q */
export function cubic(p, q) {
  const d = -4 * p ** 3 - 27 * q * q;
  if (Math.abs(p) < 1e-12 && Math.abs(q) < 1e-12) return [0];
  if (Math.abs(d) < 1e-9) return [(3 * q) / p, (-3 * q) / (2 * p)].sort((x, y) => x - y);
  if (d > 0) { const r = 2 * Math.sqrt(-p / 3), f = Math.acos(Math.max(-1, Math.min(1, (3 * q) / (p * r)))) / 3; return [2, 1, 0].map((k) => r * Math.cos(f - (2 * Math.PI * k) / 3)).sort((x, y) => x - y); }
  const w = Math.sqrt(q * q / 4 + p ** 3 / 27), big = Math.cbrt(-q / 2 - (q < 0 ? -w : w)); return [big - p / (3 * big)];
}
/** What the level t of y²−x³+3ex looks like. @param {{ e: number, t: number }} s @returns {'cusp' | 'cross' | 'dot' | 'oval' | 'plain'} */
export function level({ e, t }) {
  if (e === 0 && t === 0) return 'cusp';
  if (e <= 0) return 'plain';
  const c = 2 * e ** 1.5; return Math.abs(t - c) < 1e-9 ? 'cross' : Math.abs(t + c) < 1e-9 ? 'dot' : Math.abs(t) < c ? 'oval' : 'plain';
}
/** The corners of the Newton polygon of x^m + y^n + x^p y^q, from the y axis to the x axis. @param {{ m: number, n: number, p: number, q: number }} s @returns {V[]} */
export function polygon({ m, n, p, q }) {
  if (p === 0) return [[0, Math.min(n, q)], [m, 0]];
  if (q === 0) return [[0, n], [Math.min(m, p), 0]];
  return p * n + q * m < m * n ? [[0, n], [p, q], [m, 0]] : [[0, n], [m, 0]];
}
/** The Milnor number by Kouchnirenko's formula, 2A − (the two ends) + 1. @param {{ m: number, n: number, p: number, q: number }} s */
export function milnor(s) {
  const c = polygon(s); let twice = 0; for (let i = 1; i < c.length; i++) twice += c[i][0] * c[i - 1][1] - c[i - 1][0] * c[i][1];
  return twice - c[0][1] - c[c.length - 1][0] + 1;
}
/** Its name in Arnold's list, or '' if it is not simple. @param {{ m: number, n: number, p: number, q: number }} s */
export function simple(s) {
  const mu = milnor(s), terms = [[s.m, 0], [0, s.n], [s.p, s.q]], order = Math.min(...terms.map(([x, y]) => x + y));
  if (mu === 0) return '';
  if (order === 2) return `A_{${mu}}`;
  if (order > 3) return '';
  const low = terms.filter(([x, y]) => x + y === 3), cube = new Set(low.map(String)).size === 1 && low[0][0] * low[0][1] === 0;
  return cube ? (mu <= 8 ? `E_${mu}` : '') : `D_{${mu}}`;
}
/** The height x⁴/4 + ax²/2 + bx. @param {{ a: number, b: number }} s @param {number} x */
export const height = ({ a, b }, x) => x ** 4 / 4 + (a * x * x) / 2 + b * x;
/** The bottoms of the valleys, from the left. @param {{ a: number, b: number }} s */
export function valleys({ a, b }) {
  const r = cubic(a, b); if (r.length === 3) return [r[0], r[2]];
  return r.length === 2 ? [b > 0 ? r[0] : r[1]] : r; // on the border one valley has just become flat
}
/** The state after the controls have moved in a straight line to a, b, while the ball stays in its valley as long as there is one. @param {State} s @param {number} a @param {number} b @returns {State} */
export function roll(s, a, b) {
  let { x, j } = s; const n = 200;
  for (let i = 1; i <= n; i++) {
    const c = { a: s.a + ((a - s.a) * i) / n, b: s.b + ((b - s.b) * i) / n }, v = valleys(c), next = v.length === 1 ? v[0] : x >= 0 ? v[1] : v[0];
    if (c.a < 0 && next * x < 0) j += 1;
    x = next;
  }
  return { ...s, a, b, x, j };
}
/** The way of the light over the wall point at the angle w (radians) to the point, from the line x = 0. @param {{ u: number, v: number }} s @param {number} w */
export const way = ({ u, v }, w) => Math.cos(w) + Math.hypot(u - Math.cos(w), v - Math.sin(w));
/** The angles of the wall points from which light reaches the point: there the way is stationary. @param {{ u: number, v: number }} s */
export function rays({ u, v }) {
  const f = (/** @type {number} */ w) => (u - Math.cos(w)) * Math.sin(2 * w) - (v - Math.sin(w)) * Math.cos(2 * w), n = 721, out = [];
  for (let i = 0; i < n; i++) {
    let lo = -Math.PI / 2 + (Math.PI * i) / n, hi = lo + Math.PI / n; const up = f(lo) > 0;
    if (f(hi) > 0 === up) continue;
    for (let k = 0; k < 50; k++) { const c = (lo + hi) / 2; if (f(c) > 0 === up) lo = c; else hi = c; }
    out.push((lo + hi) / 2);
  }
  return out;
}
/** The caustic: the point that the reflected rays near w touch. @param {number} w @returns {V} */
export const caustic = (w) => [Math.cos(w) - (Math.cos(w) * Math.cos(2 * w)) / 2, Math.sin(w) - (Math.cos(w) * Math.sin(2 * w)) / 2];
/** By how many places the points have moved on, counted without full rounds. @param {{ k: number, s: number }} s */
export const moves = ({ k, s }) => s % k;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  split: [{ x: [-2.7, 2.7], y: [-2.7, 2.7], square: true, title: 'the level in the plane', every: { x: 1, y: 1 } }, { x: [-2.7, 2.7], y: [-4, 4], title: 'values on the x axis', every: { x: 1, y: 2 } }],
  newton: [{ x: [0, 8], y: [0, 8], square: true, title: 'power of x across, of y up', every: { x: 1, y: 1 } }],
  valley: [{ x: [-2.6, 2.6], y: [-3.2, 1.4], title: 'the controls: b across, a up', every: { x: 1, y: 1 } }, { x: [-2.7, 2.7], y: [-7, 5], title: 'the landscape and the ball', every: { x: 1, y: 2 } }],
  cup: [{ x: [-1.15, 1.15], y: [-1.15, 1.15], square: true, title: 'the cup from above', every: { x: 0.5, y: 0.5 } }, { x: [-90, 90], y: [0, 3], title: 'angle across, way up', every: { x: 45, y: 1 } }],
  turn: [{ x: [-1.4, 1.4], y: [-1.4, 1.4], square: true, title: 'the level t', every: { x: 1, y: 1 } }, { x: [-1.4, 1.4], y: [-1.4, 1.4], square: true, title: 'the points of the fibre', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'newton' ? [420, 400] : [640, 360]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  split: [],
  newton: [{ id: 'my', chart: 0 }, { id: 'mx', chart: 0 }, { id: 'pq', name: 'the additional term', chart: 0 }],
  valley: [{ id: 'ab', name: 'the controls', chart: 0 }, { id: 'ball', chart: 1 }],
  cup: [{ id: 'P', name: 'the point P', chart: 0 }],
  turn: [{ id: 't', chart: 0 }],
};
/** @typedef {{ key: keyof State, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  split: [{ key: 'e', label: '$\\varepsilon$', min: -1, max: 1, step: 0.25, digits: 2 }, { key: 't', label: 'level $t$', min: -3, max: 3, step: 0.25, digits: 2 }],
  newton: [{ key: 'm', label: '$a$', min: 2, max: 7, step: 1, digits: 0 }, { key: 'n', label: '$b$', min: 2, max: 7, step: 1, digits: 0 }],
  valley: [{ key: 'a', label: '$a$', min: -3, max: 1, step: 0.1, digits: 1 }, { key: 'b', label: '$b$', min: -2.4, max: 2.4, step: 0.1, digits: 1 }],
  cup: [{ key: 'u', label: 'right', min: -0.8, max: 0.8, step: 0.05, digits: 2 }, { key: 'v', label: 'up', min: -0.55, max: 0.55, step: 0.05, digits: 2 }],
  turn: [{ key: 'k', label: '$n$', min: 2, max: 6, step: 1, digits: 0 }, { key: 's', label: 'turns of $t$', min: 0, max: 6, step: 0.25, digits: 2 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ e: 0, t: 0, m: 5, n: 4, p: 4, q: 3, a: -2, b: -0.6, x: valleys({ a: -2, b: -0.6 })[1], j: 0, u: 0, v: 0.2, k: 3, s: 0 });
const snap = (/** @type {Mode} */ mode, /** @type {string} */ key, /** @type {number} */ v) => { const sl = /** @type {Slider} */ (SLIDERS[mode].find((x) => x.key === key)); return +Math.max(sl.min, Math.min(sl.max, sl.min + sl.step * Math.round((v - sl.min) / sl.step))).toFixed(2) + 0; };
/** The state after a slider moved. @param {Mode} mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export function set(mode, s, key, v) {
  if (mode === 'valley') return roll(s, key === 'a' ? v : s.a, key === 'b' ? v : s.b);
  return { ...s, [key]: v };
}
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export function moved(mode, s, _id, z) {
  if (mode === 'newton') { const [p, q] = z.map((c) => Math.max(0, Math.min(7, Math.round(c))) + 0); return p + q ? { ...s, p, q } : s; }
  if (mode === 'valley') return roll(s, snap(mode, 'a', z[1]), snap(mode, 'b', z[0]));
  return mode === 'cup' ? { ...s, u: snap(mode, 'u', z[0]), v: snap(mode, 'v', z[1]) } : s;
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'newton') return moved(mode, s, id, [s.p + by, s.q + up]);
  return mode === 'valley' ? moved(mode, s, id, [s.b + by / 10, s.a + up / 10]) : moved(mode, s, id, [s.u + by / 20, s.v + up / 20]);
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
/** What a screen reader says about the moving point. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => {
  if (mode === 'newton') return `power ${s.p} of x and ${s.q} of y, Milnor number ${milnor(s)}`;
  if (mode === 'valley') return `a ${num(s.a, 1)}, b ${num(s.b, 1)}, the ball at ${num(s.x)}`;
  return mode === 'cup' ? `right ${num(s.u)}, up ${num(s.v)}, ${rays(s).length} rays` : '';
};
const power = (/** @type {string} */ x, /** @type {number} */ k) => (k === 0 ? '' : k === 1 ? x : `${x}^${k}`);
const other = (/** @type {State} */ s) => valleys(s).find((x) => Math.abs(x - s.x) > 1e-6);
const higher = (/** @type {State} */ s) => { const o = other(s); return o !== undefined && height(s, s.x) > height(s, o) + 1e-9; };
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'split') {
    const head = s.e > 0 ? `Critical values: $\\pm${num(2 * s.e ** 1.5)}$.` : s.e === 0 ? 'One critical point, with the value $0$ and $\\mu=2$.' : 'No real critical point: both are complex.';
    return `${head} The level $t=${num(s.t)}$ ${{ cusp: 'has a cusp.', cross: 'crosses itself.', dot: 'is a curve and a single point.', oval: 'is a curve and an oval.', plain: 'is one smooth curve.' }[level(s)]}`;
  }
  if (mode === 'newton') {
    const mu = milnor(s), name = simple(s);
    return `Terms $x^${s.m}$, $y^${s.n}$ and $${power('x', s.p)}${power('y', s.q)}$: ${mu === 0 ? '$\\mu=0$. The origin is not a critical point.' : `$\\mu=${mu}$. ${name ? `This is the simple singularity $${name}$.` : 'This singularity is not simple.'}`}`;
  }
  if (mode === 'valley') return `${valleys(s).length === 2 ? `Two valleys, and the ball is in the ${higher(s) ? 'higher' : other(s) !== undefined && s.b === 0 ? 'left or right one of two equally deep ones' : 'deeper'}${s.b === 0 ? '' : ' one'}.` : 'One valley.'} The ball has jumped ${s.j === 1 ? 'once' : `${s.j} times`}.`.replace('left or right one of two equally deep ones', s.x > 0 ? 'right one, and both are equally deep' : 'left one, and both are equally deep');
  if (mode === 'cup') { const r = rays(s); return `${r.length === 1 ? 'One ray' : `${{ 2: 'Two', 3: 'Three' }[r.length]} rays`} through $P$. The way over the wall point has ${r.length === 1 ? 'one critical point' : `${{ 2: 'two', 3: 'three' }[r.length]} critical points`}.`; }
  const d = moves(s), whole = Number.isInteger(s.s);
  return `The level has made $${num(s.s)}$ turns. ${d === 0 ? 'Each point is at its first place.' : whole ? `The points fill the same places, but each has moved on by $${d}$ of $${s.k}$ places.` : 'The points are on their way.'}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const SHAPE = { cusp: 'the level has a cusp.', cross: 'the level crosses itself.', dot: 'the level has a single point apart from the curve.', oval: 'there is an oval, larger than a point.', plain: 'the level is one smooth curve.' };
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  split: [
    {
      goal: 'Find a level that crosses itself.',
      check: (s) => level(s) === 'cross' || SHAPE[level(s)],
      why: 'The level passes through a saddle. There $f$ looks like $u^2-v^2$, so the level looks like two lines that cross.',
      hint: 'Take $\\varepsilon=1$ and look at the critical values.',
    },
    {
      goal: 'Let the oval shrink to a single point.',
      check: (s) => level(s) === 'dot' || SHAPE[level(s)],
      why: 'This is a minimum of $f$. Just above it the level is a small circle. Such a circle is called a vanishing cycle.',
      hint: 'Take $\\varepsilon=1$ and the lower critical value.',
    },
    {
      goal: 'Find a level with an oval for $\\varepsilon=0$.',
      impossible: true,
      check: (s) => s.e !== 0 ? 'here $\\varepsilon$ is not $0$.' : SHAPE[level(s)],
      why: 'Inside an oval $f$ would have a largest or a smallest value, so a maximum or a minimum. But for $\\varepsilon=0$ the only critical point is the cusp, and it is neither.',
    },
  ],
  newton: [
    {
      goal: 'Make the singularity $E_7$.',
      check: (s) => simple(s) === 'E_7' || (milnor(s) === 0 ? 'the origin is not a critical point.' : simple(s) ? `this is $${simple(s)}$.` : 'this one is not simple.'),
      why: 'The usual form is $x^3+xy^3$. The high power of $y$ does not change the type. It is there only because the formula needs a term on each axis.',
      hint: 'Take $a=3$ and a large $b$. Which term belongs to $x^3+xy^3$?',
    },
    {
      goal: 'Take $a=b=4$ and make the singularity simple with the additional term.',
      check: (s) => s.m !== 4 || s.n !== 4 ? 'here $a$ and $b$ are not both $4$.' : simple(s) !== '' || (milnor(s) === 0 ? 'the origin is not a critical point.' : 'it is not simple yet.'),
      why: 'An additional term of degree $2$ or $3$ is enough here. Terms of low degree rule near the origin.',
      hint: 'The additional term must have a degree below $4$.',
    },
    {
      goal: 'Make $\\mu$ larger with the additional term.',
      impossible: true,
      check: (s) => `without the term $\\mu$ is $${milnor({ ...s, p: s.m, q: s.n })}$, with it $${milnor(s)}$.`,
      why: 'The additional term can only make the region under the polygon smaller. It is a general rule: a small perturbation never makes the Milnor number at a point larger.',
    },
  ],
  valley: [
    {
      goal: 'Put the ball into the higher one of two valleys.',
      check: (s) => higher(s) || (valleys(s).length === 1 ? 'there is only one valley.' : 'the ball is in the deeper valley, or both are equally deep.'),
      why: 'The ball does not know that there is a deeper valley. It stays as long as its own valley exists.',
      hint: 'Move the controls slowly to the other side of the line $b=0$.',
    },
    {
      goal: 'Let the ball jump.',
      check: (s) => s.j > 0 || 'the ball has not jumped yet.',
      why: 'On the blue border the valley and the hill beside it meet and disappear. A small change of the controls has a large effect.',
      hint: 'Leave the region between the two blue lines on the other side.',
    },
    {
      goal: 'Let the ball jump back and forth while $a$ stays positive.',
      impossible: true,
      check: (s) => s.a <= 0 ? 'here $a$ is not positive.' : 'the ball only rolls: it changes its place continuously.',
      why: 'For $a>0$ the height is convex, so there is always exactly one valley, and it moves continuously with the controls.',
    },
  ],
  cup: [
    {
      goal: 'Find a point that three rays reach.',
      check: (s) => rays(s).length === 3 || `here ${rays(s).length === 1 ? 'only one ray arrives' : 'two rays arrive'}.`,
      why: 'Between the bright curve and the wall there are three rays through each point. On the other side of the curve there is only one.',
      hint: 'Try a point near the wall on the right.',
    },
    {
      goal: 'Put $P$ on the tip of the bright curve.',
      check: (s) => (s.u === 0.5 && s.v === 0) || 'the point is not on the tip.',
      why: 'Here all three critical points have become one. The way over the wall has a critical point of the type $w^4$.',
      hint: 'It is halfway between the centre and the wall.',
    },
    {
      goal: 'Find a point that no ray reaches.',
      impossible: true,
      check: (s) => { const n = rays(s).length; return `here ${n === 1 ? 'one ray arrives' : `${n} rays arrive`}.`; },
      why: 'At the lower end of the wall the way grows with the angle, and at the upper end it falls. So somewhere in between it has a maximum, wherever $P$ is.',
    },
  ],
  turn: [
    {
      goal: 'Bring each point back to its first place, after at least one turn.',
      check: (s) => s.s === 0 ? 'the level has not turned yet.' : moves(s) === 0 || 'the points are at other places.',
      why: 'A solution of $x^n=t$ makes only the $n$-th part of a turn while $t$ makes a full one.',
      hint: 'How far does a point move while $t$ turns once?',
    },
    {
      goal: 'Let the points fill the same places as at the start, but each one at another place.',
      check: (s) => s.s === 0 ? 'the level has not turned yet.' : !Number.isInteger(s.s) ? 'the points are between the places.' : moves(s) !== 0 || 'each point is at its first place.',
      why: 'After a full turn of $t$ the equation is the same, so the set of its solutions is too. But the solutions have changed places. This is the monodromy.',
      hint: 'Turn $t$ exactly once.',
    },
    {
      goal: 'Bring the yellow point back to its place, but not the blue one.',
      impossible: true,
      check: (s) => moves(s) === 0 ? 'both are at their first places.' : 'the yellow point is at another place.',
      why: 'All points turn by the same angle. So if one is at home, all are.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const HUES = ['yellow', 'blue', 'pink', 'green', 'violet', 'orange'];
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark, strokes, px } = fig;
  const AXIS = 'stroke:var(--mute);stroke-width:1', DASH = ';stroke-dasharray:5 4';
  const hor = (/** @type {string} */ id, /** @type {number} */ k, /** @type {number} */ y, css = AXIS) => curve(id, k, [[CHARTS[mode][k].x[0], y], [CHARTS[mode][k].x[1], y]], css, false);
  const ver = (/** @type {string} */ id, /** @type {number} */ k, /** @type {number} */ x) => curve(id, k, [[x, CHARTS[mode][k].y[0]], [x, CHARTS[mode][k].y[1]]], AXIS, false);
  /** The part of a graph inside of its chart. @param {string} id @param {number} k @param {(x: number) => number} f @param {string} css */
  const graph = (id, k, f, css) => { const { x: [l, r], y: [lo, hi] } = CHARTS[mode][k]; curve(id, k, range(400).map((u) => /** @type {V} */ ([l + (r - l) * u, f(l + (r - l) * u)])).filter(([, y]) => y >= lo && y <= hi), css, false); };
  /** Round spots. @param {string} id @param {number} k @param {V[]} at @param {string} color @param {number} [size] */
  const spots = (id, k, at, color, size = 12) => strokes.push({ id, chart: k, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(k, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  const arc = (/** @type {number} */ r, /** @type {number} */ from, /** @type {number} */ to) => range(120).map((u) => /** @type {V} */ ([r * Math.cos(from + (to - from) * u), r * Math.sin(from + (to - from) * u)]));
  if (mode === 'split') {
    hor('h0', 0, 0); ver('v0', 0, 0); ver('v1', 1, 0); hor('h1', 1, 0);
    const f = (/** @type {number} */ x) => x ** 3 - 3 * s.e * x + s.t, r = cubic(-3 * s.e, s.t), kind = level(s), END = 2.7;
    /** The two halves over the part from l to m of the x axis, as one line. @param {number} l @param {number} m @returns {V[]} */
    const over = (l, m) => {
      const half = range(240).map((u) => { const x = l + (m - l) * (m === END ? u * u : (1 - Math.cos(Math.PI * u)) / 2); return /** @type {V} */ ([x, Math.sqrt(Math.max(0, f(x)))]); }).filter(([, y]) => y <= END);
      return [...[...half].reverse(), ...half.map(([x, y]) => /** @type {V} */ ([x, -y]))];
    };
    const CSS = 'stroke:var(--blue);stroke-width:2.5';
    curve('open', 0, over(Math.max(-END, kind === 'cross' ? r[1] : r[r.length - 1]), END), CSS, false);
    curve('loop', 0, kind === 'cross' || kind === 'oval' ? over(r[0], r[1]) : [], CSS, false);
    const at = s.e > 0 ? [-1, 1].map((g) => g * Math.sqrt(s.e)) : s.e === 0 ? [0] : [];
    graph('f', 1, (x) => 3 * s.e * x - x ** 3, 'stroke:var(--violet);stroke-width:2.5'); hor('t', 1, s.t, 'stroke:var(--blue);stroke-width:2');
    spots('crit', 0, at.map((x) => /** @type {V} */ ([x, 0])), 'green', 10); spots('vals', 1, at.map((x) => /** @type {V} */ ([x, 3 * s.e * x - x ** 3])), 'green', 10);
  } else if (mode === 'newton') {
    strokes.push({ id: 'grid', chart: 0, css: 'stroke:var(--mute);stroke-width:3;stroke-linecap:round;stroke-opacity:0.6', d: Array.from({ length: 64 }, (_, i) => { const p = px(0, [i % 8, Math.floor(i / 8)]); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
    const c = polygon(s), n = 160, right = c[c.length - 1][0], tall = (/** @type {number} */ x) => { for (let i = 1; i < c.length; i++) if (x <= c[i][0]) return c[i - 1][1] + ((c[i][1] - c[i - 1][1]) * (x - c[i - 1][0])) / (c[i][0] - c[i - 1][0]); return 0; };
    const wide = (px(0, [right, 0])[0] - px(0, [0, 0])[0]) / n;
    strokes.push({ id: 'under', chart: 0, css: `stroke:var(--blue);stroke-opacity:0.25;stroke-width:${(wide + 0.02).toFixed(2)}`, d: Array.from({ length: n }, (_, i) => { const x = (right * (i + 0.5)) / n, p = px(0, [x, 0]), q = px(0, [x, tall(x)]); return `M${p[0].toFixed(2)},${p[1].toFixed(1)}L${q[0].toFixed(2)},${q[1].toFixed(1)}`; }).join('') });
    curve('line', 0, c, 'stroke:var(--blue);stroke-width:2.5', false);
    mark('my', '', 'blue', 0, [[0, s.n]]); mark('mx', '', 'blue', 0, [[s.m, 0]]); mark('pq', '', 'yellow', 0, [[s.p, s.q]]);
  } else if (mode === 'valley') {
    hor('h0', 0, 0); ver('v0', 0, 0); hor('h1', 1, 0); ver('v1', 1, 0);
    curve('edge', 0, range(200).map((u) => { const b = -2.09 + 4.18 * u; return /** @type {V} */ ([b, -3 * Math.cbrt((b * b) / 4)]); }), 'stroke:var(--blue);stroke-width:2.5', false);
    graph('V', 1, (x) => height(s, x), 'stroke:var(--violet);stroke-width:2.5');
    mark('ab', '', 'yellow', 0, [[s.b, s.a]]); mark('ball', '', 'yellow', 1, [[s.x, height(s, s.x) + 0.32]]);
  } else if (mode === 'cup') {
    curve('back', 0, arc(1, Math.PI / 2, (3 * Math.PI) / 2), `${AXIS}${DASH}`, false); curve('wall', 0, arc(1, -Math.PI / 2, Math.PI / 2), 'stroke:var(--mute);stroke-width:4', false);
    curve('bright', 0, range(200).map((u) => caustic(-Math.PI / 2 + Math.PI * u)), 'stroke:var(--pink);stroke-width:2.5', false);
    const r = rays(s);
    for (let i = 0; i < 3; i++) { const t = r[i]; curve(`ray${i}`, 0, t === undefined ? [] : [[-1.1, Math.sin(t)], [Math.cos(t), Math.sin(t)], [s.u, s.v]], 'stroke:var(--yellow);stroke-width:1.6', false); }
    graph('way', 1, (x) => way(s, (x * Math.PI) / 180), 'stroke:var(--violet);stroke-width:2.5'); spots('still', 1, r.map((t) => /** @type {V} */ ([(t * 180) / Math.PI, way(s, t)])), 'green');
    mark('P', '', 'yellow', 0, [[s.u, s.v]]);
  } else {
    const at = (/** @type {number} */ i, turns = s.s) => /** @type {V} */ ([Math.cos((2 * Math.PI * (i + turns)) / s.k), Math.sin((2 * Math.PI * (i + turns)) / s.k)]), whole = 2 * Math.PI;
    curve('c0', 0, arc(1, 0, whole), `${AXIS}${DASH}`, false); curve('c1', 1, arc(1, 0, whole), `${AXIS}${DASH}`, false);
    const part = s.s % 1; curve('gone', 0, s.s === 0 ? [] : arc(1, 0, whole * (part || 1)), 'stroke:var(--yellow);stroke-width:2.5', false);
    HUES.forEach((c, i) => { const z = at(i, 0); curve(`home${i}`, 1, i < s.k ? range(24).map((u) => /** @type {V} */ ([z[0] + 0.13 * Math.cos(whole * u), z[1] + 0.13 * Math.sin(whole * u)])) : [], `stroke:var(--${c});stroke-width:2`, false); });
    HUES.forEach((c, i) => spots(`at${i}`, 1, i < s.k ? [at(i)] : [], c, 13));
    mark('t', '', 'yellow', 0, [[Math.cos(whole * s.s), Math.sin(whole * s.s)]]);
  }
  return fig.finish();
}
