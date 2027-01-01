// ABOUTME: The figures of the page on tropical geometry: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/tropic-planes.mjs for the live figures.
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
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [Math.abs(a), Math.abs(b)]; while (y) [x, y] = [y, x % y]; return x; };
/** The zeros of min(a, b + x, c + 2x) with their multiplicities. @param {number} a @param {number} b @param {number} c */
export const bends = (a, b, c) => (2 * b < a + c ? [{ x: b - c, m: 1 }, { x: a - b, m: 1 }] : [{ x: (a - c) / 2, m: 2 }]);
/** A term a + i·x + j·y of a tropical polynomial. @typedef {{ a: number, i: number, j: number }} Term */
/** The edges of a tropical curve inside the square |x|, |y| ≤ R: both ends, the weight, and the two terms on its sides. @param {Term[]} T @param {number} R */
export const edges = (T, R) => { /** @type {{ p: [number, number], q: [number, number], w: number, s: Term, t: Term }[]} */ const E = []; T.forEach((s, m) => T.slice(m + 1).forEach((t) => { const di = s.i - t.i, dj = s.j - t.j, n = di * di + dj * dj, k = (t.a - s.a) / n, P = [di * k, dj * k], D = [-dj, di]; let lo = -Infinity, hi = Infinity; const cut = (/** @type {number} */ c, /** @type {number} */ d) => { if (Math.abs(d) < 1e-12) { if (c < -1e-9) hi = -Infinity; } else if (d > 0) lo = Math.max(lo, -c / d); else hi = Math.min(hi, -c / d); }; for (const r of T) if (r !== s && r !== t) cut(r.a - s.a + (r.i - s.i) * P[0] + (r.j - s.j) * P[1], (r.i - s.i) * D[0] + (r.j - s.j) * D[1]); for (const g of [1, -1]) for (const c of [0, 1]) cut(R + g * P[c], g * D[c]); if (hi - lo < 1e-9) return; const at = (/** @type {number} */ u) => /** @type {[number, number]} */ ([P[0] + u * D[0], P[1] + u * D[1]]), e = { p: at(lo), q: at(hi), w: gcd(di, dj), s, t }, mid = [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2], o = E.findIndex((f) => Math.hypot((f.p[0] + f.q[0]) / 2 - mid[0], (f.p[1] + f.q[1]) / 2 - mid[1]) < 1e-9); if (o < 0) E.push(e); else if (E[o].w < e.w) E[o] = e; })); return E; };
/** The corners of such a curve: the ends of its edges that do not lie on the border of the square. @param {ReturnType<typeof edges>} E @param {number} R */
export const corners2 = (E, R) => { /** @type {[number, number][]} */ const C = []; for (const e of E) for (const z of [e.p, e.q]) if (Math.max(Math.abs(z[0]), Math.abs(z[1])) < R - 1e-6 && !C.some((c) => Math.hypot(c[0] - z[0], c[1] - z[1]) < 1e-6)) C.push(z); return C; };
/** The conic with the coefficients 4 at the corners and p, q, r in between. @param {number} p @param {number} q @param {number} r @returns {Term[]} */
export const conic = (p, q, r) => [{ a: 4, i: 0, j: 0 }, { a: p, i: 1, j: 0 }, { a: 4, i: 2, j: 0 }, { a: q, i: 0, j: 1 }, { a: r, i: 1, j: 1 }, { a: 4, i: 0, j: 2 }];
/** The conic of the figure with the line. @type {Term[]} */
export const FIXED = [{ a: 6, i: 0, j: 0 }, { a: 5, i: 1, j: 0 }, { a: 8, i: 2, j: 0 }, { a: 5, i: 0, j: 1 }, { a: 2, i: 1, j: 1 }, { a: 8, i: 0, j: 2 }];
/** The stable common points of that conic and the line with the corner (s, t), with multiplicities. @param {number} s @param {number} t */
export const meet = (s, t) => { const e = 1e-5, line = (/** @type {number} */ x, /** @type {number} */ y) => [{ a: -x, i: 1, j: 0 }, { a: -y, i: 0, j: 1 }, { a: 0, i: 0, j: 0 }], A = edges(FIXED, 50), B = edges(line(s + e, t + 0.37 * e), 49), /** @type {{ x: number, y: number, m: number }[]} */ out = []; for (const f of A) for (const g of B) { const u = [f.q[0] - f.p[0], f.q[1] - f.p[1]], v = [g.q[0] - g.p[0], g.q[1] - g.p[1]], d = u[0] * v[1] - u[1] * v[0]; if (Math.abs(d) < 1e-7) continue; const w = [g.p[0] - f.p[0], g.p[1] - f.p[1]], a = (w[0] * v[1] - w[1] * v[0]) / d, b = (w[0] * u[1] - w[1] * u[0]) / d; if (a < 0 || a > 1 || b < 0 || b > 1) continue; const m = Math.abs((f.s.i - f.t.i) * (g.s.j - g.t.j) - (f.s.j - f.t.j) * (g.s.i - g.t.i)), x = Math.round(1e3 * (f.p[0] + a * u[0])) / 1e3, y = Math.round(1e3 * (f.p[1] + a * u[1])) / 1e3, o = out.find((z) => Math.hypot(z.x - x, z.y - y) < 0.01); if (o) o.m += m; else out.push({ x, y, m }); } return out; };
/** How often 2 divides the numerator minus how often it divides the denominator. @param {number} n @param {number} d */
export const val2 = (n, d) => { let k = 0, a = n, b = d; while (a % 2 === 0) { a /= 2; k += 1; } while (b % 2 === 0) { b /= 2; k -= 1; } return k; };
/** The roads of the small graph on A, B, C, D. */
export const ROADS = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]];
/** One place sends a coin along each of its roads. @param {number[]} d @param {number} v */
export const pay = (d, v) => { const c = d.slice(); for (const [a, b] of ROADS) { if (a === v) { c[a] -= 1; c[b] += 1; } if (b === v) { c[b] -= 1; c[a] += 1; } } return c; };
/** @type {Record<string, number[]>} */
export const STARTS = { '1': [-2, 2, 1, 1], '2': [-2, 3, 1, -1], '3': [-2, 2, 0, 1] };
/** The multiplicity of a corner with the directions u and v. @param {number[]} u @param {number[]} v */
export const multiplicity = (u, v) => Math.abs(u[0] * v[1] - u[1] * v[0]);
export const weight = (/** @type {number[]} */ u) => gcd(u[0], u[1]);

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
const big = (/** @type {number | bigint} */ x) => String(x).replace('-', '−').replace(/\B(?=(\d{3})+$)/g, ' '), frac = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return a === 0 ? '0' : b / x === 1 ? String(a / x) : `${a / x}/${b / x}`; };
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
const sup = (/** @type {number | string} */ n) => [...String(n)].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])).join('');
export const FIGURES = {
  // Where are the zeros of a tropical polynomial?
  bends: {
    height: 300, last: 250,
    desc: 'A line with bends, the smallest of three straight lines.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'tq-a', 0, () => change()), B = slider(fig, 'tq-b', 3, () => change()), C = slider(fig, 'tq-c', 0, () => change()); const change = () => { goals.update(); draw(); }; const Z = () => bends(A.v, B.v, C.v);
      function draw() {
        A.show(neg(A.v)); B.show(neg(B.v)); C.show(neg(C.v)); fig.clear(); frame(P, 142, 126); const u = 18, v = 11, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([u * x, 40 + v * y]); P.path([at(-7.6, 0), at(7.6, 0)], { stroke: paint('mute') }); P.path([[0, -122], [0, 122]], { stroke: paint('mute') }); const L = [[A.v, 0], [B.v, 1], [C.v, 2]], clip = (/** @type {number} */ x) => Math.min(...L.map(([a, k]) => a + k * x)); for (const [a, k] of L) { const xs = range(-150, 150).map((i) => i / 20).filter((x) => a + k * x < 7.3 && a + k * x > -14.6); P.path([at(xs[0], a + k * xs[0]), at(/** @type {number} */ (xs.at(-1)), a + k * /** @type {number} */ (xs.at(-1)))], { stroke: paint('blue'), 'stroke-dasharray': '4 4' }); }
        const xs = [-7.5, ...Z().map((z) => z.x), 7.5].filter((x) => clip(x) > -14.6), lo = range(-300, 300).map((i) => i / 40).find((x) => clip(x) > -14.6) ?? -7.5; if (xs[0] > lo) xs.unshift(lo); P.path(xs.map((x) => at(x, clip(x))), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3.2 }); for (const z of Z()) P.dot(at(z.x, clip(z.x)), z.m === 2 ? 8 : 6, paint('green'));
        const l = lines(fig, 312), one = Z().length === 1; l(48, one ? 'one zero, it counts twice' : 'two zeros', bold('green')); l(72, Z().map((z) => `x = ${neg(z.x)}`).join(',  '), bold('green')); l(108, `smallest at x = 0: ${neg(clip(0))}`, START);
      }
      const start = () => { A.v = 0; B.v = 3; C.v = 0; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Make two zeros, at $-3$ and $2$.', setup: start, check: () => (Z().length === 2 && Z()[0].x === -3 && Z()[1].x === 2 || (Z().length === 1 ? 'there is only one zero.' : `the zeros are $${Z()[0].x}$ and $${Z()[1].x}$.`)), why: 'The bends lie at $b-c$ and $a-b$. So for example $a=2$, $b=0$ and $c=3$.' },
          { goal: 'Make a zero at $2$ that counts twice.', setup: start, check: () => (Z().length === 1 && Z()[0].x === 2 || (Z().length === 2 ? 'there are two zeros.' : `the zero is $${Z()[0].x}$.`)), why: '$a-c=4$, and $b$ is so large that the middle line does not touch the bent line or only touches it.' },
          { goal: 'Make the yellow line steeper after a bend than before it, if we go to the right.', setup: start, impossible: true, check: () => ('the slope only falls.'), why: 'The smallest of several lines: on the far right the line with the smallest slope wins. So the slope falls from $2$ to $0$, and it never grows.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does a tropical conic look like?
  conic: {
    height: 300, last: 250,
    desc: 'A curve made of straight pieces, and a triangle that is cut into parts.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'tq-p', 3, () => change()), B = slider(fig, 'tq-q', 3, () => change()), C = slider(fig, 'tq-r', 3, () => change()), R = 6.4; const change = () => { goals.update(); draw(); }; const E = () => edges(conic(A.v, B.v, C.v), R), N = () => corners2(E(), R).length;
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); C.show(String(C.v)); fig.clear(); frame(P, 142, 126); const k = 13, at = (/** @type {[number, number]} */ z) => /** @type {Pt} */ ([-52 + k * z[0], k * z[1]]), e = E(), T = conic(A.v, B.v, C.v), S = (/** @type {Term} */ t) => /** @type {Pt} */ ([56 + 34 * t.i, -34 + 34 * t.j]), used = new Set(e.flatMap((x) => [`${x.s.i}${x.s.j}`, `${x.t.i}${x.t.j}`]));
        for (const x of e) { P.path([at(x.p), at(x.q)], { stroke: paint(x.w > 1 ? 'pink' : 'blue'), 'stroke-width': x.w > 1 ? 5 : 2.6 }); P.path([S(x.s), S(x.t)], { stroke: paint(x.w > 1 ? 'pink' : 'blue'), 'stroke-width': x.w > 1 ? 4 : 2 }); } for (const c of corners2(e, R)) P.dot(at(c), 4.5, paint('green')); for (const t of T) { const on = used.has(`${t.i}${t.j}`), c = S(t); P.dot(c, 10, on ? paint('yellow') : 'var(--inset)'); if (!on) ring(P, c, 10, { fill: 'none', stroke: paint('mute') }); P.text(c, String(t.a), { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : paint('mute') }, 0, 5); }
        const l = lines(fig, 312), d = e.filter((x) => x.w > 1).length; l(48, `corners: ${N()}`, bold('green')); l(72, d ? `thick edges: ${d}` : 'no thick edges', d ? bold('pink') : START);
      }
      const start = () => { A.v = 3; B.v = 3; C.v = 3; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Make exactly two thick edges.', setup: start, check: () => (E().filter((e) => e.w > 1).length === 2 || `the number of thick edges is $${E().filter((e) => e.w > 1).length}$.`), why: 'For example the values $5$, $5$ and $0$. A point in the middle of a side whose number is too large is not used. Then the side is not cut, and the edge that belongs to it is thick.' },
          { goal: 'Make a conic with a single corner.', setup: start, check: () => (N() === 1 || `there are $${N()}$ corners.`), why: 'All three numbers are at least $4$. Then the triangle is not cut. The three rays are thick: this is a line that counts twice.' },
          { goal: 'Make five corners.', setup: start, impossible: true, check: () => (`there are $${N()}$ corners.`), why: 'Each corner of the curve belongs to one part of the triangle. A part has at least the area $\\frac12$, and the triangle has the area $2$. So there are at most four.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where can the point land?
  shadow: {
    height: 300, last: 250,
    desc: 'Three rays and a point on a grid.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'tq-n', 5, () => change()), B = slider(fig, 'tq-d', 3, () => change()); const change = () => { goals.update(); draw(); }; const ok = () => A.v !== 0 && A.v !== B.v, V = () => [val2(A.v, B.v), val2(B.v - A.v, B.v)], W = () => (A.v === 0 ? '$x=0$ has no exponent.' : A.v === B.v ? '$y=0$ has no exponent.' : `the point is $(${V()[0]},${V()[1]})$.`);
      function draw() {
        A.show(neg(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const k = 22; for (const i of range(-5, 5)) { P.path([[k * i, -5 * k], [k * i, 5 * k]], { stroke: paint('line') }); P.path([[-5 * k, k * i], [5 * k, k * i]], { stroke: paint('line') }); } for (const [x, y] of [[1, 0], [0, 1], [-1, -1]]) P.path([[0, 0], [5 * k * x, 5 * k * y]], { stroke: paint('blue'), 'stroke-width': 3 }); if (ok()) P.dot([k * V()[0], k * V()[1]], 8, paint('yellow'));
        const l = lines(fig, 312), f = (/** @type {number} */ n) => frac(n, B.v).replace('-', '−'); l(48, `x = ${f(A.v)}`, BOLD); l(72, `y = 1 − x = ${f(B.v - A.v)}`, BOLD); if (ok()) l(108, `exponents: (${neg(V()[0])}, ${neg(V()[1])})`, bold('yellow')); else l(108, '0 has no exponent', bold('pink'));
      }
      const start = () => { A.v = 5; B.v = 3; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Get the point $(3,0)$.', setup: start, check: () => (ok() && V()[0] === 3 && V()[1] === 0 || W()), why: 'For example $x=\\frac83$ and $y=-\\frac53$. The numerator of $x$ is divisible by $8$, and $y$ is a quotient of odd numbers.' },
          { goal: 'Get the point $(-2,-2)$.', setup: start, check: () => (ok() && V()[0] === -2 && V()[1] === -2 || W()), why: 'For example $x=\\frac54$ and $y=-\\frac14$. A denominator of $x$ is also a denominator of $1-x$.' },
          { goal: 'Get a point with two positive coordinates.', setup: start, impossible: true, check: () => (W()), why: 'Then $x$ and $y$ would both be even numbers divided by odd ones, and so would be their sum. But $x+y=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // In how many points do a line and a conic meet?
  meet: {
    height: 300, last: 250,
    desc: 'Two curves made of straight pieces, with their common points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'tq-s', -2, () => change()), B = slider(fig, 'tq-t', -3, () => change()), R = 6.4, k = 19; const change = () => { goals.update(); draw(); }; const Z = () => meet(A.v, B.v), two = () => Z().some((z) => z.m === 2);
      function draw() {
        A.show(neg(A.v)); B.show(neg(B.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number[]} */ z) => /** @type {Pt} */ ([k * z[0], k * z[1]]); for (const e of edges(FIXED, R)) P.path([at(e.p), at(e.q)], { stroke: paint('blue'), 'stroke-width': 2.6 }); for (const e of edges([{ a: -A.v, i: 1, j: 0 }, { a: -B.v, i: 0, j: 1 }, { a: 0, i: 0, j: 0 }], R)) P.path([at(e.p), at(e.q)], { stroke: paint('yellow'), 'stroke-width': 2.6 }); for (const z of Z()) { P.dot(at([z.x, z.y]), z.m > 1 ? 9 : 6, paint(z.m > 1 ? 'pink' : 'green')); }
        const l = lines(fig, 312); l(48, `common points: ${Z().length}`, BOLD); l(72, two() ? 'pink counts twice' : 'each counts once', bold(two() ? 'pink' : 'green')); l(108, `sum: ${Z().reduce((s, z) => s + z.m, 0)}`, BOLD);
      }
      const start = () => { A.v = -2; B.v = -3; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find a line with a single common point.', setup: start, check: () => (two() || 'there are two common points.'), why: 'For example with the corner at $(2,2)$. There the directions are $(1,-1)$ and $(1,1)$, and the determinant is $2$.' },
          { goal: 'Let the two curves share a whole piece, and have two common points that count.', setup: start, check: () => (!two() && Z().some((z) => z.x === A.v && z.y === B.v) || 'they do not share a piece, or only one point counts.'), why: 'For example with the corner at $(-1,3)$. We move the line a little. Then only two common points are left, near $(-1,3)$ and near $(1,3)$.' },
          { goal: 'Make the sum different from $2$.', setup: start, impossible: true, check: () => ('the sum is $2$.'), why: 'If we move the line, common points move too. They can run together at a corner, but the sum of their multiplicities stays the same. Far away it is easy to see that it is $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can everybody get out of debt?
  coins: {
    height: 300, last: 250,
    desc: 'Four places that are connected by roads, with coins or debts.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let st = '1', D = STARTS['1'].slice(), n = 0, note = ''; const change = () => { goals.update(); draw(); }; const free = () => D.every((x) => x >= 0), showS = fig.choice('tq-g', () => st, (/** @type {string} */ v) => { st = v; D = STARTS[v].slice(); n = 0; note = ''; change(); }); fig.press('tq-v', (/** @type {string} */ v) => { const c = pay(D, +v); note = ''; if (Math.max(...c.map(Math.abs)) > 12) note = 'this is too much'; else { D = c; n += 1; } change(); });
      function draw() {
        showS(); fig.clear(); frame(P, 142, 126); const X = /** @type {Pt[]} */ ([[-84, 0], [0, 84], [84, 0], [0, -84]]); for (const [a, b] of ROADS) P.path([X[a], X[b]], { stroke: paint('mute'), 'stroke-width': 2.4 }); X.forEach((c, i) => { P.dot(c, 21, paint(D[i] < 0 ? 'pink' : 'green')); P.text(c, neg(D[i]), { ...NUM, 'font-size': 17, fill: 'var(--on-accent)' }, 0, 6); P.text([c[0] + (i % 2 ? 34 : 0), c[1] + (i % 2 ? 0 : 36)], 'ABCD'[i], { ...SMALL, 'font-size': 15, fill: 'var(--ink)' }, 0, 5); });
        const l = lines(fig, 312); l(48, `sum: ${neg(D.reduce((s, x) => s + x, 0))}`, BOLD); l(72, free() ? 'nobody has a debt' : 'there are debts', bold(free() ? 'green' : 'pink')); l(108, `moves: ${n}`, START); if (note) l(132, note, START);
      }
      const start = () => { st = '1'; D = STARTS['1'].slice(); n = 0; note = ''; };
      const goals = fig.goals({
        state: () => [+st, ...D, n, note.length],
        targets: [
          { goal: 'Start I: remove all debts.', setup: start, check: () => (st !== '1' ? 'use the start I.' : free() || 'there are debts.'), why: 'For example $B$, $C$ and $D$ pay once. Together this is the same as if $A$ received a coin along each of its roads.' },
          { goal: 'Start II: remove all debts.', setup: start, check: () => (st !== '2' ? 'use the start II.' : free() || 'there are debts.'), why: 'Here the sum is only $1$. It works with this start, but not with every start.' },
          { goal: 'Start III: remove all debts.', setup: start, impossible: true, check: () => (st !== '3' ? 'use the start III.' : 'there are debts.'), why: 'The remainder of $B+2C+5D$ modulo $8$ never changes, if a place pays. Here it is $7$. But without debts there would be a single coin, and then the remainder is $0$, $1$, $2$ or $5$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How much does a corner count?
  corner: {
    height: 300, last: 250,
    desc: 'Three arrows that start at one point, and a triangle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'tq-e', 1, () => change()), B = slider(fig, 'tq-f', 0, () => change()), C = slider(fig, 'tq-h', 0, () => change()), D = slider(fig, 'tq-k', 1, () => change()); const change = () => { goals.update(); draw(); }; const U = () => [[A.v, B.v], [C.v, D.v], [-A.v - C.v, -B.v - D.v]], m = () => multiplicity(U()[0], U()[1]), heavy = () => U().some((u) => weight(u) > 1);
      function draw() {
        [A, B, C, D].forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const k = 17, O = /** @type {Pt} */ ([-68, 0]), col = ['blue', 'yellow', 'green']; U().forEach((u, i) => { if (u[0] || u[1]) go(P, O, [O[0] + k * u[0], O[1] + k * u[1]], 0, col[i], weight(u) > 1 ? 5 : 2.6); }); const q = /** @type {Pt[]} */ ([[0, 0]]); U().slice(0, 2).forEach((u) => { const z = /** @type {Pt} */ (q.at(-1)); q.push([z[0] - u[1], z[1] + u[0]]); }); const c = [0, 1].map((i) => (Math.max(...q.map((z) => z[i])) + Math.min(...q.map((z) => z[i]))) / 2), T = q.map((z) => /** @type {Pt} */ ([78 + k * (z[0] - c[0]), k * (z[1] - c[1])])); P.path(T, { close: 1, fill: wash('violet', 30), stroke: 'none' }); T.forEach((z, i) => P.path([z, T[(i + 1) % 3]], { stroke: paint(col[i]), 'stroke-width': 2.6 }));
        const l = lines(fig, 312); l(48, `multiplicity: ${m()}`, bold('violet')); l(72, `weights: ${U().map(weight).join(', ')}`, BOLD); if (!m()) l(108, 'this is not a real corner', START);
      }
      const start = () => { A.v = 1; B.v = 0; C.v = 0; D.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v, D.v],
        targets: [
          { goal: 'Get the multiplicity $3$ with three edges of weight $1$.', setup: start, check: () => (m() !== 3 ? `the multiplicity is $${m()}$.` : !heavy() || 'one edge has a larger weight.'), why: 'For example $(2,-1)$ and $(-1,2)$. The third edge has the direction $(-1,-1)$.' },
          { goal: 'Get the multiplicity $4$ with an edge of weight $2$.', setup: start, check: () => (m() !== 4 ? `the multiplicity is $${m()}$.` : heavy() || 'all weights are $1$.'), why: 'For example $(2,0)$ and $(-1,2)$. If an edge of weight $2$ joins two corners of multiplicity $2$, the whole curve counts $4$ times.' },
          { goal: 'Get the multiplicity $1$ with an edge of weight $2$.', setup: start, impossible: true, check: () => (m() !== 1 ? `the multiplicity is $${m()}$.` : 'all weights are $1$.'), why: 'The multiplicity is twice the area of the triangle. If all numbers of one direction are even, this is an even number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
