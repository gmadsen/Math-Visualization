// ABOUTME: The figures of the page on enumerative combinatorics: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/counting-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, cell, corners, mid, paint, wash } from './plane-kit.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The parts between the bars. `B[i]`: place i holds a bar. @param {boolean[]} B */
export function parts(B) { const out = [0]; for (const b of B) if (b) out.push(0); else out[out.length - 1]++; return out; }
/** The seven intersections of A, B, C and the seven regions; region r lies in the intersection t if t is a part of r. */
export const TERMS = ['A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC'];
/** How often each region is counted, if the term t is taken `k[t]` times. @param {number[]} k */
export const counted = (k) => TERMS.map((r) => TERMS.reduce((s, t, i) => s + ([...t].every((x) => r.includes(x)) ? k[i] : 0), 0));
/** The first seven terms of three sequences. */
export const SERIES = /** @type {Record<string, number[]>} */ ({ one: [1, 1, 1, 1, 1, 1, 1], fib: [1, 1, 2, 3, 5, 8, 13], late: [0, 1, 1, 1, 1, 1, 1] });
export const product = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.map((_, n) => b.reduce((s, x, k) => s + (k <= n ? x * a[n - k] : 0), 0));
export const inversions = (/** @type {number[]} */ p) => p.reduce((s, x, i) => s + p.filter((y, j) => j > i && y < x).length, 0);
export const descents = (/** @type {number[]} */ p) => p.filter((x, i) => i && p[i - 1] > x).length;
/** The cycles of the permutation that sends i to p[i − 1]. @param {number[]} p */
export function cycles(p) { const seen = new Set(), out = /** @type {number[][]} */ ([]); for (let i = 1; i <= p.length; i++) if (!seen.has(i)) { const c = []; for (let x = i; !seen.has(x); x = p[x - 1]) { seen.add(x); c.push(x); } out.push(c); } return out; }
/** The mirror image of a partition. @param {number[]} l */
export const mirror = (l) => Array.from({ length: l[0] ?? 0 }, (_, i) => l.filter((x) => x > i).length);
const sum = (/** @type {number[]} */ l) => l.reduce((s, x) => s + x, 0);
/** A tap on the box (r, c): a full box ends its row there, an empty one is filled together with all that it needs. @param {number[]} l @param {number} r @param {number} c */
export function touch(l, r, c) {
  const full = (l[r] ?? 0) > c, m = Array.from({ length: 5 }, (_, i) => l[i] ?? 0);
  return (full ? m.map((x, i) => (i >= r ? Math.min(x, c) : x)) : m.map((x, i) => (i <= r ? Math.max(x, c + 1) : x))).filter(Boolean);
}
/** The triangles of a triangulation of the hexagon, from the base edge on, first the left part, then the right one. A triangle is [a, c, b] with a < c < b. @param {string[]} D */
export function triangles(D, a = 0, b = 5) {
  if (b === a + 1) return /** @type {number[][]} */ ([]);
  const has = (/** @type {number} */ i, /** @type {number} */ j) => j === i + 1 || D.includes(`${i}${j}`); let c = a + 1; while (!(has(a, c) && has(c, b))) c++;
  return [[a, c, b], ...triangles(D, a, c), ...triangles(D, c, b)];
}
/** The path of a triangulation: up, the left part, down, the right part. @param {string[]} D @returns {string} */
export function toPath(D, a = 0, b = 5) { if (b === a + 1) return ''; const c = triangles(D, a, b)[0][1]; return `U${toPath(D, a, c)}D${toPath(D, c, b)}`; }
/** The way back: the diagonals that belong to a path. @param {string} w @returns {string[]} */
export function toDiagonals(w, a = 0) {
  if (!w) return []; let h = 0, i = 0; do h += w[i++] === 'U' ? 1 : -1; while (h); const L = w.slice(1, i - 1), R = w.slice(i), c = a + L.length / 2 + 1, b = a + w.length / 2 + 1;
  return [...(L ? [`${a}${c}`] : []), ...(R ? [`${c}${b}`] : []), ...toDiagonals(L, a), ...toDiagonals(R, c)];
}
/** Replaces a diagonal by the other diagonal of its four-sided region. @param {string[]} D @param {string} d */
export function flip(D, d) { const [i, j] = [...d].map(Number), out = triangles(D).filter((t) => t.includes(i) && t.includes(j)).map((t) => t.find((x) => x !== i && x !== j)).sort(); return D.map((x) => (x === d ? out.join('') : x)); }
/** Can the corner after k steps be turned over without going below the line? @param {string} w @param {number} k */
export const turns = (w, k) => w[k - 1] !== w[k] && !(w[k - 1] === 'U' && heights(w)[k] === 1);
export const turn = (/** @type {string} */ w, /** @type {number} */ k) => w.slice(0, k - 1) + w[k] + w[k - 1] + w.slice(k + 1);
export function heights(/** @type {string} */ w) { let h = 0; return [0, ...[...w].map((s) => (h += s === 'U' ? 1 : -1))]; }

