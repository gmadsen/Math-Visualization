// ABOUTME: The figures of the spectral methods for data page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/data-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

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
const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.reduce((s, x, i) => s + x * b[i], 0);
const turn = (/** @type {number[][]} */ A) => A[0].map((_, j) => A.map((r) => r[j]));
export const times = (/** @type {number[][]} */ A, /** @type {number[][]} */ B) => { const T = turn(B); return A.map((r) => T.map((c) => dot(r, c))); };
/** Eigenvalues and unit eigenvectors of a symmetric matrix, the largest first (Jacobi's rotations). @param {number[][]} M @returns {{ l: number, v: number[] }[]} */
export function eigen(M) {
  const A = M.map((r) => [...r]), n = A.length, V = A.map((_, i) => A.map((_, j) => +(i === j)));
  for (let s = 0; s < 30; s++) for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
    if (Math.abs(A[p][q]) < 1e-13) continue;
    const t = Math.atan2(2 * A[p][q], A[q][q] - A[p][p]) / 2, c = Math.cos(t), u = Math.sin(t);
    for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - u * y; A[k][q] = u * x + c * y; }
    for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - u * y; A[q][k] = u * x + c * y; }
    for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - u * y; V[k][q] = u * x + c * y; }
  }
  return A.map((r, i) => ({ l: r[i], v: V.map((w) => w[i]) })).sort((a, b) => b.l - a.l);
}
/** The layers of a matrix: singular values with their two vectors, only the ones above 0. @param {number[][]} A */
export const layers = (A) => eigen(times(turn(A), A)).filter(({ l }) => l > 1e-9).map(({ l, v }) => { const s = Math.sqrt(l); return { s, v, u: A.map((r) => dot(r, v) / s) }; });
/** A picture with 7 × 7 squares, 0 dark and 3 light. */
export const FACE = [[0, 3, 3, 3, 3, 3, 0], [3, 3, 3, 3, 3, 3, 3], [3, 0, 3, 3, 3, 0, 3], [3, 3, 3, 3, 3, 3, 3], [3, 0, 3, 3, 3, 3, 3], [3, 3, 0, 0, 0, 3, 3], [0, 3, 3, 3, 3, 3, 0]];
/** The sum of the chosen layers. @param {ReturnType<typeof layers>} L @param {boolean[]} on @param {number} m @param {number} n */
export const stack = (L, on, m, n) => Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => L.reduce((s, { s: x, u, v }, k) => s + (on[k] ? x * u[i] * v[j] : 0), 0)));
/** The sum of the squared differences. @param {number[][]} A @param {number[][]} B */
export const miss = (A, B) => A.reduce((s, r, i) => s + r.reduce((t, x, j) => t + (x - B[i][j]) ** 2, 0), 0);
/** Variance along and across the direction with the angle a in degrees. @param {Pt[]} P @param {number} a */
export function spread(P, a) { const n = P.length, m = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / n), c = Math.cos((a * Math.PI) / 180), d = Math.sin((a * Math.PI) / 180); let u = 0, v = 0; for (const [x, y] of P) { u += (c * (x - m[0]) + d * (y - m[1])) ** 2; v += (c * (y - m[1]) - d * (x - m[0])) ** 2; } return { m: /** @type {Pt} */ (m), along: u / n, across: v / n }; }
/** The largest variance in any direction. @param {Pt[]} P */
export function widest(P) { const a = spread(P, 0), b = spread(P, 45), d = (a.along - a.across) / 2, o = (b.along - b.across) / 2; return (a.along + a.across) / 2 + Math.hypot(d, o); }
/** Two triangles with a bridge. */
export const TRIANGLES = [[0, 1], [1, 2], [0, 2], [2, 3], [3, 4], [4, 5], [3, 5]];
/** The energy: the sum of the squared differences along the lines. @param {number[][]} E @param {number[]} f */
export const energy = (E, f) => E.reduce((s, [i, j]) => s + (f[i] - f[j]) ** 2, 0);
/** The Laplacian D − W of a table of weights. @param {number[][]} W */
export const laplacian = (W) => W.map((r, i) => r.map((w, j) => (i === j ? r.reduce((s, x, k) => s + (k === i ? 0 : x), 0) : -w)));
/** Five points in the middle and twelve around them. @type {Pt[]} */
export const RING = [[0, 0], [0.5, 0.3], [-0.4, 0.4], [0.3, -0.5], [-0.5, -0.3], ...Array.from({ length: 12 }, (_, i) => /** @type {Pt} */ ([2.3 * Math.cos((Math.PI * i) / 6 + 0.1), 2.3 * Math.sin((Math.PI * i) / 6 + 0.1)]))];
/** Splits points by the second eigenvector of the normalized Laplacian, with the weights exp(−d²/2w²). @param {Pt[]} P @param {number} w */
export function split(P, w) { const W = P.map((p, i) => P.map((q, j) => (i === j ? 0 : Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) / (2 * w * w))))), d = W.map((r) => r.reduce((s, x) => s + x, 0)), e = eigen(W.map((r, i) => r.map((x, j) => x / Math.sqrt(d[i] * d[j])))); const f = e[1].v.map((x, i) => x / Math.sqrt(d[i])); return { W, l: 1 - e[1].l, side: f.map((x) => x * f[0] > 0) }; }
/** The rank of pages: with the chance a one follows a link, else one jumps anywhere. to[i]: the pages that i links to. @param {number[][]} to @param {number} a */
export function ranks(to, a) { const n = to.length; let r = Array(n).fill(1 / n); for (let t = 0; t < 4000; t++) { const s = Array(n).fill((1 - a) / n); to.forEach((L, i) => (L.length ? L.forEach((j) => { s[j] += (a * r[i]) / L.length; }) : s.forEach((_, j) => { s[j] += (a * r[i]) / n; }))); r = r.map((x, i) => (x + s[i]) / 2); } return r; }
/** The error of a random sketch: singular values s, l random vectors; the squared distance of the matrix from its projection to the span of A times these vectors. @param {number[]} s @param {number} l @param {number} seed */
export function sketch(s, l, seed) { const r = dice(seed), Q = /** @type {number[][]} */ ([]); for (let k = 0; k < l; k++) { let y = s.map((x) => x * normal(r)); for (let t = 0; t < 2; t++) for (const q of Q) { const c = dot(q, y); y = y.map((v, i) => v - c * q[i]); } const n = Math.sqrt(dot(y, y)); Q.push(y.map((v) => v / n)); } return s.reduce((e, x, i) => e + x * x * (1 - Q.reduce((c, q) => c + q[i] ** 2, 0)), 0); }
/** Two lists of singular values. @type {Record<string, number[]>} */
export const FALL = { fast: Array.from({ length: 12 }, (_, i) => 2 ** -i), slow: Array.from({ length: 12 }, (_, i) => (i + 1) ** -0.5) };
/** Eight places on a line in two groups. */
export const SPOTS = [0, 0.9, 1.8, 2.7, 5.4, 6.3, 7.2, 8.1];
const bell = (/** @type {number} */ d) => Math.exp((-d * d) / 2);
/** What is left of the squared length 1 of the feature of x if one may use the features of the places Z. @param {number[]} Z @param {number} x */
export function left(Z, x) { const Q = /** @type {number[][]} */ ([]); let rest = 1; const c = /** @type {number[]} */ ([]); for (const z of [...Z, x]) { const row = Q.map(() => 0); Q.forEach((q, k) => { row[k] = (bell(z - Z[k]) - q.slice(0, k).reduce((s, v, m) => s + v * row[m], 0)) / q[k]; }); const d = 1 - dot(row, row); if (Q.length < Z.length) Q.push([...row, Math.sqrt(Math.max(d, 1e-15))]); else { rest = Math.max(0, d); c.push(...row); } } return rest; }
/** The links of the pages A to D; those of E are the reader's. */
export const WEB = [[1], [2], [0, 4], [4]];
/** Six points along a line that goes up to the right. @type {Pt[]} */
export const CLOUD = [[1.2, 1], [-1.2, -1], [0.9, 0.4], [-0.9, -0.4], [0.3, 0.6], [-0.3, -0.6]];

