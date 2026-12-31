// ABOUTME: The figures of the Riemannian geometry page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/riemannian-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, add, circle, div, mul, num, sub } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number, number]} V3 */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const DEG = Math.PI / 180;

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const dot3 = (/** @type {V3} */ a, /** @type {V3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {V3} a @param {V3} b @returns {V3} */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** v turned by the angle t about the unit vector n. @param {V3} v @param {V3} n @param {number} t @returns {V3} */
export function turned(v, n, t) { const c = Math.cos(t), s = Math.sin(t), x = cross(n, v), d = dot3(n, v) * (1 - c); return [v[0] * c + x[0] * s + n[0] * d, v[1] * c + x[1] * s + n[1] * d, v[2] * c + x[2] * s + n[2] * d]; }
/** The walk from the north pole N along the triangle N, A, B with the angle phi (degrees) at N, or N, B, A if back: the place and the arrow after each third of a step in 0…12 (four steps a side). The rotation that moves a point along a great circle carries tangent vectors in parallel. @param {number} phi @param {boolean} back @param {number} t @returns {{ at: V3, v: V3 }} */
export function carried(phi, back, t) {
  const lon = (/** @type {number} */ a) => /** @type {V3} */ ([Math.cos(a * DEG), Math.sin(a * DEG), 0]), first = back ? phi : 0, second = back ? 0 : phi, down = (/** @type {number} */ a) => /** @type {V3} */ ([-Math.sin(a * DEG), Math.cos(a * DEG), 0]), up = (/** @type {number} */ a) => /** @type {V3} */ ([Math.sin(a * DEG), -Math.cos(a * DEG), 0]);
  let at = /** @type {V3} */ ([0, 0, 1]), v = lon(0); const legs = /** @type {[V3, number][]} */ ([[down(first), 90 * DEG], [[0, 0, back ? -1 : 1], phi * DEG], [up(second), 90 * DEG]]);
  legs.forEach(([n, a], i) => { const part = Math.max(0, Math.min(1, t / 4 - i)) * a; at = turned(at, n, part); v = turned(v, n, part); });
  return { at, v };
}
/** The hyperbolic length of the straight segment from p to q in the upper half-plane. @param {Pt} p @param {Pt} q */
export function segment(p, q) { const e = abs(sub(p, q)); return Math.abs(p[1] - q[1]) < 1e-9 ? e / p[1] : (e * Math.log(q[1] / p[1])) / (q[1] - p[1]); }
/** The hyperbolic distance in the upper half-plane. @param {Pt} p @param {Pt} q */
export const apart = (p, q) => 2 * Math.asinh(abs(sub(p, q)) / (2 * Math.sqrt(p[1] * q[1])));
const conj = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], -z[1]]), times = (/** @type {number} */ k, /** @type {Pt} */ z) => /** @type {Pt} */ ([k * z[0], k * z[1]]);
/** The isometry of the surface of curvature k (metric 4|dz|²/(1 + k|z|²)²) that takes p to 0. @param {number} k @param {Pt} p @param {Pt} z @returns {Pt} */
export const home = (k, p, z) => div(sub(z, p), add([1, 0], times(k, mul(conj(p), z))));
/** The geodesic from p to q. @param {number} k @param {Pt} p @param {Pt} q @returns {Pt[]} */
export function path(k, p, q) { const w = home(k, p, q); return Array.from({ length: 41 }, (_, i) => home(k, times(-1, p), times(i / 40, w))); }
/** The angles of the triangle in degrees, and its area. @param {number} k @param {Pt[]} T */
export function triangle(k, T) {
  const angles = T.map((p, i) => { const u = home(k, p, T[(i + 1) % 3]), v = home(k, p, T[(i + 2) % 3]), m = mul(conj(u), v); return Math.abs(Math.atan2(m[1], m[0])) / DEG; });
  const m = mul(conj(home(k, T[0], T[1])), home(k, T[0], T[2]));
  return { angles, area: k ? (2 * Math.atan2(k * Math.abs(m[1]), 1 + k * m[0])) / k : 2 * Math.abs(m[1]) };
}
/** The distance of two neighbouring geodesics from one point, for each unit of the angle between them. @param {number} k @param {number} t */
export const spread = (k, t) => (k > 0 ? Math.sin(Math.sqrt(k) * t) / Math.sqrt(k) : k < 0 ? Math.sinh(Math.sqrt(-k) * t) / Math.sqrt(-k) : t);
/** The Ricci curvatures of three orthogonal directions and the scalar curvature from the curvatures of the planes 12, 13, 23. @param {number[]} K */
export const ricci = ([a, b, c]) => ({ ric: [a + b, a + c, b + c], scalar: 2 * (a + b + c) });
/** The hyperbolic area of the box with the corners a (below) and b (above). @param {Pt} a @param {Pt} b */
export const boxArea = (a, b) => (b[0] - a[0]) * (1 / a[1] - 1 / b[1]);

