// ABOUTME: Pure operations on the complex projective line for the Möbius figures: homogeneous points, the matrix
// ABOUTME: carrying one ordered triple to another, the cross-ratio, and the image of a line drawn stably at any size.
// @ts-check
//
// A point is a pair [X, Y] of complex numbers, not both zero, standing for
// X/Y, so infinity is [1, 0] and needs no special case. Every point returned
// is scaled to |X|² + |Y|² = 1; every matrix to largest entry of modulus 1.
//
// Tolerance: distances are chordal (0 for equal points, 1 for antipodal ones
// such as 0 and infinity), and points closer than EPS = 1e-12 count as equal.
// In a chart that is |z − w| < EPS (1 + |z|²), and a value beyond 1e12 is
// infinity. The figures keep typed coordinates to 1e6 or less, far inside
// that. Unit tests: scripts/test-projective-line.mjs.

/** @typedef {[number, number]} Cx  a complex number, [re, im] */
/** @typedef {[Cx, Cx]} P1  a point [X, Y] of the projective line */
/** @typedef {[[Cx, Cx], [Cx, Cx]]} Mat  a 2×2 complex matrix, by rows */

export const EPS = 1e-12;

/** @param {Cx} a @param {Cx} b @returns {Cx} */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
/** @param {Cx} a @param {Cx} b @returns {Cx} */
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
/** @param {Cx} a @param {Cx} b @returns {Cx} */
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
/** @param {Cx} a @returns {Cx} */
export const conj = (a) => [a[0], -a[1]];
/** @param {Cx} a @param {number} k @returns {Cx} */
export const scale = (a, k) => [a[0] * k, a[1] * k];
/** @param {Cx} a */
export const abs = (a) => Math.hypot(a[0], a[1]);

/** The point [X, Y], scaled. Throws on [0, 0], which is no point. @param {Cx} X @param {Cx} Y @returns {P1} */
export function point(X, Y) {
  const n = Math.hypot(X[0], X[1], Y[0], Y[1]);
  if (!(n > 0) || !Number.isFinite(n)) throw new RangeError('[0, 0] is not a point of the projective line');
  return [scale(X, 1 / n), scale(Y, 1 / n)];
}

/** @type {P1} */
export const INFINITY = [[1, 0], [0, 0]];
/** The point z/1. @param {number} re @param {number} [im] @returns {P1} */
export const finite = (re, im = 0) => point([re, im], [1, 0]);

/** The value X/Y, or null at infinity. @param {P1} p @returns {Cx | null} */
export function value([X, Y]) {
  const n = Y[0] * Y[0] + Y[1] * Y[1];
  if (Math.sqrt(n) <= EPS * Math.hypot(abs(X), Math.sqrt(n))) return null;
  return scale(mul(X, conj(Y)), 1 / n);
}

/** X_p Y_q − Y_p X_q: zero exactly when p and q are the same point. @param {P1} p @param {P1} q @returns {Cx} */
export const bracket = (p, q) => sub(mul(p[0], q[1]), mul(p[1], q[0]));

/** Chordal distance, in [0, 1]. @param {P1} p @param {P1} q */
export const distance = (p, q) => abs(bracket(p, q));

/** The point on the unit sphere, [x, y, height]: 0 at the bottom, infinity at the top, |z| = 1 on the equator. @param {P1} p @returns {[number, number, number]} */
export function onSphere([X, Y]) {
  const a = X[0] ** 2 + X[1] ** 2, b = Y[0] ** 2 + Y[1] ** 2, c = mul(X, conj(Y));
  return [(2 * c[0]) / (a + b), (2 * c[1]) / (a + b), (a - b) / (a + b)];
}
/** The smallest distance between two points of a triple. @param {P1[]} t */
export const separation = ([a, b, c]) => Math.min(distance(a, b), distance(a, c), distance(b, c));

/** @param {Mat} m @returns {Mat} */
function normalized([[a, b], [c, d]]) {
  const k = 1 / Math.max(abs(a), abs(b), abs(c), abs(d));
  return [[scale(a, k), scale(b, k)], [scale(c, k), scale(d, k)]];
}

/** @param {Mat} m @returns {Cx} */
export const det = ([[a, b], [c, d]]) => sub(mul(a, d), mul(b, c));

/** The adjugate, which is the inverse up to a scalar. @param {Mat} m @returns {Mat} */
export const inverse = ([[a, b], [c, d]]) => normalized([[d, scale(b, -1)], [scale(c, -1), a]]);

/** m·n: n acts first. @param {Mat} m @param {Mat} n @returns {Mat} */
export function compose([[a, b], [c, d]], [[e, f], [g, h]]) {
  return normalized([
    [add(mul(a, e), mul(b, g)), add(mul(a, f), mul(b, h))],
    [add(mul(c, e), mul(d, g)), add(mul(c, f), mul(d, h))],
  ]);
}

/** @param {Mat} m @param {P1} p @returns {P1} */
export function apply([[a, b], [c, d]], [X, Y]) {
  return point(add(mul(a, X), mul(b, Y)), add(mul(c, X), mul(d, Y)));
}

/**
 * The matrix whose columns are multiples of p and q, chosen so that their sum
 * is a multiple of r: it carries infinity, 0, 1 to p, q, r.
 * @param {P1[]} t @returns {Mat}
 */
