// ABOUTME: The figures of the page on simplicial complexes: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/simplex-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { round } from './graph-kit.mjs';
import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** @param {number} m a subset of {1, 2, 3, 4} as bits */
export const size = (m) => [0, 1, 2, 3].filter((i) => (m >> i) & 1).length;
/** @param {number} m */
export const word = (m) => [0, 1, 2, 3].filter((i) => (m >> i) & 1).map((i) => i + 1).join('');
/** The subsets that are not empty, by size. */
export const SETS = Array.from({ length: 15 }, (_, m) => m + 1).sort((a, b) => size(a) - size(b) || word(a).localeCompare(word(b)));
/** The sets that lie in a chosen one and are not chosen. @param {number[]} F */
export const lacking = (F) => SETS.filter((m) => !F.includes(m) && F.some((a) => (a & m) === m));
/** The sets that lie in no larger one. @param {number[]} F */
export const facets = (F) => SETS.filter((m) => F.includes(m) && !F.some((a) => a !== m && (a & m) === m));

/** The triangle of differences: the rows from the top, the last one is h. @param {number[]} f the numbers of vertices, edges, triangles */
export function differences(f) {
  let row = [1]; const T = [row];
  for (const x of f) { row = [1, ...row.slice(1).map((y, i) => y - row[i]), x]; T.push(row); }
  T.push([1, ...row.slice(1).map((y, i) => y - row[i])]); return T;
}

/** The rank mod 2 of rows given as lists of columns. @param {number[][]} R */
export function rank(R) {
  const low = new Map(); let r = 0;
  for (const x of R) { let s = new Set(x); while (s.size) { const m = Math.max(...s), p = low.get(m); if (!p) { low.set(m, s); r++; break; } for (const c of p) s.has(c) ? s.delete(c) : s.add(c); } }
  return r;
}
/** Betti numbers mod 2 of a complex, given as all its faces (lists of increasing numbers). @param {number[][]} K */
export function betti(K) {
  const top = Math.max(...K.map((s) => s.length)), by = Array.from({ length: top + 1 }, (_, k) => K.filter((s) => s.length === k + 1)), at = by.map((L) => new Map(L.map((s, i) => [s.join(), i])));
  const r = by.map((L, k) => (k && L.length ? rank(L.map((s) => s.map((_, i) => /** @type {number} */ (at[k - 1].get(s.filter((__, j) => j !== i).join()))))) : 0));
  return by.slice(0, top).map((L, k) => L.length - r[k] - (r[k + 1] ?? 0));
}

/** A square with its centre: places, possible edges, possible triangles. */
export const SQUARE = {
  at: /** @type {Pt[]} */ ([[-1.6, 1.45], [1.6, 1.45], [1.6, -1.45], [-1.6, -1.45], [0, 0]]),
  E: [[0, 1], [1, 2], [2, 3], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4]], T: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [0, 3, 4]],
};
const has = (/** @type {number[][]} */ L, /** @type {number[]} */ s) => L.some((x) => x.join() === s.join()), sidesOf = (/** @type {number[]} */ t) => [[t[0], t[1]], [t[0], t[2]], [t[1], t[2]]];
/** Pieces and holes of a complex on the five points. @param {number[][]} E @param {number[][]} T */
export const shape = (E, T) => { const b = betti([[0], [1], [2], [3], [4], ...E, ...T]); return [b[0], b[1] ?? 0]; };

const far = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a[0] - b[0], a[1] - b[1]), EPS = 1e-9;
/** Whether discs of radius 1 around these points have a common point. @param {Pt[]} P */
export function common(P) {
  // If they have one, then a centre lies in all discs, or a point where two circles meet.
  const C = [...P];
  P.forEach((a, i) => P.slice(i + 1).forEach((b) => { const d = far(a, b); if (d < EPS || d > 2 + EPS) return; const h = Math.sqrt(Math.max(0, 1 - (d * d) / 4)), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; for (const s of [h, -h]) C.push([(a[0] + b[0]) / 2 + s * n[0], (a[1] + b[1]) / 2 + s * n[1]]); }));
  return C.some((c) => P.every((p) => far(c, p) <= 1 + 1e-7));
}
/** The nerve of discs of radius 1: all sets of discs with a common point. @param {Pt[]} P @returns {number[][]} */
export const nerve = (P) => Array.from({ length: 2 ** P.length - 1 }, (_, m) => P.map((__, i) => i).filter((i) => ((m + 1) >> i) & 1)).filter((s) => common(s.map((i) => P[i])));

