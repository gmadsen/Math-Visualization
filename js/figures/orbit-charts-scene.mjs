// ABOUTME: The charts of the page on arithmetic dynamics as data: four modes (points, clock, height, bits), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (orbit-charts.mjs) uses the same call. Unit tests:
// scripts/test-orbit-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'points' | 'clock' | 'height' | 'bits'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  points: c = a/b²
 * @property {number} b  points: see a
 * @property {number} m  clock: the modulus
 * @property {number} c  clock: the constant in x² + c
 * @property {number} p  height: the numerator of the start
 * @property {number} q  height: its denominator
 * @property {number} x  bits: the first start
 * @property {number} y  bits: the second start
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { a = Math.abs(a); while (b) [a, b] = [b, a % b]; return a; };
/** All rational points with a finite orbit under x² + a/b², as whole numbers k over a common denominator, with the place each one goes to. If the reduced denominator of c is not a square there are none. @param {number} a @param {number} b */
export function finite(a, b) {
  const g = gcd(a, b * b) || 1, num = a / g, den = Math.round(Math.sqrt((b * b) / g));
  /** @type {Map<number, number>} */ const to = new Map();
  if (den * den !== (b * b) / g) return { den: 1, to };
  // x = k/den goes to (k² + num)/den², which must have the denominator den again. Large points run away.
  const R = Math.ceil(den * (0.5 + Math.sqrt(0.25 + Math.abs(num) / den ** 2))) + 1, next = (/** @type {number} */ k) => ((k * k + num) % den === 0 ? (k * k + num) / den : NaN);
  for (let k = -R; k <= R; k++) { const seen = new Set(); let x = k; while (!seen.has(x) && Math.abs(x) <= R) { seen.add(x); x = next(x); } if (seen.has(x)) to.set(k, next(k)); }
  return { den, to };
}
/** The cycles among them. @param {Map<number, number>} to */
export function cycles(to) { /** @type {number[][]} */ const out = []; const done = new Set(); for (const k of to.keys()) { const path = []; let x = k; while (!done.has(x)) { done.add(x); path.push(x); x = /** @type {number} */ (to.get(x)); } const i = path.indexOf(x); if (i >= 0) out.push(path.slice(i)); } return out; }

/** The orbit of 0 under x² + c on a clock with m hours, until it repeats: its values, and where the cycle starts. @param {State} s */
export function clock({ m, c }) { const seen = [0]; let x = c % m; while (!seen.includes(x)) { seen.push(x); x = (x * x + c) % m; } return { values: seen, start: seen.indexOf(x) }; }

const bigGcd = (/** @type {bigint} */ a, /** @type {bigint} */ b) => { if (a < 0n) a = -a; while (b) [a, b] = [b, a % b]; return a; };
/** The natural logarithm of a large whole number ≥ 1. @param {bigint} n */
const logBig = (n) => { const t = n.toString(); return t.length < 16 ? Math.log(Number(n)) : (t.length - 15) * Math.LN10 + Math.log(Number(t.slice(0, 15))); };
export const STEPS = 8;
/** h(φⁿ(p/q))/2ⁿ for n = 0, …, last and φ(x) = x² − 29/16. @param {number} p @param {number} q @param {number} [last] */
export function heights(p, q, last = STEPS) { let a = BigInt(p), b = BigInt(q); const out = []; for (let n = 0; n <= last; n++) { const g = bigGcd(a, b); a /= g; b /= g; const t = a < 0n ? -a : a; out.push(logBig(t > b ? t : b) / 2 ** n); [a, b] = [16n * a * a - 29n * b * b, 16n * b * b]; } return out; }
/** Whether p/q has a finite orbit under it. @param {number} p @param {number} q */
export const small = (p, q) => { const x = (4 * p) / q; return finite(-29, 4).to.has(x); };
/** The canonical height as a sum of three parts: how fast x runs away in the usual distance, the odd primes of the denominator, and the prime 2 (the only one that divides a denominator of the map). @param {number} p @param {number} q */
export function canonical(p, q) {
  if (small(p, q)) return 0;
  const g = gcd(p, q); let x = p / q, far = 0, odd = q / g, twos = 0;
  for (let n = 0; n < 60; n++) { if (Math.abs(x) > 1e8) { far = Math.log(Math.abs(x)) / 2 ** n; break; } x = x * x - 29 / 16; }
  while (odd % 2 === 0) { odd /= 2; twos++; }
  return far + Math.log(odd) + (twos === 2 ? 0 : Math.max(twos, 2) * Math.LN2); // an odd number over 4 keeps its denominator; without a 4, one step gives 16 = 2⁴
}

