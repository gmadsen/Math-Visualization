// ABOUTME: The figures of the schemes page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/scheme-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { box, fmt, mul, num } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 }, THICK = { 'font-weight': 700 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` }), mid = (/** @type {string} */ c) => ({ fill: `var(--${c})` });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const tex = (/** @type {string} */ s) => s.replaceAll('−', '-');
/** A panel without grid, in pixels: its frame. @param {any} P @param {number} a @param {number} b */
const panel = (P, a, b) => P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

const mod = (/** @type {number} */ x, /** @type {number} */ n) => ((x % n) + n) % n;
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const plural = (/** @type {number} */ n, /** @type {string} */ s) => `${n} ${s}${n === 1 ? '' : 's'}`;

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The primes that divide n ≠ 0. @param {number} n */
export function primesOf(n) { const out = []; n = Math.abs(n); for (let p = 2; p <= n; p++) if (n % p === 0) { out.push(p); while (n % p === 0) n /= p; } return out; }
/** The value of a/b at the prime p, as a number from 0 to p − 1, or null if there is a pole. @param {number} a @param {number} b @param {number} p */
export function valueAt(a, b, p) { const g = gcd(a, b) || 1; a /= g; b /= g; if (b % p === 0) return null; for (let x = 0; x < p; x++) if (mod(x * b - a, p) === 0) return x; return null; }
/** f = (x − 1)(x² + 2x + 5) at a complex number. @param {Pt} z @returns {Pt} */
export const cubic = (z) => mul([z[0] - 1, z[1]], (([a, b]) => /** @type {Pt} */ ([a + 2 * z[0] + 5, b + 2 * z[1]]))(mul(z, z)));
/** What the scheme of zeros of x² − mx − c over the real numbers looks like. @param {number} m @param {number} c */
export function meet(m, c) { const D = m * m + 4 * c; return { kind: D > 0 ? 'two' : D ? 'complex' : 'double', x: D < 0 ? [] : D ? [(m - Math.sqrt(D)) / 2, (m + Math.sqrt(D)) / 2] : [m / 2] }; }
/** The fibre of Spec ℤ[x]/(x² − d) over the prime p, or over (0) for p = 0. @param {number} d @param {number} p */
export function fibre(d, p) {
  if (!p) return d === 0 ? 'double' : d > 0 && Number.isInteger(Math.sqrt(d)) ? 'two' : 'one';
  const roots = Array.from({ length: p }, (_, x) => x).filter((x) => mod(x * x - d, p) === 0).length;
  return roots === 2 ? 'two' : roots ? 'double' : 'one';
}
/** Ideals of K[x, y]: which are prime, their height, and which lie strictly inside which. */
export const TILES = [
  { name: '(0)', height: 0, at: [0, 70], in: [1, 2, 3, 4, 5] },
  { name: '(x)', height: 1, at: [-165, 0], in: [4] },
  { name: '(y − x^2)', height: 1, at: [0, 0], in: [4, 5] },
  { name: '(xy)', height: 1, at: [165, 0], in: [4], prime: false },
  { name: '(x, y)', height: 2, at: [-85, -70], in: [] },
  { name: '(x−1, y−1)', height: 2, at: [85, -70], in: [] },
].map((t) => ({ prime: true, ...t }));
/** What a choice of these ideals is: 'prime' if one is not prime, 'apart' if two are not one inside the other, or the length of the chain. @param {number[]} s */
export function chainOf(s) { if (s.some((i) => !TILES[i].prime)) return 'prime'; for (let i = 1; i < s.length; i++) if (!TILES[s[i - 1]].in.includes(s[i])) return 'apart'; return s.length - 1; }

const PS = [2, 3, 5, 7, 11];
/** A row of points with values: the closed points (p), and above them the generic point. @param {any} P @param {number[]} ps @param {(p: number) => { s: string, c: string | null }} val */
function points(P, ps, val) {
  const w = 500 / ps.length; panel(P, 250, 92);
  const g = val(0); P.path(corners(-225, 30, 450, 38), { close: 1, stroke: `var(--${g.c ?? 'line'})`, 'stroke-width': 2, fill: g.c ? wash(g.c, 20) : 'none' }); P.text([0, 49], g.s, THICK, 0, 5); P.text([-195, 49], '(0)', TICK, 0, 5);
  P.path([[-235, -20], [235, -20]], { stroke: 'var(--line)', 'stroke-width': 2 });
  ps.forEach((p, i) => { const x = -250 + w * (i + 0.5), v = val(p); P.path(corners(x - 30, -39, 60, 38), { close: 1, stroke: `var(--${v.c ?? 'line'})`, 'stroke-width': 2, fill: 'var(--inset)' }); if (v.c) P.cell(x - 30, -39, 60, 38, wash(v.c, 24)); P.text([x, -20], v.s, THICK, 0, 5); P.text([x, -62], `(${p})`, TICK, 0, 5); });
}
/** The parts of the graph of f that lie in the box |y| ≤ top. @param {any} K @param {(x: number) => number} f @param {number} a @param {number} b @param {number} lo @param {number} hi @param {any} style */
function graph(K, f, a, b, lo, hi, style) {
  /** @type {Pt[]} */ let run = []; const flush = () => { if (run.length > 1) K.line(run, style); run = []; };
  for (let i = 0; i <= 600; i++) { const x = a + ((b - a) * i) / 600, y = f(x); if (Number.isFinite(y) && y >= lo && y <= hi) run.push([x, y]); else flush(); }
  flush();
}

