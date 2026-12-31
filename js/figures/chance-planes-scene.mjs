// ABOUTME: The figures of the page on the probabilistic method: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/chance-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { components, drawGraph, joined, round } from './graph-kit.mjs';
import { THICK, arrow, corners, mid, paint, wash } from './plane-kit.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number]} Edge */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const PAIRS = /** @type {Edge[]} */ ([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]);
/** All orders of the four players in which each one beats the next. `T[k]`: in the pair k the first player wins. @param {boolean[]} T */
export function lines(T) {
  const beats = (/** @type {number} */ i, /** @type {number} */ j) => { const k = PAIRS.findIndex(([a, b]) => a === Math.min(i, j) && b === Math.max(i, j)); return T[k] === i < j; }, out = /** @type {number[][]} */ ([]);
  const go = (/** @type {number[]} */ p) => { if (p.length === 4) out.push(p); else for (let j = 0; j < 4; j++) if (!p.includes(j) && (!p.length || beats(p[p.length - 1], j))) go([...p, j]); };
  go([]); return out;
}
export const choose = (/** @type {number} */ n, /** @type {number} */ k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return n < k ? 0 : Math.round(r); };
/** The expected number of sets of k vertices whose edges all have one colour. */
export const alike = (/** @type {number} */ n, /** @type {number} */ k) => choose(n, k) * 2 ** (1 - (k * (k - 1)) / 2);
/** The graph for the cut, and the expected number of cut edges if the free vertices are placed at random. */
export const NET = /** @type {Edge[]} */ ([[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 5], [0, 2], [3, 5]]);
export const expected = (/** @type {(number | null)[]} */ side) => NET.reduce((t, [i, j]) => t + (side[i] === null || side[j] === null ? 0.5 : side[i] === side[j] ? 0 : 1), 0);
/** The Petersen graph: five outer vertices, five inner ones. */
export const PETERSEN = /** @type {Edge[]} */ ([0, 1, 2, 3, 4].flatMap((i) => [[i, (i + 1) % 5], [i, i + 5], [i + 5, ((i + 2) % 5) + 5]].map(([a, b]) => [Math.min(a, b), Math.max(a, b)])));
export const within = (/** @type {number[]} */ S) => PETERSEN.filter(([i, j]) => S.includes(i) && S.includes(j));
/** Four sets of five neighbouring points among twelve points on a circle. */
export const SETS = [0, 3, 6, 9].map((s) => [0, 1, 2, 3, 4].map((i) => (s + i) % 12));
export const plain = (/** @type {boolean[]} */ c) => SETS.map((s) => s.every((i) => c[i]) || s.every((i) => !c[i]));
/** A fixed sequence of random numbers between 0 and 1. @param {number} seed */
export function dice(seed) { let x = seed; return () => { x = (x * 48271) % 2147483647; return x / 2147483647; }; }
const N = 20;
/** One random number for each pair of 20 vertices. @param {number} seed */
export function numbers(seed) { const d = dice(seed * 7919 + 17), out = /** @type {[number, number, number][]} */ ([]); for (let i = 0; i < 50; i++) d(); for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) out.push([i, j, d()]); return out; }
export const below = (/** @type {[number, number, number][]} */ U, /** @type {number} */ p) => /** @type {Edge[]} */ (U.filter(([, , u]) => u < p).map(([i, j]) => [i, j]));
export function triangles(/** @type {Edge[]} */ E) { const A = Array.from({ length: N }, () => new Set()); for (const [i, j] of E) { A[i].add(j); A[j].add(i); } return E.flatMap(([i, j]) => [...A[i]].filter((k) => k > j && A[j].has(k)).map((k) => [i, j, k])); }
/** The chance that k of n coins show heads, the chance of a distance of at least t from n/2, and two bounds for it. */
export const coins = (/** @type {number} */ n, /** @type {number} */ k) => { let s = -n * Math.log(2); for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i); return Math.exp(s); };
export function tails(/** @type {number} */ n, /** @type {number} */ t) { let s = 0; for (let k = 0; k <= n; k++) if (Math.abs(k - n / 2) >= t) s += coins(n, k); return { exact: s, chebyshev: n / 4 / t ** 2, hoeffding: 2 * Math.exp((-2 * t * t) / n) }; }

