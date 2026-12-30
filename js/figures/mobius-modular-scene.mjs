// ABOUTME: The modular-invariance figure (mobius-transformations w-modular) as data: a point of the upper half-plane carried by
// ABOUTME: S and T towards the standard domain, the tiles, and what q and j do on the way.
// @ts-check
//
// j is drawn in a disk: the number j/1728 = r·e^{iθ} at distance r/(1 + r)
// from the centre, so that infinity is the rim and every value has a place.
// No DOM and no library. Unit tests: scripts/test-mobius-modular.mjs.

import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';
import { num, tex } from './complex-text.mjs';
import { act, canonical, j, matrixOf, nome, reduction, standing, wordsUpTo } from './modular.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {'S' | 'T' | 't'} Move */
/** `group`: which moves are allowed; `letters`: the longest word whose tile is drawn. @typedef {{ z: Pt, moves: Move[], group: string, letters: number }} State */

export const STEP = 0.05, X = /** @type {Pt} */ ([-2, 2]), Y = /** @type {Pt} */ ([0, 2.2]);
/** The lowest z the reader can choose: there the q-series still converges fast. */
export const LOWEST = 0.15;
export const GROUPS = { both: { label: '$T$ and $S$' }, shift: { label: '$T$ alone' } };
/** @type {State} */
export const START = { z: [0.45, 0.2], moves: [], group: 'both', letters: 3 };
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
/** The moves the figure keeps in its record. */
export const MOST = 24;

const clean = (/** @type {number} */ v) => +v.toFixed(6) + 0;
/** @param {Pt} p @returns {Pt} */
export const snap = ([x, y]) => [clean(Math.min(X[1], Math.max(X[0], STEP * Math.round(x / STEP)))), clean(Math.min(2.1, Math.max(LOWEST, STEP * Math.round(y / STEP))))];
/** Where the moves have carried z. @param {State} s @returns {Pt} */
export const where = (s) => act(matrixOf(s.moves), s.z);
/** Whether the point has arrived, and what is still wrong: with T alone the target is the strip −½ ≤ Re z < ½. @param {State} s */
export function arrival(s) {
  const w = where(s);
  if (s.group === 'shift') return w[0] >= -0.5 - 1e-9 && w[0] < 0.5 - 1e-9 ? 'in' : 'out';
  return standing(w);
}
/** The moves still needed. @param {State} s @returns {Move[]} */
export function finish(s) {
  if (s.group === 'both') return reduction(where(s)).moves;
  const n = Math.floor(where(s)[0] + 0.5 + 1e-9);
  return Array.from({ length: Math.abs(n) }, () => (n > 0 ? 't' : 'T'));
}

/** The point of the shaded region that both moves bring z to, for the figure of the next section. @param {State} s */
export const settled = (s) => reduction(where(s)).end;

/** The word as it is written: the last move on the left. @param {Move[]} moves */
export function wordTeX(moves) {
  let out = '';
  const ms = [...moves].reverse();
  for (let i = 0; i < ms.length;) {
    let k = i;
    while (k < ms.length && ms[k] === ms[i]) k++;
    const n = (k - i) * (ms[i] === 't' ? -1 : 1), base = ms[i] === 'S' ? 'S' : 'T';
    out += n === 1 ? `${base}` : `${base}^{${n}}`;
    i = k;
  }
  return out;
}
/** A value with four figures, in TeX. @param {[number, number]} v */
const short = (v) => {
  const r = Math.hypot(...v), cut = (/** @type {number} */ x) => (Math.abs(x) < r * 1e-6 || Math.abs(x) < 1e-6 ? 0 : +x.toPrecision(4));
  const a = cut(v[0]), b = cut(v[1]), big = (/** @type {number} */ x) => (Math.abs(x) >= 0.01 || x === 0 ? num(x, 3) : num(x, 5));
  if (b === 0) return big(a);
  return `${a === 0 ? (b < 0 ? '-' : '') : `${big(a)} ${b < 0 ? '-' : '+'} `}${big(Math.abs(b))}i`;
};
/** What is true now, in TeX. The two values of j are summed separately, at z and at the point it went to. @param {State} s */
export function readoutTeX(s) {
  const w = where(s), at = arrival(s), m = canonical(matrixOf(s.moves));
  const place = { in: 'in the shaded region', out: 'not yet in the shaded region', 'right side': 'on the right side, which counts as the left one', 'right arc': 'on the right half of the arc, which counts as the left one' }[at];
  const first = s.moves.length
    ? `$${wordTeX(s.moves)}z=\\begin{pmatrix}${m[0]}&${m[1]}\\\\${m[2]}&${m[3]}\\end{pmatrix}z=${tex(w)}$, ${place}.`
    : `$z=${tex(s.z)}$, ${place}.`;
  const a = j(s.z), b = j(w);
  const values = s.moves.length ? `$q$: $${short(nome(s.z))}$, now $${short(nome(w))}$. $j$: $${a ? short(a) : '\\text{(too low to sum)}'}$, now $${b ? short(b) : '\\text{(too low to sum)}'}$.` : `$q=${short(nome(s.z))}$, $j=${a ? short(a) : '\\text{(too low to sum)}'}$.`;
  return `${first}\n${values}`;
}

