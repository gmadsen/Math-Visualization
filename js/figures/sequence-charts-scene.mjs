// ABOUTME: The charts of the page on spectral sequences as data: four modes (pages, bundle, loops, adams), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (sequence-charts.mjs) uses the same call. Unit tests:
// scripts/test-sequence-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'pages' | 'bundle' | 'loops' | 'adams'} Mode */
/**
 * @typedef {object} State
 * @property {number} a  pages: the level of the element a
 * @property {number} r  pages: the page
 * @property {number} n  bundle: the base is complex projective n-space
 * @property {number} k  bundle: the number of the circle bundle
 * @property {number} d  loops: the dimension of the sphere
 * @property {number} q  loops: the page
 * @property {number} t  adams: the marked column
 * @property {number} p  adams: the page, where 4 is also the last one
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The five elements of the small complex: d a = u, d b = v, d w = 0. @param {State} s @returns {{ id: string, level: number, degree: number }[]} */
export const elements = (s) => [{ id: 'a', level: s.a, degree: 1 }, { id: 'b', level: 5, degree: 1 }, { id: 'u', level: 1, degree: 0 }, { id: 'v', level: 3, degree: 0 }, { id: 'w', level: 0, degree: 0 }];
const PAIRS = [['a', 'u'], ['b', 'v']];
/** How far each arrow goes down. @param {State} s @returns {{ from: string, to: string, length: number }[]} */
export function arrows(s) { const at = Object.fromEntries(elements(s).map((e) => [e.id, e.level])); return PAIRS.map(([from, to]) => ({ from, to, length: at[from] - at[to] })); }
/** The elements that are left on page r. @param {State} s @param {number} [r] */
export function left(s, r = s.r) { const gone = arrows(s).filter((x) => x.length < r).flatMap((x) => [x.from, x.to]); return elements(s).filter((e) => !gone.includes(e.id)); }

/** The homology of the circle bundle with number k over complex projective n-space, as orders: 0 stands for the integers, 1 for the zero group. @param {State} s @returns {number[]} */
export const lens = ({ n, k }) => Array.from({ length: 2 * n + 2 }, (_, i) => (k === 0 || i === 0 || i === 2 * n + 1 ? 0 : i % 2 ? k : 1));

/** Whether the loop space of the sphere of dimension d has homology in degree i. @param {number} d @param {number} i */
export const looped = (d, i) => i % (d - 1) === 0;

