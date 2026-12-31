// ABOUTME: The figures of the mathematical biology page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/life-planes.mjs for the live figures.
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

/** Random numbers in [0, 1), always the same for one seed. @param {number} seed */
export function dice(seed) { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** The number of copies of a gene in 100 generations: each of the N children takes its gene from a parent chosen by chance. @param {number} N @param {number} k @param {number} seed */
export function drift(N, k, seed) { const r = dice(seed), out = [k]; for (let g = 0; g < 100; g++) { const p = out[g] / N; let c = 0; for (let i = 0; i < N; i++) if (r() < p) c++; out.push(c); } return out; }
/** The chance that k copies with the fitness r win in a Moran process with N genes. @param {number} r @param {number} k @param {number} N */
export const winMoran = (r, k, N) => (Math.abs(r - 1) < 1e-12 ? k / N : (1 - r ** -k) / (1 - r ** -N));
/** The formula of Kimura for the chance to win from the share p. @param {number} a is N times the advantage @param {number} p */
export const winLimit = (a, p) => (Math.abs(a) < 1e-12 ? p : (1 - Math.exp(-2 * a * p)) / (1 - Math.exp(-2 * a)));
/** The exact chances to win from 0, 1, …, N copies in the model of Wright and Fisher with the advantage s, from the linear equations u(k) = Σ P(k, j) u(j). @param {number} N @param {number} s @returns {number[]} */
export function winExact(N, s) {
  const L = [0]; for (let i = 1; i <= N; i++) L[i] = L[i - 1] + Math.log(i); const n = N - 1, M = [];
  for (let k = 1; k < N; k++) { const p = (k * (1 + s)) / (N + s * k), row = []; for (let j = 0; j <= N; j++) row.push(Math.exp(L[N] - L[j] - L[N - j] + j * Math.log(p) + (N - j) * Math.log(1 - p))); M.push([...row.slice(1, N).map((x, j) => (j === k - 1 ? 1 : 0) - x), row[N]]); }
  for (let i = 0; i < n; i++) { let m = i; for (let r = i; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[m][i])) m = r; [M[i], M[m]] = [M[m], M[i]]; for (let r = i + 1; r < n; r++) { const f = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]; } }
  const u = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let v = M[i][n]; for (let c = i + 1; c < n; c++) v -= M[i][c] * u[c]; u[i] = v / M[i][i]; } return [0, ...u, 1];
}
/** A random family tree of n genes, going back in time (unit: N generations). Each knot has a height, its children and a place across. @param {number} n @param {number} seed */
export function family(n, seed) {
  const r = dice(seed * 100 + n); /** @typedef {{ h: number, x: number, kids: Knot[] }} Knot */ /** @type {Knot[]} */ let live = Array.from({ length: n }, () => ({ h: 0, x: 0, kids: [] })); let h = 0, last = 0;
  while (live.length > 1) { const k = live.length; last = -Math.log(1 - r()) / ((k * (k - 1)) / 2); h += last; const i = Math.floor(r() * k), a = live[i]; live = live.filter((_, j) => j !== i); const j = Math.floor(r() * live.length), b = live[j]; live = live.filter((_, m) => m !== j); live.push({ h, x: 0, kids: [a, b] }); }
  let c = 0; const place = (/** @type {Knot} */ z) => { if (!z.kids.length) z.x = c++; else { z.kids.forEach(place); z.x = (z.kids[0].x + z.kids[1].x) / 2; } }; place(live[0]); return { root: live[0], height: h, last };
}
/** Predators y and prey x with x′ = x(1 − ex − y) and y′ = y(x − 1), by steps of 0.01. @param {number} e @param {Pt} z @param {number} time @param {boolean} [once] stop when the path is back */
export function hunt(e, z, time, once = false) {
  const f = (/** @type {number} */ x, /** @type {number} */ y) => [x * (1 - e * x - y), y * (x - 1)], h = 0.01, out = [z]; let [x, y] = z, turn = 0;
  for (let i = 1; i <= time / h; i++) { const [a, b] = f(x, y), [c, d] = f(x + (h / 2) * a, y + (h / 2) * b), [p, q] = f(x + (h / 2) * c, y + (h / 2) * d), [u, v] = f(x + h * p, y + h * q), X = x + (h / 6) * (a + 2 * c + 2 * p + u), Y = y + (h / 6) * (b + 2 * d + 2 * q + v); turn += Math.atan2((x - 1) * (Y - 1) - (y - 1) * (X - 1), (x - 1) * (X - 1) + (y - 1) * (Y - 1)); [x, y] = [X, Y]; if (i % 5 === 0) out.push([x, y]); if (once && turn >= 2 * Math.PI) return { path: [...out, /** @type {Pt} */ ([x, y])], time: i * h }; }
  return { path: out, time };
}
/** Rock, paper, scissors: a win gives v and a loss −1, and each share grows by its advantage over the mean. @param {number} v @param {number[]} p @param {number} time */
export function play(v, p, time) {
  const f = (/** @type {number[]} */ [a, b, c]) => { const g = [v * c - b, v * a - c, v * b - a], m = a * g[0] + b * g[1] + c * g[2]; return [a * (g[0] - m), b * (g[1] - m), c * (g[2] - m)]; }, h = 0.05, out = [p], go = (/** @type {number[]} */ q, /** @type {number[]} */ d, /** @type {number} */ k) => q.map((x, i) => x + k * d[i]);
  for (let i = 1; i <= time / h; i++) { const q = out[i - 1], a = f(q), b = f(go(q, a, h / 2)), c = f(go(q, b, h / 2)), d = f(go(q, c, h)); out.push(q.map((x, j) => x + (h / 6) * (a[j] + 2 * b[j] + 2 * c[j] + d[j]))); } return out;
}
/** The share of a harmful gene in the next generation: first selection with the loss s, then mutation with the chance u. @param {number} q @param {number} s @param {number} u */
export const nextShare = (q, s, u) => 1 - ((1 - q) * (1 - u)) / (1 - s * q);

