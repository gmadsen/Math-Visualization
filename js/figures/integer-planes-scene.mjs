// ABOUTME: The figures of the algebraic number theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/integer-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. A number
// a + b√d is the pair [a, b]. For d < 0 it is drawn where it stands in the
// complex plane, at the height b√|d|.

import { add, box, num, sub } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, R5 = Math.sqrt(5);
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const frame = (/** @type {any} */ P, /** @type {number} */ a, /** @type {number} */ b) => P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
const mod = (/** @type {number} */ x, /** @type {number} */ m) => ((x % m) + m) % m;
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
/** The number a + b·root in words, for example 1 − 2√−5 or (1 + √−3)/2. @param {Pt} z @param {string} root @returns {string} */
export function name([a, b], root) {
  if (!Number.isInteger(a) || !Number.isInteger(b)) { const s = name([2 * a, 2 * b], root); return (a && b ? `(${s})` : s) + '/2'; }
  const im = (Math.abs(b) === 1 ? '' : num(Math.abs(b))) + root;
  return !b ? num(a) : !a ? (b < 0 ? '−' : '') + im : num(a) + (b < 0 ? ' − ' : ' + ') + im;
}
/** The norm a² − d b². @param {Pt} z @param {number} d */
export const norm = ([a, b], d) => a * a - d * b * b;
/** @param {Pt} z @param {Pt} w @param {number} d @returns {Pt} */
export const times = ([a, b], [x, y], d) => [a * x + d * b * y, a * y + b * x];

// ── Ideals of Z[√−5] ─────────────────────────────────────────────────────
/** @typedef {{ m: number, r: number, s: number }} Ideal  all k·(m, 0) + l·(r, s) */
/** The ideal that some numbers generate. @param {Pt[]} gens @returns {Ideal} */
export function ideal(gens) {
  /** @type {Pt} */ let low = [0, 0]; let m = 0;
  for (const g of gens.flatMap((z) => [z, times(z, [0, 1], -5)])) { // Euclid on the second coordinates.
    let v = g;
    while (v[1]) { const k = Math.floor(low[1] / v[1]); [low, v] = [v, [low[0] - k * v[0], low[1] - k * v[1]]]; }
    m = gcd(m, v[0]);
  }
  if (low[1] < 0) low = [-low[0], -low[1]];
  return { m, r: m ? mod(low[0], m) : low[0], s: low[1] };
}
/** How many classes the ring has modulo the ideal; 0 for the ideal {0}. @param {Ideal} I */
export const index = ({ m, s }) => m * s;
/** @param {Ideal} I @param {Pt} z */
export const has = ({ m, r, s }, [a, b]) => (s ? b % s === 0 && mod(a - (b / s) * r, m) === 0 : !a && !b);
/** @type {Record<string, { gens: Pt[], name: string }>} */
export const IDEALS = {
  one: { gens: [[1, 0]], name: '(1)' }, two: { gens: [[2, 0], [1, 1]], name: '(2, 1 + √−5)' },
  up: { gens: [[3, 0], [1, 1]], name: '(3, 1 + √−5)' }, down: { gens: [[3, 0], [1, -1]], name: '(3, 1 − √−5)' },
};
/** @param {Ideal} I @param {Ideal} J */
export const product = (I, J) => { const g = (/** @type {Ideal} */ K) => /** @type {Pt[]} */ ([[K.m, 0], [K.r, K.s]]); return ideal(g(I).flatMap((z) => g(J).map((w) => times(z, w, -5)))); };
const SPAN = /** @type {Pt[]} */ (Array.from({ length: 13 * 5 }, (_, i) => [(i % 13) - 6, Math.floor(i / 13) - 2]));
/** A number of smallest norm in the ideal, other than 0. @param {Ideal} I @returns {Pt} */
export const smallest = (I) => SPAN.filter((z) => (z[0] || z[1]) && has(I, z)).sort((z, w) => norm(z, -5) - norm(w, -5) || w[0] - z[0] || w[1] - z[1])[0];

// ── A prime in a quadratic ring ──────────────────────────────────────────
export const PRIMES = [2, 3, 5, 7, 11, 13];
/** The roots of x² = d modulo p. @param {number} d @param {number} p */
export const roots = (d, p) => Array.from({ length: p }, (_, x) => x).filter((x) => mod(x * x - d, p) === 0);
/** For Z[√d] with d ≡ 2, 3 mod 4. @param {number} d @param {number} p */
export const kind = (d, p) => ['is inert', 'ramifies', 'splits'][roots(d, p).length];