export const FIGURES = {
  // A whole number as a function on Spec Z.
  integers: {
    height: 270,
    desc: 'The points of Spec Z: a row of boxes for the primes 2, 3, 5, 7, 11, 13 and one long box for the ideal 0. Each box shows the value of the number n there.',
    draw(fig) {
      const P = fig.plane(290, 100, 1, 250, 92, true), ni = fig.control('in-n', 10), no = fig.control('in-n-v'), n = () => +ni.value, change = () => { goals.update(); draw(); }; ni.addEventListener('input', change);
      function draw() {
        fig.clear(); no.textContent = 'n = ' + n(); points(P, [...PS, 13], (p) => (p ? { s: String(n() % p), c: n() % p ? null : 'yellow' } : { s: String(n()), c: n() ? null : 'yellow' })); const z = primesOf(n());
        fig.write(290, 220, 'closed points: the value is n mod p', mid('mute')); fig.write(290, 250, n() === 0 ? '0 is zero at every point' : z.length ? `n is zero at ${z.map((p) => `(${p})`).join(', ')}` : 'n is zero nowhere', THICK);
      }
      const setup = () => { ni.value = 10; }, now = () => { const z = primesOf(n()); return n() === 0 ? '$0$ is zero everywhere.' : z.length ? `$${n()}$ is zero at $${z.map((p) => `(${p})`).join(',\\ ')}$.` : `$${n()}$ is zero nowhere.`; };
      const goals = fig.goals({
        state: () => n(),
        targets: [
          { goal: 'Find a whole number that is zero at $(2)$ and at $(3)$, and at no other point.', setup, check: () => (n() > 0 && primesOf(n()).join() === '2,3') || now(), hint: 'It must be divisible by $2$ and by $3$.', why: 'The number is zero at $(p)$ exactly if $p$ divides it. So it is $2^a3^b$ with $a,b\\ge1$. The number $6$ and the number $12$ have the same zeros.' },
          { goal: 'Find a whole number $n\\ne0$ that is zero at three different points.', setup, check: () => (n() > 0 && primesOf(n()).length === 3) || now(), hint: 'Multiply three primes.', why: 'The smallest one is $2\\cdot3\\cdot5=30$. A number $n\\ne0$ is zero at finitely many points only.' },
          { goal: 'Find a whole number $n\\ge2$ that is zero at no point.', setup, impossible: true, check: () => (n() < 2 ? '$n$ is smaller than $2$.' : now()), why: 'Every $n\\ge2$ has a prime divisor. In general, an element of a ring that is zero at no point is a unit. The units of $\\mathbb Z$ are $1$ and $-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The closed points of the affine line over the real numbers, as points of the closed upper half-plane.
  line: {
    height: 300,
    desc: 'The complex plane with a point that can be moved in the upper half, and its mirror image below the real axis. The pair is one closed point of the line over the real numbers.',
    draw(fig) {
      const P = fig.plane(145, 145, 31, 4.2); let z = /** @type {Pt} */ ([2, 1]); const change = () => { goals.update(); draw(); }, f = () => cubic(z), zero = () => Math.hypot(...f()) < 1e-9, real = () => !z[1];
      function draw() {
        fig.clear(); P.cell(-4.2, -4.2, 8.4, 4.2, 'var(--mute)', 0.14); if (!real()) { P.path([z, [z[0], -z[1]]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); P.dot([z[0], -z[1]], 6, 'var(--yellow)'); }
        P.drag('z', 'the point', z, { ok: (/** @type {Pt} */ v) => box(4)(v) && v[1] >= 0, step: 1 }, (/** @type {Pt} */ v) => { z = v; change(); });
        const w = lines(fig, 310), a = -2 * z[0], b = z[0] ** 2 + z[1] ** 2, term = (/** @type {number} */ c, /** @type {string} */ x) => (c ? ` ${c > 0 ? '+' : '−'} ${Math.abs(c) === 1 && x ? '' : num(Math.abs(c))}${x}` : '');
        w(44, 'the point is the ideal', BOLD); w(70, real() ? `(x${term(-z[0], '')})` : `(x^2${term(a, 'x')}${term(b, '')})`, bold('yellow')); w(96, `κ = ${real() ? 'ℝ' : 'ℂ'}`); w(142, 'f = x^3 + x^2 + 3x − 5', BOLD); w(168, real() ? `its value is f(${num(z[0])}) = ${num(f()[0], 3)}` : `f(${fmt(z)}) = ${fmt(f(), 3)}`); w(208, zero() ? 'f is zero at this point' : 'f is not zero at this point', bold(zero() ? 'green' : 'pink'));
      }
      const setup = () => { z = [2, 1]; }, now = () => (zero() ? `$f$ is zero here, and $\\kappa=\\mathbb ${real() ? 'R' : 'C'}$.` : '$f$ is not zero here.');
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a zero of $f$ with the residue field $\\mathbb R$.', setup, check: () => (zero() && real()) || now(), hint: 'Move the point to the real axis. Which small whole number is a root of $f$?', why: '$f(1)=0$. So $f$ lies in the ideal $(x-1)$.' },
          { goal: 'Find a zero of $f$ with the residue field $\\mathbb C$.', setup, check: () => (zero() && !real()) || now(), hint: '$f=(x-1)(x^2+2x+5)$.', why: 'The roots $-1+2i$ and $-1-2i$ belong to one ideal $(x^2+2x+5)$. Over $\\mathbb R$ we cannot separate them, so they are one point.' },
          { goal: 'Find a third closed point where $f$ is zero.', setup, impossible: true, check: () => now(), why: 'If $f$ lies in the ideal $(p)$, then $p$ divides $f=(x-1)(x^2+2x+5)$. These two factors are irreducible over $\\mathbb R$, so there are exactly two closed points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Basic open sets of the affine line over the complex numbers.
  open: {
    height: 270,
    desc: 'The affine line with the closed points −4 to 4 as dots, and the generic point as a long box above them. The points of the basic open set D(f) are green, the zeros of f are pink.',
    draw(fig) {
      const P = fig.plane(290, 100, 1, 250, 92, true), XS = [-4, -3, -2, -1, 0, 1, 2, 3, 4]; /** @type {number[]} */ let roots = [], none = false;
      const change = () => { goals.update(); draw(); }; fig.press('op-f', (/** @type {string} */ v) => { roots = []; none = v === 'zero'; change(); });
      const inside = (/** @type {number | null} */ x) => !none && (x === null || !roots.includes(x)), col = (/** @type {number | null} */ x) => (inside(x) ? 'green' : 'pink');
      function draw() {
        fig.clear(); panel(P, 250, 92); P.path(corners(-235, 26, 470, 38), { close: 1, stroke: `var(--${col(null)})`, 'stroke-width': 2, fill: wash(col(null), 22) }); P.text([0, 45], 'the generic point (0)', THICK, 0, 5); P.path([[-245, -22], [245, -22]], { stroke: 'var(--line)', 'stroke-width': 2 });
        for (const x of XS) { P.dot([54 * x, -22], 10, `var(--${col(x)})`); P.text([54 * x, -58], num(x), { 'font-size': 13 }, 0, 5); P.tap('x' + (x + 4), `the point ${num(x)}: ${inside(x) ? 'in' : 'not in'} D(f)`, roots.includes(x), corners(54 * x - 24, -72, 48, 72), () => { none = false; roots = roots.includes(x) ? roots.filter((y) => y !== x) : [...roots, x].sort((a, b) => a - b); change(); }); }
        fig.write(290, 220, none ? 'f = 0' : roots.length > 5 ? `f has ${roots.length} zeros` : roots.length ? `f has the zeros ${roots.map((x) => num(x)).join(', ')}` : 'f = 1', THICK); fig.write(290, 248, none ? 'D(f) is empty' : 'green: the points of D(f)', mid(none ? 'pink' : 'green'));
      }
      const setup = () => { roots = []; none = false; }, now = () => (none ? '$D(f)$ is empty.' : roots.length ? `$f$ has the zeros $${roots.join(',\\ ')}$.` : '$D(f)$ contains all points.');
      const goals = fig.goals({
        state: () => [roots, none],
        targets: [
          { goal: 'Find an open set $D(f)$ that contains the generic point and $0$, but not $1$ and not $2$.', setup, check: () => (inside(null) && inside(0) && !inside(1) && !inside(2)) || now(), hint: '$D(f)$ contains the points where $f$ is not zero.', why: 'For example $f=(x-1)(x-2)$. We can separate the generic point from any closed point: the closed point is missing, and the generic point is there.' },
          { goal: 'Find an open set $D(f)$ that does not contain the generic point.', setup, check: () => none || now(), hint: 'The generic point is the ideal $(0)$. When does $f$ lie in it?', why: '$f$ lies in the ideal $(0)$ only for $f=0$, and then $D(f)$ is empty.' },
          { goal: 'Find an open set $D(f)$ that contains the closed point $2$, but not the generic point.', setup, impossible: true, check: () => (none ? '$D(f)$ is empty, so it does not contain $2$.' : inside(2) ? '$D(f)$ contains the generic point too.' : now()), why: 'If $f$ is not zero at $2$, then $f\\ne0$, so $f\\notin(0)$. Every open set round a closed point contains the generic point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points of the plane, and the generic points of two curves.
  plane: {
    height: 300,
    desc: 'The plane with the parabola y = x² and the line y = x + 2, and a closed point P that can be moved.',
    draw(fig) {
      const P = fig.plane(145, 145, 30, 4.3); let p = /** @type {Pt} */ ([1, -1]); const change = () => { goals.update(); draw(); }, par = () => p[1] === p[0] ** 2, lin = () => p[1] === p[0] + 2;
      function draw() {
        fig.clear(); P.path(Array.from({ length: 83 }, (_, i) => /** @type {Pt} */ ([-2.05 + 0.05 * i, (-2.05 + 0.05 * i) ** 2])), { stroke: 'var(--blue)', 'stroke-width': par() ? 4 : 2 }); P.path([[-4.3, -2.3], [2.3, 4.3]], { stroke: 'var(--pink)', 'stroke-width': lin() ? 4 : 2 });
        P.drag('p', 'the closed point P', p, { ok: box(4), step: 1 }, (/** @type {Pt} */ v) => { p = v; change(); }); const w = lines(fig, 310), t = (/** @type {number} */ c) => (c > 0 ? ` − ${c}` : c ? ` + ${-c}` : '');
        w(44, `P = (x${t(p[0])}, y${t(p[1])})`, bold('yellow')); w(84, 'P lies in the closure of', BOLD); w(112, 'the point (0): yes', ink('green')); w(138, `the point (y − x^2): ${par() ? 'yes' : 'no'}`, ink('blue')); w(164, `the point (y − x − 2): ${lin() ? 'yes' : 'no'}`, ink('pink'));
      }
      const setup = () => { p = [1, -1]; }, now = () => (par() ? (lin() ? 'here both polynomials are $0$.' : 'here only $y-x^2$ is $0$.') : lin() ? 'here only $y-x-2$ is $0$.' : 'here neither of the two polynomials is $0$.');
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Find a closed point in the closure of $(y-x^2)$ and of $(y-x-2)$.', setup, check: () => (par() && lin()) || now(), hint: 'The closure of $(g)$ contains the points where $g$ is zero.', why: 'The two curves meet at $(-1,1)$ and at $(2,4)$. The ideal $(x-2,\\,y-4)$ contains both polynomials.' },
          { goal: 'Find a closed point in the closure of $(y-x-2)$, but not of $(y-x^2)$.', setup, check: () => (lin() && !par()) || now(), hint: 'Go to the line, away from the parabola.', why: 'The point $(y-x-2)$ is one point of the scheme, and its closure is the whole line.' },
          { goal: 'Find a closed point that is not in the closure of $(0)$.', setup, impossible: true, check: () => 'this point is in the closure of $(0)$.', why: 'Every ideal contains $0$. So the closure of the point $(0)$ is the whole plane.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Fractions as functions on open sets of Spec Z.
  fractions: {
    height: 270,
    desc: 'The points of Spec Z with the value of a fraction a/b at each of them, or a pole.',
    draw(fig) {
      const P = fig.plane(290, 100, 1, 250, 92, true), ai = fig.control('fr-a', 3), ao = fig.control('fr-a-v'), bi = fig.control('fr-b', 2), bo = fig.control('fr-b-v'), change = () => { goals.update(); draw(); }; for (const el of [ai, bi]) el.addEventListener('input', change);
      const s = () => { const a = +ai.value, b = +bi.value, g = gcd(a, b) || 1; return [a / g, b / g]; }, say = () => { const [a, b] = s(); return b === 1 ? num(a) : `${num(a)}/${b}`; }, poles = () => primesOf(s()[1]);
      function draw() {
        fig.clear(); ao.textContent = 'a = ' + num(+ai.value); bo.textContent = 'b = ' + bi.value; const [a, b] = s(); points(P, PS, (p) => { if (!p) return { s: say(), c: a ? null : 'yellow' }; const v = valueAt(a, b, p); return v === null ? { s: 'pole', c: 'pink' } : { s: String(v), c: v ? null : 'yellow' }; });
        const n = poles().reduce((x, p) => x * p, 1); fig.write(290, 220, n > 1 ? `${poles().length > 1 ? 'poles' : 'pole'} at ${poles().map((p) => `(${p})`).join(', ')}` : 'no pole', { ...THICK, ...mid(n > 1 ? 'pink' : 'green') }); fig.write(290, 248, n > 1 ? `${say()} is a section over D(${n})` : `${say()} is a section over all of Spec ℤ`);
      }
      const setup = () => { ai.value = 3; bi.value = 2; }, whole = () => s()[1] === 1, now = () => (whole() ? 'this is a whole number.' : `${poles().length > 1 ? 'the poles are' : 'the pole is'} at $${poles().map((p) => `(${p})`).join(',\\ ')}$.`);
      const goals = fig.goals({
        state: () => s(),
        targets: [
          { goal: 'Find a fraction with poles exactly at $(2)$ and $(3)$.', setup, check: () => poles().join() === '2,3' || now(), hint: 'Look at the prime divisors of the denominator, after you have reduced the fraction.', why: 'The reduced denominator is $6$ or $12$. The fraction is a section over $D(6)$, that is, an element of $\\mathbb Z[\\frac16]$.' },
          { goal: 'Find a fraction that is not a whole number and has the value $3$ at $(7)$.', setup, check: () => (whole() ? 'this is a whole number.' : valueAt(...s(), 7) === 3 || (valueAt(...s(), 7) === null ? 'there is a pole at $(7)$.' : `the value at $(7)$ is $${valueAt(...s(), 7)}$.`)), hint: '$\\frac ab$ has the value $3$ at $(7)$ if $a-3b$ is divisible by $7$.', why: 'In $\\mathbb F_7$ we can divide by every number that is not $0$. For example $\\frac15$ has the value $3$, because $3\\cdot5=15$ and $15$ has the remainder $1$.' },
          { goal: 'Find a fraction that is not a whole number and has no pole.', setup, impossible: true, check: () => now(), why: 'The reduced denominator is larger than $1$, so a prime divides it, and there is a pole. A section over the whole of $\\operatorname{Spec}\\mathbb Z$ is an element of $\\mathbb Z$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The local ring of Spec Z at a prime.
  stalk: {
    height: 270,
    desc: 'A table with two rows, one for the fraction s and one for 1 − s. The three columns are: not in the local ring at p, a unit of it, and an element of the maximal ideal.',
    draw(fig) {
      const P = fig.plane(290, 95, 1, 250, 88, true), ai = fig.control('st-a', 3), ao = fig.control('st-a-v'), bi = fig.control('st-b', 2), bo = fig.control('st-b-v'); let p = 2; const change = () => { goals.update(); draw(); }, btn = fig.choice('st-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }); for (const el of [ai, bi]) el.addEventListener('input', change);
      const s = () => { const a = +ai.value, b = +bi.value, g = gcd(a, b) || 1; return [a / g, b / g]; }, t = () => { const [a, b] = s(); return [b - a, b]; }, say = (/** @type {number[]} */ [a, b]) => (b === 1 ? num(a) : `${num(a)}/${b}`), kind = (/** @type {number[]} */ [a, b]) => { const v = valueAt(a, b, p); return v === null ? 0 : v ? 1 : 2; }, C = ['pink', 'green', 'yellow'];
      function draw() {
        btn(); fig.clear(); ao.textContent = 'a = ' + num(+ai.value); bo.textContent = 'b = ' + bi.value; panel(P, 250, 88); ['pole', 'unit', `in (${p})`].forEach((h, i) => P.text([-28 + 110 * i, 62], h, { ...THICK, ...mid(C[i]) }, 0, 5));
        [s(), t()].forEach((v, j) => { const y = 14 - 58 * j; P.text([-165, y], (j ? '1 − s = ' : 's = ') + say(v), { 'font-size': 13 }, 0, 5); [0, 1, 2].forEach((i) => { const on = kind(v) === i; P.path(corners(-80 + 110 * i, y - 21, 104, 42), { close: 1, stroke: `var(--${on ? C[i] : 'line'})`, 'stroke-width': on ? 2.5 : 1, fill: on ? wash(C[i], 30) : 'none' }); if (on) P.text([-28 + 110 * i, y], i ? `value ${valueAt(v[0], v[1], p)}` : 'no value', { 'font-size': 13 }, 0, 5); }); });
        fig.write(290, 216, kind(s()) ? `s lies in the local ring ℤ_{(${p})}` : `s does not lie in ℤ_{(${p})}`); fig.write(290, 244, kind(s()) === 1 ? 's is a unit there' : kind(s()) ? 's lies in the maximal ideal' : 's has a pole there', { ...THICK, ...mid(C[kind(s())]) });
      }
      const setup = () => { p = 2; ai.value = 3; bi.value = 2; }, N = ['has a pole', 'is a unit', 'lies in the maximal ideal'], now = () => `$s$ ${N[kind(s())]}, and $1-s$ ${N[kind(t())]}.`;
      const goals = fig.goals({
        state: () => [p, s()],
        targets: [
          { goal: 'Find an $s$ in the maximal ideal that is not a whole number.', setup, check: () => (s()[1] === 1 ? '$s$ is a whole number.' : kind(s()) === 2 || now()), hint: '$p$ must divide the numerator, but not the denominator.', why: 'For example $\\frac23$ at $(2)$. The denominator $3$ is a unit in $\\mathbb Z_{(2)}$, because it is not zero at $(2)$.' },
          { goal: 'Find a point and an $s$ such that $s$ and $1-s$ are both units.', setup, check: () => (kind(s()) === 1 && kind(t()) === 1) || now(), hint: 'The value of $s$ must be neither $0$ nor $1$. Is this possible at $(2)$?', why: 'At $(2)$ the residue field has only the elements $0$ and $1$. At $(3)$ we can take the value $2$, for example $s=2$.' },
          { goal: 'Find a point and an $s$ such that $s$ and $1-s$ both lie in the maximal ideal.', setup, impossible: true, check: () => now(), why: 'The maximal ideal would contain the sum $s+(1-s)=1$. In a local ring the elements that are not units form an ideal, so of $s$ and $1-s$ one is always a unit.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A parabola and a line, and the scheme in which they meet.
  cut: {
    height: 300,
    desc: 'The parabola y = x² and the line y = mx + c in the real plane, with the points where they meet.',
    draw(fig) {
      const K = chart(fig, 145, 130, 256, 230, [-4, 4], [-5, 11]), mi = fig.control('cu-m', 1), mo = fig.control('cu-m-v'), ci = fig.control('cu-c', 2), co = fig.control('cu-c-v'), m = () => +mi.value, c = () => +ci.value, S = () => meet(m(), c()), change = () => { goals.update(); draw(); }; for (const el of [mi, ci]) el.addEventListener('input', change);
      const KIND = { two: ['two points', 'the ring is ℝ × ℝ', 'green'], double: ['one point, counted twice', 'the ring is ℝ[ε] with ε^2 = 0', 'pink'], complex: ['one point, with κ = ℂ', 'the ring is ℂ', 'violet'] };
      function draw() {
        fig.clear(); mo.textContent = 'm = ' + num(m()); co.textContent = 'c = ' + num(c()); K.frame([-2, 0, 2], [0, 5, 10]); graph(K, (x) => x * x, -4, 4, -5, 11, { stroke: 'var(--blue)', 'stroke-width': 3 }); graph(K, (x) => m() * x + c(), -4, 4, -5, 11, { stroke: 'var(--yellow)', 'stroke-width': 3 });
        const { kind, x } = S(), [a, r, col] = KIND[/** @type {'two' | 'double' | 'complex'} */ (kind)]; for (const t of x) { if (kind === 'double') K.dot([t, t * t], 12, wash('pink', 45)); K.dot([t, t * t], 7, `var(--${col})`); }
        const w = lines(fig, 310), term = (/** @type {number} */ k, /** @type {string} */ s) => (k ? ` ${k > 0 ? '−' : '+'} ${Math.abs(k) === 1 && s ? '' : Math.abs(k)}${s}` : ''); w(44, 'the ring of the intersection:'); w(70, `ℝ[x]/(x^2${term(m(), 'x')}${term(c(), '')})`, BOLD); w(110, a, bold(col)); w(136, r); w(176, 'dimension over ℝ: 2', BOLD);
      }
      const setup = () => { mi.value = 1; ci.value = 2; }, now = () => ({ two: 'they meet in two points.', double: 'they meet in one point with $\\kappa=\\mathbb R$.', complex: 'the intersection is one point with $\\kappa=\\mathbb C$.' })[/** @type {'two' | 'double' | 'complex'} */ (S().kind)];
      const goals = fig.goals({
        state: () => [m(), c()],
        targets: [
          { goal: 'Make the intersection one point with the residue field $\\mathbb R$.', setup, check: () => S().kind === 'double' || now(), hint: 'The line must be a tangent. When is $m^2+4c=0$?', why: 'The ring is $\\mathbb R[\\varepsilon]$ with $\\varepsilon\\ne0$ and $\\varepsilon^2=0$. As a set the intersection is one point, but the ring remembers that two points have met here.' },
          { goal: 'Make the intersection one point with the residue field $\\mathbb C$.', setup, check: () => S().kind === 'complex' || now(), hint: 'The line must not meet the parabola in the real plane.', why: 'The equation has two complex solutions that are conjugate. The scheme is not empty: it has one closed point.' },
          { goal: 'Make an intersection whose ring has the dimension $1$ over $\\mathbb R$.', setup, impossible: true, check: () => now().slice(0, -1) + ', and the dimension is $2$.', why: 'The ring is $\\mathbb R[x]$ modulo a polynomial of degree $2$, and $1,x$ is a basis for all $m$ and $c$. The number of points changes, but the dimension stays.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two lines glued in two ways, and one power as a function on both.
  glue: {
    height: 300,
    desc: 'Two charts. Left, the graph of the power x^m on the line U. Right, the graph of the same function on the line V, in the coordinate y.',
    draw(fig) {
      const U = chart(fig, 145, 130, 240, 230, [-3, 3], [-3, 3]), V = chart(fig, 435, 130, 240, 230, [-3, 3], [-3, 3]), mi = fig.control('gl-m', -1), mo = fig.control('gl-m-v'); let way = 'inverse'; const m = () => +mi.value, change = () => { goals.update(); draw(); }, btn = fig.choice('gl-g', () => way, (/** @type {string} */ v) => { way = v; change(); }), k = () => (way === 'inverse' ? -m() : m()) + 0; mi.addEventListener('input', change);
      const name = (/** @type {string} */ x, /** @type {number} */ e) => (e === 0 ? '1' : e === 1 ? x : `${x}^{${num(e)}}`), good = (/** @type {number} */ e) => e >= 0;
      function draw() {
        btn(); fig.clear(); mo.textContent = 'm = ' + num(m()); [[U, m(), 'x', 'U'], [V, k(), 'y', 'V']].forEach(([K, e, x, n]) => { K.frame([0], [-2, 0, 2]); graph(K, (t) => t ** e, -3, 3, -3, 3, { stroke: `var(--${good(e) ? 'blue' : 'pink'})`, 'stroke-width': 3 }); if (!good(e)) K.line([[0, -3], [0, 3]], { stroke: 'var(--pink)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }); K.dot([0, 0], 5, 'var(--ink)'); K.text([2.6, -2.4], n, { ...THICK, 'font-size': 16 }, 0, 5); K.text([0, -3], `${x} = 0`, TICK, 0, 17); });
        fig.write(145, 284, `on U: ${name('x', m())}, ${good(m()) ? 'regular' : 'a pole'}`, { ...THICK, ...mid(good(m()) ? 'blue' : 'pink') }); fig.write(435, 284, `on V: ${name('y', k())}, ${good(k()) ? 'regular' : 'a pole'}`, { ...THICK, ...mid(good(k()) ? 'blue' : 'pink') });
      }
      const setup = (/** @type {string} */ v) => () => { way = v; mi.value = -1; }, not = (/** @type {string} */ v) => way !== v && 'this is the other gluing.', now = () => (m() ? `it is ${good(m()) ? 'regular' : 'not regular'} on $U$ and ${good(k()) ? 'regular' : 'not regular'} on $V$.` : 'this function is constant.');
      const goals = fig.goals({
        state: () => [way, m()],
        targets: [
          { goal: 'Glue with $y=\\frac1x$. Find a function $x^m$ that is regular on $U$, but not on $V$.', setup: setup('inverse'), check: () => not('inverse') || (good(m()) && !good(k())) || now(), hint: 'In the coordinate $y$ the function is $y^{-m}$.', why: 'For $m\\gt0$ the function $x^m=y^{-m}$ has a pole at the point $y=0$. This is the point that is missing in $U$.' },
          { goal: 'Glue with $y=x$. Find a function $x^m$ that is regular on $U$ and on $V$, but not constant.', setup: setup('same'), check: () => not('same') || (m() !== 0 && good(m())) || now(), hint: 'In the coordinate $y$ it is the same power.', why: 'Every polynomial in $x$ is regular everywhere. It has the same value at the two origins $x=0$ and $y=0$, although these are two different points.' },
          { goal: 'Glue with $y=\\frac1x$. Find a function $x^m$ that is regular on $U$ and on $V$, but not constant.', setup: setup('inverse'), impossible: true, check: () => not('inverse') || now(), why: 'It is regular on $U$ for $m\\ge0$ and on $V$ for $m\\le0$. So only $m=0$ is possible, and this is a constant. The same holds for sums of powers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The conic XY = Z² in two charts.
  conic: {
    height: 300,
    desc: 'Two charts of the conic XY = Z². Left, the chart where X is not 0, right, the chart where Y is not 0. In both charts it is a parabola, with the same point marked.',
    draw(fig) {
      const A = chart(fig, 145, 130, 240, 230, [-3.6, 3.6], [-1, 10.4]), B = chart(fig, 435, 130, 240, 230, [-3.6, 3.6], [-1, 10.4]), T = [[-3, 1], [-2, 1], [-1, 1], [-1, 2], [-1, 3], [0, 1], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [1, 0]], ti = fig.control('co-t', 8), to = fig.control('co-t-v'), t = () => T[+ti.value], change = () => { goals.update(); draw(); }; ti.addEventListener('input', change);
      const pt = () => { const [p, q] = t(); return [q * q, p * p, p * q]; };
      function draw() {
        fig.clear(); const [X, Y, Z] = pt(); to.textContent = `[${X} : ${Y} : ${num(Z)}]`; [[A, X, Y, 'X ≠ 0', 'X ≠ 0:  Y/X = (Z/X)^2'], [B, Y, X, 'Y ≠ 0', 'Y ≠ 0:  X/Y = (Z/Y)^2']].forEach(([K, d, v, n, eq], i) => { K.frame([0], [5]); graph(K, (x) => x * x, -3.2, 3.2, -1, 10.4, { stroke: 'var(--blue)', 'stroke-width': 3 }); K.text([0, 9], n, { ...THICK, 'font-size': 14 }, 0, 5); if (d) K.dot([Z / d, v / d], 8, 'var(--yellow)'); fig.write(i ? 435 : 145, 268, eq, mid('blue')); fig.write(i ? 435 : 145, 292, d ? 'the point is in this chart' : 'the point is not in this chart', { ...THICK, ...mid(d ? 'yellow' : 'pink') }); });
      }
      const setup = () => { ti.value = 8; }, now = () => { const [X, Y] = pt(); return X && Y ? 'the point lies in both charts.' : X ? 'the point lies only in the chart $X\\ne0$.' : 'the point lies only in the chart $Y\\ne0$.'; };
      const goals = fig.goals({
        state: () => +ti.value,
        targets: [
          { goal: 'Find the point of the conic that lies only in the chart $X\\ne0$.', setup, check: () => (!!pt()[0] && !pt()[1]) || now(), hint: 'Then $Y=0$. What does the equation say about $Z$?', why: 'With $Y=0$ also $Z=0$. So the point is $[1:0:0]$, the lowest point of the parabola on the left.' },
          { goal: 'Find a point of the conic that is not in the chart $X\\ne0$.', setup, check: () => !pt()[0] || now(), hint: 'Move the point up on the left parabola, further and further.', why: 'With $X=0$ also $Z=0$, so it is $[0:1:0]$. On the left it is infinitely far away. On the right it is the lowest point of the parabola.' },
          { goal: 'Find a point of the conic that lies in none of the two charts.', setup, impossible: true, check: () => now(), why: 'If $X=Y=0$, then $Z^2=0$ and $Z=0$. But $[0:0:0]$ is not a point. In general, the ideals that contain all coordinates are left out in the construction of $\\operatorname{Proj}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Build a chain of prime ideals.
  chain: {
    height: 280,
    desc: 'Six ideals of K[x, y] in three rows. The chosen ones are yellow, and lines connect a chosen ideal with the next larger one.',
    draw(fig) {
      const P = fig.plane(290, 115, 1, 250, 105, true); let on = [0, 4]; const change = () => { goals.update(); draw(); }, is = () => chainOf(on);
      function draw() {
        fig.clear(); panel(P, 250, 105); for (let i = 1; i < on.length; i++) { const a = TILES[on[i - 1]], b = TILES[on[i]]; P.path([a.at, b.at], { stroke: a.in.includes(on[i]) ? 'var(--yellow)' : 'var(--pink)', 'stroke-width': 3, ...(a.in.includes(on[i]) ? {} : { 'stroke-dasharray': '5 4' }) }); }
        TILES.forEach((t, i) => { const [x, y] = t.at, c = on.includes(i), box = corners(x - 72, y - 20, 144, 40); P.path(box, { close: 1, stroke: `var(--${c ? (t.prime ? 'yellow' : 'pink') : 'line'})`, 'stroke-width': c ? 2.5 : 1.5, fill: 'var(--inset)' }); if (c) P.cell(x - 72, y - 20, 144, 40, wash(t.prime ? 'yellow' : 'pink', 24)); P.text(/** @type {Pt} */ (t.at), t.name, THICK, 0, 5); P.tap('i' + i, `the ideal ${t.name}`, c, box, () => { on = c ? on.filter((j) => j !== i) : [...on, i].sort((a, b) => a - b); change(); }); });
        const r = is(); fig.write(290, 250, !on.length ? 'choose an ideal' : r === 'prime' ? '(xy) is not a prime ideal' : r === 'apart' ? 'two of these are not nested' : `a chain of length ${r}`, { ...THICK, ...mid(typeof r === 'number' ? 'green' : 'pink') });
      }
      const setup = () => { on = [0, 4]; }, now = () => { const r = is(); return !on.length ? 'nothing is chosen.' : r === 'prime' ? '$(xy)$ is not a prime ideal.' : r === 'apart' ? 'this is not a chain.' : `this chain has the length $${r}$.`; };
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Find a chain of length $2$ that ends at $(x-1,\\,y-1)$.', setup, check: () => (is() === 2 && on.includes(5)) || now(), hint: 'Which curve in the middle row goes through the point $(1,1)$?', why: '$(0)\\subset(y-x^2)\\subset(x-1,\\,y-1)$. In pictures: the plane, a curve in it, and a point on the curve.' },
          { goal: 'Find a chain of length $1$ into which no prime ideal of $K[x,y]$ fits.', setup, check: () => (is() !== 1 ? now() : TILES[on[1]].height - TILES[on[0]].height === 1 || 'between these two there is still room.'), hint: 'The chain must go down only one row.', why: 'Between the plane and a curve there is nothing, and between a curve and a point there is nothing either.' },
          { goal: 'Find a chain of length $3$.', setup, impossible: true, check: () => now(), why: 'All primes of $K[x,y]$ are $(0)$, the $(f)$ with $f$ irreducible, and the maximal ideals. A chain can have at most one of each kind. So the dimension of the plane is $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The fibres of x² = d over the primes.
  fibre: {
    height: 300,
    desc: 'The fibres of Spec Z[x]/(x² − d) over the primes 2, 3, 5, 7, 11 and over the generic point. Two dots are two points, a dot with a ring is a double point, and a large circle is one point with a larger residue field.',
    draw(fig) {
      const P = fig.plane(290, 100, 1, 250, 92, true), di = fig.control('fi-d', 2), dou = fig.control('fi-d-v'), d = () => +di.value, change = () => { goals.update(); draw(); }, COLS = [...PS, 0], X = (/** @type {number} */ i) => -208 + 83.3 * i; di.addEventListener('input', change);
      function draw() {
        fig.clear(); dou.textContent = 'd = ' + num(d()); panel(P, 250, 92); P.path([[-240, -48], [240, -48]], { stroke: 'var(--line)', 'stroke-width': 2 });
        COLS.forEach((p, i) => { const x = X(i), k = fibre(d(), p); P.path([[x, -48], [x, 80]], { stroke: 'var(--line)', 'stroke-width': 1.5 }); if (k === 'two') { P.dot([x, 50], 7, 'var(--green)'); P.dot([x, 0], 7, 'var(--green)'); } else if (k === 'double') { P.dot([x, 25], 14, wash('pink', 45)); P.dot([x, 25], 7, 'var(--pink)'); } else P.dot([x, 25], 14, 'var(--inset)', { stroke: 'var(--violet)', 'stroke-width': 3 }); P.dot([x, -48], 5, 'var(--ink)'); P.text([x, -74], `(${p})`, { ...THICK, 'font-size': 14 }, 0, 5); });
        fig.write(145, 222, 'green: two points', mid('green')); fig.write(435, 222, 'pink: one double point', mid('pink')); fig.write(290, 250, 'violet: one point with a larger κ', mid('violet')); fig.write(290, 280, 'the last column is the generic fibre', mid('mute'));
      }
      const setup = () => { di.value = 2; }, W = /** @type {Record<string, string>} */ ({ two: 'two points', double: 'a double point', one: 'one point with a larger residue field' }), now = (/** @type {number[]} */ ...ps) => ps.map((p) => `over $(${p})$ there ${fibre(d(), p) === 'two' ? 'are' : 'is'} ${W[fibre(d(), p)]}`).join(', ') + '.';
      const goals = fig.goals({
        state: () => d(),
        targets: [
          { goal: 'Find $d$ with two points over $(5)$ and only one point, with $\\kappa=\\mathbb F_9$, over $(3)$.', setup, check: () => (fibre(d(), 5) === 'two' && fibre(d(), 3) === 'one') || now(5, 3), hint: '$d$ must be a square modulo $5$ and not divisible by $5$, and it must not be a square modulo $3$.', why: 'The squares modulo $5$ that are not $0$ are $1$ and $4$, and modulo $3$ the only one is $1$. For $d=-1$ we get the ring $\\mathbb Z[i]$: there $5=(2+i)(2-i)$, but $3$ stays prime.' },
          { goal: 'Find $d\\ne0$ with a double point over $(7)$.', setup, check: () => (d() ? fibre(d(), 7) === 'double' || now(7) : '$d=0$.'), hint: 'When does $x^2-d$ have a double root modulo $7$?', why: 'For $d=7$ or $d=-7$ the equation modulo $7$ is $x^2=0$. The generic fibre is still one point without nilpotents. Only over a few primes something special happens.' },
          { goal: 'Find $d$ with two different points over $(2)$.', setup, impossible: true, check: () => now(2), why: 'Modulo $2$ we have $d^2=d$ and $2xd=0$, so $x^2-d=(x-d)^2$. The fibre over $(2)$ is always a double point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