const small = (/** @type {number} */ x) => { if (x >= 0.001 || x === 0) return num(x, 3); const e = Math.floor(Math.log10(x)); return `${num(x / 10 ** e, 1)} · 10^{${String(e).replace('-', '−')}}`; };

export const FIGURES = {
  // A tournament with four players.
  tournament: {
    height: 340,
    desc: 'Four players as points, a triangle with a point in the middle. Each two are joined by an arrow from the winner to the loser, and each arrow can be turned. The figure counts the orders of all four players in which each one beats the next, and marks one of them.',
    draw(fig) {
      const P = fig.plane(290, 138, 74, 2.9, 1.78, true), at = /** @type {Pt[]} */ ([[0, 1.42], [-2.4, -1.35], [2.4, -1.35], [0, -0.42]]), START = [true, true, true, true, true, true]; let T = [...START];
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const all = lines(T), one = all[0], on = (/** @type {number} */ i, /** @type {number} */ j) => one.some((x, k) => x === i && one[k + 1] === j);
        PAIRS.forEach(([i, j], k) => {
          const [a, b] = T[k] ? [i, j] : [j, i], m = [(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2]; arrow(P, at[a], at[b], on(a, b) ? 'yellow' : 'mute', { gap: 0.3, head: 0.24, width: on(a, b) ? 4 : 2 });
          P.tap(`g${k}`, `${'ABCD'[a]} beats ${'ABCD'[b]}`, T[k], corners(m[0] - 0.42, m[1] - 0.3, 0.84, 0.6), () => { T = T.map((q, l) => (l === k ? !q : q)); change(); });
        });
        at.forEach((z, i) => { P.dot(z, 15, 'var(--panel)'); P.dot(z, 15, wash('blue', 20), { stroke: paint('blue'), 'stroke-width': 2.5 }); P.text(z, 'ABCD'[i], { ...THICK, 'font-size': 14 }, 0, 5); });
        const n = all.length; fig.write(290, 294, `${n} good order${n === 1 ? '' : 's'}, for example ${one.map((i) => 'ABCD'[i]).join(' ')}`, { ...THICK, ...mid(n > 3 ? 'green' : n < 3 ? 'pink' : 'ink') }); fig.write(290, 322, 'the mean over all tournaments is 3', mid('mute'));
      }
      const setup = () => { T = [...START]; }, now = () => `there ${lines(T).length === 1 ? 'is one good order' : `are $${lines(T).length}$ good orders`}.`;
      const goals = fig.goals({
        state: () => T,
        targets: [
          { goal: 'Find a tournament with more than $3$ good orders.', setup, check: () => lines(T).length > 3 || now(), hint: 'Let the players beat each other in a circle.', why: 'The mean is $3$, and some tournaments have fewer. So there must be one with more. We know this without looking for it.' },
          { goal: 'Find a tournament without a good order.', setup, impossible: true, check: now, why: 'Take a good order of some of the players and put a new one before the first player that this one beats, or at the end. This always works. So every tournament has a good order.' },
          { goal: 'Find a tournament with exactly $3$ good orders.', setup, check: () => lines(T).length === 3 || now(), hint: 'Three players beat each other in a circle. What can the fourth one do?', why: 'A mean need not be the value of any tournament, but here it is. In every tournament the number of good orders is odd.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The expected number of one-coloured sets of k vertices.
  ramsey: {
    height: 370,
    desc: 'The number of vertices n runs to the right from 3 to 24. Upwards stands the expected number of sets of k vertices whose edges all have the same colour, on a scale where each line is ten times the line below. A dashed line marks the value 1.',
    draw(fig) {
      const P = fig.plane(290, 140, 1, 262, 128, true), slider = fig.control('ra-n', 6); let n = 6, k = 4; const X = (/** @type {number} */ m) => -190 + ((m - 3) * 430) / 21, Y = (/** @type {number} */ v) => -20 + 32 * Math.log10(v);
      const change = () => { goals.update(); draw(); }, b = fig.choice('ra-k', () => k, (/** @type {string} */ v) => { k = +v; change(); }); slider.addEventListener('input', () => { n = +slider.value; change(); });
      function draw() {
        b(); slider.value = String(n); fig.control('ra-n-v').textContent = String(n); fig.clear(); const v = alike(n, k);
        for (let e = -2; e <= 3; e++) { P.path([[X(3), Y(10 ** e)], [X(24), Y(10 ** e)]], { stroke: paint(e ? 'line' : 'yellow'), 'stroke-width': e ? 1 : 2.5, ...(e ? {} : { 'stroke-dasharray': '7 5' }) }); P.text([-236, Y(10 ** e)], e < 0 ? `10^{−${-e}}` : String(10 ** e), { 'font-size': 12, ...mid('mute') }, 0, 5); }
        for (let m = 3; m <= 24; m += 3) P.text([X(m), Y(0.01)], String(m), { 'font-size': 12, ...mid('mute') }, 0, 23);
        for (let m = 3; m <= 24; m++) { const w = alike(m, k); if (w >= 0.005 && Y(w) < 122) P.dot([X(m), Y(w)], m === n ? 7 : 4, paint(w < 1 ? 'green' : 'pink')); } P.path([[X(n), Y(0.01)], [X(n), 122]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        fig.write(290, 298, `${choose(n, k)} ${choose(n, k) === 1 ? 'set' : 'sets'} of ${k}, each with chance 2^{−${(k * (k - 1)) / 2 - 1}}`, mid('mute')); fig.write(290, 326, `expected number: ${v < 1000 ? num(v, 2) : num(v, 0)}`, { ...THICK, ...mid(v < 1 ? 'green' : 'pink') }); fig.write(290, 354, v < 1 ? 'some colouring has none of them' : 'the method says nothing here', mid(v < 1 ? 'green' : 'mute'));
      }
      const setup = (/** @type {number} */ q) => () => { n = 6; k = q; }, need = (/** @type {number} */ q) => k !== q && `choose $k=${q}$.`, at = (/** @type {number} */ m) => (n === m ? true : n < m ? 'a larger $n$ is possible too.' : 'the expected number is at least $1$.');
      const goals = fig.goals({
        state: () => [n, k],
        targets: [
          { goal: 'Let $k=5$. Find the largest $n$ for which the method works.', setup: setup(5), check: () => need(5) || at(11), hint: 'The expected number must be smaller than $1$.', why: 'For $n=11$ the expected number is $462/512$. So the edges of the complete graph on $11$ vertices can be coloured so that no five vertices have all their edges in one colour.' },
          { goal: 'Let $k=6$. Find the largest $n$ for which the method works.', setup: setup(6), check: () => need(6) || at(17), hint: 'Look for the last green point.', why: 'From $k=5$ to $k=6$ the bound goes from $11$ to $17$. In the long run each step multiplies it by about $\\sqrt2$.' },
          { goal: 'Let $k=3$ and $n=5$, and let the method work.', setup: setup(3), impossible: true, check: () => need(3) || (n !== 5 ? 'choose $n=5$.' : 'the expected number is $2.5$.'), why: 'There are $10$ triangles, each with the chance $1/4$. But a good colouring exists: the five sides of a pentagon in one colour, the diagonals in the other one. If the method fails, this does not prove that there is nothing.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Placing vertices one by one, with the expected number of cut edges.
  cut: {
    height: 370,
    desc: 'A graph with six vertices on a circle and eight edges. Each vertex is free, on the blue side or on the orange side. Cut edges are thick, edges inside a side are thin, and edges with a free end are dashed. The figure gives the expected number of cut edges if all free vertices are placed by coins.',
    draw(fig) {
      const P = fig.plane(290, 136, 74, 2.5, 1.75, true), at = round(6, 1.38), FREE = /** @type {(number | null)[]} */ ([null, null, null, null, null, null]); let S = [...FREE];
      const change = () => { goals.update(); draw(); }, free = () => S.filter((x) => x === null).length;
      function draw() {
        fig.clear();
        for (const [i, j] of NET) { const open = S[i] === null || S[j] === null, cut = !open && S[i] !== S[j]; P.path([at[i], at[j]], { stroke: paint(cut ? 'yellow' : 'mute'), 'stroke-width': cut ? 5 : 2, ...(open ? { 'stroke-dasharray': '5 5' } : {}) }); }
        at.forEach((z, i) => { const c = S[i] === null ? 'mute' : S[i] ? 'orange' : 'blue'; P.dot(z, 16, 'var(--panel)'); P.dot(z, 16, wash(c, S[i] === null ? 10 : 35), { stroke: paint(c), 'stroke-width': 2.5 }); P.text(z, String(i + 1), { ...THICK, 'font-size': 14 }, 0, 5); P.tap(`v${i}`, `vertex ${i + 1}: ${S[i] === null ? 'free' : S[i] ? 'orange' : 'blue'}`, S[i] !== null, corners(z[0] - 0.4, z[1] - 0.4, 0.8, 0.8), () => { S = S.map((q, k) => (k === i ? (q === null ? 0 : q ? null : 1) : q)); change(); }); });
        const k = S.findIndex((x) => x === null), E = expected(S), put = (/** @type {number} */ s) => expected(S.map((q, i) => (i === k ? s : q)));
        fig.write(290, 300, k < 0 ? `${E} of 8 edges are cut` : `expected number of cut edges: ${num(E)}`, { ...THICK, ...mid(E >= 4 ? 'green' : 'pink') }); fig.write(290, 328, k < 0 ? 'all vertices are placed' : `${k + 1} blue: ${num(put(0))}, ${k + 1} orange: ${num(put(1))}`, mid('mute')); fig.write(290, 356, k < 0 ? '' : `mean of these two: ${num((put(0) + put(1)) / 2)}`, mid('mute'));
      }
      const setup = () => { S = [...FREE]; }, now = () => (free() ? `$${free()}$ ${free() === 1 ? 'vertex is' : 'vertices are'} free.` : `$${expected(S)}$ edges are cut.`);
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Place all vertices, and cut at least $6$ edges.', setup, check: () => (!free() && expected(S) >= 6) || now(), hint: 'Place the vertices one by one. Take the side with the larger expected number.', why: 'The first expected number is $4$, and with the better side it never falls. In this way a random argument becomes an algorithm that always gives at least half of the edges.' },
          { goal: 'Find a position with a free vertex for which both sides make the expected number smaller.', setup, impossible: true, check: () => (free() ? 'for each free vertex, one of the two sides does not make it smaller.' : 'no vertex is free.'), why: 'The expected number is the mean of the two numbers that we get for the two sides. A mean is never larger than both numbers.' },
          { goal: 'Place all vertices, and cut only $2$ edges.', setup, check: () => (!free() && expected(S) === 2) || now(), hint: 'Keep each triangle together.', why: 'The mean of all placements is $4$. Some are worse, so others are better. A single random placement promises nothing.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Take some vertices, then remove one end of each edge among them.
  remove: {
    height: 410,
    desc: 'The Petersen graph: five vertices on an outer circle, five on an inner one, with three edges at each vertex. The reader chooses a set S of vertices. Edges with both ends in S are marked, and the figure gives the size of S minus the number of these edges.',
    draw(fig) {
      const P = fig.plane(290, 154, 78, 2.3, 1.85, true), at = [...round(5, 1.58, [0, -0.08]), ...round(5, 0.78, [0, -0.08])]; let S = [0, 1, 7];
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const bad = within(S), k = S.length - bad.length;
        drawGraph(P, at, PETERSEN, { s: (i) => (S.includes(i) ? 'S' : ''), r: 14, reach: 0.34, color: (i) => (S.includes(i) ? 'yellow' : 'blue'), line: ([i, j]) => (S.includes(i) && S.includes(j) ? { color: 'pink', width: 5 } : { color: 'line', width: 2 }), tap: (i) => { S = S.includes(i) ? S.filter((j) => j !== i) : [...S, i]; change(); }, on: (i) => S.includes(i), say: (i) => `vertex ${i + 1}` });
        fig.write(290, 336, `S has ${S.length} ${S.length === 1 ? 'vertex' : 'vertices'} and ${bad.length} edge${bad.length === 1 ? '' : 's'} inside`, mid(bad.length ? 'pink' : 'mute')); fig.write(290, 364, `${S.length} − ${bad.length} = ${num(k)}`, { ...THICK, ...mid(k > 1 ? 'green' : 'mute') }); fig.write(290, 392, bad.length ? k > 0 ? `after removing, at least ${k} remain` : 'this promises nothing' : 'no two vertices of S are joined', mid(bad.length ? 'mute' : 'green'));
      }
      const setup = () => { S = [0, 1, 7]; }, value = () => S.length - within(S).length, now = () => `the difference is $${value()}$.`;
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Let the difference be $4$.', setup, check: () => value() === 4 || now(), hint: 'Two outer vertices and two inner ones are enough.', why: 'The largest sets without an edge have four vertices here. A random set is worse, but the calculation with it works for every graph.' },
          { goal: 'Let $S$ have six vertices and the difference $3$.', setup, check: () => (S.length !== 6 ? `$S$ has $${S.length}$ ${S.length === 1 ? 'vertex' : 'vertices'}.` : value() === 3 || now()), hint: 'Which four vertices do you leave out?', why: 'We remove one end of each of the three edges. At least three vertices remain, and no two of them are joined. So a set with some faults can still be useful.' },
          { goal: 'Let the difference be $5$.', setup, impossible: true, check: now, why: 'If we remove one end of each edge in $S$, at least “the difference” many vertices remain, and no two of them are joined. But each such set has at most four vertices.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sets that share points, and sets that do not.
  local: {
    height: 400,
    desc: 'Twelve points on a circle, blue or yellow. Four arcs mark four sets of five neighbouring points, and each set shares two points with the next one. A set is bad if all its points have the same colour. A button draws the colours of a bad set again.',
    draw(fig) {
      const P = fig.plane(290, 158, 82, 2.4, 1.84, true), at = Array.from({ length: 12 }, (_, i) => /** @type {Pt} */ ([1.12 * Math.sin((2 * Math.PI * (i - 2)) / 12), 1.12 * Math.cos((2 * Math.PI * (i - 2)) / 12)])), NAMES = 'ABCD'; let c = Array(12).fill(false), d = dice(11), note = 'tap points, or press the button';
      const change = () => { goals.update(); draw(); };
      fig.press('lo-r', () => { const k = plain(c).indexOf(true); if (k < 0) note = 'no set is bad, nothing to draw'; else { c = c.map((q, i) => (SETS[k].includes(i) ? d() < 0.5 : q)); note = `the points of ${NAMES[k]} were drawn again`; } change(); });
      function draw() {
        fig.clear(); const bad = plain(c);
        SETS.forEach((s, k) => { const R = k % 2 ? 1.66 : 1.42, a0 = s[0] - 2 - 0.32, arc = Array.from({ length: 33 }, (_, i) => /** @type {Pt} */ ([R * Math.sin((2 * Math.PI * (a0 + (4.64 * i) / 32)) / 12), R * Math.cos((2 * Math.PI * (a0 + (4.64 * i) / 32)) / 12)])); P.path(arc, { stroke: paint(bad[k] ? 'pink' : 'green'), 'stroke-width': bad[k] ? 6 : 3 }); const m = (2 * Math.PI * s[2] - 4 * Math.PI) / 12; P.text([0.62 * Math.sin(m), 0.62 * Math.cos(m)], NAMES[k], { ...THICK, ...mid(bad[k] ? 'pink' : 'green') }, 0, 5); });
        at.forEach((z, i) => { P.dot(z, 10, 'var(--panel)'); P.dot(z, 10, paint(c[i] ? 'yellow' : 'blue')); P.tap(`p${i}`, `point ${i + 1}: ${c[i] ? 'yellow' : 'blue'}`, c[i], corners(z[0] - 0.27, z[1] - 0.27, 0.54, 0.54), () => { c = c.map((q, k) => (k === i ? !q : q)); note = 'tap points, or press the button'; change(); }); });
        const n = bad.filter(Boolean).length; fig.write(290, 340, n ? `bad: ${[...NAMES].filter((_, k) => bad[k]).join(', ')}` : 'no set is bad', { ...THICK, ...mid(n ? 'pink' : 'green') }); fig.write(290, 366, `${c.filter(Boolean).length} ${c.filter(Boolean).length === 1 ? 'point is' : 'points are'} yellow`, mid('mute')); fig.write(290, 392, note, mid('mute'));
      }
      const setup = () => { c = Array(12).fill(false); d = dice(11); note = 'tap points, or press the button'; }, count = () => plain(c).filter(Boolean).length, now = () => (count() ? `$${count()}$ ${count() === 1 ? 'set is' : 'sets are'} bad.` : 'no set is bad.');
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Let no set be bad, with only two yellow points.', setup, check: () => (count() ? now() : c.filter(Boolean).length === 2 || 'there are more than two yellow points.'), hint: 'Use points that lie in two sets.', why: 'A point in two sets helps both. This is also why neighbouring sets are not independent.' },
          { goal: 'Let $A$ be all yellow and $B$ all blue.', setup, impossible: true, check: () => { const all = (/** @type {number} */ k, /** @type {boolean} */ v) => SETS[k].every((i) => c[i] === v); return !all(0, true) ? '$A$ is not all yellow.' : 'then $B$ is not all blue.'; }, why: '$A$ and $B$ share two points. If we know that $A$ is all yellow, then $B$ cannot be all blue. So these two events are not independent. But $A$ and $C$ have no point in common.' },
          { goal: 'Let $A$ and $C$ be bad with different colours, and the other two sets good.', setup, check: () => { const b = plain(c); return (b[0] && b[2] && !b[1] && !b[3] && c[0] !== c[6]) || now(); }, hint: 'Colour all of $C$ yellow.', why: '$A$ and $C$ do not share a point, so each of them can have any colours, whatever the other one has. Their events are independent.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A random graph that grows with p.
  random: {
    height: 420,
    desc: 'Twenty vertices on a circle. Each pair of vertices has a random number between 0 and 1, and the edge is drawn if this number is smaller than p. The figure counts edges, triangles and components, and marks one triangle.',
    draw(fig) {
      const P = fig.plane(290, 160, 90, 2.3, 1.7, true), at = round(N, 1.55), slider = fig.control('rg-p', 5); let p = 0.05, s = 1, U = numbers(1), low = Infinity;
      const change = () => { goals.update(); draw(); }, b = fig.choice('rg-s', () => s, (/** @type {string} */ k) => { s = +k; U = numbers(s); low = Infinity; change(); }), G = () => { const E = below(U, p), t = triangles(E); if (t.length) low = Math.min(low, p); return { E, t, c: new Set(components(N, E)).size }; };
      slider.addEventListener('input', () => { p = +slider.value / 100; change(); });
      function draw() {
        b(); slider.value = String(Math.round(p * 100)); fig.control('rg-p-v').textContent = num(p); fig.clear(); const { E, t, c } = G();
        for (const e of E) P.path([at[e[0]], at[e[1]]], { stroke: paint('mute'), 'stroke-width': 1.5 }); if (t.length) P.path(t[0].map((i) => at[i]), { close: 1, stroke: paint('yellow'), 'stroke-width': 4 });
        at.forEach((z, i) => P.dot(z, 5, paint(E.some((e) => e.includes(i)) ? 'blue' : 'pink')));
        fig.write(290, 340, `${E.length} edges, ${190 * p < 10 ? num(190 * p, 1) : num(190 * p, 0)} expected`, mid('mute')); fig.write(290, 368, `${t.length} triangle${t.length === 1 ? '' : 's'}, ${num(1140 * p ** 3, 2)} expected`, { ...THICK, ...mid(t.length ? 'yellow' : 'mute') }); fig.write(290, 396, c === 1 ? 'the graph is connected' : `${c} components`, mid(c === 1 ? 'green' : 'mute'));
      }
      const setup = () => { p = 0.05; s = 1; U = numbers(1); low = Infinity; };
      const goals = fig.goals({
        state: () => [p, s],
        targets: [
          { goal: 'Let the graph have at least $15$ edges but no triangle.', setup, check: () => { const { E, t } = G(); return E.length < 15 ? `there are only $${E.length}$ edges.` : !t.length || `there ${t.length === 1 ? 'is one triangle' : `are $${t.length}$ triangles`}.`; }, hint: 'Try all three draws. The value of $p$ must be a little larger than $1/20$.', why: 'For $p=0.08$ we expect about half a triangle. So “no triangle” is still quite likely. The change happens when $p$ is a few times $1/n$.' },
          { goal: 'Let the graph be connected.', setup, check: () => { const { c } = G(); return c === 1 || `there are $${c}$ components.`; }, hint: 'Watch the pink vertices, which have no edge.', why: 'The last vertices without an edge are what matters here. They disappear when $p$ is near $\\frac{\\ln n}n$, and for $n=20$ this is $0.15$.' },
          { goal: 'In one draw, let there be a triangle, and make it disappear by moving $p$ up.', setup, impossible: true, check: () => { const { t } = G(); return t.length ? 'there is a triangle now.' : low < p ? true : 'for all smaller $p$ there is no triangle either.'; }, why: 'If $p$ grows, edges are only added. So a triangle stays. Properties of this kind are called increasing, and only for them do we speak about a threshold.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Coins: how far from half of them?
  coins: {
    height: 420,
    desc: 'Bars for the number of heads among n coins. The bars at a distance of at least t from n over 2 are marked. Below stand the exact chance of the marked bars and the two bounds of Chebyshev and Hoeffding.',
    draw(fig) {
      const P = fig.plane(290, 134, 1, 262, 118, true), slider = fig.control('co-t', 5); let n = 100, t = 5;
      const change = () => { goals.update(); draw(); }, b = fig.choice('co-n', () => n, (/** @type {string} */ k) => { n = +k; change(); }); slider.addEventListener('input', () => { t = +slider.value; change(); });
      function draw() {
        b(); slider.value = String(t); fig.control('co-t-v').textContent = String(t); fig.clear(); const { exact, chebyshev, hoeffding } = tails(n, t), top = coins(n, n / 2), X = (/** @type {number} */ k) => (k - n / 2) * 9.2;
        for (let k = Math.max(0, n / 2 - 27); k <= Math.min(n, n / 2 + 27); k++) { const h = (190 * coins(n, k)) / top, far = Math.abs(k - n / 2) >= t; P.path(corners(X(k) - 3.8, -88, 7.6, Math.max(h, 1)), { close: 1, stroke: 'none', fill: paint(far ? 'pink' : 'blue') }); }
        P.path([[-255, -88], [255, -88]], { stroke: paint('mute'), 'stroke-width': 1.5 }); for (const k of [-20, -10, 0, 10, 20]) if (Math.abs(k) <= n / 2) P.text([X(n / 2 + k), -88], String(n / 2 + k), { 'font-size': 12, ...mid('mute') }, 0, 18);
        fig.write(290, 296, `at least ${t} away from ${n / 2}:`, THICK); fig.write(290, 324, `exact chance ${small(exact)}`, mid('pink')); fig.write(290, 352, `Chebyshev: at most ${small(chebyshev)}`, mid(chebyshev < hoeffding ? 'green' : 'mute')); fig.write(290, 380, `Hoeffding: at most ${small(hoeffding)}`, mid(hoeffding < chebyshev ? 'green' : 'mute')); fig.write(290, 408, chebyshev >= 1 && hoeffding >= 1 ? 'both bounds say nothing' : 'the better bound is green', mid('green'));
      }
      const setup = () => { n = 100; t = 5; }, need = () => n !== 100 && 'choose $100$ coins.';
      const goals = fig.goals({
        state: () => [n, t],
        targets: [
          { goal: 'Take $100$ coins. Find the smallest $t$ for which the bound of Hoeffding is below $0.05$.', setup, check: () => need() || t === 14 || (t < 14 ? 'the bound is still larger.' : 'a smaller $t$ is enough.'), hint: 'Move $t$ and watch the fourth line.', why: 'So between $37$ and $63$ heads we are quite safe. The exact chance at $t=14$ is only about $0.007$, but the bound comes from a simple formula that holds for all $n$.' },
          { goal: 'Let the exact chance be larger than one of the bounds.', setup, impossible: true, check: () => 'both bounds are larger than the exact chance.', why: 'Both bounds are theorems. They can be far too large, but never too small.' },
          { goal: 'Let the bound of Chebyshev be below $1$ and better than that of Hoeffding.', setup, check: () => { const { chebyshev: c, hoeffding: h } = tails(n, t); return c >= 1 ? 'the bound of Chebyshev is not below $1$.' : c < h || 'Hoeffding is better here.'; }, hint: 'Take a distance a little larger than $\\sqrt n/2$.', why: 'Near the middle Chebyshev can win. Far away Hoeffding is much better, since $e^{-2t^2/n}$ falls faster than every power of $t$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
