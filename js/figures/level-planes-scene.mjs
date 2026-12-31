// ABOUTME: The figures of the page on modular curves: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/level-planes.mjs for the live figures.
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

const PI = Math.PI;
/** @param {number} a @param {number} b @returns {number} */
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n, range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const divs = (/** @type {number} */ n) => range(1, n).filter((d) => n % d === 0), phi = (/** @type {number} */ n) => range(1, n).filter((d) => gcd(d, n) === 1).length;
/** Index, fixed points, cusps and genus for Γ₀(N), from the classical formulas. @param {number} N */
export const data = (N) => { const P = divs(N).filter((p) => p > 1 && divs(p).length === 2), index = Math.round(P.reduce((r, p) => r * (1 + 1 / p), N)), two = range(0, N - 1).filter((x) => (x * x + 1) % N === 0).length, three = range(0, N - 1).filter((x) => (x * x + x + 1) % N === 0).length, cusps = divs(N).reduce((s, d) => s + phi(gcd(d, N / d)), 0); return { index, two, three, cusps, genus: Math.round(1 + index / 12 - two / 4 - three / 3 - cusps / 2) }; };
/** The number of newforms of weight 2 and level N. @param {number} N @returns {number} */
export const fresh = (N) => data(N).genus - divs(N).filter((M) => M < N).reduce((s, M) => s + divs(N / M).length * fresh(M), 0);
/** The class of the cusp a/c under Γ₀(N), as the fraction u/d; u/N is ∞ and u/1 is 0. @param {number} a @param {number} c @param {number} N @returns {Pt} */
export const cusp = (a, c, N) => { const d = gcd(c, N), m = gcd(d, N / d); return d === 1 ? [0, 1] : d === N ? [1, 0] : [m === 1 ? 1 : mod(a * (c / d), m), d]; };
/** The fractions from 0 to 1 with denominators up to n. @param {number} n */
export const farey = (n) => range(1, n).flatMap((c) => range(0, c).filter((a) => gcd(a, c) === 1).map((a) => /** @type {Pt} */ ([a, c]))).sort((x, y) => x[0] / x[1] - y[0] / y[1]);
/** The coefficients of q∏(1 − qⁿ)²(1 − q¹¹ⁿ)² up to M. @param {number} M */
export const eleven = (M) => { const c = [0, 1, ...Array(M - 1).fill(0)]; for (let n = 1; n <= M; n++) for (const k of [n, n, 11 * n, 11 * n]) for (let i = M; i >= k; i--) c[i] -= c[i - k]; return c; };
const A = eleven(320);
/** The integral Σ aₙqⁿ/n from i∞ to x + iy. @param {number} x @param {number} y @returns {Pt} */
export const integral = (x, y) => { let u = 0, v = 0; for (let n = 1; n <= 320; n++) { const r = (A[n] / n) * Math.exp(-2 * PI * n * y); u += r * Math.cos(2 * PI * n * x); v += r * Math.sin(2 * PI * n * x); } return [u, v]; };
/** The periods for level 11: W and W/2 + iH. */
export const W = 1.2692093042795534, H = 1.4588166169384952;
/** The two coordinates of z in the basis of the periods, between 0 and 1. @param {Pt} z @returns {Pt} */
export const fold = ([u, v]) => { const b = v / H, a = u / W - b / 2, f = (/** @type {number} */ t) => { const r = t - Math.floor(t); return r > 1 - 1e-9 ? 0 : r; }; return [f(a), f(b)]; };
/** The β modulo 2N with β² ≡ D modulo 4N. @param {number} N @param {number} D */
export const roots = (N, D) => range(0, 2 * N - 1).filter((b) => mod(b * b - D, 4 * N) === 0);
/** The order of (0, 0) on y² + (1 − c)xy − by = x³ − bx², up to 12; 0 if it is larger, −1 if the curve is not smooth. @param {number} b @param {number} c */
export const order = (b, c) => {
  const a1 = 1 - c, a2 = -b, a3 = -b, b2 = a1 * a1 + 4 * a2, b4 = a1 * a3, b6 = a3 * a3, b8 = a2 * a3 * a3; if (-b2 * b2 * b8 - 8 * b4 ** 3 - 27 * b6 * b6 + 9 * b2 * b4 * b6 === 0) return -1;
  // Division polynomials at the point (0, 0): the multiple n is the point O exactly if the n-th one is 0.
  const f = /** @type {bigint[]} */ ([0n, 1n, BigInt(a3), BigInt(b8), BigInt(a3) * BigInt(b4 * b8 - b6 * b6)]); for (let n = 5; n <= 12; n++) { const m = n >> 1; f[n] = n % 2 ? f[m + 2] * f[m] ** 3n - f[m - 1] * f[m + 1] ** 3n : (f[m] * (f[m + 2] * f[m - 1] ** 2n - f[m - 2] * f[m + 1] ** 2n)) / f[2]; }
  for (let n = 2; n <= 12; n++) if (f[n] === 0n) return n; return 0;
};

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: 28 }, (_, i) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / 14), z[1] + r * Math.sin((Math.PI * i) / 14)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const FIGURES = {
  // Glue the sides of a domain.
  glue: {
    height: 300, last: 250,
    desc: 'The upper half-plane with N + 1 tiles that form a domain for the group of level N. The lower sides have numbers. Two sides marked a are vertical, two sides marked b end in the point 0.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let N = '3', sel = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, show = fig.choice('mc-n', () => N, (/** @type {string} */ v) => { N = v; sel = []; change(); }), n = () => +N, J = () => (n() === 2 ? [0, 1] : range(-(n() - 1) / 2, (n() - 1) / 2)), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([118 * z[0], -108 + 118 * z[1]]), S = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([-x / (x * x + y * y), y / (x * x + y * y)]), arc = (/** @type {number} */ j) => range(0, 12).map((i) => /** @type {Pt} */ ([j + Math.cos(PI / 3 + (PI * i) / 36), Math.sin(PI / 3 + (PI * i) / 36)])), side = (/** @type {number} */ x) => range(0, 24).map((i) => /** @type {Pt} */ ([x, Math.sqrt(0.75) * 1.25 ** i])), glued = () => sel.length === 2 && mod(sel[0] * sel[1] + 1, n()) === 0;
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); const top = /** @type {Pt[]} */ ([[-0.5, 1.95], [-0.5, Math.sqrt(0.75)], ...arc(0).reverse(), [0.5, 1.95]]); P.path(top.map(at), { close: 1, fill: wash('blue', 16), stroke: paint('line') });
        for (const j of J()) P.path([...side(j - 0.5).reverse().map(S), ...arc(j).reverse().map(S), ...side(j + 0.5).map(S)].map(at), { close: 1, fill: wash(j % 2 ? 'violet' : 'green', 16), stroke: paint('line') });
        P.path([[-140, -108], [140, -108]], { stroke: paint('mute') }); P.text(at([0, 0]), '0', SMALL, 0, 15); const j0 = J()[0], j1 = J()[J().length - 1];
        for (const x of [-0.5, 0.5]) { P.path([at([x, 1.95]), at([x, Math.sqrt(0.75)])], { stroke: paint('mute'), 'stroke-width': 2.4 }); P.text(at([x, 1.4]), 'a', NUM, x < 0 ? -12 : 12, 5); } for (const x of [j0 - 0.5, j1 + 0.5]) { const C = side(x).map(S); P.path(C.map(at), { stroke: paint('mute'), 'stroke-width': 2.4 }); if (N === '2' && x > 0) P.text(at([-0.28, 0.1]), 'b', NUM); else P.text(at(C[2]), 'b', NUM, x < 0 ? 12 : -12, 16); }
        for (const j of J().filter((x) => x)) { const C = arc(j).map(S).map(at), m = C[6], on = sel.includes(j), c = on ? (glued() ? 'green' : 'yellow') : 'pink'; P.path(C, { stroke: paint(c), 'stroke-width': on ? 5 : 3 }); const X = C.map((z) => z[0]), Y = C.map((z) => z[1]), x0 = Math.min(...X), y0 = Math.min(...Y), s = j > 0 ? -1 : 1; P.text([m[0] + s * 17, m[1]], neg(j), { ...NUM, ...mid(c), 'font-weight': 700 }, 0, 5); P.tap(`s${j}`, `side ${j}`, on, corners(Math.min(x0, s < 0 ? m[0] - 28 : x0) - 4, y0 - 3, Math.max(...X) - x0 + 32, Math.max(24, Math.max(...Y) - y0 + 6)), () => { sel = sel.length === 2 ? [j] : [...sel, j]; change(); }); }
        const l = lines(fig, 312); l(48, `level N = ${N}`, BOLD); l(72, `${n() + 1} tiles`); l(108, `first side: j = ${sel.length ? neg(sel[0]) : '–'}`, bold('yellow')); l(132, `second side: k = ${sel.length > 1 ? neg(sel[1]) : '–'}`, bold('yellow')); if (sel.length === 2) { l(168, `jk + 1 = ${neg(sel[0] * sel[1] + 1)}`); l(192, glued() ? `divisible by ${N}: glued` : `not divisible by ${N}`, bold(glued() ? 'green' : 'pink')); } l(228, 'a with a, and b with b');
      }
      const start = (/** @type {string} */ v) => () => { N = v; sel = []; };
      const goals = fig.goals({
        state: () => [N, ...sel],
        targets: [
          { goal: 'Take $N=3$. Find two sides that are glued together.', setup: start('5'), check: () => (N !== '3' ? 'take $N=3$.' : sel.length < 2 ? 'choose two sides.' : glued() || 'these two sides are not glued.'), hint: '$jk+1$ must be divisible by $3$.', why: '$1\\cdot(-1)+1=0$. So all sides have a partner, and we get a surface without a boundary, with two points missing: $\\infty$ and $0$.' },
          { goal: 'Take $N=5$. Find a side that is glued to itself.', setup: start('3'), check: () => (N !== '5' ? 'take $N=5$.' : sel.length < 2 ? 'tap one side twice.' : sel[0] !== sel[1] ? 'these are two different sides.' : glued() || 'this side has another partner.'), hint: 'Then $j^2+1$ must be divisible by $5$. Tap the side twice.', why: '$2^2+1=5$. The side is folded in its middle, and the middle is a fixed point. It is an ordinary point of the surface, and nothing is missing there.' },
          { goal: 'Take $N=3$. Find a side that is glued to itself.', setup: start('3'), impossible: true, check: () => (N !== '3' ? 'take $N=3$.' : sel.length < 2 || sel[0] !== sel[1] ? 'tap one side twice.' : 'this side has another partner.'), why: 'For this $j^2+1$ would have to be divisible by $3$. But squares have the remainder $0$ or $1$ modulo $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points of finite order and the groups they generate.
  subgroup: {
    height: 300, last: 250,
    desc: 'A parallelogram with the corners 0, 1, τ and 1 + τ, and in it the points whose multiple by N is 0. The chosen point is yellow, and so are all its multiples.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let N = '5', p = /** @type {Pt} */ ([1, 0]); const change = () => { goals.update(); draw(); }, show = fig.choice('mc-m', () => N, (/** @type {string} */ v) => { N = v; p = [1, 0]; change(); }), n = () => +N, at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-112 + 168 * a + 50 * b, -96 + 196 * b]), ord = () => n() / gcd(gcd(p[0], p[1]), n()), has = (/** @type {number} */ a, /** @type {number} */ b) => range(0, n() - 1).some((k) => mod(k * p[0] - a, n()) === 0 && mod(k * p[1] - b, n()) === 0), term = (/** @type {number} */ a, /** @type {string} */ v) => (a ? [`${a}/${n()}${v}`] : []);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { close: 1, fill: wash('blue', 8), stroke: paint('mute') }); for (const [a, b, t, dy] of /** @type {[number, number, string, number][]} */ ([[0, 0, '0', 20], [1, 0, '1', 20], [0, 1, 'τ', -11], [1, 1, '1 + τ', -11]])) P.text(at(a, b), t, NUM, 0, dy);
        for (let a = 0; a < n(); a++) for (let b = 0; b < n(); b++) { const z = at(a / n(), b / n()), on = has(a, b), me = a === p[0] && b === p[1]; P.dot(z, me ? 7 : on ? 5.5 : 3, paint(on ? 'yellow' : 'mute'), me ? WHITE : undefined); P.tap(`p${a}${b}`, `the point ${a}/${n()} + ${b}/${n()} τ`, me, corners(z[0] - 13, z[1] - 13, 26, 26), () => { p = [a, b]; change(); }); }
        const l = lines(fig, 312); l(48, `N = ${N}`, BOLD); l(84, 'the chosen point:'); l(108, [...term(p[0], ''), ...term(p[1], '·τ')].join(' + ') || '0', bold('yellow')); l(144, `its order: ${ord()}`, bold(ord() === n() ? 'green' : 'pink')); l(168, `${pts(ord(), 'multiple')} in yellow`); l(204, `cyclic groups of order ${N}: ${data(n()).index}`);
      }
      const start = (/** @type {string} */ v) => () => { N = v; p = [1, 0]; };
      const goals = fig.goals({
        state: () => [N, ...p],
        targets: [
          { goal: 'Take $N=4$. Choose a point of the order $2$.', setup: start('5'), check: () => (N !== '4' ? 'take $N=4$.' : ord() === 2 || `the order is $${ord()}$.`), hint: 'Twice the point must lie in the lattice.', why: 'The points $\\frac12$, $\\frac\\tau2$ and $\\frac{1+\\tau}2$ have the order $2$. For a pair $(E,C)$ of level $4$ they are not enough: $C$ must have $4$ elements.' },
          { goal: 'Take $N=4$. Find a cyclic group of order $4$ that does not contain the point $\\frac12$.', setup: start('5'), check: () => (N !== '4' ? 'take $N=4$.' : ord() !== 4 ? `the order is $${ord()}$.` : !has(2, 0) || 'the group contains $\\frac12$.'), hint: 'Try $\\frac\\tau4$.', why: 'There are $6$ cyclic groups of order $4$. Each one contains exactly one of the three points of order $2$, and each of these points lies in two of the groups.' },
          { goal: 'Take $N=5$. Find a point different from $0$ whose order is not $5$.', setup: start('5'), impossible: true, check: () => (N !== '5' ? 'take $N=5$.' : p[0] + p[1] === 0 ? 'this is the point $0$.' : 'the order is $5$.'), why: 'The order divides $5$. So the $24$ points different from $0$ form groups with $4$ such points each, and there are $6=5+1$ of these groups.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Divide by a subgroup D and watch C.
  quotient: {
    height: 300, last: 250,
    desc: 'A square lattice in white. The points of the group C are yellow, with the generator one third. The user chooses a point that generates the group D. The points of the new lattice are blue.',
    draw(fig) {
      const U = 84, P = fig.plane(152, 140, 1, 142, 126, true); let p = '2', d = /** @type {Pt} */ ([1, 0]); const change = () => { goals.update(); draw(); }, show = fig.choice('mc-p', () => p, (/** @type {string} */ v) => { p = v; d = [1, 0]; change(); }), n = () => +p, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([U * (x - 0.5), U * (y - 0.5)]), inside = (/** @type {number} */ a, /** @type {number} */ b) => mod(a * d[1] - b * d[0], n()) === 0, lost = () => p === '3' && d[1] === 0;
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { close: 1, fill: wash('blue', 8), stroke: paint('mute') });
        for (let a = -4; a <= 7; a++) for (let b = -4; b <= 6; b++) { const z = at(a / n(), b / n()); if (Math.abs(z[0]) > 134 || Math.abs(z[1]) > 118) continue; const big = a % n() === 0 && b % n() === 0; if (inside(a, b)) P.dot(z, big ? 6 : 5, paint('blue')); if (big) P.dot(z, 2.6, 'var(--ink)'); }
        for (const x of [1, 2]) ring(P, at(x / 3, 0), 7.5, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.6 });
        for (let a = 0; a < n(); a++) for (let b = 0; b < n(); b++) if (a || b) { const z = at(a / n(), b / n()); if (!inside(a, b)) P.dot(z, 3, paint('mute')); P.tap(`d${a}${b}`, `D is generated by (${a}/${p}, ${b}/${p})`, a === d[0] && b === d[1], corners(z[0] - 13, z[1] - 13, 26, 26), () => { d = [a, b]; change(); }); }
        const l = lines(fig, 312); l(48, 'yellow rings: C, without 0', bold('yellow')); l(72, 'blue: the new lattice', bold('blue')); l(108, `D has ${p} elements,`); l(132, `generated by (${d[0] ? `${d[0]}/${p}` : 0}, ${d[1] ? `${d[1]}/${p}` : 0})`, BOLD); l(168, `possible groups D: ${n() + 1}`); l(204, 'order of C in the quotient:'); l(228, lost() ? '1' : '3', bold(lost() ? 'pink' : 'green'));
      }
      const start = (/** @type {string} */ v) => () => { p = v; d = [1, 0]; };
      const goals = fig.goals({
        state: () => [p, ...d],
        targets: [
          { goal: 'Take $p=2$. Choose $D$ such that the centre of the square becomes a point of the lattice.', setup: start('2'), check: () => (p !== '2' ? 'take $p=2$.' : (d[0] === 1 && d[1] === 1) || 'the centre is not in the new lattice.'), hint: 'Tap the centre.', why: 'The new lattice is again a square lattice, turned by $45^\\circ$. So $E/D$ is isomorphic to $E$ here. The other two groups $D$ give rectangles with the sides $1$ and $\\frac12$.' },
          { goal: 'Take $p=3$. Choose $D$ such that $C$ becomes $0$ in the quotient.', setup: start('2'), check: () => (p !== '3' ? 'take $p=3$.' : lost() || 'the group $C$ still has $3$ elements.'), hint: 'Both rings must lie on points of the new lattice.', why: 'Here $D=C$. Then $E/D$ has lost its group of order $3$. This is why we took a prime $p$ that does not divide $N$.' },
          { goal: 'Take $p=2$. Choose $D$ such that $C$ becomes $0$ in the quotient.', setup: start('2'), impossible: true, check: () => (p !== '2' ? 'take $p=2$.' : 'the group $C$ still has $3$ elements.'), why: '$C\\cap D$ is a group whose order divides $3$ and $2$. So it is $0$, and nothing of $C$ is lost.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The curve of level 11 as a torus.
  torus: {
    height: 300, last: 250,
    desc: 'A parallelogram that is spanned by the two periods. The yellow point is the value of the integral for the chosen τ. The small green marks on the lower side divide it into five equal parts.',
    draw(fig) {
      const U = 104, P = fig.plane(152, 140, 1, 142, 126, true), X = slider(fig, 'mc-x', 3, () => change()), Y = slider(fig, 'mc-y', 15, () => change()); const change = () => { goals.update(); draw(); }, x = () => X.v / 24, y = () => Y.v / 50, at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-99 + U * (a + b / 2) * W, -76 + U * b * H]), now = () => fold(integral(x(), y())), gap = (/** @type {number} */ t) => { const [a, b] = now(); let m = 9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) m = Math.min(m, Math.hypot((a - t + i + (b + j) / 2) * W, (b + j) * H)); return m; }, frac = (/** @type {number} */ k) => { const g = gcd(k, 24); return k === 0 ? '0' : k === 24 ? '1' : `${k / g}/${24 / g}`; };
      function draw() {
        X.show(frac(X.v)); Y.show(y().toFixed(2)); fig.clear(); frame(P, 142, 126); P.path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { close: 1, fill: wash('blue', 8), stroke: paint('mute') }); for (const k of [1, 2, 3, 4]) P.dot(at(k / 5, 0), 4, paint('green')); P.text(at(0, 0), '0', NUM, 0, 20); P.text(at(1, 0), 'ω₁', NUM, 0, 20); P.text(at(0, 1), 'ω₂', NUM, 0, -11); P.text(at(0.2, 0), '1/5', SMALL, 0, 20);
        const T = Array.from({ length: 80 }, (_, i) => fold(integral(x(), y() + 0.012 * i))); for (let i = 1; i < 80; i++) if (Math.abs(T[i][0] - T[i - 1][0]) < 0.3 && Math.abs(T[i][1] - T[i - 1][1]) < 0.3) P.path([at(...T[i - 1]), at(...T[i])], { stroke: paint('yellow'), 'stroke-width': 1.6 }); const [a, b] = now(); P.dot(at(a, b), 6, paint('yellow'), WHITE);
        const l = lines(fig, 312); l(48, `τ = ${X.v ? `${frac(X.v)} + ` : ''}${y().toFixed(2)}i`, BOLD); l(84, 'its point on the torus:', bold('yellow')); l(108, `${dec(a)} ω₁ + ${dec(b)} ω₂`, bold('yellow')); l(144, `distance from 0: ${gap(0).toFixed(3)}`); l(168, `from ω₁/5: ${gap(0.2).toFixed(3)}`, bold(gap(0.2) < 0.01 ? 'green' : 'pink')); l(204, 'line: the way down from i∞'); l(228, 'green: points of order 5', bold('green'));
      }
      const start = (/** @type {number} */ v) => () => { X.v = v; Y.v = 15; };
      const goals = fig.goals({
        state: () => [X.v, Y.v],
        targets: [
          { goal: 'Take $x=0$ and go down to the cusp $0$. Come closer than $0.01$ to $\\frac{\\omega_1}5$.', setup: start(3), check: () => (X.v % 24 !== 0 ? 'take $x=0$.' : gap(0.2) < 0.01 || `the distance is $${gap(0.2).toFixed(3)}$.`), hint: 'Make $y$ small.', why: 'So the cusp $0$ is a point of the order $5$ on this elliptic curve, if the cusp $\\infty$ is its point $O$. The curve has only five rational points, and these are the green ones and $O$.' },
          { goal: 'Find another $x$ between $0$ and $1$ for which the way down ends in the same point.', setup: start(3), check: () => (X.v % 24 === 0 ? 'take another $x$.' : gap(0.2) < 0.01 || `the distance is $${gap(0.2).toFixed(3)}$.`), hint: 'Try a fraction with a small denominator, and go down as far as possible.', why: 'All fractions whose denominator is not divisible by $11$ belong to the same cusp. For $x=\\frac12$, $\\frac1{24}$ and $\\frac{23}{24}$ we can see it here. For the others we would have to go further down.' },
          { goal: 'Take $x=0$. Come closer than $0.1$ to the point $\\frac{\\omega_1}2$.', setup: start(0), impossible: true, check: () => (X.v % 24 !== 0 ? 'take $x=0$.' : `the distance is $${gap(0.5).toFixed(3)}$.`), why: 'On this line all numbers $q^n$ are real, and the integral grows from $0$ to $\\frac{\\omega_1}5$ when $y$ falls from $\\infty$ to $0$. It never goes further.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The genus for all levels up to 50.
  genus: {
    height: 300, last: 250,
    desc: 'Fifty bars: the genus of the modular curve for the levels 1 to 50. The chosen level is yellow. Levels with genus 0 have a small dot.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'mc-g', 7, () => change()); const change = () => { goals.update(); draw(); }, G = range(1, 50).map((n) => data(n).genus);
      function draw() {
        N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ n) => -122 + 5 * n, Y = (/** @type {number} */ g) => -92 + 38 * g; for (const g of [1, 2, 3, 4, 5]) { P.path([[-119, Y(g)], [132, Y(g)]], { stroke: paint('line') }); P.text([-130, Y(g)], String(g), SMALL, 0, 4); } P.path([[-119, Y(0)], [132, Y(0)]], { stroke: paint('mute') });
        G.forEach((g, i) => { const c = i + 1 === N.v ? 'yellow' : 'blue'; if (g) P.path(corners(X(i + 1) - 1.8, Y(0), 3.6, 38 * g), { close: 1, fill: paint(c), stroke: 'none' }); else P.dot([X(i + 1), Y(0)], i + 1 === N.v ? 4.5 : 2.4, paint(c)); if ((i + 1) % 10 === 0) P.text([X(i + 1), -108], String(i + 1), SMALL, 0, 4); });
        const l = lines(fig, 312), d = data(N.v); l(48, `N = ${N.v}`, bold('yellow')); l(84, `index: ${d.index}`); l(108, `elliptic points, order 2: ${d.two}`); l(132, `elliptic points, order 3: ${d.three}`); l(156, `cusps: ${d.cusps}`); l(192, `genus: ${d.genus}`, bold('green')); l(228, 'below: the level N');
      }
      const start = () => { N.v = 7; };
      const goals = fig.goals({
        state: () => [N.v],
        targets: [
          { goal: 'Find a level for which the curve has the genus $1$.', setup: start, check: () => G[N.v - 1] === 1 || `the genus is $${G[N.v - 1]}$.`, hint: 'The first one is larger than $10$.', why: 'The first such level is $11$. A curve of genus $1$ with a rational point is an elliptic curve, and the cusp $\\infty$ is a rational point.' },
          { goal: 'Find a level larger than $16$ with genus $0$.', setup: start, check: () => (N.v <= 16 ? 'the level is not larger than $16$.' : G[N.v - 1] === 0 || `the genus is $${G[N.v - 1]}$.`), hint: 'There are two of them.', why: '$N=18$ and $N=25$. There are fifteen levels with genus $0$: $1$ to $10$, $12$, $13$, $16$, $18$ and $25$.' },
          { goal: 'Find a level larger than $25$ with genus $0$.', setup: start, impossible: true, check: () => (N.v <= 25 ? 'the level is not larger than $25$.' : `the genus is $${G[N.v - 1]}$.`), why: 'The index is larger than $N$, and the other three numbers grow more slowly. So the genus goes to infinity, and one must only check finitely many levels.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Ford circles, coloured by cusps.
  cusps: {
    height: 300, last: 250,
    desc: 'A circle above each fraction between 0 and 1 with a denominator up to 9. The circle touches the line at the fraction. Circles of equivalent fractions have the same colour. The chosen fraction has a thick circle.',
    draw(fig) {
      const F = farey(9), P = fig.plane(152, 140, 1, 142, 126, true), I = slider(fig, 'mc-f', F.findIndex(([a, c]) => a === 1 && c === 2), () => change()); let N = '6'; const change = () => { goals.update(); draw(); }, show = fig.choice('mc-c', () => N, (/** @type {string} */ v) => { N = v; change(); }), n = () => +N, name = (/** @type {Pt} */ [a, c]) => (c === 0 ? '∞' : c === 1 ? String(a) : `${a}/${c}`), cls = (/** @type {Pt} */ f) => name(cusp(f[0], f[1], n())), LIST = () => [...new Set(['∞', '0', ...F.map(cls)])], color = (/** @type {string} */ s) => ['yellow', 'blue', 'pink', 'green'][LIST().indexOf(s)], me = () => cls(F[I.v]);
      function draw() {
        show(); I.show(name(F[I.v])); fig.clear(); frame(P, 142, 126); const U = 216, B = -96; P.path([[-140, B], [140, B]], { stroke: paint('mute') });
        F.forEach((f, i) => { const r = U / (2 * f[1] ** 2), x = -U / 2 + (U * f[0]) / f[1], c = color(cls(f)), on = i === I.v, C = Array.from({ length: 73 }, (_, k) => /** @type {Pt} */ ([x + r * Math.cos((PI * k) / 36 - PI / 2), B + r + r * Math.sin((PI * k) / 36 - PI / 2)])), V = C.filter((z) => Math.abs(z[0]) < 140); if (f[1] === 1) { const h = f[0] ? V.filter((z) => z[0] < x + 32).sort((p, q) => p[1] - q[1]) : V.filter((z) => z[0] > x - 32).sort((p, q) => p[1] - q[1]); const R = h.filter((z) => (f[0] ? z[0] <= x : z[0] >= x)); P.path(R, { stroke: paint(c), 'stroke-width': on ? 4 : 1.8 }); } else P.path(C, { close: 1, fill: wash(c, 26), stroke: paint(c), 'stroke-width': on ? 4 : 1.6 }); if (on) { P.dot([x, B], 4, paint(c), WHITE); P.text([x, B], name(f), NUM, 0, 20); } });
        const l = lines(fig, 312), [a, c] = F[I.v]; l(48, `N = ${N}, fraction ${name([a, c])}`, BOLD); l(72, `gcd(${c}, ${N}) = ${gcd(c, n())}`); l(108, `the cusp of ${me()}`, bold(color(me()))); l(144, `all cusps for N = ${N}:`); LIST().forEach((s, i) => fig.write(312 + 40 * i, 168, s, { ...START, ...bold(color(s)) })); l(204, 'same colour: the same cusp');
      }
      const start = (/** @type {string} */ v) => () => { N = v; I.v = F.findIndex(([a, c]) => a === 1 && c === 2); };
      const goals = fig.goals({
        state: () => [N, I.v],
        targets: [
          { goal: 'Take $N=6$. Find a fraction that belongs to the cusp $\\infty$.', setup: start('5'), check: () => (N !== '6' ? 'take $N=6$.' : me() === '∞' || `it belongs to the cusp of $${me()}$.`), hint: 'Look at the denominator.', why: 'A matrix of the group sends $\\infty$ to $\\frac ac$, and $c$ is divisible by $N$. So these are the fractions whose denominator is divisible by $6$.' },
          { goal: 'Take $N=9$. Find a fraction different from $\\frac13$ that belongs to the cusp of $\\frac13$.', setup: start('5'), check: () => (N !== '9' ? 'take $N=9$.' : F[I.v][0] === 1 && F[I.v][1] === 3 ? 'this is $\\frac13$ itself.' : me() === '1/3' || `it belongs to the cusp of $${me() === '∞' ? '\\infty' : me()}$.`), hint: 'The denominator must be divisible by $3$, but not by $9$.', why: '$\\frac56$ works, and $\\frac23$ does not. For $N=9$ there are two cusps with $\\gcd=3$. They have the coordinates $\\pm\\sqrt{-3}$ in a suitable model, and complex conjugation exchanges them.' },
          { goal: 'Take $N=5$. Find a fraction that belongs neither to $0$ nor to $\\infty$.', setup: start('5'), impossible: true, check: () => (N !== '5' ? 'take $N=5$.' : `it belongs to the cusp of $${me() === '∞' ? '\\infty' : me()}$.`), why: 'For a prime $N$ the denominator is divisible by $N$ or has no common divisor with it. So there are two cusps.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Old and new forms.
  old: {
    height: 300, last: 250,
    desc: 'One column of squares for each level that divides N and has new forms. Each square stands for one dimension of the space of cusp forms of level N. The column of the level N itself is yellow, the others are blue.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'mc-o', 26, () => change()); const change = () => { goals.update(); draw(); }, L = () => divs(N.v).filter((M) => fresh(M) > 0).map((M) => ({ M, k: fresh(M), c: divs(N.v / M).length })), g = () => data(N.v).genus;
      function draw() {
        N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const C = L(); C.forEach(({ M, k, c }, i) => { const x = 74 * (i - (C.length - 1) / 2), t = M === N.v ? 'yellow' : 'blue'; for (let j = 0; j < k * c; j++) P.path(corners(x - 14, -84 + 34 * j, 28, 28), { close: 1, fill: wash(t, 40), stroke: paint(t), 'stroke-width': 1.6 }); P.text([x, -104], `level ${M}`, NUM, 0, 5); }); if (!C.length) P.text([0, 0], 'no forms', NUM, 0, 5);
        const l = lines(fig, 312), o = C.filter((x) => x.M < N.v); l(48, `N = ${N.v}`, BOLD); l(72, `dimension = genus = ${g()}`, bold('green')); l(108, `new forms: ${fresh(N.v)}`, bold('yellow')); l(132, `old part: dimension ${g() - fresh(N.v)}`, bold('blue')); o.slice(0, 2).forEach(({ M, k, c }, i) => l(168 + 24 * i, `from ${M}: ${k} form${k > 1 ? 's' : ''}, ${c} times`)); l(228, 'yellow: new, blue: old');
      }
      const start = () => { N.v = 26; };
      const goals = fig.goals({
        state: () => [N.v],
        targets: [
          { goal: 'Find a level for which all forms are old, and there is at least one form.', setup: start, check: () => (g() === 0 ? 'there are no forms.' : fresh(N.v) === 0 || 'there is a new form.'), hint: 'Try twice a small level that has a form.', why: 'For $N=22$ the only form of level $11$ gives two forms, $f(\\tau)$ and $f(2\\tau)$. The dimension is $2$, so there is no room for a new form.' },
          { goal: 'Find a level with $3$ old dimensions that come from only one level.', setup: start, check: () => { const o = L().filter((x) => x.M < N.v); return (o.length === 1 && o[0].k * o[0].c === 3) || 'the old part is different.'; }, hint: 'The quotient $N/M$ must have three divisors.', why: 'For $N=44$ and $M=11$ the quotient is $4$, with the divisors $1,2,4$. So we get $f(\\tau)$, $f(2\\tau)$ and $f(4\\tau)$.' },
          { goal: 'Find a level with genus $1$ whose only form is old.', setup: start, impossible: true, check: () => (g() !== 1 ? `the genus is $${g()}$.` : 'the form is new.'), why: 'An old form comes from a proper divisor $M$ of $N$. Then $N/M$ has at least the two divisors $1$ and $N/M$, so the dimension is at least $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which discriminants have Heegner points?
  heegner: {
    height: 300, last: 250,
    desc: 'A ring with the numbers β from 0 to 2N − 1. Those for which β² − D is divisible by 4N are yellow.',
    draw(fig) {
      const LIST = [-3, -4, -7, -8, -11, -15, -19, -20], P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'mc-d', 0, () => change()); let N = '11'; const change = () => { goals.update(); draw(); }, show = fig.choice('mc-h', () => N, (/** @type {string} */ v) => { N = v; change(); }), n = () => +N, d = () => LIST[D.v], R = () => roots(n(), d());
      function draw() {
        show(); D.show(neg(d())); fig.clear(); frame(P, 142, 126); const S = R(), m = 2 * n(); range(0, m - 1).forEach((b) => { const a = PI / 2 - (2 * PI * b) / m, z = /** @type {Pt} */ ([98 * Math.cos(a), 98 * Math.sin(a)]), on = S.includes(b); ring(P, z, 12, { fill: on ? paint('yellow') : 'var(--inset)', stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': 1.6 }); P.text(z, String(b), { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); }); P.text([0, 10], `β^{2} − (${neg(d())})`, NUM, 0, 5); P.text([0, -14], `divisible by ${4 * n()}?`, NUM, 0, 5);
        const l = lines(fig, 312), r = mod(d(), n()), q = range(1, n() - 1).some((x) => mod(x * x - r, n()) === 0); l(48, `N = ${N}, D = ${neg(d())}`, BOLD); l(84, `solutions β: ${S.length ? S.join(', ') : 'none'}`, bold(S.length ? 'yellow' : 'pink')); l(120, `D modulo ${N} is ${r}:`); l(144, r === 0 ? 'zero' : q ? 'a square' : 'not a square', bold(r === 0 ? 'blue' : q ? 'green' : 'pink')); if (S.length) { l(180, 'a point of this kind:'); l(204, `τ = (${S[0] ? `−${S[0]} + ` : ''}√${neg(d())})/${m}`, bold('yellow')); }
      }
      const start = (/** @type {string} */ v) => () => { N = v; D.v = 0; };
      const goals = fig.goals({
        state: () => [N, D.v],
        targets: [
          { goal: 'Take $N=11$. Find a $D$ with two solutions.', setup: start('11'), check: () => (N !== '11' ? 'take $N=11$.' : R().length === 2 || (R().length ? 'there is only one solution.' : 'there is no solution.')), hint: 'The squares modulo $11$ are $0,1,3,4,5,9$.', why: '$D=-7,-8,-19$ work. Then $11$ splits in $\\mathbb Q(\\sqrt D)$ into two different prime ideals, and each of them gives one of the solutions.' },
          { goal: 'Find an $N$ and a $D$ with exactly one solution.', setup: start('11'), check: () => R().length === 1 || (R().length ? 'there are two solutions.' : 'there is no solution.'), hint: 'Then $\\beta$ and $-\\beta$ must be the same modulo $2N$.', why: 'This happens if $N$ divides $D$. The prime $N$ is ramified: it is the square of a prime ideal.' },
          { goal: 'Take $D=-4$ and $N=7$. Find a solution $\\beta$.', setup: start('5'), impossible: true, check: () => (N !== '7' || d() !== -4 ? 'take $N=7$ and $D=-4$.' : 'there is no yellow number.'), why: '$-4$ is a square modulo $7$ exactly if $-1$ is one, and it is not. So on the modular curve of level $7$ there is no such point for the Gaussian integers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The plane of curves with a point.
  family: {
    height: 300, last: 250,
    desc: 'The plane with the coordinates b and c. Each point stands for a cubic curve with a marked point P. The green line is c = 0, the blue line is b = c, and the pink curve is b = c + c². The user moves the yellow point.',
    draw(fig) {
      const U = 19.5, P = fig.plane(152, 140, 1, 142, 126, true); let p = /** @type {Pt} */ ([3, 1]); const change = () => { goals.update(); draw(); }, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * z[0], U * z[1]]), o = () => order(p[0], p[1]), keep = (/** @type {Pt} */ z) => /** @type {Pt} */ ([Math.max(-6, Math.min(6, Math.round(z[0]))), Math.max(-6, Math.min(6, Math.round(z[1])))]);
      function draw() {
        fig.clear(); frame(P, 142, 126); for (let b = -6; b <= 6; b++) for (let c = -6; c <= 6; c++) P.dot(at([b, c]), 1.5, paint('mute')); P.path([at([0, -6.4]), at([0, 6.4])], { stroke: paint('line') }); P.path([at([-6.4, 0]), at([6.4, 0])], { stroke: paint('green'), 'stroke-width': 2.2 }); P.path([at([-6.2, -6.2]), at([6.2, 6.2])], { stroke: paint('blue'), 'stroke-width': 2.2 }); P.path(range(0, 60).map((i) => { const c = -3.1 + (5.2 * i) / 60; return at([c + c * c, c]); }), { stroke: paint('pink'), 'stroke-width': 2.2 }); P.text(at([6.7, 0]), 'b', NUM, 0, -8); P.text(at([0, 5.5]), 'c', NUM, -11, 5);
        P.drag('p', 'the point (b, c)', at(p), { step: U, r: 7, color: paint('yellow'), ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 130 && Math.abs(w[1]) < 125, by: (/** @type {Pt} */ d) => at(keep([p[0] + d[0], p[1] + d[1]])), say: () => `b = ${p[0]}, c = ${p[1]}` }, (/** @type {Pt} */ w) => { const v = keep([w[0] / U, w[1] / U]); if (v[0] === p[0] && v[1] === p[1]) return; p = v; change(); });
        const l = lines(fig, 312), k = o(); l(48, `b = ${neg(p[0])}, c = ${neg(p[1])}`, bold('yellow')); if (k < 0) l(84, 'the curve is not smooth', bold('pink')); else { l(84, k ? `P has the order ${k}` : 'P has infinite order', bold(k ? 'green' : 'mute')); if (k) l(108, `${k}P = O`); } l(156, 'green: order 4', bold('green')); l(180, 'blue: order 5', bold('blue')); l(204, 'pink: order 6', bold('pink'));
      }
      const start = () => { p = [3, 1]; };
      const goals = fig.goals({
        state: () => [...p],
        targets: [
          { goal: 'Find a curve on which $P$ has the order $6$.', setup: start, check: () => (o() < 0 ? 'the curve is not smooth.' : o() === 6 || 'the order is different.'), hint: 'Move to the pink curve, but not to $b=0$.', why: 'The condition $6P=O$ is an equation between $b$ and $c$. Its solutions form a curve, and this curve is the modular curve $Y_1(6)$.' },
          { goal: 'Find a curve on which $P$ has the order $7$.', setup: start, check: () => (o() < 0 ? 'the curve is not smooth.' : o() === 7 || 'the order is different.'), hint: 'There are two such points with $c=2$.', why: '$(b,c)=(4,2)$ and $(-2,2)$. In general $b=d^3-d^2$ and $c=d^2-d$. So $X_1(7)$ has genus $0$, and there are infinitely many such curves over $\\mathbb Q$.' },
          { goal: 'Find a curve on which $P$ has the order $11$.', setup: start, impossible: true, check: () => (o() < 0 ? 'the curve is not smooth.' : o() ? `the order is $${o()}$.` : 'the order is infinite.'), why: '$X_1(11)$ has genus $1$, and it has only five rational points. All of them are cusps. So there is no such curve, for all rational numbers $b$ and $c$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
