// ABOUTME: The figures of the page on heights in arithmetic geometry: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/height-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { arrow } from './plane-chart.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, LOG = Math.log, span = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), near = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) < 1e-9;
/** The greatest common divisor. @param {number} a @param {number} b @returns {number} */
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** The contributions of ∞, 2, 3 and 5 to the height of [a : b], after both coordinates are multiplied by 2^i 3^j 5^k. a and b are coprime. @param {number} a @param {number} b @param {number[]} e */
export const local = (a, b, [i, j, k]) => [LOG(Math.max(Math.abs(a), Math.abs(b)) * 2 ** i * 3 ** j * 5 ** k), -i * LOG(2), -j * LOG(3), -k * LOG(5)].map((v) => v + 0);
/** All numbers of degree 1 or 2 with a height of at most log 1.9, each as { d, H, z }, with H = e^h and z in the complex plane. @type {{ d: number, H: number, z: Pt }[]} */
export const NUMBERS = (() => {
  const out = /** @type {{ d: number, H: number, z: Pt }[]} */ ([]);
  for (const p of [-1, 0, 1]) out.push({ d: 1, H: 1, z: [p, 0] });
  for (let a = 1; a <= 3; a++) for (let b = -7; b <= 7; b++) for (let c = -3; c <= 3; c++) {
    const D = b * b - 4 * a * c; if (!c || gcd(gcd(a, b), c) !== 1 || (D >= 0 && Number.isInteger(Math.sqrt(D)))) continue;
    const s = Math.sqrt(Math.abs(D)), z = /** @type {Pt[]} */ ([1, -1].map((e) => (D < 0 ? [-b / 2 / a + 0, (e * s) / 2 / a] : [(-b + e * s) / 2 / a, 0]))), H = Math.sqrt(a * z.reduce((m, w) => m * Math.max(1, Math.hypot(...w)), 1));
    if (H <= 1.9 + 1e-9) for (const w of z) out.push({ d: 2, H, z: w });
  }
  return out;
})();
/** Three maps of degree 2 from the projective line to itself. @type {Record<string, (a: number, b: number) => Pt>} */
export const MAPS = { s: (a, b) => [a * a, b * b], i: (a, b) => [a * a + b * b, 2 * a * b], j: (a, b) => [a * a - b * b, 2 * a * b] };
/** The image of a/b under a map: [numerator, denominator, common factor that was cancelled]. @param {string} k @param {number} a @param {number} b */
export const image = (k, a, b) => { const [x, y] = MAPS[k](a, b), d = gcd(x, y) * (y < 0 ? -1 : 1); return [x / d + 0, y / d + 0, Math.abs(d)]; };
/** h(f(P)) − 2h(P) for P = a/b in lowest terms. @param {string} k @param {number} a @param {number} b */
export const excess = (k, a, b) => { const [x, y] = image(k, a, b); return LOG(Math.max(Math.abs(x), Math.abs(y))) - 2 * LOG(Math.max(Math.abs(a), Math.abs(b))) + 0; };
/** The logarithm of a large integer. @param {bigint} n */
const big = (n) => { const s = (n < 0n ? -n : n).toString(); return LOG(+s.slice(0, 15)) + Math.max(0, s.length - 15) * Math.LN10; };
/** A point P on y² = x³ + ax + b, with its canonical height. @type {Record<string, { a: bigint, b: bigint, x: bigint, y: bigint, hat: number, top: number, name: string }>} */
export const POINTS = {
  p: { a: -1n, b: 1n, x: 1n, y: 1n, hat: 0.0498, top: 8, name: 'y² = x³ − x + 1' },
  q: { a: 0n, b: -2n, x: 3n, y: 5n, hat: 1.3496, top: 200, name: 'y² = x³ − 2' },
  t: { a: 0n, b: 1n, x: 2n, y: 3n, hat: 0, top: 2, name: 'y² = x³ + 1' },
};
/** The x-coordinates of P, 2P, …, NP as fractions [p, q], or null for O. @param {string} k @param {number} N @returns {(bigint[] | null)[]} */
export function multiples(k, N) {
  const { a, x, y } = POINTS[k], red = (/** @type {bigint[]} */ [n, d]) => { let u = n < 0n ? -n : n, v = d < 0n ? -d : d; while (v) [u, v] = [v, u % v]; if (d < 0n) u = -u; return [n / u, d / u]; };
  const sub = (/** @type {bigint[]} */ p, /** @type {bigint[]} */ q) => red([p[0] * q[1] - q[0] * p[1], p[1] * q[1]]), mul = (/** @type {bigint[]} */ p, /** @type {bigint[]} */ q) => red([p[0] * q[0], p[1] * q[1]]), out = /** @type {(bigint[] | null)[]} */ ([]);
  /** @type {bigint[][] | null} */ let Q = null; const P = [[x, 1n], [y, 1n]];
  for (let n = 1; n <= N; n++) {
    if (!Q) Q = P;
    else {
      const same = Q[0][0] === x && Q[0][1] === 1n;
      if (same && Q[1][0] !== y * Q[1][1]) Q = null;
      else { const up = same ? [3n * x * x + a, 1n] : sub(Q[1], P[1]), low = same ? [2n * y, 1n] : sub(Q[0], P[0]), l = mul(up, [low[1], low[0]]), X = sub(sub(mul(l, l), Q[0]), P[0]); Q = [X, sub(mul(l, sub(P[0], X)), P[1])]; }
    }
    out.push(Q && Q[0]);
  }
  return out;
}
/** The height of a fraction, and 0 for the point O. @param {bigint[] | null} x */
export const tall = (x) => (x ? Math.max(0, big(x[1]), x[0] ? big(x[0]) : 0) : 0);
/** The roots of a polynomial with leading coefficient first. @param {number[]} c @returns {Pt[]} */
export function roots(c) {
  const n = c.length - 1, mul = (/** @type {Pt} */ a, /** @type {Pt} */ b) => /** @type {Pt} */ ([a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]); let z = Array.from({ length: n }, (_, i) => /** @type {Pt} */ ([1.1 * Math.cos((2 * PI * i) / n + 0.4), 1.1 * Math.sin((2 * PI * i) / n + 0.4)]));
  for (let t = 0; t < 400; t++) { let move = 0; z = z.map((x, i) => { let v = /** @type {Pt} */ ([c[0], 0]), w = /** @type {Pt} */ ([c[0], 0]); for (let k = 1; k <= n; k++) { v = mul(v, x); v[0] += c[k]; } z.forEach((y, j) => { if (j !== i) w = mul(w, [x[0] - y[0], x[1] - y[1]]); }); const m = w[0] ** 2 + w[1] ** 2 || 1e-30, d = [(v[0] * w[0] + v[1] * w[1]) / m, (v[1] * w[0] - v[0] * w[1]) / m]; move = Math.max(move, Math.hypot(...d)); return [x[0] - d[0], x[1] - d[1]]; }); if (move < 1e-14) break; }
  return z;
}
/** The four roots of x⁴ + ax³ + bx² + ax + 1, from y = x + 1/x. @param {number} a @param {number} b @returns {Pt[]} */
export const mirror = (a, b) => {
  const D = a * a - 4 * (b - 2), s = Math.sqrt(Math.abs(D)), out = /** @type {Pt[]} */ ([]);
  for (const e of [1, -1]) { const [u, v] = D >= 0 ? [(-a + e * s) / 2, 0] : [-a / 2, (e * s) / 2], re = u * u - v * v - 4, im = 2 * u * v, m = Math.hypot(re, im), p = Math.sqrt(Math.max(0, m + re) / 2), q = (im < 0 ? -1 : 1) * Math.sqrt(Math.max(0, m - re) / 2); for (const f of [1, -1]) out.push([(u + f * p) / 2 + 0, (v + f * q) / 2 + 0]); }
  return out;
};
/** Lehmer's polynomial. */
export const LEHMER = [1, 1, 0, -1, -1, -1, -1, -1, 0, 1, 1];
/** The Mahler measure of a monic polynomial with these roots. @param {Pt[]} z */
export const mahler = (z) => z.reduce((m, w) => m * Math.max(1, Math.hypot(...w)), 1);
/** The number of rational points with H(x) ≤ 2^k, for k = 0, 1, …, 10, on a circle, on y² + y = x³ + x² − 2x, and on y² = x(x − 1)(x − 2)(x − 5)(x − 6). For the circle, H is the common denominator. @type {Record<string, number[]>} */
export const COUNTS = { g: [4, 4, 4, 12, 20, 44, 76, 164, 316, 668, 1292], e: [7, 9, 15, 19, 27, 29, 37, 41, 47, 55, 55], c: [3, 4, 6, 8, 10, 10, 10, 10, 10, 10, 10] };
/** ĥ of P = (−1, 1), Q = (0, 0) and the pairing of both, on y² + y = x³ + x² − 2x. */
export const GRAM = { p: 0.6867, q: 0.327, pq: -0.2685 };
/** ĥ(mP + nQ). @param {Pt} z */
export const hat = ([m, n]) => GRAM.p * m * m + GRAM.q * n * n + 2 * GRAM.pq * m * n;
/** The radical of n: the product of its prime divisors. @param {number} n */
export function rad(n) { let r = 1; for (let p = 2; p * p <= n; p++) if (n % p === 0) { r *= p; while (n % p === 0) n /= p; } return n > 1 ? r * n : r; }
/** The quality log c / log rad(abc) of a + b = c. @param {number} a @param {number} c */
export const quality = (a, c) => LOG(c) / LOG(rad(a) * rad(c - a) * rad(c));
/** The conjugates of three numbers: a primitive n-th root of unity, the n-th root of 2, and a root of xⁿ − x − 1. @param {string} k @param {number} n @returns {Pt[]} */
export const orbit = (k, n) => (k === 'x' ? roots(Array.from({ length: n + 1 }, (_, i) => (i ? 0 : 1) - (i >= n - 1 ? 1 : 0))) : Array.from({ length: n }, (_, i) => i + 1).filter((i) => k === 'r' || gcd(i, n) === 1).map((i) => { const r = k === 'r' ? 2 ** (1 / n) : 1; return /** @type {Pt} */ ([r * Math.cos((2 * PI * i) / n), r * Math.sin((2 * PI * i) / n)]); }));
/** The largest angle between neighbours, in degrees. @param {Pt[]} z */
export const gap = (z) => { const a = z.map(([x, y]) => Math.atan2(y, x)).sort((x, y) => x - y); return (Math.max(...a.map((v, i) => (i ? v - a[i - 1] : v - a[a.length - 1] + 2 * PI))) * 180) / PI; };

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
    /** The area between the graph of f and the axis over [a, c]. @param {(x: number) => number} f @param {Pt} part @param {any} style */
    area(f, [a, c], style) { P.path([at(a, 0), ...span(a, c, 240).map((x) => at(x, f(x))), at(c, 0)], { close: 1, ...style }); },
  };
}

