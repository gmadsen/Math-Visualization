// ABOUTME: The figures of the page on computability: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/machine-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, cell, corners, mid, paint, wash } from './plane-kit.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** One step of the machine that adds one: tape of '', '0', '1', the head, and whether it has stopped. @typedef {{ tape: string[], head: number, done: boolean, steps: number }} Run */
/** @param {Run} r @returns {Run} */
export function step(r) {
  if (r.done) return r; const one = r.tape[r.head] === '1', tape = r.tape.map((x, i) => (i === r.head ? (one ? '0' : '1') : x));
  return { tape, head: one ? r.head - 1 : r.head, done: !one, steps: r.steps + 1 };
}
export const START = (/** @type {string} */ digits) => /** @type {Run} */ ({ tape: ['', ...digits], head: digits.length, done: false, steps: 0 });
/** The four small programs: the next number, or null if the program stops here. */
export const PROGRAMS = /** @type {{ name: string, from: number, next: (x: number) => number | null }[]} */ ([
  { name: 'A', from: 8, next: (x) => (x === 1 ? null : x % 2 ? 3 * x + 1 : x / 2) },
  { name: 'B', from: 3, next: (x) => (x === 1 ? null : (2 * x) % 7) },
  { name: 'C', from: 2, next: (x) => (x % 2 ? null : x + 2) },
  { name: 'D', from: 3, next: (x) => (x === 1 ? null : x % 2 ? 3 * x + 1 : x / 2) },
]);
/** The numbers after k steps, and what we know: stopped, repeated, or nothing. @param {number} p @param {number} k */
export function trace(p, k) { const l = [PROGRAMS[p].from]; let end = false; for (let i = 0; i < k; i++) { const y = PROGRAMS[p].next(l[l.length - 1]); if (y === null) { end = true; break; } l.push(y); } if (PROGRAMS[p].next(l[l.length - 1]) === null) end = true; return { l, end, again: new Set(l).size < l.length }; }
/** The row that differs from each row on the diagonal. @param {boolean[][]} T */
export const other = (T) => T.map((r, i) => !r[i]);
/** Three sets of tiles, each with an upper and a lower word. */
export const TILES = /** @type {Record<string, [string, string][]>} */ ({ one: [['b', 'ca'], ['a', 'ab'], ['ca', 'a'], ['abc', 'c']], two: [['ab', 'a'], ['ba', 'b'], ['bab', 'ba'], ['aa', 'a']], three: [['a', 'aaa'], ['abaaa', 'ab'], ['ab', 'b']] });
export const words = (/** @type {string} */ set, /** @type {number[]} */ row) => /** @type {[string, string]} */ ([0, 1].map((k) => row.map((i) => TILES[set][i][k]).join('')));
export const SIGNS = ['0', 'S', '=', '+'], PRIMES = [2, 3, 5, 7, 11];
/** The number of a row of signs. @param {number[]} l */
export const code = (l) => l.reduce((n, s, i) => n * PRIMES[i] ** s, 1);
/** The row of signs of a number, or null if it is no code. @param {number} n */
export function decode(n) { const l = PRIMES.map((p) => { let k = 0; while (n % p === 0) { n /= p; k++; } return k; }); while (l.length && !l[l.length - 1]) l.pop(); return n === 1 && l.length && l.every((k) => k >= 1 && k <= 4) ? l : null; }

const plural = (/** @type {number} */ n, /** @type {string} */ s) => `${n} ${s}${n === 1 ? '' : 's'}`;

