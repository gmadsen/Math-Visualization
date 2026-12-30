// ABOUTME: The modular group on the upper half-plane for the Möbius figures: S, T and their words, reduction to the
// ABOUTME: standard domain, its tiles, and q, E4, E6, Δ and j evaluated from their q-series at the point given.
// @ts-check
//
// Each value is summed at the point it is asked for. Nothing here uses a
// transformation law to move the point first, so that comparing a value at z
// with one at γz is a check and not a restatement.
//
// Numerical domain: Im z from 0.01 to 50. Terms are added until they fall
// below 1e-18, at most some 1,200 of them; relative error stays below about
// 1e-9 where the value is not close to a zero. Outside the range the
// functions return null: below it the series is too slow, and far above it j
// passes what a double can hold.
// No DOM and no library. Unit tests: scripts/test-mobius-modular.mjs.

import { add, mul, scale, sub } from './projective-line.mjs';

/** @typedef {[number, number]} Cx */
/** @typedef {[number, number, number, number]} Mat  whole numbers a, b, c, d with ad − bc = 1 */

/** @type {Mat} */ export const I = [1, 0, 0, 1];
/** @type {Mat} */ export const S = [0, -1, 1, 0];
/** @type {Mat} */ export const T = [1, 1, 0, 1];
/** @type {Mat} */ export const T_INV = [1, -1, 0, 1];
export const LOW = 0.01, HIGH = 50;

/** MN: N acts first. @param {Mat} m @param {Mat} n @returns {Mat} */
export const times = ([a, b, c, d], [e, f, g, h]) => /** @type {Mat} */ ([a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h].map((v) => v + 0));
/** The one of M and −M whose last row starts positive: they are the same map. @param {Mat} m @returns {Mat} */
export const canonical = (m) => (m[2] < 0 || (m[2] === 0 && m[3] < 0) ? /** @type {Mat} */ (m.map((v) => -v + 0)) : m);
/** cz + d. @param {Mat} m @param {Cx} z @returns {Cx} */
export const factor = ([, , c, d], [x, y]) => [c * x + d, c * y];
/** γz, for z off the real line. @param {Mat} m @param {Cx} z @returns {Cx} */
export function act([a, b, c, d], [x, y]) {
  const u = c * x + d, v = c * y, n = u * u + v * v;
  return [((a * x + b) * u + a * y * v) / n, y / n];
}
/** @param {Cx} z @param {number} k @returns {Cx} */
export function power(z, k) { /** @type {Cx} */ let out = [1, 0]; for (let i = 0; i < k; i++) out = mul(out, z); return out; }

const EDGE = 1e-9;
/**
 * Where z lies relative to the standard domain −½ ≤ Re z < ½, |z| ≥ 1, with
 * only the left half of the arc |z| = 1 counted: one point from every orbit.
 * @param {Cx} z @returns {'in' | 'right side' | 'right arc' | 'out'}
 */
export function standing([x, y]) {
  const n = x * x + y * y;
  if (Math.abs(x) > 0.5 + EDGE || n < 1 - EDGE) return 'out';
  if (x > 0.5 - EDGE) return 'right side';
  return n < 1 + EDGE && x > EDGE ? 'right arc' : 'in';
}
/**
 * The moves that carry z into the standard domain, first move first, and
 * where it ends: shift into the strip, invert if inside the circle, repeat.
 * @param {Cx} z @returns {{ moves: ('S' | 'T' | 't')[], end: Cx }}  `t` is T inverse
 */
export function reduction(z) {
  /** @type {('S' | 'T' | 't')[]} */
  const moves = [];
  let end = z;
  for (let guard = 0; guard < 200; guard++) {
    const n = Math.floor(end[0] + 0.5 + EDGE);
    for (let i = 0; i < Math.abs(n); i++) moves.push(n > 0 ? 't' : 'T');
    end = [end[0] - n, end[1]];
    if (standing(end) === 'in') return { moves, end };
    moves.push('S');
    end = act(S, end);
  }
  throw new Error('reduction did not end: is Im z > 0?');
}
export const MOVES = { S, T, t: T_INV };
/** The matrix of a list of moves, the first acting first. @param {('S' | 'T' | 't')[]} moves */
export const matrixOf = (moves) => moves.reduce((m, k) => times(MOVES[k], m), I);

/** The maps given by words of at most `letters` letters S, T, T⁻¹, each once. @param {number} letters @returns {Mat[]} */
export function wordsUpTo(letters) {
  const seen = new Map([[String(I), I]]);
  let last = [I];
  for (let k = 0; k < letters; k++) {
    /** @type {Mat[]} */
    const next = [];
    for (const m of last) for (const g of [S, T, T_INV]) {
      const n = canonical(times(m, g));
      if (!seen.has(String(n))) { seen.set(String(n), n); next.push(n); }
    }
    last = next;
  }
  return [...seen.values()];
}

/** exp(2πiz). @param {Cx} z @returns {Cx} */
export function nome([x, y]) { const r = Math.exp(-2 * Math.PI * y); return [r * Math.cos(2 * Math.PI * x), r * Math.sin(2 * Math.PI * x)]; }
const inRange = (/** @type {Cx} */ z) => z[1] >= LOW - 1e-12 && z[1] <= HIGH;
/** @param {Cx} a @param {Cx} b @returns {Cx} */
export const divide = (a, b) => { const n = b[0] ** 2 + b[1] ** 2; return scale(mul(a, [b[0], -b[1]]), 1 / n); };

// 1 + c Σ n^s qⁿ/(1 − qⁿ), which is 1 + c Σ σ_s(n) qⁿ.
/** @param {number} c @param {number} s @returns {(z: Cx) => Cx | null} */
const eisenstein = (c, s) => (z) => {
  if (!inRange(z)) return null;
  const q = nome(z), r = Math.hypot(...q);
  /** @type {Cx} */ let sum = [0, 0];
  /** @type {Cx} */ let qn = q;
  for (let n = 1; n < 3000 && n ** s * r ** n > 1e-18; n++) {
    sum = add(sum, scale(divide(qn, sub([1, 0], qn)), n ** s));
    qn = mul(qn, q);
  }
  return add([1, 0], scale(sum, c));
};
export const E4 = eisenstein(240, 3);
export const E6 = eisenstein(-504, 5);
/** q Π (1 − qⁿ)²⁴. @param {Cx} z @returns {Cx | null} */
export function delta(z) {
  if (!inRange(z)) return null;
  const q = nome(z), r = Math.hypot(...q);
  /** @type {Cx} */ let p = [1, 0];
  /** @type {Cx} */ let qn = q;
  for (let n = 1; n < 3000 && r ** n > 1e-18; n++) { p = mul(p, sub([1, 0], qn)); qn = mul(qn, q); }
  return mul(q, power(p, 24));
}
/** j = E4³/Δ. @param {Cx} z @returns {Cx | null} */
export function j(z) {
  const e = E4(z), d = delta(z);
  return e && d && divide(power(e, 3), d);
}
