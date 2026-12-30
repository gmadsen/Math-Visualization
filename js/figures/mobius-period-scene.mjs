// ABOUTME: The one-period figure (mobius-transformations w-period) as data: a point of the plane cut into unit strips, the
// ABOUTME: cylinder the strips roll up to, and q = exp(2πiz), with the points that share its q once the reader has guessed.
// @ts-check
//
// Points sit on a grid of STEP, so that a whole step is a whole step exactly.
// No DOM and no library. Unit tests: scripts/test-mobius-periods.mjs.

import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';
import { tex } from './complex-text.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {{ z: Pt, guess: Pt, revealed: boolean }} State */

export const STEP = 0.05, X = /** @type {Pt} */ ([-1, 2]), Y = /** @type {Pt} */ ([-0.2, 1.4]);
/** @type {State} */
export const START = { z: [0.3, 0.15], guess: [-0.55, 0.7], revealed: false };
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
/** Half the width of the q-plane shown. */
export const HALF = 1.5;

const clean = (/** @type {number} */ v) => +v.toFixed(6) + 0;
/** The grid point nearest p, inside the strips shown. @param {Pt} p @returns {Pt} */
export const snap = ([x, y]) => {
  const on = (/** @type {number} */ v, /** @type {Pt} */ [lo, hi]) => clean(Math.min(hi, Math.max(lo, STEP * Math.round(v / STEP))));
  return [on(x, X), on(y, Y)];
};
export const inView = (/** @type {Pt} */ [x, y]) => x >= X[0] - 1e-9 && x <= X[1] + 1e-9 && y >= Y[0] - 1e-9 && y <= Y[1] + 1e-9;

/** exp(2πiz). @param {Pt} z @returns {Pt} */
export function q([x, y]) {
  const r = Math.exp(-2 * Math.PI * y), a = 2 * Math.PI * x;
  return [r * Math.cos(a), r * Math.sin(a)];
}
/**
 * How G compares with z, from the two values of q alone: the picture's
 * translates play no part.
 * @param {State} s @returns {'self' | 'equal' | 'turned' | 'scaled'}
 */
export function verdict({ z, guess }) {
  if (z[0] === guess[0] && z[1] === guess[1]) return 'self';
  const a = q(z), b = q(guess), r = Math.hypot(...a);
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= 1e-9 * r) return 'equal';
  return Math.abs(Math.hypot(...b) - r) <= 1e-9 * r ? 'turned' : 'scaled';
}
/** The points z + n in view, n ≠ 0. @param {Pt} z @returns {{ n: number, p: Pt }[]} */
export function translates([x, y]) {
  return [-3, -2, -1, 1, 2, 3].map((n) => ({ n, p: /** @type {Pt} */ ([clean(x + n), y]) })).filter(({ p }) => inView(p));
}
/** The translate of z that G meant: within `steps` grid steps each way; null if none is. @param {State} s @param {number} steps @returns {Pt | null} */
export function meant({ z, guess }, steps) {
  const near = (/** @type {number} */ d) => Math.abs(d) <= steps * STEP + 1e-9;
  return translates(z).find(({ p }) => near(p[0] - guess[0]) && near(p[1] - guess[1]))?.p ?? null;
}

/** @param {number} v */
const size = (v) => {
  if (v >= 0.001) return String(+v.toPrecision(3));
  const [m, e] = v.toExponential(1).split('e');
  return `${m}\\cdot10^{${+e}}`;
};
/** q in TeX: its modulus, and its angle as a fraction of a turn. @param {Pt} z */
export function qTeX([x, y]) {
  const turn = clean(x - Math.floor(x + 1e-9));
  return `${size(Math.exp(-2 * Math.PI * y))}${turn === 0 ? '' : `\\,e^{2\\pi i\\cdot${turn}}`}`;
}
/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const at = `$z=${tex(s.z)}$, $q=${qTeX(s.z)}$.`;
  if (!s.revealed) return `${at}\n$G$ is your guess: a different point with this $q$.`;
  const v = verdict(s), n = Math.round(s.guess[0] - s.z[0]);
  if (v === 'self') return `${at}\n$G$ is $z$ itself. The others are marked.`;
  if (v === 'equal') return `${at}\n$G=z${n < 0 ? '-' : '+'}${Math.abs(n)}$ has the same $q$.`;
  return `${at}\n$q(G)=${qTeX(s.guess)}$: ${v === 'turned' ? 'the same size, another direction' : 'another size'}.`;
}

