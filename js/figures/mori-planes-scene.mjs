// ABOUTME: The figures of the page on birational geometry: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/mori-planes.mjs for the live figures.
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
const choose = (/** @type {number} */ n, /** @type {number} */ k) => (n < k ? 0 : range(1, k).reduce((c, i) => (c * (n - k + i)) / i, 1));
/** The number of independent sections of mK on a smooth hypersurface of dimension n and degree d. @param {number} n @param {number} d @param {number} m */
export const genera = (n, d, m) => { const k = m * (d - n - 2); return k < 0 ? 0 : choose(k + n + 1, n + 1) - choose(k + n + 1 - d, n + 1); };
/** The Kodaira dimension of this hypersurface. @param {number} n @param {number} d */
export const kodaira = (n, d) => (d < n + 2 ? -Infinity : d === n + 2 ? 0 : n);
/** The class aH − bE₁ − cE₂ on the plane blown up at two points: its square, its number with K, the genus of a smooth curve, and its coordinates in the cone. @param {number} a @param {number} b @param {number} c */
export const curve = (a, b, c) => { const sq = a * a - b * b - c * c, K = b + c - 3 * a; return { sq, K, genus: 1 + (sq + K) / 2, at: [a - b, a - c, a] }; };
/** Contracts the curve i in a cycle of curves with these squares. Its neighbors gain 1. @param {number[]} L @param {number} i @returns {number[]} */
export const contract = (L, i) => L.map((v, j) => (j === (i + 1) % L.length || j === (i + L.length - 1) % L.length ? v + 1 : v)).filter((_, j) => j !== i);
/** The numbers of K with the curves on both sides of a flip with the weights 1, a and 1, b. @param {number} a @param {number} b */
export const flip = (a, b) => [(b - a) / a, (a - b) / b];
/** The numbers of the curves over the origin, as [constant, multiple of c]: how often K and the curve contain them. @type {Record<string, number[][]>} */
export const OVER = { l: [[1, 1]], n: [[1, 2]], c: [[1, 2], [2, 3], [4, 6]], t: [[1, 3]] };
/** The discrepancies of a pair: the plane and c twelfths of a curve. @param {string} k @param {number} c */
export const discrepancies = (k, c) => [-c / 12, ...OVER[k].map(([a, m]) => a - (m * c) / 12)];
/** One link: 'p' joins the plane (−1) with F₁, 'u' and 'd' change n by one. @param {string} x @param {number} n @returns {number} */
export const link = (x, n) => (x === 'p' ? (n === -1 ? 1 : n === 1 ? -1 : n) : n === -1 ? n : n === 0 ? 1 : x === 'u' ? n + 1 : n - 1);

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
  // How fast do the sections grow?
  genera: {
    height: 300, last: 250,
    desc: 'Bars for the number of sections of the powers of K.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nm-n', 0, () => change()), T = slider(fig, 'nm-d', 0, () => change()); const change = () => { goals.update(); draw(); }, n = () => S.v + 1, d = () => T.v + 1, k = () => kodaira(n(), d());
      function draw() {
        S.show(String(n())); T.show(String(d())); fig.clear(); frame(P, 142, 126); P.path([[-132, -96], [132, -96]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const m of range(1, 6)) { const x = -147 + 42 * m, v = genera(n(), d(), m), h = v ? 14 + 19 * Math.log10(v) * 2.4 : 0; if (v) P.path(corners(x - 14, -96, 28, h), { close: 1, fill: paint('blue'), stroke: 'none' }); P.text([x, -96 + h + 11], String(v), { ...SMALL, fill: 'var(--ink)' }, 0, 4); P.text([x, -112], String(m), { ...SMALL }, 0, 4); }
        const l = lines(fig, 312), e = d() - n() - 2; l(48, `dimension ${n()}, degree ${d()}`, BOLD); l(84, `K = ${e ? (Math.abs(e) === 1 ? neg(e).replace('1', '') + 'H' : `${neg(e)} · H`) : '0'}`, bold('yellow')); l(120, `Kodaira dimension: ${k() < 0 ? '−∞' : k()}`, bold(k() < 0 ? 'pink' : k() ? 'blue' : 'green'));
      }
      const start = () => { S.v = 0; T.v = 0; };
      const goals = fig.goals({
        state: () => [n(), d()],
        targets: [
          { goal: 'Take the dimension $2$ and find a surface with $P_m=1$ for every $m$.', setup: start, check: () => (n() !== 2 ? 'take the dimension $2$.' : k() === 0 || (k() < 0 ? 'there are no sections.' : 'there are more sections.')), why: 'The degree $4$. Here $K=0$. These surfaces are called K3 surfaces.' },
          { goal: 'Find a surface of dimension $2$ for which $P_m$ grows like $m^2$.', setup: start, check: () => (n() !== 2 ? 'take the dimension $2$.' : k() === 2 || 'the number does not grow like this.'), why: 'All degrees from $5$ on. One says that such a surface is of general type.' },
          { goal: 'Find a surface of dimension $2$ in this figure for which $P_m$ grows like $m$.', setup: start, impossible: true, check: () => (n() !== 2 ? 'take the dimension $2$.' : k() < 0 ? 'there are no sections.' : k() === 0 ? 'the number is always $1$.' : 'the number grows like $m^2$.'), why: '$K$ is a multiple of the hyperplane class $H$. So either there are none, one, or as many as possible. An example with the growth $m$ is a product of a curve of genus $1$ and a curve of genus $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which curves span the cone?
  cone: {
    height: 300, last: 250,
    desc: 'A triangle whose corners are three curves, and a point for the chosen class.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nm-a', 1, () => change()), T = slider(fig, 'nm-b', 1, () => change()), U = slider(fig, 'nm-c', 1, () => change()); const change = () => { goals.update(); draw(); }, a = () => S.v, b = () => T.v - 1, c = () => U.v - 1, M = () => curve(a(), b(), c()), inside = () => M().at.every((x) => x >= 0) && M().at.some((x) => x > 0);
      function draw() {
        S.show(String(a())); T.show(neg(b())); U.show(neg(c())); fig.clear(); frame(P, 142, 126); const V = /** @type {Pt[]} */ ([[-100, -72], [100, -72], [0, 84]]), m = M(); P.path(V, { close: 1, fill: wash('blue', 16), stroke: paint('blue'), 'stroke-width': 2 }); V.forEach((v) => P.dot(v, 5, paint('blue'))); P.text([-100, -94], 'E₁', { ...SMALL, 'font-size': 14 }, 0, 4); P.text([100, -94], 'E₂', { ...SMALL, 'font-size': 14 }, 0, 4); P.text([0, 104], 'H − E₁ − E₂', { ...SMALL, 'font-size': 14 }, 0, 4);
        if (m.K < 0) { const p = /** @type {Pt} */ ([0, 1].map((i) => m.at.reduce((s, x, j) => s + (x * V[j][i]) / -m.K, 0))); if (Math.abs(p[0]) < 132 && Math.abs(p[1]) < 116) P.dot(p, 7, paint(inside() ? 'yellow' : 'pink')); }
        const l = lines(fig, 312), t = (/** @type {number} */ x, /** @type {string} */ s) => (x ? ` ${x > 0 ? '−' : '+'} ${Math.abs(x) === 1 ? '' : Math.abs(x)}${s}` : ''), n = `${a() ? `${a() === 1 ? '' : a()}H` : ''}${t(b(), 'E₁')}${t(c(), 'E₂')}`.trim().replace(/^\+ /, ''); l(48, `C = ${n || '0'}`, bold('yellow')); l(84, `C · C = ${neg(m.sq)}`, BOLD); l(108, `K · C = ${neg(m.K)}`, BOLD); l(144, inside() ? 'in the cone' : a() || b() || c() ? 'not in the cone' : 'take a class other than 0', bold(inside() ? 'green' : a() || b() || c() ? 'pink' : 'mute'));
      }
      const start = () => { S.v = 1; T.v = 1; U.v = 1; };
      const goals = fig.goals({
        state: () => [a(), b(), c()],
        targets: [
          { goal: 'Find a curve other than $E_1$ and $E_2$ with $C\\cdot C=-1$ and $K\\cdot C=-1$.', setup: start, check: () => (!a() ? 'take a curve with $H$.' : (M().sq === -1 && M().K === -1) || 'the numbers are different.'), why: '$H-E_1-E_2$: the line through the two points. After the blow-up it has the same numbers as $E_1$ and $E_2$.' },
          { goal: 'Find a class in the cone with $C\\cdot C=0$ and $K\\cdot C=-2$.', setup: start, check: () => ((inside() && M().sq === 0 && M().K === -2) || 'the numbers are different.'), why: '$H-E_1$ or $H-E_2$: the lines through one of the points. They cover the whole surface, and none of them meets another one.' },
          { goal: 'Find a class in the cone with $K\\cdot C\\ge0$, other than $C=0$.', setup: start, impossible: true, check: () => (!a() && !b() && !c() ? 'take a class other than $0$.' : !inside() ? 'this class is not in the cone.' : `here $K\\cdot C=${M().K}$.`), why: '$K\\cdot C=-1$ for each of the three corners. So $K$ is negative on the whole cone.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which surface remains?
  contract: {
    height: 300, last: 250,
    desc: 'A polygon. Each side is a curve with a number.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let L = [-1, -1, -1, -1, -1, -1], N = [...'ABCDEF'], note = ''; const change = () => { goals.update(); draw(); }; fig.press('nm-p', (/** @type {string} */ v) => { const i = N.indexOf(v); if (v === 'r') { L = [-1, -1, -1, -1, -1, -1]; N = [...'ABCDEF']; note = ''; } else if (i < 0) note = `${v} is already gone`; else if (L[i] !== -1) note = `${v} has the square ${neg(L[i])}`; else { L = contract(L, i); N = N.filter((_, j) => j !== i); note = `${v} became a point`; } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const n = L.length, X = (/** @type {number} */ i, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.sin((2 * Math.PI * i) / n), r * Math.cos((2 * Math.PI * i) / n)]), q = Math.cos(Math.PI / n); for (const i of range(0, n - 1)) { const on = L[i] === -1; P.path([X(i - 0.5, 88), X(i + 0.5, 88)], { stroke: paint(on ? 'yellow' : 'blue'), 'stroke-width': 3 }); P.text(X(i, 88 * q + 17), N[i], { ...SMALL, 'font-size': 14 }, 0, 5); P.text(X(i, 88 * q - 17), neg(L[i]), { ...SMALL, 'font-size': 15, 'font-weight': 700, fill: paint(on ? 'yellow' : 'blue') }, 0, 5); } for (const i of range(0, n - 1)) P.dot(X(i + 0.5, 88), 4, paint('mute'));
        const l = lines(fig, 312), S = [...L].sort().join(); l(48, pts(n, 'curve'), BOLD); l(84, S === '1,1,1' ? 'the plane' : S === '0,0,0,0' ? 'a product of two lines' : L.includes(-1) ? 'yellow: can be contracted' : 'nothing to contract', bold(L.includes(-1) ? 'yellow' : 'green')); if (note) l(120, note, bold('mute'));
      }
      const start = () => { L = [-1, -1, -1, -1, -1, -1]; N = [...'ABCDEF']; note = ''; };
      const goals = fig.goals({
        state: () => [...L, N.join('').length, note.length],
        targets: [
          { goal: 'Contract curves until three curves with the square $1$ are left.', setup: start, check: () => (L.join() === '1,1,1' || 'the numbers are different.'), why: 'Contract $A$, $C$ and $E$, or $B$, $D$ and $F$. The result is the plane with three lines.' },
          { goal: 'Contract curves until four curves with the square $0$ are left.', setup: start, check: () => (L.join() === '0,0,0,0' || 'the numbers are different.'), why: 'Contract two opposite curves, for example $A$ and $D$. The result is $\\mathbb P^1\\times\\mathbb P^1$. It is not isomorphic to the plane. So the end depends on the choices.' },
          { goal: 'Contract curves until a curve with the square $-2$ appears.', setup: start, impossible: true, check: () => 'all squares are at least $-1$.', why: 'A contraction never makes a square smaller. The neighbors gain $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What happens to K on the other side?
  flip: {
    height: 300, last: 250,
    desc: 'Two quadrilaterals with different diagonals, and a number under each.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nm-u', 1, () => change()), T = slider(fig, 'nm-v', 0, () => change()); const change = () => { goals.update(); draw(); }, a = () => S.v + 1, b = () => T.v + 1, F = () => flip(a(), b());
      function draw() {
        S.show(String(a())); T.show(String(b())); fig.clear(); frame(P, 142, 126); for (const [i, x] of [-70, 70].entries()) { const Q = /** @type {Pt[]} */ ([[x - 44, 34], [x, 78], [x + 44, 34], [x, -10]]), v = F()[i], c = v < 0 ? 'pink' : v > 0 ? 'green' : 'yellow'; P.path(Q, { close: 1, fill: wash('blue', 14), stroke: paint('blue'), 'stroke-width': 1.8 }); P.path(i ? [Q[1], Q[3]] : [Q[0], Q[2]], { stroke: paint(c), 'stroke-width': 3 }); P.text([x, 102], i ? 'after' : 'before', { ...SMALL }, 0, 4); P.text([x, -52], `K · ${i ? 'C⁺' : 'C'} = ${v < 0 ? '−' : ''}${frac(Math.abs(i ? a() - b() : b() - a()), i ? b() : a())}`, { ...SMALL, 'font-size': 15, 'font-weight': 700, fill: paint(c) }, 0, 5); } P.path([[-16, 34], [14, 34]], { stroke: paint('mute'), 'stroke-width': 2 }); P.path([[6, 41], [15, 34], [6, 27]], { stroke: paint('mute'), 'stroke-width': 2 });
        const l = lines(fig, 312), v = F()[0]; l(48, `weights 1, ${a()} and 1, ${b()}`, BOLD); l(84, v < 0 ? 'this is a flip' : v > 0 ? 'a flip in the other direction' : 'this is a flop', bold(v < 0 ? 'green' : v > 0 ? 'pink' : 'yellow'));
      }
      const start = () => { S.v = 1; T.v = 0; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find weights with $K\\cdot C=0$ on both sides.', setup: start, check: () => (F()[0] === 0 || '$K\\cdot C$ is not $0$.'), why: 'This happens for $a=b$. Then $K$ does not see the difference. One calls this a flop.' },
          { goal: 'Find weights with $K\\cdot C\\lt0$ before and $K\\cdot C=2$ after.', setup: start, check: () => (F()[0] < 0 && F()[1] === 2 || 'the numbers are different.'), why: '$a=3$ and $b=1$. Before we have $-\\frac23$. The size of the numbers may change, but the sign always turns.' },
          { goal: 'Find weights with $K\\cdot C\\lt0$ on both sides.', setup: start, impossible: true, check: () => (F()[0] === 0 ? 'both numbers are $0$.' : 'one of the numbers is positive.'), why: 'The numbers are $\\frac{b-a}a$ and $\\frac{a-b}b$. They have opposite signs. This is why flips make progress.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How much of the curve can we take?
  pair: {
    height: 300, last: 250,
    desc: 'A curve on the left and bars for its discrepancies on the right.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nm-w', 3, () => change()); let k = 'n'; const change = () => { goals.update(); draw(); }, D = () => discrepancies(k, S.v), low = () => Math.min(...D()), lc = () => low() > -1 - 1e-9, klt = () => low() > -1 + 1e-9, showK = fig.choice('nm-q', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(frac(S.v, 12)); showK(); fig.clear(); frame(P, 142, 126); const o = -78, st = { stroke: paint('yellow'), 'stroke-width': 2.4 }; if (k === 'c') P.path(range(-20, 20).map((i) => /** @type {Pt} */ ([o - 20 + 60 * (i / 20) ** 2, 70 * (i / 20) ** 3])), st); else for (const t of k === 'l' ? [0] : k === 'n' ? [45, -45] : [0, 60, -60]) { const c = 50 * Math.cos((t * Math.PI) / 180), s = 50 * Math.sin((t * Math.PI) / 180); P.path([[o - c, -s], [o + c, s]], st); } P.dot(k === 'c' ? [o - 20, 0] : [o, 0], 4.5, paint('ink')); P.path([[-12, -118], [-12, 118]], { stroke: paint('line'), 'stroke-width': 1.2 });
        const Y = (/** @type {number} */ v) => 20 * v - 6; P.path([[0, Y(0)], [134, Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([[0, Y(-1)], [134, Y(-1)]], { stroke: paint('pink'), 'stroke-width': 1.8 }); P.text([124, Y(-1) - 11], '−1', { ...SMALL, fill: paint('pink') }, 0, 4); D().forEach((v, i) => { const x = 16 + 27 * i, y = Y(v); if (Math.abs(v) > 1e-9) P.path(corners(x - 9, Math.min(y, Y(0)), 18, Math.abs(y - Y(0))), { close: 1, fill: paint(v < -1 - 1e-9 ? 'pink' : i ? 'blue' : 'yellow'), stroke: 'none' }); else P.dot([x, Y(0)], 3.5, paint('blue')); });
        const l = lines(fig, 312), f = (/** @type {number} */ x) => { const n = Math.round(12 * x); return `${n < 0 ? '−' : ''}${frac(Math.abs(n), 12)}`; }; l(48, `c = ${frac(S.v, 12)}`, BOLD); l(84, `smallest number shown: ${f(low())}`, bold(lc() ? 'blue' : 'pink')); l(120, klt() ? 'klt' : lc() ? 'log canonical, but not klt' : 'not log canonical', bold(klt() ? 'green' : lc() ? 'yellow' : 'pink'));
      }
      const start = () => { S.v = 3; k = 'n'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take the cusp and find the largest $c$ for which the pair is log canonical.', setup: start, check: () => (k !== 'c' ? 'take the cusp.' : !lc() ? 'the pair is not log canonical.' : S.v === 10 || '$c$ can be larger.'), why: '$c=\\frac56$. The third curve over the point has the number $4-6c$, and it reaches $-1$ first.' },
          { goal: 'Take three lines and find the largest $c$ for which the pair is log canonical.', setup: start, check: () => (k !== 't' ? 'take three lines.' : !lc() ? 'the pair is not log canonical.' : S.v === 8 || '$c$ can be larger.'), why: '$c=\\frac23$, because $1-3c=-1$.' },
          { goal: 'Take the crossing and find $c\\lt1$ for which the pair is not klt.', setup: start, impossible: true, check: () => (k !== 'n' ? 'take the crossing.' : S.v === 12 ? 'take $c\\lt1$.' : 'the pair is klt.'), why: 'The numbers are $-c$ and $1-2c$. Both are larger than $-1$ for $c\\lt1$. A crossing is as harmless as a single line.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which steps lead from one surface to another?
  links: {
    height: 300, last: 250,
    desc: 'A chain of surfaces, with the current one marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let n = -1, steps = 0, note = ''; const change = () => { goals.update(); draw(); }; fig.press('nm-l', (/** @type {string} */ v) => { if (v === 'c') { note = n < 0 && !steps ? 'this is the start already' : ''; n = -1; steps = 0; change(); return; } const m = link(v, n); if (m === n) note = v === 'p' ? 'only the plane and F₁ are joined' : 'first blow up a point of the plane'; else if (m > 4) note = 'the figure stops here'; else { n = m; steps++; note = ''; } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ i) => /** @type {Pt} */ (i < 0 ? [-64, 62] : [-112 + 56 * i, -20]), nm = (/** @type {number} */ i) => (i < 0 ? 'ℙ²' : `F${'₀₁₂₃₄'[i]}`); for (const i of range(0, 3)) P.path([X(i), X(i + 1)], { stroke: paint('line'), 'stroke-width': 2 }); P.path([X(-1), X(1)], { stroke: paint('line'), 'stroke-width': 2 }); for (const i of range(-1, 4)) { ring(P, X(i), 19, { fill: i === n ? paint('yellow') : 'var(--panel)', stroke: paint(i === n ? 'yellow' : i === -1 || i % 2 === 0 ? 'green' : 'blue'), 'stroke-width': 2 }); P.text(X(i), nm(i), { ...SMALL, 'font-size': 14, fill: i === n ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); if (i > 0) P.text([X(i)[0], X(i)[1] - 34], `−${i}`, { ...SMALL }, 0, 4); } P.text([0, -92], 'below: the square of the special curve', { ...SMALL }, 0, 4);
        const l = lines(fig, 312); l(48, `surface: ${nm(n)}`, bold('yellow')); l(84, `steps: ${steps}`, BOLD); if (note) l(120, note, bold('mute'));
      }
      const start = () => { n = -1; steps = 0; note = ''; };
      const goals = fig.goals({
        state: () => [n, steps, note.length],
        targets: [
          { goal: 'Go from the plane to $F_0=\\mathbb P^1\\times\\mathbb P^1$.', setup: start, check: () => (n === 0 || 'this is another surface.'), why: 'Blow up a point to get $F_1$, then use a point off the special curve.' },
          { goal: 'Go from the plane to $F_3$ in exactly $3$ steps.', setup: start, check: () => (n !== 3 ? 'this is another surface.' : steps === 3 || 'you used more steps.'), why: 'Blow up a point, then use a point on the special curve twice.' },
          { goal: 'Go from the plane to $F_3$ with an even number of steps.', setup: start, impossible: true, check: () => (n !== 3 ? 'this is another surface.' : `the number of steps is $${steps}$.`), why: 'Each step changes the color, between green and blue. The plane is green and $F_3$ is blue. So each way has an odd number of steps.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
