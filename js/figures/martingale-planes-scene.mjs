// ABOUTME: The figures of the stochastic processes page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/martingale-planes.mjs for the live figures.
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

/** The normal distribution function. @param {number} x */
export function below(x) { if (Math.abs(x) > 7) return x > 0 ? 1 : 0; let s = 0, t = x; for (let k = 1; Math.abs(t) > 1e-17 && k < 200; k++) { s += t; t *= (x * x) / (2 * k + 1); } return 0.5 + (Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)) * s; }
/** Random numbers in [0, 1), always the same for one seed. @param {number} seed */
export function dice(seed) { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** The chances of an event of three throws (a list of 8 marks, HHH first) at time n, one for each possible past. @param {boolean[]} A @param {number} n */
export const chances = (A, n) => Array.from({ length: 2 ** n }, (_, i) => { const m = 2 ** (3 - n); return A.slice(i * m, (i + 1) * m).filter(Boolean).length / m; });
/** The first time at which the event is decided in each case. @param {boolean[]} A */
export const decided = (A) => [0, 1, 2, 3].find((n) => chances(A, n).every((c) => c === 0 || c === 1)) ?? 3;
/** The distribution of the money when the player stops, after at most n steps of the fair walk. @param {string} rule @param {number} n @returns {Map<number, number>} */
export function stopped(rule, n) {
  /** @type {Map<number, number>} */ let now = new Map([[0, 1]]), done = new Map(); const add = (/** @type {Map<number, number>} */ m, /** @type {number} */ k, /** @type {number} */ p) => m.set(k, (m.get(k) ?? 0) + p);
  for (let i = 0; i < n; i++) { const next = new Map(); for (const [k, p] of now) for (const d of [-1, 1]) add(rule === 'first' && k + d === 1 ? done : next, k + d, p / 2); now = next; }
  if (rule !== 'top') { for (const [k, p] of now) add(done, k, p); return done; }
  const tail = (/** @type {number} */ k) => [...now].reduce((s, [v, p]) => s + (v > k ? 2 * p : v === k ? p : 0), 0); for (let k = 0; k <= n; k++) { const p = (k ? tail(k) : 1) - tail(k + 1); if (p > 1e-12) done.set(k, p); } return done;
}
export const mean = (/** @type {Map<number, number>} */ m) => [...m].reduce((s, [k, p]) => s + k * p, 0), gain = (/** @type {Map<number, number>} */ m) => [...m].reduce((s, [k, p]) => s + (k > 0 ? p : 0), 0);
/** A fair walk from 0 until it reaches a or b. @param {number} a @param {number} b @param {number} seed */
export function between(a, b, seed) { const r = dice(seed), p = [0]; while (p[p.length - 1] > a && p[p.length - 1] < b) p.push(p[p.length - 1] + (r() < 0.5 ? 1 : -1)); return p; }
/** A process made of a walk with the steps s: its values X, and the sum A of the changes that one expects before each step. @param {string} kind @param {number[]} s */
export function split(kind, s) {
  const S = [0]; for (const x of s) S.push(S[S.length - 1] + x); const X = S.map((v) => (kind === 'square' ? v * v : kind === 'abs' ? Math.abs(v) : v)), A = [0]; s.forEach((_, i) => A.push(A[i] + (kind === 'square' ? 1 : kind === 'abs' ? (S[i] === 0 ? 1 : 0) : 0.4))); return { X, A };
}
/** One path of a martingale up to the time n: the share of red balls in an urn, double or nothing, or the fair walk. @param {string} kind @param {number} n @param {number} seed */
export function wander(kind, n, seed) { const r = dice(seed); let red = 1, v = kind === 'urn' ? 0.5 : kind === 'double' ? 1 : 0; const p = [v]; for (let i = 0; i < n; i++) { const up = r(); if (kind === 'urn') { if (up < v) red++; v = red / (i + 3); } else if (kind === 'double') v = up < 0.5 ? 2 * v : 0; else v += up < 0.5 ? 1 : -1; p.push(v); } return p; }
/** A path of Brownian motion at 0, 1/50, …, 2. @param {number} seed */
export function motion(seed) { const r = dice(seed), p = [0]; for (let i = 0; i < 100; i++) p.push(p[i] + Math.sqrt(0.02) * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())); return p; }
/** Three martingales as functions of the time and the place of Brownian motion; `up` is the chance to be above the start at the time t. */
export const MADE = {
  plain: { at: (/** @type {number} */ t, /** @type {number} */ w) => w, start: 0, low: () => -Infinity, up: () => 0.5 },
  square: { at: (/** @type {number} */ t, /** @type {number} */ w) => w * w - t, start: 0, low: (/** @type {number} */ t) => -t, up: () => 2 * below(-1) },
  exp: { at: (/** @type {number} */ t, /** @type {number} */ w, /** @type {number} */ h) => Math.exp(h * w - (h * h * t) / 2), start: 1, low: () => 0, up: (/** @type {number} */ t, /** @type {number} */ h) => below((-h * Math.sqrt(t)) / 2) },
};