/** Back to front; z and G are the reader's to move. A point on the far side of the cylinder is hollow. */
export const MARKS = [
  { id: 't0' }, { id: 't1' }, { id: 't2' },
  { id: 'gb', hollow: true }, { id: 'zb', hollow: true }, { id: 'gf' }, { id: 'zf' },
  { id: 'qz' }, { id: 'qG', face: 'diamond' }, { id: 'z', name: 'z' }, { id: 'G', name: 'G', hollow: true },
];
/** @param {string} s @param {number} px @returns {[number, number]} */
const estimateSize = (s, px) => [Math.ceil(s.length * px * 0.62), Math.ceil(px * 1.35)];
const LIGHT = 'stroke:color-mix(in srgb, var(--mute) 35%, var(--panel));stroke-width:1';
const BACK = 'stroke-dasharray:3 4';
// The angle at which the seam x = 0 stands on the cylinder: on the near side, left of the middle.
const SEAM = -0.7, TILT = 0.28;

/**
 * The strips, the cylinder at the same height, and the q-plane, in a w×h px
 * frame; the q-plane goes below when it is taller than wide.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, L = 36, TOP = 38, FOOT = 28, GAP = 24, CYL = 0.62, high = Y[1] - Y[0];
  const u = stacked ? (w - L - GAP - 14) / (3 + CYL) : Math.min((w - L - GAP - 56 - 14) / (3 + CYL + high), (h - TOP - FOOT) / high);
  const plane = plotFrame({ w, h, pad: { left: L, top: TOP, right: w - L - 3 * u, bottom: h - TOP - high * u }, x: X, y: Y, tickPx: TICK_PX, measure, every: { x: 1, y: 0.5 } });
  const side = stacked ? Math.min(w - L - 14, h - 2 * TOP - 2 * FOOT - high * u) : high * u;
  const ql = stacked ? L + (w - L - 14 - side) / 2 : L + 3 * u + GAP + CYL * u + 56, qt = stacked ? 2 * TOP + FOOT + high * u : TOP;
  const disk = plotFrame({ w, h, pad: { left: ql, top: qt, right: w - ql - side, bottom: h - qt - side }, x: [-HALF, HALF], y: [-HALF, HALF], tickPx: TICK_PX, measure, every: { x: 1, y: 1 } });
  const M = (/** @type {Pt[]} */ ps) => `M${ps.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}`;
  const seg = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ y1) => M([plane.px(x0, y0), plane.px(x1, y1)]);

  // The cylinder shares the strips' vertical scale: a point and its image are at one height.
  const R = (CYL / 2) * u, cx = L + 3 * u + GAP + R;
  /** @type {(x: number, y: number) => { p: Pt, front: boolean }} */
  const roll = (x, y) => { const a = 2 * Math.PI * x + SEAM; return { p: [cx + R * Math.sin(a), plane.px(0, y)[1] + TILT * R * Math.cos(a)], front: Math.cos(a) >= -1e-9 }; };
  const ring = (/** @type {number} */ y, /** @type {boolean} */ front) => M(Array.from({ length: 33 }, (_, i) => { const a = (front ? -Math.PI / 2 : Math.PI / 2) + (Math.PI * i) / 32; return /** @type {Pt} */ ([cx + R * Math.sin(a), plane.px(0, y)[1] + TILT * R * Math.cos(a)]); }));
  const O = disk.px(0, 0), circle = (/** @type {number} */ rad) => { const r = +rad.toFixed(1); return `M${(O[0] - r).toFixed(1)},${O[1].toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`; };

  const val = q(s.z), v = s.revealed ? verdict(s) : null, good = v === 'equal';
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'strip', d: `${M([plane.px(0, Y[0]), plane.px(0, Y[1]), plane.px(1, Y[1]), plane.px(1, Y[0])])}Z`, css: 'fill:var(--tint-yellow);stroke:none', chart: 0 },
    { id: 'axes', d: M([disk.px(-HALF, 0), disk.px(HALF, 0)]) + M([disk.px(0, -HALF), disk.px(0, HALF)]), css: LIGHT, chart: 1 },
    { id: 'edges', d: seg(-1, Y[0], -1, Y[1]) + seg(2, Y[0], 2, Y[1]), css: LIGHT, chart: 0 },
    { id: 'real', d: seg(X[0], 0, X[1], 0), css: 'stroke:var(--blue);stroke-width:2', chart: 0 },
    { id: 'seam', d: seg(0, Y[0], 0, Y[1]) + seg(1, Y[0], 1, Y[1]), css: 'stroke:var(--orange);stroke-width:2', chart: 0 },
    { id: 'far', d: ring(Y[0], false), css: `stroke:var(--mute);stroke-width:1.2;${BACK}`, chart: null },
    { id: 'wall', d: M([[cx - R, plane.plot.y], [cx - R, plane.plot.y + plane.plot.h]]) + M([[cx + R, plane.plot.y], [cx + R, plane.plot.y + plane.plot.h]]) + ring(Y[0], true) + ring(Y[1], true) + ring(Y[1], false), css: 'stroke:var(--mute);stroke-width:1.2', chart: null },
    { id: 'ring0', d: ring(0, false), css: `stroke:var(--blue);stroke-width:1.5;${BACK}`, chart: null },
    { id: 'ring1', d: ring(0, true), css: 'stroke:var(--blue);stroke-width:2', chart: null },
    { id: 'seam1', d: M([roll(0, Y[0]).p, roll(0, Y[1]).p]), css: 'stroke:var(--orange);stroke-width:2', chart: null },
    { id: 'unit', d: circle(disk.kx), css: 'stroke:var(--blue);stroke-width:2', chart: 1 },
    { id: 'ray', d: M([O, disk.px(HALF, 0)]), css: 'stroke:var(--orange);stroke-width:2', chart: 1 },
    { id: 'hole', d: circle(3.5), css: 'fill:var(--panel);stroke:var(--mute);stroke-width:1.2', chart: 1 },
    { id: 'arm', d: M([O, disk.px(...val)]), css: 'stroke:var(--yellow);stroke-width:1.5;stroke-dasharray:4 4', chart: 1 },
  ];
  /** @type {{ id: string, text: string, p: Pt, color: string }[]} */
  const all = [];
  const same = s.revealed ? translates(s.z) : [], at = (/** @type {Pt} */ p) => p[0] === s.guess[0] && p[1] === s.guess[1];
  same.forEach(({ n, p }, i) => all.push({ id: `t${i}`, text: at(p) ? '' : `z ${n < 0 ? '−' : '+'} ${Math.abs(n)}`, p: plane.px(...p), color: 'green' }));
  const onCylinder = (/** @type {'z' | 'g'} */ id, /** @type {Pt} */ p, /** @type {string} */ color) => { const r = roll(...p); all.push({ id: id + (r.front ? 'f' : 'b'), text: '', p: r.p, color }); };
  if (s.revealed && !good) onCylinder('g', s.guess, 'pink');
  onCylinder('z', s.z, good ? 'green' : 'yellow');
  const shown = (/** @type {Pt} */ c) => Math.abs(c[0]) <= HALF && Math.abs(c[1]) <= HALF;
  if (shown(val)) all.push({ id: 'qz', text: 'q', p: disk.px(...val), color: good ? 'green' : 'yellow' });
  const other = q(s.guess);
  if (s.revealed && !good && v !== 'self' && shown(other)) all.push({ id: 'qG', text: 'q(G)', p: disk.px(...other), color: 'pink' });
  all.push({ id: 'z', text: 'z', p: plane.px(...s.z), color: 'yellow' }, { id: 'G', text: 'G', p: plane.px(...s.guess), color: 'pink' });

  const dots = all.map(({ id, p, color }) => ({ id, p, color })), named = all.filter((a) => a.text).sort((a, b) => +(b.id === 'z' || b.id === 'G') - +(a.id === 'z' || a.id === 'G'));
  const charts = [plane, disk];
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h },
    lines: [[plane.px(X[0], 0), plane.px(X[1], 0)], ...[-1, 0, 1, 2].map((x) => [plane.px(x, Y[0]), plane.px(x, Y[1])]), [disk.px(0, 0), disk.px(HALF, 0)]],
    boxes: [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), boxAt(w / 2, plane.plot.y - 22, w, 24), boxAt(cx, plane.plot.y + plane.plot.h / 2, 2 * R + 4, plane.plot.h + 24)],
    labels: named.map((a) => { const [lw, lh] = measure(a.text, LABEL_PX); return { id: a.id, w: lw, h: lh, candidates: aroundPoint(a.p, RADIUS, lw, lh) }; }),
  });
  const labels = named.map((a) => ({ id: a.id, text: a.text, color: a.color, ...placed[a.id] }));
  const captions = [
    { id: 'plane', text: 'the plane, in strips of width 1', left: plane.plot.x, cy: plane.plot.y - 22 },
    { id: 'cylinder', text: 'rolled up', left: cx - R, cy: plane.plot.y - 22 },
    { id: 'disk', text: shown(val) ? 'q = exp(2πiz)' : 'q is outside this view', left: disk.plot.x, cy: disk.plot.y - 22 },
  ];
  return { w, h, charts, strokes, dots, labels, captions, plane };
}

/** The point of the plane under a pixel, on the grid. @param {ReturnType<typeof scene>} sc @param {Pt} px */
export function pointAt({ plane: f }, [x, y]) {
  return snap([X[0] + (x - f.plot.x) / f.kx, Y[1] - (y - f.plot.y) / f.ky]);
}
