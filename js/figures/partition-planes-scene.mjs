// ABOUTME: The figures of the partitions page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/partition-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const sum = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0);
/** p(0), …, p(n), by Euler's recurrence. @param {number} n */
export function counts(n) {
  const p = [1]; for (let m = 1; m <= n; m++) { let s = 0; for (let k = 1; (k * (3 * k - 1)) / 2 <= m; k++) { const a = (k * (3 * k - 1)) / 2, b = a + k; s += (k % 2 ? 1 : -1) * (p[m - a] + (b <= m ? p[m - b] : 0)); } p.push(s); }
  return p;
}
/** The partition whose rows are the columns of L. @param {number[]} L */
export const mirror = (L) => Array.from({ length: L[0] ?? 0 }, (_, j) => L.filter((x) => x > j).length);
/** The rows in which one box can be added; with `strict` all rows must stay different. @param {number[]} L @param {number} rows @param {number} cols @param {boolean} [strict] */
export const roomy = (L, rows, cols, strict = false) => [...L, 0].map((x, i) => i).filter((i) => i < rows && (L[i] ?? 0) < cols && (i === 0 || (L[i] ?? 0) + (strict ? 1 : 0) < L[i - 1]));
/** The rows from which the last box can be taken. @param {number[]} L @param {boolean} [strict] */
export const loose = (L, strict = false) => L.map((_, i) => i).filter((i) => i === L.length - 1 || L[i] - 1 >= L[i + 1] + (strict ? 1 : 0));
/** @param {number[]} L @param {number} i @param {number} d */
const change1 = (L, i, d) => { const M = [...L]; M[i] = (M[i] ?? 0) + d; return M.filter((x) => x > 0); };
/** The smallest row, the length of the slope at the right, and the result of Franklin's move or null. @param {number[]} L all different */
export function franklin(L) {
  const s = L[L.length - 1] ?? 0; let d = L.length ? 1 : 0; while (d < L.length && L[d] === L[0] - d) d++;
  let to = /** @type {number[] | null} */ (null);
  if (s && s <= d && !(d === L.length && s === d)) to = L.slice(0, -1).map((x, i) => x + (i < s ? 1 : 0)); else if (s > d && !(d === L.length && s === d + 1)) to = [...L.map((x, i) => x - (i < d ? 1 : 0)), d];
  return { s, d, to };
}
/** Joins two parts equal to x, or cuts one part x into halves; null if that is not possible. @param {number[]} L @param {number} x @param {string} mode 'j' or 's' */
export function joined(L, x, mode) {
  const M = [...L], take = () => M.splice(M.indexOf(x), 1); if (mode === 'j') { if (L.filter((y) => y === x).length < 2) return null; take(); take(); M.push(2 * x); } else { if (x % 2) return null; take(); M.push(x / 2, x / 2); }
  return M.sort((a, b) => b - a);
}
export const different = (/** @type {number[]} */ L) => new Set(L).size === L.length;
/** ∏(1 − e^(−2πnt)), with `factor` times e^(−2πt/24). @param {number} t @param {boolean} factor */
export function eta(t, factor) { let p = factor ? Math.exp((-2 * Math.PI * t) / 24) : 1; for (let n = 1; n < 400; n++) p *= 1 - Math.exp(-2 * Math.PI * n * t); return p; }

// ---- drawing ----