function basis([p, q, r]) {
  const s = bracket(r, q), t = bracket(p, r);
  return [[mul(p[0], s), mul(q[0], t)], [mul(p[1], s), mul(q[1], t)]];
}

/**
 * The one Möbius map carrying the ordered triple `from` to `to`, or null when
 * two points of either coincide and there is none.
 * @param {P1[]} from @param {P1[]} to @returns {Mat | null}
 */
export function mapOfTriples(from, to) {
  if (separation(from) < EPS || separation(to) < EPS) return null;
  return compose(normalized(basis(to)), inverse(normalized(basis(from))));
}

/**
 * [a, b; c, d] = (a − c)(b − d) / ((a − d)(b − c)), the convention of the
 * projective-plane page, as a point (it may be infinity). Null where both
 * products vanish, 0/0, which needs two of a, b, c to coincide or d to be both.
 * @param {P1} a @param {P1} b @param {P1} c @param {P1} d @returns {P1 | null}
 */
export function crossRatio(a, b, c, d) {
  const p = mul(bracket(a, c), bracket(b, d)), q = mul(bracket(a, d), bracket(b, c));
  return Math.max(abs(p), abs(q)) < EPS * EPS ? null : point(p, q);
}

/**
 * The d with [a, b; c, d] = ratio, for distinct a, b, c. The equation is
 * linear in d, so there is exactly one. It uses no map: the figure's verdict
 * on a guess comes from here, and the picture from mapOfTriples().
 * @param {P1} a @param {P1} b @param {P1} c @param {P1} ratio @returns {P1}
 */
export function fourthPoint(a, b, c, [P, Q]) {
  const u = mul(bracket(a, c), Q), v = mul(P, bracket(b, c));
  return point(sub(mul(u, b[0]), mul(v, a[0])), sub(mul(u, b[1]), mul(v, a[1])));
}

/**
 * A circle or line as the solutions of A|w|² + 2 Re(conj(B) w) + C = 0, with
 * A and C real; it is a line exactly when A = 0.
 * @typedef {{ A: number, B: Cx, C: number }} Circle
 */

/** The line through z with direction d. @param {Cx} z @param {Cx} d @returns {Circle} */
export function line(z, d) {
  const n = /** @type {Cx} */ ([-d[1], d[0]]);
  return { A: 0, B: n, C: -2 * (n[0] * z[0] + n[1] * z[1]) };
}

/**
 * The image of a circle or line under m: the Hermitian form of the circle,
 * pulled back along the inverse of m.
 * @param {Mat} m @param {Circle} circle @returns {Circle}
 */
export function imageCircle(m, { A, B, C }) {
  const [[a, b], [c, d]] = inverse(m);
  // With z = (a w + b)/(c w + d): A|aw+b|² + 2 Re(conj(B)(aw+b)conj(cw+d)) + C|cw+d|².
  const re = (/** @type {Cx} */ p, /** @type {Cx} */ q) => p[0] * q[0] + p[1] * q[1]; // Re(p conj q)
  const bb = conj(B);
  const A2 = A * abs(a) ** 2 + 2 * re(mul(bb, a), c) + C * abs(c) ** 2;
  const C2 = A * abs(b) ** 2 + 2 * re(mul(bb, b), d) + C * abs(d) ** 2;
  // The coefficient of w is conj(B2).
  const w = add(add(scale(mul(a, conj(b)), A), add(mul(mul(bb, a), conj(d)), conj(mul(mul(bb, b), conj(c))))), scale(mul(c, conj(d)), C));
  const k = 1 / Math.max(Math.abs(A2), Math.abs(C2), abs(w));
  return { A: A2 * k, B: scale(conj(w), k), C: C2 * k };
}

/**
 * The part of a circle or line within `reach` of `q`, as a polyline of points
 * in the chart, or null if it stays out. The curve is followed from its point
 * nearest q by its curvature, which passes through 0 as a circle opens into a
 * line, so a huge circle and a line are drawn by the same formula and neither
 * needs a centre or radius too large to represent.
 * @param {Circle} circle @param {Cx} q @param {number} reach @returns {Cx[] | null}
 */
export function arcNear({ A, B, C }, q, reach) {
  const b = add(B, scale(q, A)); // the same equation about q
  const c = A * (q[0] * q[0] + q[1] * q[1]) + 2 * (B[0] * q[0] + B[1] * q[1]) + C;
  const n = abs(b), root = Math.sqrt(Math.max(0, n * n - A * c));
  if (n + root === 0) return null;
  const e = /** @type {Cx} */ (n > 0 ? scale(b, 1 / n) : [1, 0]);
  const t = -c / (n + root), k = A / root; // offset of the nearest point along e; curvature, bending towards −e
  if (Math.abs(t) > reach) return null;
  /** @type {(s: number, bend: number) => Cx} */
  const at = (s, bend) => [q[0] + (t - bend) * e[0] - s * e[1], q[1] + (t - bend) * e[1] + s * e[0]];
  if (Math.abs(k) * reach >= 1) {
    const N = 96;
    return Array.from({ length: N + 1 }, (_, i) => { const o = (2 * Math.PI * i) / N; return at(Math.sin(o) / k, (1 - Math.cos(o)) / k); });
  }
  const N = 48;
  return Array.from({ length: N + 1 }, (_, i) => {
    const s = reach * ((2 * i) / N - 1);
    return at(s, (s * s * k) / (1 + Math.sqrt(1 - s * s * k * k)));
  });
}
