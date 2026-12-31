// ABOUTME: The charts of the page on noncommutative rings as data: four modes (square, blocks, weyl, words), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (ring-charts.mjs) uses the same call. Unit tests:
// scripts/test-ring-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'square' | 'blocks' | 'weyl' | 'words'} Mode */
/**
 * @typedef {object} State
 * @property {number} k  square: the direction that A sends to 0, in degrees
 * @property {number} i  square: the direction of all images, in degrees
 * @property {number} a  blocks: the size of the first block
 * @property {number} b  blocks: the size of the second block
 * @property {number} m  weyl: the power of ∂
 * @property {number} n  weyl: the power of x
 * @property {number} f  words: the number of the first forbidden word
 * @property {number} g  words: the number of the second forbidden word
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const rad = (/** @type {number} */ d) => (d * Math.PI) / 180;
/** The matrix of rank one that sends the direction k to 0 and the unit vector across it to the unit vector in direction i. @param {State} s @returns {[V, V]} */
export function matrix({ k, i }) { const u = [Math.cos(rad(i)), Math.sin(rad(i))], v = [-Math.sin(rad(k)), Math.cos(rad(k))]; return [[u[0] * v[0], u[0] * v[1]], [u[1] * v[0], u[1] * v[1]]]; }
/** The number t with A² = tA. @param {State} s */
export const factor = ({ k, i }) => { const t = Math.sin(rad(i - k)); return Math.abs(t) < 1e-12 ? 0 : t; };

export const SIZE = 6;
/** The sizes of the diagonal blocks. The last one takes what is left, and a block may be missing. @param {State} s */
export const sizes = ({ a, b }) => { const s = Math.min(b, SIZE - a); return [a, s, SIZE - a - s].filter((v) => v > 0); };
/** The number of entries in the diagonal blocks and above them. @param {State} s */
export function parts(s) { const d = sizes(s).reduce((t, v) => t + v * v, 0); return { diagonal: d, above: (SIZE * SIZE - d) / 2 }; }

const choose = (/** @type {number} */ n, /** @type {number} */ k) => { let r = 1; for (let j = 1; j <= k; j++) r = (r * (n - k + j)) / j; return Math.round(r); };
/** The numbers in ∂^m x^n = Σ c_j x^(n−j) ∂^(m−j). @param {number} m @param {number} n */
export const order = (m, n) => Array.from({ length: Math.min(m, n) + 1 }, (_, j) => { let f = 1; for (let i = 2; i <= j; i++) f *= i; return f * choose(m, j) * choose(n, j); });

