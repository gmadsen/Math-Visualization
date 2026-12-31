// ABOUTME: The figures of the information theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/information-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const mute = { ...START, fill: 'var(--mute)' };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** The marks of the x axis below a chart. @param {any} K @param {number[]} xs @param {number} y @param {string} [name] */
const under = (K, xs, y, name) => xs.forEach((x) => K.text([x, y], num(x) + (name ?? ''), { fill: 'var(--mute)', 'font-size': 13 }, 0, 17));
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6;
const HUES = ['blue', 'yellow', 'green', 'violet', 'pink'];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The entropy in bits. @param {number[]} p */
export const entropy = (p) => p.reduce((s, x) => s - (x > 0 ? x * Math.log2(x) : 0), 0);
const h2 = (/** @type {number} */ p) => entropy([p, 1 - p]);
/** The divergence of p from q in bits. @param {number[]} p @param {number[]} q */
export const divergence = (p, q) => p.reduce((s, x, i) => s + (x > 0 ? (q[i] > 0 ? x * Math.log2(x / q[i]) : Infinity) : 0), 0);
/** Output entropy, its conditional entropy and the mutual information, for a fair input bit that is flipped with the probability a (if 0) or b (if 1). @param {number} a @param {number} b */
export function channel(a, b) { const out = h2((a + 1 - b) / 2), noise = (h2(a) + h2(b)) / 2; return { out, noise, info: out - noise }; }
/** Kraft's sum of the lengths. @param {number[]} l */
export const kraft = (l) => l.reduce((s, x) => s + 2 ** -x, 0);
const mean = (/** @type {number[]} */ p, /** @type {number[]} */ l) => p.reduce((s, x, i) => s + x * l[i], 0);
/** The probability that a majority of n copies of a bit is wrong if each is flipped with probability p. @param {number} n @param {number} p */
export function wrong(n, p) { let s = 0, c = 1; for (let k = 0; k <= n; k++) { if (k > n / 2) s += c * p ** k * (1 - p) ** (n - k); c = (c * (n - k)) / (k + 1); } return s; }
/** The typical sequences of length n for a bit that is 1 with the probability 1/4: their probability, and the logarithm of their number divided by n. bars[k] is the probability of k ones. @param {number} n @param {number} eps */
export function typical(n, eps) {
  const bars = /** @type {number[]} */ ([]), on = /** @type {boolean[]} */ ([]); let log = 0, prob = 0, most = -Infinity; const logs = [];
  for (let k = 0; k <= n; k++) { bars.push(2 ** (log + k * Math.log2(0.25) + (n - k) * Math.log2(0.75))); on.push(Math.abs(k / n - 0.25) * Math.log2(3) < eps); if (on[k]) { prob += bars[k]; logs.push(log); most = Math.max(most, log); } log += Math.log2((n - k) / (k + 1)); }
  return { bars, on, prob, rate: logs.length ? (most + Math.log2(logs.reduce((s, x) => s + 2 ** (x - most), 0))) / n : 0 };
}
/** The Fisher information of a coin that shows 1 with the probability t. @param {number} t */
export const fisher = (t) => 1 / (t * (1 - t));

const SOURCE = [0.5, 0.25, 0.125, 0.125], WEIGHTS = [4, 2, 2, 1, 1];

/** @param {number} x @param {number} [k] */
const bits = (x, k = 2) => `${num(x, k)} ${num(x, k) === '1' ? 'bit' : 'bits'}`;

