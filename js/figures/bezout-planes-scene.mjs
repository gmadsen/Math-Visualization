// ABOUTME: The figures of the page on Bézout's theorem: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/bezout-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, LOW = 1e-3, span = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** The roots of a polynomial with leading coefficient first. @param {number[]} c @returns {Pt[]} */
export function roots(c) {
  const n = c.length - 1, mul = (/** @type {Pt} */ a, /** @type {Pt} */ b) => /** @type {Pt} */ ([a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]); let z = Array.from({ length: n }, (_, i) => /** @type {Pt} */ ([1.1 * Math.cos((2 * PI * i) / n + 0.4), 1.1 * Math.sin((2 * PI * i) / n + 0.4)]));
  for (let t = 0; t < 400; t++) { let move = 0; z = z.map((x, i) => { let v = /** @type {Pt} */ ([c[0], 0]), w = /** @type {Pt} */ ([c[0], 0]); for (let k = 1; k <= n; k++) { v = mul(v, x); v[0] += c[k]; } z.forEach((y, j) => { if (j !== i) w = mul(w, [x[0] - y[0], x[1] - y[1]]); }); const m = w[0] ** 2 + w[1] ** 2 || 1e-30, d = [(v[0] * w[0] + v[1] * w[1]) / m, (v[1] * w[0] - v[0] * w[1]) / m]; move = Math.max(move, Math.hypot(...d)); return [x[0] - d[0], x[1] - d[1]]; }); if (move < 1e-14) break; }
  return z;
}
/** Roots with their multiplicities: roots that are closer than 0.001 count as one. @param {Pt[]} z @returns {{ z: Pt, m: number }[]} */
export function groups(z) { const out = /** @type {{ z: Pt, m: number }[]} */ ([]); for (const w of z) { const g = out.find((o) => Math.hypot(o.z[0] - w[0], o.z[1] - w[1]) < LOW); if (g) { g.z = [(g.z[0] * g.m + w[0]) / (g.m + 1), (g.z[1] * g.m + w[1]) / (g.m + 1)]; g.m++; } else out.push({ z: w, m: 1 }); } return out; }
/** The quadratic equation for x on the line y = mx + t and the unit circle, leading coefficient first. @param {number} m @param {number} t */
export const onCircle = (m, t) => [1 + m * m, 2 * m * t, t * t - 1];
/** The solutions of ax² + bx + c = 0 for a ≠ 0. @param {number[]} e @returns {Pt[]} */
export const quadratic = ([a, b, c]) => { const D = b * b - 4 * a * c, s = Math.sqrt(Math.abs(D)) / (2 * a), h = -b / (2 * a) + 0; return D >= 0 ? [[h - s, 0], [h + s, 0]] : [[h, -s], [h, s]]; };
/** Three curves through the origin: the points of the parameter t, the multiplicity of the line y = mx there, and the x of the other common point (null if there is none). @type {Record<string, { deg: number, name: string, at: (t: number) => Pt, mult: (m: number) => number, rest: (m: number) => number, eq: (m: number) => string }>} */
export const CURVES = {
  p: { deg: 2, name: 'y = x²', at: (t) => [t, t * t], mult: (m) => (m ? 1 : 2), rest: (m) => m, eq: (m) => (m ? `x² ${tail(-m, 'x')}` : 'x²') },
  c: { deg: 3, name: 'y² = x³', at: (t) => [t * t, t ** 3], mult: (m) => (m ? 2 : 3), rest: (m) => m * m, eq: (m) => (m ? `x³ ${tail(-m * m, 'x²')}` : 'x³') },
  n: { deg: 3, name: 'y² = x³ + x²', at: (t) => [t * t - 1, t ** 3 - t], mult: (m) => (Math.abs(m) === 1 ? 3 : 2), rest: (m) => m * m - 1, eq: (m) => (Math.abs(m) === 1 ? 'x³' : `x³ ${tail(1 - m * m, 'x²')}`) },
};
/** The resultant of x² + y² − 4 and y − x² + c with respect to y: a polynomial of degree 4 in x. @param {number} c */
export const eliminate = (c) => [1, 0, 1 - 2 * c, 0, c * c - 4];
/** Its zeros, from the quadratic equation for x². @param {number} c @returns {Pt[]} */
export const zeros = (c) => quadratic([1, 1 - 2 * c, c * c - 4]).flatMap(([u, v]) => { if (Math.abs(v) < 1e-12) { const s = Math.sqrt(Math.abs(u)); return /** @type {Pt[]} */ (u >= 0 ? [[-s + 0, 0], [s, 0]] : [[0, -s], [0, s]]); } const r = Math.hypot(u, v), p = Math.sqrt((r + u) / 2), q = Math.sign(v) * Math.sqrt((r - u) / 2); return /** @type {Pt[]} */ ([[p, q], [-p, -q]]); });
/** The common points of the ellipses x²/4 + y² = 1 and (x − a)² + (y − b)²/4 = 1: the real ones with their multiplicities, and the number of all others. @param {Pt} c @returns {{ real: { z: Pt, m: number }[], other: number }} */
export function meet([a, b]) {
  const p = [-2 - a, 0, 2 - a], q = [-b, 2, -b], C = [0, 0, 0, 0, 0], sq = (/** @type {number[]} */ u, /** @type {number} */ k) => u.forEach((x, i) => u.forEach((y, j) => { C[i + j] += k * x * y; })); sq(p, 4); sq(q, 1); sq([1, 0, 1], -4);
  let far = 0; while (C.length > 1 && Math.abs(C[0]) < 1e-9) { C.shift(); far++; }
  const g = groups(roots(C)), real = g.filter((r) => Math.abs(r.z[1]) < LOW).map((r) => { const t = r.z[0]; return { z: /** @type {Pt} */ ([(2 * (1 - t * t)) / (1 + t * t), (2 * t) / (1 + t * t)]), m: r.m }; }); if (far) real.push({ z: [-2, 0], m: far });
  return { real, other: 4 - real.reduce((s, r) => s + r.m, 0) };
}
/** The point where the lines ab and cd meet, or null if they are parallel. @param {Pt} a @param {Pt} b @param {Pt} c @param {Pt} d @returns {Pt | null} */
export function cross(a, b, c, d) { const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], D = u[0] * v[1] - u[1] * v[0]; if (Math.abs(D) < 1e-7 * Math.hypot(...u) * Math.hypot(...v)) return null; const t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / D; return [a[0] + t * u[0], a[1] + t * u[1]]; }
/** The points where opposite sides of the hexagon with these angles (in degrees) on a circle of the radius r meet. @param {number[]} w @param {number} [r] */
export const pascal = (w, r = 1) => { const p = w.map((t) => /** @type {Pt} */ ([r * Math.cos((t * PI) / 180), r * Math.sin((t * PI) / 180)])); return [0, 1, 2].map((i) => cross(p[i], p[i + 1], p[i + 3], p[(i + 4) % 6])); };
/** The real solutions y of y³ − y = k in increasing order. @param {number} k @returns {number[]} */
export const cube = (k) => { const s = 2 / Math.sqrt(3), c = (3 * Math.sqrt(3) * k) / 2; if (Math.abs(c) <= 1) { const t = Math.acos(c) / 3; return [t + (2 * PI) / 3, t - (2 * PI) / 3, t].map((x) => s * Math.cos(x)).sort((x, y) => x - y); } return [Math.sign(c) * s * Math.cosh(Math.acosh(Math.abs(c)) / 3)]; };

