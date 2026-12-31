// ABOUTME: The charts of the page on elasticity as data: five modes (strain, cut, column, hole, balloon), each with its
// ABOUTME: mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (solid-charts.mjs) uses the same call. Unit tests:
// scripts/test-solid-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'strain' | 'cut' | 'column' | 'hole' | 'balloon'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  strain: how fast the shift to the right grows upward
 * @property {number} b  strain: how fast the shift upward grows to the right
 * @property {number} w  cut: the angle of the normal of the cut in degrees
 * @property {number} s  cut: the vertical principal stress; the horizontal one is 2
 * @property {number} p  column: the load, as a multiple of the critical one
 * @property {number} f  column: the side to which it was pushed, −1, 0 or 1
 * @property {number} h  hole: half of its width, across the pull
 * @property {number} k  hole: half of its height, along the pull
 * @property {number} l  balloon: the stretch
 * @property {number} c  balloon: the second constant of the rubber, as a part of the first
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The mixed entry of the strain, and the angle of the turn. @param {State} s */
export const split = ({ a, b }) => ({ mixed: (a + b) / 2, turn: (b - a) / 2 });
/** The stress across a cut whose normal has the angle w: its normal part and its shear part. @param {{ w: number, s: number }} s */
export function across({ w, s }) {
  const t = (w * Math.PI) / 180, n = [Math.cos(t), Math.sin(t)], f = [2 * n[0], s * n[1]];
  return { n, normal: f[0] * n[0] + f[1] * n[1], shear: f[1] * n[0] - f[0] * n[1] };
}
/** The complete elliptic integrals K and E for the modulus k. @param {number} k @returns {[number, number]} */
export function elliptic(k) {
  let a = 1, g = Math.sqrt(1 - k * k), sum = (k * k) / 2, pow = 1;
  for (let i = 0; i < 12; i++) { const c = (a - g) / 2; [a, g] = [(a + g) / 2, Math.sqrt(a * g)]; sum += pow * c * c; pow *= 2; }
  const K = Math.PI / (2 * a); return [K, K * (1 - sum)];
}
/** The angle at the ends of the bent column under the load p, 0 up to the critical load. @param {number} p */
export function tilt(p) {
  if (p <= 1) return 0;
  let lo = 0, hi = 0.9999999;
  for (let i = 0; i < 60; i++) { const k = (lo + hi) / 2; if ((2 * elliptic(k)[0]) / Math.PI < Math.sqrt(p)) lo = k; else hi = k; }
  return 2 * Math.asin(lo);
}
/** The column of length 1 from its foot to its top. @param {State} s @returns {V[]} */
export function column(s) {
  const n = 400, dt = 1 / n, q = s.p * Math.PI ** 2; let t = s.f * tilt(s.p), v = 0, x = 0, y = 0;
  const out = [/** @type {V} */ ([0, 0])];
  for (let i = 0; i < n; i++) { // the middle point rule
    const tm = t + (v * dt) / 2, vm = v - (q * Math.sin(t) * dt) / 2; x += Math.sin(tm) * dt; y += Math.cos(tm) * dt; t += vm * dt; v -= q * Math.sin(tm) * dt; out.push([x, y]);
  }
  return out;
}
export const height = (/** @type {State} */ s) => { const c = column(s); return c[c.length - 1][1]; };
/** The stress along the rim of the hole at the angle t of the ellipse, as a multiple of the pull. @param {{ h: number, k: number }} s @param {number} t */
export function rim({ h, k }, t) { const m = (h - k) / (h + k), c = Math.cos(2 * t); return (1 - 2 * m - m * m + 2 * c) / (1 + m * m - 2 * m * c); }
/** The pressure in the balloon, up to a constant factor. @param {number} l @param {number} c */
export const pressure = (l, c) => (1 / l - l ** -7) * (1 + c * l * l);
/** Does the pressure rise on the whole way? @param {number} c */
export const rises = (c) => range(800).every((u) => pressure(1.005 + 3.995 * u, c) > pressure(1 + 3.995 * u, c));

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  strain: [{ x: [-1.8, 1.8], y: [-1.8, 1.8], square: true, title: 'the square after the shift', every: { x: 1, y: 1 } }],
  cut: [{ x: [-1.7, 1.7], y: [-1.7, 1.7], square: true, title: 'the cut in the body', every: { x: 1, y: 1 } }, { x: [-2.6, 2.6], y: [-2.6, 2.6], square: true, title: 'pull across, shear up', every: { x: 1, y: 1 } }],
  column: [{ x: [-0.6, 0.6], y: [-0.1, 1.1], square: true, title: 'the column', every: { x: 0.5, y: 0.5 } }, { x: [0.4, 1.9], y: [-150, 150], title: 'load across, end angle up', every: { x: 0.5, y: 45 }, left: 44 }],
  hole: [{ x: [-2.8, 2.8], y: [-2.8, 2.8], square: true, title: 'the plate with the hole', every: { x: 1, y: 1 } }, { x: [0, 90], y: [-2, 18], title: 'angle across, stress up', every: { x: 30, y: 4 } }],
  balloon: [{ x: [-5.4, 5.4], y: [-5.4, 5.4], square: true, title: 'the balloon', every: { x: 5, y: 5 } }, { x: [1, 5.2], y: [0, 1.8], title: 'stretch across, pressure up', every: { x: 1, y: 0.5 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  strain: [],
  cut: [{ id: 'mohr', chart: 1 }],
  column: [{ id: 'foot', chart: 0 }, { id: 'top', chart: 0 }, { id: 'now', chart: 1 }],
  hole: [{ id: 'side', chart: 0 }, { id: 'head', chart: 0 }, { id: 'most', chart: 1 }, { id: 'least', chart: 1 }],
  balloon: [{ id: 'now', chart: 1 }],
};
/** @typedef {{ key: keyof State, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  strain: [{ key: 'a', label: '$\\partial_2u_1$', min: -0.5, max: 0.5, step: 0.1, digits: 1 }, { key: 'b', label: '$\\partial_1u_2$', min: -0.5, max: 0.5, step: 0.1, digits: 1 }],
  cut: [{ key: 'w', label: 'angle of the normal', min: 0, max: 180, step: 15, digits: 0 }, { key: 's', label: '$\\sigma_2$', min: -2, max: 2, step: 0.5, digits: 1 }],
  column: [{ key: 'p', label: 'load', min: 0.5, max: 1.8, step: 0.1, digits: 1 }, { key: 'f', label: 'side', min: -1, max: 1, step: 1, digits: 0 }],
  hole: [{ key: 'h', label: '$a$', min: 0.25, max: 2, step: 0.25, digits: 2 }, { key: 'k', label: '$b$', min: 0.25, max: 2, step: 0.25, digits: 2 }],
  balloon: [{ key: 'l', label: 'stretch $\\lambda$', min: 1, max: 5, step: 0.1, digits: 1 }, { key: 'c', label: '$c$', min: 0, max: 0.3, step: 0.05, digits: 2 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 0.4, b: 0, w: 30, s: 1, p: 0.8, f: 1, h: 1, k: 1, l: 3, c: 0 });
/** No point of these figures is the reader's to move. @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z @returns {State} */
export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _by @param {number} _up @returns {State} */
export const nudged = (_mode, s, _id, _by, _up) => s;
/** @param {Mode} _mode @param {ReturnType<typeof scene>} _sc @param {V} at @returns {V} */
export const pointAt = (_mode, _sc, at) => at;
/** @param {Mode} _mode @param {State} _s */ export const describe = (_mode, _s) => '';

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const same = (/** @type {number} */ u, /** @type {number} */ v) => Math.abs(u - v) < 1e-9;
const most = (/** @type {State} */ s) => rim(s, 0);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'strain') { const { mixed, turn } = split(s); return `Strain: $e_{12}=${num(mixed)}$. Turn: $${num(turn)}$, about $${num((turn * 180) / Math.PI, 0)}^\\circ$.`; }
  if (mode === 'cut') { const { normal, shear } = across(s); return `Across the cut: pull $${num(normal)}$${normal < -1e-9 ? ' (a pressure)' : ''}, shear $${num(shear)}$.`; }
  if (mode === 'column') {
    if (s.p <= 1) return `The load is $${num(s.p, 1)}$ times the critical one. The column is straight, whatever the push.`;
    return s.f === 0 ? `The load is $${num(s.p, 1)}$ times the critical one. The column stands straight, but the smallest push makes it bend.` : `The load is $${num(s.p, 1)}$ times the critical one. The ends turn by $${num((tilt(s.p) * 180) / Math.PI, 0)}^\\circ$, and the height is $${num(height(s))}$ of the length.`;
  }
  if (mode === 'hole') return `At the side the stress is $${num(most(s))}$ times the pull, at the top $${num(rim(s, Math.PI / 2))}$ times.`;
  return `At the stretch $${num(s.l, 1)}$ the pressure is $${num(pressure(s.l, s.c))}$. ${rises(s.c) ? 'It rises on the whole way.' : s.c === 0 ? 'It rises and then falls.' : 'It rises, falls, and rises again.'}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  strain: [
    {
      goal: 'Move the points, but make the strain $0$.',
      check: (s) => s.a === 0 && s.b === 0 ? 'nothing moves here.' : same(s.a, -s.b) || `$e_{12}$ is $${num(split(s).mixed)}$.`,
      why: 'The two derivatives cancel, and the square only turns. It also seems to grow a little. This is an effect of second order, which the linear theory leaves out.',
      hint: 'The two numbers must cancel.',
    },
    {
      goal: 'Change the shape without any turn.',
      check: (s) => s.a === 0 && s.b === 0 ? 'nothing moves here.' : same(s.a, s.b) || `there is a turn of $${num(split(s).turn)}$.`,
      why: 'One diagonal becomes longer and the other one shorter. Seen along the diagonals, a shear is a pull and a pressure of equal size.',
      hint: 'Which matrices have no antisymmetric part?',
    },
    {
      goal: 'Find a strain that is not $0$ and has no direction that becomes shorter.',
      impossible: true,
      check: (s) => split(s).mixed === 0 ? 'here the strain is $0$.' : 'one of the diagonals becomes shorter.',
      why: 'The matrix $e$ has zeros on its diagonal here, so its two eigenvalues are $e_{12}$ and $-e_{12}$. One of them is negative.',
    },
  ],
  cut: [
    {
      goal: 'Find a cut with shear but without any pull or pressure.',
      check: (s) => { const { normal, shear } = across(s); return Math.abs(normal) > 1e-9 ? `there is ${normal > 0 ? 'a pull' : 'a pressure'} of $${num(Math.abs(normal))}$.` : Math.abs(shear) > 1e-9 || 'there is no shear.'; },
      why: 'Pull in one direction and press equally hard in the other. Then the cuts at $45^\\circ$ only slide.',
      hint: 'Take $\\sigma_2=-2$.',
    },
    {
      goal: 'Choose $\\sigma_2$ so that no cut at all has shear.',
      check: (s) => s.s === 2 || 'the cut at $45^\\circ$ has shear.',
      why: 'If both principal stresses are equal, the circle shrinks to a point. In a fluid at rest it is always so: the pressure is the same in all directions.',
      hint: 'The circle on the right must shrink to a point.',
    },
    {
      goal: 'Find a cut with a pull larger than $2$.',
      impossible: true,
      check: (s) => `here the pull is $${num(across(s).normal)}$.`,
      why: 'The pull across any cut lies between the smallest and the largest principal stress, and here neither is larger than $2$.',
    },
  ],
  column: [
    {
      goal: 'Let the column lose more than half of its height.',
      check: (s) => height(s) < 0.5 || `the height is $${num(height(s))}$ of the length.`,
      why: 'About a third more than the critical load is enough. Beyond the critical load a column gives way very fast.',
      hint: 'Raise the load above $1$.',
    },
    {
      goal: 'Let the column stand straight under more than the critical load.',
      check: (s) => s.p <= 1 ? 'the load is not above the critical one.' : s.f === 0 || 'the column is bent.',
      why: 'The straight state still satisfies the equation. But it has more energy than the bent ones nearby, so in reality it does not last.',
      hint: 'What if nobody pushes?',
    },
    {
      goal: 'Bend the column with less than the critical load.',
      impossible: true,
      check: (s) => s.p < 1 ? 'the column stays straight.' : 'the load is not below the critical one.',
      why: 'Below the critical load the straight state is the only state of rest. After a push the column comes back.',
    },
  ],
  hole: [
    {
      goal: 'Make the largest stress $5$ times the pull.',
      check: (s) => same(most(s), 5) || `it is $${num(most(s))}$ times the pull.`,
      why: 'The factor is $1+\\tfrac{2a}b$, so $a=2b$. The size of the hole does not matter, only its form.',
      hint: 'Make the hole twice as wide as high.',
    },
    {
      goal: 'Keep the largest stress below twice the pull.',
      check: (s) => most(s) < 2 || `it is $${num(most(s))}$ times the pull.`,
      why: 'A long hole along the pull does little harm. So put a slot along the lines of force, not across.',
      hint: 'Make the hole high and narrow.',
    },
    {
      goal: 'Choose a hole without any pressure at its rim.',
      impossible: true,
      check: () => 'at the top of the hole the stress is $-1$ times the pull.',
      why: 'At the top and at the bottom it is $-1$ times the pull for every ellipse. The rim there is squeezed from the sides.',
    },
  ],
  balloon: [
    {
      goal: 'Take $c=0$ and reach the largest pressure.',
      check: (s) => s.c !== 0 ? 'here $c$ is not $0$.' : s.l === 1.4 || `at another stretch it is larger than $${num(pressure(s.l, 0))}$.`,
      why: 'The top is at $\\lambda=7^{1/6}\\approx1.38$. That is why the first breaths are the hardest.',
      hint: 'It is not far from the start.',
    },
    {
      goal: 'Choose $c$ so that the pressure rises on the whole way.',
      check: (s) => rises(s.c) || 'the pressure falls somewhere.',
      why: 'Above about $c=0.21$ the bump disappears.',
      hint: 'A larger $c$ stiffens the rubber.',
    },
    {
      goal: 'Take $c=0$ and find a stretch above $1.5$ with a larger pressure than at $1.4$.',
      impossible: true,
      check: (s) => s.c !== 0 ? 'here $c$ is not $0$.' : s.l <= 1.5 ? 'this stretch is too small.' : `here the pressure is $${num(pressure(s.l, 0))}$, and at $1.4$ it is $${num(pressure(1.4, 0))}$.`,
      why: 'After the top the pressure falls like $\\tfrac1\\lambda$. The rubber becomes thinner faster than the force in it grows.',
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
  const AXIS = 'stroke:var(--mute);stroke-width:1', DASH = ';stroke-dasharray:5 4';
  const hor = (/** @type {string} */ id, /** @type {number} */ k, /** @type {number} */ y, css = AXIS) => curve(id, k, [[CHARTS[mode][k].x[0], y], [CHARTS[mode][k].x[1], y]], css, false);
  const ver = (/** @type {string} */ id, /** @type {number} */ k, /** @type {number} */ x) => curve(id, k, [[x, CHARTS[mode][k].y[0]], [x, CHARTS[mode][k].y[1]]], AXIS, false);
  const ring = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ x = 0) => range(90).map((k) => /** @type {V} */ ([x + u * Math.cos(2 * Math.PI * k), v * Math.sin(2 * Math.PI * k)]));
  /** An arrow; one that is too short is not drawn. @param {string} id @param {number} k @param {V} from @param {V} to @param {string} css @param {number} head */
  const arrow = (id, k, from, to, css, head) => {
    const d = Math.hypot(to[0] - from[0], to[1] - from[1]), e = d ? [(to[0] - from[0]) / d, (to[1] - from[1]) / d] : [0, 0], q = Math.min(head, d);
    const side = (/** @type {number} */ g) => /** @type {V} */ ([to[0] - q * e[0] + (g * q * e[1]) / 2, to[1] - q * e[1] - (g * q * e[0]) / 2]);
    curve(id, k, d < 0.02 ? [] : [from, to, side(1), to, side(-1)], css, false);
  };
  if (mode === 'strain') {
    const move = (/** @type {V} */ [x, y]) => /** @type {V} */ ([x + s.a * y, y + s.b * x]), box = /** @type {V[]} */ ([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]);
    curve('old', 0, box, `${AXIS}${DASH}`, false);
    [-0.5, 0, 0.5].forEach((t, i) => { curve(`u${i}`, 0, [move([-1, t]), move([1, t])], 'stroke:var(--blue);stroke-width:1;stroke-opacity:0.6', false); curve(`v${i}`, 0, [move([t, -1]), move([t, 1])], 'stroke:var(--blue);stroke-width:1;stroke-opacity:0.6', false); });
    curve('new', 0, box.map(move), 'stroke:var(--blue);stroke-width:2.5', false);
    curve('ring', 0, ring(1, 1).map(move), 'stroke:var(--green);stroke-width:2', false);
  } else if (mode === 'cut') {
    const { n, normal, shear } = across(s), t = [-n[1], n[0]], at = (/** @type {number} */ u, /** @type {number} */ v) => /** @type {V} */ ([u * n[0] + v * t[0], u * n[1] + v * t[1]]);
    const long = 1 / Math.max(Math.abs(t[0]), Math.abs(t[1]));
    curve('box', 0, [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]], 'stroke:var(--mute);stroke-width:1.5', false);
    curve('cut', 0, [at(0, -long), at(0, long)], 'stroke:var(--ink);stroke-width:2.5', false);
    if (normal >= 0) arrow('pull', 0, at(0, 0), at(0.6 * normal, 0), 'stroke:var(--blue);stroke-width:3', 0.2); else arrow('pull', 0, at(-0.6 * normal, 0), at(0, 0), 'stroke:var(--blue);stroke-width:3', 0.2);
    arrow('shear', 0, at(0.08, 0), at(0.08, 0.6 * shear), 'stroke:var(--pink);stroke-width:3', 0.2);
    hor('h', 1, 0); ver('v', 1, 0);
    curve('mohr-ring', 1, ring((2 - s.s) / 2, (2 - s.s) / 2, (2 + s.s) / 2), 'stroke:var(--green);stroke-width:2', false);
    mark('mohr', '', 'yellow', 1, [[normal, shear]]);
  } else if (mode === 'column') {
    hor('ground', 0, 0);
    const c = column(s), top = c[c.length - 1];
    curve('col', 0, c, 'stroke:var(--blue);stroke-width:4', false); arrow('load', 0, [top[0], Math.min(1.09, top[1] + 0.09 + 0.05 * s.p)], [top[0], top[1] + 0.03], 'stroke:var(--pink);stroke-width:2.5', 0.05);
    mark('foot', '', 'ink', 0, [c[0]]); mark('top', '', 'ink', 0, [top]);
    const deg = 180 / Math.PI;
    curve('calm', 1, [[0.4, 0], [1, 0]], 'stroke:var(--blue);stroke-width:2.5', false); curve('shaky', 1, [[1, 0], [1.9, 0]], `stroke:var(--blue);stroke-width:2${DASH}`, false);
    curve('fork', 1, range(160).map((u) => { const v = 2 * u - 1, p = 1 + 0.9 * v * v; return /** @type {V} */ ([p, Math.sign(v) * tilt(p) * deg]); }), 'stroke:var(--blue);stroke-width:2.5', false);
    mark('now', '', 'yellow', 1, [[s.p, s.f * tilt(s.p) * deg]]);
  } else if (mode === 'hole') {
    curve('hole', 0, ring(s.h, s.k), 'stroke:var(--blue);stroke-width:2.5', false);
    [-2, 0, 2].forEach((x, i) => { arrow(`up${i}`, 0, [x, 2.2], [x, 2.7], 'stroke:var(--mute);stroke-width:2', 0.2); arrow(`dn${i}`, 0, [x, -2.2], [x, -2.7], 'stroke:var(--mute);stroke-width:2', 0.2); });
    mark('side', '', 'yellow', 0, [[s.h, 0]]); mark('head', '', 'pink', 0, [[0, s.k]]);
    hor('zero', 1, 0); hor('one', 1, 1, `${AXIS}${DASH}`);
    curve('rim', 1, range(300).map((u) => /** @type {V} */ ([90 * u, rim(s, (Math.PI / 2) * u)])), 'stroke:var(--blue);stroke-width:2.5', false);
    mark('most', '', 'yellow', 1, [[0, most(s)]]); mark('least', '', 'pink', 1, [[90, -1]]);
  } else {
    curve('start', 0, ring(1, 1), `${AXIS}${DASH}`, false); curve('ball', 0, ring(s.l, s.l), `stroke:var(--pink);stroke-width:${(1.2 + 5 / s.l).toFixed(1)}`, false);
    curve('p', 1, range(400).map((u) => /** @type {V} */ ([1 + 4.2 * u, pressure(1 + 4.2 * u, s.c)])), 'stroke:var(--blue);stroke-width:2.5', false);
    mark('now', '', 'yellow', 1, [[s.l, pressure(s.l, s.c)]]);
  }
  return fig.finish();
}
