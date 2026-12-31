// ABOUTME: The figures of the page on random walks: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/walk-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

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
/** A slider with its value beside it. @param {any} fig @param {string} id @param {number} start @param {(n: number) => string} say @param {() => void} change */
function slider(fig, id, start, say, change) {
  const s = fig.control(id, start), out = fig.control(`${id}-v`);
  s.addEventListener('input', change);
  return { get: () => +s.value, set: (/** @type {number} */ v) => { s.value = String(v); }, show: () => { out.textContent = say(+s.value); } };
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** One step: the row vector mu times the matrix P. @param {number[]} mu @param {number[][]} P */
export const go = (mu, P) => P.map((_, j) => mu.reduce((s, m, i) => s + m * P[i][j], 0));
/** The distributions after 0, …, t steps. @param {number[]} mu @param {number[][]} P @param {number} t */
export const law = (mu, P, t) => { const L = [mu]; for (let k = 0; k < t; k++) L.push(go(L[k], P)); return L; };
/** The total variation distance. @param {number[]} a @param {number[]} b */
export const apart = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / 2;
/** @param {number} n @param {number[][]} edges */
const degrees = (n, edges) => { const d = Array(n).fill(0); for (const [i, j] of edges) { d[i]++; d[j]++; } return d; };
/** The walk on a graph that stays with the probability p and else takes one of the edges. @param {number} n @param {number[][]} edges @param {number} [p] */
export function walk(n, edges, p = 0) { const d = degrees(n, edges), P = d.map((_, i) => d.map((_, j) => (i === j ? p : 0))); for (const [i, j] of edges) { P[i][j] += (1 - p) / d[i]; P[j][i] += (1 - p) / d[j]; } return P; }
/** The walk on a ring of n places. @param {number} n @param {number} p */
export const ring = (n, p) => walk(n, Array.from({ length: n }, (_, i) => [i, (i + 1) % n]), p);
/** All the probability at the place i. @param {number} n @param {number} i */
export const only = (n, i) => Array.from({ length: n }, (_, j) => +(i === j));
/** The eigenvalues of a symmetric matrix from the largest on (Jacobi's rotations). @param {number[][]} M */
export function eigenvalues(M) {
  const A = M.map((r) => [...r]), n = A.length;
  for (let s = 0; s < 40; s++) for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
    if (Math.abs(A[p][q]) < 1e-14) continue;
    const t = Math.atan2(2 * A[p][q], A[q][q] - A[p][p]) / 2, c = Math.cos(t), u = Math.sin(t);
    for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - u * y; A[k][q] = u * x + c * y; }
    for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - u * y; A[q][k] = u * x + c * y; }
  }
  return A.map((r, i) => r[i]).sort((a, b) => b - a);
}
/** The gap 1 − λ₂ of the walk that rests half of the time. @param {number} n @param {number[][]} edges */
export function gap(n, edges) { const d = degrees(n, edges), N = d.map(() => Array(n).fill(0)); for (const [i, j] of edges) N[i][j] = N[j][i] = 1 / Math.sqrt(d[i] * d[j]); return Math.max(0, (1 - eigenvalues(N)[1]) / 2); }
/** The bottleneck of the same walk: the smallest flow out of a set S with π(S) ≤ 1/2, divided by π(S), and such a set as bits. @param {number} n @param {number[][]} edges */
export function bottleneck(n, edges) {
  const d = degrees(n, edges); let best = [Infinity, 0];
  for (let s = 1; s < (1 << n) - 1; s++) {
    const v = d.reduce((t, x, i) => t + ((s >> i) & 1 ? x : 0), 0); if (v > edges.length) continue;
    const c = edges.filter(([i, j]) => ((s >> i) & 1) !== ((s >> j) & 1)).length / v / 2; if (c < best[0] - 1e-12) best = [c, s];
  }
  return best;
}
/** Steps of the distance between two walkers on a ring, with their probabilities. @type {Record<string, [number, number][]>} */
const RULES = { turns: [[1, 1 / 2], [-1, 1 / 2]], alone: [[0, 3 / 8], [1, 1 / 4], [-1, 1 / 4], [2, 1 / 16], [-2, 1 / 16]], same: [[0, 1]] };
/** The probabilities that two walkers at the distance k on a ring of n places have not met after 0, …, t steps. @param {number} n @param {number} k @param {string} rule @param {number} t */
export function unmet(n, k, rule, t) {
  let u = only(n, k); const out = [];
  for (let s = 0; s <= t; s++) { out.push(u.reduce((a, x) => a + x, 0)); const v = Array(n).fill(0); u.forEach((x, i) => { for (const [d, p] of RULES[rule]) v[(i + d + n) % n] += x * p; }); v[0] = 0; u = v; }
  return out;
}
/** The rule of Metropolis for the weights w: propose one of the r places on either side, take it with the probability min(1, w_j / w_i). @param {number[]} w @param {number} r */
export const metropolis = (w, r) => w.map((a, i) => { const row = w.map((b, j) => (i !== j && Math.abs(i - j) <= r ? Math.min(1, b / a) / (2 * r) : 0)); row[i] = 1 - row.reduce((s, x) => s + x, 0); return row; });
/** The deck with the card c moved to the top. @param {number[]} deck @param {number} c */
export const lift = (deck, c) => [c, ...deck.filter((x) => x !== c)];

