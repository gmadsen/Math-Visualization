// ABOUTME: The charts of the conformal field theory page as data: three modes (ring, cross, levels), each with its mathematics,
// ABOUTME: its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (conformal-charts.mjs) uses the same call. Unit tests:
// scripts/test-conformal-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'ring' | 'cross' | 'levels'} Mode */
/**
 * @typedef {object} State
 * @property {number} u  ring: the distance along the cylinder
 * @property {number} l  ring, levels: the circumference
 * @property {V} z  cross: the fourth point
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The correlation of two spins of the critical magnet at the distance u in the plane. @param {number} u */
export const plane = (u) => u ** -0.25;
/** The same on a cylinder of circumference l, along its axis. @param {number} u @param {number} l */
export const cylinder = (u, l) => ((l / Math.PI) * Math.sinh((Math.PI * u) / l)) ** -0.25;

/** The three fixed points: 1, i, −1. @type {V[]} */
export const FIXED = [[1, 0], [0, 1], [-1, 0]];
const minus = (/** @type {V} */ a, /** @type {V} */ b) => /** @type {V} */ ([a[0] - b[0], a[1] - b[1]]);
const times = (/** @type {V} */ a, /** @type {V} */ b) => /** @type {V} */ ([a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]);
const size = (/** @type {V} */ a) => Math.hypot(...a);
const same = (/** @type {V} */ a, /** @type {V} */ b) => size(minus(a, b)) < 1e-9;
/** The cross-ratio (z₁−z₂)(z₃−z₄) / (z₁−z₃)(z₂−z₄) of the fixed points and z, or null at z = z₂, where it is infinite. @param {V} z @returns {V | null} */
export function cross(z) {
  const [a, b, c] = FIXED;
  if (same(z, b)) return null;
  const top = times(minus(a, b), minus(c, z)), low = times(minus(a, c), minus(b, z)), n = low[0] ** 2 + low[1] ** 2, [x, y] = times(top, [low[0], -low[1]]);
  return [x / n + 0, y / n + 0];
}
/** The correlation of four spins of the critical magnet at the fixed points and z; infinite when two of them meet. @param {V} z */
export function spins(z) {
  const [a, b, c] = FIXED, x = cross(z);
  if (!x || FIXED.some((p) => same(p, z))) return Infinity;
  const d = (/** @type {V} */ p, /** @type {V} */ q) => size(minus(p, q));
  return ((d(a, c) * d(b, z)) / (d(a, b) * d(b, c) * d(c, z) * d(a, z))) ** 0.25 * Math.sqrt((1 + size(x) + size(minus([1, 0], x))) / 2);
}
/** The three lowest energies of the critical magnet on a ring of length l, one for each field: 2π/l · (2h − 1/24). @param {number} l @returns {[number, number, number]} */
export const energies = (l) => /** @type {[number, number, number]} */ ([0, 1 / 8, 1].map((d) => ((2 * Math.PI) / l) * (d - 1 / 24)));

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  ring: [{ x: [0, 20], y: [0, 1.2], title: 'distance u across, correlation of two spins up', every: { x: 5, y: 0.2 } }],
  cross: [{ x: [-2, 2], y: [-2, 2], square: true, title: 'four points', every: { x: 1, y: 1 } }, { x: [-1.5, 2.5], y: [-2, 2], square: true, title: 'their cross-ratio x', every: { x: 1, y: 1 } }],
  levels: [{ x: [1, 12], y: [-0.4, 1.6], title: 'length L of the ring across, energy up', every: { x: 1, y: 0.2 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => [640, mode === 'cross' ? 320 : 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  ring: [{ id: 'u', name: 'u', chart: 0 }, { id: 'n-p', chart: 0, bare: true }, { id: 'n-c', chart: 0, bare: true }],
  cross: [{ id: 'z', name: 'z₄', chart: 0 }, { id: 'n-1', chart: 0, bare: true }, { id: 'n-2', chart: 0, bare: true }, { id: 'n-3', chart: 0, bare: true }, { id: 'n-x', chart: 1, bare: true }],
  levels: [{ id: 'l', name: 'L', chart: 0 }, { id: 'n-e', chart: 0, bare: true }, { id: 'n-s', chart: 0, bare: true }, { id: 'n-0', chart: 0, bare: true }],
};
/** @typedef {{ key: 'l', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = { ring: [{ key: 'l', label: 'circumference $L$', min: 2, max: 40, step: 1, digits: 0 }], cross: [], levels: [] };
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ u: 4, l: mode === 'ring' ? 12 : 3, z: [1, -1] });

const clamp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => Math.min(b, Math.max(a, x));
const STEP = { ring: 0.5, cross: 0.05, levels: 0.1 };
const snap = (/** @type {number} */ d, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => +(d * Math.round(clamp(a, b, x) / d)).toFixed(2) + 0;
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export function moved(mode, s, _id, z) {
  if (mode === 'ring') return { ...s, u: snap(STEP.ring, 1, 20, z[0]) };
  if (mode === 'cross') return { ...s, z: [snap(STEP.cross, -2, 2, z[0]), snap(STEP.cross, -2, 2, z[1])] };
  return { ...s, l: snap(STEP.levels, 1, 12, z[0]) };
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export const nudged = (mode, s, id, by, up) => (mode === 'cross' ? moved(mode, s, id, [s.z[0] + STEP.cross * by, s.z[1] + STEP.cross * up]) : moved(mode, s, id, [(mode === 'ring' ? s.u : s.l) + STEP[mode] * (by + up), 0]));

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const complex = (/** @type {V} */ [x, y], d = 2) => (+num(y, d) === 0 ? num(x, d) : `${num(x, d)}${y < 0 ? '-' : '+'}${num(Math.abs(y), d)}\\,i`);
const met = (/** @type {V} */ z) => FIXED.findIndex((p) => same(p, z)) + 1;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'ring') return `At the distance $u=${num(s.u, 1)}$ the correlation is $${num(plane(s.u), 3)}$ in the plane and $${num(cylinder(s.u, s.l), 3)}$ on the cylinder with circumference $L=${s.l}$.`;
  if (mode === 'cross') {
    const k = met(s.z), x = cross(s.z);
    if (k || !x) return `$z_4=z_${k}$: two of the points are the same, and the correlation is infinite.`;
    return `$z_4=${complex(s.z)}$ and $x=${complex(x, 3)}$. The correlation of four spins at these points is $${num(spins(s.z), 3)}$.`;
  }
  const [a, b, c] = energies(s.l);
  return `$L=${num(s.l, 1)}$: the lowest energy is $${num(a, 3)}$. The spin state lies higher by $${num(b - a, 3)}$, and the energy state by $${num(c - a, 3)}$.`;
}
/** @param {Mode} mode @param {State} s */
export function describe(mode, s) {
  if (mode === 'ring') return `distance ${num(s.u, 1)}, correlation ${num(cylinder(s.u, s.l), 3)} on the cylinder. Left and right arrow keys move it.`;
  if (mode === 'levels') return `length ${num(s.l, 1)}, lowest energy ${num(energies(s.l)[0], 3)}. Left and right arrow keys move it.`;
  const x = cross(s.z);
  return `fourth point ${num(s.z[0])} + ${num(s.z[1])} i, cross-ratio ${x ? `${num(x[0])} + ${num(x[1])} i` : 'infinite'}. Arrow keys move it.`;
}

const EPS = 1e-6;
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  ring: [
    {
      goal: 'At the distance $1$ the correlation in the plane is $1$. Find the distance at which it is $\\tfrac12$.',
      check: ({ u }) => Math.abs(plane(u) - 0.5) < EPS || `in the plane it is $${num(plane(u), 3)}$.`,
      why: 'Solve $u^{-1/4}=\\tfrac12$: the distance is $16$. To halve it again, one must go $16$ times as far once more. No distance is special.',
      hint: 'Look at the upper curve. It falls very slowly.',
    },
    {
      goal: 'Take $u=10$. Choose the widest cylinder for which the correlation there is less than $0.2$.',
      check: ({ u, l }) => (u !== 10 ? 'the distance is not $10$.' : cylinder(u, l) >= 0.2 ? `on the cylinder it is $${num(cylinder(u, l), 3)}$.` : cylinder(u, l + 1) >= 0.2 || 'a wider cylinder is possible.'),
      why: 'In the plane one would have to go as far as $625$. On the cylinder the correlation falls exponentially, like $e^{-\\pi u/4L}$. The circumference $L$ is a scale, and the reader of the curve can find it.',
      hint: 'Move the point to $10$ first, then use the slider.',
    },
    {
      goal: 'Find a circumference for which the correlation on the cylinder is larger than in the plane.',
      impossible: true,
      check: ({ u, l }) => `it is smaller by $${num(plane(u) - cylinder(u, l), 4)}$.`,
      why: 'Always $\\sinh y>y$ for $y>0$, so $\\tfrac L\\pi\\sinh\\tfrac{\\pi u}L>u$. For a very wide cylinder the two curves come close to each other, since near two points it looks like the plane.',
    },
  ],
  cross: [
    {
      goal: 'Find a $z_4$ for which the cross-ratio is $\\tfrac12$.',
      check: ({ z }) => { const x = cross(z); return met(z) || !x ? 'two points are the same.' : same(x, [0.5, 0]) || `it is $${complex(x, 3)}$.`; },
      why: 'The four points are now the corners of a square. Every other four points with the cross-ratio $\\tfrac12$ come from this square by a Möbius map.',
      hint: 'Make the picture as symmetric as you can.',
    },
    {
      goal: 'Find a $z_4$ for which the cross-ratio is real and smaller than $\\tfrac12$, but not $0$.',
      check: ({ z }) => { const x = cross(z); return met(z) || !x ? 'two points are the same.' : Math.abs(x[1]) > EPS ? `it is $${complex(x, 3)}$, and this is not real.` : x[0] < 0.5 - EPS || `it is $${num(x[0], 3)}$.`; },
      why: 'The cross-ratio is real exactly if the four points lie on one circle or one line. Here the circle through the fixed points is $|z|=1$, for example with $z_4=-0.6-0.8\\,i$.',
      hint: 'Which points of the grid lie on the dashed circle?',
    },
    {
      goal: 'Let the four points be different from one another, and make the cross-ratio $1$.',
      impossible: true,
      check: ({ z }) => { const x = cross(z); return met(z) || !x ? 'two points are the same.' : `it is $${complex(x, 3)}$.`; },
      why: 'One finds $1-x=\\frac{(z_1-z_4)(z_2-z_3)}{(z_1-z_3)(z_2-z_4)}$. This is $0$ only if $z_1=z_4$ or $z_2=z_3$. So $0$, $1$ and $\\infty$ mean that two points have met.',
    },
  ],
  levels: [
    {
      goal: 'Find the length at which the lowest energy is $-0.05$, up to $0.001$.',
      check: ({ l }) => Math.abs(energies(l)[0] + 0.05) <= 0.001 || `it is $${num(energies(l)[0], 4)}$.`,
      why: 'The formula is $E_0=-\\tfrac{\\pi c}{6L}$ with $c=\\tfrac12$. So $L=\\tfrac{\\pi}{0.6}\\approx5.2$.',
      hint: 'The lowest curve comes from below and rises towards $0$.',
    },
    {
      goal: 'Find the length at which the spin state lies higher than the lowest state by $0.1$, up to $0.002$.',
      check: ({ l }) => { const [a, b] = energies(l); return Math.abs(b - a - 0.1) <= 0.002 || `the difference is $${num(b - a, 4)}$.`; },
      why: 'The difference is $\\tfrac{2\\pi}L$ times the scaling dimension $\\tfrac18$ of the spin. So one can measure a scaling dimension on a ring.',
      hint: 'On a longer ring all the levels are closer together.',
    },
    {
      goal: 'Find a length at which the energy state is less than $7$ times as far from the lowest state as the spin state.',
      impossible: true,
      check: ({ l }) => { const [a, b, c] = energies(l); return `it is $${num((c - a) / (b - a), 2)}$ times as far.`; },
      why: 'The two distances are $\\tfrac{2\\pi}L\\cdot1$ and $\\tfrac{2\\pi}L\\cdot\\tfrac18$. Their quotient is $8$ on every ring. The length only sets the unit.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig;
  const key = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ x, /** @type {number} */ y, more = '') => {
    const c = CHARTS[mode][0], span = c.x[1] - c.x[0];
    curve(`k-${id}`, 0, [[x, y], [x + 0.05 * span, y]], `stroke:var(--${hue});stroke-width:2.5${more}`, false);
    mark(id, name, hue, 0, [[x + 0.06 * span, y]], 'right');
  };
  const along = (/** @type {number} */ a, /** @type {number} */ b, /** @type {(t: number) => number} */ f) => Array.from({ length: 201 }, (_, i) => { const t = a + ((b - a) * i) / 200; return /** @type {V} */ ([t, f(t)]); });
  const DOT = ';stroke-width:9;stroke-linecap:round', GUIDE = 'stroke:var(--mute);stroke-width:1;stroke-dasharray:2 4';
  if (mode === 'ring') {
    const y = cylinder(s.u, s.l);
    curve('at', 0, [[s.u, 0], [s.u, plane(s.u)]], GUIDE, false);
    curve('p', 0, along(0.5, 20, plane), 'stroke:var(--blue);stroke-width:2.6');
    curve('c', 0, along(0.5, 20, (u) => cylinder(u, s.l)), 'stroke:var(--green);stroke-width:2.6;stroke-dasharray:7 4');
    key('n-p', 'plane', 'blue', 7, 1.1); key('n-c', 'cylinder', 'green', 13, 1.1, ';stroke-dasharray:7 4');
    mark('u', 'u', 'yellow', 0, [[s.u, y], [s.u, y - 0.05], [s.u, y + 0.05]]);
  } else if (mode === 'cross') {
    const x = cross(s.z), ring = Array.from({ length: 121 }, (_, i) => /** @type {V} */ ([Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)]));
    curve('circle', 0, ring, 'stroke:var(--mute);stroke-width:1.4;stroke-dasharray:5 4');
    FIXED.forEach((p, i) => { curve(`f${i}`, 0, [p, p], `stroke:var(--blue)${DOT}`, false); mark(`n-${i + 1}`, ['z₁', 'z₂', 'z₃'][i], 'blue', 0, [p, [p[0] * 1.1, p[1] * 1.1], [p[0] * 0.9, p[1] * 0.9]], true); });
    curve('real', 1, [[-1.5, 0], [2.5, 0]], 'stroke:var(--mute);stroke-width:1.4;stroke-dasharray:5 4');
    [0, 1].forEach((t) => curve(`t${t}`, 1, [[t, 0], [t, 0]], `stroke:var(--mute)${DOT}`, false));
    const near = x && x[0] >= -1.5 && x[0] <= 2.5 && Math.abs(x[1]) <= 2;
    curve('x', 1, near ? [x, x] : [], `stroke:var(--green)${DOT}`, false);
    mark('n-x', near ? 'x' : 'x is outside', 'green', 1, near ? [x, [x[0], x[1] + 0.12], [x[0], x[1] - 0.12]] : [[0.5, 1.6]], true);
    mark('z', 'z₄', 'yellow', 0, [s.z]);
  } else {
    const HUES = ['blue', 'green', 'pink'], e = energies(s.l);
    curve('zero', 0, [[1, 0], [12, 0]], 'stroke:var(--mute);stroke-width:1', false);
    curve('at', 0, [[s.l, e[0]], [s.l, Math.min(1.6, e[2])]], GUIDE, false);
    [0, 1, 2].forEach((k) => curve(`e${k}`, 0, along(1, 12, (l) => energies(l)[k]), `stroke:var(--${HUES[k]});stroke-width:2.6`));
    key('n-e', 'energy state', 'pink', 7.4, 1.45); key('n-s', 'spin state', 'green', 7.4, 1.25); key('n-0', 'lowest state', 'blue', 7.4, 1.05);
    mark('l', 'L', 'yellow', 0, [[s.l, e[0]], [s.l, e[0] - 0.08]]);
  }
  return fig.finish();
}

/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
