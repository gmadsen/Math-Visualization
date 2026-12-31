// ABOUTME: The charts of the page on difference and functional equations as data: four modes (roots, gamma, lyness, additive),
// ABOUTME: each with its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (recursion-charts.mjs) uses the same call. Unit tests:
// scripts/test-recursion-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'roots' | 'gamma' | 'lyness' | 'additive'} Mode */
/**
 * @typedef {object} State
 * @property {number} p  roots: the factor of the last term
 * @property {number} q  roots: the factor of the term before it
 * @property {number} c  gamma: the strength of the wave
 * @property {number} k  gamma: the number of waves in each unit
 * @property {number} a  lyness: the number a
 * @property {number} s  lyness: the first two terms
 * @property {number} v  additive: which value the root of 2 gets, as a place in VALUES
 * @property {number} n  additive: the largest whole numbers used
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

export const TERMS = 20;
/** The first terms of a(n+2) = p a(n+1) + q a(n) with 1, 1 at the start. @param {State} s @param {number} [n] */
export function terms({ p, q }, n = TERMS) { const a = [1, 1]; while (a.length <= n) a.push(p * a[a.length - 1] + q * a[a.length - 2]); return a; }
/** The two solutions of x² = px + q as points of the plane. @param {State} s @returns {[V, V]} */
export function roots({ p, q }) { const d = p * p + 4 * q, r = Math.sqrt(Math.abs(d)) / 2; return d >= 0 ? [[p / 2 + r, 0], [p / 2 - r, 0]] : [[p / 2, r], [p / 2, -r]]; }
/** The larger modulus. @param {State} s */
export const size = (s) => Math.max(...roots(s).map(([x, y]) => Math.hypot(x, y)));
/** The smallest number of steps after which the sequence repeats, up to 12, or 0. @param {State} s */
export function period(s) { const a = terms(s, 24); for (let m = 1; m <= 12; m++) if (a.slice(0, 12).every((v, i) => Math.abs(v - a[i + m]) < 1e-9)) return m; return 0; }

/** The gamma function for x > 0, from Stirling's series at x + 8. @param {number} x */
export function gammaOf(x) { let d = 1, z = x; while (z < x + 8) { d *= z; z += 1; } return Math.exp((z - 0.5) * Math.log(z) - z + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * z) - 1 / (360 * z ** 3) + 1 / (1260 * z ** 5)) / d; }
/** The factor by which the solution of the state differs from the gamma function. @param {State} s @param {number} x */
export const wave = ({ c, k }, x) => Math.exp(c * Math.sin(2 * Math.PI * k * x));

/** The terms of x(n+2) = (a + x(n+1)) / x(n). @param {State} s @param {number} [n] */
export function lyness({ a, s }, n = 60) { const x = [s, s]; while (x.length <= n) x.push((a + x[x.length - 1]) / x[x.length - 2]); return x; }
/** The number that stays the same along the orbit. @param {number} a @param {number} x @param {number} y */
export const invariant = (a, x, y) => ((1 + x) * (1 + y) * (a + x + y)) / (x * y);
/** The point that does not move. @param {number} a */
export const fixed = (a) => (1 + Math.sqrt(1 + 4 * a)) / 2;
/** The curve on which the invariant has its value at the start, as points around the fixed point. @param {State} s @returns {V[]} */
export function level({ a, s }) {
  const c = fixed(a), v = invariant(a, s, s); if (Math.abs(s - c) < 1e-9) return [];
  return Array.from({ length: 181 }, (_, j) => {
    const u = [Math.cos((j * Math.PI) / 90), Math.sin((j * Math.PI) / 90)]; let lo = 0, hi = Math.min(...u.map((w) => (w < 0 ? -c / w : 40)));
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, x = c + m * u[0], y = c + m * u[1]; if (x > 0 && y > 0 && invariant(a, x, y) < v) lo = m; else hi = m; }
    return /** @type {V} */ ([c + lo * u[0], c + lo * u[1]]);
  });
}

/** What the root of 2 can be sent to: the number and its name. @type {[number, string, string][]} */
export const VALUES = [[-1, '−1', '-1'], [0, '0', '0'], [1, '1', '1'], [Math.SQRT2, '√2', '\\sqrt2'], [2, '2', '2']];
export const TOP = 6, NEAR = 0.1;
/** The points (m + n√2, m + n·value) with −1 ≤ x ≤ 1. @param {State} s @returns {V[]} */
export function graph({ v, n: most }) {
  /** @type {V[]} */ const out = []; for (let m = -most; m <= most; m++) for (let n = -most; n <= most; n++) { const x = m + n * Math.SQRT2; if (Math.abs(x) <= 1) out.push([x, m + n * VALUES[v][0]]); } return out; }
