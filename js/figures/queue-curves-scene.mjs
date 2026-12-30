// ABOUTME: The charts of the queueing theory page as data: two modes (load, spread), each with its mathematics, its goals,
// ABOUTME: its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (queue-curves.mjs) uses the same call. Unit tests:
// scripts/test-queue-curves.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'load' | 'spread'} Mode */
/**
 * @typedef {object} State
 * @property {number} r  the load, below 1
 * @property {number} c  load: the number of servers
 * @property {number} v  spread: the variance of the service time over the square of its mean
 */

// ---------------------------------------------------------------------------
// The mathematics. All times are in units of the mean service time.
// ---------------------------------------------------------------------------

/** The probability that an arriving customer must wait, for c servers at load r each (Erlang's C formula). @param {number} c @param {number} r */
export function mustWait(c, r) {
  // Erlang's B formula by its recursion, then C from B.
  let b = 1;
  for (let k = 1; k <= c; k++) b = (c * r * b) / (k + c * r * b);
  return b / (1 - r * (1 - b));
}
/** The mean wait before the service with c servers. @param {number} c @param {number} r */
export const wait = (c, r) => mustWait(c, r) / (c * (1 - r));
/** The mean wait with one server when the service times have the spread v (Pollaczek and Khinchine). @param {number} r @param {number} v */
export const spreadWait = (r, v) => ((r / (1 - r)) * (1 + v)) / 2;
const HIGHEST = 0.98;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  load: [{ x: [0, 1], y: [0, 12], title: 'load ρ across, mean wait up', every: { x: 0.2, y: 2 } }],
  spread: [{ x: [0, 5], y: [0, 16], title: 'spread v across, mean wait up', every: { x: 1, y: 4 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  load: [{ id: 'r', name: 'load', chart: 0 }, { id: 'n-one', chart: 0, bare: true }, { id: 'n-more', chart: 0, bare: true }],
  spread: [{ id: 'v', name: 'v', chart: 0 }, { id: 'n-exp', chart: 0, bare: true }, { id: 'n-line', chart: 0, bare: true }],
};
/** @type {Record<Mode, { key: 'c' | 'r', label: string, min: number, max: number, step: number, digits: number }>} */
export const SLIDER = {
  load: { key: 'c', label: 'servers $c$', min: 1, max: 10, step: 1, digits: 0 },
  spread: { key: 'r', label: 'load $\\rho$', min: 0.5, max: 0.9, step: 0.05, digits: 2 },
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ r: mode === 'load' ? 0.6 : 0.8, c: 1, v: 1 });
const clamp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => Math.min(b, Math.max(a, x));
/** The state after the reader took point `id` to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export const moved = (mode, s, _id, z) => (mode === 'load' ? { ...s, r: +clamp(0, HIGHEST, z[0]).toFixed(2) } : { ...s, v: +clamp(0, 5, z[0]).toFixed(1) });
/** The state after `by` steps to the right with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} _up @returns {State} */
export const nudged = (mode, s, id, by, _up) => moved(mode, s, id, [mode === 'load' ? s.r + by / 100 : s.v + by / 10, 0]);
/** The mean wait in a state. @param {Mode} mode @param {State} s */
export const waitOf = (mode, s) => (mode === 'load' ? wait(s.c, s.r) : spreadWait(s.r, s.v));
const say = (/** @type {number} */ w) => w.toFixed(w < 10 ? 2 : 1);

/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  const w = say(waitOf(mode, s));
  if (mode === 'load') return `Load $${s.r.toFixed(2)}$, $${s.c}$ ${s.c === 1 ? 'server' : 'servers'}: a customer must wait with probability $${mustWait(s.c, s.r).toFixed(2)}$, and the mean wait is $${w}$ service times.`;
  return `Load $${s.r.toFixed(2)}$, spread $v=${s.v.toFixed(1)}$: the mean wait is $${w}$ service times.`;
}
/** @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'load' ? `load ${s.r.toFixed(2)}, mean wait ${say(waitOf(mode, s))} service times.` : `spread ${s.v.toFixed(1)}, mean wait ${say(waitOf(mode, s))} service times.`) + ' Left and right arrow keys move the point.';

const EPS = 1e-9;
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  load: [
    {
      goal: 'One server. Find the highest load, to two decimals, for which the mean wait is at most $4$ service times.',
      check: ({ c, r }) => (c !== 1 ? 'there is more than one server.' : wait(1, r) > 4 + EPS ? 'the mean wait is longer than that.' : wait(1, r + 0.01) > 4 + EPS || 'a higher load is possible.'),
      why: 'The mean wait is $\\rho/(1-\\rho)$, and at $\\rho=0.8$ this is $4$. At $\\rho=0.9$ it is $9$ already.',
      hint: 'Move the point until it is at the height $4$.',
    },
    {
      goal: 'Keep the load at $0.90$. Find the smallest number of servers for which the mean wait is at most one service time.',
      check: ({ c, r }) => (r !== 0.9 ? 'the load is not $0.90$.' : wait(c, r) > 1 ? 'the mean wait is longer than that.' : wait(c - 1, r) > 1 || 'fewer servers are enough.'),
      why: 'Each server is as busy as before. But with many servers one of them is free soon, whoever it is. A large system can be busy and fast at the same time.',
      hint: 'Put the point at $0.90$ and then move the slider.',
    },
    {
      goal: 'Find a number of servers for which the mean wait stays below $4$ at every load below $1$.',
      impossible: true,
      check: ({ c }) => { let r = 0.9; while (wait(c, r) < 4) r += (1 - r) / 2; return `with $${c}$ ${c === 1 ? 'server' : 'servers'} it is above $4$ at load $${r.toFixed(3)}$.`; },
      why: 'The mean wait is (probability to wait) divided by $c(1-\\rho)$. When $\\rho$ goes to $1$, the probability goes to $1$ and the denominator to $0$. With more servers the steep rise only starts closer to $1$.',
    },
  ],
  spread: [
    {
      goal: 'Keep the load at $0.80$. Find the spread for which the mean wait is twice as long as at $v=1$.',
      check: ({ r, v }) => (r !== 0.8 ? 'the load is not $0.80$.' : Math.abs(spreadWait(r, v) - 2 * spreadWait(r, 1)) < EPS || (v < 3 ? 'the wait is shorter than that.' : 'the wait is longer than that.')),
      why: 'The wait grows with $1+v$, and $1+3$ is twice $1+1$. The server works neither more nor slower. Only the service times are more uneven.',
      hint: 'The wait is proportional to $1+v$.',
    },
    {
      goal: 'Raise the load to $0.85$ and keep the mean wait at $4$ or below.',
      check: ({ r, v }) => (r !== 0.85 ? 'the load is not $0.85$.' : spreadWait(r, v) <= 4 + EPS || 'the mean wait is longer than that.'),
      why: 'At load $0.80$ and $v=1$ the wait was $4$. Service times that are more even make room for more customers.',
      hint: 'Make the service times more even.',
    },
    {
      goal: 'Raise the load to $0.90$ and keep the mean wait at $4$ or below.',
      impossible: true,
      check: ({ r, v }) => (r !== 0.9 ? 'the load is not $0.90$.' : `the mean wait is $${say(spreadWait(r, v))}$.`),
      why: 'Even with $v=0$, when all customers need exactly the same time, the wait is $\\tfrac12\\cdot\\tfrac{0.9}{0.1}=4.5$. The rest comes from the random arrivals.',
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
  const key = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ span) => {
    curve(`k-${id}`, 0, [[x, y], [x + 0.05 * span, y]], `stroke:var(--${hue});stroke-width:2.5`, false);
    mark(id, name, hue, 0, [[x + 0.06 * span, y]], 'right');
  };
  if (mode === 'load') {
    const line = (/** @type {number} */ c) => { const out = /** @type {V[]} */ ([]); for (let i = 0; i <= 990; i++) { const y = wait(c, i / 1000); out.push([i / 1000, Math.min(14, y)]); if (y > 14) break; } return out; };
    curve('one', 0, line(1), 'stroke:var(--mute);stroke-width:1.8');
    curve('more', 0, line(s.c), 'stroke:var(--blue);stroke-width:2.8');
    key('n-one', 'one server', 'mute', 0.03, 11.2, 1);
    key('n-more', s.c === 1 ? 'your choice: the same' : `${s.c} servers`, 'blue', 0.03, 9.8, 1);
    mark('r', `ρ = ${s.r.toFixed(2)}${wait(s.c, s.r) > 11.7 ? ' ↑' : ''}`, 'yellow', 0, [0, 0.8, 1.6, 2.6, 4].map((up) => /** @type {V} */ ([s.r, Math.min(11.7, wait(s.c, s.r) + up)])));
  } else {
    curve('exp', 0, [[1, 0], [1, 16]], 'stroke:var(--mute);stroke-width:1.5;stroke-dasharray:4 4');
    curve('line', 0, [[0, spreadWait(s.r, 0)], [5, spreadWait(s.r, 5)]], 'stroke:var(--blue);stroke-width:2.8');
    key('n-exp', 'v = 1: exponential', 'mute', 1.2, 15.2, 5);
    key('n-line', `load ${s.r.toFixed(2)}`, 'blue', 1.2, 13.4, 5);
    mark('v', `v = ${s.v.toFixed(1)}${spreadWait(s.r, s.v) > 15.6 ? ' ↑' : ''}`, 'yellow', 0, [[s.v, Math.min(15.6, spreadWait(s.r, s.v))]]);
  }
  return fig.finish();
}

/** The point under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}
