// ABOUTME: The figures of the order theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/order-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { drawGraph, edge, edgeTaps, joined } from './graph-kit.mjs';
import { THICK, corners, mid, paint, wash } from './plane-kit.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number]} Edge */
/** @typedef {{ names: string[], at: Pt[], up: Edge[] }} Poset `up` holds the lines of the picture, the lower element first */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Whether i ≤ j, as a table: i = j, or upward lines lead from i to j. @param {number} n @param {Edge[]} up @returns {boolean[][]} */
export function order(n, up) {
  const L = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => i === j)); for (const [i, j] of up) L[i][j] = true;
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (L[i][k] && L[k][j]) L[i][j] = true;
  return L;
}
/** The lines that follow from other lines. @param {number} n @param {Edge[]} up */
export const needless = (n, up) => up.filter(([i, j]) => order(n, up.filter(([a, b]) => a !== i || b !== j))[i][j]);
/** The smallest ones among the common upper bounds of i and j. @param {boolean[][]} L @param {number} i @param {number} j */
export function uppers(L, i, j) { const U = L.map((_, k) => k).filter((k) => L[i][k] && L[j][k]); return U.filter((k) => !U.some((m) => m !== k && L[m][k])); }
/** The order turned upside down. @param {boolean[][]} L */
export const turned = (L) => L.map((_, i) => L.map((r) => r[i]));
/** The join of i and j, or −1. @param {boolean[][]} L @param {number} i @param {number} j */
export const join = (L, i, j) => { const U = uppers(L, i, j); return U.length === 1 ? U[0] : -1; };
/** The meet of i and j, or −1. @param {boolean[][]} L @param {number} i @param {number} j */
export const meet = (L, i, j) => join(turned(L), i, j);
/** Whether any two of these elements can be compared. @param {boolean[][]} L @param {number[]} S */
export const chain = (L, S) => S.every((i) => S.every((j) => L[i][j] || L[j][i]));
/** Whether no two of them can. @param {boolean[][]} L @param {number[]} S */
export const antichain = (L, S) => S.every((i) => S.every((j) => i === j || (!L[i][j] && !L[j][i])));

