// ABOUTME: The order-of-composition figure (mobius-transformations w-order) as data: two maps applied to one number in
// ABOUTME: both orders, each order a column of number lines read downwards, and the reader's guess for the second.
// @ts-check
//
// Each column follows the point map by map; the verdict on the guess applies
// the product of the matrices once. No DOM and no library. Unit tests:
// scripts/test-mobius-coordinates.mjs.

import { num, tex } from './complex-text.mjs';
import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';
import { INFINITY, apply, finite, point, value } from './projective-line.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./projective-line.mjs').Mat} Mat */
/** A real number, or null for infinity. @typedef {number | null} Num */
/** @typedef {{ first: string, second: string, x: Num, guess: Num, revealed: boolean }} State */

/** Integer entries, by rows. @type {Record<string, { label: string, tex: string, m: [number, number, number, number] }>} */
export const MAPS = {
  shift: { label: '$z+1$', tex: 'z+1', m: [1, 1, 0, 1] },
  recip: { label: '$1/z$', tex: '1/z', m: [0, 1, 1, 0] },
  double: { label: '$2z$', tex: '2z', m: [2, 0, 0, 1] },
  negate: { label: '$-z$', tex: '-z', m: [-1, 0, 0, 1] },
};
/** @type {State} */
export const START = { first: 'recip', second: 'shift', x: 2, guess: -2, revealed: false };
export const HALF = 4, NEAR = 0.15, CATCH = 0.1;
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;

/** The product p·q: q acts first. @param {string} p @param {string} q @returns {[number, number, number, number]} */
export function product(p, q) {
  const [a, b, c, d] = MAPS[p].m, [e, f, g, h] = MAPS[q].m;
  return [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
}
const P = (/** @type {Num} */ x) => (x === null ? INFINITY : finite(x));
const N = (/** @type {import('./projective-line.mjs').P1} */ p) => { const v = value(p); return v ? +v[0].toFixed(12) + 0 : null; };
/** @param {[number, number, number, number]} m @returns {Mat} */
const mat = ([a, b, c, d]) => [[[a, 0], [b, 0]], [[c, 0], [d, 0]]];

/** The three stops of x under `first`, then `second`. @param {string} first @param {string} second @param {Num} x @returns {Num[]} */
export function path(first, second, x) {
  const one = apply(mat(MAPS[first].m), P(x));
  return [x, N(one), N(apply(mat(MAPS[second].m), one))];
}
/** Where the swapped order sends x, by the matrix product, and how far the guess is. @param {State} s @returns {{ forced: Num, off: number | null }} */
export function verdict(s) {
  const [a, b, c, d] = product(s.first, s.second), x = s.x;
  const p = x === null ? a : a * x + b, q = x === null ? c : c * x + d;
  const forced = N(point([p, 0], [q, 0]));
  return { forced, off: forced === null || s.guess === null ? (forced === s.guess ? 0 : null) : Math.abs(forced - s.guess) };
}

const matrix = (/** @type {number[]} */ [a, b, c, d]) => `\\begin{pmatrix}${a}&${b}\\\\${c}&${d}\\end{pmatrix}`;
const t = (/** @type {Num} */ x) => tex(x === null ? null : [x, 0]);
/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const left = path(s.first, s.second, s.x)[2], v = verdict(s);
  const one = `$QP = ${matrix(product(s.second, s.first))}$ sends $${t(s.x)}$ to $${t(left)}$.`;
  if (!s.revealed) return `${one}\n$G$ is your guess for where $PQ$ sends it.`;
  const two = `$PQ = ${matrix(product(s.first, s.second))}$ sends it to $${t(v.forced)}$`;
  return `${one}\n${two}${v.off === 0 ? ': your $G$.' : v.off === null ? ', not $G$.' : `, $${num(v.off, 2)}$ from $G$.`}`;
}

export const MARKS = [
  { id: 'a1' }, { id: 'a2' }, { id: 'b0' }, { id: 'b1' }, { id: 'b2', face: 'diamond' },
  { id: 'a0', name: 'z' }, { id: 'G', name: 'G', hollow: true },
];
const PAD = { left: 14, right: 40, top: 30, bottom: 26 };
/** @param {string} s @param {number} px @returns {[number, number]} */
const estimateSize = (s, px) => [Math.ceil(s.length * px * 0.62), Math.ceil(px * 1.35)];

