// ABOUTME: The figures of the smooth manifolds page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/manifold-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. `height`
// is that of the wide frame, `last` the lowest line of text a state can write.

import { abs, add, circle, num, pol, sub } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, MUTE = { ...START, fill: 'var(--mute)' };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` });
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** A pair of numbers, as text and for a screen reader. @param {Pt} z */
export const pair = (z, k = 2) => `(${num(z[0], k)}, ${num(z[1], k)})`;
/** An arrow from p along v, on a plane or a chart (`at` gives its plane points). @param {any} P @param {Pt} p @param {Pt} v @param {string} color @param {(z: Pt) => Pt} [at] @param {number} [w] */
function arrow(P, p, v, color, at = (z) => z, w = 3) {
  const a = at(p), b = at(add(p, v)), d = sub(b, a), n = abs(d), h = 9 / P.u;
  if (n * P.u < 1) return;
  const e = /** @type {Pt} */ ([d[0] / n, d[1] / n]), s = Math.min(h, n * 0.6), foot = /** @type {Pt} */ ([b[0] - s * e[0], b[1] - s * e[1]]), o = /** @type {Pt} */ ([-e[1] * s * 0.55, e[0] * s * 0.55]);
  P.path([a, foot], { stroke: color, 'stroke-width': w });
  P.path([b, add(foot, o), sub(foot, o)], { close: 1, fill: color, stroke: color, 'stroke-width': 1 });
}
/** The place in a list nearest to w. @param {Pt[]} zs @param {Pt} w */
const nearest = (zs, w) => zs.reduce((best, z, i) => (abs(sub(z, w)) < abs(sub(zs[best], w)) ? i : best), 0);

// ── The circle and its two stereographic charts ──────────────────────────
/** The point of the circle with the coordinate u, projected from the north pole. @param {number} u @returns {Pt} */
export const onCircle = (u) => (Number.isFinite(u) ? [(2 * u) / (1 + u * u), (u * u - 1) / (1 + u * u)] : [0, 1]);
const US = [0, 1 / 3, 1 / 2, 1, 2, 3, Infinity, -3, -2, -1, -1 / 2, -1 / 3];
const frac = (/** @type {number} */ x) => (Math.abs(Math.abs(x) - 1 / 3) < 1e-9 ? (x < 0 ? '−' : '') + '1/3' : num(x));

// ── Shapes for the local test ────────────────────────────────────────────
const seg = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => /** @type {Pt} */ ([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]));
/** Each shape: its curves, the places of the point (in walking order), and how many pieces are left near a place. @type {Record<string, { curves: Pt[][], spots: Pt[], loop: boolean, pieces: (i: number) => number }>} */
export const SHAPES = {
  circle: { curves: [circle([0, 0], 1.2)], spots: Array.from({ length: 16 }, (_, i) => pol(1.2, (i * Math.PI) / 8)), loop: true, pieces: () => 2 },
  segment: { curves: [seg([-1.5, -0.6], [1.5, 0.6], 1)], spots: seg([-1.5, -0.6], [1.5, 0.6], 10), loop: false, pieces: (i) => (i === 0 || i === 10 ? 1 : 2) },
  eight: { curves: [Array.from({ length: 121 }, (_, i) => /** @type {Pt} */ ([1.5 * Math.sin((i * Math.PI) / 60), 0.9 * Math.sin((i * Math.PI) / 30)]))], spots: Array.from({ length: 20 }, (_, i) => /** @type {Pt} */ ([1.5 * Math.sin((i * Math.PI) / 10), 0.9 * Math.sin((i * Math.PI) / 5)])), loop: true, pieces: (i) => (i % 10 === 0 ? 4 : 2) },
  tee: { curves: [seg([-1.5, 0.8], [1.5, 0.8], 1), seg([0, 0.8], [0, -1.4], 1)], spots: [...seg([-1.5, 0.8], [0, 0.8], 5), ...seg([0, 0.8], [0, -1.4], 5).slice(1)], loop: false, pieces: (i) => (i === 5 ? 3 : i === 0 || i === 10 ? 1 : 2) },
};

// ── Maps of the plane ────────────────────────────────────────────────────
/** @type {Record<string, { f: (z: Pt) => Pt, d: (z: Pt) => [Pt, Pt] }>} the map, and the images of the two basis vectors */
export const MAPS = {
  fold: { f: ([x, y]) => [x, (y * y) / 2], d: ([, y]) => [[1, 0], [0, y]] },
  pinch: { f: ([x, y]) => [x, x * y], d: ([x, y]) => [[1, y], [0, x]] },
};
export const det = (/** @type {Pt} */ a, /** @type {Pt} */ b) => a[0] * b[1] - a[1] * b[0];
export const rank = (/** @type {[Pt, Pt]} */ [a, b]) => (det(a, b) ? 2 : abs(a) || abs(b) ? 1 : 0);

// ── One vector in two charts ─────────────────────────────────────────────
/** The components of v at p in the coordinates (r, θ): the Jacobian of (x, y) ↦ (r, θ) times v. @param {Pt} p @param {Pt} v @returns {Pt} */
export const polar = (p, v) => { const r = abs(p); return [(p[0] * v[0] + p[1] * v[1]) / r, (p[0] * v[1] - p[1] * v[0]) / (r * r)]; };

// ── A vector field on the circle ─────────────────────────────────────────
const bump = (/** @type {number} */ s) => (s > 0 ? Math.exp(-1 / s) : 0);
/** A smooth step from 0 at s = 0 to 1 at s = 1, constant outside. @param {number} s */
export const step = (s) => bump(s) / (bump(s) + bump(1 - s));
/** The smooth function on the circle with the values vs at equally spaced places; s runs from 0 to vs.length. @param {number[]} vs @param {number} s */
export const around = (vs, s) => { const n = vs.length, i = Math.floor(s); return vs[i % n] + (vs[(i + 1) % n] - vs[i % n]) * step(s - i); };
/** How often the values change sign on the way round. @param {number[]} vs */
export const turns = (vs) => { const s = vs.filter((v) => v).map(Math.sign); return s.filter((v, i) => v !== s[(i + 1) % s.length]).length; };

// ── Integral curves on a line ────────────────────────────────────────────
/** The integral curve of x ∂x or x² ∂x from p; NaN after it has left the line. @param {string} field @param {number} p @param {number} t */
export const flow = (field, p, t) => (field === 'x' ? p * Math.exp(t) : 1 - p * t > 0 ? p / (1 - p * t) : NaN);

// ── Four legs along two fields ───────────────────────────────────────────
/** @type {Record<string, (z: Pt, t: number) => Pt>} the flow of the second field; the first is ∂x */
export const SECOND = { dy: ([x, y], t) => [x, y + t], xdy: ([x, y], t) => [x, y + t * x], sq: ([x, y], t) => [x, y + (t * x * x) / 2] };
/** The corners of the walk: ∂x, Y, −∂x, −Y, each for the time t. @param {string} Y @param {Pt} p @param {number} t */
export function legs(Y, p, t) { const a = add(p, [t, 0]), b = SECOND[Y](a, t), c = add(b, [-t, 0]); return [p, a, b, c, SECOND[Y](c, -t)]; }

/** Smooth bumps round 1, 3 and 5 of half width w. @param {number} x @param {number} w */
export const bumps = (x, w) => [1, 3, 5].map((c) => { const s = (x - c) / w; return Math.abs(s) < 1 ? Math.exp(1 - 1 / (1 - s * s)) : 0; });
/** The figure eight as a curve on (−π, π). @param {number} t @returns {Pt} */
export const eight = (t) => [Math.sin(2 * t), Math.sin(t)];

export const FIGURES = {
  // A point of the circle and its coordinates in the two stereographic charts.
  charts: {
    height: 300,
    desc: 'A circle with a point on it. Lines from the top and from the bottom of the circle through the point meet the horizontal line in the two coordinates.',
    draw(fig) {
      const P = fig.plane(170, 150, 46, 3.4, 2); let i = 2;
      const u = () => US[i], v = () => (u() === 0 ? Infinity : 1 / u()), go = (/** @type {number} */ j) => { i = (j + 12) % 12; goals.update(); draw(); };
      function draw() {
        fig.clear(); const z = onCircle(u()), near = (/** @type {number} */ s) => Number.isFinite(s);
        P.ring([0, 0], 1, { stroke: 'var(--ink)', 'stroke-width': 2.5 });
        if (near(u())) { P.path([[0, 1], z[1] < 0 ? z : [u(), 0]], { stroke: 'var(--blue)', 'stroke-width': 2 }); P.dot([u(), 0], 6, 'var(--blue)'); }
        if (near(v())) { P.path([[0, -1], z[1] > 0 ? z : [v(), 0]], { stroke: 'var(--pink)', 'stroke-width': 2 }); P.dot([v(), 0], 6, 'var(--pink)'); }
        P.dot([0, 1], 4, 'var(--blue)'); P.dot([0, -1], 4, 'var(--pink)'); P.text([0, 1], 'N', { fill: 'var(--blue)' }, 0, -12); P.text([0, -1], 'S', { fill: 'var(--pink)' }, 0, 28);
        P.drag('p', 'the point on the circle', z, { ok: () => true, step: 0.05, by: (/** @type {Pt} */ d) => US[(i + (d[0] + d[1] > 0 ? 1 : 11)) % 12], say: () => `u = ${near(u()) ? frac(u()) : 'none'}, v = ${near(v()) ? frac(v()) : 'none'}` }, (/** @type {any} */ w) => go(Array.isArray(w) ? nearest(US.map(onCircle), /** @type {Pt} */ (w)) : US.indexOf(w)));
        const w = lines(fig, 350); w(64, 'blue: the line from N', ink('blue')); w(88, near(u()) ? 'coordinate u = ' + frac(u()) : 'N itself has no u', BOLD); w(136, 'pink: the line from S', ink('pink')); w(160, near(v()) ? 'coordinate v = ' + frac(v()) : 'S itself has no v', BOLD);
        w(208, near(u()) && near(v()) ? `u · v = ${u() < 0 ? `(${frac(u())}) · (${frac(v())})` : `${frac(u())} · ${frac(v())}`} = 1` : 'only one chart sees this point');
      }
      const setup = () => { i = 2; };
      const goals = fig.goals({
        state: () => i,
        targets: [
          { goal: 'Move the point to a place where $u=-2$. Then read off $v$.', setup, check: () => u() === -2 || (Number.isFinite(u()) ? '$u=' + frac(u()) + '$ here.' : 'this point has no $u$.'), hint: 'A negative $u$ is on the left half of the circle.', why: 'There $v=-\\tfrac12$. For every point that has both coordinates, $v=1/u$. This formula translates one chart into the other.' },
          { goal: 'Find a point on the left half whose two coordinates are equal.', setup, check: () => u() < 0 && u() === v() || (!Number.isFinite(u()) || !Number.isFinite(v()) ? 'this point has only one coordinate.' : u() === v() ? 'this point is on the right half.' : '$u=' + frac(u()) + '$ and $v=' + frac(v()) + '$.'), hint: 'You need $u=1/u$.', why: '$u=1/u$ means $u^2=1$. On the left half this is $u=-1$, the point $(-1,0)$.' },
          { goal: 'Find a point that has no coordinate in either chart.', setup, impossible: true, check: () => 'this point has ' + (Number.isFinite(u()) && Number.isFinite(v()) ? 'both coordinates.' : Number.isFinite(u()) ? 'the coordinate $u$.' : 'the coordinate $v$.'), why: 'Only $N$ has no $u$, and only $S$ has no $v$. Together the two charts cover the whole circle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Take a point out of a small piece of a curve and count the pieces left.
  local: {
    height: 300,
    desc: 'A curve with a point on it and a magnifying glass that shows the curve near the point.',
    draw(fig) {
      const P = fig.plane(145, 145, 68, 2, 1.95, true), Q = fig.plane(425, 125, 78, 1.25, 1.25, true); let shape = 'circle', i = 2;
      const btn = fig.choice('lc-s', () => shape, (v) => { shape = v; i = 2; goals.update(); draw(); }), S = () => SHAPES[shape], at = () => S().spots[i], pieces = () => S().pieces(i), R = 0.42;
      const move = (/** @type {number} */ j) => { const n = S().spots.length; i = S().loop ? (j + n) % n : Math.max(0, Math.min(n - 1, j)); goals.update(); draw(); };
      function draw() {
        btn(); fig.clear(); const ink = { stroke: 'var(--ink)', 'stroke-width': 3 }, z = at();
        P.path([[-2, -1.95], [2, -1.95], [2, 1.95], [-2, 1.95]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        for (const c of S().curves) P.path(c, ink);
        P.ring(z, R, { stroke: 'var(--yellow)', 'stroke-width': 1.5 });
        Q.ring([0, 0], 1.2, { stroke: 'var(--yellow)', 'stroke-width': 2, fill: 'var(--inset)' });
        // The curve inside the circle of radius R, cut into runs and enlarged.
        for (const c of S().curves) {
          /** @type {Pt[]} */ let run = []; const fine = c.length > 20 ? c : c.slice(1).flatMap((b, k) => seg(c[k], b, 400)), flush = () => { if (run.length > 1) Q.path(run, { ...ink, 'stroke-width': 5 }); run = []; };
          const dense = c.length > 20 ? c.slice(1).flatMap((b, k) => seg(c[k], b, 12)) : fine;
          for (const q of dense) { const d = sub(q, z); if (abs(d) <= R) run.push([(d[0] * 1.2) / R, (d[1] * 1.2) / R]); else flush(); }
          flush();
        }
        Q.dot([0, 0], 9, 'var(--inset)', { stroke: 'var(--yellow)', 'stroke-width': 2 });
        P.drag('p', 'the point on the curve', z, { ok: () => true, step: 0.02, by: (/** @type {Pt} */ d) => i + (d[0] - d[1] > 0 ? 1 : -1), say: () => `piece ${i + 1} of ${S().spots.length}, ${pieces()} parts near it` }, (/** @type {any} */ w) => move(Array.isArray(w) ? nearest(S().spots, /** @type {Pt} */ (w)) : w));
        fig.write(425, 252, 'without the point: ' + pieces() + (pieces() === 1 ? ' part' : ' parts'), { 'font-weight': 700 }); fig.write(425, 278, pieces() === 2 ? 'like a point of a line' : 'not like a point of a line', { fill: pieces() === 2 ? 'var(--green)' : 'var(--pink)' });
      }
      const setup = (/** @type {string} */ s) => () => { shape = s; i = 2; };
      const goals = fig.goals({
        state: () => [shape, i],
        targets: [
          { goal: 'Take the figure eight. Find a point where $4$ parts are left.', setup: setup('eight'), check: () => shape !== 'eight' ? 'this is another shape.' : pieces() === 4 || 'here ' + pieces() + ' parts are left.', hint: 'Where do more than two ways meet?', why: 'Every small piece round the crossing falls into $4$ parts when the crossing is taken out. An open interval falls into $2$. So the figure eight is not a manifold.' },
          { goal: 'Take the segment. Find a point where it does not look like a line.', setup: setup('segment'), check: () => shape !== 'segment' ? 'this is another shape.' : pieces() !== 2 || 'here it looks like a line.', hint: 'How many ways lead away from the point?', why: 'At an end only $1$ part is left. A segment with its ends is a manifold <em>with boundary</em>. Without its ends it is a manifold.' },
          { goal: 'Take the circle. Find a point where it does not look like a line.', setup: setup('circle'), impossible: true, check: () => shape !== 'circle' ? 'this is another shape.' : 'here it looks like a line.', why: 'All points of a circle look the same, because a rotation takes any one to any other. Near each of them there is a chart. The circle is a $1$-manifold.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A map of the plane and what its differential does to the two basis vectors.
  rank: {
    height: 312,
    desc: 'Left, a point p with two arrows. Right, its image under the map with the images of the two arrows.',
    draw(fig) {
      const P = fig.plane(145, 138, 58, 2), Q = fig.plane(425, 138, 58, 2); let map = 'fold'; /** @type {Pt} */ let p = [0.5, 1];
      const btn = fig.choice('rk-f', () => map, (v) => { map = v; goals.update(); draw(); }), M = () => MAPS[map], d = () => M().d(p), half = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0] / 2, z[1] / 2]);
      function draw() {
        btn(); fig.clear(); const f = M().f;
        for (let k = -4; k <= 4; k++) for (const s of [seg([k / 4, -1], [k / 4, 1], 24), seg([-1, k / 4], [1, k / 4], 24)]) { const o = { stroke: 'var(--violet)', 'stroke-width': 1, opacity: 0.7 }; P.path(s, o); Q.path(s.map(f), o); }
        const [a, b] = d(), q = f(p); arrow(P, p, [0.5, 0], 'var(--blue)'); arrow(P, p, [0, 0.5], 'var(--pink)');
        if (abs(a)) arrow(Q, q, half(a), 'var(--blue)'); if (abs(b)) arrow(Q, q, half(b), 'var(--pink)');
        Q.dot(q, 7, 'var(--yellow)'); P.drag('p', 'the point p', p, { ok: ([x, y]) => Math.abs(x) <= 1 && Math.abs(y) <= 1, say: pair }, (/** @type {Pt} */ z) => { p = z; goals.update(); draw(); });
        fig.write(145, 282, 'p = ' + pair(p)); fig.write(425, 282, 'rank of the differential: ' + rank(d()), { 'font-weight': 700 }); fig.write(425, 306, 'determinant: ' + num(det(a, b)));
      }
      const setup = (/** @type {string} */ m) => () => { map = m; p = [0.5, 1]; };
      const goals = fig.goals({
        state: () => [map, p],
        targets: [
          { goal: 'Take $f(x,y)=(x,\\tfrac12y^2)$. Find a point where the rank is $1$.', setup: setup('fold'), check: () => map !== 'fold' ? 'this is the other map.' : rank(d()) === 1 || 'here the rank is $2$.', hint: 'Watch the pink arrow on the right. When does it vanish?', why: 'The pink arrow goes to $(0,y)$. On the line $y=0$ it is $0$, and there the map folds the plane.' },
          { goal: 'Take $f(x,y)=(x,xy)$. Find a point where the determinant is $-1$.', setup: setup('pinch'), check: () => map !== 'pinch' ? 'this is the other map.' : det(...d()) === -1 || 'here the determinant is $' + num(det(...d())) + '$.', hint: 'The determinant of the matrix with the columns $(1,y)$ and $(0,x)$ is $x$.', why: 'For $x=-1$ the rank is $2$, so near such a point $f$ has a smooth inverse. The sign $-1$ says that $f$ turns left into right there.' },
          { goal: 'With either map, find a point where the rank is $0$.', setup: setup('fold'), impossible: true, check: () => 'here the rank is $' + rank(d()) + '$.', why: 'For both maps the first coordinate of $f$ is $x$. So the blue arrow goes to $(1,\\cdot)$, which is never $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One tangent vector with its components in the charts (x, y) and (r, θ).
  tangent: {
    height: 330,
    desc: 'Left, a point and a vector in the plane. Right, the same point and vector in the chart of polar coordinates.',
    draw(fig) {
      const P = fig.plane(150, 130, 35, 3.3), Q = chart(fig, 430, 130, 250, 228, [0, 4.5], [-4.2, 4.2]); /** @type {Pt} */ let p = [1, 1]; /** @type {Pt} */ let v = [-1, 0];
      const free = (/** @type {Pt} */ z) => Math.max(Math.abs(z[0]), Math.abs(z[1])) <= 2 && !(z[1] === 0 && z[0] <= 0), w = () => polar(p, v), c = (/** @type {number} */ x) => num(x, 2);
      function draw() {
        fig.clear(); const q = /** @type {Pt} */ ([abs(p), Math.atan2(p[1], p[0])]);
        P.path([[0, 0], [-3.3, 0]], { stroke: 'var(--inset)', 'stroke-width': 4 }); P.path([[0, 0], [-3.3, 0]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
        P.ring([0, 0], q[0], { stroke: 'var(--violet)', 'stroke-width': 1, 'stroke-dasharray': '3 4' }); P.path([[0, 0], [p[0] * 1.2 , p[1] * 1.2]], { stroke: 'var(--violet)', 'stroke-width': 1, 'stroke-dasharray': '3 4' });
        Q.frame([1, 2, 3, 4], [-2, -1, 0, 1, 2]); for (const [y, s] of /** @type {[number, string][]} */ ([[Math.PI, 'π'], [-Math.PI, '−π']])) Q.text([4.5, y], s, { fill: 'var(--mute)', 'font-size': 13 }, -14, -6); for (const x of [1, 2, 3, 4]) Q.text([x, -4.2], num(x), { fill: 'var(--mute)', 'font-size': 13 }, 0, 17);
        Q.line([[0, Math.PI], [4.5, Math.PI]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); Q.line([[0, -Math.PI], [4.5, -Math.PI]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
        P.text([3.3, 0], 'x', { fill: 'var(--mute)' }, -10, -7); P.text([0, 3.3], 'y', { fill: 'var(--mute)' }, 11, 16); Q.text([4.5, 0], 'r', { fill: 'var(--mute)' }, -9, 17); Q.text([0, 4.2], 'θ', { fill: 'var(--mute)' }, 14, 13);
        arrow(P, p, v, 'var(--green)'); const W = w(), end = Q.at(add(q, W)), start = Q.at(q); arrow(Q.plane, start, sub(end, start), 'var(--green)'); Q.dot(q, 5, 'var(--yellow)');
        P.drag('p', 'the point p', p, { ok: free, step: 1, say: pair }, (/** @type {Pt} */ z) => { p = z; goals.update(); draw(); });
        P.drag('v', 'the tip of the vector', add(p, v), { ok: (/** @type {Pt} */ z) => { const d = sub(z, p); return Math.max(Math.abs(d[0]), Math.abs(d[1])) <= 1; }, step: 1, color: 'var(--green)', r: 7, say: () => 'vector ' + pair(v) }, (/** @type {Pt} */ z) => { v = sub(z, p); goals.update(); draw(); });
        fig.write(150, 278, 'p = ' + pair(p) + ',  v = ' + pair(v), { 'font-weight': 700 }); fig.write(430, 292, 'r = ' + c(q[0]) + ',  θ = ' + c(q[1])); fig.write(430, 318, 'the same vector: ' + pair(W), { 'font-weight': 700 });
      }
      const at = (/** @type {Pt} */ a, /** @type {Pt} */ b) => () => { p = a; v = b; }, zero = () => !v[0] && !v[1];
      const goals = fig.goals({
        state: () => [p, v],
        targets: [
          { goal: 'Find a vector with the polar components $(0,1)$.', setup: at([1, 1], [-1, 0]), check: () => (Math.abs(w()[0]) < 1e-9 && Math.abs(w()[1] - 1) < 1e-9) || 'the polar components are $(' + c(w()[0]) + ',' + c(w()[1]) + ')$.', hint: 'It must point along the violet circle, to the left as seen from the centre. Its length must be $r$.', why: 'This is the vector $\\partial/\\partial\\theta$. In the chart $(x,y)$ its components are $(-y,x)$. They change from point to point, although the polar components do not.' },
          { goal: 'Take $v=(0,1)$ in the left chart. Find a point where its polar components are $(0,\\tfrac12)$.', setup: at([1, 1], [0, 1]), check: () => v[0] || v[1] !== 1 ? '$v$ is not $(0,1)$ now.' : (Math.abs(w()[0]) < 1e-9 && Math.abs(w()[1] - 0.5) < 1e-9) || 'the polar components are $(' + c(w()[0]) + ',' + c(w()[1]) + ')$.', hint: 'Where does $v$ point along the circle? Then try different radii.', why: 'At $p=(2,0)$ the vector points along the circle of radius $2$. With speed $1$ on this circle, the angle grows only at the rate $\\tfrac12$.' },
          { goal: 'Find a vector that is not $0$ on the left but is $(0,0)$ on the right.', setup: at([1, 1], [-1, 0]), impossible: true, check: () => zero() ? 'the vector is $0$ on both sides.' : 'the polar components are $(' + c(w()[0]) + ',' + c(w()[1]) + ')$.', why: 'The Jacobian of a transition map is invertible, because the way back has a Jacobian too. An invertible matrix sends only $0$ to $0$. So “the vector is $0$” does not depend on the chart.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A vector field on the circle as a section of its tangent bundle, unrolled to a strip.
  section: {
    height: 290,
    desc: 'Left, a circle with arrows along it. Right, the same field as the graph of a function on the unrolled circle, with six points to move.',
    draw(fig) {
      const P = fig.plane(120, 135, 62, 1.8, 1.9, true), Q = chart(fig, 415, 135, 300, 200, [-0.8, 6.4], [-2.2, 2.2]); let vs = [1, 1, 1, -1, -1, 1];
      const zeros = () => turns(vs), none = () => vs.every((v) => v) && !zeros();
      function draw() {
        fig.clear(); P.ring([0, 0], 1, { stroke: 'var(--mute)', 'stroke-width': 2 });
        for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, y = around(vs, k / 2), e = pol(1, a); if (Math.abs(y) < 0.02) P.dot(e, 5, 'var(--pink)'); else arrow(P, e, [-Math.sin(a) * y * 0.55, Math.cos(a) * y * 0.55], y > 0 ? 'var(--green)' : 'var(--blue)'); }
        Q.frame([0, 1, 2, 3, 4, 5, 6], [0]); for (const y of [-2, -1, 1, 2]) Q.line([[-0.8, y], [6.4, y]], { stroke: 'var(--line)', 'stroke-width': 0.7 });
        Q.graph((s) => around(vs, s < 0 ? s + 6 : s >= 6 ? s - 6 : s), { stroke: 'var(--yellow)', 'stroke-width': 2.5 }, 330);
        for (const s of [0, 6]) Q.line([[s, -2.2], [s, 2.2]], { stroke: 'var(--violet)', 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        Q.text([0, -2.2], '0', { fill: 'var(--mute)', 'font-size': 13 }, 0, 17); Q.text([3, -2.2], '½', { fill: 'var(--mute)', 'font-size': 13 }, 0, 17); Q.text([6, -2.2], '1 round', { fill: 'var(--mute)', 'font-size': 13 }, -8, 17);
        vs.forEach((v, k) => { const [x, y] = Q.at([k, v]), one = 200 / 4.4; Q.plane.drag('v' + k, 'the value at place ' + (k + 1), [x, y], { ok: (/** @type {Pt} */ z) => Math.abs(z[1]) <= 2 * one + 1e-6, step: one / 2, vert: true, r: 8, say: () => num(v) }, (/** @type {Pt} */ z) => { vs = vs.map((q, j) => (j === k ? Math.round((z[1] / one) * 2) / 2 : q)); goals.update(); draw(); }); });
        fig.write(120, 280, none() ? 'the field has no zero' : 'the field has zeros', { fill: none() ? 'var(--green)' : 'var(--pink)' }); fig.write(415, 280, 'changes of sign, once round: ' + zeros(), { 'font-weight': 700 });
      }
      const setup = () => { vs = [1, 1, 1, -1, -1, 1]; };
      const goals = fig.goals({
        state: () => vs,
        targets: [
          { goal: 'Make a field without zeros.', setup, check: () => none() || 'the field still has a zero.', hint: 'All arrows must go round in the same direction.', why: 'The graph stays on one side of the line $0$. So the circle has a vector field without zeros.' },
          { goal: 'Make a field that changes its direction exactly $4$ times on the way round.', setup, check: () => zeros() === 4 || 'it changes $' + zeros() + '$ times.', hint: 'You need two hills and two valleys.', why: 'Between two neighbouring values of different sign the graph crosses the line $0$, by the intermediate value theorem.' },
          { goal: 'Make a field that changes its direction exactly once.', setup, impossible: true, check: () => 'it changes $' + zeros() + '$ times.', why: 'After one round we are at the starting point again, with the same arrow. So the number of changes is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Integral curves of x ∂x and x² ∂x as graphs over the time axis.
  flow: {
    height: 300,
    desc: 'The integral curve of a vector field on the line, drawn as a graph over the time axis, with a starting value to move.',
    draw(fig) {
      const Q = chart(fig, 170, 135, 310, 230, [-4, 4], [-4, 4]); let field = 'x2', p = 1;
      const btn = fig.choice('fl-f', () => field, (v) => { field = v; goals.update(); draw(); }), end = () => (field === 'x2' && p ? 1 / p : null);
      const trace = (/** @type {number} */ q) => { /** @type {Pt[]} */ let run = []; for (let k = -400; k <= 400; k++) { const x = flow(field, q, k / 100); if (Math.abs(x) <= 4) run.push([k / 100, x]); } return run; };
      function draw() {
        btn(); fig.clear(); Q.frame([-3, -2, -1, 0, 1, 2, 3], [-3, -2, -1, 0, 1, 2, 3]); Q.line([[0, -4], [0, 4]], { stroke: 'var(--mute)', 'stroke-width': 1 });
        for (const s of [-2, 2]) Q.text([s, -4], num(s), { fill: 'var(--mute)', 'font-size': 13 }, 0, 17); Q.text([0, -4], '0', { fill: 'var(--mute)', 'font-size': 13 }, 0, 17); Q.text([4, -4], 't', { fill: 'var(--mute)' }, -9, 17);
        for (const q of [-2, -1, -0.5, 0.5, 1, 2]) if (q !== p) Q.line(trace(q), { stroke: 'var(--mute)', 'stroke-width': 1, opacity: 0.6 });
        const e = end(); if (e !== null && Math.abs(e) <= 4) Q.line([[e, -4], [e, 4]], { stroke: 'var(--pink)', 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        Q.line(trace(p), { stroke: 'var(--yellow)', 'stroke-width': 3 });
        const one = 230 / 8, [x, y] = Q.at([0, p]); Q.plane.drag('p', 'the starting value', [x, y], { ok: (/** @type {Pt} */ z) => Math.abs(z[1]) <= 2 * one + 1e-6, step: one / 2, vert: true, say: () => num(p) }, (/** @type {Pt} */ z) => { p = Math.round((z[1] / one) * 2) / 2; goals.update(); draw(); });
        const w = lines(fig, 350); w(48, 'yellow: the integral curve'); w(72, 'with γ(0) = ' + num(p), BOLD);
        w(114, !p ? 'γ(t) = 0' : field === 'x' ? `γ(t) = ${num(p)} · e^{t}` : `γ(t) = ${num(p)} / (1 ${p > 0 ? '−' : '+'} ${Math.abs(p) === 1 ? '' : num(Math.abs(p))}t)`);
        w(156, 'it exists for'); w(180, e === null ? 'all t' : e > 0 ? 't < ' + num(e) : 't > ' + num(e), { ...BOLD, fill: e === null ? 'var(--green)' : 'var(--pink)' });
      }
      const setup = (/** @type {string} */ f) => () => { field = f; p = 1; };
      const goals = fig.goals({
        state: () => [field, p],
        targets: [
          { goal: 'Take $x\\,\\partial_x$. Find a start from which the integral curve stays where it is.', setup: setup('x'), check: () => field !== 'x' ? 'this is the other field.' : p === 0 || 'this curve moves.', hint: 'The velocity at $x$ is $x$. Where is it $0$?', why: 'At a zero of the field the constant curve is an integral curve. By uniqueness it is the only one from there.' },
          { goal: 'Take $x^2\\partial_x$. Find a start whose integral curve exists only for $t\\lt2$.', setup: setup('x2'), check: () => field !== 'x2' ? 'this is the other field.' : p === 0.5 || (p === 0 ? 'this curve exists for all $t$.' : 'this curve exists for $t' + (p > 0 ? '\\lt' : '\\gt') + num(1 / p) + '$.'), hint: 'The formula has a denominator. When does it become $0$?', why: 'From $p=\\tfrac12$ we get $\\gamma(t)=\\tfrac12/(1-\\tfrac12t)$. It grows beyond every bound as $t\\to2$. The point leaves the line in finite time.' },
          { goal: 'Take $x^2\\partial_x$. Find a start $p\\ne0$ whose integral curve exists for all $t$.', setup: setup('x2'), impossible: true, check: () => field !== 'x2' ? 'this is the other field.' : p === 0 ? 'here $p=0$.' : 'this curve exists only for $t' + (p > 0 ? '\\lt' : '\\gt') + num(1 / p) + '$.', why: 'The curve $p/(1-pt)$ always has a bad time $t=1/p$. For $p\\gt0$ it is in the future, for $p\\lt0$ in the past. So this field is not complete.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Along ∂x, along Y, back along ∂x, back along Y: the gap that is left.
  bracket: {
    height: 300,
    desc: 'A walk of four legs along two vector fields from a movable starting point, and the gap between its start and its end.',
    draw(fig) {
      const P = fig.plane(160, 142, 52, 2.6, 2.6); let Y = 'xdy', t = 1; /** @type {Pt} */ let p = [0, -1];
      const inp = fig.control('br-t', 4), out = fig.control('br-t-v'), btn = fig.choice('br-y', () => Y, (v) => { Y = v; goals.update(); draw(); });
      inp.addEventListener('input', () => { t = inp.value / 4; goals.update(); draw(); });
      const gap = () => { const l = legs(Y, p, t); return sub(l[4], l[0]); }, closed = () => abs(gap()) < 1e-9;
      function draw() {
        t = inp.value / 4; btn(); fig.clear(); out.textContent = 't = ' + num(t); const l = legs(Y, p, t), hue = ['var(--blue)', 'var(--pink)', 'var(--blue)', 'var(--pink)'];
        for (let k = 0; k < 4; k++) arrow(P, l[k], sub(l[k + 1], l[k]), hue[k], undefined, k < 2 ? 3 : 2);
        if (!closed()) P.path([l[0], l[4]], { stroke: 'var(--green)', 'stroke-width': 5, 'stroke-dasharray': '3 4' }); P.dot(l[4], 6, 'var(--green)');
        P.drag('p', 'the start', p, { ok: ([x, y]) => Math.abs(x) <= 1 && y >= -1.5 && y <= 0.5, say: pair }, (/** @type {Pt} */ z) => { p = z; goals.update(); draw(); });
        const w = lines(fig, 325); w(40, 'blue: along X, later back', ink('blue')); w(64, 'pink: along Y, later back', ink('pink')); w(106, 'start (yellow): ' + pair(p)); w(130, 'end (green): ' + pair(l[4])); w(172, 'gap = ' + pair(gap(), 3), BOLD); w(196, 'gap / t^{2} = ' + pair([gap()[0] / t ** 2, gap()[1] / t ** 2], 3)); w(238, '[X, Y] = ' + { dy: '0', xdy: '∂_{y}', sq: 'x ∂_{y}' }[Y], BOLD);
      }
      const setup = (/** @type {string} */ y, k = 4) => () => { Y = y; inp.value = k; t = k / 4; p = [0, -1]; };
      const goals = fig.goals({
        state: () => [Y, t, p],
        targets: [
          { goal: 'Take $Y=x\\,\\partial_y$. Make the gap exactly $\\tfrac14$ long.', setup: setup('xdy'), check: () => Y !== 'xdy' ? 'this is another $Y$.' : Math.abs(abs(gap()) - 0.25) < 1e-9 || 'the gap is $' + num(abs(gap()), 3) + '$ long.', hint: 'Compare the gap for two different times. Does the start matter?', why: 'The gap is $t^2$ long, so $t=\\tfrac12$. It has order $t^2$, and not $t$, because the first-order parts of the four legs cancel.' },
          { goal: 'Take $t=1$ and choose $Y$ so that the walk closes from every start.', setup: setup('xdy'), check: () => t !== 1 ? 'here $t$ is not $1$.' : Y === 'dy' || (closed() ? 'it closes from here, but not from every start.' : 'the walk does not close.'), hint: 'The walk closes if it does not matter which leg comes first.', why: 'The flows of $\\partial_x$ and $\\partial_y$ commute, and $[\\partial_x,\\partial_y]=0$. For such fields the walk closes for every $t$.' },
          { goal: 'Take $Y=x\\,\\partial_y$. Close the walk with another start.', setup: setup('xdy'), impossible: true, check: () => Y !== 'xdy' ? 'this is another $Y$.' : 'the gap is $' + num(abs(gap()), 3) + '$ long.', why: 'The legs along $Y$ are at different $x$: one at $x+t$, one at $x$. Their lengths differ by $t^2$, for every start. Here $[X,Y]=\\partial_y$ is nowhere $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Level sets of x² + y² and x² − y².
  level: {
    height: 300,
    desc: 'The set where a function of x and y has the value c, in the plane.',
    draw(fig) {
      const P = fig.plane(160, 142, 58, 2.3); let g = 'minus', c = 1;
      const inp = fig.control('lv-c', 2), out = fig.control('lv-c-v'), btn = fig.choice('lv-g', () => g, (v) => { g = v; goals.update(); draw(); });
      inp.addEventListener('input', () => { c = inp.value / 2; goals.update(); draw(); });
      function draw() {
        c = inp.value / 2; btn(); fig.clear(); out.textContent = 'c = ' + num(c); const S = { stroke: 'var(--yellow)', 'stroke-width': 3.5 }, m = 2.3, empty = g === 'plus' && c < 0;
        if (g === 'plus') { if (c > 0) P.path(circle([0, 0], Math.sqrt(c)), S); if (!c) P.dot([0, 0], 5, 'var(--yellow)'); }
        else if (!c) { P.path([[-m, -m], [m, m]], S); P.path([[-m, m], [m, -m]], S); }
        else for (const s of [1, -1]) { const k = Math.sqrt(m * m - Math.abs(c)); P.path(Array.from({ length: 81 }, (_, i) => { const y = -k + (i * k) / 40, x = s * Math.sqrt(y * y + Math.abs(c)); return /** @type {Pt} */ (c > 0 ? [x, y] : [y, x]); }), S); }
        P.dot([0, 0], 4, 'var(--pink)');
        const w = lines(fig, 325); w(48, `yellow: all points with`); w(72, `x^{2} ${g === 'plus' ? '+' : '−'} y^{2} = ${num(c)}`, BOLD); w(114, 'pink: the only point where', ink('pink')); w(138, 'the differential is 0', ink('pink'));
        w(180, empty ? 'the set is empty' : !c ? 'the set contains the pink point' : 'the set avoids the pink point'); w(204, c ? 'c is a regular value' : 'c is not a regular value', { ...BOLD, fill: c ? 'var(--green)' : 'var(--pink)' });
      }
      const setup = (/** @type {string} */ k, v = 2) => () => { g = k; inp.value = v; c = v / 2; };
      const goals = fig.goals({
        state: () => [g, c],
        targets: [
          { goal: 'Take $x^2-y^2$. Find a $c$ for which the set is not a manifold.', setup: setup('minus'), check: () => g !== 'minus' ? 'this is the other function.' : c === 0 || 'here the set is a pair of smooth curves.', hint: 'Look for a crossing.', why: 'For $c=0$ the set is a pair of crossing lines. The crossing is the point where the differential $(2x,-2y)$ is $0$.' },
          { goal: 'Take $x^2+y^2$. Find a regular value $c$ for which the set is empty.', setup: setup('plus'), check: () => g !== 'plus' ? 'this is the other function.' : c < 0 || 'the set is not empty.', hint: 'What can a sum of two squares not be?', why: 'A regular value needs a surjective differential at every point of the set. If the set has no points, there is nothing to check. So a value that is never taken is regular.' },
          { goal: 'With either function, find a $c\\ne0$ that is not a regular value.', setup: setup('minus'), impossible: true, check: () => c === 0 ? 'here $c=0$.' : '$c=' + num(c) + '$ is a regular value.', why: 'The differentials $(2x,2y)$ and $(2x,-2y)$ vanish only at $(0,0)$, and there both functions have the value $0$. So $0$ is the only value that can fail.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // An injective immersion of an open interval that is no embedding.
  eight: {
    height: 290,
    desc: 'A figure eight drawn by a point that moves with the time t from minus pi to pi, without the ends.',
    draw(fig) {
      const P = fig.plane(150, 138, 88, 1.45, 1.4, true); let k = 4;
      const inp = fig.control('ei-t', 4), out = fig.control('ei-t-v'), t = () => k / 10, z = () => eight(t()), d = () => abs(z());
      inp.addEventListener('input', () => { k = +inp.value; goals.update(); draw(); });
      function draw() {
        k = +inp.value; fig.clear(); out.textContent = 't = ' + num(t());
        P.path([[-1.45, -1.4], [1.45, -1.4], [1.45, 1.4], [-1.45, 1.4]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        P.path(Array.from({ length: 241 }, (_, i) => eight(-Math.PI + (i * Math.PI) / 120)), { stroke: 'var(--mute)', 'stroke-width': 2 });
        P.path(Array.from({ length: 41 }, (_, i) => eight(-0.35 + (i * 0.7) / 40)), { stroke: 'var(--blue)', 'stroke-width': 5 });
        const v = /** @type {Pt} */ ([2 * Math.cos(2 * t()), Math.cos(t())]); arrow(P, z(), [v[0] * 0.25, v[1] * 0.25], 'var(--green)');
        P.dot([0, 0], 5, 'var(--blue)'); P.dot(z(), 8, 'var(--yellow)');
        const w = lines(fig, 310); w(40, 'yellow: f(t) = (sin 2t, sin t)'); w(64, 'for −π < t < π'); w(106, 'blue: the part near t = 0', ink('blue')); w(130, 'green: the velocity f′(t)', ink('green')); w(172, 'distance from f(t) to f(0):'); w(196, num(d(), 3), BOLD);
      }
      const setup = () => { k = 4; inp.value = 4; };
      const goals = fig.goals({
        state: () => k,
        targets: [
          { goal: 'Find a $t$ with $|t|\\gt2$ whose point is nearer than $0.2$ to $f(0)$.', setup, check: () => Math.abs(t()) <= 2 ? 'here $|t|\\le2$.' : d() < 0.2 || 'the distance is $' + num(d(), 3) + '$.', hint: 'Follow the curve to its end.', why: 'As $t\\to\\pi$ the points come back to $f(0)$, although the times stay far from $0$. So the way back from the image to the interval is not continuous. The map $f$ is no embedding.' },
          { goal: 'Find a $t\\ne0$ with $f(t)=f(0)$.', setup, impossible: true, check: () => t() === 0 ? 'here $t=0$.' : 'the distance is $' + num(d(), 3) + '$.', why: 'The curve would arrive at $f(0)$ for $t=\\pm\\pi$. But these ends do not belong to the open interval. In fact $f$ takes no value twice.' },
          { goal: 'Find a $t$ where the velocity is $0$.', setup, impossible: true, check: () => 'the velocity is $(' + num(2 * Math.cos(2 * t())) + ',' + num(Math.cos(t())) + ')$.', why: '$f\'(t)=(2\\cos2t,\\cos t)$. If $\\cos t=0$, then $\\cos2t=-1$. So the two parts are never $0$ together, and $f$ is an immersion.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three bumps divided by their sum.
  unity: {
    height: 320,
    desc: 'Above, three bumps over an open interval. Below, each bump divided by the sum of the three.',
    draw(fig) {
      const A = chart(fig, 165, 75, 300, 110, [0, 6], [-0.1, 1.25]), B = chart(fig, 165, 220, 300, 110, [0, 6], [-0.1, 1.25]); let x = 1, w = 1.5; const HUE = ['var(--blue)', 'var(--pink)', 'var(--green)'];
      const inx = fig.control('pu-x', 4), ox = fig.control('pu-x-v'), inw = fig.control('pu-w', 6), ow = fig.control('pu-w-v'), read = () => { x = inx.value / 4; w = inw.value / 4; };
      for (const i of [inx, inw]) i.addEventListener('input', () => { read(); goals.update(); draw(); });
      const sum = (/** @type {number} */ s) => bumps(s, w).reduce((a, b) => a + b, 0), rho = (/** @type {number} */ s, /** @type {number} */ k) => (sum(s) ? bumps(s, w)[k] / sum(s) : NaN), covers = () => w > 1;
      function draw() {
        read(); fig.clear(); ox.textContent = 'x = ' + num(x); ow.textContent = 'w = ' + num(w); A.frame([1, 2, 3, 4, 5], [0, 1]); B.frame([1, 2, 3, 4, 5], [0]); B.line([[0, 1], [6, 1]], { stroke: 'var(--line)', 'stroke-width': 0.7 }); B.text([6, 1], '1', { fill: 'var(--mute)', 'font-size': 13 }, -8, -6);
        for (const s of [0, 1, 2, 3, 4, 5, 6]) B.text([s, -0.1], num(s), { fill: 'var(--mute)', 'font-size': 13 }, 0, 17);
        HUE.forEach((h, k) => {
          A.graph((s) => bumps(s, w)[k], { stroke: h, 'stroke-width': 2.5 });
          /** @type {Pt[]} */ let run = []; const flush = () => { if (run.length > 1) B.line(run, { stroke: h, 'stroke-width': 2.5 }); run = []; };
          for (let i = 0; i <= 480; i++) { const r = rho(i / 80, k); if (Number.isNaN(r)) flush(); else run.push([i / 80, r]); } flush();
        });
        for (const C of [A, B]) C.line([[x, -0.1], [x, 1.25]], { stroke: 'var(--yellow)', 'stroke-width': 2 });
        const t = lines(fig, 340), r = [0, 1, 2].map((k) => rho(x, k)); t(40, 'the bumps are positive on'); t(64, `(1−w, 1+w), (3−w, 3+w),`); t(88, `(5−w, 5+w)`); t(120, covers() ? 'they cover the interval' : 'they do not cover it', { ...BOLD, fill: covers() ? 'var(--green)' : 'var(--pink)' });
        t(184, 'at the yellow line:'); if (Number.isNaN(r[0])) t(208, 'all bumps are 0', ink('pink')); else r.forEach((v, k) => t(208 + 24 * k, `ρ_{${k + 1}} = ` + num(v, 3), { ...START, fill: HUE[k] }));
      }
      const setup = () => { inx.value = 4; inw.value = 6; read(); };
      const goals = fig.goals({
        state: () => [x, w],
        targets: [
          { goal: 'Keep $w=1.5$. Find an $x$ where $\\rho_1=\\rho_2$.', setup, check: () => w !== 1.5 ? 'here $w$ is not $1.5$.' : (Math.abs(rho(x, 0) - rho(x, 1)) < 1e-9 && rho(x, 0) > 0) || '$\\rho_1=' + num(rho(x, 0), 3) + '$ and $\\rho_2=' + num(rho(x, 1), 3) + '$.', hint: 'The two bumps have the same shape. Where are they equally high?', why: 'At $x=2$ the first two bumps are equal, and the third is $0$. So $\\rho_1=\\rho_2=\\tfrac12$.' },
          { goal: 'Choose $w$ and $x$ so that we cannot divide by the sum.', setup, check: () => Number.isNaN(rho(x, 0)) || 'here the sum of the bumps is $' + num(sum(x), 3) + '$.', hint: 'Make the bumps narrow, and look between them.', why: 'At such an $x$ all three bumps are $0$. This happens for $w\\le1$, because then the three open sets do not cover the interval.' },
          { goal: 'Take a $w\\gt1$. Find an $x$ where all three $\\rho_i$ are smaller than $\\tfrac13$.', setup, impossible: true, check: () => !covers() ? 'here $w\\le1$.' : 'the largest one is $' + num(Math.max(rho(x, 0), rho(x, 1), rho(x, 2)), 3) + '$.', why: 'The three numbers have the sum $1$ at every point. If all were smaller than $\\tfrac13$, the sum would be smaller than $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A frame carried round a band whose ends are glued straight or with a turn.
  band: {
    height: 260,
    desc: 'A strip whose two ends are glued, with a pair of arrows that travels along it.',
    draw(fig) {
      const P = fig.plane(290, 100, 100, 2.4, 0.8, true); let kind = 'mobius', s = 0;
      const inp = fig.control('bd-s', 0), out = fig.control('bd-s-v'), btn = fig.choice('bd-k', () => kind, (v) => { kind = v; goals.update(); draw(); });
      inp.addEventListener('input', () => { s = inp.value / 4; goals.update(); draw(); });
      // The start is in the middle, so the pair passes the glued ends half way round.
      const passed = () => Math.floor(s + 0.5), flip = () => (kind === 'mobius' && passed() % 2 ? -1 : 1), back = () => s > 0 && Number.isInteger(s);
      function draw() {
        s = inp.value / 4; btn(); fig.clear(); out.textContent = num(s) + (s === 1 ? ' round' : ' rounds'); const x = 4 * (s + 0.5 - passed()) - 2, m = kind === 'mobius' ? -1 : 1;
        P.path([[-2, -0.7], [2, -0.7], [2, 0.7], [-2, 0.7]], { close: 1, fill: 'var(--inset)', stroke: 'none' }); P.path([[-2, 0.7], [2, 0.7]], { stroke: 'var(--mute)', 'stroke-width': 2 }); P.path([[-2, -0.7], [2, -0.7]], { stroke: 'var(--mute)', 'stroke-width': 2 }); P.path([[-2, 0], [2, 0]], { stroke: 'var(--mute)', 'stroke-width': 1, 'stroke-dasharray': '4 4' });
        arrow(P, [-2, -0.7], [0, 1.4], 'var(--violet)'); arrow(P, [2, -0.7 * m], [0, 1.4 * m], 'var(--violet)');
        arrow(P, [0, 0], [0.38, 0], 'var(--mute)', undefined, 2); arrow(P, [0, 0], [0, 0.45], 'var(--mute)', undefined, 2);
        arrow(P, [x, 0], [0.38, 0], 'var(--blue)'); arrow(P, [x, 0], [0, 0.45 * flip()], 'var(--pink)'); P.dot([x, 0], 7, 'var(--yellow)');
        fig.write(290, 210, 'grey: the pair at the start'); fig.write(290, 240, !back() ? 'the pair is on its way' : flip() > 0 ? 'back: the same pair as at the start' : 'back: the pink arrow is turned round', { 'font-weight': 700 });
      }
      const setup = (/** @type {string} */ k) => () => { kind = k; inp.value = 0; s = 0; };
      const goals = fig.goals({
        state: () => [kind, s],
        targets: [
          { goal: 'Take the Möbius band. Bring the pair back to the start with the pink arrow turned round.', setup: setup('mobius'), check: () => kind !== 'mobius' ? 'this is the cylinder.' : !back() ? 'the pair is not back at the start.' : flip() < 0 || 'the pair came back unchanged.', hint: 'Go round, and stop when the point is back.', why: 'After one round the pair has the other orientation. So no continuous choice of orientation is possible on the whole band.' },
          { goal: 'Take the Möbius band. Bring the pair back unchanged.', setup: setup('mobius'), check: () => kind !== 'mobius' ? 'this is the cylinder.' : !back() ? 'the pair is not back at the start.' : flip() > 0 || 'the pink arrow is turned round.', hint: 'One round is not enough.', why: 'Two rounds turn the arrow twice. The band on which one round is as long as two rounds here is the orientation double cover. It is a cylinder.' },
          { goal: 'Take the cylinder. Bring the pair back with the pink arrow turned round.', setup: setup('cylinder'), impossible: true, check: () => kind !== 'cylinder' ? 'this is the Möbius band.' : !back() ? 'the pair is not back at the start.' : 'the pair came back unchanged.', why: 'On the cylinder the pair (once round, up) is defined at every point and changes continuously. It is an orientation of the whole cylinder.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
