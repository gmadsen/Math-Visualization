// ABOUTME: The figures of the page on geometry in positive characteristic: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/charp-planes.mjs for the live figures.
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
const power = (/** @type {number} */ x, /** @type {number} */ n, /** @type {number} */ p) => range(1, n).reduce((r) => (r * x) % p, 1);
/** An exponent n as pa + r with 0 ≤ r < p. @param {number} n @param {number} p @returns {[number, number]} */
export const parts = (n, p) => [Math.floor(n / p), n % p];
/** The curve y² = x³ + ax + b over the field with p elements: its points in the plane, the trace p + 1 − N, and the coefficient of x^(p−1) in (x³ + ax + b)^((p−1)/2). @param {number} p @param {number} a @param {number} b */
export function cubic(p, a, b) {
  const f = (/** @type {number} */ x) => mod(x * x * x + a * x + b, p), points = range(0, p - 1).flatMap((x) => range(0, p - 1).filter((y) => (y * y) % p === f(x)).map((y) => /** @type {[number, number]} */ ([x, y])));
  let q = [1]; for (let i = 0; i < (p - 1) / 2; i++) { const r = Array(q.length + 3).fill(0); q.forEach((c, j) => { r[j] = mod(r[j] + c * b, p); r[j + 1] = mod(r[j + 1] + c * a, p); r[j + 3] = mod(r[j + 3] + c, p); }); q = r; }
  return { points, trace: p - points.length, hasse: q[p - 1] ?? 0, smooth: mod(4 * a ** 3 + 27 * b * b, p) !== 0 };
}
/** The form xⁿdx in characteristic p: the coefficient c with xⁿdx = d(c·x^(n+1)), or the exponent m with C(xⁿdx) = xᵐdx. @param {number} n @param {number} p */
export const cartier = (n, p) => ((n + 1) % p ? { c: power(n + 1, p - 2, p) || 1, m: null } : { c: null, m: (n + 1) / p - 1 });
/** The terms of (xᵃ + yᵇ + zᶜ)^(p−1), as exponents (i, j, l) with the sum p − 1, and whether xᵃⁱyᵇʲzᶜˡ has only exponents below p. @param {number[]} e @param {number} p */
export const terms = (e, p) => range(0, p - 1).flatMap((i) => range(0, p - 1 - i).map((j) => { const t = [i, j, p - 1 - i - j]; return { t, fits: t.every((n, k) => n * e[k] < p) }; }));
/** The curve y^p − y = xᵐ + c: over each x of the field with p elements the values y, and the genus. @param {number} p @param {number} m @param {number} c */
export function cover(p, m, c) { let k = m; while (k % p === 0) k /= p; return { over: range(0, p - 1).map((x) => (mod(power(x, m, p) + c, p) ? [] : range(0, p - 1))), m: k, genus: ((p - 1) * (k - 1)) / 2 }; }
/** The number a^p modulo p², which stands for a. @param {number} a @param {number} p */
export const lift = (a, p) => power(a, p, p * p);
/** A number modulo p² written as [c₀] + p·c₁. @param {number} n @param {number} p @returns {[number, number]} */
export const digits = (n, p) => { const c = mod(n, p); return [c, mod(n - lift(c, p), p * p) / p]; };
/** The points of y² = x³ + t over the field with p elements, and those where both derivatives are 0. @param {number} p @param {number} t */
export function fibre(p, t) { const all = range(0, p - 1).flatMap((x) => range(0, p - 1).filter((y) => mod(y * y - x * x * x - t, p) === 0).map((y) => /** @type {[number, number]} */ ([x, y]))); return { all, bad: all.filter(([x, y]) => (2 * y) % p === 0 && (3 * x * x) % p === 0) }; }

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
const sup = (/** @type {number} */ n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]), pow = (/** @type {string} */ x, /** @type {number} */ n) => (n === 0 ? '' : n === 1 ? x : x + sup(n)), mono = (/** @type {number} */ i, /** @type {number} */ j) => pow('x', i) + pow('y', j) || '1';
/** The buttons for the prime. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
const prime = (fig, id, start, change) => { const o = { p: start, show: () => {} }; o.show = fig.choice(id, () => String(o.p), (/** @type {string} */ v) => { o.p = +v; change(); }); return o; };

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // Which monomials are p-th powers?
  powers: {
    height: 300, last: 250,
    desc: 'A grid of monomials in two variables. The p-th powers are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pq-i', 4, () => change()), T = slider(fig, 'pq-j', 2, () => change()); const change = () => { goals.update(); draw(); }; const R = prime(fig, 'pq-p', 3, change), I = () => parts(S.v, R.p), J = () => parts(T.v, R.p);
      function draw() {
        R.show(); S.show(String(S.v)); T.show(String(T.v)); fig.clear(); frame(P, 142, 126); const u = 20, X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-112 + u * x, -108 + u * y]), p = R.p, box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ c) => P.path(corners(X(x, y)[0] - 9.5, X(x, y)[1] - 9.5, u * (Math.min(p, 12 - x) - 1) + 19, u * (Math.min(p, 12 - y) - 1) + 19), { close: 1, fill: wash(c, 16), stroke: paint(c), 'stroke-width': 1.6 }); box(0, 0, 'yellow'); if (I()[0] || J()[0]) box(p * I()[0], p * J()[0], 'blue');
        for (const x of range(0, 11)) for (const y of range(0, 11)) P.dot(X(x, y), x % p || y % p ? 2.6 : 5, paint(x % p || y % p ? 'mute' : 'blue')); P.dot(X(S.v, T.v), 6.5, paint('orange'));
        const l = lines(fig, 312), a = mono(I()[0], J()[0]), r = mono(I()[1], J()[1]); l(48, `the monomial ${mono(S.v, T.v)}`, bold('orange')); l(84, `p-th power: ${a === '1' ? '1' : `(${a})${sup(p)}`}`, bold('blue')); l(108, `factor in front: ${r}`, bold('yellow')); l(144, `${p} · ${p} = ${p * p} yellow monomials`);
      }
      const start = () => { R.p = 3; S.v = 4; T.v = 2; };
      const goals = fig.goals({
        state: () => [R.p, S.v, T.v],
        targets: [
          { goal: 'Find a monomial with the factor $x^2y^2$ in front of a $p$-th power that is not $1$.', setup: start, check: () => (I()[1] !== 2 || J()[1] !== 2 ? 'the factor in front is another one.' : I()[0] + J()[0] > 0 || 'the $p$-th power is $1$.'), why: 'For $p=3$ for example $x^5y^2=x^2y^2\\cdot x^3$. For $p=2$ it is impossible, because the factor contains no square.' },
          { goal: 'Find a monomial different from $1$ that is a $p$-th power for $p=2$ and also for $p=3$.', setup: start, check: () => (S.v + T.v === 0 ? 'this is $1$.' : (S.v % 6 === 0 && T.v % 6 === 0) || 'one of the exponents is not divisible by $6$.'), why: 'Both exponents must be divisible by $2$ and by $3$, so by $6$.' },
          { goal: 'Find a prime for which there are exactly $8$ yellow monomials.', setup: start, impossible: true, check: () => `there are $${R.p ** 2}$.`, why: 'In two variables the number is $p^2$, and $8$ is not a square. In three variables it is $p^3$, and for $p=2$ this is $8$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many points has the curve?
  curve: {
    height: 300, last: 250,
    desc: 'A square grid for a finite field. The points of a cubic curve are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pq-a', 1, () => change()), T = slider(fig, 'pq-b', 1, () => change()); const change = () => { goals.update(); draw(); }; const R = prime(fig, 'pq-q', 7, change), M = () => cubic(R.p, Math.min(S.v, R.p - 1), Math.min(T.v, R.p - 1)), split = () => M().hasse !== 0;
      function draw() {
        const p = R.p, m = M(), a = Math.min(S.v, p - 1), b = Math.min(T.v, p - 1), u = 224 / p; S.max = p - 1; T.max = p - 1; R.show(); S.show(String(a)); T.show(String(b)); fig.clear(); frame(P, 142, 126); for (const x of range(0, p - 1)) for (const y of range(0, p - 1)) { const on = m.points.some(([s, t]) => s === x && t === y); P.path(corners(-112 + u * x + 1, -112 + u * y + 1, u - 2, u - 2), { close: 1, fill: on ? paint('blue') : 'var(--panel)', stroke: 'none' }); }
        const l = lines(fig, 312), t = m.trace; l(48, `y² = x³${a ? ` + ${a === 1 ? '' : a}x` : ''}${b ? ` + ${b}` : ''},  p = ${p}`, BOLD); l(84, `points: ${m.points.length} + 1 = ${m.points.length + 1}`, bold('blue')); l(108, `p + 1 − N = ${neg(t)}`, bold('yellow')); l(132, `coefficient of x${sup(p - 1)}: ${m.hasse}`); l(168, m.smooth ? 'smooth' : 'not smooth', bold(m.smooth ? 'green' : 'pink')); l(192, split() ? 'split' : 'not split', bold(split() ? 'green' : 'pink'));
      }
      const start = () => { R.p = 7; S.v = 1; T.v = 1; };
      const goals = fig.goals({
        state: () => [R.p, S.v, T.v],
        targets: [
          { goal: 'Find a smooth curve that is not split.', setup: start, check: () => (!M().smooth ? 'this curve is not smooth.' : !split() || 'this curve is split.'), why: 'For example $y^2=x^3+1$ with $p=5$. It has $6=p+1$ points. Such curves are called <em>supersingular</em>.' },
          { goal: 'Find a smooth curve with exactly $N=p$ points.', setup: start, check: () => (!M().smooth ? 'this curve is not smooth.' : M().trace === 1 || `here $N=${R.p + 1 - M().trace}$.`), why: 'Then $p+1-N=1$. The curve is split, because $1$ is not divisible by $p$.' },
          { goal: 'Find a smooth curve that is not split and has $N\\ne p+1$.', setup: start, impossible: true, check: () => (!M().smooth ? 'this curve is not smooth.' : split() ? 'this curve is split.' : 'it has $p+1$ points.'), why: 'If the curve is not split, $p$ divides $p+1-N$. By the theorem of Hasse $|p+1-N|\\le2\\sqrt p$, and this is less than $p$ for $p\\ge5$. So $p+1-N=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which forms are derivatives?
  forms: {
    height: 300, last: 250,
    desc: 'Two rows of numbers with arrows from the upper one to the lower one.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pq-n', 4, () => change()); const change = () => { goals.update(); draw(); }; const R = prime(fig, 'pq-r', 3, change), K = () => cartier(S.v, R.p);
      function draw() {
        const p = R.p, n = S.v, k = K(); R.show(); S.show(String(n)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ i) => -126 + 18 * i, cell = (/** @type {number} */ i, /** @type {number} */ y, /** @type {string | null} */ c) => { P.path(corners(X(i) - 8, y - 11, 16, 22), { close: 1, fill: c ? paint(c) : 'var(--panel)', stroke: paint(c || 'line'), 'stroke-width': 1.2 }); P.text([X(i), y], String(i), { ...SMALL, fill: c ? 'var(--on-accent)' : 'var(--mute)' }, 0, 4); };
        const last = Math.floor(15 / p) - 1; for (const m of range(0, last)) { const i = p * (m + 1) - 1; if (i === m) P.path([[X(i), 46], [X(m), -44]], { stroke: paint('blue'), 'stroke-width': 1.8 }); else go(P, [X(i), 48], [X(m), -48], 2, i === n ? 'yellow' : 'blue', i === n ? 2.6 : 1.4); } for (const i of range(0, 14)) cell(i, 60, i === n ? 'yellow' : (i + 1) % p ? null : 'blue'); for (const m of range(0, last)) cell(m, -60, m === k.m ? 'yellow' : 'blue'); P.text([0, 92], 'the form xⁿdx for n = 0, …, 14', { ...SMALL }, 0, 4); P.text([0, -92], 'the form C(xⁿdx) = xᵐdx: the number m', { ...SMALL }, 0, 4);
        const l = lines(fig, 312), f = (/** @type {number} */ i) => `${pow('x', i)}${i ? ' ' : ''}dx`; l(48, `the form ${f(n)},  p = ${p}`, bold('yellow')); l(84, k.m === null ? `= d(${k.c === 1 ? '' : k.c}${pow('x', n + 1)})` : 'not a derivative', bold(k.m === null ? 'green' : 'pink')); l(120, `C(${f(n)}) = ${k.m === null ? 0 : f(k.m)}`, bold('blue'));
      }
      const start = () => { R.p = 3; S.v = 4; };
      const goals = fig.goals({
        state: () => [R.p, S.v],
        targets: [
          { goal: 'Find a form that is not a derivative.', setup: start, check: () => (K().m !== null || 'this form is a derivative.'), why: 'All forms $x^n\\,dx$ for which $n+1$ is divisible by $p$. To integrate we would have to divide by $n+1$, and this is $0$ here.' },
          { goal: 'Find a form $\\omega$ with $C(\\omega)=x^2\\,dx$.', setup: start, check: () => (K().m === 2 || (K().m === null ? 'here $C(\\omega)=0$.' : `here $C(\\omega)=${K().m ? (K().m === 1 ? 'x' : `x^${K().m}`) + '\\,' : ''}dx$.`)), why: 'We need $n+1=3p$: for $p=3$ the form $x^8\\,dx$, for $p=2$ the form $x^5\\,dx$.' },
          { goal: 'Find a form that is not a derivative, but has $C(\\omega)=0$.', setup: start, impossible: true, check: () => (K().m === null ? 'this form is a derivative.' : '$C$ is not $0$ here.'), why: 'The kernel of $C$ consists exactly of the derivatives. This is the theorem of Cartier for the line.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is the surface split at the origin?
  terms: {
    height: 300, last: 250,
    desc: 'A triangle of points for the terms of a power of a polynomial.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pq-x', 0, () => change()), T = slider(fig, 'pq-y', 1, () => change()), U = slider(fig, 'pq-z', 3, () => change()); const change = () => { goals.update(); draw(); }; const R = prime(fig, 'pq-e', 5, change), E = () => [S.v + 2, T.v + 2, U.v + 2], Z = () => terms(E(), R.p), split = () => Z().some((z) => z.fits), top = () => E()[1] * E()[2] + E()[0] * E()[2] + E()[0] * E()[1], bot = () => E()[0] * E()[1] * E()[2];
      function draw() {
        const p = R.p, e = E(), z = Z(); R.show(); S.show(String(e[0])); T.show(String(e[1])); U.show(String(e[2])); fig.clear(); frame(P, 142, 126); const A = [[-108, -88], [108, -88], [0, 99]], X = (/** @type {number[]} */ t) => /** @type {Pt} */ ([0, 1].map((k) => t.reduce((s, n, i) => s + (n * A[i][k]) / (p - 1), 0)));
        P.path(/** @type {Pt[]} */ (A), { close: 1, fill: wash('blue', 10), stroke: paint('line'), 'stroke-width': 1.4 }); for (const { t, fits } of z) P.dot(X(t), fits ? 6 : 3.6, paint(fits ? 'green' : 'mute')); for (const [i, c] of /** @type {[number, string][]} */ ([[0, 'x'], [1, 'y'], [2, 'z']])) P.text([A[i][0] + (i === 2 ? 22 : 0), i === 2 ? 104 : -110], `only ${c}`, { ...SMALL }, 0, 4);
        let g = top(), h = bot(); while (h) [g, h] = [h, g % h]; const l = lines(fig, 312); l(48, `f = x${sup(e[0])} + y${sup(e[1])} + z${sup(e[2])},  p = ${p}`, BOLD); l(84, `1/${e[0]} + 1/${e[1]} + 1/${e[2]} = ${bot() / g === 1 ? top() / g : `${top() / g}/${bot() / g}`}`, bold('yellow')); l(120, `terms with exponents < p: ${z.filter((q) => q.fits).length}`, bold('green')); l(156, split() ? 'split' : 'not split', bold(split() ? 'green' : 'pink'));
      }
      const start = () => { R.p = 5; S.v = 0; T.v = 1; U.v = 3; };
      const goals = fig.goals({
        state: () => [R.p, S.v, T.v, U.v],
        targets: [
          { goal: 'Take $f=x^2+y^3+z^5$, and find a prime for which it is split.', setup: start, check: () => (E().join() !== '2,3,5' ? 'this is another $f$.' : split() || 'it is not split for this prime.'), why: 'For $p=7$ the term $x^6y^6z^5$ has only exponents below $7$. It is also split for $11$ and $13$, but not for $2$, $3$ and $5$.' },
          { goal: 'Find a surface with $\\frac1a+\\frac1b+\\frac1c=1$ that is split.', setup: start, check: () => (top() !== bot() ? 'the sum is not $1$.' : split() || 'it is not split for this prime.'), why: 'For example $x^3+y^3+z^3$ with $p=7$. Here $p-1$ must be divisible by $a$, $b$ and $c$. So it depends on the prime again and again.' },
          { goal: 'Find a surface with $\\frac1a+\\frac1b+\\frac1c\\lt1$ that is split.', setup: start, impossible: true, check: () => (top() >= bot() ? 'the sum is not smaller than $1$.' : 'it is not split.'), why: 'A term fits if $i\\le\\frac{p-1}a$, $j\\le\\frac{p-1}b$ and $l\\le\\frac{p-1}c$. Then $p-1=i+j+l\\le(p-1)\\left(\\frac1a+\\frac1b+\\frac1c\\right)$, so the sum is at least $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many points lie over x?
  cover: {
    height: 300, last: 250,
    desc: 'A square grid. Over each x there is a full column of points or none.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pq-m', 1, () => change()), T = slider(fig, 'pq-c', 0, () => change()); const change = () => { goals.update(); draw(); }; const R = prime(fig, 'pq-g', 3, change), m = () => S.v + 1, c = () => Math.min(T.v, R.p - 1), M = () => cover(R.p, m(), c());
      function draw() {
        const p = R.p, C = M(), u = 200 / p; T.max = p - 1; R.show(); S.show(String(m())); T.show(String(c())); fig.clear(); frame(P, 142, 126); for (const x of range(0, p - 1)) { for (const y of range(0, p - 1)) P.path(corners(-100 + u * x + 1.5, -92 + u * y + 1.5, u - 3, u - 3), { close: 1, fill: C.over[x].includes(y) ? paint('blue') : 'var(--panel)', stroke: 'none' }); P.text([-100 + u * (x + 0.5), -108], `x = ${x}`.slice(p > 5 ? 4 : 0), { ...SMALL }, 0, 4); }
        const l = lines(fig, 312), n = C.over.filter((o) => o.length).length; l(48, `y${sup(p)} − y = ${pow('x', m())}${c() ? ` + ${c()}` : ''}`, BOLD); l(84, `points: ${p} · ${n} = ${p * n}`, bold('blue')); l(120, C.m === m() ? `${p} does not divide ${m()}` : `replace y: ${pow('x', m())} becomes ${pow('x', C.m)}`); l(156, `genus: ${C.genus}`, bold('yellow'));
      }
      const start = () => { R.p = 3; S.v = 1; T.v = 0; };
      const goals = fig.goals({
        state: () => [R.p, m(), c()],
        targets: [
          { goal: 'Find a curve of genus $3$.', setup: start, check: () => (M().genus === 3 || `the genus is $${M().genus}$.`), why: 'We need $(p-1)(m-1)=6$: for example $p=7$, $m=2$ or $p=3$, $m=4$, or $p=2$, $m=7$.' },
          { goal: 'Find a curve of genus $0$ with $m\\ge2$.', setup: start, check: () => (m() < 2 ? 'take a larger $m$.' : M().genus === 0 || `the genus is $${M().genus}$.`), why: 'This happens if $m$ is a power of $p$. For $m=p$ we put $y=z+x$. Then $y^p-y=x^p+c$ becomes $z^p-z=x+c$.' },
          { goal: 'Find a curve with exactly one point over some $x$.', setup: start, impossible: true, check: () => `over each $x$ there are $${R.p}$ points or none.`, why: 'If $y$ is a solution, then $y+1,\\dots,y+p-1$ are solutions too, because $(y+1)^p-(y+1)=y^p-y$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How do we calculate with the special numbers?
  witt: {
    height: 300, last: 250,
    desc: 'A circle with the numbers modulo the square of p. The special numbers are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'pq-s', 1, () => change()), T = slider(fig, 'pq-t', 2, () => change()); const change = () => { goals.update(); draw(); }; const R = prime(fig, 'pq-h', 5, change), a = () => Math.min(S.v, R.p - 1), b = () => Math.min(T.v, R.p - 1), A = () => lift(a(), R.p), B = () => lift(b(), R.p), sum = () => digits(A() + B(), R.p), prod = () => digits(A() * B(), R.p);
      function draw() {
        const p = R.p, q = p * p; S.max = p - 1; T.max = p - 1; R.show(); S.show(String(a())); T.show(String(b())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ n, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.sin((2 * Math.PI * n) / q), r * Math.cos((2 * Math.PI * n) / q)]);
        for (const n of range(0, q - 1)) P.path([X(n, 90), X(n, 96)], { stroke: paint('mute'), 'stroke-width': 1.2 }); for (const c of range(0, p - 1)) { P.dot(X(lift(c, p), 93), 4.5, paint('violet')); P.text(X(lift(c, p), 110), String(lift(c, p)), { ...SMALL, 'font-size': 13, fill: paint('violet') }, 0, 5); } for (const [n, r, c] of /** @type {[number, number, string][]} */ ([[A(), 76, 'yellow'], [B(), 62, 'orange'], [(A() + B()) % q, 48, 'green'], [(A() * B()) % q, 34, 'blue']])) { P.path([[0, 0], X(n, r)], { stroke: paint(c), 'stroke-width': 1.8 }); P.dot(X(n, r), 5, paint(c)); } P.dot([0, 0], 3, paint('mute'));
        const l = lines(fig, 312), w = (/** @type {[number, number]} */ d) => `[${d[0]}] + ${p} · ${d[1]}`; l(48, `modulo ${q}`, BOLD); l(84, `[${a()}] = ${A()}`, bold('yellow')); l(108, `[${b()}] = ${B()}`, bold('orange')); l(144, `sum ${(A() + B()) % q} = ${w(sum())}`, bold('green')); l(168, `product ${(A() * B()) % q} = ${w(prod())}`, bold('blue'));
      }
      const start = () => { R.p = 5; S.v = 1; T.v = 2; };
      const goals = fig.goals({
        state: () => [R.p, a(), b()],
        targets: [
          { goal: 'Take $p=5$, and find a sum whose second number is $4$.', setup: start, check: () => (R.p !== 5 ? 'take $p=5$.' : sum()[1] === 4 || `the second number is $${sum()[1]}$.`), why: 'For example $[1]+[1]$: we have $2=7+5\\cdot4$ modulo $25$, so $[1]+[1]=[2]+5\\cdot4$.' },
          { goal: 'Find $a,b\\ne0$ for which the sum has the second number $0$.', setup: start, check: () => (!a() || !b() ? 'one of the two is $0$.' : sum()[1] === 0 || `the second number is $${sum()[1]}$.`), why: 'For example $b=p-a$. Then $[b]=-[a]$, and the sum is $0$. For $p=7$ there are other pairs too.' },
          { goal: 'Find a product whose second number is not $0$.', setup: start, impossible: true, check: () => 'the second number of the product is $0$.', why: 'We have $a^p\\cdot b^p=(ab)^p$. So the product of two special numbers is special again: $[a]\\cdot[b]=[ab]$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which curves have a singular point?
  fibre: {
    height: 300, last: 250,
    desc: 'A square grid. The points of a cubic curve are marked, singular ones in another color.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'pq-f', 1, () => change()); const change = () => { goals.update(); draw(); }; const R = prime(fig, 'pq-u', 5, change), t = () => Math.min(T.v, R.p - 1), M = () => fibre(R.p, t());
      function draw() {
        const p = R.p, m = M(), u = 224 / p; T.max = p - 1; R.show(); T.show(String(t())); fig.clear(); frame(P, 142, 126); const has = (/** @type {[number, number][]} */ L, /** @type {number} */ x, /** @type {number} */ y) => L.some(([a, b]) => a === x && b === y); for (const x of range(0, p - 1)) for (const y of range(0, p - 1)) P.path(corners(-112 + u * x + 1.5, -112 + u * y + 1.5, u - 3, u - 3), { close: 1, fill: has(m.bad, x, y) ? paint('pink') : has(m.all, x, y) ? paint('blue') : 'var(--panel)', stroke: 'none' });
        const l = lines(fig, 312); l(48, `y² = x³${t() ? ` + ${t()}` : ''},  p = ${p}`, BOLD); l(84, `points: ${m.all.length} + 1 = ${m.all.length + 1}`, bold('blue')); l(120, m.bad.length ? `singular at (${m.bad[0].join(', ')})` : 'no singular point', bold(m.bad.length ? 'pink' : 'green'));
      }
      const start = () => { R.p = 5; T.v = 1; };
      const goals = fig.goals({
        state: () => [R.p, t()],
        targets: [
          { goal: 'Find a curve with $t\\ne0$ that has a singular point.', setup: start, check: () => (!t() ? 'here $t=0$.' : M().bad.length > 0 || 'this curve has no singular point.'), why: 'For $p=2$ and $p=3$ each $t$ works. For $p=3$ we have $x^3+t=(x+t)^3$, so the curve is $y^2=(x+t)^3$.' },
          { goal: 'Find a curve without a singular point that has $12$ points.', setup: start, check: () => (M().bad.length ? 'this curve has a singular point.' : M().all.length === 11 || `it has $${M().all.length + 1}$ points.`), why: 'For $p=7$ and $t=1$. For $p=5$ the number is always $6$.' },
          { goal: 'Take $p=3$, and find a curve without a singular point.', setup: start, impossible: true, check: () => (R.p !== 3 ? 'take $p=3$.' : `the point $(${M().bad[0].join(',')})$ is singular.`), why: 'The derivative of $x^3+t$ is $3x^2=0$. So each point with $y=0$ is singular, and there is one for each $t$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
