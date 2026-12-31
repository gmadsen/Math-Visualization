// ABOUTME: The figures of the mathematical statistics page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/statistics-planes.mjs for the live figures.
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

/** The normal density with mean m and standard deviation s. @param {number} x @param {number} [m] @param {number} [s] */
export const bell = (x, m = 0, s = 1) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
/** The normal distribution function. @param {number} x */
export function below(x) { if (Math.abs(x) > 7) return x > 0 ? 1 : 0; let s = 0, t = x; for (let k = 1; Math.abs(t) > 1e-17 && k < 200; k++) { s += t; t *= (x * x) / (2 * k + 1); } return 0.5 + bell(x) * s; }
/** The mean squared error of c times the mean of n values with variance 1, if their true mean is t. @param {number} c @param {number} n @param {number} t */
export const error = (c, n, t) => (c - 1) ** 2 * t * t + (c * c) / n;
export const DATA = [-1, 0, 1, 1.5, 3.5];
/** The log-likelihood of the normal distribution for the data. @param {number} m @param {number} s */
export const loglik = (m, s) => DATA.reduce((t, x) => t + Math.log(bell(x, m, s)), 0);
/** The likelihood of p after 7 heads in each 10 throws, n throws in all, divided by its value at 0.7. @param {number} p @param {number} n */
export const relative = (p, n) => Math.exp(n * (0.7 * Math.log(p / 0.7) + 0.3 * Math.log((1 - p) / 0.3)));
/** n times the variance of the mean, the median and the middle of the smallest and the largest value, and n times the bound where there is one. For the uniform distribution on [−1, 1] by formula, for the others integrated numerically. */
const flat = (/** @type {number} */ n) => [1 / 3, n / (n + 2), (2 * n) / ((n + 1) * (n + 2))];
export const SPREADS = {
  normal: { name: 'the normal distribution', bound: 1, of: { 5: [1, 1.434, 1.304], 25: [1, 1.544, 3.326], 101: [1, 1.564, 9.357] } },
  peak: { name: 'the density with a peak', bound: 1, of: { 5: [2, 1.756, 4.138], 25: [2, 1.342, 20.56], 101: [2, 1.165, 83.07] } },
  flat: { name: 'the uniform distribution', bound: null, of: { 5: flat(5), 25: flat(25), 101: flat(101) } },
};
export const TWO = [[0.4, 0.25, 0.15, 0.1, 0.06, 0.04], [0.05, 0.1, 0.15, 0.2, 0.2, 0.3]];
/** The errors of the test that rejects above c: the mean of n values with variance 1 has the mean 0 or 1. @param {number} c @param {number} n */
export const errors = (c, n) => [1 - below(c * Math.sqrt(n)), below((c - 1) * Math.sqrt(n))];
/** Twenty normal numbers, always the same for one seed. @param {number} seed */
export function draws(seed) { let a = seed * 7919; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return Array.from({ length: 20 }, () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())); }
export const LEVELS = { 68: 0.99446, 80: 1.28155, 95: 1.95996, 99: 2.57583 };
/** The shape of a beta density with largest value 1. @param {number} a @param {number} b @param {number} x */
export function hump(a, b, x) { const m = (a - 1) / (a + b - 2); return Math.exp((a - 1) * Math.log(x / m) + (b - 1) * Math.log((1 - x) / (1 - m))); }
export const TURNS = {
  square: { name: 'p̂^{2}', g: (/** @type {number} */ p) => p * p, slope: (/** @type {number} */ p) => 2 * p },
  root: { name: '√p̂', g: Math.sqrt, slope: (/** @type {number} */ p) => 1 / (2 * Math.sqrt(p)) },
  angle: { name: 'arcsin √p̂', g: (/** @type {number} */ p) => Math.asin(Math.sqrt(p)), slope: (/** @type {number} */ p) => 1 / (2 * Math.sqrt(p * (1 - p))) },
};
/** The standard deviation of g(k / 100) for the number k of heads in 100 throws. @param {(p: number) => number} g @param {number} p */
export function exact(g, p) { let w = (1 - p) ** 100, s = 0, t = 0; for (let k = 0; k <= 100; k++) { s += w * g(k / 100); t += w * g(k / 100) ** 2; w *= ((100 - k) / (k + 1)) * (p / (1 - p)); } return Math.sqrt(t - s * s); }

const D3 = { w: 250, h: 240 };

