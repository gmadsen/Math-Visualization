// ABOUTME: The figures of the page on the three-body problem: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/gravity-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.
// The constant of gravity is 1. All motions are computed step by step (Runge and Kutta).
// The steps of `fly` are shorter when two bodies are close to each other.

import { bold, curve, lines, mid, motion, near, num, pair, paint, plot, tex, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The motion of three bodies with the mass 1 in the plane: x is [x₁, y₁, x₂, y₂, x₃, y₃, and the velocities]. @param {number[]} x */
export function pull(x) {
  const a = [0, 0, 0, 0, 0, 0];
  for (const [i, j] of [[0, 2], [0, 4], [2, 4]]) { const dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], r = (dx * dx + dy * dy) ** 1.5; a[i] += dx / r; a[i + 1] += dy / r; a[j] -= dx / r; a[j + 1] -= dy / r; }
  return [...x.slice(6), ...a];
}
/** The energy of three bodies with the mass 1. @param {number[]} x */
export function energy(x) { let e = 0; for (let i = 6; i < 12; i++) e += x[i] ** 2 / 2; for (const [i, j] of [[0, 2], [0, 4], [2, 4]]) e -= 1 / Math.hypot(x[j] - x[i], x[j + 1] - x[i + 1]); return e; }
export const spin = (/** @type {number[]} */ x) => [0, 2, 4].reduce((s, i) => s + x[i] * x[i + 7] - x[i + 1] * x[i + 6], 0);

/** The motion of three bodies up to the time T, every twentieth: a step is c·r^(3/2), where r is the smallest distance. @param {number[]} x @param {number} c @param {number} [T] @returns {number[][]} */
export function fly(x, c, T = 12) {
  const out = [x], O = 0.05; let left = 200000;
  for (let i = 1; i <= T * 20 + 1e-9; i++) { for (let s = 0; s < O - 1e-12 && left-- > 0; ) { const r = Math.min(...[[0, 2], [0, 4], [2, 4]].map(([a, b]) => Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1]))), h = Math.min(O - s, c * r ** 1.5); x = /** @type {number[]} */ (motion(pull, x, h, 1).at(-1)); s += h; } out.push(x); }
  return out;
}

/** The potential in the turning frame, with the masses 1 − m at (−m, 0) and m at (1 − m, 0). @param {number} m @param {Pt} z */
export const hill = (m, [x, y]) => -(x * x + y * y) / 2 - (1 - m) / Math.hypot(x + m, y) - m / Math.hypot(x - 1 + m, y);
/** The three points of Euler on the line of the two bodies, from left to right. @param {number} m */
export function euler(m) {
  const d = (/** @type {number} */ x) => -x + (1 - m) * Math.sign(x + m) / (x + m) ** 2 + m * Math.sign(x - 1 + m) / (x - 1 + m) ** 2;
  return [[-3, -m - 1e-3], [-m + 1e-3, 1 - m - 1e-3], [1 - m + 1e-3, 3]].map(([a, b]) => { for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (d(c) > 0) a = c; else b = c; } return (a + b) / 2; });
}
/** The path of a small body in the turning frame that starts at rest at z, up to the time t or until it is very near one of the two bodies. @param {number} m @param {Pt} z @param {number} t @returns {number[][]} */
export function drop(m, z, t) {
  const f = (/** @type {number[]} */ [x, y, a, b]) => { const r = Math.hypot(x + m, y) ** 3, s = Math.hypot(x - 1 + m, y) ** 3; return [a, b, 2 * b + x - ((1 - m) * (x + m)) / r - (m * (x - 1 + m)) / s, -2 * a + y - ((1 - m) * y) / r - (m * y) / s]; };
  let x = [z[0], z[1], 0, 0], s = 0; const out = [x];
  while (s < t - 1e-9) { const r = Math.min(Math.hypot(x[0] + m, x[1]), Math.hypot(x[0] - 1 + m, x[1]) / Math.cbrt(m) / 1.5); if (Math.hypot(x[0] + m, x[1]) < 0.04 || Math.hypot(x[0] - 1 + m, x[1]) < 0.02) break; const h = Math.min(0.02, 0.02 * r ** 1.5, t - s); x = /** @type {number[]} */ (motion(f, x, h, 1).at(-1)); s += h; out.push(x); }
  return out;
}

const V8 = [0.93240737, 0.86473146], X8 = [0.97000436, -0.24308753];
export const ROUND = { eight: 6.32591398, triangle: (2 * Math.PI) / Math.sqrt(3) };
/** The start of a known solution; the first body is moved to the right by d. @param {string} k @param {number} d */
export function known(k, d) {
  if (k === 'eight') return [X8[0] + d, X8[1], -X8[0], -X8[1], 0, 0, V8[0] / 2, V8[1] / 2, V8[0] / 2, V8[1] / 2, -V8[0], -V8[1]];
  const p = [0, 1, 2].map((i) => [Math.cos((2 * Math.PI * i) / 3 + Math.PI / 2) / Math.sqrt(3), Math.sin((2 * Math.PI * i) / 3 + Math.PI / 2) / Math.sqrt(3)]), w = Math.sqrt(3);
  return [p[0][0] + d, p[0][1], ...p[1], ...p[2], ...p.flatMap(([x, y]) => [-w * y, w * x])];
}

