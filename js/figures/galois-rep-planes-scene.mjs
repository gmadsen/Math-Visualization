// ABOUTME: The figures of the page on Galois representations: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/galois-rep-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, add, circle, mul, num, pol, sub } from './plane-scene.mjs';
import { nameDots } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
const mod = (/** @type {number} */ x, /** @type {number} */ m) => ((x % m) + m) % m;
/** An arrow from p to q, `gap` pixels short at both ends. @param {any} P @param {Pt} p @param {Pt} q @param {string} c @param {number} [gap] */
function arrow(P, p, q, c, gap = 0) {
  const d = sub(q, p), L = abs(d); if (L * P.u < 2 * gap + 4) return;
  const e = /** @type {Pt} */ ([d[0] / L, d[1] / L]), at = (/** @type {number} */ s, /** @type {number} */ t) => /** @type {Pt} */ ([p[0] + e[0] * s - e[1] * t, p[1] + e[1] * s + e[0] * t]), g = gap / P.u, h = 9 / P.u, w = 4.5 / P.u;
  P.path([at(g, 0), at(L - g - h, 0)], { stroke: c, 'stroke-width': 2.5 }); P.path([at(L - g, 0), at(L - g - h, w), at(L - g - h, -w)], { close: 1, fill: c, stroke: c, 'stroke-width': 1 });
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
/** Three cubics x³ + bx + c with the primes that divide the discriminant. @type {Record<string, { name: string, b: number, c: number, bad: number[] }>} */
export const CUBICS = { s: { name: 'x³ − x − 1', b: -1, c: -1, bad: [23] }, r: { name: 'x³ − 2', b: 0, c: -2, bad: [2, 3] }, c: { name: 'x³ − 3x − 1', b: -3, c: -1, bad: [3] } };
/** The roots of a cubic modulo p. @param {string} f @param {number} p */
export const roots = (f, p) => Array.from({ length: p }, (_, x) => x).filter((x) => mod(x * x * x + CUBICS[f].b * x + CUBICS[f].c, p) === 0);
/** Curves y² + ay + bxy = x³ + a₂x² + a₄x + a₆ as [a₁, a₂, a₃, a₄, a₆]. @type {Record<string, { a: number[], bad: number[] }>} */
export const CURVES = { 11: { a: [0, -1, 1, 0, 0], bad: [11] }, 14: { a: [1, 0, 1, 4, -6], bad: [2, 7] }, 32: { a: [0, 0, 0, -1, 0], bad: [2] }, 37: { a: [0, 0, 1, -1, 0], bad: [37] } };
/** The number of points modulo p, with the point at infinity. @param {string | number} name @param {number} p */
export function points(name, p) { const [a1, a2, a3, a4, a6] = CURVES[name].a; let n = 1; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y + a1 * x * y + a3 * y - (x * x * x + a2 * x * x + a4 * x + a6), p) === 0) n++; return n; }
/** αᵏ + βᵏ for the roots of t² − at + q. @param {number} a @param {number} q @param {number} k */
export function powerTrace(a, q, k) { let s = 2, t = a; for (let i = 1; i < k; i++) [s, t] = [t, a * t - q * s]; return t; }
/** The matrix of G in the basis with the columns u, v. @param {number[]} G @param {Pt} u @param {Pt} v */
export function inBasis([a, b, c, d], u, v) { const D = u[0] * v[1] - u[1] * v[0], f = (/** @type {Pt} */ w) => /** @type {Pt} */ ([a * w[0] + b * w[1], c * w[0] + d * w[1]]), co = (/** @type {Pt} */ w) => [(w[0] * v[1] - w[1] * v[0]) / D, (u[0] * w[1] - u[1] * w[0]) / D], x = co(f(u)), y = co(f(v)); return [x[0], y[0], x[1], y[1]]; }
/** The vectors modulo 3 that the matrix fixes. @param {number[]} m */
export const fixedVectors = ([a, b, c, d]) => { const out = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) if (mod(a * x + b * y - x, 3) === 0 && mod(c * x + d * y - y, 3) === 0) out.push([x, y]); return out; };
const W = /** @type {Pt} */ ([-0.5, Math.sqrt(3) / 2]), H = Math.sqrt(3) / 2;
/** The symmetries of the triangle in a group of inertia. @type {Record<string, { name: string, maps: ((z: Pt) => Pt)[], dim: number }>} */
export const GROUPS = (() => {
  const turn = [0, 1, 2].map((k) => { const w = pol(1, (2 * Math.PI * k) / 3); return (/** @type {Pt} */ z) => mul(w, z); }), flip = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], -z[1]]);
  return { one: { name: 'only the identity', maps: [turn[0]], dim: 2 }, two: { name: 'the identity and a mirror', maps: [turn[0], flip], dim: 1 }, three: { name: 'the three turns', maps: turn, dim: 0 }, six: { name: 'all six symmetries', maps: [...turn, ...turn.map((t) => (/** @type {Pt} */ z) => t(flip(z)))], dim: 0 } };
})();
/** @param {string} g @param {Pt} v */
export const average = (g, v) => { const m = GROUPS[g].maps, s = m.reduce((t, f) => add(t, f(v)), /** @type {Pt} */ ([0, 0])); return /** @type {Pt} */ ([s[0] / m.length, s[1] / m.length]); };

