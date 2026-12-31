// ABOUTME: The charts of the page on electromagnetism as data: four modes (loop, polar, observer, news), each with its mathematics, its
// ABOUTME: goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (field-charts.mjs) uses the same call. Unit tests:
// scripts/test-field-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'loop' | 'polar' | 'observer' | 'news'} Mode */
/**
 * @typedef {object} State
 * @property {number} c  loop: the place of its center
 * @property {number} r  loop: its radius
 * @property {number} a  polar: the height of the first part of the wave
 * @property {number} d  polar: the delay of the second part in degrees
 * @property {number} b  observer: the magnetic field at rest; the electric field is 1
 * @property {number} v  observer, news: the speed, as a part of the speed of light
 * @property {number} t  news: the time since the push
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** Two long charged wires, seen from the end: the place on the axis and the charge per unit of length. @type {{ x: number, q: number }[]} */
export const WIRES = [{ x: -1.25, q: 2 }, { x: 1.25, q: -1 }];
/** The electric field of the wires. @param {V} z @returns {V} */
export function wireField([x, y]) {
  let u = 0, v = 0;
  for (const w of WIRES) { const dx = x - w.x, r2 = 2 * Math.PI * (dx * dx + y * y); u += (w.q * dx) / r2; v += (w.q * y) / r2; }
  return [u, v];
}
/** The charge inside the loop. @param {State} s */
export const inside = (s) => WIRES.reduce((n, w) => n + (Math.abs(w.x - s.c) < s.r ? w.q : 0), 0);
/** The electric field of the wave at one place, at the phase p. @param {State} s @param {number} p @returns {V} */
export const swing = (s, p) => [s.a * Math.cos(p), Math.cos(p - (s.d * Math.PI) / 180)];
/** The largest and the smallest strength of that field. @param {State} s @returns {[number, number]} */
export function strengths({ a, d }) {
  const D = a * Math.sin((d * Math.PI) / 180), S = a * a + 1, big = Math.sqrt((S + Math.sqrt(Math.max(0, S * S - 4 * D * D))) / 2);
  return [big, Math.abs(D) / big];
}
/** The two fields for an observer with the speed v: electric, magnetic. @param {number} b @param {number} v @returns {V} */
export const seen = (b, v) => { const g = 1 / Math.sqrt(1 - v * v); return [g * (1 - v * b), g * (b - v)]; };
/** Where the line that left at the angle p (radians) meets the ring now: the angle, seen from the starting point. @param {number} p @param {number} v */
export const onRing = (p, v) => { const c = (Math.cos(p) + v) / (1 + v * Math.cos(p)); return (Math.sin(p) < 0 ? -1 : 1) * Math.acos(Math.max(-1, Math.min(1, c))); };
/** By how many degrees the line that went straight up jumps along the ring. @param {number} v */
export const jump = (v) => 90 - (onRing(Math.PI / 2, v) * 180) / Math.PI;
export const DETECTOR = 3;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  loop: [{ x: [-3.1, 3.1], y: [-3.1, 3.1], square: true, title: 'two wires, seen from the end', every: { x: 1, y: 1 } }],
  polar: [{ x: [-1.7, 1.7], y: [-1.7, 1.7], square: true, title: 'the field E at one place', every: { x: 1, y: 1 } }],
  observer: [{ x: [-1.7, 5], y: [-1.7, 5], square: true, title: 'E across, B up; observer yellow', every: { x: 1, y: 1 } }],
  news: [{ x: [-4.6, 4.6], y: [-4.6, 4.6], square: true, title: 'charge (green), detector (pink)', every: { x: 2, y: 2 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 400];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  loop: [{ id: 'w0', chart: 0 }, { id: 'w1', chart: 0 }],
  polar: [{ id: 'now', chart: 0 }],
  observer: [{ id: 'n-line', chart: 0, bare: true }, { id: 'rest', chart: 0 }, { id: 'you', chart: 0 }],
  news: [{ id: 'charge', chart: 0 }, { id: 'det', chart: 0 }],
};
/** @typedef {{ key: 'c' | 'r' | 'a' | 'd' | 'b' | 'v' | 't', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  loop: [{ key: 'c', label: 'center', min: -1, max: 1, step: 0.5, digits: 1 }, { key: 'r', label: 'radius', min: 0.5, max: 1.5, step: 0.5, digits: 1 }],
  polar: [{ key: 'a', label: 'first part $a$', min: 0, max: 1.5, step: 0.25, digits: 2 }, { key: 'd', label: 'delay $\\delta$ in degrees', min: 0, max: 180, step: 15, digits: 0 }],
  observer: [{ key: 'b', label: '$B$ at rest', min: 0, max: 2, step: 0.25, digits: 2 }, { key: 'v', label: 'speed $v$', min: -0.8, max: 0.8, step: 0.05, digits: 2 }],
  news: [{ key: 'v', label: 'speed $v$', min: 0, max: 0.9, step: 0.1, digits: 1 }, { key: 't', label: 'time $t$', min: 0, max: 4, step: 0.5, digits: 1 }],
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ c: 0, r: 1, a: 0.5, d: 45, b: 0.5, v: mode === 'news' ? 0.5 : 0, t: 2 });
// No point of these charts is the reader's to move.
/** @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z */ export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _dx @param {number} _dy */ export const nudged = (_mode, s, _id, _dx, _dy) => s;
/** @param {Mode} _mode @param {any} _sc @param {V} _at @returns {V} */ export const pointAt = (_mode, _sc, _at) => [0, 0];
export const describe = () => '';

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const zero = (/** @type {number} */ v) => Math.abs(v) < 1e-9;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'loop') return `The flux out of the loop is $${inside(s)}$.`;
  if (mode === 'polar') { const [p, q] = strengths(s); return `$E=(${num(s.a)}\\cos t,\\ \\cos(t-${s.d}^\\circ))$. Its strength lies between $${num(q)}$ and $${num(p)}$.`; }
  if (mode === 'observer') { const [e, b] = seen(s.b, s.v); return `At $v=${num(s.v)}$ one measures $E=${num(e)}$ and $B=${num(b)}$. $E^2-B^2=${num(1 - s.b * s.b)}$ for everyone.`; }
  if (s.v === 0) return 'There was no push, so there is no news.';
  return `The news has reached the distance $${num(s.t, 1)}$. The line that went straight up jumps by $${num(jump(s.v), 0)}^\\circ$ along the ring.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  loop: [
    {
      goal: 'Make the flux $-1$.',
      check: (s) => inside(s) === -1 || `the flux is $${inside(s)}$.`,
      why: 'Only the wire with the charge $-1$ is inside. The other wire still changes the arrows on the loop, but not their sum.',
      hint: 'Move the loop to the right, around one wire.',
    },
    {
      goal: 'Make the flux $1$.',
      check: (s) => inside(s) === 1 || `the flux is $${inside(s)}$.`,
      why: 'Both wires are inside, and $2-1=1$.',
      hint: 'Which charges add up to $1$?',
    },
    {
      goal: 'Make the flux $0.5$.',
      impossible: true,
      check: (s) => `the flux is $${inside(s)}$.`,
      why: 'The flux counts the charge inside: $0$, $2$, $-1$ or $1$. The size and the place of the loop do not matter in any other way.',
    },
  ],
  polar: [
    {
      goal: 'Keep the strength of the field the same at all times.',
      check: (s) => { const [p, q] = strengths(s); return p - q < 1e-6 || `it lies between $${num(q)}$ and $${num(p)}$.`; },
      why: 'Two equal parts with a delay of a quarter turn give a circle. The light is circularly polarised.',
      hint: 'The two parts must be equally large. Then change the delay.',
    },
    {
      goal: 'Take $a\\gt0$, and let the field swing along a straight line that falls to the right.',
      check: ({ a, d }) => (a === 0 ? 'here $a=0$.' : d === 180 || (d === 0 ? 'the line rises to the right.' : 'the field goes around an ellipse.')),
      why: 'With a delay of half a turn, one part is negative when the other is positive.',
      hint: 'When one part is largest, the other must be smallest.',
    },
    {
      goal: 'Take $a\\gt0$ and a delay strictly between $0^\\circ$ and $180^\\circ$, and make the field vanish at some moment.',
      impossible: true,
      check: (s) => (s.a === 0 ? 'here $a=0$.' : s.d % 180 === 0 ? `the delay is $${s.d}^\\circ$.` : `it is never weaker than $${num(strengths(s)[1])}$.`),
      why: 'Each part vanishes twice in each turn, but never at the same moments as the other. So the field turns around and never stops.',
    },
  ],
  observer: [
    {
      goal: 'Begin with $B\\gt0$ and find an observer who sees no magnetic field.',
      check: ({ b, v }) => (b === 0 ? 'here $B=0$ from the beginning.' : zero(seen(b, v)[1]) || `this observer measures $B=${num(seen(b, v)[1])}$.`),
      why: 'The speed must be $v=B/E$, so $B$ must be smaller than $E$.',
      hint: 'Move along the curve until it meets the line $B=0$.',
    },
    {
      goal: 'Find an observer who sees no electric field.',
      check: ({ b, v }) => zero(seen(b, v)[0]) || `this observer measures $E=${num(seen(b, v)[0])}$.`,
      why: 'Now $B$ must be larger than $E$, and the speed is $v=E/B$.',
      hint: 'Start with a large $B$.',
    },
    {
      goal: 'Begin with $B\\lt E$ and find an observer who sees no electric field.',
      impossible: true,
      check: ({ b, v }) => (b >= 1 ? 'here $B$ is not smaller than $E$.' : `this observer measures $E=${num(seen(b, v)[0])}$.`),
      why: '$E^2-B^2$ is the same for all observers. If it is positive, then $E$ cannot be $0$.',
    },
  ],
  news: [
    {
      goal: 'Find the moment at which the detector notices the push.',
      check: ({ v, t }) => (v === 0 ? 'there was no push.' : t === DETECTOR || (t < DETECTOR ? 'the ring has not reached it.' : 'the ring has passed it.')),
      why: 'The detector is at the distance $3$, and the news travels with the speed $1$.',
      hint: 'The ring must go through the detector.',
    },
    {
      goal: 'Make the line that went straight up jump by more than $45^\\circ$.',
      check: ({ v }) => jump(v) > 45 || `it jumps by $${num(jump(v), 0)}^\\circ$.`,
      why: 'The harder the push, the longer the piece along the ring. This piece is the light.',
      hint: 'Raise the speed.',
    },
    {
      goal: 'Push the charge so hard that the detector notices it before $t=3$.',
      impossible: true,
      check: ({ v, t }) => (t >= DETECTOR ? 'this is not before $t=3$.' : v === 0 ? 'there was no push.' : 'at the detector all is as before.'),
      why: 'A harder push makes a stronger ring, not a faster one. Outside the ring the field still points away from the old place.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const TAU = 2 * Math.PI;
/** @param {V} p @param {V} q @returns {V[]} a line with a head */
function arrow(p, q) {
  const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy), k = Math.min(0.24, 0.45 * n) / (n || 1), at = (/** @type {number} */ s) => /** @type {V} */ ([q[0] - k * (dx + 0.55 * s * dy), q[1] - k * (dy - 0.55 * s * dx)]);
  return [p, q, at(1), q, at(-1)];
}
/** The point where the ray from p in the direction u leaves the square [-m, m]². @param {V} p @param {V} u @param {number} m @returns {V} */
function exit(p, u, m) {
  const k = Math.min(...[0, 1].map((i) => (Math.abs(u[i]) < 1e-12 ? Infinity : (Math.sign(u[i]) * m - p[i]) / u[i])));
  return [p[0] + k * u[0], p[1] + k * u[1]];
}

/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig;
  const AXIS = 'stroke:var(--mute);stroke-width:1.2', circle = (/** @type {V} */ m, /** @type {number} */ r) => Array.from({ length: 121 }, (_, i) => /** @type {V} */ ([m[0] + r * Math.cos((TAU * i) / 120), m[1] + r * Math.sin((TAU * i) / 120)]));
  if (mode === 'loop') {
    // No arrow is longer than 0.6 of the radius, so the ones that point in do not meet in a small loop; it also has fewer of them.
    const longest = 0.6 * Math.min(1, s.r), count = s.r < 1 ? 8 : 14;
    curve('loop', 0, circle([s.c, 0], s.r), 'stroke:var(--yellow);stroke-width:2.6');
    for (let i = 0; i < count; i++) {
      const p = (TAU * (i + 0.5)) / count, n = /** @type {V} */ ([Math.cos(p), Math.sin(p)]), z = /** @type {V} */ ([s.c + s.r * n[0], s.r * n[1]]), e = wireField(z), size = Math.hypot(...e), root = Math.sqrt(size), k = (longest * root) / (root + 0.35) / size;
      curve(`e${i}`, 0, arrow(z, [z[0] + k * e[0], z[1] + k * e[1]]), `stroke:var(--${e[0] * n[0] + e[1] * n[1] > 0 ? 'green' : 'pink'});stroke-width:1.8`);
    }
    WIRES.forEach((q, i) => mark(`w${i}`, q.q > 0 ? `+${q.q}` : `\u2212${-q.q}`, q.q > 0 ? 'green' : 'pink', 0, [[q.x, 0]]));
  } else if (mode === 'polar') {
    for (let i = 0; i < 24; i++) curve(`e${i}`, 0, [[0, 0], swing(s, (TAU * i) / 24)], 'stroke:var(--blue);stroke-width:1.2;stroke-opacity:0.45', false);
    curve('path', 0, Array.from({ length: 145 }, (_, i) => swing(s, (TAU * i) / 144)), 'stroke:var(--blue);stroke-width:2.6');
    curve('now', 0, [[0, 0], swing(s, 0)], 'stroke:var(--yellow);stroke-width:2.6');
    mark('now', 't = 0', 'yellow', 0, [swing(s, 0)]);
  } else if (mode === 'observer') {
    curve('e', 0, [[-1.7, 0], [5, 0]], AXIS); curve('b', 0, [[0, -1.7], [0, 5]], AXIS);
    curve('light', 0, [[-1.7, -1.7], [5, 5]], 'stroke:var(--mute);stroke-width:1.6;stroke-dasharray:5 5');
    curve('all', 0, Array.from({ length: 161 }, (_, i) => seen(s.b, -0.8 + i / 100)), 'stroke:var(--violet);stroke-width:2.6');
    mark('n-line', 'E = B', 'mute', 0, [[4.4, 4.4], [4.0, 4.0], [3.4, 3.4], [2.8, 2.8]], true);
    mark('rest', '', 'violet', 0, [[1, s.b]]); mark('you', '', 'yellow', 0, [seen(s.b, s.v)]);
  } else {
    curve('ring', 0, s.t > 0 && s.v > 0 ? circle([0, 0], s.t) : [], 'stroke:var(--mute);stroke-width:1.2;stroke-dasharray:4 4', false);
    const now = /** @type {V} */ ([s.v * s.t, 0]), on = (/** @type {number} */ p) => /** @type {V} */ ([s.t * Math.cos(p), s.t * Math.sin(p)]);
    for (let i = 0; i < 12; i++) {
      const p = (TAU * (i > 6 ? i - 12 : i)) / 12, q = onRing(p, s.v), pi = i === 6;
      const from = pi ? Math.PI : q, bend = pi ? 0 : p - q; // the line to the left has no bend
      curve(`in${i}`, 0, [now, on(from)], 'stroke:var(--green);stroke-width:1.8');
      curve(`ring${i}`, 0, Array.from({ length: 31 }, (_, k) => on(from + (bend * k) / 30)), 'stroke:var(--yellow);stroke-width:3');
      curve(`out${i}`, 0, [on(pi ? Math.PI : p), exit([0, 0], [Math.cos(p), Math.sin(p)], 4.6)], 'stroke:var(--blue);stroke-width:1.8');
    }
    mark('charge', '', 'green', 0, [now]); mark('det', '', 'pink', 0, [[0, DETECTOR]]);
  }
  return fig.finish();
}
