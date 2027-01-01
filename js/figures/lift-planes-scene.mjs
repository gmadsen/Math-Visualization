// ABOUTME: The figures of the page on deformation theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/lift-planes.mjs for the live figures.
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
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
/** Plane curves: the polynomial, its two derivatives, a path on the curve, and the powers of x that change it.
 * @type {Record<string, { f: (x: number, y: number) => number, d: (x: number, y: number) => Pt, at?: (u: number) => Pt, free?: number }>} */
export const CURVES = {
  o: { f: (x, y) => x * x + y * y - 1, d: (x, y) => [2 * x, 2 * y], at: (u) => [Math.cos((u * Math.PI) / 8), Math.sin((u * Math.PI) / 8)] },
  s: { f: (x, y) => y - x * x, d: (x) => [-2 * x, 1], free: 0 },
  x: { f: (x, y) => x * y, d: (x, y) => [y, x], at: (u) => (u < 0 ? [u / 6, 0] : [0, u / 6]), free: 1 },
  c: { f: (x, y) => y * y - x ** 3, d: (x, y) => [-3 * x * x, 2 * y], at: (u) => [(u / 7) ** 2, (u / 7) ** 3], free: 2 },
  t: { f: (x, y) => y * y - x ** 4, d: (x, y) => [-4 * x ** 3, 2 * y], free: 3 },
  n: { f: (x, y) => y * y - x * x * (x + 1), d: (x, y) => [-3 * x * x - 2 * x, 2 * y], at: (u) => [(u / 6) ** 2 - 1, (u / 6) ** 3 - u / 6] },
};
/** Whether adding a small multiple of x^i y^j changes the curve in an essential way. @param {string} c @param {number} i @param {number} j */
export const changes = (c, i, j) => j === 0 && i < (CURVES[c].free ?? 0);
/** The points where a function changes its sign, as short lines. @param {(x: number, y: number) => number} f @param {number} r @param {number} n @returns {[Pt, Pt][]} */
export const level = (f, r, n) => {
  const out = /** @type {[Pt, Pt][]} */ ([]), h = (2 * r) / n, g = (/** @type {number} */ i, /** @type {number} */ j) => f(-r + h * i + 1e-7, -r + h * j + 2e-7);
  for (const i of range(0, n - 1)) for (const j of range(0, n - 1)) for (const T of [[[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]]]) { const P = /** @type {Pt[]} */ ([]); for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const [p, q] = [T[a], T[b]], [u, v] = [g(i + p[0], j + p[1]), g(i + q[0], j + q[1])]; if (u > 0 !== v > 0) { const s = u / (u - v); P.push([-r + h * (i + p[0] + s * (q[0] - p[0])), -r + h * (j + p[1] + s * (q[1] - p[1]))]); } } if (P.length === 2) out.push([P[0], P[1]]); }
  return out;
};
/** The first order at which x = at + …, y = bt + … cannot solve the equation, or Infinity. @param {string} e @param {number} a @param {number} b */
export const blocked = (e, a, b) => (e === 'd' ? (a ? 2 : Infinity) : e === 'x' ? (a && b ? 2 : Infinity) : e === 's' ? (b ? 1 : Infinity) : b ? 2 : a ? 3 : Infinity);
/** Whether z^k on the overlap comes from one of the two sides, for the line bundle of degree d. @param {number} d @param {number} k */
export const split = (d, k) => ({ zero: k >= 0, far: k <= d, left: k < 0 && k > d });
/** The number of solutions in the maximal ideal of F_p[t]/t^n: a line, x² = 0, or xy = 0. @param {string} R @param {number} p @param {number} n */
export const count = (R, p, n) => (R === 'l' ? p ** (n - 1) : R === 'd' ? p ** Math.floor(n / 2) : p ** (n - 1) + range(1, n - 1).reduce((s, i) => s + (p - 1) * p ** (n - 1 - i) * p ** i, 0));
/** The dimensions of H⁰ and H¹ of the tangent bundle of a curve of genus g, and the parameters of the curves y² = f(x). @param {number} g */
export const moves = (g) => ({ zero: g === 0 ? 3 : g === 1 ? 1 : 0, one: g === 0 ? 0 : g === 1 ? 1 : 3 * g - 3, double: g === 0 ? 0 : 2 * g - 1 });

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
export const FIGURES = {
  // A point with a direction.
  dual: {
    height: 300, last: 250,
    desc: 'A plane curve with a point on it and an arrow that starts at this point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let c = 'o', v = /** @type {Pt} */ ([0.5, 0.5]); const U = 70, C = CURVES, base = () => /** @type {Pt} */ (c === 'o' ? [0.6, 0.8] : c === 's' ? [0.5, 0.25] : [0, 0]), at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1] - (c === 's' ? 40 : 0)]), change = () => { goals.update(); draw(); }, showC = fig.choice('dn-c', () => c, (/** @type {string} */ x) => { c = x; change(); }), first = () => { const [p, d] = [base(), C[c].d(...base())]; return p && d[0] * v[0] + d[1] * v[1]; };
      function draw() {
        showC(); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const r = 1.8, inside = (/** @type {Pt} */ q) => Math.abs(q[0]) < 141 && Math.abs(q[1]) < 125; for (const [p, q] of level(C[c].f, r + 0.4, 88)) if (inside(at(p)) && inside(at(q))) P.path([at(p), at(q)], { stroke: paint('blue'), 'stroke-width': 2.4 }); const b = base(), tip = at([b[0] + v[0], b[1] + v[1]]); P.path([at(b), tip], { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot(at(b), 5, paint('ink'));
        P.drag('v', 'the direction', tip, { step: U / 10, ok: () => true, by: (/** @type {Pt} */ e) => at([b[0] + clamp(v[0] + Math.sign(e[0]) / 10, -0.8, 0.8), b[1] + clamp(v[1] + Math.sign(e[1]) / 10, -0.8, 0.8)]), say: () => `${dec(v[0], 1)}, ${dec(v[1], 1)}` }, (/** @type {Pt} */ w) => { const o = at(b), n = /** @type {Pt} */ ([clamp(Math.round((10 * (w[0] - o[0])) / U) / 10, -0.8, 0.8) + 0, clamp(Math.round((10 * (w[1] - o[1])) / U) / 10, -0.8, 0.8) + 0]); if (n[0] === v[0] && n[1] === v[1]) return; v = n; change(); });
        const l = lines(fig, 312), e = first(), ok = Math.abs(e) < 1e-9; l(48, `(u, v) = (${dec(v[0], 1)}, ${dec(v[1], 1)})`, bold('yellow')); l(84, `f = ${dec(e, 2)} · ε`); l(120, ok ? 'a solution up to ε²' : 'not a solution', bold(ok ? 'green' : 'pink'));
      }
      const start = () => { c = 'o'; v = [0.5, 0.5]; };
      const goals = fig.goals({
        state: () => [c.charCodeAt(0), ...v],
        targets: [
          { goal: 'Take the circle. Find a direction different from $0$ that gives a solution.', setup: start, check: () => (c !== 'o' ? 'take the circle.' : !v[0] && !v[1] ? 'this direction is $0$.' : Math.abs(first()) < 1e-9 || 'the coefficient of $\\varepsilon$ is not $0$.'), hint: 'The condition is $1.2u+1.6v=0$.', why: 'The solutions are the directions of the tangent line.' },
          { goal: 'Take $xy=0$ at the crossing point. Find a direction that gives a solution, and that does not run along one of the two lines.', setup: start, check: () => (c !== 'x' ? 'take $xy=0$.' : !v[0] || !v[1] ? 'this direction runs along a line, or is $0$.' : Math.abs(first()) < 1e-9), why: 'For $xy=0$ both derivatives are $0$ at the crossing point. So each direction is a solution up to $\\varepsilon^2$, though the curve has only two branches.' },
          { goal: 'Take the parabola. Find a solution that goes straight up, with $u=0$ and $v\\ne0$.', setup: start, impossible: true, check: () => (c !== 's' ? 'take the parabola.' : v[0] ? 'take $u=0$.' : !v[1] ? 'take $v\\ne0$.' : 'the coefficient of $\\varepsilon$ is not $0$.'), why: 'The coefficient is $v-u$. For $u=0$ it is $v$, and this is not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which terms change the curve?
  mono: {
    height: 300, last: 250,
    desc: 'On the left a curve, thin before and thick after a small term is added to its equation. On the right the terms x to the i times y to the j.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let c = 'x', m = /** @type {Pt} */ ([1, 0]); const change = () => { goals.update(); draw(); }, showC = fig.choice('dn-s', () => c, (/** @type {string} */ x) => { c = x; change(); }), yes = () => changes(c, ...m), NAME = (/** @type {number} */ i, /** @type {number} */ j) => `${i ? 'x' + ['', '', '²', '³'][i] : ''}${j ? 'y' + (j > 1 ? '²' : '') : ''}` || '1';
      function draw() {
        showC(); fig.clear(); frame(P, 142, 126); const at = (/** @type {Pt} */ p) => /** @type {Pt} */ ([-67 + 45 * p[0], 45 * p[1]]), f = CURVES[c].f, g = (/** @type {number} */ x, /** @type {number} */ y) => f(x, y) + 0.25 * x ** m[0] * y ** m[1]; for (const [p, q] of level(f, 1.55, 40)) P.path([at(p), at(q)], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const [p, q] of level(g, 1.55, 40)) P.path([at(p), at(q)], { stroke: paint('yellow'), 'stroke-width': 2.8 });
        for (const i of range(0, 3)) for (const j of range(0, 2)) { const o = corners(11 + 32 * i, -42 + 30 * j, 29, 26), on = i === m[0] && j === m[1]; P.path(o, { close: 1, fill: wash(changes(c, i, j) ? 'pink' : 'green', 30), stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 3 : 1 }); P.text([25.5 + 32 * i, -29 + 30 * j], NAME(i, j), { ...NUM, 'font-size': 12.5 }, 0, 4); P.tap(`m${i}${j}`, NAME(i, j), on, o, () => { m = [i, j]; change(); }); }
        const l = lines(fig, 312); l(48, `added: ε · ${NAME(...m)}`, bold('yellow')); l(84, yes() ? 'an essential change' : 'only new coordinates', bold(yes() ? 'pink' : 'green')); l(120, `essential terms: ${CURVES[c].free}`);
      }
      const start = () => { c = 'x'; m = [1, 0]; };
      const goals = fig.goals({
        state: () => [c.charCodeAt(0), ...m],
        targets: [
          { goal: 'Take the cusp $y^2=x^3$. Find an essential term different from $1$.', setup: start, check: () => (c !== 'c' ? 'take the cusp.' : !m[0] && !m[1] ? 'take a term different from $1$.' : yes() || 'this term gives only new coordinates.'), why: 'The curves $y^2=x^3-\\varepsilon x$ have another shape than the cusp. The term $x^2$ is not essential, because $x\\mapsto x+\\frac\\varepsilon3$ removes it.' },
          { goal: 'Find a curve for which $x^2$ is an essential term.', setup: start, check: () => (m[0] !== 2 || m[1] ? 'choose the term $x^2$.' : yes() || 'here $x^2$ gives only new coordinates.'), why: 'For $y^2=x^4$ the derivative by $x$ is $-4x^3$. So only $x^3$ and higher powers can be removed.' },
          { goal: 'Take the parabola, and find an essential term.', setup: start, impossible: true, check: () => (c !== 's' ? 'take the parabola.' : 'this term gives only new coordinates.'), why: 'The parabola has no singular point. The derivative of $y-x^2$ by $y$ is $1$, so $y\\mapsto y-\\varepsilon g$ removes each term $g$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What cannot be removed?
  glue: {
    height: 300, last: 250,
    desc: 'Powers of z on a line. Upper boxes belong to the powers that extend to the point zero, lower boxes to those that extend to infinity.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'dn-d', 8, () => change()), K = slider(fig, 'dn-k', 2, () => change()); const change = () => { goals.update(); draw(); }, d = () => D.v - 6, k = () => K.v - 5, all = () => range(-5, 4).filter((x) => split(d(), x).left).length;
      function draw() {
        D.show(neg(d())); K.show(neg(k())); fig.clear(); frame(P, 142, 126); for (const x of range(-5, 4)) { const s = split(d(), x), X = -135 + 27 * (x + 5), box = (/** @type {number} */ y, /** @type {string} */ c) => P.path(corners(X, y, 24, 34), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.4 }); if (s.zero) box(34, 'blue'); if (s.far) box(-68, 'green'); if (s.left) box(-17, 'pink'); if (x === k()) P.path(corners(X - 1.5, -75, 27, 150), { close: 1, fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); P.text([X + 12, -100], neg(x), { ...SMALL }, 0, 4); }
        const l = lines(fig, 312), s = split(d(), k()); l(48, `degree ${neg(d())}, power ${neg(k())}`, bold('yellow')); l(84, s.left ? 'cannot be removed' : s.zero && s.far ? 'extends to both sides' : s.zero ? 'extends to 0' : 'extends to ∞', bold(s.left ? 'pink' : 'green')); l(120, `powers that stay: ${all()}`);
      }
      const start = () => { D.v = 8; K.v = 2; };
      const goals = fig.goals({
        state: () => [D.v, K.v],
        targets: [
          { goal: 'Find a degree and a power that cannot be removed.', setup: start, check: () => (split(d(), k()).left || 'this power can be removed.'), hint: 'It must be negative, and larger than the degree.', why: 'Such a power has a pole at $0$, and in the other coordinate it has a pole at $\\infty$.' },
          { goal: 'Find a degree for which exactly three powers stay.', setup: start, check: () => (all() === 3 || `the number is $${all()}$.`), why: 'For the degree $-4$ the powers $-1$, $-2$ and $-3$ stay. For a negative degree $d$ there are $-d-1$ of them.' },
          { goal: 'Take the degree $2$, that is, the vector fields on the sphere, and find a power that cannot be removed.', setup: start, impossible: true, check: () => (d() !== 2 ? 'take the degree $2$.' : 'this power can be removed.'), why: 'Each power is $\\ge0$ or $\\le2$. So the sphere has no deformations.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Order by order.
  lift: {
    height: 300, last: 250,
    desc: 'A curve with the arrow of the first coefficients, and boxes for the orders one to four.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'dn-a', 3, () => change()), B = slider(fig, 'dn-b', 3, () => change()); let e = 'x'; const change = () => { goals.update(); draw(); }, showE = fig.choice('dn-e', () => e, (/** @type {string} */ v) => { e = v; change(); }), a = () => A.v - 2, b = () => B.v - 2, stop = () => blocked(e, a(), b());
      function draw() {
        showE(); A.show(neg(a())); B.show(neg(b())); fig.clear(); frame(P, 142, 126); const O = /** @type {Pt} */ ([0, 38]), at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([O[0] + 30 * p[0], O[1] + 30 * p[1]]), st = { stroke: paint('blue'), 'stroke-width': 2.4, fill: 'none' }; if (e === 'd') { P.path([at([0, -2.4]), at([0, 2.4])], { ...st, 'stroke-width': 6 }); } else if (e === 'x') { P.path([at([-3, 0]), at([3, 0])], st); P.path([at([0, -2.4]), at([0, 2.4])], st); } else if (e === 's') P.path(range(-15, 15).map((i) => at([i / 10, (i / 10) ** 2])), st); else P.path(range(-13, 13).map((i) => at([(i / 10) ** 2, (i / 10) ** 3])), st);
        if (a() || b()) P.path([O, at([a(), b()])], { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot(at([a(), b()]), 6, paint('yellow')); const n = stop(); range(1, 4).forEach((i) => { const c = i < n ? 'green' : i === n ? 'pink' : 'mute', X = -128 + 65 * (i - 1); P.path(corners(X, -104, 58, 40), { close: 1, fill: wash(c, i > n ? 8 : 35), stroke: paint(c), 'stroke-width': 1.6 }); P.text([X + 29, -84], i === n ? 'stop' : i < n ? `t${['', '', '²', '³', '⁴'][i]}: yes` : '–', { ...NUM, 'font-size': 14 }, 0, 5); });
        const l = lines(fig, 312), T = (/** @type {number} */ x) => (x === 0 ? '0' : `${x === 1 ? '' : x === -1 ? '−' : neg(x)}t`); l(48, `x = ${T(a())} + …`, bold('yellow')); l(72, `y = ${T(b())} + …`, bold('yellow')); l(108, n === Infinity ? 'can be continued forever' : `stops at the order ${n}`, bold(n === Infinity ? 'green' : 'pink'));
      }
      const start = () => { e = 'x'; A.v = 3; B.v = 3; };
      const goals = fig.goals({
        state: () => [e.charCodeAt(0), A.v, B.v],
        targets: [
          { goal: 'Take $xy=0$. Find first coefficients, not both $0$, that can be continued forever.', setup: start, check: () => (e !== 'x' ? 'take $xy=0$.' : !a() && !b() ? 'both are $0$.' : stop() === Infinity || 'the solution stops.'), why: 'If $b=0$, then $x=at$ and $y=0$ is a solution to all orders. It runs along one of the two branches.' },
          { goal: 'Find an equation and first coefficients that stop at the order $3$.', setup: start, check: () => (stop() === 3 || (stop() === Infinity ? 'this can be continued forever.' : `this stops at the order $${stop()}$.`)), why: 'On the cusp, $x=at$ and $y=0$ is good up to $t^2$. The term $t^3$ in $y^2=x^3$ gives $0=a^3$, because $y^2$ starts with $t^4$.' },
          { goal: 'Take $x^2=0$. Find a coefficient $a\\ne0$ that can be continued to the order $2$.', setup: start, impossible: true, check: () => (e !== 'd' ? 'take $x^2=0$.' : !a() ? 'take $a\\ne0$.' : 'the solution stops at the order $2$.'), why: 'The term with $t^2$ in $(at+a_2t^2+\\dots)^2$ is $a^2$. It does not contain $a_2$, so no choice helps.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Solutions in small rings.
  count: {
    height: 300, last: 250,
    desc: 'Bars for the number of solutions in the rings with t to the n equal to zero, on a scale where equal factors have equal heights.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'dn-n', 2, () => change()); let R = 'x', p = 2; const change = () => { goals.update(); draw(); }, showR = fig.choice('dn-r', () => R, (/** @type {string} */ v) => { R = v; change(); }), showP = fig.choice('dn-p', () => String(p), (/** @type {string} */ v) => { p = Number(v); change(); }), n = () => N.v + 1, c = (/** @type {number} */ m = n()) => count(R, p, m);
      function draw() {
        showR(); showP(); N.show(String(n())); fig.clear(); frame(P, 142, 126); range(1, 6).forEach((i) => { P.path(corners(-130 + 44 * (i - 1), -96, 36, 4 + 27 * Math.log(c(i))), { close: 1, fill: paint(i === n() ? 'yellow' : 'blue'), stroke: 'none' }); P.text([-112 + 44 * (i - 1), -111], String(i), SMALL, 0, 4); }); P.path([[-134, -96], [134, -96]], { stroke: paint('mute'), 'stroke-width': 1.6 });
        const l = lines(fig, 312); l(48, `ring: t${['', '', '²', '³', '⁴', '⁵', '⁶'][n()]} = 0`); l(72, pts(c(), 'solution'), bold('yellow')); if (n() > 1) { l(108, `one power less: ${c(n() - 1)}`); l(132, `quotient: ${dec(c() / c(n() - 1), 2)}`, bold('green')); }
      }
      const start = () => { R = 'x'; p = 2; N.v = 2; };
      const goals = fig.goals({
        state: () => [R.charCodeAt(0), p, N.v],
        targets: [
          { goal: 'Take the line. Find a prime and an $n$ with exactly $27$ solutions.', setup: start, check: () => (R !== 'l' ? 'take the line.' : c() === 27 || `the number of solutions is $${c()}$.`), why: '$x=a_1t+a_2t^2+a_3t^3$ with three free coefficients in $\\mathbb F_3$ gives $27$ solutions.' },
          { goal: 'Find an equation and an $n\\ge2$ for which the number of solutions is the same as for $n-1$.', setup: start, check: () => (n() < 2 ? 'take $n\\ge2$.' : c() === c(n() - 1) || `the numbers are $${c(n() - 1)}$ and $${c()}$.`), why: 'For $x^2=0$ and odd $n$ only one in $p$ solutions can be continued, but each of these in $p$ ways. So the number stays the same.' },
          { goal: 'Take the line. Find an $n\\ge2$ for which the quotient is not equal to the prime $p$.', setup: start, impossible: true, check: () => (R !== 'l' ? 'take the line.' : n() < 2 ? 'take $n\\ge2$.' : `the quotient is $${p}$.`), why: 'On the line there is no condition. Each solution can be continued, and there are $p$ choices for the new coefficient.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where do both derivatives vanish?
  two: {
    height: 300, last: 250,
    desc: 'A curve with a point that moves on it. An arrow shows the two derivatives at this point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'dn-t', 11, () => change()); let c = 'c'; const change = () => { goals.update(); draw(); }, showC = fig.choice('dn-q', () => c, (/** @type {string} */ v) => { c = v; change(); }), u = () => T.v - 8, p = () => /** @type {Pt} */ (CURVES[c].at?.(u())), d = () => CURVES[c].d(...p()), zero = () => Math.hypot(...d()) < 1e-9;
      function draw() {
        showC(); T.show(neg(u())); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const at = (/** @type {number[]} */ q) => /** @type {Pt} */ ([66 * q[0], 66 * q[1]]), f = (/** @type {number} */ x) => /** @type {Pt} */ (CURVES[c].at?.(x)), L = range(-32, 32).map((i) => at(f(i / 4))); if (c === 'x') { P.path([[-100, 0], [100, 0]], { stroke: paint('blue'), 'stroke-width': 2.6 }); P.path([[0, -100], [0, 100]], { stroke: paint('blue'), 'stroke-width': 2.6 }); } else P.path(L, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 });
        const q = at(p()), g = d(), m = Math.hypot(...g), s = zero() ? 0 : 34 / m; if (s) P.path([q, [q[0] + s * g[0], q[1] + s * g[1]]], { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot(q, 6, paint(s ? 'ink' : 'pink')); const l = lines(fig, 312); l(48, `point: (${dec(p()[0], 2)}, ${dec(p()[1], 2)})`); l(84, `df = (${dec(g[0], 2)}, ${dec(g[1], 2)})`, bold('yellow')); l(120, zero() ? 'singular point' : 'smooth point', bold(zero() ? 'pink' : 'green'));
      }
      const start = () => { c = 'c'; T.v = 11; };
      const goals = fig.goals({
        state: () => [c.charCodeAt(0), T.v],
        targets: [
          { goal: 'Find the singular point of the cusp.', setup: start, check: () => (c !== 'c' ? 'take the cusp.' : zero() || 'one of the derivatives is not $0$.'), why: 'At the origin both $-3x^2$ and $2y$ are $0$.' },
          { goal: 'Take the loop $y^2=x^2(x+1)$, and find its singular point.', setup: start, check: () => (c !== 'n' ? 'take the loop.' : zero() || 'one of the derivatives is not $0$.'), why: 'The curve passes through the origin twice, in two directions. There both derivatives are $0$.' },
          { goal: 'Find a singular point on the circle.', setup: start, impossible: true, check: () => (c !== 'o' ? 'take the circle.' : 'one of the derivatives is not $0$.'), why: 'Both derivatives $2x$ and $2y$ vanish only at the origin, and the origin is not on the circle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Counting the deformations.
  genus: {
    height: 300, last: 250,
    desc: 'Boxes that count the vector fields of a curve, its deformations, and the parameters of the curves with a double cover of the line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'dn-g', 1, () => change()); const change = () => { goals.update(); draw(); };
      function draw() {
        G.show(String(G.v)); fig.clear(); frame(P, 142, 126); const m = moves(G.v), row = (/** @type {number} */ y, /** @type {number} */ n, /** @type {string} */ c, /** @type {string} */ t) => { P.text([-134, y + 34], t, { ...SMALL, 'text-anchor': 'start' }, 0, 4); if (!n) P.text([-134, y + 12], 'none', { ...SMALL, 'text-anchor': 'start' }, 0, 4); range(0, n - 1).forEach((i) => P.path(corners(-134 + 22 * i, y, 18, 22), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.5 })); }; row(56, m.zero, 'green', 'vector fields'); row(-20, m.one, 'yellow', 'deformations'); row(-96, m.double, 'blue', 'parameters of y² = f(x)');
        const l = lines(fig, 312); l(48, `genus ${G.v}`, BOLD); l(84, `vector fields: ${m.zero}`, bold('green')); l(108, `deformations: ${m.one}`, bold('yellow')); l(132, `y² = f(x): ${m.double}`, bold('blue'));
      }
      const start = () => { G.v = 1; };
      const goals = fig.goals({
        state: () => [G.v],
        targets: [
          { goal: 'Find the genus of a curve with no deformations.', setup: start, check: () => (moves(G.v).one === 0 || `the number of deformations is $${moves(G.v).one}$.`), why: 'The sphere is the only curve of genus $0$. It has three vector fields, and no deformations.' },
          { goal: 'Find a genus $g\\ge2$ for which the curves $y^2=f(x)$ have all the deformations.', setup: start, check: () => (G.v < 2 ? 'take $g\\ge2$.' : moves(G.v).double === moves(G.v).one || `the numbers are $${moves(G.v).one}$ and $${moves(G.v).double}$.`), why: 'For $g=2$ both numbers are $3$. Each curve of genus $2$ has an equation $y^2=f(x)$. For $g\\ge3$ most curves have none.' },
          { goal: 'Find a genus with exactly $4$ deformations.', setup: start, impossible: true, check: () => `the number of deformations is $${moves(G.v).one}$.`, why: 'For $g\\ge2$ the number is $3g-3$, a multiple of $3$. For $g=0$ and $g=1$ it is $0$ and $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
