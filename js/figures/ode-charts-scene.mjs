// ABOUTME: The charts of the page on ordinary differential equations as data: five modes (slope, wait, iterate, resonance, shoot),
// ABOUTME: each with its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (ode-charts.mjs) uses the same call. Unit tests:
// scripts/test-ode-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'slope' | 'wait' | 'iterate' | 'resonance' | 'shoot'} Mode */
/**
 * @typedef {object} State
 * @property {V} p  slope: the start point (t, x)
 * @property {number} c  wait: the time at which the solution leaves 0
 * @property {number} n  iterate: the number of steps
 * @property {number} t  iterate: the time at which one compares
 * @property {number} g  resonance: the friction γ
 * @property {number} w  resonance: the frequency ω of the force
 * @property {number} l  shoot: the number λ
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The solution of x′ = x − t through p, at the time t. @param {V} p @param {number} t */
export const through = ([t0, x0], t) => t + 1 + (x0 - t0 - 1) * Math.exp(t - t0);
/** The solution of x′ = 2√|x| that is 0 until the time c. @param {number} c @param {number} t */
export const waiting = (c, t) => (t > c ? (t - c) ** 2 : 0);

/** The coefficients of the n-th Picard step for x′ = 1 + x², x(0) = 0. @type {number[][]} */
const STEPS = [[0]];
/** @param {number} n */
export function step(n) {
  while (STEPS.length <= n) {
    const p = STEPS[STEPS.length - 1], q = Array(2 * p.length).fill(0);
    p.forEach((a, i) => p.forEach((b, j) => { q[i + j + 1] += (a * b) / (i + j + 1); }));
    q[1] += 1;
    STEPS.push(q);
  }
  return STEPS[n];
}
/** The n-th Picard step at the time t. @param {number} n @param {number} t */
export const iterate = (n, t) => step(n).reduceRight((v, a) => v * t + a, 0);

/** The size of the oscillation x″ + 2γx′ + x = cos ωt after a long time. @param {number} g @param {number} w */
export const amplitude = (g, w) => 1 / Math.hypot(1 - w * w, 2 * g * w);
/** Where it is largest. @param {number} g */
export const peak = (g) => Math.sqrt(Math.max(0, 1 - 2 * g * g));

/** The solution of u″ = −λu with u(0) = 0 and u′(0) = √λ. @param {number} l @param {number} t */
export const shot = (l, t) => { const v = Math.sin(Math.sqrt(l) * t); return Math.abs(v) < 1e-9 ? 0 : v; };
/** The number of its zeros strictly between 0 and π. @param {number} l */
export const zeros = (l) => Math.ceil(Math.sqrt(l) - 1e-9) - 1;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

