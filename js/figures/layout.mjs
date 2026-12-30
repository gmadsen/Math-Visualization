// ABOUTME: Pure plane geometry the figure modules share, in pixels of the figure's frame (y down): tick steps,
// ABOUTME: clipping lines to the frame, and placing labels next to what they name, clear of lines and of one another.
// @ts-check
//
// No DOM and no library: the build imports it to draw a figure's static form
// (widgets/_shared/static-figure.mjs) and the live figure imports it in the
// browser, so both put a label in the same place. Unit tests:
// scripts/test-figure-layout.mjs.

/** @typedef {[number, number]} Pt */
/** @typedef {{ x: number, y: number, w: number, h: number }} Box  top-left corner, width, height */
/**
 * @typedef {object} LabelRequest
 * @property {string} id
 * @property {number} w
 * @property {number} h
 * @property {Pt[]} candidates  box centres, best first
 */
/** @typedef {{ cx: number, cy: number, box: Box, ok: boolean }} Placement */

/**
 * The smallest step of the form 1, 2 or 5 times a power of ten whose ticks
 * are at least `minPx` apart when `span` units are drawn over `px` pixels.
 * @param {number} span @param {number} px @param {number} minPx
 */
export function niceStep(span, px, minPx) {
  const raw = (minPx * span) / px;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 5, 10]) if (m * p >= raw - 1e-12) return +(m * p).toPrecision(12);
  return 10 * p;
}

/**
 * The multiples of `step` in [lo, hi]; zero only if `zero` is set.
 * @param {number} lo @param {number} hi @param {number} step @param {{ zero?: boolean }} [opts]
 * @returns {number[]}
 */
export function tickValues(lo, hi, step, { zero = false } = {}) {
  const out = [];
  for (let k = Math.ceil(lo / step - 1e-9); k <= Math.floor(hi / step + 1e-9); k++) {
    if (k !== 0 || zero) out.push(k === 0 ? 0 : +(k * step).toPrecision(12));
  }
  return out;
}

