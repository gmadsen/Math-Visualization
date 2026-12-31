// ABOUTME: The figures of the random matrix theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/eigen-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const mute = { ...START, fill: 'var(--mute)' }, small = { fill: 'var(--mute)', 'font-size': 13 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
const pen = (/** @type {string} */ c, w = 3, dash = '') => ({ stroke: paint(c), 'stroke-width': w, ...(dash ? { 'stroke-dasharray': dash } : {}) });
/** The marks of the x axis below a chart. @param {any} K @param {number[]} xs @param {number} y */
const under = (K, xs, y) => xs.forEach((x) => K.text([x, y], num(x), small, 0, 17));
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6;
const span = (/** @type {number} */ a, /** @type {number} */ b, n = 160) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/**
 * A point that the reader moves in the coordinates of a chart: `move` gets the place, rounded to the steps and kept in the box.
 * @param {any} C @param {{ xs: Pt, ys: Pt, w: number, h: number }} box of the chart @param {string} key @param {string} label @param {Pt} z
 * @param {{ sx?: number, sy?: number, x?: Pt, y?: Pt, color?: string, say: (z: Pt) => string }} o x and y: the range; leave one out to keep that coordinate @param {(z: Pt) => void} move
 */
function handle(C, { xs, ys, w, h }, key, label, z, { sx = 1, sy = 1, x, y, color = 'var(--yellow)', say }, move) {
  const fit = (/** @type {number} */ v, /** @type {Pt | undefined} */ r, /** @type {number} */ s, /** @type {number} */ old) => (r ? Math.max(r[0], Math.min(r[1], Math.round(v / s) * s)) + 0 : old);
  const to = (/** @type {Pt} */ v) => /** @type {Pt} */ ([fit(v[0], x, sx, z[0]), fit(v[1], y, sy, z[1])]);
  const back = (/** @type {Pt} */ p) => /** @type {Pt} */ ([xs[0] + (p[0] / w + 0.5) * (xs[1] - xs[0]), ys[0] + (p[1] / h + 0.5) * (ys[1] - ys[0])]);
  const set = (/** @type {Pt} */ v) => { const u = to(v); if (!near(u[0], z[0]) || !near(u[1], z[1])) move(u); };
  C.plane.drag(key, label, C.at(z), { step: 0.01, color, ok: () => true, say: () => say(z), by: (/** @type {Pt} */ d) => C.at(to([z[0] + sx * d[0], z[1] + sy * d[1]])) }, (/** @type {Pt} */ p) => set(back(p)));
}
/** A slider with its value beside it. @param {any} fig @param {string} id @param {number} start @param {(n: number) => string} say @param {() => void} change */
function slider(fig, id, start, say, change) {
  const s = fig.control(id, start), out = fig.control(`${id}-v`);
  s.addEventListener('input', change);
  return { get: () => +s.value, set: (/** @type {number} */ v) => { s.value = String(v); }, show: () => { out.textContent = say(+s.value); } };
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The first 240 zeros 1/2 + it of the zeta function, by a sign count of Hardy's function. */
export const ZEROS = [14.135,21.022,25.011,30.425,32.935,37.586,40.919,43.327,48.005,49.774,52.97,56.446,59.347,60.832,65.113,67.08,69.546,72.067,75.705,77.145,79.337,82.91,84.735,87.425,88.809,92.492,94.651,95.871,98.831,101.318,103.726,105.447,107.169,111.03,111.875,114.32,116.227,118.791,121.37,122.947,124.257,127.517,129.579,131.088,133.498,134.757,138.116,139.736,141.124,143.112,146.001,147.423,150.054,150.925,153.025,156.113,157.598,158.85,161.189,163.031,165.537,167.184,169.095,169.912,173.412,174.754,176.441,178.377,179.916,182.207,184.874,185.599,187.229,189.416,192.027,193.08,195.265,196.876,198.015,201.265,202.494,204.19,205.395,207.906,209.577,211.691,213.348,214.547,216.17,219.068,220.715,221.431,224.007,224.983,227.421,229.337,231.25,231.987,233.693,236.524,237.77,239.555,241.049,242.823,244.071,247.137,248.102,249.574,251.015,253.07,255.306,256.381,258.61,259.874,260.805,263.574,265.558,266.615,267.922,269.97,271.494,273.46,275.587,276.452,278.251,279.229,282.465,283.211,284.836,286.667,287.912,289.58,291.846,293.558,294.965,295.573,297.979,299.84,301.649,302.697,304.864,305.729,307.219,310.109,311.165,312.428,313.985,315.476,317.735,318.853,321.16,322.145,323.467,324.863,327.444,329.033,329.953,331.474,333.645,334.211,336.842,338.34,339.858,341.042,342.055,344.662,346.348,347.273,349.316,350.408,351.879,353.489,356.018,357.151,357.953,359.744,361.289,363.331,364.736,366.213,367.994,368.968,370.051,373.062,373.865,375.826,376.324,378.437,379.873,381.484,383.444,384.956,385.861,387.223,388.846,391.456,392.245,393.428,395.583,396.382,397.919,399.985,401.839,402.862,404.236,405.134,407.581,408.947,410.514,411.972,413.263,415.019,415.455,418.388,419.861,420.644,422.077,423.717,425.07,427.209,428.128,430.329,431.301,432.139,433.889,436.161,437.582,438.622,439.918,441.683,442.905,444.319,446.861,447.442,449.149,450.127,451.403,453.987,454.975,456.328];
/** The normal distribution function. @param {number} x */
export function below(x) { if (Math.abs(x) > 7) return x > 0 ? 1 : 0; let s = 0, t = x; for (let k = 1; Math.abs(t) > 1e-17 && k < 200; k++) { s += t; t *= (x * x) / (2 * k + 1); } return 0.5 + (Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)) * s; }
/** Random numbers in [0, 1), always the same for one seed. @param {number} seed */
export function dice(seed) { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const normal = (/** @type {() => number} */ r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** The eigenvalues of a real symmetric matrix, in order: first to three diagonals (Householder), then steps of the QL method. @param {Float64Array[]} A is changed */
export function eigen(A) {
  const n = A.length, d = new Float64Array(n), e = new Float64Array(n + 1);
  for (let k = n - 1; k > 0; k--) { // the row k gets only one entry beside the diagonal
    const a = A[k]; let s = 0; for (let i = 0; i < k; i++) s += a[i] * a[i]; const h = Math.sqrt(s); if (h < 1e-300) { e[k] = 0; d[k] = a[k]; continue; }
    const g = a[k - 1] > 0 ? -h : h, c = s - a[k - 1] * g; e[k] = g; a[k - 1] -= g; const p = new Float64Array(k); let q = 0; for (let i = 0; i < k; i++) { const b = A[i]; let v = 0; for (let j = 0; j <= i; j++) v += b[j] * a[j]; for (let j = i + 1; j < k; j++) v += A[j][i] * a[j]; p[i] = v / c; q += p[i] * a[i]; } q /= 2 * c; for (let i = 0; i < k; i++) p[i] -= q * a[i];
    for (let i = 0; i < k; i++) for (let j = 0, b = A[i]; j <= i; j++) b[j] -= a[i] * p[j] + p[i] * a[j]; d[k] = a[k];
  }
  d[0] = A[0][0]; for (let i = 1; i < n; i++) e[i - 1] = e[i]; e[n - 1] = 0;
  for (let l = 0; l < n; l++) for (let it = 0; it < 60; it++) {
    let m = l; while (m < n - 1 && Math.abs(e[m]) > 1e-15 * (Math.abs(d[m]) + Math.abs(d[m + 1]))) m++; if (m === l) break;
    let g = (d[l + 1] - d[l]) / (2 * e[l]), r = Math.hypot(g, 1); g = d[m] - d[l] + e[l] / (g + (g >= 0 ? r : -r)); let s = 1, c = 1, p = 0, i = m - 1;
    for (; i >= l; i--) { const f = s * e[i], b = c * e[i]; r = Math.hypot(f, g); e[i + 1] = r; if (r === 0) { d[i + 1] -= p; e[m] = 0; break; } s = f / r; c = g / r; g = d[i + 1] - p; r = (d[i] - g) * s + 2 * c * b; p = s * r; d[i + 1] = g + p; g = c * r - b; }
    if (r === 0 && i >= l) continue; d[l] -= p; e[l] = g; e[m] = 0;
  }
  return [...d].sort((x, y) => x - y);
}
const draws = { normal, sign: (/** @type {() => number} */ r) => (r() < 0.5 ? -1 : 1), flat: (/** @type {() => number} */ r) => Math.sqrt(12) * (r() - 0.5) };
/** The eigenvalues of an N × N symmetric matrix with independent entries of variance 1, divided by √N. @param {string} kind @param {number} N @param {number} seed */
export function wigner(kind, N, seed) { const r = dice(seed), f = /** @type {any} */ (draws)[kind], A = Array.from({ length: N }, () => new Float64Array(N)); for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) A[i][j] = A[j][i] = f(r) / Math.sqrt(N); return eigen(A); }
export const half = (/** @type {number} */ x) => (Math.abs(x) < 2 ? Math.sqrt(4 - x * x) / (2 * Math.PI) : 0), halfBelow = (/** @type {number} */ x) => (x <= -2 ? 0 : x >= 2 ? 1 : 0.5 + (x * Math.sqrt(4 - x * x)) / (4 * Math.PI) + Math.asin(x / 2) / Math.PI);
/** The largest distance between the share of eigenvalues up to x and the share of the semicircle. @param {number[]} v */
export const miss = (v) => v.reduce((m, x, i) => Math.max(m, Math.abs(halfBelow(x) - i / v.length), Math.abs(halfBelow(x) - (i + 1) / v.length)), 0);
/** The density of the law of Marchenko and Pastur for c = p/n. @param {number} c @param {number} x */
export const noise = (c, x) => { const a = (1 - Math.sqrt(c)) ** 2, b = (1 + Math.sqrt(c)) ** 2; return x > a && x < b ? Math.sqrt((b - x) * (x - a)) / (2 * Math.PI * c * x) : 0; };
/** The eigenvalues of XXᵀ/n for a 60 × n matrix X of independent normal numbers. @param {number} n @param {number} seed */
export function covariance(n, seed) { const p = 60, r = dice(seed * 1000 + n), X = Array.from({ length: p }, () => Float64Array.from({ length: n }, () => normal(r))); return eigen(X.map((a) => Float64Array.from(X, (b) => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * b[i]; return s / n; }))).map((x) => (Math.abs(x) < 1e-9 ? 0 : x)); }
/** The laws of Tracy and Widom for complex and for real matrices on a grid from −6 to 4, from the equation q″ = xq + 2q³ with q close to the Airy function. */
export const LARGEST = (() => {
  const h = 0.005, X = [], Q = []; let x = 6, q = 9.947694360252889e-6, p = -2.476520039703206e-5; const f = (/** @type {number} */ s, /** @type {number} */ y) => s * y + 2 * y ** 3;
  while (x > -6.0001) { X.push(x); Q.push(q); const a1 = p, b1 = f(x, q), a2 = p - (h / 2) * b1, b2 = f(x - h / 2, q - (h / 2) * a1), a3 = p - (h / 2) * b2, b3 = f(x - h / 2, q - (h / 2) * a2), a4 = p - h * b3, b4 = f(x - h, q - h * a3); q -= (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4); p -= (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4); x -= h; if (x < -5) { q = Math.sqrt(-x / 2) * (1 + 1 / (8 * x ** 3)); } }
  let I = 0, J = 0, K = 0; const xs = [], real = [], complex = []; for (let i = 0; i < X.length; i++) { if (i) { const u = (Q[i] ** 2 + Q[i - 1] ** 2) / 2; K += h * J + (h * h * u) / 2; J += h * u; I += (h * (Q[i] + Q[i - 1])) / 2; } if (i % 10 === 0) { xs.unshift(X[i]); complex.unshift(Math.exp(-K)); real.unshift(Math.exp(-(I + K) / 2)); } }
  const law = (/** @type {number[]} */ F, /** @type {number} */ m, /** @type {number} */ v) => { const at = (/** @type {number} */ s) => { if (s <= xs[0]) return F[0]; if (s >= 6) return 1; const i = Math.min(xs.length - 2, Math.floor((s - xs[0]) / 0.05)), w = (s - xs[i]) / (xs[i + 1] - xs[i]); return F[i] + w * (F[i + 1] - F[i]); }; return { below: at, density: (/** @type {number} */ s) => (at(s + 0.05) - at(s - 0.05)) / 0.1, mean: m, sd: Math.sqrt(v) }; };
  return { complex: law(complex, -1.7711, 0.8132), real: law(real, -1.2065, 1.6078) };
})();
/** A random order of 1 to n. @param {number} n @param {number} seed */
export function shuffle(n, seed) { const r = dice(seed), v = Array.from({ length: n }, (_, i) => i + 1); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; }
/** The length of a longest increasing chain. @param {number[]} v */
export const longest = (v) => { /** @type {number[]} */ const L = []; v.forEach((x, i) => { L[i] = 1 + Math.max(0, ...v.slice(0, i).map((y, j) => (y < x ? L[j] : 0))); }); return Math.max(0, ...L); };
/** The eigenvalues of A + B, where both have half of their eigenvalues 1 and half −1: B is turned by chance, or only its diagonal entries are mixed. @param {string} kind @param {number} N @param {number} seed */
export function added(kind, N, seed) {
  const r = dice(seed * 100 + N); if (kind === 'mixed') return shuffle(N, seed * 100 + N).map((k, i) => (i < N / 2 ? 1 : -1) + (k <= N / 2 ? 1 : -1)).sort((x, y) => x - y);
  /** @type {Float64Array[]} */ const U = []; for (let i = 0; i < N / 2; i++) { const u = Float64Array.from({ length: N }, () => normal(r)); for (let k = 0; k < 2; k++) for (const w of U) { let s = 0; for (let j = 0; j < N; j++) s += u[j] * w[j]; for (let j = 0; j < N; j++) u[j] -= s * w[j]; } const l = Math.hypot(...u); U.push(u.map((x) => x / l)); }
  return eigen(Array.from({ length: N }, (_, i) => Float64Array.from({ length: N }, (_, j) => { let s = 0; for (const u of U) s += u[i] * u[j]; return 2 * s - (i === j ? 1 - (i < N / 2 ? 1 : -1) : 0); })));
}
/** The densities of the gap between neighbours with mean 1: independent points and the formulas of Wigner for 2 × 2 matrices; and the share of gaps up to s. */
export const GAPS = {
  0: { density: (/** @type {number} */ s) => Math.exp(-s), below: (/** @type {number} */ s) => 1 - Math.exp(-s) },
  1: { density: (/** @type {number} */ s) => ((Math.PI * s) / 2) * Math.exp((-Math.PI * s * s) / 4), below: (/** @type {number} */ s) => 1 - Math.exp((-Math.PI * s * s) / 4) },
  2: { density: (/** @type {number} */ s) => ((32 * s * s) / Math.PI ** 2) * Math.exp((-4 * s * s) / Math.PI), below: (/** @type {number} */ s) => 2 * below(s * Math.sqrt(8 / Math.PI)) - 1 - ((4 * s) / Math.PI) * Math.exp((-4 * s * s) / Math.PI) },
};
/** 200 gaps between neighbouring eigenvalues from the middle of ten 40 × 40 matrices, or between independent points, divided by their mean. @param {string} kind @param {number} seed */
export function gapsOf(kind, seed) { const g = []; if (kind === 'free') { const r = dice(seed * 77); for (let i = 0; i < 200; i++) g.push(-Math.log(1 - r())); } else for (let k = 0; k < 10; k++) { const v = wigner(kind, 40, seed * 50 + k); for (let i = 10; i < 30; i++) g.push(v[i] - v[i - 1]); } const m = g.reduce((s, x) => s + x, 0) / g.length; return g.map((x) => x / m); }
/** Points on a line with the mean gap 1: zeros of zeta, eigenvalues of complex random matrices, independent points. @type {Record<string, () => number[]>} */
export const LINES = {
  zeta: () => ZEROS.map((t) => (t / (2 * Math.PI)) * Math.log(t / (2 * Math.PI * Math.E)) + 7 / 8),
  matrix: () => { const out = []; for (let k = 0; k < 6; k++) { const N = 60, r = dice(900 + k), A = Array.from({ length: 2 * N }, () => new Float64Array(2 * N)); for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { const c = 1 / Math.sqrt(2 * N), x = normal(r) * (i === j ? Math.SQRT2 : 1) * c, y = i === j ? 0 : normal(r) * c; A[i][j] = A[j][i] = A[N + i][N + j] = A[N + j][N + i] = x; A[N + i][j] = A[j][N + i] = y; A[N + j][i] = A[i][N + j] = -y; } const v = eigen(A).filter((_, i) => i % 2 === 0).map((x) => N * halfBelow(x)).slice(9, 50), b = out[out.length - 1] ?? 0; for (let i = 1; i < v.length; i++) out.push(b + v[i] - v[0]); } return out; },
  free: () => { const r = dice(31), out = []; let x = 0; for (let i = 0; i < 240; i++) out.push((x += -Math.log(1 - r()))); return out; },
};

