// ABOUTME: Small graphs in plane figures: components, distances, matrices, eigenvalues, and a drawn graph whose edges the reader changes.
// ABOUTME: Pure; used with the `fig` of js/figures/plane-scene.mjs record(). Vertices are 0, …, n − 1, an edge is a pair [i, j] with i < j.
// @ts-check

import { THICK, mid, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number]} Edge */

/** Vertices on a circle, the first one at the top, clockwise. @param {number} n @param {number} r @param {Pt} [c] @param {number} [turn] in turns @returns {Pt[]} */
export const round = (n, r, c = [0, 0], turn = 0) => Array.from({ length: n }, (_, i) => /** @type {Pt} */ ([c[0] + r * Math.sin(2 * Math.PI * (i / n + turn)), c[1] + r * Math.cos(2 * Math.PI * (i / n + turn))]));
/** The edges of a cycle through these vertices. @param {number[]} v @returns {Edge[]} */
export const cycle = (v) => v.map((x, i) => edge(x, v[(i + 1) % v.length]));
/** All edges between these vertices. @param {number[]} v @returns {Edge[]} */
export const complete = (v) => v.flatMap((x, i) => v.slice(i + 1).map((y) => edge(x, y)));
/** @param {number} i @param {number} j @returns {Edge} */
export const edge = (i, j) => (i < j ? [i, j] : [j, i]);
/** @param {Edge[]} E @param {number} i @param {number} j */
export const joined = (E, i, j) => E.some(([a, b]) => (a === i && b === j) || (a === j && b === i));
/** Adds the edge ij, or removes it. @param {Edge[]} E @param {number} i @param {number} j @returns {Edge[]} */
export const toggled = (E, i, j) => (joined(E, i, j) ? E.filter(([a, b]) => !((a === i && b === j) || (a === j && b === i))) : [...E, edge(i, j)]);
/** @param {number} n @param {Edge[]} E */
export const neighbours = (n, E) => { const N = /** @type {number[][]} */ (Array.from({ length: n }, () => [])); for (const [i, j] of E) { N[i].push(j); N[j].push(i); } return N.map((v) => v.sort((a, b) => a - b)); };
/** @param {number} n @param {Edge[]} E */
export const degrees = (n, E) => neighbours(n, E).map((v) => v.length);
/** The distance of each vertex from s, Infinity if there is no path. @param {number} n @param {Edge[]} E @param {number} s */
export function distances(n, E, s) {
  const N = neighbours(n, E), d = Array(n).fill(Infinity), queue = [s]; d[s] = 0;
  for (const i of queue) for (const j of N[i]) if (d[j] === Infinity) { d[j] = d[i] + 1; queue.push(j); }
  return d;
}
/** The number of the component of each vertex. @param {number} n @param {Edge[]} E */
export function components(n, E) {
  const c = Array(n).fill(-1); let k = 0;
  for (let i = 0; i < n; i++) if (c[i] < 0) { distances(n, E, i).forEach((d, j) => { if (d < Infinity) c[j] = k; }); k++; }
  return c;
}
/** The number of components. @param {number} n @param {Edge[]} E */
export const pieces = (n, E) => Math.max(...components(n, E)) + 1;
/** The two sides of a bipartite graph as 0 and 1 for each vertex, or null. @param {number} n @param {Edge[]} E */
export function sides(n, E) {
  const s = Array(n).fill(-1);
  for (let i = 0; i < n; i++) if (s[i] < 0) distances(n, E, i).forEach((d, j) => { if (d < Infinity) s[j] = d % 2; });
  return E.every(([i, j]) => s[i] !== s[j]) ? s : null;
}
/** The number of edges between a set of vertices and the rest. @param {Edge[]} E @param {(i: number) => boolean} inside */
export const boundary = (E, inside) => E.filter(([i, j]) => inside(i) !== inside(j)).length;

