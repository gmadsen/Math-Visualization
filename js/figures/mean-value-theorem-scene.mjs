// ABOUTME: The mean value theorem figure (real-analysis w-mvt) as data: the three functions on [0, 3], the secant,
// ABOUTME: the point c, the readout, and the picture at one a laid out in pixels, for its static form and its live one.
// @ts-check
//
// No DOM and no library, so the build draws the static form from scene() and
// the live figure (mean-value-theorem.mjs) takes its frame, tick numbers and
// label places from the same call; the two cannot disagree about where a
// label goes. Unit tests: scripts/test-figure-layout.mjs.

import { niceStep, tickValues, clipLine, boxAt, placeLabels, aroundPoint, alongSegment } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./layout.mjs').Box} Box */
/**
 * @typedef {object} Fn
 * @property {(x: number) => number} f
 * @property {(x: number) => number} df
 * @property {string} tex   f(x) in TeX
 * @property {string} dtex  f′(x) in TeX
 */

/** @type {Record<string, Fn>} */
export const FNS = {
  sin: { f: (x) => Math.sin(x), df: (x) => Math.cos(x), tex: '\\sin x', dtex: '\\cos x' },
  poly: { f: (x) => x * x * x / 6 - x, df: (x) => x * x / 2 - 1, tex: '\\tfrac{x^3}{6} - x', dtex: '\\tfrac{x^2}{2} - 1' },
  exp: { f: (x) => Math.exp(x / 2) - 1, df: (x) => 0.5 * Math.exp(x / 2), tex: 'e^{x/2} - 1', dtex: '\\tfrac12 e^{x/2}' },
};
export const X0 = 0, X1 = 3, A_MIN = 0.1, A_MAX = 2.9;
/** The state the figure opens in. */
export const START = { key: 'poly', a: 1.2 };

/** @param {Fn} F */
export function secantSlope(F) { return (F.f(X1) - F.f(X0)) / (X1 - X0); }

/**
 * The first c in (0, 3) with f′(c) equal to the secant slope, found by a
 * sign-change scan of f′ − slope on 400 steps, or null.
 * @param {Fn} F @returns {number | null}
 */
export function meanValuePoint(F) {
  const s = secantSlope(F);
  let prev = F.df(X0) - s;
  for (let i = 1; i <= 400; i++) {
    const x = X0 + (X1 - X0) * i / 400, cur = F.df(x) - s;
    if (prev * cur <= 0) return x;
    prev = cur;
  }
  return null;
}

/** @param {number} v */
const fmt4 = (v) => v.toFixed(4);

/**
 * The readout at (key, a), as lines of text with $…$ maths.
 * @param {string} key @param {number} a
 */
export function readoutTeX(key, a) {
  const F = FNS[key], c = meanValuePoint(F);
  return [
    `$f(x) = ${F.tex}$, so $f'(x) = ${F.dtex}$.`,
    `Tangent slope at $a = ${a.toFixed(2)}$: $f'(a) = ${fmt4(F.df(a))}$.`,
    `Secant slope: $(f(3) - f(0))/3 = ${fmt4(secantSlope(F))}$.`,
    c === null ? 'MVT: no $c$ found in the scan.'
      : `MVT: some $c \\in (0, 3)$ has $f'(c)$ equal to it; here $c \\approx ${c.toFixed(3)}$.`,
  ].join('\n');
}

/** The function menu's label for `key`. @param {string} key */
export function optionTeX(key) { return `$f(x) = ${FNS[key].tex}$`; }

// Pixels of frame kept around the plotted rectangle [0, 3] × [ylo, yhi]:
// the left margin holds the y tick numbers.
const PAD = { left: 40, right: 14, top: 12, bottom: 12 };
export const LABEL_PX = 13, TICK_PX = 12;
export const RADIUS = { a: 6, c: 4.5, end: 4 };

/**
 * A label's size before a browser has measured it: generous for the text
 * faces the page uses, so the static form's labels have room.
 * @param {string} text @param {number} px @returns {[number, number]}
 */
export function estimateSize(text, px) {
  return [Math.ceil(text.length * 0.58 * px) + 2, Math.ceil(px * 1.3)];
}

/** U+2212 for negatives, at most two decimals. @param {number} v */
export function tickText(v) {
  return String(+v.toFixed(2)).replace('-', '−');
}

/** @param {Fn} F @returns {[number, number]} */
function dataRange(F) {
  let lo = -1.6, hi = 1.6;
  for (let i = 0; i <= 60; i++) {
    const v = F.f(X0 + (X1 - X0) * i / 60);
    lo = Math.min(lo, v - 0.25); hi = Math.max(hi, v + 0.25);
  }
  return [lo, hi];
}

/**
 * The text of each label, and how it is drawn (`html`; a and c are italic).
 * Order is placement order: a label placed later gives way to one before it.
 */
export const LABELS = [
  { id: 'a', text: 'a', html: '<i>a</i>', color: 'yellow' },
  { id: 'tangent', text: 'tangent at a', html: 'tangent at <i>a</i>', color: 'yellow' },
  { id: 'c', text: 'c', html: '<i>c</i>', color: 'green' },
  { id: 'secant', text: 'secant', html: 'secant', color: 'violet' },
];

