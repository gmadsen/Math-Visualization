// ABOUTME: The figures of the topological data analysis page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/shape-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const mute = { ...START, fill: 'var(--mute)' }, small = { fill: 'var(--mute)', 'font-size': 13 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
const pen = (/** @type {string} */ c, w = 3, dash = '') => ({ stroke: paint(c), 'stroke-width': w, ...(dash ? { 'stroke-dasharray': dash } : {}) });
/** The marks of the x axis below a chart. @param {any} K @param {number[]} xs @param {number} y */
const under = (K, xs, y) => xs.forEach((x) => K.text([x, y], num(x), small, 0, 17));
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6;
const span = (/** @type {number} */ a, /** @type {number} */ b, n = 160) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/**
 * A point that the reader moves in the coordinates of a chart: `move` gets the place, rounded to the steps and kept in the box.
 * @param {any} C @param {{ xs: Pt, ys: Pt, w: number, h: number }} box of the chart @param {string} key @param {string} label @param {Pt} z
 * @param {{ sx?: number, sy?: number, x?: Pt, y?: Pt, color?: string, say: (z: Pt) => string }} o x and y: the range; leave one out to keep that coordinate @param {(z: Pt) => void} move
 */
function handle(C, { xs, ys, w, h }, key, label, z, { sx = 1, sy = 1, x, y, color = 'var(--yellow)', say }, move) {
  const fit = (/** @type {number} */ v, /** @type {Pt | undefined} */ r, /** @type {number} */ s, /** @type {number} */ old) => (r ? Math.max(r[0], Math.min(r[1], Math.round(v / s) * s)) + 0 : old);
  const to = (/** @type {Pt} */ v) => /** @type {Pt} */ ([fit(v[0], x, sx, z[0]), fit(v[1], y, sy, z[1])]);
  const back = (/** @type {Pt} */ p) => /** @type {Pt} */ ([xs[0] + (p[0] / w + 0.5) * (xs[1] - xs[0]), ys[0] + (p[1] / h + 0.5) * (ys[1] - ys[0])]);
  const set = (/** @type {Pt} */ v) => { const u = to(v); if (!near(u[0], z[0]) || !near(u[1], z[1])) move(u); };
  C.plane.drag(key, label, C.at(z), { step: 0.01, color, ok: () => true, say: () => say(z), by: (/** @type {Pt} */ d) => C.at(to([z[0] + sx * d[0], z[1] + sy * d[1]])) }, (/** @type {Pt} */ p) => set(back(p)));
}
/** A slider with its value beside it. @param {any} fig @param {string} id @param {number} start @param {(n: number) => string} say @param {() => void} change */
function slider(fig, id, start, say, change) {
  const s = fig.control(id, start), out = fig.control(`${id}-v`);
  s.addEventListener('input', change);
  return { get: () => +s.value, set: (/** @type {number} */ v) => { s.value = String(v); }, show: () => { out.textContent = say(+s.value); } };
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** @typedef {{ dim: number, b: number, d: number }} Bar a piece (dim 0) or a hole (dim 1), from b to d */
const far = (/** @type {Pt} */ p, /** @type {Pt} */ q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** Random numbers from the unit interval. @param {number} s */
function dice(s) { let x = s * 7919 + 13; const u = () => ((x = (x * 48271) % 2147483647) / 2147483647); for (let i = 0; i < 9; i++) u(); return u; }
/** The radius of the smallest disc around three points: at this radius the three discs have a common point. @param {Pt} p @param {Pt} q @param {Pt} r */
export function meet(p, q, r) {
  const [a, b, c] = [far(p, q), far(q, r), far(r, p)].sort((x, y) => x - y); if (a * a + b * b <= c * c) return c / 2;
  return (a * b * c) / (2 * Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])));
}
/** The points, edges and triangles over P with the radius at which each appears; a triangle comes with its last edge ('pairs') or when the three discs meet ('discs'). @param {Pt[]} P @param {string} rule @returns {{ v: number[], r: number }[]} */
export function growing(P, rule) {
  const out = P.map((_, i) => ({ v: [i], r: 0 })), n = P.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { out.push({ v: [i, j], r: far(P[i], P[j]) / 2 }); for (let k = j + 1; k < n; k++) out.push({ v: [i, j, k], r: rule === 'pairs' ? Math.max(far(P[i], P[j]), far(P[j], P[k]), far(P[i], P[k])) / 2 : meet(P[i], P[j], P[k]) }); }
  return out.sort((x, y) => x.r - y.r || x.v.length - y.v.length);
}
/** The bars of a growing complex, whose cells come in this order: the columns of the boundary matrix mod 2 are reduced from left to right. @param {{ v: number[], r: number }[]} K @returns {Bar[]} */
export function bars(K) {
  const place = new Map(K.map((s, i) => [s.v.join(), i])), low = /** @type {Map<number, number[]>} */ (new Map()), kills = /** @type {Map<number, number>} */ (new Map()), born = /** @type {number[]} */ ([]);
  K.forEach((s, j) => {
    let c = s.v.length < 2 ? [] : s.v.map((_, i) => /** @type {number} */ (place.get(s.v.filter((_, k) => k !== i).join()))).sort((a, b) => a - b);
    while (c.length && low.has(c[c.length - 1])) { const o = /** @type {number[]} */ (low.get(c[c.length - 1])); c = [...c.filter((x) => !o.includes(x)), ...o.filter((x) => !c.includes(x))].sort((a, b) => a - b); }
    if (c.length) { low.set(c[c.length - 1], c); kills.set(c[c.length - 1], j); } else born.push(j);
  });
  return born.filter((i) => K[i].v.length < 3).map((i) => ({ dim: K[i].v.length - 1, b: K[i].r, d: kills.has(i) ? K[/** @type {number} */ (kills.get(i))].r : Infinity }));
}
/** How many bars of a dimension contain r. @param {Bar[]} B @param {number} dim @param {number} r */
export const count = (B, dim, r) => B.filter((x) => x.dim === dim && x.b <= r + 1e-9 && x.d > r + 1e-9).length;
/** The bars that are not empty. @param {Bar[]} B @param {number} dim */
export const long = (B, dim) => B.filter((x) => x.dim === dim && x.d - x.b > 1e-9).sort((x, y) => y.d - y.b - (x.d - x.b));
/** The bottleneck distance: the smallest t such that the bars can be matched with ends that differ by at most t, where bars of length at most 2t may stay alone. @param {Bar[]} A @param {Bar[]} B */
export function apart(A, B) {
  const gap = (/** @type {Bar} */ x, /** @type {Bar} */ y) => (x.d === y.d ? Math.abs(x.b - y.b) : Math.max(Math.abs(x.b - y.b), Math.abs(x.d - y.d))), half = (/** @type {Bar} */ x) => (x.d - x.b) / 2;
  const fits = (/** @type {number} */ t) => {
    const cover = (/** @type {Bar[]} */ X, /** @type {Bar[]} */ Y) => { const mate = /** @type {Map<number, number>} */ (new Map()), go = (/** @type {number} */ i, /** @type {Set<number>} */ seen) => { for (let j = 0; j < Y.length; j++) if (!seen.has(j) && gap(X[i], Y[j]) <= t + 1e-9) { seen.add(j); if (!mate.has(j) || go(/** @type {number} */ (mate.get(j)), seen)) { mate.set(j, i); return true; } } return false; }; return X.every((x, i) => half(x) <= t + 1e-9 || go(i, new Set())); };
    return cover(A, B) && cover(B, A);
  };
  const T = [0, ...A.map(half), ...B.map(half), ...A.flatMap((x) => B.map((y) => gap(x, y)))].filter(Number.isFinite).sort((x, y) => x - y); let lo = 0, hi = T.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (fits(T[m])) hi = m; else lo = m + 1; } return T[lo];
}
/** The points of the first figure, a crooked ring. */
export const RING = /** @type {Pt[]} */ ([0, 58, 118, 178, 240, 300].map((a, i) => { const r = [2, 2.05, 1.95, 2.05, 2, 1.95][i], t = (a * Math.PI) / 180; return [5 + r * Math.cos(t), 4.8 + r * Math.sin(t)]; }));
/** A ring with a hole: six points, twelve edges, six triangles. */
export const NET = { at: /** @type {Record<string, Pt>} */ ({ A: [5, 8.9], B: [9.3, 1], C: [0.7, 1], D: [5, 5.8], E: [6.8, 2.6], F: [3.2, 2.6] }), edges: ['AB', 'BC', 'AC', 'DE', 'EF', 'DF', 'AD', 'BE', 'CF', 'AE', 'BF', 'CD'], triangles: ['ADE', 'ABE', 'BEF', 'BCF', 'CDF', 'ACD'] };
const sides = (/** @type {string} */ t) => [t[0] + t[1], t[1] + t[2], t[0] + t[2]];
/** The points at which an odd number of the chosen edges ends. @param {string[]} E */
export const loose = (E) => [...'ABCDEF'].filter((v) => E.filter((e) => e.includes(v)).length % 2);
/** The set of triangles whose boundary is exactly this set of edges, or null. @param {string[]} E */
export function filled(E) { for (let m = 0; m < 64; m++) { const T = NET.triangles.filter((_, i) => (m >> i) & 1), c = NET.edges.filter((e) => T.filter((t) => sides(t).includes(e)).length % 2); if (c.length === E.length && c.every((e) => E.includes(e))) return T; } return null; }
/** The bars if the cells of a square are added in this order; the four corners are there at step 0. @param {string[]} S */
export const steps = (S) => bars([...'ABCD'].map((c) => ({ v: [c.charCodeAt(0) - 65], r: 0 })).concat(S.map((s, i) => ({ v: [...s].map((c) => c.charCodeAt(0) - 65), r: i + 1 }))));
/** Six points: a ring of five and one outside. */
export const CLOUD = /** @type {Pt[]} */ ([[5, 6.8], [3.6, 8.6], [1.4, 8], [1.4, 5.6], [3.6, 5], [8.4, 6.8]]);
/** The runs of filled cells in rows of four, as bars [first, last]. @param {string[]} rows @returns {Pt[]} */
export const runs = (rows) => rows.flatMap((r) => [...r.matchAll(/1+/g)].map((m) => /** @type {Pt} */ ([m.index + 1, m.index + m[0].length])));
/** The rank of the map from space i to space j for these runs. @param {Pt[]} R @param {number} i @param {number} j */
export const rank = (R, i, j) => R.filter(([a, b]) => a <= i && b >= j).length;
/** Points on a circle with a stick. */
export const LOLLY = /** @type {Pt[]} */ ((() => { const u = dice(5), j = () => (u() - 0.5) * 0.24; return [...Array.from({ length: 34 }, (_, i) => { const t = (i * 2 * Math.PI) / 34; return [3.6 + 2.5 * Math.cos(t) + j(), 5 + 2.5 * Math.sin(t) + j()]; }), ...Array.from({ length: 8 }, (_, i) => [6.55 + 0.4 * i + j(), 5 + j()])]; })());
/** What the Mapper graph looks at. @type {Record<string, (z: Pt) => number>} */
export const VIEW = { up: (z) => z[1], across: (z) => z[0], centre: (z) => far(z, [3.6, 5]) };
/** The Mapper graph: n intervals of the same length, neighbours share the part p of their length; the points over an interval fall into groups with steps of at most `link`. @param {Pt[]} P @param {(z: Pt) => number} f @param {number} n @param {number} p @param {number} link */
export function mapper(P, f, n, p, link) {
  const v = P.map(f), lo = Math.min(...v), hi = Math.max(...v), L = (hi - lo) / (n - (n - 1) * p), nodes = /** @type {number[][]} */ ([]), cuts = Array.from({ length: n }, (_, i) => /** @type {Pt} */ ([lo + i * L * (1 - p), lo + i * L * (1 - p) + L]));
  cuts.forEach(([a, b], i) => { const rest = new Set(P.map((_, k) => k).filter((k) => v[k] >= a - 1e-12 && (v[k] < b - 1e-12 || i === n - 1))); while (rest.size) { const s = /** @type {number} */ (rest.values().next().value), g = [s]; rest.delete(s); for (const k of g) for (const m of [...rest]) if (far(P[k], P[m]) <= link) { rest.delete(m); g.push(m); } nodes.push(g); } });
  const edges = /** @type {Pt[]} */ ([]); nodes.forEach((g, i) => nodes.forEach((h, j) => { if (i < j && g.some((k) => h.includes(k))) edges.push([i, j]); }));
  const root = nodes.map((_, i) => i), find = (/** @type {number} */ i) => { while (root[i] !== i) i = root[i]; return i; }; for (const [i, j] of edges) root[find(i)] = find(j); const pieces = nodes.filter((_, i) => find(i) === i).length;
  return { nodes, edges, pieces, loops: edges.length - nodes.length + pieces, cuts };
}
/** A ring of points and three points inside. */
export const DIRTY = /** @type {Pt[]} */ ((() => { const u = dice(8), j = () => (u() - 0.5) * 0.3; return [...[0, 27, 52, 77, 103, 129, 154, 172, 190, 206, 222, 240, 266, 291, 316, 338].map((a) => { const t = (a * Math.PI) / 180, r = 2.6 + j(); return [5 + r * Math.cos(t), 4.8 + r * Math.sin(t)]; }), [4.3, 5.3], [5.9, 5.1], [4.9, 3.9]]; })());
/** The points with at least k others within the distance 1.5. @param {Pt[]} P @param {number} k */
export const crowded = (P, k) => P.filter((p) => P.filter((q) => q !== p && far(p, q) <= 1.5).length >= k);

