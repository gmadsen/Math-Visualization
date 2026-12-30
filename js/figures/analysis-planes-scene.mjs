// ABOUTME: The figures of the real analysis page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/analysis-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. `height`
// is that of the wide frame, `last` the lowest line of text a state can write.
// The mean value theorem has a figure module of its own (mean-value-theorem.mjs).

import { abs, circle, num, sub } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` });
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} [x] */
const lines = (fig, x = 345) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The numbers under a chart. @param {any} Q @param {number} y0 @param {number[]} xs */
const under = (Q, y0, xs) => xs.forEach((x) => Q.text([x, y0], num(x), TICK, 0, 17));
/** A slider: its value, a way to set it, and the label beside it. @param {any} fig @param {string} id @param {number} at @param {() => void} change @param {(v: number) => string} say */
function knob(fig, id, at, change, say) {
  const input = fig.control(id, at), out = fig.control(id + '-v');
  input.addEventListener('input', () => change());
  return { get v() { return +input.value; }, set v(x) { input.value = x; }, show() { out.textContent = say(+input.value); } };
}
/** Three decimals, or five for a number that would be shown as 1. @param {number} x */
const near = (x) => num(x, x < 1 - 1e-9 && x > 0.999 ? 5 : 3);
/** n + 1 equally spaced numbers from a to b. @param {number} a @param {number} b @param {number} n */
const grid = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** The place in a list nearest to w. @param {Pt[]} zs @param {Pt} w */
const nearest = (zs, w) => zs.reduce((best, z, i) => (abs(sub(z, w)) < abs(sub(zs[best], w)) ? i : best), 0);
const YELLOW = { stroke: 'var(--yellow)', 'stroke-width': 3 }, BLUE = { stroke: 'var(--blue)', 'stroke-width': 2.5 }, PINK = { stroke: 'var(--pink)', 'stroke-width': 2.5 }, GREEN = { stroke: 'var(--green)', 'stroke-width': 2.5 };
const wash = (/** @type {string} */ c, p = 22) => `color-mix(in srgb, var(--${c}) ${p}%, transparent)`;
/** A filled box of a chart. @param {any} Q @param {number} x0 @param {number} x1 @param {number} y0 @param {number} y1 @param {string} c @param {string} [edge] */
const area = (Q, x0, x1, y0, y1, c, edge = 'none') => Q.line([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { close: 1, fill: c, stroke: edge, 'stroke-width': 1 });

// ── The formulas behind the figures ──────────────────────────────────────
/** Does |x − a| < δ (x > 0) keep 1/x within ε of 1/a? @param {number} a @param {number} d @param {number} eps */
export const keeps = (a, d, eps) => a - d > 0 && 1 / (a - d) - 1 / a <= eps + 1e-9;
/** Upper and lower sum of x² on [0, 1] with n equal parts. @param {number} n */
export const sums = (n) => ({ U: ((n + 1) * (2 * n + 1)) / (6 * n * n), L: ((n - 1) * (2 * n - 1)) / (6 * n * n) });
/** 1 − x² + x⁴ − … with N + 1 terms. @param {number} x @param {number} N */
export const partial = (x, N) => { let s = 0; for (let k = 0; k <= N; k++) s += (-x * x) ** k; return s; };
/** The k-th positive and negative term of the two series. @type {Record<string, [(k: number) => number, (k: number) => number]>} */
export const TERMS = { harmonic: [(k) => 1 / (2 * k + 1), (k) => -1 / (2 * k + 2)], geometric: [(k) => 1 / 4 ** k, (k) => -1 / (2 * 4 ** k)] };
/** Fractions in [0, 1], one after the other. */
export const LISTED = [[0, 1], [1, 1], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]];
const bump = (/** @type {number} */ y) => (Math.abs(y) < 1 ? Math.exp(-1 / (1 - y * y)) : 0);
const YS = grid(-1, 1, 200), MASS = YS.reduce((s, y) => s + bump(y), 0);
/** The average of f round x with the smooth weight of half width e. @param {(x: number) => number} f @param {number} x @param {number} e */
export const smooth = (f, x, e) => YS.reduce((s, y) => s + bump(y) * f(x - e * y), 0) / MASS;
/** @type {Record<string, (x: number) => number>} */
export const ROUGH = { jump: (x) => (x > 1e-9 ? 1 : x < -1e-9 ? 0 : 0.5), corner: (x) => Math.abs(x) };
/** The largest change of the n-th function of a family on [0, 1] over a distance of at most d. @type {Record<string, (n: number, d: number) => number>} */
export const SWING = { powers: (n, d) => 1 - (1 - Math.min(1, d)) ** n, waves: (n, d) => { let m = 0; for (const x of grid(0, 1, 200)) { const y = Math.min(1, x + d); let top = 0; for (const s of grid(x, y, 12)) top = Math.max(top, Math.abs(Math.sin(n * s) - Math.sin(n * x)) / n); m = Math.max(m, top); } return m; } };
const ZIG = [0, 2, 0.5, 1.5, 1];
/** The zigzag of the variation figure on [0, 4]. @param {number} x */
export const zigzag = (x) => { const i = Math.min(3, Math.floor(x)); return ZIG[i] + (ZIG[i + 1] - ZIG[i]) * (x - i); };
/** The variation of the zigzag along the points. @param {number[]} ps */
export const variation = (ps) => { const xs = [0, ...ps, 4]; return xs.slice(1).reduce((s, x, i) => s + Math.abs(zigzag(x) - zigzag(xs[i])), 0); };
/** The intervals of the k-th stage of the Cantor set. @param {number} k @returns {Pt[]} */
export const stage = (k) => (k ? stage(k - 1).flatMap(([a, b]) => /** @type {Pt[]} */ ([[a, a + (b - a) / 3], [b - (b - a) / 3, b]])) : [[0, 1]]);
/** @type {[string, number, number, number][]} name, ends, row */
export const COVER = [['A', 1, 5, 0], ['B', 4.6, 6, 1], ['C', 5.6, 9, 0], ['D', 0.2, 1.4, 1], ['E', 8.6, 10, 1], ['F', 9.6, 11.4, 0]];
const meets = (/** @type {any} */ p, /** @type {any} */ q) => p[1] <= q[2] && q[1] <= p[2];
const triple = (/** @type {any} */ p) => [p[1] - (p[2] - p[1]), p[2] + (p[2] - p[1])];
/** Do the tripled intervals of the choice cover all of them? @param {string[]} names */
export function covers(names) {
  const ts = COVER.filter((c) => names.includes(c[0])).map(triple).sort((a, b) => a[0] - b[0]);
  return COVER.every(([, a, b]) => { let x = a; for (const [l, r] of ts) if (l <= x && r > x) x = r; return x >= b; });
}
/** Longest first, as long as one fits. */
export function greedy() { /** @type {any[]} */ const got = []; for (const c of [...COVER].sort((p, q) => (q[2] - q[1]) - (p[2] - p[1]))) if (!got.some((g) => meets(g, c))) got.push(c); return got.map((g) => g[0]).sort(); }
/** The average of the jump function over [x − r, x + r]. @param {number} x @param {number} r */
export const mean = (x, r) => Math.min(1, Math.max(0, (x + r) / (2 * r)));
/** f = (t − 1)(t − 3)/1.5 and its integral from 0. @param {number} t */
export const rate = (t) => ((t - 1) * (t - 3)) / 1.5;
export const total = (/** @type {number} */ x) => (x ** 3 / 3 - 2 * x * x + 3 * x) / 1.5;
const RING = Array.from({ length: 16 }, (_, i) => /** @type {Pt} */ ([Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)].map((c) => +c.toFixed(12))));
const leaf = (/** @type {number} */ t) => /** @type {Pt} */ ([(3 * t) / (1 + t ** 3), (3 * t * t) / (1 + t ** 3)]);
/** The two curves: how they are drawn, their places for the point, and the partial derivatives of F. @type {Record<string, { runs: Pt[][], spots: Pt[], d: (z: Pt) => Pt }>} */
export const CURVES = {
  circle: { runs: [circle([0, 0], 1)], spots: RING, d: ([x, y]) => [2 * x, 2 * y] },
  leaf: { runs: [grid(-0.62, 0, 40).map(leaf), [...grid(0, 1, 40).map(leaf), ...grid(0, 1, 40).map((s) => /** @type {Pt} */ ([...leaf(1 - s)].reverse()))], grid(-0.62, 0, 40).map((t) => /** @type {Pt} */ ([...leaf(t)].reverse()))], spots: [...[-0.5, -0.3, 0, 0.3, 0.5, 0.5 ** (1 / 3), 1].map(leaf), ...[0.5 ** (1 / 3), 0.5, 0.3].map((t) => /** @type {Pt} */ ([...leaf(t)].reverse())), .../** @type {Pt[]} */ ([-0.3, -0.5].map((t) => [...leaf(t)].reverse()))], d: ([x, y]) => [3 * x * x - 3 * y, 3 * y * y - 3 * x] },
};
const zero = (/** @type {number} */ x) => Math.abs(x) < 1e-9;

export const FIGURES = {
  // Fractions n/d near the square root of 2.
  cut: {
    height: 240,
    desc: 'The number line from 1 to 2, with the fractions whose square is less than 2 on the left part, and one movable fraction.',
    draw(fig) {
      const Q = chart(fig, 290, 70, 520, 90, [1, 2], [-0.6, 1.4]); const change = () => { goals.update(); draw(); };
      const n = knob(fig, 'ct-n', 3, change, (v) => 'n = ' + v), d = knob(fig, 'ct-d', 2, change, (v) => 'd = ' + v), q = () => n.v / d.v, sq = () => (n.v * n.v) / (d.v * d.v), inS = () => n.v * n.v < 2 * d.v * d.v, eq = (/** @type {number} */ x) => (Math.abs(x * 1e4 - Math.round(x * 1e4)) < 1e-7 ? '=' : '≈');
      function draw() {
        n.show(); d.show(); fig.clear(); Q.frame([], [0]); area(Q, 1, Math.SQRT2, -0.25, 0.25, wash('blue', 45)); area(Q, Math.SQRT2, 2, -0.25, 0.25, wash('pink', 30));
        for (let k = d.v; k <= 2 * d.v; k++) Q.line([[k / d.v, -0.25], [k / d.v, 0.25]], { stroke: 'var(--mute)', 'stroke-width': 1.5 });
        Q.text([1.2, 0.25], 'q² < 2', { fill: 'var(--blue)' }, 0, -12); Q.text([1.75, 0.25], 'q² > 2', { fill: 'var(--pink)' }, 0, -12); under(Q, -0.6, [1, 1.2, 1.4, 1.6, 1.8, 2]);
        if (q() >= 1 && q() <= 2) Q.dot([q(), 0], 8, 'var(--yellow)');
        fig.write(290, 172, `q = ${n.v}/${d.v} ${eq(q())} ${num(q(), 4)}`, { 'font-weight': 700 }); fig.write(290, 198, `q^{2} = ${n.v * n.v}/${d.v * d.v} ${eq(sq())} ${num(sq(), 4)}`); fig.write(290, 224, inS() ? 'q lies in S' : 'q is an upper bound of S', { fill: inS() ? 'var(--blue)' : 'var(--pink)' });
      }
      const setup = () => { n.v = 3; d.v = 2; };
      const goals = fig.goals({
        state: () => [n.v, d.v],
        targets: [
          { goal: 'Find a fraction in $S$ that is larger than $1.39$.', setup, check: () => (inS() && q() > 1.39) || (inS() ? '$q$ is in $S$, but it is too small.' : '$q$ is not in $S$.'), hint: 'Try fifths.', why: '$\\left(\\tfrac75\\right)^2=\\tfrac{49}{25}\\lt2$, and $\\tfrac75=1.4$.' },
          { goal: 'Find an upper bound of $S$ that is smaller than $1.42$.', setup, check: () => (!inS() && q() < 1.42) || (inS() ? '$q$ is in $S$.' : '$q$ is an upper bound, but it is too large.'), hint: 'If $q$ is an upper bound, then $\\tfrac12\\left(q+\\tfrac2q\\right)$ is a smaller one. Start with $q=\\tfrac32$.', why: '$\\left(\\tfrac{17}{12}\\right)^2=\\tfrac{289}{144}$, a little more than $2$. The rule of the hint gives a smaller rational upper bound every time. So there is no smallest one.' },
          { goal: 'Find a fraction with $q^2=2$.', setup, impossible: true, check: () => '$n^2=' + n.v * n.v + '$, but $2d^2=' + 2 * d.v * d.v + '$.', why: 'It would mean $n^2=2d^2$. In $n^2$ the prime $2$ occurs an even number of times, in $2d^2$ an odd number of times. So the two are never equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // ε and δ for 1/x.
  band: {
    height: 300,
    desc: 'The graph of one over x with a horizontal band round the value at a, and a vertical band round a.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [0, 1.6], [0, 7]), change = () => { goals.update(); draw(); }, E = 0.5;
      const a = knob(fig, 'bn-a', 20, change, (v) => 'a = ' + num(v / 20)), d = knob(fig, 'bn-d', 10, change, (v) => 'δ = ' + num(v / 20)), A = () => a.v / 20, D = () => d.v / 20, good = () => keeps(A(), D(), E);
      function draw() {
        a.show(); d.show(); fig.clear(); Q.frame([0.5, 1, 1.5], [0, 1, 2, 3, 4, 5, 6]); under(Q, 0, [0, 0.5, 1, 1.5]);
        const l = Math.max(0, A() - D()), r = Math.min(1.6, A() + D()), y = 1 / A(); area(Q, 0, 1.6, y - E, Math.min(7, y + E), wash('blue')); area(Q, l, r, 0, 7, wash('yellow'));
        const run = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {any} */ s) => { if (x1 > x0) Q.line(grid(x0, x1, 80).map((x) => [x, 1 / x]), s); };
        run(1 / 7, 1.6, { stroke: 'var(--mute)', 'stroke-width': 2 }); run(Math.max(l, 1 / 7), r, GREEN); run(Math.max(l, 1 / 7), Math.min(r, 1 / (y + E)), PINK); run(Math.max(l, 1 / (y - E)), r, PINK); Q.dot([A(), y], 7, 'var(--yellow)');
        const w = lines(fig); w(48, 'f(x) = 1/x', BOLD); w(84, 'blue: within ε = 0.5 of f(a)', ink('blue')); w(108, 'yellow: within δ of a', ink('yellow')); w(150, good() ? 'δ works at this a' : 'δ does not work at this a', bold(good() ? 'green' : 'pink')); if (!good()) w(174, 'pink: outside the blue band', ink('pink'));
      }
      const setup = (/** @type {number} */ x, /** @type {number} */ y) => () => { a.v = x; d.v = y; };
      const goals = fig.goals({
        state: () => [a.v, d.v],
        targets: [
          { goal: 'Take $a=1$. Find a $\\delta\\ge0.25$ that works.', setup: setup(20, 10), check: () => a.v !== 20 ? 'here $a$ is not $1$.' : D() < 0.25 ? 'this $\\delta$ is smaller than $0.25$.' : good() || 'the curve leaves the blue band.', hint: 'Make $\\delta$ smaller until no pink part is left.', why: 'The critical side is the left one. There we need $\\frac1{1-\\delta}\\le1.5$, so every $\\delta\\le\\tfrac13$ works.' },
          { goal: 'Take $a=0.5$, and find a $\\delta$ that works.', setup: setup(10, 6), check: () => a.v !== 10 ? 'here $a$ is not $0.5$.' : good() || 'the curve leaves the blue band.', hint: 'The curve is steeper here.', why: 'Here we need $\\frac1{0.5-\\delta}\\le2.5$, so $\\delta\\le0.1$. The $\\delta$ from goal 1 is too large. It depends on $a$.' },
          { goal: 'Find a $\\delta$ that works for every $a$ with $0\\lt a\\le1$.', setup: setup(20, 1), impossible: true, check: () => (good() ? 'it works at this $a$. Now move $a$ towards $0$.' : 'it fails at $a=' + num(A()) + '$.'), why: 'Take any $\\delta$, and then an $a\\lt\\delta$. Then $x$ can come as near to $0$ as we like, and $1/x$ has no bound. So $1/x$ is continuous on $(0,1]$, but not <em>uniformly</em> continuous.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The mean value theorem needs a derivative at every inner point.
  corner: {
    height: 290,
    desc: 'The graph of a function on the interval from minus 1 to 2, the line through its end points, and the tangent at a movable point.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [-1.3, 2.3], [-0.8, 4.4]); let f = 'square'; const change = () => { goals.update(); draw(); };
      const btn = fig.choice('cn-f', () => f, (v) => { f = v; change(); }), x = knob(fig, 'cn-x', 5, change, (v) => 'x = ' + num(v / 4)), X = () => x.v / 4;
      const F = (/** @type {number} */ s) => (f === 'square' ? s * s : Math.abs(s)), slope = () => (f === 'square' ? 2 * X() : X() ? Math.sign(X()) : null), average = () => (F(2) - F(-1)) / 3;
      function draw() {
        btn(); x.show(); fig.clear(); Q.frame([-1, 0, 1, 2], [0, 1, 2, 3, 4]); under(Q, -0.8, [-1, 0, 1, 2]);
        Q.line([[-1, F(-1)], [2, F(2)]], { stroke: 'var(--violet)', 'stroke-width': 2, 'stroke-dasharray': '6 5' }); Q.line(f === 'square' ? grid(-1, 2, 80).map((s) => [s, F(s)]) : [[-1, 1], [0, 0], [2, 2]], PINK); const m = slope();
        if (m !== null) { const h = 0.7 / Math.max(1, Math.abs(m) * 0.6); Q.line([[X() - h, F(X()) - m * h], [X() + h, F(X()) + m * h]], YELLOW); } Q.dot([X(), F(X())], 7, 'var(--yellow)');
        const w = lines(fig); w(48, f === 'square' ? 'f(x) = x^{2} on [−1, 2]' : 'f(x) = |x| on [−1, 2]', BOLD); w(90, 'violet: average slope', ink('violet')); w(114, num(average()), bold('violet')); w(156, 'slope of the curve at x'); w(180, m === null ? 'f has no slope here' : num(m), bold(m === null ? 'pink' : 'yellow'));
      }
      const setup = (/** @type {string} */ g) => () => { f = g; x.v = 5; };
      const goals = fig.goals({
        state: () => [f, x.v],
        targets: [
          { goal: 'Take $x^2$. Find the point where the slope is the average slope.', setup: setup('square'), check: () => f !== 'square' ? 'this is the other function.' : slope() === 1 || 'the slope here is $' + num(slope() ?? 0) + '$.', hint: 'The slope at $x$ is $2x$.', why: 'The average slope is $\\frac{4-1}{3}=1$, and $2c=1$ gives $c=\\tfrac12$. The theorem says that there is such a point.' },
          { goal: 'Take $|x|$. Move to a point where a condition of the theorem fails.', setup: setup('abs'), check: () => f !== 'abs' ? 'this is the other function.' : X() === 0 || 'here $f$ has a derivative.', hint: 'Look at the graph. Is it continuous? Does it have a tangent everywhere?', why: 'The function is continuous on all of $[-1,2]$. But at $0$ it has no derivative: the slope is $-1$ on the left and $1$ on the right.' },
          { goal: 'Take $|x|$. Find a point where the slope is the average slope.', setup: setup('abs'), impossible: true, check: () => f !== 'abs' ? 'this is the other function.' : slope() === null ? 'here $f$ has no slope.' : 'the slope here is $' + num(slope() ?? 0) + '$.', why: 'The average slope is $\\tfrac13$, and the only slopes are $-1$ and $1$. One point without a derivative is enough to break the theorem.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // xⁿ on [0, b]: the largest distance to the limit 0.
  uniform: {
    height: 290,
    desc: 'The graph of x to the power n on an interval, with a band of height one tenth above the axis.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [0, 1], [-0.12, 1.1]); let b = '0.5'; const change = () => { goals.update(); draw(); }, E = 0.1;
      const btn = fig.choice('un-b', () => b, (v) => { b = v; change(); }), n = knob(fig, 'un-n', 1, change, (v) => 'n = ' + v), top = () => (b === '1' ? 1 : (+b) ** n.v), good = () => top() < E;
      function draw() {
        btn(); n.show(); fig.clear(); Q.frame([0.25, 0.5, 0.75], [0, 1]); under(Q, -0.12, [0, 0.5, 1]); area(Q, 0, 1, 0, E, wash('blue', 35));
        Q.line(grid(0, 1, 200).map((x) => [x, x ** n.v]), { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); Q.line(grid(0, +b, 200).map((x) => [x, x ** n.v]), good() ? GREEN : PINK); Q.line([[+b, -0.12], [+b, 1.1]], { stroke: 'var(--violet)', 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        const w = lines(fig); w(48, `f_{n}(x) = x^{${n.v}}`, BOLD); w(72, b === '1' ? 'on [0, 1), without 1' : `on [0, ${b}]`); w(114, 'blue: less than 0.1 from 0', ink('blue')); w(156, b === '1' ? 'values as near to 1 as we like' : 'largest value: ' + num(top(), 3)); w(180, good() ? 'the graph is in the blue band' : 'the graph leaves the blue band', bold(good() ? 'green' : 'pink'));
      }
      const setup = (/** @type {string} */ k) => () => { b = k; n.v = 1; };
      const goals = fig.goals({
        state: () => [b, n.v],
        targets: [
          { goal: 'On $[0,0.5]$, find an $n$ for which the whole graph is in the band.', setup: setup('0.5'), check: () => b !== '0.5' ? 'this is another interval.' : good() || 'the largest value is $' + num(top(), 3) + '$.', hint: 'The largest value is at the right end.', why: 'The largest value is $0.5^n$. From $n=4$ on it is smaller than $0.1$. For each $\\varepsilon\\gt0$ there is such an $n$, so the convergence on $[0,0.5]$ is uniform.' },
          { goal: 'Do the same on $[0,0.9]$.', setup: setup('0.9'), check: () => b !== '0.9' ? 'this is another interval.' : good() || 'the largest value is $' + num(top(), 3) + '$.', hint: 'You need a larger $n$ than before.', why: '$0.9^n\\lt0.1$ holds from $n=22$ on. The nearer the interval comes to $1$, the longer it takes. But it works for every interval $[0,b]$ with $b\\lt1$.' },
          { goal: 'Do the same on $[0,1)$.', setup: setup('1'), impossible: true, check: () => b !== '1' ? 'this is another interval.' : 'near $1$ the graph is far above the band.', why: 'For every $n$ the values $x^n$ come as near to $1$ as we like when $x$ goes to $1$. At each single $x\\lt1$ the values tend to $0$, but no $n$ works for all $x$ at once.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Upper and lower sums with n equal parts.
  sums: {
    height: 290,
    desc: 'A function on the interval from 0 to 1 with the boxes of its upper sum and its lower sum.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [0, 1], [0, 1.1]); let f = 'square'; const change = () => { goals.update(); draw(); };
      const btn = fig.choice('sm-f', () => f, (v) => { f = v; change(); }), n = knob(fig, 'sm-n', 2, change, (v) => 'n = ' + v), S = () => (f === 'square' ? sums(n.v) : { U: 1, L: 0 });
      function draw() {
        btn(); n.show(); fig.clear(); Q.frame([], [0, 1]); under(Q, 0, [0, 0.5, 1]); const N = n.v;
        for (let i = 0; i < N; i++) { const lo = f === 'square' ? (i / N) ** 2 : 0, hi = f === 'square' ? ((i + 1) / N) ** 2 : 1; area(Q, i / N, (i + 1) / N, lo, hi, wash('pink', 35), 'var(--pink)'); if (lo) area(Q, i / N, (i + 1) / N, 0, lo, wash('blue', 35), 'var(--blue)'); }
        if (f === 'square') Q.line(grid(0, 1, 100).map((x) => [x, x * x]), YELLOW); else for (const y of [0, 1]) Q.line([[0, y], [1, y]], { ...YELLOW, 'stroke-dasharray': '2 5' });
        const w = lines(fig), { U, L } = S(); w(48, f === 'square' ? 'f(x) = x^{2}' : 'f = 1 at rational x, else 0', BOLD); w(90, 'upper sum: ' + num(U, 4)); w(114, 'lower sum: ' + num(L, 4), ink('blue')); w(156, 'difference (pink): ' + num(U - L, 4), bold('pink'));
      }
      const setup = (/** @type {string} */ g) => () => { f = g; n.v = 2; };
      const goals = fig.goals({
        state: () => [f, n.v],
        targets: [
          { goal: 'Take $x^2$. Make the difference smaller than $0.06$.', setup: setup('square'), check: () => f !== 'square' ? 'this is the other function.' : S().U - S().L < 0.06 || 'the difference is $' + num(S().U - S().L, 4) + '$.', hint: 'Slide all pink boxes into one column. How wide is it, and how high?', why: 'The pink boxes fit into one column of width $\\tfrac1n$ and height $1$. So the difference is $\\tfrac1n$, and it becomes as small as we like.' },
          { goal: 'Take $x^2$. Find the smallest $n$ for which the upper sum is less than $0.4$.', setup: setup('square'), check: () => f !== 'square' ? 'this is the other function.' : S().U >= 0.4 ? 'the upper sum is $' + num(S().U, 4) + '$.' : n.v === 8 || 'the upper sum is less than $0.4$, but a smaller $n$ works too.', hint: 'Go one step at a time.', why: 'For $n=7$ the upper sum is about $0.408$, for $n=8$ about $0.398$. The upper sums come down to $\\tfrac13$, the integral.' },
          { goal: 'Take the other function. Make the difference smaller than $1$.', setup: setup('dirichlet'), impossible: true, check: () => f === 'square' ? 'this is $x^2$.' : 'the difference is $1$.', why: 'Every interval contains rational and irrational numbers. So the largest value on it is $1$ and the smallest is $0$, for every partition. This function has no Riemann integral.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The derivative of x²/2 + y² at (1, 1/2) in a chosen direction.
  direction: {
    height: 300,
    desc: 'Level curves of a function of two variables, a point with the gradient, and a direction to turn.',
    draw(fig) {
      const P = fig.plane(160, 140, 56, 2.4), p = /** @type {Pt} */ ([1, 0.5]), change = () => { goals.update(); draw(); }, k = knob(fig, 'dr-a', 0, change, (v) => 15 * v + '°'), t = () => (k.v * Math.PI) / 12, v = () => /** @type {Pt} */ ([Math.cos(t()), Math.sin(t())]), D = () => v()[0] + v()[1];
      function draw() {
        k.show(); fig.clear(); for (const c of [0.25, 0.75, 1.5, 2.5]) P.path(grid(0, 2 * Math.PI, 90).map((s) => [Math.sqrt(2 * c) * Math.cos(s), Math.sqrt(c) * Math.sin(s)]), { stroke: 'var(--violet)', 'stroke-width': c === 0.75 ? 2.5 : 1.2 });
        const arrow = (/** @type {Pt} */ d, /** @type {string} */ c) => { const e = [p[0] + d[0], p[1] + d[1]], n = abs(d), u = [d[0] / n, d[1] / n], h = 0.17; P.path([p, [e[0] - h * u[0], e[1] - h * u[1]]], { stroke: c, 'stroke-width': 3 }); P.path([e, [e[0] - h * u[0] - 0.55 * h * u[1], e[1] - h * u[1] + 0.55 * h * u[0]], [e[0] - h * u[0] + 0.55 * h * u[1], e[1] - h * u[1] - 0.55 * h * u[0]]], { close: 1, fill: c, stroke: c, 'stroke-width': 1 }); };
        arrow([1, 1], 'var(--green)'); arrow(v(), 'var(--yellow)'); P.dot(p, 6, 'var(--ink)');
        const w = lines(fig, 325); w(48, 'f(x, y) = x^{2}/2 + y^{2}', BOLD); w(72, 'at the point (1, ½)'); w(108, 'violet: level curves', ink('violet')); w(132, 'green: the gradient (1, 1)', ink('green')); w(156, 'yellow: the direction v', ink('yellow')); w(198, 'derivative in the direction v:'); w(222, num(D(), 3), BOLD);
      }
      const setup = () => { k.v = 0; };
      const goals = fig.goals({
        state: () => k.v,
        targets: [
          { goal: 'Find a direction in which the derivative is $0$.', setup, check: () => zero(D()) || 'the derivative is $' + num(D(), 3) + '$.', hint: 'In which direction does the value of $f$ stay the same?', why: 'Along the level curve $f$ does not change. This direction is perpendicular to the gradient.' },
          { goal: 'Find the direction in which $f$ grows fastest.', setup, check: () => zero(D() - Math.SQRT2) || 'the derivative is $' + num(D(), 3) + '$. It can be larger.', hint: 'Turn towards one of the other arrows.', why: 'The derivative is $\\nabla f\\cdot v=|\\nabla f|\\cos\\alpha$, where $\\alpha$ is the angle between the two. It is largest for $\\alpha=0$.' },
          { goal: 'Find a direction in which the derivative is larger than $1.5$.', setup, impossible: true, check: () => 'the derivative is $' + num(D(), 3) + '$.', why: 'The largest possible value is $|\\nabla f|=\\sqrt2\\approx1.414$. The length of the gradient is the steepest slope at this point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Polar coordinates: a small square and its image.
  jacobian: {
    height: 316,
    desc: 'Left, a square in the plane of r and theta. Right, its image under polar coordinates.',
    draw(fig) {
      const Q = chart(fig, 140, 130, 230, 230, [0, 2.2], [0, 2.2]), P = chart(fig, 435, 130, 230, 230, [0, 2.2], [0, 2.2]), change = () => { goals.update(); draw(); }, h = 0.4;
      const r = knob(fig, 'jc-r', 6, change, (v) => 'r = ' + num(v / 4)), a = knob(fig, 'jc-t', 2, change, (v) => 'θ = ' + num(0.2 + v / 10)), R = () => r.v / 4, T = () => 0.2 + a.v / 10;
      function draw() {
        r.show(); a.show(); fig.clear(); Q.frame([0.5, 1, 1.5, 2], [0, 0.5, 1, 1.5, 2]); P.frame([0.5, 1, 1.5, 2], [0, 0.5, 1, 1.5, 2]); under(Q, 0, [1, 2]); under(P, 0, [1, 2]); Q.text([2.2, 0], 'r', TICK, -6, -7); Q.text([0, 2.2], 'θ', TICK, 36, 15); P.text([2.2, 0], 'x', TICK, -6, -7); P.text([0, 2.2], 'y', TICK, 36, 15);
        const r0 = R() - h / 2, r1 = R() + h / 2, t0 = T() - h / 2, t1 = T() + h / 2, at = (/** @type {number} */ s, /** @type {number} */ t) => /** @type {Pt} */ ([s * Math.cos(t), s * Math.sin(t)]);
        area(Q, r0, r1, t0, t1, wash('blue', 45), 'var(--blue)'); P.line([...grid(t0, t1, 24).map((t) => at(r0, t)), ...grid(t1, t0, 24).map((t) => at(r1, t))], { close: 1, fill: wash('yellow', 45), stroke: 'var(--yellow)', 'stroke-width': 1.5 });
        fig.write(140, 280, 'area of the square: ' + num(h * h, 3)); fig.write(435, 280, 'area of the image: ' + num(h * h * R(), 3)); fig.write(290, 306, 'the area is multiplied by ' + num(R(), 3), { 'font-weight': 700 });
      }
      const setup = () => { r.v = 6; a.v = 2; };
      const goals = fig.goals({
        state: () => [r.v, a.v],
        targets: [
          { goal: 'Find a square whose image has the same area.', setup, check: () => R() === 1 || 'the area is multiplied by $' + num(R(), 3) + '$.', hint: 'Move one slider at a time. Which one matters?', why: 'The image has the area of the square times $r$, where $r$ belongs to the centre of the square. For $r=1$ the areas are equal.' },
          { goal: 'Find a square whose image has half of its area.', setup, check: () => R() === 0.5 || 'the area is multiplied by $' + num(R(), 3) + '$.', hint: 'Go nearer to the origin.', why: 'The factor is $|\\det J|=r$. Near the origin the arcs are short, so the images are small.' },
          { goal: 'Keep $r=1.5$. Change the area of the image with $\\theta$.', setup, impossible: true, check: () => R() !== 1.5 ? 'here $r$ is not $1.5$.' : 'the area is still $' + num(h * h * 1.5, 3) + '$.', why: 'Another $\\theta$ only turns the image. The determinant $\\det\\begin{pmatrix}\\cos\\theta&-r\\sin\\theta\\\\\\sin\\theta&r\\cos\\theta\\end{pmatrix}=r$ does not contain $\\theta$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where can F(x, y) = 0 be solved for y, or for x?
  implicit: {
    height: 300,
    desc: 'A curve with a movable point, and a small box round the point.',
    draw(fig) {
      const P = fig.plane(160, 140, 56, 2.4); let c = 'circle', i = 2; const change = () => { goals.update(); draw(); }, C = () => CURVES[c], z = () => C().spots[i], d = () => C().d(z()), byX = () => !zero(d()[1]), byY = () => !zero(d()[0]);
      const btn = fig.choice('im-c', () => c, (v) => { c = v; i = c === 'circle' ? 2 : 6; change(); }), go = (/** @type {number} */ j) => { const n = C().spots.length; i = c === 'circle' ? (j + n) % n : Math.max(0, Math.min(n - 1, j)); change(); };
      function draw() {
        btn(); fig.clear(); for (const r of C().runs) P.path(r, PINK); const [x, y] = z(), s = 0.3; P.path([[x - s, y - s], [x + s, y - s], [x + s, y + s], [x - s, y + s]], { close: 1, stroke: 'var(--yellow)', 'stroke-width': 1.5 });
        P.drag('p', 'the point on the curve', z(), { ok: () => true, step: 0.02, by: (/** @type {Pt} */ e) => i + (e[0] + e[1] > 0 ? 1 : -1), say: () => `(${num(x)}, ${num(y)})` }, (/** @type {any} */ w) => go(Array.isArray(w) ? nearest(C().spots, /** @type {Pt} */ (w)) : w));
        const w = lines(fig, 325), g = d(); w(48, c === 'circle' ? 'F = x^{2} + y^{2} − 1' : 'F = x^{3} + y^{3} − 3xy', BOLD); w(72, `at (${num(x)}, ${num(y)})`); w(108, `∂F/∂x = ${num(g[0])}, ∂F/∂y = ${num(g[1])}`); w(150, 'near this point the curve is'); w(174, byX() ? 'a graph y = g(x)' : 'no graph y = g(x)', bold(byX() ? 'green' : 'pink')); w(198, byY() ? 'a graph x = h(y)' : 'no graph x = h(y)', bold(byY() ? 'green' : 'pink'));
      }
      const setup = (/** @type {string} */ k) => () => { c = k; i = k === 'circle' ? 2 : 6; };
      const goals = fig.goals({
        state: () => [c, i],
        targets: [
          { goal: 'Take the circle. Find a point near which it is no graph $y=g(x)$.', setup: setup('circle'), check: () => c !== 'circle' ? 'this is the other curve.' : !byX() || 'near this point it is such a graph.', hint: 'Where is the tangent vertical?', why: 'At $(\\pm1,0)$ every small box contains two values $y$ for some $x$. Here $\\partial F/\\partial y=2y=0$, so the theorem says nothing about $y=g(x)$.' },
          { goal: 'Take the leaf. Find a point near which it is no graph in either way.', setup: setup('leaf'), check: () => c !== 'leaf' ? 'this is the other curve.' : (!byX() && !byY()) || 'near this point one of the two works.', hint: 'Look for a crossing.', why: 'At $(0,0)$ the curve crosses itself, and both partial derivatives are $0$.' },
          { goal: 'Take the circle. Find a point near which it is no graph in either way.', setup: setup('circle'), impossible: true, check: () => c !== 'circle' ? 'this is the other curve.' : 'near this point one of the two works.', why: 'The partial derivatives $2x$ and $2y$ are both $0$ only at $(0,0)$, and this point is not on the circle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The reader chooses the order of the terms.
  rearrange: {
    height: 290,
    desc: 'The partial sums of a series as a path. After each step the reader takes the next positive or the next negative term.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [-2.4, 24], [-2, 2.7]); let s = 'harmonic'; /** @type {boolean[]} */ let steps = []; const change = () => { goals.update(); draw(); };
      const btn = fig.choice('re-s', () => s, (v) => { s = v; steps = []; change(); }), sumsOf = () => { let a = 0, b = 0, x = 0; return [0, ...steps.map((up) => (x += up ? TERMS[s][0](a++) : TERMS[s][1](b++)))]; }, S = () => sumsOf()[steps.length];
      fig.press('re-b', (/** @type {string} */ v) => { if (v === 'again') steps = []; else if (steps.length < 24) steps = [...steps, v === 'plus']; change(); });
      function draw() {
        btn(); fig.clear(); Q.frame([], [-1, 0, 1, 2]); under(Q, -2, [0, 8, 16, 24]); const xs = sumsOf(); xs.slice(1).forEach((y, i) => Q.line([[i, xs[i]], [i + 1, y]], { stroke: steps[i] ? 'var(--green)' : 'var(--pink)', 'stroke-width': 2.5 })); Q.dot([steps.length, S()], 7, 'var(--yellow)');
        const f = (/** @type {number} */ k, /** @type {boolean} */ up) => { const x = Math.abs(TERMS[s][up ? 0 : 1](k)); return x === 1 ? '1' : '1/' + Math.round(1 / x); }, a = steps.filter((v) => v).length, b = steps.length - a, w = lines(fig);
        w(48, s === 'harmonic' ? '1 − 1/2 + 1/3 − 1/4 + …' : '1 − 1/2 + 1/4 − 1/8 + …', BOLD); w(90, 'terms so far: ' + steps.length); w(114, 'sum so far: ' + num(S(), 3), bold('yellow')); w(156, 'next positive: +' + f(a, true), ink('green')); w(180, 'next negative: −' + f(b, false), ink('pink')); if (steps.length === 24) w(216, 'the picture is full');
      }
      const setup = (/** @type {string} */ k) => () => { s = k; steps = []; };
      const goals = fig.goals({
        state: () => [s, steps],
        targets: [
          { goal: 'Take the first series. Get a sum above $1.5$.', setup: setup('harmonic'), check: () => s !== 'harmonic' ? 'this is the other series.' : S() > 1.5 || 'the sum is $' + num(S(), 3) + '$.', hint: 'You may take several positive terms in a row.', why: '$1+\\tfrac13+\\tfrac15\\gt1.5$. The positive terms alone have an infinite sum, so we can get above every number.' },
          { goal: 'Take the first series. With at least $8$ terms, get a sum between $-0.05$ and $0.05$.', setup: setup('harmonic'), check: () => s !== 'harmonic' ? 'this is the other series.' : steps.length < 8 ? 'you have $' + steps.length + '$ terms so far.' : Math.abs(S()) <= 0.05 || 'the sum is $' + num(S(), 3) + '$.', hint: 'If the sum is above $0$, take a negative term. If it is below, take a positive one.', why: 'This rule crosses $0$ again and again, and the steps tend to $0$. So the new order has the sum $0$, although the usual order has the sum $\\ln2$.' },
          { goal: 'Take the second series. Get a sum above $1.4$.', setup: setup('geometric'), impossible: true, check: () => s !== 'geometric' ? 'this is the first series.' : 'the sum is $' + num(S(), 3) + '$.', why: 'All positive terms together are $1+\\tfrac14+\\tfrac1{16}+\\dots=\\tfrac43$. This series converges absolutely, and then every order gives the same sum, here $\\tfrac23$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Partial sums of 1 − x² + x⁴ − … and 1/(1 + x²).
  power: {
    height: 290,
    desc: 'The graph of one over one plus x squared and of a partial sum of its power series, with a movable place x.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [-1.6, 1.6], [-1, 2.2]), change = () => { goals.update(); draw(); };
      const n = knob(fig, 'pw-n', 1, change, (v) => 'N = ' + v), x = knob(fig, 'pw-x', 5, change, (v) => 'x = ' + num(v / 10)), X = () => x.v / 10, f = (/** @type {number} */ s) => 1 / (1 + s * s), err = () => Math.abs(partial(X(), n.v) - f(X()));
      function draw() {
        n.show(); x.show(); fig.clear(); Q.frame([-1, 0, 1], [-1, 0, 1, 2]); under(Q, -1, [-1, 0, 1]); area(Q, -1, 1, -1, 2.2, wash('blue', 14));
        /** @type {Pt[]} */ let run = []; const flush = () => { if (run.length > 1) Q.line(run, PINK); run = []; }; for (const s of grid(-1.6, 1.6, 640)) { const y = partial(s, n.v); if (y >= -1 && y <= 2.2) run.push([s, y]); else flush(); } flush();
        Q.line(grid(-1.6, 1.6, 120).map((s) => [s, f(s)]), { stroke: 'var(--ink)', 'stroke-width': 2 }); const y = Math.max(-1, Math.min(2.2, partial(X(), n.v))); Q.line([[X(), f(X())], [X(), y]], YELLOW); Q.dot([X(), f(X())], 6, 'var(--yellow)');
        const w = lines(fig), e = err(); w(48, 'thin line: 1/(1 + x^{2})'); w(72, 'pink: the terms up to x^{' + 2 * n.v + '}', ink('pink')); w(96, 'blue: |x| < 1', ink('blue')); w(138, 'error at the yellow point:'); w(162, e >= 1000 ? 'more than 1000' : num(e, e < 0.01 ? 5 : 3), bold('yellow'));
      }
      const setup = (/** @type {number} */ k) => () => { n.v = 1; x.v = k; };
      const goals = fig.goals({
        state: () => [n.v, x.v],
        targets: [
          { goal: 'At $x=0.5$, make the error smaller than $0.001$.', setup: setup(5), check: () => x.v !== 5 ? 'here $x$ is not $0.5$.' : err() < 0.001 || 'the error is $' + num(err(), 4) + '$.', hint: 'Take more terms.', why: 'The error is $\\frac{x^{2N+2}}{1+x^2}$. At $x=0.5$ each new term divides it by $4$.' },
          { goal: 'At $x=0.9$, make the error smaller than $0.1$.', setup: setup(9), check: () => x.v !== 9 ? 'here $x$ is not $0.9$.' : err() < 0.1 || 'the error is $' + num(err(), 3) + '$.', hint: 'You need more terms than at $0.5$.', why: 'Here each new term multiplies the error only by $0.81$. It still tends to $0$, but more slowly.' },
          { goal: 'Find an $N$ and an $x$ with $|x|\\gt1$ where the error is smaller than $0.5$.', setup: setup(11), impossible: true, check: () => Math.abs(X()) <= 1 ? 'here $|x|\\le1$.' : 'the error is $' + (err() < 1000 ? num(err(), 3) : '\\gt1000') + '$.', why: 'For $|x|\\gt1$ the error $\\frac{x^{2N+2}}{1+x^2}$ is at least $\\frac{x^2}{1+x^2}\\gt\\tfrac12$, and it grows with $N$. The function is smooth everywhere, but the series is good only for $|x|\\lt1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Nested closed intervals that avoid one listed fraction after the other.
  nested: {
    height: 240,
    desc: 'The interval from 0 to 1 with some fractions, and a chain of intervals, each a third of the one before.',
    draw(fig) {
      const Q = chart(fig, 290, 75, 520, 120, [-0.03, 1.03], [0, 6]); /** @type {number[]} */ let path = []; const change = () => { goals.update(); draw(); };
      const chain = () => { let a = 0, b = 1; const out = [[a, b]]; for (const t of path) { const h = (b - a) / 3; a += t * h; b = a + h; out.push([a, b]); } return out; }, now = () => chain()[path.length], left = (/** @type {number} */ n) => LISTED.slice(0, n).filter(([p, q]) => p / q >= now()[0] - 1e-9 && p / q <= now()[1] + 1e-9);
      fig.press('ns-b', (/** @type {string} */ v) => { if (v === 'again') path = []; else if (path.length < 5) path = [...path, +v]; change(); });
      const name = (/** @type {number[]} */ [p, q]) => (q === 1 ? String(p) : p + '/' + q);
      function draw() {
        fig.clear(); Q.frame([], []); for (const [p, q] of LISTED.slice(0, 9)) { const row = LISTED.slice(0, 9).filter(([m, n]) => m / n < p / q).length % 2; Q.line([[p / q, 0], [p / q, 6]], { stroke: 'var(--pink)', 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }); Q.text([p / q, 0], name([p, q]), { fill: 'var(--pink)', 'font-size': 13 }, 0, 17 + 17 * row); }
        chain().forEach(([a, b], i) => { Q.line([[a, 5.4 - i], [b, 5.4 - i]], { stroke: i === path.length ? 'var(--yellow)' : 'var(--blue)', 'stroke-width': 5 }); if ((b - a) < 0.02) Q.dot([(a + b) / 2, 5.4 - i], 4, i === path.length ? 'var(--yellow)' : 'var(--blue)'); });
        const [a, b] = now(), l = left(9); fig.write(290, 194, `yellow: [${num(a, 4)}, ${num(b, 4)}]`, { 'font-weight': 700 }); fig.write(290, 220, l.length > 5 ? l.length + ' of these fractions are in it' : l.length ? 'fractions in it: ' + l.map(name).join(', ') : 'none of these fractions is in it', { fill: l.length ? 'var(--pink)' : 'var(--green)' });
      }
      const setup = () => { path = []; };
      const goals = fig.goals({
        state: () => path,
        targets: [
          { goal: 'Find an interval that contains none of $0$, $1$, $\\tfrac12$, $\\tfrac13$, $\\tfrac23$.', setup, check: () => !left(5).length || 'it still contains $' + left(5).map(name).join(',\\ ') + '$.', hint: 'The ends belong to the intervals. If a fraction is at an end, take one more third.', why: 'One interval can meet a fraction, but at least one of its thirds does not contain it. So we can always avoid the next number in the list.' },
          { goal: 'Now avoid all nine fractions in the picture.', setup, check: () => !left(9).length || 'it still contains $' + left(9).map(name).join(',\\ ') + '$.', hint: 'Look for a large gap between two pink lines.', why: 'We could go on like this with a list of all rational numbers. The intervals have a common point, because $\\mathbb R$ is complete. This point is not in the list, so it is irrational.' },
          { goal: 'Choose the thirds so that at the end no real number is left.', setup, impossible: true, check: () => 'for example, $' + num((now()[0] + now()[1]) / 2, 4) + '$ is still in all intervals.', why: 'Each choice leaves an interval of positive length. And even after infinitely many choices one point is left, because the intervals are closed and nested. This is where completeness is used.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function and its integral from 0.
  integral: {
    height: 330,
    desc: 'Above, the graph of f with the area from 0 to x. Below, the graph of the area F as a function of x with its tangent.',
    draw(fig) {
      const A = chart(fig, 165, 80, 310, 130, [0, 4], [-1.1, 2.2]), B = chart(fig, 165, 232, 310, 130, [0, 4], [-0.4, 1.3]), change = () => { goals.update(); draw(); }, k = knob(fig, 'in-x', 2, change, (v) => 'x = ' + num(v / 4)), X = () => k.v / 4;
      function draw() {
        k.show(); fig.clear(); A.frame([1, 2, 3], [-1, 0, 2]); A.text([0, 1], '1', { 'font-size': 13 }, 14, 5); B.frame([1, 2, 3], [0, 1]); under(B, -0.4, [0, 1, 2, 3, 4]);
        for (const [a, b, c] of /** @type {[number, number, string][]} */ ([[0, 1, 'green'], [1, 3, 'pink'], [3, 4, 'green']])) { const e = Math.min(b, X()); if (e > a) A.line([[a, 0], ...grid(a, e, 40).map((t) => [t, rate(t)]), [e, 0]], { close: 1, fill: wash(c, 40), stroke: 'none' }); }
        A.graph(rate, BLUE); B.graph(total, { stroke: 'var(--violet)', 'stroke-width': 2.5 }); const x = X(), m = rate(x), h = 0.5 / Math.max(1, Math.abs(m)); A.dot([x, m], 6, 'var(--yellow)'); B.line([[x - h, total(x) - m * h], [x + h, total(x) + m * h]], YELLOW); B.dot([x, total(x)], 6, 'var(--yellow)');
        const w = lines(fig); w(40, 'above: f', ink('blue')); w(64, 'f(x) = ' + num(m, 3), BOLD); w(110, 'below: F(x), the area', ink('violet')); w(134, 'from 0 to x (pink counts −)', ink('violet')); w(158, 'F(x) = ' + num(total(x), 3), BOLD); w(200, 'yellow: the tangent of F', ink('yellow')); w(224, 'slope ' + num(m, 3), BOLD);
      }
      const setup = () => { k.v = 2; };
      const goals = fig.goals({
        state: () => k.v,
        targets: [
          { goal: 'Find an $x$ where the tangent of $F$ is horizontal.', setup, check: () => rate(X()) === 0 || 'the slope is $' + num(rate(X()), 3) + '$.', hint: 'When does the area stop growing?', why: 'It is horizontal at $x=1$ and $x=3$, where $f(x)=0$. At $x=1$ the area stops growing, at $x=3$ it stops shrinking.' },
          { goal: 'Find the $x$ where $F$ falls fastest.', setup, check: () => X() === 2 || 'the slope is $' + num(rate(X()), 3) + '$.', hint: 'Where is $f$ smallest?', why: 'The slope of $F$ at $x$ is $f(x)$, and $f$ has its smallest value at $x=2$.' },
          { goal: 'Find an $x$ where $f(x)\\gt0$ and $F$ is falling.', setup, impossible: true, check: () => rate(X()) > 0 ? 'here $f(x)\\gt0$, and $F$ is rising.' : 'here $f(x)$ is not positive.', why: '$F\'(x)=f(x)$. Where $f$ is positive, new positive area is added, and $F$ rises.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Averages with a smooth weight.
  mollify: {
    height: 290,
    desc: 'A function with a jump or a corner and its smooth average, with the weight drawn below it.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [-1.5, 1.5], [-0.3, 1.6]); let f = 'jump'; const change = () => { goals.update(); draw(); };
      const btn = fig.choice('ml-f', () => f, (v) => { f = v; change(); }), e = knob(fig, 'ml-e', 16, change, (v) => 'ε = ' + num(v / 20)), E = () => e.v / 20, at = (/** @type {number} */ x) => smooth(ROUGH[f], x, E()), far = () => (f === 'jump' ? 0.5 : at(0));
      function draw() {
        btn(); e.show(); fig.clear(); Q.frame([-1, 0, 1], [0, 1]); under(Q, -0.3, [-1, 0, 1]); const S = { stroke: 'var(--blue)', 'stroke-width': 2.5 };
        if (f === 'jump') { Q.line([[-1.5, 0], [0, 0]], S); Q.line([[0, 1], [1.5, 1]], S); } else Q.line([[-1.5, 1.5], [0, 0], [1.5, 1.5]], S);
        Q.line(grid(-1.5, 1.5, 150).map((x) => [x, at(x)]), YELLOW); Q.line(grid(-E(), E(), 80).map((x) => [x, -0.28 + 0.22 * Math.E * bump(x / E())]), { stroke: 'var(--violet)', 'stroke-width': 2 });
        const w = lines(fig); w(48, 'blue: f', ink('blue')); w(72, 'yellow: the average f_{ε}', ink('yellow')); w(96, 'violet: the weight, width 2ε', ink('violet')); w(138, 'f_{ε}(0.5) = ' + near(at(0.5))); w(180, f === 'jump' ? '|f_{ε} − f| comes near to' : 'largest |f_{ε} − f|:'); w(204, num(far(), 3), BOLD);
      }
      const setup = (/** @type {string} */ g) => () => { f = g; e.v = 16; };
      const goals = fig.goals({
        state: () => [f, e.v],
        targets: [
          { goal: 'Take the jump. Find an $\\varepsilon$ with $f_\\varepsilon(0.5)=1$ exactly.', setup: setup('jump'), check: () => f !== 'jump' ? 'this is the other function.' : E() <= 0.5 + 1e-9 || '$f_\\varepsilon(0.5)=' + near(at(0.5)) + '$.', hint: 'The average at $0.5$ must not see the jump at $0$.', why: 'For $\\varepsilon\\le0.5$ the weight round $0.5$ lies in the part where $f=1$. So $f_\\varepsilon$ differs from $f$ only at a distance less than $\\varepsilon$ from the jump.' },
          { goal: 'Take the corner. Make the largest distance smaller than $0.1$.', setup: setup('corner'), check: () => f !== 'corner' ? 'this is the other function.' : far() < 0.1 || 'the largest distance is $' + num(far(), 3) + '$.', hint: 'Make the weight narrower.', why: 'The distance is largest at $0$, and it is a fixed number times $\\varepsilon$. For a continuous $f$ the averages converge uniformly on every bounded interval.' },
          { goal: 'Take the jump. Make $|f_\\varepsilon(x)-f(x)|\\lt0.4$ for all $x\\ne0$.', setup: setup('jump'), impossible: true, check: () => f !== 'jump' ? 'this is the other function.' : 'very near $0$ the distance is almost $\\tfrac12$.', why: '$f_\\varepsilon(0)=\\tfrac12$ for every $\\varepsilon$, because half of the weight is on each side. $f_\\varepsilon$ is continuous, so near $0$ its values are near $\\tfrac12$. But $f$ is $0$ or $1$ there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One δ for a whole family of functions?
  family: {
    height: 300,
    desc: 'The graphs of several functions of a family on the interval from 0 to 1, one of them strong.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [0, 1], [-0.6, 1.1]); let f = 'powers'; const change = () => { goals.update(); draw(); };
      const btn = fig.choice('fm-f', () => f, (v) => { f = v; change(); }), n = knob(fig, 'fm-n', 5, change, (v) => 'n = ' + v), d = knob(fig, 'fm-d', 70, change, (v) => 'δ = ' + num(v / 100)), D = () => d.v / 100, g = (/** @type {number} */ k, /** @type {number} */ x) => (f === 'powers' ? x ** k : Math.sin(k * x) / k), swing = () => SWING[f](n.v, D()), all = () => f === 'waves' && SWING.waves(1, D()) < 0.5 && SWING.waves(2, D()) < 0.5;
      function draw() {
        btn(); n.show(); d.show(); fig.clear(); Q.frame([0.25, 0.5, 0.75], [0, 0.5, 1]); under(Q, -0.6, [0, 0.5, 1]);
        for (const k of [1, 2, 3, 5, 8, 13, 21, 34]) Q.line(grid(0, 1, 160).map((x) => [x, g(k, x)]), { stroke: 'var(--mute)', 'stroke-width': 1, opacity: 0.7 }); Q.line(grid(0, 1, 300).map((x) => [x, g(n.v, x)]), PINK);
        const x0 = f === 'powers' ? 1 - Math.min(1, D()) : 0; area(Q, x0, x0 + Math.min(1, D()), -0.6, 1.1, wash('yellow', 25));
        const w = lines(fig), s = swing(); w(48, f === 'powers' ? `pink: x^{${n.v}}` : n.v === 1 ? 'pink: sin x' : `pink: sin(${n.v}x)/${n.v}`, bold('pink')); w(72, 'grey: others of the family'); w(114, 'largest change of the pink'); w(138, 'curve over a distance ≤ δ:'); w(162, num(s, 3), bold(s < 0.5 ? 'green' : 'pink')); w(204, 'yellow: a strip of width δ', ink('yellow'));
      }
      const setup = (/** @type {string} */ k, /** @type {number} */ m) => () => { f = k; n.v = m; d.v = 70; };
      const goals = fig.goals({
        state: () => [f, n.v, d.v],
        targets: [
          { goal: 'Take $x^n$ with $n=20$. Find a $\\delta$ for which the change is less than $0.5$.', setup: setup('powers', 20), check: () => f !== 'powers' ? 'this is the other family.' : n.v !== 20 ? 'here $n$ is not $20$.' : swing() < 0.5 || 'the change is $' + num(swing(), 3) + '$.', hint: 'The curve is steep near $1$. Make $\\delta$ very small.', why: 'The change is $1-(1-\\delta)^{20}$. It is less than $0.5$ for $\\delta\\le0.03$. Each single function is uniformly continuous.' },
          { goal: 'Take $\\frac{\\sin nx}n$. Find a $\\delta$ for which the change is less than $0.5$ for every $n$.', setup: setup('waves', 1), check: () => f !== 'waves' ? 'this is the other family.' : all() || 'for $n=1$ or $n=2$ the change is $0.5$ or more.', hint: 'All these functions have slopes between $-1$ and $1$.', why: 'The slope is $\\cos nx$, so the change over a distance $\\delta$ is at most $\\delta$. Every $\\delta\\lt0.5$ works for all $n$ at once. This family is <em>equicontinuous</em>.' },
          { goal: 'Take $x^n$. Find a $\\delta$ for which the change is less than $0.5$ for every $n$.', setup: setup('powers', 5), impossible: true, check: () => f !== 'powers' ? 'this is the other family.' : swing() < 0.5 ? 'it works for this $n$. Now make $n$ larger.' : 'for $n=' + n.v + '$ the change is $' + num(swing(), 3) + '$.', why: 'The change is $1-(1-\\delta)^n$, and this tends to $1$ for $n\\to\\infty$. So no $\\delta\\gt0$ works for the whole family.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The variation along a partition with three inner points.
  variation: {
    height: 290,
    desc: 'A zigzag graph on the interval from 0 to 4 with three points of a partition to move.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [-0.2, 4.2], [-0.3, 2.3]); let ps = [0.5, 1.5, 3.5]; const change = () => { goals.update(); draw(); }, V = () => variation(ps), one = 310 / 4.4;
      function draw() {
        fig.clear(); Q.frame([1, 2, 3], [0, 1, 2]); under(Q, -0.3, [0, 1, 2, 3, 4]); Q.line(ZIG.map((y, x) => [x, y]), { stroke: 'var(--blue)', 'stroke-width': 2.5 }); const xs = [0, ...ps, 4];
        xs.slice(1).forEach((x, i) => { const a = xs[i], ya = zigzag(a), yb = zigzag(x); if (x === a) return; Q.line([[a, ya], [x, yb]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); Q.line([[x, ya], [x, yb]], { stroke: 'var(--pink)', 'stroke-width': 4 }); }); for (const x of [0, 4]) Q.dot([x, zigzag(x)], 6, 'var(--violet)');
        ps.forEach((x, i) => { const z = Q.at([x, zigzag(x)]), zero = Q.at([0, 0])[0]; Q.plane.drag('p' + i, 'point ' + (i + 1) + ' of the partition', z, { ok: () => true, step: 1, say: () => 'x = ' + num(x), by: (/** @type {Pt} */ d) => x + (d[0] + d[1] > 0 ? 0.5 : -0.5) }, (/** @type {any} */ w) => { const t = Array.isArray(w) ? (w[0] - zero) / one : w, lo = i ? ps[i - 1] : 0.5, hi = i < 2 ? ps[i + 1] : 3.5, v = Math.max(lo, Math.min(hi, Math.round(t * 2) / 2)); if (v !== ps[i]) { ps = ps.map((q, j) => (j === i ? v : q)); change(); } }); });
        const w = lines(fig); w(48, 'pink: the change of f from', ink('pink')); w(72, 'one point to the next', ink('pink')); w(114, 'sum of the changes:'); w(138, num(V(), 3), bold('pink'));
      }
      const setup = () => { ps = [0.5, 1.5, 3.5]; };
      const goals = fig.goals({
        state: () => ps,
        targets: [
          { goal: 'Move the three points so that the sum is $5$.', setup, check: () => V() === 5 || 'the sum is $' + num(V(), 3) + '$.', hint: 'Where does the graph turn?', why: 'With points at all turns we see the whole way up and down: $2+1.5+1+0.5=5$. This is the total variation.' },
          { goal: 'Make the sum as small as possible.', setup, check: () => V() === 1 || 'the sum is $' + num(V(), 3) + '$. It can be smaller.', hint: 'The sum is at least $|f(4)-f(0)|=1$. The values at the points must never go down. Two points may stand at the same place.', why: 'Points where $f=1$, for example $0.5$ and $2.5$, give the sum $1$. A poor partition does not see the turns. So the total variation is a supremum over all partitions.' },
          { goal: 'Make the sum larger than $5$.', setup, impossible: true, check: () => 'the sum is $' + num(V(), 3) + '$.', why: 'Between two turns the function goes only up or only down. There a partition adds at most the difference of the two ends. So no partition gives more than $5$, also not one with a thousand points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Cantor function rises only on the intervals that are kept.
  cantor: {
    height: 290,
    desc: 'The graph of the Cantor function, with the intervals of one stage of the Cantor set below it.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [0, 1], [-0.12, 1.08]), change = () => { goals.update(); draw(); }, k = knob(fig, 'ca-k', 1, change, (v) => 'k = ' + v), c = (/** @type {number} */ K) => stage(K).flatMap(([a, b], i) => /** @type {Pt[]} */ ([[a, i / 2 ** K], [b, (i + 1) / 2 ** K]]));
      function draw() {
        k.show(); fig.clear(); Q.frame([], [0, 1]); under(Q, -0.12, [0, 0.5, 1]); Q.line(c(8), BLUE); for (const [a, b] of stage(k.v)) area(Q, a, b, -0.09, -0.03, 'var(--pink)');
        const pts = c(k.v); if (k.v < 7) for (let i = 0; i < pts.length; i += 2) Q.line([[pts[i][0], pts[i][1]], [pts[i + 1][0], pts[i][1]], pts[i + 1]], { stroke: 'var(--pink)', 'stroke-width': 1.5 });
        const w = lines(fig); w(48, 'blue: the Cantor function', ink('blue')); w(90, 'pink: ' + 2 ** k.v + (k.v ? ' intervals' : ' interval'), ink('pink')); w(114, 'total length: ' + num((2 / 3) ** k.v, 3), BOLD); w(156, 'rise on one of them: ' + num(0.5 ** k.v, 4)); w(180, 'rise on all of them: 1', BOLD);
      }
      const setup = () => { k.v = 1; };
      const goals = fig.goals({
        state: () => k.v,
        targets: [
          { goal: 'Make the total length of the pink intervals smaller than $0.1$.', setup, check: () => (2 / 3) ** k.v < 0.1 || 'the total length is $' + num((2 / 3) ** k.v, 3) + '$.', hint: 'Each stage keeps two thirds of the length.', why: '$\\left(\\tfrac23\\right)^6\\approx0.088$. The length tends to $0$, but the function makes its whole rise of $1$ on these intervals.' },
          { goal: 'Find the first stage at which one interval has a rise smaller than $0.1$.', setup, check: () => 0.5 ** k.v >= 0.1 ? 'the rise on one interval is $' + num(0.5 ** k.v, 4) + '$.' : k.v === 4 || 'an earlier stage works too.', hint: 'The rise is halved each time.', why: '$\\left(\\tfrac12\\right)^4=0.0625$. On <em>one</em> short interval the rise is small, because the function is uniformly continuous. On many short intervals together it is not.' },
          { goal: 'Find a stage at which the rise on all pink intervals together is smaller than $1$.', setup, impossible: true, check: () => 'the rise is $' + 2 ** k.v + '\\cdot' + num(0.5 ** k.v, 4) + '=1$.', why: 'The $2^k$ intervals have the rise $2^{-k}$ each. Outside them the function is constant. So the length can be as small as we like, and the rise stays $1$. This function is not absolutely continuous.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Choose disjoint intervals whose triples cover everything.
  covering: {
    height: 280,
    desc: 'Six intervals on a line to choose from, and the chosen ones made three times as long.',
    draw(fig) {
      const Q = chart(fig, 290, 100, 540, 170, [-0.5, 12.1], [0, 6]); /** @type {string[]} */ let got = []; const change = () => { goals.update(); draw(); };
      const row = (/** @type {number} */ r) => (r ? 3.4 : 4.7), by = (/** @type {string} */ n) => /** @type {any} */ (COVER.find((c) => c[0] === n)), clash = () => got.some((a) => got.some((b) => a < b && meets(by(a), by(b)))), full = () => !clash() && COVER.every((c) => got.some((g) => meets(by(g), c))), isGreedy = () => [...got].sort().join() === greedy().join();
      function draw() {
        fig.clear(); Q.frame([], []); under(Q, 0, [0, 2, 4, 6, 8, 10, 12]);
        for (const n of got) { const [l, r] = triple(by(n)); area(Q, Math.max(-0.5, l), Math.min(12.1, r), 0.5 + 0.35 * got.indexOf(n), 0.78 + 0.35 * got.indexOf(n), wash('green', 75)); }
        for (const [n, a, b, r] of COVER) { const on = got.includes(n), y = row(r); area(Q, a, b, y - 0.38, y + 0.38, on ? wash('yellow', 55) : wash('blue', 30), on ? 'var(--yellow)' : 'var(--blue)'); Q.text([(a + b) / 2, y], n, { 'font-weight': 700 }, 0, 5); Q.plane.tap(n, `interval ${n}, length ${num(b - a)}`, on, [[a, y - 0.5], [b, y - 0.5], [b, y + 0.5], [a, y + 0.5]].map((z) => Q.at(/** @type {Pt} */ (z))), () => { got = on ? got.filter((x) => x !== n) : [...got, n].sort(); change(); }); }
        fig.write(290, 228, clash() ? 'two of your intervals meet' : full() ? 'they do not meet, and no other one fits' : 'your intervals do not meet', { fill: clash() ? 'var(--pink)' : 'var(--ink)' }); fig.write(290, 254, covers(got) ? 'green: the triples cover all six intervals' : 'green: the triples do not cover everything', { 'font-weight': 700, fill: covers(got) ? 'var(--green)' : 'var(--ink)' });
      }
      const setup = () => { got = []; };
      const goals = fig.goals({
        state: () => got,
        targets: [
          { goal: 'Choose intervals that do not meet and whose triples cover all six.', setup, check: () => clash() ? 'two of your intervals meet.' : covers(got) || 'the triples do not cover everything.', hint: 'Long intervals have long triples.', why: 'For example $A$, $C$ and $F$. Each interval that you left out meets one of these, and it is not longer. So it lies in the triple.' },
          { goal: 'Choose intervals that do not meet, so that no other one fits, but the triples do <em>not</em> cover everything.', setup, check: () => clash() ? 'two of your intervals meet.' : !full() ? 'one more interval fits.' : !covers(got) || 'the triples cover everything.', hint: 'Start with short intervals.', why: 'For example $B$, $D$ and $E$. The long interval $A$ meets two of them, but it is too long for their triples. So the order matters.' },
          { goal: 'Always take the longest interval that still fits, until none fits. Do this so that the triples do <em>not</em> cover everything.', setup, impossible: true, check: () => isGreedy() ? 'you followed the rule, and the triples cover everything.' : 'this is not a result of the rule.', why: 'An interval $I$ that was not taken meets a chosen $J$ that is at least as long, or $I$ would have been taken before $J$. Then every point of $I$ is at most one length of $J$ away from $J$. So $I$ lies in the triple of $J$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Averages of a function with a jump over shrinking intervals.
  average: {
    height: 290,
    desc: 'A function that jumps from 0 to 1 at the point 0, and its average over an interval round a movable point.',
    draw(fig) {
      const Q = chart(fig, 165, 135, 310, 230, [-2, 2], [-0.3, 1.4]), change = () => { goals.update(); draw(); }, x = knob(fig, 'av-x', 2, change, (v) => 'x = ' + num(v / 4)), r = knob(fig, 'av-r', 5, change, (v) => 'r = ' + num(v / 4)), X = () => x.v / 4, R = () => r.v / 4, m = () => mean(X(), R());
      function draw() {
        x.show(); r.show(); fig.clear(); Q.frame([-1, 0, 1], [0, 1]); under(Q, -0.3, [-1, 0, 1]); const a = Math.max(-2, X() - R()), b = Math.min(2, X() + R()); area(Q, a, b, 0, m(), wash('yellow', 35)); Q.line([[a, m()], [b, m()]], YELLOW);
        Q.line([[-2, 0], [0, 0]], BLUE); Q.line([[0, 1], [2, 1]], BLUE); Q.dot([0, 1], 4, 'var(--blue)'); Q.line([[X(), -0.3], [X(), 1.4]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); Q.dot([X(), X() >= 0 ? 1 : 0], 6, 'var(--yellow)');
        const w = lines(fig); w(48, 'blue: f = 0 for x < 0', ink('blue')); w(72, 'and f = 1 for x ≥ 0', ink('blue')); w(114, 'average over [x − r, x + r]:'); w(138, num(m(), 3), bold('yellow')); w(180, 'f(x) = ' + (X() >= 0 ? 1 : 0), BOLD);
      }
      const setup = (/** @type {number} */ s) => () => { x.v = s; r.v = 5; };
      const goals = fig.goals({
        state: () => [x.v, r.v],
        targets: [
          { goal: 'Take $x=0.5$. Find an $r$ for which the average is exactly $f(x)$.', setup: setup(2), check: () => X() !== 0.5 ? 'here $x$ is not $0.5$.' : m() === 1 || 'the average is $' + num(m(), 3) + '$.', hint: 'The interval must not contain the jump.', why: 'For $r\\le0.5$ the interval lies in the part where $f=1$. At each $x\\ne0$ the average is equal to $f(x)$ as soon as $r$ is small enough.' },
          { goal: 'Take $x=-0.5$. Find an $r$ for which the average is exactly $\\tfrac14$.', setup: setup(-2), check: () => X() !== -0.5 ? 'here $x$ is not $-0.5$.' : m() === 0.25 || 'the average is $' + num(m(), 3) + '$.', hint: 'A quarter of the interval must lie to the right of $0$.', why: 'For $r=1$ the interval is $[-1.5,0.5]$. A quarter of it lies to the right of $0$.' },
          { goal: 'Take $x=0$. Find an $r$ for which the average is larger than $0.6$.', setup: setup(0), impossible: true, check: () => X() !== 0 ? 'here $x$ is not $0$.' : 'the average is $\\tfrac12$.', why: 'Half of the interval lies on each side of $0$, for every $r$. So the averages tend to $\\tfrac12$, and $f(0)=1$. The theorem allows this at the points of a set of measure $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