/**
 * Both columns in a w×h px frame, side by side, or stacked when it is taller
 * than wide. Infinity has a place of its own right of each line.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, cw = stacked ? w : w / 2, ch = stacked ? h / 2 : h;
  const cols = [0, 1].map((k) => {
    const x = (stacked ? 0 : k * cw) + PAD.left, y = (stacked ? k * ch : 0) + PAD.top, pw = cw - PAD.left - PAD.right, ph = ch - PAD.top - PAD.bottom;
    const f = plotFrame({ w, h, pad: { left: x, right: w - x - pw, top: y, bottom: h - y - ph }, x: [-HALF, HALF], y: [0, 2], tickPx: TICK_PX, measure });
    const rows = [y + 14, y + ph / 2 + 7, y + ph];
    // Only the bottom line carries the numbers; there is no vertical scale.
    return { plot: { x: 0, y: 0, w, h }, spines: /** @type {[Pt, Pt][]} */ (rows.map((r) => [[x, r], [x + pw, r]])), rows, x, pw,
      ticks: f.ticks.filter(([a, b]) => a[0] === b[0]), tickLabels: f.tickLabels.filter((q) => q.axis === 'x') };
  });
  const inf = (/** @type {number} */ k) => cols[k].x + cols[k].pw + 22;
  /** @type {(k: number, row: number, z: Num) => Pt | null} */
  const at = (k, row, z) => (z === null ? [inf(k), cols[k].rows[row]] : Math.abs(z) <= HALF + 1e-9 ? [cols[k].x + ((z + HALF) / (2 * HALF)) * cols[k].pw, cols[k].rows[row]] : null);
  const one = path(s.first, s.second, s.x), two = path(s.second, s.first, s.x), right = s.revealed && verdict(s).off === 0;
  /** @type {{ id: string, text: string, p: Pt | null, color: string }[]} */
  const all = [
    { id: 'a0', text: 'z', p: at(0, 0, one[0]), color: 'yellow' }, { id: 'a1', text: 'P(z)', p: at(0, 1, one[1]), color: 'blue' }, { id: 'a2', text: 'Q(P(z))', p: at(0, 2, one[2]), color: 'green' },
    { id: 'b0', text: 'z', p: at(1, 0, two[0]), color: 'yellow' },
    { id: 'b1', text: 'Q(z)', p: s.revealed ? at(1, 1, two[1]) : null, color: 'blue' },
    { id: 'b2', text: 'P(Q(z))', p: s.revealed && !right ? at(1, 2, two[2]) : null, color: 'green' },
    { id: 'G', text: right ? 'G = P(Q(z))' : 'G', p: at(1, 2, s.guess), color: 'pink' },
  ];
  const seen = all.flatMap((q) => (q.p ? [{ ...q, p: q.p }] : []));
  /** The way from one line to the next; a stop outside the lines leaves a gap. @type {(k: number, stops: Num[], n: number) => string} */
  const way = (k, stops, n) => [0, 1].slice(0, n).map((r) => { const p = at(k, r, stops[r]), q = at(k, r + 1, stops[r + 1]); return p && q ? `M${p.map((v) => v.toFixed(1)).join()}L${q.map((v) => v.toFixed(1)).join()}` : ''; }).join('');
  const css = 'stroke:color-mix(in srgb, var(--green) 70%, var(--panel));stroke-width:2;stroke-dasharray:5 4';
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'wayA', d: way(0, one, 2), css, chart: null }, { id: 'wayB', d: s.revealed ? way(1, two, 2) : '', css, chart: null },
    { id: 'infinity', d: cols.map((c, k) => c.rows.map((r) => `M${inf(k) - 9},${r}a9,9 0 1 0 18,0a9,9 0 1 0 -18,0`).join('')).join(''), css: 'stroke:var(--mute);stroke-width:1', chart: null },
  ];
  const dots = seen.map(({ id, p, color }) => ({ id, p, color }));
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h }, lines: [...cols.flatMap((c) => c.spines)],
    boxes: [...cols.flatMap((c) => c.tickLabels.map((q) => q.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...cols.map((c) => boxAt(c.x + c.pw / 2, c.rows[0] - 34, c.pw, 18))],
    labels: seen.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.p, RADIUS, lw, lh) }; }),
  });
  const labels = seen.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] }));
  const outside = (/** @type {[string, Num][]} */ qs) => qs.filter(([, z]) => z !== null && Math.abs(z) > HALF + 1e-9).map(([name]) => `${name} is outside`).join(' · ');
  const captions = cols.flatMap((c, k) => [
    { id: `title${k}`, text: k === 0 ? 'P first, then Q' : 'Q first, then P', left: c.x, cy: c.rows[0] - 32 },
    { id: `note${k}`, text: k === 0 ? outside([['z', one[0]], ['P(z)', one[1]], ['Q(P(z))', one[2]]]) : s.revealed ? outside([['Q(z)', two[1]], ['P(Q(z))', two[2]]]) : '', right: w - c.x - c.pw - 34, cy: c.rows[0] - 32 },
    { id: `inf${k}`, text: '∞', right: w - inf(k) - 6, cy: c.rows[2] + 17 },
  ]);
  return { w, h, charts: cols, strokes, dots, labels, captions, right, infinityX: [inf(0), inf(1)] };
}

/** The number under a pixel's x in column k, in steps of 0.05; null in infinity's place. @param {ReturnType<typeof scene>} sc @param {number} k @param {Pt} px @returns {Num} */
export function numberAt(sc, k, [x]) {
  const c = sc.charts[k];
  if (x > c.x + c.pw + 11) return null;
  return Math.min(HALF, Math.max(-HALF, Math.round((((x - c.x) / c.pw) * 2 * HALF - HALF) * 20) / 20)) + 0;
}
