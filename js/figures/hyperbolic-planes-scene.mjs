// ABOUTME: The figures of the page on the upper half-plane: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/hyperbolic-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, add, div, fmt, num, sub } from './plane-scene.mjs';
import { meets } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
const equal = (/** @type {Pt} */ p, /** @type {Pt} */ q) => near(p[0], q[0]) && near(p[1], q[1]);
const I = /** @type {Pt} */ ([0, 1]), ONE = /** @type {Pt} */ ([1, 0]);
const range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {(t: number) => Pt} */ f, n = 160) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The hyperbolic distance. @param {Pt} z @param {Pt} w */
export const distance = (z, w) => Math.acosh(1 + abs(sub(z, w)) ** 2 / (2 * z[1] * w[1]));
/** The centre and the radius of the line through two points, or nothing if it is vertical. @param {Pt} p @param {Pt} q */
export function semicircle(p, q) { if (near(p[0], q[0])) return null; const c = (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / (2 * (q[0] - p[0])); return { c, r: Math.hypot(p[0] - c, p[1]) }; }
/** The point (az + b)/(cz + d). @param {number[]} g @param {Pt} z */
export const act = ([a, b, c, d], z) => div([a * z[0] + b, a * z[1]], [c * z[0] + d, c * z[1]]);
/** The image of z in the disk by (z − i)/(z + i). @param {Pt} z */
export const cayley = (z) => div(sub(z, I), add(z, I));
/** The angle at p between the lines to q and to r. @param {Pt} p @param {Pt} q @param {Pt} r */
export function angle(p, q, r) { const to = (/** @type {Pt} */ z) => { const w = div(sub(z, p), sub(z, [p[0], -p[1]])); return Math.atan2(w[1], w[0]); }, t = Math.abs(to(q) - to(r)); return Math.min(t, 2 * Math.PI - t); }
/** The length of the path from −2 + i up to the height h, across and down to 2 + i. @param {number} h */
export const detour = (h) => 2 * Math.log(h) + 4 / h;
/** Whether z lies in the tile |Re z| ≤ 1/2, |z| ≥ 1. @param {Pt} z */
export const inTile = (z) => Math.abs(z[0]) <= 0.5 + 1e-9 && abs(z) >= 1 - 1e-9;

/** The part of the line through p and q from p to q. @param {Pt} p @param {Pt} q */
export function segment(p, q) { const s = semicircle(p, q); if (!s) return [p, q]; const t = (/** @type {Pt} */ z) => Math.atan2(z[1], z[0] - s.c); return range(t(p), t(q), (a) => [s.c + s.r * Math.cos(a), s.r * Math.sin(a)], 60); }

// ---- the half-plane as a box ----

/** The box |x| ≤ R, y0 ≤ y ≤ y1 with the real axis. @param {any} fig @param {number} cx @param {number} cy @param {number} u @param {number} R @param {number} y1 */
function half(fig, cx, cy, u, R, y1) {
  const y0 = -0.5, m = (y0 + y1) / 2, b = (y1 - y0) / 2, P = fig.plane(cx, cy, u, R, b, true), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], z[1] - m]);
  const inside = (/** @type {Pt} */ z) => Math.abs(z[0]) <= R && z[1] >= 0 && z[1] <= y1;
  /** @type {{ z: Pt, r: number }[]} */ let dots = []; /** @type {{ x: number, y: number, w: number }[]} */ let words = []; /** @type {Pt[][]} */ let strokes = [[[-R, 0], [R, 0]]];
  return {
    inside,
    frame() {
      dots = []; words = []; strokes = [[[-R, 0], [R, 0]]];
      P.path([[-R, -b], [R, -b], [R, b], [-R, b]], { close: 1, fill: 'var(--inset)', stroke: paint('line') });
      for (let x = -Math.floor(R); x <= R; x++) P.path([at([x, 0]), at([x, y1])], { stroke: paint('line'), 'stroke-width': 0.7 });
      for (let y = 1; y <= y1; y++) P.path([at([-R, y]), at([R, y])], { stroke: paint('line'), 'stroke-width': 0.7 });
      P.path([at([-R, 0]), at([R, 0])], { stroke: paint('ink'), 'stroke-width': 2 });
    },
    /** A curve, cut off at the box. @param {Pt[]} zs @param {any} style */
    path(zs, style) { strokes.push(zs); /** @type {Pt[]} */ let run = []; for (const z of zs) { if (inside(z)) run.push(at(z)); else { if (run.length > 1) P.path(run, style); run = []; } } if (run.length > 1) P.path(run, style); },
    /** A closed region inside the box. @param {Pt[]} zs @param {any} style */
    region: (zs, style) => P.path(zs.map((z) => at([z[0], Math.min(z[1], y1)])), { close: 1, ...style }),
    /** The whole line with the feet c − r and c + r, or the vertical line at c. @param {number} c @param {number} r @param {any} style */
    line(c, r, style) { this.path(r === Infinity ? [[c, 0], [c, y1]] : range(0, Math.PI, (t) => [c + r * Math.cos(t), r * Math.sin(t)], 400), style); },
    /** @param {Pt} z @param {number} r @param {string} fill */
    dot(z, r, fill) { dots.push({ z, r }); P.dot(at(z), r, fill); },
    /** A name beside a point, where it is free. @param {Pt} z @param {string} s @param {string} c */
    name(z, s, c) {
      const w = 9 * s.length, X = z[0] * u, Y = -z[1] * u, ok = (/** @type {Pt} */ d) => { const x = X + d[0], y = Y + d[1] - 5; return Math.abs(x) + w / 2 < R * u - 2 && y - 8 > -y1 * u && y + 7 < -y0 * u && dots.every((o) => Math.abs(o.z[0] * u - x) > w / 2 + o.r || Math.abs(-o.z[1] * u - y) > 7 + o.r) && words.every((o) => Math.abs(o.x - x) > (o.w + w) / 2 || Math.abs(o.y - y) > 14); };
      const spots = /** @type {Pt[]} */ ([[0, -14], [20, 5], [-20, 5], [0, 25], [18, -10], [-18, -10], [18, 20], [-18, 20], [0, -30], [32, 5], [-32, 5], [0, 40], [28, -18], [-28, -18], [28, 28], [-28, 28]]), clear = (/** @type {Pt} */ e) => ok(e) && strokes.every((l) => l.every((q, i) => !i || !meets([l[i - 1][0] * u, -l[i - 1][1] * u], [q[0] * u, -q[1] * u], X + e[0], Y + e[1] - 5, w / 2 + 1, 8))), d = spots.find(clear) ?? spots.find(ok) ?? [0, -14]; words.push({ x: X + d[0], y: Y + d[1] - 5, w }); P.text(at(z), s, { ...THICK, ...mid(c), class: 'halo' }, d[0], d[1]);
    },
    /** A point the reader moves on the grid of halves. @param {string} key @param {string} label @param {Pt} z @param {string} c @param {(z: Pt) => boolean} ok @param {(z: Pt) => void} move */
    drag(key, label, z, c, ok, move) { dots.push({ z, r: 9 }); const back = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0], p[1] + m]); P.drag(key, label, at(z), { ok: (/** @type {Pt} */ p) => { const w = back(p); return Math.abs(w[0]) <= R - 0.5 && w[1] >= 0.5 && w[1] <= y1 - 0.5 && ok(w); }, step: 0.5, color: paint(c), say: (/** @type {Pt} */ p) => fmt(back(p)) }, (/** @type {Pt} */ p) => move(back(p))); },
  };
}

