// ABOUTME: The figures of the page on convex optimization: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/convex-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, add, circle, num, pol, sub } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
const range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {(t: number) => Pt} */ f, n = 240) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));
const tex = (/** @type {number} */ x, k = 2) => num(x, k).replace('−', '-');

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Largest and smallest value of (cos t, sin t)·z on the disk round (−1.5, 0) with radius 1 and on the square round c with sides 2. @param {number} t @param {Pt} c */
export function spans(t, c) { const [x, y] = pol(1, t), h = Math.abs(x) + Math.abs(y), m = x * c[0] + y * c[1]; return { disk: [-1.5 * x - 1, -1.5 * x + 1], square: [m - h, m + h] }; }
/** The distance between that disk and that square, negative if they share inner points. @param {Pt} c */
export const gap = (c) => Math.hypot(Math.max(0, Math.abs(c[0] + 1.5) - 1), Math.max(0, Math.abs(c[1]) - 1)) - 1;
/** Three functions to test for convexity. @type {Record<string, (x: number) => number>} */
export const SHAPES = { sq: (x) => (x * x) / 2 - 2, abs: (x) => Math.abs(x) - 1, cub: (x) => (x ** 3 - 4 * x) / 5 };
/** How far the chord from a to b lies above the graph, at the worst place and at the best one. @param {string} f @param {number} a @param {number} b */
export function chordGap(f, a, b) { let lo = Infinity, hi = -Infinity; for (let i = 1; i < 60; i++) { const t = i / 60, d = (1 - t) * SHAPES[f](a) + t * SHAPES[f](b) - SHAPES[f]((1 - t) * a + t * b); lo = Math.min(lo, d); hi = Math.max(hi, d); } return [lo, hi]; }
/** Conjugates f*(y) and the place of the maximum. @type {Record<string, { f: (x: number) => number, star: (y: number) => number, at: (y: number) => number | null }>} */
export const PAIRS = {
  sq: { f: (x) => (x * x) / 2, star: (y) => (y * y) / 2, at: (y) => y },
  abs: { f: Math.abs, star: (y) => (Math.abs(y) <= 1 ? 0 : Infinity), at: (y) => (Math.abs(y) <= 1 ? (Math.abs(y) === 1 ? null : 0) : null) },
  exp: { f: Math.exp, star: (y) => (y > 0 ? y * Math.log(y) - y : y === 0 ? 0 : Infinity), at: (y) => (y > 0 ? Math.log(y) : null) },
};
/** The function max(−x, x/2, 2x − 3) and the ends of its subdifferential at x. @param {number} x */
export const bent = (x) => Math.max(-x, x / 2, 2 * x - 3);
/** @param {number} x @returns {Pt} */
export const slopes = (x) => (x < 0 ? [-1, -1] : x === 0 ? [-1, 0.5] : x < 2 ? [0.5, 0.5] : x === 2 ? [0.5, 2] : [2, 2]);
const WALLS = /** @type {[Pt, number][]} */ ([[[-1, 0], 0], [[0, -1], 0], [[1, 1], 3]]);
/** The point of the triangle x ≥ 0, y ≥ 0, x + y ≤ 3 nearest to q, and the multipliers of the three constraints. @param {Pt} q */
export function nearest(q) {
  const ok = (/** @type {Pt} */ z) => WALLS.every(([a, b]) => a[0] * z[0] + a[1] * z[1] <= b + 1e-9); if (ok(q)) return { p: q, l: [0, 0, 0] };
  for (let i = 0; i < 3; i++) { const [a, b] = WALLS[i], n = a[0] ** 2 + a[1] ** 2, k = (a[0] * q[0] + a[1] * q[1] - b) / n, p = /** @type {Pt} */ ([q[0] - k * a[0] + 0, q[1] - k * a[1] + 0]); if (k > 0 && ok(p)) return { p, l: [0, 1, 2].map((j) => (j === i ? k : 0)) }; }
  for (const [p, i, j] of /** @type {[Pt, number, number][]} */ ([[[0, 0], 0, 1], [[0, 3], 0, 2], [[3, 0], 1, 2]])) { const [a] = WALLS[i], [b] = WALLS[j], D = a[0] * b[1] - a[1] * b[0], d = sub(q, p), s = (d[0] * b[1] - d[1] * b[0]) / D, t = (a[0] * d[1] - a[1] * d[0]) / D; if (s >= 0 && t >= 0) return { p, l: [0, 1, 2].map((k) => (k === i ? s : k === j ? t : 0) + 0) }; }
  throw new Error('no nearest point');
}
/** Two problems: the lowest value t for each value u of the constraint, the domain, p* and the bound for the price λ. @type {Record<string, { t: (u: number) => number, u: Pt, best: number, bound: (l: number) => number, touch: (l: number) => number }>} */
export const PRICES = {
  bowl: { t: (u) => (1 - u) ** 2, u: [-2, 2], best: 1, bound: (l) => l - (l * l) / 4, touch: (l) => 1 - l / 2 },
  hill: { t: (u) => 2.5 - u / 2 - (u * u) / 4, u: [-2, 2], best: 2.5, bound: (l) => Math.min(2.5 - 2 * l, 0.5 + 2 * l), touch: (l) => (l > 0.5 ? -2 : 2) },
};
/** Whether the matrix with 1 on the diagonal and x, y, z beside it is positive semidefinite. @param {number} x @param {number} y @param {number} z */
export const psd = (x, y, z) => Math.abs(x) <= 1 && Math.abs(y) <= 1 && Math.abs(z) <= 1 && 1 + 2 * x * y * z - x * x - y * y - z * z >= -1e-9;
/** The points of gradient descent for (x² + 4y²)/2 from (3, 2). @param {number} s the step @param {number} [n] */
export const descent = (s, n = 12) => range(0, n, (k) => [3 * (1 - s) ** Math.round(k), 2 * (1 - 4 * s) ** Math.round(k)], n);
/** The minimum of (x − y)²/2 + λ|x|. @param {number} y @param {number} l */
export const shrink = (y, l) => Math.sign(y) * Math.max(Math.abs(y) - l, 0) + 0;
/** The minimum of c·z/m − ln x − ln y − ln(3 − x − y), by Newton's method. @param {Pt} c @param {number} m @returns {Pt} */
export function center(c, m) {
  let [x, y] = [1, 1]; const F = (/** @type {number} */ a, /** @type {number} */ b) => (a > 0 && b > 0 && a + b < 3 ? (c[0] * a + c[1] * b) / m - Math.log(a) - Math.log(b) - Math.log(3 - a - b) : Infinity);
  for (let i = 0; i < 200; i++) { const s = 3 - x - y, g = [c[0] / m - 1 / x + 1 / s, c[1] / m - 1 / y + 1 / s], h = 1 / s ** 2, a = 1 / x ** 2 + h, d = 1 / y ** 2 + h, D = a * d - h * h, v = [-(d * g[0] - h * g[1]) / D, -(a * g[1] - h * g[0]) / D]; let t = 1; while (F(x + t * v[0], y + t * v[1]) > F(x, y) && t > 1e-9) t /= 2; x += t * v[0]; y += t * v[1]; if (Math.hypot(v[0], v[1]) < 1e-12) break; }
  return [x, y];
}
/** Sixty noisy steps for x²/2 from 3: each gradient is x plus 1 or minus 1. @param {number} run @param {(k: number) => number} step */
export function noisy(run, step) { let s = run * 7919 + 17, x = 3; const out = [3]; for (let k = 1; k <= 60; k++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; x -= step(k) * (x + ((s >> 16) & 1 ? 1 : -1)); out.push(x); } return out; }
export const RULES = /** @type {Record<string, (k: number) => number>} */ ({ half: () => 0.5, tenth: () => 0.1, k: (k) => 1 / k });