/** The words that can be forbidden; number 0 forbids nothing. */
export const WORDS = ['', 'xx', 'xy', 'yx', 'yy', 'xxx', 'xxy', 'xyx', 'xyy', 'yxx', 'yxy', 'yyx', 'yyy'];
export const LONG = 8;
/** How many words of each length from 0 to LONG contain none of the forbidden words. @param {State} s @param {number} [long] */
export function counts({ f, g }, long = LONG) { const no = [WORDS[f], WORDS[g]].filter(Boolean); let now = ['']; const out = [1]; for (let l = 1; l <= long; l++) { now = now.flatMap((w) => [`${w}x`, `${w}y`]).filter((w) => !no.some((q) => w.endsWith(q))); out.push(now.length); } return out; }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  square: [{ square: true, x: [-1.15, 1.15], y: [-1.15, 1.15], title: 'a circle and its images', every: { x: 1, y: 1 } }],
  blocks: [{ square: true, x: [0, SIZE], y: [0, SIZE], title: 'the entries that are used', every: { x: 9, y: 9 } }],
  weyl: [{ x: [-0.6, 6.6], y: [0, 1], title: 'share of each term', every: { x: 1, y: 0.5 } }],
  words: [{ x: [-0.5, LONG + 0.5], y: [0, 16], title: 'length across, number of words up', every: { x: 1, y: 4 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'square' || mode === 'blocks' ? [440, 340] : [640, 280]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { square: [], blocks: [], weyl: [], words: [] };
/** @typedef {{ key: keyof State, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  square: [{ key: 'k', label: 'to $0$', min: 0, max: 180, step: 15, digits: 0 }, { key: 'i', label: 'images', min: 0, max: 180, step: 15, digits: 0 }],
  blocks: [{ key: 'a', label: 'first', min: 1, max: SIZE, step: 1, digits: 0 }, { key: 'b', label: 'second', min: 0, max: SIZE - 1, step: 1, digits: 0 }],
  weyl: [{ key: 'm', label: '$m$', min: 0, max: 6, step: 1, digits: 0 }, { key: 'n', label: '$n$', min: 0, max: 6, step: 1, digits: 0 }],
  words: [{ key: 'f', label: 'first', min: 0, max: WORDS.length - 1, step: 1, digits: 0 }, { key: 'g', label: 'second', min: 0, max: WORDS.length - 1, step: 1, digits: 0 }],
};
/** What stands beside a slider: a word in place of its number. @param {keyof State} key @param {number} v */
export const shown = (key, v) => (key === 'f' || key === 'g' ? WORDS[v] || 'none' : String(v));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ k: 0, i: 60, a: 2, b: 2, m: 1, n: 3, f: 0, g: 1 });
/** @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => { const o = { ...s, [key]: v }; return { ...o, b: Math.min(o.b, SIZE - o.a) }; };
/** No point of these charts can be dragged. @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z @returns {State} */
export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _by @param {number} _up @returns {State} */
export const nudged = (_mode, s, _id, _by, _up) => s;
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

/** What a screen reader says about moving points: there are none. @param {Mode} _mode @param {State} _s */
export const describe = (_mode, _s) => '';
const pow = (/** @type {string} */ v, /** @type {number} */ e) => (e === 0 ? '' : e === 1 ? v : `${v}^{${e}}`);
/** x^p ∂^q with its number, in TeX. @param {number} c @param {number} p @param {number} q */
const term = (c, p, q) => { const w = `${pow('x', p)}${pow('\\partial ', q)}`; return `${c === 1 && w ? '' : c}${w}` || '1'; };
/** The ring that remains when the part above the diagonal is taken away, in TeX. @param {State} s */
const product = (s) => sizes(s).map((n) => (n === 1 ? 'K' : `M_{${n}}(K)`)).join('\\times ');
/** @param {State} s */
const forbidden = (s) => [...new Set([WORDS[s.f], WORDS[s.g]].filter(Boolean))].map((w) => `$${w}$`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'square') { const t = factor(s); return t === 0 ? '$A^2=0$, although $A\\ne0$.' : t === 1 ? '$A^2=A$.' : `$A^2=${t === -1 ? '-A' : `${t.toFixed(2)}\\,A`}$.`; }
  if (mode === 'blocks') { const p = parts(s); return `The radical has the dimension $${p.above}$. Without it the ring $${product(s)}$ remains, of the dimension $${p.diagonal}$.`; }
  if (mode === 'weyl') { const c = order(s.m, s.n), left = `${pow('\\partial ', s.m)}${pow('x', s.n)}` || '1'; return `$${left}=${c.map((v, j) => term(v, s.n - j, s.m - j)).join('+')}$`; }
  const w = forbidden(s), c = counts(s); return `${w.length === 0 ? 'Nothing is forbidden' : `Forbidden: ${w.join(' and ')}`}. Numbers of words: $${c.join(',\\ ')},\\ \\dots$`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  square: [
    {
      goal: 'Find an $A$ with $A^2=0$.',
      check: (s) => factor(s) === 0 || '$A^2$ is not $0$.',
      why: 'The images lie in the direction that $A$ sends to $0$. So the second step kills everything. Such an $A$ is called nilpotent.',
      hint: 'The images should be sent to $0$ in the second step.',
    },
    {
      goal: 'Find an $A$ with $A^2=A$.',
      check: (s) => factor(s) === 1 || '$A^2$ is not $A$.',
      why: 'Then $A$ is a projection. The ring has many of them, and they split it into pieces: $1=A+(1-A)$.',
      hint: 'The two directions should be perpendicular. If you get $-A$, turn one of them by $180^\\circ$.',
    },
    {
      goal: 'Find an $A$ with $A^2\\ne0$, but $A^3=0$.',
      impossible: true,
      check: (s) => (factor(s) === 0 ? 'here $A^2=0$.' : '$A^3$ is not $0$.'),
      why: 'Here $A^2=tA$ with a number $t$, so $A^3=t^2A$. This is $0$ only for $t=0$, and then $A^2=0$ as well. For larger matrices it is possible.',
    },
  ],
  blocks: [
    {
      goal: 'Make the radical $0$.',
      check: (s) => parts(s).above === 0 || `it has the dimension $${parts(s).above}$.`,
      why: 'With one block we have the full ring $M_6(K)$. Its only two-sided ideals are $0$ and the ring itself.',
      hint: 'How many blocks may there be?',
    },
    {
      goal: 'Make $K\\times M_2(K)\\times M_3(K)$ remain, in any order.',
      check: (s) => sizes(s).slice().sort().join() === '1,2,3' || `now $${product(s)}$ remains.`,
      why: 'The blocks have the sizes $1$, $2$ and $3$. The radical has the dimension $1\\cdot2+1\\cdot3+2\\cdot3=11$.',
      hint: 'The three sizes have the sum $6$.',
    },
    {
      goal: 'Make the radical larger than what remains.',
      impossible: true,
      check: (s) => `the dimensions are $${parts(s).above}$ and $${parts(s).diagonal}$.`,
      why: 'For three blocks of the sizes $p,q,r$ the radical has the dimension $pq+pr+qr$, and this is never more than $p^2+q^2+r^2$. With more blocks it is possible.',
    },
  ],
  weyl: [
    {
      goal: 'Make a product with exactly four terms.',
      check: (s) => order(s.m, s.n).length === 4 || `it has $${order(s.m, s.n).length}$ ${order(s.m, s.n).length === 1 ? 'term' : 'terms'}.`,
      why: 'Each time a $\\partial$ passes an $x$, a term with one $x$ and one $\\partial$ less appears. So the number of terms is one more than the smaller exponent.',
      hint: 'The smaller of the two exponents counts.',
    },
    {
      goal: 'Make a product in which the term with the largest number has no $\\partial$ and no $x$ left.',
      check: (s) => { const c = order(s.m, s.n), top = Math.max(...c); return s.m === 0 || s.n === 0 ? 'one of the exponents is $0$.' : s.m !== s.n ? 'in each term an $x$ or a $\\partial$ is left.' : c[c.length - 1] === top || 'another term has the largest number.'; },
      why: 'The last term of $\\partial^nx^n$ is $n!$. For $n=1$ both numbers are $1$. For larger $n$ the terms in the middle win.',
      hint: 'Take $m=n$, and make them small.',
    },
    {
      goal: 'Take $m,n\\ge1$ and make $\\partial^mx^n=x^n\\partial^m$.',
      impossible: true,
      check: (s) => (s.m === 0 || s.n === 0 ? 'one of the exponents is $0$.' : `the difference begins with $${term(order(s.m, s.n)[1], s.n - 1, s.m - 1)}$.`),
      why: 'The second term has the number $mn$, which is not $0$. If one counts modulo a prime $p$, it is possible: there $x^p$ commutes with $\\partial$.',
    },
  ],
  words: [
    {
      goal: 'Make the numbers $1,2,3,4,5,\\dots$',
      check: (s) => counts(s).every((v, l) => v === l + 1) || 'the numbers are different.',
      why: 'If $yx$ is forbidden, only the words $x\\cdots xy\\cdots y$ are left. There are as many as monomials in two commuting variables.',
      hint: 'Which word must one forbid, so that all $x$ stand before all $y$?',
    },
    {
      goal: 'Make the numbers $1,2,2,2,2,\\dots$',
      check: (s) => counts(s).every((v, l) => v === (l ? 2 : 1)) || 'the numbers are different.',
      why: 'For example, without $xx$ and $yy$ only $xyxy\\cdots$ and $yxyx\\cdots$ are left.',
      hint: 'Forbid two words of the length $2$.',
    },
    {
      goal: 'Let only finitely many words be left.',
      impossible: true,
      check: (s) => `there are $${counts(s)[LONG]}$ words of the length $8$.`,
      why: 'The words $xxx\\cdots$, $yyy\\cdots$ and $xyxy\\cdots$ have no common piece of the length $2$ or more. So two forbidden words cannot stop all three.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, strokes, px } = fig;
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** A filled rectangle in the units of the chart. @param {string} id @param {V[][]} boxes lower left and upper right corner @param {string} css */
  const boxes = (id, boxes, css) => strokes.push({ id, chart: 0, css, d: boxes.map(([p, q]) => { const [a, b] = px(0, p), [c, d] = px(0, q); return `M${a.toFixed(1)},${b.toFixed(1)}L${c.toFixed(1)},${b.toFixed(1)}L${c.toFixed(1)},${d.toFixed(1)}L${a.toFixed(1)},${d.toFixed(1)}Z`; }).join('') });
  if (mode === 'square') {
    const t = factor(s), u = /** @type {V} */ ([Math.cos(rad(s.i)), Math.sin(rad(s.i))]), v = /** @type {V} */ ([Math.cos(rad(s.k)), Math.sin(rad(s.k))]), at = (/** @type {V} */ z, /** @type {number} */ r) => /** @type {V} */ ([r * z[0], r * z[1]]);
    curve('circle', 0, Array.from({ length: 121 }, (_, j) => /** @type {V} */ ([Math.cos(rad(3 * j)), Math.sin(rad(3 * j))])), 'stroke:var(--mute);stroke-width:1.6', false);
    curve('to-zero', 0, [at(v, -1), at(v, 1)], 'stroke:var(--blue);stroke-width:2.4;stroke-dasharray:6 5', false);
    curve('image', 0, [at(u, -1), at(u, 1)], 'stroke:var(--yellow);stroke-width:3', false); dots('image-ends', [at(u, -1), at(u, 1)], 'yellow', 9);
    if (t) curve('image-2', 0, [at(u, -t), at(u, t)], 'stroke:var(--pink);stroke-width:7', false); dots('image-2-ends', t ? [at(u, -t), at(u, t)] : [[0, 0]], 'pink', 12);
  } else if (mode === 'blocks') {
    /** @type {V[][]} */
    const d = [];
    /** @type {V[][]} */
    const up = []; let from = 0;
    for (const n of sizes(s)) { d.push([[from, SIZE - from - n], [from + n, SIZE - from]]); if (from + n < SIZE) up.push([[from + n, SIZE - from - n], [SIZE, SIZE - from]]); from += n; }
    boxes('above', up, 'fill:color-mix(in srgb, var(--pink) 45%, transparent);stroke:none'); boxes('blocks', d, 'fill:color-mix(in srgb, var(--yellow) 60%, transparent);stroke:none');
    strokes.push({ id: 'grid', chart: 0, css: 'stroke:var(--mute);stroke-width:1.2', d: Array.from({ length: SIZE + 1 }, (_, j) => [px(0, [j, 0]), px(0, [j, SIZE]), px(0, [0, j]), px(0, [SIZE, j])]).map(([a, b, c, e]) => `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}M${c[0].toFixed(1)},${c[1].toFixed(1)}L${e[0].toFixed(1)},${e[1].toFixed(1)}`).join('') });
  } else {
    const c = mode === 'weyl' ? order(s.m, s.n) : counts(s), sum = mode === 'weyl' ? c.reduce((a, b) => a + b, 0) : 1, top = CHARTS[mode][0].y[1];
    /** @type {V[][]} */ const in_ = [];
    /** @type {V[]} */ const over = [];
    c.forEach((v, j) => { const x = mode === 'weyl' ? s.n - j : j, y = v / sum; in_.push([[x - 0.32, 0], [x + 0.32, Math.min(y, top)]]); if (y > top) over.push([x, top]); });
    boxes('bars', mode === 'weyl' ? in_.slice(1) : in_, 'fill:var(--yellow);stroke:none'); if (mode === 'weyl') boxes('first', in_.slice(0, 1), 'fill:var(--blue);stroke:none');
    if (over.length) strokes.push({ id: 'over', chart: 0, css: 'stroke:var(--on-accent);stroke-width:2.5;fill:none', d: over.map((z) => { const [x, y] = px(0, z); return `M${(x - 6).toFixed(1)},${(y + 14).toFixed(1)}L${x.toFixed(1)},${(y + 7).toFixed(1)}L${(x + 6).toFixed(1)},${(y + 14).toFixed(1)}`; }).join('') });
  }
  const out = fig.finish(); if (mode === 'blocks') for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; }
  return out;
}
