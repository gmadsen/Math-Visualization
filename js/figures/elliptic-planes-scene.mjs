// ABOUTME: The figures of the elliptic curves page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/elliptic-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. A curve
// is y² = x³ + ax + b; its point at infinity is null.

import { abs, add, box, fmt, mul, num, sub } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {{ a: number, b: number }} Curve */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 }, THICK = { 'font-weight': 700 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {Pt} */ a, /** @type {Pt} */ b, e = 1e-6) => abs(sub(a, b)) < e;

// ── A curve and its group ────────────────────────────────────────────────
const cubic = (/** @type {Curve} */ { a, b }, /** @type {number} */ x) => x * x * x + a * x + b;
/** 4a³ + 27b²: 0 for a singular curve, negative if the cubic has three real roots. @param {Curve} C */
export const disc = ({ a, b }) => 4 * a ** 3 + 27 * b ** 2;
/** The real roots of the cubic in order, a double root once. @param {Curve} C */
export function roots(C) {
  const { a, b } = C, D = disc(C); if (D > 1e-12) { const s = Math.sqrt(b * b / 4 + a ** 3 / 27); return [Math.cbrt(-b / 2 + s) + Math.cbrt(-b / 2 - s)]; }
  if (Math.abs(D) <= 1e-12) return a ? [(3 * b) / a, (-3 * b) / (2 * a)].sort((x, y) => x - y) : [0];
  const r = 2 * Math.sqrt(-a / 3), t = Math.acos((3 * b) / (a * r)) / 3; return [0, 1, 2].map((k) => r * Math.cos(t - (2 * Math.PI * k) / 3)).sort((x, y) => x - y);
}
const opposite = (/** @type {Pt | null} */ p) => /** @type {Pt | null} */ (p && [p[0], p[1] ? -p[1] : 0]);
/** The slope of the line through p and q, the tangent if they are equal, or null if it is vertical. @param {Curve} C @param {Pt} p @param {Pt} q */
const slope = ({ a }, p, q) => (near(p, q, 1e-9) ? (Math.abs(p[1]) < 1e-9 ? null : (3 * p[0] ** 2 + a) / (2 * p[1])) : Math.abs(p[0] - q[0]) < 1e-9 ? null : (q[1] - p[1]) / (q[0] - p[0]));
/** @param {Curve} C @param {Pt | null} p @param {Pt | null} q @returns {Pt | null} */
export function plus(C, p, q) {
  if (!p || !q) return p ?? q; const m = slope(C, p, q); if (m === null) return null;
  const x = m * m - p[0] - q[0]; return [x, m * (p[0] - x) - p[1]];
}
/** The multiples 1P, 2P, …, nP. @param {Curve} C @param {Pt} p @param {number} n */
export function multiples(C, p, n) { /** @type {(Pt | null)[]} */ const out = []; let q = /** @type {Pt | null} */ (null); for (let i = 0; i < n; i++) { q = plus(C, q, p); if (q && abs(q) > 1e6) q = null; out.push(q); } return out; }

/** Runs of points of the real curve up to x = to. @param {Curve} C @param {number} to @returns {Pt[][]} */
function branches(C, to) {
  const r = roots(C), side = (/** @type {number} */ from, /** @type {number} */ end, /** @type {boolean} */ closed, n = 90) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = closed ? from + (end - from) * (1 - Math.cos(Math.PI * t)) / 2 : from + (end - from) * t * t; return /** @type {Pt} */ ([x, Math.sqrt(Math.max(0, cubic(C, x)))]); });
  const whole = (/** @type {Pt[]} */ up) => [...[...up].reverse(), ...up.slice(1).map(([x, y]) => /** @type {Pt} */ ([x, -y]))], out = [], last = r[r.length - 1];
  if (r.length === 3) out.push(whole(side(r[0], r[1], true)));
  if (r.length === 2 && C.b > 0) out.push(whole(side(r[0], r[1], true)));
  if (last < to) out.push(whole(side(last, to, false)));
  return out;
}
/** A line cut at the box of a chart. @param {any} K @param {Pt} p @param {Pt} v @param {Pt} xs @param {Pt} ys @param {any} style */
function ray(K, p, v, [x0, x1], [y0, y1], style) {
  let s = -1e9, t = 1e9;
  for (const [c, d, lo, hi] of [[p[0], v[0], x0, x1], [p[1], v[1], y0, y1]]) { if (Math.abs(d) < 1e-12) { if (c < lo || c > hi) return; continue; } const a = (lo - c) / d, b = (hi - c) / d; s = Math.max(s, Math.min(a, b)); t = Math.min(t, Math.max(a, b)); }
  if (s < t) K.line([[p[0] + s * v[0], p[1] + s * v[1]], [p[0] + t * v[0], p[1] + t * v[1]]], style);
}
/** A run of points cut at the box of a chart. @param {any} K @param {Pt[]} zs @param {Pt} xs @param {Pt} ys @param {any} style */
function cut(K, zs, [x0, x1], [y0, y1], style) {
  /** @type {Pt[]} */ let run = [];
  for (const z of [...zs, null]) { if (z && z[0] >= x0 - 1e-9 && z[0] <= x1 + 1e-9 && z[1] >= y0 - 1e-9 && z[1] <= y1 + 1e-9) run.push(z); else { if (run.length > 1) K.line(run, style); run = []; } }
}

/** A chart with the real curve, and points that move along it from place to place. @param {any} fig @param {Curve} C @param {number} cx @param {number} cy @param {number} w @param {number} h @param {Pt} xs @param {Pt} ys @param {number[]} at the first coordinates of the places */
function stage(fig, C, cx, cy, w, h, xs, ys, at) {
  const K = chart(fig, cx, cy, w, h, xs, ys), r = roots(C), runs = branches(C, xs[1]);
  const inside = (/** @type {Pt | null} */ p) => !!p && p[0] >= xs[0] && p[0] <= xs[1] && p[1] >= ys[0] && p[1] <= ys[1];
  /** The places in order: down one side of a part of the curve and up the other. @type {Pt[][]} */
  const parts = (r.length === 3 ? [[r[0], r[1]], [r[2], Infinity]] : [[r[0], Infinity]]).map(([lo, hi]) => {
    const inner = at.filter((x) => x > lo + 1e-6 && x < hi - 1e-6), up = /** @type {Pt[]} */ (inner.map((x) => [x, Math.sqrt(cubic(C, x))])), down = up.map((p) => /** @type {Pt} */ (opposite(p)));
    return hi === Infinity ? [...down.reverse(), [lo, 0], ...up] : [[lo, 0], ...up, [hi, 0], ...down.reverse()];
  });
  const places = parts.flat().filter(inside), nearest = (/** @type {Pt} */ z) => places.reduce((m, p) => (abs(sub(K.at(p), z)) < abs(sub(K.at(m), z)) ? p : m));
  return {
    K, places, inside,
    curve(/** @type {number[]} */ xt, /** @type {number[]} */ yt, style = { stroke: 'var(--ink)', 'stroke-width': 2 }) { K.frame(xt, yt); for (const run of runs) cut(K, run, xs, ys, style); },
    line: (/** @type {Pt} */ p, /** @type {Pt} */ v, /** @type {any} */ style) => ray(K, p, v, xs, ys, style),
    /** The line through p and q, or the tangent. */
    through(/** @type {Pt} */ p, /** @type {Pt} */ q, /** @type {any} */ style) { const m = slope(C, p, q); ray(K, p, m === null ? [0, 1] : [1, m], xs, ys, style); },
    move(/** @type {string} */ key, /** @type {string} */ label, /** @type {Pt} */ p, /** @type {any} */ o, /** @type {(p: Pt) => void} */ go) {
      const part = parts.map((s) => s.filter(inside)).find((s) => s.some((q) => near(p, q))) ?? places, i = part.findIndex((q) => near(p, q)), n = part.length;
      K.plane.drag(key, label, K.at(p), { ok: () => true, step: 1, r: 7, say: () => fmt2(p), by: (/** @type {Pt} */ d) => K.at(part[(i + (d[0] + d[1] > 0 ? 1 : -1) + n) % n]), ...o }, (/** @type {Pt} */ z) => go(nearest(z)));
    },
  };
}
const fmt2 = (/** @type {Pt | null} */ p) => (!p ? 'O' : `(${num(p[0])}, ${num(p[1])})`);
const steps = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ d) => Array.from({ length: Math.round((to - from) / d) + 1 }, (_, i) => Math.round((from + i * d) * 1e6) / 1e6);