const D3 = { w: 250, h: 240 };
/** Bars whose area is the share of the values. @param {any} C @param {number[]} v @param {Pt} xs @param {number} n @param {string} fill @param {number} top */
function bars(C, v, [a, b], n, fill, top) { const c = Array(n).fill(0), w = (b - a) / n; for (const x of v) { const i = Math.floor((x - a) / w); if (i >= 0 && i < n) c[i]++; } c.forEach((k, i) => { if (k) C.plane.path(corners(a + w * (i + 0.06), 0, 0.88 * w, Math.min(top, k / (v.length * w))).map(C.at), { close: 1, stroke: 'none', fill }); }); }
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // The distance of two eigenvalues.
  pair: {
    height: 300,
    desc: 'The symmetric 2 × 2 matrix with the rows (x, y) and (y, −x). Its eigenvalues are plus and minus the distance of the point (x, y) from 0. They are equal only at the point 0 itself. The rings show the points with the same gap.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3.2, 3.2]), ys: /** @type {Pt} */ ([-3.2, 3.2]), w: 240, h: 240 }, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys); let z = /** @type {Pt} */ ([1, 1]); const change = () => { goals.update(); draw(); }, gap = () => 2 * Math.hypot(...z), ring = (/** @type {number} */ r) => span(0, 2 * Math.PI, 90).map((t) => /** @type {Pt} */ ([r * Math.cos(t), r * Math.sin(t)]));
      function draw() {
        fig.clear(); C.frame([-2, 0, 2], [-2, 0, 2]); under(C, [-2, 0, 2], -3.2); for (const r of [1, 2, 3]) C.line(ring(r), pen('mute', 1, '4 4')); C.line([[0, 0], z], pen('blue', 2.5)); handle(C, D, 'z', 'the matrix', z, { sx: 0.1, sy: 0.1, x: [-3, 3], y: [-3, 3], say: () => `x ${num(z[0])}, y ${num(z[1])}` }, (p) => { z = [+p[0].toFixed(1) + 0, +p[1].toFixed(1) + 0]; change(); });
        const l = lines(fig, 312), g = gap() / 2; l(46, 'the matrix has the rows', START); l(70, `(${num(z[0])}, ${num(z[1])}) and (${num(z[1])}, ${num(-z[0])})`, bold('yellow')); l(108, `eigenvalues: ${num(g, 3)} and ${num(-g, 3)}`, bold('blue')); l(132, `gap: ${num(gap(), 3)}`, bold('blue')); l(212, 'rings: the gap is 2, 4 or 6', mute); l(236, 'across x, up y', mute);
      }
      const setup = () => { z = [1, 1]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a matrix with the gap $4$ in which $x$ and $y$ are not $0$.', setup, check: () => (near(z[0], 0) || near(z[1], 0) ? 'one of the two numbers is $0$.' : near(gap(), 4) || `the gap is $${num(gap(), 3)}$.`), hint: 'The point must have the distance $2$ from $0$. Think of the triangle with the sides $3$, $4$ and $5$.', why: 'For example $x=1.2$ and $y=1.6$. All matrices with the gap $4$ lie on a circle.' },
          { goal: 'Find a matrix with two equal eigenvalues.', setup, check: () => near(gap(), 0) || `the gap is $${num(gap(), 3)}$.`, hint: 'The gap is twice the distance from $0$.', why: 'There is only one such point. If you throw a dart at the plane, you do not hit it, and even a small neighbourhood is rarely hit. This is why eigenvalues seem to push each other away.' },
          { goal: 'Take $y=1$, and make the gap smaller than $2$.', setup, impossible: true, check: () => (!near(z[1], 1) ? 'set $y=1$.' : `the gap is $${num(gap(), 3)}$.`), why: 'The gap is $2\\sqrt{x^2+y^2}\\ge2|y|$. If you move one number only, the eigenvalues come close and then turn away.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How often are two eigenvalues close?
  surmise: {
    height: 300,
    desc: 'The density of the gap between neighbours, with the mean gap 1: for independent points, for real symmetric and for complex Hermitian 2 × 2 matrices. For the matrices small gaps are rare.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.12, 3.1]), ys: /** @type {Pt} */ ([-0.05, 1.08]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let b = 0, s = 0.5; const change = () => { goals.update(); draw(); }, a = fig.choice('su-b', () => b, (/** @type {string} */ v) => { b = +v; change(); }), G = () => /** @type {any} */ (GAPS)[b];
      function draw() {
        a(); fig.clear(); C.frame([0, 1, 2, 3], [0]); under(C, [0, 1, 2, 3], -0.05); const f = G().density; if (s > 0) C.plane.path([[0, 0], ...span(0, s, 120).map((x) => [x, f(x)]), [s, 0]].map((z) => C.at(/** @type {Pt} */ (z))), { close: 1, stroke: 'none', fill: wash('blue', 40) }); C.line(span(0, 3.1, 200).map((x) => [x, f(x)]), pen('blue', 3)); handle(C, D, 's', 'the gap s', [s, 0], { sx: 0.05, x: [0, 3], say: () => `gap ${num(s)}` }, (z) => { s = +z[0].toFixed(2) + 0; change(); });
        const l = lines(fig, 312); l(46, b === 0 ? 'independent points' : b === 1 ? 'real symmetric matrices' : 'complex Hermitian matrices', BOLD); l(80, `gap s = ${num(s)}`, bold('yellow')); l(114, `smaller gaps: ${num(100 * G().below(s), 1)} %`, bold('blue')); l(138, `larger gaps: ${num(100 * (1 - G().below(s)), 1)} %`, START); l(212, 'the mean gap is 1', mute); l(236, 'across: the gap', mute);
      }
      const setup = () => { b = 0; s = 0.5; };
      const goals = fig.goals({
        state: () => [b, s],
        targets: [
          { goal: 'For independent points, find $s$ such that about half of the gaps are smaller (between $49\\,\\%$ and $52\\,\\%$).', setup, check: () => (b !== 0 ? 'take independent points.' : (G().below(s) >= 0.49 && G().below(s) <= 0.52) || `it is $${num(100 * G().below(s), 1)}\\,\\%$.`), hint: 'It is less than the mean gap.', why: 'The number is $\\ln2\\approx0.69$. Independent points have many small gaps and a few very large ones.' },
          { goal: 'Take $s=0.5$, and choose the kind with less than $12\\,\\%$ smaller gaps.', setup, check: () => (!near(s, 0.5) ? 'set $s=0.5$.' : G().below(s) < 0.12 || `it is $${num(100 * G().below(s), 1)}\\,\\%$.`), hint: 'Which density starts most slowly?', why: 'The density begins like $s^2$ for complex matrices, like $s$ for real ones, and with $1$ for independent points.' },
          { goal: 'Find a kind of matrices for which more than $20\\,\\%$ of the gaps are smaller than $0.25$.', setup, impossible: true, check: () => (b === 0 ? 'these are independent points, not matrices.' : !near(s, 0.25) ? 'set $s=0.25$.' : `it is $${num(100 * G().below(s), 1)}\\,\\%$.`), why: 'It is $4.8\\,\\%$ for real and $1.6\\,\\%$ for complex matrices, but $22\\,\\%$ for independent points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The semicircle.
  semi: {
    height: 300,
    desc: 'The eigenvalues of a random symmetric N × N matrix, divided by √N, as bars, and the semicircle law as a curve. For large N the bars fill the curve, whatever the distribution of the entries is.',
    draw(fig) {
      const NS = [2, 5, 10, 20, 50, 100, 150], C = chart(fig, 150, 137, 250, 240, [-3.1, 3.1], [-0.02, 0.62]); let k = 'normal', seed = 1, key = '', V = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, a = fig.choice('se-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'se-n', 2, (v) => `N = ${NS[v]}`, change), N = () => NS[s.get()]; fig.press('se-go', () => { seed = (seed % 40) + 1; change(); }); const now = () => { const q = `${k} ${N()} ${seed}`; if (q !== key) { key = q; V = wigner(k, N(), seed); } return V; }, big = () => Math.max(...now()), low = () => Math.min(...now());
      function draw() {
        a(); s.show(); fig.clear(); C.frame([-2, -1, 0, 1, 2], [0]); under(C, [-2, -1, 0, 1, 2], -0.02); bars(C, now(), [-3, 3], 24, wash('blue', 60), 0.6); C.line(span(-2, 2, 200).map((x) => [x, half(x)]), pen('yellow', 3)); for (const x of now()) if (N() <= 20 && Math.abs(x) < 3.05) C.line([[x, 0], [x, 0.03]], pen('ink', 2));
        const l = lines(fig, 312); l(46, `one ${N()} × ${N()} matrix`, BOLD); l(80, `smallest eigenvalue: ${num(low())}`, bold('blue')); l(104, `largest eigenvalue: ${num(big())}`, bold('blue')); l(138, 'largest error of the share', START); l(160, `of eigenvalues: ${num(miss(now()), 3)}`, bold('yellow')); l(188, 'bars that are too high end at 0.6', mute); l(212, 'all are divided by √N', mute); l(236, 'yellow: the semicircle law', mute);
      }
      const setup = () => { k = 'normal'; seed = 1; s.set(2); };
      const goals = fig.goals({
        state: () => [k, N(), seed],
        targets: [
          { goal: 'Make the error of the share smaller than $0.03$.', setup, check: () => miss(now()) < 0.03 || `it is $${num(miss(now()), 3)}$.`, hint: 'Does it help to take a new matrix, or a larger one?', why: 'New matrices of the same size change the error a little. Larger matrices make it small in almost every case: a single large matrix already shows the whole law.' },
          { goal: 'Find a matrix whose largest eigenvalue (divided by $\\sqrt N$) is larger than $2$.', setup, check: () => big() > 2 || `it is $${num(big())}$.`, hint: 'The semicircle ends at $2$, but this edge is not sharp. Try several matrices.', why: 'This happens for about one matrix in six, or for fewer. For large $N$ the largest eigenvalue is above $2$ only by a tiny amount.' },
          { goal: 'Take the entries $\\pm1$, and find a matrix with all eigenvalues (divided by $\\sqrt N$) between $-0.9$ and $0.9$.', setup, impossible: true, check: () => (k !== 'sign' ? 'take the entries $\\pm1$.' : `they lie between $${num(low())}$ and $${num(big())}$.`), why: 'The squares of the eigenvalues have the sum $\\frac1N\\sum_{i,j}H_{ij}^2=N$. So the mean of the squares is $1$, and some eigenvalue has at least the size $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The covariance matrix of noise.
  data: {
    height: 300,
    desc: 'The eigenvalues of the covariance matrix of n samples of 60 independent quantities, all with the variance 1. All true eigenvalues are 1, but the computed ones spread over an interval that depends on c = 60/n.',
    draw(fig) {
      const NS = [1200, 600, 240, 120, 80, 60, 40, 30], one = { plane: (/** @type {any[]} */ ...p) => (plane ??= fig.plane(...p)) }; /** @type {any} */ let plane; let seed = 1, key = '', V = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, s = slider(fig, 'da-n', 1, (v) => `n = ${NS[v]}`, change), n = () => NS[s.get()], c = () => 60 / n(), A = () => (1 - Math.sqrt(c())) ** 2, B = () => (1 + Math.sqrt(c())) ** 2; fig.press('da-go', () => { seed = (seed % 40) + 1; change(); }); const now = () => { const q = `${n()} ${seed}`; if (q !== key) { key = q; V = covariance(n(), seed); } return V; };
      function draw() {
        s.show(); fig.clear(); const wide = B() > 3.2 ? 6.6 : 3.3, top = wide > 4 ? 1 : 2, C = chart(one, 150, 137, 250, 240, [-0.03 * wide, wide], [-0.03 * top, 1.03 * top]), xs = wide > 4 ? [0, 2, 4, 6] : [0, 1, 2, 3], zero = now().filter((x) => x === 0).length; C.frame(xs, [0]); under(C, xs, -0.03 * top); bars(C, now().map((x) => (x === 0 ? 1e-9 : x)), [0, wide], 33, wash('blue', 60), top); C.line([[1, 0], [1, top]], pen('green', 2, '5 4')); C.line(span(A(), B(), 300).map((x) => [x, Math.min(top, noise(c(), Math.max(x, 1e-6)))]), pen('yellow', 3));
        const l = lines(fig, 312); l(46, `60 quantities, ${n()} samples`, BOLD); l(70, `c = 60/${n()} = ${num(c(), 3)}`, START); l(104, `the law: from ${num(A())} to ${num(B())}`, bold('yellow')); l(128, `computed: ${num(Math.min(...now()))} to ${num(Math.max(...now()))}`, bold('blue')); l(162, zero ? `${zero} of 60 eigenvalues are 0` : 'no eigenvalue is 0', START); l(212, 'green: the true value 1', mute); l(236, `bars that are too high end at ${top}`, mute);
      }
      const setup = () => { seed = 1; s.set(1); };
      const goals = fig.goals({
        state: () => [n(), seed],
        targets: [
          { goal: 'Find a number $n$ of samples for which the law goes from $0.25$ to $2.25$.', setup, check: () => (near(A(), 0.25) && near(B(), 2.25)) || `it goes from $${num(A())}$ to $${num(B())}$.`, hint: 'We need $1-\\sqrt c=0.5$.', why: 'With $c=\\frac14$ we have four times as many samples as quantities. This looks like a lot, but some eigenvalues are wrong by a factor of $2$ and more.' },
          { goal: 'Find a number $n$ for which exactly half of the eigenvalues are $0$.', setup, check: () => now().filter((x) => x === 0).length === 30 || `now $${now().filter((x) => x === 0).length}$ of $60$ are $0$.`, hint: 'The matrix $XX^T$ has at most the rank $n$.', why: 'With $n=30$ samples the rank is at most $30$. So $30$ of the $60$ eigenvalues are $0$, although all true ones are $1$.' },
          { goal: 'Find a number $n$ for which both ends of the law are closer to $1$ than $0.2$.', setup, impossible: true, check: () => `the law goes from $${num(A())}$ to $${num(B())}$.`, why: 'The upper end is $1+2\\sqrt c+c$. For $1.2$ one needs $c\\le0.009$, so more than $6000$ samples. The slider ends at $1200$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The largest eigenvalue.
  edge: {
    height: 300,
    desc: 'The density of the largest eigenvalue, measured from the edge of the semicircle in its natural unit (Tracy and Widom), and the normal density with the same mean and variance. The true density is not symmetric: its right side is higher far out, its left side lower.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-5.7, 3.7]), ys: /** @type {Pt} */ ([-0.02, 0.5]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 'complex', s = 0; const change = () => { goals.update(); draw(); }, a = fig.choice('ed-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), L = () => /** @type {any} */ (LARGEST)[k], up = () => 1 - L().below(s), bell = () => 1 - below((s - L().mean) / L().sd), pct = (/** @type {number} */ p) => (p < 5e-5 ? 'under 0.01 %' : `${num(100 * p, 2)} %`);
      function draw() {
        a(); fig.clear(); C.frame([-4, -2, 0, 2], [0]); under(C, [-4, -2, 0, 2], -0.02); const f = L().density, m = L().mean, d = L().sd; if (s < 3.6) C.plane.path([[s, 0], ...span(s, 3.7, 120).map((x) => [x, f(x)]), [3.7, 0]].map((z) => C.at(/** @type {Pt} */ (z))), { close: 1, stroke: 'none', fill: wash('blue', 40) }); C.line(span(-5.7, 3.7, 200).map((x) => [x, Math.exp(-(((x - m) / d) ** 2) / 2) / (d * Math.sqrt(2 * Math.PI))]), pen('mute', 2, '6 4')); C.line(span(-5.7, 3.7, 200).map((x) => [x, f(x)]), pen('blue', 3)); handle(C, D, 's', 'the place s', [s, 0], { sx: 0.1, x: [-5, 3], say: () => `s = ${num(s)}` }, (z) => { s = +z[0].toFixed(1) + 0; change(); });
        const l = lines(fig, 312); l(46, k === 'complex' ? 'complex Hermitian matrices' : 'real symmetric matrices', BOLD); l(80, `s = ${num(s)}`, bold('yellow')); l(114, `right of s: ${pct(up())}`, bold('blue')); l(138, `normal density: ${pct(bell())}`, START); l(172, `left of s: ${pct(1 - up())}`, START); l(212, '0: the edge of the semicircle', mute); l(236, 'dashed: the normal density', mute);
      }
      const setup = () => { k = 'complex'; s = 0; };
      const goals = fig.goals({
        state: () => [k, s],
        targets: [
          { goal: 'Find $s$ such that the largest eigenvalue lies to the right with about the probability $\\frac12$ (between $48\\,\\%$ and $52\\,\\%$).', setup, check: () => Math.abs(up() - 0.5) <= 0.02 || `it is $${num(100 * up(), 1)}\\,\\%$.`, hint: 'Go to the left of the edge.', why: 'The largest eigenvalue usually stays a little inside the edge. There the semicircle has only a share of about $\\frac1N$ left, just enough for one of them.' },
          { goal: 'Find $s$ such that the probability to be right of $s$ is at least twice as large as for the normal density.', setup, check: () => up() >= 2 * bell() || `the two are $${num(100 * up(), 2)}\\,\\%$ and $${num(100 * bell(), 2)}\\,\\%$.`, hint: 'Go far to the right.', why: 'On the right the density falls like $e^{-\\frac23\\beta s^{3/2}}$, more slowly than a normal one. On the left it falls like $e^{-\\frac\\beta{24}|s|^3}$, faster.' },
          { goal: 'Set $s=0$, and make the probability to be right of it larger than $\\frac12$.', setup, impossible: true, check: () => (!near(s, 0) ? 'set $s=0$.' : `it is $${num(100 * up(), 1)}\\,\\%$.`), why: 'It is $3\\,\\%$ for complex and $17\\,\\%$ for real matrices.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Increasing chains.
  climb: {
    height: 300,
    desc: 'Fourteen points, one in each row and each column, in a random order. The reader marks points that go up from left to right. The longest such chain is close to twice the square root of the number of points for large numbers.',
    draw(fig) {
      const n = 14, C = chart(fig, 150, 137, 240, 240, [0.2, 14.8], [0.2, 14.8]); let seed = 1, on = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }; fig.press('cl-go', () => { seed = (seed % 40) + 1; on = []; change(); }); const v = () => shuffle(n, seed), ok = () => { const w = v(); return on.every((i, k) => !k || w[on[k - 1]] < w[i]); }, best = () => longest(v());
      function draw() {
        fig.clear(); C.frame([], []); const w = v(), good = ok(); if (on.length > 1) C.line(on.map((i) => /** @type {Pt} */ ([i + 1, w[i]])), pen(good ? 'yellow' : 'pink', 3)); w.forEach((y, i) => { const m = on.includes(i); C.dot([i + 1, y], m ? 7 : 5.5, paint(m ? (good ? 'yellow' : 'pink') : 'blue')); C.plane.tap(`p${i}`, `point ${i + 1} with the height ${y}`, m, corners(i + 0.45, y - 0.55, 1.1, 1.1).map(C.at), () => { on = m ? on.filter((j) => j !== i) : [...on, i].sort((a, b) => a - b); change(); }); });
        const l = lines(fig, 312); l(46, `marked points: ${on.length}`, BOLD); l(80, on.length < 2 ? 'click points to mark them' : good ? 'the chain goes up' : 'the chain also goes down', on.length < 2 ? START : bold(good ? 'yellow' : 'pink')); l(114, good && on.length === best() ? 'no chain is longer' : ' ', bold('yellow')); l(148, `2√14 = ${num(2 * Math.sqrt(14))}`, START); l(212, 'one point in each row', mute); l(236, 'and in each column', mute);
      }
      const setup = () => { seed = 1; on = []; };
      const goals = fig.goals({
        state: () => [seed, on.join()],
        targets: [
          { goal: 'Mark a chain of four points that goes up from left to right.', setup, check: () => (!ok() ? 'the chain also goes down.' : on.length >= 4 || `it has $${on.length}$ ${on.length === 1 ? 'point' : 'points'}.`), hint: 'Start low on the left.', why: 'Among $14$ points there is always a chain of at least four that goes up, or one that goes down. We prove this below.' },
          { goal: 'Find a longest chain that goes up.', setup, check: () => (!ok() ? 'the chain also goes down.' : on.length === best() || 'there is a longer one.'), hint: 'Do not use up the height too early: each step should go up only a little.', why: 'For $n$ points in random order the longest chain has about $2\\sqrt n$ points, if $n$ is large. For small $n$ it is a little shorter.' },
          { goal: 'Find a chain that goes up and has more than $9$ points in one of the orders.', setup, impossible: true, check: () => (!ok() ? 'the chain also goes down.' : `it has $${on.length}$ ${on.length === 1 ? 'point' : 'points'}.`), why: 'In the $40$ orders of this figure no chain is so long. In general it is possible, but very improbable: a chain of $10$ points has at most the probability $\\frac1{10!}\\binom{14}{10}\\approx0.0003$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The eigenvalues of a sum.
  free: {
    height: 300,
    desc: 'The eigenvalues of A + B, where A and B both have half of their eigenvalues 1 and half −1. If both are diagonal, the sum has only the eigenvalues −2, 0 and 2. If B is turned by chance, the eigenvalues spread over the whole interval from −2 to 2.',
    draw(fig) {
      const NS = [2, 4, 10, 30, 80], C = chart(fig, 150, 137, 250, 240, [-2.5, 2.5], [-0.03, 1.55]); let k = 'mixed', seed = 1, key = '', V = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, a = fig.choice('fr-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'fr-n', 2, (v) => `N = ${NS[v]}`, change), N = () => NS[s.get()]; fig.press('fr-go', () => { seed = (seed % 40) + 1; change(); }); const now = () => { const q = `${k} ${N()} ${seed}`; if (q !== key) { key = q; V = added(k, N(), seed); } return V; }, kinds = () => new Set(now().map((x) => x.toFixed(6))).size, hole = () => now().reduce((m, x, i, v) => Math.max(m, i ? x - v[i - 1] : 0), 0);
      function draw() {
        a(); s.show(); fig.clear(); C.frame([-2, -1, 0, 1, 2], [0]); under(C, [-2, -1, 0, 1, 2], -0.03); bars(C, now(), [-2.1, 2.1], 21, wash('blue', 60), 1.5); if (k === 'turned') C.line(span(-1.99, 1.99, 300).map((x) => [x, Math.min(1.5, 1 / (Math.PI * Math.sqrt(4 - x * x)))]), pen('yellow', 3));
        const l = lines(fig, 312); l(46, k === 'mixed' ? 'B has the same directions as A' : 'B is turned by chance', BOLD); l(80, `${kinds()} different ${kinds() === 1 ? 'eigenvalue' : 'eigenvalues'}`, bold('blue')); l(104, `largest hole between them: ${num(hole())}`, START); l(138, `largest eigenvalue: ${num(Math.max(...now()))}`, START); l(212, 'bars that are too high end at 1.5', mute); l(236, k === 'turned' ? 'yellow: the limit for large N' : 'A and B are diagonal here', mute);
      }
      const setup = () => { k = 'mixed'; seed = 1; s.set(2); };
      const goals = fig.goals({
        state: () => [k, N(), seed],
        targets: [
          { goal: 'Fill the interval: make the largest hole between neighbouring eigenvalues smaller than $0.3$.', setup, check: () => (hole() >= 0.3 ? `it is $${num(hole())}$.` : (k === 'turned' && N() >= 30) || 'this case has only a few eigenvalues. Take $B$ turned by chance and a larger $N$.'), hint: 'Turn $B$, and take a large matrix.', why: 'Both matrices have only the eigenvalues $1$ and $-1$. But the directions do not fit together, so the sum gets eigenvalues everywhere between $-2$ and $2$.' },
          { goal: 'Take $N=80$, and find a sum with exactly three different eigenvalues.', setup, check: () => (N() !== 80 ? 'take $N=80$.' : kinds() === 3 || `it has $${kinds()}$.`), hint: 'What if both matrices are diagonal?', why: 'If $A$ and $B$ have the same eigenvectors, each eigenvalue of the sum is $1+1$, $1-1$ or $-1-1$.' },
          { goal: 'Find a sum with an eigenvalue larger than $2$.', setup, impossible: true, check: () => `the largest one is $${num(Math.max(...now()), 3)}$.`, why: 'For a vector $x$ of length $1$ we have $\\langle Ax,x\\rangle\\le1$ and $\\langle Bx,x\\rangle\\le1$. So $\\langle(A+B)x,x\\rangle\\le2$, however $B$ is turned.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Gaps for different entries.
  gaps: {
    height: 300,
    desc: 'The gaps between 200 pairs of neighbouring eigenvalues from the middle of ten symmetric matrices of size 40, for three kinds of entries, beside the curve for 2 × 2 matrices; and the gaps between independent points.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.1, 3.6], [-0.03, 1.15]); let k = 'free', seed = 1, key = '', V = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, a = fig.choice('ga-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); fig.press('ga-go', () => { seed = (seed % 30) + 1; change(); }); const now = () => { const q = `${k} ${seed}`; if (q !== key) { key = q; V = gapsOf(k, seed); } return V; }, small = () => now().filter((x) => x < 0.25).length / 200, NAME = { free: 'independent points', normal: 'matrices with normal entries', sign: 'matrices with the entries ±1', flat: 'matrices with uniform entries' };
      function draw() {
        a(); fig.clear(); C.frame([0, 1, 2, 3], [0]); under(C, [0, 1, 2, 3], -0.03); const v = now(), out = v.filter((x) => x >= 3.5).length; bars(C, v, [0, 3.5], 14, wash('blue', 60), 1.1); C.line(span(0, 3.6, 200).map((x) => [x, GAPS[0].density(x)]), pen('mute', 2, '6 4')); C.line(span(0, 3.6, 200).map((x) => [x, GAPS[1].density(x)]), pen('yellow', 3));
        const l = lines(fig, 312); l(46, /** @type {any} */ (NAME)[k], BOLD); l(80, `gaps below 0.25: ${num(100 * small(), 1)} %`, bold('blue')); l(104, `largest gap: ${num(Math.max(...v))}`, START); if (out) l(128, `${out} ${out === 1 ? 'gap is' : 'gaps are'} outside`, START); l(172, 'dashed: independent points', mute); l(196, 'yellow: 2 × 2 real matrices', bold('yellow')); l(236, 'the mean gap is 1', mute);
      }
      const setup = () => { k = 'free'; seed = 1; };
      const goals = fig.goals({
        state: () => [k, seed],
        targets: [
          { goal: 'Find matrices with less than $6\\,\\%$ of the gaps below $0.25$.', setup, check: () => (k === 'free' ? 'these are independent points.' : small() < 0.06 || `it is $${num(100 * small(), 1)}\\,\\%$.`), hint: 'Try the three kinds of matrices, perhaps several times.', why: 'All three kinds follow the same curve. If you hide the title, you cannot tell which entries were used.' },
          { goal: 'Find a case with a largest gap of more than $4.5$ times the mean.', setup: () => { k = 'normal'; seed = 1; }, check: () => Math.max(...now()) > 4.5 || `it is $${num(Math.max(...now()))}$.`, hint: 'Which points do not care about their neighbours?', why: 'Independent points form groups and leave large holes. Among $200$ gaps the largest is usually above $5$. Eigenvalues stand much more regularly.' },
          { goal: 'Find matrices for which the largest of the $200$ gaps is more than $4.5$ times the mean.', setup, impossible: true, check: () => (k === 'free' ? 'these are independent points.' : `it is $${num(Math.max(...now()))}$.`), why: 'It does not happen in this figure, and it is extremely improbable: by the yellow curve one gap is so large with the probability $e^{-\\frac\\pi4\\cdot4.5^2}\\approx10^{-7}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Zeros of zeta.
  zeros: {
    height: 300,
    desc: 'Forty neighbouring points on four lines, scaled to the mean gap 1: zeros of the zeta function, eigenvalues of complex random matrices, or independent points. The zeros and the eigenvalues look alike, the independent points form groups.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.3, 10.3], [0, 4]); let k = 'free'; const change = () => { goals.update(); draw(); }, a = fig.choice('ze-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'ze-n', 0, (v) => `from number ${10 * v + 1} on`, change); /** @type {Record<string, number[]>} */ const kept = {}; const now = () => { const v = (kept[k] ??= LINES[k]()), i = 10 * s.get(); return v.slice(i, i + 40); }, G = () => now().slice(1).map((x, i) => x - now()[i]);
      function draw() {
        a(); s.show(); fig.clear(); C.frame([], []); const v = now(), g = G(), m = g.indexOf(Math.min(...g)), size = Math.max(40, v[39] - v[0]) / 4; for (let r = 0; r < 4; r++) C.line([[0, 3.35 - r], [10, 3.35 - r]], pen('mute', 1)); v.forEach((x, i) => { const y = x - v[0], r = Math.min(3, Math.floor(y / size + 1e-12)), u = (10 * (y - r * size)) / size; C.line([[u, 3.1 - r], [u, 3.6 - r]], pen(i === m || i === m + 1 ? 'yellow' : 'blue', 2.5)); });
        const l = lines(fig, 312); l(46, k === 'zeta' ? 'zeros of the zeta function' : k === 'matrix' ? 'eigenvalues, complex matrices' : 'independent points', BOLD); l(80, `smallest gap: ${num(Math.min(...g))}`, bold('yellow')); l(104, `largest gap: ${num(Math.max(...g))}`, START); l(128, `gaps below 0.5: ${g.filter((x) => x < 0.5).length} of 39`, bold('blue')); if (k === 'zeta') l(162, `up to the height t = ${num(ZEROS[10 * s.get() + 39], 1)}`, START); l(212, 'one line after the other', mute); l(236, 'the mean gap is about 1', mute);
      }
      const setup = () => { k = 'free'; s.set(0); };
      const goals = fig.goals({
        state: () => [k, s.get()],
        targets: [
          { goal: 'Find a piece of the zeros of zeta with a gap smaller than $0.3$.', setup, check: () => (k !== 'zeta' ? 'take the zeros of zeta.' : Math.min(...G()) < 0.3 || `the smallest gap is $${num(Math.min(...G()))}$.`), hint: 'Move the slider to the right.', why: 'Zeros number $212$ and $213$ lie close together, at $t\\approx415.0$ and $415.5$. Small gaps exist, but they are rare.' },
          { goal: 'Find a piece of the zeros of zeta in which at most one of the $39$ gaps is smaller than $0.5$.', setup, check: () => (k !== 'zeta' ? 'take the zeros of zeta.' : G().filter((x) => x < 0.5).length <= 1 || `there are $${G().filter((x) => x < 0.5).length}$.`), hint: 'Look at the first zeros.', why: 'For independent points one expects about $15$ such gaps, for eigenvalues of complex matrices about $4$. The first zeros are even more regular. High up they follow the matrices better and better.' },
          { goal: 'Find a piece of the zeros of zeta in which two zeros are equal.', setup, impossible: true, check: () => (k !== 'zeta' ? 'take the zeros of zeta.' : `the smallest gap is $${num(Math.min(...G()))}$.`), why: 'All known zeros are simple, and nobody knows a proof that this is always so. Among the $240$ zeros of the figure the smallest gap is $0.29$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
