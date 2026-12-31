// ABOUTME: The figures of the page on dynamical systems: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/dynamics-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { arrow, meets } from './plane-chart.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** One step of the classical method of Runge and Kutta. @param {(z: number[]) => number[]} f @param {number[]} z @param {number} h */
export function step(f, z, h) { const go = (/** @type {number[]} */ v, /** @type {number} */ s) => z.map((x, i) => x + s * v[i]), a = f(z), b = f(go(a, h / 2)), c = f(go(b, h / 2)), d = f(go(c, h)); return z.map((x, i) => x + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); }
/** The points of an orbit at the times 0, h, 2h, … up to t. @param {(z: number[]) => number[]} f @param {number[]} z @param {number} t @param {number} [h] */
export function orbit(f, z, t, h = 0.02) { const Z = [z]; for (let i = 0; i < Math.round(t / h); i++) Z.push(step(f, Z[i], h)); return Z; }
/** Vector fields in the plane with their points of rest. @type {Record<string, { f: (z: number[]) => number[], rest: Pt[] }>} */
export const FIELDS = {
  sink: { f: ([x, y]) => [-x, -2 * y], rest: [[0, 0]] },
  swing: { f: ([x, y]) => [y, -Math.sin(x)], rest: [[-PI, 0], [0, 0], [PI, 0]] },
};
/** The energy of a pendulum; from 1 on it goes over the top. @param {number[]} z */
export const energy = ([x, y]) => (y * y) / 2 - Math.cos(x);
/** The radius at the time t if r' = a r + c r³. Infinity after it has escaped. @param {number} a @param {number} c @param {number} r @param {number} t */
export function radius(a, c, r, t) { const v = Math.abs(a) < 1e-12 ? 1 / (r * r) - 2 * c * t : (1 / (r * r) + c / a) * Math.exp(-2 * a * t) - c / a; return v > 1e-9 ? 1 / Math.sqrt(v) : Infinity; }
/** What the matrices with this trace and determinant do near 0. @param {number} T @param {number} D */
export function kind(T, D) { const q = T * T - 4 * D; return D < 0 ? 'saddle' : D === 0 ? 'degenerate' : T === 0 ? 'centre' : (T < 0 ? 'stable ' : 'unstable ') + (q < 0 ? 'spiral' : 'node'); }
/** The flow of a matrix with this trace and determinant in a suitable basis. @param {number} T @param {number} D @param {Pt} z @param {number} t @returns {Pt} */
export function linear(T, D, [x, y], t) {
  const q = T * T - 4 * D, e = Math.exp((T * t) / 2);
  if (q > 0) { const s = Math.sqrt(q) / 2; return [x * Math.exp((T / 2 + s) * t), y * Math.exp((T / 2 - s) * t)]; }
  if (q === 0) return [e * (x + t * y), e * y];
  const w = Math.sqrt(-q) / 2, c = Math.cos(w * t), s = Math.sin(w * t); return [e * (c * x - s * y), e * (s * x + c * y)];
}
/** The field of the oscillator of van der Pol. @param {number} mu */
export const vdp = (mu) => (/** @type {number[]} */ [x, y]) => [y, mu * (1 - x * x) * y - x];
/** @type {Map<number, { period: number, loop: number[][] }>} */ const LOOPS = new Map();
/** Its limit cycle for μ > 0, found by waiting, and the time of one round. @param {number} mu */
export function cycle(mu) {
  const old = LOOPS.get(mu); if (old) return old;
  const h = 0.01, f = vdp(mu); let z = [2, 0]; for (let i = 0; i < 6000; i++) z = step(f, z, h);
  const up = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[1] < 0 && b[1] >= 0; /** @type {number[][]} */ let loop = []; let from = 0, period = 0;
  for (let i = 0; i < 4000; i++) { const w = step(f, z, h); if (up(z, w)) { const s = (i + z[1] / (z[1] - w[1])) * h; if (loop.length) { period = s - from; loop.push(w); break; } from = s; loop = [z]; } if (loop.length) loop.push(w); z = w; }
  const out = { period, loop: loop.filter((_, i) => i % 5 === 0 || i === loop.length - 1) }; LOOPS.set(mu, out); return out;
}
/** @param {number} r */
export const logistic = (r) => (/** @type {number} */ x) => r * x * (1 - x);
/** The limit of the orbit of x under the logistic map, or null. @param {number} r @param {number} x */
export function limit(r, x) { const f = logistic(r); for (let i = 0; i < 12; i++, x = f(x)) { if (Math.abs(x) < 1e-12) return 0; if (r > 1 && Math.abs(x - 1 + 1 / r) < 1e-12) return 1 - 1 / r; } return r <= 1 ? 0 : r <= 3 ? 1 - 1 / r : null; }
/** Does the orbit of x arrive exactly at the fixed point 1 − 1/r after a few steps? @param {number} r @param {number} x */
export function arrives(r, x) { const f = logistic(r); for (let i = 0; i < 5; i++, x = f(x)) if (near(x, 1 - 1 / r)) return true; return false; }
/** The two points of the two-cycle of the logistic map for r > 3, and the derivative of f² there. @param {number} r */
export function pair(r) { const s = Math.sqrt((r + 1) * (r - 3)); return { p: (r + 1 - s) / (2 * r), q: (r + 1 + s) / (2 * r), m: 4 + 2 * r - r * r }; }
/** Three families with a parameter m. @type {Record<string, { f: (x: number, m: number) => number, d: (x: number, m: number) => number, rest: (m: number) => number[] }>} */
export const FAMILIES = {
  fold: { f: (x, m) => m - x * x, d: (x) => -2 * x, rest: (m) => (m < 0 ? [] : m ? [-Math.sqrt(m), Math.sqrt(m)] : [0]) },
  cross: { f: (x, m) => m * x - x * x, d: (x, m) => m - 2 * x, rest: (m) => (m ? [Math.min(0, m), Math.max(0, m)] : [0]) },
  fork: { f: (x, m) => m * x - x ** 3, d: (x, m) => m - 3 * x * x, rest: (m) => (m > 0 ? [-Math.sqrt(m), 0, Math.sqrt(m)] : [0]) },
};
/** Stable from both sides? @param {string} k @param {number} x @param {number} m */
export const stable = (k, x, m) => { const f = FAMILIES[k].f; return f(x + 1e-3, m) < 0 && f(x - 1e-3, m) > 0; };
/** The mean value of ln|f'| along an orbit of the logistic map. @param {number} r */
export function exponent(r, n = 4000) { const f = logistic(r); let x = 0.3, s = 0; for (let i = 0; i < 500; i++) x = f(x); for (let i = 0; i < n; i++) { s += Math.log(Math.abs(r * (1 - 2 * x)) || 1e-300); x = f(x); } return s / n; }
/** The first step after which two orbits of the logistic map are more than 0.3 apart, or 0. @param {number} r @param {number} k the starts differ by 10^−k @param {number} n */
export function apart(r, k, n) { const f = logistic(r); let x = 0.3, y = 0.3 + 10 ** -k; for (let i = 1; i <= n; i++) { x = f(x); y = f(y); if (Math.abs(x - y) > 0.3) return i; } return 0; }
/** A disk of radius 1/2 round (1.5, 0) after the time t under the flow of a pendulum with friction c. @param {number} c @param {number} t @param {number} [n] */
export const blob = (c, t, n = 160) => Array.from({ length: n }, (_, i) => /** @type {Pt} */ (orbit(([x, y]) => [y, -Math.sin(x) - c * y], [1.5 + 0.5 * Math.cos((2 * PI * i) / n), 0.5 * Math.sin((2 * PI * i) / n)], t, 0.05).at(-1)));
/** The largest distance of two points. @param {Pt[]} Z */
export const extent = (Z) => { let d = 0; for (const a of Z) for (const b of Z) d = Math.max(d, Math.hypot(a[0] - b[0], a[1] - b[1])); return d; };
/** The return map of r' = a r (1 − r²), θ' = 1 on the positive axis. @param {number} a @param {number} r */
export const back = (a, r) => radius(a, -a, r, 2 * PI);
/** The value of a word that is repeated for ever, as a fraction, and its shortest period. @param {number[]} w */
export function word(w) { const n = w.length; let d = 1; while (n % d || w.some((b, i) => b !== w[i % d])) d++; return { top: parseInt(w.join(''), 2), bottom: 2 ** n - 1, period: d }; }
/** Rotations by a part of the circle. @type {Record<string, number>} */
export const TURNS = { third: 1 / 3, fifths: 2 / 5, golden: (Math.sqrt(5) - 1) / 2 };
/** The share of the first n points of an orbit that lie in the first quarter of the circle. @param {string} k @param {number} x @param {number} n */
export const share = (k, x, n) => { let s = 0; for (let i = 0; i < n; i++) s += +((x + i * TURNS[k] + 1e-9) % 1 < 0.25); return s / n; };
/** The field of Lorenz. @param {number} rho */
export const lorenz = (rho) => (/** @type {number[]} */ [x, y, z]) => [10 * (y - x), x * (rho - z) - y, x * y - (8 / 3) * z];
/** How often x changes its sign. @param {number[][]} Z */
export const sides = (Z) => Z.filter((z, i) => i && z[0] * Z[i - 1][0] < 0).length;

