// ABOUTME: The figures of the p-adic numbers page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/padic-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, add, circle, num, pol, sub } from './plane-scene.mjs';
import { nameDots } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), ink = (/** @type {string} */ c) => ({ ...START, ...mid(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const mod = (/** @type {number} */ n, /** @type {number} */ m) => ((n % m) + m) % m;
/** How often p divides the integer n. @param {number} n @param {number} p */
export const val = (n, p) => { if (!n) return Infinity; let k = 0; while (n % p === 0) { n /= p; k++; } return k; };
/** The absolute value p^−k in words. @param {number} k @param {number} p */
export const size = (k, p) => (k === Infinity ? '0' : k === 0 ? '1' : k > 0 ? `1/${p ** k}` : String(p ** -k));
/** The place of the number n from 0 to 26 in the picture of nested balls: one step for each digit in base 3. @param {number} n @returns {Pt} */
export const place = (n) => [74, 32, 14].reduce((z, r, k) => add(z, pol(r, Math.PI / 2 + (2 * Math.PI * (Math.floor(n / 3 ** k) % 3)) / 3)), /** @type {Pt} */ ([0, 0]));
/** The number whose place is nearest to z. @param {Pt} z */
export const nearest = (z) => Array.from({ length: 27 }, (_, n) => n).reduce((a, n) => (abs(sub(place(n), z)) < abs(sub(place(a), z)) ? n : a), 0);
/** Centre and radius of the ball round n whose numbers agree with n in the first k digits. @param {number} n @param {number} k @returns {[Pt, number]} */
export const ball = (n, k) => [[74, 32, 14].slice(0, k).reduce((z, r, j) => add(z, pol(r, Math.PI / 2 + (2 * Math.PI * (Math.floor(n / 3 ** j) % 3)) / 3)), /** @type {Pt} */ ([0, 0])), [133, 58, 25, 11][k]];
/** The place of a residue mod 3^k in its row of the tree: its digits from the first one on. @param {number} n @param {number} k */
export const order = (n, k) => Array.from({ length: k }, (_, j) => Math.floor(n / 3 ** j) % 3).reduce((s, a) => 3 * s + a, 0);
/** The solutions of x² = c mod 3^k. @param {number} c @param {number} k */
export const squares = (c, k) => Array.from({ length: 3 ** k }, (_, x) => x).filter((x) => mod(x * x - c, 3 ** k) === 0);
/** The sides of a Newton polygon: length, valuation of its roots, and the end points. @param {number[]} v heights */
export function sides(v) {
  const out = []; let i = 0;
  while (i < v.length - 1) { let j = i + 1; for (let k = i + 1; k < v.length; k++) if ((v[k] - v[i]) / (k - i) <= (v[j] - v[i]) / (j - i)) j = k; out.push({ from: i, to: j, n: j - i, fall: v[i] - v[j] }); i = j; }
  return out;
}
const residue = (/** @type {number} */ u, /** @type {number} */ p) => Array.from({ length: p - 1 }, (_, x) => mod((x + 1) ** 2, p)).includes(mod(u, p));
/** Has a·x² + b·y² = z² a solution other than 0 at this place? p = 0 is the real place. @param {number} a @param {number} b @param {number} p */
export function solvable(a, b, p) {
  if (!p) return a > 0 || b > 0;
  const i = val(a, p), j = val(b, p), u = a / p ** i, w = b / p ** j;
  if (p === 2) { const e = (/** @type {number} */ x) => mod((x - 1) / 2, 2), o = (/** @type {number} */ x) => mod((x * x - 1) / 8, 2); return (e(u) * e(w) + i * o(w) + j * o(u)) % 2 === 0; }
  const s = (/** @type {number} */ x) => (residue(x, p) ? 1 : -1);
  return (i * j * ((p - 1) / 2)) % 2 === (s(u) ** j * s(w) ** i === 1 ? 0 : 1);
}
/** A small solution of a·x² + b·y² = z², or null. @param {number} a @param {number} b @returns {[number, number, number] | null} */
export function witness(a, b) { for (let n = 1; n < 12; n++) for (let x = 0; x <= n; x++) for (const [s, t] of [[x, n], [n, x]]) { const q = a * s * s + b * t * t, z = Math.round(Math.sqrt(Math.max(0, q))); if (z * z === q) return [s, t, z]; } return null; }
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
const frac = (/** @type {number} */ a, /** @type {number} */ b) => { const g = gcd(a, b) || 1; return b / g === 1 ? num(a / g) : `${num(a / g)}/${b / g}`; };

/** The nested balls with the numbers 0 to 26, except those a point covers. @param {any} P @param {number[]} covered */
function balls(P, covered) {
  P.ring(...ball(0, 0), { stroke: paint('line'), fill: 'var(--inset)' });
  for (let n = 0; n < 9; n++) { if (n < 3) P.ring(...ball(n, 1), { stroke: paint('mute') }); P.ring(...ball(n, 2), { stroke: paint('mute'), 'stroke-width': 1 }); }
  for (let n = 0; n < 27; n++) if (!covered.includes(n)) P.text(place(n), String(n), { 'font-size': 12 }, 0, 4);
}
/** A number of that picture which the reader moves; the arrow keys add 1 and 3. @param {any} P @param {string} key @param {string} color @param {number} n @param {(n: number) => void} set */
const mover = (P, key, color, n, set) => P.drag(key, `the number ${key}`, place(n), { step: 1, color: paint(color), r: 9, say: () => String(n), ok: (/** @type {Pt} */ v) => abs(v) <= 133 && nearest(v) !== n, by: (/** @type {Pt} */ d) => place(mod(n + d[0] + 3 * d[1], 27)) }, (/** @type {Pt} */ v) => set(nearest(v)));

const WIDTH = 516;
/** Where a residue mod 3^k stands in the tree. @param {number} n @param {number} k @returns {Pt} */
const node = (n, k) => [((order(n, k) + 0.5) / 3 ** k - 0.5) * WIDTH, 94 - 54 * k];
/** The tree of the residues mod 3, 9 and 27. @param {any} P @param {(n: number, k: number) => boolean} on */
function tree(P, on) {
  for (const lit of [false, true]) for (let k = 1; k <= 3; k++) for (let n = 0; n < 3 ** k; n++) if ((on(n, k) && (k === 1 || on(n % 3 ** (k - 1), k - 1))) === lit) P.path([node(n % 3 ** (k - 1), k - 1), node(n, k)], { stroke: paint(lit ? 'green' : 'line'), 'stroke-width': lit ? 3 : 1.5 });
  P.dot(node(0, 0), 5, paint('mute'));
  for (let k = 1; k <= 3; k++) for (let n = 0; n < 3 ** k; n++) P.dot(node(n, k), on(n, k) ? 6 : 3.5, paint(on(n, k) ? 'green' : 'mute'));
}

export const FIGURES = {
  // Two numbers on the line, and their distances for three primes.
  near: {
    height: 260,
    desc: 'The numbers from 0 to 16 in a row, and two of them, x and y. The colour of a cell is stronger if its number is closer to x for the chosen prime. Below stand the usual distance of x and y and their 2-adic, 3-adic and 5-adic distances.',
    draw(fig) {
      const P = fig.plane(290, 62, 1, 270, 50, true); let p = 3, x = 4, y = 5; const at = (/** @type {number} */ n) => /** @type {Pt} */ ([(n - 8) * 31, 0]), change = () => { goals.update(); draw(); }, b = fig.choice('ne-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), d = () => Math.abs(x - y);
      function draw() {
        b(); fig.clear(); for (let n = 0; n <= 16; n++) { const k = val(n - x, p), c = at(n); P.path(corners(c[0] - 14.5, -20, 29, 40), { close: 1, stroke: paint('line'), 'stroke-width': 1, fill: k ? wash('violet', Math.min(4, k) * 14) : 'var(--inset)' }); P.text(c, String(n), { 'font-size': 12 }, 0, 4); }
        for (const [key, c, n, dy, set] of /** @type {[string, string, number, number, (n: number) => void][]} */ ([['x', 'yellow', x, 33, (n) => { x = n; }], ['y', 'blue', y, -33, (n) => { y = n; }]])) { P.path([[at(n)[0], dy * 0.62], [at(n)[0], dy]], { stroke: paint(c), 'stroke-width': 3 }); P.drag(key, `the number ${key}`, [at(n)[0], dy], { step: [31, 1], flat: true, color: paint(c), say: () => String(n), ok: (/** @type {Pt} */ v) => Math.abs(v[0]) <= 250 }, (/** @type {Pt} */ v) => { set(Math.round(v[0] / 31) + 8); change(); }); }
        const l = (/** @type {number} */ i, /** @type {string} */ s, /** @type {any} */ st) => fig.write(290, 142 + 27 * i, s, st); l(0, `x = ${x}, y = ${y}, usual distance ${d()}`, THICK); [2, 3, 5].forEach((q, i) => l(i + 1, `${q}-adic distance ${size(val(x - y, q), q)}`, q === p ? { ...THICK, ...mid('violet') } : {}));
      }
      const setup = () => { x = 4; y = 5; }, now = () => (d() ? `$x-y=${x - y}$.` : 'the two numbers are equal.');
      const goals = fig.goals({
        state: () => [p, x, y],
        targets: [
          { goal: 'Find two numbers with the $2$-adic distance $\\frac1{16}$.', setup, check: () => val(x - y, 2) === 4 || now(), hint: 'Which power of $2$ must divide the difference?', why: 'The difference is $16$. On the line these two numbers are far from each other, but for the prime $2$ they are close.' },
          { goal: 'Find two numbers with the $2$-adic distance $\\frac14$ and the $3$-adic distance $\\frac13$.', setup, check: () => (val(x - y, 2) === 2 && val(x - y, 3) === 1) || now(), hint: 'The difference must be divisible by $4$ and by $3$.', why: 'The difference is $12=2^2\\cdot3$. Each prime sees only its own power in the difference.' },
          { goal: 'Find two integers with a $p$-adic distance larger than $1$, for one of the three primes.', setup, impossible: true, check: () => now(), why: 'The difference of two integers is an integer, so $p$ divides it $0$ times or more. The distance is $p^{-k}$ with $k\\ge0$. For a larger distance we need fractions: $|\\frac1p|_p=p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three numbers and their three distances.
  triangle: {
    height: 300,
    desc: 'The numbers from 0 to 26 in nested circles: three large circles for the residues mod 3, in each of them three circles for the residues mod 9. Three numbers x, y and z are marked, and their three 3-adic distances are given.',
    draw(fig) {
      const P = fig.plane(150, 145, 1, 136, 136, true); let t = [0, 1, 3]; const change = () => { goals.update(); draw(); }, pairs = () => [[0, 1], [1, 2], [0, 2]].map(([i, j]) => val(t[i] - t[j], 3)), C = ['yellow', 'blue', 'green'], N = 'xyz';
      function draw() {
        fig.clear(); balls(P, t); t.forEach((n, i) => mover(P, N[i], C[i], n, (m) => { t = t.map((v, j) => (j === i ? m : v)); change(); }));
        const l = lines(fig, 316), s = pairs().map((k) => size(k, 3)); t.forEach((n, i) => l(54 + 26 * i, `${N[i]} = ${n}`, bold(C[i]))); l(148, `distance of x and y: ${s[0]}`); l(174, `distance of y and z: ${s[1]}`); l(200, `distance of x and z: ${s[2]}`);
        const k = new Set(s).size; l(240, k === 1 ? 'all three are equal' : k === 2 ? 'two of them are equal' : 'all three are different', BOLD);
      }
      const setup = () => { t = [0, 1, 3]; }, free = () => new Set(t).size === 3, now = () => (free() ? `the distances are $${pairs().map((k) => size(k, 3)).join(',\\ ')}$.` : 'two of the numbers are equal.');
      const goals = fig.goals({
        state: () => [t],
        targets: [
          { goal: 'Find three numbers with all three distances equal to $1$.', setup, check: () => pairs().every((k) => k === 0) || now(), hint: 'No two of them may lie in the same large circle.', why: 'The three numbers have three different residues mod $3$. A fourth number with the distance $1$ from all of them does not exist, because there is no fourth residue.' },
          { goal: 'Find three numbers with the distances $1$, $1$ and $\\frac19$, in some order.', setup, check: () => pairs().sort().join() === '0,0,2' || now(), hint: 'Two of the numbers must be in the same small circle.', why: 'From far away, two numbers that are close to each other have the same distance.' },
          { goal: 'Find three different numbers with three different distances.', setup, impossible: true, check: () => now(), why: 'If $3^a$ is the exact power in $x-y$ and $3^b$ is the exact power in $y-z$, with $a\\lt b$, then $3^a$ is also the exact power in the sum $x-z$. So the two largest distances are always equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two balls with centre and radius.
  balls: {
    height: 300,
    desc: 'The numbers from 0 to 26 in nested circles. The yellow ball has the centre x, the blue ball the centre y. Each ball contains the numbers whose 3-adic distance from its centre is at most its radius.',
    draw(fig) {
      const P = fig.plane(150, 145, 1, 136, 136, true); let c = [0, 1], r = [2, 2]; const change = () => { goals.update(); draw(); }, b = [0, 1].map((i) => fig.choice(i ? 'ba-s' : 'ba-r', () => r[i], (/** @type {string} */ v) => { r = r.map((o, j) => (j === i ? +v : o)); change(); })), C = ['yellow', 'blue'], meet = () => val(c[0] - c[1], 3) >= Math.min(...r), same = () => meet() && r[0] === r[1];
      function draw() {
        b.forEach((f) => f()); fig.clear(); balls(P, c); [0, 1].sort((i, j) => r[i] - r[j]).forEach((i) => { const [z, R] = ball(c[i], r[i]); P.ring(z, R - (same() && i ? 4 : 0), { stroke: paint(C[i]), 'stroke-width': 3, fill: wash(C[i], 14) }); });
        c.forEach((n, i) => mover(P, 'xy'[i], C[i], n, (m) => { c = c.map((v, j) => (j === i ? m : v)); change(); }));
        const l = lines(fig, 316); c.forEach((n, i) => { l(60 + 62 * i, `centre ${'xy'[i]} = ${n}, radius ${size(r[i], 3)}`, bold(C[i])); l(84 + 62 * i, `the numbers ${mod(n, 3 ** r[i])} mod ${3 ** r[i]}`, ink(C[i])); }); l(200, same() ? 'the balls are equal' : !meet() ? 'the balls have no common number' : `the ${r[0] < r[1] ? 'yellow' : 'blue'} ball contains the other one`, BOLD);
      }
      const setup = () => { c = [0, 1]; r = [2, 2]; }, now = () => (same() ? 'the balls are equal.' : meet() ? `the ${r[0] < r[1] ? 'yellow' : 'blue'} ball contains the other one.` : 'the balls have no common number.');
      const goals = fig.goals({
        state: () => [c, r],
        targets: [
          { goal: 'Make two equal balls with different centres.', setup, check: () => (same() && c[0] !== c[1]) || (same() ? '$x=y$.' : now()), hint: 'Move $y$ to another number of the yellow ball.', why: 'Every number in the ball can be its centre. If $y$ is in the ball around $x$, then the numbers near $y$ and the numbers near $x$ are the same.' },
          { goal: 'Put the blue ball into a larger yellow ball.', setup, check: () => (meet() && r[0] < r[1]) || now(), hint: 'Change the radius of the yellow ball.', why: 'A ball of radius $\\frac13$ consists of three balls of radius $\\frac19$. So the balls form a tree, and a number is a path from the root down.' },
          { goal: 'Make two balls with a common number, so that no one contains the other.', setup, impossible: true, check: () => now(), why: 'The common number can be the centre of both balls. Two balls with the same centre are equal, or the one with the larger radius contains the other.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The ratio of a geometric series and its four absolute values.
  ratio: {
    height: 290,
    desc: 'Four bars for the logarithms of the usual, the 2-adic, the 3-adic and the 5-adic absolute value of a fraction r. A bar to the left means an absolute value below 1, and then the geometric series of r converges there.',
    draw(fig) {
      const P = fig.plane(290, 98, 1, 270, 92, true), ps = [2, 3, 5], e = ps.map((p) => fig.control('ra-' + p, 0)), o = ps.map((p) => fig.control(`ra-${p}-v`)), k = () => e.map((s) => +s.value), change = () => { goals.update(); draw(); }; e.forEach((s) => s.addEventListener('input', change));
      const top = () => ps.reduce((t, p, i) => t * p ** Math.max(0, k()[i]), 1), low = () => ps.reduce((t, p, i) => t * p ** Math.max(0, -k()[i]), 1), log = () => [Math.log(top() / low()), ...ps.map((p, i) => -k()[i] * Math.log(p))], ok = () => log().map((x) => x < -1e-9);
      function draw() {
        fig.clear(); k().forEach((v, i) => { o[i].textContent = num(v); }); P.path(corners(-270, -92, 540, 184), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); P.path([[-50, -86], [-50, 86]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        log().forEach((x, i) => { const y = 66 - 44 * i, good = ok()[i]; P.text([-232, y], ['ℝ', 'ℚ_2', 'ℚ_3', 'ℚ_5'][i], THICK, 0, 5); if (Math.abs(x) > 1e-9) P.path(corners(Math.min(-50, -50 + 21 * x), y - 11, 21 * Math.abs(x), 22), { close: 1, stroke: 'none', fill: paint(good ? 'green' : 'pink') }); P.text([190, y], good ? 'converges' : 'diverges', { ...THICK, ...mid(good ? 'green' : 'pink') }, 0, 5); });
        fig.write(290, 222, `r = ${frac(top(), low())}`, THICK); fig.write(290, 249, `absolute values: ${frac(top(), low())}, ${ps.map((p, i) => size(k()[i], p)).join(', ')}`); fig.write(290, 276, 'their product is 1', mid('mute'));
      }
      const setup = () => { e.forEach((s) => { s.value = 0; }); }, now = () => { const s = ['$\\mathbb R$', '$\\mathbb Q_2$', '$\\mathbb Q_3$', '$\\mathbb Q_5$'].filter((_, i) => ok()[i]); return s.length ? `the series converges in ${s.join(', ')}.` : 'the series diverges everywhere.'; };
      const goals = fig.goals({
        state: () => k(),
        targets: [
          { goal: 'Find an $r$ for which the series converges in $\\mathbb R$ and in $\\mathbb Q_2$.', setup, check: () => (ok()[0] && ok()[1]) || now(), hint: 'We need a factor $2$ in the numerator, and a larger denominator.', why: 'For example $r=\\frac23$. The limit is the same number $\\frac1{1-r}=3$ in both fields, because the formula for the partial sums is the same.' },
          { goal: 'Find an $r$ for which it converges in $\\mathbb Q_2$, $\\mathbb Q_3$ and $\\mathbb Q_5$.', setup, check: () => ok().slice(1).every(Boolean) || now(), hint: 'All three primes must divide the numerator.', why: 'For example $r=30$. In $\\mathbb R$ the series $1+30+900+\\cdots$ has no limit, but in the three $p$-adic fields its limit is $-\\frac1{29}$.' },
          { goal: 'Find an $r$ for which it converges in all four fields.', setup, impossible: true, check: () => now(), why: 'Then all four absolute values are smaller than $1$, and so is their product. But the product is $1$. This is the product formula, because no other prime divides $r$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The first five digits of a 3-adic integer.
  digits: {
    height: 250,
    desc: 'Five cells with the first five digits of a 3-adic integer x, the digit of 1 on the left. Below stand the sum of the five terms, and how often 3 divides x + 1 and 2x − 1.',
    draw(fig) {
      const P = fig.plane(290, 62, 1, 200, 52, true); let a = [0, 0, 0, 0, 0]; const change = () => { goals.update(); draw(); }, x = () => a.reduce((s, d, i) => s + d * 3 ** i, 0), times = (/** @type {number} */ n) => { const k = val(n, 3); return k >= 5 ? '3^5' : k ? `3^${k}` : 'not by 3'; };
      function draw() {
        fig.clear(); a.forEach((d, i) => { const X = -190 + 78 * i, box = corners(X, -10, 68, 56); P.path(box, { close: 1, fill: d ? wash('blue', 12 * d) : 'var(--inset)', stroke: paint('blue'), 'stroke-width': 1.5 }); P.text([X + 34, 18], String(d), { ...THICK, 'font-size': 22 }, 0, 8); P.text([X + 34, -32], `· 3^${i}`, mid('mute'), 0, 5); P.tap('d' + i, `digit of 3 to the ${i}: ${d}`, null, box, () => { a = a.map((v, j) => (j === i ? (v + 1) % 3 : v)); change(); }); });
        fig.write(290, 144, `x = ${x()}, up to terms with 3^5`, THICK); fig.write(290, 174, `x + 1 = ${x() + 1}, divisible: ${times(x() + 1)}`, mid(val(x() + 1, 3) >= 5 ? 'green' : 'ink')); fig.write(290, 204, `2x − 1 = ${num(2 * x() - 1)}, divisible: ${times(2 * x() - 1)}`, mid(val(2 * x() - 1, 3) >= 5 ? 'green' : 'ink')); 
      }
      const setup = () => { a = [0, 0, 0, 0, 0]; }, now = (/** @type {string} */ s, /** @type {number} */ n) => { const k = val(n, 3); return k ? `$${s}$ is divisible by $3^${Math.min(5, k)}$.` : `$${s}=${n}$ is not divisible by $3$.`; };
      const goals = fig.goals({
        state: () => [a],
        targets: [
          { goal: 'Find the first five digits of $-1$: make $x+1$ divisible by $3^5$.', setup, check: () => val(x() + 1, 3) >= 5 || now('x+1', x() + 1), hint: 'Begin with the left digit: $x+1$ must be divisible by $3$. Then take the next one.', why: 'All digits are $2$. If we add $1$, each digit becomes $0$ and we carry $1$ to the right, without end. So $-1=2+2\\cdot3+2\\cdot3^2+\\cdots$.' },
          { goal: 'Find the first five digits of $\\frac12$: make $2x-1$ divisible by $3^5$.', setup, check: () => val(2 * x() - 1, 3) >= 5 || now('2x-1', 2 * x() - 1), hint: 'The first digit must satisfy $2a_0=1$ mod $3$.', why: '$\\frac12=2+3+3^2+3^3+\\cdots$. Each digit is determined, because $2$ has an inverse mod $3$. So $\\frac12$ is a $3$-adic integer.' },
          { goal: 'Find the first digits of $\\frac13$: make $3x-1$ divisible by $3$.', setup, impossible: true, check: () => now('3x-1', 3 * x() - 1), why: '$3x$ is divisible by $3$ and $1$ is not. The number $\\frac13$ has the absolute value $3$, so it is not a $3$-adic integer. Its expansion $1\\cdot3^{-1}$ needs a negative power of $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A tower of residues.
  tower: {
    height: 352,
    desc: 'A tree with the residues mod 3 in the first row, the residues mod 9 in the second and the residues mod 27 in the third. One residue is chosen in each row. The tower is compatible if the three residues lie on one path.',
    draw(fig) {
      const P = fig.plane(290, 128, 1, 272, 124, true); let x = [0, 0, 0]; const change = () => { goals.update(); draw(); }, fits = (/** @type {number} */ k) => x[k] % 3 ** k === x[k - 1], fine = () => fits(1) && fits(2), C = ['yellow', 'blue', 'green'], root = (/** @type {number} */ c) => x.every((v, k) => mod(v * v - c, 3 ** (k + 1)) === 0);
      const from = (/** @type {number} */ i, /** @type {number} */ k) => Array.from({ length: 3 ** k }, (_, n) => n).find((n) => order(n, k) === i) ?? 0;
      function draw() {
        fig.clear(); tree(P, () => false); [1, 2].forEach((k) => P.path([node(x[k - 1], k), node(x[k], k + 1)], { stroke: paint(fits(k) ? 'green' : 'pink'), 'stroke-width': 3, ...(fits(k) ? {} : { 'stroke-dasharray': '5 5' }) }));
        x.forEach((v, i) => { const k = i + 1, n = 3 ** k, z = node(v, k); P.drag('x' + k, `the residue mod ${n}`, z, { step: 1, flat: true, color: paint(C[i]), say: () => `${v} mod ${n}`, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < WIDTH / 2 && Math.floor((w[0] / WIDTH + 0.5) * n) !== order(v, k), by: (/** @type {Pt} */ d) => node(from(mod(order(v, k) + d[0] + d[1], n), k), k) }, (/** @type {Pt} */ w) => { const m = from(Math.floor((w[0] / WIDTH + 0.5) * n), k); x = x.map((o, j) => (j === i ? m : o)); change(); }); });
        const nodes = [1, 2, 3].flatMap((k) => Array.from({ length: 3 ** k }, (_, n) => ({ n, k })));
        nameDots(P, 272, 124, nodes.map(({ n, k }) => [node(n, k), x[k - 1] === n ? 10 : 4]), x.map((v, i) => [node(v, i + 1), String(v), { ...THICK, class: 'halo' }]), [...nodes.map(({ n, k }) => [node(n % 3 ** (k - 1), k - 1), node(n, k)]), [node(x[0], 1), node(x[1], 2)], [node(x[1], 2), node(x[2], 3)]]);
        fig.write(290, 280, `${x[0]} mod 3,  ${x[1]} mod 9,  ${x[2]} mod 27`, THICK); fig.write(290, 308, `squares: ${x.map((v, i) => mod(v * v, 3 ** (i + 1))).join(', ')}`); fig.write(290, 336, fine() ? 'compatible' : 'not compatible', { ...THICK, ...mid(fine() ? 'green' : 'pink') });
      }
      const setup = () => { x = [0, 0, 0]; }, now = () => (fine() ? 'the tower is compatible.' : `the residue mod $${fits(1) ? 27 : 9}$ does not lie above the residue mod $${fits(1) ? 9 : 3}$.`), sq = (/** @type {number} */ c) => (fine() ? (root(c) ? true : `the squares are $${x.map((v, i) => mod(v * v, 3 ** (i + 1))).join(',\\ ')}$, but $${c}$ gives $${[3, 9, 27].map((n) => c % n).join(',\\ ')}$.`) : now());
      const goals = fig.goals({
        state: () => [x],
        targets: [
          { goal: 'Make a compatible tower with three different numbers.', setup, check: () => (fine() && new Set(x).size === 3) || (fine() ? 'two of the numbers are equal.' : now()), hint: 'Follow one path down, and do not take the left branch.', why: 'For example $2,\\ 5,\\ 14$. In the third row the number is $2+1\\cdot3+1\\cdot9$, and the rows above contain its first digits.' },
          { goal: 'Make a compatible tower with $x_n^2=7$ mod $3^n$ in every row.', setup, check: () => sq(7), hint: 'In the first row $x_1^2=7=1$. Then try the three residues below it.', why: 'The two solutions are $1,\\ 4,\\ 13$ and $2,\\ 5,\\ 14$. In each step exactly one of the three branches is right. So there is a number $\\sqrt7$ in $\\mathbb Z_3$, and also $-\\sqrt7$.' },
          { goal: 'Make a compatible tower with $x_n^2=2$ mod $3^n$ in every row.', setup, impossible: true, check: () => sq(2), why: 'It fails in the first row: the squares mod $3$ are $0$ and $1$. So $2$ has no square root in $\\mathbb Z_3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The solutions of x² = c mod 3, 9 and 27.
  lift: {
    height: 312,
    desc: 'The tree of the residues mod 3, 9 and 27. The solutions of x² = c are green. A solution lifts if there is a green point below it.',
    draw(fig) {
      const P = fig.plane(290, 108, 1, 272, 104, true), ci = fig.control('li-c', 2), co = fig.control('li-c-v'), c = () => +ci.value, S = (/** @type {number} */ k) => squares(c(), k), change = () => { goals.update(); draw(); }; ci.addEventListener('input', change);
      function draw() {
        fig.clear(); co.textContent = `c = ${c()}`; tree(P, (n, k) => k > 0 && S(k).includes(n)); [1, 2, 3].forEach((k) => { const s = S(k); fig.write(290, 206 + 28 * k, `x^2 = ${c()} mod ${3 ** k}: ${s.length ? 'x = ' + s.join(', ') : 'no solution'}`, s.length ? { ...THICK, ...mid('green') } : mid('mute')); });
      }
      const setup = () => { ci.value = 2; }, now = () => `there are $${[1, 2, 3].map((k) => S(k).length).join(',\\ ')}$ solutions mod $3,\\ 9,\\ 27$.`, stuck = () => S(1).length > 0 && !S(1).every((n) => S(2).some((m) => m % 3 === n) && S(3).some((m) => m % 3 === n));
      const goals = fig.goals({
        state: () => [c()],
        targets: [
          { goal: 'Find a $c$ with a solution mod $3$, but none mod $9$.', setup, check: () => (S(1).length > 0 && !S(2).length) || now(), hint: 'Then $x$ must be divisible by $3$.', why: 'If $3$ divides $c$, then $3$ divides $x$, and so $9$ divides $x^2$. For $c=3$ or $c=6$ mod $9$ this is not possible. At $x=0$ the derivative $2x$ is $0$ mod $3$.' },
          { goal: 'Find a $c$ with more than three solutions mod $27$.', setup, check: () => S(3).length > 3 || now(), hint: 'Again $x$ must be divisible by $3$.', why: 'For $c=9$ the solution $0$ mod $3$ has three solutions mod $9$ above it. One of them does not lift, and the other two have three lifts each. But in $\\mathbb Z_3$ there are only the two solutions $\\pm3$.' },
          { goal: 'Find a $c$ that is not divisible by $3$, and a solution mod $3$ that does not lift.', setup, impossible: true, check: () => (c() % 3 === 0 ? '$3$ divides $c$.' : stuck() ? now() : `$c=${c()}$: ${S(1).length ? 'each solution lifts in exactly one way.' : 'there is no solution mod $3$.'}`), why: 'If $x\\ne0$ mod $3$, then the three lifts $x+3t$ have the squares $x^2+6xt$ mod $9$. These are three different numbers, because $2x$ is not $0$ mod $3$. So exactly one of them is right, and it is the same in every further step.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Newton polygons of degree 4.
  newton: {
    height: 290, last: 180,
    desc: 'Five points over 0 to 4, whose heights are the valuations of the coefficients of a polynomial of degree 4. The lower convex hull is drawn below them. Each side gives the valuation of as many roots as it is long.',
    draw(fig) {
      const P = fig.plane(150, 128, 52, 2.35, 2.35, true); let v = [0, 0, 0, 0, 0]; const change = () => { goals.update(); draw(); }, at = (/** @type {number} */ i, /** @type {number} */ y) => /** @type {Pt} */ ([i - 2, y - 2]), C = ['green', 'yellow', 'blue', 'pink'];
      const count = (/** @type {number} */ a, /** @type {number} */ b) => sides(v).reduce((s, q) => s + (q.fall * b === a * q.n ? q.n : 0), 0);
      function draw() {
        fig.clear(); P.path(corners(-2.35, -2.35, 4.7, 4.7), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (let i = 0; i < 5; i++) { P.path([at(i, 0), at(i, 4)], { stroke: paint('line'), 'stroke-width': 1 }); P.path([at(0, i), at(4, i)], { stroke: paint('line'), 'stroke-width': 1 }); if (i) P.text(at(0, i), String(i), { 'font-size': 12, ...mid('mute') }, -12, 4); P.text(at(i, 0), `a_${i}`, { 'font-size': 13, ...mid('mute') }, 0, 30); }
        const s = sides(v); s.forEach((q, k) => P.path([at(q.from, v[q.from]), at(q.to, v[q.to])], { stroke: paint(C[k]), 'stroke-width': 4 })); v.forEach((y, i) => P.drag('a' + i, `the valuation of a${i}`, at(i, y), { step: 1, vert: true, color: paint('mute'), r: 8, say: () => String(y), ok: (/** @type {Pt} */ z) => Math.abs(z[1]) <= 2 }, (/** @type {Pt} */ z) => { v = v.map((o, j) => (j === i ? z[1] + 2 : o)); change(); }));
        const l = lines(fig, 312); l(56, `valuations: ${v.join(', ')}`, BOLD); l(92, 'the roots:'); s.forEach((q, k) => l(120 + 28 * k, `${q.n === 1 ? 'one root' : `${q.n} roots`} of valuation ${frac(q.fall, q.n)}`, bold(C[k])));
      }
      const setup = () => { v = [0, 0, 0, 0, 0]; }, now = () => `the valuations of the roots are $${sides(v).flatMap((q) => Array(q.n).fill(frac(q.fall, q.n).replace('−', '-'))).join(',\\ ')}$.`;
      const goals = fig.goals({
        state: () => [v],
        targets: [
          { goal: 'Make a polynomial with four roots of valuation $\\frac14$.', setup, check: () => count(1, 4) === 4 || now(), hint: 'The polygon must be one side that falls from $1$ to $0$, or from a height to the next lower one.', why: 'With the ends at the heights $1$ and $0$ this is Eisenstein\'s criterion: $p$ divides $a_0,\\dots,a_3$, but $p^2$ does not divide $a_0$, and $p$ does not divide $a_4$. A factor over $\\mathbb Q_p$ with fewer than four of these roots would have a constant term whose valuation is not an integer.' },
          { goal: 'Make two roots of valuation $2$ and two roots of valuation $0$.', setup, check: () => (count(2, 1) === 2 && count(0, 1) === 2) || now(), hint: 'The first side must fall by $4$ over a length of $2$.', why: 'The point over $1$ may lie on the first side or above it. For the polygon only the lowest points count.' },
          { goal: 'Make exactly one root of valuation $\\frac12$.', setup, impossible: true, check: () => now(), why: 'A side of slope $-\\frac12$ that begins and ends at integer heights has an even length. So such roots come in pairs. If one of them were alone, it would be a root in $\\mathbb Q_p$, and there all valuations are integers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Valuations in quadratic extensions of Q_3.
  values: {
    height: 300, last: 260,
    desc: 'A grid of the numbers a + b√d with integers a and b. The colour of a point is its 3-adic valuation: grey 0, yellow 1/2, green 1, pink 3/2. One number is marked.',
    draw(fig) {
      const P = fig.plane(150, 145, 30, 4.5, 4.5, true); let d = 2; /** @type {Pt} */ let z = [1, 1]; const change = () => { goals.update(); draw(); }, b = fig.choice('va-d', () => d, (/** @type {string} */ v) => { d = +v; change(); }), norm = ([x, y] = z) => x * x - d * y * y, two = (/** @type {Pt} */ w) => val(norm(w), 3), C = ['mute', 'yellow', 'green', 'pink'];
      const name = () => { const [x, y] = z, r = `${Math.abs(y) === 1 ? '' : Math.abs(y)}√${d}`; return !y ? num(x) : !x ? `${y < 0 ? '−' : ''}${r}` : `${num(x)} ${y < 0 ? '−' : '+'} ${r}`; };
      function draw() {
        b(); fig.clear(); P.path(corners(-4.5, -4.5, 9, 9), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); P.path([[-4.5, 0], [4.5, 0]], { stroke: paint('line'), 'stroke-width': 1 }); P.path([[0, -4.5], [0, 4.5]], { stroke: paint('line'), 'stroke-width': 1 });
        for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (x || y) { const k = two([x, y]); P.dot([x, y], k ? 6 : 3, paint(C[k])); } P.ring(z, 0.42, { stroke: paint('blue'), 'stroke-width': 3 });
        P.drag('α', 'the number α', z, { step: 1, color: paint(C[two(z)]), r: 7, say: name, ok: (/** @type {Pt} */ v) => (v[0] !== 0 || v[1] !== 0) && v.every((x) => Math.abs(x) <= 4), by: (/** @type {Pt} */ s) => { const w = add(z, s); return w.some((x) => Math.abs(x) > 4) ? z : w[0] || w[1] ? w : add(w, s); } }, (/** @type {Pt} */ v) => { z = v; change(); });
        const l = lines(fig, 316); l(54, `α = ${name()}`, BOLD); l(84, `norm: a^2 − ${d}b^2 = ${num(norm())}`); l(114, `valuation of α: ${frac(two(z), 2)}`, bold(two(z) ? C[two(z)] : 'ink')); l(158, 'valuations in the picture:'); [0, 1, 2, 3].filter((k) => k !== 1 && k !== 3 || d !== 2).forEach((k, i) => l(184 + 24 * i, `${C[k] === 'mute' ? 'grey' : C[k]}: ${frac(k, 2)}`, ink(k ? C[k] : 'ink')));
      }
      const setup = () => { d = 2; z = [1, 1]; }, now = () => `the valuation is $${frac(two(z), 2)}$.`;
      const goals = fig.goals({
        state: () => [d, z],
        targets: [
          { goal: 'Find a number of valuation $\\frac12$, in one of the three fields.', setup, check: () => two(z) === 1 || now(), hint: 'Try another field. Which number has the square $3$?', why: 'For example $(\\sqrt3)^2=3$ has the valuation $1$, so $\\sqrt3$ has the valuation $\\frac12$. In such a field there are new sizes between those of $\\mathbb Q_3$.' },
          { goal: 'In $\\mathbb Q_3(\\sqrt2)$, find a number of valuation $1$ with $a\\ne0$ and $b\\ne0$.', setup, check: () => (d === 2 ? (two(z) === 2 && !!z[0] && !!z[1]) || now() : 'choose $\\sqrt2$.'), hint: 'It must be divisible by $3$.', why: 'For example $3+3\\sqrt2=3(1+\\sqrt2)$, and $1+\\sqrt2$ is a unit. In this field the powers of $3$ are still all the sizes.' },
          { goal: 'In $\\mathbb Q_3(\\sqrt2)$, find a number of valuation $\\frac12$.', setup, impossible: true, check: () => (d === 2 ? now() : 'choose $\\sqrt2$.'), why: 'If $3$ divides $a^2-2b^2$ and not $b$, then $(a/b)^2=2$ mod $3$, but $2$ is not a square. So $3$ divides $a$ and $b$, and then $9$ divides the norm. The power of $3$ in the norm is always even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // a·x² + b·y² = z² at four places.
  places: {
    height: 310,
    desc: 'A point (a, b) with integers from −5 to 5 other than 0. For the equation a·x² + b·y² = z² the figure says if there is a solution other than 0 in the real numbers and in the 2-adic, 3-adic and 5-adic numbers.',
    draw(fig) {
      const P = fig.plane(150, 145, 24.5, 5.5), PL = [0, 2, 3, 5]; /** @type {Pt} */ let q = [-1, 3]; const change = () => { goals.update(); draw(); }, ok = () => PL.map((p) => solvable(q[0], q[1], p)), bad = () => ok().filter((x) => !x).length, sq = (/** @type {number} */ n) => n === 1 || n === 4;
      function draw() {
        fig.clear(); P.text([5, 0], 'a', { ...THICK, 'font-style': 'italic', ...mid('mute') }, 4, -7); P.text([0, 5], 'b', { ...THICK, 'font-style': 'italic', ...mid('mute') }, 11, 2); P.drag('(a, b)', 'the point (a, b)', q, { step: 1, say: (/** @type {Pt} */ v) => `(${num(v[0])}, ${num(v[1])})`, ok: (/** @type {Pt} */ v) => v.every((x) => x && Math.abs(x) <= 5), by: (/** @type {Pt} */ d) => /** @type {Pt} */ (q.map((x, i) => { const w = x + d[i] || x + 2 * d[i]; return Math.abs(w) > 5 ? x : w; })) }, (/** @type {Pt} */ v) => { q = v; change(); });
        const l = lines(fig, 312), [a, b] = q, t = (/** @type {number} */ n) => (Math.abs(n) === 1 ? '' : Math.abs(n)); l(50, `${a < 0 ? '−' : ''}${t(a)}x^2 ${b < 0 ? '−' : '+'} ${t(b)}y^2 = z^2`, BOLD); ok().forEach((x, i) => l(90 + 28 * i, `in ${['ℝ', 'ℚ_2', 'ℚ_3', 'ℚ_5'][i]}: ${x ? 'a solution' : 'no solution'}`, bold(x ? 'green' : 'pink')));
        const w = bad() ? null : witness(a, b); l(222, w ? `in ℚ: x = ${w[0]}, y = ${w[1]}, z = ${w[2]}` : 'in ℚ: no solution', bold(w ? 'green' : 'pink')); l(256, `fields without a solution: ${bad()}`);
      }
      const setup = () => { q = [-1, 3]; }, now = () => { const s = ['$\\mathbb R$', '$\\mathbb Q_2$', '$\\mathbb Q_3$', '$\\mathbb Q_5$'].filter((_, i) => !ok()[i]); return s.length ? `there is no solution in ${s.join(', ')}.` : 'there is a solution in every field.'; };
      const goals = fig.goals({
        state: () => [q],
        targets: [
          { goal: 'Find $a$ and $b$ with no solution in $\\mathbb Q_3$ and in $\\mathbb Q_5$, but with solutions in $\\mathbb R$ and $\\mathbb Q_2$.', setup, check: () => ok().join() === 'true,true,false,false' || now(), hint: 'The primes $3$ and $5$ must divide $a$ or $b$.', why: 'For example $3x^2+5y^2=z^2$. Mod $3$ we get $5y^2=z^2$, and $5=2$ is not a square mod $3$. Mod $5$ we get $3x^2=z^2$, and $3$ is not a square mod $5$.' },
          { goal: 'Find an equation with a rational solution, where $a$ and $b$ are not squares.', setup, check: () => (!bad() && !sq(q[0]) && !sq(q[1])) || (bad() ? now() : 'one of the two numbers is a square.'), hint: 'We can look for a solution with $x=y=1$.', why: 'For example $2x^2+2y^2=z^2$ with $(1,1,2)$. The four tests are enough: for the other primes there is always a solution, and by the theorem of Hasse and Minkowski below there is then a rational one.' },
          { goal: 'Find $a$ and $b$ for which there is no solution in exactly one of the four fields.', setup, impossible: true, check: () => now(), why: 'The number of fields without a solution is always even. This is Hilbert\'s product formula, and it contains the law of quadratic reciprocity. For odd primes $a=p$ and $b=q$ it compares the tests at $p$, $q$ and $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
