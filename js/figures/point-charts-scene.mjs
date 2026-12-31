// ABOUTME: The charts of the page on discrete geometry as data: four modes (lines, convex, unit, plane), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (point-charts.mjs) uses the same call. Unit tests:
// scripts/test-point-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'lines' | 'convex' | 'unit' | 'plane'} Mode */
/**
 * @typedef {object} State
 * @property {V[]} p  lines: six points with integer coordinates
 * @property {V[]} c  convex: five points with integer coordinates
 * @property {V[]} n  unit: seven points (i, j) of the lattice of regular triangles
 * @property {V} a  plane: the first end of the segment
 * @property {number} g  plane: its direction in degrees
 * @property {number} d  plane: the diameter of a cell
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** Twice the signed area of a triangle. @param {V} a @param {V} b @param {V} c */
export const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** All choices of k of the numbers 0, …, n − 1. @param {number} n @param {number} k @returns {number[][]} */
const choose = (n, k, from = 0) => (k === 0 ? [[]] : Array.from({ length: Math.max(0, n - from) }, (_, i) => from + i).flatMap((i) => choose(n, k - 1, i + 1).map((r) => [i, ...r])));
/** The lines through at least two of the points, each as the list of its points. @param {V[]} p @returns {number[][]} */
export function linesOf(p) {
  const out = /** @type {number[][]} */ ([]);
  for (const [i, j] of choose(p.length, 2)) { const on = p.flatMap((q, k) => (turn(p[i], p[j], q) === 0 ? [k] : [])); if (on[0] === i && on[1] === j) out.push(on); }
  return out;
}
export const ordinary = (/** @type {State} */ s) => linesOf(s.p).filter((l) => l.length === 2).length;
export const inLine = (/** @type {V[]} */ p) => choose(p.length, 3).some(([i, j, k]) => turn(p[i], p[j], p[k]) === 0);
/** The corners of the convex hull in order, for points without three on a line. @param {V[]} p @returns {number[]} */
export function hull(p) {
  const start = p.reduce((b, q, i) => (q[0] < p[b][0] || (q[0] === p[b][0] && q[1] < p[b][1]) ? i : b), 0), out = [start];
  for (;;) { const at = out[out.length - 1]; let next = at === 0 ? 1 : 0; p.forEach((q, i) => { if (i !== at && turn(p[at], p[next], q) < 0) next = i; }); if (next === start || out.length > p.length) return out; out.push(next); }
}
/** The fours of points that are the corners of a convex quadrilateral. @param {V[]} p @returns {number[][]} */
export const quads = (p) => choose(p.length, 4).filter((f) => hull(f.map((i) => p[i])).length === 4);

export const place = (/** @type {V} */ [i, j]) => /** @type {V} */ ([i + j / 2, (j * Math.sqrt(3)) / 2]);
/** The places of the third figure. @type {V[]} */
export const PLACES = []; for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) if (Math.abs(i + j / 2) <= 3) PLACES.push([i, j]);
/** The squares of the distances of all pairs, whole numbers in this lattice. @param {V[]} n */
export const squares = (n) => choose(n.length, 2).map(([a, b]) => { const i = n[a][0] - n[b][0], j = n[a][1] - n[b][1]; return i * i + i * j + j * j; });
export const units = (/** @type {State} */ s) => squares(s.n).filter((v) => v === 1).length;