/** Back to front; z is the reader's to move, w is where the moves have carried it. */
export const MARKS = [{ id: 'i' }, { id: 'q0', hollow: true }, { id: 'q1' }, { id: 'j0', hollow: true }, { id: 'j1' }, { id: 'w' }, { id: 'z', name: 'z', hollow: true }];
/** @param {string} s @param {number} px @returns {[number, number]} */
const estimateSize = (s, px) => [Math.ceil(s.length * px * 0.62), Math.ceil(px * 1.35)];
const LIGHT = 'stroke:color-mix(in srgb, var(--mute) 45%, var(--panel));stroke-width:1';

// The edges of the standard domain: the two sides, up to a height beyond the
// view, and the arc between their feet.
const FOOT = Math.PI / 3;
/** @type {Pt[][]} */
const SIDES = [
  ...[-0.5, 0.5].map((x) => Array.from({ length: 25 }, (_, k) => /** @type {Pt} */ ([x, Math.sin(FOOT) * (60 / Math.sin(FOOT)) ** ((k / 24) ** 1.5)]))),
  Array.from({ length: 17 }, (_, k) => { const a = 2 * FOOT - (FOOT * k) / 16; return /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]); }),
];
/** The outlines of the tiles for words up to `letters` letters, in the plane. @param {number} letters @returns {Pt[][]} */
export const tiles = (letters) => wordsUpTo(letters).flatMap((m) => SIDES.map((side) => side.map((p) => act(m, p))));

