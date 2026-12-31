// ABOUTME: The charts of the percolation page as data: three modes (paths, tree, crossing), each with its mathematics,
// ABOUTME: its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (percolation-curves.mjs) uses the same call. Unit tests:
// scripts/test-percolation-curves.mjs.

import { num } from './complex-text.mjs';
import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {[number, number]} V */
/** @typedef {'paths' | 'tree' | 'crossing'} Mode */
/** @typedef {{ p: number, n: number }} State  p: the probability that a link is open; n: the size of the box in `crossing` */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The self-avoiding paths with 1, 2, … links from a point of the square grid (OEIS A001411). */
export const WALKS = [4, 12, 36, 100, 284, 780, 2172, 5916, 16268, 44100, 120292, 324932];
/** The mean number of open ones with n links. @param {number} p @param {number} n */
export const meanPaths = (p, n) => WALKS[n - 1] * p ** n;
/** The bound for it: four first steps, at most three choices after that. @param {number} p @param {number} n */
export const boundPaths = (p, n) => 4 * 3 ** (n - 1) * p ** n;
/** Up to here meanPaths tends to 0: WALKS grows like 2.638…ⁿ, and 1/2.638 = 0.379. */
export const PATHS_DIE = 0.379;

/** In a tree with two links up from each point: the probability that no path leads n + 1 levels up, if none leads n levels up with probability q. @param {number} p @param {number} q */
export const step = (p, q) => (1 - p + p * q) ** 2;
/** The probability that the cluster of the root is finite: the least fixed point of step(p, ·) in [0, 1]. @param {number} p */
export const dies = (p) => (p <= 0.5 ? 1 : ((1 - p) / p) ** 2);
/** The probability that it is infinite. @param {number} p */
export const theta = (p) => 1 - dies(p);

/**
 * 100000 times the probability of an open path from left to right in a box of
 * n + 1 by n points, for n = 1 to 8 (rows) and p = 0.01 to 0.50 (columns).
 * Exact counts by the transfer matrix, rounded; the unit test computes them again.
 */
