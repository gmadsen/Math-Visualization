// ABOUTME: The charts of the page on quiver representations as data: four modes (bars, form, knit, lines), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (quiver-charts.mjs) uses the same call. Unit tests:
// scripts/test-quiver-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'bars' | 'form' | 'knit' | 'lines'} Mode */
/** @typedef {[number, number]} Interval  first and last vertex of a bar */
/**
 * @typedef {object} State
 * @property {number} r  bars: the rank of f
 * @property {number} s  bars: the rank of g
 * @property {number} c  bars: the rank of gf
 * @property {number} m  form: the number of arrows from 1 to 2
 * @property {number} x  form: the first dimension
 * @property {number} y  form: the second dimension
 * @property {Interval} M  knit: the first representation
 * @property {Interval} N  knit: the second one
 * @property {number} t  lines: the slope of the fourth line before the map
 * @property {number} k  lines: the shear
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

export const DIMS = [2, 3, 2];
/** The possible ranks of gf for given ranks of f and g. @param {number} r @param {number} s @returns {[number, number]} */
export const between = (r, s) => [Math.max(0, r + s - DIMS[1]), Math.min(r, s)];
/** The bars of a representation of 1 → 2 → 3 with the dimensions 2, 3, 2, the long ones first. @param {State} s @returns {Interval[]} */
export function bars({ r, s, c }) {
  const many = (/** @type {number} */ n, /** @type {Interval} */ b) => Array.from({ length: n }, () => b);
  return [...many(c, [1, 3]), ...many(r - c, [1, 2]), ...many(s - c, [2, 3]), ...many(2 - r, [1, 1]), ...many(3 - r - s + c, [2, 2]), ...many(2 - s, [3, 3])];
}
/** The Tits form of the quiver with two vertices and m arrows. */
export const tits = (/** @type {number} */ m, /** @type {number} */ x, /** @type {number} */ y) => x * x + y * y - m * x * y;
export const NODES = 5, SIDE = 6;
/** All bars of 1 → 2 → … → 5, and their places in the picture: the length upward, the maps to the right. */
export const ALL = range(4).flatMap((u) => range(4).map((v) => /** @type {Interval} */ ([Math.round(4 * u) + 1, Math.round(4 * v) + 1]))).filter(([a, b]) => a <= b);
export const place = (/** @type {Interval} */ [a, b]) => /** @type {V} */ ([2 * NODES - a - b, b - a]);
/** The dimension of Hom([a,b],[c,d]): 1 if an end of the first is a beginning of the second. @param {Interval} M @param {Interval} N */
export const hom = ([a, b], [c, d]) => (c <= a && a <= d && d <= b ? 1 : 0);
/** The translate, or null for the projective ones. @param {Interval} M @returns {Interval | null} */
export const translate = ([a, b]) => (b === NODES ? null : [a + 1, b + 1]);
/** The dimension of Ext¹(M, N) = the dimension of Hom(N, τM). @param {Interval} M @param {Interval} N */
export const ext = (M, N) => { const T = translate(M); return T ? hom(N, T) : 0; };
export const same = (/** @type {Interval} */ M, /** @type {Interval} */ N) => M[0] === N[0] && M[1] === N[1];
/** The four lines after the shear, as vectors. @param {State} s @returns {V[]} */
export const directions = ({ t, k }) => [[1, 0], [0, 1], [1, 1], [1, t]].map(([x, y]) => [x + k * y, y]);
const det = (/** @type {V} */ a, /** @type {V} */ b) => a[0] * b[1] - a[1] * b[0];
export const crossRatio = (/** @type {V[]} */ [a, b, c, d]) => (det(a, d) * det(b, c)) / (det(a, c) * det(b, d)) + 0;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  bars: [{ x: [0.6, 3.4], y: [0.2, 8.4], title: '' }],
  form: [{ x: [-0.5, 6.5], y: [-0.5, 6.5], square: true, title: '', every: { x: 1, y: 1 } }],
  knit: [{ x: [-0.6, 8.6], y: [-0.7, 4.7], title: '' }],
  lines: [{ x: [-1.25, 1.25], y: [-1.25, 1.25], square: true, title: '' }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'form' || mode === 'lines' ? [420, 400] : [640, 360]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  bars: ['v1', 'v2', 'v3'].map((id) => ({ id, chart: 0, bare: true })),
  form: [{ id: 'd', name: 'the dimension vector', chart: 0 }],
  knit: [{ id: 'M', name: 'M', chart: 0 }, { id: 'N', name: 'N', chart: 0 }],
  lines: ['L1', 'L2', 'L3', 'L4'].map((id) => ({ id, chart: 0, bare: true })),
};
/** @typedef {{ key: 'r' | 's' | 'c' | 'm' | 't' | 'k', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  bars: [{ key: 'r', label: 'rank of $f$', min: 0, max: 2, step: 1, digits: 0 }, { key: 's', label: 'rank of $g$', min: 0, max: 2, step: 1, digits: 0 }, { key: 'c', label: 'rank of $gf$', min: 0, max: 2, step: 1, digits: 0 }],
  form: [{ key: 'm', label: 'arrows', min: 1, max: 4, step: 1, digits: 0 }],
  knit: [],
  lines: [{ key: 't', label: '$t$', min: -2, max: 3, step: 0.5, digits: 1 }, { key: 'k', label: '$k$', min: -1, max: 1, step: 0.25, digits: 2 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ r: 1, s: 1, c: 1, m: 1, x: 3, y: 1, M: [4, 4], N: [1, 3], t: 2, k: 0 });
/** The state after a slider moved. The rank of gf stays between the bounds that the other two set. @param {Mode} mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export function set(mode, s, key, v) {
  const t = { ...s, [key]: v }; if (mode !== 'bars') return t;
  const [lo, hi] = between(t.r, t.s); return { ...t, c: Math.min(hi, Math.max(lo, t.c)) };
}
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v)) + 0;
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'form') return { ...s, x: clamp(Math.round(z[0]), 0, SIDE), y: clamp(Math.round(z[1]), 0, SIDE) };
  if (mode !== 'knit') return s;
  const far = (/** @type {Interval} */ b) => Math.hypot(place(b)[0] - z[0], place(b)[1] - z[1]), other = id === 'M' ? s.N : s.M;
  const near = ALL.filter((b) => !same(b, other)).reduce((p, b) => (far(b) < far(p) - 1e-9 ? b : p)); // the two never share a place
  return { ...s, [id]: near };
}
/** The state after `by` steps right and `up` steps up with the arrow keys. In the net a step goes to the next free place in that direction. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'form') return moved(mode, s, id, [s.x + by, s.y + up]);
  if (mode !== 'knit') return s;
  const me = id === 'N' ? 'N' : 'M', [x, y] = place(s[me]), other = s[me === 'N' ? 'M' : 'N'];
  const ahead = ALL.filter((b) => { const [u, v] = place(b); return !same(b, other) && (by ? Math.sign(u - x) === Math.sign(by) && v === y : Math.sign(v - y) === Math.sign(up)); });
  const cost = (/** @type {Interval} */ b) => { const [u, v] = place(b); return Math.abs(v - y) * 10 + Math.abs(u - x) + (u > x ? 0.1 : 0); };
  return ahead.length ? { ...s, [me]: ahead.reduce((p, b) => (cost(b) < cost(p) ? b : p)) } : s;
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const bar = (/** @type {Interval} */ [a, b]) => (a === b ? `S_${a}` : `[${a},${b}]`);
/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'form' ? `dimensions ${s.x} and ${s.y}, q is ${tits(s.m, s.x, s.y)}` : mode === 'knit' ? `M is the bar from ${s.M[0]} to ${s.M[1]}, N is the bar from ${s.N[0]} to ${s.N[1]}` : '');
const NAMES = /** @type {Record<string, string>} */ ({ '1,3': '[1,3]', '1,2': '[1,2]', '2,3': '[2,3]', '1,1': 'S_1', '2,2': 'S_2', '3,3': 'S_3' });
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'bars') {
    const list = bars(s), kinds = [...new Set(list.map(String))].map((b) => { const n = list.filter((c) => String(c) === b).length; return `${n > 1 ? `${n}\\cdot ` : ''}${NAMES[b]}`; });
    return `$${list.length}$ bars: $${kinds.join(' + ')}$.`;
  }
  if (mode === 'form') { const q = tits(s.m, s.x, s.y); return `$d=(${s.x},${s.y})$: group $${s.x ** 2 + s.y ** 2}$, representations $${s.m * s.x * s.y}$, so $q(d)=${q}$.`; }
  if (mode === 'knit') { const T = translate(s.M); return `$M=${bar(s.M)}$, $N=${bar(s.N)}$, ${T ? `$\\tau M=${bar(T)}$` : '$M$ is projective'}. Dimensions: $\\operatorname{Hom}(M,N)=${hom(s.M, s.N)}$, $\\operatorname{Hom}(N,M)=${hom(s.N, s.M)}$, $\\operatorname{Ext}^1(M,N)=${ext(s.M, s.N)}$.`; }
  const L = directions(s), slope = (/** @type {V} */ [x, y]) => (Math.abs(x) < 1e-9 ? '\\infty' : num(y / x));
  return `Slopes after the map: $${L.map(slope).join(',\\ ')}$. Cross-ratio: $${num(crossRatio(L), 1)}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  bars: [
    {
      goal: 'Make the representation fall apart into only three bars.',
      check: (s) => bars(s).length === 3 || `it has $${bars(s).length}$ bars.`,
      why: 'The maps $f$ and $g$ have the largest possible rank. The rank of $gf$ does not matter here. $V_2$ has the dimension $3$, so at least three bars must pass through it.',
      hint: 'Long bars need large ranks.',
    },
    {
      goal: 'Make $gf=0$, although neither $f$ nor $g$ is $0$.',
      check: (s) => (s.r && s.s ? s.c === 0 || `$gf$ has the rank $${s.c}$.` : `$${s.r ? 'g' : 'f'}$ is $0$.`),
      why: 'No bar runs from $1$ to $3$. What $f$ hits lies in the kernel of $g$.',
      hint: 'Lower only the third slider.',
    },
    {
      goal: 'Let $f$ and $g$ have the rank $2$ and make $gf=0$.',
      impossible: true,
      check: (s) => (s.r === 2 && s.s === 2 ? `$gf$ has the rank $${s.c}$.` : 'not both ranks are $2$.'),
      why: 'The image of $f$ has the dimension $2$, and the kernel of $g$ only $3-2=1$. So $g$ cannot kill the whole image.',
    },
  ],
  form: [
    {
      goal: 'Take two arrows, and find $d$ with $q(d)=1$ whose entries are both at least $2$.',
      check: (s) => (s.m !== 2 ? `there ${s.m === 1 ? 'is $1$ arrow' : `are $${s.m}$ arrows`}.` : s.x < 2 || s.y < 2 ? 'an entry is smaller than $2$.' : tits(2, s.x, s.y) === 1 || `$q(d)=${tits(2, s.x, s.y)}$.`),
      why: 'For two arrows $q(d)=(x-y)^2$. So $q(d)=1$ means that the entries are neighbours, and there are infinitely many such $d$.',
      hint: 'Write $x^2+y^2-2xy$ as a square.',
    },
    {
      goal: 'Make the space of representations larger than the group.',
      check: (s) => tits(s.m, s.x, s.y) < 0 || `$q(d)=${tits(s.m, s.x, s.y)}$, so it is not larger.`,
      why: 'Then the group cannot reach every representation from a single one. There are infinitely many classes of this dimension.',
      hint: 'You need more arrows, and entries of about the same size.',
    },
    {
      goal: 'With one arrow, find $d\\ne(0,0)$ with $q(d)\\le0$.',
      impossible: true,
      check: (s) => (s.m !== 1 ? `there are $${s.m}$ arrows.` : !s.x && !s.y ? 'this is $(0,0)$.' : `$q(d)=${tits(1, s.x, s.y)}$.`),
      why: '$x^2+y^2-xy=(x-\\tfrac y2)^2+\\tfrac34y^2$ is positive unless both entries are $0$. The quiver with one arrow is of the type $A_2$.',
    },
  ],
  knit: [
    {
      goal: 'Place $M$ and $N$ so that there is a map $M\\to N$ that is not $0$.',
      check: (s) => hom(s.M, s.N) === 1 || 'there is none.',
      why: 'The blue points are the bars that $M$ maps to. They form a rectangle that starts at $M$.',
      hint: 'Put $N$ on a blue point.',
    },
    {
      goal: 'Place them so that $\\operatorname{Ext}^1(M,N)\\ne0$.',
      check: (s) => ext(s.M, s.N) === 1 || (translate(s.M) ? 'there is no map from $N$ to $\\tau M$ except $0$.' : '$M$ is projective, so $\\operatorname{Ext}^1(M,N)=0$.'),
      why: 'By the formula of Auslander and Reiten this space has the same dimension as $\\operatorname{Hom}(N,\\tau M)$.',
      hint: '$\\tau M$ is the green ring. $N$ must have a map to it, so it lies further left or on it.',
    },
    {
      goal: 'Find different $M$ and $N$ with maps in both directions that are not $0$.',
      impossible: true,
      check: (s) => (hom(s.M, s.N) ? 'there is one from $M$ to $N$, but none back.' : hom(s.N, s.M) ? 'there is one from $N$ to $M$, but none back.' : 'there is none in either direction.'),
      why: 'All maps between different bars run to the right in this picture, and nothing leads back.',
    },
  ],
  lines: [
    {
      goal: 'Give the four lines the cross-ratio $-1$.',
      check: (s) => s.t === -1 || `it is $${num(crossRatio(directions(s)), 1)}$.`,
      why: 'Then the third and the fourth line are the diagonals of a parallelogram whose sides have the directions of the first two.',
      hint: 'Only one of the sliders changes the cross-ratio.',
    },
    {
      goal: 'Let two of the four lines be the same.',
      check: (s) => s.t === 0 || s.t === 1 || 'they are all different.',
      why: 'There the cross-ratio is $0$ or $1$. The representation still does not fall apart, because three different lines are left.',
      hint: 'Which slopes do the other three lines have before the map?',
    },
    {
      goal: 'Leave $t=2$, and change the cross-ratio with the linear map alone.',
      impossible: true,
      check: (s) => (s.t !== 2 ? '$t$ is not $2$.' : 'the cross-ratio is still $2$.'),
      why: 'A linear map multiplies each of the four determinants in the cross-ratio by the same number. So it cancels. Different values of $t$ give representations that are not isomorphic.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TITLES = { bars: 'the bars of V₁ → V₂ → V₃', form: 'dimension vectors', knit: 'all bars of 1 → 2 → 3 → 4 → 5', lines: 'four lines in the plane' };
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode].map((c) => ({ ...c, title: TITLES[mode] })), w, h, measure), { curve, mark, strokes, px } = fig;
  const AXIS = 'stroke:var(--mute);stroke-width:1', DASH = ';stroke-dasharray:5 4';
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const spots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  /** @type {{ id: string, text: string, color: string, z: V, up?: number }[]} */ const names = [];
  if (mode === 'bars') {
    const list = bars(s), hue = (/** @type {Interval} */ [a, b]) => ['pink', 'blue', 'yellow'][b - a], y = (/** @type {number} */ i) => 7 - i;
    for (const x of [1, 2, 3]) { curve(`col${x}`, 0, [[x, 0.4], [x, 7.5]], `${AXIS}${DASH}`, false); names.push({ id: `v${x}`, text: `${x}`, color: 'ink', z: [x, 8] }); }
    for (let i = 0; i < 7; i++) { const b = list[i]; curve(`bar${i}`, 0, b && b[1] > b[0] ? [[b[0], y(i)], [b[1], y(i)]] : [], `stroke:var(--${b ? hue(b) : 'mute'});stroke-width:5;stroke-linecap:round`, false); }
    for (let n = 0; n < 3; n++) spots(`dots${n}`, list.flatMap((b, i) => (b[1] - b[0] === n ? range(n || 1).filter((_, j) => j <= n).map((u) => /** @type {V} */ ([b[0] + (n ? Math.round(u * n) : 0), y(i)])) : [])), ['pink', 'blue', 'yellow'][n], 13);
  } else if (mode === 'form') {
    const root = Math.sqrt(Math.max(0, s.m * s.m - 4)), ends = s.m < 2 ? [] : s.m === 2 ? [1] : [(s.m - root) / 2, (s.m + root) / 2];
    [0, 1].forEach((j) => { const a = ends[j]; curve(`zero${j}`, 0, a === undefined ? [] : a <= 1 ? [[0, 0], [6.4, 6.4 * a]] : [[0, 0], [6.4 / a, 6.4]], 'stroke:var(--yellow);stroke-width:1.5;stroke-dasharray:5 4', false); });
    const all = range(SIDE).flatMap((u) => range(SIDE).map((v) => /** @type {V} */ ([Math.round(u * SIDE), Math.round(v * SIDE)]))), q = (/** @type {V} */ [x, y]) => tits(s.m, x, y);
    spots('more', all.filter((z) => q(z) > 1), 'mute', 6); spots('one', all.filter((z) => q(z) === 1), 'green', 12); spots('nil', all.filter((z) => q(z) === 0 && z[0] + z[1]), 'yellow', 12); spots('neg', all.filter((z) => q(z) < 0), 'pink', 12);
    curve('ring', 0, range(48).map((u) => [s.x + 0.33 * Math.cos(2 * Math.PI * u), s.y + 0.33 * Math.sin(2 * Math.PI * u)]), 'stroke:var(--ink);stroke-width:2', false);
    mark('d', '', q([s.x, s.y]) === 1 ? 'green' : q([s.x, s.y]) < 0 ? 'pink' : q([s.x, s.y]) === 0 && s.x ? 'yellow' : 'blue', 0, [[s.x, s.y]]);
  } else if (mode === 'knit') {
    for (const b of ALL) for (const [n, c] of /** @type {[string, Interval][]} */ ([['u', [b[0] - 1, b[1]]], ['d', [b[0], b[1] - 1]]])) if (c[0] >= 1 && c[1] >= c[0]) {
      const p = px(0, place(b)), q = px(0, place(c)), L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], A = [p[0] + 10 * e[0], p[1] + 10 * e[1]], B = [q[0] - 10 * e[0], q[1] - 10 * e[1]];
      const wing = (/** @type {number} */ g) => `${(B[0] - 6 * e[0] - g * 3.5 * e[1]).toFixed(1)},${(B[1] - 6 * e[1] + g * 3.5 * e[0]).toFixed(1)}`;
      strokes.push({ id: `${n}${b}`, chart: 0, css: 'stroke:var(--mute);stroke-width:1.3', d: `M${A[0].toFixed(1)},${A[1].toFixed(1)}L${B[0].toFixed(1)},${B[1].toFixed(1)}M${wing(1)}L${B[0].toFixed(1)},${B[1].toFixed(1)}L${wing(-1)}` });
    }
    const T = translate(s.M), at = T && px(0, place(T));
    spots('all', ALL.filter((b) => !hom(s.M, b)).map(place), 'mute', 8); spots('hit', ALL.filter((b) => hom(s.M, b) && !same(b, s.M)).map(place), 'blue', 11);
    strokes.push({ id: 'tau', chart: 0, css: 'stroke:var(--green);stroke-width:2.5', d: at ? range(40).map((u, i) => `${i ? 'L' : 'M'}${(at[0] + 10 * Math.cos(2 * Math.PI * u)).toFixed(1)},${(at[1] + 10 * Math.sin(2 * Math.PI * u)).toFixed(1)}`).join('') : '' });
    mark('M', '', 'yellow', 0, [place(s.M)]); mark('N', '', 'pink', 0, [place(s.N)]);
    for (const [id, b, color] of /** @type {[string, Interval, string][]} */ ([['M', s.M, 'yellow'], ['N', s.N, 'pink']])) names.push({ id, text: id, color, z: place(b), up: 21 });
  } else {
    const hue = ['blue', 'green', 'pink', 'yellow'];
    curve('rim', 0, range(72).map((u) => [Math.cos(2 * Math.PI * u), Math.sin(2 * Math.PI * u)]), AXIS);
    directions(s).forEach(([x, y], i) => { const n = Math.hypot(x, y), e = /** @type {V} */ ([x / n, y / n]); curve(`l${i}`, 0, [[-e[0], -e[1]], e], `stroke:var(--${hue[i]});stroke-width:${i === 3 ? 2 : 3}${i === 3 ? ';stroke-dasharray:9 5' : ''}`); mark(`L${i + 1}`, String(i + 1), hue[i], 0, [e, [-e[0], -e[1]]], true); });
  }
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t, /** @type {number} */ p) => /** @type {[number, number]} */ ([Math.ceil(t.length * p * 0.62), Math.ceil(p * 1.35)]));
  for (const { id, text, color, z, up = 0 } of names) {
    const [cx, y] = px(0, z), cy = y - up, [a, b] = size(text, 14), label = { id, text, color, cx, cy, box: { x: cx - a / 2, y: cy - b / 2, w: a, h: b }, ok: true }, old = out.labels.findIndex((l) => l.id === id);
    if (old < 0) out.labels.push(label); else out.labels[old] = label;
  }
  if (mode !== 'form') for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // pictures, not plots: no axes
  return out;
}