export const STEMS = 15;
/** The second page at the prime 2 up to column 15: column, height, the page whose arrow removes the point (0: it stays), shift to the side, target. @type {[number, number, number, number][]} */
export const POINTS = [
  ...Array.from({ length: 10 }, (_, s) => /** @type {[number, number, number, number]} */ ([0, s, 0, 0])),
  [1, 1, 0, 0], [2, 2, 0, 0], [3, 1, 0, 0], [3, 2, 0, 0], [3, 3, 0, 0], [6, 2, 0, 0], [7, 1, 0, 0], [7, 2, 0, 0], [7, 3, 0, 0], [7, 4, 0, 0],
  [8, 2, 0, 0], [8, 3, 0, 0], [9, 3, 0, 0], [9, 4, 0, 0], [9, 5, 0, 0], [10, 6, 0, 0], [11, 5, 0, 0], [11, 6, 0, 0], [11, 7, 0, 0],
  [14, 2, 0, 0], [14, 3, 2, 0], [14, 4, 0, 0], [14, 5, 3, 0], [14, 6, 3, 0],
  [15, 1, 2, 0], [15, 2, 3, 0], [15, 3, 3, 0], [15, 4, 0, 0], [15, 5, 0, 0], [15, 6, 0, 0], [15, 7, 0, 0], [15, 8, 0, 0], [15, 5, 0, 0.38],
];
/** The arrows of page r: from, to. @type {Record<number, [V, V][]>} */
export const STEPS = { 2: [[[15, 1], [14, 3]]], 3: [[[15, 2], [14, 5]], [[15, 3], [14, 6]]], 4: [] };
/** Pairs of points joined by multiplication with 2, as column, lower height and upper height. @type {[number, number, number][]} */
export const TOWERS = [[0, 0, 9], [3, 1, 3], [7, 1, 4], [11, 5, 7], [14, 2, 3], [14, 4, 6], [15, 1, 8]];
/** The points of page p. @param {number} p */
export const alive = (p) => POINTS.filter(([, , dies]) => dies === 0 || dies >= p);
/** The cyclic pieces of the part at 2 of the stable group in each column (0: the integers). @type {number[][]} */
export const GROUPS = [[0], [2], [2], [8], [], [], [2], [16], [2, 2], [2, 2, 2], [2], [8], [], [], [2, 2], [32, 2]];

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  pages: [{ x: [-0.5, 5.6], y: [-0.5, 1.6], title: 'level across, degree up', every: { x: 1, y: 1 } }],
  bundle: [{ x: [-0.7, 8.7], y: [-0.5, 1.6], title: 'page 2', every: { x: 2, y: 1 } }, { x: [-0.7, 8.7], y: [-0.5, 1.6], title: 'the last page', every: { x: 2, y: 1 } }],
  loops: [{ x: [-0.8, 7.8], y: [-0.7, 12.6], title: 'base across, fibre up', every: { x: 1, y: 2 } }],
  adams: [{ x: [-0.7, 15.9], y: [-0.6, 9.6], title: 'column t, height s', every: { x: 3, y: 2 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'loops' || mode === 'adams' ? [640, 320] : [640, 240]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { pages: ['a', 'b', 'u', 'v', 'w'].map((id) => ({ id: `n-${id}`, chart: 0, bare: true })), bundle: [], loops: [], adams: [] };
/** @typedef {{ key: keyof State, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  pages: [{ key: 'a', label: 'level of $a$', min: 1, max: 4, step: 1, digits: 0 }, { key: 'r', label: 'page', min: 0, max: 4, step: 1, digits: 0 }],
  bundle: [{ key: 'n', label: '$n$', min: 1, max: 4, step: 1, digits: 0 }, { key: 'k', label: '$k$', min: 0, max: 6, step: 1, digits: 0 }],
  loops: [{ key: 'd', label: '$n$', min: 2, max: 7, step: 1, digits: 0 }, { key: 'q', label: 'page', min: 2, max: 8, step: 1, digits: 0 }],
  adams: [{ key: 't', label: '$t$', min: 0, max: STEMS, step: 1, digits: 0 }, { key: 'p', label: 'page', min: 2, max: 4, step: 1, digits: 0 }],
};
/** What stands beside a slider. @param {keyof State} key @param {number} v */
export const shown = (key, v) => (key === 'p' && v === 4 ? 'last' : String(v));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 2, r: 0, n: 2, k: 2, d: 3, q: 2, t: 3, p: 2 });
/** @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: v });
/** No point of these charts can be dragged. @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z @returns {State} */
export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _by @param {number} _up @returns {State} */
export const nudged = (_mode, s, _id, _by, _up) => s;
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

/** What a screen reader says about moving points: there are none. @param {Mode} _mode @param {State} _s */
export const describe = (_mode, _s) => '';
/** @param {number} o */
const group = (o) => (o === 0 ? '\\mathbb Z' : o === 1 ? '0' : `\\mathbb Z/${o}`);
/** @param {number} t */
const sum = (t) => GROUPS[t].map(group).join('\\oplus ') || '0';
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'pages') {
    const now = arrows(s).filter((x) => x.length === s.r), all = left(s).map((e) => e.id);
    return `Page $${s.r}$ has the elements $${all.join(',')}$. ${now.length ? `Its arrow${now.length > 1 ? 's' : ''}: $${now.map((x) => `${x.from}\\to ${x.to}`).join(',\\ ')}$.` : all.length === 1 ? 'Only the homology is left.' : 'All its arrows are $0$.'}`;
  }
  if (mode === 'bundle') return `$H_0,\\dots,H_{${2 * s.n + 1}}$ of the total space: $${lens(s).map(group).join(',\\ ')}$`;
  if (mode === 'loops') return `${s.q < s.d ? `Page $${s.q}$: all arrows are $0$.` : s.q === s.d ? `Page $${s.q}$: each arrow is an isomorphism.` : `Page $${s.q}$: only one $\\mathbb Z$ is left.`} The loop space has $\\mathbb Z$ in the degrees $${[0, 1, 2, 3].map((j) => j * (s.d - 1)).join(',')},\\dots$`;
  const c = alive(s.p).filter((x) => x[0] === s.t).length;
  return `Column $${s.t}$ on ${s.p === 4 ? 'the last page' : `page $${s.p}$`} has ${s.t === 0 ? 'infinitely many points' : `$${c}$ ${c === 1 ? 'point' : 'points'}`}. ${s.t === 0 ? 'The group is $\\mathbb Z$.' : `The part of the group at the prime $2$ is $${sum(s.t)}$.`}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  pages: [
    {
      goal: 'Show the arrow $a\\to u$ on page $3$.',
      check: (s) => { const l = arrows(s)[0].length; return (l === 3 && s.r === 3) || (l !== 3 ? `this arrow goes down $${l}$ ${l === 1 ? 'level' : 'levels'}.` : `you are on page $${s.r}$.`); },
      why: 'The element $u$ has the level $1$, and $a$ has the level $4$. An arrow that goes down $r$ levels is seen on page $r$ and not before.',
      hint: 'Page $r$ shows the arrows that go down $r$ levels.',
    },
    {
      goal: 'Go to a page on which only the homology is left.',
      check: (s) => left(s).length === 1 || `there are still $${left(s).length}$ elements.`,
      why: 'All arrows have acted. Only $w$ is left, and the homology of this complex has the dimension $1$.',
      hint: 'The page must come after the longest arrow.',
    },
    {
      goal: 'Find a page on which exactly one element disappears.',
      impossible: true,
      check: (s) => { const n = left(s).length - left(s, s.r + 1).length; return n === 0 ? 'nothing disappears after this page.' : `$${n}$ elements disappear.`; },
      why: 'Each arrow removes its beginning and its end. So the elements disappear in pairs, one of an even and one of an odd degree. This is why the Euler characteristic is the same on all pages.',
    },
  ],
  bundle: [
    {
      goal: 'Make the total space look like a sphere: $\\mathbb Z$ at the two ends, and $0$ in between.',
      check: (s) => s.k === 1 || (s.k === 0 ? 'there is a $\\mathbb Z$ in each degree.' : `there are groups $\\mathbb Z/${s.k}$.`),
      why: 'It is the sphere $S^{2n+1}$. For $n=1$ this is the Hopf fibration $S^1\\to S^3\\to S^2$.',
      hint: 'Each arrow should be an isomorphism.',
    },
    {
      goal: 'Make a space of dimension $7$ with $H_3=\\mathbb Z/5$.',
      check: (s) => (s.n === 3 && s.k === 5) || (s.n !== 3 ? `the dimension is $${2 * s.n + 1}$.` : `$H_3=${group(lens(s)[3])}$.`),
      why: 'The arrows are multiplications by $5$. The space is the sphere $S^7$, divided by a group of five rotations.',
      hint: 'The dimension is $2n+1$.',
    },
    {
      goal: 'Make a group $H_i$ in an even degree that is finite, but not $0$.',
      impossible: true,
      check: (s) => (s.k === 0 ? 'in the even degrees there is $\\mathbb Z$.' : 'in the even degrees above $0$ there is $0$.'),
      why: 'Even degrees come only from the lower row. There the arrow is a multiplication by $k$ on $\\mathbb Z$. Its kernel is $0$ or $\\mathbb Z$, and never a finite group.',
    },
  ],
  loops: [
    {
      goal: 'Go to the page on which the arrows act.',
      check: (s) => s.q === s.d || (s.q < s.d ? 'on this page they are $0$.' : 'here everything is over.'),
      why: 'The columns are $0$ and $n$. So only an arrow that goes $n$ to the left can be other than $0$.',
      hint: 'How far apart are the two columns?',
    },
    {
      goal: 'Make $H_6(\\Omega S^n)=\\mathbb Z$ and $H_4(\\Omega S^n)=0$.',
      check: (s) => (looped(s.d, 6) && !looped(s.d, 4)) || (looped(s.d, 6) ? '$H_4$ is not $0$.' : '$H_6$ is $0$.'),
      why: 'The degrees are the multiples of $n-1$. So $n-1$ must divide $6$, but not $4$.',
      hint: 'Which steps lead to $6$ and jump over $4$?',
    },
    {
      goal: 'Find an $n$ for which only finitely many groups $H_i(\\Omega S^n)$ are not $0$.',
      impossible: true,
      check: (s) => `the degrees $${[1, 2, 3].map((j) => j * (s.d - 1)).join(',')},\\dots$ go on for ever.`,
      why: 'Each $\\mathbb Z$ in the left column makes one in the right column, and this one must be removed by a new $\\mathbb Z$ further up. So the loop space cannot be deformed into a compact manifold.',
    },
  ],
  adams: [
    {
      goal: 'Find a column with the group $\\mathbb Z/16$.',
      check: (s) => sum(s.t) === '\\mathbb Z/16' || (s.t === 0 ? 'here the group is $\\mathbb Z$.' : `here it is $${sum(s.t)}$.`),
      why: 'Four points on one line give $2^4=16$. The whole group is $\\mathbb Z/240$. It is generated by the Hopf map $S^{15}\\to S^8$.',
      hint: 'How many points does one need?',
    },
    {
      goal: 'Mark a column and a page on which an arrow begins in this column.',
      check: (s) => STEPS[s.p].some(([z]) => z[0] === s.t) || (STEPS[s.p].length ? 'the arrows of this page begin elsewhere.' : 'the last page has no arrows.'),
      why: 'In this range all arrows begin in column $15$. The first one says that no map $S^{31}\\to S^{16}$ has the Hopf invariant $1$.',
      hint: 'Look where the arrows are drawn.',
    },
    {
      goal: 'Find a column $t\\ge1$ with an infinite group.',
      impossible: true,
      check: (s) => (s.t === 0 ? 'this is $t=0$.' : 'here the group is finite.'),
      why: 'Jean-Pierre Serre proved in 1951, with spectral sequences, that all stable groups in the columns $t\\ge1$ are finite.',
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
  /** Round spots. @param {string} id @param {number} c @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, c, at, color, size) => strokes.push({ id, chart: c, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(c, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** Arrows from point to point that keep `gap` px from both. @param {string} id @param {number} c @param {[V, V][]} list @param {string} color @param {number} gap */
  const heads = (id, c, list, color, gap) => strokes.push({
    id, chart: c, css: `stroke:var(--${color});stroke-width:2.4;fill:none;stroke-linejoin:round`,
    d: list.map(([z0, z1]) => {
      const [a, b] = [px(c, z0), px(c, z1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], g = Math.min(gap, l / 4), e = [b[0] - g * u[0], b[1] - g * u[1]];
      const wing = (/** @type {number} */ side) => `${(e[0] - 9 * u[0] - side * 5 * u[1]).toFixed(1)},${(e[1] - 9 * u[1] + side * 5 * u[0]).toFixed(1)}`;
      return `M${(a[0] + g * u[0]).toFixed(1)},${(a[1] + g * u[1]).toFixed(1)}L${e[0].toFixed(1)},${e[1].toFixed(1)}M${wing(1)}L${e[0].toFixed(1)},${e[1].toFixed(1)}L${wing(-1)}`;
    }).join(''),
  });
  if (mode === 'pages') {
    const here = left(s), at = Object.fromEntries(elements(s).map((e) => [e.id, /** @type {V} */ ([e.level, e.degree])])), color = (/** @type {string} */ id) => (id === 'w' ? 'green' : id === 'a' || id === 'u' ? 'yellow' : 'blue');
    const open = arrows(s).filter((x) => x.length >= s.r);
    strokes.push({ id: 'later', chart: 0, css: 'stroke:var(--mute);stroke-width:1.6;stroke-dasharray:4 5', d: open.filter((x) => x.length > s.r).map((x) => { const [a, b] = [px(0, at[x.from]), px(0, at[x.to])]; return `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`; }).join('') });
    heads('now', 0, open.filter((x) => x.length === s.r).map((x) => [at[x.from], at[x.to]]), 'pink', 10);
    for (const id of ['a', 'b', 'u', 'v', 'w']) { const on = here.some((e) => e.id === id); dots(`dot-${id}`, 0, on ? [at[id]] : [], color(id), 13); mark(`n-${id}`, on ? id : '', color(id), 0, [[at[id][0], at[id][1] + (at[id][1] ? 0.28 : -0.28)]], true); }
  } else if (mode === 'bundle') {
    /** @type {V[]} */ const low = Array.from({ length: s.n + 1 }, (_, j) => /** @type {V} */ ([2 * j, 0])), high = low.map(([x]) => /** @type {V} */ ([x, 1]));
    dots('integers', 0, [...low, ...high], 'blue', 13); heads('arrows', 0, s.k ? low.slice(1).map(([x]) => [[x, 0], [x - 2, 1]]) : [], 'pink', 10);
    dots('stay', 1, s.k ? [low[0], high[s.n]] : [...low, ...high], 'blue', 13); dots('finite', 1, s.k > 1 ? high.slice(0, s.n) : [], 'yellow', 13);
  } else if (mode === 'loops') {
    const step = s.d - 1, top = CHARTS.loops[0].y[1], rows = Array.from({ length: Math.floor(12 / step) + 1 }, (_, j) => j * step), on = s.q <= s.d;
    dots('fibre', 0, on ? rows.map((y) => [0, y]) : [[0, 0]], 'blue', 11); dots('base', 0, on ? rows.map((y) => [s.d, y]) : [], 'yellow', 11);
    const act = s.q === s.d ? rows : []; heads('arrows', 0, act.filter((y) => y + step <= 12).map((y) => [[s.d, y], [0, y + step]]), 'pink', 9);
    curve('cut', 0, act.filter((y) => y + step > 12 && y < top).slice(0, 1).flatMap((y) => [/** @type {V} */ ([s.d, y]), /** @type {V} */ ([s.d * (1 - (top - y) / step), top])]), 'stroke:var(--pink);stroke-width:2.4', false);
  } else {
    const all = alive(s.p), [x0, y0] = px(0, [s.t - 0.5, CHARTS.adams[0].y[1]]), [x1, y1] = px(0, [s.t + 0.5, CHARTS.adams[0].y[0]]);
    strokes.push({ id: 'column', chart: 0, css: 'fill:color-mix(in srgb, var(--yellow) 22%, transparent);stroke:none', d: `M${x0.toFixed(1)},${y0.toFixed(1)}L${x1.toFixed(1)},${y0.toFixed(1)}L${x1.toFixed(1)},${y1.toFixed(1)}L${x0.toFixed(1)},${y1.toFixed(1)}Z` });
    const has = (/** @type {number} */ t, /** @type {number} */ y) => all.some((z) => z[0] === t && z[1] === y && !z[3]);
    strokes.push({ id: 'towers', chart: 0, css: 'stroke:var(--mute);stroke-width:2', d: TOWERS.flatMap(([t, from, to]) => Array.from({ length: to - from }, (_, j) => from + j).filter((y) => has(t, y) && has(t, y + 1)).map((y) => { const [a, b] = [px(0, [t, y]), px(0, [t, y + 1])]; return `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`; })).join('') });
    heads('arrows', 0, STEPS[s.p], 'pink', 6);
    dots('points', 0, all.map(([t, y, , dx]) => /** @type {V} */ ([t + dx, y])), 'blue', 8);
  }
  return fig.finish();
}
