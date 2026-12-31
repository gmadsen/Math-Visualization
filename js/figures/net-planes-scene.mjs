// ABOUTME: The figures of the deep learning theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/net-planes.mjs for the live figures.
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

/** The curve that the broken line should follow. @param {number} x */
export const wave = (x) => 0.5 + 0.4 * Math.sin(5 * x);
/** The value at x of the broken line through the points z (sorted). @param {Pt[]} z @param {number} x */
export function broken(z, x) { let i = 1; while (i < z.length - 1 && x > z[i][0]) i++; const [a, b] = [z[i - 1], z[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); }
/** The largest distance between the curve and the broken line on [0, 1]. @param {Pt[]} z */
export const gap = (z) => Math.max(...span(0, 1, 500).map((x) => Math.abs(wave(x) - broken(z, x))));
/** Is unit i on at the point z? Its line has the distance 0.5 from 0, in the direction with the angle t[i] degrees. @param {number[]} t @param {number} i @param {Pt} z */
export const unit = (t, i, z) => Math.cos((t[i] * Math.PI) / 180) * z[0] + Math.sin((t[i] * Math.PI) / 180) * z[1] - 0.5;
/** The output of the network with three units. @param {number[]} t @param {Pt} z */
export const output = (t, z) => [0, 1, 2].reduce((s, i) => s + Math.max(0, unit(t, i, z)), 0) - 1;
/** The part of a convex polygon where the linear function f is positive. @param {Pt[]} q @param {(z: Pt) => number} f */
export const clip = (q, f) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length], u = f(a), v = f(b), r = /** @type {Pt[]} */ (u > 0 ? [a] : []); return u > 0 !== v > 0 ? [...r, /** @type {Pt} */ ([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)])] : r; });
/** The area of a polygon. @param {Pt[]} q */
const area = (q) => Math.abs(q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2;
/** The pieces of the square [-3, 3]² cut by the lines of the three units: which units are on, and the polygon. @param {number[]} t */
export const pieces = (t) => Array.from({ length: 8 }, (_, m) => ({ m, q: [0, 1, 2].reduce((q, i) => clip(q, (z) => ((m >> i) & 1 ? 1 : -1) * unit(t, i, z)), corners(-3, -3, 6, 6)) })).filter((p) => p.q.length > 2 && area(p.q) > 0.02);
/** One fold: up to 1 at the middle and down again. @param {number} x */
export const tent = (x) => 2 * Math.max(0, x) - 4 * Math.max(0, x - 0.5);
/** The places where n folds have the value c. @param {number} n @param {number} c @returns {number[]} */
export function hits(n, c) { if (n === 0) return [c]; const r = hits(n - 1, c).flatMap((y) => (near(y, 1) ? [0.5] : [y / 2, 1 - y / 2])); return [...new Set(r.map((x) => +x.toFixed(9)))].sort((a, b) => a - b); }
/** The places of the three data points of the network that is trained. */
export const SPOTS = [-1, 0, 1];
/** Solves a small linear system. @param {number[][]} A @param {number[]} b */
export function solve(A, b) { const M = A.map((r, i) => [...r, b[i]]), n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let k = i; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; } } return M.map((r, i) => r[n] / r[i]); }
/** Random numbers from the bell curve. @param {number} s */
function bell(s) { let x = s * 7919 + 13; const u = () => ((x = (x * 48271) % 2147483647) / 2147483647); for (let i = 0; i < 9; i++) u(); return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); }
/** Trains a network with one layer of m units on three points by gradient descent, and solves its tangent model exactly. @param {number} m even @param {number[]} y @param {number} seed */
export function train(m, y, seed) {
  const r = bell(seed), c = 1 / Math.sqrt(m), T = /** @type {number[][]} */ ([]); for (let j = 0; j < m; j += 2) { const w = r(), b = r(); T.push([1, w, b], [-1, w, b]); } const T0 = T.map((v) => [...v]);
  const f = (/** @type {number} */ x) => c * T.reduce((s, [a, w, b]) => s + a * Math.max(0, w * x + b), 0), grad = (/** @type {number} */ x) => T0.flatMap(([a, w, b]) => (w * x + b > 0 ? [c * (w * x + b), c * a * x, c * a] : [0, 0, 0]));
  const G = SPOTS.map(grad), K = (/** @type {number[]} */ g, /** @type {number[]} */ h) => g.reduce((s, v, i) => s + v * h[i], 0), q = solve(G.map((g) => G.map((h) => K(g, h))), y);
  let n = 0; for (; n < 3000; n++) { const e = SPOTS.map((x, i) => f(x) - y[i]); if (Math.max(...e.map(Math.abs)) < 1e-3) break; const s = 0.2; for (const v of T) { const [a, w, b] = v; SPOTS.forEach((x, i) => { const u = w * x + b; if (u > 0) { v[0] -= s * e[i] * c * u; v[1] -= s * e[i] * c * a * x; v[2] -= s * e[i] * c * a; } }); } }
  const far = Math.sqrt(T.reduce((s, v, j) => s + v.reduce((t, x, i) => t + (x - T0[j][i]) ** 2, 0), 0)), size = Math.sqrt(T0.reduce((s, v) => s + v.reduce((t, x) => t + x * x, 0), 0));
  return { net: f, line: (/** @type {number} */ x) => { const g = grad(x); return G.reduce((s, h, i) => s + q[i] * K(g, h), 0); }, moved: far / size, steps: n };
}
/** Gradient descent for the loss (uv − 1)². @param {Pt} z @param {number} s the step size @param {number} n */
export function descend(z, s, n = 400) { const L = [z]; let [u, v] = z; for (let i = 0; i < n; i++) { const e = 2 * s * (u * v - 1); [u, v] = [u - e * v, v - e * u]; if (!(Math.abs(u) + Math.abs(v) < 1e6)) return { path: L, end: null }; L.push([u, v]); } return { path: L, end: /** @type {Pt} */ ([u, v]) }; }
/** The share of the signal that the first p of 60 features carry: equally important ones, or each 0.7 times as important as the one before. @param {number} p @param {'same' | 'first'} k */
export const carried = (p, k) => (k === 'same' ? p / 60 : (1 - 0.7 ** p) / (1 - 0.7 ** 60));
/** The mean squared error on new data for the least squares fit (the shortest one, if there are many) with p features and 20 examples; `noise` is a variance, and the signal has the variance 1. @param {number} p @param {'same' | 'first'} k @param {number} noise */
export function risk(p, k, noise) { const n = 20, used = carried(p, k), left = noise + 1 - used; return p <= n - 2 ? left * (1 + p / (n - p - 1)) : p >= n + 2 ? used * (1 - n / p) + left * (1 + n / (p - n - 1)) : Infinity; }
/** The mean squared error on the 20 examples themselves. @param {number} p @param {'same' | 'first'} k @param {number} noise */
export const inner = (p, k, noise) => Math.max(0, 1 - p / 20) * (noise + 1 - carried(p, k));
/** The nearest solution of u + 2v = 5 to a start. @param {Pt} z @returns {Pt} */
export const nearest = (z) => { const r = (z[0] + 2 * z[1] - 5) / 5; return [z[0] - r + 0, z[1] - 2 * r + 0]; };

