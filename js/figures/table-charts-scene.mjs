// ABOUTME: The charts of the page on universal algebra as data: four modes (law, glue, triple, gate), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (table-charts.mjs) uses the same call. Unit tests:
// scripts/test-table-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'law' | 'glue' | 'triple' | 'gate'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  law: the factor of x; glue: the factor in f
 * @property {number} b  law: the factor of y; glue: the number added in f
 * @property {number} c  law: the number added
 * @property {number} u  glue: the first glued element
 * @property {number} v  glue: the second glued element
 * @property {number} l  triple: the place of the lattice in LATTICES
 * @property {[number, number, number]} z  triple: the elements a, b, c
 * @property {number} f  gate: the first operation
 * @property {number} g  gate: the second operation
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

export const SIZE = 5, RING = 12;
const FIVE = [0, 1, 2, 3, 4];
/** The value of x∘y. @param {State} s @param {number} x @param {number} y */
export const times = ({ a, b, c }, x, y) => (a * x + b * y + c) % SIZE;
/** Which of three laws the table fulfils, by trying all elements. @param {State} s */
export function laws(s) {
  const o = (/** @type {number} */ x, /** @type {number} */ y) => times(s, x, y);
  return { commutative: FIVE.every((x) => FIVE.every((y) => o(x, y) === o(y, x))), associative: FIVE.every((x) => FIVE.every((y) => FIVE.every((z) => o(o(x, y), z) === o(x, o(y, z))))), idempotent: FIVE.every((x) => o(x, x) === x) };
}

/** The map of the figure on the numbers modulo 12. @param {State} s @param {number} x */
export const step = ({ a, b }, x) => (a * x + b) % RING;
/** The classes of the smallest congruence with u ~ v: glue two elements, then their images, and so on. @param {State} s @returns {number[][]} */
export function classes(s) {
  const at = Array.from({ length: RING }, (_, i) => i); let [x, y] = [s.u, s.v];
  for (let i = 0; i <= 2 * RING * RING; i++) { const p = at[x], q = at[y]; if (p !== q) for (let j = 0; j < RING; j++) if (at[j] === q) at[j] = p; [x, y] = [step(s, x), step(s, y)]; }
  return [...new Set(at)].map((k) => at.flatMap((v, j) => (v === k ? [j] : [])));
}

/** Three lattices: the names and places of the elements, and the lines from an element up to the next ones. */
export const LATTICES = [
  { tex: '\\text{the cube}', names: ['0', 'p', 'q', 'r', 's', 't', 'u', '1'], at: /** @type {V[]} */ ([[0, -2.4], [-2, -0.9], [0, -0.9], [2, -0.9], [-2, 0.9], [0, 0.9], [2, 0.9], [0, 2.4]]), up: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 4], [2, 6], [3, 5], [3, 6], [4, 7], [5, 7], [6, 7]] },
  { tex: '\\text{the diamond}', names: ['0', 'p', 'q', 'r', '1'], at: /** @type {V[]} */ ([[0, -2.2], [-2, 0], [0, 0], [2, 0], [0, 2.2]]), up: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4]] },
  { tex: '\\text{the pentagon}', names: ['0', 'p', 'q', 'r', '1'], at: /** @type {V[]} */ ([[0, -2.2], [-1.7, -0.9], [-1.7, 0.9], [1.7, 0], [0, 2.2]]), up: [[0, 1], [1, 2], [0, 3], [2, 4], [3, 4]] },
];
/** Whether x ≤ y. @param {number} l @param {number} x @param {number} y @returns {boolean} */
export const below = (l, x, y) => x === y || LATTICES[l].up.some(([p, q]) => p === x && below(l, q, y));
/** The largest element below both, and the smallest above both. @param {number} l @param {number} x @param {number} y */
export function meet(l, x, y) { const all = LATTICES[l].names.map((_, i) => i).filter((i) => below(l, i, x) && below(l, i, y)); return /** @type {number} */ (all.find((i) => all.every((j) => below(l, j, i)))); }
/** @param {number} l @param {number} x @param {number} y */
export function join(l, x, y) { const all = LATTICES[l].names.map((_, i) => i).filter((i) => below(l, x, i) && below(l, y, i)); return /** @type {number} */ (all.find((i) => all.every((j) => below(l, i, j)))); }
/** The two sides of the distributive law. @param {State} s @returns {[number, number]} */
export const sides = ({ l, z: [a, b, c] }) => [meet(l, a, join(l, b, c)), join(l, meet(l, a, b), meet(l, a, c))];
const placeOf = (/** @type {State} */ s, /** @type {number} */ i) => { const p = LATTICES[s.l].at[s.z[i]], t = [2.6, 0.5, -1.6][i]; return /** @type {V} */ ([p[0] + 0.5 * Math.cos(t), p[1] + 0.5 * Math.sin(t)]); };