/** y² = x³ − 4x + 1, with the points (−2, 1), (−1, 2), (0, 1), (2, 1), (3, 4) and their opposites. */
export const TWO = { a: -4, b: 1 };
const TWO_AT = [...steps(-2, 0.2, 0.2), ...steps(2, 3.4, 0.2)];
const isOval = (/** @type {Pt | null} */ p) => !!p && p[0] < 1;

// ── Points modulo p ──────────────────────────────────────────────────────
const mod = (/** @type {number} */ x, /** @type {number} */ p) => ((x % p) + p) % p;
/** The affine points of y² = x³ + ax + b modulo p. @param {Curve} C @param {number} p @returns {Pt[]} */
export function points({ a, b }, p) { const out = /** @type {Pt[]} */ ([]); for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y - x ** 3 - a * x - b, p) === 0) out.push([x, y]); return out; }

// ── The square torus and y² = x³ − x ─────────────────────────────────────
export const SQUARE = { a: -1, b: 0 }, PERIOD = 2.622057554292119;
/** The point of y² = x³ − x that belongs to z = (s + it) · PERIOD: (℘, ℘′/2) as a sum over q = e^{−2π}. @param {Pt} z @returns {Pt | null} */
export function onCurve([s, t]) {
  s -= Math.floor(s + 1e-9); t -= Math.floor(t + 1e-9); if (Math.abs(s) < 1e-8 && Math.abs(t) < 1e-8) return null;
  const k = (2 * Math.PI) / PERIOD, one = /** @type {Pt} */ ([1, 0]), inv = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([x / (x * x + y * y), -y / (x * x + y * y)]);
  let p = /** @type {Pt} */ ([1 / 12, 0]), d = /** @type {Pt} */ ([0, 0]);
  for (let n = -6; n <= 6; n++) {
    const r = Math.exp(-2 * Math.PI * (n + t)), w = /** @type {Pt} */ ([r * Math.cos(2 * Math.PI * s), r * Math.sin(2 * Math.PI * s)]), i = inv(sub(one, w)), sq = mul(i, i);
    p = add(p, mul(w, sq)); d = add(d, mul(mul(w, add(one, w)), mul(sq, i)));
    if (n > 0) { const q = Math.exp(-2 * Math.PI * n); p[0] -= (2 * q) / (1 - q) ** 2; }
  }
  // (ik)² = −k² and (ik)³ = −ik³; ℘ and ℘′ are real for the points used here.
  return [-k * k * p[0], (k ** 3 * d[1]) / 2];
}

// ── Multiplying a lattice ────────────────────────────────────────────────
/** τ² = u + vτ for the lattices ℤ + ℤτ of the figure (for 'other' τ² = −∛4 is not in the lattice). @type {Record<string, { tau: Pt, sq: Pt | null }>} */
export const LATTICES = { squares: { tau: [0, 1], sq: [-1, 0] }, triangles: { tau: [0.5, Math.sqrt(3) / 2], sq: [-1, 1] }, other: { tau: [0, Math.cbrt(2)], sq: null } };
/** Does the number m + nτ multiply the lattice into itself? @param {string} l @param {Pt} c */
export const keeps = (l, [, n]) => n === 0 || LATTICES[l].sq !== null;

// ── Multiples of (3, 5) on y² = x³ − 2, exactly ──────────────────────────
const gcd = (/** @type {bigint} */ a, /** @type {bigint} */ b) => { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) [a, b] = [b, a % b]; return a; };
/** @typedef {[bigint, bigint]} Q  a reduced fraction */
const frac = (/** @type {bigint} */ n, /** @type {bigint} */ d) => { const g = gcd(n, d) * (d < 0n ? -1n : 1n); return /** @type {Q} */ ([n / g, d / g]); };
/** The first coordinates of nP for n = 1, …, k, as fractions. @param {number} k */
export function tower(k) {
  const minus = (/** @type {Q} */ [a, b], /** @type {Q} */ [c, d]) => frac(a * d - c * b, b * d), times = (/** @type {Q} */ [a, b], /** @type {Q} */ [c, d]) => frac(a * c, b * d), over = (/** @type {Q} */ [a, b], /** @type {Q} */ [c, d]) => frac(a * d, b * c);
  const px = /** @type {Q} */ ([3n, 1n]), py = /** @type {Q} */ ([5n, 1n]); let x = px, y = py; const out = [x];
  for (let n = 2; n <= k; n++) { const m = n === 2 ? /** @type {Q} */ (frac(27n, 10n)) : over(minus(y, py), minus(x, px)), nx = minus(minus(times(m, m), x), px), ny = minus(times(m, minus(px, nx)), py); x = nx; y = ny; out.push(x); }
  return out;
}
const long = (/** @type {bigint} */ x) => String(x).replace('-', '−'), digits = (/** @type {bigint} */ x) => String(x < 0n ? -x : x).length;
const TOWER = tower(12);

