// ABOUTME: The figures of the page on Gröbner bases: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/staircase-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), sum = (/** @type {number[]} */ v) => v.reduce((s, x) => s + x, 0);
/** A term: the exponents of x and y, and the coefficient. A polynomial: its terms, the largest one first. @typedef {number[]} Term */
/** Compares two monomials: `lex` looks at x first, `deg` at the degree first and then at x. @param {string} o @param {number[]} a @param {number[]} b */
export const compare = (o, a, b) => (o === 'deg' ? a[0] + a[1] - b[0] - b[1] : 0) || a[0] - b[0] || a[1] - b[1];
/** How many monomials are smaller than this one. @param {string} o @param {number} a @param {number} b */
export const smaller = (o, a, b) => (o === 'lex' ? (a ? Infinity : b) : ((a + b) * (a + b + 1)) / 2 + a);
/** @param {string} o @param {Term[]} t */
export const poly = (o, t) => { const m = /** @type {Map<string, Term>} */ (new Map()); t.forEach(([a, b, c]) => { const k = `${a},${b}`, old = m.get(k); m.set(k, [a, b, c + (old ? old[2] : 0)]); }); return [...m.values()].filter((x) => Math.abs(x[2]) > 1e-9).sort((x, y) => compare(o, y, x)); };
const times = (/** @type {Term[]} */ p, /** @type {Term} */ t) => p.map((x) => [x[0] + t[0], x[1] + t[1], x[2] * t[2]]);
export const divides = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] <= b[0] && a[1] <= b[1];
/** Division with remainder by a list of polynomials; each time the first one is used whose leading term divides. Returns all stages: what is left, and the remainder so far. @param {string} o @param {Term[]} f @param {Term[][]} gs */
export const divide = (o, f, gs) => { let p = poly(o, f), r = /** @type {Term[]} */ ([]); const all = [{ p, r, by: -1 }]; while (p.length) { const t = p[0], i = gs.findIndex((g) => divides(g[0], t)); if (i < 0) { r = poly(o, [...r, t]); p = p.slice(1); } else { const g = gs[i]; p = poly(o, [...p, ...times(g, [t[0] - g[0][0], t[1] - g[0][1], -t[2] / g[0][2]])]); } all.push({ p, r, by: i }); } return all; };
export const remainder = (/** @type {string} */ o, /** @type {Term[]} */ f, /** @type {Term[][]} */ gs) => divide(o, f, gs).slice(-1)[0].r;
/** The combination of two polynomials in which the leading terms cancel. @param {string} o @param {Term[]} f @param {Term[]} g */
export const spair = (o, f, g) => { const m = [Math.max(f[0][0], g[0][0]), Math.max(f[0][1], g[0][1])], up = (/** @type {Term[]} */ q, /** @type {number} */ s) => times(q, [m[0] - q[0][0], m[1] - q[0][1], s / q[0][2]]); return poly(o, [...up(f, 1), ...up(g, -1)]); };
/** The lists of polynomials in Buchberger's algorithm, one for each polynomial that is added. @param {string} o @param {Term[][]} fs */
export const buchberger = (o, fs) => { let g = fs.map((f) => poly(o, f)); const all = [g]; for (let more = true; more;) { more = false; for (let j = 1; j < g.length && !more; j++) for (let i = 0; i < j && !more; i++) { const r = remainder(o, spair(o, g[i], g[j]), g); if (r.length) { g = [...g, r.map((t) => [t[0], t[1], t[2] / r[0][2]])]; all.push(g); more = true; } } } return all; };
/** How many monomials are not divisible by any of these. @param {number[][]} l */
export const standard = (l) => { const a = Math.min(...l.filter((m) => m[1] === 0).map((m) => m[0])), b = Math.min(...l.filter((m) => m[0] === 0).map((m) => m[1])); return a < Infinity && b < Infinity ? sum(range(0, a - 1).map((i) => range(0, b - 1).filter((j) => !l.some((m) => divides(m, [i, j]))).length)) : Infinity; };
export const DIVIDENDS = /** @type {Record<string, Term[]>} */ ({ a: [[2, 1, 1], [1, 2, 1], [0, 2, 1]], b: [[1, 2, 1], [1, 0, -1]], c: [[2, 2, 1]] });
export const G1 = [[1, 1, 1], [0, 0, -1]], G2 = [[0, 2, 1], [0, 0, -1]];
export const SYSTEMS = /** @type {Record<string, Term[][]>} */ ({ hyp: [[[2, 0, 1], [0, 2, 1], [0, 0, -1]], G1], two: [G1, G2], par: [[[2, 0, 1], [0, 1, -1]], G2] });
/** The binomials x^a y^b − 1 and x^c y^d − 1, their S-polynomial and its remainder. @param {number} a @param {number} b @param {number} c @param {number} d */
export const binomials = (a, b, c, d) => { const f = [[a, b, 1], [0, 0, -1]], g = [[c, d, 1], [0, 0, -1]], s = spair('lex', f, g); return { f, g, s, r: remainder('lex', s, [f, g]) }; };
/** The two polynomials u(x − y + s(y² − 1)) and y² − 1. @param {number} u @param {number} s */
export const blown = (u, s) => [poly('lex', [[1, 0, u], [0, 1, -u], [0, 2, u * s], [0, 0, -u * s]]), G2];
/** The circle x² + y² = 4 and the line x = ay + b: the coefficients of the equation for y, and its solutions. @param {number} a @param {number} b */
export const shadow = (a, b) => { const c = [a * a + 1, 2 * a * b, b * b - 4], d = c[1] ** 2 - 4 * c[0] * c[2]; return { c, d, y: d < 0 ? [] : d === 0 ? [-c[1] / (2 * c[0])] : [-1, 1].map((s) => (-c[1] + s * Math.sqrt(d)) / (2 * c[0])) }; };
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return x; };
/** The equation x^p = y^q of the curve (t^a, t^b), and whether its real points are all reached. @param {number} a @param {number} b */
export const implicit = (a, b) => { const g = gcd(a, b); return { p: b / g, q: a / g, all: g % 2 === 1 }; };