const TABLE = [
  [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 11000, 12000, 13000, 14000, 15000, 16000, 17000, 18000, 19000, 20000, 21000, 22000, 23000, 24000, 25000, 26000, 27000, 28000, 29000, 30000, 31000, 32000, 33000, 34000, 35000, 36000, 37000, 38000, 39000, 40000, 41000, 42000, 43000, 44000, 45000, 46000, 47000, 48000, 49000, 50000],
  [20, 82, 185, 332, 522, 757, 1037, 1363, 1734, 2152, 2616, 3127, 3684, 4287, 4937, 5632, 6373, 7159, 7990, 8864, 9781, 10741, 11743, 12785, 13867, 14988, 16146, 17341, 18572, 19836, 21133, 22462, 23821, 25208, 26622, 28062, 29527, 31013, 32521, 34048, 35593, 37153, 38728, 40315, 41912, 43519, 45133, 46752, 48375, 50000],
  [0, 3, 9, 21, 43, 75, 122, 186, 270, 378, 513, 678, 877, 1113, 1390, 1712, 2081, 2501, 2976, 3509, 4102, 4759, 5481, 6272, 7133, 8065, 9072, 10152, 11307, 12538, 13844, 15225, 16680, 18207, 19805, 21472, 23205, 25001, 26858, 28771, 30737, 32750, 34808, 36904, 39034, 41193, 43374, 45573, 47784, 50000],
  [0, 0, 0, 1, 3, 7, 13, 23, 38, 60, 92, 134, 192, 266, 362, 482, 632, 816, 1040, 1308, 1626, 2000, 2436, 2941, 3520, 4179, 4925, 5763, 6699, 7736, 8880, 10134, 11501, 12983, 14581, 16294, 18123, 20065, 22117, 24275, 26533, 28885, 31323, 33839, 36424, 39067, 41758, 44485, 47236, 50000],
  [0, 0, 0, 0, 0, 1, 1, 3, 5, 9, 16, 25, 40, 60, 90, 130, 184, 255, 348, 468, 620, 811, 1047, 1336, 1687, 2108, 2609, 3200, 3889, 4688, 5606, 6653, 7837, 9166, 10647, 12285, 14083, 16045, 18170, 20454, 22895, 25484, 28212, 31069, 34039, 37108, 40258, 43470, 46725, 50000],
  [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 3, 5, 8, 13, 21, 34, 52, 77, 113, 163, 230, 320, 439, 593, 791, 1041, 1355, 1744, 2221, 2798, 3492, 4315, 5284, 6412, 7715, 9203, 10889, 12781, 14885, 17204, 19736, 22478, 25418, 28546, 31842, 35286, 38853, 42514, 46241, 50000],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 5, 9, 14, 23, 36, 55, 84, 124, 180, 258, 364, 506, 693, 936, 1250, 1649, 2149, 2769, 3528, 4448, 5550, 6853, 8377, 10141, 12158, 14439, 16991, 19812, 22898, 26235, 29804, 33578, 37524, 41606, 45779, 50000],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 4, 7, 11, 19, 30, 47, 73, 111, 165, 242, 349, 496, 695, 960, 1308, 1759, 2336, 3062, 3965, 5072, 6413, 8013, 9899, 12090, 14603, 17445, 20618, 24111, 27904, 31967, 36261, 40736, 45336, 50000],
];
export const MAX_N = TABLE.length;
/** The probability of the crossing at a p on the 0.01 grid. An entry 0 of the table is a chance that rounds to 0, so it stays above 0 here. For p above 1/2 the dual crossing has the probability of 1 − p. @param {number} n @param {number} p @returns {number} */
export function crossing(n, p) {
  const k = Math.round(100 * p);
  if (k <= 0) return 0;
  return k <= 50 ? Math.max(TABLE[n - 1][k - 1], 0.1) / 1e5 : 1 - crossing(n, (100 - k) / 100);
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @typedef {{ x: V, y: V, square: boolean, title: string, every?: { x?: number, y?: number } }} ChartSpec */
/** @type {Record<Mode, ChartSpec[]>} */
export const CHARTS = {
  paths: [{ x: [0, 12], y: [0, 6], square: false, title: 'open paths of n links, on average', every: { x: 2, y: 1 } }],
  tree: [{ x: [0, 1], y: [0, 1], square: true, title: 'q across, f(q) up', every: { x: 0.5, y: 0.5 } }, { x: [0, 1], y: [0, 1], square: true, title: 'p across, θ(p) up', every: { x: 0.5, y: 0.5 } }],
  crossing: [{ x: [0, 1], y: [0, 1], square: true, title: 'p across, chance of a crossing up', every: { x: 0.5, y: 0.5 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'crossing' ? [440, 440] : mode === 'paths' ? [760, 340] : [760, 392]);
/** @typedef {{ id: string, name?: string, chart: number, hollow?: boolean }} FigureMark  one with a `name` is the reader's to move */
/** @type {Record<Mode, FigureMark[]>} */
export const MARKS = {
  paths: [{ id: 'bound', chart: 0 }, { id: 'mean', chart: 0 }],
  tree: [{ id: 'q', chart: 0 }, { id: 'p', name: 'p', chart: 1 }],
  crossing: [{ id: 'p', name: 'p', chart: 0 }],
};
/** @type {Partial<Record<Mode, { key: 'p' | 'n', label: string, min: number, max: number, step: number }>>} */
export const SLIDER = {
  paths: { key: 'p', label: 'probability $p$', min: 0.2, max: 0.5, step: 0.01 },
  crossing: { key: 'n', label: 'size $n$', min: 1, max: MAX_N, step: 1 },
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ p: mode === 'tree' ? 0.3 : 0.4, n: 2 });
/** The height of the reader's point. @param {Mode} mode @param {State} s */
const height = (mode, s) => (mode === 'tree' ? theta(s.p) : crossing(s.n, s.p));
/** The state with the reader's point taken to p, on the 0.01 grid. @param {State} s @param {number} p @returns {State} */
export const moved = (s, p) => ({ ...s, p: +Math.min(1, Math.max(0, Math.round(p * 100) / 100)).toFixed(2) });

/** A chance as text, never rounded to 0 or 1 unless it is. @param {number} v */
export const chance = (v) => (v > 0 && v < 0.0005 ? 'less than $0.001$' : v < 1 && v > 0.9995 ? 'more than $0.999$' : `$${v === 0 || v === 1 ? v : v.toFixed(3)}$`);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  const p = s.p.toFixed(2);
  if (mode === 'paths') return `$p=${p}$. For $n=12$: ${num(meanPaths(s.p, 12), 3)} open paths on average; the bound gives ${num(boundPaths(s.p, 12), 3)}. The bound is multiplied by $3p=${num(3 * s.p, 2)}$ from each $n$ to the next.`;
  if (mode === 'tree') return `$p=${p}$. The cluster of the root is finite with probability ${chance(dies(s.p))} and infinite with probability ${chance(theta(s.p))}.`;
  return `$p=${p}$, box of $${s.n + 1}\\times${s.n}$ points. An open path crosses with probability ${chance(crossing(s.n, s.p))}.`;
}
/** @param {Mode} mode @param {State} s */
export const describe = (mode, s) => `p = ${s.p.toFixed(2)}, ${mode === 'tree' ? 'infinite cluster' : 'crossing'} with probability ${height(mode, s).toFixed(3)}. Left and right arrow keys move it.`;

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  paths: [
    {
      goal: 'Find the largest $p$ on the slider for which the bound tends to $0$ as $n$ grows.',
      check: ({ p }) => (3 * p >= 1 ? `each step multiplies the bound by $${num(3 * p, 2)}$.` : p < 0.33 ? 'a larger $p$ will do.' : true),
      why: 'The bound is $\\frac43(3p)^n$. It tends to $0$ exactly when $p\\lt \\frac13$.',
    },
    {
      goal: 'Find a $p$ at which the bound grows, but the true mean number of paths still tends to $0$.',
      check: ({ p }) => (3 * p <= 1 ? 'the bound does not grow.' : p < PATHS_DIE ? true : 'the mean number of paths grows too.'),
      why: 'Not every choice of three avoids the points already used. The true number of paths grows like $\\mu^n$ with $\\mu\\approx2.638$, so the mean tends to $0$ for $p<1/\\mu\\approx0.379$. Close to $0.379$ the mean first grows, and falls only for larger $n$ than the figure shows.',
      hint: 'Go a little above $\\frac13$ and compare the two curves for large $n$.',
    },
    {
      goal: 'Find a $p$ for which the bound tends to $0$ and the cluster of the point is infinite with positive probability.',
      impossible: true,
      check: ({ p }) => (3 * p < 1 ? 'the bound tends to $0$, and an infinite cluster needs open paths of every length.' : 'the bound does not tend to $0$.'),
      why: 'In an infinite cluster there are open paths of every length. The chance that there is one of length $n$ is at most the mean number of them.',
    },
  ],
  tree: [
    {
      goal: 'Find the largest $p$ at which the cluster of the root is surely finite.',
      check: ({ p }) => (p > 0.5 ? 'an infinite cluster has positive probability.' : p < 0.5 ? 'a larger $p$ will do.' : true),
      why: 'At $p=\\frac12$ the curve touches the diagonal at $q=1$. Each point has one open link up on average, and this is not enough.',
    },
    {
      goal: 'Find the smallest $p$ on the grid of steps for which the cluster is infinite with probability at least $\\frac12$.',
      check: ({ p }) => (theta(p) < 0.5 ? `the probability is ${chance(theta(p))}.` : theta(+(p - 0.01).toFixed(2)) >= 0.5 ? 'a smaller $p$ will do.' : true),
      why: 'It takes only $p=0.59$. The exact value, where $\\theta(p)=\\frac12$, is $2-\\sqrt2\\approx0.586$.',
    },
    {
      goal: 'Close some links, $p<1$, and make the cluster of the root surely infinite.',
      impossible: true,
      check: ({ p }) => (p === 1 ? 'no link is closed.' : `it is finite with probability ${chance(dies(p))}.`),
      why: 'Both links up from the root are closed with probability $(1-p)^2>0$. Then the cluster of the root is a single point.',
    },
  ],
  crossing: [
    {
      goal: 'Find a $p$ with $0\\lt p<1$ at which the size of the box makes no difference.',
      check: ({ p }) => (p === 0 || p === 1 ? 'here every link is open, or none is.' : p === 0.5 ? true : `for $n=1$ the chance is ${chance(crossing(1, p))}, for $n=8$ it is ${chance(crossing(8, p))}.`),
      why: 'At $p=\\frac12$ duality gives $\\frac12$ for every size.',
    },
    {
      goal: 'Keep $p\\ge0.4$. Make a crossing less likely than $\\frac18$.',
      check: ({ p, n }) => (p < 0.4 ? '$p$ is less than $0.4$.' : crossing(n, p) < 0.125 ? true : `the chance is ${chance(crossing(n, p))}.`),
      why: 'In the figure, below $\\frac12$ a larger box is harder to cross. In the limit the chance is $0$, for every $p\\lt \\frac12$.',
      hint: 'You may change the size of the box.',
    },
    {
      goal: 'Find a $p\\lt \\frac12$ and a size for which a crossing is more likely than not.',
      impossible: true,
      check: ({ p, n }) => (p >= 0.5 ? '$p$ is not less than $\\frac12$.' : `the chance is ${chance(crossing(n, p))}.`),
      why: 'At $\\frac12$ the chance is $\\frac12$, whatever the size. Lowering $p$ closes links, so it can only lower the chance.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
const PAD = { left: 34, right: 12, top: 28, bottom: 24 };
/** @param {string} text @param {number} px @returns {[number, number]} */
const estimateSize = (text, px) => [Math.ceil(text.length * px * 0.62), Math.ceil(px * 1.35)];
const THIN = 'stroke:var(--mute);stroke-width:1.5', CURVE = 'stroke-width:2.5';

/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws: the
 * charts side by side, or one above the other when the frame is taller than wide.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(mode, s, w, h, { measure = estimateSize } = {}) {
  const specs = CHARTS[mode], stacked = specs.length > 1 && h > w;
  const cw = stacked ? w : w / specs.length, ch = stacked ? h / specs.length : h;
  const charts = specs.map((c, k) => {
    const x0 = stacked ? 0 : k * cw, y0 = stacked ? k * ch : 0, aw = cw - PAD.left - PAD.right, ah = ch - PAD.top - PAD.bottom;
    const side = Math.min(aw, ah), pw = c.square ? side : aw, ph = c.square ? side : ah, left = x0 + PAD.left + (aw - pw) / 2, top = y0 + PAD.top;
    return plotFrame({ w, h, pad: { left, top, right: w - left - pw, bottom: h - top - ph }, x: c.x, y: c.y, tickPx: TICK_PX, measure, every: c.every });
  });
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [];
  /** @type {{ id: string, text: string, p: Pt, color: string }[]} */
  const all = [];
  /** @type {Pt[][]} */
  const lines = [];
  const cut = (/** @type {number} */ v) => Math.max(-4000, Math.min(4000, v)).toFixed(1);
  const px = (/** @type {number} */ c, /** @type {V} */ z) => charts[c].px(z[0], z[1]);
  /** @param {string} id @param {number} c @param {V[]} zs @param {string} css @param {boolean} [clear]  whether labels keep off it */
  const curve = (id, c, zs, css, clear = true) => {
    const ps = zs.map((z) => px(c, z)), { plot } = charts[c];
    strokes.push({ id, chart: c, css, d: ps.map((p, i) => `${i ? 'L' : 'M'}${cut(p[0])},${cut(p[1])}`).join('') });
    if (clear) for (let i = 1; i < ps.length; i++) if (Math.max(ps[i - 1][1], ps[i][1]) >= plot.y - 1) lines.push([ps[i - 1], ps[i]]);
  };
  const range = (/** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => i / n);

  if (mode === 'paths') {
    const ns = Array.from({ length: 12 }, (_, i) => i + 1), top = specs[0].y[1];
    const beads = (/** @type {string} */ id, /** @type {(n: number) => number} */ f, /** @type {string} */ color) => {
      curve(id, 0, ns.map((n) => [n, f(n)]), `stroke:var(--${color});stroke-width:2`);
      strokes.push({ id: `${id}-dots`, chart: 0, css: `stroke:var(--${color});stroke-width:8;stroke-linecap:round`, d: ns.filter((n) => f(n) <= top * 1.2).map((n) => { const [x, y] = px(0, [n, f(n)]); return `M${x.toFixed(1)},${y.toFixed(1)}h0.01`; }).join('') });
    };
    const bound = (/** @type {number} */ n) => boundPaths(s.p, n), mean = (/** @type {number} */ n) => meanPaths(s.p, n);
    beads('bound', bound, 'blue'); beads('mean', mean, 'yellow');
    const last = (/** @type {(n: number) => number} */ f, /** @type {number} */ from) => { let n = from; while (n > 1 && f(n) > top * 0.9) n--; return /** @type {V} */ ([n, f(n)]); };
    const at = last(bound, 7);
    all.push({ id: 'bound', text: 'bound', p: px(0, at), color: 'blue' }, { id: 'mean', text: 'mean', p: px(0, last(mean, at[0] > 6 ? 11 : 10)), color: 'yellow' });
  } else if (mode === 'tree') {
    const f = (/** @type {number} */ q) => step(s.p, q);
    curve('diagonal', 0, [[0, 0], [1, 1]], THIN);
    curve('f', 0, range(80).map((q) => [q, f(q)]), `stroke:var(--violet);${CURVE}`);
    // From q = 0 to the curve, to the diagonal, and so on: q after 1, 2, … levels.
    const web = /** @type {V[]} */ ([[0, 0]]);
    for (let q = 0, i = 0; i < 60; i++) { const y = f(q); web.push([q, y], [y, y]); q = y; }
    // Near p = 1/2 the steps get tiny before they get there: the rest of them lie along the diagonal.
    web.push([dies(s.p), dies(s.p)]);
    curve('web', 0, web, 'stroke:var(--blue);stroke-width:1.5', false);
    curve('theta', 1, range(100).map((p) => [p, theta(p)]), `stroke:var(--green);${CURVE}`);
    all.push({ id: 'q', text: 'q', p: px(0, [dies(s.p), dies(s.p)]), color: 'blue' }, { id: 'p', text: 'p', p: px(1, [s.p, theta(s.p)]), color: 'yellow' });
  } else {
    curve('half', 0, [[0, 0.5], [1, 0.5]], `${THIN};stroke-dasharray:3 5`);
    for (const n of [1, 2, 4, 8]) curve(`n${n}`, 0, range(100).map((p) => [p, crossing(n, p)]), 'stroke:color-mix(in srgb, var(--mute) 70%, var(--panel));stroke-width:1.2', false);
    curve('now', 0, range(100).map((p) => [p, crossing(s.n, p)]), `stroke:var(--green);${CURVE}`);
    all.push({ id: 'p', text: 'p', p: px(0, [s.p, crossing(s.n, s.p)]), color: 'yellow' });
  }

  const dots = all.map(({ id, p, color }) => ({ id, p, color }));
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h }, lines,
    boxes: [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 22))],
    labels: all.map((a) => { const [lw, lh] = measure(a.text, LABEL_PX); return { id: a.id, w: lw, h: lh, candidates: aroundPoint(a.p, RADIUS, lw, lh) }; }),
  });
  const labels = all.map((a) => ({ id: a.id, text: a.text, color: a.color, ...placed[a.id] }));
  const captions = charts.map((c, k) => ({ id: `title${k}`, text: specs[k].title, left: c.plot.x, cy: c.plot.y - 14 }));
  return { w, h, charts, strokes, dots, labels, captions };
}

/** The p under a pixel, in the chart the reader's point is in. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at */
export function pAt(mode, sc, [x]) {
  const f = sc.charts[MARKS[mode].find((m) => m.name)?.chart ?? 0];
  return (x - f.plot.x) / f.kx;
}
