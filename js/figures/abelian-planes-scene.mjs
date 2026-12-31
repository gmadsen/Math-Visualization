// ABOUTME: The figures of the page on abelian varieties: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/abelian-planes.mjs for the live figures.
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
/** The square of s, where the lattice is spanned by 1 and is. */
export const SQUARES = /** @type {Record<string, number>} */ ({ i: 1, r: 2, c: 2 ** (2 / 3) });
/** Is a = (x + yτ)/2 a homomorphism of the torus with τ = is? Then a and aτ are points of the lattice. @param {string} t @param {number} x @param {number} y */
export const hom = (t, x, y) => x % 2 === 0 && y % 2 === 0 && (y === 0 || t !== 'c');
/** The number of points of the kernel of this homomorphism: the square of |a|. @param {string} t @param {number} x @param {number} y */
export const degree = (t, x, y) => (x * x + y * y * SQUARES[t]) / 4;
/** The size of the term of the theta series at m, for Im τ = (a b; b d). @param {number} a @param {number} b @param {number} d @param {number} m @param {number} n */
export const term = (a, b, d, m, n) => Math.exp(-Math.PI * (a * m * m + 2 * b * m * n + d * n * n));
/** Does the series converge? @param {number} a @param {number} b @param {number} d */
export const positive = (a, b, d) => a > 1e-9 && a * d - b * b > 1e-9;
/** The number of points with nP = 0 on an elliptic curve: the two factors of the group. Kinds: 0 characteristic zero, 'o' and 's' ordinary and supersingular in characteristic 3. @param {string} k @param {number} n @returns {[number, number]} */
export const torsion = (k, n) => { let m = n, q = 1; while (k !== '0' && m % 3 === 0) { m /= 3; q *= 3; } return [k === 's' ? m : m * q, m]; };
/** The four roots of T⁴ + aT³ + bT² + qaT + q². @param {number} q @param {number} a @param {number} b @returns {Pt[]} */
export const roots = (q, a, b) => { const D = a * a - 4 * (b - 2 * q), out = /** @type {Pt[]} */ ([]); const root = (/** @type {Pt} */ z) => { const r = Math.hypot(...z), u = Math.sqrt(Math.max(0, (r + z[0]) / 2)); return /** @type {Pt} */ ([u, Math.sign(z[1] || 1) * Math.sqrt(Math.max(0, (r - z[0]) / 2))]); }; for (const e of [1, -1]) { const s = root([D, 0]), u = /** @type {Pt} */ ([(-a + e * s[0]) / 2, (e * s[1]) / 2]), w = root([u[0] ** 2 - u[1] ** 2 - 4 * q, 2 * u[0] * u[1]]); for (const k of [1, -1]) out.push([(u[0] + k * w[0]) / 2, (u[1] + k * w[1]) / 2]); } return out; };
/** Do all four roots lie on the circle with radius √q? @param {number} q @param {number} a @param {number} b */
export const onCircle = (q, a, b) => 4 * (b - 2 * q) <= a * a && a * a <= 16 * q && (b + 2 * q < 0 ? false : (b + 2 * q) ** 2 >= 4 * a * a * q);
/** Dimensions for genus or dimension g: all tori, those with a principal polarization, curves. @param {number} g */
export const dims = (g) => [g * g, (g * (g + 1)) / 2, g === 1 ? 1 : 3 * g - 3];
/** Reduction of a product of elliptic curves, one letter each: g good, m multiplicative, a additive. Gives a, t, u and the exponent of the conductor. @param {string} s */
export const reduction = (s) => { const n = (/** @type {string} */ c) => [...s].filter((x) => x === c).length; return [n('g'), n('m'), n('a'), n('m') + 2 * n('a')]; };
/** The chain P → (P − r)/2, where r has the entries 0 and 1. It stops before a point is repeated. @param {Pt} p @returns {Pt[]} */
export const descent = (p) => { const out = [p]; for (;;) { const q = out[out.length - 1], n = /** @type {Pt} */ ([Math.floor(q[0] / 2), Math.floor(q[1] / 2)]); if (n[0] === q[0] && n[1] === q[1]) return out; out.push(n); } };
/** The height of a point. @param {Pt} p */
export const height = ([x, y]) => x * x + x * y + 2 * y * y;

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // Which numbers give a map?
  maps: {
    height: 300, last: 250,
    desc: 'A lattice of points. A yellow arrow a and an orange arrow a times tau, with the parallelogram that they span.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let t = 'i', x = 2, y = 0; const change = () => { goals.update(); draw(); }, showT = fig.choice('av-t', () => t, (/** @type {string} */ v) => { t = v; change(); }), U = 28, H = () => U * Math.sqrt(SQUARES[t]), ok = () => hom(t, x, y), at = () => /** @type {Pt} */ ([(x * U) / 2, (y * H()) / 2]), im = () => /** @type {Pt} */ ([(-y * SQUARES[t] * U) / 2, (x * H()) / 2]);
      function draw() {
        showT(); fig.clear(); frame(P, 142, 126); const h = H(), a = at(), b = im(), c = paint(ok() ? 'green' : 'pink'); for (const i of range(-5, 5)) for (const j of range(-4, 4)) if (Math.abs(U * i) < 138 && Math.abs(h * j) < 122) P.dot([U * i, h * j], i || j ? 2.8 : 4.5, paint('mute')); P.path([[0, 0], a, [a[0] + b[0], a[1] + b[1]], b], { close: 1, fill: wash(ok() ? 'green' : 'pink', 26), stroke: c, 'stroke-width': 1.2 }); P.path([[0, 0], b], { stroke: paint('orange'), 'stroke-width': 2.6 }); P.dot(b, 5, paint('orange')); P.path([[0, 0], a], { stroke: paint('yellow'), 'stroke-width': 2.6 });
        P.drag('a', 'the number a', a, { step: 1, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => { const lim = (/** @type {number} */ v, /** @type {number} */ m) => Math.max(-m, Math.min(m, v)); let u = lim(x + Math.sign(d[0]), 4), v = lim(y + Math.sign(d[1]), 2); if (!u && !v) { u = Math.sign(d[0]); v = Math.sign(d[1]); } return [(u * U) / 2, (v * h) / 2]; }, say: () => `${x / 2}, ${y / 2}` }, (/** @type {Pt} */ z) => { const u = Math.round((2 * z[0]) / U) || 0, v = Math.round((2 * z[1]) / h) || 0; if (Math.abs(u) > 4 || Math.abs(v) > 2 || (!u && !v) || (u === x && v === y)) return; x = u; y = v; change(); });
        const l = lines(fig, 312), s = `${x || !y ? neg(x / 2) : ''}${y ? `${y < 0 ? ' − ' : x ? ' + ' : ''}${Math.abs(y) === 2 ? '' : '0.5'}τ` : ''}`; l(48, `a = ${s}`, bold('yellow')); l(84, ok() ? 'aΛ lies in Λ' : 'aΛ does not lie in Λ', bold(ok() ? 'green' : 'pink')); if (ok()) l(108, `kernel: ${pts(degree(t, x, y), 'point')}`, bold('green'));
      }
      const start = () => { t = 'i'; x = 2; y = 0; };
      const goals = fig.goals({
        state: () => [t.charCodeAt(0), x, y],
        targets: [
          { goal: 'Take $\\tau=i$, and find a map whose kernel has two points.', setup: start, check: () => (t !== 'i' ? 'take $\\tau=i$.' : !ok() ? '$a\\Lambda$ does not lie in $\\Lambda$.' : degree(t, x, y) === 2 || 'the kernel has another number of points.'), why: '$a=1+i$ has $|a|^2=2$. The kernel consists of $0$ and $\\frac{1+i}2$.' },
          { goal: 'Take $\\tau=i\\sqrt2$, and find a map for which $a$ is not a real number.', setup: start, check: () => (t !== 'r' ? 'take $\\tau=i\\sqrt2$.' : !y ? '$a$ is a real number.' : ok() || '$a\\Lambda$ does not lie in $\\Lambda$.'), why: '$a=\\tau$ works, because $\\tau^2=-2$ lies in $\\Lambda$. All $a$ in $\\Lambda$ work.' },
          { goal: 'Take $\\tau=i\\sqrt[3]2$, and find a map for which $a$ is not a real number.', setup: start, impossible: true, check: () => (t !== 'c' ? 'take $\\tau=i\\sqrt[3]2$.' : !y ? '$a$ is a real number.' : '$a\\Lambda$ does not lie in $\\Lambda$.'), why: 'If $a=m+n\\tau$ and $a\\tau$ lie in $\\Lambda$ and $n\\ne0$, then $\\tau$ solves a quadratic equation with whole coefficients. But $i\\sqrt[3]2$ does not solve one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does the series converge?
  theta: {
    height: 300, last: 250,
    desc: 'A grid of pairs of whole numbers. The size of each disk shows the size of a term of the theta series. Pink terms have size one or more.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'av-a', 5, () => change()), B = slider(fig, 'av-b', 6, () => change()), D = slider(fig, 'av-d', 5, () => change()); const change = () => { goals.update(); draw(); }, a = () => (A.v - 1) / 5, b = () => (B.v - 6) / 5, d = () => (D.v - 1) / 5, good = () => positive(a(), b(), d());
      function draw() {
        A.show(dec(a(), 1)); B.show(dec(b(), 1)); D.show(dec(d(), 1)); fig.clear(); frame(P, 142, 126); let top = 0; for (const m of range(-3, 3)) for (const n of range(-3, 3)) { const s = term(a(), b(), d(), m, n), o = !m && !n, big = !o && s > 1 - 1e-9; if (!o) top = Math.max(top, s); P.dot([38 * m, 35 * n], big ? 13 : 2 + 11 * Math.min(1, s), paint(o ? 'yellow' : big ? 'pink' : 'blue')); }
        const l = lines(fig, 312), e = a() * d() - b() ** 2; l(48, 'Im τ has the entries'); l(72, `${dec(a(), 1)}, ${dec(b(), 1)}, ${dec(b(), 1)}, ${dec(d(), 1)}`, BOLD); l(96, `determinant: ${dec(e + 0, 2)}`); l(132, good() ? 'the series converges' : 'the series diverges', bold(good() ? 'green' : 'pink')); l(168, `largest term: ${top > 99 ? 'above 99' : dec(top, 2)}`, bold(top > 1 - 1e-9 ? 'pink' : 'blue'));
      }
      const start = () => { A.v = 5; B.v = 6; D.v = 5; };
      const goals = fig.goals({
        state: () => [a(), b(), d()],
        targets: [
          { goal: 'Find a matrix with $a\\gt0$ and $d\\gt0$ for which the series diverges.', setup: start, check: () => (a() <= 0 || d() <= 0 ? 'choose $a$ and $d$ positive.' : !good() || 'the series converges.'), why: 'The determinant $ad-b^2$ is not positive. In some direction the terms do not become small.' },
          { goal: 'Find a matrix with $b\\ge0.8$ for which the series converges.', setup: start, check: () => (b() < 0.79 ? '$b$ is smaller.' : good() || 'the series diverges.'), why: 'We need $ad\\gt b^2$. For $b=0.8$ this means $ad\\gt0.64$.' },
          { goal: 'Find a matrix with $a\\le0$ for which the series converges.', setup: start, impossible: true, check: () => (a() > 0 ? '$a$ is positive.' : 'the series diverges.'), why: 'The terms at $(m,0)$ have the size $e^{-\\pi am^2}\\ge1$. There are infinitely many of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many points does n kill?
  kernel: {
    height: 300, last: 250,
    desc: 'A square table with n rows and n columns. The filled cells are the points with n times P equal to zero that exist.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'av-n', 1, () => change()); let k = '0'; const change = () => { goals.update(); draw(); }, n = () => S.v + 1, c = () => torsion(k, n()), all = () => c()[0] * c()[1], showK = fig.choice('av-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(n())); showK(); fig.clear(); frame(P, 142, 126); const N = n(), U = 216 / N, [p, q] = c(); for (const i of range(0, N - 1)) for (const j of range(0, N - 1)) { const on = i % (N / p) === 0 && j % (N / q) === 0, z = corners(-108 + U * i + 2, -108 + U * j + 2, U - 4, U - 4); P.path(z, { close: 1, fill: on ? paint(i || j ? 'green' : 'yellow') : 'var(--inset)', stroke: paint(on ? (i || j ? 'green' : 'yellow') : 'mute'), 'stroke-width': 1.2 }); }
        const l = lines(fig, 312); l(48, `n = ${N}`, BOLD); l(84, `points with nP = 0: ${all()}`, bold('green')); l(108, `group: ${p > 1 && q > 1 ? `ℤ/${p} × ℤ/${q}` : p > 1 ? `ℤ/${p}` : 'only 0'}`); l(144, `degree of the map: ${N * N}`, BOLD);
      }
      const start = () => { S.v = 1; k = '0'; };
      const goals = fig.goals({
        state: () => [n(), k.charCodeAt(0)],
        targets: [
          { goal: 'Find $n\\gt1$ for which only $0$ is killed.', setup: start, check: () => (n() === 1 ? 'take $n\\gt1$.' : all() === 1 || `there are $${all()}$ points.`), why: 'In characteristic $3$ there are supersingular curves. On them no point except $0$ is killed by $3$ or by $9$.' },
          { goal: 'Take characteristic $3$, and find $n\\gt1$ with $n^2$ points.', setup: start, check: () => (k === '0' ? 'take a curve in characteristic $3$.' : n() === 1 ? 'take $n\\gt1$.' : all() === n() ** 2 || `there are $${all()}$ points, but $n^2$ is $${n() ** 2}$.`), why: 'If $3$ does not divide $n$, nothing changes: there are $n^2$ points.' },
          { goal: 'Take characteristic $3$, and find nine points for $n=3$.', setup: start, impossible: true, check: () => (k === '0' ? 'take a curve in characteristic $3$.' : n() !== 3 ? 'take $n=3$.' : `there ${all() === 1 ? 'is one point' : `are $${all()}$ points`}.`), why: 'In characteristic $p$ the map $P\\mapsto pP$ still has the degree $p^2$. But its derivative is $p=0$, and so it is not separable. At most $p$ points go to $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where are the roots?
  frob: {
    height: 300, last: 250,
    desc: 'The complex plane with a circle and the four roots of a polynomial.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'av-x', 6, () => change()), B = slider(fig, 'av-y', 6, () => change()); let q = '2'; const change = () => { goals.update(); draw(); }, a = () => A.v - 6, b = () => B.v - 6, showQ = fig.choice('av-q', () => q, (/** @type {string} */ v) => { q = v; change(); }), good = () => onCircle(+q, a(), b()), N = () => 1 + a() + b() + +q * a() + (+q) ** 2;
      function draw() {
        A.show(neg(a())); B.show(neg(b())); showQ(); fig.clear(); frame(P, 142, 126); const U = 17, r = U * Math.sqrt(+q); P.path([[-138, 0], [138, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); P.path([[0, -122], [0, 122]], { stroke: paint('mute'), 'stroke-width': 1 }); P.path(range(0, 71).map((i) => /** @type {Pt} */ ([r * Math.cos((i * Math.PI) / 36), r * Math.sin((i * Math.PI) / 36)])), { close: 1, fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }); P.dot([U, 0], 3.5, paint('ink')); for (const z of roots(+q, a(), b())) P.dot([U * z[0], U * z[1]], 5, paint(good() ? 'green' : 'pink'));
        const l = lines(fig, 312); l(48, good() ? 'all roots on the circle' : 'not all on the circle', bold(good() ? 'green' : 'pink')); l(84, `P(1) = ${neg(N())}`, BOLD); if (good()) l(108, `points of the surface: ${N()}`, bold('green'));
      }
      const start = () => { q = '2'; A.v = 6; B.v = 6; };
      const goals = fig.goals({
        state: () => [+q, a(), b()],
        targets: [
          { goal: 'Find a polynomial that no abelian surface can have.', setup: start, check: () => (!good() || 'all roots lie on the circle.'), why: 'The roots must lie on the circle with radius $\\sqrt q$.' },
          { goal: 'Take $q=2$, and find a polynomial of a surface with only one point.', setup: start, check: () => (q !== '2' ? 'take $q=2$.' : !good() ? 'the roots do not lie on the circle.' : N() === 1 || `$P(1)$ is $${N()}$.`), why: 'For example, $a=-4$ and $b=8$. Then $P=(T^2-2T+2)^2$, and the surface can be $E\\times E$ for an elliptic curve $E$ whose only point over $\\mathbb F_2$ is $0$.' },
          { goal: 'Find a polynomial with all roots on the circle and $P(1)=0$.', setup: start, impossible: true, check: () => (!good() ? 'the roots do not lie on the circle.' : `$P(1)$ is $${N()}$.`), why: 'The number $1$ does not lie on the circle, so it is not a root. This fits: an abelian variety always has the point $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large are the three families?
  dims: {
    height: 300, last: 250,
    desc: 'Three bars: the dimension of all tori, of the principally polarized abelian varieties and of the curves.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'av-g', 0, () => change()); const change = () => { goals.update(); draw(); }, g = () => S.v + 1, d = () => dims(g());
      function draw() {
        S.show(String(g())); fig.clear(); frame(P, 142, 126); P.path([[-130, -98], [130, -98]], { stroke: paint('mute'), 'stroke-width': 1.4 }); d().forEach((n, i) => { const c = ['mute', 'blue', 'green'][i], x = -118 + 84 * i; P.path(corners(x, -98, 68, 5.4 * n), { close: 1, fill: paint(c), stroke: paint(c), 'stroke-width': 1 }); P.text([x + 34, -90 + 5.4 * n], String(n), { ...SMALL, 'text-anchor': 'middle' }, 0, 0); P.text([x + 34, -114], ['tori', 'polarized', 'curves'][i], { ...SMALL, 'text-anchor': 'middle' }, 0, 4); });
        const l = lines(fig, 312), [t, p, c] = d(); l(48, `g = ${g()}`, BOLD); l(84, `all tori: ${t}`); l(108, `polarized: ${p}`, bold('blue')); l(132, `curves: ${c}`, bold('green')); l(168, `polarized − curves: ${p - c}`);
      }
      const start = () => { S.v = 0; };
      const goals = fig.goals({
        state: () => [g()],
        targets: [
          { goal: 'Find the first $g$ for which most polarized varieties do not come from a curve.', setup: start, check: () => (g() > 4 ? 'there is a smaller one.' : d()[1] > d()[2] || 'the two numbers are equal.'), why: 'For $g=4$ the numbers are $10$ and $9$.' },
          { goal: 'Find $g\\gt1$ for which the two numbers are equal.', setup: start, check: () => (g() === 1 ? 'take $g\\gt1$.' : d()[1] === d()[2] || `they differ by $${d()[1] - d()[2]}$.`), why: 'This happens for $g=2$ and $g=3$. Almost every polarized variety of these dimensions comes from a curve.' },
          { goal: 'Find $g$ with more parameters for curves than for polarized varieties.', setup: start, impossible: true, check: () => (d()[1] === d()[2] ? 'the two numbers are equal.' : 'curves have fewer parameters.'), why: '$\\frac{g(g+1)}2-(3g-3)=\\frac{(g-2)(g-3)}2$ is never negative for whole $g$. The theorem of Torelli below gives a deeper reason: the variety determines the curve.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What happens modulo p?
  reduct: {
    height: 300, last: 250,
    desc: 'Three elliptic curves, each with two cells for the Tate module. Green cells are fixed by inertia.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let s = 'ggg'; const change = () => { goals.update(); draw(); }, r = () => reduction(s), WORDS = /** @type {Record<string, string>} */ ({ g: 'good', m: 'node', a: 'cusp' });
      function draw() {
        fig.clear(); frame(P, 142, 126); [...s].forEach((c, i) => { const y = 34 - 76 * i + 12, z = corners(-130, y, 260, 62); P.path(z, { close: 1, fill: 'var(--inset)', stroke: paint('mute'), 'stroke-width': 1.3 }); P.text([-116, y + 31], `E${'₁₂₃'[i]}: ${WORDS[c]}`, { ...SMALL, 'text-anchor': 'start' }, 0, 5); [0, 1].forEach((n) => { const on = c === 'g' || (c === 'm' && !n), w = corners(20 + 52 * n, y + 10, 42, 42); P.path(w, { close: 1, fill: paint(on ? 'green' : 'pink'), stroke: paint(on ? 'green' : 'pink'), 'stroke-width': 1 }); }); P.tap(`e${i + 1}`, `curve ${i + 1}: ${WORDS[c]}`, false, z, () => { s = s.slice(0, i) + 'gmag'['gma'.indexOf(c) + 1] + s.slice(i + 1); change(); }); });
        const l = lines(fig, 312), [a, t, u, f] = r(); l(48, `abelian part: ${a}`, bold(a ? 'green' : 'mute')); l(72, `torus: ${t}`, bold(t ? 'yellow' : 'mute')); l(96, `unipotent part: ${u}`, bold(u ? 'pink' : 'mute')); l(132, `fixed by inertia: ${2 * a + t} of 6`); l(156, `conductor exponent: ${f}`, BOLD); l(192, a === 3 ? 'good reduction' : u ? 'not semistable' : 'semistable', bold(a === 3 ? 'green' : u ? 'pink' : 'yellow'));
      }
      const start = () => { s = 'ggg'; };
      const goals = fig.goals({
        state: () => [...s].map((c) => c.charCodeAt(0)),
        targets: [
          { goal: 'Find a semistable reduction with the conductor exponent $3$.', setup: start, check: () => (r()[2] ? 'it is not semistable.' : r()[3] === 3 || `the exponent is $${r()[3]}$.`), why: 'All three curves get a node. The torus has dimension $3$.' },
          { goal: 'Find a reduction with the conductor exponent $2$ that is not semistable.', setup: start, check: () => (!r()[2] ? 'it is semistable.' : r()[3] === 2 || `the exponent is $${r()[3]}$.`), why: 'One curve has a cusp and the other two are good. A cusp counts twice, because inertia fixes nothing there.' },
          { goal: 'Find a reduction that is not good, but with all six cells fixed.', setup: start, impossible: true, check: () => (!r()[3] ? 'the reduction is good.' : `inertia fixes $${2 * r()[0] + r()[1]}$ of $6$.`), why: 'This is the criterion of Néron, Ogg and Shafarevich: if inertia fixes everything, then the reduction is good.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far down does it go?
  descent: {
    height: 300, last: 250,
    desc: 'A lattice of points with ellipses of equal height and a chain of points that goes towards the middle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = /** @type {Pt} */ ([5, 3]); const change = () => { goals.update(); draw(); }, U = 15, X = (/** @type {Pt} */ q) => /** @type {Pt} */ ([U * q[0], U * q[1]]), L = () => descent(p), end = () => L()[L().length - 1];
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const h of [4, 16, 64]) { const k = range(0, 71).map((i) => { const c = Math.cos((i * Math.PI) / 36), s = Math.sin((i * Math.PI) / 36), r = Math.sqrt(h / height([c, s])); return X([r * c, r * s]); }); P.path(k, { close: 1, fill: 'none', stroke: paint('blue'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); } for (const i of range(-9, 9)) for (const j of range(-8, 8)) P.dot(X([i, j]), i || j ? 1.8 : 4, paint('mute')); const c = L(); P.path(c.map(X), { fill: 'none', stroke: paint('orange'), 'stroke-width': 2 }); c.slice(1).forEach((q, i) => P.dot(X(q), 5, paint(i === c.length - 2 ? 'green' : 'orange')));
        P.drag('p', 'the point P', X(p), { step: 1, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => X([Math.max(-8, Math.min(8, p[0] + Math.sign(d[0]))), Math.max(-7, Math.min(7, p[1] + Math.sign(d[1])))]), say: () => `${p[0]}, ${p[1]}` }, (/** @type {Pt} */ z) => { const q = /** @type {Pt} */ ([Math.round(z[0] / U) || 0, Math.round(z[1] / U) || 0]); if (Math.abs(q[0]) > 8 || Math.abs(q[1]) > 7 || (q[0] === p[0] && q[1] === p[1])) return; p = q; change(); });
        const l = lines(fig, 312); c.forEach((q, i) => l(48 + 24 * i, `(${neg(q[0])}, ${neg(q[1])}), height ${height(q)}`, i ? (i === c.length - 1 ? bold('green') : bold('orange')) : bold('yellow'))); l(180, `steps: ${c.length - 1}`, BOLD);
      }
      const start = () => { p = [5, 3]; };
      const goals = fig.goals({
        state: () => [...p],
        targets: [
          { goal: 'Find a start with four steps.', setup: start, check: () => (L().length === 5 || (L().length === 2 ? 'there is one step.' : `there are $${L().length - 1}$ steps.`)), why: 'A coordinate must be $8$. Each step halves the coordinates, and so it divides the height by about $4$.' },
          { goal: 'Find a chain with at least two steps that ends at $(-1,-1)$.', setup: start, check: () => (L().length < 3 ? 'the chain is too short.' : (end()[0] === -1 && end()[1] === -1) || `it ends at $(${end()[0]},${end()[1]})$.`), why: 'Both coordinates must be negative. $(-1,-1)=2\\cdot(-1,-1)+(1,1)$, so the chain stays there.' },
          { goal: 'Find a chain that does not end at one of the four points $(0,0)$, $(-1,0)$, $(0,-1)$, $(-1,-1)$.', setup: start, impossible: true, check: () => `it ends at $(${end()[0]},${end()[1]})$.`, why: 'As long as the height is large, it becomes smaller. So each chain reaches a finite set. Here the set consists of these four points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