/** The largest value on the short interval around 0. @param {State} s */
export const peak = (s) => Math.max(...graph(s).filter(([x]) => Math.abs(x) < NEAR).map(([, y]) => Math.abs(y)));

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  roots: [{ x: [-0.5, TERMS + 0.5], y: [-6, 6], title: 'the terms', every: { x: 5, y: 2 } }, { square: true, x: [-2.6, 2.6], y: [-2.6, 2.6], title: 'the two roots', every: { x: 1, y: 1 } }],
  gamma: [{ x: [0, 4.4], y: [0, 10], title: 'f in yellow, Γ dashed', every: { x: 1, y: 2 } }],
  lyness: [{ square: true, x: [0, 14], y: [0, 14], title: 'each term and the next', every: { x: 2, y: 2 } }],
  additive: [{ x: [-1.04, 1.04], y: [-TOP - 0.2, TOP + 0.2], title: 'points of the graph of f', every: { x: 0.5, y: 2 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'lyness' ? [440, 340] : [640, 290]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { roots: [], gamma: [], lyness: [], additive: [] };
/** @typedef {{ key: keyof State, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  roots: [{ key: 'p', label: '$p$', min: -2, max: 2, step: 0.25, digits: 2 }, { key: 'q', label: '$q$', min: -1, max: 1, step: 0.25, digits: 2 }],
  gamma: [{ key: 'c', label: '$c$', min: -1, max: 1, step: 0.1, digits: 1 }, { key: 'k', label: '$k$', min: 1, max: 3, step: 1, digits: 0 }],
  lyness: [{ key: 'a', label: '$a$', min: 0, max: 2, step: 0.25, digits: 2 }, { key: 's', label: 'start', min: 1, max: 3, step: 0.25, digits: 2 }],
  additive: [{ key: 'v', label: '$f(\\sqrt2)$', min: 0, max: VALUES.length - 1, step: 1, digits: 0 }, { key: 'n', label: '$N$', min: 2, max: 24, step: 2, digits: 0 }],
};
/** What stands beside a slider. @param {keyof State} key @param {number} v */
export const shown = (key, v) => (key === 'v' ? VALUES[v][1] : v.toFixed(Object.values(SLIDERS).flat().find((x) => x.key === key)?.digits ?? 0));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ p: 1, q: 1, c: 0.4, k: 1, a: 0.5, s: 3, v: 2, n: 6 });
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
/** A number with at most two digits after the point. @param {number} v */
const num = (v) => String(+v.toFixed(2)).replace(/^-0$/, '0');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'roots') { const r = roots(s), z = r[0][1] ? `${num(r[0][0])}\\pm${num(r[0][1])}\\,i` : `${num(r[0][0])},\\ ${num(r[1][0])}`; return `The terms begin with $${terms(s, 7).map(num).join(',\\ ')}$. The roots are $${z}$, and the larger modulus is $${num(size(s))}$.`; }
  if (mode === 'gamma') return `$f(1)=1,\\ f(2)=1,\\ f(3)=2,\\ f(4)=6$. Between the whole numbers: $f(\\tfrac54)=${num(gammaOf(1.25) * wave(s, 1.25))}$, and $\\Gamma(\\tfrac54)=${num(gammaOf(1.25))}$.`;
  if (mode === 'lyness') { const x = lyness(s, 7); return `The terms begin with $${x.map(num).join(',\\ ')}$. The largest of $60$ terms is $${num(Math.max(...lyness(s)))}$.`; }
  return `$f(m+n\\sqrt2)=${s.v === 1 ? 'm' : `m${s.v === 0 ? '-n' : `+${s.v === 2 ? '' : VALUES[s.v][2]}n`}`}$ for $|m|,|n|\\le${s.n}$. For $|x|\\lt0.1$ the largest $|f(x)|$ is $${num(peak(s))}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  roots: [
    {
      goal: 'Make a sequence that repeats after exactly $6$ steps.',
      check: (s) => period(s) === 6 || (period(s) ? `it repeats after $${period(s)}$ ${period(s) === 1 ? 'step' : 'steps'}.` : 'it does not repeat, at least not within $12$ steps.'),
      why: 'The roots are $\\tfrac12\\pm\\tfrac{\\sqrt3}2i$. They lie on the circle, and their sixth power is $1$.',
      hint: 'Both roots must lie on the circle. For complex roots the product of the two is $-q$.',
    },
    {
      goal: 'Make a sequence that tends to $0$ and changes its sign again and again.',
      check: (s) => { const a = terms(s, 200), late = a.slice(20, 60).filter((v) => v !== 0); if (size(s) >= 1 - 1e-9) return 'it does not tend to $0$.'; return late.some((v, i) => i && v * late[i - 1] < 0) || 'its later terms do not change their sign.'; },
      why: 'Both roots lie inside the circle, so the powers become small. The root with the largest modulus is not positive, and so the sign changes.',
      hint: 'Put both roots inside the circle, away from the positive axis.',
    },
    {
      goal: 'Put both roots inside the circle and make a sequence that grows without a bound.',
      impossible: true,
      check: (s) => (size(s) >= 1 - 1e-9 ? 'not both roots are inside the circle.' : 'both roots are inside, and the terms tend to $0$.'),
      why: 'Each term is a sum of powers of the roots, perhaps with a factor $n$. If both roots have a modulus below $1$, all this tends to $0$. The terms can grow for a while, but not for ever.',
    },
  ],
  gamma: [
    {
      goal: 'Find the only solution here for which $\\log f$ is convex.',
      check: (s) => s.c === 0 || 'somewhere $\\log f$ bends downwards.',
      why: 'This is the gamma function. Bohr and Mollerup proved that no other solution with $f(1)=1$ has this property.',
      hint: 'A wave always bends up and down.',
    },
    {
      goal: 'Make $f(\\tfrac54)$ smaller than half of $\\Gamma(\\tfrac54)$.',
      check: (s) => wave(s, 1.25) < 0.5 || `the quotient is $${num(wave(s, 1.25))}$.`,
      why: 'Between the whole numbers a solution is almost free. The equation only ties $f(x+1)$ to $f(x)$.',
      hint: 'At $\\tfrac54$ the wave must go down. Look at the sign of $c$.',
    },
    {
      goal: 'Make $f(4)$ different from $6$.',
      impossible: true,
      check: () => 'it is still $6$.',
      why: 'From $f(1)=1$ the equation gives $f(2)=1$, $f(3)=2$ and $f(4)=6$. At the whole numbers there is no freedom.',
    },
  ],
  lyness: [
    {
      goal: 'Find an $a$ for which the orbit has exactly five points.',
      check: (s) => (s.a === 1 ? true : Math.abs(s.s - fixed(s.a)) < 1e-9 ? 'this orbit has only one point.' : s.a === 0 ? 'this orbit has six points.' : 'this orbit has more points.'),
      why: 'For $a=1$ each orbit repeats after five steps, whatever the start is. Already Gauss knew this.',
      hint: 'Try the whole numbers.',
    },
    {
      goal: 'Find an orbit that does not move at all.',
      check: (s) => Math.abs(s.s - fixed(s.a)) < 1e-9 || 'the point moves.',
      why: 'The point $(x,x)$ stays where it is exactly if $x^2=x+a$.',
      hint: 'Solve $x=\\tfrac{a+x}x$, for example for $a=2$.',
    },
    {
      goal: 'Make an orbit that runs away to infinity.',
      impossible: true,
      check: (s) => `the largest of $60$ terms is $${num(Math.max(...lyness(s)))}$.`,
      why: 'Each orbit stays on one closed curve, because a certain number does not change. The text below the figure gives it.',
    },
  ],
  additive: [
    {
      goal: 'Put all points of the graph on one line.',
      check: (s) => s.v === 3 || 'the points do not lie on one line.',
      why: 'For $f(\\sqrt2)=\\sqrt2$ we get $f(x)=x$. Each continuous solution is a line through $0$.',
      hint: 'The points $(1,1)$ and $(\\sqrt2,f(\\sqrt2))$ must lie on one line through $0$.',
    },
    {
      goal: 'Show a point with $|x|\\lt0.1$ and $|f(x)|\\gt4$.',
      check: (s) => graph(s).some(([x, y]) => Math.abs(x) < NEAR && Math.abs(y) > 4 && Math.abs(y) <= TOP) || (peak(s) > TOP ? 'there are such points, but only outside the frame.' : 'there is none among these points.'),
      why: 'There are numbers $m+n\\sqrt2$ very close to $0$ with large $m$ and $n$. There $f$ can have a large value.',
      hint: 'Use larger whole numbers.',
    },
    {
      goal: 'Choose $f(\\sqrt2)\\ne\\sqrt2$ and keep $f$ bounded near $0$, for all $m$ and $n$.',
      impossible: true,
      check: (s) => (s.v === 3 ? 'here $f(\\sqrt2)=\\sqrt2$.' : 'with larger $N$ the values near $0$ grow.'),
      why: 'If $x$ is small and $f(x)\\ne x$, then for the multiples $jx$ the difference $f(jx)-jx$ is $j$ times as large. An additive function that is bounded on an interval is a line.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
/** The part of a segment with y between two bounds. @param {V} a @param {V} b @param {number} lo @param {number} hi @returns {[V, V] | null} */
function between(a, b, lo, hi) {
  let t0 = 0, t1 = 1; const d = b[1] - a[1];
  for (const [e, s] of [[lo - a[1], 1], [hi - a[1], -1]]) { if (d === 0) { if (e * s > 0) return null; } else if (d * s > 0) t0 = Math.max(t0, e / d); else t1 = Math.min(t1, e / d); }
  const at = (/** @type {number} */ t) => /** @type {V} */ ([a[0] + t * (b[0] - a[0]), a[1] + t * d]);
  return t0 <= t1 ? [at(t0), at(t1)] : null;
}
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, strokes, px } = fig;
  /** Round spots. @param {string} id @param {number} c @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, c, at, color, size) => strokes.push({ id, chart: c, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(c, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** Separate segments. @param {string} id @param {number} c @param {[V, V][]} list @param {string} css */
  const pieces = (id, c, list, css) => strokes.push({ id, chart: c, css, d: list.map(([a, b]) => { const [p, q] = [px(c, a), px(c, b)]; return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  const [lo, hi] = CHARTS[mode][0].y;
  if (mode === 'roots') {
    const a = terms(s).map((y, n) => /** @type {V} */ ([n, y])), cut = a.slice(1).map((z, i) => between(a[i], z, lo, hi)).filter((z) => z !== null);
    curve('zero', 0, [[-0.5, 0], [TERMS + 0.5, 0]], 'stroke:var(--mute);stroke-width:1.2', false);
    pieces('path', 0, cut, 'stroke:var(--blue);stroke-width:1.8'); dots('terms', 0, a.filter(([, y]) => y >= lo + 0.2 && y <= hi - 0.2), 'yellow', 8);
    curve('circle', 1, Array.from({ length: 121 }, (_, j) => /** @type {V} */ ([Math.cos((j * Math.PI) / 60), Math.sin((j * Math.PI) / 60)])), 'stroke:var(--mute);stroke-width:1.8', false); dots('roots', 1, roots(s), 'pink', 12);
  } else if (mode === 'gamma') {
    const xs = Array.from({ length: 431 }, (_, j) => 0.1 + j / 100), line = (/** @type {(x: number) => number} */ f) => { const z = xs.map((x) => /** @type {V} */ ([x, f(x)])); return z.slice(1).map((b, i) => between(z[i], b, lo, hi)).filter((x) => x !== null); };
    pieces('solution', 0, line((x) => gammaOf(x) * wave(s, x)), 'stroke:var(--yellow);stroke-width:3;stroke-linecap:round');
    curve('gamma', 0, xs.map((x) => /** @type {V} */ ([x, gammaOf(x)])).filter(([, y]) => y <= hi), 'stroke:var(--blue);stroke-width:2;stroke-dasharray:6 5', false);
    dots('fixed', 0, [[1, 1], [2, 1], [3, 2], [4, 6]], 'green', 12);
  } else if (mode === 'lyness') {
    const x = lyness(s), z = x.slice(1).map((y, i) => /** @type {V} */ ([x[i], y]));
    curve('level', 0, level(s), 'stroke:var(--blue);stroke-width:2', false); pieces('steps', 0, z.slice(1, 6).map((b, i) => [z[i], b]), 'stroke:var(--mute);stroke-width:1.4;stroke-dasharray:4 4');
    dots('orbit', 0, z, 'yellow', 7); dots('start', 0, [z[0]], 'pink', 12);
  } else {
    pieces('strip', 0, [[[-NEAR, lo], [-NEAR, hi]], [[NEAR, lo], [NEAR, hi]]], 'stroke:var(--mute);stroke-width:1.6;stroke-dasharray:5 5');
    dots('points', 0, graph(s).filter(([, y]) => Math.abs(y) <= TOP), 'yellow', 7);
  }
  return fig.finish();
}