const LAT = /** @type {Pt[]} */ ([[Math.sqrt(GRAM.p), 0], [GRAM.pq / Math.sqrt(GRAM.p), Math.sqrt(GRAM.q - GRAM.pq ** 2 / GRAM.p)]]), spot = (/** @type {Pt} */ [m, n]) => /** @type {Pt} */ ([m * LAT[0][0] + n * LAT[1][0], n * LAT[1][1]]);
/** The point mP + nQ as text. @param {Pt} z */
const combo = ([m, n]) => { const t = (/** @type {number} */ k, /** @type {string} */ s) => (Math.abs(k) === 1 ? '' : Math.abs(k)) + s; return !m && !n ? 'O' : (m ? (m < 0 ? '−' : '') + t(m, 'P') : '') + (n ? (n < 0 ? (m ? ' − ' : '−') : m ? ' + ' : '') + t(n, 'Q') : ''); };
/** A frame with axes for the complex plane. @param {any} P @param {number} W @param {number} H */
const field = (P, W, H) => { P.path(corners(-W, -H, 2 * W, 2 * H), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); P.path([[-W, 0], [W, 0]], { stroke: paint('line'), 'stroke-width': 1.2 }); P.path([[0, -H], [0, H]], { stroke: paint('line'), 'stroke-width': 1.2 }); };

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Rescaling the coordinates of a point.
  local: {
    height: 300, last: 250,
    desc: 'Four bars for the contributions of the ordinary absolute value and of the primes 2, 3 and 5 to the height of a point. Bars above the line are positive, bars below it are negative.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = ['ha-i', 'ha-j', 'ha-k'].map((id, n) => slider(fig, id, n < 2 ? 1 : 0, () => change())), PT = /** @type {Record<string, Pt>} */ ({ a: [2, 3], b: [5, 4], c: [1, 6] }); let k = 'a'; const change = () => { goals.update(); draw(); }, show = fig.choice('ha-p', () => k, (/** @type {string} */ v) => { k = v; change(); }), e = () => S.map((s) => s.v), v = () => local(...PT[k], e()), txt = (/** @type {number} */ n) => { const [i, j, l] = e(), up = 2 ** Math.max(0, i) * 3 ** Math.max(0, j) * 5 ** Math.max(0, l), low = 2 ** Math.max(0, -i) * 3 ** Math.max(0, -j) * 5 ** Math.max(0, -l), g = gcd(n * up, low); return `${(n * up) / g}${low / g > 1 ? `/${low / g}` : ''}`; };
      function draw() {
        show(); S.forEach((s) => s.show(num(s.v))); fig.clear(); const C = chart(P, [-104, -92, 236, 206], [0, 4], [-6, 9]); C.frame([], [-5, 0, 5]); const V = v(), T = ['∞', '2', '3', '5'];
        V.forEach((h, i) => { const c = i ? 'green' : 'blue'; if (Math.abs(h) > 1e-9) P.path([C.at(i + 0.2, 0), C.at(i + 0.8, 0), C.at(i + 0.8, h), C.at(i + 0.2, h)], { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.5 }); P.text(C.at(i + 0.5, -6), T[i], { ...thick(c), 'font-size': 14 }, 0, 16); });
        const l = lines(fig, 312), f = (/** @type {number} */ x) => (Math.abs(x) < 5e-4 ? '0' : x.toFixed(3).replace('-', '−')); l(48, `[${PT[k][0]} : ${PT[k][1]}] = [${txt(PT[k][0])} : ${txt(PT[k][1])}]`, bold('yellow')); l(84, `∞: ${f(V[0])}`, bold('blue')); [2, 3, 5].forEach((p, i) => l(108 + 24 * i, `${p}: ${f(V[i + 1])}`, bold('green'))); l(180, 'all other primes: 0'); l(216, `sum: ${f(V.reduce((s, x) => s + x, 0))} = log ${Math.max(...PT[k])}`, BOLD);
      }
      const set = (/** @type {number[]} */ w) => () => { k = 'a'; S.forEach((s, i) => { s.v = w[i]; }); }, zero = (/** @type {number} */ x) => Math.abs(x) < 1e-9;
      const goals = fig.goals({
        state: () => [k, ...e()],
        targets: [
          { goal: 'Make the contributions of all primes $0$.', setup: set([1, 1, 0]), check: () => v().slice(1).every(zero) || 'at least one prime has a contribution.', hint: 'The coordinates must be integers without a common factor.', why: 'Now the coordinates are coprime integers. For each prime at least one of them is not divisible by $p$, so the larger $p$-adic absolute value is $1$. The whole height comes from the ordinary absolute value.' },
          { goal: 'Take the point $[2:3]$. Make the contribution of $\\infty$ equal to $0$.', setup: set([0, 0, 0]), check: () => (k !== 'a' ? 'choose the point $[2:3]$.' : zero(v()[0]) || 'the bar of $\\infty$ is not $0$.'), hint: 'The larger coordinate must be $1$.', why: 'For the coordinates $\\bigl(\\frac23,1\\bigr)$ the ordinary absolute value contributes $\\log1=0$. The prime $3$ sees the denominator and contributes $\\log3$.' },
          { goal: 'Take the point $[2:3]$. Make the sum different from $\\log3$.', setup: set([0, 0, 0]), impossible: true, check: () => (k !== 'a' ? 'choose the point $[2:3]$.' : 'the sum is $\\log3$.'), why: 'The factor $\\lambda$ adds $\\log|\\lambda|_v$ to each contribution. By the product formula these numbers have the sum $0$. So the height belongs to the point and not to the coordinates.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Numbers of bounded height and degree.
  list: {
    height: 300, last: 250,
    desc: 'The complex plane with the unit circle and a point for each algebraic number of the chosen degree and height. Rational numbers are pink, quadratic numbers are yellow.',
    draw(fig) {
      const U = 34, P = fig.plane(152, 140, U, 142 / U, 126 / U), S = slider(fig, 'hb-b', 6, () => change()); let k = '2'; const change = () => { goals.update(); draw(); }, show = fig.choice('hb-d', () => k, (/** @type {string} */ v) => { k = v; change(); }), B = () => 1 + S.v / 10, set = () => NUMBERS.filter((n) => n.d <= +k && n.H <= B() + 1e-9);
      function draw() {
        show(); S.show(num(B())); fig.clear(); field(P, 142 / U, 126 / U); P.ring([0, 0], 1, { stroke: paint('mute'), 'stroke-width': 1.2 }); const A = set(); for (const d of [2, 1]) for (const n of A) if (n.d === d) P.dot(n.z, d === 1 ? 4.5 : 3, paint(d === 1 ? 'pink' : 'yellow'));
        const l = lines(fig, 312), one = A.filter((n) => n.d === 1).length; l(48, `degree ${k === '1' ? '1' : '1 or 2'}`, BOLD); l(72, `h ≤ log ${num(B())} = ${S.v ? LOG(B()).toFixed(3) : '0'}`, BOLD); l(120, `rational: ${one}`, bold('pink')); l(144, `quadratic: ${A.length - one}`, bold('yellow')); l(192, `together: ${A.length} numbers`, BOLD);
      }
      const start = () => { k = '2'; S.v = 6; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'The number $\\frac{1+\\sqrt5}2$ has the height $0.241$. Make the set as small as possible, but keep this number.', setup: start, check: () => (k === '1' ? 'this number has the degree $2$.' : S.v < 3 ? 'the bound is smaller than $0.241$.' : S.v === 3 || 'a smaller bound is possible.'), hint: 'We need $\\log B\\ge0.241$.', why: 'For $B=1.3$ there are $13$ numbers. Four of them are new: $\\frac{\\pm1\\pm\\sqrt5}2$. All others have the height $0$.' },
          { goal: 'Make a set with exactly three numbers.', setup: start, check: () => set().length === 3 || `there are $${set().length}$ numbers.`, hint: 'Allow only one of the two degrees.', why: 'A fraction $\\frac pq$ has the height $\\log\\max(|p|,|q|)$. For $B\\lt2$ only $0,1,-1$ remain.' },
          { goal: 'Allow the degree $2$. Find a bound for which $i$ is not in the set.', setup: start, impossible: true, check: () => (k === '1' ? 'allow the degree $2$.' : '$i$ is in the set.'), why: 'The powers of $i$ are $i,-1,-i,1$, so $4h(i)=h(i^4)=h(1)=0$. The height of $i$ is $0$, the smallest possible value. The same is true for all roots of unity.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Heights of the images under a map.
  map: {
    height: 300, last: 250,
    desc: 'A chart. Each point stands for a fraction P with numerator and denominator up to 12. Its place to the right is the height of P, its place upwards is the height of the image minus twice the height of P. The chosen fraction is yellow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'hc-a', 2, () => change()), D = slider(fig, 'hc-b', 3, () => change()); let k = 'i'; const change = () => { goals.update(); draw(); }, show = fig.choice('hc-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), pt = () => { const g = gcd(A.v, D.v); return /** @type {Pt} */ ([A.v / g + 0, D.v / g]); };
      function draw() {
        show(); A.show(num(A.v)); D.show(num(D.v)); fig.clear(); const C = chart(P, [-90, -92, 222, 206], [0, 2.6], [-1, 1]), seen = new Set(), pos = (/** @type {number} */ a, /** @type {number} */ b) => C.at(LOG(Math.max(Math.abs(a), b)), excess(k, a, b)); C.frame([0, 1, 2], [-1, 0, 1]);
        for (let b = 1; b <= 12; b++) for (let a = 0; a <= 12; a++) if (gcd(a, b) === 1) { const z = pos(a, b), t = z.map((x) => x.toFixed(1)).join(); if (!seen.has(t)) { seen.add(t); P.dot(z, 2.5, paint('blue')); } }
        const [a, b] = pt(), [x, y, d] = image(k, a, b), l = lines(fig, 312), fr = (/** @type {number} */ p, /** @type {number} */ q) => (q === 0 ? '∞' : q === 1 ? num(p) : `${num(p)}/${q}`), e = excess(k, a, b); P.dot(pos(a, b), 7, paint('yellow'), { stroke: 'var(--inset)', 'stroke-width': 2 });
        l(48, `P = ${fr(a, b)}`, bold('yellow')); l(72, `f(P) = ${fr(x, y)}`, bold('yellow')); l(108, d > 1 ? `cancelled: the factor ${d}` : 'nothing cancels'); l(144, `h(P) = ${LOG(Math.max(Math.abs(a), b)).toFixed(3)}`); l(168, `h(f(P)) = ${LOG(Math.max(Math.abs(x), Math.abs(y))).toFixed(3)}`); l(204, 'h(f(P)) − 2h(P) ='); l(228, near(e, 0) ? '0' : e.toFixed(3).replace('-', '−'), bold('blue'));
      }
      const set = (/** @type {string} */ v) => () => { k = v; A.v = 2; D.v = 3; }, need = (/** @type {string} */ v, /** @type {string} */ s) => (k === v ? '' : `choose $f(x)=${s}$.`), now = () => `the difference is $${near(excess(k, ...pt()), 0) ? '0' : excess(k, ...pt()).toFixed(3)}$.`, I = '\\frac{x^2+1}{2x}', J = '\\frac{x^2-1}{2x}';
      const goals = fig.goals({
        state: () => [k, A.v, D.v],
        targets: [
          { goal: `Take $f(x)=${I}$. Find a fraction for which a common factor cancels.`, setup: set('i'), check: () => need('i', I) || image(k, ...pt())[2] > 1 || 'nothing cancels.', hint: 'When are $a^2+b^2$ and $2ab$ both even?', why: 'If $a$ and $b$ are both odd, then $a^2+b^2$ and $2ab$ are even. No larger common factor is possible for coprime $a$ and $b$. So this map loses at most $\\log2$ in this way.' },
          { goal: `Take $f(x)=${I}$. Make the difference larger than $0.6$.`, setup: set('i'), check: () => need('i', I) || excess(k, ...pt()) > 0.6 || now(), hint: 'The fraction must be close to $1$ or $-1$, and nothing may cancel.', why: 'For $\\frac{11}{12}$ the image is $\\frac{265}{264}$, and $265$ is almost $2\\cdot12^2$. The difference is always smaller than $\\log2=0.693$, because $a^2+b^2\\le2\\max(|a|,|b|)^2$.' },
          { goal: `Take $f(x)=${J}$. Make the difference smaller than $-1$.`, setup: set('j'), impossible: true, check: () => need('j', J) || now(), why: 'The larger of $|a^2-b^2|$ and $|2ab|$ is at least $0.82\\max(|a|,|b|)^2$, and at most a factor $2$ cancels. So the difference is at least $\\log0.41=-0.89$. This holds for all fractions, not only for those in the figure.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Heights of the multiples of a point.
  tate: {
    height: 300, last: 250,
    desc: 'A chart with the numbers n from 0 to 12 to the right and the height of the x-coordinate of nP upwards. The points lie close to a parabola, the canonical height times n squared.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'hd-n', 2, () => change()); let k = 'q'; const M = /** @type {Record<string, (bigint[] | null)[]>} */ ({ p: multiples('p', 12), q: multiples('q', 12), t: multiples('t', 12) }), change = () => { goals.update(); draw(); }, show = fig.choice('hd-p', () => k, (/** @type {string} */ v) => { k = v; change(); }), h = (/** @type {number} */ n) => tall(M[k][n - 1]), n = () => S.v;
      function draw() {
        show(); S.show(num(n())); fig.clear(); const { hat: c, top, name } = POINTS[k], C = chart(P, [-90, -92, 222, 206], [0, 12.5], [0, top]); C.frame([0, 4, 8, 12], [0, top / 2, top]); C.graph((x) => c * x * x, { stroke: paint('green'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }); for (let i = 1; i <= 12; i++) if (h(i) <= top) P.dot(C.at(i, h(i)), i === n() ? 7 : 4, paint(i === n() ? 'yellow' : 'blue'), i === n() ? { stroke: 'var(--inset)', 'stroke-width': 2 } : undefined);
        const x = M[k][n() - 1], l = lines(fig, 312), dig = (/** @type {bigint} */ b) => b.toString().replace('-', '').length, s = x ? (x[1] === 1n ? x[0].toString() : x.join('/')).replace('-', '−') : ''; l(48, name, BOLD); l(84, n() === 1 ? 'x(P):' : `x(${n()}P):`, bold('yellow')); l(108, !x ? `${n()}P = O` : s.length < 20 ? s : `fraction with ${dig(x[0])}`, bold('yellow')); l(132, s.length < 20 ? '' : `and ${dig((x ?? [1n, 1n])[1])} digits`, bold('yellow')); l(168, `height: ${h(n()) ? h(n()).toFixed(3) : '0'}`, bold('blue')); l(192, `divided by n²: ${h(n()) ? (h(n()) / n() ** 2).toFixed(3) : '0'}`, bold('blue')); l(228, `limit: ${c ? c.toFixed(3) : '0'}`, bold('green'));
      }
      const start = () => { k = 'q'; S.v = 2; }, now = () => `the quotient is $${(h(n()) / n() ** 2).toFixed(3)}$.`;
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take the point $(3,5)$ on $y^2=x^3-2$. Make the height divided by $n^2$ differ from the limit by less than $0.005$.', setup: start, check: () => (k !== 'q' ? 'choose the point $(3,5)$.' : Math.abs(h(n()) / n() ** 2 - POINTS.q.hat) < 0.005 || now()), hint: 'Larger $n$ are better.', why: 'The height of $nP$ differs from $\\hat h(P)n^2$ by a bounded number. After the division by $n^2$ this error becomes small.' },
          { goal: 'Find a point $P$ for which the limit is $0$.', setup: start, check: () => k === 't' || 'the limit is not $0$.', hint: 'Choose a point with only a few different multiples.', why: 'For $P=(2,3)$ on $y^2=x^3+1$ we have $6P=O$. The multiples repeat, so their heights are bounded, and the limit is $0$.' },
          { goal: 'Make the height of $nP$ differ from $n^2$ times the limit by more than $2$.', setup: start, impossible: true, check: () => `the difference is $${Math.abs(h(n()) - POINTS[k].hat * n() ** 2).toFixed(2)}$.`, why: 'For each curve there is one bound for the difference that works for all points. You see it in the figure: the points stay close to the parabola, although their heights grow without a bound.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Mahler measure of a polynomial.
  roots: {
    height: 300, last: 250,
    desc: 'The complex plane with the unit circle and the roots of a polynomial. Roots outside the circle are pink, the other roots are blue.',
    draw(fig) {
      const U = 44, P = fig.plane(152, 140, U, 142 / U, 126 / U), A = slider(fig, 'he-a', -2, () => change()), D = slider(fig, 'he-b', -1, () => change()); let k = 'four'; const change = () => { goals.update(); draw(); }, show = fig.choice('he-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), L = roots(LEHMER), Z = () => (k === 'four' ? mirror(A.v, D.v) : L), M = () => mahler(Z());
      function draw() {
        show(); A.show(num(A.v)); D.show(num(D.v)); fig.clear(); field(P, 142 / U, 126 / U); P.ring([0, 0], 1, { stroke: paint('green'), 'stroke-width': 1.5 }); const z = Z(), W = 142 / U, out = z.filter((w) => Math.hypot(...w) > 1 + 1e-6); let far = 0; for (const w of z) { if (Math.abs(w[0]) > W - 0.1) { far++; continue; } P.dot(w, 5, paint(Math.hypot(...w) > 1 + 1e-6 ? 'pink' : 'blue')); }
        const l = lines(fig, 312), t = (/** @type {number} */ c, /** @type {string} */ s) => (c ? ` ${c < 0 ? '−' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}${s}` : ''); if (k === 'four') { l(48, `x⁴${t(A.v, 'x³')}`, BOLD); l(72, `${t(D.v, 'x²')}${t(A.v, 'x')} + 1`.trim(), BOLD); } else { l(48, "Lehmer's polynomial", BOLD); l(72, 'of degree 10', BOLD); }
        l(120, `roots outside: ${out.length}`, bold('pink')); if (far) l(144, `${far} of them outside the frame`); l(180, `M = ${M().toFixed(4)}`, bold('green')); l(204, `log M / ${z.length} = ${near(M(), 1) || M() < 1 + 1e-6 ? '0' : (LOG(M()) / z.length).toFixed(4)}`);
      }
      const start = () => { k = 'four'; A.v = -2; D.v = -1; }, four = () => (k === 'four' ? '' : 'choose the polynomial of degree $4$.'), now = () => `$M=${M().toFixed(4)}$.`;
      const goals = fig.goals({
        state: () => [k, A.v, D.v],
        targets: [
          { goal: 'Find $a\\ne0$ and $b$ such that no root lies outside of the circle.', setup: start, check: () => four() || (!A.v ? '$a$ is $0$.' : M() < 1 + 1e-6 || now()), hint: 'Try $a=b=1$.', why: 'For $a=b=1$ the polynomial is $\\frac{x^5-1}{x-1}$, and its roots are the fifth roots of unity except $1$. By the theorem of Kronecker the roots are roots of unity whenever $M=1$ and no root is $0$.' },
          { goal: 'Find $a$ and $b$ with $1\\lt M\\lt1.8$.', setup: start, check: () => four() || (M() < 1 + 1e-6 ? '$M$ is $1$.' : M() < 1.8 || now()), hint: 'Take small numbers, with a negative $b$.', why: 'For $a=b=-1$ there is one root outside of the circle, at $1.7221$, one inside at $\\frac1{1.7221}$, and two on the circle.' },
          { goal: 'Find $a$ and $b$ with $1\\lt M\\lt1.7$.', setup: start, impossible: true, check: () => four() || (M() < 1 + 1e-6 ? '$M$ is $1$.' : now()), why: 'If $M\\lt1.7$, then the coefficients of the polynomial are bounded: $|a|\\le4M$ and $|b|\\le6M$. So there are only finitely many cases, and we can test all of them. The smallest value above $1$ is $1.7221$. In a higher degree smaller values exist, as the polynomial of Lehmer shows.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Rational points on three curves.
  count: {
    height: 300, last: 250,
    desc: 'A chart with the bound B to the right and the number of rational points of height up to B upwards. Both axes show powers of two. The circle has a rising line, the elliptic curve a slowly rising line, and the curve of genus 2 a line that stays at ten.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'hf-b', 3, () => change()), COL = /** @type {Record<string, string>} */ ({ g: 'blue', e: 'green', c: 'pink' }), NAME = /** @type {Record<string, string>} */ ({ g: 'circle, genus 0', e: 'elliptic curve, genus 1', c: 'curve of genus 2' }); let k = 'c'; const change = () => { goals.update(); draw(); }, show = fig.choice('hf-c', () => k, (/** @type {string} */ v) => { k = v; change(); }), N = () => COUNTS[k][S.v];
      function draw() {
        show(); S.show(num(2 ** S.v)); fig.clear(); const C = chart(P, [-90, -92, 222, 206], [0, 10.4], [0, 11]); C.frame([], []); for (const i of [0, 5, 10]) { P.path([C.at(i, 0), C.at(i, 11)], { stroke: paint('line'), 'stroke-width': 0.7 }); P.text(C.at(i, 0), String(2 ** i), { ...mid('mute'), 'font-size': 12 }, 0, 14); P.path([C.at(0, i), C.at(10.4, i)], { stroke: paint('line'), 'stroke-width': 0.7 }); P.text(C.at(0, i), String(2 ** i), { ...mid('mute'), 'font-size': 12 }, i === 10 ? -20 : -12, 4); }
        for (const c of Object.keys(COUNTS)) { const z = COUNTS[c].map((n, i) => C.at(i, Math.log2(n))); P.path(z, { stroke: paint(COL[c]), 'stroke-width': c === k ? 3 : 1.5 }); if (c === k) P.dot(z[S.v], 7, paint('yellow'), { stroke: 'var(--inset)', 'stroke-width': 2 }); }
        const l = lines(fig, 312); l(48, NAME[k], bold(COL[k])); l(96, `points of height up to ${2 ** S.v}:`); l(120, String(N()), BOLD); l(180, 'blue: genus 0', { ...START, ...mid('blue') }); l(204, 'green: genus 1', { ...START, ...mid('green') }); l(228, 'pink: genus 2', { ...START, ...mid('pink') });
      }
      const start = () => { k = 'c'; S.v = 3; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take the curve of genus $2$. Find the smallest $B$ in the figure for which all ten points are counted.', setup: start, check: () => (k !== 'c' ? 'choose the curve of genus $2$.' : N() < 10 ? `only $${N()}$ points are counted.` : S.v === 4 || 'a smaller $B$ is possible.'), hint: 'The last two points have $x=10$.', why: 'The points are the point at infinity, five points with $y=0$, and $(3,\\pm6)$, $(10,\\pm120)$. After $B=10$ no new point appears.' },
          { goal: 'Find a curve and a $B$ with exactly $37$ points.', setup: start, check: () => N() === 37 || `there are $${N()}$ points.`, hint: 'The points of an elliptic curve come in pairs $\\pm P$, and there is the point $O$.', why: 'The elliptic curve has $37$ points for $B=64$. The number grows like a multiple of $\\log B$, because the points form a lattice in a plane, and we count those in a disk of the radius $\\sqrt{\\log B}$.' },
          { goal: 'Take the curve of genus $2$. Find a $B$ with more than ten points.', setup: start, impossible: true, check: () => (k !== 'c' ? 'choose the curve of genus $2$.' : `there are $${N()}$ points.`), why: 'This curve has only these ten rational points. The figure cannot show this for all $B$, but there is a proof. That a curve of genus $2$ has only finitely many rational points is the theorem below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The height of a point as the degree of a lattice with a length.
  metric: {
    height: 300, last: 250,
    desc: 'The integer points of the plane, a line through the origin, a vector s that you can drag from the origin to an integer point, and the shortest integer vector on the same line in green.',
    draw(fig) {
      const U = 20, P = fig.plane(152, 140, U, 142 / U, 126 / U); let z = /** @type {Pt} */ ([2, 4]); const change = () => { goals.update(); draw(); }, d = () => gcd(z[0], z[1]), p = () => /** @type {Pt} */ ([z[0] / d() + 0, z[1] / d() + 0]);
      function draw() {
        fig.clear(); const W = 142 / U, H = 126 / U; P.path(corners(-W, -H, 2 * W, 2 * H), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); const t = Math.min(W / Math.abs(z[0] || 1e-9), H / Math.abs(z[1] || 1e-9)); P.path([[-t * z[0], -t * z[1]], [t * z[0], t * z[1]]], { stroke: paint('mute'), 'stroke-width': 1.5 }); for (let x = -7; x <= 7; x++) for (let y = -6; y <= 6; y++) P.dot([x, y], 1.8, paint('mute'));
        P.path([[0, 0], z], { stroke: paint('yellow'), 'stroke-width': 2 }); arrow(P, [0, 0], p(), paint('green'), undefined, 3.5); P.drag('s', 'the end of the vector s', z, { step: 1, r: 8, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 7 && Math.abs(w[1]) < 6 && (w[0] !== 0 || w[1] !== 0), say: (/** @type {Pt} */ w) => `s = (${num(w[0])}, ${num(w[1])})` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312), s = z[0] ** 2 + z[1] ** 2, q = p(), r = q[0] ** 2 + q[1] ** 2; l(48, `s = (${num(z[0])}, ${num(z[1])})`, bold('yellow')); l(72, `log ‖s‖ = ${(LOG(s) / 2).toFixed(3)}`, bold('yellow')); l(108, `index of ℤs: ${d()}`); l(132, `log of the index: ${LOG(d()).toFixed(3)}`); l(168, 'difference:'); l(192, `${(LOG(r) / 2).toFixed(3)} = log ${Number.isInteger(Math.sqrt(r)) ? Math.sqrt(r) : `√${r}`}`, bold('green')); l(240, 'drag the yellow point');
      }
      const start = () => { z = [2, 4]; }, val = () => (z[0] ** 2 + z[1] ** 2) / d() ** 2;
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a vector $s$ of index $3$.', setup: start, check: () => d() === 3 || `the index is $${d()}$.`, hint: 'Both coordinates must be divisible by $3$.', why: 'The lattice on the line is generated by the green vector $v$. If $s=\\pm3v$, then $\\mathbb Zs$ has the index $3$ in it.' },
          { goal: 'Make the difference exactly $\\log5$.', setup: start, check: () => val() === 25 || 'the difference is not $\\log5$.', hint: 'The green vector must have the length $5$, and it must not be on an axis.', why: 'The vector $(3,4)$ has the length $5$ and coprime coordinates. The vector $(5,0)$ has the same length, but the index $5$, and the difference is $0$.' },
          { goal: 'Stay on the line through $(1,2)$. Make the difference something else than $\\log\\sqrt5$.', setup: start, impossible: true, check: () => (z[1] !== 2 * z[0] ? 'the vector is not on the line through $(1,2)$.' : 'the difference is $\\log\\sqrt5$.'), why: 'If we replace $s$ by $ms$, then $\\log\\|s\\|$ grows by $\\log|m|$, and so does the logarithm of the index. The difference depends only on the line, that is, on the point $[1:2]$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One step of the descent after the other.
  descent: {
    height: 300, last: 250,
    desc: 'The points mP + nQ of an elliptic curve as a lattice in the plane, where the square of the distance from the origin is the canonical height. A green circle has the radius for the height 2C + 1. The current point is yellow, and an arrow shows the last step.',
    draw(fig) {
      const U = 19, P = fig.plane(152, 140, U, 142 / U, 126 / U), A = slider(fig, 'hh-m', 5, () => move()), D = slider(fig, 'hh-n', -4, () => move()), C = GRAM.p / 2; let last = /** @type {{ from: Pt, by: Pt } | null} */ (null), msg = ''; const z = () => /** @type {Pt} */ ([A.v, D.v]), change = () => { goals.update(); draw(); }, move = () => { last = null; msg = ''; change(); };
      fig.press('hh-q', (/** @type {string} */ v) => { const q = /** @type {Pt} */ ([+v[0], +v[1]]), r = /** @type {Pt} */ ([A.v - q[0], D.v - q[1]]); if (r[0] % 2 || r[1] % 2) { last = null; msg = q[0] || q[1] ? `R − ${q[0] && q[1] ? '(P + Q)' : combo(q)} is not 2·(a point)` : 'R is not 2·(a point)'; } else { last = { from: z(), by: q }; msg = ''; A.v = r[0] / 2; D.v = r[1] / 2; } change(); });
      function draw() {
        A.show(num(A.v)); D.show(num(D.v)); fig.clear(); const W = 142 / U, H = 126 / U; P.path(corners(-W, -H, 2 * W, 2 * H), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); P.ring([0, 0], Math.sqrt(2 * C + 1), { stroke: paint('green'), 'stroke-width': 2, fill: wash('green', 14) }); for (let m = -20; m <= 20; m++) for (let n = -20; n <= 20; n++) { const w = spot([m, n]); if (Math.abs(w[0]) < W - 0.2 && Math.abs(w[1]) < H - 0.2) P.dot(w, m || n ? 2 : 3.5, paint(m || n ? 'mute' : 'ink')); }
        const r = z(), w = spot(r); if (last && (last.from[0] !== r[0] || last.from[1] !== r[1])) { const f = spot(last.from); arrow(P, f, [w[0] - f[0], w[1] - f[1]], paint('blue'), undefined, 2.5); } P.dot(w, 6, paint('yellow'), { stroke: 'var(--inset)', 'stroke-width': 1.5 });
        const l = lines(fig, 312); l(48, `R = ${combo(r)}`, bold('yellow')); l(72, `ĥ(R) = ${hat(r) ? hat(r).toFixed(3) : '0'}`, bold('yellow')); if (last) { l(108, `before: ĥ = ${hat(last.from).toFixed(3)}`, bold('blue')); l(132, `half of it plus C: ${(hat(last.from) / 2 + C).toFixed(3)}`); } else if (msg) l(108, msg, bold('pink')); l(180, `C = ${C.toFixed(3)}`); l(204, `green circle: ĥ = 2C + 1 = ${(2 * C + 1).toFixed(3)}`, bold('green')); l(240, hat(r) <= 2 * C + 1 ? 'R lies in the circle' : 'R lies outside');
      }
      const set = (/** @type {number} */ m, /** @type {number} */ n) => () => { A.v = m; D.v = n; last = null; msg = ''; };
      const goals = fig.goals({
        state: () => [A.v, D.v, last ? last.by : null, last ? last.from : null, msg],
        targets: [
          { goal: 'Start from $5P-4Q$. Use the buttons until $R$ lies in the green circle.', setup: set(5, -4), check: () => (hat(z()) > 2 * C + 1 ? '$R$ lies outside.' : !!last || 'use the buttons, not the sliders.'), hint: 'The coefficient of $P$ is odd and that of $Q$ is even. So subtract $P$.', why: 'The first step gives $2P-2Q$, the second one $P-Q$, which lies in the circle. One more step would give $-Q$. The height falls by a factor of about $4$ in each step, until it is small.' },
          { goal: 'Find a point $R\\ne O$ that a step does not change.', setup: set(5, -4), check: () => (last && last.from[0] === A.v && last.from[1] === D.v && (A.v || D.v) ? true : !A.v && !D.v ? 'this is $O$.' : 'this point has not stayed in its place.'), hint: 'We need $R-Q_i=2R$. Set the point with the sliders, then press a button.', why: 'If $R=-Q_i$, then $R-Q_i=2R$, and the step gives $R$ again. So the descent need not end at $O$. It ends in the finite set of points of small height.' },
          { goal: 'Make a step after which the height is larger than half of the old height plus $C$.', setup: set(5, -4), impossible: true, check: () => (last ? 'the new height is not larger.' : 'make a step.'), why: 'The new point $R\'$ satisfies $4\\hat h(R\')=\\hat h(R-Q_i)\\le2\\hat h(R)+2\\hat h(Q_i)$ by the parallelogram law. We divide by $4$ and use $\\hat h(Q_i)\\le2C$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sums a + b = c and their radicals.
  abc: {
    height: 300, last: 250,
    desc: 'A chart for the sums a + b = c with the chosen c. To the right: the logarithm of the radical of abc. Upwards: the logarithm of c. Above the green line c is larger than the radical.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'hi-a', 5, () => change()), D = slider(fig, 'hi-c', 12, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v, c = () => D.v, bad = () => (a() >= c() ? 'a must be smaller than c' : gcd(a(), c()) > 1 ? `common factor ${gcd(a(), c())}` : ''), q = () => (bad() ? 0 : quality(a(), c()));
      function draw() {
        A.show(num(a())); D.show(num(c())); fig.clear(); const C = chart(P, [-104, -92, 236, 206], [0, 14], [0, 6]); C.frame([0, 5, 10], [0, 2, 4, 6]); C.graph((x) => x, { stroke: paint('green'), 'stroke-width': 2 }, [0, 6]); const at = (/** @type {number} */ x) => C.at(LOG(rad(x) * rad(c() - x) * rad(c())), LOG(c())); for (let x = 1; x < c(); x++) if (gcd(x, c()) === 1) P.dot(at(x), 2.5, paint('blue')); if (!bad()) P.dot(at(a()), 7, paint('yellow'), { stroke: 'var(--inset)', 'stroke-width': 2 });
        const l = lines(fig, 312), b = c() - a(); if (bad()) { l(48, a() < c() ? `${a()} + ${b} = ${c()}` : `a = ${a()}, c = ${c()}`, bold('yellow')); l(96, bad(), bold('pink')); return; } const r = [a(), b, c()].map(rad); l(48, `${a()} + ${b} = ${c()}`, bold('yellow')); l(96, 'radicals of a, b, c:'); l(120, r.join(', ')); l(156, `rad(abc) = ${r[0] * r[1] * r[2]}`, bold('blue')); l(204, `quality: ${q().toFixed(3)}`, BOLD); l(228, r[0] * r[1] * r[2] < c() ? 'c is larger than rad(abc)' : 'c is smaller than rad(abc)', q() > 1 ? bold('green') : START);
      }
      const start = () => { A.v = 5; D.v = 12; }, now = () => (bad() ? '$a$ and $b$ must be coprime and positive.' : `the quality is $${q().toFixed(3)}$.`);
      const goals = fig.goals({
        state: () => [a(), c()],
        targets: [
          { goal: 'Take $a=1$. Find a $c$ that is larger than $\\operatorname{rad}(abc)$.', setup: start, check: () => (a() !== 1 ? 'take $a=1$.' : q() > 1 || now()), hint: 'Look for two neighbours that are both divisible by high powers.', why: 'The smallest example is $1+8=9$ with the radical $6$. The next ones with $a=1$ are $1+48=49$, $1+63=64$ and $1+80=81$.' },
          { goal: 'Find a sum with a quality above $1.4$.', setup: start, check: () => q() > 1.4 || now(), hint: 'Take a power of $2$ for $c$ and a power of $5$ for $b$.', why: 'In $3+125=128$ all three numbers are powers: $3+5^3=2^7$. The radical is only $30$.' },
          { goal: 'Find a sum with a quality of at least $1.5$.', setup: start, impossible: true, check: now, why: 'For $c\\le128$ the best sum is $3+125=128$ with $1.427$. The largest known quality of all is $1.630$, for $2+3^{10}\\cdot109=23^5$. The conjecture below says that only finitely many sums have a quality of at least $1.5$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Conjugates of numbers of small height.
  orbit: {
    height: 300, last: 250,
    desc: 'The unit circle in the complex plane and all conjugates of an algebraic number as yellow points.',
    draw(fig) {
      const U = 80, P = fig.plane(152, 140, U, 142 / U, 126 / U), S = slider(fig, 'hj-n', 12, () => change()); let k = 'z', key = '', Z = /** @type {Pt[]} */ ([]); const change = () => { goals.update(); draw(); }, show = fig.choice('hj-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = () => S.v, get = () => { if (key !== k + n()) { key = k + n(); Z = orbit(k, n()); } return Z; }, h = () => (k === 'z' ? 0 : k === 'r' ? LOG(2) / n() : LOG(mahler(get())) / n());
      function draw() {
        show(); S.show(num(n())); fig.clear(); field(P, 142 / U, 126 / U); P.ring([0, 0], 1, { stroke: paint('green'), 'stroke-width': 1.5 }); const z = get(); for (const w of z) P.dot(w, 4.5, paint('yellow'), { stroke: 'var(--inset)', 'stroke-width': 1 });
        const l = lines(fig, 312); l(48, k === 'z' ? `root of unity of order ${n()}` : k === 'r' ? `the root of x^{${n()}} = 2` : `a root of x^{${n()}} = x + 1`, bold('yellow')); l(96, `degree: ${z.length}`, BOLD); l(120, `height: ${h() ? h().toFixed(4) : '0'}`, BOLD); l(168, 'largest gap between the angles'); l(192, `of two neighbours: ${gap(z).toFixed(1)}°`, bold('blue'));
      }
      const start = () => { k = 'z'; S.v = 12; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take a root of unity. Make the largest gap smaller than $20^\\circ$.', setup: start, check: () => (k !== 'z' ? 'choose the root of unity.' : gap(get()) < 20 || `the gap is $${gap(get()).toFixed(1)}^\\circ$.`), hint: 'Take a large prime number.', why: 'For a prime $n$ all $n$-th roots of unity except $1$ are conjugates. For $n=37$ the largest gap is $\\frac2{37}$ of the circle, that is $19.5^\\circ$.' },
          { goal: 'Find a number whose height is positive, but below $0.02$.', setup: start, check: () => (h() ? h() < 0.02 || `the height is $${h().toFixed(4)}$.` : 'the height is $0$.'), hint: 'Leave the roots of unity, and take a large $n$.', why: 'The height of $\\sqrt[n]2$ is $\\frac{\\log2}n$. The height of a root of $x^n=x+1$ is about $\\frac{0.32}n$. Look at the conjugates: they are close to the circle, and they are spread over all angles.' },
          { goal: 'Take $n\\ge20$. Make the largest gap at least $90^\\circ$.', setup: start, impossible: true, check: () => (n() < 20 ? 'take $n\\ge20$.' : `the gap is $${gap(get()).toFixed(1)}^\\circ$.`), why: 'All three families have small heights and a growing degree. For such numbers the theorem below says that the conjugates spread evenly over the circle if $n$ is large. For the values in the figure we can check each case.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
