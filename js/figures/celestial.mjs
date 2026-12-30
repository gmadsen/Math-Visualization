// ABOUTME: What a moving observer sees: a boost acting on light-like four-vectors, and the same boost as a complex matrix of
// ABOUTME: determinant 1 acting on the sky, a sphere of directions written as the complex numbers with infinity.
// @ts-check
//
// Conventions. n is the unit vector from the observer to the star, so the
// light itself travels along −n. A direction has the coordinate
// z = (n₁ + i n₂)/(1 − n₃): straight up is infinity. An observer who moves
// with rapidity η along u (speed β = tanh η) sees the star at the direction of
// k′, where k = (1, n) is boosted actively by +η along u. The light's own
// momentum (1, −n) is boosted by −η in the observer's coordinates; turning
// it round to look back at the star changes that sign.
// No DOM and no library. Unit tests: scripts/test-mobius-celestial.mjs.

import { onSphere, point } from './projective-line.mjs';

/** @typedef {import('./projective-line.mjs').P1} P1 */
/** @typedef {import('./projective-line.mjs').Mat} Mat */
/** @typedef {[number, number, number]} V3 */
/** Time first. @typedef {[number, number, number, number]} V4 */

export const dot = (/** @type {V3} */ a, /** @type {V3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The four-vector k boosted by η along the unit vector u. @param {V4} k @param {V3} u @param {number} eta @returns {V4} */
export function boosted([t, ...x], u, eta) {
  const along = dot(x, u), c = Math.cosh(eta), s = Math.sinh(eta), more = (c - 1) * along + s * t;
  return [c * t + s * along, x[0] + more * u[0], x[1] + more * u[1], x[2] + more * u[2]];
}
/** Where the star at n is seen, from the four-vector alone. @param {V3} n @param {V3} u @param {number} eta @returns {V3} */
export function seen(n, u, eta) {
  const [t, x, y, z] = boosted([1, ...n], u, eta);
  return [x / t, y / t, z / t];
}
/** The boost as a matrix of determinant 1, cosh(η/2) + sinh(η/2) u·σ. @param {V3} u @param {number} eta @returns {Mat} */
export function boostMatrix([x, y, z], eta) {
  const c = Math.cosh(eta / 2), s = Math.sinh(eta / 2);
  return [[[c + s * z, 0], [s * x, s * y]], [[s * x, -s * y], [c - s * z, 0]]];
}
/** The point of the projective line in the direction n. Of its two formulas, the one that does not cancel. @param {V3} n @returns {P1} */
export const inSky = ([x, y, z]) => (z > 0 ? point([1 + z, 0], [x, -y]) : point([x, y], [1 - z, 0]));
/** The direction of a point of the projective line. @param {P1} p @returns {V3} */
export const direction = onSphere;
/** Degrees between two directions. @param {V3} a @param {V3} b */
export const angle = (a, b) => (2 * Math.asin(Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2)) * 180) / Math.PI;
