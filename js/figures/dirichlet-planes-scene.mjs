// ABOUTME: The figures of the Dirichlet series page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/dirichlet-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { circle, num, pol } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A box with a number in it; with `act` the reader taps it. @param {any} P @param {Pt[]} box @param {string} s @param {string} color @param {{ key: string, label: string, act: () => void } | null} [tap] @param {number} [dy] */
function cell(P, box, s, color, tap = null, dy = 5) {
  P.path(box, { close: 1, stroke: paint(tap ? color : 'line'), 'stroke-width': tap ? 2.5 : 1.5, fill: color === 'line' ? 'var(--inset)' : wash(color, 16), ...(tap ? {} : { 'stroke-dasharray': '4 4' }) });
  P.text([(box[0][0] + box[1][0]) / 2, (box[0][1] + box[2][1]) / 2], s, THICK, 0, dy);
  if (tap) P.tap(tap.key, tap.label, null, box, tap.act);
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The coefficients of ζ(s)·Σ b_n n^(−s): the sums of b over the divisors of n (b[0] is b_1). @param {number[]} b */
export const divisorSums = (b) => b.map((_, i) => b.reduce((s, v, j) => s + ((i + 1) % (j + 1) ? 0 : v), 0));
/** The prime powers that make up n. @param {number} n */
export function primePowers(n) { const out = []; for (let p = 2; n > 1; p++) { let q = 1; while (n % p === 0) { q *= p; n /= p; } if (q > 1) out.push(q); } return out; }
/** The value at n of the multiplicative sequence with the values `a` at the prime powers. @param {Record<number, number>} a @param {number} n */
export const multiplicative = (a, n) => primePowers(n).reduce((s, q) => s * a[q], 1) + 0;
/** Is the sequence completely multiplicative up to 15? @param {Record<number, number>} a */
export const complete = (a) => a[4] === a[2] ** 2 && a[8] === a[2] ** 3 && a[9] === a[3] ** 2;
/** The powers of g modulo N, from g on to 1. @param {number} g @param {number} N */
export function powers(g, N) { const out = [g]; while (out[out.length - 1] !== 1) out.push((out[out.length - 1] * g) % N); return out; }
/** Σ a_n n^(−s) for the coefficients a_1, a_2, … @param {number[]} a @param {number} s */
export const series = (a, s) => a.reduce((t, v, i) => t + v * (i + 1) ** -s, 0);
/** (1/2πi)·∫ y^s ds/s on the line Re s = 1 from height −T to T, by Simpson's rule. @param {number} y @param {number} T */
export function perron(y, T) {
  const L = Math.log(y), n = 2 * Math.ceil(10 + T * (1 + Math.abs(L)) * 3), h = T / n;
  let s = 0;
  for (let i = 0; i <= n; i++) { const t = i * h; s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * ((Math.cos(t * L) + t * Math.sin(t * L)) / (1 + t * t)); }
  return (y * s * h) / (3 * Math.PI);
}
/** The four characters modulo 8, with their values at 1, 3, 5, 7. @type {[string, number[]][]} */
export const MOD8 = [['χ_0', [1, 1, 1, 1]], ['χ_1', [1, -1, 1, -1]], ['χ_2', [1, -1, -1, 1]], ['χ_3', [1, 1, -1, -1]]];
/** The values at 1, 3, 5, 7 of a combination of the characters. @param {number[]} c */
export const combine = (c) => [0, 1, 2, 3].map((j) => c.reduce((s, v, i) => s + v * MOD8[i][1][j], 0));

const signed = (/** @type {number} */ v) => (v > 0 ? `+${v}` : num(v));

export const FIGURES = {
  // ζ(s) times another series.
  inverse: {
    height: 226,
    desc: 'Two rows with ten cells for n from 1 to 10. The upper row holds the coefficients of a Dirichlet series B, each −1, 0 or 1. The lower row holds the coefficients of the product of the zeta function and B: below n stands the sum of the upper values over all divisors of n.',
    draw(fig) {
      const P = fig.plane(290, 88, 1, 272, 84, true); let b = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]; const c = () => divisorSums(b), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear();
        b.forEach((v, i) => {
          const x = -268 + 54 * i, n = i + 1;
          P.text([x + 25, 68], String(n), mid('mute'), 0, 5);
          cell(P, corners(x, 4, 50, 48), num(v), v > 0 ? 'green' : v < 0 ? 'pink' : 'line', { key: 'b' + n, label: `the coefficient at ${n}, now ${v}`, act: () => { b = b.map((w, j) => (j === i ? (w === 1 ? -1 : w + 1) : w)); change(); } });
          cell(P, corners(x, -62, 50, 48), num(c()[i]), 'line');
        });
        fig.write(290, 194, 'upper row: B(s). Lower row: ζ(s)·B(s).', mid('mute'));
        const zero = c().findIndex((v, i) => v !== (i ? 0 : 1)); fig.write(290, 218, zero < 0 ? 'up to n = 10 the product is 1' : 'the product is not 1', { ...THICK, ...mid(zero < 0 ? 'green' : 'mute') });
      }
      const setup = () => { b = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]; }, first = (/** @type {number[]} */ want) => { const i = want.findIndex((v, j) => c()[j] !== v); return i < 0 || `the first wrong number in the lower row is at $n=${i + 1}$.`; };
      const goals = fig.goals({
        state: () => b,
        targets: [
          { goal: 'Find $B(s)$ with $\\zeta(s)B(s)=1$, up to $n=10$. The lower row must be $1,0,0,\\dots,0$.', setup, check: () => first([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]), hint: 'Go from left to right. The number at $n$ in the upper row changes the lower row only at the multiples of $n$.', why: 'At each $n$ there is only one choice. For a prime number $p$ it is $-1$, for $6=2\\cdot3$ and $10=2\\cdot5$ it is $1$, and for $4,8,9$ it is $0$.' },
          { goal: 'The lower row must be $1$ at the squares $1,4,9$ and $0$ at the other places.', setup, check: () => first([1, 0, 0, 1, 0, 0, 0, 0, 1, 0]), hint: 'Again from left to right. What do you need at $4$?', why: 'The upper row is $1$ if $n$ has an even number of prime factors, counted with repetition, and $-1$ if this number is odd. So $B(s)=\\zeta(2s)/\\zeta(s)$.' },
          { goal: 'Find $B(s)$ with the coefficient $0$ at $n=1$ and $\\zeta(s)B(s)=1$.', setup, impossible: true, check: () => (b[0] ? 'the coefficient at $1$ is not $0$.' : 'the lower row has $0$ at $n=1$.'), why: 'The only divisor of $1$ is $1$. So the first coefficient of the product is the product of the first coefficients. A series with the first coefficient $0$ has no inverse.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A multiplicative sequence is known from its values at prime powers.
  multiplicative: {
    height: 212,
    desc: 'Fifteen cells for a sequence a_1 to a_15. The reader chooses the values at the prime powers 2, 3, 4, 5, 7, 8, 9, 11, 13. The values at 1, 6, 10, 12, 14, 15 follow, because the sequence is multiplicative.',
    draw(fig) {
      const P = fig.plane(150, 100, 1, 144, 84, true), one = () => /** @type {Record<number, number>} */ ({ 2: 1, 3: 1, 4: 1, 5: 1, 7: 1, 8: 1, 9: 1, 11: 1, 13: 1 }); let a = one(); const at = (/** @type {number} */ n) => multiplicative(a, n), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear();
        for (let n = 1; n <= 15; n++) {
          const x = -142 + 57 * ((n - 1) % 5), y = 30 - 56 * Math.floor((n - 1) / 5), v = at(n), box = corners(x, y, 53, 50);
          cell(P, box, num(v), n in a ? 'blue' : 'line', n in a ? { key: 'a' + n, label: `the value at ${n}, now ${v}`, act: () => { a = { ...a, [n]: a[n] === 2 ? -1 : a[n] + 1 }; change(); } } : null, 15);
          P.text([x + 26.5, y + 36], String(n), { 'font-size': 13, ...mid('mute') }, 0, 4);
        }
        const l = lines(fig, 316); l(42, 'blue: you choose the value', START); l(66, 'grey: the value follows', START); l(108, `a_{12} = a_4 · a_3 = ${num(at(12))}`, BOLD); l(150, 'completely multiplicative', START); l(172, 'up to n = 15:', START); l(196, complete(a) ? 'yes' : `no, ${a[4] !== a[2] ** 2 ? 'see a_4 and a_2' : a[9] !== a[3] ** 2 ? 'see a_9 and a_3' : 'see a_8 and a_2'}`, bold(complete(a) ? 'green' : 'pink'));
      }
      const setup = () => { a = one(); }, want = (/** @type {[number, number][]} */ ws) => { const w = ws.find(([n, v]) => at(n) !== v); return !w || `$a_{${w[0]}}$ is $${at(w[0])}$, not $${w[1]}$.`; };
      const goals = fig.goals({
        state: () => a,
        targets: [
          { goal: 'Make $a_2=1$, $a_6=1$ and $a_{12}=-1$.', setup, check: () => want([[2, 1], [6, 1], [12, -1]]), hint: '$a_6=a_2a_3$. What is $a_{12}$?', why: '$a_{12}=a_4a_3$, and $a_4$ can be chosen independently of $a_2$. A multiplicative sequence need not have $a_4=a_2^2$.' },
          { goal: 'Make the sequence completely multiplicative up to $15$ with $a_2=-1$ and $a_3=0$.', setup, check: () => { const w = want([[2, -1], [3, 0]]); return w !== true ? w : complete(a) || 'the rule $a_{mn}=a_ma_n$ does not hold for all $m,n$.'; }, hint: 'The rule must also hold for $4=2\\cdot2$, $8=2\\cdot4$ and $9=3\\cdot3$.', why: 'Now the values at the prime numbers determine everything: $a_4=1$, $a_8=-1$, $a_9=0$.' },
          { goal: 'Make $a_6=1$, $a_{10}=1$ and $a_{15}=-1$.', setup, impossible: true, check: () => want([[6, 1], [10, 1], [15, -1]]), why: '$a_6a_{10}a_{15}=(a_2a_3)(a_2a_5)(a_3a_5)=(a_2a_3a_5)^2$. This is a square of a whole number, so it cannot be $-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A character is known from its value at a generator.
  character: {
    height: 290, last: 246,
    desc: 'The unit circle. The yellow point z is the value of χ at a generator g of the group of units modulo N. The powers of z are the values at the powers of g. This gives a character if the power that belongs to the class 1 is the number 1.',
    draw(fig) {
      const P = fig.plane(145, 142, 82, 1.68), G = /** @type {Record<number, number>} */ ({ 5: 2, 7: 3 }); let N = 5, k = 2; const change = () => { goals.update(); draw(); }, b = fig.choice('ch-n', () => N, (/** @type {string} */ v) => { N = +v; k = 2; change(); }), classes = () => powers(G[N], N), turn = (/** @type {number} */ j) => (((k * j) % 24) + 24) % 24, spot = (/** @type {number} */ i) => /** @type {Pt} */ (pol(1, (i * Math.PI) / 12)), closes = () => turn(N - 1) === 0;
      /** The class c has the value z^j. @param {number} c */
      const at = (c) => turn(classes().indexOf(c) + 1), sum = () => (k === 0 ? N - 1 : 0);
      function draw() {
        b(); fig.clear(); const ok = closes(), cs = classes(); P.path(circle([0, 0], 1), { stroke: paint('mute'), 'stroke-width': 1.5 });
        P.path([spot(0), ...cs.map((_, j) => spot(turn(j + 1)))], { stroke: paint(ok ? 'green' : 'mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        const groups = new Map(); cs.forEach((c, j) => groups.set(turn(j + 1), [...(groups.get(turn(j + 1)) ?? []), c]));
        const dots = [...groups.keys()]; for (const i of dots) P.dot(spot(i), 6, paint(i === turn(N - 1) ? (ok ? 'green' : 'pink') : 'blue')); if (!groups.has(0)) P.ring(spot(0), 0.07, { stroke: paint('green'), 'stroke-width': 2.5 });
        // The names stand outside of the circle, above the horizontal axis and beside the vertical one, on the side without a neighbour. The point z needs more room, for the frame of the keyboard focus.
        for (const i of dots) { const s = dots.length === 1 ? 'all' : groups.get(i).sort((/** @type {number} */ x, /** @type {number} */ y) => x - y).join(', '), w = 3.4 * s.length, [c, d] = spot(i), z = i === turn(1), r = z ? 18 : 10, side = groups.has(i === 6 ? 5 : 19) ? -1 : 1; P.text([c, d], s, THICK, Math.abs(c) < 0.1 ? side * (w + 7) : Math.abs(d) < 0.1 ? c * ((z ? 6 : 10) + w) : c * (r + w), Math.abs(d) < 0.1 ? (z ? -20 : -9) : 5 - d * (r + 7)); }
        P.drag('z', `the value at ${G[N]}`, spot(k), { step: 0.02, r: 9, ok: (/** @type {Pt} */ w) => near(w) !== k, say: () => `${num(k * 15)} degrees`, by: (/** @type {Pt} */ s) => [0, 0, (k + s[0] + s[1] + 24) % 24] }, (/** @type {number[]} */ w) => { k = w[2] ?? near(/** @type {any} */ (w)); change(); });
        const l = lines(fig, 312); l(40, `modulo ${N}, generator ${G[N]}`, BOLD); l(68, `χ(${G[N]}) = z, at ${num(k * 15)}°`, bold('yellow')); l(96, 'the powers of z give', START); l(118, cs.slice(1, -1).map((c) => `χ(${c})`).join(', ') + ', χ(1)', START); l(156, `z^{${N - 1}} must be χ(1) = 1:`, START); l(180, ok ? 'yes, χ is a character' : `no, it is at ${num(turn(N - 1) * 15)}°`, bold(ok ? 'green' : 'pink')); if (ok) { l(220, 'sum of the values over', START); l(242, `the ${N - 1} classes: ${sum()}`, BOLD); }
      }
      const near = (/** @type {Pt} */ w) => ((Math.round(Math.atan2(w[1], w[0]) / (Math.PI / 12)) % 24) + 24) % 24;
      const setup = (/** @type {number} */ n) => () => { N = n; k = 2; }, need = (/** @type {number} */ n) => (N !== n ? `choose the modulus $${n}$.` : !closes() && 'this is not a character yet: the last power is not $1$.');
      const goals = fig.goals({
        state: () => [N, k],
        targets: [
          { goal: 'Modulo $5$: find a character with $\\chi(4)=-1$.', setup: setup(5), check: () => need(5) || at(4) === 12 || 'here $\\chi(4)=1$.', hint: '$4=2^2$ modulo $5$, so $\\chi(4)=z^2$.', why: '$z^2=-1$ holds for $z=i$ and for $z=-i$. This gives two characters, and each is the complex conjugate of the other.' },
          { goal: 'Modulo $7$: find a character with $\\chi(6)=1$ that is not $1$ everywhere.', setup: setup(7), check: () => need(7) || (k === 0 ? 'this character is $1$ everywhere.' : at(6) === 0 || 'here $\\chi(6)=-1$.'), hint: '$6=3^3$ modulo $7$. So $z^3$ must be $1$.', why: '$z$ is a third root of unity. The six classes fall into three pairs $n,-n$ with the same value, and the three values have the sum $0$.' },
          { goal: 'Modulo $5$: find a character with $\\chi(4)=1$ and $\\chi(3)\\ne\\chi(2)$.', setup: setup(5), impossible: true, check: () => need(5) || (at(4) !== 0 ? 'here $\\chi(4)=-1$.' : 'here $\\chi(3)=\\chi(2)$.'), why: 'If $\\chi(4)=z^2=1$, then $\\chi(3)=z^3=z=\\chi(2)$. In the group $3=4\\cdot2$, and a character respects the multiplication.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Γ(s) times a Dirichlet series is an area.
  mellin: {
    height: 352,
    desc: 'The graph of the function x to the s − 1 times the sum of a_n times e to the −nx, for x from 0 to 8. The area between the graph and the axis, counted negative below the axis, is Γ(s) times the sum of a_n over n to the s.',
    draw(fig) {
      const C = chart(fig, 150, 132, 280, 250, [-0.8, 8], [-0.8, 0.8]), P = fig.plane(150, 308, 1, 124, 40, true); let a = [1, 0, 0, 0], s = 2; const change = () => { goals.update(); draw(); }, b = fig.choice('me-s', () => s, (/** @type {string} */ v) => { s = +v; change(); }), f = (/** @type {number} */ x) => x ** (s - 1) * a.reduce((t, v, i) => t + v * Math.exp(-(i + 1) * x), 0), G = () => (s === 3 ? 2 : 1), total = () => series(a, s);
      function draw() {
        b(); fig.clear(); C.frame([2, 4, 6], [-0.5, 0, 0.5]); const g = Array.from({ length: 161 }, (_, i) => /** @type {Pt} */ ([i / 20, f(i / 20)]));
        C.line([[0, 0], ...g, [8, 0]], { close: 1, stroke: 'none', fill: wash('blue', 28) }); C.line(g, { stroke: paint('blue'), 'stroke-width': 3 });
        for (const x of [2, 4, 6]) C.text([x, -0.8], String(x), { 'font-size': 13, ...mid('mute') }, 0, -6);
        a.forEach((v, i) => { const x = -122 + 62 * i; P.text([x + 28, 28], `a_${i + 1}`, mid('mute'), 0, 5); cell(P, corners(x, -36, 56, 48), num(v), v > 0 ? 'green' : v < 0 ? 'pink' : 'line', { key: 'c' + (i + 1), label: `the coefficient a ${i + 1}, now ${v}`, act: () => { a = a.map((w, j) => (j === i ? (w === 1 ? -1 : w + 1) : w)); change(); } }); });
        const l = lines(fig, 322), on = a.flatMap((v, i) => (v ? [`${v < 0 ? '− ' : '+ '}1${i ? `/${(i + 1) ** s}` : ''}`] : [])).join(' ').replace(/^\+ /, '').replace(/^− /, '−');
        l(66, 'the series at s:', START); l(90, on ? `${on}${a.filter(Boolean).length > 1 || !a[0] ? ` = ${num(total(), 3)}` : ''}` : '0', BOLD); l(134, `Γ(${s}) = ${G()}`, START); l(158, `area = ${num(G() * total(), 3)}`, bold('blue'));
      }
      const setup = (/** @type {number} */ t) => () => { s = t; a = [1, 0, 0, 0]; }, need = (/** @type {number} */ t) => s !== t && `choose $s=${t}$.`, area = (/** @type {number} */ v) => Math.abs(G() * total() - v) < 1e-9 || `the area is $${num(G() * total(), 3)}$.`;
      const goals = fig.goals({
        state: () => [a, s],
        targets: [
          { goal: '$s=2$: make the area $\\frac34$.', setup: setup(2), check: () => need(2) || area(0.75), hint: 'The term with $n=2$ has the area $\\frac14$.', why: '$\\int_0^\\infty x\\,(e^{-x}-e^{-2x})\\,dx=1-\\frac1{2^2}$. A negative coefficient takes area away.' },
          { goal: '$s=3$: make the area $\\frac94$.', setup: setup(3), check: () => need(3) || area(2.25), hint: 'Now $\\Gamma(3)=2$. What must the series be?', why: '$2\\cdot\\bigl(1+\\frac1{2^3}\\bigr)=\\frac94$. The factor $\\Gamma(s)$ is the same for all $n$.' },
          { goal: '$s=2$: make the area at least $1$ with $a_1=0$.', setup: setup(2), impossible: true, check: () => need(2) || (a[0] ? '$a_1$ is not $0$.' : `the area is only $${num(total(), 3)}$.`), why: 'With $a_1=0$ and all other coefficients $1$, the area is $\\frac14+\\frac19+\\frac1{16}\\approx0.424$. Even with all $n\\ge2$ it would be only $\\frac{\\pi^2}6-1\\approx0.645$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Perron's integral, cut off at the height T.
  perron: {
    height: 290,
    desc: 'The value of the integral of y to the s over s, divided by 2πi, on the vertical line with real part 1 from height −T to height T, as a function of y from 0 to 4. For large T it is close to 0 for y less than 1 and close to 1 for y greater than 1.',
    draw(fig) {
      const C = chart(fig, 150, 142, 280, 260, [0, 4], [-0.5, 1.5]); let T = 2, j = 20; const change = () => { goals.update(); draw(); }, b = fig.choice('pe-t', () => T, (/** @type {string} */ v) => { T = +v; change(); }), y = () => j / 10, v = () => perron(y(), T);
      function draw() {
        b(); fig.clear(); C.frame([1, 2, 3], [0, 0.5, 1]); C.line([[0, 0], [1, 0]], { stroke: paint('green'), 'stroke-width': 2.5 }); C.line([[1, 1], [4, 1]], { stroke: paint('green'), 'stroke-width': 2.5 });
        C.line(Array.from({ length: 320 }, (_, i) => { const x = (i + 1) / 80; return /** @type {Pt} */ ([x, perron(x, T)]); }), { stroke: paint('blue'), 'stroke-width': 2.5 });
        for (const x of [1, 2, 3]) C.text([x, -0.5], String(x), { 'font-size': 13, ...mid('mute') }, 0, -6);
        C.line([[y(), 0], [y(), v()]], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }); C.dot([y(), v()], 6, paint('pink'));
        C.plane.drag('y', 'the number y', C.at([y(), 0]), { step: 7, flat: true, r: 9, ok: (/** @type {Pt} */ w) => { const n = Math.round(w[0] / 7) + 20; return n >= 1 && n <= 39; }, say: () => num(y()) }, (/** @type {Pt} */ w) => { j = Math.round(w[0] / 7) + 20; change(); });
        const l = lines(fig, 312); l(50, `y = ${num(y())}`, bold('yellow')); l(76, `height T = ${T}`, START); l(116, 'the integral up to T:', START); l(140, num(v(), 3), bold('pink')); l(180, 'its limit for large T:', START); l(204, y() < 1 ? '0' : y() > 1 ? '1' : '1/2', bold('green'));
      }
      const setup = () => { T = 2; j = 20; }, says = () => `the integral is $${num(v(), 3)}$.`;
      const goals = fig.goals({
        state: () => [T, j],
        targets: [
          { goal: '$T=50$: find a number $y$ for which the integral is between $0.4$ and $0.6$.', setup, check: () => (T !== 50 ? 'choose $T=50$.' : Math.abs(v() - 0.5) < 0.1 || says()), hint: 'The curve is steep at one place.', why: 'At $y=1$ the integral is close to $\\frac12$. At all other $y$ it is already near $0$ or $1$.' },
          { goal: '$T=10$: find a number $y$ for which the integral is greater than $1.05$.', setup, check: () => (T !== 10 ? 'choose $T=10$.' : v() > 1.05 || says()), hint: 'Look at the waves of the curve to the right of $1$.', why: 'The curve has waves to the right of the jump, and some go too high. If $T$ grows, they move towards $1$. For every fixed $y\\gt1$ the integral still goes to $1$.' },
          { goal: '$y=1$: choose $T$ so that the integral is exactly $\\frac12$.', setup, impossible: true, check: () => (j !== 10 ? 'move $y$ to $1$.' : `the integral is $${num(v(), 4)}$, less than $\\frac12$.`), why: 'For $y=1$ we integrate $\\frac1s$. The result is $\\frac1\\pi\\arctan T$. This is less than $\\frac12$ for every $T$, and it goes to $\\frac12$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Characters modulo 8 combined to filter a class.
  filter: {
    height: 300,
    desc: 'A table with the four characters modulo 8 and their values at the classes 1, 3, 5, 7. In front of each character stands a coefficient −1, 0 or 1. The last row holds the values of the combination.',
    draw(fig) {
      const P = fig.plane(290, 148, 1, 252, 142, true); let c = [1, 0, 0, 0]; const v = () => combine(c), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const X = (/** @type {number} */ j) => 0 + 70 * j;
        P.text([-110, 124], 'n', mid('mute'), 0, 5); [1, 3, 5, 7].forEach((n, j) => P.text([X(j), 124], String(n), mid('mute'), 0, 5));
        MOD8.forEach(([name, row], i) => {
          const y = 84 - 46 * i, k = c[i];
          cell(P, corners(-240, y - 19, 68, 38), k ? signed(k) : '0', k > 0 ? 'green' : k < 0 ? 'pink' : 'line', { key: 'k' + i, label: `the coefficient of the character ${i}, now ${k}`, act: () => { c = c.map((w, j) => (j === i ? (w === 1 ? -1 : w + 1) : w)); change(); } });
          P.text([-110, y], name, THICK, 0, 5); row.forEach((e, j) => P.text([X(j), y], signed(e), k ? { ...THICK, ...mid(k * e > 0 ? 'green' : 'pink') } : mid('mute'), 0, 5));
        });
        P.path([[-240, -80], [244, -80]], { stroke: paint('line'), 'stroke-width': 1.5 }); P.text([-130, -108], 'sum', THICK, 0, 5);
        v().forEach((e, j) => cell(P, corners(X(j) - 28, -130, 56, 42), num(e), e ? 'yellow' : 'line'));
      }
      const setup = () => { c = [1, 0, 0, 0]; }, only = (/** @type {number[]} */ on) => { const i = v().findIndex((e, j) => !!e !== on.includes(j)); return i < 0 || `at $n=${2 * i + 1}$ the sum is $${v()[i]}$.`; };
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Make the sum $0$ everywhere except at $n=3$.', setup, check: () => only([1]), hint: 'At $n=3$ all four terms should have the same sign.', why: 'Each coefficient is $\\overline{\\chi(3)}$, or each is its negative. At $3$ all four terms agree, and at the other classes they cancel.' },
          { goal: 'Make the sum $0$ at $n=3$ and $n=7$, but not at $n=1$ and $n=5$.', setup, check: () => only([0, 2]), hint: 'Two characters are enough. Which character separates $1,5$ from $3,7$?', why: 'For example, $\\chi_0+\\chi_1$ is $2$ at $1$ and $5$, and $0$ at $3$ and $7$. These are the classes with $n\\equiv1$ modulo $4$.' },
          { goal: 'With the coefficient $0$ at $\\chi_0$, make no sum negative and at least one sum positive.', setup, impossible: true, check: () => (c[0] ? 'the coefficient of $\\chi_0$ is not $0$.' : v().some((e) => e < 0) ? 'one of the sums is negative.' : 'all sums are $0$.'), why: 'The values of $\\chi_1,\\chi_2,\\chi_3$ each add up to $0$ over the four classes. So the four sums add up to $0$ too. To filter a class we need $\\chi_0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