const D3 = { w: 250, h: 240 };
/** The marks 0.5 and 1 of the y axis, far enough from the axis for a point on it. @param {any} C @param {number} b the right end */
const shares = (C, b) => { for (const y of [0.5, 1]) { C.line([[0, y], [b, y]], pen('line', 1)); C.text([0, y], num(y), small, -24, 5); } };
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // Chance alone.
  drift: {
    height: 300,
    desc: 'The share of a gene in twelve populations over 100 generations. All start with the same share, and there is no advantage. In small populations the gene soon has the share 0 or 1 and stays there.',
    draw(fig) {
      const NS = [10, 20, 50, 100, 200], D = { xs: /** @type {Pt} */ ([-17, 104]), ys: /** @type {Pt} */ ([-0.04, 1.04]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let p = 0.5, seed = 1; const change = () => { goals.update(); draw(); }, s = slider(fig, 'dr-n', 3, (v) => `N = ${NS[v]}`, change), N = () => NS[s.get()], all = () => Array.from({ length: 12 }, (_, i) => drift(N(), Math.round(p * N()), seed * 50 + i)), end = (/** @type {number} */ v) => all().filter((w) => w[100] === v).length; fig.press('dr-go', () => { seed = (seed % 40) + 1; change(); });
      function draw() {
        s.show(); fig.clear(); C.frame([0, 50, 100], [0]); shares(C, 104); under(C, [0, 50, 100], -0.04); const n = N(); let het = 0; for (const w of all()) { const e = w[100]; het += (2 * e * (n - e)) / (n * n * 12); C.line(w.map((x, i) => [i, x / n]), pen(e === n ? 'yellow' : e === 0 ? 'pink' : 'blue', 1.5)); } handle(C, D, 'p', 'the share at the start', [0, p], { sy: 0.1, y: [0, 1], say: () => `share ${num(p)}` }, (z) => { p = +z[1].toFixed(1); change(); });
        const l = lines(fig, 312), won = end(n), lost = end(0); l(46, `12 populations, ${n} genes each`, BOLD); l(70, `share at the start: ${num(p)}`, START); l(104, `all genes are A: ${won}`, bold('yellow')); l(128, `A is lost: ${lost}`, bold('pink')); l(152, `not decided: ${12 - won - lost}`, bold('blue')); l(186, `variety at the end: ${num(het, 3)}`, START); l(212, `at the start: ${num(2 * p * (1 - p), 3)}`, START); l(236, 'across: the generations', mute);
      }
      const setup = () => { p = 0.5; seed = 1; s.set(3); };
      const goals = fig.goals({
        state: () => [N(), p, seed],
        targets: [
          { goal: 'Start with a share between $0.1$ and $0.9$, and find a case in which all twelve populations are decided after $100$ generations.', setup, check: () => (p <= 0 || p >= 1 ? 'with this start nothing is left to decide.' : end(0) + end(N()) === 12 || `$${12 - end(0) - end(N())}$ ${12 - end(0) - end(N()) === 1 ? 'is' : 'are'} not decided.`), hint: 'In which populations does chance have more power, small or large ones?', why: 'In a small population the share jumps a lot. A few unlucky generations are enough to lose a gene forever.' },
          { goal: 'Take $N=10$ and a share below $1$ at the start, and find a case in which A wins in nine or more of the twelve populations.', setup, check: () => (N() !== 10 ? 'take $N=10$.' : p >= 1 ? 'with this start A has already won.' : end(10) >= 9 || `A wins in $${end(10)}$.`), hint: 'The chance to win is the share at the start.', why: 'A gene without any advantage wins with a chance equal to its share. With the share $0.8$ we expect $9.6$ of twelve.' },
          { goal: 'Start with the share $0$, and find a population that has the gene A in the end.', setup, impossible: true, check: () => (p !== 0 ? 'set the share at the start to $0$.' : 'A is in no population.'), why: 'Each child copies a parent. If no parent has A, no child has it. Only a mutation could bring it back.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The chance to win.
  moran: {
    height: 300,
    desc: 'The chance that a gene takes over the whole population, for each number of copies at the start. The dashed line is the case without an advantage. An advantage lifts the curve, a disadvantage lowers it, and more so in a large population.',
    draw(fig) {
      const NS = [10, 20, 50, 100], RS = [0.8, 0.9, 0.95, 1, 1.05, 1.1, 1.2, 1.5, 2], D = { xs: /** @type {Pt} */ ([-0.16, 1.05]), ys: /** @type {Pt} */ ([-0.05, 1.05]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 1; const change = () => { k = Math.min(k, N() - 1); goals.update(); draw(); }, s = slider(fig, 'mo-n', 1, (v) => `N = ${NS[v]}`, () => change()), t = slider(fig, 'mo-r', 5, (v) => `r = ${num(RS[v])}`, () => change()), N = () => NS[s.get()], r = () => RS[t.get()], win = () => winMoran(r(), k, N());
      function draw() {
        s.show(); t.show(); fig.clear(); C.frame([0, 0.5, 1], [0]); shares(C, 1.05); under(C, [0, 0.5, 1], -0.05); const n = N(); C.line([[0, 0], [1, 1]], pen('mute', 2, '6 4')); C.line(Array.from({ length: n + 1 }, (_, i) => /** @type {Pt} */ ([i / n, winMoran(r(), i, n)])), pen('blue', 3)); C.line([[k / n, 0], [k / n, win()]], pen('yellow', 2)); C.dot([k / n, win()], 5, paint('yellow')); handle(C, D, 'k', 'the number of copies', [k / n, 0], { sx: 1 / n, x: [1 / n, 1 - 1 / n], say: () => `${k} of ${n} copies` }, (z) => { k = Math.round(z[0] * n); change(); });
        const l = lines(fig, 312); l(46, `${k} of ${n} genes ${k === 1 ? 'is' : 'are'} A`, BOLD); l(70, r() === 1 ? 'A has no advantage' : `A has the fitness ${num(r())}`, START); l(104, `chance to win: ${num(win(), win() < 0.01 ? 5 : 3)}`, bold('blue')); l(128, `without advantage: ${num(k / n, 3)}`, START); l(212, 'dashed: no advantage', mute); l(236, 'across: the share at the start', mute);
      }
      const setup = () => { k = 1; s.set(1); t.set(5); };
      const goals = fig.goals({
        state: () => [k, N(), r()],
        targets: [
          { goal: 'Start with one copy, and give it a chance of at least $0.4$ to win.', setup, check: () => (k !== 1 ? 'start with one copy.' : win() >= 0.4 || `the chance is $${num(win(), 3)}$.`), hint: 'How large must the advantage be?', why: 'Even if A has twice as many children as the others, it is lost in half of the cases. Even good new genes often die in the first few steps.' },
          { goal: 'Take $r=0.95$. A is harmful, but one copy should win with at least half of the chance that it has without a disadvantage.', setup: () => { k = 1; s.set(2); t.set(2); }, check: () => (r() !== 0.95 ? 'take $r=0.95$.' : k !== 1 ? 'start with one copy.' : win() >= 0.5 / N() || `the chance is $${num(win(), 4)}$, and half of $\\frac1{${N()}}$ is $${num(0.5 / N(), 4)}$.`), hint: 'In which populations is chance stronger than selection?', why: 'In a small population chance hides a small disadvantage. In a large one the same disadvantage decides almost everything.' },
          { goal: 'Take $r=1.1$ and one copy, and push its chance below $0.09$.', setup, impossible: true, check: () => (r() !== 1.1 ? 'take $r=1.1$.' : k !== 1 ? 'start with one copy.' : `the chance is $${num(win(), 4)}$.`), why: 'The chance falls when the population grows, but it stays above $1-\\frac1{1.1}\\approx0.0909$, as we show below. A good new gene has a chance in every population, however large.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One number decides.
  limit: {
    height: 300,
    desc: 'The exact chance to win in the model of Wright and Fisher with an advantage s, as dots, and the formula of Kimura, as a curve. The formula knows only the product of N and s, and still the dots lie almost on the curve.',
    draw(fig) {
      const NS = [10, 20, 40, 80], SS = [-0.1, -0.05, -0.02, 0, 0.02, 0.05, 0.1, 0.2], D = { xs: /** @type {Pt} */ ([-0.16, 1.05]), ys: /** @type {Pt} */ ([-0.05, 1.05]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let p = 0.5; const change = () => { goals.update(); draw(); }, n = slider(fig, 'li-n', 0, (v) => `N = ${NS[v]}`, change), t = slider(fig, 'li-s', 7, (v) => `s = ${num(SS[v])}`, change), N = () => NS[n.get()], s = () => SS[t.get()], a = () => +(N() * s()).toFixed(6); /** @type {Record<string, number[]>} */ const kept = {}; const exact = () => (kept[`${N()} ${s()}`] ??= winExact(N(), s())), now = () => exact()[Math.round(p * N())];
      function draw() {
        n.show(); t.show(); fig.clear(); C.frame([0, 0.5, 1], [0]); shares(C, 1.05); under(C, [0, 0.5, 1], -0.05); C.line(span(0, 1, 120).map((x) => [x, winLimit(a(), x)]), pen('blue', 3)); const u = exact(), m = N(); u.forEach((y, i) => { if (m <= 20 || i % (m / 20) === 0) C.dot([i / m, y], 3.5, paint('ink')); }); C.line([[p, 0], [p, now()]], pen('yellow', 2)); handle(C, D, 'p', 'the share at the start', [p, 0], { sx: 0.1, x: [0.1, 0.9], say: () => `share ${num(p)}` }, (z) => { p = +z[0].toFixed(1); change(); });
        const l = lines(fig, 312); l(46, `Ns = ${num(a())}`, BOLD); l(80, `share at the start: ${num(p)}`, bold('yellow')); l(114, `exact chance: ${num(now(), 4)}`, START); l(138, `formula: ${num(winLimit(a(), p), 4)}`, bold('blue')); l(188, 'dots: exact, blue: formula', mute); l(212, 'across: the share at the start', mute); l(236, 'up: the chance to win', mute);
      }
      const setup = () => { p = 0.5; n.set(0); t.set(7); };
      const goals = fig.goals({
        state: () => [N(), s(), p],
        targets: [
          { goal: 'Now $N=10$ and $s=0.2$. Find a population of another size with the same blue curve.', setup, check: () => (N() === 10 ? 'take another size $N$.' : near(a(), 2) || `the curve is different: $Ns=${num(a())}$ and not $2$.`), hint: 'The formula knows only the product $Ns$.', why: 'With $N=20$, $s=0.1$ or $N=40$, $s=0.05$ we have $Ns=2$ again. A small advantage in a large population is as good as a large one in a small population.' },
          { goal: 'Start with the share $\\frac12$, and win with a chance of more than $0.99$.', setup, check: () => (!near(p, 0.5) ? 'start with the share $0.5$.' : now() > 0.99 || `the chance is $${num(now(), 4)}$.`), hint: 'Make $Ns$ large.', why: 'With the share $\\frac12$ the formula becomes $\\frac1{1+e^{-Ns}}$, as we show below. This is above $0.99$ if $Ns\\gt4.6$.' },
          { goal: 'Start with the share $\\frac12$ and a disadvantage ($s\\lt0$), and win with a chance of more than $\\frac12$.', setup, impossible: true, check: () => (!near(p, 0.5) ? 'start with the share $0.5$.' : s() >= 0 ? 'take $s\\lt0$.' : `the chance is $${num(now(), 4)}$.`), why: 'A disadvantage lowers the chance in every population. In a small one it lowers it only a little.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Family trees.
  tree: {
    height: 300,
    desc: 'The family tree of a sample of n genes, going back in time from the bottom to the top. The lines meet by chance, two at a time. Most meet soon, and the last two often need more than half of the whole time.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.06, 1.06], [-0.2, 6.2]); let seed = 28; const change = () => { goals.update(); draw(); }, s = slider(fig, 'tr-n', 9, (v) => `n = ${v}`, change), n = () => s.get(), F = () => family(n(), seed); fig.press('tr-go', () => { seed = (seed % 40) + 1; change(); });
      function draw() {
        s.show(); fig.clear(); C.frame([], [0, 2, 4, 6]); const f = F(), X = (/** @type {number} */ x) => x / (n() - 1), go = (/** @type {any} */ z) => { if (!z.kids.length) { C.dot([X(z.x), 0], 4, paint('blue')); return; } const c = z === f.root ? 'yellow' : 'blue'; C.line([[X(z.kids[0].x), z.h], [X(z.kids[1].x), z.h]], pen(c, 2)); for (const k of z.kids) { C.line([[X(k.x), k.h], [X(k.x), z.h]], pen(c, 2)); go(k); } }; go(f.root);
        const l = lines(fig, 312); l(46, `${n()} genes of today`, BOLD); l(80, `height of this tree: ${num(f.height)}`, bold('blue')); l(104, `mean height: ${num(2 * (1 - 1 / n()), 3)}`, START); l(138, 'the last two lines are alone for', START); l(160, `${num(f.last)}, that is ${num((100 * f.last) / f.height, 0)} %`, bold('yellow')); l(212, 'up: back in time', mute); l(236, 'unit: N generations', mute);
      }
      const setup = () => { seed = 28; s.set(9); };
      const goals = fig.goals({
        state: () => [n(), seed],
        targets: [
          { goal: 'Find a tree with a height above $3$.', setup, check: () => F().height > 3 || `it is $${num(F().height)}$.`, hint: 'Take several new trees.', why: 'The mean is below $2$, but single trees differ a lot. The height is decided mostly by the last two lines.' },
          { goal: 'Take $n=20$, and find a tree in which the last two lines are alone for more than $70\\,\\%$ of the height.', setup, check: () => (n() !== 20 ? 'take $n=20$.' : F().last / F().height > 0.7 || `it is $${num((100 * F().last) / F().height, 0)}\\,\\%$.`), hint: 'Take several new trees.', why: 'With $20$ lines there are $190$ pairs that can meet, so the first meetings come very fast. With two lines there is only one pair.' },
          { goal: 'Find a number $n$ for which the <em>mean</em> height is at least $2$.', setup, impossible: true, check: () => `for $n=${n()}$ it is $${num(2 * (1 - 1 / n()), 3)}$.`, why: 'The mean is $2\\bigl(1-\\frac1n\\bigr)\\lt2$ for all $n$. If you add more people to the sample, their lines soon meet the tree that is already there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Predators and prey.
  web: {
    height: 300,
    desc: 'The plane of prey and predators with the two lines on which one of the numbers does not change. The lines cut the plane into four parts with four directions. The reader predicts the direction at a point and then sees the path, which is a closed curve.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.45, 4.65]), ys: /** @type {Pt} */ ([-0.15, 4.65]), w: 240, h: 240 }, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys); let z = /** @type {Pt} */ ([0.5, 1.5]), gx = '', gy = '', seen = false; const change = (/** @type {boolean} */ s) => { seen = s; goals.update(); draw(); }, a = fig.choice('we-x', () => gx, (/** @type {string} */ v) => { gx = v; change(false); }), b = fig.choice('we-y', () => gy, (/** @type {string} */ v) => { gy = v; change(false); }); fig.press('we-go', () => change(true));
      const flat = () => near(z[0], 1) || near(z[1], 1), right = () => !flat() && gx === (z[1] < 1 ? 'up' : 'down') && gy === (z[0] > 1 ? 'up' : 'down'), P = () => hunt(0, z, 20, true), shown = () => seen && (flat() || (gx && gy)), ask = () => (flat() ? 'here one number stands still for a moment: move the point.' : !gx || !gy ? 'choose a direction for both.' : !seen ? 'let them live.' : right() ? '' : 'your prediction is wrong here.');
      function draw() {
        a(); b(); fig.clear(); C.frame([0, 1, 2, 3, 4], [0]); for (const y of [1, 2, 3, 4]) { C.line([[0, y], [4.65, y]], pen('line', 1)); C.text([0, y], num(y), small, -11, 5); } under(C, [0, 1, 2, 3, 4], -0.15); C.line([[1, 0], [1, 4.65]], pen('green', 2, '6 4')); C.line([[0, 1], [4.65, 1]], pen('pink', 2, '6 4')); if (shown() && !(near(z[0], 1) && near(z[1], 1))) C.line(P().path, pen('blue', 3)); handle(C, D, 'z', 'the start', z, { sx: 0.1, sy: 0.1, x: [0.2, 3], y: [0.2, 3], say: () => `prey ${num(z[0])}, predators ${num(z[1])}` }, (q) => { z = [+q[0].toFixed(1), +q[1].toFixed(1)]; change(false); });
        const l = lines(fig, 312), rest = near(z[0], 1) && near(z[1], 1); l(46, `prey ${num(z[0])}, predators ${num(z[1])}`, BOLD); if (seen) { l(80, rest ? 'nothing changes' : flat() ? 'first one number stands still' : !gx || !gy ? 'choose both directions first' : right() ? 'your prediction is right' : 'your prediction is wrong', bold(right() ? 'yellow' : rest || flat() ? 'blue' : 'pink')); if (!rest && shown()) l(104, `the path is back after ${num(P().time)}`, bold('blue')); } else l(80, 'first predict, then look', START); l(164, 'green: predators stand still', bold('green')); l(188, 'pink: prey stands still', bold('pink')); l(236, 'across: prey, up: predators', mute);
      }
      const setup = () => { z = [0.5, 1.5]; gx = ''; gy = ''; seen = false; };
      const goals = fig.goals({
        state: () => [z, gx, gy, seen],
        targets: [
          { goal: 'Find a start from which both numbers grow. Predict it, then let them live.', setup, check: () => ask() || (gx === 'up' && gy === 'up') || 'right, but here not both grow.', hint: 'Prey grows if there are few predators. Predators grow if there is much prey.', why: 'This is the part with much prey ($x\\gt1$) and few predators ($y\\lt1$).' },
          { goal: 'Find a start from which both numbers fall. Predict it, then let them live.', setup, check: () => ask() || (gx === 'down' && gy === 'down') || 'right, but here not both fall.', hint: 'There must be too many predators and too little prey.', why: 'This is the part with $x\\lt1$ and $y\\gt1$. The predators have eaten too much, and now they starve.' },
          { goal: 'Find a start, not the point $(1,1)$, from which the path never comes back.', setup, impossible: true, check: () => (near(z[0], 1) && near(z[1], 1) ? 'at $(1,1)$ nothing moves.' : !flat() && (!gx || !gy) ? 'choose a direction for both.' : !seen ? 'let them live.' : `it is back after the time $${num(P().time)}$.`), why: 'The number $x-\\ln x+y-\\ln y$ never changes along a path. The curves on which it is constant are closed.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A limit for the prey.
  crowd: {
    height: 300,
    desc: 'Predators and prey if the prey also hinders itself. The closed curves are gone: every path now goes to a point. If the hindrance is strong, the predators die out.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.45, 4.65]), ys: /** @type {Pt} */ ([-0.15, 4.65]), w: 240, h: 240 }, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys); let z = /** @type {Pt} */ ([2, 2]); const change = () => { goals.update(); draw(); }, s = slider(fig, 'cr-e', 0, (v) => `e = ${num(v / 10)}`, change), e = () => s.get() / 10, end = () => (e() >= 1 ? /** @type {Pt} */ ([1 / e(), 0]) : /** @type {Pt} */ ([1, 1 - e()]));
      function draw() {
        s.show(); fig.clear(); C.frame([0, 1, 2, 3, 4], [0]); for (const y of [1, 2, 3, 4]) { C.line([[0, y], [4.65, y]], pen('line', 1)); C.text([0, y], num(y), small, -11, 5); } under(C, [0, 1, 2, 3, 4], -0.15); C.line([[1, 0], [1, 4.65]], pen('green', 2, '6 4')); C.line(e() ? [[0, 1], [Math.min(4.65, 1 / e()), Math.max(0, 1 - 4.65 * e())]] : [[0, 1], [4.65, 1]], pen('pink', 2, '6 4')); const P = hunt(e(), z, 60).path; C.line(P, pen('blue', 2.5)); C.dot(end(), 7, paint('ink')); C.dot(end(), 5.5, paint('violet')); handle(C, D, 'z', 'the start', z, { sx: 0.1, sy: 0.1, x: [0.2, 3], y: [0.2, 3], say: () => `prey ${num(z[0])}, predators ${num(z[1])}` }, (q) => { z = [+q[0].toFixed(1), +q[1].toFixed(1)]; change(); });
        const l = lines(fig, 312), w = P[P.length - 1]; l(46, e() ? `the prey hinders itself: e = ${num(e())}` : 'the prey does not hinder itself', BOLD); l(80, 'after the time 60:', START); l(102, `prey ${num(w[0])}, predators ${num(w[1])}`, bold('blue')); l(136, 'the point of rest:', START); l(158, `prey ${num(end()[0])}, predators ${num(end()[1])}`, bold('violet')); l(212, 'dashed: one number stands still', mute); l(236, 'across: prey, up: predators', mute);
      }
      const setup = () => { z = [2, 2]; s.set(0); };
      const goals = fig.goals({
        state: () => [e(), z],
        targets: [
          { goal: 'Make the path end at the point with $0.7$ predators.', setup, check: () => near(e(), 0.3) || (e() === 0 ? 'the path never ends.' : `it goes to $${num(end()[1])}$ predators.`), hint: 'The point of rest is where the two dashed lines meet.', why: 'With $x=1$ the first equation says $1-e-y=0$, so $y=1-e$. The number of prey at rest is $1$ as long as $e\\lt1$.' },
          { goal: 'Make the predators die out in the long run.', setup, check: () => e() >= 1 || (e() === 0 ? 'they come back again and again.' : `$${num(end()[1])}$ predators remain.`), hint: 'Predators need more than $1$ prey to grow. How much prey is there without predators?', why: 'Without predators the prey goes to $\\frac1e$. If this is not more than $1$, the predators cannot live on it.' },
          { goal: 'Take $e=0.1$, and find a start from which the swings never get smaller.', setup, impossible: true, check: () => (!near(e(), 0.1) ? 'take $e=0.1$.' : near(z[0], 1) && near(z[1], 0.9) ? 'at this point there are no swings at all.' : 'the path goes to $(1,0.9)$.'), why: 'Even a small hindrance destroys all closed curves. So the pure model of predators and prey is a borderline case.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Rock, paper, scissors.
  game: {
    height: 300,
    desc: 'The shares of three ways of playing rock, paper, scissors as a point in a triangle. If a win counts more than a loss, all three shares become equal. If it counts less, the path runs towards the edge. If they count the same, the path is closed.',
    draw(fig) {
      const VS = [0.5, 0.75, 1, 1.5, 2, 3], H = Math.sqrt(3), D = { xs: /** @type {Pt} */ ([-1.15, 1.15]), ys: /** @type {Pt} */ ([-0.24, 1.968]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([p[1] - p[0], H * p[2]]), back = (/** @type {Pt} */ z) => { const c = z[1] / H; return [(1 - c - z[0]) / 2, (1 - c + z[0]) / 2, c]; }; let p = [0.5, 0.3, 0.2]; const change = () => { goals.update(); draw(); }, s = slider(fig, 'ga-v', 3, (v) => `v = ${num(VS[v])}`, change), v = () => VS[s.get()], run = () => play(v(), p, 100);
      function draw() {
        s.show(); fig.clear(); C.frame([], []); C.line([[-1, 0], [1, 0], [0, H], [-1, 0]], pen('mute', 2)); C.text([-1, 0], 'rock', small, 12, 18); C.text([1, 0], 'paper', small, -12, 18); C.text([0, H], 'scissors', small, 0, -10); C.dot(at([1 / 3, 1 / 3, 1 / 3]), 4, paint('violet')); const R = run(), w = R[R.length - 1]; C.line(R.map(at), pen('blue', 2)); handle(C, D, 'p', 'the start', at(p), { sx: 0.05, sy: 0.05, x: [-1, 1], y: [0, H], say: () => `rock ${num(p[0])}, paper ${num(p[1])}, scissors ${num(p[2])}` }, (z) => { const q = back(z); if (Math.min(...q) >= 0.04) { p = q; change(); } });
        const l = lines(fig, 312); l(46, `a win gives ${num(v())}, a loss −1`, BOLD); l(80, 'shares at the start:', START); l(102, p.map((x) => num(x)).join(', '), bold('yellow')); l(136, 'shares after the time 100:', START); l(158, w.map((x) => num(x, 3)).join(', '), bold('blue')); l(192, `smallest share on the way: ${num(Math.min(...R.flat()), 3)}`, START); l(236, 'order: rock, paper, scissors', mute);
      }
      const setup = () => { p = [0.5, 0.3, 0.2]; s.set(2); };
      const goals = fig.goals({
        state: () => [v(), p],
        targets: [
          { goal: 'Choose $v$ so that all three shares become equal in the end.', setup, check: () => (Math.max(...p) - Math.min(...p) < 0.03 ? 'start farther from the middle.' : v() > 1 || (v() === 1 ? 'the path is closed.' : 'the path runs towards the edge.')), hint: 'What if a win counts more than a loss?', why: 'For $v\\gt1$ it pays to be rare. This protects each of the three.' },
          { goal: 'Choose $v$ so that the path swings farther and farther out, and some share falls below $0.01$.', setup, check: () => (v() >= 1 ? 'the path does not swing outwards.' : Math.min(...run().flat()) < 0.01 || `the smallest share is $${num(Math.min(...run().flat()), 3)}$.`), hint: 'What if a win counts less than a loss?', why: 'For $v\\lt1$ the path swings closer and closer to the edge. In a real, finite population one of the three soon dies out, and then its victim wins everything.' },
          { goal: 'Take $v=1$, and find a start inside the triangle from which one share goes to $0$.', setup, impossible: true, check: () => (v() !== 1 ? 'take $v=1$.' : `the smallest share on the way is $${num(Math.min(...run().flat()), 3)}$.`), why: 'For $v=1$ the product of the three shares never changes. It is not $0$ at the start, so no share can go to $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Mutation against selection.
  load: {
    height: 300,
    desc: 'The share of a harmful gene over 200 generations. Mutation makes it again and again, selection removes it. From every start the share goes to the mutation rate divided by the disadvantage.',
    draw(fig) {
      const SS = [0.02, 0.05, 0.1, 0.2, 0.5, 1], US = [0.005, 0.01, 0.02, 0.05], D = { xs: /** @type {Pt} */ ([-34, 208]), ys: /** @type {Pt} */ ([-0.04, 1.04]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let q = 0.5; const change = () => { goals.update(); draw(); }, a = slider(fig, 'lo-s', 1, (v) => `s = ${num(SS[v])}`, change), b = slider(fig, 'lo-u', 1, (v) => `u = ${num(US[v], 3)}`, change), s = () => SS[a.get()], u = () => US[b.get()], rest = () => Math.min(1, u() / s());
      function draw() {
        a.show(); b.show(); fig.clear(); C.frame([0, 100, 200], [0]); shares(C, 208); under(C, [0, 100, 200], -0.04); const path = [q]; for (let i = 0; i < 200; i++) path.push(nextShare(path[i], s(), u())); C.line([[0, rest()], [200, rest()]], pen('violet', 2, '6 4')); C.line(path.map((x, i) => [i, x]), pen('blue', 3)); handle(C, D, 'q', 'the share at the start', [0, q], { sy: 0.1, y: [0, 0.9], say: () => `share ${num(q)}` }, (z) => { q = +z[1].toFixed(1); change(); });
        const l = lines(fig, 312); l(46, `share at the start: ${num(q)}`, bold('yellow')); l(80, `after 200 generations: ${num(path[200], 3)}`, bold('blue')); l(104, `share at rest: ${num(rest(), 3)}`, bold('violet')); l(138, 'loss of the mean fitness', START); l(160, `at rest: ${num(s() * rest(), 3)}`, BOLD); l(212, 'across: the generations', mute); l(236, 'up: the share of the harmful gene', mute);
      }
      const setup = () => { q = 0.5; a.set(1); b.set(1); };
      const goals = fig.goals({
        state: () => [s(), u(), q],
        targets: [
          { goal: 'Make the share at rest $0.1$.', setup, check: () => near(rest(), 0.1) || `it is $${num(rest(), 3)}$.`, hint: 'Divide $u$ by $s$.', why: 'At rest the share is $\\frac us$. A gene that is twice as harmful is half as frequent.' },
          { goal: 'Let the harmful gene take over the whole population.', setup, check: () => near(rest(), 1) || `at rest its share is $${num(rest(), 3)}$.`, hint: 'Mutation must be faster than selection.', why: 'If $u\\ge s$, good genes are destroyed faster than selection can help them. A species can stand only a limited rate of mutations.' },
          { goal: 'Take $u=0.02$, and make the loss of the mean fitness at rest smaller than $0.02$ by a better choice of $s$.', setup, impossible: true, check: () => (u() !== 0.02 ? 'take $u=0.02$.' : `it is $${num(s() * rest(), 3)}$.`), why: 'The loss is $s\\cdot\\frac us=u$. Harmful genes are rare, less harmful ones are frequent, and the total loss is the same (as long as $s\\ge u$).' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
