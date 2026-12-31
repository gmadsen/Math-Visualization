// ABOUTME: The figures of the high-dimensional geometry page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/highdim-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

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

/** The normal distribution function. @param {number} x */
export function below(x) { if (Math.abs(x) > 7) return x > 0 ? 1 : 0; let s = 0, t = x; for (let k = 1; Math.abs(t) > 1e-17 && k < 200; k++) { s += t; t *= (x * x) / (2 * k + 1); } return 0.5 + (Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)) * s; }
/** Random numbers in [0, 1), always the same for one seed. @param {number} seed */
export function dice(seed) { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const normal = (/** @type {() => number} */ r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** The volume of the ball of radius r in dimension n. @param {number} n @param {number} r */
export const ball = (n, r) => { let v = n % 2 ? 2 * r : 1; for (let k = n % 2 ? 3 : 2; k <= n; k += 2) v *= (2 * Math.PI * r * r) / k; return v; };
export const SIZES = [1, 2, 3, 5, 10, 20, 50, 100, 200];
/** The density of |X|/√n for n independent normal coordinates, not yet divided by its integral, with largest value near 1. @param {number} n @param {number} r */
const chi = (n, r) => (r <= 0 ? (n === 1 ? Math.exp(0.5) : 0) : Math.exp((n - 1) * Math.log(r) - (n * (r * r - 1)) / 2));
/** The share of the ball, or of the normal distribution, inside the radius r (for the normal one in units of √n). @param {string} k @param {number} n @param {number} r */
export function inside(k, n, r) { if (k === 'ball') return Math.min(1, r) ** n; let a = 0, b = 0; const N = 3000, h = 5 / N; for (let i = 0; i < N; i++) { const x = (i + 0.5) * h, v = chi(n, x); b += v; if (x < r) a += v; } return a / b; }
export const DIMS = [3, 10, 30, 100, 300, 1000];
/** The share of the unit sphere in R^n with |x₁| ≤ t. @param {number} n @param {number} t */
export function strip(n, t) { const N = 4000, f = (/** @type {number} */ a) => Math.cos(a) ** (n - 2), I = (/** @type {number} */ b) => { let s = 0; for (let i = 0; i < N; i++) s += f(((i + 0.5) * b) / N); return (s * b) / N; }, top = Math.min(Math.PI / 2, 12 / Math.sqrt(n)); return Math.min(1, I(Math.min(top, Math.asin(Math.min(1, t)))) / I(top)); }
/** A random plane section of the cube [−1, 1]^n: 360 radii from the centre. @param {number} n @param {number} seed */
export function slice(n, seed) { const r = dice(seed * 1000 + n), u = Array.from({ length: n }, () => normal(r)), v = Array.from({ length: n }, () => normal(r)), dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.reduce((s, x, i) => s + x * b[i], 0), lu = Math.sqrt(dot(u, u)), a = u.map((x) => x / lu), c = dot(a, v), w = v.map((x, i) => x - c * a[i]), lw = Math.sqrt(dot(w, w)), b = w.map((x) => x / lw); return Array.from({ length: 360 }, (_, i) => { const p = Math.cos((i * Math.PI) / 180), q = Math.sin((i * Math.PI) / 180); let m = 0; for (let j = 0; j < n; j++) m = Math.max(m, Math.abs(p * a[j] + q * b[j])); return 1 / m; }); }
/** All distances of N points with equal distances 1 after a random projection to k dimensions. @param {number} N @param {number} k @param {number} seed */
export function squash(N, k, seed) { const r = dice(seed * 100000 + N * 1000 + k), P = Array.from({ length: N }, () => Float64Array.from({ length: k }, () => normal(r))), out = []; for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { let s = 0; for (let l = 0; l < k; l++) s += (P[i][l] - P[j][l]) ** 2; out.push(Math.sqrt(s / (2 * k))); } return out; }
export const RULES = { sum: { name: 'the sum', at: (/** @type {number} */ n) => n / 2 }, length: { name: 'the length', at: (/** @type {number} */ n) => Math.sqrt(n / 3) }, max: { name: 'the largest number', at: (/** @type {number} */ n) => n / (n + 1) } };
/** The values of the three functions for 1000 samples of n independent numbers, uniform in [0, 1]. @param {number} n @param {number} seed */
export function samples(n, seed) { const r = dice(seed * 10000 + n); /** @type {Record<string, number[]>} */ const out = { sum: [], length: [], max: [] }; for (let j = 0; j < 1000; j++) { let s = 0, q = 0, m = 0; for (let i = 0; i < n; i++) { const x = r(); s += x; q += x * x; m = Math.max(m, x); } out.sum.push(s); out.length.push(Math.sqrt(q)); out.max.push(m); } return out; }
export const spread = (/** @type {number[]} */ v) => { const m = v.reduce((s, x) => s + x, 0) / v.length; return { m, s: Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length) }; };
const R0 = Math.sqrt(2 * Math.log(2)), Q0 = 0.6744898;
/** Sets of the plane with the normal measure ½, and the measure of all points at most t away from them. */
export const SETS = { half: { name: 'half-plane', of: (/** @type {number} */ t) => below(t) }, disc: { name: 'disc', of: (/** @type {number} */ t) => 1 - Math.exp(-((R0 + t) ** 2) / 2) }, strip: { name: 'strip', of: (/** @type {number} */ t) => 2 * below(Q0 + t) - 1 }, out: { name: 'outside of a disc', of: (/** @type {number} */ t) => (t >= R0 ? 1 : Math.exp(-((R0 - t) ** 2) / 2)) } };
/** The distances from a random point of the cube [0, 1]^n to 200 others. @param {number} n @param {number} seed */
export function distances(n, seed) { const r = dice(seed * 5000 + n), p = Array.from({ length: n }, () => r()); return Array.from({ length: 200 }, () => { let s = 0; for (let i = 0; i < n; i++) s += (r() - p[i]) ** 2; return Math.sqrt(s); }); }

const D3 = { w: 250, h: 240 };
/** Bars for the shares of the values in steps of one twentieth of the width. @param {any} C @param {number[]} v @param {Pt} xs @param {number} n @param {string} fill @param {number} top the height of a bar that holds all values */
function bars(C, v, [a, b], n, fill, top) { const c = Array(n).fill(0); for (const x of v) { const i = Math.floor(((x - a) / (b - a)) * n); if (i >= 0 && i < n) c[i]++; } c.forEach((k, i) => { if (k) C.plane.path(corners(a + ((b - a) * (i + 0.08)) / n, 0, (0.84 * (b - a)) / n, (top * k) / v.length).map(C.at), { close: 1, stroke: 'none', fill }); }); }
const round = (/** @type {Pt} */ c, /** @type {number} */ r, n = 72) => Array.from({ length: n }, (_, i) => /** @type {Pt} */ ([c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n)]));
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // A cube with balls in its corners.
  corner: {
    height: 300,
    desc: 'A cube with side 1 in dimension n, drawn for n = 2: one ball of radius a quarter in each corner, and the small ball in the middle that touches them. Its radius (√n − 1)/4 grows with n. For n = 9 it touches the sides of the cube, and for n above 9 it reaches out of the cube.',
    draw(fig) {
      const C = chart(fig, 150, 137, 240, 240, [-0.1, 1.1], [-0.1, 1.1]); const change = () => { goals.update(); draw(); }, s = slider(fig, 'co-n', 2, (v) => `n = ${v}`, change), n = () => s.get(), R = () => (Math.sqrt(n()) - 1) / 4, V = () => ball(n(), 0.5);
      function draw() {
        s.show(); fig.clear(); C.frame([], []); C.plane.path(corners(0, 0, 1, 1).map(C.at), { close: 1, fill: 'none', ...pen('mute', 2) }); for (const x of [0.25, 0.75]) for (const y of [0.25, 0.75]) C.plane.path(round([x, y], 0.25).map(C.at), { close: 1, fill: wash('blue', 25), ...pen('blue', 2) }); C.plane.path(round([0.5, 0.5], 0.5).map(C.at), { close: 1, fill: 'none', ...pen('green', 1.5, '5 4') }); if (R() > 0.02) C.plane.path(round([0.5, 0.5], R()).map(C.at), { close: 1, fill: wash('yellow', 30), ...pen('yellow', 2.5) });
        const l = lines(fig, 312), v = V(); l(46, `${2 ** n()} balls in the corners`, bold('blue')); l(70, 'their radius: 0.25', START); l(104, 'radius of the ball in the middle', START); l(126, `(√n − 1)/4 = ${num(R(), 3)}`, bold('yellow')); l(160, `middle to corner: ${num(Math.sqrt(n()) / 2, 3)}`, START); l(194, 'share of the green ball:', START); l(216, v > 1e-4 ? `${num(100 * v, 2)} %` : 'less than 0.01 %', bold('green')); l(240, 'drawn for n = 2, radii as for n', mute);
      }
      const setup = () => { s.set(2); };
      const goals = fig.goals({
        state: () => [n()],
        targets: [
          { goal: 'The green ball touches all sides of the cube. Find the smallest $n$ for which it has less than $1\\,\\%$ of the volume.', setup, check: () => (V() >= 0.01 ? `it has $${num(100 * V(), 2)}\\,\\%$.` : n() === 9 || 'this happens already for a smaller $n$.'), hint: 'In the plane it has $\\frac\\pi4$ of the area.', why: 'For $n=9$ the ball has only $0.64\\,\\%$ of the cube. Almost everything lies in the corners.' },
          { goal: 'Make the yellow ball in the middle so large that it reaches out of the cube.', setup, check: () => R() > 0.5 + 1e-9 || (near(R(), 0.5) ? 'it only touches the sides.' : `its radius is $${num(R(), 3)}$, and it needs more than $0.5$.`), hint: 'When is $\\frac{\\sqrt n-1}4$ larger than $\\frac12$?', why: 'From $n=10$ on it reaches out, although it lies between the balls in the corners. The corners are far away: at the distance $\\frac{\\sqrt n}2$.' },
          { goal: 'Make the yellow ball contain a corner of the cube.', setup, impossible: true, check: () => `the corner has the distance $${num(Math.sqrt(n()) / 2, 3)}$, and the radius is $${num(R(), 3)}$.`, why: 'We have $\\frac{\\sqrt n-1}4\\lt\\frac{\\sqrt n}2$ for each $n$. The ball in the corner lies between.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where is the volume?
  shell: {
    height: 300,
    desc: 'The density of the distance from the centre for a random point of a ball of radius 1, or of the length of a normal vector divided by √n. In high dimensions the volume of the ball lies close to its surface, and a normal vector almost always has a length close to √n.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.05, 1.65]), ys: /** @type {Pt} */ ([-0.05, 1.08]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 'ball', r = 0.5; const change = () => { goals.update(); draw(); }, a = fig.choice('sh-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'sh-n', 1, (v) => `n = ${SIZES[v]}`, change), n = () => SIZES[s.get()], S = () => inside(k, n(), r);
      function draw() {
        a(); s.show(); fig.clear(); C.frame([0, 0.5, 1, 1.5], [0]); under(C, [0, 0.5, 1, 1.5], -0.05); const f = k === 'ball' ? (/** @type {number} */ x) => x ** (n() - 1) : (/** @type {number} */ x) => chi(n(), x), end = k === 'ball' ? 1 : 1.65, area = span(0, Math.min(r, end), 200).map((x) => /** @type {Pt} */ ([x, f(x)])), peak = k === 'ball' ? 1 : Math.max(...span(0, 1.65, 330).map(f)), scale = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], z[1] / Math.max(1, peak)]);
        if (area.length > 1 && r > 0) C.plane.path([[0, 0], ...area.map(scale), [Math.min(r, end), 0]].map((z) => C.at(/** @type {Pt} */ (z))), { close: 1, stroke: 'none', fill: wash('blue', 40) }); C.line([...span(0, end, 400).map((x) => scale([x, f(x)])), ...(k === 'ball' ? [/** @type {Pt} */ ([1, 0])] : [])], pen('blue', 3));
        handle(C, D, 'r', 'the radius r', [r, 0], { sx: 0.005, x: [0, 1.6], say: () => `radius ${num(r, 3)}` }, (z) => { r = +z[0].toFixed(3) + 0; change(); });
        const l = lines(fig, 312); l(46, k === 'ball' ? `ball in dimension ${n()}` : `${n()} normal coordinate${n() === 1 ? '' : 's'}`, BOLD); l(80, `radius r = ${num(r, 3)}${k === 'ball' ? '' : ' · √n'}`, bold('yellow')); l(114, `share inside r: ${num(S(), 4)}`, bold('blue')); l(138, `share outside r: ${num(1 - S(), 4)}`, START); l(236, k === 'ball' ? 'across: distance from the centre' : 'across: length divided by √n', mute);
      }
      const setup = () => { k = 'ball'; r = 0.5; s.set(1); };
      const goals = fig.goals({
        state: () => [k, r, s.get()],
        targets: [
          { goal: 'For the ball in dimension $20$, find a radius with about half of the volume inside (between $0.45$ and $0.55$).', setup, check: () => (k !== 'ball' || n() !== 20 ? 'take the ball in dimension $20$.' : Math.abs(S() - 0.5) <= 0.05 || `the share is $${num(S(), 3)}$.`), hint: 'Move the point much farther than half of the way.', why: 'The share is $r^{20}$, and $r=2^{-1/20}\\approx0.966$. So half of the volume lies in a shell that has only $3.4\\,\\%$ of the radius.' },
          { goal: 'Now take normal coordinates. Set $r=0.9$, and find an $n$ such that less than $3\\,\\%$ lie inside. (At $r=1.1$ it is then more than $97\\,\\%$.)', setup, check: () => (k !== 'normal' ? 'take normal coordinates.' : r < 0.9 - 1e-9 || r > 0.9 + 1e-9 ? 'set $r=0.9$.' : S() < 0.03 || `the share is $${num(S(), 3)}$.`), hint: 'Take many coordinates.', why: 'For $n=200$ the length of the vector is almost always between $0.9\\sqrt n$ and $1.1\\sqrt n$. The density is largest at $0$, but there is almost no space around this point.' },
          { goal: 'For a ball, find an $n$ such that more than half of the volume lies inside the radius $0.5$.', setup, impossible: true, check: () => (k !== 'ball' ? 'take the ball.' : !near(r, 0.5) ? 'set $r=0.5$.' : `the share is $${num(S(), 4)}$.`), why: 'The share is $2^{-n}$. This is $\\frac12$ for $n=1$, and less for each larger $n$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A strip around the equator.
  strip: {
    height: 300,
    desc: 'The density of the first coordinate of a random point of the unit sphere in dimension n. For n = 3 all values are equally probable. For large n almost all points lie close to 0, so close to the equator, whatever direction we call the first one.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-1.05, 1.05]), ys: /** @type {Pt} */ ([-0.05, 1.12]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let t = 0.3; const change = () => { goals.update(); draw(); }, s = slider(fig, 'st-n', 0, (v) => `n = ${DIMS[v]}`, change), n = () => DIMS[s.get()], S = () => strip(n(), t), B = () => 2 * Math.exp((-n() * t * t) / 2);
      function draw() {
        s.show(); fig.clear(); C.frame([-1, -0.5, 0, 0.5, 1], [0]); under(C, [-1, -0.5, 0, 0.5, 1], -0.05); const f = (/** @type {number} */ x) => Math.max(0, 1 - x * x) ** ((n() - 3) / 2); if (t > 0) C.plane.path([[-t, 0], ...span(-t, t, 200).map((x) => [x, f(x)]), [t, 0]].map((z) => C.at(/** @type {Pt} */ (z))), { close: 1, stroke: 'none', fill: wash('blue', 40) }); C.line([[-1, 0], ...span(-1, 1, 800).map((x) => /** @type {Pt} */ ([x, f(x)])), [1, 0]], pen('blue', 3));
        handle(C, D, 't', 'the half width t', [t, 0], { sx: 0.01, x: [0, 1], say: () => `half width ${num(t)}` }, (z) => { t = +z[0].toFixed(2) + 0; change(); });
        const l = lines(fig, 312), o = 1 - S(); l(46, `sphere in dimension ${n()}`, BOLD); l(80, `strip: |x_1| ≤ ${num(t)}`, bold('yellow')); l(114, `share in the strip: ${num(S(), 4)}`, bold('blue')); l(148, `share outside: ${o < 1e-4 ? 'less than 0.0001' : num(o, 4)}`, START); l(172, `bound 2e^{−nt²/2}: ${B() < 1e-4 ? 'less than 0.0001' : num(B(), 4)}`, START); l(236, 'across: the first coordinate', mute);
      }
      const setup = () => { t = 0.3; s.set(0); };
      const goals = fig.goals({
        state: () => [t, s.get()],
        targets: [
          { goal: 'For the ordinary sphere ($n=3$), find a strip with exactly half of the points.', setup, check: () => (n() !== 3 ? 'take $n=3$.' : near(t, 0.5) || `the share is $${num(S(), 3)}$.`), hint: 'For $n=3$ the density is constant.', why: 'Archimedes knew this: on the ordinary sphere the area between two parallel planes depends only on their distance. So half of the width has half of the area.' },
          { goal: 'Put more than $99\\,\\%$ of the points into the strip $|x_1|\\le0.1$.', setup, check: () => (t > 0.1 + 1e-9 ? 'make the strip narrower.' : S() > 0.99 || `the share is $${num(S(), 4)}$.`), hint: 'Which other number can you change?', why: 'For $n=1000$ the first coordinate has a standard deviation of about $0.032$. And this is true for each direction, not only for the first.' },
          { goal: 'Make the share outside larger than the bound $2e^{-nt^2/2}$.', setup, impossible: true, check: () => `the share outside is $${num(1 - S(), 4)}$, and the bound is $${num(B(), 4)}$.`, why: 'We prove below that the bound holds for each $n$ and each $t$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A plane section of a cube.
  slice: {
    height: 300,
    desc: 'The section of the cube [−1, 1]^n by a random plane through its centre, drawn so that it just fits into the outer circle. For n = 3 it is a parallelogram or a hexagon. For large n it is a polygon with many sides, and it slowly becomes rounder.',
    draw(fig) {
      const C = chart(fig, 150, 137, 240, 240, [-1.12, 1.12], [-1.12, 1.12]); let n = 3, seed = 1, key = '', P = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, a = fig.choice('sl-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }); fig.press('sl-go', () => { seed = (seed % 60) + 1; change(); }); const now = () => { const s = `${n} ${seed}`; if (s !== key) { key = s; P = slice(n, seed); } return P; }, Q = () => Math.max(...now()) / Math.min(...now());
      function draw() {
        a(); fig.clear(); C.frame([], []); const p = now(), M = Math.max(...p), z = p.map((r, i) => /** @type {Pt} */ ([(r / M) * Math.cos((i * Math.PI) / 180), (r / M) * Math.sin((i * Math.PI) / 180)])); C.plane.path(z.map(C.at), { close: 1, fill: wash('yellow', 25), ...pen('yellow', 2.5) }); for (const r of [1, 1 / Q()]) C.plane.path(round([0, 0], r).map(C.at), { close: 1, fill: 'none', ...pen(r === 1 ? 'blue' : 'green', 1.5, '5 4') });
        const l = lines(fig, 312); l(46, `cube in dimension ${n}`, BOLD); l(86, 'outer circle : inner circle', START); l(110, num(Q(), 3), bold('yellow')); l(150, 'blue: smallest circle around it', bold('blue')); l(174, 'green: largest circle in it', bold('green')); l(236, 'a plane through the centre', mute);
      }
      const setup = () => { n = 3; seed = 1; };
      const goals = fig.goals({
        state: () => [n, seed],
        targets: [
          { goal: 'Find a section with a quotient of the two radii below $1.3$.', setup, check: () => Q() < 1.3 || `the quotient is $${num(Q(), 3)}$.`, hint: 'Take a high dimension and some new planes.', why: 'Nobody has told the plane to look for a round section. In dimension $1000$ almost every second plane does it.' },
          { goal: 'Find a section of the ordinary cube ($n=3$) with a quotient of $1.6$ or more.', setup, check: () => (n !== 3 ? 'take $n=3$.' : Q() >= 1.6 || `the quotient is $${num(Q(), 3)}$.`), hint: 'Take new planes. A plane near a long diagonal gives a long section.', why: 'The largest possible value for $n=3$ is $\\sqrt3$: no point of the cube is farther away than a corner, and no point of the surface is nearer than $1$.' },
          { goal: 'Find a section of the ordinary cube ($n=3$) with a quotient below $1.15$.', setup, impossible: true, check: () => (n !== 3 ? 'take $n=3$.' : `the quotient is $${num(Q(), 3)}$.`), why: 'The section has at most six sides, one for each side of the cube. For a polygon with six sides the quotient is at least $\\frac1{\\cos30^\\circ}\\approx1.155$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points with equal distances, projected.
  squash: {
    height: 300,
    desc: 'N points whose distances are all 1, projected by a random linear map to k dimensions. The bars show the new distances. For large k all of them stay close to 1, and the k that is needed grows only slowly with N.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.1, 2.1], [0, 1.05]); let N = 10, seed = 1, key = '', V = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, a = fig.choice('sq-n', () => N, (/** @type {string} */ v) => { N = +v; change(); }), KS = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500], s = slider(fig, 'sq-k', 1, (v) => `k = ${KS[v]}`, change), k = () => KS[s.get()]; fig.press('sq-go', () => { seed = (seed % 40) + 1; change(); }); const now = () => { const t = [N, k(), seed].join(); if (t !== key) { key = t; V = squash(N, k(), seed); } return V; }, lo = () => Math.min(...now()), hi = () => Math.max(...now());
      function draw() {
        a(); s.show(); fig.clear(); C.frame([0, 0.5, 1, 1.5, 2], []); under(C, [0, 0.5, 1, 1.5, 2], 0); bars(C, now().map((x) => Math.min(x, 1.99)), [0, 2], 40, paint('blue'), 1); C.line([[1, 0], [1, 1.05]], pen('mute', 1.5, '5 4')); for (const x of [lo(), Math.min(hi(), 2)]) C.line([[x, 0], [x, 0.5]], pen('yellow', 2.5));
        const l = lines(fig, 312); l(46, `${N} points in ${k()} ${k() > 1 ? 'dimensions' : 'dimension'}`, BOLD); l(70, `${(N * (N - 1)) / 2} distances`, START); l(110, `smallest: ${num(lo(), 3)}`, bold('yellow')); l(134, `largest: ${num(hi(), 3)}`, bold('yellow')); l(174, 'before: all distances are 1', START); l(212, hi() > 2 ? 'values above 2 are drawn at 2' : 'bars: share of the distances', mute); l(236, 'across: the new distance', mute);
      }
      const setup = () => { N = 10; seed = 1; s.set(1); }, ok = (/** @type {number} */ e) => lo() >= 1 - e - 1e-9 && hi() <= 1 + e + 1e-9, said = () => `the distances lie between $${num(lo(), 3)}$ and $${num(hi(), 3)}$.`;
      const goals = fig.goals({
        state: () => [N, s.get(), seed],
        targets: [
          { goal: 'Take $100$ points and keep all $4950$ distances between $0.8$ and $1.2$.', setup, check: () => (N !== 100 ? 'take $100$ points.' : ok(0.2) || said()), hint: 'Which $k$ is large enough?', why: 'The map does not know the points at all. It is chosen by chance, and still it keeps all distances.' },
          { goal: 'Take $10$ points and keep all distances between $0.8$ and $1.2$ with $k\\le100$.', setup, check: () => (N !== 10 ? 'take $10$ points.' : k() > 100 ? 'take $k\\le100$.' : ok(0.2) || said()), hint: 'If it does not work at once, take a new map.', why: 'Ten times fewer points do not need ten times fewer dimensions. The number $k$ grows only like the logarithm of the number of points.' },
          { goal: 'Take $10$ points and $k=2$, and keep all distances between $0.9$ and $1.1$.', setup, impossible: true, check: () => (N !== 10 ? 'take $10$ points.' : k() !== 2 ? 'take $k=2$.' : said()), why: 'Seen from one point, two others would have an angle of more than $48^\\circ$ between them. So there is room for at most seven others in the plane, and we need nine.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three functions of many random numbers.
  steady: {
    height: 300,
    desc: 'A function of n independent random numbers between 0 and 1, computed for 1000 samples. The bars show how far the values lie from their mean. For the sum they spread more and more. For the length of the vector the spread stays the same for each n.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-3.15, 3.15], [0, 1.05]); let f = 'sum', n = 10, seed = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('sd-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), b = fig.choice('sd-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }); fig.press('sd-go', () => { seed = (seed % 40) + 1; change(); });
      /** @type {Map<string, Record<string, number[]>>} */ const kept = new Map(), V = () => { const k = `${n} ${seed}`; let v = kept.get(k); if (!v) kept.set(k, (v = samples(n, seed))); return v[f]; }, S = () => spread(V()), name = () => /** @type {any} */ (RULES)[f].name;
      function draw() {
        a(); b(); fig.clear(); C.frame([-3, -2, -1, 0, 1, 2, 3], []); under(C, [-3, -2, -1, 0, 1, 2, 3], 0); const { m, s } = S(), far = V().filter((x) => Math.abs(x - m) > 3).length; bars(C, V().map((x) => x - m), [-3, 3], 24, paint('blue'), 1);
        const l = lines(fig, 312); l(46, `${name()} of ${n} numbers`, BOLD); l(86, `mean: ${num(m, 2)}`, START); l(110, `standard deviation: ${num(s, 3)}`, bold('blue')); if (far) { l(150, `${far} of 1000 values ${far === 1 ? 'lies' : 'lie'}`, START); l(172, 'outside of the picture', START); } l(236, 'across: distance from the mean', mute);
      }
      const setup = () => { f = 'sum'; n = 10; seed = 1; };
      const goals = fig.goals({
        state: () => [f, n, seed],
        targets: [
          { goal: 'Find a function and an $n$ with a standard deviation larger than $5$.', setup, check: () => S().s > 5 || `it is $${num(S().s, 3)}$.`, hint: 'Which function adds up all the chances?', why: 'The variance of the sum is $\\frac n{12}$, so the standard deviation grows like $\\sqrt n$.' },
          { goal: 'Find a function and an $n$ with a mean larger than $15$ and a standard deviation smaller than $0.3$.', setup, check: () => (S().m <= 15 ? `the mean is $${num(S().m, 2)}$.` : S().s < 0.3 || `the standard deviation is $${num(S().s, 3)}$.`), hint: 'Look at the length for different $n$.', why: 'The length of the vector is about $\\sqrt{n/3}$. Its standard deviation stays near $0.26$, for $1000$ numbers as for $10$.' },
          { goal: 'Take the length, and find an $n$ with a standard deviation larger than $1$.', setup, impossible: true, check: () => (f !== 'length' ? 'take the length.' : `it is $${num(S().s, 3)}$.`), why: 'If one number moves, the length changes only a little, and by less if the vector is long. By the theorem of Talagrand below the spread has a bound that does not depend on $n$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sets with half of the measure that grow.
  grow: {
    height: 300,
    desc: 'A set in the plane with half of the normal measure (dark) and all points at a distance of at most t from it (light). Of all such sets the half-plane grows most slowly: after the growth it has the smallest measure.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3, 3]), ys: /** @type {Pt} */ ([-3, 3]), w: 240, h: 240 }, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys); let k = 'half', t = 0.5; const change = () => { goals.update(); draw(); }, a = fig.choice('gr-k', () => k, (/** @type {string} */ v) => { k = v; t = Math.min(t, most()); change(); }), most = () => (k === 'out' ? 1.15 : k === 'disc' ? 1.7 : 2), M = (j = k) => /** @type {any} */ (SETS)[j].of(t), edge = () => (k === 'half' ? t : k === 'disc' ? R0 + t : k === 'strip' ? Q0 + t : R0 - t);
      const shape = (/** @type {number} */ e, /** @type {number} */ w) => { const fill = wash('blue', w), box = (/** @type {number} */ x0, /** @type {number} */ x1) => C.plane.path([[x0, -3], [x1, -3], [x1, 3], [x0, 3]].map((z) => C.at(/** @type {Pt} */ (z))), { close: 1, stroke: 'none', fill }); if (k === 'half') box(-3, e); else if (k === 'strip') box(-e, e); else if (k === 'disc') C.plane.path(round([0, 0], e).map(C.at), { close: 1, stroke: 'none', fill }); else { const o = round([0, 0], e, 144); C.plane.path([...corners(-3, -3, 6, 6), [-3, -3], ...o, o[0], [-3, -3]].map((z) => C.at(/** @type {Pt} */ (z))), { close: 1, stroke: 'none', fill, 'fill-rule': 'evenodd' }); } };
      function draw() {
        a(); fig.clear(); C.frame([], []); shape(edge(), 25); const e0 = edge() + (k === 'out' ? t : -t); shape(e0, 40); const rim = (/** @type {number} */ e, /** @type {any} */ s) => { if (k === 'half') C.line([[e, -3], [e, 3]], s); else if (k === 'strip') for (const q of [-e, e]) C.line([[q, -3], [q, 3]], s); else if (e > 0) C.plane.path(round([0, 0], e).map(C.at), { close: 1, fill: 'none', ...s }); }; rim(e0, pen('blue', 2.5)); rim(edge(), pen('yellow', 2.5)); C.dot([0, 0], 3, paint('ink'));
        handle(C, D, 't', 'the edge of the set after the growth', [edge(), 0], { sx: 0.05, x: [-9, 9], say: () => `distance ${num(t)}` }, (z) => { t = Math.max(0, Math.min(most(), Math.round((k === 'out' ? R0 - z[0] : z[0] - (edge() - t)) / 0.05) * 0.05)); t = +t.toFixed(2); change(); });
        const l = lines(fig, 312); l(46, `${/** @type {any} */ (SETS)[k].name}, measure 1/2`, bold('blue')); l(80, `distance t = ${num(t)}`, bold('yellow')); l(114, `measure after the growth: ${num(M(), 4)}`, bold('yellow')); l(148, `half-plane: ${num(M('half'), 4)}`, START); l(182, `bound 1 − ½e^{−t²/2}: ${num(1 - Math.exp((-t * t) / 2) / 2, 4)}`, START); l(236, 'the dot is the point 0', mute);
      }
      const setup = () => { k = 'half'; t = 0.5; };
      const goals = fig.goals({
        state: () => [k, t],
        targets: [
          { goal: 'Take the half-plane, and bring the measure above $0.95$.', setup, check: () => (k !== 'half' ? 'take the half-plane.' : M() > 0.95 || `it is $${num(M(), 4)}$.`), hint: 'Drag the yellow point to the right.', why: 'A distance of $1.65$ is enough. In dimension $1000$ the picture would be the same: only the direction across the edge matters.' },
          { goal: 'Reach a measure above $0.95$ with $t\\le1.3$.', setup, check: () => (t > 1.3 + 1e-9 ? 'take $t\\le1.3$.' : M() > 0.95 || `it is $${num(M(), 4)}$.`), hint: 'Try the other sets.', why: 'The disc has a round edge and grows to all sides. So it gains more than the half-plane. The strip and the outside of the disc also gain more.' },
          { goal: 'Find a set and a $t\\gt0$ such that the set has a smaller measure than the half-plane after the growth.', setup, impossible: true, check: () => (t === 0 ? 'take $t\\gt0$.' : k === 'half' ? 'this is the half-plane.' : `it has $${num(M(), 4)}$, and the half-plane has $${num(M('half'), 4)}$.`), why: 'Among all sets with the same measure the half-planes grow most slowly. This is the isoperimetric inequality for the normal distribution.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Distances from a point.
  nearest: {
    height: 300,
    desc: 'The distances from one random point of the cube [0, 1]^n to 200 others, divided by √n. In low dimensions there are near and far points. In high dimensions all other points have almost the same distance.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.05, 1.05], [0, 1.05]); let n = 10, seed = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('ne-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }); fig.press('ne-go', () => { seed = (seed % 40) + 1; change(); }); let key = '', V = /** @type {number[]} */ ([]); const now = () => { const k = `${n} ${seed}`; if (k !== key) { key = k; V = distances(n, seed); } return V; }, lo = () => Math.min(...now()), hi = () => Math.max(...now());
      function draw() {
        a(); fig.clear(); C.frame([0, 0.25, 0.5, 0.75, 1], []); under(C, [0, 0.25, 0.5, 0.75, 1], 0); const q = Math.sqrt(n); bars(C, now().map((x) => x / q), [0, 1], 40, paint('blue'), 1); for (const x of [lo(), hi()]) C.line([[x / q, 0], [x / q, 0.6]], pen('yellow', 2.5));
        const l = lines(fig, 312); l(46, `cube in dimension ${n}`, BOLD); l(80, 'distances to 200 points', START); l(114, `nearest: ${num(lo(), 3)}`, bold('yellow')); l(138, `farthest: ${num(hi(), 3)}`, bold('yellow')); l(172, `nearest : farthest = ${num(lo() / hi(), 3)}`, BOLD); l(236, 'across: distance divided by √n', mute);
      }
      const setup = () => { n = 10; seed = 1; };
      const goals = fig.goals({
        state: () => [n, seed],
        targets: [
          { goal: 'Find a case in which the farthest point is more than $20$ times as far away as the nearest.', setup, check: () => lo() / hi() < 0.05 || `now it is $${num(hi() / lo(), 1)}$ times as far.`, hint: 'In which dimension are there really near points?', why: 'In the plane a small disc around the point still contains some of the others. Here the word “nearest” means something.' },
          { goal: 'Find a case in which the nearest point has more than $80\\,\\%$ of the distance of the farthest.', setup, check: () => lo() / hi() > 0.8 || `now it has $${num((100 * lo()) / hi(), 0)}\\,\\%$.`, hint: 'Take the highest dimension.', why: 'The square of the distance is a sum of $n$ independent terms. By the law of large numbers it is close to $\\frac n6$ for all points.' },
          { goal: 'In dimension $100$, find a point at a distance of more than $10$.', setup, impossible: true, check: () => (n !== 100 ? 'take the dimension $100$.' : `the farthest point has the distance $${num(hi(), 2)}$.`), why: 'The two ends of a long diagonal have the distance $\\sqrt{100}=10$, and nothing in the cube is farther. Usual distances are about $\\sqrt{100/6}\\approx4.1$, far below that.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
