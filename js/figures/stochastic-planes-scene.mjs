// ABOUTME: The figures of the stochastic calculus page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/stochastic-planes.mjs for the live figures.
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

/** The normal density and its distribution function. @param {number} x */
export const bell = (x) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
/** @param {number} x */
export function below(x) { if (Math.abs(x) > 7) return x > 0 ? 1 : 0; let s = 0, t = x; for (let k = 1; Math.abs(t) > 1e-17 && k < 200; k++) { s += t; t *= (x * x) / (2 * k + 1); } return 0.5 + bell(x) * s; }
const plus = (/** @type {number} */ m, /** @type {number} */ s) => (s ? m * below(m / s) + s * bell(m / s) : Math.max(0, m));

/** A Brownian path at the times k / n for k = 0, …, n on [0, T], always the same for one seed. @param {number} seed @param {number} n @param {number} [T] */
export function brownian(seed, n, T = 1) {
  let a = seed; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const B = [0]; for (let k = 0; k < n; k++) B.push(B[k] + Math.sqrt(T / n) * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()));
  return B;
}
/** The path at n + 1 equally spaced times. @param {number[]} B @param {number} n */
export const thin = (B, n) => Array.from({ length: n + 1 }, (_, k) => B[(k * (B.length - 1)) / n]);
/** The sums of the absolute steps and of their squares. @param {number[]} f */
export const steps = (f) => f.slice(1).reduce((s, y, k) => [s[0] + Math.abs(y - f[k]), s[1] + (y - f[k]) ** 2], [0, 0]);
/** The running sums for the integral of B against B, with B read at the left end (0), the right end (1) or as the mean of both (½). @param {number[]} B @param {number} w */
export const running = (B, w) => { const s = [0]; for (let k = 0; k + 1 < B.length; k++) s.push(s[k] + ((1 - w) * B[k] + w * B[k + 1]) * (B[k + 1] - B[k])); return s; };
/** The gains on the eight paths of three steps; the stakes are for the start, up, down, up-up, up-down, down-up, down-down. @param {number[]} h */
export const gains = (h) => Array.from({ length: 8 }, (_, i) => { const d = [i & 4, i & 2, i & 1].map((b) => (b ? -1 : 1)); return h[0] * d[0] + h[1 + (i >> 2)] * d[1] + h[3 + (i >> 1)] * d[2]; });
/** The mean of f after a step of d up or down, minus f, and half the second derivative times d squared. */
export const BENT = {
  sq: { name: 'x^{2}/2', f: (/** @type {number} */ x) => (x * x) / 2, slope: (/** @type {number} */ x) => x, bend: () => 1 },
  cube: { name: 'x^{3}/6', f: (/** @type {number} */ x) => x ** 3 / 6, slope: (/** @type {number} */ x) => (x * x) / 2, bend: (/** @type {number} */ x) => x },
  cos: { name: 'cos x', f: Math.cos, slope: (/** @type {number} */ x) => -Math.sin(x), bend: (/** @type {number} */ x) => -Math.cos(x) },
};
/** @param {(x: number) => number} f @param {number} x @param {number} d */
export const lift = (f, x, d) => (f(x + d) + f(x - d)) / 2 - f(x);
/** The standard deviation at time t for dX = −aX dt + s dB. @param {number} a @param {number} s @param {number} t */
export const spread = (a, s, t) => s * Math.sqrt(a ? (1 - Math.exp(-2 * a * t)) / (2 * a) : t);
/** The mean reward g(x + √s Z). */
export const REWARDS = {
  step: { g: (/** @type {number} */ x) => (x > 0 ? 1 : 0), u: (/** @type {number} */ x, /** @type {number} */ s) => (s ? below(x / Math.sqrt(s)) : x > 0 ? 1 : 0) },
  tent: { g: (/** @type {number} */ x) => Math.max(0, 1 - Math.abs(x)), u: (/** @type {number} */ x, /** @type {number} */ s) => { const r = Math.sqrt(s); return plus(x + 1, r) - 2 * plus(x, r) + plus(x - 1, r); } },
  wave: { g: (/** @type {number} */ x) => (1 + Math.cos(Math.PI * x)) / 2, u: (/** @type {number} */ x, /** @type {number} */ s) => (1 + Math.cos(Math.PI * x) * Math.exp((-Math.PI * Math.PI * s) / 2)) / 2 },
};
/** The price of a call with strike 100 without interest, and the number of shares that copy it; v is σ√T. @param {number} S @param {number} v */
export function call(S, v) { if (!v) return { price: Math.max(0, S - 100), shares: S > 100 ? 1 : 0 }; const d = Math.log(S / 100) / v + v / 2; return { price: S * below(d) - 100 * below(d - v), shares: below(d) }; }