/** Lattice points strictly inside the parallelogram with the corners ±u ± v, without 0. @param {Pt} u @param {Pt} v @returns {Pt[]} */
export function inside(u, v) {
  const D = u[0] * v[1] - u[1] * v[0]; if (!D) return [];
  return /** @type {Pt[]} */ (Array.from({ length: 49 }, (_, i) => [(i % 7) - 3, Math.floor(i / 7) - 3])).filter(([x, y]) => (x || y) && Math.abs(x * v[1] - y * v[0]) < Math.abs(D) - 1e-9 && Math.abs(u[0] * y - u[1] * x) < Math.abs(D) - 1e-9);
}

/** The plane of Z[√−5]: its frame and one dot for each number. @param {any} P @param {Ideal | null} [I] marks the numbers of this ideal */
function ring5(P, I = null) {
  frame(P, 6.4, 5.4); P.path([[-6.4, 0], [6.4, 0]], { stroke: 'var(--line)', 'stroke-width': 1 }); P.path([[0, -5.4], [0, 5.4]], { stroke: 'var(--line)', 'stroke-width': 1 });
  for (const z of SPAN) { const on = I && has(I, z); P.dot(at5(z), on ? 5 : 2.5, on ? 'var(--green)' : 'var(--mute)'); }
}
const at5 = (/** @type {Pt} */ [a, b]) => /** @type {Pt} */ ([a, b * R5]), from5 = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([Math.round(x), Math.round(y / R5)]), S5 = '√−5';
const grid5 = { ok: box(6, 2 * R5 + 0.01), step: /** @type {Pt} */ ([1, R5]), say: (/** @type {Pt} */ z) => name(from5(z), S5) };

