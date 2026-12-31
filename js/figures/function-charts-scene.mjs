// ABOUTME: The charts of the page on special functions as data: five modes (gamma, product, nodes, multipole, bessel), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (function-charts.mjs) uses the same call. Unit tests:
// scripts/test-function-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'gamma' | 'product' | 'nodes' | 'multipole' | 'bessel'} Mode */
/**
 * @typedef {object} State
 * @property {number} s  gamma: the strength of the added wave
 * @property {number} m  product: the first degree
 * @property {number} n  product: the second degree; bessel: the order
 * @property {number} k  nodes: the power that is integrated
 * @property {number} a  nodes: the first node
 * @property {number} b  nodes: the second node
 * @property {number} t  multipole: the distance of the source
 * @property {number} l  multipole: the last term
 * @property {number} x  bessel: the point at which one compares
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
/** The Gamma function for x ≥ 1/2. @param {number} x */
export function gamma(x) {
  const y = x - 1, t = y + 7.5;
  return Math.sqrt(2 * Math.PI) * t ** (y + 0.5) * Math.exp(-t) * LANCZOS.reduce((v, c, i) => (i ? v + c / (y + i) : c), 0);
}
/** Another solution of f(1) = 1, f(x+1) = x·f(x). @param {number} s @param {number} x */
export const rival = (s, x) => gamma(x) * (1 + s * Math.sin(2 * Math.PI * x));
/** The second derivative of the logarithm of the rival, up to rounding. @param {number} s @param {number} x */
export function bend(s, x) {
  const h = 1e-3, L = (/** @type {number} */ u) => Math.log(rival(s, u));
  return (L(x + h) - 2 * L(x) + L(x - h)) / (h * h);
}

/** The Legendre polynomial Pₙ(x), by its recurrence. @param {number} n @param {number} x */
export function legendre(n, x) {
  let p = 1, q = x;
  if (n === 0) return 1;
  for (let k = 1; k < n; k++) [p, q] = [q, ((2 * k + 1) * x * q - k * p) / (k + 1)];
  return q;
}
/** The integral of Pₘ·Pₙ over [−1, 1]. @param {number} m @param {number} n */
export const area = (m, n) => (m === n ? 2 / (2 * n + 1) : 0);

/** The weights of the rule with the nodes a and b that is exact for straight lines. @param {number} a @param {number} b @returns {V} */
export const weights = (a, b) => [(-2 * b) / (a - b), (2 * a) / (a - b)];
/** What the rule gives for xᵏ minus the true integral. @param {number} a @param {number} b @param {number} k */
export function miss(a, b, k) {
  const [u, v] = weights(a, b);
  return u * a ** k + v * b ** k - (k % 2 ? 0 : 2 / (k + 1));
}

/** One over the distance to a source at the distance t, seen from the unit sphere under an angle with cosine x. @param {number} t @param {number} x */
export const potential = (t, x) => 1 / Math.sqrt(1 - 2 * x * t + t * t);
/** The sum of Pₖ(x)·tᵏ up to k = l. @param {number} l @param {number} t @param {number} x */
export function multipole(l, t, x) { let v = 0; for (let k = 0; k <= l; k++) v += legendre(k, x) * t ** k; return v; }
/** The largest difference between the two for x in [−1, 1]. @param {number} l @param {number} t */
export function worst(l, t) { let v = 0; for (let i = 0; i <= 100; i++) v = Math.max(v, Math.abs(multipole(l, t, -1 + i / 50) - potential(t, -1 + i / 50))); return v; }

