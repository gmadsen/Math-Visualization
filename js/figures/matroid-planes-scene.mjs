// ABOUTME: The figures of the matroid page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/matroid-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { components, pieces } from './graph-kit.mjs';
import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number]} Edge */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** All subsets of 0, …, n − 1. @param {number} n */
export const subsets = (n) => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (__, i) => i).filter((i) => (m >> i) & 1));
/** The rank of a set of edges: n minus the number of pieces. @param {number} n @param {Edge[]} E @param {number[]} S */
export const rank = (n, E, S) => n - pieces(n, S.map((i) => E[i]));
/** Edges without a cycle. @param {number} n @param {Edge[]} E @param {number[]} S */
export const forest = (n, E, S) => rank(n, E, S) === S.length;
/** The edges whose two ends are already connected by S. @param {number} n @param {Edge[]} E @param {number[]} S */
export const closure = (n, E, S) => { const c = components(n, S.map((i) => E[i])); return E.map((_, i) => i).filter((i) => c[E[i][0]] === c[E[i][1]]); };
/** A square with one diagonal. */
export const KITE = { n: 4, E: /** @type {Edge[]} */ ([[0, 1], [1, 2], [2, 3], [0, 3], [0, 2]]), at: /** @type {Pt[]} */ ([[-1.5, 1.1], [1.5, 1.1], [1.5, -1.1], [-1.5, -1.1]]) };
/** The two rules for a choice among five things. @type {Record<string, (S: number[]) => boolean>} */
export const RULES = { g: (S) => forest(4, KITE.E, S), p: (S) => S.every((i) => !S.includes(i + 1)) };
/** What can still be added. @param {string} rule @param {number[]} S */
export const addable = (rule, S) => [0, 1, 2, 3, 4].filter((i) => !S.includes(i) && RULES[rule]([...S, i].sort()));
/** A wheel with four spokes, and two trees without a common edge that together use all its edges; vertex 0 is the hub. */
export const WHEEL = { n: 5, E: /** @type {Edge[]} */ ([[0, 1], [0, 2], [2, 3], [3, 4], [1, 2], [0, 3], [0, 4], [1, 4]]), at: /** @type {Pt[]} */ ([[0, 0], [-1.6, 1.3], [1.6, 1.3], [1.6, -1.3], [-1.6, -1.3]]), blue: [0, 1, 2, 3], orange: [4, 5, 6, 7] };
/** Whether two vectors in the plane are linearly independent. @param {Pt} v @param {Pt} w */
export const free = (v, w) => v[0] * w[1] !== v[1] * w[0];
/** The number of independent pairs. @param {Pt[]} V */
export const freePairs = (V) => V.flatMap((v, i) => V.slice(i + 1).filter((w) => free(v, w))).length;
/** The complete graph on four vertices, vertex 3 in the middle. */
export const K4 = { n: 4, E: /** @type {Edge[]} */ ([[0, 1], [1, 2], [0, 2], [0, 3], [1, 3], [2, 3]]), at: /** @type {Pt[]} */ ([[0, 1.75], [1.9, -1.25], [-1.9, -1.25], [0, -0.25]]) };
/** A house with a diagonal and its faces: 0 the roof, 1 and 2 the two halves of the square, 3 the outside. `D` joins the two faces beside each edge. */
export const HOUSE = { n: 5, E: /** @type {Edge[]} */ ([[0, 1], [1, 2], [2, 3], [0, 3], [0, 2], [0, 4], [1, 4]]), at: /** @type {Pt[]} */ ([[-1.4, 0.5], [1.4, 0.5], [1.4, -1.5], [-1.4, -1.5], [0, 1.6]]), D: /** @type {Edge[]} */ ([[0, 1], [1, 3], [2, 3], [2, 3], [1, 2], [0, 3], [0, 3]]) };
/** What the greedy choice takes, the heaviest first and of equal ones the left one. @param {string} rule 'p' three points in a row, 't' the edges of a triangle @param {number[]} w */
export function greedy(rule, w) { const S = /** @type {number[]} */ ([]); for (const i of [0, 1, 2].sort((a, b) => w[b] - w[a] || a - b)) if (allowed(rule, [...S, i])) S.push(i); return S.sort(); }
/** @param {string} rule @param {number[]} S */
export const allowed = (rule, S) => (rule === 't' ? S.length < 3 : !(S.includes(1) && S.length > 1));
export const total = (/** @type {number[]} */ w, /** @type {number[]} */ S) => S.reduce((a, i) => a + w[i], 0);
/** The heaviest allowed choice. @param {string} rule @param {number[]} w */
export const best = (rule, w) => subsets(3).filter((S) => allowed(rule, S)).reduce((a, S) => (total(w, S) > total(w, a) ? S : a), greedy(rule, w));
/** For the square with a diagonal: how many sets have rank 3 − m and e edges more than their rank. */
export const TABLE = [0, 1, 2, 3].map((m) => [0, 1, 2].map((e) => subsets(5).filter((S) => { const r = rank(4, KITE.E, S); return 3 - r === m && S.length - r === e; }).length));

