// ABOUTME: The figures of the page on the conjecture of Birch and Swinnerton-Dyer: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/birch-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, span = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** The curves y² + y = x³ + ax² + bx + c: their conductor N, rank r, real period, regulator and number of torsion points. All their Tamagawa numbers are 1. */
export const CURVES = /** @type {Record<string, { f: number[], eq: string, N: number, r: number, omega: number, reg: number, tors: number }>} */ ({
  A: { f: [-1, 0, 0], eq: 'x³ − x²', N: 11, r: 0, omega: 6.34604652, reg: 1, tors: 5 },
  B: { f: [0, -1, 0], eq: 'x³ − x', N: 37, r: 1, omega: 5.98691729, reg: 0.05111141, tors: 1 },
  C: { f: [1, -2, 0], eq: 'x³ + x² − 2x', N: 389, r: 2, omega: 4.98042512, reg: 0.15246018, tors: 1 },
  D: { f: [0, -7, 6], eq: 'x³ − 7x + 6', N: 5077, r: 3, omega: 4.15168798, reg: 0.41714356, tors: 1 },
  S: { f: [-1, -929, -10595], eq: 'x³ − x² − 929x − 10595', N: 571, r: 0, omega: 0.43234126, reg: 1, tors: 1 },
});
/** The prime numbers up to n. @param {number} n */
export function primes(n) { const s = Array(n + 1).fill(true), out = /** @type {number[]} */ ([]); for (let i = 2; i <= n; i++) if (s[i]) { out.push(i); for (let j = i * i; j <= n; j += i) s[j] = false; } return out; }
/** The number of solutions of y² + y = x³ + ax² + bx + c modulo p, without the point at infinity. @param {number[]} f @param {number} p */
export function solutions(f, p) {
  const m = (/** @type {number} */ x) => ((x % p) + p) % p, [a, b, c] = f.map(m), sq = new Uint8Array(p); let k = 0;
  if (p === 2) { for (const x of [0, 1]) if ((x + a * x + b * x + c) % 2 === 0) k += 2; return k; }
  for (let i = 1; i <= p >> 1; i++) sq[(i * i) % p] = 1; for (let x = 0; x < p; x++) { const v = m(4 * m(m(m((x + a) * x) + b) * x + c) + 1); k += v === 0 ? 1 : sq[v] ? 2 : 0; } return k;
}
/** The coefficients a₀ = 0, a₁, …, aₙ of the L-function. @param {string} key @param {number} n */
export function coefficients(key, n) {
  const { f, N } = CURVES[key], a = Array(n + 1).fill(0), P = primes(n), L = Array(n + 1).fill(0); a[1] = 1;
  for (const p of P) { const t = p - solutions(f, p); let u = 1, v = t; for (let q = p; q <= n; q *= p) { L[q] = v; [u, v] = [v, t * v - (N % p ? p * u : 0)]; } }
  for (let k = 2; k <= n; k++) { const p = P.find((x) => k % x === 0) ?? k; let q = p; while (k % (q * p) === 0) q *= p; a[k] = q === k ? L[k] : a[q] * a[k / q]; } return a;
}
/** The gamma function (Lanczos). @param {number} z @returns {number} */
function gamma(z) { const C = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (z < 0.5) return PI / (Math.sin(PI * z) * gamma(1 - z)); const y = z - 1, t = y + 7.5; return Math.sqrt(2 * PI) * t ** (y + 0.5) * Math.exp(-t) * C.reduce((s, c, i) => s + c / (y + i + 1), 0.99999999999980993); }
const WAVES = /** @type {Record<string, { h: number, W: number[] }>} */ ({});
/** L(E, s) for real s, from the integral of the modular form over [1, ∞) and the functional equation. @param {string} key @param {number} s */
export function lvalue(key, s) {
  const { N, r } = CURVES[key], q = Math.sqrt(N), M = 300;
  if (!WAVES[key]) { const n = Math.ceil(4.5 * q) + 10, a = coefficients(key, n), h = Math.log(4 * q) / M; WAVES[key] = { h, W: span(0, M, M).map((i) => { const t = Math.exp(i * h); let v = 0; for (let k = 1; k <= n; k++) v += a[k] * Math.exp((-2 * PI * k * t) / q); return v * t; }) }; }
  if (s <= 0) return 0; const { h, W } = WAVES[key]; let v = 0; W.forEach((w, i) => { const u = (s - 1) * i * h; v += (i % M ? (i % 2 ? 4 : 2) : 1) * w * (r % 2 ? 2 * Math.sinh(u) : 2 * Math.cosh(u)); }); return ((v * h) / 3) * ((2 * PI) / q) ** s / gamma(s);
}
/** The first coefficient that is not 0 of L(E, s) at s = 1. @param {string} key */
export function leading(key) { const { r } = CURVES[key], at = (/** @type {number} */ h) => (lvalue(key, 1 + h) / h ** r + lvalue(key, 1 - h) / (-h) ** r) / 2; return r ? (4 * at(0.02) - at(0.04)) / 3 : lvalue(key, 1); }
const RISE = /** @type {Record<string, [number, number][]>} */ ({});
/** The points (log log p, log of the product of N_q/q for the primes q ≤ p). @param {string} key @param {number} [max] */
export function growth(key, max = 4096) { if (!RISE[key]) { let v = 0; RISE[key] = primes(max).filter((p) => CURVES[key].N % p).map((p) => { v += Math.log((solutions(CURVES[key].f, p) + 1) / p); return [Math.log(Math.log(p)), v]; }); } return RISE[key]; }
/** @typedef {{ x: [bigint, bigint], y: [bigint, bigint] } | null} Rat  a rational point; null is the point at infinity */
const gcd = (/** @type {bigint} */ a, /** @type {bigint} */ b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; }, low = (/** @type {bigint} */ n, /** @type {bigint} */ d) => { const g = gcd(n, d) * (d < 0n ? -1n : 1n); return /** @type {[bigint, bigint]} */ ([n / g, d / g]); };
/** −P on y² + y = …. @param {Rat} P @returns {Rat} */
export const opposite = (P) => P && { x: P.x, y: low(-P.y[0] - P.y[1], P.y[1]) };
/** P + Q on the curve y² + y = x³ + ax² + bx + c. @param {number[]} f @param {Rat} P @param {Rat} Q @returns {Rat} */
export function add(f, P, Q) {
  if (!P) return Q; if (!Q) return P; const [a, b] = [BigInt(f[0]), BigInt(f[1])], [x, X, y, Y] = [P.x, Q.x, P.y, Q.y], same = x[0] === X[0] && x[1] === X[1]; if (same && low(y[0] * Y[1] + Y[0] * y[1] + y[1] * Y[1], 1n)[0] === 0n) return null;
  const m = same ? low((3n * x[0] * x[0] + 2n * a * x[0] * x[1] + b * x[1] * x[1]) * y[1], x[1] * x[1] * (2n * y[0] + y[1])) : low((Y[0] * y[1] - y[0] * Y[1]) * x[1] * X[1], y[1] * Y[1] * (X[0] * x[1] - x[0] * X[1])), dd = m[1] * m[1] * x[1] * X[1], u = low(m[0] * m[0] * x[1] * X[1] - m[1] * m[1] * (a * x[1] * X[1] + x[0] * X[1] + X[0] * x[1]), dd), g = low(u[0] * x[1] - x[0] * u[1], u[1] * x[1]);
  return { x: u, y: low(-(y[0] * m[1] * g[1] + m[0] * g[0] * y[1] + y[1] * m[1] * g[1]), y[1] * m[1] * g[1]) };
}
/** nP for an integer n. @param {number[]} f @param {number} n @param {Rat} P @returns {Rat} */
export function times(f, n, P) { let R = /** @type {Rat} */ (null); const S = n < 0 ? opposite(P) : P; for (let i = 0; i < Math.abs(n); i++) R = add(f, R, S); return R; }
/** The heights of P = (−1, 1) and Q = (0, 0) on the curve C and their pairing. */
export const GRAM = [0.68666708, -0.26847849, 0.32700077];
/** The pairing of aP + bQ and cP + dQ. @param {number[]} v @param {number[]} w */
export const pair = ([a, b], [c, d]) => GRAM[0] * a * c + GRAM[1] * (a * d + b * c) + GRAM[2] * b * d;
/** The solutions (x, y) of 2y² = x⁴ − 17 modulo p. @param {number} p @returns {Pt[]} */
export function quartic(p) { const out = /** @type {Pt[]} */ ([]); for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((2 * y * y - ((x * x) % p) ** 2 + 17) % p === 0) out.push([x, y]); return out; }

