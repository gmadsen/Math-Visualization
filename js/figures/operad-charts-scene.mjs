// ABOUTME: The charts of the page on operads as data: four modes (graft, pentagon, swap, mirror), each with its mathematics,
// ABOUTME: its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (operad-charts.mjs) uses the same call. Unit tests:
// scripts/test-operad-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'graft' | 'pentagon' | 'swap' | 'mirror'} Mode */
/**
 * @typedef {object} State
 * @property {number} m  graft: the inputs of the lower operation
 * @property {number} i  graft: the input that is used
 * @property {number} n  graft: the inputs of the upper operation
 * @property {number} x  pentagon: the point, to the right
 * @property {number} y  pentagon: the point, upward
 * @property {number} u  swap: the centre of the second disc, to the right; the first one is opposite
 * @property {number} v  swap: the same, upward
 * @property {number} turn  swap: the angle by which the second disc has run around the centre, in degrees
 * @property {boolean} flat  swap: has it stayed on the horizontal line?
 * @property {number} p  mirror: the number of the first operad
 * @property {number} q  mirror: the number of the second operad
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The five corners of the pentagon in order, each with its two brackets as intervals of the letters 0 to 3. Neighbours share one. */
export const CORNERS = /** @type {{ name: string, pair: [string, string] }[]} */ ([
  { name: '((ab)c)d', pair: ['01', '02'] }, { name: '(a(bc))d', pair: ['02', '12'] }, { name: 'a((bc)d)', pair: ['12', '13'] },
  { name: 'a(b(cd))', pair: ['13', '23'] }, { name: '(ab)(cd)', pair: ['23', '01'] },
]);
export const corner = (/** @type {number} */ k) => /** @type {V} */ ([Math.cos(Math.PI / 2 + (2 * Math.PI * k) / 5), Math.sin(Math.PI / 2 + (2 * Math.PI * k) / 5)]);
/** The bracket that the side from corner k to corner k+1 keeps. @param {number} k */
export const sideOf = (k) => /** @type {string} */ (CORNERS[k].pair.find((b) => CORNERS[(k + 1) % 5].pair.includes(b)));
/**
 * The lengths of the brackets at a point of the pentagon. The pentagon is cut into five quadrilaterals, one per corner: from the
 * centre over the middles of two sides to the corner. On each of them the two lengths run from 0 to 1.
 * @param {V} z @returns {Record<string, number>}
 */
