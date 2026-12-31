// ABOUTME: Lays out a figure of one or more small charts in pixels, with curves, points and names, in the form
// ABOUTME: js/figures/panels.mjs draws live and the build draws as the static form.
// @ts-check
//
// No DOM and no library. A figure's scene module names its charts, adds its
// curves and points with curve() and mark(), and returns finish(). Names keep
// clear of curves, axes, points and one another.

import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {[number, number]} V */
/** @typedef {(text: string, px: number) => [number, number]} Measure */
/** @typedef {{ x: V, y: V, square?: boolean, even?: boolean, title: string, every?: { x?: number, y?: number }, left?: number }} ChartSpec  `square`: a square frame; `even`: one unit is equally long on both axes, whatever the ranges; `left`: room in px for the numbers beside a wide-numbered y axis */
/** @typedef {{ id: string, name?: string, chart: number, bare?: boolean, hollow?: boolean }} FigureMark  one with a `name` is the reader's to move; a `bare` one is a name without a point */

export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
const PAD = { left: 36, right: 20, top: 28, bottom: 24 };
/** @type {Measure} */
const estimateSize = (text, px) => [Math.ceil(text.length * px * 0.62), Math.ceil(px * 1.35)];

/**
 * The charts side by side in a w×h px frame, or one above the other when the
 * frame is taller than wide.
 * @param {ChartSpec[]} specs @param {number} w @param {number} h @param {Measure} [measure]
 */
export function chartScene(specs, w, h, measure = estimateSize) {
  const stacked = specs.length > 1 && h > w, cw = stacked ? w : w / specs.length, ch = stacked ? h / specs.length : h;
  const charts = specs.map((c, k) => {
    const x0 = stacked ? 0 : k * cw, y0 = stacked ? k * ch : 0, room = c.left ?? PAD.left, aw = cw - room - PAD.right, ah = ch - PAD.top - PAD.bottom;
    const side = Math.min(aw, ah), across = c.x[1] - c.x[0], up = c.y[1] - c.y[0], unit = Math.min(aw / across, ah / up);
    const pw = c.even ? unit * across : c.square ? side : aw, ph = c.even ? unit * up : c.square ? side : ah, left = x0 + room + (aw - pw) / 2, top = y0 + PAD.top;
    return plotFrame({ w, h, pad: { left, top, right: w - left - pw, bottom: h - top - ph }, x: c.x, y: c.y, tickPx: TICK_PX, measure, every: c.every });
  });
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [];
  /** @type {{ id: string, text: string, color: string, at: Pt[], bare: boolean | 'right' }[]} */
  const marks = [];
  /** @type {Pt[][]} */
  const lines = charts.flatMap((c) => c.spines);
  const px = (/** @type {number} */ c, /** @type {V} */ z) => charts[c].px(z[0], z[1]);
  const cut = (/** @type {number} */ v) => Math.max(-4000, Math.min(4000, v)).toFixed(1);
  return {
    charts, strokes, px,
    /** A curve through the points; with none, an empty stroke that keeps its place. `clear`: names keep off it. @param {string} id @param {number} chart @param {V[]} zs @param {string} css @param {boolean} [clear] */
    curve(id, chart, zs, css, clear = true) {
      const ps = zs.map((z) => px(chart, z));
      strokes.push({ id, chart, css, d: ps.map((p, i) => `${i ? 'L' : 'M'}${cut(p[0])},${cut(p[1])}`).join('') });
      if (clear) for (let i = 1; i < ps.length; i++) lines.push([ps[i - 1], ps[i]]);
    },
    /** A point with its name, or with `bare` only the name; it goes beside the first of `at` where there is room, and with 'right' just to the right of it, as in a key. @param {string} id @param {string} text @param {string} color @param {number} chart @param {V[]} at @param {boolean | 'right'} [bare] */
    mark(id, text, color, chart, at, bare = false) { marks.push({ id, text, color, at: at.map((z) => px(chart, z)), bare }); },
    finish() {
      const dots = marks.filter((m) => !m.bare).map(({ id, at, color }) => ({ id, p: at[0], color }));
      const placed = placeLabels({
        frame: { x: 0, y: 0, w, h }, lines,
        boxes: [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 22))],
        points: dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)),
        labels: marks.map((m) => { const [lw, lh] = measure(m.text, LABEL_PX); return { id: m.id, w: lw, h: lh, candidates: m.bare === 'right' ? [[m.at[0][0] + 4 + lw / 2, m.at[0][1]]] : m.at.flatMap((p) => aroundPoint(p, m.bare ? 0 : RADIUS, lw, lh)) }; }),
      });
      const labels = marks.map((m) => ({ id: m.id, text: m.text, color: m.color, ...placed[m.id] }));
      const captions = charts.map((c, k) => ({ id: `title${k}`, text: specs[k].title, left: c.plot.x, cy: c.plot.y - 14 }));
      return { w, h, charts, strokes, dots, labels, captions };
    },
  };
}
/** 0, 1/n, 2/n, …, 1. @param {number} n */
export const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
