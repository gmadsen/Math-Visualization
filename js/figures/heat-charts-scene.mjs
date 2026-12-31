// ABOUTME: The charts of the page on thermodynamics and heat as data: four modes (cycle, engine, vapour, rod), each with its
// ABOUTME: numbers, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (heat-charts.mjs) uses the same call. Unit tests:
// scripts/test-heat-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'cycle' | 'engine' | 'vapour' | 'rod'} Mode */
/**
 * @typedef {object} State
 * @property {V} c  cycle: the corner (volume, pressure) opposite to (1, 1)
 * @property {number} h  engine: the high temperature in kelvin
 * @property {number} l  engine: the low temperature in kelvin
 * @property {number} s  engine: how much entropy each round carries
 * @property {number} T  vapour: the temperature over the critical one
 * @property {number} p  vapour: the pressure over the critical one
 * @property {number} a  rod: the temperature of the hot part at the start; the cold part has 1
 * @property {number} f  rod: the share of the hot part
 * @property {number} t  rod: the time
 */
/** @typedef {'h' | 'l' | 's' | 'T' | 'p' | 'a' | 'f' | 't'} Key */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The heat that the gas takes in on the four sides of the rectangle, for the energy 3/2 pV: up, right, down, left. @param {V} c */
export const sides = ([v, p]) => [1.5 * (p - 1), 2.5 * p * (v - 1), 1.5 * v * (1 - p), 2.5 * (1 - v)];
/** Work, heat taken in and heat given back in one round. @param {V} c */
export function balance(c) { const q = sides(c); return { work: (c[0] - 1) * (c[1] - 1), got: q.reduce((s, x) => s + Math.max(x, 0), 0), gave: q.reduce((s, x) => s + Math.max(-x, 0), 0) }; }

/** Carnot's share of the heat that becomes work. @param {State} s */
export const share = ({ h, l }) => 1 - l / h;

/** Van der Waals' pressure in units of the critical point. @param {number} T @param {number} v */
export const pressure = (T, v) => (8 * T) / (3 * v - 1) - 3 / (v * v);
/** Its integral over v. @param {number} T @param {number} v */
const inner = (T, v) => ((8 * T) / 3) * Math.log(3 * v - 1) + 3 / v;
/** The volumes with the pressure p, in order: 3 p v^3 - (p + 8 T) v^2 + 9 v - 3 = 0. @param {number} T @param {number} p */
export function volumes(T, p) {
  const f = (/** @type {number} */ v) => 3 * p * v ** 3 - (p + 8 * T) * v * v + 9 * v - 3;
  /** @type {number[]} */
  const out = [];
  // Between two turning points of f there is at most one zero.
  const A = 9 * p, B = -2 * (p + 8 * T), D = B * B - 36 * A, turns = D > 0 ? [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)] : [], ends = [1 / 3, ...turns, 60];
  for (let i = 1; i < ends.length; i++) {
    let lo = ends[i - 1], hi = ends[i]; const up = f(hi) > 0;
    if (f(lo) > 0 === up) continue;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m) > 0 === up) hi = m; else lo = m; }
    out.push((lo + hi) / 2);
  }
  return out;
}
/** The areas between the curve and the level: below the level, and above it. Both 0 if the level meets the curve once. @param {State} s @returns {V} */
export function areas({ T, p }) {
  const v = volumes(T, p); if (v.length < 3) return [0, 0];
  const part = (/** @type {number} */ a, /** @type {number} */ b) => inner(T, b) - inner(T, a) - p * (b - a);
  return [-part(v[0], v[1]), part(v[1], v[2])];
}