// ---- a window on the plane ----

/** The box round (ox, oy), 2a wide and 2b high. @param {any} fig @param {number} cx @param {number} cy @param {number} u @param {Pt} o @param {number} a @param {number} b */
function view(fig, cx, cy, u, [ox, oy], a, b) {
  const P = fig.plane(cx, cy, u, a, b, true), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0] - ox, z[1] - oy]), inside = (/** @type {Pt} */ z) => Math.abs(z[0] - ox) <= a + 1e-9 && Math.abs(z[1] - oy) <= b + 1e-9;
  return {
    P, at, inside,
    frame(fill = 'var(--inset)') {
      P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill, stroke: paint('line') });
      for (let x = Math.ceil(ox - a); x <= ox + a; x++) P.path([[x - ox, -b], [x - ox, b]], { stroke: paint(x ? 'line' : 'mute'), 'stroke-width': x ? 0.7 : 1 });
      for (let y = Math.ceil(oy - b); y <= oy + b; y++) P.path([[-a, y - oy], [a, y - oy]], { stroke: paint(y ? 'line' : 'mute'), 'stroke-width': y ? 0.7 : 1 });
    },
    /** A curve, cut off at the box. @param {Pt[]} zs @param {any} style */
    path(zs, style) { /** @type {Pt[]} */ let run = []; for (const z of zs) { if (inside(z)) run.push(at(z)); else { if (run.length > 1) P.path(run, style); run = []; } } if (run.length > 1) P.path(run, style); },
    region: (/** @type {Pt[]} */ zs, /** @type {any} */ style) => P.path(zs.map(at), { close: 1, ...style }),
    /** The part in the box of the line p·z = c. @param {Pt} p @param {number} c @param {any} style */
    line(p, c, style) { const d = c - p[0] * ox - p[1] * oy, /** @type {Pt[]} */ E = []; if (!near(p[1], 0)) for (const x of [-a, a]) { const y = (d - p[0] * x) / p[1]; if (Math.abs(y) <= b) E.push([x, y]); } if (!near(p[0], 0)) for (const y of [-b, b]) { const x = (d - p[1] * y) / p[0]; if (Math.abs(x) < a) E.push([x, y]); } if (E.length > 1) P.path([E[0], E[E.length - 1]], style); },
    dot: (/** @type {Pt} */ z, /** @type {number} */ r, /** @type {string} */ c) => P.dot(at(z), r, paint(c)),
    name: (/** @type {Pt} */ z, /** @type {string} */ s, /** @type {string} */ c, dx = 0, dy = -13) => P.text(at(z), s, { ...THICK, ...mid(c), class: 'halo' }, dx, dy),
    arrow: (/** @type {Pt} */ z, /** @type {Pt} */ v, /** @type {string} */ c) => arrow(P, at(z), v, paint(c)),
    /** @param {string} key @param {string} label @param {Pt} z @param {any} o @param {(z: Pt) => void} move */
    drag(key, label, z, { ok, say, c = 'yellow', ...o }, move) { const back = (/** @type {Pt} */ w) => /** @type {Pt} */ ([w[0] + ox, w[1] + oy]); P.drag(key, label, at(z), { ...o, color: paint(c), ok: (/** @type {Pt} */ w) => ok(back(w)), say: (/** @type {Pt} */ w) => say(back(w)) }, (/** @type {Pt} */ w) => move(back(w))); },
  };
}
const pair = (/** @type {Pt} */ z) => `(${num(z[0])}, ${num(z[1])})`;

