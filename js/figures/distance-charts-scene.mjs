// ABOUTME: The charts of the page on metric geometry as data: four modes (triangle, cone, thin, net), each with its distances,
// ABOUTME: its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (distance-charts.mjs) uses the same call. Unit tests:
// scripts/test-distance-charts.mjs.

import { chartScene, range } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'triangle' | 'cone' | 'thin' | 'net'} Mode */
/**
 * @typedef {object} State
 * @property {number} k  triangle: the curvature
 * @property {number} s  triangle: the length of each side
 * @property {number} a  cone: the angle around the tip, in degrees
 * @property {number} b  cone: the angle from A to B, in degrees
 * @property {number} l  thin: the length of each side
 * @property {number} d  thin: the number δ
 * @property {number} n  net: how many points stand on the circle
 * @property {number} e  net: the radius ε of the discs
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const RAD = Math.PI / 180;
/** The law of cosines in the plane of curvature k: the side opposite the angle between the sides p and q. @param {number} k @param {number} p @param {number} q @param {number} angle */
export function third(k, p, q, angle) {
  if (Math.abs(k) < 1e-9) return Math.sqrt(Math.max(0, p * p + q * q - 2 * p * q * Math.cos(angle)));
  const w = Math.sqrt(Math.abs(k));
  if (k > 0) return Math.acos(Math.max(-1, Math.min(1, Math.cos(w * p) * Math.cos(w * q) + Math.sin(w * p) * Math.sin(w * q) * Math.cos(angle)))) / w;
  return Math.acosh(Math.max(1, Math.cosh(w * p) * Math.cosh(w * q) - Math.sinh(w * p) * Math.sinh(w * q) * Math.cos(angle))) / w;
}
/** Each angle of the triangle with three sides s. @param {number} k @param {number} s */
export function corner(k, s) { if (Math.abs(k) < 1e-9) return Math.PI / 3; const w = Math.sqrt(Math.abs(k)) * s, c = k > 0 ? Math.cos(w) : Math.cosh(w); return Math.acos(c / (1 + c)); }
/** From a corner of that triangle to the middle of the opposite side. @param {number} k @param {number} s */
export const median = (k, s) => third(k, s, s / 2, corner(k, s));
/** The side opposite the corner A, seen from A: the direction and the distance of its points. @param {number} k @param {number} s @returns {V[]} */
export function side(k, s) {
  const A = corner(k, s), m = median(k, s), w = Math.sqrt(Math.abs(k));
  return range(60).map((u) => {
    const f = (u - 0.5) * A, r = Math.abs(k) < 1e-9 ? m / Math.cos(f) : k > 0 ? Math.atan2(Math.sin(w * m), Math.cos(w * m) * Math.cos(f)) / w : Math.atanh(Math.tanh(w * m) / Math.cos(f)) / w;
    return /** @type {V} */ ([r * Math.sin(f), r * Math.cos(f)]);
  });
}

/** The smaller angle between A and B around the tip, in degrees. @param {State} s */
export const gap = ({ a, b }) => { const t = b % a; return Math.min(t, a - t); };
/** The distance of two points with the distance 1 from the tip and the angle g between them. @param {number} g */
export const chord = (g) => (g >= 180 ? 2 : 2 * Math.sin((g * RAD) / 2));

/** In the hyperbolic plane: how far the middle of a side of length l is from the other two sides. @param {number} l */
export const thinness = (l) => { const c = Math.cosh(l); return Math.asinh((Math.sinh(l / 2) * Math.sqrt(1 + 2 * c)) / (1 + c)); };
/** The bound for all triangles of the hyperbolic plane. */
export const BOUND = Math.log(1 + Math.SQRT2);
/** The corners of the triangle in the disc, with the centre in the middle. @param {number} l @returns {V[]} */
export function corners(l) { const r = Math.asinh(Math.sinh(l / 2) / Math.sin(Math.PI / 3)), t = Math.tanh(r / 2); return [90, 210, 330].map((g) => [t * Math.cos(g * RAD), t * Math.sin(g * RAD)]); }
/** The shortest path between two points of the disc, as points. @param {V} p @param {V} q @returns {V[]} */
export function arc(p, q) {
  /** Move p to the centre, or back. @param {V} z @param {V} c @returns {V} */
  const move = ([x, y], [u, v]) => { const nx = x - u, ny = y - v, dx = 1 - (u * x + v * y), dy = -(u * y - v * x), m = dx * dx + dy * dy; return [(nx * dx + ny * dy) / m, (ny * dx - nx * dy) / m]; };
  const w = move(q, p), t = Math.hypot(...w), full = 2 * Math.atanh(t);
  return range(48).map((u) => { const r = Math.tanh((u * full) / 2) / t; return move([w[0] * r, w[1] * r], [-p[0], -p[1]]); });
}

