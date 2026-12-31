// ABOUTME: The charts of the page on the geometry of numbers as data: four modes (body, basis, pack, flow), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (lattice-charts.mjs) uses the same call. Unit tests:
// scripts/test-lattice-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'body' | 'basis' | 'pack' | 'flow'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  body: half of the first axis of the ellipse
 * @property {number} b  body: half of the second axis
 * @property {number} d  body: the angle of the first axis, in degrees
 * @property {V} u  basis: the first vector
 * @property {V} v  basis: the second vector
 * @property {V} z  pack: the second basis vector; the first one is (1, 0)
 * @property {number} k  flow: the number in ALPHAS
 * @property {number} t  flow: the time
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The value of the quadratic form that is at most 1 in the ellipse. @param {State} s @param {V} p */
export function form({ a, b, d }, [x, y]) { const c = Math.cos((d * Math.PI) / 180), n = Math.sin((d * Math.PI) / 180); return ((x * c + y * n) / a) ** 2 + ((y * c - x * n) / b) ** 2; }
export const area = (/** @type {State} */ s) => Math.PI * s.a * s.b;
/** The points of Z² in the ellipse, without 0. @param {State} s @returns {V[]} */
export const inside = (s) => { const out = /** @type {V[]} */ ([]); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if ((x || y) && form(s, [x, y]) <= 1 + 1e-9) out.push([x, y]); return out; };

/** The lattice of the second figure is spanned by (3, 0) and (1, 2); a cell has the area 6. */
export const CELL = 6;
export const isPoint = (/** @type {V} */ [x, y]) => y % 2 === 0 && (x - y / 2) % 3 === 0;
/** The points of this lattice in the frame, without 0. @type {V[]} */
export const POINTS = []; for (let y = -4; y <= 4; y += 2) for (let x = -5; x <= 5; x++) if (isPoint([x, y]) && (x || y)) POINTS.push([x, y]);
export const cells = (/** @type {State} */ { u, v }) => Math.abs(u[0] * v[1] - u[1] * v[0]) / CELL;
const len = (/** @type {V} */ v) => Math.hypot(...v);

/** The shortest length in the lattice of (1, 0) and z, and how many vectors have it. @param {State} s */
export function shortest({ z }) {
  const all = []; for (let m = -5; m <= 5; m++) for (let n = -4; n <= 4; n++) if (m || n) all.push(Math.hypot(m + n * z[0], n * z[1]));
  const l = Math.min(...all); return { l, touch: all.filter((v) => v < l + 1e-6).length };
}
export const density = (/** @type {State} */ s) => (Math.PI * shortest(s).l ** 2) / 4 / s.z[1];
export const HEX = /** @type {V} */ ([0.5, Math.sqrt(3) / 2]);

