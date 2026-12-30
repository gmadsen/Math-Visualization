// ABOUTME: The "linear map becomes a fraction" figure (mobius-transformations w-lines) as data: a 2×2 matrix acting on
// ABOUTME: lines through 0 in the real plane, or on points of the complex chart, the reader's guess, and the picture.
// @ts-check
//
// The picture applies the matrix to [X, Y] (homogeneous); the verdict on the
// guess computes (ax + b)/(cx + d) from the chart value x, a separate sum.
// No DOM and no library. Unit tests: scripts/test-mobius-coordinates.mjs.

import { num, tex } from './complex-text.mjs';
import { aroundPoint, boxAt, clipLine, clipSegment, placeLabels, plotFrame } from './layout.mjs';
import { EPS, abs, add, arcNear, bracket, det, imageCircle, line, mul, point, scale, sub, value } from './projective-line.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** @typedef {import('./projective-line.mjs').Mat} Mat */
/** @typedef {import('./complex-text.mjs').Val} Val */
/** @typedef {'lines' | 'chart'} View  real lines through 0, or points of the complex plane */
/** `v` is the vector [X, Y] itself, not scaled: its length is drawn. @typedef {{ m: Mat, v: [Cx, Cx], guess: Val, view: View, revealed: boolean }} State */

/** @type {(a: number, b: number, c: number, d: number) => Mat} */
const real = (a, b, c, d) => [[[a, 0], [b, 0]], [[c, 0], [d, 0]]];
/** In menu order. @type {Record<string, { label: string, m: Mat, v: [Cx, Cx], guess: Val, view: View }>} */
export const EXAMPLES = {
  reciprocal: { label: 'reciprocal, $1/x$', m: real(0, 1, 1, 0), v: [[1, 0], [2, 0]], guess: [-1, 0], view: 'lines' },
  translation: { label: 'translation, $x+1$', m: real(1, 1, 0, 1), v: [[1, 0], [2, 0]], guess: [-1, 0], view: 'lines' },
  dilation: { label: 'dilation, $2x$', m: real(2, 0, 0, 1), v: [[1, 0], [1, 0]], guess: [-1, 0], view: 'lines' },
  mixed: { label: 'all four entries', m: real(1, 1, 1, -1), v: [[2, 0], [1, 0]], guess: [-1, 0], view: 'lines' },
  rankone: { label: 'determinant zero', m: real(1, 1, 1, 1), v: [[1, 0], [2, 0]], guess: [-1, 0], view: 'lines' },
  rotation: { label: 'rotation, $iz$', m: [[[0, 1], [0, 0]], [[0, 0], [1, 0]]], v: [[2, 0], [1, 0]], guess: [-1, -1], view: 'chart' },
};
export const START = 'reciprocal';
/** @param {string} key @returns {State} */
export function opening(key) { const { m, v, guess, view } = EXAMPLES[key]; return { m, v, guess, view, revealed: false }; }

export const HALF = 3, NEAR = 0.15, CATCH = 0.08;
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;

export const isReal = (/** @type {Cx[]} */ zs) => zs.every((z) => z[1] === 0);
/** The matrix's size, to judge the others against. @param {Mat} m */
const size = (m) => Math.max(...m.flat().map(abs));
/** 'zero', 'one' (determinant 0), 'near' (nearly 0), or 'full'. @param {Mat} m */
export function rank(m) {
  const n = size(m);
  if (n === 0) return 'zero';
  const d = abs(det(m)) / (n * n);
  return d < EPS ? 'one' : d < 0.02 ? 'near' : 'full';
}
/**
 * The matrix times −3, or −1/3 once its entries are large. Tidied to 12
 * significant digits, not decimals, so 1/3 comes to −1 and 1e-10 is not lost.
 * @param {Mat} m @returns {Mat}
 */
