// ABOUTME: The figures of the page on the unit theorem of Dirichlet: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/unit-planes.mjs for the live figures.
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
/** The number a + b√d: its norm and the logarithms of its two sizes. @param {number} d @param {number} a @param {number} b */
export const element = (d, a, b) => { const r = Math.sqrt(d); return { norm: a * a - d * b * b, sizes: [Math.abs(a + b * r), Math.abs(a - b * r)], logs: [Math.log(Math.abs(a + b * r)), Math.log(Math.abs(a - b * r))] }; };
/** The field of a root of x³ + px + q: real roots, pairs of complex roots and the rank of the units, or a whole root if the polynomial splits. @param {number} p @param {number} q */
export const cubic = (p, q) => { const disc = -4 * p ** 3 - 27 * q * q, whole = range(-6, 6).find((x) => x ** 3 + p * x + q === 0), real = disc > 0 ? 3 : 1; return { disc, whole, real, pairs: (3 - real) / 2, rank: real + (3 - real) / 2 - 1 }; };
const ROOTS = [1, 2, 4].map((k) => 2 * Math.cos((2 * Math.PI * k) / 9)), ONE = ROOTS.map((x) => Math.log(Math.abs(x))), TWO = ROOTS.map((x) => Math.log(Math.abs(x - 1)));
/** The logarithms of the unit rᵃ(r − 1)ᵇ, where r is a root of x³ − 3x + 1. @param {number} a @param {number} b */
export const logs = (a, b) => ONE.map((x, i) => a * x + b * TWO[i]);
export const REGULATOR = Math.abs(ONE[0] * TWO[1] - ONE[1] * TWO[0]);
/** The quadratic character with the discriminant D. @param {number} D @param {number} n */
export const character = (D, n) => { const mod = (/** @type {number} */ m) => ((D % m) + m) % m; let r = 1, m = n; for (let p = 2; p <= m; p += 1) while (m % p === 0) { m /= p; if (mod(p) === 0) return 0; if (p === 2) r *= mod(8) === 1 || mod(8) === 7 ? 1 : -1; else { let t = 1; for (let i = 0; i < (p - 1) / 2; i += 1) t = (t * mod(p)) % p; r *= t === 1 ? 1 : -1; } } return r; };
/** Quadratic fields: class number, regulator and the number of roots of unity. */
export const FIELDS = /** @type {Record<string, { h: number, R: number, w: number }>} */ ({ '-3': { h: 1, R: 1, w: 6 }, '-4': { h: 1, R: 1, w: 4 }, '-23': { h: 3, R: 1, w: 2 }, '-163': { h: 1, R: 1, w: 2 }, 5: { h: 1, R: Math.log((1 + Math.sqrt(5)) / 2), w: 2 }, 12: { h: 1, R: Math.log(2 + Math.sqrt(3)), w: 2 }, 40: { h: 2, R: Math.log(3 + Math.sqrt(10)), w: 2 } });
export const limit = (/** @type {string} */ D) => { const { h, R, w } = FIELDS[D]; return ((+D > 0 ? 4 : 2 * Math.PI) * h * R) / (w * Math.sqrt(Math.abs(+D))); };
/** The numbers of ideals of norm 1, …, 200, and their means up to N. */
export const ideals = (/** @type {string} */ D) => { const X = range(1, 200).map((n) => character(+D, n)), count = range(1, 200).map((n) => range(1, n).reduce((s, m) => s + (n % m ? 0 : X[m - 1]), 0)); let s = 0; return { count, mean: count.map((c, i) => (s += c) / (i + 1)) }; };
/** The first ten fractions p/q of the continued fraction of √d, with p² − dq². @param {number} d */
export const fractions = (d) => { const a0 = Math.floor(Math.sqrt(d)); let m = 0, k = 1, a = a0, [p0, q0, p, q] = [1, 0, a0, 1]; const L = [{ p, q, value: p * p - d * q * q }]; if (a0 * a0 === d) return L; for (let i = 0; i < 9; i += 1) { m = k * a - m; k = (d - m * m) / k; a = Math.floor((a0 + m) / k); [p0, q0, p, q] = [p, q, a * p + p0, a * q + q0]; const next = (d - (k * a - m) ** 2) / k; L.push({ p, q, value: i % 2 ? -next : next }); } return L; };
/** Is n a product of primes from the list? @param {number} n @param {number[]} S */
export const smooth = (n, S) => { let m = n; for (const p of S) while (m % p === 0) m /= p; return m === 1; };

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
  // Where do the units lie?
  line: {
    height: 300, last: 250,
    desc: 'A point in a plane with two logarithmic axes and a slanted line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let d = 2; const A = slider(fig, 'ud-a', 2, () => change()), B = slider(fig, 'ud-b', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('ud-d', () => String(d), (/** @type {string} */ v) => { d = +v; change(); }), X = () => element(d, A.v, B.v), none = () => !A.v && !B.v;
      function draw() {
        seen1(); A.show(String(A.v)); B.show(neg(B.v)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const u = 41; P.path([[-122, 122], [122, -122]], { stroke: paint('yellow'), 'stroke-width': 2 }); for (let a = 0; a <= 7; a += 1) for (let b = -4; b <= 4; b += 1) { if (!a && !b) continue; const e = element(d, a, b); if (Math.abs(e.norm) === 1) P.dot([u * e.logs[0], u * e.logs[1]], 4, paint('green')); } const l = lines(fig, 312); if (none()) { l(48, 'choose a number other than 0', bold('pink')); return; } const e = X(), on = Math.abs(e.norm) === 1; P.dot([u * e.logs[0], u * e.logs[1]], 7.5, paint(on ? 'green' : 'pink'));
        l(48, `norm: ${neg(e.norm)}`, bold(on ? 'green' : 'pink')); l(70, `first size: ${dec(e.sizes[0], 3)}`, START); l(92, `second size: ${dec(e.sizes[1], 3)}`, START); l(126, on ? 'a unit' : 'not a unit', BOLD);
      }
      const start = () => { d = 2; A.v = 2; B.v = 1; };
      const goals = fig.goals({
        state: () => [d, A.v, B.v],
        targets: [
          { goal: 'Take $\\sqrt2$, and find a unit whose first size is above $5$.', setup: start, check: () => (d !== 2 ? 'take $\\sqrt2$.' : none() ? '$0$ is not a unit.' : Math.abs(X().norm) !== 1 ? 'this is not a unit.' : X().sizes[0] > 5 || `its first size is $${dec(X().sizes[0], 3)}$.`), why: '$3+2\\sqrt2=(1+\\sqrt2)^2$. Its first size is $5.828$ and its second one $0.172$.' },
          { goal: 'Take $\\sqrt6$, and find a unit other than $1$.', setup: start, check: () => (d !== 6 ? 'take $\\sqrt6$.' : none() ? '$0$ is not a unit.' : Math.abs(X().norm) !== 1 ? 'this is not a unit.' : B.v !== 0 || 'this is the unit $1$.'), why: '$5+2\\sqrt6$ or $5-2\\sqrt6$, since $25-6\\cdot4=1$.' },
          { goal: 'Take $\\sqrt2$, and find a unit whose first size lies between $1.1$ and $2.4$.', setup: start, impossible: true, check: () => (d !== 2 ? 'take $\\sqrt2$.' : none() ? '$0$ is not a unit.' : Math.abs(X().norm) !== 1 ? 'this is not a unit.' : `its first size is $${dec(X().sizes[0], 3)}$.`), why: 'The units are $\\pm(1+\\sqrt2)^n$. So their first sizes are the powers of $2.414$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many directions do the units have?
  roots: {
    height: 300, last: 250,
    desc: 'The graph of a cubic polynomial with its real zeros.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'ud-p', 1, () => change()), B = slider(fig, 'ud-q', 1, () => change()); const change = () => { goals.update(); draw(); }; const X = () => cubic(A.v, B.v), ok = () => X().whole === undefined;
      function draw() {
        A.show(neg(A.v)); B.show(neg(B.v)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const f = (/** @type {number} */ x) => x ** 3 + A.v * x + B.v, u = 42, v = 9; let run = /** @type {Pt[]} */ ([]); const put = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 }); run = []; }; let last = f(-3.2); for (const i of range(0, 640)) { const x = -3.2 + i / 100, y = f(x); if (Math.abs(v * y) < 118) run.push([u * x, v * y]); else put(); if (i && last * y <= 0 && last !== 0) P.dot([u * (x - 0.005), 0], 6.5, paint('yellow')); last = y; } put();
        const l = lines(fig, 312), c = X(); if (!ok()) { l(48, `x = ${neg(/** @type {number} */ (c.whole))} is a zero,`, bold('pink')); l(70, 'so the polynomial splits', START); } else { l(48, `real zeros: ${c.real}`, bold('yellow')); l(70, `pairs of complex zeros: ${c.pairs}`, START); l(104, `directions: ${c.real} + ${c.pairs} − 1 = ${c.rank}`, bold('green')); }
      }
      const start = () => { A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Get a field with two directions of units.', setup: start, check: () => (!ok() ? 'the polynomial splits.' : X().rank === 2 || 'there is only one direction.'), why: 'For example $x^3-3x+1$. There are three real zeros and no complex ones.' },
          { goal: 'Take $p=-3$, and get a field with one direction.', setup: start, check: () => (A.v !== -3 ? 'take $p=-3$.' : !ok() ? 'the polynomial splits.' : X().rank === 1 || 'there are two directions.'), why: '$q$ above $2$ or below $-2$. The curve is moved up or down until two real zeros meet and become complex.' },
          { goal: 'Get a field with no direction at all.', setup: start, impossible: true, check: () => (!ok() ? 'the polynomial splits.' : `there ${X().rank === 1 ? 'is one direction' : 'are two directions'}.`), why: 'A cubic polynomial always has a real zero. So the number is $1+1-1$ or $3+0-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which units generate all others?
  mesh: {
    height: 300, last: 250,
    desc: 'A lattice in the plane with two arrows and the area between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'ud-e', 2, () => change()), B = slider(fig, 'ud-f', 0, () => change()), C = slider(fig, 'ud-g', 0, () => change()); const change = () => { goals.update(); draw(); }; const det = () => Math.abs(A.v - B.v * C.v), at = (/** @type {number} */ a, /** @type {number} */ b) => { const [x, y, z] = logs(a, b); return /** @type {Pt} */ ([(18 * (x - y)) / Math.SQRT2, (-18 * (x + y - 2 * z)) / Math.sqrt(6)]); };
      function draw() {
        A.show(String(A.v)); B.show(neg(B.v)); C.show(neg(C.v)); fig.clear(); frame(P, 142, 126); for (const a of range(-9, 9)) for (const b of range(-9, 9)) { const z = at(a, b); if (Math.abs(z[0]) < 134 && Math.abs(z[1]) < 118) P.dot(z, 3, paint('mute')); } const u = at(A.v, B.v), v = at(C.v, 1), s = at(A.v + C.v, B.v + 1); if (det()) P.path([[0, 0], u, s, v], { close: 1, fill: wash(det() === 1 ? 'green' : 'pink', 34), stroke: 'none' }); if (A.v || B.v) go(P, [0, 0], u, 0, 'blue', 3); go(P, [0, 0], v, 0, 'yellow', 3);
        const l = lines(fig, 312), pow = (/** @type {number} */ a, /** @type {number} */ b) => [a ? `r${a === 1 ? '' : sup(a)}` : '', b ? `(r−1)${b === 1 ? '' : sup(b)}` : ''].join('') || '1'; l(48, `first unit: ${pow(A.v, B.v)}`, bold('blue')); l(70, `second unit: ${pow(C.v, 1)}`, bold('yellow')); l(104, `area: ${det()} · R`, bold(det() === 1 ? 'green' : 'pink')); l(126, `= ${dec(det() * REGULATOR, 3)}`, START);
      }
      const start = () => { A.v = 2; B.v = 0; C.v = 0; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Take $a=2$, and get two units that generate all others.', setup: start, check: () => (A.v !== 2 ? 'take $a=2$.' : det() === 1 || `the area is $${det()}\\cdot R$.`), why: '$b=1$ and $c=1$, or $b=c=-1$. The corners of the green shape are the only points of the lattice in it.' },
          { goal: 'Get the area $4R$.', setup: start, check: () => (det() === 4 || `the area is $${det()}\\cdot R$.`), why: 'For example $a=2$, $b=2$, $c=-1$. These two units generate only one quarter of the lattice.' },
          { goal: 'Get an area that is smaller than $R$, but not $0$.', setup: start, impossible: true, check: () => (`the area is $${det()}\\cdot R$.`), why: 'The area is $|a-bc|\\cdot R$, and $a-bc$ is a whole number. So $R$ is the smallest area, and it depends only on the field.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does the number of ideals approach?
  ideals: {
    height: 300, last: 250,
    desc: 'A curve that comes closer and closer to a horizontal line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let D = '-4'; const N = slider(fig, 'ud-n', 50, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('ud-k', () => D, (/** @type {string} */ v) => { D = v; change(); }), X = () => ideals(D), prime = () => N.v > 1 && range(2, 14).every((p) => p >= N.v || N.v % p !== 0);
      function draw() {
        seen1(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const x = X(), L = limit(D), u = 88, px = (/** @type {number} */ n) => -134 + 1.33 * n, py = (/** @type {number} */ t) => -94 + u * t; P.path([[-134, -94], [134, -94]], { stroke: paint('mute') }); for (const n of [50, 100, 150, 200]) P.text([Math.min(px(n), 122), -112], String(n), { ...SMALL, 'font-size': 14 }, 0, 5); P.path(x.mean.map((t, i) => /** @type {Pt} */ ([px(i + 1), py(t)])), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.4 }); P.path([[-134, py(L)], [134, py(L)]], { stroke: paint('yellow'), 'stroke-width': 2.2, 'stroke-dasharray': '6 4' }); P.dot([px(N.v), py(x.mean[N.v - 1])], 6, paint('blue'));
        const l = lines(fig, 312), F = FIELDS[D]; l(48, `ideals with norm ${N.v}: ${x.count[N.v - 1]}`, START); l(70, `mean up to ${N.v}: ${dec(x.mean[N.v - 1], 3)}`, bold('blue')); l(92, `limit: ${dec(L, 3)}`, bold('yellow')); l(126, `h = ${F.h}, R = ${dec(F.R, 3)}, w = ${F.w}`, START);
      }
      const start = () => { D = '-4'; N.v = 50; };
      const goals = fig.goals({
        state: () => [+D, N.v],
        targets: [
          { goal: 'Take a real field, $D\\gt0$, and get a mean above $1$ for an $N$ of at least $100$.', setup: start, check: () => (+D < 0 ? 'take $D\\gt0$.' : N.v < 100 ? 'take a larger $N$.' : X().mean[N.v - 1] > 1 || `the mean is $${dec(X().mean[N.v - 1], 3)}$.`), why: '$D=40$. Here the class number is $2$, and the regulator is larger than for $5$ and $12$.' },
          { goal: 'Take $D=-163$, and find the smallest prime that is the norm of an ideal.', setup: start, check: () => (D !== '-163' ? 'take $D=-163$.' : !prime() ? 'this is not a prime.' : X().count[N.v - 1] === 0 ? 'no ideal has this norm.' : N.v === 41 || 'there is a smaller one.'), why: '$41$. Before that only the squares are norms. This is why $n^2+n+41$ is prime for $n=0,\\dots,39$.' },
          { goal: 'Take $D=-163$, and find an $N$ of at least $50$ with a mean above $0.5$.', setup: start, impossible: true, check: () => (D !== '-163' ? 'take $D=-163$.' : N.v < 50 ? 'take a larger $N$.' : `the mean is $${dec(X().mean[N.v - 1], 3)}$.`), why: 'The mean stays near its limit $\\frac{\\pi}{\\sqrt{163}}\\approx0.246$. The large discriminant stands below the line, and $h$ and $R$ are only $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How do we find the first unit?
  steps: {
    height: 300, last: 250,
    desc: 'Bars above and below a line for the fractions of a continued fraction.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const D = slider(fig, 'ud-m', 3, () => change()), K = slider(fig, 'ud-s', 0, () => change()); const change = () => { goals.update(); draw(); }; const X = () => fractions(D.v), sq = () => Number.isInteger(Math.sqrt(D.v)), x = () => X()[Math.min(K.v, X().length - 1)];
      function draw() {
        D.show(String(D.v)); K.show(String(K.v)); fig.clear(); frame(P, 142, 126); const l = lines(fig, 312); if (sq()) { l(48, `√${D.v} is a whole number`, bold('pink')); return; } P.path([[-134, 0], [134, 0]], { stroke: paint('mute') }); X().forEach((f, i) => { const X0 = -121.5 + 27 * i, h = 9.6 * f.value, one = Math.abs(f.value) === 1, c = one ? 'green' : 'blue'; P.path(corners(X0 - 8, Math.min(0, h), 16, Math.abs(h)), { close: 1, fill: wash(c, i === K.v ? 75 : 35), stroke: paint(i === K.v ? 'yellow' : c), 'stroke-width': i === K.v ? 2.8 : 1.4 }); P.text([X0, f.value > 0 ? -14 : 14], String(i), { ...SMALL, 'font-size': 13 }, 0, 5); });
        const f = x(); l(48, `p = ${big(f.p)}`, START); l(70, `q = ${big(f.q)}`, START); l(104, `p² − ${D.v}q² = ${neg(f.value)}`, bold(Math.abs(f.value) === 1 ? 'green' : 'blue'));
      }
      const start = () => { D.v = 3; K.v = 0; };
      const goals = fig.goals({
        state: () => [D.v, K.v],
        targets: [
          { goal: 'Take $d=31$, and find a unit.', setup: start, check: () => (D.v !== 31 ? 'take $d=31$.' : Math.abs(x().value) === 1 || `the value is $${x().value}$.`), why: 'The step $7$: $1520+273\\sqrt{31}$. No smaller whole numbers solve $p^2-31q^2=\\pm1$ with $q\\ge1$.' },
          { goal: 'Get the value $-1$ for a $d$ above $20$.', setup: start, check: () => (D.v <= 20 ? 'take a larger $d$.' : sq() ? 'this $d$ is a square.' : x().value === -1 || `the value is $${x().value}$.`), why: 'For example $5^2-26=-1$, or $70^2-29\\cdot13^2=-1$ at the step $4$.' },
          { goal: 'Take $d=7$, and get the value $-1$.', setup: start, impossible: true, check: () => (D.v !== 7 ? 'take $d=7$.' : `the value is $${x().value}$.`), why: 'Modulo $4$ we have $p^2-7q^2\\equiv p^2+q^2$, and a sum of two squares is never $3$ modulo $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is the next number of the same kind?
  neighbors: {
    height: 300, last: 250,
    desc: 'A grid of products of small primes.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let S = '3'; const A = slider(fig, 'ud-x', 1, () => change()), B = slider(fig, 'ud-y', 1, () => change()), C = slider(fig, 'ud-z', 0, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('ud-t', () => S, (/** @type {string} */ v) => { S = v; change(); }), list = () => (S === '3' ? [2, 3] : [2, 3, 5]), c = () => (S === '3' ? 0 : C.v), N = () => 2 ** A.v * 3 ** B.v * 5 ** c(), ok = () => smooth(N() + 1, list());
      function draw() {
        seen1(); A.show(String(A.v)); B.show(String(B.v)); C.show(S === '3' ? 'not used' : String(C.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-96 + 36 * a, -78 + 42 * b]); for (const a of range(0, 6)) for (const b of range(0, 4)) { const good = smooth(2 ** a * 3 ** b * 5 ** c() + 1, list()); P.dot(at(a, b), good ? 8 : 4, paint(good ? 'green' : 'mute')); } ring(P, at(A.v, B.v), 14, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.6 }); for (const a of range(0, 6)) P.text([at(a, 0)[0], -108], String(a), { ...SMALL, 'font-size': 14 }, 0, 5); for (const b of range(0, 4)) P.text([-126, at(0, b)[1]], String(b), { ...SMALL, 'font-size': 14 }, 0, 5);
        const l = lines(fig, 312), n = N() + 1, rest = (() => { let m = n; /** @type {string[]} */ const t = []; for (let p = 2; p * p <= m; p += 1) { let e = 0; while (m % p === 0) { m /= p; e += 1; } if (e) t.push(`${p}${e > 1 ? sup(e) : ''}`); } if (m > 1) t.push(big(m)); return t.join(' × '); })(); l(48, `N = ${big(N())}`, bold('yellow')); l(70, `N + 1 = ${big(n)}`, START); l(92, `= ${rest}`, bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { S = '3'; A.v = 1; B.v = 1; C.v = 0; };
      const goals = fig.goals({
        state: () => [+S, A.v, B.v, C.v],
        targets: [
          { goal: 'Take the primes $2,3$, and find the largest green $N$.', setup: start, check: () => (S !== '3' ? 'take only $2$ and $3$.' : !ok() ? '$N+1$ has another prime.' : N() === 8 || 'there is a larger one.'), why: '$N=8$ and $N+1=9$. The green points are $1,2,3,8$, and it is proved that there are no more.' },
          { goal: 'Take the primes $2,3,5$, and find a green $N$ above $50$.', setup: start, check: () => (S !== '5' ? 'take $2,3,5$.' : !ok() ? '$N+1$ has another prime.' : N() > 50 || 'take a larger $N$.'), why: '$80=2^4\\cdot5$ and $81=3^4$. This is the last pair for these three primes.' },
          { goal: 'Take the primes $2,3$, and find a green $N$ above $8$.', setup: start, impossible: true, check: () => (S !== '3' ? 'take only $2$ and $3$.' : N() <= 8 ? 'take a larger $N$.' : '$N+1$ has another prime.'), why: 'One of the two numbers is a power of $2$, and the other one a power of $3$. Levi ben Gerson proved around 1342 that $8$ and $9$ are the last such neighbours.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
