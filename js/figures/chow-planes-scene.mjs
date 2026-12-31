// ABOUTME: The figures of the page on intersection theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/chow-planes.mjs for the live figures.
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

/** Functions on the line with their poles. `at` gives the points with f = t: x, the imaginary part, the multiplicity. @type {Record<string, { name: string, poles: string, degree: number, f: (x: number) => number, at: (t: number) => [number, number, number][] }>} */
export const MAPS = {
  cubic: {
    name: 'x³ − 3x', poles: '3 [∞]', degree: 3, f: (x) => x ** 3 - 3 * x,
    at(t) {
      if (Math.abs(t) === 2) return t > 0 ? [[-1, 0, 2], [2, 0, 1]] : [[-2, 0, 1], [1, 0, 2]];
      if (Math.abs(t) < 2) return /** @type {[number, number, number][]} */ ([0, 1, 2].map((k) => [2 * Math.cos((Math.acos(t / 2) + 2 * Math.PI * k) / 3), 0, 1])).sort((a, b) => a[0] - b[0]);
      const s = Math.sqrt(t * t / 4 - 1), r = Math.cbrt(t / 2 + s) + Math.cbrt(t / 2 - s), q = Math.sqrt(3 * r * r - 12) / 2; return [[r, 0, 1], [-r / 2, q, 1], [-r / 2, -q, 1]];
    },
  },
  sum: { name: 'x + 1/x', poles: '[0] + [∞]', degree: 2, f: (x) => x + 1 / x, at: (t) => pair(t, 1) },
  square: { name: 'x²', poles: '2 [∞]', degree: 2, f: (x) => x * x, at: (t) => pair(0, -t) },
};
/** The roots of x² − sx + p. @param {number} s @param {number} p @returns {[number, number, number][]} */
function pair(s, p) { const d = s * s - 4 * p, r = Math.sqrt(Math.abs(d)) / 2; return d === 0 ? [[s / 2, 0, 2]] : d > 0 ? [[s / 2 - r, 0, 1], [s / 2 + r, 0, 1]] : [[s / 2, r, 1], [s / 2, -r, 1]]; }
export const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };
/** The line through two points of the plane and the parabola y = x² − 1 or the line y = 1: common points with multiplicity in ℂ², at infinity, and the number of the class. @param {string} k @param {Pt} A @param {Pt} B */
export function common(k, A, B) {
  const [dx, dy] = [B[0] - A[0], B[1] - A[1]], n = k === 'line' ? 1 : 2; if (k === 'line') return dy ? { n, proper: true, plane: /** @type {[number, number, number][]} */ ([[A[0] + ((1 - A[1]) * dx) / dy, 0, 1]]), far: 0 } : { n, proper: A[1] !== 1, plane: [], far: +(A[1] !== 1) };
  if (!dx) return { n, proper: true, plane: /** @type {[number, number, number][]} */ ([[A[0], 0, 1]]), far: 1 }; const m = dy / dx; return { n, proper: true, plane: pair(m, m * A[0] - A[1] - 1), far: 0 };
}
/** The number of dH − mE with itself on the plane blown up in one point. @param {number} d @param {number} m */
export const selfNumber = (d, m) => d * d - m * m;
/** The Euler characteristic of O(d) on the plane, and the dimensions of H⁰ and H². @param {number} d */
export const euler = (d) => { const c = (d + 1) * (d + 2) / 2 + 0; return { chi: c, h0: d >= 0 ? c : 0, h2: d <= -3 ? c : 0 }; };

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
    /** @param {string} key @param {string} label @param {Pt} z @param {any} o @param {(z: Pt) => void} move */
    drag(key, label, z, { ok, say, c = 'yellow', ...o }, move) { const back = (/** @type {Pt} */ w) => /** @type {Pt} */ ([w[0] + ox, w[1] + oy]); P.drag(key, label, at(z), { ...o, color: paint(c), ok: (/** @type {Pt} */ w) => ok(back(w)), say: (/** @type {Pt} */ w) => say(back(w)) }, (/** @type {Pt} */ w) => move(back(w))); },
  };
}
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

/** A whole number times a letter. @param {number} n @param {string} q @param {string} [minus] */
const term = (n, q, minus = '−') => (n ? `${n < 0 ? minus : ''}${Math.abs(n) === 1 ? '' : Math.abs(n)}${q}` : '0');

