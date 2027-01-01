// ABOUTME: The figures of the page on vertex operator algebras: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/vertex-planes.mjs for the live figures.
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
const choose = (/** @type {number} */ n, /** @type {number} */ k) => (k < 0 || k > n ? 0 : range(1, k).reduce((c, i) => (c * (n - k + i)) / i, 1));
/** The coefficient of z^i w^j in 1/(z − w)^k: 'z' for the series in w/z, 'w' for the one in z/w. @param {string} side @param {number} k @param {number} i @param {number} j */
export const term = (side, k, i, j) => { if (i + j !== -k) return 0; return side === 'z' ? (j < 0 ? 0 : choose(j + k - 1, k - 1)) : i < 0 ? 0 : (k % 2 ? -1 : 1) * choose(i + k - 1, k - 1); };
/** The coefficient of z^i w^j in (z − w)^N times the difference of both series. @param {number} N @param {number} k @param {number} i @param {number} j */
export const rest = (N, k, i, j) => range(0, N).reduce((s, r) => s + (r % 2 ? -1 : 1) * choose(N, r) * (term('z', k, i - N + r, j - r) - term('w', k, i - N + r, j - r)), 0);
/** What the operator a_n does with c · x₁^e₁ x₂^e₂ x₃^e₃. @typedef {{ c: number, e: number[] }} State @param {number} n @param {State} s @returns {State} */
export const mode = (n, { c, e }) => { const m = Math.abs(n), f = [...e]; if (!c) return { c: 0, e: [0, 0, 0] }; if (n < 0) { f[m - 1]++; return { c, e: f }; } if (!e[m - 1]) return { c: 0, e: [0, 0, 0] }; f[m - 1]--; return { c: c * m * e[m - 1], e: f }; };
export const degree = (/** @type {State} */ s) => s.e.reduce((d, k, i) => d + k * (i + 1), 0);
/** The first terms of 1/(z − w)² in one of the two orders, added up. @param {string} side @param {number} z @param {number} w @param {number} n */
export const partial = (side, z, w, n) => { const [a, b] = side === 'z' ? [z, w] : [w, z]; return range(1, n).reduce((s, m) => s + (m * (b / a) ** (m - 1)) / (a * a), 0); };
/** The determinant of the products of L₋₁L₋₁v and L₋₂v, up to the factor 2h. @param {number} c @param {number} h */
export const kac = (c, h) => 16 * h * h + (2 * c - 10) * h + c;
const TOP = 60, mul = (/** @type {number[]} */ a, /** @type {number[]} */ b) => range(0, TOP).map((n) => range(0, n).reduce((s, i) => s + a[i] * b[n - i], 0));
/** The number of states of each degree for r colors of particles. @param {number} r @returns {number[]} */
export function colors(r) { const a = range(0, TOP).map((n) => (n ? 0 : 1)); for (let i = 0; i < r; i++) for (let n = 1; n <= TOP; n++) for (let k = n; k <= TOP; k++) a[k] += a[k - n]; return a; }
const E4 = range(0, TOP).map((n) => (n ? 240 * range(1, n).filter((d) => n % d === 0).reduce((s, d) => s + d ** 3, 0) : 1));
/** The numbers of states: one color, the lattice E8, and two copies of it. @type {Record<string, number[]>} */
export const STATES = { '1': colors(1), '8': mul(colors(8), E4), '16': mul(colors(16), mul(E4, E4)) };
/** The sum of all q^(n − s/24) over the states, with q = e^(−2πt). @param {string} k @param {number} s @param {number} t */
export const chi = (k, s, t) => STATES[k].reduce((S, a, n) => S + a * Math.exp(-2 * Math.PI * t * (n - s / 24)), 0);
/** The dimensions in the degrees 0, 1, 2 of the four pieces built from the Leech lattice. The degrees of the last piece are not whole. @type {Record<string, number[]>} */
export const PIECES = { p: [1, 0, 98580], m: [0, 24, 98304], t: [0, 0, 98304] };
/** Multiplies a sum of the three Ising modules 1, ε, σ by ε or σ. @param {string} x @param {number[]} v @returns {number[]} */
export const fuse = (x, [a, b, c]) => (x === 'e' ? [b, a, c] : [c, c, a + b]);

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
export const FIGURES = {
  // When do both series agree?
  expand: {
    height: 300, last: 250,
    desc: 'A table of the coefficients of a series in two variables.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'vx-n', 0, () => change()); let k = '1'; const change = () => { goals.update(); draw(); }, N = () => S.v, K = () => +k, R = range(-4, 3), left = () => R.some((i) => R.some((j) => rest(N(), K(), i, j))), showK = fig.choice('vx-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(N())); showK(); fig.clear(); frame(P, 142, 126); const s = 27; for (const [a, i] of R.entries()) { P.text([-88 + s * a, -114], String(i).replace('-', '−'), { ...SMALL }, 0, 4); P.text([-120, -94 + s * a], String(i).replace('-', '−'), { ...SMALL }, 0, 4); for (const [b, j] of R.entries()) { const v = rest(N(), K(), i, j), x = -88 + s * a, y = -94 + s * b; P.path(corners(x - 12.5, y - 12.5, 25, 25), { close: 1, fill: v ? wash('pink', 34) : 'var(--panel)', stroke: 'none' }); if (v) P.text([x, y], neg(v), { ...SMALL, 'font-size': 13, fill: 'var(--ink)' }, 0, 4); } }
        const l = lines(fig, 312); l(48, `series for 1/(z − w)${['', '', '²', '³'][K()]}`, BOLD); l(84, N() ? `times (z − w)${['', '', '²', '³', '⁴'][N()]}` : 'not multiplied', bold('yellow')); l(120, left() ? 'the two series differ' : 'the two series agree', bold(left() ? 'pink' : 'green'));
      }
      const start = () => { S.v = 0; k = '1'; };
      const goals = fig.goals({
        state: () => [N(), K()],
        targets: [
          { goal: 'Take $k=2$ and find the smallest $N$ for which the difference disappears.', setup: start, check: () => (K() !== 2 ? 'take $k=2$.' : left() ? 'the series still differ.' : N() === 2 || 'there is a smaller one.'), why: '$N=2$. After multiplication by $(z-w)^2$ both series become the number $1$.' },
          { goal: 'Take $k=3$ and make both series agree.', setup: start, check: () => (K() !== 3 ? 'take $k=3$.' : !left() || 'the series still differ.'), why: '$N=3$ or $N=4$. A larger power never does harm.' },
          { goal: 'Take $k=3$ and make both series agree with $N=2$.', setup: start, impossible: true, check: () => (K() !== 3 ? 'take $k=3$.' : N() !== 2 ? 'take $N=2$.' : 'the series still differ.'), why: 'After multiplication by $(z-w)^2$ the two series of $\\frac1{z-w}$ are left, and they differ.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which states can we build?
  modes: {
    height: 300, last: 250,
    desc: 'Three stacks of blocks that show a monomial.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let s = /** @type {State} */ ({ c: 1, e: [0, 0, 0] }), last = ''; const change = () => { goals.update(); draw(); }; for (const id of ['vx-m', 'vx-u']) fig.press(id, (/** @type {string} */ v) => { const n = +v, t = mode(n, s); if (!s.c) last = 'every operator sends 0 to 0'; else if (n < 0 && degree(t) > 12) last = 'the degree stops at 12'; else { s = t; last = ''; } change(); }); fig.press('vx-r1', () => { last = degree(s) || s.c !== 1 ? '' : 'the state is 1 already'; s = { c: 1, e: [0, 0, 0] }; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path([[-126, -92], [126, -92]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const i of [0, 1, 2]) { const x = -84 + 84 * i; P.text([x, -108], `x${['₁', '₂', '₃'][i]}`, { ...SMALL, 'font-size': 14 }, 0, 4); for (const j of range(0, s.e[i] - 1)) P.path(corners(x - 26, -90 + 16.5 * j, 52, 14.5), { close: 1, fill: paint(['blue', 'green', 'orange'][i]), stroke: 'none' }); }
        const l = lines(fig, 312), T = s.e.map((k, i) => (k ? `x${['₁', '₂', '₃'][i]}${k > 1 ? String(k).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('') : ''}` : '')).join(' ').trim(); l(48, `state: ${!s.c ? '0' : `${s.c === 1 && T ? '' : big(s.c)} ${T}`.trim()}`, bold(s.c ? 'yellow' : 'pink')); l(84, s.c ? `degree: ${degree(s)}` : 'the state is lost', bold('blue')); if (last) l(120, last, bold('mute'));
      }
      const start = () => { s = { c: 1, e: [0, 0, 0] }; last = ''; };
      const goals = fig.goals({
        state: () => [s.c, ...s.e, last.length],
        targets: [
          { goal: 'Build the state $x_1^2x_3$, with any factor except $0$.', setup: start, check: () => (s.c !== 0 && s.e.join() === '2,0,1' || (s.c ? 'this is another state.' : 'the state is $0$. Start again.')), why: 'Apply $a_{-1}$ twice and $a_{-3}$ once, in any order. Its degree is $1+1+3=5$.' },
          { goal: 'Return to a number other than $1$ and $0$.', setup: start, check: () => (!s.c ? 'the state is $0$. Start again.' : degree(s) ? 'this is not a number.' : s.c !== 1 || 'the number is $1$.'), why: 'For example $a_2a_{-2}1=2$, or $a_1a_1a_{-1}a_{-1}1=2$.' },
          { goal: 'Build the state $x_1^2+x_2$.', setup: start, impossible: true, check: () => 'this is another state.', why: 'Each button leads a monomial to a multiple of a monomial. For $x_1^2+x_2$ we need a sum of two such ways.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which order of the operators converges?
  sum: {
    height: 300, last: 250,
    desc: 'Two curves of partial sums and a horizontal line for the exact value.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'vx-z', 1, () => change()), T = slider(fig, 'vx-w', 1, () => change()); const change = () => { goals.update(); draw(); }, z = () => S.v + 1, w = () => T.v + 1, same = () => z() === w(), err = (/** @type {string} */ k) => (same() ? Infinity : Math.abs(partial(k, z(), w(), 12) * (z() - w()) ** 2 - 1)), ok = (/** @type {string} */ k) => err(k) < 0.01;
      function draw() {
        S.show(String(z())); T.show(String(w())); fig.clear(); frame(P, 142, 126); const Y = (/** @type {number} */ v) => -98 + 60 * v, X = (/** @type {number} */ n) => -124 + 20.4 * n; P.path([[-134, -98], [134, -98]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const n of range(1, 12)) P.text([X(n), -114], String(n), { ...SMALL }, 0, 4);
        if (!same()) { P.path([[-134, Y(1)], [134, Y(1)]], { stroke: paint('yellow'), 'stroke-width': 1.8 }); for (const [k, c] of /** @type {[string, string][]} */ ([['w', 'pink'], ['z', 'blue']])) { const L = range(1, 12).map((n) => /** @type {Pt} */ ([X(n), Y(partial(k, z(), w(), n) * (z() - w()) ** 2)])).filter((p) => p[1] < 120); P.path(L, { stroke: paint(c), 'stroke-width': 1.6 }); for (const p of L) P.dot(p, 4, paint(c)); } }
        const l = lines(fig, 312); l(48, `z = ${z()}, w = ${w()}`, BOLD); if (same()) l(84, 'z and w must differ', bold('pink')); else { l(84, `exact: 1/(z − w)² = 1/${(z() - w()) ** 2}`, bold('yellow')); l(120, `first order: ${ok('z') ? 'converges' : z() > w() ? 'converges slowly' : 'runs away'}`, bold('blue')); l(144, `other order: ${ok('w') ? 'converges' : w() > z() ? 'converges slowly' : 'runs away'}`, bold('pink')); }
      }
      const start = () => { S.v = 1; T.v = 1; };
      const goals = fig.goals({
        state: () => [z(), w()],
        targets: [
          { goal: 'Choose $z$ and $w$ so that $12$ terms of the first order come closer than $1\\%$.', setup: start, check: () => (same() ? '$z$ and $w$ must differ.' : ok('z') || (z() > w() ? 'the sum is not close enough yet.' : 'this order runs away.')), why: 'We need $z\\gt w$, and $\\frac wz$ must not be too close to $1$.' },
          { goal: 'Choose $z$ and $w$ so that $12$ terms of the other order come closer than $1\\%$.', setup: start, check: () => (same() ? '$z$ and $w$ must differ.' : ok('w') || (w() > z() ? 'the sum is not close enough yet.' : 'this order runs away.')), why: 'Now we need $w\\gt z$. Both orders have the same exact value.' },
          { goal: 'Choose $z$ and $w$ so that both orders converge.', setup: start, impossible: true, check: () => (same() ? '$z$ and $w$ must differ.' : 'one of the orders runs away.'), why: 'One order needs $|z|\\gt|w|$, and the other one $|w|\\gt|z|$. They have no common point, but they belong to the same function.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which representations can be positive?
  kac: {
    height: 300, last: 250,
    desc: 'A plane with a curve and a movable point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'vx-c', 10, () => change()), T = slider(fig, 'vx-h', 12, () => change()); const change = () => { goals.update(); draw(); }, c = () => S.v / 10, h = () => T.v / 16, D = () => kac(c(), h()), zero = () => Math.abs(D()) < 1e-9;
      function draw() {
        S.show(String(c())); T.show(frac(T.v, 16)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => -118 + 118 * x, Y = (/** @type {number} */ y) => -100 + 200 * y; const L = range(0, 60).map((i) => i / 60), r = (/** @type {number} */ x, /** @type {number} */ e) => (10 - 2 * x + e * Math.sqrt(Math.max(0, 4 * (x - 1) * (x - 25)))) / 32; const A = L.map((x) => /** @type {Pt} */ ([X(x), Y(r(x, 1))])), B = L.map((x) => /** @type {Pt} */ ([X(x), Y(r(x, -1))])); P.path([...A, ...[...B].reverse()], { close: 1, fill: wash('pink', 30), stroke: 'none' }); P.path([...A, ...[...B].reverse()], { stroke: paint('pink'), 'stroke-width': 2 }); P.path([[X(0), Y(0)], [X(2.1), Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([[X(0), Y(0)], [X(0), Y(1.08)]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const x of [1, 2]) P.text([X(x), Y(0) - 14], String(x), { ...SMALL }, 0, 4); P.text([X(1.5), Y(0) - 14], 'c', { ...SMALL }, 0, 4); P.text([X(0) - 11, Y(1)], '1', { ...SMALL }, 0, 4); P.text([X(0) - 11, Y(0.5)], 'h', { ...SMALL }, 0, 4); P.dot([X(c()), Y(h())], 7, paint(zero() ? 'green' : 'yellow'));
        const l = lines(fig, 312); l(48, `c = ${c()}, h = ${frac(T.v, 16)}`, bold('yellow')); l(84, zero() ? 'determinant: 0' : `determinant: ${D() * h() > 0 ? 'positive' : D() * h() < 0 ? 'negative' : '0'}`, bold(zero() || !h() ? 'green' : D() > 0 ? 'blue' : 'pink')); l(120, zero() ? 'a combination has the length 0' : !h() ? 'L₋₁v has the length 0' : D() > 0 ? 'no objection up to here' : 'some vector has a negative length', bold('ink'));
      }
      const start = () => { S.v = 10; T.v = 12; };
      const goals = fig.goals({
        state: () => [c(), h()],
        targets: [
          { goal: 'Take $c=\\frac12$ and find $h\\gt0$ with the determinant $0$.', setup: start, check: () => (S.v !== 5 ? 'take $c=0.5$.' : !T.v ? 'take $h\\gt0$.' : zero() || 'the determinant is not $0$.'), why: '$h=\\frac1{16}$ and $h=\\frac12$. These are the values of the Ising model.' },
          { goal: 'Find $c$ and $h$ with a negative determinant.', setup: start, check: () => (D() * h() < -1e-9 || 'the determinant is not negative.'), why: 'All points inside the pink region. There some vector has a negative square length.' },
          { goal: 'Find $c\\gt1$ and $h\\gt0$ with a determinant that is $0$ or negative.', setup: start, impossible: true, check: () => (c() <= 1 ? 'take $c\\gt1$.' : !T.v ? 'take $h\\gt0$.' : 'the determinant is positive.'), why: 'The curve has points only for $(c-1)(c-25)\\ge0$. For $1\\lt c\\lt25$ the determinant is positive for all $h\\gt0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which shift makes the count symmetric?
  modular: {
    height: 300, last: 250,
    desc: 'Two curves that are mirror images if the shift is right.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'vx-s', 0, () => change()); let k = '8'; const change = () => { goals.update(); draw(); }, s = () => S.v, TT = range(0, 40).map((i) => Math.exp((i - 20) * 0.03)), f = (/** @type {number} */ t) => Math.log(chi(k, s(), t)), ok = () => TT.every((t) => Math.abs(f(t) - f(1 / t)) < 1e-6), showK = fig.choice('vx-r', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(`${s()}/24`); showK(); fig.clear(); frame(P, 142, 126); const m = f(1), X = (/** @type {number} */ t) => 205 * Math.log(t), Y = (/** @type {number} */ t) => 26 * (f(t) - m) - 20, G = TT.map((t) => /** @type {Pt} */ ([X(t), Y(t)])).filter((p) => Math.abs(p[1]) < 118); P.path([[0, -118], [0, 118]], { stroke: paint('line'), 'stroke-width': 1.4 }); P.path(G.map(([x, y]) => /** @type {Pt} */ ([-x, y])), { stroke: paint('green'), 'stroke-width': 2 }); P.path(G, { stroke: paint('blue'), 'stroke-width': 2.4 }); P.text([10, -108], 't = 1', { ...SMALL, 'text-anchor': 'start' }, 0, 4);
        const l = lines(fig, 312); l(48, k === '1' ? 'one color, no lattice' : `lattice of dimension ${k}`, BOLD); l(84, `states of degree 1: ${STATES[k][1]}`); l(108, `states of degree 2: ${big(STATES[k][2])}`); l(144, ok() ? 'both curves agree' : 'the curves differ', bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 0; k = '8'; };
      const goals = fig.goals({
        state: () => [s(), k.length, +k],
        targets: [
          { goal: 'Take the lattice of dimension $8$ and find the shift for which the count does not change under $t\\mapsto\\frac1t$.', setup: start, check: () => (k !== '8' ? 'take the lattice of dimension $8$.' : ok() || 'the curves differ.'), why: 'The shift is $\\frac8{24}$. In general it is $\\frac c{24}$, and here $c=8$.' },
          { goal: 'Do the same for the lattice of dimension $16$.', setup: start, check: () => (k !== '16' ? 'take the lattice of dimension $16$.' : ok() || 'the curves differ.'), why: 'The shift is $\\frac{16}{24}$.' },
          { goal: 'Do the same for one color without a lattice.', setup: start, impossible: true, check: () => (k !== '1' ? 'take one color.' : 'the curves differ.'), why: 'With the shift $\\frac1{24}$ the count is $\\frac1{\\eta(it)}$, and $\\eta(\\frac it)=\\sqrt t\\,\\eta(it)$. The factor $\\sqrt t$ remains.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which pieces give the right numbers?
  orbifold: {
    height: 300, last: 250,
    desc: 'Three rows of numbers, some of them switched on, and their sum.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let on = 'p'; const change = () => { goals.update(); draw(); }, D = () => [0, 1, 2].map((i) => [...on].reduce((s, x) => s + PIECES[x][i], 0)); fig.press('vx-o', (/** @type {string} */ v) => { on = on.includes(v) ? on.replace(v, '') : ['p', 'm', 't'].filter((x) => x === v || on.includes(x)).join(''); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); P.text([-16, 104], 'degree 1', { ...SMALL }, 0, 4); P.text([84, 104], 'degree 2', { ...SMALL }, 0, 4); ['p', 'm', 't'].forEach((x, i) => { const y = 68 - 44 * i, o = on.includes(x); P.path(corners(-134, y - 17, 268, 34), { close: 1, fill: o ? wash(['blue', 'orange', 'green'][i], 28) : 'var(--panel)', stroke: 'none' }); P.text([-98, y], ['even', 'odd', 'twisted'][i], { ...SMALL, 'font-size': 14, fill: o ? 'var(--ink)' : 'var(--mute)' }, 0, 5); P.text([-16, y], String(PIECES[x][1]), { ...SMALL, 'font-size': 14, fill: o ? 'var(--ink)' : 'var(--mute)' }, 0, 5); P.text([84, y], big(PIECES[x][2]), { ...SMALL, 'font-size': 14, fill: o ? 'var(--ink)' : 'var(--mute)' }, 0, 5); }); P.path([[-134, -50], [134, -50]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.text([-98, -74], 'sum', { ...SMALL, 'font-size': 14, fill: paint('yellow') }, 0, 5); P.text([-16, -74], String(D()[1]), { ...SMALL, 'font-size': 14, fill: paint('yellow') }, 0, 5); P.text([84, -74], big(D()[2]), { ...SMALL, 'font-size': 14, fill: paint('yellow') }, 0, 5);
        const l = lines(fig, 312); l(48, `pieces: ${on.length}`, BOLD); l(84, `degree 1: ${D()[1]}`, bold('yellow')); l(108, `degree 2: ${big(D()[2])}`, bold('yellow'));
      }
      const start = () => { on = 'p'; };
      const goals = fig.goals({
        state: () => [on.length, ...D()],
        targets: [
          { goal: 'Get the numbers $24$ and $196884$ of the lattice algebra.', setup: start, check: () => (D()[1] === 24 && D()[2] === 196884 || 'the numbers are different.'), why: 'The even and the odd piece together are the whole space $V_\\Lambda$.' },
          { goal: 'Get the numbers $0$ and $196884$ of the moonshine space.', setup: start, check: () => (D()[1] === 0 && D()[2] === 196884 || 'the numbers are different.'), why: 'We replace the odd piece by the twisted one. This removes the $24$ states of degree $1$.' },
          { goal: 'Get $196884$ in degree $2$ without the even piece.', setup: start, impossible: true, check: () => (on.includes('p') ? 'leave out the even piece.' : `the number is $${D()[2]}$.`), why: 'The odd and the twisted piece have the dimension $98304$ each. The sum is $196608$, and $276$ are missing.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which sums can we reach?
  fusion: {
    height: 300, last: 250,
    desc: 'Three columns of blocks for three kinds of modules.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let v = [1, 0, 0], last = ''; const change = () => { goals.update(); draw(); }; fig.press('vx-f', (/** @type {string} */ x) => { const u = fuse(x, v); if (Math.max(...u) > 8) last = 'the figure stops here'; else { v = u; last = ''; } change(); }); fig.press('vx-r2', () => { last = v.join() === '1,0,0' ? 'the sum is 1 already' : ''; v = [1, 0, 0]; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path([[-126, -92], [126, -92]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const i of [0, 1, 2]) { const x = -84 + 84 * i; P.text([x, -108], ['1', 'ε', 'σ'][i], { ...SMALL, 'font-size': 14 }, 0, 4); for (const j of range(0, v[i] - 1)) P.path(corners(x - 26, -90 + 24 * j, 52, 21), { close: 1, fill: paint(['blue', 'green', 'orange'][i]), stroke: 'none' }); }
        const l = lines(fig, 312); l(48, v.map((n, i) => (n ? `${n > 1 || !i ? n : ''}${['', 'ε', 'σ'][i]}` : '')).filter(Boolean).join(' + '), bold('yellow')); l(84, `size: ${v[2] ? `${v[2]}·√2` : v[0] + v[1]}`, bold('blue')); if (last) l(120, last, bold('mute'));
      }
      const start = () => { v = [1, 0, 0]; last = ''; };
      const goals = fig.goals({
        state: () => [...v, last.length],
        targets: [
          { goal: 'Reach $1+\\varepsilon$.', setup: start, check: () => (v.join() === '1,1,0' || 'this is another sum.'), why: '$\\sigma\\times\\sigma=1+\\varepsilon$.' },
          { goal: 'Reach $2\\sigma$.', setup: start, check: () => (v.join() === '0,0,2' || 'this is another sum.'), why: '$\\sigma\\times\\sigma\\times\\sigma=\\sigma+\\varepsilon\\times\\sigma=2\\sigma$.' },
          { goal: 'Reach $1+\\sigma$.', setup: start, impossible: true, check: () => 'this is another sum.', why: 'Each multiplication by $\\sigma$ switches between sums of $1$ and $\\varepsilon$ and multiples of $\\sigma$. Both never appear together.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
