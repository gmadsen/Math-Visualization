// ABOUTME: The figures of the computational molecular biology page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/gene-planes.mjs for the live figures.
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
/**
 * A point that the reader moves in the coordinates of a chart: `move` gets the place, rounded to the steps and kept in the box.
 * @param {any} C @param {{ xs: Pt, ys: Pt, w: number, h: number }} box of the chart @param {string} key @param {string} label @param {Pt} z
 * @param {{ sx?: number, sy?: number, x?: Pt, y?: Pt, color?: string, say: (z: Pt) => string }} o x and y: the range; leave one out to keep that coordinate @param {(z: Pt) => void} move
 */
function handle(C, { xs, ys, w, h }, key, label, z, { sx = 1, sy = 1, x, y, color = 'var(--yellow)', say }, move) {
  const fit = (/** @type {number} */ v, /** @type {Pt | undefined} */ r, /** @type {number} */ s, /** @type {number} */ old) => (r ? Math.max(r[0], Math.min(r[1], Math.round(v / s) * s)) + 0 : old);
  const to = (/** @type {Pt} */ v) => /** @type {Pt} */ ([fit(v[0], x, sx, z[0]), fit(v[1], y, sy, z[1])]);
  const back = (/** @type {Pt} */ p) => /** @type {Pt} */ ([xs[0] + (p[0] / w + 0.5) * (xs[1] - xs[0]), ys[0] + (p[1] / h + 0.5) * (ys[1] - ys[0])]);
  const set = (/** @type {Pt} */ v) => { const u = to(v); if (!near(u[0], z[0]) || !near(u[1], z[1])) move(u); };
  C.plane.drag(key, label, C.at(z), { step: 0.01, color, ok: () => true, say: () => say(z), by: (/** @type {Pt} */ d) => C.at(to([z[0] + sx * d[0], z[1] + sy * d[1]])) }, (/** @type {Pt} */ p) => set(back(p)));
}
/** A slider with its value beside it. @param {any} fig @param {string} id @param {number} start @param {(n: number) => string} say @param {() => void} change */
function slider(fig, id, start, say, change) {
  const s = fig.control(id, start), out = fig.control(`${id}-v`);
  s.addEventListener('input', change);
  return { get: () => +s.value, set: (/** @type {number} */ v) => { s.value = String(v); }, show: () => { out.textContent = say(+s.value); } };
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Two short words. */
export const X = 'GATCA', Y = 'ATCGA';
/** The best score of the first i letters of x and the first j of y: +1 for equal letters, −1 for others, −g for a gap. @param {string} x @param {string} y @param {number} g */
export function scores(x, y, g) { const H = Array.from({ length: x.length + 1 }, (_, i) => Array.from({ length: y.length + 1 }, (_, j) => (i ? -g * i : -g * j))); for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) H[i][j] = Math.max(H[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 1 : -1), H[i - 1][j] - g, H[i][j - 1] - g); return H; }
/** The score of a path: b both letters, x a letter of x with a gap, y a letter of y with a gap. @param {string} p @param {number} g */
export function follow(p, g) { let i = 0, j = 0, s = 0; for (const c of p) { if (c === 'b') s += X[i++] === Y[j++] ? 1 : -1; else { s -= g; if (c === 'x') i++; else j++; } } return { i, j, s }; }
/** A text with an end mark, and its rotations in the order of a dictionary. */
export const TEXT = 'GATTACAGATTA#';
export const TURNS = [...TEXT].map((_, i) => i).sort((a, b) => (TEXT.slice(a) + TEXT.slice(0, a) < TEXT.slice(b) + TEXT.slice(0, b) ? -1 : 1));
/** The rows that begin with c followed by the word of the rows lo … hi − 1, found from the first and the last column only. @param {number} lo @param {number} hi @param {string} c @returns {[number, number]} */
export function back(lo, hi, c) { const L = TURNS.map((i) => TEXT.at(i - 1)), less = L.filter((x) => /** @type {string} */ (x) < c).length, before = (/** @type {number} */ n) => L.slice(0, n).filter((x) => x === c).length; return [less + before(lo), less + before(hi)]; }
/** The chance of S (that is C or G) in an island and outside of it. */
export const RICH = 0.8, POOR = 0.3;
/** The most probable hidden states for a word of S and W; the chain stays with the probability a. 1: in an island. @param {string} w @param {number} a */
export function viterbi(w, a) { const e = (/** @type {number} */ s, /** @type {string} */ c) => Math.log(c === 'S' ? [POOR, RICH][s] : 1 - [POOR, RICH][s]); let v = [0, 1].map((s) => Math.log(0.5) + e(s, w[0])); const from = /** @type {number[][]} */ ([]); for (let t = 1; t < w.length; t++) { const f = [0, 1].map((s) => (v[s] + Math.log(a) >= v[1 - s] + Math.log(1 - a) ? s : 1 - s)); v = [0, 1].map((s) => v[f[s]] + Math.log(f[s] === s ? a : 1 - a) + e(s, w[t])); from.push(f); } let s = v[1] > v[0] ? 1 : 0; const out = [s]; for (let t = from.length - 1; t >= 0; t--) { s = from[t][s]; out.unshift(s); } return out; }
/** The logarithm of the probability of the states z and the word w together. @param {string} w @param {number} a @param {number[]} z */
export const together = (w, a, z) => z.reduce((p, s, t) => p + Math.log(t ? (s === z[t - 1] ? a : 1 - a) : 0.5) + Math.log(w[t] === 'S' ? [POOR, RICH][s] : 1 - [POOR, RICH][s]), 0);
/** The chance that a letter is another given one after the time t (Jukes and Cantor): t is the mean number of changes. @param {number} t */
export const other = (t) => (1 - Math.exp((-4 * t) / 3)) / 4;
/** The probability of four letters 0 … 3 at the leaves of a tree in which the first two and the last two are neighbours; all five branches have the length t. @param {number[]} x @param {number} t */
export function leaves(x, t) { const q = other(t), P = (/** @type {number} */ a, /** @type {number} */ b) => (a === b ? 1 - 3 * q : q); let s = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) s += 0.25 * P(a, x[0]) * P(a, x[1]) * P(a, b) * P(b, x[2]) * P(b, x[3]); return s; }
/** The orders of the leaves A, B, C, D in the three trees. @type {Record<string, number[]>} */
export const TREES = { ab: [0, 1, 2, 3], ac: [0, 2, 1, 3], ad: [0, 3, 1, 2] };
/** The branches of a tree with five leaves: the leaves below, the horizontal place, and the heights of both ends. */
export const BRANCHES = [{ d: [0], x: 0, a: 0, b: 0.2 }, { d: [1], x: 1, a: 0, b: 0.2 }, { d: [2], x: 2, a: 0, b: 1 }, { d: [3], x: 3, a: 0, b: 0.5 }, { d: [4], x: 4, a: 0, b: 0.5 }, { d: [0, 1], x: 0.5, a: 0.2, b: 1 }, { d: [3, 4], x: 3.5, a: 0.5, b: 2 }, { d: [0, 1, 2], x: 1.25, a: 1, b: 2 }];
/** The two estimates from the numbers of mutations on the branches. @param {number[]} m */
export function estimates(m) { const S = m.reduce((s, x) => s + x, 0); return { S, w: S / (1 + 1 / 2 + 1 / 3 + 1 / 4), p: m.reduce((s, x, i) => s + (x * BRANCHES[i].d.length * (5 - BRANCHES[i].d.length)) / 10, 0) }; }
/** A strand of RNA. */
export const STRAND = 'GGCAAAGCUAGC';
/** May the letters pair? @param {string} a @param {string} b */
export const fits = (a, b) => ['AU', 'UA', 'CG', 'GC', 'GU', 'UG'].includes(a + b);
/** The largest number of pairs that do not cross, with at least three letters in each loop. @param {string} s */
export function pairs(s) { const n = s.length, W = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0)); for (let d = 4; d < n; d++) for (let i = 0; i + d < n; i++) { const j = i + d; let b = W[i + 1][j]; for (let k = i + 4; k <= j; k++) if (fits(s[i], s[k])) b = Math.max(b, 1 + W[i + 1][k - 1] + (k < j ? W[k + 1][j] : 0)); W[i][j] = b; } return W[0][n - 1]; }
/** Three signs i, k, j with the couplings a (i, k), b (k, j) and c (i, j): the correlations of i k, k j and i j. @param {number} a @param {number} b @param {number} c */
export function signs(a, b, c) { let Z = 0, r = [0, 0, 0]; for (const i of [1, -1]) for (const k of [1, -1]) for (const j of [1, -1]) { const p = Math.exp(a * i * k + b * k * j + c * i * j); Z += p; r = [r[0] + p * i * k, r[1] + p * k * j, r[2] + p * i * j]; } return r.map((x) => x / Z); }