/** D − A, or with `normal` the matrix I − D^{−1/2} A D^{−1/2} (0 in the row of a vertex without edges). @param {number} n @param {Edge[]} E @param {boolean} [normal] */
export function laplacian(n, E, normal = false) {
  const d = degrees(n, E), M = d.map((x, i) => d.map((_, j) => (i === j ? (normal ? +(x > 0) : x) : 0)));
  for (const [i, j] of E) M[i][j] = M[j][i] = normal ? -1 / Math.sqrt(d[i] * d[j]) : -1;
  return M;
}
/** Eigenvalues of a symmetric matrix in increasing order, with orthonormal eigenvectors (Jacobi's method). @param {number[][]} M */
export function eigen(M) {
  const n = M.length, A = M.map((r) => [...r]), V = M.map((_, i) => M.map((__, j) => +(i === j)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-14) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.hypot(th, 1)), c = 1 / Math.hypot(t, 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - s * y; A[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - s * y; A[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
  }
  const order = A.map((_, i) => i).sort((a, b) => A[a][a] - A[b][b]);
  return { values: order.map((i) => { const x = A[i][i]; return Math.abs(x) < 1e-9 ? 0 : x; }), vectors: order.map((i) => { const v = V.map((r) => r[i]), big = v.reduce((m, x) => (Math.abs(x) > Math.abs(m) + 1e-9 ? x : m), 0); return big < 0 ? v.map((x) => -x) : v; }) };
}

/**
 * Draws a graph: lines, then the vertices with a text in each; with `tap` the reader can tap a vertex.
 * @param {any} P the plane @param {Pt[]} at @param {Edge[]} E
 * @param {{ s?: (i: number) => string, color?: (i: number) => string, r?: number | ((i: number) => number), pick?: number, line?: (e: Edge) => { color?: string, width?: number, dash?: string } | null, tap?: (i: number) => void, on?: (i: number) => boolean | null, reach?: number, say?: (i: number) => string }} [o]
 */
export function drawGraph(P, at, E, { s = (i) => String(i + 1), color = () => 'blue', r = 13, pick = -1, line = () => null, tap, on = () => null, reach = 0.42, say = (i) => `vertex ${i + 1}` } = {}) {
  for (const e of E) { const { color: c = 'mute', width = 2, dash } = line(e) ?? {}; P.path([at[e[0]], at[e[1]]], { stroke: paint(c), 'stroke-width': width, ...(dash ? { 'stroke-dasharray': dash } : {}) }); }
  at.forEach((z, i) => {
    const c = color(i), size = typeof r === 'number' ? r : r(i); P.dot(z, size, 'var(--panel)'); P.dot(z, size, wash(c, 22), { stroke: paint(i === pick ? 'yellow' : c), 'stroke-width': i === pick ? 4 : 2 });
    const t = s(i); if (t) P.text(z, t, { ...THICK, 'font-size': 14 }, 0, 5);
    if (tap) P.tap(`v${i}`, say(i), on(i), circle(z, reach, 16), () => tap(i));
  });
}
/** Two taps change an edge: a first vertex, then the other end. `change` runs after each tap. @param {() => Edge[]} get @param {(E: Edge[]) => void} set @param {() => void} change */
export function edgeTaps(get, set, change) {
  const o = { pick: -1, tap: (/** @type {number} */ i) => { if (o.pick < 0) o.pick = i; else { if (o.pick !== i) set(toggled(get(), o.pick, i)); o.pick = -1; } change(); }, get note() { return o.pick < 0 ? 'tap two vertices to add or remove their edge' : `vertex ${o.pick + 1}: now tap the other end`; } };
  return o;
}
/** Eigenvalues as dots on an axis from 0 to `max`; equal ones stand one above the other. @param {any} P @param {number[]} values @param {{ x: (v: number) => number, y: number, max: number, step?: number, color?: (v: number, i: number) => string, up?: number }} o */
export function spectrum(P, values, { x, y, max, step = 1, color = () => 'violet', up = 0.2 }) {
  P.path([[x(0), y], [x(max), y]], { stroke: paint('mute'), 'stroke-width': 1.5 });
  for (let v = 0; v <= max + 1e-9; v += step) { P.path([[x(v), y - 0.07], [x(v), y + 0.07]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.text([x(v), y], String(v), { 'font-size': 13, ...mid('mute') }, 0, 22); }
  values.forEach((v, i) => { const k = values.slice(0, i).filter((w) => Math.abs(w - v) < 0.02).length; P.dot([x(v), y + up * (0.7 + k)], 5, paint(color(v, i))); });
}