const END = 1.4;
/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  slope: [{ x: [-1, 3], y: [-2, 4], title: 'time t across, x up', every: { x: 1, y: 1 } }],
  wait: [{ x: [-0.2, 4], y: [-0.4, 5.6], title: 'time t across, x up', every: { x: 1, y: 1 } }],
  iterate: [{ x: [0, 1.5], y: [0, 6], title: 'time t across, x up', every: { x: 0.5, y: 1 } }],
  resonance: [{ x: [0, 3], y: [0, 5.5], title: 'frequency ω across, size of the oscillation up', every: { x: 0.5, y: 1 } }],
  shoot: [{ x: [0, 3.4], y: [-1.3, 1.6], title: 't across, u up', every: { x: 1, y: 0.5 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
const bare = (/** @type {string} */ id) => ({ id, chart: 0, bare: true });
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  slope: [{ id: 'p', name: 'start', chart: 0 }],
  wait: [{ id: 'c', name: 'c', chart: 0 }],
  iterate: [{ id: 't', name: 't', chart: 0 }, bare('n-s'), bare('n-i')],
  resonance: [{ id: 'w', name: 'ω', chart: 0 }],
  shoot: [bare('n-e')],
};
/** @typedef {{ key: 'n' | 'g' | 'l', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  slope: [], wait: [],
  iterate: [{ key: 'n', label: 'step $n$', min: 0, max: 6, step: 1, digits: 0 }],
  resonance: [{ key: 'g', label: 'friction $\\gamma$', min: 0.1, max: 1, step: 0.05, digits: 2 }],
  shoot: [{ key: 'l', label: '$\\lambda$', min: 0.5, max: 17, step: 0.5, digits: 1 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ p: [0, 0], c: 0.5, n: 1, t: 1, g: 0.3, w: 0.5, l: 1 });

const snap = (/** @type {number} */ d, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => +(d * Math.round(Math.min(b, Math.max(a, x)) / d)).toFixed(2) + 0;
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export function moved(mode, s, _id, z) {
  if (mode === 'slope') return { ...s, p: [snap(0.1, -1, 3, z[0]), snap(0.1, -2, 4, z[1])] };
  if (mode === 'wait') return { ...s, c: snap(0.1, 0, 4, z[0]) };
  if (mode === 'iterate') return { ...s, t: snap(0.05, 0, END, z[0]) };
  return { ...s, w: snap(0.05, 0, 3, z[0]) };
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export function nudged(mode, s, id, by, up) {
  if (mode === 'slope') return moved(mode, s, id, [s.p[0] + 0.1 * by, s.p[1] + 0.1 * up]);
  return moved(mode, s, id, [mode === 'wait' ? s.c + 0.1 * (by + up) : (mode === 'iterate' ? s.t : s.w) + 0.05 * (by + up), 0]);
}

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const curveAt = (/** @type {State} */ s) => iterate(s.n, s.t);
const missing = (/** @type {State} */ s) => Math.tan(s.t) - curveAt(s);
/** @param {number} k */
const inside = (k) => (k === 0 ? 'no zero' : k === 1 ? 'one zero' : `${k} zeros`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  const [t, x] = s.p;
  if (mode === 'slope') return `Start at $t=${num(t, 1)}$, $x=${num(x, 1)}$. The slope there is $x-t=${num(x - t, 1)}$. The solution has $x(0)=${num(through(s.p, 0))}$ and $x(2)=${num(through(s.p, 2))}$.`;
  if (mode === 'wait') return `This solution is $0$ until $t=${num(s.c, 1)}$ and then $(t-${num(s.c, 1)})^2$. So $x(2)=${num(waiting(s.c, 2))}$ and $x(3)=${num(waiting(s.c, 3))}$.`;
  if (mode === 'iterate') return `At $t=${num(s.t)}$ the step $x_{${s.n}}$ has the value $${num(curveAt(s), 4)}$ and the solution $${num(Math.tan(s.t), 4)}$. The difference is $${num(missing(s), 4)}$.`;
  if (mode === 'resonance') return `Friction $\\gamma=${num(s.g)}$, frequency $\\omega=${num(s.w)}$: after a long time $x$ oscillates between $-${num(amplitude(s.g, s.w))}$ and $${num(amplitude(s.g, s.w))}$.`;
  return `$\\lambda=${num(s.l, 1)}$: the solution ends at $u(\\pi)=${num(shot(s.l, Math.PI))}$ and has ${inside(zeros(s.l))} between $0$ and $\\pi$.`;
}
/** @param {Mode} mode @param {State} s */
export function describe(mode, s) {
  if (mode === 'slope') return `start time ${num(s.p[0], 1)}, start value ${num(s.p[1], 1)}. Arrow keys move it.`;
  const says = mode === 'wait' ? `leaves 0 at time ${num(s.c, 1)}` : mode === 'iterate' ? `time ${num(s.t)}, value ${num(curveAt(s), 4)}` : `frequency ${num(s.w)}, size ${num(amplitude(s.g, s.w))}`;
  return `${says}. Left and right arrow keys move it.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  slope: [
    {
      goal: 'Find a solution that is a straight line.',
      check: ({ p }) => Math.abs(p[1] - p[0] - 1) < 1e-9 || 'this one is curved.',
      why: 'It is $x=t+1$. Its slope is $1$, and $x-t=1$ everywhere on it.',
      hint: 'On a straight line the slope $x-t$ must be the same at every point.',
    },
    {
      goal: 'Find a solution that is positive at $t=0$ and is $0$ at some time between $1$ and $2$.',
      check: ({ p }) => { const a = through(p, 0); return a <= 0 ? 'it is not positive at $t=0$.' : through(p, 1) <= 0 ? 'it is $0$ before $t=1$.' : through(p, 2) < 0 || 'it is still not $0$ at $t=2$.'; },
      why: 'Below the line $x=t+1$ every solution turns down in the end. The closer it starts to the line, the later it turns.',
      hint: 'Start at $t=0$, about halfway between $x=0$ and $x=1$.',
    },
    {
      goal: 'Find a solution that is above the line $x=t+1$ at $t=0$ and below it at $t=2$.',
      impossible: true,
      check: ({ p }) => { const d = p[1] - p[0] - 1; return Math.abs(d) < 1e-9 ? 'this is the line itself.' : `it is ${d > 0 ? 'above' : 'below'} the line at both times.`; },
      why: 'The line is itself a solution. To get to the other side, the curve would have to meet it, and through each point there is only one solution.',
    },
  ],
  wait: [
    {
      goal: 'Find the solution with $x(3)=2.25$.',
      check: ({ c }) => Math.abs(waiting(c, 3) - 2.25) < 1e-9 || `it has $x(3)=${num(waiting(c, 3))}$.`,
      why: 'It leaves $0$ at the time $c=1.5$, since $1.5^2=2.25$.',
      hint: 'How long must it have been on its way at $t=3$?',
    },
    {
      goal: 'Find a solution that is still $0$ at $t=2$ but not at $t=3$.',
      check: ({ c }) => (c < 2 ? 'it is positive at $t=2$.' : c < 3 || 'it is still $0$ at $t=3$.'),
      why: 'Every number $c$ with $2\\le c<3$ does it. So even if we know $x$ at all times up to $2$, we do not know $x(3)$.',
      hint: 'Move the point to the right.',
    },
    {
      goal: 'Find a solution with $x(0)=0$ and $x(2)=5$.',
      impossible: true,
      check: ({ c }) => `it has $x(2)=${num(waiting(c, 2))}$.`,
      why: 'The fastest solution leaves at once and has $x(2)=4$. There are many solutions, but they are not arbitrary.',
    },
  ],
  iterate: [
    {
      goal: 'At $t=1$, find the first step that differs from the solution by less than $0.01$.',
      check: (s) => (s.t !== 1 ? 'the point is not at $t=1$.' : missing(s) >= 0.01 ? `it differs by $${num(missing(s), 4)}$.` : missing({ ...s, n: s.n - 1 }) >= 0.01 || 'an earlier step is enough.'),
      why: 'Each step uses the one before. Near $t=0$ very few steps are enough, further away one needs more.',
      hint: 'Leave the point at $t=1$ and use the slider.',
    },
    {
      goal: 'Find a time at which even the step $6$ differs from the solution by more than $0.5$.',
      check: (s) => (s.n !== 6 ? 'this is not the step $6$.' : missing(s) > 0.5 || `it differs by $${num(missing(s), 4)}$.`),
      why: 'The solution is $\\tan t$, and it goes to infinity at $t=\\tfrac\\pi2\\approx1.571$. Every step is a polynomial, and stays finite there.',
      hint: 'Go as far to the right as you can.',
    },
    {
      goal: 'Find a step and a time $t>0$ at which $x_n$ is larger than the solution.',
      impossible: true,
      check: (s) => (s.t === 0 ? 'here $t=0$.' : 'the solution is larger.'),
      why: 'If $0\\le x_n\\le x$, then $\\int(1+x_n^2)\\le\\int(1+x^2)$, so also $x_{n+1}\\le x$. The steps come from below.',
    },
  ],
  resonance: [
    {
      goal: 'Let the oscillation be at least $4$ times as large as for a force that does not change ($\\omega=0$).',
      check: ({ g, w }) => amplitude(g, w) >= 4 || `it is $${num(amplitude(g, w))}$ times as large.`,
      why: 'With little friction and $\\omega$ near $1$, the force pushes in time with the free oscillation. This is resonance.',
      hint: 'Take little friction. At which frequency does the system oscillate by itself?',
    },
    {
      goal: 'Choose the friction so that no frequency gives more than $\\omega=0$.',
      check: ({ g }) => 2 * g * g >= 1 || `at $\\omega=${num(peak(g))}$ the oscillation is larger.`,
      why: 'For $\\gamma\\ge\\tfrac1{\\sqrt2}\\approx0.71$ the curve falls from the beginning. There is no resonance any more.',
      hint: 'Increase the friction until the hill is gone.',
    },
    {
      goal: 'Find a frequency $\\omega\\ge1.5$ for which the oscillation is larger than $1$.',
      impossible: true,
      check: ({ g, w }) => (w < 1.5 ? 'the frequency is less than $1.5$.' : `it is only $${num(amplitude(g, w))}$.`),
      why: 'For $\\omega>\\sqrt2$ we have $\\omega^2-1>1$, so the size is less than $1$ for every friction. The system is too slow to follow.',
    },
  ],
  shoot: [
    {
      goal: 'Let the solution end at $0$, with exactly two zeros on the way.',
      check: ({ l }) => (shot(l, Math.PI) !== 0 ? `it ends at $${num(shot(l, Math.PI))}$.` : zeros(l) === 2 || `it has ${inside(zeros(l))} on the way.`),
      why: 'This is $\\lambda=9$ and $u=\\sin3t$. The numbers for which the solution ends at $0$ are $1,4,9,16,\\dots$',
      hint: 'With a larger $\\lambda$ the solution turns back sooner.',
    },
    {
      goal: 'Let the solution have exactly one zero on the way, but not end at $0$.',
      check: ({ l }) => (zeros(l) !== 1 ? `it has ${inside(zeros(l))} on the way.` : shot(l, Math.PI) !== 0 || 'it ends at $0$.'),
      why: 'Every $\\lambda$ between $1$ and $4$ does it. When $\\lambda$ passes one of the special numbers, a new zero comes in at the end $t=\\pi$.',
      hint: 'Look between two of the special numbers.',
    },
    {
      goal: 'Find a number $\\lambda$ between $4.5$ and $8.5$ for which the solution ends at $0$.',
      impossible: true,
      check: ({ l }) => (l < 4.5 || l > 8.5 ? '$\\lambda$ is not between $4.5$ and $8.5$.' : `it ends at $${num(shot(l, Math.PI))}$.`),
      why: 'We need $\\sin(\\sqrt\\lambda\\,\\pi)=0$, so $\\sqrt\\lambda$ must be a whole number. Between $4$ and $9$ there is no square.',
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
  // The part of the graph inside the chart: every curve here stays inside on one interval.
  const along = (/** @type {number} */ a, /** @type {number} */ b, /** @type {(t: number) => number} */ f) => Array.from({ length: 401 }, (_, i) => { const t = a + ((b - a) * i) / 400; return /** @type {V} */ ([t, f(t)]); }).filter((z) => z[1] >= Y[0] && z[1] <= Y[1]);
  const GUIDE = 'stroke:var(--mute);stroke-width:1;stroke-dasharray:2 4', MAIN = 'stroke:var(--blue);stroke-width:2.6', FAINT = 'stroke:var(--mute);stroke-width:1.2;stroke-opacity:0.6';
  if (mode === 'slope') {
    const f = fig.charts[0], reach = 0.2 * f.kx;
    for (let i = 0; i <= 7; i++) for (let j = 0; j <= 11; j++) {
      const t = -0.75 + 0.5 * i, x = -1.75 + 0.5 * j, r = reach / Math.hypot(f.kx, f.ky * (x - t));
      curve(`s${i}-${j}`, 0, [[t - r, x - r * (x - t)], [t + r, x + r * (x - t)]], 'stroke:var(--mute);stroke-width:1.4', false);
    }
    curve('x', 0, along(-1, 3, (t) => through(s.p, t)), MAIN);
    mark('p', 'start', 'yellow', 0, [s.p]);
  } else if (mode === 'wait') {
    for (let k = 0; k < 4; k++) curve(`o${k}`, 0, along(-0.2, 4, (t) => waiting(k, t)), FAINT, false);
    curve('x', 0, along(0, 4, (t) => waiting(s.c, t)), MAIN);
    mark('c', 'c', 'yellow', 0, [[s.c, 0]]);
  } else if (mode === 'iterate') {
    curve('at', 0, [[s.t, 0], [s.t, Math.tan(s.t)]], GUIDE, false);
    curve('x', 0, along(0, 1.5, Math.tan), MAIN);
    curve('n', 0, along(0, 1.5, (t) => iterate(s.n, t)), 'stroke:var(--green);stroke-width:2.6;stroke-dasharray:7 4');
    key('n-s', 'solution', 'blue', 0.1, 5.4); key('n-i', 'step n', 'green', 0.1, 4.7, ';stroke-dasharray:7 4');
    mark('t', 't', 'yellow', 0, [[s.t, curveAt(s)]]);
  } else if (mode === 'resonance') {
    curve('one', 0, [[0, 1], [3, 1]], 'stroke:var(--mute);stroke-width:1.4;stroke-dasharray:5 4');
    curve('at', 0, [[s.w, 0], [s.w, amplitude(s.g, s.w)]], GUIDE, false);
    curve('a', 0, along(0, 3, (x) => amplitude(s.g, x)), MAIN);
    mark('w', 'ω', 'yellow', 0, [[s.w, amplitude(s.g, s.w)]]);
  } else {
    const u = shot(s.l, Math.PI), DOT = ';stroke-width:9;stroke-linecap:round';
    curve('zero', 0, [[0, 0], [3.4, 0]], 'stroke:var(--mute);stroke-width:1.2');
    curve('end', 0, [[Math.PI, -1.3], [Math.PI, 1.3]], 'stroke:var(--mute);stroke-width:1.4;stroke-dasharray:5 4');
    curve('u', 0, along(0, Math.PI, (t) => shot(s.l, t)), MAIN);
    for (let k = 1; k <= 4; k++) curve(`z${k}`, 0, k <= zeros(s.l) ? [[(k * Math.PI) / Math.sqrt(s.l), 0], [(k * Math.PI) / Math.sqrt(s.l), 0]] : [], `stroke:var(--green)${DOT}`, false);
    curve('e', 0, [[Math.PI, u], [Math.PI, u]], `stroke:var(--${u === 0 ? 'green' : 'pink'})${DOT}`, false);
    mark('n-e', 't = π', 'mute', 0, [[Math.PI, 1.46]], true);
  }
  const out = fig.finish();
  // In the slope field the name of the point stands free: the short strokes under it are left out.
  const name = mode === 'slope' && out.labels[0]?.box;
  if (name) for (const k of out.strokes) if (/^s\d/.test(k.id)) {
    const n = [...k.d.matchAll(/-?[\d.]+/g)].map(Number), [l, r, a, b] = [Math.min(n[0], n[2]), Math.max(n[0], n[2]), Math.min(n[1], n[3]), Math.max(n[1], n[3])];
    if (r > name.x - 2 && l < name.x + name.w + 2 && b > name.y && a < name.y + name.h) k.d = '';
  }
  return out;
}

/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