/** An octahedron seen through one of its faces, which is left out: six points, seven triangles. The last triangle is the inner one. */
export const SEVEN = {
  at: /** @type {Pt[]} */ ([...round(3, 2, [0, -0.5]), ...round(3, 0.56, [0, -0.5], 0.5)]),
  T: [[1, 2, 3], [0, 2, 4], [0, 1, 5], [2, 3, 4], [0, 4, 5], [1, 3, 5], [3, 4, 5]],
};
/** How a triangle meets the earlier ones: the number of common edges, and the common corners that lie on none of these edges. @param {number[]} order @param {number} t */
export function meets(order, t) {
  const T = SEVEN.T, U = order.map((i) => T[i]), e = sidesOf(T[t]).filter(([a, b]) => U.some((u) => u.includes(a) && u.includes(b)));
  return { edges: e.length, alone: T[t].filter((v) => U.some((u) => u.includes(v)) && !e.some((s) => s.includes(v))) };
}
/** Whether the triangle may come next. @param {number[]} order @param {number} t */
export const allowed = (order, t) => { const m = meets(order, t); return !order.length || (m.edges > 0 && !m.alone.length); };

/** The exponents of the monomials of degree d in three variables. @param {number} d @returns {number[][]} */
export const monomials = (d) => Array.from({ length: d + 1 }, (_, a) => Array.from({ length: d - a + 1 }, (__, b) => [a, b, d - a - b])).flat();
const support = (/** @type {number[]} */ a) => [0, 1, 2].filter((i) => a[i]);
/** Whether a monomial is not zero in the ring of a complex on three points. @param {number[][]} F its faces with two or three points @param {number[]} a */
export const alive = (F, a) => support(a).length < 2 || has(F, support(a));

/** Persistence of the Vietoris–Rips complexes of some points: bars [from, to] of the pieces and of the holes, without bars of length 0. @param {Pt[]} P */
export function bars(P) {
  const n = P.length, d = (/** @type {number[]} */ s) => { let m = 0; for (const i of s) for (const j of s) m = Math.max(m, far(P[i], P[j])); return m; };
  const S = /** @type {number[][]} */ ([]); for (let i = 0; i < n; i++) { S.push([i]); for (let j = i + 1; j < n; j++) { S.push([i, j]); for (let k = j + 1; k < n; k++) S.push([i, j, k]); } }
  const L = S.map((s) => ({ s, t: d(s) })).sort((a, b) => (Math.abs(a.t - b.t) > EPS ? a.t - b.t : a.s.length - b.s.length)), at = new Map(L.map((x, i) => [x.s.join(), i])), low = new Map(), H = /** @type {[number, number][][]} */ ([[], []]), open = new Set();
  L.forEach(({ s, t }, i) => {
    const c = new Set(s.length > 1 ? s.map((_, a) => /** @type {number} */ (at.get(s.filter((__, b) => b !== a).join()))) : []);
    while (c.size) { const m = Math.max(...c), p = low.get(m); if (!p) { low.set(m, c); open.delete(m); if (t - L[m].t > 1e-6) H[L[m].s.length - 1].push([L[m].t, t]); return; } for (const x of p) c.has(x) ? c.delete(x) : c.add(x); }
    if (s.length < 3) open.add(i);
  });
  for (const i of open) H[L[i].s.length - 1].push([L[i].t, Infinity]);
  return H.map((h) => h.sort((a, b) => a[0] - b[0] || a[1] - b[1]));
}
/** A regular hexagon with side 1. */
export const RING = round(6, 1, [0, 1]);