const X = 12, Y = 10; // the tables of the two inputs: bit 2x + y is the value at (x, y)
/** Which of the 16 functions of two inputs come from the two operations, put into each other in any way. @param {State} s */
export function made({ f, g }) {
  const all = new Set([X, Y]); const put = (/** @type {number} */ op, /** @type {number} */ p, /** @type {number} */ q) => [0, 1, 2, 3].reduce((r, i) => r | (((op >> (2 * ((p >> i) & 1) + ((q >> i) & 1))) & 1) << i), 0);
  for (let size = 0; size !== all.size;) { size = all.size; for (const p of [...all]) for (const q of [...all]) { all.add(put(f, p, q)); all.add(put(g, p, q)); } }
  return all;
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  law: [{ x: [-1.2, 5], y: [-5, 1.2], square: true, title: '' }],
  glue: [{ x: [-3, 3], y: [-3, 3], square: true, title: '' }],
  triple: [{ x: [-3, 3], y: [-3, 3], square: true, title: '' }],
  gate: [{ x: [0, 4], y: [0, 4], square: true, title: '' }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [420, 340];
const names = (/** @type {string[]} */ ids) => ids.map((id) => ({ id, chart: 0, bare: true }));
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  law: names(FIVE.flatMap((i) => [`r${i}`, `k${i}`, ...FIVE.map((j) => `n${i}${j}`)])),
  glue: [{ id: 'u', name: 'the first yellow point', chart: 0 }, { id: 'v', name: 'the second yellow point', chart: 0 }, ...names(Array.from({ length: RING }, (_, i) => `n${i}`))],
  triple: [{ id: 'a', name: 'a', chart: 0 }, { id: 'b', name: 'b', chart: 0 }, { id: 'c', name: 'c', chart: 0 }, ...names(Array.from({ length: 8 }, (_, i) => `n${i}`))],
  gate: names(Array.from({ length: 16 }, (_, i) => `n${i}`)),
};
/** @typedef {{ key: 'a' | 'b' | 'c' | 'l' | 'f' | 'g', label: string, min: number, max: number, step: number, digits: number }} Slider */
const whole = (/** @type {Slider['key']} */ key, /** @type {string} */ label, /** @type {number} */ min, /** @type {number} */ max) => ({ key, label, min, max, step: 1, digits: 0 });
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  law: [whole('a', '$a$', 0, 4), whole('b', '$b$', 0, 4), whole('c', '$c$', 0, 4)],
  glue: [whole('a', '$a$', 0, 11), whole('b', '$b$', 0, 11)],
  triple: [whole('l', 'lattice', 1, 3)],
  gate: [whole('f', '$f$', 0, 15), whole('g', '$g$', 0, 15)],
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ a: mode === 'glue' ? 1 : 2, b: 1, c: 0, u: 0, v: 4, l: 1, z: [4, 5, 6], f: 8, g: 14 });
/** The state after a slider moved. In another lattice the three points start at the places p, q, r. @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v, ...(key === 'l' && v !== s.l ? { z: v === 1 ? [4, 5, 6] : [1, 2, 3] } : {}) });
const ringAt = (/** @type {number} */ i, r = 2.1) => /** @type {V} */ ([r * Math.sin((2 * Math.PI * i) / RING), r * Math.cos((2 * Math.PI * i) / RING)]);
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  const near = (/** @type {V[]} */ at) => at.reduce((k, p, i) => (Math.hypot(p[0] - z[0], p[1] - z[1]) < Math.hypot(at[k][0] - z[0], at[k][1] - z[1]) ? i : k), 0);
  if (mode === 'glue' && (id === 'u' || id === 'v')) { const k = near(Array.from({ length: RING }, (_, i) => ringAt(i))); return k === (id === 'u' ? s.v : s.u) ? s : { ...s, [id]: k }; }
  const i = 'abc'.indexOf(id); if (mode !== 'triple' || i < 0) return s;
  const k = near(LATTICES[s.l - 1].at), y = /** @type {[number, number, number]} */ ([...s.z]); y[i] = k; return { ...s, z: y };
}
/** The state after `by` steps right and `up` steps up with the arrow keys: round the ring, or to the nearest element in that direction. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'glue') { const d = Math.sign(by + up) || 1, other = id === 'u' ? s.v : s.u; let k = ((id === 'u' ? s.u : s.v) + d + RING) % RING; if (k === other) k = (k + d + RING) % RING; return { ...s, [id]: k }; }
  const i = 'abc'.indexOf(id); if (mode !== 'triple' || i < 0) return s;
  const { at } = LATTICES[s.l - 1], p = at[s.z[i]]; let best = -1, least = Infinity;
  at.forEach((q, k) => { const along = (q[0] - p[0]) * by + (q[1] - p[1]) * up, side = Math.abs((q[0] - p[0]) * up - (q[1] - p[1]) * by), d = along + 2 * side; if (along > 0.1 && d < least) { least = d; best = k; } });
  if (best < 0) return s; const y = /** @type {[number, number, number]} */ ([...s.z]); y[i] = best; return { ...s, z: y };
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const at0 = (/** @type {State} */ s) => ({ ...s, l: s.l - 1 }); // the slider counts the lattices from 1
const el = (/** @type {State} */ s, /** @type {number} */ i) => LATTICES[s.l - 1].names[i];
/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'glue' ? `${s.u} and ${s.v}` : mode === 'triple' ? `a = ${el(s, s.z[0])}, b = ${el(s, s.z[1])}, c = ${el(s, s.z[2])}` : '');
const yes = (/** @type {boolean} */ t) => (t ? 'yes' : 'no');
/** a·x + b with the usual short forms. @param {[number, string][]} parts */
const sum = (parts) => parts.filter(([k]) => k).map(([k, x]) => (x ? `${k === 1 ? '' : k}${x}` : `${k}`)).join('+') || '0';
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'law') { const l = laws(s); return `$x\\circ y=${sum([[s.a, 'x'], [s.b, 'y'], [s.c, '']])}$ modulo $5$. Commutative: ${yes(l.commutative)}. Associative: ${yes(l.associative)}. Idempotent: ${yes(l.idempotent)}.`; }
  if (mode === 'glue') { const k = classes(s).length; return `$f(x)=${sum([[s.a, 'x'], [s.b, '']])}$ modulo $12$. The smallest congruence with $${s.u}\\sim${s.v}$ has $${k}$ ${k === 1 ? 'class' : 'classes'}.`; }
  if (mode === 'triple') { const [p, q] = sides(at0(s)); return `Lattice $${s.l}$, ${['the cube', 'the diamond', 'the pentagon'][s.l - 1]}: $a\\wedge(b\\vee c)=${el(s, p)}$ and $(a\\wedge b)\\vee(a\\wedge c)=${el(s, q)}$.`; }
  const k = made(s).size; return `From $f$ and $g$ one can make $${k}$ of the $16$ functions of two inputs.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const has = (/** @type {State} */ s) => { const l = laws(s), t = Object.entries(l).filter(([, v]) => v).map(([k]) => k); return t.length ? `it is only ${t.join(' and ')}.` : 'it has none of the three laws.'; };
const plusOne = (/** @type {State} */ s) => s.a === 1 && s.b === 1, count = (/** @type {State} */ s) => `there ${classes(s).length === 1 ? 'is $1$ class' : `are $${classes(s).length}$ classes`}.`;
const enough = (/** @type {number} */ f) => made({ ...opening('gate'), f, g: f }).size === 16;
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  law: [
    {
      goal: 'Make the operation commutative, but not associative.',
      check: (s) => { const l = laws(s); return (l.commutative && !l.associative) || (l.commutative ? 'it is commutative and associative.' : 'it is not commutative.'); },
      why: 'You need $a=b$. For $x\\circ y=3x+3y$ you get the mean value of $x$ and $y$, because $3$ is $\\tfrac12$ modulo $5$. A mean value of mean values depends on the order.',
      hint: 'Which factors make $x$ and $y$ equal partners?',
    },
    {
      goal: 'Make it associative, but not commutative.',
      check: (s) => { const l = laws(s); return (l.associative && !l.commutative) || (l.associative ? 'it is associative and commutative.' : 'it is not associative.'); },
      why: 'Only $x\\circ y=x$ and $x\\circ y=y$ do this. For associativity one needs $a^2=a$ and $b^2=b$, so both factors are $0$ or $1$.',
      hint: 'Try factors $0$ and $1$.',
    },
    {
      goal: 'Make it commutative, associative and idempotent.',
      impossible: true,
      check: has,
      why: 'Idempotent and commutative together need $2a=1$ and $c=0$, so $a=b=3$. But $3^2=4$ is not $3$. With other tables it is possible: take the minimum of $x$ and $y$.',
    },
  ],
  glue: [
    {
      goal: 'With $f(x)=x+1$, get exactly $3$ classes.',
      check: (s) => (!plusOne(s) ? 'take $a=1$ and $b=1$.' : classes(s).length === 3 || count(s)),
      why: 'The two points have the distance $3$ on the ring. The classes are the numbers with the same remainder modulo $3$.',
      hint: 'Which distance do the two points need?',
    },
    {
      goal: 'Glue only two elements. All others stay alone.',
      check: (s) => classes(s).length === RING - 1 || count(s),
      why: 'This works if $f$ sends both points to the same place, or if it keeps the pair, for example by an exchange of the two.',
      hint: 'Look for a map with $f(0)=f(6)$.',
    },
    {
      goal: 'With $f(x)=x+1$, get exactly $5$ classes.',
      impossible: true,
      check: (s) => (!plusOne(s) ? 'take $a=1$ and $b=1$.' : count(s)),
      why: 'The map moves the classes in a circle, so all of them have the same size. Their number divides $12$.',
    },
  ],
  triple: [
    {
      goal: 'In the diamond, find $a,b,c$ with two different results.',
      check: (s) => { const [p, q] = sides(at0(s)); return s.l !== 2 ? 'choose lattice $2$.' : p !== q || 'the results are equal.'; },
      why: 'Take the three elements in the middle. Two of them have the join $1$ and the meet $0$. So one side is $a$ and the other is $0$.',
      hint: 'Use the three elements in the middle.',
    },
    {
      goal: 'Find $c\\le a$ with two different results.',
      check: (s) => { const t = at0(s), [p, q] = sides(t); return !below(t.l, s.z[2], s.z[0]) ? '$c$ is not below $a$.' : p !== q || 'the results are equal.'; },
      why: 'This is only possible in the pentagon, with $c=p$ below $a=q$ and $b=r$ on the other side. The pentagon breaks the modular law.',
      hint: 'Try the pentagon, with $b$ on the right.',
    },
    {
      goal: 'In the cube, find $a,b,c$ with two different results.',
      impossible: true,
      check: (s) => (s.l !== 1 ? 'choose lattice $1$.' : 'the results are equal.'),
      why: 'The cube is the lattice of the subsets of a set with three elements. For sets $a\\cap(b\\cup c)=(a\\cap b)\\cup(a\\cap c)$ always holds.',
    },
  ],
  gate: [
    {
      goal: 'Choose $f=g$, and make all $16$ functions from this single one.',
      check: (s) => (s.f !== s.g ? 'take the same number twice.' : made(s).size === 16 || `it makes only $${made(s).size}$.`),
      why: 'Only the numbers $1$ and $7$ do this. They are NOR and NAND. A whole computer can be built from NAND alone.',
      hint: 'It must turn two zeros into $1$, and two ones into $0$.',
    },
    {
      goal: 'Make all $16$ from two functions, although neither is enough alone.',
      check: (s) => (enough(s.f) || enough(s.g) ? 'one of them is enough alone.' : made(s).size === 16 || `they make only $${made(s).size}$.`),
      why: 'For example the number $8$ is “$x$ and $y$”, and the number $3$ is “not $x$”. Together they make NAND.',
      hint: 'Combine “$x$ and $y$”, the number $8$, with a negation.',
    },
    {
      goal: 'Make all $16$ from two functions with $f(0,0)=g(0,0)=0$.',
      impossible: true,
      check: (s) => (s.f % 2 || s.g % 2 ? 'one of them has the value $1$ at $(0,0)$.' : `they make only $${made(s).size}$.`),
      why: 'If all inputs are $0$, each step gives $0$ again. So every function that one makes is $0$ at $(0,0)$, and the constant $1$ is out of reach.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TITLES = { law: 'the table of the operation', glue: 'the map f and the classes', triple: 'a lattice and three elements', gate: 'the 16 functions, made ones in green' };
const range = (/** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => i / n);
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode].map((c) => ({ ...c, title: TITLES[mode] })), w, h, measure), { curve, mark, strokes, px } = fig;
  const DASH = ';stroke-dasharray:5 4';
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const spots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  /** Many separate lines as one stroke. @param {string} id @param {[V, V][]} pairs @param {string} css */
  const lines = (id, pairs, css) => strokes.push({ id, chart: 0, css, d: pairs.map(([a, b]) => { const p = px(0, a), q = px(0, b); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  /** Closed polygons as one stroke; two points give the line between them. @param {string} id @param {V[][]} all @param {string} css */
  const loops = (id, all, css) => strokes.push({ id, chart: 0, css, d: all.filter((zs) => zs.length > 1).map((zs) => `${zs.map((z, i) => { const p = px(0, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')}Z`).join('') });
  /** @type {{ id: string, text: string, color: string, at: V }[]} */
  const said = [];
  /** A filled cell. @param {number} x @param {number} y @param {number} w @param {number} [pad] @returns {V[]} */
  const cell = (x, y, w, pad = 0.04) => [[x + pad, y + pad], [x + w - pad, y + pad], [x + w - pad, y + w - pad], [x + pad, y + w - pad]];
  const HUES = ['yellow', 'green', 'pink', 'violet', 'cyan', 'orange'], soft = (/** @type {string} */ c) => `stroke:none;fill:color-mix(in srgb, var(--${c}) 26%, var(--panel))`;
  if (mode === 'law') {
    FIVE.forEach((k) => loops(`v${k}`, FIVE.flatMap((i) => FIVE.filter((j) => times(s, i, j) === k).map((j) => cell(j, -i - 1, 1))), soft(HUES[k])));
    lines('edge', [[[-1.1, 0], [5, 0]], [[0, 1.1], [0, -5]]], 'stroke:var(--mute);stroke-width:1.5');
    FIVE.forEach((i) => { said.push({ id: `r${i}`, text: String(i), color: 'mute', at: [-0.55, -i - 0.5] }, { id: `k${i}`, text: String(i), color: 'mute', at: [i + 0.5, 0.55] }); FIVE.forEach((j) => said.push({ id: `n${i}${j}`, text: String(times(s, i, j)), color: 'ink', at: [j + 0.5, -i - 0.5] })); });
  } else if (mode === 'glue') {
    let k = 0; for (const c of classes(s)) if (c.length > 1) { const color = HUES[k++ % 6]; loops(`c${k}`, [c.map((i) => ringAt(i))], `stroke:var(--${color});stroke-width:7;stroke-opacity:0.55;stroke-linejoin:round;fill:none`); }
    const tips = /** @type {[V, V][]} */ ([]); let heads = '';
    for (let i = 0; i < RING; i++) { const j = step(s, i), p = ringAt(i), q = ringAt(j); if (i === j) continue; const n = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / n, (q[1] - p[1]) / n], end = /** @type {V} */ ([q[0] - 0.16 * e[0], q[1] - 0.16 * e[1]]); tips.push([p, end]); const [x, y] = px(0, end), m = [x - 8 * e[0], y + 8 * e[1]]; heads += `M${x.toFixed(1)},${y.toFixed(1)}L${(m[0] + 3.5 * e[1]).toFixed(1)},${(m[1] + 3.5 * e[0]).toFixed(1)}L${(m[0] - 3.5 * e[1]).toFixed(1)},${(m[1] - 3.5 * e[0]).toFixed(1)}Z`; }
    lines('map', tips, 'stroke:var(--mute);stroke-width:1.3'); strokes.push({ id: 'heads', chart: 0, css: 'stroke:none;fill:var(--mute)', d: heads });
    spots('dots', Array.from({ length: RING }, (_, i) => ringAt(i)), 'ink', 7);
    for (let i = 0; i < RING; i++) said.push({ id: `n${i}`, text: String(i), color: 'ink', at: ringAt(i, 2.62) });
    mark('u', '', 'yellow', 0, [ringAt(s.u)]); mark('v', '', 'yellow', 0, [ringAt(s.v)]);
  } else if (mode === 'triple') {
    const L = LATTICES[s.l - 1], [p, q] = sides(at0(s)); lines('order', L.up.map(([i, j]) => /** @type {[V, V]} */ ([L.at[i], L.at[j]])), 'stroke:var(--mute);stroke-width:1.5');
    const ring = (/** @type {number} */ i, /** @type {number} */ r) => range(40).map((t) => /** @type {V} */ ([L.at[i][0] + r * Math.cos(2 * Math.PI * t), L.at[i][1] + r * Math.sin(2 * Math.PI * t)]));
    loops('rooms', L.at.map((_, i) => ring(i, 0.22)), 'stroke:var(--mute);stroke-width:1.5;fill:var(--panel2)');
const half = (/** @type {number} */ i, /** @type {number} */ from) => range(20).map((t) => /** @type {V} */ ([L.at[i][0] + 0.29 * Math.cos(from + Math.PI * t), L.at[i][1] + 0.29 * Math.sin(from + Math.PI * t)]));
    curve('left', 0, half(p, Math.PI / 2), 'stroke:var(--green);stroke-width:5', false); curve('right', 0, half(q, -Math.PI / 2), 'stroke:var(--violet);stroke-width:5', false);
    L.names.forEach((n, i) => said.push({ id: `n${i}`, text: n, color: 'ink', at: L.at[i] }));
  } else {
    const all = made(s), spot = (/** @type {number} */ i) => /** @type {V} */ ([i % 4, 3 - Math.floor(i / 4)]);
    const bits = (/** @type {number} */ i) => [0, 1, 2, 3].map((k) => ({ on: (i >> k) & 1, z: cell(spot(i)[0] + 0.42 + 0.22 * (k & 1), spot(i)[1] + 0.52 - 0.22 * (k >> 1), 0.22, 0.015) }));
    const rooms = (/** @type {boolean} */ t) => Array.from({ length: 16 }, (_, i) => i).filter((i) => all.has(i) === t);
    loops('made', rooms(true).map((i) => cell(...spot(i), 1)), soft('green')); loops('rest', rooms(false).map((i) => cell(...spot(i), 1)), 'stroke:none;fill:var(--panel2)');
    loops('ones', Array.from({ length: 16 }, (_, i) => i).flatMap((i) => bits(i).filter((b) => b.on).map((b) => b.z)), 'stroke:var(--mute);stroke-width:1;fill:var(--ink)'); loops('zeros', Array.from({ length: 16 }, (_, i) => i).flatMap((i) => bits(i).filter((b) => !b.on).map((b) => b.z)), 'stroke:var(--mute);stroke-width:1;fill:none');
    loops('chosen', [s.f, s.g].map((i) => cell(...spot(i), 1, 0.05)), 'stroke:var(--yellow);stroke-width:3;fill:none');
    for (let i = 0; i < 16; i++) said.push({ id: `n${i}`, text: String(i), color: 'ink', at: [spot(i)[0] + 0.22, spot(i)[1] + 0.52] });
  }
  if (mode === 'triple') for (const [i, id, color] of /** @type {const} */ ([[0, 'a', 'yellow'], [1, 'b', 'pink'], [2, 'c', 'cyan']])) mark(id, id, color, 0, [placeOf(at0(s), i)]);
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t) => /** @type {[number, number]} */ ([8 * t.length, 17]));
  for (const { id, text, color, at } of said) { const [cx, cy] = px(0, at), [a, b] = size(text, 14); out.labels.push({ id, text, color, cx, cy, box: { x: cx - a / 2, y: cy - b / 2, w: a, h: b }, ok: true }); }
  if (mode === 'triple') {
    // The names a, b, c stand beside their points, clear of the lines, the elements and the other points.
    const L = LATTICES[s.l - 1], at = L.at.map((z) => px(0, z)), dots = [0, 1, 2].map((i) => px(0, placeOf(at0(s), i))), done = /** @type {V[]} */ ([]);
    const far = (/** @type {V} */ z, /** @type {V} */ p, /** @type {V} */ q) => { const e = [q[0] - p[0], q[1] - p[1]], t = Math.max(0, Math.min(1, ((z[0] - p[0]) * e[0] + (z[1] - p[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2))); return Math.hypot(z[0] - p[0] - t * e[0], z[1] - p[1] - t * e[1]); };
    dots.forEach((d, i) => {
      let best = d, most = -Infinity; for (let k = 0; k < 24; k++) for (const r of [15, 19]) { const z = /** @type {V} */ ([d[0] + r * Math.cos((k * Math.PI) / 12), d[1] + r * Math.sin((k * Math.PI) / 12)]); const v = Math.min(...L.up.map(([p, q]) => far(z, at[p], at[q])), ...at.map((p) => Math.hypot(z[0] - p[0], z[1] - p[1]) - 13), ...dots.map((p, j) => (j === i ? 9 : Math.hypot(z[0] - p[0], z[1] - p[1]) - 6)), ...done.map((p) => Math.hypot(z[0] - p[0], z[1] - p[1]) - 10)) - r / 20; if (v > most + 1e-9) { most = v; best = z; } }
      done.push(best); const l = out.labels.find((x) => x.id === 'abc'[i]); if (l) { l.cx = best[0]; l.cy = best[1]; l.box = { ...l.box, x: best[0] - l.box.w / 2, y: best[1] - l.box.h / 2 }; }
    });
  }
  for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // pictures, not plots: no axes
  return out;
}