export const FIGURES = {
  // A mean pulled towards 0.
  aim: {
    height: 300,
    desc: 'The mean squared error of c times the mean of n measurements, as a function of the true value θ. For c = 1 it is the same for all θ. For c between 0 and 1 it is smaller near θ = 0 and larger far away from 0.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-2.45, 2.1]), ys: /** @type {Pt} */ ([-0.15, 2.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let n = 1, t = 1; const change = () => { goals.update(); draw(); };
      const c = slider(fig, 'ai-c', 10, (v) => `c = ${num(v / 10)}`, change), a = fig.choice('ai-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), K = () => c.get() / 10, E = (/** @type {number} */ x) => error(K(), n, x);
      function draw() {
        c.show(); a(); fig.clear(); C.frame([-2, -1, 0, 1, 2], [0, 0.5, 1, 1.5, 2]); under(C, [-2, -1, 0, 1, 2], -0.15); C.line([[-2, 1 / n], [2, 1 / n]], pen('blue', 3)); const xs = span(-2, 2).filter((x) => E(x) <= 2.1), L = xs.filter((x) => x <= 0), R = xs.filter((x) => x >= 0); for (const part of [L, R]) if (part.length > 1) C.line(part.map((x) => /** @type {Pt} */ ([x, E(x)])), pen('yellow', 3));
        C.line([[t, 0], [t, Math.min(2.1, Math.max(E(t), 1 / n))]], pen('mute', 1.5, '4 4')); handle(C, D, 't', 'the true value', [t, 0], { sx: 0.25, x: [-2, 2], color: 'var(--green)', say: () => `true value ${num(t)}` }, (z) => { t = z[0]; change(); });
        const l = lines(fig, 312); l(46, `n = ${n}, true value θ = ${num(t)}`, BOLD); l(86, `bias: ${num((K() - 1) * t, 3)}`, START); l(110, `variance: ${num((K() * K()) / n, 3)}`, START); l(134, `mean squared error: ${num(E(t), 3)}`, bold('yellow')); l(158, `the same for c = 1: ${num(1 / n, 3)}`, bold('blue')); l(236, 'across: θ', mute);
      }
      const setup = () => { n = 1; t = 1; c.set(10); };
      const goals = fig.goals({
        state: () => [n, t, c.get()],
        targets: [
          { goal: 'Take $n=1$ and $\\theta=1$, and bring the mean squared error below $0.6$.', setup, check: () => (n !== 1 ? 'take $n=1$.' : t !== 1 ? 'move the true value to $1$.' : E(t) < 0.6 || `it is $${num(E(t), 3)}$.`), hint: 'A smaller $c$ makes the variance smaller. But then the bias is not $0$.', why: 'For $c=0.5$ the bias is $-0.5$ and the variance is $0.25$. So the error is $0.5^2+0.25=0.5$. A little bias can be better than a large variance.' },
          { goal: 'Take $c=0.5$ and $n=4$, and find a true value for which $c=1$ would be better.', setup, check: () => (K() !== 0.5 ? 'set $c$ to $0.5$.' : n !== 4 ? 'take $n=4$.' : E(t) > 1 / n + 1e-9 || 'here $c=0.5$ is better.'), hint: 'The bias is $(c-1)\\theta$. Where is it large?', why: 'Far away from $0$ the bias is large. We do not know $\\theta$, so we cannot simply say that one of the two is better.' },
          { goal: 'Take a $c$ larger than $1$, and find a true value for which it is better than $c=1$.', setup, impossible: true, check: () => (K() <= 1 ? 'take $c$ larger than $1$.' : 'here $c=1$ is better.'), why: 'For $c\\gt1$ the variance $\\frac{c^2}n$ alone is already larger than $\\frac1n$, for every $\\theta$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A bell for five data points, by hand.
  fit: {
    height: 300,
    desc: 'Five measurements at −1, 0, 1, 1.5 and 3.5 and a normal density with mean μ and standard deviation σ. Green lines show its height at the measurements. The sum of the logarithms of these heights is largest for μ = 1 and σ near 1.52.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3.4, 5.1]), ys: /** @type {Pt} */ ([-0.04, 0.85]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let m = -0.5; const change = () => { goals.update(); draw(); }, s = slider(fig, 'fi-s', 10, (v) => `σ = ${num(v / 10)}`, change), S = () => s.get() / 10, L = () => loglik(m, S());
      function draw() {
        s.show(); fig.clear(); C.frame([-2, 0, 2, 4], [0, 0.2, 0.4, 0.6, 0.8]); under(C, [-2, 0, 2, 4], -0.04); C.line(span(-2.8, 5.1).map((x) => /** @type {Pt} */ ([x, bell(x, m, S())])), pen('yellow', 3)); for (const x of DATA) { C.line([[x, 0], [x, bell(x, m, S())]], pen('green', 3)); C.dot([x, 0], 5, paint('blue')); }
        handle(C, D, 'm', 'the mean of the bell', [m, bell(m, m, S())], { sx: 0.1, x: [-2, 4], say: () => `mean ${num(m)}` }, (z) => { m = z[0]; change(); });
        const l = lines(fig, 312); l(46, `μ = ${num(m)}, σ = ${num(S())}`, bold('yellow')); l(82, 'heights at the data:', START); l(104, DATA.map((x) => num(bell(x, m, S()), 3)).join('  '), { ...bold('green'), 'font-size': 13 }); l(140, '10000 times their product:', START); l(162, num(10000 * Math.exp(L()), 4), BOLD); l(198, `log of the product: ${num(L(), 2)}`, bold('green')); l(236, 'blue: the five measurements', mute);
      }
      const setup = () => { m = -0.5; s.set(10); };
      const goals = fig.goals({
        state: () => [m, s.get()],
        targets: [
          { goal: 'Leave $\\sigma=1$ and bring the logarithm above $-10.4$.', setup, check: () => (s.get() !== 10 ? 'set $\\sigma$ to $1$.' : L() > -10.4 || `it is $${num(L())}$.`), hint: 'Where must the middle of the bell be, so that all five points are as near as possible?', why: 'The best place is $\\mu=1$, the mean of the five measurements. We will see that this is true for each $\\sigma$.' },
          { goal: 'Bring the logarithm above $-9.2$.', setup, check: () => L() > -9.2 || `it is $${num(L())}$.`, hint: 'Find the best $\\mu$ first. Is the bell now too narrow or too wide for the data?', why: 'The best bell has $\\mu=1$ and $\\sigma^2=2.3$, the mean of the squares of the distances from $1$. If the bell is too narrow, the point at $3.5$ is very improbable. If it is too wide, all heights are small.' },
          { goal: 'Bring the logarithm above $-9.1$.', setup, impossible: true, check: () => `it is $${num(L())}$.`, why: 'The largest value is $-9.18$, for $\\mu=1$ and $\\sigma=\\sqrt{2.3}\\approx1.52$. The text below shows how to find it by computation.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The likelihood of a coin.
  curve: {
    height: 300,
    desc: 'The likelihood of the probability p of a coin that showed heads in 70 percent of n throws, divided by its largest value, which it has at p = 0.7. For more throws the curve is narrower.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.13, 1.02]), ys: /** @type {Pt} */ ([-0.06, 1.08]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let n = 10, p = 0.5; const change = () => { goals.update(); draw(); }, a = fig.choice('cu-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), R = () => relative(p, n);
      function draw() {
        a(); fig.clear(); C.frame([0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]); under(C, [0, 0.25, 0.5, 0.75, 1], -0.06); C.line(span(0.002, 0.998, 300).map((x) => /** @type {Pt} */ ([x, relative(x, n)])), pen('blue', 3)); C.line([[p, 0], [p, R()]], pen('yellow', 2, '4 4'));
        handle(C, D, 'p', 'the value of p', [p, R()], { sx: 0.01, x: [0.02, 0.98], say: () => `p = ${num(p)}` }, (z) => { p = z[0]; change(); });
        const l = lines(fig, 312); l(46, `${0.7 * n + 1e-9 | 0} heads in ${n} throws`, BOLD); l(86, `p = ${num(p)}`, bold('yellow')); l(110, 'probability of the data,', START); l(132, `divided by the largest: ${num(R(), 3)}`, bold('yellow')); l(168, `at p = 0.5 it is ${num(relative(0.5, n), 3)}`, START); l(236, 'across: p', mute);
      }
      const setup = () => { n = 10; p = 0.5; };
      const goals = fig.goals({
        state: () => [n, p],
        targets: [
          { goal: 'With $10$ throws, find another $p$ that explains the data as well as $p=0.5$. The values may differ by at most $0.02$.', setup, check: () => (n !== 10 ? 'take $10$ throws.' : p <= 0.7 ? 'look on the other side of $0.7$.' : Math.abs(R() - relative(0.5, 10)) <= 0.02 || `here the value is $${num(R(), 3)}$.`), hint: 'The curve goes up to $0.7$ and then down again.', why: 'At $p=0.86$ the data are as probable as for a fair coin. Ten throws leave a wide range of possible values.' },
          { goal: 'Take so many throws that $p=0.6$ gets a value below $0.1$.', setup, check: () => (near(p, 0.6) ? R() < 0.1 || `it is $${num(R(), 3)}$.` : 'move $p$ to $0.6$.'), hint: 'What happens with the curve for more throws?', why: 'With $160$ throws the value at $0.6$ is $0.03$. If the data have the same part of heads, but there are $16$ times as many, then the value is taken to the power $16$.' },
          { goal: 'Find a $p$ that explains the data better than $p=0.7$.', setup, impossible: true, check: () => `here the value is $${num(R(), 3)}$.`, why: 'The part of heads in the data is $0.7$, and this value of $p$ always gives the data the largest probability.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three estimators and the bound.
  floor: {
    height: 300,
    desc: 'Bars for n times the variance of three estimators of the centre of a density: the mean of the data, the median, and the middle between the smallest and the largest value. For the normal distribution the mean is best and reaches the bound 1. For the density with a peak the median is better. For the uniform distribution the middle is best.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.55, 3.05], [0, 2.6]); let kind = 'normal', n = 5; const change = () => { goals.update(); draw(); }, a = fig.choice('fl-k', () => kind, (/** @type {string} */ v) => { kind = v; change(); }), b = fig.choice('fl-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), S = () => /** @type {any} */ (SPREADS)[kind], V = () => S().of[n], HUE = ['yellow', 'blue', 'green'], WHAT = ['mean', 'median', 'middle'];
      function draw() {
        a(); b(); fig.clear(); C.frame([], [0, 0.5, 1, 1.5, 2, 2.5]); const v = V(); v.forEach((/** @type {number} */ y, /** @type {number} */ i) => { C.plane.path(corners(i + 0.2, 0, 0.6, Math.min(2.6, y)).map(C.at), { close: 1, stroke: 'none', fill: paint(HUE[i]) }); C.text([i + 0.5, 0], WHAT[i], small, 0, 17); }); if (S().bound) C.line([[-0.1, S().bound], [3.05, S().bound]], pen('pink', 3, '7 5'));
        const l = lines(fig, 312); l(46, S().name, BOLD); l(70, `n = ${n}`, BOLD); l(102, 'n times the variance', START); v.forEach((/** @type {number} */ y, /** @type {number} */ i) => l(126 + 24 * i, `${['of the mean', 'of the median', 'of the middle'][i]}: ${num(y, 3)}`, bold(HUE[i]))); l(206, S().bound ? `the bound: ${S().bound}` : 'there is no bound here', bold('pink')); l(236, v[2] > 2.6 ? 'the green bar is cut off' : 'middle: of smallest and largest', mute);
      }
      const setup = () => { kind = 'normal'; n = 5; };
      const goals = fig.goals({
        state: () => [kind, n],
        targets: [
          { goal: 'Find a density for which the median is better than the mean.', setup, check: () => V()[1] < V()[0] - 1e-9 || 'here the mean is better.', hint: 'For which density do values far away from the centre come up often?', why: 'The density $\\frac12e^{-|x-\\theta|}$ has a peak at $\\theta$. Many values lie near the peak, and this helps the median. Some lie far away, and this harms the mean.' },
          { goal: 'Find a density and a number $n$ for which the middle of the smallest and the largest value has less than a tenth of the variance of the mean.', setup, check: () => V()[2] < V()[0] / 10 || `here the middle has $${num(V()[2] / V()[0], 2)}$ times the variance of the mean.`, hint: 'Where do the smallest and the largest value stand very precisely?', why: 'A uniform density has sharp ends. The largest of $n$ values is only about $\\frac1n$ away from the end, so the variance is of the order $\\frac1{n^2}$.' },
          { goal: 'Find an estimator that lies below the pink line.', setup, impossible: true, check: () => (S().bound ? 'here all three lie on the line or above it.' : 'here is no line.'), why: 'For estimators without bias the line is a bound. This is the theorem below. Its conditions fail for the uniform distribution, because the interval of possible values moves with $\\theta$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which outcomes should speak against the first distribution?
  choose: {
    height: 300,
    desc: 'Six outcomes with their probabilities under H0 (blue) and under H1 (yellow). The reader chooses the outcomes for which H0 is rejected. The sum of the blue bars is the probability of a false alarm, and the sum of the yellow bars is the power. The best choices take the outcomes with the largest ratio yellow to blue first.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.85, 6.05], [0, 0.44]); let R = Array(6).fill(false); const change = () => { goals.update(); draw(); }, of = (/** @type {number} */ k) => +TWO[k].reduce((s, x, i) => s + (R[i] ? x : 0), 0).toFixed(6);
      function draw() {
        fig.clear(); C.frame([], [0, 0.1, 0.2, 0.3, 0.4]);
        R.forEach((on, i) => { const box = corners(i + 0.04, 0, 0.92, 0.44); if (on) C.plane.path(box.map(C.at), { close: 1, fill: wash('pink', 22), stroke: paint('pink'), 'stroke-width': 2 }); [0, 1].forEach((k) => C.plane.path(corners(i + 0.17 + 0.33 * k, 0, 0.33, TWO[k][i]).map(C.at), { close: 1, stroke: 'none', fill: paint(k ? 'yellow' : 'blue') })); C.text([i + 0.5, 0], String(i + 1), small, 0, 17); C.plane.tap(`o${i}`, `the outcome ${i + 1}`, on, box.map(C.at), () => { R = R.map((v, j) => (i === j ? !v : v)); change(); }); });
        const l = lines(fig, 312), names = R.flatMap((v, i) => (v ? [i + 1] : [])); l(46, names.length ? `reject for ${names.join(', ')}` : 'never reject', bold('pink')); l(86, 'false alarm: H_0 is true,', START); l(108, `we reject: ${num(of(0))}`, bold('blue')); l(144, 'power: H_1 is true,', START); l(166, `we reject: ${num(of(1))}`, bold('yellow')); l(236, 'tap an outcome to reject for it', mute);
      }
      const setup = () => { R = Array(6).fill(false); };
      const goals = fig.goals({
        state: () => R,
        targets: [
          { goal: 'Keep the probability of a false alarm at $0.1$ or less, and reach the power $0.5$.', setup, check: () => (of(0) > 0.1 ? `a false alarm has the probability $${num(of(0))}$.` : of(1) >= 0.5 || `the power is $${num(of(1))}$.`), hint: 'Which outcomes cost little blue and give much yellow?', why: 'The outcomes $5$ and $6$ cost $0.06+0.04=0.1$ and give $0.2+0.3=0.5$.' },
          { goal: 'Allow a false alarm with the probability $0.2$, and reach the power $0.7$.', setup, check: () => (of(0) > 0.2 ? `a false alarm has the probability $${num(of(0))}$.` : of(1) >= 0.7 || `the power is $${num(of(1))}$.`), hint: 'Which outcome has the next best ratio?', why: 'We add the outcome $4$. Its ratio is $\\frac{0.2}{0.1}=2$. We always take the outcomes in the order of the ratio yellow to blue.' },
          { goal: 'Keep the probability of a false alarm at $0.1$ or less, and get a power above $0.5$.', setup, impossible: true, check: () => (of(0) > 0.1 ? `a false alarm has the probability $${num(of(0))}$.` : `the power is $${num(of(1))}$.`), why: 'Each outcome other than $5$ and $6$ has a ratio of at most $2$, and these two have more than $3$. So each exchange loses power. This is the lemma below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A threshold between two bells.
  test: {
    height: 300,
    desc: 'The densities of the mean of n measurements with standard deviation 1, if the true value is 0 (blue) or 1 (yellow), and a threshold c. Above c we reject the value 0. A larger c makes false alarms less probable, and misses more probable. More measurements make both bells narrower.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-1.45, 2.45]), ys: /** @type {Pt} */ ([0, 1.75]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let n = 4, c = 0.25; const change = () => { goals.update(); draw(); }, a = fig.choice('te-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), E = () => errors(c, n);
      const area = (/** @type {number} */ m, /** @type {number} */ from, /** @type {number} */ to, /** @type {string} */ hue) => { if (to - from > 0.01) C.plane.path([[from, 0], ...span(from, to, 80).map((x) => /** @type {Pt} */ ([x, bell(x, m, 1 / Math.sqrt(n))])), [to, 0]].map((z) => C.at(/** @type {Pt} */ (z))), { close: 1, stroke: 'none', fill: wash(hue, 45) }); };
      function draw() {
        a(); fig.clear(); C.frame([-1, 0, 1, 2], [0]); under(C, [-1, 0, 1, 2], 0); area(0, c, 2.45, 'blue'); area(1, -1.45, c, 'yellow'); [0, 1].forEach((m) => C.line(span(-1.45, 2.45, 200).map((x) => /** @type {Pt} */ ([x, bell(x, m, 1 / Math.sqrt(n))])), pen(m ? 'yellow' : 'blue', 3))); C.line([[c, 0], [c, 1.75]], pen('pink', 3));
        handle(C, D, 'c', 'the threshold', [c, 1.62], { sx: 0.05, x: [-0.5, 1.5], color: 'var(--pink)', say: () => `threshold ${num(c)}` }, (z) => { c = z[0]; change(); });
        const l = lines(fig, 312), [f, m] = E(); l(46, `n = ${n}, threshold c = ${num(c)}`, bold('pink')); l(86, 'false alarm (θ = 0, mean > c):', START); l(108, num(f, 3), bold('blue')); l(144, 'miss (θ = 1, mean ≤ c):', START); l(166, num(m, 3), bold('yellow')); l(202, `power at θ = 1: ${num(1 - m, 3)}`, BOLD); l(236, 'across: mean of the data', mute);
      }
      const setup = () => { n = 4; c = 0.25; };
      const goals = fig.goals({
        state: () => [n, c],
        targets: [
          { goal: 'Keep $n=4$. Bring the probability of a false alarm below $0.05$ and that of a miss below $0.4$.', setup, check: () => (n !== 4 ? 'take $n=4$.' : E()[0] >= 0.05 ? `a false alarm has the probability $${num(E()[0], 3)}$.` : E()[1] < 0.4 || `a miss has the probability $${num(E()[1], 3)}$.`), hint: 'Move the threshold to the right, but not farther than necessary.', why: 'At $c=0.85$ a false alarm has the probability $0.045$ and a miss $0.38$. With so few measurements we cannot have both small.' },
          { goal: 'Bring both probabilities below $0.05$.', setup, check: () => (E()[0] >= 0.05 ? `a false alarm has the probability $${num(E()[0], 3)}$.` : E()[1] < 0.05 || `a miss has the probability $${num(E()[1], 3)}$.`), hint: 'The threshold alone is not enough.', why: 'With $n=16$ the bells have the standard deviation $\\frac14$, and at $c=0.5$ both errors have the probability $0.023$.' },
          { goal: 'Do this with $n=9$.', setup, impossible: true, check: () => (n !== 9 ? 'take $n=9$.' : `the two probabilities are $${num(E()[0], 3)}$ and $${num(E()[1], 3)}$.`), why: 'The centres are $3$ standard deviations apart. For each of the two errors we need $1.645$ standard deviations to the threshold, together $3.29$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Twenty intervals.
  cover: {
    height: 300,
    desc: 'Twenty experiments, each with n measurements around the true value θ. Each gives an interval around its mean. Green intervals contain θ, and pink ones miss it. If θ is moved, all intervals move with it, and the number of misses stays the same.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-2.6, 22.6]), ys: /** @type {Pt} */ ([-3.2, 3.2]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let n = 25, level = '95', t = 0, seed = 4; const change = () => { goals.update(); draw(); };
      const a = fig.choice('co-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), b = fig.choice('co-l', () => level, (/** @type {string} */ v) => { level = v; change(); }); fig.press('co-go', () => { seed = (seed % 40) + 1; change(); }); const half = () => /** @type {any} */ (LEVELS)[level] / Math.sqrt(n), misses = () => draws(seed).filter((z) => Math.abs(z) > /** @type {any} */ (LEVELS)[level]).length;
      function draw() {
        a(); b(); fig.clear(); C.frame([], [-2, -1, 0, 1, 2]); const h = half(); draws(seed).forEach((z, i) => { const m = t + z / Math.sqrt(n), ok = Math.abs(z) <= /** @type {any} */ (LEVELS)[level], hue = ok ? 'green' : 'pink'; C.line([[i + 0.7, m - h], [i + 0.7, m + h]], pen(hue, ok ? 3 : 5)); C.dot([i + 0.7, m], 3, paint(hue)); }); C.line([[-0.5, t], [21.6, t]], pen('yellow', 2)); handle(C, D, 't', 'the true value', [21.6, t], { sy: 0.25, y: [-0.5, 0.5], say: () => `true value ${num(t)}` }, (z) => { t = z[1]; change(); });
        const l = lines(fig, 312); l(46, `true value θ = ${num(t)}`, bold('yellow')); l(70, `${n} measurements each`, START); l(110, `length of an interval: ${num(2 * h, 3)}`, BOLD); l(150, `contain θ: ${20 - misses()} of 20`, bold('green')); l(174, `miss θ: ${misses()} of 20`, bold('pink')); l(236, 'across: the 20 experiments', mute);
      }
      const setup = () => { n = 25; level = '95'; t = 0; seed = 4; };
      const goals = fig.goals({
        state: () => [n, level, t, seed],
        targets: [
          { goal: 'Keep the level $95\\,\\%$ and make the intervals shorter than $0.5$.', setup, check: () => (level !== '95' ? 'take the level $95\\,\\%$.' : 2 * half() < 0.5 || `the length is $${num(2 * half(), 3)}$.`), hint: 'A more precise mean gives a shorter interval.', why: 'The length is $2\\cdot1.96\\cdot\\frac1{\\sqrt n}$. For half the length we need four times as many measurements.' },
          { goal: 'Get at least five intervals that miss $\\theta$.', setup, check: () => misses() >= 5 || `${misses()} of the intervals ${misses() === 1 ? 'misses' : 'miss'} it.`, hint: 'Take a lower level, and repeat the experiments if necessary.', why: 'At the level $68\\,\\%$ about one of three intervals misses. A low level gives short intervals, but they are often wrong.' },
          { goal: 'Change the number of intervals that miss by moving $\\theta$.', setup, impossible: true, check: () => (t === 0 ? 'move $\\theta$.' : 'the number has not changed.'), why: 'The measurements lie around $\\theta$, so the intervals move with it. At the level $95\\,\\%$ the probability to miss is $5\\,\\%$ for each $\\theta$. This is what the level means: it speaks about the experiments, not about one interval.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two opinions and the same data.
  agree: {
    height: 300,
    desc: 'Two persons have different opinions about a coin before the throws. Both opinions are densities for the probability of heads. Throws change both in the same way, and the more throws there are, the closer the two densities lie to each other.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.02, 1.02], [0, 1.1]), MOST = 500; let h = 0, t = 0; const change = () => { goals.update(); draw(); }, A = () => (8 + h) / (10 + h + t), B = () => (2 + h) / (10 + h + t);
      fig.press('ag-go', (/** @type {string} */ v) => { if (v === 'clear') { h = 0; t = 0; } else { const [w, k] = [v[0], +v.slice(1)]; if (h + t + k <= MOST) { if (w === 'h') h += k; else t += k; } } change(); });
      function draw() {
        fig.clear(); C.frame([0, 0.25, 0.5, 0.75, 1], [0]); under(C, [0, 0.25, 0.5, 0.75, 1], 0); for (const [a, hue] of /** @type {[number, string][]} */ ([[8, 'yellow'], [2, 'blue']])) C.line(span(0.001, 0.999, 400).map((x) => /** @type {Pt} */ ([x, hump(a + h, 10 - a + t, x)])), pen(hue, 3));
        const l = lines(fig, 312); l(46, `${h} heads, ${t} tails`, BOLD); l(86, 'mean of the density', START); l(108, `for Ada: ${num(A(), 3)}`, bold('yellow')); l(132, `for Ben: ${num(B(), 3)}`, bold('blue')); l(156, `difference: ${num(A() - B(), 3)}`, BOLD); if (h + t > MOST - 10) l(196, `the figure ends at ${MOST} throws`, mute); l(236, 'across: probability of heads', mute);
      }
      const setup = () => { h = 0; t = 0; };
      const goals = fig.goals({
        state: () => [h, t],
        targets: [
          { goal: 'Bring the difference of the two means below $0.1$.', setup, check: () => A() - B() < 0.1 - 1e-9 || `it is $${num(A() - B(), 3)}$.`, hint: 'Is it important which side the coin shows?', why: 'The difference is $\\frac6{10+n}$ after $n$ throws, whatever the coin shows. With more than $50$ throws it is below $0.1$.' },
          { goal: 'With at most $10$ throws, bring the mean for Ada below $0.5$.', setup, check: () => (h + t > 10 ? 'these are more than $10$ throws.' : A() < 0.5 - 1e-9 || `it is $${num(A(), 3)}$.`), hint: 'What must the coin show to change the opinion of Ada?', why: 'Ada begins as if there had been $8$ heads and $2$ tails already. After $7$ tails there are more tails than heads.' },
          { goal: 'Find throws after which Ben expects more heads than Ada.', setup, impossible: true, check: () => `Ada expects more, by $${num(A() - B(), 3)}$.`, why: 'Both add the same numbers of heads and tails. So Ada always has $6$ heads more than Ben, and the total is the same for both.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What a function does with a small spread.
  delta: {
    height: 300,
    desc: 'The graph of a function g on the interval from 0 to 1. The part of heads in 100 throws lies near p, with a standard deviation that is drawn as a blue strip. The function turns it into a yellow strip on the other axis, whose width is the slope of g times the first width.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.16, 1.02]), ys: /** @type {Pt} */ ([0, 1.62]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let kind = 'square', p = 0.5; const change = () => { goals.update(); draw(); }, a = fig.choice('de-g', () => kind, (/** @type {string} */ v) => { kind = v; change(); }), G = () => /** @type {any} */ (TURNS)[kind], s = () => Math.sqrt(p * (1 - p)) / 10, S = () => G().slope(p) * s();
      function draw() {
        a(); fig.clear(); C.frame([0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1, 1.5]); under(C, [0, 0.25, 0.5, 0.75, 1], 0); const y = G().g(p), w = s(), W = S(); C.plane.path(corners(p - w, 0, 2 * w, y).map(C.at), { close: 1, stroke: 'none', fill: wash('blue', 35) }); C.plane.path(corners(0, y - W, p, 2 * W).map(C.at), { close: 1, stroke: 'none', fill: wash('yellow', 35) }); C.line(span(0, 1, 200).map((x) => /** @type {Pt} */ ([x, G().g(x)])), pen('mute', 3)); C.line([[p, 0], [p, y], [0, y]], pen('line', 1.5));
        handle(C, D, 'p', 'the probability of heads', [p, y], { sx: 0.05, x: [0.1, 0.9], say: () => `p = ${num(p)}` }, (z) => { p = z[0]; change(); });
        const l = lines(fig, 312); l(46, `p = ${num(p)}, 100 throws`, BOLD); l(82, `standard deviation of p̂: ${num(w, 4)}`, bold('blue')); l(106, `slope of g at p: ${num(G().slope(p), 3)}`, START); l(142, 'standard deviation', START); l(164, `of ${G().name}: ${num(W, 4)}`, bold('yellow')); l(188, `without approximation: ${num(exact(G().g, p), 4)}`, START); l(236, 'across: p, up: g(p)', mute);
      }
      const setup = () => { kind = 'square'; p = 0.5; };
      const goals = fig.goals({
        state: () => [kind, p],
        targets: [
          { goal: 'Find a $p$ for which $\\hat p^2$ has a larger standard deviation than $\\hat p$.', setup, check: () => (kind !== 'square' ? 'choose $p^2$.' : S() > s() + 1e-9 || 'it is not larger here.'), hint: 'How steep must the graph be?', why: 'The function $p^2$ has the slope $2p$. For $p\\gt\\frac12$ this is larger than $1$, so differences become larger.' },
          { goal: 'Find a function that gives the standard deviation $0.05$ exactly, at a $p$ different from $0.5$.', setup, check: () => (near(p, 0.5) ? 'move $p$ away from $0.5$.' : near(S(), 0.05) || `it is $${num(S(), 4)}$.`), hint: 'Try each function at two different places.', why: 'For $\\arcsin\\sqrt p$ the slope is $\\frac1{2\\sqrt{p(1-p)}}$. The product with $\\frac{\\sqrt{p(1-p)}}{10}$ is always $0.05$. So one does not need to know $p$ to know the precision.' },
          { goal: 'Make the standard deviation of $\\hat p$ itself larger than $0.05$.', setup, impossible: true, check: () => `it is $${num(s(), 4)}$.`, why: 'It is $\\frac{\\sqrt{p(1-p)}}{10}$, and $p(1-p)$ is never larger than $\\frac14$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
