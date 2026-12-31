// ABOUTME: The charts of the page on noncommutative geometry as data: four modes (orbit, butterfly, slope, hear), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (torus-charts.mjs) uses the same call. Unit tests:
// scripts/test-torus-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'orbit' | 'butterfly' | 'slope' | 'hear'} Mode */
/**
 * @typedef {object} State
 * @property {number} w  orbit: the number of the rotation in ROTATIONS
 * @property {number} n  orbit: the number of steps
 * @property {number} e  butterfly: the energy
 * @property {number} k  butterfly: the row, an index into ROWS
 * @property {number[]} f  slope: the values at 1, 2, …, 5; at 0 and 6 the function is 0
 * @property {number} a  hear: the first side of the torus
 * @property {number} b  hear: the second side
 * @property {number} r  hear: the bound for the frequencies
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The rotations of the first figure, in turns; q is the denominator, 0 for an irrational number. */
export const ROTATIONS = [
  { tex: '\\tfrac14', value: 1 / 4, q: 4 }, { tex: '\\tfrac13', value: 1 / 3, q: 3 }, { tex: '\\tfrac25', value: 2 / 5, q: 5 }, { tex: '\\tfrac3{10}', value: 3 / 10, q: 10 },
  { tex: '\\tfrac{3-\\sqrt5}2', value: (3 - Math.sqrt(5)) / 2, q: 0 }, { tex: '\\sqrt2-1', value: Math.SQRT2 - 1, q: 0 },
];
const turn = (/** @type {number} */ v) => v - Math.round(v);
/** How near the orbit has come back to its start, in turns; 0 if it is closed. @param {State} s */
export function nearest({ w, n }) {
  const { value, q } = ROTATIONS[w - 1]; if (q && n >= q) return 0;
  let best = 1; for (let i = 1; i <= n; i++) best = Math.min(best, Math.abs(turn(i * value))); return best;
}
export const orbitSize = (/** @type {State} */ { w, n }) => { const { q } = ROTATIONS[w - 1]; return q ? Math.min(q, n + 1) : n + 1; };

const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };
export const BIGGEST = 16;
/** The rows of the butterfly: all fractions from 0 to 1 with a denominator up to BIGGEST, in order. */
export const ROWS = Array.from({ length: BIGGEST }, (_, i) => i + 1).flatMap((q) => Array.from({ length: q + 1 }, (_, p) => ({ p, q }))).filter(({ p, q }) => gcd(p, q) === 1).sort((x, y) => x.p / x.q - y.p / y.q);
/** The eigenvalues of a symmetric matrix by Jacobi's method, in order. @param {number[][]} A @returns {number[]} */
function eigenvalues(A) {
  const n = A.length, M = A.map((r) => [...r]);
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) off += M[i][j] ** 2;
    if (off < 1e-22) break;
    for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) {
      if (Math.abs(M[i][j]) < 1e-15) continue;
      const t0 = (M[j][j] - M[i][i]) / (2 * M[i][j]), t = Math.sign(t0 || 1) / (Math.abs(t0) + Math.hypot(t0, 1)), c = 1 / Math.hypot(t, 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = M[k][i], y = M[k][j]; M[k][i] = c * x - s * y; M[k][j] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = M[i][k], y = M[j][k]; M[i][k] = c * x - s * y; M[j][k] = s * x + c * y; }
    }
  }
  return M.map((r, i) => r[i]).sort((x, y) => x - y);
}
/** @type {Map<string, [number, number][]>} */ const found = new Map();
/**
 * The spectrum of U + U⁻¹ + V + V⁻¹ for θ = p/q as q intervals. Their ends are the eigenvalues of the q×q matrices at the two
 * points where the characteristic polynomial is shifted as far as possible (Chambers' formula).
 * @param {number} p @param {number} q @returns {[number, number][]}
 */
