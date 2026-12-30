// ABOUTME: The tangent figure (mobius-transformations w-tangent) as data: a unit vector, the line it spans, the slope
// ABOUTME: that line has, and the tangent curve over a full turn, with every vector of the wanted slope found so far.
// @ts-check
//
// Angles are whole or fractional degrees in [0, 360). The figure asks for
// every vector of a given slope; `found` holds those the reader has reached.
// No DOM and no library. Unit tests: scripts/test-mobius-coordinates.mjs.

import { aroundPoint, boxAt, clipLine, placeLabels, plotFrame } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {{ deg: number, goal: string, found: number[] }} State */

/** Slopes to look for: `deg` is one angle that has it. In menu order. @type {Record<string, { label: string, tex: string, deg: number }>} */
export const GOALS = {
  one: { label: '$1$', tex: '1', deg: 45 },
  root: { label: '$-\\sqrt3$', tex: '-\\sqrt3', deg: 120 },
  infinity: { label: '$\\infty$', tex: '\\infty', deg: 90 },
};
/** @type {State} */
export const START = { deg: 20, goal: 'one', found: [] };
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
const TOP = 4, HALF = 2.2;

export const wrap = (/** @type {number} */ deg) => ((deg % 360) + 360) % 360;
/** cos and sin, exact at multiples of 90°. @param {number} deg @returns {Pt} */
export function unit(deg) {
  const d = wrap(deg);
  if (d % 90 === 0) return /** @type {Pt} */ ([[1, 0], [0, 1], [-1, 0], [0, -1]][d / 90]);
  return [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];
}
/** The slope y/x of the line a vector spans; null for the vertical one. @param {number} deg */
export function slope(deg) { const [x, y] = unit(deg); return x === 0 ? null : y / x; }
/**
 * Whether the vector at `deg` spans the line of the goal: x·y₀ − y·x₀ = 0 for
 * the two vectors, a check that uses neither a slope nor a period.
 * @param {number} deg @param {string} goal
 */
export function meets(deg, goal) {
  const [x, y] = unit(deg), [x0, y0] = unit(GOALS[goal].deg);
  return Math.abs(x * y0 - y * x0) < 1e-9;
}
/** The angle of a vector with the wanted slope within `reach` degrees of `deg`, or null. @param {number} deg @param {string} goal @param {number} reach */
export function nearby(deg, goal, reach) {
  for (const d of [GOALS[goal].deg, GOALS[goal].deg + 180]) {
    const off = Math.abs(wrap(deg - d + 180) - 180);
    if (off <= reach) return wrap(d);
  }
  return null;
}

const two = (/** @type {number} */ v) => String(+v.toFixed(2) + 0);
/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const [x, y] = unit(s.deg), t = slope(s.deg), n = s.found.length;
  const at = `$\\theta = ${+s.deg.toFixed(1)}^\\circ$, $R_\\theta = \\begin{pmatrix}${two(x)}&${two(-y)}\\\\${two(y)}&${two(x)}\\end{pmatrix}$, slope $${t === null ? '\\infty' : Math.abs(t) >= 100 ? t.toFixed(0) : two(t)}$.`;
  const goal = `Unit vectors of slope $${GOALS[s.goal].tex}$ found: $${n}$`;
  return `${at}\n${goal}${n === 0 ? '.' : n === 1 ? '; there is another.' : ', at angles $180^\\circ$ apart. That is all.'}`;
}

/** Back to front; v is the reader's to move, on the circle. */
export const MARKS = [{ id: 'f0' }, { id: 'f1' }, { id: 'p0' }, { id: 'p1' }, { id: 't', face: 'diamond' }, { id: 'c' }, { id: 'v', name: 'v' }];
const PAD = { left: 38, right: 20, top: 26, bottom: 24 };
/** @param {string} s @param {number} px @returns {[number, number]} */
const estimateSize = (s, px) => [Math.ceil(s.length * px * 0.62), Math.ceil(px * 1.35)];
const LIGHT = 'stroke:color-mix(in srgb, var(--mute) 35%, var(--panel));stroke-width:1';

