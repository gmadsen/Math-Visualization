// ABOUTME: The shadow-of-a-circle figure (mobius-transformations w-sphere) as data: a plane cuts the unit sphere in a circle,
// ABOUTME: and light from the north pole N casts it on the plane t = 0. Seen from the side, and as solid curves.
// @ts-check
//
// The cutting plane stands square to the side view, so its circle is given by
// the two points A and B where it crosses the great circle of that view. By
// turning the sphere about its axis every circle is one of these.
// The shadow is the plane section written as an equation in z: with
// n·X = d and X the sphere point over z, (n_t − d)|z|² + 2 n_x Re z − (n_t + d) = 0,
// a line exactly when the plane goes through N. The marked shadows are found
// apart from it, by the ray from N. No DOM and no library.
// Unit tests: scripts/test-mobius-circles.mjs.

import { num, tex } from './complex-text.mjs';
import { aroundPoint, boxAt, clipSegment, placeLabels } from './layout.mjs';
import { arcNear } from './projective-line.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** @typedef {import('./stage.mjs').V3} V3 */
/** Angles in whole degrees; 90 is N. `c`: how far round the circle C is, from A. @typedef {{ a: number, b: number, c: number }} State */

/** @type {State} */
export const START = { a: 200, b: 30, c: 90 };
export const POLE = 90, CATCH = 4, APART = 8, REACH = 2.2;
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
/** Degrees the camera opens at: round and up. */
export const VIEW = /** @type {[number, number]} */ ([-62, 28]);

const rad = (/** @type {number} */ d) => (d * Math.PI) / 180;
/** The place of an angle on the great circle of the side view, [x, t]; exact at the pole. @param {number} deg @returns {Pt} */
export const onCircle = (deg) => (deg === POLE ? [0, 1] : [Math.cos(rad(deg)), Math.sin(rad(deg))]);
/** The shadow of a sphere point: where the ray from N meets t = 0; null for N itself. @param {V3} p @returns {Cx | null} */
export const shadow = ([x, y, t]) => (1 - t < 1e-12 ? null : [x / (1 - t), y / (1 - t)]);
/** The sphere point over z. @param {Cx} z @returns {V3} */
export const over = ([x, y]) => { const n = x * x + y * y; return [(2 * x) / (n + 1), (2 * y) / (n + 1), (n - 1) / (n + 1)]; };

/** Whether the plane goes through N. @param {State} s */
export const isLine = (s) => s.a === POLE || s.b === POLE;
/** The point `deg` round the section from A. @param {State} s @param {number} deg @returns {V3} */
export function onSection(s, deg) {
  const A = onCircle(s.a), B = onCircle(s.b), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], e = [(A[0] - B[0]) / 2, (A[1] - B[1]) / 2];
  if (deg % 360 === 0) return [A[0], 0, A[1]];
  if (deg % 360 === 180) return [B[0], 0, B[1]];
  const c = Math.cos(rad(deg)), r = Math.hypot(...e);
  return [m[0] + c * e[0], r * Math.sin(rad(deg)), m[1] + c * e[1]];
}
/** The whole shadow, from the cutting plane's equation. @param {State} s @returns {import('./projective-line.mjs').Circle} */
export function shadowCircle(s) {
  const [ax, at] = onCircle(s.a), [bx, bt] = onCircle(s.b), n = Math.hypot(bx - ax, bt - at);
  const nx = (bt - at) / n, nt = (ax - bx) / n, d = nx * ax + nt * at;
  return { A: isLine(s) ? 0 : nt - d, B: [nx, 0], C: -(nt + d) };
}
/** The state with A or B at an angle, caught by N when close; the two stay apart, as one point is no circle. @param {State} s @param {'a' | 'b'} which @param {number} deg @returns {State} */
export function turned(s, which, deg) {
  let v = ((Math.round(deg) % 360) + 360) % 360;
  if (Math.abs(v - POLE) <= CATCH) v = POLE;
  const gap = Math.abs(v - s[which === 'a' ? 'b' : 'a']);
  return Math.min(gap, 360 - gap) < APART ? s : { ...s, [which]: v };
}

/** The state with the plane taken through N: its nearer end goes there, and the other gives way if they would be too close. @param {State} s @returns {State} */
export function throughN(s) {
  const off = (/** @type {number} */ v) => ((v - POLE + 540) % 360) - 180, [end, other] = Math.abs(off(s.a)) < Math.abs(off(s.b)) ? /** @type {const} */ (['a', 'b']) : /** @type {const} */ (['b', 'a']);
  const o = off(s[other]);
  return { ...s, [end]: POLE, [other]: Math.abs(o) < APART ? POLE + (o < 0 ? -APART : APART) : s[other] };
}