/** The Bessel function Jₙ(x), as the mean of cos(nθ − x sin θ). @param {number} n @param {number} x */
export function bessel(n, x) { let v = 0; for (let i = 0; i < 64; i++) { const u = (2 * Math.PI * i) / 64; v += Math.cos(n * u - x * Math.sin(u)); } return v / 64; }
/** What Jₙ looks like far out. @param {number} n @param {number} x */
export const far = (n, x) => Math.sqrt(2 / (Math.PI * x)) * Math.cos(x - (n * Math.PI) / 2 - Math.PI / 4);

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  gamma: [{ x: [0.5, 4.1], y: [0, 9], title: 'x across, f(x) up', every: { x: 1, y: 1 } }],
  product: [{ x: [-1, 1], y: [-1.1, 1.1], title: 'x across, the product up', every: { x: 0.5, y: 0.5 } }],
  nodes: [{ x: [-1, 1], y: [-1.3, 1.6], title: 'x across, y up', every: { x: 0.5, y: 0.5 } }],
  multipole: [{ x: [-1, 1], y: [-1, 12], title: 'cosine of the angle across, potential up', every: { x: 0.5, y: 2 } }],
  bessel: [{ x: [0, 20], y: [-1.1, 1.3], title: 'x across, y up', every: { x: 5, y: 0.5 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
const bare = (/** @type {string} */ id) => ({ id, chart: 0, bare: true });
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  gamma: [],
  product: [],
  nodes: [{ id: 'a', name: 'a', chart: 0 }, { id: 'b', name: 'b', chart: 0 }, bare('n-f'), bare('n-l')],
  multipole: [bare('n-v'), bare('n-s')],
  bessel: [{ id: 'x', name: 'x', chart: 0 }, bare('n-j'), bare('n-c')],
};
/** @typedef {{ key: 's' | 'm' | 'n' | 'k' | 't' | 'l', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  gamma: [{ key: 's', label: 'wave $s$', min: -0.8, max: 0.8, step: 0.1, digits: 1 }],
  product: [{ key: 'm', label: 'degree $m$', min: 0, max: 6, step: 1, digits: 0 }, { key: 'n', label: 'degree $n$', min: 0, max: 6, step: 1, digits: 0 }],
  nodes: [{ key: 'k', label: 'power $k$', min: 1, max: 4, step: 1, digits: 0 }],
  multipole: [{ key: 't', label: 'distance $t$', min: 0, max: 1.3, step: 0.1, digits: 1 }, { key: 'l', label: 'last term $L$', min: 0, max: 8, step: 1, digits: 0 }],
  bessel: [{ key: 'n', label: 'order $n$', min: 0, max: 6, step: 1, digits: 0 }],
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ s: 0.2, m: 1, n: mode === 'bessel' ? 0 : 2, k: 2, a: -0.8, b: 0.3, t: 0.5, l: 1, x: 1 });

const GAP = 0.1;
const snap = (/** @type {number} */ d, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => +(d * Math.round(Math.min(b, Math.max(a, x)) / d)).toFixed(2) + 0;
/** The state after the reader took point `id` to z. The two nodes keep their order and a small distance. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'bessel') return { ...s, x: snap(0.1, 0.2, 20, z[0]) };
  return id === 'a' ? { ...s, a: snap(0.02, -1, s.b - GAP, z[0]) } : { ...s, b: snap(0.02, s.a + GAP, 1, z[0]) };
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export const nudged = (mode, s, id, by, up) => moved(mode, s, id, [mode === 'bessel' ? s.x + 0.1 * (by + up) : s[id === 'a' ? 'a' : 'b'] + 0.02 * (by + up), 0]);

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const bends = (/** @type {number} */ s) => Array.from({ length: 351 }, (_, i) => 0.5 + i / 100).filter((x) => bend(s, x) < 0);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'gamma') return `$s=${num(s.s, 1)}$: $f(1)=1$, $f(2)=1$, $f(3)=2$, $f(4)=6$. ${bends(s.s).length ? 'On the pink parts $\\log f$ bends down.' : 'The function $\\log f$ bends up everywhere.'}`;
  if (mode === 'product') return `The signed area under $P_{${s.m}}(x)\\,P_{${s.n}}(x)$ is $${s.m === s.n && s.n === 0 ? '2' : s.m === s.n ? `\\tfrac2{${2 * s.n + 1}}\\approx${num(area(s.m, s.n), 3)}` : '0'}$.`;
  if (mode === 'nodes') { const [u, v] = weights(s.a, s.b); return `The rule is $${num(u)}\\,f(a)${v < 0 ? '-' : '+'}${num(Math.abs(v))}\\,f(b)$. For $x^{${s.k}}$ it is wrong by $${num(miss(s.a, s.b, s.k), 3)}$.`; }
  if (mode === 'multipole') return `Distance $t=${num(s.t, 1)}$, terms up to $L=${s.l}$: the sum and the potential differ by ${s.t === 1 ? 'any amount near $x=1$' : worst(s.l, s.t) < 1e-12 ? 'nothing' : worst(s.l, s.t) < 0.001 ? 'less than $0.001$' : `at most $${num(worst(s.l, s.t), 3)}$`}.`;
  return `At $x=${num(s.x, 1)}$ we have $J_{${s.n}}(x)=${num(bessel(s.n, s.x), 4)}$, and the wave has the value $${num(far(s.n, s.x), 4)}$.`;
}
/** @param {Mode} mode @param {State} s @param {string} [id] */
export function describe(mode, s, id = 'a') {
  const says = mode === 'bessel' ? `x = ${num(s.x, 1)}, value ${num(bessel(s.n, s.x), 4)}` : `node ${id} at ${num(id === 'a' ? s.a : s.b)}`;
  return `${says}. Left and right arrow keys move it.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  gamma: [
    {
      goal: 'Remove all pink parts, so that $\\log f$ bends up everywhere.',
      check: ({ s }) => bends(s).length === 0 || 'there are still pink parts.',
      why: 'Only $s=0$ does it, and then $f=\\Gamma$. This is the theorem of Bohr and Mollerup in our small family.',
      hint: 'Make the wave weaker.',
    },
    {
      goal: 'Find a solution with $f(1.25)>1.1$.',
      check: ({ s }) => rival(s, 1.25) > 1.1 || `here $f(1.25)=${num(rival(s, 1.25), 3)}$.`,
      why: 'Between the whole numbers the rule $f(x+1)=x\\,f(x)$ alone leaves much freedom.',
      hint: 'The wave $\\sin2\\pi x$ is largest at $x=1.25$.',
    },
    {
      goal: 'Find a solution with $f(3)>2$.',
      impossible: true,
      check: () => 'here $f(3)=2$.',
      why: '$f(3)=2\\cdot f(2)=2\\cdot1\\cdot f(1)=2$. The rule fixes all values at whole numbers.',
    },
  ],
  product: [
    {
      goal: 'Find two different degrees, both even, for which the area is $0$.',
      check: ({ m, n }) => (m === n ? 'the degrees are equal.' : (m % 2 === 0 && n % 2 === 0) || 'not both degrees are even.'),
      why: 'If one degree is even and the other odd, the area is $0$ by symmetry. Here it is $0$ for a deeper reason: this is how the $P_n$ are made.',
      hint: 'Any two will do.',
    },
    {
      goal: 'Find a product with an area between $0$ and $0.2$.',
      check: ({ m, n }) => (m !== n ? 'the area is $0$.' : area(m, n) < 0.2 || `the area is $${num(area(m, n), 3)}$.`),
      why: 'The area under $P_n^2$ is $\\tfrac2{2n+1}$. It is less than $0.2$ from $n=5$ on.',
      hint: 'Take $m=n$.',
    },
    {
      goal: 'Find two different degrees for which the area is not $0$.',
      impossible: true,
      check: ({ m, n }) => (m === n ? 'the degrees are equal.' : 'the area is $0$.'),
      why: 'The polynomials are orthogonal, like the axes of a coordinate system.',
    },
  ],
  nodes: [
    {
      goal: 'Choose the nodes so that the rule is wrong by at most $0.01$ for $x^2$, with $a\\ne-b$.',
      check: ({ a, b }) => (Math.abs(a + b) < 1e-9 ? 'here $a=-b$.' : Math.abs(miss(a, b, 2)) <= 0.01 + 1e-9 || `for $x^2$ it is wrong by $${num(miss(a, b, 2), 3)}$.`),
      why: 'For $x^2$ the rule gives $-2ab$, and the true value is $\\tfrac23$. So we need $ab=-\\tfrac13$, and there are many such pairs.',
      hint: 'Leave $a$ where it is and move $b$.',
    },
    {
      goal: 'Choose the nodes so that the rule is wrong by at most $0.01$ for $x^2$ and also for $x^3$.',
      check: ({ a, b }) => [2, 3].every((k) => Math.abs(miss(a, b, k)) <= 0.01 + 1e-9) || `it is wrong by $${num(miss(a, b, 2), 3)}$ for $x^2$ and by $${num(miss(a, b, 3), 3)}$ for $x^3$.`,
      why: 'We need $ab=-\\tfrac13$ and $a+b=0$. So $a$ and $b$ are $\\pm\\tfrac1{\\sqrt3}\\approx\\pm0.577$. These are the zeros of $P_2$.',
      hint: 'For $x^3$ the rule should give $0$. Think of symmetry.',
    },
    {
      goal: 'Choose the nodes so that the rule is wrong by at most $0.01$ for $x^2$, $x^3$ and $x^4$.',
      impossible: true,
      check: ({ a, b }) => `the largest of the three errors is $${num(Math.max(...[2, 3, 4].map((k) => Math.abs(miss(a, b, k)))), 3)}$.`,
      why: 'The function $(x-a)^2(x-b)^2$ is $0$ at both nodes, so every rule with these nodes gives $0$. But its integral is positive. Two nodes can never do degree $4$.',
    },
  ],
  multipole: [
    {
      goal: 'Keep $t=0.5$ and find the first $L$ with a difference of less than $0.05$ everywhere.',
      check: ({ t, l }) => (t !== 0.5 ? 'the distance is not $0.5$.' : worst(l, t) >= 0.05 ? `they differ by up to $${num(worst(l, t), 3)}$.` : worst(l - 1, t) >= 0.05 || 'an earlier term is enough.'),
      why: 'The difference is largest in the direction of the source, at $x=1$. There $P_k(1)=1$, the sum is a geometric series, and the rest is $0.5^L$.',
      hint: 'Add one term after the other.',
    },
    {
      goal: 'Find a distance $t\\lt1$ at which the sum up to $L=8$ is still wrong by more than $1$.',
      check: ({ t, l }) => (l !== 8 ? 'this is not $L=8$.' : t >= 1 ? 'the distance is not less than $1$.' : worst(l, t) > 1 || `they differ by at most $${num(worst(l, t), 3)}$.`),
      why: 'For $t=0.9$ the series converges, but slowly. Near the source one needs many terms.',
      hint: 'Bring the source close to the sphere.',
    },
    {
      goal: 'Take $t>1$ and find an $L$ with a difference of less than $0.1$ everywhere.',
      impossible: true,
      check: ({ t, l }) => (t <= 1 ? 'the distance is not larger than $1$.' : `they differ by up to $${num(worst(l, t), 3)}$.`),
      why: 'For $t>1$ the terms at $x=1$ grow, and the series does not converge. No $L$ comes close everywhere. One must then use powers of $1/t$.',
    },
  ],
  bessel: [
    {
      goal: 'For $n=0$, find a point $x\\le3$ at which $J_0$ and the wave differ by less than $0.02$ and $J_0$ is negative.',
      check: ({ n, x }) => (n !== 0 ? 'this is not $n=0$.' : x > 3 ? 'the point is larger than $3$.' : bessel(0, x) >= 0 ? '$J_0$ is not negative there.' : Math.abs(bessel(0, x) - far(0, x)) < 0.02 || `they differ by $${num(Math.abs(bessel(0, x) - far(0, x)), 4)}$.`),
      why: 'For $n=0$ the simple wave is good almost from the beginning. $J_0$ has its first zero at $x\\approx2.405$.',
      hint: 'Go a little past the first zero.',
    },
    {
      goal: 'For $n=6$, find a point $x\\ge3$ at which the two differ by more than $0.3$.',
      check: ({ n, x }) => (n !== 6 ? 'this is not $n=6$.' : x < 3 ? 'the point is less than $3$.' : Math.abs(bessel(6, x) - far(6, x)) > 0.3 || `they differ by $${num(Math.abs(bessel(6, x) - far(6, x)), 4)}$.`),
      why: '$J_6$ is nearly $0$ until $x$ comes close to $6$. Only then does it begin to swing. The wave does not know that.',
      hint: 'Set the order to $6$ and look where the curves are far apart.',
    },
    {
      goal: 'Find an order $n$ and a point $x>0$ with $|J_n(x)|\\ge1$.',
      impossible: true,
      check: ({ n, x }) => `here $|J_{${n}}(x)|=${num(Math.abs(bessel(n, x)), 4)}$.`,
      why: 'We always have $J_0^2+2J_1^2+2J_2^2+\\cdots=1$. So no $J_n$ can be larger than $1$, and for $x>0$ they share the $1$ among them.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig, { x: X, y: Y } = CHARTS[mode][0];
  const key = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ x, /** @type {number} */ y, more = '') => {
    curve(`k-${id}`, 0, [[x, y], [x + 0.05 * (X[1] - X[0]), y]], `stroke:var(--${hue});stroke-width:2.5${more}`, false);
    mark(id, name, hue, 0, [[x + 0.06 * (X[1] - X[0]), y]], 'right');
  };
  // A graph over [a, b] in up to eight pieces, one for each time it is inside the chart.
  const graph = (/** @type {string} */ id, /** @type {number} */ a, /** @type {number} */ b, /** @type {(t: number) => number} */ f, /** @type {string} */ css) => {
    /** @type {V[][]} */ const runs = [[]];
    for (let i = 0; i <= 400; i++) { const t = a + ((b - a) * i) / 400, y = f(t), last = runs[runs.length - 1]; if (y >= Y[0] && y <= Y[1]) last.push([t, y]); else if (last.length) runs.push([]); }
    for (let i = 0; i < 8; i++) curve(`${id}${i}`, 0, runs[i] ?? [], css);
  };
  const MAIN = 'stroke:var(--blue);stroke-width:2.6', DASH = 'stroke:var(--green);stroke-width:2.6;stroke-dasharray:7 4', AXIS = 'stroke:var(--mute);stroke-width:1.2', DOT = ';stroke-width:9;stroke-linecap:round';
  if (mode === 'gamma') {
    graph('g', 0.5, 4.1, (x) => gamma(x), 'stroke:var(--mute);stroke-width:1.6;stroke-dasharray:5 4');
    graph('f', 0.5, 4.1, (x) => rival(s.s, x), MAIN);
    /** @type {number[][]} */ const runs = [];
    for (const x of bends(s.s)) { const last = runs[runs.length - 1]; if (last && x - last[last.length - 1] < 0.011) last.push(x); else runs.push([x]); }
    for (let i = 0; i < 5; i++) curve(`p${i}`, 0, (runs[i] ?? []).map((x) => /** @type {V} */ ([x, rival(s.s, x)])), 'stroke:var(--pink);stroke-width:5', false);
    [1, 1, 2, 6].forEach((y, i) => curve(`d${i}`, 0, [[i + 1, y], [i + 1, y]], `stroke:var(--yellow)${DOT}`, false));
  } else if (mode === 'product') {
    const f = (/** @type {number} */ x) => legendre(s.m, x) * legendre(s.n, x);
    for (let i = 0; i <= 80; i++) { const x = -1 + i / 40, y = f(x); curve(`h${i}`, 0, Math.abs(y) < 1e-9 ? [] : [[x, 0], [x, y]], `stroke:var(--${y > 0 ? 'green' : 'pink'});stroke-width:2;stroke-opacity:0.55`, false); }
    curve('zero', 0, [[-1, 0], [1, 0]], AXIS);
    graph('f', -1, 1, f, MAIN);
  } else if (mode === 'nodes') {
    const { a, b, k } = s, f = (/** @type {number} */ x) => x ** k, line = (/** @type {number} */ x) => f(a) + ((f(b) - f(a)) * (x - a)) / (b - a);
    curve('zero', 0, [[-1, 0], [1, 0]], AXIS);
    graph('f', -1, 1, f, MAIN);
    graph('l', -1, 1, line, DASH);
    key('n-f', 'power', 'blue', -0.6, 1.42); key('n-l', 'line', 'green', 0.15, 1.42, ';stroke-dasharray:7 4');
    mark('a', 'a', 'yellow', 0, [[a, f(a)]]); mark('b', 'b', 'yellow', 0, [[b, f(b)]]);
  } else if (mode === 'multipole') {
    curve('zero', 0, [[-1, 0], [1, 0]], AXIS);
    graph('v', -1, 1, (x) => (s.t === 1 && x === 1 ? 99 : potential(s.t, x)), MAIN);
    graph('s', -1, 1, (x) => multipole(s.l, s.t, x), DASH);
    key('n-v', 'potential', 'blue', -0.92, 11); key('n-s', 'sum up to L', 'green', -0.92, 9.6, ';stroke-dasharray:7 4');
  } else {
    curve('zero', 0, [[0, 0], [20, 0]], AXIS);
    graph('j', 0, 20, (x) => bessel(s.n, x), MAIN);
    graph('w', 0.2, 20, (x) => far(s.n, x), DASH);
    curve('at', 0, [[s.x, bessel(s.n, s.x)], [s.x, Math.max(Y[0], Math.min(Y[1], far(s.n, s.x)))]], 'stroke:var(--pink);stroke-width:3', false);
    key('n-j', 'Bessel function', 'blue', 3, 1.12); key('n-c', 'wave', 'green', 15.2, 1.12, ';stroke-dasharray:7 4');
    mark('x', 'x', 'yellow', 0, [[s.x, bessel(s.n, s.x)]]);
  }
  return fig.finish();
}

/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