export const FIGURES = {
  // Divisors of 6 in Z[√−5].
  factor: {
    height: 275,
    desc: 'The numbers a + b√−5 as points of the complex plane, a movable number α, and the number β with αβ = 6 if there is one.',
    draw(fig) {
      const P = fig.plane(145, 135, 21.5, 6.4, 5.4, true); let z = /** @type {Pt} */ ([2, 0]);
      const N = () => norm(z, -5), over = () => { const n = N(); return n && !((6 * z[0]) % n) && !((6 * z[1]) % n) ? /** @type {Pt} */ ([(6 * z[0]) / n, (-6 * z[1]) / n + 0]) : null; };
      function draw() {
        fig.clear(); ring5(P); const w = lines(fig, 320), q = over();
        P.text([1, 0], '1', { 'font-size': 13 }, 0, 17); P.text([0, R5], S5, { 'font-size': 13 }, 20, -13);
        if (q) P.dot(at5(q), 7, 'var(--blue)');
        P.drag('z', 'the number α', at5(z), grid5, (/** @type {Pt} */ v) => { z = from5(v); goals.update(); draw(); });
        w(56, 'α = ' + name(z, S5), { ...BOLD, fill: 'var(--yellow)' }); w(82, 'norm of α: ' + num(N()));
        if (q) { w(130, 'β = ' + name(q, S5), { ...BOLD, fill: 'var(--blue)' }); w(156, 'norm of β: ' + num(norm(q, -5))); w(204, 'αβ = 6', BOLD); }
        else w(130, z[0] || z[1] ? 'α does not divide 6' : '0 does not divide 6');
      }
      const setup = () => { z = [2, 0]; }, now = () => '$N(\\alpha)=' + num(N()) + '$.';
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Write $6=\\alpha\\beta$ so that neither $\\alpha$ nor $\\beta$ is an ordinary whole number.', setup, check: () => { const q = over(); return !q ? '$\\alpha$ does not divide $6$.' : z[1] !== 0 || 'both factors are ordinary whole numbers.'; }, hint: 'The norms of the two factors multiply to $N(6)=36$.', why: '$(1+\\sqrt{-5})(1-\\sqrt{-5})=1+5=6$. Both factors have the norm $6$.' },
          { goal: 'Find a number with the norm $9$ that is not $\\pm3$.', setup, check: () => (N() !== 9 ? now() : z[1] !== 0 || 'this is $\\pm3$.'), hint: 'Which squares can you add to $5$?', why: '$2^2+5\\cdot1^2=9$. So $9=3\\cdot3=(2+\\sqrt{-5})(2-\\sqrt{-5})$ also has two factorizations.' },
          { goal: 'Find a number with the norm $2$ or $3$.', setup, impossible: true, check: () => now(), why: 'For $b=0$ the norm is a square, and for $b\\ne0$ it is at least $5$. So $2$, $3$ and $1\\pm\\sqrt{-5}$, with the norms $4$, $9$ and $6$, cannot be split any further.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which a + b√d are algebraic integers?
  integers: {
    height: 300,
    desc: 'Numbers a + b√d with whole or half coordinates in the complex plane, a movable one, and the polynomial of degree 2 that it solves.',
    draw(fig) {
      const P = fig.plane(145, 145, 46, 3, 3, true); let d = -3, z = /** @type {Pt} */ ([1, 0]);
      const change = () => { goals.update(); draw(); }, btn = fig.choice('in-d', () => d, (v) => { d = +v; z = [1, 0]; change(); }), h = () => Math.sqrt(-d), whole = () => Number.isInteger(2 * z[0]) && Number.isInteger(norm(z, d)), split = () => z.some((x) => !Number.isInteger(x));
      const root = () => '√−' + -d;
      function draw() {
        btn(); fig.clear(); const w = lines(fig, 320), t = 2 * z[0], n = norm(z, d); frame(P, 3, 3);
        P.path([[-3, 0], [3, 0]], { stroke: 'var(--line)', 'stroke-width': 1 }); P.path([[0, -3], [0, 3]], { stroke: 'var(--line)', 'stroke-width': 1 });
        for (let i = -2; i <= 2; i += 0.5) for (let j = -1; j <= 1; j += 0.5) { const on = Number.isInteger(i) && Number.isInteger(j); P.dot([i, j * h()], on ? 5 : 2, on ? 'var(--blue)' : 'var(--mute)'); }
        P.text([1, 0], '1', { 'font-size': 13 }, 0, 21); P.text([0, h()], root(), { 'font-size': 13 }, 22, 23);
        P.drag('z', 'the number α', [z[0], z[1] * h()], { ok: box(2, h() + 0.01), step: [0.5, 0.5 * h()], say: () => name(z, root()) }, (/** @type {Pt} */ v) => { z = [Math.round(2 * v[0]) / 2, Math.round((2 * v[1]) / h()) / 2]; change(); });
        w(56, 'α = ' + name(z, root()), { ...BOLD, fill: 'var(--yellow)' }); w(96, 'α + its conjugate: ' + num(t)); w(120, 'α · its conjugate: ' + num(n)); w(160, 'α is a root of');
        w(184, 'x²' + (t ? (t > 0 ? ' − ' : ' + ') + (Math.abs(t) === 1 ? '' : num(Math.abs(t))) + 'x' : '') + (n ? ' + ' + num(n) : ''), BOLD); w(224, whole() ? 'all coefficients are whole' : 'not all coefficients are whole', ink(whole() ? 'green' : 'pink'));
      }
      const setup = (/** @type {number} */ e) => () => { d = e; z = [1, 0]; }, not = (/** @type {number} */ e) => d !== e && 'this is another field.', now = () => (whole() ? 'both coordinates of $\\alpha$ are whole.' : 'the polynomial has a coefficient that is not whole.');
      const goals = fig.goals({
        state: () => [d, z],
        targets: [
          { goal: 'Take $\\sqrt{-3}$. Find an $\\alpha$ between the blue points whose polynomial has whole coefficients.', setup: setup(-3), check: () => not(-3) || (whole() && split()) || now(), hint: 'The sum with the conjugate is $2a$. What if both coordinates are halves?', why: '$\\alpha=\\frac{1+\\sqrt{-3}}2$ is a root of $x^2-x+1$. So it is an algebraic integer, although it has a denominator.' },
          { goal: 'Take $\\sqrt{-7}$. Find an $\\alpha$ whose polynomial has whole coefficients, with $\\alpha\\cdot\\overline\\alpha=2$.', setup: setup(-7), check: () => not(-7) || (norm(z, d) === 2 && whole()) || '$\\alpha\\cdot\\overline\\alpha=' + num(norm(z, d)) + '$.', hint: 'You need $a^2+7b^2=2$.', why: '$\\frac{1+\\sqrt{-7}}2\\cdot\\frac{1-\\sqrt{-7}}2=\\frac{1+7}4=2$. In this ring the number $2$ is not prime.' },
          { goal: 'Take $\\sqrt{-5}$. Find an $\\alpha$ between the blue points whose polynomial has whole coefficients.', setup: setup(-5), impossible: true, check: () => not(-5) || now(), why: 'With $a=\\frac m2$ and $b=\\frac n2$ the product is $\\frac{m^2+5n^2}4$. A square leaves the remainder $0$ or $1$ on division by $4$, so this is whole only if $m$ and $n$ are even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two numbers of a ring, their parallelogram and their discriminant.
  basis: {
    height: 300,
    desc: 'The numbers of a quadratic ring as points, a parallelogram with two of them as sides, and the discriminant of the pair.',
    draw(fig) {
      const P = fig.plane(145, 145, 42, 3.2, 3.2, true); let d = -3, v = /** @type {Pt} */ ([1, 0]), w = /** @type {Pt} */ ([0, 1]);
      const change = () => { goals.update(); draw(); }, btn = fig.choice('ba-d', () => d, (s) => { setup(+s)(); change(); }), h = () => Math.sqrt(-d), root = () => '√−' + -d;
      const area = () => v[0] * w[1] - v[1] * w[0], disc = () => 4 * d * area() ** 2 + 0, own = (/** @type {Pt} */ [a, b]) => Math.abs(a) <= 2 && Math.abs(b) <= 1 && (d === -3 ? Number.isInteger(2 * a) && Number.isInteger(2 * b) && Number.isInteger(a - b) : Number.isInteger(a) && Number.isInteger(b));
      const put = (/** @type {Pt} */ [a, b]) => /** @type {Pt} */ ([a, b * h()]), back = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([Math.round(2 * x) / 2, Math.round((2 * y) / h()) / 2]);
      function draw() {
        btn(); fig.clear(); const t = lines(fig, 320); frame(P, 3.2, 3.2);
        const c = add(v, w), fit = (/** @type {Pt} */ q) => Math.abs(q[0]) <= 3.2 && Math.abs(q[1] * h()) <= 3.2, box4 = fit(c) ? [[0, 0], v, c, w] : [[0, 0], v, sub(v, w), sub([0, 0], w)];
        P.path(box4.map((q) => put(/** @type {Pt} */ (q))), { close: 1, stroke: 'var(--violet)', 'stroke-width': 1.5, fill: area() ? wash('violet', 25) : 'none' });
        for (let i = -3; i <= 3; i += 0.5) for (let j = -1; j <= 1; j += 0.5) if (d === -3 ? Number.isInteger(i - j) : Number.isInteger(i) && Number.isInteger(j)) P.dot(put([i, j]), 3, 'var(--mute)');
        const by = (/** @type {Pt} */ z) => (/** @type {Pt} */ e) => { const q = /** @type {Pt} */ (d === -3 && e[1] ? [z[0] + e[1] / 2, z[1] + e[1] / 2] : add(z, e)); return put(own(q) ? q : z); };
        const o = (/** @type {Pt} */ z) => ({ ok: (/** @type {Pt} */ q) => own(back(q)), step: [0.5, 0.5 * h()], by: by(z), say: () => name(z, root()) });
        P.drag('w', 'the second number', put(w), { ...o(w), color: 'var(--blue)' }, (/** @type {Pt} */ q) => { w = back(q); change(); });
        P.drag('v', 'the first number', put(v), { ...o(v), r: 7 }, (/** @type {Pt} */ q) => { v = back(q); change(); });
        t(56, 'ω_1 = ' + name(v, root()), { ...BOLD, fill: 'var(--yellow)' }); t(82, 'ω_2 = ' + name(w, root()), { ...BOLD, fill: 'var(--blue)' }); t(130, `area: ${num(Math.abs(area()))} · √${-d} ≈ ${num(Math.abs(area()) * h())}`); t(170, 'discriminant: ' + num(disc()), BOLD);
      }
      const setup = (/** @type {number} */ e) => () => { d = e; v = [1, 0]; w = [0, 1]; }, not = (/** @type {number} */ e) => d !== e && 'this is the other ring.', now = () => 'the discriminant is $' + num(disc()) + '$.';
      const goals = fig.goals({
        state: () => [d, v, w],
        targets: [
          { goal: 'Take the ring with $\\sqrt{-3}$. Make the discriminant $-3$.', setup: setup(-3), check: () => not(-3) || disc() === -3 || now(), hint: 'The parallelogram must be half as large as now.', why: 'With $1$ and $\\frac{1+\\sqrt{-3}}2$ the parallelogram has no point of the ring inside. The two numbers are a basis of the ring.' },
          { goal: 'Take the ring with $\\sqrt{-5}$. Make the discriminant $-20$ with two numbers that both contain $\\sqrt{-5}$.', setup: setup(-5), check: () => not(-5) || (disc() !== -20 ? now() : (v[1] !== 0 && w[1] !== 0) || 'one of the numbers is an ordinary whole number.'), hint: 'If you add $\\omega_2$ to $\\omega_1$, the area does not change.', why: 'For example, $1+\\sqrt{-5}$ and $\\sqrt{-5}$ are also a basis. Different bases of the ring give the same discriminant.' },
          { goal: 'Take the ring with $\\sqrt{-3}$. Make the discriminant $-6$.', setup: setup(-3), impossible: true, check: () => not(-3) || now(), why: 'If the parallelogram is $m$ times as large as the smallest one, the discriminant is $-3m^2$. So we can get $0,-3,-12,-27,\\dots$, but not $-6$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The ideal that two numbers of Z[√−5] generate.
  ideal: {
    height: 275,
    desc: 'The numbers of the ring Z[√−5] as points. Two of them can be moved, and the points of the ideal that they generate are marked.',
    draw(fig) {
      const P = fig.plane(145, 135, 21.5, 6.4, 5.4, true); let a = /** @type {Pt} */ ([2, 0]), b = /** @type {Pt} */ ([4, 0]);
      const I = () => ideal([a, b]), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const J = I(), n = index(J), w = lines(fig, 320); ring5(P, J);
        P.drag('b', 'the number β', at5(b), { ...grid5, color: 'var(--blue)' }, (/** @type {Pt} */ v) => { b = from5(v); change(); });
        P.drag('a', 'the number α', at5(a), { ...grid5, r: 7 }, (/** @type {Pt} */ v) => { a = from5(v); change(); });
        w(56, 'α = ' + name(a, S5), { ...BOLD, fill: 'var(--yellow)' }); w(82, 'β = ' + name(b, S5), { ...BOLD, fill: 'var(--blue)' }); w(130, 'green: the ideal I = (α, β)', ink('green'));
        w(156, !n ? 'I contains only 0' : n === 1 ? 'I is the whole ring' : `one point in ${n} belongs to I`); w(204, n ? 'norm of I: ' + n : 'no norm', BOLD);
      }
      const setup = () => { a = [2, 0]; b = [4, 0]; }, now = () => { const n = index(I()); return n ? 'the norm of $I$ is $' + n + '$.' : '$I$ contains only $0$.'; };
      const goals = fig.goals({
        state: () => [a, b],
        targets: [
          { goal: 'Make an ideal with the norm $2$.', setup, check: () => index(I()) === 2 || now(), hint: 'Keep $\\alpha=2$. Which $\\beta$ adds only one third of the missing points?', why: '$(2,\\,1+\\sqrt{-5})$ contains the numbers $a+b\\sqrt{-5}$ with $a+b$ even. No single number generates it, because no number has the norm $2$.' },
          { goal: 'Make the whole ring, with neither $\\alpha$ nor $\\beta$ equal to $\\pm1$.', setup, check: () => ([a, b].some((z) => norm(z, -5) === 1) ? 'one of the numbers is $\\pm1$.' : index(I()) === 1 || now()), hint: 'You need $1$ as a sum of multiples. Try two ordinary whole numbers.', why: 'For example, $3-2=1$. If $1$ lies in an ideal, then every number lies in it.' },
          { goal: 'Make an ideal that contains $2$ and $1+\\sqrt{-5}$, but is neither $(2,\\,1+\\sqrt{-5})$ nor the whole ring.', setup, impossible: true, check: () => { const J = I(); return !has(J, [2, 0]) ? '$2$ is not in $I$.' : !has(J, [1, 1]) ? '$1+\\sqrt{-5}$ is not in $I$.' : index(J) === 1 ? 'this is the whole ring.' : 'this is $(2,\\,1+\\sqrt{-5})$.'; }, why: 'Half of all points belong to $(2,\\,1+\\sqrt{-5})$. If we add one more point $\\gamma$, then all other points come too, because each of them is $\\gamma$ plus a point of the ideal. So this ideal is maximal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The ring Z[√d] modulo a prime p as a p × p table.
  split: {
    height: 300,
    desc: 'A square table with one cell for each class a + b√d modulo p. Cells of zero divisors are marked, and one class can be moved.',
    draw(fig) {
      const P = fig.plane(145, 145, 20, 6.5, 6.5, true), inp = fig.control('sp-p', 2), out = fig.control('sp-p-v'); let d = -1, z = /** @type {Pt} */ ([1, 1]);
      const p = () => PRIMES[+inp.value], change = () => { goals.update(); draw(); }, btn = fig.choice('sp-d', () => d, (v) => { d = +v; change(); }), root = () => (d === -1 ? 'i' : S5);
      inp.addEventListener('input', () => { z = [1, 1]; change(); });
      const N = () => mod(norm(z, d), p()), sq = () => /** @type {Pt} */ (times(z, z, d).map((x) => mod(x, p()))), nil = () => { const q = sq(); return !q[0] && !q[1]; };
      function draw() {
        btn(); fig.clear(); const q = p(), s = 13 / q, w = lines(fig, 320), at = (/** @type {Pt} */ [a, b]) => /** @type {Pt} */ ([s * (a + 0.5) - 6.5, s * (b + 0.5) - 6.5]), to = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([Math.round((x + 6.5) / s - 0.5), Math.round((y + 6.5) / s - 0.5)]);
        out.textContent = 'p = ' + q; frame(P, 6.5, 6.5);
        for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) if (!mod(norm([a, b], d), q)) P.cell(s * a - 6.5, s * b - 6.5, s, s, a || b ? wash('pink', 45) : wash('mute', 55));
        for (let k = 1; k < q; k++) { const x = s * k - 6.5; P.path([[x, -6.5], [x, 6.5]], { stroke: 'var(--line)', 'stroke-width': 1 }); P.path([[-6.5, x], [6.5, x]], { stroke: 'var(--line)', 'stroke-width': 1 }); }
        const mine = (/** @type {Pt} */ c) => c.every((x) => x >= 0 && x < q);
        P.drag('z', 'the class z', at(z), {
          // For p = 2 the centres of the cells are the odd multiples of half a cell.
          ok: (/** @type {Pt} */ v) => mine(to(v)) && at(to(v)).every((x, i) => Math.abs(x - v[i]) < 1e-6), step: q === 2 ? s / 2 : s, r: q > 7 ? 7 : 9,
          by: (/** @type {Pt} */ e) => { const c = add(z, e); return at(mine(c) ? c : z); }, say: () => name(z, root()),
        }, (/** @type {Pt} */ v) => { z = to(v); change(); });
        const r = roots(d, q);
        w(40, (d === -1 ? 'ℤ[i]' : 'ℤ[√−5]') + ` modulo ${q}: ${q * q} classes`, BOLD); w(76, 'z = ' + name(z, root()), ink('yellow')); w(100, `z · its conjugate = ${N()}`); w(124, 'z² = ' + name(sq(), root())); w(160, 'pink: zero divisors, grey: 0', ink('pink'));
        w(196, `x² ${d === -1 ? '+ 1' : '+ 5'} modulo ${q}:`); w(220, !r.length ? 'no root' : r.length === 1 ? `one double root, ${r[0]}` : `two roots, ${r[0]} and ${r[1]}`); w(256, `${q} ${kind(d, q)}`, BOLD);
      }
      const setup = (/** @type {number} */ e) => () => { d = e; z = [1, 1]; inp.value = 2; };
      const goals = fig.goals({
        state: () => [d, z, +inp.value],
        targets: [
          { goal: 'Find a class $z\\ne0$ with $z^2=0$.', setup: setup(-1), check: () => (!z[0] && !z[1] ? 'this is the class $0$.' : nil() || '$z^2$ is not $0$.'), hint: 'If $z^2=0$, then $z$ is a zero divisor. For which primes does the polynomial have a double root?', why: 'If the polynomial is $(x-r)^2$ modulo $p$, then the class of $\\sqrt d-r$ has the square $0$. This happens exactly for the primes that ramify.' },
          { goal: 'Find a prime that splits in one of the two rings and is inert in the other.', setup: setup(-1), check: () => { const k = [kind(-1, p()), kind(-5, p())]; return (k.includes('splits') && k.includes('is inert')) || '$' + p() + '$ ' + k[0] + ' in $\\mathbb Z[i]$, and it ' + k[1] + ' in $\\mathbb Z[\\sqrt{-5}]$.'; }, hint: 'You need $-1$ to be a square modulo $p$, but not $-5$, or the other way round.', why: 'For $p=3$, $-5\\equiv1$ is a square, but $-1$ is not. A prime behaves differently in different rings.' },
          { goal: 'Take $\\mathbb Z[i]$. Find a prime that splits and has the remainder $3$ on division by $4$.', setup: setup(-1), impossible: true, check: () => (d !== -1 ? 'this is the other ring.' : p() % 4 !== 3 ? '$' + p() + '$ does not have the remainder $3$.' : '$' + p() + '$ is inert.'), why: 'If $x^2\\equiv-1$, then $x$ has the order $4$ in the group of the $p-1$ classes that are not $0$. So $4$ divides $p-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Products of ideals of Z[√−5] and their smallest numbers.
  product: {
    height: 275,
    desc: 'The numbers of the ring Z[√−5] as points. The points of the product of two chosen ideals are marked, and one number of smallest norm in it.',
    draw(fig) {
      const P = fig.plane(145, 135, 21.5, 6.4, 5.4, true); let i = 'one', j = 'one';
      const change = () => { goals.update(); draw(); }, bi = fig.choice('pr-i', () => i, (v) => { i = v; change(); }), bj = fig.choice('pr-j', () => j, (v) => { j = v; change(); });
      const of = (/** @type {string} */ k) => ideal(IDEALS[k].gens), K = () => product(of(i), of(j)), main = (/** @type {Ideal} */ L) => norm(smallest(L), -5) === index(L);
      function draw() {
        bi(); bj(); fig.clear(); const L = K(), g = smallest(L), w = lines(fig, 320); ring5(P, L); P.dot(at5(g), 8, 'var(--yellow)');
        w(44, 'I = ' + IDEALS[i].name); w(68, 'J = ' + IDEALS[j].name); w(104, `norm of IJ: ${index(of(i))} · ${index(of(j))} = ${index(L)}`, ink('green')); w(140, 'smallest number: ' + name(g, S5), ink('yellow')); w(164, 'its norm: ' + num(norm(g, -5)));
        w(204, main(L) ? 'IJ = (' + name(g, S5) + ')' : 'the norm is too large:', BOLD); w(228, main(L) ? 'principal' : 'IJ is not principal', BOLD);
      }
      const setup = () => { i = j = 'one'; }, both = () => i !== 'one' && j !== 'one';
      const goals = fig.goals({
        state: () => [i, j],
        targets: [
          { goal: 'Make $IJ=(1+\\sqrt{-5})$.', setup, check: () => { const L = K(); return (index(L) === 6 && has(L, [1, 1])) || 'the norm of $IJ$ is $' + index(L) + '$' + (index(L) === 6 ? ', but $1+\\sqrt{-5}$ is not in it.' : '.'); }, hint: 'The norm of $1+\\sqrt{-5}$ is $6=2\\cdot3$. There are two ideals of norm $3$.', why: '$(2,1+\\sqrt{-5})\\cdot(3,1+\\sqrt{-5})=(1+\\sqrt{-5})$. The number cannot be split, but its ideal can.' },
          { goal: 'Make a product that is not principal.', setup, check: () => !main(K()) || 'this product is principal.', hint: 'What if one factor is $(1)$?', why: 'If exactly one of the factors is principal, the product is not. The product has the same shape as the other factor, only turned and scaled.' },
          { goal: 'Make a product that is not principal, with two factors that are not principal.', setup, impossible: true, check: () => (!both() ? 'one of the factors is $(1)$.' : 'this product is principal.'), why: 'In this ring there are only two classes of ideals. The product of two ideals from the second class is principal, like odd plus odd is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Minkowski's theorem for a parallelogram with the centre 0.
  body: {
    height: 300,
    desc: 'A parallelogram with its centre at 0 on the square lattice, two movable side vectors, and the lattice points inside.',
    draw(fig) {
      const P = fig.plane(145, 145, 44, 3.1, 3.1, true); let u = /** @type {Pt} */ ([0.5, 0]), v = /** @type {Pt} */ ([0, 0.5]);
      const area = () => 4 * Math.abs(u[0] * v[1] - u[1] * v[0]), change = () => { goals.update(); draw(); }, fits = (/** @type {Pt} */ a, /** @type {Pt} */ b) => box(3)(add(a, b)) && box(3)(sub(a, b));
      function draw() {
        fig.clear(); const w = lines(fig, 320), hit = inside(u, v); frame(P, 3.1, 3.1);
        P.path([add(u, v), sub(v, u), sub([0, 0], add(u, v)), sub(u, v)], { close: 1, stroke: 'var(--violet)', 'stroke-width': 2, fill: wash('violet', 28) });
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const on = hit.some(([x, y]) => x === i && y === j), O = !i && !j; P.dot([i, j], on ? 6 : O ? 5 : 3, on ? 'var(--pink)' : O ? 'var(--ink)' : 'var(--mute)'); }
        P.drag('u', 'the middle of the first side', u, { ok: (/** @type {Pt} */ z) => fits(z, v), step: 0.25, r: 8, say: (/** @type {Pt} */ z) => `(${num(z[0])}, ${num(z[1])})` }, (/** @type {Pt} */ z) => { u = z; change(); });
        P.drag('v', 'the middle of the second side', v, { ok: (/** @type {Pt} */ z) => fits(u, z), step: 0.25, r: 8, color: 'var(--blue)', say: (/** @type {Pt} */ z) => `(${num(z[0])}, ${num(z[1])})` }, (/** @type {Pt} */ z) => { v = z; change(); });
        w(56, `area: ${num(area(), 3)}`, BOLD); w(96, 'lattice points inside,'); w(120, `other than 0: ${hit.length}`, { ...BOLD, fill: hit.length ? 'var(--pink)' : 'var(--ink)' }); w(160, 'one cell of the lattice: area 1');
      }
      const setup = () => { u = [0.5, 0]; v = [0, 0.5]; }, now = () => (inside(u, v).length ? 'there is a lattice point inside.' : 'the area is $' + num(area(), 3) + '$.'), far = () => Math.max(...[add(u, v), sub(u, v)].map((z) => Math.max(Math.abs(z[0]), Math.abs(z[1])))) >= 2;
      const goals = fig.goals({
        state: () => [u, v],
        targets: [
          { goal: 'Make the area $4$ with no lattice point inside other than $0$.', setup, check: () => (area() === 4 && !inside(u, v).length) || now(), hint: 'Points on the edge do not count. Try a square.', why: 'The square with the corners $(\\pm1,\\pm1)$ has the area $4$. Eight lattice points lie on its edge, and none inside except $0$.' },
          { goal: 'Make a corner with a coordinate of at least $2$ and the area at least $3$, with no lattice point inside other than $0$.', setup, check: () => (inside(u, v).length ? now() : area() < 3 ? now() : far() || 'no corner is that far away.'), hint: 'Make it long and thin, and point it between the lattice points.', why: 'A long body can avoid lattice points if it is thin and has the right direction. Its area is still at most $4$.' },
          { goal: 'Make the area larger than $4$ with no lattice point inside other than $0$.', setup, impossible: true, check: () => now(), why: 'Shrink the body by the factor $\\frac12$. Its area is still larger than $1$. So if we move it by all lattice vectors, two copies overlap, and the difference of the two places is a lattice point in the body.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Units a + b√d of a real quadratic ring as points on two hyperbolas.
  units: {
    height: 260,
    desc: 'The whole points (a, b), the two hyperbolas on which a² − d b² is 1 or −1, and a movable number a + b√d.',
    draw(fig) {
      const P = fig.plane(145, 125, 16.5, 8.4, 6.4); let d = 2, z = /** @type {Pt} */ ([1, 0]);
      const change = () => { goals.update(); draw(); }, btn = fig.choice('un-d', () => d, (v) => { d = +v; z = [1, 0]; change(); }), n = () => norm(z, d), value = () => z[0] + z[1] * Math.sqrt(d), unit = () => Math.abs(n()) === 1, root = () => '√' + d;
      function draw() {
        btn(); fig.clear(); const w = lines(fig, 320), ts = Array.from({ length: 61 }, (_, i) => i / 30 - 1);
        for (const s of [1, -1]) {
          const bm = Math.min(6.4, Math.sqrt((8.4 ** 2 - 1) / d)), am = Math.min(8.4, Math.sqrt(6.4 ** 2 * d - 1)); // The branches end at the frame.
          P.path(ts.map((t) => /** @type {Pt} */ ([s * Math.sqrt(1 + d * (t * bm) ** 2), t * bm])), { stroke: 'var(--green)', 'stroke-width': 2 }); P.path(ts.map((t) => /** @type {Pt} */ ([t * am, s * Math.sqrt(((t * am) ** 2 + 1) / d)])), { stroke: 'var(--violet)', 'stroke-width': 2 });
        }
        P.text([8.4, 0], 'a', { fill: 'var(--mute)' }, -9, -5); P.text([0, 6.4], 'b', { fill: 'var(--mute)' }, 11, 15);
        P.drag('z', 'the number a + b' + root(), z, { ok: box(8, 6), step: 1, say: () => name(z, root()) }, (/** @type {Pt} */ v) => { z = v; change(); });
        w(44, name(z, root()), { ...BOLD, fill: 'var(--yellow)' }); w(68, '≈ ' + num(value(), 3)); w(104, `norm a² − ${d}b²: ${num(n())}`); w(128, unit() ? 'this is a unit' : 'this is not a unit', BOLD); w(170, 'green: norm 1', ink('green')); w(194, 'violet: norm −1', ink('violet'));
      }
      const setup = (/** @type {number} */ e) => () => { d = e; z = [1, 0]; }, not = (/** @type {number} */ e) => d !== e && 'this is the other ring.', now = () => 'the norm is $' + num(n()) + '$.';
      const goals = fig.goals({
        state: () => [d, z],
        targets: [
          { goal: 'Take $\\sqrt2$. Find a unit larger than $10$.', setup: setup(2), check: () => not(2) || (!unit() ? now() : value() > 10 || 'this unit is $' + num(value(), 3) + '$.'), hint: 'If you multiply a unit by a unit, you get a unit. Start with $1+\\sqrt2$.', why: '$(1+\\sqrt2)^3=7+5\\sqrt2\\approx14.07$. The powers of $1+\\sqrt2$ give units as large as we want.' },
          { goal: 'Take $\\sqrt2$. Find a unit between $0$ and $\\frac15$.', setup: setup(2), check: () => not(2) || (!unit() ? now() : (value() > 0 && value() < 0.2) || 'this unit is $' + num(value(), 3) + '$.'), hint: 'The inverse of a large unit is small.', why: 'For example, $3-2\\sqrt2=\\frac1{3+2\\sqrt2}\\approx0.172$. The conjugate of a unit is its inverse, up to a sign.' },
          { goal: 'Take $\\sqrt3$. Find a unit with the norm $-1$.', setup: setup(3), impossible: true, check: () => not(3) || now(), why: 'If $a^2-3b^2=-1$, then $a^2$ has the remainder $2$ on division by $3$. But squares only have the remainders $0$ and $1$. So all points on the violet curve have a coordinate that is not whole.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
