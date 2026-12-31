// ABOUTME: The figures of the spectral graph theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/spectral-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { boundary, complete, components, cycle, degrees, drawGraph, edgeTaps, eigen, joined, laplacian, neighbours, pieces, round, sides, spectrum } from './graph-kit.mjs';
import { THICK, mid, paint, wash } from './plane-kit.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number]} Edge */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Lf for the Laplacian L = D − A: the sum of f(i) − f(j) over the neighbours j. @param {number[]} f @param {Edge[]} E */
export const applied = (f, E) => neighbours(f.length, E).map((N, i) => N.reduce((s, j) => s + f[i] - f[j], 0));
/** The sum of (f(i) − f(j))² over the edges. @param {number[]} f @param {Edge[]} E */
export const energy = (f, E) => E.reduce((s, [i, j]) => s + (f[i] - f[j]) ** 2, 0);
/** Edges between S and the rest, divided by the size of the smaller side; Infinity if one side is empty. @param {number} n @param {Edge[]} E @param {(i: number) => boolean} inside */
export function ratio(n, E, inside) { const k = Array.from({ length: n }, (_, i) => inside(i)).filter(Boolean).length, m = Math.min(k, n - k); return m ? boundary(E, inside) / m : Infinity; }
/** The smallest ratio of all cuts, by trying them all. @param {number} n @param {Edge[]} E */
export function best(n, E) { let b = Infinity; for (let m = 1; m < 2 ** (n - 1); m++) b = Math.min(b, ratio(n, E, (i) => !!((m >> i) & 1))); return b; }
/** The distribution of a walk from vertex 0 after t steps; with `pause` it stays with probability 1/2. @param {number} n @param {Edge[]} E @param {number} t @param {boolean} pause */
export function walk(n, E, t, pause) {
  const N = neighbours(n, E); let p = N.map((_, i) => +(i === 0));
  for (let s = 0; s < t; s++) { const q = p.map((x) => (pause ? x / 2 : 0)); p.forEach((x, i) => { for (const j of N[i]) q[j] += (x * (pause ? 0.5 : 1)) / N[i].length; }); p = q; }
  return p;
}
/** The distribution that a step does not change: degrees over their sum. @param {number} n @param {Edge[]} E */
export const steady = (n, E) => degrees(n, E).map((d) => d / (2 * E.length));
/** Half the sum of |p(i) − q(i)|. @param {number[]} p @param {number[]} q */
export const apart = (p, q) => p.reduce((s, x, i) => s + Math.abs(x - q[i]), 0) / 2;
/** Eigenvalues of the normalized Laplacian, and the second and third eigenvector as coordinates. The first one is kept as D^{1/2}1, also if 0 has more eigenvectors. @param {number} n @param {Edge[]} E */
export function embedding(n, E) {
  const u = degrees(n, E).map((d) => Math.sqrt(d / (2 * E.length))), { values, vectors } = eigen(laplacian(n, E, true).map((r, i) => r.map((x, j) => x - 2 * u[i] * u[j])));
  return { values: [0, ...values.slice(1)], at: vectors[1].map((x, i) => /** @type {Pt} */ ([x, vectors[2][i]])) };
}
/** The eigenvalues of L in order, and eigenvectors of which all but the first have the sum 0, also if 0 is an eigenvalue twice. @param {number} n @param {Edge[]} E */
export function fiedler(n, E) {
  const { values, vectors } = eigen(laplacian(n, E).map((r) => r.map((x) => x - 1)));
  return { values: [0, ...values.slice(1)], vectors };
}
/** Points in k groups (three or two) with the smallest sum of squared distances to the centres of the groups, by trying all. @param {Pt[]} at */
export function groups(at, k = 3) {
  const n = at.length; let least = Infinity, found = /** @type {number[]} */ ([]);
  for (let m = 0; m < k ** (n - 1); m++) {
    const g = [0]; for (let q = m, i = 1; i < n; i++) { g.push(q % k); q = Math.floor(q / k); }
    const c = [0, 1, 2].map(() => [0, 0, 0]); g.forEach((j, i) => { c[j][0] += at[i][0]; c[j][1] += at[i][1]; c[j][2]++; });
    const s = g.reduce((t, j, i) => t + (at[i][0] - c[j][0] / c[j][2]) ** 2 + (at[i][1] - c[j][1] / c[j][2]) ** 2, 0); if (s < least - 1e-9) { least = s; found = g; }
  }
  return found;
}