/** The part of the upper half-plane below the height 2.77, moved down by Y, with lines at the heights 1 and 2. @param {any} P @param {number} Y */
function heights(P, Y) {
  P.path(corners(-3, -Y, 6, 2.76), { close: 1, stroke: 'none', fill: 'var(--inset)' }); P.path([[-3, -Y], [3, -Y]], { stroke: paint('mute'), 'stroke-width': 2.5 });
  for (const y of [1, 2]) { P.path([[-3, y - Y], [3, y - Y]], { stroke: paint('line'), 'stroke-width': 1 }); P.text([-2.96, y - Y], `y = ${y}`, { ...START, 'font-size': 12, ...mid('mute') }, 2, -4); }
}

export const FIGURES = {
  // A vector carried around a triangle on the sphere.
  carry: {
    height: 300, last: 214,
    desc: 'A sphere with a triangle: one corner at the north pole N, two on the equator. An arrow is carried around the triangle. A dashed arrow shows its first position at N. At the end the arrow is turned by the angle at N.',
    draw(fig) {
      const P = fig.plane(150, 146, 112, 1.24, 1.24, true); let phi = 120, back = false; const change = () => { goals.update(); draw(); }, b = fig.choice('ca-p', () => phi, (/** @type {string} */ v) => { phi = +v; change(); }), c = fig.choice('ca-d', () => back, (/** @type {string} */ v) => { back = v === 'true'; change(); }), t = fig.control('ca-t', 6); t.addEventListener('input', change);
      const see = (/** @type {V3} */ p) => { const l = 45 * DEG, h = 32 * DEG, x = -Math.sin(l) * p[0] + Math.cos(l) * p[1], f = Math.cos(l) * p[0] + Math.sin(l) * p[1]; return /** @type {Pt} */ ([x, Math.cos(h) * p[2] - Math.sin(h) * f]); }, T = () => +t.value, turn = () => (T() < 12 ? null : back ? -phi : phi);
      const draws = (/** @type {{ at: V3, v: V3 }} */ s, /** @type {string} */ hue) => { const p = see(s.at), q = see([s.at[0] + 0.5 * s.v[0], s.at[1] + 0.5 * s.v[1], s.at[2] + 0.5 * s.v[2]]); arrow(P, p, sub(q, p), hue, undefined, 3.5); };
      function draw() {
        b(); c(); fig.clear(); P.path(circle([0, 0], 1), { close: 1, stroke: paint('mute'), 'stroke-width': 1.5, fill: wash('blue', 7) });
        const eq = Array.from({ length: 61 }, (_, i) => see([Math.cos((i * 3 - 45) * DEG), Math.sin((i * 3 - 45) * DEG), 0])); P.path(eq, { stroke: paint('line'), 'stroke-width': 1.5 });
        const way = (/** @type {number} */ m) => Array.from({ length: Math.round(m * 8) + 1 }, (_, i) => see(carried(phi, back, i / 8).at)); P.path(way(12), { close: 1, stroke: paint('mute'), 'stroke-width': 1.5, fill: wash('green', 14) }); if (T()) P.path(way(T()), { stroke: paint('green'), 'stroke-width': 3 });
        const o = see([0, 0, 1]), e = see([0.5, 0, 1]); P.path([o, e], { stroke: paint('mute'), 'stroke-width': 2.5, 'stroke-dasharray': '4 4' }); draws(carried(phi, back, T()), paint('yellow')); P.dot(see(carried(phi, back, T()).at), 6, paint('yellow')); P.text(o, 'N', THICK, 0, -23);
        const l = lines(fig, 312), w = turn(); l(52, `angle at N: ${phi}°`, BOLD); l(76, `area of the triangle: ${num(phi * DEG)}`, bold('green')); l(100, 'the sphere has the radius 1', START); l(142, w === null ? 'the walk is not finished' : 'the arrow is back at N', START); l(166, w === null ? 'the arrow does not turn on the way' : `it is turned by ${Math.abs(w)}°`, w === null ? START : bold('yellow')); if (w !== null) l(190, w > 0 ? 'counterclockwise' : 'clockwise', bold('yellow'));
      }
      const setup = () => { phi = 120; back = false; t.value = 6; }, end = () => T() < 12 && 'walk to the end.', now = () => `it is turned by $${phi}^\\circ$ ${back ? 'clockwise' : 'counterclockwise'}.`;
      const goals = fig.goals({
        state: () => [phi, back, T()],
        targets: [
          { goal: 'The arrow comes back to $N$, turned by $90^\\circ$ counterclockwise.', setup, check: () => end() || (phi === 90 && !back) || now(), hint: 'Change the angle at $N$, and walk to the end.', why: 'The triangle has three right angles and the area $\\frac\\pi2$. The arrow is turned by $\\frac\\pi2$, although it never turned on the way.' },
          { goal: 'The arrow comes back to $N$, turned by $60^\\circ$ clockwise.', setup, check: () => end() || (phi === 60 && back) || now(), hint: 'Walk in the other direction.', why: 'The turn is the area $\\frac\\pi3$ of the triangle. It has the sign of the direction in which we walk around it.' },
          { goal: 'The arrow comes back to $N$ and is not turned.', setup, impossible: true, check: () => end() || now(), why: 'The turn is equal to the area, and the area of such a triangle is between $0$ and $2\\pi$. In a plane the arrow would never be turned.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Paths in the upper half-plane.
  halfplane: {
    height: 300,
    desc: 'The upper half-plane with two points P and Q at the same small height, and a path that goes from P to a movable point M and on to Q. Faint circles have the same hyperbolic size everywhere. A path through larger heights can be shorter than the straight one.',
    draw(fig) {
      const Y = 1.35, P = fig.plane(290, 118, 80, 3, 1.42, true), s = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], z[1] - Y]), A = /** @type {Pt} */ ([-1.5, 0.5]), B = /** @type {Pt} */ ([1.5, 0.5]); let m = /** @type {Pt} */ ([0, 0.5]); const L = () => segment(A, m) + segment(m, B), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); heights(P, Y); for (const y of [0.25, 0.5, 1, 2]) for (let x = -2.75; x < 2.9; x += y) if (Math.abs(x) + 0.2 * y < 2.98) P.path(circle(s([x, y]), 0.2 * y, 40), { close: 1, stroke: paint('line'), 'stroke-width': 1 });
        const r = Math.sqrt(2.5), a0 = Math.asin(0.5 / r); if (L() < 4) P.path(Array.from({ length: 61 }, (_, i) => s([r * Math.cos(a0 + ((Math.PI - 2 * a0) * i) / 60), r * Math.sin(a0 + ((Math.PI - 2 * a0) * i) / 60)])), { stroke: paint('green'), 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        P.path([s(A), s(m), s(B)], { stroke: paint('blue'), 'stroke-width': 3 }); P.dot(s(A), 6, paint('ink')); P.dot(s(B), 6, paint('ink')); P.text(s(A), 'P', { ...THICK, class: 'halo' }, -16, 5); P.text(s(B), 'Q', { ...THICK, class: 'halo' }, 16, 5);
        P.drag('M', 'the point M', s(m), { step: 0.05, r: 9, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 2.5 && w[1] + Y >= 0.15 - 1e-9 && w[1] + Y <= 2.4 + 1e-9, say: () => `${num(m[0])}, height ${num(m[1])}` }, (/** @type {Pt} */ w) => { m = [w[0], +(w[1] + Y).toFixed(4)]; change(); });
        fig.write(290, 262, `length of the path: ${num(L())}`, { ...THICK, ...mid('blue') }); fig.write(290, 286, L() < 4 ? `green: the shortest path, length ${num(apart(A, B))}` : `height of M: ${num(m[1])}`, mid(L() < 4 ? 'green' : 'mute'));
      }
      const setup = () => { m = [0, 0.5]; }, now = () => `the length is $${num(L())}$.`;
      const goals = fig.goals({
        state: () => m,
        targets: [
          { goal: 'Find a path that is shorter than $4$.', setup, check: () => L() < 4 || now(), hint: 'Lengths are divided by the height $y$. Where is it cheap to walk?', why: 'The detour through larger heights is shorter than the straight path with the length $6$. The dashed path is an arc of a circle around a point of the axis $y=0$.' },
          { goal: 'Find a path that is longer than $10$.', setup, check: () => L() > 10 || now(), hint: 'Go close to the axis $y=0$.', why: 'Near the axis every step is long. A path that reaches the axis would have infinite length. So the axis does not belong to the space, and no walk of finite length arrives there.' },
          { goal: 'Find a path that is shorter than $3.6$.', setup, impossible: true, check: () => now(), why: 'The distance of $P$ and $Q$ is $2\\operatorname{arsinh}3\\approx3.64$. Every path is at least so long, with any number of corners.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Geodesics on a cylinder.
  cylinder: {
    height: 262,
    desc: 'A cylinder cut open and unrolled three times side by side. The point P is in the middle strip, and each strip has a copy of Q. The straight segments from P to the copies are geodesics from P to Q that wind around the cylinder differently.',
    draw(fig) {
      const T = 2 * Math.PI, P = fig.plane(290, 82, 28, 9.95, 2.93, true); let a = 60, h = 2, k = 0; const A = /** @type {Pt} */ ([0, -1.35]), change = () => { goals.update(); draw(); }, b = fig.choice('cy-k', () => k, (/** @type {string} */ v) => { k = +v; change(); }), Q = (/** @type {number} */ j) => /** @type {Pt} */ ([a * DEG + T * j, A[1] + h]), len = (/** @type {number} */ j) => Math.hypot(a * DEG + T * j, h), best = () => Math.min(len(-1), len(0), len(1)), two = () => Math.abs(a) === 180;
      function draw() {
        b(); fig.clear(); P.path(corners(-T / 2, -2.8, T, 5.6), { close: 1, stroke: 'none', fill: wash('blue', 12) }); for (const x of [-1.5, -0.5, 0.5, 1.5]) P.path([[T * x, -2.8], [T * x, 2.8]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        for (const j of [-1, 0, 1]) P.path([A, Q(j)], { stroke: paint(j === k ? 'yellow' : 'mute'), 'stroke-width': j === k ? 3 : 1.5 }); for (const j of [-1, 1]) P.dot(Q(j), 6, paint('green')); P.dot(A, 6, paint('ink')); P.text(A, 'P', { ...THICK, class: 'halo' }, 0, 18);
        P.drag('Q', 'the point Q', Q(0), { step: 0.01, r: 9, color: 'var(--green)', ok: () => true, say: () => `angle ${num(a)}°, height ${num(h)}`, by: (/** @type {Pt} */ d) => [0, 0, Math.max(-180, Math.min(180, a + 30 * d[0])), Math.max(0.5, Math.min(3, h + 0.5 * d[1]))] }, (/** @type {number[]} */ w) => { a = w[2] ?? Math.max(-180, Math.min(180, 30 * Math.round(w[0] / DEG / 30))); h = w[3] ?? Math.max(0.5, Math.min(3, Math.round(2 * (w[1] - A[1])) / 2)); change(); });
        fig.write(290, 184, `angle from P to Q: ${num(a)}°, height: ${num(h)}`); fig.write(290, 210, `length for k = ${num(k)}: ${num(len(k))}`, { ...THICK, ...mid('yellow') }); fig.write(290, 236, two() ? 'there are two shortest geodesics' : len(k) <= best() + 1e-9 ? 'this is the shortest one' : `the shortest one: ${num(best())}`, mid('green'));
      }
      const setup = () => { a = 60; h = 2; k = 0; };
      const goals = fig.goals({
        state: () => [a, h, k],
        targets: [
          { goal: 'Choose a geodesic from $P$ to $Q$ that is not the shortest path.', setup, check: () => len(k) > best() + 1e-9 || 'this one is the shortest path.', hint: 'Go around the cylinder.', why: 'On the unrolled cylinder it is straight, so it is a geodesic. But another geodesic arrives at the same point $Q$ on a shorter way.' },
          { goal: 'Move $Q$ so that there are two shortest geodesics.', setup, check: () => two() || 'there is only one.', hint: 'Going left and going right must be equally long.', why: '$Q$ is on the opposite side, at $180^\\circ$. Beyond such points a geodesic from $P$ is no longer the shortest path.' },
          { goal: 'Move $Q$ so that there is exactly one geodesic from $P$ to $Q$.', setup, impossible: true, check: () => 'there is one for $k=0$, one for $k=1$, and so on.', why: 'For each whole number $k$ the segment from $P$ to the copy number $k$ of $Q$ gives a geodesic. On the plane there would be only one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Triangles on the three surfaces of constant curvature.
  triangle: {
    height: 300,
    desc: 'A geodesic triangle with three movable corners in a disk. The disk is a map of a hemisphere, of a part of the plane, or of the whole hyperbolic plane. The map shows angles as they are. Beside it stand the three angles, their sum and the area.',
    draw(fig) {
      const P = fig.plane(148, 146, 118, 1.14, 1.14, true); let k = 0, T = /** @type {Pt[]} */ ([[-0.5, -0.35], [0.55, -0.3], [0.05, 0.6]]); const hues = ['yellow', 'green', 'violet'], M = () => triangle(k, T), sum = () => M().angles.reduce((x, y) => x + y, 0), change = () => { goals.update(); draw(); }, b = fig.choice('tr-k', () => k, (/** @type {string} */ v) => { k = +v; if (!fine(T)) T = START_T(); change(); });
      const START_T = () => /** @type {Pt[]} */ ([[-0.5, -0.35], [0.55, -0.3], [0.05, 0.6]]), fine = (/** @type {Pt[]} */ S) => S.every((p, i) => { const q = S[(i + 1) % 3]; return abs(p) <= (k < 0 ? 0.961 : 1.0001) && abs(sub(p, q)) > 0.09 && (k <= 0 || abs(add([1, 0], mul(conj(p), q))) > 0.12); });
      function draw() {
        b(); fig.clear(); P.path(circle([0, 0], 1), { close: 1, stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': k ? 'none' : '4 4', fill: wash('blue', 7) }); P.path(T.flatMap((p, i) => path(k, p, T[(i + 1) % 3])), { close: 1, stroke: paint('blue'), 'stroke-width': 3, fill: wash('blue', 18) });
        T.forEach((p, i) => P.drag('abc'[i], `the corner ${'ABC'[i]}`, p, { step: 0.05, r: 9, color: paint(hues[i]), ok: (/** @type {Pt} */ w) => fine(T.map((q, j) => (j === i ? w : q))) }, (/** @type {Pt} */ w) => { T = T.map((q, j) => (j === i ? w : q)); change(); }));
        const { angles, area } = M(), l = lines(fig, 312); l(36, k ? `curvature ${num(k)}` : 'curvature 0: the plane', BOLD); angles.forEach((v, i) => l(72 + 24 * i, `angle: ${num(v, 1)}°`, bold(hues[i]))); l(156, `sum: ${num(sum(), 1)}°`, BOLD); l(180, `sum − 180° = ${num(sum() - 180, 1)}°`, START); l(204, `in radians: ${num((sum() - 180) * DEG)}`, START); l(240, `area: ${num(area)}`, bold('blue'));
      }
      const setup = () => { k = 0; T = START_T(); }, need = (/** @type {number} */ c) => k !== c && `choose the curvature $${c}$.`;
      const goals = fig.goals({
        state: () => [k, T],
        targets: [
          { goal: 'Curvature $1$: find a triangle with the angle sum $270^\\circ$ or more.', setup, check: () => need(1) || sum() > 269.9 || `the sum is $${num(sum(), 1)}^\\circ$.`, hint: 'The centre is a pole, and the rim of the disk is the equator. Make a large triangle.', why: 'For example a pole and two points of the equator that are $90^\\circ$ apart. This is an eighth of the sphere, with the area $\\frac{4\\pi}8=\\frac\\pi2$.' },
          { goal: 'Curvature $-1$: find a triangle with an angle sum below $60^\\circ$.', setup, check: () => need(-1) || sum() < 60 || `the sum is $${num(sum(), 1)}^\\circ$.`, hint: 'Move all corners towards the rim.', why: 'The angles become small when the corners go far out. The missing part $\\pi-(\\alpha+\\beta+\\gamma)$ is the area.' },
          { goal: 'Curvature $-1$: find a triangle with an area larger than $\\pi$.', setup, impossible: true, check: () => need(-1) || `the area is $${num(M().area)}$.`, why: 'The area is $\\pi-(\\alpha+\\beta+\\gamma)$, and angles are positive. So every triangle has an area below $\\pi$, although its sides can be as long as we like.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How neighbouring geodesics spread.
  spread: {
    height: 300,
    desc: 'The graph of the distance of two neighbouring geodesics that start at one point, as a function of the length t of the walk. For positive curvature it returns to 0, for curvature 0 it is a line, for negative curvature it grows faster and faster.',
    draw(fig) {
      const C = chart(fig, 150, 142, 250, 250, [-0.15, 3.65], [-0.6, 3.8]); let k = 0; const change = () => { goals.update(); draw(); }, b = fig.choice('sp-k', () => k, (/** @type {string} */ v) => { k = +v; change(); }), inp = fig.control('sp-t', 10), out = fig.control('sp-t-v'), t = () => +inp.value / 10, y = () => spread(k, t()), meet = () => (k > 0 ? Math.PI / Math.sqrt(k) : Infinity); inp.addEventListener('input', change);
      function draw() {
        b(); out.textContent = `t = ${num(t())}`; fig.clear(); C.frame([1, 2, 3], [0, 1, 2, 3]); C.line([[0, 0], [3.5, 0]], { stroke: paint('mute'), 'stroke-width': 1.5 }); const pts = Array.from({ length: 141 }, (_, i) => /** @type {Pt} */ ([i / 40, spread(k, i / 40)])); C.line(pts.filter((p) => p[1] <= 3.55), { stroke: paint('blue'), 'stroke-width': 3 }); if (y() <= 3.55) C.dot([t(), y()], 7, paint('yellow')); if (meet() < 3.5) C.dot([meet(), 0], 6, paint('pink'));
        const l = lines(fig, 312); l(46, `curvature κ = ${num(k)}`, BOLD); l(70, `s″ = ${k ? `${k > 0 ? '−' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}s` : '0'}`, START); l(110, `s(${num(t())}) = ${num(y())}`, bold('yellow')); l(134, `in the plane: ${num(t())}`, START); l(174, meet() < Infinity ? 'the neighbours meet at' : 'the neighbours', bold(meet() < Infinity ? 'pink' : 'green')); l(198, meet() < Infinity ? `t = ${num(meet())}` : 'never meet again', bold(meet() < Infinity ? 'pink' : 'green'));
      }
      const setup = () => { k = 0; inp.value = 10; };
      const goals = fig.goals({
        state: () => [k, t()],
        targets: [
          { goal: 'Find a curvature for which the neighbours meet again before $t=2$.', setup, check: () => meet() < 2 || (meet() < Infinity ? `they meet at $t=${num(meet())}$.` : 'they do not meet again.'), hint: 'On a small sphere the way from pole to pole is short.', why: 'For $\\kappa=4$ this is the sphere of radius $\\frac12$. All geodesics from one pole meet at the other pole, after half of a great circle with the length $\\frac\\pi2$.' },
          { goal: 'Find a curvature and a $t\\le2$ with $s(t)\\gt3$.', setup, check: () => (t() > 2 ? '$t$ is larger than $2$.' : y() > 3 || `$s(${num(t())})=${num(y())}$.`), hint: 'In the plane $s(2)=2$. The geodesics must spread faster.', why: 'For $\\kappa=-1$ we have $s(t)=\\sinh t$, and $\\sinh2\\approx3.63$.' },
          { goal: 'Find a curvature $\\kappa\\le0$ for which the neighbours meet again.', setup, impossible: true, check: () => (k > 0 ? '$\\kappa$ is positive.' : 'they do not meet again.'), why: 'Here $s\'\'=-\\kappa s\\ge0$ as long as $s\\ge0$. So $s\'$ never falls below $s\'(0)=1$, and $s(t)\\ge t$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Ricci curvatures from three sectional curvatures.
  ricci: {
    height: 300,
    desc: 'A triangle whose corners are three orthogonal directions e1, e2, e3. The cell on each side holds the sectional curvature of the plane of two directions. At each corner stands the Ricci curvature, the sum of the two sides that meet there.',
    draw(fig) {
      const P = fig.plane(290, 124, 1, 250, 116, true), V = /** @type {Pt[]} */ ([[0, 74], [-150, -74], [150, -74]]), sides = [[0, 1], [0, 2], [1, 2]]; let K = [1, 1, 0]; const R = () => ricci(K), change = () => { goals.update(); draw(); }, same = (/** @type {number[]} */ v) => v.every((x) => x === v[0]);
      function draw() {
        fig.clear(); P.path(V, { close: 1, stroke: paint('mute'), 'stroke-width': 2 });
        sides.forEach(([i, j], n) => { const c = /** @type {Pt} */ ([(V[i][0] + V[j][0]) / 2, (V[i][1] + V[j][1]) / 2]), box = corners(c[0] - 24, c[1] - 19, 48, 38); P.path(box, { close: 1, stroke: paint(K[n] > 0 ? 'yellow' : K[n] ? 'blue' : 'mute'), 'stroke-width': 2.5, fill: 'var(--panel)' }); P.text(c, num(K[n]), THICK, 0, 5); P.tap(`k${n}`, `curvature of the plane of e${i + 1} and e${j + 1}, now ${K[n]}`, null, box, () => { K = K.map((v, m) => (m === n ? (v === 2 ? -1 : v + 1) : v)); change(); }); });
        const { ric, scalar } = R(); P.text(V[0], `Ric(e_1) = ${num(ric[0])}`, { ...THICK, ...mid('green') }, 0, -14); P.text(V[1], `Ric(e_2) = ${num(ric[1])}`, { ...THICK, ...mid('green') }, 0, 26); P.text(V[2], `Ric(e_3) = ${num(ric[2])}`, { ...THICK, ...mid('green') }, 0, 26);
        fig.write(290, 264, `scalar curvature: ${num(scalar)}`, THICK); fig.write(290, 288, same(ric) ? 'all three Ricci curvatures are equal' : 'the Ricci curvatures are different', mid(same(ric) ? 'green' : 'mute'));
      }
      const setup = () => { K = [1, 1, 0]; };
      const goals = fig.goals({
        state: () => K,
        targets: [
          { goal: 'Make $\\operatorname{Ric}(e_1)=0$, but keep both planes that contain $e_1$ curved.', setup, check: () => (!K[0] || !K[1] ? 'a plane with $e_1$ has the curvature $0$.' : R().ric[0] === 0 || `$\\operatorname{Ric}(e_1)=${R().ric[0]}$.`), hint: 'The two curvatures must cancel.', why: 'The Ricci curvature is a sum. It does not see curvatures of opposite sign that cancel.' },
          { goal: 'Make the scalar curvature $0$, with at least one Ricci curvature that is not $0$.', setup, check: () => (R().scalar ? `the scalar curvature is $${R().scalar}$.` : R().ric.some((v) => v) || 'all Ricci curvatures are $0$.'), hint: 'The three numbers in the cells must have the sum $0$.', why: 'The scalar curvature is the sum of the three Ricci curvatures, so it contains even less information.' },
          { goal: 'Make the three Ricci curvatures equal, but not the three numbers in the cells.', setup, impossible: true, check: () => (same(K) ? 'the three numbers are equal.' : 'the Ricci curvatures are different.'), why: '$\\operatorname{Ric}(e_1)=\\operatorname{Ric}(e_2)$ says $K_{12}+K_{13}=K_{12}+K_{23}$, so $K_{13}=K_{23}$. In the same way all three are equal. In dimension $4$ this argument fails.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Areas in the upper half-plane.
  area: {
    height: 300,
    desc: 'A rectangle in the upper half-plane with two movable corners. Its hyperbolic area is the width times the difference of 1 over the lower and 1 over the upper height. Rectangles near the axis have a large area.',
    draw(fig) {
      const Y = 1.35, P = fig.plane(290, 118, 80, 3, 1.42, true), s = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], z[1] - Y]); let a = /** @type {Pt} */ ([-1, 1]), b = /** @type {Pt} */ ([1, 2]); const w = () => b[0] - a[0], h = () => b[1] - a[1], S = () => boxArea(a, b), change = () => { goals.update(); draw(); }, near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6, ok = (/** @type {Pt} */ p, /** @type {Pt} */ q) => Math.abs(p[0]) <= 2.75 && Math.abs(q[0]) <= 2.75 && p[1] >= 0.249 && q[1] <= 2.51 && q[0] - p[0] >= 0.249 && q[1] - p[1] >= 0.249;
      function draw() {
        fig.clear(); heights(P, Y); P.path([s(a), s([b[0], a[1]]), s(b), s([a[0], b[1]])], { close: 1, stroke: paint('blue'), 'stroke-width': 2.5, fill: wash('blue', 22) });
        const at = (/** @type {Pt} */ v) => /** @type {Pt} */ ([v[0], +(v[1] + Y).toFixed(4)]); P.drag('a', 'the lower left corner', s(a), { step: [0.25, 0.05], r: 9, ok: () => true, say: () => `${num(a[0])}, height ${num(a[1])}`, by: (/** @type {Pt} */ d) => s([a[0] + 0.25 * d[0], a[1] + 0.25 * d[1]]) }, (/** @type {Pt} */ v) => { const p = at(v), q = /** @type {Pt} */ ([p[0], Math.round(4 * p[1]) / 4]); if (ok(q, b)) { a = q; change(); } }); P.drag('b', 'the upper right corner', s(b), { step: [0.25, 0.05], r: 9, ok: () => true, say: () => `${num(b[0])}, height ${num(b[1])}`, by: (/** @type {Pt} */ d) => s([b[0] + 0.25 * d[0], b[1] + 0.25 * d[1]]) }, (/** @type {Pt} */ v) => { const p = at(v), q = /** @type {Pt} */ ([p[0], Math.round(4 * p[1]) / 4]); if (ok(a, q)) { b = q; change(); } });
        fig.write(290, 262, `width ${num(w())}, heights from ${num(a[1])} to ${num(b[1])}`); fig.write(290, 286, `area: ${num(S(), 3)}, in the plane ${num(w() * h(), 3)}`, { ...THICK, ...mid('blue') });
      }
      const setup = () => { a = [-1, 1]; b = [1, 2]; }, now = () => `the area is $${num(S(), 3)}$.`;
      const goals = fig.goals({
        state: () => [a, b],
        targets: [
          { goal: 'Find a rectangle with the hyperbolic area $2$ that has a smaller area in the plane.', setup, check: () => (!near(S(), 2) ? now() : w() * h() < 2 || 'the area in the plane is not smaller.'), hint: 'Go down. The area is $w\\bigl(\\frac1{y_0}-\\frac1{y_1}\\bigr)$ for the width $w$ and the heights $y_0\\lt y_1$.', why: 'For example the width $1$ and the heights from $\\frac14$ to $\\frac12$: $4-2=2$. In the plane this is only $\\frac14$.' },
          { goal: 'Find a rectangle with a hyperbolic area below $\\frac12$ that has at least the area $1$ in the plane.', setup, check: () => (S() >= 0.5 - 1e-9 ? now() : w() * h() >= 1 - 1e-9 || 'the area in the plane is too small.'), hint: 'Go up.', why: 'At the height $y$ areas are divided by $y^2$. So a large rectangle high above the axis has a small hyperbolic area.' },
          { goal: 'Find a rectangle of width $1$ above the height $1$ with an area of $1$ or more.', setup, impossible: true, check: () => (!near(w(), 1) ? 'the width is not $1$.' : a[1] < 1 ? 'it goes below the height $1$.' : now()), why: 'The area is $\\frac1{y_0}-\\frac1{y_1}\\lt\\frac1{y_0}\\le1$. Even the infinite strip above the height $1$ has only the area $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
