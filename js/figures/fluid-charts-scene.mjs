// ABOUTME: The charts of the fluid dynamics page as data: six modes (lines, loop, pair, pipe, stretch, zoom), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (fluid-charts.mjs) uses the same call. Unit tests:
// scripts/test-fluid-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'lines' | 'loop' | 'pair' | 'pipe' | 'stretch' | 'zoom'} Mode */
/**
 * @typedef {object} State
 * @property {number} T @property {number} A  lines: the time, and the strength of the changing crosswind
 * @property {V} c @property {number} r  loop: the centre and the radius of the circle
 * @property {V} b @property {number} g  pair: the place and the strength of the second vortex
 * @property {number} R @property {number} mu  pipe: the radius and the viscosity
 * @property {number} core @property {number} nu  stretch: the radius of the vortex core, and the viscosity
 * @property {number} p @property {number} d  zoom: which norm, and the dimension
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** lines: the field is (1, A cos t), the same at all places. The way of the particle that left the origin at time s, at time t. @param {number} A @param {number} s @param {number} t @returns {V} */
export const particle = (A, s, t) => [t - s, A * (Math.sin(t) - Math.sin(s))];
/** The greatest height between the dye line at time T and the path of the first particle. @param {State} s */
export const apart = ({ A, T }) => Math.max(...range(100).map((q) => Math.abs(particle(A, T - q * T, T)[1] - A * Math.sin(q * T))));