export const COLOURS = ['yellow', 'blue', 'green', 'pink', 'violet', 'orange', 'grey'], TOKENS = ['yellow', 'blue', 'green', 'pink', 'violet', 'orange', 'mute'];
/** The middle of cell (i, j) for the diameter d. @param {number} d @param {number} i @param {number} j @returns {V} */
export const middle = (d, i, j) => [(Math.sqrt(3) / 2) * d * (i + j / 2), 0.75 * d * j];
export const colour = (/** @type {number} */ i, /** @type {number} */ j) => (((i + 3 * j) % 7) + 7) % 7;
/** The cell of a point: the one with the nearest middle. @param {number} d @param {V} z @returns {V} */
export function cellAt(d, [x, y]) {
  const j0 = Math.round(y / (0.75 * d)); let best = /** @type {V} */ ([0, 0]), least = Infinity;
  for (let j = j0 - 1; j <= j0 + 1; j++) { const i0 = Math.round(x / ((Math.sqrt(3) / 2) * d) - j / 2); for (let i = i0 - 1; i <= i0 + 1; i++) { const m = middle(d, i, j), r = Math.hypot(m[0] - x, m[1] - y); if (r < least - 1e-9) { least = r; best = [i, j]; } } }
  return best;
}
export const other = (/** @type {State} */ { a, g }) => /** @type {V} */ ([a[0] + Math.cos((g * Math.PI) / 180), a[1] + Math.sin((g * Math.PI) / 180)]);
/** The cells and colours of the two ends. @param {State} s */
export function ends(s) { const x = cellAt(s.d, s.a), y = cellAt(s.d, other(s)); return { x: colour(...x), y: colour(...y), one: x[0] === y[0] && x[1] === y[1] }; }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  lines: [{ x: [-5.4, 5.4], y: [-5.4, 5.4], square: true, title: '' }],
  convex: [{ x: [-5.4, 5.4], y: [-5.4, 5.4], square: true, title: '' }],
  unit: [{ x: [-3.4, 3.4], y: [-3.4, 3.4], square: true, title: '' }],
  plane: [{ x: [-2, 2], y: [-2, 2], square: true, title: '' }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [420, 400];
const some = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `point ${i + 1}`, chart: 0 }));
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { lines: some(6), convex: some(5), unit: some(7), plane: [{ id: 'A', name: 'the end A', chart: 0 }, { id: 'B', name: 'the end B', chart: 0 }] };
/** @typedef {{ key: 'd', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = { lines: [], convex: [], unit: [], plane: [{ key: 'd', label: 'diameter', min: 0.6, max: 1.3, step: 0.05, digits: 2 }] };
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({
  p: [[-4, 2], [-1, 4], [3, 3], [4, -1], [1, -4], [-3, -2]], c: [[-4, -2], [3, -4], [4, 3], [-2, 4], [0, 1]],
  n: [[-3, 1], [-2, 1], [-1, 0], [1, -1], [2, -1], [1, 2], [-1, 3]], a: [-0.4, -0.3], g: 40, d: 0.9,
});
/** The state after a slider moved. @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v)) + 0;
const KEYS = /** @type {const} */ ({ lines: 'p', convex: 'c', unit: 'n' });
/** Point `at` goes to the place z if no other point is there. @param {Mode} mode @param {State} s @param {number} at @param {V} z @returns {State} */
function put(mode, s, at, z) { if (mode === 'plane') return s; const key = KEYS[mode], all = s[key]; return all.some((q, i) => i !== at && q[0] === z[0] && q[1] === z[1]) ? s : { ...s, [key]: all.map((q, i) => (i === at ? z : q)) }; }
const which = (/** @type {string} */ id) => (/^p[1-7]$/.test(id) ? +id[1] - 1 : -1);
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'plane') {
    if (id === 'A') return { ...s, a: /** @type {V} */ (z.map((v) => +clamp(Math.round(v * 20) / 20, -0.9, 0.9).toFixed(2) + 0)) };
    const g = Math.round((Math.atan2(z[1] - s.a[1], z[0] - s.a[0]) * 36) / Math.PI) * 5; return id === 'B' ? { ...s, g: ((g % 360) + 360) % 360 } : s;
  }
  const at = which(id); if (at < 0) return s;
  if (mode !== 'unit') return put(mode, s, at, [clamp(Math.round(z[0]), -5, 5), clamp(Math.round(z[1]), -4, 4)]);
  return put(mode, s, at, PLACES.reduce((p, q) => { const u = place(p), v = place(q); return Math.hypot(v[0] - z[0], v[1] - z[1]) < Math.hypot(u[0] - z[0], u[1] - z[1]) ? q : p; }));
}
/** The state after `by` steps right and `up` steps up with the arrow keys. A place that is taken is jumped over. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'plane') return id === 'A' ? moved(mode, s, id, [s.a[0] + by / 20, s.a[1] + up / 20]) : id === 'B' ? { ...s, g: (s.g + 5 * (up || -by) + 360) % 360 } : s;
  const at = which(id); if (at < 0) return s;
  let [x, y] = s[KEYS[mode]][at];
  for (let k = 0; k < 8; k++) {
    if (mode === 'unit') { [x, y] = [x + by - (up > 0 ? (y % 2 ? 1 : 0) : up < 0 ? (y % 2 ? 0 : -1) : 0), y + up]; if (!PLACES.some((q) => q[0] === x && q[1] === y)) return s; }
    else { x += by; y += up; if (Math.abs(x) > 5 || Math.abs(y) > 4) return s; }
    const t = put(mode, s, at, [x, y]); if (t !== s) return t;
  }
  return s;
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const say = (/** @type {number} */ n, /** @type {string} */ one, /** @type {string} */ more) => `$${n}$ ${n === 1 ? one : more}`;
/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'plane' ? `A is ${COLOURS[ends(s).x]}, B is ${COLOURS[ends(s).y]}, direction ${s.g} degrees` : `points ${s[KEYS[mode]].map((q) => `(${q[0]}, ${q[1]})`).join(', ')}`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'lines') { const l = linesOf(s.p), o = ordinary(s); return `The points lie on ${say(l.length, 'line', 'lines')}. ${say(o, 'line contains', 'lines contain')} exactly two of them.`; }
  if (mode === 'convex') return inLine(s.c) ? 'Three of the points lie on one line.' : `${say(quads(s.c).length, 'convex quadrilateral', 'convex quadrilaterals')}. The outer polygon has $${hull(s.c).length}$ corners.`;
  if (mode === 'unit') return `${say(units(s), 'pair has', 'pairs have')} the distance $1$. ${say(new Set(squares(s.n)).size, 'distance occurs', 'different distances occur')}.`;
  const e = ends(s); return `Diameter $${s.d.toFixed(2)}$. $A$ is ${COLOURS[e.x]}, $B$ is ${COLOURS[e.y]}${e.one ? ', in the same cell' : ''}.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const flat = (/** @type {State} */ s) => linesOf(s.p).length === 1, FLAT = 'all points lie on one line.';
const tell = (/** @type {State} */ s) => `${ordinary(s)} ${ordinary(s) === 1 ? 'line contains' : 'lines contain'} exactly two points.`;
/** @param {number} k @returns {Goal['check']} */
const convex = (k) => (s) => (inLine(s.c) ? 'three points lie on one line.' : quads(s.c).length === k || `there ${quads(s.c).length === 1 ? 'is one convex quadrilateral' : `are ${quads(s.c).length} convex quadrilaterals`}.`);
/** @param {number} k @returns {Goal['check']} */
const pairs = (k) => (s) => units(s) >= k || `there ${units(s) === 1 ? 'is one pair' : `are ${units(s)} pairs`}.`;
const same = (/** @type {State} */ s) => { const e = ends(s); return e.x === e.y; }, TWO = 'the ends have two colours.';
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  lines: [
    {
      goal: 'Not all points on one line, and at most $5$ lines with exactly two points.',
      check: (s) => (flat(s) ? FLAT : ordinary(s) <= 5 || tell(s)),
      why: 'For example, put five points on a line and the sixth one beside it. Six points in general position give $15$ such lines.',
      hint: 'Put many points on one line, but not all.',
    },
    {
      goal: 'Not all points on one line, and exactly $3$ lines with exactly two points.',
      check: (s) => (flat(s) ? FLAT : ordinary(s) === 3 || tell(s)),
      why: 'Take four lines, no two parallel and no three through one point. Their $6$ crossing points form $4$ triples and $3$ single pairs. For six points no smaller number is possible.',
      hint: 'Draw four lines and put the points where they cross. Try $y=0$, $x=0$, $y=x+1$ and $y=3-x$, with $0$ in the middle of the figure.',
    },
    {
      goal: 'Not all points on one line, and no line with exactly two points.',
      impossible: true,
      check: (s) => (flat(s) ? FLAT : tell(s)),
      why: 'This is the theorem of Sylvester and Gallai. The proof follows below the figure.',
    },
  ],
  convex: [
    {
      goal: 'Leave exactly one convex quadrilateral, with no three points on a line.',
      check: convex(1),
      why: 'The outer polygon is a triangle with two points inside. The line through these two points leaves two corners of the triangle on one side. These four points are the quadrilateral.',
      hint: 'Put two points into a triangle.',
    },
    {
      goal: 'Get five convex quadrilaterals, with no three points on a line.',
      check: convex(5),
      why: 'The five points are the corners of a convex pentagon, and you can leave out any one of them.',
      hint: 'Which polygon should the points form?',
    },
    {
      goal: 'Leave no convex quadrilateral, with no three points on a line.',
      impossible: true,
      check: (s) => String(convex(0)(s)),
      why: 'The outer polygon has five, four or three corners. This gives $5$, $3$ or $1$ quadrilaterals. Esther Klein found this in the early 1930s.',
    },
  ],
  unit: [
    {
      goal: 'Get at least $9$ pairs with the distance $1$.',
      check: pairs(9),
      why: 'Each new point next to the others adds two or three pairs. A row of triangles is enough: every point after the second one adds two.',
      hint: 'Move the points together.',
    },
    {
      goal: 'Get $12$ pairs with the distance $1$.',
      check: pairs(12),
      why: 'A regular hexagon with its centre has $6$ sides and $6$ spokes. No other set of seven points in the plane has more.',
      hint: 'Think of a hexagon.',
    },
    {
      goal: 'Get $13$ pairs with the distance $1$.',
      impossible: true,
      check: pairs(13),
      why: 'The largest number for seven points is $12$, for all positions in the plane and not only for this lattice. The largest numbers for $2,3,\\dots,7$ points are $1,3,5,7,9,12$.',
    },
  ],
  plane: [
    {
      goal: 'Give both ends the same colour, in one cell.',
      check: (s) => (!same(s) ? TWO : ends(s).one || 'the ends lie in two cells.'),
      why: 'The cell must have a diameter larger than $1$. So large cells are bad.',
      hint: 'Make the cells large.',
    },
    {
      goal: 'Give both ends the same colour, in two different cells.',
      check: (s) => (!same(s) ? TWO : !ends(s).one || 'the ends lie in one cell.'),
      why: 'Two cells of one colour come as near as about $1.32$ times the diameter. So small cells are bad, too.',
      hint: 'Make the cells small.',
    },
    {
      goal: 'Give both ends the same colour, with a diameter from $0.8$ to $0.95$.',
      impossible: true,
      check: (s) => (s.d < 0.79 || s.d > 0.96 ? 'the diameter is not between $0.8$ and $0.95$.' : TWO),
      why: 'In one cell all distances are at most $0.95$. Between two cells of one colour they are at least $0.8\\cdot1.32\\gt1$. So seven colours are enough for the plane.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TITLES = { lines: 'six points and their lines', convex: 'five points', unit: 'seven points', plane: 'a segment of the length 1' };
/** The part of a polygon in the square with half side r. @param {V[]} zs @param {number} r @returns {V[]} */
function cut(zs, r) {
  for (const [k, sign] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const inside = (/** @type {V} */ z) => sign * z[k] <= r, out = /** @type {V[]} */ ([]);
    zs.forEach((z, i) => { const w = zs[(i + 1) % zs.length]; if (inside(z)) out.push(z); if (inside(z) !== inside(w)) { const t = (sign * r - z[k]) / (w[k] - z[k]); out.push([z[0] + t * (w[0] - z[0]), z[1] + t * (w[1] - z[1])]); } });
    zs = out;
  }
  return zs;
}
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode].map((c) => ({ ...c, title: TITLES[mode] })), w, h, measure), { curve, mark, strokes, px } = fig;
  const DASH = ';stroke-dasharray:5 4';
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const spots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  /** Many separate lines as one stroke. @param {string} id @param {[V, V][]} pairs @param {string} css */
  const lines = (id, pairs, css) => strokes.push({ id, chart: 0, css, d: pairs.map(([a, b]) => { const p = px(0, a), q = px(0, b); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  /** Closed polygons as one stroke. @param {string} id @param {V[][]} all @param {string} css */
  const loops = (id, all, css) => strokes.push({ id, chart: 0, css, d: all.filter((zs) => zs.length > 2).map((zs) => `${zs.map((z, i) => { const p = px(0, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')}Z`).join('') });
  if (mode === 'lines' || mode === 'convex') {
    const net = /** @type {V[]} */ ([]); for (let x = -5; x <= 5; x++) for (let y = -4; y <= 4; y++) net.push([x, y]);
    spots('net', net, 'line', 3);
  }
  if (mode === 'lines') {
    /** The part of the line through two points in the frame. @param {V} p @param {V} q @returns {[V, V]} */
    const whole = (p, q) => { const e = [q[0] - p[0], q[1] - p[1]]; let lo = -Infinity, hi = Infinity; for (const i of [0, 1]) if (e[i]) { const u = (-5.3 - p[i]) / e[i], v = (5.3 - p[i]) / e[i]; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); } return [[p[0] + lo * e[0], p[1] + lo * e[1]], [p[0] + hi * e[0], p[1] + hi * e[1]]]; };
    const L = linesOf(s.p), draw = (/** @type {boolean} */ two) => L.filter((l) => (l.length === 2) === two).map(([i, j]) => whole(s.p[i], s.p[j]));
    lines('two', draw(true), `stroke:var(--green);stroke-width:1.5${DASH}`); lines('more', draw(false), 'stroke:var(--blue);stroke-width:2.5');
    s.p.forEach((q, i) => mark(`p${i + 1}`, '', 'yellow', 0, [q]));
  } else if (mode === 'convex') {
    const flat = inLine(s.c), H = flat ? [] : hull(s.c), Q = flat ? [] : quads(s.c)[0] ?? [], four = Q.map((i) => s.c[i]);
    loops('hull', [H.map((i) => s.c[i])], `stroke:var(--blue);stroke-width:1.5${DASH}`);
    loops('quad', four.length ? [hull(four).map((i) => four[i])] : [], 'stroke:var(--green);stroke-width:2.5;fill:color-mix(in srgb, var(--green) 14%, transparent)');
    s.c.forEach((q, i) => mark(`p${i + 1}`, '', 'yellow', 0, [q]));
  } else if (mode === 'unit') {
    const at = s.n.map(place); spots('net', PLACES.map(place), 'line', 5);
    lines('ones', choose(7, 2).filter(([i, j]) => squares([s.n[i], s.n[j]])[0] === 1).map(([i, j]) => /** @type {[V, V]} */ ([at[i], at[j]])), 'stroke:var(--green);stroke-width:3');
    at.forEach((q, i) => mark(`p${i + 1}`, '', 'yellow', 0, [q]));
  } else {
    const all = /** @type {V[][][]} */ (COLOURS.map(() => []));
    for (let j = -6; j <= 6; j++) for (let i = -9; i <= 9; i++) { const m = middle(s.d, i, j); if (Math.abs(m[0]) < 2 + s.d && Math.abs(m[1]) < 2 + s.d) all[colour(i, j)].push(cut([0, 1, 2, 3, 4, 5].map((k) => [m[0] + (s.d / 2) * Math.sin((k * Math.PI) / 3), m[1] + (s.d / 2) * Math.cos((k * Math.PI) / 3)]), 2)); }
    all.forEach((zs, k) => loops(`cells${k}`, zs, `stroke:var(--panel);stroke-width:2;fill:color-mix(in srgb, var(--${TOKENS[k]}) 38%, var(--panel))`));
    curve('segment', 0, [s.a, other(s)], 'stroke:var(--ink);stroke-width:3'); mark('A', 'A', 'ink', 0, [s.a]); mark('B', 'B', 'ink', 0, [other(s)]);
  }
  const out = fig.finish();
  for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // pictures, not plots: no axes
  return out;
}
