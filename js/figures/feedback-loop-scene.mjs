// ABOUTME: The figures of the feedback control page as data: eight modes (plan, poles, gains, reach, hidden, frequency,
// ABOUTME: nyquist, lyapunov), each with its mathematics, its goals or question, its readout and its picture in pixels.
// @ts-check
//
// Every mode is a state the reader changes by moving a point or a slider.
// Goals and predictions are judged by the functions here, from the state. No
// DOM and no library: the build draws the static form from scene() and the
// live figure (feedback-loop.mjs) uses the same call. Unit tests:
// scripts/test-feedback-loop.mjs.

import { num, plain, tex } from './complex-text.mjs';
import { aroundPoint, boxAt, clipLine, placeLabels, plotFrame } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {[number, number]} V */
/** @typedef {'plan' | 'poles' | 'gains' | 'reach' | 'hidden' | 'frequency' | 'nyquist' | 'lyapunov'} Mode */
/** @typedef {'cart' | 'speed' | 'sum'} Sys  what the `hidden` mode measures */
/**
 * @typedef {object} State
 * @property {number} a  plan: the true growth rate; the plan was made for 1
 * @property {number} k  plan: the feedback gain
 * @property {V} p1 @property {V} p2  poles: a conjugate pair or two real numbers
 * @property {V} K  gains: (k, d) in u = −kθ − dθ′
 * @property {V} B  reach: how the input pushes the state
 * @property {Sys} sys @property {V} b  hidden: the system and the second starting state
 * @property {number} f @property {number} zeta  frequency: the input's frequency and the damping ratio
 * @property {number} q  nyquist: the point −1/k
 * @property {V} cm @property {boolean} damped  lyapunov: V = x² + 2c xv + m v², and whether there is friction
 * @property {boolean} revealed
 */

const EPS = 1e-9;
/** @param {V} a @param {V} b */
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** x′ = ax + u from x(0) = 1 under the plan u = −2e^{−t}, which gives e^{−t} when a = 1. @param {number} a @param {number} t */
export const planned = (a, t) => ((a - 1) * Math.exp(a * t) + 2 * Math.exp(-t)) / (a + 1);
/** The same with u = −kx. @param {number} a @param {number} k @param {number} t */
export const corrected = (a, k, t) => Math.exp((a - k) * t);
/** Which of the two brings x to 0. @param {{ a: number, k: number }} s @returns {'both' | 'planned' | 'feedback' | 'neither'} */
export function whichWorks({ a, k }) {
  const plan = Math.abs(a - 1) < EPS, feedback = a - k < -EPS;
  return plan && feedback ? 'both' : plan ? 'planned' : feedback ? 'feedback' : 'neither';
}

/** The solution with these two poles, x(0) = 1 and x′(0) = 0. @param {V} p @param {V} q @param {number} t */
export function response(p, q, t) {
  if (Math.abs(p[1]) > EPS) { const w = Math.abs(p[1]); return Math.exp(p[0] * t) * (Math.cos(w * t) - (p[0] / w) * Math.sin(w * t)); }
  if (Math.abs(p[0] - q[0]) < EPS) return (1 - p[0] * t) * Math.exp(p[0] * t);
  return (p[0] * Math.exp(q[0] * t) - q[0] * Math.exp(p[0] * t)) / (p[0] - q[0]);
}

/** The roots of s² + bs + c, the one with the greater real or imaginary part first. @param {number} b @param {number} c @returns {[V, V]} */
export function roots(b, c) {
  const disc = b * b - 4 * c;
  if (disc < 0) { const w = Math.sqrt(-disc) / 2; return [[-b / 2, w], [-b / 2, -w]]; }
  const r = Math.sqrt(disc) / 2;
  return [[-b / 2 + r, 0], [-b / 2 - r, 0]];
}
/** The poles of θ″ = θ − kθ − dθ′. @param {V} K */
export const gainPoles = ([k, d]) => roots(d, k - 1);
/** What that pendulum does. @param {V} K @returns {'rest' | 'stops' | 'swings' | 'falls'} */
export function fate([k, d]) {
  if (k > 1 + EPS && d > EPS) return 'rest';
  // θ″ + dθ′ = 0: the speed dies out, and θ tends to θ₀ + ω₀/d.
  if (Math.abs(k - 1) < EPS && d > EPS) return 'stops';
  return k > 1 + EPS && Math.abs(d) < EPS ? 'swings' : 'falls';
}

/** The pendulum's matrix (θ, ω)′ = (ω, θ) applied to a vector. @param {V} v @returns {V} */
export const pend = ([x, y]) => [y, x];
/** The rank of (B, AB). @param {V} B @returns {0 | 1 | 2} */
export function reachRank(B) {
  if (Math.abs(B[0]) < EPS && Math.abs(B[1]) < EPS) return 0;
  return Math.abs(cross(B, pend(B))) < EPS ? 1 : 2;
}

/** @type {Record<Sys, { name: string, hidden: V | null, output: (z: V, t: number) => number, tex: string }>} */
export const SYSTEMS = {
  cart: { name: 'cart, speed measured', hidden: [1, 0], output: (z) => z[1], tex: '\\theta\'\'=u,\\ y=\\theta\'' },
  speed: { name: 'pendulum, speed measured', hidden: null, output: (z, t) => z[0] * Math.sinh(t) + z[1] * Math.cosh(t), tex: '\\theta\'\'=\\theta+u,\\ y=\\theta\'' },
  sum: { name: 'pendulum, angle + speed measured', hidden: [1, -1], output: (z, t) => (z[0] + z[1]) * Math.exp(t), tex: '\\theta\'\'=\\theta+u,\\ y=\\theta+\\theta\'' },
};
/** The first starting state of the `hidden` mode. @type {V} */
export const FIRST = [0.5, 0.5];
/** Whether the second state gives the output of the first for all time. @param {State} s */
export function sameOutput({ sys, b }) {
  const d = /** @type {V} */ ([b[0] - FIRST[0], b[1] - FIRST[1]]), { hidden } = SYSTEMS[sys];
  if (Math.hypot(...d) < EPS) return true;
  return hidden !== null && Math.abs(cross(d, hidden)) < EPS;
}