const D3 = { w: 250, h: 240 };
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // A picture in layers.
  layers: {
    height: 300,
    desc: 'A face made of 7 × 7 squares, and below it its four layers. Each layer is a column of numbers times a row of numbers. The reader switches layers on and off and sees the sum and its error.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [0, 25], [0, 24]), L = layers(FACE), N = L.length; let on = [false, true, true, true]; const change = () => { goals.update(); draw(); }, sum = () => stack(L, on, 7, 7), err = () => miss(FACE, sum()), n = () => on.filter(Boolean).length;
      const cells = (/** @type {number[][]} */ A, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ k, /** @type {(v: number) => string} */ hue) => A.forEach((r, i) => r.forEach((v, j) => C.plane.path(corners(x + k * j, y - k * (i + 1), k, k).map(C.at), { close: 1, stroke: 'none', fill: hue(v) })));
      function draw() {
        fig.clear(); C.plane.path(corners(4, 6.6, 17, 17).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); cells(sum(), 4.4, 23.2, 2.314, (v) => `color-mix(in srgb, var(--yellow) ${Math.round(Math.max(0, Math.min(1, v / 3)) * 90)}%, var(--inset))`);
        L.forEach(({ s, u, v }, k) => { const x = 0.4 + 6.3 * k; cells(u.map((a) => v.map((b) => s * a * b)), x, 5.4, 0.72, (c) => `color-mix(in srgb, var(--${c < 0 ? 'pink' : 'blue'}) ${Math.round(Math.min(1, Math.abs(c) / 1.8) * 90)}%, var(--inset))`); C.plane.path(corners(x - 0.25, 0.1, 5.54, 5.54).map(C.at), { close: 1, fill: 'none', stroke: paint(on[k] ? 'yellow' : 'line'), 'stroke-width': on[k] ? 4 : 1.5 }); C.plane.tap(`l${k}`, `layer ${k + 1}`, on[k], corners(x - 0.25, 0.1, 5.54, 5.54).map(C.at), () => { on = on.map((o, j) => (j === k ? !o : o)); change(); }); });
        const l = lines(fig, 312); l(46, on.some(Boolean) ? `layers: ${on.flatMap((o, k) => (o ? [k + 1] : [])).join(', ')}` : 'no layer', bold('yellow')); l(74, 'singular values:', START); l(96, L.map((x) => num(x.s, 2)).join(', '), BOLD); l(130, 'squared error:', START); l(152, num(err(), 2), bold('pink')); l(212, 'tap a layer: on or off', mute); l(236, 'blue: positive, pink: negative', mute);
      }
      const setup = () => { on = [false, true, true, true]; };
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Use two layers only, and make the squared error as small as possible.', setup, check: () => (n() !== 2 ? `$${n()}$ layers are on.` : err() < 27.1 || `it is $${num(err(), 2)}$. Two other layers are better.`), hint: 'Which layers have the largest singular values?', why: 'The layers $3$ and $4$ are missing. The error is the sum of the squares of their singular values, $4.88^2+1.79^2\\approx27$.' },
          { goal: 'Switch off only one layer, so that the squared error is about $24$. Think before you tap.', setup: () => { on = [true, true, true, true]; }, check: () => (n() !== 3 ? 'one layer must be off.' : Math.abs(err() - 23.8) < 1 || `it is $${num(err(), 2)}$.`), hint: '$24$ is almost $25=5^2$.', why: 'The squared error is the square of the singular value that is missing, and $4.88^2\\approx23.8$.' },
          { goal: 'Use two layers only, and bring the squared error below $25$.', setup, impossible: true, check: () => (n() !== 2 ? `$${n()}$ layers are on.` : `it is $${num(err(), 2)}$.`), why: 'The best pair gives $27$. And no other sum of two layers, of whatever kind, does better. This is the theorem of Eckart and Young.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The main axis.
  axis: {
    height: 300,
    desc: 'Six yellow points and a green one that the reader moves, with a line through their mean. The variance along the line and the variance across it always add up to the same number.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3.6, 3.6]), ys: /** @type {Pt} */ ([-3.6, 3.6]), w: 240, h: 240 }, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys), HOME = /** @type {Pt} */ ([0.5, -0.5]); let g = HOME; const change = () => { goals.update(); draw(); }, s = slider(fig, 'ax-a', 24, (v) => `${5 * v}°`, change), P = () => [...CLOUD, g], S = (a = 5 * s.get()) => spread(P(), a), top = () => Math.max(...Array.from({ length: 36 }, (_, i) => S(5 * i).along)), slope = () => S(45).along - S(135).along;
      function draw() {
        s.show(); fig.clear(); C.frame([-2, 0, 2], [0]); under(C, [-2, 0, 2], -3.6); const { m, along, across } = S(), a = (s.get() * Math.PI) / 36, c = Math.cos(a), d = Math.sin(a), k = Math.min(...[[c, m[0]], [d, m[1]]].flatMap(([u, q]) => (Math.abs(u) < 1e-9 ? [] : [(3.6 - Math.sign(u) * q) / Math.abs(u)]))), k2 = Math.min(...[[c, m[0]], [d, m[1]]].flatMap(([u, q]) => (Math.abs(u) < 1e-9 ? [] : [(3.6 + Math.sign(u) * q) / Math.abs(u)])));
        C.line([[m[0] - k2 * c, m[1] - k2 * d], [m[0] + k * c, m[1] + k * d]], pen('blue', 3)); for (const [x, y] of P()) { const t = (x - m[0]) * c + (y - m[1]) * d; C.line([[x, y], [m[0] + t * c, m[1] + t * d]], pen('pink', 2, '4 3')); } for (const p of CLOUD) C.dot(p, 6, paint('yellow')); C.dot(m, 4, paint('ink')); handle(C, D, 'g', 'the green point', g, { sx: 0.25, sy: 0.25, x: [-3.25, 3.25], y: [-3.25, 3.25], color: paint('green'), say: () => `${num(g[0])}, ${num(g[1])}` }, (z) => { g = z; change(); });
        const l = lines(fig, 312); l(46, `variance along the line: ${num(along, 2)}`, bold('blue')); l(70, `variance across: ${num(across, 2)}`, bold('pink')); l(94, `sum: ${num(along + across, 2)}`, BOLD); l(136, 'share along the line:', START); l(158, `${num((100 * along) / (along + across), 1)} %`, bold('blue')); l(212, 'small dot: the mean', mute); l(236, 'dashed: distance to the line', mute);
      }
      const setup = () => { g = HOME; s.set(24); }, home = () => near(g[0], HOME[0]) && near(g[1], HOME[1]);
      const goals = fig.goals({
        state: () => [g, s.get()],
        targets: [
          { goal: 'Do not move the point, and turn the line so that the variance along it is as large as possible.', setup, check: () => (!home() ? 'put the green point back to $(0.5,-0.5)$.' : S().along > top() - 1e-9 || `it is $${num(S().along, 2)}$ and can be larger.`), hint: 'Make the dashed lines short.', why: 'In this direction one sees most of the cloud. At the same time the squared distances to the line have their smallest sum.' },
          { goal: 'Move the green point so that the best direction goes <em>down</em> to the right.', setup, check: () => slope() < -1e-9 || 'the best direction still goes up to the right.', hint: 'One point can have a lot of influence if it is far away.', why: 'The distances are squared. So one far point can outvote six others. Before one trusts the main axis one should look for such points.' },
          { goal: 'Do not move the point, and turn the line so that the sum of both variances changes.', setup, impossible: true, check: () => (!home() ? 'put the green point back to $(0.5,-0.5)$.' : `the sum is $${num(S().along + S().across, 2)}$.`), why: 'By the theorem of Pythagoras each point has the squared distance to the mean = (part along)² + (part across)². The sum does not depend on the line.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Calm functions on a network.
  calm: {
    height: 300,
    desc: 'A network of two triangles with a bridge. Each of the six dots has a number, its height. The energy is the sum of the squared differences along the lines. The quotient of the energy and the sum of the squares says how restless the numbers are.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-1, 6.1]), ys: /** @type {Pt} */ ([-2.5, 2.5]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), X = [0, 1, 2, 3.5, 4.5, 5.5]; let f = [1, -1, 1, -1, 1, -1]; const change = () => { goals.update(); draw(); }, sum = () => f.reduce((a, b) => a + b, 0), sq = () => f.reduce((a, b) => a + b * b, 0), q = () => energy(TRIANGLES, f) / sq();
      function draw() {
        fig.clear(); C.frame([], [0]); for (const y of [-2, -1, 1, 2]) { C.line([[-0.35, y], [6.1, y]], pen('line', 0.7)); C.text([-0.35, y], num(y), small, -11, 5); }
        for (const [i, j] of TRIANGLES) { const bow = j - i === 2 ? 0.45 : 0; C.line(span(0, 1, bow ? 24 : 1).map((t) => [X[i] + t * (X[j] - X[i]), f[i] + t * (f[j] - f[i]) + 4 * bow * t * (1 - t) * (f[i] + f[j] >= 0 ? 1 : -1)]), near(f[i], f[j]) ? pen('mute', 2) : pen('pink', 3)); }
        f.forEach((v, i) => handle(C, D, `f${i}`, `the number at dot ${i + 1}`, [X[i], v], { sy: 0.5, y: [-2, 2], color: paint(i < 3 ? 'yellow' : 'blue'), say: () => num(v) }, (z) => { f = f.map((o, j) => (j === i ? z[1] : o)); change(); }));
        const l = lines(fig, 312); l(46, `sum of the numbers: ${num(sum())}`, near(sum(), 0) ? BOLD : bold('pink')); l(80, `energy: ${num(energy(TRIANGLES, f))}`, bold('pink')); l(104, `sum of the squares: ${num(sq())}`, START); l(138, sq() ? `quotient: ${num(q(), 3)}` : 'all numbers are 0', bold('green')); l(212, 'pink line: its ends differ', mute); l(236, 'grey line: they are equal', mute);
      }
      const setup = () => { f = [1, -1, 1, -1, 1, -1]; }, bad = () => (!sq() ? 'not all numbers may be $0$.' : !near(sum(), 0) ? `the sum must be $0$, it is $${num(sum())}$.` : '');
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Keep the sum $0$, and make the quotient smaller than $0.7$.', setup, check: () => bad() || q() < 0.7 || `it is $${num(q(), 3)}$.`, hint: 'Along how many lines must the numbers change?', why: 'If one triangle is up and the other is down, only the bridge has different ends.' },
          { goal: 'Keep the sum $0$, and make the quotient smaller than $0.45$.', setup: () => { f = [1, 1, 1, -1, -1, -1]; }, check: () => bad() || q() < 0.45 || `it is $${num(q(), 3)}$.`, hint: 'The big jump at the bridge is expensive. Let it be smaller than the numbers far away from it.', why: 'With $2,2,1,-1,-2,-2$ the quotient is $\\frac8{18}\\approx0.444$. The best numbers come from an eigenvector.' },
          { goal: 'Keep the sum $0$, and make the quotient smaller than $0.43$.', setup: () => { f = [1, 1, 1, -1, -1, -1]; }, impossible: true, check: () => bad() || `it is $${num(q(), 3)}$.`, why: 'The smallest possible quotient is the second eigenvalue, $\\frac{5-\\sqrt{17}}2\\approx0.438$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two groups.
  groups: {
    height: 300,
    desc: 'Five points in the middle and twelve points on a ring around them. Two methods split them into two groups: by the nearer of two centres, or by a network in which near points are connected.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3, 3]), ys: /** @type {Pt} */ ([-3, 3]), w: 240, h: 240 }, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys), W = [0.3, 0.5, 0.7, 0.9, 1.2, 1.5]; let k = 'two', c = /** @type {Pt[]} */ ([[-1.5, 0], [1.5, 0]]); const change = () => { goals.update(); draw(); }, a = fig.choice('gp-m', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'gp-w', 4, (v) => `w = ${num(W[v])}`, change);
      const cut = () => split(RING, W[s.get()]), side = () => (k === 'net' ? cut().side : RING.map(([x, y]) => (x - c[0][0]) ** 2 + (y - c[0][1]) ** 2 <= (x - c[1][0]) ** 2 + (y - c[1][1]) ** 2)), wrong = () => { const n = side().filter((v, i) => v === i < 5).length; return Math.min(n, RING.length - n); };
      function draw() {
        a(); s.show(); fig.clear(); C.frame([], []); const v = side(); if (k === 'net') { const { W: M } = cut(); M.forEach((r, i) => r.forEach((x, j) => { if (j < i && x > 0.1) C.line([RING[i], RING[j]], pen('mute', 0.6 + 2 * x)); })); } RING.forEach((p, i) => C.dot(p, 6, paint(v[i] ? 'blue' : 'pink'))); if (k === 'two') c.forEach((p, i) => handle(C, D, `c${i}`, i ? 'the green centre' : 'the yellow centre', p, { sx: 0.25, sy: 0.25, x: [-2.75, 2.75], y: [-2.75, 2.75], color: paint(i ? 'green' : 'yellow'), say: () => `${num(p[0])}, ${num(p[1])}` }, (z) => { c = c.map((o, j) => (j === i ? z : o)); change(); }));
        const l = lines(fig, 312), n = wrong(); l(46, `blue: ${v.filter(Boolean).length}, pink: ${v.filter((x) => !x).length}`, BOLD); l(80, n ? `${n} ${n === 1 ? 'point is' : 'points are'} in the wrong group` : 'middle and ring are separated', bold(n ? 'pink' : 'green')); if (k === 'net') { l(114, `second eigenvalue: ${num(cut().l, 3)}`, START); l(188, 'a line: weight above 0.1', mute); l(212, 'thicker: larger weight', mute); } else { l(188, 'yellow and green: two centres', mute); l(212, 'blue: nearer to yellow', mute); } l(236, 'pink: the other group', mute);
      }
      const setup = () => { k = 'two'; c = [[-1.5, 0], [1.5, 0]]; s.set(4); };
      const goals = fig.goals({
        state: () => [k, c, s.get()],
        targets: [
          { goal: 'Take the network, and separate the middle from the ring.', setup, check: () => (k !== 'net' ? 'take the network.' : wrong() === 0 || `$${wrong()}$ points are in the wrong group.`), hint: 'Only near neighbours should be connected.', why: 'With a small $w$ the ring holds together along its neighbours, and almost no weight goes from the ring to the middle.' },
          { goal: 'Take the two centres, and use both colours, and bring the number of wrong points down to $7$.', setup, check: () => (k !== 'two' ? 'take the two centres.' : new Set(side()).size < 2 ? 'all points have the same colour.' : wrong() <= 7 || `$${wrong()}$ points are in the wrong group.`), hint: 'Put one centre into the middle and the other one not too far from it.', why: 'The border is a straight line halfway between the centres. At least a part of the ring always stays on the side of the middle.' },
          { goal: 'Take the two centres, and separate the middle from the ring.', setup, impossible: true, check: () => (k !== 'two' ? 'take the two centres.' : `$${wrong()}$ points are in the wrong group.`), why: 'The points that are nearer to one centre than to the other lie on one side of a straight line. But the ring goes all the way round the middle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The rank of pages.
  surf: {
    height: 300,
    desc: 'Five web pages A to E with arrows for links. The reader chooses the links of page E and the probability α to follow a link. The figure shows the share of time that a random visitor spends on each page.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-5, 5], [-4.8, 4.8]), Z = /** @type {Pt[]} */ ([[-3.4, 2.8], [3.4, 2.8], [3.4, -2.6], [-3.4, -2.6], [0, -1.9]]), AL = [0, 0.5, 0.85, 1]; let e = [2]; const change = () => { goals.update(); draw(); }, s = slider(fig, 'su-a', 2, (v) => `α = ${num(AL[v])}`, change), r = () => ranks([...WEB, e], AL[s.get()]), first = (/** @type {number} */ i) => r().every((x, j) => j === i || x < r()[i] - 1e-6);
      const link = (/** @type {number} */ i, /** @type {number} */ j, /** @type {string} */ hue) => { const p = Z[i], q = Z[j], n = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / n, (q[1] - p[1]) / n], o = 0.32; arrow(C.plane, [p[0] + 0.95 * u[0] - o * u[1], p[1] + 0.95 * u[1] + o * u[0]], [(n - 2) * u[0], (n - 2) * u[1]], paint(hue), C.at, 3); };
      function draw() {
        s.show(); fig.clear(); C.plane.path(corners(-5, -4.8, 10, 9.6).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); WEB.forEach((L, i) => L.forEach((j) => link(i, j, 'mute'))); for (const j of e) link(4, j, 'yellow'); const R = r(); Z.forEach((z, i) => { C.dot(z, 17, paint(i === 4 ? 'yellow' : 'ink')); C.dot(z, 14, 'var(--inset)'); C.text(z, 'ABCDE'[i], { 'font-weight': 700, fill: i === 4 ? paint('yellow') : paint('ink') }, 0, 5); C.text(z, num(R[i], 3), { ...THICK, ...mid('green') }, 0, i < 2 ? -24 : 34); if (i < 4) C.plane.tap(`p${i}`, `a link from E to ${'ABCDE'[i]}`, e.includes(i), corners(z[0] - 0.9, z[1] - 0.9, 1.8, 1.8).map(C.at), () => { e = e.includes(i) ? e.filter((x) => x !== i) : [...e, i].sort(); change(); }); });
        const l = lines(fig, 312), o = R.map((x, i) => ({ x, i })).sort((p, q) => q.x - p.x); l(46, `E links to: ${e.length ? e.map((i) => 'ABCDE'[i]).join(', ') : 'no page'}`, bold('yellow')); l(80, 'order by rank:', BOLD); o.forEach(({ x, i }, k) => l(104 + 20 * k, `${k + 1}. ${'ABCDE'[i]}: ${num(x, 3)}`, bold('green'))); l(236, 'tap A, B, C or D: link from E', mute);
      }
      const setup = () => { e = [2]; s.set(2); }, a85 = () => s.get() === 2;
      const goals = fig.goals({
        state: () => [e, s.get()],
        targets: [
          { goal: 'Page $E$ is yours. Take $\\alpha=0.85$, and choose its links so that $E$ itself comes first.', setup, check: () => (!a85() ? 'take $\\alpha=0.85$.' : first(4) || '$E$ is not first.'), hint: 'Which page sends its visitors back to you?', why: 'If $E$ links only to $D$, and $D$ only to $E$, the visitor stays with these two until the next jump. Search engines have to look for such tricks.' },
          { goal: 'Take $\\alpha=0.85$, let $C$ be first, and give $D$ more than $0.1$.', setup, check: () => (!a85() ? 'take $\\alpha=0.85$.' : !first(2) ? '$C$ is not first.' : r()[3] > 0.1 || `$D$ has $${num(r()[3], 3)}$.`), hint: 'Only $E$ can send visitors to $D$.', why: 'With links to $C$ and $D$, each gets half of what $E$ has to give. With more links the share would become too small.' },
          { goal: 'Take $\\alpha=0.85$, and bring one page below $0.03$.', setup, impossible: true, check: () => (!a85() ? 'take $\\alpha=0.85$.' : `the smallest rank is $${num(Math.min(...r()), 3)}$.`), why: 'With the probability $0.15$ the visitor jumps to one of the five pages by chance. So each page gets at least $\\frac{0.15}5=0.03$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A random sketch.
  sketch: {
    height: 300,
    desc: 'The error that is left if a matrix with 12 singular values is described by l columns. Green: the best possible choice. Yellow: l random mixtures of its columns.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-1.15, 8.4]), ys: /** @type {Pt} */ ([-0.04, 1.06]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 'fast', seed = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('sk-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'sk-l', 2, (v) => `l = ${v}`, change); fig.press('sk-go', () => { seed++; change(); });
      const total = () => FALL[k].reduce((t, x) => t + x * x, 0), best = (/** @type {number} */ l) => FALL[k].slice(l).reduce((t, x) => t + x * x, 0) / total(), got = (/** @type {number} */ l) => sketch(FALL[k], l, seed) / total(), pc = (/** @type {number} */ x) => `${num(100 * x, 2)} %`;
      function draw() {
        a(); s.show(); fig.clear(); C.frame([0, 2, 4, 6, 8], [0]); under(C, [0, 2, 4, 6, 8], -0.04); for (const y of [0.5, 1]) { C.line([[0, y], [8.4, y]], pen('line', 0.7)); C.text([0, y], num(y), small, -15, 5); } const l0 = s.get(), n = [0, 1, 2, 3, 4, 5, 6, 7, 8]; C.line(n.map((i) => [i, best(i)]), pen('green', 3)); C.line(n.map((i) => [i, got(i)]), pen('yellow', 3)); C.dot([l0, best(l0)], 6, paint('green')); C.dot([l0, got(l0)], 6, paint('yellow'));
        const l = lines(fig, 312); l(46, `${l0} random ${l0 === 1 ? 'mixture' : 'mixtures'}, try ${seed}`, BOLD); l(80, 'error, as a share of the whole:', START); l(104, `random: ${pc(got(l0))}`, bold('yellow')); l(128, `best possible: ${pc(best(l0))}`, bold('green')); l(212, 'across: the number l', mute); l(236, 'up: the error', mute);
      }
      const setup = () => { k = 'fast'; seed = 1; s.set(2); };
      const goals = fig.goals({
        state: () => [k, seed, s.get()],
        targets: [
          { goal: 'Take the fast list, and bring the error of the random mixtures below $1\\,\\%$.', setup, check: () => (k !== 'fast' ? 'take the fast list.' : got(s.get()) < 0.01 || `it is $${num(100 * got(s.get()), 2)}\\,\\%$.`), hint: 'Take more mixtures.', why: 'The best choice needs $4$ columns for this. With one or two more, random mixtures are good enough.' },
          { goal: 'Take the slow list, and bring the error of the random mixtures below $20\\,\\%$.', setup, check: () => (k !== 'slow' ? 'take the slow list.' : got(s.get()) < 0.2 || `it is $${num(100 * got(s.get()), 2)}\\,\\%$.`), hint: 'You may also take new random numbers.', why: 'Here even the best choice needs $7$ of $12$ columns, and random mixtures need $8$ and some luck. If the singular values fall slowly, no method can make the matrix much smaller.' },
          { goal: 'Take three mixtures that are better than the best possible choice of three columns.', setup, impossible: true, check: () => (s.get() !== 3 ? 'take $l=3$.' : `random $${num(100 * got(3), 2)}\\,\\%$, best $${num(100 * best(3), 2)}\\,\\%$.`), why: 'The random method also gives a matrix of rank $3$. By Eckart and Young no matrix of rank $3$ is nearer than the sum of the first three layers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A few places for all.
  places: {
    height: 300,
    desc: 'Eight places on a line in two groups. The reader chooses some of them. The curve shows how much of each place cannot be described by the chosen ones.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-1.6, 8.8]), ys: /** @type {Pt} */ ([-0.05, 1.08]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let Z = [0, 1]; const change = () => { goals.update(); draw(); }, at = () => Z.map((i) => SPOTS[i]), err = () => SPOTS.reduce((s, x) => s + left(at(), x), 0) / SPOTS.length;
      function draw() {
        fig.clear(); C.frame([], [0]); for (const y of [0.5, 1]) { C.line([[-0.5, y], [8.8, y]], pen('line', 0.7)); C.text([-0.5, y], num(y), small, -14, 5); } const v = at(); C.line(span(-0.5, 8.8, 186).map((x) => [x, left(v, x)]), pen('blue', 3)); SPOTS.forEach((x, i) => { const h = left(v, x), on = Z.includes(i); if (h > 1e-6) C.line([[x, 0], [x, h]], pen('pink', 4)); C.dot([x, 0], on ? 8 : 5, paint(on ? 'yellow' : 'ink')); C.text([x, 0], String(i + 1), small, 0, 27); C.plane.tap(`s${i}`, `place ${i + 1}`, on, corners(x - 0.42, 0, 0.84, 1).map(C.at), () => { Z = on ? Z.filter((o) => o !== i) : [...Z, i].sort(); change(); }); });
        const l = lines(fig, 312); l(46, Z.length ? `chosen: ${Z.map((i) => i + 1).join(', ')}` : 'nothing is chosen', bold('yellow')); l(80, `mean error: ${num(err(), 3)}`, bold('pink')); l(114, `numbers to store: ${8 * Z.length}`, START); l(136, 'instead of 64', START); l(212, 'tap a place to choose it', mute); l(236, 'pink: its error', mute);
      }
      const setup = () => { Z = [0, 1]; };
      const goals = fig.goals({
        state: () => Z,
        targets: [
          { goal: 'Choose two places with a mean error below $0.53$.', setup, check: () => (Z.length !== 2 ? 'choose two places.' : err() < 0.53 || `it is $${num(err(), 3)}$.`), hint: 'Each group needs somebody who speaks for it.', why: 'One place in the inner part of each group is best. Two places in the same group know nothing about the other one.' },
          { goal: 'Choose four places with a mean error below $0.205$.', setup, check: () => (Z.length !== 4 ? 'choose four places.' : err() < 0.205 || `it is $${num(err(), 3)}$.`), hint: 'Two in each group. Neighbours are similar.', why: 'Every other place is enough to describe the ones between them quite well.' },
          { goal: 'Choose a place, and let the error at this place itself be more than $0$.', setup, impossible: true, check: () => 'at each chosen place the error is $0$.', why: 'A chosen place describes itself exactly.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
