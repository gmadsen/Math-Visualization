// ABOUTME: The plane figures of the linear algebra page as data: a 2×2 matrix acting on the plane, in seven modes (map,
// ABOUTME: kernel, det, basis, eigen, project, stretch), with each mode's mathematics and its picture in pixels.
// @ts-check
//
// Every mode is a state the reader changes by dragging handles, a readout of
// what is true now, and scene(), the picture. Goals and predictions are judged
// by the functions here, from the state. No DOM and no library: the build
// draws the static form from scene() and the live figure
// (linear-plane.mjs) uses the same call. Unit tests: scripts/test-linear-plane.mjs.

import { aroundPoint, boxAt, clipLine, clipSegment, placeLabels, plotFrame } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {[number, number]} V */
/** @typedef {[V, V]} Cols  the matrix as its two columns, the images of e₁ and e₂ */
/** @typedef {'map' | 'kernel' | 'det' | 'basis' | 'eigen' | 'project' | 'stretch'} Mode */
/** @typedef {{ cols: Cols, x: V, g: V, b1: V, b2: V, v: V, t: number, angle: number, revealed: boolean, step?: 1 | 2 | 3 }} State */
/** @typedef {{ id: string, name: string, chart: 0 | 1, move: 'plane' | 'circle' | 'line', color: string, step: number }} Handle */

const EPS = 1e-9;

// ---------------------------------------------------------------------------
// Linear algebra in the plane.
// ---------------------------------------------------------------------------

/** @param {Cols} m @param {V} x @returns {V} */
export const apply = ([a, b], [x, y]) => [x * a[0] + y * b[0], x * a[1] + y * b[1]];
/** @param {Cols} m */
export const det = ([a, b]) => a[0] * b[1] - a[1] * b[0];
/** @param {V} a @param {V} b */
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
/** @param {V} v */
export const norm = (v) => Math.hypot(v[0], v[1]);
/** @param {V} a @param {V} b */
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
/** @param {V} v @param {number} k @returns {V} */
const scale = (v, k) => [k * v[0], k * v[1]];
/** @param {V} a @param {V} b @returns {V} */
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
/** @param {V} v @returns {V} */
const unit = (v) => scale(v, 1 / norm(v));
/** @param {number} deg @returns {V} */
export const direction = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

/** @param {Cols} m @returns {0 | 1 | 2} */
export function rank(m) {
  if (Math.abs(det(m)) > EPS) return 2;
  return norm(m[0]) > EPS || norm(m[1]) > EPS ? 1 : 0;
}

/** A direction spanning the kernel of a map of rank 1. @param {Cols} m @returns {V} */
export function kernelDirection([a, b]) {
  // x a + y b = 0 with a, b on one line: read off the longer coordinate.
  const k = Math.abs(a[0]) + Math.abs(b[0]) > Math.abs(a[1]) + Math.abs(b[1]) ? 0 : 1;
  return unit([-b[k], a[k]]);
}

/** Coordinates of v in the basis (b1, b2), or null when they do not span. @param {V} v @param {V} b1 @param {V} b2 @returns {V | null} */
export function coordinates(v, b1, b2) {
  const d = cross(b1, b2);
  return Math.abs(d) < EPS ? null : [cross(v, b2) / d, cross(b1, v) / d];
}

/** The columns of P⁻¹MP for P = (b1 b2), or null. @param {Cols} m @param {V} b1 @param {V} b2 @returns {Cols | null} */
export function inBasis(m, b1, b2) {
  const p = coordinates(apply(m, b1), b1, b2), q = coordinates(apply(m, b2), b1, b2);
  return p && q ? [p, q] : null;
}

/**
 * The lines through 0 that the map sends into themselves: 'every', or a list
 * of { value, dir } with at most two entries.
 * @param {Cols} m @returns {'every' | { value: number, dir: V }[]}
 */
export function invariantLines(m) {
  const [[a, c], [b, d]] = m;
  if (Math.abs(b) < EPS && Math.abs(c) < EPS && Math.abs(a - d) < EPS) return 'every';
  const half = (a + d) / 2, disc = half * half - det(m);
  if (disc < -EPS) return [];
  const root = Math.sqrt(Math.max(0, disc));
  const values = root < 1e-7 ? [half] : [half + root, half - root];
  return values.map((value) => {
    // A row of M − λ that is not zero is orthogonal to the eigenvector.
    const r1 = /** @type {V} */ ([a - value, b]), r2 = /** @type {V} */ ([c, d - value]), r = norm(r1) > norm(r2) ? r1 : r2;
    return { value, dir: unit([-r[1], r[0]]) };
  });
}

