// ABOUTME: The figures of the page on ergodic theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/average-planes.mjs for the live figures.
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
const part = (/** @type {number} */ x) => x - Math.floor(x);
export const ROOT = Math.SQRT2 - 1;
/** The points that a map sends into [a, b]: 'd' x ↦ 2x mod 1, 'r' x ↦ x + 5/16 mod 1, 'l' x ↦ 4x(1 − x). @param {string} k @param {number} a @param {number} b @returns {Pt[]} */
export const before = (k, a, b) => { if (k === 'd') return [[a / 2, b / 2], [(a + 1) / 2, (b + 1) / 2]]; if (k === 'l') { const f = (/** @type {number} */ y) => Math.sqrt(1 - y) / 2; return [[0.5 - f(a), 0.5 - f(b)], [0.5 + f(b), 0.5 + f(a)]]; } const s = 5 / 16; return b <= s ? [[a - s + 1, b - s + 1]] : a >= s ? [[a - s, b - s]] : [[0, b - s], [a - s + 1, 1]]; };
/** The steps after which the rotation by √2 − 1 brings x back into [0, l). @param {number} x @param {number} l */
export const back = (x, l) => { let n = 0; do { x = part(x + ROOT); n++; } while (x >= l); return n; };
/** The angles of the three rotations. @type {Record<string, number>} */
export const TURN = { r: 0.4, i: ROOT, n: 0.4 + Math.SQRT2 / 5000 };
export const TIMES = [10, 50, 100, 200, 500, 1000, 5000];
/** The share of the first n points of an orbit that lie in [0, ½), for all n up to N. @param {number} a @param {number} x @param {number} N */
export const shares = (a, x, N) => { let c = 0; return range(1, N).map((n) => (c += +(part(x + (n - 1) * a) < 0.5)) / n); };
/** The part of [0, ⅓) that is sent into [0, ½) in n steps, by doubling ('d') or by the rotation by √2 − 1 ('r'): the pieces of the set of such points. @param {string} k @param {number} n @returns {Pt[]} */
export const pieces = (k, n) => { if (k === 'd') return range(0, 2 ** n - 1).map((j) => [j / 2 ** n, (j + 0.5) / 2 ** n]); const a = part(-n * ROOT); return a <= 0.5 ? [[a, a + 0.5]] : [[0, a - 0.5], [a, 1]]; };
/** The length of the part of these pieces in [0, ⅓). @param {string} k @param {number} n */
export const overlap = (k, n) => pieces(k, n).reduce((s, [a, b]) => s + Math.max(0, Math.min(b, 1 / 3) - a), 0);
/** The ends of the pieces of the circle whose points have the same record of n steps: in which half is the point? @param {string} k @param {number} n */
export const cuts = (k, n) => (k === 'd' ? range(0, 2 ** n).map((j) => j / 2 ** n) : [0, 1, ...range(0, n - 1).flatMap((i) => [part(-i * ROOT), part(0.5 - i * ROOT)])].sort((x, y) => x - y).filter((x, i, L) => !i || x - L[i - 1] > 1e-9));
/** The information in such a record, in bits. @param {string} k @param {number} n */
export const bits = (k, n) => cuts(k, n).reduce((s, x, i, L) => (i ? s - (x - L[i - 1]) * Math.log2(x - L[i - 1]) : 0), 0);
export const LONG = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
/** The first N members of a sequence mod 1: how many lie in each tenth, and the size of the mean of e^(2πix). @param {string} k @param {number} N */
export const spread = (k, N) => { const h = Array(10).fill(0); let c = 0, s = 0; for (const n of range(1, N)) { const x = part(k === 's' ? n * Math.SQRT2 : k === 'q' ? n * n * Math.SQRT2 : Math.log10(n)); h[Math.floor(10 * x)]++; c += Math.cos(2 * Math.PI * x); s += Math.sin(2 * Math.PI * x); } return { bars: h.map((v) => (10 * v) / N), mean: Math.hypot(c, s) / N }; };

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
  // Does the map keep lengths?
  before: {
    height: 300, last: 250,
    desc: 'The graph of a map with an interval on the side and its preimage below.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ey-a', 4, () => change()), T = slider(fig, 'ey-l', 4, () => change()); let k = 'd'; const change = () => { goals.update(); draw(); }, a = () => S.v / 16, b = () => Math.min(1, (S.v + T.v) / 16), Q = () => before(k, a(), b()), len = () => Q().reduce((s, [x, y]) => s + y - x, 0), showK = fig.choice('ey-m', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(frac(S.v, 16)); T.show(frac(T.v, 16)); showK(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-100 + 210 * x, -92 + 200 * y]), G = k === 'd' ? [[0, 0.5], [0.5, 1]] : k === 'r' ? [[0, 11 / 16], [11 / 16, 1]] : [[0, 1]]; P.path([at(0, 1), at(0, 0), at(1, 0)], { stroke: paint('mute'), 'stroke-width': 1.3 });
        for (const [p, q] of Q()) { P.path([at(p, 0), at(q, 0), at(q, b()), at(p, b())], { close: 1, fill: wash('blue', 16), stroke: 'none' }); P.path([at(p, -0.05), at(q, -0.05)], { stroke: paint('blue'), 'stroke-width': 6 }); } P.path([at(0, a()), at(1, a())], { stroke: paint('line') }); P.path([at(0, b()), at(1, b())], { stroke: paint('line') }); P.path([at(-0.05, a()), at(-0.05, b())], { stroke: paint('yellow'), 'stroke-width': 6 });
        for (const [p, q] of G) P.path(k === 'l' ? range(0, 40).map((i) => at(i / 40, (i / 10) * (1 - i / 40))) : k === 'd' ? [at(p, 0), at(q, 1)] : p ? [at(p, 0), at(q, 5 / 16)] : [at(p, 5 / 16), at(q, 1)], { stroke: paint('ink'), 'stroke-width': 2 }); const l = lines(fig, 312), d = len() - (b() - a()); l(48, `A has the length ${dec(b() - a())}`, bold('yellow')); l(84, `its preimage: ${dec(len())}`, bold('blue')); l(120, Math.abs(d) < 1e-9 ? 'the same length' : d > 0 ? 'the preimage is longer' : 'the preimage is shorter', bold(Math.abs(d) < 1e-9 ? 'green' : 'pink')); if (S.v + T.v > 16) l(144, 'A ends at 1', bold('mute'));
      }
      const start = () => { S.v = 4; T.v = 4; k = 'd'; };
      const goals = fig.goals({
        state: () => [S.v, T.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take $4x(1-x)$ and find an interval whose preimage is at least three times as long.', setup: start, check: () => (k !== 'l' ? 'take $4x(1-x)$.' : len() >= 3 * (b() - a()) - 1e-9 || `it is $${(len() / (b() - a())).toFixed(2)}$ times as long.`), why: 'The interval from $\\frac{15}{16}$ to $1$. The graph is almost flat at the top, so many points land there.' },
          { goal: 'Take $4x(1-x)$ and find an interval other than the whole one whose preimage has the same length.', setup: start, check: () => (k !== 'l' ? 'take $4x(1-x)$.' : Math.abs(len() - b() + a()) < 1e-9 || 'the lengths are different.'), why: 'The interval from $\\frac7{16}$ to $\\frac{15}{16}$. This is an accident. The map does not preserve lengths, since other intervals fail.' },
          { goal: 'Take the map $2x$ and find an interval whose preimage has another length.', setup: start, impossible: true, check: () => (k !== 'd' ? 'take the map $2x$.' : 'the lengths are equal.'), why: 'The preimage consists of two intervals, and each is half as long as $A$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does the point come back?
  back: {
    height: 300, last: 250,
    desc: 'A circle with an arc and an orbit that returns to it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ey-c', 3, () => change()), T = slider(fig, 'ey-s', 0, () => change()); const change = () => { goals.update(); draw(); }, L = () => S.v / 24, x = () => (L() * T.v) / 20, n = () => back(x(), L());
      function draw() {
        S.show(frac(S.v, 24)); T.show(`${5 * T.v}%`); fig.clear(); frame(P, 142, 126); const R = 88, at = (/** @type {number} */ t, /** @type {number} */ r = R) => /** @type {Pt} */ ([r * Math.sin(2 * Math.PI * t), r * Math.cos(2 * Math.PI * t)]); ring(P, [0, 0], R, { fill: 'none', stroke: paint('line'), 'stroke-width': 2 }); P.path(range(0, 24).map((i) => at((L() * i) / 24)), { stroke: paint('yellow'), 'stroke-width': 8 }); for (const i of range(1, n() - 1)) { P.dot(at(part(x() + i * ROOT)), 4.5, paint('blue')); P.text(at(part(x() + i * ROOT), R - 16), String(i), { ...SMALL }, 0, 4); } P.dot(at(x()), 6.5, paint('ink')); P.dot(at(part(x() + n() * ROOT)), 6.5, paint('green')); P.text(at(x(), R + 20), 'start', { ...SMALL, fill: 'var(--ink)' }, 0, 4);
        const l = lines(fig, 312); l(48, `length of the arc: ${frac(S.v, 24)}`, bold('yellow')); l(84, `back after ${n()} steps`, bold('green')); l(120, `mean over the arc: ${dec(24 / S.v, 1)}`, START);
      }
      const start = () => { S.v = 3; T.v = 0; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find an arc and a starting point that comes back only after $17$ steps.', setup: start, check: () => (n() === 17 || `this point comes back after $${n()}$ steps.`), why: 'The arc must be short: $\\frac1{12}$. The mean is $12$ steps, but some points need $17$.' },
          { goal: 'Take the arc of length $\\frac14$ and find a starting point that comes back after $2$ steps.', setup: start, check: () => (S.v !== 6 ? 'take the length $\\frac14$.' : n() === 2 || `this point comes back after $${n()}$ steps.`), why: 'After $2$ steps the point has moved back by $0.17$ of the circle. So it must begin near the far end of the arc.' },
          { goal: 'Take the arc of length $\\frac14$ and find a starting point that comes back after $4$ steps.', setup: start, impossible: true, check: () => (S.v !== 6 ? 'take the length $\\frac14$.' : `this point comes back after $${n()}$ steps.`), why: 'Only $2$, $3$ and $5$ steps occur. For a rotation and an arc there are at most three different return times, and if there are three, the largest is the sum of the others.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do two orbits have the same average?
  shares: {
    height: 300, last: 250,
    desc: 'Two curves of averages over the number of steps.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ey-x', 0, () => change()), T = slider(fig, 'ey-y', 1, () => change()), U = slider(fig, 'ey-n', 2, () => change()); let k = 'i'; const change = () => { goals.update(); draw(); }, N = () => TIMES[U.v], X = () => (S.v + 0.5) / 20, Y = () => (T.v + 0.5) / 20, both = () => [X(), Y()].map((x) => shares(TURN[k], x, N())), gap = () => { const [p, q] = both(); return Math.abs(p[N() - 1] - q[N() - 1]); }, showK = fig.choice('ey-r', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(dec(X())); T.show(dec(Y())); U.show(String(N())); showK(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ n, /** @type {number} */ v) => /** @type {Pt} */ ([-108 + 88 * (Math.log10(n) - 1), 420 * (v - 0.5) + 8]), Q = both(); for (const v of [0.3, 0.4, 0.5, 0.6, 0.7]) { P.path([at(10, v), [134, at(10, v)[1]]], { stroke: paint('line'), 'stroke-width': v === 0.5 ? 2 : 1 }); P.text([-125, at(10, v)[1]], String(v), { ...SMALL }, 0, 4); } for (const n of [10, 100, 1000]) P.text([at(n, 0)[0], -108], String(n), { ...SMALL }, 0, 4);
        const M = [...new Set(range(0, 90).map((i) => Math.min(N(), Math.round(10 * 10 ** (i / 33)))))]; Q.forEach((q, i) => { const c = i ? 'orange' : 'blue'; if (M.length > 1) P.path(M.map((n) => at(n, q[n - 1])), { stroke: paint(c), 'stroke-width': 2 }); P.dot(at(N(), q[N() - 1]), i ? 4 : 6, paint(c)); }); const l = lines(fig, 312); l(48, `after ${N()} steps`, BOLD); l(84, `blue: ${dec(Q[0][N() - 1])}`, bold('blue')); l(108, `orange: ${dec(Q[1][N() - 1])}`, bold('orange')); l(144, `difference: ${dec(gap())}`, bold('yellow'));
      }
      const start = () => { S.v = 0; T.v = 1; U.v = 2; k = 'i'; };
      const goals = fig.goals({
        state: () => [S.v, T.v, U.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take the angle $\\frac25$ and find two points whose averages still differ by more than $0.15$ after $5000$ steps.', setup: start, check: () => (k !== 'r' ? 'take the angle $\\frac25$.' : N() < 5000 ? 'make $5000$ steps.' : gap() > 0.15 || 'the averages are equal.'), why: 'Each orbit has only $5$ points. In one of them $3$ points lie in the half circle, in the other one $2$. So the averages are $0.6$ and $0.4$ forever.' },
          { goal: 'Take the angle close to $\\frac25$ and find two points whose averages differ by more than $0.15$ after $100$ steps.', setup: start, check: () => (k !== 'n' ? 'take the angle close to $\\frac25$.' : N() !== 100 ? 'make $100$ steps.' : gap() > 0.15 || 'the averages are closer.'), why: 'After $100$ steps the averages still look like those of the angle $\\frac25$. But this angle is irrational.' },
          { goal: 'Take the angle close to $\\frac25$ and find two points whose averages differ by more than $0.05$ after $5000$ steps.', setup: start, impossible: true, check: () => (k !== 'n' ? 'take the angle close to $\\frac25$.' : N() < 5000 ? 'make $5000$ steps.' : `the difference is only $${gap().toFixed(3)}$.`), why: 'The angle is irrational. So all averages go to $\\frac12$. After $5000$ steps they are all closer to it than $0.01$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the map forget where a point began?
  mix: {
    height: 300, last: 250,
    desc: 'Stripes that show which points land in a set after n steps, and their share of another set.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ey-j', 1, () => change()); let k = 'r'; const change = () => { goals.update(); draw(); }, n = () => S.v, off = () => Math.abs(overlap(k, n()) - 1 / 6), showK = fig.choice('ey-f', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(n())); showK(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => -120 + 240 * x, Y = (/** @type {number} */ v) => -100 + 300 * v, box = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ y, /** @type {number} */ h, /** @type {string} */ c) => P.path(corners(X(a), y, X(b) - X(a), h), { close: 1, fill: c, stroke: 'none' }); box(0, 1, 62, 30, 'var(--panel)'); for (const [a, b] of pieces(k, n())) { box(a, b, 62, 30, wash('blue', 45)); if (a < 1 / 3) box(a, Math.min(b, 1 / 3), 62, 30, paint('green')); } P.path([[X(0), 102], [X(1 / 3), 102]], { stroke: paint('yellow'), 'stroke-width': 6 }); P.text([X(0.4), 103], 'B', { ...SMALL, 'font-size': 14 }, 0, 4);
        P.path([[-120, Y(0)], [120, Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.3 }); P.path([[-120, Y(1 / 6)], [120, Y(1 / 6)]], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); for (const i of range(0, 7)) { const x = -112 + 32 * i; P.text([x, -114], String(i), { ...SMALL }, 0, 4); if (i <= n()) P.dot([x, Y(overlap(k, i))], i === n() ? 6.5 : 4, paint(i === n() ? 'green' : 'mute')); }
        const l = lines(fig, 312); l(48, `after ${n()} steps`, BOLD); l(84, `green part: ${dec(overlap(k, n()))}`, bold('green')); l(108, 'product of the lengths: 0.167', bold('yellow')); l(144, `difference: ${dec(off())}`, BOLD);
      }
      const start = () => { S.v = 1; k = 'r'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take the rotation and find a number of steps after which no point of $B$ lands in $A$.', setup: start, check: () => (k !== 'r' ? 'take the rotation.' : overlap(k, n()) < 1e-9 || 'some points of $B$ land in $A$.'), why: 'After $4$ steps the whole arc $B$ lies outside of $A$. A rotation moves $B$ as a whole, so this happens again and again.' },
          { goal: 'Take the map $2x$ and find the smallest number of steps for which the difference is less than $0.01$.', setup: start, check: () => (k !== 'd' ? 'take the map $2x$.' : off() >= 0.01 ? 'the difference is larger.' : n() === 5 || 'fewer steps are enough.'), why: '$5$ steps. The stripes become so narrow that $B$ contains the same part of them as the whole circle.' },
          { goal: 'Take the map $2x$ and find a number of steps, at least $4$, for which the difference is more than $0.05$.', setup: start, impossible: true, check: () => (k !== 'd' ? 'take the map $2x$.' : n() < 4 ? 'take at least $4$ steps.' : `the difference is only $${off().toFixed(3)}$.`), why: 'After $n$ steps only one stripe can be cut by the end of $B$. So the difference is at most $2^{-n-1}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How much do we learn in each step?
  bits: {
    height: 300, last: 250,
    desc: 'An interval cut into pieces, and points for the information after each step.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ey-t', 2, () => change()); let k = 'd'; const change = () => { goals.update(); draw(); }, n = () => S.v, m = () => cuts(k, n()).length - 1, h = () => bits(k, n()), showK = fig.choice('ey-g', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(n())); showK(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => -120 + 240 * x, C = cuts(k, n()); if (m() <= 64) range(0, m() - 1).forEach((i) => P.path(corners(X(C[i]), 76, X(C[i + 1]) - X(C[i]), 30), { close: 1, fill: i % 2 ? paint('blue') : wash('blue', 35), stroke: 'none' })); else { P.path(corners(-120, 76, 240, 30), { close: 1, fill: wash('blue', 70), stroke: 'none' }); } const Y = (/** @type {number} */ v) => -98 + 15 * v; P.path([[-120, Y(0)], [124, Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.3 }); for (const v of [5, 10]) { P.path([[-108, Y(v)], [124, Y(v)]], { stroke: paint('line') }); P.text([-124, Y(v)], String(v), { ...SMALL }, 0, 4); } for (const i of range(1, 10)) { const x = -116 + 23 * i; P.text([x, -114], String(i), { ...SMALL }, 0, 4); P.dot([x, Y(bits(k, i))], i === n() ? 6 : 4, paint(i === n() ? 'yellow' : 'mute')); }
        const l = lines(fig, 312); l(48, `${n()} step${n() === 1 ? '' : 's'}: ${m()} pieces`, bold('blue')); l(84, `information: ${dec(h(), 2)} bit${h() === 1 ? '' : 's'}`, bold('yellow')); l(108, `per step: ${dec(h() / n(), 2)} bit${dec(h() / n(), 2) === '1' ? '' : 's'}`, BOLD); if (m() > 64) l(144, 'too many pieces to draw', bold('mute'));
      }
      const start = () => { S.v = 2; k = 'd'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take the map $2x$ and find the number of steps after which each piece has the length $\\frac1{64}$.', setup: start, check: () => (k !== 'd' ? 'take the map $2x$.' : n() === 6 || `there are $${m()}$ pieces.`), why: '$6$ steps. Each step tells us one more binary digit of the point.' },
          { goal: 'Take the rotation and find a number of steps with less than half a bit per step.', setup: start, check: () => (k !== 'r' ? 'take the rotation.' : h() / n() < 0.5 || `here it is $${(h() / n()).toFixed(2)}$ bits per step.`), why: 'We need many steps. The information grows only like the logarithm of $n$, so the value per step goes to $0$.' },
          { goal: 'Take the rotation and find a number $n$ of steps with more than $2n$ pieces.', setup: start, impossible: true, check: () => (k !== 'r' ? 'take the rotation.' : `there are $${m()}$ pieces after $${n()}$ steps.`), why: 'The half circles have two ends. So each step adds at most two new cuts.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the sequence fill the interval evenly?
  spread: {
    height: 300, last: 250,
    desc: 'Ten bars for the ten tenths of the interval.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ey-w', 1, () => change()); let k = 's'; const change = () => { goals.update(); draw(); }, N = () => LONG[S.v], Q = () => spread(k, N()), worst = () => Math.max(...Q().bars.map((v) => Math.abs(v - 1))), showK = fig.choice('ey-q', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(N())); showK(); fig.clear(); frame(P, 142, 126); const q = Q(), Y = (/** @type {number} */ v) => -98 + 68 * v; q.bars.forEach((v, i) => { if (v) P.path(corners(-118 + 24 * i, Y(0), 20, 68 * v), { close: 1, fill: paint('blue'), stroke: 'none' }); }); P.path([[-124, Y(0)], [124, Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.3 }); P.path([[-124, Y(1)], [124, Y(1)]], { stroke: paint('yellow'), 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }); P.text([-118, -112], '0', { ...SMALL }, 0, 4); P.text([118, -112], '1', { ...SMALL }, 0, 4);
        const l = lines(fig, 312); l(48, `the first ${N()} members`, BOLD); l(84, `largest error of a bar: ${Math.round(100 * worst())}%`, bold('blue')); l(120, `mean of the arrows: ${dec(q.mean)}`, bold('yellow'));
      }
      const start = () => { S.v = 1; k = 's'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take $n\\sqrt2$ and find a number $N$ for which each bar has an error of less than $5\\%$.', setup: start, check: () => (k !== 's' ? 'take $n\\sqrt2$.' : worst() < 0.05 - 1e-9 || 'some bar has a larger error.'), why: '$N=500$ is enough. The sequence is an orbit of a rotation by an irrational angle.' },
          { goal: 'Take $n^2\\sqrt2$ and find a number $N$ for which the mean of the arrows is shorter than $0.02$.', setup: start, check: () => (k !== 'q' ? 'take $n^2\\sqrt2$.' : Q().mean < 0.02 || 'the mean is longer.'), why: '$N=1000$ is enough. Hermann Weyl proved in 1916 that this sequence fills the interval evenly.' },
          { goal: 'Take $\\log_{10}n$ and find a number $N\\ge50$ for which the mean of the arrows is shorter than $0.3$.', setup: start, impossible: true, check: () => (k !== 'l' ? 'take $\\log_{10}n$.' : N() < 50 ? 'take $N\\ge50$.' : `the mean has the length $${Q().mean.toFixed(3)}$.`), why: 'The sequence becomes slower and slower. $90\\%$ of the numbers up to $N$ are larger than $\\frac N{10}$, so their logarithms lie within $1$ of $\\log_{10}N$, and most of them are much closer. The mean stays near $0.34$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