/**
 * The picture for function `key` with the point at `a`, in a w×h px frame.
 * `measure(text, px)` gives a label's size; the default estimates it.
 * @param {string} key @param {number} a @param {number} w @param {number} h
 * @param {(text: string, px: number) => [number, number]} [measure]
 */
export function scene(key, a, w, h, measure = estimateSize) {
  const F = FNS[key];
  const [ylo, yhi] = dataRange(F);
  const kx = (w - PAD.left - PAD.right) / (X1 - X0), ky = (h - PAD.top - PAD.bottom) / (yhi - ylo);
  /** @type {(x: number, y: number) => Pt} */
  const px = (x, y) => [PAD.left + (x - X0) * kx, PAD.top + (yhi - y) * ky];
  const frame = { x: 0, y: 0, w, h };
  /** @type {[number, number, number, number]} [xmin, ymax, xmax, ymin], JSXGraph's order */
  const bbox = [X0 - PAD.left / kx, yhi + PAD.top / ky, X1 + PAD.right / kx, ylo - PAD.bottom / ky];

  const xStep = niceStep(X1 - X0, w - PAD.left - PAD.right, 56);
  const yStep = niceStep(yhi - ylo, h - PAD.top - PAD.bottom, 28);
  const [ox, oy] = px(0, 0);
  const tickLabels = [
    ...tickValues(bbox[0], bbox[2], xStep).map((v) => {
      const text = tickText(v), [tw, th] = measure(text, TICK_PX), [cx] = px(v, 0);
      return { axis: 'x', value: v, text, cx, cy: oy + 5 + th / 2, box: boxAt(cx, oy + 5 + th / 2, tw, th) };
    }),
    ...tickValues(bbox[3], bbox[1], yStep).map((v) => {
      const text = tickText(v), [tw, th] = measure(text, TICK_PX), [, cy] = px(0, v);
      return { axis: 'y', value: v, text, cx: ox - 6 - tw / 2, cy, box: boxAt(ox - 6 - tw / 2, cy, tw, th) };
    }),
  ].filter((t) => t.box.x >= 0 && t.box.y >= 0 && t.box.x + t.box.w <= w && t.box.y + t.box.h <= h);

  /** @type {Pt[]} */
  const curve = [];
  for (let i = 0; i <= 120; i++) { const x = X0 + (X1 - X0) * i / 120; curve.push(px(x, F.f(x))); }
  const s = secantSlope(F), c = meanValuePoint(F);
  const A = px(X0, F.f(X0)), B = px(X1, F.f(X1)), P = px(a, F.f(a));
  // Direction of slope m in pixels (y grows downwards).
  /** @type {(m: number) => Pt} */
  const dir = (m) => { const v = [kx, -m * ky], n = Math.hypot(v[0], v[1]); return [v[0] / n, v[1] / n]; };
  const tangent = clipLine(P, dir(F.df(a)), frame);
  const C = c === null ? null : px(c, F.f(c));
  // A short stretch of the tangent at c, drawn dashed: it is parallel to the secant.
  /** @type {[Pt, Pt] | null} */
  const cTangent = C && (() => { const d = dir(s), r = Math.min(60, w / 10); return [[C[0] - r * d[0], C[1] - r * d[1]], [C[0] + r * d[0], C[1] + r * d[1]]]; })();

  /** @type {Pt[][]} */
  const lines = [curve, [A, B], [[0, oy], [w, oy]], [[ox, 0], [ox, h]]];
  if (tangent) lines.push(tangent);
  if (cTangent) lines.push(cTangent);
  /** @type {(p: Pt, r: number) => Box} */
  const disc = (p, r) => boxAt(p[0], p[1], 2 * r + 2, 2 * r + 2);
  const boxes = [...tickLabels.map((t) => t.box), disc(A, RADIUS.end), disc(B, RADIUS.end), disc(P, RADIUS.a), ...(C ? [disc(C, RADIUS.c)] : [])];

  // Along a line, far from the point the line is drawn through first: near
  // it the tangent runs into the curve.
  const ALONG = [0.88, 0.12, 0.75, 0.25, 0.94, 0.06, 0.62, 0.38, 0.5, 0.81, 0.19, 0.69, 0.31, 0.56, 0.44, 0.97, 0.03];
  const requests = LABELS.flatMap((l) => {
    const [lw, lh] = measure(l.text, LABEL_PX);
    /** @type {Pt[]} */
    let candidates = [];
    if (l.id === 'a') candidates = aroundPoint(P, RADIUS.a, lw, lh);
    else if (l.id === 'c') { if (!C) return []; candidates = aroundPoint(C, RADIUS.c, lw, lh); }
    else if (l.id === 'tangent') { if (!tangent) return []; candidates = alongSegment(tangent[0], tangent[1], lw, lh, 4, ALONG); }
    else candidates = alongSegment(A, B, lw, lh, 4, [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9]);
    return [{ id: l.id, w: lw, h: lh, candidates }];
  });
  const placed = placeLabels({ frame, lines, boxes, labels: requests });
  const labels = LABELS.filter((l) => placed[l.id]).map((l) => ({ ...l, ...placed[l.id] }));

  return {
    w, h, bbox, xStep, yStep, origin: [ox, oy], tickLabels, curve,
    secant: [A, B], tangent, point: P, c, cPoint: C, cTangent, labels,
  };
}