/** 1/(s² + 2ζs + 1) at s = iω: how much the output is enlarged, and how far it lags in radians. @param {number} zeta @param {number} w */
export function reply(zeta, w) {
  const re = 1 - w * w, im = 2 * zeta * w;
  return { size: 1 / Math.hypot(re, im), lag: Math.atan2(im, re) };
}
/** The greatest enlargement over all frequencies ω ≥ 0. @param {number} zeta */
export const peak = (zeta) => (2 * zeta * zeta < 1 ? 1 / (2 * zeta * Math.sqrt(1 - zeta * zeta)) : 1);

/** (1 + iω)⁻³. @param {number} w @returns {V} */
export function cube(w) {
  const r = (1 + w * w) ** -1.5, a = -3 * Math.atan(w);
  return [r * Math.cos(a), r * Math.sin(a)];
}
/** The three roots of (s + 1)³ + k = 0. @param {number} k @returns {V[]} */
export function closedPoles(k) {
  const r = Math.cbrt(Math.abs(k)), first = k > 0 ? 180 : 0;
  return [0, 120, 240].map((d) => { const a = ((first + d) * Math.PI) / 180, y = r * Math.sin(a); return [-1 + r * Math.cos(a), Math.abs(y) < EPS ? 0 : y]; });
}
/** How often the whole curve, ω from −∞ to ∞, runs clockwise round the point q of the real axis. @param {number} q */
export const turns = (q) => (q > -1 / 8 && q < 0 ? 2 : q > 0 && q < 1 ? 1 : 0);

/** The coefficients of x², xv, v² in V′ along x′ = v, v′ = −x − δv. @param {V} cm @param {boolean} damped @returns {[number, number, number]} */
export function rate([c, m], damped) {
  const f = damped ? 1 : 0;
  return [-2 * c + 0, 2 - 2 * m - 2 * c * f, 2 * c - 2 * m * f + 0];
}
/** @param {V} cm */
export const positive = ([c, m]) => m > c * c + EPS;
/** The sign of a quadratic form αx² + βxv + γv²: 'zero', 'negative' definite, or 'other'. @param {[number, number, number]} q */
export function sign([a, b, g]) {
  if ([a, b, g].every((v) => Math.abs(v) < EPS)) return 'zero';
  return a < -EPS && g < -EPS && b * b < 4 * a * g - EPS ? 'negative' : 'other';
}
/** The motion x″ = −x − δx′ from (x, v) after time t. @param {V} z @param {boolean} damped @param {number} t @returns {V} */
export function motion([x, v], damped, t) {
  const s = damped ? -0.5 : 0, w = Math.sqrt(1 - s * s), e = Math.exp(s * t), c = Math.cos(w * t), n = Math.sin(w * t) / w;
  return [e * (x * (c - s * n) + v * n), e * (v * (c + s * n) - x * n)];
}

// ---------------------------------------------------------------------------
// The modes: charts, points, sliders and opening states.
// ---------------------------------------------------------------------------