// ---- the triangular grid of the numbers m + nω ----

const place = (/** @type {Pt} */ c) => /** @type {Pt} */ ([c[0] - c[1] / 2, c[1] * H]), coords = (/** @type {Pt} */ z) => { const n = z[1] / H; return /** @type {Pt} */ ([Math.round(z[0] + n / 2) + 0, Math.round(n) + 0]); };
const onGrid = (/** @type {Pt} */ z) => abs(sub(z, place(coords(z)))) < 1e-6;
/** The steps of the arrow keys: right by 1, up by 1 + ω or ω in turn. @param {Pt} z @param {Pt} d @returns {Pt} */
const step = (z, d) => { const c = coords(z); return place(d[0] ? [c[0] + d[0], c[1]] : [c[0] + (c[1] % 2 ? (d[1] > 0 ? 1 : 0) : d[1] > 0 ? 0 : -1), c[1] + d[1]]); };
/** @param {any} P @param {number} a @param {number} b */
function grid(P, a, b) { P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (let n = -4; n <= 4; n++) for (let m = -6; m <= 6; m++) { const z = place([m, n]); if (Math.abs(z[0]) < a - 0.05 && Math.abs(z[1]) < b - 0.05) P.dot(z, 2, paint('mute')); } }
const CORNERS = [0, 1, 2].map((k) => pol(1, (2 * Math.PI * k) / 3));

/** The two axes in a box. @param {number} a @returns {Pt[][]} */
const axes = (a) => [[[-a, 0], [a, 0]], [[0, -a], [0, a]]];

