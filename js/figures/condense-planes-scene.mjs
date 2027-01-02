// ABOUTME: The figures of the page on condensed mathematics: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/condense-planes.mjs for the live figures.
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
/** Sequences with the limit 0 or without one; from the step m on the last kind is constant. @param {string} k @param {number} m @param {number} i */
export const term = (k, m, i) => (k === 'near' ? 1 / i : k === 'jump' ? (i % 2 ? 1 : 0) : i < m ? 1 / i : 0);
/** Does the sequence with the limit 0 define a continuous map, for the usual or the discrete topology? @param {string} k @param {string} t */
export const continuous = (k, t) => k === 'stop' || (k === 'near' && t === 'u');
/** The first n binary digits give a step function. Its largest distance from the map that reads all digits, or only the first three. @param {string} k @param {number} n */
export const gap = (k, n) => (k === 'all' ? 2 ** -n : k === 'three' ? Math.max(0, 2 ** -n - 2 ** -3) : 0);
const height = (/** @type {number} */ x) => { let v = 0, m = Math.abs(x); if (!m) return 99; while (m % 2 === 0) { m /= 2; v += 1; } return v; };
const TERMS = /** @type {Record<string, (k: number) => number>} */ ({ one: (k) => 1 / k, half: (k) => 2 ** -k, two: (k) => 2 ** k, fact: (k) => range(1, k).reduce((a, b) => a * b, 1) });
/** The sizes of the first ten terms of a series, as real numbers or 2-adic numbers. @param {string} k @param {string} t */
export const sizes = (k, t) => range(1, 10).map((i) => (t === 'r' ? TERMS[k](i) : k === 'one' ? 2 ** height(i) : k === 'half' ? 2 ** i : 2 ** -height(TERMS[k](i))));
export const series = (/** @type {string} */ k, /** @type {string} */ t) => ({ zero: t === 'r' ? k === 'one' || k === 'half' : k === 'two' || k === 'fact', sum: t === 'r' ? k === 'half' : k === 'two' || k === 'fact' });
/** The point of the curve |x|^p + |y|^p = 1 in the direction of the angle s. @param {number} p @param {number} s */
export const onBall = (p, s) => { const c = Math.cos(s), d = Math.sin(s), r = (Math.abs(c) ** p + Math.abs(d) ** p) ** (-1 / p); return [r * c, r * d]; };
export const size = (/** @type {number} */ p, /** @type {number[]} */ v) => Math.abs(v[0]) ** p + Math.abs(v[1]) ** p;
/** The value a₀ + a₁/2 + a₂/4 + a₃/8 and its weight with the number r. @param {number[]} a @param {number} r */
export const digits = (a, r) => ({ value: a.reduce((s, x, i) => s + x / 2 ** i, 0), weight: a.reduce((s, x, i) => s + Math.abs(x) * r ** i, 0) });
/** The heights of the terms of a power series over the 2-adic numbers at a point of height b. @param {string} k @param {number} b */
export const heights = (k, b) => range(0, 16).map((n) => (k === 'one' ? 0 : k === 'pow' ? n : k === 'exp' ? -range(1, 5).reduce((s, j) => s + Math.floor(n / 2 ** j), 0) : Math.floor((n * n) / 4)) + n * b);
export const converges = (/** @type {string} */ k, /** @type {number} */ b) => (k === 'one' ? b > 0 : k === 'pow' ? b > -1 : k === 'exp' ? b > 1 : true);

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
  // Is this a continuous family of points?
  probe: {
    height: 300, last: 250,
    desc: 'Points of a sequence over its steps, and a point for the limit.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'stop', t = 'd'; const M = slider(fig, 'cm-m', 6, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cm-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), seen2 = fig.choice('cm-t', () => t, (/** @type {string} */ v) => { t = v; change(); }), ok = () => continuous(k, t);
      function draw() {
        seen1(); seen2(); M.show(k === 'stop' ? String(M.v) : 'not used'); fig.clear(); frame(P, 142, 126); P.path([[-136, -80], [136, -80]], { stroke: paint('mute') }); const X = (/** @type {number} */ i) => 108 - 232 / i ** 0.72, y = (/** @type {number} */ v) => -80 + 165 * v; for (const i of range(1, 40)) P.dot([X(i), y(term(k, M.v, i))], i < 12 ? 5 : 3.2, paint('blue')); P.dot([108, -80], 8, paint(ok() ? 'green' : 'pink')); for (const i of [1, 2, 3, 5]) P.text([X(i), -100], String(i), { ...SMALL, 'font-size': 14 }, 0, 5); P.text([108, -102], '∞', { ...SMALL, 'font-size': 18 }, 0, 6);
        const l = lines(fig, 312); l(48, t === 'u' ? 'usual topology' : 'discrete topology', START); l(82, ok() ? 'the map is continuous' : 'the map is not continuous', bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { k = 'stop'; t = 'd'; M.v = 6; };
      const goals = fig.goals({
        state: () => [k === 'near' ? 0 : k === 'jump' ? 1 : 2, t === 'u' ? 1 : 0, M.v],
        targets: [
          { goal: 'Let the map be continuous for the discrete topology, with more than $8$ steps before it stops.', setup: start, check: () => (t !== 'd' ? 'take the discrete topology.' : !ok() ? 'the map is not continuous.' : M.v > 8 || 'it stops earlier.'), why: 'In the discrete topology each point is a neighborhood of itself. So the sequence must be constant from some step on.' },
          { goal: 'Take the usual topology, and get a map that is not continuous.', setup: start, check: () => (t !== 'u' ? 'take the usual topology.' : !ok() || 'the map is continuous.'), why: 'The sequence $1,0,1,0,\\dots$ has no limit.' },
          { goal: 'Get a map that is continuous for the discrete topology, but not for the usual one.', setup: start, impossible: true, check: () => (continuous(k, 'd') ? 'it is continuous for both.' : 'it is not continuous for the discrete one.'), why: 'If a map into the discrete set is continuous, it stays continuous for each other topology on the same points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is the map locally constant?
  steps: {
    height: 300, last: 250,
    desc: 'A staircase with a step function above the points of a Cantor set.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'all'; const N = slider(fig, 'cm-n', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cm-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), g = () => gap(k, N.v);
      function draw() {
        seen1(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const D = 7, pos = (/** @type {number} */ c, /** @type {number} */ d) => range(1, d).reduce((s, i) => s + ((c >> (d - i)) & 1 ? 2 / 3 ** i : 0), 0), X = (/** @type {number} */ x) => -128 + 256 * x, y = (/** @type {number} */ v) => -84 + 180 * v, read = (/** @type {number} */ c, /** @type {number} */ d, /** @type {number} */ m) => Math.floor(c / 2 ** (d - m)) / 2 ** m; for (const c of range(0, 2 ** N.v - 1)) { const a = pos(c, N.v), m = k === 'all' ? N.v : Math.min(3, N.v), h = y(read(c, N.v, m)); P.path([[X(a) - 2, h], [X(a + 3 ** -N.v) + 2, h]], { stroke: paint('yellow'), 'stroke-width': 5 }); } for (const c of range(0, 2 ** D - 1)) { const x = X(pos(c, D) + 3 ** -D / 2); P.dot([x, y(read(c, D, k === 'all' ? D : 3))], 2.6, paint('blue')); P.path([[x, -104], [x, -98]], { stroke: paint('blue'), 'stroke-width': 1.6 }); }
        const l = lines(fig, 312); l(48, `pieces: ${2 ** N.v}`, bold('yellow')); l(82, g() < 1e-12 ? 'largest distance: 0' : `largest distance: ${dec(g(), 4)}`, bold(g() < 1e-12 ? 'green' : 'pink')); l(104, g() < 1e-12 ? 'the map is locally constant' : '', START);
      }
      const start = () => { k = 'all'; N.v = 1; };
      const goals = fig.goals({
        state: () => [k === 'all' ? 0 : 1, N.v],
        targets: [
          { goal: 'Read only three digits, and make the distance $0$.', setup: start, check: () => (k !== 'three' ? 'read only three digits.' : g() < 1e-12 || `the distance is $${dec(g(), 3)}$.`), why: '$n=3$ or more. On each of the eight pieces the map is constant.' },
          { goal: 'Read all digits, and get a distance of less than $0.05$.', setup: start, check: () => (k !== 'all' ? 'read all digits.' : g() < 0.05 || `the distance is $${dec(g(), 4)}$.`), why: '$n=5$: $\\frac1{32}$. Each continuous map is as close as we want to locally constant ones.' },
          { goal: 'Read all digits, and make the distance $0$.', setup: start, impossible: true, check: () => (k !== 'all' ? 'read all digits.' : `the distance is $${dec(g(), 4)}$.`), why: 'The distance is $2^{-n}$. So this map is not $0$ in the quotient of section 2, although no point can see it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When can we add infinitely many numbers?
  sums: {
    height: 300, last: 250,
    desc: 'Ten bars for the sizes of the terms of a series.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'one', t = 'p'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cm-s', () => k, (/** @type {string} */ v) => { k = v; change(); }), seen2 = fig.choice('cm-r', () => t, (/** @type {string} */ v) => { t = v; change(); }), X = () => series(k, t);
      function draw() {
        seen1(); seen2(); fig.clear(); frame(P, 142, 126); const s = sizes(k, t), z = X(), c = z.zero ? 'green' : 'pink'; P.path([[-136, -92], [136, -92]], { stroke: paint('mute') }); s.forEach((v, i) => P.path(corners(-132 + 26.6 * i, -92, 21, Math.max(1.2, Math.min(206, 84 * v))), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.5 })); P.path([[-136, -8], [136, -8]], { stroke: paint('mute'), 'stroke-dasharray': '5 5' }); for (const i of [1, 5, 10]) P.text([-121.5 + 26.6 * (i - 1), -109], String(i), { ...SMALL, 'font-size': 14 }, 0, 5);
        const l = lines(fig, 312); l(48, t === 'r' ? 'real numbers' : '2-adic numbers', START); l(70, z.zero ? 'the terms go to 0' : 'the terms do not go to 0', bold(c)); l(92, z.sum ? 'the sum exists' : 'the sum does not exist', bold(z.sum ? 'green' : 'pink'));
      }
      const start = () => { k = 'one'; t = 'p'; };
      const goals = fig.goals({
        state: () => [['one', 'half', 'two', 'fact'].indexOf(k), t === 'r' ? 1 : 0],
        targets: [
          { goal: 'Get a series whose terms go to $0$, but whose sum does not exist.', setup: start, check: () => (!X().zero ? 'the terms do not go to $0$.' : !X().sum || 'the sum exists.'), why: '$1+\\frac12+\\frac13+\\dots$ with real numbers. The sums grow without bound, but very slowly.' },
          { goal: 'Take the terms $2^k$, and let the sum exist.', setup: start, check: () => (k !== 'two' ? 'take $2^k$.' : X().sum || 'the sum does not exist.'), why: 'In the $2$-adic numbers $2+4+8+\\dots=-2$, since $(1-2)(2+4+\\dots)=2$.' },
          { goal: 'Take the $2$-adic numbers, and get terms that go to $0$ without a sum.', setup: start, impossible: true, check: () => (t !== 'p' ? 'take the $2$-adic numbers.' : !X().zero ? 'the terms do not go to $0$.' : 'the sum exists.'), why: 'The size of a sum is at most the size of its largest term. So if the terms go to $0$, the sums come closer and closer together.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the middle stay inside?
  balls: {
    height: 300, last: 250,
    desc: 'A curve around the origin, with two points on it and their middle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const Q = slider(fig, 'cm-p', 10, () => change()), A = slider(fig, 'cm-a', 30, () => change()), B = slider(fig, 'cm-b', 60, () => change()); const change = () => { goals.update(); draw(); }; const p = () => Q.v / 10, V = () => [A, B].map((s) => onBall(p(), (s.v * Math.PI) / 180)), mid1 = () => { const [x, y] = V(); return [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2]; }, z = () => size(p(), mid1()), inside = () => z() <= 1 + 1e-9;
      function draw() {
        Q.show(dec(p(), 1)); A.show(`${A.v}°`); B.show(`${B.v}°`); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const u = 104, [x, y] = V(), m = mid1(), at = (/** @type {number[]} */ q) => /** @type {Pt} */ ([u * q[0], u * q[1]]); P.path(range(0, 359).map((i) => at(onBall(p(), (i * Math.PI) / 180))), { close: 1, fill: wash('blue', 28), stroke: paint('blue'), 'stroke-width': 2.2 }); P.path([at(x), at(y)], { stroke: paint('yellow'), 'stroke-width': 2.2 }); P.dot(at(x), 6, paint('yellow')); P.dot(at(y), 6, paint('yellow')); P.dot(at(m), 7.5, paint(inside() ? 'green' : 'pink'));
        const l = lines(fig, 312); l(48, `size of the middle: ${dec(z(), 3)}`, bold(inside() ? 'green' : 'pink')); l(70, inside() ? 'the middle is inside' : 'the middle is outside', BOLD); l(104, p() >= 1 ? 'the shape is convex' : 'the shape is not convex', START);
      }
      const start = () => { Q.v = 10; A.v = 30; B.v = 60; };
      const goals = fig.goals({
        state: () => [Q.v, A.v, B.v],
        targets: [
          { goal: 'Get a middle with a size of more than $1.3$.', setup: start, check: () => (z() > 1.3 || `the size is $${dec(z(), 3)}$.`), why: 'For example $p=0.5$ with the angles $0^\\circ$ and $90^\\circ$: the size is $2\\cdot\\sqrt{1/2}=1.414$.' },
          { goal: 'Take $p\\le0.6$ and two angles that differ by at least $90^\\circ$, with the middle inside.', setup: start, check: () => (p() > 0.6 ? 'take a smaller $p$.' : Math.abs(A.v - B.v) < 90 ? 'take angles with a larger difference.' : inside() || 'the middle is outside.'), why: 'For example $10^\\circ$ and $190^\\circ$. The middle of two opposite points is $0$.' },
          { goal: 'Take $p\\ge1$, and bring the middle outside.', setup: start, impossible: true, check: () => (p() < 1 ? 'take $p\\ge1$.' : 'the middle is inside.'), why: 'For $p\\ge1$ the function $|x|^p$ is convex. So the size of the middle is at most the mean of both sizes, and this is $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How cheaply can we write a number?
  digits: {
    height: 300, last: 250,
    desc: 'Four columns for four digits, and a number line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let r = 7; const D = ['a', 'b', 'c', 'd'].map((t, i) => slider(fig, `cm-d${i}`, 0, () => change())); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cm-w', () => String(r), (/** @type {string} */ v) => { r = +v; change(); }), X = () => digits(D.map((s) => s.v), r / 10);
      function draw() {
        seen1(); D.forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const x = X(); P.path([[-136, 20], [136, 20]], { stroke: paint('mute') }); D.forEach((s, i) => { const X0 = -96 + 64 * i, h = (38 * Math.abs(s.v) * (r / 10) ** i) * Math.sign(s.v); if (s.v) P.path(corners(X0 - 20, Math.min(20, 20 + h), 40, Math.abs(h)), { close: 1, fill: wash('yellow', 45), stroke: paint('yellow'), 'stroke-width': 1.6 }); P.text([X0, s.v < 0 ? 36 : 4], ['1', '½', '¼', '⅛'][i], { ...NUM, 'font-size': 16 }, 0, 5); }); const at = (/** @type {number} */ v) => 30 * v; P.path([[-130, -92], [130, -92]], { stroke: paint('mute') }); for (const v of range(-3, 3)) P.text([at(v), -111], neg(v), { ...SMALL, 'font-size': 14 }, 0, 5); P.dot([at(x.value), -92], 7, paint('blue'));
        const l = lines(fig, 312); l(48, `value: ${dec(x.value, 3)}`, bold('blue')); l(70, `weight: ${dec(x.weight, 3)}`, bold('yellow'));
      }
      const start = () => { r = 7; D.forEach((s) => { s.v = 0; }); };
      const goals = fig.goals({
        state: () => [r, ...D.map((s) => s.v)],
        targets: [
          { goal: 'Take $r=0.7$, and write the value $\\frac34$ with a weight below $1.3$.', setup: start, check: () => (r !== 7 ? 'take $r=0.7$.' : X().value !== 0.75 ? `the value is $${dec(X().value, 3)}$.` : X().weight < 1.3 || `the weight is $${dec(X().weight, 3)}$.`), why: '$\\frac12+\\frac14$ has the weight $0.7+0.49=1.19$. But $1-\\frac14$ has the weight $1.49$.' },
          { goal: 'Write the value $1$ without the first digit, with a weight below $1.5$.', setup: start, check: () => (D[0].v ? 'the first digit must be $0$.' : X().value !== 1 ? `the value is $${dec(X().value, 3)}$.` : X().weight < 1.5 || `the weight is $${dec(X().weight, 3)}$.`), why: 'Two halves. For $r=0.7$ the weight is $1.4$, and for $r=0.6$ it is $1.2$.' },
          { goal: 'Write the value $1$ with a weight below $1$.', setup: start, impossible: true, check: () => (X().value !== 1 ? `the value is $${dec(X().value, 3)}$.` : `the weight is $${dec(X().weight, 3)}$.`), why: 'Each step to the right costs the factor $r$, but the value falls by $\\frac12$, and $r\\gt\\frac12$. So the cheapest way to write $1$ is $1$ itself.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // On which disk does a series converge?
  disks: {
    height: 300, last: 250,
    desc: 'Bars for the heights of the terms of a power series.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'one'; const B = slider(fig, 'cm-h', 0, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cm-e', () => k, (/** @type {string} */ v) => { k = v; change(); }), ok = () => converges(k, B.v);
      function draw() {
        seen1(); B.show(neg(B.v)); fig.clear(); frame(P, 142, 126); const h = heights(k, B.v), m = Math.max(4, ...h.map(Math.abs)), u = 104 / m, c = ok() ? 'green' : 'pink'; P.path([[-136, 0], [136, 0]], { stroke: paint('mute') }); h.forEach((v, i) => { const X0 = -132 + 15.7 * i; if (v) P.path(corners(X0, Math.min(0, u * v), 12, Math.abs(u * v)), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.4 }); else P.path([[X0, 0], [X0 + 12, 0]], { stroke: paint(c), 'stroke-width': 4 }); });
        const l = lines(fig, 312), s = 2 ** -B.v; l(48, `size of x: ${s < 1 ? `1/${1 / s}` : s}`, START); l(70, `largest height: ${dec(Math.max(...h), 1)}`, START); l(104, ok() ? 'the heights go to ∞' : 'the heights do not go to ∞', bold(c)); l(126, ok() ? 'the series converges' : 'no convergence', BOLD);
      }
      const start = () => { k = 'one'; B.v = 0; };
      const goals = fig.goals({
        state: () => [['one', 'pow', 'exp', 'sq'].indexOf(k), B.v],
        targets: [
          { goal: 'Let the exponential series converge.', setup: start, check: () => (k !== 'exp' ? 'take the exponential series.' : ok() || 'the heights do not go to infinity.'), why: '$|x|\\le\\frac14$. In the $2$-adic numbers the exponential function exists only on a small disk, because $n!$ is small.' },
          { goal: 'Get convergence for $|x|=2$.', setup: start, check: () => (B.v !== -1 ? 'take $|x|=2$.' : ok() || 'the heights do not go to infinity.'), why: 'Only the last series. Its coefficients become small so fast that it converges for every $x$.' },
          { goal: 'Let $\\sum x^n$ converge for $|x|=1$.', setup: start, impossible: true, check: () => (k !== 'one' ? 'take $\\sum x^n$.' : B.v !== 0 ? 'take $|x|=1$.' : 'all heights are $0$.'), why: 'For $|x|=1$ all terms have the size $1$. It converges exactly for $|x|\\lt1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