export function lengths([x, y]) {
  const r = Math.hypot(x, y); if (r < 1e-9) return {};
  const a = (Math.atan2(y, x) - Math.PI / 2 + 4 * Math.PI) % (2 * Math.PI), k = Math.round(a / ((2 * Math.PI) / 5)) % 5;
  const c = corner(k), before = corner((k + 4) % 5), after = corner((k + 1) % 5), M = [(c[0] + before[0]) / 2, (c[1] + before[1]) / 2], N = [(c[0] + after[0]) / 2, (c[1] + after[1]) / 2];
  // Solve z = s·M + t·N + s·t·(c − M − N) for s, t by Newton's method.
  const D = [c[0] - M[0] - N[0], c[1] - M[1] - N[1]]; let s = 0.5, t = 0.5;
  for (let i = 0; i < 30; i++) {
    const f = [s * M[0] + t * N[0] + s * t * D[0] - x, s * M[1] + t * N[1] + s * t * D[1] - y], A = M[0] + t * D[0], B = N[0] + s * D[0], C = M[1] + t * D[1], E = N[1] + s * D[1], det = A * E - B * C;
    s -= (f[0] * E - f[1] * B) / det; t -= (A * f[1] - C * f[0]) / det;
  }
  const clean = (/** @type {number} */ v) => (v < 1e-3 ? 0 : v > 1 - 1e-3 ? 1 : v), out = /** @type {Record<string, number>} */ ({});
  if (clean(s)) out[sideOf((k + 4) % 5)] = clean(s);
  if (clean(t)) out[sideOf(k)] = clean(t);
  return out;
}
/** The point of the pentagon nearest to z on the way to the centre. @param {V} z @returns {V} */
export function into([x, y]) {
  const h = Math.cos(Math.PI / 5); let worst = 1;
  for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + (2 * Math.PI * (k + 0.5)) / 5; worst = Math.max(worst, (x * Math.cos(a) + y * Math.sin(a)) / h); }
  return [x / worst, y / worst];
}
/** The products as text: brackets of length 0 are left out. @param {Record<string, number>} l */
export function bracketed(l) {
  const open = [0, 0, 0, 0], shut = [0, 0, 0, 0]; for (const b of Object.keys(l)) { open[+b[0]]++; shut[+b[1]]++; }
  return ['a', 'b', 'c', 'd'].map((x, i) => '('.repeat(open[i]) + x + ')'.repeat(shut[i])).join('');
}
export const GAP = 0.35; // the radius of the two small discs
/** Moves the second disc in a straight line to z as far as the discs keep apart and inside. @param {State} s @param {V} z @returns {State} */
export function slide(s, z) {
  let { u, v, turn, flat } = s; const n = 100, [a, b] = [u, v];
  for (let i = 1; i <= n; i++) {
    const x = a + ((z[0] - a) * i) / n, y = b + ((z[1] - b) * i) / n, r = Math.hypot(x, y);
    if (r < GAP - 1e-9 || r > 1 - GAP + 1e-9) return { ...s, u, v, turn, flat };
    turn += (Math.atan2(u * y - v * x, u * x + v * y) * 180) / Math.PI; [u, v] = [x, y]; if (Math.abs(y) > 1e-9) flat = false;
  }
  return { ...s, u: z[0], v: z[1], turn, flat };
}
/** The operads of the mirror: name, the numbers of independent operations, the series, and its partner. */
export const OPERADS = [
  { name: 'As', dims: (/** @type {number} */ n) => fact(n), f: (/** @type {number} */ x) => (x < 1 ? x / (1 - x) : NaN), dual: 0 },
  { name: 'Com', dims: () => 1, f: (/** @type {number} */ x) => Math.exp(x) - 1, dual: 2 },
  { name: 'Lie', dims: (/** @type {number} */ n) => fact(n - 1), f: (/** @type {number} */ x) => (x < 1 ? -Math.log(1 - x) : NaN), dual: 1 },
  { name: 'Mag', dims: (/** @type {number} */ n) => (fact(n) * choose(2 * n - 2, n - 1)) / n, f: (/** @type {number} */ x) => (x <= 0.25 ? (1 - Math.sqrt(1 - 4 * x)) / 2 : NaN), dual: 4 },
  { name: 'Nil', dims: (/** @type {number} */ n) => (n <= 2 ? n : 0), f: (/** @type {number} */ x) => (x >= -0.5 ? x + x * x : NaN), dual: 3 },
];
const fact = (/** @type {number} */ n) => { let p = 1; for (let i = 2; i <= n; i++) p *= i; return p; };
const choose = (/** @type {number} */ n, /** @type {number} */ k) => { let p = 1; for (let i = 1; i <= k; i++) p = (p * (n - k + i)) / i; return p; };
export const mirrored = (/** @type {State} */ s) => OPERADS[s.p - 1].dual === s.q - 1;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  graft: [{ x: [0, 8], y: [0, 4], title: '' }],
  pentagon: [{ x: [-1.2, 1.2], y: [-1.05, 1.2], square: true, title: '' }, { x: [-0.4, 3.4], y: [-1.2, 2.6], square: true, title: '' }],
  swap: [{ x: [-1.1, 1.1], y: [-1.1, 1.1], square: true, title: '' }],
  mirror: [{ x: [-1.5, 1.5], y: [-1.5, 1.5], square: true, title: '', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'graft' ? [640, 360] : mode === 'pentagon' ? [640, 360] : [420, 400]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  graft: [...Array.from({ length: 7 }, (_, j) => ({ id: `n${j + 1}`, chart: 0, bare: true })), { id: 'mu', chart: 0, bare: true }, { id: 'nu', chart: 0, bare: true }],
  pentagon: [...['a', 'b', 'c', 'd'].map((id) => ({ id, chart: 1, bare: true })), { id: 'at', name: 'the point', chart: 0 }],
  swap: [{ id: 'na', chart: 0, bare: true }, { id: 'nb', chart: 0, bare: true }, { id: 'two', name: 'the disc b', chart: 0 }],
  mirror: [],
};
/** @typedef {{ key: 'm' | 'i' | 'n' | 'p' | 'q', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  graft: [{ key: 'm', label: 'inputs of $\\mu$', min: 2, max: 4, step: 1, digits: 0 }, { key: 'i', label: '$i$', min: 1, max: 4, step: 1, digits: 0 }, { key: 'n', label: 'inputs of $\\nu$', min: 1, max: 4, step: 1, digits: 0 }],
  pentagon: [],
  swap: [],
  mirror: [{ key: 'p', label: 'first operad', min: 1, max: 5, step: 1, digits: 0 }, { key: 'q', label: 'second operad', min: 1, max: 5, step: 1, digits: 0 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ m: 2, i: 1, n: 2, x: -0.3, y: 0.55, u: 0.5, v: 0, turn: 0, flat: true, p: 2, q: 4 });
/** The state after a slider moved. @param {Mode} mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export function set(mode, s, key, v) { const t = { ...s, [key]: v }; return mode === 'graft' ? { ...t, i: Math.min(t.i, t.m) } : t; }
const grid = (/** @type {number} */ v) => +(Math.round(v / 0.05) * 0.05).toFixed(2) + 0;
/** The state after a point was moved to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export function moved(mode, s, _id, z) {
  if (mode === 'swap') return slide(s, [grid(z[0]), grid(z[1])]);
  if (mode !== 'pentagon') return s;
  let w = into(z); const spots = [/** @type {V} */ ([0, 0]), ...CORNERS.map((_, k) => corner(k))];
  for (const c of spots) if (Math.hypot(w[0] - c[0], w[1] - c[1]) < 0.09) w = c; // the centre and the corners catch the point
  return { ...s, x: w[0], y: w[1] };
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'swap') return slide(s, [grid(s.u + by / 20), grid(s.v + up / 20)]);
  if (mode !== 'pentagon') return s;
  const next = moved(mode, s, id, [s.x + by / 10, s.y + up / 10]);
  // A step that ends where it began, because the centre or a corner holds the point, is made a little longer.
  return Math.hypot(next.x - s.x, next.y - s.y) < 1e-9 ? moved(mode, s, id, [s.x + by / 6, s.y + up / 6]) : next;
}
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const full = (/** @type {State} */ s) => { const l = Object.values(lengths([s.x, s.y])); return l.length === 2 && l.every((v) => v === 1); };
const round = (/** @type {number} */ a) => Math.round(a) + 0;
/** What a screen reader says about the moving point. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'pentagon' ? `${bracketed(lengths([s.x, s.y]))}, at ${num(s.x)}, ${num(s.y)}` : mode === 'swap' ? `b at ${num(s.u)}, ${num(s.v)}, turned by ${round(s.turn)} degrees` : '');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'graft') return `$\\mu\\circ_{${s.i}}\\nu$ has $${s.m}+${s.n}-1=${s.m + s.n - 1}$ inputs. ${s.n === 1 ? `Input $${s.i}$ goes` : s.n === 2 ? `The inputs $${s.i}$ and $${s.i + 1}$ go` : `The inputs $${s.i}$ to $${s.i + s.n - 1}$ go`} through $\\nu$ first.`;
  if (mode === 'pentagon') { const l = Object.values(lengths([s.x, s.y])); return `Product: $${bracketed(lengths([s.x, s.y]))}$. ${l.length === 0 ? 'No bracket: all four inputs meet in one point.' : `Length${l.length > 1 ? 's' : ''} of the ${l.length > 1 ? 'brackets' : 'bracket'}: $${l.map((v) => num(v)).join('$ and $')}$.`}`; }
  if (mode === 'swap') return `The line from $a$ to $b$ has turned by $${round(s.turn)}^\\circ$. ${s.flat ? 'The discs have never left the horizontal line.' : 'The discs have left the horizontal line.'}`;
  const [f, g] = [OPERADS[s.p - 1], OPERADS[s.q - 1]], row = (/** @type {typeof f} */ o) => [2, 3, 4].map((n) => o.dims(n)).join(',');
  return `First: $\\mathsf{${f.name}}$ with $${row(f)}$ operations of $2,3,4$ inputs. Second: $\\mathsf{${g.name}}$ with $${row(g)}$. ${mirrored(s) ? 'The curves are mirror images.' : 'The curves are not mirror images.'}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  graft: [
    {
      goal: 'Build an operation with exactly $5$ inputs.',
      check: (s) => s.m + s.n - 1 === 5 || `it has $${s.m + s.n - 1}$ inputs.`,
      why: 'One input of $\\mu$ is used up, and the $n$ inputs of $\\nu$ take its place. So the number is $m+n-1$.',
      hint: 'The two numbers must add up to $6$.',
    },
    {
      goal: 'Let exactly the inputs $3$ and $4$ go through $\\nu$.',
      check: (s) => (s.i === 3 && s.n === 2) || (s.n === 1 ? `only input $${s.i}$ goes through $\\nu$.` : `the inputs $${s.i}$ to $${s.i + s.n - 1}$ go through $\\nu$.`),
      why: 'This is $\\mu\\circ_3\\nu$. The inputs are numbered again from left to right after the composition.',
      hint: '$\\nu$ needs two inputs. At which input of $\\mu$ must it sit?',
    },
    {
      goal: 'Build an operation with fewer inputs than $\\mu$.',
      impossible: true,
      check: (s) => `$\\mu$ has $${s.m}$ inputs, and the composite has $${s.m + s.n - 1}$.`,
      why: 'Here $\\nu$ has at least one input, so $m+n-1\\ge m$. Only an operation without inputs, that is, a constant, could make the number smaller.',
    },
  ],
  pentagon: [
    {
      goal: 'Turn the tree into the product $a(b(cd))$ with both brackets of length $1$.',
      check: (s) => { const l = lengths([s.x, s.y]); return bracketed(l) !== 'a(b(cd))' ? `the product is $${bracketed(l)}$.` : full(s) || 'the brackets are not both of length $1$.'; },
      why: 'This is one of the five corners. At the corners all brackets are set, so each corner is one way to compute $abcd$ with a product of two factors.',
      hint: 'Try the corners.',
    },
    {
      goal: 'Remove all brackets.',
      check: (s) => Object.keys(lengths([s.x, s.y])).length === 0 || `the product is $${bracketed(lengths([s.x, s.y]))}$.`,
      why: 'In the centre all inner edges have the length $0$, and there is one vertex with four inputs.',
      hint: 'How far is the point from the corners?',
    },
    {
      goal: 'Find a tree with three brackets.',
      impossible: true,
      check: (s) => { const n = Object.keys(lengths([s.x, s.y])).length; return `this one has ${['none', 'one', 'two'][n]}.`; },
      why: 'Each vertex needs at least two inputs. With four letters there is room for at most three vertices, the lowest one and two more, and each bracket is one of these two.',
    },
  ],
  swap: [
    {
      goal: 'Let the discs change places: $b$ on the left and $a$ on the right.',
      check: (s) => (s.v === 0 && s.u < 0) || 'they have not changed places.',
      why: 'The way from one order to the other connects the products $ab$ and $ba$. So in the plane the product is commutative up to a path.',
      hint: 'Lead $b$ around the centre.',
    },
    {
      goal: 'Bring both discs back to their first places after one full turn.',
      check: (s) => Math.abs(s.turn) < 300 ? 'there was no full turn yet.' : (s.v === 0 && s.u > 0) || 'they are not at their first places.',
      why: 'This loop cannot be pulled together in the plane: the number of turns stays. In space it would run once around a sphere and could slip off.',
      hint: 'Go on in the same direction after the first goal.',
    },
    {
      goal: 'Let the discs change places without ever leaving the horizontal line.',
      impossible: true,
      check: (s) => !s.flat ? 'they have left the line. Reset to start again.' : s.u > 0 ? 'they have not changed places.' : 'this cannot be.',
      why: 'On a line the discs are intervals, and two intervals cannot pass each other. So the little intervals know the order of the factors.',
    },
  ],
  mirror: [
    {
      goal: 'Choose two operads whose curves are mirror images in the dashed line.',
      check: (s) => mirrored(s) || 'the curves are not mirror images.',
      why: 'Mirror images are the graphs of inverse functions. So composing the two series gives $x$: all other terms cancel.',
      hint: 'Which partner did section 7 name for $\\mathsf{Com}$?',
    },
    {
      goal: 'Find an operad that is its own partner.',
      check: (s) => s.p !== s.q ? 'the two operads are different.' : mirrored(s) || 'the curves are not mirror images.',
      why: 'For $\\mathsf{As}$ the two functions are $\\tfrac x{1-x}$ and $\\tfrac x{1+x}$. Each undoes the other.',
      hint: 'Set both sliders to the same number and try all five.',
    },
    {
      goal: 'Find two different operads that both fit $\\mathsf{Lie}$.',
      impossible: true,
      check: (s) => s.p !== 3 && s.q !== 3 ? 'none of the two is $\\mathsf{Lie}$.' : mirrored(s) ? 'this is one that fits, but there is no other one.' : 'this one does not fit.',
      why: 'The mirror image of a curve is only one curve. So the partner’s numbers of operations are fixed.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TITLES = { graft: ['ν sits on input i of μ'], pentagon: ['the space of all trees', 'the tree at the point'], swap: ['two small discs in a disc'], mirror: ['the two series'] };
const LETTERS = ['a', 'b', 'c', 'd'];
/** The vertices of the tree of a pentagon point: brackets with their place, and what hangs on what. @param {Record<string, number>} l */
export function tree(l) {
  const keys = Object.keys(l).sort((a, b) => +b[1] - +b[0] - (+a[1] - +a[0])), at = /** @type {Record<string, V>} */ ({ root: [1.5, 0] }), up = /** @type {Record<string, string>} */ ({});
  const inside = (/** @type {number} */ lo, /** @type {number} */ hi, /** @type {string} */ me) => keys.filter((k) => k !== me && +k[0] <= lo && +k[1] >= hi).sort((a, b) => +a[1] - +a[0] - (+b[1] - +b[0]))[0] ?? 'root';
  for (const k of keys) { const p = inside(+k[0], +k[1], k); up[k] = p; const [x, y] = at[p]; at[k] = [x + l[k] * ((+k[0] + +k[1]) / 2 - x), y + 0.8 * l[k]]; }
  return { at, up, leaf: [0, 1, 2, 3].map((i) => inside(i, i, '')) };
}
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode].map((c, k) => ({ ...c, title: TITLES[mode][k] })), w, h, measure), { curve, mark, strokes, px } = fig;
  const AXIS = 'stroke:var(--mute);stroke-width:1', DASH = ';stroke-dasharray:5 4', EDGE = 'stroke:var(--mute);stroke-width:2.5';
  /** Round spots. @param {string} id @param {number} k @param {V[]} at @param {string} color @param {number} size */
  const spots = (id, k, at, color, size) => strokes.push({ id, chart: k, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(k, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  const ring = (/** @type {number} */ r, /** @type {V} */ c = [0, 0]) => range(72).map((t) => /** @type {V} */ ([c[0] + r * Math.cos(2 * Math.PI * t), c[1] + r * Math.sin(2 * Math.PI * t)]));
  /** Names at fixed places. @type {{ id: string, text: string, color: string, k: number, z: V }[]} */ const names = [];
  if (mode === 'graft') {
    const N = s.m + s.n - 1, at = (/** @type {number} */ j) => 4 + (j - (N + 1) / 2) * 1.05, top = 3.2, mine = (/** @type {number} */ j) => j >= s.i && j < s.i + s.n, low = /** @type {V} */ ([4, 0.95]), high = /** @type {V} */ ([at(s.i + (s.n - 1) / 2), 2.1]);
    const line = (/** @type {string} */ id, /** @type {V} */ a, /** @type {V} */ b, css = EDGE) => curve(id, 0, [a, b], css, false);
    line('out', [4, 0.1], low); line('link', low, high, 'stroke:var(--green);stroke-width:3.5');
    for (let j = 1; j <= 7; j++) { if (j <= N) line(`e${j}`, mine(j) ? high : low, [at(j), top]); else curve(`e${j}`, 0, [], EDGE, false); if (j <= N) names.push({ id: `n${j}`, text: String(j), color: mine(j) ? 'blue' : 'ink', k: 0, z: [at(j), top + 0.3] }); }
    spots('low', 0, [low], 'yellow', 28); spots('low-in', 0, [low], 'panel', 23); spots('high', 0, [high], 'blue', 28); spots('high-in', 0, [high], 'panel', 23);
    names.push({ id: 'mu', text: 'μ', color: 'yellow', k: 0, z: low }, { id: 'nu', text: 'ν', color: 'blue', k: 0, z: high });
  } else if (mode === 'pentagon') {
    CORNERS.forEach((_, k) => { const a = corner(k), b = corner((k + 1) % 5); curve(`cut${k}`, 0, [[0, 0], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]], `${AXIS}${DASH}`, false); curve(`side${k}`, 0, [a, b], 'stroke:var(--blue);stroke-width:2.5', false); });
    spots('corners', 0, CORNERS.map((_, k) => corner(k)), 'blue', 9);
    const t = tree(lengths([s.x, s.y])), keys = Object.keys(t.up);
    curve('out', 1, [[1.5, -0.8], t.at.root], EDGE, false);
    [0, 1].forEach((j) => { const k = keys[j]; curve(`inner${j}`, 1, k ? [t.at[t.up[k]], t.at[k]] : [], 'stroke:var(--green);stroke-width:3.5', false); });
    LETTERS.forEach((x, i) => { curve(`leaf${i}`, 1, [t.at[t.leaf[i]], [i, 2.05]], EDGE, false); names.push({ id: x, text: x, color: 'ink', k: 1, z: [i, 2.32] }); });
    spots('joints', 1, Object.values(t.at), 'yellow', 11);
    mark('at', '', 'yellow', 0, [[s.x, s.y]]);
  } else if (mode === 'swap') {
    const cut = Math.abs(s.v) < GAP ? Math.sqrt(GAP ** 2 - s.v ** 2) : 0, from = Math.abs(s.u) - cut, to = Math.abs(s.u) + cut; // the discs lie on top of the line
    [[-1, -to], [-from, from], [to, 1]].forEach(([p, q], j) => curve(`line${j}`, 0, q - p > 0.02 ? [[p, 0], [q, 0]] : [], `${AXIS}${DASH}`, false)); curve('big', 0, ring(1), 'stroke:var(--mute);stroke-width:2.5', false);
    curve('a', 0, ring(GAP, [-s.u, -s.v]), 'stroke:var(--pink);stroke-width:2.5', false); curve('b', 0, ring(GAP, [s.u, s.v]), 'stroke:var(--blue);stroke-width:2.5', false);
    names.push({ id: 'na', text: 'a', color: 'pink', k: 0, z: [-s.u, -s.v] }, { id: 'nb', text: 'b', color: 'blue', k: 0, z: [s.u, s.v + 0.2] });
    mark('two', '', 'yellow', 0, [[s.u, s.v]]);
  } else {
    const graph = (/** @type {string} */ id, /** @type {(x: number) => number} */ f, /** @type {string} */ css) => curve(id, 0, range(600).map((t) => /** @type {V} */ ([-1.5 + 3 * t, f(-1.5 + 3 * t)])).filter(([, y]) => Math.abs(y) <= 1.5), css, false);
    curve('h', 0, [[-1.5, 0], [1.5, 0]], AXIS, false); curve('v', 0, [[0, -1.5], [0, 1.5]], AXIS, false); curve('diag', 0, [[-1.5, -1.5], [1.5, 1.5]], `${AXIS}${DASH}`, false);
    graph('f', OPERADS[s.p - 1].f, 'stroke:var(--blue);stroke-width:2.5'); graph('g', (x) => -OPERADS[s.q - 1].f(-x), 'stroke:var(--pink);stroke-width:2.5');
  }
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t, /** @type {number} */ p) => /** @type {[number, number]} */ ([Math.ceil(t.length * p * 0.62), Math.ceil(p * 1.35)]));
  for (const { id, text, color, k, z } of names) { const [cx, cy] = px(k, z), [a, b] = size(text, 14); out.labels.push({ id, text, color, cx, cy, box: { x: cx - a / 2, y: cy - b / 2, w: a, h: b }, ok: true }); }
  if (mode !== 'mirror') for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // pictures, not plots: no axes
  return out;
}