export const HOUSE = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4]], TELL = [[0.3, 0.25, 0.2, 0.1, 0.1, 0.05], [0.1, 0.1, 0.2, 0.2, 0.15, 0.25]];
const clique = (/** @type {number} */ a) => [[a, a + 1], [a, a + 2], [a, a + 3], [a + 1, a + 2], [a + 1, a + 3], [a + 2, a + 3]];
export const EDGES = [...clique(0), ...clique(4), [0, 4], [1, 5], [2, 6], [3, 7]], HILLS = [1, 4, 8, 4, 1, 0.1, 0.1, 1, 3, 6, 3, 1];
const PLACES = 'ABCDE', AT = /** @type {Pt[]} */ ([[-92, 72], [-92, -72], [-40, 0], [28, 0], [96, 0]]);
const DOTS = /** @type {Pt[]} */ ([[-52, 98], [-94, 34], [-94, -34], [-52, -98], [52, 98], [94, 34], [94, -34], [52, -98]]);

/** The five places as disks with a name and a number. @param {any} P @param {(i: number) => string} say @param {(i: number) => string} fill @param {(i: number) => string} edge */
function house(P, say, fill, edge) {
  for (const [i, j] of HOUSE) P.path([AT[i], AT[j]], pen('mute', 2));
  AT.forEach((z, i) => { P.dot(z, 25, 'var(--panel)'); P.dot(z, 25, fill(i), { stroke: edge(i), 'stroke-width': 2 }); P.text(z, PLACES[i], { 'font-size': 13 }, 0, -5); P.text(z, say(i), THICK, 0, 12); });
}
const disk = (/** @type {Pt} */ [x, y], r = 25) => Array.from({ length: 16 }, (_, k) => /** @type {Pt} */ ([x + r * Math.cos((k * Math.PI) / 8), y + r * Math.sin((k * Math.PI) / 8)]));

