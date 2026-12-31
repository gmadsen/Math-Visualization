// ABOUTME: The charts of the page on probabilistic number theory as data: four modes (sight, factors, smooth, digits), each
// ABOUTME: with its counts, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (integer-charts.mjs) uses the same call. Unit tests:
// scripts/test-integer-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'sight' | 'factors' | 'smooth' | 'digits'} Mode */
/**
 * @typedef {object} State
 * @property {number} n  sight: the side of the square
 * @property {number} v  sight: how many primes are tested, as a place in TESTS
 * @property {number} k  factors and smooth: the numbers up to 10^k are counted
 * @property {number} t  factors: half the width of the window, in units of √(log log x)
 * @property {number} u  smooth: the largest prime factor is at most x^(1/u)
 * @property {number} b  digits: the base of the powers
 * @property {number} m  digits: how many powers, as a place in COUNTS
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
/** Which primes are tested: none, the first one, …, all. @type {[number, string][]} */
export const TESTS = [[0, 'none'], [1, '2'], [2, '2, 3'], [3, '2, 3, 5'], [4, '2 to 7'], [10, 'all']];
/** Whether a pair has no common prime factor among the tested ones. @param {State} s @param {number} a @param {number} b */
export const passes = ({ v }, a, b) => PRIMES.slice(0, TESTS[v][0]).every((p) => a % p || b % p);
/** The pairs of the square, split into those that pass and the others. @param {State} s @returns {[V[], V[]]} */
export function pairs(s) {
  /** @type {[V[], V[]]} */ const out = [[], []]; for (let a = 1; a <= s.n; a++) for (let b = 1; b <= s.n; b++) out[passes(s, a, b) ? 0 : 1].push([a, b]); return out; }
/** @param {State} s */
export const share = (s) => pairs(s)[0].length / s.n ** 2;
/** The product of 1 − 1/p² over the tested primes, or over all. @param {State} s */
export const product = ({ v }) => (v === TESTS.length - 1 ? 6 / Math.PI ** 2 : PRIMES.slice(0, TESTS[v][0]).reduce((r, p) => r * (1 - 1 / p ** 2), 1));

export const MOST = 6;
/** @type {{ count: Uint8Array, largest: Uint32Array } | undefined} */
let table;
/** For each number up to 10^6 the number of its different prime factors and the largest one (1 for the number 1). */
export function factorTable() {
  if (!table) {
    const N = 10 ** MOST, count = new Uint8Array(N + 1), largest = new Uint32Array(N + 1).fill(1);
    for (let p = 2; p <= N; p++) if (!count[p]) for (let q = p; q <= N; q += p) { count[q]++; largest[q] = p; }
    table = { count, largest };
  }
  return table;
}
/** @type {Record<number, number[]>} */
const HISTOGRAMS = {};
/** The share of the numbers up to 10^k with j different prime factors, j = 0, 1, …. @param {number} k */
export function histogram(k) { if (!HISTOGRAMS[k]) { const { count } = factorTable(), h = Array(9).fill(0), N = 10 ** k; for (let i = 1; i <= N; i++) h[count[i]]++; HISTOGRAMS[k] = h.map((c) => c / N); } return HISTOGRAMS[k]; }
/** log log x. @param {number} k */
export const level = (k) => Math.log(k * Math.LN10);
/** The numbers of prime factors inside the window. @param {State} s */
export const inside = ({ k, t }) => histogram(k).map((_, j) => Math.abs(j - level(k)) <= t * Math.sqrt(level(k)));
/** The share of the numbers inside the window. @param {State} s */
export const covered = (s) => { const w = inside(s); return histogram(s.k).reduce((a, h, j) => a + (w[j] ? h : 0), 0); };

/** @type {Record<number, Uint32Array>} */
const BELOW = {};
/** The share of the numbers up to 10^k whose prime factors are all at most 10^(k/u). @param {number} k @param {number} u */
export function smoothShare(k, u) {
  const N = 10 ** k;
  if (!BELOW[k]) { const { largest } = factorTable(), c = new Uint32Array(N + 1); for (let i = 1; i <= N; i++) c[largest[i]]++; for (let i = 1; i <= N; i++) c[i] += c[i - 1]; BELOW[k] = c; }
  return BELOW[k][Math.floor(10 ** (k / u) + 1e-7)] / N;
}
const FINE = 200, LAST = 5;
/** Dickman's function at 0, 1/FINE, …, from u·ρ(u) = the integral of ρ over [u − 1, u]. */
const RHO = (() => {
  const r = Array(FINE + 1).fill(1), h = 1 / FINE; let sum = FINE - 0.5; // sum of the inner values and half of the left end
  for (let i = FINE + 1; i <= LAST * FINE; i++) { sum = 0.5 * r[i - FINE]; for (let j = i - FINE + 1; j < i; j++) sum += r[j]; r.push((h * sum) / (i * h - h / 2)); }
  return r;
})();
/** @param {number} u */
export function rho(u) { const x = u * FINE, i = Math.min(RHO.length - 2, Math.floor(x)); return RHO[i] + (x - i) * (RHO[i + 1] - RHO[i]); }

