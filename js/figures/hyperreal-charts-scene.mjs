// ABOUTME: The charts of the page on nonstandard analysis as data: four modes (sizes, vote, zoom, walk), each with its
// ABOUTME: numbers, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (hyperreal-charts.mjs) uses the same call. Unit tests:
// scripts/test-hyperreal-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'sizes' | 'vote' | 'zoom' | 'walk'} Mode */
/**
 * @typedef {object} State
 * @property {number} p  sizes: x is given by the numbers n^p
 * @property {number} q  sizes: y is given by the numbers c n^q
 * @property {number} c  sizes: the factor of y
 * @property {number} k  vote: the sequence is cos(pi k n / 3)
 * @property {number} r  vote: the numbers with the remainder r modulo 6 decide
 * @property {number} a  zoom: the place on the curve
 * @property {number} z  zoom: the window is 2^z times enlarged
 * @property {number} e  walk: the steps have the size N^(-e)
 * @property {number} j  walk: there are N = 4^j steps
 */
/** @typedef {'p' | 'q' | 'c' | 'k' | 'r' | 'a' | 'z' | 'e' | 'j'} Key */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The size of the number given by c n^p. @param {number} p @returns {'infinitesimal' | 'finite' | 'unlimited'} */
export const kind = (p) => (p < 0 ? 'infinitesimal' : p > 0 ? 'unlimited' : 'finite');
/** The sequence cos(pi k n / 3), exactly. @param {number} k @param {number} n */
export const wave = (k, n) => [1, 0.5, -0.5, -1, -0.5, 0.5][(k * n) % 6];
/** The curve |x^2 - 1|. @param {number} x */
export const curveAt = (x) => Math.abs(x * x - 1);
/** Does the curve have a corner at a? @param {number} a */
export const corner = (a) => Math.abs(Math.abs(a) - 1) < 1e-9;
/** The slope of the tangent, away from the corners. @param {number} a */
export const slope = (a) => (Math.abs(a) > 1 ? 2 * a : -2 * a) + 0;
/** The largest distance of the curve from its tangent in the window, over half of the width of the window. @param {State} s */
export function bend({ a, z }) { const h = 2 ** -z; return Math.max(...range(200).map((u) => { const t = (2 * u - 1) * h; return Math.abs(curveAt(a + t) - curveAt(a) - slope(a) * t) / h; })); }

const LONGEST = 6;
/** Steps +1 and -1, always the same ones. */
const STEPS = (() => { let v = 20251; return Array.from({ length: 4 ** LONGEST }, () => { v = (v * 48271) % 2147483647; return v % 2 ? 1 : -1; }); })();
/** The heights of the walk. @param {State} s @returns {V[]} */
export function path({ e, j }) { const N = 4 ** j, d = N ** -e; let y = 0; return [[0, 0], ...STEPS.slice(0, N).map((v, i) => /** @type {V} */ ([(i + 1) / N, (y += v) * d]))]; }
/** The typical distance from 0 at the end: the root of the mean square. @param {number} e @param {number} j */
export const typical = (e, j) => 4 ** (j * (0.5 - e));
/** The sum of the sizes of all steps. @param {number} e @param {number} j */
export const length = (e, j) => 4 ** (j * (1 - e));

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
const CHARTS = {
  sizes: [{ x: [0, 20.6], y: [0, 9.6], title: 'x and y', every: { x: 5, y: 2 } }, { x: [0, 20.6], y: [0, 9.6], title: 'the product xy', every: { x: 5, y: 2 } }],
  vote: [{ x: [-1.4, 1.4], y: [-1.4, 1.4], square: true, title: 'n modulo 6' }, { x: [-0.6, 17.6], y: [-1.25, 1.25], title: 'the sequence', every: { x: 6, y: 1 } }],
  zoom: [{ x: [-2, 2], y: [0, 3.2], title: 'the curve', every: { x: 1, y: 1 } }, { x: [-1, 1], y: [-1, 1], square: true, title: 'the window' }],
  walk: [{ x: [0, 1], y: [-4, 4], title: 'the walk', every: { x: 0.5, y: 2 } }, { x: [0, 6.4], y: [0, 4], title: 'typical end', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [640, 320];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { sizes: [{ id: 'nx', chart: 0, bare: true }, { id: 'ny', chart: 0, bare: true }], vote: [0, 1, 2, 3, 4, 5].map((i) => ({ id: `n${i}`, chart: 0, bare: true })), zoom: [], walk: [] };
/** @typedef {{ key: Key, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  sizes: [{ key: 'p', label: '$p$', min: -2, max: 2, step: 0.5, digits: 1 }, { key: 'q', label: '$q$', min: -2, max: 2, step: 0.5, digits: 1 }, { key: 'c', label: '$c$', min: 1, max: 7, step: 1, digits: 0 }],
  vote: [{ key: 'k', label: '$k$', min: 1, max: 3, step: 1, digits: 0 }, { key: 'r', label: '$r$', min: 0, max: 5, step: 1, digits: 0 }],
  zoom: [{ key: 'a', label: '$a$', min: -1.8, max: 1.8, step: 0.1, digits: 1 }, { key: 'z', label: 'zoom', min: 0, max: 10, step: 1, digits: 0 }],
  walk: [{ key: 'e', label: '$e$', min: 0.25, max: 1, step: 0.05, digits: 2 }, { key: 'j', label: '$N$', min: 1, max: 6, step: 1, digits: 0 }],
};
/** What stands beside a slider. @param {Key} key @param {number} v */
export const shown = (key, v) => (key === 'z' ? `${2 ** v}×` : key === 'j' ? String(4 ** v) : key === 'e' ? v.toFixed(2) : key === 'p' || key === 'q' || key === 'a' ? v.toFixed(1).replace('-', '−') : String(v));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ p: -1, q: 0.5, c: 2, k: 1, r: 0, a: 0.6, z: 1, e: 0.7, j: 3 });
/** @param {Mode} _mode @param {State} s @param {Key} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
/** Nothing moves here but the sliders. @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z @returns {State} */
export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _by @param {number} _up @returns {State} */
export const nudged = (_mode, s, _id, _by, _up) => s;
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }
/** @param {Mode} _mode @param {State} _s @param {string} [_id] */
export const describe = (_mode, _s, _id) => '';