/** @typedef {{ x: V, y: V, square: boolean, title: string, every?: { x?: number, y?: number } }} ChartSpec */
/** @type {Record<Mode, ChartSpec[]>} */
export const CHARTS = {
  plan: [{ x: [0, 6], y: [-1, 3], square: false, title: 'x against time' }],
  poles: [{ x: [-3, 3], y: [-3, 3], square: true, title: 'the two poles', every: { x: 1, y: 1 } }, { x: [0, 8], y: [-2, 2], square: false, title: 'x against time' }],
  gains: [{ x: [-1, 4], y: [-1, 4], square: true, title: 'gains: k across, d up', every: { x: 1, y: 1 } }, { x: [-5, 2], y: [-3.5, 3.5], square: true, title: 'poles of the closed loop', every: { x: 1, y: 1 } }],
  reach: [{ x: [-3, 3], y: [-3, 3], square: true, title: 'states: angle across, speed up', every: { x: 1, y: 1 } }],
  hidden: [{ x: [-3, 3], y: [-3, 3], square: true, title: 'states: position across, speed up', every: { x: 1, y: 1 } }, { x: [0, 1.5], y: [-6, 6], square: false, title: 'the output y against time' }],
  frequency: [{ x: [0, 3], y: [0, 4], square: false, title: 'enlargement against frequency' }, { x: [0, 25], y: [-4, 4], square: false, title: 'input and output against time' }],
  nyquist: [{ x: [-0.8, 1.4], y: [-1.1, 1.1], square: true, title: 'the curve G(iω)', every: { x: 0.5, y: 0.5 } }, { x: [-5, 3], y: [-4, 4], square: true, title: 'poles of the closed loop', every: { x: 1, y: 1 } }],
  lyapunov: [{ x: [-1, 1], y: [0, 2], square: true, title: 'V: c across, m up', every: { x: 0.5, y: 0.5 } }, { x: [-2, 2], y: [-2, 2], square: true, title: 'states: x across, v up', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'reach' ? [440, 440] : mode === 'plan' ? [760, 340] : [760, 392]);

/** @typedef {{ id: string, name?: string, chart: number, hollow?: boolean, step?: V }} FigureMark  one with a `name` is the reader's to move */
/** The points of each mode, back to front. @type {Record<Mode, FigureMark[]>} */
export const MARKS = {
  plan: [{ id: 'goal', chart: 0 }, { id: 'plan', chart: 0 }, { id: 'feed', chart: 0 }],
  poles: [{ id: 'p2', name: 'p₂', chart: 0, step: [0.25, 0.25] }, { id: 'p1', name: 'p₁', chart: 0, step: [0.25, 0.25] }],
  gains: [{ id: 'r2', chart: 1 }, { id: 'r1', chart: 1 }, { id: 'K', name: 'K', chart: 0, step: [0.25, 0.25] }],
  reach: [{ id: 'grow', chart: 0 }, { id: 'die', chart: 0 }, { id: 'AB', chart: 0 }, { id: 'B', name: 'B', chart: 0, step: [0.5, 0.5] }],
  hidden: [{ id: 'yb', chart: 1 }, { id: 'ya', chart: 1 }, { id: 'a', chart: 0 }, { id: 'b', name: 'b', chart: 0, step: [0.5, 0.5] }],
  frequency: [{ id: 'f', name: 'ω', chart: 0, step: [0.05, 0] }],
  nyquist: [{ id: 'c3', chart: 1 }, { id: 'c2', chart: 1 }, { id: 'c1', chart: 1 }, { id: 'q', name: '−1/k', chart: 0, step: [0.05, 0] }],
  lyapunov: [{ id: 'cm', name: 'V', chart: 0, step: [0.05, 0.05] }],
};
/** @type {Partial<Record<Mode, { key: 'a' | 'k' | 'zeta', label: string, min: number, max: number, step: number }[]>>} */
export const SLIDERS = {
  plan: [{ key: 'a', label: 'true rate $a$', min: 0.5, max: 1.5, step: 0.1 }, { key: 'k', label: 'gain $k$', min: 0, max: 4, step: 0.25 }],
  frequency: [{ key: 'zeta', label: 'damping $\\zeta$', min: 0.15, max: 1, step: 0.05 }],
};

/** @returns {State} */
export function opening() {
  return { a: 1.1, k: 2, p1: [0.25, 2], p2: [0.25, -2], K: [0, 0], B: [0, 1], sys: 'cart', b: [2, 1.5], f: 0.5, zeta: 0.2, q: -0.4, cm: [0.4, 0.6], damped: false, revealed: false };
}

/** Where a point of the reader's is, in its chart. @param {State} s @param {string} id @returns {V} */
export function at(s, id) {
  if (id === 'f') return [s.f, reply(s.zeta, s.f).size];
  if (id === 'q') return [s.q, 0];
  return /** @type {any} */ (s)[id];
}

/**
 * The state with a point taken to z, on its grid and in its chart; null where it may not go.
 * @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State | null}
 */
export function moved(mode, s, id, z) {
  const m = MARKS[mode].find((x) => x.id === id);
  if (!m?.step) throw new Error(`no point ${id} to move in ${mode}`);
  const c = CHARTS[mode][m.chart];
  const snap = (/** @type {number} */ v, /** @type {number} */ by, /** @type {V} */ [lo, hi]) => +Math.min(hi, Math.max(lo, by ? Math.round(v / by) * by : v)).toFixed(6) + 0;
  const to = /** @type {V} */ ([snap(z[0], m.step[0], c.x), snap(z[1], m.step[1], c.y)]);
  if (id === 'f') return { ...s, f: Math.max(0.1, to[0]) };
  // k = −1/q: no gain belongs to q = 0, and at q = 1 the curve runs through the point.
  if (id === 'q') return Math.abs(to[0]) < EPS || Math.abs(to[0] - 1) < EPS ? null : { ...s, q: to[0] };
  if (id === 'p1' || id === 'p2') {
    const other = id === 'p1' ? 'p2' : 'p1';
    // Real coefficients: off the real axis the other pole is the conjugate; on it, each moves alone.
    const rest = to[1] !== 0 ? [to[0], -to[1]] : s[other][1] !== 0 ? [to[0], 0] : s[other];
    return { ...s, [id]: to, [other]: rest };
  }
  return { ...s, [id]: to };
}

// ---------------------------------------------------------------------------
// What is true now, in TeX.
// ---------------------------------------------------------------------------

/** @param {V} v */
export const vec = (v) => `(${num(v[0], 2)},\\,${num(v[1], 2)})`;
/** ax + by with the signs a person writes; the terms with coefficient 0 left out. @param {[number, string][]} terms */
export function sum(terms) {
  const kept = terms.map(([c, s]) => [+c.toFixed(2), s]).filter(([c]) => c !== 0);
  if (!kept.length) return '0';
  return kept.map(([c, s], i) => { const n = Math.abs(+c); return `${+c < 0 ? (i ? ' - ' : '-') : i ? ' + ' : ''}${n === 1 && s ? '' : num(n, 2)}${s}`; }).join('');
}
const expo = (/** @type {number} */ r) => (r === 0 ? '' : `e^{${r === 1 ? '' : r === -1 ? '-' : num(r, 2)}t}`);
/** response() as a formula. @param {V} p @param {V} q */
export function responseTeX(p, q) {
  if (p[1] !== 0) {
    const w = Math.abs(p[1]), wt = `${w === 1 ? '' : num(w, 2)}t`, inner = sum([[1, `\\cos ${wt}`], [-p[0] / w, `\\sin ${wt}`]]);
    return p[0] === 0 ? inner : `${expo(p[0])}(${inner})`;
  }
  if (p[0] === q[0]) return p[0] === 0 ? '1' : `(${sum([[1, ''], [-p[0], 't']])})\\,${expo(p[0])}`;
  return sum([[-q[0] / (p[0] - q[0]), expo(p[0])], [p[0] / (p[0] - q[0]), expo(q[0])]]);
}
/** Two poles, together where they are conjugate or equal. @param {V} p @param {V} q */
export function pairTeX(p, q) {
  if (p[1] !== 0) { const im = num(Math.abs(p[1]), 2); return `${p[0] === 0 ? '' : num(p[0], 2)}\\pm ${im === '1' ? '' : im}i`; }
  return p[0] === q[0] ? `${tex(p)}\\text{ twice}` : `${tex(p)},\\ ${tex(q)}`;
}
const FATE = { rest: 'The pendulum comes to rest upright.', stops: 'It stops, but not upright.', swings: 'It swings for ever.', falls: 'It falls.' };
const degrees = (/** @type {number} */ r) => num((r * 180) / Math.PI, 1);

/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  switch (mode) {
    case 'plan':
      return `True system $x'=${sum([[s.a, 'x']])}+u$ from $x(0)=1$. Plan $u=-2e^{-t}$; feedback $u=${s.k === 0 ? '0' : sum([[-s.k, 'x']])}$.`;
    case 'poles':
      return `Poles $${pairTeX(s.p1, s.p2)}$. $\\ x(t)=${responseTeX(s.p1, s.p2)}$.`;
    case 'gains': {
      const [p, q] = gainPoles(s.K);
      return `$u=${sum([[-s.K[0], '\\theta'], [-s.K[1], "\\theta'"]])}$. Poles $${pairTeX(p, q)}$. ${FATE[fate(s.K)]}`;
    }
    case 'reach': {
      const r = reachRank(s.B);
      return `$B=${vec(s.B)}$, $\\ AB=${vec(pend(s.B))}$, $\\ \\operatorname{rank}(B\\ \\ AB)=${r}$. ${r === 2 ? 'Every state can be reached.' : r === 1 ? 'From $0$, only the green line can be reached.' : 'The input does nothing.'}`;
    }
    case 'hidden':
      return `$${SYSTEMS[s.sys].tex}$. Start $a=${vec(FIRST)}$ or $b=${vec(s.b)}$. ${sameOutput(s) ? 'The outputs agree.' : 'The outputs differ.'}`;
    case 'frequency': {
      const { size, lag } = reply(s.zeta, s.f);
      return `$\\omega=${num(s.f, 2)}$, $\\ \\zeta=${num(s.zeta, 2)}$. The output is $${num(size, 2)}$ times as large as the input and $${degrees(lag)}^\\circ$ behind it.`;
    }
    case 'nyquist':
      return `$-1/k=${num(s.q, 2)}$, so $k=${num(-1 / s.q, 2)}$.${s.revealed ? ` Poles $${closedPoles(-1 / s.q).map((z) => tex(z)).join(',\\ ')}$.` : ''}`;
    case 'lyapunov': {
      const q = rate(s.cm, s.damped), form = sum([[q[0], 'x^2'], [q[1], 'xv'], [q[2], 'v^2']]);
      return `$x''=-x${s.damped ? "-x'" : ''}$. $\\ V=${sum([[1, 'x^2'], [2 * s.cm[0], 'xv'], [s.cm[1], 'v^2']])}$, $\\ V'=${form}$.`;
    }
  }
  throw new Error(`unknown mode ${mode}`);
}
/** Where a point is, for a screen reader. @param {Mode} mode @param {State} s @param {string} id */
export function describe(mode, s, id) {
  const z = at(s, id), pair = `(${plain([z[0], 0])}, ${plain([z[1], 0])})`;
  if (mode === 'poles') return `Pole ${id === 'p1' ? 1 : 2} at ${plain(z)}. Arrow keys move it.`;
  if (mode === 'gains') return `Gains k = ${plain([z[0], 0])}, d = ${plain([z[1], 0])}. Arrow keys move them.`;
  if (mode === 'frequency') return `Frequency ${plain([s.f, 0])}. Left and right arrow keys move it.`;
  if (mode === 'nyquist') return `The point −1/k at ${plain([s.q, 0])}. Left and right arrow keys move it.`;
  if (mode === 'lyapunov') return `V with c = ${plain([z[0], 0])}, m = ${plain([z[1], 0])}. Arrow keys move it.`;
  return `${id === 'b' ? 'Starting state b' : id} = ${pair}. Arrow keys move it.`;
}

// ---------------------------------------------------------------------------
// Goals: a check returns true, or one sentence saying what is still wrong.
// `start` is what choosing the goal sets.
// ---------------------------------------------------------------------------

const WITHIN = 0.05, BY = 4;
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string, start?: Partial<State> }} Goal */
/** @type {Partial<Record<Mode, Goal[]>>} */
export const GOALS = {
  poles: [
    {
      goal: 'Make $x$ swing for ever, each swing as large as the last.',
      check: ({ p1, p2 }) => (p1[1] === 0 && p2[1] === 0 ? 'both poles are real, so $x$ does not swing.' : p1[0] === 0 ? true : p1[0] > 0 ? 'the swings grow.' : 'the swings shrink.'),
      why: 'On the imaginary axis $e^{pt}$ only turns. The height above the axis is the speed of the swing.',
    },
    {
      goal: `Bring $x$ to $0$ without ever crossing it, and within $${WITHIN}$ of it from $t=${BY}$ on.`,
      check: ({ p1, p2 }) => {
        if (Math.max(p1[0], p2[0]) >= 0) return '$x$ does not go to $0$.';
        if (p1[1] !== 0) return '$x$ crosses $0$.';
        const v = response(p1, p2, BY);
        return v <= WITHIN ? true : `$x(${BY})=${num(v, 2)}$.`;
      },
      why: 'Both poles are real and negative. The one nearer to $0$ decides how long you wait.',
      hint: 'Bring the poles down to the real axis. From there each moves alone.',
    },
    {
      goal: 'Bring $x$ to $0$ with one of the poles to the right of the imaginary axis.',
      impossible: true,
      check: ({ p1, p2 }) => {
        const right = Math.max(p1[0], p2[0]);
        if (right <= 0) return 'no pole is to the right.';
        return p1[1] === 0 && Math.min(p1[0], p2[0]) === 0 ? '$x$ stays at $1$.' : `the term with $${expo(right)}$ grows.`;
      },
      why: 'One growing term is enough to spoil the sum. Here it could only be absent if the other pole were $0$, and then $x$ stays at $1$.',
    },
  ],
  gains: [
    {
      goal: 'Keep $d=0$. Stop the pendulum from falling.',
      check: ({ K }) => (K[1] !== 0 ? `$d=${num(K[1], 2)}$, not $0$.` : K[0] > 1 ? true : 'the push is too weak: a pole is still at $0$ or to its right.'),
      why: 'For $k>1$ the push beats gravity. The two poles met at $0$ and left along the imaginary axis, so the pendulum swings and never settles.',
    },
    {
      goal: 'Put the poles at $-1\\pm i$.',
      check: ({ K }) => { const [p, q] = gainPoles(K); return Math.hypot(p[0] + 1, p[1] - 1) < 1e-6 ? true : `they are at $${pairTeX(p, q)}$.`; },
      why: '$(s+1-i)(s+1+i)=s^2+2s+2$. Compare this with $s^2+ds+(k-1)$: $d=2$ and $k=3$.',
      hint: 'Multiply out $(s+1-i)(s+1+i)$ and compare it with $s^2+ds+(k-1)$.',
    },
    {
      goal: 'Bring the pendulum to rest with $d=0$.',
      impossible: true,
      check: ({ K }) => (K[1] !== 0 ? `$d=${num(K[1], 2)}$, not $0$.` : K[0] > 1 ? 'it swings for ever.' : 'it does not stay up.'),
      why: 'The sum of the two poles is $-d$. If $d=0$, they cannot both have a negative real part.',
    },
  ],
  reach: [
    {
      goal: 'Choose a non-zero $B$ with which some states can never be reached from $0$.',
      check: ({ B }) => (reachRank(B) === 1 ? true : reachRank(B) === 0 ? '$B=0$.' : '$B$ and $AB$ point along different lines, so together they reach everything.'),
      why: '$B$ is an eigenvector of $A$. Then $AB$ lies on the same line, and so does everything the input can do.',
    },
    {
      goal: 'Do it again, so that feedback can still bring the pendulum to rest.',
      check: ({ B }) => {
        const r = reachRank(B);
        if (r !== 1) return r === 0 ? '$B=0$.' : 'every state can be reached.';
        return cross(B, [1, 1]) === 0 ? true : 'the input cannot touch the part of the state that grows like $e^t$.';
      },
      why: 'The input acts along the direction that grows. The part it cannot change is multiplied by $e^{-t}$ and dies by itself.',
      hint: 'There are two eigenlines. Ask what happens to the part of the state that the input cannot change.',
    },
    {
      goal: 'Make the states reachable from $0$ a line that $A$ does not send into itself.',
      impossible: true,
      check: ({ B }) => (reachRank(B) === 2 ? 'every state can be reached.' : reachRank(B) === 1 ? '$A$ sends this line into itself.' : 'only $0$ can be reached.'),
      why: 'If $B$ can be reached, then the system carries it on to $AB$. So the reachable states contain the image under $A$ of each of them.',
    },
  ],
  hidden: [
    {
      goal: 'A cart whose speed is measured. Move $b$ away from $a$ without changing the output.',
      start: { sys: 'cart', b: [2, 1.5] },
      check: (s) => check(s),
      why: 'Speed does not tell you where the cart started. No amount of waiting helps.',
    },
    {
      goal: 'Now the pendulum, with its speed measured. Do the same.',
      impossible: true,
      start: { sys: 'speed', b: [2, 1.5] },
      check: (s) => check(s),
      why: 'Gravity turns the angle into a change of speed, so the speed over any short time gives both. The measurement is the same as for the cart. The motion is different.',
    },
    {
      goal: 'The pendulum again, but the sensor gives the sum of angle and speed.',
      start: { sys: 'sum', b: [2, 1.5] },
      check: (s) => check(s),
      why: 'The two starting states differ by a multiple of $(1,-1)$, which the sensor reads as $0$ and the pendulum only shrinks.',
    },
  ],
  frequency: [
    {
      goal: 'Find the frequency at which the output is a quarter of a period behind the input.',
      check: ({ f, zeta }) => (Math.abs(f - 1) < 1e-6 ? true : `it is $${degrees(reply(zeta, f).lag)}^\\circ$ behind, not $90^\\circ$.`),
      why: 'At $\\omega=1$ the terms $s^2$ and $1$ cancel, and $G(i)=\\frac{1}{2\\zeta i}$. With small damping, this is close to the frequency that is enlarged most.',
    },
    {
      goal: 'Choose the damping so that no frequency comes out larger than it went in.',
      check: ({ zeta }) => (peak(zeta) <= 1 + EPS ? true : `the peak of the curve is $${num(peak(zeta), 4)}$.`),
      why: 'The peak disappears at $\\zeta=1/\\sqrt2\\approx0.71$.',
    },
    {
      goal: 'Find a frequency and a damping for which the output runs ahead of the input.',
      impossible: true,
      check: ({ f, zeta }) => `the output is $${degrees(reply(zeta, f).lag)}^\\circ$ behind.`,
      why: 'For $\\omega>0$ the number $1-\\omega^2+2\\zeta\\omega i$ lies above the real axis, so $G(i\\omega)$ lies below it. The lag is between $0^\\circ$ and $180^\\circ$.',
    },
  ],
  lyapunov: [
    {
      goal: 'No friction. Find a $V$ that stays constant along every motion.',
      start: { damped: false, cm: [0.4, 0.6] },
      check: (s) => (!positive(s.cm) ? NOT_POSITIVE : sign(rate(s.cm, false)) === 'zero' ? true : "$V'$ is not $0$ everywhere."),
      why: '$V=x^2+v^2$ is twice the energy. The motions are circles, and so are the curves on which $V$ is constant.',
    },
    {
      goal: 'With friction. Make $V$ fall along every motion, at every state except $0$.',
      start: { damped: true, cm: [0, 1] },
      check: (s) => {
        if (!positive(s.cm)) return NOT_POSITIVE;
        if (sign(rate(s.cm, true)) === 'negative') return true;
        return s.cm[0] === 0 && s.cm[1] === 1 ? "$V'=-2v^2$ is $0$ wherever $v=0$, not only at the origin." : "$V'$ is not negative at every other state.";
      },
      why: 'Energy alone does not do it, because friction does nothing at the moment when $v=0$. Tilting the ellipse repairs that.',
      hint: 'Start from the energy and add a little of the product $xv$.',
    },
    {
      goal: 'Take the friction away and do the same.',
      impossible: true,
      start: { damped: false, cm: [0.5, 1] },
      check: (s) => (!positive(s.cm) ? NOT_POSITIVE : sign(rate(s.cm, false)) === 'zero' ? "$V'$ is $0$ everywhere." : "$V'$ is not negative at every other state."),
      why: 'Without friction each motion returns to where it began, so $V$ returns to its old value. It cannot have been falling all the way.',
    },
  ],
};
const NOT_POSITIVE = '$V$ is not positive: the point is not above the curve $m=c^2$.';
/** @param {State} s @returns {true | string} */
function check(s) {
  if (Math.hypot(s.b[0] - FIRST[0], s.b[1] - FIRST[1]) < EPS) return '$b$ is the same state as $a$.';
  return sameOutput(s) ? true : 'the two outputs differ.';
}

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
const PAD = { left: 34, right: 12, top: 28, bottom: 24 };
/** @param {string} text @param {number} px @returns {[number, number]} */
const estimateSize = (text, px) => [Math.ceil(text.length * px * 0.62), Math.ceil(px * 1.35)];
const AXIS = 'stroke:var(--mute);stroke-width:1', CURVE = 'stroke-width:2.5', DASH = 'stroke-dasharray:6 4';
const WASH = 'fill:var(--tint-neutral);stroke:none', GREEN_WASH = 'fill:color-mix(in srgb, var(--green) 16%, transparent);stroke:none';

