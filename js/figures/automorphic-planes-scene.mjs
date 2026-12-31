// ABOUTME: The figures of the page on automorphic forms: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/automorphic-planes.mjs for the live figures.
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
/** Matrices over a common denominator: [a, b, c, d, m] stands for (a b; c d) / m. @type {Record<string, number[]>} */
export const MATRICES = { t: [2, 1, 1, 1, 1], h: [2, 1, 0, 2, 2], f: [3, 1, 1, 2, 1], s: [1, 0, 0, 9, 3], x: [42, 0, 0, 5, 7] };
/** The power of p in a whole number different from 0. @param {number} p @param {number} n */
const val = (p, n) => { let [k, m] = [0, Math.abs(n)]; while (m % p === 0) { m /= p; k++; } return k; };
/** Whether a matrix has entries in Z_p, and whether its determinant is a unit there. @param {string} name @param {number} p */
export const local = (name, p) => { const [a, b, c, d, m] = MATRICES[name], e = val(p, m); return { whole: [a, b, c, d].every((x) => x === 0 || val(p, x) >= e), unit: val(p, a * d - b * c) === 2 * e }; };
/** Whole numbers with the remainders c and d modulo n and without a common factor, or null. @param {number} n @param {number} c @param {number} d @returns {Pt | null} */
export const lift = (n, c, d) => { for (const r of range(0, 3)) for (const i of range(0, r)) for (const j of range(0, r)) if (Math.max(i, j) === r && gcd(c + n * i, d + n * j) === 1) return [c + n * i, d + n * j]; return null; };
const mul = (/** @type {Pt} */ a, /** @type {Pt} */ b) => /** @type {Pt} */ ([a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]);
const powsum = (/** @type {number} */ n, /** @type {number} */ k) => range(1, n).reduce((s, d) => s + (n % d ? 0 : d ** k), 0);
/** Ramanujan's numbers: the coefficients of q ∏ (1 - q^n)^24, as the eighth power of ∏ (1 - q^n)^3 = 1 - 3q + 5q³ - 7q⁶ + … */
export const TAU = (() => { const N = 240, e = Array(N).fill(0); for (let k = 0; (k * (k + 1)) / 2 < N; k++) e[(k * (k + 1)) / 2] = (k % 2 ? -1 : 1) * (2 * k + 1); let a = [1, ...Array(N - 1).fill(0)]; for (const _ of range(1, 8)) a = a.map((_, n) => range(0, n).reduce((t, i) => t + (e[i] ? e[i] * a[n - i] : 0), 0)); return [0, ...a.slice(0, N - 1)]; })();
/** The first Fourier coefficients of E4, E6 and Δ. @param {string} f @param {number} n */
export const coefficient = (f, n) => (f === 'd' ? TAU[n] : n === 0 ? 1 : f === '4' ? 240 * powsum(n, 3) : -504 * powsum(n, 5));
/** A modular form at x + iy, from its Fourier series. @param {string} f @param {number} x @param {number} y @param {number} [terms] @returns {Pt} */
export const form = (f, x, y, terms = 60) => { let s = /** @type {Pt} */ ([0, 0]); for (const n of range(0, terms)) { const r = coefficient(f, n) * Math.exp(-2 * Math.PI * n * y); if (n > 3 && Math.abs(r) < 1e-14) break; s = [s[0] + r * Math.cos(2 * Math.PI * n * x), s[1] + r * Math.sin(2 * Math.PI * n * x)]; } return s; };
/** The matrices of the figure on Δ, and the start: a real matrix that takes i to 0.3 + 1.1 i. @type {Record<string, number[]>} */
export const GAMMAS = { 1: [1, 0, 0, 1], T: [1, 1, 0, 1], S: [0, -1, 1, 0], U: [0, -1, 1, 1] };
const times = (/** @type {number[]} */ [a, b, c, d], /** @type {number[]} */ [e, f, g, h]) => [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
/** γ times the start times a rotation by t degrees. @param {string} g @param {number} t */
export const matrix = (g, t) => { const y = 1.1, r = (t * Math.PI) / 180; return times(times(GAMMAS[g], [Math.sqrt(y), 0.3 / Math.sqrt(y), 0, 1 / Math.sqrt(y)]), [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r)]); };
/** The point g i. @param {number[]} g @returns {Pt} */
export const point = ([a, b, c, d]) => { const n = c * c + d * d; return [(a * c + b * d) / n, (a * d - b * c) / n]; };
/** 1000 (ci + d)^(-12) Δ(g i) for a real matrix g with determinant 1. @param {number[]} g @returns {Pt} */
export const phi = (g) => { const [x, y] = point(g), n = g[2] ** 2 + g[3] ** 2, inv = /** @type {Pt} */ ([g[3] / n, -g[2] / n]); let w = /** @type {Pt} */ ([1000, 0]); for (const _ of range(1, 12)) w = mul(w, inv); return mul(w, form('d', x, y)); };
/** The solutions of X² - lX + 1 = 0. @param {number} l @returns {[Pt, Pt]} */
export const roots = (l) => { const D = l * l - 4; return D >= 0 ? [[(l + Math.sqrt(D)) / 2, 0], [(l - Math.sqrt(D)) / 2, 0]] : [[l / 2, Math.sqrt(-D) / 2], [l / 2, -Math.sqrt(-D) / 2]]; };
export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
/** The factor of L(s, Δ) at p. @param {number} p @param {number} s */
export const factor = (p, s) => 1 / (1 - (TAU[p] / p ** 5.5) * p ** -s + p ** (-2 * s));
/** Euler's Gamma function for x > 0, by Stirling's series. @param {number} x @returns {number} */
export const gamma = (x) => (x < 9 ? gamma(x + 1) / x : Math.sqrt((2 * Math.PI) / x) * (x / Math.E) ** x * Math.exp(1 / (12 * x) - 1 / (360 * x ** 3) + 1 / (1260 * x ** 5)));
/** Riemann's zeta function for real s > 0, s ≠ 1, by the formula of Euler and Maclaurin. @param {number} s */
export const zeta = (s) => { const N = 20; return range(1, N - 1).reduce((t, n) => t + n ** -s, 0) + N ** (1 - s) / (s - 1) + N ** -s / 2 + (s * N ** (-s - 1)) / 12 - (s * (s + 1) * (s + 2) * N ** (-s - 3)) / 720; };
/** The factor of y^(1-s) in the mean of the Eisenstein series. @param {number} s */
export const scatter = (s) => (Math.sqrt(Math.PI) * gamma(s - 0.5) * zeta(2 * s - 1)) / (gamma(s) * zeta(2 * s));
/** The angles of the eigenvalues of Sym^k, in degrees. @param {number} k @param {number} t */
export const angles = (k, t) => range(0, k).map((i) => (k - 2 * i) * t);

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
  // Where is this matrix integral?
  place: {
    height: 300, last: 250,
    desc: 'Boxes for the first primes. A box is green if the matrix lies in the compact group at this prime.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let m = 't'; const change = () => { goals.update(); draw(); }, showM = fig.choice('au-m', () => m, (/** @type {string} */ v) => { m = v; change(); }), at = (/** @type {number} */ p) => { const q = local(m, p); return q.whole && q.unit; }, L = [2, 3, 5, 7, 11, 13], out = () => L.filter((p) => !at(p)), det = () => { const [a, b, c, d, n] = MATRICES[m], x = a * d - b * c, y = n * n, g = gcd(x, y); return y === g ? String(x / g) : `${x / g}/${y / g}`; };
      function draw() {
        showM(); fig.clear(); frame(P, 142, 126); L.forEach((p, i) => { const x = -126 + 88 * (i % 3), y = i < 3 ? 12 : -90, ok = at(p); P.path(corners(x, y, 76, 78), { close: 1, fill: wash(ok ? 'green' : 'pink', 35), stroke: paint(ok ? 'green' : 'pink'), 'stroke-width': 1.8 }); P.text([x + 38, y + 52], `p = ${p}`, { ...SMALL, ...BOLD, fill: 'var(--ink)', 'text-anchor': 'middle' }, 0, 4); P.text([x + 38, y + 24], ok ? 'in' : local(m, p).whole ? 'det' : 'entries', { ...SMALL, fill: 'var(--ink)', 'text-anchor': 'middle' }, 0, 4); });
        const l = lines(fig, 312), o = out(); l(48, `determinant: ${det()}`, BOLD); l(84, o.length ? `not in the group for ${o.join(', ')}` : 'in the group for each p', bold(o.length ? 'pink' : 'green')); l(120, 'det: p divides the determinant'); l(144, 'entries: p in a denominator');
      }
      const start = () => { m = 't'; };
      const goals = fig.goals({
        state: () => [m.charCodeAt(0)],
        targets: [
          { goal: 'Find a matrix with determinant $1$ that does not lie in $K_2$.', setup: start, check: () => (det() !== '1' ? 'the determinant is not $1$.' : !at(2) || 'this matrix lies in $K_2$.'), why: '$\\frac12$ is not a $2$-adic whole number. So a determinant $1$ is not enough.' },
          { goal: 'Find a matrix with whole entries that does not lie in $K_p$ for some $p$.', setup: start, check: () => (L.some((p) => !local(m, p).whole) ? 'some entry is not whole.' : out().length > 0 || 'it lies in each $K_p$.'), why: 'The determinant is $5$. So the inverse matrix has the denominator $5$, and it is not in $\\operatorname{GL}_2(\\mathbb Z_5)$.' },
          { goal: 'Find a matrix with whole entries and determinant $1$ that does not lie in $K_p$ for some $p$.', setup: start, impossible: true, check: () => (L.some((p) => !local(m, p).whole) ? 'some entry is not whole.' : det() !== '1' ? 'the determinant is not $1$.' : 'it lies in each $K_p$.'), why: 'Whole numbers lie in $\\mathbb Z_p$ for each $p$, and $1$ is a unit in each $\\mathbb Z_p$. So the matrix lies in all $K_p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A better representative.
  lift: {
    height: 300, last: 250,
    desc: 'A square table of pairs of remainders. Green pairs have representatives without a common factor.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let n = 6, q = /** @type {Pt} */ ([1, 2]); const change = () => { goals.update(); draw(); }, showN = fig.choice('au-n', () => String(n), (/** @type {string} */ v) => { n = Number(v); q = [1, 2]; change(); }), up = () => lift(n, ...q);
      function draw() {
        showN(); fig.clear(); frame(P, 142, 126); const s = 34, x0 = -(s * n) / 2 + 8, y0 = -(s * n) / 2 + 8; for (const c of range(0, n - 1)) { P.text([x0 + s * c + s / 2 - 2, y0 - 12], String(c), SMALL, 0, 4); P.text([x0 - 12, y0 + s * c + s / 2 - 2], String(c), SMALL, 0, 4); for (const d of range(0, n - 1)) { const on = c === q[0] && d === q[1], o = corners(x0 + s * c, y0 + s * d, s - 4, s - 4); P.path(o, { close: 1, fill: wash(lift(n, c, d) ? 'green' : 'pink', 35), stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 3.5 : 1 }); P.tap(`p${c}${d}`, `${c}, ${d}`, on, o, () => { q = [c, d]; change(); }); } } P.text([x0 + s * n + 9, y0 - 12], 'c', { ...SMALL, ...BOLD, 'text-anchor': 'middle' }, 0, 4); P.text([x0 - 12, y0 + s * n + 7], 'd', { ...SMALL, ...BOLD, 'text-anchor': 'middle' }, 0, 4);
        const l = lines(fig, 312), u = up(), g = gcd(gcd(q[0], q[1]), n); l(48, `(c, d) = (${q[0]}, ${q[1]}) modulo ${n}`, bold('yellow')); l(84, `common factor of c, d, ${n}: ${g}`); l(120, u ? `without common factor: (${u[0]}, ${u[1]})` : `${g} divides all representatives`, bold(u ? 'green' : 'pink'));
      }
      const start = () => { n = 6; q = [1, 2]; };
      const goals = fig.goals({
        state: () => [n, ...q],
        targets: [
          { goal: 'Find a pair $(c,d)$ of the table that has a common factor larger than $1$, although other numbers with these remainders have none.', setup: start, check: () => (gcd(...q) === 1 ? 'these two numbers have no common factor.' : up() !== null || 'all numbers with these remainders have a common factor.'), why: 'We may add multiples of $N$ to $c$ and to $d$. This removes a common factor that does not divide $N$.' },
          { goal: 'Take $N=6$, and find a pair that no matrix in $\\operatorname{SL}_2(\\mathbb Z)$ has as its lower row, modulo $6$.', setup: start, check: () => (n !== 6 ? 'take $N=6$.' : up() === null || 'there is such a matrix.'), why: 'A common factor of $c$, $d$ and $6$ stays, if we add multiples of $6$.' },
          { goal: 'Take $N=5$, and find such a pair different from $(0,0)$.', setup: start, impossible: true, check: () => (n !== 5 ? 'take $N=5$.' : !q[0] && !q[1] ? 'this is $(0,0)$.' : 'there is a matrix for this pair.'), why: '$5$ is a prime. If $5$ does not divide both numbers, then $c$, $d$ and $5$ have no common factor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What changes, and what does not?
  track: {
    height: 300, last: 250,
    desc: 'On the left a point in the upper half-plane, on the right the value of the function on the group as an arrow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = slider(fig, 'au-r', 0, () => change()); let g = '1'; const change = () => { goals.update(); draw(); }, showG = fig.choice('au-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), t = () => 5 * R.v, M = () => matrix(g, t()), tau = () => point(M()), v = () => phi(M()), num = (/** @type {Pt} */ z, /** @type {number} */ k) => `${dec(z[0] + 0, k)} ${z[1] < -(0.5 * 10 ** -k) ? '−' : '+'} ${dec(Math.abs(z[1]), k)} i`;
      function draw() {
        showG(); R.show(`${t()}°`); fig.clear(); frame(P, 142, 126); const X = (/** @type {Pt} */ z) => /** @type {Pt} */ ([-86 + 34 * z[0], -78 + 62 * z[1]]); P.path([[-138, -78], [-6, -78]], { stroke: paint('mute'), 'stroke-width': 1.6 }); for (const k of [-1, 0, 1, 2]) { P.path([X([k, 0]), [X([k, 0])[0], -83]], { stroke: paint('mute'), 'stroke-width': 1.6 }); P.text([X([k, 0])[0], -96], neg(k), SMALL, 0, 4); } P.path(range(0, 36).map((i) => X([Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)])), { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); P.dot(X([0.3, 1.1]), 5, 'none', { stroke: paint('blue'), 'stroke-width': 1.6 }); P.dot(X(tau()), 6, paint('blue')); P.text([-72, 84], 'the point τ', SMALL, 0, 4);
        const C = 72, r = 54, u = v(); ring(P, [C, -10], r, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[C - r - 8, -10], [C + r + 8, -10]], { stroke: paint('mute'), 'stroke-width': 1 }); P.path([[C, -10 - r - 8], [C, -10 + r + 8]], { stroke: paint('mute'), 'stroke-width': 1 }); const m = Math.hypot(...u), e = /** @type {Pt} */ ([C + (r * u[0]) / m, -10 + (r * u[1]) / m]); P.path([[C, -10], e], { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot(e, 6, paint('yellow')); P.text([C, 84], 'the direction of φ', SMALL, 0, 4);
        const l = lines(fig, 312), f = form('d', ...tau()); l(48, `τ = ${num(tau(), 2)}`, bold('blue')); l(72, `1000 Δ(τ) = ${num([1000 * f[0], 1000 * f[1]], 2)}`); l(108, `1000 φ = ${num(u, 2)}`, bold('yellow')); l(132, `size of 1000 φ: ${dec(m, 2)}`, bold('yellow'));
      }
      const start = () => { g = '1'; R.v = 0; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), R.v],
        targets: [
          { goal: 'Do not turn. Find a $\\gamma$ for which $\\Delta(\\tau)$ changes.', setup: start, check: () => (R.v ? 'set the angle to $0$.' : g === 'S' || g === 'U' || '$\\Delta(\\tau)$ has the old value.'), why: '$\\Delta(\\gamma\\tau)=(c\\tau+d)^{12}\\Delta(\\tau)$. But $\\varphi$ keeps its value, because the factor $(ci+d)^{-12}$ of the new matrix cancels this.' },
          { goal: 'Find an angle for which $\\varphi$ takes the opposite value.', setup: start, check: () => (t() % 30 === 15 || 'the value is not the opposite one.'), why: 'A rotation by $\\theta$ multiplies $\\varphi$ by $e^{12i\\theta}$. For $\\theta=15^\\circ$ this is $-1$. The point $\\tau$ does not move.' },
          { goal: 'Do not turn. Find a $\\gamma$ for which $\\varphi$ changes.', setup: start, impossible: true, check: () => (R.v ? 'set the angle to $0$.' : '$\\varphi$ has the old value.'), why: '$\\varphi(\\gamma g)=\\varphi(g)$ for all $\\gamma\\in\\operatorname{GL}_2(\\mathbb Q)$. This is how $\\varphi$ was made.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The mean over one period.
  mean: {
    height: 300, last: 250,
    desc: 'A closed curve of the values of a modular form on a horizontal line of length one, with the mean value.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Y = slider(fig, 'au-y', 2, () => change()); let f = '4'; const change = () => { goals.update(); draw(); }, showF = fig.choice('au-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), y = () => 0.9 + 0.05 * Y.v, big = () => (f === 'd' ? Math.exp(2 * Math.PI * y()) : 1), curve = () => range(0, 72).map((i) => { const z = form(f, i / 72, y()); return /** @type {Pt} */ ([big() * z[0], big() * z[1]]); }), a0 = () => coefficient(f, 0), size = () => Math.max(...curve().map((z) => Math.hypot(z[0] - a0(), z[1])));
      function draw() {
        showF(); Y.show(dec(y(), 2)); fig.clear(); frame(P, 142, 126); const U = 40, X = (/** @type {Pt} */ z) => /** @type {Pt} */ ([-20 + U * z[0], U * z[1]]); P.path([[-138, 0], [138, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[-20, -122], [-20, 122]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.text([-30, -12], '0', SMALL, 0, 4); P.path(curve().map(X), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 }); P.dot(X([a0(), 0]), 6, paint('yellow'));
        const l = lines(fig, 312); l(48, `height y = ${dec(y(), 2)}`, BOLD); l(84, `mean: ${a0()}`, bold('yellow')); l(108, `farthest point from the mean: ${dec(size(), 3)}`, bold('blue')); l(144, a0() ? 'not a cusp form' : 'a cusp form', bold(a0() ? 'pink' : 'green'));
      }
      const start = () => { f = '4'; Y.v = 2; };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), Y.v],
        targets: [
          { goal: 'Find a form with the mean $0$.', setup: start, check: () => (a0() === 0 || 'the mean is $1$.'), why: '$\\Delta=q-24q^2+\\dots$ has no constant term. On a horizontal line $q$ runs once around $0$.' },
          { goal: 'Take $E_4$, and find a height at which all values are closer to $1$ than $0.05$.', setup: start, check: () => (f !== '4' ? 'take $E_4$.' : size() < 0.05 || `the largest distance is $${size().toFixed(2)}$.`), why: '$|q|=e^{-2\\pi y}$ becomes small very fast. High up in the half-plane only the constant term is left.' },
          { goal: 'Take $E_4$, and find a height with the mean $0$.', setup: start, impossible: true, check: () => (f !== '4' ? 'take $E_4$.' : 'the mean is $1$.'), why: 'The mean of $q^n$ over one period is $0$ for each $n\\ge1$. So the mean is always the constant term $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where are the parameters?
  par: {
    height: 300, last: 250,
    desc: 'The unit circle with the two solutions of the equation as points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'au-l', 13, () => change()); const change = () => { goals.update(); draw(); }, x = () => (T.v - 10) / 4, z = () => roots(x()), num = (/** @type {Pt} */ q) => (Math.abs(q[1]) < 1e-9 ? dec(q[0] + 0, 2) : `${dec(q[0] + 0, 2)} ${q[1] < 0 ? '−' : '+'} ${dec(Math.abs(q[1]), 2)} i`);
      function draw() {
        T.show(dec(x(), 2)); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const U = 62; ring(P, [0, 0], U, { fill: 'none', stroke: paint('mute'), 'stroke-width': 2 }); const [a, b] = z(); P.dot([U * b[0], U * b[1]], 7, paint('green')); P.dot([U * a[0], U * a[1]], 7, paint('yellow'));
        const l = lines(fig, 312), on = Math.abs(x()) <= 2; l(48, `λ = ${dec(x(), 2)}`, BOLD); l(84, `α = ${num(a)}`, bold('yellow')); l(108, `β = ${num(b)}`, bold('green')); l(144, `|α| = ${dec(Math.hypot(...a), 2)}, |β| = ${dec(Math.hypot(...b), 2)}`); l(180, on ? 'on the unit circle' : 'not on the unit circle', bold(on ? 'green' : 'pink'));
      }
      const start = () => { T.v = 13; };
      const goals = fig.goals({
        state: () => [T.v],
        targets: [
          { goal: 'Find $\\lambda$ for which the parameters are $i$ and $-i$.', setup: start, check: () => (x() === 0 || 'the parameters are other numbers.'), why: '$X^2+1=0$. This happens for an eigenform with $a_p=0$.' },
          { goal: 'Find $\\lambda$ for which the parameters do not lie on the unit circle.', setup: start, check: () => (Math.abs(x()) > 2 || 'both have the absolute value $1$.'), why: 'For $|\\lambda|\\gt2$ there are two real solutions, one inside the circle and one outside.' },
          { goal: 'Find $\\lambda$ for which both parameters lie outside of the unit circle.', setup: start, impossible: true, check: () => (Math.abs(x()) > 2 ? 'one of them lies inside.' : 'both lie on the circle.'), why: 'The product of the two solutions is $1$. So they cannot both be larger than $1$ in absolute value.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Old forms and new forms.
  level: {
    height: 300, last: 250,
    desc: 'Boxes for the levels p to the power m. In each level the boxes count the fixed vectors.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = slider(fig, 'au-c', 1, () => change()), M = slider(fig, 'au-v', 2, () => change()); const change = () => { goals.update(); draw(); }, dim = (/** @type {number} */ m = M.v) => Math.max(0, m - C.v + 1), up = ['1', 'p', 'p²', 'p³', 'p⁴', 'p⁵'], name = (/** @type {number} */ i) => `f(${i ? up[i] : ''}τ)`;
      function draw() {
        C.show(String(C.v)); M.show(String(M.v)); fig.clear(); frame(P, 142, 126); for (const m of range(0, 5)) { const x = -124 + 44 * m, on = m === M.v; P.text([x + 18, -108], up[m], { ...SMALL, ...(on ? BOLD : {}), 'text-anchor': 'middle' }, 0, 4); P.path([[x, -92], [x + 36, -92]], { stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 3 : 1.4 }); for (const i of range(0, dim(m) - 1)) P.path(corners(x, -86 + 32 * i, 36, 26), { close: 1, fill: wash(i ? 'blue' : m === C.v ? 'green' : 'blue', on ? 55 : 25), stroke: paint(m === C.v ? 'green' : on ? 'yellow' : 'blue'), 'stroke-width': on ? 2.4 : 1.2 }); }
        const l = lines(fig, 312), k = dim(); l(48, `level ${up[M.v]}`, bold('yellow')); l(72, pts(k, 'independent vector'), BOLD); if (k) { l(108, k < 4 ? range(0, k - 1).map(name).join(', ') : `${name(0)}, ${name(1)}, …, ${name(k - 1)}`, bold('blue')); l(144, k === 1 ? 'a newform' : 'only old forms from π', bold(k === 1 ? 'green' : 'blue')); } else l(108, 'the level is too small', bold('pink'));
      }
      const start = () => { C.v = 1; M.v = 2; };
      const goals = fig.goals({
        state: () => [C.v, M.v],
        targets: [
          { goal: 'Take $c=2$. Find the level at which there is exactly one vector.', setup: start, check: () => (C.v !== 2 ? 'take $c=2$.' : dim() === 1 || `the number of vectors is $${dim()}$.`), why: 'This is the level $p^c$ itself. The vector is the newform.' },
          { goal: 'Find $c$ and $m$ with exactly five vectors.', setup: start, check: () => (dim() === 5 || `the number is $${dim()}$.`), why: '$m-c+1=5$ means $m=c+4$. So $c=0$ and $m=4$, or $c=1$ and $m=5$.' },
          { goal: 'Find $c$ and $m$ with $m\\gt c$ and exactly one vector.', setup: start, impossible: true, check: () => (M.v <= C.v ? 'take $m$ larger than $c$.' : `the number is $${dim()}$.`), why: 'With $f(\\tau)$ also $f(p\\tau)$ belongs to each level $p^m$ with $m\\gt c$. So there are at least two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A product over the primes.
  euler: {
    height: 300, last: 250,
    desc: 'Bars for the factors of the first primes, and the product.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'au-k', 3, () => change()); let s = '2'; const change = () => { goals.update(); draw(); }, showS = fig.choice('au-s', () => s, (/** @type {string} */ v) => { s = v; change(); }), prod = () => PRIMES.slice(0, K.v).reduce((t, p) => t * factor(p, Number(s)), 1), all = () => range(1, 230).reduce((t, n) => t + TAU[n] * n ** (-5.5 - Number(s)), 0), off = () => Math.abs(prod() - all());
      function draw() {
        showS(); K.show(String(K.v)); fig.clear(); frame(P, 142, 126); const y = (/** @type {number} */ v) => -88 + 130 * v; P.path([[-138, y(1)], [138, y(1)]], { stroke: paint('mute'), 'stroke-width': 1.4, 'stroke-dasharray': '4 4' }); P.path([[-138, y(0)], [138, y(0)]], { stroke: paint('mute'), 'stroke-width': 1.6 }); PRIMES.forEach((p, i) => { const on = i < K.v, x = -133 + 27 * i; P.path(corners(x, y(0), 22, 130 * factor(p, Number(s))), { close: 1, fill: on ? wash('blue', 60) : 'none', stroke: paint(on ? 'blue' : 'mute'), 'stroke-width': 1.4 }); P.text([x + 11, -104], String(p), SMALL, 0, 4); });
        const l = lines(fig, 312); l(48, K.v ? `product of ${pts(K.v, 'factor')}: ${dec(prod(), 4)}` : 'no factor: 1', bold('blue')); l(84, `sum of the series: ${dec(all(), 4)}`, bold('yellow')); l(120, `difference: ${dec(off(), 4)}`, BOLD);
      }
      const start = () => { s = '2'; K.v = 3; };
      const goals = fig.goals({
        state: () => [Number(s), K.v],
        targets: [
          { goal: 'Take $s=3$, and find a number of primes for which the difference is less than $0.001$.', setup: start, check: () => (s !== '3' ? 'take $s=3$.' : off() < 0.001 || `the difference is $${off().toFixed(4)}$.`), why: 'For larger $s$ the factors come closer to $1$ faster.' },
          { goal: 'Find a number of primes at which one more prime makes the product larger.', setup: start, check: () => (K.v < 10 && factor(PRIMES[K.v], Number(s)) > 1 || 'the next factor is smaller than $1$, or it is not shown.'), hint: 'Look for a bar that is higher than the line.', why: 'If $\\lambda_p$ is positive and large enough, the factor is larger than $1$. For example, $\\tau(3)=252$.' },
          { goal: 'Find a prime whose factor is $0$.', setup: start, impossible: true, check: () => 'all bars have a positive height.', hint: 'Look at the formula for the factor.', why: 'A factor is $1$ divided by a number. So it is never $0$. And for $s\\gt1$ the product is not $0$ either.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The factor of the reflected wave.
  const: {
    height: 300, last: 250,
    desc: 'The graph of the function c for real s between one half and two, with a movable point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), W = slider(fig, 'au-w', 18, () => change()); const change = () => { goals.update(); draw(); }, s = () => 0.55 + 0.05 * W.v, pole = () => Math.abs(s() - 1) < 1e-9, X = (/** @type {number} */ v) => -132 + 176 * (v - 0.5), Y = (/** @type {number} */ v) => 11 * v;
      function draw() {
        W.show(dec(s(), 2)); fig.clear(); frame(P, 142, 126); P.path([[-138, 0], [138, 0]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([[X(1), -122], [X(1), 122]], { stroke: paint('pink'), 'stroke-width': 1.6, 'stroke-dasharray': '5 5' }); for (const v of [1, 1.5, 2]) P.text([X(v) + (v === 1 ? 12 : 0), -14], String(v), SMALL, 0, 4); const part = (/** @type {number} */ a, /** @type {number} */ b) => range(0, 60).map((i) => a + ((b - a) * i) / 60).map((v) => /** @type {Pt} */ ([X(v), Y(scatter(v))])).filter((q) => Math.abs(q[1]) < 122); P.path(part(0.502, 0.9995), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 }); P.path(part(1.0005, 2), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 }); const c = pole() ? 0 : scatter(s()), y = Y(c); if (!pole() && Math.abs(y) < 118) P.dot([X(s()), y], 6, paint('yellow')); else P.path([[X(s()), pole() ? -122 : y > 0 ? 80 : -80], [X(s()), pole() ? 122 : y > 0 ? 122 : -122]], { stroke: paint('yellow'), 'stroke-width': 4 });
        const l = lines(fig, 312); l(48, `s = ${dec(s(), 2)}`, BOLD); l(84, pole() ? 'c(s): a pole' : `c(s) = ${dec(c, 3)}`, bold('yellow')); l(120, pole() ? 'no mean at this s' : `mean: yˢ ${c < 0 ? '−' : '+'} ${dec(Math.abs(c), 2)} · y¹⁻ˢ`);
      }
      const start = () => { W.v = 18; };
      const goals = fig.goals({
        state: () => [W.v],
        targets: [
          { goal: 'Find the pole.', setup: start, check: () => (pole() || `here $c(s)$ is $${scatter(s()).toFixed(2)}$.`), why: 'It comes from the pole of $\\zeta(2s-1)$ at $2s-1=1$.' },
          { goal: 'Find an $s$ for which $c(s)$ is negative.', setup: start, check: () => (pole() ? 'this is the pole.' : scatter(s()) < 0 || 'here $c(s)$ is positive.'), why: 'For $\\frac12\\lt s\\lt1$ the number $\\zeta(2s-1)$ is negative, and all other factors are positive.' },
          { goal: 'Find an $s$ larger than $1$ for which $c(s)$ is negative.', setup: start, impossible: true, check: () => (s() < 1 + 1e-9 ? 'take $s$ larger than $1$.' : 'here $c(s)$ is positive.'), why: 'For $s\\gt1$ all four factors are positive. The Eisenstein series itself is then a sum of positive numbers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // More parameters from two.
  sym: {
    height: 300, last: 250,
    desc: 'The unit circle with the eigenvalues of a symmetric power, and their sum on the real line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'au-j', 1, () => change()), H = slider(fig, 'au-h', 4, () => change()); const change = () => { goals.update(); draw(); }, t = () => 15 * H.v, A = () => angles(K.v, t()), sum = () => A().reduce((s, a) => s + Math.cos((a * Math.PI) / 180), 0);
      function draw() {
        K.show(String(K.v)); H.show(`${t()}°`); fig.clear(); frame(P, 142, 126); const U = 78, c = 24, seen = /** @type {Record<string, number>} */ ({}); P.path([[-138, c], [138, c]], { stroke: paint('mute'), 'stroke-width': 1 }); P.path([[0, c - U - 6], [0, c + U + 6]], { stroke: paint('mute'), 'stroke-width': 1 }); ring(P, [0, c], U, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.8 }); for (const a of A()) { const k = String(((a % 360) + 360) % 360), m = (seen[k] = (seen[k] ?? 0) + 1), r = U - 11 * (m - 1); P.dot([r * Math.cos((a * Math.PI) / 180), c + r * Math.sin((a * Math.PI) / 180)], 5.5, paint('blue')); } P.path([[-132, -100], [132, -100]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const v of [-6, 0, 6]) P.path([[21 * v, -106], [21 * v, -94]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.text([0, -117], '0', SMALL, 0, 4); P.dot([21 * sum(), -100], 6, paint('yellow'));
        const l = lines(fig, 312), n = Object.keys(seen).length; l(48, `Sym${['⁰', '¹', '²', '³', '⁴', '⁵'][K.v]}: ${pts(K.v + 1, 'eigenvalue')}`, bold('blue')); l(72, n === K.v + 1 ? 'all different' : `only ${n} different`); l(108, `sum: ${dec(sum() + 0, 3)}`, bold('yellow'));
      }
      const start = () => { K.v = 1; H.v = 4; };
      const goals = fig.goals({
        state: () => [K.v, H.v],
        targets: [
          { goal: 'Take $k=2$, and find an angle for which the sum is $0$.', setup: start, check: () => (K.v !== 2 ? 'take $k=2$.' : Math.abs(sum()) < 1e-9 || `the sum is $${sum().toFixed(2)}$.`), why: 'The sum is $1+2\\cos2\\theta$. It is $0$ for $\\theta=60^\\circ$ and for $\\theta=120^\\circ$.' },
          { goal: 'Find $k\\ge1$ and an angle for which the sum is $-(k+1)$.', setup: start, check: () => (K.v < 1 ? 'take $k\\ge1$.' : Math.abs(sum() + K.v + 1) < 1e-9 || 'the sum is another number.'), why: 'For $\\theta=180^\\circ$ both parameters are $-1$. All eigenvalues are $(-1)^k$. This is $-1$ for odd $k$.' },
          { goal: 'Take $k=2$, and find an angle for which the sum is smaller than $-1$.', setup: start, impossible: true, check: () => (K.v !== 2 ? 'take $k=2$.' : `the sum is $${sum().toFixed(2)}$.`), why: 'The eigenvalues are $\\alpha^2$, $1$ and $\\beta^2$. The sum is $1+2\\cos2\\theta\\ge-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
