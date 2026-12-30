// ABOUTME: What a Möbius map does when it is repeated: maps with chosen fixed points, the fixed points of any matrix and
// ABOUTME: how each scales the distances near it, the kind of map, orbits, and where an orbit goes.
// @ts-check
//
// Fixed points are the lines a matrix keeps, so they come from
// c z² + (d − a) z − b = 0 in the chart, with infinity, a double root and the
// identity handled apart. The kind of map is read from the factor at a fixed
// point, never from the trace: for complex matrices a real threshold on the
// trace says nothing.
//
// Tolerances, relative to the largest entry n: an entry or difference below
// EPS n counts as 0; a discriminant below 1e-12 n² is a double root (roots
// closer than about 1e-6). A size within 1e-9 of 1 is 1. No DOM and no
// library. Unit tests: scripts/test-mobius-dynamics.mjs.

import { EPS, INFINITY, abs, add, apply, conj, det, distance, mul, point, scale, sub } from './projective-line.mjs';

/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** @typedef {import('./projective-line.mjs').P1} P1 */
/** @typedef {import('./projective-line.mjs').Mat} Mat */
/** A fixed point and T′ there (in the chart 1/z at infinity). @typedef {{ at: P1, factor: Cx }} Fixed */
/** @typedef {'identity' | 'parabolic' | 'elliptic' | 'hyperbolic' | 'loxodromic'} Kind */

const UNIT = 1e-9;
/** @type {Cx} */
const ONE = [1, 0];

/** @param {Cx} a @param {Cx} b @returns {Cx} */
export const divide = (a, b) => scale(mul(a, conj(b)), 1 / (b[0] * b[0] + b[1] * b[1]));
/** A square root. @param {Cx} z @returns {Cx} */
function root(z) { const r = Math.sqrt(abs(z)), t = Math.atan2(z[1], z[0]) / 2; return [r * Math.cos(t), r * Math.sin(t)]; }

/** w ↦ kw, moved so that P takes the place of 0 and Q of infinity: H diag(k, 1) H⁻¹ with columns Q, P in H. @param {Cx} k @param {P1} P @param {P1} Q @returns {Mat} */
export function withFixed(k, P, Q) {
  const [p, r] = P, [q, s] = Q, sum = (/** @type {Cx} */ x, /** @type {Cx} */ y) => sub(mul(k, x), y);
  return [[sum(mul(q, r), mul(p, s)), scale(sum(mul(q, p), mul(p, q)), -1)], [sum(mul(s, r), mul(r, s)), scale(sum(mul(s, p), mul(r, q)), -1)]];
}
/** w ↦ w + 1, moved so that Q takes the place of infinity: 1 plus a matrix that kills the line Q and has only Q for its image. @param {P1} Q @returns {Mat} */
export function shiftFixing([X, Y]) {
  const n = abs(X), turn = n > EPS ? scale(conj(X), 1 / n) : ONE, x = mul(X, turn), y = mul(Y, turn);
  return [[sub(ONE, mul(x, y)), mul(x, x)], [scale(mul(y, y), -1), add(ONE, mul(x, y))]];
}

/** The fixed points, one or two of them, or 'all' for the identity. @param {Mat} m @returns {Fixed[] | 'all'} */
export function fixedPoints(m) {
  const [[a, b], [c, d]] = m, n = Math.max(abs(a), abs(b), abs(c), abs(d)), B = sub(d, a);
  /** @type {P1[]} */
  let at;
  if (abs(c) <= EPS * n) {
    // Infinity is fixed, and the equation left is linear.
    if (abs(B) > EPS * n) at = [point(b, B), INFINITY];
    else if (abs(b) <= EPS * n) return 'all';
    else at = [INFINITY];
  } else {
    const D = add(mul(B, B), scale(mul(b, c), 4));
    if (abs(D) <= 1e-12 * n * n) at = [point(scale(B, -0.5), c)];
    else {
      // The root of the sign that does not cancel, and the other from the product of the two.
      const s = root(D), q = scale(add(B, B[0] * s[0] + B[1] * s[1] >= 0 ? s : scale(s, -1)), -0.5);
      at = [point(q, c), point(scale(b, -1), q)];
    }
  }
  return at.map((p) => {
    // On the line p the matrix multiplies by e; the derivative there is det/e².
    const e = add(mul(conj(p[0]), add(mul(a, p[0]), mul(b, p[1]))), mul(conj(p[1]), add(mul(c, p[0]), mul(d, p[1]))));
    return { at: p, factor: at.length === 1 ? ONE : divide(det(m), mul(e, e)) };
  });
}

/** -1 attracting, 0 neutral, 1 repelling. @param {Cx} factor */
export const pull = (factor) => { const r = abs(factor); return Math.abs(r - 1) < UNIT ? 0 : r < 1 ? -1 : 1; };
/** Hyperbolic means a positive real factor, a stretch with no turn; loxodromic a stretch with one. @param {Mat} m @returns {Kind} */
export function kindOf(m) {
  const f = fixedPoints(m);
  if (f === 'all') return 'identity';
  if (f.length === 1) return 'parabolic';
  const k = f[0].factor;
  return pull(k) === 0 ? 'elliptic' : k[0] > 0 && Math.abs(k[1]) < UNIT * abs(k) ? 'hyperbolic' : 'loxodromic';
}

/** z, T(z), …, Tⁿ(z). @param {Mat} m @param {P1} z @param {number} n */
export function orbit(m, z, n) {
  const out = [z];
  while (out.length <= n) out.push(apply(m, out[out.length - 1]));
  return out;
}

/**
 * Where the orbit of z goes, from the fixed points and their factors alone:
 * no step is taken. A turn that has not closed after `most` steps is 'round'.
 * @param {Mat} m @param {P1} z @param {number} most
 * @returns {{ go: 'still' } | { go: 'back', steps: number } | { go: 'round' } | { go: 'to', at: P1 }}
 */
export function fate(m, z, most) {
  const f = fixedPoints(m);
  if (f === 'all' || f.some((p) => distance(p.at, z) < UNIT)) return { go: 'still' };
  if (f.length === 1) return { go: 'to', at: f[0].at };
  if (pull(f[0].factor) !== 0) return { go: 'to', at: (pull(f[0].factor) < 0 ? f[0] : f[1]).at };
  let k = f[0].factor;
  for (let steps = 1; steps <= most; steps++, k = mul(k, f[0].factor)) if (abs(sub(k, ONE)) < UNIT * steps) return { go: 'back', steps };
  return { go: 'round' };
}