/** Half the angle of the circle that a disc of radius e around one of its points covers. @param {number} e */
export const reach = (e) => 2 * Math.asin(Math.min(1, e / 2));
/** The distance between the points and the whole circle. @param {number} n */
export const hausdorff = (n) => 2 * Math.sin(Math.PI / (2 * n));
/** @param {State} s */
export const covers = ({ n, e }) => e >= hausdorff(n) - 1e-9;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
const CHARTS = {
  triangle: [{ x: [-2.1, 2.1], y: [-2.1, 2.3], square: true, title: 'seen from A' }, { x: [0, 1], y: [0, 2.6], title: 'from A to side BC', every: { x: 0.5, y: 0.5 } }],
  cone: [{ x: [-1.25, 1.25], y: [-1.25, 1.25], square: true, title: 'spread flat' }, { x: [0, 540], y: [0, 2.2], title: 'the distance', every: { x: 180, y: 0.5 } }],
  thin: [{ x: [-1.06, 1.06], y: [-1.06, 1.06], square: true, title: 'the hyperbolic plane' }, { x: [0, 10.3], y: [0, 2.2], title: 'middle to sides', every: { x: 2, y: 0.5 } }],
  net: [{ x: [-2.05, 2.05], y: [-2.05, 2.05], square: true, title: '' }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'net' ? [640, 360] : [640, 320]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = {
  triangle: ['A', 'B', 'C'].map((id) => ({ id: `n-${id}`, chart: 0, bare: true })),
  cone: ['A', 'B', 'tip'].map((id) => ({ id: `n-${id}`, chart: 0, bare: true })), thin: [], net: [],
};
/** @typedef {{ key: keyof State, label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  triangle: [{ key: 'k', label: '$k$', min: -2, max: 1, step: 0.25, digits: 2 }, { key: 's', label: 'side', min: 0.4, max: 2, step: 0.1, digits: 1 }],
  cone: [{ key: 'a', label: '$\\alpha$', min: 60, max: 540, step: 30, digits: 0 }, { key: 'b', label: 'from A to B', min: 0, max: 540, step: 15, digits: 0 }],
  thin: [{ key: 'l', label: 'side', min: 0.5, max: 10, step: 0.5, digits: 1 }, { key: 'd', label: '$\\delta$', min: 0.1, max: 1.5, step: 0.1, digits: 1 }],
  net: [{ key: 'n', label: 'points', min: 1, max: 40, step: 1, digits: 0 }, { key: 'e', label: '$\\varepsilon$', min: 0.05, max: 1, step: 0.05, digits: 2 }],
};
/** What stands beside a slider. @param {keyof State} key @param {number} v */
export const shown = (key, v) => (key === 'a' || key === 'b' ? `${v}°` : key === 'n' ? String(v) : v.toFixed(key === 'k' || key === 'e' ? 2 : 1));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ k: -1, s: 1.5, a: 270, b: 90, l: 2, d: 0.3, n: 8, e: 0.2 });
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
/** @param {number} v */
const deg = (v) => `${Math.round(v / RAD)}^\\circ`;
/** The angle B, seen as an angle on the cone. @param {State} s */
const placed = (s) => s.b % s.a;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'triangle') { const m = median(s.k, s.s), f = median(0, s.s); return `Each angle: $${deg(corner(s.k, s.s))}$. From $A$ to the middle of $BC$: $${m.toFixed(2)}$, and in the flat triangle $${f.toFixed(2)}$.`; }
  if (mode === 'cone') { const g = gap(s); return `$B$ stands at $${placed(s)}^\\circ$ on the cone. The two ways around the tip have the angles $${placed(s)}^\\circ$ and $${s.a - placed(s)}^\\circ$. Distance: $${chord(g).toFixed(2)}$.`; }
  if (mode === 'thin') { const t = thinness(s.l); return `The middle of each side is $${t.toFixed(2)}$ away from the other two. The triangle is ${t <= s.d ? '' : 'not '}$${s.d.toFixed(1)}$-thin. In the flat plane the distance is $${((Math.sqrt(3) / 4) * s.l).toFixed(2)}$.`; }
  return `The largest distance from the circle to the $${s.n}$ ${s.n === 1 ? 'point' : 'points'} is $${hausdorff(s.n).toFixed(3)}$. The discs of the radius $${s.e.toFixed(2)}$ ${covers(s) ? 'cover the circle.' : 'leave gaps.'}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  triangle: [
    {
      goal: 'Make a triangle whose three angles are all larger than $90^\\circ$.',
      check: (s) => corner(s.k, s.s) > Math.PI / 2 + 1e-9 || `each angle is $${deg(corner(s.k, s.s))}$.`,
      why: 'On a sphere the angles of a triangle add up to more than $180^\\circ$. If the triangle is large, the sum is much larger.',
      hint: 'On which surface are triangles fat?',
    },
    {
      goal: 'Make a triangle with angles below $30^\\circ$.',
      check: (s) => corner(s.k, s.s) < Math.PI / 6 || `each angle is $${deg(corner(s.k, s.s))}$.`,
      why: 'For negative curvature large triangles are thin. If the sides grow, the angles tend to $0$.',
      hint: 'Take a strongly negative curvature and long sides.',
    },
    {
      goal: 'For $k\\lt0$, bring the middle of $BC$ as far from $A$ as in the flat triangle, or farther.',
      impossible: true,
      check: (s) => (s.k >= 0 ? 'here $k$ is not negative.' : 'the middle is nearer to $A$ than in the flat triangle.'),
      why: 'For $k\\le0$ each triangle is at most as thick as the flat one with the same sides. This property is the definition of nonpositive curvature in the text.',
    },
  ],
  cone: [
    {
      goal: 'Find two points $A,B$ with exactly two shortest paths between them.',
      check: (s) => (2 * placed(s) === s.a && s.a < 360) || (2 * placed(s) === s.a ? 'the shortest path goes through the tip, and there is only one.' : 'one way around the tip is shorter.'),
      why: 'Both ways around the tip are equally long. On a sharp cone this happens for each point $A$. In a space with nonpositive curvature it never happens.',
      hint: 'Put $B$ exactly opposite to $A$.',
    },
    {
      goal: 'Make the shortest path pass through the tip.',
      check: (s) => gap(s) >= 180 || `the smaller angle is $${gap(s)}^\\circ$.`,
      why: 'If both angles are at least $180^\\circ$, then no way around the tip is shorter than the way through it.',
      hint: 'Is there enough room around the tip for two angles of $180^\\circ$?',
    },
    {
      goal: 'Make the shortest path pass through the tip of a cone with $\\alpha\\lt360^\\circ$.',
      impossible: true,
      check: (s) => (s.a >= 360 ? 'here $\\alpha$ is not below $360^\\circ$.' : `the smaller angle is $${gap(s)}^\\circ$, so one can cut the corner.`),
      why: 'One of the two angles is below $180^\\circ$. Spread that side flat. The straight line is shorter than the way through the tip.',
    },
  ],
  thin: [
    {
      goal: 'Choose the smallest $\\delta$ of the slider for which the triangle is $\\delta$-thin.',
      check: (s) => { const t = thinness(s.l); return t > s.d ? 'the triangle is not $\\delta$-thin.' : t <= s.d - 0.1 + 1e-9 && s.d > 0.1 + 1e-9 ? 'a smaller $\\delta$ is enough.' : true; },
      why: 'Each point of a side has at most the distance $\\delta$ from the other two sides. The middle of the side is the worst point.',
      hint: 'Compare $\\delta$ with the distance in the readout.',
    },
    {
      goal: 'Find a triangle that is thin for $\\delta=0.9$ and has sides of length $8$ or more.',
      check: (s) => (s.l < 8 ? 'the sides are shorter.' : Math.abs(s.d - 0.9) > 1e-6 ? '$\\delta$ is not $0.9$.' : thinness(s.l) <= 0.9 || 'the triangle is not thin.'),
      why: 'Even huge triangles are thin. In the flat plane the distance for the side $8$ would be $3.46$.',
      hint: 'Only make the triangle larger.',
    },
    {
      goal: 'Find a triangle that is not $0.9$-thin.',
      impossible: true,
      check: (s) => `this one has the distance $${thinness(s.l).toFixed(2)}$.`,
      why: 'The distance tends to $\\log(1+\\sqrt2)\\approx0.88$ and never exceeds it. This bound holds for all triangles of the hyperbolic plane.',
    },
  ],
  net: [
    {
      goal: 'With $8$ points, cover the circle with the smallest $\\varepsilon$ of the slider that is enough.',
      check: (s) => (s.n !== 8 ? 'there are not $8$ points.' : !covers(s) ? 'the discs leave gaps.' : covers({ ...s, e: s.e - 0.05 }) ? 'a smaller $\\varepsilon$ is enough.' : true),
      why: 'The worst points of the circle lie in the middle between two neighbours. Their distance is $2\\sin\\tfrac{\\pi}{16}\\approx0.39$.',
      hint: 'Compare $\\varepsilon$ with the largest distance.',
    },
    {
      goal: 'Cover the circle with $\\varepsilon=0.1$.',
      check: (s) => (Math.abs(s.e - 0.1) > 1e-6 ? '$\\varepsilon$ is not $0.1$.' : covers(s) || 'the discs leave gaps.'),
      why: 'One needs $32$ points. These points are a good copy of the circle: from a distance nobody sees a difference.',
      hint: 'Take many points.',
    },
    {
      goal: 'Cover the circle with $5$ points and $\\varepsilon=0.5$.',
      impossible: true,
      check: (s) => (s.n !== 5 ? 'there are not $5$ points.' : Math.abs(s.e - 0.5) > 1e-6 ? '$\\varepsilon$ is not $0.5$.' : 'the discs leave gaps.'),
      why: 'A disc of the radius $0.5$ around a point of the circle covers an arc of $58^\\circ$. Five such arcs give $290^\\circ$, wherever the points stand.',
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
  /** Several curves in one stroke. @param {string} id @param {number} c @param {V[][]} list @param {string} css */
  const pieces = (id, c, list, css) => strokes.push({ id, chart: c, css, d: list.map((zs) => zs.map((z, i) => { const p = px(c, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')).join('') });
  const flat = 'stroke:var(--blue);stroke-width:2.2;stroke-dasharray:6 5', bold = 'stroke:var(--yellow);stroke-width:3;stroke-linejoin:round;stroke-linecap:round';
  /** @param {number} g @param {number} r @returns {V} */
  const polar = (g, r) => [r * Math.cos(g * RAD), r * Math.sin(g * RAD)];
  if (mode === 'triangle') {
    const drop = (/** @type {V[]} */ zs) => zs.map(([x, y]) => /** @type {V} */ ([x, 1.5 - y])), A = /** @type {V} */ ([0, 1.5]), one = drop(side(0, s.s)), two = drop(side(s.k, s.s));
    curve('flat', 0, [A, ...one, A], flat); curve('true', 0, [A, ...two, A], bold); dots('corners', 0, [A, two[0], two[60]], 'yellow', 10);
    mark('n-A', 'A', 'yellow', 0, [[0, 1.74]], true); mark('n-B', 'B', 'yellow', 0, [[two[0][0] - 0.27, two[0][1] - 0.12]], true); mark('n-C', 'C', 'yellow', 0, [[two[60][0] + 0.27, two[60][1] - 0.12]], true);
    const along = (/** @type {number} */ k) => range(60).map((t) => /** @type {V} */ ([t, third(k, s.s, t * s.s, corner(k, s.s))]));
    curve('flat-line', 1, along(0), flat, false); curve('true-line', 1, along(s.k), bold, false);
  } else if (mode === 'cone') {
    const g = gap(s), A = polar(0, 1), B = polar(g, 1), O = /** @type {V} */ ([0, 0]);
    strokes.push({ id: 'wedge', chart: 0, css: 'fill:color-mix(in srgb, var(--blue) 18%, transparent);stroke:var(--blue);stroke-width:1.6', d: `${[O, ...range(60).map((u) => polar(u * g, 1.12))].map((z, i) => { const p = px(0, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')}Z` });
    curve('path', 0, g >= 180 ? [A, O, B] : [A, B], bold); dots('tip', 0, [O], 'mute', 9); dots('ends', 0, g ? [A, B] : [A], 'yellow', 11);
    mark('n-A', g ? 'A' : 'A = B', 'yellow', 0, [[1, -0.25], [0.86, -0.27]], true); const q = polar(g + 11, 1); mark('n-B', g ? 'B' : '', 'yellow', 0, [q, polar(g + 14, 0.9)], true); mark('n-tip', 'tip', 'ink', 0, [polar(g / 2 + 180, 0.32), polar(g / 2 + 180, 0.42)], true);
    const top = range(180).map((u) => u * s.a);
    curve('distance', 1, top.map((x) => /** @type {V} */ ([x, chord(Math.min(x, s.a - x))])), 'stroke:var(--blue);stroke-width:2.4', false); dots('here', 1, [[placed(s), chord(g)]], 'yellow', 12);
  } else if (mode === 'thin') {
    const [p, q, r] = corners(s.l), low = arc(q, r), m = low[24], a = thinness(s.l);
    curve('edge', 0, range(120).map((u) => polar(360 * u, 1)), 'stroke:var(--mute);stroke-width:1.8', false); pieces('sides', 0, [arc(p, q), low, arc(r, p)], bold);
    // The nearest point of another side to the middle.
    let best = p, far = Infinity; for (const [u, v] of [[p, q], [r, p]]) for (const z of arc(u, v)) { const d = Math.hypot(z[0] - m[0], z[1] - m[1]) ** 2 / ((1 - z[0] ** 2 - z[1] ** 2) * (1 - m[0] ** 2 - m[1] ** 2)); if (d < far - 1e-12) { far = d; best = z; } }
    pieces('gap', 0, [arc(m, best)], 'stroke:var(--pink);stroke-width:2.6'); dots('middle', 0, [m], 'pink', 9);
    curve('flat-line', 1, [[0, 0], [2.2 / (Math.sqrt(3) / 4), 2.2]], flat, false); curve('true-line', 1, range(100).map((u) => /** @type {V} */ ([10 * u, u ? thinness(10 * u) : 0])), bold, false);
    curve('delta', 1, [[0, s.d], [10.3, s.d]], 'stroke:var(--green);stroke-width:2', false); dots('here', 1, [[s.l, a]], 'pink', 12);
  } else {
    const at = Array.from({ length: s.n }, (_, j) => 90 + (360 * j) / s.n), half = Math.min(180, reach(s.e) / RAD), step = 360 / s.n;
    pieces('discs', 0, at.map((g) => { const c = polar(g, 1); return range(48).map((u) => { const z = polar(360 * u, s.e); return /** @type {V} */ ([c[0] + z[0], c[1] + z[1]]); }); }), 'stroke:var(--blue);stroke-width:1.2');
    pieces('covered', 0, at.map((g) => range(24).map((u) => polar(g + (2 * u - 1) * Math.min(half, step / 2), 1))), 'stroke:var(--green);stroke-width:4');
    pieces('gaps', 0, covers(s) ? [] : at.map((g) => range(24).map((u) => polar(g + half + u * (step - 2 * half), 1))), 'stroke:var(--pink);stroke-width:4');
    dots('points', 0, at.map((g) => polar(g, 1)), 'yellow', 9);
  }
  const out = fig.finish();
  const c = out.charts[0]; c.spines = []; c.ticks = []; c.tickLabels = []; // a picture, not a plot: no axes
  return out;
}
