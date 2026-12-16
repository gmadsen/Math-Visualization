// ABOUTME: The mean value theorem figure (real-analysis w-mvt) as data: the functions on [a, b] = [0, 3], the average
// ABOUTME: slope, every c with that slope, the readout, and the picture at one x in pixels, static form and live alike.
// @ts-check
//
// The reader moves x until the slope there equals the average slope, so the
// picture marks a point c only once it is in `found`.
// No DOM and no library, so the build draws the static form from scene() and
// the live figure (mean-value-theorem.mjs) takes its frame, tick numbers and
// label places from the same call; the two cannot disagree about where a
// label goes. Unit tests: scripts/test-figure-layout.mjs.

import { clipLine, clipSegment, boxAt, placeLabels, plotFrame, aroundPoint, alongSegment } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./layout.mjs').Box} Box */
/** @typedef {import('./layout.mjs').View} View */
/**
 * @typedef {object} Fn
 * @property {(x: number) => number} f
 * @property {(x: number) => number} df
 * @property {string} tex   f(x) in TeX
 * @property {[number, number]} [y]  the heights the figure opens on, where the curve's own range is too tight for labels
 */

/**
 * In menu order. The second has two points c: the theorem promises at least
 * one, and the others would suggest exactly one.
 * @type {Record<string, Fn>}
 */
export const FNS = {
  poly: { f: (x) => x * x * x / 6 - x, df: (x) => x * x / 2 - 1, tex: '\\tfrac{x^3}{6} - x' },
  cubic: { f: (x) => x * x * x - 4.5 * x * x + 5 * x, df: (x) => 3 * x * x - 9 * x + 5, tex: 'x^3 - \\tfrac{9}{2}x^2 + 5x', y: [-1.5, 3] },
  sin: { f: (x) => Math.sin(x), df: (x) => Math.cos(x), tex: '\\sin x' },
  exp: { f: (x) => Math.exp(x / 2) - 1, df: (x) => 0.5 * Math.exp(x / 2), tex: 'e^{x/2} - 1' },
};
/** The ends a and b of the interval, and the range of the point the reader moves. */
export const A = 0, B = 3, X_MIN = 0.1, X_MAX = 2.9;
/** The state the figure opens in: away from c, with visibly different slopes. */
export const START = { key: 'poly', x: 0.6 };

/** (f(b) − f(a)) / (b − a). @param {Fn} F */
export function averageSlope(F) { return (F.f(B) - F.f(A)) / (B - A); }

/**
 * Every c in (a, b) with f′(c) equal to the average slope: the sign changes
 * of f′ − slope over 400 steps, each bisected.
 * @param {Fn} F @returns {number[]}
 */
export function meanValuePoints(F) {
  const s = averageSlope(F), step = (B - A) / 400;
  const g = (/** @type {number} */ x) => F.df(x) - s;
  const out = [];
  for (let i = 1; i <= 400; i++) {
    let lo = A + (i - 1) * step, hi = A + i * step;
    if (g(lo) * g(hi) >= 0) continue;
    for (let k = 0; k < 45; k++) { const m = (lo + hi) / 2; if (g(m) * g(hi) > 0) hi = m; else lo = m; }
    out.push((lo + hi) / 2);
  }
  return out;
}

/** Whether x is the point c (a match is set exactly, never by rounding). @param {number} x @param {number} c */
export const isAt = (x, c) => Math.abs(x - c) < 1e-9;

/** x to two decimals, or three when it has more (at a point c, or zoomed in). @param {number} x */
export const fmtX = (x) => x.toFixed(Math.abs(x * 100 - Math.round(x * 100)) < 1e-6 ? 2 : 3);

/**
 * The readout: the two slopes, and whether they are equal.
 * @param {string} key @param {number} x @param {number[]} found  the points c found so far
 */
export function readoutTeX(key, x, found = []) {
  const F = FNS[key], cs = meanValuePoints(F), left = cs.length - found.length;
  const here = cs.some((c) => isAt(x, c)), d = F.df(x) - averageSlope(F);
  const verdict = !here ? `Not equal: the slope at $x$ is too ${d > 0 ? 'large' : 'small'}.`
    : `Equal, so $c = x$ is a point the theorem promises.${left > 0 ? ' This curve has another.' : cs.length > 1 ? ' You have found both.' : ''}`;
  return [
    `Slope at $x ${here ? '\\approx' : '='} ${fmtX(x)}$: $${F.df(x).toFixed(3)}$`,
    `Average slope from $a$ to $b$: $${averageSlope(F).toFixed(3)}$`,
    verdict,
  ].join('\n');
}

/** The function menu's label for `key`. @param {string} key */
export function optionTeX(key) { return `$f(x) = ${FNS[key].tex}$`; }

// Pixels of frame kept around the plotted rectangle: the left and bottom
// margins hold the tick numbers, "−1.02" the widest when zoomed in.
export const PAD = { left: 48, right: 12, top: 10, bottom: 28 };
export const LABEL_PX = 13, TICK_PX = 12;
export const RADIUS = { x: 6, c: 4.5, end: 4 };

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
    const v = F.f(A + (B - A) * i / 60);
    lo = Math.min(lo, v - 0.25); hi = Math.max(hi, v + 0.25);
  }
  return [lo, hi];
}

/** The ranges the figure opens with for function `key`. @param {string} key @returns {import('./layout.mjs').View} */
export function homeView(key) { return { x: [A, B], y: FNS[key].y ?? dataRange(FNS[key]) }; }

