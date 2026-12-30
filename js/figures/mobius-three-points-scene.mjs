// ABOUTME: The three-point rigidity figure (mobius-transformations w-rigid) as data: the examples, the map through the
// ABOUTME: anchors, the verdict on the reader's guess, the readout, and both charts in pixels, static and live alike.
// @ts-check
//
// The reader places G where they think the map sends D. D′ is drawn only once
// `revealed`. The picture's D′ comes from the matrix (mapOfTriples), the
// verdict on G from the cross-ratio (fourthPoint), so the ✓ can come out
// false if either is wrong.
// No DOM and no library: the build draws the static form from scene() and the
// live figure (mobius-three-points.mjs) uses the same call. Unit tests:
// scripts/test-mobius-three-points.mjs.

import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';
import { EPS, INFINITY, apply, arcNear, crossRatio, distance, finite, fourthPoint, imageCircle, line, mapOfTriples, separation, value } from './projective-line.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** @typedef {import('./projective-line.mjs').P1} P1 */
/** @typedef {'A' | 'B' | 'C' | 'D' | 'A2' | 'B2' | 'C2' | 'G'} Id */
/** @typedef {Cx | null} Val  a value in the chart, or null for infinity */
/** @typedef {{ at: Record<Id, Val>, revealed: boolean }} State */

/** Every point the reader moves, in tab order. @type {{ id: Id, name: string, tex: string, chart: 0 | 1 }[]} */
export const HANDLES = [
  { id: 'A', name: 'A', tex: 'A', chart: 0 }, { id: 'B', name: 'B', tex: 'B', chart: 0 }, { id: 'C', name: 'C', tex: 'C', chart: 0 },
  { id: 'D', name: 'D', tex: 'D', chart: 0 },
  { id: 'A2', name: 'A′', tex: "A'", chart: 1 }, { id: 'B2', name: 'B′', tex: "B'", chart: 1 }, { id: 'C2', name: 'C′', tex: "C'", chart: 1 },
  { id: 'G', name: 'G', tex: 'G', chart: 1 },
];
/** Every point the figure draws, back to front: D′, which nobody moves, under G. */
export const MARKS = [{ id: 'D2', face: 'diamond' }, ...HANDLES.map(({ id, name }) => ({ id, name, hollow: id === 'G' }))];
const SOURCE = /** @type {const} */ (['A', 'B', 'C']), TARGET = /** @type {const} */ (['A2', 'B2', 'C2']);

/** @type {(s: [Val, Val, Val, Val], t: [Val, Val, Val, Val]) => Record<Id, Val>} */
const place = ([A, B, C, D], [A2, B2, C2, G]) => ({ A, B, C, D, A2, B2, C2, G });

/** The examples, in menu order: where the points start. @type {Record<string, { label: string, at: Record<Id, Val> }>} */
export const EXAMPLES = {
  free: { label: 'a map to work out', at: place([[-2, -1], [0, 2], [2, -1], [1, 1]], [[-2, 0], [0.5, 2], [1, -1], [-1, -2]]) },
  same: { label: 'both triples the same', at: place([[-2, -1], [0, 2], [2, -1], [1, 1]], [[-2, -1], [0, 2], [2, -1], [-1, -2]]) },
  reciprocal: { label: '$0, 1, \\infty \\mapsto \\infty, 1, 0$', at: place([[0, 0], [1, 0], null, [2, 0]], [null, [1, 0], [0, 0], [-1, -1]]) },
  cayley: { label: '$0, 1, \\infty \\mapsto -1, 0, 1$', at: place([[0, 0], [1, 0], null, [0, 2]], [[-1, 0], [0, 0], [1, 0], [-1, -2]]) },
};
export const START = 'free';
/** @param {string} key @returns {State} */
export const opening = (key) => ({ at: { ...EXAMPLES[key].at }, revealed: false });

/** Each chart shows |Re| and |Im| up to HALF; a grid line is drawn every GRID. */
export const HALF = 3, GRID = 0.5;
/** A checked guess this close to D′ is right, and takes its place exactly; so does one dragged this close once D′ is shown. */
export const NEAR = 0.15, CATCH = 0.08;
/** Below this chordal distance between two anchors, the figure says the map is sensitive. */
const CLOSE = 0.03;

/** @param {Val} z @returns {P1} */
const P = (z) => (z ? finite(...z) : INFINITY);
/** @param {State} s @param {readonly Id[]} ids */
const pts = (s, ids) => ids.map((id) => P(s.at[id]));

/** The names of two anchors of one triple less than `under` apart, or null. @param {State} s @param {number} under */
function closest(s, under) {
  for (const ids of [SOURCE, TARGET]) {
    if (separation(pts(s, ids)) >= under) continue;
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
      if (distance(P(s.at[ids[i]]), P(s.at[ids[j]])) < under) return [ids[i], ids[j]];
    }
  }
  return null;
}

/** The two anchors that coincide, if any: there is then no map. @param {State} s */
export const collision = (s) => closest(s, EPS);