export const FIGURES = {
  // The roots of a cubic modulo p and the permutation of its complex roots.
  cubic: {
    height: 270,
    desc: 'One tile for each number modulo p. The tiles of the roots of the cubic are yellow. Beside them stands a matrix that permutes three basis vectors as Frobenius permutes the three roots.',
    draw(fig) {
      const P = fig.plane(145, 130, 27, 5, 4.5, true), s = fig.control('cu-p', 5), out = fig.control('cu-p-v'); let f = 's'; const p = () => PRIMES[+s.value], change = () => { goals.update(); draw(); }; s.addEventListener('input', change); const show = fig.choice('cu-f', () => f, (/** @type {string} */ v) => { f = v; change(); });
      const bad = () => CUBICS[f].bad.includes(p()), trace = () => roots(f, p()).length;
      function draw() {
        fig.clear(); show(); out.textContent = String(p()); const R = roots(f, p());
        for (let x = 0; x < p(); x++) { const c = x % 10, r = Math.floor(x / 10), on = R.includes(x); P.cell(-5 + c + 0.04, 3.5 - r + 0.04, 0.92, 0.92, on ? paint('yellow') : 'var(--inset)'); P.text([-4.5 + c, 4 - r], String(x), on ? { ...THICK, fill: 'var(--on-accent)', 'font-size': 13 } : { ...mid('mute'), 'font-size': 13 }, 0, 5); }
        const l = lines(fig, 312); l(30, `p = ${p()}`, bold('yellow')); l(54, R.length ? `${R.length === 1 ? 'root' : 'roots'} ${R.join(', ')}` : 'no roots');
        if (bad()) { l(94, 'a root counts twice or more:', bold('pink')); l(118, 'p divides the discriminant'); l(142, 'and we leave it out'); return; }
        const t = R.length, M = t === 3 ? ['1  0  0', '0  1  0', '0  0  1'] : t === 1 ? ['1  0  0', '0  0  1', '0  1  0'] : ['0  0  1', '1  0  0', '0  1  0']; l(94, t === 3 ? 'three fixed roots' : t === 1 ? 'one fixed root, two swapped' : 'a cycle of all three roots', bold('blue')); M.forEach((r, i) => l(124 + 22 * i, r.replace(/ {2}/g, '\u2003'))); l(202, `trace ${t}`, bold('green'));
      }
      const setup = () => { f = 's'; s.value = 5; }, now = () => (bad() ? `$${p()}$ divides the discriminant.` : `the trace is $${trace()}$.`);
      const goals = fig.goals({
        state: () => [f, +s.value],
        targets: [
          { goal: 'Take $x^3-x-1$. Find a prime at which the trace is $1$.', setup, check: () => (f !== 's' ? 'this is another cubic.' : (!bad() && trace() === 1) || now()), hint: 'Try the next primes.', why: 'The cubic has one root modulo $p$ and a factor of degree $2$ without roots. Frobenius fixes one root and swaps the other two.' },
          { goal: 'Find a cubic and a prime at which Frobenius is the identity.', setup, check: () => (!bad() && trace() === 3) || now(), hint: 'The cubic needs three different roots modulo $p$. The third cubic is the quickest.', why: 'All three roots lie in $\\mathbb F_p$, so $x\\mapsto x^p$ fixes them. For $x^3-x-1$ the first such prime is $59$, for $x^3-2$ it is $31$, and for $x^3-3x-1$ it is $17$.' },
          { goal: 'Find a prime that does not divide the discriminant and at which the trace is $2$.', setup, impossible: true, check: () => now(), why: 'The trace of a permutation matrix is the number of fixed elements. A permutation of three roots that fixes two of them fixes the third one too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One symmetry of the triangle in a basis that the reader chooses.
  basis: {
    height: 300, last: 262,
    desc: 'A triangle with its corners at the three cube roots of 1, on a triangular grid. The yellow and the blue arrow are a basis. The matrix of the chosen symmetry in this basis stands beside it.',
    draw(fig) {
      const P = fig.plane(145, 145, 52, 2.6, 2.6, true); let g = 'turn'; /** @type {Pt} */ let u = [1, 0]; /** @type {Pt} */ let v = [0, 1]; const G = () => (g === 'turn' ? [0, -1, 1, -1] : [0, 1, 1, 0]), M = () => inBasis(G(), u, v), change = () => { goals.update(); draw(); }; const show = fig.choice('ba-g', () => g, (/** @type {string} */ x) => { g = x; change(); });
      const frac = (/** @type {number} */ x) => { for (let q = 1; q < 40; q++) if (Math.abs(x * q - Math.round(x * q)) < 1e-6) return num(Math.round(x * q)) + (q > 1 ? `/${q}` : ''); return num(x); }, whole = () => M().every((x) => Math.abs(x - Math.round(x)) < 1e-6);
      function draw() {
        fig.clear(); show(); grid(P, 2.6, 2.6); P.path(CORNERS, { close: 1, stroke: paint('mute'), 'stroke-width': 2 });
        if (g === 'flip') { const e = pol(1, Math.PI / 3); P.path([[-2.6 / H * e[0], -2.6], [2.6 / H * e[0], 2.6]], { stroke: paint('pink'), 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }); }
        const both = /** @type {[string, Pt, Pt, string][]} */ ([['u', u, v, 'yellow'], ['v', v, u, 'blue']]);
        for (const [, z, , c] of both) arrow(P, [0, 0], place(z), paint(c), 0);
        for (const [k, z, w, c] of both) {
          const at = place(z);
          const ok = (/** @type {Pt} */ q) => Math.abs(q[0]) <= 2.3 && Math.abs(q[1]) <= 2.3 && onGrid(q) && Math.abs(coords(q)[0] * w[1] - coords(q)[1] * w[0]) > 0, set = (/** @type {Pt} */ q) => { if (!ok(q)) return; if (k === 'u') u = coords(q); else v = coords(q); change(); };
          P.drag(k, `the basis vector ${k}`, at, { ok, step: [0.5, H], color: paint(c), say: (/** @type {Pt} */ q) => { const n = coords(q); return `${num(n[0])} + ${num(n[1])} ω`; }, by: (/** @type {Pt} */ d) => step(at, d) }, set);
        }
        const e = pol(5, Math.PI / 3); nameDots(P, 2.6, 2.6, both.map(([, z]) => [place(z), 10]), both.map(([k, z, , c]) => [place(z), k, { ...THICK, ...mid(c), class: 'halo' }]), [[...CORNERS, CORNERS[0]], ...both.map(([, z]) => /** @type {Pt[]} */ ([[0, 0], place(z)])), ...(g === 'flip' ? [/** @type {Pt[]} */ ([[-e[0], -e[1]], e])] : [])]);
        const l = lines(fig, 312), m = M(); l(40, 'the matrix in this basis'); l(70, 'first row', bold('mute')); l(94, `${frac(m[0])}\u2003 ${frac(m[1])}`, BOLD); l(122, 'second row', bold('mute')); l(146, `${frac(m[2])}\u2003 ${frac(m[3])}`, BOLD); l(190, `trace ${num(m[0] + m[3])}`, bold('green')); l(214, `determinant ${num(m[0] * m[3] - m[1] * m[2])}`, bold('green')); l(238, g === 'turn' ? 't² + t + 1' : 't² − 1', bold('green'));
      }
      const start = (/** @type {string} */ x) => () => { g = x; u = [1, 0]; v = [0, 1]; }, now = () => { const m = M(); return `the trace is $${num(m[0] + m[3])}$.`; };
      const goals = fig.goals({
        state: () => [g, u, v],
        targets: [
          { goal: 'Take the mirror. Find a basis in which its matrix is diagonal.', setup: start('flip'), check: () => { const m = M(); return g !== 'flip' ? 'this is the turn.' : (near(m[1], 0) && near(m[2], 0)) || 'one of the entries beside the diagonal is not $0$.'; }, hint: 'Put one vector on the dashed line and the other one at a right angle to it.', why: 'The mirror fixes the vectors on the dashed line and changes the sign of those at right angles to it. The matrix has $1$ and $-1$ on the diagonal.' },
          { goal: 'Take the turn. Find a basis in which some entry of its matrix is not a whole number.', setup: start('turn'), check: () => (g !== 'turn' ? 'this is the mirror.' : !whole() || 'all entries are whole numbers.'), hint: 'Make one of the vectors twice as long.', why: 'The entries depend on the basis, even whether they are whole numbers. The trace $-1$ and the determinant $1$ do not.' },
          { goal: 'Take the turn. Find a basis in which the trace is not $-1$.', setup: start('turn'), impossible: true, check: () => now(), why: 'In another basis the matrix $M$ becomes $B^{-1}MB$. Since $\\operatorname{tr}(XY)=\\operatorname{tr}(YX)$, the trace of $B^{-1}MB$ is the trace of $MBB^{-1}=M$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Frobenius on the ninth roots of 1.
  clock: {
    height: 300, last: 214,
    desc: 'The nine ninth roots of 1 on a circle, numbered by their exponents. Arrows show the map that raises each one to the power p. The three cube roots of 1 are pink.',
    draw(fig) {
      const P = fig.plane(145, 145, 105, 1.35, 1.35, true), s = fig.control('cl-p', 0), out = fig.control('cl-p-v'), ALL = PRIMES.filter((p) => p !== 3), p = () => ALL[+s.value], change = () => { goals.update(); draw(); }; s.addEventListener('input', change); const at = (/** @type {number} */ a) => pol(1, (2 * Math.PI * a) / 9), third = () => p() % 3 === 1, ninth = () => p() % 9 === 1;
      function draw() {
        fig.clear(); out.textContent = String(p()); P.path(circle([0, 0], 1), { stroke: paint('line'), 'stroke-width': 1.5 });
        for (let a = 0; a < 9; a++) { const b = (a * p()) % 9; if (a !== b) arrow(P, at(a), at(b), a % 3 ? paint('blue') : paint('pink'), 9); }
        for (let a = 0; a < 9; a++) { const fixed = (a * p()) % 9 === a; P.dot(at(a), 7, a % 3 ? paint('blue') : paint('pink')); if (fixed) P.ring(at(a), 12 / P.u, { stroke: paint('green'), 'stroke-width': 2.5 }); const d = pol(25, (2 * Math.PI * a) / 9); P.text(at(a), String(a), { ...THICK, ...mid(a % 3 ? 'blue' : 'pink') }, d[0], 5 - d[1]); }
        const l = lines(fig, 312), n = Array.from({ length: 9 }, (_, a) => a).filter((a) => (a * p()) % 9 === a).length; l(46, `p = ${p()}`, bold('yellow')); l(74, `ζ^a goes to ζ^{${p()}a}`); l(98, `${p()} = ${p() % 9} modulo 9`); l(122, `${p()} = ${p() % 3} modulo 3`, bold('pink')); l(162, n === 1 ? '1 fixed root, with a green ring' : `${n} fixed roots, with green rings`, bold('green'));
      }
      const setup = () => { s.value = 0; }, now = () => `$${p()}\\equiv${p() % 9}$ modulo $9$.`;
      const goals = fig.goals({
        state: () => [+s.value],
        targets: [
          { goal: 'Find a prime for which Frobenius fixes all nine roots.', setup, check: () => ninth() || now(), hint: 'The exponent $p$ must have the remainder $1$ modulo $9$.', why: 'Then $\\zeta^p=\\zeta$. The primes $19$ and $37$ are the first two.' },
          { goal: 'Find a prime for which Frobenius fixes the three cube roots of $1$, but not all nine roots.', setup, check: () => (third() && !ninth()) || now(), hint: 'Look for the remainder $1$ modulo $3$, but not modulo $9$.', why: 'For example $7$. The matrix of size $1$ modulo $3$ is $1$, and modulo $9$ it is $7$.' },
          { goal: 'Find a prime for which Frobenius fixes the root with the number $1$, but not all cube roots of $1$.', setup, impossible: true, check: () => now(), why: 'The root with the number $3$ is the third power of $\\zeta$. If $\\zeta$ is fixed, so are all its powers. The number modulo $9$ determines the number modulo $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A matrix modulo 3 on the points of order 3.
  torsion: {
    height: 290, last: 214,
    desc: 'Nine points in a square: the vectors with two entries modulo 3. An arrow leads from each vector to its image under the matrix. Fixed vectors have a green ring.',
    draw(fig) {
      const P = fig.plane(145, 145, 88, 1.5, 1.5, true); let m = [0, 2, 1, 0]; const det = () => mod(m[0] * m[3] - m[1] * m[2], 3), n = () => fixedVectors(m).length, change = () => { goals.update(); draw(); }, low = (/** @type {number} */ x) => mod(x + 1, 3) - 1; fig.press('to-m', (/** @type {string} */ v) => { m = m.map((x, i) => (i === +v ? (x + 1) % 3 : x)); change(); });
      function draw() {
        fig.clear(); P.path([[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]], { close: 1, fill: 'var(--inset)', stroke: paint('line') });
        const V = /** @type {Pt[]} */ ([-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [x, y]))); if (det()) for (const z of V) { const w = /** @type {Pt} */ ([low(m[0] * z[0] + m[1] * z[1]), low(m[2] * z[0] + m[3] * z[1])]), d = sub(w, z), L = abs(d); if (!L) continue; const o = /** @type {Pt} */ ([(-d[1] / L) * 0.09, (d[0] / L) * 0.09]); arrow(P, add(z, o), add(w, o), paint('blue'), 10); }
        for (const z of V) { P.dot(z, 7, z[0] || z[1] ? paint('ink') : paint('mute')); if (det() && fixedVectors(m).some((f) => f[0] === z[0] && f[1] === z[1])) P.ring(z, 13 / P.u, { stroke: paint('green'), 'stroke-width': 2.5 }); }
        const l = lines(fig, 312); l(40, 'M, modulo 3', bold('blue')); l(66, `${m[0]}\u2003 ${m[1]}`, BOLD); l(88, `${m[2]}\u2003 ${m[3]}`, BOLD); l(126, `determinant ${det()}`, bold(det() ? 'yellow' : 'pink')); l(150, `trace ${mod(m[0] + m[3], 3)}`); l(190, det() ? `${n()} fixed ${n() === 1 ? 'vector' : 'vectors'}` : 'M has no inverse', bold(det() ? 'green' : 'pink'));
      }
      const setup = () => { m = [0, 2, 1, 0]; }, now = () => (det() ? `the determinant is $${det()}$, and $${n()}$ ${n() === 1 ? 'vector is' : 'vectors are'} fixed.` : 'the determinant is $0$, so this is not a symmetry.');
      const goals = fig.goals({
        state: () => m,
        targets: [
          { goal: 'Find a matrix with the determinant $1$ that fixes exactly three vectors.', setup, check: () => (det() === 1 && n() === 3) || now(), hint: 'Put $1$ on the diagonal, and only one of the other two entries is $0$.', why: 'The matrix fixes one vector other than $0$ and its multiples. Both eigenvalues are $1$, but it is not the identity.' },
          { goal: 'Find a matrix with the determinant $2$ that fixes exactly three vectors.', setup, check: () => (det() === 2 && n() === 3) || now(), hint: 'Try a diagonal matrix.', why: 'The eigenvalues are $1$ and $2$. So a curve can have exactly three of the nine points over $\\mathbb F_p$ also if $p\\equiv2$ modulo $3$.' },
          { goal: 'Find a matrix with the determinant $2$ that fixes all nine vectors.', setup, impossible: true, check: () => now(), why: 'Only the identity fixes all vectors, and its determinant is $1$. So if all nine points have coordinates in $\\mathbb F_p$, then $p\\equiv1$ modulo $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The two eigenvalues of Frobenius for an elliptic curve.
  hasse: {
    height: 300, last: 238,
    desc: 'The circle of radius 1 with the two eigenvalues of Frobenius, divided by the square root of p. They are mirror images in the real axis.',
    draw(fig) {
      const P = fig.plane(145, 145, 104, 1.35, 1.35), s = fig.control('ha-p', 0), out = fig.control('ha-p-v'); let c = '11'; const p = () => PRIMES[+s.value], bad = () => CURVES[c].bad.includes(p()), a = () => p() + 1 - points(c, p()), change = () => { goals.update(); draw(); }; s.addEventListener('input', change); const show = fig.choice('ha-c', () => c, (/** @type {string} */ v) => { c = v; change(); });
      function draw() {
        fig.clear(); show(); out.textContent = String(p()); P.path(circle([0, 0], 1), { stroke: paint('mute'), 'stroke-width': 1.5 }); const l = lines(fig, 312); l(46, `p = ${p()}`, bold('yellow'));
        if (bad()) { l(86, 'modulo this prime', bold('pink')); l(110, 'the curve has a singular point'); return; }
        const x = a() / (2 * Math.sqrt(p())), z = /** @type {Pt} */ ([x, Math.sqrt(1 - x * x)]), w = /** @type {Pt} */ ([x, -z[1]]); P.path([z, w], { stroke: paint('green'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); P.dot(z, 8, paint('yellow')); P.dot(w, 8, paint('blue')); nameDots(P, 1.35, 1.35, [[z, 8], [w, 8]], [[z, 'α', { ...THICK, ...mid('yellow') }], [w, 'β', { ...THICK, ...mid('blue') }]], [circle([0, 0], 1), [z, w], ...axes(1.35)]);
        l(74, `${points(c, p())} points modulo ${p()}`); l(98, `trace: ${p()} + 1 − ${points(c, p())} = ${num(a())}`, bold('green')); l(138, `t² ${a() ? `${a() > 0 ? '−' : '+'} ${Math.abs(a()) === 1 ? '' : Math.abs(a())}t ` : ''}+ ${p()}`, BOLD); l(178, 'the picture shows'); l(202, `α and β divided by √${p()}`);
      }
      const setup = () => { c = '11'; s.value = 0; }, now = () => (bad() ? 'the curve has a singular point modulo this prime.' : `the curve has $${points(c, p())}$ points modulo $${p()}$, and the trace is $${num(a()).replace('−', '-')}$.`);
      const goals = fig.goals({
        state: () => [c, +s.value],
        targets: [
          { goal: 'Take the first curve. Find a prime $p$ for which it has exactly $p$ points.', setup, check: () => (c !== '11' ? 'this is another curve.' : (!bad() && a() === 1) || now()), hint: 'Then the trace is $1$.', why: 'For $p=5$ there are five points, so $a_5=5+1-5=1$.' },
          { goal: 'Find a curve and a prime for which the two eigenvalues are $\\pm i\\sqrt p$.', setup, check: () => (!bad() && a() === 0) || now(), hint: 'The sum of the eigenvalues is then $0$. Try the second curve.', why: 'For $y^2=x^3-x$ this happens for every prime $p\\equiv3$ modulo $4$. Then exactly one of $x$ and $-x$ gives a square, if $x^3-x\\ne0$, so there are $p+1$ points.' },
          { goal: 'Find a curve and a prime for which $\\alpha$ is a real number.', setup, impossible: true, check: () => now(), why: '$\\alpha$ is real only if $a_p^2-4p\\ge0$. By the theorem of Hasse below, $a_p^2\\le4p$. So $a_p^2=4p$, but $4p$ is not a square for a prime $p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A matrix with one invariant line, two or all of them.
  block: {
    height: 300, last: 262,
    desc: 'A plane with two basis vectors. The first one is doubled. The reader chooses the image of the second one. Lines that the map keeps are yellow.',
    draw(fig) {
      const P = fig.plane(145, 145, 40, 3.3, 3.3); /** @type {Pt} */ let w = [1, 1]; const change = () => { goals.update(); draw(); }, count = () => (w[1] !== 2 ? 2 : w[0] ? 1 : Infinity);
      function draw() {
        fig.clear(); if (count() === Infinity) P.path([[-3.3, -3.3], [3.3, -3.3], [3.3, 3.3], [-3.3, 3.3]], { close: 1, fill: wash('yellow', 16), stroke: 'none' }); P.path([[-3.3, 0], [3.3, 0]], { stroke: paint('yellow'), 'stroke-width': 3 });
        if (count() === 2) { const d = /** @type {Pt} */ ([w[0], w[1] - 2]), k = 3.3 / Math.max(Math.abs(d[0]), Math.abs(d[1])); P.path([[-d[0] * k, -d[1] * k], [d[0] * k, d[1] * k]], { stroke: paint('yellow'), 'stroke-width': 3 }); }
        arrow(P, [0, 0], [2, 0], paint('green')); arrow(P, [0, 0], [0, 1], paint('mute')); arrow(P, [0, 0], w, paint('blue')); P.drag('w', 'the image of the second basis vector', w, { ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 2 && Math.abs(z[1]) <= 3 && z[1] !== 0, step: 1, color: paint('blue'), say: (/** @type {Pt} */ z) => `(${num(z[0])}, ${num(z[1])})`, by: (/** @type {Pt} */ d) => [Math.max(-2, Math.min(2, w[0] + d[0])), (() => { const y = w[1] + d[1]; return Math.max(-3, Math.min(3, y === 0 ? d[1] : y)); })()] }, (/** @type {Pt} */ z) => { w = z; change(); });
        const l = lines(fig, 312); l(40, 'the matrix'); l(66, `2\u2003 ${num(w[0])}`, BOLD); l(88, `0\u2003 ${num(w[1])}`, BOLD); l(126, `trace ${num(2 + w[1])}`, bold('green')); l(150, `determinant ${num(2 * w[1])}`, bold('green')); l(190, 'lines that the map keeps:'); l(214, count() === 2 ? 'two' : count() === 1 ? 'only one' : 'all of them', bold('yellow'));
      }
      const setup = () => { w = [1, 1]; }, now = () => `the map keeps ${count() === 2 ? 'two lines' : count() === 1 ? 'one line' : 'all lines'}.`;
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Make the map keep only one line.', setup, check: () => count() === 1 || now(), hint: 'The two eigenvalues must be equal.', why: 'Both eigenvalues are $2$, but the entry above the diagonal is not $0$. The line has no partner that the map keeps too.' },
          { goal: 'Make the map keep every line through $0$.', setup, check: () => count() === Infinity || now(), hint: 'The map must stretch all vectors by the same factor.', why: 'The matrix is $2I$. It has the same trace and the same determinant as the matrices with only one such line.' },
          { goal: 'Find an image of the second vector for which the map does not keep the horizontal line.', setup, impossible: true, check: () => now(), why: 'The first basis vector is doubled, whatever happens to the second one. The $0$ in the lower left corner says exactly this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Powers of Frobenius over the fields with 2, 4, 8, … elements.
  powers: {
    height: 300, last: 238,
    desc: 'The circle of radius 1 with the powers of the first eigenvalue of Frobenius, each divided by its absolute value. The power that is chosen is yellow.',
    draw(fig) {
      const P = fig.plane(145, 145, 104, 1.35, 1.35), s = fig.control('pw-k', 1), out = fig.control('pw-k-v'); let a = -1; const k = () => +s.value, T = () => powerTrace(a, 2, k()), N = (/** @type {number} */ j) => 2 ** j + 1 - powerTrace(a, 2, j), change = () => { goals.update(); draw(); }; s.addEventListener('input', change); const show = fig.choice('pw-a', () => a, (/** @type {string} */ v) => { a = +v; change(); }), at = (/** @type {number} */ j) => pol(1, j * Math.acos(a / (2 * Math.SQRT2))), real = () => T() ** 2 === 4 * 2 ** k();
      function draw() {
        fig.clear(); show(); out.textContent = String(k()); P.path(circle([0, 0], 1), { stroke: paint('mute'), 'stroke-width': 1.5 }); P.path(Array.from({ length: k() }, (_, i) => at(i + 1)), { stroke: paint('line'), 'stroke-width': 1.5 }); for (let j = 1; j < k(); j++) P.dot(at(j), 5, paint('blue')); P.path([[0, 0], at(k())], { stroke: paint('yellow'), 'stroke-width': 2 }); P.dot(at(k()), 8, paint('yellow')); const z = at(k()); nameDots(P, 1.35, 1.35, Array.from({ length: k() }, (_, i) => [at(i + 1), i + 1 === k() ? 8 : 5]), [[z, `α^${k()}`, { ...THICK, class: 'halo', ...mid('yellow') }]], [circle([0, 0], 1), [[0, 0], z], Array.from({ length: k() }, (_, i) => at(i + 1)), ...axes(1.35)]);
        const l = lines(fig, 312); l(46, `k = ${k()}`, bold('yellow')); l(74, `α^${k()} + β^${k()} = ${num(T())}`, bold('green')); l(114, `the field with ${2 ** k()} elements:`); l(138, `${2 ** k()} + 1 ${T() < 0 ? '+' : '−'} ${Math.abs(T())} = ${N(k())}`); l(162, `${N(k())} ${N(k()) === 1 ? 'point' : 'points'} on the curve`, bold('blue')); l(202, `modulo 2: ${N(1)} ${N(1) === 1 ? 'point' : 'points'}`);
      }
      const start = (/** @type {number} */ b) => () => { a = b; s.value = 1; }, now = () => `there are $${N(k())}$ points over the field with $${2 ** k()}$ elements, and $${N(1)}$ over $\\mathbb F_2$.`;
      const goals = fig.goals({
        state: () => [a, k()],
        targets: [
          { goal: 'Take the trace $-2$. Find a larger field over which the curve has no new points.', setup: start(-2), check: () => (a !== -2 ? 'this is another trace.' : (k() > 1 && N(k()) === N(1)) || now()), hint: 'Try $k=2$ first.', why: 'Here $\\alpha=-1+i$ and $\\alpha^2=-2i$, so $\\alpha^2+\\beta^2=0$. There are $4+1-0=5$ points, as many as over $\\mathbb F_2$.' },
          { goal: 'Find a trace and a number $k$ for which $\\alpha^k$ is real.', setup: start(-1), check: () => real() || `$\\alpha^{${k()}}$ is not on the real axis.`, hint: 'Try the traces $0$, $2$ and $-2$.', why: 'For the trace $0$ we have $\\alpha^2=-2$. For the traces $\\pm2$ we have $\\alpha^4=-4$. Over these fields Frobenius multiplies by a whole number.' },
          { goal: 'Find a trace and a number $k$ for which the number of points is not a multiple of the number over $\\mathbb F_2$.', setup: start(-1), impossible: true, check: () => now(), why: 'The points over $\\mathbb F_2$ form a subgroup of the finite group of points over $\\mathbb F_{2^k}$. By the theorem of Lagrange its order divides the order of the group.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What a group of symmetries of the triangle leaves fixed.
  inertia: {
    height: 300, last: 238,
    desc: 'A triangle on a triangular grid, a vector v and its images under a group of symmetries. Their average is green. The vectors that the whole group fixes are pink.',
    draw(fig) {
      const P = fig.plane(145, 145, 52, 2.6, 2.6, true); let g = 'two'; /** @type {Pt} */ let v = place([1, 1]); const change = () => { goals.update(); draw(); }, show = fig.choice('in-g', () => g, (/** @type {string} */ x) => { g = x; change(); }), m = () => average(g, v), fixed = () => abs(sub(m(), v)) < 1e-6;
      function draw() {
        fig.clear(); show(); grid(P, 2.6, 2.6); const { maps, dim } = GROUPS[g]; if (dim === 2) P.path([[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]], { close: 1, fill: wash('pink', 14), stroke: 'none' }); else if (dim === 1) P.path([[-2.6, 0], [2.6, 0]], { stroke: paint('pink'), 'stroke-width': 3 }); P.path(CORNERS, { close: 1, stroke: paint('mute'), 'stroke-width': 2 });
        for (const f of maps) { const z = f(v); if (abs(sub(z, v)) > 1e-6) { P.path([[0, 0], z], { stroke: paint('blue'), 'stroke-width': 1.5 }); P.dot(z, 6, paint('blue')); } } arrow(P, [0, 0], v, paint('yellow')); P.dot(m(), 6, paint('green'));
        const set = (/** @type {Pt} */ z) => { if (!ok(z)) return; v = place(coords(z)); change(); }, ok = (/** @type {Pt} */ z) => abs(z) > 0.1 && abs(z) < 2.1 && onGrid(z); P.drag('v', 'the vector v', v, { ok, step: [0.5, H], say: (/** @type {Pt} */ q) => { const n = coords(q); return `${num(n[0])} + ${num(n[1])} ω`; }, by: (/** @type {Pt} */ d) => { let z = step(v, d); if (abs(z) < 0.1) z = step(z, d); return z; } }, set);
        const l = lines(fig, 312); l(46, 'the group', bold('mute')); l(70, GROUPS[g].name); l(110, fixed() ? 'v is fixed' : abs(m()) < 1e-6 ? 'the average is 0' : 'the average is not 0', bold('green')); l(150, 'the fixed vectors form', bold('pink')); l(174, dim === 2 ? 'the whole plane, dimension 2' : dim === 1 ? 'a line, dimension 1' : 'only 0, dimension 0'); l(214, `2 − ${dim} = ${2 - dim}`, BOLD);
      }
      const start = (/** @type {string} */ x) => () => { g = x; v = place([1, 1]); };
      const goals = fig.goals({
        state: () => [g, v],
        targets: [
          { goal: 'Take the mirror. Find a vector whose average is $0$.', setup: start('two'), check: () => (g !== 'two' ? 'this is another group.' : abs(m()) < 1e-6 || 'the average is not $0$.'), hint: 'The vector must be at a right angle to the pink line.', why: 'The mirror maps this vector to its negative. Every vector is the sum of one on the line and one at a right angle to it, and the average keeps only the first one.' },
          { goal: 'Take the mirror. Find a vector that it fixes.', setup: start('two'), check: () => (g !== 'two' ? 'this is another group.' : fixed() || 'the mirror moves this vector.'), hint: 'It must lie on the pink line.', why: 'These vectors form a line. So one of the two dimensions is lost, and the exponent below is $1$ if the ramification is tame.' },
          { goal: 'Take the three turns. Find a vector other than $0$ that they fix.', setup: start('three'), impossible: true, check: () => 'the turns move this vector.', why: 'A turn by $120^\\circ$ fixes only the centre. The average of the three images is always $0$, because $1+\\omega+\\omega^2=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The numbers of points of a curve modulo many primes, modulo m.
  congruence: {
    height: 290, last: 190,
    desc: 'One tile for each prime at which the curve has no singular point. It shows the number of points modulo the prime. The tile is green if m divides this number.',
    draw(fig) {
      const P = fig.plane(145, 130, 56, 2.5, 2.25, true), s = fig.control('co-m', 2), out = fig.control('co-m-v'); let c = '11'; const m = () => +s.value, change = () => { goals.update(); draw(); }; s.addEventListener('input', change); const show = fig.choice('co-c', () => c, (/** @type {string} */ v) => { c = v; change(); }), list = () => PRIMES.filter((p) => p < 48 && !CURVES[c].bad.includes(p)), hits = () => list().filter((p) => points(c, p) % m() === 0).length, all = () => hits() === list().length;
      function draw() {
        fig.clear(); show(); out.textContent = String(m()); list().forEach((p, i) => { const x = -2.5 + (i % 5), y = 1.25 - 1.5 * Math.floor(i / 5), n = points(c, p), on = n % m() === 0; P.cell(x + 0.03, y - 0.42, 0.94, 1.36, on ? wash('green', 30) : 'var(--inset)'); P.text([x + 0.5, y + 0.45], String(n), { ...THICK, ...(on ? {} : mid('mute')) }, 0, 5); P.text([x + 0.5, y - 0.08], `p = ${p}`, { ...(on ? {} : mid('mute')), 'font-size': 12 }, 0, 5); });
        const l = lines(fig, 312); l(46, `m = ${m()}`, bold('yellow')); l(74, 'm divides the number of points'); l(98, `for ${hits()} of ${list().length} primes`, bold('green')); l(138, all() ? 'for all of them' : 'not for all of them', bold(all() ? 'green' : 'mute'));
      }
      const start = (/** @type {string} */ x) => () => { c = x; s.value = 2; }, now = () => `$${m()}$ divides the number of points for $${hits()}$ of $${list().length}$ primes.`, other = 'this is another curve.';
      const goals = fig.goals({
        state: () => [c, m()],
        targets: [
          { goal: 'Take the first curve. Find a number $m$ that divides all these numbers of points.', setup: start('11'), check: () => (c !== '11' ? other : all() || now()), hint: 'For $p=2$ there are five points.', why: 'The curve has five points with rational coordinates, and they form a group of order $5$. For each of these primes they stay different modulo $p$, so $5$ divides the number of points.' },
          { goal: 'Take the second curve. Find the largest $m$ that divides all these numbers.', setup: start('14'), check: () => (c !== '14' ? other : !all() ? now() : m() === 6 || 'there is a larger one.'), hint: 'For $p=3$ there are six points.', why: 'This curve has six rational points of finite order. They stay different modulo each of these primes, so $6$ divides the number of points. For $p=3$ there are exactly six.' },
          { goal: 'Take the third curve. Find an $m\\ge2$ that divides all these numbers.', setup: start('37'), impossible: true, check: () => (c !== '37' ? other : now()), why: 'There are five points modulo $2$ and seven points modulo $3$. No number above $1$ divides both.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
