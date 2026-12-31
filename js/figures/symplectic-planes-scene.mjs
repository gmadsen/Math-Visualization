// ABOUTME: The figures of the page on symplectic manifolds: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/symplectic-planes.mjs for the live figures.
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

/** The form dq ∧ dp on two vectors (q, p). @param {Pt} u @param {Pt} v */
export const omega = (u, v) => u[0] * v[1] - u[1] * v[0];
/** The area inside a closed polygon, with sign. @param {Pt[]} Z */
export const area = (Z) => Z.reduce((s, z, i) => s + omega(z, Z[(i + 1) % Z.length]) / 2, 0);
/** Motions of the plane: the velocity at (q, p) and the energy, if there is one. @type {Record<string, { v: (z: Pt) => Pt, H?: (z: Pt) => number }>} */
export const FLOWS = {
  spring: { v: ([q, p]) => [p, -q], H: ([q, p]) => (p * p + q * q) / 2 },
  hill: { v: ([q, p]) => [q, -p], H: ([q, p]) => q * p },
  pendulum: { v: ([q, p]) => [p, -Math.sin(q)], H: ([q, p]) => (p * p) / 2 - Math.cos(q) },
  friction: { v: ([q, p]) => [p, -q - p / 4] },
};
/** The path from z after the time t, in small steps (Runge and Kutta). @param {(z: number[]) => number[]} v @param {number[]} z @param {number} t @param {number} [h] @returns {number[][]} */
export function follow(v, z, t, h = 0.025) {
  const n = Math.max(1, Math.ceil(t / h)), s = t / n, out = [z], go = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ k) => a.map((x, i) => x + k * b[i]);
  for (let i = 0; i < n; i++) { const a = v(z), b = v(go(z, a, s / 2)), c = v(go(z, b, s / 2)), d = v(go(z, c, s)); z = z.map((x, j) => x + (s * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6); out.push(z); }
  return out;
}
/** Three pairs of functions with their Hamiltonian fields and their bracket. @type {Record<string, { f: string, g: string, X: (z: Pt) => Pt, Y: (z: Pt) => Pt, b: (z: Pt) => number }>} */
export const PAIRS = {
  squares: { f: 'q²', g: 'p²', X: ([q]) => [0, -2 * q], Y: ([, p]) => [2 * p, 0], b: ([q, p]) => 4 * q * p },
  energy: { f: '(p² + q²)/2', g: 'qp', X: ([q, p]) => [p, -q], Y: ([q, p]) => [q, -p], b: ([q, p]) => q * q - p * p },
  same: { f: '(p² + q²)/2', g: '(p² + q²)²/8', X: ([q, p]) => [p, -q], Y: ([q, p]) => [((p * p + q * q) * p) / 2, (-(p * p + q * q) * q) / 2], b: () => 0 },
};
/** Forces on a point in the plane; the state is (x, y, velocity). @type {Record<string, { v: (s: number[]) => number[], V: (x: number, y: number) => number }>} */
export const FORCES = {
  round: { v: ([x, y, a, b]) => [a, b, -x, -y], V: (x, y) => (x * x + y * y) / 2 },
  fourth: { v: ([x, y, a, b]) => [a, b, -x * (x * x + y * y), -y * (x * x + y * y)], V: (x, y) => (x * x + y * y) ** 2 / 4 },
  narrow: { v: ([x, y, a, b]) => [a, b, -x, -4 * y], V: (x, y) => (x * x) / 2 + 2 * y * y },
};
/** The angular momentum of a state. @param {number[]} s */
export const spin = ([x, y, a, b]) => x * b - y * a;
/** The area of the shadow on the plane (q₁, p₁) of the unit ball in four dimensions, moved by one of two kinds of maps with the numbers s and k. @param {string} kind @param {number} s @param {number} k @returns {Pt} the half axes of the shadow */
export const shadow = (kind, s, k) => [s * Math.hypot(1, k), kind === 'volume' ? s : 1 / s];
/** The section p = c + a cos q + b cos 2q of the cylinder. @param {number} a @param {number} b @param {number} c */
export const section = (a, b, c) => (/** @type {number} */ q) => c + a * Math.cos(q) + b * Math.cos(2 * q);
/** The places in [0, 2π) where this section is 0, and whether it changes its sign at all of them. @param {number} a @param {number} b @param {number} c */
export function zeros(a, b, c) {
  // 2b x² + a x + c − b = 0 with x = cos q.
  /** @type {[number, boolean][]} */ let X; const e = c - b;
  if (near(b, 0)) X = near(a, 0) ? [] : [[-e / a, false]]; else { const D = a * a - 8 * b * e; X = D < -1e-9 ? [] : D < 1e-9 ? [[-a / (4 * b), true]] : [[(-a + Math.sqrt(D)) / (4 * b), false], [(-a - Math.sqrt(D)) / (4 * b), false]]; }
  const at = X.filter(([x]) => Math.abs(x) <= 1 + 1e-9).flatMap(([x, twice]) => { const q = Math.acos(Math.max(-1, Math.min(1, x))), edge = Math.abs(x) > 1 - 1e-9; return edge ? [[q, true]] : [[q, twice], [2 * Math.PI - q, twice]]; });
  return { q: at.map(([q]) => /** @type {number} */ (q)), clean: at.every(([, t]) => !t) };
}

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
  // Two vectors and the value of the form on them.
  area: {
    height: 290, last: 214,
    desc: 'Two vectors u and v in the plane with the coordinates q and p, and the parallelogram that they span.',
    draw(fig) {
      const V = view(fig, 145, 140, 31, [0, 0], 4.2, 4.2); /** @type {Pt} */ let u = [2, 0.5], v = /** @type {Pt} */ ([0.5, 1.5]); const change = () => { goals.update(); draw(); }, w = () => omega(u, v), dot = () => u[0] * v[0] + u[1] * v[1];
      function draw() {
        fig.clear(); V.frame(); const c = w() > 0 ? 'green' : 'pink'; if (!near(w(), 0)) V.region([[0, 0], u, add(u, v), v], { fill: wash(c, 25), stroke: 'none' }); V.arrow([0, 0], u, 'yellow'); V.arrow([0, 0], v, 'blue');
        const ok = (/** @type {Pt} */ a) => (/** @type {Pt} */ z) => Math.abs(z[0]) <= 2 && Math.abs(z[1]) <= 2 && abs(z) > 0 && abs(sub(z, a)) > 1e-9;
        V.drag('u', 'the vector u', u, { ok: ok(v), say: pair }, (/** @type {Pt} */ z) => { u = z; change(); }); V.drag('v', 'the vector v', v, { c: 'blue', ok: ok(u), say: pair }, (/** @type {Pt} */ z) => { v = z; change(); });
        const l = lines(fig, 312); l(46, `u = ${pair(u)}`, bold('yellow')); l(70, `v = ${pair(v)}`, bold('blue')); l(118, `ω(u, v) = ${num(w())}`, bold(near(w(), 0) ? 'mute' : c)); l(142, `ω(v, u) = ${num(-w())}`); l(190, `for comparison: u·v = ${num(dot())}`);
      }
      const setup = () => { u = [2, 0.5]; v = [0.5, 1.5]; }, now = () => `$\\omega(u,v)=${tex(w())}$.`;
      const goals = fig.goals({
        state: () => [u, v],
        targets: [
          { goal: 'Make $\\omega(u,v)=-1$.', setup, check: () => near(w(), -1) || now(), hint: 'The sign changes when $v$ goes to the other side of $u$.', why: 'The number is the area of the parallelogram, with a minus sign if the turn from $u$ to $v$ goes clockwise.' },
          { goal: 'Make $\\omega(u,v)=0$. The two vectors must be different.', setup, check: () => near(w(), 0) || now(), hint: 'When is the parallelogram flat?', why: 'The vectors lie on one line. The dot product is $0$ for vectors at a right angle, but this form is $0$ for parallel vectors. In particular $\\omega(u,u)=0$.' },
          { goal: 'Find a vector $u$ for which $\\omega(u,v)=0$ no matter where $v$ is. Give a $v$ that does not lie on the line through $u$.', setup, impossible: true, check: () => (near(w(), 0) ? '$v$ lies on the line through $u$.' : now()), why: 'If $v$ does not lie on the line through $u\\ne0$, the parallelogram has a positive area. So no $u\\ne0$ is invisible for the form.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A map of four dimensions, seen in two planes.
  fourmap: {
    height: 200, last: 190,
    desc: 'Two planes with the coordinates (q₁, p₁) and (q₂, p₂). In each plane the unit square is stretched by a factor in each direction.',
    draw(fig) {
      const A = view(fig, 70, 85, 50, [1, 1], 1.25, 1.25), B = view(fig, 210, 85, 50, [1, 1], 1.25, 1.25), S = ['a', 'b', 'c', 'd'].map((k, i) => fig.control(`fm-${k}`, i === 0 ? 1 : 0)), O = ['a', 'b', 'c', 'd'].map((k) => fig.control(`fm-${k}-v`)); const f = (/** @type {number} */ i) => 2 ** +S[i].value, change = () => { goals.update(); draw(); }; for (const s of S) s.addEventListener('input', change);
      const one = () => f(0) * f(1), two = () => f(2) * f(3), sym = () => near(one(), 1) && near(two(), 1), vol = () => near(one() * two(), 1);
      function draw() {
        fig.clear(); O.forEach((o, i) => { o.textContent = num(f(i)); }); /** @type {[any, number, number, string][]} */ ([[A, f(0), f(1), '(q₁, p₁)'], [B, f(2), f(3), '(q₂, p₂)']]).forEach(([V, x, y, name]) => { V.frame(); V.region([[0, 0], [x, 0], [x, y], [0, y]], { fill: wash('green', 30), stroke: paint('green'), 'stroke-width': 2.5 }); V.region([[0, 0], [1, 0], [1, 1], [0, 1]], { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '4 4' }); V.P.text([0, -1.25], name, mid('mute'), 0, 21); });
        const l = lines(fig, 312); l(30, `area on the left: ${num(one(), 3)}`); l(54, `area on the right: ${num(two(), 3)}`); l(90, 'volume in four dimensions'); l(114, `${num(one(), 3)} · ${num(two(), 3)} = ${num(one() * two(), 3)}`, bold(vol() ? 'green' : 'pink')); l(150, 'the form ω'); l(174, sym() ? 'is preserved' : 'is not preserved', bold(sym() ? 'green' : 'pink'));
      }
      const setup = () => { S.forEach((s, i) => { s.value = i === 0 ? 1 : 0; }); }, now = () => `the areas are $${tex(one(), 3)}$ and $${tex(two(), 3)}$.`;
      const goals = fig.goals({
        state: () => S.map((s) => +s.value),
        targets: [
          { goal: 'Preserve the volume, but not $\\omega$.', setup, check: () => (vol() && !sym()) || now(), hint: 'One area doubles. What must the other area do?', why: 'One area grows and the other one shrinks. The product stays $1$, but $\\omega$ measures the two areas one by one.' },
          { goal: 'Preserve $\\omega$ with a map that changes something in both planes.', setup, check: () => (sym() && +S[0].value !== 0 && +S[2].value !== 0) || (sym() ? 'in one of the planes nothing changes.' : now()), hint: 'In each plane stretch one direction and shrink the other one.', why: 'In each plane the two factors are inverse to each other.' },
          { goal: 'Preserve $\\omega$, but not the volume.', setup, impossible: true, check: () => (!sym() ? now() : 'the volume is preserved too.'), why: 'The volume is the product of the two areas. If $\\omega$ is preserved, both areas are $1$. In general the volume form is made from $\\omega$, as we will see below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A band of a sphere between two heights.
  band: {
    height: 280, last: 190,
    desc: 'A sphere of radius 1 seen from the side, and the band between two heights that can be moved.',
    draw(fig) {
      const V = view(fig, 145, 135, 100, [0, 0], 1.25, 1.25); let a = 0.5, b = -0.25; const change = () => { goals.update(); draw(); }, lo = () => Math.min(a, b), hi = () => Math.max(a, b), S = () => 2 * (hi() - lo()), edge = (/** @type {number} */ h) => Math.sqrt(Math.max(0, 1 - h * h));
      function draw() {
        fig.clear(); V.frame(); V.path(circle([0, 0], 1), { stroke: paint('mute'), 'stroke-width': 2 }); const t0 = Math.asin(lo()), t1 = Math.asin(hi()); V.region([...range(t0, t1, (t) => pol(1, t), 40), ...range(t1, t0, (t) => [-Math.cos(t), Math.sin(t)], 40)], { fill: wash('green', 35), stroke: paint('green'), 'stroke-width': 2 });
        for (const h of [a, b]) if (edge(h) > 0) V.path(range(Math.PI, 2 * Math.PI, (t) => [edge(h) * Math.cos(t), h + 0.12 * edge(h) * Math.sin(t)], 40), { stroke: paint('green'), 'stroke-width': 1.5 });
        for (const [k, x, y, set] of /** @type {[string, number, number, (x: number) => void][]} */ ([['a', a, b, (x) => { a = x; }], ['b', b, a, (x) => { b = x; }]])) V.drag(k, `the height ${k}`, [0, x], { vert: true, step: 0.25, ok: (/** @type {Pt} */ z) => Math.abs(z[1]) <= 1 && !near(z[1], y), say: (/** @type {Pt} */ z) => `z = ${num(z[1])}` }, (/** @type {Pt} */ z) => { set(z[1]); change(); });
        const l = lines(fig, 312); l(46, `from z = ${num(lo())}`); l(70, `to z = ${num(hi())}`); l(118, 'the area of the band', bold('green')); l(142, near(S(), 1) ? 'π' : `${num(S())}π`, bold('green')); l(178, `width at the ends: ${num(2 * edge(lo()))}, ${num(2 * edge(hi()))}`);
      }
      const setup = () => { a = 0.5; b = -0.25; }, now = () => `the area is $${tex(S())}\\pi$.`;
      const goals = fig.goals({
        state: () => [a, b],
        targets: [
          { goal: 'Make a band with the area $\\pi$ at the north pole.', setup, check: () => (near(S(), 1) && hi() === 1) || (hi() !== 1 ? 'the band does not reach the north pole.' : now()), hint: 'The north pole has the height $1$.', why: 'The band from $\\frac12$ to $1$ is a cap. It has the same area as the much wider band from $-\\frac14$ to $\\frac14$.' },
          { goal: 'Make a band with the area $3\\pi$.', setup, check: () => near(S(), 3) || now(), hint: 'The whole sphere has the area $4\\pi$ and the height $2$.', why: 'The area is $2\\pi$ times the height of the band, here $\\frac32$.' },
          { goal: 'Make a band with the height $\\frac12$ and an area other than $\\pi$.', setup, impossible: true, check: () => (!near(hi() - lo(), 0.5) ? 'the height of the band is not $\\frac12$.' : now()), why: 'Near a pole the circles are shorter, but the surface is less steep, so the band is wider when we measure along the sphere. The two effects cancel exactly. This was found by Archimedes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A point that follows the Hamiltonian vector field.
  flow: {
    height: 270, last: 190,
    desc: 'The plane of position q and momentum p with a starting point, its path and the curve of equal energy through it. The yellow arrow shows the direction of the velocity, the pink arrow the direction in which the energy grows fastest.',
    draw(fig) {
      const V = view(fig, 145, 130, 37, [0, 0], 3.7, 3.3), s = fig.control('fl-t', 4), out = fig.control('fl-t-v'); let k = 'spring'; /** @type {Pt} */ let z = [1, 0]; const t = () => +s.value / 4, change = () => { goals.update(); draw(); }, show = fig.choice('fl-h', () => k, (/** @type {string} */ v) => { k = v; change(); }), H = (/** @type {any} */ w) => /** @type {any} */ (FLOWS[k]).H(w), way = () => follow(/** @type {any} */ (FLOWS[k].v), z, t()), end = () => /** @type {Pt} */ (way().at(-1)); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.textContent = num(t()); V.frame(); const v = FLOWS[k].v(z), back = (/** @type {any} */ w) => FLOWS[k].v(w).map((x) => -x); for (const f of [FLOWS[k].v, back]) V.path(/** @type {any} */ (follow(/** @type {any} */ (f), z, k === 'hill' ? 3 : 7, 0.05)), { stroke: paint('mute'), 'stroke-width': 1.5 }); V.path(/** @type {any} */ (way()), { stroke: paint('blue'), 'stroke-width': 3.5 });
        const n = abs(v); if (n > 0) { V.arrow(z, [v[0] / n, v[1] / n], 'yellow'); V.arrow(z, [-v[1] / n, v[0] / n], 'pink'); } const e = end(); if (t() > 0 && V.inside(e)) V.dot(e, 7, 'blue'); V.drag('z', 'the starting point', z, { ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 2.5 && Math.abs(w[1]) <= 2, say: pair }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312); l(46, `start ${pair(z)}`, bold('yellow')); l(70, `energy ${num(H(z))}`); l(118, `after the time ${num(t())}`, bold('blue')); l(142, pair(e)); l(166, `energy ${num(H(e))}`);
      }
      const start = (/** @type {string} */ h) => () => { k = h; z = [1, 0]; s.value = 4; }, other = 'this is another energy.';
      const goals = fig.goals({
        state: () => [k, z, +s.value],
        targets: [
          { goal: 'Take the pendulum. Find a start from which it goes over the top and never turns back.', setup: start('pendulum'), check: () => (k !== 'pendulum' ? other : H(z) > 1 + 1e-9 || (near(H(z), 1) ? 'the energy is exactly $1$. The pendulum comes closer and closer to the top, but it never passes it.' : `the energy is $${tex(H(z))}$. The pendulum turns back.`)), hint: 'At the top the pendulum has the energy $1$ if it stands still. It needs more.', why: 'The curve of equal energy no longer closes. The angle $q$ grows (or falls) for ever.' },
          { goal: 'Take $H=qp$. Find a start from which the point moves towards $(0,0)$.', setup: start('hill'), check: () => (k !== 'hill' ? other : (z[0] === 0 && z[1] !== 0) || (abs(z) === 0 ? 'this point does not move.' : 'the point runs away in the end.')), hint: 'On the curves $qp=c$ with $c\\ne0$ no point comes near $(0,0)$.', why: 'For $q=0$ the energy is $0$, as at $(0,0)$, and the velocity is $(0,-p)$. The point comes closer and closer, but it never arrives.' },
          { goal: 'Find an energy, a start and a time for which the energy has changed.', setup: start('spring'), impossible: true, check: () => (t() === 0 ? 'no time has passed.' : Math.abs(H(end()) - H(z)) > 1e-3 || 'the energy is the same as at the start.'), why: 'The velocity is at a right angle to the direction in which the energy grows. So the point stays on its curve of equal energy.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A set of points carried along.
  blob: {
    height: 270, last: 166,
    desc: 'A disk of starting points in the plane of q and p, and the region to which a motion carries it.',
    draw(fig) {
      const V = view(fig, 145, 130, 37, [0, 0], 3.7, 3.3), s = fig.control('bl-t', 0), out = fig.control('bl-t-v'), T = /** @type {Record<string, number>} */ ({ spring: 6, hill: 0.72, pendulum: 6, friction: 6 }), Z = circle([1.2, 0], 0.5, 96).slice(1); let k = 'spring'; const t = () => (+s.value / 12) * T[k], change = () => { goals.update(); draw(); }, show = fig.choice('bl-h', () => k, (/** @type {string} */ v) => { k = v; change(); }), now = () => Z.map((z) => /** @type {Pt} */ (follow(/** @type {any} */ (FLOWS[k].v), z, t(), 0.05).at(-1))); s.addEventListener('input', change);
      const size = (/** @type {Pt[]} */ W) => Math.max(...W.map((a, i) => Math.max(...W.slice(i).map((b) => abs(sub(a, b))))));
      function draw() {
        fig.clear(); show(); out.textContent = num(t()); V.frame(); const W = now(); V.region(Z, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '4 4' }); V.path(/** @type {any} */ (follow(/** @type {any} */ (FLOWS[k].v), [1.2, 0], t(), 0.05)), { stroke: paint('mute'), 'stroke-width': 1.5 }); V.region(W, { fill: wash('blue', 35), stroke: paint('blue'), 'stroke-width': 2.5 });
        const l = lines(fig, 312); l(46, `time ${num(t())}`); l(94, `area ${num(area(W), 3)}`, bold('blue')); l(118, `at the start ${num(area(Z), 3)}`, bold('yellow')); l(154, `longest diameter ${num(size(W))}`);
      }
      const start = (/** @type {string} */ h) => () => { k = h; s.value = 0; }, same = () => Math.abs(area(now()) - area(Z)) < 0.004;
      const goals = fig.goals({
        state: () => [k, +s.value],
        targets: [
          { goal: 'Make the region at least twice as long as at the start, with the same area.', setup: start('spring'), check: () => (size(now()) >= 1.999 && same()) || (same() ? `the longest diameter is $${tex(size(now()))}$.` : 'the area has changed.'), hint: 'Which motion pulls points apart?', why: 'For $H=qp$ one direction is stretched by the factor $e^t$ and the other one is shrunk by the same factor.' },
          { goal: 'Find a motion that makes the area less than half as large.', setup: start('spring'), check: () => area(now()) < area(Z) / 2 || `the area is $${tex(area(now()), 3)}$.`, hint: 'One of the motions loses energy.', why: 'With friction all points come to rest at $(0,0)$ in the end, so the area must shrink. No energy function gives this motion.' },
          { goal: 'Change the area without friction.', setup: start('pendulum'), impossible: true, check: () => (k === 'friction' ? 'this is the motion with friction.' : !same() || 'the area is the same as at the start.'), why: 'For a motion with $\\dot q=\\frac{\\partial H}{\\partial p}$ and $\\dot p=-\\frac{\\partial H}{\\partial q}$ nothing flows together or apart: $\\frac{\\partial\\dot q}{\\partial q}+\\frac{\\partial\\dot p}{\\partial p}=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The bracket of two functions at a point.
  bracket: {
    height: 290, last: 214,
    desc: 'A point of the plane with the Hamiltonian vector fields of two functions f and g at this point, and the parallelogram that they span.',
    draw(fig) {
      const V = view(fig, 145, 140, 30, [0, 0], 4.4, 4.4); let k = 'squares'; /** @type {Pt} */ let z = [2, 1]; const change = () => { goals.update(); draw(); }, show = fig.choice('br-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), b = () => PAIRS[k].b(z);
      function draw() {
        fig.clear(); show(); V.frame(); const X = PAIRS[k].X(z), Y = PAIRS[k].Y(z), m = Math.min(0.6, 1.5 / Math.max(abs(X), abs(Y), 0.1)), x = /** @type {Pt} */ ([m * X[0], m * X[1]]), y = /** @type {Pt} */ ([m * Y[0], m * Y[1]]); if (!near(b(), 0)) V.region([z, add(z, x), add(add(z, x), y), add(z, y)], { fill: wash(b() > 0 ? 'green' : 'pink', 25), stroke: 'none' });
        const long = abs(X) > abs(Y) ? 1 : 0; for (const [v, c] of /** @type {[Pt, string][]} */ (long ? [[x, 'yellow'], [y, 'blue']] : [[y, 'blue'], [x, 'yellow']])) V.arrow(z, v, c); V.drag('z', 'the point', z, { c: 'green', r: 7, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 2 && Math.abs(w[1]) <= 2, say: pair }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312); l(46, `the point ${pair(z)}`, bold('green')); l(82, `X_f for f = ${PAIRS[k].f}`, bold('yellow')); l(106, pair(X)); l(142, `X_g for g = ${PAIRS[k].g}`, bold('blue')); l(166, pair(Y)); l(202, `{f, g} = ${num(b())}`, bold(near(b(), 0) ? 'mute' : b() > 0 ? 'green' : 'pink'));
      }
      const start = (/** @type {string} */ h) => () => { k = h; z = [2, 1]; }, other = 'these are other functions.', now = () => `$\\{f,g\\}=${tex(b())}$.`;
      const goals = fig.goals({
        state: () => [k, z],
        targets: [
          { goal: 'Take the first pair. Find a point where the bracket is $2$.', setup: start('squares'), check: () => (k !== 'squares' ? other : near(b(), 2) || now()), hint: 'The bracket of these two functions is $4qp$.', why: 'Here $\\frac{\\partial f}{\\partial q}\\frac{\\partial g}{\\partial p}=2q\\cdot2p$, and the other product is $0$.' },
          { goal: 'Take the second pair. Find a point other than $(0,0)$ where the bracket is $0$.', setup: start('energy'), check: () => (k !== 'energy' ? other : abs(z) === 0 ? 'this is the point $(0,0)$.' : near(b(), 0) || now()), hint: 'The two arrows must lie on one line.', why: 'The bracket is $q^2-p^2$. It is $0$ on two lines. Only there does the motion of $g$ not change $f$ at this moment.' },
          { goal: 'Take the third pair. Find a point where the bracket is not $0$.', setup: start('same'), impossible: true, check: () => (k !== 'same' ? other : now()), why: 'Here $g=\\frac{f^2}2$. The motion of $f$ keeps $f$, so it keeps $g$ too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The path of a point under a force, and its angular momentum.
  noether: {
    height: 270, last: 214,
    desc: 'A point in the plane with a starting velocity, its path under a force, and its angular momentum at the start and at the end.',
    draw(fig) {
      const V = view(fig, 145, 130, 40, [0, 0], 3.4, 3), s = fig.control('no-t', 6), out = fig.control('no-t-v'); let k = 'round'; /** @type {Pt} */ let z = [1.5, 0], v = /** @type {Pt} */ ([0.5, 1]); const t = () => +s.value / 2, change = () => { goals.update(); draw(); }, show = fig.choice('no-f', () => k, (/** @type {string} */ x) => { k = x; change(); }), way = () => follow(FORCES[k].v, [...z, ...v], t()), J = () => { const W = way(); return [spin(W[0]), spin(/** @type {number[]} */ (W.at(-1)))]; }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.textContent = num(t()); V.frame(); const W = way(), e = /** @type {number[]} */ (W.at(-1)), xy = (/** @type {number[]} */ w) => /** @type {Pt} */ ([w[0], w[1]]); for (const c of [0.5, 1, 1.5, 2]) V.path(k === 'narrow' ? circle([0, 0], 1).map(([x, y]) => [c * x, (c * y) / 2]) : circle([0, 0], c), { stroke: paint('line'), 'stroke-width': 1.5 }); V.path(W.map(xy), { stroke: paint('blue'), 'stroke-width': 2.5 }); if (t() > 0) V.dot(xy(e), 7, 'blue'); V.arrow(z, v, 'yellow');
        V.drag('v', 'the tip of the starting velocity', add(z, v), { r: 7, ok: (/** @type {Pt} */ w) => Math.abs(w[0] - z[0]) <= 1.5 && Math.abs(w[1] - z[1]) <= 1.5 && abs(sub(w, z)) > 0.1, say: (/** @type {Pt} */ w) => pair(sub(w, z)) }, (/** @type {Pt} */ w) => { v = sub(w, z); change(); }); V.drag('z', 'the starting point', z, { c: 'green', ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 1.5 && Math.abs(w[1]) <= 1, say: pair }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312), [a, b] = J(); l(46, `start ${pair(z)}`, bold('green')); l(70, `velocity ${pair(v)}`, bold('yellow')); l(118, 'angular momentum', bold('mute')); l(142, `at the start ${num(a)}`); l(166, `after the time ${num(t())}: ${num(b)}`, bold('blue')); l(202, Math.abs(a - b) < 0.005 ? 'not changed' : 'changed', bold(Math.abs(a - b) < 0.005 ? 'green' : 'pink'));
      }
      const start = () => { k = 'round'; z = [1.5, 0]; v = [0.5, 1]; s.value = 6; }, moved = () => { const [a, b] = J(); return Math.abs(a - b) >= 0.005; };
      const goals = fig.goals({
        state: () => [k, z, v, +s.value],
        targets: [
          { goal: 'Find a force that changes the angular momentum.', setup: start, check: () => (t() === 0 ? 'no time has passed.' : moved() || 'the angular momentum has not changed.'), hint: 'Look at the grey curves. On each of them the potential is constant.', why: 'The third potential $\\frac{x^2}2+2y^2$ is not the same in all directions. The force does not always point to $0$, so it turns the motion.' },
          { goal: 'Take one of the first two forces. Find a start with a velocity for which the angular momentum stays $0$.', setup: start, check: () => (k === 'narrow' ? 'this is the third force.' : near(J()[0], 0) || `the angular momentum is $${tex(J()[0])}$.`), hint: 'In which direction must the velocity point?', why: 'The velocity lies on the line through $0$ and the point. The point stays on this line for ever. If the start is $0$, every velocity works.' },
          { goal: 'Take one of the first two forces, and change the angular momentum.', setup: start, impossible: true, check: () => (k === 'narrow' ? 'this is the third force.' : t() === 0 ? 'no time has passed.' : moved() || 'the angular momentum has not changed.'), why: 'These potentials depend only on the distance from $0$. So a rotation does not change the energy, and the function that generates the rotations keeps its value.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The graph of a linear map as a plane in four dimensions.
  graph: {
    height: 290, last: 214,
    desc: 'At each point q of the plane an arrow shows the momentum p = Aq for a matrix A.',
    draw(fig) {
      const V = view(fig, 145, 140, 40, [0, 0], 3.3, 3.3), S = ['a', 'b', 'c'].map((k, i) => fig.control(`gr-${k}`, [0, 1, -1][i])), O = ['a', 'b', 'c'].map((k) => fig.control(`gr-${k}-v`)); const m = () => S.map((s) => +s.value / 2), change = () => { goals.update(); draw(); }, w = () => m()[1] - m()[2]; for (const s of S) s.addEventListener('input', change);
      function draw() {
        fig.clear(); const [a, b, c] = m(); O.forEach((o, i) => { o.textContent = num(m()[i]); }); V.frame(); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { V.dot([i, j], 2.5, 'mute'); V.arrow([i, j], [0.27 * (a * i + b * j), 0.27 * (c * i + a * j)], 'yellow'); }
        const l = lines(fig, 312), term = (/** @type {number} */ x, /** @type {string} */ s, first = false) => (x === 0 ? '' : `${x < 0 ? (first ? '−' : ' − ') : first ? '' : ' + '}${Math.abs(x) === 1 ? '' : `${num(Math.abs(x))}·`}${s}`), sum = (/** @type {number} */ x, /** @type {number} */ y) => term(x, 'q₁', true) + term(y, 'q₂', x === 0) || '0'; l(46, `p₁ = ${sum(a, b)}`, bold('yellow')); l(70, `p₂ = ${sum(c, a)}`, bold('yellow')); l(118, 'ω on the plane', bold('mute')); l(142, `ω(u, v) = b − c = ${num(w())}`); l(178, w() === 0 ? 'Lagrangian' : 'not Lagrangian', bold(w() === 0 ? 'green' : 'pink')); if (w() === 0) l(202, 'p is a gradient');
      }
      const setup = () => { S.forEach((s, i) => { s.value = [0, 1, -1][i]; }); }, now = () => `$\\omega(u,v)=${tex(w())}$.`;
      const goals = fig.goals({
        state: () => S.map((s) => +s.value),
        targets: [
          { goal: 'Make the plane Lagrangian with $b\\ne0$.', setup, check: () => (m()[1] === 0 ? '$b$ is $0$.' : w() === 0 || now()), hint: 'The form is $b-c$ on this plane.', why: 'The matrix is symmetric. Then $p$ is the gradient of $\\frac12\\,q\\cdot Aq$.' },
          { goal: 'Make $\\omega(u,v)=2$.', setup, check: () => near(w(), 2) || now(), hint: 'Use the largest $b$ and the smallest $c$.', why: 'With $b=1$ and $c=-1$ the arrows turn round $0$. A field that turns like this is no gradient.' },
          { goal: 'Make the plane Lagrangian so that every arrow stands at a right angle to the line from $0$ to its point, and not all arrows are $0$.', setup, impossible: true, check: () => { const [a, b, c] = m(); return w() !== 0 ? now() : a === 0 && b === 0 ? 'all arrows are $0$.' : a === 0 && b === -c ? true : 'not all arrows stand at a right angle.'; }, why: 'Right angles for all points mean $a=0$ and $c=-b$. Lagrangian means $c=b$. Together all numbers are $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The shadow of a ball in four dimensions after a linear map.
  shadow: {
    height: 280, last: 190,
    desc: 'The shadow on the plane with the coordinates q₁ and p₁ of a ball in four dimensions, after a linear map. The dashed circle is the shadow before the map.',
    draw(fig) {
      const V = view(fig, 145, 135, 42, [0, 0], 3.1, 3), s = fig.control('sh-s', 0), k = fig.control('sh-k', 0), so = fig.control('sh-s-v'), ko = fig.control('sh-k-v'); let kind = 'volume'; const S = () => 2 ** (+s.value / 4), K = () => +k.value / 4, change = () => { goals.update(); draw(); }, show = fig.choice('sh-m', () => kind, (/** @type {string} */ v) => { kind = v; change(); }), size = () => { const [a, b] = shadow(kind, S(), K()); return Math.PI * a * b; }; for (const x of [s, k]) x.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); so.textContent = num(S()); ko.textContent = num(K()); V.frame(); const [a, b] = shadow(kind, S(), K()); V.region(circle([0, 0], 1).map(([x, y]) => [a * x, b * y]), { fill: wash('blue', 30), stroke: paint('blue'), 'stroke-width': 2.5 }); V.path(circle([0, 0], 1), { stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '4 4' });
        const l = lines(fig, 312); l(46, 'the shadow', bold('blue')); l(70, `width ${num(2 * a)}, height ${num(2 * b)}`); l(94, `area ${num(size())}`, bold('blue')); l(142, 'before the map', bold('yellow')); l(166, `area π = ${num(Math.PI)}`);
      }
      const start = (/** @type {string} */ m) => () => { kind = m; s.value = 0; k.value = 0; }, other = 'this is the other kind of map.', now = () => `the area is $${tex(size())}$.`;
      const goals = fig.goals({
        state: () => [kind, +s.value, +k.value],
        targets: [
          { goal: 'Take the map that only preserves the volume. Make the area of the shadow less than $1$.', setup: start('volume'), check: () => (kind !== 'volume' ? other : size() < 1 || now()), hint: 'Make $s$ small. The number $k$ only makes the shadow wider.', why: 'Both directions of this plane shrink, and the two directions of the other plane grow. The volume does not notice it.' },
          { goal: 'Take the symplectic map. Make the area of the shadow larger than $4$.', setup: start('symplectic'), check: () => (kind !== 'symplectic' ? other : size() > 4 || now()), hint: 'The number $s$ does not change the area.', why: 'For $k=1$ the area is $\\pi\\sqrt2$. A symplectic map can make the shadow larger.' },
          { goal: 'Take the symplectic map. Make the area of the shadow less than $\\pi$.', setup: start('symplectic'), impossible: true, check: () => (kind !== 'symplectic' ? other : size() < Math.PI - 1e-9 || now()), why: 'The area is $\\pi\\sqrt{1+k^2}$ here. The theorem below says that no linear symplectic map can do it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A curve on the cylinder and the circle p = 0.
  section: {
    height: 260, last: 214,
    desc: 'The cylinder, cut open: the angle q goes from 0 to 2π between the dashed lines, and the momentum p goes up. The yellow curve is the graph of p. It meets the circle p = 0 in some points.',
    draw(fig) {
      const C = chart(fig, 145, 120, 264, 220, [-0.4, 2 * Math.PI + 0.4], [-3.2, 3.2]), S = ['a', 'b', 'c'].map((k, i) => fig.control(`se-${k}`, i === 0 ? 4 : 0)), O = ['a', 'b', 'c'].map((k) => fig.control(`se-${k}-v`)); const m = () => S.map((s) => +s.value / 4), change = () => { goals.update(); draw(); }, flat = () => m().every((x) => x === 0), Z = () => zeros(/** @type {any} */ (m())[0], m()[1], m()[2]); for (const s of S) s.addEventListener('input', change);
      function draw() {
        fig.clear(); const [a, b, c] = m(), F = section(a, b, c), slope = (/** @type {number} */ q) => -a * Math.sin(q) - 2 * b * Math.sin(2 * q); O.forEach((o, i) => { o.textContent = num(m()[i]); }); C.frame([Math.PI / 2, Math.PI, (3 * Math.PI) / 2], [0]); for (const x of [0, 2 * Math.PI]) C.line([[x, -3.2], [x, 3.2]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); C.line([[0, 0], [2 * Math.PI, 0]], { stroke: paint('blue'), 'stroke-width': 3 }); C.line(range(0, 2 * Math.PI, (x) => [x, F(x)]), { stroke: paint('yellow'), 'stroke-width': 3 }); const { q } = Z(); let up = 0, down = 0, touch = 0; for (const x of q) { const d = slope(x), t = Math.abs(d) < 1e-6; if (t) touch++; else if (d > 0) up++; else down++; for (const y of near(x, 0) ? [0, 2 * Math.PI] : [x]) C.dot([y, 0], 7, paint(t ? 'mute' : d > 0 ? 'green' : 'pink')); }
        const l = lines(fig, 312); l(46, 'common points', bold('mute')); if (flat()) l(70, 'the whole circle'); else { l(70, `${q.length}`, BOLD); l(106, `p goes up: ${up}`, bold('green')); l(130, `p goes down: ${down}`, bold('pink')); if (touch) l(154, `p only touches: ${touch}`); } l(202, c ? `area above minus below: ${num(2 * c)}π` : 'as much area above as below');
      }
      const setup = () => { S.forEach((s, i) => { s.value = i === 0 ? 4 : 0; }); }, now = () => (flat() ? 'the two curves are the same.' : `there ${Z().q.length === 1 ? 'is $1$ common point' : `are $${Z().q.length}$ common points`}.`), exact = 'the areas above and below are not equal.';
      const goals = fig.goals({
        state: () => S.map((s) => +s.value),
        targets: [
          { goal: 'Move the curve away from the circle $p=0$, so that they have no common point.', setup, check: () => (!flat() && Z().q.length === 0) || now(), hint: 'Make $c$ larger than the waves.', why: 'The curve is still the graph of a closed form, so it is Lagrangian. But the area between the two curves is $2\\pi c$ and not $0$.' },
          { goal: 'With $c=0$, make four common points.', setup, check: () => (m()[2] !== 0 ? exact : Z().q.length === 4 || now()), hint: 'The term with $\\cos2q$ has four zeros. Make it larger than the other one.', why: 'At two of them $p$ goes up and at the other two it goes down.' },
          { goal: 'With $c=0$, make a curve without common points.', setup, impossible: true, check: () => (m()[2] !== 0 ? exact : now()), why: 'With $c=0$ the integral of $p$ over the circle is $0$. So $p$ cannot be positive everywhere or negative everywhere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
