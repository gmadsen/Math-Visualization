// ABOUTME: The charts of the page on symbolic dynamics as data: four modes (graph, word, code, rule), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (shift-charts.mjs) uses the same call. Unit tests:
// scripts/test-shift-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'graph' | 'word' | 'code' | 'rule'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  graph: arrows from 1 to 1
 * @property {number} b  graph: arrows from 1 to 2
 * @property {number} c  graph: arrows from 2 to 1
 * @property {number} d  graph: arrows from 2 to 2
 * @property {number} s  word: the place of the slope in the list SLOPES
 * @property {number} n  word: the length of the words that are counted
 * @property {number} m  code: the denominator of x
 * @property {number} k  code: the numerator of x
 * @property {number} r  rule: the number of the rule
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The largest eigenvalue of the matrix of the graph. @param {State} s */
export const growth = ({ a, b, c, d }) => (a + d + Math.sqrt((a - d) ** 2 + 4 * b * c)) / 2;
/** The number of points with σⁿx = x: the trace of the n-th power. @param {State} s @param {number} n */
export function cycles({ a, b, c, d }, n) { let p = [1, 0, 0, 1]; for (let i = 0; i < n; i++) p = [p[0] * a + p[1] * c, p[0] * b + p[1] * d, p[2] * a + p[3] * c, p[2] * b + p[3] * d]; return p[0] + p[3]; }

/** The slopes, from small to large; `q` is the denominator, 0 for an irrational slope. */
export const SLOPES = [
  { v: 1 / 3, q: 3, tex: '\\tfrac13' }, { v: 3 / 8, q: 8, tex: '\\tfrac38' }, { v: 2 / 5, q: 5, tex: '\\tfrac25' }, { v: Math.SQRT2 - 1, q: 0, tex: '\\sqrt2-1' }, { v: 1 / 2, q: 2, tex: '\\tfrac12' },
  { v: (Math.sqrt(5) - 1) / 2, q: 0, tex: '\\tfrac{\\sqrt5-1}2' }, { v: 5 / 8, q: 8, tex: '\\tfrac58' }, { v: 2 / 3, q: 3, tex: '\\tfrac23' },
];
const START = 0.1;
export const height = (/** @type {number} */ v, /** @type {number} */ k) => Math.floor(k * v + START);
/** Letter k of the word of a slope: 1 if the staircase under the line goes up after step k. @param {number} v @param {number} k */
export const letter = (v, k) => height(v, k + 1) - height(v, k);
/** The different words of length n in the sequence, in the order in which they first occur. @param {State} s @returns {string[]} */
export function wordList({ s, n }) { const all = new Set(), w = Array.from({ length: 300 + n }, (_, k) => letter(SLOPES[s].v, k)).join(''); for (let i = 0; i < 300; i++) all.add(w.slice(i, i + n)); return [...all]; }
/** The number of different words of length n in the sequence. @param {State} s */
export const words = (s) => wordList(s).length;

/** The orbit of k/m under doubling, as numerators: how many steps come before the cycle, and how long the cycle is. @param {State} s */
export function path({ k, m }) { const seen = /** @type {number[]} */ ([]); let x = k; while (!seen.includes(x)) { seen.push(x); x = (2 * x) % m; } const at = seen.indexOf(x); return { orbit: seen, before: at, period: seen.length - at }; }
export const digits = (/** @type {State} */ { k, m }, /** @type {number} */ n) => { let x = k, out = ''; for (let i = 0; i < n; i++) { out += 2 * x >= m ? '1' : '0'; x = (2 * x) % m; } return out; };