// ---- drawing ----

const many = (/** @type {number} */ n, /** @type {string} */ s) => `${n} ${s}${n === 1 ? '' : 's'}`, names = (/** @type {number[]} */ S) => (S.length ? S.map((i) => i + 1).join(', ') : 'nothing');
const flip = (/** @type {number[]} */ S, /** @type {number} */ i) => (S.includes(i) ? S.filter((j) => j !== i) : [...S, i].sort((a, b) => a - b));
/** A strip around the middle part of a segment. @param {Pt} p @param {Pt} q @param {number} w @param {number} [cut] @returns {Pt[]} */
const strip = (p, q, w, cut = 0.16) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(d[0], d[1]), n = [(-d[1] * w) / l, (d[0] * w) / l], a = [p[0] + cut * d[0], p[1] + cut * d[1]], b = [q[0] - cut * d[0], q[1] - cut * d[1]]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; };
/** Edges to tap, each with its number at `t` of its length, then the vertices. @param {any} P @param {{ E: Edge[], at: Pt[] }} G @param {(i: number) => { color: string, width?: number, dash?: string }} look @param {((i: number) => void) | null} tap @param {(i: number) => boolean | null} on @param {number[]} [t] */
function edges(P, G, look, tap, on, t = []) {
  G.E.forEach(([a, b], i) => { const { color, width = 3, dash } = look(i); P.path([G.at[a], G.at[b]], { stroke: paint(color), 'stroke-width': width, ...(dash ? { 'stroke-dasharray': dash } : {}) }); });
  G.at.forEach((z) => P.dot(z, 6, paint('ink')));
  G.E.forEach(([a, b], i) => { const p = G.at[a], q = G.at[b], s = t[i] ?? 0.5, z = /** @type {Pt} */ ([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]); P.dot(z, 10, 'var(--panel)'); P.text(z, String(i + 1), { ...THICK, 'font-size': 14, ...mid(look(i).color === 'line' ? 'mute' : look(i).color) }, 0, 5); if (tap) P.tap(`e${i + 1}`, `edge ${i + 1}`, on(i), strip(p, q, 0.24), () => tap(i)); });
}

