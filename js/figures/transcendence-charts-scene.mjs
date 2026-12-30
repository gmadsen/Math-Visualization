// ABOUTME: The charts of the transcendence page as data: two modes (rate, trap), each with its mathematics, its goals, its
// ABOUTME: readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (transcendence-charts.mjs) uses the same call. Unit tests:
// scripts/test-transcendence-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'rate' | 'trap'} Mode */
/**
 * @typedef {object} State
 * @property {number} m  rate: the exponent, the slope of the line
 * @property {number} p @property {number} n  trap: the prime, and the degree of the polynomial
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** rate: for an approximation a/q, log10 q and −log10 of its distance. The convergents of √2 with q > 1: a² − 2q² = ±1, so the distance is 1/(q²(√2 + a/q)). @type {V[]} */
export const ROOT = (() => {
  const out = /** @type {V[]} */ ([]);
  for (let a = 3, q = 2; Math.log10(q) < 25.5; [a, q] = [a + 2 * q, a + q]) out.push([Math.log10(q), 2 * Math.log10(q) + Math.log10(Math.SQRT2 + a / q)]);
  return out;
})();
const factorial = (/** @type {number} */ n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
/** The first n terms of Liouville's number: q = 10^(n!), and the distance is a little more than 10^(−(n+1)!). @type {V[]} */
export const LIOUVILLE = [1, 2, 3, 4].map((n) => [factorial(n), factorial(n + 1) - Math.log10(1 + 10 ** (factorial(n + 1) - factorial(n + 2)))]);
/** How many of the points lie above the line of slope m through 0. @param {V[]} pts @param {number} m */
export const above = (pts, m) => pts.filter(([x, y]) => y > m * x).length;

export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
export const SIZE = 4;
/** trap: the largest values of |x(x−1)…(x−n)| and of |(x−1)…(x−n)| for 0 ≤ x ≤ n. @type {{ M: number, K: number }[]} */
const TOPS = [1, 2, 3, 4].map((n) => {
  let M = 0, K = 0;
  for (let i = 0; i <= 4000; i++) { const x = (n * i) / 4000; let t = 1; for (let j = 1; j <= n; j++) t *= Math.abs(x - j); K = Math.max(K, t); M = Math.max(M, x * t); }
  return { M, K };
});
/** log10 of the upper bound for |N| with the prime p, if a polynomial of degree n with coefficients of size at most 4 has the root e. @param {number} n @param {number} p */
export function bound(n, p) {
  let s = 0, f = 0;
  for (let k = 1; k <= n; k++) s += SIZE * k * Math.exp(k);
  for (let i = 2; i < p; i++) f += Math.log10(i);
  return Math.log10(s * TOPS[n - 1].K) + (p - 1) * Math.log10(TOPS[n - 1].M) - f;
}
/** The prime is large enough for N ≠ 0, and the bound is below 1. @param {number} n @param {number} p */
export const closes = (n, p) => p > Math.max(n, SIZE) && bound(n, p) < 0;
/** @param {number} n */
export const first = (n) => PRIMES.find((p) => closes(n, p)) ?? NaN;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  rate: [{ x: [0, 26], y: [0, 130], title: 'digits of q across, digits that agree up', every: { x: 5, y: 20 } }],
  trap: [{ x: [0, 30], y: [-12, 6], title: 'prime p across, power of 10 that bounds |N| up', every: { x: 5, y: 3 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  rate: [{ id: 'm', name: 'line', chart: 0 }, { id: 'n-root', chart: 0, bare: true }, { id: 'n-liou', chart: 0, bare: true }],
  trap: [{ id: 'p', name: 'p', chart: 0 }, { id: 'n-one', chart: 0, bare: true }],
};
/** @type {Partial<Record<Mode, { key: 'n', label: string, min: number, max: number, step: number }>>} */
export const SLIDER = { trap: { key: 'n', label: 'degree $n$', min: 1, max: 4, step: 1 } };
/** @returns {State} */
export const opening = () => ({ m: 3.5, p: 5, n: 3 });
const HANDLE = 20;
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export const moved = (mode, s, id, z) => (mode === 'rate' ? { ...s, m: +Math.min(6, Math.max(1, z[1] / HANDLE)).toFixed(1) } : { ...s, p: PRIMES.reduce((a, b) => (Math.abs(b - z[0]) < Math.abs(a - z[0]) ? b : a)) });
/** The state after `by` steps to the right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  const t = by + up;
  return mode === 'rate' ? moved(mode, s, id, [0, HANDLE * (s.m + t / 10)]) : { ...s, p: PRIMES[Math.min(PRIMES.length - 1, Math.max(0, PRIMES.indexOf(s.p) + Math.sign(t)))] };
}

/** @param {number} v */
const ten = (v) => (v > -3 && v < 4 ? (10 ** v).toPrecision(2).replace(/e\+?(.*)/, '\\cdot10^{$1}') : `10^{${v.toFixed(1)}}`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'rate') return `Exponent $\\mu=${s.m}$. Above the line: $${above(ROOT, s.m)}$ of the $${ROOT.length}$ fractions for $\\sqrt2$, and $${above(LIOUVILLE, s.m)}$ of the $4$ for $L$.`;
  return `$n=${s.n}$, $p=${s.p}$: $|N|\\lt ${ten(bound(s.n, s.p))}$. ${s.p <= Math.max(s.n, SIZE) ? 'But this $p$ is too small: $N$ could be $0$.' : closes(s.n, s.p) ? 'And $|N|\\ge1$: a contradiction.' : 'And $|N|\\ge1$: no contradiction yet.'}`;
}
/** @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'rate' ? `exponent ${s.m}. Up and down arrow keys turn the line.` : `prime ${s.p}, the bound is 10 to the power ${bound(s.n, s.p).toFixed(1)}. Left and right arrow keys go to the next prime.`);

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  rate: [
    {
      goal: 'Find the greatest exponent $\\mu$, to one decimal, for which all fractions shown for $\\sqrt2$ lie above the line.',
      check: ({ m }) => m === 2 || (m < 2 ? 'a larger exponent works too.' : `$${ROOT.length - above(ROOT, m)}$ of them lie on or below the line.`),
      why: 'The good fractions for $\\sqrt2$ satisfy $\\big|\\sqrt2-\\frac aq\\big|\\lt \\frac1{q^2}$. For each exponent greater than $2$ only finitely many are left above the line.',
      hint: 'Look at the far end of the row of points.',
    },
    {
      goal: 'Choose $\\mu$ so that at most two fractions for $\\sqrt2$ lie above the line, and at least three for $L$.',
      check: ({ m }) => { const a = above(ROOT, m), b = above(LIOUVILLE, m); return (a <= 2 && b >= 3) || `$${a}$ for $\\sqrt2$ and $${b}$ for $L$ lie above it.`; },
      why: 'This is the difference that Liouville used. The fractions for $L$ get better and better exponents, those for $\\sqrt2$ do not.',
      hint: 'Try an exponent between $2$ and $3$.',
    },
    {
      goal: 'Find an exponent for which only finitely many of the fractions for $L$ lie above the line, when the row goes on for ever.',
      impossible: true,
      check: ({ m }) => `from $n=${Math.max(1, Math.floor(m))}$ on, all of them lie above it.`,
      why: 'The first $n$ terms of $L$ give a fraction with an exponent close to $n+1$. So every exponent is passed. An algebraic number of degree $d$ allows this only up to $d$, so $L$ is transcendental.',
    },
  ],
  trap: [
    {
      goal: 'Let $n=3$. Find the smallest prime that gives a contradiction.',
      check: ({ n, p }) => (n !== 3 ? '$n$ is not $3$.' : p === first(3) || (p < first(3) ? 'the bound is not below $1$.' : 'a smaller prime works too.')),
      why: 'With $p=11$ the bound is below $1$, and $N$ is an integer different from $0$. So no polynomial of degree $3$ with coefficients between $-4$ and $4$ has the root $e$.',
      hint: 'The point must lie below the line $|N|=1$.',
    },
    {
      goal: 'Find a prime that gives a contradiction for $n=4$.',
      check: ({ n, p }) => (n !== 4 ? '$n$ is not $4$.' : closes(n, p) || 'the bound is not below $1$.'),
      why: 'At first the bound grows with $p$, because it contains a power. But then the factorial $(p-1)!$ wins.',
      hint: 'Go further to the right.',
    },
    {
      goal: 'Choose a degree for which no prime gives a contradiction.',
      impossible: true,
      check: ({ n }) => `for $n=${n}$ the prime $${first(n)}$ does.`,
      why: 'For each degree and each size of the coefficients, the bound is $C\\cdot\\frac{M^{p-1}}{(p-1)!}$ with fixed numbers $C$ and $M$. The factorial grows faster than any power. So there is always a prime that works, and $e$ is transcendental.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const DOT = 'stroke-width:7;stroke-linecap:round';
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig;
  const dot = (/** @type {string} */ id, /** @type {V} */ z, /** @type {string} */ color, clear = true) => curve(id, 0, [z, [z[0] + 0.02, z[1]]], `stroke:${color};${DOT}`, clear);
  if (mode === 'rate') {
    const end = Math.min(26, 130 / s.m);
    curve('line', 0, [[0, 0], [end, s.m * end]], 'stroke:var(--yellow);stroke-width:2.5');
    ROOT.forEach((z, i) => dot(`r${i}`, z, z[1] > s.m * z[0] ? 'var(--blue)' : 'color-mix(in srgb, var(--blue) 45%, var(--panel))'));
    LIOUVILLE.forEach((z, i) => dot(`l${i}`, z, z[1] > s.m * z[0] ? 'var(--pink)' : 'color-mix(in srgb, var(--pink) 45%, var(--panel))'));
    dot('k-root', [0.8, 122], 'var(--blue)', false); dot('k-liou', [0.8, 104], 'var(--pink)', false);
    mark('n-root', 'fractions for √2', 'blue', 0, [[0.9, 122]], 'right');
    mark('n-liou', 'fractions for L', 'pink', 0, [[0.9, 104]], 'right');
    mark('m', 'line', 'yellow', 0, [[HANDLE, s.m * HANDLE]]);
  } else {
    const at = (/** @type {number} */ p) => /** @type {V} */ ([p, Math.max(-12, bound(s.n, p))]), inside = PRIMES.filter((p) => bound(s.n, p) > -12);
    curve('one', 0, [[0, 0], [30, 0]], 'stroke:var(--green);stroke-width:2');
    curve('way', 0, inside.map(at), 'stroke:color-mix(in srgb, var(--blue) 60%, var(--panel));stroke-width:1.5');
    PRIMES.forEach((p) => dot(`p${p}`, at(p), inside.includes(p) ? 'var(--blue)' : 'transparent', inside.includes(p)));
    mark('n-one', '|N| = 1', 'green', 0, [[23.5, 0.8]], 'right');
    mark('p', `p = ${s.p}`, 'yellow', 0, [at(s.p)]);
  }
  return fig.finish();
}

/** The point under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
