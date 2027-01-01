// ABOUTME: The figures of the page on forms of half-integral weight: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/cover-planes.mjs for the live figures.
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
/** Four matrices a, b, c, d with the determinant 1. */
export const MATRICES = /** @type {Record<string, [number, number, number, number]>} */ ({ s: [0, -1, 1, 0], i: [0, 1, -1, 0], n: [-1, 0, 0, -1], u: [1, 0, 1, 1] });
/** @typedef {[number, number]} Complex */
const times = (/** @type {Complex} */ a, /** @type {Complex} */ b) => /** @type {Complex} */ ([a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]);
const over = (/** @type {Complex} */ a, /** @type {Complex} */ b) => { const m = b[0] ** 2 + b[1] ** 2, [x, y] = times(a, [b[0], -b[1]]); return /** @type {Complex} */ ([x / m, y / m]); };
const factor = (/** @type {number[]} */ g, /** @type {Complex} */ t) => /** @type {Complex} */ ([g[2] * t[0] + g[3], g[2] * t[1]]);
/** The root with an angle above −90° and at most 90°. @param {Complex} w */
const root = (w) => { const y = Math.abs(w[1]) < 1e-12 ? 0 : w[1], r = Math.sqrt(Math.hypot(w[0], y)), t = (y === 0 && w[0] < 0 ? Math.PI : Math.atan2(y, w[0])) / 2; return /** @type {Complex} */ ([r * Math.cos(t), r * Math.sin(t)]); };
/** The roots of cτ + d for g after h, for h, and for the product gh, and the sign between them. @param {string} g @param {string} h @param {Complex} t */
export const branches = (g, h, t) => { const A = MATRICES[g], B = MATRICES[h], Bt = over([B[0] * t[0] + B[1], B[0] * t[1]], factor(B, t)), AB = [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3]], one = root(factor(A, Bt)), two = root(factor(B, t)), whole = root(factor(AB, t)), product = times(one, two); return { one, two, whole, product, sign: product[0] * whole[0] + product[1] * whole[1] > 0 ? 1 : -1 }; };
const SIZE = 640;
const mul = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const c = Array(SIZE + 1).fill(0); for (let i = 0; i <= SIZE; i += 1) if (a[i]) for (let j = 0; j + i <= SIZE; j += 1) c[i + j] += a[i] * b[j]; return c; };
const theta = range(0, SIZE).map((n) => (n === 0 ? 1 : Number.isInteger(Math.sqrt(n)) ? 2 : 0));
/** The number of ways to write 0, 1, …, 16 as a sum of k squares. @param {number} k */
export const squares = (k) => { let p = [1, ...Array(16).fill(0)]; for (let i = 0; i < k; i += 1) p = p.map((_, n) => range(0, n).reduce((s, j) => s + p[j] * theta[n - j], 0)); return p; };
/** The sum of the divisors of n for odd n, a form of weight 2. */
const odd = range(0, SIZE).map((n) => (n % 2 ? range(1, n).reduce((s, d) => s + (n % d ? 0 : d), 0) : 0));
const four = mul(mul(theta, theta), mul(theta, theta)), cusp = mul(mul(theta, odd), four.map((x, n) => x - 16 * odd[n])), FIRST = mul(cusp, four), SECOND = mul(cusp, odd);
/** The coefficients of θF(θ⁴ − 16F)(θ⁴ + aF), a cusp form of weight 13/2. @param {number} a @param {number} n */
export const mixed = (a, n) => FIRST[n] + a * SECOND[n];
export const half = (/** @type {number} */ n) => mixed(-2, n);
/** The quadratic character with the discriminant D. @param {number} D @param {number} n */
export const character = (D, n) => { let r = 1, m = n; for (let p = 2; p <= m; p += 1) while (m % p === 0) { m /= p; if (D % p === 0) return 0; if (p === 2) r *= D % 8 === 1 || D % 8 === 7 ? 1 : -1; else { let t = 1; for (let i = 0; i < (p - 1) / 2; i += 1) t = (t * (D % p)) % p; r *= t === 1 ? 1 : -1; } } return r; };
/** The terms of Shimura's sum for the coefficient n, with the discriminant D. @param {number} D @param {number} n */
export const lift = (D, n) => range(1, n).filter((d) => n % d === 0).map((d) => ({ d, sign: character(D, d), c: half((D * n * n) / (d * d)), term: character(D, d) * d ** 5 * half((D * n * n) / (d * d)) }));
export const total = (/** @type {number} */ D, /** @type {number} */ n) => lift(D, n).reduce((s, t) => s + t.term, 0);
/** The coefficients of Δ = q∏(1 − qⁿ)²⁴. */
export const TAU = (() => { const e = Array(200).fill(0); e[0] = 1; for (let k = 0; k < 24; k += 1) for (let m = 1; m < 200; m += 1) for (let i = 199; i >= m; i -= 1) e[i] -= e[i - m]; return [0, ...e]; })();
export const DISCRIMINANTS = [1, 5, 8, 12, 13, 17, 21, 24, 28, 29, 33, 37, 40, 41];
/** The value of the L-series of Δ, twisted by D, at the center 6. @param {number} D */
const center = (D) => 2 * range(1, 199).reduce((s, n) => { const x = (2 * Math.PI * n) / D; let t = 1, q = 1; for (let j = 1; j < 6; j += 1) { t *= x / j; q += t; } return s + (character(D, n) * TAU[n] * q * Math.exp(-x)) / n ** 6; }, 0);
export const VALUES = DISCRIMINANTS.map((D) => ({ D, L: center(D) / center(1), square: half(D) ** 2 / D ** 5.5 }));
const free = (/** @type {number} */ n) => range(2, 7).every((d) => n % (d * d) !== 0);
/** Tunnell's two numbers of solutions, for n without square factors. @param {number} n */
export const tunnell = (n) => { const e = n % 2 ? 2 : 4, m = n % 2 ? n : n / 2, count = (/** @type {number} */ k) => { let s = 0; for (let x = -5; x <= 5; x += 1) for (let y = -7; y <= 7; y += 1) for (let z = -2; z <= 2; z += 1) if (e * x * x + y * y + k * z * z === m) s += 1; return s; }; return { free: free(n), A: count(8), B: count(32) }; };
/** Triangles with the area n: three whole numbers and a common denominator. */
export const TRIANGLES = /** @type {Record<number, number[]>} */ ({ 5: [9, 40, 41, 6], 6: [3, 4, 5, 1], 7: [175, 288, 337, 60], 13: [23400, 104329, 106921, 9690], 14: [16, 63, 65, 6], 15: [8, 15, 17, 2], 21: [7, 24, 25, 2], 22: [99, 4900, 4901, 105], 30: [5, 12, 13, 1], 34: [17, 144, 145, 6], 39: [25, 312, 313, 10], 41: [369, 800, 881, 60], 46: [2783, 7056, 7585, 462] });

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
const big = (/** @type {number | bigint} */ x) => String(x).replace('-', '−').replace(/\B(?=(\d{3})+$)/g, ' '), frac = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return a === 0 ? '0' : b / x === 1 ? String(a / x) : `${a / x}/${b / x}`; };
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
const sup = (/** @type {number | string} */ n) => [...String(n)].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])).join('');
export const FIGURES = {
  // Do the square roots fit together?
  branch: {
    height: 300, last: 250,
    desc: 'Four arrows from the origin.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let g = 'u', h = 's'; const X = slider(fig, 'hw-x', 3, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('hw-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), seen2 = fig.choice('hw-h', () => h, (/** @type {string} */ v) => { h = v; change(); }), B = () => branches(g, h, [X.v / 10, 0.9]);
      function draw() {
        seen1(); seen2(); X.show(dec(X.v / 10, 1)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const b = B(), u = 62, at = (/** @type {Complex} */ z) => /** @type {Pt} */ ([u * z[0], u * z[1]]); go(P, [0, 0], at(b.one), 0, 'blue', 2.6); go(P, [0, 0], at(b.two), 0, 'yellow', 2.6); go(P, [0, 0], at(b.product), 0, 'green', 4.6); go(P, [0, 0], at(b.whole), 0, 'pink', 2.2);
        const l = lines(fig, 312); l(48, 'root for g at hτ', bold('blue')); l(70, 'root for h at τ', bold('yellow')); l(92, 'product of both', bold('green')); l(114, 'root for gh at τ', bold('pink')); l(150, `sign: ${b.sign > 0 ? '+1' : '−1'}`, BOLD);
      }
      const start = () => { g = 'u'; h = 's'; X.v = 3; };
      const goals = fig.goals({
        state: () => ['sinu'.indexOf(g), 'sinu'.indexOf(h), X.v],
        targets: [
          { goal: 'Take $g=S$, and get the sign $-1$.', setup: start, check: () => (g !== 's' ? 'take $g=S$.' : B().sign < 0 || 'the sign is $+1$.'), why: '$h=-1$. The angles of the two roots add up to more than $90^\\circ$, and the root for $gh$ lies on the other side.' },
          { goal: 'Take $g=h$, and get the sign $-1$.', setup: start, check: () => (g !== h ? 'take $g=h$.' : B().sign < 0 || 'the sign is $+1$.'), why: '$g=h=S^{-1}$ or $g=h=-1$. In the second case $gh=1$ has the root $1$, but $i\\cdot i=-1$.' },
          { goal: 'Take $g=h=S$, and get the sign $-1$.', setup: start, impossible: true, check: () => (g !== 's' || h !== 's' ? 'take $g=h=S$.' : B().sign < 0 || 'the sign is $+1$ for this $\\tau$.'), why: 'The sign cannot jump if $\\tau$ moves a little, so it does not depend on $\\tau$. Here it is always $+1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How often is n a sum of squares?
  squares: {
    height: 300, last: 250,
    desc: 'Bars for the numbers of ways to write n as a sum of squares.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const K = slider(fig, 'hw-k', 2, () => change()), N = slider(fig, 'hw-n', 1, () => change()); const change = () => { goals.update(); draw(); }; const R = () => squares(K.v), v = () => R()[N.v];
      function draw() {
        K.show(String(K.v)); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const r = R(), top = Math.max(...r); P.path([[-134, -92], [134, -92]], { stroke: paint('mute') }); r.forEach((x, n) => { const X = -120 + 15 * n, c = n === N.v ? 'yellow' : 'blue'; if (x) P.path(corners(X - 5.5, -92, 11, Math.max(2, (200 * x) / top)), { close: 1, fill: wash(c, 50), stroke: paint(c) }); else P.dot([X, -92], 4.5, paint(n === N.v ? 'yellow' : 'pink')); if (n % 4 === 0) P.text([X, -110], String(n), { ...SMALL, 'font-size': 14 }, 0, 5); });
        const l = lines(fig, 312); l(48, `weight: ${frac(K.v, 2)}`, START); l(82, `ways to write ${N.v}`, START); l(102, `with ${K.v} ${K.v === 1 ? 'square' : 'squares'}: ${big(v())}`, bold('yellow'));
      }
      const start = () => { K.v = 2; N.v = 1; };
      const goals = fig.goals({
        state: () => [K.v, N.v],
        targets: [
          { goal: 'Take $3$ squares, and find a number that is not a sum of them.', setup: start, check: () => (K.v !== 3 ? 'take $k=3$.' : v() === 0 || `there are $${v()}$ ways.`), why: '$n=7$ or $n=15$. Legendre proved that exactly the numbers $4^a(8b+7)$ are missing.' },
          { goal: 'Take $4$ squares, and find a number with more than $150$ ways.', setup: start, check: () => (K.v !== 4 ? 'take $k=4$.' : v() > 150 || `there are $${v()}$ ways.`), why: '$n=14$ or $n=15$, with $192$ ways each. For odd $n$ it is $8$ times the sum of the divisors.' },
          { goal: 'Take $4$ squares, and find a number that is not a sum of them.', setup: start, impossible: true, check: () => (K.v !== 4 ? 'take $k=4$.' : `there are $${v()}$ ways.`), why: 'The formula for $k=4$ is a sum of divisors, and this is never $0$. So each number is a sum of four squares.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which form is hidden in the squares?
  lift: {
    height: 300, last: 250,
    desc: 'A table with one row for each divisor of n.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let D = 1; const N = slider(fig, 'hw-m', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('hw-d', () => String(D), (/** @type {string} */ v) => { D = +v; change(); }), T = () => total(D, N.v), q = () => T() / half(D);
      function draw() {
        seen1(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const rows = lift(D, N.v), y = (/** @type {number} */ i) => 62 - 34 * i, put = (/** @type {number} */ x, /** @type {number} */ Y, /** @type {string} */ t, /** @type {any} */ st) => P.text([x, Y], t, { ...SMALL, 'font-size': 14.5, fill: 'var(--ink)', ...st }, 0, 5); put(-124, 98, 'd', {}); put(-84, 98, '± d⁵', { fill: paint('blue') }); put(-16, 98, 'c', { fill: paint('yellow') }); put(84, 98, 'product', { fill: paint('green') }); P.path([[-134, 84], [134, 84]], { stroke: paint('mute') }); rows.forEach((r, i) => { put(-124, y(i), String(r.d), {}); put(-84, y(i), big(r.sign * r.d ** 5), { fill: paint('blue') }); put(-16, y(i), big(r.c), { fill: paint('yellow') }); put(84, y(i), big(r.term), { fill: paint('green') }); }); P.path([[-134, y(rows.length) + 16], [134, y(rows.length) + 16]], { stroke: paint('mute') }); put(84, y(rows.length), big(T()), { fill: paint('green'), 'font-weight': 700 });
        const l = lines(fig, 312); l(48, `c(${D}) = ${big(half(D))}`, bold('yellow')); l(82, 'sum divided by', START); l(102, `c(${D}): ${big(q())}`, bold('green'));
      }
      const start = () => { D = 1; N.v = 1; };
      const goals = fig.goals({
        state: () => [D, N.v],
        targets: [
          { goal: 'Get the quotient $-24$ with $D=5$.', setup: start, check: () => (D !== 5 ? 'take $D=5$.' : q() === -24 || `the quotient is $${q()}$.`), why: '$n=2$. This is the second coefficient of $\\Delta=q-24q^2+252q^3-\\dots$' },
          { goal: 'Get a quotient above $4000$ with $D\\gt5$.', setup: start, check: () => (D <= 5 ? 'take a larger $D$.' : q() > 4000 || `the quotient is $${q()}$.`), why: '$n=5$ and the quotient $4830$. It is the fifth coefficient of $\\Delta$, whatever $D$ is.' },
          { goal: 'Take $n=3$, and get a quotient other than $252$.', setup: start, impossible: true, check: () => (N.v !== 3 ? 'take $n=3$.' : `it is $${q()}$.`), why: 'For each $D$ the sums are $c(D)$ times the coefficients of the same form. This is the theorem of Shimura.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can half of the coefficients vanish?
  filter: {
    height: 300, last: 250,
    desc: 'Bars above and below a line, in two colors.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'hw-a', 0, () => change()); const change = () => { goals.update(); draw(); }; const bad = () => range(1, 16).filter((n) => n % 4 > 1 && mixed(A.v, n) !== 0).length;
      function draw() {
        A.show(neg(A.v)); fig.clear(); frame(P, 142, 126); for (const n of range(1, 16)) { const v = mixed(A.v, n), x = -136 + 16 * n, c = n % 4 > 1 ? 'pink' : 'blue', t = Math.sign(v) * 8.4 * Math.log2(1 + Math.abs(v)); if (v) P.path(corners(x - 5.5, Math.min(0, t), 11, Math.abs(t)), { close: 1, fill: wash(c, 50), stroke: paint(c) }); else P.dot([x, 0], 3.5, paint(c)); } P.path([[-134, 0], [134, 0]], { stroke: paint('mute') });
        const l = lines(fig, 312); [1, 2, 3, 4, 5].forEach((n, i) => l(46 + 20 * i, `c(${n}) = ${big(mixed(A.v, n))}`, bold(n % 4 > 1 ? 'pink' : 'blue'))); l(166, `pink bars: ${bad()}`, BOLD);
      }
      const start = () => { A.v = 0; };
      const goals = fig.goals({
        state: () => [A.v],
        targets: [
          { goal: 'Let all pink bars vanish.', setup: start, check: () => (bad() === 0 || `there are $${bad()}$ pink bars.`), why: '$a=-2$. Then the form is $q-56q^4+120q^5-240q^8+9q^9+\\dots$, and it belongs to $\\Delta$.' },
          { goal: 'Let $c(4)$ be larger than $30$.', setup: start, check: () => (mixed(A.v, 4) > 30 || `$c(4)$ is $${mixed(A.v, 4)}$.`), why: '$a=4$ gives $c(4)=40$. Such a form is a mixture, and its pink bars remain.' },
          { goal: 'Let $c(1)$ be $0$.', setup: start, impossible: true, check: () => (`$c(1)$ is $${mixed(A.v, 1)}$.`), why: 'The parameter $a$ changes the form only from $q^2$ on. And a form with $c(1)=0$ would be a multiple of the second part alone.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does the square of a coefficient measure?
  value: {
    height: 300, last: 250,
    desc: 'Yellow dots inside blue circles, one pair for each number D.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'hw-i', 0, () => change()); const change = () => { goals.update(); draw(); }; const V = () => VALUES[S.v];
      function draw() {
        S.show(String(V().D)); fig.clear(); frame(P, 142, 126); P.path([[-134, -96], [134, -96]], { stroke: paint('mute') }); VALUES.forEach((v, i) => { const x = -123.5 + 19 * i, on = i === S.v; P.path([[x, -96], [x, -96 + 46 * v.L]], { stroke: paint(on ? 'green' : 'line'), 'stroke-width': on ? 3 : 1.6 }); ring(P, [x, -96 + 46 * v.L], 8, { fill: 'var(--inset)', stroke: paint('blue'), 'stroke-width': 2.4 }); P.dot([x, -96 + 46 * v.square], 4, paint('yellow')); if (i % 2 === 0) P.text([x, -114], String(v.D), { ...SMALL, 'font-size': 13.5, fill: on ? paint('green') : paint('mute') }, 0, 5); });
        const l = lines(fig, 312), v = V(); l(48, `c(${v.D}) = ${big(half(v.D))}`, BOLD); l(82, `from c(${v.D})²: ${dec(v.square, 4)}`, bold('yellow')); l(104, `from L: ${dec(v.L, 4)}`, bold('blue'));
      }
      const start = () => { S.v = 0; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find the largest value.', setup: start, check: () => (V().D === 24 || `here it is $${dec(V().L, 2)}$.`), why: '$D=24$ with $4.31$. Both ways of calculation agree for each $D$.' },
          { goal: 'Find a negative coefficient whose value is less than $0.1$.', setup: start, check: () => (half(V().D) >= 0 ? 'the coefficient is not negative.' : V().L < 0.1 || `the value is $${dec(V().L, 2)}$.`), why: '$D=17$ with $c(17)=-240$. The coefficient is small for its place, and so is the value of $L$.' },
          { goal: 'Find a negative value of $L$.', setup: start, impossible: true, check: () => (`the value is $${dec(V().L, 4)}$.`), why: 'The value is a square times a positive number. Without this formula it is hard to see that it cannot be negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which whole numbers are areas?
  area: {
    height: 300, last: 250,
    desc: 'A right-angled triangle, or a note that none is known.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = slider(fig, 'hw-t', 1, () => change()); const change = () => { goals.update(); draw(); }; const T = () => tunnell(N.v), hit = () => T().free && T().A === 2 * T().B;
      function draw() {
        N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const t = TRIANGLES[N.v], r = T(), f = (/** @type {number} */ x) => frac(x, t[3]); if (t && r.free) { const k = Math.min(216 / t[1], 130 / t[0]), a = k * t[1], b = Math.max(26, k * t[0]), O = /** @type {Pt} */ ([-a / 2, -b / 2 - 4]); P.path([O, [O[0] + a, O[1]], [O[0], O[1] + b]], { close: 1, fill: wash('green', 28), stroke: paint('green'), 'stroke-width': 2.4 }); P.text([0, O[1] - 18], f(t[1]), { ...NUM, 'font-size': 15 }, 0, 5); P.text([O[0], O[1] + b + 16], f(t[0]), { ...NUM, 'font-size': 15, 'text-anchor': 'start' }, 0, 5); P.text([20, O[1] + b / 2 + 28], f(t[2]), { ...NUM, 'font-size': 15, 'text-anchor': 'start' }, 0, 5); } else { P.text([0, 10], !r.free ? 'n has a square factor' : hit() ? 'there is a triangle, but its' : 'there is no such triangle', { ...SMALL, 'font-size': 16, fill: 'var(--ink)' }, 0, 5); if (r.free && hit()) P.text([0, -12], 'fractions are too long', { ...SMALL, 'font-size': 16, fill: 'var(--ink)' }, 0, 5); }
        const l = lines(fig, 312); if (!r.free) l(48, `${N.v} is not allowed`, bold('pink')); else { l(48, `A = ${r.A}`, bold('blue')); l(70, `B = ${r.B}, 2B = ${2 * r.B}`, bold('yellow')); l(104, hit() ? 'A = 2B' : 'A is not 2B', bold(hit() ? 'green' : 'pink')); }
      }
      const start = () => { N.v = 1; };
      const goals = fig.goals({
        state: () => [N.v],
        targets: [
          { goal: 'Find a number with $A=2B$ for which both are not $0$.', setup: start, check: () => (!hit() ? 'here $A$ is not $2B$.' : T().A > 0 || 'both are $0$.'), why: '$n=34$ or $n=41$. The triangle for $41$ has the sides $\\frac{123}{20},\\frac{40}3,\\frac{881}{60}$.' },
          { goal: 'Find an even number above $20$ that is not an area.', setup: start, check: () => (N.v % 2 || N.v <= 20 ? 'take an even number above $20$.' : !T().free ? 'this number has a square factor.' : !hit() || 'this number is an area.'), why: '$n=26$ or $n=42$. Here $A\\ne2B$, and Tunnell’s theorem excludes a triangle.' },
          { goal: 'Find a prime $n\\equiv3$ modulo $8$ with $A=2B$.', setup: start, impossible: true, check: () => (![3, 11, 19, 43].includes(N.v) ? 'take $3$, $11$, $19$ or $43$.' : `here $A=${T().A}$ and $B=${T().B}$.`), why: 'For all primes of this kind one knows that there is no triangle. And here $A\\ne2B$ for each of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
