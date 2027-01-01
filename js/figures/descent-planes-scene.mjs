// ABOUTME: The figures of the page on Galois cohomology: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/descent-planes.mjs for the live figures.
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
const mod = (/** @type {number} */ a, /** @type {number} */ p) => ((a % p) + p) % p;
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [Math.abs(a), Math.abs(b)]; while (y) [x, y] = [y, x % y]; return x; };
/** The prime divisors of a. @param {number} a */
export const primes = (a) => range(2, Math.abs(a)).filter((p) => a % p === 0 && range(2, Math.floor(Math.sqrt(p))).every((d) => p % d));
/** w divided by its conjugate, for w = a + bi: numerators of the two parts, and the denominator. @param {number} a @param {number} b @returns {number[]} */
export const turn = (a, b) => { const N = a * a + b * b, x = a * a - b * b, y = 2 * a * b, g = gcd(gcd(x, y), N); return [x / g, y / g, N / g]; };
/** The angles of the n solutions of xⁿ = a, in parts of a full turn. @param {number} n @param {number} a */
export const angles = (n, a) => range(0, n - 1).map((k) => ((a < 0 ? 0.5 : 0) + k) / n);
/** The solutions of xⁿ = a in groups: each group belongs to one factor of xⁿ − a over the rational numbers. @param {number} n @param {number} a @returns {number[][]} */
export function parts(n, a) {
  const r = Math.abs(a) ** (1 / n), Z = angles(n, a).map((t) => [r * Math.cos(2 * Math.PI * t), r * Math.sin(2 * Math.PI * t)]), left = new Set(range(0, n - 1)), out = [];
  const whole = (/** @type {number[]} */ S) => { let c = [[1, 0]]; for (const i of S) { const [x, y] = Z[i]; c = range(0, c.length).map((k) => { const [u, v] = c[k] ?? [0, 0], [s, t] = c[k - 1] ?? [0, 0]; return [u - (s * x - t * y), v - (s * y + t * x)]; }); } return c.every(([x, y]) => Math.abs(y) < 1e-6 && Math.abs(x - Math.round(x)) < 1e-6); };
  const sets = range(1, 2 ** n - 1).map((m) => range(0, n - 1).filter((i) => (m >> i) & 1)).sort((x, y) => x.length - y.length);
  for (const S of sets) if (S.every((i) => left.has(i)) && whole(S)) { out.push(S); for (const i of S) left.delete(i); }
  return out;
}
/** The whole numbers x ≥ y ≥ 0 with x² + y² = d. @param {number} d @returns {number[][]} */
export const squares = (d) => range(0, Math.floor(Math.sqrt(d))).flatMap((y) => { const x = Math.round(Math.sqrt(d - y * y)); return x >= y && x * x + y * y === d ? [[x, y]] : []; });
/** The symbol (a, b) at the prime p, or at the real numbers for p = 0. It is 1 if ax² + by² = z² has a solution other than zero. @param {number} a @param {number} b @param {number} p @returns {number} */
export function symbol(a, b, p) {
  if (!p) return a < 0 && b < 0 ? -1 : 1; const cut = (/** @type {number} */ x) => { let v = 0; while (x % p === 0) { x /= p; v++; } return [v, x]; }, [i, u] = cut(a), [j, v] = cut(b);
  if (p === 2) { const e = (/** @type {number} */ x) => (mod(x, 4) === 3 ? 1 : 0), o = (/** @type {number} */ x) => ([3, 5].includes(mod(x, 8)) ? 1 : 0); return (e(u) * e(v) + i * o(v) + j * o(u)) % 2 ? -1 : 1; }
  const q = (/** @type {number} */ x) => (range(1, p - 1).some((y) => mod(y * y - x, p) === 0) ? 1 : -1); return (i * j * ((p - 1) / 2) % 2 ? -1 : 1) * (j % 2 ? q(u) : 1) * (i % 2 ? q(v) : 1);
}
/** The places where the symbol (a, b) is −1; 0 stands for the real numbers. @param {number} a @param {number} b */
export const bad = (a, b) => [0, ...new Set([2, ...primes(a), ...primes(b)])].filter((p) => symbol(a, b, p) < 0).sort((x, y) => x - y);
/** The solutions of ax² + by² = z² with 0 < z ≤ Z and gcd 1. @param {number} a @param {number} b @param {number} Z @returns {number[][]} */
export const rational = (a, b, Z) => range(1, Z).flatMap((z) => range(-3 * z, 3 * z).flatMap((x) => { const r = (z * z - a * x * x) / b, y = Math.round(Math.sqrt(r)); return r >= 0 && y * y === r && y <= 3 * z && gcd(gcd(x, y), z) === 1 ? (y ? [[x, y, z], [x, -y, z]] : [[x, y, z]]) : []; }));
/** The four classes of numbers in Q_p up to squares, for odd p: 1, u, p, up. @param {number} p */
export const classes = (p) => { const u = range(2, p - 1).find((x) => !range(1, p - 1).some((y) => (y * y - x) % p === 0)) ?? 2; return [1, u, p, u * p]; };
/** The two factors 3 − t² and t² − 2 for t = m/n, up to squares. @param {number} m @param {number} n */
export const factors = (m, n) => [3 * n * n - m * m, m * m - 2 * n * n];
/** The places without a solution of y² + z² = (3 − t²)(t² − 2) for t = m/n. @param {number} m @param {number} n */
export const missing = (m, n) => { const [a, b] = factors(m, n); return bad(a * b, -1); };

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
const NUMBERS = [-27, -16, -8, -4, -3, -2, -1, 1, 2, 3, 4, 8, 9, 16, 27, 64], deg = (/** @type {number} */ x, /** @type {number} */ y) => (Math.atan2(y, x) * 180) / Math.PI;
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // Which points of the circle do we reach?
  norm: {
    height: 300, last: 250,
    desc: 'A circle, an arrow to a point, and the point of the circle at twice the angle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bu-a', 4, () => change()), T = slider(fig, 'bu-b', 3, () => change()); const change = () => { goals.update(); draw(); }, a = () => S.v - 3, b = () => T.v - 3, zero = () => !a() && !b(), Q = () => turn(a(), b()), is = (/** @type {number[]} */ q) => !zero() && Q().join() === q.join();
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); const s = 36; P.path([[-138, 0], [138, 0]], { stroke: paint('line'), 'stroke-width': 1.2 }); P.path([[0, -122], [0, 122]], { stroke: paint('line'), 'stroke-width': 1.2 }); for (const x of range(-3, 3)) for (const y of range(-3, 3)) P.dot([s * x, s * y], 1.8, paint('mute')); ring(P, [0, 0], s, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 });
        if (!zero()) { const [x, y, n] = Q(); P.path([[0, 0], [s * a(), s * b()]], { stroke: paint('yellow'), 'stroke-width': 2 }); P.path([[0, 0], [(s * x) / n, (s * y) / n]], { stroke: paint('green'), 'stroke-width': 2 }); P.dot([s * a(), s * b()], 6, paint('yellow')); P.dot([(s * x) / n, (s * y) / n], 6, paint('green')); }
        const l = lines(fig, 312); l(48, zero() ? 'w = 0 is not allowed' : `w = ${neg(a())} ${b() < 0 ? '−' : '+'} ${Math.abs(b())}i`, bold('yellow')); if (!zero()) { const [x, y, n] = Q(); l(84, `quotient: ${n === 1 ? (y ? `${neg(y)}i`.replace('1i', 'i') : neg(x)) : `(${neg(x)} ${y < 0 ? '−' : '+'} ${Math.abs(y)}i) / ${n}`}`, bold('green')); l(120, `angle of w: ${neg(+deg(a(), b()).toFixed(1))}°`); l(144, `angle of the quotient: ${neg(+deg(x, y).toFixed(1))}°`); }
      }
      const start = () => { S.v = 4; T.v = 3; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Reach the point $-1$.', setup: start, check: () => (zero() ? 'take $w\\ne0$.' : is([-1, 0, 1]) || 'the quotient is another point.'), why: 'For example $w=i$. Here $\\frac{i}{-i}=-1$.' },
          { goal: 'Reach the point $\\frac{3+4i}5$.', setup: start, check: () => (zero() ? 'take $w\\ne0$.' : is([3, 4, 5]) || 'the quotient is another point.'), why: '$w=2+i$. The equation $3^2+4^2=5^2$ comes from $w^2=3+4i$. Up to a common factor and the order of the two squares, all equations of this kind arise in this way.' },
          { goal: 'Reach the point of the circle at the angle $45^\\circ$.', setup: start, impossible: true, check: () => (zero() ? 'take $w\\ne0$.' : `the angle is $${neg(+deg(Q()[0], Q()[1]).toFixed(1))}^\\circ$.`), why: 'This point is $\\frac{1+i}{\\sqrt2}$. Its parts are not rational numbers, but the parts of a quotient are always rational.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which solutions belong together?
  points: {
    height: 300, last: 250,
    desc: 'The solutions of an equation on a circle, in colored groups.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bu-r', 8, () => change()); let k = '4', z = 0; const change = () => { goals.update(); draw(); }, n = () => +k, a = () => NUMBERS[S.v], G = () => parts(n(), a()), one = () => G().some((g) => g.length === 1), sizes = (/** @type {number[][]} */ g) => g.map((x) => x.length).sort().join(', '), showK = fig.choice('bu-n', () => k, (/** @type {string} */ v) => { k = v; z = 0; change(); }); fig.press('bu-m', (/** @type {string} */ v) => { z = v === 'z' ? (z + 1) % n() : mod((a() < 0 ? -1 : 0) - z, n()); draw(); });
      function draw() {
        S.show(neg(a())); showK(); fig.clear(); frame(P, 142, 126); const g = G(), X = angles(n(), a()).map((t) => /** @type {Pt} */ ([92 * Math.cos(2 * Math.PI * t), 92 * Math.sin(2 * Math.PI * t)])), C = ['blue', 'pink', 'green', 'orange', 'violet', 'cyan']; P.path([[-138, 0], [138, 0]], { stroke: paint('line'), 'stroke-width': 1.2 }); ring(P, [0, 0], 92, { fill: 'none', stroke: paint('line'), 'stroke-width': 1.4 }); g.forEach((s, i) => { if (s.length > 1) P.path(s.map((j) => X[j]), { close: s.length > 2, stroke: paint(C[i]), 'stroke-width': 2, fill: s.length > 2 ? wash(C[i], 12) : 'none' }); for (const j of s) P.dot(X[j], 9, paint(C[i])); }); ring(P, X[z], 15, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.4 });
        const l = lines(fig, 312); l(48, `x${['', '', '²', '³', '⁴', '', '⁶'][n()]} = ${neg(a())}`, BOLD); l(84, g.length === 1 ? 'all in one group' : `groups: ${g.length}`, bold('blue')); l(108, `sizes: ${sizes(g)}`); l(144, one() ? 'there is a rational solution' : 'no rational solution', bold(one() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 8; k = '4'; z = 0; };
      const goals = fig.goals({
        state: () => [n(), a()],
        targets: [
          { goal: 'Take $n=4$ and find $a\\ne1$ with a rational solution.', setup: start, check: () => (n() !== 4 ? 'take $n=4$.' : a() === 1 ? 'take $a\\ne1$.' : one() || 'there is no rational solution.'), why: '$a=16=2^4$. The picture is the same as for $a=1$: all solutions are $2$ times larger.' },
          { goal: 'Take $n=4$ and find $a$ with exactly two groups of two solutions each.', setup: start, check: () => (n() !== 4 ? 'take $n=4$.' : sizes(G()) === '2, 2' || `the sizes are $${sizes(G())}$.`), why: 'For example $a=4$ or $a=9$, but also $a=-4$. There $x^4+4=(x^2+2x+2)(x^2-2x+2)$.' },
          { goal: 'Take $n=4$ and find $a$ with a rational solution, but with other sizes than for $a=1$.', setup: start, impossible: true, check: () => (n() !== 4 ? 'take $n=4$.' : !one() ? 'there is no rational solution.' : 'the sizes are the same as for $a=1$.'), why: 'If $r$ is a rational solution, then $x\\mapsto\\frac xr$ leads the solutions to those of $x^4=1$, and symmetries of the numbers respect this map.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can the symmetry have order four?
  sum: {
    height: 300, last: 250,
    desc: 'A circle on a grid, with the points of the grid that lie on it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bu-d', 1, () => change()); const change = () => { goals.update(); draw(); }, d = () => S.v + 2, L = () => squares(d()), sq = () => Number.isInteger(Math.sqrt(d()));
      function draw() {
        S.show(String(d())); fig.clear(); frame(P, 142, 126); const s = 21; for (const x of range(-6, 6)) for (const y of range(-5, 5)) P.dot([s * x, s * y], 1.8, paint('mute')); ring(P, [0, 0], s * Math.sqrt(d()), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }); for (const x of range(-5, 5)) for (const y of range(-5, 5)) if (x * x + y * y === d()) P.dot([s * x, s * y], 6, paint('green'));
        const l = lines(fig, 312); l(48, `d = ${d()}`, BOLD); l(84, L().length ? `${d()} = ${L()[0][0]}² + ${L()[0][1]}²` : 'not a sum of two squares', bold(L().length ? 'green' : 'pink')); l(120, sq() ? '√d is a whole number' : L().length ? `take the root of ${d()} + ${L()[0][0] === 1 ? '' : L()[0][0]}√${d()}` : 'no such larger field', bold(sq() ? 'mute' : L().length ? 'green' : 'pink'));
      }
      const start = () => { S.v = 1; };
      const goals = fig.goals({
        state: () => [d()],
        targets: [
          { goal: 'Find a prime $d\\gt20$ for which there is such a larger field.', setup: start, check: () => (d() <= 20 ? 'take a larger $d$.' : primes(d())[0] !== d() ? '$d$ is not a prime.' : L().length > 0 || '$d$ is not a sum of two squares.'), why: '$29=5^2+2^2$. We add $\\sqrt{29+5\\sqrt{29}}$.' },
          { goal: 'Find $d$ that is not a prime and not a square, for which there is such a larger field.', setup: start, check: () => (sq() ? '$d$ is a square.' : primes(d())[0] === d() ? '$d$ is a prime.' : L().length > 0 || '$d$ is not a sum of two squares.'), why: 'For example $10=3^2+1^2$, or $8$, which gives the same field as $2$.' },
          { goal: 'Find $d$ of the form $4k+3$ for which there is such a larger field.', setup: start, impossible: true, check: () => (d() % 4 !== 3 ? 'take $d$ with the remainder $3$ after division by $4$.' : '$d$ is not a sum of two squares.'), why: 'A square has the remainder $0$ or $1$ after division by $4$. So a sum of two squares has the remainder $0$, $1$ or $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is there a rational point?
  conic: {
    height: 300, last: 250,
    desc: 'A conic section in the plane, and points on it with rational coordinates.',
    draw(fig) {
      const N = 7; const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bu-x', 7, () => change()), T = slider(fig, 'bu-y', 7, () => change()), val = (/** @type {number} */ v) => (v < N ? v - N : v - N + 1); const change = () => { goals.update(); draw(); }, a = () => val(S.v), b = () => val(T.v), yes = () => !bad(a(), b()).length;
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); const s = 62, A = a(), B = b(), p = 1 / Math.sqrt(Math.abs(A)), q = 1 / Math.sqrt(Math.abs(B)), st = { stroke: paint('blue'), 'stroke-width': 2 }; P.path([[-138, 0], [138, 0]], { stroke: paint('line'), 'stroke-width': 1.2 }); P.path([[0, -122], [0, 122]], { stroke: paint('line'), 'stroke-width': 1.2 });
        if (A > 0 && B > 0) P.path(range(0, 90).map((i) => [s * p * Math.cos((i * Math.PI) / 45), s * q * Math.sin((i * Math.PI) / 45)]), { close: 1, ...st }); else if (A > 0 || B > 0) { const X = A > 0, u = X ? Math.min(Math.acosh(140 / (s * p)), Math.asinh(124 / (s * q))) : Math.min(Math.acosh(124 / (s * q)), Math.asinh(140 / (s * p))); for (const e of [1, -1]) P.path(range(-40, 40).map((i) => { const c = Math.cosh((u * i) / 40), h = Math.sinh((u * i) / 40); return /** @type {Pt} */ (X ? [e * s * p * c, s * q * h] : [s * p * h, e * s * q * c]); }), st); }
        const R = rational(A, B, 12); for (const [x, y, z] of R) if (Math.abs((s * x) / z) < 134 && Math.abs((s * y) / z) < 118) P.dot([(s * x) / z, (s * y) / z], 4, paint('green'));
        const l = lines(fig, 312), r = R.filter(([x, y]) => x >= 0 && y >= 0)[0], of = (/** @type {number} */ p, /** @type {number} */ q) => { const d = gcd(p, q); return q === d ? String(p / d) : `${p / d}/${q / d}`; }; l(48, `${A === 1 ? '' : A === -1 ? '−' : neg(A)}x² ${B < 0 ? '−' : '+'} ${Math.abs(B) === 1 ? '' : Math.abs(B)}y² = 1`, BOLD); l(84, yes() ? 'there are rational points' : 'no rational point', bold(yes() ? 'green' : 'pink')); if (r) l(108, `for example (${of(r[0], r[2])}, ${of(r[1], r[2])})`); l(144, yes() ? 'the algebra: matrices' : 'the algebra: division', bold(yes() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 7; T.v = 7; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find positive $a$ and $b$ without a rational point.', setup: start, check: () => (a() < 0 || b() < 0 ? 'take positive numbers.' : !yes() || 'there are rational points.'), why: 'For example $a=b=3$: modulo $3$ a sum of two squares is $0$ only if both are $0$. This excludes $3x^2+3y^2=z^2$.' },
          { goal: 'Find $a=b\\gt1$ with a rational point.', setup: start, check: () => (a() !== b() ? 'take $a=b$.' : a() < 2 ? 'take a larger number.' : yes() || 'there is no rational point.'), why: '$a=b=2$ with the point $(\\frac12,\\frac12)$, $a=b=4$, or $a=b=5$ with the point $(\\frac25,\\frac15)$. The number must be a sum of two squares.' },
          { goal: 'Find negative $a$ and $b$ with a rational point.', setup: start, impossible: true, check: () => (a() > 0 || b() > 0 ? 'take two negative numbers.' : 'there is no rational point.'), why: 'Then $ax^2+by^2$ is never positive. There is not even a point with real coordinates.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where does the algebra stay a division algebra?
  places: {
    height: 300, last: 250,
    desc: 'A row of disks, one for each prime and one for the real numbers.',
    draw(fig) {
      const N = 15; const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bu-g', 15, () => change()), T = slider(fig, 'bu-h', 15, () => change()), val = (/** @type {number} */ v) => (v < N ? v - N : v - N + 1); const change = () => { goals.update(); draw(); }, a = () => val(S.v), b = () => val(T.v), L = () => bad(a(), b());
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); [0, 2, 3, 5, 7, 11, 13].forEach((p, i) => { const e = symbol(a(), b(), p), x = i < 4 ? -96 + 64 * i : -64 + 64 * (i - 4), y = i < 4 ? 50 : -50; ring(P, [x, y], 26, { fill: wash(e > 0 ? 'green' : 'pink', 26), stroke: paint(e > 0 ? 'green' : 'pink'), 'stroke-width': 2 }); P.text([x, y + 4], p ? String(p) : 'ℝ', { ...NUM, 'font-size': 16, fill: 'var(--ink)' }, 0, 5); P.text([x, y - 16], e > 0 ? '0' : '½', { ...SMALL, 'font-size': 13, fill: 'var(--ink)' }, 0, 4); });
        const l = lines(fig, 312), n = L().length; l(48, `a = ${neg(a())}, b = ${neg(b())}`, BOLD); l(84, n ? `value ½ at ${pts(n, 'place')}` : 'value 0 everywhere', bold(n ? 'pink' : 'green')); l(120, n ? 'a division algebra over ℚ' : 'matrices over ℚ', bold(n ? 'pink' : 'green'));
      }
      const start = () => { S.v = 15; T.v = 15; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find $a,b$ with the value $\\frac12$ at exactly two primes, and not at $\\mathbb R$.', setup: start, check: () => (L().includes(0) ? 'the value at $\\mathbb R$ is $\\frac12$.' : L().length === 2 || `there are $${L().length}$ such primes.`), why: 'For example $a=b=3$, with the primes $2$ and $3$.' },
          { goal: 'Find $a,b$ with the value $\\frac12$ at exactly four places.', setup: start, check: () => (L().length === 4 || `there are $${L().length}$ such places.`), why: 'For example $a=-10$ and $b=-3$, with $\\mathbb R$ and the primes $2$, $3$ and $5$.' },
          { goal: 'Find $a,b$ with the value $\\frac12$ at exactly one place.', setup: start, impossible: true, check: () => `there are $${L().length}$ such places.`, why: 'The sum of all values is a whole number. So the number of places with the value $\\frac12$ is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is there a number that no other number notices?
  pairing: {
    height: 300, last: 250,
    desc: 'A table with four rows and four columns of signs.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bu-c', 0, () => change()); let k = '5'; const change = () => { goals.update(); draw(); }, p = () => +k, C = () => classes(p()), row = () => C().map((y) => symbol(C()[S.v], y, p())), showK = fig.choice('bu-p', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(C()[S.v])); showK(); fig.clear(); frame(P, 142, 126); const c = C(); for (const i of range(0, 3)) { const x = -58 + 48 * i, y = 60 - 48 * i; P.text([x, 98], String(c[i]), { ...SMALL, 'font-size': 14 }, 0, 4); P.text([-108, y], String(c[i]), { ...SMALL, 'font-size': 14, fill: i === S.v ? paint('yellow') : 'var(--mute)' }, 0, 5); for (const j of range(0, 3)) { const e = symbol(c[i], c[j], p()), X = -58 + 48 * j; P.path(corners(X - 21, y - 21, 42, 42), { close: 1, fill: wash(e > 0 ? 'green' : 'pink', 26), stroke: paint(i === S.v ? 'yellow' : 'line'), 'stroke-width': i === S.v ? 2.2 : 1 }); P.text([X, y], e > 0 ? '1' : '−1', { ...SMALL, 'font-size': 14, fill: 'var(--ink)' }, 0, 5); } }
        const l = lines(fig, 312), m = row().filter((e) => e < 0).length; l(48, `the prime ${p()}`, BOLD); l(84, `your number: ${c[S.v]}`, bold('yellow')); l(120, m ? `the symbol −1 with ${m} of 4` : 'the symbol 1 with all four', bold(m ? 'pink' : 'green')); l(144, `with itself: ${row()[S.v] > 0 ? '1' : '−1'}`);
      }
      const start = () => { S.v = 0; k = '5'; };
      const goals = fig.goals({
        state: () => [p(), S.v],
        targets: [
          { goal: 'Find a number with the symbol $-1$ with itself.', setup: start, check: () => (row()[S.v] < 0 || 'the symbol is $1$.'), why: 'For $p=3$ and $p=7$ the numbers $p$ and $up$. In general $(x,x)=(x,-1)$, and for $p=5$ and $p=13$ the number $-1$ is a square.' },
          { goal: 'Take $p=7$ and find a number that has the symbol $1$ exactly with $1$ and $3$.', setup: start, check: () => (p() !== 7 ? 'take $p=7$.' : row().join() === '1,1,-1,-1' || 'the signs are different.'), why: 'The number $3$ itself. Numbers without the factor $p$ have the symbol $1$ with each other.' },
          { goal: 'Find a number other than $1$ that has the symbol $1$ with all four numbers.', setup: start, impossible: true, check: () => (S.v === 0 ? 'take a number other than $1$.' : 'some symbols are $-1$.'), why: 'The pairing is perfect: only the squares have the symbol $1$ with every number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is there a solution everywhere at the same time?
  hidden: {
    height: 300, last: 250,
    desc: 'A table with a row for each place, for a chosen fraction.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'bu-t', 0, () => change()), T = slider(fig, 'bu-u', 0, () => change()); const change = () => { goals.update(); draw(); }, m = () => S.v, n = () => T.v + 1, f = () => factors(m(), n()), M = () => missing(m(), n()), name = (/** @type {number} */ p) => (p ? String(p) : 'ℝ');
      function draw() {
        S.show(String(m())); T.show(String(n())); fig.clear(); frame(P, 142, 126); const R = [0, 2, ...M().filter((p) => p > 2)].slice(0, 5), g = gcd(m(), n()) || 1; P.text([-104, 102], 'place', { ...SMALL }, 0, 4); P.text([-26, 102], 'solution', { ...SMALL }, 0, 4); P.text([80, 102], 'value', { ...SMALL }, 0, 4); R.forEach((p, i) => { const y = 66 - 38 * i, no = M().includes(p); P.path(corners(-134, y - 16, 268, 32), { close: 1, fill: wash(no ? 'pink' : 'green', 20), stroke: 'none' }); P.text([-104, y], name(p), { ...NUM, 'font-size': 15, fill: 'var(--ink)' }, 0, 5); P.text([-26, y], no ? 'no' : 'yes', { ...SMALL, 'font-size': 14, fill: 'var(--ink)' }, 0, 5); P.text([80, y], no ? '–' : symbol(f()[0], -1, p) > 0 ? '0' : '½', { ...SMALL, 'font-size': 14, fill: 'var(--ink)' }, 0, 5); });
        const l = lines(fig, 312); l(48, `t = ${n() / g === 1 ? m() / g : `${m() / g}/${n() / g}`}`, BOLD); l(84, 'no solution at:', bold('pink')); l(108, M().map(name).join(', '), bold('pink')); l(144, 'all other places: yes', bold('green'));
      }
      const start = () => { S.v = 0; T.v = 0; };
      const goals = fig.goals({
        state: () => [m(), n()],
        targets: [
          { goal: 'Find $t$ with a solution in the real numbers.', setup: start, check: () => (!M().includes(0) || 'there is no real solution.'), why: 'For example $t=\\frac32$. The product is at least $0$ exactly for $2\\le t^2\\le3$.' },
          { goal: 'Find $t\\ne0$ with a solution at the prime $2$, and look at the value.', setup: start, check: () => (m() === 0 ? 'take $t\\ne0$.' : !M().includes(2) || 'there is no solution at $2$.'), why: 'For example $t=4$ or $t=\\frac85$. Whenever there is a solution at $2$, the value is $\\frac12$.' },
          { goal: 'Find $t$ with a solution at all places.', setup: start, impossible: true, check: () => (M().length === 1 ? `there is none at $${M()[0] || '\\mathbb R'}$.` : `there is none at ${M().length} places.`), why: 'Then the values would add up to $\\frac12$, because only the prime $2$ gives $\\frac12$. But the sum must be a whole number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