const raise = (/** @type {number} */ n) => [...String(n)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join(''), mono = (/** @type {number} */ a, /** @type {number} */ b) => `${a ? `x${a > 1 ? raise(a) : ''}` : ''}${b ? `y${b > 1 ? raise(b) : ''}` : ''}`;
/** A polynomial as text. @param {Term[]} p */
export const show = (p) => (p.length ? p.map(([a, b, c], i) => { const m = mono(a, b), v = Math.abs(c); return `${c < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${v === 1 && m ? '' : +v.toFixed(2)}${m}`; }).join('') : '0');
/** The monomials as a grid of cells, with the multiples of some of them in blue. Returns the middle of a cell. @param {any} P @param {number[][]} l @param {number} w @param {number} h @param {number} u */
const grid = (P, l, w, h, u) => { const at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-100 + u * (a + 0.5), -88 + u * (b + 0.5)]); for (const a of range(0, w - 1)) { for (const b of range(0, h - 1)) { const [x, y] = at(a, b); P.path(corners(x - u / 2, y - u / 2, u, u), { close: 1, fill: l.some((m) => divides(m, [a, b])) ? wash('blue', 12) : 'none', stroke: paint('line'), 'stroke-width': 1 }); } P.text([at(a, 0)[0], -102], String(a), { ...SMALL, 'font-size': 14 }, 0, 5); } for (const b of range(0, h - 1)) P.text([-113, at(0, b)[1]], String(b), { ...SMALL, 'font-size': 14 }, 0, 5); P.text([-100 + u * w + 12, -102], 'x', { ...SMALL, 'font-size': 15 }, 0, 5); P.text([-113, -88 + u * h + 8], 'y', { ...SMALL, 'font-size': 15 }, 0, 5); return at; };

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
  // Which monomials are smaller?
  order: {
    height: 300, last: 250,
    desc: 'A grid of monomials in two variables.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let o = 'lex'; const A = slider(fig, 'gb-a', 1, () => change()), B = slider(fig, 'gb-b', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('gb-o', () => o, (/** @type {string} */ v) => { o = v; change(); }), n = () => smaller(o, A.v, B.v);
      function draw() {
        seen1(); A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const at = grid(P, [], 7, 6, 32); for (const a of range(0, 6)) for (const b of range(0, 5)) { const c = compare(o, [a, b], [A.v, B.v]); P.dot(at(a, b), c ? 6 : 10, paint(c < 0 ? 'yellow' : c ? 'mute' : 'pink')); }
        const l = lines(fig, 312); l(48, `chosen: ${mono(A.v, B.v) || '1'}`, bold('pink')); l(82, `smaller: ${n() === Infinity ? 'infinitely many' : n()}`, bold('yellow'));
      }
      const start = () => { o = 'lex'; A.v = 1; B.v = 2; };
      const goals = fig.goals({
        state: () => [o === 'lex' ? 0 : 1, A.v, B.v],
        targets: [
          { goal: 'Look at $x$ first, and choose a monomial with exactly three smaller ones.', setup: start, check: () => (o !== 'lex' ? 'look at $x$ first.' : n() === 3 || (n() === Infinity ? 'infinitely many are smaller.' : `$${n()}$ are smaller.`)), why: '$y^3$. Smaller ones are $1,y,y^2$. But below $x$ there are all powers of $y$.' },
          { goal: 'Look at the degree first, and choose a monomial with exactly seven smaller ones.', setup: start, check: () => (o !== 'deg' ? 'look at the degree first.' : n() === 7 || `$${n()}$ are smaller.`), why: '$xy^2$: the six monomials with a degree below $3$, and $y^3$.' },
          { goal: 'Choose a monomial other than $1$ that has no smaller one.', setup: start, impossible: true, check: () => (A.v + B.v === 0 ? 'this is $1$.' : '$1$ is smaller.'), why: 'In each monomial order $1$ is the smallest monomial. This is one of the rules.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the order of the divisors matter?
  divide: {
    height: 300, last: 250,
    desc: 'A grid with the coefficients of a polynomial.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let f = 'a', g = '12'; const S = slider(fig, 'gb-s', 0, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('gb-f', () => f, (/** @type {string} */ v) => { f = v; S.v = 0; change(); }), seen2 = fig.choice('gb-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), X = () => divide('lex', DIVIDENDS[f], g === '12' ? [G1, G2] : [G2, G1]), now = () => X()[Math.min(S.v, X().length - 1)], end = () => now().p.length === 0;
      function draw() {
        seen1(); seen2(); S.show(String(S.v)); fig.clear(); frame(P, 142, 126); const at = grid(P, [[1, 1], [0, 2]], 4, 4, 46), x = now(); x.p.forEach(([a, b, c], i) => P.text(at(a, b), c > 0 ? `+${c}` : neg(c), { ...(i ? BOLD : bold('yellow')), 'text-anchor': 'middle', 'font-size': 20 }, 0, 5)); x.r.forEach(([a, b, c]) => { const q = at(a, b); ring(P, q, 17, { stroke: paint('green'), 'stroke-width': 2.4 }); P.text(q, c > 0 ? `+${c}` : neg(c), { ...bold('green'), 'text-anchor': 'middle', 'font-size': 17 }, 0, 5); });
        const l = lines(fig, 312); l(48, `step ${Math.min(S.v, X().length - 1)} of ${X().length - 1}`, START); l(70, x.by < 0 ? (S.v && x.r.length ? 'moved to the remainder' : 'start') : `divided by g${(g === '12' ? '₁₂' : '₂₁')[x.by]}`, START); l(104, `left: ${show(x.p)}`, bold('yellow')); l(126, `remainder: ${show(x.r)}`, bold('green'));
      }
      const start = () => { f = 'a'; g = '12'; S.v = 0; };
      const goals = fig.goals({
        state: () => [['a', 'b', 'c'].indexOf(f), g === '12' ? 0 : 1, S.v],
        targets: [
          { goal: 'Divide $xy^2-x$ to the end, and get the remainder $0$.', setup: start, check: () => (f !== 'b' ? 'take $xy^2-x$.' : !end() ? 'go on to the end.' : now().r.length === 0 || 'the remainder is not $0$.'), why: 'With $g_2$ first: $xy^2-x=x\\cdot g_2$. With $g_1$ first, the remainder is $-x+y$, although the polynomial is a multiple of $g_2$.' },
          { goal: 'Divide $x^2y+xy^2+y^2$ to the end, and get the remainder $2x+1$.', setup: start, check: () => (f !== 'a' ? 'take $x^2y+xy^2+y^2$.' : !end() ? 'go on to the end.' : show(now().r) === '2x + 1' || 'the remainder is different.'), why: 'With $g_2$ first. With $g_1$ first it is $x+y+1$.' },
          { goal: 'Get a remainder that contains the monomial $xy$.', setup: start, impossible: true, check: () => ('it does not contain $xy$.'), why: '$xy$ is the leading monomial of $g_1$. So this term is always divided and never moved to the remainder.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which monomials are not multiples?
  stairs: {
    height: 300, last: 250,
    desc: 'A staircase in a grid of monomials.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'gb-p', 5, () => change()), B = slider(fig, 'gb-q', 2, () => change()), C = slider(fig, 'gb-r', 2, () => change()), D = slider(fig, 'gb-t', 4, () => change()); const change = () => { goals.update(); draw(); }; const L = () => [[A.v, 0], [B.v, C.v], [0, D.v]], n = () => standard(L()), useless = () => B.v >= A.v || C.v >= D.v;
      function draw() {
        [A, B, C, D].forEach((v) => v.show(String(v.v))); fig.clear(); frame(P, 142, 126); const at = grid(P, L(), 7, 6, 32); for (const a of range(0, 6)) for (const b of range(0, 5)) if (!L().some((m) => divides(m, [a, b]))) P.dot(at(a, b), 7, paint('yellow')); L().forEach((m, i) => { ring(P, at(m[0], m[1]), 11, { stroke: paint(i === 1 && useless() ? 'pink' : 'green'), 'stroke-width': 3 }); });
        const l = lines(fig, 312); l(48, `${mono(A.v, 0)},  ${mono(B.v, C.v)},  ${mono(0, D.v)}`, bold('green')); l(82, `not multiples: ${n()}`, bold('yellow')); l(104, useless() ? 'the middle one is not needed' : 'all three are needed', START);
      }
      const start = () => { A.v = 5; B.v = 2; C.v = 2; D.v = 4; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v, D.v],
        targets: [
          { goal: 'Let exactly seven monomials be left that are not multiples, and need all three.', setup: start, check: () => (useless() ? 'the middle one is not needed.' : n() === 7 || `there are $${n()}$.`), why: 'For example $x^4,xy,y^4$: three powers of $x$, three of $y$, and $1$.' },
          { goal: 'Let exactly six be left, so that the middle one is not needed.', setup: start, check: () => (!useless() ? 'the middle one is needed.' : n() === 6 || `there are $${n()}$.`), why: '$x^3,y^2$ or $x^2,y^3$: a rectangle with $3\\times2$ cells. Or $x^6,y$ and $x,y^6$, where the grid is long enough.' },
          { goal: 'Take $x^5$ and $y^4$, and let fewer than eight be left.', setup: start, impossible: true, check: () => (A.v !== 5 || D.v !== 4 ? 'take $x^5$ and $y^4$.' : `there are $${n()}$.`), why: 'The five powers $1,\\dots,x^4$ and the four powers $1,\\dots,y^3$ are never multiples of the middle one. Together these are $8$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What appears when the leading terms cancel?
  pair: {
    height: 300, last: 250,
    desc: 'Two leading monomials and their least common multiple.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'gb-u', 2, () => change()), B = slider(fig, 'gb-v', 1, () => change()), C = slider(fig, 'gb-w', 1, () => change()), D = slider(fig, 'gb-k', 2, () => change()); const change = () => { goals.update(); draw(); }; const X = () => binomials(A.v, B.v, C.v, D.v);
      function draw() {
        [A, B, C, D].forEach((v) => v.show(String(v.v))); fig.clear(); frame(P, 142, 126); const x = X(), m = [Math.max(A.v, C.v), Math.max(B.v, D.v)], at = grid(P, [[A.v, B.v], [C.v, D.v]], 4, 4, 46), f = at(A.v, B.v), g = at(C.v, D.v), q = at(m[0], m[1]); for (const z of [f, g]) if (z[0] !== q[0] || z[1] !== q[1]) P.path([z, q], { stroke: paint('mute'), 'stroke-dasharray': '4 4', 'stroke-width': 2 }); ring(P, q, 19, { stroke: paint('pink'), 'stroke-width': 3 }); P.dot(f, 8, paint('green')); P.dot(g, f[0] === g[0] && f[1] === g[1] ? 4 : 8, paint('orange')); x.s.forEach((t) => { const z = at(t[0], t[1]); P.path(corners(z[0] - 15, z[1] - 15, 30, 30), { close: 1, fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); });
        const l = lines(fig, 312); l(48, `f = ${show(x.f)}`, bold('green')); l(70, `g = ${show(x.g)}`, bold('orange')); l(104, `S = ${show(x.s)}`, bold('yellow')); l(126, `remainder: ${show(x.r)}`, BOLD);
      }
      const start = () => { A.v = 2; B.v = 1; C.v = 1; D.v = 2; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v, D.v],
        targets: [
          { goal: 'Let $S$ be different from $0$, but its remainder $0$.', setup: start, check: () => (X().s.length === 0 ? '$S=0$.' : X().r.length === 0 || 'the remainder is not $0$.'), why: 'For example $f=x^2-1$ and $g=y-1$. Then $S=x^2-y=f-g$.' },
          { goal: 'Get the remainder $y^2-1$.', setup: start, check: () => (show(X().r) === 'y² − 1' || 'the remainder is different.'), why: 'For example $f=xy^3-1$ and $g=xy-1$: $y^2g-f=-y^2+1$. This polynomial has a new leading monomial that neither $f$ nor $g$ could show.' },
          { goal: 'Take $f$ without $y$ and $g$ without $x$, and get a remainder other than $0$.', setup: start, impossible: true, check: () => (B.v || C.v ? 'take $f$ without $y$ and $g$ without $x$.' : 'the remainder is $0$.'), why: 'If the leading monomials have no variable in common, then $S=f-g$ here, and the division gives $0$. In general this is a rule that saves much work.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is the list complete?
  grow: {
    height: 300, last: 250,
    desc: 'A staircase that grows with each new polynomial.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'two', o = 'lex'; const S = slider(fig, 'gb-z', 0, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('gb-j', () => k, (/** @type {string} */ v) => { k = v; S.v = 0; change(); }), seen2 = fig.choice('gb-h', () => o, (/** @type {string} */ v) => { o = v; change(); }), X = () => buchberger(o, SYSTEMS[k]), at = () => Math.min(S.v, X().length - 1), now = () => X()[at()], done = () => at() === X().length - 1, n = () => standard(now().map((g) => g[0]));
      function draw() {
        seen1(); seen2(); S.show(String(S.v)); fig.clear(); frame(P, 142, 126); const g = now(), pos = grid(P, g.map((q) => q[0]), 5, 5, 38); g.forEach((q, i) => { const z = pos(q[0][0], q[0][1]); P.dot(z, 11, paint(i > 1 ? 'yellow' : 'green')); P.text([z[0], z[1]], String(i + 1), { ...NUM, fill: paint('on-accent'), 'font-size': 14 }, 0, 5); });
        const l = lines(fig, 312); g.forEach((q, i) => l(44 + 22 * i, `${i + 1}:  ${show(q)}`, i > 1 ? bold('yellow') : START)); l(148, `not multiples: ${n() === Infinity ? 'infinitely many' : n()}`, BOLD); l(170, done() ? 'the list is complete' : 'a pair has a remainder', bold(done() ? 'green' : 'pink'));
      }
      const start = () => { k = 'two'; o = 'lex'; S.v = 0; };
      const goals = fig.goals({
        state: () => [['two', 'hyp', 'par'].indexOf(k), o === 'lex' ? 0 : 1, S.v],
        targets: [
          { goal: 'Take the circle and the hyperbola, look at $x$ first, and complete the list.', setup: start, check: () => (k !== 'hyp' ? 'take the circle and the hyperbola.' : o !== 'lex' ? 'look at $x$ first.' : done() || 'the list is not complete.'), why: 'Two polynomials are added. The last one is $y^4-y^2+1$ and contains only $y$.' },
          { goal: 'Take the circle and the hyperbola, look at the degree first, and complete the list.', setup: start, check: () => (k !== 'hyp' ? 'take the circle and the hyperbola.' : o !== 'deg' ? 'look at the degree first.' : done() || 'the list is not complete.'), why: 'One polynomial is enough: $y^3+x-y$. Again four monomials are not multiples.' },
          { goal: 'Find an order for the circle and the hyperbola where the complete list leaves a number of monomials other than $4$.', setup: start, impossible: true, check: () => (k !== 'hyp' ? 'take the circle and the hyperbola.' : !done() ? 'the list is not complete.' : 'there are $4$.'), why: 'This number is the dimension of the ring $\\mathbb Q[x,y]/I$. It does not depend on the order.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is the basis reduced?
  tidy: {
    height: 300, last: 250,
    desc: 'Two polynomials in two grids.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const U = slider(fig, 'gb-m', 2, () => change()), S = slider(fig, 'gb-n', 1, () => change()); const change = () => { goals.update(); draw(); }; const X = () => blown(U.v, S.v), ok = () => U.v === 1 && S.v === 0;
      function draw() {
        U.show(String(U.v)); S.show(neg(S.v)); fig.clear(); frame(P, 142, 126); X().forEach((q, i) => { const x0 = i ? 18 : -118, u = 48, cell = (/** @type {number} */ a, /** @type {number} */ b) => [x0 + u * a + 4, -56 + u * b]; for (const a of [0, 1]) for (const b of [0, 1, 2]) { const [x, y] = cell(a, b), other = i ? a > 0 : b > 1, t = q.find((z) => z[0] === a && z[1] === b); P.path(corners(x, y, u, u), { close: 1, fill: other ? wash('blue', 12) : 'none', stroke: paint('line'), 'stroke-width': 1.2 }); if (t) P.text([x + u / 2, y + u / 2], show([t]), { ...bold(t === q[0] ? 'yellow' : other ? 'pink' : 'green'), 'text-anchor': 'middle', 'font-size': 17 }, 0, 5); else if (a < 2) P.text([x + u / 2, y + u / 2], mono(a, b) || '1', { ...SMALL, 'font-size': 14 }, 0, 5); } P.text([x0 + 4 + u, -76], i ? 'g' : 'f', { ...BOLD, 'text-anchor': 'middle', 'font-size': 18 }, 0, 5); });
        const l = lines(fig, 312); l(48, `f = ${show(X()[0])}`, START); l(70, `g = ${show(X()[1])}`, START); l(104, U.v === 1 ? 'leading coefficients are 1' : 'a leading coefficient is not 1', bold(U.v === 1 ? 'green' : 'pink')); l(126, S.v === 0 ? 'no term can be divided' : 'a term of f can be divided by g', bold(S.v === 0 ? 'green' : 'pink')); l(160, ok() ? 'the reduced basis' : 'not reduced', BOLD);
      }
      const start = () => { U.v = 2; S.v = 1; };
      const goals = fig.goals({
        state: () => [U.v, S.v],
        targets: [
          { goal: 'Get the reduced basis.', setup: start, check: () => (ok() || 'it is not reduced.'), why: '$x-y$ and $y^2-1$. We divide $f$ by $g$, and then by its leading coefficient.' },
          { goal: 'Let all leading coefficients be $1$, and let $f$ contain the term $-2y^2$.', setup: start, check: () => (U.v !== 1 ? 'a leading coefficient is not $1$.' : S.v === -2 || '$f$ does not contain this term.'), why: '$\\lambda=1$ and $\\mu=-2$. This is a Gröbner basis of the same ideal too, but it is not reduced.' },
          { goal: 'Get a reduced basis with a term $y^2$ in $f$.', setup: start, impossible: true, check: () => (S.v === 0 ? 'then $f$ does not contain $y^2$.' : 'it is not reduced.'), why: '$y^2$ is the leading monomial of $g$. In a reduced basis no term of $f$ may be a multiple of it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What is left of a system without x?
  shadow: {
    height: 300, last: 250,
    desc: 'A circle, a line, and their common points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'gb-x', 1, () => change()), B = slider(fig, 'gb-y', 1, () => change()); const change = () => { goals.update(); draw(); }; const X = () => shadow(A.v, B.v);
      function draw() {
        A.show(neg(A.v)); B.show(neg(B.v)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const x = X(), k = 38, at = (/** @type {number} */ y) => /** @type {Pt} */ ([k * (A.v * y + B.v), k * y]); ring(P, [0, 0], 2 * k, { stroke: paint('blue'), 'stroke-width': 3 }); const ys = range(-310, 310).map((i) => i / 100).filter((y) => Math.abs(at(y)[0]) < 138); if (ys.length > 1) P.path([at(ys[0]), at(ys[ys.length - 1])], { stroke: paint('blue'), 'stroke-width': 3 }); for (const y of x.y) { P.path([at(y), [0, k * y]], { stroke: paint('mute'), 'stroke-dasharray': '4 4', 'stroke-width': 1.8 }); P.dot(at(y), 7, paint('yellow')); P.dot([0, k * y], 6, paint('green')); }
        const l = lines(fig, 312), e = show(poly('lex', [[0, 2, x.c[0]], [0, 1, x.c[1]], [0, 0, x.c[2]]])); l(48, `${e} = 0`, bold('green')); l(82, `real solutions y: ${x.y.length}`, START); if (x.y.length) l(104, `y = ${x.y.map((y) => dec(Math.abs(y) < 1e-9 ? 0 : y, 2)).join(' and ')}`, START);
      }
      const start = () => { A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Let the equation for $y$ have exactly one solution.', setup: start, check: () => (X().y.length === 1 || `there are $${X().y.length}$.`), why: '$x=2$ or $x=-2$: the line touches the circle, and the equation is $y^2=0$.' },
          { goal: 'Take $\\beta=3$ and a slope for which the line meets the circle.', setup: start, check: () => (B.v !== 3 ? 'take $\\beta=3$.' : X().y.length > 0 || 'there is no common point.'), why: '$\\alpha=\\pm2$ or $\\alpha=\\pm3$. For $\\alpha=\\pm1$ the solutions of the equation are not real.' },
          { goal: 'Let the line meet the circle in two points with the same $y$.', setup: start, impossible: true, check: () => ('the values of $y$ are different, or there are not two points.'), why: 'On the line, $x=\\alpha y+\\beta$ is determined by $y$. So different points have different $y$. This is why one equation for $y$ is enough here.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which equation does the curve satisfy?
  track: {
    height: 300, last: 250,
    desc: 'A curve given by powers of t.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'gb-c', 2, () => change()), B = slider(fig, 'gb-d', 1, () => change()); const change = () => { goals.update(); draw(); }; const X = () => implicit(A.v, B.v), eq = () => `${mono(X().p, 0)} − ${mono(0, X().q)}`;
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const x = X(), big = range(-150, 150).map((i) => i / 100), path = (/** @type {(t: number) => Pt} */ f, /** @type {Record<string, any>} */ st) => { const z = big.map(f).filter((q) => Math.abs(q[0]) < 136 && Math.abs(q[1]) < 121); if (z.length > 1) P.path(z, { fill: 'none', ...st }); }, at = (/** @type {number} */ u, /** @type {number} */ v) => /** @type {Pt} */ ([64 * u, 64 * v]); path((t) => at(t ** x.q, t ** x.p), { stroke: paint('mute'), 'stroke-width': 7, 'stroke-opacity': 0.5 }); path((t) => at(t ** A.v, t ** B.v), { stroke: paint('blue'), 'stroke-width': 3 }); P.dot(at(1, 1), 6, paint('yellow')); P.dot(at((-1) ** A.v, (-1) ** B.v), 6, paint('green'));
        const l = lines(fig, 312); l(48, `x = ${A.v > 1 ? `t${raise(A.v)}` : 't'},  y = ${B.v > 1 ? `t${raise(B.v)}` : 't'}`, bold('blue')); l(82, `${eq()} = 0`, BOLD); l(116, x.all ? 'all real points are reached' : 'some real points are missing', bold(x.all ? 'green' : 'pink'));
      }
      const start = () => { A.v = 2; B.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Get the equation $x^3-y^2=0$.', setup: start, check: () => (eq() === 'x³ − y²' || 'the equation is different.'), why: '$x=t^2$ and $y=t^3$: both sides are $t^6$.' },
          { goal: 'Let some real points of the equation be missing.', setup: start, check: () => (!X().all || 'all are reached.'), why: 'For example $x=t^2$ and $y=t^4$. The equation is $x^2-y=0$, but $x=t^2$ is never negative. With complex $t$ all points are reached.' },
          { goal: 'Get the equation $x^4-y^2=0$.', setup: start, impossible: true, check: () => (`the equation is $${X().p > 1 ? `x^${X().p}` : 'x'}-${X().q > 1 ? `y^${X().q}` : 'y'}=0$.`), why: '$x^4-y^2=(x^2-y)(x^2+y)$ has two parts. The image of one line has only one part, so already $x^2-y$ or $x^2+y$ must be $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