export const FIGURES = {
  // A disk and a square with a line that shall separate them.
  separate: {
    height: 270, last: 190,
    desc: 'A blue disk and a green square in the plane, and a yellow line. The square can be moved, and the line can be turned and pushed.',
    draw(fig) {
      const V = view(fig, 145, 130, 32, [0, 0], 4.2, 3.7), A = fig.control('se-a', 6), T = fig.control('se-t', 0), aOut = fig.control('se-a-v'), tOut = fig.control('se-t-v'); /** @type {Pt} */ let c = [1.5, 1]; const ang = () => (+A.value * Math.PI) / 12, t = () => +T.value / 4, change = () => { goals.update(); draw(); }; for (const s of [A, T]) s.addEventListener('input', change);
      const state = () => { const { disk, square } = spans(ang(), c), below = disk[1] <= t() + 1e-9 && square[0] >= t() - 1e-9, above = disk[0] >= t() - 1e-9 && square[1] <= t() + 1e-9, strict = (disk[1] < t() - 1e-9 && square[0] > t() + 1e-9) || (disk[0] > t() + 1e-9 && square[1] < t() - 1e-9); return { sep: below || above, strict }; };
      function draw() {
        fig.clear(); aOut.textContent = `${15 * +A.value}°`; tOut.textContent = num(t()); V.frame(); V.region(circle([-1.5, 0], 1), { fill: wash('blue', 30), stroke: paint('blue') }); V.region([[c[0] - 1, c[1] - 1], [c[0] + 1, c[1] - 1], [c[0] + 1, c[1] + 1], [c[0] - 1, c[1] + 1]], { fill: wash('green', 30), stroke: paint('green') });
        V.line(pol(1, ang()), t(), { stroke: paint('yellow'), 'stroke-width': 3 }); V.drag('c', 'the centre of the square', c, { c: 'green', ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 3 && Math.abs(z[1]) <= 2.5, say: pair }, (/** @type {Pt} */ z) => { c = z; change(); });
        const l = lines(fig, 312), g = gap(c), s = state(); l(46, 'the two sets', bold('mute')); l(70, g > 1e-9 ? `distance ${num(g)}` : g > -1e-9 ? 'touch in one point' : 'have inner points in common'); l(118, 'the line', bold('yellow')); l(142, s.strict ? 'separates them strictly' : s.sep ? 'separates them' : 'does not separate them'); if (s.sep && !s.strict) l(166, 'and touches one or both');
      }
      const start = (/** @type {Pt} */ z) => () => { c = z; A.value = 6; T.value = 0; };
      const goals = fig.goals({
        state: () => [c, +A.value, +T.value],
        targets: [
          { goal: 'Do not move the square. Put the line strictly between the two sets.', setup: start([1.5, 1]), check: () => (!near(c[0], 1.5) || !near(c[1], 1) ? 'the square was moved. Put its centre at $(1.5,1)$.' : state().strict || 'the line meets one of the sets, or both lie on the same side.'), hint: 'A vertical line has the angle $0^\\circ$.', why: 'The disk lies on one side and the square on the other one, and both have a positive distance to the line.' },
          { goal: 'Let the two sets touch in one point, and separate them.', setup: start([1.5, 1]), check: () => (Math.abs(gap(c)) > 1e-9 ? 'the sets do not touch.' : state().sep || 'the line does not separate them.'), hint: 'The right end of the disk is the point $(-0.5,0)$.', why: 'The line passes through the common point and touches both sets there. It is a supporting line of both. No line separates them strictly any more.' },
          { goal: 'Separate the two sets while they have inner points in common.', setup: start([1.5, 1]), impossible: true, check: () => (gap(c) > -1e-9 ? 'the sets have no common inner points.' : 'the line does not separate them.'), why: 'A small disk round a common inner point lies in both sets. It would have to lie on both sides of the line, so in the line itself.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A graph and a chord between two of its points.
  chord: {
    height: 290, last: 190,
    desc: 'The graph of a function and a chord between two points of it. The parts of the chord below the graph are pink.',
    draw(fig) {
      const V = view(fig, 145, 140, 39, [0, 0], 3.3, 3.3); let f = 'cub', a = 0.5, b = 2.5; const change = () => { goals.update(); draw(); }, show = fig.choice('ch-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), F = (/** @type {number} */ x) => SHAPES[f](x);
      function draw() {
        fig.clear(); show(); V.frame(); V.path(range(-3.3, 3.3, (x) => [x, F(x)]), { stroke: paint('blue'), 'stroke-width': 2.5 }); const at = (/** @type {number} */ t) => /** @type {Pt} */ ([(1 - t) * a + t * b, (1 - t) * F(a) + t * F(b)]); for (let i = 0; i < 60; i++) { const m = at((i + 0.5) / 60); V.path([at(i / 60), at((i + 1) / 60)], { stroke: paint(m[1] < F(m[0]) - 1e-9 ? 'pink' : 'yellow'), 'stroke-width': 3 }); }
        for (const [k, x, y, set] of /** @type {[string, number, number, (x: number) => void][]} */ ([['a', a, b, (x) => { a = x; }], ['b', b, a, (x) => { b = x; }]])) V.drag(k, `the end ${k} of the chord`, [x, F(x)], { flat: true, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 3 && !near(z[0], y), say: (/** @type {Pt} */ z) => `x = ${num(z[0])}` }, (/** @type {Pt} */ z) => { set(z[0]); change(); });
        const [lo, hi] = chordGap(f, a, b), l = lines(fig, 312); l(46, `from x = ${num(Math.min(a, b))}`); l(70, `to x = ${num(Math.max(a, b))}`); l(118, 'the chord', bold('yellow')); l(142, hi < 1e-9 && lo > -1e-9 ? 'lies on the graph' : lo > -1e-9 ? 'lies above the graph' : hi < 1e-9 ? 'lies below the graph' : 'crosses the graph', bold(lo > -1e-9 ? 'green' : 'pink'));
      }
      const start = (/** @type {string} */ g, /** @type {number} */ x, /** @type {number} */ y) => () => { f = g; a = x; b = y; }, other = 'this is another function.';
      const goals = fig.goals({
        state: () => [f, a, b],
        targets: [
          { goal: 'Take the third function. Find a chord with a part below the graph.', setup: start('cub', 0.5, 2.5), check: () => (f !== 'cub' ? other : chordGap(f, a, b)[0] < -1e-9 || 'no part of the chord lies below the graph.'), hint: 'Move one end to the left.', why: 'One such chord is enough: the function is not convex. On the part with $x\\ge0$ alone it is convex.' },
          { goal: 'Take $|x|-1$. Find a chord that lies on the graph.', setup: start('abs', -1, 2), check: () => (f !== 'abs' ? other : chordGap(f, a, b)[1] < 1e-9 || 'the chord lies above the graph.'), hint: 'Both ends must lie on the same side of $0$.', why: 'The function is convex, because equality is allowed. It is not strictly convex, because there are such chords.' },
          { goal: 'Take $\\frac{x^2}2-2$. Find a chord with a part below the graph.', setup: start('sq', -1, 2), impossible: true, check: () => (f !== 'sq' ? other : 'the whole chord lies above the graph.'), why: 'At the place $(1-t)a+tb$ the chord lies above the graph by $\\frac12t(1-t)(a-b)^2$. This is never negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The highest line of a given slope below a graph.
  conjugate: {
    height: 290, last: 214,
    desc: 'The graph of a function and the highest line with the chosen slope that does not rise above the graph. The line cuts the vertical axis at minus the conjugate.',
    draw(fig) {
      const V = view(fig, 145, 140, 41, [0, 0.8], 3.1, 3.1), s = fig.control('cj-y', 1), out = fig.control('cj-y-v'); let f = 'sq'; const y = () => +s.value / 2, change = () => { goals.update(); draw(); }, show = fig.choice('cj-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), star = () => PAIRS[f].star(y()); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.textContent = num(y()); V.frame(); V.path(range(-3.1, 3.1, (x) => [x, PAIRS[f].f(x)], 400), { stroke: paint('blue'), 'stroke-width': 2.5 }); const c = star(), x = PAIRS[f].at(y()), l = lines(fig, 312); l(46, `slope y = ${num(y())}`, bold('yellow'));
        if (c === Infinity) { l(94, 'every line with this slope'); l(118, 'rises above the graph'); l(166, 'f*(y) = ∞', bold('pink')); return; }
        V.line([-y(), 1], -c, { stroke: paint('yellow'), 'stroke-width': 3 }); if (x !== null) V.dot([x, PAIRS[f].f(x)], 6, 'blue'); V.dot([0, -c], 7, 'green'); l(94, `the line ${num(y())}·x ${c >= 0 ? '−' : '+'} ${num(Math.abs(c), 3)}`); l(118, x === null ? (f === 'exp' ? 'comes as close as we want' : 'lies along the graph') : `touches at x = ${num(x, 3)}`); l(166, `f*(y) = ${num(c, 3)}`, bold('green')); l(190, `it meets the axis at ${num(-c, 3)}`);
      }
      const start = (/** @type {string} */ g) => () => { f = g; s.value = 1; }, other = 'this is another function.', now = () => (star() === Infinity ? 'the conjugate is infinite.' : `the conjugate is $${tex(star())}$.`);
      const goals = fig.goals({
        state: () => [f, +s.value],
        targets: [
          { goal: 'Take $\\frac{x^2}2$. Find a slope at which the conjugate is $2$.', setup: start('sq'), check: () => (f !== 'sq' ? other : near(star(), 2) || now()), hint: 'Which slopes make the line cut the axis at $-2$?', why: 'The line touches at $x=y$, so $f^*(y)=y\\cdot y-\\frac{y^2}2=\\frac{y^2}2$. This function is its own conjugate.' },
          { goal: 'Take $|x|$. Find a slope at which the conjugate is infinite.', setup: start('abs'), check: () => (f !== 'abs' ? other : star() === Infinity || now()), hint: 'The line must be steeper than the graph.', why: 'For $y\\gt1$ the difference $yx-|x|=(y-1)x$ grows without a bound for large $x$. For $y\\lt-1$ it grows for $x\\to-\\infty$.' },
          { goal: 'Take $|x|$. Find a slope at which the conjugate is finite, but not $0$.', setup: start('abs'), impossible: true, check: () => (f !== 'abs' ? other : now()), why: 'If $|y|\\le1$, then $yx\\le|x|$ with equality at $0$, so the maximum of $yx-|x|$ is $0$. If $|y|\\gt1$, there is no maximum.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines that touch a bent graph from below.
  subgradient: {
    height: 290, last: 190,
    desc: 'A graph made of three straight pieces with two corners. A line of the chosen slope passes through the chosen point of the graph. Parts of the graph below the line are pink.',
    draw(fig) {
      const V = view(fig, 145, 140, 38, [0.5, 1.6], 3.3, 3.3), s = fig.control('su-g', -4), out = fig.control('su-g-v'); let x = 2; const g = () => +s.value / 4, change = () => { goals.update(); draw(); }, good = () => g() >= slopes(x)[0] && g() <= slopes(x)[1]; s.addEventListener('input', change);
      function draw() {
        fig.clear(); out.textContent = num(g()); V.frame(); const under = (/** @type {number} */ t) => bent(t) < bent(x) + g() * (t - x) - 1e-9, Z = range(-2.8, 3.8, (t) => [t, bent(t)], 396); V.path(Z, { stroke: paint('blue'), 'stroke-width': 3 }); for (let i = 0; i < Z.length - 1; i++) if (under((Z[i][0] + Z[i + 1][0]) / 2)) V.path([Z[i], Z[i + 1]], { stroke: paint('pink'), 'stroke-width': 3 }); V.line([-g(), 1], bent(x) - g() * x, { stroke: paint('yellow'), 'stroke-width': 2.5 });
        V.drag('x', 'the point on the graph', [x, bent(x)], { flat: true, c: 'green', ok: (/** @type {Pt} */ z) => z[0] >= -1.5 && z[0] <= 3, say: (/** @type {Pt} */ z) => `x = ${num(z[0])}` }, (/** @type {Pt} */ z) => { x = z[0]; change(); });
        const l = lines(fig, 312), [a, b] = slopes(x); l(46, `x = ${num(x)}`, bold('green')); l(70, `f(x) = ${num(bent(x))}`); l(118, `slope g = ${num(g())}`, bold('yellow')); l(142, good() ? 'the line stays below' : 'the graph falls below the line', bold(good() ? 'green' : 'pink')); l(166, a === b ? 'the graph is smooth here' : 'the graph has a corner here');
      }
      const start = (/** @type {number} */ t) => () => { x = t; s.value = -4; }, now = () => (good() ? 'this slope is allowed, but it is not what the goal asks for.' : 'the graph falls below the line.');
      const goals = fig.goals({
        state: () => [x, +s.value],
        targets: [
          { goal: 'Take the corner at $x=2$. Find a slope for which the line stays below the graph, and which is not the slope of a piece of the graph.', setup: start(2), check: () => (x !== 2 ? 'the point is not at $x=2$.' : (good() && g() !== 0.5 && g() !== 2) || now()), hint: 'The two pieces have the slopes $0.5$ and $2$.', why: 'All slopes from $0.5$ to $2$ are allowed at this corner.' },
          { goal: 'Find a point at which the line with the slope $0$ stays below the graph.', setup: start(2), check: () => (g() !== 0 ? 'the slope is not $0$.' : good() || now()), hint: 'Look for the lowest point of the graph.', why: 'At $x=0$ the slopes from $-1$ to $0.5$ are allowed. The slope $0$ says that $f(t)\\ge f(0)$ for all $t$, so $0$ is a minimum.' },
          { goal: 'Take $x=1$. Find a slope other than $0.5$ for which the line stays below the graph.', setup: start(1), impossible: true, check: () => (x !== 1 ? 'the point is not at $x=1$.' : now()), why: 'Near $x=1$ the graph is a straight line with the slope $0.5$. A line through the same point with another slope lies above it on one side.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The nearest point of a triangle and the walls that hold it.
  wall: {
    height: 300, last: 214,
    desc: 'A triangle with three sides, a point q and the point p of the triangle nearest to q. When p is a corner held by two sides, two arrows at p point out of the triangle and add up to q − p. The sides push back with the opposite arrows.',
    draw(fig) {
      const V = view(fig, 145, 145, 50, [1.5, 1.5], 2.7, 2.7); /** @type {Pt} */ let q = [1, 1]; const fits = (/** @type {Pt} */ z) => { const { p, l } = nearest(z); return l.filter((x) => x > 1e-9).length < 2 || WALLS.every(([a], i) => [0, 1].every((j) => Math.abs(p[j] + l[i] * a[j] - 1.5) <= 2.55)); }; const change = () => { goals.update(); draw(); }, C = ['pink', 'violet', 'blue'];
      function draw() {
        fig.clear(); V.frame(); V.region([[0, 0], [3, 0], [0, 3]], { fill: wash('green', 18), stroke: 'none' }); const { p, l: L } = nearest(q), ends = /** @type {[Pt, Pt][]} */ ([[[0, 0], [0, 3]], [[0, 0], [3, 0]], [[3, 0], [0, 3]]]); ends.forEach(([a, b], i) => V.path([a, b], { stroke: paint(C[i]), 'stroke-width': L[i] > 1e-9 ? 5 : 2.5 }));
        if (abs(sub(q, p)) > 1e-9) V.path([p, q], { stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '5 4' }); if (L.filter((x) => x > 1e-9).length > 1) WALLS.forEach(([a], i) => { if (L[i] > 1e-9) V.arrow(p, [L[i] * a[0], L[i] * a[1]], C[i]); }); V.dot(p, 7, 'green'); V.drag('q', 'the point q', q, { ok: (/** @type {Pt} */ z) => Math.abs(z[0] - 1.5) <= 2.5 && Math.abs(z[1] - 1.5) <= 2.5 && fits(z), say: pair }, (/** @type {Pt} */ z) => { q = z; change(); });
        const l = lines(fig, 312); l(46, `q = ${pair(q)}`, bold('yellow')); l(70, `p = ${pair(p)}`, bold('green')); l(118, 'prices of the sides', bold('mute')); l(142, `left side: ${num(L[0])}`, bold('pink')); l(166, `lower side: ${num(L[1])}`, bold('violet')); l(190, `slanted side: ${num(L[2])}`, bold('blue'));
      }
      const count = () => nearest(q).l.filter((x) => x > 1e-9).length, setup = () => { q = [1, 1]; }, now = () => `${count() ? `${count()} of the prices ${count() === 1 ? 'is' : 'are'} positive.` : 'all prices are $0$.'}`;
      const goals = fig.goals({
        state: () => q,
        targets: [
          { goal: 'Make exactly one price positive.', setup, check: () => count() === 1 || now(), hint: 'Move $q$ a little out of the triangle, across the middle of a side.', why: 'Only this side stops $p$ from coming closer to $q$. The vector $q-p$ is at a right angle to it.' },
          { goal: 'Make two prices positive at the same time.', setup, check: () => count() === 2 || now(), hint: 'Then $p$ is a corner. Move $q$ far out behind a corner.', why: 'The vector $q-p$ is a sum of one vector at a right angle to each of the two sides, with positive factors.' },
          { goal: 'Make a price positive whose side does not contain $p$.', setup, impossible: true, check: () => now(), why: 'A side that $p$ does not touch does not stop it. If only such a side were in the way, $p$ could move a little closer to $q$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The best line below the values of a problem.
  price: {
    height: 300, last: 214,
    desc: 'A curve that gives the lowest cost t for each value u of the constraint. The allowed part u ≤ 0 is green. A line with the slope −λ lies below the whole curve and cuts the axis at the dual bound.',
    draw(fig) {
      const V = view(fig, 145, 145, 50, [0, 1.6], 2.4, 2.7), s = fig.control('pr-l', 1), out = fig.control('pr-l-v'); let k = 'bowl'; const l0 = () => +s.value / 4, change = () => { goals.update(); draw(); }, show = fig.choice('pr-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), b = () => PRICES[k].bound(l0()); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.textContent = num(l0()); V.frame(); const { t, u, best, touch } = PRICES[k]; V.path(range(0, u[1], (x) => [x, t(x)]), { stroke: paint('mute'), 'stroke-width': 3 }); V.path(range(u[0], 0, (x) => [x, t(x)]), { stroke: paint('green'), 'stroke-width': 4 }); V.line([l0(), 1], b(), { stroke: paint('yellow'), 'stroke-width': 2.5 }); const z = /** @type {Pt} */ ([touch(l0()), t(touch(l0()))]); if (V.inside(z)) V.dot(z, 5, 'yellow'); V.dot([0, best], 7, 'green'); if (V.inside([0, b()])) V.dot([0, b()], 7, 'yellow');
        const l = lines(fig, 312); l(46, `price λ = ${num(l0())}`, bold('yellow')); l(94, 'smallest allowed cost', bold('green')); l(118, `p* = ${num(best)}`); l(154, 'bound from the line', bold('yellow')); l(178, `g(λ) = ${num(b())}`); l(202, `gap ${num(best - b())}`, bold('pink'));
      }
      const start = (/** @type {string} */ x) => () => { k = x; s.value = 1; }, other = 'this is the other problem.', now = () => `the bound is $${tex(b())}$.`;
      const goals = fig.goals({
        state: () => [k, +s.value],
        targets: [
          { goal: 'Take the convex problem. Find a price for which the bound is equal to $p^*$.', setup: start('bowl'), check: () => (k !== 'bowl' ? other : near(b(), 1) || now()), hint: 'The line must touch the curve above $u=0$.', why: 'For $\\lambda=2$ the line touches the curve at $(0,1)$. This price proves that no allowed point costs less than $1$.' },
          { goal: 'Take the other problem. Find the price with the best bound.', setup: start('hill'), check: () => (k !== 'hill' ? other : near(b(), 1.5) || now()), hint: 'The line should touch both ends of the curve.', why: 'The best bound is $1.5$, but $p^*=2.5$. The line cannot come closer, because the curve is bent the wrong way. The gap is $1$.' },
          { goal: 'Find a problem and a price $\\lambda\\ge0$ for which the bound is larger than $p^*$.', setup: start('bowl'), impossible: true, check: () => now(), why: 'The line lies below the curve. At an allowed point $u\\le0$ it has the height $g(\\lambda)-\\lambda u\\ge g(\\lambda)$. So every allowed cost is at least $g(\\lambda)$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Slices of the set of positive semidefinite matrices with 1 on the diagonal.
  slice: {
    height: 300, last: 238,
    desc: 'A slice of the set of matrices with ones on the diagonal and the entries x, y, z beside it. The green region contains the matrices that are positive semidefinite.',
    draw(fig) {
      const V = view(fig, 145, 145, 102, [0, 0], 1.3, 1.3), s = fig.control('sl-z', 0), out = fig.control('sl-z-v'); /** @type {Pt} */ let q = [0, 0]; const z = () => +s.value / 4, change = () => { goals.update(); draw(); }, ok = () => psd(q[0], q[1], z()), value = () => (3 - q[0] - q[1] - z()) / 2; s.addEventListener('input', change);
      function draw() {
        fig.clear(); out.textContent = num(z()); V.frame(); const f = Math.acos(z()); V.region(range(0, 2 * Math.PI, (t) => [Math.cos(t), Math.cos(t - f)]), { fill: wash('green', 25), stroke: paint('green'), 'stroke-width': 2.5 }); V.drag('q', 'the entries x and y', q, { step: 0.25, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 1 && Math.abs(w[1]) <= 1, say: pair }, (/** @type {Pt} */ w) => { q = w; change(); });
        const l = lines(fig, 312), m = (/** @type {number[]} */ r) => r.map((x) => num(x)).join('\u2002 '); l(40, 'the matrix', bold('yellow')); l(64, m([1, q[0], q[1]])); l(86, m([q[0], 1, z()])); l(108, m([q[1], z(), 1])); l(146, ok() ? 'positive semidefinite' : 'not positive semidefinite', bold(ok() ? 'green' : 'pink')); l(186, `(3 − x − y − z)/2 = ${num(value(), 3)}`, BOLD);
      }
      const setup = () => { q = [0, 0]; s.value = 0; }, now = () => (ok() ? `the value is $${tex(value(), 3)}$.` : 'the matrix is not positive semidefinite.');
      const goals = fig.goals({
        state: () => [q, +s.value],
        targets: [
          { goal: 'Find a positive semidefinite matrix whose entries are all $1$ or $-1$, with the value $2$.', setup, check: () => (ok() && near(value(), 2) && [q[0], q[1], z()].every((x) => near(Math.abs(x), 1))) || now(), hint: 'Two of the three entries must be $-1$. Which one can be $1$?', why: 'This matrix is a real cut of a triangle: two corners on one side, one on the other side. It cuts two of the three edges.' },
          { goal: 'Find a positive semidefinite matrix with a value larger than $2$.', setup, check: () => (ok() && value() > 2 + 1e-9) || now(), hint: 'Take three equal entries.', why: 'For $x=y=z=-\\frac12$ the value is $\\frac94$. It belongs to three vectors with angles of $120^\\circ$, not to a cut.' },
          { goal: 'Find a positive semidefinite matrix with a value larger than $\\frac94$.', setup, impossible: true, check: () => now(), why: 'For a positive semidefinite matrix $M$ and $e=(1,1,1)$ we have $e^\\top Me=3+2(x+y+z)\\ge0$. So $x+y+z\\ge-\\frac32$, and the value is at most $\\frac94$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Twelve steps of gradient descent in a narrow valley.
  descent: {
    height: 270, last: 190,
    desc: 'The level curves of a valley that is steeper upwards than sideways, and the first twelve points of gradient descent.',
    draw(fig) {
      const V = view(fig, 145, 130, 34, [0, 0], 4, 3.4), s = fig.control('de-s', 2), out = fig.control('de-s-v'), step = () => +s.value / 20, change = () => { goals.update(); draw(); }, end = () => { const z = descent(step()); return abs(z[z.length - 1]); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); out.textContent = num(step()); V.frame(); for (const r of [1, 2, 3, 4, 5]) V.path(range(0, 2 * Math.PI, (t) => [r * Math.cos(t), (r / 2) * Math.sin(t)], 360), { stroke: paint('blue'), 'stroke-width': 1.2 }); const Z = descent(step()), n = Z.findIndex((z) => !V.inside(z)), D = n < 0 ? Z : Z.slice(0, n); V.path(D, { stroke: paint('yellow'), 'stroke-width': 2 }); D.forEach((z, i) => V.dot(z, i ? 4 : 7, 'yellow')); V.dot([0, 0], 5, 'green');
        const l = lines(fig, 312); l(46, `step α = ${num(step())}`, bold('yellow')); l(94, 'each step multiplies'); l(118, `x by ${num(1 - step())}`); l(142, `y by ${num(1 - 4 * step())}`); l(178, `distance after 12 steps: ${end() < 0.01 ? num(end(), 4) : num(end())}`, bold('green'));
      }
      const setup = () => { s.value = 2; }, now = () => `the distance after twelve steps is $${tex(end(), 3)}$.`;
      const goals = fig.goals({
        state: () => +s.value,
        targets: [
          { goal: 'Come closer than $0.01$ to the minimum with twelve steps.', setup, check: () => end() < 0.01 || now(), hint: 'Both factors should have a small absolute value.', why: 'For $\\alpha=0.4$ the factors are $0.6$ and $-0.6$. This is the best compromise between the flat and the steep direction.' },
          { goal: 'Find a step for which the points neither come close to the minimum nor run away.', setup, check: () => step() === 0.5 || now(), hint: 'One of the factors must be $-1$.', why: 'For $\\alpha=0.5$ the number $y$ jumps between $2$ and $-2$ for ever.' },
          { goal: 'Find a step larger than $0.5$ with which the points approach the minimum.', setup, impossible: true, check: () => (step() <= 0.5 ? 'the step is not larger than $0.5$.' : now()), why: 'Then the factor $1-4\\alpha$ is less than $-1$, and $|y|$ grows with each step. The steepest direction limits the step.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The proximal step for λ|x|.
  prox: {
    height: 270, last: 190,
    desc: 'The graph of half the squared distance to y plus λ times the absolute value of x, and its lowest point.',
    draw(fig) {
      const V = view(fig, 145, 130, 38, [0, 2.6], 3.5, 3.1); let y = 2.5, lam = 0.5; const change = () => { goals.update(); draw(); }, show = fig.choice('px-l', () => lam, (/** @type {string} */ v) => { lam = +v; change(); }), F = (/** @type {number} */ x) => (x - y) ** 2 / 2 + lam * Math.abs(x);
      function draw() {
        fig.clear(); show(); V.frame(); V.path(range(-3.5, 3.5, (x) => [x, F(x)], 420), { stroke: paint('blue'), 'stroke-width': 2.5 }); const m = shrink(y, lam); V.path([[m, 0], [m, F(m)]], { stroke: paint('green'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); V.dot([m, F(m)], 7, 'green'); V.drag('y', 'the point y', [y, 0], { flat: true, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 3, say: (/** @type {Pt} */ z) => `y = ${num(z[0])}` }, (/** @type {Pt} */ z) => { y = z[0]; change(); });
        const l = lines(fig, 312); l(46, `y = ${num(y)}`, bold('yellow')); l(70, `λ = ${num(lam)}`); l(118, 'lowest point', bold('green')); l(142, `x = ${num(m)}`, bold('green')); l(178, m === 0 ? 'y is moved to 0' : `y is moved by ${num(lam)} towards 0`);
      }
      const setup = () => { y = 2.5; lam = 0.5; }, now = () => `the lowest point is at $${tex(shrink(y, lam))}$.`;
      const goals = fig.goals({
        state: () => [y, lam],
        targets: [
          { goal: 'Find $y\\ne0$ and $\\lambda$ for which the lowest point is at $0$.', setup, check: () => (y !== 0 && shrink(y, lam) === 0) || (y === 0 ? '$y$ is $0$.' : now()), hint: 'Make $\\lambda$ large or $y$ small.', why: 'If $|y|\\le\\lambda$, the corner of $\\lambda|x|$ holds the minimum at $0$. In this way small values become exactly $0$.' },
          { goal: 'Find $y$ and $\\lambda$ for which the lowest point is at $-1$.', setup, check: () => near(shrink(y, lam), -1) || now(), hint: '$y$ must be negative, with $|y|=1+\\lambda$.', why: 'For $x\\lt0$ the slope of the function is $x-y-\\lambda$. It is $0$ at $x=y+\\lambda$.' },
          { goal: 'Find $y$ and $\\lambda$ for which the lowest point is farther away from $0$ than $y$.', setup, impossible: true, check: () => now(), why: 'At a point $x$ with $|x|\\gt|y|$ both terms are larger than at $y$: the first one is $0$ at $y$, and $\\lambda|x|\\gt\\lambda|y|$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The central path of a linear program in a triangle.
  central: {
    height: 300, last: 214,
    desc: 'A triangle, the direction in which the cost falls, and a path of points inside the triangle. For small μ the point is close to the best corner.',
    draw(fig) {
      const V = view(fig, 145, 145, 62, [1.4, 1.4], 2.1, 2.1), s = fig.control('ce-k', 0), out = fig.control('ce-k-v'), COST = /** @type {Record<string, { c: Pt, best: number }>} */ ({ up: { c: [-1, -2], best: -6 }, down: { c: [1, 1], best: 0 }, right: { c: [-1, 0], best: -3 } }); let k = 'up'; const m = (n = +s.value) => 4 / 2 ** n, change = () => { goals.update(); draw(); }, show = fig.choice('ce-c', () => k, (/** @type {string} */ v) => { k = v; change(); }), at = () => center(COST[k].c, m()), cost = (/** @type {Pt} */ z) => COST[k].c[0] * z[0] + COST[k].c[1] * z[1]; s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.textContent = num(m(), 4); V.frame(); V.region([[0, 0], [3, 0], [0, 3]], { fill: wash('green', 18), stroke: paint('green'), 'stroke-width': 2 }); const { c, best } = COST[k]; V.path(Array.from({ length: 11 }, (_, i) => center(c, m(i))), { stroke: paint('blue'), 'stroke-width': 2 }); const z = at(), d = abs(c); V.arrow([2.3, 2.3], [(-0.7 * c[0]) / d, (-0.7 * c[1]) / d], 'pink'); V.dot(z, 7, 'yellow');
        const l = lines(fig, 312); l(46, `μ = ${num(m(), 4)}`, bold('yellow')); l(70, `the point (${num(z[0], 3)}, ${num(z[1], 3)})`); l(106, `its cost ${num(cost(z), 3)}`); l(130, `best cost ${num(best)}`, bold('green')); l(166, `difference ${num(cost(z) - best, 3)}`, bold('blue')); l(190, `never more than 3μ = ${num(3 * m(), 3)}`);
      }
      const start = (/** @type {number} */ n) => () => { k = 'up'; s.value = n; }, now = () => `the cost differs from the best one by $${tex(cost(at()) - COST[k].best, 3)}$.`;
      const goals = fig.goals({
        state: () => [k, +s.value],
        targets: [
          { goal: 'Come so close to the best corner that the cost differs by less than $0.05$.', setup: start(0), check: () => cost(at()) - COST[k].best < 0.05 || now(), hint: 'Make $\\mu$ smaller.', why: 'Each halving of $\\mu$ also halves the bound $3\\mu$. So the number of halvings grows only like the logarithm of the accuracy.' },
          { goal: 'Find a cost and a $\\mu$ for which the point is closer than $0.35$ to $(1,1)$.', setup: start(6), check: () => abs(sub(at(), [1, 1])) < 0.35 || 'the point is farther away from $(1,1)$.', hint: 'Make $\\mu$ larger.', why: 'For large $\\mu$ the cost hardly counts. At $(1,1)$ the product $xy(3-x-y)$ of the distances from the constraints is the largest.' },
          { goal: 'Find a cost and a $\\mu\\gt0$ for which the point lies on an edge of the triangle.', setup: start(0), impossible: true, check: () => 'all three constraints still hold strictly.', why: 'On an edge one of the numbers $x$, $y$, $3-x-y$ is $0$, and its logarithm is $-\\infty$. The function that is minimized is infinite there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sixty steps with noisy gradients.
  noise: {
    height: 290, last: 214,
    desc: 'The distance from the minimum with its sign, over sixty steps. Each gradient has an error of plus or minus 1.',
    draw(fig) {
      const C = chart(fig, 145, 135, 262, 240, [-6, 62.5], [-3.4, 3.4]), s = fig.control('no-r', 1), out = fig.control('no-r-v'); let k = 'half'; const change = () => { goals.update(); draw(); }, show = fig.choice('no-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), xs = () => noisy(+s.value, RULES[k]), last = () => xs()[60]; s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.textContent = String(s.value); C.frame([20, 40], [-2, 0, 2]); const X = xs(); C.line(X.map((x, i) => [i, x]), { stroke: paint('yellow'), 'stroke-width': 2 }); C.dot([60, X[60]], 6, paint('yellow')); const l = lines(fig, 312), tail = X.slice(31), spread = Math.sqrt(tail.reduce((t, x) => t + x * x, 0) / tail.length); l(46, `run ${s.value}`, bold('yellow')); l(94, 'after 60 steps'); l(118, `x = ${num(last(), 3)}`, BOLD); l(154, 'typical size of x'); l(178, `in the last 30 steps: ${num(spread, 2)}`, bold('green'));
      }
      const start = (/** @type {string} */ r) => () => { k = r; s.value = 1; }, other = 'this is another rule.', now = () => `$x=${tex(last(), 3)}$ after the last step.`;
      const goals = fig.goals({
        state: () => [k, +s.value],
        targets: [
          { goal: 'Take the step $\\frac12$. Find a run that ends farther away than $0.8$ from the minimum.', setup: start('half'), check: () => (k !== 'half' ? other : Math.abs(last()) > 0.8 || now()), hint: 'Try more runs.', why: 'The errors never get smaller. With a constant step $x$ comes near the minimum quickly, but then it keeps jumping.' },
          { goal: 'Take the step $\\frac1k$. Find a run that ends closer than $0.02$ to the minimum.', setup: start('k'), check: () => (k !== 'k' ? other : Math.abs(last()) < 0.02 || now()), hint: 'Try more runs.', why: 'With this rule $x$ is minus the average of all errors so far. The average of sixty errors is often small.' },
          { goal: 'Take the step $\\frac1k$. Find a run that ends farther away than $1$ from the minimum.', setup: start('k'), impossible: true, check: () => (k !== 'k' ? other : now()), why: 'The first step has the length $1$ times the gradient $3\\pm1$ and forgets the start. After that $-x$ is an average of numbers $\\pm1$, and this lies between $-1$ and $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
