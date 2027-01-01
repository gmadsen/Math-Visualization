// ABOUTME: The figures of the page on positivity and ample line bundles: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/ample-planes.mjs for the live figures.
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
/** The powers of t that the divisor a[0] + b[∞] on the projective line allows. @param {number} a @param {number} b */
export const allowed = (a, b) => range(-a, b);
/** Three maps from the line to the plane, each given by two functions. @type {Record<string, (t: number) => [number, number]>} */
export const MAPS = { p: (t) => [t, t * t], n: (t) => [t * t - 1, t * t * t - t], c: (t) => [t * t, t * t * t] };
/** The speed of the point at the time t. @type {Record<string, (t: number) => [number, number]>} */
export const SPEED = { p: (t) => [1, 2 * t], n: (t) => [2 * t, 3 * t * t - 1], c: (t) => [2 * t, 3 * t * t] };
/** The class aH − bE on the plane blown up at one point: its numbers with E, with a line through the point, and with itself. @param {number} a @param {number} b */
export const meet = (a, b) => ({ E: b, F: a - b, sq: a * a - b * b });
/** The monomials that give the sections of m(aH − bE): the points (x, y) with x + y ≤ ma and x + y ≥ mb. @param {number} a @param {number} b @param {number} m @returns {[number, number][]} */
export const sections = (a, b, m) => range(0, m * a).flatMap((x) => range(0, m * a - x).filter((y) => x + y >= m * b).map((y) => /** @type {[number, number]} */ ([x, y])));
/** The size of the section with k zeros at one pole and m − k at the other, at the angle s from the first pole, divided by its largest value. @param {number} m @param {number} k @param {number} s */
export const peak = (m, k, s) => { const f = (/** @type {number} */ q) => (k ? q ** k : 1) * (m - k ? (1 - q) ** (m - k) : 1); return f(Math.sin(s / 2) ** 2) / f(k / m); };
/** The dimensions of the first and the last cohomology group of O(d) on the projective space of dimension n. @param {number} n @param {number} d */
export const cohomology = (n, d) => ({ h0: d < 0 ? 0 : choose(d + n, n), hn: d > -n - 1 ? 0 : choose(-d - 1, n) });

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

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // Which functions are allowed?
  poles: {
    height: 300, last: 250,
    desc: 'A row of powers of t. The allowed ones are blue.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pl-a', 4, () => change()), T = slider(fig, 'pl-b', 4, () => change()); const change = () => { goals.update(); draw(); }, a = () => S.v - 3, b = () => T.v - 3, L = () => allowed(a(), b());
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ k) => 30 * k; P.path([[-138, -30], [138, -30]], { stroke: paint('line'), 'stroke-width': 1.4 }); for (const k of range(-4, 4)) { const on = L().includes(k); P.path(corners(X(k) - 13, -43, 26, 26), { close: 1, fill: on ? paint('blue') : 'var(--panel)', stroke: paint(on ? 'blue' : 'line'), 'stroke-width': 1.4 }); P.text([X(k), -30], neg(k), { ...SMALL, 'font-size': 14, fill: on ? 'var(--on-accent)' : 'var(--mute)' }, 0, 5); } P.path([[X(-a()) - 15, 26], [X(-a()) - 15, -62]], { stroke: paint('yellow'), 'stroke-width': 2.4 }); P.path([[X(b()) + 15, 6], [X(b()) + 15, -62]], { stroke: paint('orange'), 'stroke-width': 2.4 }); P.text([0, 92], 'exponents k of the powers of t', { ...SMALL }, 0, 4); P.text([0, -86], 'allowed: right of yellow and left of orange', { ...SMALL }, 0, 4);
        const l = lines(fig, 312), d = a() + b(); l(48, `D = ${neg(a())} · [0] ${b() < 0 ? '−' : '+'} ${Math.abs(b())} · [∞]`, BOLD); l(84, `degree of D: ${neg(d)}`, bold('yellow')); l(120, L().length ? `${pts(L().length, 'power')} of t allowed` : 'only the function 0', bold(L().length ? 'blue' : 'pink')); l(144, `h⁰(D) = ${L().length}`, bold(L().length ? 'blue' : 'pink'));
      }
      const start = () => { S.v = 4; T.v = 4; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find a divisor for which exactly $5$ powers of $t$ are allowed.', setup: start, check: () => (L().length === 5 || `there ${L().length === 1 ? 'is one' : `are $${L().length}$`}.`), why: 'For example $D=2\\cdot[0]+2\\cdot[\\infty]$ or $D=4\\cdot[\\infty]$. The number depends only on the degree.' },
          { goal: 'Take a negative coefficient at $[0]$, and allow at least $2$ powers.', setup: start, check: () => (a() >= 0 ? 'the coefficient at $[0]$ is not negative.' : L().length >= 2 || `there ${L().length === 1 ? 'is one' : 'is none'}.`), why: 'For example $D=-1\\cdot[0]+2\\cdot[\\infty]$. Now a function needs a zero at $0$, but it may have a pole at $\\infty$.' },
          { goal: 'Find a divisor of the degree $-1$ with an allowed function different from $0$.', setup: start, impossible: true, check: () => (a() + b() !== -1 ? `the degree is $${a() + b()}$.` : 'only the function $0$ is allowed.'), why: 'A function has as many zeros as poles. For a negative degree we would need more zeros than poles.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is the picture a true copy?
  embed: {
    height: 300, last: 250,
    desc: 'A curve in the plane that is drawn by a moving point, and a second point on it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pl-s', 13, () => change()), T = slider(fig, 'pl-t', 4, () => change()); let k = 'p'; const change = () => { goals.update(); draw(); }, s = () => (S.v - 8) / 5, t = () => (T.v - 8) / 5, A = () => MAPS[k](s()), B = () => MAPS[k](t()), far = () => Math.hypot(A()[0] - B()[0], A()[1] - B()[1]), v = () => Math.hypot(...SPEED[k](s())), showK = fig.choice('pl-k', () => k, (/** @type {string} */ x) => { k = x; change(); });
      function draw() {
        S.show(dec(s(), 1)); T.show(dec(t(), 1)); showK(); fig.clear(); frame(P, 142, 126); const c = k === 'p' ? [0, -84] : k === 'n' ? [-20, 0] : [-74, 0], u = k === 'p' ? 72 : k === 'n' ? 46 : 24, w = k === 'c' ? 70 : u, X = (/** @type {number[]} */ z) => /** @type {Pt} */ ([c[0] + w * z[0], c[1] + u * z[1]]); P.path([[-140, c[1]], [140, c[1]]], { stroke: paint('line'), 'stroke-width': 1 }); P.path([[c[0], -124], [c[0], 124]], { stroke: paint('line'), 'stroke-width': 1 }); P.path(range(-160, 160).map((i) => X(MAPS[k](i / 100))).filter(([x, y]) => Math.abs(x) < 140 && Math.abs(y) < 124), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.4 }); P.dot(X(B()), 9, 'none', { stroke: paint('orange'), 'stroke-width': 2.6 }); P.dot(X(A()), 5, paint('yellow'));
        const l = lines(fig, 312), p = (/** @type {number[]} */ z) => `(${dec(z[0], 2)}, ${dec(z[1], 2)})`; l(48, `s = ${dec(s(), 1)}: ${p(A())}`, bold('yellow')); l(72, `t = ${dec(t(), 1)}: ${p(B())}`, bold('orange')); l(108, s() === t() ? 's and t are the same point' : far() < 1e-9 ? 'different points, same image' : 'different images', bold(s() === t() ? 'mute' : far() < 1e-9 ? 'pink' : 'green')); l(144, `speed at s: ${dec(v(), 2)}`, bold(v() < 1e-9 ? 'pink' : 'blue'));
      }
      const start = () => { S.v = 13; T.v = 4; k = 'p'; };
      const goals = fig.goals({
        state: () => [s(), t(), k.charCodeAt(0)],
        targets: [
          { goal: 'Find two different points $s\\ne t$ with the same image.', setup: start, check: () => (s() === t() ? '$s$ and $t$ are equal.' : far() < 1e-9 || 'the images are different.'), why: 'For the loop $s=1$ and $t=-1$ both go to $(0,0)$. The two functions do not separate these points.' },
          { goal: 'Find a point $s$ where the speed is $0$.', setup: start, check: () => (v() < 1e-9 || `the speed is $${v().toFixed(2)}$.`), why: 'For the cusp at $s=0$. The curve $(s^2,s^3)$ separates all points, but it loses the direction at $0$.' },
          { goal: 'Take the parabola, and find two different points with the same image.', setup: start, impossible: true, check: () => (k !== 'p' ? 'take the parabola.' : s() === t() ? '$s$ and $t$ are equal.' : 'the images are different.'), why: 'The first function is $t$ itself. So different points have different images, and the speed is never $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which classes are ample?
  cone: {
    height: 300, last: 250,
    desc: 'A plane with the coordinates a and b, with a wedge and a point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pl-x', 4, () => change()), T = slider(fig, 'pl-y', 6, () => change()); const change = () => { goals.update(); draw(); }, a = () => S.v - 3, b = () => T.v - 3, M = () => meet(a(), b()), good = () => M().E > 0 && M().F > 0 && M().sq > 0;
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); const u = 28, X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([u * x, u * y]); P.path([X(0, 0), X(4.3, 4.3), X(4.3, 0)], { close: 1, fill: wash('green', 22), stroke: 'none' }); P.path([X(-4.8, 0), X(4.8, 0)], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([X(0, -4.2), X(0, 4.2)], { stroke: paint('mute'), 'stroke-width': 1.2 }); for (const x of range(-3, 4)) for (const y of range(-3, 4)) P.dot(X(x, y), 2.4, paint('mute')); P.text(X(4.65, -0.42), 'a', { ...SMALL, 'font-size': 14 }, 0, 4); P.text(X(-0.4, 4.05), 'b', { ...SMALL, 'font-size': 14 }, 0, 4); P.dot(X(a(), b()), 7, paint(good() ? 'green' : 'yellow'));
        const l = lines(fig, 312), m = M(), c = (/** @type {number} */ x) => bold(x > 0 ? 'green' : 'pink'); l(48, `L = ${a() === 1 ? '' : a() === -1 ? '−' : neg(a())}H ${b() < 0 ? '+' : '−'} ${Math.abs(b()) === 1 ? '' : Math.abs(b())}E`, BOLD); l(84, `L · E = ${neg(m.E)}`, c(m.E)); l(108, `L · F = ${neg(m.F)}`, c(m.F)); l(132, `L · L = ${neg(m.sq)}`, c(m.sq)); l(168, good() ? 'ample' : 'not ample', bold(good() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 4; T.v = 6; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find an ample class.', setup: start, check: () => (good() || 'one of the three numbers is not positive.'), why: 'All classes with $a\\gt b\\gt0$. The smallest one is $2H-E$.' },
          { goal: 'Find a class with $L\\cdot L\\gt0$ that is not ample.', setup: start, check: () => (M().sq <= 0 ? '$L\\cdot L$ is not positive.' : !good() || 'this class is ample.'), why: 'For example $H$: it has $H\\cdot H=1$, but $H\\cdot E=0$. Also $-2H$ has a positive square. So the square alone is not enough.' },
          { goal: 'Find a class with $L\\cdot E\\gt0$ and $L\\cdot F\\gt0$ that is not ample.', setup: start, impossible: true, check: () => (M().E <= 0 ? '$L\\cdot E$ is not positive.' : M().F <= 0 ? '$L\\cdot F$ is not positive.' : 'this class is ample.'), why: 'From $b\\gt0$ and $a-b\\gt0$ we get $a^2-b^2=(a-b)(a+b)\\gt0$. On this surface the two curves are enough.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How fast does the number of sections grow?
  polygon: {
    height: 300, last: 250,
    desc: 'A triangle of lattice points, with a corner cut off.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pl-c', 2, () => change()), T = slider(fig, 'pl-d', 2, () => change()), M = slider(fig, 'pl-m', 0, () => change()); const change = () => { goals.update(); draw(); }, a = () => S.v, b = () => T.v - 1, m = () => M.v + 1, nef = () => b() >= 0 && a() >= b(), big = () => a() > b() && a() > 0;
      function draw() {
        S.show(String(a())); T.show(neg(b())); M.show(String(m())); fig.clear(); frame(P, 142, 126); const u = 17.5, X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-112 + u * x, -106 + u * y]), n = m() * a(), c = m() * b(), Z = sections(a(), b(), m()); if (Z.length) { P.path(c > 0 ? [X(c, 0), X(n, 0), X(0, n), X(0, c)] : [X(0, 0), X(n, 0), X(0, n)], { close: 1, fill: wash('blue', 18), stroke: paint('blue'), 'stroke-width': 1.6 }); } P.path([X(0, 0), X(13, 0)], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([X(0, 0), X(0, 12.6)], { stroke: paint('mute'), 'stroke-width': 1.2 }); for (const [x, y] of Z) P.dot(X(x, y), 3.4, paint('yellow'));
        const l = lines(fig, 312); l(48, `L = ${a() === 1 ? '' : a()}H ${b() < 0 ? '+' : '−'} ${Math.abs(b()) === 1 ? '' : Math.abs(b())}E,  m = ${m()}`, BOLD); l(84, `sections of mL: ${Z.length}`, bold('yellow')); l(120, `L · E = ${neg(b())},  L · F = ${neg(a() - b())}`); l(156, nef() ? 'nef' : 'not nef', bold(nef() ? 'green' : 'pink')); l(180, big() ? 'big' : 'not big', bold(big() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 2; T.v = 2; M.v = 0; };
      const goals = fig.goals({
        state: () => [a(), b(), m()],
        targets: [
          { goal: 'Find a class different from $0$ that is nef but not big.', setup: start, check: () => (!a() && !b() ? 'this is the class $0$.' : !nef() ? 'this class is not nef.' : !big() || 'this class is big.'), why: 'The classes $aH-aE$. The polygon is only a line, and the number of sections grows like $m$ and not like $m^2$.' },
          { goal: 'Find a class that is big but not nef.', setup: start, check: () => (!big() ? 'this class is not big.' : !nef() || 'this class is nef.'), why: 'For example $H+E$. Its number with $E$ is $-1$. All its sections vanish on $E$, but there are as many as for $H$.' },
          { goal: 'Find a nef class with $L\\cdot L\\gt0$ that is not big.', setup: start, impossible: true, check: () => (!nef() ? 'this class is not nef.' : a() * a() <= b() * b() ? '$L\\cdot L$ is $0$.' : 'this class is big.'), why: 'For a nef class the number of sections grows like $\\frac{L\\cdot L}2m^2$. So it is big exactly if $L\\cdot L\\gt0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can a section tell two points apart?
  peaks: {
    height: 300, last: 250,
    desc: 'A curve with one hill over an interval of angles, and two marked places.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), M = slider(fig, 'pl-n', 1, () => change()), K = slider(fig, 'pl-j', 3, () => change()); const change = () => { goals.update(); draw(); }, m = () => 2 * M.v + 2, k = () => Math.min(K.v, m()), q = () => peak(m(), k(), Math.PI / 3), p = () => peak(m(), k(), Math.PI / 2);
      function draw() {
        K.max = m(); M.show(String(m())); K.show(String(k())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ s, /** @type {number} */ v) => /** @type {Pt} */ ([-126 + (252 * s) / Math.PI, -84 + 180 * v]); P.path([X(0, 0), X(Math.PI, 0)], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([X(0, 0.1), X(Math.PI, 0.1)], { stroke: paint('line'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); for (const [s, c, n] of /** @type {[number, string, string][]} */ ([[Math.PI / 3, 'orange', 'Q'], [Math.PI / 2, 'green', 'P']])) { P.path([X(s, 0), X(s, 1.05)], { stroke: paint(c), 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }); P.text([X(s, 0)[0], -102], n, { ...SMALL, 'font-size': 15, 'font-weight': 700, fill: paint(c) }, 0, 4); } P.path(range(0, 180).map((i) => X((i * Math.PI) / 180, peak(m(), k(), (i * Math.PI) / 180))), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.4 }); P.dot(X(Math.PI / 3, q()), 5, paint('orange')); P.dot(X(Math.PI / 2, p()), 5, paint('green'));
        const l = lines(fig, 312); l(48, `power m = ${m()}, zeros k = ${k()}`, BOLD); l(84, `size at P: ${dec(p(), 3)}`, bold('green')); l(108, `size at Q: ${dec(q(), 3)}`, bold('orange'));
      }
      const start = () => { M.v = 1; K.max = 4; K.v = 3; };
      const goals = fig.goals({
        state: () => [m(), k()],
        targets: [
          { goal: 'Put the top at $P$, and make the size at $Q$ smaller than $0.1$.', setup: start, check: () => (p() < 1 - 1e-9 ? 'the top is not at $P$.' : q() < 0.1 || `the size at $Q$ is $${q().toFixed(3)}$.`), why: 'The top is at $P$ for $k=\\frac m2$. Then the size at $Q$ is $\\left(\\frac{\\sqrt3}2\\right)^m$, and this is smaller than $0.1$ from $m=18$ on.' },
          { goal: 'Put the top at $Q$.', setup: start, check: () => (q() > 1 - 1e-9 || `the size at $Q$ is $${q().toFixed(3)}$.`), why: 'The top lies at $k=\\frac m4$. In general it lies where $\\sin^2\\frac s2=\\frac km$.' },
          { goal: 'Take $m=4$, put the top at $P$, and make the size at $Q$ smaller than $0.1$.', setup: start, impossible: true, check: () => (m() !== 4 ? 'take $m=4$.' : p() < 1 - 1e-9 ? 'the top is not at $P$.' : `the size at $Q$ is $${q().toFixed(3)}$.`), why: 'For $m=4$ the size at $Q$ is $\\frac9{16}$. The hill has a width of about $\\frac1{\\sqrt m}$. So one needs a high power of the bundle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where does cohomology vanish?
  table: {
    height: 300, last: 250,
    desc: 'Two bars for the dimensions of the first and the last cohomology group.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pl-e', 9, () => change()); let k = '2'; const change = () => { goals.update(); draw(); }, n = () => +k, d = () => S.v - 8, H = () => cohomology(n(), d()), showK = fig.choice('pl-w', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(neg(d())); showK(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ i) => 20 * (i + 2), K = -n() - 1; P.path(corners(X(K + 0.5), -96, X(4.5) - X(K + 0.5), 196), { close: 1, fill: wash('green', 14), stroke: 'none' }); P.path([[-138, -20], [138, -20]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const i of range(-8, 4)) { const h = cohomology(n(), i), v = h.h0 || h.hn, t = Math.min(104, 20 * Math.log2(1 + v)), on = i === d(); if (h.h0) P.path(corners(X(i) - 8, -18, 16, t), { close: 1, fill: paint(on ? 'yellow' : 'blue'), stroke: 'none' }); if (h.hn) P.path(corners(X(i) - 8, -22 - Math.min(72, 0.68 * t), 16, Math.min(72, 0.68 * t)), { close: 1, fill: paint(on ? 'yellow' : 'pink'), stroke: 'none' }); if (on) P.dot([X(i), -20], 5, paint('yellow')); if (i % 2 === 0) P.text([X(i), -110], neg(i), { ...SMALL }, 0, 4); } P.text([X(K + 0.5) + 4, 112], 'K + ample', { ...SMALL, 'text-anchor': 'start', fill: paint('green') }, 0, 4);
        const l = lines(fig, 312), h = H(); l(48, `O(${neg(d())}) on ${['', 'P¹', 'P²', 'P³'][n()]}`, BOLD); l(84, `h⁰ = ${h.h0}`, bold('blue')); l(108, `h${['', '¹', '²', '³'][n()]} = ${h.hn}`, bold('pink')); l(144, `K = O(${neg(K)})`, bold('green'));
      }
      const start = () => { S.v = 9; k = '2'; };
      const goals = fig.goals({
        state: () => [d(), n()],
        targets: [
          { goal: 'Find a line bundle on $\\mathbb P^2$ without any cohomology.', setup: start, check: () => (n() !== 2 ? 'take $\\mathbb P^2$.' : H().h0 ? 'it has sections.' : H().hn ? '$H^2$ is not $0$.' : true), why: '$\\mathcal O(-1)$ and $\\mathcal O(-2)$. They are negative, but their cohomology vanishes completely.' },
          { goal: 'Find a line bundle on $\\mathbb P^3$ for which $H^3$ has the dimension $4$.', setup: start, check: () => (n() !== 3 ? 'take $\\mathbb P^3$.' : H().hn === 4 || `it has the dimension $${H().hn}$.`), why: '$\\mathcal O(-5)$. By Serre duality $H^3(\\mathcal O(-5))$ is dual to $H^0(\\mathcal O(5-4))$, and there are $4$ linear forms.' },
          { goal: 'Find a $d$ in the green region with a last cohomology group that is not $0$.', setup: start, impossible: true, check: () => (d() < -n() ? 'this $d$ is not in the green region.' : 'the last group is $0$.'), why: 'The green region contains exactly the bundles $K\\otimes L$ with $L$ ample. This is the vanishing theorem of Kodaira.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