export const FIGURES = {
  // Lines through a point beside a given line.
  parallel: {
    height: 290,
    desc: 'The half-plane above the real axis. The blue line is the semicircle from −1 to 1. The yellow line is a semicircle with its centre on the axis, or a vertical half-line, and it always passes through the point P = 2i.',
    draw(fig) {
      const H = half(fig, 145, 130, 24, 5.5, 5.5), s = fig.control('pa-c', 0), out = fig.control('pa-c-v'), up = () => +s.value === 9, c = () => (up() ? 0 : +s.value / 2), r = () => (up() ? Infinity : Math.hypot(c(), 2)), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      const meet = () => up() || Math.abs(c()) > 1.5, edge = () => !up() && Math.abs(c()) === 1.5;
      function draw() {
        fig.clear(); out.textContent = up() ? 'vertical' : num(c()); H.frame(); H.line(0, 1, { stroke: paint('blue'), 'stroke-width': 3 }); H.line(c(), r(), { stroke: paint('yellow'), 'stroke-width': 3 }); H.dot([0, 2], 7, paint('ink')); H.name([0, 2], 'P', 'ink');
        const x = up() ? 0 : -3 / (2 * c()); if (meet()) H.dot([x, Math.sqrt(1 - x * x)], 6, paint('pink')); else if (edge()) H.dot([x, 0], 6, paint('pink'));
        const l = lines(fig, 312); l(46, 'the yellow line', bold('yellow')); l(70, up() ? 'vertical, from 0 up' : `centre ${num(c())}, radius ${num(r())}`); l(94, up() ? '' : `from ${num(c() - r())} to ${num(c() + r())}`); l(136, 'and the blue line', bold('blue')); l(160, meet() ? 'have one common point' : edge() ? 'come close at the edge' : 'have no common point', bold(meet() || edge() ? 'pink' : 'mute'));
      }
      const setup = () => { s.value = 0; }, now = () => (meet() ? 'they have one common point.' : edge() ? 'they come close at the edge, but do not meet.' : 'they have no common point.');
      const goals = fig.goals({
        state: () => [+s.value],
        targets: [
          { goal: 'Find a line through $P$ that meets the blue line.', setup, check: () => meet() || now(), hint: 'Move the centre far enough to one side.', why: 'For the centre $c$ the circles are $x^2+y^2=1$ and $x^2+y^2-2cx=4$. So $x=-\\frac3{2c}$, and this lies between $-1$ and $1$ if $|c|\\gt\\frac32$. The vertical line meets the blue one too.' },
          { goal: 'Find a line through $P$ that does not meet the blue line, but has a common end with it on the real axis.', setup, check: () => edge() || now(), hint: 'The blue line ends at $-1$ and $1$. The two ends of the yellow line have the product $-4$.', why: 'For $c=\\pm\\frac32$ the yellow line goes from $-4$ to $1$ or from $-1$ to $4$. The points of the real axis do not belong to the half-plane. All lines through $P$ between these two miss the blue line.' },
          { goal: 'Find a line through $P$ that meets the blue line in two points.', setup, impossible: true, check: () => now(), why: 'The two circles have their centres on the real axis. If we subtract the equations, $y^2$ disappears, and there is only one $x$. So two different lines have at most one common point, as in the usual plane.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Up, across and down again.
  ruler: {
    height: 300,
    desc: 'Two points at the height 1. The yellow path goes up from the first one to the height h, then across, and down to the second one. The blue arc is the shortest path.',
    draw(fig) {
      const H = half(fig, 145, 145, 38, 3.5, 6.5), s = fig.control('ru-h', 2), out = fig.control('ru-h-v'), h = () => +s.value / 2, A = /** @type {Pt} */ ([-2, 1]), B = /** @type {Pt} */ ([2, 1]), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); out.textContent = num(h()); H.frame(); H.path(segment(A, B), { stroke: paint('blue'), 'stroke-width': 2.5 }); H.path(/** @type {Pt[]} */ ([A, [-2, h()], [2, h()], B]), { stroke: paint('yellow'), 'stroke-width': 3 }); for (const z of [A, B]) H.dot(z, 6, paint('ink'));
        const l = lines(fig, 312); l(46, 'the yellow path', bold('yellow')); l(74, `up: ln ${num(h())} = ${num(Math.log(h()))}`); l(98, `across: 4/${num(h())} = ${num(4 / h())}`); l(122, `down: ${num(Math.log(h()))}`); l(150, `length ${num(detour(h()))}`, bold('yellow')); l(194, 'the blue arc', bold('blue')); l(218, `length ${num(distance(A, B))}`, bold('blue'));
      }
      const setup = () => { s.value = 2; }, now = () => `the length is $${num(detour(h()))}$.`;
      const goals = fig.goals({
        state: () => [h()],
        targets: [
          { goal: 'Find the height with the shortest yellow path.', setup, check: () => h() === 2 || now(), hint: 'Try all heights.', why: 'The length is $2\\ln h+\\frac4h$. The derivative $\\frac2h-\\frac4{h^2}$ is $0$ for $h=2$. Going up costs something, but then the way across is cheaper.' },
          { goal: 'Go so high that the yellow path is longer than the direct way at the height $1$, which has the length $4$.', setup, check: () => detour(h()) > 4 + 1e-9 || now(), hint: 'Go up a lot.', why: 'High up the way across costs almost nothing. But the way up and down has the length $2\\ln h$, and this grows without a bound.' },
          { goal: 'Find a height for which the yellow path is shorter than the blue arc.', setup, impossible: true, check: () => now(), why: 'The best yellow path has the length $2\\ln2+2\\approx3.39$. The blue arc has the length $2.89$, and it is the shortest of all paths. The next section shows this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The line through two points and their distance.
  geodesic: {
    height: 290,
    desc: 'Two points P and Q of the half-plane, the line through them and the shortest path between them.',
    draw(fig) {
      const H = half(fig, 145, 130, 33, 4, 6.5); let P = /** @type {Pt} */ ([-1, 1]), Q = /** @type {Pt} */ ([2, 2]); const change = () => { goals.update(); draw(); }, d = () => distance(P, Q), e = () => abs(sub(P, Q));
      function draw() {
        fig.clear(); H.frame(); const s = semicircle(P, Q); H.line(s ? s.c : P[0], s ? s.r : Infinity, { stroke: paint('blue'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }); H.path(segment(P, Q), { stroke: paint('blue'), 'stroke-width': 3 });
        H.drag('P', 'the point P', P, 'yellow', (z) => !equal(z, Q), (z) => { P = z; change(); }); H.drag('Q', 'the point Q', Q, 'green', (z) => !equal(z, P), (z) => { Q = z; change(); }); H.name(P, 'P', 'yellow'); H.name(Q, 'Q', 'green');
        const l = lines(fig, 312); l(46, `P = ${fmt(P)}`, bold('yellow')); l(70, `Q = ${fmt(Q)}`, bold('green')); l(108, s ? `semicircle, centre ${num(s.c)}` : 'vertical line', bold('blue')); l(132, s ? `radius ${num(s.r)}` : ''); l(170, `usual distance ${num(e())}`); l(194, `hyperbolic distance ${num(d(), 3)}`, BOLD);
      }
      const setup = () => { P = [-1, 1]; Q = [2, 2]; };
      const goals = fig.goals({
        state: () => [...P, ...Q],
        targets: [
          { goal: 'Make the line through $P$ and $Q$ a vertical half-line.', setup, check: () => near(P[0], Q[0]) || 'it is a semicircle.', hint: 'Put one point above the other.', why: 'If the real parts are equal, no semicircle with its centre on the axis contains both points. The shortest path goes straight up.' },
          { goal: 'Find two points with the usual distance $1$ and a hyperbolic distance less than $0.25$.', setup, check: () => (!near(e(), 1) ? `the usual distance is $${num(e())}$.` : d() < 0.25 || `the hyperbolic distance is $${num(d(), 3)}$.`), hint: 'At the height $y$ a short step has the length $\\frac1y$ times its usual length.', why: 'At the height $5$ a horizontal step of length $1$ is only about $\\frac15$ long. Near the real axis the same step is very long.' },
          { goal: 'Find two different points for which the shortest path is a horizontal segment.', setup, impossible: true, check: () => (near(P[1], Q[1]) ? 'the shortest path makes a bend upwards.' : 'the two points have different heights.'), why: 'Higher up all steps are cheaper. So it is always worth going up a little on the way.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two points and their images under −1/z.
  inversion: {
    height: 290,
    desc: 'Two points P and Q of the half-plane and their images P′ and Q′ under the map −1/z. The dashed semicircle has the radius 1.',
    draw(fig) {
      const H = half(fig, 145, 130, 33, 4, 5.5), S = [0, -1, 1, 0]; let P = /** @type {Pt} */ ([1, 1]), Q = /** @type {Pt} */ ([2, 2]); const change = () => { goals.update(); draw(); }, im = () => [act(S, P), act(S, Q)], e = () => abs(sub(P, Q)), f = () => abs(sub(im()[0], im()[1]));
      function draw() {
        fig.clear(); H.frame(); H.line(0, 1, { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }); const [p, q] = im(); H.path(segment(P, Q), { stroke: paint('yellow'), 'stroke-width': 2.5 }); H.path(segment(p, q), { stroke: paint('green'), 'stroke-width': 2.5 }); H.dot(p, 6, paint('green')); H.dot(q, 6, paint('green'));
        H.drag('P', 'the point P', P, 'yellow', (z) => !equal(z, Q), (z) => { P = z; change(); }); H.drag('Q', 'the point Q', Q, 'yellow', (z) => !equal(z, P), (z) => { Q = z; change(); }); H.name(P, 'P', 'yellow'); H.name(Q, 'Q', 'yellow'); H.name(p, 'P′', 'green'); H.name(q, 'Q′', 'green');
        const l = lines(fig, 312); l(46, 'usual distance', BOLD); l(70, `P and Q: ${num(e(), 3)}`, { ...START, ...mid('yellow') }); l(94, `P′ and Q′: ${num(f(), 3)}`, { ...START, ...mid('green') }); l(138, 'hyperbolic distance', BOLD); l(162, `P and Q: ${num(distance(P, Q), 3)}`, { ...START, ...mid('yellow') }); l(186, `P′ and Q′: ${num(distance(p, q), 3)}`, { ...START, ...mid('green') });
      }
      const setup = () => { P = [1, 1]; Q = [2, 2]; }, now = () => `the usual distances are $${num(e(), 3)}$ and $${num(f(), 3)}$.`;
      const goals = fig.goals({
        state: () => [...P, ...Q],
        targets: [
          { goal: 'Make the usual distance of the images larger than the usual distance of $P$ and $Q$.', setup, check: () => f() > e() + 1e-9 || now(), hint: 'What does the map do with points close to $0$?', why: 'The images have the usual distance $\\frac{|P-Q|}{|P|\\,|Q|}$. This is larger than $|P-Q|$ if $|P|\\,|Q|\\lt1$.' },
          { goal: 'Find two points for which the usual distance does not change.', setup, check: () => near(e(), f()) || now(), hint: 'You need $|P|\\,|Q|=1$.', why: 'For example $\\frac i2$ and $2i$, which exchange their places. Another pair is $\\frac12+\\frac i2$ and $1+i$.' },
          { goal: 'Find two points for which the hyperbolic distance changes.', setup, impossible: true, check: () => 'the two hyperbolic distances are equal.', why: 'The usual distance is divided by $|P|\\,|Q|$. The heights are divided by $|P|^2$ and $|Q|^2$. In $\\frac{|P-Q|^2}{\\operatorname{Im}P\\,\\operatorname{Im}Q}$ these factors cancel.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Repeating z ↦ t − 1/z.
  types: {
    height: 290,
    desc: 'The point 2i and its images when the map t − 1/z is repeated twelve times. Green points are the fixed points of the map.',
    draw(fig) {
      const H = half(fig, 145, 130, 33, 4, 4.5), s = fig.control('ty-t', 6), out = fig.control('ty-t-v'), t = () => +s.value / 2, change = () => { goals.update(); draw(); }; s.addEventListener('input', change); const kind = () => Math.sign(Math.abs(t()) - 2), back = () => (t() === 0 ? 2 : Math.abs(t()) === 1 ? 3 : 0);
      function draw() {
        fig.clear(); out.textContent = num(t()); H.frame(); let z = /** @type {Pt} */ ([0, 2]); const Z = [z]; for (let k = 0; k < 12; k++) Z.push((z = act([t(), -1, 1, 0], z)));
        H.path(Z, { stroke: paint('mute'), 'stroke-width': 1 }); const w = Math.sqrt(Math.abs(t() * t() / 4 - 1)), h = t() / 2; if (kind() > 0) H.line(h, w, { stroke: paint('green'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' });
        for (const p of Z.slice(1).reverse()) H.dot(p, 5, paint('yellow')); H.dot(Z[0], 8, paint('yellow')); if (kind() < 0) H.dot([h, w], 6, paint('green')); else for (const x of new Set([h - w, h + w])) H.dot([x, 0], 6, paint('green'));
        const l = lines(fig, 312); l(46, `z goes to ${t() ? `${num(t())} ` : ''}− 1/z`, bold('yellow')); l(70, `trace ${num(t())}`); l(112, ['elliptic', 'parabolic', 'hyperbolic'][kind() + 1], bold('green')); l(136, 'fixed points:'); l(160, kind() < 0 ? `${fmt([h, w])}, in the half-plane` : kind() ? `${num(h - w)} and ${num(h + w)}, on the axis` : `${num(h)}, on the axis`); l(202, back() ? `back after ${back()} steps` : 'not back after 12 steps', bold(back() ? 'yellow' : 'mute'));
      }
      const setup = () => { s.value = 6; }, now = () => ['the fixed point lies in the half-plane.', 'there is one fixed point, on the axis.', 'there are two fixed points, both on the axis.'][kind() + 1];
      const goals = fig.goals({
        state: () => [t()],
        targets: [
          { goal: 'Find a map that brings the point back after exactly three steps.', setup, check: () => back() === 3 || (back() ? 'it is back after two steps.' : 'it does not come back in twelve steps.'), hint: 'The trace must be small.', why: 'For $t=1$ the matrix $\\begin{pmatrix}1&-1\\\\1&0\\end{pmatrix}$ has the third power $-I$, and for $t=-1$ the third power is $I$. Both $I$ and $-I$ move nothing. The map is a rotation by a third of a turn round its fixed point.' },
          { goal: 'Find a map with exactly one fixed point, and this one on the axis.', setup, check: () => kind() === 0 || now(), hint: 'The equation $z^2-tz+1=0$ must have a double solution.', why: 'For $t=\\pm2$ the equation is $(z\\mp1)^2=0$. The points creep towards the fixed point and never reach it.' },
          { goal: 'Find a map with one fixed point in the half-plane and another one on the axis.', setup, impossible: true, check: () => now(), why: 'The equation $z^2-tz+1=0$ has real coefficients. If one solution is not real, the other one is its conjugate, and this lies below the axis.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Angles and area of a triangle.
  triangle: {
    height: 290,
    desc: 'A triangle with the corners A, B and C in the half-plane. Its sides are parts of semicircles or of vertical lines. Beside it stand its angles and its area.',
    draw(fig) {
      const H = half(fig, 145, 130, 33, 4, 5.5), N = ['A', 'B', 'C'], COL = ['yellow', 'green', 'blue']; let V = /** @type {Pt[]} */ ([[-1, 2], [1, 2], [0, 3]]); const change = () => { goals.update(); draw(); };
      const angles = () => V.map((p, i) => angle(p, V[(i + 1) % 3], V[(i + 2) % 3])), sum = () => angles().reduce((a, b) => a + b, 0), area = () => Math.PI - sum(), flat = () => area() < 1e-6, deg = (/** @type {number} */ x) => `${num((x * 180) / Math.PI, 1)}°`;
      function draw() {
        fig.clear(); H.frame(); const E = V.map((p, i) => segment(p, V[(i + 1) % 3])); H.region(E.flat(), { stroke: 'none', fill: wash('violet', 22) }); for (const e of E) H.path(e, { stroke: paint('ink'), 'stroke-width': 2 });
        V.forEach((p, i) => H.drag(N[i], `the corner ${N[i]}`, p, COL[i], (z) => V.every((w, j) => j === i || !equal(w, z)), (z) => { V = V.map((w, j) => (j === i ? z : w)); change(); })); V.forEach((p, i) => H.name(p, N[i], COL[i]));
        const l = lines(fig, 312); angles().forEach((a, i) => l(46 + 24 * i, `angle at ${N[i]}: ${deg(a)}`, { ...START, ...mid(COL[i]) })); l(134, `sum ${deg(sum())}`, BOLD); l(172, flat() ? 'all on one line' : `area ${num(area(), 3)}`, bold(flat() ? 'pink' : 'violet'));
      }
      const setup = () => { V = [[-1, 2], [1, 2], [0, 3]]; }, line = () => flat() && 'the three points lie on one line.', now = () => `the area is $${num(area(), 3)}$ and the sum is $${num((sum() * 180) / Math.PI, 1)}^\\circ$.`;
      const goals = fig.goals({
        state: () => V.flat(),
        targets: [
          { goal: 'Make a triangle with an area larger than $1.5$.', setup, check: () => line() || area() > 1.5 || now(), hint: 'Large triangles have small angles. Bring all three corners close to the axis.', why: 'The angles are now so small that $\\pi$ minus their sum is larger than $1.5$. The area can come close to $\\pi$, but it is always smaller.' },
          { goal: 'Make a triangle with an angle sum larger than $175^\\circ$.', setup, check: () => line() || sum() > (175 * Math.PI) / 180 || now(), hint: 'Make a small triangle. Remember where a step of length $\\frac12$ is short.', why: 'High up these triangles are small, and small triangles look almost like triangles of the usual plane.' },
          { goal: 'Make a triangle with an angle sum of $180^\\circ$ or more.', setup, impossible: true, check: () => line() || now(), why: 'The area is $\\pi$ minus the sum of the angles, and it is positive. If the three points lie on one line, the angles are $0$, $0$ and $180^\\circ$, but this is no triangle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The half-plane and the disk side by side.
  disk: {
    height: 300,
    desc: 'Left: the half-plane with a point P and the line through i and P. Right: the disk with the images. The point i becomes the centre, and the line becomes a diameter.',
    draw(fig) {
      const H = half(fig, 150, 126, 34, 3.5, 5.5), D = fig.plane(440, 126, 96, 1.06, 1.06, true); let P = /** @type {Pt} */ ([2, 1]); const change = () => { goals.update(); draw(); }, w = () => cayley(P);
      function draw() {
        fig.clear(); H.frame(); const c = equal(P, I) ? null : semicircle(I, P); if (!equal(P, I)) H.line(c ? c.c : 0, c ? c.r : Infinity, { stroke: paint('blue'), 'stroke-width': 2.5 }); H.dot(I, 6, paint('green')); H.drag('P', 'the point P', P, 'yellow', () => true, (z) => { P = z; change(); }); H.name(P, 'P', 'yellow'); if (!equal(P, I)) H.name(I, 'i', 'green');
        D.ring([0, 0], 1, { fill: 'var(--inset)', stroke: paint('ink'), 'stroke-width': 2 }); const n = abs(w()); if (n > 1e-9) { const e = /** @type {Pt} */ ([w()[0] / n, w()[1] / n]); D.path([[-e[0], -e[1]], e], { stroke: paint('blue'), 'stroke-width': 2.5 }); } D.dot([0, 0], 6, paint('green')); D.dot(w(), 8, paint('yellow'));
        fig.write(295, 256, `P = ${fmt(P)} goes to ${fmt(w())}`, { ...THICK, ...mid('yellow') }); fig.write(295, 282, `distance from i: ${num(distance(P, I), 3)}`);
      }
      const setup = () => { P = [2, 1]; }, now = () => `the image is $${fmt(w())}$.`;
      const goals = fig.goals({
        state: () => P,
        targets: [
          { goal: 'Move the image to the centre of the disk.', setup, check: () => equal(P, I) || now(), hint: 'When is $\\frac{z-i}{z+i}=0$?', why: '$i$ goes to $0$. In the disk the point $i$ is not special: another map of the half-plane moves any other point to the centre.' },
          { goal: 'Move the image to the horizontal diameter, to the left of the centre.', setup, check: () => (near(w()[1], 0) && w()[0] < -1e-9) || now(), hint: 'Which line of the half-plane becomes this diameter?', why: 'The points $iy$ go to $\\frac{y-1}{y+1}$. This is negative for $y\\lt1$, for example $-\\frac13$ for $\\frac i2$.' },
          { goal: 'Move the image to the circle at the edge of the disk.', setup, impossible: true, check: () => now(), why: 'A point $z$ of the half-plane is closer to $i$ than to $-i$. So $|z-i|\\lt|z+i|$, and the image lies inside. The points of the edge are the images of the real axis and of $\\infty$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Moving a point into the tile with z + 1, z − 1 and −1/z.
  tile: {
    height: 290, last: 170,
    desc: 'The half-plane with the tile above the unit circle between −1/2 and 1/2. Buttons move the yellow point by z + 1, z − 1 or −1/z.',
    draw(fig) {
      const H = half(fig, 145, 130, 33, 4, 4.5), LOW = act([0, -1, 1, 0], act([1, -2, 0, 1], [0.3, 1.2])), HIGH = /** @type {Pt} */ ([0, 2]), GEN = /** @type {Record<string, number[]>} */ ({ S: [0, -1, 1, 0], T: [1, 1, 0, 1], U: [1, -1, 0, 1] }); let from = LOW, z = LOW, steps = 0, stop = false; const change = () => { goals.update(); draw(); };
      fig.press('ti-m', (/** @type {string} */ v) => { if (v === 'R') { z = from; steps = 0; stop = false; } else { const w = act(GEN[v], z); stop = Math.abs(w[0]) > 3.6; if (!stop) { z = w; steps++; } } change(); });
      function draw() {
        fig.clear(); H.frame(); H.region([...range((2 * Math.PI) / 3, Math.PI / 3, (t) => [Math.cos(t), Math.sin(t)], 40), [0.5, 4.5], [-0.5, 4.5]], { stroke: paint('violet'), 'stroke-width': 2, fill: wash('violet', 22) }); for (let k = -3; k <= 3; k++) { if (k) H.path(range((2 * Math.PI) / 3, Math.PI / 3, (t) => [k + Math.cos(t), Math.sin(t)], 40), { stroke: paint('mute'), 'stroke-width': 1 }); } for (const x of [-3.5, -2.5, -1.5, 1.5, 2.5, 3.5]) H.path([[x, Math.sqrt(3) / 2], [x, 4.5]], { stroke: paint('mute'), 'stroke-width': 1 });
        H.dot(z, 8, paint('yellow')); const l = lines(fig, 312); l(46, `z = ${fmt(z, 3)}`, bold('yellow')); l(70, `height ${num(z[1], 3)}`); l(94, `steps: ${steps}`); l(136, inTile(z) ? 'in the violet tile' : 'not in the violet tile', bold(inTile(z) ? 'violet' : 'mute')); l(170, stop ? 'this step leaves the picture' : '', bold('pink'));
      }
      const setup = (/** @type {Pt} */ p) => () => { from = z = p; steps = 0; stop = false; }, now = () => `the height is $${num(z[1], 3)}$.`;
      const goals = fig.goals({
        state: () => [...z, steps],
        targets: [
          { goal: 'Move the point into the violet tile.', setup: setup(LOW), check: () => inTile(z) || 'the point is not in the tile.', hint: 'If the point lies below the unit circle, $-\\frac1z$ lifts it. Then move it to the middle.', why: 'The shortest way is $z\\mapsto-\\frac1z$ and then two times $z\\mapsto z+1$. Every point of the half-plane can be moved into the tile with these maps.' },
          { goal: 'Start at $2i$ and bring the point below the height $0.1$.', setup: setup(HIGH), check: () => z[1] < 0.1 || now(), hint: 'First $-\\frac1z$, then move sideways, then $-\\frac1z$ again.', why: 'The map $-\\frac1z$ divides the height by $|z|^2$. A point far to the side has a large $|z|$.' },
          { goal: 'Start at $2i$ and bring the point above the height $2$.', setup: setup(HIGH), impossible: true, check: () => now(), why: 'The new height is $\\frac2{|cz+d|^2}$ with whole numbers $c,d$ that are not both $0$. For $z=2i$ we have $|cz+d|^2=4c^2+d^2\\ge1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
