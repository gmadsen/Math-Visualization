// ABOUTME: The mean value theorem figure (real-analysis w-mvt) as data: the three functions on [0, 3], the secant,
// ABOUTME: the point c, the readout, and the picture at one a laid out in pixels, for its static form and its live one.
// @ts-check
//
// No DOM and no library, so the build draws the static form from scene() and
// the live figure (mean-value-theorem.mjs) takes its frame, tick numbers and
// label places from the same call; the two cannot disagree about where a
// label goes. Unit tests: scripts/test-figure-layout.mjs.

import { clipLine, clipSegment, boxAt, placeLabels, plotFrame, aroundPoint, alongSegment } from './layout.mjs';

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
 * The first c in (0, 3) with f′(c) equal to the secant slope, or null: a
 * sign change of f′ − slope found on 400 steps, then bisected, so that a
 * reader who zooms in still finds the two lines parallel.
 * @param {Fn} F @returns {number | null}
 */
export function meanValuePoint(F) {
  const s = secantSlope(F);
  let prev = F.df(X0) - s;
  for (let i = 1; i <= 400; i++) {
    const x = X0 + (X1 - X0) * i / 400, cur = F.df(x) - s;
    if (prev * cur <= 0) {
      let lo = x - (X1 - X0) / 400, hi = x;
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if ((F.df(m) - s) * cur > 0) hi = m; else lo = m; }
      return (lo + hi) / 2;
    }
    prev = cur;
  }
  return null;
}

/** @param {number} v */
const fmt4 = (v) => v.toFixed(4);
/** a to two decimals, or three when it has a third (a zoomed-in figure moves a in finer steps). @param {number} a */
export const fmtA = (a) => a.toFixed(Math.abs(a * 100 - Math.round(a * 100)) < 1e-6 ? 2 : 3);

/**
 * The readout at (key, a), as lines of text with $…$ maths.
 * @param {string} key @param {number} a
 */
export function readoutTeX(key, a) {
  const F = FNS[key], c = meanValuePoint(F);
  return [
    `$f(x) = ${F.tex}$, so $f'(x) = ${F.dtex}$.`,
    `Tangent slope at $a = ${fmtA(a)}$: $f'(a) = ${fmt4(F.df(a))}$.`,
    `Secant slope: $(f(3) - f(0))/3 = ${fmt4(secantSlope(F))}$.`,
    c === null ? 'MVT: no $c$ found in the scan.'
      : `MVT: some $c \\in (0, 3)$ has $f'(c)$ equal to it; here $c \\approx ${c.toFixed(3)}$.`,
  ].join('\n');
}

/** The function menu's label for `key`. @param {string} key */
export function optionTeX(key) { return `$f(x) = ${FNS[key].tex}$`; }

// Pixels of frame kept around the plotted rectangle: the left and bottom
// margins hold the tick numbers, "−1.02" the widest when zoomed in.
export const PAD = { left: 48, right: 12, top: 10, bottom: 28 };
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

/** @param {Fn} F @returns {[number, number]} */
function dataRange(F) {
  let lo = -1.6, hi = 1.6;
  for (let i = 0; i <= 60; i++) {
    const v = F.f(X0 + (X1 - X0) * i / 60);
    lo = Math.min(lo, v - 0.25); hi = Math.max(hi, v + 0.25);
  }
  return [lo, hi];
}

/** The ranges the figure opens with for function `key`. @param {string} key @returns {import('./layout.mjs').View} */
export function homeView(key) { return { x: [X0, X1], y: dataRange(FNS[key]) }; }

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
 * `view` is the part of the plane shown. Lines are cut to it; a label is left
 * out when what it names is out of view, and has ok: false when it has no
 * clear place, which happens only away from the opening view.
 * @param {string} key @param {number} a @param {number} w @param {number} h
 * @param {(text: string, px: number) => [number, number]} [measure]
 * @param {import('./layout.mjs').View} [view]
 */