// Liang–Barsky: the parameter interval of p + t·d inside `box`, intersected
// with [t0, t1], or null if empty.
/** @param {Pt} p @param {Pt} d @param {Box} box @param {number} t0 @param {number} t1 @returns {[number, number] | null} */
function clipParams(p, d, box, t0, t1) {
  const edges = [[-d[0], p[0] - box.x], [d[0], box.x + box.w - p[0]], [-d[1], p[1] - box.y], [d[1], box.y + box.h - p[1]]];
  for (const [q, r] of edges) {
    if (q === 0) { if (r < 0) return null; continue; }
    const t = r / q;
    if (q < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  return [t0, t1];
}

/**
 * The part of the infinite line through `p` with direction `d` inside `box`, or null.
 * @param {Pt} p @param {Pt} d @param {Box} box @returns {[Pt, Pt] | null}
 */
export function clipLine(p, d, box) {
  const t = clipParams(p, d, box, -Infinity, Infinity);
  if (!t || t[1] - t[0] < 1e-9) return null;
  return [[p[0] + t[0] * d[0], p[1] + t[0] * d[1]], [p[0] + t[1] * d[0], p[1] + t[1] * d[1]]];
}

/**
 * The part of the segment ab inside `box`, or null.
 * @param {Pt} a @param {Pt} b @param {Box} box @returns {[Pt, Pt] | null}
 */
export function clipSegment(a, b, box) {
  const d = /** @type {Pt} */ ([b[0] - a[0], b[1] - a[1]]);
  const t = clipParams(a, d, box, 0, 1);
  if (!t || t[1] - t[0] < 1e-9) return null;
  return [[a[0] + t[0] * d[0], a[1] + t[0] * d[1]], [a[0] + t[1] * d[0], a[1] + t[1] * d[1]]];
}

/** @param {Box} a @param {Box} b */
export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Whether the segment ab meets `box` (touching or inside counts). @param {Pt} a @param {Pt} b @param {Box} box */
export function segmentHitsBox(a, b, box) {
  return clipParams(a, [b[0] - a[0], b[1] - a[1]], box, 0, 1) !== null;
}

/** @param {number} cx @param {number} cy @param {number} w @param {number} h @returns {Box} */
export function boxAt(cx, cy, w, h) {
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** @param {Box} b @param {number} m @returns {Box} */
function inflate(b, m) {
  return { x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m };
}

/**
 * Centres for a w×h label beside a point drawn with radius r, `gap` px clear
 * of it in each of sixteen directions: the four diagonals first (a curve and
 * its tangent leave a point along a line, so two opposite corners are usually
 * free), then the four sides, then the directions between; then the same
 * further out, for when lines crowd the point.
 * @param {Pt} p @param {number} r @param {number} w @param {number} h @returns {Pt[]}
 */
export function aroundPoint(p, r, w, h) {
  const deg = [45, 135, 315, 225, 0, 180, 90, 270, 22.5, 157.5, 337.5, 202.5, 67.5, 112.5, 292.5, 247.5];
  /** @type {Pt[]} */
  const out = [];
  for (const gap of [3, 9, 16, 24]) {
    for (const d of deg) {
      const ux = Math.cos((d * Math.PI) / 180), uy = -Math.sin((d * Math.PI) / 180);
      // The box hangs off the point (r + gap)·u: by a corner on a diagonal,
      // centred on an edge along an axis, in between otherwise.
      const m = Math.max(Math.abs(ux), Math.abs(uy));
      out.push([p[0] + (r + gap) * ux + (w / 2) * (ux / m), p[1] + (r + gap) * uy + (h / 2) * (uy / m)]);
    }
  }
  return out;
}

/**
 * Centres for a w×h label beside the segment ab, `gap` px off it, at each
 * fraction of its length in turn; at each, the side above the segment first.
 * @param {Pt} a @param {Pt} b @param {number} w @param {number} h @param {number} gap @param {number[]} fractions
 * @returns {Pt[]}
 */
export function alongSegment(a, b, w, h, gap, fractions) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len, ny = dx / len;
  if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
  const off = gap + (w / 2) * Math.abs(nx) + (h / 2) * Math.abs(ny);
  /** @type {Pt[]} */
  const out = [];
  for (const t of fractions) {
    const px = a[0] + t * dx, py = a[1] + t * dy;
    out.push([px + off * nx, py + off * ny], [px - off * nx, py - off * ny]);
  }
  return out;
}

/**
 * Places labels in order, each at its first candidate whose box (grown by
 * `margin`) stays inside `frame` and meets no line, no fixed box and no
 * label placed before it; inside `prefer` (the plotted rectangle) if any such
 * candidate is. A label with no such candidate takes the one with the fewest
 * conflicts and `ok: false`, so a caller or a test can see it.
 * `points`: boxes of marked points, worse to cover than a line or a tick label, because a name there reads as the name of that point.
 * @param {{ frame: Box, prefer?: Box, lines: Pt[][], boxes: Box[], points?: Box[], labels: LabelRequest[], margin?: number }} spec
 * @returns {Record<string, Placement>}
 */
export function placeLabels({ frame, prefer = frame, lines, boxes, points = [], labels, margin = 2 }) {
  /** @type {Record<string, Placement>} */
  const out = {};
  /** @type {Box[]} */
  const taken = [];
  for (const l of labels) {
    let best = null, bestCost = Infinity;
    for (const [cx, cy] of l.candidates) {
      const box = boxAt(cx, cy, l.w, l.h), grown = inflate(box, margin);
      let cost = 0;
      if (grown.x < frame.x || grown.y < frame.y || grown.x + grown.w > frame.x + frame.w || grown.y + grown.h > frame.y + frame.h) cost += 1000;
      for (const pl of lines) for (let i = 1; i < pl.length; i++) if (segmentHitsBox(pl[i - 1], pl[i], grown)) { cost += 1; break; }
      for (const b of boxes) if (boxesOverlap(grown, b)) cost += 1;
      for (const b of points) if (boxesOverlap(grown, b)) cost += 8;
      for (const b of taken) if (boxesOverlap(grown, b)) cost += 10;
      if (grown.x < prefer.x || grown.y < prefer.y || grown.x + grown.w > prefer.x + prefer.w || grown.y + grown.h > prefer.y + prefer.h) cost += 0.5;
      if (cost < bestCost) { best = { cx, cy, box, ok: cost < 1 }; bestCost = cost; }
      if (cost === 0) break;
    }
    if (!best) throw new Error(`label ${l.id} has no candidates`);
    out[l.id] = best;
    taken.push(best.box);
  }
  return out;
}

/**
 * @typedef {object} TickLabel
 * @property {'x' | 'y'} axis
 * @property {number} value
 * @property {string} text
 * @property {number} cx
 * @property {number} cy
 * @property {Box} box
 */

/** U+2212 for negatives, at most two decimals. @param {number} v */
export function tickText(v) {
  return String(+v.toFixed(2)).replace('-', '\u2212');
}

/** @typedef {{ x: [number, number], y: [number, number] }} View  the ranges a plot shows */
/** @typedef {{ left: number, right: number, top: number, bottom: number }} Pad */

/** How far a reader can zoom from a plot's opening view, in and out. */
export const MAX_ZOOM = 20, MIN_ZOOM = 0.5;

/** How far `view` is zoomed in from `home` (1 is home). @param {View} view @param {View} home */
export function zoomOf(view, home) { return (home.x[1] - home.x[0]) / (view.x[1] - view.x[0]); }

/**
 * `view` brought within the zoom limits, about its own centre, and moved so
 * that its centre stays inside `home`: the drawing cannot be lost.
 * @param {View} view @param {View} home @returns {View}
 */
export function clampView(view, home) {
  /** @type {(v: [number, number], h: [number, number]) => [number, number]} */
  const axis = ([lo, hi], [h0, h1]) => {
    const span = Math.min((h1 - h0) / MIN_ZOOM, Math.max((h1 - h0) / MAX_ZOOM, hi - lo));
    const mid = Math.min(h1, Math.max(h0, (lo + hi) / 2));
    return [mid - span / 2, mid + span / 2];
  };
  return { x: axis(view.x, home.x), y: axis(view.y, home.y) };
}

/**
 * `view` itself if it shows the point, otherwise moved, at the same scale,
 * just far enough to show it with a margin.
 * @param {View} view @param {Pt} p @returns {View}
 */
export function viewContaining(view, [px, py]) {
  /** @type {(v: [number, number], p: number) => [number, number]} */
  const axis = ([lo, hi], p) => {
    const m = 0.15 * (hi - lo), d = p < lo ? p - m - lo : p > hi ? p + m - hi : 0;
    return [lo + d, hi + d];
  };
  const inside = px >= view.x[0] && px <= view.x[1] && py >= view.y[0] && py <= view.y[1];
  return inside ? view : { x: axis(view.x, px), y: axis(view.y, py) };
}

/**
 * The view a w×h frame with bounding box `bbox` (JSXGraph's order) shows
 * inside its margins: the inverse of plotFrame()'s bbox.
 * @param {number[]} bbox @param {number} w @param {number} h @param {Pad} pad @returns {View}
 */
export function viewOfBBox([x0, y1, x1, y0], w, h, pad) {
  const ux = (x1 - x0) / w, uy = (y1 - y0) / h;
  return { x: [x0 + pad.left * ux, x1 - pad.right * ux], y: [y0 + pad.bottom * uy, y1 - pad.top * uy] };
}

const TICK_LEN = 5;

/**
 * The frame of a function plot of [x0, x1] × [y0, y1] in a w×h px figure:
 * the plotted rectangle inset by `pad`, a spine down its left side and one
 * along its bottom with outward ticks, their numbers in the margins (where
 * no line of the plot reaches them), and a zero line across the rectangle
 * when y = 0 is inside it. `measure(text, px)` gives a tick number's size;
 * `every` fixes the tick steps where a round number is the wrong one (90°).
 * @param {{ w: number, h: number, pad: { left: number, right: number, top: number, bottom: number },
 *   x: [number, number], y: [number, number], tickPx: number, measure: (text: string, px: number) => [number, number], every?: { x?: number, y?: number } }} spec
 */
export function plotFrame({ w, h, pad, x: [x0, x1], y: [y0, y1], tickPx, measure, every = {} }) {
  /** @type {Box} */
  const plot = { x: pad.left, y: pad.top, w: w - pad.left - pad.right, h: h - pad.top - pad.bottom };
  const kx = plot.w / (x1 - x0), ky = plot.h / (y1 - y0);
  /** @type {(x: number, y: number) => Pt} */
  const px = (x, y) => [plot.x + (x - x0) * kx, plot.y + (y1 - y) * ky];
  /** @type {[number, number, number, number]} [xmin, ymax, xmax, ymin], JSXGraph's order */
  const bbox = [x0 - pad.left / kx, y1 + pad.top / ky, x1 + pad.right / kx, y0 - pad.bottom / ky];
  const xStep = every.x ?? niceStep(x1 - x0, plot.w, 56), yStep = every.y ?? niceStep(y1 - y0, plot.h, 28);
  const left = plot.x, bottom = plot.y + plot.h, right = plot.x + plot.w;
  /** @type {[Pt, Pt][]} */
  const spines = [[[left, plot.y], [left, bottom]], [[left, bottom], [right, bottom]]];
  /** @type {[Pt, Pt][]} */
  const ticks = [];
  /** @type {TickLabel[]} */
  const tickLabels = [];
  for (const v of tickValues(x0, x1, xStep, { zero: true })) {
    const [cx] = px(v, 0), text = tickText(v), [tw, th] = measure(text, tickPx), cy = bottom + TICK_LEN + 2 + th / 2;
    ticks.push([[cx, bottom], [cx, bottom + TICK_LEN]]);
    tickLabels.push({ axis: 'x', value: v, text, cx, cy, box: boxAt(cx, cy, tw, th) });
  }
  for (const v of tickValues(y0, y1, yStep, { zero: true })) {
    const [, cy] = px(0, v), text = tickText(v), [tw, th] = measure(text, tickPx), cx = left - TICK_LEN - 3 - tw / 2;
    ticks.push([[left - TICK_LEN, cy], [left, cy]]);
    tickLabels.push({ axis: 'y', value: v, text, cx, cy, box: boxAt(cx, cy, tw, th) });
  }
  /** @type {[Pt, Pt] | null} */
  const zero = y0 < 0 && y1 > 0 ? [[left, px(0, 0)[1]], [right, px(0, 0)[1]]] : null;
  return { plot, px, kx, ky, bbox, xStep, yStep, spines, ticks, zero, tickLabels };
}