export const FIGURES = {
  // A machine that adds one to a binary number.
  tape: {
    height: 300,
    desc: 'A tape with five cells. The first one is empty, the others hold binary digits. A triangle under the tape shows the head of the machine, which begins at the last digit. The figure counts the steps and says whether the machine has stopped.',
    draw(fig) {
      const P = fig.plane(290, 92, 92, 2.8, 0.95, true); let input = '1011', r = START(input), note = '';
      const change = () => { goals.update(); draw(); };
      fig.press('tu-s', (/** @type {string} */ v) => { note = ''; if (v === 'r') { if (!r.steps) note = 'the machine is at its start'; r = START(input); } else if (r.done) note = 'the machine has stopped'; else r = step(r); change(); });
      function draw() {
        fig.clear();
        r.tape.forEach((s, i) => { const x = -2 + i, box = corners(x - 0.46, -0.15, 0.92, 0.92), here = i === r.head; cell(P, { key: `d${i}`, label: `digit ${i}: ${s}`, box, s: s || '', color: here ? 'yellow' : s ? 'blue' : 'mute', size: 20, act: i && !r.steps ? () => { input = [...input].map((d, k) => (k === i - 1 ? (d === '1' ? '0' : '1') : d)).join(''); r = START(input); note = ''; change(); } : null }); if (here) P.path([[x, -0.24], [x - 0.17, -0.56], [x + 0.17, -0.56]], { close: 1, stroke: 'none', fill: paint('yellow') }); });
        fig.write(290, 210, r.done ? `stopped after ${plural(r.steps, 'step')}` : plural(r.steps, 'step'), { ...THICK, ...mid(r.done ? 'green' : 'yellow') }); fig.write(290, 238, `input ${input}, tape ${r.tape.join('')}`, mid('mute')); fig.write(290, 266, note || (r.steps ? 'the input is fixed while it runs' : 'tap a digit to change the input'), mid(note ? 'pink' : 'mute'));
      }
      const setup = () => { input = '1011'; r = START(input); note = ''; };
      const goals = fig.goals({
        state: () => [input, r],
        targets: [
          { goal: 'Let the machine stop with $1000$ on the tape.', setup, check: () => (r.done ? Number(r.tape.join('')) === 1000 || `the tape says $${r.tape.join('')}$.` : 'the machine has not stopped yet.'), hint: 'Which number comes before $8$, in binary digits?', why: 'The input was $0111$, that is $7$. Each $1$ becomes $0$, until the head finds a $0$.' },
          { goal: 'Let the machine stop after exactly one step.', setup, check: () => (r.done ? r.steps === 1 || `it stopped after $${r.steps}$ steps.` : 'the machine has not stopped yet.'), hint: 'When does the machine stop?', why: 'If the last digit is $0$, it becomes $1$ and all is done. This is so for every even number.' },
          { goal: 'Let the machine stop after more than $5$ steps.', setup, impossible: true, check: () => (r.done ? `it stopped after $${r.steps}$ step${r.steps === 1 ? '' : 's'}.` : 'the machine has not stopped yet.'), why: 'After each step it stops or goes one cell to the left. It has four digits before it, and at the empty cell it writes $1$ and stops. So $5$ steps are the most, for the input $1111$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The least y with y² = n.
  search: {
    height: 260,
    desc: 'A row of eight cells for the numbers y from 0 to 7, each with its square. The search looks at them one after the other and stops at the first y whose square is n.',
    draw(fig) {
      const P = fig.plane(290, 80, 66, 4.1, 1.05, true), slider = fig.control('mu-n', 9); let n = 9, k = 0, note = '';
      const root = () => Math.sqrt(n), hit = () => Number.isInteger(root()) && k > root(), change = () => { goals.update(); draw(); };
      slider.addEventListener('input', () => { n = +slider.value; k = 0; note = ''; change(); });
      fig.press('mu-s', (/** @type {string} */ v) => { note = ''; if (v === 'r') { if (!k) note = 'the search has not begun'; k = 0; } else if (hit()) note = 'the search has stopped'; else if (k > 7) note = 'from here on all squares are too large'; else k++; change(); });
      function draw() {
        slider.value = String(n); fig.control('mu-n-v').textContent = String(n); fig.clear();
        for (let y = 0; y < 8; y++) { const x = -3.5 + y, seen = y < k, good = seen && y * y === n; P.path(corners(x - 0.46, -0.5, 0.92, 0.96), { close: 1, stroke: paint(good ? 'green' : seen ? 'pink' : 'line'), 'stroke-width': seen ? 2.5 : 1.5, fill: seen ? wash(good ? 'green' : 'pink', 16) : 'none' }); P.text([x, 0], String(y * y), THICK, 0, 5); P.text([x, 0.78], String(y), { 'font-size': 13, ...mid('mute') }, 0, 5); }
        P.text([-3.5, -0.8], 'upper row: y', { 'font-size': 13, ...mid('mute') }, 30, 5); P.text([3, -0.8], 'cells: y^2', { 'font-size': 13, ...mid('mute') }, 0, 5);
        fig.write(290, 190, hit() ? `stopped: the answer is ${root()}` : `${plural(k, 'number')} checked, no answer yet`, { ...THICK, ...mid(hit() ? 'green' : 'yellow') }); fig.write(290, 218, note || `we look for y with y^2 = ${n}`, mid(note ? 'pink' : 'mute'));
      }
      const setup = () => { n = 9; k = 0; note = ''; }, now = () => (hit() ? `the search stopped with the answer $${root()}$.` : 'the search has not stopped.');
      const goals = fig.goals({
        state: () => [n, k],
        targets: [
          { goal: 'Let the search stop with the answer $5$.', setup, check: () => (hit() && root() === 5) || now(), hint: 'Choose $n$ first. Then let the search run.', why: 'For $n=25$ it checks $0,1,2,3,4$ without success and stops at $5$.' },
          { goal: 'Check at least $3$ numbers so that there is no answer yet, although the search will stop later.', setup, check: () => (k < 3 ? 'fewer than $3$ numbers are checked.' : hit() ? 'the search has stopped already.' : Number.isInteger(root()) || 'this search will never stop.'), hint: 'For which $n$ is the answer larger than $2$?', why: 'At this moment the picture for $n=17$ would look the same. From “no answer yet” we cannot see which case we are in.' },
          { goal: 'Take an $n$ from $10$ to $15$ and let the search stop.', setup, impossible: true, check: () => (n < 10 || n > 15 ? 'choose $n$ from $10$ to $15$.' : now()), why: 'There is no square between $9$ and $16$. We know this from a proof, not from waiting. The search itself would go on forever.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The table of halting, and the row that is not in it.
  table: {
    height: 400,
    desc: 'A table with five rows for the programs 1 to 5 and five columns for the inputs 1 to 5. A filled cell means that the program stops on this input. Below the table stands the row of the program D: in each column it does the opposite of the cell on the diagonal.',
    draw(fig) {
      const P = fig.plane(290, 164, 48, 4.4, 3.35, true), S0 = [[1, 1, 0, 1, 1], [0, 0, 1, 0, 1], [1, 1, 1, 1, 1], [0, 1, 0, 0, 0], [1, 0, 1, 1, 0]].map((r) => r.map(Boolean)); let T = S0.map((r) => [...r]); const change = () => { goals.update(); draw(); }, X = (/** @type {number} */ j) => -1.9 + j, Y = (/** @type {number} */ i) => 2.2 - i;
      const equal = (/** @type {number} */ i) => other(T).filter((x, j) => x === T[i][j]).length;
      function draw() {
        fig.clear(); const box = (/** @type {number} */ x, /** @type {number} */ y) => corners(x - 0.46, y - 0.46, 0.92, 0.92), D = other(T);
        for (let j = 0; j < 5; j++) P.text([X(j), 3], String(j + 1), { 'font-size': 13, ...mid('mute') }, 0, 5);
        T.forEach((r, i) => { P.text([-3.1, Y(i)], `${i + 1}`, { ...THICK, ...mid('mute') }, 0, 5); r.forEach((x, j) => { cell(P, { key: `c${i}${j}`, label: `program ${i + 1} on input ${j + 1}: ${x ? 'stops' : 'never stops'}`, on: x, box: box(X(j), Y(i)), s: x ? '✓' : '–', color: i === j ? 'yellow' : 'blue', act: () => { T = T.map((q, a) => q.map((y, b) => (a === i && b === j ? !y : y))); change(); } }); if (i === j && !x) P.path(box(X(j), Y(i)), { close: 1, stroke: paint('yellow'), 'stroke-width': 2, fill: 'none' }); }); });
        P.text([-3.1, -3], 'D', { ...THICK, ...mid('green') }, 0, 5); D.forEach((x, j) => cell(P, { box: box(X(j), -2.9), s: x ? '✓' : '–', color: x ? 'green' : 'mute' }));
        fig.write(290, 356, '✓ stops, – never stops, yellow: the diagonal', mid('mute')); const best = Math.max(...T.map((_, i) => equal(i))); fig.write(290, 384, `D agrees with a row in at most ${best} of 5`, mid('green'));
      }
      const setup = () => { T = S0.map((r) => [...r]); }, now = () => `$D$ and row $2$ agree in $${equal(1)}$ of $5$ places.`;
      const goals = fig.goals({
        state: () => T,
        targets: [
          { goal: 'Let $D$ stop on every input.', setup, check: () => other(T).every(Boolean) || 'there is an input on which $D$ never stops.', hint: 'Which cells decide what $D$ does?', why: 'Each program must run forever on its own number. Only the five cells of the diagonal matter for $D$.' },
          { goal: 'Let the row of $D$ be equal to row $2$.', setup, impossible: true, check: now, why: 'In column $2$ the program $D$ does the opposite of program $2$, whatever you choose there. In the same way $D$ differs from row $i$ in column $i$. So $D$ is not in the table.' },
          { goal: 'Let the row of $D$ agree with row $2$ in $4$ of $5$ places.', setup, check: () => equal(1) === 4 || now(), hint: 'Change row $2$ outside of the diagonal, or change the diagonal in the other rows.', why: 'More is not possible. One place where they differ is enough to make two rows different.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four programs, run step by step.
  wait: {
    height: 370,
    desc: 'Four programs K, L, Q and R, each a row with the numbers that it has produced so far. K stops at 1, L stops at 1, Q stops at an odd number, R stops at 1. The verdict at the end of a row says whether the program has stopped, repeats itself, or whether we do not know.',
    draw(fig) {
      const P = fig.plane(290, 136, 1, 266, 134, true); let k = [0, 0, 0, 0], note = '';
      const change = () => { goals.update(); draw(); };
      fig.press('wa-s', (/** @type {string} */ v) => { note = ''; const i = 'KLQR'.indexOf(v); if (i < 0) { if (!k.some(Boolean)) note = 'no program has run yet'; k = [0, 0, 0, 0]; } else { const t = trace(i, k[i]); if (t.end) note = `${v} has stopped`; else if (t.again) note = `${v} goes around in a circle`; else if (k[i] > 29) note = 'enough for this picture'; else k = k.map((x, j) => (j === i ? x + 1 : x)); } change(); });
      function draw() {
        fig.clear();
        k.forEach((n, i) => { const { l, end, again } = trace(i, n), y = 98 - 66 * i, c = end ? 'green' : again ? 'pink' : 'mute', show = l.slice(-7), more = l.length > 7;
          P.path(corners(-264, y - 30, 528, 58), { close: 1, stroke: paint(c === 'mute' ? 'line' : c), 'stroke-width': c === 'mute' ? 1.5 : 2.5, fill: c === 'mute' ? 'none' : wash(c, 8) }); P.text([-242, y], 'KLQR'[i], { ...THICK, 'font-size': 16 }, 0, 5);
          if (more) P.text([-208, y], '…', mid('mute'), 0, 5); show.forEach((x, j) => P.text([-172 + 51 * j, y], String(x), { ...THICK, 'font-size': 14, ...mid(end && j === show.length - 1 ? 'green' : again && x === l[l.length - 1] ? 'pink' : 'ink') }, 0, 5)); P.text([228, y], end ? 'stop' : again ? 'loop' : '?', { ...THICK, 'font-size': 14, ...mid(c) }, 0, 5); });
        const know = k.filter((n, i) => { const t = trace(i, n); return t.end || t.again; }).length; fig.write(290, 312, `we know what ${know} of 4 programs do`, THICK); fig.write(290, 340, note || '? means: not yet known', mid(note ? 'pink' : 'mute'));
      }
      const setup = () => { k = [0, 0, 0, 0]; note = ''; }, t = (/** @type {number} */ i) => trace(i, k[i]);
      const goals = fig.goals({
        state: () => k,
        targets: [
          { goal: 'Run the programs $K$ and $R$ until both have stopped.', setup, check: () => (t(0).end && t(3).end) || 'not both have stopped.', hint: 'Go on, even if the numbers become larger for some time.', why: 'If a program stops, then we find out by running it. We only do not know in advance how long it takes.' },
          { goal: 'Show by running alone that $Q$ never stops.', setup, impossible: true, check: () => `after $${k[2]}$ step${k[2] === 1 ? '' : 's'} the program $Q$ is still running, and no number has come twice.`, why: 'The numbers $2,4,6,8,\\dots$ never repeat, so running gives no verdict. But a short proof does: an even number plus $2$ is even, and $Q$ stops only at an odd number.' },
          { goal: 'Show by running that one of the programs never stops.', setup, check: () => [0, 1, 2, 3].some((i) => t(i).again) || 'no program has come back to an earlier number.', hint: 'Look for a program that comes back to an earlier number.', why: 'The next number depends only on the present one. So if $3$ comes again, everything repeats. This is a proof, and not only a long time of waiting.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Tiles with an upper and a lower word.
  tiles: {
    height: 360,
    desc: 'A few kinds of tiles, each with an upper and a lower word. The reader puts tiles in a row, and each kind can be used many times. Below, the letters of all upper words and of all lower words stand in two lines. The aim is that both lines are the same.',
    draw(fig) {
      const P = fig.plane(290, 140, 1, 266, 136, true); let set = 'one', row = /** @type {number[]} */ ([]), note = '';
      const change = () => { goals.update(); draw(); }, pick = fig.choice('pc-t', () => set, (/** @type {string} */ v) => { set = v; row = []; note = ''; change(); });
      fig.press('pc-r', () => { note = row.length ? '' : 'there is no tile to take away'; row = row.slice(0, -1); change(); });
      const state = () => { const [u, l] = words(set, row), m = Math.min(u.length, l.length); return { u, l, fits: u.slice(0, m) === l.slice(0, m), done: !!row.length && u === l }; };
      function draw() {
        pick(); fig.clear(); const T = TILES[set], w = 118, x0 = (-(T.length - 1) * (w + 12)) / 2, { u, l, fits, done } = state();
        T.forEach(([a, b], i) => { const x = x0 + i * (w + 12), box = corners(x - w / 2, 18, w, 108); P.path(box, { close: 1, stroke: paint('blue'), 'stroke-width': 2.5, fill: wash('blue', 12) }); P.path([[x - w / 2, 72], [x + w / 2, 72]], { stroke: paint('blue'), 'stroke-width': 1.5 }); P.text([x, 99], a, THICK, 0, 5); P.text([x, 45], b, THICK, 0, 5); P.tap(`t${i}`, `tile ${a} over ${b}`, null, box, () => { const [p, q] = words(set, [...row, i]); if (Math.max(p.length, q.length) > 12) note = 'the row is full, take a tile away'; else { row = [...row, i]; note = ''; } change(); }); });
        [u, l].forEach((s, k) => [...s].forEach((c, j) => { const o = (k ? u : l)[j]; P.text([-242 + 44 * j, k ? -92 : -44], c, { ...THICK, 'font-size': 17, ...mid(o === undefined ? 'mute' : o === c ? 'green' : 'pink') }, 0, 5); })); P.path([[-262, -68], [262, -68]], { stroke: paint('line'), 'stroke-width': 1.5 });
        fig.write(290, 312, done ? 'both lines are the same' : !row.length ? 'no tile yet' : fits ? 'so far the lines fit' : 'the lines do not fit', { ...THICK, ...mid(done ? 'green' : fits ? 'yellow' : 'pink') }); fig.write(290, 340, note || `${plural(row.length, 'tile')} in the row`, mid(note ? 'pink' : 'mute'));
      }
      const setup = (/** @type {string} */ s) => () => { set = s; row = []; note = ''; }, check = (/** @type {string} */ s, /** @type {string} */ name) => () => { const z = state(); return set !== s ? `choose the ${name} set.` : z.done || (!row.length ? 'the row is empty.' : z.fits ? 'one line is longer.' : 'the lines have different letters. Take a tile away.'); };
      const goals = fig.goals({
        state: () => [set, row],
        targets: [
          { goal: 'Take the first set and make both lines the same.', setup: setup('one'), check: check('one', 'first'), hint: 'Which tile can stand at the beginning? Then the lower line tells you what must come next.', why: 'The first tile must be $a$ over $ab$, since the others begin with different letters. After that you had little choice. In general the search can branch very often.' },
          { goal: 'Take the second set and make both lines the same.', setup: setup('two'), impossible: true, check: check('two', 'second'), why: 'In each tile the upper word is longer than the lower one. So the upper line is always longer. A proof like this helps here, but no method works for all sets of tiles.' },
          { goal: 'Take the third set and make both lines the same.', setup: setup('three'), check: check('three', 'third'), hint: 'Begin with the tile $abaaa$ over $ab$. The lower line must catch up.', why: 'The upper line gets ahead by three letters, and the lower one catches up with two tiles $a$ over $aaa$. The tile $ab$ over $b$ ends the row.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A row of signs as one number.
  numbers: {
    height: 300,
    desc: 'Five places for signs. The signs are 0, S, = and +, and they have the numbers 1, 2, 3 and 4. Under the places stand the primes 2, 3, 5, 7 and 11. The number of a row is the product of these primes, each raised to the number of its sign.',
    draw(fig) {
      const P = fig.plane(290, 92, 92, 2.8, 0.95, true); let l = [2, 1], note = ''; const change = () => { goals.update(); draw(); };
      fig.press('go-s', (/** @type {string} */ v) => { note = ''; if (v === 'r') { if (!l.length) note = 'there is no sign to take away'; l = l.slice(0, -1); } else if (l.length > 4) note = 'there are only five places'; else l = [...l, +v]; change(); });
      function draw() {
        fig.clear(); PRIMES.forEach((p, i) => { const x = -2 + i, on = i < l.length; P.path(corners(x - 0.46, -0.15, 0.92, 0.92), { close: 1, stroke: paint(on ? 'blue' : 'line'), 'stroke-width': on ? 2.5 : 1.5, fill: on ? wash('blue', 16) : 'none' }); if (on) P.text([x, 0.31], SIGNS[l[i] - 1], { ...THICK, 'font-size': 20 }, 0, 6); P.text([x, -0.52], on ? `${p}^${l[i]}` : String(p), { ...THICK, ...mid(on ? 'yellow' : 'mute') }, 0, 5); });
        fig.write(290, 212, l.length ? `${l.map((s, i) => `${PRIMES[i]}^${s}`).join(' · ')}` : 'no sign yet', mid('mute')); fig.write(290, 240, `number: ${code(l)}`, { ...THICK, ...mid('yellow') }); fig.write(290, 268, note || 'signs: 0 is 1, S is 2, = is 3, + is 4', mid(note ? 'pink' : 'mute'));
      }
      const setup = () => { l = [2, 1]; note = ''; }, now = () => `the number is $${code(l)}$.`;
      const goals = fig.goals({
        state: () => l,
        targets: [
          { goal: 'Write the formula $0=0$. What is its number?', setup, check: () => l.join() === '1,3,1' || now(), hint: 'Take away the signs that stand there now.', why: 'The number is $2^1\\cdot3^3\\cdot5^1=270$. So a statement about numbers has become a number itself.' },
          { goal: 'Find the row of signs with the number $360$.', setup, check: () => code(l) === 360 || now(), hint: 'Write $360$ as a product of primes.', why: '$360=2^3\\cdot3^2\\cdot5$, so the row is $=S0$. It makes no sense as a formula, but it has a number. Every number has at most one row, because it is a product of primes in only one way.' },
          { goal: 'Find a row of signs with the number $100$.', setup, impossible: true, check: now, why: '$100=2^2\\cdot5^2$ has no factor $3$. So the second place would be empty, although the third one is not. This number belongs to no row, and a machine can check this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