export function rescaled(m) {
  const by = size(m) < 100 ? -3 : -1 / 3;
  return /** @type {Mat} */ (m.map((row) => row.map((z) => scale(z, by).map((v) => +v.toPrecision(12) + 0))));
}
/** The vector killed by a matrix of determinant 0. @param {Mat} m @returns {[Cx, Cx]} */
export function kernel([[a, b], [c, d]]) {
  const [p, q] = abs(a) + abs(b) >= abs(c) + abs(d) ? [a, b] : [c, d];
  return [scale(q, -1), p];
}
/** M v, a vector. @param {State} s @returns {[Cx, Cx]} */
export function imageVector({ m: [[a, b], [c, d]], v: [X, Y] }) { return [add(mul(a, X), mul(b, Y)), add(mul(c, X), mul(d, Y))]; }
/** @param {[Cx, Cx]} v @param {number} n */
const vanishes = (v, n) => Math.max(abs(v[0]), abs(v[1])) <= EPS * n;
const chartValue = (/** @type {[Cx, Cx]} */ v) => value(point(...v));

/** T(x) by the matrix acting on [X, Y]; undefined where the image is the zero vector. @param {State} s @returns {Val | undefined} */
export function image(s) {
  const w = imageVector(s);
  return vanishes(w, size(s.m) * Math.max(abs(s.v[0]), abs(s.v[1]))) ? undefined : chartValue(w);
}
/**
 * T(x) from the fraction (ax + b)/(cx + d), a/c at infinity, and how far the
 * guess is from it (null if just one of them is infinity). Undefined at 0/0.
 * @param {State} s @returns {{ forced: Val, off: number | null } | undefined}
 */
export function verdict(s) {
  const [[a, b], [c, d]] = s.m, x = chartValue(s.v), n = size(s.m) * (x ? 1 + abs(x) : 1);
  const p = x ? add(mul(a, x), b) : a, q = x ? add(mul(c, x), d) : c;
  if (abs(p) <= EPS * n && abs(q) <= EPS * n) return undefined;
  const forced = abs(q) <= EPS * n ? null : scale(mul(p, [q[0], -q[1]]), 1 / (q[0] ** 2 + q[1] ** 2));
  if (!forced || !s.guess) return { forced, off: forced === s.guess ? 0 : null };
  return { forced, off: abs(sub(forced, s.guess)) };
}

const pair = (/** @type {[Cx, Cx]} */ v) => `[${tex(v[0])}:${tex(v[1])}]`;
/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const r = rank(s.m), x = chartValue(s.v), name = s.view === 'lines' ? 'x' : 'z';
  const first = `$[X:Y] = ${pair(s.v)}$, so $${name} = ${tex(x)}$. $\\det M = ${tex(det(s.m))}$${r === 'near' ? ', nearly $0$' : ''}.`;
  if (r === 'zero') return `${first}\n$M = 0$ sends every vector to $0$: no point has an image.`;
  const v = verdict(s);
  if (!v) return `${first}\n$M$ sends this vector to $0$, which spans no line: $${name}$ has no image.`;
  if (!s.revealed) return `${first}\n$G$ is your guess for $T(${name})$.`;
  const says = `$M$ gives $${pair(imageVector(s))}$, so $T(${name}) = ${tex(v.forced)}$`;
  return `${first}\n${says}${v.off !== null && v.off < 1e-9 ? ': your $G$.' : v.off === null ? ', not $G$.' : `, $${num(v.off, 2)}$ from $G$.`}`;
}

/** Back to front; those with a name are the reader's to move. */
export const MARKS = [
  { id: 'image', face: 'diamond' }, { id: 'Mv' }, { id: 'x', face: 'diamond' }, { id: 'v', name: 'v' }, { id: 'G', name: 'G', hollow: true },
];
const PAD = { left: 38, right: 8, top: 26, bottom: 24 };
/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [Math.ceil(t.length * px * 0.62), Math.ceil(px * 1.35)];
const LIGHT = 'stroke:color-mix(in srgb, var(--mute) 35%, var(--panel));stroke-width:1';

