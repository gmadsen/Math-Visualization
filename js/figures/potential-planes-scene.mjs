// ABOUTME: The figures of the page on harmonic functions: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/potential-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), polar = (/** @type {Pt} */ c, /** @type {number} */ r, /** @type {number} */ t) => /** @type {Pt} */ ([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]);
/** Terms that can be added to ax² + cy², each with its value and its two second derivatives. @type {Record<string, { u: (z: Pt) => number, xx: (z: Pt) => number, yy: (z: Pt) => number }>} */
export const TERMS = {
  none: { u: () => 0, xx: () => 0, yy: () => 0 },
  xy: { u: ([x, y]) => 2 * x * y, xx: () => 0, yy: () => 0 },
  wave: { u: ([x, y]) => x ** 3 - 3 * x * y * y, xx: ([x]) => 6 * x, yy: ([x]) => -6 * x },
  cube: { u: ([x]) => x ** 3, xx: ([x]) => 6 * x, yy: () => 0 },
};
/** Functions with their gradient and their centres, points that do not belong to the region. @type {Record<string, { u: (z: Pt) => number, grad: (z: Pt) => Pt, holes: Pt[], harmonic: boolean }>} */
export const FIELDS = {
  saddle: { u: ([x, y]) => x * x - y * y, grad: ([x, y]) => [2 * x, -2 * y], holes: [], harmonic: true },
  log: { u: ([x, y]) => Math.log(Math.hypot(x, y)), grad: ([x, y]) => [x / (x * x + y * y), y / (x * x + y * y)], holes: [[0, 0]], harmonic: true },
  two: { u: ([x, y]) => Math.log(Math.hypot(x - 0.5, y)) - Math.log(Math.hypot(x + 0.5, y)), grad: ([x, y]) => { const p = (x - 0.5) ** 2 + y * y, q = (x + 0.5) ** 2 + y * y; return [(x - 0.5) / p - (x + 0.5) / q, y / p - y / q]; }, holes: [[0.5, 0], [-0.5, 0]], harmonic: true },
  bowl: { u: ([x, y]) => x * x + y * y, grad: ([x, y]) => [2 * x, 2 * y], holes: [], harmonic: false },
};
/** The mean value of u on a circle. @param {(z: Pt) => number} u @param {Pt} c @param {number} r @param {number} [n] */
export const mean = (u, c, r, n = 1440) => { let s = 0; for (let i = 0; i < n; i++) s += u(polar(c, r, (2 * PI * i) / n)); return s / n; };
/** The change of a conjugate function once round a circle: the integral of the outward derivative of u. @param {string} k @param {Pt} c @param {number} r @param {number} [n] */
export const round = (k, c, r, n = 1440) => 2 * PI * r * mean((z) => { const g = FIELDS[k].grad(z); return (g[0] * (z[0] - c[0]) + g[1] * (z[1] - c[1])) / r; }, c, r, n);
/** How many holes lie inside the circle? @param {string} k @param {Pt} c @param {number} r */
export const caught = (k, c, r) => FIELDS[k].holes.filter((h) => Math.hypot(h[0] - c[0], h[1] - c[1]) < r).length;
/** The function on the disk in the figure of the maximum. @param {Pt} z */
export const hill = ([x, y]) => x * x - y * y + x;
/** The Poisson kernel of the unit disk for the point z, at the angle t of the circle. @param {Pt} z @param {number} t */
export const kernel = ([x, y], t) => (1 - x * x - y * y) / ((Math.cos(t) - x) ** 2 + (Math.sin(t) - y) ** 2);
/** The harmonic function with the value 1 on the arc from −b to b and 0 on the rest of the circle. @param {Pt} z @param {number} b */
export const warm = ([x, y], b) => { const p = [Math.cos(b) - x, Math.sin(b) - y], q = [Math.cos(b) - x, -Math.sin(b) - y], a = Math.atan2(q[0] * p[1] - q[1] * p[0], q[0] * p[0] + q[1] * p[1]); return (a < 0 ? a + 2 * PI : a) / PI - b / PI; };
/** One lift: the inner cell i of the board gets the mean value of its four neighbours. @param {number[]} v @param {number} i */
export const lift = (v, i) => v.map((x, j) => (j === i ? (v[i - 1] + v[i + 1] + v[i - 5] + v[i + 5]) / 4 : x));
/** The inner cells of a board with five rows of five cells. */
export const INNER = [6, 7, 8, 11, 12, 13, 16, 17, 18];
/** The first board: 8 on the upper edge, 0 elsewhere. */
export const BOARD = Array.from({ length: 25 }, (_, i) => (i < 5 ? 8 : 0));
/** The harmonic function of |x| between the radii e and 1 with the value 1 inside and 0 outside, in the plane or in space. @param {string} k @param {number} e @param {number} r */
export const between = (k, e, r) => (r <= e ? 1 : k === 'plane' ? Math.log(r) / Math.log(e) : (1 / r - 1) / (1 / e - 1));

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // The two second derivatives.
  bend: {
    height: 300, last: 250,
    desc: 'The square from −1.5 to 1.5 in both directions. It is yellow where u is positive and blue where u is negative. The yellow point is z.',
    draw(fig) {
      const P = fig.plane(152, 140, 80, 1.55), A = slider(fig, 'be-a', 1, () => change()), B = slider(fig, 'be-c', 1, () => change()); let k = 'none', z = /** @type {Pt} */ ([0.5, 0.5]); const change = () => { goals.update(); draw(); }, show = fig.choice('be-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), a = () => A.v, c = () => B.v, T = () => TERMS[k], u = (/** @type {Pt} */ w) => a() * w[0] ** 2 + c() * w[1] ** 2 + T().u(w), xx = (/** @type {Pt} */ w) => 2 * a() + T().xx(w), yy = (/** @type {Pt} */ w) => 2 * c() + T().yy(w), sum = (/** @type {Pt} */ w) => xx(w) + yy(w), harmonic = () => k !== 'cube' && a() + c() === 0, zero = () => !a() && !c() && k === 'none';
      function draw() {
        show(); A.show(num(a())); B.show(num(c())); fig.clear(); const n = 12, s = 3 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -1.5 + i * s, y = -1.5 + j * s, v = u([x + s / 2, y + s / 2]); if (Math.abs(v) > 0.02) P.cell(x, y, s, s, paint(v > 0 ? 'yellow' : 'blue'), Math.min(0.75, 0.12 + Math.abs(v) * 0.16)); } P.path([[-1.5, 0], [1.5, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); P.path([[0, -1.5], [0, 1.5]], { stroke: paint('mute'), 'stroke-width': 1 });
        P.drag('z', 'the point z', z, { step: 0.5, r: 9, ok: (/** @type {Pt} */ [x, y]) => Math.abs(x) <= 1.01 && Math.abs(y) <= 1.01, say: () => `x = ${num(z[0])}, y = ${num(z[1])}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312), q = sum(z), bends = (/** @type {number} */ v) => (v > 0 ? 'bends up' : v < 0 ? 'bends down' : 'does not bend'); l(40, `at z = (${num(z[0])}, ${num(z[1])}): u = ${num(u(z))}`, bold('yellow')); l(76, `across: u_{xx} = ${num(xx(z))}`); l(98, bends(xx(z))); l(130, `up: u_{yy} = ${num(yy(z))}`); l(152, bends(yy(z))); l(188, `sum at z: ${num(q)}`, bold(q ? 'pink' : 'green')); l(224, zero() ? 'u = 0 everywhere' : harmonic() ? 'the sum is 0 at every point' : 'the sum is not 0 everywhere', BOLD);
      }
      const setup = () => { A.v = 1; B.v = 1; k = 'none'; z = [0.5, 0.5]; };
      const goals = fig.goals({
        state: () => [A.v, B.v, k, z],
        targets: [
          { goal: 'Take $a=1$. Make the sum $0$ at every point.', setup, check: () => (a() !== 1 ? 'choose $a=1$.' : harmonic() || `the sum at $z$ is $${num(sum(z))}$${sum(z) ? '' : ', but not at every point'}.`), hint: 'The number $c$ must balance $a$.', why: 'The sum is $2a+2c$, plus the part of the extra term. So $c=-1$, and the extra term must have the sum $0$ too: for $x^3$ this is false.' },
          { goal: 'Make the sum $0$ at $z$, but not at every point.', setup, check: () => (sum(z) ? `the sum at $z$ is $${num(sum(z))}$.` : !harmonic() || 'it is $0$ at every point.'), hint: 'The term $x^3$ gives $6x$. So the sum depends on the place.', why: 'With $x^3$ the sum is $2a+2c+6x$. It is $0$ only on the line $x=-\\frac{a+c}3$. The equation that we will study must hold at every point.' },
          { goal: 'Make the sum $0$ at every point, and make $u$ larger at all points near $0$ than at $0$.', setup, impossible: true, check: () => (!harmonic() ? 'the sum is not $0$ everywhere.' : 'near $0$ there are points where $u$ is not larger than $u(0)=0$.'), why: 'Then $u$ would bend up, or at least not down, in both directions at $0$. For $a\\ne0$ the sum $0$ makes it bend down in one of them. For $a=c=0$ the extra term alone has both signs near $0$, or $u=0$ everywhere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Once round a circle.
  loop: {
    height: 300, last: 250,
    desc: 'A circle in the plane. The bars on it show how fast u grows outwards: green bars point outwards where u grows, pink bars point inwards where it falls. Small rings are the points that do not belong to the region.',
    draw(fig) {
      const P = fig.plane(152, 140, 42, 3); let k = 'log', c = /** @type {Pt} */ ([1, 1]); const C = slider(fig, 'lo-r', 0, () => change()), F = () => FIELDS[k], R = () => 0.75 + C.v / 2, change = () => { goals.update(); draw(); }, show = fig.choice('lo-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), turn = () => Math.round((round(k, c, R()) / (2 * PI)) * 1e6) / 1e6 || 0, inn = () => caught(k, c, R());
      function draw() {
        show(); C.show(num(R())); fig.clear(); P.ring(c, R(), { stroke: paint('blue'), 'stroke-width': 3 }); const f = F(); for (let i = 0; i < 36; i++) { const w = polar(c, R(), (2 * PI * i) / 36), g = f.grad(w), n = (g[0] * (w[0] - c[0]) + g[1] * (w[1] - c[1])) / R(), h = Math.sign(n) * Math.min(0.24, 0.2 * Math.abs(n)); if (Math.abs(h) > 0.02) P.path([w, polar(c, R() + h, (2 * PI * i) / 36)], { stroke: paint(h > 0 ? 'green' : 'pink'), 'stroke-width': 3 }); }
        for (const h of f.holes) P.dot(h, 5, 'var(--inset)', { stroke: paint('ink'), 'stroke-width': 2 });
        P.drag('c', 'the centre of the circle', c, { step: 0.5, r: 9, ok: (/** @type {Pt} */ [x, y]) => Math.abs(x) <= 1 && Math.abs(y) <= 1, say: () => `x = ${num(c[0])}, y = ${num(c[1])}` }, (/** @type {Pt} */ w) => { c = w; change(); });
        const l = lines(fig, 312), t = turn(); l(48, 'green: u grows outwards', bold('green')); l(72, 'pink: u falls outwards', bold('pink')); l(120, 'change of v, once round:', BOLD); l(144, t ? `${t === 1 ? '' : t === -1 ? '−' : num(t) + ' · '}2π` : '0', bold(t ? 'pink' : 'green')); l(192, `missing points inside: ${inn()}`); l(228, t ? 'no v on this circle' : 'v closes up on this circle', bold(t ? 'pink' : 'green'));
      }
      const setup = () => { k = 'log'; c = [1, 1]; C.v = 0; };
      const goals = fig.goals({
        state: () => [k, c, C.v],
        targets: [
          { goal: 'Find a circle on which $v$ does not close up.', setup, check: () => turn() !== 0 || 'here $v$ comes back to its first value.', hint: 'Which points are missing in the region?', why: 'If a circle goes round one missing point, $v$ changes by $\\pm2\\pi$. For $u=\\ln|z|$ the function $v$ is the angle of $z$, up to a constant.' },
          { goal: 'Take the function with two missing points. Put both into the circle, so that $v$ closes up.', setup, check: () => (k !== 'two' ? 'choose the third function.' : inn() < 2 ? `there are $${inn()}$ missing points inside.` : turn() === 0 || '$v$ does not close up.'), hint: 'Place the centre at $0$ and make the circle larger.', why: 'One missing point gives $+2\\pi$, the other one $-2\\pi$. Together this is $0$.' },
          { goal: 'Take $u=x^2-y^2$. Find a circle on which $v$ does not close up.', setup, impossible: true, check: () => (k !== 'saddle' ? 'choose the first function.' : '$v$ closes up.'), why: 'The region has no missing point. The change is the integral of $\\Delta u=0$ over the disk inside the circle. One function is $v=2xy$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The mean value on a circle.
  mean: {
    height: 300,
    desc: 'Left: a circle and its centre. Right: the values of u on the circle, once round, with the value at the centre in yellow and the mean value in green.',
    draw(fig) {
      const P = fig.plane(145, 135, 42, 3), Q = fig.plane(435, 135, 1, 126, 126, true); let k = 'saddle', c = /** @type {Pt} */ ([1, 0.5]); const C = slider(fig, 'me-r', 0, () => change()), F = () => FIELDS[k], R = () => 0.75 + C.v / 2, change = () => { goals.update(); draw(); }, show = fig.choice('me-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), m = () => mean(F().u, c, R()), v = () => F().u(c), lost = () => F().holes.some((h) => near(h[0], c[0]) && near(h[1], c[1])), inn = () => caught(k, c, R()) > 0, diff = () => Math.round((m() - v()) * 1e6) / 1e6 || 0;
      function draw() {
        show(); C.show(num(R())); fig.clear(); P.ring(c, R(), { stroke: paint('blue'), 'stroke-width': 3 }); for (const h of F().holes) P.dot(h, 5, 'var(--inset)', { stroke: paint('ink'), 'stroke-width': 2 });
        P.drag('c', 'the centre of the circle', c, { step: 0.5, r: 9, ok: (/** @type {Pt} */ [x, y]) => Math.abs(x) <= 1 && Math.abs(y) <= 1, say: () => `x = ${num(c[0])}, y = ${num(c[1])}` }, (/** @type {Pt} */ w) => { c = w; change(); });
        const V = range(0, 2 * PI, 120).map((t) => F().u(polar(c, R(), t))), all = lost() ? V : [...V, v()], hi = Math.max(...all), lo = Math.min(...all), d = Math.max(hi - lo, 0.5), y = (/** @type {number} */ s) => ((s - (hi + lo) / 2) / d) * 220; Q.path(corners(-124, -124, 248, 248), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); if (!lost()) Q.path([[-124, y(v())], [124, y(v())]], { stroke: paint('yellow'), 'stroke-width': 3 }); Q.path([[-124, y(m())], [124, y(m())]], { stroke: paint('green'), 'stroke-width': 3, 'stroke-dasharray': '8 6' }); Q.path(V.map((s, i) => [-124 + (248 * i) / 120, y(s)]), { stroke: paint('blue'), 'stroke-width': 3 });
        fig.write(290, 284, lost() ? `the centre is not in the region; mean ${num(m(), 3)}` : `centre ${num(v(), 3)}, mean value ${num(m(), 3)}`, thick(!lost() && !diff() ? 'green' : 'pink'));
      }
      const setup = () => { k = 'saddle'; c = [1, 0.5]; C.v = 0; };
      const goals = fig.goals({
        state: () => [k, c, C.v],
        targets: [
          { goal: 'Take $u=\\ln|z|$. Find a circle for which the mean value is not the value at the centre.', setup, check: () => (k !== 'log' ? 'choose $\\ln|z|$.' : lost() ? 'the centre must lie in the region.' : diff() !== 0 || 'they are equal.'), hint: 'The region is the plane without $0$.', why: 'The point $0$ lies inside the circle. So the disk is not in the region, and the mean value need not be the value at the centre. The circle alone does lie in the region.' },
          { goal: 'Take $u=x^2+y^2$. Make the difference of the two numbers less than $1$.', setup, check: () => (k !== 'bowl' ? 'choose $x^2+y^2$.' : diff() < 1 || `the difference is $${num(diff(), 3)}$.`), hint: 'Does the place of the centre matter?', why: 'The difference is $r^2$ for each centre. This function is not harmonic, and its mean values are always larger than the value at the centre.' },
          { goal: 'Take a harmonic function and a circle whose disk lies in the region. Make the two numbers different.', setup, impossible: true, check: () => (!F().harmonic ? '$x^2+y^2$ is not harmonic.' : inn() ? 'the disk contains the missing point $0$.' : 'they are equal.'), why: 'If the disk lies in the region, then the mean value does not depend on the radius. For a very small circle it is close to the value at the centre.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Larger and smaller values near a point.
  peak: {
    height: 300, last: 250,
    desc: 'The unit disk with the function x² − y² + x. Around the yellow point there is a small circle. It is yellow where the function is larger than at the point and blue where it is smaller.',
    draw(fig) {
      const P = fig.plane(152, 140, 92, 1.35, 1.35, true); let z = /** @type {Pt} */ ([0.25, 0.25]); const change = () => { goals.update(); draw(); }, r = 0.18, edge = () => near(Math.hypot(...z), 1), signs = () => range(0, 2 * PI, 360).slice(0, 360).map((t) => { const w = polar(z, r, t); return Math.hypot(...w) > 1 + 1e-9 ? 0 : Math.sign(Math.round((hill(w) - hill(z)) * 1e9)); });
      const runs = () => { const S = signs(); /** @type {{ s: number, from: number, to: number }[]} */ const out = []; const first = S.findIndex((s, i) => s !== S[(i + 359) % 360]); const o = first < 0 ? 0 : first; for (let i = 0; i < 360; i++) { const s = S[(o + i) % 360], last = out.at(-1); if (last && last.s === s) last.to = o + i + 1; else out.push({ s, from: o + i, to: o + i + 1 }); } return out.filter((a) => a.s && a.to - a.from > 1); };
      function draw() {
        fig.clear(); const n = 22, s = 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -1 + i * s, y = -1 + j * s, w = /** @type {Pt} */ ([x + s / 2, y + s / 2]), v = hill(w); if (Math.hypot(Math.abs(w[0]) + s / 2, Math.abs(w[1]) + s / 2) <= 1) P.cell(x, y, s, s, paint(v > 0 ? 'violet' : 'mute'), Math.min(0.6, 0.06 + Math.abs(v) * 0.28)); } P.ring([0, 0], 1, { stroke: paint('ink'), 'stroke-width': 2 });
        const A = runs(); for (const a of A) P.path(range(a.from, a.to, 30).map((d) => polar(z, r, (d * PI) / 180)), { stroke: paint(a.s > 0 ? 'yellow' : 'blue'), 'stroke-width': 6 });
        P.drag('z', 'the point z', z, { step: 0.25, r: 7, ok: (/** @type {Pt} */ w) => Math.hypot(...w) <= 1 + 1e-9, say: () => `x = ${num(z[0])}, y = ${num(z[1])}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312); l(48, `z = (${num(z[0])}, ${num(z[1])}), u = ${num(hill(z), 3)}`, BOLD); l(72, edge() ? 'on the edge of the disk' : 'inside the disk'); l(120, `larger near z: ${count(1)} ${count(1) === 1 ? 'arc' : 'arcs'}`, bold('yellow')); l(144, `smaller near z: ${count(-1)} ${count(-1) === 1 ? 'arc' : 'arcs'}`, bold('blue')); l(192, 'colour of the disk:'); l(216, 'violet: u is positive', bold('violet')); l(240, 'grey: u is negative');
      }
      const count = (/** @type {number} */ s) => runs().filter((a) => a.s === s).length;
      const setup = () => { z = [0.25, 0.25]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a point inside the disk with two yellow and two blue arcs.', setup, check: () => (edge() ? 'this point lies on the edge.' : (count(1) === 2 && count(-1) === 2) || `the number of yellow arcs is $${count(1)}$, and the number of blue arcs is $${count(-1)}$.`), hint: 'Both first derivatives must be $0$ there: $2x+1=0$ and $-2y=0$.', why: 'At $z=(-\\frac12,0)$ the function has a saddle. It grows to the left and to the right, and it falls up and down.' },
          { goal: 'Find a point of the closed disk without a yellow arc.', setup, check: () => count(1) === 0 || 'near this point there are larger values.', hint: 'Look on the edge.', why: 'At $(1,0)$ the function has its largest value on the closed disk, $u=2$. At $(-1,0)$ it is only larger than at the points nearby. Both points lie on the edge.' },
          { goal: 'Find a point inside the disk without a yellow arc.', setup, impossible: true, check: () => (edge() ? 'this point lies on the edge.' : 'near this point there are larger values.'), why: 'The value at $z$ is the mean value on the small circle. If no value there were larger, then all of them would have to be equal to $u(z)$, and the circle would have no colour at all.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Poisson kernel.
  kernel: {
    height: 330,
    desc: 'Left: the unit disk with the yellow point z; the green arc of the circle has the temperature 1, the rest 0. Right: the Poisson kernel of z as a function of the angle on the circle. The green part of the area belongs to the arc.',
    draw(fig) {
      const P = fig.plane(145, 135, 105, 1.2), Q = fig.plane(435, 135, 1, 126, 126, true), B = slider(fig, 'ke-b', 3, () => change()); let z = /** @type {Pt} */ ([0, 0]); const change = () => { goals.update(); draw(); }, b = () => (B.v * PI) / 12, u = () => warm(z, b());
      function draw() {
        B.show(`${num((200 * b()) / (2 * PI), 0)} %`); fig.clear(); P.ring([0, 0], 1, { stroke: paint('blue'), 'stroke-width': 3 }); P.path(range(-b(), b(), 60).map((t) => polar([0, 0], 1, t)), { stroke: paint('green'), 'stroke-width': 7 });
        P.drag('z', 'the point z', z, { step: 0.25, r: 9, ok: (/** @type {Pt} */ w) => Math.hypot(...w) < 0.95, say: () => `x = ${num(z[0])}, y = ${num(z[1])}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const T = range(-PI, PI, 180), top = (1 + Math.hypot(...z)) / (1 - Math.hypot(...z)), h = Math.max(3, top * 1.05), X = (/** @type {number} */ t) => (t / PI) * 118, Y = (/** @type {number} */ v) => -100 + (v / h) * 216, S = range(-b(), b(), 60); Q.path([[X(-b()), Y(0)], ...S.map((t) => [X(t), Y(kernel(z, t))]), [X(b()), Y(0)]], { close: 1, stroke: 'none', fill: wash('green', 45) }); Q.path([[-122, Y(0)], [122, Y(0)]], { stroke: paint('mute') }); Q.path(T.map((t) => [X(t), Y(kernel(z, t))]), { stroke: paint('blue'), 'stroke-width': 3 }); for (const [t, s] of /** @type {[number, string][]} */ ([[-PI / 2, '−90°'], [0, '0°'], [PI / 2, '90°']])) Q.text([X(t), Y(0)], s, mid('mute'), 0, 14);
        fig.write(290, 288, `largest value of the kernel: ${num(top)}`); fig.write(290, 314, `green part of the area = u(z) = ${num(u(), 3)}`, thick('green'));
      }
      const setup = () => { B.v = 3; z = [0, 0]; };
      const goals = fig.goals({
        state: () => [B.v, z],
        targets: [
          { goal: 'Keep the arc of $25$ percent. Make $u(z)$ larger than $0.6$.', setup, check: () => (B.v !== 3 ? 'choose the arc of $25$ percent.' : u() > 0.6 || `$u(z)=${num(u(), 3)}$.`), hint: 'Which part of the circle does the kernel prefer?', why: 'Close to the edge the kernel is large near the point and small elsewhere. So the near arc counts more.' },
          { goal: 'Take the arc of $75$ percent. Make $u(z)$ less than $\\frac12$.', setup, check: () => (B.v !== 9 ? 'choose the arc of $75$ percent.' : u() < 0.5 || `$u(z)=${num(u(), 3)}$.`), hint: 'Go to the side that is cold.', why: 'Near the middle of the cold arc most of the area lies over cold points.' },
          { goal: 'Leave at least a part of the circle cold. Make $u(z)=1$.', setup, impossible: true, check: () => `$u(z)=${num(u(), 3)}$.`, why: 'The kernel is positive at every angle, and the whole area is $1$. So the cold arc always has a positive part of the area.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Harnack's corridor.
  harnack: {
    height: 300, last: 246,
    desc: 'The values of u on a radius of the disk, with a logarithmic scale going up. The green curves are the two bounds of Harnack. The yellow point belongs to the chosen r.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), X = (/** @type {number} */ r) => -104 + 232 * (r / 0.9), Y = (/** @type {number} */ v) => 34 * Math.log(v), R = slider(fig, 'ha-r', 5, () => change()), A = slider(fig, 'ha-a', 3, () => change()); let k = 'pos'; const change = () => { goals.update(); draw(); }, show = fig.choice('ha-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), r = () => R.v / 10, t = () => (A.v * PI) / 12, u = (/** @type {number} */ s) => (k === 'pos' ? kernel([s, 0], t()) : 1 + 3 * s * Math.cos(t())), up = (/** @type {number} */ s) => (1 + s) / (1 - s), out = () => u(r()) > up(r()) + 1e-9 || u(r()) < 1 / up(r()) - 1e-9;
      function draw() {
        show(); R.show(num(r())); A.show(`${15 * A.v}°`); fig.clear(); const S = range(0, 0.9, 60); P.path([...S.map((s) => [X(s), Y(up(s))]), ...S.reverse().map((s) => [X(s), -Y(up(s))])], { close: 1, stroke: 'none', fill: wash('green', 14) }); for (const g of [1, -1]) P.path(range(0, 0.9, 60).map((s) => [X(s), g * Y(up(s))]), { stroke: paint('green'), 'stroke-width': 3 }); P.path([[X(0), 0], [X(0.9), 0]], { stroke: paint('mute') }); for (const v of [0.1, 1, 10]) P.text([X(0), Y(v)], num(v), mid('mute'), -18, 5); for (const s of [0, 0.9]) P.text([X(s), -112], num(s), mid('mute'), 0, 10);
        const V = range(0, 0.9, 90).map((s) => [s, u(s)]).filter(([, v]) => v > 0.035); P.path(V.map(([s, v]) => [X(s), Y(v)]), { stroke: paint('blue'), 'stroke-width': 3 }); const v = u(r()); if (v > 0.035) P.dot([X(r()), Y(v)], 8, paint('yellow'));
        const l = lines(fig, 312); l(48, `r = ${num(r())}`, BOLD); l(84, `upper bound: ${num(up(r()), 3)}`, bold('green')); l(108, `u = ${num(v, 3)}`, bold('yellow')); l(132, `lower bound: ${num(1 / up(r()), 3)}`, bold('green')); l(180, k === 'pos' ? 'u is positive in the disk' : 'u has negative values too'); l(216, out() ? 'u is outside of the bounds' : 'u is between the bounds', bold(out() ? 'pink' : 'green'));
      }
      const setup = () => { k = 'pos'; R.v = 5; A.v = 3; };
      const goals = fig.goals({
        state: () => [k, R.v, A.v],
        targets: [
          { goal: 'Take $r=0.5$ and the positive function. Make $u$ equal to the upper bound.', setup, check: () => (R.v !== 5 ? 'choose $r=0.5$.' : k !== 'pos' ? 'choose the positive function.' : near(u(0.5), 3) || `$u=${num(u(0.5), 3)}$, and the bound is $3$.`), hint: 'Turn the pole of the function until the radius points to it.', why: 'For the angle $0^\\circ$ the point goes straight to the place on the circle where the function is infinite. So the bound cannot be improved.' },
          { goal: 'Find a harmonic function that leaves the corridor.', setup, check: () => out() || 'it is between the bounds.', hint: 'The theorem needs a function without negative values.', why: 'The function $1+3x$ has negative values in the disk. For $r=0.2$ and the angle $0^\\circ$ it is $1.6$, but the bound is $1.5$.' },
          { goal: 'Take the positive function. Make it leave the corridor.', setup, impossible: true, check: () => (k !== 'pos' ? 'this function has negative values.' : 'it is between the bounds.'), why: 'The value is $\\frac{1-r^2}{d^2}$, where $d$ is the distance from the point to the pole. This distance lies between $1-r$ and $1+r$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lifts on a small board.
  lift: {
    height: 290,
    desc: 'A board of five rows with five cells. The cells on the edge have fixed values, 8 in the upper row and 0 elsewhere. Each inner cell can be lifted to the mean value of its four neighbours.',
    draw(fig) {
      const P = fig.plane(290, 118, 1, 130, 112, true); let v = [...BOARD], n = 0; const change = () => { goals.update(); draw(); }; fig.press('li-b', (/** @type {string} */ s) => { if (s === 'again') { v = [...BOARD]; n = 0; } else { for (const i of INNER) v = lift(v, i); n += 9; } change(); });
      const gap = () => Math.max(...INNER.map((i) => lift(v, i)[i] - v[i]));
      function draw() {
        fig.clear(); v.forEach((x, i) => { const l = -125 + 50 * (i % 5), b = 66 - 43 * Math.floor(i / 5), inner = INNER.includes(i), box = corners(l, b, 46, 39); P.path(box, { close: 1, stroke: paint(inner ? 'blue' : 'mute'), 'stroke-width': inner ? 2.5 : 1.5, fill: 'var(--inset)' }); if (x) P.path(box, { close: 1, stroke: 'none', fill: wash('yellow', Math.round(x * 6)) }); P.text([l + 23, b + 19], num(x), { ...THICK, 'font-size': 13 }, 0, 5); if (inner) P.tap('c' + i, `row ${Math.floor(i / 5) + 1}, cell ${(i % 5) + 1}, now ${num(x)}`, null, box, () => { v = lift(v, i); n++; change(); }); });
        fig.write(290, 252, `number of lifts: ${n}`, THICK); fig.write(290, 278, gap() < 0.005 ? 'the value of each inner cell is (almost) the mean of its neighbours' : `the next lift can add up to ${num(gap())}`, thick(gap() < 0.005 ? 'green' : 'blue'));
      }
      const setup = () => { v = [...BOARD]; n = 0; };
      const goals = fig.goals({
        state: () => v,
        targets: [
          { goal: 'Make the inner cell in the middle of the lowest inner row larger than $0$ with only three lifts.', setup, check: () => (v[17] > 0 ? n <= 3 || `you used $${n}$ lifts. Start again.` : 'it is still $0$.'), hint: 'The value $8$ must go down, one row after the other.', why: 'The lifts give $2$, then $\\frac12$, then $\\frac18$. A single value on the edge changes every inner cell.' },
          { goal: 'Make the cell in the middle of the board larger than $1.95$.', setup, check: () => v[12] > 1.95 || `it is $${num(v[12])}$.`, hint: 'Lift all cells again and again.', why: 'The numbers go up and have a limit. In the limit each inner cell is the mean of its neighbours, and the middle one is $2$.' },
          { goal: 'Make the cell in the middle of the board larger than $2$.', setup, impossible: true, check: () => `it is $${num(v[12], 3)}$, and not larger than $2$.`, why: 'Let $h$ be the limit. At the start $v\\le h$ in each cell. If $v\\le h$, then a mean of four values of $v$ is at most the same mean for $h$, and this is $h$. So no lift goes above $h$, and $h=2$ in the middle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A small hole.
  hole: {
    height: 300, last: 246,
    desc: 'The solution as a function of the distance r from the middle: it is 1 on the small inner sphere of radius ε and 0 at r = 1. The yellow point shows the value at r = 1/2.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), X = (/** @type {number} */ r) => -110 + 236 * r, Y = (/** @type {number} */ v) => -98 + 206 * v, K = slider(fig, 'ho-k', 1, () => change()); let k = 'plane'; const change = () => { goals.update(); draw(); }, show = fig.choice('ho-d', () => k, (/** @type {string} */ v) => { k = v; change(); }), e = () => 10 ** -K.v, u = (/** @type {number} */ r) => between(k, e(), r), half = () => u(0.5), word = (/** @type {number} */ x) => (x < 0.001 ? `about 10^{${String(Math.round(Math.log10(x))).replace('-', '−')}}` : num(x, 3));
      function draw() {
        show(); K.show(`0.${'0'.repeat(K.v - 1)}1`); fig.clear(); P.path(corners(X(0), Y(0), 236, 206), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (const x of [0, 0.5, 1]) P.text([X(x), Y(0)], num(x), mid('mute'), 0, 18); P.text([X(0), Y(1)], '1', mid('mute'), -12, 5);
        const S = [...range(0, 1, 60).map((s) => e() ** (1 - s)), ...range(0, 1, 60)].filter((s) => s >= e()).sort((a, b) => a - b); P.path([[X(0), Y(1)], ...S.map((s) => [X(s), Y(u(s))])], { stroke: paint('blue'), 'stroke-width': 3 }); P.dot([X(0.5), Y(half())], 8, paint('yellow'));
        const l = lines(fig, 312); l(48, k === 'plane' ? 'a hole in the disk' : 'a hole in the ball', BOLD); l(84, 'blue: u as a function of r', bold('blue')); l(108, 'u = 1 on the hole, u = 0 for r = 1'); l(156, 'at r = 1/2:', bold('yellow')); l(180, `u = ${word(half())}`, bold('yellow')); l(228, half() < 0.05 ? 'far from the hole u is almost 0' : 'the hole still counts');
      }
      const setup = () => { k = 'plane'; K.v = 1; };
      const goals = fig.goals({
        state: () => [k, K.v],
        targets: [
          { goal: 'Take the disk in the plane. Make $u$ less than $0.08$ at $r=\\frac12$.', setup, check: () => (k !== 'plane' ? 'choose the disk.' : half() < 0.08 || `$u=${num(half(), 3)}$.`), hint: 'Make the hole smaller.', why: 'Here $u(r)=\\frac{\\ln r}{\\ln\\varepsilon}$. The logarithm grows slowly, so we need a very small hole.' },
          { goal: 'Make $u$ less than $0.01$ at $r=\\frac12$.', setup, check: () => half() < 0.01 || `$u=${half() < 0.02 ? half().toFixed(4) : num(half(), 3)}$.`, hint: 'Compare the plane with space.', why: 'In space $u(r)=\\frac{1/r-1}{1/\\varepsilon-1}$, and this goes to $0$ much faster than in the plane.' },
          { goal: 'Make $u=0$ at $r=\\frac12$.', setup, impossible: true, check: () => `$u$ is positive.`, why: 'For each $\\varepsilon\\gt0$ the function is positive for $r\\lt1$. Only the limit for $\\varepsilon\\to0$ is $0$. In this limit the value $1$ in the middle has no effect at all.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