/** A row of S (C or G) and W (A or T) with a mixed region. */
export const ROW = 'WSWWSSWSSSWWSWWW';

const D3 = { w: 250, h: 240 };
/** The empty frame of a drawing with the units 25 pixels. @param {any} C */
const board = (C) => C.plane.path(corners(-5, -4.8, 10, 9.6).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // Two words side by side.
  align: {
    height: 300,
    desc: 'A table with the word GATCA down the side and ATCGA along the top. A path from the upper left corner to the lower right one puts the words side by side: a diagonal step puts a letter under a letter, the other steps leave a gap.',
    draw(fig) {
      const C = chart(fig, 150, 137, 240, 240, [-1.1, 5.4], [-5.4, 1.1]); let p = '', note = ''; const change = () => { goals.update(); draw(); note = ''; }, s = slider(fig, 'al-g', 0, (v) => `g = ${num((v + 1) / 2)}`, change), g = () => (s.get() + 1) / 2, F = () => follow(p, g()), done = () => F().i === 5 && F().j === 5, top = () => scores(X, Y, g())[5][5];
      fig.press('al-go', (/** @type {string} */ v) => { const { i, j } = F(); if (v === 'back') { if (!p) note = 'there is no step to take back'; p = p.slice(0, -1); } else if (done()) note = 'the end: only “back” is left'; else if (v !== 'y' && i === 5) note = `${X} has no letters left`; else if (v !== 'x' && j === 5) note = `${Y} has no letters left`; else p += v; change(); });
      function draw() {
        s.show(); fig.clear(); C.plane.path(corners(-1.1, -5.4, 6.5, 6.5).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (X[i] === Y[j]) C.plane.path(corners(j, -i - 1, 1, 1).map(C.at), { close: 1, stroke: 'none', fill: wash('green', 28) }); for (let k = 0; k <= 5; k++) { C.line([[k, 0], [k, -5]], pen('line', 1)); C.line([[0, -k], [5, -k]], pen('line', 1)); } [...X].forEach((c, i) => C.text([-0.5, -i - 0.5], c, { ...THICK, ...mid('yellow') }, 0, 5)); [...Y].forEach((c, j) => C.text([j + 0.5, 0.5], c, { ...THICK, ...mid('blue') }, 0, 5));
        const z = [/** @type {Pt} */ ([0, 0])]; for (const c of p) { const [x, y] = /** @type {Pt} */ (z.at(-1)); z.push([x + +(c !== 'x'), y - +(c !== 'y')]); } if (p) C.line(z, pen('pink', 4)); C.dot(/** @type {Pt} */ (z.at(-1)), 7, paint('pink'));
        let i = 0, j = 0; const a = [...p].map((c) => (c === 'y' ? '–' : X[i++])), b = [...p].map((c) => (c === 'x' ? '–' : Y[j++])), l = lines(fig, 312); l(46, 'your alignment:', START); a.forEach((c, k) => fig.write(320 + 18 * k, 70, c, { ...THICK, ...mid('yellow') })); b.forEach((c, k) => fig.write(320 + 18 * k, 92, c, { ...THICK, ...mid('blue') })); l(126, `score${done() ? '' : ' so far'}: ${num(F().s)}`, bold('pink')); l(150, `best possible: ${num(top())}`, bold('green')); l(188, note || (done() ? 'both words are used up' : 'go to the lower right corner'), note ? bold('yellow') : START); l(212, 'green: equal letters', mute); l(236, `equal +1, different −1, gap −${num(g())}`, mute);
      }
      const setup = () => { p = ''; s.set(0); };
      const goals = fig.goals({
        state: () => [p, s.get()],
        targets: [
          { goal: 'Take $g=1$, and find an alignment with the best possible score.', setup: () => { p = ''; s.set(1); }, check: () => (g() !== 1 ? 'take $g=1$.' : !done() ? 'go to the lower right corner.' : near(F().s, top()) || `the score is $${num(F().s)}$, but $${num(top())}$ is possible.`), hint: 'Use as many green squares as you can.', why: 'Two gaps cost $2$, but they bring four equal letters. The score is $4-2=2$.' },
          { goal: 'Find an alignment without gaps, and a gap price $g$ for which it is one of the best ones.', setup, check: () => (!done() ? 'go to the lower right corner.' : /[xy]/.test(p) ? 'there is a gap.' : near(F().s, top()) || `for $g=${num(g())}$ another alignment has the score $${num(top())}$.`), hint: 'The score without gaps does not depend on $g$. When do gaps become too expensive?', why: 'Without gaps the score is $1-4=-3$, with two gaps it is $4-2g$. The two are equal for $g=3.5$. For a higher price the alignment without gaps wins alone.' },
          { goal: 'Find an alignment that is better than “best possible”.', setup, impossible: true, check: () => (!done() ? 'go to the lower right corner.' : `the score is $${num(F().s)}$, the best one $${num(top())}$.`), why: 'The number is computed with a table that takes all alignments into account. The text below explains how.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Search from the back.
  search: {
    height: 300,
    desc: 'All rotations of the text GATTACAGATTA with an end mark, sorted like words in a dictionary. The first column and the last column are strong. The rows that begin with the word of the reader are marked.',
    draw(fig) {
      const n = TEXT.length, C = chart(fig, 150, 137, 250, 240, [-0.6, n + 0.6], [-n, 0]); let w = ''; const change = () => { goals.update(); draw(); }, find = (/** @type {string} */ v) => [...v].reverse().reduce((r, c) => back(r[0], r[1], c), [0, n]), hits = () => { const [a, b] = find(w); return b - a; }; fig.press('se-go', (/** @type {string} */ v) => { w = v === 'back' ? w.slice(1) : w.length < 9 && hits() ? v + w : w; change(); });
      function draw() {
        fig.clear(); C.plane.path(corners(-0.6, -n, n + 1.2, n).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); const [a, b] = find(w); if (b > a && w) C.plane.path(corners(-0.6, -b, n + 1.2, b - a).map(C.at), { close: 1, stroke: 'none', fill: wash('yellow', 24) });
        TURNS.forEach((t, r) => [...TEXT.slice(t), ...TEXT.slice(0, t)].forEach((c, k) => C.text([k + 0.5, -r - 0.5], c, k === 0 ? { ...THICK, fill: 'color-mix(in srgb, var(--blue) var(--accent-text-mix), var(--ink))' } : k === n - 1 ? { ...THICK, fill: 'color-mix(in srgb, var(--green) var(--accent-text-mix), var(--ink))' } : { fill: 'var(--mute)', 'font-size': 13 }, 0, 5)));
        const l = lines(fig, 312), h = hits(); l(46, w ? `word: ${w}` : 'no letter yet', bold('yellow')); l(80, w ? `rows that begin with it: ${h}` : 'all 13 rows are left', BOLD); if (w) l(104, h ? `so it occurs ${h === 1 ? 'once' : `${h} times`}` : 'so it does not occur', START); if (!h) l(142, 'take away a letter first', bold('pink')); else if (w.length === 9) l(142, 'the figure ends at 9 letters', mute); l(188, 'letters are added on the left', mute); l(212, 'blue: first column', mute); l(236, 'green: last column', mute);
      }
      const setup = () => { w = ''; };
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Write the word ATTA, letter by letter from the back. How often does it occur?', setup, check: () => w === 'ATTA' || (w ? 'your word is ' + w + '.' : 'there is no letter yet.'), hint: 'Start with the last letter, A. Then T, T, A.', why: 'Two rows are left. After each letter only the first and the last row of the marked block must be computed, however long the text is.' },
          { goal: 'Find a word with three letters that occurs exactly once.', setup, check: () => (w.length !== 3 ? 'the word must have three letters.' : hits() === 1 || `${w} occurs $${hits()}$ times.`), hint: 'The text is GATTACAGATTA. Which part is not repeated?', why: 'GATTA comes twice, and CAG or ACA only once. A short word that occurs only once shows where one is in the text.' },
          { goal: 'Add a letter on the left so that there are more rows than before.', setup, impossible: true, check: () => `now there are $${hits()}$ rows.`, why: 'Each place where the longer word occurs is also a place of the shorter one. So the number of rows can only fall or stay the same.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Hidden regions.
  hidden: {
    height: 300,
    desc: 'Sixteen letters, each S for C or G, or W for A or T. In an island S is frequent, outside W is. The row below shows the most probable places of the islands, for a given probability to stay in the same region.',
    draw(fig) {
      const n = 16, C = chart(fig, 150, 137, 250, 240, [-0.25, 8.25], [0, 8]), A = [0.5, 0.6, 0.7, 0.8, 0.9, 0.95]; let w = ROW; const change = () => { goals.update(); draw(); }, s = slider(fig, 'hi-a', 0, (v) => `a = ${num(A[v])}`, change), a = () => A[s.get()], z = () => viterbi(w, a()), blocks = () => z().filter((v, i, q) => v && !q[i - 1]).length;
      function draw() {
        s.show(); fig.clear(); C.plane.path(corners(-0.25, 0, 8.5, 8).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); const v = z(); [...w].forEach((c, i) => { const x = i % 8, y = i < 8 ? 5.6 : 1.8; C.plane.path(corners(x + 0.06, y, 0.88, 1).map(C.at), { close: 1, fill: wash(c === 'S' ? 'yellow' : 'violet', 26), stroke: paint(c === 'S' ? 'yellow' : 'violet'), 'stroke-width': 1.5 }); C.text([x + 0.5, y + 0.5], c, THICK, 0, 5); C.plane.path(corners(x, y - 0.75, 1, 0.45).map(C.at), { close: 1, stroke: 'none', fill: v[i] ? paint('green') : 'var(--line)' }); C.text([x + 0.5, y + 1], String(i + 1), small, 0, -7); C.plane.tap(`c${i}`, `letter ${i + 1}: ${c}`, null, corners(x, y - 0.75, 1, 1.8).map(C.at), () => { w = [...w].map((o, j) => (j === i ? (o === 'S' ? 'W' : 'S') : o)).join(''); change(); }); });
        const l = lines(fig, 312), b = blocks(); l(46, `${b} ${b === 1 ? 'island' : 'islands'}, ${v.filter(Boolean).length} letters in them`, bold('green')); l(80, `stay in the region: ${num(a())}`, START); l(104, `change the region: ${num(1 - a())}`, START); l(142, 'chance of S', START); l(164, 'in an island 0.8, outside 0.3', START); l(212, 'green: most probable islands', mute); l(236, 'tap a letter to change it', mute);
      }
      const setup = () => { w = ROW; s.set(0); }, changed = () => [...w].filter((c, i) => c !== ROW[i]).length;
      const goals = fig.goals({
        state: () => [w, s.get()],
        targets: [
          { goal: 'Do not change the letters, and choose $a$ so that there is exactly one island.', setup, check: () => (changed() ? 'put the letters back.' : blocks() === 1 || `there are $${blocks()}$ islands.`), hint: 'A change of the region should be rare, but not too rare.', why: 'Now single letters S no longer count as islands, and the letter $7$, a W, lies in the middle of an island. Its neighbours decide.' },
          { goal: 'Take $a=0.9$, and change only one letter so that an island appears.', setup: () => { w = ROW; s.set(4); }, check: () => (s.get() !== 4 ? 'take $a=0.9$.' : changed() !== 1 ? 'exactly one letter must be changed.' : blocks() > 0 || 'there is no island.'), hint: 'Where are the most letters S close together?', why: 'For example, with the letter $7$ as S there are six S in a row. This is enough to pay for the two changes of the region.' },
          { goal: 'Take $a=0.5$, and get a letter W inside an island.', setup, impossible: true, check: () => (s.get() !== 0 ? 'take $a=0.5$.' : 'each island has only letters S.'), why: 'For $a=0.5$ the regions of neighbours have nothing to do with each other. So each letter is judged alone.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which tree?
  tree: {
    height: 300,
    desc: 'A tree with four species A, B, C, D at its ends. Each has one letter at the same place of the DNA. The figure compares the probability of these four letters for the three possible trees.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-5, 5], [-4.8, 4.8]), LET = 'AGCT', HUE = ['yellow', 'green', 'blue', 'pink'], TS = [0.05, 0.1, 0.2, 0.4, 0.8], ENDS = /** @type {Pt[]} */ ([[-3.7, 3], [-3.7, -3], [3.7, 3], [3.7, -3]]); let k = 'ab', x = [0, 1, 0, 1]; const change = () => { goals.update(); draw(); }, a = fig.choice('tr-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'tr-t', 2, (v) => `t = ${num(TS[v])}`, change), P = (/** @type {string} */ q) => leaves(TREES[q].map((i) => x[i]), TS[s.get()]), best = () => Object.keys(TREES).every((q) => q === k || P(q) < P(k) - 1e-12), kinds = () => [0, 1, 2, 3].map((c) => x.filter((v) => v === c).length).sort().join('');
      function draw() {
        a(); s.show(); fig.clear(); board(C); const U = /** @type {Pt[]} */ ([[-1.5, 0], [1.5, 0]]); C.line(U, pen('mute', 4)); TREES[k].forEach((i, e) => { C.line([U[e >> 1], ENDS[e]], pen('mute', 4)); C.dot(ENDS[e], 17, paint(HUE[x[i]])); C.dot(ENDS[e], 14, 'var(--inset)'); C.text(ENDS[e], LET[x[i]], { ...THICK, ...mid(HUE[x[i]]) }, 0, 5); C.text(ENDS[e], `species ${'ABCD'[i]}`, small, 0, e % 2 ? 33 : -23); C.plane.tap(`s${i}`, `the letter of species ${'ABCD'[i]}: ${LET[x[i]]}`, null, corners(ENDS[e][0] - 1, ENDS[e][1] - 1, 2, 2).map(C.at), () => { x = x.map((v, j) => (j === i ? (v + 1) % 4 : v)); change(); }); });
        const l = lines(fig, 312); l(46, 'chance of these four letters:', START); Object.keys(TREES).forEach((q, i) => l(76 + 26 * i, `${['A B | C D', 'A C | B D', 'A D | B C'][i]}: ${num(100 * P(q), 3)} %`, q === k ? bold('yellow') : START)); l(166, best() ? 'this tree is the best one' : 'this tree is not better', BOLD); l(188, best() ? 'for these letters' : 'than all the others', BOLD); l(236, 'tap a species: next letter', mute);
      }
      const setup = () => { k = 'ab'; x = [0, 1, 0, 1]; s.set(2); };
      const goals = fig.goals({
        state: () => [k, x, s.get()],
        targets: [
          { goal: 'Do not change the letters, and find the tree that makes them most probable.', setup, check: () => (x.join('') !== '0101' ? 'the letters must be A, G, A, G.' : best() || 'another tree is at least as good.'), hint: 'In a good tree equal letters are neighbours.', why: 'In the tree with $A,C$ together and $B,D$ together one change on the middle branch is enough. The other trees need two changes.' },
          { goal: 'Find letters for which the tree with $A$ and $D$ together is the best.', setup, check: () => (k !== 'ad' ? 'take the tree with $A$ and $D$ together.' : best() || 'this tree is not better than all the others.'), hint: 'Give $A$ and $D$ the same letter.', why: '$A$ and $D$ have the same letter, or $B$ and $C$ have the same letter. In this tree both pairs are neighbours.' },
          { goal: 'Give three species the same letter and one another letter, so that one tree is better than the others.', setup, impossible: true, check: () => (kinds() !== '0013' ? 'three letters must be equal and one different.' : 'all three trees have the same probability.'), why: 'One change on the branch of a single species explains the letters in each tree. Such places of the DNA say nothing about the shape of the tree, if all branches have the same length.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Mutations on a family tree.
  sample: {
    height: 300,
    desc: 'The family tree of five gene copies, with the present below. The reader puts mutations on the branches. Two numbers estimate the same quantity from them; they react differently to young and old mutations.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.6, 4.6], [-0.3, 2.3]), NONE = Array(8).fill(0); let m = NONE; const change = () => { goals.update(); draw(); }, E = () => estimates(m);
      function draw() {
        fig.clear(); C.plane.path(corners(-0.6, -0.3, 5.2, 2.6).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); for (const [x0, x1, y] of [[0, 1, 0.2], [3, 4, 0.5], [0.5, 2, 1], [1.25, 3.5, 2]]) C.line([[x0, y], [x1, y]], pen('mute', 3)); C.line([[2.375, 2], [2.375, 2.2]], pen('mute', 3));
        BRANCHES.forEach((b, i) => { C.line([[b.x, b.a], [b.x, b.b]], pen('mute', 3)); for (let k = 0; k < m[i]; k++) C.dot([b.x, b.a + ((k + 1) * (b.b - b.a)) / (m[i] + 1)], 5, paint('pink')); C.plane.tap(`b${i}`, `mutations on the branch above ${b.d.map((d) => d + 1).join(', ')}: ${m[i]}`, null, corners(b.x - 0.3, b.a - (i < 5 ? 0.25 : 0), 0.6, b.b - b.a + (i < 5 ? 0.25 : 0)).map(C.at), () => { m = m.map((v, j) => (j === i ? (v + 1) % 4 : v)); change(); }); }); for (let i = 0; i < 5; i++) C.text([i, 0], String(i + 1), small, 0, 18);
        const l = lines(fig, 312), { S, w, p } = E(); l(46, `mutations: S = ${S}`, bold('pink')); l(80, 'two estimates:', START); l(104, `from S: ${num(w, 3)}`, bold('yellow')); l(128, `from pairs: π = ${num(p, 3)}`, bold('blue')); l(166, !S ? 'no mutation yet' : p < w - 1e-9 ? 'π is smaller' : p > w + 1e-9 ? 'π is larger' : 'both are equal', BOLD); l(212, 'below: now, above: long ago', mute); l(236, 'tap a branch: one more, 0 after 3', mute);
      }
      const setup = () => { m = NONE; };
      const goals = fig.goals({
        state: () => m,
        targets: [
          { goal: 'Use three mutations so that $\\pi$ is smaller than the estimate from $S$.', setup, check: () => (E().S !== 3 ? `there are $${E().S}$ mutations.` : E().p < E().w - 1e-9 || '$\\pi$ is not smaller.'), hint: 'A mutation that only one copy has counts little in the comparison of pairs.', why: 'Mutations low in the tree are young and rare. Many of them are a sign that the population has grown quickly.' },
          { goal: 'Use three mutations so that $\\pi$ is larger than the estimate from $S$.', setup, check: () => (E().S !== 3 ? `there are $${E().S}$ mutations.` : E().p > E().w + 1e-9 || '$\\pi$ is not larger.'), hint: 'Which branches have two or three copies below them?', why: 'A mutation that two of five copies have makes $2\\cdot3=6$ of the $10$ pairs different. This is the largest possible number.' },
          { goal: 'Use one mutation, and make $\\pi$ larger than $0.6$.', setup, impossible: true, check: () => (E().S !== 1 ? `there are $${E().S}$ mutations.` : `$\\pi=${num(E().p, 3)}$.`), why: 'If $k$ of the five copies have the mutation, $k(5-k)$ of the ten pairs are different. This is at most $6$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A strand folds.
  fold: {
    height: 300,
    desc: 'Twelve letters of RNA on a circle. The reader connects letters that fit: A with U, C with G, and G with U. Lines may not cross, and between the two letters of a pair there must be at least three others.',
    draw(fig) {
      const n = STRAND.length, C = chart(fig, 150, 137, 250, 240, [-5, 5], [-4.8, 4.8]), Z = Array.from({ length: n }, (_, i) => /** @type {Pt} */ ([3.7 * Math.sin((2 * Math.PI * (i + 0.5)) / n), 3.7 * Math.cos((2 * Math.PI * (i + 0.5)) / n)])); let q = /** @type {Pt[]} */ ([]), one = -1, note = ''; const change = () => { goals.update(); draw(); }, stacked = () => q.filter(([a, b]) => q.some(([c, d]) => c === a + 1 && d === b - 1)).length;
      const tap = (/** @type {number} */ i) => { note = ''; if (q.some((p) => p.includes(i))) { q = q.filter((p) => !p.includes(i)); one = -1; } else if (one < 0 || one === i) one = one === i ? -1 : i; else { const [a, b] = one < i ? [one, i] : [i, one]; note = !fits(STRAND[a], STRAND[b]) ? `${STRAND[a]} and ${STRAND[b]} do not fit` : b - a < 4 ? 'they are too close' : q.some(([c, d]) => (a < c && c < b) !== (a < d && d < b)) ? 'the lines would cross' : ''; if (!note) q = [...q, [a, b]]; one = -1; } change(); };
      function draw() {
        fig.clear(); board(C); C.line(span(0, 2 * Math.PI * (1 - 1 / n), 60).map((t) => [3.7 * Math.sin(t + Math.PI / n), 3.7 * Math.cos(t + Math.PI / n)]), pen('line', 3)); for (const [a, b] of q) C.line([Z[a], Z[b]], pen('green', 4)); Z.forEach((z, i) => { const on = q.some((p) => p.includes(i)), c = i === one ? 'yellow' : on ? 'green' : 'ink'; C.dot(z, i === one || on ? 15 : 13, paint(c)); C.dot(z, 11, 'var(--inset)'); C.text(z, STRAND[i], { ...THICK, ...mid(c) }, 0, 5); C.plane.tap(`r${i}`, `letter ${i + 1}: ${STRAND[i]}`, i === one, corners(z[0] - 0.85, z[1] - 0.85, 1.7, 1.7).map(C.at), () => tap(i)); }); C.text([3.3, 4.2], 'start', small, 0, 4); C.text([-3.3, 4.2], 'end', small, 0, 4);
        const l = lines(fig, 312); l(46, `pairs: ${q.length}`, bold('green')); l(80, `neighbouring pairs: ${stacked()}`, START); if (note) l(120, note, bold('pink')); else if (one >= 0) l(120, `${STRAND[one]} is chosen, tap a partner`, bold('yellow')); l(166, 'A with U, C with G, G with U', START); l(212, 'tap two letters to pair them', mute); l(236, 'tap a paired letter to free it', mute);
      }
      const setup = () => { q = []; one = -1; note = ''; };
      const goals = fig.goals({
        state: () => [q, one, note],
        targets: [
          { goal: 'Make three pairs.', setup, check: () => q.length >= 3 || `there ${q.length === 1 ? 'is' : 'are'} $${q.length}$.`, hint: 'Start with a letter near the beginning and one near the end.', why: 'There are several ways to do this. Three is the largest possible number.' },
          { goal: 'Make three pairs that lie directly next to each other, so that there are two neighbouring pairs.', setup, check: () => (q.length < 3 ? `there ${q.length === 1 ? 'is' : 'are'} $${q.length}$.` : stacked() >= 2 || 'they are not all next to each other.'), hint: 'The first three letters are GGC. Which three letters in a row fit, read backwards?', why: 'G, G, C fit with U, C, G, read from the back. Pairs that lie on top of each other hold together well. A real strand would prefer this shape.' },
          { goal: 'Make four pairs.', setup, impossible: true, check: () => `there ${q.length === 1 ? 'is' : 'are'} $${q.length}$.`, why: 'A table as in section 1 shows that three is the best. It is filled from short parts of the strand to long ones.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Direct or indirect?
  couple: {
    height: 300,
    desc: 'Three places i, k, j of a protein. The reader chooses how strongly each pair acts on each other. The figure shows the correlations that one would measure.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-5, 5], [-4.8, 4.8]), Z = /** @type {Pt[]} */ ([[-3.2, -2.4], [0, 2.6], [3.2, -2.4]]), SIDES = [[0, 1], [1, 2], [0, 2]]; const change = () => { goals.update(); draw(); }, s = ['co-a', 'co-b', 'co-c'].map((id, i) => slider(fig, id, [7, 7, 5][i], (v) => num((v - 5) / 5), change)), J = () => s.map((x) => (x.get() - 5) / 5), R = () => signs(J()[0], J()[1], J()[2]);
      function draw() {
        s.forEach((x) => x.show()); fig.clear(); board(C); const v = J(), r = R(); SIDES.forEach(([p, q], i) => (near(v[i], 0) ? C.line([Z[p], Z[q]], pen('line', 1.5, '3 5')) : C.line([Z[p], Z[q]], pen(v[i] > 0 ? 'green' : 'pink', 2 + 8 * Math.abs(v[i]))))); Z.forEach((z, i) => { C.dot(z, 17, paint('ink')); C.dot(z, 14, 'var(--inset)'); C.text(z, 'ikj'[i], { ...THICK, 'font-style': 'italic' }, 0, 5); });
        const l = lines(fig, 312); l(46, 'measured correlations:', BOLD); l(76, `i and k: ${num(r[0], 3)}`, START); l(100, `k and j: ${num(r[1], 3)}`, START); l(124, `i and j: ${num(r[2], 3)}`, bold('yellow')); l(162, near(v[2], 0) ? 'no direct contact of i and j' : 'i and j act on each other', START); l(212, 'green: like to be equal', mute); l(236, 'pink: like to be different', mute);
      }
      const setup = () => { [7, 7, 5].forEach((v, i) => s[i].set(v)); };
      const goals = fig.goals({
        state: () => s.map((x) => x.get()),
        targets: [
          { goal: 'Without a direct contact of $i$ and $j$, bring their correlation above $0.4$.', setup, check: () => (!near(J()[2], 0) ? 'the coupling of $i$ and $j$ must be $0$.' : R()[2] > 0.4 || `it is $${num(R()[2], 3)}$.`), hint: 'Let both act strongly on $k$.', why: 'The two places never touch. All of their dependence goes through $k$. A correlation alone does not show a contact.' },
          { goal: 'Let $i$ and $j$ be in contact, but with a correlation between $-0.02$ and $0.02$.', setup, check: () => (near(J()[2], 0) ? 'the coupling of $i$ and $j$ must not be $0$.' : Math.abs(R()[2]) < 0.02 || `it is $${num(R()[2], 3)}$.`), hint: 'The direct part must cancel the part that goes through $k$. Try $0.4$ and $0.6$ for the other two.', why: 'The direct and the indirect part can cancel. So a contact can also stay hidden.' },
          { goal: 'Let only $i$ and $k$ be in contact, and get a correlation of $i$ and $j$ that is not $0$.', setup, impossible: true, check: () => (!near(J()[1], 0) || !near(J()[2], 0) ? 'the couplings with $j$ must be $0$.' : 'the correlation is $0$.'), why: 'Then nothing acts on $j$, and it is independent of the other two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