/**
 * Both panels in a w×h px frame, side by side, or stacked when it is taller than wide.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, cw = stacked ? w : w / 2, ch = stacked ? h / 2 : h;
  const side = Math.min(cw - PAD.left - PAD.right, ch - PAD.top - PAD.bottom), lines = s.view === 'lines';
  const charts = [0, 1].map((k) => {
    const left = (stacked ? 0 : k * cw) + PAD.left + (cw - PAD.left - PAD.right - side) / 2, top = (stacked ? k * ch : 0) + PAD.top;
    return plotFrame({ w, h, pad: { left, right: w - left - side, top, bottom: h - top - side }, x: [-HALF, HALF], y: [-HALF, HALF], tickPx: TICK_PX, measure });
  });
  const r = rank(s.m), shown = s.revealed ? image(s) : undefined, Mv = imageVector(s), x = chartValue(s.v);
  const seg = (/** @type {[Pt, Pt] | null} */ l) => (l ? `M${l.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}` : '');
  /** The line through 0 spanned by a real vector. @type {(k: number, v: [Cx, Cx]) => [Pt, Pt] | null} */
  const span = (k, v) => clipLine(charts[k].px(0, 0), [v[0][0], -v[1][0]], charts[k].plot);
  const across = (/** @type {number} */ k, /** @type {number} */ y) => seg([charts[k].px(-HALF, y), charts[k].px(HALF, y)]);
  const up = (/** @type {number} */ k) => seg([charts[k].px(0, -HALF), charts[k].px(0, HALF)]);

  const kernelLine = lines && r === 'one' && isReal(s.m.flat()) ? span(0, kernel(s.m)) : null;
  const source = lines ? span(0, s.v) : null, target = lines && shown !== undefined ? span(1, Mv) : null;
  /** @type {string[]} */
  const grids = [0, 1].map((k) => {
    if (lines || (k === 1 && (!s.revealed || (r !== 'full' && r !== 'near')))) return '';
    let d = '';
    for (let i = -HALF; i <= HALF; i++) for (const l of [line([i, 0], [0, 1]), line([0, i], [1, 0])]) {
      const arc = arcNear(k ? imageCircle(s.m, l) : l, [0, 0], HALF * Math.SQRT2);
      if (arc) d += `M${arc.map((z) => charts[k].px(...z).map((v) => v.toFixed(1)).join()).join('L')}`;
    }
    return d;
  });
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [0, 1].flatMap((k) => [
    { id: `grid${k}`, d: grids[k], css: LIGHT, chart: k },
    { id: `axes${k}`, d: across(k, 0) + up(k), css: LIGHT, chart: k },
    // The line Y = 1, where a line through 0 is read off as a number.
    { id: `ruler${k}`, d: lines ? across(k, 1) : '', css: 'stroke:var(--blue);stroke-width:2', chart: k },
  ]);
  strokes.push(
    { id: 'kernel', d: seg(kernelLine), css: 'stroke:var(--orange);stroke-width:2;stroke-dasharray:3 4', chart: 0 },
    { id: 'source', d: seg(source), css: 'stroke:var(--yellow);stroke-width:1.5', chart: 0 },
    { id: 'v', d: lines ? seg([charts[0].px(0, 0), charts[0].px(s.v[0][0], s.v[1][0])]) : '', css: 'stroke:var(--yellow);stroke-width:4', chart: 0 },
    { id: 'target', d: seg(target), css: 'stroke:var(--green);stroke-width:1.5', chart: 1 },
    // The vector Mv itself, cut at the panel's edge when it is longer.
    { id: 'Mv', d: target ? seg(clipSegment(charts[1].px(0, 0), charts[1].px(Mv[0][0], Mv[1][0]), charts[1].plot)) : '', css: 'stroke:var(--green);stroke-width:4', chart: 1 },
  );

  const inView = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a) <= HALF + 1e-9 && Math.abs(b) <= HALF + 1e-9;
  /** @type {{ id: string, text: string, k: number, at: Cx | null, color: string }[]} */
  const all = [];
  const put = (/** @type {string} */ id, /** @type {string} */ text, /** @type {number} */ k, /** @type {Cx | null} */ at, /** @type {string} */ color) => { if (at && inView(...at)) all.push({ id, text, k, at, color }); };
  /** A chart value as a place in its panel: on the line Y = 1, or in the plane. @type {(z: Val) => Cx | null} */
  const spot = (z) => (z && lines ? [z[0], 1] : z);
  const right = s.revealed && verdict(s)?.off === 0;
  if (lines) {
    put('v', 'v', 0, [s.v[0][0], s.v[1][0]], 'yellow');
    if (x && Math.abs(x[0] - s.v[0][0]) + Math.abs(s.v[1][0] - 1) > 0.05) put('x', 'x', 0, spot(x), 'blue');
    if (shown !== undefined) put('Mv', 'Mv', 1, [Mv[0][0], Mv[1][0]], 'green');
  } else put('v', 'z', 0, x, 'yellow');
  put('G', right ? (lines ? 'G = T(x)' : 'G = T(z)') : 'G', 1, spot(s.guess), 'pink');
  if (shown !== undefined && !right) put('image', lines ? 'T(x)' : 'T(z)', 1, spot(shown), 'green');
  const dots = all.map((q) => ({ id: q.id, p: charts[q.k].px(.../** @type {Cx} */ (q.at)), color: q.color }));

  const boxes = [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 24))];
  const placed = dots.length ? placeLabels({
    frame: { x: 0, y: 0, w, h }, boxes,
    lines: [source, target, kernelLine, ...(lines ? charts.map((c) => [c.px(-HALF, 1), c.px(HALF, 1)]) : [])].filter((l) => l !== null),
    labels: dots.map((d, i) => { const [lw, lh] = measure(all[i].text, LABEL_PX); return { id: d.id, w: lw, h: lh, candidates: aroundPoint(d.p, RADIUS, lw, lh) }; }),
  }) : {};
  const labels = dots.map((d, i) => ({ id: d.id, text: all[i].text, color: d.color, ...placed[d.id] }));

  const outside = (/** @type {string} */ name, /** @type {Val | undefined} */ z) => (z === undefined || (z && inView(.../** @type {Cx} */ (spot(z)))) ? '' : z ? `${name} is outside` : `${name} = ∞`);
  const names = lines ? ['(X, Y), with Y = 1', 'M(X, Y), with Y = 1'] : ['z = X/Y', 'T(z)'];
  const notes = [outside(lines ? 'x' : 'z', x), [outside('G', s.guess), outside(lines ? 'T(x)' : 'T(z)', shown)].filter(Boolean).join(' · ')];
  const captions = charts.flatMap((c, k) => [
    { id: `title${k}`, text: names[k], italic: true, left: c.plot.x, cy: c.plot.y - 12 },
    { id: `note${k}`, text: notes[k], right: w - c.plot.x - c.plot.w, cy: c.plot.y - 12 },
  ]);
  return { w, h, charts, strokes, dots, labels, captions, right };
}

/** The place in panel k under a pixel, in steps of 0.05, kept in the panel. @param {ReturnType<typeof scene>} sc @param {number} k @param {Pt} px @returns {Cx} */
export function placeAt(sc, k, [x, y]) {
  const { plot, kx, ky } = sc.charts[k], to = (/** @type {number} */ v) => Math.min(HALF, Math.max(-HALF, Math.round(v * 20) / 20)) + 0;
  return [to((x - plot.x) / kx - HALF), to(HALF - (y - plot.y) / ky)];
}
/** Whether two vectors span the same line. @param {[Cx, Cx]} p @param {[Cx, Cx]} q */
export const sameLine = (p, q) => abs(bracket(point(...p), point(...q))) < EPS;