/**
 * The circle and the graph in a w×h px frame, side by side, or stacked when it is taller than wide.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, cw = stacked ? w : w / 2, ch = stacked ? h / 2 : h;
  const side = Math.min(cw - PAD.left - PAD.right, ch - PAD.top - PAD.bottom);
  const pad = [0, 1].map((k) => {
    const left = (stacked ? 0 : k * cw) + PAD.left + (cw - PAD.left - PAD.right - side) / 2, top = (stacked ? k * ch : 0) + PAD.top;
    return { left, right: w - left - side, top, bottom: h - top - side };
  });
  const circle = plotFrame({ w, h, pad: pad[0], x: [-HALF, HALF], y: [-HALF, HALF], tickPx: TICK_PX, measure, every: { x: 1, y: 1 } });
  const graph = plotFrame({ w, h, pad: pad[1], x: [0, 360], y: [-TOP, TOP], tickPx: TICK_PX, measure, every: { x: 90 } });
  const charts = [circle, { ...graph, tickLabels: graph.tickLabels.map((q) => (q.axis === 'x' ? { ...q, text: `${q.text}°` } : q)) }];
  const M = (/** @type {Pt[] | null} */ ps) => (ps ? `M${ps.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}` : '');

  const v = unit(s.deg), t = slope(s.deg), O = circle.px(0, 0), hit = s.found.some((d) => d === s.deg);
  const span = clipLine(O, [v[0], -v[1]], circle.plot);
  // Three branches, each drawn up to the plot's edge: none crosses an asymptote.
  const edge = (Math.atan(TOP * 1.5) * 180) / Math.PI;
  const branches = [[0, edge], [180 - edge, 180 + edge], [360 - edge, 360]].map(([a, b]) => M(Array.from({ length: 81 }, (_, i) => { const d = a + ((b - a) * i) / 80; return graph.px(d, Math.tan((d * Math.PI) / 180)); }))).join('');
  const r = circle.kx;
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'axes', d: M([circle.px(-HALF, 0), circle.px(HALF, 0)]) + M([circle.px(0, -HALF), circle.px(0, HALF)]), css: LIGHT, chart: 0 },
    { id: 'zero', d: M([graph.px(0, 0), graph.px(360, 0)]), css: LIGHT, chart: 1 },
    { id: 'poles', d: [90, 270].map((d) => M([graph.px(d, -TOP), graph.px(d, TOP)])).join(''), css: 'stroke:var(--mute);stroke-width:1.5;stroke-dasharray:4 4', chart: 1 },
    { id: 'circle', d: `M${O[0] - r},${O[1]}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`, css: 'stroke:var(--mute);stroke-width:1.5', chart: 0 },
    { id: 'ruler', d: M([circle.px(1, -HALF), circle.px(1, HALF)]), css: 'stroke:var(--blue);stroke-width:2', chart: 0 },
    { id: 'tangent', d: branches, css: 'stroke:var(--blue);stroke-width:2', chart: 1 },
    { id: 'span', d: M(span), css: `stroke:var(--${hit ? 'green' : 'yellow'});stroke-width:2;stroke-dasharray:6 4`, chart: 0 },
    { id: 'vector', d: M([O, circle.px(...v)]), css: `stroke:var(--${hit ? 'green' : 'yellow'});stroke-width:3.5`, chart: 0 },
    { id: 'theta', d: M([graph.px(s.deg, -TOP), graph.px(s.deg, TOP)]), css: `stroke:var(--${hit ? 'green' : 'yellow'});stroke-width:1.5`, chart: 1 },
  ];
  /** @type {{ id: string, text: string, p: Pt, color: string }[]} */
  const all = [{ id: 'v', text: 'v', p: circle.px(...v), color: hit ? 'green' : 'yellow' }];
  if (t !== null && Math.abs(t) <= HALF) all.push({ id: 't', text: 'slope', p: circle.px(1, t), color: 'blue' });
  if (t !== null && Math.abs(t) <= TOP) all.push({ id: 'c', text: '', p: graph.px(s.deg, t), color: hit ? 'green' : 'yellow' });
  s.found.forEach((d, i) => {
    const g = slope(d);
    if (d !== s.deg) all.push({ id: `f${i}`, text: `${d}°`, p: circle.px(...unit(d)), color: 'green' });
    if (g !== null) all.push({ id: `p${i}`, text: `${d}°`, p: graph.px(d, g), color: 'green' });
  });
  const dots = all.map(({ id, p, color }) => ({ id, p, color })), named = all.filter((q) => q.text);
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h },
    lines: [...(span ? [span] : []), [circle.px(1, -HALF), circle.px(1, HALF)], [graph.px(s.deg, -TOP), graph.px(s.deg, TOP)]],
    boxes: [...charts.flatMap((c) => c.tickLabels.map((q) => q.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 24))],
    labels: named.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.p, RADIUS, lw, lh) }; }),
  });
  const labels = named.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] }));
  const captions = [
    { id: 'title0', text: 'the line spanned by v, and x = 1', left: circle.plot.x, cy: circle.plot.y - 12 },
    { id: 'title1', text: 'tan θ', italic: true, left: graph.plot.x, cy: graph.plot.y - 12 },
    { id: 'note1', text: t === null ? 'slope ∞: no point on the graph' : '', right: w - graph.plot.x - graph.plot.w, cy: graph.plot.y - 12 },
  ];
  return { w, h, charts, strokes, dots, labels, captions, centre: O, hit };
}

/** The angle of a pixel seen from the circle's centre, to a whole degree. @param {ReturnType<typeof scene>} sc @param {Pt} px @returns {number | null} */
export function angleAt(sc, [x, y]) {
  const dx = x - sc.centre[0], dy = sc.centre[1] - y;
  return Math.hypot(dx, dy) < 4 ? null : wrap(Math.round((Math.atan2(dy, dx) * 180) / Math.PI));
}
