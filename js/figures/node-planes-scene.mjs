// ABOUTME: The figures of the page on singular cubics: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/node-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** The number 4a³ + 27b². It is 0 exactly if x³ + ax + b has a double root. @param {number} a @param {number} b */
export const disc = (a, b) => 4 * a ** 3 + 27 * b ** 2;
/** The real roots of x³ + ax + b in their order, a double root once. @param {number} a @param {number} b @returns {number[]} */
export const roots = (a, b) => {
  const D = disc(a, b); if (!D) return a ? [(3 * b) / a, (-3 * b) / (2 * a)].sort((x, y) => x - y) : [0];
  if (D < 0) { const r = 2 * Math.sqrt(-a / 3), t = Math.acos(Math.max(-1, Math.min(1, (3 * b) / (a * r)))) / 3; return [0, 1, 2].map((k) => r * Math.cos(t - (2 * Math.PI * k) / 3)).sort((x, y) => x - y); }
  let [l, h] = [-20, 20]; for (let i = 0; i < 80; i++) { const m = (l + h) / 2; if (m ** 3 + a * m + b < 0) l = m; else h = m; } return [l];
};
/** The parts of the real curve y² = x³ + ax + b up to the height top, each as a list of points; an isolated point is a list of one. @param {number} a @param {number} b @param {number} top @returns {Pt[][]} */
export const pieces = (a, b, top) => {
  const f = (/** @type {number} */ x) => Math.max(0, x ** 3 + a * x + b), R = roots(a, b), dbl = !disc(a, b) && a ? (-3 * b) / (2 * a) : null; let [l, h] = [R[R.length - 1], 20]; for (let i = 0; i < 60; i++) { const m = (l + h) / 2; if (f(m) < top ** 2) l = m; else h = m; }
  const arc = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ s) => range(0, 40).map((i) => { const x = x0 + (x1 - x0) * (1 - Math.cos((Math.PI * i) / 40)) / 2; return /** @type {Pt} */ ([x, s * Math.sqrt(f(x))]); }), open = (/** @type {number} */ x) => [...arc(x, l, -1).reverse(), ...arc(x, l, 1)], loop = (/** @type {number} */ x, /** @type {number} */ y) => [...arc(x, y, 1), ...arc(x, y, -1).reverse()];
  if (R.length === 1) return [open(R[0])]; if (R.length === 3) return [loop(R[0], R[1]), open(R[2])]; return dbl === R[0] ? [[[R[0], 0]], open(R[1])] : [loop(R[0], R[1]), open(R[1])];
};
/** The second point of the line y = tx on the curve y² = x³ + cx². @param {number} c @param {number} t @returns {Pt} */
export const second = (c, t) => [t * t - c, t * (t * t - c)];
/** The point of the coordinate w on y² = x³ + x² ('n'), or of the coordinate u on y² = x³ ('c'); null for the point at infinity. @param {string} C @param {number} w @returns {Pt | null} */
export const place = (C, w) => { if (C === 'c') return w ? [1 / w ** 2, 1 / w ** 3] : null; if (Math.abs(w - 1) < 1e-12) return null; const t = (w + 1) / (w - 1); return [t * t - 1, t * (t * t - 1)]; };
/** The coordinate of the third point on the line through two points. @param {string} C @param {number} v @param {number} w */
export const third = (C, v, w) => (C === 'c' ? -v - w : 1 / (v * w));
/** The points of y² = x³ + ax + b over the field with p elements, without the point at infinity. @param {number} a @param {number} b @param {number} p @returns {Pt[]} */
export const solutions = (a, b, p) => range(0, p - 1).flatMap((x) => range(0, p - 1).filter((y) => mod(y * y - x ** 3 - a * x - b, p) === 0).map((y) => /** @type {Pt} */ ([x, y])));
/** The x of the singular point modulo p, or -1 if there is none. @param {number} a @param {number} b @param {number} p */
export const singular = (a, b, p) => range(0, p - 1).find((x) => mod(x ** 3 + a * x + b, p) === 0 && mod(3 * x * x + a, p) === 0) ?? -1;
/** The kind of the reduction for p > 3: 'good', 'add', 'split' or 'non'. @param {number} a @param {number} b @param {number} p */
export const kind = (a, b, p) => { const x = singular(a, b, p); if (x < 0) return 'good'; if (!x) return 'add'; return range(1, p - 1).some((m) => mod(m * m - 3 * x, p) === 0) ? 'split' : 'non'; };
/** How many curves over the field with p elements have N points, for the smooth ones. @param {number} p @returns {Map<number, number>} */
export const census = (p) => { const m = new Map(); for (const a of range(0, p - 1)) for (const b of range(0, p - 1)) if (singular(a, b, p) < 0) { const N = solutions(a, b, p).length + 1; m.set(N, (m.get(N) ?? 0) + 1); } return m; };
/** The exponents of p in a, b and 4a³ + 27b², and the same after the largest possible change of scale. The extra factor counts only if 3v(a) = 2v(b). @param {number} i @param {number} j @param {number} e */
export const scale = (i, j, e) => { const D = Math.min(3 * i, 2 * j) + (3 * i === 2 * j ? e : 0), k = Math.min(Math.floor(i / 4), Math.floor(j / 6)), m = [i - 4 * k, j - 6 * k, D - 12 * k]; return { from: [i, j, D], k, to: m, kind: !m[2] ? 'good' : !m[0] && !m[1] ? 'mult' : 'add' }; };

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
/** The solutions modulo p as dots on a grid; the singular point x0 has a ring. */
const grid = (/** @type {any} */ P, /** @type {Pt[]} */ L, /** @type {number} */ p, /** @type {number} */ x0) => { const s = 212 / p, at = (/** @type {Pt} */ q) => /** @type {Pt} */ ([-100 + (q[0] + 0.5) * s, -92 + (q[1] + 0.5) * s]); for (const i of range(0, p - 1)) { P.path([at([i, -0.5]), at([i, p - 0.5])], { stroke: paint('line'), 'stroke-width': 1 }); P.path([at([-0.5, i]), at([p - 0.5, i])], { stroke: paint('line'), 'stroke-width': 1 }); if (p < 8 || i % 2 === 0) { P.text([at([i, 0])[0], -108], String(i), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); P.text([-114, at([0, i])[1]], String(i), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); } } for (const q of L) P.dot(at(q), 5.5, paint(q[0] === x0 && !q[1] ? 'pink' : 'blue')); if (x0 >= 0) ring(P, at([x0, 0]), 10, { fill: 'none', stroke: paint('pink'), 'stroke-width': 2.2 }); };
const KIND = /** @type {Record<string, string>} */ ({ good: 'smooth', add: 'cusp', split: 'node, slopes in the field', non: 'node, slopes not in the field' });
export const FIGURES = {
  // Where does the curve stop being smooth?
  family: {
    height: 300, last: 250,
    desc: 'The real curve y squared equals x cubed plus a x plus b, with its singular point if it has one.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'nd-a', 2, () => change()), B = slider(fig, 'nd-b', 5, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v - 4, b = () => B.v - 4, D = () => disc(a(), b()), dbl = () => (a() ? (-3 * b()) / (2 * a()) : 0);
      function draw() {
        A.show(neg(a())); B.show(neg(b())); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const U = 30, X = (/** @type {Pt} */ q) => /** @type {Pt} */ ([U * q[0], U * q[1]]), L = pieces(a(), b(), 4.1); for (const q of L) if (q.length > 1) P.path(q.map(X), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.4 }); if (!D()) { P.dot(X([dbl(), 0]), 5, paint('pink')); ring(P, X([dbl(), 0]), 11, { fill: 'none', stroke: paint('pink'), 'stroke-width': 2 }); }
        const l = lines(fig, 312); l(48, `4a³ + 27b² = ${neg(D())}`, bold(D() ? 'blue' : 'pink')); l(84, `real curve: ${L.length === 1 || (!D() && L[0].length > 1) ? 'one piece' : 'two pieces'}`); l(108, D() ? 'smooth' : !a() ? 'a cusp' : dbl() > 0 ? 'the curve crosses itself' : 'an isolated point', bold(D() ? 'green' : 'pink'));
      }
      const start = () => { A.v = 2; B.v = 5; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find a curve that crosses itself.', setup: start, check: () => (D() ? 'the curve is smooth.' : !a() ? 'this is a cusp.' : dbl() > 0 || 'the singular point is isolated.'), why: '$y^2=x^3-3x+2=(x-1)^2(x+2)$. Near $x=1$ this is almost $y^2=3(x-1)^2$, two lines with the slopes $\\pm\\sqrt3$.' },
          { goal: 'Find a curve with an isolated point.', setup: start, check: () => (D() ? 'the curve is smooth.' : !a() ? 'this is a cusp.' : dbl() < 0 || 'the curve crosses itself.'), why: '$y^2=x^3-3x-2=(x+1)^2(x-2)$. Near $x=-1$ this is almost $y^2=-3(x+1)^2$. The two lines have the slopes $\\pm\\sqrt{-3}$, and only their common point is real.' },
          { goal: 'Find a singular curve with $a\\gt0$.', setup: start, impossible: true, check: () => (a() <= 0 ? 'take $a\\gt0$.' : 'the curve is smooth.'), why: 'For $a\\gt0$ the number $4a^3+27b^2$ is positive.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One line, one more point.
  lines: {
    height: 300, last: 250,
    desc: 'A singular cubic and a line through its singular point. The line meets the curve in one more point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nd-t', 4, () => change()); let c = '1'; const change = () => { goals.update(); draw(); }, showC = fig.choice('nd-c', () => c, (/** @type {string} */ v) => { c = v; change(); }), t = () => (S.v - 6) / 4, q = () => second(+c, t()), same = () => !q()[0];
      function draw() {
        showC(); S.show(dec(t())); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const U = 24, X = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * z[0], U * z[1]]), T = range(-110, 110).map((i) => X(second(+c, i / 40))).filter((z) => Math.abs(z[1]) < 122); P.path(T, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.4 }); const w = Math.min(138, 122 / Math.max(0.01, Math.abs(t()))); P.path([[-w, -w * t()], [w, w * t()]], { stroke: paint(same() ? 'pink' : 'yellow'), 'stroke-width': 2 }); P.dot([0, 0], 5, paint('pink')); if (!same()) P.dot(X(q()), 6, paint('green'));
        const l = lines(fig, 312); l(48, `y² = x³${c === '1' ? ' + x²' : c === '-1' ? ' − x²' : ''}`, bold('blue')); l(72, `line: y = ${dec(t())} · x`, bold('yellow')); l(108, `x = t²${c === '1' ? ' − 1' : c === '-1' ? ' + 1' : ''} = ${dec(q()[0])}`); l(144, same() ? 'no other point' : 'one more point', bold(same() ? 'pink' : 'green'));
      }
      const start = () => { S.v = 4; c = '1'; };
      const goals = fig.goals({
        state: () => [+c, S.v],
        targets: [
          { goal: 'Take $y^2=x^3+x^2$, and find a line without another point.', setup: start, check: () => (c !== '1' ? 'take $y^2=x^3+x^2$.' : same() || 'there is one more point.'), why: 'For $t=\\pm1$ the line only touches one of the two branches at the origin. These are the two tangent lines of the node.' },
          { goal: 'Take $y^2=x^3$, and find a line without another point.', setup: start, check: () => (c !== '0' ? 'take $y^2=x^3$.' : same() || 'there is one more point.'), why: 'Only for $t=0$. The cusp has one tangent line, and it counts twice.' },
          { goal: 'Take $y^2=x^3-x^2$, and find a line without another point.', setup: start, impossible: true, check: () => (c !== '-1' ? 'take $y^2=x^3-x^2$.' : 'there is one more point.'), why: 'The second point has $x=t^2+1$, and this is not $0$ for a real $t$. The two tangent lines have the slopes $\\pm i$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Adding points on a line.
  law: {
    height: 300, last: 250,
    desc: 'A singular cubic with three points on one line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), V = slider(fig, 'nd-p', 5, () => change()), W = slider(fig, 'nd-q', 6, () => change()); let C = 'c'; const change = () => { goals.update(); draw(); }, showC = fig.choice('nd-k', () => C, (/** @type {string} */ v) => { C = v; change(); }), LIST = () => (C === 'c' ? [-2, -1.5, -1, -0.75, 0.75, 1, 1.5, 2] : [-4, -2, -1, -0.5, -0.25, 0.25, 4, 8]), v = () => LIST()[V.v], w = () => LIST()[W.v], r = () => third(C, v(), w()), R = () => place(C, r()), end = () => (C === 'c' ? !r() : r() === 1);
      function draw() {
        showC(); V.show(dec(v())); W.show(dec(w())); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const U = 34, X = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * z[0], U * z[1]]), inside = (/** @type {Pt} */ z) => Math.abs(z[0]) < 136 && Math.abs(z[1]) < 120; P.path(range(-80, 80).map((i) => X(second(C === 'c' ? 0 : 1, i / 40))).filter(inside), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.4 }); P.dot([0, 0], 4, paint('mute'));
        const p = /** @type {Pt} */ (place(C, v())), q = /** @type {Pt} */ (place(C, w())), o = R(), other = Math.abs(v() - w()) > 1e-9 ? q : o, a = X(p); let d = /** @type {Pt} */ ([0, 1]); if (other) { const b = X(other), n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (n > 1e-9 && !(end() && other === q)) d = [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; } const hit = (/** @type {number} */ s) => { let m = 1e9; for (const [z, e, L] of [[a[0], d[0], 142], [a[1], d[1], 126]]) if (Math.abs(e) > 1e-9) m = Math.min(m, (Math.sign(e * s) * L - z) / (e * s)); return /** @type {Pt} */ ([a[0] + s * m * d[0], a[1] + s * m * d[1]]); }; P.path([hit(-1), hit(1)], { stroke: paint('mute'), 'stroke-width': 1.6 }); if (o && inside(X(o))) P.dot(X(o), 6, paint('green')); ring(P, X(q), 9, { fill: 'none', stroke: paint('orange'), 'stroke-width': 2.4 }); P.dot(X(p), 5, paint('yellow'));
        const l = lines(fig, 312), O = C === 'c' ? '+' : '·', n = (/** @type {number} */ x) => (x < 0 ? `(${dec(x)})` : dec(x)); l(48, `first point: ${dec(v())}`, bold('yellow')); l(72, `second point: ${dec(w())}`, bold('orange')); l(96, `third point: ${dec(r())}`, bold('green')); l(132, `${n(v())} ${O} ${n(w())} ${O} ${n(r())} = ${C === 'c' ? 0 : 1}`, BOLD); l(168, end() ? 'the third point is at infinity' : o && inside(X(o)) ? 'the third point is in the picture' : 'the third point is outside');
      }
      const start = () => { V.v = 5; W.v = 6; C = 'c'; };
      const goals = fig.goals({
        state: () => [C.charCodeAt(0), v(), w()],
        targets: [
          { goal: 'Take the cusp, and find two points whose third point is at infinity.', setup: start, check: () => (C !== 'c' ? 'take the cusp.' : end() || 'the third point is not at infinity.'), why: 'The numbers must have the sum $0$. The points $u$ and $-u$ lie above each other, and one is the inverse of the other.' },
          { goal: 'Take the node, and find a point $P$ for which the line that touches the curve at $P$ goes to infinity. (Put both points on $P$.)', setup: start, check: () => (C !== 'n' ? 'take the node.' : v() !== w() ? 'choose the same point twice.' : end() || 'the third point is not at infinity.'), why: '$w\\cdot w=1$ and $w\\ne1$ give $w=-1$. This is the point $(-1,0)$ on the left. It has the order $2$ in the group.' },
          { goal: 'Take the cusp, and find such a point $P$ there.', setup: start, impossible: true, check: () => (C !== 'c' ? 'take the cusp.' : v() !== w() ? 'choose the same point twice.' : 'the third point is not at infinity.'), why: '$u+u=0$ gives $u=0$, and this is the point at infinity itself. The group of real numbers with $+$ has no element of order $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One curve, many primes.
  reduce: {
    height: 300, last: 250,
    desc: 'The solutions of one equation modulo a prime, as points of a square grid.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let e = 'r', p = '7'; const change = () => { goals.update(); draw(); }, E = /** @type {Record<string, number[]>} */ ({ r: [2, 3], s: [-2, 1], t: [0, 7] }), showE = fig.choice('nd-e', () => e, (/** @type {string} */ v) => { e = v; change(); }), showP = fig.choice('nd-l', () => p, (/** @type {string} */ v) => { p = v; change(); }), k = () => kind(E[e][0], E[e][1], +p);
      function draw() {
        showE(); showP(); fig.clear(); frame(P, 142, 126); const [a, b] = E[e], L = solutions(a, b, +p); grid(P, L, +p, singular(a, b, +p));
        const l = lines(fig, 312), D = -16 * disc(a, b); l(48, `Δ = ${neg(D)}`, BOLD); l(72, D % +p ? `${p} does not divide Δ` : `${p} divides Δ`, bold(D % +p ? 'green' : 'pink')); l(108, `solutions modulo ${p}: ${L.length}`, bold('blue')); l(132, k() === 'good' ? 'no singular point' : k() === 'add' ? 'singular: a cusp' : 'singular: a node', bold(k() === 'good' ? 'green' : 'pink'));
      }
      const start = () => { e = 'r'; p = '7'; };
      const goals = fig.goals({
        state: () => [e.charCodeAt(0), +p],
        targets: [
          { goal: 'Find a curve and a prime with a node.', setup: start, check: () => (k() === 'good' ? 'there is no singular point.' : k() !== 'add' || 'this is a cusp.'), why: 'The prime must divide $\\Delta$. For example, $x^3+2x+3$ has a double root modulo $5$ and modulo $11$.' },
          { goal: 'Find a curve and a prime with a cusp.', setup: start, check: () => (k() === 'good' ? 'there is no singular point.' : k() === 'add' || 'this is a node.'), why: 'Modulo $7$ the equation $y^2=x^3+7$ becomes $y^2=x^3$.' },
          { goal: 'Find a curve and a prime with two singular points.', setup: start, impossible: true, check: () => (k() === 'good' ? 'there is no singular point.' : 'there is one singular point.'), why: 'A singular point lies at a double root of $x^3+ax+b$. A polynomial of degree $3$ cannot have two double roots.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which kind of node?
  kinds: {
    height: 300, last: 250,
    desc: 'The solutions modulo p of a cubic with a double root. The singular point has a ring.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nd-x', 1, () => change()); let p = '7'; const change = () => { goals.update(); draw(); }, showP = fig.choice('nd-m', () => p, (/** @type {string} */ v) => { p = v; change(); }), x = () => S.v, a = () => mod(-3 * x() * x(), +p), b = () => mod(2 * x() ** 3, +p), k = () => kind(a(), b(), +p), L = () => solutions(a(), b(), +p);
      function draw() {
        showP(); S.show(String(x())); fig.clear(); frame(P, 142, 126); grid(P, L(), +p, x()); const n = +p, Q = range(1, (n - 1) / 2).map((m) => (m * m) % n).sort((s, t) => s - t);
        const l = lines(fig, 312); l(48, `slopes: m² = ${3 * x()}${3 * x() >= n ? ` ≡ ${(3 * x()) % n}` : ''}`, bold('pink')); l(72, `squares modulo ${n}: ${Q.join(', ')}`); l(108, KIND[k()], bold(k() === 'add' ? 'orange' : k() === 'split' ? 'green' : 'pink')); l(144, `other solutions: ${L().length - 1}`, bold('blue')); l(168, `with infinity: ${L().length} = ${n}${k() === 'add' ? '' : k() === 'split' ? ' − 1' : ' + 1'}`, bold('blue'));
      }
      const start = () => { S.v = 1; p = '7'; };
      const goals = fig.goals({
        state: () => [+p, x()],
        targets: [
          { goal: 'Find a node whose slopes lie in the field.', setup: start, check: () => (k() === 'add' ? 'this is a cusp.' : k() === 'split' || 'the number $m^2$ is not a square modulo $p$.'), why: 'Then the smooth points form a copy of the group $\\mathbb F_p^\\times$, and there are $p-1$ of them.' },
          { goal: 'Take $p=13$, and find a node whose slopes do not lie in the field.', setup: start, check: () => (p !== '13' ? 'take $p=13$.' : k() === 'add' ? 'this is a cusp.' : k() === 'non' || 'the slopes lie in the field.'), why: '$x_0=2$ gives $m^2=6$, and $6$ is not a square modulo $13$. There are $p+1=14$ smooth points.' },
          { goal: 'Find a node with exactly $p$ smooth points, with infinity counted.', setup: start, impossible: true, check: () => (k() === 'add' ? 'this is a cusp.' : `there are $${L().length}$.`), why: 'For a node there are $p-1$ or $p+1$. Each slope $t$ with $t^2\\ne3x_0$ gives one smooth point, and infinity is one more. So we subtract $2$ or $0$ from $p+1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many points can a curve have?
  census: {
    height: 300, last: 250,
    desc: 'Bars: how many smooth cubics modulo p have a given number of points. The chosen curve is yellow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'nd-g', 1, () => change()), B = slider(fig, 'nd-h', 1, () => change()); let p = '7'; const change = () => { goals.update(); draw(); }, showP = fig.choice('nd-n', () => p, (/** @type {string} */ v) => { p = v; change(); }), all = /** @type {Record<string, Map<number, number>>} */ ({}), C = () => (all[p] ??= census(+p)), smooth = () => singular(A.v, B.v, +p) < 0, N = () => solutions(A.v, B.v, +p).length + 1;
      function draw() {
        showP(); A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const c = +p + 1, m = C(), top = Math.max(...m.values()), X = (/** @type {number} */ n) => 18 * (n - c); P.path([[-138, -92], [138, -92]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const s of [-1, 1]) { const x = X(c + s * 2 * Math.sqrt(+p)); P.path([[x, -92], [x, 112]], { stroke: paint('pink'), 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }); } for (const i of range(c - 7, c + 7)) { const v = m.get(i) ?? 0, on = smooth() && N() === i; if (v) P.path(corners(X(i) - 7, -92, 14, (180 * v) / top), { close: 1, fill: paint(on ? 'yellow' : 'blue'), stroke: paint(on ? 'yellow' : 'blue'), 'stroke-width': 1 }); if ((i - c) % 2 === 0) P.text([X(i), -108], String(i), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); }
        const l = lines(fig, 312); l(48, `y² = x³${A.v ? ` + ${A.v > 1 ? A.v : ''}x` : ''}${B.v ? ` + ${B.v}` : ''} modulo ${p}`, BOLD); l(84, smooth() ? `points: ${N()}` : 'not smooth', bold(smooth() ? 'yellow' : 'pink')); if (smooth()) { l(108, `with this number: ${pts(m.get(N()) ?? 0, 'curve')}`, bold('blue')); l(132, `p + 1 − points = ${neg(c - N())}`); } l(168, `2√p = ${dec(Math.round(200 * Math.sqrt(+p)) / 100)}`, bold('pink'));
      }
      const start = () => { A.v = 1; B.v = 1; p = '7'; };
      const goals = fig.goals({
        state: () => [+p, A.v, B.v],
        targets: [
          { goal: 'Find a smooth curve with exactly $p+1$ points.', setup: start, check: () => (!smooth() ? 'the curve is not smooth.' : N() === +p + 1 || `there are $${N()}$ points.`), why: 'The number $p+1$ is the number of points of a line with its point at infinity. It is the mean value for all curves.' },
          { goal: 'Take $p=7$, and find a curve with $13$ points.', setup: start, check: () => (p !== '7' ? 'take $p=7$.' : !smooth() ? 'the curve is not smooth.' : N() === 13 || `there are $${N()}$ points.`), why: '$y^2=x^3+3$. The cubes modulo $7$ are $0,1,6$, so the right side is always $3$, $4$ or $2$. For each $x\\ne0$ it is a square, and this gives $12$ solutions. Infinity is the last point.' },
          { goal: 'Take $p=7$, and find a smooth curve with $14$ points.', setup: start, impossible: true, check: () => (p !== '7' ? 'take $p=7$.' : !smooth() ? 'the curve is not smooth.' : `there are $${N()}$ points.`), why: 'By the theorem of Hasse the number is at most $8+2\\sqrt7\\approx13.29$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is this prime really bad?
  scale: {
    height: 300, last: 250,
    desc: 'Bars for the exponents of p in a, b and the discriminant, before and after a change of scale.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), I = slider(fig, 'nd-i', 1, () => change()), J = slider(fig, 'nd-j', 1, () => change()), K = slider(fig, 'nd-z', 0, () => change()); const change = () => { goals.update(); draw(); }, s = () => scale(I.v, J.v, K.v), tie = () => 3 * I.v === 2 * J.v;
      function draw() {
        I.show(String(I.v)); J.show(String(J.v)); K.show(String(K.v)); fig.clear(); frame(P, 142, 126); const t = s(), h = 7.4; P.path([[-134, -92], [134, -92]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const i of [0, 1, 2]) { const x = -122 + 92 * i, c = ['yellow', 'orange', 'pink'][i]; if (t.from[i]) P.path(corners(x, -92, 26, h * t.from[i]), { close: 1, fill: 'none', stroke: paint(c), 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }); if (t.to[i]) P.path(corners(x + 32, -92, 26, h * t.to[i]), { close: 1, fill: paint(c), stroke: paint(c), 'stroke-width': 1.6 }); P.text([x + 29, -109], ['a', 'b', 'Δ'][i], { ...SMALL, 'text-anchor': 'middle' }, 0, 4); }
        const l = lines(fig, 312); l(48, `exponents: ${t.from.join(', ')}`, BOLD); l(72, t.k ? `divide by the scale: ${t.k === 1 ? 'once' : 'twice'}` : 'the equation is minimal', bold(t.k ? 'orange' : 'green')); l(96, `minimal: ${t.to.join(', ')}`, BOLD); l(132, t.kind === 'good' ? 'smooth modulo p' : t.kind === 'mult' ? 'a node modulo p' : 'a cusp modulo p', bold(t.kind === 'good' ? 'green' : 'pink')); l(168, tie() ? 'the extra factor counts' : 'the extra factor does not count');
      }
      const start = () => { I.v = 1; J.v = 1; K.v = 0; };
      const goals = fig.goals({
        state: () => [I.v, J.v, K.v],
        targets: [
          { goal: 'Find an equation that is not minimal.', setup: start, check: () => (s().k > 0 || 'the equation is minimal.'), why: 'We need $p^4\\mid a$ and $p^6\\mid b$. Then $x=p^2x_1$ and $y=p^3y_1$ give an equation with the numbers $\\frac a{p^4}$ and $\\frac b{p^6}$.' },
          { goal: 'Find an equation in which $p$ divides $\\Delta$, but the curve has good reduction at $p$.', setup: start, check: () => (!s().from[2] ? '$p$ does not divide $\\Delta$.' : s().kind === 'good' || 'the minimal equation is not smooth modulo $p$.'), why: 'For example the exponents $4,6,12$. The prime looked bad only because the equation was badly chosen.' },
          { goal: 'Find a minimal equation with $p^4\\mid a$ and $p^6\\mid b$.', setup: start, impossible: true, check: () => (I.v < 4 || J.v < 6 ? 'take the exponents of $a$ and $b$ at least $4$ and $6$.' : 'the equation is not minimal.'), why: 'In this case we can always divide by the scale, and the exponent of $\\Delta$ goes down by $12$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
