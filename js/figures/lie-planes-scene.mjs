// ABOUTME: The figures of the Lie groups page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/lie-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, circle, fmt, num, pol } from './plane-scene.mjs';
import { arrow, nameDots } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number, number]} V3 */
/** @typedef {V3[]} M3 */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 }, THICK = { 'font-weight': 700 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` }), mid = (/** @type {string} */ c) => ({ fill: `var(--${c})` }), paint = (/** @type {string} */ c) => `var(--${c})`;
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** A panel without grid: its frame. @param {any} P @param {number} a @param {number} b */
const panel = (P, a, b) => P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The map x ↦ ax + b as the pair [b, a]; first k, then g. @param {Pt} g @param {Pt} k @returns {Pt} */
export const after = (g, k) => [g[1] * k[0] + g[0], g[1] * k[1]];
/** e^V for the skew matrix of the vector v, by the formula of Rodrigues. @param {V3} v @returns {M3} */
export function rotation(v) {
  const t = Math.hypot(...v), [x, y, z] = t ? v.map((c) => c / t) : [0, 0, 1], c = Math.cos(t), s = Math.sin(t), d = 1 - c;
  return [[c + x * x * d, x * y * d - z * s, x * z * d + y * s], [y * x * d + z * s, c + y * y * d, y * z * d - x * s], [z * x * d - y * s, z * y * d + x * s, c + z * z * d]];
}
/** Are two rotations equal? @param {M3} a @param {M3} b */
export const equal = (a, b) => a.every((r, i) => r.every((x, j) => Math.abs(x - b[i][j]) < 1e-9));
/** The trace of e^X for a real 2 × 2 matrix X with trace 0 and X² = k. @param {number} k */
export const traceExp = (k) => 2 * (k >= 0 ? Math.cosh(Math.sqrt(k)) : Math.cos(Math.sqrt(-k)));
/** Where a car stands after: s forward, a turn by t to the left, s back, the turn undone. @param {number} s @param {number} t @returns {Pt} */
export const parked = (s, t) => [s * (1 - Math.cos(t)), -s * Math.sin(t) + 0];
/** Conjugation of (0 b; c 0) by diag(r, 1/r), with b = u + v and c = u − v, on the pair [u, v]; q = r². @param {Pt} z @param {number} q @returns {Pt} */
export const conjugated = ([u, v], q) => { const b = (u + v) * q, c = (u - v) / q; return [(b + c) / 2, (b - c) / 2]; };
/** All vectors that reflections in the vectors themselves make from two given ones. @param {Pt} a @param {Pt} b */
export function closure(a, b) {
  const out = [a, b], near = (/** @type {Pt} */ p, /** @type {Pt} */ q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;
  for (let i = 0; i < out.length; i++) for (let j = 0; j <= i; j++) for (const [p, q] of [[out[i], out[j]], [out[j], out[i]]]) { const k = (2 * (p[0] * q[0] + p[1] * q[1])) / (q[0] ** 2 + q[1] ** 2), r = /** @type {Pt} */ ([p[0] - k * q[0], p[1] - k * q[1]]); if (!out.some((o) => near(o, r))) out.push(r); }
  return out;
}
/** Is the matrix (a b; c d) in the Lie algebra of the rotations, and in that of the matrices with determinant 1? @param {number[]} m */
export const kinds = ([a, b, c, d]) => ({ skew: a === 0 && d === 0 && b === -c, traceless: a + d === 0 });

const deg = Math.PI / 180;
/** Points in space, seen from the side and a little from above. @param {V3} p @returns {Pt} */
const seen = ([x, y, z]) => { const a = -60 * deg, b = 25 * deg; return [-x * Math.sin(a) + y * Math.cos(a), -(x * Math.cos(a) + y * Math.sin(a)) * Math.sin(b) + z * Math.cos(b)]; };
const column = (/** @type {M3} */ m, /** @type {number} */ j) => /** @type {V3} */ (m.map((r) => r[j]));

/** The place near the tip of the arrow z that is farthest from all arrows from 0. @param {Pt} z @param {Pt[]} arrows */
function clearSpot(z, arrows) {
  const far = (/** @type {Pt} */ q) => Math.min(...arrows.map((v) => { const t = Math.max(0, Math.min(1, (q[0] * v[0] + q[1] * v[1]) / (v[0] ** 2 + v[1] ** 2))); return Math.hypot(q[0] - t * v[0], q[1] - t * v[1]); }));
  let best = z, most = 0; for (let i = 0; i < 24; i++) { const d = pol(0.24, (i * Math.PI) / 12), q = /** @type {Pt} */ ([z[0] + d[0], z[1] + d[1]]); if (Math.max(Math.abs(q[0]), Math.abs(q[1])) < 1.9 && far(q) > most + 0.01) { best = q; most = far(q); } }
  return best;
}

export const FIGURES = {
  // The group of the maps x ↦ ax + b with a > 0.
  affine: {
    height: 290,
    desc: 'A half plane. Each point is a map x ↦ ax + b with a > 0: b is measured to the right, a upwards. The points g and h can be moved; the figure shows gh and hg.',
    draw(fig) {
      const U = 38, L = 2.4, P = fig.plane(150, 135, U, 3.6, 2.6, true), at = (/** @type {Pt} */ [b, a]) => /** @type {Pt} */ ([b, a - L]); /** @type {Pt} */ let g = [1, 2]; /** @type {Pt} */ let h = [-0.5, 1.5]; const change = () => { goals.update(); draw(); }, ok = (/** @type {Pt} */ z) => Math.abs(z[0]) <= 1 && z[1] + L > 0.4 && z[1] + L < 2.1, is1 = (/** @type {Pt} */ z) => z[0] === 0 && z[1] === 1, same = () => abs([after(g, h)[0] - after(h, g)[0], after(g, h)[1] - after(h, g)[1]]) < 1e-9;
      const say = (/** @type {Pt} */ [b, a]) => (a === 1 ? 'x' : `${num(a)}x`) + (b ? (b < 0 ? ' − ' : ' + ') + num(Math.abs(b)) : '');
      function draw() {
        fig.clear(); panel(P, 3.6, 2.6); for (let x = -3; x <= 3; x++) P.path([at([x, 0]), at([x, 5])], { stroke: 'var(--line)', 'stroke-width': 0.7 }); for (let y = 1; y <= 4; y++) { P.path([[-3.6, y - L], [3.6, y - L]], { stroke: 'var(--line)', 'stroke-width': 0.7 }); P.text(at([-3.6, y]), String(y), TICK, 10, 5); }
        P.path([at([0, 0]), at([0, 5])], { stroke: 'var(--mute)', 'stroke-width': 1 }); P.path([[-3.6, -L], [3.6, -L]], { stroke: 'var(--pink)', 'stroke-width': 3 }); P.dot(at([0, 1]), 5, paint('mute'));
        const gh = after(g, h), hg = after(h, g); P.dot(at(hg), 7, paint('green')); P.dot(at(gh), same() ? 5 : 7, paint('blue')); nameDots(P, 3.6, 2.6, [[at(gh), 7], [at(hg), 7], [at(g), 9], [at(h), 9], [at([0, 1]), 5]], [[at(g), 'g', THICK], [at(h), 'h', THICK], [at(gh), 'gh', THICK], ...(same() ? [] : [/** @type {[Pt, string, any]} */ ([at(hg), 'hg', THICK])])]);
        for (const [k, n, z, set] of /** @type {[string, string, Pt, (z: Pt) => void][]} */ ([['g', 'g', g, (z) => { g = z; }], ['h', 'h', h, (z) => { h = z; }]])) { P.drag(k, `the map ${n}`, at(z), { ok, step: [0.5, 0.1], color: k === 'g' ? paint('yellow') : paint('violet'), say: () => say(z), by: (d) => { const w = /** @type {Pt} */ ([z[0] + d[0] * 0.5, z[1] + d[1] * 0.5 - L]); return ok(w) ? w : at(z); } }, (w) => { set([Math.round(w[0] * 2) / 2 + 0, Math.max(0.5, Math.min(2, Math.round((w[1] + L) * 2) / 2))]); change(); }); }
        const l = lines(fig, 310); l(44, `g: x ↦ ${say(g)}`, bold('yellow')); l(72, `h: x ↦ ${say(h)}`, bold('violet')); l(112, `gh: x ↦ ${say(gh)}`, bold('blue')); l(140, `hg: x ↦ ${say(hg)}`, bold('green')); l(180, same() ? 'gh = hg' : 'gh ≠ hg', BOLD); l(212, 'grey dot: the identity x', ink('mute'));
      }
      const now = () => (same() ? '$gh=hg$.' : '$gh\\ne hg$.');
      const goals = fig.goals({
        state: () => [g, h],
        targets: [
          { goal: 'Find an $h$ for which $gh$ is the identity. Neither map may be the identity.', setup: () => { g = [1, 2]; h = [0, 1.5]; }, check: () => (is1(after(g, h)) && !is1(g)) || (is1(g) ? '$g$ is the identity.' : '$gh$ is not the identity.'), hint: 'Solve $y=2x+1$ for $x$.', why: 'For $g:x\\mapsto2x+1$ this is $h:x\\mapsto\\frac12x-\\frac12$. In general the inverse is $x\\mapsto\\frac1ax-\\frac ba$. It depends smoothly on $a$ and $b$, because $a\\gt0$.' },
          { goal: 'Find two different maps with $gh=hg$. Neither may be the identity.', setup: () => { g = [1, 2]; h = [-0.5, 1.5]; }, check: () => (same() && !is1(g) && !is1(h) && (g[0] !== h[0] || g[1] !== h[1])) || (!same() ? now() : is1(g) || is1(h) ? 'one map is the identity.' : 'the two maps are equal.'), hint: 'When do two shifts commute? When do two scalings commute?', why: '$gh=hg$ means $ad+b=cb+d$ for $g:x\\mapsto ax+b$ and $h:x\\mapsto cx+d$. This is so for two shifts, for two scalings around $0$, and in general for two scalings around the same point.' },
          { goal: 'Move $g$ and $h$ so that $gh$ lies on the pink line or below it.', setup: () => { g = [1, 0.5]; h = [0, 0.5]; }, impossible: true, check: () => `the height of $gh$ is $${num(after(g, h)[1])}$.`, why: 'The height of $gh$ is $ac$, a product of two positive numbers. So the half plane is closed under multiplication. The inverse has the height $\\frac1a\\gt0$, so it is a group.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Velocities Xv on the unit circle.
  linear: {
    height: 300,
    desc: 'The unit circle with the velocity Xv at sixteen points v, the curve of the points v + 0.3 Xv, and the four entries of the matrix X.',
    draw(fig) {
      const P = fig.plane(130, 132, 62, 2), Q = fig.plane(420, 80, 1, 90, 72, true); let m = [1, 0, 0, 0]; const change = () => { goals.update(); draw(); }, X = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([m[0] * x + m[1] * y, m[2] * x + m[3] * y]), k = () => kinds(m), zero = () => m.every((x) => x === 0), tr = () => m[0] + m[3];
      function draw() {
        fig.clear(); P.path(circle([0, 0], 1), { stroke: 'var(--mute)', 'stroke-width': 1.5 }); P.path(circle([0, 0], 1).map((v) => { const w = X(v); return /** @type {Pt} */ ([v[0] + 0.3 * w[0], v[1] + 0.3 * w[1]]); }), { stroke: 'var(--blue)', 'stroke-width': 2.5 });
        for (let i = 0; i < 16; i++) { const v = pol(1, (i * Math.PI) / 8), w = X(v); arrow(P, v, [0.45 * w[0], 0.45 * w[1]], paint('yellow'), undefined, 2); }
        m.forEach((x, i) => { const cx = i % 2 ? 42 : -42, cy = i < 2 ? 34 : -34; Q.path(corners(cx - 38, cy - 30, 76, 60), { close: 1, stroke: paint(x ? 'yellow' : 'line'), 'stroke-width': x ? 2 : 1, fill: x ? wash('yellow', 20) : 'var(--inset)' }); Q.text([cx, cy], num(x), THICK, 0, 5); Q.tap('m' + i, `entry in row ${i < 2 ? 1 : 2}, column ${(i % 2) + 1}: ${num(x)}`, null, corners(cx - 38, cy - 30, 76, 60), () => { m = m.map((y, j) => (j === i ? (y === 0 ? 1 : y === 1 ? -1 : 0) : y)); change(); }); });
        const l = lines(fig, 310); l(186, 'the four entries of X', ink('mute')); l(214, `trace of X: ${num(tr())}`, bold(k().traceless ? 'green' : 'pink')); l(242, k().skew ? 'X + X^T = 0' : 'X + X^T ≠ 0', bold(k().skew ? 'green' : 'pink'));
      }
      const setup = () => { m = [1, 0, 0, 0]; }, now = () => (zero() ? '$X=0$.' : `the trace is $${tr()}$, and $X+X^\\mathsf T${k().skew ? '=' : '\\ne'}0$.`);
      const goals = fig.goals({
        state: () => m,
        targets: [
          { goal: 'Find an $X\\ne0$ for which all velocities are tangent to the circle.', setup, check: () => (k().skew && !zero()) || now(), hint: 'Which motion of the plane keeps the circle?', why: 'Only turns keep all lengths. Here $X^\\mathsf T=-X$, so $X$ is a multiple of $\\begin{pmatrix}0&-1\\\\1&0\\end{pmatrix}$. The space of these $X$ has the dimension $1$, like the group of turns.' },
          { goal: 'Find an $X$ of trace $0$ that does not keep the lengths.', setup, check: () => (k().traceless && !k().skew) || now(), hint: 'What is lost in one direction must be gained in another one.', why: 'The circle becomes an ellipse with the same area, up to terms of second order. These $X$ belong to the group of matrices with determinant $1$.' },
          { goal: 'Find an $X$ that keeps the lengths, but has a trace that is not $0$.', setup, impossible: true, check: () => now(), why: 'If $X^\\mathsf T=-X$, then the entries on the diagonal are $0$. A motion that keeps lengths also keeps areas.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Rotation vectors and rotations.
  ball: {
    height: 330,
    desc: 'On the left the rotation vector v, with circles of radius π and 2π. On the right the three axes after the rotation. A dashed position is the one to reach.',
    draw(fig) {
      const P = fig.plane(132, 132, 28, 4.5), Q = fig.plane(410, 132, 90, 1.38, 1.38, true), ti = fig.control('ba-t', 10), to = fig.control('ba-t-v'); /** @type {Pt} */ let v = [1, 1]; /** @type {Pt | null} */ let target = null; const change = () => { goals.update(); draw(); }, t = () => +ti.value / 10, R = (/** @type {Pt} */ w, s = 1) => rotation([(w[0] * s * Math.PI) / 2, (w[1] * s * Math.PI) / 2, 0]), C = ['blue', 'green', 'violet']; ti.addEventListener('input', change);
      const show = (/** @type {number} */ x) => (x === 0 ? '0' : x === 2 ? 'π' : x === -2 ? '−π' : x === 4 ? '2π' : x === -4 ? '−2π' : `${x < 0 ? '−' : ''}${Math.abs(x) === 1 ? '' : Math.abs(x)}π/2`), say = (/** @type {Pt} */ z) => `(${show(z[0])}, ${show(z[1])}, 0)`;
      function draw() {
        fig.clear(); to.textContent = 't = ' + num(t()); for (const r of [2, 4]) P.path(circle([0, 0], r), { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); if (abs([v[0] - 1.7, v[1] - 1.5]) > 0.9) P.text([1.42, 1.42], 'π', TICK, 9, 0); P.text([2.83, 2.83], '2π', TICK, 12, 0); const tv = /** @type {Pt} */ ([v[0] * t(), v[1] * t()]); if (abs(tv)) P.path([[0, 0], tv], { stroke: paint('yellow'), 'stroke-width': 3 }); P.drag('v', 'the rotation vector v', v, { ok: (z) => abs(z) <= 4, step: 1, say }, (z) => { v = z; change(); });
        panel(Q, 1.38, 1.38); Q.path(circle([0, 0], 1), { stroke: 'var(--line)', 'stroke-width': 1.5 }); const m = R(v, t()); Q.path(Array.from({ length: 61 }, (_, i) => seen(column(R(v, (t() * i) / 60), 2))), { stroke: paint('yellow'), 'stroke-width': 1.5 }); if (target) for (let j = 0; j < 3; j++) Q.path([[0, 0], seen(column(R(target), j))], { stroke: paint(C[j]), 'stroke-width': 2, 'stroke-dasharray': '3 5' });
        for (let j = 0; j < 3; j++) { const e = seen(column(m, j)); arrow(Q, [0, 0], e, paint(C[j])); const n = Math.max(abs(e), 0.2); Q.text([(e[0] * (n + 0.2)) / n, (e[1] * (n + 0.2)) / n], String(j + 1), { ...THICK, ...mid(C[j]), class: 'halo' }, 0, 5); }
        fig.write(290, 290, `v = ${say(v)}`, { ...THICK, ...mid('yellow') }); fig.write(290, 316, `turn by ${Math.round(abs(v) * 90 * t())}°`, THICK);
      }
      const start = (/** @type {Pt} */ a, /** @type {Pt | null} */ b) => () => { v = a; target = b; ti.value = 10; }, done = () => t() === 1 || 'the turn is not complete.', other = () => { const n = abs(v); return n === 0 || n === 4 ? 'every vector of length $2\\pi$ gives the identity, and so does $0$.' : `the vector of length $${num(2 - n / 2)}\\pi$ in the opposite direction gives the same rotation.`; };
      const goals = fig.goals({
        state: () => [v, t()],
        targets: [
          { goal: 'Reach the dashed position.', setup: start([1, 1], [-1, 0]), check: () => (done() === true ? equal(R(v), R([-1, 0])) || 'the axes are not in the dashed position.' : done()), hint: 'Axis $1$ does not move. So what is the direction of $v$?', why: 'The rotation goes by $90^\\circ$ around axis $1$, in the negative sense. The direction of $v$ is the axis, and the length of $v$ is the angle. A turn by $270^\\circ$ in the positive sense ends in the same position.' },
          { goal: 'Now $v=(\\frac\\pi2,0,0)$. Find another vector that gives the same rotation.', setup: start([1, 0], [1, 0]), check: () => (v[0] === 1 && v[1] === 0 ? 'this is the first vector.' : done() === true ? equal(R(v), R([1, 0])) || 'this is another rotation.' : done()), hint: 'You can reach the same position if you turn the other way.', why: 'A turn by $90^\\circ$ and a turn by $270^\\circ$ in the other sense end in the same position: $\\exp(v)=\\exp(v-2\\pi\\frac v{|v|})$. So $\\exp$ is not injective.' },
          { goal: 'Find a vector $v$ whose rotation comes from no other vector.', setup: start([1, 1], null), impossible: true, check: () => other(), why: 'For $v\\ne0$ we can always replace $v$ by $v-2\\pi\\frac v{|v|}$. If we allow only the lengths up to $\\pi$, then $v$ is unique, except that $v$ and $-v$ give the same rotation for $|v|=\\pi$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Flows of matrices of trace 0, and the trace of the exponential.
  flows: {
    height: 290,
    desc: 'The directions of the velocities Xv for the matrix X with the entries 0, b, c, 0, and the trace of its exponential.',
    draw(fig) {
      const P = fig.plane(140, 135, 66, 1.9), bi = fig.control('fl-b', 1), bo = fig.control('fl-b-v'), ci = fig.control('fl-c', 1), co = fig.control('fl-c-v'), b = () => +bi.value, c = () => +ci.value, k = () => b() * c(), T = () => traceExp(k()), root = () => { const s = Math.sqrt(Math.abs(k())); return Number.isInteger(s) ? String(s) : `√${Math.abs(k())}`; }, change = () => { goals.update(); draw(); }; for (const e of [bi, ci]) e.addEventListener('input', change);
      function draw() {
        fig.clear(); bo.textContent = 'b = ' + num(b()); co.textContent = 'c = ' + num(c());
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const p = /** @type {Pt} */ ([i / 2, j / 2]), w = [b() * p[1], c() * p[0]], n = Math.hypot(w[0], w[1]); if (n) arrow(P, [p[0] - (0.17 * w[0]) / n, p[1] - (0.17 * w[1]) / n], [(0.34 * w[0]) / n, (0.34 * w[1]) / n], paint('blue'), undefined, 2); else P.dot(p, 2.5, paint('mute')); }
        if (k() < 0) { const A = Math.sqrt(Math.abs(b())), B = Math.sqrt(Math.abs(c())), s = 1.3 / Math.max(A, B); P.path(circle([0, 0], 1).map(([x, y]) => /** @type {Pt} */ ([s * A * x, s * B * y])), { stroke: paint('yellow'), 'stroke-width': 2.5 }); }
        const l = lines(fig, 310); l(48, `X = (0, ${num(b())}; ${num(c())}, 0)`, BOLD); l(78, `X^2 = ${num(k())} · I`, BOLD); l(118, k() < 0 ? 'the curves are ellipses' : k() > 0 ? 'the curves are hyperbolas' : b() || c() ? 'the curves are lines' : 'nothing moves', bold('yellow')); l(158, 'trace of e^X:', ink('blue')); l(184, `${k() < 0 ? `2 cos ${root()}` : k() > 0 ? `2 cosh ${root()}` : '2'} ${k() ? `= ${num(T(), 3)}` : ''}`, bold('blue'));
      }
      const setup = () => { bi.value = 1; ci.value = 1; }, now = () => `the trace is $${num(T(), 3).replace('−', '-')}$.`;
      const goals = fig.goals({
        state: () => [b(), c()],
        targets: [
          { goal: 'Find an $X$ for which the trace of $e^X$ is less than $-1.95$.', setup, check: () => T() < -1.95 || now(), hint: 'The cosine is close to $-1$ near $\\pi$.', why: '$X^2=-9$, and $2\\cos3\\approx-1.98$. The curves are ellipses, and $e^X$ goes almost half the way around.' },
          { goal: 'Find an $X\\ne0$ for which the trace of $e^X$ is exactly $2$.', setup, check: () => (k() === 0 && !!(b() || c())) || (k() === 0 ? '$X=0$.' : now()), hint: '$X^2$ must be $0$.', why: 'If $X^2=0$, the series stops: $e^X=I+X$. This is a shear.' },
          { goal: 'Find an $X$ for which the trace of $e^X$ is less than $-2$.', setup, impossible: true, check: () => now(), why: 'The trace is $2\\cos\\sqrt{-k}$ or $2\\cosh\\sqrt k$ for $X^2=k$, and both are at least $-2$. So $\\begin{pmatrix}-2&0\\\\0&-\\frac12\\end{pmatrix}$ has the determinant $1$, but it is not $e^X$ for any real $X$ of trace $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Forward, turn, back, turn back: the commutator moves a car to the side.
  parking: {
    height: 300,
    desc: 'A car drives forward, turns left, drives back and turns right by the same angle. The figure shows its path and where it stands at the end.',
    draw(fig) {
      const P = fig.plane(140, 140, 80, 1.65, 1.65, true), si = fig.control('pa-s', 8), so = fig.control('pa-s-v'), ti = fig.control('pa-t', 12), to = fig.control('pa-t-v'), s = () => +si.value / 5, d = () => +ti.value * 5, t = () => d() * deg, off = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([x - 1.1, y + 0.95]), change = () => { goals.update(); draw(); }; for (const e of [si, ti]) e.addEventListener('input', change);
      const error = () => { const [x, y] = parked(s(), t()), a = s() * t(); return a ? Math.hypot(x, y + a) / a : 0; }, shift = () => abs(parked(s(), t()));
      const car = (/** @type {Pt} */ p, /** @type {number} */ a, /** @type {string} */ c, full = true) => P.path([[0.17, 0], [-0.12, 0.1], [-0.12, -0.1]].map(([x, y]) => off([p[0] + x * Math.cos(a) - y * Math.sin(a), p[1] + x * Math.sin(a) + y * Math.cos(a)])), { close: 1, stroke: paint(c), 'stroke-width': 2, fill: full ? paint(c) : 'none' });
      function draw() {
        fig.clear(); panel(P, 1.65, 1.65); so.textContent = 's = ' + num(s()); to.textContent = `θ = ${d()}°`; const f = /** @type {Pt} */ ([s(), 0]), e = parked(s(), t()); P.path([off([0, 0]), off(f)], { stroke: paint('yellow'), 'stroke-width': 3 }); P.path([off(f), off(e)], { stroke: paint('blue'), 'stroke-width': 3 }); car(f, 0, 'yellow', false); car(f, t(), 'blue', false); car([0, 0], 0, 'mute'); car(e, 0, 'green');
        const l = lines(fig, 310); l(40, 'yellow: forward by s', ink('yellow')); l(66, 'blue: turned by θ, then back', ink('blue')); l(92, 'green: turned back by θ', ink('green')); l(132, `end: (${num(e[0], 3)}, ${num(e[1], 3)})`, bold('green')); l(162, `(0, −sθ) = (0, ${num(-s() * t(), 3)})`, BOLD); l(192, s() * t() ? `difference: ${num(100 * error(), 1)}% of sθ` : 'no difference', BOLD);
      }
      const setup = (/** @type {number} */ a, /** @type {number} */ b) => () => { si.value = a; ti.value = b; };
      const goals = fig.goals({
        state: () => [s(), t()],
        targets: [
          { goal: 'Park the car more than $1.2$ below the start, with an angle of at most $45^\\circ$.', setup: setup(5, 6), check: () => (d() <= 45 && parked(s(), t())[1] < -1.2) || (d() > 45 ? 'the angle is too large.' : `the car stands $${num(-parked(s(), t())[1])}$ below the start.`), hint: 'Both numbers count.', why: 'The car cannot drive to the side. But the four moves together shift it to the side by $s\\sin\\theta\\approx s\\theta$.' },
          { goal: 'Make the difference smaller than $10\\%$ of $s\\theta$, with $s$ and $\\theta$ not $0$.', setup: setup(8, 12), check: () => (s() * t() > 0 && error() < 0.1) || (s() * t() ? `the difference is $${num(100 * error(), 1)}\\%$.` : 'the car has not moved.'), hint: 'The formula is good for small moves.', why: 'The difference is about $\\frac\\theta2$ of the shift. So for small $\\theta$ only the term $s\\theta$ counts, and this term is the bracket.' },
          { goal: 'Come back to the start, with $s$ and $\\theta$ not $0$.', setup: setup(5, 6), impossible: true, check: () => (s() * t() ? `the car stands at the distance $${num(shift())}$ from the start.` : 'the car has not moved.'), why: 'The distance to the start is $2s\\sin\\frac\\theta2$. It is not $0$ for $0\\lt\\theta\\le90^\\circ$. Driving and turning do not commute.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A turn and the unit quaternion over it.
  lift: {
    height: 300,
    desc: 'On the left a disc turned by the angle θ. On the right the unit quaternion cos(θ/2) + sin(θ/2) n on a circle.',
    draw(fig) {
      const P = fig.plane(145, 115, 73, 1.5, 1.5, true), Q = fig.plane(435, 115, 73, 1.5, 1.5, true), ti = fig.control('li-t', 2), to = fig.control('li-t-v'), d = () => +ti.value * 45, t = () => d() * deg, change = () => { goals.update(); draw(); }; ti.addEventListener('input', change); const turned = () => d() % 360 !== 0, moved = () => d() % 720 !== 0;
      function draw() {
        fig.clear(); to.textContent = `θ = ${d()}°`; for (const [K, a, c] of /** @type {[any, number, string][]} */ ([[P, t(), 'yellow'], [Q, t() / 2, 'blue']])) { panel(K, 1.5, 1.5); K.path(circle([0, 0], 1), { stroke: 'var(--mute)', 'stroke-width': 1.5 }); if (a) K.path(Array.from({ length: 121 }, (_, i) => pol(0.35 + (0.25 * i * a) / (120 * 4 * Math.PI), (i * a) / 120)), { stroke: paint(c), 'stroke-width': 1.5 }); arrow(K, [0, 0], pol(1, a), paint(c), undefined, 3.5); }
        Q.text([1, 0], '1', TICK, 13, 5); Q.text([-1, 0], '−1', TICK, -14, 5); Q.text([0, 1], 'n', TICK, 0, -8); Q.text([0, -1], '−n', TICK, 0, 18); fig.write(290, 256, turned() ? 'the disc is not in its first position' : 'the disc is in its first position', { ...THICK, ...mid(turned() ? 'yellow' : 'green') });
        const c = Math.cos(t() / 2), s = Math.sin(t() / 2), w = Math.abs(s) < 1e-9 ? num(c) : `${Math.abs(c) < 1e-9 ? '' : num(c) + (s < 0 ? ' − ' : ' + ')}${Math.abs(c) < 1e-9 && s < 0 ? '−' : ''}${Math.abs(Math.abs(s) - 1) < 1e-9 ? '' : num(Math.abs(s)) + ' '}n`; fig.write(290, 284, `q = ${w}`, { ...THICK, ...mid(moved() ? 'blue' : 'green') });
      }
      const setup = () => { ti.value = 2; }, now = () => `the disc is ${turned() ? 'not ' : ''}in its first position, and $q${moved() ? '\\ne' : '='}1$.`;
      const goals = fig.goals({
        state: () => d(),
        targets: [
          { goal: 'Bring the disc back to its first position, but not $q$ to $1$.', setup, check: () => (!turned() && moved()) || now(), hint: '$q$ goes only half as fast.', why: 'After $360^\\circ$ the rotation is the identity, but $q=-1$. Both $1$ and $-1$ belong to the identity.' },
          { goal: 'Turn the disc, and bring both back to the start.', setup, check: () => (d() > 0 && !moved()) || (d() ? now() : 'the disc has not turned.'), hint: 'After one full turn, $q=-1$.', why: 'After $720^\\circ$ also $q=1$. So the path of one full turn does not lift to a closed path, but the path of two full turns does.' },
          { goal: 'Bring $q$ to $1$ while the disc is not in its first position.', setup, impossible: true, check: () => now(), why: '$q$ determines the rotation: it is $v\\mapsto qvq^{-1}$. If $q=1$, this is the identity.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Killing form of sl₂(R) on a plane, and conjugation.
  cone: {
    height: 300,
    desc: 'The matrices (0 b; c 0) as points of a plane with b = u + v, c = u − v. On the pink lines the Killing form is 0. A point X can be moved, and the figure shows its conjugate.',
    draw(fig) {
      const N = 4.3, P = fig.plane(145, 140, 30, N), qi = fig.control('cn-q', 1), qo = fig.control('cn-q-v'), q = () => 2 ** (+qi.value / 2); /** @type {Pt} */ let z = [1.5, 0.5]; const change = () => { goals.update(); draw(); }, B = (/** @type {Pt} */ [u, v]) => 8 * (u * u - v * v), Y = () => conjugated(z, q()); qi.addEventListener('input', change); const sign = (/** @type {number} */ x) => (Math.abs(x) < 1e-9 ? 0 : Math.sign(x)), color = () => ['pink', 'mute', 'green'][sign(B(z)) + 1];
      function draw() {
        fig.clear(); qo.textContent = 'r^2 = '.replace('^2', '²') + num(q()); P.path([[-N, -N], [N, N]], { stroke: paint('pink'), 'stroke-width': 2 }); P.path([[-N, N], [N, -N]], { stroke: paint('pink'), 'stroke-width': 2 }); const k = z[0] ** 2 - z[1] ** 2, m = Math.sqrt(Math.max(0, N * N - Math.abs(k)));
        if (k) P.path(Array.from({ length: 81 }, (_, i) => { const w = -m + (2 * m * i) / 80, o = Math.sqrt(Math.abs(k) + w * w); return /** @type {Pt} */ (k > 0 ? [Math.sign(z[0]) * o, w] : [w, Math.sign(z[1]) * o]); }), { stroke: paint('mute'), 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        P.dot(Y(), 7, paint('blue')); P.drag('x', 'the matrix X', z, { ok: (w) => Math.abs(w[0]) <= 1.5 && Math.abs(w[1]) <= 1.5, step: 0.5, say: (w) => `u = ${num(w[0])}, v = ${num(w[1])}` }, (w) => { z = w; change(); });
        const l = lines(fig, 310), M = (/** @type {Pt} */ [u, v]) => `(0, ${num(u + v)}; ${num(u - v)}, 0)`; l(44, `X = ${M(z)}`, bold('yellow')); l(74, `gXg^{-1} = ${M(Y())}`, bold('blue')); l(114, `B(X, X) = ${num(B(z))}`, BOLD); l(144, `B(gXg^{-1}, gXg^{-1}) = ${num(B(Y()))}`, BOLD); l(184, 'pink lines: B = 0', ink('pink'));
      }
      const now = () => `$B(X,X)=${num(B(z)).replace('−', '-')}$, and for $gXg^{-1}$ it is $${num(B(Y())).replace('−', '-')}$.`;
      const goals = fig.goals({
        state: () => [z, q()],
        targets: [
          { goal: 'Find an $X$ with $B(X,X)\\lt0$.', setup: () => { z = [1.5, 0.5]; qi.value = 1; }, check: () => B(z) < 0 || now(), hint: 'Cross a pink line.', why: 'Here $bc\\lt0$, so $X^2$ is a negative multiple of $I$, and the matrices $e^{tX}$ form a compact group.' },
          { goal: 'Find an $X\\ne0$ with $B(X,X)=0$, and move it to a different $gXg^{-1}$.', setup: () => { z = [1.5, 0.5]; qi.value = 0; }, check: () => (B(z) === 0 && !!abs(z) && q() !== 1) || (!abs(z) ? '$X=0$.' : B(z) ? now() : '$gXg^{-1}$ is equal to $X$.'), hint: 'On a pink line $b$ or $c$ is $0$.', why: 'Then $X^2=0$. Conjugation moves $X$ along the pink line, but never to $0$.' },
          { goal: 'Start with $B(X,X)\\gt0$ and use $r$ to make $B(gXg^{-1},gXg^{-1})\\lt0$.', setup: () => { z = [1.5, 0.5]; qi.value = 1; }, impossible: true, check: () => now(), why: '$b$ is multiplied by $r^2$, and $c$ is divided by $r^2$. So $bc$ stays the same, and $B(X,X)=8bc$ too. Conjugation never changes the Killing form.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two vectors and all their reflections.
  roots: {
    height: 300,
    desc: 'All vectors that come from two vectors α and β by reflections in the vectors themselves, and the two numbers of the pair α, β.',
    draw(fig) {
      const P = fig.plane(145, 140, 64, 2.08, 2.08, true); let a = 90, r = 1; const change = () => { goals.update(); draw(); }, b1 = fig.choice('ro-a', () => a, (/** @type {string} */ v) => { a = +v; change(); }), b2 = fig.choice('ro-r', () => r, (/** @type {string} */ v) => { r = +v; change(); }), L = () => Math.sqrt(r), S = () => closure([1, 0], pol(L(), a * deg)), n1 = () => 2 * L() * Math.cos(a * deg), n2 = () => (2 * Math.cos(a * deg)) / L(), whole = (/** @type {number} */ x) => Math.abs(x - Math.round(x)) < 1e-9, good = () => whole(n1()) && whole(n2());
      function draw() {
        b1(); b2(); fig.clear(); panel(P, 2.08, 2.08); const s = S(); s.forEach((z, i) => { if (i > 1) arrow(P, [0, 0], z, paint('blue'), undefined, 2); }); s.slice(0, 2).forEach((z, i) => { arrow(P, [0, 0], z, paint(i ? 'green' : 'yellow'), undefined, 3.5); const t = clearSpot(z, s); P.text(t, 'αβ'[i], { ...THICK, ...mid(i ? 'green' : 'yellow') }, 0, 5); });
        const l = lines(fig, 310), one = (/** @type {number} */ x) => num(x, 3); l(48, `${s.length} vectors`, BOLD); l(88, `2(α·β)/(α·α) = ${one(n1())}`, bold(whole(n1()) ? 'green' : 'pink')); l(118, `2(α·β)/(β·β) = ${one(n2())}`, bold(whole(n2()) ? 'green' : 'pink')); l(158, good() ? 'both are whole numbers' : 'not both are whole numbers', bold(good() ? 'green' : 'pink')); l(188, good() ? 'this is a root system' : 'this is not a root system', BOLD);
      }
      const setup = (/** @type {number} */ x) => () => { a = x; r = 1; }, now = () => `there are $${S().length}$ vectors, and ${good() ? 'both numbers are whole' : 'not both numbers are whole'}.`;
      const goals = fig.goals({
        state: () => [a, r],
        targets: [
          { goal: 'Find a root system with $8$ vectors.', setup: setup(90), check: () => (good() && S().length === 8) || now(), hint: 'If one vector is $\\sqrt2$ times as long, which cosine makes both numbers whole?', why: 'The angle is $135^\\circ$, and the lengths have the ratio $\\sqrt2$. The numbers are $-2$ and $-1$. This is the system $B_2$ of $\\mathfrak{so}(5)$.' },
          { goal: 'Find a root system with $12$ vectors.', setup: setup(90), check: () => (good() && S().length === 12) || now(), hint: 'The two numbers multiply to $4\\cos^2$ of the angle.', why: 'The angle is $150^\\circ$, and the lengths have the ratio $\\sqrt3$. This is $G_2$. The Lie algebra has the dimension $2+12=14$.' },
          { goal: 'Find a root system with $10$ vectors.', setup: setup(144), impossible: true, check: () => now(), why: 'For $144^\\circ$ and equal lengths the ten vectors go to each other under the reflections. But the product of the two numbers is $4\\cos^2144^\\circ\\approx2.618$, and this is not a whole number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