const D3 = { w: 250, h: 240 };
/** One plane for a chart whose scale changes: every chart() on it draws on the same plane. @param {any} fig */
const once = (fig) => { /** @type {any} */ let P; return { plane: (/** @type {any[]} */ ...a) => (P ??= fig.plane(...a)) }; };
const part = (/** @type {number} */ c) => ({ 0: '0', 1: '1', 0.25: '1/4', 0.5: '1/2', 0.75: '3/4' })[c] ?? `${Math.round(c * 8)}/8`;
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // What is known after n throws?
  known: {
    height: 300,
    desc: 'The tree of three throws of a coin. The eight ends on the right are the outcomes; the marked ones form an event A. A yellow node means that A is certain, an empty one that A cannot happen any more, and a blue one that A is still open.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.25, 3.4], [-4.25, 4.25]); let A = Array(8).fill(false); const change = () => { goals.update(); draw(); }, s = slider(fig, 'kn-n', 1, (v) => `n = ${v}`, change), n = () => s.get(), at = (/** @type {number} */ k, /** @type {number} */ i) => /** @type {Pt} */ ([k, 4 - (i + 0.5) * 2 ** (3 - k)]);
      function draw() {
        s.show(); fig.clear(); C.frame([], []); for (let k = 0; k < 3; k++) for (let i = 0; i < 2 ** k; i++) for (const j of [0, 1]) { const z = at(k + 1, 2 * i + j); C.line([at(k, i), k === 2 ? [2.7, z[1]] : z], pen(k < n() ? 'ink' : 'mute', k < n() ? 2 : 1, k < n() ? '' : '4 4')); }
        for (let k = 0; k < 3; k++) chances(A, k).forEach((c, i) => { C.dot(at(k, i), k === n() ? 10 : 7, paint(k === n() ? 'ink' : 'mute')); C.dot(at(k, i), k === n() ? 8 : 5.5, c === 1 ? paint('yellow') : c === 0 ? 'var(--inset)' : paint('blue')); });
        A.forEach((on, i) => { const box = corners(2.7, 4 - i - 0.92, 0.62, 0.84), name = [4, 2, 1].map((b) => (i & b ? 'T' : 'H')).join(''); C.plane.path(box.map(C.at), { close: 1, fill: on ? wash('yellow', 30) : 'var(--inset)', ...pen(on ? 'yellow' : 'mute', 1.5) }); C.text([3.01, 3.5 - i], name, { fill: 'var(--ink)', 'font-size': 13 }, 0, 5); C.plane.tap(`o${i}`, `the outcome ${name}`, on, box.map(C.at), () => { A = A.map((x, j) => (i === j ? !x : x)); change(); }); });
        const l = lines(fig, 312), c = chances(A, n()), t = decided(A); l(46, `after ${n()} ${n() === 1 ? 'throw' : 'throws'}`, BOLD); l(70, n() < 3 ? 'the chance of A is' : 'everything is known', START); if (n() < 3) l(94, c.map(part).join(', '), bold('blue')); l(134, `A has ${A.filter(Boolean).length} ${A.filter(Boolean).length === 1 ? 'outcome' : 'outcomes'}`, bold('yellow')); l(158, `A is decided at time ${t}`, BOLD); l(212, 'yellow: certain, empty: impossible', mute); l(236, 'blue: still open', mute);
      }
      const setup = () => { A = A.map((_, i) => i === 0); s.set(1); }; A[0] = true;
      const goals = fig.goals({
        state: () => [A.map(Number).join(''), n()],
        targets: [
          { goal: 'Find an event with four outcomes that is decided at time $2$, but not at time $1$.', setup, check: () => (A.filter(Boolean).length !== 4 ? `the event has $${A.filter(Boolean).length}$ ${A.filter(Boolean).length === 1 ? 'outcome' : 'outcomes'}.` : decided(A) === 2 || `it is decided at time $${decided(A)}$.`), hint: 'After two throws, each node must be yellow or empty.', why: 'For example “the first two throws are equal”. At time $2$ we know if this has happened, whatever comes next.' },
          { goal: 'Find an event about which the first two throws tell you nothing: each node at time $2$ has the chance $\\frac12$.', setup, check: () => chances(A, 2).every((c) => c === 0.5) || `the chances at time $2$ are $${chances(A, 2).map(part).join(',\\ ')}$.`, hint: 'Choose one outcome from each pair on the right.', why: 'For example “the third throw shows heads”. Another one is “the number of heads is even”: it depends on all throws, and still the first two do not help.' },
          { goal: 'Find an event with three outcomes that is decided at time $2$.', setup, impossible: true, check: () => (A.filter(Boolean).length !== 3 ? `the event has $${A.filter(Boolean).length}$ ${A.filter(Boolean).length === 1 ? 'outcome' : 'outcomes'}.` : `it is decided at time $${decided(A)}$.`), why: 'At time $2$ we cannot distinguish the two outcomes of a pair. So an event that is decided then consists of whole pairs, and it has an even number of outcomes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A fair game with two throws.
  fair: {
    height: 300,
    desc: 'A game with two throws of a fair coin. The four yellow points are the values after both throws. Each earlier value is the mean of the two values that can come next.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.25, 2.55]), ys: /** @type {Pt} */ ([-5.6, 5.6]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), W = ['HH', 'HT', 'TH', 'TT'], XS = [1.6, 1.8, 2.05, 2.25]; let v = [2, 0, 0, -2]; const change = () => { goals.update(); draw(); }, one = () => [(v[0] + v[1]) / 2, (v[2] + v[3]) / 2], zero = () => (one()[0] + one()[1]) / 2;
      function draw() {
        fig.clear(); C.frame([], [-4, -2, 0, 2, 4]); const m = one(), z = zero(); m.forEach((x, i) => { C.line([[0, z], [0.95, x]], pen(i ? 'green' : 'blue', 2.5)); for (const j of [0, 1]) C.line([[0.95, x], [XS[2 * i + j], v[2 * i + j]]], pen(i ? 'green' : 'blue', 2.5)); }); C.dot([0, z], 6, paint('ink')); m.forEach((x, i) => C.dot([0.95, x], 6, paint(i ? 'green' : 'blue')));
        v.forEach((x, i) => { handle(C, D, W[i], `the value after ${W[i]}`, [XS[i], x], { sy: 0.5, y: [-4, 4], say: () => `${W[i]} ${num(x)}` }, (p) => { v = v.map((y, j) => (i === j ? p[1] : y)); change(); }); });
        [0, 1, 2].forEach((x) => C.text([x === 2 ? 1.92 : 0.95 * x, -5.6], `n = ${x}`, small, 0, 17)); const l = lines(fig, 312); l(46, `start: M_0 = ${num(z, 3)}`, BOLD); l(80, `after heads: M_1 = ${num(m[0])}`, bold('blue')); l(104, `after tails: M_1 = ${num(m[1])}`, bold('green')); l(142, `HH: ${num(v[0])}, HT: ${num(v[1])}`, bold('yellow')); l(166, `TH: ${num(v[2])}, TT: ${num(v[3])}`, bold('yellow')); l(212, 'from left to right:', mute); l(236, 'HH, HT, TH, TT', mute);
      }
      const setup = () => { v = [2, 0, 0, -2]; };
      const goals = fig.goals({
        state: () => v,
        targets: [
          { goal: 'Make a game with $M_0=1$ and with $M_1=3$ after heads.', setup, check: () => (near(zero(), 1) && near(one()[0], 3)) || `now $M_0=${num(zero(), 3)}$, and after heads $M_1=${num(one()[0])}$.`, hint: 'What must $M_1$ be after tails?', why: 'After tails $M_1$ must be $-1$, because $1$ is the mean of $3$ and $-1$. If one side wins $2$, the other loses $2$.' },
          { goal: 'Make a game with $M_0=0$ that ends after tails: $TH$ and $TT$ both have the value $-2$.', setup, check: () => (!near(v[2], -2) || !near(v[3], -2) ? 'set $TH$ and $TT$ to $-2$.' : near(zero(), 0) || `now $M_0=${num(zero(), 3)}$.`), hint: 'The mean of all four values is $M_0$.', why: 'A game that stands still from some time on is still fair. This is what happens if a player stops after tails.' },
          { goal: 'Make a game with $M_0=0$ such that $M_1\\gt0$ after heads and also after tails.', setup, impossible: true, check: () => (near(zero(), 0) ? '' : `now $M_0=${num(zero(), 3)}$. `) + `the two values of $M_1$ are $${num(one()[0])}$ and $${num(one()[1])}$.`, why: 'The mean of two positive numbers is positive. In a fair game nobody can win in each case.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Rules to stop.
  rule: {
    height: 300,
    desc: 'A player bets on a fair coin, one unit for each throw, for at most n throws. The bars show the exact distribution of the money when the player stops, for three rules.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-20.5, 14.5]), ys: /** @type {Pt} */ ([0, 1.05]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 'end'; const change = () => { goals.update(); draw(); }, a = fig.choice('ru-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'ru-n', 10, (v) => `n = ${v}`, change), M = () => stopped(k, s.get());
      function draw() {
        a(); s.show(); fig.clear(); C.frame([-20, -10, 0, 10], [0.5, 1]); under(C, [-20, -10, 0, 10], 0); const m = M(), e = mean(m); let out = 0; for (const [x, p] of m) { if (x < -20 || x > 14) out += p; else if (p > 1e-4) C.plane.path(corners(x - 0.4, 0, 0.8, p).map(C.at), { close: 1, stroke: 'none', fill: paint(x > 0 ? 'green' : 'blue') }); }
        C.line([[e, 0], [e, 1.05]], pen('yellow', 2, '5 4')); const l = lines(fig, 312); l(46, k === 'end' ? 'play to the end' : k === 'first' ? 'stop at the first +1' : 'stop at the highest point', BOLD); l(70, `at the latest after ${s.get()} ${s.get() === 1 ? 'throw' : 'throws'}`, START); l(108, `chance to win: ${num(gain(m), 3)}`, bold('green')); l(132, `mean: ${num(e, 3)}`, bold('yellow')); l(166, `lowest possible: ${num(k === 'top' ? 0 : -s.get())}`, START); l(212, out > 5e-5 ? `not drawn: ${num(100 * out, 2)} % outside` : 'the bars show all values', mute); l(236, 'across: the money at the end', mute);
      }
      const setup = () => { k = 'end'; s.set(10); };
      const goals = fig.goals({
        state: () => [k, s.get()],
        targets: [
          { goal: 'Find a rule that wins with a probability of more than $0.85$ and that a real player can follow.', setup, check: () => (k === 'top' ? 'at the highest point the player does not know that it is the highest.' : gain(M()) > 0.85 || `it wins with the probability $${num(gain(M()), 3)}$.`), hint: 'Be content with a small win, and be patient.', why: 'You win $1$ almost always. But look at the bars on the left: sometimes you lose much more than $1$. The mean is still $0$.' },
          { goal: 'Make the mean larger than $3$.', setup, check: () => mean(M()) > 3 || `it is $${num(mean(M()), 3)}$.`, hint: 'Which of the rules needs a look into the future?', why: 'To stop at the highest point, you must know that the walk will not go higher. This is not a rule that one can follow.' },
          { goal: 'Make the mean larger than $0$ with a rule that a real player can follow.', setup, impossible: true, check: () => (k === 'top' ? 'at the highest point the player does not know that it is the highest.' : 'the mean is $0$.'), why: 'This is the theorem on optional stopping below. It holds for each rule that uses only the past, if the number of throws has a bound.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A walk between two walls.
  walls: {
    height: 300,
    desc: 'A fair walk starts at 0 and ends when it reaches the lower wall a or the upper wall b. The exact chance to end at the upper wall is |a|/(|a| + b), and the mean time is |a| times b.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-4, 124]), ys: /** @type {Pt} */ ([-9, 9]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let a = -4, b = 4, seed = 1; const change = () => { goals.update(); draw(); }; fig.press('wa-go', () => { seed = (seed % 60) + 1; change(); }); const p = () => -a / (b - a);
      function draw() {
        fig.clear(); C.frame([0, 40, 80, 120], [0]); under(C, [0, 40, 80, 120], -9); const w = between(a, b, seed), T = w.length - 1; C.line([[0, b], [124, b]], pen('green', 2.5)); C.line([[0, a], [124, a]], pen('pink', 2.5)); C.line(w.slice(0, 121).map((y, i) => /** @type {Pt} */ ([i, y])), pen('blue', 1.8)); if (T <= 120) C.dot([T, w[T]], 5, paint('ink'));
        handle(C, D, 'b', 'the upper wall', [112, b], { y: [1, 8], color: 'var(--green)', say: () => `upper wall ${b}` }, (z) => { b = z[1]; change(); }); handle(C, D, 'a', 'the lower wall', [112, a], { y: [-8, -1], color: 'var(--pink)', say: () => `lower wall ${num(a)}` }, (z) => { a = z[1]; change(); });
        const l = lines(fig, 312); l(46, `walk ${seed}, walls ${num(a)} and ${b}`, BOLD); l(80, `chance of ${b}: ${num(p(), 3)}`, bold('green')); l(104, `chance of ${num(a)}: ${num(1 - p(), 3)}`, bold('pink')); l(138, `mean time: ${-a * b}`, BOLD); l(172, T > 120 ? `this walk ends later, at ${T}` : `this walk ends at time ${T}`, bold('blue')); l(236, 'across: the time', mute);
      }
      const setup = () => { a = -4; b = 4; seed = 1; };
      const goals = fig.goals({
        state: () => [a, b, seed],
        targets: [
          { goal: 'Find walls so that the walk ends at $2$ with the probability $\\frac34$.', setup, check: () => (b !== 2 ? 'put the upper wall at $2$.' : near(p(), 0.75) || `the probability is $${num(p(), 3)}$.`), hint: 'The mean at the end is $0$.', why: 'If the lower wall is at $-6$, then $\\frac34\\cdot2-\\frac14\\cdot6=0$. The player wins often, but only little.' },
          { goal: 'Find walls with the mean time $12$ such that the walk ends at the upper wall with the probability $\\frac14$.', setup, check: () => (near(p(), 0.25) && -a * b === 12) || `the probability is $${num(p(), 3)}$, and the mean time is $${-a * b}$.`, hint: 'The upper wall must be three times as far away as the lower one.', why: 'With $b=3|a|$ and $|a|\\,b=12$ we get $a=-2$ and $b=6$.' },
          { goal: 'Find walls such that the walk ends at the upper wall with a probability of more than $\\frac12$, although the upper wall is farther away than the lower one.', setup, impossible: true, check: () => (b <= -a ? 'the upper wall is not farther away.' : `the probability is $${num(p(), 3)}$.`), why: 'The mean at the end must be $0$. So the farther wall must have the smaller probability.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A process, its trend and a fair game.
  drift: {
    height: 300,
    desc: 'The reader builds a walk of ten steps. Blue is a process X made of the walk, yellow the sum A of the changes that one expects before each step, and green the rest X − A, which is a fair game.',
    draw(fig) {
      const one = once(fig); let k = 'square', s = /** @type {number[]} */ ([1, 1, -1]); const change = () => { goals.update(); draw(); }, a = fig.choice('dr-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      fig.press('dr-go', (/** @type {string} */ v) => { if (v === 'back') s = s.slice(0, -1); else if (s.length < 10) s = [...s, v === 'up' ? 1 : -1]; change(); }); const R = () => split(k, s), last = () => { const { X, A } = R(), n = s.length; return { n, x: X[n], a: A[n], m: X[n] - A[n] }; };
      function draw() {
        a(); fig.clear(); const { X, A } = R(), M = X.map((x, i) => x - A[i]), top = Math.max(...X, ...A, ...M), low = Math.min(...X, ...A, ...M), z = top > 40 || low < -20 ? [-15, 108, 50] : top > 12 || low < -11 ? [-14.5, 40, 10] : top > 4 || low < -4 ? [-11.5, 12.5, 5] : [-4.8, 4.8, 2], C = chart(one, 150, 137, 250, 240, [-1.2, 10.4], [z[0], z[1]]), ticks = Array.from({ length: 6 }, (_, i) => (i - 2) * z[2]).filter((y) => y >= z[0] && y <= z[1]); C.frame([0, 2, 4, 6, 8, 10], ticks); under(C, [0, 2, 4, 6, 8, 10], z[0]); const path = (/** @type {number[]} */ v, /** @type {string} */ c) => { C.line(v.map((y, i) => /** @type {Pt} */ ([i, y])), pen(c, 2.5)); v.forEach((y, i) => C.dot([i, y], 3, paint(c))); }; path(X, 'blue'); path(A, 'yellow'); path(M, 'green');
        const l = lines(fig, 312), e = last(); l(46, `after ${e.n} ${e.n === 1 ? 'step' : 'steps'}`, BOLD); l(80, `${k === 'square' ? 'X = S²' : k === 'abs' ? 'X = |S|' : 'X = S'}: ${num(e.x)}`, bold('blue')); l(104, `trend A: ${num(e.a)}`, bold('yellow')); l(128, `rest M = X − A: ${num(e.m)}`, bold('green')); l(166, k === 'tilt' ? 'up with the probability 0.7' : 'up with the probability 1/2', START); l(204, e.n === 10 ? 'ten steps are the most' : e.n === 0 ? 'press “up” or “down”' : 'the sideways axis is the time', mute); l(236, `the walk S is at ${num(s.reduce((x, y) => x + y, 0))}`, START);
      }
      const setup = () => { k = 'square'; s = [1, 1, -1]; };
      const goals = fig.goals({
        state: () => [k, s.join()],
        targets: [
          { goal: 'Take $X=S^2$, and make $M=0$ after at least one step.', setup, check: () => (k !== 'square' ? 'take $X=S^2$.' : s.length === 0 ? 'take at least one step.' : near(last().m, 0) || `now $M=${num(last().m)}$.`), hint: 'After $n$ steps $S^2$ must be $n$.', why: 'This happens for $S=\\pm1$ at time $1$, for $S=\\pm2$ at time $4$ and for $S=\\pm3$ at time $9$. The usual distance after $n$ steps is $\\sqrt n$.' },
          { goal: 'Take $X=|S|$, and make the trend $A=5$.', setup, check: () => (k !== 'abs' ? 'take $X=|S|$.' : near(last().a, 5) || `now $A=${num(last().a)}$.`), hint: 'When does $|S|$ expect to grow? Only at $S=0$.', why: 'At $S=0$ each step makes $|S|$ larger. Everywhere else up and down are equally probable. So $A$ counts the visits to $0$.' },
          { goal: 'Take $X=S^2$, and make $A$ different from the number of steps.', setup, impossible: true, check: () => (k !== 'square' ? 'take $X=S^2$.' : `after $${s.length}$ steps $A=${num(last().a)}$.`), why: 'From $S$ the square goes to $(S+1)^2$ or $(S-1)^2$. The mean of the two is $S^2+1$, wherever we are.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do the paths settle?
  settle: {
    height: 300,
    desc: 'Eight paths of a martingale up to the time n. The share of red balls in an urn settles, at a different value for each path. In the game double or nothing all paths fall to 0. The fair walk never settles.',
    draw(fig) {
      const one = once(fig), N = [5, 10, 20, 50, 100, 200, 400]; let k = 'walk', seed = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('se-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'se-n', 2, (v) => `n = ${N[v]}`, change), n = () => N[s.get()]; fig.press('se-go', () => { seed = (seed % 30) + 1; change(); }); const P = () => Array.from({ length: 8 }, (_, i) => wander(k, n(), 100 * seed + i)), late = (/** @type {number[][]} */ ps) => Math.max(...ps.flatMap((p) => { const h = Math.floor(n() / 2); return p.slice(h, n() + 1).map((y) => Math.abs(y - p[h])); })), ends = (/** @type {number[][]} */ ps) => ps.map((p) => p[n()]);
      function draw() {
        a(); s.show(); fig.clear(); const ps = P(), R = k === 'urn' ? [-0.04, 1.04] : k === 'double' ? [-0.4, 8.6] : [-4.3 * Math.sqrt(n()), 4.3 * Math.sqrt(n())], u = Math.max(1, Math.round((2.5 * Math.sqrt(n())) / 5) * 5) || 1, big = n() < 20 ? 5 : u, C = chart(one, 150, 137, 250, 240, [-0.13 * n(), 1.03 * n()], [R[0], R[1]]), xs = [0, n() / 2, n()]; C.frame(xs, k === 'urn' ? [0, 0.5, 1] : k === 'double' ? [0, 2, 4, 6, 8] : [-big, 0, big]); under(C, xs, R[0]);
        const cut = (/** @type {number} */ y) => Math.max(R[0], Math.min(k === 'double' ? 8 : R[1], y)); ps.forEach((p, i) => C.line(p.map((y, j) => /** @type {Pt} */ ([j, cut(y)])), pen(['blue', 'green', 'violet', 'pink'][i % 4], 1.6)));
        const l = lines(fig, 312), e = ends(ps), zero = e.filter((x) => x === 0).length; l(46, k === 'urn' ? 'share of red balls' : k === 'double' ? 'double or nothing' : 'fair walk', BOLD); l(70, `exact mean at each time: ${k === 'urn' ? '0.5' : k === 'double' ? '1' : '0'}`, bold('yellow')); l(108, `ends: from ${num(Math.min(...e))} to ${num(Math.max(...e))}`, START); if (k === 'double') l(132, `${zero} of 8 paths are at 0`, START); else l(132, `change after n/2: up to ${num(late(ps))}`, START); l(204, k === 'double' && ps.some((p) => p.some((y) => y > 8)) ? 'values above 8 are drawn at 8' : 'eight paths', mute); l(236, 'across: the time', mute);
      }
      const setup = () => { k = 'walk'; seed = 1; s.set(2); };
      const goals = fig.goals({
        state: () => [k, seed, s.get()],
        targets: [
          { goal: 'Find eight paths that settle: after the time $\\frac n2$ none of them changes by more than $0.1$. But they end at very different values.', setup, check: () => { const ps = P(), e = ends(ps); return late(ps) > 0.1 ? `one of them still changes by $${num(late(ps))}$.` : Math.max(...e) - Math.min(...e) > 0.3 || 'all ends are close together.'; }, hint: 'Take the urn and a long time.', why: 'Each path has a limit, but the limit is random. For this urn it is even uniform on $[0,1]$.' },
          { goal: 'Find a game with the mean $1$ in which all eight players have nothing at the end.', setup, check: () => (k !== 'double' ? 'the mean is not $1$.' : ends(P()).every((x) => x === 0) || 'not all of them have lost everything.'), hint: 'Play double or nothing for a longer time.', why: 'The mean stays $1$ because of very rare players with a huge sum. After $20$ throws one of a million players has a million.' },
          { goal: 'Find a path of the urn that ends at $0$ or $1$.', setup, impossible: true, check: () => (k !== 'urn' ? 'take the urn.' : `the ends lie between $${num(Math.min(...ends(P())), 3)}$ and $${num(Math.max(...ends(P())), 3)}$.`), why: 'The urn starts with a red and a blue ball, and nobody takes them away. So the share of red balls is never $0$ or $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three martingales made of Brownian motion.
  cloud: {
    height: 300,
    desc: 'Sixteen paths of one of three martingales made of Brownian motion W: W itself, W² − t, and e^{θW − θ²t/2}. The mean is the same at each time, but the chance to be above it can be small.',
    draw(fig) {
      const one = once(fig); let k = 'plain'; const change = () => { goals.update(); draw(); }, a = fig.choice('cl-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'cl-t', 10, (v) => `t = ${num(v / 10)}`, change), h = slider(fig, 'cl-h', 2, (v) => `θ = ${num(v / 2)}${k === 'exp' ? '' : ' (only for the third one)'}`, change), t = () => s.get() / 10, q = () => h.get() / 2, K = () => /** @type {any} */ (MADE)[k], WS = Array.from({ length: 16 }, (_, i) => motion(i + 1));
      function draw() {
        a(); s.show(); h.show(); fig.clear(); const R = k === 'plain' ? [-4.4, 4.4] : k === 'square' ? [-2.4, 8.6] : [-0.3, 6.4], C = chart(one, 150, 137, 250, 240, [-0.26, 2.06], [R[0], R[1]]); C.frame([0, 0.5, 1, 1.5, 2], k === 'plain' ? [-4, -2, 0, 2, 4] : k === 'square' ? [-2, 0, 2, 4, 6, 8] : [0, 2, 4, 6]); under(C, [0, 0.5, 1, 1.5, 2], R[0]); const top = k === 'square' ? 8 : k === 'exp' ? 6 : 4.4; let cut = false;
        WS.forEach((w, i) => C.line(w.map((x, j) => { const y = K().at(j / 50, x, q()); if (y > top) cut = true; return /** @type {Pt} */ ([j / 50, Math.max(R[0], Math.min(top, y))]); }), pen(['blue', 'green', 'violet', 'pink'][i % 4], 1.3))); C.line([[0, K().start], [2, K().start]], pen('yellow', 2.5)); C.line([[t(), R[0]], [t(), R[1]]], pen('ink', 1.5, '5 4'));
        const l = lines(fig, 312), low = K().low(t()); l(46, k === 'plain' ? 'M = W' : k === 'square' ? 'M = W² − t' : 'M = e^{θW − θ²t/2}', BOLD); l(70, `mean at each time: ${K().start}`, bold('yellow')); l(108, `at t = ${num(t())}:`, BOLD); l(132, `above the mean: ${num(100 * K().up(t(), q()), 1)} %`, START); l(156, low === -Infinity ? 'there is no lower bound' : k === 'exp' ? 'all values are above 0' : `lowest possible value: ${num(low)}`, START); l(204, cut ? `values above ${top} are drawn at ${top}` : 'sixteen paths', mute); l(236, 'across: the time', mute);
      }
      const setup = () => { k = 'plain'; s.set(10); h.set(2); };
      const goals = fig.goals({
        state: () => [k, s.get(), h.get()],
        targets: [
          { goal: 'Find a martingale and a time with the lowest possible value $-1.5$.', setup, check: () => (k !== 'square' ? (k === 'plain' ? '$W_t$ has no lower bound.' : 'this one is always positive.') : near(t(), 1.5) || `it is $${num(-t())}$.`), hint: 'A square is never negative.', why: 'Since $W_t^2\\ge0$, we have $W_t^2-t\\ge-t$. This happens for $W_t=0$.' },
          { goal: 'Find a martingale that is above its mean with a probability of less than $10\\,\\%$.', setup, check: () => K().up(t(), q()) < 0.1 || `the probability is $${num(100 * K().up(t(), q()), 1)}\\,\\%$.`, hint: 'Try the third one with a large $\\theta$.', why: 'Most paths fall towards $0$, and a few become very large. The mean stays $1$. It is the game double or nothing in continuous time.' },
          { goal: 'Take $M=W^2-t$, and find a time at which it is above its mean with the probability $\\frac12$.', setup, impossible: true, check: () => (k !== 'square' ? 'take $M=W^2-t$.' : `the probability is $${num(100 * K().up(t()), 1)}\\,\\%$.`), why: '$W_t^2\\gt t$ means $|W_t|\\gt\\sqrt t$. The standard deviation of $W_t$ is $\\sqrt t$, so the probability is $31.7\\,\\%$ at each time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