/** Unit vectors stretched most and least, with the factors: the eigenvectors of MᵀM. @param {Cols} m */
export function singular(m) {
  const [p, q] = m, g = /** @type {Cols} */ ([[dot(p, p), dot(p, q)], [dot(p, q), dot(q, q)]]);
  const lines = invariantLines(g);
  if (lines === 'every') return { v1: /** @type {V} */ ([1, 0]), v2: /** @type {V} */ ([0, 1]), s1: norm(p), s2: norm(p), equal: true };
  const d = lines[0].dir, v1 = d[1] < -EPS ? scale(d, -1) : d, v2 = /** @type {V} */ ([-v1[1], v1[0]]);
  return { v1, v2, s1: norm(apply(m, v1)), s2: norm(apply(m, v2)), equal: false };
}

/** The line of the projection figure is spanned by this vector. @type {V} */
export const W = [2, 1];
/** The parameter t of the point of the line nearest to v. @param {V} v */
export const nearest = (v) => dot(v, W) / dot(W, W);

/** The angle between two directions as lines, in degrees, 0 to 90. @param {V} a @param {V} b */
export function lineAngle(a, b) {
  return (Math.atan2(Math.abs(cross(a, b)), Math.abs(dot(a, b))) * 180) / Math.PI;
}

// ---------------------------------------------------------------------------
// The examples and the modes.
// ---------------------------------------------------------------------------

/** The matrices the menus offer. @type {Record<string, { label: string, cols: Cols }>} */
export const MATRICES = {
  shear: { label: 'shear', cols: [[1, 0], [1, 1]] },
  swap: { label: 'reflection in $y=x$', cols: [[0, 1], [1, 0]] },
  turn: { label: 'quarter turn', cols: [[0, 1], [-1, 0]] },
  project: { label: 'projection to the $x$-axis', cols: [[1, 0], [0, 0]] },
  symmetric: { label: 'symmetric', cols: [[1.5, 0.5], [0.5, 1.5]] },
  scalar: { label: 'scaling by $\\tfrac32$', cols: [[1.5, 0], [0, 1.5]] },
  diagonal: { label: 'stretch and squeeze', cols: [[2, 0], [0, 0.5]] },
};
/** Which matrices each menu lists, the first of them the opening one. @type {Partial<Record<Mode, string[]>>} */
export const MENUS = {
  map: ['shear', 'swap', 'turn', 'project', 'diagonal'],
  eigen: ['shear', 'swap', 'turn', 'project', 'symmetric', 'scalar'],
  stretch: ['shear', 'symmetric', 'diagonal', 'project'],
};

const COLS = [
  { id: 'c1', name: '<i>T</i>e₁', chart: 1, move: 'plane', color: 'blue', step: 0.5 },
  { id: 'c2', name: '<i>T</i>e₂', chart: 1, move: 'plane', color: 'violet', step: 0.5 },
];
const TURN = [{ id: 'angle', name: '<i>x</i>', chart: 0, move: 'circle', color: 'yellow', step: 5 }];
/** The handles of each mode, in tab order. @type {Record<Mode, Handle[]>} */
export const HANDLES = /** @type {any} */ ({
  map: [{ id: 'g', name: '<i>G</i>', chart: 1, move: 'plane', color: 'orange', step: 0.5 }, ...COLS, { id: 'x', name: '<i>x</i>', chart: 0, move: 'plane', color: 'yellow', step: 1 }],
  kernel: [...COLS, { id: 'x', name: '<i>x</i>', chart: 0, move: 'plane', color: 'yellow', step: 0.5 }],
  det: COLS,
  basis: [
    { id: 'b1', name: '<i>b</i>₁', chart: 0, move: 'plane', color: 'blue', step: 0.5 },
    { id: 'b2', name: '<i>b</i>₂', chart: 0, move: 'plane', color: 'violet', step: 0.5 },
  ],
  eigen: TURN,
  project: [
    { id: 't', name: '<i>p</i>', chart: 0, move: 'line', color: 'orange', step: 0.05 },
    { id: 'v', name: '<i>v</i>', chart: 0, move: 'plane', color: 'yellow', step: 0.5 },
  ],
  stretch: TURN,
});

/** Half the width each mode's charts show, and how many charts it has. @type {Record<Mode, { half: number, charts: 1 | 2 }>} */
export const FRAME = {
  map: { half: 4, charts: 2 }, kernel: { half: 4, charts: 2 }, det: { half: 4, charts: 2 },
  basis: { half: 4, charts: 1 }, eigen: { half: 2.5, charts: 1 }, project: { half: 4, charts: 1 }, stretch: { half: 2.5, charts: 1 },
};
/** The greatest t for which the point t·W of the line is on its chart. */
export const REACH = FRAME.project.half / Math.max(...W.map(Math.abs));