const FIVE = /** @type {Edge[]} */ ([[0, 1], [0, 2], [1, 2], [2, 3], [3, 4]]), PAIR = /** @type {Edge[]} */ ([...complete([0, 1, 2, 3]), ...complete([4, 5, 6, 7]), [3, 4]]), EIGHT = cycle([0, 1, 2, 3, 4, 5, 6, 7]);
/** Graphs on eight vertices with three edges at each. @type {Record<string, Edge[]>} */
export const CUBIC = { neck: [...EIGHT, [0, 2], [1, 3], [4, 6], [5, 7]], cross: [...EIGHT, [0, 4], [1, 5], [2, 6], [3, 7]] };
/** The graphs of the walk: the vertices, the edges and their places. @type {Record<string, { n: number, E: Edge[], at: Pt[] }>} */
export const WALKS = {
  six: { n: 6, E: cycle([0, 1, 2, 3, 4, 5]), at: round(6, 1.45) }, five: { n: 5, E: cycle([0, 1, 2, 3, 4]), at: round(5, 1.45) },
  bells: { n: 6, E: [...complete([0, 1, 2]), ...complete([3, 4, 5]), [2, 3]], at: [[-2.3, 1.1], [-2.3, -1.1], [-0.8, 0], [0.8, 0], [2.3, 1.1], [2.3, -1.1]] },
};
export const TRIPLE = /** @type {Edge[]} */ ([...complete([0, 1, 2]), ...complete([3, 4, 5]), ...complete([6, 7, 8]), [2, 3], [5, 6], [0, 8]]);

const HUES = ['blue', 'orange', 'green', 'pink', 'violet', 'cyan'], close = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) < 1e-6, list = (/** @type {number[]} */ v, k = 2) => v.map((x) => num(x, k)).join(', '), same = (/** @type {Edge[]} */ E, /** @type {Edge[]} */ F) => F.every(([i, j]) => joined(E, i, j));