/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const { A, B, C } = shadowCircle(s), p = onSection(s, s.c), z = shadow(p);
  const what = A === 0
    ? `The circle goes through $N$. Its shadow is the line $\\operatorname{Re}z=${num(-C / (2 * B[0]), 2)}$, and $N$ has none: it stands for $z=\\infty$.`
    : `The circle misses $N$. Its shadow is the circle with centre $${num(-B[0] / A, 2)}$ and radius $${num(Math.sqrt(B[0] ** 2 - A * C) / Math.abs(A), 2)}$.`;
  return `${what}\n${z ? `The point $C$ casts its shadow at $z=${tex(z)}$.` : 'The point $C$ is at $N$: $z=\\infty$.'}`;
}

/** Back to front; A and B are the reader's to move. */
export const MARKS = [{ id: 'A1', face: 'diamond' }, { id: 'B1', face: 'diamond' }, { id: 'N' }, { id: 'A', name: 'A' }, { id: 'B', name: 'B' }];
/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [Math.ceil(t.length * px * 0.62), Math.ceil(px * 1.35)];

/**
 * The side view in a w×h px frame.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const TOP = 26, plot = { x: 2, y: TOP, w: w - 4, h: h - TOP - 4 };
  const u = Math.min(plot.w / (2 * REACH + 0.2), plot.h / 2.7), mid = /** @type {Pt} */ ([w / 2, plot.y + plot.h / 2]);
  /** @type {(p: Pt) => Pt} */
  const P = ([x, t]) => [mid[0] + u * x, mid[1] - u * t];
  const seg = (/** @type {[Pt, Pt] | null} */ l) => (l ? `M${l.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}` : '');
  const r = +u.toFixed(1), N = P([0, 1]), A = onCircle(s.a), B = onCircle(s.b);
  const base = /** @type {[Pt, Pt]} */ ([[plot.x, mid[1]], [plot.x + plot.w, mid[1]]]);
  const casts = [{ id: 'A1', text: 'A′', p: A }, { id: 'B1', text: 'B′', p: B }].map((c) => ({ ...c, z: shadow([c.p[0], 0, c.p[1]]) }));
  // From N through the point to the plane, or on to the point when it lies under the plane.
  const rays = casts.map(({ p, z }) => (z ? clipSegment(N, p[1] < 0 ? P(p) : P([z[0], 0]), plot) : null));
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'ground', d: seg(base), css: 'stroke:var(--green);stroke-width:2', chart: 0 },
    { id: 'ticks', d: [-2, -1, 0, 1, 2].map((x) => P([x, 0])).map(([x, y]) => seg([[x, y - 4], [x, y + 4]])).join(''), css: 'stroke:var(--green);stroke-width:1', chart: 0 },
    { id: 'sphere', d: `M${(mid[0] - r).toFixed(1)},${mid[1].toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`, css: 'stroke:var(--blue);stroke-width:1.5', chart: 0 },
    { id: 'rays', d: rays.map(seg).join(''), css: 'stroke:var(--pink);stroke-width:1.5;stroke-dasharray:5 4', chart: 0 },
    { id: 'chord', d: seg([P(A), P(B)]), css: 'stroke:var(--yellow);stroke-width:3', chart: 0 },
  ];
  const inside = (/** @type {Pt} */ p) => p[0] >= plot.x + 4 && p[0] <= plot.x + plot.w - 4;
  const all = [
    ...casts.filter((c) => c.z && inside(P([c.z[0], 0]))).map((c) => ({ id: c.id, text: c.text, p: P([/** @type {Cx} */ (c.z)[0], 0]), color: 'green' })),
    ...(isLine(s) ? [] : [{ id: 'N', text: 'N', p: N, color: 'blue' }]),
    { id: 'A', text: s.a === POLE ? 'A = N' : 'A', p: P(A), color: 'yellow' }, { id: 'B', text: s.b === POLE ? 'B = N' : 'B', p: P(B), color: 'yellow' },
  ];
  const rim = Array.from({ length: 36 }, (_, i) => /** @type {[Pt, Pt]} */ ([P(onCircle(10 * i)), P(onCircle(10 * i + 10))]));
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h }, lines: [...rays.filter((l) => l !== null), [P(A), P(B)], base, ...rim],
    boxes: [boxAt(w / 2, TOP / 2 - 1, w, TOP - 4), ...all.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2))],
    labels: all.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.p, RADIUS, lw, lh) }; }),
  });
  return {
    w, h, charts: [{ plot, spines: [], ticks: [], tickLabels: [] }], strokes,
    dots: all.map(({ id, p, color }) => ({ id, p, color })), labels: all.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] })),
    captions: [{ id: 'side', text: 'from the side', left: 4, cy: TOP / 2 }, { id: 'far', text: casts.some((c) => c.z && !inside(P([c.z[0], 0]))) ? 'a shadow is outside' : '', right: 4, cy: TOP / 2 }],
    mid, u,
  };
}
/** The angle under a pixel, seen from the middle of the sphere. @param {ReturnType<typeof scene>} sc @param {Pt} px */
export const angleAt = ({ mid }, [x, y]) => (Math.atan2(mid[1] - y, x - mid[0]) * 180) / Math.PI;

