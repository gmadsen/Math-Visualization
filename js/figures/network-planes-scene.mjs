// ABOUTME: The figures of the graph theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/network-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { complete, components, cycle, degrees, drawGraph, edge, edgeTaps, joined, neighbours, pieces, round, toggled } from './graph-kit.mjs';
import { THICK, corners, mid, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number]} Edge */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const K33 = /** @type {Edge[]} */ ([0, 1, 3].flatMap((i) => [2, 4, 5].map((j) => edge(i, j)))), PRISM = /** @type {Edge[]} */ ([...cycle([0, 1, 2]), ...cycle([3, 4, 5]), [0, 3], [1, 4], [2, 5]]);
const ROWS = /** @type {Pt[]} */ ([[-0.95, 0.9], [0, 0.9], [-0.95, -0.9], [0.95, 0.9], [0, -0.9], [0.95, -0.9]]);
/** Pairs of graphs with places for the left and the right one. @type {Record<string, { E: Edge[], F: Edge[], at: Pt[], to: Pt[] }>} */
export const PAIRS = {
  one: { E: cycle([0, 1, 2, 3, 4]), F: cycle([0, 2, 4, 1, 3]), at: round(5, 1.15), to: round(5, 1.15) },
  two: { E: K33, F: PRISM, at: ROWS, to: [[-1.15, 1.12], [1.15, 1.12], [0, 0.42], [-1.15, -1.12], [1.15, -1.12], [0, -0.42]] },
  three: { E: K33, F: [...cycle([0, 1, 2, 3, 4, 5]), [0, 3], [1, 4], [2, 5]], at: ROWS, to: round(6, 1.12) },
};
/** How many edges of F are edges of E when vertex i of F has the name name[i]. @param {Edge[]} E @param {Edge[]} F @param {number[]} name */
export const agree = (E, F, name) => F.filter(([i, j]) => joined(E, name[i], name[j])).length;
/** The roads: a graph with six vertices and eight edges, one of them a bridge. */
export const ROADS = /** @type {Edge[]} */ ([[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [2, 4], [3, 4], [4, 5]]);
/** Whether the edge lies on a cycle. @param {number} n @param {Edge[]} E @param {Edge} e */
export const onCycle = (n, E, e) => pieces(n, E) === pieces(n, toggled(E, e[0], e[1]));
/** The tree on n = code.length + 2 vertices with this Prüfer code; the vertices are 0, …, n − 1. @param {number[]} code @returns {Edge[]} */
export function treeOf(code) {
  const n = code.length + 2, left = new Set(Array.from({ length: n }, (_, i) => i)), E = /** @type {Edge[]} */ ([]);
  code.forEach((c, k) => { const leaf = [...left].find((i) => !code.slice(k).includes(i)) ?? 0; E.push(edge(leaf, c)); left.delete(leaf); });
  const [a, b] = left; return [...E, edge(a, b)];
}
/** A house with both diagonals and a roof. */
export const HOUSE = /** @type {Edge[]} */ ([[0, 1], [1, 2], [2, 3], [0, 3], [0, 2], [1, 3], [2, 4], [3, 4]]);
/** The edges that a walk uses. @param {number[]} w @returns {Edge[]} */
export const used = (w) => w.slice(1).map((v, k) => edge(w[k], v));
/** Whether two edges without a common end meet, or an end of one lies on the other; with a common end, whether they lie on each other. @param {Pt[]} at @param {Edge} e @param {Edge} f */
export function meet(at, e, f) {
  const turn = (/** @type {Pt} */ p, /** @type {Pt} */ q, /** @type {Pt} */ r) => Math.sign(Math.round(((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) * 1e6)), dot = (/** @type {Pt} */ p, /** @type {Pt} */ q, /** @type {Pt} */ r) => (q[0] - p[0]) * (r[0] - p[0]) + (q[1] - p[1]) * (r[1] - p[1]);
  const c = e.find((v) => f.includes(v));
  if (c !== undefined) { const a = at[e[0] === c ? e[1] : e[0]], b = at[f[0] === c ? f[1] : f[0]]; return turn(at[c], a, b) === 0 && dot(at[c], a, b) > 0; }
  const [a, b, p, q] = [at[e[0]], at[e[1]], at[f[0]], at[f[1]]], on = (/** @type {Pt} */ x, /** @type {Pt} */ y, /** @type {Pt} */ z) => turn(x, y, z) === 0 && dot(z, x, y) <= 0;
  return (turn(a, b, p) * turn(a, b, q) < 0 && turn(p, q, a) * turn(p, q, b) < 0) || on(a, b, p) || on(a, b, q) || on(p, q, a) || on(p, q, b);
}
/** The pairs of edges that meet. @param {Pt[]} at @param {Edge[]} E */
export const crossings = (at, E) => E.flatMap((e, i) => E.slice(i + 1).filter((f) => meet(at, e, f)).map((f) => /** @type {[Edge, Edge]} */ ([e, f])));
/** Graphs to draw without crossings, with their first places. @type {Record<string, { E: Edge[], at: Pt[] }>} */
export const DRAWN = {
  cube: { E: [...cycle([0, 1, 2, 3]), ...cycle([4, 5, 6, 7]), [0, 4], [1, 5], [2, 6], [3, 7]], at: [[-2, -1.5], [0.5, -1.5], [0.5, 1], [-2, 1], [-0.5, -1], [2, -1], [2, 1.5], [-0.5, 1.5]] },
  three: { E: [0, 2, 4].flatMap((i) => [1, 3, 5].map((j) => edge(i, j))), at: [[0, 1.5], [2, 1], [2, -1], [0, -1.5], [-2, -1], [-2, 1]] },
  five: { E: complete([0, 1, 2, 3, 4]).filter(([i, j]) => i !== 0 || j !== 1), at: [[-1, 1.5], [1, 1.5], [2, 0], [0, -1.5], [-2, 0]] },
};
/** Two rows of four; each vertex above is joined to all below except the one under it. */
export const CROWN = /** @type {Edge[]} */ ([0, 1, 2, 3].flatMap((i) => [4, 5, 6, 7].filter((j) => j !== i + 4).map((j) => edge(i, j))));
/** The colours 1, 2, … that greedy colouring gives in this order; 0 for a vertex that has not had its turn. @param {number} n @param {Edge[]} E @param {number[]} order */
export function greedy(n, E, order) { const N = neighbours(n, E), c = Array(n).fill(0); for (const i of order) { let k = 1; while (N[i].some((j) => c[j] === k)) k++; c[i] = k; } return c; }
/** For each person the jobs that this person can do. @type {Record<string, number[][]>} */
export const TEAMS = { first: [[0, 1], [1, 2], [2, 3], [0]], second: [[1], [1, 3], [0, 1, 2], [1, 3]] };
/** The jobs that at least one person of the group can do. @param {number[][]} can @param {number[]} group */
export const jobs = (can, group) => [...new Set(group.flatMap((i) => can[i]))].sort();

const HUES = ['blue', 'orange', 'green', 'pink', 'violet', 'cyan'], plural = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 's'}`, sum = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0);

export const FIGURES = {
  // Degrees and their sum.
  degrees: {
    height: 370,
    desc: 'Six vertices on a circle with edges that can be added and removed. Each vertex carries its degree. A vertex of odd degree is orange, one of even degree is blue.',
    draw(fig) {
      const P = fig.plane(290, 132, 74, 2.7, 1.72, true), at = round(6, 1.4), START = cycle([0, 1, 2, 3, 4, 5]); let E = START;
      const change = () => { goals.update(); draw(); }, taps = edgeTaps(() => E, (F) => { E = F; }, () => change()), D = () => degrees(6, E), odd = () => D().filter((d) => d % 2).length;
      function draw() {
        fig.clear(); const d = D();
        drawGraph(P, at, E, { pick: taps.pick, s: (i) => String(d[i]), r: 15, color: (i) => (d[i] % 2 ? 'orange' : 'blue'), tap: taps.tap });
        fig.write(290, 290, taps.pick < 0 ? taps.note : 'now tap the other end of the edge', mid(taps.pick < 0 ? 'mute' : 'yellow')); fig.write(290, 320, `${d.join(' + ')} = ${sum(d)}`, THICK); fig.write(290, 350, `${plural(E.length, 'edge')}, odd degrees: ${odd()}`, THICK);
      }
      const setup = () => { E = START; taps.pick = -1; };
      const goals = fig.goals({
        state: () => E,
        targets: [
          { goal: 'Let each vertex have the degree $2$, but let the graph fall into two parts with no edge between them.', setup, check: () => (D().some((x) => x !== 2) ? 'not all degrees are $2$.' : pieces(6, E) === 2 || 'the graph is still in one part.'), hint: 'How many vertices must a part have at least, if each of them has two neighbours in it?', why: 'Two triangles have the same degrees as the cycle with six vertices, but they are a different graph. So the degrees do not determine the graph.' },
          { goal: 'Let exactly one vertex have an odd degree.', setup, impossible: true, check: () => `the number of odd degrees is $${odd()}$.`, why: 'Each edge adds $1$ to the degrees of two vertices, so the sum of all degrees is even. With exactly one odd degree the sum would be odd.' },
          { goal: 'Let the degrees be $1,2,2,3,3,3$ in any order.', setup, check: () => [...D()].sort().join() === '1,2,2,3,3,3' || `the degrees are $${[...D()].sort().join(',')}$.`, hint: 'How many edges must there be?', why: 'The sum of the degrees is $14$, so there are $7$ edges. There are several different graphs with these degrees.' },
        ],
        onSelect: () => { taps.pick = -1; draw(); },
      });
      draw();
    },
  },
  // Is it the same graph?
  same: {
    height: 330,
    desc: 'Two drawings side by side, each with numbered vertices. In the right drawing the numbers can be exchanged. An edge on the right is green if the same two numbers are joined on the left, and pink and dashed if not.',
    draw(fig) {
      const P = fig.plane(290, 128, 78, 3.4, 1.55, true); let set = 'one', name = [0, 1, 2, 3, 4], pick = -1;
      const change = () => { goals.update(); draw(); }, choose = (/** @type {string} */ k) => { set = k; name = PAIRS[k].at.map((_, i) => i); pick = -1; }, b = fig.choice('is-p', () => set, (/** @type {string} */ k) => { choose(k); change(); });
      const tap = (/** @type {number} */ i) => { if (pick < 0) pick = i; else { const n = [...name]; [n[i], n[pick]] = [n[pick], n[i]]; name = n; pick = -1; } change(); }, good = () => agree(PAIRS[set].E, PAIRS[set].F, name);
      function draw() {
        fig.clear(); const { E, F, at, to } = PAIRS[set], k = good();
        drawGraph(P, at.map((z) => /** @type {Pt} */ ([z[0] - 1.75, z[1]])), E, { r: 14 });
        drawGraph(P, to.map((z) => /** @type {Pt} */ ([z[0] + 1.75, z[1]])), F, { r: 14, pick, s: (i) => String(name[i] + 1), color: () => 'violet', line: ([i, j]) => (joined(E, name[i], name[j]) ? { color: 'green', width: 3.5 } : { color: 'pink', width: 2, dash: '5 4' }), tap, reach: 0.27, say: (i) => `number ${name[i] + 1} on the right` });
        fig.write(290, 282, pick < 0 ? 'tap two numbers on the right to exchange them' : `number ${name[pick] + 1}: now tap the other one`, mid(pick < 0 ? 'mute' : 'yellow')); fig.write(290, 312, `${k} of ${F.length} edges agree`, { ...THICK, ...(k === F.length ? mid('green') : {}) }); b();
      }
      const all = () => good() === PAIRS[set].F.length, now = () => (all() ? 'here all edges agree, but it is another pair.' : `$${good()}$ of $${PAIRS[set].F.length}$ edges agree.`);
      const goals = fig.goals({
        state: () => ({ set, name }),
        targets: [
          { goal: 'Show that the two drawings of the first pair are the same graph: all edges must agree.', setup: () => choose('one'), check: () => (set === 'one' && all()) || now(), hint: 'Follow the star with a finger. In which order do you meet its vertices?', why: 'The star is also a cycle through five vertices. Only the drawing is different.' },
          { goal: 'Do the same for the second pair.', setup: () => choose('two'), impossible: true, check: () => now(), why: 'All degrees are $3$ in both graphs. But the right one has a triangle, and the left one has none: there each edge goes from the upper to the lower row. New numbers do not change this.' },
          { goal: 'Do the same for the third pair.', setup: () => choose('three'), check: () => (set === 'three' && all()) || now(), hint: 'On the left the numbers $1$, $2$, $4$ are not joined to each other. Which three vertices on the right are not joined to each other?', why: 'Each second vertex of the hexagon belongs to the same row. So the hexagon with its three long diagonals is the graph of the two rows.' },
        ],
        onSelect: () => { pick = -1; draw(); },
      });
      draw();
    },
  },
  // Roads that can be closed.
  roads: {
    height: 340,
    desc: 'Six places and eight roads. Each road can be closed and opened. Places that can still be reached from each other have the same colour. An open road that lies on a cycle is drawn in yellow. A closed road is a thin dashed line.',
    draw(fig) {
      const P = fig.plane(290, 118, 78, 3, 1.35, true), at = /** @type {Pt[]} */ ([[-2.5, 1], [-2.5, -1], [-0.6, 1], [-0.6, -1], [1, 0], [2.6, 0]]); let shut = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, open = () => ROADS.filter((_, k) => !shut.includes(k)), parts = () => pieces(6, open()), loops = () => open().filter((e) => onCycle(6, open(), e)).length;
      function draw() {
        fig.clear(); const E = open(), c = components(6, E);
        drawGraph(P, at, ROADS, { color: (i) => HUES[c[i]], r: 14, line: ([i, j]) => (!joined(E, i, j) ? { color: 'mute', width: 1.5, dash: '3 6' } : onCycle(6, E, [i, j]) ? { color: 'yellow', width: 4 } : { color: HUES[c[i]], width: 4 }) });
        ROADS.forEach(([i, j], k) => { const m = /** @type {Pt} */ ([(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2]); P.tap(`r${k}`, `the road from ${i + 1} to ${j + 1}`, !shut.includes(k), circle(m, 0.33, 16), () => { shut = shut.includes(k) ? shut.filter((x) => x !== k) : [...shut, k]; change(); }); });
        fig.write(290, 262, 'tap the middle of a road to close or open it', mid('mute')); fig.write(290, 292, `open roads: ${E.length}, on a cycle: ${loops()}`, THICK); fig.write(290, 322, parts() === 1 ? 'every place can be reached' : `the map has ${parts()} separate parts`, { ...THICK, ...mid(parts() === 1 ? 'green' : 'orange') });
      }
      const setup = () => { shut = []; }, now = () => (parts() === 1 ? `every place can be reached with $${open().length}$ open roads.` : `the map has $${parts()}$ separate parts.`);
      const goals = fig.goals({
        state: () => shut,
        targets: [
          { goal: 'Close only one road, so that some place cannot be reached any more.', setup, check: () => (shut.length !== 1 ? `the number of closed roads is $${shut.length}$.` : parts() > 1 || 'every place can still be reached.'), hint: 'If a road lies on a cycle, one can go the other way round.', why: 'Only the road from $5$ to $6$ lies on no cycle. Such an edge is called a bridge.' },
          { goal: 'Close as many roads as you can, but keep every place reachable.', setup, check: () => (parts() === 1 && open().length === 5) || now(), hint: 'As long as there is a yellow road, you can close one more.', why: 'Five roads are left for six places, and there is no cycle any more. If you close one more, the map falls apart.' },
          { goal: 'Reach every place with exactly five open roads, and still have a cycle.', setup, impossible: true, check: () => (open().length === 5 && parts() === 1 ? 'every place can be reached, but there is no cycle.' : `there are $${open().length}$ open roads and $${parts()}$ separate part${parts() === 1 ? '' : 's'}.`), why: 'We could close a road of the cycle, and every place could still be reached with four roads. But four roads cannot connect six places: each road joins at most two parts into one, and we begin with six.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A tree from a row of numbers.
  code: {
    height: 440,
    desc: 'Three boxes, each with a number from 1 to 5, and below them the tree with five vertices that belongs to this row of numbers. A vertex is yellow if its number stands in a box.',
    draw(fig) {
      const P = fig.plane(290, 190, 74, 3, 2.35, true), at = round(5, 1.3, [0, -0.75]); let code = [0, 0, 1];
      const change = () => { goals.update(); draw(); }, T = () => treeOf(code), D = () => degrees(5, T());
      function draw() {
        fig.clear(); const E = T();
        code.forEach((c, k) => { const o = corners(-1.45 + 1.05 * k, 1.35, 0.8, 0.8); P.path(o, { close: 1, stroke: paint('yellow'), 'stroke-width': 2, fill: wash('yellow', 14) }); P.text([-1.05 + 1.05 * k, 1.75], String(c + 1), { ...THICK, 'font-size': 20 }, 0, 7); P.tap(`c${k}`, `place ${k + 1}: ${c + 1}`, null, o, () => { code = code.map((x, i) => (i === k ? (x + 1) % 5 : x)); change(); }); });
        drawGraph(P, at, E, { r: 16, color: (i) => (code.includes(i) ? 'yellow' : 'blue'), line: () => ({ color: 'mute', width: 3 }) });
        fig.write(290, 394, 'tap a box to change its number', mid('mute')); fig.write(290, 424, `degrees of 1 to 5: ${D().join(', ')}`, THICK);
      }
      const setup = () => { code = [0, 0, 1]; }, now = () => `the degrees of $1,\\dots,5$ are $${D().join(',')}$.`;
      const goals = fig.goals({
        state: () => code,
        targets: [
          { goal: 'Make the tree in which vertex $3$ is joined to all others.', setup, check: () => D()[2] === 4 || now(), hint: 'How does the degree of a vertex change if you write its number more often?', why: 'The row is $3,3,3$. In general a vertex that stands $k$ times in the row has the degree $k+1$.' },
          { goal: 'Make a tree in which no vertex has more than two neighbours.', setup, check: () => Math.max(...D()) === 2 || now(), hint: 'How often may a number stand in the row?', why: 'The three numbers are different, and the tree is a path. There are $5\\cdot4\\cdot3=60$ such rows, so there are $60$ paths.' },
          { goal: 'Write the number $2$ into a box, and let vertex $2$ have only one neighbour.', setup, impossible: true, check: () => (code.includes(1) ? `$2$ is in the row, and vertex $2$ has $${D()[1]}$ neighbours.` : '$2$ is not in the row.'), why: 'A number is written down each time a neighbour of this vertex is taken away while another one is left. So a vertex in the row has at least two neighbours.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A walk that uses each edge once.
  walk: {
    height: 400,
    desc: 'A house: a square with both diagonals and a roof. The five corners are a, b below, c, d above them and e at the top. A walk goes from corner to corner and uses no line twice. The lines that it has used are yellow.',
    draw(fig) {
      const P = fig.plane(290, 150, 80, 2.4, 1.75, true), at = /** @type {Pt[]} */ ([[-1.2, -1.4], [1.2, -1.4], [1.2, 0.4], [-1.2, 0.4], [0, 1.4]]), name = (/** @type {number} */ i) => 'abcde'[i]; let w = /** @type {number[]} */ ([]), note = '';
      const change = () => { goals.update(); draw(); }, free = (/** @type {number} */ i) => HOUSE.filter((e) => e.includes(i) && !used(w).some(([a, b]) => a === e[0] && b === e[1]));
      const tap = (/** @type {number} */ i) => { note = ''; const z = w[w.length - 1]; if (!w.length) w = [i]; else if (i === z) note = 'the walk is already here'; else if (free(z).some((e) => e.includes(i))) w = [...w, i]; else note = joined(HOUSE, i, z) ? 'this line is already used' : 'there is no line to this corner'; change(); };
      fig.press('wk-b', (/** @type {string} */ v) => { note = w.length ? '' : 'the walk has not begun'; w = v === 'r' ? [] : w.slice(0, -1); change(); });
      function draw() {
        fig.clear(); const U = used(w), z = w[w.length - 1];
        drawGraph(P, at, HOUSE, { s: name, r: 16, reach: 0.4, pick: w.length ? z : -1, color: (i) => (w.includes(i) ? 'yellow' : 'blue'), line: ([i, j]) => (joined(U, i, j) ? { color: 'yellow', width: 5 } : { color: 'mute', width: 2 }), tap, say: (i) => `corner ${name(i)}` });
        const stuck = w.length && !free(z).length;
        fig.write(290, 312, note || (!w.length ? 'tap a corner to begin' : U.length === 8 ? 'all lines are used' : stuck ? 'no free line leads on from here' : 'tap the next corner'), mid(note || (stuck && U.length < 8) ? 'orange' : U.length === 8 ? 'green' : 'mute')); fig.write(290, 344, w.length ? `walk: ${w.map(name).join(' ')}` : 'walk: not begun', THICK); fig.write(290, 376, `lines used: ${U.length} of 8`, THICK);
      }
      const setup = () => { w = []; note = ''; }, closed = () => w.length > 1 && w[0] === w[w.length - 1], now = () => (used(w).length < 8 ? `the walk has used $${used(w).length}$ of the $8$ lines.` : `the walk begins at $${name(w[0])}$ and ends at $${name(w[w.length - 1])}$.`);
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Use each line exactly once.', setup, check: () => used(w).length === 8 || now(), hint: 'It depends on where you begin. How many lines meet at each corner?', why: 'Three lines meet at $a$ and three at $b$. The walk must begin at one of these two corners and end at the other.' },
          { goal: 'Use each line exactly once and come back to the corner where you began.', setup, impossible: true, check: () => now(), why: 'Such a walk leaves each corner as often as it arrives there. So the number of lines at each corner would be even, but at $a$ and $b$ it is $3$.' },
          { goal: 'Visit each corner exactly once and come back to the beginning. You need not use all lines.', setup, check: () => (closed() && w.length === 6 && new Set(w).size === 5) || (closed() ? 'the walk is back, but it has not visited each corner exactly once.' : `corners visited so far: $${new Set(w).size}$.`), hint: 'Only two lines meet at $e$. Both must be used.', why: 'Here five of the eight lines are enough. This is a question about the corners, not about the lines.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Drawings without crossings.
  crossing: {
    height: 410,
    desc: 'A graph whose vertices can be moved in a rectangle. The edges are straight lines. Edges that cross are pink.',
    draw(fig) {
      const P = fig.plane(290, 158, 76, 3, 2); let set = 'cube', at = DRAWN.cube.at;
      const change = () => { goals.update(); draw(); }, choose = (/** @type {string} */ k) => { set = k; at = DRAWN[k].at; }, b = fig.choice('pl-g', () => set, (/** @type {string} */ k) => { choose(k); change(); }), X = () => crossings(at, DRAWN[set].E);
      function draw() {
        fig.clear(); const { E } = DRAWN[set], x = X(), bad = new Set(x.flat().map(String)), V = at.length;
        for (const e of E) P.path([at[e[0]], at[e[1]]], { stroke: paint(bad.has(String(e)) ? 'pink' : 'green'), 'stroke-width': 3 });
        at.forEach((z, i) => P.drag(`p${i}`, `vertex ${i + 1}`, z, { ok: (w) => Math.abs(w[0]) <= 2.75 && Math.abs(w[1]) <= 1.75 && at.every((q, j) => j === i || q[0] !== w[0] || q[1] !== w[1]), step: 0.25 }, (w) => { at = at.map((q, j) => (j === i ? w : q)); change(); }));
        fig.write(290, 340, 'move the vertices', mid('mute')); fig.write(290, 368, `V = ${V}, E = ${E.length}, crossings: ${x.length}`, THICK); fig.write(290, 396, x.length ? 'regions: only without crossings' : `regions F = ${E.length - V + 2}, V − E + F = 2`, { ...THICK, ...mid(x.length ? 'mute' : 'green') }); b();
      }
      const now = () => (X().length ? `crossings: $${X().length}$.` : 'there is no crossing, but this is another graph.');
      const goals = fig.goals({
        state: () => ({ set, at }),
        targets: [
          { goal: 'Draw the cube without crossings.', setup: () => choose('cube'), check: () => (set === 'cube' && !X().length) || now(), hint: 'Look at the cube from very near through one of its faces. Where is the opposite face?', why: 'The drawing has six regions, one for each face of the cube. One of them is the outer region.' },
          { goal: 'Draw the graph of two groups of three without crossings.', setup: () => choose('three'), impossible: true, check: () => now(), why: 'In a drawing without crossings there would be $2-6+9=5$ regions. Each region has at least four edges at its border, because the graph has no triangle. This gives at least $5\\cdot4/2=10$ edges, but there are only $9$.' },
          { goal: 'Draw the third graph without crossings: five vertices, all joined but one pair.', setup: () => choose('five'), check: () => (set === 'five' && !X().length) || now(), hint: 'Draw a triangle of three vertices that are joined to all others. Put one of the other two vertices inside it, and one outside.', why: 'There are $9$ edges, and this is the largest number for five vertices without crossings. The last edge does not fit any more.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Greedy colouring.
  greedy: {
    height: 370,
    desc: 'Two rows of four vertices. Each vertex of the upper row is joined to all vertices of the lower row except the one directly below it. A vertex that is tapped gets the smallest number that none of its neighbours has.',
    draw(fig) {
      const P = fig.plane(290, 128, 84, 2.9, 1.5, true), at = [1.05, -1.05].flatMap((y) => [-2.25, -0.75, 0.75, 2.25].map((x) => /** @type {Pt} */ ([x, y]))), C = ['mute', 'blue', 'orange', 'green', 'pink']; let order = /** @type {number[]} */ ([]), note = '';
      const change = () => { goals.update(); draw(); }, col = () => greedy(8, CROWN, order), most = () => Math.max(...col()), tap = (/** @type {number} */ i) => { note = ''; if (order.includes(i)) note = 'this vertex already has a colour'; else order = [...order, i]; change(); };
      fig.press('gd-b', (/** @type {string} */ v) => { note = order.length ? '' : 'no vertex has a colour yet'; order = v === 'r' ? [] : order.slice(0, -1); change(); });
      function draw() {
        fig.clear(); const c = col();
        drawGraph(P, at, CROWN, { s: (i) => (c[i] ? String(c[i]) : ''), r: 17, color: (i) => C[c[i]], tap, say: (i) => `${i < 4 ? 'upper' : 'lower'} row, vertex ${(i % 4) + 1}` });
        fig.write(290, 288, note || (order.length < 8 ? 'tap the vertex that is next' : 'all vertices have a colour'), mid(note ? 'orange' : 'mute')); fig.write(290, 318, `coloured: ${order.length} of 8`, THICK); fig.write(290, 348, `colours used: ${most()}`, THICK);
      }
      const setup = () => { order = []; note = ''; }, now = () => `$${order.length}$ of $8$ vertices are coloured, with $${most()}$ colour${most() === 1 ? '' : 's'}.`;
      const goals = fig.goals({
        state: () => order,
        targets: [
          { goal: 'Colour all vertices with only two colours.', setup, check: () => (order.length === 8 && most() === 2) || now(), hint: 'Which vertices are not joined to each other?', why: 'All vertices of a row can get the same colour. After that the other row gets the second colour.' },
          { goal: 'Choose the order so that five colours are used.', setup, impossible: true, check: () => now(), why: 'Each vertex has only three neighbours. They block at most three colours, so one of the colours $1$ to $4$ is always free.' },
          { goal: 'Choose the order so that four colours are used.', setup, check: () => most() === 4 || now(), hint: 'For the colour $4$ a vertex needs neighbours with the colours $1$, $2$ and $3$. Which two vertices can both get the colour $1$ at the beginning?', why: 'If two vertices, one below the other, always get the same colour, then each new pair needs a new one. A bad order can cost many colours.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Persons and jobs.
  jobs: {
    height: 400,
    desc: 'Four persons 1 to 4 in the upper row and four jobs a to d in the lower row. A line shows that the person can do the job. A thick green line is a pair of the matching. In the other mode the reader chooses a group of persons, and the jobs that somebody of the group can do turn yellow.',
    draw(fig) {
      const P = fig.plane(290, 128, 84, 2.9, 1.5, true), at = [1.05, -1.05].flatMap((y) => [-2.25, -0.75, 0.75, 2.25].map((x) => /** @type {Pt} */ ([x, y]))), START = [0, 1, 2, -1]; let set = 'first', mode = 'pair', M = START, S = /** @type {number[]} */ ([]), pick = -1, note = '';
      const change = () => { goals.update(); draw(); }, can = () => TEAMS[set], reset = () => { M = set === 'first' ? START : [-1, -1, -1, -1]; S = []; pick = -1; note = ''; }, count = () => M.filter((j) => j >= 0).length;
      const t = fig.choice('ma-t', () => set, (/** @type {string} */ k) => { set = k; reset(); change(); }), m = fig.choice('ma-m', () => mode, (/** @type {string} */ k) => { mode = k; pick = -1; note = ''; change(); });
      const tap = (/** @type {number} */ i) => {
        note = '';
        if (mode === 'group') { if (i > 3) note = 'tap persons in the upper row'; else S = S.includes(i) ? S.filter((x) => x !== i) : [...S, i].sort(); }
        else if (i < 4) pick = i === pick ? -1 : i; else if (pick < 0) note = 'tap a person first';
        else { const j = i - 4; if (!can()[pick].includes(j)) note = `person ${pick + 1} cannot do job ${'abcd'[j]}`; else M = M.map((x, k) => (k === pick ? (x === j ? -1 : j) : x === j ? -1 : x)); pick = -1; }
        change();
      };
      function draw() {
        fig.clear(); const G = mode === 'group', N = jobs(can(), S), E = can().flatMap((l, i) => l.map((j) => /** @type {Edge} */ ([i, j + 4])));
        drawGraph(P, at, E, {
          s: (i) => (i < 4 ? String(i + 1) : 'abcd'[i - 4]), r: 17, pick, tap, on: (i) => (G && i < 4 ? S.includes(i) : null), say: (i) => (i < 4 ? `person ${i + 1}` : `job ${'abcd'[i - 4]}`),
          color: (i) => (G ? (i < 4 ? (S.includes(i) ? 'violet' : 'mute') : N.includes(i - 4) ? 'yellow' : 'mute') : (i < 4 ? M[i] >= 0 : M.includes(i - 4)) ? 'green' : 'mute'),
          line: ([i, j]) => (G ? (S.includes(i) ? { color: 'yellow', width: 3 } : { color: 'line', width: 2 }) : M[i] === j - 4 ? { color: 'green', width: 6 } : { color: 'mute', width: 2 }),
        });
        fig.write(290, 290, note || (G ? 'tap persons to put them into the group' : pick < 0 ? 'tap a person, then a job' : `person ${pick + 1}: now tap a job`), mid(note ? 'orange' : pick < 0 ? 'mute' : 'yellow'));
        fig.write(290, 320, G ? `group: ${S.length ? S.map((i) => i + 1).join(', ') : 'nobody'}` : `pairs: ${count()} of 4`, THICK); fig.write(290, 350, G ? `possible jobs: ${N.length ? N.map((j) => 'abcd'[j]).join(', ') : 'none'}` : `without a job: ${count() === 4 ? 'nobody' : M.flatMap((j, i) => (j < 0 ? [i + 1] : [])).join(', ')}`, THICK); t(); m();
      }
      const setup = (/** @type {string} */ k, /** @type {string} */ v) => () => { set = k; mode = v; reset(); };
      const goals = fig.goals({
        state: () => ({ set, mode, M, S }),
        targets: [
          { goal: 'First team: give each person a job that nobody else has.', setup: setup('first', 'pair'), check: () => (set === 'first' && count() === 4) || `$${count()}$ ${count() === 1 ? 'person has' : 'persons have'} a job.`, hint: 'Person $4$ can do only job $a$. Who has it now, and which other job can this person do?', why: 'The three others all had to change. The old and the new pairs together form a path from person $4$ to job $d$.' },
          { goal: 'Second team: give each person a job that nobody else has.', setup: setup('second', 'pair'), impossible: true, check: () => `$${count()}$ ${count() === 1 ? 'person has' : 'persons have'} a job.`, why: 'The persons $1$, $2$ and $4$ can do only the jobs $b$ and $d$. Three persons cannot share two jobs.' },
          { goal: 'Second team: choose a group of persons that is larger than the set of jobs which they can do.', setup: setup('second', 'group'), check: () => (set === 'second' && S.length > jobs(can(), S).length) || `the group has the size $${S.length}$, and the number of jobs is $${jobs(can(), S).length}$.`, hint: 'Begin with the person who has the fewest possibilities. Who adds only few new jobs?', why: 'Such a group is a proof that not everybody can get a job. Nobody has to try all possibilities.' },
        ],
        onSelect: () => { pick = -1; draw(); },
      });
      draw();
    },
  },
};
