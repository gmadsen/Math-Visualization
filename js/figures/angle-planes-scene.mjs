// ABOUTME: The figures of the page on the conformal and CR geometry: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/angle-planes.mjs for the live figures.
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
/** The inner product with the matrix (a, b; b, c): the angle between two directions in degrees, and whether all angles are as usual. @param {number} a @param {number} b @param {number} c @param {number} s */
export const inner = (a, b, c, s) => { const v = [Math.cos((s * Math.PI) / 180), Math.sin((s * Math.PI) / 180)], q = (/** @type {number[]} */ x, /** @type {number[]} */ y) => a * x[0] * y[0] + b * (x[0] * y[1] + x[1] * y[0]) + c * x[1] * y[1]; return { positive: a * c > b * b, angle: (Math.acos(Math.max(-1, Math.min(1, q([1, 0], v) / Math.sqrt(q([1, 0], [1, 0]) * q(v, v))))) * 180) / Math.PI, conformal: a === c && b === 0, size: (/** @type {number} */ t) => 1 / Math.sqrt(q([Math.cos(t), Math.sin(t)], [Math.cos(t), Math.sin(t)])) }; };
/** The scalar curvature of the metric u^(4/(n − 2))·(flat), where u = (1 + r²)^(−s). @param {number} n @param {number} s @param {number} r */
export const scalar = (n, s, r) => ((8 * (n - 1) * s) / (n - 2)) * (n + (n - 2 * s - 2) * r * r) * (1 + r * r) ** ((4 * s) / (n - 2) - 2);
/** A bump of width 1/k whose energy is always 1: its height, and the integral of its power q. @param {number} n @param {number} q @param {number} k */
export const bump = (n, q, k) => ({ height: k ** ((n - 2) / 2), integral: k ** ((q * (n - 2)) / 2 - n), critical: (2 * n) / (n - 2) });
/** Products of two surfaces with the Euler numbers x, y and t times as much curvature on the first: the two parts of the Euler number. @param {number} x @param {number} y @param {number} t */
export const parts = (x, y, t) => { const s = x * y > 0 ? t : -t; return { q: (x * y * (4 - s - 1 / s)) / 6, w: (x * y * (s + 1 / s + 2)) / 6, total: x * y }; };
export const POINTS = /** @type {Record<string, number[]>} */ ({ a: [1, 0, 0, 0], b: [1, 0, 1, 0], c: [1, 0, 0, 1] });
/** Is v, and is iv, tangent to the sphere of C² at the point P? @param {string} P @param {number[]} v */
export const tangent = (P, v) => { const p = POINTS[P], dot = (/** @type {number[]} */ w) => w.reduce((s, x, i) => s + x * p[i], 0); return { v: dot(v), iv: dot([-v[1], v[0], -v[3], v[2]]) }; };
/** Loops in the plane: points, and the area with sign. @param {string} k @param {number} r */
export const loop = (k, r) => { const z = range(0, 120).map((i) => { const t = (2 * Math.PI * i) / 120; return k === 'o' ? [r * Math.cos(t), r * Math.sin(t)] : k === 'c' ? [r * Math.cos(t), -r * Math.sin(t)] : [r * Math.sin(t), (r * Math.sin(2 * t)) / 1.6]; }); return z; };
/** The height after each step, if the curve must stay in the complex directions of Im w = m|z|². @param {number[][]} z @param {number} m */
export const climb = (z, m) => { let h = 0; return z.map((p, i) => { if (i) { const o = z[i - 1]; h -= 2 * m * (o[0] * p[1] - o[1] * p[0]); } return h; }); };
/** The number of unit boxes in the box of size s of the Heisenberg group of dimension 2n + 1. @param {number} n @param {number} s */
export const boxes = (n, s) => s ** (2 * n + 2);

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
  // Which changes keep all angles?
  angles: {
    height: 300, last: 250,
    desc: 'Two arrows and a closed curve around the origin.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'cn-a', 2, () => change()), B = slider(fig, 'cn-b', 1, () => change()), C = slider(fig, 'cn-c', 2, () => change()), S = slider(fig, 'cn-s', 60, () => change()); const change = () => { goals.update(); draw(); }; const X = () => inner(A.v, B.v, C.v, S.v), same = () => Math.abs(X().angle - S.v) < 0.05;
      function draw() {
        A.show(String(A.v)); B.show(neg(B.v)); C.show(String(C.v)); S.show(`${S.v}°`); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const x = X(), l = lines(fig, 312), u = 92 / Math.max(1, ...(x.positive ? range(0, 120).map((i) => x.size((i * Math.PI) / 60) / 1.25) : [])); if (!x.positive) { l(48, 'some squares of lengths', bold('pink')); l(70, 'are not positive', bold('pink')); return; } const t = (S.v * Math.PI) / 180, w = [x.size(0), x.size(t)]; P.path(range(0, 120).map((i) => { const a = (i * Math.PI) / 60, k = x.size(a); return /** @type {Pt} */ ([u * k * Math.cos(a), u * k * Math.sin(a)]); }), { close: 1, fill: wash(x.conformal ? 'green' : 'blue', 25), stroke: paint(x.conformal ? 'green' : 'blue'), 'stroke-width': 2.4 }); go(P, [0, 0], [u * w[0], 0], 0, 'yellow', 3); go(P, [0, 0], [u * w[1] * Math.cos(t), u * w[1] * Math.sin(t)], 0, 'yellow', 3);
        l(48, `usual angle: ${S.v}°`, START); l(70, `new angle: ${dec(x.angle, 1)}°`, bold(same() ? 'green' : 'pink')); l(104, x.conformal ? 'all angles are kept' : 'not all angles are kept', BOLD);
      }
      const start = () => { A.v = 2; B.v = 1; C.v = 2; S.v = 60; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v, S.v],
        targets: [
          { goal: 'Keep the angle of $90^\\circ$ between the arrows, but not all angles.', setup: start, check: () => (!X().positive ? 'this is not a metric.' : S.v !== 90 ? 'take the angle $90^\\circ$.' : !same() ? 'this angle is changed.' : !X().conformal || 'here all angles are kept.'), why: '$b=0$ and $a\\ne c$. One right angle says too little: the unit circle is an ellipse.' },
          { goal: 'Keep all angles, and make all lengths twice as large.', setup: start, check: () => (!X().positive ? 'this is not a metric.' : !X().conformal ? 'not all angles are kept.' : A.v === 4 || 'the lengths have another factor.'), why: '$a=c=4$ and $b=0$. The square of each length has the factor $4$.' },
          { goal: 'Keep all angles with $b\\ne0$.', setup: start, impossible: true, check: () => (B.v === 0 ? 'take $b\\ne0$.' : !X().positive ? 'this is not a metric.' : 'not all angles are kept.'), why: '$b$ is the product of the two axis directions. If it is not $0$, their angle is not $90^\\circ$ any more.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which factor gives constant curvature?
  flatten: {
    height: 300, last: 250,
    desc: 'A curve over the distance from the origin.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let n = 3; const S = slider(fig, 'cn-e', 4, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cn-n', () => String(n), (/** @type {string} */ v) => { n = +v; change(); }), s = () => S.v / 4, R = (/** @type {number} */ r) => scalar(n, s(), r), flat = () => Math.abs(R(0) - R(3)) < 1e-6;
      function draw() {
        seen1(); S.show(dec(s(), 2)); fig.clear(); frame(P, 142, 126); const top = 4 * n * (n - 1), y = (/** @type {number} */ v) => -46 + Math.min(60 / top, 150 / Math.max(1, ...range(0, 100).map((i) => R(i / 50)))) * v, x = (/** @type {number} */ r) => -130 + 65 * r, ok = flat(); P.path([[-136, y(0)], [136, y(0)]], { stroke: paint('mute') }); P.path([[-130, y(top)], [132, y(top)]], { stroke: paint('yellow'), 'stroke-dasharray': '6 5', 'stroke-width': 2 }); let run = /** @type {Pt[]} */ ([]); const put = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint(ok ? 'green' : 'blue'), 'stroke-width': 3 }); run = []; }; for (const i of range(0, 200)) { const q = y(R(i / 50)); if (Math.abs(q) < 120) run.push([x(i / 50), q]); else put(); } put(); for (const r of [0, 1, 2, 3, 4]) P.text([Math.min(x(r), 128), y(0) - 16], String(r), { ...SMALL, 'font-size': 14 }, 0, 5);
        const l = lines(fig, 312); l(48, `curvature at r = 0: ${dec(R(0), 1)}`, START); l(70, `curvature at r = 3: ${R(3) < -999 ? 'below −999' : dec(R(3), 1)}`, START); l(104, ok ? 'the curvature is constant' : 'the curvature changes', bold(ok ? 'green' : 'blue'));
      }
      const start = () => { n = 3; S.v = 4; };
      const goals = fig.goals({
        state: () => [n, S.v],
        targets: [
          { goal: 'Take $n=4$, and get a constant positive curvature.', setup: start, check: () => (n !== 4 ? 'take $n=4$.' : s() === 0 ? 'here the curvature is $0$.' : flat() || 'the curvature changes.'), why: '$s=1$. This metric is the one of a round sphere, seen from its north pole.' },
          { goal: 'Take $n=6$, and get a curvature that is negative at $r=3$.', setup: start, check: () => (n !== 6 ? 'take $n=6$.' : R(3) < 0 || `the curvature at $r=3$ is $${dec(R(3), 1)}$.`), why: 'For $s\\gt\\frac{n-2}2$ the factor falls so fast that the space is bent the other way far out.' },
          { goal: 'Take $s\\gt0$, and get the curvature $0$ at $r=0$.', setup: start, impossible: true, check: () => (s() === 0 ? 'take $s\\gt0$.' : `the curvature at $r=0$ is $${dec(R(0), 1)}$.`), why: 'At $r=0$ the function $u$ has its largest value, so $-\\Delta u\\gt0$ there. By the formula the curvature is positive.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can the function escape into a point?
  bubble: {
    height: 300, last: 250,
    desc: 'A bump that becomes narrow and high, and two bars.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let n = 3; const Q = slider(fig, 'cn-q', 8, () => change()), K = slider(fig, 'cn-k', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cn-m', () => String(n), (/** @type {string} */ v) => { n = +v; change(); }), X = () => bump(n, Q.v / 2, K.v);
      function draw() {
        seen1(); Q.show(dec(Q.v / 2, 1)); K.show(String(K.v)); fig.clear(); frame(P, 142, 126); const b = X(), w = 62 / K.v, h = (26 * (1 + 3 * Math.log2(b.height))) / (n === 6 ? 2.1 : n === 4 ? 1.35 : 1), hh = Math.min(200, Math.max(20, h)); P.path([[-136, -96], [20, -96]], { stroke: paint('mute') }); P.path(range(0, 80).map((i) => { const t = (i - 40) / 40; return /** @type {Pt} */ ([-58 + w * 1.15 * t, -96 + hh * Math.max(0, 1 - t * t) ** 2]); }), { close: 1, fill: wash('blue', 30), stroke: paint('blue'), 'stroke-width': 2.4 }); const bar = (/** @type {number} */ X0, /** @type {number} */ v, /** @type {string} */ c) => { const t = Math.min(200, 70 * v); P.path(corners(X0 - 16, -96, 32, Math.max(1.5, t)), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.6 }); }; bar(56, 1, 'yellow'); bar(108, b.integral, b.integral === 1 ? 'green' : 'pink'); P.text([56, -112], 'energy', { ...SMALL, 'font-size': 13 }, 0, 5); P.text([108, -112], 'integral', { ...SMALL, 'font-size': 13 }, 0, 5);
        const l = lines(fig, 312), c = b.integral === 1 ? 'green' : 'pink'; l(48, `width: 1/${K.v}`, START); l(70, `height: ${dec(b.height, 2)}`, START); l(104, 'energy: 1', bold('yellow')); l(126, `integral of u to the q: ${b.integral >= 1000 ? big(Math.round(b.integral)) : dec(b.integral, 3)}`, bold(c));
      }
      const start = () => { n = 3; Q.v = 8; K.v = 2; };
      const goals = fig.goals({
        state: () => [n, Q.v, K.v],
        targets: [
          { goal: 'Take $n=3$ and the width $\\frac18$, and let the integral still be $1$.', setup: start, check: () => (n !== 3 ? 'take $n=3$.' : K.v !== 8 ? 'take the width $1/8$.' : X().integral === 1 || `the integral is $${dec(X().integral, 3)}$.`), why: '$q=6$. This is the critical exponent $\\frac{2n}{n-2}$: the bump can become narrower for ever, and nothing is lost.' },
          { goal: 'Take $n=4$, and get an integral below $0.2$ with $q\\ge3$.', setup: start, check: () => (n !== 4 ? 'take $n=4$.' : Q.v < 6 ? 'take a larger $q$.' : X().integral < 0.2 || `the integral is $${dec(X().integral, 3)}$.`), why: 'For example $q=3$ with a narrow bump. Below the critical exponent $4$ the integral goes to $0$. So a narrow bump cannot be the best function.' },
          { goal: 'Take $q\\le3$ and a width below $1$, and get an integral above $1$.', setup: start, impossible: true, check: () => (Q.v > 6 ? 'take $q\\le3$.' : K.v === 1 ? 'take a smaller width.' : `the integral is $${dec(X().integral, 3)}$.`), why: 'The critical exponents for $n=3,4,6$ are $6,4,3$. So $q\\le3$ is never above them, and the integral cannot grow.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do the two parts add up to?
  euler: {
    height: 300, last: 250,
    desc: 'A column with two parts.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'ss'; const T = slider(fig, 'cn-t', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cn-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), E = () => [k[0] === 's' ? 2 : -2, k[1] === 's' ? 2 : -2], X = () => parts(E()[0], E()[1], T.v);
      function draw() {
        seen1(); T.show(String(T.v)); fig.clear(); frame(P, 142, 126); const x = X(), y = (/** @type {number} */ v) => 14 * v, l = lines(fig, 312); P.path([[-120, 0], [120, 0]], { stroke: paint('mute') }); const bar = (/** @type {number} */ X0, /** @type {number} */ v, /** @type {string} */ c, /** @type {string} */ t) => { P.path(corners(X0 - 24, Math.min(0, y(v)), 48, Math.max(1.5, Math.abs(y(v)))), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.8 }); P.text([X0, v < 0 ? 16 : -16], t, { ...NUM, 'font-size': 16 }, 0, 5); }; bar(-78, x.q, 'blue', 'Q'); bar(0, x.w, 'pink', 'W'); bar(78, x.total, 'green', 'sum');
        l(48, `part of Q: ${dec(x.q, 2)}`, bold('blue')); l(70, `part of W: ${dec(x.w, 2)}`, bold('pink')); l(104, `sum: ${neg(x.total)}`, bold('green'));
      }
      const start = () => { k = 'ss'; T.v = 2; };
      const goals = fig.goals({
        state: () => [k === 'ss' ? 0 : k === 'sh' ? 1 : 2, T.v],
        targets: [
          { goal: 'Get a space whose part of $W$ is $0$.', setup: start, check: () => (Math.abs(X().w) < 1e-9 || `the part of $W$ is $${dec(X().w, 2)}$.`), why: 'A sphere times a surface of genus two, with $t=1$. This product is locally the same as flat space, up to a factor at each point.' },
          { goal: 'Take two spheres, and get a negative part of $Q$.', setup: start, check: () => (k !== 'ss' ? 'take two spheres.' : X().q < 0 || `the part of $Q$ is $${dec(X().q, 2)}$.`), why: '$t=4$ or more. One sphere is then much more curved than the other, and the part of $W$ is large.' },
          { goal: 'Take two spheres, and get $0$ for the part of $W$.', setup: start, impossible: true, check: () => (k !== 'ss' ? 'take two spheres.' : `the part of $W$ is $${dec(X().w, 2)}$.`), why: 'With $t\\gt0$ the number $t+\\frac1t+2$ is at least $4$. So no product of two round spheres is locally flat up to a factor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which directions stay tangent after a turn by i?
  tangent: {
    height: 300, last: 250,
    desc: 'Two complex planes, each with an arrow and its turn by a right angle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 'b'; const V = ['x', 'y', 'u', 'v'].map((t, i) => slider(fig, `cn-${t}`, [1, 0, 1, 0][i], () => change())); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cn-p', () => p, (/** @type {string} */ v) => { p = v; change(); }), w = () => V.map((s) => s.v), X = () => tangent(p, w()), zero = () => w().every((x) => !x);
      function draw() {
        seen1(); V.forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const x = w(), t = X(), u = 21; [-70, 70].forEach((X0, j) => { ring(P, [X0, 8], 62, { fill: 'none', stroke: paint('line'), 'stroke-width': 1.5 }); P.path([[X0 - 62, 8], [X0 + 62, 8]], { stroke: paint('line') }); P.path([[X0, -54], [X0, 70]], { stroke: paint('line') }); const a = x[2 * j], b = x[2 * j + 1], at = (/** @type {number} */ s, /** @type {number} */ r) => /** @type {Pt} */ ([X0 + u * s, 8 + u * r]); if (a || b) { go(P, [X0, 8], at(-b, a), 0, t.iv === 0 ? 'green' : 'pink', 2.2); go(P, [X0, 8], at(a, b), 0, t.v === 0 ? 'green' : 'pink', 3.8); } const q = POINTS[p], g = p === 'a' ? 1 : Math.SQRT1_2; P.dot(at((q[2 * j] * g * 62) / 21, (q[2 * j + 1] * g * 62) / 21), 6, paint('yellow')); P.text([X0, -84], j ? 'second' : 'first', { ...SMALL, 'font-size': 14 }, 0, 5); });
        const l = lines(fig, 312); if (zero()) { l(48, 'choose a vector other than 0', bold('pink')); return; } l(48, t.v === 0 ? 'v is tangent' : 'v is not tangent', bold(t.v === 0 ? 'green' : 'pink')); l(70, t.iv === 0 ? 'iv is tangent' : 'iv is not tangent', bold(t.iv === 0 ? 'green' : 'pink')); l(104, t.v === 0 && t.iv === 0 ? 'a complex direction' : 'not a complex direction', BOLD);
      }
      const start = () => { p = 'b'; V.forEach((s, i) => { s.v = [1, 0, 1, 0][i]; }); };
      const goals = fig.goals({
        state: () => [p === 'a' ? 0 : p === 'b' ? 1 : 2, ...V.map((s) => s.v)],
        targets: [
          { goal: 'Take $P=(1,1)$, and find a $v$ that is tangent while $iv$ is not.', setup: start, check: () => (p !== 'b' ? 'take $P=(1,1)$.' : zero() ? 'take $v\\ne0$.' : X().v !== 0 ? '$v$ is not tangent.' : X().iv !== 0 || '$iv$ is tangent too.'), why: 'For example $v=(i,0)$ or $v=(i,i)$. So the three real tangent directions are not all complex ones.' },
          { goal: 'Take $P=(1,i)$, and find a complex direction.', setup: start, check: () => (p !== 'c' ? 'take $P=(1,i)$.' : zero() ? 'take $v\\ne0$.' : X().v !== 0 ? '$v$ is not tangent.' : X().iv === 0 || '$iv$ is not tangent.'), why: 'For example $v=(1,-i)$. All others are multiples of it by complex numbers.' },
          { goal: 'Take $P=(1,1)$, and find a complex direction whose second part is $0$.', setup: start, impossible: true, check: () => (p !== 'b' ? 'take $P=(1,1)$.' : zero() ? 'take $v\\ne0$.' : w()[2] || w()[3] ? 'the second part is not $0$.' : X().v !== 0 ? '$v$ is not tangent.' : '$iv$ is not tangent.'), why: 'The complex directions at $(1,1)$ are the multiples of $(1,-1)$. Both parts have the same size.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the way come back to its start?
  climb: {
    height: 300, last: 250,
    desc: 'A loop in the plane, and the height above it along the way.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'o'; const M = slider(fig, 'cn-l', 1, () => change()), R = slider(fig, 'cn-r', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cn-w', () => k, (/** @type {string} */ v) => { k = v; change(); }), r = () => R.v / 2, H = () => climb(loop(k, r()), M.v), end = () => H()[120];
      function draw() {
        seen1(); M.show(neg(M.v)); R.show(dec(r(), 1)); fig.clear(); frame(P, 142, 126); const z = loop(k, r()), h = H(), c = Math.abs(end()) < 1e-6 ? 'green' : 'pink', at = (/** @type {number[]} */ q, /** @type {number} */ t) => /** @type {Pt} */ ([-20 + 46 * q[0] + 20 * q[1], 22 * q[1] + 0.75 * t]); P.path(z.map((q) => at(q, 0)), { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 2 }); P.path(z.map((q, i) => at(q, h[i])), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); if (c === 'pink') P.path([at(z[120], 0), at(z[120], h[120])], { stroke: paint('pink'), 'stroke-width': 2.4, 'stroke-dasharray': '5 4' }); P.dot(at(z[0], 0), 6.5, paint('blue')); P.dot(at(z[120], h[120]), 6.5, paint(c));
        const l = lines(fig, 312), e = end(); l(48, `height at the end: ${dec(Math.abs(e) < 1e-6 ? 0 : e, 1)}`, bold(c)); l(82, c === 'green' ? 'the way is closed' : 'the way is not closed', BOLD);
      }
      const start = () => { k = 'o'; M.v = 1; R.v = 2; };
      const goals = fig.goals({
        state: () => [k === 'o' ? 0 : k === 'c' ? 1 : 2, M.v, R.v],
        targets: [
          { goal: 'Take $m=1$, and come back to the start with a loop of radius $2$.', setup: start, check: () => (M.v !== 1 ? 'take $m=1$.' : R.v !== 4 ? 'take the radius $2$.' : Math.abs(end()) < 1e-6 || 'the way is not closed.'), why: 'The eight. Its two halves have the same area with opposite signs, and only the area counts.' },
          { goal: 'Get a height above $20$ at the end.', setup: start, check: () => (end() > 20 || `the height is $${dec(end(), 1)}$.`), why: 'The height is $-4m$ times the area, and a loop against the clock has a positive area. So we need a negative $m$, or the other direction.' },
          { goal: 'Take $m\\ne0$, and come back to the start with a circle.', setup: start, impossible: true, check: () => (M.v === 0 ? 'take $m\\ne0$.' : k === 'e' ? 'take a circle.' : `the height is $${dec(end(), 1)}$.`), why: 'The area of a circle is not $0$. The complex directions do not fit together to surfaces if $m\\ne0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How does volume grow in the Heisenberg group?
  boxes: {
    height: 300, last: 250,
    desc: 'A small box inside a large box.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let n = 1; const S = slider(fig, 'cn-z', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('cn-g', () => String(n), (/** @type {string} */ v) => { n = +v; change(); }), X = () => boxes(n, S.v);
      function draw() {
        seen1(); S.show(String(S.v)); fig.clear(); frame(P, 142, 126); const s = S.v, e = 13; for (const i of range(0, s - 1)) for (const j of range(0, s * s - 1)) P.path(corners(-e * s + 2 * e * i, -112 + e * 1.05 * j, 2 * e, e * 1.05), { close: 1, fill: wash(i || j ? 'blue' : 'yellow', i || j ? 22 : 70), stroke: paint('blue'), 'stroke-width': 1.3 });
        const l = lines(fig, 312), q = 2 * n + 2; l(48, `plane directions: ${2 * n}, each × ${s}`, START); l(70, `height: × ${s * s}`, START); l(104, `small boxes: ${big(X())}`, bold('blue')); l(126, `= ${s}${sup(q)}`, START);
      }
      const start = () => { n = 1; S.v = 2; };
      const goals = fig.goals({
        state: () => [n, S.v],
        targets: [
          { goal: 'Get $81$ small boxes.', setup: start, check: () => (X() === 81 || `there are $${big(X()).replace(' ', '\\,')}$.`), why: '$n=1$ and $s=3$: $3^2$ in the plane, and $3^2$ for the height.' },
          { goal: 'Get $4096$ small boxes.', setup: start, check: () => (X() === 4096 || `there are $${big(X()).replace(' ', '\\,')}$.`), why: '$n=2$ and $s=4$: $4^6=4096$.' },
          { goal: 'Take $n=1$, and get $27$ small boxes.', setup: start, impossible: true, check: () => (n !== 1 ? 'take $n=1$.' : `there are $${big(X()).replace(' ', '\\,')}$.`), why: 'The space has three dimensions, but the number of boxes is $s^4$. For this geometry it behaves like a space of dimension four.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
