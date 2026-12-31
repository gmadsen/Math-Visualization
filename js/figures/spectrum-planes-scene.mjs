// ABOUTME: The figures of the page on spectral theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/spectrum-planes.mjs for the live figures.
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

const PI = Math.PI, span = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), near = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) < 1e-9;
/** The functions g of the multiplication operators, each made of pieces [from, to, value at from, slope]. @type {Record<string, number[][]>} */
export const FACTORS = { x: [[0, 1, 0, 1]], flat: [[0, 0.3, 0, 5 / 3], [0.3, 0.7, 0.5, 0], [0.7, 1, 0.5, 5 / 3]] };
/** The value of g at x. @param {string} k @param {number} x */
export const factor = (k, x) => { const p = FACTORS[k].find((q) => x <= q[1] + 1e-12) ?? FACTORS[k][FACTORS[k].length - 1]; return p[2] + p[3] * (x - p[0]); };
/** The norm of (M_g − λ)f for the box function f of norm 1 on [a, b]. @param {string} k @param {number} l @param {number} a @param {number} b */
export function residual(k, l, a, b) { let s = 0; for (const [p, q, v, m] of FACTORS[k]) { const x = Math.max(a, p), y = Math.min(b, q); if (y <= x) continue; const u = v + m * (x - p) - l, w = v + m * (y - p) - l; s += ((y - x) * (u * u + u * w + w * w)) / 3; } return Math.sqrt(s / (b - a)); }
/** Two real matrices [a, b, c, d]. @type {Record<string, number[]>} */
export const MATRIX = { s: [1, 0, 0, -1], n: [0, 1, 0, 0] };
/** The smallest singular value of T − z, that is 1 / ‖(T − z)^(−1)‖. @param {string} k @param {Pt} z */
export function smallest(k, [x, y]) { const [a, b, c, d] = MATRIX[k], sum = (a - x) ** 2 + (d - x) ** 2 + 2 * y * y + b * b + c * c, re = (a - x) * (d - x) - y * y - b * c, im = -y * (a - x) - y * (d - x), det = re * re + im * im; return Math.sqrt(Math.max(0, (sum - Math.sqrt(Math.max(0, sum * sum - 4 * det))) / 2)); }
/** The distance from z to the eigenvalues. @param {string} k @param {Pt} z */
export const distance = (k, [x, y]) => (k === 's' ? Math.min(Math.hypot(x - 1, y), Math.hypot(x + 1, y)) : Math.hypot(x, y));
/** Right-hand sides f on [0, 1]: the solution u of −u″ = f with u(0) = u(1) = 0, the coefficients of f and the square of its norm. @type {Record<string, { u: (x: number) => number, c: (n: number) => number, norm: number }>} */
export const FORCE = {
  one: { u: (x) => (x * (1 - x)) / 2, c: (n) => (n % 2 ? (2 * Math.SQRT2) / (n * PI) : 0), norm: 1 },
  jump: { u: (x) => (x <= 0.5 ? (x / 4) - (x * x) / 2 : -((1 - x) / 4) + ((1 - x) ** 2) / 2), c: (n) => (n % 4 === 2 ? (4 * Math.SQRT2) / (n * PI) : 0), norm: 1 },
  wave: { u: (x) => Math.sin(3 * PI * x) / (9 * PI * PI), c: (n) => (n === 3 ? Math.SQRT1_2 : 0), norm: 0.5 },
};
/** The first N terms of the solution at x. @param {string} k @param {number} N @param {number} x */
export const partial = (k, N, x) => { let s = 0; for (let n = 1; n <= N; n++) s += (FORCE[k].c(n) * Math.SQRT2 * Math.sin(n * PI * x)) / (n * n * PI * PI); return s; };
/** The norm of what is missing after N terms. @param {string} k @param {number} N */
export const missing = (k, N) => { let s = 0; for (let n = 400; n > N; n--) s += (FORCE[k].c(n) / (n * n * PI * PI)) ** 2; return Math.sqrt(s); };
/** The share of x that belongs to the interval [a, b], for three operators and a vector x of norm 1. @type {Record<string, { atoms: number[][], F: (t: number) => number }>} */
export const MEASURE = {
  m: { atoms: [[-1, 0.25], [0, 0.5], [1.5, 0.25]], F: () => 0 },
  h: { atoms: [], F: (t) => { const s = Math.max(-2, Math.min(2, t)); return 0.5 + (s * Math.sqrt(4 - s * s)) / (4 * PI) + Math.asin(s / 2) / PI; } },
  b: { atoms: [[1, 0.5]], F: (t) => (Math.max(-2, Math.min(0, t)) + 2) / 4 },
};
/** @param {string} k @param {number} a @param {number} b */
export const share = (k, a, b) => MEASURE[k].F(b) - MEASURE[k].F(a) + MEASURE[k].atoms.filter(([t]) => t >= a - 1e-9 && t <= b + 1e-9).reduce((s, [, w]) => s + w, 0);
/** The distribution function: the share of (−∞, t]. @param {string} k @param {number} t */
const upto = (k, t) => share(k, -9, t);
/** The symbols of Toeplitz operators as lists [exponent, coefficient]. @type {Record<string, number[][]>} */
export const SYMBOL = { z: [[1, 1]], w: [[-1, 1.5]], l: [[1, 1], [2, 1]], h: [[1, 1], [-1, 1]] };
/** The symbol at e^(it). @param {string} k @param {number} t @returns {Pt} */
export const symbol = (k, t) => /** @type {Pt} */ (SYMBOL[k].reduce((s, [n, c]) => [s[0] + c * Math.cos(n * t), s[1] + c * Math.sin(n * t)], [0, 0]));
/** How often the symbol runs around z, or null if z lies on the curve. @param {string} k @param {Pt} z */
export function turns(k, z) { let s = 0, last = 0, u = 0, v = 0; const N = 1440; for (let i = 0; i <= N; i++) { const p = symbol(k, (2 * PI * i) / N), x = p[0] - z[0], y = p[1] - z[1]; if (Math.hypot(x, y) < 1e-4) return null; const a = Math.atan2(y, x); if (i) { const e = x - u, f = y - v, m = e * e + f * f, c = m ? Math.min(1, Math.max(0, -(u * e + v * f) / m)) : 0; if (Math.hypot(u + c * e, v + c * f) < 1e-4) return null; let d = a - last; if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; s += d; } last = a; u = x; v = y; } return Math.round(s / (2 * PI)) + 0; }
/** The corners (m, n) of a rectangle a × b with m²/a² + n²/b² ≤ r². @param {number} a @param {number} b @param {number} r @returns {Pt[]} */
export const tones = (a, b, r) => { const out = /** @type {Pt[]} */ ([]); for (let m = 1; m <= a * r + 1e-9; m++) for (let n = 1; (m / a) ** 2 + (n / b) ** 2 <= r * r + 1e-9; n++) out.push([m, n]); return out; };
/** The probability to find the particle in the left half of the box, for cos(a)φ₁ + sin(a)φ₂ after the phase w. @param {number} a @param {number} w */
export const left = (a, w) => 0.5 + (4 / (3 * PI)) * Math.sin(2 * a) * Math.cos(w);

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