/** T(D) by the matrix; undefined when there is no map. @param {State} s @returns {Val | undefined} */
export function imageOfD(s) {
  const m = mapOfTriples(pts(s, SOURCE), pts(s, TARGET));
  return m ? value(apply(m, P(s.at.D))) : undefined;
}

/** [A, B; C, D] and [A′, B′; C′, G]; null where 0/0. @param {State} s */
export function ratios(s) {
  const [a, b, c] = pts(s, SOURCE), [a2, b2, c2] = pts(s, TARGET);
  return { source: crossRatio(a, b, c, P(s.at.D)), guess: crossRatio(a2, b2, c2, P(s.at.G)) };
}

/**
 * Where the cross-ratio puts the fourth point, and how far G is from it in
 * the chart (null when either is infinity and the other is not). Undefined
 * when two anchors coincide.
 * @param {State} s @returns {{ forced: Val, off: number | null } | undefined}
 */
export function verdict(s) {
  const { source } = ratios(s);
  if (collision(s) || !source) return undefined;
  const [a, b, c] = pts(s, TARGET);
  const forced = value(fourthPoint(a, b, c, source)), g = s.at.G;
  if (!forced || !g) return { forced, off: forced === g ? 0 : null };
  return { forced, off: Math.hypot(forced[0] - g[0], forced[1] - g[1]) };
}

/** @param {number} v @param {number} digits */
const num = (v, digits) => {
  const r = Math.abs(v) >= 1000 ? +v.toPrecision(4) : +v.toFixed(digits);
  return Math.abs(r) >= 1e5 ? r.toExponential(1).replace(/\.0?e\+?(-?)(\d+)/, ' \\cdot 10^{$1$2}').replace(/e\+?(-?)(\d+)/, ' \\cdot 10^{$1$2}') : String(r === 0 ? 0 : r);
};
/** A complex number the way a person writes it, in TeX. @param {Val} z @param {number} [digits] */
export function tex(z, digits = 2) {
  if (!z) return '\\infty';
  const re = num(z[0], digits), im = num(Math.abs(z[1]), digits);
  if (im === '0') return re;
  const i = im === '1' ? 'i' : `${im}i`;
  return re === '0' ? `${z[1] < 0 ? '-' : ''}${i}` : `${re} ${z[1] < 0 ? '-' : '+'} ${i}`;
}
/** The same for a screen reader and the figure's own text. @param {Val} z */
export const plain = (z) => tex(z).replace('\\infty', '∞').replaceAll('-', '−').replace(/ \\cdot 10\^\{(−?\d+)\}/g, ' × 10^$1');

const T = (/** @type {Id} */ id) => HANDLES.find((h) => h.id === id)?.tex;
export const nameOf = (/** @type {Id} */ id) => HANDLES.find((h) => h.id === id)?.name ?? id;

/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const hit = collision(s);
  if (hit) return `$${T(hit[0])}$ and $${T(hit[1])}$ are the same point, so no Möbius map matches the triples.\nMove them apart.`;
  const { source, guess } = ratios(s), near = closest(s, CLOSE);
  const care = near ? `\n$${T(near[0])}$ and $${T(near[1])}$ nearly coincide: a small move of either swings the map.` : '';
  const left = `$[A,B;C,D] = ${tex(source && value(source), 3)}$`;
  const v = verdict(s);
  if (!s.revealed || !v) return `${left}\n$G$ is your guess for the image of $D$.${care}`;
  const right = `$[A',B';C',G] = ${tex(guess && value(guess), 3)}$`;
  const says = v.off !== null && v.off < 1e-9 ? `Equal: $G$ is the image $D' = ${tex(v.forced)}$.`
    : `Not equal: the image is $D' = ${tex(v.forced)}$${v.off === null ? '' : `, $${num(v.off, 2)}$ from $G$`}.`;
  return `${left}, $\\ ${right.slice(1)}\n${says}${care}`;
}

export const LABEL_PX = 14, TICK_PX = 12;
export const RADIUS = 6;
const PAD = { left: 38, right: 8, top: 26, bottom: 24 };
/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [Math.ceil(t.length * px * 0.62), Math.ceil(px * 1.35)];

// Re z constant, Im z constant, and the two axes stronger, so that squares can be counted from them.
const GRID_CSS = /** @type {Record<string, string>} */ ({
  re: 'stroke:color-mix(in srgb, var(--blue) 60%, var(--panel));stroke-width:1',
  im: 'stroke:color-mix(in srgb, var(--violet) 60%, var(--panel));stroke-width:1',
  axes: 'stroke:var(--mute);stroke-width:2',
});
const COLOR = /** @type {Record<string, string>} */ ({ D: 'pink', G: 'pink', D2: 'green' });
export const colorOf = (/** @type {string} */ id) => COLOR[id] ?? 'yellow';