export const FIGURES = {
  // Where can the walker be after n steps?
  spread: {
    height: 300,
    desc: 'Five places A, B, C, D, E with paths between A and B, A and C, B and C, C and D, D and E. A walker starts at one place and at each step takes one of the paths there, all with the same probability. Each place shows the probability that the walker is there.',
    draw(fig) {
      const P = fig.plane(150, 137, 1, 125, 120, true), W = walk(5, HOUSE), END = 30; let s = 0, t = 0; const change = () => { goals.update(); draw(); }, mu = () => law(only(5, s), W, t)[t];
      fig.press('sp-go', (/** @type {string} */ v) => { t = v === 'step' ? Math.min(END, t + 1) : 0; change(); });
      function draw() {
        fig.clear(); const m = mu(); house(P, (i) => num(m[i], 3), (i) => wash('yellow', Math.round(30 * m[i])), (i) => paint(i === s ? 'yellow' : 'mute'));
        AT.forEach((z, i) => P.tap(`p${i}`, `start at ${PLACES[i]}`, i === s, disk(z), () => { s = i; t = 0; change(); }));
        const l = lines(fig, 312); l(46, `start: ${PLACES[s]}`, bold('yellow')); l(70, t === 1 ? 'after 1 step' : `after ${t} steps`, BOLD); l(110, 'probability to be', START); l(132, `at the start: ${num(m[s], 3)}`, START); l(154, `at E: ${num(m[4], 3)}`, START); if (t === END) l(194, `the figure ends after ${END} steps`, mute); l(236, 'tap a place to start there', mute);
      }
      const setup = () => { s = 0; t = 0; };
      const goals = fig.goals({
        state: () => [s, t],
        targets: [
          { goal: 'Take so many steps that the walker can be at each of the five places.', setup, check: () => mu().every((x) => x > 1e-9) || `the probability at ${PLACES[mu().findIndex((x) => x <= 1e-9)]} is $0$.`, hint: 'Which place is the farthest from A?', why: 'E is three steps away from A. After three steps all other places are possible too. For example, the walker can go once round the triangle and is back at A.' },
          { goal: 'Find a start and a number of steps for which the walker is at E with the probability $\\frac13$.', setup, check: () => near(mu()[4], 1 / 3) || `it is $${num(mu()[4], 3)}$.`, hint: 'Start near E.', why: 'For example, start at D and take three steps. The last step to E comes from D. After two steps the walker is back at D with the probability $\\frac12\\cdot\\frac13+\\frac12\\cdot1=\\frac23$, and half of this goes to E.' },
          { goal: 'Find a start to which the walker cannot be back after two steps.', setup, impossible: true, check: () => (t !== 2 ? 'take two steps.' : `the probability to be back is $${num(mu()[s], 3)}$.`), why: 'The walker can always take a path and then the same path back.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Weights that one step does not change.
  balance: {
    height: 300,
    desc: 'The same five places. The reader puts a weight from 0 to 6 on each. In one step each place sends its weight in equal parts along its paths. The weight after the step stands beside the places. With the weights 2, 2, 3, 2, 1, the numbers of paths, nothing changes.',
    draw(fig) {
      const P = fig.plane(150, 137, 1, 125, 120, true), W = walk(5, HOUSE); let w = [1, 1, 1, 1, 1]; const change = () => { goals.update(); draw(); }, next = () => go(w, W), calm = () => next().every((x, i) => near(x, w[i])), some = () => w.some((x) => x > 0);
      function draw() {
        fig.clear(); const v = next(), same = (/** @type {number} */ i) => near(v[i], w[i]); house(P, (i) => num(w[i]), (i) => wash('yellow', 5 * w[i]), (i) => paint(same(i) ? 'green' : 'pink'));
        AT.forEach((z, i) => P.tap(`w${i}`, `weight of ${PLACES[i]}, now ${w[i]}`, null, disk(z), () => { w = w.map((x, j) => (i === j ? (x + 1) % 7 : x)); change(); }));
        const l = lines(fig, 312); l(46, 'after one step:', BOLD); v.forEach((x, i) => l(72 + 24 * i, `${PLACES[i]}: ${num(w[i])} becomes ${num(x)}`, bold(same(i) ? 'green' : 'pink'))); l(204, !some() ? 'there is no weight at all' : calm() ? 'nothing changes' : `sum before and after: ${num(w.reduce((a, b) => a + b, 0))}`, START); l(236, 'tap a place: one more, 0 after 6', mute);
      }
      const setup = () => { w = [1, 1, 1, 1, 1]; };
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Find weights, not all $0$, that do not change in one step.', setup, check: () => (!some() ? 'put some weight on a place.' : calm() || `at ${PLACES[next().findIndex((x, i) => !near(x, w[i]))]} the weight changes.`), hint: 'Let the same amount go along each path in both directions, for example $1$.', why: 'If each place has as much weight as it has paths, then each path carries $1$ in both directions. So each place gets back what it gives.' },
          { goal: 'Do the same with the weight $4$ at D.', setup, check: () => (w[3] !== 4 ? 'the weight at D is not $4$.' : calm() || 'the weights still change.'), hint: 'What happens if all weights are doubled?', why: 'The weights $4,4,6,4,2$ are twice the numbers of paths. Only the proportions matter. As probabilities they are always $\\frac2{10},\\frac2{10},\\frac3{10},\\frac2{10},\\frac1{10}$.' },
          { goal: 'Find weights that do not change, with $0$ at E but not at all places.', setup, impossible: true, check: () => (w[4] ? 'the weight at E is not $0$.' : !some() ? 'put some weight on a place.' : 'the weights change.'), why: 'E gets half of the weight of D. So if E stays at $0$, then D has $0$. D gets a part of the weight of C, so C has $0$ too, and in the same way A and B.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which event tells two distributions apart best?
  tell: {
    height: 300,
    desc: 'Two distributions on the numbers 1 to 6, as yellow and blue bars. The reader chooses a set A of numbers. The figure shows the probability of A for both and their difference. The difference is largest, 0.35, if A consists of the numbers where the yellow bar is higher.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.85, 6.05], [0, 0.34]); let A = [false, false, true, false, false, false]; const change = () => { goals.update(); draw(); }, of = (/** @type {number} */ k) => TELL[k].reduce((s, x, i) => s + (A[i] ? x : 0), 0), D = () => of(0) - of(1);
      function draw() {
        fig.clear(); C.frame([], [0, 0.1, 0.2, 0.3]);
        A.forEach((on, i) => { const box = corners(i + 0.04, 0, 0.92, 0.34); if (on) C.plane.path(box.map(C.at), { close: 1, fill: wash('green', 22), stroke: paint('green'), 'stroke-width': 2 }); [0, 1].forEach((k) => C.plane.path(corners(i + 0.17 + 0.33 * k, 0, 0.33, TELL[k][i]).map(C.at), { close: 1, stroke: 'none', fill: paint(k ? 'blue' : 'yellow') })); C.text([i + 0.5, 0], String(i + 1), small, 0, 17); C.plane.tap(`n${i}`, `the number ${i + 1}`, on, box.map(C.at), () => { A = A.map((v, j) => (i === j ? !v : v)); change(); }); });
        const l = lines(fig, 312), names = A.flatMap((v, i) => (v ? [i + 1] : [])); l(46, names.length ? `A = {${names.join(', ')}}` : 'A is empty', bold('green')); l(86, `μ(A) = ${num(of(0))}`, bold('yellow')); l(110, `ν(A) = ${num(of(1))}`, bold('blue')); l(150, `difference: ${num(D())}`, BOLD); l(236, 'tap a number to put it into A', mute);
      }
      const setup = () => { A = [false, false, true, false, false, false]; };
      const goals = fig.goals({
        state: () => A,
        targets: [
          { goal: 'Make $\\mu(A)-\\nu(A)$ larger than $0.3$.', setup, check: () => D() > 0.3 + 1e-9 || `it is $${num(D())}$.`, hint: 'Which numbers help, and which do harm?', why: 'We take the numbers $1$ and $2$, where the yellow bar is higher. The number $3$ changes nothing, and each other number makes the difference smaller. So $0.35$ is the largest value.' },
          { goal: 'Choose three numbers so that both probabilities are equal.', setup, check: () => (A.filter(Boolean).length !== 3 ? 'choose three numbers.' : near(D(), 0) || `the difference is $${num(D())}$.`), hint: 'The differences of the six numbers are $0.2$, $0.15$, $0$, $-0.1$, $-0.05$, $-0.2$.', why: 'For example $\\{1,3,6\\}$ or $\\{2,4,5\\}$. Such a set does not help at all to tell $\\mu$ and $\\nu$ apart.' },
          { goal: 'Make $\\nu(A)-\\mu(A)$ larger than $0.35$.', setup, impossible: true, check: () => `it is $${num(-D())}$.`, why: 'The best set consists of $4$, $5$ and $6$. This is the rest of $\\{1,2,3\\}$, so the difference is the same as before with the other sign: $0.35$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Walks that rest.
  lazy: {
    height: 300,
    desc: 'The distance from the uniform distribution for a walk on a ring, for the times from 0 to 40. The reader chooses 5, 6 or 8 places and the probability p to rest. For 6 or 8 places without rest the distance stays 0.5. With some rest it goes to 0, and too much rest makes it slow.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-5.5, 41.5], [0, 1.02]); let n = 6; const change = () => { goals.update(); draw(); }, a = fig.choice('la-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), p = slider(fig, 'la-p', 0, (v) => `p = ${num(v / 10)}`, change), D = () => law(only(n, 0), ring(n, p.get() / 10), 40).map((m) => apart(m, Array(n).fill(1 / n)));
      function draw() {
        a(); p.show(); fig.clear(); C.frame([0, 10, 20, 30, 40], [0, 0.25, 0.5, 0.75, 1]); under(C, [0, 10, 20, 30, 40], 0); const d = D(); C.line(d.map((y, t) => /** @type {Pt} */ ([t, y])), pen('yellow', 1.5)); d.forEach((y, t) => C.dot([t, y], 3, paint(t % 2 ? 'blue' : 'yellow')));
        const l = lines(fig, 312); l(46, `${n} places, p = ${num(p.get() / 10)}`, BOLD); l(86, 'distance', START); l(110, `after 10 steps: ${num(d[10], 4)}`, bold('yellow')); l(134, `after 11 steps: ${num(d[11], 4)}`, bold('blue')); l(158, `after 40 steps: ${num(d[40], 4)}`, bold('yellow')); l(236, 'across: number of steps', mute);
      }
      const setup = () => { n = 6; p.set(0); };
      const goals = fig.goals({
        state: () => [n, p.get()],
        targets: [
          { goal: 'Without rest ($p=0$), bring the distance after $40$ steps below $0.01$.', setup, check: () => (p.get() ? '$p$ is not $0$.' : D()[40] < 0.01 || `it is $${num(D()[40], 4)}$.`), hint: 'Is the number of places important?', why: 'On a ring with $5$ places the walker can come back after $2$ steps, and after $5$ steps once around. So after enough steps each place is possible at each time.' },
          { goal: 'Take $6$ places and bring the distance after $10$ steps below $0.005$.', setup, check: () => (n !== 6 ? 'take $6$ places.' : D()[10] < 0.005 || `it is $${num(D()[10], 4)}$.`), hint: 'Try different values of $p$. More rest is not always better.', why: 'Only $p=0.2$ works. With less rest the difference between even and odd times disappears slowly. With more rest the walker spreads slowly.' },
          { goal: 'Take $6$ places without rest and bring the distance below $0.5$ at any time.', setup, impossible: true, check: () => (n !== 6 ? 'take $6$ places.' : p.get() ? '$p$ is not $0$.' : 'it is $0.5$ or more at all times.'), why: 'Each step changes between the even and the odd places. So at each time three places have the probability $0$, but the uniform distribution gives them $\\frac12$ together.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Patterns that only change their size.
  modes: {
    height: 300,
    desc: 'A ring of 12 places, cut open and drawn as a line, with a wave that goes up and down k times. One step replaces each value by the mean of its neighbours, or with rest by the mean of the value and this. The wave keeps its form and is multiplied by a factor between −1 and 1.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-1.75, 11.6], [-1.12, 1.12]), END = 20; let k = 1, r = 0, t = 0; const change = () => { goals.update(); draw(); }, c = () => Math.cos((Math.PI * k) / 6), q = () => { const x = r + (1 - r) * c(); return Math.abs(x) < 1e-12 ? 0 : x; };
      const a = fig.choice('mo-k', () => k, (/** @type {string} */ v) => { k = +v; t = 0; change(); }), b = fig.choice('mo-r', () => r, (/** @type {string} */ v) => { r = +v; t = 0; change(); }); fig.press('mo-go', (/** @type {string} */ v) => { t = v === 'step' ? Math.min(END, t + 1) : 0; change(); });
      function draw() {
        a(); b(); fig.clear(); C.frame([], [-1, -0.5, 0, 0.5, 1]); under(C, [0, 3, 6, 9], -1.12); const f = Array.from({ length: 12 }, (_, i) => Math.cos((Math.PI * k * i) / 6)), s = q() ** t; C.line(f.map((y, i) => /** @type {Pt} */ ([i, y])), pen('mute', 1.5, '4 4')); f.forEach((y, i) => { C.line([[i, 0], [i, s * y]], pen('yellow', 5)); C.dot([i, s * y], 5, paint('yellow')); });
        const l = lines(fig, 312); l(46, k ? `k = ${k}` : 'k = 0: all values are equal', BOLD); l(70, r ? 'the walker rests half of the time' : 'the walker never rests', START); l(110, `one step multiplies by ${num(q(), 3)}`, bold('green')); l(150, t === 1 ? 'after 1 step the size is' : `after ${t} steps the size is`, START); l(172, num(s, 3), bold('yellow')); if (t === END) l(204, `the figure ends after ${END} steps`, mute); l(236, 'across: place on the ring', mute);
      }
      const setup = () => { k = 1; r = 0; t = 0; };
      const goals = fig.goals({
        state: () => [k, r, t],
        targets: [
          { goal: 'Find a wave that disappears completely in one step.', setup, check: () => (t === 0 ? 'take a step.' : near(q(), 0) || `the size is $${num(q() ** t, 3)}$.`), hint: 'The mean of the two neighbours must be $0$ at each place.', why: 'For $k=3$ the wave has the values $1,0,-1,0,\\dots$, and the two neighbours of each place cancel. With rest, $k=6$ works too: the value and the mean of the neighbours cancel.' },
          { goal: 'Find a wave that changes its sign in each step and never becomes smaller.', setup, check: () => (near(q(), -1) ? t > 0 || 'take a step.' : `the factor is $${num(q(), 3)}$.`), hint: 'The two neighbours must always have the opposite value.', why: 'For $k=6$ without rest the values are $1$ on the even places and $-1$ on the odd places. One step exchanges them. This is the reason why the walk on this ring never forgets if the time is even or odd.' },
          { goal: 'Find a wave that becomes larger.', setup, impossible: true, check: () => (t === 0 ? 'take a step.' : `the size is $${num(Math.abs(q() ** t), 3)}$, without its sign.`), why: 'A mean is never larger than the largest of its values. So the largest size cannot grow, for these waves and for all other functions.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A narrow bridge makes the gap small.
  bridge: {
    height: 300,
    desc: 'Eight points, four on the left and four on the right. The points of each side can be joined to each other, and each point can be joined to its partner on the other side. At the start both sides are complete and there is one bridge. The figure shows the gap of the walk and the bottleneck, whose two parts have different colours.',
    draw(fig) {
      const P = fig.plane(150, 137, 1, 125, 120, true); let on = EDGES.map((_, i) => i < 13), note = ''; const change = () => { goals.update(); draw(); }, E = () => EDGES.filter((_, i) => on[i]), g = () => gap(8, E()), bridges = () => on.slice(12).filter(Boolean).length;
      function toggle(/** @type {number} */ i) { const d = E().flat(); note = ''; if (on[i] && EDGES[i].some((v) => d.filter((x) => x === v).length < 2)) { note = 'each point keeps one line'; draw(); return; } on = on.map((v, j) => (i === j ? !v : v)); change(); }
      function draw() {
        fig.clear(); const [phi, s] = bottleneck(8, E()), side = (/** @type {number} */ v) => (s >> v) & 1;
        EDGES.forEach(([i, j], e) => { const [p, q] = [DOTS[i], DOTS[j]], cut = side(i) !== side(j); if (!on[e]) P.path([p, q], pen('line', 1.5, '3 5')); else P.path([p, q], pen(cut ? 'pink' : 'mute', cut ? 4 : 2.5)); const n = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / n, (q[1] - p[1]) / n], o = [-6 * u[1], 6 * u[0]], a = 14, at = (/** @type {number} */ t, /** @type {number} */ h) => /** @type {Pt} */ ([p[0] + t * u[0] + h * o[0], p[1] + t * u[1] + h * o[1]]); P.tap(`e${e}`, `the line between ${i + 1} and ${j + 1}`, on[e], [at(a, 1), at(n - a, 1), at(n - a, -1), at(a, -1)], () => toggle(e)); });
        DOTS.forEach((z, i) => { P.dot(z, 9, paint(side(i) === side(0) ? 'yellow' : 'blue')); P.text(z, String(i + 1), THICK, i < 4 ? -19 : 19, 5); });
        const l = lines(fig, 312), x = g(); l(46, `lines: ${E().length}, bridges: ${bridges()}`, BOLD); l(86, `gap γ = ${num(x, 3)}`, bold('green')); l(110, x > 1e-9 ? `1/γ = ${num(1 / x, 1)} steps` : 'some points cannot be reached', START); l(150, `bottleneck Φ = ${num(phi, 3)}`, bold('pink')); l(174, `Φ^{2}/2 = ${num((phi * phi) / 2, 3)}, 2Φ = ${num(2 * phi, 3)}`, START); if (note) l(208, note, START); l(236, 'tap a line to remove or add it', mute);
      }
      const setup = () => { on = EDGES.map((_, i) => i < 13); note = ''; };
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Bring the gap to $0.25$ or more.', setup, check: () => g() > 0.25 - 1e-9 || `it is $${num(g(), 3)}$.`, hint: 'The walker must change sides more often.', why: 'With all four bridges and all lines within the sides the gap is exactly $0.25$. With one bridge it was $0.057$, so the walk needed about four times as many steps.' },
          { goal: 'Keep only one bridge, and bring the gap above $0.1$.', setup, check: () => (bridges() !== 1 ? 'keep exactly one bridge.' : g() > 0.1 || `it is $${num(g(), 3)}$.`), hint: 'At the bridge the walker chooses among all lines there. Which lines keep the walker away from the bridge?', why: 'We can remove lines within the sides. Then a larger part of all steps goes over the bridge. If each side is a star with the end of the bridge in the middle, the gap is $0.125$. More lines do not always make a walk faster.' },
          { goal: 'Make the gap $\\gamma$ larger than $2\\Phi$.', setup, impossible: true, check: () => `the gap is $${num(g(), 3)}$, and $2\\Phi=${num(2 * bottleneck(8, E())[0], 3)}$.`, why: 'If little probability flows out of a set of points in one step, then the walk needs a long time to leave it. The theorem below says it exactly.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two walkers who may agree on how they move.
  meet: {
    height: 300,
    desc: 'Two walkers on a ring with 8 places. Each rests with the probability one half. The pink curve is the probability that they have not met yet, and the blue curve is the distance of their distributions. The pink curve is never below the blue one. If they always make the same steps, they never meet.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-5.5, 41.5], [0, 1.02]); let rule = 'alone', k = 4; const change = () => { goals.update(); draw(); }, a = fig.choice('me-r', () => rule, (/** @type {string} */ v) => { rule = v; change(); }), b = fig.choice('me-k', () => k, (/** @type {string} */ v) => { k = +v; change(); }), U = () => unmet(8, k, rule, 40), V = () => { const R = ring(8, 0.5), x = law(only(8, 0), R, 40), y = law(only(8, k), R, 40); return x.map((m, i) => apart(m, y[i])); };
      function draw() {
        a(); b(); fig.clear(); C.frame([0, 10, 20, 30, 40], [0, 0.25, 0.5, 0.75, 1]); under(C, [0, 10, 20, 30, 40], 0); const u = U(), v = V(); C.line(v.map((y, t) => /** @type {Pt} */ ([t, y])), pen('blue', 3)); C.line(u.map((y, t) => /** @type {Pt} */ ([t, y])), pen('pink', 3));
        const l = lines(fig, 312); l(46, 'after 20 steps:', BOLD); l(80, 'probability that they', bold('pink')); l(102, `have not met: ${num(u[20], 3)}`, bold('pink')); l(136, 'distance of the', bold('blue')); l(158, `distributions: ${num(v[20], 3)}`, bold('blue')); l(236, 'across: number of steps', mute);
      }
      const setup = () => { rule = 'alone'; k = 4; };
      const goals = fig.goals({
        state: () => [rule, k],
        targets: [
          { goal: 'Let the walkers start $4$ places apart, and bring the probability that they have not met after $20$ steps below $0.3$.', setup, check: () => (k !== 4 ? 'let them start $4$ places apart.' : U()[20] < 0.3 || `it is $${num(U()[20], 3)}$.`), hint: 'Each walker for itself must still rest half of the time. But they may use the same coin.', why: 'If they move in turns, their distance changes by $1$ in each step. If they do not agree on anything, it often stays the same.' },
          { goal: 'Find a rule with which they never meet.', setup, check: () => near(U()[40], 1) || 'they can meet.', hint: 'What keeps the distance the same?', why: 'If both make the same steps, the distance never changes. Still, each walker for itself forgets the start: the blue curve goes to $0$ as before. The blue curve does not depend on the rule.' },
          { goal: 'Find a rule and a start for which the pink curve goes below the blue one.', setup, impossible: true, check: () => 'the pink curve is not below the blue one at any time.', why: 'Walkers who have met can stay together. So a difference between their distributions can only come from the cases in which they have not met.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two decks, the same card to the top.
  cards: {
    height: 300,
    desc: 'Two decks with the cards 1 to 6, one in the order 1 to 6 and the other in the opposite order. A tap on a card moves it to the top in both decks. After all cards but one have been moved, the decks are equal.',
    draw(fig) {
      const P = fig.plane(150, 137, 1, 125, 120, true), first = [1, 2, 3, 4, 5, 6]; let L = first, R = [...first].reverse(), n = 0; const change = () => { goals.update(); draw(); }, equal = () => L.every((c, i) => c === R[i]), HUE = ['yellow', 'blue', 'green', 'pink', 'violet', 'cyan'];
      const again = () => { L = first; R = [...first].reverse(); n = 0; }; fig.press('ca-go', () => { again(); change(); });
      function draw() {
        fig.clear(); [L, R].forEach((deck, d) => deck.forEach((c, i) => { const box = corners(d ? 14 : -112, 80 - 38 * i, 98, 32); P.path(box, { close: 1, fill: wash(HUE[c - 1], 20), stroke: paint(HUE[c - 1]), 'stroke-width': 2.5 }); P.text([d ? 63 : -63, 96 - 38 * i], String(c), THICK, 0, 5); P.tap(`${d ? 'r' : 'l'}${c}`, `move the card ${c} to the top of both decks`, null, box, () => { L = lift(L, c); R = lift(R, c); n++; change(); }); }));
        L.forEach((c, i) => { if (c === R[i]) P.path([[-14, 96 - 38 * i], [14, 96 - 38 * i]], pen('green', 5)); });
        const l = lines(fig, 312); l(46, n === 1 ? '1 move' : `${n} moves`, BOLD); l(86, `equal places: ${L.filter((c, i) => c === R[i]).length} of 6`, bold('green')); l(126, equal() ? 'the decks are equal' : 'the decks are different', START); l(236, 'the top card is above', mute);
      }
      const goals = fig.goals({
        state: () => [n, ...L, ...R],
        targets: [
          { goal: 'Make the two decks equal.', setup: again, check: () => equal() || `they agree at $${L.filter((c, i) => c === R[i]).length}$ of $6$ places.`, hint: 'After a card has been moved, compare its place in both decks.', why: 'A card that has been moved has the same place in both decks from then on. So if all cards have been moved, the decks are equal.' },
          { goal: 'Do it with exactly $5$ moves.', setup: again, check: () => (n > 5 ? 'you have used more than $5$ moves. Start again.' : equal() || `you have used $${n}$ of $5$ moves.`), hint: 'Do you have to move the last card?', why: 'After five different cards have been moved, the sixth lies at the bottom in both decks.' },
          { goal: 'Do it with $4$ moves.', setup: again, impossible: true, check: () => (n > 4 ? 'you have used more than $4$ moves.' : 'the decks are different.'), why: 'After four moves at least two cards have not been moved. In one deck they lie in the opposite order to the other deck, and this is still so.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The rule of Metropolis on two hills.
  accept: {
    height: 300,
    desc: 'Twelve places with two hills of target probabilities, drawn as blue boxes, and the distribution of the walk after t steps as yellow bars. The reader chooses the longest jump r. With jumps of length 1 the walk stays on the left hill for a long time. With longer jumps it soon has the target distribution.',
    draw(fig) {
      const Z = HILLS.reduce((a, b) => a + b, 0), goal = HILLS.map((x) => x / Z), C = chart(fig, 150, 137, 250, 240, [-1.8, 12.2], [0, 0.42]); let t = 20, from = 'left'; const change = () => { goals.update(); draw(); };
      const r = slider(fig, 'ac-r', 1, (v) => `r = ${v}`, change), a = fig.choice('ac-t', () => t, (/** @type {string} */ v) => { t = +v; change(); }), b = fig.choice('ac-s', () => from, (/** @type {string} */ v) => { from = v; change(); }), mu = () => law(from === 'left' ? only(12, 2) : goal, metropolis(HILLS, r.get()), t)[t], D = () => apart(mu(), goal);
      function draw() {
        r.show(); a(); b(); fig.clear(); C.frame([], [0, 0.1, 0.2, 0.3, 0.4]); const m = mu();
        m.forEach((y, i) => { C.plane.path(corners(i + 0.22, 0, 0.56, Math.min(0.42, y)).map(C.at), { close: 1, stroke: 'none', fill: paint('yellow') }); C.line([[i + 0.06, 0], [i + 0.06, goal[i]], [i + 0.94, goal[i]], [i + 0.94, 0]], pen('blue', 2.5)); }); under({ text: (/** @type {Pt} */ z, /** @type {string} */ s, /** @type {any} */ st, /** @type {number} */ dx, /** @type {number} */ dy) => C.text([z[0] - 0.5, 0], s, st, dx, dy) }, [1, 3, 6, 9, 12], 0);
        const l = lines(fig, 312); l(46, `jumps up to ${r.get()}, ${t === 1 ? '1 step' : `${t} steps`}`, BOLD); l(86, `on the left hill (1 to 6): ${num(m.slice(0, 6).reduce((x, y) => x + y, 0), 3)}`, bold('yellow')); l(110, `the target has there: ${num(goal.slice(0, 6).reduce((x, y) => x + y, 0), 3)}`, bold('blue')); l(150, `distance: ${num(D(), 4)}`, BOLD); if (m[2] > 0.42) l(186, `the bar at 3 is cut: ${num(m[2], 2)}`, mute); l(236, 'across: the twelve places', mute);
      }
      const setup = () => { t = 20; from = 'left'; r.set(3); };
      const goals = fig.goals({
        state: () => [r.get(), t, from],
        targets: [
          { goal: 'Find a jump length for which the distance is still above $0.3$ after $100$ steps.', setup, check: () => (from !== 'left' ? 'start at the place 3.' : t < 100 ? 'take at least $100$ steps.' : D() > 0.3 || `it is $${num(D(), 3)}$.`), hint: 'How can the walker cross the valley between the hills?', why: 'With jumps of length $1$ the walker has to go through the places $6$ and $7$, where the target is very small. Almost all proposals to go there are rejected.' },
          { goal: 'Bring the distance below $0.01$ after $20$ steps, from the place $3$.', setup, check: () => (from !== 'left' ? 'start at the place 3.' : t > 20 ? 'take at most $20$ steps.' : D() < 0.01 || `it is $${num(D(), 4)}$.`), hint: 'The tops of the hills are $7$ places apart.', why: 'With jumps up to $7$, $8$, $9$ or $10$ the walker can go from top to top directly. About seven of ten steps are rests, but this does less harm than the valley. Still longer jumps are rejected too often.' },
          { goal: 'Start with the target distribution and get away from it.', setup, impossible: true, check: () => (from === 'left' ? 'start with the target.' : 'the distance is $0$.'), why: 'The rule is made in such a way that between each two places the same probability flows in both directions. So the target distribution does not change, for each jump length.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
