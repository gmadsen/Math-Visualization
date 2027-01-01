// ABOUTME: The figures of the page on the crystalline cohomology: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/crystal-planes.mjs for the live figures.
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
const mod = (/** @type {number} */ x, /** @type {number} */ m) => ((x % m) + m) % m;
/** The curve y² = x³ + ax + b modulo p: is it smooth, and the number p + 1 − (number of points). @param {number} p @param {number} a @param {number} b */
export const curve = (p, a, b) => { let t = 0; for (const x of range(0, p - 1)) { const v = mod(x ** 3 + a * x + b, p); if (v) t += range(1, p - 1).some((y) => (y * y) % p === v) ? 1 : -1; } return { smooth: mod(4 * a ** 3 + 27 * b * b, p) !== 0, trace: -t || 0 }; };
/** The number of points P with lP = 0 over the algebraic closure. @param {number} p @param {number} a @param {number} b @param {number} l */
export const torsion = (p, a, b, l) => (l !== p ? l * l : mod(curve(p, a, b).trace, p) ? p : 1);
/** How often p divides n! @param {number} p @param {number} n */
export const factorial = (p, n) => { let s = 0; for (let m = n; m; ) { m = Math.floor(m / p); s += m; } return s; };
/** The line of the multiples of (u, v) modulo p²; null if it is smaller than a line. @param {number} p @param {number} u @param {number} v */
export const line = (p, u, v) => { const q = p * p; if (u % p === 0 && v % p === 0) return null; const points = range(0, q - 1).map((k) => [(k * u) % q, (k * v) % q]), start = points.find((z) => z[0] === 1); return { points, lift: v % p === 0, slope: start ? start[1] : -1 }; };
/** The coefficients of (x³ + ax + b) to the power (p − 1)/2 modulo p. @param {number} p @param {number} a @param {number} b */
export const powers = (p, a, b) => { let c = [1]; for (let i = 0; i < (p - 1) / 2; i += 1) { const n = Array(c.length + 3).fill(0); c.forEach((x, j) => { n[j] = mod(n[j] + b * x, p); n[j + 1] = mod(n[j + 1] + a * x, p); n[j + 3] = mod(n[j + 3] + x, p); }); c = n; } return c; };
const val = (/** @type {number} */ p, /** @type {number} */ n) => { let v = 0, m = n; if (!m) return 99; while (m % p === 0) { m /= p; v += 1; } return v; };
/** The polynomial x⁴ + ax³ + bx² + pax + p²: do all zeros have the size √p, the heights of its points, and the slopes. @param {number} p @param {number} a @param {number} b */
export const slopes = (p, a, b) => { const sized = Math.abs(a) <= 4 * Math.sqrt(p) && a * a - 4 * (b - 2 * p) >= 0 && b + 2 * p >= 2 * Math.sqrt(p) * Math.abs(a), points = [0, val(p, a), val(p, b), val(p, p * a), 2], hull = [0, 1, 2, 3, 4].map((x) => Math.min(...range(0, x).flatMap((i) => range(x, 4).map((j) => (i === j ? points[i] : points[i] + ((points[j] - points[i]) * (x - i)) / (j - i)))))); return { sized, points, hull, list: [1, 2, 3, 4].map((i) => hull[i] - hull[i - 1]) }; };
/** Two heights a, b, a weight w and a line: the total condition, and the condition for the two lines that stay. @param {number} a @param {number} b @param {number} w @param {string} L */
export const admissible = (a, b, w, L) => { const total = a + b === w, one = (L === '1' ? w : 0) <= a, two = (L === '2' ? w : 0) <= b; return { total, one, two, all: total && one && two }; };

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
  // How many points of order ℓ are there?
  torsion: {
    height: 300, last: 250,
    desc: 'A square grid of points, some of them large.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 5, q = 2; const A = slider(fig, 'cs-a', 1, () => change()), B = slider(fig, 'cs-b', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cs-p', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), seen2 = fig.choice('cs-l', () => String(q), (/** @type {string} */ v) => { q = +v; change(); }), ok = () => curve(p, A.v, B.v).smooth, n = () => torsion(p, A.v, B.v, q);
      function draw() {
        seen1(); seen2(); A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const l = lines(fig, 312); if (!ok()) { l(48, 'this curve has a singular', bold('pink')); l(70, 'point, take another one', START); return; } const s = 196 / (q - 1), k = n(); for (const i of range(0, q - 1)) for (const j of range(0, q - 1)) { const on = k === q * q || (j === 0 && (i === 0 || k > 1)), z = /** @type {Pt} */ ([-98 + s * i, -98 + s * j]); if (on) P.dot(z, 8, paint(q === p ? 'yellow' : 'green')); else ring(P, z, 5, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); }
        l(48, `ℓ = ${q}, p = ${p}`, START); l(70, `points: ${k}`, bold(q === p ? 'yellow' : 'green')); l(92, `of ℓ² = ${q * q}`, START); l(126, k === q * q ? 'two directions' : k > 1 ? 'one direction' : 'no direction', BOLD);
      }
      const start = () => { p = 5; q = 2; A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [p, q, A.v, B.v],
        targets: [
          { goal: 'Take $\\ell=p$, and get only one point.', setup: start, check: () => (q !== p ? 'take $\\ell=p$.' : !ok() ? 'the curve has a singular point.' : n() === 1 || `there are $${n()}$ points.`), why: 'For $p=5$ the curves with $a=0$, and for $p=7$ the ones with $b=0$. They are called supersingular.' },
          { goal: 'Take $p=7$ and $\\ell=7$, and get seven points.', setup: start, check: () => (p !== 7 ? 'take $p=7$.' : q !== 7 ? 'take $\\ell=7$.' : !ok() ? 'the curve has a singular point.' : n() === 7 || 'there is only one point.'), why: 'Most curves are of this kind. They are called ordinary.' },
          { goal: 'Take $\\ell=p$, and get more than $p$ points.', setup: start, impossible: true, check: () => (q !== p ? 'take $\\ell=p$.' : !ok() ? 'the curve has a singular point.' : `there ${n() === 1 ? 'is $1$ point' : `are $${n()}$ points`}.`), why: 'Modulo $p$ at least one of the two directions is lost. So the points of order $p^k$ see too little of the curve.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // May we divide by n factorial?
  divide: {
    height: 300, last: 250,
    desc: 'Bars above and below a line, one for each number.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 3; const E = slider(fig, 'cs-e', 1, () => change()), N = slider(fig, 'cs-n', 3, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cs-q', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), h = (/** @type {number} */ n) => n / E.v - factorial(p, n), frac = (/** @type {number} */ x) => { const t = Math.round(x * E.v), g = range(1, E.v).filter((d) => E.v % d === 0 && t % d === 0).pop() || 1; return E.v / g === 1 ? neg(t / g) : `${neg(t / g)}/${E.v / g}`; };
      function draw() {
        seen1(); E.show(String(E.v)); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const u = 8.4; P.path([[-136, -10], [136, -10]], { stroke: paint('mute') }); for (const n of range(1, 16)) { const X = -127.5 + 17 * (n - 1), y = u * h(n), c = h(n) > 0 ? 'green' : 'pink', on = n === N.v; if (h(n) === 0) P.path([[X - 6, -10], [X + 6, -10]], { stroke: paint('pink'), 'stroke-width': 5 }); else P.path(corners(X - 5.5, Math.min(0, y) - 10, 11, Math.abs(y)), { close: 1, fill: wash(c, on ? 75 : 35), stroke: paint(on ? 'yellow' : c), 'stroke-width': on ? 2.6 : 1.2 }); if (on) P.text([X, h(n) > 0 ? -23 : 5], String(n), { ...SMALL, 'font-size': 14 }, 0, 5); }
        const l = lines(fig, 312), g = h(N.v); l(48, `n = ${N.v}`, START); l(70, `height of πⁿ: ${frac(N.v / E.v)}`, START); l(92, `height of n!: ${factorial(p, N.v)}`, START); l(126, `difference: ${frac(g)}`, bold(g > 0 ? 'green' : 'pink'));
      }
      const start = () => { p = 3; E.v = 1; N.v = 3; };
      const goals = fig.goals({
        state: () => [p, E.v, N.v],
        targets: [
          { goal: 'Take $p=2$ and $e=1$, and find an $n\\ge3$ with the difference $1$.', setup: start, check: () => (p !== 2 ? 'take $p=2$.' : E.v !== 1 ? 'take $e=1$.' : N.v < 3 ? 'take a larger $n$.' : h(N.v) === 1 || `the difference is $${h(N.v)}$.`), why: 'The powers of $2$: $n=4,8,16$. For $p=2$ the difference is the number of ones in the binary form of $n$.' },
          { goal: 'Take $p=3$, and get a negative difference.', setup: start, check: () => (p !== 3 ? 'take $p=3$.' : h(N.v) < 0 || 'the difference is not negative.'), why: 'This happens for $e\\ge3$, for example for $e=4$ and $n=3$. Then $\\pi^n/n!$ is not a whole element any more.' },
          { goal: 'Take $e=1$, and get a difference that is $0$ or negative.', setup: start, impossible: true, check: () => (E.v !== 1 ? 'take $e=1$.' : `the difference is $${h(N.v)}$.`), why: 'The height of $n!$ is smaller than $\\frac n{p-1}$, and this is at most $n$. So $p^n/n!$ is always a multiple of $p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where do the lifts differ?
  lifts: {
    height: 300, last: 250,
    desc: 'A square grid of points with a line of points in it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 3; const U = slider(fig, 'cs-u', 1, () => change()), V = slider(fig, 'cs-v', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cs-r', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), X = () => line(p, U.v, V.v);
      function draw() {
        seen1(); U.show(String(U.v)); V.show(String(V.v)); fig.clear(); frame(P, 142, 126); const q = p * p, s = 208 / (q - 1), at = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ ([-104 + s * i, -104 + s * j]), x = X(), set = new Set((x ? x.points : []).map((z) => `${z}`)); for (const i of range(0, q - 1)) for (const j of range(0, q - 1)) { const on = set.has(`${[i, j]}`); P.dot(at(i, j), on ? (p === 3 ? 8 : 4.4) : p === 3 ? 3 : 1.5, paint(on ? (x && x.lift ? 'green' : 'pink') : j % p === 0 ? 'blue' : 'mute')); }
        const l = lines(fig, 312); if (!x) { l(48, 'this is not a line', bold('pink')); return; } l(48, `modulo ${p}: (${U.v % p}, ${V.v % p})`, START); l(70, x.lift ? 'the line of the curve' : 'another line', bold(x.lift ? 'green' : 'pink')); l(104, x.lift ? `the lift with s = ${x.slope}` : 'not a lift', BOLD);
      }
      const start = () => { p = 3; U.v = 1; V.v = 1; };
      const goals = fig.goals({
        state: () => [p, U.v, V.v],
        targets: [
          { goal: 'Take $p=3$, and get the lift with $s=6$.', setup: start, check: () => (p !== 3 ? 'take $p=3$.' : !X() ? 'this is not a line.' : !X().lift ? 'this line does not belong to a lift.' : X().slope === 6 || `this is $s=${X().slope}$.`), why: '$(1,6)$, but also $(2,3)$ and $(4,6)$: a line has several generators.' },
          { goal: 'Take $p=5$, and get a lift with $s\\ne0$ while $u=2$.', setup: start, check: () => (p !== 5 ? 'take $p=5$.' : U.v !== 2 ? 'take $u=2$.' : !X().lift ? 'this line does not belong to a lift.' : X().slope !== 0 || 'this is $s=0$.'), why: '$(2,5)$: half of $5$ modulo $25$ is $15$, so $s=15$.' },
          { goal: 'Take $p=3$, and get a lift with $s=4$.', setup: start, impossible: true, check: () => (p !== 3 ? 'take $p=3$.' : !X() ? 'this is not a line.' : !X().lift ? 'this line does not belong to a lift.' : `this is $s=${X().slope}$.`), why: 'Modulo $3$ the line must be the one of the curve, so $s$ is a multiple of $3$. There are $p$ lifts modulo $p^2$: $s=0,3,6$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we count points without counting?
  trace: {
    height: 300, last: 250,
    desc: 'Bars for the coefficients of a polynomial, one of them yellow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 7; const A = slider(fig, 'cs-c', 1, () => change()), B = slider(fig, 'cs-d', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cs-o', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), X = () => curve(p, A.v, B.v), r = () => powers(p, A.v, B.v)[p - 1];
      function draw() {
        seen1(); A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const l = lines(fig, 312), x = X(); if (!x.smooth) { l(48, 'this curve has a singular', bold('pink')); l(70, 'point, take another one', START); return; } const c = powers(p, A.v, B.v), w = 268 / c.length; P.path([[-136, -88], [136, -88]], { stroke: paint('mute') }); c.forEach((y, i) => { const X0 = -134 + w * i, on = i === p - 1, col = on ? 'yellow' : 'blue'; if (y) P.path(corners(X0 + 1.5, -88, w - 3, (196 * y) / p), { close: 1, fill: wash(col, 45), stroke: paint(col), 'stroke-width': on ? 2.6 : 1.3 }); if (on) P.text([X0 + w / 2, -105], String(i), { ...SMALL, 'font-size': 14 }, 0, 5); });
        l(48, `coefficient of x${sup(p - 1)}: ${r()}`, bold('yellow')); l(82, `points, counted: ${p + 1 - x.trace}`, START); l(104, `t = ${p} + 1 − ${p + 1 - x.trace} = ${neg(x.trace)}`, bold('green')); l(138, `t modulo ${p}: ${mod(x.trace, p)}`, START);
      }
      const start = () => { p = 7; A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [p, A.v, B.v],
        targets: [
          { goal: 'Take $p=11$, and get a curve whose yellow coefficient is $0$.', setup: start, check: () => (p !== 11 ? 'take $p=11$.' : !X().smooth ? 'the curve has a singular point.' : r() === 0 || `the coefficient is $${r()}$.`), why: 'For example $a=0$ or $b=0$. Then there are exactly $12$ points.' },
          { goal: 'Take $p=7$, and get a curve with $t=-4$.', setup: start, check: () => (p !== 7 ? 'take $p=7$.' : !X().smooth ? 'the curve has a singular point.' : X().trace === -4 || `here $t=${X().trace}$.`), why: 'It has $12$ points, and the yellow coefficient is $3$, because $-4\\equiv3$ modulo $7$.' },
          { goal: 'Get a curve whose yellow coefficient is $0$, but whose number of points is not $p+1$.', setup: start, impossible: true, check: () => (!X().smooth ? 'the curve has a singular point.' : r() ? `the coefficient is $${r()}$.` : 'there are $p+1$ points.'), why: 'The coefficient is $0$ if $p$ divides $t$. But $|t|\\le2\\sqrt p\\lt p$ for $p\\ge5$. So $t=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which slopes are possible?
  slopes: {
    height: 300, last: 250,
    desc: 'A polygon above another polygon.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 2; const A = slider(fig, 'cs-f', 1, () => change()), B = slider(fig, 'cs-g', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cs-h', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), X = () => slopes(p, A.v, B.v), has = (/** @type {string} */ s) => X().list.join() === s;
      function draw() {
        seen1(); A.show(neg(A.v)); B.show(neg(B.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ i, /** @type {number} */ y) => /** @type {Pt} */ ([-116 + 58 * i, -86 + 52 * y]), x = X(), l = lines(fig, 312); for (const i of range(0, 4)) { P.path([at(i, 0), at(i, 3.7)], { stroke: paint('line') }); P.text([at(i, 0)[0], -106], String(i), { ...SMALL, 'font-size': 14 }, 0, 5); } for (const y of range(0, 3)) P.path([at(0, y), at(4, y)], { stroke: paint('line') }); P.path([at(0, 0), at(2, 0), at(4, 2)], { fill: 'none', stroke: paint('mute'), 'stroke-width': 3, 'stroke-dasharray': '6 5' }); if (!x.sized) { l(48, 'not all zeros have', bold('pink')); l(70, 'the size √p', bold('pink')); return; } P.path(x.hull.map((y, i) => at(i, y)), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); x.points.forEach((y, i) => { if (y < 3.8) P.dot(at(i, y), 6, paint('blue')); });
        const t = (/** @type {number} */ y) => (y === 0.5 ? '½' : String(y)); l(48, 'the zeros have the heights', START); l(70, x.list.map(t).join(', '), bold('yellow')); l(104, x.hull[2] === 0 ? 'ordinary' : x.hull[2] === 1 ? 'supersingular' : 'between the two', BOLD);
      }
      const start = () => { p = 2; A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [p, A.v, B.v],
        targets: [
          { goal: 'Get the heights $0,\\frac12,\\frac12,1$.', setup: start, check: () => (!X().sized ? 'the zeros have the wrong size.' : has('0,0.5,0.5,1') || 'these are other heights.'), why: '$p$ divides $b$, but not $a$. For example $p=2$, $a=1$, $b=2$.' },
          { goal: 'Take $p=3$, and get only the height $\\frac12$, with $a\\ne0$.', setup: start, check: () => (p !== 3 ? 'take $p=3$.' : !X().sized ? 'the zeros have the wrong size.' : !has('0.5,0.5,0.5,0.5') ? 'these are other heights.' : A.v !== 0 || 'take $a\\ne0$.'), why: 'For example $a=3$ and $b=6$. Here $p$ divides $a$ and $b$.' },
          { goal: 'Get a zero with the height $\\frac13$.', setup: start, impossible: true, check: () => (!X().sized ? 'the zeros have the wrong size.' : 'there is no height $\\frac13$.'), why: 'The corners of the yellow polygon have whole coordinates, so three zeros would have this height. By symmetry three others would have the height $\\frac23$. But there are only four.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which data come from a representation?
  balance: {
    height: 300, last: 250,
    desc: 'Two axes, a line and the heights of three numbers.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let L = '1'; const A = slider(fig, 'cs-i', 1, () => change()), B = slider(fig, 'cs-j', 1, () => change()), W = slider(fig, 'cs-w', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cs-t', () => L, (/** @type {string} */ v) => { L = v; change(); }), X = () => admissible(A.v, B.v, W.v, L), say = () => (!X().total ? '$a+b$ is not $w$.' : !X().one ? 'the first axis breaks the rule.' : 'the second axis breaks the rule.');
      function draw() {
        seen1(); A.show(String(A.v)); B.show(String(B.v)); W.show(String(W.v)); fig.clear(); frame(P, 142, 126); const x = X(); P.path([[-120, 0], [120, 0]], { stroke: paint(x.one ? 'green' : 'pink'), 'stroke-width': 2.4 }); P.path([[0, -108], [0, 108]], { stroke: paint(x.two ? 'green' : 'pink'), 'stroke-width': 2.4 }); const d = L === '1' ? [1, 0] : L === '2' ? [0, 1] : [0.8, 0.6]; P.path([[-112 * d[0], -100 * d[1]], [112 * d[0], 100 * d[1]]], { stroke: paint('yellow'), 'stroke-width': 7, opacity: 0.55 }); P.text([104, -18], `a = ${A.v}`, { ...NUM, 'font-size': 16 }, 0, 5); P.text([-30, 104], `b = ${B.v}`, { ...NUM, 'font-size': 16 }, 0, 5);
        const l = lines(fig, 312), c = (/** @type {boolean} */ t) => bold(t ? 'green' : 'pink'); l(48, `total: a + b = ${A.v + B.v}, w = ${W.v}`, c(x.total)); l(82, `first axis: ${L === '1' ? W.v : 0} ${x.one ? '≤' : '>'} ${A.v}`, c(x.one)); l(104, `second axis: ${L === '2' ? W.v : 0} ${x.two ? '≤' : '>'} ${B.v}`, c(x.two)); l(138, x.all ? 'allowed' : 'not allowed', BOLD);
      }
      const start = () => { L = '1'; A.v = 1; B.v = 1; W.v = 1; };
      const goals = fig.goals({
        state: () => [+L, A.v, B.v, W.v],
        targets: [
          { goal: 'Let all conditions hold with $a=1$ and $b=2$.', setup: start, check: () => (A.v !== 1 ? 'take $a=1$.' : B.v !== 2 ? 'take $b=2$.' : X().all || say()), why: '$w=3$, and the yellow line must not be an axis.' },
          { goal: 'Let all conditions hold while the yellow line is the second axis, with $w=2$.', setup: start, check: () => (L !== '2' ? 'choose the second axis.' : W.v !== 2 ? 'take $w=2$.' : X().all || say()), why: '$a=0$ and $b=2$. Then the two axes have nothing to do with each other, and the representation is a sum of two.' },
          { goal: 'Let all conditions hold while the yellow line is the first axis, with $b\\ge1$.', setup: start, impossible: true, check: () => (L !== '1' ? 'choose the first axis.' : B.v < 1 ? 'take $b\\ge1$.' : say()), why: 'We would need $w=a+b$ and $w\\le a$. This is impossible for $b\\ge1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
