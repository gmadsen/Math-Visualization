// ABOUTME: The figures of the coding theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/code-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, arrow, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The number of places in which two words differ. @param {number[]} a @param {number[]} b */
export const distance = (a, b) => a.filter((x, i) => x !== b[i]).length;
/** All words of n bits. @param {number} n @returns {number[][]} */
export const words = (n) => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (__, i) => (m >> (n - 1 - i)) & 1));
/** The words for which every row of H has an even sum. @param {number[][]} H */
export const kernel = (H) => words(H[0].length).filter((w) => H.every((r) => r.reduce((s, x, i) => s + x * w[i], 0) % 2 === 0));
/** A codeword with the fewest ones, apart from 0. @param {number[][]} C */
export const lightest = (C) => C.filter((w) => w.some(Boolean)).sort((a, b) => a.reduce((s, x) => s + x, 0) - b.reduce((s, x) => s + x, 0))[0];

/** The place to which the three checks of the Hamming code point, 0 if all are even; w[i] is the bit at place i + 1. @param {number[]} w */
export const syndrome = (w) => w.reduce((s, x, i) => (x ? s ^ (i + 1) : s), 0);
/** @param {number[]} w @param {number} place */
export const flip = (w, place) => w.map((x, i) => (i === place - 1 ? 1 - x : x));

/** The number of points on the line y = ax + b modulo 5. @param {number[]} r a value for each x @param {number} a @param {number} b */
export const hits = (r, a, b) => r.filter((y, x) => (a * x + b) % 5 === y).length;
/** The numbers of points of the two best lines. @param {number[]} r */
export const best = (r) => Array.from({ length: 25 }, (_, i) => hits(r, i % 5, Math.floor(i / 5))).sort((a, b) => b - a).slice(0, 2);

/** The exponents that come with i if the coefficients are 0 and 1: i, 2i, 4i, … modulo 15. @param {number} i */
export const orbit = (i) => { const o = [i]; for (let j = (2 * i) % 15; j !== i; j = (2 * j) % 15) o.push(j); return o; };
/** The longest run of neighbours modulo 15: its first number and its length. @param {number[]} R */
export function run(R) { let b = [0, 0]; for (const s of R) { let l = 0; while (l < 15 && R.includes((s + l) % 15)) l++; if (l > b[1]) b = [s, l]; } return b; }

/** Six bits and four checks; each bit lies in two checks. */
export const CHECKS = [[0, 1, 2], [0, 3, 4], [1, 3, 5], [2, 4, 5]], SENT = [1, 1, 0, 1, 0, 0];
/** The bits that can be found one after another from the others. @param {number[]} lost */
export function peel(lost) { let U = [...lost]; for (;;) { const c = CHECKS.find((s) => s.filter((i) => U.includes(i)).length === 1); if (!c) return U; U = U.filter((i) => !c.includes(i)); } }

/** The shortest vector of the lattice of (1, 0) and l(cos t, sin t) as [m, n], its length, and the part of the plane that the discs cover. @param {number} t in degrees @param {number} l */
export function packing(t, l) {
  const c = Math.cos((t * Math.PI) / 180), s = Math.sin((t * Math.PI) / 180); let b = /** @type {[number, number]} */ ([1, 0]), m = 1;
  for (let i = -3; i <= 3; i++) for (let j = 0; j <= 3; j++) if (i || j) { const r = Math.hypot(i + j * l * c, j * l * s); if (r < m - 1e-9) { m = r; b = [i, j]; } }
  return { v: b, min: m, part: (Math.PI * m * m) / 4 / (l * s) };
}