const many = (/** @type {number} */ n, /** @type {string} */ s, p = `${s}s`) => `${n} ${n === 1 ? s : p}`, plus = (/** @type {number[]} */ L) => L.join(' + ') || 'empty';
/** A diagram of boxes with its upper left corner at o. @param {any} P @param {number[]} L @param {Pt} o @param {number} h @param {(i: number, j: number) => string} color */
const boxes = (P, L, o, h, color) => L.forEach((x, i) => { for (let j = 0; j < x; j++) P.path(corners(o[0] + j * h, o[1] - (i + 1) * h, h, h), { close: 1, stroke: paint(color(i, j)), 'stroke-width': 2, fill: wash(color(i, j), 25) }); });
/** Taps that add a box or take one away. @param {any} P @param {number[]} L @param {Pt} o @param {number} h @param {{ rows: number, cols: number, strict?: boolean, max?: number }} lim @param {(L: number[]) => void} set */
function taps(P, L, o, h, { rows, cols, strict = false, max = 99 }, set) {
  const at = (/** @type {number} */ i, /** @type {number} */ j) => corners(o[0] + j * h, o[1] - (i + 1) * h, h, h);
  if (sum(L) < max) for (const i of roomy(L, rows, cols, strict)) { const j = L[i] ?? 0; P.path(at(i, j), { close: 1, stroke: paint('green'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); P.text([o[0] + (j + 0.5) * h, o[1] - (i + 0.5) * h], '+', { ...THICK, ...mid('green') }, 0, 5); P.tap(`a${i + 1}`, `add a box to row ${i + 1}`, null, at(i, j), () => set(change1(L, i, 1))); }
  for (const i of loose(L, strict)) { const j = L[i] - 1; P.text([o[0] + (j + 0.5) * h, o[1] - (i + 0.5) * h], '−', THICK, 0, 5); P.tap(`r${i + 1}`, `take a box from row ${i + 1}`, null, at(i, j), () => set(change1(L, i, -1))); }
}

/** @type {Record<string, import('./plane-scene.mjs').Figure>} */
export const FIGURES = {
  // A diagram and its mirror image.
  mirror: {
    height: 408,
    desc: 'On the left a diagram of blue boxes in rows, to which boxes can be added. On the right, in orange, the same diagram with rows and columns exchanged.',
    draw(fig) {
      const P = fig.plane(290, 160, 40, 6.9, 3.5, true); let L = [4, 2, 1];
      const set = (/** @type {number[]} */ M) => { L = M; goals.update(); draw(); };
      function draw() {
        fig.clear(); const M = mirror(L); P.path([[0, 3.2], [0, -3.2]], { stroke: paint('line'), 'stroke-width': 1.5 });
        boxes(P, L, [-6.5, 3.2], 1, () => 'blue'); boxes(P, M, [0.5, 3.2], 1, () => 'orange'); taps(P, L, [-6.5, 3.2], 1, { rows: 6, cols: 6, max: 20 }, set);
        fig.write(290, 332, `${sum(L)} = ${plus(L)}`, { ...THICK, ...mid('blue') }); fig.write(290, 360, `${sum(M)} = ${plus(M)}`, { ...THICK, ...mid('orange') }); fig.write(290, 388, String(L) === String(M) ? 'both are the same' : 'tap + to add a box, − to take one', String(L) === String(M) ? { ...THICK, ...mid('green') } : mid('mute'));
      }
      const start = () => { L = [4, 2, 1]; }, now = () => (sum(L) ? `you have $${L.join('+')}=${sum(L)}$.` : 'there are no boxes.');
      const goals = fig.goals({
        state: () => L,
        targets: [
          { goal: 'Build a partition of $10$ that equals its mirror image.', setup: start, check: () => (sum(L) === 10 && String(L) === String(mirror(L))) || now(), hint: 'The first row and the first column must have the same length, and so on.', why: 'The diagram is symmetric with respect to the diagonal.' },
          { goal: 'Build a partition of $9$ with exactly three parts, whose mirror image has a part $4$ or larger.', setup: start, impossible: true, check: () => (sum(L) === 9 && L.length === 3 && mirror(L)[0] >= 4) || now(), why: 'The columns of the diagram have at most three boxes, because there are only three rows. So all parts of the mirror image are at most $3$.' },
          { goal: 'Build a partition of $12$ into four parts, in which the largest part is $5$.', setup: start, check: () => (sum(L) === 12 && L.length === 4 && L[0] === 5) || now(), hint: 'Begin with a first row of $5$ boxes and three rows below it.', why: 'Its mirror image has five parts, and the largest one is $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // From odd parts to different parts and back.
  double: {
    height: 440,
    desc: 'Horizontal bars, one for each part of a partition of 12, the longest at the top.',
    draw(fig) {
      const P = fig.plane(290, 170, 36, 7.4, 4.4, true); let L = [3, 3, 3, 1, 1, 1], mode = 'j';
      const pick = fig.choice('pd-m', () => mode, (/** @type {string} */ v) => { mode = v; draw(); });
      const change = () => { goals.update(); draw(); };
      function draw() {
        pick();
        fig.clear(); L.forEach((x, i) => { const Q = corners(-6, 3.95 - i * 1, x, 0.8), M = joined(L, x, mode), c = x % 2 ? 'orange' : 'blue'; Q.forEach((q) => { q[1] -= 0.4; }); P.path(Q, { close: 1, stroke: paint(M ? c : 'mute'), 'stroke-width': M ? 3 : 1.5, fill: wash(c, 25) }); P.text([-6.35, Q[0][1] + 0.4], String(x), THICK, 0, 5); P.tap(`b${i + 1}`, `part ${x}, number ${i + 1}`, null, corners(-7, Q[0][1] - 0.1, Math.max(3, x + 1), 1), () => { if (M) { L = M; change(); } }); });
        const odd = L.every((x) => x % 2), dif = different(L), can = L.some((x) => joined(L, x, mode));
        fig.write(290, 356, `12 = ${plus(L)}`, THICK); fig.write(290, 384, odd ? 'all parts are odd' : dif ? 'all parts are different' : 'neither all odd nor all different', { ...THICK, ...mid(odd ? 'orange' : dif ? 'blue' : 'mute') }); fig.write(290, 412, can ? (mode === 'j' ? 'tap a part that occurs twice' : 'tap an even part') : mode === 'j' ? 'nothing is left to join' : 'nothing is left to cut', mid('mute'));
      }
      const setup = (/** @type {number[]} */ M, /** @type {string} */ m) => () => { L = M; mode = m; pick(); }, now = () => `you have $${L.join('+')}$.`;
      const goals = fig.goals({
        state: () => L,
        targets: [
          { goal: 'Begin with $3+3+3+1+1+1$. Join equal parts until all parts are different.', setup: setup([3, 3, 3, 1, 1, 1], 'j'), check: () => different(L) || now(), hint: 'Tap a part that occurs at least twice.', why: 'You get $6+3+2+1$. The three parts $3$ became $6+3$, and the three parts $1$ became $2+1$.' },
          { goal: 'Begin with $5+4+2+1$. Cut even parts into halves until all parts are odd.', setup: setup([5, 4, 2, 1], 's'), check: () => L.every((x) => x % 2 === 1) || now(), hint: 'After a cut the halves may be even again.', why: 'You get $5$ and seven parts $1$. If you join equal parts again, you come back.' },
          { goal: 'Begin with $3+3+3+1+1+1$ again. By joining and cutting, reach a partition with different parts that is not $6+3+2+1$.', setup: setup([3, 3, 3, 1, 1, 1], 'j'), impossible: true, check: () => (different(L) && String(L) !== '6,3,2,1') || now(), why: 'Cut all even parts completely, and you always get back the three parts $3$ and three parts $1$. And three equal parts can be joined to different ones in only one way: $3=2+1$ in the binary system.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Franklin's move.
  move: {
    height: 420,
    desc: 'Rows of boxes with different lengths. The boxes of the last row are blue, the boxes on the slope at the right end are orange.',
    draw(fig) {
      const P = fig.plane(290, 150, 46, 6, 2.95, true), o = /** @type {Pt} */ ([-4.7, 2.6]); let L = [5, 3];
      const set = (/** @type {number[]} */ M) => { L = M; goals.update(); draw(); };
      fig.press('pf-m', () => { const { to } = franklin(L); if (to) set(to); });
      function draw() {
        fig.clear(); const { s, d, to } = franklin(L), n = L.length;
        boxes(P, L, o, 1, (i, j) => (i < d && j === L[i] - 1 ? 'orange' : i === n - 1 ? 'blue' : 'mute')); taps(P, L, o, 1, { rows: 5, cols: 8, strict: true, max: 15 }, set);
        fig.write(290, 322, n ? `${sum(L)} = ${plus(L)}` : 'no boxes', THICK); fig.write(290, 350, `last row: ${s}, slope: ${d}`, { ...THICK, ...mid('orange') }); fig.write(290, 378, to ? (s <= d ? 'the last row can go to the slope' : 'the slope can become a last row') : n ? 'this diagram cannot be moved' : 'tap + to add a box', { ...THICK, ...mid(to ? 'green' : 'pink') }); fig.write(290, 406, `${many(n, 'row')}: ${n % 2 ? 'odd' : 'even'}`, mid('mute'));
      }
      const start = () => { L = [5, 3]; }, stuck = (/** @type {number} */ k) => () => (L.length > 0 && sum(L) === k && !franklin(L).to) || (sum(L) !== k ? `you have ${many(sum(L), 'box', 'boxes')}.` : 'this diagram can be moved.');
      const goals = fig.goals({
        state: () => L,
        targets: [
          { goal: 'Find a diagram with $5$ boxes that cannot be moved.', setup: start, check: stuck(5), hint: 'There are only three partitions of $5$ with different parts.', why: 'In $3+2$ the last row and the slope have a box in common, and so the move fails.' },
          { goal: 'Find a diagram with $6$ boxes that cannot be moved.', setup: start, impossible: true, check: stuck(6), why: 'The four partitions with different parts are $6$, $5+1$, $4+2$ and $3+2+1$. The move exchanges $6$ and $5+1$, and also $4+2$ and $3+2+1$.' },
          { goal: 'Find a diagram with $12$ boxes that cannot be moved.', setup: start, check: stuck(12), hint: 'All rows must belong to the slope, and the last row must meet it.', why: 'It is $5+4+3$, with three rows. The next ones have $15$, $22$ and $26$ boxes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Odd numbers with + on the right and − on the left.
  sides: {
    height: 330,
    desc: 'Two rows of four circles with the numbers 1, 3, 5 and 7. The chosen ones above are blue, the chosen ones below are pink.',
    draw(fig) {
      const P = fig.plane(290, 120, 70, 3.9, 1.6, true); let A = /** @type {number[]} */ ([1]), B = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, flip = (/** @type {number[]} */ S, /** @type {number} */ x) => (S.includes(x) ? S.filter((y) => y !== x) : [...S, x].sort()), c = () => A.length - B.length, e = () => sum(A) + sum(B), sg = (/** @type {number} */ x) => String(x).replace('-', '−');
      function draw() {
        fig.clear(); [A, B].forEach((S, r) => { const y = r ? -0.8 : 0.8, col = r ? 'pink' : 'blue'; P.text([-3.4, y], r ? '−' : '+', { ...THICK, 'font-size': 22, ...mid(col) }, 0, 7); [1, 3, 5, 7].forEach((x, i) => { const z = /** @type {Pt} */ ([-1.9 + 1.5 * i, y]), on = S.includes(x); P.dot(z, 18, on ? wash(col, 30) : 'none', { stroke: paint(on ? col : 'line'), 'stroke-width': on ? 4 : 2 }); P.text(z, String(x), { ...THICK, ...(on ? onWash(col) : mid('mute')) }, 0, 5); P.tap(`${r ? 'm' : 'p'}${x}`, `${x} ${r ? 'below' : 'above'}`, on, circle(z, 0.55, 16), () => { if (r) B = flip(B, x); else A = flip(A, x); change(); }); }); });
        fig.write(290, 262, `difference: ${sg(c())}`, { ...THICK, ...mid('violet') }); fig.write(290, 290, `sum: ${e()}`, { ...THICK, ...mid('green') }); fig.write(290, 318, `smallest sum for this difference: ${c() ** 2}`, mid('mute'));
      }
      const setup = (/** @type {number[]} */ a, /** @type {number[]} */ b) => () => { A = a; B = b; }, at = (/** @type {number} */ d, /** @type {number} */ s) => () => (c() === d && e() === s) || `the difference is $${c()}$ and the sum is $${e()}$.`;
      const goals = fig.goals({
        state: () => [A, B],
        targets: [
          { goal: 'Choose numbers with the difference $2$ and the sum $4$.', setup: setup([1], []), check: at(2, 4), hint: 'Two numbers above and none below are enough.', why: 'These are the two smallest odd numbers: $1+3=4$.' },
          { goal: 'Choose numbers with the difference $0$ and the sum $4$.', setup: setup([1], []), check: at(0, 4), hint: 'One number above and one below.', why: 'There are two ways: $1$ above and $3$ below, or $3$ above and $1$ below. And $2$ has two partitions.' },
          { goal: 'Choose numbers with the difference $3$ and the sum $8$.', setup: setup([1, 3], []), impossible: true, check: at(3, 8), why: 'At least three numbers are above, and they are different and odd. So their sum is at least $1+3+5=9$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Remainders of p(n) in rows of the length of the divisor.
  rows: {
    height: 420,
    desc: 'A table with the remainders of p(n), row by row, after division by a prime number. Each row has as many cells as the prime number says, and the remainder 0 is marked.',
    draw(fig) {
      const P = fig.plane(290, 160, 40, 7.1, 3.98, true), p = counts(90); let m = 5, col = -1; const H = 0.98;
      const change = () => { goals.update(); draw(); };
      const pick = fig.choice('pr-m', () => String(m), (/** @type {string} */ v) => { m = +v; col = -1; change(); });
      const all = () => col >= 0 && [0, 1, 2, 3, 4, 5].every((r) => p[r * m + col] % m === 0), zeros = () => [0, 1, 2, 3, 4, 5].filter((r) => p[r * m + col] % m === 0).length;
      function draw() {
        pick();
        fig.clear(); const w = Math.min(1.05, 13.8 / m), x0 = (-m * w) / 2, y = (/** @type {number} */ r) => 2.0 - (r + 1) * H;
        for (let j = 0; j < m; j++) { P.text([x0 + (j + 0.5) * w, 2.5], String(j), { ...THICK, 'font-size': 14, ...mid(j === col ? 'blue' : 'mute') }, 0, 5); for (let r = 0; r < 6; r++) { const v = p[r * m + j] % m; P.path(corners(x0 + j * w, y(r), w, H), { close: 1, stroke: paint('line'), 'stroke-width': 1, fill: v ? 'none' : wash('green', 30) }); P.text([x0 + (j + 0.5) * w, y(r) + H / 2], String(v), { ...THICK, 'font-size': 14, ...(v ? {} : onWash('green')) }, 0, 5); } }
        if (col >= 0) P.path(corners(x0 + col * w, y(5), w, 6 * H), { close: 1, stroke: paint(all() ? 'green' : 'blue'), 'stroke-width': 4 });
        for (let j = 0; j < m; j++) P.tap(`c${j}`, `column ${j}`, j === col, corners(x0 + j * w, y(5), w, 6 * H + 0.9), () => { col = j; change(); });
        P.text([0, 3.25], 'column', { 'font-size': 14, ...mid('mute') }, 0, 5);
        fig.write(290, 346, col < 0 ? 'tap a column' : `n = ${col}, ${m + col}, ${2 * m + col}, …`, { ...THICK, ...mid('blue') }); fig.write(290, 374, col < 0 ? `remainders after division by ${m}` : `${zeros()} of 6 numbers divisible by ${m}`, { ...THICK, ...mid(all() ? 'green' : 'ink') }); fig.write(290, 402, `first row: p(0) to p(${m - 1})`, mid('mute'));
      }
      const setup = (/** @type {number} */ k) => () => { m = k; col = -1; pick(); }, full = (/** @type {number} */ k) => () => (m !== k ? `divide by $${k}$.` : all() || (col < 0 ? 'choose a column.' : `in column $${col}$ ${zeros() === 1 ? 'only $1$ number is' : `$${zeros()}$ numbers are`} divisible by $${k}$.`));
      const goals = fig.goals({
        state: () => [m, col],
        targets: [
          { goal: 'Divide by $5$. Find a column in which all numbers are divisible by $5$.', setup: setup(5), check: full(5), hint: 'Look for the green cells.', why: 'The column belongs to $n=4,9,14,\\dots$. Ramanujan proved that it is green for ever.' },
          { goal: 'Divide by $11$. Find a column in which all numbers are divisible by $11$.', setup: setup(11), check: full(11), hint: 'The first number in the column is $p(n)=11$.', why: 'The column belongs to $n=6,17,28,\\dots$, and $p(6)=11$.' },
          { goal: 'Divide by $13$. Find a column in which all numbers are divisible by $13$.', setup: setup(13), impossible: true, check: full(13), why: 'Already the first row shows it: none of the numbers $p(0),\\dots,p(12)$ is divisible by $13$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The function eta at t and at 1/t.
  eta: {
    height: 420,
    desc: 'A curve over an axis on which t runs from one eighth to eight, with 1 in the middle. Two points mark the values at t and at 1/t.',
    draw(fig) {
      const P = fig.plane(290, 165, 80, 3.5, 1.9, true), N = fig.control('pe-t', 4), Y = (/** @type {number} */ y) => -1.4 + 1.75 * y, f = (/** @type {number} */ u) => 2 ** (u / 4) * eta(2 ** u, mode === 'w'); let mode = 'w', k = 4;
      const change = () => { goals.update(); draw(); }, show = (/** @type {number} */ x) => x.toFixed(3);
      const pick = fig.choice('pe-m', () => mode, (/** @type {string} */ v) => { mode = v; change(); });
      N.addEventListener('input', () => { k = +N.value; change(); });
      function draw() {
        pick();
        N.value = String(k); const t = 2 ** (k / 4), s = t.toFixed(2); fig.control('pe-t-v').textContent = s; fig.clear(); const u = k / 4, a = f(u), b = f(-u);
        P.path([[-3.2, -1.4], [3.2, -1.4]], { stroke: paint('mute'), 'stroke-width': 1.5 }); [['1/8', -3], ['1/4', -2], ['1/2', -1], ['1', 0], ['2', 1], ['4', 2], ['8', 3]].forEach(([l, x]) => { P.path([[+x, -1.46], [+x, -1.34]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.text([+x, -1.4], String(l), { 'font-size': 14, ...mid('mute') }, 0, 20); });
        P.path(Array.from({ length: 97 }, (_, i) => { const x = -3 + i / 16; return [x, Y(f(x))]; }), { stroke: paint('blue'), 'stroke-width': 3 });
        [[u, a, 'orange'], [-u, b, 'violet']].forEach(([x, y, c]) => { P.path([[+x, -1.4], [+x, Y(+y)]], { stroke: paint(String(c)), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); P.dot([+x, Y(+y)], 7, paint(String(c))); });
        fig.write(290, 346, `height at t: ${show(a)}`, { ...THICK, ...mid('orange') }); fig.write(290, 374, `height at 1/t: ${show(b)}`, { ...THICK, ...mid('violet') }); fig.write(290, 402, `t = ${s}`, mid('mute'));
      }
      const setup = (/** @type {string} */ m) => () => { mode = m; k = 4; pick(); }, gap = () => Math.abs(f(k / 4) - f(-k / 4)), now = () => `the heights are $${show(f(k / 4))}$ and $${show(f(-k / 4))}$.`;
      const goals = fig.goals({
        state: () => [mode, k],
        targets: [
          { goal: 'Leave out the factor. Make the two heights differ by more than $1$.', setup: setup('o'), check: () => (mode !== 'o' ? 'leave out the factor.' : gap() > 1 || now()), hint: 'Move $t$ to the right.', why: 'Without the factor the curve is not symmetric.' },
          { goal: 'Use the factor. Make both heights smaller than $\\frac12$.', setup: setup('w'), check: () => (mode !== 'w' ? 'use the factor.' : (f(k / 4) < 0.5 && f(-k / 4) < 0.5) || now()), hint: 'Move $t$ away from $1$.', why: 'The two heights became small together.' },
          { goal: 'Use the factor. Make the two heights differ by more than $\\frac1{10}$.', setup: setup('w'), impossible: true, check: () => (mode !== 'w' ? 'use the factor.' : gap() > 0.1 || now()), why: 'With the factor both heights are always equal. This is the symmetry of the eta function.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