/** @param {Cols} m @returns {Cols} */
const copy = ([a, b]) => [[...a], [...b]];
/** @param {Mode} mode @returns {State} */
export function opening(mode) {
  return {
    cols: copy(MATRICES[mode === 'basis' ? 'swap' : 'shear'].cols),
    x: mode === 'kernel' ? [1, 1] : [2, -1], g: [-2, 2], b1: [1, 0], b2: [0, 1],
    v: mode === 'project' ? [1, 3] : [3, 1], t: -1, angle: mode === 'stretch' ? 150 : 110, revealed: false, step: 3,
  };
}

/**
 * Breakdown of Tx = x₁Te₁ + x₂Te₂ for the map showcase (#847): scaled basis images,
 * their sum, whether the guess coincides with Tx, and whether T collapses the plane.
 * @param {State} s
 */
export function mapParts(s) {
  const clean = (/** @type {V} */ v) => /** @type {V} */ ([v[0] + 0, v[1] + 0]);
  const term1 = clean(scale(s.cols[0], s.x[0]));
  const term2 = clean(scale(s.cols[1], s.x[1]));
  const sum = clean(add(term1, term2));
  const coincides = norm(add(sum, scale(s.g, -1))) < 0.01;
  const collapsed = rank(s.cols) < 2;
  const fmtSigned = (/** @type {number} */ v) => num(v).replace('-', '−');
  const fmtVec = (/** @type {V} */ v) => `(${fmtSigned(v[0])}, ${fmtSigned(v[1])})`;
  const c1Text = `${fmtSigned(s.x[0])}·Te₁ = ${fmtVec(term1)}`;
  const c2Text = `${s.x[1] < 0 ? `(${fmtSigned(s.x[1])})` : fmtSigned(s.x[1])}·Te₂ = ${fmtVec(term2)}`;
  const sumText = `Tx = ${fmtVec(sum)}`;
  return { term1, term2, sum, coincides, collapsed, c1Text, c2Text, sumText };
}

/** Where a handle is, in its chart. @param {Mode} mode @param {State} s @param {string} id @returns {V} */
export function at(mode, s, id) {
  if (id === 'c1') return s.cols[0];
  if (id === 'c2') return s.cols[1];
  if (id === 'angle') return direction(s.angle);
  if (id === 't') return scale(W, s.t);
  return /** @type {any} */ (s)[id];
}

/**
 * The state with a handle taken to z (snapped to its step and kept in the
 * chart), or null where it may not go: in `map`, a place that would send the
 * image of x off the picture, where no guess could reach it.
 * @param {Mode} mode @param {State} s @param {string} id @param {V} z @param {number} [step] @returns {State | null}
 */
export function moved(mode, s, id, z, step) {
  const h = HANDLES[mode].find((q) => q.id === id);
  if (!h) throw new Error(`no handle ${id} in ${mode}`);
  const by = step ?? h.step, { half } = FRAME[mode];
  const snap = (/** @type {number} */ q) => +(Math.round(q / by) * by).toFixed(6) + 0;
  const next = { ...s, cols: copy(s.cols) };
  if (h.move === 'circle') {
    if (norm(z) < 1e-6) return null;
    next.angle = (snap((Math.atan2(z[1], z[0]) * 180) / Math.PI) + 360) % 360;
    return next;
  }
  if (h.move === 'line') {
    next.t = Math.min(REACH, Math.max(-REACH, snap(dot(z, W) / dot(W, W))));
    return next;
  }
  const to = /** @type {V} */ (z.map((q) => Math.min(half, Math.max(-half, snap(q)))));
  if (id === 'c1') next.cols[0] = to;
  else if (id === 'c2') next.cols[1] = to;
  else /** @type {any} */ (next)[id] = to;
  if (mode === 'map' && id !== 'g' && apply(next.cols, next.x).some((q) => Math.abs(q) > half)) return null;
  // The nearest point must be one that p can reach.
  if (id === 'v' && Math.abs(nearest(next.v)) > REACH) return null;
  return next;
}

// ---------------------------------------------------------------------------
// Numbers and formulas.
// ---------------------------------------------------------------------------

/** @param {number} v @param {number} [digits] */
export function num(v, digits = 2) {
  const r = +v.toFixed(digits);
  return String(r === 0 ? 0 : r);
}
/** @param {V} v @param {number} [digits] */
export const vec = (v, digits) => `(${num(v[0], digits)},\\,${num(v[1], digits)})`;
/** @param {Cols} m */
export const mat = ([a, b]) => `\\begin{pmatrix}${num(a[0])}&${num(b[0])}\\\\${num(a[1])}&${num(b[1])}\\end{pmatrix}`;