/** A chart in a plane of pixels: the box from (l, b) with the size w × h shows x0 ≤ x ≤ x1 and y0 ≤ y ≤ y1. @param {any} P @param {number[]} box @param {Pt} X @param {Pt} Y */
function chart(P, [l, b, w, h], [x0, x1], [y0, y1]) {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([l + ((x - x0) / (x1 - x0)) * w, b + ((y - y0) / (y1 - y0)) * h]);
  const cut = (/** @type {Pt} */ [x, y], /** @type {Pt} */ [u, v]) => { const c = v > y1 ? y1 : v < y0 ? y0 : v, t = Math.abs(v - y) < 1e-12 ? 0 : (c - y) / (v - y); return at(x + t * (u - x), c); };
  return {
    at,
    /** The frame with the numbers xs below it and ys on its left. @param {number[]} xs @param {number[]} ys */
    frame(xs, ys) { P.path(corners(l, b, w, h), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (const x of xs) { P.path([at(x, y0), at(x, y1)], { stroke: paint(x ? 'line' : 'mute'), 'stroke-width': x ? 0.7 : 1 }); P.text([at(x, y0)[0], b], num(x), { ...mid('mute'), 'font-size': 12 }, 0, 14); } for (const y of ys) { P.path([at(x0, y), at(x1, y)], { stroke: paint(y ? 'line' : 'mute'), 'stroke-width': y ? 0.7 : 1 }); P.text([l, at(x0, y)[1]], num(y), { ...mid('mute'), 'font-size': 12 }, num(y).length > 3 ? -20 : -12, 4); } },
    /** The graph of f, cut off at the frame. @param {(x: number) => number} f @param {any} style @param {Pt} [part] */
    graph(f, style, [a, c] = [x0, x1]) { const Z = span(a, c, 480).map((x) => /** @type {Pt} */ ([x, f(x)])), ok = (/** @type {Pt} */ z) => z[1] >= y0 - 1e-9 && z[1] <= y1 + 1e-9; /** @type {Pt[]} */ let run = []; Z.forEach((z, i) => { if (ok(z)) { if (!run.length && i && !ok(Z[i - 1])) run.push(cut(z, Z[i - 1])); run.push(at(...z)); } else { if (run.length) run.push(cut(Z[i - 1], z)); if (run.length > 1) P.path(run, style); run = []; } }); if (run.length > 1) P.path(run, style); },
  };
}

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const NAMES = ['A', 'B', 'C', 'D'], HUES = /** @type {Record<string, string>} */ ({ A: 'green', B: 'blue', C: 'yellow', D: 'pink', S: 'violet' });
const show = (/** @type {[bigint, bigint]} */ [n, d]) => `${String(n).replace('-', '−')}${d === 1n ? '' : `/${d}`}`;
/** A grid of p × p places with marked points. @param {any} P @param {number} p @param {Pt[]} on @param {string} c */
function grid(P, p, on, c) { const s = 216 / p, r = Math.min(7, 0.36 * s), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([(z[0] - (p - 1) / 2) * s, (z[1] - (p - 1) / 2) * s]); for (let i = 0; i <= p; i++) { const t = (i - p / 2) * s; P.path([[t, -108], [t, 108]], { stroke: paint('line'), 'stroke-width': 0.6 }); P.path([[-108, t], [108, t]], { stroke: paint('line'), 'stroke-width': 0.6 }); } for (const z of on) P.dot(at(z), r, paint(c)); }

export const FIGURES = {
  // Multiples of a point.
  points: {
    height: 300, last: 250,
    desc: 'The curve B with an oval and an infinite branch. The multiples of the point (0, 0) are marked on it, and the last one is highlighted.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bs-n', 3, () => change()), change = () => { goals.update(); draw(); }, f = CURVES.B.f, G = /** @type {Rat} */ ({ x: [0n, 1n], y: [0n, 1n] }), ALL = Array.from({ length: 16 }, (_, i) => /** @type {{ x: [bigint, bigint], y: [bigint, bigint] }} */ (times(f, i + 1, G))), W = [-1.8, 3.2, -5.2, 4.6], at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([-142 + (284 * (x - W[0])) / (W[1] - W[0]), -126 + (252 * (y - W[2])) / (W[3] - W[2])]), real = (/** @type {{ x: [bigint, bigint], y: [bigint, bigint] }} */ z) => /** @type {Pt} */ ([Number(z.x[0]) / Number(z.x[1]), Number(z.y[0]) / Number(z.y[1])]), inside = (/** @type {Pt} */ z) => z[0] > W[0] && z[0] < W[1] && z[1] > W[2] && z[1] < W[3], g = (/** @type {number} */ x) => Math.sqrt(Math.max(0, 4 * (x ** 3 - x) + 1)) / 2;
      function draw() {
        const n = S.v; S.show(num(n)); fig.clear(); frame(P, 142, 126); for (const x of [-1, 0, 1, 2, 3]) P.path([at([x, W[2]]), at([x, W[3]])], { stroke: paint('line'), 'stroke-width': x ? 0.6 : 1.2 }); for (let y = -5; y <= 4; y++) P.path([at([W[0], y]), at([W[1], y])], { stroke: paint('line'), 'stroke-width': y ? 0.6 : 1.2 });
        const [e1, e2, e3] = [-1.1071598717, 0.2695944364, 0.8375654353], oval = span(0, PI, 60).map((t) => (e1 + e2) / 2 - ((e2 - e1) / 2) * Math.cos(t)); P.path([...oval.map((x) => at([x, -0.5 + g(x)])), ...[...oval].reverse().map((x) => at([x, -0.5 - g(x)]))], { stroke: paint('mute'), 'stroke-width': 2 });
        const X = span(0, 1, 60).map((u) => e3 + 2.36 * u * u), up = X.filter((x) => g(x) - 0.5 < W[3]), down = X.filter((x) => -g(x) - 0.5 > W[2]); P.path([...[...down].reverse().map((x) => at([x, -0.5 - g(x)])), ...up.map((x) => at([x, -0.5 + g(x)]))], { stroke: paint('mute'), 'stroke-width': 2 });
        for (let i = 0; i < n - 1; i++) { const z = real(ALL[i]); if (inside(z)) P.dot(at(z), 4.5, paint('blue')); } const z = real(ALL[n - 1]); if (inside(z)) P.dot(at(z), 8, paint('yellow'), WHITE);
        const l = lines(fig, 312), p = ALL[n - 1]; l(48, 'y² + y = x³ − x,  P = (0, 0)', BOLD); l(84, n === 1 ? 'the point P' : `the point ${n}P`, bold('yellow')); l(108, `x = ${show(p.x)}`); l(132, `y = ${show(p.y)}`); l(168, inside(z) ? 'yellow: this point' : 'it lies outside the picture', inside(z) ? { ...START, ...mid('yellow') } : START); l(204, 'blue: the multiples before it', { ...START, ...mid('blue') });
      }
      const start = () => { S.v = 3; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find the first multiple whose coordinates are not integers.', setup: start, check: () => S.v === 5 || (S.v < 5 ? 'its coordinates are integers.' : 'there is an earlier one.'), hint: 'The first four multiples are integer points.', why: 'It is $5P=\\bigl(\\frac14,-\\frac58\\bigr)$. The denominators are always a square $e^2$ and a cube $e^3$.' },
          { goal: 'Find a multiple with integer coordinates that lies outside the picture.', setup: start, check: () => S.v === 6 || (S.v < 5 ? 'this point lies in the picture.' : 'its coordinates are not integers.'), hint: 'It comes soon after the first fraction.', why: 'It is $6P=(6,14)$. Siegel proved that an elliptic curve has only finitely many integer points.' },
          { goal: 'Find a multiple that is the point $O$ at infinity.', setup: start, impossible: true, check: () => 'this is a point with finite coordinates.', why: 'The numbers get longer and longer, and no multiple ever returns. We can prove it: by a theorem of Mazur a point of finite order has an order of at most $12$, and the first twelve multiples are all different from $O$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Solutions modulo p.
  counts: {
    height: 300, last: 250,
    desc: 'A square with p columns and p rows. The marked places are the solutions of the equation modulo p.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), LIST = primes(31), S = slider(fig, 'bs-p', 3, () => change()); let k = 'B'; const change = () => { goals.update(); draw(); }, pick = fig.choice('bs-e', () => k, (/** @type {string} */ v) => { k = v; change(); }), p = () => LIST[S.v], n = () => solutions(CURVES[k].f, p()) + 1, a = () => p() + 1 - n();
      function draw() {
        pick(); S.show(num(p())); fig.clear(); frame(P, 114, 114); const q = p(), [A, B, C] = CURVES[k].f, on = /** @type {Pt[]} */ ([]); for (let x = 0; x < q; x++) for (let y = 0; y < q; y++) if ((y * y + y - x ** 3 - A * x * x - B * x - C) % q === 0) on.push([x, y]); grid(P, q, on, HUES[k]);
        const l = lines(fig, 312); l(48, `${k}: y² + y = ${CURVES[k].eq}`, bold(HUES[k])); l(84, `${on.length} solutions modulo ${q}`); l(108, `with O: N_{${q}} = ${n()}`, BOLD); l(144, `a_{${q}} = ${q} + 1 − ${n()} = ${neg(a())}`); l(168, `2 √${q} = ${(2 * Math.sqrt(q)).toFixed(2)}`); l(204, `N_{${q}} / ${q} = ${(n() / q).toFixed(2)}`, bold('yellow'));
      }
      const start = () => { k = 'B'; S.v = 3; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'For the curve $B$ find a prime with exactly $p+1$ points.', setup: start, check: () => (k !== 'B' ? 'take the curve $B$.' : a() === 0 || `$a_p$ is $${a()}$.`), hint: 'Then $a_p=0$. Try the primes between $10$ and $20$.', why: 'For $p=17$ and $p=19$ the curve has exactly as many points as a line. On average $a_p$ is small, but it is seldom $0$.' },
          { goal: 'Find a curve and a prime with $N_p/p\\ge1.8$.', setup: start, check: () => n() / p() >= 1.8 || `$N_p/p$ is $${(n() / p()).toFixed(2)}$.`, hint: 'For small primes the quotient can be large.', why: 'For small primes the bound $2\\sqrt p$ is large compared with $p$. So a single small prime says little: even the curve $A$ of rank $0$ has $5$ points modulo $2$. But $C$ and $D$ have large quotients for several primes.' },
          { goal: 'Find a curve and a prime with $|a_p|\\gt2\\sqrt p$.', setup: start, impossible: true, check: () => `$|a_p|$ is $${Math.abs(a())}$, and $2\\sqrt p$ is about $${(2 * Math.sqrt(p())).toFixed(2)}$.`, why: 'This is Hasse\'s theorem: $|a_p|\\le2\\sqrt p$ for each elliptic curve and each prime.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The growth of the product.
  product: {
    height: 300, last: 250,
    desc: 'Four rough curves: the logarithm of the product of the numbers N_p/p over the primes up to X, drawn over the logarithm of log X. A straight line has the chosen slope.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bs-k', 0, () => change()), T = slider(fig, 'bs-x', 12, () => change()); let k = 'B'; const change = () => { goals.update(); draw(); }, pick = fig.choice('bs-g', () => k, (/** @type {string} */ v) => { k = v; change(); }), C = chart(P, [-112, -94, 240, 206], [0.6, 2.2], [-1, 9]), top = () => 2 ** T.v;
      function draw() {
        pick(); S.show(num(S.v)); T.show(num(top())); fig.clear(); frame(P, 142, 126); C.frame([], [0, 2, 4, 6, 8]); for (const X of [10, 100, 1000]) { const z = C.at(Math.log(Math.log(X)), -1); P.path([z, [z[0], z[1] + 206]], { stroke: paint('line'), 'stroke-width': 0.7 }); P.text(z, String(X), { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }, 0, 16); }
        let end = 0; for (const c of NAMES) { const Z = growth(c).filter((_, i, A) => A[i][0] >= 0.6 && A[i][0] <= Math.log(Math.log(top()))), on = c === k; P.path(Z.map((z) => C.at(z[0], z[1])), { stroke: paint(HUES[c]), 'stroke-width': on ? 3 : 1.2 }); const z = Z[Z.length - 1]; P.text(C.at(z[0], z[1]), c, { ...NUM, 'font-size': 13, ...mid(HUES[c]), class: 'halo' }, T.v > 11 ? -8 : 10, -8); if (on) { end = Math.exp(z[1]); const m = Z.reduce((s, q) => s + q[1] - S.v * q[0], 0) / Z.length; C.graph((x) => m + S.v * x, { stroke: paint('ink'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }); } }
        const l = lines(fig, 312); l(48, `the curve ${k}, rank ${CURVES[k].r}`, bold(HUES[k])); l(84, `product for p ≤ ${top()}:`); l(108, end.toFixed(1), BOLD); l(144, `dashed: c · (log X)^{${S.v}}`); l(192, 'to the right: X'); l(216, 'upwards: log of the product');
      }
      const start = () => { k = 'B'; S.v = 0; T.v = 12; };
      const goals = fig.goals({
        state: () => [k, S.v, T.v],
        targets: [
          { goal: 'Take the curve $C$ up to $X=4096$, and find the slope that fits best.', setup: start, check: () => (k !== 'C' ? 'take the curve $C$.' : T.v < 12 ? 'take $X=4096$.' : S.v === 2 || (S.v < 2 ? 'the dashed line is not steep enough.' : 'the dashed line is too steep.')), hint: 'The dashed line should follow the curve from the left to the right.', why: 'The product grows like $(\\log X)^2$, and the rank of $C$ is $2$. This is a measurement and not a proof.' },
          { goal: 'Find the curve whose product grows most slowly, and the slope that fits to it.', setup: start, check: () => (k !== 'A' ? 'another curve grows more slowly.' : S.v === 0 || 'the dashed line is too steep.'), hint: 'It has only finitely many rational points.', why: 'The curve $A$ has the rank $0$. Its product moves up and down, but it does not seem to grow without bound.' },
          { goal: 'Find an $X$ for which the picture proves that the rank of $C$ is $2$.', setup: start, impossible: true, check: () => `the picture uses only the primes up to $${top()}$.`, why: 'A finite number of primes proves nothing about the limit. We can add a multiple of all these primes to the coefficients. The new curve has the same numbers $N_p$ for $p\\le X$, but it can have a different rank.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The L-function at s = 1.
  order: {
    height: 300, last: 250,
    desc: 'The graph of the L-function of a curve, divided by a power of s − 1, for s between 0 and 2. The point s = 1 is marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bs-o', 0, () => change()); let k = 'B'; const change = () => { goals.update(); draw(); }, pick = fig.choice('bs-l', () => k, (/** @type {string} */ v) => { k = v; change(); }), C = chart(P, [-112, -94, 240, 206], [0, 2], [-1, 2.2]), r = () => CURVES[k].r, value = () => (S.v < r() ? 0 : S.v > r() ? NaN : leading(k));
      function draw() {
        pick(); S.show(num(S.v)); fig.clear(); frame(P, 142, 126); C.frame([0, 0.5, 1, 1.5, 2], [-1, 0, 1, 2]); const F = (/** @type {number} */ s) => lvalue(k, s) / (s - 1) ** S.v, st = { stroke: paint(HUES[k]), 'stroke-width': 2.5 }; C.graph(F, st, [0, 0.985]); C.graph(F, st, [1.015, 2]); const v = value(); if (!Number.isNaN(v)) { const j = (/** @type {number} */ s) => /** @type {Pt} */ (C.at(s, F(s))); P.path([j(0.985), C.at(1, v), j(1.015)], st); P.dot(C.at(1, v), 7, paint(HUES[k]), WHITE); }
        const l = lines(fig, 312), top = S.v ? `L(${k}, s) / (s − 1)${S.v > 1 ? `^{${S.v}}` : ''}` : `L(${k}, s)`; l(48, top, bold(HUES[k])); l(84, Number.isNaN(v) ? 'no value at s = 1:' : `value at s = 1: ${v ? v.toFixed(4) : '0'}`, BOLD); if (Number.isNaN(v)) l(108, 'we have divided too often'); l(144, `the rank of ${k} is ${r()}`); l(180, `sign of ${k}: ${r() % 2 ? '−1' : '+1'}`); l(216, 'to the right: s');
      }
      const start = () => { k = 'B'; S.v = 0; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take the curve $B$ and divide until the value at $s=1$ is a number different from $0$.', setup: start, check: () => (k !== 'B' ? 'take the curve $B$.' : S.v === 1 || (S.v < 1 ? 'the value is $0$.' : 'there is no value at $s=1$.')), hint: 'The graph goes through $0$ with a slope.', why: 'So $L(B,s)$ has a simple zero, and $L\'(B,1)\\approx0.306$. The rank of $B$ is $1$.' },
          { goal: 'Find a curve for which we must divide exactly twice.', setup: start, check: () => (S.v !== 2 ? 'divide by $(s-1)^2$.' : r() === 2 || (r() < 2 ? 'this is too often for this curve.' : 'the value is still $0$.')), hint: 'Its graph touches the axis at $s=1$.', why: 'It is the curve $C$ of rank $2$. The value is about $0.759$.' },
          { goal: 'Find a curve with the sign $-1$ whose $L$-function is not $0$ at $s=1$.', setup: start, impossible: true, check: () => (S.v ? 'look at $L$ itself, without dividing.' : r() % 2 === 0 ? 'the sign of this curve is $+1$.' : 'the value is $0$.'), why: 'The functional equation compares $s$ with $2-s$. For $s=1$ and the sign $-1$ it says that a number is equal to its negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The lattice of rational points.
  lattice: {
    height: 300, last: 250,
    desc: 'The rational points of the curve C as a lattice in the plane. The square of the distance to the centre is the height. Two vectors v and w span a parallelogram.',
    draw(fig) {
      const U = 66, a0 = Math.sqrt(GRAM[0]), b0 = GRAM[1] / a0, c0 = Math.sqrt(GRAM[2] - b0 * b0), P = fig.plane(152, 140, 1, 142, 126, true), at = (/** @type {number[]} */ [a, b]) => /** @type {Pt} */ ([U * (a * a0 + b * b0), U * b * c0]), back = (/** @type {Pt} */ z) => { const b = Math.round(z[1] / U / c0); return [Math.round((z[0] / U - b * b0) / a0), b]; }, fits = (/** @type {number[]} */ v) => { const z = at(v); return Math.abs(z[0]) < 134 && Math.abs(z[1]) < 118 && (v[0] !== 0 || v[1] !== 0); }, room = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const z = at([p[0] + q[0], p[1] + q[1]]); return fits(p) && Math.abs(z[0]) < 141 && Math.abs(z[1]) < 125; }; let v = [1, 0], w = [0, 1]; const change = () => { goals.update(); draw(); }, det = () => v[0] * w[1] - v[1] * w[0], reg = () => det() ** 2 * CURVES.C.reg, name = (/** @type {number[]} */ [a, b]) => { const one = (/** @type {number} */ x, /** @type {string} */ s) => `${Math.abs(x) === 1 ? '' : Math.abs(x)}${s}`; return `${a ? `${a < 0 ? '−' : ''}${one(a, 'P')}` : ''}${b ? `${a ? (b < 0 ? ' − ' : ' + ') : b < 0 ? '−' : ''}${one(b, 'Q')}` : ''}`; };
      const place = (/** @type {number[]} */ u) => { const z = /** @type {any} */ (add(CURVES.C.f, times(CURVES.C.f, u[0], { x: [-1n, 1n], y: [1n, 1n] }), times(CURVES.C.f, u[1], { x: [0n, 1n], y: [0n, 1n] }))), s = `${name(u)} = (${show(z.x)}, ${show(z.y)})`; return s.length < 27 ? s : name(u); };
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path([[0, 0], at(v), at([v[0] + w[0], v[1] + w[1]]), at(w)], { close: 1, fill: wash('green', 26), stroke: 'none' });
        for (let a = -6; a <= 6; a++) for (let b = -4; b <= 4; b++) if (fits([a, b])) P.dot(at([a, b]), 3.5, paint('mute')); P.dot([0, 0], 5, paint('ink')); P.text([0, 0], 'O', { ...NUM, ...mid('ink'), class: 'halo' }, -13, 17);
        for (const [u, c] of /** @type {[number[], string][]} */ ([[v, 'blue'], [w, 'yellow']])) P.path([[0, 0], at(u)], { stroke: paint(c), 'stroke-width': 3 });
        const drag = (/** @type {string} */ key, /** @type {number[]} */ u, /** @type {string} */ color, /** @type {number[]} */ other, /** @type {(q: number[]) => void} */ set) => P.drag(key, key, at(u), { step: 1, r: 8, color, ok: (/** @type {Pt} */ z) => room(back(z), other), say: () => name(u), by: (/** @type {Pt} */ d) => { let q = [u[0] + Math.sign(d[0]), u[1] + Math.sign(d[1])]; if (!q[0] && !q[1]) q = [q[0] + Math.sign(d[0]), q[1] + Math.sign(d[1])]; return at(room(q, other) ? q : u); } }, (/** @type {Pt} */ z) => { const q = back(z); if (!room(q, other) || (q[0] === u[0] && q[1] === u[1])) return; set(q); change(); }); drag('v', v, paint('blue'), w, (q) => { v = q; }); drag('w', w, paint('yellow'), v, (q) => { w = q; });
        const l = lines(fig, 312), n = (/** @type {number} */ x) => neg(+x.toFixed(3) + 0); l(48, `v = ${place(v)}`, bold('blue')); l(72, `w = ${place(w)}`, bold('yellow')); l(108, `heights: ${n(pair(v, v))} and ${n(pair(w, w))}`); l(132, `pairing: ${n(pair(v, w))}`); l(168, `determinant: ${reg().toFixed(4)}`, bold('green')); l(192, det() ? (Math.abs(det()) === 1 ? 'v and w are a basis' : `they generate 1/${Math.abs(det())} of all points`) : 'v and w lie on one line'); l(228, 'drag the ends of v and w');
      }
      const start = () => { v = [1, 0]; w = [0, 1]; };
      const goals = fig.goals({
        state: () => [...v, ...w],
        targets: [
          { goal: 'Find a different basis, in which one vector is not $\\pm P$ or $\\pm Q$.', setup: start, check: () => (Math.abs(det()) !== 1 ? '$v$ and $w$ are not a basis.' : [v, w].some((u) => u[0] && u[1]) || 'both vectors are $\\pm P$ or $\\pm Q$.'), hint: 'Add one vector to the other one.', why: 'The parallelogram has a different form, but the same area. So the determinant is the same.' },
          { goal: 'Make the determinant four times as large as for a basis.', setup: start, check: () => Math.abs(det()) === 2 || (det() ? `it is $${det() ** 2}$ times as large.` : 'the determinant is $0$.'), hint: 'The area must be twice as large.', why: 'Now $v$ and $w$ generate only half of the points. The determinant is the square of the area.' },
          { goal: 'Make a determinant that is smaller than for a basis, but not $0$.', setup: start, impossible: true, check: () => (det() ? `it is $${det() ** 2 === 1 ? 'the same as for a basis' : `${det() ** 2}\\text{ times as large}`}$.`.replace('$the same as for a basis$', 'the same as for a basis') : 'the determinant is $0$.'), why: 'The area is an integer multiple of the area for a basis. So the regulator is the smallest determinant that is not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A curve with points everywhere locally.
  local: {
    height: 300, last: 250,
    desc: 'A square with p columns and p rows. The marked places are the solutions of 2y² = x⁴ − 17 modulo p.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), LIST = primes(47), S = slider(fig, 'bs-q', 2, () => change()), change = () => { goals.update(); draw(); }, p = () => LIST[S.v];
      function draw() {
        const q = p(), Z = quartic(q); S.show(num(q)); fig.clear(); frame(P, 114, 114); grid(P, q, Z, 'violet'); const l = lines(fig, 312), z = Z[0]; l(48, '2y² = x⁴ − 17', bold('violet')); l(84, `solutions modulo ${q}: ${Z.length}`, BOLD); l(108, `one of them: x = ${z[0]}, y = ${z[1]}`); l(144, `2 · ${z[1]}² − ${z[0]}⁴ + 17 = ${neg(2 * z[1] ** 2 - z[0] ** 4 + 17)}`); l(168, `= ${neg((2 * z[1] ** 2 - z[0] ** 4 + 17) / q)} · ${q}`); l(204, 'rational solutions: none', bold('pink'));
      }
      const start = () => { S.v = 2; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a prime for which $x=0$, $y=0$ is a solution.', setup: start, check: () => p() === 17 || '$17$ is not $0$ modulo this prime.', hint: 'Then $17$ must be $0$ modulo $p$.', why: 'Only $p=17$ is possible. This prime plays a special role in the proof that there is no rational solution.' },
          { goal: 'Find a prime with more than $40$ solutions.', setup: start, check: () => quartic(p()).length > 40 || `there are $${quartic(p()).length}$ solutions.`, hint: 'The number of solutions is roughly $p$, with a deviation of at most about $2\\sqrt p$.', why: 'As for an elliptic curve, the number of solutions is close to $p$.' },
          { goal: 'Find a prime modulo which there is no solution.', setup: start, impossible: true, check: () => `there are $${quartic(p()).length}$ solutions.`, why: 'There are solutions modulo each prime and each power of a prime, and also real solutions. Still there is no rational solution. No test with a single prime can discover this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Both sides of the formula.
  formula: {
    height: 300, last: 250,
    desc: 'Two bars. The left one shows the first coefficient of the L-function, the right one the product of the other numbers with the chosen order of the Tate–Shafarevich group.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bs-m', 2, () => change()); let k = 'B'; const change = () => { goals.update(); draw(); }, pick = fig.choice('bs-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), one = () => (CURVES[k].omega * CURVES[k].reg) / CURVES[k].tors ** 2, fit = () => Math.abs(S.v * one() / leading(k) - 1) < 0.01;
      function draw() {
        pick(); S.show(num(S.v)); fig.clear(); frame(P, 142, 126); const L = leading(k), R = S.v * one(), h = 48 / Math.max(L / (k === 'S' ? 4 : 1), 1e-9), y = -96; P.path([[-130, y], [130, y]], { stroke: paint('mute'), 'stroke-width': 1.2 }); for (const [x, v, c, t] of /** @type {[number, number, string, string][]} */ ([[-60, L, 'yellow', 'L-function'], [60, R, fit() ? 'green' : 'blue', 'product']])) { P.path(corners(x - 34, y, 68, v * h), { close: 1, fill: paint(c), stroke: 'none' }); P.text([x, y], t, { ...NUM, 'font-size': 13, ...mid('mute') }, 0, 19); P.text([x, y + v * h], v.toFixed(4), { ...NUM, 'font-size': 13, ...mid('ink') }, 0, -7); }
        const l = lines(fig, 312), E = CURVES[k]; l(48, `${k}: N = ${E.N}, rank ${E.r}`, bold(HUES[k])); l(84, `real period: ${E.omega.toFixed(4)}`); l(108, `regulator: ${E.reg === 1 ? 1 : E.reg.toFixed(4)}`); l(132, `points of finite order: ${E.tors}`); l(156, `order of Ш: ${S.v}`, BOLD); l(192, fit() ? 'both sides agree' : 'the sides are different', bold(fit() ? 'green' : 'pink')); l(228, 'all Tamagawa numbers are 1');
      }
      const start = () => { k = 'B'; S.v = 2; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take the curve $B$ and make both sides equal.', setup: start, check: () => (k !== 'B' ? 'take the curve $B$.' : fit() || 'the product is too large.'), hint: 'The group Ш can be trivial.', why: 'For $B$ both sides are $0.3060$, with a trivial group Ш. For this curve of rank $1$ the formula is not only measured but proved.' },
          { goal: 'Find a curve for which the group Ш must have the order $4$.', setup: start, check: () => (S.v !== 4 ? 'take the order $4$.' : fit() || 'for this curve the product is too large.'), hint: 'This curve has the rank $0$ and only one rational point.', why: 'The curve $S$ has a very small real period, but $L(S,1)\\approx1.729$ is four times as large. The missing factor is $|Ш|=4$.' },
          { goal: 'Find a curve for which the group Ш has the order $2$.', setup: start, impossible: true, check: () => (S.v !== 2 ? 'take the order $2$.' : 'for this curve the sides are different.'), why: 'If Ш is finite, then its order is always the square of an integer. This was proved by Cassels.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