/** @type {{ id: string, at: V, g: number }[]} */
export const VORTICES = [{ id: 'v1', at: [-1.5, 1], g: 2 }, { id: 'v2', at: [1.5, 1.2], g: 1 }, { id: 'v3', at: [0.2, -1.5], g: -3 }];
const dist = (/** @type {V} */ a, /** @type {V} */ b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The vortices inside the circle, or null if it passes through one. @param {State} s */
export const inside = ({ c, r }) => (VORTICES.some((v) => Math.abs(dist(v.at, c) - r) < 0.02) ? null : VORTICES.filter((v) => dist(v.at, c) < r));
/** @param {State} s */
export const circulation = (s) => inside(s)?.reduce((t, v) => t + v.g, 0) ?? null;

/** pair: the first vortex, of strength 1. */
export const FIRST = /** @type {V} */ ([-1, 0]);
/** The speed a vortex of strength g gives at `at` when it sits at `from`. @param {number} g @param {V} from @param {V} at @returns {V} */
export function push(g, from, at) { const x = at[0] - from[0], y = at[1] - from[1], q = (2 * Math.PI * (x * x + y * y)) / g; return [-y / q + 0, x / q + 0]; }
/** The centre both vortices circle about, or null if they travel on straight lines. @param {State} s @returns {V | null} */
export const centre = ({ b, g }) => (g === -1 ? null : [(FIRST[0] + g * b[0]) / (1 + g), (FIRST[1] + g * b[1]) / (1 + g)]);

/** pipe: the speed at distance x from the axis; the pressure drop per length is 4 units. @param {State} s @param {number} x */
export const speed = ({ R, mu }, x) => Math.max(0, (R * R - x * x) / mu);
/** What passes through the pipe per second. @param {State} s */
export const flux = ({ R, mu }) => (Math.PI * R ** 4) / (2 * mu);

/** stretch: Burgers' vortex with circulation π: vorticity at distance x from the axis. @param {State} s @param {number} x */
export const vorticity = ({ core }, x) => Math.exp(-((x / core) ** 2)) / core ** 2;
/** The rate at which the fluid must be pulled apart along the axis to hold this core. @param {State} s */
export const pull = ({ core, nu }) => (4 * nu) / core ** 2;

/** zoom: the p-norm of λu(λx) is λ to this power times that of u. @param {number} d @param {number} p */
export const power = (d, p) => 1 - d / p;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  lines: [{ x: [0, 8], y: [-2.4, 3], title: 'a view of the flow from above', every: { x: 2, y: 1 } }],
  loop: [{ x: [-3, 3], y: [-3, 3], square: true, title: 'three vortices and a loop', every: { x: 1, y: 1 } }],
  pair: [{ x: [-4, 4], y: [-4, 4], square: true, title: 'two vortices and their paths', every: { x: 2, y: 2 } }],
  pipe: [{ x: [-2.2, 2.2], y: [0, 4.4], title: 'distance from the axis across, speed up', every: { x: 1, y: 1 } }],
  stretch: [{ x: [0, 3], y: [0, 4.4], title: 'distance from the axis across, vorticity up', every: { x: 1, y: 1 } }],
  zoom: [{ x: [1, 6], y: [-3, 1], title: 'p across, power of λ up', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'loop' || mode === 'pair' ? [440, 440] : [640, 360]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  lines: [{ id: 't', name: 'particle', chart: 0 }, { id: 'n-stream', chart: 0, bare: true }, { id: 'n-dye', chart: 0, bare: true }, { id: 'n-path', chart: 0, bare: true }],
  loop: [...VORTICES.map((v) => ({ id: v.id, chart: 0 })), { id: 'c', name: 'centre of the loop', chart: 0 }],
  pair: [{ id: 'mid', chart: 0 }, { id: 'a', chart: 0 }, { id: 'b', name: 'vortex 2', chart: 0 }],
  pipe: [{ id: 'R', name: 'R', chart: 0 }],
  stretch: [{ id: 'core', name: 'core', chart: 0 }],
  zoom: [{ id: 'p', name: 'p', chart: 0 }],
};
/** @type {Record<Mode, { key: 'A' | 'r' | 'g' | 'mu' | 'nu' | 'd', label: string, min: number, max: number, step: number }>} */
export const SLIDER = {
  lines: { key: 'A', label: 'crosswind $A$', min: 0, max: 1, step: 0.1 },
  loop: { key: 'r', label: 'radius $r$', min: 0.5, max: 3, step: 0.1 },
  pair: { key: 'g', label: 'strength $\\Gamma_2$', min: -2, max: 2, step: 0.25 },
  pipe: { key: 'mu', label: 'viscosity $\\mu$', min: 1, max: 4, step: 0.25 },
  stretch: { key: 'nu', label: 'viscosity $\\nu$', min: 0.25, max: 2, step: 0.25 },
  zoom: { key: 'd', label: 'dimension $d$', min: 2, max: 4, step: 1 },
};
/** @returns {State} */
export const opening = () => ({ T: 4, A: 1, c: [-1.5, -0.6], r: 0.9, b: [2, 1], g: 0.5, R: 1, mu: 1, core: 1, nu: 0.5, p: 5, d: 3 });
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
const tenth = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => +clamp(v, lo, hi).toFixed(1) + 0;
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) {
  if (mode === 'lines') return { ...s, T: tenth(z[0], 0, 8) };
  if (mode === 'loop') return { ...s, c: [tenth(z[0], -3, 3), tenth(z[1], -3, 3)] };
  if (mode === 'pair') { const b = /** @type {V} */ ([tenth(z[0], -4, 4), tenth(z[1], -4, 4)]); return dist(b, FIRST) < 0.45 ? s : { ...s, b }; }
  if (mode === 'pipe') return { ...s, R: tenth(z[0], 0.5, 2) };
  if (mode === 'stretch') return { ...s, core: tenth(z[0], 0.5, 2) };
  return { ...s, p: Math.round(clamp(z[0], 1, 6) * 2) / 2 };
}
/** The state after `by` steps to the right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  const step = by / 10, rise = up / 10, along = step + rise;
  if (mode === 'loop') return moved(mode, s, id, [s.c[0] + step, s.c[1] + rise]);
  if (mode === 'pair') return moved(mode, s, id, [s.b[0] + step, s.b[1] + rise]);
  return moved(mode, s, id, [{ lines: s.T, pipe: s.R, stretch: s.core, zoom: s.p }[mode] + (mode === 'zoom' ? 5 * along : along), 0]);
}

const two = (/** @type {number} */ v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace(/\.?0+$/, '');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'lines') return `Time $t=${s.T}$. The velocity is $(1,\\,${two(s.A * Math.cos(s.T))})$ at all places.`;
  if (mode === 'loop') { const v = inside(s); return v === null ? 'The loop passes through a vortex. Its circulation is not defined.' : `The loop goes round ${v.length === 0 ? 'no vortex' : v.length === 1 ? 'one vortex' : `${v.length} vortices`}. Its circulation is $${circulation(s)}$.`; }
  if (mode === 'pair') { const q = dist(s.b, FIRST), o = centre(s); return `$\\Gamma_1=1$, $\\Gamma_2=${s.g}$, distance $${two(q)}$. ${o ? `Both circle about the grey point, once in $${two((4 * Math.PI ** 2 * q * q) / Math.abs(1 + s.g))}$ seconds.` : 'Both travel straight on, side by side.'}`; }
  if (mode === 'pipe') return `Speed on the axis $${two(speed(s, 0))}$, mean speed $${two(flux(s) / (Math.PI * s.R ** 2))}$, flow per second $${two(flux(s))}$.`;
  if (mode === 'stretch') return `Vorticity on the axis $${two(vorticity(s, 0))}$. To hold this core, the fluid must be pulled apart at the rate $\\alpha=${two(pull(s))}$.`;
  const e = power(s.d, s.p);
  return `$d=${s.d}$, $p=${s.p}$. Zooming in by $\\lambda$ multiplies the norm by $${e === 0 ? '\\lambda^0=1' : `\\lambda^{${two(e)}}`}$.`;
}
/** @param {Mode} mode @param {State} s */
export function describe(mode, s) {
  if (mode === 'loop') return `the centre of the loop is at ${s.c[0]}, ${s.c[1]}. Arrow keys move it.`;
  if (mode === 'pair') return `vortex 2 is at ${s.b[0]}, ${s.b[1]}. Arrow keys move it.`;
  return `${{ lines: `time ${s.T}`, pipe: `radius ${s.R}`, stretch: `core radius ${s.core}`, zoom: `p = ${s.p}, power ${two(power(s.d, s.p))}` }[mode]}. Left and right arrow keys move it.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const START = opening();
const weak = (/** @type {State} */ s) => (s.A < 0.5 ? '$A$ is less than $0.5$.' : '');
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  lines: [
    {
      goal: 'With $A\\ge0.5$, find a time at which all streamlines run straight across, although the dye line is bent.',
      check: (s) => weak(s) || (Math.abs(Math.cos(s.T)) < 0.06 || `the streamlines have slope $${two(s.A * Math.cos(s.T))}$.`),
      why: 'The streamlines show the velocity at this moment only. The dye remembers all earlier moments.',
      hint: 'The slope of the streamlines is $A\\cos t$.',
    },
    {
      goal: 'With $A\\ge0.5$, find a time $t\\ge3$ at which the dye line lies on the path of the particle.',
      check: (s) => weak(s) || (s.T < 3 ? '$t$ is less than $3$.' : apart(s) < 0.1 || `they are up to $${two(apart(s))}$ apart.`),
      why: 'This happens after one whole period, near $t=2\\pi$. Then the wind has gone through the same changes seen from the start and from the end. At other times the two lines differ.',
      hint: 'The wind repeats itself.',
    },
    {
      goal: 'With $A\\ge0.5$, find a time $t\\ge1$ at which the path of the particle is a straight line.',
      impossible: true,
      check: (s) => weak(s) || (s.T < 1 ? '$t$ is less than $1$.' : 'the path is bent.'),
      why: 'The path is the curve $y=A\\sin x$. A particle follows the arrows, but the arrows turn while it moves. If the flow does not change with time, path, dye line and streamline are the same.',
    },
  ],
  loop: [
    {
      goal: 'Give the loop the circulation $3$.',
      check: (s) => circulation(s) === 3 || (circulation(s) === null ? 'the loop passes through a vortex.' : `the circulation is $${circulation(s)}$.`),
      why: 'The loop goes round the vortices of strength $2$ and $1$. It does not matter how large it is or where it runs between the vortices.',
      hint: 'Which vortices add up to $3$?',
    },
    {
      goal: 'Give the loop the circulation $0$ although it goes round at least one vortex.',
      check: (s) => { const v = inside(s); return v === null ? 'the loop passes through a vortex.' : v.length === 0 ? 'the loop goes round no vortex.' : circulation(s) === 0 || `the circulation is $${circulation(s)}$.`; },
      why: 'The strengths $2$, $1$ and $-3$ cancel. So circulation $0$ does not mean that there is no vorticity inside.',
      hint: 'Make the loop large.',
    },
    {
      goal: 'Find a loop that goes round no vortex and has a circulation different from $0$.',
      impossible: true,
      check: (s) => { const v = inside(s); return v === null ? 'the loop passes through a vortex.' : v.length ? 'the loop goes round a vortex.' : 'the circulation is $0$.'; },
      why: "By Stokes' theorem the circulation is the integral of the vorticity over the disk inside. Between the vortices the vorticity is $0$, although the fluid moves there.",
    },
  ],
  pair: [
    {
      goal: 'Choose $\\Gamma_2$ so that both vortices travel along straight lines.',
      check: (s) => s.g === -1 || 'they go round in circles.',
      why: 'Each vortex is carried by the other one, never by itself. For opposite strengths both are pushed in the same direction at the same speed. A smoke ring moves for the same reason.',
      hint: 'Both must get the same velocity.',
    },
    {
      goal: 'Choose $\\Gamma_2\\ne0$ so that both vortices run on the same circle.',
      check: (s) => s.g === 1 || (s.g === 0 ? '$\\Gamma_2$ is $0$.' : 'they do not share a circle.'),
      why: 'The centre is the mean of the two places, weighted with the strengths. For equal strengths it is halfway between them.',
      hint: 'Where must the centre be?',
    },
    {
      goal: 'Choose $\\Gamma_2\\ne0$ and a place for vortex $2$ so that vortex $1$ stands still.',
      impossible: true,
      check: (s) => (s.g === 0 ? '$\\Gamma_2$ is $0$.' : 'vortex $1$ moves.'),
      why: 'Vortex $2$ gives vortex $1$ the speed $\\frac{|\\Gamma_2|}{2\\pi d}$. It falls with the distance $d$, but it is never $0$.',
    },
  ],
  pipe: [
    {
      goal: 'Keep $\\mu=1$ and double the flow per second, to within $5\\%$.',
      check: (s) => (s.mu !== 1 ? '$\\mu$ is not $1$.' : Math.abs(flux(s) / flux(START) - 2) <= 0.1 || `the flow is $${two(flux(s) / flux(START))}$ times that at the start.`),
      why: 'A radius larger by a fifth is enough, because the flow grows like $R^4$. A wider pipe has more room, and its middle is further from the wall that holds the fluid back.',
      hint: 'A small change of the radius does it.',
    },
    {
      goal: 'Set $\\mu=4$ and bring the speed on the axis back to $1$.',
      check: (s) => (s.mu !== 4 ? '$\\mu$ is not $4$.' : speed(s, 0) === 1 || `the speed on the axis is $${two(speed(s, 0))}$.`),
      why: 'The speed on the axis is proportional to $R^2/\\mu$. So four times the viscosity is balanced by twice the radius.',
      hint: 'How does the height of the parabola depend on $R$?',
    },
    {
      goal: 'Make the mean speed greater than half of the speed on the axis.',
      impossible: true,
      check: (s) => `the mean speed is $${two(flux(s) / (Math.PI * s.R ** 2))}$, exactly half of $${two(speed(s, 0))}$.`,
      why: 'The profile is always a parabola that is $0$ at the wall. Its mean over the round cross-section is half of its greatest value, for every $R$ and $\\mu$. A turbulent flow has a flatter profile and a greater share.',
    },
  ],
  stretch: [
    {
      goal: 'Keep $\\nu=0.5$ and make the vorticity on the axis $4$ times as large as at the start.',
      check: (s) => (s.nu !== 0.5 ? '$\\nu$ is not $0.5$.' : vorticity(s, 0) === 4 || `it is $${two(vorticity(s, 0))}$ times as large.`),
      why: 'Half the core radius means a quarter of the area, so the same rotation is packed four times as densely. For this the fluid must be pulled apart four times as fast.',
      hint: 'Drag the core inwards.',
    },
    {
      goal: 'Double the viscosity to $\\nu=1$ and hold the core at the radius $1$.',
      check: (s) => (s.nu !== 1 ? '$\\nu$ is not $1$.' : s.core === 1 || `the core radius is $${s.core}$.`),
      why: 'Viscosity spreads the core, and the pull squeezes it. With twice the viscosity the pull must be twice as strong.',
    },
    {
      goal: 'Change the circulation around a very large circle.',
      impossible: true,
      check: () => 'the circulation is $\\pi$, as at the start.',
      why: 'The area under the vorticity, taken over the whole plane across the axis, is $\\pi$ for every core. Stretching does not make rotation. It concentrates it.',
    },
  ],
  zoom: [
    {
      goal: 'Let $d=3$. Find the norm that zooming in does not change.',
      check: (s) => (s.d !== 3 ? '$d$ is not $3$.' : s.p === 3 || `the power is $${two(power(3, s.p))}$.`),
      why: 'For $p=d$ the power $1-\\frac dp$ is $0$. Such a norm is called critical.',
      hint: 'Where does the curve cross $0$?',
    },
    {
      goal: 'Let $p=2$, the norm of the energy. Choose $d$ so that zooming in does not change it.',
      check: (s) => (s.p !== 2 ? '$p$ is not $2$.' : s.d === 2 || `the power is $${two(power(s.d, 2))}$.`),
      why: 'In the plane the energy is critical. That is why it is strong enough there.',
    },
    {
      goal: 'Let $d=3$ and $p=2$. Make the norm grow when you zoom in.',
      impossible: true,
      check: (s) => (s.d !== 3 ? '$d$ is not $3$.' : s.p !== 2 ? '$p$ is not $2$.' : 'the power is $-0.5$.'),
      why: 'Nothing is left to choose. In space a flow can be squeezed into a tiny region and get very fast there, and its energy still becomes smaller. So a bound for the energy says nothing about very small scales.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const CURVE = 'stroke-width:2.5', THIN = 'stroke:var(--mute);stroke-width:1.2';
/** @param {V} c @param {number} r @returns {V[]} */
const circle = (c, r) => range(90).map((q) => [c[0] + r * Math.cos(2 * Math.PI * q), c[1] + r * Math.sin(2 * Math.PI * q)]);

/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark } = fig;
  if (mode === 'lines') {
    const m = s.A * Math.cos(s.T);
    /** The line through (4, c) with slope m, as far as it is under the key. @param {number} c @param {number} m @returns {V[]} */
    const below = (c, m) => { const top = 2.4, x = m === 0 ? Infinity : 4 + (top - c) / m, at = (/** @type {number} */ t) => /** @type {V} */ ([t, c + m * (t - 4)]); const from = m < 0 ? Math.max(0, x) : 0, to = m > 0 ? Math.min(8, x) : 8; return m === 0 && c > top ? [] : from < to ? [at(from), at(to)] : []; };
    for (let k = -10; k <= 10; k += 2) curve(`s${k}`, 0, below(k / 1.7, m), 'stroke:color-mix(in srgb, var(--blue) 60%, var(--panel));stroke-width:1.2', false);
    curve('path', 0, range(80).map((q) => particle(s.A, 0, q * s.T)), `stroke:var(--green);${CURVE};stroke-dasharray:7 4`);
    curve('dye', 0, range(80).map((q) => particle(s.A, (1 - q) * s.T, s.T)), `stroke:var(--pink);${CURVE}`);
    mark('t', 'particle', 'yellow', 0, [particle(s.A, 0, s.T)]);
    mark('n-stream', 'streamlines', 'blue', 0, [[4.75, 2.72]], 'right');
    mark('n-dye', 'dye line', 'pink', 0, [[0.45, 2.72]], 'right');
    mark('n-path', 'path', 'green', 0, [[3, 2.72]], 'right');
    curve('k-dye', 0, [[0.1, 2.72], [0.45, 2.72]], `stroke:var(--pink);${CURVE}`, false);
    curve('k-path', 0, [[2.6, 2.72], [3, 2.72]], `stroke:var(--green);${CURVE};stroke-dasharray:7 4`, false);
    curve('k-stream', 0, [[4.35, 2.72], [4.75, 2.72]], 'stroke:color-mix(in srgb, var(--blue) 60%, var(--panel));stroke-width:1.2', false);
  } else if (mode === 'loop') {
    curve('loop', 0, circle(s.c, s.r), `stroke:var(--yellow);${CURVE}`);
    for (const v of VORTICES) mark(v.id, `${v.g > 0 ? '+' : '\u2212'}${Math.abs(v.g)}`, v.g > 0 ? 'blue' : 'pink', 0, [v.at]);
    mark('c', 'loop', 'yellow', 0, [s.c]);
  } else if (mode === 'pair') {
    const o = centre(s), va = push(s.g, s.b, FIRST), vb = push(1, FIRST, s.b);
    const far = (/** @type {V} */ at, /** @type {V} */ v) => { const n = Math.hypot(...v); return n === 0 ? [] : /** @type {V[]} */ ([[at[0] - (12 * v[0]) / n, at[1] - (12 * v[1]) / n], [at[0] + (12 * v[0]) / n, at[1] + (12 * v[1]) / n]]); };
    const way = (/** @type {V} */ at, /** @type {V} */ v) => (o ? (dist(o, at) < 1e-9 ? [] : circle(o, dist(o, at))) : far(at, v));
    curve('way-a', 0, way(FIRST, va), 'stroke:var(--blue);stroke-width:1.5;stroke-dasharray:5 4');
    curve('way-b', 0, way(s.b, vb), 'stroke:var(--yellow);stroke-width:1.5;stroke-dasharray:5 4');
    // One scale for both arrows, so that their lengths compare the speeds.
    const scale = Math.min(14, 2 / Math.max(Math.hypot(...va), Math.hypot(...vb), 1e-9));
    const arrow = (/** @type {string} */ id, /** @type {V} */ at, /** @type {V} */ v, /** @type {string} */ color) => {
      const n = Math.hypot(...v), len = scale * n, u = /** @type {V} */ ([v[0] / n, v[1] / n]), tip = /** @type {V} */ ([at[0] + len * u[0], at[1] + len * u[1]]), k = Math.min(0.25, len / 2);
      curve(id, 0, n === 0 ? [] : [at, tip, [tip[0] - k * (u[0] - 0.6 * u[1]), tip[1] - k * (u[1] + 0.6 * u[0])], tip, [tip[0] - k * (u[0] + 0.6 * u[1]), tip[1] - k * (u[1] - 0.6 * u[0])]], `stroke:var(--${color});stroke-width:3`);
    };
    arrow('go-a', FIRST, va, 'blue'); arrow('go-b', s.b, vb, 'yellow');
    if (o) mark('mid', 'centre', 'mute', 0, [o]);
    mark('a', 'vortex 1', 'blue', 0, [FIRST]);
    mark('b', 'vortex 2', 'yellow', 0, [s.b]);
  } else if (mode === 'pipe') {
    for (const x of [-s.R, s.R]) curve(x < 0 ? 'wall-l' : 'wall-r', 0, [[x, 0], [x, 4.4]], 'stroke:var(--mute);stroke-width:4');
    curve('start', 0, range(60).map((q) => { const x = 2 * q - 1; return [x, speed(START, x)]; }), `${THIN};stroke-dasharray:4 4`, false);
    for (let i = -4; i <= 4; i++) { const x = (i * s.R) / 5; curve(`a${i}`, 0, [[x, 0], [x, speed(s, x)]], 'stroke:color-mix(in srgb, var(--blue) 60%, var(--panel));stroke-width:1.5', false); }
    curve('now', 0, range(60).map((q) => { const x = (2 * q - 1) * s.R; return [x, speed(s, x)]; }), `stroke:var(--blue);${CURVE}`);
    mark('R', 'R', 'yellow', 0, [[s.R, 0]]);
  } else if (mode === 'stretch') {
    curve('start', 0, range(90).map((q) => [3 * q, vorticity(START, 3 * q)]), `${THIN};stroke-dasharray:4 4`, false);
    curve('now', 0, range(90).map((q) => [3 * q, vorticity(s, 3 * q)]), `stroke:var(--violet);${CURVE}`);
    mark('core', 'core', 'yellow', 0, [[s.core, vorticity(s, s.core)]]);
  } else {
    curve('zero', 0, [[1, 0], [6, 0]], THIN);
    for (const d of [2, 3, 4]) curve(`d${d}`, 0, range(80).map((q) => [1 + 5 * q, power(d, 1 + 5 * q)]), 'stroke:color-mix(in srgb, var(--mute) 70%, var(--panel));stroke-width:1.2', false);
    curve('now', 0, range(80).map((q) => [1 + 5 * q, power(s.d, 1 + 5 * q)]), `stroke:var(--green);${CURVE}`);
    mark('p', 'p', 'yellow', 0, [[s.p, power(s.d, s.p)]]);
  }
  return fig.finish();
}

/** The point under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
