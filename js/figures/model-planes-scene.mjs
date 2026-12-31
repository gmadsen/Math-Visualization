// ABOUTME: The figures of the model theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/model-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { round } from './graph-kit.mjs';
import { THICK, arrow, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** What each language can reach on the numbers 0 to 11 with 12 = 0: the elements that a set must contain with its elements. @type {Record<string, (S: number[]) => number[]>} */
export const NEEDS = {
  next: (S) => S.map((x) => (x + 1) % 12),
  twice: (S) => S.map((x) => (2 * x) % 12),
  plus: (S) => [0, ...S.flatMap((x) => S.map((y) => (x + y) % 12))],
};
/** The elements that are missing, in order. @param {string} k @param {number[]} S */
export const lacking = (k, S) => [...new Set(NEEDS[k](S))].filter((x) => !S.includes(x)).sort((a, b) => a - b);

/** Four sentences about an order, and five orders with their truth values. */
export const SAYS = ['there is a smallest element', 'there is a largest element', 'between any two is a third one', 'each element has a next one'];
/** @type {{ name: string, true: number[] }[]} */
export const ORDERS = [{ name: 'ℕ', true: [1, 0, 0, 1] }, { name: 'ℤ', true: [0, 0, 0, 1] }, { name: 'ℚ', true: [0, 0, 1, 0] }, { name: 'ℝ', true: [0, 0, 1, 0] }, { name: '[0, 1]', true: [1, 1, 1, 0] }];
/** The sentences that are true in only one of two orders. @param {number} i @param {number} j */
export const split = (i, j) => SAYS.flatMap((_, k) => (ORDERS[i].true[k] !== ORDERS[j].true[k] ? [k] : []));

/** Pairs of lines that do not keep the order. @param {number[]} a @param {number[]} b */
export const crossings = (a, b) => a.flatMap((x, i) => a.slice(i + 1).flatMap((y, k) => ((x - y) * (b[i] - b[i + 1 + k]) > 0 ? [] : [[i, i + 1 + k]])));
/** The orders below: which places they have on the grid. @type {Record<string, { step: number, ok: (x: number) => boolean, from: number[], fixed: number }>} */
export const BELOW = {
  gap: { step: 0.5, ok: (x) => Math.abs(x) > 1 && Math.abs(x) <= 3, from: [-3, -2, 2, 3, -1.5], fixed: 0 },
  short: { step: 0.5, ok: (x) => Math.abs(x) < 2, from: [-1.5, -0.5, 0.5, 1.5, 0], fixed: 0 },
  whole: { step: 1, ok: (x) => Math.abs(x) <= 3 && Number.isInteger(x), from: [0, 1, 3, -2, -3], fixed: 2 },
};
export const ABOVE = [0, 1.5, -1.5, 0.75, 3];

/** The increasing map that keeps the parameters and sends x to y, or null if there is none. @param {number[]} A @param {number} x @param {number} y @returns {((t: number) => number) | null} */
export function shift(A, x, y) {
  const lo = Math.max(-Infinity, ...A.filter((a) => a <= x)), hi = Math.min(Infinity, ...A.filter((a) => a >= x));
  if (A.includes(x) || A.includes(y)) return x === y ? (t) => t : null; if (!(lo < y && y < hi)) return null;
  return (t) => (t <= lo || t >= hi ? t : t <= x ? (lo === -Infinity ? t + y - x : lo + ((t - lo) * (y - lo)) / (x - lo)) : hi === Infinity ? t + y - x : hi - ((hi - t) * (hi - y)) / (hi - x));
}

/** Whether chains with m and n points cannot be told apart in k rounds. @param {number} k @param {number} m @param {number} n */
export const alike = (k, m, n) => m === n || (m >= 2 ** k - 1 && n >= 2 ** k - 1);
/** The free points around position p, given the chosen positions on the same side: [first, last]. @param {number} n @param {number[]} P @param {number} p */
const gap = (n, P, p) => [Math.max(-1, ...P.filter((x) => x < p)) + 1, Math.min(n, ...P.filter((x) => x > p)) - 1];
/**
 * The best answer to a point p, with `left` rounds after this one; null if there is none.
 * @param {number[]} mine the points chosen before in the chain of p @param {number[]} other their partners @param {number} m @param {number} n @param {number} p @param {number} left
 */
export function answer(mine, other, m, n, p, left) {
  if (mine.includes(p)) return other[mine.indexOf(p)];
  const [a, b] = gap(m, mine, p), lo = mine.indexOf(a - 1), hi = mine.indexOf(b + 1), c = lo < 0 ? 0 : other[lo] + 1, d = hi < 0 ? n - 1 : other[hi] - 1; let pick = null, top = -1;
  for (let q = c; q <= d; q++) { let k = 0; while (k < left && alike(k + 1, p - a, q - c) && alike(k + 1, b - p, d - q)) k++; if (k > top) { top = k; pick = q; } }
  return pick;
}

/** The values of a x³ + b x² + c x modulo 5. @param {number[]} f [a, b, c] */
export const values = ([a, b, c]) => [0, 1, 2, 3, 4].map((x) => (a * x ** 3 + b * x * x + c * x) % 5);

const many = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 's'}`;

export const FIGURES = {
  // Which subsets are structures themselves?
  closed: {
    height: 440,
    desc: 'The numbers 0 to 11 on a circle. Chosen numbers are blue. Numbers that the language demands, but that are not chosen, are pink. For functions with one place, arrows lead from each chosen number to its value.',
    draw(fig) {
      const P = fig.plane(290, 170, 66, 3, 2.45, true), at = round(12, 2); let k = 'twice', S = [1];
      const b = fig.choice('su-l', () => k, (/** @type {string} */ v) => { k = v; change(); }), change = () => { goals.update(); draw(); }, good = () => S.length > 0 && !lacking(k, S).length;
      function draw() {
        fig.clear(); const x = lacking(k, S);
        if (k !== 'plus') for (const s of S) { const t = NEEDS[k]([s])[0]; if (t !== s) arrow(P, at[s], at[t], x.includes(t) ? 'pink' : 'blue', { gap: 0.36, head: 0.2, width: 2 }); }
        at.forEach((z, i) => { const on = S.includes(i), miss = x.includes(i), c = miss ? 'pink' : on ? 'blue' : 'mute'; P.dot(z, 14, 'var(--panel)'); P.dot(z, 14, on ? wash('blue', 28) : 'var(--inset)', { stroke: paint(c), 'stroke-width': on || miss ? 2.5 : 1.2, ...(miss ? { 'stroke-dasharray': '4 3' } : {}) }); P.text(z, String(i), { 'font-size': 14, ...(on ? { ...THICK, ...onWash('blue') } : mid(c)) }, 0, 5); P.tap(`n${i}`, `the number ${i}`, on, circle(z, 0.42, 16), () => { S = on ? S.filter((y) => y !== i) : [...S, i].sort((p, q) => p - q); change(); }); });
        fig.write(290, 360, !S.length ? 'a structure may not be empty' : x.length ? 'not a substructure' : 'a substructure', { ...THICK, ...mid(good() ? 'green' : 'pink') }); fig.write(290, 390, x.length ? `missing: ${x.join(', ')}` : 'nothing is missing', THICK); fig.write(290, 420, `${S.length} chosen`, mid('mute')); b();
      }
      const setup = (/** @type {string} */ l, /** @type {number[]} */ s) => () => { k = l; S = s; }, now = () => (good() ? `this is a substructure with $${S.length}$ element${S.length === 1 ? '' : 's'}.` : S.length ? 'some values are missing.' : 'nothing is chosen.');
      const goals = fig.goals({
        state: () => [k, S],
        targets: [
          { goal: 'With the function “twice”, find a substructure with exactly $3$ elements.', setup: setup('twice', [1]), check: () => (k !== 'twice' ? 'choose the function “twice”.' : (good() && S.length === 3) || now()), hint: 'Which numbers come back to themselves, and which ones go round in a small circle?', why: 'For example $0,4,8$: the number $0$ goes to itself, and $4$ and $8$ go to each other. The numbers $3,6,0$ work too, since $3$ goes to $6$, and $6$ goes to $0$.' },
          { goal: 'With the function “next”, find a substructure that does not contain $0$.', setup: setup('next', [1]), impossible: true, check: () => now(), why: 'From each element we come to $0$, if we take the next one often enough. So a substructure contains all twelve numbers.' },
          { goal: 'With $0$ and $+$, find the smallest substructure that contains $8$ and $6$.', setup: setup('plus', [6, 8]), check: () => (k !== 'plus' ? 'choose $0$ and $+$.' : !S.includes(6) || !S.includes(8) ? '$6$ and $8$ must be chosen.' : (good() && S.length === 6) || now()), hint: 'Add the missing numbers one after another.', why: 'From $8+6=14$ we get $2$, and then all even numbers. The set of even numbers is closed under $+$, so nothing else is needed.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sentences that separate two orders.
  apart: {
    height: 400,
    desc: 'A table with five orders as rows and four sentences as columns. The two chosen rows show in which columns the sentence is true or false.',
    draw(fig) {
      const P = fig.plane(290, 150, 58, 4, 2.55, true); let R = [0, 2], q = 2;
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const y = (/** @type {number} */ i) => 1.35 - 0.85 * i, x = (/** @type {number} */ j) => -0.75 + 1.15 * j;
        SAYS.forEach((_, j) => { const on = j === q, box = corners(x(j) - 0.45, 1.85, 0.9, 0.62); P.path(box, { close: 1, stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 3 : 1.5, fill: on ? wash('yellow', 20) : 'var(--inset)' }); P.text([x(j), 2.16], String(j + 1), { ...THICK, ...(on ? onWash('yellow') : mid('mute')) }, 0, 5); P.tap(`s${j + 1}`, `sentence ${j + 1}: ${SAYS[j]}`, on, box, () => { q = j; change(); }); });
        ORDERS.forEach((o, i) => {
          const on = R.includes(i), box = corners(-3.2, y(i) - 0.35, 1.6, 0.7); P.path(box, { close: 1, stroke: paint(on ? 'blue' : 'line'), 'stroke-width': on ? 3 : 1.5, fill: on ? wash('blue', 20) : 'var(--inset)' }); P.text([-2.4, y(i)], o.name, { ...THICK, 'font-size': 16, ...(on ? onWash('blue') : mid('mute')) }, 0, 6); P.tap(`o${i}`, `the order ${o.name}`, on, box, () => { if (!on) { R = [R[1], i]; change(); } });
          o.true.forEach((t, j) => P.text([x(j), y(i)], on ? (t ? 'yes' : 'no') : '·', on ? { ...(j === q ? { ...THICK, 'font-size': 17 } : { 'font-size': 15 }), ...mid(t ? 'green' : 'pink') } : mid('mute'), 0, 5));
        });
        const s = split(R[0], R[1]).includes(q); fig.write(290, 322, `${q + 1}: ${SAYS[q]}`, { ...THICK, ...mid('yellow') }); fig.write(290, 352, `${ORDERS[R[0]].name} and ${ORDERS[R[1]].name}: ${s ? 'this separates them' : 'the same answer'}`, { ...THICK, ...mid(s ? 'green' : 'ink') }); fig.write(290, 382, 'tap an order to choose it', mid('mute'));
      }
      const setup = (/** @type {number[]} */ r, /** @type {number} */ s) => () => { R = r; q = s; }, is = (/** @type {number} */ i, /** @type {number} */ j) => R.includes(i) && R.includes(j), now = () => { const n = split(R[0], R[1]).length; return `$${n}$ of the four sentences separate${n === 1 ? 's' : ''} these two orders.`; };
      const goals = fig.goals({
        state: () => [R, q],
        targets: [
          { goal: 'Choose $\\mathbb N$ and $\\mathbb Z$, and a sentence that is true in only one of them.', setup: setup([0, 2], 2), check: () => (!is(0, 1) ? 'choose $\\mathbb N$ and $\\mathbb Z$.' : split(0, 1).includes(q) || 'this sentence has the same answer in both.'), hint: 'Where do the numbers of $\\mathbb N$ begin?', why: '$\\mathbb N$ has a smallest element, and $\\mathbb Z$ has none. One sentence is enough: the two are not elementarily equivalent.' },
          { goal: 'Choose $\\mathbb Q$ and $\\mathbb R$, and a sentence that is true in only one of them.', setup: setup([1, 2], 3), impossible: true, check: () => (!is(2, 3) ? 'choose $\\mathbb Q$ and $\\mathbb R$.' : 'this sentence has the same answer in both.'), why: 'None of the four sentences does it. And no other first-order sentence about $\\lt$ does it either. We will see why in section 3, and once more in section 5.' },
          { goal: 'Choose two orders that are separated by each of the four sentences.', setup: setup([2, 3], 0), check: () => split(R[0], R[1]).length === 4 || now(), hint: 'Look for two rows that are opposite in each column.', why: 'In $[0,1]$ there is a smallest and a largest element, and the order is dense. In $\\mathbb Z$ all this is false, but each element has a next one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Partners that keep the order.
  partners: {
    height: 350,
    desc: 'Two lines. On the upper one there are five points with the numbers 1 to 5, on the lower one their partners, which can be moved. Lines join partners. Lines that cross are pink.',
    draw(fig) {
      const P = fig.plane(290, 122, 74, 3.65, 1.65, true); let k = 'gap', b = BELOW.gap.from;
      const c = fig.choice('pa-o', () => k, (/** @type {string} */ v) => { k = v; b = BELOW[k].from; change(); }), change = () => { goals.update(); draw(); }, bad = () => crossings(ABOVE, b);
      function draw() {
        fig.clear(); const o = BELOW[k], x = bad(); P.path([[-3.55, 1.05], [3.55, 1.05]], { stroke: paint('line'), 'stroke-width': 2 });
        if (k === 'gap') for (const s of [1, -1]) P.path([[s * 3.55, -1.05], [s, -1.05]], { stroke: paint('line'), 'stroke-width': 2 }); else if (k === 'short') P.path([[-2, -1.05], [2, -1.05]], { stroke: paint('line'), 'stroke-width': 2 }); else for (let i = -3; i <= 3; i++) P.path([[i, -0.93], [i, -1.17]], { stroke: paint('mute'), 'stroke-width': 2 });
        if (k !== 'whole') for (const e of k === 'gap' ? [-1, 1] : [-2, 2]) P.dot([e, -1.05], 4, 'var(--panel)', { stroke: paint('mute'), 'stroke-width': 1.5 });
        ABOVE.forEach((a, i) => P.path([[a, 1.05], [b[i], -1.05]], { stroke: paint(x.some((p) => p.includes(i)) ? 'pink' : 'green'), 'stroke-width': 2.5 }));
        ABOVE.forEach((a, i) => { P.dot([a, 1.05], 8, paint('blue')); P.text([a, 1.05], String(i + 1), { ...THICK, 'font-size': 14 }, 0, -14); });
        b.forEach((z, i) => { if (i < o.fixed) P.dot([z, -1.05], 7, paint('blue')); else P.drag(`b${i + 1}`, `the partner of ${i + 1}`, [z, -1.05], { flat: true, step: o.step, ok: (w) => o.ok(w[0]) && !b.some((y, j) => j !== i && y === w[0]), r: 7, by: (/** @type {Pt} */ d) => { let t = z + Math.sign(d[0]) * o.step; while (Math.abs(t) <= 3 && (!o.ok(t) || b.includes(t))) t += Math.sign(d[0] || 1) * o.step; return [Math.abs(t) <= 3 && d[0] ? t : z, -1.05]; } }, (w) => { b = b.map((y, j) => (j === i ? w[0] : y)); change(); }); P.text([z, -1.05], String(i + 1), { ...THICK, 'font-size': 14 }, 0, 24); });
        fig.write(290, 276, x.length ? `${many(x.length, 'pair')} in the wrong order` : 'the order is kept', { ...THICK, ...mid(x.length ? 'pink' : 'green') }); fig.write(290, 306, { gap: 'below: x < −1 or x > 1', short: 'below: −2 < x < 2', whole: 'below: whole numbers' }[k] ?? '', THICK); fig.write(290, 336, o.fixed ? 'the partners of 1 and 2 are fixed' : 'move the yellow points', mid('mute')); c();
      }
      const setup = (/** @type {string} */ v) => () => { k = v; b = BELOW[v].from; }, now = () => `$${bad().length}$ pair${bad().length === 1 ? ' is' : 's are'} in the wrong order.`;
      const goals = fig.goals({
        state: () => [k, b],
        targets: [
          { goal: 'Below there is a hole from $-1$ to $1$. Place the partners so that the order is kept.', setup: setup('gap'), check: () => (k !== 'gap' ? 'choose the line with a hole.' : !bad().length || now()), hint: 'Read the numbers above from left to right: $3,1,4,2,5$.', why: 'The hole does no harm. Nobody who only sees the order can notice it, since no point lies at its edge.' },
          { goal: 'Below are the whole numbers, and the partners of $1$ and $2$ are fixed. Place the others so that the order is kept.', setup: setup('whole'), impossible: true, check: () => (k !== 'whole' ? 'choose the whole numbers.' : now()), why: 'The point $4$ lies between $1$ and $2$. But between $0$ and $1$ there is no whole number. The order below is not dense.' },
          { goal: 'Below there are only the numbers between $-2$ and $2$. Place the partners so that the order is kept.', setup: setup('short'), check: () => (k !== 'short' ? 'choose the short line.' : !bad().length || now()), hint: 'Again the order from left to right is $3,1,4,2,5$.', why: 'Lengths do not matter, only the order. A short dense line without ends offers as many places as a long one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Same type over some parameters.
  types: {
    height: 370,
    desc: 'Two copies of the line of rational numbers. The yellow squares are the parameters. If x and y have the same type, lines show an increasing map from the upper copy to the lower one that keeps the parameters and sends x to y.',
    draw(fig) {
      const P = fig.plane(290, 132, 74, 3.65, 1.8, true), PLACES = [-2, 0, 2]; let A = /** @type {number[]} */ ([]), x = -1, y = 1;
      const change = () => { goals.update(); draw(); }, f = () => shift(A, x, y);
      function draw() {
        fig.clear(); const g = f(); for (const h of [1.15, -0.45]) P.path([[-3.55, h], [3.55, h]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        if (g) for (let t = -3.5; t <= 3.5; t += 0.25) if (Math.abs(g(t)) <= 3.5) P.path([[t, 1.15], [g(t), -0.45]], { stroke: paint(t === x ? 'green' : 'line'), 'stroke-width': t === x ? 3.5 : 1.3 });
        PLACES.forEach((p) => { const on = A.includes(p); if (on) for (const h of [1.15, -0.45]) P.path(corners(p - 0.13, h - 0.13, 0.26, 0.26), { close: 1, stroke: 'none', fill: paint('yellow') }); const box = corners(p - 0.5, -1.75, 1, 0.56); P.path(box, { close: 1, stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 3 : 1.5, fill: on ? wash('yellow', 20) : 'var(--inset)' }); P.text([p, -1.47], String(p).replace('-', '−'), { ...THICK, 'font-size': 15, ...(on ? onWash('yellow') : mid('mute')) }, 0, 5); P.tap(`p${p}`, `the parameter ${p}`, on, box, () => { A = on ? A.filter((q) => q !== p) : [...A, p].sort((q, r) => q - r); change(); }); });
        const go = (/** @type {string} */ key, /** @type {number} */ v, /** @type {number} */ h, /** @type {(v: number) => void} */ set) => P.drag(key, `the point ${key}`, [v, h], { flat: true, step: 0.5, color: paint('blue'), ok: (w) => Math.abs(w[0]) <= 3, r: 9 }, (w) => { set(w[0]); change(); });
        go('x', x, 1.15, (v) => { x = v; }); go('y', y, -0.45, (v) => { y = v; }); P.text([x, 1.15], 'x', { ...THICK, 'font-size': 16 }, 0, -16); P.text([y, -0.45], 'y', { ...THICK, 'font-size': 16 }, 0, 24);
        fig.write(290, 296, g ? 'x and y have the same type' : 'x and y have different types', { ...THICK, ...mid(g ? 'green' : 'pink') }); fig.write(290, 326, `${many(A.length, 'parameter')}: ${many(2 * A.length + 1, 'type')} in all`, THICK); fig.write(290, 356, 'tap a box to choose a parameter', mid('mute'));
      }
      const setup = (/** @type {number[]} */ a, /** @type {number} */ u, /** @type {number} */ v) => () => { A = a; x = u; y = v; }, now = () => (f() ? '$x$ and $y$ have the same type.' : '$x$ and $y$ have different types.');
      const goals = fig.goals({
        state: () => [A, x, y],
        targets: [
          { goal: 'Do not move $x$ and $y$. Choose one parameter, so that they have different types.', setup: setup([], -1, 1), check: () => (x !== -1 || y !== 1 ? 'the points have been moved.' : A.length !== 1 ? 'choose exactly one parameter.' : !f() || now()), hint: 'What can one say about $x$, but not about $y$?', why: 'With the parameter $0$ we can say $x\\lt0$, and this is false for $y$. Without parameters all rational numbers have the same type.' },
          { goal: 'Take only the parameter $2$. Place $x$ and $y$, both smaller than $2$, so that they have different types.', setup: setup([2], -1, 1), impossible: true, check: () => (A.join() !== '2' ? 'take only the parameter $2$.' : x >= 2 || y >= 2 ? 'both must be smaller than $2$.' : now()), why: 'We can stretch and shrink the part below $2$ so that $x$ goes to $y$ and the order is kept. Such a map keeps every formula. So nothing that we say with the parameter $2$ separates them.' },
          { goal: 'Place $x$ so that no other number has the same type as $x$.', setup: setup([0, 2], -1, 1), check: () => A.includes(x) || 'other numbers in the same gap have the same type.', hint: 'Which formula is true for only one number?', why: 'If $x$ is a parameter $a$ itself, then its type contains the formula $x=a$. All other types here belong to a whole gap between parameters.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Spoiler against the best Duplicator.
  rounds: {
    height: 340,
    desc: 'Two chains of points, in order from left to right. The reader chooses a point in one chain, and the opponent answers in the other one. Chosen points carry the number of the round.',
    draw(fig) {
      const P = fig.plane(290, 110, 74, 3.65, 1.5, true); let m = 2, n = 3, k = 2, A = /** @type {number[]} */ ([]), B = /** @type {number[]} */ ([]), won = false, last = -1, note = '';
      const change = () => { goals.update(); draw(); }, over = () => won || A.length === k, place = (/** @type {number} */ c, /** @type {number} */ i, /** @type {number} */ h) => /** @type {Pt} */ ([(i - (c - 1) / 2) * 1.45, h]);
      fig.press('ef-r', () => { note = A.length || won ? '' : 'nothing has been chosen yet'; A = []; B = []; won = false; last = -1; change(); });
      const play = (/** @type {boolean} */ up, /** @type {number} */ p) => { note = ''; const mine = up ? A : B, other = up ? B : A; if (over()) note = 'the game is over'; else if (mine.includes(p)) note = 'this point is chosen already'; else { const q = answer(mine, other, up ? m : n, up ? n : m, p, k - mine.length - 1); if (q === null) { won = true; last = up ? p : m + p; } else { A = [...A, up ? p : q]; B = [...B, up ? q : p]; } } change(); };
      function draw() {
        fig.clear(); for (const [c, h] of /** @type {Pt[]} */ ([[m, 0.8], [n, -0.8]])) if (c > 1) P.path([place(c, 0, h), place(c, c - 1, h)], { stroke: paint('line'), 'stroke-width': 2 }); A.forEach((a, i) => P.path([place(m, a, 0.8), place(n, B[i], -0.8)], { stroke: paint('blue'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));
        for (const [c, h, L, up] of /** @type {[number, number, number[], boolean][]} */ ([[m, 0.8, A, true], [n, -0.8, B, false]])) for (let i = 0; i < c; i++) { const z = place(c, i, h), r = L.indexOf(i), hot = won && last === (up ? i : m + i), col = hot ? 'pink' : r < 0 ? 'mute' : 'blue'; P.dot(z, 14, 'var(--panel)'); P.dot(z, 14, r < 0 && !hot ? 'var(--inset)' : wash(col, 26), { stroke: paint(col), 'stroke-width': hot ? 4 : 2 }); if (r >= 0 || hot) P.text(z, String(hot ? A.length + 1 : r + 1), { ...THICK, 'font-size': 15 }, 0, 5); P.tap(`${up ? 'a' : 'b'}${i + 1}`, `${up ? 'upper' : 'lower'} chain, point ${i + 1}`, r >= 0, circle(z, 0.45, 16), () => play(up, i)); }
        fig.write(290, 258, won ? 'no answer: you have won' : over() ? 'the opponent had an answer each time' : `round ${A.length + 1} of ${k}: choose a point`, { ...THICK, ...mid(won ? 'green' : over() ? 'pink' : 'yellow') }); fig.write(290, 288, `chains with ${m} and ${n} points`, THICK); fig.write(290, 318, note || 'dashed: a choice and its answer', mid('mute'));
      }
      const setup = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ r) => () => { m = a; n = b; k = r; A = []; B = []; won = false; last = -1; note = ''; }, now = () => (over() ? 'the opponent had an answer each time. Start again.' : `$${A.length}$ of $${k}$ rounds are played.`);
      const goals = fig.goals({
        state: () => [m, n, A, B, won],
        targets: [
          { goal: 'The chains have $2$ and $3$ points. Win in two rounds.', setup: setup(2, 3, 2), check: () => won || now(), hint: 'Is there a point in the longer chain that has neighbours on both sides?', why: 'The middle one of three points has a smaller and a larger one. In the chain with two points no element has both. This sentence nests two quantifiers: there is an $x$ such that there is a smaller one and there is a larger one.' },
          { goal: 'The chains have $3$ and $4$ points. Win in two rounds.', setup: setup(3, 4, 2), impossible: true, check: () => (won ? 'you have won.' : now()), why: 'The opponent answers an end with an end, and a point between with a point between. Then on each side both chains have no points, or both have at least one. So there is an answer in the second round as well.' },
          { goal: 'The chains have $3$ and $4$ points. Now win in three rounds.', setup: setup(3, 4, 3), check: () => won || now(), hint: 'Begin with a point in the middle of one chain. After the answer, on one side the chains have $1$ and $2$ points.', why: 'A third round is enough. So there is a sentence with three nested quantifiers that is true in one of the chains and false in the other.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Polynomials on a finite field.
  finite: {
    height: 340,
    desc: 'Above the numbers x from 0 to 4, below the possible values from 0 to 4. Arrows lead from each x to the value of the polynomial, modulo 5. Values that are not reached are pink.',
    draw(fig) {
      const P = fig.plane(290, 122, 74, 3.4, 1.65, true), IDS = ['ax-a', 'ax-b', 'ax-c'], S0 = [0, 0, 2], sliders = IDS.map((id, i) => fig.control(id, S0[i])); let f = S0;
      const change = () => { goals.update(); draw(); }, V = () => values(f), hit = () => new Set(V()).size, name = () => ['x^3', 'x^2', 'x'].flatMap((t, i) => (f[i] ? [`${f[i] === 1 ? '' : f[i]}${t}`] : [])).join(' + ') || '0';
      sliders.forEach((s, i) => s.addEventListener('input', () => { f = f.map((x, j) => (j === i ? +s.value : x)); change(); }));
      function draw() {
        IDS.forEach((id, i) => { sliders[i].value = String(f[i]); fig.control(`${id}-v`).textContent = String(f[i]); }); fig.clear(); const v = V(), at = (/** @type {number} */ x, /** @type {number} */ h) => /** @type {Pt} */ ([(x - 2) * 1.4, h]);
        v.forEach((y, x) => arrow(P, at(x, 1.1), at(y, -1.1), v.filter((w) => w === y).length > 1 ? 'yellow' : 'blue', { gap: 0.28, head: 0.24, width: 2.5 }));
        for (let i = 0; i < 5; i++) for (const h of [1.1, -1.1]) { const no = h < 0 && !v.includes(i); P.dot(at(i, h), 14, no ? wash('pink', 24) : 'var(--inset)', { stroke: paint(no ? 'pink' : 'blue'), 'stroke-width': 2 }); P.text(at(i, h), String(i), { ...THICK, 'font-size': 15 }, 0, 5); }
        fig.write(290, 268, `f(x) = ${name()}`, { ...THICK, ...mid('blue') }); fig.write(290, 298, `${many(hit(), 'value')} reached`, THICK); fig.write(290, 328, hit() === 5 ? 'no value comes twice' : 'some value comes more than once', mid(hit() === 5 ? 'green' : 'yellow'));
      }
      const setup = () => { f = S0; }, now = () => `$${hit()}$ value${hit() === 1 ? ' is' : 's are'} reached.`;
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Let $x^3$ occur in the polynomial, and let all five values be reached.', setup, check: () => (!f[0] ? '$x^3$ does not occur.' : hit() === 5 || now()), hint: 'Try $x^3$ alone.', why: 'All five values are reached, so no value can come twice. For finite sets of the same size the two properties always go together.' },
          { goal: 'Let exactly three values be reached.', setup, check: () => hit() === 3 || now(), hint: 'For which polynomial do $x$ and $-x$ have the same value?', why: 'Five numbers go to only three places, so some value comes more than once. For $x^2$ the reason is that $x$ and $-x$ have the same square.' },
          { goal: 'Let no value come twice, but let some value not be reached.', setup, impossible: true, check: () => now(), why: 'If no value comes twice, then five numbers have five different values. There are only five, so all are reached.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
