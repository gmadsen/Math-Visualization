// ABOUTME: The figures of the kernel methods page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/kernel-planes.mjs for the live figures.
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

/** Random numbers in [0, 1), always the same for one seed. @param {number} seed */
export function dice(seed) { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const normal = (/** @type {() => number} */ r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** The bell kernel with the width w. @param {number} d @param {number} [w] */
export const bump = (d, w = 1) => Math.exp((-d * d) / (2 * w * w));
/** Two ways to say how similar two numbers are. @type {Record<string, (x: number, y: number) => number>} */
export const KERNELS = { bell: (x, y) => bump(x - y), near: (x, y) => (Math.abs(x - y) < 1 + 1e-9 ? 1 : 0) };
/** Solves Ax = b. @param {number[][]} A @param {number[]} b @returns {number[]} */
export function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let m = i; for (let r = i; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[m][i])) m = r; [M[i], M[m]] = [M[m], M[i]]; for (let r = i + 1; r < n; r++) { const f = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]; } } const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let v = M[i][n]; for (let c = i + 1; c < n; c++) v -= M[i][c] * x[c]; x[i] = v / M[i][i]; } return x; }
/** The table of all k(x, y). @param {number[]} xs @param {(x: number, y: number) => number} k */
export const table = (xs, k) => xs.map((x) => xs.map((y) => k(x, y)));
/** The sum of c_i c_j K_ij. @param {number[][]} K @param {number[]} c */
export const form = (K, c) => K.reduce((s, r, i) => s + c[i] * r.reduce((t, x, j) => t + x * c[j], 0), 0);
/** The smallest eigenvalue of a symmetric 3 × 3 table. @param {number[][]} K */
export function lowest(K) { const q = (K[0][0] + K[1][1] + K[2][2]) / 3, p = Math.sqrt((K.reduce((s, r, i) => s + (r[i] - q) ** 2, 0) + 2 * (K[0][1] ** 2 + K[0][2] ** 2 + K[1][2] ** 2)) / 6); if (p < 1e-12) return q; const B = K.map((r, i) => r.map((x, j) => (x - (i === j ? q : 0)) / p)), d = B[0][0] * (B[1][1] * B[2][2] - B[1][2] ** 2) - B[0][1] * (B[0][1] * B[2][2] - B[1][2] * B[0][2]) + B[0][2] * (B[0][1] * B[1][2] - B[1][1] * B[0][2]); return q + 2 * p * Math.cos(Math.acos(Math.max(-1, Math.min(1, d / 2))) / 3 + (2 * Math.PI) / 3); }
/** Nine measurements of the curve sin(1.5x) with errors. @type {Pt[]} */
export const DATA = [[-2.8, 1.2], [-2.1, 0.25], [-1.4, -0.6], [-0.9, -1.25], [-0.2, -0.05], [0.5, 0.45], [1.1, 1.3], [1.9, 0.05], [2.7, -0.55]];
/** The weights of the fit with the bell kernel of the width w and the penalty l. @param {number} w @param {number} l */
export const fitRidge = (w, l) => solve(table(DATA.map((z) => z[0]), (x, y) => bump(x - y, w)).map((r, i) => r.map((x, j) => x + (i === j ? l : 0))), DATA.map((z) => z[1]));
/** Two groups that a line can separate: the first four are above. @type {Pt[]} */
export const TWO = [[-2, 0.9], [-0.4, 1.6], [0.9, 1.4], [2.2, 2.3], [-1.9, -1.7], [-0.6, -0.9], [0.8, -1.9], [1.6, -0.4]];
/** One group in the middle and one around it: the first six are in the middle, and two points lie on the wrong side. @type {Pt[]} */
export const RINGS = [[0, 0.5], [-0.6, -0.3], [0.7, -0.4], [0.3, -1], [-0.8, 0.6], [1.9, 1.2], [2.1, -0.9], [0.9, -2.2], [-1.2, -1.9], [-2.2, 0.4], [-0.3, 2], [0.8, 2.3], [1.7, 2.2], [0.8, 0.6]];
/**
 * The dual problem of the widest strip: weights a between 0 and C with Σ a y = 0, by steps with the pair that violates the conditions most.
 * @param {number[][]} K @param {number[]} y signs @param {number} C
 */