/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws: the
 * charts side by side, or one above the other when the frame is taller than wide.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(mode, s, w, h, { measure = estimateSize } = {}) {
  const specs = CHARTS[mode], stacked = specs.length > 1 && h > w;
  const cw = stacked ? w : w / specs.length, ch = stacked ? h / specs.length : h;
  const charts = specs.map((c, k) => {
    const x0 = stacked ? 0 : k * cw, y0 = stacked ? k * ch : 0, aw = cw - PAD.left - PAD.right, ah = ch - PAD.top - PAD.bottom;
    const side = Math.min(aw, ah), pw = c.square ? side : aw, ph = c.square ? side : ah, left = x0 + PAD.left + (aw - pw) / 2, top = y0 + PAD.top;
    return plotFrame({ w, h, pad: { left, top, right: w - left - pw, bottom: h - top - ph }, x: c.x, y: c.y, tickPx: TICK_PX, measure, every: c.every });
  });
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [];
  /** @type {{ id: string, text: string, p: Pt, color: string }[]} */
  const all = [];
  /** @type {Pt[][]} */
  const lines = [];
  // Far outside its chart a point is only clipped away; keep its coordinates short.
  const cut = (/** @type {number} */ v) => Math.max(-4000, Math.min(4000, v)).toFixed(1);
  const path = (/** @type {Pt[]} */ ps) => ps.map((p, i) => `${i ? 'L' : 'M'}${cut(p[0])},${cut(p[1])}`).join('');
  const px = (/** @type {number} */ c, /** @type {V} */ z) => charts[c].px(z[0], z[1]);
  /** @param {string} id @param {number} chart @param {string} d @param {string} css */
  const add = (id, chart, d, css) => { strokes.push({ id, d, css, chart }); };
  /** @param {number} c @param {V[]} zs */
  const poly = (c, zs) => path(zs.map((z) => px(c, z)));
  /** A curve y = g(x) over a chart. @param {number} c @param {(x: number) => number} g @param {number} [n] */
  const graph = (c, g, n = 240) => { const [a, b] = specs[c].x; return poly(c, Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, g(x)]; })); };
  /** Keeps labels off the curve y = g(x). @param {number} c @param {(x: number) => number} g */
  const keepOff = (c, g) => {
    const { x: [a, b], y: [lo, hi] } = specs[c], ps = Array.from({ length: 41 }, (_, i) => { const x = a + ((b - a) * i) / 40; return px(c, [x, Math.max(lo, Math.min(hi, g(x)))]); });
    lines.push(...ps.slice(1).map((p, i) => [ps[i], p]));
  };
  /** The two axes of a chart. @param {string} id @param {number} c */
  const axes = (id, c) => {
    const { x, y } = specs[c], h0 = /** @type {V[]} */ ([[x[0], 0], [x[1], 0]]), v0 = /** @type {V[]} */ ([[0, y[0]], [0, y[1]]]);
    add(id, c, poly(c, h0) + poly(c, v0), AXIS);
    lines.push(h0.map((z) => px(c, z)), v0.map((z) => px(c, z)));
  };
  /** @param {number} c @param {V} d @param {V} [p] */
  const through = (c, d, p = [0, 0]) => { const a = px(c, p), b = px(c, [p[0] + d[0], p[1] + d[1]]); const seg = clipLine(a, [b[0] - a[0], b[1] - a[1]], charts[c].plot); if (seg) lines.push(seg); return seg ? path(seg) : ''; };
  /** The left half of a chart of poles. @param {string} id @param {number} c */
  const leftHalf = (id, c) => { const { x, y } = specs[c]; add(id, c, `${poly(c, [[x[0], y[0]], [0, y[0]], [0, y[1]], [x[0], y[1]]])}Z`, WASH); };
  /** A point, if its chart shows it. @param {string} id @param {string} text @param {number} c @param {V} z @param {string} color */
  const dot = (id, text, c, z, color) => { const { x, y } = specs[c]; if (z[0] >= x[0] - EPS && z[0] <= x[1] + EPS && z[1] >= y[0] - EPS && z[1] <= y[1] + EPS) all.push({ id, text, p: px(c, z), color }); };

  /** Where along a time chart to name a curve: the last moment it is still inside. @param {number} c @param {(t: number) => number} g @param {number} latest @returns {V} */
  const lastIn = (c, g, latest) => { const [lo, hi] = specs[c].y; let t = latest; while (t > 0.02 && (g(t) < lo * 0.92 || g(t) > hi * 0.92)) t -= 0.02; return [t, g(t)]; };

  if (mode === 'plan') {
    axes('axes', 0);
    const plan = (/** @type {number} */ t) => planned(s.a, t), feed = (/** @type {number} */ t) => corrected(s.a, s.k, t), meant = (/** @type {number} */ t) => Math.exp(-t);
    keepOff(0, meant);
    if (s.revealed) { keepOff(0, plan); keepOff(0, feed); }
    add('meant', 0, graph(0, meant), `stroke:var(--mute);stroke-width:2;${DASH}`);
    add('plan', 0, s.revealed ? graph(0, plan) : '', `stroke:var(--blue);${CURVE}`);
    add('feed', 0, s.revealed ? graph(0, feed) : '', `stroke:var(--yellow);${CURVE}`);
    if (!s.revealed) dot('goal', 'what the plan expects', 0, [0.7, meant(0.7)], 'ink');
    else {
      dot('plan', 'plan', 0, lastIn(0, plan, 5.5), 'blue');
      dot('feed', 'feedback', 0, lastIn(0, feed, s.a > s.k ? Math.min(2, Math.log(2.5) / (s.a - s.k)) : 2), 'yellow');
    }
  } else if (mode === 'poles') {
    leftHalf('left', 0); axes('axes0', 0); axes('axes1', 1);
    add('x', 1, graph(1, (t) => response(s.p1, s.p2, t), 320), `stroke:var(--yellow);${CURVE}`);
    dot('p2', 'p₂', 0, s.p2, 'yellow'); dot('p1', 'p₁', 0, s.p1, 'yellow');
  } else if (mode === 'gains') {
    // The gains that bring the pendulum to rest, once the reader has found one.
    add('region', 0, s.revealed ? `${poly(0, [[1, 0], [4, 0], [4, 4], [1, 4]])}Z` : '', GREEN_WASH);
    axes('axes0', 0); leftHalf('left', 1); axes('axes1', 1);
    // Where the poles go as k changes and d stays: a pair on the vertical line, or both on the real axis.
    const mid = -s.K[1] / 2;
    add('locus', 1, poly(1, [[mid, -3.5], [mid, 3.5]]) + poly(1, [[-5, 0], [2, 0]]), `stroke:var(--violet);stroke-width:2;${DASH}`);
    lines.push([px(1, [mid, -3.5]), px(1, [mid, 3.5])]);
    const [p, q] = gainPoles(s.K), color = { rest: 'green', stops: 'yellow', swings: 'yellow', falls: 'pink' }[fate(s.K)];
    dot('r2', 'p₂', 1, q, color); dot('r1', 'p₁', 1, p, color);
    dot('K', 'K', 0, s.K, 'yellow');
  } else if (mode === 'reach') {
    const r = reachRank(s.B), AB = pend(s.B);
    add('all', 0, r === 2 ? `${poly(0, [[-3, -3], [3, -3], [3, 3], [-3, 3]])}Z` : '', GREEN_WASH);
    axes('axes', 0);
    add('grow', 0, through(0, [1, 1]), `stroke:var(--pink);stroke-width:1.5;${DASH}`);
    add('die', 0, through(0, [1, -1]), `stroke:var(--blue);stroke-width:1.5;${DASH}`);
    add('line', 0, r === 1 ? through(0, s.B) : '', 'stroke:var(--green);stroke-width:4');
    add('ab', 0, poly(0, [[0, 0], AB]), `stroke:var(--violet);${CURVE}`);
    add('b', 0, poly(0, [[0, 0], s.B]), `stroke:var(--yellow);${CURVE}`);
    lines.push([px(0, [0, 0]), px(0, AB)], [px(0, [0, 0]), px(0, s.B)]);
    dot('grow', 'grows', 0, [-2.2, -2.2], 'pink'); dot('die', 'dies', 0, [2.2, -2.2], 'blue');
    if (r) dot('AB', 'AB', 0, AB, 'violet');
    dot('B', 'B', 0, s.B, 'yellow');
  } else if (mode === 'hidden') {
    const { hidden, output } = SYSTEMS[s.sys], apart = Math.hypot(s.b[0] - FIRST[0], s.b[1] - FIRST[1]) > EPS, same = apart && sameOutput(s);
    axes('axes0', 0); axes('axes1', 1);
    add('same', 0, same && hidden ? through(0, hidden, FIRST) : '', 'stroke:var(--green);stroke-width:3');
    const ya = (/** @type {number} */ t) => output(FIRST, t), yb = (/** @type {number} */ t) => output(s.b, t);
    keepOff(1, ya); keepOff(1, yb);
    add('yb', 1, graph(1, yb), 'stroke:var(--yellow);stroke-width:5');
    add('ya', 1, graph(1, ya), `stroke:var(--blue);${CURVE}`);
    if (!same && apart) dot('yb', 'from b', 1, lastIn(1, yb, 1.1), 'yellow');
    dot('ya', same || !apart ? 'from a and b' : 'from a', 1, lastIn(1, ya, 0.7), 'blue');
    dot('a', 'a', 0, FIRST, 'blue'); dot('b', 'b', 0, s.b, 'yellow');
  } else if (mode === 'frequency') {
    const { size, lag } = reply(s.zeta, s.f);
    axes('axes1', 1);
    add('one', 0, poly(0, [[0, 1], [3, 1]]), AXIS);
    add('down', 0, poly(0, [[s.f, 0], [s.f, size]]), `stroke:var(--yellow);stroke-width:1.5;${DASH}`);
    add('curve', 0, graph(0, (f) => reply(s.zeta, f).size), `stroke:var(--violet);${CURVE}`);
    add('in', 1, graph(1, (t) => Math.cos(s.f * t), 400), 'stroke:var(--blue);stroke-width:2');
    add('out', 1, graph(1, (t) => size * Math.cos(s.f * t - lag), 400), `stroke:var(--yellow);${CURVE}`);
    keepOff(0, (f) => reply(s.zeta, f).size);
    dot('f', 'ω', 0, [s.f, size], 'yellow');
  } else if (mode === 'nyquist') {
    const at0 = (/** @type {number} */ i) => cube(Math.tan((i / 120) * (Math.PI / 2 - 1e-4)));
    const up = Array.from({ length: 121 }, (_, i) => at0(i));
    axes('axes0', 0); leftHalf('left', 1); axes('axes1', 1);
    add('minus', 0, poly(0, up.map(([x, y]) => [x, -y])), `stroke:var(--violet);stroke-width:2;${DASH}`);
    add('plus', 0, poly(0, up), `stroke:var(--violet);${CURVE}`);
    // The direction of travel, on the half with ω > 0.
    const a = px(0, cube(0.42)), b = px(0, cube(0.45)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    add('way', 0, `${path([[a[0] + 9 * u[0], a[1] + 9 * u[1]], [a[0] - 6 * u[0] - 6 * u[1], a[1] - 6 * u[1] + 6 * u[0]], [a[0] - 6 * u[0] + 6 * u[1], a[1] - 6 * u[1] - 6 * u[0]]])}Z`, 'fill:var(--violet);stroke:none');
    lines.push(up.map((z) => px(0, z)), up.map(([x, y]) => px(0, [x, -y])));
    if (s.revealed) closedPoles(-1 / s.q).forEach((z, i) => dot(`c${i + 1}`, '', 1, z, z[0] > 0 ? 'pink' : 'green'));
    dot('q', '−1/k', 0, [s.q, 0], 'yellow');
  } else {
    add('edge', 0, graph(0, (c) => c * c), 'stroke:var(--mute);stroke-width:2');
    axes('axes1', 1);
    // One motion, from the right edge inwards or round and round.
    add('motion', 1, poly(1, Array.from({ length: 241 }, (_, i) => motion([1.8, 0], s.damped, i / 12))), 'stroke:var(--blue);stroke-width:1.5');
    const [c, m] = s.cm, f = s.damped ? 1 : 0, form = rate(s.cm, s.damped);
    let falls = '', other = '';
    if (positive(s.cm)) {
      const root = Math.sqrt(m - c * c);
      // V = (x + cv)² + (m − c²)v² = 1.
      const on = (/** @type {number} */ i) => { const t = (i * Math.PI) / 90, v = Math.sin(t) / root; return /** @type {V} */ ([Math.cos(t) - c * v, v]); };
      const slope = (/** @type {V} */ [x, v]) => form[0] * x * x + form[1] * x * v + form[2] * v * v;
      for (let i = 0; i < 180; i++) {
        const z = on(i), z1 = on(i + 1), down = slope(on(i + 0.5)) < -1e-9;
        const part = poly(1, [z, z1]);
        if (down) falls += part; else other += part;
        if (i % 12 === 0) {
          // The way the motion crosses the ellipse here.
          const flow = [z[1], -z[0] - f * z[1]], l = Math.hypot(flow[0], flow[1]), p = px(1, z), d = [(flow[0] / l) * 20, (-flow[1] / l) * 20], e = /** @type {Pt} */ ([p[0] + d[0], p[1] + d[1]]);
          const head = path([[e[0] - 0.35 * d[0] - 0.2 * d[1], e[1] - 0.35 * d[1] + 0.2 * d[0]], e, [e[0] - 0.35 * d[0] + 0.2 * d[1], e[1] - 0.35 * d[1] - 0.2 * d[0]]]);
          if (slope(z) < -1e-9) falls += path([p, e]) + head; else other += path([p, e]) + head;
        }
      }
    }
    add('other', 1, other, 'stroke:var(--pink);stroke-width:2.5');
    add('falls', 1, falls, 'stroke:var(--green);stroke-width:2.5');
    dot('cm', 'V', 0, s.cm, 'yellow');
  }

  const dots = all.map(({ id, p, color }) => ({ id, p, color }));
  const named = all.filter((a) => a.text).reverse();
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h }, lines,
    boxes: [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 22))],
    labels: named.map((a) => { const [lw, lh] = measure(a.text, LABEL_PX); return { id: a.id, w: lw, h: lh, candidates: aroundPoint(a.p, RADIUS, lw, lh) }; }),
  });
  const labels = named.map((a) => ({ id: a.id, text: a.text, color: a.color, ...placed[a.id] }));
  const captions = charts.map((c, k) => ({ id: `title${k}`, text: titleOf(mode, s, k), left: c.plot.x, cy: c.plot.y - 14 }));
  return { w, h, charts, strokes, dots, labels, captions };
}
/** @param {Mode} mode @param {State} s @param {number} k */
function titleOf(mode, s, k) {
  if (mode === 'hidden' && k === 0) return SYSTEMS[s.sys].name;
  if (mode === 'nyquist' && k === 1 && !s.revealed) return 'poles of the closed loop: hidden';
  return CHARTS[mode][k].title;
}

/** The point of a chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {number} chart @param {Pt} p @returns {V} */
export function pointAt(mode, sc, chart, [x, y]) {
  const f = sc.charts[chart], spec = CHARTS[mode][chart];
  return [spec.x[0] + (x - f.plot.x) / f.kx, spec.y[1] - (y - f.plot.y) / f.ky];
}