const BOX = { xs: /** @type {Pt} */ ([0, 10]), ys: /** @type {Pt} */ ([0, 9.6]), w: 250, h: 240 }, U = 25, SOLID = 'color-mix(in srgb, var(--blue) 26%, var(--inset))';
const many = (/** @type {number} */ n, /** @type {string} */ s) => `${n} ${s}${n === 1 ? '' : 's'}`, bar = (/** @type {Bar | undefined} */ b) => (b ? `${num(b.b, 2)} to ${num(b.d, 2)}` : 'none');
/** Discs of radius r, and the triangles, edges and points that are there at this radius. @param {any} C @param {Pt[]} P @param {{ v: number[], r: number }[]} K @param {number} r */
function cloud(C, P, K, r) {
  if (r) for (const p of P) C.dot(p, U * r, wash('violet', 17));
  const now = K.filter((s) => s.r <= r + 1e-9); for (const s of now) if (s.v.length === 3) C.plane.path(s.v.map((i) => C.at(P[i])), { close: 1, fill: SOLID, stroke: 'none' }); for (const s of now) if (s.v.length === 2) C.line(s.v.map((i) => P[i]), pen('blue', 2)); for (const p of P) C.dot(p, 4.5, paint('ink'));
}

/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Discs that grow.
  balls: {
    height: 300,
    desc: 'Six points in a crooked ring, each with a disc of the same radius. Two points are joined if their discs meet. A triangle is filled if its three discs have a common point, or, by the simpler rule, as soon as its three sides are there.',
    draw(fig) {
      const C = chart(fig, 150, 137, BOX.w, BOX.h, BOX.xs, BOX.ys), K = /** @type {Record<string, any>} */ ({ discs: growing(RING, 'discs'), pairs: growing(RING, 'pairs') }), B = /** @type {Record<string, Bar[]>} */ ({ discs: bars(K.discs), pairs: bars(K.pairs) }); let rule = 'discs'; const change = () => { goals.update(); draw(); }, s = slider(fig, 'ba-r', 5, (v) => num(v / 10), change), a = fig.choice('ba-k', () => rule, (/** @type {string} */ v) => { rule = v; change(); }), r = () => s.get() / 10, holes = (/** @type {string} */ k) => count(B[k], 1, r()), pieces = () => count(B.pairs, 0, r());
      function draw() {
        s.show(); a(); fig.clear(); C.frame([], []); cloud(C, RING, K[rule], r());
        const l = lines(fig, 312); l(46, `radius of the discs: ${num(r())}`, BOLD); l(84, many(pieces(), 'piece'), bold('blue')); l(118, 'holes if three discs must meet:', START); l(140, `${holes('discs')}`, bold('pink')); l(168, 'holes if three sides are enough:', START); l(190, `${holes('pairs')}`, bold('pink')); l(236, rule === 'discs' ? 'drawn: three discs must meet' : 'drawn: three sides are enough', mute);
      }
      const setup = () => { rule = 'discs'; s.set(5); };
      const goals = fig.goals({
        state: () => [rule, s.get()],
        targets: [
          { goal: 'Let the picture show the shape of the data: one piece with one hole, by both rules.', setup, check: () => (pieces() !== 1 ? `there are ${pieces()} pieces.` : (holes('discs') === 1 && holes('pairs') === 1) || 'the hole is not there by both rules.'), hint: 'Let the discs grow until each one meets its neighbours.', why: 'The six points alone have no hole. The hole appears when the discs close the ring, and it is there for a long range of radii.' },
          { goal: 'Find a radius at which the two rules disagree about the hole.', setup, check: () => holes('discs') !== holes('pairs') || 'both rules give the same number.', hint: 'Look at triangles whose corners lie far apart. Try large radii.', why: 'Any two of three discs can meet although the three have no common point. The simpler rule already fills the triangle then. So it closes the hole too early.' },
          { goal: 'Find a radius at which the simpler rule shows more holes than the other one.', setup, impossible: true, check: () => `the simpler rule shows ${holes('pairs')}, the other one ${holes('discs')}.`, why: 'Both rules give the same points and edges, and the simpler rule fills at least as many triangles. A triangle can only close holes, never open one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Chains of edges and their boundaries.
  cycles: {
    height: 300,
    desc: 'A large triangle ABC with a small triangular hole DEF. The ring between them is divided into six filled triangles. The reader chooses edges. Points at which an odd number of chosen edges ends are pink. If the chosen edges are the boundary of some triangles, these are green.',
    draw(fig) {
      const C = chart(fig, 150, 137, BOX.w, BOX.h, BOX.xs, BOX.ys), at = NET.at; let E = /** @type {string[]} */ ([]); const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); C.frame([], []); const odd = loose(E), T = E.length && !odd.length ? filled(E) : null;
        for (const t of NET.triangles) C.plane.path([...t].map((v) => C.at(at[v])), { close: 1, fill: T?.includes(t) ? 'color-mix(in srgb, var(--green) 34%, var(--inset))' : 'color-mix(in srgb, var(--blue) 14%, var(--inset))', stroke: 'none' });
        for (const e of NET.edges) C.line([at[e[0]], at[e[1]]], E.includes(e) ? pen('yellow', 5) : pen('mute', 1.5));
        for (const v of 'ABCDEF') { C.dot(at[v], 11, paint(odd.includes(v) ? 'pink' : 'mute')); C.dot(at[v], 9, 'var(--inset)'); C.text(at[v], v, { 'font-weight': 700, 'font-size': 13 }, 0, 4.5); }
        for (const e of NET.edges) { const p = C.at([(at[e[0]][0] + at[e[1]][0]) / 2, (at[e[0]][1] + at[e[1]][1]) / 2]); C.plane.tap(e, `edge ${e}${E.includes(e) ? ', chosen' : ''}`, E.includes(e), corners(p[0] - 16, p[1] - 16, 32, 32), () => { E = E.includes(e) ? E.filter((x) => x !== e) : [...E, e]; change(); }); }
        const l = lines(fig, 312); l(46, many(E.length, 'edge') + ' chosen', bold('yellow')); l(84, !E.length ? 'choose some edges' : odd.length ? `loose ends: ${odd.join(', ')}` : 'no loose ends: a cycle', bold(odd.length ? 'pink' : 'green')); if (E.length && !odd.length) { l(118, T ? 'boundary of the triangles' : 'not the boundary of triangles:', START); l(140, T ? T.join(', ') : 'it goes around the hole', T ? START : bold('pink')); } l(212, 'tap the middle of an edge', mute); l(236, 'DEF is empty', mute);
      }
      const setup = () => { E = []; };
      const goals = fig.goals({
        state: () => [...E].sort().join(),
        targets: [
          { goal: 'Choose edges without loose ends that are not the boundary of filled triangles.', setup, check: () => (!E.length ? 'no edge is chosen.' : loose(E).length ? 'there are loose ends.' : !filled(E) || 'this is the boundary of filled triangles.'), hint: 'Go once around the hole.', why: 'Such a cycle shows that there is a hole. All cycles around the hole count as the same one: two of them together are always the boundary of filled triangles.' },
          { goal: 'Choose exactly $4$ edges that are together the boundary of filled triangles.', setup, check: () => (E.length !== 4 ? `${E.length} edges are chosen.` : loose(E).length ? 'there are loose ends.' : !!filled(E) || 'this goes around the hole.'), hint: 'Take two neighbouring triangles. Which side do they share?', why: 'The common side counts twice, and twice is zero here. The four outer sides remain. This cycle does not show a hole, because it can be filled.' },
          { goal: 'Choose edges with exactly one loose end.', setup, impossible: true, check: () => `there ${loose(E).length === 1 ? 'is' : 'are'} ${loose(E).length}.`, why: 'Each edge has two ends. So the numbers of ends at all points add up to an even number. Then the number of points with an odd number of ends is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One cell after the other, and the bars.
  order: {
    height: 300,
    desc: 'A square with a diagonal. Its four corners are there from the start. The reader adds the five edges and the two triangles one after another. Below, a blue bar for each piece and a pink bar for each hole show the steps at which it is there.',
    draw(fig) {
      const C = chart(fig, 150, 137, BOX.w, BOX.h, BOX.xs, BOX.ys), at = /** @type {Record<string, Pt>} */ ({ A: [1, 9], B: [9, 9], C: [9, 4], D: [1, 4] }), ALL = ['AB', 'BC', 'CD', 'AD', 'AC', 'ABC', 'ACD'], where = /** @type {Record<string, Pt>} */ ({ AB: [5, 9], BC: [9, 6.5], CD: [5, 4], AD: [1, 6.5], AC: [5, 6.5], ABC: [6.9, 7.7], ACD: [3.1, 5.3] }); let S = /** @type {string[]} */ ([]), note = 'tap an edge or a triangle'; const change = () => { goals.update(); draw(); }, B = () => steps(S), holes = () => B().filter((x) => x.dim === 1), life = (/** @type {Bar} */ x) => Math.min(x.d, S.length) - x.b;
      fig.press('or-b', () => { note = S.length ? `${S[S.length - 1]} is taken back` : 'there is nothing to take back'; S = S.slice(0, -1); change(); });
      const X = (/** @type {number} */ t) => 0.7 + 1.15 * t;
      function draw() {
        fig.clear(); C.frame([], []); for (const t of S) if (t.length === 3) C.plane.path([...t].map((v) => C.at(at[v])), { close: 1, fill: SOLID, stroke: 'none' }); for (const e of ALL) if (e.length === 2) C.line([at[e[0]], at[e[1]]], S.includes(e) ? pen('blue', 4) : pen('mute', 1.5, '4 5')); for (const v of 'ABCD') { C.dot(at[v], 11, paint('ink')); C.dot(at[v], 9, 'var(--inset)'); C.text(at[v], v, { 'font-weight': 700, 'font-size': 13 }, 0, 4.5); }
        for (const c of ALL) { const i = S.indexOf(c), p = C.at(where[c]); C.dot(where[c], 9, i < 0 ? paint('mute') : paint(c.length === 2 ? 'blue' : 'green')); C.dot(where[c], 7.5, 'var(--inset)'); C.text(where[c], i < 0 ? '+' : `${i + 1}`, { 'font-size': 13, 'font-weight': 700 }, 0, 4.5); C.plane.tap(c, `${c.length === 2 ? 'edge' : 'triangle'} ${c}${i < 0 ? '' : `, step ${i + 1}`}`, i >= 0, corners(p[0] - 15, p[1] - 15, 30, 30), () => { if (i >= 0) note = `${c} is already there`; else if (c.length === 3 && ![c[0] + c[1], c[1] + c[2], c[0] + c[2]].every((e) => S.includes(e))) note = `${c} needs its three sides first`; else { S = [...S, c]; note = `${c} is added`; } change(); }); }
        const b = B(), row = b.filter((x) => !x.dim).concat(b.filter((x) => x.dim)); for (let t = 0; t <= 7; t++) C.line([[X(t), 0.35], [X(t), 3.1]], pen('line', 1)); row.forEach((x, i) => { const y = 2.9 - 0.47 * i; C.line([[X(x.b), y], [X(Math.min(x.d, S.length)) + (x.d === Infinity ? 0.25 : 0), y]], pen(x.dim ? 'pink' : 'blue', 6)); });
        const n = S.length, l = lines(fig, 312), last = S[n - 1]; l(46, `step ${n}`, BOLD); l(70, note, START); l(108, many(count(b, 0, n), 'piece'), bold('blue')); l(132, many(count(b, 1, n), 'hole'), bold('pink')); if (last) l(166, last.length === 3 ? 'the last step filled a hole' : b.some((x) => x.dim && x.b === n) ? 'the last step made a hole' : 'the last step joined two pieces', START); l(212, 'blue bars: pieces, pink bars: holes', mute); l(236, 'one line for each step from 0 to 7', mute);
      }
      const setup = () => { S = []; note = 'tap an edge or a triangle'; };
      const goals = fig.goals({
        state: () => S.join(),
        targets: [
          { goal: 'Make a hole that is filled again exactly $3$ steps after it appeared.', setup, check: () => holes().some((x) => x.d - x.b === 3) || (holes().length ? 'no hole has a bar of the length $3$.' : 'there is no hole yet.'), hint: 'Close one triangle of edges. Do two other steps before you fill it.', why: 'The bar begins at the step that closes the ring and ends at the step that fills it. The two steps between belong to other bars.' },
          { goal: 'Add all seven cells, and let each hole be filled in the very next step.', setup, check: () => (S.length < 7 ? `${S.length} of $7$ cells are there.` : holes().every((x) => x.d - x.b === 1) || 'one hole lives longer.'), hint: 'Fill each triangle as soon as its third side is there.', why: 'The result is the same filled square as in every other order. But the bars are different: they describe the way, not only the end.' },
          { goal: 'Add at least four edges such that no hole appears at any step.', setup, impossible: true, check: () => { const e = S.filter((c) => c.length === 2).length; return e < 4 ? `there ${e === 1 ? 'is' : 'are'} only ${many(e, 'edge')}.` : 'a hole has appeared.'; }, why: 'Each edge either joins two pieces or closes a ring. There are four pieces at the start, so at most three edges can join pieces. The fourth one must close a ring.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Moved points, moved bars.
  move: {
    height: 300,
    desc: 'Five points in a ring and one point outside. The reader can move all six; grey rings show the old places. Below, the bars of the pieces and of the hole, for the old points in grey and for the moved points in colour.',
    draw(fig) {
      const C = chart(fig, 150, 137, BOX.w, BOX.h, BOX.xs, BOX.ys), old = bars(growing(CLOUD, 'pairs')); let P = CLOUD, B = old; const change = () => { B = bars(growing(P, 'pairs')); goals.update(); draw(); }, moved = () => Math.max(...P.map((p, i) => far(p, CLOUD[i]))), dim = (/** @type {Bar[]} */ X, /** @type {number} */ d) => X.filter((x) => x.dim === d), diff = () => Math.max(apart(dim(old, 0), dim(B, 0)), apart(dim(old, 1), dim(B, 1))), X = (/** @type {number} */ r) => 0.6 + 3.4 * Math.min(r, 2.7);
      function draw() {
        fig.clear(); C.frame([], []); C.line([[0, 3.75], [10, 3.75]], pen('line', 1)); for (const t of [0, 1, 2]) { C.line([[X(t), 0.75], [X(t), 3.6]], pen('line', 1)); C.text([X(t), 0], num(t), small, 0, -5); }
        CLOUD.forEach((p, i) => { if (far(p, P[i]) > 0.01) { C.line([p, P[i]], pen('mute', 1.5, '3 3')); C.dot(p, 6, paint('mute')); C.dot(p, 4.5, 'var(--inset)'); } });
        for (const [d, col, top, n] of /** @type {[number, string, number, number][]} */ ([[0, 'blue', 3.4, 5], [1, 'pink', 1.05, 1]])) { const f = (/** @type {Bar[]} */ Z) => long(dim(Z, d), d).filter((x) => x.d < 1e9), a = f(old), b = f(B); for (let i = 0; i < n; i++) { const y = top - 0.47 * i; if (a[i]) C.line([[X(a[i].b), y - 0.13], [X(a[i].d), y - 0.13]], pen('mute', 3)); if (b[i]) C.line([[X(b[i].b), y + 0.07], [X(b[i].d), y + 0.07]], pen(col, 4)); } }
        P.forEach((p, i) => handle(C, BOX, `p${i}`, `point ${i + 1}`, p, { sx: 0.2, sy: 0.2, x: [0.6, 9.4], y: [4.2, 9.2], say: (z) => `${num(z[0])}, ${num(z[1])}` }, (z) => { P = P.map((q, j) => (j === i ? /** @type {Pt} */ ([+z[0].toFixed(1), +z[1].toFixed(1)]) : q)); change(); }));
        const h = long(B, 1), l = lines(fig, 312); l(46, `farthest move of a point: ${num(moved(), 2)}`, bold('yellow')); l(70, `largest change of an end: ${num(diff(), 2)}`, bold('green')); l(108, `the hole before: ${bar(long(old, 1)[0])}`, mute); l(130, h.length ? `${h.length > 1 ? 'the longest hole' : 'the hole'} now: ${bar(h[0])}` : 'now there is no hole', bold('pink')); l(188, 'blue bars: pieces, pink bar: hole', mute); l(212, 'grey: before the points moved', mute); l(236, 'across: the radius of the discs', mute);
      }
      const setup = () => { P = CLOUD; B = old; };
      const goals = fig.goals({
        state: () => P.flat(),
        targets: [
          { goal: 'Make the hole disappear at all radii, but move no point farther than $0.8$.', setup, check: () => (moved() > 0.801 ? `a point has moved by $${num(moved(), 2)}$.` : !long(B, 1).length || 'there still is a hole.'), hint: 'The gap where the ring closes last must become wider, and the ring flatter. Move two neighbours apart.', why: 'The bar of the hole had a length of about $0.7$. If the points move by $0.8$, both ends may move by $0.8$, so a bar of this length is not safe. A bar longer than $1.6$ would have survived.' },
          { goal: 'Move a point by at least $2$, but let no end of a bar change by more than $0.1$.', setup, check: () => (moved() < 1.999 ? `the farthest move is $${num(moved(), 2)}$.` : diff() < 0.1001 || `an end has changed by $${num(diff(), 2)}$.`), hint: 'The point outside has only one neighbour that matters. Keep its distance from the ring.', why: 'Small moves give small changes, but not the other way round. Very different clouds can have the same bars.' },
          { goal: 'Let an end of a bar change by more than the farthest move of a point.', setup, impossible: true, check: () => `the farthest move is $${num(moved(), 2)}$, the largest change of an end $${num(diff(), 2)}$.`, why: 'If each point moves by at most $\\delta$, each distance changes by at most $2\\delta$, and half of it, the radius at which an edge appears, by at most $\\delta$. The theorem says that this also holds for the ends of the bars.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Spaces, maps and bars.
  cells: {
    height: 300,
    desc: 'Four spaces in a row, each with up to three basis vectors, drawn as dots in three rows. A map leads from each space to the next. It sends a dot to the next dot in the same row, or to zero if there is none. The reader sets the dots.',
    draw(fig) {
      const C = chart(fig, 150, 137, BOX.w, BOX.h, BOX.xs, BOX.ys), START0 = ['1100', '0000', '0000']; let R = START0; const change = () => { goals.update(); draw(); }, X = (/** @type {number} */ j) => 1.4 + 2.4 * j, Y = (/** @type {number} */ i) => 7.9 - 2.3 * i, dims = () => [1, 2, 3, 4].map((j) => rank(runs(R), j, j)), rk = (/** @type {number} */ i, /** @type {number} */ j) => rank(runs(R), i, j);
      function draw() {
        fig.clear(); C.frame([], []); for (let j = 0; j < 4; j++) { C.line([[X(j), 1.9], [X(j), 9.1]], { stroke: 'var(--line)', 'stroke-width': 30, 'stroke-linecap': 'round', opacity: 0.45 }); C.text([X(j), 0.6], `V${'₁₂₃₄'[j]}`, { 'font-weight': 700 }, 0, 4); }
        R.forEach((r, i) => [...r].forEach((c, j) => { if (c === '1' && r[j + 1] === '1') arrow(C.plane, /** @type {Pt} */ (C.at([X(j) + 0.5, Y(i)])), [1.35 * U, 0], paint('blue'), undefined, 3); }));
        R.forEach((r, i) => [...r].forEach((c, j) => { const z = /** @type {Pt} */ ([X(j), Y(i)]), p = C.at(z); C.dot(z, c === '1' ? 9 : 6, paint(c === '1' ? 'blue' : 'mute')); if (c !== '1') C.dot(z, 4.5, 'var(--inset)'); C.plane.tap(`c${i}${j}`, `row ${i + 1}, space ${j + 1}${c === '1' ? ', set' : ''}`, c === '1', corners(p[0] - 20, p[1] - 20, 40, 40), () => { R = R.map((q, k) => (k === i ? q.slice(0, j) + (c === '1' ? '0' : '1') + q.slice(j + 1) : q)); change(); }); }));
        const l = lines(fig, 312), b = runs(R); l(46, `dimensions: ${dims().join(', ')}`, bold('blue')); l(80, 'ranks of the maps', BOLD); l(104, `V₁ to V₂: ${rk(1, 2)},  V₂ to V₃: ${rk(2, 3)}`, START); l(126, `V₃ to V₄: ${rk(3, 4)},  V₁ to V₄: ${rk(1, 4)}`, START); l(160, b.length ? `bars: ${b.map(([x, y]) => `${x}–${y}`).slice(0, 5).join(', ')}` : 'no bars', bold('green')); if (b.length > 5) l(182, b.map(([x, y]) => `${x}–${y}`).slice(5).join(', '), bold('green')); l(236, 'tap a place to set or remove a dot', mute);
      }
      const setup = () => { R = START0; }, two = () => dims().join() === '1,2,2,1' || `the dimensions are $${dims().join(',\\,')}$.`;
      const goals = fig.goals({
        state: () => R.join(),
        targets: [
          { goal: 'Build spaces of the dimensions $1,2,2,1$ such that the map from $V_1$ to $V_4$ is zero.', setup, check: () => (two() !== true ? two() : rk(1, 4) === 0 || 'the map from $V_1$ to $V_4$ is not zero.'), hint: 'No row may be filled from the first space to the last one.', why: 'What was there at the beginning is gone at the end, and something new has come. Two shorter bars overlap.' },
          { goal: 'Build the same dimensions $1,2,2,1$, but such that the map from $V_1$ to $V_4$ has the rank $1$.', setup, check: () => (two() !== true ? two() : rk(1, 4) === 1 || 'the map from $V_1$ to $V_4$ is zero.'), hint: 'Fill one whole row.', why: 'The dimensions are the same as in goal 1, but now one feature lives all the time. So the number of holes at each step does not say everything. The maps between the steps say the rest.' },
          { goal: 'Let all four spaces have the dimension $1$, let each map to the next space be not zero, and let the map from $V_1$ to $V_4$ be zero.', setup, impossible: true, check: () => (dims().join() !== '1,1,1,1' ? `the dimensions are $${dims().join(',\\,')}$.` : rk(1, 2) && rk(2, 3) && rk(3, 4) ? 'the map from $V_1$ to $V_4$ is not zero.' : 'a map to the next space is zero.'), why: 'A map between spaces of dimension $1$ that is not zero can be undone. Three such maps one after another can be undone, too. So the whole map is not zero.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Mapper graph.
  mapper: {
    height: 300,
    desc: 'Points on a circle with a stick on its right side, and the Mapper graph on top of them. Each violet node stands for a group of points in one interval. Two nodes are joined if their groups share points.',
    draw(fig) {
      const C = chart(fig, 150, 137, BOX.w, BOX.h, BOX.xs, BOX.ys); let k = 'up'; const change = () => { goals.update(); draw(); }, a = fig.choice('mp-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = slider(fig, 'mp-n', 2, (v) => `${v}`, change), p = slider(fig, 'mp-p', 2, (v) => `${10 * v} %`, change), G = () => mapper(LOLLY, VIEW[k], n.get(), p.get() / 10, 1);
      function draw() {
        a(); n.show(); p.show(); fig.clear(); C.frame([], []); const g = G(), mean = (/** @type {number[]} */ q) => /** @type {Pt} */ ([0, 1].map((i) => q.reduce((s, j) => s + LOLLY[j][i], 0) / q.length));
        for (const z of LOLLY) C.dot(z, 3.2, paint('blue')); const m = g.nodes.map(mean); for (const [i, j] of g.edges) C.line([m[i], m[j]], pen('violet', 3)); g.nodes.forEach((q, i) => { const r = Math.min(13, 5 + 1.3 * Math.sqrt(q.length)); C.dot(m[i], r, paint('violet')); C.dot(m[i], r - 2.5, 'color-mix(in srgb, var(--violet) 40%, var(--inset))'); });
        const l = lines(fig, 312); l(46, { up: 'we look at the height', across: 'we look from left to right', centre: 'we look at the distance' }[k] ?? '', BOLD); l(68, k === 'centre' ? 'from the centre of the circle' : '', BOLD); l(102, many(g.nodes.length, 'node'), bold('violet')); l(124, many(g.edges.length, 'edge'), START); l(146, many(g.pieces, 'piece'), START); l(168, many(g.loops, 'loop'), bold('green')); l(212, 'blue: the data', mute); l(236, 'violet: the Mapper graph', mute);
      }
      const setup = () => { k = 'up'; n.set(2); p.set(2); };
      const goals = fig.goals({
        state: () => [k, n.get(), p.get()],
        targets: [
          { goal: 'Get a connected graph with a loop.', setup, check: () => { const g = G(); return g.loops < 1 ? 'the graph has no loop.' : g.pieces === 1 || `the graph has ${g.pieces} pieces.`; }, hint: 'Take more intervals.', why: 'The middle intervals cut the circle into a left and a right part. The two parts are separate groups, and the groups at the top and at the bottom join them.' },
          { goal: 'Take at least $4$ intervals and an overlap of $40\\,\\%$, and get a connected graph without a loop.', setup, check: () => { const g = G(); return n.get() < 4 ? 'take more intervals.' : p.get() < 4 ? 'take a larger overlap.' : g.pieces > 1 ? `the graph has ${g.pieces} pieces.` : g.loops === 0 || 'the graph has a loop.'; }, hint: 'From which point of view do all points of the circle look the same?', why: 'All points of the circle have almost the same distance from the centre. So they fall into the same interval, and the hole becomes invisible. The graph shows the data only from the chosen point of view.' },
          { goal: 'Get an edge without any overlap of the intervals.', setup, impossible: true, check: () => (p.get() ? 'the intervals overlap.' : 'there is no edge.'), why: 'An edge means that two groups share a point. Without overlap each point lies in only one interval and in only one group.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Outliers, and a second parameter.
  thin: {
    height: 300,
    desc: 'A ring of sixteen points and three stray points inside it, with growing discs. A second control removes points that have too few neighbours. Removed points are drawn as faint rings.',
    draw(fig) {
      const C = chart(fig, 150, 137, BOX.w, BOX.h, BOX.xs, BOX.ys), ALL = [0, 1, 2, 3].map((k) => { const P = crowded(DIRTY, k), K = growing(P, 'pairs'); return { P, K, B: bars(K) }; }), change = () => { goals.update(); draw(); }, k = slider(fig, 'th-k', 0, (v) => `${v}`, change), s = slider(fig, 'th-r', 3, (v) => num(v / 10), change), now = () => ALL[k.get()], r = () => s.get() / 10, pieces = () => count(now().B, 0, r()), best = () => long(now().B, 1)[0], first = count(ALL[0].B, 0, 0.3);
      function draw() {
        k.show(); s.show(); fig.clear(); C.frame([], []); const { P, K, B } = now(); for (const p of DIRTY) if (!P.includes(p)) { C.dot(p, 5, paint('mute')); C.dot(p, 3.5, 'var(--inset)'); } cloud(C, P, K, r());
        const l = lines(fig, 312), b = best(); l(46, `${P.length} of ${DIRTY.length} points are kept`, bold('yellow')); l(70, `radius of the discs: ${num(r())}`, START); l(108, many(pieces(), 'piece'), bold('blue')); l(130, many(count(B, 1, r()), 'hole'), bold('pink')); l(168, `longest hole: ${bar(b)}`, bold('green')); l(190, `length: ${b ? num(b.d - b.b, 2) : 0}`, bold('green')); l(236, 'rings: removed points', mute);
      }
      const setup = () => { k.set(0); s.set(3); };
      const goals = fig.goals({
        state: () => [k.get(), s.get()],
        targets: [
          { goal: 'Let the longest hole have a bar of a length of at least $1.5$.', setup, check: () => { const b = best(); return (b && b.d - b.b >= 1.5) || `it is $${b ? num(b.d - b.b, 2) : 0}$.`; }, hint: 'The points inside fill the hole too early. How many neighbours do they have?', why: 'Three stray points are enough to spoil the bar, because they lie far from all others. If we first remove lonely points, the ring shows clearly.' },
          { goal: 'Remove so many points that no hole is left at any radius.', setup, check: () => !best() || 'there still is a hole.', hint: 'Ask for more neighbours.', why: 'Now the ring itself is broken. So the result depends on a second number that we must choose. This is why one would like to follow both numbers at the same time.' },
          { goal: 'Keep all points, take a larger radius than at the start, and get more pieces.', setup, impossible: true, check: () => (now().P.length < DIRTY.length ? 'some points are removed.' : r() < 0.301 ? 'the radius is not larger.' : `there ${pieces() === 1 ? 'is' : 'are'} ${many(pieces(), 'piece')}, and at the start there were ${first}.`), why: 'If the discs grow, edges appear and none disappears. So pieces can only join.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