const many = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 's'}`, bit = (/** @type {any} */ P, /** @type {Pt} */ z, /** @type {number} */ x, /** @type {string} */ c, w = 0.8) => { P.path(corners(z[0] - w / 2, z[1] - w / 2, w, w), { close: 1, stroke: paint(c), 'stroke-width': x ? 2.5 : 1.5, fill: x ? wash(c, 22) : 'var(--inset)' }); P.text(z, String(x), { ...THICK, 'font-size': 17, ...(x ? onWash(c) : mid('mute')) }, 0, 6); };

export const FIGURES = {
  // Two codewords and a received word.
  between: {
    height: 370,
    desc: 'Three words of five bits below each other: the codeword A, the received word r, the codeword B. Pink lines join the places in which two neighbouring words differ.',
    draw(fig) {
      const P = fig.plane(290, 130, 62, 3.6, 1.95, true), A = [0, 0, 0, 0, 0], B0 = [1, 1, 1, 0, 0], R0 = [1, 0, 0, 0, 0]; let B = B0, r = R0;
      const change = () => { goals.update(); draw(); }, D = () => [distance(A, r), distance(r, B), distance(A, B)];
      function draw() {
        fig.clear(); const x = (/** @type {number} */ i) => -1.7 + 1.05 * i;
        for (const [u, v, y] of /** @type {[number[], number[], number][]} */ ([[A, r, 0.7], [r, B, -0.7]])) u.forEach((q, i) => { if (q !== v[i]) P.path([[x(i), y + 0.26], [x(i), y - 0.26]], { stroke: paint('pink'), 'stroke-width': 5 }); });
        A.forEach((q, i) => bit(P, [x(i), 1.4], q, 'blue')); r.forEach((q, i) => { bit(P, [x(i), 0], q, 'yellow'); P.tap(`r${i}`, `place ${i + 1} of r: ${q}`, !!q, corners(x(i) - 0.42, -0.42, 0.84, 0.84), () => { r = r.map((w, j) => (j === i ? 1 - w : w)); change(); }); });
        B.forEach((q, i) => { bit(P, [x(i), -1.4], q, 'green'); P.tap(`b${i}`, `place ${i + 1} of B: ${q}`, !!q, corners(x(i) - 0.42, -1.82, 0.84, 0.84), () => { B = B.map((w, j) => (j === i ? 1 - w : w)); change(); }); });
        for (const [s, y, c] of /** @type {[string, number, string][]} */ ([['A', 1.4, 'blue'], ['r', 0, 'yellow'], ['B', -1.4, 'green']])) P.text([-2.65, y], s, { ...THICK, 'font-size': 18, ...mid(c) }, 0, 6);
        const [p, q, d] = D(); fig.write(290, 296, `from A to r: ${p}, from r to B: ${q}`, { ...THICK, ...mid('pink') }); fig.write(290, 326, `from A to B: ${d}`, THICK); fig.write(290, 356, p === q ? 'r is equally far from both' : `r is nearer to ${p < q ? 'A' : 'B'}`, mid('mute'));
      }
      const setup = () => { B = B0; r = R0; }, now = () => { const [p, q, d] = D(); return `now the distances of $r$ are $${p}$ and $${q}$, and $A$ and $B$ have the distance $${d}$.`; };
      const goals = fig.goals({
        state: () => [B, r],
        targets: [
          { goal: 'Let $A$ and $B$ have the distance $4$, and let $r$ have the distance $2$ from each of them.', setup, check: () => D().join() === '2,2,4' || now(), hint: 'Change half of the places in which $A$ and $B$ differ.', why: 'Two errors have happened, but nobody can say whether $A$ or $B$ was sent. With the distance $4$ one can correct only one error.' },
          { goal: 'Let $A$ and $B$ have the distance $5$, and let $r$ have at most the distance $2$ from each of them.', setup, impossible: true, check: () => now(), why: 'In each of the five places $r$ differs from $A$ or from $B$. So the two distances have the sum $5$, and one of them is at least $3$.' },
          { goal: 'Let $A$ and $B$ have the distance $2$, and let $r$ have the distance $3$ from each of them.', setup, check: () => D().join() === '3,3,2' || now(), hint: 'In the places in which $A$ and $B$ agree, $r$ can differ from both.', why: 'Such an $r$ differs from both in two places in which they agree, and in one more place from each. It need not lie “between” them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A code from its checks.
  matrix: {
    height: 350,
    desc: 'A table with three rows and five columns of zeros and ones. Each row is a check. The columns that belong to a lightest codeword are yellow.',
    draw(fig) {
      const P = fig.plane(290, 124, 64, 3.4, 1.8, true), START = [[1, 1, 0, 0, 0], [0, 0, 1, 1, 0], [0, 0, 0, 0, 1]]; let H = START;
      const change = () => { goals.update(); draw(); }, C = () => kernel(H), light = () => lightest(C()), d = () => light().reduce((a, b) => a + b, 0);
      function draw() {
        fig.clear(); const w = light();
        H.forEach((r, i) => r.forEach((x, j) => { const z = /** @type {Pt} */ ([-2.1 + 1.05 * j, 0.95 - 1.05 * i]); bit(P, z, x, w[j] ? 'yellow' : 'blue'); P.tap(`h${i}${j}`, `row ${i + 1}, column ${j + 1}: ${x}`, !!x, corners(z[0] - 0.42, z[1] - 0.42, 0.84, 0.84), () => { H = H.map((q, a) => q.map((y, b) => (a === i && b === j ? 1 - y : y))); change(); }); }));
        for (let j = 0; j < 5; j++) P.text([-2.1 + 1.05 * j, 1.62], String(j + 1), { 'font-size': 13, ...mid(w[j] ? 'yellow' : 'mute') }, 0, 5);
        fig.write(290, 274, `${C().length} codewords, distance ${d()}`, { ...THICK, ...mid('green') }); fig.write(290, 304, `a lightest one: ${w.join(' ')}`, { ...THICK, ...mid('yellow') }); fig.write(290, 334, d() === 1 ? 'the yellow column is zero' : 'the yellow columns have the sum 0', mid('mute'));
      }
      const setup = () => { H = START; }, now = () => `now there are $${C().length}$ codewords, and the distance is $${d()}$.`;
      const goals = fig.goals({
        state: () => H,
        targets: [
          { goal: 'Make a code with the distance $3$.', setup, check: () => d() === 3 || now(), hint: 'No column may be zero, and no two columns may be equal.', why: 'A codeword with one $1$ needs a zero column. A codeword with two needs two equal columns. If neither exists, each codeword except $0$ has at least three ones.' },
          { goal: 'Make a code with $16$ codewords and the distance $2$.', setup, check: () => (C().length === 16 && d() === 2) || now(), hint: 'Use only one check. Which places should it contain?', why: 'The only check says that the sum of all five bits is even. Each single error is noticed, but we cannot see where it is.' },
          { goal: 'Make a code with the distance $4$.', setup, impossible: true, check: () => now(), why: 'Three checks leave at least $4$ codewords. Take two different ones $a$ and $b$, not $0$. With the distance $4$ each of them has at most one $0$. Then $a+b$ has at most two ones, but it is a codeword too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Seven bits in three circles.
  circles: {
    height: 420,
    desc: 'Three circles that overlap in seven regions, with one bit in each region. The small numbers are the places 1 to 7. A circle is pink if the sum of its four bits is odd.',
    draw(fig) {
      const P = fig.plane(290, 158, 68, 3.2, 2.28, true), MID = /** @type {Pt[]} */ ([[-0.78, 0.62], [0.78, 0.62], [0, -0.74]]), AT = /** @type {Pt[]} */ ([[-1.42, 1.0], [1.42, 1.0], [0, 1.18], [0, -1.5], [-0.92, -0.38], [0.92, -0.38], [0, 0.18]]), W = [1, 0, 1, 0, 1, 0, 1]; let w = flip(W, 6), fixed = false, note = '';
      const change = () => { goals.update(); draw(); }, odd = () => [1, 2, 4].filter((k) => syndrome(w) & k);
      fig.press('hm-s', () => { const s = syndrome(w); fixed = s > 0; note = s ? `the bit at place ${s} was changed` : 'nothing to correct: all sums are even'; if (s) w = flip(w, s); change(); });
      function draw() {
        fig.clear(); const o = odd();
        MID.forEach((c, i) => { const bad = o.includes(2 ** i); P.path(circle(c, 1.4, 60), { close: 1, stroke: paint(bad ? 'pink' : 'green'), 'stroke-width': bad ? 4 : 2.5, fill: wash(bad ? 'pink' : 'green', 8) }); });
        P.text([-2.35, 1.35], '1', { ...THICK, ...mid(o.includes(1) ? 'pink' : 'green') }, 0, 5); P.text([2.35, 1.35], '2', { ...THICK, ...mid(o.includes(2) ? 'pink' : 'green') }, 0, 5); P.text([1.55, -1.5], '4', { ...THICK, ...mid(o.includes(4) ? 'pink' : 'green') }, 0, 5);
        AT.forEach((z, i) => { P.dot(z, 12, w[i] ? paint('blue') : 'var(--panel)', { stroke: paint('blue'), 'stroke-width': 1.5 }); P.text(z, String(w[i]), { ...THICK, 'font-size': 15, fill: w[i] ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); P.text(z, String(i + 1), { 'font-size': 12, ...mid('ink'), stroke: 'var(--panel)', 'stroke-width': 4, 'paint-order': 'stroke' }, 18, -7); P.tap(`p${i + 1}`, `place ${i + 1}: ${w[i]}`, !!w[i], circle(z, 0.36, 16), () => { w = flip(w, i + 1); fixed = false; note = ''; change(); }); });
        fig.write(290, 344, `word: ${w.join(' ')}`, THICK); fig.write(290, 374, o.length ? `odd circles: ${o.join(' + ')}${o.length > 1 ? ` = ${syndrome(w)}` : ''}` : 'all three sums are even: a codeword', { ...THICK, ...mid(o.length ? 'pink' : 'green') }); fig.write(290, 404, note || 'tap a bit to change it', mid('mute'));
      }
      const setup = (/** @type {number[]} */ v) => () => { w = v; fixed = false; note = ''; }, now = () => (syndrome(w) ? 'at least one circle is odd.' : 'this is a codeword.');
      const goals = fig.goals({
        state: () => [w, fixed],
        targets: [
          { goal: 'One bit of the sent word was changed on the way. Restore the word that was sent.', setup: setup(flip(W, 6)), check: () => (w.join() === W.join() ? true : syndrome(w) ? now() : 'this is a codeword, but more than one bit was changed.'), hint: 'Which bit lies in all odd circles, but in no even one?', why: 'The circles $2$ and $4$ were odd, and $2+4=6$. So the error was at place $6$.' },
          { goal: 'Now the sent word is here. Change some bits so that the button “correct” leads to a wrong codeword.', setup: setup(W), check: () => (fixed && w.join() !== W.join()) || (fixed ? 'the button has found the sent word again.' : 'the button has not changed anything yet.'), hint: 'One error is always corrected. Try two.', why: 'Two errors look exactly like one error at a third place. The button changes this place, and then three bits are wrong. With more than two errors it can become even worse.' },
          { goal: 'Find a word that differs from every codeword in at least two places.', setup: setup(W), impossible: true, check: () => (syndrome(w) ? `a change at place $${syndrome(w)}$ makes this a codeword.` : now()), why: 'The odd circles always belong to one of the seven regions. Change the bit there, and all sums are even. So each word is a codeword or one step away from one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines modulo 5.
  lines: {
    height: 420,
    desc: 'A grid with five columns for x = 0, …, 4 and five rows for the values 0, …, 4. In each column a yellow point shows the received value, and a blue ring shows the value of the line.',
    draw(fig) {
      const P = fig.plane(290, 160, 58, 3.4, 2.7, true), IDS = ['rs-a', 'rs-b'], S0 = [0, 0], W0 = [1, 0, 0, 2, 4], sliders = IDS.map((id) => fig.control(id, 0)); let L = S0, r = W0;
      const change = () => { goals.update(); draw(); }, count = () => hits(r, L[0], L[1]), name = () => (L[0] ? `y = ${L[0] === 1 ? '' : L[0]}x${L[1] ? ` + ${L[1]}` : ''}` : `y = ${L[1]}`);
      sliders.forEach((s, i) => s.addEventListener('input', () => { L = L.map((x, j) => (j === i ? +s.value : x)); change(); }));
      function draw() {
        IDS.forEach((id, i) => { sliders[i].value = String(L[i]); fig.control(`${id}-v`).textContent = String(L[i]); }); fig.clear();
        for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) { const z = /** @type {Pt} */ ([x - 1.8, y - 1.8]), on = r[x] === y, line = (L[0] * x + L[1]) % 5 === y; P.path(corners(z[0] - 0.46, z[1] - 0.46, 0.92, 0.92), { close: 1, stroke: paint('line'), 'stroke-width': 1.2, fill: 'var(--inset)' }); if (on) P.dot(z, 7, paint('yellow')); if (line) P.dot(z, 11, 'none', { stroke: paint('blue'), 'stroke-width': 3 }); P.tap(`c${x}${y}`, `x = ${x}, value ${y}`, on, corners(z[0] - 0.46, z[1] - 0.46, 0.92, 0.92), () => { r = r.map((v, i) => (i === x ? y : v)); change(); }); }
        for (let i = 0; i < 5; i++) { P.text([i - 1.8, -2.5], String(i), { 'font-size': 13, ...mid('mute') }, 0, 5); P.text([-2.55, i - 1.8], String(i), { 'font-size': 13, ...mid('mute') }, 0, 5); } P.text([2.75, -2.5], 'x', { ...THICK, ...mid('mute') }, 0, 5);
        fig.write(290, 346, `line: ${name()}`, { ...THICK, ...mid('blue') }); fig.write(290, 376, `it meets ${count()} of the 5 yellow points`, THICK); fig.write(290, 406, 'we calculate modulo 5: 5 is 0 again', mid('mute'));
      }
      const setup = () => { L = S0; r = W0; }, now = () => { const [p, q] = best(r); return `for these points the two best lines meet $${p}$ and $${q}$ of them.`; };
      const goals = fig.goals({
        state: () => [L, r],
        targets: [
          { goal: 'A line was sent, and one of the five values has been changed. Find the line, without moving the points.', setup, check: () => (r.join() !== W0.join() ? 'the points have been moved.' : count() === 4 || `this line meets only $${count()}$.`), hint: 'Two of the points determine a line. Try $x=0$ and $x=4$.', why: 'The line is $y=2x+1$. The value at $x=1$ should be $3$, not $0$. No other line meets four points.' },
          { goal: 'Move the points so that two different lines meet four of them each.', setup, impossible: true, check: () => now(), why: 'There are only five points. Two sets of four points have at least three points in common. But two different lines have at most one common point.' },
          { goal: 'Move the points so that two different lines meet three of them each.', setup, check: () => best(r)[1] >= 3 || now(), hint: 'Choose two lines and put one point where they cross. Then put two points on each line.', why: 'If two of the five values are wrong, we cannot know which line was sent. So one error can be corrected here, but not always two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which powers are zeros?
  zeros: {
    height: 440,
    desc: 'Fifteen points on a circle for the powers of beta with the exponents 0 to 14. Chosen exponents are green. An exponent always brings its orbit with it. The longest run of chosen neighbours is yellow.',
    draw(fig) {
      const P = fig.plane(290, 170, 66, 3.2, 2.45, true), at = (/** @type {number} */ i, r = 2) => /** @type {Pt} */ ([r * Math.sin((2 * Math.PI * i) / 15), r * Math.cos((2 * Math.PI * i) / 15)]); let R = orbit(1);
      const change = () => { goals.update(); draw(); }, k = () => 15 - R.length, d = () => run(R)[1] + 1;
      function draw() {
        fig.clear(); const [s, l] = run(R); P.path(circle([0, 0], 2, 90), { close: 1, stroke: paint('line'), 'stroke-width': 1.5 });
        if (l > 1) P.path(Array.from({ length: 41 }, (_, i) => at(s + ((l - 1) * i) / 40)), { stroke: paint('yellow'), 'stroke-width': 7 });
        for (let i = 0; i < 15; i++) { const on = R.includes(i), z = at(i); P.dot(z, 12, 'var(--panel)'); P.dot(z, 12, on ? wash('green', 30) : 'var(--inset)', { stroke: paint(on ? 'green' : 'mute'), 'stroke-width': on ? 2.5 : 1.2 }); P.text(z, String(i), { 'font-size': 13, ...(on ? { ...THICK, ...onWash('green') } : mid('mute')) }, 0, 5); P.tap(`z${i}`, `exponent ${i}`, on, circle(z, 0.38, 16), () => { const o = orbit(i); R = on ? R.filter((x) => !o.includes(x)) : [...R, ...o]; change(); }); }
        P.text([0, 0.3], `${R.length} of 15`, { ...THICK, ...mid('green') }, 0, 5); P.text([0, -0.3], 'are zeros', mid('mute'), 0, 5);
        fig.write(290, 360, `free bits: 15 − ${R.length} = ${k()}`, { ...THICK, ...mid('green') }); fig.write(290, 390, l ? `longest run: ${l === 15 ? 'all of them' : l === 1 ? String(s) : `${s} to ${(s + l - 1) % 15}, length ${l}`}` : 'no run', { ...THICK, ...mid('yellow') }); fig.write(290, 420, k() ? `so the distance is at least ${d()}` : 'only the word 0 is left', mid('mute'));
      }
      const setup = () => { R = orbit(1); }, now = () => `now there are $${k()}$ free bits${k() ? `, and the distance is at least $${d()}$` : ''}.`;
      const goals = fig.goals({
        state: () => R,
        targets: [
          { goal: 'Have $7$ free bits and a distance of at least $5$.', setup, check: () => (k() === 7 && d() >= 5) || now(), hint: 'You need four neighbours. One of them is missing between $2$ and $4$.', why: 'Two orbits with four numbers each are enough. This code corrects two errors.' },
          { goal: 'Have $6$ free bits and a distance of at least $6$.', setup, check: () => (k() === 6 && d() >= 6) || now(), hint: 'The number $0$ is an orbit of its own.', why: 'The zero $\\beta^0=1$ says that the number of ones is even. It costs only one free bit, and here it makes the run longer by one.' },
          { goal: 'Have at least $6$ free bits and a distance of at least $7$.', setup, impossible: true, check: () => now(), why: 'With six free bits there are at most nine zeros. But any six neighbours bring at least ten zeros with them. For example, $1$ to $6$ bring the orbits of $1$, $3$ and $5$, with $4+4+2$ numbers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lost bits come back one after another.
  repair: {
    height: 390,
    desc: 'Above six bits in circles, below four checks in squares. Lines join each check with its three bits. Lost bits show a question mark. A check with exactly one lost bit is green.',
    draw(fig) {
      const P = fig.plane(290, 134, 62, 3.7, 2, true), B = SENT.map((_, i) => /** @type {Pt} */ ([(i - 2.5) * 1.15, 1.3])), Q = CHECKS.map((_, i) => /** @type {Pt} */ ([(i - 1.5) * 1.8, -1.3])), L0 = [0, 1, 3]; let lost = L0, open = L0, note = '';
      const change = () => { goals.update(); draw(); }, holes = (/** @type {number} */ c) => CHECKS[c].filter((i) => open.includes(i));
      function draw() {
        fig.clear();
        CHECKS.forEach((s, c) => s.forEach((i) => P.path([B[i], Q[c]], { stroke: paint(open.includes(i) ? 'pink' : 'mute'), 'stroke-width': open.includes(i) ? 2.5 : 1.3 })));
        B.forEach((z, i) => { const no = open.includes(i), back = lost.includes(i) && !no; P.dot(z, 14, 'var(--panel)'); P.dot(z, 14, wash(no ? 'pink' : back ? 'green' : 'blue', 24), { stroke: paint(no ? 'pink' : back ? 'green' : 'blue'), 'stroke-width': 2.5 }); P.text(z, no ? '?' : String(SENT[i]), { ...THICK, 'font-size': 15 }, 0, 5); P.tap(`b${i + 1}`, `bit ${i + 1}: ${no ? 'lost' : SENT[i]}`, lost.includes(i), circle(z, 0.45, 16), () => { lost = lost.includes(i) ? lost.filter((x) => x !== i) : [...lost, i]; open = lost; note = ''; change(); }); });
        Q.forEach((z, c) => { const h = holes(c), good = h.length === 1, box = corners(z[0] - 0.36, z[1] - 0.36, 0.72, 0.72); P.path(box, { close: 1, stroke: 'none', fill: 'var(--panel)' }); P.path(box, { close: 1, stroke: paint(good ? 'green' : 'mute'), 'stroke-width': good ? 3.5 : 1.5, fill: good ? wash('green', 24) : 'var(--inset)' }); P.text(z, String(c + 1), { ...THICK, 'font-size': 15 }, 0, 5); P.tap(`c${c + 1}`, `check ${c + 1}`, null, box, () => { if (good) { open = open.filter((x) => x !== h[0]); note = `check ${c + 1} gives bit ${h[0] + 1} back`; } else note = h.length ? `check ${c + 1} has ${h.length} lost bits` : `check ${c + 1} has no lost bit`; change(); }); });
        const can = CHECKS.some((_, c) => holes(c).length === 1); fig.write(290, 314, `${many(lost.length, 'bit')} erased, ${open.length} still lost`, THICK); fig.write(290, 344, !open.length ? (lost.length ? 'all bits are back' : 'no bit is lost') : can ? 'a green check can help' : 'stuck: no check can help', { ...THICK, ...mid(!open.length ? 'green' : can ? 'yellow' : 'pink') }); fig.write(290, 374, note || 'each check has an even sum', mid('mute'));
      }
      const setup = (/** @type {number[]} */ l) => () => { lost = l; open = l; note = ''; }, now = () => `$${lost.length}$ bit${lost.length === 1 ? ' is' : 's are'} erased, and $${open.length}$ ${open.length === 1 ? 'is' : 'are'} still lost.`;
      const goals = fig.goals({
        state: () => [lost, open],
        targets: [
          { goal: 'Erase exactly three bits and get all of them back.', setup: setup(L0), check: () => (lost.length === 3 && !open.length) || now(), hint: 'At the beginning no check can help. Give one bit back and erase another one.', why: 'A check with only one lost bit finds it, since its sum must be even. Then the next check may have only one lost bit as well.' },
          { goal: 'Erase exactly two bits so that no check can help.', setup: setup([0]), impossible: true, check: () => now(), why: 'Each bit is in two checks, and no two bits are in the same two checks. So one of the checks contains only one of the two lost bits.' },
          { goal: 'Erase exactly four bits so that no check can help.', setup: setup([]), check: () => (lost.length === 4 && open.length === 4 && peel(lost).length === 4) || now(), hint: 'Leave two bits that have no check in common.', why: 'Now each check has exactly two lost bits. Change all four of them, and each sum stays even. So there is another codeword that fits, and no method could decide between the two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Discs on a lattice.
  discs: {
    height: 400,
    desc: 'The points of a lattice with two arrows for its basis, and equal discs around the points that touch but do not overlap. A dashed line shows a shortest vector.',
    draw(fig) {
      const P = fig.plane(290, 150, 70, 3.8, 2.1, true), IDS = ['la-t', 'la-l'], S0 = [90, 13], sliders = IDS.map((id, i) => fig.control(id, S0[i])), K = 1.05; let V = S0;
      const change = () => { goals.update(); draw(); }, g = () => packing(V[0], V[1] / 10), pc = () => (100 * g().part).toFixed(1);
      sliders.forEach((s, i) => s.addEventListener('input', () => { V = V.map((x, j) => (j === i ? +s.value : x)); change(); }));
      function draw() {
        IDS.forEach((id, i) => { sliders[i].value = String(V[i]); fig.control(`${id}-v`).textContent = i ? (V[i] / 10).toFixed(1) : `${V[i]}°`; }); fig.clear();
        const { v, min } = g(), l = V[1] / 10, c = Math.cos((V[0] * Math.PI) / 180), s = Math.sin((V[0] * Math.PI) / 180), z = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ ([K * (i + j * l * c), K * j * l * s]), r = (K * min) / 2;
        for (let i = -9; i <= 9; i++) for (let j = -4; j <= 4; j++) { const p = z(i, j); if (Math.abs(p[0]) + r > 3.75 || Math.abs(p[1]) + r > 2.05) continue; P.path(circle(p, r, 40), { close: 1, stroke: paint('blue'), 'stroke-width': 1.5, fill: wash('blue', 18) }); P.dot(p, 3.5, paint('blue')); }
        arrow(P, [0, 0], z(1, 0), 'yellow', { head: 0.24, width: 3.5 }); arrow(P, [0, 0], z(0, 1), 'yellow', { head: 0.24, width: 3.5 }); if (v[0] !== 1 || v[1]) P.path([[0, 0], z(v[0], v[1])], { stroke: paint('pink'), 'stroke-width': 3, 'stroke-dasharray': '6 4' });
        fig.write(290, 326, `the discs cover ${pc()} % of the plane`, { ...THICK, ...mid('blue') }); fig.write(290, 356, `shortest vector: length ${min.toFixed(2)}`, THICK); fig.write(290, 386, `area of the basis: ${(l * s).toFixed(2)}`, mid('mute'));
      }
      const setup = () => { V = S0; }, now = () => `now the discs cover $${pc()}\\,\\%$.`;
      const goals = fig.goals({
        state: () => V,
        targets: [
          { goal: 'Let the discs cover more than $90\\,\\%$ of the plane.', setup, check: () => g().part > 0.9 || now(), hint: 'Make both arrows equally long. Then change the angle.', why: 'Each disc now touches six others, or almost does. With the angle $60^\\circ$ or $120^\\circ$ and equal lengths, the discs cover $\\frac{\\pi}{2\\sqrt3}\\approx90.7\\,\\%$.' },
          { goal: 'Let the shortest vector be shorter than both arrows.', setup, check: () => g().min < Math.min(1, V[1] / 10) - 1e-6 || `the shortest vector has the length $${g().min.toFixed(2)}$, and the shorter arrow has the length $${Math.min(1, V[1] / 10).toFixed(2)}$.`, hint: 'The sum and the difference of the arrows also belong to the lattice.', why: 'If the angle is far from $90^\\circ$, the sum or the difference of the two arrows is short. So from a bad basis one does not see the shortest vector. In high dimensions it is even hard to find.' },
          { goal: 'Let the discs cover more than $91\\,\\%$ of the plane.', setup, impossible: true, check: () => now(), why: 'No arrangement of equal discs in the plane covers more than $\\frac{\\pi}{2\\sqrt3}\\approx90.7\\,\\%$. For lattices Lagrange knew this in 1773. For all arrangements it was proved in the 20th century.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