/** The temperature that the rod tends to. @param {State} s */
export const mean = ({ a, f }) => 1 + (a - 1) * f;
/** The temperature at the place x of a rod of the length 1 that no heat can leave; u_t = u_xx. @param {State} s @param {number} x */
export function warmth(s, x) {
  if (!s.t) return x < s.f ? s.a : 1;
  let u = mean(s); for (let n = 1; n <= 40; n++) { const e = Math.exp(-n * n * Math.PI ** 2 * s.t); if (e < 1e-14) break; u += ((2 * (s.a - 1)) / (n * Math.PI)) * Math.sin(n * Math.PI * s.f) * Math.cos(n * Math.PI * x) * e; }
  return u;
}
/** How much the entropy, the integral of log u, has grown since the start. @param {State} s */
export function gain(s) {
  if (!s.t) return 0;
  const N = 100; let sum = 0; for (let i = 0; i < N; i++) sum += Math.log(warmth(s, (i + 0.5) / N)) / N;
  return sum - s.f * Math.log(s.a);
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
const CHARTS = {
  cycle: [{ x: [0, 4.4], y: [0, 4.4], square: true, title: 'pressure over volume', every: { x: 1, y: 1 } }, { x: [0, 4], y: [0, 36], title: 'one round', every: { x: 1, y: 10 } }],
  engine: [{ x: [0, 5], y: [0, 950], title: 'temperature over entropy', every: { x: 1, y: 200 } }, { x: [0, 4], y: [0, 3700], title: 'one round', every: { x: 1, y: 1000 } }],
  vapour: [{ x: [0.4, 5], y: [0, 1.5], title: 'pressure over volume', every: { x: 1, y: 0.5 } }, { x: [0, 3], y: [0, 0.6], title: 'the two areas', every: { x: 1, y: 0.2 } }],
  rod: [{ x: [0, 1], y: [0, 6.4], title: 'temperature', every: { x: 0.5, y: 2 } }, { x: [0, 0.5], y: [0, 0.4], title: 'gain of entropy', every: { x: 0.25, y: 0.1 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [640, 320];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { cycle: [{ id: 'c', name: 'the corner of the cycle', chart: 0 }], engine: [{ id: 'nh', chart: 0, bare: true }, { id: 'nl', chart: 0, bare: true }], vapour: [], rod: [] };
/** @typedef {{ key: Key, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  cycle: [],
  engine: [{ key: 'h', label: '$T_h$', min: 400, max: 900, step: 50, digits: 0 }, { key: 'l', label: '$T_c$', min: 100, max: 300, step: 50, digits: 0 }, { key: 's', label: '$\\Delta S$', min: 1, max: 4, step: 1, digits: 0 }],
  vapour: [{ key: 'T', label: '$T$', min: 0.86, max: 1.1, step: 0.02, digits: 2 }, { key: 'p', label: '$p$', min: 0.3, max: 1.2, step: 0.01, digits: 2 }],
  rod: [{ key: 'a', label: '$a$', min: 2, max: 6, step: 1, digits: 0 }, { key: 'f', label: '$f$', min: 0.1, max: 0.9, step: 0.1, digits: 1 }, { key: 't', label: '$t$', min: 0, max: 0.5, step: 0.01, digits: 2 }],
};
/** What stands beside a slider. @param {Key} key @param {number} v */
export const shown = (key, v) => (key === 'T' || key === 'p' || key === 't' ? v.toFixed(2) : key === 'f' ? v.toFixed(1) : String(v));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ c: [3, 3], h: 600, l: 200, s: 2, T: 0.9, p: 0.55, a: 5, f: 0.5, t: 0.02 });
/** @param {Mode} _mode @param {State} s @param {Key} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
/** The nearest half within the frame. @param {number} v */
const half = (v) => Math.max(0.5, Math.min(4, Math.round(2 * v) / 2));
/** @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export const moved = (mode, s, id, z) => (mode === 'cycle' && id === 'c' ? { ...s, c: [half(z[0]), half(z[1])] } : s);
/** @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export const nudged = (mode, s, id, by, up) => moved(mode, s, id, [s.c[0] + by / 2, s.c[1] + up / 2]);
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }
/** What a screen reader says about the moving point. @param {Mode} mode @param {State} s @param {string} [_id] */
export const describe = (mode, s, _id) => (mode === 'cycle' ? `volume ${s.c[0]}, pressure ${s.c[1]}` : '');

/** @param {number} v @param {number} [d] */
const num = (v, d = 2) => String(+v.toFixed(d) + 0);
/** @param {number} v */
const percent = (v) => `${(100 * v).toFixed(1).replace(/\.0$/, '')}\\,\\%`;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'cycle') { const b = balance(s.c); return `The corner is $V=${s.c[0]}$, $p=${s.c[1]}$. In one round the gas takes in the heat $${num(b.got)}$ and gives back $${num(b.gave)}$. It does the work $${num(b.work)}$${b.work > 0 ? `, that is $${percent(b.work / b.got)}$ of the heat taken in` : b.work < 0 ? ', so we must do work on it' : ''}.`; }
  if (mode === 'engine') return `In one round the engine takes in $T_h\\,\\Delta S=${s.h * s.s}$ joules of heat, does $${(s.h - s.l) * s.s}$ joules of work and gives back $T_c\\,\\Delta S=${s.l * s.s}$ joules. So $${percent(share(s))}$ of the heat become work.`;
  if (mode === 'vapour') { const v = volumes(s.T, s.p), [A, B] = areas(s); return `$T=${s.T.toFixed(2)}$, $p=${s.p.toFixed(2)}$. ${v.length < 3 ? `The level meets the curve once, at $V=${num(v[0])}$.` : `The level meets the curve at $V=${v.map((x) => num(x)).join(',\\ ')}$. The area below the level is $${num(A, 3)}$, the area above it $${num(B, 3)}$.`}`; }
  const ends = [warmth(s, 0), warmth(s, 1)]; return `At the time $${s.t.toFixed(2)}$ the left end has the temperature $${num(ends[0])}$ and the right end $${num(ends[1])}$. In the long run it is $${num(mean(s))}$ everywhere. The entropy has grown by $${num(gain(s), 3)}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  cycle: [
    {
      goal: 'Choose a cycle in which the gas does exactly the work $2$.',
      check: ({ c }) => balance(c).work === 2 || `the work is $${num(balance(c).work)}$.`,
      why: 'The work is the area of the rectangle. For example, it is $2$ wide and $1$ high.',
      hint: 'How large must the rectangle be?',
    },
    {
      goal: 'Choose a cycle in which we must do work on the gas.',
      check: ({ c }) => balance(c).work < 0 || `the work of the gas is $${num(balance(c).work)}$.`,
      why: 'Now the round runs against the clock, and the area counts as negative. A refrigerator works like this.',
      hint: 'Let the corner lie below or to the left of the point $(1,1)$, but not both.',
    },
    {
      goal: 'Turn at least half of the heat taken in into work.',
      impossible: true,
      check: ({ c }) => { const b = balance(c); return b.work <= 0 ? 'the gas does no work.' : `only $${percent(b.work / b.got)}$ of the heat become work.`; },
      why: 'On the way to the right the gas needs the heat $\\tfrac52p(V-1)$, and the work is only $(p-1)(V-1)$. So the share stays below $\\tfrac25$, however large the rectangle is.',
    },
  ],
  engine: [
    {
      goal: 'Turn exactly half of the heat into work.',
      check: (s) => s.h === 2 * s.l || `$${percent(share(s))}$ of the heat become work.`,
      why: 'The share is $1-\\frac{T_c}{T_h}$. It is one half if $T_h$ is twice $T_c$.',
      hint: 'Compare the heights of the two parts on the left.',
    },
    {
      goal: 'Get $1000$ joules of work in a round, and give back less than $600$ joules.',
      check: (s) => ((s.h - s.l) * s.s !== 1000 ? `the work is $${(s.h - s.l) * s.s}$ joules.` : s.l * s.s < 600 || `$${s.l * s.s}$ joules are given back.`),
      why: 'For the same work the engine wastes less if the difference of the temperatures is large.',
      hint: 'Take a large difference of the temperatures and a small $\\Delta S$.',
    },
    {
      goal: 'Turn all of the heat into work.',
      impossible: true,
      check: (s) => `$${s.l * s.s}$ joules are given back.`,
      why: 'The engine takes in the entropy $\\Delta S$ in each round and must get rid of it again. At the temperature $T_c\\gt0$ this costs the heat $T_c\\,\\Delta S$.',
    },
  ],
  vapour: [
    {
      goal: 'For $T=0.9$ find the pressure at which the two areas are equal, up to $0.01$.',
      check: (s) => { if (Math.abs(s.T - 0.9) > 1e-9) return '$T$ is not $0.9$.'; const [A, B] = areas(s); return !A ? 'there are no two areas.' : Math.abs(A - B) < 0.01 || `the area ${A > B ? 'below' : 'above'} the level is larger by $${num(Math.abs(A - B), 3)}$.`; },
      why: 'At this pressure liquid and vapour can exist side by side. The volume jumps from the left end of the level to the right end.',
      hint: 'If the area above the level is larger, move the level up.',
    },
    {
      goal: 'Choose $T$ so that each level meets the curve only once.',
      check: (s) => s.T >= 1 - 1e-9 || 'for some levels there are three points.',
      why: 'From $T=1$ on the curve only falls. Then there is no difference between liquid and vapour, and nothing jumps.',
      hint: 'The wave in the curve must disappear.',
    },
    {
      goal: 'Choose $T\\gt1$, and make two areas of the same size.',
      impossible: true,
      check: (s) => (s.T <= 1 + 1e-9 ? '$T$ is not larger than $1$.' : 'there are no two areas.'),
      why: 'For $T\\gt1$ the pressure always falls when the volume grows, so a level meets the curve only once.',
    },
  ],
  rod: [
    {
      goal: 'Choose a start for which the temperature becomes $2$ everywhere in the long run.',
      check: (s) => Math.abs(mean(s) - 2) < 1e-9 || `it becomes $${num(mean(s))}$.`,
      why: 'No heat is lost, so the mean stays the same. It is $1+(a-1)f$, and this must be $2$.',
      hint: 'Compute the mean temperature at the start.',
    },
    {
      goal: 'Wait until the temperatures of the two ends differ by less than $0.1$.',
      check: (s) => { const d = warmth(s, 0) - warmth(s, 1); return d < 0.1 || `they differ by $${num(d)}$.`; },
      why: 'After a short time the difference falls like $e^{-\\pi^2t}$. So each further step in the time makes it smaller by the same factor.',
      hint: 'Only the time matters here.',
    },
    {
      goal: 'Find a time at which some place is hotter than the hottest place at the start.',
      impossible: true,
      check: (s) => `the hottest place has the temperature $${num(warmth(s, 0))}$, at the start it was $${s.a}$.`,
      why: 'Heat flows from hot to cold, so the hottest place can only cool down. This is the maximum principle.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
/** The parts of a line of points with y within bounds, cut at the bounds. @param {V[]} zs @param {number} lo @param {number} hi @returns {V[][]} */
export function within(zs, lo, hi) {
  /** @type {V[][]} */ const out = [];
  /** @type {V[]} */ let part = [];
  const at = (/** @type {V} */ a, /** @type {V} */ b, /** @type {number} */ v) => /** @type {V} */ ([a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]), v]);
  zs.forEach((z, i) => {
    const q = zs[i - 1], here = z[1] >= lo && z[1] <= hi;
    if (q) { const cuts = [lo, hi].filter((v) => (q[1] - v) * (z[1] - v) < 0).map((v) => at(q, z, v)).sort((a, b) => Math.abs(a[1] - q[1]) - Math.abs(b[1] - q[1])); for (const c of cuts) { part.push(c); if (part.length > 1) { out.push(part); part = []; } } }
    if (here) part.push(z); else if (part.length > 1) { out.push(part); part = []; }
  });
  if (part.length > 1) out.push(part);
  return out;
}
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark, strokes, px } = fig;
  /** @param {string} id @param {number} c @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, c, at, color, size) => strokes.push({ id, chart: c, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(c, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** @param {string} id @param {number} c @param {V[][]} list @param {string} css */
  const pieces = (id, c, list, css) => strokes.push({ id, chart: c, css, d: list.map((zs) => zs.map((z, i) => { const p = px(c, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')).join('') });
  const wash = (/** @type {string} */ color) => `fill:color-mix(in srgb, var(--${color}) 28%, transparent);stroke:var(--${color});stroke-width:1.8;stroke-linejoin:round`;
  const box = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1) => /** @type {V[]} */ ([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]);
  const flat = 'stroke:var(--blue);stroke-width:2.2;stroke-dasharray:6 5', bold = 'stroke:var(--yellow);stroke-width:3;stroke-linejoin:round;stroke-linecap:round';
  /** Three bars, one below each other's start: what comes in, and how it is divided. @param {number} got @param {number} work @param {number} gave */
  const bars = (got, work, gave) => { pieces('got', 1, got ? [box(0.65, 1.35, 0, got)] : [], wash('pink')); pieces('gave', 1, gave ? [box(1.65, 2.35, 0, gave)] : [], wash('blue')); pieces('work', 1, work ? [box(2.65, 3.35, 0, Math.abs(work))] : [], wash(work < 0 ? 'orange' : 'yellow')); };
  if (mode === 'cycle') {
    const [v, p] = s.c, b = balance(s.c), corners = /** @type {V[]} */ ([[1, 1], [1, p], [v, p], [v, 1], [1, 1]]);
    pieces('inside', 0, [corners], `stroke:none;fill:color-mix(in srgb, var(--${b.work < 0 ? 'orange' : 'yellow'}) 28%, transparent)`);
    // Pink where the gas takes in heat, blue where it gives heat back.
    const q = sides(s.c); for (let i = 0; i < 4; i++) curve(`side${i}`, 0, [corners[i], corners[i + 1]], `stroke:var(--${q[i] > 0 ? 'pink' : 'blue'});stroke-width:3;stroke-linecap:round`);
    // The arrow on the upper or lower side shows the direction of the round.
    const m = (1 + v) / 2, d = v > 1 ? 0.1 : -0.1; pieces('arrow', 0, v === 1 ? [] : [[[m - d, p + 0.12], [m + d, p], [m - d, p - 0.12]]], 'fill:none;stroke:var(--ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round');
    dots('start', 0, [[1, 1]], 'ink', 9); mark('c', '(V, p)', 'pink', 0, [s.c]); bars(b.got, b.work, b.gave);
  } else if (mode === 'engine') {
    pieces('waste', 0, [box(0.3, 0.3 + s.s, 0, s.l)], wash('blue')); pieces('gain', 0, s.h > s.l ? [box(0.3, 0.3 + s.s, s.l, s.h)] : [], wash('yellow'));
    mark('nh', 'Tₕ', 'ink', 0, [[0.3 + s.s, s.h]], 'right'); mark('nl', 'T꜀', 'ink', 0, [[0.3 + s.s, s.l]], 'right'); bars(s.h * s.s, (s.h - s.l) * s.s, s.l * s.s);
  } else if (mode === 'vapour') {
    const v = volumes(s.T, s.p), [A, B] = areas(s), line = (/** @type {number} */ a, /** @type {number} */ b) => range(80).map((u) => /** @type {V} */ ([a + u * (b - a), pressure(s.T, a + u * (b - a))]));
    if (A) { const [a, b, c] = v; pieces('below', 0, [[...line(a, b), [a, s.p]]], wash('green')); pieces('above', 0, within([...line(b, Math.min(c, 5)), [Math.min(c, 5), s.p], [b, s.p]], 0, 1.5), wash('pink')); } else { pieces('below', 0, [], wash('green')); pieces('above', 0, [], wash('pink')); }
    pieces('level', 0, [[[0.4, s.p], [5, s.p]]], flat); pieces('curve', 0, within(line(0.4, 5), 0, 1.5), bold); dots('meet', 0, v.filter((x) => x >= 0.4 && x <= 5).map((x) => [x, s.p]), 'ink', 8);
    pieces('A', 1, A ? [box(0.6, 1.4, 0, Math.min(A, 0.6))] : [], wash('green')); pieces('B', 1, B ? [box(1.6, 2.4, 0, Math.min(B, 0.6))] : [], wash('pink'));
  } else {
    pieces('start', 0, [[[0, s.a], [s.f, s.a], [s.f, 1], [1, 1]]], 'stroke:var(--mute);stroke-width:2;stroke-dasharray:3 4'); pieces('mean', 0, [[[0, mean(s)], [1, mean(s)]]], flat);
    if (s.t) pieces('warmth', 0, [range(160).map((x) => [x, warmth(s, x)])], bold); else pieces('warmth', 0, [[[0, s.a], [s.f, s.a], [s.f, 1], [1, 1]]], bold);
    pieces('gain', 1, [range(100).map((u) => [u / 2, gain({ ...s, t: u / 2 })])], 'stroke:var(--green);stroke-width:3;stroke-linejoin:round'); dots('now', 1, [[s.t, gain(s)]], 'pink', 12);
  }
  const out = fig.finish();
  /** Names below the bars at whole numbers, in place of the numbers of the axis. @param {string[]} names */
  const named = (names) => { const f = out.charts[1]; f.ticks = f.ticks.filter(([p, q]) => p[1] === q[1]); f.tickLabels = f.tickLabels.filter((t) => t.axis === 'y' || names[t.value - 1]).map((t) => (t.axis === 'y' ? t : { ...t, text: names[t.value - 1] })); };
  if (mode === 'cycle' || mode === 'engine') named(['in', 'back', 'work']);
  if (mode === 'vapour') named(['below', 'above']);
  return out;
}
