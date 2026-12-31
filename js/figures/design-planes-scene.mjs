// ABOUTME: The figures of the page on designs: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/design-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The places of the points 1, …, 7 of the Fano plane: three corners, three middles and the centre. */
export const FANO = /** @type {Pt[]} */ ([[0, 0], [0, 2], [-Math.sqrt(3), -1], [-Math.sqrt(3) / 2, 0.5], [Math.sqrt(3), -1], [Math.sqrt(3) / 2, 0.5], [0, -1], [0, 0]]);
/** Its lines; the last one is drawn as a circle. */
export const LINES = [[1, 3, 2], [1, 5, 4], [2, 6, 4], [1, 7, 6], [2, 7, 5], [4, 7, 3], [3, 5, 6]];
/** In how many of these blocks two points lie together. @param {number[][]} B @param {number} x @param {number} y */
export const together = (B, x, y) => B.filter((b) => b.includes(x) && b.includes(y)).length;
/** The pairs of the elements of a list. @template T @param {T[]} v @returns {[T, T][]} */
export const pairs = (v) => v.flatMap((x, i) => v.slice(i + 1).map((y) => /** @type {[T, T]} */ ([x, y])));
/** @param {number[]} a @param {number[]} b */
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
/** The points of the projective plane of order 3: 0, …, 8 are (x, y) with number x + 3y, 9, …, 12 lie at infinity. Its lines. */
export const PLANE = [...[0, 1, 2].flatMap((m) => [0, 1, 2].map((c) => [...[0, 1, 2].map((x) => x + 3 * ((m * x + c) % 3)), 9 + m])), ...[0, 1, 2].map((x) => [x, x + 3, x + 6, 12]), [9, 10, 11, 12]];
/** The line through two points. @param {number} p @param {number} q */
export const line = (p, q) => PLANE.find((l) => l.includes(p) && l.includes(q)) ?? [];
/** The square with the entry (row + a·column) mod n. @param {number} n @param {number} a */
export const square = (n, a) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (i + a * j) % n));
/** Whether each row and each column has different entries. @param {number[][]} L */
export const latin = (L) => L.every((r) => new Set(r).size === L.length) && L.every((_, j) => new Set(L.map((r) => r[j])).size === L.length);
/** How many different pairs two squares give. @param {number[][]} L @param {number[][]} M */
export const different = (L, M) => new Set(L.flatMap((r, i) => r.map((x, j) => `${x} ${M[i][j]}`))).size;
/** The numbers added without carrying in the binary system. @param {number[]} S */
export const nim = (S) => S.reduce((a, b) => a ^ b, 0);
/** Four days for nine people in groups of three. */
export const DAYS = [[[0, 1, 2], [3, 4, 5], [6, 7, 8]], [[0, 3, 6], [1, 4, 7], [2, 5, 8]], [[0, 4, 8], [1, 5, 6], [2, 3, 7]], [[0, 5, 7], [1, 3, 8], [2, 4, 6]]];

// ---- drawing ----

const many = (/** @type {number} */ n, /** @type {string} */ s) => `${n} ${s}${n === 1 ? '' : 's'}`;
const flip = (/** @type {number[]} */ S, /** @type {number} */ i) => (S.includes(i) ? S.filter((j) => j !== i) : [...S, i].sort((a, b) => a - b));
/** The Fano plane without some lines. @param {any} P @param {number[]} skip @param {number} h factor */
function fano(P, skip, h) {
  const at = FANO.map((z) => /** @type {Pt} */ ([z[0] * h, z[1] * h - 0.5 * h]));
  LINES.forEach((l, i) => { if (!skip.includes(i)) P.path(i === 6 ? circle([0, -0.5 * h], h, 48) : [at[l[0]], at[l[2]]], { ...(i === 6 ? { close: 1 } : {}), stroke: paint('mute'), 'stroke-width': 2.5 }); }); return at;
}