/** A complex number as text. @param {Pt} z */
const cplx = ([a, b]) => (b ? (a ? `${num(a)} ${b > 0 ? '+' : '−'} ` : b < 0 ? '−' : '') + (Math.abs(b) === 1 ? '' : num(Math.abs(b))) + 'i' : num(a));
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Box functions as almost eigenvectors of a multiplication operator.
  almost: {
    height: 300, last: 250,
    desc: 'The graph of g on the interval from 0 to 1, a dashed line at the height λ, and a yellow strip where the function f is not zero. The part of the graph over the strip is thick.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), W = slider(fig, 'sa-w', 5, () => change()), L = slider(fig, 'sa-l', 6, () => change()); let k = 'x', c = 0.25; const change = () => { c = Math.min(1 - w() / 2, Math.max(w() / 2, c)); goals.update(); draw(); }, show = fig.choice('sa-g', () => k, (/** @type {string} */ v) => { k = v; change(); }), w = () => W.v / 20, l0 = () => L.v / 10, place = (/** @type {Pt} */ z) => Math.round((z[0] + 108) / 6) / 40, res = () => residual(k, l0(), c - w() / 2, c + w() / 2);
      function draw() {
        show(); W.show(num(w())); L.show(num(l0())); fig.clear(); const C = chart(P, [-108, -92, 240, 206], [0, 1], [0, 1.2]), a = c - w() / 2, b = c + w() / 2, g = (/** @type {number} */ x) => factor(k, x); C.frame([0, 0.5, 1], [0, 0.5, 1]);
        P.path([C.at(a, 0), C.at(b, 0), C.at(b, 1.2), C.at(a, 1.2)], { close: 1, fill: wash('yellow', 22), stroke: paint('yellow'), 'stroke-width': 1.2 }); C.graph(g, { stroke: paint('blue'), 'stroke-width': 2 }); C.graph(g, { stroke: paint('blue'), 'stroke-width': 5 }, [a, b]); P.path([C.at(0, l0()), C.at(1, l0())], { stroke: paint('pink'), 'stroke-width': 2, 'stroke-dasharray': '6 4' });
        P.drag('c', 'the middle of the strip', C.at(c, 1.2), { step: 6, flat: true, r: 9, ok: (/** @type {Pt} */ z) => place(z) >= w() / 2 - 1e-9 && place(z) <= 1 - w() / 2 + 1e-9, say: () => `middle ${num(c, 3)}` }, (/** @type {Pt} */ z) => { c = place(z); change(); });
        const l = lines(fig, 312), r = res(); l(48, `f ≠ 0 from ${num(a, 3)} to ${num(b, 3)}`, bold('yellow')); l(72, `λ = ${num(l0())}`, bold('pink')); l(120, 'the norm of f is 1'); l(144, 'the norm of g·f − λ·f is'); l(168, r < 1e-9 ? '0' : r.toFixed(3), bold(r < 1e-9 ? 'green' : 'blue')); l(216, r < 1e-9 ? 'f is an eigenvector' : 'f is not an eigenvector', bold(r < 1e-9 ? 'green' : 'mute')); l(240, 'drag the yellow point');
      }
      const setup = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; W.v = 5; L.v = x; c = 0.25; }, need = (/** @type {string} */ v, /** @type {string} */ s) => k !== v && `choose $g(x)=x$${s}.`, now = () => `the norm is $${res().toFixed(3)}$.`;
      const goals = fig.goals({
        state: () => [k, c, W.v, L.v],
        targets: [
          { goal: 'Take $g(x)=x$ and $\\lambda=0.6$. Make the norm of $gf-\\lambda f$ smaller than $0.05$.', setup: setup('x', 6), check: () => need('x', '') || (!near(l0(), 0.6) ? 'choose $\\lambda=0.6$.' : res() < 0.05 || now()), hint: 'Where does the graph of $g$ meet the dashed line?', why: 'Put a narrow strip around the point $0.6$. The smaller the strip, the smaller the norm, but it is never $0$. So $f$ is almost an eigenvector, and still no eigenvector.' },
          { goal: 'Find a function $f$ that is really an eigenvector.', setup: setup('x', 6), check: () => res() < 1e-9 || now(), hint: 'Choose the other function $g$, and $\\lambda=0.5$.', why: 'Now $g$ has the value $0.5$ on a whole interval. Every $f$ that is $0$ outside of this interval satisfies $gf=0.5f$. So $0.5$ is an eigenvalue, and its eigenspace has infinite dimension.' },
          { goal: 'Take $\\lambda=1.2$. Make the norm smaller than $0.1$.', setup: setup('x', 12), impossible: true, check: () => (!near(l0(), 1.2) ? 'choose $\\lambda=1.2$.' : now()), why: 'The values of $g$ are at most $1$. So $|g-\\lambda|\\ge0.2$ everywhere, and the norm of $gf-\\lambda f$ is at least $0.2$. The operator $M_g-\\lambda$ has a bounded inverse: we divide by $g-\\lambda$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The disk without spectrum around a point.
  disk: {
    height: 300, last: 250,
    desc: 'The complex plane with the eigenvalues of T as pink points and a point λ that you can drag. The green disk around λ has the radius 1 over the norm of the inverse of T − λ. No eigenvalue lies inside of it.',
    draw(fig) {
      const U = 40, P = fig.plane(152, 140, U, 142 / U, 126 / U); let k = 'n', z = /** @type {Pt} */ ([1, 1]); const change = () => { goals.update(); draw(); }, show = fig.choice('sb-t', () => k, (/** @type {string} */ v) => { k = v; change(); }), eig = () => (k === 's' ? [[1, 0], [-1, 0]] : [[0, 0]]);
      function draw() {
        show(); fig.clear(); const r = smallest(k, z), d = distance(k, z), W = 142 / U, H = 126 / U; P.path(corners(-W, -H, 2 * W, 2 * H), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); P.path([[-W, 0], [W, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[0, -H], [0, H]], { stroke: paint('mute'), 'stroke-width': 1.2 });
        const ring = span(0, 2 * PI, 72).map((t) => /** @type {Pt} */ ([Math.max(-W, Math.min(W, z[0] + r * Math.cos(t))), Math.max(-H, Math.min(H, z[1] + r * Math.sin(t)))])); if (r > 1e-6) P.path(ring, { close: 1, fill: wash('green', 20), stroke: paint('green'), 'stroke-width': 2 }); for (const e of eig()) P.dot(e, 7, paint('pink'));
        P.drag('z', 'the point λ', z, { step: 0.5, r: 8, color: paint('yellow'), ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 3.01 && Math.abs(w[1]) < 2.51, say: (/** @type {Pt} */ w) => `λ = ${cplx(w)}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312); l(48, `λ = ${cplx(z)}`, bold('yellow')); if (r < 1e-6) { l(96, 'λ is an eigenvalue:', bold('pink')); l(120, 'T − λ has no inverse'); } else { l(96, 'norm of the inverse of T − λ:'); l(120, (1 / r).toFixed(3), BOLD); l(156, `radius of the disk: ${r.toFixed(3)}`, bold('green')); l(180, `distance to σ(T): ${d.toFixed(3)}`, bold('pink')); } l(240, 'drag the yellow point');
      }
      const setup = (/** @type {string} */ v) => () => { k = v; z = [1, 1]; }, need = (/** @type {string} */ v) => k !== v && `choose $${v.toUpperCase()}$.`, now = () => (smallest(k, z) < 1e-6 ? '$\\lambda$ is an eigenvalue.' : `the radius is $${smallest(k, z).toFixed(3)}$.`);
      const goals = fig.goals({
        state: () => [k, z],
        targets: [
          { goal: 'Take $S$. Make the norm of the inverse exactly $\\frac12$.', setup: setup('s'), check: () => need('s') || near(smallest('s', z), 2) || now(), hint: 'For $S$ the disk always reaches the nearest eigenvalue.', why: 'For the self-adjoint matrix $S$ the norm of $(S-\\lambda)^{-1}$ is $1$ divided by the distance from $\\lambda$ to the spectrum. For $\\lambda=1+2i$ or $\\lambda=3$ the distance is $2$.' },
          { goal: 'Take $N$. Find a $\\lambda$ with $|\\lambda|\\ge\\frac12$ for which the radius is less than half of the distance.', setup: setup('n'), check: () => need('n') || (Math.hypot(...z) < 0.4 ? '$\\lambda$ is an eigenvalue.' : smallest('n', z) < distance('n', z) / 2 || 'the radius is at least half of the distance.'), hint: 'Go near the eigenvalue.', why: 'For $\\lambda=\\frac12$ the inverse of $N-\\lambda$ contains the entry $-1/\\lambda^2=-4$, so its norm is larger than $1/|\\lambda|=2$. For matrices that are not self-adjoint, the inverse can be large even when the spectrum is not near.' },
          { goal: 'Take $S$. Find a $\\lambda$ for which the radius is smaller than $|\\operatorname{Im}\\lambda|$.', setup: setup('s'), impossible: true, check: () => need('s') || `the radius is $${smallest('s', z).toFixed(3)}$, and $|\\operatorname{Im}\\lambda|=${num(Math.abs(z[1]))}$.`, why: 'For a self-adjoint $S$ we have $\\|(S-\\lambda)x\\|\\ge|\\operatorname{Im}\\lambda|\\,\\|x\\|$. The proof stands below the figure. This is why the spectrum is real.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The solution of −u″ = f as a sum over eigenvectors.
  terms: {
    height: 300, last: 250,
    desc: 'The solution u = Kf as a dashed curve and the sum of its first N terms as a blue curve, on the interval from 0 to 1.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'sc-n', 1, () => change()); let k = 'one'; const change = () => { goals.update(); draw(); }, show = fig.choice('sc-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), N = () => S.v, err = () => missing(k, N()), bound = () => Math.sqrt(FORCE[k].norm) / ((N() + 1) * PI) ** 2, Y = /** @type {Record<string, Pt>} */ ({ one: [-0.02, 0.14], jump: [-0.04, 0.04], wave: [-0.015, 0.015] });
      function draw() {
        show(); S.show(num(N())); fig.clear(); const [y0, y1] = Y[k], C = chart(P, [-82, -98, 214, 210], [0, 1], Y[k]), t = k === 'one' ? 0.1 : k === 'jump' ? 0.03 : 0.01; C.frame([0, 0.5, 1], y0 > -0.03 && k === 'one' ? [0, t] : [-t, 0, t]);
        C.graph((x) => partial(k, N(), x), { stroke: paint('blue'), 'stroke-width': 4 }); C.graph(FORCE[k].u, { stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '6 5' });
        const l = lines(fig, 312), e = err(), sci = (/** @type {number} */ v) => (v < 1e-9 ? '0' : v.toFixed(v < 0.001 ? 6 : 4)); l(48, 'dashed: the solution u', bold('yellow')); l(72, `blue: ${N()} term${N() === 1 ? '' : 's'}`, bold('blue')); l(120, 'norm of the difference:'); l(144, sci(e), BOLD); l(192, `λ_{${N() + 1}} times the norm of f:`); l(216, sci(bound()), bold('green'));
      }
      const setup = () => { k = 'one'; S.v = 1; }, need = (/** @type {string} */ v, /** @type {string} */ s) => k !== v && `choose the ${s}.`;
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take the constant $f=1$. Make the norm of the difference smaller than $0.0005$.', setup, check: () => need('one', 'constant function') || err() < 0.0005 || `the norm is $${err().toFixed(4)}$.`, hint: 'More terms make it smaller.', why: 'With five terms the difference is about $0.0003$. The numbers $\\lambda_n=\\frac1{n^2\\pi^2}$ fall quickly, so a few terms are enough. The even terms are $0$ here, because $f$ is symmetric.' },
          { goal: 'Find $f$ and $N$ such that the difference is $0$.', setup, check: () => err() < 1e-12 || 'something is still missing.', hint: 'Is one of the functions $f$ an eigenvector?', why: 'The function $\\sin3\\pi x$ is an eigenvector of $K$. So $Kf=\\frac1{9\\pi^2}f$, and the third term alone is the solution.' },
          { goal: 'Make the difference larger than $\\lambda_{N+1}\\|f\\|$.', setup, impossible: true, check: () => 'the difference is not larger.', why: 'The difference is $\\sum_{n\\gt N}\\lambda_n\\langle\\varphi_n,f\\rangle\\varphi_n$. By Pythagoras its norm is at most $\\lambda_{N+1}\\|f\\|$. So the operators $K_N$ with $N$ terms satisfy $\\|K-K_N\\|=\\lambda_{N+1}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The share of a vector in a part of the spectrum.
  share: {
    height: 300, last: 250,
    desc: 'The share of the vector x that belongs to the spectrum up to the number t, as a function of t between −2 and 2. A jump is an eigenvalue. The yellow strip is the chosen interval from a to b.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'h', v = [-1, 1]; const change = () => { goals.update(); draw(); }, show = fig.choice('sd-t', () => k, (/** @type {string} */ s) => { k = s; change(); }), val = () => share(k, v[0], v[1]), get = (/** @type {Pt} */ z) => Math.round((z[0] + 99) / 11) / 4 - 2.5;
      function draw() {
        show(); fig.clear(); const C = chart(P, [-99, -92, 220, 206], [-2.5, 2.5], [0, 1.1]); C.frame([-2, -1, 0, 1, 2], [0, 0.5, 1]); P.path([C.at(v[0], 0), C.at(v[1], 0), C.at(v[1], 1.1), C.at(v[0], 1.1)], { close: 1, fill: wash('yellow', 20), stroke: paint('yellow'), 'stroke-width': 1.2 });
        const at = MEASURE[k].atoms.map(([t]) => t), cuts = [-2.5, ...at, 2.5]; cuts.slice(1).forEach((t, i) => C.graph((x) => (x >= t - 1e-9 && i < at.length ? upto(k, t - 1e-6) : upto(k, x)), { stroke: paint('blue'), 'stroke-width': 3 }, [cuts[i], t])); for (const [t] of MEASURE[k].atoms) { P.path([C.at(t, upto(k, t - 1e-6)), C.at(t, upto(k, t))], { stroke: paint('pink'), 'stroke-width': 3, 'stroke-dasharray': '4 3' }); P.dot(C.at(t, upto(k, t)), 5, paint('pink')); }
        [0, 1].forEach((i) => P.drag('e' + i, i ? 'the right end b' : 'the left end a', C.at(v[i], 1.1), { step: 11, flat: true, r: 8, ok: (/** @type {Pt} */ z) => Math.abs(get(z)) < 2.3 && (i ? get(z) > v[0] : get(z) < v[1]), say: () => `${i ? 'b' : 'a'} = ${num(v[i])}` }, (/** @type {Pt} */ z) => { v[i] = get(z); change(); }));
        const l = lines(fig, 312), s = val(), n = at.length; l(48, `interval from ${num(v[0])} to ${num(v[1])}`, bold('yellow')); l(96, 'share of x in it:'); l(120, s.toFixed(3), BOLD); l(168, n ? `${n} eigenvalue${n === 1 ? '' : 's'}: jump${n === 1 ? '' : 's'}` : 'no eigenvalue: no jump', bold(n ? 'pink' : 'blue')); l(240, 'drag the ends');
      }
      const setup = (/** @type {string} */ s) => () => { k = s; v = [-1, 1]; }, need = (/** @type {string} */ s, /** @type {string} */ n) => k !== s && `choose $${n}$.`, now = () => `the share is $${val().toFixed(3)}$.`;
      const goals = fig.goals({
        state: () => [k, ...v],
        targets: [
          { goal: 'Take $T_2$. Find an interval with exactly half of $x$.', setup: setup('h'), check: () => need('h', 'T_2') || near(val(), 0.5) || now(), hint: 'The picture is symmetric.', why: 'The spectrum of $T_2$ is $[-2,2]$, and the measure is symmetric. So the part from $-2$ to $0$ contains half of $x$. The ends do not matter, because no single point has a share.' },
          { goal: 'Take $T_3$. Find an interval of length $\\frac12$ at most with at least half of $x$.', setup: setup('b'), check: () => need('b', 'T_3') || (v[1] - v[0] > 0.51 ? 'the interval is too long.' : val() > 0.499 || now()), hint: 'Look for the jump.', why: '$1$ is an eigenvalue of $T_3$, and half of $x$ is an eigenvector for it. Each interval that contains $1$, as short as you like, has at least this share.' },
          { goal: 'Take $T_2$. Find an interval of length $\\frac12$ at most with a share of at least $\\frac15$.', setup: setup('h'), impossible: true, check: () => need('h', 'T_2') || (v[1] - v[0] > 0.51 ? 'the interval is too long.' : now()), why: 'The measure of $T_2$ has the density $\\frac1{2\\pi}\\sqrt{4-t^2}$, and this is at most $\\frac1\\pi$. So an interval of length $\\frac12$ has a share of at most $\\frac1{2\\pi}\\approx0.159$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Momentum on an interval with a phase at the ends.
  phase: {
    height: 300, last: 250,
    desc: 'Above: the real part of the function after the time t. It moves to the right. The part that has left at the right end comes in again at the left end, multiplied by a number of absolute value 1; this part is violet. Below: the eigenvalues of the operator on a line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'se-a', 2, () => change()), T = slider(fig, 'se-t', 1, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v / 12, t = () => T.v / 4, f = (/** @type {number} */ x) => (x > 0.1 && x < 0.5 ? Math.sin((PI * (x - 0.1)) / 0.4) ** 2 : 0);
      const wrap = (/** @type {number} */ x) => Math.max(0, Math.ceil(t() - x - 1e-9)), value = (/** @type {number} */ x) => { const m = wrap(x); return f(x - t() + m) * Math.cos(2 * PI * a() * m); };
      function draw() {
        A.show(a() ? `${A.v * 30}°` : '0°'); T.show(num(t())); fig.clear(); const C = chart(P, [-104, -20, 236, 134], [0, 1], [-1.2, 1.2]); C.frame([0, 0.5, 1], [-1, 0, 1]); C.graph(f, { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); const cut = t() - Math.floor(t() + 1e-9), hue = (/** @type {number} */ x) => paint(wrap(x) ? 'violet' : 'blue');
        if (cut > 1e-9) C.graph(value, { stroke: hue(cut / 2), 'stroke-width': 3 }, [0, cut]); C.graph(value, { stroke: hue((1 + cut) / 2), 'stroke-width': 3 }, [cut + 1e-9, 1]);
        const x = (/** @type {number} */ s) => 14 + 44 * s, y = -88; P.path([[-108, y], [136, y]], { stroke: paint('mute'), 'stroke-width': 1.5 }); for (const n of [-2, -1, 0, 1, 2]) { P.path([[x(n), y - 5], [x(n), y + 5]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.text([x(n), y], num(n), { ...mid('mute'), 'font-size': 12 }, 0, 22); } for (const n of [-3, -2, -1, 0, 1, 2]) if (Math.abs(n + a()) < 2.6) P.dot([x(n + a()), y], 6, paint('pink'));
        const l = lines(fig, 312); l(48, `θ = ${A.v * 30}°, time t = ${num(t())}`, BOLD); l(84, 'dashed: the function f', bold('mute')); l(108, t() ? 'blue and violet: at the time t' : 'blue: at the time t'); l(156, 'eigenvalues divided by 2π:', bold('pink')); l(180, a() ? `${num(a(), 3)} + n` : 'the whole numbers n'); l(204, 'with n = 0, ±1, ±2, …');
      }
      const setup = () => { A.v = 2; T.v = 1; }, round = () => near(t(), Math.round(t())), mult = () => a() * t();
      const goals = fig.goals({
        state: () => [A.v, T.v],
        targets: [
          { goal: 'Make the eigenvalues symmetric about $0$, but $0$ must not be one of them.', setup, check: () => A.v === 6 || (a() === 0 ? '$0$ is an eigenvalue.' : 'they are not symmetric.'), hint: 'The nearest two must have the same distance from $0$.', why: 'For $\\theta=180^\\circ$ the condition is $u(1)=-u(0)$, and the eigenvalues are $2\\pi(n+\\frac12)$. The same formula $-iu\'$ with $u(1)=u(0)$ has the eigenvalues $2\\pi n$. The domain changes the spectrum.' },
          { goal: 'Take $\\theta=180^\\circ$. Find a time $t\\gt0$ at which the function is $f$ again.', setup, check: () => (A.v !== 6 ? 'choose $\\theta=180^\\circ$.' : !T.v ? 'the time is $0$.' : (round() && near(mult(), Math.round(mult()))) || 'the function is not $f$.'), hint: 'What happens at $t=1$?', why: 'At $t=1$ the whole function has passed the end once, and it is $-f$. At $t=2$ it is $f$. In general each function is multiplied by $e^{-i\\theta}$ after the time $1$.' },
          { goal: 'Choose $\\theta$ such that there is no eigenvalue $\\mu$ with $0\\le\\mu\\lt2\\pi$.', setup, impossible: true, check: () => `$\\mu=${a() ? `2\\pi\\cdot${num(a(), 3)}` : '0'}$ is an eigenvalue.`, why: 'The eigenvectors are $e^{i\\mu x}$ with $e^{i\\mu}=e^{i\\theta}$. So the eigenvalues are $\\theta+2\\pi n$, and exactly one of them lies between $0$ and $2\\pi$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The index of a Toeplitz operator.
  index: {
    height: 300, last: 250,
    desc: 'The closed curve that the symbol φ draws in the complex plane, with arrows for its direction, and a point λ that you can drag. Beside it stands how often the curve runs around λ.',
    draw(fig) {
      const U = 50, P = fig.plane(152, 140, U, 142 / U, 126 / U); let k = 'z', z = /** @type {Pt} */ ([1.5, 1]); const change = () => { goals.update(); draw(); }, show = fig.choice('sf-p', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = () => turns(k, z);
      function draw() {
        show(); fig.clear(); const W = 142 / U, H = 126 / U; P.path(corners(-W, -H, 2 * W, 2 * H), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); P.path([[-W, 0], [W, 0]], { stroke: paint('line'), 'stroke-width': 1.2 }); P.path([[0, -H], [0, H]], { stroke: paint('line'), 'stroke-width': 1.2 });
        P.path(span(0, 2 * PI, 240).map((t) => symbol(k, t)), { close: 1, stroke: paint('blue'), 'stroke-width': 3 }); if (k !== 'h') for (const t of [0.9, 5.3]) { const p = symbol(k, t), q = symbol(k, t + 0.12); arrow(P, p, [q[0] - p[0], q[1] - p[1]], paint('blue'), undefined, 3); }
        const c = n(); P.drag('z', 'the point λ', z, { step: 0.5, r: 8, color: paint('yellow'), ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 2.51 && Math.abs(w[1]) < 2.01, say: (/** @type {Pt} */ w) => `λ = ${cplx(w)}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312); l(48, `λ = ${cplx(z)}`, bold('yellow')); if (c === null) { l(96, 'λ lies on the curve:', bold('pink')); l(120, 'T − λ is not Fredholm'); } else { l(96, 'the curve runs around λ'); l(120, `${num(c)} time${Math.abs(c) === 1 ? '' : 's'}`, bold('blue')); l(168, `index of T − λ: ${num(c ? -c : 0)}`, bold('green')); l(192, c > 0 ? `not onto: ${c} condition${c === 1 ? '' : 's'}` : c < 0 ? `kernel of dimension ${-c}` : 'T − λ has an inverse'); } l(240, 'drag the yellow point');
      }
      const setup = (/** @type {string} */ v) => () => { k = v; z = [1.5, 1]; }, now = () => (n() === null ? '$\\lambda$ lies on the curve.' : `the index is $${n() ? -(n() ?? 0) : 0}$.`);
      const goals = fig.goals({
        state: () => [k, z],
        targets: [
          { goal: 'Find an operator $T-\\lambda$ with the index $-2$.', setup: setup('z'), check: () => n() === 2 || now(), hint: 'The curve of $z+z^2$ has a small loop inside.', why: 'The curve of $z+z^2$ runs twice around the points in its small loop. These are the $\\lambda$ for which both roots of $z^2+z-\\lambda$ have an absolute value below $1$.' },
          { goal: 'Find an operator $T-\\lambda$ with the index $1$.', setup: setup('z'), check: () => n() === -1 || now(), hint: 'The curve must run clockwise around $\\lambda$.', why: 'For $\\varphi=\\frac32z^{-1}$ the operator is $\\frac32S^*$, and for $|\\lambda|\\lt\\frac32$ the kernel of $\\frac32S^*-\\lambda$ consists of the multiples of the sequence $(1,q,q^2,\\dots)$ with $q=\\frac23\\lambda$.' },
          { goal: 'Take $\\varphi=z+z^{-1}$. Find a $\\lambda$ for which the index is not $0$.', setup: setup('h'), impossible: true, check: () => (k !== 'h' ? 'choose $\\varphi=z+z^{-1}$.' : now()), why: 'On the unit circle $z+z^{-1}=2\\cos t$ is real. So the curve runs through the interval $[-2,2]$ and back, and it encloses nothing. The operator is self-adjoint, and for a self-adjoint Fredholm operator the kernels of the operator and of its adjoint have the same dimension.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two sums over the singular values.
  sums: {
    height: 300, last: 250,
    desc: 'Two staircases: the sum of the first N singular values in blue, and the sum of their squares in green, for N up to 40. The singular values are 1 over n to the power a.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'sg-a', 0, () => change()); const change = () => { goals.update(); draw(); }, a = () => (S.v + 1) / 4, one = () => a() > 1, two = () => a() > 0.5;
      function draw() {
        S.show(num(a())); fig.clear(); const C = chart(P, [-104, -92, 236, 206], [0, 40], [0, 6]); C.frame([0, 20, 40], [0, 2, 4, 6]); const sum = (/** @type {number} */ p, /** @type {number} */ N) => { let s = 0; for (let n = 1; n <= N; n++) s += n ** (-a() * p); return s; };
        for (const [p, c] of /** @type {[number, string][]} */ ([[1, 'blue'], [2, 'green']])) { const Z = /** @type {Pt[]} */ ([]); let y = 0; for (let n = 1; n <= 40; n++) { const v = sum(p, n); if (v > 6) { Z.push(C.at(n - 1, y), C.at(n - 1, 6)); break; } Z.push(C.at(n - 1, y), C.at(n - 1, v), C.at(n, v)); y = v; } P.path(Z, { stroke: paint(c), 'stroke-width': 3 }); }
        const l = lines(fig, 312), e = num(a()); l(48, `singular values 1/n^{${e}}`, BOLD); l(96, `their sum${one() ? ' is finite' : ' is infinite'}`, bold('blue')); l(120, one() ? 'T is of trace class' : 'T is not of trace class'); l(168, `sum of squares${two() ? ' is finite' : ' is infinite'}`, bold('green')); l(192, two() ? 'T is Hilbert–Schmidt' : 'T is not Hilbert–Schmidt'); l(240, 'T is compact');
      }
      const setup = () => { S.v = 0; };
      const goals = fig.goals({
        state: () => S.v,
        targets: [
          { goal: 'Find a Hilbert–Schmidt operator that is not of trace class.', setup, check: () => (two() && !one()) || (one() ? 'this operator is of trace class.' : 'this operator is not Hilbert–Schmidt.'), hint: 'The green sum must be finite, the blue one infinite.', why: 'The sum $\\sum n^{-s}$ is finite exactly if $s\\gt1$. So we need $a\\le1$ and $2a\\gt1$. An example is $a=1$: the harmonic series is infinite, but $\\sum\\frac1{n^2}=\\frac{\\pi^2}6$.' },
          { goal: 'Find an operator of trace class.', setup, check: () => one() || 'the blue sum is infinite.', hint: 'The numbers must fall faster than $\\frac1n$.', why: 'For $a\\gt1$ the sum of the singular values is finite. The operator $K$ of section 3 has $a=2$, and its trace is $\\sum\\frac1{n^2\\pi^2}=\\frac16$, as we see below.' },
          { goal: 'Find an operator of trace class that is not Hilbert–Schmidt.', setup, impossible: true, check: () => (one() ? 'this operator is Hilbert–Schmidt.' : 'this operator is not of trace class.'), why: 'If $\\sum s_n$ is finite, then $s_n\\lt1$ from some $n$ on, and there $s_n^2\\lt s_n$. So the sum of the squares is finite too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Counting the eigenvalues of a rectangle.
  drum: {
    height: 300, last: 250,
    desc: 'A quarter of an ellipse and the points (m, n) with whole numbers m, n from 1 on inside of it. The unit square to the lower left of each point is shaded. All these squares lie inside of the quarter ellipse.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'sh-r', 3, () => change()); let k = '1'; const SIZE = /** @type {Record<string, Pt>} */ ({ 1: [1, 1], 2: [2, 1], 3: [1.5, 1.5] }), change = () => { goals.update(); draw(); }, show = fig.choice('sh-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), r = () => S.v, ab = () => SIZE[k], count = () => tones(...ab(), r()).length, W = () => (PI / 4) * ab()[0] * ab()[1] * r() ** 2, B = () => W() - ((ab()[0] + ab()[1]) * r()) / 2;
      function draw() {
        show(); S.show(num(r())); fig.clear(); const [a, b] = ab(), u = Math.min(228 / (a * r() + 0.6), 206 / (b * r() + 0.6)), at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-118 + u * x, -104 + u * y]), arc = span(0, PI / 2, 60).map((t) => at(a * r() * Math.cos(t), b * r() * Math.sin(t)));
        P.path([at(0, 0), ...arc], { close: 1, fill: wash('blue', 12), stroke: paint('blue'), 'stroke-width': 2 }); const pts = tones(a, b, r()); for (const [m, n] of pts) P.path([at(m - 1, n - 1), at(m, n - 1), at(m, n), at(m - 1, n)], { close: 1, fill: wash('yellow', 26), stroke: paint('line'), 'stroke-width': 0.8 }); for (const [m, n] of pts) P.dot(at(m, n), Math.max(1.8, Math.min(5, u / 5)), paint('yellow'));
        const l = lines(fig, 312), N = pts.length; l(48, `rectangle ${num(a)} by ${num(b)}`, BOLD); l(72, `eigenvalues up to ${r() ** 2}π²`); l(120, `there ${N === 1 ? 'is' : 'are'} ${N}`, bold('yellow')); l(168, `Weyl: ${W().toFixed(1)}`, bold('blue')); l(192, `with the boundary: ${B().toFixed(1)}`, bold('green'));
      }
      const setup = () => { k = '1'; S.v = 3; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Find a rectangle and a number $r$ with exactly $15$ eigenvalues.', setup, check: () => count() === 15 || `now there ${count() === 1 ? 'is $1$' : `are $${count()}$`}.`, hint: 'Take the square $1$ by $1$.', why: 'For the square and $r=5$ the count is $15$. The points $(3,4)$ and $(4,3)$ lie on the arc. Both belong to the eigenvalue $25\\pi^2$, so we count this eigenvalue twice.' },
          { goal: 'Take at least $50$ eigenvalues. Make the number with the boundary differ from the count by less than $1$.', setup, check: () => (count() < 50 ? 'there are fewer than $50$ eigenvalues.' : Math.abs(count() - B()) < 1 || `the difference is $${Math.abs(count() - B()).toFixed(1)}$.`), hint: 'Move the slider to the right.', why: 'The full ellipse contains about $\\pi abr^2$ points. Four times our points are among them, and about $2ar+2br$ points on the two axes. So our count is about $\\frac\\pi4abr^2-\\frac{(a+b)r}2$. The second term belongs to the length of the boundary.' },
          { goal: 'Find a rectangle and an $r$ with more eigenvalues than the number of Weyl.', setup, impossible: true, check: () => `$${count()}$ is not more than $${W().toFixed(1)}$.`, why: 'Each point has its own unit square, and all squares lie inside of the quarter ellipse. So the count is at most its area $\\frac\\pi4abr^2$, and this is the number of Weyl. Pólya asked in 1954 if this is true for every shape.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two states in a box.
  box: {
    height: 300, last: 250,
    desc: 'The probability density of a particle in a box from 0 to 1. The part over the left half is shaded.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'si-a', 3, () => change()), T = slider(fig, 'si-t', 3, () => change()); const change = () => { goals.update(); draw(); }, a = () => (A.v * PI) / 12, w = () => (T.v * PI) / 6, L = () => left(a(), w()), p1 = () => Math.cos(a()) ** 2, dens = (/** @type {number} */ x) => { const u = Math.SQRT2 * Math.sin(PI * x), v = Math.SQRT2 * Math.sin(2 * PI * x); return (Math.cos(a()) * u) ** 2 + (Math.sin(a()) * v) ** 2 + 2 * Math.cos(a()) * Math.sin(a()) * u * v * Math.cos(w()); };
      function draw() {
        A.show(`${A.v * 15}°`); T.show(`${T.v * 30}°`); fig.clear(); const C = chart(P, [-104, -92, 236, 206], [0, 1], [0, 4]); C.frame([0, 0.5, 1], [0, 2, 4]); C.area(dens, [0, 0.5], { fill: wash('yellow', 28), stroke: 'none' }); C.graph(dens, { stroke: paint('blue'), 'stroke-width': 3 });
        const l = lines(fig, 312); l(48, 'energy, if you measure it:', BOLD); l(72, `π² with probability ${p1().toFixed(3)}`, bold('green')); l(96, `4π² with probability ${(1 - p1()).toFixed(3)}`, bold('violet')); l(144, 'place, if you measure it:', BOLD); l(168, `left half: ${L().toFixed(3)}`, bold('yellow')); l(192, `right half: ${(1 - L()).toFixed(3)}`);
      }
      const setup = () => { A.v = 3; T.v = 3; };
      const goals = fig.goals({
        state: () => [A.v, T.v],
        targets: [
          { goal: 'Make the probability of the energy $\\pi^2$ exactly $\\frac34$.', setup, check: () => near(p1(), 0.75) || `it is $${p1().toFixed(3)}$.`, hint: 'We need $\\cos^2\\alpha=\\frac34$.', why: 'For $\\alpha=30^\\circ$ the vector is $\\frac{\\sqrt3}2\\varphi_1+\\frac12\\varphi_2$. The squares of the coefficients are the probabilities. They do not depend on the time.' },
          { goal: 'Make the probability to find the particle in the right half larger than $0.9$.', setup, check: () => 1 - L() > 0.9 || `it is $${(1 - L()).toFixed(3)}$.`, hint: 'Take equal parts of both states, and the opposite sign.', why: 'For $\\alpha=45^\\circ$ and $\\tau=180^\\circ$ the state is $\\frac1{\\sqrt2}(\\varphi_1-\\varphi_2)$. At the left the two functions cancel, at the right they add. After the same time again the particle is at the left.' },
          { goal: 'Take $\\alpha=0^\\circ$. Find a time at which the density is not symmetric.', setup: () => { A.v = 0; T.v = 3; }, impossible: true, check: () => (A.v ? 'choose $\\alpha=0^\\circ$.' : 'the density has not changed.'), why: 'The state is the eigenvector $\\varphi_1$. The time only multiplies it by $e^{-i\\pi^2t}$, and this does not change the absolute value. So eigenvectors of the energy are states that stand still.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