export function bands(p, q) {
  const key = `${p}/${q}`, old = found.get(key); if (old) return old;
  const at = (/** @type {number} */ shift, /** @type {number} */ sign) => {
    const A = Array.from({ length: q }, () => Array(q).fill(0));
    for (let j = 0; j < q; j++) { A[j][j] += 2 * Math.cos((2 * Math.PI * p * j) / q + shift); const k = (j + 1) % q, v = k === 0 ? sign : 1; A[j][k] += v; A[k][j] += v; }
    return eigenvalues(A);
  };
  const x = at(0, 1), y = at(Math.PI / q, -1), out = x.map((v, i) => /** @type {[number, number]} */ ([Math.min(v, y[i]), Math.max(v, y[i])]));
  found.set(key, out); return out;
}
/** The gaps: how many bands lie below, and the integers m, n with the filled part m + nθ, n as small as possible. @param {number} p @param {number} q */
export function gaps(p, q) {
  const B = bands(p, q), out = /** @type {{ from: number, to: number, below: number, m: number, n: number }[]} */ ([]);
  for (let r = 1; r < q; r++) if (B[r][0] - B[r - 1][1] > 1e-6) {
    const n = Array.from({ length: q }, (_, i) => (i % 2 ? (i + 1) / 2 : -i / 2)).find((v) => (((v * p - r) % q) + q) % q === 0) ?? 0;
    out.push({ from: B[r - 1][1], to: B[r][0], below: r, m: (r - n * p) / q, n });
  }
  return out;
}
export const gapAt = (/** @type {State} */ s) => { const { p, q } = ROWS[s.k]; return gaps(p, q).find((g) => s.e > g.from + 1e-9 && s.e < g.to - 1e-9); };
export const heights = (/** @type {State} */ s) => [0, ...s.f, 0];
export const steepest = (/** @type {State} */ s) => { const h = heights(s); return Math.max(...h.slice(1).map((v, i) => Math.abs(v - h[i]))); };
/** The pairs (m/a, n/b) in the disc of radius r. @param {State} s @returns {V[]} */
export function notes({ a, b, r }) {
  const out = /** @type {V[]} */ ([]), M = Math.ceil(r * a), N = Math.ceil(r * b);
  for (let m = -M; m <= M; m++) for (let n = -N; n <= N; n++) if ((m / a) ** 2 + (n / b) ** 2 <= r * r + 1e-9) out.push([m / a, n / b]);
  return out;
}
export const density = (/** @type {State} */ s) => notes(s).length / (Math.PI * s.r ** 2);

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  orbit: [{ x: [-1.25, 1.25], y: [-1.25, 1.25], square: true, title: '' }],
  butterfly: [{ x: [-4.2, 4.2], y: [-0.04, 1.04], title: '', every: { x: 2 } }],
  slope: [{ x: [-0.3, 6.3], y: [-4.1, 3.3], title: '', every: { x: 1, y: 1 } }],
  hear: [{ x: [-6.5, 6.5], y: [-6.5, 6.5], square: true, title: '', every: { x: 2, y: 2 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'orbit' || mode === 'hear' ? [420, 400] : [640, 360]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  orbit: [{ id: 'start', chart: 0, bare: true }],
  butterfly: [{ id: 'at', name: 'the point', chart: 0 }],
  slope: [{ id: 'P', chart: 0, bare: true }, { id: 'Q', chart: 0, bare: true }, { id: 'P2', chart: 0, bare: true }, ...[1, 2, 3, 4, 5].map((i) => ({ id: `f${i}`, name: `the value at ${i}`, chart: 0 }))],
  hear: [],
};
/** @typedef {{ key: 'w' | 'n' | 'a' | 'b' | 'r', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  orbit: [{ key: 'w', label: 'rotation', min: 1, max: 6, step: 1, digits: 0 }, { key: 'n', label: 'steps', min: 0, max: 80, step: 1, digits: 0 }],
  butterfly: [],
  slope: [],
  hear: [{ key: 'a', label: '$a$', min: 0.5, max: 2, step: 0.25, digits: 2 }, { key: 'b', label: '$b$', min: 0.5, max: 2, step: 0.25, digits: 2 }, { key: 'r', label: '$\\lambda$', min: 0.25, max: 6, step: 0.25, digits: 2 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ w: 4, n: 6, e: 1, k: ROWS.findIndex(({ p, q }) => p === 1 && q === 3), f: [0.5, 1, 0.5, 0, 0], a: 1, b: 1, r: 1.5 });
/** The state after a slider moved. @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v)) + 0;
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'butterfly') return { ...s, e: +clamp(Math.round(z[0] * 20) / 20, -4, 4).toFixed(2) + 0, k: ROWS.reduce((p, { p: a, q }, i) => (Math.abs(a / q - z[1]) < Math.abs(ROWS[p].p / ROWS[p].q - z[1]) ? i : p), 0) };
  if (mode !== 'slope' || !/^f[1-5]$/.test(id)) return s;
  return { ...s, f: s.f.map((v, i) => (i === +id[1] - 1 ? clamp(Math.round(z[1] * 2) / 2, -3, 3) : v)) };
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'butterfly') return { ...s, e: +clamp(s.e + by / 10, -4, 4).toFixed(2) + 0, k: clamp(s.k + up, 0, ROWS.length - 1) };
  return mode === 'slope' && /^f[1-5]$/.test(id) ? moved(mode, s, id, [0, s.f[+id[1] - 1] + (up || by) / 2]) : s;
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const frac = (/** @type {{ p: number, q: number }} */ { p, q }) => (q === 1 ? String(p) : `${p}/${q}`);
const sum = (/** @type {number} */ m, /** @type {number} */ n) => (n === 0 ? `${m}` : `${m ? `${m}` : ''}${n < 0 ? '-' : m ? '+' : ''}${Math.abs(n) === 1 ? '' : Math.abs(n)}\\theta`);
/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'butterfly' ? `theta ${frac(ROWS[s.k])}, energy ${num(s.e)}, ${gapAt(s) ? 'in a gap' : 'not in a gap'}` : mode === 'slope' ? `values ${s.f.map((v) => num(v, 1)).join(', ')}` : '');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'orbit') { const c = nearest(s); return `$\\theta=${ROTATIONS[s.w - 1].tex}$. The orbit has $${orbitSize(s)}$ ${orbitSize(s) === 1 ? 'point' : 'points'}. ${s.n === 0 ? 'It has not started.' : c === 0 ? 'It is closed.' : `Nearest return: $${num(c, 4)}$ turns.`}`; }
  if (mode === 'butterfly') { const row = ROWS[s.k], g = gapAt(s), n = gaps(row.p, row.q).length; return `$\\theta=${frac(row)}$: $${n}$ ${n === 1 ? 'gap' : 'gaps'}. ${g ? `The point is in a gap. Below it lies the part $${g.below}/${row.q}=${sum(g.m, g.n)}$ of the spectrum.` : 'The point is not in a gap.'}`; }
  if (mode === 'slope') return `Largest slope: $${num(steepest(s), 1)}$. $f(Q)-f(P)=${num(s.f[1], 1)}$.`;
  return `Area $ab=${num(s.a * s.b)}$. $N(\\lambda)=${notes(s).length}$, and $N(\\lambda)/\\pi\\lambda^2=${num(density(s))}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  orbit: [
    {
      goal: 'Find a rotation whose orbit closes with exactly $5$ points.',
      check: (s) => (nearest(s) === 0 && orbitSize(s) === 5) || (nearest(s) === 0 ? `it closes with $${orbitSize(s)}$ points.` : 'the orbit is not closed.'),
      why: 'For $\\theta=\\tfrac pq$ in lowest terms the orbit has $q$ points. These orbits can be told apart: the function $z^q$ is constant on each of them.',
      hint: 'The denominator of $\\theta$ matters.',
    },
    {
      goal: 'Come back to within $0.01$ turns of the start without closing the orbit.',
      check: (s) => (nearest(s) === 0 ? 'the orbit is closed.' : nearest(s) < 0.01 || (s.n ? `the nearest return is $${num(nearest(s), 4)}$ turns.` : 'it has not started.')),
      why: 'An orbit of an irrational rotation comes back as near as you like, to every point of the circle. So a continuous function that is constant on it is constant everywhere.',
      hint: 'Take one of the last two rotations and many steps.',
    },
    {
      goal: 'Close the orbit of one of the two irrational rotations.',
      impossible: true,
      check: (s) => (ROTATIONS[s.w - 1].q ? 'this rotation is rational.' : 'the orbit is not closed.'),
      why: 'If it closed after $n$ steps, $n\\theta$ would be an integer $m$, and $\\theta=\\tfrac mn$ would be rational.',
    },
  ],
  butterfly: [
    {
      goal: 'Find a $\\theta$ whose spectrum has exactly four gaps.',
      check: (s) => { const { p, q } = ROWS[s.k], n = gaps(p, q).length; return n === 4 || `it has $${n}$ ${n === 1 ? 'gap' : 'gaps'}.`; },
      why: 'For $\\theta=\\tfrac pq$ there are $q$ bands. For odd $q$ all of them are separated. For even $q$ the two in the middle touch at $0$. So $q=5$ and $q=6$ fit.',
      hint: 'Count the bands of $\\theta=\\tfrac13$, and move the point up or down.',
    },
    {
      goal: 'Put the point into a gap whose filled part is $m+n\\theta$ with $n=2$.',
      check: (s) => { const g = gapAt(s); return g ? g.n === 2 || `here $n=${g.n}$.` : 'the point is not in a gap.'; },
      why: 'The number $n$ stays the same if one follows a gap to other values of $\\theta$. It is a topological number, and in physics it can be measured.',
      hint: 'Large wings have small numbers. Try $\\theta=\\tfrac15$ or $\\tfrac25$ and look at the smaller gaps.',
    },
    {
      goal: 'Put the point into a gap at the energy $0$.',
      impossible: true,
      check: (s) => (s.e !== 0 ? 'the energy is not $0$.' : 'the point is not in a gap.'),
      why: 'The spectrum is symmetric about $0$. For odd $q$ the middle one of the $q$ bands contains $0$, and for even $q$ the two in the middle meet there.',
    },
  ],
  slope: [
    {
      goal: 'Keep all slopes at most $1$, and make $f(Q)-f(P)$ as large as the distance of $P$ and $Q$.',
      check: (s) => (steepest(s) > 1 ? 'a slope is larger than $1$.' : s.f[1] === 2 || `$f(Q)-f(P)=${num(s.f[1], 1)}$.`),
      why: 'The function climbs with the slope $1$ along the shortest way. So the supremum in the formula is at least the distance $2$.',
      hint: 'Raise the values at $1$ and $2$. The function must also come back to $0$ at $6$.',
    },
    {
      goal: 'Find a function with slopes at most $1$ that is $3$ at the point opposite to $P$.',
      check: (s) => (steepest(s) > 1 ? 'a slope is larger than $1$.' : s.f[2] === 3 || `$f(3)=${num(s.f[2], 1)}$.`),
      why: 'Then $f$ has to be the distance from $P$ everywhere: up with the slope $1$ and down again. $3$ is the largest distance on this circle.',
      hint: 'There is only one such function.',
    },
    {
      goal: 'Make $f(Q)-f(P)$ larger than $2$ with slopes at most $1$.',
      impossible: true,
      check: (s) => (steepest(s) > 1 ? 'a slope is larger than $1$.' : `$f(Q)-f(P)=${num(s.f[1], 1)}$.`),
      why: 'On a way of the length $2$ a function with slopes at most $1$ changes by at most $2$. So the supremum is exactly the distance.',
    },
  ],
  hear: [
    {
      goal: 'Take a torus of the area $3$, and choose $\\lambda$ so that the quotient differs from $3$ by less than $0.1$.',
      check: (s) => (s.a * s.b !== 3 ? `the area is $${num(s.a * s.b)}$.` : Math.abs(density(s) - 3) < 0.1 || `the quotient is $${num(density(s))}$.`),
      why: 'Each point of the net has a cell of the area $\\tfrac1{ab}$. So a large disc of the area $\\pi\\lambda^2$ contains about $ab\\,\\pi\\lambda^2$ points.',
      hint: 'Take the sides $1.5$ and $2$, and a large $\\lambda$.',
    },
    {
      goal: 'Let $N(\\lambda)=1$.',
      check: (s) => notes(s).length === 1 || `$N(\\lambda)=${notes(s).length}$.`,
      why: 'Only the constant functions are left, with the frequency $0$. The next frequency is $1$ divided by the longer side.',
      hint: 'Small discs contain only the centre.',
    },
    {
      goal: 'Make $N(\\lambda)$ an even number.',
      impossible: true,
      check: (s) => `$N(\\lambda)=${notes(s).length}$ is odd.`,
      why: 'With $(m,n)$ also $(-m,-n)$ lies in the disc. Only $(0,0)$ has no partner. So the number is always odd.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TITLES = { orbit: 'the orbit of a point', butterfly: 'spectrum (across) for each θ (up)', slope: 'a function on a circle of the length 6', hear: 'the pairs (m/a, n/b) in a disc' };
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode].map((c) => ({ ...c, title: TITLES[mode] })), w, h, measure), { curve, mark, strokes, px } = fig;
  const AXIS = 'stroke:var(--mute);stroke-width:1', DASH = ';stroke-dasharray:5 4';
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const spots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  /** Many separate lines as one stroke. @param {string} id @param {[V, V][]} pairs @param {string} css */
  const lines = (id, pairs, css) => strokes.push({ id, chart: 0, css, d: pairs.map(([a, b]) => { const p = px(0, a), q = px(0, b); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  /** Names at fixed places, `up` pixels above a point. @type {{ id: string, text: string, color: string, z: V, up?: number }[]} */ const names = [];
  if (mode === 'orbit') {
    const { value } = ROTATIONS[s.w - 1], at = (/** @type {number} */ i) => /** @type {V} */ ([Math.cos(2 * Math.PI * (i * value + 0.25)), Math.sin(2 * Math.PI * (i * value + 0.25))]);
    curve('circle', 0, range(96).map((t) => [Math.cos(2 * Math.PI * t), Math.sin(2 * Math.PI * t)]), AXIS, false);
    curve('way', 0, s.n ? [at(s.n - 1), at(s.n)] : [], `stroke:var(--green);stroke-width:1.5${DASH}`, false);
    spots('points', Array.from({ length: orbitSize(s) }, (_, i) => at(i)), 'blue', 9); spots('last', s.n ? [at(s.n)] : [], 'green', 12); spots('first', [at(0)], 'yellow', 12);
    names.push({ id: 'start', text: 'start', color: 'yellow', z: [0, 1], up: 15 });
  } else if (mode === 'butterfly') {
    lines('all', ROWS.flatMap(({ p, q }) => bands(p, q).filter(([a, b]) => b - a > 1e-3).map(([a, b]) => /** @type {[V, V]} */ ([[a, p / q], [b, p / q]]))), 'stroke:var(--blue);stroke-width:1.5');
    const { p, q } = ROWS[s.k]; lines('row', bands(p, q).map(([a, b]) => /** @type {[V, V]} */ ([[a, p / q], [Math.max(b, a + 0.03), p / q]])), 'stroke:var(--yellow);stroke-width:5');
    mark('at', '', gapAt(s) ? 'green' : 'pink', 0, [[s.e, p / q]]);
  } else if (mode === 'slope') {
    const H = heights(s);
    curve('zero', 0, [[0, 0], [6, 0]], AXIS, false); curve('dist', 0, [[0, 0], [3, 3], [6, 0]], `${AXIS}${DASH}`, false);
    [0, 1, 2, 3, 4, 5].forEach((i) => curve(`part${i}`, 0, [[i, H[i]], [i + 1, H[i + 1]]], `stroke:var(--${Math.abs(H[i + 1] - H[i]) > 1 ? 'pink' : 'blue'});stroke-width:3`, false));
    spots('feet', [[0, 0], [2, 0], [6, 0]], 'green', 10);
    [0, 2, 6].forEach((x) => curve(`down${x}`, 0, [[x, 0], [x, -3.3]], 'stroke:var(--green);stroke-width:1;stroke-dasharray:2 4', false));
    names.push({ id: 'P', text: 'P', color: 'green', z: [0, -3.7] }, { id: 'Q', text: 'Q', color: 'green', z: [2, -3.7] }, { id: 'P2', text: 'P', color: 'green', z: [6, -3.7] });
    s.f.forEach((v, i) => mark(`f${i + 1}`, '', 'yellow', 0, [[i + 1, v]]));
  } else {
    const all = notes({ ...s, r: 8 }).filter(([x, y]) => Math.abs(x) <= 6.4 && Math.abs(y) <= 6.4), size = Math.max(3, Math.min(8, 7 / Math.max(s.a, s.b)));
    spots('out', all.filter(([x, y]) => x * x + y * y > s.r ** 2 + 1e-9), 'line', size); spots('in', all.filter(([x, y]) => x * x + y * y <= s.r ** 2 + 1e-9), 'yellow', size);
    curve('disc', 0, range(96).map((t) => [s.r * Math.cos(2 * Math.PI * t), s.r * Math.sin(2 * Math.PI * t)]), 'stroke:var(--blue);stroke-width:2', false);
  }
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t, /** @type {number} */ p) => /** @type {[number, number]} */ ([Math.ceil(t.length * p * 0.62), Math.ceil(p * 1.35)]));
  for (const { id, text, color, z, up = 0 } of names) { const [cx, y] = px(0, z), cy = y - up, [a, b] = size(text, 14); out.labels.push({ id, text, color, cx, cy, box: { x: cx - a / 2, y: cy - b / 2, w: a, h: b }, ok: true }); }
  if (mode === 'orbit') for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // a picture, not a plot: no axes
  return out;
}