export const FIGURES = {
  // The points where a rational function has the value t.
  level: {
    height: 320, last: 270,
    desc: 'The graph of a rational function f and the horizontal line at height t. The points under the crossings are the points with f = t. The text also lists the points that are not real.',
    draw(fig) {
      const V = view(fig, 150, 145, 42, [0, 0], 3, 3); let k = 'cubic', t = 1; const change = () => { goals.update(); draw(); }, show = fig.choice('le-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), M = () => MAPS[k], C = () => M().at(t);
      const put = (/** @type {[number, number, number]} */ [x, y, m]) => `${m > 1 ? m + ' ' : ''}[${y ? `${Math.abs(x) < 0.005 ? '' : num(x) + (y > 0 ? ' + ' : ' − ')}${Math.abs(x) < 0.005 && y < 0 ? '−' : ''}${Math.abs(y) === 1 ? '' : num(Math.abs(y))}i` : num(x)}]`;
      function draw() {
        show(); fig.clear(); V.frame(); for (const [a, b] of k === 'sum' ? [[-3, -0.01], [0.01, 3]] : [[-3, 3]]) V.path(Array.from({ length: 601 }, (_, i) => { const x = a + ((b - a) * i) / 600; return /** @type {Pt} */ ([x, M().f(x)]); }), { stroke: paint('blue'), 'stroke-width': 2.5 });
        V.path([[-3, t], [3, t]], { stroke: paint('yellow'), 'stroke-width': 1.5 }); for (const [x, y, m] of C()) if (!y) { V.path([[x, t], [x, 0]], { stroke: paint('pink'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); V.dot([x, 0], m > 1 ? 8 : 5, 'pink'); }
        V.drag('t', 'the height t', [-2.6, t], { vert: true, step: 0.5, r: 8, ok: (/** @type {Pt} */ z) => Math.abs(z[1]) < 2.51, say: (/** @type {Pt} */ z) => `t = ${num(z[1])}` }, (/** @type {Pt} */ z) => { t = z[1]; change(); });
        const l = lines(fig, 312), c = C(); l(48, `f = ${M().name}`, bold('blue')); l(72, `t = ${num(t)}`, bold('yellow')); l(108, 'the cycle of f = t:'); c.forEach((q, i) => l(132 + 24 * i, `${i ? '+ ' : ''}${put(q)}`, bold(q[1] ? 'violet' : 'pink'))); l(216, `degree ${c.reduce((s, q) => s + q[2], 0)}`, BOLD); l(252, `poles: ${M().poles}`);
      }
      const setup = () => { k = 'cubic'; t = 1; };
      const goals = fig.goals({
        state: () => [k, t],
        targets: [
          { goal: 'Find a cycle with a point that counts twice.', setup, check: () => C().some((q) => q[2] > 1) || 'all points count once.', hint: 'Move $t$ to the height of a maximum or a minimum.', why: 'There the graph touches the line. The function $f-t$ has a double zero, so the order of the zero is the coefficient of the point.' },
          { goal: 'Find a cycle in which no point is real.', setup, check: () => C().every((q) => q[1]) || 'there is a real point.', hint: 'Choose a function of degree $2$.', why: 'The points did not vanish, they are complex. The number of points with multiplicity stays $2$. This is why we work over $\\mathbb C$.' },
          { goal: 'Take $f=x^3-3x$. Find $t$ whose cycle has a degree other than $3$.', setup, impossible: true, check: () => (k !== 'cubic' ? 'choose the function $x^3-3x$.' : 'the degree is $3$.'), why: 'The equation $x^3-3x-t=0$ has three complex solutions with multiplicity. All these cycles are rationally equivalent, and rationally equivalent cycles on $\\mathbb P^1$ have the same degree.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Curves in the plane after removing one or two curves.
  remove: {
    height: 210, last: 190,
    desc: 'The degrees 0 to 9 of curves in the plane. The number in each cell is the class in the complement of the removed curves. Green cells are the class 0.',
    draw(fig) {
      const P = fig.plane(290, 72, 1, 220, 56, true), S = ['d', 'e'].map((q, i) => slider(fig, 're-' + q, i ? 0 : 2, () => change())); const change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), g = () => gcd(v()[0], v()[1]);
      function draw() {
        S.forEach((s) => s.show(s.v || 'none')); fig.clear(); const n = g(); for (let i = 0; i < 10; i++) { const x = -198 + 44 * i, r = i % n; P.text([x, 38], num(i), THICK, 0, 5); P.path(corners(x - 19, -22, 38, 38), { close: 1, stroke: paint(r ? 'line' : 'green'), 'stroke-width': r ? 1.5 : 2.5, fill: r ? 'var(--inset)' : wash('green', 16) }); P.text([x, -3], num(r), r ? mid('mute') : THICK, 0, 5); }
        fig.write(290, 124, 'above: degree, in the cell: class', {}); fig.write(290, 156, n === 1 ? 'A_1(U) = 0' : `A_1(U) = ℤ/${n}`, thick('green')); fig.write(290, 184, n === 1 ? 'every curve in U has the class 0' : `curves of degree ${n} have the class 0`, {});
      }
      const setup = () => { S.forEach((s, i) => { s.v = i ? 0 : 2; }); }, now = () => (g() === 1 ? 'now $A_1(U)=0$.' : `now $A_1(U)=\\mathbb Z/${g()}$.`);
      const goals = fig.goals({
        state: v,
        targets: [
          { goal: 'Make $A_1(U)=\\mathbb Z/3$.', setup, check: () => g() === 3 || now(), hint: 'Remove a curve of degree $3$.', why: 'A curve of degree $3$ becomes $0$ if we remove it, and with it all multiples of $3$ in $A_1(\\mathbb P^2)=\\mathbb Z$. With a second curve the largest common divisor of the degrees must be $3$.' },
          { goal: 'Make $A_1(U)=0$ without removing a line.', setup, check: () => (v().includes(1) ? 'you remove a line.' : g() === 1 || now()), hint: 'Remove two curves whose degrees have no common divisor.', why: 'For example the degrees $2$ and $3$. The difference $3-2=1$ is $0$ too, so a line has the class $0$.' },
          { goal: 'Make $A_1(U)$ infinite.', setup, impossible: true, check: now, why: 'We remove at least one curve, of degree $d\\ge1$. So the number $d$ becomes $0$, and at most $d$ different classes remain.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Common points and the class of the intersection.
  proper: {
    height: 320, last: 246,
    desc: 'A blue curve and the yellow line through two points. Pink points are common points. The text compares the number of points with the number that the classes give.',
    draw(fig) {
      const V = view(fig, 150, 145, 38, [0, 0], 3.3, 3.3), FIRST = /** @type {Pt[]} */ ([[-2, 0], [2, 1]]); let k = 'parabola', Q = FIRST.map((q) => /** @type {Pt} */ ([...q])); const change = () => { goals.update(); draw(); }, show = fig.choice('pr-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), R = () => common(k, Q[0], Q[1]), F = (/** @type {number} */ x) => (k === 'line' ? 1 : x * x - 1);
      function draw() {
        show(); fig.clear(); V.frame(); const r = R(), [A, B] = Q, N = /** @type {Pt} */ ([B[1] - A[1], A[0] - B[0]]); if (r.proper) V.path(Array.from({ length: 401 }, (_, i) => { const x = -3.3 + (6.6 * i) / 400; return /** @type {Pt} */ ([x, F(x)]); }), { stroke: paint('blue'), 'stroke-width': 2.5 });
        V.line(N, N[0] * A[0] + N[1] * A[1], { stroke: paint('yellow'), 'stroke-width': r.proper ? 2 : 3.5 }); if (!r.proper) V.path([[-3.3, 1], [3.3, 1]], { stroke: paint('blue'), 'stroke-width': 3.5, 'stroke-dasharray': '10 10' });
        for (const [x, y, m] of r.plane) if (!y && V.inside([x, F(x)])) V.dot([x, F(x)], m > 1 ? 9 : 6, 'pink');
        Q.forEach((q, i) => V.drag('AB'[i], `the point ${'AB'[i]} of the yellow line`, q, { step: 1, r: 7, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) < 2.01 && Math.abs(z[1]) < 2.01 && (z[0] !== Q[1 - i][0] || z[1] !== Q[1 - i][1]), say: (/** @type {Pt} */ z) => `(${num(z[0])}, ${num(z[1])})` }, (/** @type {Pt} */ z) => { Q[i] = z; change(); }));
        const l = lines(fig, 312), dim = r.plane.some((q) => q[2] > 1); if (!r.proper) { l(48, 'the two lines are equal', bold('pink')); l(84, 'common points: infinitely many'); l(108, 'not proper', BOLD); } else { l(48, `points in ℂ²: ${r.plane.length}`, bold('pink')); l(72, dim ? 'it counts twice' : r.plane.some((q) => q[1]) ? 'they are not real' : ' '); l(108, `points at infinity: ${r.far}`); l(144, `with multiplicity: ${r.plane.reduce((s, q) => s + q[2], 0) + r.far}`, BOLD); }
        l(204, k === 'line' ? 'class: 1 · 1 = 1' : 'class: 2 · 1 = 2', bold('green'));
        l(228, k === 'line' ? 'line · line' : 'conic · line');
      }
      const setup = () => { k = 'parabola'; Q = FIRST.map((q) => /** @type {Pt} */ ([...q])); };
      const goals = fig.goals({
        state: () => [k, Q],
        targets: [
          { goal: 'Take the parabola. Make only one common point in $\\mathbb C^2$.', setup, check: () => (k !== 'parabola' ? 'choose the parabola.' : R().plane.length === 1 || 'there are two common points.'), hint: 'Try a tangent, or a vertical line.', why: 'A tangent has one point of multiplicity $2$. A vertical line has one point in $\\mathbb C^2$ and one at infinity. The number of the classes is $2$ in both cases.' },
          { goal: 'Take the two lines. Make infinitely many common points.', setup, check: () => (k !== 'line' ? 'choose the two lines.' : !R().proper || 'there is one common point.'), hint: 'The blue line has the equation $y=1$.', why: 'Now the common points do not give the number. But we can move one of the lines without changing its class. Then there is one common point.' },
          { goal: 'Take the two lines in different positions, so that they have no common point in $\\mathbb P^2$.', setup, impossible: true, check: () => (k !== 'line' ? 'choose the two lines.' : !R().proper ? 'the lines are equal.' : R().far ? 'they meet at infinity.' : 'they meet in $\\mathbb C^2$.'), why: 'Parallel lines have a common point at infinity. The product of the classes is $1$ for all positions.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Classes on P¹ × P¹.
  quadric: {
    height: 300, last: 210,
    desc: 'The product of two projective lines. The blue curve C consists of a vertical and b horizontal lines, the yellow curve D of c vertical and d horizontal lines. The pink points are the common points of C and D.',
    draw(fig) {
      const P = fig.plane(150, 135, 1, 120, 120, true), FIRST = [1, 1, 1, 1], S = ['a', 'b', 'c', 'd'].map((q, i) => slider(fig, 'qu-' + q, FIRST[i], () => change())); const change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), N = () => { const [a, b, c, d] = v(); return a * d + b * c; };
      const says = (/** @type {number} */ a, /** @type {number} */ b) => [[a, 'v'], [b, 'w']].filter(([n]) => n).map(([n, q]) => `${n === 1 ? '' : n}${q}`).join(' + ') || '0';
      function draw() {
        S.forEach((s) => s.show(s.v)); fig.clear(); P.path(corners(-115, -115, 230, 230), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); const [a, b, c, d] = v(), at = (/** @type {number} */ i, /** @type {number} */ second) => [-14, -72, 44][i] + (second ? 29 : 0), row = (/** @type {number} */ n, /** @type {number} */ s) => Array.from({ length: n }, (_, i) => at(i, s));
        const X = row(a, 0), Y = row(b, 0), Z = row(c, 1), W = row(d, 1); for (const [L, M, q] of /** @type {[number[], number[], string][]} */ ([[X, Y, 'blue'], [Z, W, 'yellow']])) { L.forEach((x) => P.path([[x, -115], [x, 115]], { stroke: paint(q), 'stroke-width': 2.5 })); M.forEach((y) => P.path([[-115, y], [115, y]], { stroke: paint(q), 'stroke-width': 2.5 })); }
        for (const x of X) for (const y of W) P.dot([x, y], 6, paint('pink')); for (const x of Z) for (const y of Y) P.dot([x, y], 6, paint('pink'));
        const l = lines(fig, 312); l(60, `C = ${says(a, b)}`, bold('blue')); l(84, `D = ${says(c, d)}`, bold('yellow')); l(126, 'C · D = ad + bc'); l(150, `= ${a}·${d} + ${b}·${c}`); l(174, `= ${N()}`, bold('pink')); l(204, a === c && b === d ? 'C and D have the same class' : 'C and D have different classes');
      }
      const setup = () => { S.forEach((s, i) => { s.v = FIRST[i]; }); }, same = () => (v()[0] === v()[2] && v()[1] === v()[3]) || 'the classes are different.', now = () => `$C\\cdot D=${N()}$.`;
      const goals = fig.goals({
        state: v,
        targets: [
          { goal: 'Make $C\\cdot D=5$.', setup, check: () => N() === 5 || now(), hint: 'For example $5=3+2$.', why: 'Two vertical lines have no common point, so $v\\cdot v=0$ and also $w\\cdot w=0$. A vertical and a horizontal line meet once, so $v\\cdot w=1$. This gives $ad+bc$.' },
          { goal: 'Give $C$ and $D$ the same class, with $C\\cdot D=4$.', setup, check: () => (same() !== true ? same() : N() === 4 || now()), hint: 'With $c=a$ and $d=b$ the number is $2ab$.', why: 'For example $a=1$ and $b=2$. This number is also called the self-intersection of the class. We compute it with two different curves of the same class.' },
          { goal: 'Give $C$ and $D$ the same class, with $C\\cdot D=3$.', setup, impossible: true, check: () => (same() !== true ? same() : now()), why: 'The self-intersection of $av+bw$ is $2ab$, and this is always even. So no curve on $\\mathbb P^1\\times\\mathbb P^1$ has the self-intersection $3$ or $1$. On $\\mathbb P^2$ a line has $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Classes on the plane blown up in one point.
  blowup: {
    height: 300, last: 230,
    desc: 'Lines in the plane and the pink point p that is blown up. The blue curve has the degree d and passes m times through p. A ring round p stands for the curve E.',
    draw(fig) {
      const V = view(fig, 150, 135, 40, [0, 0], 2.9, 2.9), S = ['d', 'm'].map((q, i) => slider(fig, 'bl-' + q, i ? 0 : 1, () => change())); const change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), N = () => selfNumber(v()[0], v()[1]), real = () => v()[1] <= v()[0] && (v()[0] > 0 || v()[1] !== 0);
      const TURN = [0.35, 1.3, 2.3], AWAY = /** @type {[number, number][]} */ ([[2.9, 1.3], [0.9, 1.5], [2, -1.4], [1.55, -1.7]]);
      const says = () => { const [d, m] = v(), a = d ? `${d === 1 ? '' : d}ℓ` : '', b = m ? `${Math.abs(m) === 1 ? '' : Math.abs(m)}E` : ''; return a && b ? `${a} ${m > 0 ? '−' : '+'} ${b}` : a || (b ? (m > 0 ? '−' : '') + b : '0'); };
      function draw() {
        S.forEach((s) => s.show(num(s.v))); fig.clear(); const [d, m] = v(), st = { stroke: paint('blue'), 'stroke-width': 2.5 }; V.P.path([[-2.9, -2.9], [2.9, -2.9], [2.9, 2.9], [-2.9, 2.9]], { close: 1, fill: 'var(--inset)', stroke: paint('line') });
        if (real()) { const n = Math.max(m, 0); TURN.slice(0, n).forEach((t) => V.line([-Math.sin(t), Math.cos(t)], 0, st)); AWAY.slice(0, d - n).forEach(([t, c]) => V.line([-Math.sin(t), Math.cos(t)], c, st)); if (m < 0) V.P.ring([0, 0], 0.42, { stroke: paint('blue'), 'stroke-width': 3 }); }
        V.dot([0, 0], 6, 'pink'); const l = lines(fig, 312); l(48, `C = ${says()}`, bold('blue')); l(72, real() ? 'this is the class of a curve' : d || m ? 'no curve has this class' : 'the class 0', bold(real() ? 'green' : 'mute')); l(114, `C · E = ${num(m)}`); l(150, 'C · C = d² − m²'); l(174, `= ${d * d} − ${m * m}`); l(198, `= ${num(N())}`, bold('pink'));
      }
      const setup = () => { S.forEach((s, i) => { s.v = i ? 0 : 1; }); }, now = () => `$C\\cdot C=${N()}$.`;
      const goals = fig.goals({
        state: v,
        targets: [
          { goal: 'Find the class of a curve with $C\\cdot C=0$.', setup, check: () => (!real() ? 'no curve has this class.' : N() === 0 || now()), hint: 'Take a line through $p$.', why: 'For $d=m=1$ this is a line through $p$. Two different lines through $p$ meet only in $p$. In the blow-up they meet $E$ in different points, so they have no common point any more. The class $\\ell+E$ has the number $0$ too, because $1+2\\cdot0-1=0$.' },
          { goal: 'Find the class of a curve with $C\\cdot C=-1$.', setup, check: () => (!real() ? 'no curve has this class.' : N() === -1 || now()), hint: 'Which curve lies over the point $p$?', why: 'This is $E$ itself, with $d=0$ and $m=-1$. No other curve has the same class. If there were one, both would have a number of common points that is not negative. So $E$ is alone in its class.' },
          { goal: 'Make $C\\cdot C=2$.', setup, impossible: true, check: now, why: 'We need $(d-m)(d+m)=2$. The factors differ by $2m$, so both are even or both are odd. If both are even, the product is a multiple of $4$. If both are odd, it is odd.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Chern classes of a sum of two line bundles on the plane.
  bundle: {
    height: 300, last: 234,
    desc: 'Two line bundles O(a) and O(b) on the plane. A section of O(a) with a ≥ 0 vanishes on a blue curve of degree a, a section of O(b) on a yellow curve of degree b. A pink point is a common zero.',
    draw(fig) {
      const V = view(fig, 150, 135, 40, [0, 0], 2.9, 2.9), S = ['a', 'b'].map((q) => slider(fig, 'bu-' + q, 1, () => change())); const change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), OFF = [0, 1.5, -1.5], TILT = [0.14, -0.1, 0.08];
      const poly = () => { const [a, b] = v(), t = (/** @type {number} */ c, /** @type {string} */ q) => (c ? ` ${c < 0 ? '−' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}${q}` : ''); return `1${t(a + b, 'h')}${t(a * b, 'h²')}`; };
      function draw() {
        S.forEach((s) => s.show(num(s.v))); fig.clear(); const [a, b] = v(); V.P.path([[-2.9, -2.9], [2.9, -2.9], [2.9, 2.9], [-2.9, 2.9]], { close: 1, fill: 'var(--inset)', stroke: paint('line') });
        for (let i = 0; i < a; i++) V.line([-TILT[i], 1], OFF[i], { stroke: paint('blue'), 'stroke-width': 2.5 }); for (let j = 0; j < b; j++) V.line([1, TILT[j]], OFF[j], { stroke: paint('yellow'), 'stroke-width': 2.5 });
        for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const s = TILT[i], u = TILT[j], x = (OFF[j] - u * OFF[i]) / (1 + s * u); V.dot([x, OFF[i] + s * x], 6, 'pink'); }
        const l = lines(fig, 312), neg = Math.min(a, b) < 0; l(48, `E = O(${num(a)}) ⊕ O(${num(b)})`, BOLD); l(90, 'c(E) = (1 + ah)(1 + bh)'); l(114, `= ${poly()}`, bold('green')); l(156, `c_1(E) = ${term(a + b, 'h')}`); l(180, `c_2(E) = ${term(a * b, 'h²')}`); l(222, neg ? 'a negative degree has no curves' : `common zeros: ${a * b}`, bold(neg ? 'mute' : 'pink'));
      }
      const setup = () => { S.forEach((s) => { s.v = 1; }); }, now = () => { const [a, b] = v(); return `$c_1=${term(a + b, 'h', '-')}$ and $c_2=${term(a * b, 'h^2', '-')}$.`; }, is = (/** @type {number} */ p, /** @type {number} */ q) => v()[0] + v()[1] === p && v()[0] * v()[1] === q;
      const goals = fig.goals({
        state: v,
        targets: [
          { goal: 'Make $c_1(E)=0$, but $c_2(E)\\ne0$.', setup, check: () => (v()[0] + v()[1] === 0 ? v()[0] !== 0 || '$c_2(E)=0$.' : now()), hint: 'The two degrees have opposite signs.', why: 'For example $\\mathcal O(1)\\oplus\\mathcal O(-1)$ with $c=1-h^2$. The first Chern class is $0$ as for a trivial bundle, but the second one shows that the bundle is not trivial.' },
          { goal: 'Make $c(E)=1+h-6h^2$.', setup, check: () => is(1, -6) || now(), hint: 'The sum of the degrees is $1$, the product is $-6$.', why: 'We factor $1+h-6h^2=(1+3h)(1-2h)$. So for a sum of line bundles the Chern classes determine the degrees.' },
          { goal: 'Make $c(E)=1+3h+3h^2$. This is the class of the tangent bundle of $\\mathbb P^2$.', setup, impossible: true, check: now, why: 'The degrees would be solutions of $x^2-3x+3=0$. But this equation has the discriminant $-3$. So the tangent bundle of $\\mathbb P^2$ is not a direct sum of two line bundles.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Euler characteristic of O(d) on the plane.
  euler: {
    height: 300, last: 258,
    desc: 'The dots stand for a basis of the sections of O(d) on the plane, the monomials of degree d. For d ≤ −3 they stand for a basis of the second cohomology group.',
    draw(fig) {
      const P = fig.plane(150, 135, 1, 115, 115, true), D = slider(fig, 'eu-d', 1, () => change()); const change = () => { goals.update(); draw(); }, X = () => euler(D.v);
      function draw() {
        D.show(num(D.v)); fig.clear(); const d = D.v, x = X(), n = d >= 0 ? d : -d - 3, c = d >= 0 ? 'blue' : 'violet'; if (n > 0) P.path([[-23 * n, -20 * n], [23 * n, -20 * n], [0, 20 * n]], { close: 1, stroke: paint('line'), 'stroke-width': 1.5 }); for (let j = 0; j <= n; j++) for (let i = 0; i <= n - j; i++) P.dot([-23 * n + 46 * i + 23 * j, -20 * n + 40 * j], 8, paint(c)); if (n < 0) P.text([0, 0], 'no cohomology', mid('mute'), 0, 5);
        const l = lines(fig, 312); l(48, `O(${num(d)})`, BOLD); l(90, `dim H⁰ = ${x.h0}`, bold('blue')); l(114, `dim H² = ${x.h2}`, bold('violet')); l(156, 'χ = d²/2 + 3d/2 + 1'); l(180, `= ${num(d * d / 2)} ${d < 0 ? '−' : '+'} ${num(Math.abs(3 * d / 2))} + 1`); l(204, `= ${x.chi}`, bold('green')); l(246, 'H¹ = 0 for all d');
      }
      const setup = () => { D.v = 1; }, now = () => `$\\chi=${X().chi}$.`;
      const goals = fig.goals({
        state: () => D.v,
        targets: [
          { goal: 'Find $d$ with $\\chi(\\mathcal O(d))=0$.', setup, check: () => X().chi === 0 || now(), hint: 'Factor $\\frac{d^2}2+\\frac{3d}2+1$.', why: 'It is $\\frac12(d+1)(d+2)$, so it vanishes for $d=-1$ and $d=-2$. For these two $d$ all cohomology groups of $\\mathcal O(d)$ are $0$.' },
          { goal: 'Find $d\\lt0$ with $\\chi(\\mathcal O(d))=6$.', setup, check: () => (D.v >= 0 ? '$d$ is not negative.' : X().chi === 6 || now()), hint: 'The positive solution is $d=2$. The values are symmetric about $-\\frac32$.', why: 'This is $d=-5$. The symmetry $d\\mapsto-3-d$ is Serre duality: $H^2(\\mathcal O(d))$ is dual to $H^0(\\mathcal O(-3-d))$.' },
          { goal: 'Find $d$ with $\\chi(\\mathcal O(d))=2$.', setup, impossible: true, check: now, why: 'We would need $(d+1)(d+2)=4$. But the products of two neighbouring whole numbers are $0,2,6,12,20,\\dots$. So the values are $0,1,3,6,10,\\dots$, and $2$ is not among them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