/**
 * Both charts in a w×h px frame, side by side, or one above the other when
 * the frame is taller than wide. `measure(text, px)` gives a text's size.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, cw = stacked ? w : w / 2, ch = stacked ? h / 2 : h;
  const side = Math.min(cw - PAD.left - PAD.right, ch - PAD.top - PAD.bottom);
  const m = mapOfTriples(pts(s, SOURCE), pts(s, TARGET));
  const dPrime = s.revealed ? imageOfD(s) : undefined;

  const charts = [0, 1].map((k) => {
    const left = (stacked ? 0 : k * cw) + PAD.left + (cw - PAD.left - PAD.right - side) / 2, top = (stacked ? k * ch : 0) + PAD.top;
    const frame = plotFrame({ w, h, pad: { left, right: w - left - side, top, bottom: h - top - side }, x: [-HALF, HALF], y: [-HALF, HALF], tickPx: TICK_PX, measure });
    /** @type {Record<string, string>} */
    const grid = { re: '', im: '', axes: '' };
    if (k === 0 || m) {
      for (let i = -HALF / GRID; i <= HALF / GRID; i++) {
        for (const re of [true, false]) {
          const l = re ? line([i * GRID, 0], [0, 1]) : line([0, i * GRID], [1, 0]);
          const arc = arcNear(k === 0 || !m ? l : imageCircle(m, l), [0, 0], HALF * Math.SQRT2);
          if (arc) grid[i === 0 ? 'axes' : re ? 're' : 'im'] += `M${arc.map((z) => frame.px(...z).map((v) => v.toFixed(1)).join()).join('L')}`;
        }
      }
    }
    return { ...frame, grid };
  });

  const inView = (/** @type {Val | undefined} */ z) => !!z && Math.abs(z[0]) <= HALF + 1e-9 && Math.abs(z[1]) <= HALF + 1e-9;
  const hit = collision(s);
  /** @type {{ id: Id | 'D2', name: string, chart: 0 | 1, z: Val | undefined }[]} */
  const all = [...HANDLES.map((q) => ({ id: q.id, name: q.name, chart: q.chart, z: s.at[q.id] })), ...(dPrime === undefined ? [] : [{ id: /** @type {'D2'} */ ('D2'), name: 'D′', chart: /** @type {1} */ (1), z: dPrime }])];
  const matched = dPrime !== undefined && verdict(s)?.off === 0;
  const dots = all.filter((q) => inView(q.z)).map((q) => ({
    id: q.id, name: q.id === 'D2' && matched ? 'G = D′' : q.name, chart: q.chart, p: charts[q.chart].px(.../** @type {Cx} */ (q.z)),
    color: hit?.some((x) => x === q.id) ? 'orange' : colorOf(q.id),
  }));
  const gd = ['G', 'D2'].map((id) => dots.find((d) => d.id === id)?.p);
  const gap = gd[0] && gd[1] && !matched ? /** @type {[Pt, Pt]} */ (gd) : null;

  // Above each chart: its name, and the points that have no place in it.
  const captions = charts.map((c, k) => {
    const out = all.filter((q) => q.chart === k && !inView(q.z)).map((q) => (q.z ? `${q.name} is outside` : `${q.name} = ∞`)).join(' · ');
    const cy = c.plot.y - 12;
    return [{ id: `title${k}`, text: k === 0 ? 'z' : 'w = T(z)', italic: true, left: c.plot.x, cy }, { id: `note${k}`, text: out, right: w - c.plot.x - c.plot.w, cy }];
  });
  const strokes = [
    ...charts.flatMap((c, k) => Object.entries(c.grid).map(([kind, d]) => ({ id: `${kind}${k}`, d, css: GRID_CSS[kind], chart: k }))),
    { id: 'gap', d: gap ? `M${gap[0].join()}L${gap[1].join()}` : '', css: 'stroke:var(--green);stroke-width:2;stroke-dasharray:5 4', chart: null },
  ];

  const labelled = dots.filter((d) => !(matched && d.id === 'G'));
  const requests = labelled.map((d) => { const [lw, lh] = measure(d.name, LABEL_PX); return { id: d.id, w: lw, h: lh, candidates: aroundPoint(d.p, RADIUS, lw, lh) }; });
  const boxes = [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2))];
  const placed = requests.length ? placeLabels({ frame: { x: 0, y: 0, w, h }, lines: gap ? [gap] : [], boxes: [...boxes, ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 24))], labels: requests }) : {};
  const labels = labelled.map((d) => ({ id: d.id, text: d.name, color: d.color, ...placed[d.id] }));
  return { w, h, charts, strokes, dots, labels, captions: captions.flat(), matched, hasMap: !!m };
}

/** The value under a pixel of a chart, to the drag's step of 0.05, kept in the chart. @param {ReturnType<typeof scene>} sc @param {0 | 1} chart @param {Pt} px @returns {Cx} */
export function valueAt(sc, chart, [x, y]) {
  const { plot, kx, ky } = sc.charts[chart];
  const to = (/** @type {number} */ v) => Math.min(HALF, Math.max(-HALF, Math.round(v * 20) / 20)) + 0;
  return [to((x - plot.x) / kx - HALF), to(HALF - (y - plot.y) / ky)];
}