export const FIGURES = {
  // The parameters a and b, and the real curve.
  shape: {
    height: 310,
    desc: 'Left, the plane of the pairs (a, b) with a movable pair and the line on which the curve is singular. Right, the real points of the curve with these a and b.',
    draw(fig) {
      const A = fig.plane(145, 135, 36, 3.5, 3.5), xs = /** @type {Pt} */ ([-3, 3]), ys = /** @type {Pt} */ ([-5, 5]), K = chart(fig, 435, 135, 252, 252, xs, ys); let c = /** @type {Pt} */ ([1, 1]);
      const C = () => ({ a: c[0], b: c[1] }), D = () => disc(C()), change = () => { goals.update(); draw(); };
      const EDGE = [1, -1].map((s) => Array.from({ length: 61 }, (_, i) => { const a = -3.5 * (i / 60); return /** @type {Pt} */ ([a, s * Math.sqrt((-4 * a ** 3) / 27)]); }));
      function draw() {
        fig.clear(); for (const e of EDGE) A.path(e, { stroke: 'var(--pink)', 'stroke-width': 2 }); A.text([3.5, 0], 'a', { fill: 'var(--mute)' }, -9, -5); A.text([0, 3.5], 'b', { fill: 'var(--mute)' }, 11, 15);
        A.drag('c', 'the pair (a, b)', c, { ok: box(3), step: 0.5, say: (/** @type {Pt} */ z) => `a = ${num(z[0])}, b = ${num(z[1])}` }, (/** @type {Pt} */ z) => { c = z; change(); });
        K.frame([-2, -1, 0, 1, 2], [-4, -2, 0, 2, 4]); for (const run of branches(C(), 3)) cut(K, run, xs, ys, { stroke: 'var(--ink)', 'stroke-width': 2.5 });
        roots(C()).forEach((x) => K.dot([x, 0], 3.5, 'var(--blue)')); if (D() === 0) K.dot([c[0] ? (-3 * c[1]) / (2 * c[0]) : 0, 0], 6, 'var(--pink)');
        fig.write(145, 286, `a = ${num(c[0])}, b = ${num(c[1])}`, { ...THICK, fill: 'var(--yellow)' }); fig.write(435, 286, `4a^3 + 27b^2 = ${num(D())}`, { fill: 'var(--pink)' }); fig.write(290, 308, D() === 0 ? 'the curve is not smooth at the pink point' : D() < 0 ? 'smooth, with two parts' : 'smooth, with one part', THICK);
      }
      const setup = () => { c = [1, 1]; }, now = () => (D() === 0 ? 'this curve is not smooth.' : D() < 0 ? 'this curve is smooth, with one oval.' : 'this curve is smooth, without an oval.');
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Find a smooth curve that has an oval.', setup, check: () => D() < 0 || now(), hint: 'The curve meets the $x$-axis where $x^3+ax+b=0$. How many such points does an oval need?', why: 'If $4a^3+27b^2\\lt0$, then $x^3+ax+b$ has three real roots. It is positive between the first two, and to the right of the third.' },
          { goal: 'Find a curve that crosses itself.', setup, check: () => (D() === 0 && c[1] > 0) || (D() === 0 ? 'this curve is not smooth, but it does not cross itself.' : now()), hint: 'The curve must be on the pink line. Not every point of that line is right.', why: '$x^3-3x+2=(x-1)^2(x+2)$. Near $x=1$ the curve looks like $y=\\pm\\sqrt3\\,(x-1)$, two lines that cross. For $b=-2$ the double root is a single point beside the curve, and for $a=b=0$ there is a sharp point.' },
          { goal: 'Find a smooth curve that has two ovals.', setup, impossible: true, check: () => now(), why: 'Two ovals would meet the $x$-axis in four points, and the part that goes to infinity in one more. But a cubic has at most three roots.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The point at infinity in two charts.
  infinity: {
    height: 320,
    desc: 'One curve in two charts: left with the coordinates x and y, right with u = x/y and w = 1/y. A point runs along the curve, and a vertical line x = c is drawn in both charts.',
    draw(fig) {
      const C = { a: -1, b: 1 }, r = roots(C)[0], B = /** @type {Pt} */ ([-3, 5]), Y = /** @type {Pt} */ ([-6, 6]), V = /** @type {Pt} */ ([-1.5, 1.5]), L = chart(fig, 145, 130, 252, 246, B, Y), R = chart(fig, 435, 130, 246, 246, V, V);
      const si = fig.control('in-s', -6), so = fig.control('in-s-v'), ci = fig.control('in-c', 2), co = fig.control('in-c-v'), s = () => +si.value / 10, c = () => +ci.value / 2, change = () => { goals.update(); draw(); };
      for (const el of [si, ci]) el.addEventListener('input', change);
      /** The place s of the curve: s = 0 is the point at infinity, and s = ±1 the point with y = 0. */
      const x = (/** @type {number} */ k) => r + 1 / (k * k) - 1, y = (/** @type {number} */ k) => Math.sign(k) * Math.sqrt(Math.max(0, cubic(C, x(k))));
      const far = (/** @type {number} */ k) => /** @type {Pt | null} */ (!k ? [0, 0] : y(k) ? [x(k) / y(k), 1 / y(k)] : null);
      const RIGHT = /** @type {Pt[]} */ (Array.from({ length: 397 }, (_, i) => far((i - 198) / 200)).filter(Boolean)), meets = () => cubic(C, c()) >= 0;
      function draw() {
        fig.clear(); so.textContent = s() ? '' : 'at infinity'; co.textContent = 'c = ' + num(c()); const style = { stroke: 'var(--ink)', 'stroke-width': 2 }, vert = { stroke: 'var(--violet)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' };
        L.frame([-2, 0, 2, 4], [-4, -2, 0, 2, 4]); R.frame([-1, 0, 1], [-1, 0, 1]);
        ray(L, [c(), 0], [0, 1], B, Y, vert); ray(R, [0, 0], [c(), 1], V, V, vert);
        for (const run of branches(C, 5)) cut(L, run, B, Y, style); cut(R, RIGHT, V, V, style);
        L.text([5, 0], 'x', { fill: 'var(--mute)' }, -9, -5); L.text([0, 6], 'y', { fill: 'var(--mute)' }, 11, 15); R.text([1.5, 0], 'u', { fill: 'var(--mute)' }, -9, 15); R.text([0, 1.5], 'w', { fill: 'var(--mute)' }, 12, 15);
        R.dot([0, 0], 4, 'var(--pink)'); R.text([0, 0], 'O', { ...THICK, fill: 'var(--pink)' }, 12, 18);
        const p = s() ? /** @type {Pt} */ ([x(s()), y(s())]) : null, q = far(s()), inL = !!p && p[0] <= 5 && Math.abs(p[1]) <= 6, inR = !!q && Math.max(Math.abs(q[0]), Math.abs(q[1])) <= 1.5;
        if (inL) L.dot(/** @type {Pt} */ (p), 7, 'var(--yellow)'); if (inR) R.dot(/** @type {Pt} */ (q), 7, 'var(--yellow)');
        fig.write(145, 276, p ? (inL ? '(x, y) = ' + fmt2(p) : 'the point is outside') : 'the point is not here', { fill: 'var(--yellow)' }); fig.write(435, 276, q ? (inR ? '(u, w) = (' + num(q[0], 3) + ', ' + num(q[1], 3) + ')' : 'the point is outside') : 'the point is not here', { fill: 'var(--yellow)' });
        fig.write(290, 306, meets() ? 'the violet line meets O and two points' : 'the violet line meets only O', THICK);
      }
      const setup = () => { si.value = -6; ci.value = 2; };
      const goals = fig.goals({
        state: () => [s(), c()],
        targets: [
          { goal: 'Move the yellow point to a place that the left picture does not have.', setup, check: () => s() === 0 || (Math.abs(x(s())) > 5 || Math.abs(y(s())) > 6 ? 'this point is only outside the frame. It has coordinates $x$ and $y$.' : 'the left picture shows this point.'), hint: 'Follow the lower end of the curve in the left picture. Where is the point in the right picture?', why: 'In the right picture the curve runs through $O=(0,0)$ without a gap. So the lower end and the upper end of the left curve meet in one point.' },
          { goal: 'Find a violet line that meets the curve in $O$ only.', setup, check: () => !meets() || 'the line meets the curve in other points too.', hint: 'Where is there no point of the curve in the left picture?', why: 'For $c$ to the left of the curve, $y^2=c^3-c+1$ is negative, and there is no real $y$. Over the complex numbers there would be two.' },
          { goal: 'Find a violet line that does not meet the curve in $O$.', setup, impossible: true, check: () => (meets() ? 'the line meets the curve in $O$ and in two other points.' : 'the line meets the curve in $O$ only.'), why: 'In the right picture the line $x=c$ is $u=cw$, and it runs through $(0,0)$ for every $c$. All vertical lines meet in the point $O$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Chord and tangent.
  chord: {
    height: 320, last: 196,
    desc: 'The curve y² = x³ − 4x + 1 with two movable points P and Q, the line through them, its third point on the curve, and the reflection of this point.',
    draw(fig) {
      const xs = /** @type {Pt} */ ([-3, 5]), ys = /** @type {Pt} */ ([-6, 6]), G = stage(fig, TWO, 145, 145, 268, 276, xs, ys, TWO_AT), { K } = G, P0 = /** @type {Pt} */ ([-1, 2]), Q0 = /** @type {Pt} */ ([0, 1]); let p = P0, q = Q0;
      const sum = () => plus(TWO, p, q), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const w = lines(fig, 310), s = sum(), r = opposite(s), same = near(p, q); G.curve([-2, 0, 2, 4], [-4, -2, 0, 2, 4]);
        G.through(p, q, { stroke: 'var(--violet)', 'stroke-width': 2 }); if (s) G.line(s, [0, 1], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        if (G.inside(r)) K.dot(/** @type {Pt} */ (r), 6, 'var(--violet)'); if (G.inside(s)) K.dot(/** @type {Pt} */ (s), 7, 'var(--green)');
        G.move('q', 'the point Q', q, { color: 'var(--blue)', r: 9 }, (/** @type {Pt} */ z) => { q = z; change(); }); G.move('p', 'the point P', p, { r: same ? 5 : 7 }, (/** @type {Pt} */ z) => { p = z; change(); });
        w(44, 'P = ' + fmt2(p), bold('yellow')); w(68, 'Q = ' + fmt2(q), bold('blue')); w(108, same ? 'violet: the tangent at P' : 'violet: the line through P and Q', ink('violet')); w(132, 'third point: ' + fmt2(r), ink('violet')); w(172, 'P + Q = ' + fmt2(s), bold('green')); w(196, s && !G.inside(s) ? 'this is outside the picture' : '');
      }
      const setup = () => { p = P0; q = Q0; }, now = () => '$P+Q=' + fmt2(sum()).replaceAll('−', '-') + '$.';
      const goals = fig.goals({
        state: () => [p, q],
        targets: [
          { goal: 'Find two different points $P$ and $Q$ with $P+Q=O$.', setup, check: () => (near(p, q) ? '$P$ and $Q$ are the same point.' : sum() === null || now()), hint: 'Which lines run through $O$?', why: 'The line through $P$ and $Q$ is vertical, so its third point is $O$. The point $(x,-y)$ is the opposite of $(x,y)$.' },
          { goal: 'Find a point $P$ with $P+P=O$. Put $Q$ on $P$.', setup, check: () => (!near(p, q) ? '$P$ and $Q$ are not the same point.' : sum() === null || now()), hint: 'When $P=Q$, the line is the tangent. Where is it vertical?', why: 'The tangent is vertical where $y=0$. This curve has three such points, and with $O$ they form a group of four elements.' },
          { goal: 'Put $P$ and $Q$ both on the right part of the curve, so that $P+Q$ lies on the oval.', setup, impossible: true, check: () => (isOval(p) || isOval(q) ? '$P$ and $Q$ are not both on the right part.' : now()), why: 'A line that enters the oval must also leave it. So it meets the oval in no point or in two points, never in one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // (P + Q) + R and P + (Q + R).
  three: {
    height: 320,
    desc: 'The curve y² = x³ − 4x + 1 with three movable points P, Q and R, the points P + Q and Q + R, and the lines that give (P + Q) + R and P + (Q + R).',
    draw(fig) {
      const xs = /** @type {Pt} */ ([-3, 5]), ys = /** @type {Pt} */ ([-6, 6]), G = stage(fig, TWO, 145, 145, 268, 276, xs, ys, TWO_AT), { K } = G, START_AT = /** @type {Pt[]} */ ([[-2, 1], [3, 4], [0, -1]]); let [p, q, r] = START_AT;
      const left = () => plus(TWO, plus(TWO, p, q), r), right = () => plus(TWO, p, plus(TWO, q, r)), change = () => { goals.update(); draw(); };
      const big = (/** @type {Pt | null} */ z) => !z || abs(z) > 1e5, same = () => { const a = left(), b = right(); return big(a) ? big(b) : !!b && near(/** @type {Pt} */ (a), b, 1e-4 * (1 + abs(b))); };
      function draw() {
        fig.clear(); const w = lines(fig, 310), a = plus(TWO, p, q), b = plus(TWO, q, r), s = big(left()) ? null : left(); G.curve([-2, 0, 2, 4], [-4, -2, 0, 2, 4]);
        if (a) G.through(a, r, { stroke: 'var(--violet)', 'stroke-width': 2 }); if (b) G.through(p, b, { stroke: 'var(--cyan)', 'stroke-width': 2, 'stroke-dasharray': '7 4' });
        if (G.inside(a)) K.dot(/** @type {Pt} */ (a), 5, 'var(--violet)'); if (G.inside(b)) K.dot(/** @type {Pt} */ (b), 5, 'var(--cyan)'); const t = opposite(s); if (G.inside(t)) K.plane.ring(K.at(/** @type {Pt} */ (t)), 9, { stroke: 'var(--mute)', 'stroke-width': 2 }); if (G.inside(s)) K.dot(/** @type {Pt} */ (s), 7, 'var(--green)');
        for (const [key, z, color, go] of /** @type {[string, Pt, string, (z: Pt) => void][]} */ ([['r', r, 'pink', (z) => { r = z; }], ['q', q, 'blue', (z) => { q = z; }], ['p', p, 'yellow', (z) => { p = z; }]])) G.move(key, `the point ${key.toUpperCase()}`, z, { color: `var(--${color})` }, (/** @type {Pt} */ v) => { go(v); change(); });
        w(40, 'P = ' + fmt2(p), bold('yellow')); w(64, 'Q = ' + fmt2(q), bold('blue')); w(88, 'R = ' + fmt2(r), bold('pink')); w(124, 'P + Q = ' + fmt2(a), ink('violet')); w(148, 'Q + R = ' + fmt2(b), ink('cyan')); w(184, '(P + Q) + R = ' + fmt2(s)); w(208, 'P + (Q + R) = ' + fmt2(big(right()) ? null : right())); w(244, same() ? 'the two sums agree' : 'the two sums differ', bold('green'));
      }
      const setup = () => { [p, q, r] = START_AT; }, twice = () => (near(p, q) || near(q, r) || near(p, r)) && 'two of the points are the same.', now = () => 'the sum is $' + fmt2(big(left()) ? null : left()).replaceAll('−', '-') + '$.';
      const goals = fig.goals({
        state: () => [p, q, r],
        targets: [
          { goal: 'Find three different points with $P+Q+R=O$.', setup, check: () => twice() || big(left()) || now(), hint: 'What does $P+Q=-R$ say about the line through $P$ and $Q$?', why: '$P+Q=-R$ means that $R$ is the third point on the line through $P$ and $Q$. So the sum of three points is $O$ exactly if they lie on one line.' },
          { goal: 'Find three different points with $P+Q+R=Q$.', setup, check: () => twice() || (!big(left()) && near(/** @type {Pt} */ (left()), q, 1e-6)) || now(), hint: 'What must $P+R$ be?', why: 'We may change the order and the brackets: $P+Q+R=(P+R)+Q$. This is $Q$ exactly if $P+R=O$, so if $R=-P$.' },
          { goal: 'Find three points for which the two sums differ.', setup, impossible: true, check: () => (same() ? 'the two sums agree.' : 'the two sums differ.'), why: 'The violet line and the dashed line always meet on the curve. This is a theorem: the addition is associative. The picture shows many examples, but it is not a proof.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Multiples of a point on y² = x³ + 1.
  multiples: {
    height: 320,
    desc: 'The curve y² = x³ + 1 with a movable point P and its multiples 2P, 3P and so on, joined in order.',
    draw(fig) {
      const C = { a: 0, b: 1 }, xs = /** @type {Pt} */ ([-2, 4]), ys = /** @type {Pt} */ ([-5, 5]), G = stage(fig, C, 145, 145, 268, 276, xs, ys, [...steps(-0.8, 2.6, 0.2)]), { K } = G, P0 = /** @type {Pt} */ (G.places.find((z) => z[0] === 1 && z[1] > 0)); let p = P0;
      const all = () => multiples(C, p, 12), order = () => all().findIndex((z) => !z) + 1, change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const w = lines(fig, 310), m = all(), n = order(), shown = m.slice(0, n ? n - 1 : 7); G.curve([-1, 0, 1, 2, 3], [-4, -2, 0, 2, 4]);
        for (let i = 1; i < shown.length; i++) { const a = shown[i - 1], b = shown[i]; if (G.inside(a) && G.inside(b)) K.line([a, b], { stroke: 'var(--green)', 'stroke-width': 1.2 }); }
        shown.forEach((z, i) => { if (!i || !G.inside(z)) return; K.dot(/** @type {Pt} */ (z), 5, 'var(--green)'); K.text(/** @type {Pt} */ (z), String(i + 1), { fill: 'var(--green)', 'font-size': 13, 'font-weight': 700 }, /** @type {Pt} */ (z)[1] < 0 ? 12 : -12, /** @type {Pt} */ (z)[1] < 0 ? 14 : -4); });
        G.move('p', 'the point P', p, {}, (/** @type {Pt} */ z) => { p = z; change(); });
        w(40, 'P = ' + fmt2(p), bold('yellow')); m.slice(1, 6).forEach((z, i) => { if (!n || i + 2 <= n) w(72 + 24 * i, `${i + 2}P = ` + fmt2(z), ink('green')); }); w(208, n ? `P has the order ${n}` : 'no multiple up to 12P is O', BOLD);
      }
      const setup = () => { p = P0; }, now = () => (order() ? `the order of $P$ is $${order()}$.` : 'no multiple up to $12P$ is $O$.');
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Find a point of order $3$: $3P=O$, but $P\\ne O$.', setup, check: () => order() === 3 || now(), hint: '$3P=O$ means $2P=-P$. Then the tangent at $P$ has its third point also at $P$.', why: 'At $(0,1)$ the tangent $y=1$ meets the curve where $x^3=0$, three times in the same point. Such a point is an inflection point of the curve.' },
          { goal: 'Find a point of order $6$.', setup, check: () => order() === 6 || now(), hint: 'Try the points with whole coordinates.', why: 'For $P=(2,3)$ we get $2P=(0,1)$, $3P=(-1,0)$, $4P=(0,-1)$ and $5P=(2,-3)$. These five points and $O$ are all rational points of this curve.' },
          { goal: 'Find a point with $2P=O$ that is not on the $x$-axis.', setup, impossible: true, check: () => (Math.abs(p[1]) < 1e-9 ? '$P$ is on the $x$-axis.' : now()), why: '$2P=O$ means $P=-P$, so $(x,y)=(x,-y)$. This is only possible for $y=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Counting points modulo p.
  finite: {
    height: 300,
    desc: 'The grid of the pairs (x, y) modulo a prime p, with the solutions of y² = x³ + ax + b marked.',
    draw(fig) {
      const P = fig.plane(145, 135, 250, 0.52, 0.52, true), ai = fig.control('fi-a', 1), ao = fig.control('fi-a-v'), bi = fig.control('fi-b', 1), bo = fig.control('fi-b-v'); let p = 7;
      const change = () => { goals.update(); draw(); }, btn = fig.choice('fi-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), C = () => ({ a: mod(+ai.value, p), b: mod(+bi.value, p) }), smooth = () => mod(disc(C()), p) !== 0, count = () => points(C(), p).length + 1;
      for (const el of [ai, bi]) el.addEventListener('input', change);
      function draw() {
        btn(); fig.clear(); const w = lines(fig, 310), { a, b } = C(), half = (p - 1) / 2, u = 1 / p, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([(x - half) * u, (y > half ? y - p : y) * u]); ao.textContent = 'a = ' + a; bo.textContent = 'b = ' + b;
        P.path([[-0.52, -0.52], [0.52, -0.52], [0.52, 0.52], [-0.52, 0.52]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); P.path([[-0.52, 0], [0.52, 0]], { stroke: 'var(--line)', 'stroke-width': 1 });
        for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) P.dot(at(x, y), 2, 'var(--mute)'); for (const [x, y] of points(C(), p)) P.dot(at(x, y), 7, 'var(--yellow)');
        const n = count(); w(40, `y^2 = x^3${a ? ` + ${a === 1 ? '' : a}x` : ''}${b ? ' + ' + b : ''} modulo ${p}`, BOLD);
        if (!smooth()) { w(76, '4a^3 + 27b^2 = 0 modulo ' + p + ':'); w(100, 'the curve is not smooth'); return; }
        w(76, `points in the grid: ${n - 1}`, ink('yellow')); w(100, `with O: ${n}`, bold('yellow')); w(140, `p + 1 = ${p + 1}`); w(164, `a_p = p + 1 − ${n} = ${num(p + 1 - n)}`); w(188, `2√p = ${num(2 * Math.sqrt(p))}`);
      }
      const setup = () => { p = 7; ai.value = 1; bi.value = 1; }, own = () => (p !== 7 ? 'this is another prime.' : !smooth() && 'this curve is not smooth.'), now = () => `the curve has $${count()}$ points.`;
      const goals = fig.goals({
        state: () => [p, +ai.value, +bi.value],
        targets: [
          { goal: 'Take $p=7$. Find a smooth curve with exactly $p+1=8$ points.', setup, check: () => own() || count() === 8 || now(), hint: 'For which $b$ do $x$ and $-x$ give opposite values?', why: 'For $b=0$ the values for $x$ and $-x$ are opposite. Modulo $7$ the number $-1$ is not a square, so exactly one of two opposite values other than $0$ is a square.' },
          { goal: 'Take $p=7$. Find a curve with $13$ points.', setup, check: () => own() || count() === 13 || now(), hint: 'Take $a=0$. The cubes modulo $7$ are only $0,1,-1$, and the squares are $0,1,2,4$.', why: 'Take $y^2=x^3+3$. For $x=0$ the value is $3$, and this is not a square. For the six other $x$ the value is $4$ or $2$, and both are squares. So we get $6\\cdot2=12$ points, and $O$.' },
          { goal: 'Take $p=7$. Find a smooth curve with $14$ points or more.', setup, impossible: true, check: () => own() || now(), why: 'Hasse proved $|a_p|\\le2\\sqrt p$. For $p=7$ there are at most $8+5=13$ points. You could also try all $49$ pairs $(a,b)$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Curves with the same j.
  jvalue: {
    height: 330,
    desc: 'Left, the plane of the pairs (a, b) with a movable pair, a fixed pair and all pairs with the same j as the fixed one. Right, the real points of the two curves.',
    draw(fig) {
      const A = chart(fig, 145, 135, 252, 252, [-6, 6], [-11, 11]), xs = /** @type {Pt} */ ([-4, 4]), ys = /** @type {Pt} */ ([-7, 7]), K = chart(fig, 435, 135, 252, 252, xs, ys), E0 = { a: -1, b: 1 }; let c = /** @type {Pt} */ ([2, 3]);
      const C = () => ({ a: c[0], b: c[1] }), smooth = () => disc(C()) !== 0, j = (/** @type {Curve} */ E) => (1728 * 4 * E.a ** 3) / disc(E), same = () => c[0] ** 3 * E0.b ** 2 === E0.a ** 3 * c[1] ** 2, own = () => c[0] === E0.a && c[1] === E0.b, real = () => same() && c[1] * E0.b > 0, change = () => { goals.update(); draw(); };
      const ORBIT = [1, -1].map((s) => /** @type {Pt[]} */ (Array.from({ length: 61 }, (_, i) => { const u2 = (Math.cbrt(11) * i) / 60; return [E0.a * u2 * u2, s * E0.b * u2 ** 3]; })));
      function draw() {
        fig.clear(); A.frame([-4, -2, 0, 2, 4], [-8, -4, 0, 4, 8]); for (const o of ORBIT) A.line(o, { stroke: 'var(--blue)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        A.text([6, 0], 'a', { fill: 'var(--mute)' }, -9, -5); A.text([0, 11], 'b', { fill: 'var(--mute)' }, 11, 15); A.dot([E0.a, E0.b], 6, 'var(--blue)');
        A.plane.drag('c', 'the pair (a, b)', A.at(c), { ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 5 * 21 + 1e-6 && Math.abs(z[1]) <= 10 * (252 / 22) + 1e-6, step: [21, 252 / 22], r: 7, say: () => `a = ${num(c[0])}, b = ${num(c[1])}` }, (/** @type {Pt} */ z) => { c = [Math.round(z[0] / 21), Math.round(z[1] / (252 / 22))]; change(); });
        K.frame([-2, 0, 2], [-6, -3, 0, 3, 6]); for (const run of branches(E0, 4)) cut(K, run, xs, ys, { stroke: 'var(--blue)', 'stroke-width': 2 }); for (const run of branches(C(), 4)) cut(K, run, xs, ys, { stroke: 'var(--yellow)', 'stroke-width': 2 });
        fig.write(145, 286, 'blue: a = −1, b = 1', { fill: 'var(--blue)' }); fig.write(145, 310, `yellow: a = ${num(c[0])}, b = ${num(c[1])}`, { fill: 'var(--yellow)' }); fig.write(435, 286, 'j = ' + num(j(E0), 1), { fill: 'var(--blue)' }); fig.write(435, 310, smooth() ? 'j = ' + num(j(C()), 1) : 'not smooth: no j', { fill: 'var(--yellow)' });
      }
      const setup = () => { c = [2, 3]; }, no = () => (own() ? 'this is the blue curve itself.' : !smooth() && 'this curve is not smooth.'), now = () => '$j=' + num(j(C()), 1).replace('−', '-') + '$.';
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Find another curve that we get from the blue one by $x\\mapsto u^2x$, $y\\mapsto u^3y$ with a real number $u$.', setup, check: () => no() || (!same() ? now() : real() || 'the number $j$ is right, but here $u^2$ is negative.'), hint: 'The new numbers are $u^4a$ and $u^6b$. Try $u^2=2$.', why: 'With $u^2=2$ the numbers become $4\\cdot(-1)=-4$ and $8\\cdot1=8$. The curve is only stretched.' },
          { goal: 'Find a curve with the same $j$ that we cannot get in this way with a real $u$.', setup, check: () => no() || (!same() ? now() : !real() || 'this is possible with a real $u$.'), hint: 'What happens to $u^4$ and $u^6$ if $u^2=-1$?', why: 'With $u=i$ we have $u^4=1$ and $u^6=-1$, so $b$ changes its sign. Over the complex numbers the two curves are isomorphic, over the real numbers they are not.' },
          { goal: 'Find a smooth curve that has an oval, and for which $j\\lt1728$ and $j\\gt0$.', setup, impossible: true, check: () => no() || (disc(C()) > 0 ? 'this curve has no oval.' : now()), why: 'For $0\\lt j\\lt1728$ the numbers $4a^3$ and $4a^3+27b^2$ must have the same sign, and the second one must be further from $0$. Then both are positive, and the curve has only one part.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The square torus and its curve.
  torus: {
    height: 320,
    desc: 'Left, a square whose opposite sides are glued, with two movable points z and w and their sum. Right, the points of the curve y² = x³ − x that belong to them.',
    draw(fig) {
      const T = chart(fig, 145, 130, 230, 230, [-0.1, 1.1], [-0.1, 1.1]), xs = /** @type {Pt} */ ([-1.6, 3]), ys = /** @type {Pt} */ ([-4, 4]), K = chart(fig, 435, 130, 250, 246, xs, ys); let z = /** @type {Pt} */ ([9, 0]), w = /** @type {Pt} */ ([5, 1]);
      const put = (/** @type {Pt} */ [s, t]) => /** @type {Pt} */ ([s / 24, t / 2]), sum = () => /** @type {Pt} */ ([(z[0] + w[0]) % 24, (z[1] + w[1]) % 2]), change = () => { goals.update(); draw(); }, inside = (/** @type {Pt | null} */ p) => !!p && p[0] <= xs[1] && Math.abs(p[1]) <= ys[1], px = 230 / 1.2;
      function draw() {
        fig.clear(); T.plane.path([[-115, -115], [115, -115], [115, 115], [-115, 115]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        T.line([[0, 0], [1, 0], [1, 1], [0, 1]], { close: 1, stroke: 'var(--mute)', 'stroke-width': 1.5, fill: wash('violet', 10) }); T.line([[0, 0], [1, 0]], { stroke: 'var(--ink)', 'stroke-width': 3 }); T.line([[0, 0.5], [1, 0.5]], { stroke: 'var(--pink)', 'stroke-width': 3 });
        T.text([0, 0], '0', TICK, 9, -9); T.text([1, 0], 'ω', TICK, -10, -9); T.text([0, 1], 'iω', TICK, 12, 17);
        K.frame([-1, 0, 1, 2], [-3, -2, -1, 0, 1, 2, 3]); const [oval, rest] = branches(SQUARE, 3); cut(K, oval, xs, ys, { stroke: 'var(--pink)', 'stroke-width': 2.5 }); cut(K, rest, xs, ys, { stroke: 'var(--ink)', 'stroke-width': 2.5 });
        const [p, q, s] = [z, w, sum()].map((v) => onCurve(put(v))), v = onCurve(put([(48 - z[0] - w[0]) % 24, (z[1] + w[1]) % 2])), end = p && q ? (near(p, q, 1e-6) ? v : q) : null;
        if (p && end && !near(p, end, 1e-6)) ray(K, p, sub(end, p), xs, ys, { stroke: 'var(--violet)', 'stroke-width': 1.2 }); else if (p && q && near(p, q, 1e-6)) G2(p);
        T.dot(put(sum()), 8, 'var(--green)'); for (const [pt, color, r] of /** @type {[Pt | null, string, number][]} */ ([[s, 'green', 8], [q, 'blue', 7], [p, 'yellow', 5]])) if (inside(pt)) K.dot(/** @type {Pt} */ (pt), r, `var(--${color})`);
        for (const [key, at, color, r, go] of /** @type {[string, Pt, string, number, (v: Pt) => void][]} */ ([['w', w, 'blue', 8, (c) => { w = c; }], ['z', z, 'yellow', 6, (c) => { z = c; }]])) {
          const o = T.at(put(at)), back = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([Math.round(((x + 115) / 230 * 1.2 - 0.1) * 24), Math.round(((y + 115) / 230 * 1.2 - 0.1) * 2)]);
          const own = (/** @type {Pt} */ c) => c[0] >= 0 && c[0] <= 23 && (c[1] === 0 || c[1] === 1);
          T.plane.drag(key, `the point ${key}`, o, { ok: (/** @type {Pt} */ e) => own(back(e)), step: 1, r, color: `var(--${color})`, say: () => name(at), by: (/** @type {Pt} */ d) => { const c = /** @type {Pt} */ ([(at[0] + d[0] + 24) % 24, at[1] + d[1]]); return T.at(put(own(c) ? c : at)); } }, (/** @type {Pt} */ e) => { go(back(e)); change(); });
        }
        fig.write(145, 270, 'z = ' + name(z), { fill: 'var(--yellow)' }); fig.write(145, 292, 'w = ' + name(w), { fill: 'var(--blue)' }); fig.write(145, 314, 'z + w = ' + name(sum()), { ...THICK, fill: 'var(--green)' });
        fig.write(435, 270, 'P = ' + fmt2(p), { fill: 'var(--yellow)' }); fig.write(435, 292, 'Q = ' + fmt2(q), { fill: 'var(--blue)' }); fig.write(435, 314, 'P + Q = ' + fmt2(s), { ...THICK, fill: 'var(--green)' });
      }
      /** The tangent at a point where the line through P, Q and the third point has only one place. */
      const G2 = (/** @type {Pt} */ p) => { const m = slope(SQUARE, p, p); ray(K, p, m === null ? [0, 1] : [1, m], xs, ys, { stroke: 'var(--violet)', 'stroke-width': 1.2 }); };
      const name = (/** @type {Pt} */ [s, t]) => { const g = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; }, k = g(s, 24), r = s ? (s / k === 1 ? '' : s / k) + 'ω' + (24 / k === 1 ? '' : '/' + 24 / k) : ''; return t ? (r ? r + ' + ' : '') + 'iω/2' : r || '0'; };
      const setup = () => { z = [9, 0]; w = [5, 1]; }, tidy = (/** @type {Pt} */ v) => name(v).replaceAll('ω', '\\omega '), now = () => '$z+w=' + tidy(sum()) + '$.';
      const goals = fig.goals({
        state: () => [z, w],
        targets: [
          { goal: 'Put $z$ and $w$ at different points of the pink line, so that $P+Q=O$.', setup, check: () => (!z[1] || !w[1] ? '$z$ and $w$ are not both on the pink line.' : near(z, w) ? '$z$ and $w$ are the same point.' : near(sum(), [0, 0]) || now()), hint: 'The point $O$ belongs to $z=0$, and also to every corner of the square.', why: 'The sum of $z$ and $w$ must be a corner. For example, $\\frac\\omega3+\\frac{i\\omega}2$ and $\\frac{2\\omega}3+\\frac{i\\omega}2$ have the sum $\\omega+i\\omega$. The points $P$ and $Q$ are opposite.' },
          { goal: 'Find a $z\\ne0$ with $3z=0$ on the torus.', setup, check: () => (!z[0] && !z[1] ? 'this is $z=0$.' : ((3 * z[0]) % 24 === 0 && z[1] === 0) || '$z=' + tidy(z) + '$, and $3z$ is not a corner.'), hint: 'A whole multiple of $\\omega$ is $0$ on the torus.', why: '$z=\\frac\\omega3$ or $z=\\frac{2\\omega}3$. On the curve these are points of order $3$. On the torus we find them by division, without any tangent.' },
          { goal: 'Put $z$ and $w$ on the pink line, so that $z+w$ is also on the pink line.', setup, impossible: true, check: () => (!z[1] || !w[1] ? '$z$ and $w$ are not both on the pink line.' : now()), why: '$\\frac{i\\omega}2+\\frac{i\\omega}2=i\\omega$, and this height is the same as $0$. So the sum of two points of the oval always lies on the other part of the curve.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Numbers that multiply a lattice into itself.
  cm: {
    height: 310,
    desc: 'A lattice of small grey points with a movable number α of the lattice, and the points of α times the lattice as rings.',
    draw(fig) {
      const P = fig.plane(145, 145, 40, 3.3, 3.3, true); let l = 'squares', c = /** @type {Pt} */ ([2, 0]);
      const change = () => { goals.update(); draw(); }, btn = fig.choice('cm-l', () => l, (/** @type {string} */ v) => { l = v; c = [2, 0]; change(); }), put = (/** @type {Pt} */ [m, n], k = l) => add([m, 0], mul([n, 0], LATTICES[k].tau)), index = () => { const [x, y] = put(c); return Math.round(x * x + y * y); };
      const back = (/** @type {Pt} */ [x, y]) => { const n = Math.round(y / LATTICES[l].tau[1]); return /** @type {Pt} */ ([Math.round(x - n * LATTICES[l].tau[0]) + 0, n + 0]); }, own = (/** @type {Pt} */ v) => { const r = abs(put(v)); return r > 0.5 && r < 2.9; };
      const label = () => { const [m, n] = c; return !n ? num(m) : `${m ? num(m) + (n < 0 ? ' − ' : ' + ') : n < 0 ? '−' : ''}${Math.abs(n) === 1 ? '' : Math.abs(n)}τ`; };
      function draw() {
        btn(); fig.clear(); const w = lines(fig, 310), al = put(c), fits = (/** @type {Pt} */ z) => Math.max(Math.abs(z[0]), Math.abs(z[1])) <= 3.15; P.path([[-3.3, -3.3], [3.3, -3.3], [3.3, 3.3], [-3.3, 3.3]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        const all = /** @type {Pt[]} */ ([]); for (let m = -8; m <= 8; m++) for (let n = -5; n <= 5; n++) all.push(put([m, n]));
        for (const z of all) if (fits(z)) P.dot(z, abs(z) < 1e-9 ? 5 : 3, abs(z) < 1e-9 ? 'var(--ink)' : 'var(--mute)'); for (const z of all) { const v = mul(al, z); if (fits(v) && abs(v) > 1e-9) P.ring(v, 7 / 40, { stroke: 'var(--violet)', 'stroke-width': 2 }); }
        arrow(P, [0, 0], al, 'var(--yellow)', undefined, 2); P.drag('c', 'the number α', al, { ok: (/** @type {Pt} */ z) => own(back(z)), step: 0.01, r: 6, say: label, by: (/** @type {Pt} */ d) => { const v = add(c, d); return put(own(v) ? v : own(add(v, d)) ? add(v, d) : c); } }, (/** @type {Pt} */ z) => { const v = back(z); if (near(v, c)) return; c = v; change(); });
        w(44, l === 'squares' ? 'τ = i' : l === 'triangles' ? 'τ = (1 + i√3)/2' : 'τ = i·∛2'); w(68, 'α = ' + label(), bold('yellow')); w(108, keeps(l, c) ? 'every ring is on a grey point:' : 'some rings are not on a grey point:', ink('violet')); w(132, keeps(l, c) ? 'αΛ lies in Λ' : 'αΛ does not lie in Λ', bold('violet')); w(172, keeps(l, c) ? `|α|^2 = ${index()}` : ''); if (keeps(l, c)) w(196, index() === 1 ? 'αΛ = Λ' : `one of ${index()} points has a ring`);
      }
      const setup = (/** @type {string} */ v) => () => { l = v; c = [2, 0]; }, not = (/** @type {string} */ v) => l !== v && 'this is another lattice.', now = () => (keeps(l, c) ? `$\\alpha\\Lambda$ lies in $\\Lambda$, with $|\\alpha|^2=${index()}$.` : '$\\alpha\\Lambda$ does not lie in $\\Lambda$.');
      const goals = fig.goals({
        state: () => [l, c],
        targets: [
          { goal: 'Take the lattice of squares. Find an $\\alpha$ such that $\\alpha\\Lambda$ has exactly half of the points of $\\Lambda$.', setup: setup('squares'), check: () => not('squares') || (keeps(l, c) && index() === 2) || now(), hint: 'Which numbers of the lattice have $|\\alpha|^2=2$?', why: '$\\alpha=1+i$, or a product of it with $i$, $-1$ or $-i$. The map $z\\mapsto(1+i)z$ of the torus to itself takes each value twice.' },
          { goal: 'Take the lattice of triangles. Find an $\\alpha\\ne\\pm1$ with $\\alpha\\Lambda=\\Lambda$.', setup: setup('triangles'), check: () => not('triangles') || (index() === 1 && c[1] !== 0) || now(), hint: 'Which turns send the triangles to themselves?', why: 'A turn by $60^\\circ$ sends the lattice to itself. There are six such numbers $\\alpha$, and the curve has six automorphisms.' },
          { goal: 'Take the third lattice. Find an $\\alpha$ that is not a whole number, with $\\alpha\\Lambda\\subseteq\\Lambda$.', setup: setup('other'), impossible: true, check: () => not('other') || (c[1] === 0 ? '$\\alpha$ is a whole number.' : now()), why: '$\\alpha$ is $\\alpha\\cdot1$, so it lies in $\\Lambda$: $\\alpha=m+n\\tau$. But then $\\alpha\\tau=m\\tau+n\\tau^2$ must lie in $\\Lambda$ too, and $\\tau^2=-\\sqrt[3]4$ is not rational. So $n=0$. This is what happens for most lattices.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The digits of the multiples of a rational point.
  digits: {
    height: 310,
    desc: 'Bars for n from 1 to 12: the number of digits of the numerator of the first coordinate of nP, for P = (3, 5) on y² = x³ − 2.',
    draw(fig) {
      const top = Math.max(...TOWER.map(([a]) => digits(a))), K = chart(fig, 145, 130, 260, 236, [0, 13], [0, top * 1.08]), ni = fig.control('di-n', 2), no = fig.control('di-n-v'), n = () => +ni.value, d = (/** @type {number} */ k) => digits(TOWER[k - 1][0]), change = () => { goals.update(); draw(); };
      ni.addEventListener('input', change);
      function draw() {
        fig.clear(); no.textContent = 'n = ' + n(); const w = lines(fig, 300), [a, b] = TOWER[n() - 1]; K.frame([], [0, 20, 40, 60].filter((y) => y < top));
        for (let k = 1; k <= 12; k++) { const [x0, y0] = K.at([k - 0.35, 0]), [x1, y1] = K.at([k + 0.35, d(k)]); K.plane.cell(x0, y0, x1 - x0, y1 - y0, k === n() ? 'var(--yellow)' : 'var(--blue)', k === n() ? 1 : 0.55); K.text([k, 0], String(k), TICK, 0, 17); }
        const cut2 = (/** @type {bigint} */ v) => { const s = long(v); return s.length > 24 ? s.slice(0, 20) + '…' : s; };
        w(40, `the first coordinate of ${n()}P`, BOLD); w(72, 'numerator:'); w(96, cut2(a), ink('yellow')); w(120, `${d(n())} digit${d(n()) === 1 ? '' : 's'}`); w(156, 'denominator:'); w(180, cut2(b), ink('yellow')); w(204, `${digits(b)} digit${digits(b) === 1 ? '' : 's'}`);
      }
      const setup = () => { ni.value = 2; };
      const goals = fig.goals({
        state: () => n(),
        targets: [
          { goal: 'Find the first $n$ for which the numerator has more than $10$ digits.', setup, check: () => (d(n()) > 10 && d(n() - 1) <= 10) || `for $n=${n()}$ the numerator has $${d(n())}$ digits.`, hint: 'The bars grow quickly.', why: 'We add only small points, but the fractions explode.' },
          { goal: 'How does the number of digits grow? Find an $n$ with about $4$ times as many digits as $5P$.', setup, check: () => Math.abs(d(n()) - 4 * d(5)) <= 3 || `$5P$ has $${d(5)}$ digits, and $${n()}P$ has $${d(n())}$.`, hint: 'The number of digits does not grow like $n$, and not like $2^n$.', why: 'Twice the $n$ gives about four times as many digits. So the number of digits grows like $n^2$.' },
          { goal: 'Find an $n\\ge2$ for which the first coordinate of $nP$ is a whole number.', setup, impossible: true, check: () => (n() === 1 ? 'this is $P$ itself.' : `for $n=${n()}$ the denominator is not $1$.`), why: 'The only whole numbers with $y^2=x^3-2$ are $x=3$, $y=\\pm5$. Fermat said this in the 17th century. Siegel proved in 1929 that no elliptic curve has infinitely many points with whole coordinates.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