/** A sum such as 2b₁ − b₂, the way a person writes it. @param {V} k @param {string} p @param {string} q */
export function combination([k, l], p, q) {
  const term = (/** @type {number} */ c, /** @type {string} */ s) => `${Math.abs(+c.toFixed(2)) === 1 ? '' : num(Math.abs(c))}${s}`;
  const a = +k.toFixed(2), b = +l.toFixed(2);
  if (a === 0 && b === 0) return '0';
  const head = a === 0 ? '' : `${a < 0 ? '-' : ''}${term(a, p)}`;
  if (b === 0) return head;
  return head ? `${head} ${b < 0 ? '-' : '+'} ${term(b, q)}` : `${b < 0 ? '-' : ''}${term(b, q)}`;
}

/** What is true now, in TeX. @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  const m = s.cols, d = det(m);
  switch (mode) {
    case 'map':
      return `$T=${mat(m)}$, $\\ x=${vec(s.x)}=${combination(s.x, 'e_1', 'e_2')}$. $G=${vec(s.g)}$ is your guess for $Tx$.`;
    case 'kernel': {
      const r = rank(m), y = apply(m, s.x);
      const says = r === 2 ? 'No other point goes there.' : r === 1 ? 'Every point of the pink line goes there too.' : 'So does every other point.';
      return `$T=${mat(m)}$, $\\ \\operatorname{rank}T=${r}$, $\\ \\dim\\ker T=${2 - r}$. $Tx=${vec(y)}$. ${says}`;
    }
    case 'det':
      return `$\\det T=\\det${mat(m)}=${num(d)}$. ${Math.abs(d) < EPS ? 'The square is flat.' : d > 0 ? 'The F still reads as an F.' : 'The F is mirrored.'}`;
    case 'basis': {
      const c = coordinates(s.v, s.b1, s.b2), k = inBasis(m, s.b1, s.b2);
      if (!c || !k) return '$b_1$ and $b_2$ lie on one line, so they are not a basis and $v$ has no coordinates.';
      return `$v=${combination(c, 'b_1', 'b_2')}$, so $[v]_B=${vec(c)}$. $\\ [S]_B=P^{-1}SP=${mat(k)}$.`;
    }
    case 'eigen': {
      const x = direction(s.angle), y = apply(m, x), off = lineAngle(x, y);
      const says = norm(y) < EPS ? '$Tx=0$, which lies on the line of $x$.' : off < 1e-6 ? `$Tx=${num(dot(x, y))}\\,x$ stays on the line of $x$.` : `$Tx$ is $${num(off, 2)}^\\circ$ off the line of $x$.`;
      return `$T=${mat(m)}$, $\\ x$ at $${num(s.angle, 1)}^\\circ$. ${says}`;
    }
    case 'project': {
      const p = scale(W, s.t), r = add(s.v, scale(p, -1));
      return s.revealed ? `$|v-p|=${num(norm(r))}$, $\\ \\langle v-p,\\,u\\rangle=${num(dot(r, W))}$ for $u=${vec(W)}$.` : `$v=${vec(s.v)}$, $\\ p=${combination([s.t, 0], 'u', '')}=${vec(p)}$ with $u=${vec(W)}$.`;
    }
    case 'stretch': {
      const x = direction(s.angle), y = apply(m, x);
      return `$T=${mat(m)}$, $\\ x$ at $${num(s.angle, 1)}^\\circ$${s.revealed ? `, $\\ |Tx|=${num(norm(y), 3)}$` : ''}.`;
    }
  }
  throw new Error(`unknown mode ${mode}`);
}

// ---------------------------------------------------------------------------
// Goals: a check returns true, or one sentence saying what is still wrong.
// ---------------------------------------------------------------------------

const same = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) < 1e-6;
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Partial<Record<Mode, Goal[]>>} */
export const GOALS = {
  kernel: [
    {
      goal: 'Make $T$ send some non-zero vector to $0$, without making $T$ itself zero.',
      check: (s) => (rank(s.cols) === 1 ? true : rank(s.cols) === 0 ? 'both columns are $0$, so $T=0$.' : 'the columns point along different lines, and only $0$ goes to $0$.'),
      why: 'The columns lie on one line, so some combination of them is $0$, and its coefficients are a vector in the kernel.',
    },
    {
      goal: 'Make the kernel the line through $(-2,1)$.',
      check: (s) => {
        const y = apply(s.cols, [-2, 1]);
        if (norm(y) > 1e-6) return `$T(-2,1)=-2\\,Te_1+Te_2=${vec(y)}$, not $0$.`;
        return rank(s.cols) === 1 ? true : '$T=0$, so the kernel is the whole plane.';
      },
      why: '$T(-2,1)=-2\\,Te_1+Te_2$ is $0$ exactly when the second column is twice the first.',
    },
    {
      goal: 'Reach every point of the plane, and still have two different points with the same image.',
      impossible: true,
      check: (s) => {
        const r = rank(s.cols);
        return r === 2 ? 'every point is reached, but the kernel is $0$ and no two points share an image.' : `points share images, but $T$ reaches only ${r === 1 ? 'the green line' : 'the point $0$'}.`;
      },
      why: '$\\dim\\ker T+\\operatorname{rank}T=2$. A plane cannot be squashed and still cover a plane.',
    },
  ],
  det: [
    {
      goal: 'Send the unit square to a parallelogram of area $3$ without turning it over.',
      check: (s) => (same(det(s.cols), 3) ? true : `the signed area is $${num(det(s.cols))}$.`),
      why: 'Many matrices do it. The determinant sees the area and the side that faces you, and nothing else about the shape.',
    },
    {
      goal: 'Now make the determinant $-2$.',
      check: (s) => (same(det(s.cols), -2) ? true : `the determinant is $${num(det(s.cols))}$.`),
      why: 'To turn the square over you had to make it flat, or jump across flat: the determinant is continuous, so it passes through $0$.',
    },
    {
      goal: 'Find an invertible $T$ with $\\det(2T)=2\\det T$.',
      impossible: true,
      check: (s) => {
        const d = det(s.cols), twice = det([scale(s.cols[0], 2), scale(s.cols[1], 2)]);
        return same(d, 0) ? 'both sides are $0$, but $T$ is not invertible.' : `$\\det(2T)=${num(twice)}$ and $2\\det T=${num(2 * d)}$.`;
      },
      why: 'Doubling $T$ doubles both sides of the parallelogram, so $\\det(2T)=4\\det T$. In dimension $n$ the factor is $2^n$.',
    },
  ],
  basis: [
    {
      goal: 'Move the basis until $v$ has coordinates $(1,1)$.',
      check: (s) => { const c = coordinates(s.v, s.b1, s.b2); return !c ? '$b_1$ and $b_2$ lie on one line.' : same(c[0], 1) && same(c[1], 1) ? true : `the coordinates are $${vec(c)}$.`; },
      why: '$v$ never moved. Any two vectors with $b_1+b_2=v$ that are not on one line will do.',
    },
    {
      goal: '$S$ is the reflection in the line $y=x$. Find a basis in which its matrix is $\\begin{pmatrix}1&0\\\\0&-1\\end{pmatrix}$.',
      check: (s) => {
        const k = inBasis(s.cols, s.b1, s.b2);
        if (!k) return '$b_1$ and $b_2$ lie on one line.';
        return same(k[0][0], 1) && same(k[0][1], 0) && same(k[1][0], 0) && same(k[1][1], -1) ? true : `the matrix is $${mat(k)}$.`;
      },
      why: '$b_1$ lies on the mirror and does not move; $b_2$ is perpendicular to it and changes sign. The basis fits the map.',
      hint: 'Ask which vectors $S$ leaves alone, and which it reverses.',
    },
    {
      goal: 'Find a basis in which $S$ has the matrix of the shear, $\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$.',
      impossible: true,
      check: (s) => {
        const k = inBasis(s.cols, s.b1, s.b2);
        return !k ? '$b_1$ and $b_2$ lie on one line.' : `the matrix is $${mat(k)}$, with determinant $${num(det(k))}$ and trace $${num(k[0][0] + k[1][1])}$.`;
      },
      why: '$\\det(P^{-1}SP)=\\det S=-1$ in every basis, and the shear has determinant $1$. They are different maps, not one map seen twice.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

export const LABEL_PX = 14, TICK_PX = 12, TITLE_PX = 13, RADIUS = 6;
const PAD = { left: 34, right: 10, top: 26, bottom: 24 };
/** @param {string} html @param {number} px @returns {[number, number]} */
const estimateSize = (html, px) => [Math.ceil(html.replace(/<[^>]*>/g, '').length * px * 0.62), Math.ceil(px * 1.35)];
const TITLES = { map: ['the plane', 'its image under T'], kernel: ['the plane', 'its image under T'], det: ['the unit square', 'its image under T'], basis: ['one vector, two bases', ''], eigen: ['x and Tx in one plane', ''], project: ['a line W and a vector v', ''], stretch: ['x on the unit circle, and Tx', ''] };
// An F, to show at a glance whether the square was turned over.
const F = /** @type {V[]} */ ([[0.3, 0.15], [0.3, 0.85], [0.75, 0.85], [0.75, 0.71], [0.45, 0.71], [0.45, 0.57], [0.65, 0.57], [0.65, 0.43], [0.45, 0.43], [0.45, 0.15]]);
const SQUARE = /** @type {V[]} */ ([[0, 0], [1, 0], [1, 1], [0, 1]]);

/**
 * The figure in a w×h px frame: two charts side by side, or one above the
 * other when the frame is taller than wide. `shapes` are drawn in order,
 * each cut to its chart; `arrows` start at 0 unless `from` says otherwise,
 * and have a head unless a handle sits on their tip.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (html: string, px: number) => [number, number] }} [opts]
 */
export function scene(mode, s, w, h, { measure = estimateSize } = {}) {
  const { half, charts: count } = FRAME[mode], stacked = count === 2 && h > w;
  const cw = count === 1 || stacked ? w : w / 2, ch = stacked ? h / 2 : h;
  const side = Math.min(cw - PAD.left - PAD.right, ch - PAD.top - PAD.bottom);
  const charts = Array.from({ length: count }, (_, k) => {
    const left = (stacked ? 0 : k * cw) + PAD.left + (cw - PAD.left - PAD.right - side) / 2, top = (stacked ? k * ch : 0) + PAD.top;
    return plotFrame({ w, h, pad: { left, right: w - left - side, top, bottom: h - top - side }, x: [-half, half], y: [-half, half], tickPx: TICK_PX, measure });
  });
  const m = s.cols;

  /** @type {{ chart: number, d: string, cls: string }[]} */
  const shapes = [];
  /** @type {{ chart: number, from: Pt, to: Pt, color: string, dashed: boolean, head: boolean, bold?: boolean }[]} */
  const arrows = [];
  /** @type {{ id: string, name: string, chart: number, p: Pt, color: string, handle: boolean, hollow: boolean }[]} */
  const dots = [];
  /** @type {{ id: string, html: string, p: Pt, r: number, color: string }[]} */
  const tags = [];
  /** @type {Pt[][]} */
  const lines = [];

  const path = (/** @type {Pt[]} */ ps) => ps.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const px = (/** @type {number} */ c, /** @type {V} */ z) => charts[c].px(z[0], z[1]);
  /** @param {number} c @param {V} p @param {V} d */
  const fullLine = (c, p, d) => { const a = px(c, p), b = px(c, add(p, d)); return norm(d) < EPS ? null : clipLine(a, [b[0] - a[0], b[1] - a[1]], charts[c].plot); };
  /** @param {number} c @param {V} p @param {V} d @param {string} cls */
  const line = (c, p, d, cls) => { const seg = fullLine(c, p, d); if (seg) shapes.push({ chart: c, d: path(seg), cls }); return seg; };
  /** The images of the lines x = i and y = i under n, the axes heavier. @param {number} c @param {Cols} n */
  const grid = (c, n) => {
    /** @type {Record<string, string>} */
    const out = { re: '', im: '', axes: '' };
    const many = 16; // enough to fill the chart unless n nearly flattens the plane
    for (let i = -many; i <= many; i++) {
      for (const k of [0, 1]) {
        const seg = fullLine(c, scale(n[k], i), n[1 - k]);
        if (!seg) continue;
        out[i === 0 ? 'axes' : k === 0 ? 're' : 'im'] += path(seg);
        if (i === 0) lines.push(seg);
      }
    }
    for (const kind of ['re', 'im', 'axes']) if (out[kind]) shapes.push({ chart: c, d: out[kind], cls: `mv-grid-${kind}` });
  };
  /** @param {number} c @param {V[]} ps @param {string} cls */
  const polygon = (c, ps, cls) => shapes.push({ chart: c, d: `${path(ps.map((p) => px(c, p)))}Z`, cls });
  /** @param {number} c @param {V} to @param {string} color @param {{ from?: V, dashed?: boolean, head?: boolean, bold?: boolean }} [o] */
  const arrow = (c, to, color, { from = [0, 0], dashed = false, head = true, bold = false } = {}) => {
    const a = px(c, from), b = px(c, to);
    const seg = clipSegment(a, b, charts[c].plot);
    if (!seg || Math.hypot(b[0] - a[0], b[1] - a[1]) < 1) return;
    arrows.push({ chart: c, from: seg[0], to: seg[1], color, dashed, head: head && Math.hypot(seg[1][0] - b[0], seg[1][1] - b[1]) < 0.5, bold });
    lines.push(seg);
  };
  const inside = (/** @type {V} */ z) => z.every((q) => Math.abs(q) <= half + 1e-6);
  /** @param {string} id @param {string} html @param {number} c @param {V} z @param {string} color @param {number} [r] */
  const tag = (id, html, c, z, color, r = 4) => { if (inside(z)) tags.push({ id, html, p: px(c, z), r, color }); };
  /** A mark that is not a handle. @param {string} id @param {string} html @param {number} c @param {V} z @param {string} color */
  const mark = (id, html, c, z, color) => { if (inside(z)) { dots.push({ id, name: html, chart: c, p: px(c, z), color, handle: false, hollow: false }); tags.push({ id, html, p: px(c, z), r: RADIUS, color }); } };

  const e1 = /** @type {V} */ ([1, 0]), e2 = /** @type {V} */ ([0, 1]), I = /** @type {Cols} */ ([e1, e2]);
  const E = () => { arrow(0, e1, 'blue'); arrow(0, e2, 'violet'); tag('e1', 'e₁', 0, e1, 'blue'); tag('e2', 'e₂', 0, e2, 'violet'); };
  const columns = () => { arrow(1, m[0], 'blue', { head: false }); arrow(1, m[1], 'violet', { head: false }); };

  if (mode === 'map') {
    grid(0, I); grid(1, m);
    E(); columns();
    arrow(0, s.x, 'yellow', { head: false });
    if (s.revealed) {
      const step = s.step ?? 3;
      const { term1, sum: y, coincides } = mapParts(s);
      if (step >= 1) arrow(1, term1, 'blue', { dashed: step !== 1, bold: step === 1 });
      if (step >= 2) arrow(1, y, 'violet', { from: term1, dashed: step !== 2, bold: step === 2 });
      if (step === 3) {
        arrow(1, y, 'green', { dashed: false, bold: true });
        mark('y', '<i>T</i><i>x</i>', 1, y, 'green');
        if (coincides && inside(y)) {
          // Outer green diamond ring around coinciding G and Tx so both stay distinguishable.
          const [cx, cy] = px(1, y), r = RADIUS + 5;
          shapes.push({
            chart: 1,
            d: `M${(cx).toFixed(1)},${(cy - r).toFixed(1)}L${(cx + r).toFixed(1)},${(cy).toFixed(1)}L${(cx).toFixed(1)},${(cy + r).toFixed(1)}L${(cx - r).toFixed(1)},${(cy).toFixed(1)}Z`,
            cls: 'mv-match-ring',
          });
        }
      }
    }
  } else if (mode === 'kernel') {
    const r = rank(m);
    grid(0, I);
    if (r === 2) grid(1, m);
    else if (r === 1) {
      const k = kernelDirection(m), across = /** @type {V} */ ([-k[1], k[0]]);
      for (let i = -6; i <= 6; i++) line(0, scale(across, i), k, 'mv-fibre');
      const seg = line(0, s.x, k, 'mv-fibre-x');
      if (seg) lines.push(seg);
      const im = norm(m[0]) > EPS ? m[0] : m[1], seen = line(1, [0, 0], im, 'mv-image');
      if (seen) lines.push(seen);
    } else shapes.push({ chart: 0, d: `${path(/** @type {V[]} */ ([[-half, -half], [half, -half], [half, half], [-half, half]]).map((z) => px(0, z)))}Z`, cls: 'mv-fibre-all' });
    E(); columns();
    mark('y', '<i>T</i><i>x</i>', 1, apply(m, s.x), 'green');
  } else if (mode === 'det') {
    const d = det(m), cls = d > EPS ? 'mv-area' : d < -EPS ? 'mv-area-neg' : 'mv-image';
    grid(0, I); grid(1, m);
    polygon(0, SQUARE, 'mv-area'); polygon(0, F, 'mv-letter');
    polygon(1, SQUARE.map((p) => apply(m, p)), cls); polygon(1, F.map((p) => apply(m, p)), 'mv-letter');
    E(); columns();
  } else if (mode === 'basis') {
    const c = coordinates(s.v, s.b1, s.b2);
    grid(0, c ? [s.b1, s.b2] : I);
    // The mirror of S, for the goals about it.
    const seg = line(0, [0, 0], [1, 1], 'mv-mirror');
    if (seg) lines.push(seg);
    arrow(0, s.b1, 'blue', { head: false }); arrow(0, s.b2, 'violet', { head: false });
    if (c) {
      const via = scale(s.b1, c[0]);
      arrow(0, via, 'blue', { dashed: true });
      arrow(0, s.v, 'violet', { from: via, dashed: true });
    }
    arrow(0, s.v, 'yellow');
    tag('v', '<i>v</i>', 0, s.v, 'yellow');
    if (inside([3, 3])) tags.push({ id: 'mirror', html: 'mirror of <i>S</i>', p: px(0, [-3, -3]), r: 4, color: 'mute' });
  } else if (mode === 'eigen' || mode === 'stretch') {
    const x = direction(s.angle), y = apply(m, x);
    grid(0, I);
    const ring = Array.from({ length: 121 }, (_, i) => direction(3 * i));
    shapes.push({ chart: 0, d: path(ring.map((p) => px(0, p))), cls: 'mv-circle' });
    if (mode === 'eigen') {
      const seg = line(0, [0, 0], x, 'mv-line-x');
      if (seg) lines.push(seg);
      if (s.revealed) {
        const found = invariantLines(m);
        const list = found === 'every' ? [0, 30, 60, 90, 120, 150].map((a) => ({ value: m[0][0], dir: direction(a) })) : found;
        list.forEach(({ value, dir }, i) => {
          const l = line(0, [0, 0], dir, 'mv-image');
          if (l) lines.push(l);
          if (found !== 'every' || i === 1) tag(`l${i}`, `<i>λ</i> = ${num(value).replace('-', '−')}`, 0, scale(dir, dir[1] > 0.99 ? -2.1 : -2 / Math.max(...dir.map(Math.abs))), 'green', 5);
        });
      }
    } else if (s.revealed) {
      shapes.push({ chart: 0, d: path(ring.map((p) => px(0, apply(m, p)))), cls: 'mv-ellipse' });
      const { v1, v2, equal } = singular(m);
      if (!equal) {
        for (const [i, v] of [v1, v2].entries()) {
          arrow(0, v, 'cyan'); arrow(0, apply(m, v), 'green');
          tag(`v${i}`, `<i>v</i>${'₁₂'[i]}`, 0, v, 'cyan');
          if (norm(apply(m, v)) > 0.2) tag(`t${i}`, `<i>T</i><i>v</i>${'₁₂'[i]}`, 0, apply(m, v), 'green');
        }
      }
    }
    arrow(0, x, 'yellow', { head: false });
    const parallel = lineAngle(x, y) < 1e-6 || norm(y) < EPS;
    arrow(0, y, mode === 'eigen' && !parallel ? 'pink' : 'green');
    if (norm(y) > 0.15) tag('y', '<i>T</i><i>x</i>', 0, y, mode === 'eigen' && !parallel ? 'pink' : 'green');
    else dots.push({ id: 'y', name: 'Tx', chart: 0, p: px(0, y), color: 'green', handle: false, hollow: false });
  } else {
    grid(0, I);
    const seg = line(0, [0, 0], W, 'mv-image');
    if (seg) lines.push(seg);
    const p = scale(W, s.t);
    arrow(0, s.v, 'yellow', { head: false });
    arrow(0, s.v, 'pink', { from: p, dashed: true });
    tag('W', '<i>W</i>', 0, scale(W, 1.8), 'green');
    if (s.revealed) {
      const q = scale(W, nearest(s.v)), r = add(s.v, scale(q, -1));
      if (norm(add(q, scale(p, -1))) > 1e-6) mark('q', '<i>Pv</i>', 0, q, 'green');
      if (norm(r) > 0.4) {
        // The right angle at the nearest point.
        const a = scale(unit(W), 0.25), b = scale(unit(r), 0.25);
        shapes.push({ chart: 0, d: path([add(q, a), add(add(q, a), b), add(q, b)].map((z) => px(0, z))), cls: 'mv-right-angle' });
        shapes.push({ chart: 0, d: path([q, s.v].map((z) => px(0, z))), cls: 'mv-nearest' });
      }
    }
  }

  // Handles last, the first in tab order on top.
  for (const q of [...HANDLES[mode]].reverse()) {
    const p = px(q.chart, at(mode, s, q.id)), hollow = q.id === 'g' || q.id === 't';
    dots.push({ id: q.id, name: q.name, chart: q.chart, p, color: q.color, handle: true, hollow });
    tags.unshift({ id: q.id, html: q.name, p, r: RADIUS, color: q.color });
  }
  const titles = charts.map((c, k) => ({ text: TITLES[mode][k], left: c.plot.x, cy: c.plot.y - 12 }));
  const boxes = [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 24))];
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h }, lines, boxes,
    labels: tags.map((t) => { const [lw, lh] = measure(t.html, LABEL_PX); return { id: t.id, w: lw, h: lh, candidates: aroundPoint(t.p, t.r, lw, lh) }; }),
  });
  const labels = tags.map((t) => ({ id: t.id, html: t.html, color: t.color, ...placed[t.id] }));
  return { w, h, charts, shapes, arrows, dots, labels, titles };
}

/** The line of an arrow and its head, as two path strings. @param {{ from: Pt, to: Pt, head: boolean }} a */
export function arrowPaths({ from, to, head }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, ux = (to[0] - from[0]) / len, uy = (to[1] - from[1]) / len;
  const f = (/** @type {number} */ v) => v.toFixed(1), size = Math.min(10, len * 0.6);
  if (!head) return { line: `M${f(from[0])},${f(from[1])}L${f(to[0])},${f(to[1])}`, tip: '' };
  const bx = to[0] - size * ux, by = to[1] - size * uy, k = size * 0.42;
  return { line: `M${f(from[0])},${f(from[1])}L${f(bx)},${f(by)}`, tip: `M${f(to[0])},${f(to[1])}L${f(bx - k * uy)},${f(by + k * ux)}L${f(bx + k * uy)},${f(by - k * ux)}Z` };
}

/** The point of a chart under a pixel. @param {ReturnType<typeof scene>} sc @param {number} chart @param {Pt} p @returns {V} */
export function pointAt(sc, chart, [x, y]) {
  const { plot, kx, ky } = sc.charts[chart];
  return [(x - plot.x - plot.w / 2) / kx, -(y - plot.y - plot.h / 2) / ky];
}