export const LENGTH = 8;
/** The parities of x, φ(x), φ²(x), … for φ(x) = (x² − x)/2. @param {number} x @param {number} [n] */
export function parities(x, n = LENGTH) { let v = BigInt(x); return Array.from({ length: n }, () => { const r = Number(v % 2n); v = (v * v - v) / 2n; return r; }); }
/** The number of first places at which two starts agree. @param {State} s */
export function agree({ x, y }) { const a = parities(x), b = parities(y), i = a.findIndex((v, k) => v !== b[k]); return i < 0 ? LENGTH : i; }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  points: [{ x: [-4.2, 4.2], y: [-0.25, 4], title: 'arrows from x to x² + c', every: { x: 1, y: 9 } }],
  clock: [{ x: [-0.3, 13], y: [-1.2, 31.5], title: 'the orbit of 0, step by step', every: { x: 1, y: 5 } }],
  height: [{ x: [-0.2, STEPS + 0.2], y: [-0.15, 4], title: 'height after n steps, divided by 2ⁿ', every: { x: 1, y: 1 } }],
  bits: [{ x: [-0.5, LENGTH - 0.5], y: [0, 3], title: 'odd (filled) or even, step by step', every: { x: 1, y: 9 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'bits' ? [640, 200] : [640, 290]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { points: [], clock: [], height: [], bits: [{ id: 'n-x', chart: 0, bare: true }, { id: 'n-y', chart: 0, bare: true }] };
/** @typedef {{ key: 'a' | 'b' | 'm' | 'c' | 'p' | 'q' | 'x' | 'y', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  points: [{ key: 'a', label: '$a$', min: -40, max: 4, step: 1, digits: 0 }, { key: 'b', label: '$b$', min: 2, max: 4, step: 1, digits: 0 }],
  clock: [{ key: 'm', label: 'hours $m$', min: 2, max: 31, step: 1, digits: 0 }, { key: 'c', label: '$c$', min: 0, max: 30, step: 1, digits: 0 }],
  height: [{ key: 'p', label: '$p$', min: -12, max: 12, step: 1, digits: 0 }, { key: 'q', label: '$q$', min: 1, max: 6, step: 1, digits: 0 }],
  bits: [{ key: 'x', label: '$x$', min: 0, max: 31, step: 1, digits: 0 }, { key: 'y', label: '$y$', min: 0, max: 31, step: 1, digits: 0 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: -28, b: 4, m: 10, c: 2, p: 1, q: 2, x: 5, y: 6 });
/** The state after a slider moved. On a clock with m hours the constant is below m. @param {Mode} mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (mode, s, key, v) => { const o = { ...s, [key]: v }; return mode === 'clock' ? { ...o, c: Math.min(o.c, o.m - 1) } : o; };
/** No point of these charts can be dragged. @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z @returns {State} */
export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _by @param {number} _up @returns {State} */
export const nudged = (_mode, s, _id, _by, _up) => s;
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

/** What a screen reader says about moving points: there are none. @param {Mode} _mode @param {State} _s */
export const describe = (_mode, _s) => '';
/** A fraction in lowest terms, in TeX. @param {number} a @param {number} b */
const frac = (a, b) => { const g = gcd(a, b) || 1, n = a / g, d = b / g; return d === 1 ? String(n) : `${n < 0 ? '-' : ''}\\tfrac{${Math.abs(n)}}{${d}}`; };
/** The lengths of the cycles, longest first. @param {State} s */
const lengths = (s) => cycles(finite(s.a, s.b).to).map((c) => c.length).sort((x, y) => y - x);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'points') { const n = finite(s.a, s.b).to.size, L = lengths(s); return `$c=${frac(s.a, s.b * s.b)}$: ${n === 0 ? 'no rational number has a finite orbit.' : `$${n}$ rational ${n === 1 ? 'number has' : 'numbers have'} a finite orbit. ${L.length === 1 ? `There is one cycle, of length $${L[0]}$.` : `The cycles have the lengths $${L.join('$, $')}$.`}`}`; }
  if (mode === 'clock') { const { values, start } = clock(s); return `The orbit has $${values.length}$ different values. ${start === 0 ? `It comes back to $0$ after $${values.length}$ ${values.length === 1 ? 'step' : 'steps'}.` : `After $${start}$ ${start === 1 ? 'step' : 'steps'} it runs in a cycle of length $${values.length - start}$.`}`; }
  if (mode === 'height') { const h = heights(s.p, s.q)[0]; return `The start is $x=${frac(s.p, s.q)}$ with the height $${h.toFixed(3)}$. Its canonical height is ${small(s.p, s.q) ? '$0$: the orbit is finite.' : `about $${canonical(s.p, s.q).toFixed(3)}$.`}`; }
  const n = agree(s); return s.x === s.y ? 'The two starts are the same.' : `The two rows agree ${n === 0 ? 'at no first place' : n === 1 ? 'at the first place' : `at the first $${n}$ places`}. The difference of the starts is $${Math.abs(s.x - s.y)}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  points: [
    {
      goal: 'Find a $c$ with a cycle of length $3$.',
      check: (s) => lengths(s).includes(3) || (lengths(s).length ? `the longest cycle has the length $${lengths(s)[0]}$.` : 'there is no cycle at all.'),
      why: 'For $c=-\\tfrac{29}{16}$ the points $-\\tfrac14,-\\tfrac74,\\tfrac54$ go round. There are infinitely many such $c$, but the others have larger denominators.',
      hint: 'Take $b=4$ and a value of $a$ near $-28$.',
    },
    {
      goal: 'Find a $c$ with $8$ numbers of finite orbit, but without a cycle of length $3$.',
      check: (s) => { const n = finite(s.a, s.b).to.size; return n !== 8 ? `there ${n === 1 ? 'is' : 'are'} $${n}$.` : !lengths(s).includes(3) || 'there is a cycle of length $3$.'; },
      why: 'For $c=-\\tfrac{21}{16}$ there are two fixed points and a cycle of length $2$. The four other numbers are the opposite ones, and they fall into the cycles after one step.',
      hint: 'Keep $b=4$ and make $a$ larger.',
    },
    {
      goal: 'Find a $c$ with a cycle of length $4$.',
      impossible: true,
      check: (s) => (lengths(s).length ? `the longest cycle has the length $${lengths(s)[0]}$.` : 'there is no cycle at all.'),
      why: 'Patrick Morton proved in 1998 that no rational $c$ has a rational cycle of length $4$, not only for the $c$ of this figure. Such cycles are the rational points of a curve, and one can find all of them.',
    },
  ],
  clock: [
    {
      goal: 'Let the orbit come back to $0$, with $m\\ge5$ and $c\\ne0$.',
      check: (s) => (s.m < 5 ? '$m$ is too small.' : s.c === 0 ? 'here $c=0$.' : clock(s).start === 0 || `it comes back to $${clock(s).values[clock(s).start]}$, not to $0$.`),
      why: 'For example $c=m-1$ gives $0\\to-1\\to0$. Then $0$ lies on the cycle.',
      hint: 'What happens for $c=m-1$?',
    },
    {
      goal: 'Find an orbit with at least $10$ different values.',
      check: (s) => clock(s).values.length >= 10 || `it has $${clock(s).values.length}$.`,
      why: 'This is rare here. For a map chosen by chance one expects about $1.25\\sqrt m$ different values, for $m=31$ about $7$.',
      hint: 'Try prime numbers such as $m=29$ or $m=31$.',
    },
    {
      goal: 'Find an orbit that never repeats.',
      impossible: true,
      check: (s) => `it repeats after $${clock(s).values.length}$ steps.`,
      why: 'There are only $m$ values. After $m$ steps at the latest, one of them must come again, and from there on everything repeats.',
    },
  ],
  height: [
    {
      goal: 'Find a start with canonical height $0$.',
      check: (s) => small(s.p, s.q) || `it is about $${canonical(s.p, s.q).toFixed(3)}$.`,
      why: 'These are exactly the eight numbers with a finite orbit: $\\pm\\tfrac14,\\pm\\tfrac34,\\pm\\tfrac54,\\pm\\tfrac74$.',
      hint: 'Use the last figure with $c=-\\tfrac{29}{16}$.',
    },
    {
      goal: 'Find a start whose canonical height is between $0$ and $1$, but not $0$.',
      check: (s) => { const v = canonical(s.p, s.q); return (v > 0 && v < 1) || (v === 0 ? 'it is $0$.' : `it is about $${v.toFixed(3)}$.`); },
      why: 'For $\\tfrac94$ and $\\tfrac{11}4$ the denominator stays small for some steps. Such cases are rare.',
      hint: 'Which denominator had the finite orbits?',
    },
    {
      goal: 'Find a start $x$ such that the canonical height of $x^2-\\tfrac{29}{16}$ is not twice that of $x$.',
      impossible: true,
      check: () => 'it is twice as large.',
      why: 'One step moves all points of the curve one place to the left and doubles them. The limit doubles, too. This rule holds exactly, while for the usual height it holds only up to a bounded error.',
    },
  ],
  bits: [
    {
      goal: 'Find an $x$ whose row begins with odd, even, odd, odd.',
      check: (s) => parities(s.x, 4).join('') === '1011' || 'the first row begins in another way.',
      why: 'Among the numbers from $0$ to $15$ there is exactly one for each beginning with four places. Here it is $13$, and $29=13+16$ has the same beginning.',
      hint: '$x$ must be odd.',
    },
    {
      goal: 'Find two different starts whose rows agree at the first four places.',
      check: (s) => (s.x === s.y ? 'the starts are the same.' : agree(s) >= 4 || `they agree only at the first $${agree(s)}$.`),
      why: 'This happens exactly if the difference is divisible by $16$. In the $2$-adic distance such numbers are close to each other.',
      hint: 'Which differences are divisible by a high power of $2$?',
    },
    {
      goal: 'Find two different starts whose rows agree at the first five places.',
      impossible: true,
      check: (s) => (s.x === s.y ? 'the starts are the same.' : `they agree only at the first $${agree(s)}$.`),
      why: 'The difference must be divisible by $32$, but both starts are below $32$. The $32$ starts have $32$ different beginnings, so each beginning occurs once.',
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
  if (mode === 'points') {
    const { den, to } = finite(s.a, s.b), C = cycles(to), on = new Set(C.flat());
    /** Half an ellipse from u to v with an arrow head in the middle; a small loop for a fixed point. @param {number} u @param {number} v @returns {string} */
    const arc = (u, v) => {
      const [x0, y0] = px(0, [u, 0]); if (u === v) return `M${x0.toFixed(1)},${y0.toFixed(1)}c-16,-32 16,-32 0,0`;
      const [x1] = px(0, [v, 0]), r = Math.abs(x1 - x0) / 2, high = Math.min(Math.max(9, r * (x1 > x0 ? 1.7 : 1.2)), y0 - px(0, [0, 4])[1] - 6), mid = (x0 + x1) / 2, w = x1 > x0 ? 1 : -1, y = y0 - high;
      return `M${x0.toFixed(1)},${y0.toFixed(1)}A${r.toFixed(1)},${high.toFixed(1)} 0 0 ${w > 0 ? 1 : 0} ${x1.toFixed(1)},${y0.toFixed(1)}M${(mid - 5 * w).toFixed(1)},${(y - 5).toFixed(1)}L${(mid + 4 * w).toFixed(1)},${y.toFixed(1)}L${(mid - 5 * w).toFixed(1)},${(y + 5).toFixed(1)}`;
    };
    for (const [id, cyc, css] of /** @type {[string, boolean, string][]} */ ([['tails', false, 'stroke:var(--blue);stroke-width:1.8;fill:none'], ['cycles', true, 'stroke:var(--yellow);stroke-width:2.6;fill:none']])) strokes.push({ id, chart: 0, css, d: [...to].filter(([k]) => on.has(k) === cyc).map(([k, l]) => arc(k / den, l / den)).join('') });
    dots('others', [...to.keys()].filter((k) => !on.has(k)).map((k) => [k / den, 0]), 'blue', 9); dots('round', [...on].map((k) => [k / den, 0]), 'yellow', 10);
  } else if (mode === 'clock') {
    const { values, start } = clock(s), at = values.map((v, n) => /** @type {V} */ ([n, v])), back = /** @type {V} */ ([values.length, values[start]]);
    curve('tail', 0, at.slice(0, start + 1), 'stroke:var(--blue);stroke-width:2.5', false); curve('cycle', 0, [...at.slice(start), back], 'stroke:var(--yellow);stroke-width:2.5', false);
    curve('again', 0, [[start, values[start]], back], 'stroke:var(--pink);stroke-width:1.6;stroke-dasharray:5 4', false);
    dots('first', at.slice(0, start), 'blue', 9); dots('round', at.slice(start), 'yellow', 9); dots('back', [back], 'pink', 9);
  } else if (mode === 'height') {
    const at = heights(s.p, s.q).map((v, n) => /** @type {V} */ ([n, v])); curve('limit', 0, [[0, canonical(s.p, s.q)], [STEPS, canonical(s.p, s.q)]], 'stroke:var(--pink);stroke-width:1.8;stroke-dasharray:5 4', false);
    curve('heights', 0, at, 'stroke:var(--blue);stroke-width:2', false); dots('dots', at, 'yellow', 9);
  } else {
    for (const [id, start, y] of /** @type {[string, number, number][]} */ ([['x', s.x, 2.2], ['y', s.y, 0.9]])) {
      const row = parities(start); dots(`${id}-rim`, row.map((_, n) => [n, y]), 'yellow', 19); dots(`${id}-even`, row.flatMap((v, n) => (v ? [] : [/** @type {V} */ ([n, y])])), 'inset', 14.5);
    }
    const n = agree(s); if (n < LENGTH) strokes.push({ id: 'differ', chart: 0, css: 'stroke:var(--pink);stroke-width:2;stroke-dasharray:5 4', d: (([a, b]) => `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`)([px(0, [n - 0.5, 0.05]), px(0, [n - 0.5, 2.95])]) });
  }
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t) => /** @type {[number, number]} */ ([8 * t.length, 17]));
  if (mode === 'bits') for (const [id, text, y] of /** @type {[string, string, number][]} */ ([['n-x', 'x', 2.2], ['n-y', 'y', 0.9]])) { const [a, b] = size(text, 14), [x0, cy] = px(0, [-0.5, y]), cx = x0 - a / 2 - 8; out.labels.push({ id, text, color: 'yellow', cx, cy, box: { x: cx - a / 2, y: cy - b / 2, w: a, h: b }, ok: true }); }
  if (mode === 'points' || mode === 'bits') for (const c of out.charts) { c.spines = c.spines.filter((l) => Math.abs(l[0][1] - l[l.length - 1][1]) < 0.5); c.ticks = c.ticks.filter((l) => Math.abs(l[0][0] - l[1][0]) < 0.5); const low = c.plot.y + c.plot.h; c.tickLabels = c.tickLabels.filter((t) => t.box.y > low); } // only the horizontal axis
  return out;
}
