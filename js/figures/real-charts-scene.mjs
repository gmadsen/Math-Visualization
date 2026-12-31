// ABOUTME: The charts of the page on real algebraic geometry as data: four modes (sturm, cusp, bound, ovals), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (real-charts.mjs) uses the same call. Unit tests:
// scripts/test-real-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'sturm' | 'cusp' | 'bound' | 'ovals'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  sturm: the left end of the interval
 * @property {number} b  sturm: its right end
 * @property {number} p  cusp: the coefficient of x in x³ + px + q
 * @property {number} q  cusp: its constant term
 * @property {number} t  bound: the free number of the certificate
 * @property {number} m  bound: the bound to be proved
 * @property {number} e  ovals: the level
 * @property {number} d  ovals: the slope of the right side
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** Sturm's chain of x³ − 3x + 1: the polynomial, its derivative, and the remainders with the sign turned. @type {((x: number) => number)[]} */
export const CHAIN = [(x) => x ** 3 - 3 * x + 1, (x) => 3 * x * x - 3, (x) => 2 * x - 1, () => 9 / 4];
export const signs = (/** @type {number} */ x) => CHAIN.map((f) => Math.sign(f(x)));
/** The sign changes in the chain at x, zeros left out. @param {number} x */
export function changes(x) { const l = signs(x).filter((v) => v); return l.filter((v, i) => i && v !== l[i - 1]).length; }
/** 4p³ + 27q²: negative exactly if x³ + px + q has three different real roots. @param {{ p: number, q: number }} s */
export const cusp = ({ p, q }) => 4 * p ** 3 + 27 * q * q;
/** The different real roots of x³ + px + q, in order. @param {{ p: number, q: number }} s @returns {number[]} */
export function roots({ p, q }) {
  const D = cusp({ p, q });
  if (D === 0) return p === 0 ? [0] : [(3 * q) / p, (-3 * q) / (2 * p)].sort((u, v) => u - v);
  if (D < 0) { const r = 2 * Math.sqrt(-p / 3), w = Math.acos(Math.max(-1, Math.min(1, (3 * q) / (p * r)))) / 3; return [0, 1, 2].map((k) => r * Math.cos(w - (2 * Math.PI * k) / 3)).sort((u, v) => u - v); }
  const h = Math.sqrt(D / 108); return [Math.cbrt(-q / 2 + h) + Math.cbrt(-q / 2 - h)];
}
/** The polynomial of the mode bound. @param {number} x */
export const quartic = (x) => x ** 4 - 2 * x * x + 2 * x + 4;
/** The largest m for which the certificate with this t works. @param {number} t */
export const best = (t) => 4 - t * t - 1 / (2 * t - 2);
/** The smallest value of the quartic. */
export const LOW = (() => { let x = -1.2; for (let i = 0; i < 50; i++) x -= (4 * x ** 3 - 4 * x + 2) / (12 * x * x - 4); return quartic(x); })();
/** What is left of quartic − m after the two squares. @param {State} s */
export const rest = (s) => best(s.t) - s.m;
/** Negative inside of the ovals. @param {number} x @param {number} y @param {State} s */
export const level = (x, y, { e, d }) => (x * x + 4 * y * y - 4) * (4 * x * x + y * y - 4) - e - d * x;
const SIDE = 2.6, N = 260; // steps of 0.02: the smallest ovals, at e = -9 and d = 1, are 0.04 wide
/** The signs of level on a grid. The grid misses the crossings of the ellipses. @param {State} s */
function grid(s) {
  const at = (/** @type {number} */ i) => -SIDE + (2 * SIDE * i) / N;
  return { at, v: Array.from({ length: N + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => level(at(i), at(j), s))) };
}
/** @type {Map<string, { ovals: number, nested: boolean, crossed: boolean }>} */
const known = new Map();
/** The ovals of the curve: how many, and whether one lies inside another. With e = d = 0 it is two crossing ellipses. @param {State} s */
export function ovals(s) {
  const key = `${s.e},${s.d}`, old = known.get(key); if (old) return old;
  const { v } = grid(s), seen = v.map((r) => r.map(() => 0)), parts = [0, 0]; let holes = 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    if (seen[j][i]) continue;
    const inn = v[j][i] < 0, todo = [[i, j]]; let edge = false; seen[j][i] = 1; parts[inn ? 1 : 0]++;
    while (todo.length) {
      const [x, y] = /** @type {number[]} */ (todo.pop()); if (x === 0) edge = true;
      for (const [k, l] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (k >= 0 && l >= 0 && k <= N && l <= N && !seen[l][k] && v[l][k] < 0 === inn) { seen[l][k] = 1; todo.push([k, l]); }
    }
    if (!inn && !edge) holes++;
  }
  const dot = s.e === 16 && s.d === 0 ? 1 : 0; // the single point in the middle is not an oval
  const out = { ovals: parts[0] + parts[1] - 1 - dot, nested: holes > dot, crossed: s.e === 0 && s.d === 0 };
  known.set(key, out); return out;
}
/** The points of the curve with no other point near them: where the left side is lowest, with the value −9, and at 0, where it has a hill of the height 16. @param {State} s @returns {V[]} */
export const single = ({ e, d }) => (d ? [] : e === -9 ? [[Math.sqrt(2.5), 0], [-Math.sqrt(2.5), 0], [0, Math.sqrt(2.5)], [0, -Math.sqrt(2.5)]] : e === 16 ? [[0, 0]] : []);
/** @type {Map<string, [V, V][]>} */
const drawn = new Map();
/** The curve level = 0 as short pieces. @param {State} s @returns {[V, V][]} */
export function pieces(s) {
  const key = `${s.e},${s.d}`, old = drawn.get(key); if (old) return old;
  const { at, v } = grid(s), out = /** @type {[V, V][]} */ ([]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], cut = /** @type {V[]} */ ([]);
    for (let k = 0; k < 4; k++) {
      const [p, q] = [c[k], c[(k + 1) % 4]], f = v[p[1]][p[0]], g = v[q[1]][q[0]];
      if (f < 0 !== g < 0) { const u = f / (f - g); cut.push([at(p[0]) + u * (at(q[0]) - at(p[0])), at(p[1]) + u * (at(q[1]) - at(p[1]))]); }
    }
    for (let k = 0; k + 1 < cut.length; k += 2) out.push([cut[k], cut[k + 1]]);
  }
  drawn.set(key, out); return out;
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  sturm: [{ x: [-3.2, 3.2], y: [-6, 6], title: 'the chain at each x', every: { x: 1, y: 2 } }],
  cusp: [{ x: [-2.5, 2.5], y: [-5, 5], title: 'the curve y = x³ + px + q', every: { x: 1, y: 2 } }, { x: [-3.2, 1.2], y: [-2.4, 2.4], title: 'the plane of p and q', every: { x: 1, y: 1 } }],
  bound: [{ x: [-2, 1.6], y: [-1.5, 6], title: 'the polynomial and the height m', every: { x: 1, y: 1 } }, { x: [1, 2.3], y: [-1.5, 1.5], title: 'the plane of t and m', every: { x: 0.5, y: 0.5 } }],
  ovals: [{ x: [-SIDE, SIDE], y: [-SIDE, SIDE], square: true, title: 'the curve in the plane', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  sturm: [{ id: 'a', name: 'a', chart: 0 }, { id: 'b', name: 'b', chart: 0 }],
  cusp: [{ id: 'pq', name: 'p and q', chart: 1 }],
  bound: [{ id: 'tm', name: 't and m', chart: 1 }],
  ovals: [],
};
/** @typedef {{ key: 'a' | 'b' | 'p' | 'q' | 't' | 'm' | 'e' | 'd', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  sturm: [{ key: 'a', label: '$a$', min: -3, max: 3, step: 0.25, digits: 2 }, { key: 'b', label: '$b$', min: -3, max: 3, step: 0.25, digits: 2 }],
  cusp: [{ key: 'p', label: '$p$', min: -3, max: 1, step: 0.25, digits: 2 }, { key: 'q', label: '$q$', min: -2, max: 2, step: 0.25, digits: 2 }],
  bound: [{ key: 't', label: '$t$', min: 1.1, max: 2.2, step: 0.05, digits: 2 }, { key: 'm', label: '$m$', min: -1, max: 1.4, step: 0.1, digits: 1 }],
  ovals: [{ key: 'e', label: 'level $e$', min: -12, max: 20, step: 1, digits: 0 }, { key: 'd', label: 'slope $d$', min: 0, max: 4, step: 1, digits: 0 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: -1, b: 0.25, p: -1, q: 1, t: 1.2, m: -0.5, e: 4, d: 0 });
/** @param {Mode} mode @param {Slider['key']} key @param {number} v */
const snap = (mode, key, v) => { const s = /** @type {Slider} */ (SLIDERS[mode].find((x) => x.key === key)); return +(Math.max(s.min, Math.min(s.max, s.min + Math.round((v - s.min) / s.step) * s.step))).toFixed(2) + 0; };
/** The state after a point was dragged to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'sturm') return id === 'a' ? { ...s, a: snap(mode, 'a', z[0]) } : { ...s, b: snap(mode, 'b', z[0]) };
  if (mode === 'cusp') return { ...s, p: snap(mode, 'p', z[0]), q: snap(mode, 'q', z[1]) };
  return mode === 'bound' ? { ...s, t: snap(mode, 't', z[0]), m: snap(mode, 'm', z[1]) } : s;
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'sturm') return moved(mode, s, id, [(id === 'a' ? s.a : s.b) + (by + up) / 4, 0]);
  return mode === 'cusp' ? moved(mode, s, id, [s.p + by / 4, s.q + up / 4]) : moved(mode, s, id, [s.t + by / 20, s.m + up / 10]);
}
/** The point of the chart with the moving points under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const k = mode === 'cusp' || mode === 'bound' ? 1 : 0, f = sc.charts[k], c = CHARTS[mode][k];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => ({ sturm: `a ${s.a}, b ${s.b}`, cusp: `p ${s.p}, q ${s.q}, ${roots(s).length} real roots`, bound: `t ${s.t}, m ${s.m}, ${rest(s) >= 0 ? 'proved' : 'not proved'}`, ovals: '' })[mode];

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const many = (/** @type {number} */ n) => `${COUNT[n]} ${n === 1 ? 'oval' : 'ovals'}`;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'sturm') {
    const row = (/** @type {number} */ x) => signs(x).map((v) => (v > 0 ? '+' : v < 0 ? '-' : '0')).join('\\;'), u = changes(s.a), v = changes(s.b);
    return `At $a$ the signs are $${row(s.a)}$, with $${u}$ changes. At $b$ they are $${row(s.b)}$, with $${v}$. ${s.a < s.b ? `So there ${u - v === 1 ? 'is one root' : `are ${COUNT[u - v]} roots`} in $(a,b]$.` : 'Take $a\\lt b$.'}`;
  }
  if (mode === 'cusp') { const n = roots(s).length, D = cusp(s); return `$4p^3+27q^2=${num(D)}${D < 0 ? '\\lt0' : D > 0 ? '>0' : ''}$: ${COUNT[n]} ${n === 1 ? 'real root' : 'different real roots'}${D === 0 ? n === 1 ? ', a triple one' : ', one of them double' : ''}.`; }
  if (mode === 'bound') { const r = rest(s), k = 2 * s.t - 2; return `$P-m=(x^2-${num(s.t)})^2+${num(k)}\\,(x+${num(1 / k)})^2${r < 0 ? '-' : '+'}${num(Math.abs(r))}$: ${r >= 0 ? 'this proves $P\\ge m$.' : 'the last number is negative, and nothing is proved.'}`; }
  const o = ovals(s);
  if (s.d === 0 && s.e === -9) return 'The curve consists of four single points, the lowest ones of the left side.';
  if (s.d === 0 && s.e === 16) return 'The curve has one oval and a single point in the middle.';
  return o.crossed ? 'The two ellipses themselves. They cross in four points.' : o.ovals === 0 ? 'The curve has no real point.' : `The curve has ${many(o.ovals)}${o.nested ? ', one inside the other' : ''}.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  sturm: [
    {
      goal: 'Choose $a$ with $2$ sign changes and $b$ with $1$.',
      check: (s) => changes(s.a) !== 2 ? `at $a$ there are $${changes(s.a)}$ changes.` : changes(s.b) === 1 || `at $b$ there are $${changes(s.b)}$ changes.`,
      why: 'Between them lies one root. Only there can the number of changes drop: when $x$ passes a root of $P$, the first two signs of the chain become equal.',
      hint: 'Move $b$ to the right, past a root.',
    },
    {
      goal: 'Give $P$ the same sign at $a$ and at $b$, with $a\\lt b$ and roots between them.',
      check: (s) => s.a >= s.b ? 'take $a\\lt b$.' : signs(s.a)[0] !== signs(s.b)[0] ? 'the signs of $P$ are different.' : changes(s.a) > changes(s.b) || 'there is no root between them.',
      why: 'From the sign of $P$ at the ends alone one could not see these two roots. The whole chain sees them.',
      hint: 'Two roots must lie between them.',
    },
    {
      goal: 'Give $P$ different signs at $a$ and at $b$, with the same number of changes.',
      impossible: true,
      check: (s) => signs(s.a)[0] === signs(s.b)[0] ? 'the signs of $P$ are the same.' : 'the numbers of changes are different.',
      why: 'If the numbers are equal, no root lies between $a$ and $b$. Then $P$ cannot change its sign there.',
    },
  ],
  cusp: [
    {
      goal: 'Take $q=1$ and give the curve three roots.',
      check: (s) => s.q !== 1 ? 'here $q$ is not $1$.' : roots(s).length === 3 || `there are only ${COUNT[roots(s).length]}.`.replace('are only one', 'is only one'),
      why: 'The condition is $4p^3+27\\lt0$, that is, $p$ below about $-1.89$. No picture of the curve is needed, only $p$ and $q$.',
      hint: 'Move $p$ to the left.',
    },
    {
      goal: 'Let exactly two of the roots be equal.',
      check: (s) => roots(s).length === 2 || (s.p === 0 && s.q === 0 ? 'here all three are equal.' : `there ${roots(s).length === 1 ? 'is one real root' : 'are three different roots'}, and none is double.`),
      why: 'Then $(p,q)$ lies on the border $4p^3+27q^2=0$, and the curve only touches the axis at one of its roots.',
      hint: 'The point must lie on the border of the blue region. Try $p=-3$.',
    },
    {
      goal: 'Take $p>0$ and find more than one real root.',
      impossible: true,
      check: (s) => s.p <= 0 ? 'here $p$ is not positive.' : 'there is only one.',
      why: 'For $p>0$ the number $4p^3+27q^2$ is positive. One also sees it from the slope $3x^2+p>0$: the curve always goes up.',
    },
  ],
  bound: [
    {
      goal: 'Prove that $P\\ge0.7$ everywhere.',
      check: (s) => s.m < 0.7 ? 'this $m$ is too small.' : rest(s) >= 0 || 'with this $t$ the last number is negative.',
      why: 'Near $t=1.4$ the bound is best. There $P-0.7$ is a sum of squares and a positive number.',
      hint: 'Look for the top of the blue region.',
    },
    {
      goal: 'Find a $t$ which does not even prove $P\\ge0$.',
      check: (s) => best(s.t) < 0 || 'with this $t$ one can prove $P\\ge0$.',
      why: 'The statement is true, but this choice does not prove it. A bad certificate says nothing about $P$.',
      hint: 'Where is the blue region below the height $0$?',
    },
    {
      goal: 'Prove $P\\ge m$ for some $m\\ge0.8$.',
      impossible: true,
      check: (s) => s.m < 0.8 ? 'this $m$ is below $0.8$.' : 'the last number is negative.',
      why: 'The smallest value of $P$ is about $0.793$. A sum of squares is never negative, so it cannot prove a false statement.',
    },
  ],
  ovals: [
    {
      goal: 'Give the curve four ovals.',
      check: (s) => { const o = ovals(s); return o.crossed ? 'here the ellipses cross.' : o.ovals === 4 || `it has ${many(o.ovals)}.`; },
      why: 'For a small negative level the curve stays inside of exactly one of the two ellipses. Four separate regions are left.',
      hint: 'Take a negative level.',
    },
    {
      goal: 'Give the curve exactly three ovals.',
      check: (s) => { const o = ovals(s); return o.crossed ? 'here the ellipses cross.' : o.ovals === 3 || `it has ${many(o.ovals)}.`; },
      why: 'The slope makes the left region smaller, and it disappears before the others.',
      hint: 'Start with four ovals, then use the slope.',
    },
    {
      goal: 'Give the curve five ovals.',
      impossible: true,
      check: (s) => { const o = ovals(s); return o.crossed ? 'here the ellipses cross.' : `it has ${many(o.ovals)}.`; },
      why: 'Choose a point on each of five ovals and a conic through the five points. It would meet each oval at least twice, so the curve at least $10$ times. By Bézout’s theorem there are at most $2\\cdot4=8$ points.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark, strokes, px } = fig;
  const AXIS = 'stroke:var(--mute);stroke-width:1', DASH = ';stroke-dasharray:5 4';
  const hor = (/** @type {string} */ id, /** @type {number} */ k, /** @type {number} */ y, css = AXIS) => curve(id, k, [[CHARTS[mode][k].x[0], y], [CHARTS[mode][k].x[1], y]], css, false);
  const ver = (/** @type {string} */ id, /** @type {number} */ k, /** @type {number} */ x) => curve(id, k, [[x, CHARTS[mode][k].y[0]], [x, CHARTS[mode][k].y[1]]], AXIS, false);
  /** The part of a graph inside of its chart. @param {string} id @param {number} k @param {(x: number) => number} f @param {string} css @param {boolean} [clear] */
  const graph = (id, k, f, css, clear) => { const { x: [l, r], y: [lo, hi] } = CHARTS[mode][k]; curve(id, k, range(400).map((u) => /** @type {V} */ ([l + (r - l) * u, f(l + (r - l) * u)])).filter(([, y]) => y >= lo && y <= hi), css, clear); };
  /** Upright lines that fill the region between two graphs. @param {string} id @param {number} k @param {(x: number) => [number, number] | null} span */
  const wash = (id, k, span) => { const { x: [l, r] } = CHARTS[mode][k], n = 160, wide = Math.abs(px(k, [r, 0])[0] - px(k, [l, 0])[0]) / n; strokes.push({ id, chart: k, css: `stroke:var(--blue);stroke-opacity:0.25;stroke-width:${(wide + 0.02).toFixed(2)}`, d: Array.from({ length: n }, (_, i) => { const x = l + ((r - l) * (i + 0.5)) / n, y = span(x); if (!y) return ''; const p = px(k, [x, y[0]]), q = px(k, [x, y[1]]); return `M${p[0].toFixed(2)},${p[1].toFixed(1)}L${q[0].toFixed(2)},${q[1].toFixed(1)}`; }).join('') }); };
  if (mode === 'sturm') {
    curve('h', 0, [[CHARTS.sturm[0].x[0], 0], [CHARTS.sturm[0].x[1], 0]], AXIS); // the names a and b keep clear of it
    graph('p2', 0, CHAIN[2], `stroke:var(--violet);stroke-width:1.5${DASH}`); graph('p1', 0, CHAIN[1], `stroke:var(--green);stroke-width:1.5${DASH}`); graph('p0', 0, CHAIN[0], 'stroke:var(--blue);stroke-width:2.5');
    curve('span', 0, s.a < s.b ? [[s.a, 0], [s.b, 0]] : [], 'stroke:var(--yellow);stroke-width:4');
    mark('a', 'a', 'yellow', 0, [[s.a, 0]]); mark('b', 'b', 'yellow', 0, [[s.b, 0]]);
  } else if (mode === 'cusp') {
    hor('h', 0, 0); hor('h1', 1, 0); ver('v1', 1, 0);
    graph('f', 0, (x) => x ** 3 + s.p * x + s.q, 'stroke:var(--blue);stroke-width:2.5');
    strokes.push({ id: 'roots', chart: 0, css: 'stroke:var(--green);stroke-width:12;stroke-linecap:round', d: roots(s).map((x) => { const p = px(0, [x, 0]); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
    const edge = (/** @type {number} */ p) => 2 * Math.sqrt((-p / 3) ** 3);
    wash('three', 1, (p) => (p < 0 ? [-Math.min(2.4, edge(p)), Math.min(2.4, edge(p))] : null));
    curve('edge', 1, range(200).map((u) => { const y = -2.2 + 4.4 * u; return /** @type {V} */ ([-3 * Math.cbrt((y * y) / 4), y]); }), 'stroke:var(--blue);stroke-width:2', false);
    mark('pq', '', 'yellow', 1, [[s.p, s.q]]);
  } else if (mode === 'bound') {
    hor('h', 0, 0); hor('h1', 1, 0);
    graph('P', 0, quartic, 'stroke:var(--blue);stroke-width:2.5'); hor('m', 0, s.m, `stroke:var(--yellow);stroke-width:2${rest(s) < 0 ? DASH : ''}`);
    wash('good', 1, (t) => { const y = best(t); return y > -1.5 ? [-1.5, y] : null; });
    graph('best', 1, (t) => (t > 1 ? best(t) : -99), 'stroke:var(--blue);stroke-width:2', false); hor('low', 1, LOW, `stroke:var(--green);stroke-width:1.5${DASH}`);
    mark('tm', '', 'yellow', 1, [[s.t, s.m]]);
  } else {
    const ring = (/** @type {number} */ u, /** @type {number} */ v) => range(90).map((k) => /** @type {V} */ ([u * Math.cos(2 * Math.PI * k), v * Math.sin(2 * Math.PI * k)]));
    curve('e1', 0, ring(2, 1), `${AXIS}${DASH}`, false); curve('e2', 0, ring(1, 2), `${AXIS}${DASH}`, false);
    strokes.push({ id: 'curve', chart: 0, css: 'stroke:var(--blue);stroke-width:2.5;stroke-linecap:round', d: pieces(s).map(([p, q]) => { const u = px(0, p), v = px(0, q); return `M${u[0].toFixed(1)},${u[1].toFixed(1)}L${v[0].toFixed(1)},${v[1].toFixed(1)}`; }).join('') });
    // Single points of the curve, where no sign changes.
    const lone = single(s);
    if (lone.length) strokes.push({ id: 'points', chart: 0, css: 'stroke:var(--blue);stroke-width:8;stroke-linecap:round', d: lone.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  }
  return fig.finish();
}