/** The numbers of the last figure. */
export const ALPHAS = [{ tex: '\\tfrac13', value: 1 / 3 }, { tex: '\\tfrac{1+\\sqrt5}2', value: (1 + Math.sqrt(5)) / 2 }, { tex: '\\sqrt3', value: Math.sqrt(3) }, { tex: '\\pi', value: Math.PI }];
/** The points (q/eᵗ, eᵗ(qα − p)) in the square with half side r, without 0. @param {State} s @param {number} r @returns {{ q: number, p: number, at: V }[]} */
export function moving({ k, t }, r) {
  const alpha = ALPHAS[k - 1].value, e = Math.exp(t), out = /** @type {{ q: number, p: number, at: V }[]} */ ([]);
  for (let q = -Math.floor(r * e); q <= r * e; q++) for (let p = Math.ceil(q * alpha - r / e); p <= q * alpha + r / e; p++) if (q || p) out.push({ q, p, at: [q / e, e * (q * alpha - p)] });
  return out;
}
/** The shortest of them, with q ≥ 0. @param {State} s */
export function nearest(s) { const all = moving(s, 1.2).filter(({ q, p }) => q > 0 || (q === 0 && p > 0)); return all.reduce((x, y) => (len(y.at) < len(x.at) - 1e-9 ? y : x)); }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  body: [{ x: [-3.5, 3.5], y: [-3.5, 3.5], square: true, title: '', every: { x: 1, y: 1 } }],
  basis: [{ x: [-5.6, 5.6], y: [-5.6, 5.6], square: true, title: '' }],
  pack: [{ x: [-2.7, 2.7], y: [-2.7, 2.7], square: true, title: '' }],
  flow: [{ x: [-2.5, 2.5], y: [-2.5, 2.5], square: true, title: '', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [420, 400];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  body: [], flow: [],
  basis: [{ id: 'u', name: 'the vector u', chart: 0 }, { id: 'v', name: 'the vector v', chart: 0 }],
  pack: [{ id: 'z', name: 'the vector z', chart: 0 }],
};
/** @typedef {{ key: 'a' | 'b' | 'd' | 'k' | 't', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  body: [{ key: 'a', label: '$a$', min: 0.1, max: 3, step: 0.1, digits: 1 }, { key: 'b', label: '$b$', min: 0.1, max: 3, step: 0.1, digits: 1 }, { key: 'd', label: 'angle', min: 0, max: 175, step: 5, digits: 0 }],
  basis: [], pack: [],
  flow: [{ key: 'k', label: 'number', min: 1, max: 4, step: 1, digits: 0 }, { key: 't', label: '$t$', min: 0, max: 4, step: 0.05, digits: 2 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 2, b: 0.5, d: 20, u: [4, 2], v: [1, -4], z: [0.3, 1.2], k: 2, t: 0 });
/** The state after a slider moved. @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v)) + 0;
/** z on a grid of 0.05, where the two points next to the corners of a regular triangle are replaced by them. @param {V} z @returns {V} */
const onGrid = ([x, y]) => { const a = +clamp(Math.round(x * 20) / 20, -1, 1).toFixed(2) + 0, b = +clamp(Math.round(y * 20) / 20, 0.3, 1.6).toFixed(2); return Math.abs(a) === 0.5 && b === 0.85 ? [a, HEX[1]] : [a, b]; };
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'pack' && id === 'z') return { ...s, z: onGrid(z) };
  if (mode !== 'basis' || (id !== 'u' && id !== 'v')) return s;
  return { ...s, [id]: POINTS.reduce((p, q) => (len([q[0] - z[0], q[1] - z[1]]) < len([p[0] - z[0], p[1] - z[1]]) ? q : p)) };
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'pack' && id === 'z') return moved(mode, s, id, [s.z[0] + by / 20, s.z[1] + up / 20]);
  if (mode !== 'basis' || (id !== 'u' && id !== 'v')) return s;
  const [x, y] = s[id], next = POINTS.filter(([p, q]) => (by ? q === y && Math.sign(p - x) === Math.sign(by) : q === y + 2 * Math.sign(up))).sort((p, q) => Math.abs(p[0] - x) - Math.abs(q[0] - x))[0];
  return next ? { ...s, [id]: next } : s;
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const pair = (/** @type {V} */ v) => `(${v[0]},${v[1]})`;
/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'basis' ? `u is ${pair(s.u)}, v is ${pair(s.v)}, area ${CELL * cells(s)}` : mode === 'pack' ? `z is ${num(s.z[0])}, ${num(s.z[1])}, density ${num(density(s), 3)}` : '');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'body') { const n = inside(s).length; return `Area $\\pi ab=${num(area(s))}$. ${n ? `Besides $0$ the ellipse contains $${n}$ lattice points.` : 'The ellipse contains no lattice point besides $0$.'}`; }
  if (mode === 'basis') { const n = cells(s); return `$|u|=${num(len(s.u))}$, $|v|=${num(len(s.v))}$. ${n ? `The parallelogram has the area $${CELL * n}$, ${n === 1 ? 'one cell' : `$${n}$ cells`}. ${n === 1 ? 'This is a basis.' : 'This is not a basis.'}` : 'The vectors lie on one line.'}`; }
  if (mode === 'pack') { const { l, touch } = shortest(s); return `$z=(${num(s.z[0])},\\,${num(s.z[1])})$. Shortest vector: $${num(l)}$. Density: $${num(density(s), 3)}$. Each disc touches $${touch}$ others.`; }
  const { q, p, at } = nearest(s); return `$\\alpha=${ALPHAS[s.k - 1].tex}$. The shortest vector belongs to $q=${q}$, $p=${p}$. Its length is $${num(len(at))}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const count = (/** @type {State} */ s) => { const n = inside(s).length; return `it contains $${n}$ points besides $0$.`; };
const long = (/** @type {State} */ s) => len(nearest(s).at);
const notBasis = (/** @type {State} */ s) => (cells(s) ? 'this is not a basis.' : 'the vectors lie on one line.');
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  body: [
    {
      goal: 'Find an ellipse with an area larger than $3$ that contains no lattice point besides $0$.',
      check: (s) => (inside(s).length ? count(s) : area(s) > 3 || `the area is $${num(area(s))}$.`),
      why: 'A disc cannot do it, because it must stay smaller than $\\pi$. An ellipse between the points can. The best one has the area $\\tfrac{2\\pi}{\\sqrt3}\\approx3.63$.',
      hint: 'Turn the ellipse by $45$ degrees. It must pass between $(1,0)$, $(0,1)$ and $(1,1)$.',
    },
    {
      goal: 'Find an ellipse with an area smaller than $1$ that contains a lattice point besides $0$.',
      check: (s) => (area(s) >= 1 ? `the area is $${num(area(s))}$.` : inside(s).length > 0 || 'it contains no other point.'),
      why: 'The theorem says that a large area is enough. It does not say that it is necessary.',
      hint: 'Make the ellipse long and thin.',
    },
    {
      goal: 'Find an ellipse with an area larger than $4$ that contains no lattice point besides $0$.',
      impossible: true,
      check: (s) => (inside(s).length ? count(s) : `the area is $${num(area(s))}$.`),
      why: 'This is Minkowski’s theorem. The cells have the area $1$, and $2^2\\cdot1=4$.',
    },
  ],
  basis: [
    {
      goal: 'Find a basis with both vectors shorter than $3$.',
      check: (s) => (cells(s) !== 1 ? notBasis(s) : (len(s.u) < 3 && len(s.v) < 3) || 'one of the vectors is too long.'),
      why: 'The two vectors are $\\pm(1,2)$ and $\\pm(-2,2)$. No basis has shorter vectors.',
      hint: 'Look for the points next to $0$.',
    },
    {
      goal: 'Find a basis with both vectors longer than $4$.',
      check: (s) => (cells(s) !== 1 ? notBasis(s) : (len(s.u) > 4 && len(s.v) > 4) || 'one of the vectors is too short.'),
      why: 'The cell gets long and thin, but its area stays the same. A lattice has infinitely many bases, and most of them look like this.',
      hint: 'The two vectors must point in almost the same direction, or in almost opposite ones.',
    },
    {
      goal: 'Find two vectors, not on one line, whose parallelogram is smaller than a cell.',
      impossible: true,
      check: (s) => (cells(s) ? `the area is $${CELL * cells(s)}$.` : 'the vectors lie on one line.'),
      why: 'Both vectors are integer combinations of a basis. So the area is that of a cell times the absolute value of an integer determinant.',
    },
  ],
  pack: [
    {
      goal: 'Reach a density larger than $0.9$.',
      check: (s) => density(s) > 0.9 || `the density is $${num(density(s), 3)}$.`,
      why: 'The centres form regular triangles, and each disc touches six others. The density is $\\tfrac{\\pi}{2\\sqrt3}\\approx0.907$.',
      hint: 'Make $0$, $(1,0)$ and $z$ the corners of a regular triangle.',
    },
    {
      goal: 'Let each disc touch exactly four others.',
      check: (s) => { const n = shortest(s).touch; return n === 4 || `it touches $${n}$ others.`; },
      why: 'The smallest length occurs in two directions. This happens for example for the square lattice, $z=(0,1)$, or if $z$ lies above the middle of the segment from $0$ to $(1,0)$, but lower than in a regular triangle.',
      hint: 'Try a square, or put $z$ above the middle of the lower side.',
    },
    {
      goal: 'Reach a density larger than $0.91$.',
      impossible: true,
      check: (s) => `the density is $${num(density(s), 3)}$.`,
      why: 'Let $u$ be a shortest vector, and $v$ a shortest one that is not on the same line. Their angle lies between $60$ and $120$ degrees. So a cell has at least the area $\\tfrac{\\sqrt3}2|u|^2$.',
    },
  ],
  flow: [
    {
      goal: 'Make the shortest vector shorter than $0.4$.',
      check: (s) => long(s) < 0.4 || `its length is $${num(long(s))}$.`,
      why: 'For $\\tfrac13$ the point with $q=3$, $p=1$ lies on the axis and goes to $0$. For $\\pi$ the good fraction $\\tfrac{22}7$ does it, but only for a while.',
      hint: 'Take a number that is a fraction, or almost one.',
    },
    {
      goal: 'Make the shortest vector longer than $1.05$.',
      check: (s) => long(s) > 1.05 || `its length is $${num(long(s))}$.`,
      why: 'Here the lattice is nearly the one with regular triangles, the best of the last figure. For $\\sqrt3$ it comes back to this shape again and again.',
      hint: 'Try $\\sqrt3$ and move $t$ slowly.',
    },
    {
      goal: 'Make the shortest vector longer than $1.08$.',
      impossible: true,
      check: (s) => `its length is $${num(long(s))}$.`,
      why: 'The cells always have the area $1$. So the shortest vector is at most $\\sqrt{2/\\sqrt3}\\approx1.075$ long.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TITLES = { body: 'an ellipse in the lattice of integers', basis: 'two vectors in a lattice', pack: 'equal discs around the lattice points', flow: 'the lattice at the time t' };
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
  const circle = (/** @type {V} */ c, /** @type {number} */ r, n = 96) => range(n).map((t) => /** @type {V} */ ([c[0] + r * Math.cos(2 * Math.PI * t), c[1] + r * Math.sin(2 * Math.PI * t)]));
  /** Many closed curves as one stroke. @param {string} id @param {V[][]} all @param {string} css */
  const loops = (id, all, css) => strokes.push({ id, chart: 0, css, d: all.map((zs) => zs.map((z, i) => { const p = px(0, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')).join('') });
  const cross = (/** @type {number} */ r) => { curve('ax', 0, [[-r, 0], [r, 0]], 'stroke:var(--line);stroke-width:1', false); curve('ay', 0, [[0, -r], [0, r]], 'stroke:var(--line);stroke-width:1', false); };
  if (mode === 'body') {
    const all = [-3, -2, -1, 0, 1, 2, 3].flatMap((x) => [-3, -2, -1, 0, 1, 2, 3].map((y) => /** @type {V} */ ([x, y]))), c = Math.cos((s.d * Math.PI) / 180), n = Math.sin((s.d * Math.PI) / 180);
    curve('ellipse', 0, range(96).map((t) => { const x = s.a * Math.cos(2 * Math.PI * t), y = s.b * Math.sin(2 * Math.PI * t); return /** @type {V} */ ([x * c - y * n, x * n + y * c]); }), `stroke:var(--${inside(s).length ? 'blue' : 'green'});stroke-width:2.5`, false);
    spots('out', all.filter((p) => form(s, p) > 1 + 1e-9), 'mute', 6); spots('in', inside(s), 'pink', 10); spots('zero', [[0, 0]], 'yellow', 10);
  } else if (mode === 'basis') {
    spots('points', POINTS, 'mute', 7); curve('half', 0, [s.u, s.v], `stroke:var(--blue);stroke-width:1.5${DASH}`);
    curve('lu', 0, [[0, 0], s.u], 'stroke:var(--yellow);stroke-width:3'); curve('lv', 0, [[0, 0], s.v], 'stroke:var(--green);stroke-width:3'); spots('zero', [[0, 0]], 'ink', 9);
    mark('u', 'u', 'yellow', 0, [s.u]); mark('v', 'v', 'green', 0, [s.v]);
  } else if (mode === 'pack') {
    const r = shortest(s).l / 2, all = /** @type {V[]} */ ([]);
    for (let n = -9; n <= 9; n++) for (let m = -12; m <= 12; m++) { const p = /** @type {V} */ ([m + n * s.z[0], n * s.z[1]]); if (Math.abs(p[0]) + r <= 2.7 && Math.abs(p[1]) + r <= 2.7) all.push(p); }
    loops('discs', all.map((p) => circle(p, r, 32)), 'stroke:var(--blue);stroke-width:1.6'); spots('points', all, 'mute', 4);
    curve('cell', 0, [[0, 0], [1, 0], [1 + s.z[0], s.z[1]], s.z, [0, 0]], `stroke:var(--yellow);stroke-width:1.5${DASH}`); spots('zero', [[0, 0], [1, 0]], 'yellow', 8); mark('z', '', 'yellow', 0, [s.z]);
  } else {
    const best = nearest(s), all = moving(s, 2.45); cross(2.5);
    curve('disc', 0, circle([0, 0], len(best.at)), `stroke:var(--green);stroke-width:1.5${DASH}`, false);
    spots('points', all.map((p) => p.at), 'blue', 7); spots('best', [best.at, [-best.at[0], -best.at[1]]], 'green', 11); spots('zero', [[0, 0]], 'yellow', 9);
  }
  const out = fig.finish();
  if (mode === 'basis' || mode === 'pack') for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // a picture, not a plot: no axes
  return out;
}