const divides = (/** @type {number[]} */ v) => /** @type {Edge[]} */ (v.flatMap((a, i) => v.flatMap((b, j) => (b % a === 0 && [2, 3, 5].includes(b / a) ? [[i, j]] : []))));
/** The divisors of 60, 30 and 12, five elements in two ways, and three rows of elements. @type {Record<string, Poset>} */
export const POSETS = {
  sixty: { names: ['1', '2', '3', '5', '4', '6', '10', '15', '12', '20', '30', '60'], at: [[0, -1.6], [-1.2, -0.8], [0, -0.8], [1.2, -0.8], [-2.1, 0], [-0.7, 0], [0.7, 0], [2.1, 0], [-1.2, 0.8], [0, 0.8], [1.2, 0.8], [0, 1.6]], up: divides([1, 2, 3, 5, 4, 6, 10, 15, 12, 20, 30, 60]) },
  thirty: { names: ['1', '2', '3', '5', '6', '10', '15', '30'], at: [[0, -1.35], [-1.2, -0.45], [0, -0.45], [1.2, -0.45], [-1.2, 0.45], [0, 0.45], [1.2, 0.45], [0, 1.35]], up: divides([1, 2, 3, 5, 6, 10, 15, 30]) },
  twelve: { names: ['1', '2', '3', '4', '6', '12'], at: [[0, -1.35], [-0.9, -0.45], [0.9, -0.45], [-0.9, 0.45], [0.9, 0.45], [0, 1.35]], up: divides([1, 2, 3, 4, 6, 12]) },
  diamond: { names: ['0', 'a', 'b', 'c', '1'], at: [[0, -1.2], [-1.3, 0], [0, 0], [1.3, 0], [0, 1.2]], up: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4]] },
  pentagon: { names: ['0', 'a', 'b', 'c', '1'], at: [[0, -1.2], [-1, -0.45], [-1, 0.45], [1, 0], [0, 1.2]], up: [[0, 1], [1, 2], [2, 4], [0, 3], [3, 4]] },
  rows: { names: ['', '', '', '', '', '', '', ''], at: [[-2, -1.3], [-2, -0.45], [-2, 0.95], [0, -1.3], [0, 0.4], [0, 1.3], [2, -1.3], [2, 0.95]], up: [[0, 1], [1, 2], [3, 4], [4, 5], [1, 4], [6, 7], [3, 7]] },
};
/** The subsets of {1, 2, 3, 4} as bits, by size. */
export const SETS = Array.from({ length: 16 }, (_, m) => m).sort((a, b) => size(a) - size(b) || word(a).localeCompare(word(b)));
/** @param {number} m */
export function size(m) { return [0, 1, 2, 3].filter((i) => (m >> i) & 1).length; }
/** @param {number} m */
export function word(m) { return [0, 1, 2, 3].filter((i) => (m >> i) & 1).map((i) => i + 1).join('') || '∅'; }
/** Whether no set of the family lies in another one. @param {number[]} F */
export const loose = (F) => F.every((a) => F.every((b) => a === b || (a & b) !== a));
/** On how many of the 24 longest chains from ∅ to {1, 2, 3, 4} a set lies. @param {number} m */
export const through = (m) => [6, 2, 1, 2, 6][size(m)] * [4, 3, 4, 3, 4][size(m)];
/** The sum of the values at and below each element. @param {boolean[][]} L @param {number[]} v */
export const sums = (L, v) => v.map((_, j) => v.reduce((s, x, i) => s + (L[i][j] ? x : 0), 0));
/** The values with 1 at the least element 0 and the sum 0 at each other one; the elements must be listed upwards. @param {boolean[][]} L */
export function moebius(L) { const v = /** @type {number[]} */ ([]); L.forEach((_, j) => { v.push(j ? -v.reduce((s, x, i) => s + (L[i][j] ? x : 0), 0) : 1); }); return v; }
/** @param {number[]} f */
export const monotone = (f) => f.every((y, i) => !i || f[i - 1] <= y);
/** @param {number[]} f */
export const fixed = (f) => f.flatMap((y, i) => (y === i ? [i] : []));
/** 0, f(0), f(f(0)), … until a value comes again. @param {number[]} f */
export function climb(f) { const l = [0]; while (!l.includes(f[l[l.length - 1]])) l.push(f[l[l.length - 1]]); return l; }

const HUES = ['mute', 'blue', 'orange', 'green', 'pink'], flip = (/** @type {number[]} */ S, /** @type {number} */ i) => (S.includes(i) ? S.filter((x) => x !== i) : [...S, i]), sorted = (/** @type {number[]} */ S) => [...S].sort((a, b) => a - b), signed = (/** @type {number} */ x) => String(x).replace('-', '−');