const many = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 's'}`, two = (/** @type {number} */ x) => x.toFixed(2), names = (/** @type {number[]} */ s) => s.map((i) => i + 1).join('');

export const FIGURES = {
  // Which families of sets are complexes?
  sets: {
    height: 400,
    desc: 'The subsets of {1, 2, 3, 4} except the empty one, in rows by size, with lines from each set to the sets with one element more. Chosen sets are blue, sets that are missing are pink.',
    draw(fig) {
      const P = fig.plane(290, 148, 72, 3.7, 2, true), at = new Map(SETS.map((m) => { const row = SETS.filter((x) => size(x) === size(m)), k = row.indexOf(m); return [m, /** @type {Pt} */ ([(k - (row.length - 1) / 2) * (row.length > 4 ? 1.2 : 1.5), -1.62 + 1.08 * (size(m) - 1)])]; })), POINTS = SETS.filter((m) => size(m) === 1); let F = [...POINTS, 7];
      const change = () => { goals.update(); draw(); }, count = (/** @type {number} */ k) => F.filter((m) => size(m) === k).length, good = () => !lacking(F).length;
      function draw() {
        fig.clear(); const x = lacking(F), top = facets(F);
        for (const a of SETS) for (const b of SETS) if (size(b) === size(a) + 1 && (a & b) === a) P.path([at.get(a), at.get(b)], { stroke: paint(F.includes(b) ? (x.includes(a) ? 'pink' : 'blue') : 'line'), 'stroke-width': F.includes(b) ? 2 : 1.2 });
        for (const m of SETS) {
          const [u, v] = /** @type {Pt} */ (at.get(m)), on = F.includes(m), miss = x.includes(m), c = miss ? 'pink' : 'blue', box = corners(u - 0.5, v - 0.3, 1, 0.6); P.path(box, { close: 1, stroke: 'none', fill: 'var(--panel)' });
          P.path(box, { close: 1, stroke: paint(on || miss ? c : 'line'), 'stroke-width': on ? 2.5 : 1.5, fill: on ? wash('blue', 20) : 'var(--inset)', ...(miss ? { 'stroke-dasharray': '4 4' } : {}) }); P.text([u, v], word(m), { 'font-size': 14, ...(on ? { ...THICK, ...onWash('blue') } : mid(miss ? 'pink' : 'mute')) }, 0, 5);
          if (size(m) > 1) P.tap(`s${word(m)}`, `the set ${word(m)}`, on, box, () => { F = on ? F.filter((y) => y !== m) : [...F, m]; change(); });
        }
        fig.write(290, 318, x.length ? 'not a complex' : 'a complex', { ...THICK, ...mid(x.length ? 'pink' : 'green') }); fig.write(290, 348, x.length ? `missing: ${x.map(word).join(', ')}` : `facets: ${top.map(word).join(', ')}`, THICK); fig.write(290, 378, `${many(count(2), 'edge')}, ${many(count(3), 'triangle')}`, mid('mute'));
      }
      const setup = () => { F = [...POINTS, 7]; }, now = () => (good() ? `this complex has $${count(2)}$ edge${count(2) === 1 ? '' : 's'} and $${count(3)}$ triangle${count(3) === 1 ? '' : 's'}.` : 'a subset of a chosen set is missing.');
      const goals = fig.goals({
        state: () => F,
        targets: [
          { goal: 'Make a complex whose only facets are $\\{1,2,3\\}$ and $\\{4\\}$.', setup, check: () => (good() && facets(F).join() === '8,7') || now(), hint: 'Which subsets of $123$ are missing?', why: 'A chosen set brings all its subsets with it. So it is enough to know the facets.' },
          { goal: 'Make a complex with exactly $4$ edges and $2$ triangles.', setup, impossible: true, check: () => now(), why: 'Among four points two different triangles have exactly two corners in common, so they share one edge. Together they need $3+3-1=5$ edges.' },
          { goal: 'Make a complex with as many sets as possible in which $\\{1,2\\}$ is not a face.', setup, check: () => (!good() ? now() : F.includes(3) ? '$\\{1,2\\}$ is still a face.' : F.length === 11 || `it has $${F.length}$ sets, and more are possible.`), hint: 'Which sets are not allowed if $12$ is not there?', why: 'All sets that contain $1$ and $2$ must go: $12$, $123$, $124$ and $1234$. The other $11$ sets form a complex with the facets $134$ and $234$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // From f to h by differences.
  numbers: {
    height: 360,
    desc: 'A triangle of numbers. Its left side consists of ones, on its right side stand the numbers of vertices, edges and triangles. Each other number is the one to its upper right minus the one to its upper left. The last row is the h-vector.',
    draw(fig) {
      const P = fig.plane(290, 150, 66, 3.8, 2.15, true), IDS = ['nu-v', 'nu-e', 'nu-t'], S0 = [4, 5, 2], sliders = IDS.map((id, i) => fig.control(id, S0[i])); let f = S0;
      const change = () => { goals.update(); draw(); }, h = () => differences(f)[4], sym = () => h()[0] === h()[3] && h()[1] === h()[2];
      sliders.forEach((s, i) => s.addEventListener('input', () => { f = f.map((x, j) => (j === i ? +s.value : x)); change(); }));
      function draw() {
        IDS.forEach((id, i) => { sliders[i].value = String(f[i]); fig.control(`${id}-v`).textContent = String(f[i]); }); fig.clear();
        const T = differences(f), place = (/** @type {number} */ r, /** @type {number} */ j) => /** @type {Pt} */ ([(j - Math.min(r, 3) / 2) * 1.5, 1.8 - r * 0.88]);
        T.forEach((row, r) => row.forEach((x, j) => {
          const last = r === 4, z = place(r, j), c = last ? 'green' : r && j === r ? 'yellow' : 'mute'; if (last) z[0] = (j - 1.5) * 1.5;
          if (last || (r && j === r)) P.path(corners(z[0] - 0.46, z[1] - 0.29, 0.92, 0.58), { close: 1, stroke: paint(c), 'stroke-width': 2, fill: wash(c, 16) }); P.text(z, String(x).replace('-', '−'), { 'font-size': 17, ...(last || (r && j === r) ? { ...THICK, ...onWash(c) } : mid(c)) }, 0, 6);
        }));
        P.text([-3.2, -1.72], 'h:', { ...THICK, ...mid('green') }, 0, 6);
        fig.write(290, 316, `h = (${h().join(', ').replaceAll('-', '−')})`, { ...THICK, ...mid(sym() ? 'green' : 'ink') }); fig.write(290, 345, sym() ? 'the same from both ends' : 'not the same from both ends', mid('mute'));
      }
      const setup = () => { f = S0; }, now = () => `now $h=(${h().join(',')})$.`;
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'A complex has $6$ vertices and $8$ triangles. Find the number of edges for which $h$ is the same from both ends.', setup, check: () => (f[0] !== 6 || f[2] !== 8 ? 'take $6$ vertices and $8$ triangles.' : sym() || now()), hint: 'Move only the slider for the edges, and look at the two numbers in the middle.', why: 'With $12$ edges we get $h=(1,3,3,1)$. These are the numbers of the surface of an octahedron.' },
          { goal: 'Get $h=(1,0,0,0)$.', setup, check: () => h().join() === '1,0,0,0' || now(), hint: 'Which complex has as few faces as possible, but has a triangle?', why: 'This is a single triangle with $3$ vertices and $3$ edges. The sum of all $h_k$ is always the number of triangles.' },
          { goal: 'Have $9$ triangles and an $h$ that is the same from both ends.', setup, impossible: true, check: () => now(), why: 'The sum of the $h_k$ is the number of triangles. If $h$ is the same from both ends, this sum is $2h_0+2h_1$, and that is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One edge or one triangle at a time.
  glue: {
    height: 390,
    desc: 'The corners of a square and its centre. The reader adds and removes edges and triangles. Missing edges are dashed. Below stand the numbers of pieces and holes.',
    draw(fig) {
      const { at, E: ALL, T: TRI } = SQUARE, P = fig.plane(290, 140, 76, 2.5, 1.78, true), PATH = [[0, 1], [1, 2], [2, 3]]; let E = PATH, T = /** @type {number[][]} */ ([]), note = '';
      const change = () => { goals.update(); draw(); }, drop = (/** @type {number[][]} */ L, /** @type {number[]} */ s) => L.filter((x) => x.join() !== s.join());
      function draw() {
        fig.clear(); const [p, q] = shape(E, T);
        for (const t of TRI) {
          const on = has(T, t), c = [0, 1].map((k) => (at[t[0]][k] + at[t[1]][k] + at[t[2]][k]) / 3), inner = t.map((i) => /** @type {Pt} */ ([c[0] + 0.5 * (at[i][0] - c[0]), c[1] + 0.5 * (at[i][1] - c[1])])); if (on) P.path(t.map((i) => at[i]), { close: 1, stroke: 'none', fill: wash('blue', 28) });
          else P.path(inner, { close: 1, stroke: paint('line'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4', fill: 'none' });
          P.tap(`t${names(t)}`, `the triangle ${names(t)}`, on, inner, () => { const lack = sidesOf(t).filter((e) => !has(E, e)); note = ''; if (on) T = drop(T, t); else if (lack.length) note = `${names(t)} needs the edge ${names(lack[0])}`; else T = [...T, t]; change(); });
        }
        for (const e of ALL) {
          const [a, b] = e.map((i) => at[i]), on = has(E, e), l = far(a, b), n = [(-(b[1] - a[1]) / l) * 0.2, ((b[0] - a[0]) / l) * 0.2], z = (/** @type {number} */ s, /** @type {number} */ k) => /** @type {Pt} */ ([a[0] + s * (b[0] - a[0]) + k * n[0], a[1] + s * (b[1] - a[1]) + k * n[1]]);
          P.path([a, b], on ? { stroke: paint('blue'), 'stroke-width': 4 } : { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' });
          P.tap(`e${names(e)}`, `the edge ${names(e)}`, on, [z(0.2, 1), z(0.8, 1), z(0.8, -1), z(0.2, -1)], () => { note = ''; if (on) { const gone = T.filter((t) => sidesOf(t).some((s) => s.join() === e.join())); T = T.filter((t) => !gone.includes(t)); E = drop(E, e); if (gone.length) note = `${gone.map(names).join(' and ')} had to go too`; } else E = [...E, e].sort((x, y) => x[0] - y[0] || x[1] - y[1]); change(); });
        }
        at.forEach((z, i) => { P.dot(z, 13, 'var(--panel)'); P.dot(z, 13, wash('blue', 22), { stroke: paint('blue'), 'stroke-width': 2 }); P.text(z, String(i + 1), { ...THICK, 'font-size': 14 }, 0, 5); });
        fig.write(290, 306, `${many(p, 'piece')}, ${many(q, 'hole')}`, { ...THICK, ...mid('green') }); fig.write(290, 336, `5 − ${E.length} + ${T.length} = ${String(5 - E.length + T.length).replace('-', '−')}`, THICK); fig.write(290, 366, note || 'vertices − edges + triangles', mid(note ? 'pink' : 'mute'));
      }
      const start = (/** @type {number[][]} */ e) => () => { E = e; T = []; note = ''; }, ROUND = [[0, 1], [0, 3], [0, 4], [1, 2], [1, 4], [2, 3]], now = () => { const [p, q] = shape(E, T); return `now there ${p === 1 ? 'is $1$ piece' : `are $${p}$ pieces`} and $${q}$ hole${q === 1 ? '' : 's'}.`; }, keeps = (/** @type {number[][]} */ L) => L.every((e) => has(E, e));
      const goals = fig.goals({
        state: () => [E, T, note],
        targets: [
          { goal: 'Add only one edge, so that a hole appears.', setup: start(PATH), check: () => (E.length === 4 && !T.length && keeps(PATH) && shape(E, T)[1] === 1) || now(), hint: 'The two ends of the new edge must be connected already.', why: 'The edge $14$ closes a loop. The number of pieces stays the same.' },
          { goal: 'Add only one edge, so that the numbers of pieces and holes both stay the same.', setup: start(PATH), impossible: true, check: () => now(), why: 'If the ends of the new edge lie in different pieces, there is one piece less. If they lie in the same piece, there is one hole more. A third case does not exist.' },
          { goal: 'There are two holes. Make it one, without removing an edge.', setup: start(ROUND), check: () => (keeps(ROUND) && shape(E, T).join() === '1,1') || now(), hint: 'Which triangle has all its edges already?', why: 'A triangle fills a loop that was there before. So first the last edge makes a hole, and then the triangle takes it away.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The nerve of four discs.
  discs: {
    height: 420,
    desc: 'Four discs of the same size, which can be moved. Two centres are joined if their discs meet, and three centres form a filled triangle if their discs have a common point.',
    draw(fig) {
      const P = fig.plane(290, 160, 66, 3.75, 2.3, true), START = /** @type {Pt[]} */ ([[-2.5, 0.75], [-0.75, 1], [1, 0.75], [2.5, -0.75]]); let at = START;
      const change = () => { goals.update(); draw(); }, count = (/** @type {number[][]} */ N, /** @type {number} */ k) => N.filter((s) => s.length === k).length, ring = (/** @type {number[][]} */ N) => N.some((a) => a.length === 2 && [0, 1, 2, 3].some((k) => k > a[1] && has(N, [a[0], k]) && has(N, [a[1], k]) && !has(N, [...a, k])));
      function draw() {
        fig.clear(); const N = nerve(at), b = betti(N);
        for (const z of at) P.path(Array.from({ length: 48 }, (_, i) => /** @type {Pt} */ ([z[0] + Math.cos((i * Math.PI) / 24), z[1] + Math.sin((i * Math.PI) / 24)])), { close: 1, stroke: paint('blue'), 'stroke-width': 1.5, fill: wash('blue', 14) });
        for (const s of N) if (s.length === 3) P.path(s.map((i) => at[i]), { close: 1, stroke: 'none', fill: wash('yellow', 26) }); for (const s of N) if (s.length === 2) P.path(s.map((i) => at[i]), { stroke: paint('yellow'), 'stroke-width': 3 });
        at.forEach((z, i) => P.drag(`d${i + 1}`, `the centre of disc ${i + 1}`, z, { ok: (w) => Math.abs(w[0]) <= 2.5 && Math.abs(w[1]) <= 1.25, step: 0.25 }, (w) => { at = at.map((q, j) => (j === i ? w : q)); change(); }));
        fig.write(290, 336, `pairs: ${count(N, 2)}, triples: ${count(N, 3)}, all four: ${count(N, 4) ? 'yes' : 'no'}`, THICK); fig.write(290, 366, `nerve: ${many(b[0], 'piece')}, ${many(b[1] ?? 0, 'hole')}`, { ...THICK, ...mid('yellow') }); fig.write(290, 396, 'discs that only touch count as meeting', mid('mute'));
      }
      const setup = () => { at = START; }, now = () => { const N = nerve(at); return `now $${count(N, 2)}$ pair${count(N, 2) === 1 ? '' : 's'} and $${count(N, 3)}$ triple${count(N, 3) === 1 ? '' : 's'} have a common point.`; };
      const goals = fig.goals({
        state: () => at,
        targets: [
          { goal: 'Place three of the discs so that any two of them meet, but the three have no common point.', setup, check: () => ring(nerve(at)) || now(), hint: 'Leave a small gap in the middle.', why: 'The nerve has three edges, but the triangle is not filled. Around the gap the three discs form a ring, and the nerve has a hole too.' },
          { goal: 'Make the nerve a loop with exactly $4$ edges and no triangle.', setup, check: () => { const N = nerve(at); return (count(N, 2) === 4 && !count(N, 3) && [0, 1, 2, 3].every((i) => N.filter((s) => s.length === 2 && s.includes(i)).length === 2)) || now(); }, hint: 'Put the centres at the corners of a square, so that opposite discs do not meet.', why: 'The union of the discs is a ring with one hole, and the loop has one hole.' },
          { goal: 'Let any three of the discs have a common point, but not all four.', setup, impossible: true, check: () => now(), why: 'For discs in the plane this cannot happen, by a theorem of Helly. The proof is below the figure. So this nerve is never the empty surface of a tetrahedron.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Seven triangles in a good order.
  order: {
    height: 440,
    desc: 'A large triangle, divided into seven triangles: one in the middle and six around it. The reader glues them one after another. Glued triangles show their place in the order.',
    draw(fig) {
      const { at, T } = SEVEN, P = fig.plane(290, 176, 100, 2.6, 1.7, true), C = T.map((t) => /** @type {Pt} */ ([0, 1].map((k) => (at[t[0]][k] + at[t[1]][k] + at[t[2]][k]) / 3))); let done = /** @type {number[]} */ ([]), bad = -1, why = '';
      const change = () => { goals.update(); draw(); }, shared = () => done.map((t, i) => meets(done.slice(0, i), t).edges), tally = () => [0, 1, 2, 3].map((k) => shared().filter((x) => x === k).length);
      function draw() {
        fig.clear();
        T.forEach((t, i) => { const k = done.indexOf(i), c = i === bad ? 'pink' : k < 0 ? 'mute' : 'blue'; P.path(t.map((v) => at[v]), { close: 1, stroke: 'none', fill: i === bad ? wash('pink', 24) : k < 0 ? 'var(--inset)' : wash('blue', 26) }); P.tap(`t${i}`, `triangle ${names(t)}`, k >= 0, t.map((v) => at[v]), () => { bad = -1; why = ''; if (k >= 0) done = done.slice(0, k); else if (allowed(done, i)) done = [...done, i]; else { bad = i; why = meets(done, i).edges ? 'alone' : 'corner'; } change(); }); if (k >= 0) P.text(C[i], String(k + 1), { ...THICK, 'font-size': 13, ...onWash(c) }, 0, 5); });
        T.forEach((t, i) => P.path(t.map((v) => at[v]), { close: 1, stroke: paint(done.includes(i) ? 'blue' : 'mute'), 'stroke-width': done.includes(i) ? 2.5 : 1.2, fill: 'none' })); if (bad >= 0) P.path(T[bad].map((v) => at[v]), { close: 1, stroke: paint('pink'), 'stroke-width': 3, fill: 'none' });
        fig.write(290, 366, bad >= 0 ? (why === 'alone' ? 'not allowed: an edge and a lone corner' : 'not allowed: only a corner in common') : done.length === 7 ? 'all seven are glued' : done.length ? 'tap the next triangle' : 'tap a first triangle', { ...THICK, ...mid(bad >= 0 ? 'pink' : done.length === 7 ? 'green' : 'yellow') });
        fig.write(290, 394, done.length ? `common edges: ${shared().join(', ')}` : 'common edges: none yet', THICK); fig.write(290, 422, `how often 0, 1, 2, 3: ${tally().join(', ')}`, mid('mute'));
      }
      const setup = () => { done = []; bad = -1; why = ''; }, now = () => (bad >= 0 ? 'this triangle may not come next.' : `$${done.length}$ triangle${done.length === 1 ? ' is' : 's are'} glued.`);
      const goals = fig.goals({
        state: () => [done, bad],
        targets: [
          { goal: 'Glue all seven triangles.', setup, check: () => done.length === 7 || now(), hint: 'Begin in the middle.', why: 'You have found a shelling. The last row says how often a new triangle had $0$, $1$, $2$ or $3$ edges in common with the earlier ones: $1,3,3,0$. This is the same for every shelling.' },
          { goal: 'Try to glue a triangle that has an edge in common with the earlier ones, and still is not allowed.', setup, check: () => (bad >= 0 && why === 'alone') || (bad >= 0 ? 'this one has no edge in common.' : now()), hint: 'Go round the middle without gluing the inner triangle.', why: 'Its third corner is there already, but no edge at this corner is. Gluing it would close a ring and make a hole.' },
          { goal: 'Glue all seven triangles, with the inner one last.', setup, impossible: true, check: () => now(), why: 'Then the six others would have to come first, and they form a ring. The triangle that closes the ring has a lone corner in common with the earlier ones, so it is not allowed.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Monomials that are not zero.
  ring: {
    height: 430,
    desc: 'All monomials of one degree in three variables, placed in a triangle: at the corners the powers of one variable, on the sides products of two, inside products of all three. Green ones are not zero in the ring, crosses are zero.',
    draw(fig) {
      const P = fig.plane(290, 160, 70, 3.2, 2.3, true), slider = fig.control('mo-d', 3), Q = round(3, 1.75, [0, 0], 2 / 3), FACES = [[0, 1], [0, 2], [1, 2], [0, 1, 2]]; let F = [[0, 1]], d = 3;
      const V = /** @type {Pt[]} */ ([Q[0], Q[2], Q[1]]), change = () => { goals.update(); draw(); }, left = () => monomials(d).filter((a) => alive(F, a)), by = (/** @type {number} */ k) => left().filter((a) => support(a).length === k).length, x = (/** @type {number[]} */ s) => s.map((i) => `x_${i + 1}`).join('');
      slider.addEventListener('input', () => { d = +slider.value; change(); });
      const ideal = () => { const g = FACES.filter((s) => !has(F, s) && (s.length === 2 || sidesOf(s).every((e) => has(F, e)))); return g.length ? g.map(x).join(', ') : '0'; };
      function draw() {
        slider.value = String(d); fig.control('mo-d-v').textContent = String(d); fig.clear(); P.path(V, { close: 1, stroke: 'none', fill: has(F, [0, 1, 2]) ? wash('blue', 20) : 'none' });
        for (const e of FACES.slice(0, 3)) P.path(e.map((i) => V[i]), has(F, e) ? { stroke: paint('blue'), 'stroke-width': 3 } : { stroke: paint('line'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
        for (const a of monomials(d)) { const z = /** @type {Pt} */ ([0, 1].map((k) => (a[0] * V[0][k] + a[1] * V[1][k] + a[2] * V[2][k]) / d)); if (alive(F, a)) P.dot(z, 8, paint('green'), { stroke: 'var(--panel)', 'stroke-width': 2 }); else for (const s of [1, -1]) P.path([[z[0] - 0.09, z[1] - 0.09 * s], [z[0] + 0.09, z[1] + 0.09 * s]], { stroke: paint('pink'), 'stroke-width': 2.5 }); }
        V.forEach((z, i) => P.text([z[0] + [-0.42, 0.42, 0][i], z[1] + [-0.05, -0.05, 0.44][i]], `x_${i + 1}`, { ...THICK, 'font-size': 15 }, 0, 5));
        FACES.forEach((s, k) => { const on = has(F, s), box = corners(-2.75 + 1.4 * k, -1.95, 1.3, 0.62); P.path(box, { close: 1, stroke: paint(on ? 'blue' : 'line'), 'stroke-width': on ? 2.5 : 1.5, fill: on ? wash('blue', 20) : 'var(--inset)' }); P.text([-2.1 + 1.4 * k, -1.64], names(s), { ...THICK, 'font-size': 14, ...(on ? onWash('blue') : mid('mute')) }, 0, 5); P.tap(`f${names(s)}`, `the face ${names(s)}`, on, box, () => { F = on ? F.filter((t) => t.join() !== s.join() && !(t.length === 3)) : s.length === 3 ? FACES : [...F, s]; F = FACES.filter((t) => has(F, t)); change(); }); });
        fig.write(290, 346, `ideal: (${ideal()})`, { ...THICK, ...mid('pink') }); fig.write(290, 376, `degree ${d}: ${left().length} of ${monomials(d).length} are not zero`, { ...THICK, ...mid('green') }); fig.write(290, 406, `corners ${by(1)}, sides ${by(2)}, inside ${by(3)}`, mid('mute'));
      }
      const setup = () => { F = [[0, 1]]; d = 3; }, now = () => `in degree $${d}$ there are $${left().length}$ monomials that are not zero.`;
      const goals = fig.goals({
        state: () => [F, d],
        targets: [
          { goal: 'Let $x_1x_3$ be zero, but not $x_1x_2$ and $x_2x_3$.', setup, check: () => (F.length === 2 && has(F, [0, 1]) && has(F, [1, 2])) || `now the ideal is $(${ideal()})$.`, hint: 'Which sets must be faces?', why: 'The complex is the path $1,2,3$. The product $x_1x_2x_3$ is a multiple of $x_1x_3$, so it is zero too.' },
          { goal: 'In degree $4$, have exactly $12$ monomials that are not zero.', setup, check: () => (d === 4 && left().length === 12) || now(), hint: 'Each side has three monomials between its corners, and three lie inside.', why: 'This is the empty triangle: $3$ corners and $3$ sides with $3$ monomials each. Only $x_1x_2x_3$ and its multiples are zero.' },
          { goal: 'Let $x_1x_2x_3$ be zero, but not $x_1^2x_2x_3$.', setup, impossible: true, check: () => (has(F, [0, 1, 2]) ? 'now both are not zero.' : 'now both are zero.'), why: 'If a product is zero, each multiple of it is zero. Only the set of variables that occur matters, not the exponents.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Bars of a hexagon and one more point.
  scales: {
    height: 430,
    desc: 'The six corners of a hexagon and a seventh point that can be moved. Points at a distance of at most s are joined, and three joined points form a triangle. Below, a bar for each piece and each hole shows the scales at which it exists.',
    draw(fig) {
      const P = fig.plane(290, 178, 70, 3.6, 2.45, true), slider = fig.control('sc-s', 5), START = /** @type {Pt} */ ([2.5, 1]), X = (/** @type {number} */ s) => -3 + 2.4 * Math.min(s, 2.5); let s = 0.5, z = START;
      const change = () => { goals.update(); draw(); }, pts = () => [...RING, z], live = (/** @type {[number, number][]} */ B) => B.filter(([a, b]) => a <= s + 1e-6 && s < b - 1e-6).length, long = () => bars(pts())[1].reduce((m, b) => (b[1] - b[0] > m[1] - m[0] + 1e-6 ? b : m), [0, 0]);
      slider.addEventListener('input', () => { s = +slider.value / 10; change(); });
      function draw() {
        slider.value = String(Math.round(s * 10)); fig.control('sc-s-v').textContent = s.toFixed(1); fig.clear(); const p = pts(), near = (/** @type {number} */ i, /** @type {number} */ j) => far(p[i], p[j]) <= s + 1e-6, [A, B] = bars(p);
        for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) if (near(i, j)) { for (let k = j + 1; k < 7; k++) if (near(i, k) && near(j, k)) P.path([p[i], p[j], p[k]], { close: 1, stroke: 'none', fill: wash('blue', 9) }); P.path([p[i], p[j]], { stroke: paint('blue'), 'stroke-width': 2 }); }
        RING.forEach((q) => P.dot(q, 6, paint('blue'))); P.drag('p', 'the free point', z, { ok: (w) => Math.abs(w[0]) <= 3 && w[1] >= 0 && w[1] <= 2, step: 0.25 }, (w) => { z = w; change(); });
        A.forEach(([a, b], i) => P.path([[X(a), -0.42 - 0.17 * i], [X(b), -0.42 - 0.17 * i]], { stroke: paint('blue'), 'stroke-width': 3 })); B.forEach(([a, b], i) => P.path([[X(a), -1.68 - 0.2 * i], [X(b), -1.68 - 0.2 * i]], { stroke: paint('pink'), 'stroke-width': 6 }));
        P.path([[X(s), -0.3], [X(s), -2.05]], { stroke: paint('yellow'), 'stroke-width': 2 }); P.path([[X(0), -2.05], [X(2.5), -2.05]], { stroke: paint('mute'), 'stroke-width': 1.2 }); for (const t of [0, 1, 2]) P.text([X(t), -2.28], String(t), { 'font-size': 13, ...mid('mute') }, 0, 5);
        const l = long(); fig.write(290, 376, `s = ${s.toFixed(1)}: ${many(live(A), 'piece')}, ${many(live(B), 'hole')}`, THICK); fig.write(290, 406, l[1] ? `longest hole: from ${two(l[0])} to ${two(l[1])}` : 'no scale has a hole', { ...THICK, ...mid('pink') });
      }
      const setup = () => { s = 0.5; z = START; }, now = () => { const l = long(), [A, B] = bars(pts()); return `at this scale there ${live(A) === 1 ? 'is $1$ piece' : `are $${live(A)}$ pieces`} and $${live(B)}$ hole${live(B) === 1 ? '' : 's'}, and the longest hole lasts for $${two(l[1] - l[0])}$.`; };
      const goals = fig.goals({
        state: () => [z, s],
        targets: [
          { goal: 'Find a scale with two pieces and one hole.', setup, check: () => { const [A, B] = bars(pts()); return (live(A) === 2 && live(B) === 1) || now(); }, hint: 'The free point must still be alone, but the hexagon must be closed.', why: 'The bars show it: the yellow line meets two blue bars and one pink bar.' },
          { goal: 'Make the longest hole last longer than at the beginning.', setup, impossible: true, check: () => now(), why: 'At the beginning it lasts from $1$ to $\\sqrt3$. A loop through the free point needs two corners of the hexagon that are not joined yet. If it appears before $1$, then not before $\\frac12$, and it is filled at $1$. If it appears between $1$ and $\\sqrt3$, it is filled at $\\sqrt3$ at the latest. After that it is filled at $2$, when all corners are joined.' },
          { goal: 'Place the free point so that no scale has a hole.', setup, check: () => !bars(pts())[1].length || now(), hint: 'Which place has the same distance from all six corners?', why: 'In the centre the free point has the distance $1$ from each corner. So at $s=1$ all six triangles around it appear together with the hexagon.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