export const FIGURES = {
  // Values on the vertices, L f and the energy.
  energy: {
    height: 330,
    desc: 'A graph with five vertices: a triangle a, b, c and a path from c to d and e. Each vertex carries a whole number from 0 to 3. An edge is thicker if the numbers at its ends differ more, and its squared difference stands beside it.',
    draw(fig) {
      const P = fig.plane(290, 116, 78, 3.2, 1.42, true), at = /** @type {Pt[]} */ ([[-2.5, 0.95], [-2.5, -0.95], [-0.9, 0], [0.9, 0], [2.5, 0]]), start = [1, 0, 2, 3, 1]; let f = [...start];
      const change = () => { goals.update(); draw(); }, L = () => applied(f, FIVE), beside = /** @type {Pt[]} */ ([[-18, 5], [10, -12], [10, 24], [0, -12], [0, -12]]);
      function draw() {
        fig.clear(); const l = L();
        drawGraph(P, at, FIVE, { s: (i) => String(f[i]), r: 16, reach: 0.4, color: (i) => (l[i] > 0 ? 'orange' : l[i] < 0 ? 'blue' : 'green'), line: ([i, j]) => ({ color: f[i] === f[j] ? 'line' : 'yellow', width: 2 + 2 * Math.abs(f[i] - f[j]) }), tap: (i) => { f = f.map((x, k) => (k === i ? (x + 1) % 4 : x)); change(); }, say: (i) => `the value at ${'abcde'[i]}: ${f[i]}` });
        FIVE.forEach(([i, j], k) => P.text([(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2], String((f[i] - f[j]) ** 2), { 'font-size': 13, ...mid(f[i] === f[j] ? 'mute' : 'yellow') }, ...beside[k]));
        at.forEach((z, i) => P.text(z, 'abcde'[i], { 'font-size': 14, ...mid('mute') }, i < 2 ? -27 : 0, i < 2 ? 5 : 34));
        fig.write(290, 258, `Lf = (${list(l)}) at a, b, c, d, e`, THICK); fig.write(290, 286, `the sum of these five values is ${num(l.reduce((s, x) => s + x, 0))}`, mid('mute')); fig.write(290, 314, `energy = ${FIVE.map(([i, j]) => (f[i] - f[j]) ** 2).join(' + ')} = ${energy(f, FIVE)}`, { ...THICK, ...mid('yellow') });
      }
      const flat = () => f.every((x) => x === f[0]), setup = () => { f = [...start]; };
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Make no value of $Lf$ negative and at least one positive.', setup, impossible: true, check: () => (L().every((x) => x >= 0) ? 'all values of $Lf$ are $0$.' : 'one value of $Lf$ is negative.'), why: 'An edge $\\{i,j\\}$ adds $f(i)-f(j)$ at $i$ and $f(j)-f(i)$ at $j$. Together this is $0$, so the values of $Lf$ always have the sum $0$.' },
          { goal: 'Let $f$ not be constant, and make its energy as small as possible for whole numbers.', setup, check: () => (flat() ? '$f$ is constant.' : energy(f, FIVE) === 1 || `the energy is $${energy(f, FIVE)}$.`), hint: 'At how many edges must the value change?', why: 'Only one edge has different ends, and it is not in the triangle. If the value changes on the way round a triangle, it must change back.' },
          { goal: 'Make $Lf$ zero at $c$, although $c$ has another value than each of its neighbours.', setup, check: () => (L()[2] ? `$Lf$ is $${L()[2]}$ at $c$.` : [0, 1, 3].every((i) => f[i] !== f[2]) || 'a neighbour of $c$ has the same value.'), hint: 'Choose the values of the neighbours first. Which value at $c$ makes $Lf$ zero?', why: '$(Lf)(c)=3f(c)-f(a)-f(b)-f(d)$. This is $0$ exactly when $f(c)$ is the mean of the values at the neighbours.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Components and the eigenvalue 0.
  zeros: {
    height: 400,
    desc: 'Six vertices on a circle with edges that can be added and removed. Each connected component has its own colour. Below, the six eigenvalues of the Laplacian are dots on an axis from 0 to 6.',
    draw(fig) {
      const P = fig.plane(290, 118, 68, 2.7, 1.68, true), A = fig.plane(290, 289, 68, 2.7, 0.78, true), at = round(6, 1.35, [0, 0], 1 / 12), START = /** @type {Edge[]} */ ([[0, 1], [1, 2], [3, 4]]); let E = START;
      const change = () => { goals.update(); draw(); }, taps = edgeTaps(() => E, (F) => { E = F; }, () => change());
      function draw() {
        fig.clear(); const c = components(6, E), k = pieces(6, E), { values } = eigen(laplacian(6, E));
        drawGraph(P, at, E, { pick: taps.pick, color: (i) => HUES[c[i]], line: ([i]) => ({ color: HUES[c[i]], width: 3 }), tap: taps.tap });
        spectrum(A, values, { x: (v) => -2.5 + (5 * v) / 6, y: -0.35, max: 6, color: (v) => (v ? 'violet' : 'yellow'), up: 0.17 });
        fig.write(290, 362, taps.note, mid(taps.pick < 0 ? 'mute' : 'yellow')); fig.write(290, 388, `${E.length} edge${E.length === 1 ? '' : 's'}, ${k} component${k === 1 ? '' : 's'}, eigenvalue 0: ${k === 1 ? 'once' : `${k} times`}`, THICK);
      }
      const k = () => pieces(6, E), setup = () => { E = START; taps.pick = -1; }, now = () => `there ${E.length === 1 ? 'is one edge' : `are $${E.length}$ edges`}, and $0$ appears ${k() === 1 ? 'once' : `$${k()}$ times`}.`;
      const goals = fig.goals({
        state: () => E,
        targets: [
          { goal: 'Add one edge so that $0$ still appears three times.', setup, check: () => (E.length === 4 && same(E, START) && k() === 3) || now(), hint: 'The new edge must not join two components.', why: 'An edge inside a component closes a cycle. The components stay the same, and so does the number of zeros. The other eigenvalues change.' },
          { goal: 'With four edges, let $0$ appear only once.', setup, impossible: true, check: () => now(), why: 'Without edges there are six components, and each new edge can join only two of them. So four edges leave at least two components, and $0$ appears at least twice.' },
          { goal: 'Let $0$ appear only once, with as few edges as possible.', setup, check: () => (k() === 1 && E.length === 5) || now(), hint: 'Each edge must join two components.', why: 'A connected graph with $n$ vertices and $n-1$ edges is a tree. No edge is wasted on a cycle.' },
        ],
        onSelect: () => { taps.pick = -1; draw(); },
      });
      draw();
    },
  },
  // Two clusters, the Fiedler vector and the best cut.
  cut: {
    height: 470,
    desc: 'Two groups of four vertices, completely joined inside, with one edge between the groups. Edges can be added and removed. Below, a bar for each vertex shows its value in the Fiedler vector. The colour of a vertex shows the sign of this value.',
    draw(fig) {
      const P = fig.plane(290, 128, 62, 3, 1.95, true), B = fig.plane(290, 316, 62, 3, 0.98, true), at = /** @type {Pt[]} */ ([[-2.4, 1.5], [-2.4, -1.5], [-0.95, -0.9], [-0.95, 0.9], [0.95, 0.9], [0.95, -0.9], [2.4, -1.5], [2.4, 1.5]]), first = eigen(laplacian(8, PAIR)).values[1]; let E = PAIR;
      const change = () => { goals.update(); draw(); }, taps = edgeTaps(() => E, (F) => { E = F; }, () => change()), spec = () => fiedler(8, E);
      function draw() {
        fig.clear(); const { values, vectors } = spec(), l = values[1], u = vectors[1], unique = values[2] - l > 1e-6, sign = (/** @type {number} */ i) => (!unique || Math.abs(u[i]) < 1e-6 ? 'mute' : u[i] > 0 ? 'blue' : 'orange'), across = (/** @type {number} */ i) => u[i] > 1e-6;
        drawGraph(P, at, E, { pick: taps.pick, color: sign, line: ([i, j]) => (unique && across(i) !== across(j) ? { color: 'pink', width: 4 } : null), tap: taps.tap });
        B.path([[-2.8, 0], [2.8, 0]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        if (unique) u.forEach((x, i) => { const c = -2.45 + 0.7 * i; B.cell(c - 0.2, Math.min(0, x), 0.4, Math.abs(x), wash(sign(i), 65)); B.text([c, 0], String(i + 1), { 'font-size': 13, ...mid('mute') }, 0, x >= 0 ? 17 : -8); });
        else B.text([0, 0.35], 'more than one vector fits', { 'font-size': 14, ...mid('mute') }, 0, 5);
        const b = best(8, E), r = ratio(8, E, across), k = boundary(E, across);
        fig.write(290, 396, taps.note, mid(taps.pick < 0 ? 'mute' : 'yellow')); fig.write(290, 424, unique ? `λ_2 = ${num(l)}, cut by colour: ${k} / ${Math.min(...[0, 1].map((s) => u.filter((x) => +(x > 1e-6) === s).length))} = ${num(r)}` : `λ_2 = ${num(l)}`, THICK); fig.write(290, 452, `the smallest ratio of all cuts is ${num(b)}`, mid(unique && close(b, r) ? 'green' : 'mute'));
      }
      const l = () => spec().values[1], setup = () => { E = PAIR; taps.pick = -1; };
      const goals = fig.goals({
        state: () => E,
        targets: [
          { goal: 'Make $\\lambda_2$ larger than $1$. Leave the edges inside the two groups.', setup, check: () => (!same(E, PAIR.slice(0, 12)) ? 'an edge inside a group is missing.' : l() > 1 + 1e-6 || `$\\lambda_2\\approx${num(l())}$.`), hint: 'Add edges between the groups, at different vertices.', why: 'Each edge between the groups makes it more expensive to give them different values. So $\\lambda_2$ grows with the number of these edges.' },
          { goal: 'Make $\\lambda_2=0$ with one change.', setup, check: () => (l() < 1e-9 ? E.length === 12 || 'more than one edge has changed.' : `$\\lambda_2\\approx${num(l())}$.`), hint: 'When does $0$ appear twice?', why: 'Without the edge between the groups there are two components. So $0$ is an eigenvalue twice, and $\\lambda_2=0$.' },
          { goal: 'Add an edge, or several, so that $\\lambda_2$ gets smaller than at the start.', setup, impossible: true, check: () => (!same(E, PAIR) ? 'an edge of the start is missing.' : E.length === 13 ? 'add an edge.' : l() > first + 1e-6 ? '$\\lambda_2$ is larger than at the start.' : '$\\lambda_2$ is the same as at the start.'), why: 'A new edge adds a square to the energy of every $f$. No energy gets smaller, so the minimum does not get smaller either.' },
        ],
        onSelect: () => { taps.pick = -1; draw(); },
      });
      draw();
    },
  },
  // Cheeger's inequality on two cubic graphs.
  cheeger: {
    height: 420,
    desc: 'A graph with eight vertices on a circle and three edges at each vertex. The reader chooses a set S of vertices, and the edges that leave S are marked. Below, an axis shows the ratio of S and the two bounds that come from the second eigenvalue.',
    draw(fig) {
      const P = fig.plane(290, 128, 68, 2.75, 1.82, true), A = fig.plane(290, 298, 68, 2.75, 0.62, true), at = round(8, 1.5, [0, 0], 1 / 16); let g = 'neck', S = /** @type {number[]} */ ([0]);
      const change = () => { goals.update(); draw(); }, b = fig.choice('ch-g', () => g, (/** @type {string} */ k) => { g = k; change(); }), inS = (/** @type {number} */ i) => S.includes(i), r = () => (S.length ? ratio(8, CUBIC[g], inS) : Infinity), x = (/** @type {number} */ v) => -2.5 + (5 * v) / 4;
      function draw() {
        b(); fig.clear(); const E = CUBIC[g], l = eigen(laplacian(8, E)).values[1], low = l / 2, high = Math.sqrt(6 * l), v = r(), big = S.length > 4;
        drawGraph(P, at, E, { color: (i) => (inS(i) ? 'yellow' : 'blue'), line: ([i, j]) => (inS(i) !== inS(j) ? { color: 'pink', width: 4 } : null), tap: (i) => { S = inS(i) ? S.filter((j) => j !== i) : [...S, i]; change(); }, on: inS });
        A.cell(x(low), -0.05, x(high) - x(low), 0.22, wash('green', 40)); spectrum(A, [], { x, y: -0.05, max: 4 });
        A.text([x(low), 0.17], 'λ_2/2', { 'font-size': 13, ...mid('green') }, 0, -6); A.text([x(high), 0.17], '√(6λ_2)', { 'font-size': 13, ...mid('green') }, 0, -6);
        if (v < Infinity && !big) A.dot([x(v), -0.05], 7, paint('pink'));
        const k = boundary(E, inS); fig.write(290, 370, big ? 'S has more than half of the vertices' : S.length ? `|∂S| / |S| = ${k}/${S.length} = ${num(v)}` : 'S is empty', { ...THICK, ...mid(big || !S.length ? 'mute' : 'pink') }); fig.write(290, 398, `λ_2 = ${num(l)}, so h(G) is between ${num(low)} and ${num(high)}`, mid('green'));
      }
      const setup = (/** @type {string} */ k) => () => { g = k; S = [0]; }, need = (/** @type {string} */ k) => g !== k && `choose the ${k === 'neck' ? 'first' : 'second'} graph.`, now = () => (S.length > 4 ? '$S$ is too large.' : S.length ? `the ratio is $${num(r())}$.` : '$S$ is empty.');
      const goals = fig.goals({
        state: () => [g, S],
        targets: [
          { goal: 'In the first graph, find a set $S$ with ratio $1/2$.', setup: setup('neck'), check: () => need('neck') || (S.length <= 4 && close(r(), 0.5)) || now(), hint: 'Take four vertices with many edges between them.', why: 'Only two edges leave this half. No other set does better, so $h(G)=1/2$. The lower bound is $\\lambda_2/2\\approx0.38$.' },
          { goal: 'In the second graph, find a set $S$ with a ratio smaller than $1$.', setup: setup('cross'), impossible: true, check: () => need('cross') || now(), why: 'Here $\\lambda_2=2$, and no ratio is smaller than $\\lambda_2/2=1$. One eigenvalue speaks about all $162$ sets with at most half of the vertices.' },
          { goal: 'In the first graph, find a set with at least two vertices and ratio $3$.', setup: setup('neck'), check: () => need('neck') || (S.length > 1 && S.length <= 4 && close(r(), 3)) || (S.length < 2 ? 'take at least two vertices.' : now()), hint: 'No edge may stay inside $S$.', why: 'All three edges at each vertex leave the set. So a set can be chosen badly. The number $h(G)$ asks for the best one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A random walk, with and without pauses.
  walk: {
    height: 382,
    desc: 'A graph with five or six vertices. The size of each disc shows the probability that the walk is at this vertex after the chosen number of steps, and the number beside it is this probability in percent.',
    draw(fig) {
      const P = fig.plane(290, 157, 62, 3.1, 2.5, true), slider = fig.control('wa-t', 1); let g = 'six', pause = false, t = 1;
      const change = () => { goals.update(); draw(); }, b = fig.choice('wa-g', () => g, (/** @type {string} */ k) => { g = k; change(); }), c = fig.choice('wa-p', () => pause, (/** @type {string} */ k) => { pause = k === 'true'; change(); }); slider.addEventListener('input', () => { t = +slider.value; change(); });
      const D = () => { const { n, E } = WALKS[g]; return apart(walk(n, E, t, pause), steady(n, E)); };
      function draw() {
        b(); c(); slider.value = String(t); fig.control('wa-t-v').textContent = String(t); fig.clear(); const { n, E, at } = WALKS[g], p = walk(n, E, t, pause);
        drawGraph(P, at, E, { s: () => '', r: (i) => 3 + 20 * Math.sqrt(p[i]), color: (i) => (i ? 'blue' : 'yellow') });
        at.forEach((z, i) => { const l = Math.hypot(z[0], z[1]) || 1, bells = g === 'bells', o = bells ? [0, z[1] ? Math.sign(z[1]) : -1] : [z[0] / l, z[1] / l]; const s = Math.max(14, 3 + 20 * Math.sqrt(p[i])); P.text(z, `${num(100 * p[i], 0)}%`, { 'font-size': 14 }, (20 + s) * o[0], -(12 + s) * o[1] + 5); });
        const d = D(); fig.write(290, 336, `after ${t} step${t === 1 ? '' : 's'} the distance is ${num(d, 3)}`, { ...THICK, ...mid(d < 0.1 ? 'green' : 'ink') }); fig.write(290, 364, `the largest value of |1 − ν| is ${num(pace(n, E, pause), 3)}`, mid('mute'));
      }
      const setup = (/** @type {string} */ k, /** @type {boolean} */ q, /** @type {number} */ s) => () => { g = k; pause = q; t = s; }, now = () => `the distance is $${num(D(), 3)}$.`;
      const goals = fig.goals({
        state: () => [g, pause, t],
        targets: [
          { goal: 'Get the distance below $0.1$ after at most five steps.', setup: setup('six', false, 1), check: () => (t > 5 ? 'these are more than five steps.' : D() < 0.1 || now()), hint: 'Try each graph, with and without pauses.', why: 'With pauses on the cycle of five the largest $|1-\\nu|$ is about $0.65$. After five steps this gives a factor of about $0.12$.' },
          { goal: 'On the cycle of six without pauses, get the distance below $0.5$.', setup: setup('six', false, 1), impossible: true, check: () => (g !== 'six' ? 'choose the cycle of six.' : pause ? 'choose the walk without pauses.' : now()), why: 'After an even number of steps the walk is at one of three vertices, after an odd number at one of the other three. So half of the vertices always have probability $0$.' },
          { goal: 'On the two triangles with pauses, get the distance below $0.1$.', setup: setup('bells', true, 5), check: () => (g !== 'bells' ? 'choose the two triangles.' : !pause ? 'choose the walk with pauses.' : D() < 0.1 || now()), hint: 'Be patient.', why: 'The walk must find the one edge between the triangles. The second eigenvalue is small, $\\nu_2\\approx0.2$, and with pauses only half of it counts.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The largest eigenvalue 2 and the two sides of a bipartite graph.
  two: {
    height: 400,
    desc: 'Six vertices on a circle with edges that can be added and removed. If the graph is bipartite, its two sides have two colours. Below, the eigenvalues of the normalized Laplacian are dots on an axis from 0 to 2.',
    draw(fig) {
      const P = fig.plane(290, 118, 68, 2.7, 1.68, true), A = fig.plane(290, 289, 68, 2.7, 0.78, true), at = round(6, 1.35, [0, 0], 1 / 12), ring = cycle([0, 1, 2, 3, 4, 5]), START = /** @type {Edge[]} */ ([...ring, [0, 2]]); let E = START;
      const change = () => { goals.update(); draw(); }, taps = edgeTaps(() => E, (F) => { E = F; }, () => change()), top = () => eigen(laplacian(6, E, true)).values[5];
      const triangle = () => E.some(([i, j]) => [0, 1, 2, 3, 4, 5].some((k) => joined(E, i, k) && joined(E, j, k)));
      function draw() {
        fig.clear(); const s = sides(6, E), { values } = eigen(laplacian(6, E, true)), is = close(values[5], 2);
        drawGraph(P, at, E, { pick: taps.pick, color: (i) => (s ? ['blue', 'orange'][s[i]] : 'mute'), line: () => ({ color: 'mute', width: 2.5 }), tap: taps.tap });
        spectrum(A, values, { x: (v) => -2.5 + 2.5 * v, y: -0.35, max: 2, color: (v) => (close(v, 2) ? 'green' : 'violet'), up: 0.17 });
        fig.write(290, 362, taps.note, mid(taps.pick < 0 ? 'mute' : 'yellow')); fig.write(290, 388, `${E.length} edge${E.length === 1 ? '' : 's'}, ${pieces(6, E) === 1 ? 'connected' : 'not connected'}, largest eigenvalue ${num(values[5])}`, { ...THICK, ...mid(is ? 'green' : 'ink') });
      }
      const setup = (/** @type {Edge[]} */ F) => () => { E = F; taps.pick = -1; }, now = () => (close(top(), 2) ? `the largest eigenvalue is $2$, with $${E.length}$ edges.` : `the largest eigenvalue is about $${num(top())}$.`), whole = () => pieces(6, E) > 1 && 'the graph is not connected.';
      const goals = fig.goals({
        state: () => E,
        targets: [
          { goal: 'Keep the graph connected and contain a triangle, and let the largest eigenvalue be $2$.', setup: setup(START), impossible: true, check: () => whole() || (triangle() ? now() : 'there is no triangle.'), why: 'The eigenvalue $2$ needs two sides, and each edge must go from one side to the other. On the way round a triangle we change the side three times, so we do not come back to the side where we began.' },
          { goal: 'Remove one edge so that the largest eigenvalue is $2$.', setup: setup(START), check: () => (E.length !== 6 || !same(START, E) ? 'remove exactly one edge.' : close(top(), 2) || now()), hint: 'Which edge is in every cycle with an odd number of edges?', why: 'What remains is a cycle with six edges. Now the vertices have two colours, and neighbours never have the same one.' },
          { goal: 'Keep the largest eigenvalue $2$, and use as many edges as possible.', setup: setup(ring), check: () => (!close(top(), 2) ? now() : whole() || E.length === 9 || `there are $${E.length}$ edges.`), hint: 'Join each blue vertex to each orange one.', why: 'With three vertices on each side there are $3\\cdot3=9$ edges. Other sizes give at most $2\\cdot4=8$.' },
        ],
        onSelect: () => { taps.pick = -1; draw(); },
      });
      draw();
    },
  },
  // Eigenvectors as coordinates.
  embed: {
    height: 500,
    desc: 'Nine vertices on a circle in three triangles, with one edge between any two triangles. Edges can be added and removed. Below, each vertex is a point whose coordinates are its values in the second and the third eigenvector. The colours show the groups that are found from these points: two if the largest gap is after the second eigenvalue, and otherwise three.',
    draw(fig) {
      const P = fig.plane(290, 124, 62, 2.9, 1.92, true), Q = fig.plane(290, 332, 230, 0.78, 0.36), at = round(9, 1.6, [0, 0], -1 / 9); let E = TRIPLE;
      const change = () => { goals.update(); draw(); }, taps = edgeTaps(() => E, (F) => { E = F; }, () => change()), M = () => embedding(9, E);
      const group = () => { const { values, at: z } = M(), g = gap(values) === 2 ? groups(z.map(([x]) => /** @type {Pt} */ ([x, 0])), 2) : groups(z), names = [g[0]]; for (const k of g) if (!names.includes(k)) names.push(k); return g.map((k) => names.indexOf(k)); }, isolated = () => degrees(9, E).some((d) => !d);
      const gap = (/** @type {number[]} */ v) => { let k = 1; for (let i = 1; i < 5; i++) if (v[i] - v[i - 1] > v[k] - v[k - 1] + 1e-6) k = i; return k; };
      function draw() {
        fig.clear(); if (isolated()) { drawGraph(P, at, E, { pick: taps.pick, color: () => 'mute', tap: taps.tap }); fig.write(290, 438, taps.note, mid(taps.pick < 0 ? 'mute' : 'yellow')); fig.write(290, 464, 'a vertex has no edge', { ...THICK, ...mid('pink') }); fig.write(290, 490, 'add an edge there', mid('mute')); return; }
        const { values, at: z } = M(), g = group(), color = (/** @type {number} */ i) => HUES[g[i]];
        drawGraph(P, at, E, { pick: taps.pick, color, line: ([i, j]) => (g[i] === g[j] ? { color: color(i), width: 2.5 } : null), tap: taps.tap });
        z.forEach((w, i) => Q.dot([w[0], w[1] * 0.42], 6, paint(color(i)), { stroke: 'var(--panel)', 'stroke-width': 1 }));
        const k = gap(values); fig.write(290, 438, taps.note, mid(taps.pick < 0 ? 'mute' : 'yellow')); fig.write(290, 464, `eigenvalues: ${list(values.slice(0, 5))}, …`, THICK); fig.write(290, 490, `the largest gap is after the ${['first', 'second', 'third', 'fourth'][k - 1]} one`, mid('violet'));
      }
      const setup = () => { E = TRIPLE; taps.pick = -1; };
      const goals = fig.goals({
        state: () => E,
        targets: [
          { goal: 'Change edges until vertex $3$ is in the group of $4,5,6$.', setup, check: () => { if (isolated()) return 'a vertex has no edge.'; const g = group(); return (g[2] === g[3] && g[3] === g[4] && g[4] === g[5] && g[2] !== g[0]) || (g[2] === g[0] ? 'vertex $3$ is still with vertex $1$.' : 'the groups are different ones.'); }, hint: 'Count the edges from vertex $3$ to each group.', why: 'A vertex lies near the vertices that it is joined to. The groups follow the edges, not the drawing.' },
          { goal: 'Let each triangle become a single point.', setup, check: () => { if (isolated()) return 'a vertex has no edge.'; const z = M().at; return [0, 3, 6].every((i) => [1, 2].every((k) => Math.hypot(z[i][0] - z[i + k][0], z[i][1] - z[i + k][1]) < 1e-6)) || 'the points of a triangle are still apart.'; }, hint: 'What holds the triangles together?', why: 'The simplest way is to remove all edges between the triangles. Then there are three components, $0$ appears three times, and its eigenvectors are constant on each triangle. A few edges between the triangles move the points only a little.' },
          { goal: 'Let the graph be connected, with two clear groups: the largest gap must be after the second eigenvalue.', setup, check: () => (isolated() ? 'a vertex has no edge.' : pieces(9, E) > 1 ? 'the graph is not connected.' : gap(M().values) === 2 || 'the largest gap is somewhere else.'), hint: 'Join two triangles by many edges, and the third one by few.', why: 'The graph now has two parts with few edges between them, and the picture shows two colours. Only one eigenvalue besides $\\nu_1=0$ is still small, so the graph has two groups.' },
        ],
        onSelect: () => { taps.pick = -1; draw(); },
      });
      draw();
    },
  },
};

/** The largest |1 − ν| over the eigenvalues ν ≠ ν₁ of the normalized Laplacian, for the walk with pauses with ν/2 in place of ν. @param {number} n @param {Edge[]} E @param {boolean} pause */
export function pace(n, E, pause) { const v = eigen(laplacian(n, E, true)).values.slice(1).map((x) => (pause ? x / 2 : x)); return Math.max(...v.map((x) => Math.abs(1 - x))); }