export const COUNTS = [10, 20, 50, 100, 200, 500, 1000];
/** The share of each first digit 1, …, 9 among 1, b, b², …. @param {State} s */
export function digits({ b, m }) { const c = Array(9).fill(0), l = Math.log10(b); for (let n = 0; n < COUNTS[m]; n++) c[Math.floor(10 ** ((n * l + 1e-10) % 1) + 1e-9) - 1]++; return c.map((x) => x / COUNTS[m]); }
/** log₁₀(1 + 1/d) for d = 1, …, 9. */
export const LAW = Array.from({ length: 9 }, (_, i) => Math.log10(1 + 1 / (i + 1)));
/** The largest distance between a share and the law. @param {State} s */
export const miss = (s) => Math.max(...digits(s).map((x, i) => Math.abs(x - LAW[i])));

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
const CHARTS = {
  sight: [{ x: [0, 31], y: [0, 31], square: true, title: 'pairs of numbers', every: { x: 5, y: 5 } }],
  factors: [{ x: [-0.6, 8.6], y: [0, 0.6], title: 'share by number of prime factors', every: { x: 1, y: 0.2 } }],
  smooth: [{ x: [0.9, 5.1], y: [-0.04, 1.04], title: 'share for each u', every: { x: 1, y: 0.2 } }],
  digits: [{ x: [0.3, 9.7], y: [0, 1.04], title: 'share of each first digit', every: { x: 1, y: 0.2 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'sight' ? [640, 400] : [640, 300]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { sight: [], factors: [], smooth: [], digits: [] };
/** @typedef {{ key: keyof State, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  sight: [{ key: 'n', label: '$N$', min: 1, max: 30, step: 1, digits: 0 }, { key: 'v', label: 'primes', min: 0, max: TESTS.length - 1, step: 1, digits: 0 }],
  factors: [{ key: 'k', label: '$x$', min: 2, max: MOST, step: 1, digits: 0 }, { key: 't', label: '$T$', min: 0.5, max: 3, step: 0.25, digits: 2 }],
  smooth: [{ key: 'k', label: '$x$', min: 2, max: MOST, step: 1, digits: 0 }, { key: 'u', label: '$u$', min: 1, max: 5, step: 0.1, digits: 1 }],
  digits: [{ key: 'b', label: '$b$', min: 2, max: 12, step: 1, digits: 0 }, { key: 'm', label: 'powers', min: 0, max: COUNTS.length - 1, step: 1, digits: 0 }],
};
/** What stands beside a slider. @param {keyof State} key @param {number} v */
export const shown = (key, v) => (key === 'v' ? TESTS[v][1] : key === 'm' ? String(COUNTS[v]) : key === 'k' ? `10${'⁰¹²³⁴⁵⁶'[v]}` : key === 't' ? v.toFixed(2) : key === 'u' ? v.toFixed(1) : String(v));
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ n: 18, v: 0, k: mode === 'smooth' ? 4 : 2, t: 1, u: 3, b: 2, m: 2 });
/** @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
/** No point of these charts can be dragged. @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z @returns {State} */
export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _by @param {number} _up @returns {State} */
export const nudged = (_mode, s, _id, _by, _up) => s;
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

/** What a screen reader says about moving points: there are none. @param {Mode} _mode @param {State} _s */
export const describe = (_mode, _s) => '';
/** A share in percent. @param {number} v */
const pct = (v) => `${+(100 * v).toFixed(1)}\\%`;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'sight') return `$${pairs(s)[0].length}$ of $${s.n ** 2}$ pairs are yellow: $${share(s).toFixed(3)}$. The product over ${s.v === TESTS.length - 1 ? 'all primes' : 'the tested primes'} is $${product(s).toFixed(3)}$.`;
  if (mode === 'factors') { const h = histogram(s.k), mean = h.reduce((a, x, j) => a + j * x, 0); return `Mean: $${mean.toFixed(2)}$ prime factors. $\\log\\log x=${level(s.k).toFixed(2)}$. In the window: $${pct(covered(s))}$ of the numbers.`; }
  if (mode === 'smooth') return `Largest prime allowed: $x^{1/u}\\approx${Math.floor(10 ** (s.k / s.u) + 1e-7)}$. Share: $${pct(smoothShare(s.k, s.u))}$. Dickman’s function: $\\rho(u)=${rho(s.u).toFixed(4)}$.`;
  const d = digits(s); return `Among $${COUNTS[s.m]}$ powers of $${s.b}$, the first digit $1$ has the share $${pct(d[0])}$ and $9$ has $${pct(d[8])}$. Largest distance from the law: $${miss(s).toFixed(3)}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  sight: [
    {
      goal: 'Test only the primes $2$ and $3$, and get exactly $\\tfrac23$ of the pairs.',
      check: (s) => (s.v !== 2 ? 'the tested primes are not $2$ and $3$.' : s.n % 6 === 0 || `the share is $${share(s).toFixed(3)}$.`),
      why: 'If $6$ divides $N$, then the two tests are exactly independent: $(1-\\tfrac14)(1-\\tfrac19)=\\tfrac23$.',
      hint: 'For which $N$ is each remainder modulo $2$ and modulo $3$ equally frequent?',
    },
    {
      goal: 'Test all primes, and come closer than $0.01$ to $\\tfrac6{\\pi^2}\\approx0.608$.',
      check: (s) => (s.v !== TESTS.length - 1 ? 'not all primes are tested.' : Math.abs(share(s) - product(s)) < 0.01 || `the share is $${share(s).toFixed(3)}$.`),
      why: 'The share jumps up and down, but for large $N$ it tends to $\\tfrac6{\\pi^2}$.',
      hint: 'Move $N$ slowly and watch the share.',
    },
    {
      goal: 'Get a share below one half.',
      impossible: true,
      check: (s) => `the share is $${share(s).toFixed(3)}$.`,
      why: 'The prime $p$ removes at most $\\tfrac{N^2}{p^2}$ pairs. The sum of all $\\tfrac1{p^2}$ is about $0.452$. So more than half of the pairs always remain.',
    },
  ],
  factors: [
    {
      goal: 'Find an $x$ for which more numbers have $3$ different prime factors than $1$.',
      check: (s) => { const h = histogram(s.k); return h[3] > h[1] || `$1$ prime factor: $${pct(h[1])}$, $3$ prime factors: $${pct(h[3])}$.`; },
      why: 'Primes and their powers become rare, while the typical number of prime factors grows, but very slowly.',
      hint: 'The bars wander to the right when $x$ grows.',
    },
    {
      goal: 'For $x=10^6$, choose a window with at least $95\\%$ of the numbers, but not with all bars.',
      check: (s) => (s.k !== 6 ? 'this is not $x=10^6$.' : covered(s) < 0.95 ? `the window has $${pct(covered(s))}$.` : histogram(6).some((h, j) => h > 0 && !inside(s)[j]) || 'the window has all bars.'),
      why: 'Most numbers have a number of prime factors near $\\log\\log x$. The theorem of Hardy and Ramanujan says that this holds for all large $x$.',
      hint: 'Make the window a little wider than for $T=1$.',
    },
    {
      goal: 'Find a number up to $10^6$ with $8$ different prime factors.',
      impossible: true,
      check: (s) => `up to $10^${s.k}$ the largest number of prime factors is $${histogram(s.k).reduce((a, h, j) => (h > 0 ? j : a), 0)}$.`,
      why: 'The smallest such number is $2\\cdot3\\cdot5\\cdot7\\cdot11\\cdot13\\cdot17\\cdot19=9\\,699\\,690$.',
    },
  ],
  smooth: [
    {
      goal: 'Choose $u$ so that the share lies between $47\\%$ and $53\\%$.',
      check: (s) => { const x = smoothShare(s.k, s.u); return (x > 0.47 && x < 0.53) || `the share is $${pct(x)}$.`; },
      why: 'For large $x$ the share $\\tfrac12$ belongs to $1-\\log u=\\tfrac12$, so to $u=\\sqrt e\\approx1.65$. So about half of all numbers up to $x$ have a prime factor above $x^{0.6}$.',
      hint: 'A smaller $u$ allows larger primes.',
    },
    {
      goal: 'Get a share below $1\\%$.',
      check: (s) => smoothShare(s.k, s.u) < 0.01 || `the share is $${pct(smoothShare(s.k, s.u))}$.`,
      why: 'Numbers with only small prime factors are rare. Dickman’s function falls faster than each power $e^{-cu}$.',
      hint: 'Take a large $u$, and also a large $x$.',
    },
    {
      goal: 'Get the share $0$.',
      impossible: true,
      check: (s) => `there are still $${Math.round(smoothShare(s.k, s.u) * 10 ** s.k)}$ such numbers.`,
      why: 'The powers $1,2,4,8,\\dots$ have at most the prime factor $2$. For $x\\ge2^u$ it is allowed. For each fixed $u$ the share even tends to a positive number, $\\rho(u)$.',
    },
  ],
  digits: [
    {
      goal: 'Choose $b$ so that each power begins with the digit $1$.',
      check: (s) => digits(s)[0] === 1 || `$${pct(digits(s)[0])}$ of them do.`,
      why: 'These are the powers of $10$. Here $\\log_{10}b$ is rational, and the powers are not spread out.',
      hint: 'We write numbers in the decimal system.',
    },
    {
      goal: 'Get a distance from the law below $0.005$.',
      check: (s) => miss(s) < 0.005 || `the largest distance is $${miss(s).toFixed(3)}$.`,
      why: 'If $\\log_{10}b$ is irrational, then its multiples are spread evenly modulo $1$. This is Weyl’s theorem, and the law of the first digits follows.',
      hint: 'Take many powers.',
    },
    {
      goal: 'With $1000$ powers, let the digit $9$ come at least as often as $1$.',
      impossible: true,
      check: (s) => (s.m !== COUNTS.length - 1 ? 'these are not $1000$ powers.' : `$1$ comes $${Math.round(1000 * digits(s)[0])}$ times, and $9$ comes $${Math.round(1000 * digits(s)[8])}$ times.`),
      why: 'Either $b$ is a power of $10$, and only the digit $1$ comes. Or $\\log_{10}b$ is irrational, and in the long run $1$ has the share $\\log_{10}2\\approx30\\%$, but $9$ only $\\log_{10}\\tfrac{10}9\\approx5\\%$.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, strokes, px } = fig;
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** Bars that stand on the axis. @param {string} id @param {V[]} tops @param {string} color */
  const bars = (id, tops, color) => { const u = px(0, [1, 0])[0] - px(0, [0, 0])[0]; strokes.push({ id, chart: 0, css: `stroke:none;fill:var(--${color})`, d: tops.filter(([, y]) => y > 0).map(([x, y]) => { const [a, b] = px(0, [x, y]), c = px(0, [x, 0])[1]; return `M${(a - 0.32 * u).toFixed(1)},${c.toFixed(1)}L${(a - 0.32 * u).toFixed(1)},${b.toFixed(1)}L${(a + 0.32 * u).toFixed(1)},${b.toFixed(1)}L${(a + 0.32 * u).toFixed(1)},${c.toFixed(1)}Z`; }).join('') }); };
  if (mode === 'sight') {
    const [yes, no] = pairs(s), c = Math.min(8, 0.62 * (px(0, [1, 0])[0] - px(0, [0, 0])[0]));
    dots('hidden', no, 'line', c); dots('seen', yes, 'yellow', c);
  } else if (mode === 'factors') {
    const L = level(s.k), h = histogram(s.k), w0 = inside(s);
    bars('in', h.map((y, j) => [j, w0[j] ? y : 0]), 'yellow'); bars('out', h.map((y, j) => [j, w0[j] ? 0 : y]), 'blue');
    curve('bell', 0, Array.from({ length: 185 }, (_, i) => { const x = -0.6 + i / 20; return /** @type {V} */ ([x, Math.exp(-((x - L) ** 2) / (2 * L)) / Math.sqrt(2 * Math.PI * L)]); }), 'stroke:var(--green);stroke-width:2.4', false);
  } else if (mode === 'smooth') {
    const us = Array.from({ length: 401 }, (_, i) => 1 + i / 100);
    curve('rho', 0, us.map((u) => /** @type {V} */ ([u, rho(u)])), 'stroke:var(--blue);stroke-width:2.4;stroke-dasharray:6 5', false);
    curve('count', 0, us.map((u) => /** @type {V} */ ([u, smoothShare(s.k, u)])), 'stroke:var(--yellow);stroke-width:2.4', false);
    dots('here', [[s.u, smoothShare(s.k, s.u)]], 'pink', 12);
  } else {
    bars('share', digits(s).map((y, i) => [i + 1, y]), 'yellow'); dots('law', LAW.map((y, i) => [i + 1, y]), 'pink', 10);
  }
  return fig.finish();
}