/**
 * The half-plane beside the q-disk and the j-disk in a w×h px frame, or above them when the frame is taller than wide.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, L = 30, TOP = 30, LOW = 28, wide = X[1] - X[0], high = Y[1] - Y[0];
  const u = stacked ? (w - L - 14) / wide : Math.min((h - TOP - LOW) / high, (0.58 * w - L) / wide);
  const half = plotFrame({ w, h, pad: { left: L, top: TOP, right: w - L - wide * u, bottom: h - TOP - high * u }, x: X, y: Y, tickPx: TICK_PX, measure, every: { x: 1, y: 1 } });
  // No number at y = 0: the baseline says it, and it would crowd the corner.
  const plane = { ...half, tickLabels: half.tickLabels.filter((t) => t.axis === 'x' || t.value !== 0) };
  const room = stacked ? { x: 0, y: 2 * TOP + LOW + high * u, w, h: h - 2 * TOP - LOW - high * u } : { x: L + wide * u + 14, y: TOP, w: w - L - wide * u - 14, h: high * u };
  const R = Math.min(room.w / 4 - 14, room.h / 2 - 8), cy = stacked ? room.y + R + 2 : room.y + room.h / 2;
  const disks = [0.25, 0.75].map((k) => /** @type {Pt} */ ([room.x + k * room.w, cy]));
  const M = (/** @type {Pt[]} */ ps) => `M${ps.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}`;
  const ring = (/** @type {Pt} */ [x, y], /** @type {number} */ rad) => { const r = +rad.toFixed(1); return `M${(x - r).toFixed(1)},${y.toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`; };
  const P = (/** @type {Pt} */ p) => plane.px(...p);
  const strip = s.group === 'shift', spot = where(s), at = arrival(s), done = at !== 'out';

  const path = [s.z];
  for (let k = 1; k <= s.moves.length; k++) path.push(act(matrixOf(s.moves.slice(0, k)), s.z));
  const domain = strip
    ? `${M([P([-0.5, 0]), P([-0.5, Y[1]]), P([0.5, Y[1]]), P([0.5, 0])])}Z`
    : `${M([P([0.5, Y[1]]), P([-0.5, Y[1]]), ...SIDES[2].map(P)])}Z`;
  const outlines = strip ? [-1.5, -0.5, 0.5, 1.5].map((x) => /** @type {Pt[]} */ ([[x, 0], [x, Y[1]]])) : tiles(s.letters);
  const visible = (/** @type {Pt[]} */ ps) => ps.some(([x, y]) => x > X[0] - 0.6 && x < X[1] + 0.6 && y > 0.004);
  const inside = (/** @type {Pt} */ [x, y]) => x >= X[0] - 1e-9 && x <= X[1] + 1e-9 && y <= Y[1] + 1e-9;

  const Q = (/** @type {Pt} */ z) => { const [a, b] = nome(z); return /** @type {Pt} */ ([disks[0][0] + R * a, disks[0][1] - R * b]); };
  const J = (/** @type {Pt} */ z) => { const v = j(z); if (!v) return null; const r = Math.hypot(...v) / 1728, k = r === 0 ? 0 : (R * r) / (1 + r) / (r * 1728); return /** @type {Pt} */ ([disks[1][0] + k * v[0], disks[1][1] - k * v[1]]); };
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'domain', d: domain, css: 'fill:var(--tint-yellow);stroke:none', chart: 0 },
    { id: 'tiles', d: outlines.filter(visible).map((ps) => M(ps.map(P))).join(''), css: LIGHT, chart: 0 },
    { id: 'edge', d: strip ? M([P([-0.5, 0]), P([-0.5, Y[1]])]) : M([P([-0.5, Y[1]]), ...SIDES[2].slice(0, 9).map(P)]), css: 'stroke:var(--orange);stroke-width:2.5', chart: 0 },
    { id: 'path', d: path.length > 1 ? M(path.map(P)) : '', css: 'stroke:var(--violet);stroke-width:1.5;stroke-dasharray:5 4', chart: 0 },
    { id: 'steps', d: path.slice(1, -1).filter(inside).map((p) => ring(P(p), 3)).join(''), css: 'fill:var(--violet);stroke:none', chart: 0 },
    { id: 'rims', d: disks.map((c) => ring(c, R)).join(''), css: 'stroke:var(--blue);stroke-width:1.5', chart: null },
    { id: 'cross', d: disks.map(([x, y]) => M([[x - R, y], [x + R, y]]) + M([[x, y - R], [x, y + R]])).join(''), css: LIGHT, chart: null },
    { id: 'hole', d: ring(disks[0], 3), css: 'fill:var(--panel);stroke:var(--mute);stroke-width:1.2', chart: null },
    { id: 'jump', d: s.moves.length ? M([Q(s.z), Q(spot)]) : '', css: 'stroke:var(--violet);stroke-width:1.5;stroke-dasharray:5 4', chart: null },
  ];
  const color = done ? 'green' : 'violet', moved = s.moves.length > 0;
  /** @type {{ id: string, text: string, p: Pt, color: string }[]} */
  const all = [{ id: 'i', text: 'j(i)', p: [disks[1][0] + R / 2, disks[1][1]], color: 'blue' }];
  all.push({ id: 'q0', text: moved ? '' : 'q', p: Q(s.z), color: 'yellow' });
  if (moved) all.push({ id: 'q1', text: 'q', p: Q(spot), color });
  const j0 = J(s.z), j1 = J(spot);
  if (j0) all.push({ id: 'j0', text: moved ? '' : 'j', p: j0, color: 'yellow' });
  if (moved && j1) all.push({ id: 'j1', text: 'j', p: j1, color });
  if (moved && inside(spot)) all.push({ id: 'w', text: 'w', p: P(spot), color });
  all.push({ id: 'z', text: 'z', p: P(s.z), color: 'yellow' });
  const dots = all.map(({ id, p, color: c }) => ({ id, p, color: c })), named = all.filter((q) => q.text).sort((a, b) => +(b.id === 'z') - +(a.id === 'z'));
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h },
    lines: path.length > 1 ? [path.map(P)] : [],
    boxes: [...plane.tickLabels.map((q) => q.box), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), boxAt(w / 2, plane.plot.y - 15, w, 22), boxAt(w / 2, cy - R - 14, w, 20), boxAt(...disks[0], 10, 10)],
    labels: named.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.p, RADIUS, lw, lh) }; }),
  });
  const labels = named.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] }));
  const captions = [
    { id: 'plane', text: moved && !inside(spot) ? 'the upper half-plane; w is outside this view' : 'the upper half-plane', left: plane.plot.x, cy: plane.plot.y - 15 },
    { id: 'q', text: 'q', italic: true, left: disks[0][0] - R, cy: cy - R - 14 },
    { id: 'j', text: 'j (squeezed; rim is ∞)', left: disks[1][0] - R, cy: cy - R - 14 },
  ];
  return { w, h, charts: [plane], strokes, dots, labels, captions, plane };
}

/** The point of the half-plane under a pixel, on the grid. @param {ReturnType<typeof scene>} sc @param {Pt} px */
export function pointAt({ plane: f }, [x, y]) { return snap([X[0] + (x - f.plot.x) / f.kx, Y[1] - (y - f.plot.y) / f.ky]); }
