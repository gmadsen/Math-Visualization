// ABOUTME: The charts of the page on complex dynamics as data: three modes (spiral, pair, newton), each with its mathematics, its
// ABOUTME: goals, its readout and its picture in pixels. Sets of points are drawn as rows of strokes.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (julia-charts.mjs) uses the same call. Unit tests:
// scripts/test-julia-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'spiral' | 'pair' | 'newton'} Mode */
/**
 * @typedef {object} State
 * @property {number} r  spiral: the size of λ
 * @property {number} d  spiral: the angle of λ in degrees
 * @property {number} p  pair: the real part of c
 * @property {number} q  pair: the imaginary part of c
 * @property {number} x  newton: the real part of the starting point
 * @property {number} y  newton: its imaginary part
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

export const START = /** @type {V} */ ([-0.1, 0]);
/** The orbit of START under z ↦ λz + z², until it leaves the disc of radius 3. @param {State} s @param {number} [n] @returns {V[]} */
export function orbit({ r, d }, n = 400) {
  const a = (d * Math.PI) / 180, l = [r * Math.cos(a), r * Math.sin(a)], out = [START];
  for (let i = 0; i < n; i++) {
    const [x, y] = out[i], u = x + l[0], v = y + l[1];
    if (x * x + y * y > 9) break;
    out.push([x * u - y * v, x * v + y * u]);
  }
  return out;
}
/** Where that orbit goes: into 0, away, to the other fixed point 1 − λ, or none of these. @param {State} s @returns {'zero' | 'away' | 'other' | 'open'} */
export function fate(s) {
  const o = orbit(s, 4000), [x, y] = o[o.length - 1], a = (s.d * Math.PI) / 180;
  if (x * x + y * y > 9) return 'away';
  if (Math.hypot(x, y) < 1e-3 && s.r < 1) return 'zero';
  return s.r > 1 && Math.hypot(x - 1 + s.r * Math.cos(a), y + s.r * Math.sin(a)) < 1e-3 ? 'other' : 'open';
}
/** After how many steps the orbit of z under z ↦ z² + c is outside the disc of radius 2, or max if it is not. @param {number} x @param {number} y @param {number} p @param {number} q @param {number} max */
export function escape(x, y, p, q, max) {
  for (let n = 0; n < max; n++) { const a = x * x, b = y * y; if (a + b > 4) return n; y = 2 * x * y + q; x = a - b + p; }
  return max;
}
/**
 * Is a point in a set, or nearer to it than about d? For a point that escapes, |z|·log|z| / |z′| is its distance from the set up to
 * a factor of at most 2, where z′ is the derivative of the orbit by the starting point, or for M by c. So thin sets are found too.
 * @param {number} x @param {number} y @param {number} p @param {number} q @param {number} max @param {number} d @param {boolean} [byC]
 */