const minus = (/** @type {number} */ x) => String(x).replace('-', '−');

export const FIGURES = {
  // Stars and bars on six places.
  stars: {
    height: 230,
    desc: 'Six places in a row. Each place holds a star or a bar, and a tap changes it. The bars separate the stars into parts, and the figure writes the number of stars as the sum of these parts.',
    draw(fig) {
      const P = fig.plane(290, 80, 80, 3.2, 0.9, true), START = [false, true, false, false, true, false]; let B = [...START];
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear();
        B.forEach((b, i) => {
          const x = -2.5 + i, box = corners(x - 0.45, -0.6, 0.9, 1.2);
          cell(P, { key: `s${i}`, label: `place ${i + 1}: ${b ? 'a bar' : 'a star'}`, box, s: '', color: b ? 'violet' : 'yellow', act: () => { B = B.map((q, k) => (k === i ? !q : q)); change(); } });
          if (b) P.path([[x, -0.42], [x, 0.42]], { stroke: paint('violet'), 'stroke-width': 6 });
          else P.path(Array.from({ length: 10 }, (_, k) => { const t = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.13 : 0.32; return /** @type {Pt} */ ([x + r * Math.cos(t), r * Math.sin(t)]); }), { close: 1, stroke: 'none', fill: paint('yellow') });
        });
        const l = parts(B), k = l.length - 1; fig.write(290, 180, l.length > 1 ? `${sum(l)} = ${l.join(' + ')}` : `${sum(l)}, one part`, THICK); fig.write(290, 210, `${sum(l)} star${sum(l) === 1 ? '' : 's'} and ${k} bar${k === 1 ? '' : 's'}, so ${k + 1} part${k ? 's' : ''}`, mid('mute'));
      }
      const setup = () => { B = [...START]; }, l = () => parts(B).join(), now = () => `the figure shows $${sum(parts(B))}=${parts(B).join('+')}$.`;
      const goals = fig.goals({
        state: () => B,
        targets: [
          { goal: 'Show the sum $4=0+3+1$.', setup, check: () => l() === '0,3,1' || now(), hint: 'If the first part is $0$, there is no star before the first bar.', why: 'Every sum of this kind belongs to exactly one row of stars and bars. A part may be $0$: then two bars stand side by side, or a bar stands at an end.' },
          { goal: 'Write $3$ as a sum of four parts, two of which are $0$.', setup, check: () => { const p = parts(B); return (p.length === 4 && p.filter((x) => !x).length === 2) || now(); }, hint: 'Four parts need three bars.', why: 'Three bars among six places can be chosen in $\\binom63=20$ ways. So there are $20$ ways to write $3$ as a sum of four parts.' },
          { goal: 'Write $5$ as a sum of three parts.', setup, impossible: true, check: now, why: 'Here we would need $5$ stars and $2$ bars, and these are $7$ places. We have only $6$. In general $n$ stars and $r-1$ bars need $n+r-1$ places.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three sets: how often is each region counted?
  regions: {
    height: 350,
    desc: 'Three overlapping circles A, B and C. They have seven regions. Below them stands a sum of terms like A, or AB for the common part of A and B. In each region a number says how many times its elements are counted by this sum.',
    draw(fig) {
      const P = fig.plane(290, 146, 74, 2.4, 1.85, true), up = 0.12, C = /** @type {Pt[]} */ ([90, 210, 330].map((t) => [0.6 * Math.cos((t * Math.PI) / 180), 0.6 * Math.sin((t * Math.PI) / 180) - up])), HUE = ['blue', 'yellow', 'violet'];
      const at = /** @type {Pt[]} */ ([[90, 1.15], [210, 1.15], [330, 1.15], [150, 0.64], [30, 0.64], [270, 0.64], [0, 0]].map(([t, r]) => [r * Math.cos((t * Math.PI) / 180), r * Math.sin((t * Math.PI) / 180) - up])), START = [1, 1, 1, 0, 0, 0, 0]; let k = [...START];
      const change = () => { goals.update(); draw(); };
      fig.press('ie-t', (/** @type {string} */ v) => { const i = TERMS.indexOf(v); k = k.map((x, j) => (j === i ? (x === 1 ? -1 : x + 1) : x)); change(); });
      function draw() {
        fig.clear(); C.forEach((c, i) => P.path(Array.from({ length: 73 }, (_, j) => /** @type {Pt} */ ([c[0] + Math.cos((j * Math.PI) / 36), c[1] + Math.sin((j * Math.PI) / 36)])), { close: 1, stroke: paint(HUE[i]), 'stroke-width': 2.5, fill: wash(HUE[i], 10) }));
        [[-1.12, 1.22], [-1.62, -0.95], [1.62, -0.95]].forEach(([x, y], i) => P.text([x, y - up], 'ABC'[i], { ...THICK, ...mid(HUE[i]) }, 0, 5));
        counted(k).forEach((x, i) => P.text(at[i], minus(x), { ...THICK, 'font-size': 17, fill: x === 1 ? paint('green') : x ? paint('pink') : paint('mute') }, 0, 6));
        const s = TERMS.flatMap((t, i) => (k[i] ? [k[i] > 0 ? '+' : '−', t] : [])); fig.write(290, 302, s.length ? (s[0] === '+' ? s.slice(1) : s).join(' ') : 'no term is chosen', THICK);
        const n = counted(k).filter((x) => x === 1).length; fig.write(290, 332, `${n} of 7 regions ${n === 1 ? 'is' : 'are'} counted once`, mid(n === 7 ? 'green' : 'mute'));
      }
      const setup = () => { k = [...START]; }, r = () => counted(k), now = () => { const n = r().filter((x) => x === 1).length; return `${n === 1 ? 'one region is' : `$${n}$ regions are`} counted once.`; };
      const goals = fig.goals({
        state: () => k,
        targets: [
          { goal: 'Count each element of the three sets exactly once.', setup, check: () => r().every((x) => x === 1) || now(), hint: 'First subtract what is counted twice. Then look at the middle.', why: 'We add the sets, subtract the common parts of two sets, and add the common part of all three. The middle was counted $3-3=0$ times before the last step.' },
          { goal: 'Do the same without the term $ABC$.', setup, impossible: true, check: () => (k[6] ? 'the term $ABC$ is in the sum.' : now()), why: 'The outer regions force $+A$, $+B$ and $+C$. Then the regions in exactly two sets force $-AB$, $-AC$ and $-BC$. Now the middle is counted $0$ times, and only $ABC$ can change this without a change elsewhere.' },
          { goal: 'Count exactly the elements that lie in $A$, but not in $B$ and not in $C$.', setup, check: () => (r().every((x, i) => x === (i ? 0 : 1)) ? true : r()[0] !== 1 ? 'the outer region of $A$ is not counted once.' : 'some other region is still counted.'), hint: 'Begin with $A$ alone. What must go away?', why: 'The sum is $A-AB-AC+ABC$. The middle was subtracted twice, so it must be added once.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A product of a series with a polynomial.
  product: {
    height: 330,
    desc: 'A table with a column for each power of x from 0 to 6. The first row holds the numbers of a sequence, the second row four numbers that the reader chooses, and the third row the coefficients of the product of the two series.',
    draw(fig) {
      const P = fig.plane(290, 118, 68, 4.1, 1.7, true), X = (/** @type {number} */ i) => -2.65 + i * 1.02, VALUES = [0, 1, -1], ONE = [1, 0, 0, 0, 0, 0, 0]; let a = 'one', b = [1, 0, 0, 0];
      const change = () => { goals.update(); draw(); }, pick = fig.choice('gf-a', () => a, (/** @type {string} */ v) => { a = v; change(); });
      function draw() {
        pick(); fig.clear(); const A = SERIES[a], c = product(A, b);
        A.forEach((_, i) => P.text([X(i), 1.42], i ? `x^{${i}}` : '1', { 'font-size': 14, ...mid('mute') }, 0, 5));
        for (const [s, y, h] of /** @type {[string, number, string][]} */ ([['A', 0.75, 'blue'], ['B', -0.25, 'yellow'], ['A·B', -1.25, 'ink']])) P.text([-3.62, y], s, { ...THICK, ...mid(h) }, 0, 5);
        A.forEach((x, i) => { P.text([X(i), 0.75], String(x), { ...mid('blue'), 'font-size': 16 }, 0, 5); P.text([X(i), -1.25], minus(c[i]), { ...THICK, 'font-size': Math.abs(c[i]) > 9 ? 13 : 16, ...mid(c[i] === ONE[i] ? 'green' : 'pink') }, 0, 5); });
        P.path([[-4, -0.78], [4, -0.78]], { stroke: paint('line'), 'stroke-width': 1.5 });
        b.forEach((x, i) => cell(P, { key: `b${i}`, label: `coefficient ${i} of B: ${minus(x)}`, on: !!x, box: corners(X(i) - 0.45, -0.65, 0.9, 0.8), s: minus(x), color: 'yellow', act: () => { b = b.map((q, k) => (k === i ? VALUES[(VALUES.indexOf(q) + 1) % 3] : q)); change(); } }));
        const poly = b.flatMap((x, i) => (x ? [`${x < 0 ? '− ' : '+ '}${Math.abs(x) === 1 && i ? '' : Math.abs(x)}${i ? (i === 1 ? 'x' : `x^${i}`) : ''}`] : [])).join(' '); fig.write(290, 272, `B = ${poly ? poly.replace(/^\+ /, '').replace(/^− /, '−') : '0'}`, { ...THICK, ...mid('yellow') });
        const ok = c.every((x, i) => x === ONE[i]); fig.write(290, 302, ok ? 'A·B = 1' : 'A·B is not 1', mid(ok ? 'green' : 'mute'));
      }
      const setup = (/** @type {string} */ v) => () => { a = v; b = [1, 0, 0, 0]; }, check = (/** @type {string} */ v, /** @type {string} */ name) => () => (a !== v ? `choose the sequence ${name}.` : product(SERIES[a], b).every((x, i) => x === ONE[i]) || `${((/** @type {number} */ i) => (i ? `the coefficient of $x${i === 1 ? '' : `^${i}`}$` : 'the constant term'))(product(SERIES[a], b).findIndex((x, i) => x !== ONE[i]))} is not yet right.`);
      const goals = fig.goals({
        state: () => [a, b],
        targets: [
          { goal: 'Take the sequence $1,1,1,\\dots$ and find $B$ with $A\\cdot B=1$.', setup: setup('one'), check: check('one', '$1,1,1,\\dots$'), hint: 'Each number of $A$ is equal to the one before it.', why: '$(1+x+x^2+\\cdots)(1-x)=1$, since each power is added and subtracted once. So $A=\\frac1{1-x}$.' },
          { goal: 'Take the sequence $1,1,2,3,5,\\dots$ and find $B$ with $A\\cdot B=1$.', setup: setup('fib'), check: check('fib', '$1,1,2,3,\\dots$'), hint: 'Each number is the sum of the two before it. So what is $a_n-a_{n-1}-a_{n-2}$?', why: '$B=1-x-x^2$, and $A=\\frac1{1-x-x^2}$. The polynomial says the same as the rule $a_n=a_{n-1}+a_{n-2}$.' },
          { goal: 'Take the sequence $0,1,1,1,\\dots$ and find $B$ with $A\\cdot B=1$.', setup: setup('late'), impossible: true, check: check('late', '$0,1,1,\\dots$'), why: 'The constant term of $A\\cdot B$ is the product of the two constant terms, so here it is always $0$. A series has an inverse only if its constant term has one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // An order of four numbers, drawn as lines that cross.
  strands: {
    height: 340,
    desc: 'Four numbers in some order in the upper row, and the same numbers in their usual order in the lower row. A line joins each number to itself. Two lines cross exactly if the larger number stands before the smaller one. Between the upper numbers a sign says which is larger.',
    draw(fig) {
      const P = fig.plane(290, 116, 86, 2.8, 1.25, true), T = [-2.1, -0.66, 0.66, 2.1], B = [-2.1, -0.85, 0.5, 2.1], HUE = ['blue', 'yellow', 'violet', 'orange'], SWAPS = ['1', '2', '3']; let p = [1, 2, 3, 4], n = 0;
      const change = () => { goals.update(); draw(); };
      fig.press('pe-s', (/** @type {string} */ v) => { if (v === 'r') { p = [1, 2, 3, 4]; n = 0; } else { const i = SWAPS.indexOf(v); p = p.map((x, k) => (k === i ? p[i + 1] : k === i + 1 ? p[i] : x)); n++; } change(); });
      function draw() {
        fig.clear(); const d = descents(p), v = inversions(p), c = cycles(p);
        p.forEach((x, i) => P.path([[T[i], 0.85], [B[x - 1], -0.85]], { stroke: paint(HUE[x - 1]), 'stroke-width': 3.5 }));
        p.forEach((x, i) => { for (const z of /** @type {Pt[]} */ ([[T[i], 0.85], [B[x - 1], -0.85]])) { P.dot(z, 15, 'var(--panel)'); P.dot(z, 15, wash(HUE[x - 1], 25), { stroke: paint(HUE[x - 1]), 'stroke-width': 2.5 }); P.text(z, String(x), { ...THICK, 'font-size': 14 }, 0, 5); } });
        for (let i = 0; i < 3; i++) P.text([(T[i] + T[i + 1]) / 2, 0.98], p[i] > p[i + 1] ? '>' : '<', { ...THICK, 'font-size': 15, ...mid(p[i] > p[i + 1] ? 'pink' : 'mute') }, 0, 5);
        fig.write(290, 252, `${v} inversion${v === 1 ? '' : 's'}, ${d} descent${d === 1 ? '' : 's'}`, THICK); fig.write(290, 280, `${c.length} cycle${c.length === 1 ? '' : 's'}: ${c.map((x) => `(${x.join(' ')})`).join(' ')}`, mid('blue')); fig.write(290, 308, `swaps so far: ${n}`, mid('mute'));
      }
      const setup = () => { p = [1, 2, 3, 4]; n = 0; }, now = () => { const [v, d, c] = [inversions(p), descents(p), cycles(p).length]; return `the order has $${v}$ inversion${v === 1 ? '' : 's'}, $${d}$ descent${d === 1 ? '' : 's'} and $${c}$ cycle${c === 1 ? '' : 's'}.`; };
      const goals = fig.goals({
        state: () => [p, n],
        targets: [
          { goal: 'Find an order with $3$ inversions, but only one descent.', setup, check: () => (inversions(p) === 3 && descents(p) === 1) || now(), hint: 'Bring one number past all the others.', why: 'Inversions look at all pairs, descents only at neighbours. So the two numbers measure different things.' },
          { goal: 'Make exactly $5$ swaps so that the numbers stand in their usual order again.', setup, impossible: true, check: () => (n > 5 ? 'these are more than $5$ swaps. Start again.' : `you made $${n}$ swap${n === 1 ? '' : 's'}, and there ${inversions(p) === 1 ? 'is one inversion' : `are $${inversions(p)}$ inversions`}.`), why: 'A swap of two neighbours changes only this one pair, so the number of inversions goes up or down by exactly $1$. It begins and ends with $0$, so the number of swaps must be even.' },
          { goal: 'Find an order with $5$ inversions and only one cycle.', setup, check: () => (inversions(p) === 5 && cycles(p).length === 1) || now(), hint: 'First make all $6$ inversions. Then swap once more at the right place.', why: 'Each swap changes the number of inversions by $1$, and also the number of cycles by $1$. So with four numbers their sum is always even, and here it is $5+1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A partition and its mirror image.
  boxes: {
    height: 350,
    desc: 'On the left a partition as rows of boxes, the longest row on top, with room for five rows of five boxes. On the right its mirror image, in which rows and columns have changed places. A tap on the left fills boxes or takes them away.',
    draw(fig) {
      const P = fig.plane(290, 140, 52, 5.1, 2.7, true), START = [4, 2, 1]; let l = [...START];
      const change = () => { goals.update(); draw(); }, k = 0.78;
      function draw() {
        fig.clear(); const m = mirror(l), box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ q) => corners(x, y - q, q, q);
        for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
          const full = (l[r] ?? 0) > c, z = box(-4.8 + c, 2.5 - r, 1); P.path(z, { close: 1, stroke: paint(full ? 'yellow' : 'line'), 'stroke-width': full ? 2.5 : 1, fill: full ? wash('yellow', r === c ? 45 : 18) : 'none' });
          P.tap(`c${r}${c}`, `row ${r + 1}, column ${c + 1}: ${full ? 'a box' : 'empty'}`, full, z, () => { l = touch(l, r, c); change(); });
        }
        m.forEach((n, r) => { for (let c = 0; c < n; c++) P.path(box(0.95 + c * k, 2.5 - r * k, k), { close: 1, stroke: paint('blue'), 'stroke-width': 2, fill: wash('blue', r === c ? 45 : 18) }); });
        fig.write(290, 306, l.length ? `${sum(l)} = ${l.join(' + ')}` : 'no box', { ...THICK, ...mid('yellow') }); fig.write(290, 334, l.length ? `mirror image: ${m.join(' + ')}` : '', mid('blue'));
      }
      const setup = () => { l = [...START]; }, same = () => l.join() === mirror(l).join(), now = () => (l.length ? `the figure shows $${sum(l)}=${l.join('+')}$.` : 'there is no box.');
      const goals = fig.goals({
        state: () => l,
        targets: [
          { goal: 'Find a partition of $8$ that is its own mirror image.', setup, check: () => (sum(l) === 8 ? same() || 'the mirror image is different.' : now()), hint: 'On the diagonal there must be an even number of boxes, here $2$.', why: 'The boxes beside the diagonal come in pairs. So a partition of $8$ of this kind has two boxes on the diagonal and three pairs.' },
          { goal: 'Find a partition of $2$ that is its own mirror image.', setup, impossible: true, check: () => (sum(l) === 2 ? 'the mirror image is different.' : now()), why: 'There are only the partitions $2$ and $1+1$, and the mirror exchanges them.' },
          { goal: 'Let the mirror image be $3+2+2$.', setup, check: () => mirror(l).join() === '3,2,2' || `now it is $${mirror(l).join('+') || 0}$.`, hint: 'The rows of the mirror image are the columns on the left.', why: 'From $3+3+1$ we get $3+2+2$, and the same step leads back. So the mirror pairs partitions with $r$ parts and partitions with largest part $r$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Triangulations of a hexagon and paths, changed on either side.
  hexagon: {
    height: 440,
    desc: 'Above, a hexagon that is cut into four triangles by three diagonals, with a thick base edge at the bottom. Below, a path of eight steps up or down that starts and ends on a line and never goes below it. The triangles are numbered from the base on, and each number stands also at one step up of the path. A change on one side changes the other.',
    draw(fig) {
      const P = fig.plane(290, 196, 68, 3.6, 2.85, true), at = /** @type {Pt[]} */ ([240, 180, 120, 60, 0, 300].map((t) => [1.5 * Math.cos((t * Math.PI) / 180), 1.35 + 1.5 * Math.sin((t * Math.PI) / 180)])), X = (/** @type {number} */ i) => -3.2 + 0.8 * i, Y = (/** @type {number} */ h) => -2.5 + 0.42 * h; let D = toDiagonals('UUDUDDUD');
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const w = toPath(D), h = heights(w), t = triangles(D);
        P.path(at, { close: 1, stroke: paint('blue'), 'stroke-width': 2.5, fill: wash('blue', 8) }); P.path([at[0], at[5]], { stroke: paint('blue'), 'stroke-width': 7 });
        for (const d of D) { const [a, b] = [...d].map(Number), m = [(at[a][0] + at[b][0]) / 2, (at[a][1] + at[b][1]) / 2]; P.path([at[a], at[b]], { stroke: paint('yellow'), 'stroke-width': 3.5 }); P.tap(`d${d}`, `turn the diagonal ${a + 1} ${b + 1}`, null, corners(m[0] - 0.37, m[1] - 0.37, 0.74, 0.74), () => { D = flip(D, d); change(); }); }
        t.forEach((q, i) => P.text([(at[q[0]][0] + at[q[1]][0] + at[q[2]][0]) / 3, (at[q[0]][1] + at[q[1]][1] + at[q[2]][1]) / 3], String(i + 1), { ...THICK, 'font-size': 13 }, 0, 5));
        P.path([[X(0) - 0.2, Y(0)], [X(8) + 0.2, Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.path(h.map((y, i) => /** @type {Pt} */ ([X(i), Y(y)])), { stroke: paint('green'), 'stroke-width': 3.5 });
        let n = 0; [...w].forEach((s, i) => { if (s === 'U') P.text([X(i) + 0.4, Y(h[i] + 0.5)], String(++n), { ...THICK, 'font-size': 12 }, -9, -3); });
        for (let i = 1; i < 8; i++) if (turns(w, i)) { P.dot([X(i), Y(h[i])], 6, paint('yellow')); P.tap(`p${i}`, `turn the corner after step ${i}`, null, corners(X(i) - 0.39, Y(h[i]) - 0.4, 0.78, 0.8), () => { D = toDiagonals(turn(w, i)); change(); }); }
        const k = h.slice(1, 8).filter((x) => !x).length; fig.write(290, 424, `in between, the path is ${k ? `on the line ${k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`}` : 'never on the line'}`, mid('mute'));
      }
      const setup = (/** @type {string} */ w) => () => { D = toDiagonals(w); }, inner = () => new Set(D.join('')).size === 3, zero = () => heights(toPath(D)).slice(1, 8).filter((x) => !x).length;
      const goals = fig.goals({
        state: () => D,
        targets: [
          { goal: 'Let the path go up four times in a row.', setup: setup('UUDUDDUD'), check: () => toPath(D).startsWith('UUUU') || 'there is a step down too early.', hint: 'Turn the corners of the path. Which corners can go up?', why: 'Now all diagonals end in the left corner of the base. There is no other triangulation with this path.' },
          { goal: 'Let the three diagonals form a triangle.', setup: setup('UUUDUDDD'), check: () => inner() || 'they do not form a triangle yet.', hint: 'Every second corner of the hexagon must be used.', why: 'There are two triangulations of this kind, and they have different paths. From each path we can find the way back.' },
          { goal: 'Let the diagonals form a triangle, and let the path be on the line three times in between.', setup: setup('UUUDUDDD'), impossible: true, check: () => (inner() ? `the path is on the line $${zero()}$ time${zero() === 1 ? '' : 's'} in between.` : zero() === 3 ? 'the diagonals do not form a triangle.' : 'neither is true yet.'), why: 'If the path is on the line three times in between, then it goes up and down four times. This belongs to only one triangulation, and there all diagonals end in the right corner of the base.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
