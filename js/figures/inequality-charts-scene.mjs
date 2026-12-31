// ABOUTME: The charts of the page on inequalities as data: four modes (means, young, spread, hardy), each with its
// ABOUTME: numbers, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (inequality-charts.mjs) uses the same call. Unit tests:
// scripts/test-inequality-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {[number, number, number]} T */
/** @typedef {'means' | 'young' | 'spread' | 'hardy'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  means: the first number
 * @property {number} b  means: the second number
 * @property {number} m  means: the power p
 * @property {number} p  young: the power p
 * @property {V} w  young: the point (u, v)
 * @property {T} x  spread: three whole numbers with the sum 12
 * @property {T} y  spread: three whole numbers with the sum 12
 * @property {number} s  hardy: the numbers are n^(-s)
 * @property {number} k  hardy: there are 10^k numbers
 */
/** @typedef {'a' | 'b' | 'm' | 'p' | 's' | 'k'} Key */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The power mean of two positive numbers; for p = 0 the geometric mean. @param {number} a @param {number} b @param {number} p */
export const mean = (a, b, p) => (Math.abs(p) < 1e-9 ? Math.sqrt(a * b) : ((a ** p + b ** p) / 2) ** (1 / p));

/** The partner q of p, with 1/p + 1/q = 1. @param {number} p */
export const partner = (p) => p / (p - 1);
/** The two areas u^p/p and v^q/q. @param {number} p @param {V} w @returns {V} */
export const areas = (p, [u, v]) => [u ** p / p, v ** partner(p) / partner(p)];
/** How much larger the sum of the areas is than uv. @param {State} s */
export const gap = (s) => { const [A, B] = areas(s.p, s.w); return A + B - s.w[0] * s.w[1]; };

const TOTAL = 12;
/** 0, the largest, the two largest, all three. @param {T} x */
export function sums(x) { const [a, b] = [...x].sort((i, j) => j - i); return [0, a, a + b, TOTAL]; }
/** Is y at least as even as x? @param {T} y @param {T} x */
export const below = (y, x) => { const s = sums(x); return sums(y).every((v, i) => v <= s[i]); };
/** @param {T} x */
export const squares = (x) => x[0] ** 2 + x[1] ** 2 + x[2] ** 2;
/** The place of a triple in the triangle. @param {T} x @returns {V} */
export const place = ([a, b, c]) => [(b - a) / 2, ((2 * c - a - b) * Math.sqrt(3)) / 6];
/** All triples of whole numbers with the sum 12. @type {T[]} */
export const TRIPLES = Array.from({ length: TOTAL + 1 }, (_, a) => Array.from({ length: TOTAL + 1 - a }, (_u, b) => /** @type {T} */ ([a, b, TOTAL - a - b]))).flat();