/** The same in space. @param {State} s @returns {import('./stage.mjs').Solid} */
export function solid(s) {
  const R = REACH, flat = (/** @type {Cx} */ [x, y]) => /** @type {V3} */ ([x, y, 0]), N = /** @type {V3} */ ([0, 0, 1]);
  const inside = (/** @type {Cx} */ [x, y]) => Math.abs(x) <= R + 1e-9 && Math.abs(y) <= R + 1e-9;
  /** The pieces of the shadow on the square of ground drawn. @type {Cx[][]} */
  const pieces = [[]];
  const arc = arcNear(shadowCircle(s), [0, 0], R * Math.SQRT2) ?? [];
  arc.forEach((z, i) => {
    const last = pieces[pieces.length - 1], before = arc[i - 1];
    if (inside(z)) { if (!last.length && before) last.push(edge(z, before, R)); last.push(z); } else if (last.length) { last.push(edge(last[last.length - 1], z, R)); pieces.push([]); }
  });
  const ring = Array.from({ length: 97 }, (_, i) => onSection(s, (i * 360) / 96));
  const A = onSection(s, 0), B = onSection(s, 180), C = onSection(s, s.c);
  const cast = [{ id: 'A', p: A }, { id: 'B', p: B }, { id: 'C', p: C }].map((c) => ({ ...c, z: shadow(c.p) }));
  // The cutting plane as a rectangle a little larger than its circle.
  const mid = [(A[0] + B[0]) / 2, (A[2] + B[2]) / 2], e = [(A[0] - B[0]) / 2, (A[2] - B[2]) / 2], r = Math.hypot(...e), g = 1 + 0.18 / r;
  const corner = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {V3} */ ([mid[0] + a * g * e[0], b * (r + 0.18), mid[1] + a * g * e[1]]);
  return {
    faces: [
      { id: 'ground', corners: [[-R, -R, 0], [R, -R, 0], [R, R, 0], [-R, R, 0]], color: 'green', opacity: 0.1 },
      { id: 'cut', corners: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], color: 'yellow', opacity: 0.16 },
    ],
    curves: [
      ...[[[-R, -R], [R, -R]], [[R, -R], [R, R]], [[R, R], [-R, R]], [[-R, R], [-R, -R]], [[-R, 0], [R, 0]], [[0, -R], [0, R]]].map(([p, q], i) => ({ id: `ground${i}`, points: [flat(/** @type {Cx} */ (p)), flat(/** @type {Cx} */ (q))], color: 'mute', width: 0.008 })),
      { id: 'ring', points: ring, color: 'yellow', width: 0.03 },
      ...pieces.filter((p) => p.length > 1).map((p, i) => ({ id: `shadow${i}`, points: p.map(flat), color: 'green', width: 0.03 })),
      ...cast.filter((c) => c.z).map((c) => {
        const z = /** @type {Cx} */ (c.z), far = c.p[2] < 0 ? c.p : flat(inside(z) ? z : edge([0, 0], z, R));
        // A ray whose foot is off the ground drawn stops above the edge it passes.
        const k = c.p[2] < 0 || inside(z) ? 1 : Math.min(1, Math.hypot(far[0], far[1]) / Math.hypot(...z));
        return { id: `ray${c.id}`, points: [N, k < 1 ? /** @type {V3} */ ([k * z[0], k * z[1], 1 - k]) : far], color: 'pink', width: 0.012 };
      }),
    ],
    dots: [
      ...cast.filter((c) => c.z && inside(c.z)).map((c) => ({ id: `${c.id}1`, p: flat(/** @type {Cx} */ (c.z)), color: 'green', text: `${c.id}′` })),
      ...cast.filter((c) => c.z).map((c) => ({ id: c.id, p: c.p, color: 'yellow', text: c.id })),
      { id: 'N', p: N, color: 'blue', text: 'N' },
    ],
  };
}
/** Where the segment from p, inside the square of half-side R, to q leaves it. @param {Cx} p @param {Cx} q @param {number} R @returns {Cx} */
function edge(p, q, R) {
  let k = 1;
  for (const i of /** @type {const} */ ([0, 1])) if (Math.abs(q[i]) > R) k = Math.min(k, (Math.sign(q[i]) * R - p[i]) / (q[i] - p[i]));
  return [p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])];
}