/** @type {Record<string, import('./plane-scene.mjs').Figure>} */
export const FIGURES = {
  // Two rules for choosing among five things, and what can still be added.
  stuck: {
    height: 366,
    desc: 'Five things to choose from: the edges of a square with a diagonal, or five points in a row. The chosen ones are blue, those that can still be added are green, the others are grey.',
    draw(fig) {
      const P = fig.plane(290, 130, 78, 3.4, 1.55, true); let rule = 'g', S = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, take = (/** @type {number} */ i) => { if (S.includes(i) || addable(rule, S).includes(i)) { S = flip(S, i); change(); } };
      const pick = fig.choice('ms-r', () => rule, (/** @type {string} */ v) => { rule = v; S = []; change(); });
      function draw() {
        pick();
        fig.clear(); const more = addable(rule, S), color = (/** @type {number} */ i) => (S.includes(i) ? 'blue' : more.includes(i) ? 'green' : 'mute');
        if (rule === 'g') edges(P, KITE, (i) => ({ color: color(i), width: S.includes(i) ? 6 : 2.5, ...(S.includes(i) || more.includes(i) ? {} : { dash: '5 5' }) }), take, (i) => S.includes(i));
        else { P.path([[-2.6, 0], [2.6, 0]], { stroke: paint('mute'), 'stroke-width': 2 }); for (let i = 0; i < 5; i++) { const z = /** @type {Pt} */ ([(i - 2) * 1.3, 0]), c = color(i); P.dot(z, 17, 'var(--panel)'); P.dot(z, 17, wash(c, S.includes(i) ? 40 : 10), { stroke: paint(c), 'stroke-width': S.includes(i) ? 4 : 2, ...(S.includes(i) || more.includes(i) ? {} : { 'stroke-dasharray': '4 4' }) }); P.text(z, String(i + 1), THICK, 0, 5); P.tap(`e${i + 1}`, `point ${i + 1}`, S.includes(i), circle(z, 0.5, 16), () => take(i)); } }
        fig.write(290, 290, `chosen: ${names(S)}`, { ...THICK, ...mid('blue') }); fig.write(290, 318, more.length ? `can be added: ${names(more)}` : 'nothing can be added', { ...THICK, ...mid(more.length ? 'green' : 'pink') }); fig.write(290, 346, rule === 'g' ? 'allowed: edges without a cycle' : 'allowed: no two neighbours', mid('mute'));
      }
      const setup = (/** @type {string} */ r) => () => { rule = r; S = []; pick(); }, now = () => (addable(rule, S).length ? 'something can still be added.' : `nothing can be added, and you have $${S.length}$.`), full = (/** @type {string} */ r, /** @type {number} */ k) => () => (rule !== r ? 'use the other rule.' : (S.length === k && !addable(rule, S).length) || now());
      const goals = fig.goals({
        state: () => [rule, S],
        targets: [
          { goal: 'Take the points in a row. Choose two of them so that nothing can be added, although three are possible.', setup: setup('p'), check: full('p', 2), hint: 'Each point that you leave out needs a chosen neighbour.', why: 'But points $1,3,5$ are allowed, and they are three. A choice of two can be stuck.' },
          { goal: 'Take the edges. Choose some so that nothing can be added.', setup: setup('g'), check: full('g', 3), hint: 'Just add green edges as long as there are some.', why: 'You have three edges, and they connect all four corners.' },
          { goal: 'Take the edges. Choose only two so that nothing can be added.', setup: setup('g'), impossible: true, check: full('g', 2), why: 'Two edges leave at least two pieces of the graph. Since the graph is connected, some edge joins two of the pieces. It closes no cycle, so it can be added.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Exchange between two trees.
  swap: {
    height: 430,
    desc: 'A square with its four corners joined to a point in the middle. Four edges are blue and four are orange; the edges that are chosen are thick.',
    draw(fig) {
      const P = fig.plane(290, 168, 88, 3, 1.75, true), G = WHEEL; let S = [...G.blue], bad = -1;
      const tree = () => S.length === 4 && forest(5, G.E, S), fits = (/** @type {number} */ i) => forest(5, G.E, [...S, i]), left = () => G.orange.filter((i) => !S.includes(i));
      const change = () => { goals.update(); draw(); };
      const tap = (/** @type {number} */ i) => {
        bad = -1;
        if (S.includes(i)) { if (tree() && G.blue.includes(i)) S = S.filter((j) => j !== i); else return change(); } else if (S.length === 3) { if (fits(i)) S = [...S, i].sort((a, b) => a - b); else bad = i; }
        change();
      };
      function draw() {
        fig.clear();
        edges(P, G, (i) => ({ color: i === bad ? 'pink' : G.blue.includes(i) ? 'blue' : 'orange', width: S.includes(i) ? 7 : 2.5, ...(S.includes(i) ? {} : { dash: '5 5' }) }), tap, (i) => S.includes(i), [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
        const k = G.orange.length - left().length, all = k === 4;
        fig.write(290, 346, tree() ? `a tree with ${many(k, 'orange edge')}` : 'three edges, one is missing', { ...THICK, ...mid(tree() ? 'green' : 'ink') });
        fig.write(290, 374, bad >= 0 ? `edge ${bad + 1} closes a cycle` : tree() ? `chosen: ${names(S)}` : 'which edge fits?', { ...THICK, ...mid(bad >= 0 ? 'pink' : 'ink') });
        fig.write(290, 402, all ? 'no blue edge is left to take out' : tree() ? 'tap a thick blue edge to take it out' : 'tap a thin edge to put it in', mid('mute'));
      }
      const setup = () => { S = [...G.blue]; bad = -1; };
      const goals = fig.goals({
        state: () => [S, bad],
        targets: [
          { goal: 'Take out a blue edge and try an orange edge that does not fit.', setup, check: () => (bad >= 0 && G.orange.includes(bad)) || (tree() ? 'you have a tree.' : 'an edge is missing. Try an orange one.'), hint: 'Take out edge $4$. Which orange edges do not reach the lower left corner?', why: 'So not every exchange works. The orange edge must join the two pieces again.' },
          { goal: 'Take out one blue edge so that none of the four orange edges fits.', setup, impossible: true, check: () => (S.length === 3 && S.every((i) => G.blue.includes(i)) ? (left().some(fits) ? `orange edge $${left().filter(fits)[0] + 1}$ fits.` : true) : 'only one blue edge should be missing, and nothing else changed.'), why: 'Without the blue edge there are two pieces. The orange tree connects all corners, so one of its edges must go from one piece to the other. This edge fits.' },
          { goal: 'Change the blue tree into the orange tree, one edge at a time.', setup, check: () => (tree() && !left().length) || (tree() ? `the tree has ${many(4 - left().length, 'orange edge')}.` : 'an edge is missing.'), hint: 'After each blue edge that you take out, look for an orange edge that joins the two pieces.', why: 'Four exchanges are enough, and after each of them you had a tree. This always works.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four vectors in the plane.
  vectors: {
    height: 412,
    desc: 'A plane with four arrows from the origin, whose ends can be moved on a lattice.',
    draw(fig) {
      const P = fig.plane(290, 160, 44, 5, 3.4, true); let V = /** @type {Pt[]} */ ([]); const C = ['blue', 'pink', 'green', 'orange'];
      const start = () => { V = [[3, 1], [1, 2], [-2, 2], [-3, 0]]; }; start();
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); for (let x = -4; x <= 4; x++) for (let y = -3; y <= 3; y++) P.dot([x, y], x || y ? 1.8 : 5, paint(x || y ? 'mute' : 'ink'));
        const L = V.map((v) => Math.hypot(...v)); [0, 1, 2, 3].sort((a, b) => L[b] - L[a] || a - b).forEach((i) => { if (L[i]) P.path([[0, 0], V[i]], { stroke: paint(C[i]), 'stroke-width': 3.5 }); });
        V.forEach((v, i) => P.drag(`v${i + 1}`, `vector ${i + 1}`, v, { step: 1, color: paint(C[i]), r: 10, ok: (w) => Math.abs(w[0]) <= 4 && Math.abs(w[1]) <= 3 && !V.some((v, j) => j !== i && v[0] === w[0] && v[1] === w[1]) }, (w) => { V = V.map((v, j) => (j === i ? w : v)); change(); }));
        V.forEach((v, i) => P.text(v, String(i + 1), { ...THICK, 'font-size': 13, fill: 'var(--on-accent)' }, 0, 5));
        const pairs = [0, 1, 2, 3].flatMap((i) => [1, 2, 3].filter((j) => j > i).map((j) => [i, j])), yes = pairs.filter(([i, j]) => free(V[i], V[j])), no = pairs.filter(([i, j]) => !free(V[i], V[j])), list = (/** @type {number[][]} */ p) => p.map(([i, j]) => `${i + 1}${j + 1}`).join('  ') || 'none', z = V.findIndex((v) => !v[0] && !v[1]);
        fig.write(290, 336, `independent pairs: ${yes.length}`, { ...THICK, ...mid('green') }); fig.write(290, 364, `dependent: ${list(no)}`, { ...THICK, ...mid(no.length ? 'pink' : 'mute') }); fig.write(290, 392, z >= 0 ? `vector ${z + 1} is zero` : 'no vector is zero', mid('mute'));
      }
      const zero = () => V.some((v) => !v[0] && !v[1]), now = () => `${freePairs(V) === 1 ? 'there is $1$ independent pair' : `there are $${freePairs(V)}$ independent pairs`}${zero() ? ', and one vector is zero' : ''}.`;
      const goals = fig.goals({
        state: () => V,
        targets: [
          { goal: 'Make exactly four of the six pairs independent, with no vector zero.', setup: start, check: () => (!zero() && freePairs(V) === 4) || now(), hint: 'Put the vectors on two lines through the origin.', why: 'There are two lines with two vectors on each. Two vectors on the same line are dependent.' },
          { goal: 'Make the pairs $12$ and $23$ dependent, but the pair $13$ independent.', setup: start, check: () => (!free(V[0], V[1]) && !free(V[1], V[2]) && free(V[0], V[2])) || now(), hint: 'One of the vectors can be very short.', why: 'Vector $2$ is zero, and the zero vector is dependent on its own. For nonzero vectors this would not work: they would all lie on one line.' },
          { goal: 'Make exactly two pairs independent, with no vector zero.', setup: start, impossible: true, check: () => (!zero() && freePairs(V) === 2) || now(), why: 'Sort the vectors by the line on which they lie. On one line: $0$ pairs. With $3+1$ vectors on two lines: $3$ pairs, with $2+2$: $4$. Three lines give $5$ and four lines $6$. The number $2$ never occurs.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The closure of a set of edges.
  close: {
    height: 430,
    desc: 'Four points, each joined to each other by an edge. The chosen edges are thick and blue, the edges that depend on them are orange.',
    draw(fig) {
      const P = fig.plane(290, 176, 82, 3.2, 2, true); let S = /** @type {number[]} */ ([0]);
      const change = () => { goals.update(); draw(); }, cl = () => closure(4, K4.E, S), extra = () => cl().filter((i) => !S.includes(i));
      function draw() {
        fig.clear(); const c = cl(), e = extra(); edges(P, K4, (i) => (S.includes(i) ? { color: 'blue', width: 7 } : e.includes(i) ? { color: 'orange', width: 5 } : { color: 'mute', width: 2, dash: '5 5' }), (i) => { S = flip(S, i); change(); }, (i) => S.includes(i), [0.5, 0.5, 0.5, 0.42, 0.42, 0.42]);
        fig.write(290, 346, `chosen: ${names(S)}`, { ...THICK, ...mid('blue') }); fig.write(290, 374, e.length ? `they add nothing new: ${names(e)}` : S.length === 6 ? 'no other edge is left' : 'each other edge adds something', { ...THICK, ...mid(e.length ? 'orange' : 'ink') }); fig.write(290, 402, `closure: ${many(c.length, 'edge')}, rank ${rank(4, K4.E, S)}`, { ...THICK, ...mid('green') });

      }
      const setup = (/** @type {number[]} */ s) => () => { S = s; }, now = () => `you have chosen ${many(S.length, 'edge')}, and the closure has $${cl().length}$.`;
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Choose two edges whose closure has three edges.', setup: setup([0]), check: () => (S.length === 2 && cl().length === 3) || now(), hint: 'Let the two edges have a common corner.', why: 'The third edge of the triangle connects two points that are already connected.' },
          { goal: 'Choose two edges whose closure is just these two edges.', setup: setup([0]), check: () => (S.length === 2 && cl().length === 2) || now(), hint: 'The two edges must not touch.', why: 'The two edges have no common corner. Every other edge joins the two pieces.' },
          { goal: 'Choose edges whose closure has exactly four edges.', setup: setup([0, 1]), impossible: true, check: () => cl().length === 4 || now(), why: 'The chosen edges divide the points into pieces, and the closure has all edges inside the pieces. Pieces of sizes $4$; $3,1$; $2,2$; $2,1,1$ give $6,3,2,1$ edges.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A plane graph and its dual.
  dual: {
    height: 470,
    desc: 'A house of seven edges with a diagonal, inside a ring. Orange points stand for the regions, the ring for the outside. Each edge is either blue, or the orange line across it is drawn.',
    draw(fig) {
      const P = fig.plane(290, 200, 84, 3.2, 2.3, true), G = HOUSE, R = 2.15, F = /** @type {Pt[]} */ ([[0, 0.92], [0.55, -0.12], [-0.5, -0.92]]); let S = [0, 1, 2, 3];
      const out = /** @type {Record<number, Pt>} */ ({ 1: [R, -0.12], 2: [-0.3, -R], 3: [-R, -0.92], 5: [-1.55, 1.5], 6: [1.55, 1.5] });
      const change = () => { goals.update(); draw(); }, O = () => G.D.filter((_, i) => !S.includes(i)), blue = () => ({ free: forest(5, G.E, S), one: rank(5, G.E, S) === 4 }), orange = () => { const E = O(), k = pieces(4, E); return { free: E.length === 4 - k, one: k === 1 }; };
      function draw() {
        fig.clear(); P.path(circle([0, 0], R, 72), { close: 1, stroke: paint('orange'), 'stroke-width': 5 });
        G.E.forEach(([a, b], i) => { if (S.includes(i)) P.path([G.at[a], G.at[b]], { stroke: paint('blue'), 'stroke-width': 6 }); else { const m = /** @type {Pt} */ ([(G.at[a][0] + G.at[b][0]) / 2, (G.at[a][1] + G.at[b][1]) / 2]), [f, g] = G.D[i], to = g === 3 ? out[i] : F[g]; P.path([G.at[a], G.at[b]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '3 6' }); P.path([F[f], m, to], { stroke: paint('orange'), 'stroke-width': 5 }); } });
        for (const z of F) P.dot(z, 8, paint('orange')); for (const z of G.at) P.dot(z, 7, paint('blue'));
        G.E.forEach(([a, b], i) => P.tap(`e${i + 1}`, `edge ${i + 1}`, S.includes(i), strip(G.at[a], G.at[b], 0.26), () => { S = flip(S, i); change(); }));
        const say = (/** @type {{ free: boolean, one: boolean }} */ x) => `${x.free ? 'no cycle' : 'has a cycle'}, ${x.one ? 'connected' : 'not connected'}`, b = blue(), o = orange();
        fig.write(290, 402, `blue: ${say(b)}`, { ...THICK, ...mid('blue') }); fig.write(290, 430, `orange: ${say(o)}`, { ...THICK, ...mid('orange') }); fig.write(290, 458, b.free && b.one ? 'both are trees' : 'tap an edge to switch it', b.free && b.one ? { ...THICK, ...mid('green') } : mid('mute'));
      }
      const setup = (/** @type {number[]} */ s) => () => { S = s; };
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Make the blue edges a tree that connects all five corners.', setup: setup([0, 1, 2, 3]), check: () => (blue().free && blue().one) || `the blue edges ${blue().free ? 'are not connected' : 'have a cycle'}.`, hint: 'Take away one edge of the square, and connect the roof.', why: 'Look at the orange lines: they are a tree, too, and connect all regions and the outside.' },
          { goal: 'Make a picture in which the blue edges have no cycle and the orange lines are not connected.', setup: setup([0, 1, 2, 3]), impossible: true, check: () => (!blue().free ? 'the blue edges have a cycle.' : orange().one ? 'the orange lines are connected.' : true), why: 'If the orange lines are not connected, then something separates two of their pieces. No orange line crosses it, so it consists of blue edges, and they contain a cycle.' },
          { goal: 'Make the orange lines have a cycle, with at least four blue edges.', setup: setup([0, 4]), check: () => (S.length < 4 ? `there ${S.length === 1 ? 'is' : 'are'} only ${many(S.length, 'blue edge')}.` : orange().free ? 'the orange lines have no cycle.' : true), hint: 'An orange cycle separates some corners from the others. Which corner can be cut off with only two orange lines?', why: 'The orange cycle separates the blue corners inside from those outside, so blue is not connected. And with four edges and no connection blue has a cycle as well.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The greedy choice and the best one.
  greedy: {
    height: 392,
    desc: 'Three bars with weights, joined in a row or as a triangle. The greedy choice is marked in yellow, the best choice in green.',
    draw(fig) {
      const P = fig.plane(290, 150, 26, 10.5, 5.4, true); let rule = 'p', w = [4, 2, 6];
      const change = () => { goals.update(); draw(); }, N = [0, 1, 2].map((i) => fig.control(`mg-${i + 1}`, w[i]));
      const pick = fig.choice('mg-r', () => rule, (/** @type {string} */ v) => { rule = v; change(); });
      function draw() {
        pick();
        N.forEach((e, i) => { e.value = String(w[i]); fig.control(`mg-${i + 1}-v`).textContent = String(w[i]); }); fig.clear(); const g = greedy(rule, w), b = best(rule, w), X = [-6, 0, 6];
        w.forEach((x, i) => { P.path(corners(X[i] - 1.1, -1.6, 2.2, x * 0.7), { close: 1, stroke: paint('blue'), 'stroke-width': 2, fill: wash('blue', 22) }); P.text([X[i], -1.6 + x * 0.7], String(x), THICK, 0, -7); });
        const row = (/** @type {number} */ y, /** @type {string} */ c, /** @type {number[]} */ S) => X.forEach((x, i) => { const on = S.includes(i), Q = corners(x - 2.4, y, 4.8, 1.25); P.path(Q, { close: 1, stroke: paint(on ? c : 'line'), 'stroke-width': on ? 2.5 : 1.2, fill: on ? wash(c, 18) : 'none' }); P.text([x, y + 0.62], on ? (c === 'yellow' ? 'greedy' : 'best') : '–', { ...THICK, 'font-size': 14, ...(on ? onWash(c) : mid('mute')) }, 0, 5); });
        row(-3.35, 'yellow', g); row(-4.95, 'green', b);
        fig.write(290, 322, `greedy: ${total(w, g)}, best: ${total(w, b)}`, { ...THICK, ...mid(total(w, g) === total(w, b) ? 'green' : 'pink') }); fig.write(290, 350, rule === 'p' ? 'three points in a row' : 'three edges of a triangle', THICK); fig.write(290, 378, rule === 'p' ? 'allowed: no two neighbours' : 'allowed: at most two edges', mid('mute'));
      }
      const setup = (/** @type {string} */ r, /** @type {number[]} */ v) => () => { rule = r; w = v; pick(); }, less = () => total(w, greedy(rule, w)) < total(w, best(rule, w)), now = () => `the greedy choice has the weight $${total(w, greedy(rule, w))}$, the best one $${total(w, best(rule, w))}$.`;
      N.forEach((e, i) => e.addEventListener('input', () => { w = w.map((x, j) => (j === i ? +e.value : x)); change(); }));
      const goals = fig.goals({
        state: () => [rule, w],
        targets: [
          { goal: 'Take the points in a row. Choose weights so that the greedy choice is not the best.', setup: setup('p', [4, 2, 6]), check: () => (rule !== 'p' ? 'use the points in a row.' : less() || now()), hint: 'Greedy starts with the heaviest point. When is this a mistake?', why: 'Greedy takes the middle point, since it is the heaviest. Then the two others are forbidden, but together they are heavier.' },
          { goal: 'Take the points in a row. Now the greedy choice is the middle point, and it is the best.', setup: setup('p', [4, 6, 5]), check: () => (rule !== 'p' ? 'use the points in a row.' : (greedy('p', w).join() === '1' && !less()) || now()), hint: 'The middle point must be at least as heavy as the two others together.', why: 'So greedy can be lucky. The question is whether it is right for all weights.' },
          { goal: 'Take the edges of a triangle. Choose weights so that the greedy choice is not the best.', setup: setup('t', [4, 6, 5]), impossible: true, check: () => (rule !== 't' ? 'use the edges of a triangle.' : less() || now()), why: 'Two of the three edges are allowed, and any two. So the best choice leaves out the lightest edge, and greedy does the same.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sets of edges sorted by what is missing and what is too much.
  sort: {
    height: 560,
    desc: 'A square with a diagonal, whose edges can be chosen, and a table with four rows and three columns. It counts the sets of edges by the number of missing edges and the number of superfluous ones.',
    draw(fig) {
      const P = fig.plane(290, 230, 60, 4.6, 3.75, true), G = { ...KITE, at: KITE.at.map((z) => /** @type {Pt} */ ([z[0], z[1] + 2.35])) }; let S = [0, 1];
      const change = () => { goals.update(); draw(); }, place = () => { const r = rank(4, KITE.E, S); return [3 - r, S.length - r]; };
      function draw() {
        fig.clear(); const [m, e] = place(); edges(P, G, (i) => ({ color: S.includes(i) ? 'blue' : 'mute', width: S.includes(i) ? 6 : 2, ...(S.includes(i) ? {} : { dash: '5 5' }) }), (i) => { S = flip(S, i); change(); }, (i) => S.includes(i));
        const X = [-0.75, 1.15, 3.05], Y = [-0.75, -1.5, -2.25, -3];
        P.text([1.15, 0.45], 'too many edges', { ...THICK, ...mid('orange') }, 0, 5); P.text([-2.95, -0.1], 'missing', { ...THICK, ...mid('violet') }, 0, 5); X.forEach((x, j) => P.text([x, -0.1], String(j), { ...THICK, ...mid('orange') }, 0, 5));
        Y.forEach((y, i) => { P.text([-2.95, y], String(i), { ...THICK, ...mid('violet') }, 0, 5); X.forEach((x, j) => { const on = i === m && j === e, Q = corners(x - 0.9, y - 0.34, 1.8, 0.68); P.path(Q, { close: 1, stroke: paint(on ? 'green' : 'line'), 'stroke-width': on ? 3.5 : 1.2, fill: on ? wash('green', 18) : 'none' }); P.text([x, y], TABLE[i][j] ? String(TABLE[i][j]) : '–', { ...THICK, ...(on ? onWash('green') : TABLE[i][j] ? {} : mid('mute')) }, 0, 5); }); });
        fig.write(290, 490, `chosen: ${names(S)}`, { ...THICK, ...mid('blue') }); fig.write(290, 518, `missing: ${m}, too many: ${e}`, { ...THICK, ...mid('green') }); fig.write(290, 546, `${many(TABLE[m][e], 'set')} like this`, mid('mute'));
      }
      const setup = (/** @type {number[]} */ s) => () => { S = s; }, at = (/** @type {number} */ m, /** @type {number} */ e) => () => (place()[0] === m && place()[1] === e) || `the number of missing edges is $${place()[0]}$, and $${place()[1]}$ ${place()[1] === 1 ? 'is' : 'are'} too many.`;
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Choose edges so that $1$ is missing and $1$ is too many.', setup: setup([0, 1]), check: at(1, 1), hint: 'You need a cycle, but one corner must stay alone.', why: 'A triangle has one edge too many, and one corner is not reached. There are two such sets.' },
          { goal: 'Choose edges so that $1$ is missing and $2$ are too many.', setup: setup([0, 1, 4]), impossible: true, check: at(1, 2), why: 'If $1$ is missing, then the rank is $2$, and with $2$ too many we need four edges. But any four of the five edges connect all corners.' },
          { goal: 'Find one of the eight sets where nothing is missing and nothing is too much.', setup: setup([0, 1, 4]), check: at(0, 0), hint: 'You need three edges without a cycle.', why: 'These are the bases. In the language of graphs: the trees that connect all corners.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