/** Four rounds of the length W, each in twelve parts of n states. Between two states the steps are c·r^(3/2), where r is the smallest distance. @param {number[]} x @param {number} W @param {number} [n] @param {number} [c] @returns {number[][]} */
export function danceRun(x, W, n = 1, c = 0.01) {
  const out = [x], O = W / 12 / n;
  for (let i = 1; i <= 48 * n; i++) { for (let s = 0; s < O - 1e-12; ) { const r = Math.min(...[[0, 2], [0, 4], [2, 4]].map(([a, b]) => Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1]))), h = Math.min(O - s, c * r ** 1.5); x = /** @type {number[]} */ (motion(pull, x, h, 1).at(-1)); s += h; } out.push(x); }
  return out;
}

/** One step of the map that keeps areas. @param {number} k @param {Pt} z @returns {Pt} */
export const step = (k, [u, v]) => [v, 2 * v - u + k * v * (1 - v)];
/** The curve of the points that come from (0, 0): a short piece and its images after n steps, without points that are too close. @param {number} k @param {number} n @returns {Pt[]} */
export function away(k, n) {
  const l = (2 + k + Math.sqrt((2 + k) ** 2 - 4)) / 2, N = 3000; let zs = Array.from({ length: N + 1 }, (_, i) => /** @type {Pt} */ ([1e-3 * l ** (i / N - 1), 1e-3 * l ** (i / N)])); /** @type {Pt[]} */ const out = [[0, 0]];
  for (let i = 0; i <= n; i++) { for (const z of zs) { const p = out[out.length - 1]; if (Math.hypot(z[0] - p[0], z[1] - p[1]) > 0.012) out.push(z); } if (i < n) zs = zs.map((z) => step(k, z)); }
  const z = zs[N]; if (Number.isFinite(z[0])) out.push(z); return out;
}
/** The number of points in which two lines of pieces cross; with `own` neighbours are left out. @param {Pt[]} a @param {Pt[]} b @param {boolean} [own] */
export function crossings(a, b, own = false) {
  let n = 0; const side = (/** @type {Pt} */ p, /** @type {Pt} */ q, /** @type {Pt} */ r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let i = 1; i < a.length; i++) { const p = a[i - 1], q = a[i], x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]), y0 = Math.min(p[1], q[1]), y1 = Math.max(p[1], q[1]); if (x1 > 4 || y1 > 4 || x0 < -4 || y0 < -4) continue; for (let j = own ? i + 2 : 1; j < b.length; j++) { const r = b[j - 1], s = b[j]; if ((r[0] < x0 && s[0] < x0) || (r[0] > x1 && s[0] > x1) || (r[1] < y0 && s[1] < y0) || (r[1] > y1 && s[1] > y1)) continue; if (side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0) n++; } }
  return n;
}

/** The part of [0, 1] that is left if every fraction p/q with q ≤ Q loses the numbers nearer than g/q³. @param {number} g @param {number} [Q] */
export function rest(g, Q = 40) { /** @type {Pt[]} */ const z = []; for (let q = 1; q <= Q; q++) for (let p = 0; p <= q; p++) z.push([Math.max(0, p / q - g / q ** 3), Math.min(1, p / q + g / q ** 3)]); z.sort((a, b) => a[0] - b[0]); let e = 0, s = 0; for (const [a, b] of z) { if (a > e) s += a - e; e = Math.max(e, b); } return s + Math.max(0, 1 - e); }
/** The smallest q² |qx − p| for q ≤ Q: the number x stays as long as g is below it. @param {number} x @param {number} [Q] */
export const strength = (x, Q = 40) => Math.min(...Array.from({ length: Q }, (_, i) => (i + 1) ** 2 * Math.abs((i + 1) * x - Math.round((i + 1) * x))));

/** Near the earth, with the sun far away (Hill): the unit of length is 2.167 million km, the unit of time 58.13 days, and L₂ is at x = 3^(-1/3). @param {number[]} x */
export const drift = ([x, y, a, b]) => { const r = Math.hypot(x, y) ** 3; return [a, b, 2 * b + 3 * x - x / r, -2 * a - y / r]; };
export const L2 = 3 ** (-1 / 3), KM = 2167, DAY = 58.13, MS = 431.4;

// ---- figures ----

const memo = (/** @type {Map<string, any>} */ M, /** @type {string} */ k, /** @type {() => any} */ f) => { if (!M.has(k)) M.set(k, f()); return M.get(k); };
const every = (/** @type {number[][]} */ z, /** @type {number} */ i, /** @type {number} */ n) => /** @type {Pt[]} */ (z.filter((_, j) => j % n === 0 || j === z.length - 1).map((x) => [x[i], x[i + 1]]));