/** A power of n in TeX. @param {number} c @param {number} p */
const power = (c, p) => (p === 0 ? String(c) : `${c === 1 ? '' : c}n${p === 1 ? '' : `^{${p}}`}`);
/** @param {number} c @param {number} p */
const says = (c, p) => (p === 0 ? `finite, with the standard part $${c}$` : kind(p));
const half = (/** @type {number} */ v) => (Math.abs(v) === 0.5 ? `${v < 0 ? '-' : ''}\\tfrac12` : String(v));
/** @param {number} v */
const num = (v) => (v >= 0.01 || v === 0 ? String(+v.toFixed(3)) : v.toFixed(5));
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'sizes') return `$x=[${power(1, s.p)}]$ is ${says(1, s.p)}. $y=[${power(s.c, s.q)}]$ is ${says(s.c, s.q)}. The product $xy=[${power(s.c, s.p + s.q)}]$ is ${says(s.c, s.p + s.q)}.`;
  if (mode === 'vote') return `$k=${s.k}$. The numbers $n$ with the remainder $${s.r}$ form a large set. On it $s_n=${half(wave(s.k, s.r))}$. So $[s_n]=${half(wave(s.k, s.r))}$.`;
  if (mode === 'zoom') return corner(s.a) ? `At $a=${s.a}$ the curve has a corner. The window is $${2 ** s.z}$ times enlarged, and the corner stays at each zoom.` : `At $a=${s.a}$ the tangent has the slope $${+slope(s.a).toFixed(1)}$. The window is $${2 ** s.z}$ times enlarged. In it the curve leaves the tangent by up to $${num(100 * bend(s))}\\,\\%$ of half its width.`;
  return `$N=${4 ** s.j}$ steps of the size $N^{-${s.e}}=${num(4 ** (-s.j * s.e))}$. The typical end is at the distance $${num(typical(s.e, s.j))}$ from $0$. All steps together have the length $${num(length(s.e, s.j))}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  sizes: [
    {
      goal: 'Let $x$ be infinitesimal and $y$ unlimited, and make $xy$ finite with the standard part $6$.',
      check: (s) => (s.p >= 0 ? '$x$ is not infinitesimal.' : s.q <= 0 ? '$y$ is not unlimited.' : s.p + s.q ? `$xy$ is ${kind(s.p + s.q)}.` : s.c === 6 || `the standard part of $xy$ is $${s.c}$.`),
      why: 'For $q=-p$ the powers of $n$ cancel, and only $c$ is left.',
      hint: 'First choose $q$ so that the powers cancel.',
    },
    {
      goal: 'Let $x$ be infinitesimal and make $xy$ unlimited.',
      check: (s) => (s.p >= 0 ? '$x$ is not infinitesimal.' : s.p + s.q > 0 || `$xy$ is ${says(s.c, s.p + s.q)}.`),
      why: 'Here $y$ is so large that it wins. So “infinitesimal times unlimited” can be anything. One must look at the two numbers.',
      hint: '$y$ must grow faster than $x$ falls.',
    },
    {
      goal: 'Let $x$ and $y$ be infinitesimal, and make $xy$ finite with a standard part that is not $0$.',
      impossible: true,
      check: (s) => (s.p >= 0 ? '$x$ is not infinitesimal.' : s.q >= 0 ? '$y$ is not infinitesimal.' : '$xy$ is infinitesimal, too.'),
      why: 'If $|x|$ and $|y|$ are smaller than each positive real number, then $|xy|\\lt|x|$ is, too.',
    },
  ],
  vote: [
    {
      goal: 'Take $k=1$ and make $[s_n]=\\tfrac12$.',
      check: (s) => (s.k !== 1 ? '$k$ is not $1$.' : wave(s.k, s.r) === 0.5 || `$[s_n]=${half(wave(s.k, s.r))}$.`),
      why: 'On the numbers with the remainder $1$, and also on those with the remainder $5$, all $s_n$ are $\\tfrac12$.',
      hint: 'For which $n$ is $s_n=\\tfrac12$?',
    },
    {
      goal: 'Find a sequence with only two values, and make $[s_n]=-1$.',
      check: (s) => (s.k === 1 ? 'the sequence has more than two values.' : s.k === 2 ? 'the sequence has only two values, but $-1$ is not one of them.' : wave(s.k, s.r) === -1 || `$[s_n]=${half(wave(s.k, s.r))}$.`),
      why: 'For $k=3$ the sequence is $1,-1,1,-1,\\dots$ Either the even or the odd numbers form a large set, never both.',
      hint: 'Look for $1,-1,1,-1,\\dots$, and let odd numbers decide.',
    },
    {
      goal: 'Make $[s_n]=0$.',
      impossible: true,
      check: (s) => `$[s_n]=${half(wave(s.k, s.r))}$.`,
      why: 'Each sequence has only finitely many values, and $0$ is not among them. One of these values is taken on a large set.',
    },
  ],
  zoom: [
    {
      goal: 'Make the curve leave its tangent by less than $1\\,\\%$.',
      check: (s) => (corner(s.a) ? 'there is no tangent at a corner.' : bend(s) < 0.01 || `it leaves the tangent by $${num(100 * bend(s))}\\,\\%$.`),
      why: 'With each step the window becomes half as wide, and the curve leaves the tangent half as much. With an infinite zoom only an infinitesimal difference is left.',
      hint: 'Stay away from the corners and enlarge more.',
    },
    {
      goal: 'Find a place where the tangent is horizontal, and enlarge at least $16$ times.',
      check: (s) => (corner(s.a) ? 'there is no tangent at a corner.' : s.a !== 0 ? `the slope is $${+slope(s.a).toFixed(1)}$.` : s.z >= 4 || 'the zoom is too small.'),
      why: 'At $a=0$ the curve is $1-x^2$, and the slope is the standard part of $\\frac{-\\varepsilon^2}\\varepsilon=-\\varepsilon$, which is $0$.',
      hint: 'Where does the curve have a top?',
    },
    {
      goal: 'Go to $a=1$ and enlarge until the corner is gone.',
      impossible: true,
      check: (s) => (s.a !== 1 ? '$a$ is not $1$.' : 'the corner is still there.'),
      why: 'To the right of $1$ the slope is near $2$, to the left near $-2$. The two quotients have different standard parts, so there is no derivative.',
    },
  ],
  walk: [
    {
      goal: 'Choose $e$ so that the typical end is at the distance $1$ for each $N$.',
      check: (s) => Math.abs(s.e - 0.5) < 1e-9 || `for this $e$ the distance ${s.e < 0.5 ? 'grows' : 'falls'} with $N$.`,
      why: 'The mean square of the end is $N\\cdot N^{-2e}$. It is $1$ for each $N$ exactly if $e=\\tfrac12$.',
      hint: 'How large is the square of the end, on average, after $N$ steps?',
    },
    {
      goal: 'Choose $e$ so that all steps together have the length $1$ for each $N$.',
      check: (s) => Math.abs(s.e - 1) < 1e-9 || 'the length grows with $N$.',
      why: 'The length is $N\\cdot N^{-e}$. For $e=1$ the walk moves with the speed $1$. But then it hardly gets away from $0$.',
      hint: '$N$ steps of which size have the length $1$ together?',
    },
    {
      goal: 'Choose $e$ so that the length stays bounded for all $N$, and the typical end does not come to $0$.',
      impossible: true,
      check: (s) => (s.e >= 1 - 1e-9 ? 'the typical end comes to $0$.' : 'the length grows without a bound.'),
      why: 'A bounded length needs $e\\ge1$, and an end away from $0$ needs $e\\le\\tfrac12$. So the paths of Brownian motion have infinite length.',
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
  const flat = 'stroke:var(--blue);stroke-width:2.2;stroke-dasharray:6 5', bold = 'stroke:var(--yellow);stroke-width:3;stroke-linejoin:round;stroke-linecap:round';
  if (mode === 'sizes') {
    const terms = (/** @type {number} */ c, /** @type {number} */ p) => Array.from({ length: 20 }, (_, i) => /** @type {V} */ ([i + 1, c * (i + 1) ** p])).filter((z) => z[1] <= 8);
    const xs = terms(1, s.p), ys = terms(s.c, s.q); dots('xs', 0, xs, 'pink', 8); dots('ys', 0, ys, 'blue', 5); dots('products', 1, terms(s.c, s.p + s.q), 'yellow', 8);
    // The names stand in a key: the first terms can lie on each other.
    dots('keyx', 0, [[13, 8.9]], 'pink', 8); dots('keyy', 0, [[17, 8.9]], 'blue', 5); mark('nx', 'x', 'ink', 0, [[13, 8.9]], 'right'); mark('ny', 'y', 'ink', 0, [[17, 8.9]], 'right');
  } else if (mode === 'vote') {
    const spot = (/** @type {number} */ n, far = 1) => /** @type {V} */ ([far * Math.cos((Math.PI * n) / 3), far * Math.sin((Math.PI * n) / 3)]), all = Array.from({ length: 18 }, (_, n) => n);
    curve('hexagon', 0, [0, 1, 2, 3, 4, 5, 0].map((n) => spot(n)), 'stroke:var(--mute);stroke-width:1.6'); dots('corners', 0, [0, 1, 2, 3, 4, 5].map((n) => spot(n)), 'mute', 9); dots('winner', 0, [spot(s.r)], 'pink', 15);
    for (let i = 0; i < 6; i++) mark(`n${i}`, String(i), i === s.r ? 'pink' : 'ink', 0, [spot(i, 1.28)], true);
    curve('value', 1, [[-0.6, wave(s.k, s.r)], [17.6, wave(s.k, s.r)]], flat, false); dots('others', 1, all.filter((n) => n % 6 !== s.r).map((n) => [n, wave(s.k, n)]), 'mute', 7); dots('large', 1, all.filter((n) => n % 6 === s.r).map((n) => [n, wave(s.k, n)]), 'pink', 11);
  } else if (mode === 'zoom') {
    const y0 = curveAt(s.a), H = 2 ** -s.z; pieces('curve', 0, within(range(400).map((u) => /** @type {V} */ ([4 * u - 2, curveAt(4 * u - 2)])), 0, 3.2), bold);
    const l = Math.max(s.a - H, -2), r = Math.min(s.a + H, 2), b = Math.max(y0 - H, 0), t = Math.min(y0 + H, 3.2); pieces('window', 0, [[[l, b], [r, b], [r, t], [l, t], [l, b]]], 'stroke:var(--pink);stroke-width:2'); dots('place', 0, [[s.a, y0]], 'pink', 9);
    pieces('frame', 1, [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]], 'stroke:var(--pink);stroke-width:2');
    pieces('near', 1, within(range(400).map((u) => /** @type {V} */ ([2 * u - 1, (curveAt(s.a + (2 * u - 1) * H) - y0) / H])), -1, 1), bold);
    pieces('tangent', 1, corner(s.a) ? [] : within([[-1, -slope(s.a)], [1, slope(s.a)]], -1, 1), flat); dots('middle', 1, [[0, 0]], 'pink', 9);
  } else {
    pieces('walk', 0, within(path(s), -4, 4), 'stroke:var(--yellow);stroke-width:1.8;stroke-linejoin:round');
    curve('one', 1, [[0, 1], [6.4, 1]], flat, false); pieces('typical', 1, within(range(120).map((u) => /** @type {V} */ ([6 * u, typical(s.e, 6 * u)])), 0, 4), bold); const y = typical(s.e, s.j); dots('here', 1, y <= 4 ? [[s.j, y]] : [], 'pink', 12);
  }
  const out = fig.finish();
  const bare = mode === 'vote' ? out.charts[0] : mode === 'zoom' ? out.charts[1] : null; if (bare) { bare.spines = []; bare.ticks = []; bare.tickLabels = []; } // a picture, not a plot: no axes
  if (mode === 'walk') { const c = out.charts[1]; c.ticks = c.ticks.filter(([p, q]) => p[1] === q[1]); c.tickLabels = c.tickLabels.filter((t) => t.axis === 'y' || t.value === 1 || t.value === 3 || t.value === 6).map((t) => (t.axis === 'y' ? t : { ...t, text: String(4 ** t.value) })); } // N in place of its logarithm
  return out;
}
