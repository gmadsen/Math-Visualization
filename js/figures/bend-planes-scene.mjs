// ABOUTME: The figures of the page on differential geometry: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/bend-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.


/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** @typedef {[number, number, number]} P3 */
const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const RAD = Math.PI / 180, clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
/** Place, first and second derivative of the curves: a circle, an ellipse, a wave. @param {string} k @param {number} t @returns {Pt[]} */
export const curve = (k, t) => (k === 'w' ? [[t, 1.3 * Math.sin(t)], [1, 1.3 * Math.cos(t)], [0, -1.3 * Math.sin(t)]] : ((a, b) => /** @type {Pt[]} */ ([[a * Math.cos(t), b * Math.sin(t)], [-a * Math.sin(t), b * Math.cos(t)], [-a * Math.cos(t), -b * Math.sin(t)]]))(k === 'c' ? 2 : 3, k === 'c' ? 2 : 1.8));
/** The curvature of a plane curve with its sign. @param {Pt[]} c */
export const bend = ([, d, e]) => (d[0] * e[1] - d[1] * e[0]) / Math.hypot(d[0], d[1]) ** 3;
/** A closed curve: a snail 2 + a cos t, or a figure eight. @param {string} k @param {number} a @param {number} t @returns {Pt} */
export const closed = (k, a, t) => (k === 'e' ? [2.4 * Math.sin(t), 2.4 * Math.sin(t) * Math.cos(t)] : [(2 + a * Math.cos(t)) * Math.cos(t), (2 + a * Math.cos(t)) * Math.sin(t)]);
/** The angle by which the direction of a closed curve has turned after a part of the way, in degrees. @param {string} k @param {number} a @param {number} end */
export function turned(k, a, end) {
  const n = 720, dir = (/** @type {number} */ i) => { const t = (end * i) / n, h = 1e-4, p = closed(k, a, t - h), q = closed(k, a, t + h); return Math.atan2(q[1] - p[1], q[0] - p[0]); };
  let sum = 0, last = dir(0); for (const i of range(1, n)) { const d = dir(i); sum += Math.atan2(Math.sin(d - last), Math.cos(d - last)); last = d; } return sum / RAD;
}
/** A point of a surface with its two coordinate vectors: a sphere with length and width, a ring, a saddle. @param {string} k @param {number} u @param {number} v @returns {P3[]} */
export function patch(k, u, v) {
  const [c, s, C, S] = [Math.cos(u), Math.sin(u), Math.cos(v), Math.sin(v)];
  if (k === 's') return [[C * c, C * s, S], [-C * s, C * c, 0], [-S * c, -S * s, C]];
  if (k === 't') { const r = 1 + 0.42 * C; return [[r * c, r * s, 0.42 * S], [-r * s, r * c, 0], [-0.42 * S * c, -0.42 * S * s, 0.42 * C]]; }
  return [[u, v, (u * u - v * v) / 2], [1, 0, u], [0, 1, -v]];
}
/** @param {P3} a @param {P3} b @returns {P3} */
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (/** @type {P3} */ a, /** @type {P3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (/** @type {P3} */ a) => Math.sqrt(dot(a, a));
/** A place on the unit sphere from its length and width in degrees. @param {Pt} z @returns {P3} */
export const globe = ([l, w]) => [Math.cos(w * RAD) * Math.cos(l * RAD), Math.cos(w * RAD) * Math.sin(l * RAD), Math.sin(w * RAD)];
/** The angle between two places of the unit sphere, in degrees. @param {P3} a @param {P3} b */
export const apart = (a, b) => Math.atan2(len(cross(a, b)), dot(a, b)) / RAD;
/** The length of a straight path in the map of the sphere, in degrees. @param {Pt} a @param {Pt} b */
export const mapped = (a, b) => { const n = 400; let s = 0; for (const i of range(0, n - 1)) { const w = a[1] + ((b[1] - a[1]) * (i + 0.5)) / n; s += Math.hypot((b[0] - a[0]) * Math.cos(w * RAD), b[1] - a[1]) / n; } return s; };
/** Euler's formula: the curvature of a surface in the direction with the angle t, in degrees. @param {number} p @param {number} q @param {number} t */
export const normal = (p, q, t) => p * Math.cos(t * RAD) ** 2 + q * Math.sin(t * RAD) ** 2;
/** A point of a sheet of paper that is bent to a part of a tube with the curvature c. @param {number} c @param {Pt} z @returns {P3} */
export const paper = (c, [s, y]) => (c ? [Math.sin(c * s) / c, y, (1 - Math.cos(c * s)) / c] : [s, y, 0]);
/** Whether a great circle of n steps of 30° ends where it began. @param {number} n */
export const complete = (n) => n > 0 && n % 12 === 0;
/** Where its end lies. @param {number} n */
export const around = (n) => (complete(n) ? 'back at the start' : n % 12 === 6 ? 'at the opposite point' : n % 12 < 6 ? 'before the opposite point' : 'past the opposite point');
/** A geodesic on a sphere or on a ring, from the outer equator, as pairs of angles. @param {string} k @param {number} angle @param {number} length @returns {Pt[]} */
export function geodesic(k, angle, length) {
  const n = Math.max(2, Math.round(length * 40)), h = length / n, R = k === 's' ? 0 : 1, r = k === 's' ? 1 : 0.45; let x = [0, 0, Math.cos(angle) / (R + r), Math.sin(angle) / r]; const out = /** @type {Pt[]} */ ([[0, 0]]);
  if (k === 's') return range(0, n).map((i) => { const t = i * h, p = /** @type {P3} */ ([Math.cos(t), Math.sin(t) * Math.cos(angle), Math.sin(t) * Math.sin(angle)]); return [Math.atan2(p[1], p[0]), Math.asin(clamp(p[2], -1, 1))]; });
  const f = (/** @type {number[]} */ y) => { const w = R + r * Math.cos(y[1]); return [y[2], y[3], (2 * r * Math.sin(y[1]) * y[2] * y[3]) / w, (-w * Math.sin(y[1]) * y[2] ** 2) / r]; }, add = (/** @type {number[]} */ y, /** @type {number[]} */ d, /** @type {number} */ e) => y.map((v, i) => v + e * d[i]);
  for (let i = 0; i < n; i++) { const a = f(x), b = f(add(x, a, h / 2)), c = f(add(x, b, h / 2)), d = f(add(x, c, h)); x = x.map((v, j) => v + (h * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6); out.push([x[0], x[1]]); }
  return out;
}
/** The three angles of a triangle on the unit sphere, in degrees. @param {P3[]} t */
export const angles = (t) => [0, 1, 2].map((i) => { const a = t[i], u = cross(a, t[(i + 1) % 3]), v = cross(a, t[(i + 2) % 3]); return Math.atan2(len(cross(u, v)), dot(u, v)) / RAD; });
/** The area of a triangle on the unit sphere, in degrees: the angle that has the same size as the area. @param {P3[]} t */
export const area = ([a, b, c]) => (2 * Math.atan2(Math.abs(dot(a, cross(b, c))), 1 + dot(a, b) + dot(b, c) + dot(c, a))) / RAD;
/** The total curvature at the two tips and at the edges of a turned body whose outline consists of straight pieces, in degrees. @param {number[]} r @param {number} step */
export const share = (r, step) => { const all = [0, ...r, 0], d = range(0, all.length - 2).map((i) => (all[i + 1] - all[i]) / Math.hypot(step, all[i + 1] - all[i])); return [1, ...d].map((x, i) => 360 * (x - (i < d.length ? d[i] : -1))); };
/** The distance in the half plane, where a small length is divided by the height. @param {Pt} p @param {Pt} q */
export const halfway = (p, q) => 2 * Math.asinh(Math.hypot(p[0] - q[0], p[1] - q[1]) / (2 * Math.sqrt(p[1] * q[1])));
/** The length of the straight path in the half plane. @param {Pt} p @param {Pt} q */
export const direct = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) * (Math.abs(p[1] - q[1]) < 1e-9 ? 1 / p[1] : Math.log(q[1] / p[1]) / (q[1] - p[1]));

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: r > 20 ? 72 : 28 }, (_, i, n = r > 20 ? 36 : 14) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / n), z[1] + r * Math.sin((Math.PI * i) / n)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
/** The parts of a path that lie in the frame. @param {any} P @param {Pt[]} z @param {any} style */
const cut = (P, z, style) => { let run = /** @type {Pt[]} */ ([]); for (const q of [...z, /** @type {Pt} */ ([999, 0])]) if (Math.abs(q[0]) < 140 && Math.abs(q[1]) < 124) run.push(q); else { if (run.length > 1) P.path(run, { fill: 'none', ...style }); run = []; } };
const EYE = /** @type {P3} */ ([Math.cos(0.5) * Math.cos(0.45), Math.sin(0.5) * Math.cos(0.45), Math.sin(0.45)]);
/** A point in space as it is seen from the side. @param {P3} p @param {number} s @returns {Pt} */
const see = (p, s) => [s * (-p[0] * Math.sin(0.5) + p[1] * Math.cos(0.5)), s * (p[2] * Math.cos(0.45) - (p[0] * Math.cos(0.5) + p[1] * Math.sin(0.5)) * Math.sin(0.45))];
/** A line on a surface: strong on the side that we see and faint behind. @param {any} P @param {{ p: P3, on: boolean }[]} z @param {number} s @param {string} color @param {number} w */
const over = (P, z, s, color, w) => { let run = /** @type {Pt[]} */ ([]), on = z[0].on; const flush = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: on ? paint(color) : `color-mix(in srgb, ${paint(color)} 38%, var(--inset))`, 'stroke-width': on ? w : w * 0.7 }); }; for (const q of z) { run.push(see(q.p, s)); if (q.on !== on) { flush(); run = [see(q.p, s)]; on = q.on; } } flush(); };
const flat3 = (/** @type {P3} */ p, /** @type {P3} */ v, /** @type {number} */ t) => /** @type {P3} */ (p.map((x, i) => x + t * v[i]));