/**
 * The text of each label, and how it is drawn. Order is placement order: a
 * label placed later gives way to one before it. x becomes "x = c" at a point
 * c; c1 and c2 are points c found earlier (no function here has three).
 */
export const LABELS = [
  { id: 'x', text: 'x', html: '<i>x</i>', color: 'yellow' },
  { id: 'xc', text: 'x = c', html: '<i>x</i> = <i>c</i>', color: 'green' },
  { id: 'a', text: 'a', html: '<i>a</i>', color: 'violet' },
  { id: 'b', text: 'b', html: '<i>b</i>', color: 'violet' },
  { id: 'c1', text: 'c', html: '<i>c</i>', color: 'green' },
  { id: 'c2', text: 'c', html: '<i>c</i>', color: 'green' },
  { id: 'slope', text: 'slope at x', html: 'slope at <i>x</i>', color: 'yellow' },
  { id: 'average', text: 'average slope', html: 'average slope', color: 'violet' },
];

/**
 * The picture for function `key` with the reader's point at `x`, in a w×h px
 * frame. `measure(text, px)` gives a label's size; the default estimates it.
 * `view` is the part of the plane shown. Lines are cut to it; a label is left
 * out when what it names is out of view, and has ok: false when it has no
 * clear place, which happens only away from the opening view.
 * @param {string} key @param {number} x @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number], view?: View, found?: number[] }} [opts]
 */
export function scene(key, x, w, h, { measure = estimateSize, view = homeView(key), found = [] } = {}) {
  const F = FNS[key];
  const frame = plotFrame({ w, h, pad: PAD, ...view, tickPx: TICK_PX, measure });
  const { plot, px, kx, ky } = frame;

  /** @type {Pt[]} */
  const curve = [];
  const c0 = Math.max(A, view.x[0]), c1 = Math.min(B, view.x[1]);
  for (let i = 0; i <= 120; i++) { const t = c0 + (c1 - c0) * i / 120; curve.push(px(t, F.f(t))); }
  const pA = px(A, F.f(A)), pB = px(B, F.f(B)), P = px(x, F.f(x));
  const matched = found.some((c) => isAt(x, c));
  const cPoints = found.map((c) => px(c, F.f(c)));
  /** Whether a point is in the plotted rectangle, its edge included. @param {Pt} p */
  const inPlot = ([u, v]) => u >= plot.x - 0.5 && v >= plot.y - 0.5 && u <= plot.x + plot.w + 0.5 && v <= plot.y + plot.h + 0.5;
  // Lines stay inside the plotted rectangle, so none reaches a tick number.
  // The slope is turned into a pixel direction (y grows downwards).
  const slope = clipLine(P, [kx, -F.df(x) * ky], plot), average = clipSegment(pA, pB, plot);

  /** @type {Pt[][]} */
  const lines = [curve, ...frame.spines, ...frame.ticks];
  for (const l of [average, frame.zero, slope]) if (l) lines.push(l);
  /** @type {(p: Pt, r: number) => Box} */
  const disc = (p, r) => boxAt(p[0], p[1], 2 * r + 2, 2 * r + 2);
  const boxes = [...frame.tickLabels.map((t) => t.box), disc(pA, RADIUS.end), disc(pB, RADIUS.end), disc(P, RADIUS.x), ...cPoints.map((p) => disc(p, RADIUS.c))];

  // Along a line, far from the point the line is drawn through first: near
  // it the line of the slope runs into the curve.
  const ALONG = [0.88, 0.12, 0.75, 0.25, 0.94, 0.06, 0.62, 0.38, 0.5, 0.81, 0.19, 0.69, 0.31, 0.56, 0.44, 0.97, 0.03];
  const near = (/** @type {Pt | null} */ p, /** @type {number} */ r) => (/** @type {number} */ lw, /** @type {number} */ lh) => (p && inPlot(p) ? aroundPoint(p, r, lw, lh) : []);
  const along = (/** @type {[Pt, Pt] | null} */ l, /** @type {number[]} */ at) => (/** @type {number} */ lw, /** @type {number} */ lh) =>
    (l ? [4, 10, 18].flatMap((gap) => alongSegment(l[0], l[1], lw, lh, gap, at)) : []);
  const earlier = cPoints.filter((_, i) => !isAt(x, found[i]));
  /** @type {Record<string, (lw: number, lh: number) => Pt[]>} */
  const places = {
    x: near(matched ? null : P, RADIUS.x), xc: near(matched ? P : null, RADIUS.x),
    a: near(pA, RADIUS.end), b: near(pB, RADIUS.end),
    c1: near(earlier[0] ?? null, RADIUS.c), c2: near(earlier[1] ?? null, RADIUS.c),
    slope: along(slope, ALONG), average: along(average, [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9]),
  };
  const requests = LABELS.flatMap((l) => {
    const [lw, lh] = measure(l.text, LABEL_PX), candidates = places[l.id](lw, lh);
    return candidates.length ? [{ id: l.id, w: lw, h: lh, candidates }] : [];
  });
  const placed = placeLabels({ frame: { x: 0, y: 0, w, h }, prefer: plot, lines, boxes, labels: requests });
  const labels = LABELS.filter((l) => placed[l.id]).map((l) => ({ ...l, ...placed[l.id] }));

  return {
    w, h, bbox: frame.bbox, plot, px, spines: frame.spines, ticks: frame.ticks, zero: frame.zero, tickLabels: frame.tickLabels,
    inPlot, curve, average, ends: [pA, pB], slope, point: P, matched, cPoints, labels,
  };
}