/** What a rule makes of three neighbours. @param {number} r @param {number} a @param {number} b @param {number} c */
export const next = (r, a, b, c) => (r >> (4 * a + 2 * b + c)) & 1;
const PAIRS = [0, 1, 2, 3];
/** Whether every row of the whole line has a row before it: no word may be without one. @param {number} r */
export function onto(r) {
  const seen = new Set([15]), todo = [15];
  while (todo.length) { const S = /** @type {number} */ (todo.pop()); for (const o of [0, 1]) { let T = 0; for (const p of PAIRS) if ((S >> p) & 1) for (const c of [0, 1]) if (next(r, p >> 1, p & 1, c) === o) T |= 1 << (((p & 1) << 1) | c); if (!T) return false; if (!seen.has(T)) { seen.add(T); todo.push(T); } } }
  return true;
}
/** Whether two different rows of the whole line never have the same next row. @param {number} r */
export function oneToOne(r) {
  let nodes = PAIRS.flatMap((p) => PAIRS.map((q) => 4 * p + q)); const go = (/** @type {number} */ x) => [0, 1].flatMap((c) => [0, 1].flatMap((e) => { const p = x >> 2, q = x & 3; return next(r, p >> 1, p & 1, c) === next(r, q >> 1, q & 1, e) ? [4 * (((p & 1) << 1) | c) + (((q & 1) << 1) | e)] : []; }));
  for (;;) { const keep = nodes.filter((x) => go(x).some((y) => nodes.includes(y)) && nodes.some((y) => go(y).includes(x))); if (keep.length === nodes.length) break; nodes = keep; }
  return nodes.every((x) => x >> 2 === (x & 3));
}
export const WIDE = 40, DEEP = 40;
const FIRST = Array.from('1011001110100010111101001100010110001101', Number);
/** The rows of cells that a rule makes, on a ring. @param {number} r @returns {number[][]} */
export function rows(r) { const out = [FIRST]; while (out.length < DEEP) { const x = out[out.length - 1]; out.push(x.map((_, i) => next(r, x[(i + WIDE - 1) % WIDE], x[i], x[(i + 1) % WIDE]))); } return out; }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  graph: [{ x: [-3, 3], y: [-3, 3], square: true, title: '' }],
  word: [{ x: [-0.3, 27], y: [-2, 14.2], even: true, left: 12, title: '' }],
  code: [{ x: [0, 1], y: [0, 1], square: true, title: '', every: { x: 0.5, y: 0.5 } }],
  rule: [{ x: [0, WIDE], y: [0, DEEP], square: true, title: '' }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [420, 340];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { graph: [{ id: 'n-1', chart: 0, bare: true }, { id: 'n-2', chart: 0, bare: true }], word: [], code: [{ id: 'x', name: 'the point x', chart: 0 }], rule: [] };
/** @typedef {{ key: 'a' | 'b' | 'c' | 'd' | 's' | 'n' | 'm' | 'r', label: string, min: number, max: number, step: number, digits: number }} Slider */
const count = (/** @type {'a' | 'b' | 'c' | 'd'} */ key, /** @type {string} */ label) => ({ key, label, min: 0, max: 2, step: 1, digits: 0 });
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  graph: [count('a', 'loops at 1'), count('b', '1 to 2'), count('c', '2 to 1'), count('d', 'loops at 2')],
  word: [{ key: 's', label: 'slope number', min: 0, max: SLOPES.length - 1, step: 1, digits: 0 }, { key: 'n', label: 'word length', min: 1, max: 9, step: 1, digits: 0 }],
  code: [{ key: 'm', label: 'denominator', min: 2, max: 16, step: 1, digits: 0 }], rule: [{ key: 'r', label: 'rule', min: 0, max: 255, step: 1, digits: 0 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 1, b: 1, c: 0, d: 1, s: 1, n: 3, m: 5, k: 3, r: 110 });
/** The state after a slider moved. With a new denominator x stays as near as it can. @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v, ...(key === 'm' ? { k: Math.min(v - 1, Math.round((s.k * v) / s.m)) } : {}) });
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export const moved = (mode, s, id, z) => (mode === 'code' && id === 'x' ? { ...s, k: Math.min(s.m - 1, Math.max(0, Math.round(z[0] * s.m))) } : s);
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export const nudged = (mode, s, id, by, up) => moved(mode, s, id, [(s.k + by + up) / s.m, 0]);
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const rational = (/** @type {State} */ s) => { let [a, b] = [s.k, s.m]; while (b) [a, b] = [b, a % b]; return s.k ? `\\tfrac{${s.k / a}}{${s.m / a}}` : '0'; };
/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'code' ? `x = ${s.k}/${s.m}` : '');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'graph') { const l = growth(s); return l ? `$\\lambda=${l.toFixed(2)}$. There ${cycles(s, 1) === 1 ? 'is' : 'are'} $${cycles(s, 1)}$ fixed ${cycles(s, 1) === 1 ? 'point' : 'points'}, and $${cycles(s, 2)}$ ${cycles(s, 2) === 1 ? 'point' : 'points'} with $\\sigma^2x=x$.` : 'No path is infinite in both directions, so the shift is empty.'; }
  if (mode === 'word') { const p = SLOPES[s.s], w = words(s); return `Slope $${p.tex}\\approx${p.v.toFixed(3)}$: $${w}$ different words of the length $${s.n}$. ${p.q ? `The sequence has the period $${p.q}$.` : 'The sequence has no period.'}`; }
  if (mode === 'code') { const p = path(s); return `$x=${rational(s)}=0.${digits(s, 12)}\\dots$ in base $2$. ${p.before ? `After $${p.before}$ ${p.before === 1 ? 'step' : 'steps'} the orbit repeats with the period $${p.period}$.` : `The orbit is periodic, with the period $${p.period}$.`}`; }
  return `Rule $${s.r}$ is ${onto(s.r) ? '' : 'not '}surjective and ${oneToOne(s.r) ? '' : 'not '}injective.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const now = (/** @type {State} */ s) => `here $\\lambda=${growth(s).toFixed(2)}$.`, both = (/** @type {State} */ s) => `it is ${onto(s.r) ? '' : 'not '}surjective and ${oneToOne(s.r) ? '' : 'not '}injective.`;
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  graph: [
    {
      goal: 'Get $\\lambda\\approx1.62$, the golden ratio.',
      check: (s) => Math.abs(growth(s) - 1.618) < 0.001 || now(s),
      why: 'One loop, and one arrow in each direction. If you write $1$ for a step to the vertex without a loop, and $0$ for each other step, you get all sequences without $11$. The numbers of words are Fibonacci numbers.',
      hint: 'You need three arrows, and one of them is a loop.',
    },
    {
      goal: 'Get $\\lambda=2$ without any loop.',
      check: (s) => (s.a + s.d ? 'there is a loop.' : growth(s) === 2 || now(s)),
      why: 'Two arrows in each direction. At every step there are two choices, as in the full shift. But this shift has no fixed point, so the two are not the same.',
      hint: 'At each vertex you need two choices.',
    },
    {
      goal: 'Get a $\\lambda$ between $1.1$ and $1.4$.',
      impossible: true,
      check: now,
      why: 'If $\\lambda>1$, then there are two different cycles that meet. With two vertices the smallest value is $\\sqrt2\\approx1.41$. Larger graphs give smaller values above $1$.',
    },
  ],
  word: [
    {
      goal: 'Find a sequence with at most as many different words as the word length.',
      check: (s) => words(s) <= s.n || `there are $${words(s)}$ words of the length $${s.n}$.`,
      why: 'The slope is rational with a denominator of at most this length. Then the sequence repeats, and there are only as many words as the period says.',
      hint: 'Take a rational slope and make the words longer.',
    },
    {
      goal: 'Find a sequence without a period, and count at least $8$ different words.',
      check: (s) => (SLOPES[s.s].q ? 'this sequence has a period.' : words(s) >= 8 || `there are only $${words(s)}$ words.`),
      why: 'For an irrational slope there are exactly $n+1$ words of each length $n$.',
      hint: 'Take a slope with a root in it.',
    },
    {
      goal: 'Find a sequence without a period that has at most $n$ words of some length $n$.',
      impossible: true,
      check: (s) => (SLOPES[s.s].q ? 'this sequence has a period.' : `there are $${words(s)}$ words of the length $${s.n}$.`),
      why: 'No sequence at all can do this. It is the theorem of Morse and Hedlund, which follows below.',
    },
  ],
  code: [
    {
      goal: 'Find a point with the period $3$.',
      check: (s) => { const p = path(s); return p.before ? 'the point itself does not come back.' : p.period === 3 || `the period is $${p.period}$.`; },
      why: 'The digits repeat after three places, for example $0.001001\\dots=\\tfrac17$. In general $x=2^3x-j$ for an integer $j$, so $x=\\tfrac j7$.',
      hint: 'Three doublings multiply by $8$. For which denominator does this change nothing?',
    },
    {
      goal: 'Find a point that never comes back to itself.',
      check: (s) => path(s).before > 0 || 'this point comes back.',
      why: 'The denominator is even. Its digits repeat only after some time, and so $x$ is reached only at the start.',
      hint: 'Try an even denominator.',
    },
    {
      goal: 'Find an $x$ whose digits are all $1$ from some place on.',
      impossible: true,
      check: () => 'the digits do not end like this.',
      why: 'The orbit would come to $0.111\\dots=1$. But the intervals $[0,\\tfrac12)$ and $[\\tfrac12,1)$ contain no such point: $\\tfrac12$ gets the digits $1000\\dots$ and not $0111\\dots$. This is the small gap between the points and the sequences.',
    },
  ],
  rule: [
    {
      goal: 'Find a rule that is injective and changes some rows.',
      check: (s) => (s.r === 204 ? 'this rule changes nothing.' : oneToOne(s.r) || both(s)),
      why: 'There are only five: move the row to the left ($170$) or to the right ($240$), exchange $0$ and $1$ ($51$), or do both ($85$ and $15$).',
      hint: 'The rule that copies the right neighbour has the number $2+8+32+128$.',
    },
    {
      goal: 'Find a rule that is surjective, but not injective.',
      check: (s) => (onto(s.r) && !oneToOne(s.r)) || both(s),
      why: 'An example is rule $90$: the new cell is the sum of its two neighbours modulo $2$. Every row has exactly four rows before it.',
      hint: 'Try $90$.',
    },
    {
      goal: 'Find a rule that is injective, but not surjective.',
      impossible: true,
      check: both,
      why: 'If a rule is injective, it permutes the rows of each period. So every periodic row is reached. The periodic rows come near to every row, and the set of the rows that are reached is closed.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TITLES = { graph: 'a graph with two vertices', word: 'the staircase, and each word once', code: 'the map and the way of x', rule: 'the first row and what follows' };
const range = (/** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => i / n);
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
  if (mode === 'graph') {
    const A = /** @type {V} */ ([-1.4, 0]), B = /** @type {V} */ ([1.4, 0]), R = 0.34;
    /** A curved arrow through points, with its head at the end. @param {string} id @param {V[]} zs @param {string} color */
    const bent = (id, zs, color) => {
      const p = zs.map((z) => px(0, z)), n = p.length, q = p[n - 1], b = p[n - 4], l = Math.hypot(q[0] - b[0], q[1] - b[1]), e = [(q[0] - b[0]) / l, (q[1] - b[1]) / l], m = [q[0] - 9 * e[0], q[1] - 9 * e[1]], f = (/** @type {number} */ x) => x.toFixed(1);
      strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:2.5`, d: p.slice(0, n - 3).concat([/** @type {V} */ (m)]).map((z, i) => `${i ? 'L' : 'M'}${f(z[0])},${f(z[1])}`).join('') });
      strokes.push({ id: `${id}-head`, chart: 0, css: `stroke:none;fill:var(--${color})`, d: `M${f(q[0])},${f(q[1])}L${f(m[0] - 5 * e[1])},${f(m[1] + 5 * e[0])}L${f(m[0] + 5 * e[1])},${f(m[1] - 5 * e[0])}Z` });
    };
    /** An arc between the vertices, `lift` high in the middle. @param {V} p @param {V} q @param {number} lift @returns {V[]} */
    const arc = (p, q, lift) => range(40).map((t) => /** @type {V} */ ([p[0] + t * (q[0] - p[0]), lift * 4 * t * (1 - t)])).filter((z) => Math.hypot(z[0] - p[0], z[1]) > R + 0.02 && Math.hypot(z[0] - q[0], z[1]) > R + 0.06);
    for (let i = 0; i < s.b; i++) bent(`b${i}`, arc(A, B, 0.6 + 0.9 * i), 'green'); for (let i = 0; i < s.c; i++) bent(`c${i}`, arc(B, A, -0.6 - 0.9 * i), 'pink');
    /** A loop on the outer side of a vertex. @param {V} p @param {number} side @param {number} r @returns {V[]} */
    const loop = (p, side, r) => range(60).map((t) => /** @type {V} */ ([p[0] + side * (r - r * Math.cos(2 * Math.PI * t)), r * Math.sin(2 * Math.PI * t)])).filter((z) => Math.hypot(z[0] - p[0], z[1]) > R + 0.04);
    for (let i = 0; i < s.a; i++) bent(`a${i}`, loop(A, -1, 0.42 + 0.26 * i), 'blue'); for (let i = 0; i < s.d; i++) bent(`d${i}`, loop(B, 1, 0.42 + 0.26 * i), 'blue');
    loops('rooms', [A, B].map((p) => range(40).map((t) => /** @type {V} */ ([p[0] + R * Math.cos(2 * Math.PI * t), p[1] + R * Math.sin(2 * Math.PI * t)]))), 'stroke:var(--ink);stroke-width:2;fill:var(--panel2)');
  } else if (mode === 'word') {
    const v = SLOPES[s.s].v, L = 16; lines('net', [...range(16).map((t) => /** @type {[V, V]} */ ([[16 * t, 0], [16 * t, 14]])), ...range(14).map((t) => /** @type {[V, V]} */ ([[0, 14 * t], [16, 14 * t]]))], 'stroke:var(--line);stroke-width:1');
    curve('line', 0, [[0, START], [L, L * v + START]], 'stroke:var(--yellow);stroke-width:2.5');
    const steps = /** @type {V[]} */ ([[0, 0]]); for (let k = 0; k < L; k++) { steps.push([k + 1, height(v, k)]); if (letter(v, k)) steps.push([k + 1, height(v, k + 1)]); }
    curve('stairs', 0, steps, 'stroke:var(--green);stroke-width:3;stroke-linejoin:round');
    // The letters under the staircase, and to the right the different words of length n, one in a row. The first word is framed in both places.
    const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ wide, /** @type {number} */ e) => /** @type {V[]} */ ([[x + e, y + e], [x + wide - e, y + e], [x + wide - e, y + 1 - e], [x + e, y + 1 - e]]);
    const list = wordList(s), X = 17.6, row = (/** @type {number} */ i) => 12.8 - 1.45 * i;
    const cells = [...Array.from({ length: L }, (_, k) => ({ one: letter(v, k), at: box(k, -1.7, 1, 0.08) })), ...list.flatMap((w, i) => [...w].map((c, k) => ({ one: +c, at: box(X + k, row(i), 1, 0.08) })))];
    for (const [one, id, color] of /** @type {const} */ ([[1, 'ones', 'pink'], [0, 'zeros', 'blue']])) loops(id, cells.filter((c) => c.one === one).map((c) => c.at), `stroke:none;fill:var(--${color})`);
    loops('word', [box(0, -1.7, s.n, -0.1), box(X, row(0), s.n, -0.1)], 'stroke:var(--ink);stroke-width:2;fill:none');
  } else if (mode === 'code') {
    curve('same', 0, [[0, 0], [1, 1]], `stroke:var(--mute);stroke-width:1.5${DASH}`); curve('up0', 0, [[0, 0], [0.5, 1]], 'stroke:var(--blue);stroke-width:3'); curve('up1', 0, [[0.5, 0], [1, 1]], 'stroke:var(--pink);stroke-width:3');
    const { orbit } = path(s), way = /** @type {V[]} */ ([[s.k / s.m, 0]]); for (const k of orbit) { const x = k / s.m, y = ((2 * k) % s.m) / s.m; way.push([x, y], [y, y]); }
    curve('way', 0, way, 'stroke:var(--green);stroke-width:2'); mark('x', 'x', 'yellow', 0, [[s.k / s.m, 0]]);
  } else {
    // Neighbours in a row are drawn as one block, which keeps the path short.
    const blocks = /** @type {V[][]} */ ([]); rows(s.r).forEach((x, j) => { for (let i = 0; i < WIDE; i++) if (x[i]) { let e = i; while (e < WIDE && x[e]) e++; blocks.push([[i, DEEP - j], [e, DEEP - j], [e, DEEP - j - 1], [i, DEEP - j - 1]]); i = e; } });
    loops('frame', [[[0, 0], [WIDE, 0], [WIDE, DEEP], [0, DEEP]]], 'stroke:var(--line);stroke-width:1.5'); loops('first', blocks.filter((z) => z[0][1] === DEEP), 'stroke:none;fill:var(--yellow)'); loops('cells', blocks.filter((z) => z[0][1] < DEEP), 'stroke:none;fill:var(--blue)');
  }
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t) => /** @type {[number, number]} */ ([8 * t.length, 17]));
  if (mode === 'graph') for (const [id, text, x] of /** @type {const} */ ([['n-1', '1', -1.4], ['n-2', '2', 1.4]])) { const [cx, cy] = px(0, [x, 0]), [a, b] = size(text, 14); out.labels.push({ id, text, color: 'yellow', cx, cy, box: { x: cx - a / 2, y: cy - b / 2, w: a, h: b }, ok: true }); }
  if (mode !== 'code') for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // pictures, not plots: no axes
  return out;
}
