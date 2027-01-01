// ABOUTME: The figures of the page on several complex variables: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/domain-planes.mjs for the live figures.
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
/** The slice of a domain in the disk of all z₂: the numbers |z₂| from the first value up to 1. k = 's' is the bidisk without the closed small bidisk of radius r, k = 'r' is the disk times the ring |z₂| > r. @param {string} k @param {number} x  |z₁| @param {number} r */
export const slice = (k, x, r) => (k === 'r' || x <= r + 1e-9 ? r : 0);
/** The Levi form A|a|² + 2C ab + B|b|² in the real direction with the angle t. @param {number} A @param {number} B @param {number} C @param {number} t */
export const levi = (A, B, C, t) => A * Math.cos(t) ** 2 + 2 * C * Math.cos(t) * Math.sin(t) + B * Math.sin(t) ** 2;
/** The smaller eigenvalue of the matrix (A, C; C, B). @param {number} A @param {number} B @param {number} C */
export const smallest = (A, B, C) => (A + B - Math.hypot(A - B, 2 * C)) / 2;
/** The integral of e^(−|z|²) over the disk of radius r, divided by π. @param {number} r */
export const mass = (r) => 1 - Math.exp(-r * r);
/** The area of the disk times the value on its edge, divided by π. @param {number} r */
export const edge = (r) => r * r * Math.exp(-r * r);
/** Where does the point with |z₁| = x and |z₂| = y lie? 2: in the domain {x < 1, y < s} ∪ {x < s, y < 1}; 1: only in the larger domain with xy < s; 0: outside. @param {number} s @param {number} x @param {number} y */
export const place = (s, x, y) => (x >= 1 || y >= 1 ? 0 : x < s - 1e-9 || y < s - 1e-9 ? 2 : x * y < s - 1e-9 ? 1 : 0);
/** The three functions on the disk. */
export const RHO = /** @type {Record<string, (x: number, y: number) => number>} */ ({ a: (x, y) => x * x + y * y, b: (x, y) => 1 / (1 - x * x - y * y), c: (x) => x * x });
/** Does the set of all points of the disk with ρ ≤ c stay away from the edge? @param {string} k @param {number} c */
export const compact = (k, c) => k === 'b' || (k === 'a' && c < 1 - 1e-9);
/** On which of the two parts of the plane without 0 is z₁ⁱz₂ʲ holomorphic? 'both', 'one' (z₁ ≠ 0), 'two' (z₂ ≠ 0) or '' if it is on neither. @param {number} i @param {number} j */
export const part = (i, j) => (i >= 0 && j >= 0 ? 'both' : j >= 0 ? 'one' : i >= 0 ? 'two' : '');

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
  // Which part of a disk belongs to the domain?
  slice: {
    height: 300, last: 250,
    desc: 'A square of absolute values with a vertical line, and next to it a disk that shows the points on this line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'hv-x', 6, () => change()), T = slider(fig, 'hv-r', 10, () => change()); let k = 'r'; const change = () => { goals.update(); draw(); }, x = () => S.v / 20, r = () => T.v / 20, from = () => slice(k, x(), r()), showK = fig.choice('hv-d', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(dec(x(), 2)); T.show(dec(r(), 2)); showK(); fig.clear(); frame(P, 142, 126); const o = [-126, -58], u = 118, st = { close: 1, fill: wash('blue', 26), stroke: 'none' }, R = u * r(); if (k === 'r') P.path(corners(o[0], o[1] + R, u, u - R), st); else P.path([[0, R], [R, R], [R, 0], [u, 0], [u, u], [0, u]].map(([a, b]) => /** @type {Pt} */ ([o[0] + a, o[1] + b])), st); P.path([[o[0] + u, o[1]], [o[0], o[1]], [o[0], o[1] + u]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([[o[0] + u * x(), o[1] + u * from()], [o[0] + u * x(), o[1] + u]], { stroke: paint('yellow'), 'stroke-width': 3.4 }); P.text([o[0] + u / 2, o[1] - 20], '|z₁|', { ...SMALL, 'font-size': 13 }, 0, 4); P.text([o[0] + 14, o[1] + u + 16], '|z₂|', { ...SMALL, 'font-size': 13 }, 0, 4);
        const c = /** @type {Pt} */ ([72, 1]); ring(P, c, 56, { fill: wash('yellow', 34), stroke: paint('yellow'), 'stroke-width': 1.8 }); if (from()) ring(P, c, 56 * from(), { fill: 'var(--inset)', stroke: paint('pink'), 'stroke-width': 1.8 }); P.text([72, -78], 'the z₂ plane', { ...SMALL, 'font-size': 13 }, 0, 4);
        const l = lines(fig, 312); l(48, from() ? 'this slice is a ring' : 'this slice is the full disk', bold(from() ? 'pink' : 'green')); l(84, from() ? 'negative powers of z₂' : 'no negative powers of z₂', START); l(106, from() ? 'are possible' : 'are possible here', START);
      }
      const start = () => { S.v = 6; T.v = 10; k = 'r'; };
      const goals = fig.goals({
        state: () => [S.v, T.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take the shell and find a slice that is the full disk.', setup: start, check: () => (k !== 's' ? 'take the shell.' : !from() || 'this slice has a hole.'), why: 'All slices with $|z_1|\\gt r$ are full disks. This is what the proof uses.' },
          { goal: 'Take the shell and make the slice for $|z_1|=0.6$ a ring.', setup: start, check: () => (k !== 's' ? 'take the shell.' : S.v !== 12 ? 'take $|z_1|=0.6$.' : from() > 0 || 'this slice is the full disk.'), why: 'We need $r\\ge0.6$. The hole of the shell is only over the small $z_1$.' },
          { goal: 'Take the second domain and find a slice that is the full disk.', setup: start, impossible: true, check: () => (k !== 'r' ? 'take the disk times the ring.' : 'this slice has a hole.'), why: 'Every slice of this domain is a ring. So $\\frac1{z_2}$ is holomorphic on it, and it cannot be continued to the points with $z_2=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // In which directions does the function bend upward?
  levi: {
    height: 300, last: 250,
    desc: 'A closed curve around 0. Its distance from 0 shows the size of the Levi form in each direction.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = ['a', 'b', 'c'].map((q, i) => slider(fig, `hv-${q}`, i < 2 ? 1 : 0, () => change())); const change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), m = () => smallest(v()[0], v()[1], v()[2]);
      function draw() {
        S.forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const [A, B, C] = v(), big1 = Math.max(1, ...range(0, 180).map((i) => Math.abs(levi(A, B, C, (i * Math.PI) / 180)))), u = 104 / big1; axes(P, 134, 118); for (const s of [1, -1]) { let L = /** @type {Pt[]} */ ([]); const end = () => { if (L.length > 1) P.path(L, { stroke: paint(s > 0 ? 'green' : 'pink'), 'stroke-width': 2.6 }); L = []; }; for (const i of range(0, 360)) { const t = (i * Math.PI) / 180, q = levi(A, B, C, t); if (s * q >= -1e-9) L.push([u * Math.abs(q) * Math.cos(t), u * Math.abs(q) * Math.sin(t)]); else end(); } end(); } P.text([124, -14], 'z₁', { ...SMALL, 'font-size': 13 }, 0, 4); P.text([14, 114], 'z₂', { ...SMALL, 'font-size': 13 }, 0, 4);
        const l = lines(fig, 312), z = Math.abs(m()) < 1e-9; l(48, `smallest value: ${dec(z ? 0 : m(), 2)}`, bold(z ? 'yellow' : m() > 0 ? 'green' : 'pink')); l(84, m() > -1e-9 ? 'plurisubharmonic' : 'not plurisubharmonic', bold(m() > -1e-9 ? 'green' : 'pink')); l(120, `A B − C² = ${neg(A * B - C * C)}`, BOLD);
      }
      const start = () => { [1, 1, 0].forEach((q, i) => { S[i].v = q; }); };
      const goals = fig.goals({
        state: () => v(),
        targets: [
          { goal: 'Find a function that is not plurisubharmonic although $A$ and $B$ are positive.', setup: start, check: () => (v()[0] <= 0 || v()[1] <= 0 ? 'take positive $A$ and $B$.' : m() < -1e-9 || 'it is plurisubharmonic.'), why: 'We need $C^2\\gt AB$. The two axes do not show the problem, but a line between them does.' },
          { goal: 'Find a plurisubharmonic function with $A=1$ and $C=2$.', setup: start, check: () => (v()[0] !== 1 || v()[2] !== 2 ? 'take $A=1$ and $C=2$.' : m() > -1e-9 || 'it is not plurisubharmonic.'), why: '$B=4$. The function is $|z_1+2z_2|^2$. It is constant on the lines on which $z_1+2z_2$ is constant, so the smallest value is $0$.' },
          { goal: 'Find a plurisubharmonic function with $A=-1$.', setup: start, impossible: true, check: () => (v()[0] !== -1 ? 'take $A=-1$.' : 'it is not plurisubharmonic.'), why: 'On the line $z_2=0$ the function is $-|z_1|^2$, and this is not subharmonic.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Why is the area times the density wrong?
  gauss: {
    height: 300, last: 250,
    desc: 'A bell-shaped density over a disk, and next to it the curve of a solution.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'hv-g', 4, () => change()); const change = () => { goals.update(); draw(); }, r = () => S.v / 10;
      function draw() {
        S.show(dec(r(), 1)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-124 + 80 * x, -88 + 190 * y]), D = (/** @type {number} */ a, /** @type {number} */ b, /** @type {(x: number) => number} */ f) => range(0, 100).map((i) => { const x = a + ((b - a) * i) / 100; return at(x, f(x)); }); P.path([at(0, 0), at(3.2, 0)], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path(D(0, 3.1, mass), { stroke: paint('green'), 'stroke-width': 2.4 }); P.path(D(0, 3.1, edge), { stroke: paint('pink'), 'stroke-width': 2.4 }); P.path(D(0.001, 3.1, (x) => mass(x) / x), { stroke: paint('blue'), 'stroke-width': 2.4 }); P.path([at(r(), 0), at(r(), 1.05)], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); for (const [f, c] of /** @type {[(x: number) => number, string][]} */ ([[mass, 'green'], [edge, 'pink'], [(x) => mass(x) / x, 'blue']])) P.dot(at(r(), f(r())), 5, paint(c)); for (const x of [0, 1, 2, 3]) P.text([at(x, 0)[0], -106], String(x), { ...SMALL }, 0, 4);
        const l = lines(fig, 312); l(48, `integral: ${dec(mass(r()))} · π`, bold('green')); l(72, `area · edge: ${dec(edge(r()))} · π`, bold('pink')); l(96, `their quotient: ${dec(edge(r()) / mass(r()), 2)}`, BOLD); l(132, `|u| = ${dec(mass(r()) / r())}`, bold('blue'));
      }
      const start = () => { S.v = 4; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find the radius on the slider for which $|u|$ is largest.', setup: start, check: () => (S.v === 11 || 'there is a larger value.'), why: '$r=1.1$. For small $r$ the solution looks like $\\bar z$, because the density is almost constant. For large $r$ it looks like $\\frac1z$.' },
          { goal: 'Find the smallest radius on the slider for which the pink value is less than half of the integral.', setup: start, check: () => (edge(r()) >= mass(r()) / 2 ? 'the pink value is larger than half.' : S.v === 12 || 'a smaller radius is enough.'), why: '$r=1.2$. The quotient is exactly $\\frac12$ at the place where $|u|$ is largest.' },
          { goal: 'Find a radius for which the pink value is larger than the integral.', setup: start, impossible: true, check: () => 'it is smaller.', why: 'The density gets smaller toward the edge. So inside the disk it is larger than on the edge, and the integral is larger than the area times the value on the edge. Both become equal only in the limit $r\\to0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which points does every function reach?
  hull: {
    height: 300, last: 250,
    desc: 'An L-shaped domain of absolute values with a curve around it, and a point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'hv-s', 6, () => change()), S = slider(fig, 'hv-p', 4, () => change()), U = slider(fig, 'hv-q', 6, () => change()); let k = 'v'; const change = () => { goals.update(); draw(); }, s = () => T.v / 20, x = () => S.v / 20, y = () => U.v / 20, w = () => place(s(), x(), y()), showK = fig.choice('hv-m', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        T.show(dec(s(), 2)); S.show(dec(x(), 2)); U.show(dec(y(), 2)); showK(); fig.clear(); frame(P, 142, 126); const f = (/** @type {number} */ t) => (k === 'v' ? t : 1 + Math.log(Math.max(t, 0.05)) / Math.log(20)), at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-108 + 208 * f(a), -104 + 208 * f(b)]), o = k === 'v' ? 0 : 0.05, H = range(0, 60).map((i) => { const t = s() ** (i / 60); return at(t, s() / t); });
        P.path([at(s(), s()), ...H], { close: 1, fill: wash('yellow', 30), stroke: 'none' }); P.path([at(o, o), at(1, o), at(1, s()), at(s(), s()), at(s(), 1), at(o, 1)], { close: 1, fill: wash('blue', 45), stroke: paint('blue'), 'stroke-width': 1.8 }); P.path(H, { stroke: paint('yellow'), 'stroke-width': 2 }); P.path([at(1, o), at(1, 1), at(o, 1)], { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); P.dot(at(x(), y()), 6.5, paint(['pink', 'yellow', 'blue'][w()]), WHITE);
        const l = lines(fig, 312); l(48, `|z₁| · |z₂| = ${dec(x() * y(), 3)}`, BOLD); l(72, `s = ${dec(s(), 2)}`, bold('yellow')); l(108, ['outside, and some function', 'outside, but every function', 'the point is in the domain'][w()], bold(['pink', 'yellow', 'blue'][w()])); if (w() < 2) l(130, ['cannot be continued to it', 'can be continued to it', ''][w()], bold(['pink', 'yellow', 'blue'][w()]));
      }
      const start = () => { T.v = 6; S.v = 4; U.v = 6; k = 'v'; };
      const goals = fig.goals({
        state: () => [T.v, S.v, U.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Find a point outside of the domain to which every holomorphic function can be continued.', setup: start, check: () => (w() === 1 || (w() ? 'the point is in the domain.' : 'some function cannot be continued to this point.')), why: 'Such points satisfy $|z_1|\\,|z_2|\\lt s$. In the logarithmic picture this is the smallest convex region that contains the domain.' },
          { goal: 'Take $|z_1|=|z_2|=0.7$ and find an $s$ for which some function cannot be continued to this point.', setup: start, check: () => (S.v !== 14 || U.v !== 14 ? 'take the point $(0.7,0.7)$.' : w() === 0 || 'here every function has a value.'), why: 'We need $s\\le0.49$. Then $\\frac1{z_1z_2-c}$ with $c=z_1z_2$ is holomorphic on the domain, but not at the point.' },
          { goal: 'Take $s\\lt1$ so that the yellow region is equal to the domain.', setup: start, impossible: true, check: () => 'the yellow region is larger.', why: 'The curve $|z_1|\\,|z_2|=s$ connects the corners $(1,s)$ and $(s,1)$, and between them it always lies outside of the L-shape. So this domain is never a domain of holomorphy for $s\\lt1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the set stay away from the edge?
  exhaust: {
    height: 300, last: 250,
    desc: 'A disk in which the points with small values of a function are filled.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'hv-l', 1, () => change()); let k = 'a'; const change = () => { goals.update(); draw(); }, c = () => S.v / 4, ok = () => compact(k, c()), showK = fig.choice('hv-f', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(dec(c(), 2)); showK(); fig.clear(); frame(P, 142, 126); const R = 106, st = { fill: wash(ok() ? 'green' : 'pink', 40), stroke: paint(ok() ? 'green' : 'pink'), 'stroke-width': 1.8 }; if (k === 'c') { const w = Math.min(1, Math.sqrt(c())), t = Math.acos(w); P.path([...range(0, 40).map((i) => { const a = t + ((Math.PI - 2 * t) * i) / 40; return /** @type {Pt} */ ([R * Math.cos(a), R * Math.sin(a)]); }), ...range(0, 40).map((i) => { const a = Math.PI + t + ((Math.PI - 2 * t) * i) / 40; return /** @type {Pt} */ ([R * Math.cos(a), R * Math.sin(a)]); })], { close: 1, ...st }); } else { const q = k === 'a' ? Math.min(1, Math.sqrt(c())) : c() < 1 ? -1 : Math.sqrt(1 - 1 / c()); if (q > 0) ring(P, [0, 0], R * q, st); else if (q === 0) P.dot([0, 0], 4, paint('green')); } ring(P, [0, 0], R, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.6, 'stroke-dasharray': '5 4' });
        const l = lines(fig, 312), none = k === 'b' && c() < 1; l(48, { a: 'ρ = |z|²', b: 'ρ = 1/(1 − |z|²)', c: 'ρ = (Re z)²' }[k] ?? '', BOLD); l(84, none ? 'the set is empty' : ok() ? 'the set is compact' : 'the set reaches the edge', bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 1; k = 'a'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take $\\rho=|z|^2$ and find the smallest level on the slider for which the set reaches the edge.', setup: start, check: () => (k !== 'a' ? 'take $|z|^2$.' : ok() ? 'the set is compact.' : S.v === 4 || 'a smaller level is enough.'), why: '$c=1$. Then the set is the whole disk. The function $(\\operatorname{Re}z)^2$ is worse: its sets reach the edge for every $c\\ge0$, because the points $iy$ have the value $0$.' },
          { goal: 'Find a function and a level $c\\ge2$ for which the set is compact.', setup: start, check: () => (c() < 2 ? 'take a larger level.' : ok() || 'the set reaches the edge.'), why: '$\\rho=\\frac1{1-|z|^2}$. It grows without bound toward the edge, so all its sets are compact.' },
          { goal: 'Take $\\rho=\\frac1{1-|z|^2}$ and find a level for which the set reaches the edge.', setup: start, impossible: true, check: () => (k !== 'b' ? 'take the other function.' : 'the set is compact.'), why: 'For $\\rho\\le c$ we have $|z|^2\\le1-\\frac1c$. This disk is always smaller than the unit disk.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which functions can we split?
  cousin: {
    height: 300, last: 250,
    desc: 'A grid of monomials in four quarters.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'hv-i', 1, () => change()), T = slider(fig, 'hv-j', 1, () => change()); const change = () => { goals.update(); draw(); }, i = () => S.v, j = () => T.v, w = () => part(i(), j());
      function draw() {
        S.show(neg(i())); T.show(neg(j())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([26 * a + 6, 24 * b + 4]); P.path([[at(-0.5, 0)[0], -112], [at(-0.5, 0)[0], 116]], { stroke: paint('line') }); P.path([[-120, at(0, -0.5)[1]], [132, at(0, -0.5)[1]]], { stroke: paint('line') }); for (const a of range(-4, 4)) for (const b of range(-4, 4)) P.dot(at(a, b), 3.6, paint({ both: 'green', one: 'blue', two: 'yellow', '': 'pink' }[part(a, b)] ?? 'mute')); ring(P, at(i(), j()), 9, { fill: 'none', stroke: paint('ink'), 'stroke-width': 2.2 }); for (const a of [-4, -2, 0, 2, 4]) { P.text([at(a, 0)[0], -118], neg(a), { ...SMALL }, 0, 4); P.text([-130, at(0, a)[1]], neg(a), { ...SMALL }, 0, 4); }
        const l = lines(fig, 312), e = (/** @type {string} */ z, /** @type {number} */ n) => (n ? z + (n === 1 ? '' : sup(n)) : ''); l(48, `f = ${e('z₁', i())}${i() && j() ? ' ' : ''}${e('z₂', j())}${i() || j() ? '' : '1'}`, BOLD); l(84, { both: 'holomorphic everywhere', one: 'holomorphic on U₁', two: 'holomorphic on U₂', '': 'on neither of them' }[w()] ?? '', bold({ both: 'green', one: 'blue', two: 'yellow', '': 'pink' }[w()] ?? 'mute')); l(120, w() ? 'we can split it' : 'we cannot split it', bold(w() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 1; T.v = 1; };
      const goals = fig.goals({
        state: () => [i(), j()],
        targets: [
          { goal: 'Find a monomial of degree $0$ that is holomorphic on $U_1$, but not on $U_2$.', setup: start, check: () => (i() + j() !== 0 ? `the degree is $${i() + j()}$.` : w() === 'one' || 'it is not of this kind.'), why: 'For example $\\frac{z_2}{z_1}$. It is holomorphic where $z_1\\ne0$.' },
          { goal: 'Find a monomial that we cannot split.', setup: start, check: () => (!w() || 'we can split this one.'), why: 'For example $\\frac1{z_1z_2}$. Both exponents must be negative. There are infinitely many such monomials, so $H^1(\\mathbb C^2\\setminus\\{0\\},\\mathcal O)$ has infinite dimension.' },
          { goal: 'Find a monomial of degree at least $0$ that we cannot split.', setup: start, impossible: true, check: () => (i() + j() < 0 ? `the degree is $${i() + j()}$.` : 'we can split this one.'), why: 'If the sum of the exponents is at least $0$, at least one of them is not negative. Then the monomial is holomorphic on $U_1$ or on $U_2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
