// ABOUTME: The figures of the page on Brill–Noether theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/series-planes.mjs for the live figures.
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
/** Points of a hyperelliptic curve have numbers n, and n and −n lie above each other; 0 is a branch point. The dimension r(D) of a divisor of degree at most g is the number of pairs that one can form. @param {number[]} D */
export const dimension = (D) => { const left = [...D]; let r = 0; while (left.length) { const n = left.shift(), i = left.indexOf(n ? -n : 0); if (i >= 0) { left.splice(i, 1); r += 1; } } return r; };
/** The mirror K − D of a divisor with the degree d and the dimension r on a curve of genus g. @param {number} g @param {number} d @param {number} r */
export const mirror = (g, d, r) => [2 * g - 2 - d, r - d + g - 1];
/** What the theorems of Riemann–Roch and Clifford say about the pair (d, r), for 0 ≤ d ≤ 2g − 2. @param {number} g @param {number} d @param {number} r */
export const place = (g, d, r) => (r < d - g ? 'low' : 2 * r > d ? 'high' : 'ok');
/** The Brill–Noether number, and the sides of its rectangle. @param {number} g @param {number} r @param {number} d */
export const rho = (g, r, d) => ({ rows: r + 1, columns: Math.max(0, g - d + r), rho: g - (r + 1) * (g - d + r) });
/** The rank of the matrix (s, t; t + c, s + e). @param {number} s @param {number} t @param {number} c @param {number} e */
export const rank = (s, t, c, e) => (s * (s + e) !== t * (t + c) ? 2 : s || t || t + c || s + e ? 1 : 0);
/** Hook lengths of a rectangle, and the number of ways to fill it with 1, 2, 3, … so that rows and columns increase. @param {number} a @param {number} b */
export const hooks = (a, b) => range(1, a).map((i) => range(1, b).map((j) => a - i + b - j + 1));
export const count = (/** @type {number} */ a, /** @type {number} */ b) => { const h = hooks(a, b).flat(); let n = 1; h.forEach((x, i) => { n = (n * (i + 1)) / x; }); return Math.round(n); };
/** On a hyperelliptic curve of genus g, take r times the pair: products of 1, x, …, x^r with 1, x, …, x^(g − 1 − r). @param {number} g @param {number} r */
export const petri = (g, r) => { const all = range(0, r).flatMap((i) => range(0, g - 1 - r).map((j) => i + j)); return { products: all.length, different: new Set(all).size, kernel: all.length - new Set(all).size }; };
/** Curves of genus g with a map of degree k to the line: the number of parameters, and the one of all curves. @param {number} g @param {number} k */
export const family = (g, k) => ({ all: 3 * g - 3, maps: 2 * g + 2 * k - 5, curves: Math.min(3 * g - 3, 2 * g + 2 * k - 5) });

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
  // Can the points move together?
  pairs: {
    height: 300, last: 250,
    desc: 'A curve that is symmetric to the horizontal axis, with three points on it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'cz-a', 1, () => change()), B = slider(fig, 'cz-b', 3, () => change()), C = slider(fig, 'cz-c', -4, () => change()); const change = () => { goals.update(); draw(); }; const D = () => [A.v, B.v, C.v], r = () => dimension(D());
      function draw() {
        [A, B, C].forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); P.path([[-138, 0], [138, 0]], { stroke: paint('line') }); const at = (/** @type {number} */ v) => /** @type {Pt} */ ([-112 + 54 * Math.abs(v), Math.sign(v) * (46 * Math.sqrt(Math.abs(v)))]); P.path(range(-46, 46).map((i) => at(Math.sign(i) * (i / 21.5) ** 2)).filter(([x]) => x < 138), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 }); const d = D(), left = [...d]; while (left.length) { const n = left.shift() || 0, i = left.indexOf(n ? -n : 0); if (i >= 0) { left.splice(i, 1); const p = at(n), q = at(n ? -n : 0); P.path(n ? [p, q] : [[p[0], -26], [p[0], 26]], { stroke: paint('green'), 'stroke-width': 4 }); } } const seen = /** @type {Record<string, number>} */ ({}); d.forEach((v) => { seen[v] = (seen[v] || 0) + 1; }); for (const k of Object.keys(seen)) { const p = at(+k); P.dot(p, 9, paint('yellow')); if (seen[k] > 1) P.text([p[0] + (+k ? 0 : -18), p[1] + (+k > 0 ? 20 : +k ? -20 : 0)], `${seen[k]}×`, { ...bold('yellow'), 'font-size': 15 }, 0, 5); }
        const l = lines(fig, 312); l(48, `pairs: ${r()}`, bold('green')); l(82, r() ? 'D can move: r(D) = 1' : 'D cannot move: r(D) = 0', BOLD);
      }
      const start = () => { A.v = 1; B.v = 3; C.v = -4; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Choose three different points with $r(D)=1$.', setup: start, check: () => (new Set(D()).size < 3 ? 'two of the points are equal.' : r() === 1 || 'no two points lie above each other.'), why: 'Two points above each other have the same $x$. They move together with $x$, and the third point stays.' },
          { goal: 'Get $r(D)=1$ with one point that counts at least twice.', setup: start, check: () => (new Set(D()).size === 3 ? 'the three points are different.' : r() === 1 || 'there is no pair.'), why: 'For example the point $0$ twice. There the curve meets the axis, and the point is its own partner.' },
          { goal: 'Get $r(D)=2$ with three points.', setup: start, impossible: true, check: () => (r() ? 'there is only one pair.' : 'there is no pair.'), why: 'Two pairs need four points. In general $r(D)$ is at most half of the degree, if the degree is at most $2g$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which pairs of degree and dimension are allowed?
  mirror: {
    height: 300, last: 250,
    desc: 'A plane with the degree to the right and the dimension upwards.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const G = slider(fig, 'cz-g', 5, () => change()), D = slider(fig, 'cz-d', 3, () => change()), R = slider(fig, 'cz-r', 0, () => change()); const change = () => { goals.update(); draw(); }; const M = () => mirror(G.v, D.v, R.v), at = () => (D.v > 2 * G.v - 2 ? 'big' : place(G.v, D.v, R.v)), same = () => M()[0] === D.v && M()[1] === R.v;
      function draw() {
        [G, D, R].forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const g = G.v, u = 19, X = (/** @type {number} */ d) => -104 + u * d, Y = (/** @type {number} */ r) => -62 + 30 * r, k = 2 * g - 2; P.path([[X(0), Y(0)], [X(k), Y(k / 2)], [X(g), Y(0)]].map((p) => /** @type {Pt} */ (p)), { close: 1, fill: wash('blue', 30), stroke: paint('blue'), 'stroke-width': 2 }); P.path([[X(0) - 20, Y(0)], [138, Y(0)]], { stroke: paint('mute') }); P.path([[X(0), Y(-1) - 8], [X(0), 120]], { stroke: paint('mute') }); for (const d of range(0, 12)) if (d % 2 === 0) P.text([X(d), -112], String(d), { ...SMALL, 'font-size': 14 }, 0, 5); for (const r of range(-1, 5)) P.text([-126, Y(r)], neg(r), { ...SMALL, 'font-size': 14 }, 0, 5); for (const d of range(0, 12)) for (const r of range(-1, 5)) P.dot([X(d), Y(r)], 2.2, paint('mute')); const m = M(), ok = at() === 'ok'; if (D.v <= k && m[1] >= -1 && m[1] <= 5) { P.path([[X(D.v), Y(R.v)], [X(m[0]), Y(m[1])]], { stroke: paint('mute'), 'stroke-dasharray': '5 4', 'stroke-width': 1.8 }); ring(P, [X(m[0]), Y(m[1])], 12, { stroke: paint('yellow'), 'stroke-width': 3 }); } P.dot([X(D.v), Y(R.v)], 7.5, paint(ok ? 'green' : 'pink'));
        const l = lines(fig, 312), a = at(); l(48, `D: degree ${D.v}, r = ${R.v}`, bold(ok ? 'green' : 'pink')); l(70, `K − D: degree ${neg(m[0])}, r = ${neg(m[1])}`, bold('yellow')); l(104, a === 'big' ? 'd is larger than 2g − 2' : a === 'low' ? 'below the line r = d − g' : a === 'high' ? 'above the line r = d/2' : 'between the two lines', BOLD);
      }
      const start = () => { G.v = 5; D.v = 3; R.v = 0; };
      const goals = fig.goals({
        state: () => [G.v, D.v, R.v],
        targets: [
          { goal: 'Take $g=5$, and find an allowed $D$ with $r\\ge1$ that lies on its own mirror.', setup: start, check: () => (G.v !== 5 ? 'take $g=5$.' : at() !== 'ok' ? 'this pair is not allowed.' : R.v < 1 ? 'take $r\\ge1$.' : same() || 'the mirror lies elsewhere.'), why: 'The degree is $g-1=4$, with $r=1$ or $r=2$. Then $D$ and $K-D$ have the same degree and the same dimension.' },
          { goal: 'Find an allowed $D$ with $r=3$ whose mirror has $r=0$.', setup: start, check: () => (at() !== 'ok' ? 'this pair is not allowed.' : R.v !== 3 ? 'take $r=3$.' : M()[1] === 0 || `the mirror has $r=${M()[1]}$.`), why: 'For example $g=5$ and $d=7$: then $K-D$ has the degree $1$. In general $d=g+2$.' },
          { goal: 'Take $g=6$ and $d=6$, and find an allowed $D$ with $r\\ge4$.', setup: start, impossible: true, check: () => (G.v !== 6 ? 'take $g=6$.' : D.v !== 6 ? 'take $d=6$.' : R.v < 4 ? 'take $r\\ge4$.' : 'this pair is not allowed.'), why: 'The theorem of Clifford says $r\\le\\frac d2=3$ in this range.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is the genus large enough for the rectangle?
  boxes: {
    height: 300, last: 250,
    desc: 'A rectangle of cells, filled from the left and below as far as the genus reaches.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const G = slider(fig, 'cz-h', 5, () => change()), R = slider(fig, 'cz-s', 2, () => change()), D = slider(fig, 'cz-e', 5, () => change()); const change = () => { goals.update(); draw(); }; const X = () => rho(G.v, R.v, D.v);
      function draw() {
        G.show(String(G.v)); R.show(String(R.v)); D.show(String(D.v)); fig.clear(); frame(P, 142, 126); const x = X(), g = G.v, c = x.columns, n = c * x.rows, u = Math.min(34, 250 / Math.max(1, c), 168 / x.rows); let k = 0; for (const j of range(0, c - 1)) for (const i of range(0, x.rows - 1)) { k += 1; const on = k <= g; P.path(corners((j - c / 2) * u, 112 - x.rows * u + i * u, u - 2, u - 2), { close: 1, fill: on ? wash('blue', 45) : 'none', stroke: paint(on ? 'blue' : 'pink'), 'stroke-width': 1.8 }); } const more = Math.max(0, g - n); for (const i of range(0, more - 1)) P.dot([(i - (more - 1) / 2) * 20, -92], 7, paint('yellow'));
        const l = lines(fig, 312), p = x.rho; l(48, `rows r + 1: ${x.rows}`, START); const b = g - D.v + R.v; l(70, `columns g − d + r: ${neg(b)}`, START); l(104, b < 0 ? 'negative: no rectangle' : `ρ = ${g} − ${n} = ${neg(p)}`, b < 0 ? START : bold(p < 0 ? 'pink' : p ? 'yellow' : 'green')); l(138, c === 0 ? 'every L of this degree works' : p < 0 ? 'not on a general curve' : 'on every curve', BOLD);
      }
      const start = () => { G.v = 5; R.v = 2; D.v = 5; };
      const goals = fig.goals({
        state: () => [G.v, R.v, D.v],
        targets: [
          { goal: 'Take $g=6$ and $r=1$, and get $\\rho=0$.', setup: start, check: () => (G.v !== 6 ? 'take $g=6$.' : R.v !== 1 ? 'take $r=1$.' : X().rho === 0 || `$\\rho=${X().rho}$.`), why: '$d=4$: the rectangle has $2\\times3$ cells. So each curve of genus $6$ has a map of degree at most $4$ to the line.' },
          { goal: 'Take $r=2$ and a genus of at least $7$, and get $\\rho=0$.', setup: start, check: () => (R.v !== 2 ? 'take $r=2$.' : G.v < 7 ? 'take a larger genus.' : X().rho === 0 || `$\\rho=${X().rho}$.`), why: '$g=9$ and $d=8$ with $3\\times3$ cells, or $g=12$ and $d=10$.' },
          { goal: 'Take $r=1$, $d=2$ and $g\\ge3$, and get $\\rho\\ge0$.', setup: start, impossible: true, check: () => (R.v !== 1 ? 'take $r=1$.' : D.v !== 2 ? 'take $d=2$.' : G.v < 3 ? 'take $g\\ge3$.' : `$\\rho=${X().rho}$.`), why: 'The rectangle has $2(g-1)$ cells, and $g-2(g-1)=2-g$. A general curve of genus $3$ or more is not hyperelliptic.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where does a matrix lose rank?
  rank: {
    height: 300, last: 250,
    desc: 'A plane with a curve where a determinant is zero.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'cz-m', 2, () => change()), T = slider(fig, 'cz-n', 1, () => change()), C = slider(fig, 'cz-i', 1, () => change()), E = slider(fig, 'cz-j', 2, () => change()); const change = () => { goals.update(); draw(); }; const k = () => rank(S.v, T.v, C.v, E.v);
      function draw() {
        [S, T, C, E].forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const u = 36, f = (/** @type {number} */ s, /** @type {number} */ t) => s * (s + E.v) - t * (t + C.v), K = (E.v * E.v - C.v * C.v) / 4, a = -E.v / 2, b = -C.v / 2, draw1 = (/** @type {Pt[]} */ q) => { const p = q.filter(([x, y]) => Math.abs(x) <= 136 && Math.abs(y) <= 121); if (p.length > 1) P.path(p, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 }); }; if (Math.abs(K) < 1e-9) for (const e of [1, -1]) draw1(range(-700, 700).map((i) => /** @type {Pt} */ ([u * (a + i / 100), u * (b + (e * i) / 100)]))); else for (const e of [1, -1]) draw1(range(-260, 260).map((i) => { const w = i / 100, p = e * Math.sqrt(Math.abs(K)) * Math.cosh(w), q = Math.sqrt(Math.abs(K)) * Math.sinh(w); return /** @type {Pt} */ (K > 0 ? [u * (a + p), u * (b + q)] : [u * (a + q), u * (b + p)]); })); for (const s of range(-3, 3)) for (const t of range(-3, 3)) P.dot([u * s, u * t], f(s, t) ? 2 : 4, paint(f(s, t) ? 'mute' : 'blue')); P.dot([u * S.v, u * T.v], 9, paint(k() === 2 ? 'yellow' : k() === 1 ? 'green' : 'pink'));
        const l = lines(fig, 312), c = k() === 2 ? 'yellow' : k() === 1 ? 'green' : 'pink'; l(48, `first row: ${neg(S.v)}, ${neg(T.v)}`, START); l(70, `second row: ${neg(T.v + C.v)}, ${neg(S.v + E.v)}`, START); l(104, `rank: ${k()}`, bold(c)); l(126, `solutions: dimension ${2 - k()}`, BOLD);
      }
      const start = () => { S.v = 2; T.v = 1; C.v = 1; E.v = 2; };
      const goals = fig.goals({
        state: () => [S.v, T.v, C.v, E.v],
        targets: [
          { goal: 'Find a matrix of rank $1$ with $c\\ne e$.', setup: start, check: () => (C.v === E.v ? 'take $c\\ne e$.' : k() === 1 || `the rank is $${k()}$.`), why: 'For example $s=t=0$: the first row is $0$. The matrices of rank $1$ form a curve, so one condition makes the dimension smaller by one.' },
          { goal: 'Get the rank $0$.', setup: start, check: () => (k() === 0 || `the rank is $${k()}$.`), why: 'All four numbers must be $0$: $s=t=0$ and $c=e=0$. Four conditions are too many for the two numbers $s$ and $t$. So this happens only for a special choice of $c$ and $e$.' },
          { goal: 'Take $c=1$, and get the rank $0$.', setup: start, impossible: true, check: () => (C.v !== 1 ? 'take $c=1$.' : `the rank is $${k()}$.`), why: 'Then $t$ and $t+1$ are not both $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many maps are there?
  hooks: {
    height: 300, last: 250,
    desc: 'A rectangle with a number in each cell.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let a = 2; const B = slider(fig, 'cz-k', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cz-o', () => String(a), (/** @type {string} */ v) => { a = +v; change(); }), N = () => count(a, B.v);
      function draw() {
        seen1(); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const b = B.v, u = 44, h = hooks(a, b); h.forEach((row, i) => row.forEach((v, j) => { const x = (j - b / 2) * u, y = ((a - 2 * i) * u) / 2 - u; P.path(corners(x, y, u - 2, u - 2), { close: 1, fill: wash('blue', 30), stroke: paint('blue'), 'stroke-width': 1.8 }); P.text([x + u / 2 - 1, y + u / 2 - 1], String(v), { ...NUM, 'font-size': 18 }, 0, 5); }));
        const l = lines(fig, 312), g = a * b, r = a - 1; l(48, `g = ${g}, r = ${r}, d = ${g - b + r}`, START); l(82, `number: ${big(N())}`, bold('yellow'));
      }
      const start = () => { a = 2; B.v = 1; };
      const goals = fig.goals({
        state: () => [a, B.v],
        targets: [
          { goal: 'Get the number $42$.', setup: start, check: () => (N() === 42 || `the number is $${big(N()).replace(' ', '\\,')}$.`), why: '$2\\times5$ cells or $3\\times3$ cells: $g=10$ with maps of degree $6$ to the line, or $g=9$ with maps of degree $8$ to the plane.' },
          { goal: 'Take $3$ rows, and get exactly $5$.', setup: start, check: () => (a !== 3 ? 'take $3$ rows.' : N() === 5 || `the number is $${big(N()).replace(' ', '\\,')}$.`), why: '$3\\times2$ cells, so $g=6$, $r=2$ and $d=6$. The rectangle $2\\times3$ gives $5$ too: the two kinds belong to $L$ and $K-L$.' },
          { goal: 'Get the number $1$ with at least two columns.', setup: start, impossible: true, check: () => (B.v < 2 ? 'take more columns.' : `the number is $${big(N()).replace(' ', '\\,')}$.`), why: 'With at least two rows and two columns, the number $2$ can stand beside $1$ or below it. So there are at least two ways.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which products are equal?
  products: {
    height: 300, last: 250,
    desc: 'A table of products of powers of x.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const G = slider(fig, 'cz-p', 4, () => change()), R = slider(fig, 'cz-q', 2, () => change()); const change = () => { goals.update(); draw(); }; const r = () => Math.min(R.v, G.v - 1), X = () => petri(G.v, r());
      function draw() {
        const g = G.v, s = r(); G.show(String(g)); R.show(R.v === s ? String(s) : `${R.v}, too large`); fig.clear(); frame(P, 142, 126); const a = s + 1, b = g - s, u = Math.min(40, 200 / b, 186 / a), C = ['blue', 'yellow', 'green', 'pink'], name = (/** @type {number} */ n) => (n === 0 ? '1' : n === 1 ? 'x' : `x${sup(n)}`), x0 = (-b * u) / 2 + 14, y0 = (a * u) / 2 - 14; for (const j of range(0, b - 1)) P.text([x0 + (j + 0.5) * u - 5, y0 + 13], name(j), { ...START, 'font-size': 15 }, 0, 5); for (const i of range(0, a - 1)) { P.text([x0 - 24, y0 - (i + 0.5) * u], name(i), { ...START, 'font-size': 15 }, 0, 5); for (const j of range(0, b - 1)) { const c = C[(i + j) % 4]; P.path(corners(x0 + j * u, y0 - (i + 1) * u, u - 2, u - 2), { close: 1, fill: wash(c, 35), stroke: paint(c), 'stroke-width': 1.5 }); P.text([x0 + (j + 0.5) * u - 1, y0 - (i + 0.5) * u - 1], name(i + j), { ...NUM, 'font-size': Math.min(16, 0.5 * u) }, 0, 5); } }
        const l = lines(fig, 312), x = X(); l(48, `products: ${x.products}`, START); l(70, `different ones: ${x.different}`, START); l(104, `kernel: dimension ${x.kernel}`, bold(x.kernel ? 'pink' : 'green'));
      }
      const start = () => { G.v = 4; R.v = 2; };
      const goals = fig.goals({
        state: () => [G.v, R.v],
        targets: [
          { goal: 'Get a kernel of dimension exactly $1$.', setup: start, check: () => (X().kernel === 1 || `the dimension is $${X().kernel}$.`), why: '$g=3$ and $r=1$: the products $1\\cdot x$ and $x\\cdot1$ are equal.' },
          { goal: 'Get a kernel of dimension $4$.', setup: start, check: () => (X().kernel === 4 || `the dimension is $${X().kernel}$.`), why: '$g=5$ and $r=2$, or $g=6$ and $r=1$ or $r=4$. In general the dimension is $r(g-1-r)$.' },
          { goal: 'Take $1\\le r\\le g-2$, and get the kernel $0$.', setup: start, impossible: true, check: () => (R.v < 1 || R.v > G.v - 2 ? 'take $1\\le r\\le g-2$.' : `the kernel has the dimension $${X().kernel}$.`), why: 'Then both lists contain $1$ and $x$. So $x$ appears twice in the table.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How special are curves with a map of low degree?
  family: {
    height: 300, last: 250,
    desc: 'Two bars for numbers of parameters.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const G = slider(fig, 'cz-t', 5, () => change()), K = slider(fig, 'cz-u', 5, () => change()); const change = () => { goals.update(); draw(); }; const X = () => family(G.v, K.v), gap = () => X().all - X().maps;
      function draw() {
        G.show(String(G.v)); K.show(String(K.v)); fig.clear(); frame(P, 142, 126); const x = X(), u = 7.2, n = (/** @type {number} */ v) => Math.max(1.5, v * u), c = gap() > 0 ? 'pink' : 'green'; P.path([[-126, -92], [126, -92]], { stroke: paint('mute') }); P.path(corners(-90, -92, 60, n(x.all)), { close: 1, fill: wash('blue', 40), stroke: paint('blue'), 'stroke-width': 1.8 }); P.path(corners(30, -92, 60, n(x.maps)), { close: 1, fill: wash(c, 40), stroke: paint(c), 'stroke-width': 1.8 }); P.text([-84, -110], 'curves', { ...START, 'font-size': 15 }, 0, 5); P.text([44, -110], 'maps', { ...START, 'font-size': 15 }, 0, 5);
        const l = lines(fig, 312), d = gap(); l(48, `all curves: ${x.all}`, bold('blue')); l(70, `maps of degree k: ${x.maps}`, bold(c)); l(104, d > 0 ? `codimension ${d}` : d ? `a family of dimension ${-d}` : 'finitely many maps', BOLD); l(126, d > 0 ? 'only special curves' : 'on a general curve', START);
      }
      const start = () => { G.v = 5; K.v = 5; };
      const goals = fig.goals({
        state: () => [G.v, K.v],
        targets: [
          { goal: 'Let the curves with such a map have codimension $1$, with a genus of at least $7$.', setup: start, check: () => (G.v < 7 ? 'take a larger genus.' : gap() === 1 || (gap() > 1 ? `the codimension is $${gap()}$.` : 'all general curves have such maps.')), why: 'For example $g=7$ and $k=4$. In general $g=2k-1$.' },
          { goal: 'Let a general curve of genus $8$ have only finitely many such maps.', setup: start, check: () => (G.v !== 8 ? 'take $g=8$.' : gap() === 0 || (gap() > 0 ? 'a general curve has no such map.' : 'there are infinitely many.')), why: '$k=5$. Section 5 says that there are $14$ of them.' },
          { goal: 'Find a degree $k\\le4$ that is enough for a general curve of genus $7$.', setup: start, impossible: true, check: () => (G.v !== 7 ? 'take $g=7$.' : K.v > 4 ? 'take $k\\le4$.' : 'it is enough only for special curves.'), why: 'There are $18$ parameters for the curves, but at most $17$ for the maps of degree $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