/** @type {{ s: number, list: number[] }} */
let last = { s: -1, list: [] };
const PER = 10; // values of the ratio per power of ten
/** The sum of the squares of the averages over the sum of the squares, for the first 10^(i/10) numbers n^(-s), i = 0 … 50. @param {number} s */
export function ratios(s) {
  if (last.s === s) return last.list;
  /** @type {number[]} */ const list = []; let sum = 0, one = 0, two = 0, n = 0;
  for (let i = 0; i <= 5 * PER; i++) { for (const to = Math.round(10 ** (i / PER)); n < to;) { n++; const a = n ** -s; sum += a; one += a * a; two += (sum / n) ** 2; } list.push(two / one); }
  last = { s, list }; return list;
}
/** The ratio for 10^k numbers. @param {State} s */
export const ratio = (s) => ratios(s.s)[s.k * PER];

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
const CHARTS = {
  means: [{ x: [0, 3], y: [0, 10], title: 'the numbers', every: { x: 1, y: 2 } }, { x: [-5, 5], y: [0, 10], title: 'mean for each p', every: { x: 5, y: 2 } }],
  young: [{ x: [0, 2.4], y: [0, 2.4], square: true, title: 'two areas', every: { x: 1, y: 1 } }, { x: [0, 3], y: [0, 2.8], title: 'both sides', every: { x: 1, y: 1 } }],
  spread: [{ x: [-6.6, 6.6], y: [-4.9, 8.3], square: true, title: 'the triples' }, { x: [0, 3.1], y: [0, 13], title: 'largest sums', every: { x: 1, y: 4 } }],
  hardy: [{ x: [0, 10.9], y: [0, 1.1], title: 'the first ten', every: { x: 2, y: 0.5 } }, { x: [0, 5.3], y: [0, 4.4], title: 'ratio over log N', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [640, 320];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  means: [], hardy: [],
  young: [{ id: 'w', name: 'the corner (u, v)', chart: 0 }],
  spread: [{ id: 'x', name: 'the triple x', chart: 0 }, { id: 'y', name: 'the triple y', chart: 0 }],
};
/** @typedef {{ key: Key, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  means: [{ key: 'a', label: '$a$', min: 1, max: 9, step: 1, digits: 0 }, { key: 'b', label: '$b$', min: 1, max: 9, step: 1, digits: 0 }, { key: 'm', label: '$p$', min: -5, max: 5, step: 0.5, digits: 1 }],
  young: [{ key: 'p', label: '$p$', min: 1.5, max: 3, step: 0.25, digits: 2 }],
  spread: [],
  hardy: [{ key: 's', label: '$s$', min: 0, max: 1.5, step: 0.05, digits: 2 }, { key: 'k', label: '$N$', min: 1, max: 5, step: 1, digits: 0 }],
};
/** What stands beside a slider. @param {Key} key @param {number} v */
export const shown = (key, v) => (key === 'k' ? String(10 ** v) : key === 'a' || key === 'b' ? String(v) : key === 'm' ? v.toFixed(1).replace('-', '−') : v.toFixed(2));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 2, b: 8, m: 1, p: 2, w: [1.2, 0.9], x: [1, 7, 4], y: [9, 2, 1], s: 1, k: 2 });
/** @param {Mode} _mode @param {State} s @param {Key} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
const grid = (/** @type {number} */ v) => Math.round(Math.max(0, Math.min(1.5, v)) * 20) / 20;
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'young' && id === 'w') return { ...s, w: [grid(z[0]), grid(z[1])] };
  if (mode === 'spread' && (id === 'x' || id === 'y')) { const far = (/** @type {T} */ t) => { const p = place(t); return Math.hypot(p[0] - z[0], p[1] - z[1]); }; return { ...s, [id]: TRIPLES.reduce((u, t) => (far(t) < far(u) ? t : u)) }; }
  return s;
}
/** One step with an arrow key. In the triangle, left and right move 1 between the first two numbers, up and down change the third. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'young') return moved(mode, s, id, [s.w[0] + by / 20, s.w[1] + up / 20]);
  if (mode !== 'spread') return s;
  let [a, b, c] = id === 'x' ? s.x : s.y; a -= by; b += by; c += up;
  if (up) { if (up > 0 === a >= b) a -= up; else b -= up; }
  return Math.min(a, b, c) < 0 ? s : { ...s, [id]: /** @type {T} */ ([a, b, c]) };
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const list = (/** @type {number[]} */ v) => `(${v.join(', ')})`;
/** What a screen reader says about the moving point. @param {Mode} mode @param {State} s @param {string} [id] */
export const describe = (mode, s, id) => (mode === 'young' ? `u = ${s.w[0]}, v = ${s.w[1]}` : mode === 'spread' ? (id === 'y' ? `y = ${list(s.y)}` : `x = ${list(s.x)}`) : '');
const num = (/** @type {number} */ v) => v.toFixed(2);
/** Rounded down, so that a number below 4 is never shown as 4. @param {number} v */
const down = (v) => (Math.floor(v * 1000 + 1e-6) / 1000).toFixed(3);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'means') return `$M_{${s.m}}(${s.a},${s.b})=${num(mean(s.a, s.b, s.m))}$. The arithmetic mean is $M_1=${num(mean(s.a, s.b, 1))}$, the geometric mean $M_0=${num(mean(s.a, s.b, 0))}$.`;
  if (mode === 'young') { const [A, B] = areas(s.p, s.w), eq = Math.abs(gap(s)) < 1e-9; return `$q=${num(partner(s.p))}$ and $uv=${(s.w[0] * s.w[1]).toFixed(3)}$. The two areas are $${A.toFixed(3)}$ and $${B.toFixed(3)}$, together $${(A + B).toFixed(3)}$. ${eq ? 'Both sides are equal.' : `The sum is larger by $${gap(s) < 0.0005 ? gap(s).toFixed(5) : gap(s).toFixed(3)}$.`}`; }
  if (mode === 'spread') { const yx = below(s.y, s.x), xy = below(s.x, s.y); return `$x=${list(s.x)}$, $y=${list(s.y)}$. ${yx && xy ? 'They are equal up to the order' : yx ? '$y\\prec x$: $y$ is more even than $x$' : xy ? '$x\\prec y$: $x$ is more even than $y$' : 'Neither $y\\prec x$ nor $x\\prec y$'}. The sums of squares are $${squares(s.x)}$ and $${squares(s.y)}.$`; }
  return `For the first $${10 ** s.k}$ numbers ${s.s ? `$n^{-${s.s}}$` : '$n^0=1$'} the sum of the squares of the averages is $${down(ratio(s))}$ times the sum of the squares.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  means: [
    {
      goal: 'Make the geometric mean $M_0$ equal to $6$, with $a\\ne b$.',
      check: (s) => (s.a === s.b ? '$a$ and $b$ are equal.' : s.a * s.b === 36 || `the geometric mean is $${num(mean(s.a, s.b, 0))}$.`),
      why: 'The geometric mean is $\\sqrt{ab}$, and $4\\cdot9=36$.',
      hint: 'Which product must $a$ and $b$ have?',
    },
    {
      goal: 'Make $M_p$ smaller than half of the arithmetic mean.',
      check: (s) => mean(s.a, s.b, s.m) < mean(s.a, s.b, 1) / 2 - 1e-9 || `$M_p$ is $${num(mean(s.a, s.b, s.m))}$, and half of the arithmetic mean is $${num(mean(s.a, s.b, 1) / 2)}$.`,
      why: 'For a negative $p$ the smaller number decides. When $p$ falls, $M_p$ tends to it.',
      hint: 'Take two very different numbers and a negative $p$.',
    },
    {
      goal: 'Choose $a$ and $b$ so that the geometric mean is larger than the arithmetic mean.',
      impossible: true,
      check: (s) => (s.a === s.b ? 'the two means are equal.' : 'the geometric mean is smaller.'),
      why: '$\\frac{a+b}2-\\sqrt{ab}=\\frac12(\\sqrt a-\\sqrt b)^2$, and a square is never negative.',
    },
  ],
  young: [
    {
      goal: 'Make both sides equal, with $u\\gt0$.',
      check: (s) => (!s.w[0] ? '$u$ is $0$.' : Math.abs(gap(s)) < 1e-9 || 'the sum of the areas is larger than $uv$.'),
      why: 'Both sides are equal exactly if the corner lies on the curve, that is, if $v=u^{p-1}$.',
      hint: 'Put the corner of the rectangle on the curve.',
    },
    {
      goal: 'Make both sides equal, with $u\\ne v$.',
      check: (s) => (s.w[0] === s.w[1] ? '$u$ and $v$ are equal.' : Math.abs(gap(s)) < 1e-9 || 'the sum of the areas is larger than $uv$.'),
      why: 'For $p=3$ the curve is $y=x^2$, and it goes through $(\\frac12,\\frac14)$. For $p=2$ it is the line $u=v$.',
      hint: 'Take $p=3$. Which curve do you see, and which simple points lie on it?',
    },
    {
      goal: 'Make the product $uv$ larger than the sum of the areas.',
      impossible: true,
      check: (s) => (Math.abs(gap(s)) < 1e-9 ? 'both sides are equal.' : 'the sum of the areas is larger.'),
      why: 'The two areas always cover the whole rectangle.',
    },
  ],
  spread: [
    {
      goal: 'Make $y$ more even than $x$, but not equal to $(4,4,4)$.',
      check: (s) => (squares(s.y) === 48 ? '$y$ is $(4,4,4)$.' : (below(s.y, s.x) && !below(s.x, s.y)) || '$y$ is not more even than $x$.'),
      why: 'Then $y$ lies inside the pink polygon, or on an edge of it. Its corners are the triples with the numbers of $x$ in another order.',
      hint: 'Move $y$ into the pink polygon.',
    },
    {
      goal: 'Place $x$ and $y$ so that neither is more even than the other.',
      check: (s) => (below(s.y, s.x) ? '$y$ is at least as even as $x$.' : !below(s.x, s.y) || '$x$ is at least as even as $y$.'),
      why: 'One of the two has the larger largest number, and the other one has the smaller smallest number. The two broken lines cross.',
      hint: 'Make the largest number of $y$ larger than that of $x$, and the smallest one larger, too.',
    },
    {
      goal: 'Find $y\\prec x$ for which $y$ has the larger sum of squares.',
      impossible: true,
      check: (s) => (!below(s.y, s.x) ? '$y\\prec x$ does not hold.' : 'the sum of squares of $y$ is not larger.'),
      why: 'Each step towards more even numbers makes the sum of squares smaller. The same is true for each convex function.',
    },
  ],
  hardy: [
    {
      goal: 'Make the ratio larger than $3$.',
      check: (s) => ratio(s) > 3 || `the ratio is $${down(ratio(s))}$.`,
      why: 'The more numbers you take, the nearer the best $s$ comes to $\\frac12$. There the ratio tends to $4$, but very slowly.',
      hint: 'Take many numbers, and try values of $s$ between $0.5$ and $0.7$.',
    },
    {
      goal: 'Make the ratio exactly $1$.',
      check: (s) => s.s === 0 || `the ratio is $${down(ratio(s))}$.`,
      why: 'For $s=0$ all numbers are $1$, and all averages are $1$, too.',
      hint: 'When does an average equal the last number?',
    },
    {
      goal: 'Make the ratio at least $4$.',
      impossible: true,
      check: (s) => `the ratio is $${down(ratio(s))}$.`,
      why: 'Hardy’s inequality forbids it, for these and for all other numbers $a_n\\ge0$. The proof is below.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
/** The curve y = t^e from t = 0 as long as it stays inside the frame. @param {number} e @param {number} to @param {number} [top] @returns {V[]} */
const power = (e, to, top = 2.4) => { const end = Math.min(to, top ** (1 / e)); return range(80).map((u) => [end * u, (end * u) ** e]); };
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark, strokes, px } = fig;
  /** @param {string} id @param {number} c @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, c, at, color, size) => strokes.push({ id, chart: c, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(c, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** A closed region with a wash. @param {string} id @param {number} c @param {V[]} zs @param {string} color @param {string} [more] */
  const region = (id, c, zs, color, more = 'stroke-width:1.6') => strokes.push({ id, chart: c, css: `fill:color-mix(in srgb, var(--${color}) 26%, transparent);stroke:var(--${color});${more}`, d: zs.length ? `${zs.map((z, i) => { const p = px(c, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')}Z` : '' });
  const box = (/** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ half) => /** @type {V[]} */ ([[x - half, y0], [x + half, y0], [x + half, y1], [x - half, y1]]);
  const flat = 'stroke:var(--blue);stroke-width:2.2;stroke-dasharray:6 5', bold = 'stroke:var(--yellow);stroke-width:3;stroke-linejoin:round;stroke-linecap:round';
  if (mode === 'means') {
    const m = mean(s.a, s.b, s.m); region('ba', 0, box(1, 0, s.a, 0.3), 'green'); region('bb', 0, box(2, 0, s.b, 0.3), 'green'); curve('level', 0, [[0, m], [3, m]], 'stroke:var(--pink);stroke-width:2.6', false);
    strokes.push({ id: 'ends', chart: 1, css: flat, d: [s.a, s.b].map((v) => { const p = px(1, [-5, v]), q = px(1, [5, v]); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
    curve('mean', 1, range(200).map((u) => /** @type {V} */ ([10 * u - 5, mean(s.a, s.b, 10 * u - 5)])), bold); dots('here', 1, [[s.m, m]], 'pink', 12);
  } else if (mode === 'young') {
    const e = s.p - 1, [u, v] = s.w, [A, B] = areas(s.p, s.w), up = power(e, v ** (1 / e)); up[up.length - 1] = [v ** (1 / e), v];
    region('A', 0, u ? [...power(e, u), [u, 0]] : [], 'blue'); region('B', 0, v ? [...up, [0, v]] : [], 'green');
    curve('curve', 0, power(e, 2.4), bold); curve('box', 0, [[0, v], [u, v], [u, 0]], 'stroke:var(--pink);stroke-width:2;stroke-dasharray:5 4', false); mark('w', '(u, v)', 'pink', 0, [s.w]);
    region('product', 1, u * v ? box(1, 0, u * v, 0.35) : [], 'pink'); region('sumA', 1, A ? box(2, 0, A, 0.35) : [], 'blue'); region('sumB', 1, B ? box(2, A, A + B, 0.35) : [], 'green');
  } else if (mode === 'spread') {
    curve('triangle', 0, [place([12, 0, 0]), place([0, 12, 0]), place([0, 0, 12]), place([12, 0, 0])], 'stroke:var(--mute);stroke-width:1.6;stroke-linejoin:round');
    const [a, b, c] = [...s.x].sort((i, j) => j - i), hex = /** @type {T[]} */ ([[a, b, c], [b, a, c], [c, a, b], [c, b, a], [b, c, a], [a, c, b]]); region('hexagon', 0, hex.map(place), 'pink');
    dots('even', 0, [[0, 0]], 'ink', 6); mark('x', 'x', 'pink', 0, [place(s.x)]); mark('y', 'y', 'blue', 0, [place(s.y)]);
    curve('sumsx', 1, sums(s.x).map((v, i) => [i, v]), 'stroke:var(--pink);stroke-width:3;stroke-linejoin:round'); curve('sumsy', 1, sums(s.y).map((v, i) => [i, v]), flat);
  } else {
    const ten = Array.from({ length: 10 }, (_, i) => (i + 1) ** -s.s); let sum = 0;
    strokes.push({ id: 'numbers', chart: 0, css: 'stroke:var(--yellow);stroke-width:7', d: ten.map((a, i) => { const p = px(0, [i + 1, 0]), q = px(0, [i + 1, a]); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
    dots('averages', 0, ten.map((a, i) => [i + 1, (sum += a) / (i + 1)]), 'blue', 9);
    curve('four', 1, [[0, 4], [5.3, 4]], flat, false); curve('ratio', 1, ratios(s.s).map((v, i) => [i / PER, v]), bold); dots('here', 1, [[s.k, ratio(s)]], 'pink', 12);
  }
  const out = fig.finish(), c = out.charts[0];
  /** Names below two bars at 1 and 2 in place of the numbers of the axis. @param {number} k @param {string[]} names */
  const named = (k, names) => { const f = out.charts[k]; f.ticks = f.ticks.filter(([p, q]) => p[1] === q[1]); f.tickLabels = f.tickLabels.filter((t) => t.axis === 'y' || t.value === 1 || t.value === 2).map((t) => (t.axis === 'y' ? t : { ...t, text: names[t.value - 1] })); };
  if (mode === 'means') named(0, ['a', 'b']);
  if (mode === 'young') named(1, ['uv', 'areas']);
  if (mode === 'spread') { c.spines = []; c.ticks = []; c.tickLabels = []; } // a picture, not a plot: no axes
  return out;
}