export function near(x, y, p, q, max, d, byC = false) {
  let u = byC ? 0 : 1, v = 0;
  for (let n = 0; n < max; n++) {
    const m = x * x + y * y; if (m > 1e4) { const z = Math.sqrt(m); return (z * Math.log(z)) / Math.hypot(u, v) < d; }
    [u, v] = [2 * (x * u - y * v) + (byC ? 1 : 0), 2 * (x * v + y * u)]; [x, y] = [x * x - y * y + p, 2 * x * y + q];
  }
  return true;
}
/** What the orbit of the critical point 0 does: the step at which it leaves the disc of radius 2, or the length of the cycle it approaches (0 if none is found). @param {number} p @param {number} q @returns {{ out: number | null, cycle: number }} */
export function critical(p, q) {
  const N = 6000, n = escape(0, 0, p, q, N);
  if (n < N) return { out: n, cycle: 0 };
  let x = 0, y = 0;
  for (let i = 0; i < N; i++) [x, y] = [x * x - y * y + p, 2 * x * y + q];
  let u = x, v = y;
  for (let k = 1; k <= 24; k++) { [u, v] = [u * u - v * v + p, 2 * u * v + q]; if (Math.hypot(u - x, v - y) < 1e-7) return { out: null, cycle: k }; }
  return { out: null, cycle: 0 };
}
/** The three roots of z³ = 1. @type {V[]} */
export const ROOTS = [[1, 0], [-0.5, Math.sqrt(3) / 2], [-0.5, -Math.sqrt(3) / 2]];
/** One step of Newton’s method for z³ − 1, or null at 0. @param {V} z @returns {V | null} */
export function newton([x, y]) {
  const u = x * x - y * y, v = 2 * x * y, m = 3 * (u * u + v * v);
  return m === 0 ? null : [(2 * x) / 3 + u / m, (2 * y) / 3 - v / m];
}
/** The steps from z to a root: the points, and which root is reached (−1 for none). @param {V} z @param {number} [max] @returns {{ path: V[], root: number }} */
export function descent(z, max = 60) {
  const path = [z];
  for (let i = 0; i < max; i++) {
    const w = path[i], root = ROOTS.findIndex((t) => Math.hypot(t[0] - w[0], t[1] - w[1]) < 1e-3);
    if (root >= 0) return { path, root };
    const next = newton(w); if (!next) break;
    path.push(next);
  }
  return { path, root: -1 };
}
/**
 * The rows of a set in the square [x0, x0 + 2m] × [y0, y0 + 2m]: for each row the runs of points in it.
 * @param {number} x0 @param {number} y0 @param {number} m @param {number} n @param {(x: number, y: number) => boolean} has @returns {[number, number, number][]} left, right, height
 */
function rows(x0, y0, m, n, has) {
  const out = /** @type {[number, number, number][]} */ ([]), e = (2 * m) / n;
  for (let j = 0; j < n; j++) {
    const y = y0 + (j + 0.5) * e; let from = -1;
    for (let i = 0; i <= n; i++) { const on = i < n && has(x0 + (i + 0.5) * e, y); if (on && from < 0) from = i; if (!on && from >= 0) { out.push([x0 + from * e, x0 + i * e, y]); from = -1; } }
  }
  return out;
}
const ROWS = 160, MROWS = 220;
/** @type {Record<string, [number, number, number][]>} */
const kept = {};
const once = (/** @type {string} */ id, /** @type {() => [number, number, number][]} */ make) => (kept[id] ??= make());
const mandel = () => once('M', () => rows(-2.2, -1.5, 1.5, MROWS, (x, y) => near(0, 0, x, y, 200, (0.7 * 3) / MROWS, true)));
const basin = (/** @type {number} */ k) => once(`B${k}`, () => rows(-2, -2, 2, 130, (x, y) => descent([x, y]).root === k));

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  spiral: [{ x: [-0.32, 0.32], y: [-0.32, 0.32], square: true, title: 'the orbit in the plane of z', every: { x: 0.2, y: 0.2 } }],
  pair: [{ x: [-2.2, 0.8], y: [-1.5, 1.5], square: true, title: 'the plane of c', every: { x: 1, y: 1 } }, { x: [-2, 2], y: [-2, 2], square: true, title: 'the plane of z', every: { x: 1, y: 1 } }],
  newton: [{ x: [-2, 2], y: [-2, 2], square: true, title: 'starting points, by their root', every: { x: 1, y: 1 } }],
};
/** The size the build draws each mode at. @returns {[number, number]} */
export const sizeOf = () => [640, 360];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  spiral: [{ id: 'zero', chart: 0 }, { id: 'start', chart: 0 }],
  pair: [{ id: 'c', name: 'c', chart: 0 }, { id: 'crit', chart: 1 }],
  newton: [...ROOTS.map((_, i) => ({ id: `t${i}`, chart: 0 })), { id: 'start', name: 'start', chart: 0 }],
};
/** @typedef {{ key: 'r' | 'd' | 'p' | 'q' | 'x' | 'y', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  spiral: [{ key: 'r', label: 'size $|\\lambda|$', min: 0, max: 1.2, step: 0.1, digits: 1 }, { key: 'd', label: 'angle in degrees', min: 0, max: 180, step: 15, digits: 0 }],
  pair: [{ key: 'p', label: '$\\operatorname{Re}c$', min: -2, max: 0.5, step: 0.05, digits: 2 }, { key: 'q', label: '$\\operatorname{Im}c$', min: 0, max: 1.2, step: 0.05, digits: 2 }],
  newton: [{ key: 'x', label: '$\\operatorname{Re}z$', min: -1.75, max: 1.75, step: 0.25, digits: 2 }, { key: 'y', label: '$\\operatorname{Im}z$', min: -1.75, max: 1.75, step: 0.25, digits: 2 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ r: 0.8, d: 45, p: -0.5, q: 0.5, x: 1.5, y: 1 });
/** @param {number} step @param {number} lo @param {number} hi @param {number} v */
const snap = (step, lo, hi, v) => +(Math.max(lo, Math.min(hi, Math.round(v / step) * step))).toFixed(2) + 0;
/** The state after a point was dragged to z. @param {Mode} mode @param {State} s @param {string} _id @param {V} z @returns {State} */
export function moved(mode, s, _id, z) {
  if (mode === 'pair') return { ...s, p: snap(0.05, -2, 0.5, z[0]), q: snap(0.05, 0, 1.2, z[1]) };
  return mode === 'newton' ? { ...s, x: snap(0.25, -1.75, 1.75, z[0]), y: snap(0.25, -1.75, 1.75, z[1]) } : s;
}
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export const nudged = (mode, s, id, by, up) => (mode === 'pair' ? moved(mode, s, id, [s.p + by / 20, s.q + up / 20]) : moved(mode, s, id, [s.x + by / 4, s.y + up / 4]));
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) {
  const f = sc.charts[0], c = CHARTS[mode][0];
  return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky];
}

