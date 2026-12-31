// ABOUTME: The figures of the information geometry page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/fisher-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const mute = { ...START, fill: 'var(--mute)' }, small = { fill: 'var(--mute)', 'font-size': 13 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
const pen = (/** @type {string} */ c, w = 3, dash = '') => ({ stroke: paint(c), 'stroke-width': w, ...(dash ? { 'stroke-dasharray': dash } : {}) });
/** The marks of the x axis below a chart. @param {any} K @param {number[]} xs @param {number} y */
const under = (K, xs, y) => xs.forEach((x) => K.text([x, y], num(x), small, 0, 17));
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6;
const span = (/** @type {number} */ a, /** @type {number} */ b, n = 160) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/**
 * A point that the reader moves in the coordinates of a chart: `move` gets the place, rounded to the steps and kept in the box.
 * @param {any} C @param {{ xs: Pt, ys: Pt, w: number, h: number }} box of the chart @param {string} key @param {string} label @param {Pt} z
 * @param {{ sx?: number, sy?: number, x?: Pt, y?: Pt, color?: string, say: (z: Pt) => string }} o x and y: the range; leave one out to keep that coordinate @param {(z: Pt) => void} move
 */
function handle(C, { xs, ys, w, h }, key, label, z, { sx = 1, sy = 1, x, y, color = 'var(--yellow)', say }, move) {
  const fit = (/** @type {number} */ v, /** @type {Pt | undefined} */ r, /** @type {number} */ s, /** @type {number} */ old) => (r ? Math.max(r[0], Math.min(r[1], Math.round(v / s) * s)) + 0 : old);
  const to = (/** @type {Pt} */ v) => /** @type {Pt} */ ([fit(v[0], x, sx, z[0]), fit(v[1], y, sy, z[1])]);
  const back = (/** @type {Pt} */ p) => /** @type {Pt} */ ([xs[0] + (p[0] / w + 0.5) * (xs[1] - xs[0]), ys[0] + (p[1] / h + 0.5) * (ys[1] - ys[0])]);
  const set = (/** @type {Pt} */ v) => { const u = to(v); if (!near(u[0], z[0]) || !near(u[1], z[1])) move(u); };
  C.plane.drag(key, label, C.at(z), { step: 0.01, color, ok: () => true, say: () => say(z), by: (/** @type {Pt} */ d) => C.at(to([z[0] + sx * d[0], z[1] + sy * d[1]])) }, (/** @type {Pt} */ p) => set(back(p)));
}
/** A slider with its value beside it. @param {any} fig @param {string} id @param {number} start @param {(n: number) => string} say @param {() => void} change */
function slider(fig, id, start, say, change) {
  const s = fig.control(id, start), out = fig.control(`${id}-v`);
  s.addEventListener('input', change);
  return { get: () => +s.value, set: (/** @type {number} */ v) => { s.value = String(v); }, show: () => { out.textContent = say(+s.value); } };
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** How the logarithm of the density of the bell curve (m, s) changes with m and with s at the observation x. @param {Pt} z @param {number} x @returns {Pt} */
export const score = ([m, s], x) => [(x - m) / s ** 2, ((x - m) ** 2 - s ** 2) / s ** 3];
/** The density of a bell curve. @param {Pt} z @param {number} x */
export const density = ([m, s], x) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
/** The log odds of a coin. @param {number} p */
export const odds = (p) => Math.log(p / (1 - p));
/** The place of a coin on the ruler of equal differences, from 0 to π. @param {number} p */
export const angle = (p) => 2 * Math.asin(Math.sqrt(p));
/** The Fisher distance of two coins. @param {number} p @param {number} q */
export const between = (p, q) => Math.abs(angle(p) - angle(q));
/** The Fisher distance of two bell curves. @param {Pt} a @param {Pt} b */
export const apart = ([m, s], [n, t]) => Math.SQRT2 * Math.acosh(1 + ((m - n) ** 2 / 2 + (s - t) ** 2) / (2 * s * t));
/** The length of the straight line between two bell curves in the map. @param {Pt} a @param {Pt} b */
export const straight = ([m, s], [n, t]) => (near(s, t) ? Math.abs(m - n) / s : Math.abs((Math.sqrt((m - n) ** 2 + 2 * (s - t) ** 2) * Math.log(t / s)) / (t - s)));
/** The shortest path between two bell curves, and the largest s on it. @param {Pt} a @param {Pt} b @returns {{ path: Pt[], top: number }} */
export function shortest(a, b) {
  const [m, s] = a, [n, t] = b; if (near(m, n)) return { path: [a, b], top: Math.max(s, t) };
  const c = (m + n) / 2 + (t * t - s * s) / (n - m), r = Math.sqrt((m - c) ** 2 / 2 + s * s), u = Math.atan2(s, (m - c) / Math.SQRT2), v = Math.atan2(t, (n - c) / Math.SQRT2);
  return { path: span(u, v, 60).map((w) => [c + Math.SQRT2 * r * Math.cos(w), r * Math.sin(w)]), top: (u - Math.PI / 2) * (v - Math.PI / 2) < 0 ? r : Math.max(s, t) };
}
/** The divergence of the coin q from the coin p. @param {number} p @param {number} q */
export const divergence = (p, q) => p * Math.log(p / q) + (1 - p) * Math.log((1 - p) / (1 - q));
/** The loss of the bell curve (m, s) for data with the mean 0 and the variance 1: the divergence from the best one. @param {Pt} z */
export const loss = ([m, s]) => Math.log(s) + (m * m + 1) / (2 * s * s) - 0.5;
/** How fast the point (m, s) moves downhill for one of the coordinates 's', 'ln', 'inv', or along the natural gradient. @param {Pt} z @param {string} k @returns {Pt} */
export function speed([m, s], k) {
  const a = m / s ** 2, b = 1 / s - (m * m + 1) / s ** 3;
  return k === 'natural' ? [-a * s * s, (-b * s * s) / 2] : [-a, -b * (k === 's' ? 1 : k === 'ln' ? s * s : s ** 6 / 4)];
}
/** The walk downhill from z during the time T, in small steps. @param {Pt} z @param {string} k @param {number} T @returns {Pt[]} */
export function flow(z, k, T) {
  const r = [z]; let t = 0, p = z;
  for (let i = 0; i < 4000 && t < T - 1e-9; i++) {
    const v = speed(p, k), h = Math.min(T - t, 0.02 / Math.max(0.2, Math.hypot(...v)), 0.2 * p[1] ** 4, 0.02), w = speed([p[0] + (h / 2) * v[0], p[1] + (h / 2) * v[1]], k);
    p = [p[0] + h * w[0], p[1] + h * w[1]]; t += h; if (i % 3 === 0) r.push(p);
  }
  return [...r, p];
}
/** The normalizer of the coin with the log odds t, and its slope, the probability. @param {number} t */
export const psi = (t) => Math.log(1 + Math.exp(t));
export const mean = (/** @type {number} */ t) => 1 / (1 + Math.exp(-t));
/** The height of the curve at u above its tangent at t. @param {number} t @param {number} u */
export const above = (t, u) => psi(u) - psi(t) - mean(t) * (u - t);
/** The shares of 0, 1, 2 heads at the point (x, y) of the triangle: x is half the mean, y the share of 1. @param {Pt} z */
export const shares = ([x, y]) => [1 - x - y / 2, y, x - y / 2];
/** The point of two tosses of the coin t. @param {number} t @returns {Pt} */
export const tosses = (t) => [t, 2 * t * (1 - t)];
/** The divergence between two points of the triangle. @param {Pt} a @param {Pt} b */
export const cost = (a, b) => { const q = shares(b); return shares(a).reduce((s, p, i) => s + (p > 1e-9 ? p * Math.log(p / q[i]) : 0), 0); };

const D3 = { w: 250, h: 240 }, BELL = { sx: 0.25, sy: 0.25, x: /** @type {Pt} */ ([-3, 3]), y: /** @type {Pt} */ ([0.5, 2.75]) }, MAP = { xs: /** @type {Pt} */ ([-3.4, 3.4]), ys: /** @type {Pt} */ ([0, 3.1]), ...D3 };
/** The map of the bell curves: across the mean, up the spread. @param {any} C */
const ground = (C) => { C.frame([-2, 0, 2], [1, 2, 3]); under(C, [-2, 0, 2], 0); };
const pt = (/** @type {Pt} */ z, d = 2) => `${num(z[0], d)} and ${num(z[1], d)}`;
/** The name of a point of the map for a screen reader. @param {Pt} z */
const spoken = (z) => `mean ${num(z[0])}, spread ${num(z[1])}`;

/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // What one observation asks for.
  pull: {
    height: 300,
    desc: 'Each point of the map is a bell curve: across its mean, up its spread. The bell curve of the yellow point stands on the lower edge. An observation x on this edge pulls at the point, and the arrow shows in which direction its probability density grows fastest.',
    draw(fig) {
      const D = { ...MAP, ys: /** @type {Pt} */ ([-0.35, 3.1]) }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let z = /** @type {Pt} */ ([0, 1.25]), x = 2.25; const change = () => { goals.update(); draw(); }, pull = () => score(z, x);
      function draw() {
        const s = pull(), n = Math.hypot(...s), k = Math.min(1.1, 0.5 + 0.2 * n) / n; fig.clear(); C.frame([-2, 0, 2], [0, 1, 2, 3]); under(C, [-2, 0, 2], -0.35); C.plane.path([[-3.4, 0], ...span(-3.4, 3.4, 120).map((v) => /** @type {Pt} */ ([v, density(z, v)])), [3.4, 0]].map((v) => C.at(/** @type {Pt} */ (v))), { close: 1, fill: wash('blue', 20), stroke: paint('blue'), 'stroke-width': 1.5 });
        C.line([[z[0], 0], z], pen('mute', 1, '3 4')); arrow(C.plane, z, [s[0] * k, s[1] * k], paint('pink'), C.at, 3);
        handle(C, D, 'z', 'the bell curve', z, { ...BELL, say: () => spoken(z) }, (v) => { z = v; change(); }); handle(C, D, 'x', 'the observation', [x, 0], { sx: 0.25, x: [-3, 3], color: 'var(--green)', say: () => `x = ${num(x)}` }, (v) => { x = v[0]; change(); });
        const l = lines(fig, 312); l(46, `mean m = ${num(z[0])}, spread s = ${num(z[1])}`, bold('yellow')); l(70, `observation x = ${num(x)}`, bold('green')); l(108, 'the observation asks for', START); l(130, near(s[0], 0) ? 'no other mean' : s[0] > 0 ? 'a larger mean' : 'a smaller mean', bold('pink')); l(152, near(s[1], 0) ? 'no other spread' : s[1] > 0 ? 'a larger spread' : 'a smaller spread', bold('pink')); l(188, `score: ${pt(s)}`, START); l(236, 'across: m and x, up: s', mute);
      }
      const setup = () => { z = [0, 1.25]; x = 2.25; };
      const goals = fig.goals({
        state: () => [z, x],
        targets: [
          { goal: 'Find a bell curve and an observation that asks only for another mean, but not for another spread.', setup, check: () => (near(pull()[1], 0) || 'it also asks for another spread.'), hint: 'The distance between $x$ and $m$ decides.', why: 'This happens exactly if the distance of $x$ from the mean is $s$. Then the observation lies at the place where one expects a typical one.' },
          { goal: 'Let the observation be $x=2$. Find a bell curve for which it asks only for another spread.', setup: () => { z = [0, 1.25]; x = 2; }, check: () => (!near(x, 2) ? 'take $x=2$.' : near(pull()[0], 0) || 'it also asks for another mean.'), hint: 'Put the bell curve exactly over the observation.', why: 'If $x=m$, the mean is already the best one for this observation. Then the bell curve should only become narrower and higher.' },
          { goal: 'Find a bell curve and an observation that asks for no change at all.', setup, impossible: true, check: () => 'it asks for a change.', why: 'No other mean needs $x=m$. No other spread needs a distance $s$ from $m$. Both together are impossible. Only many observations together can be satisfied: on average the pulls cancel.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three rulers for coins.
  rulers: {
    height: 300,
    desc: 'Three rulers for the same coins: the probability of heads, the logarithm of the odds, and the Fisher ruler. Two coins are marked on each of them. On the third ruler equal lengths mean that the coins are equally easy to tell apart.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.08, 1.08]), ys: /** @type {Pt} */ ([-0.45, 2.5]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), R = [(/** @type {number} */ p) => p, (/** @type {number} */ p) => (odds(p) + 5) / 10, (/** @type {number} */ p) => angle(p) / Math.PI]; let a = 0.1, b = 0.4; const change = () => { goals.update(); draw(); }, len = () => between(a, b);
      function draw() {
        fig.clear(); C.frame([], []); const ends = [['0', '1'], ['−5', '5'], ['0', 'π']];
        for (const [p, c] of /** @type {[number, string][]} */ ([[a, 'yellow'], [b, 'blue']])) C.line(R.map((f, i) => [f(p), 2 - i]), pen(c, 1.5, '4 4'));
        R.forEach((f, i) => { C.line([[0, 2 - i], [1, 2 - i]], pen('mute', 2)); C.text([0, 2 - i], ends[i][0], small, 0, 25); C.text([1, 2 - i], ends[i][1], small, 0, 25); C.line([[f(a), 2 - i], [f(b), 2 - i]], pen(i === 2 ? 'pink' : 'ink', i === 2 ? 6 : 4)); for (let p = 0.1; p < 0.95; p += 0.1) C.line([[f(p), 1.95 - i], [f(p), 2.05 - i]], pen('mute', 1.5)); if (i) { C.dot([f(a), 2 - i], 6, paint('yellow')); C.dot([f(b), 2 - i], 6, paint('blue')); } });
        C.text([0.5, 2], 'probability', small, 0, -22); C.text([[0.88, 0.12, 0.5].find((x) => [a, b].every((p) => Math.abs((odds(p) + 5) / 10 - x) > 0.16)) ?? 0.5, 1], 'log odds', small, 0, -12); C.text([0.5, 0], 'Fisher ruler', small, 0, 25);
        handle(C, D, 'b', 'the second coin', [b, 2], { sx: 0.01, x: [0.01, 0.99], color: 'var(--blue)', say: () => `q = ${num(b)}` }, (v) => { b = +v[0].toFixed(2); change(); }); handle(C, D, 'a', 'the first coin', [a, 2], { sx: 0.01, x: [0.01, 0.99], say: () => `p = ${num(a)}` }, (v) => { a = +v[0].toFixed(2); change(); });
        const l = lines(fig, 312), d = len(); l(46, `first coin: p = ${num(a)}`, bold('yellow')); l(70, `second coin: q = ${num(b)}`, bold('blue')); l(108, `difference: ${num(Math.abs(a - b))}`, START); l(130, `of the log odds: ${num(Math.abs(odds(a) - odds(b)), 2)}`, START); l(152, `Fisher length: ${num(d, 3)}`, bold('pink')); l(188, a === b ? 'the coins are equal' : `about ${Math.ceil((4 / d) ** 2)} tosses`, BOLD); l(210, a === b ? 'no toss can tell them apart' : 'to tell them apart', START); l(236, 'marks: p = 0.1, 0.2, …, 0.9', mute);
      }
      const setup = () => { a = 0.1; b = 0.4; };
      const goals = fig.goals({
        state: () => [a, b],
        targets: [
          { goal: 'The coins $0.5$ and $0.6$ have the Fisher length $0.201$. Keep the first coin at $0.1$, and find a second one with the same length, up to $0.01$.', setup, check: () => (!near(a, 0.1) ? 'put the first coin at $0.1$.' : Math.abs(len() - between(0.5, 0.6)) < 0.01 || `the length is $${num(len(), 3)}$.`), hint: 'The difference must be smaller than $0.1$.', why: 'At $0.1$ a difference of about $0.07$ is as easy to see as a difference of $0.1$ in the middle. The results of the coin $0.1$ vary less from one series to the next.' },
          { goal: 'Find two coins whose log odds differ by at least $2$, although their Fisher length is below $0.4$.', setup, check: () => (Math.abs(odds(a) - odds(b)) < 2 ? 'the log odds are too close.' : len() < 0.4 || `the length is $${num(len(), 3)}$.`), hint: 'Go to an end of the ruler.', why: 'Near the ends the log odds change quickly. But if heads almost never come, one needs many tosses to see how rare they are.' },
          { goal: 'Find two coins with a Fisher length above $3.2$.', setup, impossible: true, check: () => `the length is $${num(len(), 3)}$.`, why: 'The whole ruler has the length $\\pi\\approx3.14$. This is the distance between a coin that never shows heads and one that always does. The ruler of the log odds is infinitely long, the Fisher ruler is not.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The shortest path between two bell curves.
  path: {
    height: 300,
    desc: 'The map of the bell curves with two points. The pink path is the shortest one for the Fisher length. It bends upwards, to larger spreads. The dashed line is the straight one.',
    draw(fig) {
      const D = MAP, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let a = /** @type {Pt} */ ([-2, 0.5]), b = /** @type {Pt} */ ([1.5, 1]); const change = () => { goals.update(); draw(); }, same = () => near(a[0], b[0]) && near(a[1], b[1]);
      function draw() {
        fig.clear(); ground(C); C.line([a, b], pen('mute', 2, '4 4')); const { path, top } = shortest(a, b); C.line(path, pen('pink', 3.5));
        handle(C, D, 'b', 'the second bell curve', b, { ...BELL, color: 'var(--blue)', say: () => spoken(b) }, (v) => { b = v; change(); }); handle(C, D, 'a', 'the first bell curve', a, { ...BELL, say: () => spoken(a) }, (v) => { a = v; change(); });
        const l = lines(fig, 312); l(46, `first: m = ${num(a[0])}, s = ${num(a[1])}`, bold('yellow')); l(70, `second: m = ${num(b[0])}, s = ${num(b[1])}`, bold('blue')); l(108, `shortest path: ${num(apart(a, b), 3)}`, bold('pink')); l(130, `straight line: ${num(straight(a, b), 3)}`, START); l(166, `largest s on the path: ${num(top, 2)}`, BOLD); l(212, 'dashed: the straight line', mute); l(236, 'across: m, up: s', mute);
      }
      const setup = () => { a = [-2, 0.5]; b = [1.5, 1]; };
      const goals = fig.goals({
        state: () => [a, b],
        targets: [
          { goal: 'Place two different bell curves so that the shortest path is a straight line.', setup, check: () => (same() ? 'both are at the same place.' : near(a[0], b[0]) || 'the path is bent.'), hint: 'Think of symmetry. What can the path do if both means are equal?', why: 'If the means are equal, a path that leaves the vertical line only gets longer. The length is then $\\sqrt2\\,|\\ln\\frac{s_2}{s_1}|$.' },
          { goal: 'Let the shortest path reach a spread that is at least twice as large as both given ones.', setup, check: () => (same() ? 'both are at the same place.' : shortest(a, b).top >= 2 * Math.max(a[1], b[1]) || `the largest one on the path is $${num(shortest(a, b).top, 2)}$.`), hint: 'Take two narrow bell curves far away from each other.', why: 'Between two narrow curves each step to the side is expensive. The path first makes the curve wide, then moves it, and then makes it narrow again.' },
          { goal: 'Let the shortest path go below both points, to smaller spreads.', setup, impossible: true, check: () => (same() ? 'both are at the same place.' : 'the path does not go below them.'), why: 'For smaller $s$ each step to the side costs more. So a way through the depth is never shorter.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The divergence and its parabola.
  parabola: {
    height: 300,
    desc: 'The divergence of a coin q from the true coin p as a function of q, in blue, and the parabola with the Fisher information, dashed in yellow. Near p both are almost equal. The divergence with exchanged roles is green.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.14, 1.03]), ys: /** @type {Pt} */ ([-0.12, 1.25]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let p = 0.3, q = 0.5; const change = () => { goals.update(); draw(); }, bow = (/** @type {number} */ x) => (x - p) ** 2 / (2 * p * (1 - p)), xs = span(0.002, 0.998, 249);
      const cut = (/** @type {(x: number) => number} */ f, /** @type {any} */ o) => { let run = /** @type {Pt[]} */ ([]); const flush = () => { if (run.length > 1) C.line(run, o); run = []; }; xs.forEach((x) => { const v = f(x); if (v < 1.22) run.push([x, v]); else flush(); }); flush(); };
      function draw() {
        fig.clear(); C.frame([0.5], [0, 0.5, 1]); under(C, [0, 0.5, 1], -0.12); cut((x) => divergence(x, p), pen('green', 2)); cut((x) => divergence(p, x), pen('blue', 3)); cut(bow, pen('yellow', 2.5, '7 4')); const y = divergence(p, q); if (y < 1.15) C.line([[q, 0], [q, y]], pen('blue', 1.5, '3 3'));
        handle(C, D, 'p', 'the true coin p', [p, 0], { sx: 0.05, x: [0.1, 0.9], say: () => `p = ${num(p)}` }, (v) => { p = +v[0].toFixed(2); change(); }); handle(C, D, 'q', 'the other coin q', [q, Math.min(y, 1.15)], { sx: 0.02, x: [0.02, 0.98], color: 'var(--blue)', say: () => `q = ${num(q)}` }, (v) => { q = +v[0].toFixed(2); change(); });
        const l = lines(fig, 312); l(46, `true coin: p = ${num(p)}`, bold('yellow')); l(70, `other coin: q = ${num(q)}`, bold('blue')); l(108, `KL(p, q) = ${num(y, 4)}`, bold('blue')); l(132, `KL(q, p) = ${num(divergence(q, p), 4)}`, bold('green')); l(156, `parabola: ${num(bow(q), 4)}`, bold('yellow')); l(212, 'across: q', mute); l(236, 'up: the divergence', mute);
      }
      const setup = () => { p = 0.3; q = 0.5; };
      const goals = fig.goals({
        state: () => [p, q],
        targets: [
          { goal: 'Find two different coins for which it does not matter which one is the true one.', setup, check: () => (near(p, q) ? 'the coins are equal.' : Math.abs(divergence(p, q) - divergence(q, p)) < 1e-9 || 'the two divergences are different.'), hint: 'Exchange heads and tails.', why: 'If $q=1-p$, we can exchange heads and tails, and this exchanges the two coins. So both divergences are equal. In all other cases they are different.' },
          { goal: 'Find a case where the divergence $\\mathrm{KL}(p,q)$ is more than twice as large as the parabola.', setup, check: () => (near(p, q) ? 'the coins are equal.' : divergence(p, q) > 2 * bow(q) || `it is $${num(divergence(p, q) / bow(q), 2)}$ times as large.`), hint: 'Let $q$ go to the nearer end.', why: 'The parabola is only good near $p$. If $q$ is almost $0$ and heads do come, or $q$ is almost $1$ and tails do come, this is a great surprise, and the divergence grows without a bound.' },
          { goal: 'Find two coins with a negative divergence.', setup, impossible: true, check: () => 'it is not negative.', why: 'The logarithm lies below its tangent: $\\ln t\\le t-1$. So $-\\mathrm{KL}(p,q)=\\sum p\\ln\\frac qp\\le\\sum(q-p)=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two ways downhill.
  walks: {
    height: 300,
    desc: 'The map of the bell curves. The best curve for the data is green. From the start two walks go downhill during the time 3. The blue one follows the ordinary gradient and depends on the chosen coordinates. The yellow one follows the natural gradient and does not.',
    draw(fig) {
      const D = MAP, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let z = /** @type {Pt} */ ([-2.25, 0.75]), k = 's'; const change = () => { goals.update(); draw(); }, a = fig.choice('wa-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), best = () => near(z[0], 0) && near(z[1], 1), end = (/** @type {string} */ c) => /** @type {Pt} */ (flow(z, c, 3).at(-1));
      function draw() {
        a(); fig.clear(); ground(C); C.dot([0, 1], 8, paint('green'));
        for (const [c, col, w] of /** @type {[string, string, number][]} */ ([[k, 'blue', 5], ['natural', 'yellow', 2.5]])) { C.line(flow(z, c, 3).map((q) => /** @type {Pt} */ ([q[0], Math.min(q[1], 3.08)])), pen(col, w)); for (const t of [1, 2, 3]) { const q = /** @type {Pt} */ (flow(z, c, t).at(-1)); if (q[1] < 3.05) C.dot(q, c === 'natural' ? 4 : 5.5, paint(col)); } }
        handle(C, D, 'z', 'the start', z, { ...BELL, color: 'var(--orange)', say: () => spoken(z) }, (v) => { z = v; change(); });
        const l = lines(fig, 312), e = end(k), n = end('natural'); l(46, `start: m = ${num(z[0])}, s = ${num(z[1])}`, bold('orange')); l(70, `loss there: ${num(loss(z), 3)}`, START); l(104, 'loss after the time 3', START); l(126, `ordinary: ${num(loss(e), 4)}`, bold('blue')); l(148, `natural: ${num(loss(n), 4)}`, bold('yellow')); l(188, 'green: the best bell curve', mute); l(212, 'dots: after the times 1, 2, 3', mute); l(236, 'across: m, up: s', mute);
      }
      const setup = () => { z = [-2.25, 0.75]; k = 's'; };
      const goals = fig.goals({
        state: () => [z, k],
        targets: [
          { goal: 'Find a start, but not the best curve, from which both walks go along the same line.', setup, check: () => (best() ? 'this is the best curve.' : near(z[0], 0) || 'the walks have different directions.'), hint: 'What if the mean is already right?', why: 'If $m=0$, both walks stay on the vertical line, by symmetry. There only one number changes, so there is only one direction. But the speeds are still different.' },
          { goal: 'Find a start and coordinates for which the ordinary walk has a smaller loss than the natural one after the time $3$.', setup, check: () => (best() ? 'this is the best curve.' : loss(end(k)) < loss(end('natural')) - 1e-7 || 'the natural walk is ahead.'), hint: 'Try all three coordinates.', why: 'So the natural gradient is not always the faster one. Its advantage is another one: it does not depend on the coordinates, and its speed is always the same.' },
          { goal: 'Do not move the start. Choose the coordinates so that the yellow walk changes.', setup, impossible: true, check: () => (near(z[0], -2.25) && near(z[1], 0.75) ? 'the yellow walk is the same.' : 'put the start back to $m=-2.25$, $s=0.75$.'), why: 'The natural gradient is made from the loss and the Fisher length alone. Both belong to the bell curves and not to the names that we give them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The gap above a tangent is a divergence.
  gap: {
    height: 300,
    desc: 'The normalizer of the coins as a function of the log odds, a convex curve. At the yellow point there is the tangent; its slope is the probability of heads. The gap between the tangent and the curve at the blue point is the divergence of the two coins.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-4.4, 4.4]), ys: /** @type {Pt} */ ([-1.7, 4.6]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let t = 1, u = -2; const change = () => { goals.update(); draw(); }, tan = (/** @type {number} */ x) => psi(t) + mean(t) * (x - t), one = (/** @type {number} */ v) => +v.toFixed(1) + 0;
      function draw() {
        fig.clear(); C.frame([-4, -2, 0, 2, 4], [0, 2, 4]); under(C, [-4, -2, 0, 2, 4], -1.7); C.line([[0, -1.7], [0, 4.6]], pen('mute', 1)); C.line(span(-4.4, 4.4, 80).map((x) => /** @type {Pt} */ ([x, tan(x)])).filter((z) => z[1] > -1.65), pen('yellow', 2, '7 4')); C.line(span(-4.4, 4.4, 120).map((x) => [x, psi(x)]), pen('ink', 3)); C.line([[u, tan(u)], [u, psi(u)]], pen('pink', 5));
        handle(C, D, 'u', 'the second coin', [u, psi(u)], { sx: 0.2, x: [-4, 4], color: 'var(--blue)', say: () => `log odds ${num(u)}` }, (v) => { u = one(v[0]); change(); }); handle(C, D, 't', 'the first coin', [t, psi(t)], { sx: 0.2, x: [-4, 4], say: () => `log odds ${num(t)}` }, (v) => { t = one(v[0]); change(); });
        const l = lines(fig, 312); l(46, `first coin: t = ${num(t)}`, bold('yellow')); l(68, `slope there: p = ${num(mean(t), 3)}`, START); l(102, `second coin: u = ${num(u)}`, bold('blue')); l(124, `slope there: q = ${num(mean(u), 3)}`, START); l(160, `gap = KL(p, q) = ${num(above(t, u), 3)}`, bold('pink')); l(182, `exchanged: KL(q, p) = ${num(above(u, t), 3)}`, START); l(236, 'across: the log odds', mute);
      }
      const setup = () => { t = 1; u = -2; };
      const goals = fig.goals({
        state: () => [t, u],
        targets: [
          { goal: 'Find the log odds of the coin that shows heads with the probability $0.9$, up to $0.005$.', setup, check: () => ([t, u].some((v) => Math.abs(mean(v) - 0.9) < 0.005) || 'none of the slopes is $0.9$.'), hint: 'The slope must be $0.9$.', why: 'The log odds are $\\ln\\frac{0.9}{0.1}=\\ln9\\approx2.2$. The slope of the curve turns the log odds into the probability.' },
          { goal: 'Let the first coin be fair, so $t=0$. Find a second coin with a gap above $1$.', setup, check: () => (!near(t, 0) ? 'put the first coin at $t=0$.' : above(t, u) > 1 || `the gap is $${num(above(t, u), 3)}$.`), hint: 'Go far to one side.', why: 'If the coin is fair but we believe that one side almost always comes, the other side is a great surprise. The gap grows without a bound.' },
          { goal: 'Now let the <em>second</em> coin be fair, so $u=0$. Find a first coin with a gap above $0.7$.', setup, impossible: true, check: () => (!near(u, 0) ? 'put the second coin at $u=0$.' : `the gap is $${num(above(t, u), 3)}$.`), why: 'Each tangent meets the vertical axis at a height between $0$ and $\\ln2$, and the curve has the height $\\ln2\\approx0.693$ there. If we believe in a fair coin, no toss can surprise us by more than $\\ln2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A right angle among distributions.
  triangle: {
    height: 300,
    desc: 'Each point of the triangle is a distribution on 0, 1 and 2 heads. The green curve consists of the results of two tosses of the same coin. The reader moves a distribution P, and two points Q and R of the curve, and compares three divergences.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.12, 1.12]), ys: /** @type {Pt} */ ([-0.16, 1.14]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let p = /** @type {Pt} */ ([0.4, 0.1]), q = 0.65, r = 0.85; const change = () => { goals.update(); draw(); }, two = (/** @type {number} */ v) => +v.toFixed(2) + 0, parts = () => [cost(p, tosses(q)), cost(tosses(q), tosses(r)), cost(p, tosses(r))], right = () => near(p[0], q);
      function draw() {
        fig.clear(); C.frame([], []); C.plane.path([[0, 0], [1, 0], [0.5, 1]].map((z) => C.at(/** @type {Pt} */ (z))), { close: 1, fill: wash('blue', 8), stroke: paint('mute'), 'stroke-width': 1.5 }); C.text([0, 0], '0', { ...THICK, ...mid('mute') }, -9, 14); C.text([1, 0], '2', { ...THICK, ...mid('mute') }, 9, 14); C.text([0.5, 1], '1', { ...THICK, ...mid('mute') }, 0, -6);
        C.line(span(0, 1, 60).map(tosses), pen('green', 3)); C.line([p, tosses(q)], pen('pink', 2.5)); C.line(span(q, r, 30).map(tosses), pen('blue', 5));
        /** @type {[string, Pt, string, string, any, (v: Pt) => void][]} */ ([['r', tosses(r), 'orange', 'R, two tosses', { x: [0.05, 0.95] }, (v) => { r = two(v[0]); }], ['q', tosses(q), 'blue', 'Q, two tosses', { x: [0.05, 0.95] }, (v) => { q = two(v[0]); }], ['p', p, 'yellow', 'the distribution P', { x: [0.1, 0.9], y: [0, 1] }, (v) => { const x = two(v[0]); p = [x, +Math.min(v[1], Math.round(20 * Math.min(x, 1 - x)) / 10).toFixed(1) + 0]; }]]).forEach(([key, z, c, label, box, set]) => handle(C, D, key, label, z, { sx: 0.05, sy: 0.1, ...box, color: paint(c), say: () => shares(z).map((v) => num(v, 3)).join(', ') }, (v) => { set(v); change(); }));
        const l = lines(fig, 312), [a, b, c] = parts(); l(46, `P: ${shares(p).map((v) => num(v, 2)).join(', ')}`, bold('yellow')); l(68, `Q: coin ${num(q)}`, bold('blue')); l(90, `R: coin ${num(r)}`, bold('orange')); l(126, `KL(P, Q) + KL(Q, R) = ${num(a + b, 3)}`, BOLD); l(148, `KL(P, R) = ${num(c, 3)}`, BOLD); l(170, right() || near(q, r) ? 'both are equal' : 'they are different', bold(right() || near(q, r) ? 'green' : 'pink')); l(212, 'corners: always 0, 1, 2 heads', mute); l(236, 'green: two tosses of one coin', mute);
      }
      const setup = () => { p = [0.4, 0.1]; q = 0.65; r = 0.85; };
      const still = () => (near(p[0], 0.4) && near(p[1], 0.1) && near(r, 0.85));
      const goals = fig.goals({
        state: () => [p, q, r],
        targets: [
          { goal: 'Move only the blue point $Q$, but not to $R$, so that $\\mathrm{KL}(P,Q)+\\mathrm{KL}(Q,R)=\\mathrm{KL}(P,R)$.', setup, check: () => (!still() ? 'put $P$ and $R$ back, or start the goal again.' : near(q, r) ? 'now $Q=R$.' : right() || 'the two sides are different.'), hint: 'Where does the pink line stand upright?', why: 'It happens if $P$ and $Q$ have the same mean number of heads. Then it also holds for each other $R$ on the curve. Try it!' },
          { goal: 'Let $P$ be a distribution that never shows exactly one head. Choose $P$ so that the fair coin, $Q=0.5$, is the nearest point of the curve.', setup: () => { p = [0.4, 0.1]; q = 0.5; r = 0.85; }, check: () => (!near(p[1], 0) ? 'here one head is possible.' : !near(q, 0.5) ? 'put $Q$ at $0.5$.' : right() || 'another point of the curve is nearer.'), hint: 'On average $P$ must show one head.', why: 'Zero and two heads have the probability $\\frac12$ each. The nearest pair of tosses has the same mean, although it looks quite different.' },
          { goal: 'Let $P$ and $Q$ have the same mean. Find a point $R$ of the curve with $\\mathrm{KL}(P,R)\\lt\\mathrm{KL}(P,Q)$.', setup: () => { p = [0.4, 0.1]; q = 0.4; r = 0.85; }, impossible: true, check: () => (!right() ? '$P$ and $Q$ have different means.' : 'it is not smaller.'), why: 'Then $\\mathrm{KL}(P,R)=\\mathrm{KL}(P,Q)+\\mathrm{KL}(Q,R)$, and the last term is never negative. So $Q$ is the nearest point of the curve.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