export const FIGURES = {
  // The circle that fits best.
  curve: {
    height: 300, last: 250,
    desc: 'A plane curve with a point on it, the tangent line, and the circle that fits the curve best at this point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'gu-t', 4, () => change()), U = 36; let k = 'e'; const change = () => { goals.update(); draw(); }, show = fig.choice('gu-c', () => k, (/** @type {string} */ v) => { k = v; change(); }), at = (/** @type {number} */ i) => (k === 'w' ? 0.3 * i : (Math.PI * i) / 12), K = () => bend(curve(k, at(T.v))), px = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * z[0], U * z[1]]);
      function draw() {
        show(); T.show(''); const c = curve(k, at(T.v)), kappa = K(), p = px(c[0]), l0 = Math.hypot(c[1][0], c[1][1]), t = [c[1][0] / l0, c[1][1] / l0]; fig.clear(); frame(P, 142, 126); P.path(range(-96, 96).map((i) => px(curve(k, at(i / 8))[0])), { stroke: paint('blue'), 'stroke-width': 2.4, fill: 'none' });
        cut(P, range(-90, 90).map((i) => /** @type {Pt} */ ([p[0] + 1.2 * i * t[0], p[1] + 1.2 * i * t[1]])), { stroke: paint('mute'), 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }); if (Math.abs(kappa) > 0.01) { const r = U / kappa, m = [p[0] - r * t[1], p[1] + r * t[0]]; cut(P, range(0, 400).map((i) => /** @type {Pt} */ ([m[0] + r * Math.cos((Math.PI * i) / 200), m[1] + r * Math.sin((Math.PI * i) / 200)])), { stroke: paint('yellow'), 'stroke-width': 1.8 }); } P.dot(p, 6, paint('ink'));
        const l = lines(fig, 312); l(48, `curvature κ = ${dec(kappa)}`, BOLD); l(84, Math.abs(kappa) > 0.01 ? `radius 1/|κ| = ${dec(1 / Math.abs(kappa))}` : 'no circle: the line fits', bold('yellow')); l(120, Math.abs(kappa) < 0.01 ? 'the curve does not bend' : kappa > 0 ? 'the curve bends to the left' : 'the curve bends to the right');
      }
      const start = () => { k = 'e'; T.v = 4; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), T.v],
        targets: [
          { goal: 'Find the points of the ellipse with the largest curvature.', setup: start, check: () => (k !== 'e' ? 'take the ellipse.' : T.v % 12 === 0 || `here the curvature is $${dec(K())}$.`), hint: 'Where is the fitting circle smallest?', why: 'At the two ends of the long axis the direction changes fastest. The circle there has the radius $\\frac{b^2}a=\\frac{1.8^2}3=1.08$.' },
          { goal: 'Find a curve and a point with the curvature $0$.', setup: start, check: () => (Math.abs(K()) < 0.01 || `here the curvature is $${dec(K())}$.`), hint: 'Look for a place where the curve changes the side to which it bends.', why: 'At this point the wave changes from a left bend to a right bend. The tangent line fits better than any circle.' },
          { goal: 'Find a point of the ellipse where the curve bends to the right.', setup: start, impossible: true, check: () => (k !== 'e' ? 'take the ellipse.' : 'here it bends to the left.'), why: 'We go around the ellipse against the clock, and it is convex. So the direction always turns to the left.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The total turn of a closed curve.
  turn: {
    height: 300, last: 250,
    desc: 'A closed curve with a point that runs along it, and a dial that shows how far its direction has turned.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'gu-a', 1, () => change()), S = slider(fig, 'gu-s', 6, () => change()); let k = 'l'; const change = () => { goals.update(); draw(); }, show = fig.choice('gu-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), a = () => 0.75 * A.v, end = () => (Math.PI * S.v) / 12, W = () => turned(k, a(), end()), px = (/** @type {number} */ t) => { const z = closed(k, a(), t); return /** @type {Pt} */ (k === 'e' ? [27 * z[0] - 52, 27 * z[1]] : [25 * (z[0] - 0.55 * a()) - 52, 25 * z[1]]); };
      function draw() {
        show(); A.show(k === 'e' ? 'not used' : dec(a())); S.show(S.v === 24 ? 'all the way' : `${dec((100 * S.v) / 24, 0)} %`); const w = W(), e = end(); fig.clear(); frame(P, 142, 126); P.path(range(0, 240).map((i) => px((Math.PI * i) / 120)), { stroke: paint('mute'), 'stroke-width': 1.6, fill: 'none' }); if (S.v) P.path(range(0, 240).map((i) => px((e * i) / 240)), { stroke: paint('blue'), 'stroke-width': 3, fill: 'none' });
        const p = px(e), q = px(e + 1e-3), d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], first = px(1e-3), z0 = px(0), base = Math.atan2(first[1] - z0[1], first[0] - z0[0]); go(P, p, [p[0] + 30 * u[0], p[1] + 30 * u[1]], 0, 'yellow', 2.6); P.dot(p, 5, paint('ink'));
        const m = /** @type {Pt} */ ([98, 66]); ring(P, m, 34, { stroke: paint('line'), fill: 'none' }); if (Math.abs(w) > 1) P.path(range(0, 120).map((i) => { const x = base + (w * RAD * i) / 120, r = 12 + (Math.abs(w) * i) / 5400; return /** @type {Pt} */ ([m[0] + r * Math.cos(x), m[1] + r * Math.sin(x)]); }), { stroke: paint(w > 0 ? 'green' : 'pink'), 'stroke-width': 2.4, fill: 'none' }); go(P, m, [m[0] + 34 * u[0], m[1] + 34 * u[1]], 0, 'yellow', 2.4); P.text([98, 18], 'direction', { ...SMALL, 'font-size': 13 }, 0, 4);
        const l = lines(fig, 312); l(48, `turned by ${dec(w, 0)}°`, BOLD); l(84, S.v === 24 ? `the whole way: ${dec(w / 360, 0)} ${Math.round(w / 360) === 1 ? 'turn' : 'turns'}` : 'not yet the whole way', bold(S.v === 24 ? 'green' : 'ink')); l(120, 'left turns count as +,'); l(144, 'right turns as −');
      }
      const start = () => { k = 'l'; A.v = 1; S.v = 6; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), A.v, S.v],
        targets: [
          { goal: 'Find a closed curve whose direction makes two whole turns.', setup: start, check: () => (S.v < 24 ? 'go all the way.' : Math.abs(W() - 720) < 1 || `the direction has turned by $${dec(W(), 0)}$ degrees.`), hint: 'Make the curve form a small loop inside.', why: 'With the inner loop the curve crosses itself once. The loop adds a whole turn.' },
          { goal: 'Find a closed curve whose direction turns by $0$ in total.', setup: start, check: () => (S.v < 24 ? 'go all the way.' : Math.abs(W()) < 1 || `the direction has turned by $${dec(W(), 0)}$ degrees.`), why: 'One half of the eight turns to the left and the other half to the right. The two parts cancel.' },
          { goal: 'Go all the way around a closed curve such that the total turn is not a whole number of turns.', setup: start, impossible: true, check: () => (S.v < 24 ? 'go all the way.' : 'the total turn is a whole number of turns.'), why: 'At the end the direction is the same as at the beginning. So the total turn is a multiple of $360$ degrees.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A point, two arrows and a tangent plane.
  patch: {
    height: 300, last: 250,
    desc: 'A surface in space with a net of lines, a point on it, two arrows along the net and the tangent plane.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'gu-u', 1, () => change()), B = slider(fig, 'gu-v', 2, () => change()); let k = 's'; const change = () => { goals.update(); draw(); }, show = fig.choice('gu-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), SIZE = /** @type {Record<string, number>} */ ({ s: 92, t: 78, g: 66 }), uv = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ (k === 's' ? [i * 30 * RAD, j * 15 * RAD] : k === 't' ? [i * 30 * RAD, j * 30 * RAD] : [i / 6, j / 6]), at = () => patch(k, ...uv(A.v, B.v)), N = () => cross(at()[1], at()[2]), broken = () => len(N()) < 1e-6;
      function draw() {
        show(); A.show(''); B.show(''); const s = SIZE[k], [p, a, b] = at(); fig.clear(); frame(P, 142, 126); const net = (/** @type {number} */ i, /** @type {number} */ j) => { const [q, x, y] = patch(k, ...uv(i, j)); return { p: q, on: k === 'g' || dot(cross(x, y), EYE) >= -1e-9 }; };
        for (const i of range(-6, k === 'g' ? 6 : 5)) if (k !== 's' || true) over(P, range(-24, 24).map((j) => net(i, j / 4)), s, 'line', 1.3); for (const j of range(k === 't' ? -5 : -6, 6)) over(P, range(-48, 48).map((i) => net(i / 8, j)), s, 'line', 1.3);
        const z = see(p, s), scale = k === 'g' ? 0.5 : 0.55, la = len(a), lb = len(b); if (!broken()) { const f = scale / Math.max(la, 0.4), g = scale / Math.max(lb, 0.4); P.path([[f, g], [-f, g], [-f, -g], [f, -g]].map(([x, y]) => see(flat3(flat3(p, a, x), b, y), s)), { close: 1, fill: wash('green', 26), stroke: paint('green'), 'stroke-width': 1.4 }); }
        if (la > 1e-6) go(P, z, see(flat3(p, a, scale / Math.max(la, 0.4)), s), 0, 'yellow', 2.6); if (lb > 1e-6) go(P, z, see(flat3(p, b, scale / Math.max(lb, 0.4)), s), 0, 'blue', 2.6); P.dot(z, 5, paint('ink'));
        const l = lines(fig, 312), v = (/** @type {P3} */ x) => `(${x.map((c) => dec(c, 2)).join(', ')})`; l(48, `p = ${v(p)}`); l(84, `x_u = ${v(a)}`, bold('yellow')); l(108, `x_v = ${v(b)}`, bold('blue')); l(144, broken() ? 'the arrows span no plane' : 'the arrows span a plane', bold(broken() ? 'pink' : 'green'));
      }
      const start = () => { k = 's'; A.v = 1; B.v = 2; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), A.v, B.v],
        targets: [
          { goal: 'Find a point of the ring with a horizontal tangent plane.', setup: start, check: () => (k !== 't' ? 'take the ring.' : Math.hypot(N()[0], N()[1]) < 1e-6 || 'the plane is not horizontal.'), hint: 'Both arrows must be horizontal.', why: 'The highest points of the ring form a whole circle, and so do the lowest ones. The tangent plane touches the ring along this circle.' },
          { goal: 'Find a point of the sphere at which the two arrows span no plane.', setup: start, check: () => (k !== 's' ? 'take the sphere.' : broken() || 'the arrows span a plane.'), hint: 'Where do all the lines of the net meet?', why: 'At a pole the longitude can be anything, so $x_u=0$. The sphere has a tangent plane there, but these coordinates can\'t show it. We need other coordinates near the poles.' },
          { goal: 'Find a point of the ring at which the two arrows span no plane.', setup: start, impossible: true, check: () => (k !== 't' ? 'take the ring.' : 'the arrows span a plane.'), why: 'The two arrows are always perpendicular, and none of them is $0$. So these coordinates work at every point of the ring.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The map and the true lengths.
  chart: {
    height: 300, last: 250,
    desc: 'A map of half of the globe with two places. A straight path in the map and the shortest path on the sphere join them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = 1.25; let z = /** @type {Pt[]} */ ([[-60, 45], [60, 45]]); const change = () => { goals.update(); draw(); }, keep = (/** @type {Pt} */ q) => /** @type {Pt} */ ([clamp(15 * Math.round(q[0] / 15) || 0, -90, 90), clamp(15 * Math.round(q[1] / 15) || 0, -75, 75)]), same = () => z[0][0] === z[1][0] && z[0][1] === z[1][1], short = () => apart(globe(z[0]), globe(z[1])), long = () => mapped(z[0], z[1]);
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const i of range(-6, 6)) { P.path([[15 * S * i, -90 * S], [15 * S * i, 90 * S]], { stroke: paint('line'), 'stroke-width': i ? 1 : 1.8 }); P.path([[-90 * S, 15 * S * i], [90 * S, 15 * S * i]], { stroke: paint('line'), 'stroke-width': i ? 1 : 1.8 }); }
        const [a, b] = z.map(globe), w = short() * RAD; P.path(z.map((q) => /** @type {Pt} */ ([S * q[0], S * q[1]])), { stroke: paint('blue'), 'stroke-width': 2.4 }); if (w > 1e-6) P.path(range(0, 120).map((i) => { const t = i / 120, f = w > Math.PI - 1e-6 ? [Math.cos(t * w), 0] : [Math.sin((1 - t) * w) / Math.sin(w), Math.sin(t * w) / Math.sin(w)], q = /** @type {P3} */ ([0, 1, 2].map((j) => (w > Math.PI - 1e-6 ? f[0] * a[j] + Math.sin(t * w) * (j === 0 ? 1 : 0) : f[0] * a[j] + f[1] * b[j]))); return /** @type {Pt} */ ([(S * Math.atan2(q[1], q[0])) / RAD, (S * Math.asin(clamp(q[2], -1, 1))) / RAD]); }), { stroke: paint('yellow'), 'stroke-width': 2.4, fill: 'none' });
        z.forEach((q, i) => P.drag(`z${i}`, `the place ${'AB'[i]}`, [S * q[0], S * q[1]], { step: 15 * S, r: 7, color: paint(i ? 'violet' : 'green'), ok: () => true, by: (/** @type {Pt} */ d) => { const c = keep([q[0] + 15 * Math.sign(d[0]), q[1] + 15 * Math.sign(d[1])]); return /** @type {Pt} */ ([S * c[0], S * c[1]]); }, say: () => `longitude ${neg(q[0])}, latitude ${neg(q[1])}` }, (/** @type {Pt} */ w) => { const c = keep([w[0] / S, w[1] / S]); if (c[0] === z[i][0] && c[1] === z[i][1]) return; z[i] = c; change(); }));
        const l = lines(fig, 312); l(48, `straight in the map: ${dec(long(), 1)}°`, bold('blue')); l(72, `shortest path: ${dec(short(), 1)}°`, bold('yellow')); l(108, same() ? 'one place only' : `quotient: ${dec(long() / short(), 2)}`, BOLD); l(144, '1° is about 111 km');
      }
      const start = () => { z = [[-60, 45], [60, 45]]; };
      const goals = fig.goals({
        state: () => z.flat(),
        targets: [
          { goal: 'Find two places for which the straight path in the map is at least $1.4$ times as long as the shortest path.', setup: start, check: () => (same() ? 'take two different places.' : long() / short() >= 1.4 || `the quotient is $${dec(long() / short(), 2)}$.`), hint: 'Go far to the north or to the south.', why: 'Near the poles the map stretches everything in the east-west direction. The shortest path goes over the region close to the pole.' },
          { goal: 'Find two different places for which both paths have the same length.', setup: start, check: () => (same() ? 'take two different places.' : long() - short() < 1e-3 || `the quotient is $${dec(long() / short(), 2)}$.`), why: 'The lines from north to south and the equator are parts of great circles. Only there the straight path in the map is a shortest one.' },
          { goal: 'Find two places for which the yellow path is longer than the blue one.', setup: start, impossible: true, check: () => (same() ? 'take two different places.' : 'the yellow path is not longer.'), why: 'The yellow path is a part of a great circle with at most half of its length. No path on the sphere between its ends is shorter.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Curvature depends on the direction.
  normal: {
    height: 300, last: 250,
    desc: 'On the left a disk that shows in which directions a surface bends up or down. On the right the curve that we get by cutting the surface in the chosen direction.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'gu-p', 2, () => change()), B = slider(fig, 'gu-q', 1, () => change()), T = slider(fig, 'gu-w', 2, () => change()), change = () => { goals.update(); draw(); }, K = () => A.v * B.v, kn = () => normal(A.v, B.v, 15 * T.v);
      function draw() {
        A.show(neg(A.v)); B.show(neg(B.v)); T.show(`${15 * T.v}°`); const v = kn(), m = /** @type {Pt} */ ([-72, 4]), t = 15 * T.v * RAD, HUE = (/** @type {number} */ x) => (Math.abs(x) < 1e-9 ? 'mute' : x > 0 ? 'green' : 'pink'); fig.clear(); frame(P, 142, 126); for (const i of range(0, 71)) { const x = normal(A.v, B.v, 5 * i + 2.5); P.path([m, [m[0] + 52 * Math.cos(5 * i * RAD), m[1] + 52 * Math.sin(5 * i * RAD)], [m[0] + 52 * Math.cos((5 * i + 5) * RAD), m[1] + 52 * Math.sin((5 * i + 5) * RAD)]], { close: 1, fill: wash(HUE(x), 10 + 15 * Math.abs(x)), stroke: 'none' }); }
        ring(P, m, 52, { stroke: paint('line'), fill: 'none' }); P.path([[m[0] - 52 * Math.cos(t), m[1] - 52 * Math.sin(t)], [m[0] + 52 * Math.cos(t), m[1] + 52 * Math.sin(t)]], { stroke: paint('yellow'), 'stroke-width': 2.8 }); P.text([-72, 76], 'from above', { ...SMALL, 'font-size': 13 }, 0, 4); P.text([66, 76], 'the cut', { ...SMALL, 'font-size': 13 }, 0, 4);
        P.path([[16, 4], [116, 4]], { stroke: paint('line'), 'stroke-width': 1.6 }); P.path(range(-24, 24).map((i) => /** @type {Pt} */ ([66 + 2 * i, 4 + 24 * v * (i / 24) ** 2 * 0.9])), { stroke: paint('yellow'), 'stroke-width': 2.8, fill: 'none' }); P.dot([66, 4], 4.5, paint('ink'));
        const l = lines(fig, 312); l(48, `in this direction: ${dec(v)}`, bold('yellow')); l(84, `κ₁ = ${neg(A.v)},  κ₂ = ${neg(B.v)}`); l(108, `K = κ₁ · κ₂ = ${neg(K())}`, BOLD); l(144, K() > 0 ? 'all cuts bend to one side' : K() < 0 ? 'a saddle: up and down' : A.v || B.v ? 'one direction does not bend' : 'no direction bends', bold(K() > 0 ? 'green' : K() < 0 ? 'pink' : 'ink'));
      }
      const start = () => { A.v = 2; B.v = 1; T.v = 2; };
      const goals = fig.goals({
        state: () => [A.v, B.v, T.v],
        targets: [
          { goal: 'Make a saddle, and find a direction in which the cut does not bend.', setup: start, check: () => (K() >= 0 ? 'here $K$ is not negative.' : Math.abs(kn()) < 1e-9 || `in this direction the curvature is $${dec(kn())}$.`), hint: 'Take $\\kappa_1=1$ and $\\kappa_2=-1$ first.', why: 'On a saddle some cuts bend up and some bend down. In between there are two directions with the curvature $0$.' },
          { goal: 'Make $K=0$, but with a cut in the chosen direction that bends.', setup: start, check: () => (K() !== 0 ? 'here $K$ is not $0$.' : Math.abs(kn()) > 1e-9 || 'the cut does not bend.'), why: 'This is the surface of a tube: straight in one direction and round in the other ones.' },
          { goal: 'Make $K\\gt0$, and find a direction in which the cut does not bend.', setup: start, impossible: true, check: () => (K() <= 0 ? 'here $K$ is not positive.' : `in this direction the curvature is $${dec(kn())}$.`), why: 'Both numbers $\\kappa_1$ and $\\kappa_2$ have the same sign. The curvature in each direction lies between them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Bend a sheet of paper.
  paper: {
    height: 300, last: 250,
    desc: 'Above, a sheet of paper that is bent to a part of a tube, with two points and a path between them. Below, the same sheet laid flat.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = slider(fig, 'gu-b', 2, () => change()); let z = /** @type {Pt[]} */ ([[-3, -1], [2, 1]]); const change = () => { goals.update(); draw(); }, c = () => (C.v * Math.PI) / 32, flat = (/** @type {Pt} */ q) => /** @type {Pt} */ ([26 * q[0], 26 * q[1] - 70]), up = (/** @type {Pt} */ q) => { const p = paper(c(), q); return /** @type {Pt} */ ([24 * (p[0] + 0.45 * p[1]), 24 * (p[2] * 0.95 + 0.4 * p[1]) + 34]); }, on = () => Math.hypot(z[0][0] - z[1][0], z[0][1] - z[1][1]), off = () => { const [a, b] = z.map((q) => paper(c(), q)); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }, keep = (/** @type {Pt} */ q) => /** @type {Pt} */ ([clamp(Math.round(q[0]) || 0, -4, 4), clamp(Math.round(q[1]) || 0, -1, 1)]);
      function draw() {
        C.show(C.v === 8 ? 'closed' : C.v ? dec(c(), 2) : 'flat'); fig.clear(); frame(P, 142, 126); for (const [f, w] of /** @type {[(q: Pt) => Pt, string][]} */ ([[up, 'line'], [flat, 'line']])) { for (const i of range(-4, 4)) P.path([f([i, -1.2]), f([i, 1.2])], { stroke: paint(w), 'stroke-width': 1.2 }); for (const y of [-1.2, 0, 1.2]) P.path(range(-40, 40).map((i) => f([i / 10, y])), { stroke: paint(y ? 'mute' : w), 'stroke-width': y ? 1.8 : 1.2, fill: 'none' }); P.path(range(0, 60).map((i) => f([z[0][0] + ((z[1][0] - z[0][0]) * i) / 60, z[0][1] + ((z[1][1] - z[0][1]) * i) / 60])), { stroke: paint('yellow'), 'stroke-width': 2.8, fill: 'none' }); }
        P.path(z.map(up), { stroke: paint('blue'), 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }); z.forEach((q, i) => P.dot(up(q), 4.5, paint(i ? 'violet' : 'green'))); z.forEach((q, i) => P.drag(`z${i}`, `the point ${'AB'[i]}`, flat(q), { step: 26, r: 7, color: paint(i ? 'violet' : 'green'), ok: () => true, by: (/** @type {Pt} */ d) => flat(keep([q[0] + Math.sign(d[0]), q[1] + Math.sign(d[1])])), say: () => `${neg(q[0])}, ${neg(q[1])}` }, (/** @type {Pt} */ w) => { const n = keep([w[0] / 26, (w[1] + 70) / 26]); if (n[0] === z[i][0] && n[1] === z[i][1]) return; z[i] = n; change(); }));
        const l = lines(fig, 312); l(48, `length on the paper: ${dec(on())}`, bold('yellow')); l(72, `straight through space: ${dec(off())}`, bold('blue')); l(108, `κ₁ = ${dec(c(), 2)},  κ₂ = 0`); l(132, 'K = κ₁ · κ₂ = 0', BOLD);
      }
      const start = () => { C.v = 2; z = [[-3, -1], [2, 1]]; };
      const goals = fig.goals({
        state: () => [C.v, ...z.flat()],
        targets: [
          { goal: 'Make the way through space shorter than half of the length on the paper.', setup: start, check: () => (on() === 0 ? 'take two different points.' : off() < on() / 2 || `the quotient is $${dec(off() / on(), 2)}$.`), hint: 'Bend the paper more.', why: 'In space the two points have come closer. An ant on the paper does not notice the bending.' },
          { goal: 'Bring two different points of the paper to the same place in space.', setup: start, check: () => (on() === 0 ? 'take two different points of the paper.' : off() < 1e-9 || `their distance in space is $${dec(off())}$.`), hint: 'Close the tube.', why: 'The paper has become a closed tube, and two opposite edges meet. Now there are shorter ways across the seam, but no small piece of the paper has changed.' },
          { goal: 'Bend the paper such that the length of the yellow path on it changes.', setup: start, impossible: true, check: () => 'the length on the paper stays the same.', why: 'Bending does not stretch the paper. So all lengths of curves on it stay the same, and with them all angles and areas.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Walk straight ahead.
  geodesic: {
    height: 300, last: 250,
    desc: 'A sphere or a ring with a path on it that starts at the outer equator and never turns to the left or to the right.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'gu-g', 4, () => change()), L = slider(fig, 'gu-l', 5, () => change()); let k = 's'; const change = () => { goals.update(); draw(); }, show = fig.choice('gu-h', () => k, (/** @type {string} */ v) => { k = v; change(); }), ang = () => 7.5 * A.v * RAD, size = () => (L.v * Math.PI) / 6, G = () => geodesic(k, ang(), size()), inner = () => k === 't' && G().some((q) => Math.abs(q[1]) >= Math.PI - 1e-3), pos = (/** @type {number} */ u, /** @type {number} */ v) => { const [C, S] = [Math.cos(v), Math.sin(v)], r = k === 's' ? C : 1 + 0.45 * C, h = k === 's' ? S : 0.45 * S, a = u + 0.5; return { p: /** @type {P3} */ ([r * Math.cos(a), r * Math.sin(a), h]), on: dot([C * Math.cos(a), C * Math.sin(a), S], EYE) >= 0 }; };
      function draw() {
        show(); A.show(`${dec(7.5 * A.v, 1)}°`); L.show(dec(size(), 2)); const s = k === 's' ? 100 : 80; fig.clear(); frame(P, 142, 126); const vs = k === 's' ? range(-5, 5).map((j) => 15 * j) : range(0, 11).map((j) => 30 * j), us = range(0, 11).map((i) => 30 * i); for (const v of vs) over(P, range(0, 72).map((i) => pos(5 * i * RAD, v * RAD)), s, 'line', 1.2); for (const u of us) over(P, range(0, 72).map((i) => pos(u * RAD, (k === 's' ? -90 + 2.5 * i : 5 * i) * RAD)), s, 'line', 1.2);
        const g = G(); over(P, g.map((q) => pos(q[0], q[1])), s, 'yellow', 3); P.dot(see(pos(0, 0).p, s), 5, paint('green')); const e = g[g.length - 1]; P.dot(see(pos(e[0], e[1]).p, s), 5, paint(pos(e[0], e[1]).on ? 'pink' : 'mute'));
        const l = lines(fig, 312); l(48, `start angle: ${dec(7.5 * A.v, 1)}°`, bold('green')); l(72, `length: ${dec(size(), 2)}`, bold('yellow')); if (k === 's') { l(108, around(L.v)); if (complete(L.v)) l(132, 'the path has closed', bold('green')); else if (L.v > 12) l(132, 'already once around'); } else { l(108, inner() ? 'reached the inner circle' : 'not yet at the inner circle', bold(inner() ? 'green' : 'ink')); l(132, `closest to the axis: ${dec(Math.min(...g.map((q) => 1 + 0.45 * Math.cos(q[1]))), 3)}`); }
      }
      const start = () => { k = 's'; A.v = 4; L.v = 5; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), A.v, L.v],
        targets: [
          { goal: 'Take the sphere, and walk until the path closes.', setup: start, check: () => (k !== 's' ? 'take the sphere.' : complete(L.v) || (L.v > 12 ? 'the path has gone past the start again.' : 'the path is not closed yet.')), why: 'The path is a great circle with the length $2\\pi\\approx6.28$. This is true for each start angle.' },
          { goal: 'Take the ring, and find a path that reaches the inner circle.', setup: start, check: () => (k !== 't' ? 'take the ring.' : inner() || 'the path stays away from the inner circle.'), hint: 'The path must start steeply.', why: 'If the start angle is small, the path swings back to the outer side. It passes the hole only if it starts steeply enough.' },
          { goal: 'Take the sphere, and find a path of length at least $\\pi$ that does not go through the point opposite to the start.', setup: start, impossible: true, check: () => (k !== 's' ? 'take the sphere.' : L.v < 6 ? 'the path is too short.' : 'it goes through the opposite point.'), why: 'All great circles through a point meet again in the opposite point, after the length $\\pi$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The angles of a triangle on a sphere.
  triangle: {
    height: 300, last: 250,
    desc: 'A sphere seen from the front with a triangle whose sides are parts of great circles. Its three corners can be dragged.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = 110; let z = /** @type {Pt[]} */ ([[-44, -44], [44, -44], [0, 66]]); const change = () => { goals.update(); draw(); }, lift = (/** @type {Pt} */ q) => /** @type {P3} */ ([q[0] / R, q[1] / R, Math.sqrt(Math.max(0, 1 - (q[0] ** 2 + q[1] ** 2) / R ** 2))]), T = () => z.map(lift), none = () => Math.abs(dot(T()[0], cross(T()[1], T()[2]))) < 1e-6, sum = () => angles(T()).reduce((a, b) => a + b, 0), fits = (/** @type {Pt} */ q) => Math.hypot(q[0], q[1]) <= R + 1e-9;
      function draw() {
        const t = T(); fig.clear(); frame(P, 142, 126); ring(P, [0, 0], R, { fill: wash('blue', 12), stroke: paint('mute'), 'stroke-width': 1.6 }); const side = (/** @type {number} */ i) => { const a = t[i], b = t[(i + 1) % 3], w = apart(a, b) * RAD; return range(0, 40).map((j) => { const f = j / 40, x = w < 1e-6 ? a : w > Math.PI - 1e-6 ? /** @type {P3} */ (a.map((v, m) => (1 - f) * v + f * b[m])) : /** @type {P3} */ (a.map((v, m) => (Math.sin((1 - f) * w) * v + Math.sin(f * w) * b[m]) / Math.sin(w))); return /** @type {Pt} */ ([R * x[0], R * x[1]]); }); }; const all = [0, 1, 2].map(side); if (!none()) P.path(all.flat(), { close: 1, fill: wash('yellow', 26), stroke: 'none' }); for (const s of all) P.path(s, { stroke: paint('yellow'), 'stroke-width': 2.4, fill: 'none' });
        z.forEach((q, i) => P.drag(`z${i}`, `the corner ${'ABC'[i]}`, q, { step: 22, r: 7, color: paint(['green', 'violet', 'pink'][i]), ok: fits, by: (/** @type {Pt} */ d) => /** @type {Pt} */ ([q[0] + 22 * Math.sign(d[0]), q[1] + 22 * Math.sign(d[1])]), say: () => `${neg(q[0] / 22)}, ${neg(q[1] / 22)}` }, (/** @type {Pt} */ w) => { const n = /** @type {Pt} */ (w.map((x) => 22 * Math.round(x / 22) || 0)); if (!fits(n) || (n[0] === q[0] && n[1] === q[1])) return; z[i] = n; change(); }));
        const l = lines(fig, 312); if (none()) { l(48, 'no triangle: the corners lie', bold('pink')); l(72, 'on one great circle', bold('pink')); } else { const a = angles(t); l(48, `angles: ${a.map((x) => `${dec(x, 0)}°`).join(', ')}`); l(84, `sum: ${dec(sum(), 1)}°`, BOLD); l(108, `sum − 180° = ${dec(sum() - 180, 1)}°`, bold('yellow')); l(144, `area: ${dec(area(t) * RAD, 3)}`, bold('yellow')); l(168, `area in degrees: ${dec(area(t), 1)}°`, bold('yellow')); }
      }
      const start = () => { z = [[-44, -44], [44, -44], [0, 66]]; };
      const goals = fig.goals({
        state: () => z.flat(),
        targets: [
          { goal: 'Make a triangle with three right angles.', setup: start, check: () => (none() ? 'there is no triangle.' : angles(T()).every((x) => Math.abs(x - 90) < 1e-6) || `the sum of the angles is $${dec(sum(), 1)}$ degrees.`), hint: 'Put one corner into the center, and the other two on the rim.', why: 'This triangle is one eighth of the sphere. Its area is $\\frac{4\\pi}8=\\frac\\pi2$, and this is $90$ degrees.' },
          { goal: 'Make a triangle with a sum of angles of more than $360$ degrees.', setup: start, check: () => (none() ? 'there is no triangle.' : sum() > 360 || `the sum is $${dec(sum(), 1)}$ degrees.`), hint: 'The triangle must be large.', why: 'The larger the area, the larger the sum of the angles. For a whole half of the sphere we would get $540$ degrees.' },
          { goal: 'Make a triangle with a sum of angles of at most $180$ degrees.', setup: start, impossible: true, check: () => (none() ? 'there is no triangle.' : `the sum is $${dec(sum(), 1)}$ degrees.`), why: 'The sum minus $180$ degrees is the area, and an area is positive. In a flat plane the sum is exactly $180$ degrees.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The total curvature of a turned body.
  profile: {
    height: 300, last: 250,
    desc: 'The outline of a body that we get by turning a line around a horizontal axis. Five radii can be dragged. Circles with positive curvature are green, those with negative curvature are pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), r = [5, 7, 7, 7, 5], X = (/** @type {number} */ i) => 40 * (i - 3), change = () => { goals.update(); draw(); }, H = () => share(r.map((x) => 10 * x), 40), plus = () => H().filter((x) => x > 0).reduce((a, b) => a + b, 0), less = () => H().filter((x) => x < 0).reduce((a, b) => a + b, 0), low = () => H().some((x) => x < -0.5);
      function draw() {
        const h = H(), all = [0, ...r, 0]; fig.clear(); frame(P, 142, 126); P.path([...all.map((x, i) => /** @type {Pt} */ ([X(i), 10 * x])), ...all.map((x, i) => /** @type {Pt} */ ([X(6 - i), -10 * all[6 - i]]))], { close: 1, fill: wash('blue', 16), stroke: paint('blue'), 'stroke-width': 2 }); P.path([[-132, 0], [132, 0]], { stroke: paint('mute'), 'stroke-dasharray': '6 4' });
        r.forEach((x, i) => P.path(range(0, 40).map((j) => /** @type {Pt} */ ([X(i + 1) + 1.6 * x * Math.sin((Math.PI * j) / 20), 10 * x * Math.cos((Math.PI * j) / 20)])), { close: 1, stroke: paint(Math.abs(h[i + 1]) < 0.5 ? 'mute' : h[i + 1] > 0 ? 'green' : 'pink'), 'stroke-width': 2.2, fill: 'none' })); for (const i of [0, 6]) P.dot([X(i), 0], 5, paint('green')); h.forEach((x, i) => P.text([X(i), 104], `${dec(x, 0)}°`, { ...SMALL, 'font-size': 13, ...mid(Math.abs(x) < 0.5 ? 'mute' : x > 0 ? 'green' : 'pink') }, 0, 4));
        r.forEach((x, i) => P.drag(`r${i}`, `the radius ${i + 1}`, [X(i + 1), 10 * x], { step: 10, r: 6.5, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => [X(i + 1), 10 * clamp(x + Math.sign(d[1]), 1, 8)], say: () => `radius ${x}` }, (/** @type {Pt} */ w) => { const n = clamp(Math.round(w[1] / 10), 1, 8); if (n === x) return; r[i] = n; change(); }));
        const l = lines(fig, 312); l(48, `positive: ${dec(plus(), 0)}°`, bold('green')); l(72, `negative: ${dec(less(), 0)}°`, bold('pink')); l(108, `total: ${dec(plus() + less(), 0)}°`, BOLD); l(144, 'the two tips count too');
      }
      const start = () => { r.splice(0, 5, 5, 7, 7, 7, 5); };
      const goals = fig.goals({
        state: () => [...r],
        targets: [
          { goal: 'Give the body a circle with negative curvature.', setup: start, check: () => (low() || 'no circle has negative curvature.'), hint: 'Make a waist.', why: 'At such a circle the body looks like a saddle: along the axis the outline bends away from the axis, and around the axis the surface bends towards it.' },
          { goal: 'Make the positive part larger than $1000$ degrees.', setup: start, check: () => (plus() > 1000 || `the positive part is $${dec(plus(), 0)}$ degrees.`), why: 'With the positive part the negative part grows by the same amount. The total is still $720$ degrees.' },
          { goal: 'Change the total curvature.', setup: start, impossible: true, check: () => 'the total is still $720$ degrees.', why: 'If one circle gains curvature, its neighbors lose the same amount. The total of a closed surface without a hole is always $4\\pi$, that is, $720$ degrees.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lengths without a surface.
  half: {
    height: 300, last: 250,
    desc: 'The upper half plane with two points. A half circle and a straight line join them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), px = (/** @type {Pt} */ q) => /** @type {Pt} */ ([24 * q[0], 24 * q[1] - 112]); let z = /** @type {Pt[]} */ ([[-2, 2], [3, 4]]); const change = () => { goals.update(); draw(); }, keep = (/** @type {Pt} */ q) => /** @type {Pt} */ ([clamp(Math.round(q[0]) || 0, -5, 5), clamp(Math.round(q[1]), 1, 8)]), same = () => z[0][0] === z[1][0] && z[0][1] === z[1][1], D = () => halfway(z[0], z[1]), S = () => direct(z[0], z[1]);
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const y of range(1, 8)) P.path([[-130, px([0, y])[1]], [130, px([0, y])[1]]], { stroke: paint('line'), 'stroke-width': 1 }); P.path([[-138, -112], [138, -112]], { stroke: paint('ink'), 'stroke-width': 2 }); const [p, q] = z; P.path([px(p), px(q)], { stroke: paint('blue'), 'stroke-width': 2.4 }); if (p[0] === q[0]) P.path([px(p), px(q)], { stroke: paint('yellow'), 'stroke-width': 2.4, 'stroke-dasharray': '6 5' }); else { const c = (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / (2 * (q[0] - p[0])), r = Math.hypot(p[0] - c, p[1]), a = Math.atan2(p[1], p[0] - c), b = Math.atan2(q[1], q[0] - c); P.path(range(0, 60).map((i) => { const t = a + ((b - a) * i) / 60; return px([c + r * Math.cos(t), r * Math.sin(t)]); }), { stroke: paint('yellow'), 'stroke-width': 2.4, fill: 'none' }); }
        z.forEach((w, i) => P.drag(`z${i}`, `the point ${'PQ'[i]}`, px(w), { step: 24, r: 7, color: paint(i ? 'violet' : 'green'), ok: () => true, by: (/** @type {Pt} */ d) => px(keep([w[0] + Math.sign(d[0]), w[1] + Math.sign(d[1])])), say: () => `(${neg(w[0])}, ${w[1]})` }, (/** @type {Pt} */ u) => { const n = keep([u[0] / 24, (u[1] + 112) / 24]); if (n[0] === z[i][0] && n[1] === z[i][1]) return; z[i] = n; change(); }));
        const l = lines(fig, 312), pt = (/** @type {Pt} */ w) => `(${neg(w[0])}, ${w[1]})`; l(48, `P = ${pt(p)},  Q = ${pt(q)}`); l(84, `straight path: ${dec(S())}`, bold('blue')); l(108, `shortest path: ${dec(D())}`, bold('yellow')); l(144, 'length at the height y:'); l(168, 'usual length divided by y');
      }
      const start = () => { z = [[-2, 2], [3, 4]]; };
      const goals = fig.goals({
        state: () => z.flat(),
        targets: [
          { goal: 'Find two points for which the straight path is at least $1.5$ times as long as the shortest path.', setup: start, check: () => (same() ? 'take two different points.' : S() >= 1.5 * D() || `the quotient is $${dec(S() / D(), 2)}$.`), hint: 'Put both points near the lower border.', why: 'Near the border each step is long. So it pays to go up, where the steps are short, and to come down again.' },
          { goal: 'Find two different points with a distance of less than $0.2$.', setup: start, check: () => (same() ? 'take two different points.' : D() < 0.2 || `the distance is $${dec(D())}$.`), why: 'High up the lengths are divided by a large number.' },
          { goal: 'Find two points for which the straight path is shorter than the half circle.', setup: start, impossible: true, check: () => (same() ? 'take two different points.' : 'it is not shorter.'), why: 'The half circles with their centers on the border, and the vertical lines, are the shortest paths of this geometry.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