const D3 = { w: 250, h: 240 }, SQ = { w: 240, h: 240 };
const PLACES = { DOTS: /** @type {Pt[]} */ ([[0, 0.9], [-1, -0.4], [1, -0.4]]), OUT: /** @type {Pt[]} */ ([[-0.9, 2], [-1.2, -2.3], [1.2, -2.3]]) };

/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // A broken line that follows a curve.
  fit: {
    height: 300,
    desc: 'A curve and a broken line on the interval from 0 to 1. The reader moves the corners of the broken line. Each corner is one unit of a network with one layer. The largest distance between the two is shown.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.17, 1.06]), ys: /** @type {Pt} */ ([-0.06, 1.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), AT = /** @type {Pt[][]} */ ([[[0.3, 0.5], [0.7, 0.5]], [[0.26, 0.5], [0.5, 0.5], [0.74, 0.5]]]); let z = AT[0]; const change = () => { goals.update(); draw(); }, a = fig.choice('fi-n', () => z.length, (/** @type {string} */ v) => { z = AT[+v - 2]; change(); }), all = () => /** @type {Pt[]} */ ([[0, wave(0)], ...z, [1, wave(1)]]), far = () => gap(all());
      function draw() {
        a(); fig.clear(); C.frame([0, 0.5, 1], [0, 0.5, 1]); under(C, [0, 0.5, 1], -0.06); const q = all(), xs = span(0, 1, 200), m = xs.reduce((s, x) => (Math.abs(wave(x) - broken(q, x)) > Math.abs(wave(s) - broken(q, s)) ? x : s), 0); C.line(xs.map((x) => /** @type {Pt} */ ([x, wave(x)])), pen('blue', 3)); C.line(q, pen('yellow', 3)); C.line([[m, wave(m)], [m, broken(q, m)]], pen('pink', 3));
        C.dot(q[0], 5, paint('yellow')); if (z.length === 2) handle(C, D, 'p2', 'the end, which stays on the curve', [1, wave(1)], { say: () => 'fixed' }, () => {});
        z.forEach((p, i) => handle(C, D, `p${i}`, `corner ${i + 1}`, p, { sx: 0.02, sy: 0.02, x: [q[i][0] + 0.06, q[i + 2][0] - 0.06], y: [0, 1], say: () => `${num(p[0])}, ${num(p[1])}` }, (v) => { z = z.map((o, j) => (j === i ? /** @type {Pt} */ ([+v[0].toFixed(2), +v[1].toFixed(2)]) : o)); change(); }));
        const l = lines(fig, 312); l(46, `${z.length} corners, ${z.length + 1} pieces`, bold('yellow')); l(70, `${z.length + 1} units are enough`, START); l(108, 'largest distance', BOLD); l(130, num(far(), 3), bold('pink')); l(212, 'blue: the curve', mute); l(236, 'pink: where they differ most', mute);
      }
      const setup = () => { z = AT[0]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Take two corners, and make the largest distance smaller than $0.1$.', setup, check: () => (z.length !== 2 ? 'take two corners.' : far() < 0.1 || `it is $${num(far(), 3)}$.`), hint: 'Put one corner a little above the highest place of the curve, and the other one a little below the lowest.', why: 'It is best if the broken line is sometimes above the curve and sometimes below.' },
          { goal: 'Now make it smaller than $0.05$. How many corners do you need?', setup, check: () => far() < 0.05 || `it is $${num(far(), 3)}$.`, hint: 'Take three corners. Two of them can share the top of the curve.', why: 'More corners allow shorter pieces, and a short piece of a smooth curve is almost straight.' },
          { goal: 'Make the largest distance exactly $0$.', setup, impossible: true, check: () => `it is $${num(far(), 3)}$.`, why: 'A broken line consists of straight pieces, and this curve is bent everywhere. The distance can become as small as we like, but with a finite number of corners it is never $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three units cut the plane into regions.
  regions: {
    height: 300,
    desc: 'Three lines cut the plane, one for each unit of a layer. A unit is on at the side to which its arrow points. The output is the sum of the three units minus 1. The yellow line is where the output is 0. The reader turns the units and marks regions.',
    draw(fig) {
      const C = chart(fig, 150, 137, 240, 240, [-3, 3], [-3, 3]), HUES = ['pink', 'blue', 'violet']; let t = [45, 210, 330], marks = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, ray = (/** @type {number} */ i, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.cos((t[i] * Math.PI) / 180), r * Math.sin((t[i] * Math.PI) / 180)]), good = () => PLACES.DOTS.filter((z) => output(t, z) < 0).length + PLACES.OUT.filter((z) => output(t, z) > 0).length, on = () => pieces(t).filter((p) => p.m & 1).map((p) => p.m);
      const turn = (/** @type {number} */ i, /** @type {number} */ a) => { const v = (((Math.round(a / 15) * 15) % 360) + 360) % 360; if (!t.includes(v)) { t = t.map((o, j) => (j === i ? v : o)); marks = []; change(); } };
      function draw() {
        fig.clear(); C.frame([], []); pieces(t).forEach(({ m, q }) => { if (marks.includes(m)) C.plane.path(q.map(C.at), { close: 1, stroke: 'none', fill: wash('green', 30) }); C.plane.tap(`r${m}`, `region ${m}${marks.includes(m) ? ', marked' : ''}`, null, q.map(C.at), () => { marks = marks.includes(m) ? marks.filter((x) => x !== m) : [...marks, m].sort(); change(); }); });
        t.forEach((_, i) => { const e = clip(corners(-2.96, -2.96, 5.92, 5.92), (z) => unit(t, i, z)).filter((z) => Math.abs(unit(t, i, z)) < 1e-6); if (e.length === 2) C.line(e, pen(HUES[i], 2.5)); arrow(C.plane, ray(i, 1.4), ray(i, 2.0), paint(HUES[i]), C.at, 2.5); });
        pieces(t).forEach(({ q }) => { const e = clip(q, (z) => output(t, z)).filter((z) => Math.abs(output(t, z)) < 1e-6); if (e.length === 2) C.line(e, pen('yellow', 4)); }); PLACES.DOTS.forEach((z) => { C.dot(z, 7, paint('ink')); C.dot(z, 5.5, paint('yellow')); }); PLACES.OUT.forEach((z) => { C.dot(z, 7, paint('ink')); C.dot(z, 5.5, 'var(--inset)'); });
        t.forEach((v, i) => { const z = ray(i, 2.62); C.plane.drag(`u${i}`, `unit ${i + 1}`, C.at(z), { step: 0.01, color: paint(HUES[i]), ok: () => true, say: () => `unit ${i + 1}: ${v} degrees`, by: (/** @type {Pt} */ d) => { const s = d[0] + d[1] > 0 ? 15 : -15, w = ((t[i] + s) * Math.PI) / 180; return C.at([2.62 * Math.cos(w), 2.62 * Math.sin(w)]); } }, (/** @type {Pt} */ p) => { const o = C.at([0, 0]); turn(i, (Math.atan2(p[1] - o[1], p[0] - o[0]) * 180) / Math.PI); }); });
        const l = lines(fig, 312), n = pieces(t).length; l(46, `${n} regions in the picture`, BOLD); l(80, `on the right side: ${good()} of 6`, bold('yellow')); l(104, 'full dots inside, open dots outside', START); l(142, `marked: ${marks.length}`, bold('green')); l(188, 'arrow: here the unit is on', mute); l(212, 'yellow line: the output is 0', mute); l(236, 'tap a region to mark it', mute);
      }
      const setup = () => { t = [45, 210, 330]; marks = []; };
      const goals = fig.goals({
        state: () => [t, marks],
        targets: [
          { goal: 'Turn only the pink unit, and bring all full dots inside of the yellow line and all open dots outside.', setup, check: () => (t[1] !== 210 || t[2] !== 330 ? 'only the pink unit may be turned.' : good() === 6 || `$${good()}$ of $6$ dots are right.`), hint: 'The open dot at the top must be outside. Which unit can do this?', why: 'The pink unit now looks up. It adds nothing to the output at the dots below, so nothing changes for the open dots there.' },
          { goal: 'Do not turn a unit. Mark all regions in which the output changes if the pink unit is turned a little.', setup, check: () => (String(t) !== '45,210,330' ? 'put the units back, or start the goal again.' : JSON.stringify(marks) === JSON.stringify(on().sort()) || (marks.length === 0 ? 'no region is marked.' : marks.some((m) => !(m & 1)) ? 'in one of your regions the pink unit is off.' : 'a region is missing.')), hint: 'If a unit is off, it gives $0$, also after a small turn.', why: 'These are the regions on the side to which the pink arrow points. In the others the pink unit is off, and the network does not notice the turn, except very close to the line.' },
          { goal: 'Turn the units so that there are $8$ regions.', setup, impossible: true, check: () => `there are $${pieces(t).length}$ regions.`, why: 'The third line meets the two others in at most two points. So it runs through at most three of the four regions, and at most $4+3=7$ regions are possible. One of the eight patterns of “on” and “off” is always missing.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Folding again and again.
  fold: {
    height: 300,
    desc: 'The function that comes from folding the interval from 0 to 1 several times. Each fold is a layer with two units. The reader chooses the number of layers and a level, and sees at how many places the function has this value.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.16, 1.18]), ys: /** @type {Pt} */ ([-0.08, 1.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let c = 0.5; const change = () => { goals.update(); draw(); }, s = slider(fig, 'fo-n', 1, (v) => `${v} ${v === 1 ? 'layer' : 'layers'}`, change), L = () => s.get(), at = () => hits(L(), c);
      function draw() {
        s.show(); fig.clear(); C.frame([0, 0.5, 1], [0, 0.5, 1]); under(C, [0, 0.5, 1], -0.08); const n = 2 ** L(); C.line(Array.from({ length: n + 1 }, (_, i) => /** @type {Pt} */ ([i / n, i % 2])), pen('blue', 2.5)); C.line([[0, c], [1.08, c]], pen('yellow', 2)); at().forEach((x) => C.dot([x, c], 4, paint('yellow')));
        handle(C, D, 'c', 'the level', [1.08, c], { sy: 0.1, y: [0, 1], say: () => `level ${num(c)}` }, (z) => { c = +z[1].toFixed(1) + 0; change(); });
        const l = lines(fig, 312); l(46, `${L()} ${L() === 1 ? 'layer' : 'layers'} with 2 units each`, BOLD); l(70, `units: ${2 * L()}`, START); l(94, `straight pieces: ${n}`, bold('blue')); l(132, `the value ${num(c)} is taken`, START); l(154, `at ${at().length} ${at().length === 1 ? 'place' : 'places'}`, bold('yellow')); l(192, 'with one layer: at least', START); l(214, `${n} units for the same graph`, BOLD); l(238, 'the first piece needs one, too', mute);
      }
      const setup = () => { s.set(1); c = 0.5; };
      const goals = fig.goals({
        state: () => [L(), c],
        targets: [
          { goal: 'Find a function that takes a value at exactly $16$ places.', setup, check: () => at().length === 16 || `now it is $${at().length}$.`, hint: 'Each fold doubles the number of pieces.', why: 'For example, with four layers there are $16$ pieces, and each one runs through all values between $0$ and $1$. This takes only $8$ units.' },
          { goal: 'With three layers, find a value that is taken at exactly $5$ places.', setup, check: () => (L() !== 3 ? 'take three layers.' : at().length === 5 || `now it is $${at().length}$.`), hint: 'Look at the highest and the lowest value.', why: 'The value $0$ is taken at the corners below: $0,\\frac14,\\frac12,\\frac34,1$. The value $1$ is taken at $4$ places, and each value between them at $8$.' },
          { goal: 'With three layers, find a value that is taken at more than $8$ places.', setup, impossible: true, check: () => (L() !== 3 ? 'take three layers.' : `now it is $${at().length}$.`), why: 'There are $8$ straight pieces, and none of them is flat. So each piece takes a value at most once.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A wide network and its tangent model.
  tangent: {
    height: 300,
    desc: 'A network with one layer is trained to go through three points. Blue is the trained network, and yellow the model that is linear in the weights. The wider the network is, the closer the two curves are, and the less the weights move.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-1.95, 1.7]), ys: /** @type {Pt} */ ([-2.1, 2.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), WIDE = [8, 16, 64, 256, 1024], xs = span(-1.6, 1.6, 100); let y = [0.8, -0.6, 0.5], seed = 1, key = ''; let R = train(64, y, 1); const change = () => { goals.update(); draw(); }, s = slider(fig, 'ta-m', 2, (v) => `m = ${WIDE[v]}`, change), now = () => { const k = `${s.get()} ${y} ${seed}`; if (k !== key) { key = k; R = train(WIDE[s.get()], y, seed); } return R; }, far = () => { const r = now(); return Math.max(...xs.map((x) => Math.abs(r.net(x) - r.line(x)))); }; fig.press('ta-go', () => { seed = (seed % 12) + 1; change(); });
      const cut = (/** @type {(x: number) => number} */ f, /** @type {any} */ o) => { let run = /** @type {Pt[]} */ ([]); const flush = () => { if (run.length > 1) C.line(run, o); run = []; }; xs.forEach((x) => { const v = f(x); if (Math.abs(v) < 2.05) run.push([x, v]); else flush(); }); flush(); };
      function draw() {
        const r = now(); s.show(); fig.clear(); C.frame([-1, 0, 1], [-1, 0, 1]); under(C, [-1, 0, 1], -2.1); cut(r.net, pen('blue', 3)); cut(r.line, pen('yellow', 3, '7 4'));
        SPOTS.forEach((x, i) => handle(C, D, `y${i}`, `data point ${i + 1}`, [x, y[i]], { sy: 0.1, y: [-1, 1], color: 'var(--green)', say: () => `${num(x)}, ${num(y[i])}` }, (z) => { y = y.map((o, j) => (j === i ? +z[1].toFixed(1) + 0 : o)); change(); }));
        const l = lines(fig, 312); l(46, `m = ${WIDE[s.get()]} units, start ${seed}`, BOLD); l(80, 'the weights moved by', START); l(102, `${num(100 * r.moved, 1)} % of their size`, bold('blue')); l(136, 'largest distance', START); l(158, `of the curves: ${num(far(), 3)}`, bold('pink')); l(188, 'blue: the trained network', mute); l(212, 'yellow: the tangent model', mute); l(236, 'green: the data', mute);
      }
      const setup = () => { y = [0.8, -0.6, 0.5]; seed = 1; s.set(2); };
      const goals = fig.goals({
        state: () => [s.get(), y, seed],
        targets: [
          { goal: 'Do not move the data, and bring the distance of the two curves below $0.05$.', setup, check: () => (String(y) !== '0.8,-0.6,0.5' ? 'put the data back, or start the goal again.' : far() < 0.05 || `it is $${num(far(), 3)}$.`), hint: 'Make the network wide.', why: 'In a wide network each weight has to move only a little. So the network stays close to its tangent model.' },
          { goal: 'Let the weights move by more than $25\\,\\%$ of their size.', setup, check: () => now().moved > 0.25 || `they moved by $${num(100 * now().moved, 1)}\\,\\%$.`, hint: 'Take few units, and perhaps a new start.', why: 'With few units each one has much to do. Then its corner moves to a new place, and the tangent model does not know this.' },
          { goal: 'Find a network whose yellow curve misses one of the three data points.', setup, impossible: true, check: () => 'it goes through all three.', why: 'The tangent model has far more weights than data points. Here one can always solve the three linear equations exactly.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A loss with a saddle.
  valley: {
    height: 300,
    desc: 'The loss (uv − 1)² for two weights u and v. It is 0 on the two green curves. The reader chooses a start and a step size and sees the walk of gradient descent. At the origin there is a saddle.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3, 3]), ys: /** @type {Pt} */ ([-3, 3]), ...SQ }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let z = /** @type {Pt} */ ([-2, 1.5]), h = 0.05; const change = () => { goals.update(); draw(); }, a = fig.choice('va-s', () => h, (/** @type {string} */ v) => { h = +v; change(); }), go = () => descend(z, h), rest = () => { const { path: p, end: e } = go(), q = p.at(-2); return e && q && Math.hypot(e[0] - q[0], e[1] - q[1]) < 1e-4 ? e : null; }, zero = (/** @type {Pt} */ e) => Math.hypot(e[0], e[1]) < 0.01;
      const level = (/** @type {number} */ c, /** @type {any} */ o) => [1, -1].forEach((s) => { const x0 = Math.abs(c) / 3; C.line(span(Math.log(x0), Math.log(3), 60).map((v) => { const x = s * Math.exp(v); return /** @type {Pt} */ ([x, c / x]); }), o); });
      function draw() {
        a(); fig.clear(); C.frame([-2, -1, 0, 1, 2], [0]); under(C, [-2, -1, 0, 1, 2], -3); for (const c of [-3, -1, 3, 5]) level(c, pen('mute', 1, '2 4')); level(1, pen('green', 3)); const { path } = go(), e = rest(), inside = (/** @type {Pt} */ p) => Math.abs(p[0]) <= 2.95 && Math.abs(p[1]) <= 2.95; C.line([[0, -3], [0, 3]], pen('line', 1)); for (let i = 1; i < Math.min(path.length, 60) && inside(path[i]); i++) C.line([path[i - 1], path[i]], pen('blue', 2)); for (let i = 1; i < Math.min(path.length, 60) && inside(path[i]); i++) C.dot(path[i], 2.5, paint('blue')); if (e && inside(e)) { C.dot(e, 7, paint('ink')); C.dot(e, 5.5, paint('blue')); }
        handle(C, D, 'z', 'the start', z, { sx: 0.25, sy: 0.25, x: [-2.5, 2.5], y: [-2.5, 2.5], say: () => `start ${num(z[0])}, ${num(z[1])}` }, (v) => { z = [v[0] + 0, v[1] + 0]; change(); });
        const l = lines(fig, 312); l(46, `start: u = ${num(z[0])}, v = ${num(z[1])}`, bold('yellow')); l(70, `loss there: ${num((z[0] * z[1] - 1) ** 2, 3)}`, START); if (e) { l(108, `end: ${num(e[0], 2)} and ${num(e[1], 2)}`, bold('blue')); l(132, `loss there: ${num((e[0] * e[1] - 1) ** 2, 3)}`, BOLD); l(156, `steepness u^{2} + v^{2} = ${num(e[0] ** 2 + e[1] ** 2, 2)}`, START); } else { l(108, 'the walk does not come', bold('pink')); l(130, 'to rest', bold('pink')); } l(212, 'green: loss 0, uv = 1', mute); l(236, 'across: u, up: v', mute);
      }
      const setup = () => { z = [-2, 1.5]; h = 0.05; };
      const goals = fig.goals({
        state: () => [z, h],
        targets: [
          { goal: 'Find a start, but not $(0,0)$, from which the walk ends at $(0,0)$.', setup, check: () => (near(z[0], 0) && near(z[1], 0) ? 'choose another start.' : ((e) => (!e ? 'the walk does not come to rest.' : zero(e) || `it ends at $(${num(e[0], 2)},${num(e[1], 2)})$.`))(rest())), hint: 'Think of the symmetry. What happens for $v=-u$?', why: 'If $v=-u$, this stays true after each step. The walk goes to the saddle and stops there, with the loss $1$. The smallest change of the start is enough to avoid this.' },
          { goal: 'Start at $(2.5,\\,0.5)$. Choose a step size so that the walk ends at a place with $u^2+v^2\\lt4$.', setup: () => { z = [2.5, 0.5]; h = 0.05; }, check: () => (!near(z[0], 2.5) || !near(z[1], 0.5) ? 'start at $(2.5,\\,0.5)$.' : ((e) => (!e ? 'the walk does not come to rest.' : e[0] ** 2 + e[1] ** 2 < 4 || `there it is $${num(e[0] ** 2 + e[1] ** 2, 2)}$.`))(rest())), hint: 'Take larger steps.', why: 'Near $(2.5,\\,0.4)$ the valley is steep. Large steps jump from side to side there and cannot come to rest. They find a flatter place.' },
          { goal: 'Let the walk come to rest at a place that is neither on the green curves nor $(0,0)$.', setup, impossible: true, check: () => ((e) => (!e ? 'the walk does not come to rest.' : zero(e) ? 'it ends at $(0,0)$.' : 'it ends on a green curve.'))(rest()), why: 'At rest the slope must be $0$ in both directions: $(uv-1)v=0$ and $(uv-1)u=0$. So $uv=1$ or $u=v=0$. This loss has no bad valleys, although it is not convex.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The error on new data as a function of the number of features.
  peak: {
    height: 300,
    desc: 'The mean error on new data of a least squares fit with 20 examples, as a function of the number p of features. The error first may fall, grows very large near p = 20, and falls again for larger p.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-9, 63]), ys: /** @type {Pt} */ ([-1.35, 4.4]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = /** @type {'same' | 'first'} */ ('first'), o = 0.5, p = 14; const change = () => { goals.update(); draw(); }, a = fig.choice('pe-k', () => k, (/** @type {'same' | 'first'} */ v) => { k = v; change(); }), b = fig.choice('pe-o', () => o, (/** @type {string} */ v) => { o = +v; change(); }), E = (/** @type {number} */ q) => risk(q, k, o), up = (/** @type {number} */ v) => 2 * Math.log10(v) + 1, left = Array.from({ length: 19 }, (_, i) => i), right = Array.from({ length: 39 }, (_, i) => i + 22), best = () => Math.min(...left.map(E)), fine = () => E(p) < Infinity;
      function draw() {
        a(); b(); fig.clear(); C.frame([0, 20, 40, 60], []); under(C, [0, 20, 40, 60], -1.35); for (const v of [0.1, 1, 10]) C.text([0, up(v)], num(v), small, -14, 5); C.line([[20, -1.35], [20, 4.3]], pen('pink', 2, '5 4')); for (const q of [left, right]) C.line(q.map((x) => /** @type {Pt} */ ([x, up(E(x))])), pen('blue', 3)); if (fine()) C.line([[p, -1.35], [p, up(E(p))]], pen('yellow', 1.5, '4 4'));
        handle(C, D, 'p', 'the number p of features', [p, fine() ? up(E(p)) : 3.9], { x: [0, 60], say: () => `p = ${p}` }, (z) => { p = z[0]; change(); });
        const l = lines(fig, 312); l(46, `p = ${p} features, 20 examples`, bold('yellow')); l(80, 'error on the examples:', START); l(102, p >= 20 ? '0, all are hit exactly' : num(inner(p, k, o), 3), BOLD); l(136, 'error on new data:', START); l(158, fine() ? num(E(p), 3) : 'too large for a mean', bold('blue')); l(192, `best for p < 19: ${num(best(), 3)}`, START); l(236, 'pink: as many as examples', mute);
      }
      const setup = () => { k = 'first'; o = 0.5; p = 14; };
      const goals = fig.goals({
        state: () => [k, o, p],
        targets: [
          { goal: 'Do not change the buttons, and find the number of features with the smallest error on new data.', setup, check: () => (k !== 'first' || o !== 0.5 ? 'put the buttons back, or start the goal again.' : E(p) <= Math.min(best(), ...right.map(E)) + 1e-9 || 'another $p$ is better.'), hint: 'Go to the left.', why: 'With $6$ features the fit has the most important ones, and it still has enough examples for each. This is the classical answer: not too few and not too many.' },
          { goal: 'Find a case with more features than examples whose error on new data is smaller than for each $p\\lt19$.', setup, check: () => (p <= 20 ? 'take $p\\gt20$.' : E(p) < best() || `the error is $${fine() ? num(E(p), 3) : '\\infty'}$, and the best one for $p\\lt19$ is $${num(best(), 3)}$.`), hint: 'Let all features be equally important, and take all of them.', why: 'If the signal is spread over all features, one loses much by leaving some of them out. With $60$ features many fits hit all examples, and the shortest one among them is not wild.' },
          { goal: 'Take more features than examples so that the error on the examples is not $0$.', setup, impossible: true, check: () => (p <= 20 ? 'take $p\\gt20$.' : 'it is $0$.'), why: 'There are $20$ equations and more than $20$ unknown numbers. For random features one can always solve them. So the error on the examples says nothing about new data.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which of the many solutions?
  least: {
    height: 300,
    desc: 'All points of the green line solve u + 2v = 5. Gradient descent starts at a point that the reader chooses and walks straight to the line, at a right angle. The shortest solution is the point of the line that is nearest to the origin.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-2.2, 6.2]), ys: /** @type {Pt} */ ([-3.4, 5]), ...SQ }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let z = /** @type {Pt} */ ([-1, 0]); const change = () => { goals.update(); draw(); }, e = () => nearest(z), miss = () => (z[0] + 2 * z[1] - 5) ** 2;
      function draw() {
        fig.clear(); C.frame([0, 2, 4, 6], [-2, 0, 2, 4]); under(C, [0, 2, 4, 6], -3.4); C.line([[0, -3.4], [0, 5]], pen('line', 1.5)); C.line([[-2.2, 3.6], [6.2, -0.6]], pen('green', 3)); C.plane.path(Array.from({ length: 73 }, (_, i) => /** @type {Pt} */ ([Math.sqrt(5) * Math.cos((i * Math.PI) / 36), Math.sqrt(5) * Math.sin((i * Math.PI) / 36)])).map(C.at), { close: 1, fill: 'none', ...pen('mute', 1.5, '4 4') }); C.dot([1, 2], 5, paint('green')); const w = e(), at = (/** @type {number} */ i) => /** @type {Pt} */ ([w[0] + (z[0] - w[0]) * 0.6 ** i, w[1] + (z[1] - w[1]) * 0.6 ** i]); C.line([z, w], pen('blue', 2)); for (let i = 1; i < 12; i++) C.dot(at(i), 3, paint('blue')); C.dot(w, 7, paint('ink')); C.dot(w, 5.5, paint('blue'));
        handle(C, D, 'z', 'the start', z, { sx: 0.5, sy: 0.5, x: [-1.5, 5.5], y: [-2.5, 4.5], say: () => `start ${num(z[0])}, ${num(z[1])}` }, (v) => { z = [v[0] + 0, v[1] + 0]; change(); });
        const l = lines(fig, 312); l(46, `start: ${num(z[0])} and ${num(z[1])}`, bold('yellow')); l(70, `loss there: ${num(miss(), 2)}`, START); l(108, `end: ${num(w[0], 2)} and ${num(w[1], 2)}`, bold('blue')); l(132, 'loss there: 0', START); l(156, `length of the end: ${num(Math.hypot(w[0], w[1]), 3)}`, BOLD); l(188, 'green line: all solutions', mute); l(212, 'green dot: the shortest one', mute); l(236, 'across: u, up: v', mute);
      }
      const setup = () => { z = [-1, 0]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a start that is neither $(0,0)$ nor on the line, from which the walk ends at the shortest solution.', setup, check: () => (near(z[0], 0) && near(z[1], 0) ? 'choose another start.' : near(miss(), 0) ? 'this start is already on the line.' : near(e()[0], 1) || `it ends at $(${num(e()[0], 2)},\\,${num(e()[1], 2)})$.`), hint: 'The walk always has the direction $(1,2)$.', why: 'Each start on the line through $(0,0)$ and $(1,2)$ works, for example $(2,4)$. The start $(0,0)$ is only the simplest one.' },
          { goal: 'Let the walk end at the solution $(5,0)$, but do not start on the line.', setup, check: () => (near(miss(), 0) ? 'this start is on the line.' : near(e()[0], 5) || `it ends at $(${num(e()[0], 2)},\\,${num(e()[1], 2)})$.`), hint: 'Go back from $(5,0)$ in the direction $(-1,-2)$.', why: 'So gradient descent can end at each solution. The start decides which one.' },
          { goal: 'Let the walk end at a solution that is not the nearest one to the start.', setup, impossible: true, check: () => 'it ends at the nearest solution.', why: 'Each step has the direction $(1,2)$ or $(-1,-2)$, at a right angle to the line. So the walk ends at the foot of the perpendicular, and this is the nearest point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
