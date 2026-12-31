// ABOUTME: The figures of the page on quadratic reciprocity: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/residue-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { arrow } from './plane-chart.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, mod = (/** @type {number} */ a, /** @type {number} */ n) => (((a % n) + n) % n) + 0;
/** The primes from 3 to n. @param {number} n */
export const primes = (n) => Array.from({ length: Math.max(0, n - 2) }, (_, i) => i + 3).filter((p) => { for (let d = 2; d * d <= p; d++) if (p % d === 0) return false; return true; });
/** The Jacobi symbol of a over an odd n > 0, by the rules of the page. For a prime n it is the Legendre symbol. @param {number} a @param {number} n @returns {number} */
export function symbol(a, n) { let s = 1; a = mod(a, n); while (a) { while (a % 2 === 0) { a /= 2; if (n % 8 === 3 || n % 8 === 5) s = -s; } if (a % 4 === 3 && n % 4 === 3) s = -s; [a, n] = [n % a, a]; } return n === 1 ? s : 0; }
/** The primes from 3 to 130 in the classes modulo m, without those that divide 2am, each with its symbol. @param {number} a @param {number} m @returns {{ r: number, list: [number, number][] }[]} */
export function classes(a, m) { const out = /** @type {{ r: number, list: [number, number][] }[]} */ ([]); for (let r = 1; r < m; r++) { const list = primes(130).filter((p) => p % m === r && m % p && a % p).map((p) => /** @type {[number, number]} */ ([p, symbol(a, p)])); if (list.length > 1) out.push({ r, list }); } return out; }
/** The powers 1, g, g², … of g modulo p, up to the first repetition. @param {number} g @param {number} p */
export function powers(g, p) { const out = [1]; for (let x = g % p; x !== 1; x = (x * g) % p) out.push(x); return out; }
/** The solutions of x² ≡ a. @param {number} a @param {number} p */
export const solutions = (a, p) => Array.from({ length: p }, (_, x) => x).filter((x) => (x * x - a) % p === 0);
/** The inverse of x modulo p. @param {number} x @param {number} p */
export const inverse = (x, p) => Array.from({ length: p }, (_, y) => y).find((y) => (x * y) % p === 1) ?? 0;
/** Gauss's lemma: for j = 1, …, (p − 1)/2 the rest of ja, and its place after the reflection of the upper half. @param {number} a @param {number} p */
export const half = (a, p) => Array.from({ length: (p - 1) / 2 }, (_, i) => { const r = ((i + 1) * a) % p; return { r, up: r > p / 2, s: Math.min(r, p - r) }; });
/** The integer points below and above the diagonal in the rectangle of the sides p/2 and q/2. @param {number} p @param {number} q */
export function points(p, q) { const low = /** @type {Pt[]} */ ([]), up = /** @type {Pt[]} */ ([]); for (let x = 1; x < p / 2; x++) for (let y = 1; y < q / 2; y++) (p * y < q * x ? low : up).push([x, y]); return { low, up }; }
/** One rule on the symbol of a over n: 'mod' reduces a, 'two' removes all factors 2, 'flip' exchanges both. It gives the new pair, the sign and the reason, or a text that says why the rule does not apply. @param {string} rule @param {Pt} pair @returns {{ pair: Pt, sign: number, why: string } | string} */
export function rule(rule, [a, n]) {
  if (a === 0) return `(0/${n}) = 0: nothing to do`;
  if (a === 1) return `(1/${n}) = 1: nothing to do`;
  if (rule === 'mod') return a < n ? `${a} is smaller than ${n}` : { pair: [a % n, n], sign: 1, why: `${a} ≡ ${a % n} mod ${n}` };
  if (rule === 'two') { let k = 0; while (a % 2 === 0) { a /= 2; k++; } return k ? { pair: [a, n], sign: k % 2 && (n % 8 === 3 || n % 8 === 5) ? -1 : 1, why: `${k} × factor 2, ${n} ≡ ${n % 8} mod 8` } : `${a} is odd`; }
  if (a % 2 === 0) return `${a} is even: it cannot go down`;
  if (a > n) return `reduce ${a} first`;
  const both = a % 4 === 3 && n % 4 === 3; return { pair: [n, a], sign: both ? -1 : 1, why: both ? 'both are 3 mod 4' : `${a % 4 === 1 ? a : n} ≡ 1 mod 4` };
}
/** The partial sums of the Gauss sum: 0, then after each k the sum of (k/p) ζ^k. @param {number} p @returns {Pt[]} */
export const partial = (p) => { let z = /** @type {Pt} */ ([0, 0]); return [z, ...Array.from({ length: p - 1 }, (_, i) => { const k = i + 1, s = symbol(k, p), t = (2 * PI * k) / p; z = [z[0] + s * Math.cos(t), z[1] + s * Math.sin(t)]; return z; })]; };

