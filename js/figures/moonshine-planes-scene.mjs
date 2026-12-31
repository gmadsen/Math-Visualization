// ABOUTME: The figures of the page on moonshine: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/moonshine-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.


/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const mod = (/** @type {number} */ a, /** @type {number} */ p) => ((a % p) + p) % p;
const LAST = 26;
const mul = (/** @type {bigint[]} */ a, /** @type {bigint[]} */ b) => range(0, LAST).map((n) => range(0, n).reduce((s, i) => s + a[i] * b[n - i], 0n));
/** The product of (1 − q^(kn))^e over all n ≥ 1, up to q^LAST. @param {number} k @param {number} e @returns {bigint[]} */
function euler(k, e) { const a = range(0, LAST).map((n) => (n ? 0n : 1n)); for (let r = 0; r < Math.abs(e); r++) for (let n = k; n <= LAST; n += k) if (e > 0) for (let i = LAST; i >= n; i--) a[i] -= a[i - n]; else for (let i = n; i <= LAST; i++) a[i] += a[i - n]; return a; }
const E4 = range(0, LAST).map((n) => (n ? 240n * BigInt(range(1, n).filter((d) => n % d === 0).reduce((s, d) => s + d ** 3, 0)) : 1n));
const JQ = mul(mul(mul(E4, E4), E4), euler(1, -24));
/** The coefficient of q^n in J = j − 744. @param {number} n @returns {bigint} */
export const c = (n) => (n < -1 || n === 0 ? 0n : JQ[n + 1]);
/** The approximation e^(4π√n) / (√2 n^(3/4)). @param {number} n */
export const guess = (n) => Math.exp(4 * Math.PI * Math.sqrt(n)) / (Math.SQRT2 * n ** 0.75);
export const PRIMES = range(2, 97).filter((n) => range(2, n - 1).every((d) => n % d));
/** The exponents of the primes in the order of the Monster. @type {Record<number, number>} */
export const ORDER = { 2: 46, 3: 20, 5: 9, 7: 6, 11: 2, 13: 3, 17: 1, 19: 1, 23: 1, 29: 1, 31: 1, 41: 1, 47: 1, 59: 1, 71: 1 };
/** The dimensions of the four smallest irreducible representations, and their traces for an element of the class 2A. */
export const DIM = [1, 196883, 21296876, 842609326], TRACE = [1, 4371, 91884, 1139374], SERIES = [4372, 96256, 1240002];
/** c(n) with m₂, m₃, m₄ copies of the larger representations: the number of trivial ones that is left, and the trace. @param {number} n @param {number[]} m */
export const split = (n, m) => { const one = Number(c(n)) - m.reduce((s, k, i) => s + k * DIM[i + 1], 0); return { one, trace: one + m.reduce((s, k, i) => s + k * TRACE[i + 1], 0) }; };
/** The coefficient of p^a q^b in p⁻¹ ∏ (1 − p^m q^n)^c(mn), with the factors m ≤ M, n ≤ N, for a, b ≤ 3. @param {number} M @param {number} N @returns {(a: number, b: number) => bigint} */
export function product(M, N) { let P = new Map([['0,0', 1n]]); for (const m of range(1, M)) for (const n of range(-1, N)) { const e = c(m * n); if (!e) continue; const Q = new Map(); for (const [s, v] of P) { const [a, b] = s.split(',').map(Number); let w = v; for (let k = 0; a + k * m <= 4 && w; k++) { if (b + k * n <= 7) { const t = `${a + k * m},${b + k * n}`; Q.set(t, (Q.get(t) ?? 0n) + w); } w = (-w * (e - BigInt(k))) / BigInt(k + 1); } } P = Q; } return (a, b) => P.get(`${a + 1},${b}`) ?? 0n; }
/** Series of three classes of the Monster: q⁻¹∏(1 − qⁿ)^e/(1 − q^(pn))^e without its constant term. @type {Record<string, { p: number, e: number }>} */
export const CLASSES = { '5B': { p: 5, e: 6 }, '7B': { p: 7, e: 4 }, '13B': { p: 13, e: 2 } };
/** The coefficient of qⁿ in the series of a class. @type {(k: string, n: number) => number} */
export const series = (() => { /** @type {Record<string, number[]>} */ const S = Object.fromEntries(Object.entries(CLASSES).map(([k, { p, e }]) => [k, mul(euler(1, e), euler(p, -e)).map(Number)])); return (k, n) => (n < -1 || n === 0 ? 0 : S[k][n + 1]); })();
/** The coefficient of qⁿ in f² + af + b. @param {string} k @param {number} a @param {number} b @param {number} n */
export const square = (k, a, b, n) => range(-1, n + 1).reduce((s, i) => s + series(k, i) * series(k, n - i), 0) + a * series(k, n) + (n === 0 ? b : 0);
/** The coefficient of qⁿ in f(2τ) + f(τ/2) + f((τ + 1)/2). @param {string} k @param {number} n */
export const hecke = (k, n) => 2 * series(k, 2 * n) + (n % 2 ? 0 : series(k, n / 2));
/** The supersingular values of j in characteristic p: how many there are, and which of them lie in the field with p elements. @param {number} p */
export function ogg(p) {
  if (p < 5) return { all: 1, inside: [0] }; const pow = (/** @type {number} */ x, /** @type {number} */ n) => { let r = 1; for (let b = x, k = n; k; k >>= 1, b = (b * b) % p) if (k & 1) r = (r * b) % p; return r; };
  const zero = (/** @type {number} */ a, /** @type {number} */ b) => mod(range(0, p - 1).reduce((s, x) => s + pow(mod(x * x * x + a * x + b, p), (p - 1) / 2), 0), p) === 0, S = 1728 % p;
  return { all: Math.floor(p / 12) + { 1: 0, 5: 1, 7: 1, 11: 2 }[/** @type {1 | 5 | 7 | 11} */ (p % 12)], inside: range(0, p - 1).filter((j) => { if (j === 0) return zero(0, 1); if (j === S) return zero(1, 0); const k = (j * pow(mod(S - j, p), p - 2)) % p; return zero(3 * k, 2 * k); }) };
}
/** What S and T do with a pair of powers of an element of order n. @param {string} l @param {[number, number]} z @param {number} n @returns {[number, number]} */
export const act = (l, [x, y], n) => (l === 'S' ? [y, mod(-x, n)] : [x, (x + y) % n]);

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: r > 20 ? 72 : 28 }, (_, i, n = r > 20 ? 36 : 14) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / n), z[1] + r * Math.sin((Math.PI * i) / n)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }
const big = (/** @type {number | bigint} */ x) => String(x).replace('-', '−').replace(/\B(?=(\d{3})+$)/g, ' ');

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // How fast do the coefficients grow?
  grow: {
    height: 300, last: 250,
    desc: 'Bars for the number of digits of the coefficients of J.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mn-n', 0, () => change()); const change = () => { goals.update(); draw(); }, n = () => S.v + 1, q = () => guess(n()) / Number(c(n()));
      function draw() {
        S.show(String(n())); fig.clear(); frame(P, 142, 126); P.path([[-132, -100], [132, -100]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const i of range(1, 12)) { const x = -132 + 20.4 * i, h = 11 * Math.log10(Number(c(i))); P.path(corners(x - 8, -100, 16, h), { close: 1, fill: paint(i === n() ? 'yellow' : 'blue'), stroke: 'none' }); P.text([x, -114], String(i), { ...SMALL }, 0, 4); } P.text([-126, 104], 'height: number of digits of c(n)', { ...SMALL, 'text-anchor': 'start' }, 0, 4);
        const l = lines(fig, 312); l(48, `c(${n()}) = ${big(c(n()))}`, bold('yellow')); l(84, `digits: ${String(c(n())).length}`, bold('blue')); l(120, `approximation / c(${n()}) = ${q().toFixed(4)}`);
      }
      const start = () => { S.v = 0; };
      const goals = fig.goals({
        state: () => [n()],
        targets: [
          { goal: 'Find the first coefficient with more than $10$ digits.', setup: start, check: () => (String(c(n())).length <= 10 ? 'this one has at most $10$ digits.' : n() === 4 || 'there is an earlier one.'), why: 'It is $c(4)=20\\,245\\,856\\,256$.' },
          { goal: 'Find a coefficient for which the approximation is wrong by less than $1\\%$.', setup: start, check: () => (Math.abs(q() - 1) < 0.01 || `the quotient is $${q().toFixed(4)}$.`), why: 'From $n=10$ on. The error is about $\\frac3{32\\pi\\sqrt n}$, so it falls slowly.' },
          { goal: 'Find a coefficient that is larger than its approximation.', setup: start, impossible: true, check: () => 'the approximation is too large here.', why: 'The next term of the approximation is negative: $c(n)\\approx\\frac{e^{4\\pi\\sqrt n}}{\\sqrt2\\,n^{3/4}}\\left(1-\\frac3{32\\pi\\sqrt n}\\right)$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which primes divide the order?
  order: {
    height: 300, last: 250,
    desc: 'Bars for the exponents of the primes in a large number.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mn-p', 0, () => change()); const change = () => { goals.update(); draw(); }, p = () => PRIMES[S.v], e = () => ORDER[p()] ?? 0;
      function draw() {
        S.show(String(p())); fig.clear(); frame(P, 142, 126); P.path([[-134, -96], [134, -96]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const i of range(0, 20)) { const x = -125 + 12.5 * i, q = PRIMES[i], v = ORDER[q] ?? 0, on = i === S.v; if (v) P.path(corners(x - 5, -96, 10, 4 * v + 6), { close: 1, fill: paint(on ? 'yellow' : 'blue'), stroke: 'none' }); else ring(P, [x, -89], 4, { fill: 'none', stroke: paint(on ? 'yellow' : 'pink'), 'stroke-width': 1.8 }); if (on) P.text([x, -112], String(q), { ...SMALL, 'font-size': 14, fill: paint('yellow') }, 0, 5); }
        const l = lines(fig, 312); l(48, `the prime ${p()}`, bold('yellow')); l(84, e() ? `exponent in the order: ${e()}` : 'does not divide the order', bold(e() ? 'blue' : 'pink')); l(120, `elements of order ${p()}: ${e() ? 'yes' : 'no'}`);
      }
      const start = () => { S.v = 0; };
      const goals = fig.goals({
        state: () => [p()],
        targets: [
          { goal: 'Find a prime $p\\lt50$ for which no element has the order $p$.', setup: start, check: () => (p() >= 50 ? 'take a smaller prime.' : !e() || `$${p()}$ divides the order.`), why: 'The primes $37$ and $43$. By the theorem of Cauchy there is an element of order $p$ exactly if $p$ divides the order.' },
          { goal: 'Find a prime $p\\lt30$ whose exponent is larger than that of the prime before it.', setup: start, check: () => (p() >= 30 ? 'take a smaller prime.' : (S.v > 0 && e() > (ORDER[PRIMES[S.v - 1]] ?? 0)) || 'the exponent is not larger.'), why: 'Only $13$: it has the exponent $3$, and $11$ has the exponent $2$.' },
          { goal: 'Find a prime $p\\lt17$ that divides the order exactly once.', setup: start, impossible: true, check: () => (p() >= 17 ? 'take a smaller prime.' : `the exponent is $${e()}$.`), why: 'The primes $2,3,5,7,11,13$ all have an exponent of at least $2$. All larger primes in the order have the exponent $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we write the coefficient as a sum of dimensions?
  parts: {
    height: 300, last: 250,
    desc: 'Four bars for the parts of a coefficient.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'mn-a4', 0, () => change()), C = slider(fig, 'mn-a3', 0, () => change()), B = slider(fig, 'mn-a2', 0, () => change()); let k = '1'; const change = () => { goals.update(); draw(); }, n = () => +k, m = () => [B.v, C.v, D.v], R = () => split(n(), m()), showK = fig.choice('mn-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        showK(); B.show(String(B.v)); C.show(String(C.v)); D.show(String(D.v)); fig.clear(); frame(P, 142, 126);
        for (const i of [3, 2, 1, 0]) { const y = 84 - 52 * (3 - i), k = i ? m()[i - 1] : Math.max(0, R().one), part = (k * DIM[i]) / Number(c(n())); P.path(corners(-126, y - 24, 252, 14), { close: 1, fill: 'var(--panel)', stroke: 'none' }); if (k && R().one >= 0) P.path(corners(-126, y - 24, Math.max(3, 252 * part), 14), { close: 1, fill: paint(i ? 'blue' : 'yellow'), stroke: 'none' }); P.text([-126, y], `${big(k)} · ${big(DIM[i])}`, { ...SMALL, 'font-size': 13, 'text-anchor': 'start', fill: 'var(--ink)' }, 0, 3); }
        const l = lines(fig, 312), one = R().one; l(48, `c(${n()}) = ${big(c(n()))}`, BOLD); l(84, one < 0 ? 'the sum is too large' : `left for dimension 1: ${big(one)}`, bold(one < 0 ? 'pink' : 'yellow'));
      }
      const start = () => { k = '1'; B.v = 0; C.v = 0; D.v = 0; };
      const goals = fig.goals({
        state: () => [n(), ...m()],
        targets: [
          { goal: 'Write $c(2)$ as a sum with exactly one representation of dimension $1$.', setup: start, check: () => (n() !== 2 ? 'take $c(2)$.' : R().one < 0 ? 'the sum is too large.' : R().one === 1 || 'there are more of dimension $1$.'), why: '$21493760=21296876+196883+1$. This is the next equation, found by John Thompson.' },
          { goal: 'Write $c(2)$ in another way: with a representation of dimension $196883$, but without one of dimension $21296876$.', setup: start, check: () => (n() !== 2 ? 'take $c(2)$.' : R().one < 0 ? 'the sum is too large.' : C.v ? 'leave out the dimension $21296876$.' : B.v > 0 || 'use the dimension $196883$.'), why: 'This works too, but with so few copies we need millions of trivial representations. So a sum of dimensions alone proves nothing.' },
          { goal: 'Write $c(1)$ without a representation of dimension $1$.', setup: start, impossible: true, check: () => (n() !== 1 ? 'take $c(1)$.' : R().one < 0 ? 'the sum is too large.' : 'there is still a rest for dimension $1$.'), why: '$196884$ is not divisible by $196883$, and all other dimensions are too large. So a vector is left that every element of the Monster fixes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which sum gives the right trace?
  trace: {
    height: 300, last: 250,
    desc: 'Four bars for the parts of a coefficient, with a second number to match.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'mn-b4', 0, () => change()), C = slider(fig, 'mn-b3', 0, () => change()), B = slider(fig, 'mn-b2', 0, () => change()); let k = '1'; const change = () => { goals.update(); draw(); }, n = () => +k, m = () => [B.v, C.v, D.v], R = () => split(n(), m()), showK = fig.choice('mn-t', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        showK(); B.show(String(B.v)); C.show(String(C.v)); D.show(String(D.v)); fig.clear(); frame(P, 142, 126);
        for (const i of [3, 2, 1, 0]) { const y = 84 - 52 * (3 - i), k = i ? m()[i - 1] : Math.max(0, R().one), part = (k * DIM[i]) / Number(c(n())); P.path(corners(-126, y - 24, 252, 14), { close: 1, fill: 'var(--panel)', stroke: 'none' }); if (k && R().one >= 0) P.path(corners(-126, y - 24, Math.max(3, 252 * part), 14), { close: 1, fill: paint(i ? 'blue' : 'yellow'), stroke: 'none' }); P.text([-126, y], `${big(k)} · ${big(DIM[i])}`, { ...SMALL, 'font-size': 13, 'text-anchor': 'start', fill: 'var(--ink)' }, 0, 3); }
        const l = lines(fig, 312), r = R(), ok = r.trace === SERIES[n() - 1]; l(48, `c(${n()}) = ${big(c(n()))}`, BOLD); l(84, r.one < 0 ? 'the sum is too large' : `trace: ${big(r.trace)}`, bold(r.one < 0 ? 'pink' : 'orange')); l(108, `needed: ${big(SERIES[n() - 1])}`, bold('green')); l(144, ok ? 'the traces agree' : 'the traces differ', bold(ok ? 'green' : 'pink'));
      }
      const start = () => { k = '1'; B.v = 0; C.v = 0; D.v = 0; };
      const goals = fig.goals({
        state: () => [n(), ...m()],
        targets: [
          { goal: 'Find the sum for $c(2)$ with the right trace.', setup: start, check: () => (n() !== 2 ? 'take $c(2)$.' : R().trace === SERIES[1] || 'the traces differ.'), why: 'One of each: $91884+4371+1=96256$.' },
          { goal: 'Find the sum for $c(3)$ with the right trace.', setup: start, check: () => (n() !== 3 ? 'take $c(3)$.' : R().trace === SERIES[2] || 'the traces differ.'), why: '$1139374+91884+2\\cdot4371+2\\cdot1=1240002$. So the trace decides how often each representation appears.' },
          { goal: 'Find a sum for $c(2)$ with the right trace, but without the dimension $21296876$.', setup: start, impossible: true, check: () => (n() !== 2 ? 'take $c(2)$.' : C.v ? 'leave out the dimension $21296876$.' : 'the traces differ.'), why: 'With $m$ representations of dimension $196883$ the trace is $21493760-192512\\,m$. This is never $96256$ for a whole number $m$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What is left of the product?
  product: {
    height: 300, last: 250,
    desc: 'A table of nine coefficients, most of them large.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mn-m', 0, () => change()), T = slider(fig, 'mn-q', 0, () => change()); const change = () => { goals.update(); draw(); }, M = () => S.v + 1, N = () => T.v + 1, X = () => { const f = product(M(), N()); return [1, 2, 3].map((a) => [1, 2, 3].map((b) => f(a, b))); }, left = () => X().flat().filter((v) => v !== 0n).length;
      function draw() {
        S.show(String(M())); T.show(String(N())); fig.clear(); frame(P, 142, 126); const Z = X(); for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) { const x = -86 + 74 * a, y = -72 + 58 * b, v = Z[a][b]; P.path(corners(x - 34, y - 26, 68, 52), { close: 1, fill: v === 0n ? wash('green', 26) : wash('pink', 26), stroke: paint(v === 0n ? 'green' : 'pink'), 'stroke-width': 1.4 }); P.text([x, y], v === 0n ? '0' : pts(String(v).replace('-', '').length, 'digit'), { ...SMALL, 'font-size': 13, fill: 'var(--ink)' }, 0, 5); } for (const a of [0, 1, 2]) { P.text([-86 + 74 * a, -112], ['p', 'p²', 'p³'][a], { ...SMALL, 'font-size': 14 }, 0, 4); P.text([-130, -72 + 58 * a], ['q', 'q²', 'q³'][a], { ...SMALL, 'font-size': 14 }, 0, 4); } P.text([-12, 98], 'the coefficients of the product', { ...SMALL }, 0, 4);
        const l = lines(fig, 312); l(48, `factors with m ≤ ${M()}, n ≤ ${N()}`, BOLD); l(84, left() ? `${left()} of 9 are not 0` : 'all nine are 0', bold(left() ? 'pink' : 'green'));
      }
      const start = () => { S.v = 0; T.v = 0; };
      const goals = fig.goals({
        state: () => [M(), N()],
        targets: [
          { goal: 'Make the coefficient of $pq^2$ equal to $0$.', setup: start, check: () => (X()[0][1] === 0n || 'it is not $0$ yet.'), why: 'It is $c(3)+\\frac{c(1)^2-c(1)}2-c(4)$, if we use $m\\le2$ and $n\\le3$. So $c(4)$ follows from $c(1)$ and $c(3)$.' },
          { goal: 'Make all nine coefficients equal to $0$.', setup: start, check: () => (left() === 0 || `$${left()}$ of them are not $0$.`), why: 'We need $m\\le4$ and $n\\le4$. With all factors every coefficient of $p^aq^b$ with $a,b\\ge1$ is $0$.' },
          { goal: 'Make all nine coefficients equal to $0$ with factors for $m\\le3$ only.', setup: start, impossible: true, check: () => (M() > 3 ? 'use only $m\\le3$.' : `$${left()}$ of them are not $0$.`), why: 'The factors with $m=4$ are the only ones that bring $c(4)$ into the coefficient of $p^3q$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which square has only one pole term?
  faber: {
    height: 300, last: 250,
    desc: 'Two rows of numbers that are compared.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mn-s', 4, () => change()), T = slider(fig, 'mn-u', 20, () => change()); let k = '13B'; const change = () => { goals.update(); draw(); }, a = () => S.v - 3, b = () => T.v - 20, u = (/** @type {number} */ n) => square(k, a(), b(), n), good = () => u(-1) === 0 && u(0) === 0, showK = fig.choice('mn-f', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(neg(a())); T.show(neg(b())); showK(); fig.clear(); frame(P, 142, 126); const R = [-2, -1, 0, 1, 2, 3, 4]; for (const [i, n] of R.entries()) { const x = -108 + 38.5 * i - 4, v = [u(n), n === -2 ? 1 : n < 1 ? 0 : hecke(k, n)], ok = v[0] === v[1]; for (const [r, y] of [38, -38].entries()) { P.path(corners(x - 18, y - 17, 36, 34), { close: 1, fill: wash(ok ? 'green' : 'pink', 24), stroke: paint(ok ? 'green' : 'pink'), 'stroke-width': 1.3 }); P.text([x, y], neg(v[r]), { ...SMALL, 'font-size': 13, fill: 'var(--ink)' }, 0, 5); } P.text([x, 0], `q${n < 0 ? '⁻' : ''}${['⁰', '¹', '²', '³', '⁴'][Math.abs(n)]}`, { ...SMALL, 'font-size': 13 }, 0, 5); } P.text([0, 80], 'the coefficients of f² + af + b', { ...SMALL }, 0, 4); P.text([0, -80], 'the coefficients of the sum on the right', { ...SMALL }, 0, 4);
        const l = lines(fig, 312), t = (/** @type {number} */ n) => { const v = series(k, n); return `${v < 0 ? '−' : '+'} ${Math.abs(v) === 1 ? '' : Math.abs(v)}q${['', '', '²', '³'][n]}`; }; l(48, `class ${k}`, BOLD); l(72, `f = q⁻¹ ${t(1)} ${t(2)} ${t(3)} …`, bold('blue')); l(108, `f²${a() ? ` ${a() < 0 ? '−' : '+'} ${Math.abs(a())}f` : ''} ${b() < 0 ? '−' : '+'} ${Math.abs(b())}`, bold('yellow')); l(144, good() ? 'both rows agree' : 'the rows differ', bold(good() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 4; T.v = 20; k = '13B'; };
      const goals = fig.goals({
        state: () => [a(), b(), k.length, k.charCodeAt(0)],
        targets: [
          { goal: 'Take the class 13B, and choose $a$ and $b$ so that both rows agree.', setup: start, check: () => (k !== '13B' ? 'take the class 13B.' : good() || 'the rows differ.'), why: '$a=0$ and $b=2$. The number $b$ is $-2$ times the coefficient of $q$ in $f$.' },
          { goal: 'Do the same for the class 5B.', setup: start, check: () => (k !== '5B' ? 'take the class 5B.' : good() || 'the rows differ.'), why: '$a=0$ and $b=-18$, because $f=q^{-1}+9q+\\dots$ Only two numbers were chosen, but all coefficients agree.' },
          { goal: 'Take $a\\ne0$, and choose $b$ so that both rows agree.', setup: start, impossible: true, check: () => (!a() ? 'here $a=0$.' : 'the coefficient of $q^{-1}$ is $a$, and it must be $0$.'), why: 'The square $f^2$ has no term $q^{-1}$, because $f$ has no constant term. So $af$ brings a term $aq^{-1}$ that nothing removes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which primes have all special values inside?
  ogg: {
    height: 300, last: 250,
    desc: 'Disks for the special values of j in a finite field and outside of it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mn-o', 0, () => change()); const change = () => { goals.update(); draw(); }, p = () => PRIMES[S.v], M = () => ogg(p()), pairs = () => (M().all - M().inside.length) / 2, first = () => pairs() > 0 && range(0, S.v - 1).every((i) => { const o = ogg(PRIMES[i]); return o.all === o.inside.length; });
      function draw() {
        S.show(String(p())); fig.clear(); frame(P, 142, 126); const m = M(); ring(P, [-46, 0], 82, { fill: wash('blue', 12), stroke: paint('blue'), 'stroke-width': 1.6 }); P.text([-46, 104], `field with ${pts(p(), 'element')}`, { ...SMALL }, 0, 4); const w = m.inside.length, X = (/** @type {number} */ i) => /** @type {Pt} */ (w === 1 ? [-46, 0] : [-46 + 50 * Math.sin((2 * Math.PI * i) / w), 50 * Math.cos((2 * Math.PI * i) / w)]); m.inside.forEach((j, i) => { ring(P, X(i), 15, { fill: paint('blue'), stroke: 'none' }); P.text(X(i), String(j), { ...NUM, 'font-size': 14, fill: 'var(--on-accent)' }, 0, 5); });
        for (const i of range(0, pairs() - 1)) { const y = 34 * (i - (pairs() - 1) / 2); P.path([[70, y], [112, y]], { stroke: paint('orange'), 'stroke-width': 2 }); P.dot([70, y], 9, paint('orange')); P.dot([112, y], 9, paint('orange')); }
        const l = lines(fig, 312); l(48, `the prime ${p()}`, BOLD); l(84, `special values: ${m.all}`); l(108, `inside the field: ${w}`, bold('blue')); l(132, `pairs outside: ${pairs()}`, bold('orange')); l(168, ORDER[p()] ? 'divides the order' : 'does not divide the order', bold(ORDER[p()] ? 'green' : 'pink'));
      }
      const start = () => { S.v = 0; };
      const goals = fig.goals({
        state: () => [p()],
        targets: [
          { goal: 'Find a prime $p\\gt50$ with all special values inside of the field.', setup: start, check: () => (p() < 50 ? 'take a larger prime.' : pairs() === 0 || `there ${pairs() === 1 ? 'is one pair' : `are $${pairs()}$ pairs`} outside.`), why: 'The primes $59$ and $71$. After $71$ there is no other one, however far we go.' },
          { goal: 'Find the smallest prime with a pair outside of the field.', setup: start, check: () => (!pairs() ? 'all special values are inside.' : first() || 'there is a smaller one.'), why: 'It is $37$. This is also the smallest prime that does not divide the order of the Monster.' },
          { goal: 'Find a prime that does not divide the order, but has all special values inside.', setup: start, impossible: true, check: () => (ORDER[p()] ? 'this prime divides the order.' : 'there is a pair outside.'), why: 'The two lists of primes are the same. Andrew Ogg saw this in 1975.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which pairs can be reached?
  pairs: {
    height: 300, last: 250,
    desc: 'A square grid of pairs with a marked pair that moves.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = '4', z = /** @type {[number, number]} */ ([1, 0]); const change = () => { goals.update(); draw(); }, n = () => +k, seen = () => { const O = [z], has = (/** @type {number[]} */ a) => O.some((b) => a.join() === b.join()); for (const o of O) for (const l of ['S', 'T']) { const w = act(l, o, n()); if (!has(w)) O.push(w); } return O; }, showK = fig.choice('mn-g', () => k, (/** @type {string} */ v) => { k = v; z = [1, 0]; change(); }); fig.press('mn-l', (/** @type {string} */ v) => { z = act(v, z, n()); change(); });
      function draw() {
        showK(); fig.clear(); frame(P, 142, 126); const s = 184 / n(), O = seen().map(String), X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-82 + s * (x + 0.5), -88 + s * (y + 0.5)]); for (const x of range(0, n() - 1)) { P.text([X(x, 0)[0], -106], `u${['⁰', '', '²', '³', '⁴', '⁵'][x]}`.replace('u⁰', '1'), { ...SMALL }, 0, 4); P.text([-100, X(0, x)[1]], `u${['⁰', '', '²', '³', '⁴', '⁵'][x]}`.replace('u⁰', '1'), { ...SMALL }, 0, 4); for (const y of range(0, n() - 1)) { const on = O.includes(`${x},${y}`); P.path(corners(X(x, y)[0] - s / 2 + 1.5, X(x, y)[1] - s / 2 + 1.5, s - 3, s - 3), { close: 1, fill: on ? wash('blue', 34) : 'var(--panel)', stroke: 'none' }); } } P.dot(X(...z), 9, paint('yellow'));
        const w = (/** @type {number} */ x) => (x ? (x === 1 ? 'u' : `u${['', '', '²', '³', '⁴', '⁵'][x]}`) : '1'), l = lines(fig, 312); l(48, `u has the order ${n()}`, BOLD); l(84, `the pair (${w(z[0])}, ${w(z[1])})`, bold('yellow')); l(120, `pairs that can be reached: ${O.length}`, bold('blue'));
      }
      const start = () => { k = '4'; z = [1, 0]; };
      const goals = fig.goals({
        state: () => [n(), ...z],
        targets: [
          { goal: 'Take the order $4$, and lead $(u,1)$ to $(1,u)$.', setup: start, check: () => (n() !== 4 ? 'take the order $4$.' : (z[0] === 0 && z[1] === 1) || 'you are at another pair.'), why: 'Three times $S$. So the series of $u$ on the space $V$ and the dimensions of the twisted space $V(u)$ contain the same information.' },
          { goal: 'Take the order $4$, and lead $(u,1)$ to $(u^2,u)$.', setup: start, check: () => (n() !== 4 ? 'take the order $4$.' : (z[0] === 2 && z[1] === 1) || 'you are at another pair.'), why: 'For example $T,T,S,S,S$.' },
          { goal: 'Take the order $4$, and lead $(u,1)$ to $(u^2,1)$.', setup: start, impossible: true, check: () => (n() !== 4 ? 'take the order $4$.' : 'you are at another pair.'), why: 'The two elements of the pair always generate the same group. The pair $(u^2,1)$ generates a smaller one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