export function scene(key, a, w, h, measure = estimateSize, view = homeView(key)) {
  const F = FNS[key];
  const frame = plotFrame({ w, h, pad: PAD, ...view, tickPx: TICK_PX, measure });
  const { plot, px, kx, ky } = frame;

  /** @type {Pt[]} */
  const curve = [];
  const c0 = Math.max(X0, view.x[0]), c1 = Math.min(X1, view.x[1]);
  for (let i = 0; i <= 120; i++) { const x = c0 + (c1 - c0) * i / 120; curve.push(px(x, F.f(x))); }
  const s = secantSlope(F), c = meanValuePoint(F);
  const A = px(X0, F.f(X0)), B = px(X1, F.f(X1)), P = px(a, F.f(a));
  /** Whether a point is in the plotted rectangle, its edge included. @param {Pt} p */
  const inPlot = ([x, y]) => x >= plot.x - 0.5 && y >= plot.y - 0.5 && x <= plot.x + plot.w + 0.5 && y <= plot.y + plot.h + 0.5;
  // Direction of slope m in pixels (y grows downwards).
  /** @type {(m: number) => Pt} */
  const dir = (m) => { const v = [kx, -m * ky], n = Math.hypot(v[0], v[1]); return [v[0] / n, v[1] / n]; };
  // Lines stay inside the plotted rectangle, so none reaches a tick number.
  const tangent = clipLine(P, dir(F.df(a)), plot), secant = clipSegment(A, B, plot);
  const C = c === null ? null : px(c, F.f(c));
  // A short stretch of the tangent at c, drawn dashed: it is parallel to the secant.
  /** @type {[Pt, Pt] | null} */
  const cTangent = C && (() => { const d = dir(s), r = Math.min(60, w / 10); return clipSegment([C[0] - r * d[0], C[1] - r * d[1]], [C[0] + r * d[0], C[1] + r * d[1]], plot); })();

  /** @type {Pt[][]} */
  const lines = [curve, ...frame.spines, ...frame.ticks];
  if (secant) lines.push(secant);
  if (frame.zero) lines.push(frame.zero);
  if (tangent) lines.push(tangent);
  if (cTangent) lines.push(cTangent);
  /** @type {(p: Pt, r: number) => Box} */
  const disc = (p, r) => boxAt(p[0], p[1], 2 * r + 2, 2 * r + 2);
  const boxes = [...frame.tickLabels.map((t) => t.box), disc(A, RADIUS.end), disc(B, RADIUS.end), disc(P, RADIUS.a), ...(C ? [disc(C, RADIUS.c)] : [])];

  // Along a line, far from the point the line is drawn through first: near
  // it the tangent runs into the curve.
  const ALONG = [0.88, 0.12, 0.75, 0.25, 0.94, 0.06, 0.62, 0.38, 0.5, 0.81, 0.19, 0.69, 0.31, 0.56, 0.44, 0.97, 0.03];
  const requests = LABELS.flatMap((l) => {
    const [lw, lh] = measure(l.text, LABEL_PX);
    /** @type {Pt[]} */
    let candidates = [];
    if (l.id === 'a') { if (!inPlot(P)) return []; candidates = aroundPoint(P, RADIUS.a, lw, lh); }
    else if (l.id === 'c') { if (!C || !inPlot(C)) return []; candidates = aroundPoint(C, RADIUS.c, lw, lh); }
    else if (l.id === 'tangent') { if (!tangent) return []; candidates = [4, 10, 18].flatMap((gap) => alongSegment(tangent[0], tangent[1], lw, lh, gap, ALONG)); }
    else { if (!secant) return []; candidates = alongSegment(secant[0], secant[1], lw, lh, 4, [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9]); }
    return [{ id: l.id, w: lw, h: lh, candidates }];
  });
  const placed = placeLabels({ frame: { x: 0, y: 0, w, h }, prefer: plot, lines, boxes, labels: requests });
  const labels = LABELS.filter((l) => placed[l.id]).map((l) => ({ ...l, ...placed[l.id] }));

  return {
    w, h, bbox: frame.bbox, plot, px, spines: frame.spines, ticks: frame.ticks, zero: frame.zero, tickLabels: frame.tickLabels,
    inPlot, curve, secant, ends: [A, B], tangent, point: P, c, cPoint: C, cTangent, labels,
  };
}