export function widest(K, y, C) {
  const n = y.length, a = Array(n).fill(0), g = y.map((s) => -s); // g is the output minus the sign, with b = 0
  for (let t = 0; t < 20000; t++) {
    let i = -1, j = -1; for (let k = 0; k < n; k++) { const up = y[k] > 0 ? a[k] < C - 1e-12 : a[k] > 1e-12, down = y[k] > 0 ? a[k] > 1e-12 : a[k] < C - 1e-12; if (up && (i < 0 || g[k] < g[i])) i = k; if (down && (j < 0 || g[k] > g[j])) j = k; }
    if (i < 0 || j < 0 || g[j] - g[i] < 1e-7) break;
    const q = Math.max(1e-12, K[i][i] + K[j][j] - 2 * K[i][j]); let d = (g[j] - g[i]) / q; d = Math.min(d, y[i] > 0 ? C - a[i] : a[i], y[j] > 0 ? a[j] : C - a[j]); a[i] += y[i] * d; a[j] -= y[j] * d; for (let k = 0; k < n; k++) g[k] += d * (K[i][k] - K[j][k]);
  }
  const free = g.filter((_, k) => a[k] > 1e-6 && a[k] < C - 1e-6), up = Math.min(...g.filter((_, k) => (y[k] > 0 ? a[k] < C - 1e-6 : a[k] > 1e-6))), down = Math.max(...g.filter((_, k) => (y[k] > 0 ? a[k] > 1e-6 : a[k] < C - 1e-6))); const b = free.length ? -free.reduce((s, x) => s + x, 0) / free.length : -(up + down) / 2; return { a, b };
}
/** The curves on which f is 0 in the square from −m to m, as chains of points. @param {(x: number, y: number) => number} f @param {number} m @param {number} [n] @returns {Pt[][]} */
export function border(f, m, n = 48) {
  const at = (/** @type {number} */ i) => -m + (2 * m * i) / n, V = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => f(at(i), at(j)) || 1e-12)); /** @type {Map<string, { z: Pt, to: string[] }>} */ const M = new Map();
  const cut = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const u = V[p[0]][p[1]], v = V[q[0]][q[1]]; if (u * v > 0) return ''; const k = `${p} ${q}`, t = u / (u - v); if (!M.has(k)) M.set(k, { z: [at(p[0]) + t * (at(q[0]) - at(p[0])), at(p[1]) + t * (at(q[1]) - at(p[1]))], to: [] }); return k; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const e = [cut([i, j], [i + 1, j]), cut([i + 1, j], [i + 1, j + 1]), cut([i, j + 1], [i + 1, j + 1]), cut([i, j], [i, j + 1])].filter(Boolean); for (let k = 0; k + 1 < e.length; k += 2) { M.get(e[k])?.to.push(e[k + 1]); M.get(e[k + 1])?.to.push(e[k]); } }
  const out = [], seen = new Set(), run = (/** @type {string} */ k) => { const c = []; let /** @type {string | undefined} */ q = k; while (q && !seen.has(q)) { seen.add(q); c.push(/** @type {any} */ (M.get(q)).z); q = /** @type {any} */ (M.get(q)).to.find((/** @type {string} */ x) => !seen.has(x)); } if (/** @type {any} */ (M.get(k)).to.length === 2 && c.length > 2) c.push(c[0]); out.push(c); };
  for (const [k, v] of M) if (v.to.length < 2 && !seen.has(k)) run(k); for (const k of M.keys()) if (!seen.has(k)) run(k); return out;
}
/** Mean and spread after measurements, for a Gaussian process with the bell kernel. @param {Pt[]} data @param {number} w @param {number} e the size of the errors @returns {(x: number) => Pt} */
export function after(data, w, e) { const K = data.map((p, i) => data.map((q, j) => bump(p[0] - q[0], w) + (i === j ? e * e : 0))), a = solve(K, data.map((z) => z[1])); return (x) => { const k = data.map((z) => bump(x - z[0], w)), b = solve(K, k); return [k.reduce((s, v, i) => s + v * a[i], 0), Math.sqrt(Math.max(0, 1 - k.reduce((s, v, i) => s + v * b[i], 0)))]; }; }
/** D frequencies, chosen by the bell curve. @param {number} D @param {number} seed */
export function frequencies(D, seed) { const r = dice(seed); return Array.from({ length: D }, () => normal(r)); }
/** The mean of cos(vd) over the frequencies v. @param {number[]} v @param {number} d */
export const waves = (v, d) => v.reduce((s, x) => s + Math.cos(x * d), 0) / v.length;