export const FIGURES = {
  // Three equal bodies, and a second run with a slightly different start.
  trio: {
    height: 290, last: 238,
    desc: 'The paths of three bodies that pull each other. The third one starts at a yellow point that can be moved. A dashed path belongs to a start that differs by one thousandth.',
    draw(fig) {
      const V = view(fig, 145, 140, 48, [0, 0], 2.5), q = fig.control('tr-t', 8), qo = fig.control('tr-t-v'), M = new Map(); /** @type {Pt} */ let z = [0.5, 1.5]; let h = '0.01'; const change = () => { goals.update(); draw(); }, show = fig.choice('tr-h', () => h, (/** @type {string} */ v) => { h = v; change(); }), t = () => +q.value / 2; q.addEventListener('input', change);
      const run = (/** @type {number} */ d) => /** @type {number[][]} */ (memo(M, `${z} ${h} ${d}`, () => fly([-1, 0, 1, 0, z[0] + d, z[1], 0, -0.5, 0, 0.5, 0, 0], +h))), at = (d = 0) => { const r = run(d); return r.slice(0, Math.round(((r.length - 1) * t()) / 12) + 1); };
      const gap = () => { const a = /** @type {number[]} */ (at().at(-1)), b = /** @type {number[]} */ (at(0.001).at(-1)); return Math.max(...[0, 2, 4].map((i) => Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1]))); }, now = () => /** @type {number[]} */ (at().at(-1)), off = () => Math.abs(energy(now()) - energy(at()[0])), centre = (/** @type {number[]} */ x) => /** @type {Pt} */ ([(x[0] + x[2] + x[4]) / 3, (x[1] + x[3] + x[5]) / 3]);
      function draw() {
        fig.clear(); show(); qo.textContent = num(t()); V.frame(); const a = at(), b = at(0.001), n = 1, e = now(), hue = ['blue', 'green', 'yellow'];
        for (let i = 0; i < 3; i++) { V.path(every(b, 2 * i, n), { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }); V.path(every(a, 2 * i, n), { stroke: paint(hue[i]), 'stroke-width': 2 }); const p = /** @type {Pt} */ ([e[2 * i], e[2 * i + 1]]); if (V.inside(p)) V.dot(p, 6, hue[i]); }
        const c = centre(e); if (V.inside(c)) V.dot(c, 4, 'pink');
        V.drag('C', 'the start of the third body', z, { step: 0.25, ok: (/** @type {Pt} */ w) => Math.max(Math.abs(w[0]), Math.abs(w[1])) <= 2.25 && Math.hypot(w[0] - 1, w[1]) >= 0.45 && Math.hypot(w[0] + 1, w[1]) >= 0.45 }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312), g = gap(); l(46, `start of the third: ${pair(z)}`, bold('yellow')); l(94, `energy at the start: ${num(energy(a[0]), 4)}`); l(118, `energy now: ${Math.abs(energy(e)) < 1e4 ? num(energy(e), 4) : 'very large'}`); l(142, `centre: ${pair(centre(e).map((x) => (Math.abs(x) < 5e-7 ? 0 : x)), 3)}`, bold('pink')); l(190, 'the start moved by 0.001:'); l(214, `now up to ${g < 100 ? num(g, 3) : 'more than 100'} apart`, bold(g > 0.3 ? 'pink' : 'ink')); l(238, `all paths up to the time ${num(t())}`);
      }
      const start = (/** @type {Pt} */ a, /** @type {string} */ b, /** @type {number} */ c) => () => { z = a; h = b; q.value = c; };
      const goals = fig.goals({
        state: () => [z, h, t()],
        targets: [
          { goal: 'Let the third body start at $(0.5,1.5)$ and run to the time $8$. Choose $c$ so that the energy changes by less than $0.001$.', setup: start([0.5, 1.5], '0.3', 16), check: () => (!near(z[0], 0.5) || !near(z[1], 1.5) ? 'this is another start.' : t() !== 8 ? 'this is another time.' : off() < 1e-3 || `the energy changed by $${tex(off(), 4)}$.`), hint: 'Shorter steps cost more work, but they follow the motion better.', why: 'In the real motion the energy does not change at all. So the change shows the error of the computation. It is only a warning: a constant energy does not prove that the path is right.' },
          { goal: 'With $c=0.01$, find a start and a time for which the two runs are more than $1$ apart, although they started only $0.001$ apart.', setup: start([1.5, 1.5], '0.01', 16), check: () => (h !== '0.01' ? 'this is another $c$.' : gap() > 1 || `they are $${tex(gap(), 3)}$ apart.`), hint: 'Let two of the bodies come close to each other, and wait.', why: 'When two bodies pass close to each other, a small change of the distance turns the paths a lot. After some of these meetings the future can no longer be computed from a start that is known to three digits.' },
          { goal: 'Find a start and a time for which the centre of the three bodies has moved by more than $0.01$.', setup: start([1.5, 1.5], '0.01', 8), impossible: true, check: () => { const a = centre(at()[0]), b = centre(now()), d = Math.hypot(a[0] - b[0], a[1] - b[1]); return d > 0.01 || `it has moved by $${tex(d, 4)}$.`; }, why: 'The forces between two bodies are opposite, so the sum of the three momenta is constant. Here it is $0$ at the start. So the centre stays where it is.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The turning frame: a small body starts at rest.
  frame: {
    height: 290, last: 238,
    desc: 'The turning frame, in which two bodies rest. A small body starts at rest at the yellow point, and its path is drawn. The shaded region is the part that it can never enter. Five crosses mark the points of Lagrange.',
    draw(fig) {
      const V = view(fig, 145, 140, 80, [0, 0], 1.5), M = new Map(), T = 25; let m = 0.012; /** @type {Pt} */ let z = [0.5, 0.5]; const change = () => { goals.update(); draw(); }, show = fig.choice('fr-m', () => String(m), (/** @type {string} */ v) => { m = +v; fix(); change(); }), free = (/** @type {Pt} */ w) => Math.max(Math.abs(w[0]), Math.abs(w[1])) <= 1.3 && Math.hypot(w[0] + m, w[1]) > 0.14 && Math.hypot(w[0] - 1 + m, w[1]) > 0.09, fix = () => { if (!free(z)) z = [0.5, 0.5]; };
      const run = () => /** @type {number[][]} */ (memo(M, `${m} ${z}`, () => drop(m, z, T))), far = () => Math.max(...run().map((x) => Math.hypot(x[0] - z[0], x[1] - z[1]))), U = () => hill(m, z), one = () => euler(m)[1], hit = () => { const x = /** @type {number[]} */ (run().at(-1)); return Math.hypot(x[0] + m, x[1]) < 0.041 ? 'large' : Math.hypot(x[0] - 1 + m, x[1]) < 0.021 ? 'small' : ''; };
      function draw() {
        fig.clear(); show(); V.frame(9); const u = U(), H = 0.0125; /** @type {Pt[]} */ const zs = [];
        // The region where the potential is above its value at the start, row by row with exact ends.
        const area = memo(M, `u${m} ${z}`, () => { for (let y = -1.5 + H / 2; y < 1.5; y += H) { const g = (/** @type {number} */ x) => hill(m, [x, y]) - u; let a = NaN; for (let i = 0; i <= 120; i++) { const x = -1.5 + i * 0.025, on = i < 120 && g(x + 0.0125) > 0, open = !Number.isNaN(a); if (on === open) continue; let p = Math.max(-1.5, x - 0.0125), r = Math.min(1.5, x + 0.0125); if (i > 0 && i < 120) for (let j = 0; j < 12; j++) { const c = (p + r) / 2; if (g(c) > 0 === on) r = c; else p = c; } else p = r = x; if (on) a = r; else { const y0 = y - H / 2, y1 = y + H / 2; zs.push([-1.5, y0], [a, y0], [p, y0], [p, y1], [a, y1], [a, y0], [-1.5, y0]); a = NaN; } } } return zs; });
        if (area.length) V.region(area, { fill: wash('pink', 22), stroke: 'none' }); V.path(run().map((x) => [x[0], x[1]]), { stroke: paint('blue'), 'stroke-width': 1.8 });
        const [l3, l1, l2] = euler(m), h = Math.sqrt(3) / 2; for (const [x, y] of [[l1, 0], [l2, 0], [l3, 0], [0.5 - m, h], [0.5 - m, -h]]) for (const s of [1, -1]) V.path([[x - 0.035, y - 0.035 * s], [x + 0.035, y + 0.035 * s]], { stroke: paint('ink'), 'stroke-width': 1.8 });
        V.dot([-m, 0], 8, 'orange'); V.dot([1 - m, 0], 5, 'green'); V.name([0.5 - m, h], 'L₄', 'ink', 0, -12); V.name([0.5 - m, -h], 'L₅', 'ink', 0, 20); V.name([l3, 0], 'L₃', 'ink', 0, 20); V.name([l1, 0], 'L₁', 'ink', -9, 20); V.name([l2, 0], 'L₂', 'ink', 9, 20);
        V.drag('P', 'the start of the small body', z, { step: 0.05, ok: free }, (/** @type {Pt} */ w) => { z = /** @type {Pt} */ (w.map((x) => Math.round(x * 20) / 20)); change(); });
        const l = lines(fig, 312), e = /** @type {number[]} */ (run().at(-1)), k = hit(); l(46, `start: ${pair(z)}, at rest`, bold('yellow')); l(94, `potential there: ${num(u, 4)}`); l(118, `at L₁: ${num(hill(m, [one(), 0]), 4)}`); l(142, u < hill(m, [one(), 0]) ? 'the gate at L₁ is closed' : 'the gate at L₁ is open', bold(u < hill(m, [one(), 0]) ? 'pink' : 'green')); l(190, k ? `it hits the ${k} body` : `after ${num(T / 2 / Math.PI, 0)} turns it is`, bold('blue')); if (!k) l(214, `at ${pair(/** @type {Pt} */ ([e[0], e[1]]))}`, bold('blue')); l(238, `at most ${num(far())} from the start`);
      }
      const start = (/** @type {number} */ a, /** @type {Pt} */ b) => () => { m = a; z = b; };
      const goals = fig.goals({
        state: () => [m, z],
        targets: [
          { goal: 'Take the masses of the earth and the moon, $0.988$ and $0.012$. Find a start in the upper half from which the small body stays within $0.3$ of its start, without hitting one of the two bodies.', setup: start(0.012, [0.5, 0.5]), check: () => (m !== 0.012 ? 'these are other masses.' : z[1] <= 0 ? 'this is not in the upper half.' : hit() ? `it hits the ${hit()} body.` : far() < 0.3 || `it goes as far as $${tex(far())}$ away.`), hint: 'Try the points near one of the crosses.', why: 'The point $L_4$ forms a triangle with equal sides with the two bodies. It is a top of the potential! A body starts to slide down, but then the turning of the frame bends its path, and it comes back.' },
          { goal: 'Take the masses $0.9$ and $0.1$. Find a start from which the small body can never get away from the smaller one of the two bodies.', setup: start(0.1, [0.5, 0.4]), check: () => (m !== 0.1 ? 'these are other masses.' : Math.hypot(z[0] - 1 + m, z[1]) > 1 - m - one() ? 'the start is too far from the smaller body.' : U() < hill(m, [one(), 0]) || 'the potential at the start is above that at $L_1$, so the gate is open.'), hint: 'Start near the green body. The potential must be below its value at $L_1$.', why: 'The number $\\frac12v^2+U$ is constant. So a body that starts at rest never comes to places with a higher potential. Here the shaded region goes all the way round the smaller body.' },
          { goal: 'Find a start from which the path enters the shaded region.', setup: start(0.1, [0.4, 0.5]), impossible: true, check: () => { const w = Math.max(...run().map((x) => hill(m, [x[0], x[1]]))) - U(); return w > 1e-3 || 'the path stays outside.'; }, why: 'There $U$ is greater than at the start, so $\\frac12v^2$ would have to be negative. At the edge of the region the body stops for a moment and turns round.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two exact solutions, and what a small change does.
  dance: {
    height: 290, last: 238,
    desc: 'Three equal bodies that run after each other on a curve like an eight, or a triangle that turns. The position of one body can be changed a little at the start.',
    draw(fig) {
      const V = view(fig, 145, 140, 92, [0, 0], 1.3), M = new Map(), q = fig.control('da-t', 2), s = fig.control('da-d', 0), qo = fig.control('da-t-v'), so = fig.control('da-d-v'); let k = 'eight'; const n = () => +q.value, d = () => +s.value / 100, change = () => { goals.update(); draw(); }, show = fig.choice('da-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); for (const i of [q, s]) i.addEventListener('input', change);
      const N = 100, W = () => ROUND[/** @type {'eight'} */ (k)], run = () => /** @type {number[][]} */ (memo(M, `${k} ${d()}`, () => danceRun(known(k, d()), W(), N))), at = () => run().slice(0, n() * N + 1), now = () => run()[n() * N];
      const sides = () => { const x = now(); return [[0, 2], [2, 4], [4, 0]].map(([i, j]) => Math.hypot(x[i] - x[j], x[i + 1] - x[j + 1])); }, back = () => { const a = run()[0], x = now(), f = (/** @type {number} */ i) => [0, 2, 4].map((j) => Math.hypot(x[i] - a[j], x[i + 1] - a[j + 1])), w = [0, 2, 4].map((i) => { const c = f(i), b = Math.min(...c); return b < 0.01 ? c.indexOf(b) : -1; }); return w.every((x) => x >= 0) && new Set(w).size === 3 ? w.join('') : ''; };
      function draw() {
        fig.clear(); show(); qo.textContent = `${num(n() / 12)} rounds`; so.textContent = num(d()); V.frame(9); const a = at(), x = now(), hue = ['blue', 'green', 'yellow'];
        if (k === 'triangle') V.region([0, 2, 4].map((i) => /** @type {Pt} */ ([Math.max(-1.3, Math.min(1.3, x[i])), Math.max(-1.3, Math.min(1.3, x[i + 1]))])), { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.5 });
        for (let i = 0; i < 3; i++) V.path(every(a, 2 * i, 5), { stroke: paint(hue[i]), 'stroke-width': 2 }); for (let i = 0; i < 3; i++) { const p = /** @type {Pt} */ ([x[2 * i], x[2 * i + 1]]); if (V.inside(p)) V.dot(p, 7, hue[i], { stroke: paint('ink'), 'stroke-width': 1 }); }
        const l = lines(fig, 312), g = sides(), left = [0, 2, 4].filter((i) => x[i] < (x[0] + x[2] + x[4]) / 3 - 1e-9).length, out = [0, 2, 4].filter((i) => Math.max(Math.abs(x[i]), Math.abs(x[i + 1])) > 1.3).length; l(46, k === 'eight' ? 'the figure-eight' : 'the triangle of Lagrange', bold('ink')); l(70, `after ${num(n() / 12)} rounds`); l(118, 'distances between the bodies:'); l(142, g.map((y) => num(y)).join(',  '), bold('green')); l(166, out ? `outside of the picture: ${out}` : ''); l(190, `energy: ${num(energy(x), 4)}`); l(214, `angular momentum: ${num(Math.abs(spin(x)) < 5e-7 ? 0 : spin(x), 3)}`); l(238, `left of the centre: ${left} of 3`);
      }
      const start = (/** @type {string} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => { k = a; q.value = b; s.value = c; };
      const goals = fig.goals({
        state: () => [k, n(), d()],
        targets: [
          { goal: 'Take the figure-eight without a change. Find the first time after the start at which the three starting places are all taken again, but by other bodies.', setup: start('eight', 2, 0), check: () => (k !== 'eight' || d() !== 0 ? 'this is not the unchanged figure-eight.' : n() === 4 || (n() > 4 && ['120', '201'].includes(back()) ? 'this has happened before.' : 'not all three places are taken by other bodies.')), hint: 'All three run on the same curve, with the same distance in time.', why: 'After a third of a round each body is where the one before it was. So the whole motion is known from one curve. Such solutions are called <em>choreographies</em>.' },
          { goal: 'Take the triangle. Move one body by only $0.01$ at the start, and wait until one side is more than twice as long as another one.', setup: start('triangle', 6, 0), check: () => (k !== 'triangle' ? 'this is the figure-eight.' : d() !== 0.01 ? 'the change is not $0.01$.' : Math.max(...sides()) > 2 * Math.min(...sides()) || `the sides are $${sides().map((x) => tex(x)).join('$, $')}$.`), hint: 'It takes more than one round.', why: 'For three equal masses the triangle is not stable. A small error grows about by the factor $85$ in each round. The figure-eight stands such a change much better: try it.' },
          { goal: 'Find a time at which all three bodies are on the left of their centre.', setup: start('eight', 3, 0), impossible: true, check: () => { const x = now(), c = (x[0] + x[2] + x[4]) / 3; return [0, 2, 4].every((i) => x[i] < c - 1e-9) || 'at least one body is not on the left of it.'; }, why: 'The centre is the mean of the three places. The mean of three numbers is never larger than all of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The two curves of a fixed point.
  tangle: {
    height: 290, last: 214,
    desc: 'Two curves that start at a corner point. The yellow one is the set of points that come from it, and the blue one is the set of points that go to it. After some steps they cross more and more often.',
    draw(fig) {
      const V = view(fig, 145, 140, 104, [0.85, 0.85], 1.15), M = new Map(), q = fig.control('ta-n', 5), qo = fig.control('ta-n-v'); let k = '1.5'; const n = () => +q.value, change = () => { goals.update(); draw(); }, show = fig.choice('ta-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); q.addEventListener('input', change);
      const go = () => /** @type {Pt[]} */ (memo(M, `${k} ${n()}`, () => away(+k, n()))), swap = (/** @type {Pt[]} */ z) => z.map(([x, y]) => /** @type {Pt} */ ([y, x])), cross = () => /** @type {number} */ (memo(M, `c${k} ${n()}`, () => crossings(go(), swap(go())))), own = () => /** @type {number} */ (memo(M, `o${k} ${n()}`, () => crossings(go(), go(), true)));
      function draw() {
        fig.clear(); show(); qo.textContent = num(n()); V.frame(9); const a = go(); V.path(swap(a), { stroke: paint('blue'), 'stroke-width': 2 }); V.path(a, { stroke: paint('yellow'), 'stroke-width': 2 }); V.dot([0, 0], 6, 'ink'); V.dot([1, 1], 5, 'green'); V.name([0, 0], '0', 'ink', -13, 5);
        const l = lines(fig, 312), c = cross(); l(46, `after ${n()} steps`); l(94, 'yellow: comes from 0', bold('yellow')); l(118, 'blue: goes to 0', bold('blue')); l(166, `they cross ${c} ${c === 1 ? 'time' : 'times'}`, bold(c ? 'green' : 'ink')); l(190, `yellow crosses itself ${own()} times`); l(214, 'green: the other fixed point', bold('green'));
      }
      const start = (/** @type {string} */ a, /** @type {number} */ b) => () => { k = a; q.value = b; };
      const goals = fig.goals({
        state: () => [k, n()],
        targets: [
          { goal: 'Take $k=1.5$. Find the smallest number of steps after which the two curves cross.', setup: start('1.5', 5), check: () => (k !== '1.5' ? 'this is another $k$.' : cross() === 0 ? 'they do not cross yet.' : memo(M, `c1.5 ${n() - 1}b`, () => { const z = away(1.5, n() - 1); return crossings(z, swap(z)); }) === 0 || 'they crossed before.'), hint: 'Follow the yellow curve round the green point.', why: 'If the map were as simple as the motion of one planet, the two curves would lie on top of each other and close a loop. Here they cross at an angle.' },
          { goal: 'Make the two curves cross at least $15$ times.', setup: start('1.5', 6), check: () => cross() >= 15 || `they cross $${cross()}$ times.`, hint: 'Once they have crossed, each step brings new crossings.', why: 'The image of a crossing lies on both curves again, so it is another crossing. Near $0$ there is less and less room between them. So the curves must make longer and thinner folds.' },
          { goal: 'Find a case in which the yellow curve crosses itself.', setup: start('2', 5), impossible: true, check: () => own() > 0 || 'it does not cross itself.', why: 'Different points have different images, and different points before the step too. If we go back many steps, a crossing of the curve with itself would lie on the short straight piece at $0$. But this piece does not cross itself.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Numbers that are far from all simple fractions.
  gaps: {
    height: 324,
    desc: 'The numbers from 0 to 1. Around each fraction a pink piece is taken away, and it is shorter if the denominator is larger. The lowest band shows in green what is left.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-0.16, 1.03], [-3.6, 10.4]), q = fig.control('ga-g', 4), qo = fig.control('ga-g-v'); let k = 'gold'; const X = /** @type {Record<string, number>} */ ({ frac: 0.4, gold: (Math.sqrt(5) - 1) / 2, pi: Math.PI - 3 }), g = () => +q.value / 40, change = () => { goals.update(); draw(); }, show = fig.choice('ga-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); q.addEventListener('input', change); const stays = () => g() < strength(X[k]) - 1e-9 || (g() === 0 && k !== 'frac');
      function draw() {
        fig.clear(); show(); qo.textContent = num(g(), 3); C.frame([0, 0.5, 1], []); const bar = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ y, /** @type {number} */ h, /** @type {string} */ c) => C.line([[a, y - h], [b, y - h], [b, y + h], [a, y + h]], { close: 1, fill: paint(c), stroke: 'none' });
        /** @type {Pt[]} */ const z = []; for (let r = 1; r <= 40; r++) for (let p = 0; p <= r; p++) { const w = Math.max(g() / r ** 3, 0), a = Math.max(0, p / r - w), b = Math.min(1, p / r + w); if (w) z.push([a, b]); if (r <= 8) { C.line([[0, 9 - r], [1, 9 - r]], { stroke: paint('line'), 'stroke-width': 1 }); } }
        for (let r = 1; r <= 8; r++) for (let p = 0; p <= r; p++) { const w = Math.max(g() / r ** 3, 0.0015); bar(Math.max(0, p / r - w), Math.min(1, p / r + w), 9 - r, 0.32, 'pink'); } z.sort((a, b) => a[0] - b[0]); let e = 0; for (const [a, b] of [...z, /** @type {Pt} */ ([1, 1])]) { if (a > e) bar(e, a, -1.2, 0.6, 'green'); e = Math.max(e, b); }
        C.line([[X[k], -2.1], [X[k], 9.2]], { stroke: paint('yellow'), 'stroke-width': 2.5 }); C.small([0, 8], 'q = 1', -37, 5); C.small([0, 1], 'q = 8', -37, 5); C.small([0, -1.2], 'left', -37, 5);
        fig.write(290, 258, `left for all q up to 40: ${num(rest(g()), 3)} of the length`, mid('green')); fig.write(290, 282, `the yellow number ${num(X[k], 4)} ${stays() ? 'is left' : 'is taken away'}`, mid(stays() ? 'green' : 'pink')); fig.write(290, 306, `a piece for p/q has the half length ${num(g(), 3)}/q³`, mid('pink'));
      }
      const start = (/** @type {string} */ a, /** @type {number} */ b) => () => { k = a; q.value = b; };
      const goals = fig.goals({
        state: () => [k, g()],
        targets: [
          { goal: 'Take the golden number $0.618$. Make the pieces as large as possible, so that it is still left.', setup: start('gold', 4), check: () => (k !== 'gold' ? 'this is another number.' : !stays() ? 'it is taken away.' : near(g(), 0.375) || 'the pieces can be larger.'), hint: 'Which piece reaches it first?', why: 'The piece around $1$ reaches it for $\\gamma=0.382$. All other fractions are too far away, for their size. The golden number is the one that is hardest to approach by fractions.' },
          { goal: 'Take $\\gamma\\gt0$ such that more than $90$ percent of the length is left.', setup: start('pi', 8), check: () => (g() === 0 ? '$\\gamma$ is $0$.' : rest(g()) > 0.9 || `the part $${tex(rest(g()), 3)}$ is left.`), hint: 'Small pieces, but not $0$.', why: 'There are infinitely many fractions, and they are everywhere. Still their pieces together have at most the length $2.74\\gamma$. For a small $\\gamma$ almost everything is left.' },
          { goal: 'Take $\\frac25$, and some $\\gamma\\gt0$ for which it is left.', setup: start('frac', 3), impossible: true, check: () => (k !== 'frac' ? 'this is another number.' : g() === 0 ? '$\\gamma$ is $0$.' : stays() || 'it is taken away.'), why: 'It is itself a fraction, so it lies in the middle of its own piece. Every fraction is lost, for every $\\gamma\\gt0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A spacecraft near the second point of Lagrange.
  craft: {
    height: 290, last: 238,
    desc: 'The path of a spacecraft near the point L2 behind the earth. It starts at a fixed place with a chosen speed upwards. For most speeds it leaves soon, to the left or to the right.',
    draw(fig) {
      const V = view(fig, 145, 140, 800, [L2, 0], 0.15), M = new Map(), s = fig.control('cr-v', 40), q = fig.control('cr-t', 12), so = fig.control('cr-v-v'), qo = fig.control('cr-t-v'), v = () => +s.value, days = () => 10 * +q.value, change = () => { goals.update(); draw(); }; for (const i of [s, q]) i.addEventListener('input', change);
      const run = () => /** @type {number[][]} */ (memo(M, `${v()}`, () => motion(drift, [L2 - 0.02, 0, 0, v() / MS], 300 / DAY, 0.5 / DAY))), at = () => run().slice(0, Math.round(((run().length - 1) * days()) / 300) + 1), gone = () => { const i = run().findIndex((x) => Math.hypot(x[0] - L2, x[1]) > 300 / KM); return i < 0 ? Infinity : (i * 300) / (run().length - 1); };
      function draw() {
        fig.clear(); so.textContent = `${v()} m/s`; qo.textContent = `${days()} days`; V.frame(9); V.path([[L2 - 0.15, 0], [L2 + 0.15, 0]], { stroke: paint('line'), 'stroke-width': 1 }); V.path(curve(0, 2 * Math.PI, (a) => [L2 + (300 / KM) * Math.cos(a), (300 / KM) * Math.sin(a)], 90), { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 5' });
        V.path(at().map((x) => [x[0], x[1]]), { stroke: paint('blue'), 'stroke-width': 2.2 }); for (const w of [0.05]) for (const e of [1, -1]) V.path([[L2 - w / 7, (-e * w) / 7], [L2 + w / 7, (e * w) / 7]], { stroke: paint('ink'), 'stroke-width': 2 }); V.dot([L2 - 0.02, 0], 5, 'yellow'); const e = /** @type {Pt} */ (/** @type {number[]} */ (at().at(-1)).slice(0, 2)); if (V.inside(e)) V.dot(e, 6, 'green'); V.name([L2, 0], 'L₂', 'ink', 0, 200); V.small([L2 - 0.15, 0], '← earth', 30, -8);
        const l = lines(fig, 312), g = gone(), out = g <= days(); l(46, 'start: 43 000 km before L₂', bold('yellow')); l(70, `speed ${v()} m/s upwards`, bold('yellow')); l(118, `after ${days()} days`); l(142, out ? `it left the circle on day ${num(Math.ceil(g))}` : 'it is still in the circle', bold(out ? 'pink' : 'green')); l(190, 'radius of the circle:'); l(214, '300 000 km'); l(238, 'L₂ to earth: 1.5 million km');
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { s.value = a; q.value = b; };
      const goals = fig.goals({
        state: () => [v(), days()],
        targets: [
          { goal: 'Find a speed for which the craft is still in the circle after $200$ days.', setup: start(40, 20), check: () => (days() < 200 ? 'this is less than $200$ days.' : gone() > 200 || `it left the circle on day $${Math.ceil(gone())}$.`), hint: 'Too slow, and it falls back to the earth. Too fast, and it goes away from the earth. Look between them.', why: 'Near this speed there is a closed path. But an error of $1$ metre per second is enough to lose the craft after some months. So real craft correct their speed every few weeks, by a very small amount.' },
          { goal: 'Let the craft leave the circle before day $60$.', setup: start(56, 6), check: () => gone() < 60 || `it is in the circle for $${gone() === Infinity ? 300 : Math.floor(gone())}$ days.`, hint: 'Take a speed that is much too small.', why: 'If the craft is too slow, it leaves towards the earth, almost along the same curve for all these speeds. If it is too fast, it leaves on the other side. This curve costs no fuel. A mission can use it to travel to another place.' },
          { goal: 'Let the craft start at rest, with the speed $0$, and stay in the circle for $100$ days.', setup: start(8, 10), impossible: true, check: () => (v() !== 0 ? 'the speed is not $0$.' : gone() > 100 || `it left the circle on day $${Math.ceil(gone())}$.`), why: 'Before $L_2$ the pull of the earth wins. A craft at rest falls towards it, and the distance from $L_2$ grows by the factor $e$ about every $23$ days. It would stay only exactly at $L_2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};