/** A chart in a plane of pixels: the box from (l, b) with the size w × h shows x0 ≤ x ≤ x1 and y0 ≤ y ≤ y1. @param {any} P @param {number[]} box @param {Pt} X @param {Pt} Y */
function chart(P, [l, b, w, h], [x0, x1], [y0, y1]) {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([l + ((x - x0) / (x1 - x0)) * w, b + ((y - y0) / (y1 - y0)) * h]);
  const cut = (/** @type {Pt} */ [x, y], /** @type {Pt} */ [u, v]) => { const c = v > y1 ? y1 : v < y0 ? y0 : v, t = Math.abs(v - y) < 1e-12 ? 0 : (c - y) / (v - y); return at(x + t * (u - x), c); };
  return {
    at,
    /** The frame with the numbers xs below it and ys on its left. @param {number[]} xs @param {number[]} ys */
    frame(xs, ys) { P.path(corners(l, b, w, h), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (const x of xs) { P.path([at(x, y0), at(x, y1)], { stroke: paint(x ? 'line' : 'mute'), 'stroke-width': x ? 0.7 : 1 }); P.text([at(x, y0)[0], b], num(x), { ...mid('mute'), 'font-size': 12 }, 0, 14); } for (const y of ys) { P.path([at(x0, y), at(x1, y)], { stroke: paint(y ? 'line' : 'mute'), 'stroke-width': y ? 0.7 : 1 }); P.text([l, at(x0, y)[1]], num(y), { ...mid('mute'), 'font-size': 12 }, num(y).length > 3 ? -20 : -12, 4); } },
    /** The graph of f, cut off at the frame. @param {(x: number) => number} f @param {any} style @param {Pt} [part] */
    graph(f, style, [a, c] = [x0, x1]) { const Z = span(a, c, 480).map((x) => /** @type {Pt} */ ([x, f(x)])), ok = (/** @type {Pt} */ z) => z[1] >= y0 - 1e-9 && z[1] <= y1 + 1e-9; /** @type {Pt[]} */ let run = []; Z.forEach((z, i) => { if (ok(z)) { if (!run.length && i && !ok(Z[i - 1])) run.push(cut(z, Z[i - 1])); run.push(at(...z)); } else { if (run.length) run.push(cut(Z[i - 1], z)); if (run.length > 1) P.path(run, style); run = []; } }); if (run.length > 1) P.path(run, style); },
    /** The area between the graph of f and the axis over [a, c]. @param {(x: number) => number} f @param {Pt} part @param {any} style */
    area(f, [a, c], style) { P.path([at(a, 0), ...span(a, c, 240).map((x) => at(x, f(x))), at(c, 0)], { close: 1, ...style }); },
  };
}

/** A number with at most four digits after the point. @param {number} x */
const short = (x) => String(+x.toFixed(4)).replace('-', '−');
/** A further term of a sum, with its sign: "+ 2x" or "− x". @param {number} c @param {string} s */
function tail(c, s) { return c ? `${c < 0 ? '−' : '+'} ${Math.abs(c) === 1 && s ? '' : short(Math.abs(c))}${s}` : ''; }
/** The solutions of a quadratic equation in words. @param {Pt[]} z */
const both = ([p, q]) => (Math.abs(q[1]) > 1e-9 ? `${Math.abs(p[0]) > 1e-9 ? `${short(+p[0].toFixed(3))} ± ` : '±'}${short(+q[1].toFixed(3))} i` : Math.abs(q[0] - p[0]) < 1e-9 ? `${short(p[0])}, twice` : `${short(+p[0].toFixed(3))} and ${short(+q[0].toFixed(3))}`);
const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 };
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** The part of the line through p with the direction v inside the box |x| ≤ w, |y| ≤ h, or null. @param {Pt} p @param {Pt} v @param {number} w @param {number} h @returns {Pt[] | null} */
function inside(p, v, w, h) { let a = -1e9, b = 1e9; for (const [x, d, m] of [[p[0], v[0], w], [p[1], v[1], h]]) { if (Math.abs(d) < 1e-12) { if (Math.abs(x) > m) return null; continue; } const s = (-m - x) / d, t = (m - x) / d; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); } return a < b ? [[p[0] + a * v[0], p[1] + a * v[1]], [p[0] + b * v[0], p[1] + b * v[1]]] : null; }
/** A curve, drawn only where it lies in the box |x| ≤ w, |y| ≤ h. @param {any} P @param {Pt[]} z @param {number} w @param {number} h @param {any} style */
function trace(P, z, w, h, style) { /** @type {Pt[]} */ let run = []; const end = () => { if (run.length > 1) P.path(run, style); run = []; }; z.forEach((p, i) => { if (Math.abs(p[0]) <= w && Math.abs(p[1]) <= h) run.push(p); else { const q = z[i - 1]; if (run.length && q) { const e = inside(q, [p[0] - q[0], p[1] - q[1]], w, h); if (e) run.push(e[1]); } end(); const n = z[i + 1]; if (n && Math.abs(n[0]) <= w && Math.abs(n[1]) <= h) { const e = inside(p, [n[0] - p[0], n[1] - p[1]], w, h); if (e) run.push(e[0]); } } }); end(); }
/** An ellipse. @param {Pt} c @param {number} a @param {number} b @returns {Pt[]} */
const oval = ([x, y], a, b) => span(0, 2 * PI, 120).map((t) => /** @type {Pt} */ ([x + a * Math.cos(t), y + b * Math.sin(t)]));

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // A line and the unit circle.
  line: {
    height: 300, last: 250,
    desc: 'The unit circle and a line. The point where the line crosses the vertical axis can be dragged. Common points with real coordinates are pink.',
    draw(fig) {
      const U = 56, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H), S = slider(fig, 'ba-m', 1, () => change()); let t = 0.5; const change = () => { goals.update(); draw(); }, m = () => S.v / 4, z = () => quadratic(onCircle(m(), t));
      function draw() {
        S.show(short(m())); fig.clear(); frame(P, W, H); P.path([[-W, 0], [W, 0]], { stroke: paint('line') }); P.path([[0, -H], [0, H]], { stroke: paint('line') }); P.ring([0, 0], 1, { stroke: paint('blue'), 'stroke-width': 2 }); const e = inside([0, t], [1, m()], W, H); if (e) P.path(e, { stroke: paint('yellow'), 'stroke-width': 2 });
        P.drag('t', 'the point where the line meets the vertical axis', [0, t], { step: 0.25, vert: true, r: 7, ok: (/** @type {Pt} */ w) => Math.abs(w[1]) <= 2, say: (/** @type {Pt} */ w) => `t = ${short(w[1])}` }, (/** @type {Pt} */ w) => { t = w[1]; change(); }); const Z = z(), real = Z.filter((w) => w[1] === 0), one = real.length && Math.abs(real[0][0] - real[1][0]) < 1e-9; for (const w of real) P.dot([w[0], m() * w[0] + t], 5, paint('pink'), WHITE);
        const l = lines(fig, 312), c = onCircle(m(), t); l(48, `y = ${m() ? `${Math.abs(m()) === 1 ? (m() < 0 ? '−' : '') : short(m())}x ${tail(t, '')}` : short(t)}`, bold('yellow')); l(84, 'on the circle:'); l(108, `${c[0] === 1 ? '' : short(c[0])}x² ${[tail(c[1], 'x'), tail(c[2], '')].filter(Boolean).join(' ')} = 0`); l(144, 'x ='); l(168, both(Z), BOLD); l(204, real.length ? (one ? 'one real point, counted twice' : 'two real points') : 'no real point', bold('pink')); l(240, 'drag the yellow point');
      }
      const start = () => { S.v = 1; t = 0.5; };
      const goals = fig.goals({
        state: () => [S.v, t],
        targets: [
          { goal: 'Find a line that is not horizontal and meets the circle in only one point.', setup: start, check: () => { const Z = z(); return !S.v ? 'this line is horizontal.' : Z[0][1] !== 0 ? 'there is no real point.' : Math.abs(Z[0][0] - Z[1][0]) < 1e-9 || 'there are two points.'; }, hint: 'The distance of the line from the centre must be $1$: $t^2=1+m^2$. Think of $3^2+4^2=5^2$.', why: 'For $m=\\frac34$ and $t=\\frac54$ the equation has a double root $x=-\\frac35$. The line touches the circle at $\\bigl(-\\frac35,\\frac45\\bigr)$.' },
          { goal: 'Find a line for which the solutions are $x=\\pm0.75\\,i$.', setup: start, check: () => { const Z = z(); return Z[0][1] === 0 ? 'the solutions are real.' : (Math.abs(Z[0][0]) < 1e-9 && Math.abs(Math.abs(Z[0][1]) - 0.75) < 1e-9) || 'the solutions are different ones.'; }, hint: 'Take a horizontal line. Then the equation is $x^2=1-t^2$.', why: 'For $m=0$ and $t=\\pm\\frac54$ we get $x^2=1-\\frac{25}{16}=-\\frac9{16}$. The two points have complex coordinates, but they satisfy both equations.' },
          { goal: 'Find a line for which the equation has no solution, not even a complex one.', setup: start, impossible: true, check: () => 'the equation has solutions.', why: 'The coefficient of $x^2$ is $1+m^2\\gt0$. So the equation always has the degree $2$, and it has two complex solutions, if we count a double root twice.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A root goes to infinity.
  escape: {
    height: 300, last: 262,
    desc: 'On the left a parabola and a line that turns around the point (0, −1). On the right the projective line as a circle, with 0 at the bottom and infinity at the top; the x-coordinates of the common points are marked on it.',
    draw(fig) {
      const U = 27, W = 142 / U, H = 126 / U, up = 2.9, P = fig.plane(152, 140, U, W, H), Q = fig.plane(430, 90, 1, 118, 76, true), S = slider(fig, 'bb-s', 3, () => change()), change = () => { goals.update(); draw(); }, s = () => S.v / 8, z = () => (S.v ? quadratic([s(), -1, s()]) : /** @type {Pt[]} */ ([[0, 0]])), on = (/** @type {number} */ x, r = 36) => /** @type {Pt} */ ([(r * 2 * x) / (1 + x * x), (-r * (1 - x * x)) / (1 + x * x)]);
      function draw() {
        S.show(short(s())); fig.clear(); frame(P, W, H); P.path([[-W, -up], [W, -up]], { stroke: paint('line') }); P.path([[0, -H], [0, H]], { stroke: paint('line') }); trace(P, span(-3, 3, 120).map((x) => [x, x * x - up]), W, H, { stroke: paint('blue'), 'stroke-width': 2 }); const e = inside([0, -1 - up], [s(), 1], W, H); if (e) P.path(e, { stroke: paint('yellow'), 'stroke-width': 2 }); P.dot([0, -1 - up], 4, paint('yellow'));
        const Z = z(), real = Z.filter((w) => w[1] === 0).map((w) => w[0]); let out = 0; for (const x of real) if (Math.abs(x) < W && x * x - up < H) P.dot([x, x * x - up], 5, paint('pink'), WHITE); else out++;
        frame(Q, 118, 76); Q.ring([0, 0], 36, { stroke: paint('mute'), 'stroke-width': 1.5 }); for (const [x, t, dx, dy] of /** @type {[number, string, number, number][]} */ ([[0, '0', 0, 18], [1, '1', 14, 4], [-1, '−1', -16, 4], [1e9, '∞', 0, -8]])) { Q.dot(on(x), 2.5, paint('mute')); Q.text(on(x), t, { ...mid('mute'), 'text-anchor': 'middle', 'font-size': 14 }, dx, dy); } for (const x of S.v ? real : [0, 1e9]) Q.dot(on(x), 5.5, paint('pink'), WHITE);
        const l = lines(fig, 312), a = Math.abs(s()), k = `${s() < 0 ? '−' : ''}${a === 1 ? '' : short(a)}`; l(190, S.v ? `line: x = ${k}(y + 1)` : 'line: x = 0', bold('yellow')); l(214, S.v ? `${k}X² − XZ ${tail(s(), 'Z²')} = 0` : '−XZ = 0'); l(238, !S.v ? 'x = 0 and x = ∞' : `x = ${both(Z)}`, bold('pink')); l(262, out ? 'one point lies above the frame' : !S.v ? 'one point lies at infinity' : '');
      }
      const start = () => { S.v = 3; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Turn the line until it touches the parabola.', setup: start, check: () => (S.v && Math.abs(s()) === 0.5 ? true : 'the line does not touch the parabola.'), hint: 'The two points on the circle at the right must come together.', why: 'For $s=\\pm\\frac12$ the equation is $\\pm\\frac12(X\\mp Z)^2=0$. The two points have become one, and we count it twice.' },
          { goal: 'Turn the line until one common point lies at infinity.', setup: start, check: () => S.v === 0 || 'both points have finite coordinates.', hint: 'Watch the point that climbs up on the parabola. What is the direction of the line at the end?', why: 'The vertical line has only one point with the parabola in the plane. The other point is $[0:1:0]$, the point at infinity on the axis of the parabola. For small $s$ it is the point with $x\\approx\\frac1s$.' },
          { goal: 'Find a line for which the equation in $X$ and $Z$ has only one solution, counted once.', setup: start, impossible: true, check: () => 'there are two solutions, if we count them right.', why: 'The equation $sX^2-XZ+sZ^2=0$ has the degree $2$ for each $s$, also for $s=0$. A form of degree $2$ is a product of two linear forms over $\\mathbb C$, and each of them has one zero $[X:Z]$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Multiplicities of a line through a point of a curve.
  contact: {
    height: 300, last: 250,
    desc: 'A curve through the origin and a line through the origin. The curve is a parabola, a curve with a cusp, or a curve that crosses itself.',
    draw(fig) {
      const U = 50, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H), S = slider(fig, 'bc-m', 2, () => change()); let k = 'p'; const change = () => { goals.update(); draw(); }, show = fig.choice('bc-c', () => k, (/** @type {string} */ v) => { k = v; change(); }), m = () => S.v / 2, C = () => CURVES[k], I = () => C().mult(m());
      function draw() {
        show(); S.show(short(m())); fig.clear(); frame(P, W, H); P.path([[-W, 0], [W, 0]], { stroke: paint('line') }); P.path([[0, -H], [0, H]], { stroke: paint('line') }); trace(P, span(-2.2, 2.2, 240).map(C().at), W, H, { stroke: paint('blue'), 'stroke-width': 2 }); const e = inside([0, 0], [1, m()], W, H); if (e) P.path(e, { stroke: paint('yellow'), 'stroke-width': 2 }); const x = C().rest(m()), other = C().deg - I(); P.dot([0, 0], 6.5, paint('pink'), WHITE); const seen = Math.abs(x) < W && Math.abs(x * m()) < H; if (other && seen) P.dot([x, x * m()], 5, paint('green'), WHITE);
        const l = lines(fig, 312); l(48, C().name, bold('blue')); l(72, m() ? `y = ${Math.abs(m()) === 1 ? (m() < 0 ? '−' : '') : short(m())}x` : 'y = 0', bold('yellow')); l(108, `equation for x: ${C().eq(m())} = 0`); l(144, `multiplicity at the origin: ${I()}`, bold('pink')); l(168, other ? `other point: x = ${short(x)}` : 'no other point', { ...START, ...mid(other ? 'green' : 'ink') }); if (other && !seen) l(192, 'it lies outside of the frame'); l(228, `together: ${I() + other} = 1 · ${C().deg}`, BOLD);
      }
      const start = (/** @type {string} */ v) => () => { k = v; S.v = 1; }, need = (/** @type {string} */ v, /** @type {string} */ s) => (k === v ? '' : `take the curve $${s}$.`), now = () => `the multiplicity is $${I()}$.`;
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take the parabola. Make the multiplicity at the origin $2$.', setup: start('p'), check: () => need('p', 'y=x^2') || I() === 2 || now(), hint: 'The other point must come to the origin.', why: 'For $m=0$ the line is the tangent, and the equation is $x^2=0$. For small $m$ there are two points, $x=0$ and $x=m$.' },
          { goal: 'Take the curve that crosses itself. Make the multiplicity at the origin $3$.', setup: start('n'), check: () => need('n', 'y^2=x^3+x^2') || I() === 3 || now(), hint: 'Which lines touch one of the two branches of the curve?', why: 'For $m=\\pm1$ the line touches one branch and crosses the other one: $2+1=3$. Near the origin the curve looks like $y^2=x^2$, that is, like the two lines $y=\\pm x$.' },
          { goal: 'Take the curve $y^2=x^3$. Make the multiplicity at the origin $1$.', setup: start('c'), impossible: true, check: () => need('c', 'y^2=x^3') || now(), why: 'If we insert $y=mx$ into $y^2-x^3$, then each term contains $x^2$. So the multiplicity is at least $2$ for each line. This is how we recognize a singular point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The resultant of a circle and a parabola.
  shadow: {
    height: 300, last: 262,
    desc: 'On the left a circle and a parabola with their real common points, and dashed vertical lines from these points to the horizontal axis. On the right the graph of the resultant, a polynomial of degree 4 in x.',
    draw(fig) {
      const U = 26, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H), Q = fig.plane(430, 90, 1, 118, 76, true), S = slider(fig, 'bd-c', 12, () => change()), change = () => { goals.update(); draw(); }, c = () => S.v / 4, G = () => groups(zeros(c())), real = () => G().filter((g) => Math.abs(g.z[1]) < 1e-9);
      function draw() {
        S.show(short(c())); fig.clear(); frame(P, W, H); P.path([[-W, 0], [W, 0]], { stroke: paint('mute') }); P.ring([0, 0], 2, { stroke: paint('blue'), 'stroke-width': 2 }); trace(P, span(-4, 4, 160).map((x) => [x, x * x - c()]), W, H, { stroke: paint('yellow'), 'stroke-width': 2 }); for (const g of real()) { const x = g.z[0], y = x * x - c(); P.path([[x, y], [x, 0]], { stroke: paint('green'), 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }); P.dot([x, 0], 3.5, paint('green')); P.dot([x, y], 5, paint('pink'), WHITE); }
        const C = chart(Q, [-116, -74, 232, 148], [-3, 3], [-6, 12]), R = eliminate(c()); C.frame([], []); Q.path([C.at(-3, 0), C.at(3, 0)], { stroke: paint('mute') }); Q.path([C.at(0, -6), C.at(0, 12)], { stroke: paint('line') }); C.graph((x) => R.reduce((s, a) => s * x + a, 0), { stroke: paint('green'), 'stroke-width': 2 }); for (const g of real()) Q.dot(C.at(g.z[0], 0), 4.5, paint('green'), WHITE);
        const l = lines(fig, 312), r = real(), n = r.reduce((s, g) => s + g.m, 0), t = r.filter((g) => g.m > 1).length; l(190, `c = ${short(c())}`, bold('yellow')); l(214, `R(x) = x⁴ ${[tail(R[2], 'x²'), tail(R[4], '')].filter(Boolean).join(' ')}`, bold('green')); l(238, `different real zeros: ${r.length}${t ? `, of these ${t} double` : ''}`); l(262, `zeros that are not real: ${4 - n}`);
      }
      const start = () => { S.v = 12; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a $c$ for which $R$ has exactly three different real zeros.', setup: start, check: () => real().length === 3 || (real().length === 1 ? 'there is only one real zero.' : `the number of different real zeros is $${real().length}$.`), hint: 'One zero must be double. By the symmetry it is $x=0$.', why: 'For $c=2$ the parabola touches the circle at its lowest point, and $R(x)=x^2(x^2-3)$. The double zero counts the point of contact twice.' },
          { goal: 'Find a $c$ for which $R$ has two double real zeros.', setup: start, check: () => real().filter((g) => g.m === 2).length === 2 || 'there are not two double zeros.', hint: 'The parabola must touch the circle at two points. Then $R(x)=(x^2-u)^2$.', why: 'For $c=\\frac{17}4$ we get $R(x)=\\bigl(x^2-\\frac{15}4\\bigr)^2$. The discriminant of $u^2+(1-2c)u+c^2-4$ is $17-4c$, and it is $0$ there.' },
          { goal: 'Find a $c$ for which two different common points lie above each other.', setup: start, impossible: true, check: () => 'no two common points have the same $x$.', why: 'The parabola is the graph of a function, so it has only one point for each $x$. In general two common points can have the same $x$, for example for two circles. Then we turn the coordinates a little before we eliminate $y$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two ellipses.
  conics: {
    height: 300, last: 250,
    desc: 'Two ellipses, one wide and one tall. The centre of the tall one can be dragged. Common points with real coordinates are pink; a ring marks a point that is counted more than once.',
    draw(fig) {
      const U = 36, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H); let c = /** @type {Pt} */ ([2, 0.5]); const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); frame(P, W, H); P.path(oval([0, 0], 2, 1), { stroke: paint('blue'), 'stroke-width': 2 }); P.path(oval(c, 1, 2), { stroke: paint('green'), 'stroke-width': 2 }); const { real, other } = meet(c); P.drag('c', 'the centre of the tall ellipse', c, { step: 0.5, r: 7, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 2.5 && Math.abs(w[1]) <= 1.5 }, (/** @type {Pt} */ w) => { c = w; change(); }); for (const r of real) { if (r.m > 1) P.ring(r.z, 9 / U, { stroke: paint('pink'), 'stroke-width': 2 }); P.dot(r.z, 5, paint('pink'), WHITE); }
        const l = lines(fig, 312), n = real.reduce((s, r) => s + r.m, 0); l(48, `centre: (${short(c[0])}, ${short(c[1])})`, bold('yellow')); l(84, `different real points: ${real.length}`, bold('pink')); real.filter((r) => r.m > 1).forEach((r, i) => l(108 + 24 * i, `one of them counts ${r.m} times`)); l(168, `real points with multiplicity: ${n}`); l(192, `points that are not real: ${other}`); l(228, `together: ${n + other} = 2 · 2`, BOLD);
      }
      const start = () => { c = [2, 0.5]; }, M = () => meet(c), all = () => M().real.reduce((s, r) => s + r.m, 0);
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Make four different real common points.', setup: start, check: () => M().real.length === 4 || `there ${M().real.length === 1 ? 'is' : 'are'} $${M().real.length}$.`, hint: 'Move the centres close to each other.', why: 'Four is the maximum. Two conics without a common part cannot have five common points.' },
          { goal: 'Make exactly three different real common points.', setup: start, check: () => M().real.length === 3 || `there ${M().real.length === 1 ? 'is' : 'are'} $${M().real.length}$.`, hint: 'At one of the points the ellipses must touch. Try an end of the wide ellipse.', why: 'For the centre $(-1,0)$ the two ellipses touch at $(-2,0)$. This point counts twice, and the sum is $2+1+1=4$.' },
          { goal: 'Make the number of real common points odd, if we count them with multiplicity.', setup: start, impossible: true, check: () => `the number is $${all()}$.`, why: 'The equations have real coefficients. So if $(x,y)$ is a common point, then $(\\bar x,\\bar y)$ is one too, with the same multiplicity. The points that are not real come in pairs, and $4$ minus an even number is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Pascal's theorem.
  hexagon: {
    height: 300, last: 250,
    desc: 'Six points on a circle, joined in the order 1 to 6 by lines. Opposite sides have the same colour. The points where opposite sides meet are pink, and the yellow line goes through them.',
    draw(fig) {
      const R = 84, P = fig.plane(152, 140, 1, 142, 126, true), HUE = ['blue', 'green', 'violet'], SIDE = ['12 and 45', '23 and 56', '34 and 61']; let w = [150, 270, 50, 210, 90, 330]; const change = () => { goals.update(); draw(); }, pt = (/** @type {number} */ t, r = R) => /** @type {Pt} */ ([r * Math.cos((t * PI) / 180), r * Math.sin((t * PI) / 180)]), X = () => pascal(w, R), free = (/** @type {number} */ s, /** @type {number} */ i) => w.every((t, j) => j === i || Math.abs(((s - t + 540) % 360) - 180) >= 20);
      /** A point and the direction of the line of Pascal, or null if it is the line at infinity. @returns {Pt[] | null} */
      const axis = () => { const fin = /** @type {Pt[]} */ (X().filter(Boolean)); if (!fin.length) return null; const far = fin.reduce((b, z) => (Math.hypot(z[0] - fin[0][0], z[1] - fin[0][1]) > Math.hypot(b[0] - fin[0][0], b[1] - fin[0][1]) ? z : b), fin[0]); if (Math.hypot(far[0] - fin[0][0], far[1] - fin[0][1]) > 1e-6) return [fin[0], [far[0] - fin[0][0], far[1] - fin[0][1]]]; const i = X().indexOf(null), a = pt(w[i]), b = pt(w[i + 1]); return [fin[0], [b[0] - a[0], b[1] - a[1]]]; };
      function draw() {
        fig.clear(); frame(P, 142, 126); P.ring([0, 0], R, { stroke: paint('mute'), 'stroke-width': 1.5 }); for (let i = 0; i < 6; i++) { const a = pt(w[i]), b = pt(w[(i + 1) % 6]), e = inside(a, [b[0] - a[0], b[1] - a[1]], 142, 126); if (e) P.path(e, { stroke: paint(HUE[i % 3]), 'stroke-width': 1.4 }); }
        const L = axis(), e = L && inside(L[0], L[1], 142, 126); if (e) P.path(e, { stroke: paint('yellow'), 'stroke-width': 3 }); const Z = X(); for (const z of Z) if (z && Math.abs(z[0]) < 138 && Math.abs(z[1]) < 122) P.dot(z, 5, paint('pink'), WHITE);
        w.forEach((t, i) => { P.drag(`p${i + 1}`, `point ${i + 1}`, pt(t), { step: 0.01, r: 10, ok: (/** @type {Pt} */ v) => Math.hypot(...v) > 30, say: () => `point ${i + 1} at ${t} degrees`, by: (/** @type {Pt} */ d) => { let s = t; do s = (s + 10 * (d[1] || -d[0]) + 360) % 360; while (!free(s, i)); return pt(s); } }, (/** @type {Pt} */ v) => { const s = (Math.round((Math.atan2(v[1], v[0]) * 18) / PI) * 10 + 360) % 360; if (s === w[i] || !free(s, i)) return; w = w.map((x, j) => (j === i ? s : x)); change(); }); P.text(pt(t), String(i + 1), { fill: 'var(--on-accent)', 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, 'pointer-events': 'none' }, 0, 5); });
        const l = lines(fig, 312); Z.forEach((z, i) => { l(48 + 48 * i, `sides ${SIDE[i]}:`, bold(HUE[i])); l(72 + 48 * i, !z ? 'parallel, they meet at infinity' : Math.abs(z[0]) < 138 && Math.abs(z[1]) < 122 ? 'they meet in the frame' : 'they meet outside of the frame'); }); l(204, L ? 'yellow: the line through the' : 'all three meet on the line', bold('yellow')); l(228, L ? 'three points' : 'at infinity', bold('yellow'));
      }
      const start = () => { w = [150, 270, 50, 210, 90, 330]; };
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Make the yellow line horizontal.', setup: start, check: () => { const L = axis(); return !L ? 'it is the line at infinity.' : Math.abs(L[1][1]) < 1e-6 * Math.hypot(...L[1]) || 'it is not horizontal.'; }, hint: 'Make the picture symmetric: opposite points $1,4$ and $2,5$ and $3,6$ should be mirror images of each other.', why: 'If the points $1,2,3$ are the mirror images of $4,5,6$, then opposite sides are mirror images too. They meet on the axis of the reflection, and this is the yellow line.' },
          { goal: 'Make two opposite sides parallel.', setup: start, check: () => X().includes(null) || 'no opposite sides are parallel.', hint: 'Look at the violet sides $34$ and $61$. Move the point $4$ to the other side of the circle.', why: 'Now one of the three points lies at infinity, and the yellow line has the direction of the two parallel sides. If all three pairs are parallel, it is the line at infinity. The theorem remains true, because it is a theorem about the projective plane.' },
          { goal: 'Find six points for which the three pink points do not lie on one line.', setup: start, impossible: true, check: () => 'the three points lie on one line.', why: 'This is the theorem of Pascal, who found it in 1640, when he was sixteen. We prove it below by counting.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Cubics through eight points.
  pencil: {
    height: 300, last: 250,
    desc: 'Nine points in a square grid, and a cubic curve through eight of them and through the yellow point Q, which can be dragged. The ninth point is pink. It always lies on the curve.',
    draw(fig) {
      const U = 44, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H); let q = /** @type {Pt} */ ([2, 1.5]); const change = () => { goals.update(); draw(); }, f = (/** @type {number} */ x) => x ** 3 - x, A = () => f(q[1]), B = () => f(q[0]);
      function draw() {
        fig.clear(); frame(P, W, H); const a = A(), b = B(), ink = { stroke: paint('green'), 'stroke-width': 2 }; if (!b) for (const x of [-1, 0, 1]) P.path([[x, -H], [x, H]], ink); else if (!a) for (const y of [-1, 0, 1]) P.path([[-W, y], [W, y]], ink);
        else for (const turn of [false, true]) { const k = turn ? b / a : a / b, m = turn ? H : W, S = span(-m, m, 360), put = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ (turn ? [y, x] : [x, y]); for (const j of [0, 1, 2]) { /** @type {Pt[]} */ let run = []; const end = () => { trace(P, run, W, H, ink); run = []; }; for (const x of S) { const v = k * f(x), r = cube(v), y = r.length === 3 ? r[j] : (j === 2 && v > 0) || (j === 0 && v < 0) ? r[0] : null; if (y === null) end(); else run.push(put(x, y)); } end(); } }
        for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) P.dot([x, y], x === 1 && y === 1 ? 6.5 : 5, paint(x === 1 && y === 1 ? 'pink' : 'blue'), WHITE); P.drag('q', 'the point Q', q, { step: 0.5, r: 7, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 2.5 && Math.abs(w[1]) <= 2.5 && (f(w[0]) !== 0 || f(w[1]) !== 0) }, (/** @type {Pt} */ w) => { q = w; change(); });
        const l = lines(fig, 312); l(48, `Q = (${short(q[0])}, ${short(q[1])})`, bold('yellow')); l(84, 'cubic through the eight blue'); l(108, 'points and Q:'); l(132, b ? (a ? `y³ − y = ${a === b ? '' : a === -b ? '−(' : `${short(+(a / b).toFixed(3))} (`}x³ − x${a === b ? '' : ')'}` : 'y³ − y = 0') : 'x³ − x = 0', bold('green')); l(180, 'the ninth point (1, 1):'); l(204, 'it lies on the curve', bold('pink')); l(240, 'drag the yellow point');
      }
      const start = () => { q = [2, 1.5]; };
      const goals = fig.goals({
        state: () => q,
        targets: [
          { goal: 'Make a cubic that contains the line $y=x$.', setup: start, check: () => (B() && A() === B() ? true : 'the line $y=x$ is not part of the curve.'), hint: 'Then $Q$ can lie on this line.', why: 'The cubic $(y^3-y)-(x^3-x)$ is $(y-x)(x^2+xy+y^2-1)$: a line and an ellipse. The line contains three of the nine points, the ellipse the other six.' },
          { goal: 'Make a cubic that consists of three vertical lines.', setup: start, check: () => B() === 0 || 'the curve is a different one.', hint: 'Each vertical line must contain three of the nine points.', why: 'This is $x^3-x=x(x-1)(x+1)=0$, one of the two cubics that define the nine points. The other one is $y^3-y=0$.' },
          { goal: 'Make a cubic through the eight blue points that misses the pink point.', setup: start, impossible: true, check: () => 'the pink point lies on the curve.', why: 'Each cubic through the eight points has the form $\\alpha(x^3-x)+\\beta(y^3-y)=0$, and all of these vanish at $(1,1)$. The theorem below says that this happens for the common points of any two cubics.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The twisted cubic and a plane.
  twist: {
    height: 300, last: 262,
    desc: 'The space curve (t, t squared, t cubed), seen from the direction of the y-axis: it looks like the graph of the function t cubed. Along the curve the plane gives a parabola. The common points are pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Sa = slider(fig, 'bh-a', 1, () => change()), Sb = slider(fig, 'bh-b', 0, () => change()), Sc = slider(fig, 'bh-c', 1, () => change()), change = () => { goals.update(); draw(); }, G = () => groups(roots([1, -Sc.v, -Sb.v, -Sa.v])), real = () => G().filter((g) => Math.abs(g.z[1]) < LOW);
      function draw() {
        for (const s of [Sa, Sb, Sc]) s.show(num(s.v)); fig.clear(); const C = chart(P, [-104, -92, 236, 206], [-3, 3], [-15, 15]), a = Sa.v, b = Sb.v, c = Sc.v; C.frame([-2, 0, 2], [-10, 0, 10]); C.graph((x) => a + b * x + c * x * x, { stroke: paint('yellow'), 'stroke-width': 2 }); C.graph((x) => x ** 3, { stroke: paint('blue'), 'stroke-width': 2 }); let out = 0; for (const g of real()) { const t = g.z[0]; if (Math.abs(t) < 2.45) P.dot(C.at(t, t ** 3), 5, paint('pink'), WHITE); else out++; }
        const l = lines(fig, 312), join = (/** @type {number[]} */ k, /** @type {string[]} */ s) => { const T = k.map((x, i) => (x ? { x, s: s[i] } : null)).filter(Boolean); return T.length ? T.map((t, i) => { const u = tail(/** @type {any} */ (t).x, /** @type {any} */ (t).s); return i ? u : u.replace('+ ', '').replace('− ', '−'); }).join(' ') : '0'; }, r = real(), n = r.reduce((s, g) => s + g.m, 0); l(48, `plane: z = ${join([c, b, a], ['y', 'x', ''])}`, bold('yellow')); l(84, `${join([1, -c, -b, -a], ['t³', 't²', 't', ''])} = 0`, BOLD); r.forEach((g, i) => l(120 + 24 * i, `t = ${short(+g.z[0].toFixed(3))}${g.m > 1 ? `, counted ${g.m} times` : ''}`, bold('pink'))); if (out) l(192, `outside of the frame: ${out}`); l(216, `points that are not real: ${3 - n}`); l(240, 'together: 3', BOLD); l(262, 'to the right: x = t, upwards: z');
      }
      const start = () => { Sa.v = 1; Sb.v = 0; Sc.v = 1; };
      const goals = fig.goals({
        state: () => [Sa.v, Sb.v, Sc.v],
        targets: [
          { goal: 'Find a plane that meets the curve in three different real points.', setup: start, check: () => real().length === 3 || `there ${real().length === 1 ? 'is one real point' : 'are two different real points'}.`, hint: 'Choose three values of $t$ and multiply $(t-t_1)(t-t_2)(t-t_3)$.', why: 'For the points $t=0,1,-1$ the equation is $t^3-t=0$, and the plane is $z=x$. Each three different points of the curve lie in exactly one plane.' },
          { goal: 'Find a plane that meets the curve only at one point with $t\\ne0$, counted three times.', setup: start, check: () => { const g = real(); return (g.length === 1 && g[0].m === 3 && Math.abs(g[0].z[0]) > 0.1) || (g[0].m === 3 ? 'this point has $t=0$.' : 'no point is counted three times.'); }, hint: 'The equation must be $(t-1)^3=0$ or $(t+1)^3=0$.', why: 'For $t=1$ the plane is $z=3y-3x+1$. It follows the curve near this point as closely as a plane can.' },
          { goal: 'Find a plane with four common points.', setup: start, impossible: true, check: () => 'there are three points, counted with multiplicity.', why: 'The equation for $t$ has the degree $3$ for each plane. We say that the curve has the degree $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