export const FIGURES = {
  // Lengths of code words for four letters.
  lengths: {
    height: 270,
    desc: 'Four letters A, B, C, D with the probabilities 1/2, 1/4, 1/8, 1/8, and a cell for the length of the code word of each. A bar of length 1 shows how much room the words take: a word of length l takes 1 over 2 to the l. If the bar is too full, no such code exists.',
    draw(fig) {
      const P = fig.plane(290, 88, 1, 250, 82, true); let L = [2, 2, 2, 2]; const change = () => { goals.update(); draw(); }, fits = () => kraft(L) <= 1 + 1e-9, avg = () => mean(SOURCE, L);
      function draw() {
        fig.clear(); L.forEach((l, i) => { const x = -224 + 124 * i, box = corners(x, 0, 76, 40); P.text([x + 38, 58], `${'ABCD'[i]}: ${['1/2', '1/4', '1/8', '1/8'][i]}`, { ...THICK, ...mid(HUES[i]) }, 0, 5); P.path(box, { close: 1, stroke: paint(HUES[i]), 'stroke-width': 2, fill: 'var(--inset)' }); P.text([x + 38, 20], String(l), THICK, 0, 5); P.tap('ABCD'[i], `length of the word for ${'ABCD'[i]}, now ${l}`, null, box, () => { L = L.map((v, j) => (j === i ? (v % 4) + 1 : v)); change(); }); });
        let x = -240; const W = 240; L.forEach((l, i) => { const w = W * 2 ** -l; if (x < 240) P.path(corners(x, -58, Math.min(w, 240 - x), 30), { close: 1, stroke: 'var(--panel)', 'stroke-width': 1.5, fill: wash(HUES[i], 60) }); x += w; }); P.path(corners(-240, -58, W, 30), { close: 1, stroke: paint(fits() ? 'green' : 'pink'), 'stroke-width': 2.5 });
        fig.write(290, 196, `room: ${num(kraft(L), 4)} of 1`, { ...THICK, ...mid(fits() ? 'green' : 'pink') }); fig.write(290, 222, `average length: ${num(avg(), 3)}`, THICK); fig.write(290, 248, fits() ? (near(kraft(L), 1) ? 'a code exists and uses all the room' : 'a code exists, and room is left') : 'no code has these lengths', mid(fits() ? 'green' : 'pink'));
      }
      const setup = () => { L = [2, 2, 2, 2]; }, no = () => !fits() && 'no code has these lengths.';
      const goals = fig.goals({
        state: () => L,
        targets: [
          { goal: 'Find a code with an average length below $2$.', setup, check: () => no() || avg() < 2 - 1e-9 || `the average length is $${num(avg(), 3)}$.`, hint: 'Give the frequent letter a short word. The others must then become longer.', why: 'The lengths $1,2,3,3$ fit exactly, for example with the words $0$, $10$, $110$, $111$. The average length is $1.75$.' },
          { goal: 'Find a code in which $D$ has a word of length $1$.', setup, check: () => (L[3] !== 1 ? `the word for $D$ has the length $${L[3]}$.` : fits() || 'the other words need more room.'), hint: 'This word takes half of the room. The other three must share the other half.', why: 'The code is possible, but bad: the rare letter gets the short word. The average length is at least $2.25$.' },
          { goal: 'Find a code with an average length below $1.75$.', setup, impossible: true, check: () => no() || `the average length is $${num(avg(), 3)}$.`, why: 'Section 2 shows why: for these frequencies $1.75$ is the smallest average length that is possible.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The entropy of two letters.
  binary: {
    height: 290,
    desc: 'The graph of the entropy h(p) of a coin that shows 1 with the probability p. It is 0 for p = 0 and p = 1, and it has its largest value 1 at p = 1/2. A point on the curve can be moved.',
    draw(fig) {
      const C = chart(fig, 150, 132, 250, 230, [-0.13, 1.05], [-0.06, 1.1]); let p = 0.2; const change = () => { goals.update(); draw(); }, s = fig.control('en-p', 20), out = fig.control('en-p-v'); s.addEventListener('input', () => { p = +s.value / 100; change(); });
      function draw() {
        s.value = String(Math.round(100 * p)); out.textContent = `p = ${num(p)}`; fig.clear(); C.frame([0, 0.5, 1], [0, 0.5, 1]); under(C, [0, 0.5, 1], -0.06); C.line(Array.from({ length: 201 }, (_, i) => /** @type {Pt} */ ([i / 200, h2(i / 200)])), { stroke: paint('blue'), 'stroke-width': 3 }); C.line([[p, 0], [p, h2(p)]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); C.dot([p, h2(p)], 8, paint('yellow'));
        const l = lines(fig, 312), info = (/** @type {number} */ q) => (q > 0 ? bits(-Math.log2(q)) : 'never happens'); l(46, `1 has the probability ${num(p)}`, BOLD); l(70, `surprise: ${info(p)}`, START); l(106, `0 has the probability ${num(1 - p)}`, BOLD); l(130, `surprise: ${info(1 - p)}`, START); l(172, 'average surprise:', START); l(198, `h(p) = ${bits(h2(p), 3)}`, bold('yellow')); l(236, 'across: p, up: h(p)', mute);
      }
      const setup = () => { p = 0.2; };
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Find the coin with the largest entropy.', setup, check: () => near(p, 0.5) || `$h(${num(p)})=${num(h2(p), 3)}$.`, hint: 'When is it hardest to guess the result?', why: 'A fair coin has the entropy of exactly one bit.' },
          { goal: 'Find a coin that shows $1$ more often than $0$ and has an entropy below $\\frac12$, but not $0$.', setup, check: () => (p <= 0.5 ? '$1$ is not more frequent.' : h2(p) === 0 ? 'the entropy is $0$.' : h2(p) < 0.5 || `$h(${num(p)})=${num(h2(p), 3)}$.`), hint: 'The result must be almost certain.', why: 'For example $p=0.9$ with $h(p)\\approx0.469$. The rare result has a surprise of more than $3$ bits, but it counts only with its small probability.' },
          { goal: 'Find a coin with an entropy above $1$.', setup, impossible: true, check: () => `$h(${num(p)})=${num(h2(p), 3)}$.`, why: 'Two letters have at most the entropy $\\log_22=1$. In general $n$ letters have at most $\\log_2n$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two flips of a channel.
  channel: {
    height: 290,
    desc: 'A channel with the inputs 0 and 1 on the left and the outputs on the right. The thickness of each arrow is its probability. A bar shows the entropy of the output, split into the part that comes from noise and the mutual information.',
    draw(fig) {
      const P = fig.plane(150, 100, 1, 142, 92, true), B = fig.plane(150, 246, 1, 142, 18, true); const a = fig.control('ch-a', 0), b = fig.control('ch-b', 0), av = fig.control('ch-a-v'), bv = fig.control('ch-b-v'), A = () => +a.value / 10, Q = () => +b.value / 10, V = () => channel(A(), Q()), change = () => { goals.update(); draw(); }; a.addEventListener('input', change); b.addEventListener('input', change);
      function draw() {
        av.textContent = num(A()); bv.textContent = num(Q()); fig.clear(); const y = [50, -50];
        for (const [i, j, p] of [[0, 0, 1 - A()], [0, 1, A()], [1, 1, 1 - Q()], [1, 0, Q()]]) if (p) P.path([[-90, y[i]], [90, y[j]]], { stroke: paint(i === j ? 'green' : 'pink'), 'stroke-width': 1 + 6 * p });
        [0, 1].forEach((i) => { for (const x of [-110, 110]) { P.dot([x, y[i]], 18, paint('panel2')); P.text([x, y[i]], String(i), THICK, 0, 5); } }); P.text([-110, 0], 'X', mid('mute'), 0, 5); P.text([110, 0], 'Y', mid('mute'), 0, 5);
        const { out, noise, info } = V(), U = 270; if (noise > 1e-9) B.path(corners(-135, -12, U * noise, 24), { close: 1, stroke: 'none', fill: wash('pink', 60) }); if (info > 1e-9) B.path(corners(-135 + U * noise, -12, U * info, 24), { close: 1, stroke: 'none', fill: wash('green', 60) }); B.path(corners(-135, -12, U, 24), { close: 1, stroke: paint('mute'), 'stroke-width': 1.5 });
        const l = lines(fig, 312); l(48, `H(Y) = ${num(out, 3)}`, BOLD); l(72, 'the bar: entropy of the output', START); l(112, `H(Y | X) = ${num(noise, 3)}`, bold('pink')); l(136, 'the part from noise', START); l(176, `I(X; Y) = ${num(info, 3)}`, bold('green')); l(200, 'the part from X', START);
      }
      const setup = () => { a.value = 0; b.value = 0; }, one = () => near(V().out, 1) || `$H(Y)=${num(V().out, 3)}$.`, now = () => `$I(X;Y)=${num(V().info, 3)}$.`;
      const goals = fig.goals({
        state: () => [A(), Q()],
        targets: [
          { goal: 'At the start $H(Y)=1$ and $I(X;Y)=1$. Keep $H(Y)=1$ and make $I(X;Y)=0$.', setup, check: () => (one() !== true ? one() : near(V().info, 0) || now()), hint: 'The output must say nothing about the input.', why: 'Each input gives $0$ and $1$ with probability $\\frac12$. The output is as random as before, but now all of it is noise: $H(Y\\mid X)=1$. The entropy of the output alone does not tell us how good a channel is.' },
          { goal: 'Both inputs are flipped more often than not, and still $I(X;Y)\\gt\\frac12$.', setup, check: () => (A() <= 0.5 || Q() <= 0.5 ? 'an input is flipped with probability $\\frac12$ or less.' : V().info > 0.5 || now()), hint: 'What can the receiver do if almost every bit is flipped?', why: 'If almost all bits are flipped, the receiver flips them back. A channel that is always wrong is as good as one that is always right.' },
          { goal: 'Make $I(X;Y)$ larger than $H(Y)$.', setup, impossible: true, check: () => `$H(Y)=${num(V().out, 3)}$ and $I(X;Y)=${num(V().info, 3)}$.`, why: '$I(X;Y)=H(Y)-H(Y\\mid X)$, and an entropy is never negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The divergence from a fixed distribution.
  simplex: {
    height: 300,
    desc: 'A triangle whose points are the distributions on three letters A, B, C. The corners are the certain letters. The fixed distribution p = (1/2, 1/4, 1/4) is marked, and a point q can be moved. The two divergences between p and q are shown.',
    draw(fig) {
      const P = fig.plane(148, 142, 108, 1.28, 1.3, true), R3 = Math.sqrt(3), V = /** @type {Pt[]} */ ([[0, 1], [-R3 / 2, -0.5], [R3 / 2, -0.5]]), p = [4, 2, 2]; let q = [2, 3, 3]; const at = (/** @type {number[]} */ w) => /** @type {Pt} */ ([0, 1].map((k) => w.reduce((s, x, i) => s + (x / 8) * V[i][k], 0))), D = (/** @type {number[]} */ a, /** @type {number[]} */ b) => divergence(a.map((x) => x / 8), b.map((x) => x / 8)), say = (/** @type {number} */ x) => (x === Infinity ? '∞' : num(x, 3)), change = () => { goals.update(); draw(); };
      const grid = /** @type {number[][]} */ ([]); for (let i = 0; i <= 8; i++) for (let j = 0; i + j <= 8; j++) grid.push([i, j, 8 - i - j]);
      const closest = (/** @type {Pt} */ z) => grid.reduce((m, w) => (Math.hypot(at(w)[0] - z[0], at(w)[1] - z[1]) < Math.hypot(at(m)[0] - z[0], at(m)[1] - z[1]) ? w : m));
      function draw() {
        fig.clear(); P.path(V, { close: 1, stroke: paint('mute'), 'stroke-width': 2, fill: wash('blue', 8) }); for (const w of grid) if (Math.min(...w)) P.dot(at(w), 2, paint('mute')); P.text(V[0], 'A', THICK, 0, -18); P.text(V[1], 'B', THICK, -21, 25); P.text(V[2], 'C', THICK, 21, 25);
        P.drag('q', 'the distribution q', at(q), { step: 0.01, r: 9, ok: () => true, say: () => `${q.join(', ')} eighths`, by: (/** @type {Pt} */ d) => at(closest([at(q)[0] + 0.2 * d[0], at(q)[1] + 0.2 * d[1]])) }, (/** @type {Pt} */ z) => { const w = closest(z); if (w.join() !== q.join()) { q = w; change(); } }); P.dot(at(p), 5, paint('blue'));
        const l = lines(fig, 312); l(46, 'p = (4/8, 2/8, 2/8)', bold('blue')); l(72, `q = (${q.map((x) => `${x}/8`).join(', ')})`, bold('yellow')); l(118, `D(p ‖ q) = ${say(D(p, q))}`, BOLD); l(142, 'extra bits: letters from p,', START); l(162, 'code made for q', START); l(202, `D(q ‖ p) = ${say(D(q, p))}`, BOLD); l(226, 'the other way round', START);
      }
      const setup = () => { q = [2, 3, 3]; };
      const goals = fig.goals({
        state: () => q,
        targets: [
          { goal: 'Make $D(p\\parallel q)$ infinite.', setup, check: () => D(p, q) === Infinity || `$D(p\\parallel q)=${say(D(p, q))}$.`, hint: 'The code for $q$ must have no word for a letter that $p$ uses.', why: 'On the border of the triangle $q$ gives some letter the probability $0$. $p$ uses this letter. $D(q\\parallel p)$ stays finite, because $p$ has all letters.' },
          { goal: 'Find a $q\\ne p$ with $D(p\\parallel q)\\lt0.1$.', setup, check: () => (q.join() === p.join() ? 'this is $p$.' : D(p, q) < 0.1 || `$D(p\\parallel q)=${say(D(p, q))}$.`), hint: 'Go close to $p$.', why: 'Near $p$ the divergence grows only with the square of the distance. A code for a slightly wrong distribution costs little.' },
          { goal: 'Make $D(p\\parallel q)$ negative.', setup, impossible: true, check: () => `$D(p\\parallel q)=${say(D(p, q))}$.`, why: 'By the theorem below $D(p\\parallel q)\\ge0$, and it is $0$ only for $q=p$. A code for the wrong distribution is never better on average.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Building a code tree by merging.
  merge: {
    height: 300,
    desc: 'Five letters with the probabilities 0.4, 0.2, 0.2, 0.1 and 0.1 in cells at the bottom. Tapping two cells joins them under a new cell with the sum of their probabilities. After four steps there is a tree. The average length of the code is the sum of the four new numbers.',
    draw(fig) {
      const P = fig.plane(290, 118, 1, 252, 112, true); /** @type {{ w: number, x: number, y: number, up: number, kids: number[] }[]} */ let N = [], pick = -1; const begin = () => { N = WEIGHTS.map((w, i) => ({ w, x: -196 + 98 * i, y: -88, up: -1, kids: [] })); pick = -1; }, change = () => { goals.update(); draw(); }; begin();
      /** Trees stand side by side without crossings: a new tree takes the place of its left part. */ const place = () => { let groups = [0, 1, 2, 3, 4]; for (let m = 5; m < N.length; m++) { const [a, b] = N[m].kids; groups = groups.filter((j) => j !== b).map((j) => (j === a ? m : j)); } let i = 0; const go = (/** @type {number} */ k) => { const n = N[k]; if (n.kids.length) { n.kids.forEach(go); n.x = (N[n.kids[0]].x + N[n.kids[1]].x) / 2; } else n.x = -196 + 98 * i++; }; groups.forEach(go); };
      const total = () => N.slice(5).reduce((s, n) => s + n.w, 0), full = () => N.length === 9; fig.press('me-r', (/** @type {string} */ v) => { if (v === 'undo') { if (pick >= 0) pick = -1; else if (N.length > 5) { N.pop(); N.forEach((n) => { if (n.up === N.length) n.up = -1; }); } } else begin(); change(); });
      function draw() {
        place(); fig.clear(); N.forEach((n) => n.kids.forEach((k, j) => { const c = N[k]; P.path([[n.x, n.y], [c.x, c.y]], { stroke: paint('mute'), 'stroke-width': 2 }); }));
        N.forEach((n, i) => { const free = n.up < 0, box = corners(n.x - 27, n.y - 16, 54, 32); P.path(box, { close: 1, stroke: paint(i === pick ? 'yellow' : i < 5 ? HUES[i] : 'mute'), 'stroke-width': i === pick ? 4 : 2, fill: free ? 'var(--panel2)' : 'var(--inset)' }); P.text([n.x, n.y], num(n.w / 10), THICK, 0, 5); if (free && !full()) P.tap(`n${i}`, `cell with ${n.w / 10}${i === pick ? ', chosen' : ''}`, i === pick, box, () => { if (pick < 0) pick = i; else if (pick === i) pick = -1; else { const [a, b] = N[pick].x < n.x ? [pick, i] : [i, pick], m = N.length; N.push({ w: N[a].w + N[b].w, x: 0, y: -88 + 46 * (m - 4), up: -1, kids: [a, b] }); N[a].up = m; N[b].up = m; pick = -1; } change(); }); });
        fig.write(290, 256, full() ? `average length: ${num(total() / 10)}` : `sum of the new numbers: ${num(total() / 10)}`, { ...THICK, ...mid('yellow') }); fig.write(290, 282, full() ? `the entropy is ${num(entropy(WEIGHTS.map((w) => w / 10)), 3)}` : pick < 0 ? 'tap a cell that is not joined yet' : 'tap a second cell', mid(full() ? 'green' : 'mute'));
      }
      const now = () => (full() ? `the average length is $${num(total() / 10)}$.` : 'the tree is not finished.');
      const goals = fig.goals({
        state: () => [N.length, total(), pick],
        targets: [
          { goal: 'Build a tree with the average length $2.2$.', setup: begin, check: () => (full() && total() === 22) || now(), hint: 'A letter that is joined early gets a long word. Which letters should have long words?', why: 'Always join the two smallest numbers. This is Huffman\'s algorithm, and the result is the best code.' },
          { goal: 'Build a tree with an average length of $3$ or more.', setup: begin, check: () => (full() && total() >= 30) || now(), hint: 'Do the opposite: join the largest numbers first.', why: 'Now the frequent letters lie deep in the tree and have the long words.' },
          { goal: 'Build a tree with an average length below $2.2$.', setup: begin, impossible: true, check: now, why: 'No code with one word for each letter is better than Huffman\'s. The entropy $2.122$ is a lower bound, but words have whole lengths, so we cannot always reach it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Repetition codes against the capacity.
  repeat: {
    height: 300,
    desc: 'The capacity 1 minus h(p) of a channel that flips each bit with the probability p, as a graph over p. A point shows the rate 1 over n of the code that repeats each bit n times. Points above the curve are out of reach for reliable codes.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.08, 0.54], [-0.06, 1.1]); let n = 1; const change = () => { goals.update(); draw(); }, b = fig.choice('re-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), s = fig.control('re-p', 10), out = fig.control('re-p-v'), p = () => +s.value / 100, cap = () => 1 - h2(p()), e = () => wrong(n, p()), above = () => 1 / n > cap() + 1e-9; s.addEventListener('input', change);
      function draw() {
        b(); out.textContent = `p = ${num(p())}`; fig.clear(); C.frame([0, 0.25, 0.5], [0, 0.5, 1]); under(C, [0, 0.25, 0.5], -0.06); const pts = Array.from({ length: 101 }, (_, i) => /** @type {Pt} */ ([i / 200, 1 - h2(i / 200)])); C.plane.path([...pts, /** @type {Pt} */ ([0, 0])].map(C.at), { close: 1, stroke: 'none', fill: wash('green', 14) }); C.line(pts, { stroke: paint('green'), 'stroke-width': 3 }); C.dot([p(), 1 / n], 8, paint(above() ? 'pink' : 'yellow'));
        const l = lines(fig, 312); l(46, `each bit is sent ${n === 1 ? 'once' : `${n} times`}`, BOLD); l(70, n === 1 ? 'rate: 1' : `rate: 1/${n} = ${num(1 / n, 3)}`, START); l(94, `capacity: ${num(cap(), 3)}`, bold('green')); l(134, 'after a majority vote:', START); l(158, `wrong with probability ${num(e(), 4)}`, bold('yellow')); l(198, above() ? 'rate above the capacity' : 'rate below the capacity', bold(above() ? 'pink' : 'green')); l(236, 'across: p, up: rate', mute);
      }
      const setup = () => { n = 1; s.value = 10; }, now = () => `the error probability is $${num(e(), 4)}$.`;
      const goals = fig.goals({
        state: () => [n, p()],
        targets: [
          { goal: '$p=0.1$: bring the error probability below $0.01$.', setup, check: () => (!near(p(), 0.1) ? 'choose $p=0.1$.' : e() < 0.01 || now()), hint: 'Repeat more often.', why: 'With $n=5$ the vote is wrong with probability $0.0086$. But we send only one bit of information with $5$ bits. The capacity is $0.531$, so there are much better codes.' },
          { goal: 'Find a channel and a repetition code with $n\\ge3$ whose rate is above the capacity.', setup, check: () => (n < 3 ? '$n$ is too small.' : above() || 'the rate is below the capacity.'), hint: 'The channel must be very noisy.', why: 'Such a code exists, but its errors cannot become rare. At rates above the capacity this is true for every code.' },
          { goal: '$p=\\frac12$: bring the error probability below $\\frac12$.', setup, impossible: true, check: () => (!near(p(), 0.5) ? 'choose $p=0.5$.' : now()), why: 'The output is a fair coin for each input, so it contains no information. The capacity is $0$, and no code helps.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Rate and distortion of a normal source.
  distortion: {
    height: 300,
    desc: 'The rate distortion function of a normal distribution with variance 1: the smallest number R of bits for each number, if the mean squared error may be D. The region on and above the curve is possible. A point (D, R) can be moved.',
    draw(fig) {
      const C = chart(fig, 150, 135, 250, 240, [-0.17, 1.25], [-0.15, 2.6]), f = (/** @type {number} */ D) => Math.max(0, -0.5 * Math.log2(D)); let z = /** @type {Pt} */ ([0.75, 1.5]); const ok = () => z[1] >= f(z[0]) - 1e-9, change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); C.frame([0, 0.5, 1], [0, 1, 2]); under(C, [0, 0.5, 1], -0.15); const pts = Array.from({ length: 121 }, (_, i) => 2 ** (-5.2 + (5.2 * i) / 120)).map((D) => /** @type {Pt} */ ([D, f(D)])); pts.push([1.25, 0]); C.plane.path([...pts, /** @type {Pt} */ ([1.25, 2.6])].map(C.at), { close: 1, stroke: 'none', fill: wash('green', 14) }); C.line(pts, { stroke: paint('green'), 'stroke-width': 3 });
        const back = (/** @type {Pt} */ w) => /** @type {Pt} */ ([0.54 + (w[0] / 125) * 0.71, 1.225 + (w[1] / 120) * 1.375]); const S = C.at(z); C.plane.drag('z', 'the point (D, R)', S, { step: 0.01, r: 9, color: ok() ? 'var(--yellow)' : 'var(--pink)', ok: () => true, say: () => `D = ${num(z[0], 4)}, R = ${num(z[1])}`, by: (/** @type {Pt} */ d) => C.at([Math.max(0.0625, Math.min(1.1875, z[0] + 0.0625 * d[0])), Math.max(0, Math.min(2.5, z[1] + 0.25 * d[1]))]) }, (/** @type {Pt} */ w) => { const u = back(w), v = /** @type {Pt} */ ([Math.max(0.0625, Math.min(1.1875, Math.round(16 * u[0]) / 16)), Math.max(0, Math.min(2.5, Math.round(4 * u[1]) / 4))]); if (v[0] !== z[0] || v[1] !== z[1]) { z = v; change(); } });
        const l = lines(fig, 312); l(46, `R = ${bits(z[1])} for each number`, BOLD); l(70, `mean squared error D = ${num(z[0], 4)}`, BOLD); l(112, `needed for this D: ${bits(f(z[0]), 3)}`, bold('green')); l(136, `best error for this R: ${num(4 ** -z[1], 4)}`, bold('green')); l(178, ok() ? 'possible' : 'not possible', bold(ok() ? 'green' : 'pink')); l(218, 'across: D, up: R', mute);
      }
      const setup = () => { z = [0.75, 1.5]; }, no = () => !ok() && 'this point is not possible.';
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'We have $1$ bit for each number. Find the possible point with the smallest error.', setup, check: () => (z[1] !== 1 ? 'the rate is not $1$.' : no() || near(z[0], 0.25) || 'a smaller error is possible.'), hint: 'Move along the line $R=1$ to the curve.', why: '$\\frac12\\log_2\\frac1D=1$ gives $D=\\frac14$. Each additional bit divides the error by $4$.' },
          { goal: 'Find a possible point without any bits.', setup, check: () => (z[1] ? 'the rate is not $0$.' : no() || true), hint: 'What is the error if we always answer with the mean?', why: 'The answer $0$ for each number has the mean squared error $1$, which is the variance. For this error we need no information.' },
          { goal: 'Find a possible point with $D\\le\\frac14$ and $R\\lt1$.', setup, impossible: true, check: () => no() || (z[0] > 0.25 ? '$D$ is too large.' : '$R$ is too large.'), why: 'For $D\\le\\frac14$ we need at least $\\frac12\\log_24=1$ bit. This holds for all methods, also for those that encode many numbers together.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Typical sequences.
  typical: {
    height: 300,
    desc: 'Sequences of n bits that are 1 with the probability 1/4. The curve shows the probability of each share of ones. The typical sequences, whose share of ones is near 1/4, are marked. With growing n almost all probability lies there.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.03, 1.03], [-0.04, 1.1]); let n = 10, eps = 0.1; const change = () => { goals.update(); draw(); }, b = fig.choice('ty-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), c = fig.choice('ty-e', () => eps, (/** @type {string} */ v) => { eps = +v; change(); }), T = () => typical(n, eps);
      function draw() {
        b(); c(); fig.clear(); C.frame([0, 0.25, 0.5, 0.75, 1], [0]); under(C, [0, 0.25, 0.5, 0.75, 1], -0.04); const { bars, on, prob, rate } = T(), top = Math.max(...bars), r = eps / Math.log2(3); C.plane.path([[0.25 - r, 0], [0.25 + r, 0], [0.25 + r, 1.1], [0.25 - r, 1.1]].map((z) => C.at([Math.max(0, z[0]), z[1]])), { close: 1, stroke: 'none', fill: wash('green', 16) });
        C.line(bars.map((y, k) => /** @type {Pt} */ ([k / n, y / top])), { stroke: paint('blue'), 'stroke-width': 2.5 }); if (n <= 50) bars.forEach((y, k) => C.dot([k / n, y / top], 4, paint(on[k] ? 'green' : 'blue')));
        const l = lines(fig, 312), some = on.some((x) => x), share = n * (rate - 1); l(46, 'entropy: 0.811 bits', BOLD); l(86, 'probability of the', START); l(108, `typical set: ${num(prob, 3)}`, bold('green')); l(148, 'it contains', START); l(170, some ? `2^{${num(n * rate, 1)}} of 2^{${n}} sequences` : 'no sequence', BOLD); l(210, some ? `share: ${share > -10 ? num(2 ** share, 4) : `2^{${num(share, 1)}}`}` : 'share: 0', bold('yellow')); l(246, 'across: the share of ones', mute);
      }
      const setup = () => { n = 10; eps = 0.1; }, now = () => `its probability is $${num(T().prob, 3)}$.`;
      const goals = fig.goals({
        state: () => [n, eps],
        targets: [
          { goal: '$\\varepsilon=0.1$: give the typical set a probability above $0.9$.', setup, check: () => (eps !== 0.1 ? 'choose $\\varepsilon=0.1$.' : T().prob > 0.9 || now()), hint: 'Use longer sequences.', why: 'By the law of large numbers the share of ones comes close to $\\frac14$.' },
          { goal: 'Find a typical set with a probability above $0.9$ that contains less than $\\frac1{1000}$ of all sequences.', setup, check: () => (T().prob <= 0.9 ? now() : n * (T().rate - 1) < -Math.log2(1000) || 'it contains more of them.'), hint: 'The share is about $2^{n(H-1)}$ with $H-1\\approx-0.19$.', why: 'Almost all sequences of $n$ bits have a share of ones near $\\frac12$. Our source almost never produces them.' },
          { goal: 'Make the most probable sequence $00\\dots0$ typical.', setup, impossible: true, check: () => 'the share of ones $0$ is not in the green strip.', why: 'It has the probability $(\\frac34)^n=2^{-0.415n}$, and a typical sequence has about $2^{-0.811n}$. The single most probable sequence is not typical. But there is only one of it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Fisher information of a coin.
  fisher: {
    height: 300,
    desc: 'For a coin with the parameter θ: the divergence D between the coin θ and a coin t, as a function of t. Near θ it looks like a parabola whose curvature is the Fisher information. The dashed curve is this parabola.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.15, 1], [-0.06, 1.05]); let n = 25; const change = () => { goals.update(); draw(); }, b = fig.choice('fi-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), s = fig.control('fi-t', 3), out = fig.control('fi-t-v'), t = () => +s.value / 10, J = () => fisher(t()), sd = () => 1 / Math.sqrt(n * J()); s.addEventListener('input', change);
      const D = (/** @type {number} */ x) => Math.LN2 * divergence([t(), 1 - t()], [x, 1 - x]), curve = (/** @type {(x: number) => number} */ f) => { const run = /** @type {Pt[]} */ ([]); for (let i = 1; i < 400; i++) { const y = f(i / 400); if (y <= 1.05) run.push([i / 400, y]); } return run; };
      function draw() {
        b(); out.textContent = `θ = ${num(t())}`; fig.clear(); C.frame([0, 0.5], [0, 0.5, 1]); under(C, [0, 0.5, 1], -0.06); const r = sd(); C.plane.path([[t() - r, 0], [t() + r, 0], [t() + r, 1.05], [t() - r, 1.05]].map((z) => C.at([Math.max(0, Math.min(1, z[0])), z[1]])), { close: 1, stroke: 'none', fill: wash('yellow', 16) });
        C.line(curve((x) => 0.5 * J() * (x - t()) ** 2), { stroke: paint('mute'), 'stroke-width': 2, 'stroke-dasharray': '5 4' }); C.line(curve(D), { stroke: paint('blue'), 'stroke-width': 3 }); C.dot([t(), 0], 6, paint('yellow'));
        const l = lines(fig, 312); l(46, `θ = ${num(t())}`, bold('yellow')); l(70, `Fisher information: ${num(J())}`, BOLD); l(110, `${n} throws: ${num(n * J(), 1)}`, START); l(150, 'an unbiased estimate has', START); l(172, 'a standard deviation of', START); l(196, `at least ${num(sd(), 4)}, the strip`, bold('yellow')); l(236, 'across: t, up: D(θ ‖ t)', mute);
      }
      const setup = () => { n = 25; s.value = 3; };
      const goals = fig.goals({
        state: () => [n, t()],
        targets: [
          { goal: 'Find the coin with the smallest Fisher information.', setup, check: () => near(t(), 0.5) || `it is $${num(J())}$, and a smaller value exists.`, hint: 'For which coin is the blue curve flattest?', why: '$I(\\theta)=\\frac1{\\theta(1-\\theta)}$ has the minimum $4$ at $\\theta=\\frac12$. There a small change of $\\theta$ is hardest to notice.' },
          { goal: 'Bring the bound for the standard deviation to $0.03$ or less.', setup, check: () => sd() <= 0.03 + 1e-9 || `the bound is $${num(sd(), 4)}$.`, hint: 'More throws help.', why: 'The bound is $\\sqrt{\\theta(1-\\theta)/n}$. For half of the error we need four times as many throws.' },
          { goal: '$n=25$: find a coin for which the bound is above $0.1$.', setup, impossible: true, check: () => (n !== 25 ? 'choose $n=25$.' : `the bound is $${num(sd(), 4)}$.`), why: 'The bound is $\\frac15\\sqrt{\\theta(1-\\theta)}\\le\\frac15\\cdot\\frac12$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