/** A chart in a plane of pixels: the box from (l, b) with the size w × h shows x0 ≤ x ≤ x1 and y0 ≤ y ≤ y1. @param {any} P @param {number[]} box @param {Pt} X @param {Pt} Y */
function chart(P, [l, b, w, h], [x0, x1], [y0, y1]) {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([l + ((x - x0) / (x1 - x0)) * w, b + ((y - y0) / (y1 - y0)) * h]);
  const inside = (/** @type {Pt} */ [x, y]) => x > l - 1e-6 && x < l + w + 1e-6 && y > b - 1e-6 && y < b + h + 1e-6;
  /** The part of a segment inside the box. @param {Pt} p @param {Pt} q @returns {Pt[]} */
  const cut = (p, q) => { let s = 0, t = 1; for (const [o, d, lo, hi] of [[p[0], q[0] - p[0], l, l + w], [p[1], q[1] - p[1], b, b + h]]) if (Math.abs(d) > 1e-12) { const u = [(lo - o) / d, (hi - o) / d].sort((m, n) => m - n); s = Math.max(s, u[0]); t = Math.min(t, u[1]); } const go = (/** @type {number} */ r) => /** @type {Pt} */ ([p[0] + r * (q[0] - p[0]), p[1] + r * (q[1] - p[1])]); return [go(s), go(t)]; };
  return {
    at, /** @param {number} x @param {number} y */ has: (x, y) => inside(at(x, y)),
    /** The x and y of a point of the plane. @param {Pt} z @returns {Pt} */ inv: (z) => [x0 + ((z[0] - l) / w) * (x1 - x0), y0 + ((z[1] - b) / h) * (y1 - y0)],
    /** The frame with the numbers xs below it and ys on its left. @param {number[]} xs @param {number[]} ys */
    frame(xs, ys) { P.path(corners(l, b, w, h), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (const x of xs) { P.path([at(x, y0), at(x, y1)], { stroke: paint(x ? 'line' : 'mute'), 'stroke-width': x ? 0.7 : 1 }); P.text([at(x, y0)[0], b], num(x), { ...mid('mute'), 'font-size': 12 }, 0, 14); } for (const y of ys) { P.path([at(x0, y), at(x1, y)], { stroke: paint(y ? 'line' : 'mute'), 'stroke-width': y ? 0.7 : 1 }); P.text([l, at(x0, y)[1]], num(y), { ...mid('mute'), 'font-size': 12 }, -13, 4); } },
    /** A path, cut off at the frame. @param {number[][]} Z @param {any} style */
    trail(Z, style) { /** @type {Pt[]} */ let run = []; const end = () => { if (run.length > 1) P.path(run, style); run = []; }; const q = Z.map((z) => at(z[0], z[1])); for (let i = 1; i < q.length; i++) { const a = inside(q[i - 1]), c = inside(q[i]); if (!a && !c && !meets(q[i - 1], q[i], l + w / 2, b + h / 2, w / 2, h / 2)) { end(); continue; } const [u, v] = a && c ? [q[i - 1], q[i]] : cut(q[i - 1], q[i]); if (!run.length) run.push(u); run.push(v); if (!c) end(); } end(); },
  };
}
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // An orbit of a flow.
  flow: {
    height: 290, last: 246,
    desc: 'Short strokes show the direction of the vector field. The orbit of the yellow point is blue; the blue point is where it is at the time t.',
    draw(fig) {
      const u = 31.5, P = fig.plane(152, 135, 1, 142, 121, true), C = chart(P, [-116, -86, 8 * u, 6 * u], [-4, 4], [-3, 3]), T = slider(fig, 'fl-t', 4, () => change()); let k = 'swing', z = /** @type {Pt} */ ([-1, 1]); const change = () => { goals.update(); draw(); }, show = fig.choice('fl-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), t = () => T.v / 2, end = () => /** @type {Pt} */ (orbit(FIELDS[k].f, z, t()).at(-1)), rests = () => FIELDS[k].rest.some((q) => Math.hypot(q[0] - z[0], q[1] - z[1]) < 1e-9), gap = () => { const e = end(); return Math.min(...FIELDS[k].rest.map((q) => Math.hypot(q[0] - e[0], q[1] - e[1]))); };
      function draw() {
        show(); T.show(num(t())); fig.clear(); C.frame([-2, 0, 2], [-2, 0, 2]); const f = FIELDS[k].f;
        for (let x = -3.5; x < 4; x++) for (let y = -2.5; y < 3; y++) { const v = f([x, y]), n = Math.hypot(v[0], v[1]) || 1, [a, b] = C.at(x, y), c = (9 * v[0]) / n, d = (9 * v[1]) / n; P.path([[a - c, b - d], [a + c, b + d]], { stroke: paint('line'), 'stroke-width': 1.5 }); }
        for (const q of FIELDS[k].rest) P.dot(C.at(...q), 5, paint('green')); const Z = orbit(f, z, t()), e = /** @type {Pt} */ (Z.at(-1)); C.trail(Z, { stroke: paint('blue'), 'stroke-width': 3 }); if (C.has(...e)) P.dot(C.at(...e), 6, paint('blue'));
        P.drag('p', 'the start p', C.at(...z), { step: u / 2, r: 9, ok: (/** @type {Pt} */ w) => { const [x, y] = C.inv(w); return Math.abs(x) < 3.6 && Math.abs(y) < 2.6; }, say: () => `x = ${num(z[0])}, y = ${num(z[1])}` }, (/** @type {Pt} */ w) => { z = /** @type {Pt} */ (C.inv(w).map((x) => Math.round(2 * x) / 2 || 0)); change(); });
        const l = lines(fig, 312), g = gap(); l(48, 'the start p:', bold('yellow')); l(72, `(${num(z[0])}, ${num(z[1])})`, bold('yellow')); l(108, `at the time t = ${num(t())}:`, bold('blue')); l(132, C.has(...e) ? `(${num(e[0], 3)}, ${num(e[1], 3)})` : 'outside of the picture', bold('blue')); l(180, 'green: points at rest', bold('green')); l(204, 'distance from the nearest:'); l(228, g < 1e-9 ? '0' : g < 0.0005 ? 'less than 0.0005, not 0' : num(g, 3));
      }
      const setup = () => { k = 'swing'; z = [-1, 1]; T.v = 4; };
      const goals = fig.goals({
        state: () => [k, z, T.v],
        targets: [
          { goal: 'Take the pendulum. Find a start for which it goes over the top.', setup, check: () => (k !== 'swing' ? 'choose the pendulum.' : energy(z) > 1 || 'the pendulum swings back.'), hint: 'Give it a larger speed, that is, a larger $|y|$.', why: 'The energy $\\frac12y^2-\\cos x$ does not change along an orbit. At the top, $x=\\pi$, it is at least $1$. So the start must have an energy larger than $1$.' },
          { goal: 'Take $x\'=-x$, $y\'=-2y$. Find a start different from $(0,0)$ whose orbit is part of a straight line.', setup, check: () => (k !== 'sink' ? 'choose the other system.' : rests() ? 'this point is at rest.' : !z[0] || !z[1] || 'the orbit is curved.'), hint: 'The solution is $(ae^{-t},be^{-2t})$.', why: 'On the axes one of the two numbers is always $0$. All other orbits lie on the parabolas $y=cx^2$ with $c\\ne0$.' },
          { goal: 'Take a start that is not at rest. Make the orbit arrive at a green point.', setup, impossible: true, check: () => (rests() ? 'this start is at rest.' : `the distance is ${gap() < 0.0005 ? 'very small, but not $0$' : `$${gap().toFixed(3)}$`}.`), why: 'The point at rest is an orbit of its own, and two different orbits never meet. An orbit can come as close as we want to a point at rest, but it needs infinitely much time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A system and its linear part.
  linear: {
    height: 330,
    desc: 'Two orbits of a system in the plane on the left, and two orbits of its linear part on the right. They start at the distances 0.3 and 1 from the point 0.',
    draw(fig) {
      const L = fig.plane(145, 135, 74, 1.72), R = fig.plane(435, 135, 74, 1.72), A = slider(fig, 'li-a', 1, () => change()), B = slider(fig, 'li-c', -1, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v / 4, c = () => B.v, fate = () => (a() < 0 || (!a() && c() < 0) ? 'in' : !a() && !c() ? 'round' : 'out');
      const spiral = (/** @type {any} */ P, /** @type {number} */ k, /** @type {number} */ r, /** @type {string} */ col) => { const z = (/** @type {number} */ t) => { const s = radius(a(), k, r, t); return /** @type {Pt} */ ([s * Math.cos(t), s * Math.sin(t)]); }; /** @type {Pt[]} */ const Z = []; for (let t = 0; t < 22; t += 0.05) { if (radius(a(), k, r, t) > 1.68) break; Z.push(z(t)); } P.path(Z, { stroke: paint(col), 'stroke-width': 2.5 }); const s = Math.min(1, (Z.length - 6) * 0.05), p = z(s), q = z(s + 0.2); arrow(P, p, [q[0] - p[0], q[1] - p[1]], paint(col)); P.dot([r, 0], 6, paint(col)); };
      function draw() {
        A.show(num(a())); B.show(num(c())); fig.clear(); for (const [P, k] of /** @type {[any, number][]} */ ([[L, c()], [R, 0]])) { spiral(P, k, 1, 'blue'); spiral(P, k, 0.3, 'yellow'); P.dot([0, 0], 4, paint('ink')); }
        fig.write(290, 292, a() ? `eigenvalues: ${num(a())} ± i, real part not 0` : 'eigenvalues: ± i, real part 0', { ...THICK, ...mid(a() ? 'green' : 'pink') });
        fig.write(290, 318, `the system near 0: ${{ in: 'the orbits go to 0', round: 'the orbits are circles', out: 'the orbits go away from 0' }[fate()]}`);
      }
      const setup = () => { A.v = 1; B.v = 0; }; setup(); 
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Make the linear part turn in circles, while the orbits of the system go to $0$.', setup, check: () => (a() ? 'the orbits of the linear part are no circles.' : c() < 0 || 'the orbits of the system do not go to $0$.'), hint: 'Which $a$ gives circles on the right side?', why: 'For $a=0$ the linear part does not decide. The term $c\\,r^3$ is small near $0$, but it is the only one that changes $r$.' },
          { goal: 'Make the orbits near $0$ go away, but no orbit on the left leaves the picture.', setup, check: () => (a() <= 0 ? 'the orbits near $0$ must go away for the linear part too.' : c() < 0 || 'the orbits leave the picture.'), hint: 'For small $r$ the term $ar$ counts, for large $r$ the term $cr^3$.', why: 'Then $r\'=ar+cr^3$ is $0$ for $r=\\sqrt{-a/c}$. All orbits except the point $0$ approach this circle. The linear part knows nothing about it.' },
          { goal: 'Take $a\\lt0$. Make the orbits that start very close to $0$ go away from $0$.', setup, impossible: true, check: () => (a() >= 0 ? 'choose $a\\lt0$.' : 'they go to $0$.'), why: 'If $r$ is small, then $|c|\\,r^2\\lt|a|$, and $r\'\\lt0$. So near $0$ the linear part wins, for each $c$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The plane of trace and determinant.
  trace: {
    height: 330,
    desc: 'On the left a point with the coordinates trace T and determinant D, with the parabola D = T²/4. On the right some orbits of a linear system with this trace and this determinant.',
    draw(fig) {
      const L = fig.plane(145, 135, 38, 3.3), R = fig.plane(435, 135, 62, 2.02); let z = /** @type {Pt} */ ([1, 2]); const change = () => { goals.update(); draw(); }, k = () => kind(...z), lam = () => { const [T, D] = z, q = T * T - 4 * D; return q < 0 ? `${T ? `${num(T / 2)} ` : ''}± ${num(Math.sqrt(-q) / 2)}i` : q ? `${num((T + Math.sqrt(q)) / 2)} and ${num((T - Math.sqrt(q)) / 2)}` : `${num(T / 2)}, twice`; };
      const COL = /** @type {Record<string, string>} */ ({ saddle: 'pink', degenerate: 'mute', centre: 'violet', 'stable node': 'green', 'stable spiral': 'green', 'unstable node': 'yellow', 'unstable spiral': 'yellow' });
      function draw() {
        fig.clear(); const [T, D] = z, col = COL[k()]; L.path(range(-3.3, 3.3, 60).map((t) => [t, (t * t) / 4]), { stroke: paint('blue'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }); L.text([2.9, 0], 'T', { ...THICK, class: 'halo' }, 0, 18); L.text([0, 2.9], 'D', { ...THICK, class: 'halo' }, -14, 5);
        const ok = (/** @type {Pt} */ [x, y]) => Math.abs(x) <= 2 && Math.abs(y) <= 2;
        for (let j = 0; j < 8; j++) { const s = /** @type {Pt} */ ([Math.cos((j * PI) / 4 + 0.001 * +(j % 2 > 0)), Math.sin((j * PI) / 4)].map((x) => (Math.abs(x) < 1e-9 ? 0 : x))); /** @type {Pt[]} */ const Z = [s]; for (const d of [-1, 1]) for (let i = 1; i < 160; i++) { const w = linear(T, D, s, 0.04 * d * i); if (!ok(w)) break; if (d < 0) Z.unshift(w); else Z.push(w); } if (Z.length > 1) R.path(Z, { stroke: paint(col), 'stroke-width': 2 }); const w = linear(T, D, s, 0.02), v = Math.hypot(w[0] - s[0], w[1] - s[1]); if (v > 1e-9) arrow(R, s, [((w[0] - s[0]) / v) * 0.24, ((w[1] - s[1]) / v) * 0.24], paint(col), (q) => q, 2); }
        R.dot([0, 0], 4, paint('ink'));
        L.drag('z', 'the point (T, D)', z, { step: 0.5, r: 9, ok: (/** @type {Pt} */ [x, y]) => Math.abs(x) <= 3 && Math.abs(y) <= 3, say: () => `trace ${num(T)}, determinant ${num(D)}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        fig.write(290, 292, `T = ${num(T)}, D = ${num(D)}: ${k() === 'degenerate' ? 'an eigenvalue is 0' : k()}`, { ...THICK, ...mid(col === 'mute' ? 'ink' : col) }); fig.write(290, 318, `eigenvalues ${lam()}`);
      }
      const setup = () => { z = [1, 2]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Make a saddle: most orbits come nearer first and then go away.', setup, check: () => k() === 'saddle' || `it is ${k() === 'degenerate' ? 'no saddle: an eigenvalue is $0$' : `${k()[0] === 'u' ? 'an' : 'a'} ${k()}`}.`, hint: 'The product of the eigenvalues must be negative.', why: 'The determinant is the product of the eigenvalues. For $D\\lt0$ one of them is positive and one is negative.' },
          { goal: 'Make all orbits go to $0$ while they turn around it.', setup, check: () => k() === 'stable spiral' || `it is ${k() === 'degenerate' ? 'no spiral: an eigenvalue is $0$' : `${k()[0] === 'u' ? 'an' : 'a'} ${k()}`}.`, hint: 'The real part of the eigenvalues is $\\frac T2$.', why: 'We need $T\\lt0$ and a point above the parabola. There $T^2\\lt4D$, and the eigenvalues are not real.' },
          { goal: 'Take $D\\lt0$. Make the orbits turn around $0$.', setup, impossible: true, check: () => (z[1] >= 0 ? 'choose $D\\lt0$.' : 'the eigenvalues are real, and no orbit turns around $0$.'), why: 'For $D\\lt0$ the number $T^2-4D$ is positive. So there are two real eigenvalues, and the lines of their eigenvectors consist of orbits that no other orbit can cross.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The limit cycle of van der Pol's oscillator.
  cycle: {
    height: 300, last: 216,
    desc: 'An orbit of the oscillator of van der Pol in blue, from the yellow start. The limit cycle is green.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = chart(P, [-116, -100, 252, 220], [-3, 3], [-6, 6]), M = slider(fig, 'cy-m', 1, () => change()); let z = /** @type {Pt} */ ([0.5, 0]); const change = () => { goals.update(); draw(); }, mu = () => M.v / 2, rest = () => !z[0] && !z[1], inner = () => { if (!mu()) return false; const { loop } = cycle(mu()); let n = 0; loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length]; if (a[1] > z[1] !== b[1] > z[1] && z[0] < a[0] + ((z[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) n++; }); return n % 2 > 0; };
      function draw() {
        M.show(num(mu())); fig.clear(); C.frame([-2, 0, 2], [-4, 0, 4]); if (mu()) C.trail(cycle(mu()).loop, { stroke: paint('green'), 'stroke-width': 6 }); C.trail(orbit(vdp(mu()), z, mu() ? 25 : 7, 0.02).filter((_, i) => i % 2 === 0), { stroke: paint('blue'), 'stroke-width': 2 }); P.dot(C.at(0, 0), 4, paint('ink'));
        P.drag('p', 'the start', C.at(...z), { step: 21, r: 9, ok: (/** @type {Pt} */ w) => { const [x, y] = C.inv(w); return Math.abs(x) < 2.8 && Math.abs(y) < 5.8; }, by: (/** @type {Pt} */ d) => C.at(Math.max(-2.5, Math.min(2.5, z[0] + d[0] / 42)), Math.max(-5, Math.min(5, z[1] + d[1] / 21))), say: () => `x = ${num(z[0])}, y = ${num(z[1])}` }, (/** @type {Pt} */ w) => { const [x, y] = C.inv(w); z = [Math.round(2 * x) / 2 || 0, Math.round(y) || 0]; change(); });
        const l = lines(fig, 312); l(48, `μ = ${num(mu())}`, BOLD); l(84, `the start: (${num(z[0])}, ${num(z[1])})`, bold('yellow')); l(108, rest() ? 'at rest' : !mu() ? 'the orbit is a circle' : inner() ? 'the orbit goes outwards' : 'the orbit goes inwards', bold('blue')); if (mu()) { l(156, 'the limit cycle', bold('green')); l(180, `time of one round: ${num(cycle(mu()).period)}`, bold('green')); } else { l(156, 'no limit cycle'); l(180, 'time of one round: 6.28'); } l(210, 'across: x, up: y = x′', START);
      }
      const setup = () => { M.v = 2; z = [0.5, 0]; }; setup();
      const goals = fig.goals({
        state: () => [M.v, z],
        targets: [
          { goal: 'Find $\\mu$ for which every orbit is closed.', setup, check: () => !mu() || 'only one orbit, the green one, is closed.', hint: 'Without friction the energy stays the same.', why: 'For $\\mu=0$ the equation is $x\'\'=-x$, and the orbits are circles. None of them is a limit cycle, because each has other closed orbits as near as we want.' },
          { goal: 'Make the oscillator slow: one round on the limit cycle must take more than $8$.', setup, check: () => (mu() ? cycle(mu()).period > 8 || `one round takes $${cycle(mu()).period.toFixed(2)}$.` : 'there is no limit cycle.'), hint: 'Make $\\mu$ larger.', why: 'For large $\\mu$ the point waits near $x=\\pm2$ for a long time and then jumps to the other side. For small $\\mu$ one round takes about $2\\pi$.' },
          { goal: 'Take $\\mu\\gt0$. Find a start different from $(0,0)$ whose orbit goes to $(0,0)$.', setup, impossible: true, check: () => (!mu() ? 'choose $\\mu\\gt0$.' : rest() ? 'choose another start.' : 'the orbit goes to the green cycle.'), why: 'The linear part at $(0,0)$ has the trace $\\mu\\gt0$ and the determinant $1$. So near $(0,0)$ all orbits go away.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A cobweb of the logistic map.
  cobweb: {
    height: 300, last: 246,
    desc: 'The graph of f(x) = r x (1 − x) in blue and the diagonal. The yellow path goes from the start up to the graph, across to the diagonal, and so on.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = chart(P, [-106, -96, 220, 214], [0, 1], [0, 1]), R = slider(fig, 'co-r', 15, () => change()); let x = 0.2; const change = () => { goals.update(); draw(); }, r = () => R.v / 10, lim = () => limit(r(), x), ends = () => x === 0 || x === 1;
      function draw() {
        R.show(num(r())); fig.clear(); C.frame([0, 0.5, 1], [0.5, 1]); const f = logistic(r()); C.trail([[0, 0], [1, 1]], { stroke: paint('mute'), 'stroke-width': 1.5 }); C.trail(range(0, 1, 100).map((t) => [t, f(t)]), { stroke: paint('blue'), 'stroke-width': 3 });
        /** @type {number[][]} */ const Z = [[x, 0]]; let y = x; for (let i = 0; i < 60; i++) { const w = f(y); Z.push([y, w], [w, w]); y = w; } C.trail(Z, { stroke: paint('yellow'), 'stroke-width': 1.5 });
        P.drag('x', 'the start', C.at(x, 0), { flat: true, step: 11, r: 9, ok: (/** @type {Pt} */ w) => { const v = C.inv(w)[0]; return v > -0.01 && v < 1.01; }, say: () => `x = ${num(x)}` }, (/** @type {Pt} */ w) => { x = Math.round(20 * C.inv(w)[0]) / 20; change(); });
        const l = lines(fig, 312), v = lim(), a = f(x), b = f(a), c = f(b); l(48, `f(x) = ${num(r())} · x(1 − x)`, bold('blue')); l(84, `start ${num(x)}, then`, bold('yellow')); l(108, `${num(a, 3)}, ${num(b, 3)}, ${num(c, 3)}, …`, bold('yellow')); l(156, v === null ? 'the orbit has no limit' : `the orbit goes to ${num(v, 3)}`, BOLD); if (r() > 1) { l(204, `the other fixed point: ${num(1 - 1 / r(), 3)}`); l(228, `f′ there: ${num(2 - r())}`, bold(r() <= 3 ? 'green' : 'pink')); } else { l(204, 'the only fixed point: 0'); l(228, `f′ there: ${num(r())}`, bold('green')); }
      }
      const setup = () => { R.v = 15; x = 0.2; };
      const goals = fig.goals({
        state: () => [R.v, x],
        targets: [
          { goal: 'Take a start between $0$ and $1$. Make the orbit go to $0$.', setup, check: () => (ends() ? 'choose a start between $0$ and $1$.' : lim() === 0 || 'it does not go to $0$.'), hint: 'Make $r$ small. Then the graph lies below the diagonal.', why: 'For $r\\le1$ we have $f(x)\\lt x$ for $0\\lt x\\lt1$. So the orbit goes down, and its limit must be a fixed point. There is one more way: for $r=4$ the start $\\frac12$ goes to $1$ and then to $0$.' },
          { goal: 'Make the orbit approach a limit from both sides in turn: larger, smaller, larger, …', setup, check: () => (ends() || lim() === null || lim() === 0 ? 'the orbit must go to a limit different from $0$.' : arrives(r(), x) ? 'this orbit reaches its limit after a few steps and stays there.' : (r() > 2 && r() <= 3) || 'it comes from one side in the end.'), hint: 'The derivative at the fixed point must be negative, but larger than $-1$.', why: 'Near the fixed point the distance is multiplied by about $f\'(x^*)=2-r$. For $2\\lt r\\lt3$ this lies between $-1$ and $0$. For $r=3$ the orbit still goes to its limit, but very slowly.' },
          { goal: 'Take $r=2.5$. Find a start between $0$ and $1$ whose orbit goes to $0$.', setup, impossible: true, check: () => (R.v !== 25 ? 'choose $r=2.5$.' : ends() ? 'choose a start between $0$ and $1$.' : 'it goes to $0.6$.'), why: 'Near $0$ the distance from $0$ is multiplied by about $2.5$ in each step. So an orbit cannot approach $0$. It would have to hit $0$, but $f(x)=0$ holds only for $x=0$ and $x=1$, and $f(x)\\le0.625$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The second iterate and the two-cycle.
  second: {
    height: 300, last: 246,
    desc: 'The graph of the second iterate of the logistic map in blue and the diagonal. The violet point is the fixed point of f, and the yellow points form the two-cycle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = chart(P, [-106, -96, 220, 214], [0, 1], [0, 1]), R = slider(fig, 'se-r', 56, () => change()); const change = () => { goals.update(); draw(); }, r = () => R.v / 20, m = () => (2 - r()) ** 2, has = () => r() > 3;
      function draw() {
        R.show(num(r())); fig.clear(); C.frame([0, 0.5, 1], [0.5, 1]); const f = logistic(r()), x = 1 - 1 / r(); C.trail([[0, 0], [1, 1]], { stroke: paint('mute'), 'stroke-width': 1.5 }); C.trail(range(0, 1, 160).map((t) => [t, f(f(t))]), { stroke: paint('blue'), 'stroke-width': 3 }); P.dot(C.at(x, x), 6, paint('violet'));
        const l = lines(fig, 312), word = (/** @type {number} */ v) => (Math.abs(v) < 1 ? 'stable' : near(Math.abs(v), 1) ? 'just at the limit' : 'not stable'); l(48, 'blue: f(f(x))', bold('blue')); l(84, `fixed point of f: ${num(x, 3)}`, bold('violet')); l(108, `derivative of f² there: ${num(m(), 3)}`); l(132, word(m()), bold(m() < 1 ? 'green' : 'pink'));
        if (has()) { const { p, q, m: v } = pair(r()); P.dot(C.at(p, p), 6, paint('yellow')); P.dot(C.at(q, q), 6, paint('yellow')); l(180, `two-cycle: ${num(p, 3)} and ${num(q, 3)}`, bold('yellow')); l(204, `derivative of f² there: ${num(v, 3)}`); l(228, word(v), bold(Math.abs(v) < 1 ? 'green' : 'pink')); } else l(180, 'there is no two-cycle');
      }
      const setup = () => { R.v = 56; }, two = () => has() && Math.abs(pair(r()).m) < 1;
      const goals = fig.goals({
        state: () => R.v,
        targets: [
          { goal: 'Find a stable two-cycle.', setup, check: () => two() || (has() ? 'the two-cycle is not stable.' : 'there is no two-cycle.'), hint: 'The derivative of $f^2$ at the two points must lie between $-1$ and $1$.', why: 'At $r=3$ the slope of $f^2$ at the fixed point becomes larger than $1$. So the graph crosses the diagonal at two more points beside it. This is where the two-cycle is born.' },
          { goal: 'Find a two-cycle that is approached very fast: the derivative must lie between $-0.1$ and $0.1$.', setup, check: () => (has() ? Math.abs(pair(r()).m) < 0.1 || `the derivative is $${pair(r()).m.toFixed(3)}$.` : 'there is no two-cycle.'), hint: 'The derivative goes from $1$ to $-1$ while $r$ goes from $3$ to about $3.449$.', why: 'The derivative is $4+2r-r^2$. It is $0$ for $r=1+\\sqrt5\\approx3.236$. Then $\\frac12$ belongs to the cycle, and there the graph of $f$ is horizontal.' },
          { goal: 'Make the fixed point stable and find a two-cycle for the same $r$.', setup, impossible: true, check: () => (has() ? 'the fixed point is not stable.' : 'there is no two-cycle.'), why: 'The two points solve $r^2x^2-r(r+1)x+(r+1)=0$. This has two real solutions only if $(r+1)(r-3)\\gt0$, that is, for $r\\gt3$. But then $|2-r|\\gt1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three bifurcations.
  bifurcation: {
    height: 330, last: 252,
    desc: 'Above: the graph of the right-hand side g(x) with the points at rest, and arrows for the direction in which x moves. Below: the points at rest for each value of the parameter, stable ones solid and green, others dashed and pink.',
    draw(fig) {
      const P = fig.plane(152, 158, 1, 142, 146, true), A = chart(P, [-116, 24, 252, 116], [-2, 2], [-2, 2]), B = chart(P, [-116, -128, 252, 124], [-2.2, 2.2], [-2.2, 2.2]), M = slider(fig, 'bi-m', 2, () => change()); let k = 'fold'; const change = () => { goals.update(); draw(); }, show = fig.choice('bi-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), mu = () => M.v / 2, S = () => FAMILIES[k].rest(mu()), good = () => S().filter((x) => stable(k, x, mu())).length;
      function draw() {
        show(); M.show(num(mu())); fig.clear(); const m = mu(), F = FAMILIES[k], s = S(); A.frame([-1, 0, 1], [0]); A.trail(range(-2, 2, 160).map((x) => [x, F.f(x, m)]), { stroke: paint('blue'), 'stroke-width': 2.5 });
        const cuts = [-2, ...s, 2]; cuts.slice(1).forEach((x, i) => { const c = (x + cuts[i]) / 2, v = Math.sign(F.f(c, m)), [a, b] = A.at(c, 0); if (v && x - cuts[i] > 0.4) arrow(P, [a - 11 * v, b], [22 * v, 0], paint('yellow')); }); for (const x of s) P.dot(A.at(x, 0), 6, paint(stable(k, x, m) ? 'green' : 'pink'));
        B.frame([-2, -1, 0, 1, 2], [-1, 0, 1]); const G = { stroke: paint('green'), 'stroke-width': 3 }, D = { stroke: paint('pink'), 'stroke-width': 3, 'stroke-dasharray': '6 4' }, half = range(0, 1.48, 60); if (k === 'fold') { B.trail(half.map((x) => [x * x, x]), G); B.trail(half.map((x) => [x * x, -x]), D); } else if (k === 'cross') { B.trail([[-2.2, 0], [0, 0]], G); B.trail([[0, 0], [2.2, 0]], D); B.trail([[-2.2, -2.2], [0, 0]], D); B.trail([[0, 0], [2.2, 2.2]], G); } else { B.trail([[-2.2, 0], [0, 0]], G); B.trail([[0, 0], [2.2, 0]], D); for (const e of [-1, 1]) B.trail(half.map((x) => [x * x, e * x]), G); }
        B.trail([[m, -2.2], [m, 2.2]], { stroke: paint('yellow'), 'stroke-width': 2 }); for (const x of s) P.dot(B.at(m, x), 5, paint(stable(k, x, m) ? 'green' : 'pink'));
        const l = lines(fig, 312), n = s.length, g = good(); l(48, `x′ = g(x) = ${{ fold: 'μ − x²', cross: 'μx − x²', fork: 'μx − x³' }[k]}`, bold('blue')); l(72, `μ = ${num(m)}`, bold('yellow')); l(108, `points at rest: ${n}`, BOLD); l(132, `stable: ${g}`, bold('green')); l(156, `not stable: ${n - g}`, bold('pink')); l(222, 'below: across μ, up x'); l(246, 'the points at rest for all μ');
      }
      const setup = () => { k = 'fold'; M.v = 2; };
      const goals = fig.goals({
        state: () => [k, M.v],
        targets: [
          { goal: 'Take $x\'=\\mu-x^2$. Make all points at rest disappear.', setup, check: () => (k !== 'fold' ? 'choose the first family.' : !S().length || `there ${S().length > 1 ? 'are $2$' : 'is $1$'}.`), hint: 'When does $\\mu-x^2=0$ have no real solution?', why: 'For $\\mu\\to0$ the stable and the unstable point move together. At $\\mu=0$ they are one point, and for $\\mu\\lt0$ there is none.' },
          { goal: 'Find a family and a $\\mu$ with two stable points.', setup, check: () => good() === 2 || `there ${good() === 1 ? 'is $1$ stable point' : 'is no stable point'}.`, hint: 'Try the family with $x^3$.', why: 'For $\\mu\\gt0$ the points $\\pm\\sqrt\\mu$ are stable, and $0$ lies between them and is not stable. Between two neighbouring stable points on a line there is always an unstable one.' },
          { goal: 'Take $x\'=\\mu x-x^3$. Make exactly two points at rest.', setup, impossible: true, check: () => (k !== 'fork' ? 'choose the family with $x^3$.' : `there ${S().length > 1 ? 'are $3$' : 'is $1$'}.`), why: 'If $x$ is at rest, then $-x$ is at rest too, because the right-hand side only changes its sign. And $0$ is always at rest. So the number is odd.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two orbits that start close together.
  chaos: {
    height: 300, last: 246,
    desc: 'Two orbits of the logistic map in yellow and blue against the step n. Their starts differ by a very small number.',
    draw(fig) {
      const N = 45, P = fig.plane(152, 140, 1, 142, 126, true), C = chart(P, [-116, -96, 252, 214], [0, N], [0, 1]), R = slider(fig, 'ch-r', 40, () => change()), K = slider(fig, 'ch-k', 6, () => change()); const change = () => { goals.update(); draw(); }, r = () => R.v / 10, n = () => apart(r(), K.v, N);
      function draw() {
        R.show(num(r())); K.show(K.v); fig.clear(); C.frame([0, 10, 20, 30, 40], [0.5, 1]); const f = logistic(r()); for (const [s, c, w] of /** @type {[number, string, number][]} */ ([[0.3, 'yellow', 3.5], [0.3 + 10 ** -K.v, 'blue', 1.5]])) { let x = s; /** @type {number[][]} */ const Z = []; for (let i = 0; i <= N; i++) { Z.push([i, x]); x = f(x); } C.trail(Z, { stroke: paint(c), 'stroke-width': w }); }
        const l = lines(fig, 312), e = exponent(r()), q = n(); if (q) C.trail([[q, 0], [q, 1]], { stroke: paint('pink'), 'stroke-width': 2, 'stroke-dasharray': '5 4' }); l(48, 'start 0.3', bold('yellow')); l(72, `start 0.3 + 10^{−${K.v}}`, bold('blue')); l(108, 'distance above 0.3:'); l(132, q ? `first at step ${q}` : `not in ${N} steps`, bold(q ? 'pink' : 'green')); l(180, 'Lyapunov exponent:'); l(204, num(e), bold(e > 0 ? 'pink' : 'green')); l(240, 'across: step n, up: x');
      }
      const setup = () => { R.v = 40; K.v = 6; };
      const goals = fig.goals({
        state: () => [R.v, K.v],
        targets: [
          { goal: 'Make the distance larger than $0.3$ before step $12$.', setup, check: () => (n() > 0 && n() < 12) || (n() ? `it happens at step $${n()}$.` : 'the orbits stay together.'), hint: 'Make the first distance larger.', why: 'For $r=4$ the distance doubles in each step on average. From $10^{-3}$ to $0.3$ it takes about $8$ doublings.' },
          { goal: 'Find $r$ for which the exponent is negative.', setup, check: () => exponent(r()) < 0 || 'the exponent is positive.', hint: 'Which $r$ have a stable cycle?', why: 'Then the orbits approach a stable cycle, and small distances shrink. For $r=3.2$ to $3.5$ the cycle has $2$ or $4$ points.' },
          { goal: 'Take $r=4$. Make the two orbits stay closer than $0.3$ for all $45$ steps.', setup, impossible: true, check: () => (R.v !== 40 ? 'choose $r=4$.' : `they separate at step $${n()}$.`), why: 'A ten times smaller first distance gives only three or four more steps, because $2^{3.3}\\approx10$. Even with $10^{-10}$ the orbits separate before step $45$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The area of a set under a flow.
  area: {
    height: 290, last: 228,
    desc: 'A disk of start points in grey for a pendulum with friction, and where these points are at the time t in blue.',
    draw(fig) {
      const P = fig.plane(152, 135, 1, 142, 121, true), C = chart(P, [-116, -80, 252, 189], [-2.8, 2.8], [-2.1, 2.1]), T = slider(fig, 'ar-t', 3, () => change()), F = slider(fig, 'ar-c', 0, () => change()); const change = () => { goals.update(); draw(); }, t = () => T.v / 2, c = () => F.v / 10, part = () => Math.exp(-c() * t());
      function draw() {
        T.show(num(t())); F.show(num(c())); fig.clear(); C.frame([-2, 0, 2], [-1, 0, 1]); P.path(blob(0, 0).map((z) => C.at(...z)), { close: 1, stroke: paint('mute'), 'stroke-width': 1.5, fill: wash('mute', 14) }); const Z = blob(c(), t()); P.path(Z.map((z) => C.at(...z)), { close: 1, stroke: paint('blue'), 'stroke-width': 2, fill: wash('blue', 30) }); P.dot(C.at(0, 0), 4, paint('ink'));
        const l = lines(fig, 312); l(48, `friction c = ${num(c())}`, BOLD); l(72, `divergence: ${num(-c())}`); l(120, `area at the time 0: ${num(PI / 4, 3)}`); l(144, `at the time ${num(t())}: ${num((PI / 4) * part(), 3)}`, bold('blue')); l(192, `longest distance: ${num(extent(Z))}`); l(222, 'across: angle, up: its speed');
      }
      const setup = () => { T.v = 3; F.v = 0; };
      const goals = fig.goals({
        state: () => [T.v, F.v],
        targets: [
          { goal: 'Make the area less than half of the area at the start.', setup, check: () => part() < 0.5 || `the area is $${Math.round(100 * part())}$ percent.`, hint: 'You need friction and time.', why: 'The area is multiplied by $e^{-ct}$. This is less than $\\frac12$ as soon as $ct\\gt\\ln2\\approx0.69$.' },
          { goal: 'Keep the area, but make two points of the set more than $2$ apart.', setup, check: () => (c() ? 'with friction the area shrinks.' : extent(blob(0, t())) > 2 || `the longest distance is $${extent(blob(0, t())).toFixed(2)}$.`), hint: 'Wait without friction.', why: 'A pendulum with a large swing needs more time for one swing. So the outer points stay behind, and the set becomes long and thin. Its area does not change.' },
          { goal: 'Take $c=0$. Make the area smaller.', setup, impossible: true, check: () => (c() ? 'choose $c=0$.' : 'the area is the same as at the start.'), why: 'The field $(y,-\\sin x)$ has the divergence $0$. By the theorem of Liouville its flow keeps all areas.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The return map of a cycle.
  section: {
    height: 300, last: 240,
    desc: 'An orbit in blue that turns around 0 and cuts the green half-line in the yellow start and in the pink points. The dashed circle has the radius 1.',
    draw(fig) {
      const P = fig.plane(145, 140, 74, 1.72), A = slider(fig, 'po-a', 1, () => change()); let r = 0.4; const change = () => { goals.update(); draw(); }, a = () => A.v / 20, hits = () => { const H = [r]; for (let i = 0; i < 3; i++) { const v = back(a(), H[i]); if (v > 1.68) break; H.push(v); } return H; };
      function draw() {
        A.show(num(a())); fig.clear(); const H = hits(); P.ring([0, 0], 1, { stroke: paint('mute'), 'stroke-width': 2, 'stroke-dasharray': '6 5' }); P.path([[0, 0], [1.7, 0]], { stroke: paint('green'), 'stroke-width': 4 }); /** @type {Pt[]} */ const Z = []; for (let t = 0; t <= 6 * PI + 0.001; t += PI / 60) { const s = radius(a(), -a(), r, t); if (s > 1.68) break; Z.push([s * Math.cos(t), s * Math.sin(t)]); } P.path(Z, { stroke: paint('blue'), 'stroke-width': 2 }); H.slice(1).forEach((s) => P.dot([s, 0], 5, paint('pink')));
        P.drag('r', 'the start on the half-line', [r, 0], { flat: true, step: 0.1, r: 8, ok: (/** @type {Pt} */ z) => z[0] > 0.15 && z[0] < 1.65, say: () => `r = ${num(r)}` }, (/** @type {Pt} */ z) => { r = Math.round(10 * z[0]) / 10; change(); });
        const l = lines(fig, 312), m = Math.exp(-4 * PI * a()); l(48, `the start: ${num(r)}`, bold('yellow')); l(84, 'after each round:', bold('pink')); [1, 2, 3].forEach((i) => { if (i < H.length) l(84 + 24 * i, `${num(H[i], 4)}`, bold('pink')); else if (i === H.length) l(84 + 24 * i, 'outside of the picture', bold('pink')); }); l(204, 'derivative of the'); l(228, `return map at 1: ${num(m)}`, bold(m < 1 ? 'green' : 'mute'));
      }
      const setup = () => { A.v = 1; r = 0.4; }, fixed = () => near(r, 1);
      const goals = fig.goals({
        state: () => [A.v, r],
        targets: [
          { goal: 'Take $a\\ne0$. Find a start to which the orbit comes back after one round.', setup, check: () => (!a() ? 'choose $a\\ne0$.' : fixed() || `after one round it is at $${back(a(), r) > 9 ? '\\infty' : back(a(), r).toFixed(3)}$.`), hint: 'Which circle is an orbit?', why: 'For $r=1$ we have $r\'=0$. So the closed orbit is a fixed point of the return map.' },
          { goal: 'Take a start different from $1$. Make the pink points move away from $1$.', setup, check: () => (fixed() ? 'choose another start.' : a() < 0 || (a() ? 'they come closer to $1$.' : 'they stay where they are.')), hint: 'The derivative of the return map at $1$ must be larger than $1$.', why: 'The derivative is $e^{-4\\pi a}$. For $a\\lt0$ it is larger than $1$, and the closed orbit is not stable.' },
          { goal: 'Take $a\\gt0$ and a start $r\\lt1$. Make the orbit cut the half-line later at a number larger than $1$.', setup, impossible: true, check: () => (a() <= 0 ? 'choose $a\\gt0$.' : r > 0.95 ? 'choose $r\\lt1$.' : 'all numbers are smaller than $1$.'), why: 'The circle is an orbit, and an orbit that starts inside cannot cross it. So the return map is increasing in the plane, and it maps the numbers below $1$ to numbers below $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The doubling map and binary words.
  words: {
    height: 340,
    desc: 'The numbers from 0 to 1, with the orbit of x under the doubling map. The curves go from each point to the next one. Below them are the digits of the word that is repeated.',
    draw(fig) {
      const P = fig.plane(290, 145, 1, 262, 134, true), N = slider(fig, 'sy-n', 3, () => change()); let w = [0, 0, 1, 0, 0, 0]; const change = () => { goals.update(); draw(); }, W = () => w.slice(0, N.v), X = (/** @type {number} */ x) => -240 + 480 * x;
      function draw() {
        N.show(N.v); fig.clear(); const v = W(), n = v.length, o = word(v), base = 10; P.path(corners(X(0), base - 14, 240, 14), { close: 1, stroke: 'none', fill: wash('blue', 30) }); P.path(corners(X(0.5), base - 14, 240, 14), { close: 1, stroke: 'none', fill: wash('violet', 30) }); P.path([[X(0), base], [X(1), base]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.text([X(0.25), base], 'digit 0', thick('blue'), 0, 32); P.text([X(0.75), base], 'digit 1', thick('violet'), 0, 32); P.text([X(0), base], '0', mid('mute'), 0, 32); P.text([X(0.5), base], '1/2', mid('mute'), 0, 32); P.text([X(1), base], '1', mid('mute'), 0, 32);
        const x = Array.from({ length: o.period }, (_, i) => word([...v.slice(i), ...v.slice(0, i)]).top / o.bottom); x.forEach((a, i) => { const b = x[(i + 1) % x.length]; if (near(a, b)) return; const h = 22 + 100 * Math.abs(a - b); P.path(range(0, 1, 40).map((t) => [X(a + (b - a) * t), base + 4 * h * t * (1 - t)]), { stroke: paint('mute'), 'stroke-width': 1.5 }); }); x.forEach((a, i) => P.dot([X(a), base], i ? 6 : 9, paint(i ? 'pink' : 'yellow')));
        v.forEach((d, i) => { const l = 66 * (i - n / 2) + 4, box = corners(l, -128, 58, 44); P.path(box, { close: 1, stroke: paint(d ? 'violet' : 'blue'), 'stroke-width': 2.5, fill: 'var(--inset)' }); P.text([l + 29, -106], String(d), THICK, 0, 5); P.tap('d' + i, `digit ${i + 1}, now ${d}`, null, box, () => { w[i] = 1 - w[i]; change(); }); });
        fig.write(290, 300, `x = 0.${v.join('')}${v.join('')}… in base 2 = ${o.top}/${o.bottom}`, thick('yellow')); fig.write(290, 326, o.period > 1 ? `period ${o.period}` : o.top ? 'a fixed point: 1 is the same as 0' : 'a fixed point', THICK);
      }
      const setup = () => { w = [0, 0, 1, 0, 0, 0]; N.v = 3; }, p = () => word(W()).period;
      const goals = fig.goals({
        state: () => [N.v, w],
        targets: [
          { goal: 'Find a point of period $3$ that lies in the right half, while the next point lies in the left half.', setup, check: () => (p() !== 3 ? `the period is $${p()}$.` : (W()[0] === 1 && W()[1] === 0) || 'the first two points do not lie there.'), hint: 'The first digit tells in which half $x$ lies. The second one tells it for the next point.', why: 'The word must begin with $10$. So there are two such points: $100100\\dots$ and $101101\\dots$, that is, $\\frac47$ and $\\frac57$.' },
          { goal: 'Make $x=\\frac35$.', setup, check: () => { const o = word(W()); return o.top * 5 === o.bottom * 3 || `$x=\\frac{${o.top}}{${o.bottom}}$.`; }, hint: 'Double $\\frac35$ again and again: $\\frac35,\\frac15,\\frac25,\\frac45,\\frac35$. In which halves do these points lie?', why: 'The points lie right, left, left, right. So the word is $1001$, and $\\frac{9}{15}=\\frac35$.' },
          { goal: 'Take a word with $4$ digits. Find a point of period $3$.', setup, impossible: true, check: () => (N.v !== 4 ? 'choose $4$ digits.' : `the period is $${p()}$.`), why: 'After $4$ steps the word is the same again. If the point also came back after $3$ steps, it would come back after $4-3=1$ step. So it would be a fixed point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Time averages of a rotation.
  rotation: {
    height: 300, last: 216,
    desc: 'The first N points of an orbit of a rotation of the circle. The green arc is the first quarter of the circle, and the yellow point is the start.',
    draw(fig) {
      const NS = [5, 10, 20, 50, 100, 200], P = fig.plane(150, 140, 96, 1.3, 1.3, true), N = slider(fig, 'er-n', 1, () => change()), S = slider(fig, 'er-x', 0, () => change()); let k = 'third'; const change = () => { goals.update(); draw(); }, show = fig.choice('er-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = () => NS[N.v], x = () => S.v / 24, q = () => share(k, x(), n());
      function draw() {
        show(); N.show(n()); S.show(S.v ? `${S.v}/24` : '0'); fig.clear(); const e = (/** @type {number} */ s, r = 1) => /** @type {Pt} */ ([r * Math.cos(2 * PI * s), r * Math.sin(2 * PI * s)]); P.ring([0, 0], 1, { stroke: paint('line'), 'stroke-width': 2 }); P.path([[0, 0], ...range(0, 0.25, 30).map((s) => e(s, 1.12))], { close: 1, stroke: paint('green'), 'stroke-width': 2, fill: wash('green', 18) }); for (let i = n() - 1; i > 0; i--) P.dot(e(x() + i * TURNS[k]), n() > 50 ? 3 : 5, paint('blue')); P.dot(e(x()), 7, paint('yellow'));
        const l = lines(fig, 312); l(48, `turn by α = ${{ third: '1/3', fifths: '2/5', golden: '(√5 − 1)/2' }[k]}`, bold('blue')); l(72, `start x = ${S.v ? `${S.v}/24` : 0}`, bold('yellow')); l(120, `points in the green quarter:`, bold('green')); l(144, `${Math.round(q() * n())} of ${n()}`, bold('green')); l(180, `share: ${num(q(), 3)}`, BOLD); l(210, 'length of the arc: 0.25');
      }
      const setup = () => { k = 'third'; N.v = 1; S.v = 0; };
      const goals = fig.goals({
        state: () => [k, N.v, S.v],
        targets: [
          { goal: 'Make the share differ from $0.25$ by less than $0.01$, with $\\alpha=\\frac{\\sqrt5-1}2$.', setup, check: () => (k !== 'golden' ? 'choose $\\alpha=\\frac{\\sqrt5-1}2$.' : Math.abs(q() - 0.25) < 0.00999 || `the share is $${q().toFixed(3)}$.`), hint: 'Take more points.', why: 'This $\\alpha$ is irrational. Then the share of the points goes to the length of the arc, for each start.' },
          { goal: 'Find a rotation and a start for which no point ever lies in the green quarter.', setup, check: () => (k === 'golden' ? 'with more points the orbit comes into the quarter.' : q() === 0 || `the share is $${q().toFixed(3)}$.`), hint: 'Take $\\alpha=\\frac13$. The orbit has only three points.', why: 'For $\\alpha=\\frac13$ the gaps between the points have the length $\\frac13$. The quarter fits into such a gap.' },
          { goal: 'Take $\\alpha=\\frac{\\sqrt5-1}2$ and at least $50$ points. Make the share $0$.', setup, impossible: true, check: () => (k !== 'golden' ? 'choose $\\alpha=\\frac{\\sqrt5-1}2$.' : n() < 50 ? 'take at least $50$ points.' : `the share is $${q().toFixed(3)}$.`), why: 'The gaps between the points become smaller and smaller, and after $50$ points they are much shorter than a quarter. So the start does not matter.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The system of Lorenz.
  lorenz: {
    height: 300, last: 246,
    desc: 'An orbit of the system of Lorenz, seen from the side: x goes across and z goes up. It starts at the yellow point; the blue point is where it is at the time t.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = chart(P, [-112, -100, 248, 220], [-22, 22], [0, 50]), T = slider(fig, 'lo-t', 2, () => change()); let k = '28'; const change = () => { goals.update(); draw(); }, show = fig.choice('lo-r', () => k, (/** @type {string} */ v) => { k = v; change(); }), t = () => T.v, Z = () => orbit(lorenz(+k), [5, 5, 5], t(), 0.01), away = () => { const e = /** @type {number[]} */ (Z().at(-1)), c = +k > 1 ? Math.sqrt((8 / 3) * (+k - 1)) : 0; return Math.min(...[-1, 1].map((s) => Math.hypot(e[0] - s * c, e[1] - s * c, e[2] - Math.max(0, +k - 1)))); };
      function draw() {
        show(); T.show(t()); fig.clear(); C.frame([-20, 0, 20], [20, 40]); const z = Z(), e = /** @type {number[]} */ (z.at(-1)), side = z.map((q) => [q[0], q[2]]); C.trail(side.filter((_, i) => i % 2 === 0 || i === z.length - 1), { stroke: paint('blue'), 'stroke-width': 1.5 }); if (+k > 1) for (const s of [-1, 1]) P.dot(C.at(s * Math.sqrt((8 / 3) * (+k - 1)), +k - 1), 5, paint('green')); else P.dot(C.at(0, 0), 5, paint('green')); P.dot(C.at(5, 5), 6, paint('yellow')); P.dot(C.at(e[0], e[2]), 6, paint('blue'));
        const l = lines(fig, 312), v = (41 / 3) * t() * Math.LOG10E; l(48, `ρ = ${k}`, BOLD); l(84, `at the time ${t()}: x = ${num(e[0])}`, bold('blue')); l(108, `changes of side: ${sides(z)}`, bold('blue')); l(144, `distance from the nearest`, bold('green')); l(168, `green point: ${num(away())}`, bold('green')); l(204, 'the volume of a small piece'); l(228, t() ? `is multiplied by 10^{−${num(v, 1)}}` : 'at the start: 1');
      }
      const setup = () => { k = '28'; T.v = 2; };
      const goals = fig.goals({
        state: () => [k, T.v],
        targets: [
          { goal: 'Make the orbit come closer than $0.1$ to a green point that is not $(0,0,0)$.', setup, check: () => (+k < 1 ? 'here $(0,0,0)$ is the only green point.' : away() < 0.1 || `the distance is $${away().toFixed(2)}$.`), hint: 'Try $\\rho=10$ and wait.', why: 'For $\\rho=10$ the two green points are stable, and this orbit goes to one of them. For $\\rho=28$ they are not stable.' },
          { goal: 'Make the orbit change the side at least five times.', setup, check: () => sides(Z()) >= 5 || `the number of changes is $${sides(Z())}$.`, hint: 'Take $\\rho=28$ and wait.', why: 'The numbers of rounds on the two sides look irregular. A very small change of the start gives another sequence of numbers after some time.' },
          { goal: 'Make the volume of a small piece of start points larger.', setup, impossible: true, check: () => (t() ? 'the volume is smaller than at the start.' : 'at the time $0$ it is the same.'), why: 'The divergence is $-10-1-\\frac83=-\\frac{41}3$ at each point, for each $\\rho$. So the volume is multiplied by $e^{-41t/3}$, although nearby orbits separate for $\\rho=28$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