/** The greatest common divisor. @param {number} a @param {number} b @returns {number} */
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const sgn = (/** @type {number} */ s) => (s < 0 ? '−1' : String(s)), WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 };
const hue = (/** @type {number} */ s) => (s > 0 ? 'blue' : s < 0 ? 'pink' : 'mute');
/** The frame of a figure in pixels. @param {any} P @param {number} [w] @param {number} [h] */
const frame = (P, w = 142, h = 126) => P.path(corners(-w / P.u, -h / P.u, (2 * w) / P.u, (2 * h) / P.u), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** The place number k of n on a circle with the radius r, from the right side on. @param {number} k @param {number} n @param {number} r @returns {Pt} */
const spot = (k, n, r) => [r * Math.cos((2 * PI * k) / n), r * Math.sin((2 * PI * k) / n)];

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Primes in the classes modulo m, coloured by the symbol of a.
  rows: {
    height: 300, last: 250,
    desc: 'Rows of points. Each row belongs to one class modulo m, and its points are the primes of this class up to 130. A prime is blue if a is a square modulo it, and pink if not.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let a = 5, m = 8; const change = () => { goals.update(); draw(); }, sa = fig.choice('qa-a', () => a, (/** @type {string} */ v) => { a = +v; change(); }), sm = fig.choice('qa-m', () => m, (/** @type {string} */ v) => { m = +v; change(); }), R = () => classes(a, m), pure = () => R().filter(({ list }) => list.every(([, s]) => s === list[0][1])).length;
      function draw() {
        sa(); sm(); fig.clear(); const Z = R(), n = Z.length, d = Math.min(40, 200 / n), y0 = ((n - 1) * d) / 2 + 8, X = (/** @type {number} */ p) => -106 + p * 1.8; frame(P);
        Z.forEach(({ r, list }, i) => { const y = y0 - i * d; P.path([[-108, y], [136, y]], { stroke: paint('line'), 'stroke-width': 0.8 }); P.text([-124, y], String(r), { ...mid('mute'), 'font-size': 12 }, 0, 4); for (const [p, s] of list) P.dot([X(p), y], 3.6, paint(hue(s))); }); for (const p of [50, 100]) P.text([X(p), -116], String(p), { ...mid('mute'), 'font-size': 12 }, 0, 4);
        const l = lines(fig, 312), k = pure(); l(48, `a = ${num(a)}, m = ${m}`, BOLD); l(84, `blue: ${num(a)} is a square mod p`, { ...START, ...mid('blue') }); l(108, `pink: ${num(a)} is not a square`, { ...START, ...mid('pink') }); l(156, `rows: ${n}`); l(180, `rows with one colour: ${k}`, bold(k === n ? 'green' : 'ink')); l(228, 'each row is a class p ≡ r mod m');
      }
      const all = () => pure() === R().length, start = (/** @type {number} */ x, /** @type {number} */ y) => () => { a = x; m = y; }, need = (/** @type {number} */ x) => (a === x ? '' : `take $a=${x}$.`);
      const goals = fig.goals({
        state: () => [a, m],
        targets: [
          { goal: 'Take $a=-1$. Find an $m$ for which each row has only one colour.', setup: start(-1, 5), check: () => need(-1) || all() || 'at least one row has two colours.', hint: 'Compare the primes $5,13,17$ with the primes $3,7,11$.', why: 'The primes $p\\equiv1\\bmod4$ are blue, and the primes $p\\equiv3\\bmod4$ are pink. Every multiple of $4$ works too, because its classes are smaller.' },
          { goal: 'Take $a=5$. Find the smallest $m$ for which each row has only one colour.', setup: start(5, 8), check: () => need(5) || (!all() ? 'at least one row has two colours.' : m === 5 || 'a smaller $m$ works too.'), hint: 'Look at the last digits of the blue primes.', why: 'The number $5$ is a square modulo $p$ if $p\\equiv1$ or $4\\bmod5$. And these are exactly the squares modulo $5$! This is the pattern that we want to understand.' },
          { goal: 'Take $a=3$. Find an $m\\lt12$ for which each row has only one colour.', setup: start(3, 8), impossible: true, check: () => need(3) || (m >= 12 ? '$m$ is not smaller than $12$.' : 'at least one row has two colours.'), why: 'For $m=12$ there are two blue rows, $1$ and $11$. No smaller $m$ separates them from the pink rows $5$ and $7$. So $a=3$ needs $m=4a$, but $a=5$ needs only $m=a$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The powers of a residue.
  wheel: {
    height: 300, last: 250,
    desc: 'The numbers 1 to p − 1 on a circle. Arrows lead from 1 to g, to g squared and so on, until 1 is reached again. The numbers on this path are blue.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'qb-g', 3, () => change()); let p = 13; const change = () => { goals.update(); draw(); }, show = fig.choice('qb-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), W = () => powers(S.v, p);
      function draw() {
        show(); S.show(num(S.v)); fig.clear(); frame(P); const w = W(), z = (/** @type {number} */ a, r = 88) => spot(a - 1, p - 1, r); P.ring([0, 0], 88, { stroke: paint('line'), 'stroke-width': 1 }); w.forEach((a, i) => { const b = w[(i + 1) % w.length], A = z(a), B = z(b), d = Math.hypot(B[0] - A[0], B[1] - A[1]), t = d > 20 ? (d - 6) / d : 1; arrow(P, A, [(B[0] - A[0]) * t, (B[1] - A[1]) * t], paint('blue'), undefined, 1.8); });
        for (let a = 1; a < p; a++) { P.dot(z(a), a === S.v ? 6 : 4.5, paint(a === S.v ? 'yellow' : w.includes(a) ? 'blue' : 'mute'), WHITE); P.text(z(a, 107), String(a), { ...(w.includes(a) ? BOLD : {}), 'text-anchor': 'middle', 'font-size': 13 }, 0, 5); }
        const l = lines(fig, 312); l(48, `p = ${p}, g = ${S.v}`, bold('yellow')); l(84, 'powers of g:'); for (let i = 0; i < w.length; i += 6) l(108 + 4 * i, w.slice(i, i + 6).join(', ') + (i + 6 < w.length ? ',' : ''), { ...START, ...mid('blue') }); l(204, `order of g: ${w.length}`, BOLD); l(228, w.length === p - 1 ? 'all numbers are reached' : `${p - 1 - w.length} of ${p - 1} are not reached`);
      }
      const start = (/** @type {number} */ q, /** @type {number} */ g) => () => { p = q; S.v = g; }, need = (/** @type {number} */ q) => (p === q ? '' : `take $p=${q}$.`), now = () => `the order is $${W().length}$.`;
      const goals = fig.goals({
        state: () => [p, S.v],
        targets: [
          { goal: 'Take $p=13$. Find a number of order $4$.', setup: start(13, 3), check: () => need(13) || W().length === 4 || now(), hint: 'The square of such a number has the order $2$, so it is $12\\equiv-1$.', why: 'The numbers $5$ and $8$ have the order $4$. Both satisfy $g^2\\equiv-1$: so $-1$ is a square modulo $13$.' },
          { goal: 'Take $p=19$. Find a $g$ whose powers reach all numbers.', setup: start(19, 7), check: () => need(19) || W().length === 18 || now(), hint: 'Try the small numbers first.', why: 'The numbers $2$, $3$ and $10$ do it, and outside of the slider also $13$, $14$ and $15$. In general there are $\\varphi(p-1)$ of them, as we see below.' },
          { goal: 'Take $p=13$. Find a number of order $5$.', setup: start(13, 3), impossible: true, check: () => need(13) || now(), why: 'The orders that occur are $1,2,3,4,6,12$. The order divides $p-1=12$: the powers of $g$ are a subgroup, and we use the theorem of Lagrange.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The points (x, x²) modulo p.
  squares: {
    height: 300, last: 250,
    desc: 'Points at x and the rest of x squared modulo p. Horizontal lines at the heights a, b and ab. A line contains two points if its number is a square, and none if not. The ends of the lines for a and b can be dragged.',
    draw(fig) {
      const U = 16, P = fig.plane(152, 140, U, 142 / U, 126 / U); let p = 13, a = 3, b = 5; const change = () => { goals.update(); draw(); }, show = fig.choice('qc-p', () => p, (/** @type {string} */ v) => { p = +v; a = Math.min(a, p - 1); b = Math.min(b, p - 1); change(); }), at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x - (p - 1) / 2, y - (p - 1) / 2]);
      function draw() {
        show(); fig.clear(); frame(P); const c = (a * b) % p, h = (p - 1) / 2; for (let i = 0; i < p; i++) { P.path([at(i, 0), at(i, p - 1)], { stroke: paint('line'), 'stroke-width': 0.6 }); P.path([at(0, i), at(p - 1, i)], { stroke: paint('line'), 'stroke-width': 0.6 }); if (i % 2 === 0) { P.text(at(i, -1), String(i), { ...mid('mute'), 'font-size': 12 }, 0, 4); P.text(at(-1, i), String(i), { ...mid('mute'), 'font-size': 12 }, 0, 4); } }
        for (const [y, col] of /** @type {[number, string][]} */ ([[c, 'green'], [b, 'violet'], [a, 'yellow']])) P.path([at(0, y), [h + 1, y - h]], { stroke: paint(col), 'stroke-width': 2.5, 'stroke-dasharray': col === 'green' ? '6 4' : 'none' });
        for (let x = 0; x < p; x++) P.dot(at(x, (x * x) % p), 4.5, paint('blue'), WHITE);
        for (const [k, y, col, set] of /** @type {[string, number, string, (v: number) => void][]} */ ([['b', b, 'violet', (v) => { b = v; }], ['a', a, 'yellow', (v) => { a = v; }]])) P.drag(k, `the number ${k}`, [h + 1, y - h], { step: 1, vert: true, r: 7, color: paint(col), ok: (/** @type {Pt} */ w) => w[1] >= 1 - h && w[1] <= h, say: (/** @type {Pt} */ w) => `${k} = ${w[1] + h}` }, (/** @type {Pt} */ w) => { set(w[1] + h); change(); });
        const l = lines(fig, 312), T = (/** @type {number} */ v) => { const s = solutions(v, p); return s.length ? `x = ${s.join(' or ')}` : 'no solution'; }; l(48, `p = ${p}`, BOLD); l(84, `x² ≡ a = ${a}:`, bold('yellow')); l(108, T(a)); l(144, `x² ≡ b = ${b}:`, bold('violet')); l(168, T(b)); l(204, `x² ≡ ab ≡ ${c}:`, bold('green')); l(228, T(c));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { p = 13; a = x; b = y; }, no = () => symbol(a, p) < 0 && symbol(b, p) < 0;
      const goals = fig.goals({
        state: () => [p, a, b],
        targets: [
          { goal: 'Take $p=13$. Choose $a$ such that $x=6$ is a solution of $x^2\\equiv a$.', setup: start(3, 5), check: () => (p !== 13 ? 'take $p=13$.' : a === 10 || '$x=6$ is not a solution.'), hint: 'Divide $36$ by $13$.', why: '$36=2\\cdot13+10$, so $a=10$. The other solution is $x=7\\equiv-6$. The picture is symmetric because $x$ and $-x$ have the same square.' },
          { goal: 'Take $p=11$. Find an $a$ for which both $a$ and $-a\\equiv11-a$ have no solution, or choose another prime where this happens.', setup: start(3, 5), check: () => (symbol(a, p) > 0 ? '$a$ is a square.' : symbol(-a, p) < 0 || '$-a$ is a square.'), hint: 'Compare the heights $a$ and $p-a$. Is the picture symmetric in the vertical direction?', why: 'This works for $p=13$, for example with $a=2$. There $-1$ is a square, so $a$ and $-a$ behave in the same way. For $p=11$ exactly one of $a$ and $-a$ is a square.' },
          { goal: 'Find $a$ and $b$ without solutions such that also $ab$ has no solution.', setup: start(3, 5), impossible: true, check: () => (!no() ? 'both $a$ and $b$ must have no solution.' : '$ab$ is a square.'), why: 'Both are odd powers of a primitive root: $a=g^i$ and $b=g^j$. Then $ab=g^{i+j}$ has an even exponent, so it is a square.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Square roots of −1 and 2 on the wheel of exponents.
  roots: {
    height: 300, last: 250,
    desc: 'The numbers 1 to p − 1 on a circle, now in the order of the powers of a primitive root, from 1 on the right side. A yellow line leads to the number x, and a blue line to its square, which has twice the angle. The number −1 lies on the left side.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'qd-x', 3, () => change()), G = /** @type {Record<number, number>} */ ({ 11: 2, 13: 2, 17: 3, 23: 5 }); let p = 13; const change = () => { goals.update(); draw(); }, show = fig.choice('qd-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), sq = () => (S.v * S.v) % p, y = () => (S.v + inverse(S.v, p)) % p, neg = (/** @type {number} */ a) => (a === p - 1 ? `${a} ≡ −1` : String(a));
      function draw() {
        show(); S.show(num(S.v)); fig.clear(); frame(P); const w = powers(G[p], p), z = (/** @type {number} */ a, r = 88) => spot(w.indexOf(a), p - 1, r); P.ring([0, 0], 88, { stroke: paint('line'), 'stroke-width': 1 }); P.path([[0, 0], z(S.v)], { stroke: paint('yellow'), 'stroke-width': 2 }); P.path([[0, 0], z(sq())], { stroke: paint('blue'), 'stroke-width': 2 });
        for (const a of w) { P.dot(z(a), a === S.v || a === sq() ? 6 : 4, paint(a === S.v ? 'yellow' : a === sq() ? 'blue' : a === p - 1 ? 'pink' : 'mute'), WHITE); P.text(z(a, 107), String(a), { ...mid(a === p - 1 ? 'pink' : 'ink'), 'font-size': 13 }, 0, 5); }
        const l = lines(fig, 312); l(48, `p = ${p}, x = ${S.v}`, bold('yellow')); l(72, `x² ≡ ${neg(sq())}`, bold('blue')); l(120, `1/x ≡ ${inverse(S.v, p)}`); l(144, `x + 1/x ≡ ${y()}`); l(168, `(x + 1/x)² ≡ ${neg((y() * y()) % p)}`, BOLD); l(216, `p − 1 = ${p - 1}`);
      }
      const start = (/** @type {number} */ q, /** @type {number} */ x) => () => { p = q; S.v = x; }, need = (/** @type {number} */ q) => (p === q ? '' : `take $p=${q}$.`);
      const goals = fig.goals({
        state: () => [p, S.v],
        targets: [
          { goal: 'Take $p=13$. Find an $x$ with $x^2\\equiv-1$.', setup: start(13, 3), check: () => need(13) || sq() === 12 || `$x^2\\equiv${sq()}$.`, hint: 'The square has twice the angle. So $x$ must lie at a quarter of the circle.', why: 'The numbers $5$ and $8$ lie at the top and at the bottom of the circle. There are such places because $p-1=12$ is divisible by $4$.' },
          { goal: 'Take $p=17$. Find an $x$ with $\\bigl(x+\\frac1x\\bigr)^2\\equiv2$.', setup: start(17, 3), check: () => need(17) || (y() * y()) % p === 2 || `the square is $${(y() * y()) % p}$.`, hint: '$\\bigl(x+\\frac1x\\bigr)^2=x^2+2+\\frac1{x^2}$. When is $x^2+\\frac1{x^2}=0$?', why: 'We need $x^4\\equiv-1$, so $x$ lies at an odd multiple of an eighth of the circle: $x=2,8,9$ or $15$. Then $x+\\frac1x$ is $6$ or $11$, a square root of $2$.' },
          { goal: 'Take $p=11$. Find an $x$ with $x^2\\equiv-1$.', setup: start(11, 3), impossible: true, check: () => need(11) || `$x^2\\equiv${sq()}$.`, why: 'A quarter of the circle would be the exponent $\\frac{10}4$, and this is not an integer. So $-1$ is not a square modulo $11$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Gauss's lemma.
  half: {
    height: 300, last: 250,
    desc: 'For each j up to (p − 1)/2 a point at the height of the rest of ja modulo p. Points in the upper half are pink, and an arrow reflects them into the lower half. Afterwards each height in the lower half occurs exactly once.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'qe-a', 5, () => change()); let p = 13; const change = () => { goals.update(); draw(); }, show = fig.choice('qe-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), H = () => half(S.v, p), mu = () => H().filter((h) => h.up).length;
      function draw() {
        show(); S.show(num(S.v)); fig.clear(); frame(P); const n = (p - 1) / 2, X = (/** @type {number} */ j) => -100 + (j - 0.5) * (230 / n), Y = (/** @type {number} */ r) => -98 + (r * 212) / p; for (let r = 1; r < p; r++) { P.path([[-108, Y(r)], [134, Y(r)]], { stroke: paint('line'), 'stroke-width': 0.6 }); if (p < 20) P.text([-124, Y(r)], String(r), { ...mid('mute'), 'font-size': 12 }, 0, 4); }
        P.path([[-138, Y(p / 2)], [138, Y(p / 2)]], { stroke: paint('green'), 'stroke-width': 2, 'stroke-dasharray': '6 4' });
        H().forEach((h, i) => { const x = X(i + 1); if (h.up) { const d = Y(h.r) - Y(h.s) - 6; if (d > 10) arrow(P, [x, Y(h.r)], [0, -d], paint('pink'), undefined, 1.8); P.dot([x, Y(h.r)], 6, paint('pink'), WHITE); P.dot([x, Y(h.s)], 5, 'var(--inset)', { stroke: paint('pink'), 'stroke-width': 2.2 }); } else P.dot([x, Y(h.r)], 6, paint('blue'), WHITE); P.text([x, -113], String(i + 1), { ...mid('mute'), 'font-size': 12 }, 0, 4); });
        const l = lines(fig, 312), m = mu(), s = H().map((h) => h.s); l(48, `p = ${p}, a = ${S.v}`, BOLD); l(84, 'heights after the reflection:'); l(108, s.join(', ')); l(156, `points in the upper half: ${m}`, bold('pink')); l(180, `(−1)^{${m}} = ${m % 2 ? '−1' : '1'}`, BOLD); l(216, `${S.v} is ${symbol(S.v, p) > 0 ? '' : 'not '}a square mod ${p}`);
      }
      const start = (/** @type {number} */ q, /** @type {number} */ a) => () => { p = q; S.v = a; }, need = (/** @type {number} */ q) => (p === q ? '' : `take $p=${q}$.`);
      const goals = fig.goals({
        state: () => [p, S.v],
        targets: [
          { goal: 'Take $p=13$. Find an $a$ with exactly two points in the upper half.', setup: start(13, 5), check: () => need(13) || mu() === 2 || `there are $${mu()}$.`, hint: 'Small numbers $a$ stay long in the lower half.', why: 'For $a=3$ the points are $3,6,9,12,2,5$, and $9$ and $12$ lie in the upper half. So there are two points, an even number, and $3$ is a square modulo $13$: $4^2=16\\equiv3$. We see below why this fits. The only other number with exactly two points is $a=9$.' },
          { goal: 'Take $p=11$. Find an $a$ for which all points lie in the upper half.', setup: start(11, 5), check: () => need(11) || mu() === 5 || `there are $${mu()}$ points in the upper half.`, hint: 'The first point has the height $a$, the second one has $2a$ or $2a-11$, and so on.', why: 'For $a=10\\equiv-1$ the heights are $10,9,8,7,6$. For each $p$ the number $-1$ sends all $\\frac{p-1}2$ points to the upper half. With the lemma below this gives $\\bigl(\\frac{-1}p\\bigr)$ once more.' },
          { goal: 'Find $p$ and $a$ for which two points have the same height after the reflection.', setup: start(13, 5), impossible: true, check: () => 'all heights are different.', why: 'If $ia\\equiv\\pm ja$, then $p$ divides $i\\mp j$. But $0\\lt i+j\\lt p$ and $|i-j|\\lt p$, so $i=j$. This is the heart of the proof below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The rectangle of Eisenstein.
  rect: {
    height: 300, last: 250,
    desc: 'The integer points inside a rectangle with the sides p/2 and q/2, divided by the diagonal from the lower left corner. Points below the diagonal are blue, points above it are green.',
    draw(fig) {
      const L = [3, 5, 7, 11, 13, 17, 19, 23], U = 21, P = fig.plane(152, 140, U, 142 / U, 126 / U), A = slider(fig, 'qf-p', 4, () => change()), B = slider(fig, 'qf-q', 5, () => change()), change = () => { goals.update(); draw(); }, p = () => L[A.v], q = () => L[B.v], N = () => points(p(), q());
      function draw() {
        A.show(num(p())); B.show(num(q())); fig.clear(); frame(P); const x0 = -6.3, y0 = -5.75, z = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([x0 + x, y0 + y]), l = lines(fig, 312), P0 = p(), Q0 = q(), { low, up } = N(); P.path([z([0, 0]), z([P0 / 2, 0]), z([P0 / 2, Q0 / 2]), z([0, Q0 / 2])], { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-width': 1.5 });
        l(48, `p = ${P0}, q = ${Q0}`, BOLD); if (P0 === Q0) { l(96, 'choose two different primes', bold('pink')); return; }
        P.path([z([0, 0]), z([P0 / 2, Q0 / 2])], { stroke: paint('yellow'), 'stroke-width': 2 }); for (const w of low) P.dot(z(w), 4, paint('blue')); for (const w of up) P.dot(z(w), 4, paint('green'));
        l(84, `below: ${low.length} ${low.length === 1 ? 'point' : 'points'}`, bold('blue')); l(108, `(${Q0}/${P0}) = ${sgn(symbol(Q0, P0))}`, bold('blue')); l(144, `above: ${up.length} ${up.length === 1 ? 'point' : 'points'}`, bold('green')); l(168, `(${P0}/${Q0}) = ${sgn(symbol(P0, Q0))}`, bold('green')); const s = low.length + up.length; l(204, `together: ${(P0 - 1) / 2} · ${(Q0 - 1) / 2} = ${s}`); l(228, `product of the symbols: ${s % 2 ? '−1' : '1'}`, BOLD);
      }
      const start = () => { A.v = 4; B.v = 5; }, two = () => (p() === q() ? 'choose two different primes.' : ''), odd = () => [N().low.length % 2, N().up.length % 2];
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Make both numbers of points odd.', setup: start, check: () => two() || (odd()[0] && odd()[1] ? true : 'at least one of the numbers is even.'), hint: 'Begin with the smallest primes.', why: 'Now both symbols are $-1$, and their product is $1$. For $p=3$ and $q=5$ there is one point on each side.' },
          { goal: 'Make the two symbols different.', setup: start, check: () => two() || odd()[0] !== odd()[1] || 'both symbols are equal.', hint: 'The rectangle must contain an odd number of points.', why: 'The number of all points is $\\frac{p-1}2\\cdot\\frac{q-1}2$. It is odd exactly if both factors are odd, that is, if $p\\equiv q\\equiv3\\bmod4$.' },
          { goal: 'Take $p=13$. Make the two symbols different.', setup: start, impossible: true, check: () => (p() !== 13 ? 'take $p=13$.' : two() || 'both symbols are equal.'), why: 'For $p=13$ the rectangle has $6$ columns. So the number of points is even, for each $q$. The same is true for all $p\\equiv1\\bmod4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The symbol of a depends on p modulo 4a.
  circle: {
    height: 300, last: 250,
    desc: 'The classes modulo 4|a| on a circle. A class that contains primes is blue if a is a square modulo these primes, and pink if not. The class of the chosen prime is yellow, and a dashed line leads to the class of the opposite sign.',
    draw(fig) {
      const L = primes(100), P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'qg-p', 2, () => change()); let a = 5; const change = () => { goals.update(); draw(); }, show = fig.choice('qg-a', () => a, (/** @type {string} */ v) => { a = +v; change(); }), n = () => 4 * Math.abs(a), p = () => L[S.v], of = (/** @type {number} */ r) => { const q = primes(400).find((x) => x % n() === mod(r, n()) && a % x); return q ? symbol(a, q) : 0; };
      function draw() {
        show(); S.show(num(p())); fig.clear(); frame(P); const N = n(), z = (/** @type {number} */ r, R = 88) => spot(r, N, R), r = p() % N, ok = a % p() !== 0; P.ring([0, 0], 88, { stroke: paint('line'), 'stroke-width': 1 }); if (ok) P.path([z(r), z(N - r)], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        for (let k = 0; k < N; k++) { const s = gcd(k, N) === 1 ? of(k) : 0; if (ok && k === r) P.ring(z(k), 10, { stroke: paint('yellow'), 'stroke-width': 2.5 }); P.dot(z(k), s ? 6 : 2.5, paint(hue(s))); if (s) P.text(z(k, 110), String(k), { ...mid('ink'), 'font-size': 13 }, 0, 5); }
        const l = lines(fig, 312); l(48, `a = ${num(a)}, classes mod ${N}`, BOLD); l(84, `p = ${p()}`, bold('yellow')); if (!ok) { l(108, `${p()} divides ${num(a)}`); return; } l(108, `p ≡ ${r}, −p ≡ ${N - r}`); l(144, `${num(a)} is ${symbol(a, p()) > 0 ? 'a square' : 'not a square'} mod ${p()}`, bold(hue(symbol(a, p())))); l(204, 'blue: square', { ...START, ...mid('blue') }); l(228, 'pink: not a square', { ...START, ...mid('pink') });
      }
      const start = (/** @type {number} */ x, /** @type {number} */ i) => () => { a = x; S.v = i; };
      const goals = fig.goals({
        state: () => [a, S.v],
        targets: [
          { goal: 'Take $a=5$. Find a prime $p\\equiv3\\bmod4$ for which $5$ is a square modulo $p$.', setup: start(5, 2), check: () => (a !== 5 ? 'take $a=5$.' : p() % 4 !== 3 ? '$p$ is not $3$ modulo $4$.' : symbol(5, p()) > 0 || '$5$ is not a square modulo $p$.'), hint: 'Look for blue classes that are $3$ modulo $4$.', why: 'The classes $11$ and $19$ modulo $20$ are blue, for example $p=11$ with $4^2=16\\equiv5$. For $a=5$ only the class modulo $5$ matters, because $5\\equiv1\\bmod4$.' },
          { goal: 'Find an $a$ for which the classes of $p$ and $-p$ always have different colours.', setup: start(5, 2), check: () => a < 0 || 'the classes of $p$ and $-p$ have the same colour.', hint: 'The dashed line connects the two classes. Try the other values of $a$.', why: 'This happens for negative $a$. For $a=-1$ the classes modulo $4$ are $1$ (blue) and $3$ (pink).' },
          { goal: 'Take a positive $a$. Find a prime for which the classes of $p$ and $-p$ have different colours.', setup: start(3, 2), impossible: true, check: () => (a < 0 ? 'take a positive $a$.' : a % p() === 0 ? '$p$ divides $a$.' : 'both classes have the same colour.'), why: 'Euler found this rule by examples: for $a\\gt0$ the primes $p\\equiv\\pm q\\bmod4a$ have the same symbol. It is equivalent to the reciprocity law.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Jacobi symbol on the classes modulo a product of two primes.
  grid: {
    height: 300, last: 250,
    desc: 'The numbers 0 to n − 1 in a table: the column is the rest modulo the first prime factor of n, the row is the rest modulo the second one. Cells with the symbol 1 are blue, cells with −1 are pink, and squares that are coprime to n have a thick green frame.',
    draw(fig) {
      const U = 33, P = fig.plane(152, 140, U, 142 / U, 126 / U), K = /** @type {Record<number, Pt>} */ ({ 15: [3, 5], 21: [3, 7], 35: [5, 7] }); let n = 15, w = /** @type {Pt} */ ([-1, 0]); const change = () => { goals.update(); draw(); }, show = fig.choice('qh-n', () => n, (/** @type {string} */ v) => { n = +v; const [s, t] = K[n]; w = [Math.max(-(s - 1) / 2, Math.min((s - 1) / 2, w[0])), Math.max(-(t - 1) / 2, Math.min((t - 1) / 2, w[1]))]; change(); }), num2 = (/** @type {Pt} */ z) => { const [s, t] = K[n], x = z[0] + (s - 1) / 2, y = z[1] + (t - 1) / 2; for (let a = 0; a < n; a++) if (a % s === x && a % t === y) return a; return 0; }, a = () => num2(w), sq = (/** @type {number} */ v) => solutions(v, n).length > 0;
      function draw() {
        show(); fig.clear(); frame(P); const [s, t] = K[n]; for (const ring of [false, true]) for (let x = 0; x < s; x++) for (let y = 0; y < t; y++) { const z = /** @type {Pt} */ ([x - (s - 1) / 2, y - (t - 1) / 2]), v = num2(z), e = symbol(v, n), good = e !== 0 && sq(v); if (!ring) P.path(corners(z[0] - 0.46, z[1] - 0.46, 0.92, 0.92), { close: 1, fill: e ? wash(hue(e), 32) : 'none', stroke: paint('line') }); else if (good) P.path(corners(z[0] - 0.42, z[1] - 0.42, 0.84, 0.84), { close: 1, fill: 'none', stroke: paint('green'), 'stroke-width': 3 }); if (ring && (z[0] !== w[0] || z[1] !== w[1])) P.text(z, String(v), { ...mid(e ? 'ink' : 'mute'), 'font-size': 13 }, 0, 5); }
        P.drag('a', 'the number a', w, { step: 1, r: 11, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= (s - 1) / 2 && Math.abs(z[1]) <= (t - 1) / 2, say: (/** @type {Pt} */ z) => `a = ${num2(z)}` }, (/** @type {Pt} */ z) => { w = z; change(); }); P.text(w, String(a()), { fill: 'var(--on-accent)', 'font-size': 13, 'font-weight': 700, 'pointer-events': 'none' }, 0, 5);
        const l = lines(fig, 312), v = a(), S = symbol(v, n), r = solutions(v, n); l(48, `n = ${s} · ${t}, a = ${v}`, bold('yellow')); l(84, `(${v}/${s}) = ${sgn(symbol(v, s))}`); l(108, `(${v}/${t}) = ${sgn(symbol(v, t))}`); l(132, `(${v}/${n}) = ${sgn(S)}`, bold(hue(S) === 'mute' ? 'ink' : hue(S))); l(168, r.length ? `x² ≡ ${v} has the solutions` : `x² ≡ ${v} has no solution`); if (r.length) l(192, r.join(', '), bold('green'));
      }
      const start = (/** @type {number} */ m, /** @type {Pt} */ z) => () => { n = m; w = z; }, need = (/** @type {number} */ m) => (n === m ? '' : `take $n=${m}$.`), S = () => symbol(a(), n);
      const goals = fig.goals({
        state: () => [n, ...w],
        targets: [
          { goal: 'Take $n=15$. Find an $a$ with $\\bigl(\\frac a{15}\\bigr)=1$ that is not a square.', setup: start(15, [-1, 0]), check: () => need(15) || (S() !== 1 ? 'the symbol is not $1$.' : !sq(a()) || '$a$ is a square.'), hint: 'A blue cell without a green frame. Both symbols must be $-1$.', why: 'The numbers $2$ and $8$ are blue, but they are not squares: they are not squares modulo $3$. The two signs $-1$ cancel in the product.' },
          { goal: 'Take $n=21$. Find an $a\\ne1$, coprime to $21$, that is a square.', setup: start(21, [-1, 0]), check: () => need(21) || (S() === 0 ? '$a$ and $21$ have a common factor.' : a() === 1 ? 'choose another number than $1$.' : sq(a()) || '$a$ is not a square.'), hint: 'Take the square of a number that is coprime to $21$.', why: 'The numbers $1,4,16$ are the squares. Each has four square roots, two choices modulo $3$ and two modulo $7$.' },
          { goal: 'Find $n$ and $a$ such that $a$ is a square with the symbol $-1$.', setup: start(15, [-1, 0]), impossible: true, check: () => (S() !== -1 ? 'the symbol is not $-1$.' : '$a$ is not a square.'), why: 'A square modulo $n$ is a square modulo each prime factor. So all symbols in the product are $1$ or $0$. A symbol $-1$ proves that $a$ is not a square, but a symbol $1$ proves nothing.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The algorithm for the Jacobi symbol.
  machine: {
    height: 300, last: 250,
    desc: 'Two bars for each step of the calculation, one for the upper number and one for the lower number of the symbol. Their lengths show the number of digits in base 2. Over several steps the bars become shorter.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), FROM = /** @type {Record<string, Pt>} */ ({ a: [29, 53], b: [1001, 9907], c: [91, 221] }); let k = 'a', H = /** @type {{ pair: Pt, sign: number, why: string }[]} */ ([]), msg = ''; const change = () => { goals.update(); draw(); }, last = () => (H.length ? H[H.length - 1] : { pair: FROM[k], sign: 1, why: '' }), sign = () => H.reduce((s, h) => s * h.sign, 1), end = () => last().pair[0] < 2, show = fig.choice('qi-s', () => k, (/** @type {string} */ v) => { k = v; H = []; msg = ''; change(); });
      fig.press('qi-r', (/** @type {string} */ v) => { if (v === 'back') { if (H.length) { H.pop(); msg = ''; } else msg = 'this is the start'; } else { const r = rule(v, last().pair); if (typeof r === 'string') msg = r; else { H.push(r); msg = ''; } } change(); });
      function draw() {
        show(); fig.clear(); frame(P); const rows = [FROM[k], ...H.map((h) => h.pair)], big = Math.log2(FROM[k][1] + 1), W = 252, len = (/** @type {number} */ x) => (W * Math.log2(x + 1)) / big; rows.forEach(([a, n], i) => { const y = 112 - 14.5 * i, on = i === rows.length - 1; if (a) P.path(corners(-126, y, len(a), 5), { close: 1, fill: on ? paint('yellow') : wash('yellow', 45), stroke: 'none' }); P.path(corners(-126, y - 5, len(n), 5), { close: 1, fill: on ? paint('blue') : wash('blue', 45), stroke: 'none' }); });
        const l = lines(fig, 312), [a, n] = last().pair, [b, m] = FROM[k], s = sign(), pre = s < 0 ? '−' : ''; l(48, `(${b}/${m})`, BOLD); l(84, end() ? `= ${pre}(${a}/${n}) = ${a ? sgn(s) : 0}` : `= ${pre}(${a}/${n})`, bold(end() ? 'green' : 'yellow')); if (H.length && !msg) { l(120, `last step: ${last().sign < 0 ? 'the sign changes' : 'the same sign'}`); l(144, last().why); } if (msg) l(120, msg, bold('pink')); l(192, `steps: ${H.length}`); l(228, 'yellow: top', { ...START, ...mid('yellow') }); l(250, 'blue: bottom', { ...START, ...mid('blue') });
      }
      const start = (/** @type {string} */ v) => () => { k = v; H = []; msg = ''; };
      const goals = fig.goals({
        state: () => [k, H.length, sign(), ...last().pair, msg],
        targets: [
          { goal: 'Start with $\\bigl(\\frac{29}{53}\\bigr)$. Use the rules until the top is $1$.', setup: start('a'), check: () => (k !== 'a' ? 'start with $\\bigl(\\frac{29}{53}\\bigr)$.' : last().pair[0] === 1 || `the top is $${last().pair[0]}$.`), hint: 'Exchange both numbers, then reduce, then take out the factors $2$. Repeat.', why: 'The result is $1$, so $29$ is a square modulo $53$. The calculation does not find a square root.' },
          { goal: 'Find a start for which the symbol is $0$, and show it with the rules.', setup: start('a'), check: () => last().pair[0] === 0 || 'the top is not $0$.', hint: 'The two numbers must have a common factor.', why: '$91=7\\cdot13$ and $221=13\\cdot17$. The steps are those of the Euclidean algorithm with extra factors $2$. At the end the bottom is the greatest common divisor, here $13$.' },
          { goal: 'Start with $\\bigl(\\frac{1001}{9907}\\bigr)$. Reach the top $1$ with the result $1$.', setup: start('b'), impossible: true, check: () => (k !== 'b' ? 'start with $\\bigl(\\frac{1001}{9907}\\bigr)$.' : last().pair[0] !== 1 ? `the top is $${last().pair[0]}$.` : 'the result is $-1$.'), why: 'Each rule is an equation between symbols, so each way leads to the same result $-1$. The number $9907$ is prime, and $1001$ is not a square modulo $9907$. We did not need that $1001=7\\cdot11\\cdot13$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Partial sums of the Gauss sum.
  sum: {
    height: 300, last: 250,
    desc: 'A path in the complex plane from 0. Step number k has the length 1 and the direction of the k-th power of the p-th root of unity, or the opposite direction if k is not a square. The path ends on a circle with the radius square root of p, on the real or on the imaginary axis.',
    draw(fig) {
      const L = [3, 5, 7, 11, 13, 17, 19, 23, 29], U = 19, P = fig.plane(152, 140, U, 142 / U, 126 / U), S = slider(fig, 'qj-p', 4, () => change()), change = () => { goals.update(); draw(); }, p = () => L[S.v];
      function draw() {
        S.show(num(p())); fig.clear(); frame(P); const W = 142 / U, H = 126 / U, z = partial(p()), e = z[z.length - 1]; P.path([[-W, 0], [W, 0]], { stroke: paint('line') }); P.path([[0, -H], [0, H]], { stroke: paint('line') }); P.ring([0, 0], Math.sqrt(p()), { stroke: paint('green'), 'stroke-width': 1.5 });
        for (let k = 1; k < z.length; k++) arrow(P, z[k - 1], [z[k][0] - z[k - 1][0], z[k][1] - z[k - 1][1]], paint(hue(symbol(k, p()))), undefined, 1.8); P.dot([0, 0], 3.5, paint('ink')); P.dot(e, 6, paint('yellow'), WHITE);
        const l = lines(fig, 312), re = Math.abs(e[1]) < 1e-9, r = `√${p()} ≈ ${Math.sqrt(p()).toFixed(3)}`; l(48, `p = ${p()} ≡ ${p() % 4} mod 4`, BOLD); l(84, re ? `sum: ${e[0].toFixed(3)}` : `sum: ${e[1].toFixed(3)} · i`, bold('yellow')); l(108, `green circle: ${r}`, { ...START, ...mid('green') }); l(144, `(sum)² = ${re ? '' : '−'}${p()}`, BOLD); l(192, 'blue: k is a square', { ...START, ...mid('blue') }); l(216, 'pink: k is not a square', { ...START, ...mid('pink') });
      }
      const start = () => { S.v = 4; }, e = () => partial(p())[p() - 1];
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a prime for which the path ends on the imaginary axis.', setup: start, check: () => Math.abs(e()[0]) < 1e-9 || 'it ends on the real axis.', hint: 'Compare the primes $1$ and $3$ modulo $4$.', why: 'For $p\\equiv3\\bmod4$ the numbers $k$ and $-k$ have opposite signs, and $\\zeta^k-\\zeta^{-k}$ is purely imaginary. So the whole sum is.' },
          { goal: 'Find the smallest prime for which the path ends at a distance of more than $4$ from $0$.', setup: () => { S.v = 1; }, check: () => (Math.hypot(...e()) <= 4 ? `the distance is $${Math.hypot(...e()).toFixed(3)}$.` : p() === 17 || 'a smaller prime works too.'), hint: 'The end lies on the green circle.', why: 'The distance is $\\sqrt p$, so we need $p\\gt16$. A path of $16$ steps could end at the distance $16$, but the signs keep it near $0$.' },
          { goal: 'Find a prime for which the path does not end on the green circle.', setup: start, impossible: true, check: () => 'it ends on the circle.', why: 'The square of the sum is $p$ or $-p$, as the theorem below says. So its distance from $0$ is always $\\sqrt p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