const FINE = 1024;
export const SEEDS = [17, 41, 44], WALKS = [2, 7, 8, 13, 16, 20, 26, 46], PULLED = [28, 19];
const PATH = SEEDS.map((s) => brownian(s, FINE)), LONG = WALKS.map((s) => brownian(s, 200, 4)), NOISE = PULLED.map((s) => brownian(s, 200, 4));
/** The solution of dX = −aX dt + s dB on [0, 4] from the Brownian path B, step by step. @param {number[]} B @param {number} x @param {number} a @param {number} s */
export const pulled = (B, x, a, s) => { const X = [x], h = 4 / (B.length - 1); for (let k = 0; k + 1 < B.length; k++) X.push(X[k] - a * X[k] * h + s * (B[k + 1] - B[k])); return X; };
export const wavy = (/** @type {number} */ n) => span(0, 1, n).map((t) => Math.sin(2 * Math.PI * t));
const timed = (/** @type {number[]} */ f, T = 1) => f.map((y, k) => /** @type {Pt} */ ([(T * k) / (f.length - 1), y]));

const STAKES = [0, 1, 2, 4, -2, -1];

export const FIGURES = {
  // A fair game of three steps with a stake for each situation.
  stakes: {
    height: 340,
    desc: 'A tree of a fair game with three steps. At each step the position goes up or down by 1. In each of the seven situations before a step there is a cell with the stake. On the right stand the total gains on the eight paths. Their average is 0 for all stakes.',
    draw(fig) {
      const P = fig.plane(290, 142, 1, 282, 134, true), X = [-226, -92, 42, 150], ys = [[0], [64, -64], [96, 32, -32, -96], [112, 80, 48, 16, -16, -48, -80, -112]];
      let h = Array(7).fill(1); const change = () => { goals.update(); draw(); }, G = () => gains(h), names = ['at the start', 'after up', 'after down', 'after up, up', 'after up, down', 'after down, up', 'after down, down'];
      function draw() {
        fig.clear(); for (let c = 0; c < 3; c++) ys[c].forEach((y, i) => [0, 1].forEach((j) => P.path([[X[c], y], [X[c + 1] - (c === 2 ? 4 : 0), ys[c + 1][2 * i + j]]], pen(j ? 'pink' : 'green', 2))));
        let k = 0; for (let c = 0; c < 3; c++) for (const y of ys[c]) { const i = k++, box = corners(X[c] - 25, y - 17, 50, 34); P.path(box, { close: 1, stroke: paint('yellow'), 'stroke-width': 2, fill: 'var(--panel2)' }); P.text([X[c], y], num(h[i]), THICK, 0, 5); P.tap(`h${i}`, `stake ${names[i]}, now ${h[i]}`, null, box, () => { h = h.map((v, j) => (j === i ? STAKES[(STAKES.indexOf(v) + 1) % STAKES.length] : v)); change(); }); }
        const g = G(); ys[3].forEach((y, i) => P.text([176, y], num(g[i]), { ...THICK, ...mid(g[i] > 0 ? 'green' : g[i] < 0 ? 'pink' : 'mute') }, 0, 5)); P.text([238, 0], 'gain', mid('mute'), 0, 5);
        fig.write(290, 306, `average gain over the 8 paths: ${num(g.reduce((s, x) => s + x, 0) / 8, 3)}`, { ...THICK, ...mid('yellow') }); fig.write(290, 330, `${g.filter((x) => x > 0).length} paths win, ${g.filter((x) => x < 0).length} paths lose`, {});
      }
      const ones = () => { h = Array(7).fill(1); }, wins = () => G().filter((x) => x >= 1).length;
      const goals = fig.goals({
        state: () => h,
        targets: [
          { goal: 'Win at least $1$ on seven of the eight paths.', setup: ones, check: () => wins() >= 7 || `you win at least $1$ on ${wins()} ${wins() === 1 ? 'path' : 'paths'}.`, hint: 'Stop after the first win. After a loss, take a larger stake.', why: 'Stake $1$, after a loss $2$, after two losses $4$, and nothing after a win. This wins $1$ on seven paths and loses $7$ on the eighth. The average is still $0$.' },
          { goal: 'Always stake the current position. At the start it is $0$, and after two steps up it is $2$.', setup: ones, check: () => [0, 1, -1, 2, 0, 0, -2].every((v, i) => h[i] === v) || `the stake ${names[[0, 1, -1, 2, 0, 0, -2].findIndex((v, i) => h[i] !== v)]} is not the position.`, hint: 'After one step down the position is $-1$.', why: 'The gain is $3$ if all steps have the same direction, and $-1$ otherwise. In both cases it is $\\frac12(S^2-3)$, where $S$ is the last position. We will meet this formula again.' },
          { goal: 'Make the average gain positive.', setup: ones, impossible: true, check: () => 'the average gain is $0$.', why: 'In each situation the next step goes up or down with the same probability. So each stake wins $0$ on average, and the sum of the averages is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sums of steps and of their squares.
  rough: {
    height: 300,
    desc: 'A smooth curve or a Brownian path on the time interval from 0 to 1, divided into n equal pieces. For more and more pieces the sum of the squares of the steps goes to 0 for the smooth curve and stays near 1 for the Brownian path. The sum of their sizes stays at most 4 for the smooth curve and grows without a bound for the Brownian path.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.13, 1.03], [-1.5, 1.5]); let kind = 'path', n = 16; const change = () => { goals.update(); draw(); };
      const a = fig.choice('ro-f', () => kind, (/** @type {string} */ v) => { kind = v; change(); }), b = fig.choice('ro-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), full = () => (kind === 'path' ? PATH[0] : wavy(FINE)), S = () => steps(thin(full(), n));
      function draw() {
        a(); b(); fig.clear(); C.frame([0, 0.5, 1], [-1, 0, 1]); under(C, [0, 0.5, 1], -1.5); if (n < FINE) C.line(timed(full()), { ...pen('mute', 1) }); C.line(timed(thin(full(), n)), pen(n > 64 ? 'blue' : 'yellow', n > 64 ? 1.3 : 2.5)); if (n <= 16) timed(thin(full(), n)).forEach((z) => C.dot(z, 4, paint('yellow')));
        const l = lines(fig, 312), [s, q] = S(); l(46, `${n} pieces`, BOLD); l(86, 'sum of the sizes', START); l(108, `of the steps: ${num(s, 2)}`, bold('pink')); l(148, 'sum of the squares', START); l(170, `of the steps: ${num(q, 3)}`, bold('green')); l(236, 'across: t', mute);
      }
      const setup = () => { kind = 'path'; n = 16; };
      const goals = fig.goals({
        state: () => [kind, n],
        targets: [
          { goal: 'Bring the sum of the squares below $0.1$.', setup, check: () => S()[1] < 0.1 || `it is $${num(S()[1], 3)}$.`, hint: 'Try both curves with many pieces.', why: 'For a smooth curve a step has a size of about $\\frac1n$. So $n$ squares have a sum of about $n\\cdot\\frac1{n^2}$, which goes to $0$. For the Brownian path the sum stays near $1$.' },
          { goal: 'Bring the sum of the sizes above $10$.', setup, check: () => S()[0] > 10 || `it is $${num(S()[0], 2)}$.`, hint: 'Which curve has more and more detail when we look closer?', why: 'A step of the Brownian path has a size of about $\\frac1{\\sqrt n}$. So $n$ of them have a sum of about $\\sqrt n$, which grows without a bound.' },
          { goal: 'Bring the sum of the sizes of the smooth curve above $4$.', setup, impossible: true, check: () => (kind === 'path' ? 'choose the smooth curve.' : `it is $${num(S()[0], 2)}$.`), why: 'The curve rises by $1$, falls by $2$ and rises by $1$. The steps cannot add up to more than this. We say that the curve has bounded variation.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three kinds of sums for the integral of B against B.
  sums: {
    height: 300,
    desc: 'For one Brownian path B: the curve of B squared over 2, and the running sum of B times the steps of B, where B is read at the left end of each piece, at the right end, or as the mean of both. With the mean the two curves meet at every point of the division. With the left end the sum is smaller, by an amount near t over 2.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.13, 1.03], [-1.25, 2.25]); let w = 0, n = 4, path = 0; const change = () => { goals.update(); draw(); }, B = () => thin(PATH[path], n), sum = (/** @type {number} */ v) => running(B(), v)[n], half = () => PATH[path][FINE] ** 2 / 2;
      const a = fig.choice('su-w', () => w, (/** @type {string} */ v) => { w = +v; change(); }), b = fig.choice('su-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), c = fig.choice('su-p', () => path, (/** @type {string} */ v) => { path = +v; change(); });
      function draw() {
        a(); b(); c(); fig.clear(); C.frame([0, 0.5, 1], [-1, 0, 1, 2]); under(C, [0, 0.5, 1], -1.25); C.line(timed(PATH[path].map((x) => (x * x) / 2)), pen('blue', 1.3)); const r = timed(running(B(), w)); C.line(r, pen('yellow', n > 64 ? 1.6 : 2.5)); if (n <= 16) r.forEach((z) => C.dot(z, 4, paint('yellow')));
        const l = lines(fig, 312); l(46, `B_1 = ${num(PATH[path][FINE], 3)}`, BOLD); l(70, `half its square: ${num(half(), 3)}`, bold('blue')); l(110, `the sum: ${num(sum(w), 3)}`, bold('yellow')); l(134, `sum minus half square: ${num(sum(w) - half(), 3)}`, START); l(174, `left ends: ${num(sum(0), 3)}`, START); l(198, `right ends: ${num(sum(1), 3)}`, START); l(236, 'across: t', mute);
      }
      const setup = () => { w = 0; n = 4; };
      const goals = fig.goals({
        state: () => [w, n, path],
        targets: [
          { goal: 'Make the sum exactly equal to $\\frac12B_1^2$.', setup, check: () => near(sum(w), half()) || `the difference is $${num(sum(w) - half(), 3)}$.`, hint: 'You need only few pieces.', why: 'For the mean of both ends each term is $\\frac12(B_{t_{k+1}}+B_{t_k})(B_{t_{k+1}}-B_{t_k})=\\frac12(B_{t_{k+1}}^2-B_{t_k}^2)$. In the sum all middle terms cancel. But this rule uses $B_{t_{k+1}}$, the future.' },
          { goal: 'Read $B$ at the left ends, and bring the sum closer than $0.05$ to $\\frac12B_1^2-\\frac12$.', setup, check: () => (w !== 0 ? 'choose the left ends.' : Math.abs(sum(0) - half() + 0.5) < 0.05 || `it is $${num(sum(0) - half() + 0.5, 3)}$ away.`), hint: 'Take more pieces.', why: 'The left sum is $\\frac12B_1^2$ minus half the sum of the squares of the steps. We saw in the last figure that this sum comes close to $1$.' },
          { goal: 'Find a path and a division for which the sum over the left ends is larger than the one over the right ends.', setup, impossible: true, check: () => `the left ends give $${num(sum(0), 3)}$, the right ends $${num(sum(1), 3)}$.`, why: 'Right sum minus left sum is $\\sum_k(B_{t_{k+1}}-B_{t_k})^2$, and this is never negative. For smooth functions the difference disappears in the limit. Here it does not.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What a fair step does to the mean of f.
  bend: {
    height: 300,
    desc: 'The graph of a function f and a point x. A fair step moves x to x + d or x − d. The mean of the two values is the middle of the chord. It lies above the graph where the graph is bent upwards and below where it is bent downwards.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-2.9, 2.6]), ys: /** @type {Pt} */ ([-2.9, 3.4]), w: 250, h: 240 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let kind = 'sq', d = 1, x = 0.5; const change = () => { goals.update(); draw(); }, F = () => /** @type {any} */ (BENT)[kind], up = () => lift(F().f, x, d);
      const a = fig.choice('be-f', () => kind, (/** @type {string} */ v) => { kind = v; change(); }), b = fig.choice('be-d', () => d, (/** @type {string} */ v) => { d = +v; change(); });
      function draw() {
        a(); b(); fig.clear(); C.frame([-2, -1, 0, 1, 2], [-2, 0, 2]); under(C, [-2, 0, 2], -2.9); const f = F().f, y = f(x), m = y + up(); C.line(span(-2.5, 2.5).map((t) => /** @type {Pt} */ ([t, f(t)])), pen('blue')); C.line([[x - d, f(x - d)], [x + d, f(x + d)]], pen('mute', 2, '5 4')); for (const t of [x - d, x + d]) C.dot([t, f(t)], 5, paint('blue')); C.line([[x, y], [x, m]], pen(up() < 0 ? 'pink' : 'green', 4)); C.dot([x, m], 6, paint(near(up(), 0) ? 'mute' : up() < 0 ? 'pink' : 'green'));
        handle(C, D, 'x', 'the point x', [x, y], { sx: 0.25, x: [-1.5, 1.5], say: () => `x = ${num(x)}` }, (z) => { x = z[0]; change(); });
        const l = lines(fig, 312); l(46, `x = ${num(x)}, f(x) = ${num(y, 3)}`, bold('yellow')); l(70, `f(x + d) = ${num(f(x + d), 3)}`, START); l(94, `f(x − d) = ${num(f(x - d), 3)}`, START); l(130, `mean of both: ${num(m, 3)}`, BOLD); l(154, `change: ${num(up(), 3)}`, bold(near(up(), 0) ? 'mute' : up() < 0 ? 'pink' : 'green')); l(194, `half of f″(x) d^{2}: ${num((F().bend(x) * d * d) / 2, 3)}`, BOLD); l(236, 'across: x', mute);
      }
      const setup = () => { kind = 'sq'; d = 1; x = 0.5; };
      const goals = fig.goals({
        state: () => [kind, d, x],
        targets: [
          { goal: 'Take $f(x)=\\frac{x^3}6$ and find the point where the mean does not change.', setup, check: () => (kind !== 'cube' ? 'choose $x^3/6$.' : near(up(), 0) || `the mean changes by $${num(up(), 3)}$.`), hint: 'Where does the graph change the direction in which it is bent?', why: 'At $x=0$ the second derivative $f\'\'(x)=x$ is $0$. To the right of $0$ the mean rises, to the left it falls.' },
          { goal: 'Find a function and a point where $f$ is increasing, but the mean falls.', setup, check: () => (F().slope(x) <= 1e-9 ? '$f$ is not increasing at $x$.' : up() < -1e-9 || 'the mean does not fall.'), hint: 'The slope plays no role for the mean. What does?', why: 'The steps up and down have the same size, so the slope cancels. Only the bend remains, and here the graph is bent downwards.' },
          { goal: 'Take $f(x)=\\frac{x^2}2$ and find a point where the change of the mean is not $\\frac12d^2$.', setup, impossible: true, check: () => (kind !== 'sq' ? 'choose $x^2/2$.' : `the change is $${num(up(), 4)}$.`), why: '$\\frac12\\cdot\\frac{(x+d)^2+(x-d)^2}2=\\frac{x^2}2+\\frac{d^2}2$ for every $x$. So for each fair walk with steps $\\pm d$ the mean of the square grows by $d^2$ in each step.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Geometric Brownian motion: mean and median.
  growth: {
    height: 300,
    desc: 'Eight paths of the equation dX = μX dt + σX dB with X = 1 at the start, on a logarithmic scale for the times from 0 to 4. The mean e to the μt and the median e to the (μ − σ²/2)t are drawn as thick lines. The larger σ is, the farther the median lies below the mean.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.62, 4.08], [-6.2, 5.6]); const change = () => { goals.update(); draw(); }, m = slider(fig, 'gr-m', 1, (v) => `μ = ${num(v / 10)}`, change), s = slider(fig, 'gr-s', 8, (v) => `σ = ${num(v / 10)}`, change), M = () => m.get() / 10, S = () => s.get() / 10, R = () => M() - S() ** 2 / 2;
      function draw() {
        m.show(); s.show(); fig.clear(); C.frame([0, 1, 2, 3, 4], [0]); for (const k of [-2, -1, 0, 1, 2]) { const y = k * Math.LN10; if (k) C.line([[-0.62, y], [4.08, y]], pen('line', 0.7)); C.text([-0.62, y], num(10 ** k), small, k < -1 ? 16 : 14, 5); } under(C, [0, 2, 4], -6.2);
        for (const B of LONG) C.line(timed(B, 4).map(([t, b]) => /** @type {Pt} */ ([t, R() * t + S() * b])), pen('blue', 1)); C.line([[0, 0], [4, 4 * M()]], pen('yellow', 4)); C.line([[0, 0], [4, 4 * R()]], pen('green', 4, S() ? '' : '9 7'));
        const l = lines(fig, 312), won = LONG.filter((B) => R() * 4 + S() * B[B.length - 1] > 1e-9).length; l(46, 'at time 4:', START); l(70, `mean: ${num(Math.exp(4 * M()), 3)}`, bold('yellow')); l(94, `median: ${num(Math.exp(4 * R()), 3)}`, bold('green')); l(134, `${won} of the 8 paths`, START); l(156, 'end above the start', START); l(196, `μ − σ^{2}/2 = ${num(R(), 3)}`, BOLD); l(236, 'across: t, up: X on a log scale', mute);
      }
      const setup = () => { m.set(1); s.set(3); };
      const goals = fig.goals({
        state: () => [M(), S()],
        targets: [
          { goal: 'Let the mean grow while the median falls.', setup, check: () => (M() <= 0 ? 'the mean does not grow.' : R() < -1e-9 || 'the median does not fall.'), hint: 'The median falls if $\\mu-\\frac12\\sigma^2$ is negative.', why: 'More than half of the paths fall. The mean grows only because a few paths become very large.' },
          { goal: 'Make the mean and the median equal, with $\\mu\\gt0$.', setup, check: () => (M() <= 0 ? '$\\mu$ is $0$.' : S() === 0 || 'they are different.'), hint: 'Where does the difference come from?', why: 'Without noise the equation is $\\frac{dX}{dt}=\\mu X$, and all paths are the same curve $e^{\\mu t}$.' },
          { goal: 'Let the median grow faster than the mean.', setup, impossible: true, check: () => (S() === 0 ? 'they grow equally fast.' : 'the median grows more slowly.'), why: 'The rate of the median is $\\mu-\\frac12\\sigma^2$, and the rate of the mean is $\\mu$. The difference $\\frac12\\sigma^2$ is never negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A pull towards 0 with noise.
  pull: {
    height: 300,
    desc: 'The equation dX = −aX dt + σ dB for the times from 0 to 4. The mean goes from the start to 0 along an exponential curve. A strip round the mean shows one standard deviation to each side. Two paths are drawn. The strip becomes wider with time, but for a > 0 it does not pass a limit.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.62, 4.08]), ys: /** @type {Pt} */ ([-6.4, 6.4]), w: 250, h: 240 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let x = 2; const change = () => { goals.update(); draw(); }, a = slider(fig, 'pu-a', 2, (v) => `a = ${num(v / 4)}`, change), s = slider(fig, 'pu-s', 4, (v) => `σ = ${num(v / 4)}`, change), A = () => a.get() / 4, S = () => s.get() / 4, m = (/** @type {number} */ t) => x * Math.exp(-A() * t), r = (/** @type {number} */ t) => spread(A(), S(), t);
      function draw() {
        a.show(); s.show(); fig.clear(); C.frame([0, 1, 2, 3, 4], [-4, 0, 4]); under(C, [0, 2, 4], -6.4); const T = span(0, 4, 80), strip = [...T.map((t) => /** @type {Pt} */ ([t, m(t) + r(t)])), ...T.reverse().map((t) => /** @type {Pt} */ ([t, m(t) - r(t)]))]; if (S()) C.plane.path(strip.map(C.at), { close: 1, stroke: 'none', fill: wash('green', 22) });
        for (const B of NOISE) C.line(timed(pulled(B, x, A(), S()), 4), pen('blue', 1.2)); C.line(span(0, 4, 80).map((t) => /** @type {Pt} */ ([t, m(t)])), pen('yellow', 3)); handle(C, D, 'x', 'the start', [0, x], { sy: 0.5, y: [-3, 3], say: () => `start ${num(x)}` }, (z) => { x = z[1]; change(); });
        const l = lines(fig, 312); l(46, `start: ${num(x)}`, BOLD); l(82, `mean at time 4: ${num(m(4), 3)}`, bold('yellow')); l(122, 'standard deviation', START); l(144, `at time 1: ${num(r(1), 3)}`, bold('green')); l(166, `at time 4: ${num(r(4), 3)}`, bold('green')); l(236, 'across: t, up: X', mute);
      }
      const setup = () => { x = 3; a.set(0); s.set(4); }, one = () => S() !== 1 && 'choose $\\sigma=1$.';
      const goals = fig.goals({
        state: () => [x, A(), S()],
        targets: [
          { goal: 'Start at $3$ and bring the mean at time $4$ below $0.1$.', setup, check: () => (x !== 3 ? 'start at $3$.' : m(4) < 0.1 || `the mean is $${num(m(4), 3)}$.`), hint: 'The mean falls like $e^{-at}$.', why: 'The noise has mean $0$. So the mean satisfies the equation without noise, $m\'=-am$, and $m(4)=3e^{-4a}$.' },
          { goal: 'With $\\sigma=1$, bring the standard deviation at time $4$ below $0.6$.', setup, check: () => one() || r(4) < 0.6 || `it is $${num(r(4), 3)}$.`, hint: 'A strong pull keeps the paths together.', why: 'The variance goes to $\\frac{\\sigma^2}{2a}$. Without the pull it would be $\\sigma^2t$ and grow without a bound.' },
          { goal: 'With $\\sigma=1$, make the strip narrower at time $4$ than at time $1$.', setup, impossible: true, check: () => one() || `the standard deviations are $${num(r(1), 4)}$ and $${num(r(4), 4)}$.`, why: 'All paths start at the same point. The variance $\\sigma^2\\frac{1-e^{-2at}}{2a}$ grows with $t$, for a strong pull too, only it soon comes close to its limit.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A change of measure.
  tilt: {
    height: 300,
    desc: 'The density of the normal distribution of B at time 1, and the same density multiplied by the weight e to the (θx − θ²/2). The product is again a bell of the same width, with its centre at θ. The region to the right of 2 is filled. At a point x that can be moved, the ratio of the two heights is the weight.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-4.6, 4.6]), ys: /** @type {Pt} */ ([-0.04, 0.45]), w: 250, h: 240 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let x = 1; const change = () => { goals.update(); draw(); }, s = slider(fig, 'ti-t', 4, (v) => `θ = ${num(v / 4)}`, change), th = () => s.get() / 4, Z = () => Math.exp(th() * x - th() ** 2 / 2), Q = () => below(th() - 2);
      function draw() {
        s.show(); fig.clear(); C.frame([-4, -2, 0, 2, 4], [0]); under(C, [-4, -2, 0, 2, 4], -0.04); const q = (/** @type {number} */ t) => bell(t - th()); C.plane.path([/** @type {Pt} */ ([2, 0]), ...span(2, 4.6, 60).map((t) => /** @type {Pt} */ ([t, q(t)])), /** @type {Pt} */ ([4.6, 0])].map(C.at), { close: 1, stroke: 'none', fill: wash('green', 40) }); C.graph(bell, pen('blue', 2.5)); C.graph(q, pen('green', 3)); C.line([[x, 0], [x, Math.max(bell(x), q(x))]], pen('mute', 1.5, '4 4')); C.dot([x, bell(x)], 5, paint('blue')); C.dot([x, q(x)], 5, paint('green'));
        handle(C, D, 'x', 'the point x', [x, 0], { sx: 0.25, x: [-3, 3], say: () => `x = ${num(x)}` }, (z) => { x = z[0]; change(); });
        const l = lines(fig, 312), p = (/** @type {number} */ v) => num(v, v < 0.001 ? 6 : 4); l(46, 'under P: centre 0', bold('blue')); l(70, `under Q: centre ${num(th())}`, bold('green')); l(110, `at x = ${num(x)} the weight is`, START); l(134, num(Z(), Z() < 0.01 ? 5 : 3), bold('yellow')); l(174, `P(B_1 ≥ 2) = ${p(below(-2))}`, BOLD); l(198, `Q(B_1 ≥ 2) = ${p(Q())}`, bold('green')); l(236, 'across: x', mute);
      }
      const setup = () => { x = 2; s.set(4); };
      const goals = fig.goals({
        state: () => [x, th()],
        targets: [
          { goal: 'Give the event $B_1\\ge2$ the probability $\\frac12$ under $\\mathbb Q$.', setup, check: () => near(Q(), 0.5) || `the probability is $${num(Q(), 4)}$.`, hint: 'Where must the centre of the bell be?', why: 'With $\\theta=2$ the centre is at $2$. An event that is rare under $\\mathbb P$ is now as frequent as heads for a fair coin.' },
          { goal: 'Take $\\theta=1$ and find the point where the weight is exactly $1$.', setup, check: () => (th() !== 1 ? 'choose $\\theta=1$.' : near(Z(), 1) || `the weight is $${num(Z(), 3)}$.`), hint: 'There the two curves cross.', why: '$\\theta x-\\frac12\\theta^2=0$ gives $x=\\frac\\theta2$. To the right of this point the probability becomes larger, to the left it becomes smaller.' },
          { goal: 'Make the event $B_1\\ge2$ impossible under $\\mathbb Q$.', setup, impossible: true, check: () => `its probability is $${num(Q(), 6)}$.`, why: 'The weight is a value of the exponential function, so it is positive everywhere. $\\mathbb P$ and $\\mathbb Q$ always have the same events of probability $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The mean reward as a function of the place.
  reward: {
    height: 300,
    desc: 'A reward g(x) at the final time as a dashed curve, and the mean reward u(x) of a Brownian motion that is at x with some time left. With no time left u = g. With more time the curve u becomes smoother and flatter.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3.6, 3.1]), ys: /** @type {Pt} */ ([-0.08, 1.12]), w: 250, h: 240 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let kind = 'step', x = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('re-g', () => kind, (/** @type {string} */ v) => { kind = v; change(); }), s = slider(fig, 're-s', 5, (v) => `${num(v / 10)}`, change), left = () => s.get() / 10, F = () => /** @type {any} */ (REWARDS)[kind], u = () => F().u(x, left());
      function draw() {
        a(); s.show(); fig.clear(); C.frame([-2, 0, 2], [0, 0.5, 1]); under(C, [-2, 0, 2], -0.08); const jump = kind === 'step' ? [[-3, 0], [0, 0], [0, 1], [3, 1]] : span(-3, 3, 240).map((t) => [t, F().g(t)]); C.line(jump, pen('blue', 2, '5 4')); if (left()) C.line(span(-3, 3, 240).map((t) => /** @type {Pt} */ ([t, F().u(t, left())])), pen('yellow', 3));
        handle(C, D, 'x', 'the place x', [x, u()], { sx: 0.25, x: [-3, 3], say: () => `x = ${num(x)}` }, (z) => { x = z[0]; change(); });
        const l = lines(fig, 312); l(46, `time left: ${num(left())}`, BOLD); l(70, `place: x = ${num(x)}`, BOLD); l(110, `reward here: g(x) = ${num(F().g(x), 3)}`, bold('blue')); l(150, 'mean reward at the end:', START); l(174, `u = ${num(u(), 3)}`, bold('yellow')); l(236, 'across: x, up: g and u', mute);
      }
      const setup = () => { kind = 'step'; x = 1; s.set(5); };
      const goals = fig.goals({
        state: () => [kind, x, left()],
        targets: [
          { goal: 'Take the step as reward, with some time left, and find the place with $u=\\frac12$.', setup, check: () => (kind !== 'step' ? 'choose the step.' : !left() ? 'no time is left.' : near(u(), 0.5) || `$u=${num(u(), 3)}$.`), hint: 'Use the symmetry of the Brownian motion.', why: 'From $x=0$ the end is positive or negative with the same probability. This is true for every time that is left.' },
          { goal: 'Find a place where $g(x)=0$ and $u\\gt0.2$, with the tent as reward.', setup, check: () => (kind !== 'tent' ? 'choose the tent.' : F().g(x) > 1e-9 ? '$g(x)$ is not $0$.' : u() > 0.2 || `$u=${num(u(), 3)}$.`), hint: 'Stay close to the tent and leave some time.', why: 'The reward here is $0$, but the path can still move under the tent. In the same way heat flows into a cold place.' },
          { goal: 'Find a place and a time with $u\\gt1$.', setup, impossible: true, check: () => `$u=${num(u(), 3)}$.`, why: '$u$ is a mean of values of $g$, and these are at most $1$. For the heat equation this is the maximum principle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One step of a share: copying an option by a line through two points.
  copy: {
    height: 300,
    desc: 'A share costs 100 and tomorrow 80 or 120. A portfolio of shares and cash has a value that is a line over the price of the share. The two rings are the payments of an option. The two ends of the line can be moved. If the line goes through both rings, the portfolio copies the option, and its value at 100 is the price.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([68, 132]), ys: /** @type {Pt} */ ([-15, 45]), w: 250, h: 240 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let kind = 'call', lo = 10, hi = 30; const PAY = /** @type {Record<string, Pt>} */ ({ call: [0, 20], put: [20, 0] }), change = () => { goals.update(); draw(); }, b = fig.choice('co-k', () => kind, (/** @type {string} */ v) => { kind = v; change(); }), shares = () => (hi - lo) / 40, cash = () => lo - 80 * shares(), cost = () => (lo + hi) / 2;
      function draw() {
        b(); fig.clear(); C.frame([80, 100, 120], [0, 20, 40]); under(C, [80, 100, 120], -15); C.line([80, 120].map((x) => /** @type {Pt} */ ([x, lo + shares() * (x - 80)])), pen('yellow', 3)); C.line([[100, -15], [100, cost()]], pen('mute', 1.5, '4 4')); C.dot([100, cost()], 6, paint('green')); [80, 120].forEach((x, i) => C.plane.ring(C.at([x, PAY[kind][i]]), 14, pen('pink', 3)));
        handle(C, D, 'lo', 'the value at the price 80', [80, lo], { sy: 5, y: [-10, 40], say: () => `value ${num(lo)}` }, (z) => { lo = z[1]; change(); }); handle(C, D, 'hi', 'the value at the price 120', [120, hi], { sy: 5, y: [-10, 40], say: () => `value ${num(hi)}` }, (z) => { hi = z[1]; change(); });
        const l = lines(fig, 312), h = Math.abs(shares()); l(46, `shares: ${num(shares(), 3)}`, BOLD); l(68, h === 0 ? 'no shares' : shares() > 0 ? 'bought' : 'sold without having them', START); l(104, `cash: ${num(cash(), 1)}`, BOLD); l(126, cash() < 0 ? 'borrowed' : cash() ? 'kept' : 'no cash', START); l(166, `value today: ${num(cost(), 1)}`, bold('green')); l(206, `option pays ${PAY[kind][0]} or ${PAY[kind][1]}`, bold('pink')); l(236, 'across: price tomorrow', mute);
      }
      const setup = () => { kind = 'call'; lo = 10; hi = 30; }, now = () => `the portfolio pays $${num(lo)}$ or $${num(hi)}$.`, hit = (/** @type {string} */ k) => (kind !== k ? `choose the ${k}.` : (lo === PAY[k][0] && hi === PAY[k][1]) || now());
      const goals = fig.goals({
        state: () => [kind, lo, hi],
        targets: [
          { goal: 'Copy the call, which pays $0$ or $20$.', setup, check: () => hit('call'), hint: 'The line must go through both rings.', why: 'Half a share and $40$ borrowed. This costs $50-40=10$ today. So the call must cost $10$, and we did not ask how probable the price $120$ is.' },
          { goal: 'Copy the put, which pays $20$ or $0$.', setup, check: () => hit('put'), hint: 'Choose the put. Now the line must fall.', why: 'Sell half a share and keep $60$ in cash. This costs $60-50=10$ today.' },
          { goal: 'Find a portfolio that pays at least as much as the call in both cases and is worth less than $10$ today.', setup, impossible: true, check: () => (kind !== 'call' ? 'choose the call.' : lo < 0 || hi < 20 ? 'it pays less than the call in some case.' : `it is worth $${num(cost(), 1)}$.`), why: 'The value today is the mean of the two payments. This is the mean for a share price that goes up and down with probability $\\frac12$ each, so that its mean is $100$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Black–Scholes price of a call.
  call: {
    height: 300,
    desc: 'The Black–Scholes price of a call with strike 100, without interest, as a function of the price of the share today. The dashed line is what the call pays if it ends now. The price lies above it, and more so for a larger σ or more time.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([52, 142]), ys: /** @type {Pt} */ ([-4, 78]), w: 250, h: 240 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let S = 100, T = 1; const change = () => { goals.update(); draw(); }, b = fig.choice('ca-t', () => T, (/** @type {string} */ v) => { T = +v; change(); }), s = slider(fig, 'ca-s', 2, (v) => `σ = ${num(v / 10)}`, change), sg = () => s.get() / 10, V = () => call(S, sg() * Math.sqrt(T)), pay = () => Math.max(0, S - 100);
      function draw() {
        b(); s.show(); fig.clear(); C.frame([60, 80, 100, 120, 140], [0, 25, 50, 75]); under(C, [60, 100, 140], -4); C.line([[60, 0], [100, 0], [140, 40]], pen('blue', 2, '5 4')); C.line(span(60, 140).map((x) => /** @type {Pt} */ ([x, call(x, sg() * Math.sqrt(T)).price])), pen('yellow', 3)); C.line([[S, pay()], [S, V().price]], pen('green', 3));
        handle(C, D, 'S', 'the price of the share', [S, V().price], { sx: 5, x: [60, 140], say: () => `price ${num(S)}` }, (z) => { S = z[0]; change(); });
        const l = lines(fig, 312); l(46, `share price: ${num(S)}`, BOLD); l(70, `the call would pay now: ${num(pay())}`, bold('blue')); l(110, `price of the call: ${num(V().price)}`, bold('yellow')); l(134, `more than that: ${num(V().price - pay())}`, bold('green')); l(174, `shares that copy it: ${num(V().shares, 3)}`, START); l(236, 'across: price of the share', mute);
      }
      const setup = () => { S = 100; T = 0.25; s.set(2); };
      const goals = fig.goals({
        state: () => [S, T, sg()],
        targets: [
          { goal: 'Keep the share at $100$ and make the call more expensive than $30$.', setup, check: () => (S !== 100 ? 'the share must cost $100$.' : V().price > 30 || `the call costs $${num(V().price)}$.`), hint: 'More noise and more time both help.', why: 'The price depends on $\\sigma$ and $T$ only through $\\sigma\\sqrt T$. A large loss of the share costs the owner of the call nothing, and a large gain is theirs. So noise makes the call more valuable.' },
          { goal: 'Find a call that can be copied with more than $0.9$ shares.', setup, check: () => V().shares > 0.9 || `you need $${num(V().shares, 3)}$ shares.`, hint: 'The number of shares is the slope of the yellow curve.', why: 'Far to the right the call will almost certainly pay $S_T-100$. So it moves almost like a whole share.' },
          { goal: 'Find a call that costs less than it would pay now.', setup, impossible: true, check: () => `it costs $${num(V().price)}$ and would pay $${num(pay())}$.`, why: 'The payment is a convex function of the share price, and without interest the share price is a martingale under $\\mathbb Q$. By Jensen\'s inequality the mean payment is at least the payment at the mean.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