const D3 = { w: 250, h: 240 }, SQUARE = { xs: /** @type {Pt} */ ([-3, 3]), ys: /** @type {Pt} */ ([-3, 3]), w: 240, h: 240 };
/** Marks of the y axis in a free strip on the left. @param {any} C @param {number} x the start of the lines @param {number} b their end @param {number[]} ys */
const marks = (C, x, b, ys) => { for (const y of ys) { if (y) C.line([[x, y], [b, y]], pen('line', 1)); C.text([x, y], num(y), small, -13, 5); } };
/** The part of the line y = a + bx inside the square. @param {number} a @param {number} b @param {number} m @returns {Pt[] | null} */
function inside(a, b, m) { let lo = -m, hi = m; if (Math.abs(b) < 1e-9) { if (Math.abs(a) > m) return null; } else { const p = (-m - a) / b, q = (m - a) / b; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); } return lo < hi ? [[lo, a + b * lo], [hi, a + b * hi]] : null; }
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // From the line to the plane.
  lift: {
    height: 300,
    desc: 'Nine points on a line: the blue ones are in the middle, the pink ones outside. On the line no single cut separates them. If each point x is lifted to the height x², a straight line does it.',
    draw(fig) {
      const X = [-2, -1.6, -1.2, -0.6, -0.2, 0.3, 0.7, 1.3, 1.8], D = { xs: /** @type {Pt} */ ([-2.6, 2.6]), ys: /** @type {Pt} */ ([-0.75, 4.6]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let up = 'no', L = 0.5, R = -0.5; const change = () => { goals.update(); draw(); }, a = fig.choice('lf-u', () => up, (/** @type {string} */ v) => { up = v; change(); });
      const side = (/** @type {number} */ x) => (up === 'yes' ? x * x : 0) - (L + ((R - L) * (x + 2.3)) / 4.6), inner = (/** @type {number} */ x) => Math.abs(x) < 1, bad = () => { const s = X.map((x) => (side(x) > 0) === inner(x)); return Math.min(s.filter(Boolean).length, s.filter((v) => !v).length); }, gap = () => Math.min(...X.map((x) => Math.abs(side(x))));
      function draw() {
        a(); fig.clear(); C.frame([-2, -1, 0, 1, 2], [0]); under(C, [-2, -1, 0, 1, 2], -0.75); if (up === 'yes') C.line(span(-2.14, 2.14, 100).map((x) => [x, x * x]), pen('mute', 1.5, '4 4')); C.line([[-2.3, L], [2.3, R]], pen('yellow', 3)); for (const x of X) C.dot([x, up === 'yes' ? x * x : 0], 6, paint(inner(x) ? 'blue' : 'pink')); handle(C, D, 'l', 'the left end of the line', [-2.3, L], { sy: 0.1, y: [-0.5, 4.3], say: () => `height ${num(L)}` }, (z) => { L = +z[1].toFixed(1) + 0; change(); }); handle(C, D, 'r', 'the right end of the line', [2.3, R], { sy: 0.1, y: [-0.5, 4.3], say: () => `height ${num(R)}` }, (z) => { R = +z[1].toFixed(1) + 0; change(); });
        const l = lines(fig, 312), b = bad(); l(46, up === 'yes' ? 'each point: (x, x²)' : 'each point: (x, 0)', BOLD); l(80, b ? `${b} ${b === 1 ? 'point is' : 'points are'} on the wrong side` : 'the line separates the groups', bold(b ? 'pink' : 'yellow')); l(114, 'smallest vertical distance', START); l(136, `to the line: ${num(gap())}`, bold('yellow')); l(212, 'yellow: the line you move', mute); l(236, 'across: the number x', mute);
      }
      const setup = () => { up = 'no'; L = 0.5; R = -0.5; };
      const goals = fig.goals({
        state: () => [up, L, R],
        targets: [
          { goal: 'Separate the blue points from the pink ones.', setup, check: () => bad() === 0 || `$${bad()}$ ${bad() === 1 ? 'point is' : 'points are'} on the wrong side.`, hint: 'Lift the points first.', why: 'In the plane one straight line is enough. Back on the line this means two cuts: the points with $x^2$ below a straight line.' },
          { goal: 'Separate the groups so that each point has at least the vertical distance $0.4$ from the line.', setup, check: () => (bad() ? 'the line does not separate the groups.' : gap() >= 0.4 - 1e-9 || `the smallest one is $${num(gap())}$.`), hint: 'The closest points are at the heights $0.49$ and $1.44$.', why: 'Between the groups there is only little room. Section 4 looks for the line with the most room.' },
          { goal: 'Do not lift the points, and separate the groups.', setup, impossible: true, check: () => (up === 'yes' ? 'put the points back on the line.' : `$${bad()}$ points are on the wrong side.`), why: 'A straight line cuts the $x$-axis only once. So on one side of the cut there would have to be only blue points, but there are pink ones at both ends.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is it an inner product?
  gram: {
    height: 300,
    desc: 'Three points on a line, each with a weight as its height, and the curve that adds the weighted kernels. The table of the three points and the number that decides if the kernel is allowed: it must never be negative.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-4.1, 3.4]), ys: /** @type {Pt} */ ([-4.9, 4.9]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 'near', z = /** @type {Pt[]} */ ([[-2.2, 1], [0, 1], [2.2, 1]]); const change = () => { goals.update(); draw(); }, a = fig.choice('gr-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), K = () => table(z.map((p) => p[0]), KERNELS[k]), Q = () => +form(K(), z.map((p) => p[1])).toFixed(9) + 0;
      function draw() {
        a(); fig.clear(); C.frame([-2, 0, 2], [0]); marks(C, -3.4, 3.4, [-4, -2, 2, 4]); under(C, [-2, 0, 2], -4.9); const f = (/** @type {number} */ x) => z.reduce((s, [p, c]) => s + c * KERNELS[k](x, p), 0); C.line(span(-3.4, 3.4, 340).map((x) => [x, f(x)]), pen('blue', 2.5)); z.forEach(([p, c], i) => C.line([[p, 0], [p, c]], pen(['yellow', 'green', 'pink'][i], 2))); z.forEach((p, i) => handle(C, D, `p${i}`, `point ${i + 1}`, p, { sx: 0.1, sy: 0.5, x: [-3, 3], y: [-1.5, 1.5], color: paint(['yellow', 'green', 'pink'][i]), say: () => `place ${num(p[0])}, weight ${num(p[1])}` }, (q) => { z = z.map((o, j) => (j === i ? [+q[0].toFixed(1) + 0, q[1]] : o)); change(); }));
        const l = lines(fig, 312), q = Q(), T = K(); l(46, 'the table of the three points:', START); T.forEach((r, i) => r.forEach((x, j) => fig.write(332 + 48 * j, 72 + 22 * i, num(x), BOLD))); l(152, `sum of all c c′ k: ${num(q, 3)}`, bold(q < 0 ? 'pink' : 'blue')); l(176, q < 0 ? 'negative!' : q === 0 ? 'zero' : 'positive', bold(q < 0 ? 'pink' : 'blue')); l(212, 'across: x, up: the weight c', mute); l(236, 'blue: the sum of the c k(x, ·)', mute);
      }
      const setup = () => { k = 'near'; z = [[-2.2, 1], [0, 1], [2.2, 1]]; };
      const goals = fig.goals({
        state: () => [k, z],
        targets: [
          { goal: 'Take “near or not”, and find places and weights with a negative sum.', setup, check: () => (k !== 'near' ? 'take “near or not”.' : Q() < 0 || `the sum is $${num(Q(), 3)}$.`), hint: 'Let the middle point be near to both others, but the outer two not near to each other. Which signs should the weights have?', why: 'For example the places $-0.8,0,0.8$ with the weights $1,-1,1$. The sum is $3-4=-1$. A squared length is never negative, so this similarity is no inner product of any features.' },
          { goal: 'Take the bell kernel, and find three different places and weights, not all $0$, with a sum below $0.1$.', setup, check: () => { const [p, q, r] = z.map((o) => o[0]); return k !== 'bell' ? 'take the bell kernel.' : near(p, q) || near(q, r) || near(p, r) ? 'take three different places.' : z.every((o) => near(o[1], 0)) ? 'one weight must not be $0$.' : Q() < 0.1 || `the sum is $${num(Q(), 3)}$.`; }, hint: 'Close points have almost the same features. How can their weights cancel?', why: 'If two points are close, their features are almost equal, and with the weights $1$ and $-1$ almost nothing is left.' },
          { goal: 'Take the bell kernel, and find a negative sum.', setup, impossible: true, check: () => (k !== 'bell' ? 'take the bell kernel.' : `the sum is $${num(Q(), 3)}$.`), why: 'The bell kernel is an inner product of features. So the sum is the squared length of a vector.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Nothing extra helps.
  extra: {
    height: 300,
    desc: 'Curves through two given points in the space of the bell kernel. The dashed curve uses only the bumps at the two points. If something is added that is 0 at both points, the curve still goes through them, but its norm grows.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-4.2, 3.5]), ys: /** @type {Pt} */ ([-3.9, 3.9]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), X = [-1, 1], K = table(X, KERNELS.bell); let y = [1, 0.5]; const change = () => { goals.update(); draw(); }, s = slider(fig, 'ex-t', 16, (v) => num((v - 10) / 5), change), t = () => (s.get() - 10) / 5;
      const other = solve(K, X.map((x) => bump(x))), g = (/** @type {number} */ x) => bump(x) - other[0] * bump(x + 1) - other[1] * bump(x - 1), size = g(0), base = () => { const a = solve(K, y); return { f: (/** @type {number} */ x) => a[0] * bump(x + 1) + a[1] * bump(x - 1), n: a[0] * y[0] + a[1] * y[1] }; }, norm = () => base().n + (t() ** 2) / size;
      function draw() {
        s.show(); fig.clear(); C.frame([-2, 0, 2], [0]); marks(C, -3.5, 3.5, [-2, 2]); under(C, [-2, 0, 2], -3.9); const { f, n } = base(), xs = span(-3.5, 3.5, 160); C.line(xs.map((x) => [x, f(x)]), pen('mute', 2, '6 4')); C.line(xs.map((x) => [x, f(x) + (t() * g(x)) / size]), pen('blue', 3)); X.forEach((x, i) => handle(C, D, `y${i}`, `the point at ${num(x)}`, [x, y[i]], { sy: 0.1, y: [-1.5, 1.5], say: () => `height ${num(y[i])}` }, (z) => { y = y.map((o, j) => (j === i ? +z[1].toFixed(1) + 0 : o)); change(); }));
        const l = lines(fig, 312); l(46, `points (−1, ${num(y[0])}) and (1, ${num(y[1])})`, bold('yellow')); l(80, `value at 0: ${num(f(0) + t(), 3)}`, START); l(114, `squared norm: ${num(norm(), 3)}`, bold('blue')); l(138, `without the extra part: ${num(n, 3)}`, START); l(212, 'dashed: only the two bumps', mute); l(236, 'blue: with the extra part', mute);
      }
      const setup = () => { y = [1, 0.5]; s.set(16); };
      const goals = fig.goals({
        state: () => [y, t()],
        targets: [
          { goal: 'Keep the two points, and make the norm of the curve as small as possible.', setup, check: () => (!near(y[0], 1) || !near(y[1], 0.5) ? 'keep the points $(-1,1)$ and $(1,0.5)$.' : near(t(), 0) || `$\\|f\\|^2=${num(norm(), 3)}$ can still fall.`), hint: 'What does the extra part cost?', why: 'The extra part changes nothing at the two points, but it adds its own squared length to $\\|f\\|^2$. The best curve does without it.' },
          { goal: 'Let the curve go through $0$ at $x=0$ (up to $0.05$), and keep the two points.', setup, check: () => (!near(y[0], 1) || !near(y[1], 0.5) ? 'keep the points $(-1,1)$ and $(1,0.5)$.' : Math.abs(base().f(0) + t()) < 0.05 || `the value at $0$ is $${num(base().f(0) + t(), 3)}$.`), hint: 'Make the extra part negative.', why: 'This is a third condition, and it has its price: the norm is larger. The new best curve needs a third bump, at $x=0$.' },
          { goal: 'Keep the two points, and make $\\|f\\|^2$ smaller than $1$.', setup, impossible: true, check: () => (!near(y[0], 1) || !near(y[1], 0.5) ? 'keep the points $(-1,1)$ and $(1,0.5)$.' : `it is $${num(norm(), 3)}$.`), why: 'We have $|f(x)|\\le\\|f\\|\\sqrt{k(x,x)}=\\|f\\|$. The curve has the value $1$ at $-1$, so its norm is at least $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Fitting with a penalty.
  ridge: {
    height: 300,
    desc: 'Nine measurements with errors, the true curve, and the fit by kernel ridge regression. A small penalty follows every error, a large one makes the curve flat. The width of the kernel decides how fast the curve can bend.',
    draw(fig) {
      const LS = [0.001, 0.01, 0.05, 0.2, 0.5, 1, 3, 10, 50], WS = [0.2, 0.4, 0.7, 1, 1.5, 2.5], D = { xs: /** @type {Pt} */ ([-4, 3.3]), ys: /** @type {Pt} */ ([-2.4, 2.4]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); const change = () => { goals.update(); draw(); }, s = slider(fig, 'ri-l', 0, (v) => `λ = ${num(LS[v], 3)}`, change), w = slider(fig, 'ri-w', 1, (v) => `width ${num(WS[v])}`, change), W = () => WS[w.get()], lam = () => LS[s.get()], F = () => { const a = fitRidge(W(), lam()); return (/** @type {number} */ x) => a.reduce((t, c, i) => t + c * bump(x - DATA[i][0], W()), 0); }, xs = span(-2.8, 2.7, 110), miss = () => { const f = F(); return Math.sqrt(DATA.reduce((t, [x, y]) => t + (f(x) - y) ** 2, 0) / 9); }, off = () => { const f = F(); return Math.sqrt(xs.reduce((t, x) => t + (f(x) - Math.sin(1.5 * x)) ** 2, 0) / xs.length); };
      function draw() {
        s.show(); w.show(); fig.clear(); C.frame([-2, 0, 2], [0]); marks(C, -3.3, 3.3, [-2, -1, 1, 2]); under(C, [-2, 0, 2], -2.4); const f = F(), all = span(-3.3, 3.3, 260); C.line(all.map((x) => [x, Math.sin(1.5 * x)]), pen('mute', 2, '6 4')); C.line(all.map((x) => [x, f(x)]), pen('blue', 3)); for (const z of DATA) C.dot(z, 5, paint('yellow'));
        const l = lines(fig, 312); l(46, `penalty λ = ${num(lam(), 3)}, width ${num(W())}`, BOLD); l(80, 'mean distance to the points:', START); l(102, num(miss(), 3), bold('yellow')); l(136, 'mean distance to the truth:', START); l(158, num(off(), 3), bold('blue')); l(212, 'dashed: the true curve', mute); l(236, 'blue: the fit', mute);
      }
      const setup = () => { s.set(0); w.set(1); };
      const goals = fig.goals({
        state: () => [lam(), W()],
        targets: [
          { goal: 'Bring the mean distance to the truth below $0.18$.', setup, check: () => off() < 0.18 || `it is $${num(off(), 3)}$.`, hint: 'The width should fit the size of the waves, and the penalty should be small, but not tiny.', why: 'The best fit does not go through the points. It leaves out their errors.' },
          { goal: 'Make the fit so stiff that its distance to the points is above $0.6$.', setup, check: () => miss() > 0.6 || `it is $${num(miss(), 3)}$.`, hint: 'What does a large penalty do?', why: 'A large $\\lambda$, or a kernel that is much too wide, makes the curve flat. It misses the waves.' },
          { goal: 'Make the distance to the points exactly $0$.', setup, impossible: true, check: () => `it is $${num(miss(), 6)}$.`, why: 'For $\\lambda\\gt0$ the fit misses the $i$-th point by $\\lambda\\alpha_i$: from $(K+\\lambda I)\\alpha=y$ we get $y-K\\alpha=\\lambda\\alpha$. This is $0$ for all points only if $\\alpha=0$ and $y=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The widest strip.
  margin: {
    height: 300,
    desc: 'Two groups of points and a line that the reader moves. The strip along the line reaches to the closest points. The best line has the widest strip, and only the points on the edge of the strip decide it.',
    draw(fig) {
      const D = SQUARE, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys), best = (() => { const y = TWO.map((_, i) => (i < 4 ? 1 : -1)), { a } = widest(TWO.map((p) => TWO.map((q) => p[0] * q[0] + p[1] * q[1])), y, 1e6); return 1 / Math.hypot(...[0, 1].map((k) => a.reduce((s, x, i) => s + x * y[i] * TWO[i][k], 0))); })(); let L = 1.5, R = 0.5; const change = () => { goals.update(); draw(); }, m = () => (R - L) / 5.6, c = () => (L + R) / 2, dist = (/** @type {Pt} */ z) => (z[1] - c() - m() * z[0]) / Math.hypot(1, m()), signed = () => TWO.map((z, i) => (i < 4 ? 1 : -1) * dist(z)), gap = () => Math.min(...signed()), bad = () => signed().filter((d) => d <= 0).length;
      function draw() {
        fig.clear(); C.frame([-2, 0, 2], [0]); under(C, [-2, 0, 2], -3); const g = gap(), sure = bad() === 0, h = g * Math.hypot(1, m()); if (sure) for (const e of [-h, h]) { const p = inside(c() + e, m(), 3); if (p) C.line(p, pen('green', 2, '6 4')); } C.line([[-2.8, L], [2.8, R]], pen('yellow', 3)); TWO.forEach((z, i) => { if (sure && Math.abs(Math.abs(dist(z)) - g) < 0.04) C.dot(z, 9, paint('ink')); C.dot(z, 6, paint(i < 4 ? 'pink' : 'blue')); }); handle(C, D, 'l', 'the left end of the line', [-2.8, L], { sy: 0.1, y: [-2.8, 2.8], say: () => `height ${num(L)}` }, (z) => { L = +z[1].toFixed(1) + 0; change(); }); handle(C, D, 'r', 'the right end of the line', [2.8, R], { sy: 0.1, y: [-2.8, 2.8], say: () => `height ${num(R)}` }, (z) => { R = +z[1].toFixed(1) + 0; change(); });
        const l = lines(fig, 312), b = bad(); l(46, b ? `${b} ${b === 1 ? 'point is' : 'points are'} on the wrong side` : 'the line separates the groups', bold(b ? 'pink' : 'yellow')); if (!b) { l(80, `distance to the closest: ${num(g, 3)}`, bold('green')); l(114, 'with a ring: points at the edge', START); l(136, 'of the strip (up to 0.04)', START); } l(212, 'yellow: the line you move', mute); l(236, 'green: the edges of the strip', mute);
      }
      const setup = () => { L = 1.5; R = 0.5; };
      const goals = fig.goals({
        state: () => [L, R],
        targets: [
          { goal: 'Separate the pink points (above) from the blue ones (below).', setup, check: () => bad() === 0 || `$${bad()}$ ${bad() === 1 ? 'point is' : 'points are'} on the wrong side.`, hint: 'The line has to rise from left to right.', why: 'Many lines do this. Which of them would you trust for new points?' },
          { goal: `Make the distance to the closest point larger than $0.91$.`, setup, check: () => (bad() ? 'the line does not separate the groups.' : gap() > 0.91 || `it is $${num(gap(), 3)}$.`), hint: 'Turn the line until points on both sides stop the strip.', why: 'Only the points at the edge of the strip matter. All others could move a little or be taken away, and the best line would stay the same.' },
          { goal: `Make the distance to the closest point larger than $0.97$.`, setup, impossible: true, check: () => (bad() ? 'the line does not separate the groups.' : `it is $${num(gap(), 3)}$.`), why: `The largest possible distance is about $${num(best, 3)}$. The points at the edge of the strip prove it: they leave no more room.` },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A curved border.
  bend: {
    height: 300,
    desc: 'A group in the middle and a group around it, with two points on the wrong side, and the border found by a support vector machine. With the ordinary inner product the border is a line and fails. With the bell kernel it is a curve. Points with a ring are the support vectors.',
    draw(fig) {
      const CS = [0.3, 1, 3, 10, 100, 1000], WS = [0.4, 0.7, 1, 1.5, 2.5], D = SQUARE, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys), y = RINGS.map((_, i) => (i < 6 ? 1 : -1)); let k = 'line', key = '', M = /** @type {any} */ (null); const change = () => { goals.update(); draw(); }, a = fig.choice('be-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'be-c', 1, (v) => `C = ${num(CS[v])}`, change), w = slider(fig, 'be-w', 2, (v) => `width ${num(WS[v])}`, change);
      const now = () => { const q = `${k} ${s.get()} ${k === 'bell' ? w.get() : ''}`; if (q !== key) { key = q; const W = WS[w.get()], K = k === 'bell' ? (/** @type {number} */ p, /** @type {number} */ q2, /** @type {Pt} */ z) => bump(Math.hypot(p - z[0], q2 - z[1]), W) : (/** @type {number} */ p, /** @type {number} */ q2, /** @type {Pt} */ z) => p * z[0] + q2 * z[1], { a: al, b } = widest(RINGS.map((p) => RINGS.map((z) => K(p[0], p[1], z))), y, CS[s.get()]), f = (/** @type {number} */ p, /** @type {number} */ q2) => al.reduce((t, x, i) => t + x * y[i] * K(p, q2, RINGS[i]), b); M = { f, wrong: RINGS.filter((z, i) => y[i] * f(z[0], z[1]) <= 0).length, used: al.map((x) => x > 1e-6), lines: border(f, 3).filter((c) => c.length > 1) }; } return M; };
      function draw() {
        a(); s.show(); w.show(); fig.clear(); C.frame([-2, 0, 2], [-2, 0, 2]); under(C, [-2, 0, 2], -3); const m = now(); for (const c of m.lines) if (c.length > 1) C.line(c, pen('yellow', 3)); RINGS.forEach((z, i) => { if (m.used[i]) C.dot(z, 9, paint('ink')); C.dot(z, 6, paint(i < 6 ? 'blue' : 'pink')); });
        const l = lines(fig, 312), n = m.used.filter(Boolean).length; l(46, k === 'bell' ? 'the bell kernel' : 'the ordinary inner product', BOLD); l(80, m.wrong ? `${m.wrong} of 14 on the wrong side` : 'all points on the right side', bold(m.wrong ? 'pink' : 'yellow')); l(104, `support vectors: ${n} (with a ring)`, START); if (!m.lines.length) l(138, m.f(0, 0) > 0 ? 'all points count as blue' : 'no border: all count as pink', bold('pink')); if (k === 'line') l(172, 'the width has no effect here', mute); l(236, 'yellow: the border', mute);
      }
      const setup = () => { k = 'line'; s.set(1); w.set(2); };
      const goals = fig.goals({
        state: () => [k, s.get(), w.get()],
        targets: [
          { goal: 'Find a border with at most two points on the wrong side.', setup, check: () => now().wrong <= 2 || `$${now().wrong}$ points are on the wrong side.`, hint: 'Can a straight line do it?', why: 'The border is a straight cut in the space of features. In the plane it is curved. With a moderate price it is a closed curve around the middle group.' },
          { goal: 'Bring all $14$ points to the right side.', setup, check: () => now().wrong === 0 || `$${now().wrong}$ ${now().wrong === 1 ? 'point is' : 'points are'} on the wrong side.`, hint: 'Make mistakes expensive, or make the bumps narrow.', why: 'With the bell kernel this is possible if mistakes are expensive enough. But look at the border: it makes islands or detours for the two unusual points. This is probably not what we want for new points.' },
          { goal: 'Use the ordinary inner product, and bring all $14$ points to the right side.', setup, impossible: true, check: () => (k !== 'line' ? 'take the ordinary inner product.' : `$${now().wrong}$ points are on the wrong side.`), why: 'The pink points surround the blue ones. A line cannot separate a point from others that lie on all sides of it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Curves with a doubt.
  gauss: {
    height: 300,
    desc: 'Three measurements that the reader moves, the mean curve of a Gaussian process after the measurements, and a band of two standard deviations around it. The band is narrow near the measurements and wide far from them.',
    draw(fig) {
      const WS = [0.5, 0.75, 1, 1.25], ES = [0.1, 0.3, 0.6, 1], D = { xs: /** @type {Pt} */ ([-4.2, 3.5]), ys: /** @type {Pt} */ ([-4.8, 4.8]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let z = /** @type {Pt[]} */ ([[-2.5, -0.5], [-1.5, 1], [2.5, 0.5]]); const change = () => { goals.update(); draw(); }, w = slider(fig, 'gp-w', 1, (v) => `width ${num(WS[v])}`, change), e = slider(fig, 'gp-e', 0, (v) => `error ${num(ES[v])}`, change), A = () => after(z, WS[w.get()], ES[e.get()]);
      function draw() {
        w.show(); e.show(); fig.clear(); C.frame([-2, 0, 2], [0]); marks(C, -3.5, 3.5, [-4, -2, 2, 4]); under(C, [-2, 0, 2], -4.8); const f = A(), P = span(-3.5, 3.5, 140).map((x) => /** @type {const} */ ([x, ...f(x)])); C.plane.path([...P.map(([x, m, d]) => [x, m + 2 * d]), ...[...P].reverse().map(([x, m, d]) => [x, m - 2 * d])].map((q) => C.at(/** @type {Pt} */ (q))), { close: 1, stroke: 'none', fill: wash('blue', 25) }); C.line(P.map(([x, m]) => [x, m]), pen('blue', 3)); C.line([[0, f(0)[0] - 2 * f(0)[1]], [0, f(0)[0] + 2 * f(0)[1]]], pen('green', 2)); z.forEach((p, i) => handle(C, D, `m${i}`, `measurement ${i + 1}`, p, { sx: 0.1, sy: 0.1, x: [-3, 3], y: [-1.5, 1.5], say: () => `place ${num(p[0])}, value ${num(p[1])}` }, (q) => { if (z.every((o, j) => j === i || Math.abs(o[0] - q[0]) > 0.95)) { z = z.map((o, j) => (j === i ? [+q[0].toFixed(1) + 0, +q[1].toFixed(1) + 0] : o)); change(); } }));
        const l = lines(fig, 312), [m, d] = f(0); l(46, 'at x = 0 we expect', START); l(68, `${num(m)}, give or take ${num(2 * d)}`, bold('green')); l(102, `standard deviation: ${num(d, 3)}`, START); l(126, 'before measuring: 1', START); l(188, 'blue band: two standard', mute); l(212, 'deviations up and down', mute); l(236, 'measurements stay 1 apart', mute);
      }
      const setup = () => { z = [[-2.5, -0.5], [-1.5, 1], [2.5, 0.5]]; w.set(1); e.set(0); };
      const goals = fig.goals({
        state: () => [z, w.get(), e.get()],
        targets: [
          { goal: 'Make the standard deviation at $x=0$ smaller than $0.15$.', setup, check: () => A()(0)[1] < 0.15 || `it is $${num(A()(0)[1], 3)}$.`, hint: 'Measure where you want to know something.', why: 'One good measurement at $0$ is enough. The band is narrow only near the measurements.' },
          { goal: 'No measurement may lie between $-0.9$ and $0.9$. Make the standard deviation at $x=0$ smaller than $0.4$.', setup, check: () => (z.some((p) => Math.abs(p[0]) < 0.9) ? 'move the measurements away from the middle.' : A()(0)[1] < 0.4 || `it is $${num(A()(0)[1], 3)}$.`), hint: 'A wide kernel says that the curve changes slowly. Then neighbours help.', why: 'With a wide kernel measurements at $\\pm1$ say a lot about $0$. But this is an assumption: if the true curve wiggles, the narrow band is wrong.' },
          { goal: 'Make the standard deviation at $x=0$ larger than $1$.', setup, impossible: true, check: () => `it is $${num(A()(0)[1], 3)}$.`, why: 'Before measuring it is $1$, and each measurement can only make it smaller. It does not even depend on the measured values, only on the places.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Random waves.
  waves: {
    height: 300,
    desc: 'The bell kernel and the mean of D cosine waves with random frequencies. With few waves the mean is far from the kernel, with many it is close.',
    draw(fig) {
      const DS = [1, 3, 10, 30, 100, 300, 1000], C = chart(fig, 150, 137, 250, 240, [-0.45, 5.1], [-1.1, 1.1]); let seed = 1; const change = () => { goals.update(); draw(); }, s = slider(fig, 'wa-d', 1, (v) => `D = ${DS[v]}`, change), V = () => frequencies(DS[s.get()], seed), xs = span(0, 5, 100), miss = () => { const v = V(); return Math.max(...xs.map((d) => Math.abs(waves(v, d) - bump(d)))); }; fig.press('wa-go', () => { seed = (seed % 40) + 1; change(); });
      function draw() {
        s.show(); fig.clear(); C.frame([0, 1, 2, 3, 4, 5], [0]); under(C, [0, 1, 2, 3, 4, 5], -1.1); for (const y of [-1, 1]) C.text([0, y], num(y), small, -11, 5); const v = V(); C.line(xs.map((d) => [d, bump(d)]), pen('yellow', 3)); C.line(xs.map((d) => [d, waves(v, d)]), pen('blue', 2.5)); C.dot([0, 1], 4, paint('green'));
        const l = lines(fig, 312); l(46, `mean of ${DS[s.get()]} ${DS[s.get()] === 1 ? 'wave' : 'waves'}`, bold('blue')); l(80, `largest error: ${num(miss(), 3)}`, BOLD); l(104, `1/√D = ${num(1 / Math.sqrt(DS[s.get()]), 3)}`, START); l(138, `value at distance 0: ${num(waves(v, 0), 3)}`, bold('green')); l(212, 'yellow: the bell kernel', mute); l(236, 'across: the distance of x and y', mute);
      }
      const setup = () => { seed = 1; s.set(1); };
      const goals = fig.goals({
        state: () => [DS[s.get()], seed],
        targets: [
          { goal: 'Make the largest error smaller than $0.1$.', setup, check: () => miss() < 0.1 || `it is $${num(miss(), 3)}$.`, hint: 'Take more waves.', why: 'The error falls like $\\frac1{\\sqrt D}$. For ten times less error one needs a hundred times more waves.' },
          { goal: 'Take $D=10$, and find waves with a largest error below $0.25$.', setup, check: () => (DS[s.get()] !== 10 ? 'take $D=10$.' : miss() < 0.25 || `it is $${num(miss(), 3)}$.`), hint: 'Take new waves several times.', why: 'With few waves the result depends a lot on luck.' },
          { goal: 'Find waves whose mean at the distance $0$ is not $1$.', setup, impossible: true, check: () => 'it is $1$.', why: 'Every wave $\\cos(vd)$ has the value $1$ at $d=0$. So $k(x,x)=1$ holds exactly for each choice of waves.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