/** @type {Record<string, import('./plane-scene.mjs').Figure>} */
export const FIGURES = {
  // A missing block of the Fano plane.
  missing: {
    height: 436,
    desc: 'A triangle with seven points: the corners, the middles of the sides and the centre. Blocks are drawn as lines through three points or as a circle; some of them are missing.',
    draw(fig) {
      const P = fig.plane(290, 170, 78, 3.4, 2.1, true); let skip = [3], S = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, B = () => LINES.filter((_, i) => !skip.includes(i)), twice = () => (S.length === 3 ? pairs(S).filter(([x, y]) => together(B(), x, y)) : []), none = () => pairs([1, 2, 3, 4, 5, 6, 7]).filter(([x, y]) => together(S.length === 3 ? [...B(), S] : B(), x, y) === 0).length;
      function draw() {
        fig.clear(); const at = fano(P, skip, 1.14), t = twice(); if (S.length === 3) P.path(S.map((i) => at[i]), { close: 1, stroke: paint(t.length ? 'pink' : 'green'), 'stroke-width': 2, 'stroke-dasharray': '5 5', fill: wash(t.length ? 'pink' : 'green', 15) });
        for (let i = 1; i < 8; i++) { const on = S.includes(i); P.dot(at[i], 14, 'var(--panel)'); P.dot(at[i], 14, wash(on ? 'orange' : 'blue', on ? 35 : 15), { stroke: paint(on ? 'orange' : 'blue'), 'stroke-width': on ? 4 : 2 }); P.text(at[i], String(i), THICK, 0, 5); P.tap(`p${i}`, `point ${i}`, on, circle(at[i], 0.42, 16), () => { S = on || S.length < 3 ? flip(S, i) : [i]; change(); }); }
        fig.write(290, 362, S.length < 3 ? `new block: ${S.join(', ') || 'tap three points'}` : t.length ? `twice together: ${t.map(([x, y]) => `${x} and ${y}`).join(', ')}` : 'no pair is together twice', { ...THICK, ...mid(S.length < 3 ? 'orange' : t.length ? 'pink' : 'green') }); fig.write(290, 390, `pairs never together: ${none()}`, THICK); fig.write(290, 418, skip.length === 1 ? 'one block is missing' : 'two blocks are missing', mid('mute'));
      }
      const setup = (/** @type {number[]} */ s) => () => { skip = s; S = []; }, ready = (/** @type {() => true | string} */ f) => () => (S.length < 3 ? 'choose three points.' : f()), full = () => (!twice().length && !none()) || (none() ? `${none() === 1 ? 'one pair is' : `$${none()}$ pairs are`} never together.` : 'some pairs are together twice.');
      const goals = fig.goals({
        state: () => [skip, S],
        targets: [
          { goal: 'Find the missing block, so that each pair of points is together exactly once.', setup: setup([3]), check: ready(full), hint: 'With which points is point $1$ not yet together?', why: 'Point $1$ was together with $2,3,4,5$. So $6$ and $7$ were missing.' },
          { goal: 'Two blocks are missing now. Add one block, so that each pair of points is together exactly once.', setup: setup([3, 6]), impossible: true, check: ready(full), why: 'Each block has three pairs. Without two blocks six pairs are missing, and one block cannot contain them all.' },
          { goal: 'Now the circle is missing. Choose the block that contains all three pairs that are missing.', setup: setup([6]), check: ready(full), hint: 'The three corners look good, but check their pairs.', why: 'The corners would be just as symmetric, but each side already contains two of them. The pairs decide, not the picture.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points against blocks.
  matrix: {
    height: 412,
    desc: 'A table with four rows for points and six columns for blocks. Each cell is empty or filled.',
    draw(fig) {
      const P = fig.plane(290, 150, 62, 4.3, 2.44, true); let N = /** @type {number[][]} */ ([]);
      const change = () => { goals.update(); draw(); }, r = () => N.map((x) => x.reduce((a, b) => a + b, 0)), common = () => pairs(N).map(([x, y]) => dot(x, y)), used = () => [0, 1, 2, 3, 4, 5].filter((j) => N.some((x) => x[j])).length, same = (/** @type {number[]} */ v) => v.every((x) => x === v[0]);
      function draw() {
        fig.clear(); for (let j = 0; j < 6; j++) P.text([-2.5 + j, 1.95], 'ABCDEF'[j], { ...THICK, ...mid('mute') }, 0, 5);
        N.forEach((x, i) => { const y = 0.6 - i; P.text([-3.5, y + 0.5], String(i + 1), { ...THICK, ...mid('mute') }, 0, 5); P.text([3.6, y + 0.5], String(r()[i]), { ...THICK, ...mid('orange') }, 0, 5); x.forEach((v, j) => { const Q = corners(-3 + j, y, 1, 1); P.path(Q, { close: 1, stroke: paint('line'), 'stroke-width': 1.5, fill: v ? wash('blue', 45) : 'none' }); if (v) P.text([-2.5 + j, y + 0.5], '1', { ...THICK }, 0, 5); P.tap(`c${i + 1}${'ABCDEF'[j]}`, `point ${i + 1} in block ${'ABCDEF'[j]}`, !!v, Q, () => { N = N.map((w, a) => (a === i ? w.map((z, b) => (b === j ? 1 - z : z)) : w)); change(); }); }); });
        const c = common(); fig.write(290, 338, `blocks of a point: ${r().join(', ')}`, { ...THICK, ...mid('orange') }); fig.write(290, 366, `common blocks: ${c.join(', ')}`, { ...THICK, ...mid(same(c) ? 'green' : 'pink') }); fig.write(290, 394, `${many(used(), 'block')} in use`, mid('mute'));
      }
      const setup = (/** @type {string[]} */ v) => () => { N = v.map((s) => [...s].map(Number)); }, ok = (/** @type {number} */ b) => () => { const c = common(), k = r(); return used() !== b ? `${many(used(), 'block')} ${used() === 1 ? 'is' : 'are'} in use.` : !same(c) || !c[0] ? 'not all pairs of points have the same number of common blocks, at least one.' : !same(k) || k[0] <= c[0] ? 'each point must lie in the same number of blocks, and in more than two points have in common.' : true; };
      setup(['110000', '101000', '011000', '000000'])();
      const goals = fig.goals({
        state: () => N,
        targets: [
          { goal: 'Use all six blocks, so that each point lies in $3$ blocks and each two points have $1$ in common.', setup: setup(['110100', '101010', '011000', '000110']), check: () => (r().every((x) => x === 3) && common().every((x) => x === 1) && used() === 6) || `the common blocks are $${common().join(',')}$.`, hint: 'Which two points lie in no common block?', why: 'The blocks are the six pairs of points. This is a design with blocks of size $2$.' },
          { goal: 'Use exactly four blocks. All points lie in equally many blocks, and all pairs have the same number of common blocks, at least one, but fewer than a point has.', setup: setup(['111000', '110000', '101000', '011000']), check: ok(4), hint: 'Let each block leave out one point.', why: 'Each point lies in $3$ blocks and each pair in $2$. There are as many blocks as points.' },
          { goal: 'The same with exactly three blocks.', setup: setup(['110000', '101000', '011000', '000000']), impossible: true, check: ok(3), why: 'This is Fisher’s inequality for four points. The rows would be four linearly independent vectors with only three entries that can differ from $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines in the plane of order 3.
  plane: {
    height: 432,
    desc: 'Nine points in a square and four more points beside it. Two taps choose a line of four points, two more taps a second line.',
    draw(fig) {
      const P = fig.plane(290, 160, 62, 4.4, 2.5, true); let S = /** @type {number[]} */ ([]);
      const at = (/** @type {number} */ i) => /** @type {Pt} */ (i < 9 ? [-3.2 + 1.5 * (i % 3), -1.7 + 1.5 * Math.floor(i / 3)] : [3.2, 1.875 - 1.25 * (i - 9)]), name = (/** @type {number} */ i) => (i < 9 ? `${i % 3}${Math.floor(i / 3)}` : 'abcd'[i - 9]);
      const change = () => { goals.update(); draw(); }, l1 = () => (S.length > 1 ? line(S[0], S[1]) : []), l2 = () => (S.length > 3 ? line(S[2], S[3]) : []), show = (/** @type {number[]} */ l) => l.map(name).join(' ');
      function draw() {
        fig.clear(); const a = l1(), b = l2(); P.path([[1.2, 2.3], [1.2, -2.3]], { stroke: paint('line'), 'stroke-width': 1.5, 'stroke-dasharray': '4 6' });
        for (let i = 0; i < 13; i++) { const z = at(i), A = a.includes(i) || (S.length < 2 && S.includes(i)), B = b.includes(i) || S.slice(2).includes(i), c = A && B ? 'green' : A ? 'blue' : B ? 'orange' : 'mute'; P.dot(z, 17, A || B ? wash(c, 30) : 'none', { stroke: paint(c), 'stroke-width': A || B ? 4 : 1.5 }); P.text(z, name(i), { ...THICK, 'font-size': 14, ...(A || B ? onWash(c) : mid('mute')) }, 0, 5); P.tap(`p${i}`, `point ${name(i)}`, A || B, circle(z, 0.55, 16), () => { const last = S.length % 2 ? S[S.length - 1] : -1; if (last === i) S = S.slice(0, -1); else S = S.length > 3 ? [i] : [...S, i]; change(); }); }
        fig.write(290, 356, S.length > 1 ? `first line: ${show(a)}` : S.length ? 'tap a second point' : 'tap two points', { ...THICK, ...mid('blue') }); fig.write(290, 384, S.length > 3 ? `second line: ${show(b)}` : S.length === 3 ? 'tap one more point' : 'two more taps give a second line', { ...THICK, ...mid('orange') }); fig.write(290, 412, S.length < 4 ? 'the points a, b, c, d lie at infinity' : String(a) === String(b) ? 'both lines are the same' : `common point: ${show(a.filter((x) => b.includes(x)))}`, { ...THICK, ...mid(S.length < 4 ? 'mute' : 'green') });
      }
      const setup = () => { S = []; };
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Choose two points whose line contains none of the nine points of the square.', setup, check: () => (S.length > 1 && l1().every((i) => i > 8)) || (S.length < 2 ? 'choose two points.' : `the line is $${show(l1()).replace(/ /g, '\\;')}$.`), hint: 'Look beside the square.', why: 'The four points at infinity form a line, too.' },
          { goal: 'Choose two different lines that have no common point.', setup, impossible: true, check: () => (S.length < 4 ? 'choose two lines.' : String(l1()) === String(l2()) ? 'both lines are the same.' : `they have the point ${name(l1().filter((x) => l2().includes(x))[0])} in common.`), why: 'Two lines that do not meet in the square have the same direction. Then they meet in one of the points $a,b,c,d$.' },
          { goal: 'Choose two lines that meet in the point $d$.', setup, check: () => (S.length > 3 && String(l1()) !== String(l2()) && l1().includes(12) && l2().includes(12)) || (S.length < 4 ? 'choose two lines.' : 'they do not meet in $d$.'), hint: 'Which direction belongs to $d$? Try a line through $d$.', why: 'The lines through $d$ are the columns of the square and the line at infinity.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two squares, one on top of the other.
  squares: {
    height: 408,
    desc: 'A square table. Each cell has two digits, one of each of two squares. Cells whose pair occurs more than once are pink.',
    draw(fig) {
      const P = fig.plane(290, 154, 48, 4.4, 3.15, true), N = ['dq-a', 'dq-b'].map((id, i) => fig.control(id, i + 1)); let n = 4, v = [1, 2];
      const pick = fig.choice('dq-n', () => String(n), (/** @type {string} */ x) => { n = +x; change(); }), change = () => { goals.update(); draw(); };
      N.forEach((e, i) => e.addEventListener('input', () => { v = v.map((x, j) => (j === i ? +e.value : x)); change(); }));
      const L = () => v.map((a) => square(n, a)), good = () => L().every(latin), count = () => different(L()[0], L()[1]);
      function draw() {
        pick();
        ['dq-a', 'dq-b'].forEach((id, i) => { N[i].value = String(v[i]); fig.control(`${id}-v`).textContent = String(v[i]); }); fig.clear(); const [A, B] = L(), h = Math.min(1.25, 6 / n), all = A.flatMap((r, i) => r.map((x, j) => `${x}${B[i][j]}`));
        A.forEach((r, i) => r.forEach((x, j) => { const once = all.filter((s) => s === `${x}${B[i][j]}`).length === 1, o = /** @type {Pt} */ ([(j - n / 2) * h, (n / 2 - i - 1) * h]); P.path(corners(o[0], o[1], h, h), { close: 1, stroke: paint('line'), 'stroke-width': 1.5, fill: once ? wash('green', 16) : wash('pink', 18) }); P.text([o[0] + 0.32 * h, o[1] + h / 2], String(x), { ...THICK, ...onWash('blue') }, 0, 5); P.text([o[0] + 0.68 * h, o[1] + h / 2], String(B[i][j]), { ...THICK, ...onWash('orange') }, 0, 5); }));
        const bad = L().findIndex((x) => !latin(x)); fig.write(290, 334, `${count()} different pairs of ${n * n}`, { ...THICK, ...mid(count() === n * n ? 'green' : 'pink') }); fig.write(290, 362, bad < 0 ? 'both are Latin squares' : `the ${bad ? 'orange' : 'blue'} square is not Latin`, { ...THICK, ...mid(bad < 0 ? 'green' : 'pink') }); fig.write(290, 390, `row + ${v[0]} · column, row + ${v[1]} · column`, mid('mute'));
      }
      const setup = (/** @type {number} */ m, /** @type {number[]} */ w) => () => { n = m; v = w; pick(); }, now = () => `there are $${count()}$ different pairs${good() ? '' : ', and not both squares are Latin'}.`, need = (/** @type {number} */ m) => (n === m ? null : `use the size $${m}$.`);
      const goals = fig.goals({
        state: () => [n, v],
        targets: [
          { goal: 'Take the size $5$. Choose $a$ and $b$ so that both squares are Latin and all $25$ pairs occur.', setup: setup(5, [1, 1]), check: () => need(5) ?? ((good() && count() === 25) || now()), hint: 'The two numbers must be different.', why: 'Any two different numbers from $1$ to $4$ work, because $5$ is a prime number.' },
          { goal: 'Take the size $4$. Choose $a$ and $b$ so that both squares are Latin and all $16$ pairs occur.', setup: setup(4, [1, 2]), impossible: true, check: () => need(4) ?? ((good() && count() === 16) || now()), why: 'For even $a$ the square is not Latin. And for two odd numbers $b-a$ is even, so pairs repeat. There are such squares of size $4$, but one needs another rule: the field with four elements.' },
          { goal: 'Take the size $4$. Find two Latin squares with exactly $8$ different pairs.', setup: setup(4, [1, 2]), check: () => need(4) ?? ((good() && count() === 8) || now()), hint: 'Both numbers must be odd.', why: 'Here $b-a$ is $2$ or $-2$, so each pair occurs twice.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Words of the Hamming code as sets of points.
  words: {
    height: 440,
    desc: 'The seven points and seven lines of the Fano plane. The points carry the numbers 1 to 7 in the binary system.',
    draw(fig) {
      const P = fig.plane(290, 172, 78, 3.4, 2.16, true); let S = [1]; const bin = (/** @type {number} */ x) => x.toString(2).padStart(3, '0');
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const at = fano(P, [], 1.1), z = nim(S); for (let i = 1; i < 8; i++) { const on = S.includes(i); P.dot(at[i], 18, 'var(--panel)'); P.dot(at[i], 18, on ? wash('orange', 35) : 'none', { stroke: paint(on ? 'orange' : 'blue'), 'stroke-width': on ? 4 : 2 }); P.text(at[i], bin(i), { ...THICK, 'font-size': 13 }, 0, 5); P.tap(`p${i}`, `point ${bin(i)}`, on, circle(at[i], 0.45, 16), () => { S = flip(S, i); change(); }); }
        fig.write(290, 362, `word: ${[1, 2, 3, 4, 5, 6, 7].map((i) => +S.includes(i)).join(' ')}`, { ...THICK, ...mid('orange') }); fig.write(290, 390, `sum: ${bin(z)}`, { ...THICK, ...mid(z ? 'pink' : 'green') }); fig.write(290, 418, `${many(S.length, 'point')}, ${z ? 'not a codeword' : 'a codeword'}`, { ...THICK, ...mid(z ? 'mute' : 'green') });
      }
      const size = (/** @type {number} */ k) => () => (S.length === k && nim(S) === 0) || `you have ${many(S.length, 'point')}, and the sum is ${nim(S) ? 'not ' : ''}$000$.`, setup = (/** @type {number[]} */ s) => () => { S = s; };
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Find a codeword with $3$ points.', setup: setup([1]), check: size(3), hint: 'Try the points of a line.', why: 'The three points lie on a line. There are seven lines and seven codewords like this.' },
          { goal: 'Find a codeword with $4$ points.', setup: setup([1]), check: size(4), hint: 'The sum of all seven points is $000$. Take away a codeword.', why: 'The other three points form a line.' },
          { goal: 'Find a codeword with $5$ points.', setup: setup([1, 2]), impossible: true, check: size(5), why: 'The sum of all seven points is $000$. So the two other points would also have the sum $000$, and then they would be equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Groups of three for nine people.
  days: {
    height: 436,
    desc: 'Nine people as numbered circles in a square. Groups that are complete have a colour. Below there is a list of the days.',
    draw(fig) {
      const P = fig.plane(290, 130, 66, 4.2, 1.9, true); let past = DAYS.slice(0, 2), G = /** @type {number[][]} */ ([]), S = /** @type {number[]} */ ([]); const C = ['blue', 'orange', 'green'];
      const change = () => { goals.update(); draw(); }, met = (/** @type {number} */ x, /** @type {number} */ y) => together([...past.flat(), ...G], x, y) > 0, bad = () => (S.length === 3 ? pairs(S).filter(([x, y]) => met(x, y)) : []), at = (/** @type {number} */ i) => /** @type {Pt} */ ([-1.4 + 1.4 * (i % 3), 1.25 - 1.25 * Math.floor(i / 3)]);
      const tap = (/** @type {number} */ i) => { const g = G.findIndex((x) => x.includes(i)); if (g >= 0) { G = G.filter((_, j) => j !== g); S = []; } else { if (S.length === 3) S = []; S = flip(S, i); if (S.length === 3 && !bad().length) { G = [...G, S]; S = []; } } change(); };
      function draw() {
        fig.clear(); const b = bad(); for (let i = 0; i < 9; i++) { const g = G.findIndex((x) => x.includes(i)), c = g >= 0 ? C[g] : S.includes(i) ? (b.length ? 'pink' : 'violet') : 'mute', z = at(i); P.dot(z, 19, c === 'mute' ? 'none' : wash(c, 32), { stroke: paint(c), 'stroke-width': c === 'mute' ? 1.5 : 4 }); P.text(z, String(i + 1), { ...THICK, ...(c === 'mute' ? {} : onWash(c)) }, 0, 5); P.tap(`p${i + 1}`, `person ${i + 1}`, c !== 'mute', circle(z, 0.58, 16), () => tap(i)); }
        const say = (/** @type {number[][]} */ d) => d.map((g) => g.map((x) => x + 1).join('')).join('  ');
        for (let k = 0; k < 4; k++) fig.write(290, 284 + 25 * k, past[k] ? `day ${k + 1}: ${say(past[k])}` : `day ${k + 1}: ${k === past.length ? say(G) || '…' : '…'}`, { ...THICK, ...mid(past[k] ? 'mute' : 'blue') });
        fig.write(290, 390, b.length ? `already together: ${b.map(([x, y]) => `${x + 1} and ${y + 1}`).join(', ')}` : S.length ? `new group: ${S.map((x) => x + 1).join(', ')}` : G.length === 3 ? 'the day is complete' : 'tap three people', { ...THICK, ...mid(b.length ? 'pink' : 'ink') }); fig.write(290, 418, `today: ${many(G.length, 'group')}`, mid('mute'));
      }
      const setup = (/** @type {number} */ k) => () => { past = DAYS.slice(0, k); G = []; S = []; }, now = () => (bad().length ? 'these people have already met.' : `today there ${G.length === 1 ? 'is $1$ group' : `are $${G.length}$ groups`}.`);
      const goals = fig.goals({
        state: () => [past.length, G, S],
        targets: [
          { goal: 'Make the three groups of day $3$, so that nobody meets a person again.', setup: setup(2), check: () => G.length === 3 || now(), hint: 'Take one person from each row and from each column.', why: 'After two days all rows and columns are used. So each group has one person from each row and each column.' },
          { goal: 'Make the three groups of day $4$.', setup: setup(3), check: () => G.length === 3 || now(), hint: 'Person $1$ has met everybody except two.', why: 'Now each person has met all eight others, two on each day.' },
          { goal: 'Four days are over. Make one more group of three people who have not met.', setup: setup(4), impossible: true, check: () => G.length > 0 || now(), why: 'Each person met two new people on each day. After four days these are all the eight others.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