export const FIGURES = {
  // Chains and antichains among the divisors of 60.
  chains: {
    height: 400,
    desc: 'The twelve divisors of 60. Lines lead upwards from a divisor to a multiple of it. The reader chooses divisors. If any two of them can be compared, they are green; if no two of them can, they are violet; otherwise they are orange.',
    draw(fig) {
      const P = fig.plane(290, 158, 78, 3, 1.95, true), { names, at, up } = POSETS.sixty, L = order(12, up); let S = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, C = () => chain(L, S), A = () => antichain(L, S);
      function draw() {
        fig.clear(); const c = S.length < 2 ? 'yellow' : C() ? 'green' : A() ? 'violet' : 'orange';
        drawGraph(P, at, up, { s: (i) => names[i], r: 15, reach: 0.36, color: (i) => (S.includes(i) ? c : 'mute'), on: (i) => S.includes(i), line: ([i, j]) => ({ color: C() && S.includes(i) && S.includes(j) ? 'green' : 'line', width: 2 }), tap: (i) => { S = sorted(flip(S, i)); change(); }, say: (i) => names[i] });
        fig.write(290, 326, 'tap numbers to choose them', mid('mute')); fig.write(290, 354, S.length ? `chosen: ${S.map((i) => +names[i]).sort((a, b) => a - b).join(', ')}` : 'chosen: nothing yet', THICK); fig.write(290, 382, S.length < 2 ? 'choose at least two' : C() ? `a chain with ${S.length} elements` : A() ? `an antichain with ${S.length} elements` : 'neither a chain nor an antichain', { ...THICK, ...mid(S.length < 2 ? 'mute' : c) });
      }
      const setup = () => { S = []; }, now = () => (S.length < 2 ? 'choose at least two numbers.' : C() ? `this is a chain with $${S.length}$ elements.` : A() ? `this is an antichain with $${S.length}$ elements.` : 'some of these numbers can be compared, and some cannot.');
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Choose a chain with five elements.', setup, check: () => (C() && S.length === 5) || now(), hint: 'Begin with $1$. Multiply by a prime number again and again.', why: '$60=2\\cdot2\\cdot3\\cdot5$, so after four steps we are at $60$. No chain can be longer.' },
          { goal: 'Choose an antichain with five elements.', setup, impossible: true, check: () => now(), why: 'The four chains $1,2,4,12,60$ and $3,6,30$ and $5,10,20$ and $15$ contain all divisors. An antichain can have at most one element in each of them.' },
          { goal: 'Choose an antichain with four elements.', setup, check: () => (A() && S.length === 4) || now(), hint: 'Look for numbers with equally many prime factors.', why: 'The numbers $4$, $6$, $10$ and $15$ have two prime factors each. None of them divides another one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // An order made of lines, with or without joins and meets.
  build: {
    height: 440,
    desc: 'Six points in four rows: 0 at the bottom, then a and b, then c and d, and 1 at the top. Lines can be added and removed. A line means that the lower point is smaller. Two pairs of points, a with b and c with d, are examined for joins and meets.',
    draw(fig) {
      const P = fig.plane(290, 150, 78, 2.6, 1.85, true), names = ['0', 'a', 'b', 'c', 'd', '1'], at = /** @type {Pt[]} */ ([[0, -1.5], [-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5], [0, 1.5]]), FULL = /** @type {Edge[]} */ ([[0, 1], [0, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 5], [4, 5]]); let up = FULL, note = '';
      const change = () => { goals.update(); draw(); }, taps = edgeTaps(() => up, (E) => { const bad = E.find(([i, j]) => at[i][1] === at[j][1]); if (bad) note = 'these two have the same height'; else up = E; }, () => change());
      const L = () => order(6, up), pairs = () => at.flatMap((_, i) => at.slice(i + 1).map((__, k) => /** @type {Edge} */ ([i, i + 1 + k]))), noJoin = () => pairs().filter(([i, j]) => join(L(), i, j) < 0), noMeet = () => pairs().filter(([i, j]) => meet(L(), i, j) < 0), pair = (/** @type {Edge} */ [i, j]) => `${names[i]} and ${names[j]}`;
      function draw() {
        fig.clear(); const T = L(), extra = needless(6, up), U = uppers(T, 1, 2), nj = noJoin(), nm = noMeet();
        drawGraph(P, at, up, { pick: taps.pick, s: (i) => names[i], r: 16, reach: 0.36, color: (i) => (U.includes(i) ? (U.length === 1 ? 'green' : 'pink') : 'blue'), line: ([i, j]) => (joined(extra, i, j) ? { color: 'mute', width: 1.5, dash: '4 5' } : { color: 'blue', width: 3 }), tap: (i) => { note = ''; taps.tap(i); }, say: (i) => `point ${names[i]}` });
        fig.write(290, 312, note || (taps.pick < 0 ? 'tap two points to add or remove a line' : `${names[taps.pick]}: now tap the other point`), mid(note ? 'orange' : taps.pick < 0 ? 'mute' : 'yellow'));
        fig.write(290, 342, U.length === 1 ? `the join of a and b is ${names[U[0]]}` : U.length ? `a and b: ${U.map((i) => names[i]).join(' and ')} above, none least` : 'nothing is above both a and b', { ...THICK, ...mid(U.length === 1 ? 'green' : 'pink') });
        fig.write(290, 372, nj.length ? `no join: ${pair(nj[0])}${nj.length > 1 ? ` and ${nj.length - 1} more` : ''}` : 'every pair has a join', THICK); fig.write(290, 402, nm.length ? `no meet: ${pair(nm[0])}${nm.length > 1 ? ` and ${nm.length - 1} more` : ''}` : 'every pair has a meet', THICK); fig.write(290, 430, `${up.length} line${up.length === 1 ? '' : 's'}`, mid('mute'));
      }
      const setup = (/** @type {Edge[]} */ E) => () => { up = E; taps.pick = -1; note = ''; }, now = () => `pairs without a join: $${noJoin().length}$, pairs without a meet: $${noMeet().length}$.`, kept = () => up.every(([i, j]) => joined(FULL, i, j));
      const goals = fig.goals({
        state: () => up,
        targets: [
          { goal: 'Take away one line, so that every pair has a join and a meet.', setup: setup(FULL), check: () => (up.length === 7 && kept() && !noJoin().length && !noMeet().length) || now(), hint: 'At first $c$ and $d$ are both above $a$ and $b$, and neither of them is the smallest one. How can one of them drop out?', why: 'Now only one of $c$ and $d$ is above both $a$ and $b$, and so there is a least upper bound. The pair $c,d$ has a greatest lower bound for the same reason.' },
          { goal: 'With only four lines, let something be above both $a$ and $b$, but let them have no join.', setup: setup([]), check: () => (up.length === 4 && uppers(L(), 1, 2).length > 1) || (up.length === 4 ? 'four lines, but this is not yet right.' : `there are $${up.length}$ lines.`), hint: 'Two upper bounds are needed that cannot be compared with each other.', why: 'Two points are above both $a$ and $b$, and neither of these two is below the other one. So there is no least upper bound. No example has fewer than four points.' },
          { goal: 'Let $1$ be above all points and let every pair have a meet, but let some pair have no join.', setup: setup(FULL), impossible: true, check: () => (L().every((r) => r[5]) ? now() : '$1$ is not above all points.'), why: 'Two points have at least $1$ as an upper bound. Take the meet of all their upper bounds, one after another. It is still above both points, so it is the least upper bound.' },
        ],
        onSelect: () => { taps.pick = -1; note = ''; draw(); },
      });
      draw();
    },
  },
  // The distributive law.
  law: {
    height: 390,
    desc: 'A lattice with its lines. The reader chooses three elements x, y and z one after another. Below the picture the two sides of the distributive law are computed.',
    draw(fig) {
      const P = fig.plane(290, 132, 78, 2.6, 1.65, true); let set = 'thirty', S = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, choose = (/** @type {string} */ k) => { set = k; S = []; }, b = fig.choice('dl-l', () => set, (/** @type {string} */ k) => { choose(k); change(); });
      const both = () => { const { up, names } = POSETS[set], L = order(names.length, up), [x, y, z] = S; return S.length < 3 ? null : [meet(L, x, join(L, y, z)), join(L, meet(L, x, y), meet(L, x, z))]; };
      function draw() {
        fig.clear(); const { names, at, up } = POSETS[set], r = both(), letters = (/** @type {number} */ i) => S.flatMap((s, k) => (s === i ? ['xyz'[k]] : [])).join(', ');
        drawGraph(P, at, up, { s: (i) => names[i], r: 15, reach: 0.4, color: (i) => (S.includes(i) ? 'yellow' : r?.includes(i) ? (r[0] === r[1] ? 'green' : 'pink') : 'mute'), line: () => ({ color: 'mute', width: 2 }), tap: (i) => { S = S.length === 3 ? [i] : [...S, i]; change(); }, say: (i) => names[i] });
        at.forEach((z, i) => { const l = letters(i); if (l) P.text(z, l, { ...THICK, 'font-size': 15, ...mid('yellow') }, z[0] < 0 ? -20 - 5 * l.length : 20 + 5 * l.length, 5); });
        fig.write(290, 300, S.length < 3 ? `tap an element for ${'xyz'[S.length]}` : 'the next tap begins again', mid('mute')); fig.write(290, 332, r ? `x ∧ (y ∨ z) = ${names[r[0]]}` : 'x ∧ (y ∨ z) = ?', THICK); fig.write(290, 362, r ? `(x ∧ y) ∨ (x ∧ z) = ${names[r[1]]}` : '(x ∧ y) ∨ (x ∧ z) = ?', { ...THICK, ...(r ? mid(r[0] === r[1] ? 'green' : 'pink') : {}) }); b();
      }
      const differ = () => { const r = both(); return !!r && r[0] !== r[1]; }, now = () => (S.length < 3 ? 'choose three elements.' : differ() ? 'the two sides differ, but this is another lattice.' : 'both sides are equal.');
      const goals = fig.goals({
        state: () => ({ set, S }),
        targets: [
          { goal: 'Choose three divisors of $30$ for which the two sides differ.', setup: () => choose('thirty'), impossible: true, check: () => now(), why: 'Here the meet is the greatest common divisor, and the join is the least common multiple. A prime number divides $x\\wedge(y\\vee z)$ exactly if it divides $x$, and also $y$ or $z$. For the other side we get the same.' },
          { goal: 'Do it in the diamond.', setup: () => choose('diamond'), check: () => (set === 'diamond' && differ()) || now(), hint: 'Use the three elements in the middle.', why: 'The join of two elements in the middle is $1$, and their meet is $0$. So one side is $x$ and the other one is $0$.' },
          { goal: 'Do it in the pentagon.', setup: () => choose('pentagon'), check: () => (set === 'pentagon' && differ()) || now(), hint: 'Take $b$ for $x$. Its two partners should have the join $1$.', why: 'The two sides are $b$ and $a$. The first one is larger, since $a$ is below $b$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Chains and antichains that cover an order.
  cover: {
    height: 400,
    desc: 'Eight elements in three columns with lines upwards. The reader gives each element one of the colours 1 to 4. In the first mode the elements of one colour must form a chain, in the second an antichain. A colour that breaks the rule is reported.',
    draw(fig) {
      const P = fig.plane(290, 142, 78, 2.7, 1.72, true), { at, up } = POSETS.rows, L = order(8, up); let mode = 'chain', c = Array(8).fill(0);
      const change = () => { goals.update(); draw(); }, m = fig.choice('cv-m', () => mode, (/** @type {string} */ k) => { mode = k; change(); }), group = (/** @type {number} */ k) => c.flatMap((x, i) => (x === k ? [i] : [])), fine = (/** @type {number} */ k) => (mode === 'chain' ? chain : antichain)(L, group(k)), bad = () => [1, 2, 3, 4].filter((k) => !fine(k)), count = () => new Set(c.filter(Boolean)).size, full = () => c.every(Boolean);
      function draw() {
        fig.clear(); const b = bad(); if (mode === 'chain') [1, 2, 3, 4].forEach((k) => { const g = group(k).sort((i, j) => at[i][1] - at[j][1]); if (g.length > 1 && fine(k)) g.slice(1).forEach((j, q) => P.path([at[g[q]], at[j]], { stroke: wash(HUES[k], 40), 'stroke-width': 10 })); });
        drawGraph(P, at, up, { s: (i) => (c[i] ? String(c[i]) : ''), r: 17, reach: 0.42, color: (i) => HUES[c[i]], line: () => ({ color: 'mute', width: 2 }), tap: (i) => { c = c.map((x, k) => (k === i ? (x + 1) % 5 : x)); change(); }, say: (i) => `element ${i + 1}, colour ${c[i] || 'none'}` });
        fig.write(290, 312, 'tap an element to change its colour', mid('mute')); fig.write(290, 342, `coloured: ${c.filter(Boolean).length} of 8, colours: ${count()}`, THICK); fig.write(290, 372, b.length ? `colour ${b[0]} is not ${mode === 'chain' ? 'a chain' : 'an antichain'}` : `each colour is ${mode === 'chain' ? 'a chain' : 'an antichain'}`, { ...THICK, ...mid(b.length ? 'orange' : 'green') }); m();
      }
      const setup = (/** @type {string} */ k) => () => { mode = k; c = Array(8).fill(0); }, now = () => (bad().length ? `colour $${bad()[0]}$ breaks the rule.` : !full() ? `$${c.filter(Boolean).length}$ of $8$ elements are coloured.` : `$${count()}$ colours are used${mode === 'chain' ? ' for chains' : ' for antichains'}.`), done = (/** @type {string} */ k, /** @type {number} */ n) => mode === k && full() && !bad().length && count() <= n;
      const goals = fig.goals({
        state: () => ({ mode, c }),
        targets: [
          { goal: 'Each colour must be a chain. Colour all elements with three colours.', setup: setup('chain'), check: () => done('chain', 3) || now(), hint: 'Do not begin with the longest chain. Look at the three columns.', why: 'If we take the chain with four elements first, then among the others there are three of which no two can be compared, and we need four colours.' },
          { goal: 'Each colour must be a chain. Use only two colours.', setup: setup('chain'), impossible: true, check: () => now(), why: 'No two of the three elements at the bottom can be compared. So they are in three different chains.' },
          { goal: 'Each colour must be an antichain. Colour all elements with four colours.', setup: setup('anti'), check: () => done('anti', 4) || now(), hint: 'Which elements have nothing below them? Give them the first colour, and take them away in your mind.', why: 'There is a chain with four elements, and these need four different colours. So three colours would not be enough.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Antichains of subsets.
  sperner: {
    height: 440,
    desc: 'The sixteen subsets of the set with the elements 1, 2, 3, 4, in five rows by their size. The word 13 means the set with the elements 1 and 3. The reader chooses a family of sets. If one of them lies in another one, both are orange.',
    draw(fig) {
      const P = fig.plane(290, 162, 78, 3, 2.06, true), row = (/** @type {number} */ k) => SETS.filter((m) => size(m) === k), at = SETS.map((m) => { const r = row(size(m)); return /** @type {Pt} */ ([(r.indexOf(m) - (r.length - 1) / 2) * 0.98, 0.8 * (size(m) - 2)]); }), up = /** @type {Edge[]} */ (SETS.flatMap((a, i) => SETS.flatMap((b, j) => ((a & b) === a && size(b) === size(a) + 1 ? [[i, j]] : [])))); let F = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, met = () => F.reduce((s, m) => s + through(m), 0);
      function draw() {
        fig.clear(); const ok = loose(F), bad = F.filter((a) => F.some((b) => a !== b && ((a & b) === a || (a & b) === b)));
        drawGraph(P, at, up, { s: (i) => word(SETS[i]), r: (i) => (i === 15 ? 19 : 15), reach: 0.37, color: (i) => (bad.includes(SETS[i]) ? 'orange' : F.includes(SETS[i]) ? 'violet' : 'mute'), on: (i) => F.includes(SETS[i]), line: () => ({ color: 'line', width: 1.5 }), tap: (i) => { F = flip(F, SETS[i]); change(); }, say: (i) => `the set ${word(SETS[i])}` });
        fig.write(290, 326, 'tap sets to choose them', mid('mute')); fig.write(290, 356, `${F.length} set${F.length === 1 ? '' : 's'}, ${ok ? (F.length ? 'none in another one' : 'nothing chosen') : 'one lies in another'}`, { ...THICK, ...mid(!ok ? 'orange' : 'violet') });
        fig.write(290, 386, F.length ? `on chains: ${F.length > 6 ? met() : F.map(through).join(' + ')}${F.length > 6 || F.length === 1 ? '' : ` = ${met()}`}` : 'on chains: 0', THICK); fig.write(290, 416, ok ? 'there are 24 longest chains' : 'some chains are counted twice', mid('mute'));
      }
      const setup = () => { F = []; }, now = () => (loose(F) ? `the family has $${F.length}$ set${F.length === 1 ? '' : 's'}.` : 'one of the sets lies in another one.');
      const goals = fig.goals({
        state: () => F,
        targets: [
          { goal: 'Choose six sets, none of which lies in another one.', setup, check: () => (loose(F) && F.length === 6) || now(), hint: 'Which row has six sets?', why: 'Two different sets of the same size never lie in each other. The middle row is the largest one.' },
          { goal: 'Choose four sets, none of which lies in another one, but not all of the same size.', setup, check: () => (loose(F) && F.length === 4 ? new Set(F.map(size)).size > 1 || 'all four sets have the same size.' : now()), hint: 'Take one set with one element. Which sets with two elements do not contain it?', why: 'The sets lie on $18$ of the $24$ longest chains. More than four sets are not possible if the sizes differ.' },
          { goal: 'Choose seven sets, none of which lies in another one.', setup, impossible: true, check: () => now(), why: 'Each set lies on at least $4$ of the $24$ longest chains. A chain contains at most one of our sets, so no chain is counted twice. Seven sets would need at least $28$ chains.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Values whose sums from below are 0.
  moebius: {
    height: 370,
    desc: 'An order with a number in each circle. The least element has the number 1. To the right of each circle stands the sum of the numbers at this element and at all elements below it. The divisors stand on the left.',
    draw(fig) {
      const P = fig.plane(290, 146, 80, 3.2, 1.8, true), START = { twelve: [1, 0, 0, 0, 0, 0], diamond: [1, 0, 0, 0, 0] }; let set = /** @type {'twelve' | 'diamond'} */ ('twelve'), v = /** @type {number[]} */ (START.twelve);
      const change = () => { goals.update(); draw(); }, choose = (/** @type {any} */ k) => { set = k; v = START[set]; }, b = fig.choice('mo-p', () => set, (/** @type {string} */ k) => { choose(k); change(); }), L = () => order(v.length, POSETS[set].up), all = () => sums(L(), v).every((s, i) => !i || s === 0);
      let note = '';
      function draw() {
        fig.clear(); const { names, at: places, up } = POSETS[set], s = sums(L(), v), wide = set === 'diamond', at = places.map(([x, y]) => /** @type {Pt} */ ([x * (wide ? 1.35 : 1.6), y]));
        drawGraph(P, at, up, { s: (i) => signed(v[i]), r: 16, reach: 0.4, color: (i) => (!i ? 'yellow' : 'blue'), line: () => ({ color: 'mute', width: 2 }), tap: (i) => { note = i ? '' : 'the lowest number stays 1'; if (i) v = v.map((x, k) => (k === i ? (x === 2 ? -2 : x + 1) : x)); change(); }, say: (i) => `the number at ${names[i]}: ${v[i]}` });
        at.forEach((z, i) => { if (!wide) P.text(z, names[i], { 'font-size': 14, ...mid('mute') }, -30, 5); if (i) P.text(z, `Σ ${signed(s[i])}`, { ...THICK, 'font-size': 14, ...mid(s[i] ? 'pink' : 'green') }, 36, 5); });
        const k = s.filter((x, i) => i && x).length;
        fig.write(290, 304, note || 'tap a circle to change its number', mid(note ? 'orange' : 'mute')); fig.write(290, 336, k ? `${k} sum${k === 1 ? ' is' : 's are'} not 0` : 'all sums above the lowest are 0', { ...THICK, ...mid(k ? 'pink' : 'green') }); b();
      }
      const now = () => { const k = sums(L(), v).filter((x, i) => i && x).length; return k ? `sums that are not $0$: $${k}$.` : 'all these sums are $0$.'; }, right = moebius(order(6, POSETS.twelve.up));
      const goals = fig.goals({
        state: () => ({ set, v }),
        targets: [
          { goal: 'Divisors of $12$: choose the numbers so that all sums, except the one at $1$, are $0$.', setup: () => { choose('twelve'); note = ''; }, check: () => (set === 'twelve' && all()) || now(), hint: 'Work upwards. At each element look at the sum of the numbers that are already below it.', why: 'At $4$ and $12$ the number is $0$. Both can be divided by the square $4$.' },
          { goal: 'Divisors of $12$: find other numbers for which all these sums are $0$.', setup: () => { choose('twelve'); v = right; note = ''; }, impossible: true, check: () => (set === 'twelve' && all() ? 'these are the same numbers as before.' : now()), why: 'At the bottom we have $1$. At each other element the sum of the numbers below it decides which number is needed. So there is no choice.' },
          { goal: 'Do the same for the diamond.', setup: () => { choose('diamond'); note = ''; }, check: () => (set === 'diamond' && all()) || now(), hint: 'What is the sum of the numbers below the highest element?', why: 'The numbers are $1$, then three times $-1$, and $2$ at the top. So the number can also be different from $-1$, $0$ and $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A map on 0, …, 5 and its fixed points.
  fixed: {
    height: 430,
    desc: 'A grid with six columns for x from 0 to 5 and six rows for f of x from 0 to 5. In each column one cell is filled. The cells of the diagonal, where f of x is x, have a frame. Filled cells on the diagonal are green. A yellow line shows the way from 0 to f of 0, to f of f of 0, and so on.',
    draw(fig) {
      const P = fig.plane(290, 160, 46, 4, 3.45, true), START = [3, 1, 4, 0, 2, 5]; let f = START, note = '';
      const change = () => { goals.update(); draw(); }, x0 = -3, up = (/** @type {number[]} */ g) => { const i = g.findIndex((y, k) => k && g[k - 1] > y); return i < 0 ? '' : `f(${i - 1}) = ${g[i - 1]} is larger than f(${i}) = ${g[i]}`; };
      function draw() {
        fig.clear();
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
          const o = corners(x0 + i, x0 + j, 1, 1), on = f[i] === j, d = i === j;
          P.path(o, { close: 1, stroke: paint('line'), 'stroke-width': 1.2, fill: on ? wash(d ? 'green' : 'blue', 45) : 'var(--inset)' });
          P.tap(`c${i}${j}`, `f(${i}) = ${j}`, on, o, () => { note = on ? 'this is already the value' : ''; f = f.map((y, k) => (k === i ? j : y)); change(); });
        }
        for (let i = 0; i < 6; i++) { P.path(corners(x0 + i + 0.08, x0 + i + 0.08, 0.84, 0.84), { close: 1, stroke: paint(f[i] === i ? 'green' : 'mute'), 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }); P.text([x0 + i + 0.5, x0], String(i), { 'font-size': 13, ...mid('mute') }, 0, 17); P.text([x0, x0 + i + 0.5], String(i), { 'font-size': 13, ...mid('mute') }, -12, 5); }
        const l = climb(f), mono = monotone(f), F = fixed(f), way = /** @type {Pt[]} */ ([]); l.forEach((a) => { way.push([x0 + a + 0.5, x0 + a + 0.5], [x0 + a + 0.5, x0 + f[a] + 0.5]); }); way.push([x0 + f[l[l.length - 1]] + 0.5, x0 + f[l[l.length - 1]] + 0.5]); P.path(way, { stroke: paint('yellow'), 'stroke-width': 3 });
        fig.write(290, 346, note || up(f) || 'f is monotone', { ...THICK, ...mid(note || !mono ? 'orange' : 'green') }); fig.write(290, 376, `fixed points: ${F.length ? F.join(', ') : 'none'}`, THICK); fig.write(290, 406, `from 0: ${l.join(', ')}, ${f[l[l.length - 1]]}, …`, mid('yellow'));
      }
      const setup = () => { f = START; note = ''; }, now = () => { const F = fixed(f); return `$f$ is ${monotone(f) ? '' : 'not '}monotone and has ${F.length === 1 ? 'one fixed point' : F.length ? `$${F.length}$ fixed points` : 'no fixed point'}.`; };
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Let $f$ have no fixed point.', setup, check: () => fixed(f).length === 0 || now(), hint: 'No filled cell may lie on the diagonal.', why: 'But somewhere $f$ goes down: there are $x\\le y$ for which $f(x)\\le f(y)$ is false. So $f$ is not monotone.' },
          { goal: 'Let $f$ be monotone and have no fixed point.', setup, impossible: true, check: () => now(), why: 'If $f(0)>0$, we go up from $0$ to $f(0)$, then to $f(f(0))$, and so on. A monotone map never goes down on this way. So it must stop at some $x$ with $f(x)=x$, at the latest at $5$.' },
          { goal: 'Let $f$ be monotone, with $3$ as its only fixed point.', setup, check: () => (monotone(f) && fixed(f).join() === '3') || now(), hint: 'Below $3$ the values must be larger than $x$, and above $3$ smaller.', why: 'The way from $0$ leads up to $3$. The way from $5$ leads down to $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