const num = (/** @type {number} */ v, d = 2) => { const t = v.toFixed(d); return +t === 0 ? (0).toFixed(d) : t; };
const complex = (/** @type {number} */ x, /** @type {number} */ y) => (y === 0 ? num(x) : `${num(x)}${y < 0 ? '-' : '+'}${num(Math.abs(y))}i`);
/** What a screen reader says about the point that can be moved. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'pair' ? `c = ${complex(s.p, s.q)}` : `start at ${complex(s.x, s.y)}`);
const ROOT_TEX = ['1', '-\\tfrac12+\\tfrac{\\sqrt3}2i', '-\\tfrac12-\\tfrac{\\sqrt3}2i'];
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'spiral') return `$|\\lambda|=${num(s.r, 1)}$: ${{ zero: 'the orbit goes to $0$.', away: 'the orbit runs away.', other: s.r === 1.1 && s.d === 0 ? 'the start is the other fixed point $1-\\lambda$, so the orbit stays there.' : 'the orbit goes to the other fixed point $1-\\lambda$.', open: s.r === 1 ? 'this size does not decide what happens near $0$.' : 'the orbit leaves $0$ but does not run away.' }[fate(s)]}`;
  if (mode === 'pair') { const k = critical(s.p, s.q); return `$c=${complex(s.p, s.q)}$. The orbit of $0$ ${k.out !== null ? `leaves the disc $|z|\\le2$ at step $${k.out}$.` : k.cycle === 1 ? 'goes to a fixed point.' : k.cycle ? `goes to a cycle of length $${k.cycle}$.` : 'stays bounded.'}`; }
  const { path, root } = descent([s.x, s.y]);
  return root < 0 ? 'At $0$ the derivative is $0$, and there is no next step.' : `From $${complex(s.x, s.y)}$ it takes $${path.length - 1}$ ${path.length === 2 ? 'step' : 'steps'} to come within $0.001$ of $${ROOT_TEX[root]}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  spiral: [
    {
      goal: 'Take $\\lambda\\ne0$ and let the orbit go to $0$ along a straight line.',
      check: (s) => (s.r === 0 ? 'here $\\lambda=0$.' : fate(s) !== 'zero' ? 'here $0$ does not attract.' : s.d === 0 || s.d === 180 || 'the orbit turns around $0$.'),
      why: 'For a real $\\lambda$ each step stays on the real line. With an angle, each step turns by about this angle.',
      hint: 'Which angle does not turn?',
    },
    {
      goal: 'Make $0$ repelling, $|\\lambda|>1$, without the orbit running away.',
      check: (s) => (s.r <= 1 ? '$0$ is not repelling.' : fate(s) !== 'away' || 'the orbit runs away.'),
      why: 'At the angle $0$ the other fixed point catches the orbit. It lies at $1-\\lambda$ and has the multiplier $2-\\lambda$. At some other angles the orbit goes to a cycle, or it stays bounded without coming to rest.',
      hint: 'Try the angle $0$.',
    },
    {
      goal: 'Take $|\\lambda|\\lt1$ and let the orbit run away.',
      impossible: true,
      check: (s) => (s.r >= 1 ? 'here $|\\lambda|\\ge1$.' : 'the orbit goes to $0$.'),
      why: 'The start has the size $0.1$, and $|\\lambda|\\le0.9$ here. So $|\\lambda z+z^2|=|z|\\,|\\lambda+z|\\le|z|$: no step leads farther from $0$.',
    },
  ],
  pair: [
    {
      goal: 'Find a $c$ for which the orbit of $0$ goes to a cycle of length $3$.',
      check: (s) => { const k = critical(s.p, s.q); return k.out !== null ? 'the orbit of $0$ runs away.' : k.cycle === 3 || (k.cycle ? `the cycle has the length $${k.cycle}$.` : 'no short cycle attracts it.'); },
      why: 'The set on the right is Douady’s rabbit, if you took the large bulb on top. At its ears, three parts meet in one point, and the map turns them around.',
      hint: 'Look at the large round bulb on top of the heart.',
    },
    {
      goal: 'Find a $c$ outside of the set on the left with $|c|\\lt0.6$.',
      check: (s) => (Math.hypot(s.p, s.q) >= 0.6 ? 'this $c$ is too large.' : critical(s.p, s.q).out !== null || 'the orbit of $0$ stays bounded.'),
      why: 'The cusp of the heart is at $c=\\tfrac14$, so points a little to the right are already outside. The set on the right is now dust: no two of its points are connected. Its points have no size, so the blue spots only show where many of them lie.',
      hint: 'Go to the right of the heart.',
    },
    {
      goal: 'Find a $c$ with $|c|>2$ that belongs to the set on the left.',
      impossible: true,
      check: (s) => (Math.hypot(s.p, s.q) <= 2 ? 'this $c$ is not that large.' : 'the orbit of $0$ runs away.'),
      why: 'If $|z|\\ge|c|>2$, then $|z^2+c|\\ge|z|\\,(|z|-1)$, and $|z|-1$ is larger than some fixed number above $1$. The orbit of $0$ reaches $c$ in one step, and from there it only grows.',
    },
  ],
  newton: [
    {
      goal: 'Start in the right half, $\\operatorname{Re}z>0$, and reach a root other than $1$.',
      check: ({ x, y }) => (x <= 0 ? 'this is not in the right half.' : descent([x, y]).root > 0 || 'it reaches the root $1$.'),
      why: 'A start near $0$ is thrown far away, since the derivative is small there. Where it lands depends on tiny differences.',
      hint: 'Try places near $0$.',
    },
    {
      goal: 'Find a start that needs more than $8$ steps.',
      check: ({ x, y }) => { const o = descent([x, y]); return o.root < 0 ? 'at $0$ there is no next step.' : o.path.length - 1 > 8 || `it needs $${o.path.length - 1}$ steps.`; },
      why: 'Far away, one step only multiplies $z$ by about $\\tfrac23$. Near a root, each step doubles the number of correct digits.',
      hint: 'A start near $0$ first jumps far away.',
    },
    {
      goal: 'Start on the real line and reach a root that is not real.',
      impossible: true,
      check: ({ x, y }) => (y !== 0 ? 'this is not on the real line.' : x === 0 ? 'at $0$ there is no next step.' : 'it reaches the root $1$.'),
      why: 'If $z$ is real, then so is $z-\\tfrac{z^3-1}{3z^2}$. No step leaves the line.',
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
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, mark, strokes, px } = fig;
  const AXIS = 'stroke:var(--mute);stroke-width:1';
  /** A set of points as one stroke per run, all in one path. @param {string} id @param {number} k @param {[number, number, number][]} runs @param {number} n rows in the chart @param {string} css */
  const fill = (id, k, runs, n, css) => {
    const c = CHARTS[mode][k], [, a] = px(k, [0, c.y[0]]), [, b] = px(k, [0, c.y[1]]);
    strokes.push({ id, chart: k, css: `${css};stroke-width:${(Math.abs(a - b) / n + 0.6).toFixed(2)}`, d: runs.map(([l, r, y]) => { const p = px(k, [l, y]), q = px(k, [r, y]); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  };
  const within = (/** @type {number} */ k, /** @type {V} */ z) => { const c = CHARTS[mode][k]; return z[0] >= c.x[0] && z[0] <= c.x[1] && z[1] >= c.y[0] && z[1] <= c.y[1]; };
  /** The line from point to point, each piece cut off at the edge of the chart, with a dot at each point inside. @param {number} k @param {V[]} zs @param {string} line @param {string} dot */
  const steps = (k, zs, line, dot) => {
    const c = CHARTS[mode][k], at = (/** @type {V} */ z) => px(k, z).map((v) => v.toFixed(1)).join(',');
    let d = '', open = false;
    for (let i = 1; i < zs.length; i++) {
      const [a, b] = [zs[i - 1], zs[i]]; let lo = 0, hi = 1;
      for (const j of /** @type {const} */ ([0, 1])) {
        const e = b[j] - a[j], [l, m] = j ? c.y : c.x;
        if (e === 0) { if (a[j] < l || a[j] > m) hi = -1; } else { const t = [(l - a[j]) / e, (m - a[j]) / e].sort((x, y) => x - y); lo = Math.max(lo, t[0]); hi = Math.min(hi, t[1]); }
      }
      if (lo > hi) { open = false; continue; }
      const on = (/** @type {number} */ t) => at([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      d += `${open && lo === 0 ? '' : `M${on(lo)}`}L${on(hi)}`; open = hi === 1;
    }
    strokes.push({ id: 'path', chart: k, css: line, d });
    strokes.push({ id: 'dots', chart: k, css: dot, d: zs.filter((z) => within(k, z)).map((z) => { const p = px(k, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  };
  if (mode === 'spiral') {
    curve('h', 0, [[-0.32, 0], [0.32, 0]], AXIS, false); curve('v', 0, [[0, -0.32], [0, 0.32]], AXIS, false);
    steps(0, orbit(s).slice(0, 90), 'stroke:var(--blue);stroke-width:1.3;stroke-opacity:0.7', 'stroke:var(--blue);stroke-width:6;stroke-linecap:round');
    mark('zero', '', 'yellow', 0, [[0, 0]]); mark('start', '', 'green', 0, [START]);
  } else if (mode === 'pair') {
    fill('M', 0, mandel(), MROWS, 'stroke:var(--violet)');
    const far = (/** @type {number} */ n) => rows(-2, -2, 2, ROWS, (x, y) => escape(x, y, s.p, s.q, n) === n);
    fill('K1', 1, far(6), ROWS, 'stroke:var(--blue);stroke-opacity:0.28'); fill('K2', 1, far(12), ROWS, 'stroke:var(--blue);stroke-opacity:0.45'); fill('K', 1, rows(-2, -2, 2, ROWS, (x, y) => near(x, y, s.p, s.q, 60, (0.7 * 4) / ROWS)), ROWS, 'stroke:var(--blue)');
    mark('c', '', 'yellow', 0, [[s.p, s.q]]); mark('crit', '', 'yellow', 1, [[0, 0]]);
  } else {
    ['blue', 'green', 'violet'].forEach((hue, k) => fill(`B${k}`, 0, basin(k), 130, `stroke:var(--${hue});stroke-opacity:0.6`));
    steps(0, descent([s.x, s.y]).path, 'stroke:var(--ink);stroke-width:2', 'stroke:var(--ink);stroke-width:7;stroke-linecap:round');
    ROOTS.forEach((z, i) => mark(`t${i}`, '', ['blue', 'green', 'violet'][i], 0, [z]));
    mark('start', '', 'yellow', 0, [[s.x, s.y]]);
  }
  return fig.finish();
}
