// ABOUTME: The figures of the expanders page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/expander-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { boundary, drawGraph, eigen, laplacian } from './graph-kit.mjs';
import { THICK, corners, mid, paint, wash } from './plane-kit.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number]} Edge */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const NAMES = 'abcdefghijkl';
/** Two graphs with twelve vertices and three edges at each vertex. @type {Record<string, Edge[]>} */
export const TWELVE = {
  one: [[0, 7], [3, 7], [3, 10], [5, 10], [1, 5], [1, 8], [4, 8], [4, 11], [6, 11], [2, 6], [2, 9], [0, 9], [0, 3], [5, 7], [1, 10], [8, 11], [2, 4], [6, 9]],
  two: [[0, 7], [3, 7], [3, 10], [5, 10], [1, 5], [1, 8], [4, 8], [4, 11], [6, 11], [2, 6], [2, 9], [0, 9], [0, 1], [3, 4], [5, 6], [8, 9], [7, 11], [2, 10]],
};
/** Four triangles, any two joined by one edge. @type {Edge[]} */
export const FOUR = [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5], [6, 7], [7, 8], [6, 8], [9, 10], [10, 11], [9, 11], [2, 3], [5, 6], [8, 9], [0, 11], [1, 7], [4, 10]];
/** The second eigenvalue of L, and the vertices in the order of an eigenvector. @param {Edge[]} E */
export function sweep(E) {
  const { values, vectors } = eigen(laplacian(12, E)), f = vectors[1].map((x) => Math.round(x * 1e6));
  return { l: values[1], order: f.map((_, i) => i).sort((a, b) => f[a] - f[b] || a - b) };
}
export const PRIMES = [5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
/** The partner of x: 1/x, or −x. @param {string} rule @param {number} x @param {number} p */
export const partner = (rule, x, p) => { if (rule === 'minus' || !x) return (p - x) % p; let y = 1; while ((x * y) % p !== 1) y++; return y; };
/** Eigenvalues of A in decreasing order, for the points 0, …, p − 1 on a circle with one more edge at each of them. @param {string} rule @param {number} p */
export function circleSpectrum(rule, p) {
  const M = Array.from({ length: p }, () => /** @type {number[]} */ (Array(p).fill(0)));
  for (let x = 0; x < p; x++) for (const y of [(x + 1) % p, (x + p - 1) % p, partner(rule, x, p)]) M[x][y] += 1;
  return eigen(M).values.reverse();
}
const SPEC = /** @type {Map<string, number[]>} */ (new Map());
/** The same, computed once. @param {string} rule @param {number} p */
export const spec = (rule, p) => { const k = rule + p; if (!SPEC.has(k)) SPEC.set(k, circleSpectrum(rule, p)); return /** @type {number[]} */ (SPEC.get(k)); };
/** The eigenvalues of A for a prism over an m-gon. @param {number} m */
export const prism = (m) => Array.from({ length: m }, (_, j) => 2 * Math.cos((2 * Math.PI * j) / m)).flatMap((c) => [c + 1, c - 1]).sort((a, b) => b - a);
/** All eigenvalues except 3 and −3. @param {number[]} v */
export const inner = (v) => v.filter((x) => Math.abs(x) < 3 - 1e-6);
export const EDGE = 2 * Math.sqrt(2);
/** @param {number[]} v */
export const ramanujan = (v) => inner(v).every((x) => Math.abs(x) <= EDGE + 1e-9);
/** For each cell of a square with n × n cells the number of steps from the cell 0, 0. @param {string} rule @param {number} n */
export function steps(rule, n) {
  const d = Array(n * n).fill(Infinity), queue = [0], m = (/** @type {number} */ a) => ((a % n) + n) % n; d[0] = 0;
  for (const c of queue) { const x = c % n, y = Math.floor(c / n); for (const [u, v] of rule === 'near' ? [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] : [[x + 2 * y, y], [x - 2 * y, y], [x + 2 * y + 1, y], [x - 2 * y - 1, y], [x, y + 2 * x], [x, y - 2 * x], [x, y + 2 * x + 1], [x, y - 2 * x - 1]]) { const e = m(u) + n * m(v); if (d[e] === Infinity) { d[e] = d[c] + 1; queue.push(e); } } }
  return d;
}
/** One step of the zigzag product: a small step, a large one, a small one. A place is a cloud 0, …, 4 and a door 1, …, 4. @param {Pt} z @param {number} a @param {number} b @returns {Pt[]} */
export function zigzag([v, i], a, b) { const door = (/** @type {number} */ k) => ((k + 3) % 4) + 1, j = door(i + a), w = (v + j) % 5; return [[v, i], [v, j], [w, 5 - j], [w, door(5 - j + b)]]; }
/** The probability that all t vertices of a random walk lie in B, from a random start. @param {number[]} B @param {number} t */
export function stay(B, t) {
  let p = Array.from({ length: 12 }, (_, i) => (B.includes(i) ? 1 / 12 : 0));
  for (let s = 1; s < t; s++) { const q = Array(12).fill(0); for (const [i, j] of FOUR) { q[i] += p[j] / 3; q[j] += p[i] / 3; } p = q.map((x, i) => (B.includes(i) ? x : 0)); }
  return p.reduce((a, b) => a + b, 0);
}

// ---- drawing ----

const num = (/** @type {number} */ v, k = 2) => String(+v.toFixed(k)), many = (/** @type {number} */ n, /** @type {string} */ w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
const oval = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b, turn = 0) => Array.from({ length: n }, (_, i) => /** @type {Pt} */ ([a * Math.sin(2 * Math.PI * (i / n + turn)), b * Math.cos(2 * Math.PI * (i / n + turn))]));
const flip = (/** @type {number[]} */ S, /** @type {number} */ i) => (S.includes(i) ? S.filter((x) => x !== i) : [...S, i].sort((a, b) => a - b));
/** A number that may be very small. @param {number} x */
const small = (x) => (x === 0 ? '0' : x < 0.0001 ? 'less than 0.0001' : num(x, 4));
/** The value of a fraction, with the right sign before it. @param {number} a @param {number} b */
const value = (a, b) => `${a}/${b} ${Math.abs(a / b - +num(a / b)) < 1e-9 ? '=' : '≈'} ${num(a / b)}`;

/** @typedef {{ height: number, desc: string, draw: (fig: any) => void, last?: (fig: any) => void }} Figure */
/** @type {Record<string, Figure>} */
export const FIGURES = {
  // A set of vertices and the edges that leave it, in two graphs.
  cut: {
    height: 388,
    desc: 'A graph with twelve vertices a to l on an oval and three edges at each vertex. The reader chooses a set S of vertices. The edges that leave S are thick.',
    draw(fig) {
      const P = fig.plane(290, 150, 68, 3.1, 2.05, true), at = oval(12, 2.75, 1.7); let g = 'one', S = /** @type {number[]} */ ([0]);
      const change = () => { goals.update(); draw(); }, pick = fig.choice('xc-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), inS = (/** @type {number} */ i) => S.includes(i), out = () => boundary(TWELVE[g], inS), ok = () => S.length > 0 && S.length < 7;
      function draw() {
        pick(); fig.clear(); drawGraph(P, at, TWELVE[g], { s: (i) => NAMES[i], r: 12, color: (i) => (inS(i) ? 'orange' : 'blue'), line: ([i, j]) => (inS(i) !== inS(j) ? { color: 'pink', width: 4 } : inS(i) ? { color: 'orange', width: 3 } : null), tap: (i) => { S = flip(S, i); change(); }, on: inS, reach: 0.5, say: (i) => `vertex ${NAMES[i]}` });
        fig.write(290, 324, S.length ? `S has ${many(S.length, 'vertex', 'vertices')}` : 'S is empty', { ...THICK, ...mid('orange') }); fig.write(290, 349, `${many(out(), 'edge')} ${out() === 1 ? 'leaves' : 'leave'} S`, { ...THICK, ...mid('pink') });
        fig.write(290, 374, ok() ? `ratio: ${value(out(), S.length)}` : S.length ? 'S has more than half of them' : 'tap the vertices', mid(ok() ? 'ink' : 'mute'));
      }
      const setup = (/** @type {string} */ k) => () => { g = k; S = [0]; }, need = (/** @type {string} */ k) => g !== k && `choose the ${k === 'one' ? 'first' : 'second'} graph.`, now = () => (ok() ? `the ratio is $${num(out() / S.length)}$.` : S.length ? '$S$ may have at most six vertices.' : '$S$ is empty.');
      const goals = fig.goals({
        state: () => [g, S],
        targets: [
          { goal: 'In the first graph, find a set $S$ with a ratio of at most $\\frac12$.', setup: setup('one'), check: () => need('one') || (ok() && 2 * out() <= S.length) || now(), hint: 'Start with a triangle. Then add vertices that have two neighbours in $S$.', why: 'So the graph has a narrow place. The best set has six vertices, and only two edges leave it.' },
          { goal: 'In the second graph, find a set $S$ with a ratio smaller than $1$.', setup: setup('two'), impossible: true, check: () => need('two') || (ok() && out() < S.length) || now(), why: 'There are $2509$ sets with one to six vertices. A computer has gone through all of them, and no ratio is below $1$. Every set has many ways out.' },
          { goal: 'In the second graph, find a set of six vertices that all $18$ edges leave.', setup: setup('two'), check: () => need('two') || (S.length === 6 && out() === 18) || (S.length === 6 ? `$${out()}$ edges leave $S$.` : `$S$ has ${S.length === 1 ? '$1$ vertex' : `$${S.length}$ vertices`}.`), hint: 'Never take two neighbours.', why: 'Each edge goes from $S$ to the rest. So this graph is bipartite: its vertices can have two colours, and neighbours have different ones.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points on a circle, joined with −x or with 1/x.
  circle: {
    height: 420,
    desc: 'The numbers 0 to p − 1 on a circle. Neighbours are joined, and each number x is also joined with −x or with 1/x. Below stands the second eigenvalue for both rules.',
    draw(fig) {
      const P = fig.plane(290, 148, 68, 2.2, 2.05, true), N = fig.control('xq-p', 4); let rule = 'minus', k = 4;
      const change = () => { goals.update(); draw(); }, pick = fig.choice('xq-r', () => rule, (/** @type {string} */ v) => { rule = v; change(); }), l = (/** @type {string} */ r) => 3 - spec(r, PRIMES[k - 1])[1];
      N.addEventListener('input', () => { k = +N.value; change(); });
      function draw() {
        const p = PRIMES[k - 1], at = oval(p, 1.62, 1.62); pick(); N.value = String(k); fig.control('xq-p-v').textContent = String(p); fig.clear();
        P.path([...at, at[0]], { stroke: paint('mute'), 'stroke-width': 2 }); let loops = 0;
        at.forEach((z, x) => { const y = partner(rule, x, p); if (y === x) loops++; else if (x < y) P.path([z, at[y]], { stroke: paint('orange'), 'stroke-width': 1.8 }); });
        at.forEach((z, x) => { const own = partner(rule, x, p) === x; P.dot(z, p > 40 ? 3.5 : 5, paint(own ? 'green' : 'blue')); }); P.text(at[0], '0', { ...THICK, 'font-size': 14 }, 0, -8);
        fig.write(290, 326, `p = ${p}, own partner: ${many(loops, 'point')}`, mid('green')); fig.write(290, 352, `partner −x:  λ_2 ≈ ${num(l('minus'), 3)}`, { ...(rule === 'minus' ? THICK : {}), ...mid(rule === 'minus' ? 'orange' : 'mute') }); fig.write(290, 377, `partner 1/x:  λ_2 ≈ ${num(l('inverse'), 3)}`, { ...(rule === 'inverse' ? THICK : {}), ...mid(rule === 'inverse' ? 'orange' : 'mute') });
        fig.write(290, 404, `quotient: ${num(l('inverse') / l('minus'), 1)}`, mid('ink'));
      }
      const setup = (/** @type {string} */ r, /** @type {number} */ i) => () => { rule = r; k = i; }, now = (/** @type {string} */ r) => `$\\lambda_2$ is about $${num(l(r), 3)}$.`;
      const goals = fig.goals({
        state: () => [rule, k],
        targets: [
          { goal: 'With the partner $-x$, make $\\lambda_2$ smaller than $0.05$.', setup: setup('minus', 4), check: () => (rule !== 'minus' ? 'choose the partner $-x$.' : l('minus') < 0.05 || now('minus')), hint: 'Move the slider.', why: 'All new edges are parallel. So the graph is long and narrow like a ladder, and a cut between the upper and the lower half costs only two edges. Here $\\lambda_2=2-2\\cos(2\\pi/p)$, which goes to $0$.' },
          { goal: 'With the partner $1/x$, make $\\lambda_2$ smaller than $0.05$.', setup: setup('inverse', 8), impossible: true, check: () => (rule !== 'inverse' ? 'choose the partner $1/x$.' : l('inverse') < 0.05 || now('inverse')), why: 'The smallest value here is about $0.178$, for $p=41$. The new edges run in all directions. A deep theorem says that $\\lambda_2$ stays above one positive number for all primes.' },
          { goal: 'Find a prime for which $\\lambda_2$ is at least ten times as large with $1/x$ as with $-x$.', setup: setup('inverse', 4), check: () => l('inverse') >= 10 * l('minus') || `the quotient is about $${num(l('inverse') / l('minus'), 1)}$.`, hint: 'One value goes to $0$, and the other does not.', why: 'Both graphs have the same size and three edges at each point. Only the partners differ.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The vertices in the order of an eigenvector, and a cut between them.
  sweep: {
    height: 372,
    desc: 'The twelve vertices of a graph in a row, in the order of their values in an eigenvector. The edges are arcs above the row. A dashed line cuts the row, and the arcs that cross it are thick.',
    draw(fig) {
      const P = fig.plane(290, 145, 68, 3.15, 2, true), N = fig.control('xs-k', 2); let g = 'one', k = 2;
      const change = () => { goals.update(); draw(); }, pick = fig.choice('xs-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), W = { one: sweep(TWELVE.one), two: sweep(TWELVE.two) }, X = (/** @type {number} */ i) => -2.86 + 0.52 * i;
      const now2 = () => { const { order, l } = W[/** @type {'one' | 'two'} */ (g)], place = NAMES.split('').map((_, i) => order.indexOf(i)), n = boundary(TWELVE[g], (i) => place[i] < k), m = Math.min(k, 12 - k); return { order, l, place, n, m, r: n / m }; };
      N.addEventListener('input', () => { k = +N.value; change(); });
      function draw() {
        const { order, l, place, n, m } = now2(); pick(); N.value = String(k); fig.control('xs-k-v').textContent = String(k); fig.clear();
        for (const [i, j] of TWELVE[g]) { const a = Math.min(place[i], place[j]), b = Math.max(place[i], place[j]), c = (X(a) + X(b)) / 2, w = (X(b) - X(a)) / 2, over = a < k && b >= k; P.path(Array.from({ length: 21 }, (_, s) => /** @type {Pt} */ ([c - w * Math.cos((Math.PI * s) / 20), -1.35 + 1.12 * w * Math.sin((Math.PI * s) / 20)])), { stroke: paint(over ? 'pink' : 'mute'), 'stroke-width': over ? 3.5 : 1.8 }); }
        P.path([[X(k) - 0.26, -1.85], [X(k) - 0.26, 1.9]], { stroke: paint('yellow'), 'stroke-width': 2.5, 'stroke-dasharray': '6 5' });
        order.forEach((v, i) => { const c = i < k ? 'orange' : 'blue', z = /** @type {Pt} */ ([X(i), -1.35]); P.dot(z, 10, 'var(--panel)'); P.dot(z, 10, wash(c, 22), { stroke: paint(c), 'stroke-width': 2 }); P.text(z, NAMES[v], { ...THICK, 'font-size': 13 }, 0, 4.5); });
        fig.write(290, 306, `${n} edges cross, ratio ${value(n, m)}`, { ...THICK, ...mid('pink') }); fig.write(290, 332, `λ_2 ≈ ${num(l, 3)}, half of it: ${num(l / 2, 3)}`, mid('ink')); fig.write(290, 358, `upper bound √(6λ_2) ≈ ${num(Math.sqrt(6 * l))}`, mid('mute'));
      }
      const setup = (/** @type {string} */ q) => () => { g = q; k = 2; }, now = () => `the ratio is $${num(now2().r)}$.`, need = (/** @type {string} */ q) => g !== q && `choose the ${q === 'one' ? 'first' : 'second'} graph.`;
      const goals = fig.goals({
        state: () => [g, k],
        targets: [
          { goal: 'In the first graph, find the cut with the smallest ratio.', setup: setup('one'), check: () => need('one') || k === 6 || now(), hint: 'Where do the fewest arcs cross the line?', why: 'Six vertices on each side, and two edges between them. The eigenvector has found the narrow place that was hidden in the first figure.' },
          { goal: 'In the first graph, find a cut with a ratio smaller than $\\frac12\\lambda_2$.', setup: setup('one'), impossible: true, check: () => need('one') || now2().r < now2().l / 2 || now(), why: 'By the theorem of section 2 no set at all has such a ratio. Here $\\frac12\\lambda_2\\approx0.219$, and the best ratio is $\\frac13$.' },
          { goal: 'In the second graph, find a cut with the ratio $1$.', setup: setup('two'), check: () => need('two') || Math.abs(now2().r - 1) < 1e-9 || now(), hint: 'Put the line near the middle.', why: 'No set of this graph has a smaller ratio. The second graph has $\\lambda_2\\approx1.27$, about three times as much as the first one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far one gets in t steps.
  reach: {
    height: 408,
    desc: 'A square with 13 × 13 cells. The cells that can be reached from the middle after the chosen number of steps are filled, those of the last step in another colour.',
    draw(fig) {
      const n = 13, P = fig.plane(290, 160, 22, 7.2, 7.1, true), N = fig.control('xr-t', 2), D = { near: steps('near', n), shear: steps('shear', n) }; let rule = 'near', t = 2;
      const change = () => { goals.update(); draw(); }, pick = fig.choice('xr-r', () => rule, (/** @type {string} */ v) => { rule = v; change(); }), d = () => D[/** @type {'near' | 'shear'} */ (rule)], count = () => d().filter((x) => x <= t).length;
      N.addEventListener('input', () => { t = +N.value; change(); });
      function draw() {
        pick(); N.value = String(t); fig.control('xr-t-v').textContent = String(t); fig.clear(); const e = d();
        for (let x = -6; x < 7; x++) for (let y = -6; y < 7; y++) { const s = e[((x + n) % n) + n * ((y + n) % n)], c = s > t ? '' : s === 0 ? 'green' : s === t ? 'orange' : 'blue'; P.path(corners(x - 0.5, y - 0.5, 1, 1), { close: 1, stroke: paint('line'), 'stroke-width': 1, fill: c ? wash(c, c === 'blue' ? 45 : 75) : 'none' }); }
        fig.write(290, 344, `after ${many(t, 'step')}: ${many(count(), 'cell')} of 169`, { ...THICK, ...mid(count() === 169 ? 'green' : 'ink') }); fig.write(290, 370, `new in the last step: ${t ? e.filter((s) => s === t).length : 1}`, { ...THICK, ...mid('orange') }); fig.write(290, 396, rule === 'near' ? 'steps to the four neighbours' : 'steps of Margulis', mid('mute'));
      }
      const setup = (/** @type {string} */ r) => () => { rule = r; t = 2; }, now = () => `$${count()}$ cells are reached.`, need = (/** @type {string} */ r) => rule !== r && `choose the ${r === 'near' ? 'steps to the neighbours' : 'steps of Margulis'}.`;
      const goals = fig.goals({
        state: () => [rule, t],
        targets: [
          { goal: 'Take steps to the neighbours, and reach all $169$ cells in at most ten steps.', setup: setup('near'), impossible: true, check: () => need('near') || (t > 10 ? 'these are more than ten steps.' : count() === 169 || now()), why: 'To a corner one must go six cells to the side and six up or down. In a square with $n\\times n$ cells one needs about $n$ steps.' },
          { goal: 'Take the steps of Margulis, and reach all $169$ cells with as few steps as possible.', setup: setup('shear'), check: () => need('shear') || t === 6 || (count() === 169 ? 'fewer steps are enough.' : now()), hint: 'Look at the first line below the square.', why: 'Six steps are enough. After three steps already more than half of the cells are reached.' },
          { goal: 'Take steps to the neighbours, and reach more than half of the cells with as few steps as possible.', setup: setup('near'), check: () => need('near') || t === 6 || (count() > 84 ? 'fewer steps are enough.' : now()), hint: 'Half of $169$ is $84.5$.', why: 'After $t\\le6$ steps we have $2t^2+2t+1$ cells, here $85$. This grows only like a square, not like a power $c^t$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Small step, large step, small step.
  zigzag: {
    height: 420,
    desc: 'Five clouds A to E with four numbered doors each. In a cloud the doors form a cycle. Each door is also joined with a door of another cloud. The next zigzag step is drawn as a thick path with three edges.',
    draw(fig) {
      const P = fig.plane(290, 160, 68, 3.1, 2.25, true), C = oval(5, 2.35, 1.5).map(([x, y]) => /** @type {Pt} */ ([x, y - 0.12])), door = (/** @type {Pt} */ [v, i]) => /** @type {Pt} */ ([C[v][0] + [-0.4, 0.4, 0.4, -0.4][i - 1], C[v][1] + [0.4, 0.4, -0.4, -0.4][i - 1]]), say = (/** @type {Pt} */ [v, i]) => 'ABCDE'[v] + i;
      let z = /** @type {Pt} */ ([0, 1]), a = -1, b = -1, t = 0; const change = () => { goals.update(); draw(); };
      const pa = fig.choice('xz-a', () => String(a), (/** @type {string} */ v) => { a = +v; change(); }), pb = fig.choice('xz-b', () => String(b), (/** @type {string} */ v) => { b = +v; change(); });
      fig.press('xz-go', (/** @type {string} */ v) => { if (v === 'go') { z = zigzag(z, a, b)[3]; t++; } else { z = [0, 1]; t = 0; } change(); });
      function draw() {
        pa(); pb(); fig.clear(); const W = zigzag(z, a, b);
        for (let v = 0; v < 5; v++) for (const j of [1, 2]) P.path([door([v, j]), door([(v + j) % 5, 5 - j])], { stroke: paint('mute'), 'stroke-width': 1.5 });
        for (let v = 0; v < 5; v++) P.path([1, 2, 3, 4].map((i) => door([v, i])), { close: 1, stroke: paint('blue'), 'stroke-width': 2, fill: wash('blue', 8) });
        P.path(W.map(door), { stroke: paint('orange'), 'stroke-width': 4.5 });
        for (let v = 0; v < 5; v++) { P.text(C[v], 'ABCDE'[v], { ...THICK, 'font-size': 15 }, 0, 5); for (let i = 1; i < 5; i++) { const here = v === z[0] && i === z[1], end = v === W[3][0] && i === W[3][1], c = here ? 'green' : end ? 'orange' : 'blue'; P.dot(door([v, i]), 8, 'var(--panel)'); P.dot(door([v, i]), 8, wash(c, here || end ? 45 : 12), { stroke: paint(c), 'stroke-width': here || end ? 3 : 1.5 }); P.text(door([v, i]), String(i), { ...THICK, 'font-size': 12 }, 0, 4); } }
        fig.write(290, 350, `you are at ${say(z)} after ${many(t, 'step')}`, { ...THICK, ...mid('green') }); fig.write(290, 377, `next step: ${W.map(say).join(' – ')}`, { ...THICK, ...mid('orange') }); fig.write(290, 404, 'small, large, small', mid('mute'));
      }
      const setup = () => { z = [0, 1]; a = -1; b = -1; t = 0; }, at = (/** @type {number} */ v, /** @type {number} */ k) => () => (z[0] === v && t === k) || (t > k ? 'these are too many steps. Start again.' : `you are in the cloud $${'ABCDE'[z[0]]}$ after ${t === 1 ? '$1$ step' : `$${t}$ steps`}.`);
      const goals = fig.goals({
        state: () => [z, a, b, t],
        targets: [
          { goal: 'From $A1$ go to the cloud $C$ with one step.', setup, check: at(2, 1), hint: 'Through which door does one get from $A$ to $C$?', why: 'The first small step chooses the door, and the large step uses it. The second small step only changes the door in the new cloud.' },
          { goal: 'From $A1$ go to the cloud $B$ with one step.', setup, impossible: true, check: at(1, 1), why: 'The door from $A$ to $B$ is $1$. But the first small step takes us from $1$ to $2$ or $4$. We always leave through a neighbouring door.' },
          { goal: 'From $A1$ go to the cloud $B$ with three steps.', setup, check: at(1, 3), hint: 'Door $j$ leads $j$ clouds further. The three doors must add up to $1$, $6$ or $11$.', why: 'The product has $20$ places, and four steps are possible at each of them. In a few steps one gets everywhere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Bad vertices, independent samples and a random walk.
  bad: {
    height: 398,
    desc: 'A graph with twelve vertices on an oval: four triangles, any two joined by an edge. The reader marks some vertices as bad. Below stand the probabilities that all samples are bad.',
    draw(fig) {
      const P = fig.plane(290, 150, 68, 3.1, 2.05, true), at = oval(12, 2.75, 1.7, -1 / 12), N = fig.control('xb-t', 3); let B = /** @type {number[]} */ ([0, 1, 2]), t = 3;
      const change = () => { goals.update(); draw(); }, bad = (/** @type {number} */ i) => B.includes(i), w = () => stay(B, t), f = () => (B.length / 12) ** t;
      N.addEventListener('input', () => { t = +N.value; change(); });
      function draw() {
        N.value = String(t); fig.control('xb-t-v').textContent = String(t); fig.clear(); drawGraph(P, at, FOUR, { s: (i) => NAMES[i], r: 12, color: (i) => (bad(i) ? 'pink' : 'blue'), line: ([i, j]) => (bad(i) && bad(j) ? { color: 'pink', width: 4 } : null), tap: (i) => { B = flip(B, i); change(); }, on: bad, reach: 0.5, say: (i) => `vertex ${NAMES[i]}` });
        fig.write(290, 328, `bad: ${B.length} of 12, samples: ${t}`, { ...THICK, ...mid(B.length ? 'pink' : 'mute') }); fig.write(290, 356, `independent, all bad: ${small(f())}`, mid('ink')); fig.write(290, 384, `random walk, all bad: ${small(w())}`, { ...THICK, ...mid('orange') });
      }
      const setup = (/** @type {number[]} */ Q, /** @type {number} */ s) => () => { B = Q; t = s; }, four = () => (B.length !== 4 ? `there ${B.length === 1 ? 'is $1$ bad vertex' : `are $${B.length}$ bad vertices`}.` : t !== 3 && 'take three samples.');
      const goals = fig.goals({
        state: () => [B, t],
        targets: [
          { goal: 'Take three samples and four bad vertices. The walk should never find only bad ones.', setup: setup([0, 1, 2], 3), check: () => four() || w() === 0 || `for the walk the probability is $${num(w(), 4)}$.`, hint: 'The walk goes to a neighbour in each step.', why: 'No two bad vertices are neighbours, so the walk leaves the bad set at once. Independent samples have the probability $(\\frac13)^3\\approx0.037$.' },
          { goal: 'Take three samples and four bad vertices. For the walk the probability that all are bad should be larger than $0.2$.', setup: setup([0, 1, 2, 3], 3), impossible: true, check: () => four() || w() > 0.2 || `for the walk the probability is $${num(w(), 4)}$.`, why: 'Four vertices have at most four edges among them, a triangle and one more. That gives $\\frac16$. A set in this graph has many exits, so the walk cannot be kept inside for long.' },
          { goal: 'The vertices $a,b,c$ are bad. Take so many samples that the probability for the walk is below $0.01$.', setup: setup([0, 1, 2], 3), check: () => (B.join() !== '0,1,2' ? 'let exactly $a,b,c$ be bad.' : w() < 0.01 || `the probability is $${num(w(), 4)}$.`), hint: 'Each step stays in the triangle with probability $\\frac23$.', why: 'The probability is $\\frac14(\\frac23)^{t-1}$. A triangle is a bad case for the walk, and still the probability goes to $0$ like a power.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Eigenvalues and the band of the tree.
  band: {
    height: 316,
    desc: 'The eigenvalues of a graph with three edges at each vertex, as dots on an axis from −3 to 3. A band marks the numbers from −2.83 to 2.83. Dots outside the band have another colour.',
    draw(fig) {
      const P = fig.plane(290, 120, 68, 3.1, 1.6, true), N = fig.control('xm-n', 4), x = (/** @type {number} */ v) => 0.93 * v; let g = 'prism', k = 4;
      const change = () => { goals.update(); draw(); }, pick = fig.choice('xm-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), size = () => (g === 'prism' ? 2 * (k + 2) : PRIMES[k - 1]), vals = () => (g === 'prism' ? prism(k + 2) : spec('inverse', PRIMES[k - 1]));
      N.addEventListener('input', () => { k = +N.value; change(); });
      function draw() {
        const v = vals(), r = ramanujan(v), I = inner(v); pick(); N.value = String(k); fig.control('xm-n-v').textContent = String(size()); fig.clear();
        P.path(corners(x(-EDGE), -0.8, 2 * x(EDGE), 1.9), { close: 1, stroke: 'none', fill: wash('yellow', 22) }); P.path([[x(-3), -0.8], [x(3), -0.8]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        for (let i = -3; i < 4; i++) { P.path([[x(i), -0.87], [x(i), -0.73]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.text([x(i), -0.8], String(i).replace('-', '−'), { 'font-size': 13, ...mid('mute') }, 0, 22); }
        v.forEach((q, i) => { const up = v.slice(0, i).filter((w) => Math.abs(w - q) < 0.09).length, c = Math.abs(q) > 3 - 1e-6 ? 'mute' : Math.abs(q) > EDGE + 1e-9 ? 'pink' : 'violet'; P.dot([x(q), -0.6 + 0.2 * up], 4, paint(c)); });
        const s = (/** @type {number} */ q) => num(q, 3).replace('-', '−'); fig.write(290, 246, `${size()} vertices`, mid('mute')); fig.write(290, 274, `between ${s(Math.min(...I))} and ${s(Math.max(...I))}`, { ...THICK, ...mid(r ? 'violet' : 'pink') }); fig.write(290, 302, r ? 'all in the band: Ramanujan' : 'not in the band', { ...THICK, ...mid(r ? 'green' : 'pink') });
      }
      const setup = (/** @type {string} */ q, /** @type {number} */ i) => () => { g = q; k = i; }, need = (/** @type {string} */ q) => g !== q && `choose the ${q === 'prism' ? 'prism' : 'circle with $1/x$'}.`, now = () => (ramanujan(vals()) ? `it is a Ramanujan graph, with $${size()}$ vertices.` : 'an eigenvalue lies outside the band.');
      const goals = fig.goals({
        state: () => [g, k],
        targets: [
          { goal: 'Find a prism with at least $26$ vertices that is a Ramanujan graph.', setup: setup('prism', 4), check: () => need('prism') || (size() >= 26 && ramanujan(vals())) || now(), hint: 'If the polygon has an odd number of corners, look also at the left end.', why: 'The polygon has $14$ corners. This is the largest prism with this property.' },
          { goal: 'With the partner $1/x$, find a prime number above $40$ that gives a Ramanujan graph.', setup: setup('inverse', 4), check: () => need('inverse') || (size() > 40 && ramanujan(vals())) || now(), hint: 'Some of these primes fail at the left end.', why: 'Here $41$, $47$ and $53$ work. But $43$, $59$ and $61$ have an eigenvalue slightly below $-2.83$.' },
          { goal: 'Find a prism with more than $30$ vertices that is a Ramanujan graph.', setup: setup('prism', 13), impossible: true, check: () => need('prism') || (size() > 30 && ramanujan(vals())) || now(), why: 'The second eigenvalue is $\\mu_2=1+2\\cos(2\\pi/m)$, if the polygon has $m$ corners. From $m=16$ on this is more than $2.84$, and it goes to $3$. Prisms are long and narrow.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
