// ABOUTME: The figures of the commutative algebra page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/ring-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { box, num } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 }, THICK = { 'font-weight': 700 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` }), mid = (/** @type {string} */ c) => ({ fill: `var(--${c})` });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** A panel without grid, in pixels: its frame. @param {any} P @param {number} a @param {number} b */
const panel = (P, a, b) => P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

const mod = (/** @type {number} */ x, /** @type {number} */ n) => ((x % n) + n) % n;
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
/** A cell with a frame and a number. @param {any} P @param {number} x @param {number} y @param {number} w @param {number} h @param {string} s @param {string | null} c */
const cell = (P, x, y, w, h, s, c) => { P.path(corners(x - w / 2, y - h / 2, w, h), { close: 1, stroke: `var(--${c ?? 'line'})`, 'stroke-width': c ? 2 : 1, fill: c ? wash(c, 24) : 'none' }); if (s) P.text([x, y], s, c ? THICK : {}, 0, 5); };
/** A monomial as text. @param {number[]} e */
export const mono = ([a, b]) => (a || b ? (a ? (a > 1 ? `x^${a}` : 'x') : '') + (b ? (b > 1 ? `y^${b}` : 'y') : '') : '1');

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The primes that divide n. @param {number} n */
export function primes(n) { const out = []; for (let p = 2; p <= n; p++) if (n % p === 0) { out.push(p); while (n % p === 0) n /= p; } return out; }
/** The number of prime factors of n, with multiplicity. @param {number} n */
export function factors(n) { let k = 0; for (let p = 2; n > 1; p++) while (n % p === 0) { n /= p; k++; } return k; }
export const divisors = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
/** The product of a + bx and c + dx in F₃[x]/(x² + ux + v). @param {number[]} f @param {number[]} g @param {number} u @param {number} v */
export const times = ([a, b], [c, d], u, v) => [mod(a * c - b * d * v, 3), mod(a * d + b * c - b * d * u, 3)];
export const NONZERO = [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
/** F₃[x]/(x² + ux + v): a field, a product of two fields, or with a nilpotent element. @param {number} u @param {number} v */
export function quotient(u, v) { const D = mod(u * u - 4 * v, 3); return D === 0 ? 'nilpotent' : D === 1 ? 'product' : 'field'; }
/** Whole numbers r, s with ra + sb = gcd(a, b). @param {number} a @param {number} b @returns {number[]} */
export function bezout(a, b) { if (!b) return [1, 0]; const [r, s] = bezout(b, a % b); return [s, r - Math.floor(a / b) * s]; }
/** The part of n without the primes of s: S⁻¹(ℤ/n) = ℤ/m for S = {1, s, s², …}. @param {number} n @param {number} s */
export function away(n, s) { let g; while ((g = gcd(n, s)) > 1) n /= g; return n; }
/** The smallest generators among some monomials. @param {number[][]} g */
export const minimal = (g) => g.filter(([a, b], i) => !g.some(([c, d], j) => j !== i && c <= a && d <= b && (c !== a || d !== b || j < i)));
export const inIdeal = (/** @type {number[][]} */ g, /** @type {number[]} */ [a, b]) => g.some(([c, d]) => c <= a && d <= b);
/** The dimension of K[x, y] modulo a monomial ideal. @param {number[][]} g */
export function colength(g) {
  if (g.some(([a, b]) => !a && !b)) return 0; if (!g.some(([, b]) => !b) || !g.some(([a]) => !a)) return Infinity;
  let n = 0; for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) if (!inIdeal(g, [a, b])) n++; return n;
}
/** How often 5 divides x² − c, at most 4 times. @param {number} x @param {number} c */
export function depth5(x, c) { let k = 0, v = x * x - c; while (k < 4 && v % 5 === 0) { v /= 5; k++; } return k; }
/** The dimension of the fibre over t, over the complex numbers. @param {string} f @param {number} t */
export const fibreDim = (f, t) => (f === 'square' ? 2 : f === 'extra' ? (t ? 1 : 2) : t ? 1 : 0);
/** Curves with a parameter: the point, the direction, and where it is singular. */
export const PLANE_CURVES = {
  parabola: { name: 'y = x^2', at: (/** @type {number} */ t) => /** @type {Pt} */ ([t, t * t]), dir: (/** @type {number} */ t) => /** @type {Pt} */ ([1, 2 * t]), F: (/** @type {number} */ x, /** @type {number} */ y) => y - x * x, singular: () => false },
  node: { name: 'y^2 = x^3 + x^2', at: (/** @type {number} */ t) => /** @type {Pt} */ ([t * t - 1, t * t * t - t]), dir: (/** @type {number} */ t) => /** @type {Pt} */ ([2 * t, 3 * t * t - 1]), F: (/** @type {number} */ x, /** @type {number} */ y) => y * y - x ** 3 - x * x, singular: (/** @type {number} */ t) => Math.abs(t) === 1 },
  cusp: { name: 'y^2 = x^3', at: (/** @type {number} */ t) => /** @type {Pt} */ ([t * t, t ** 3]), dir: (/** @type {number} */ t) => /** @type {Pt} */ ([2, 3 * t]), F: (/** @type {number} */ x, /** @type {number} */ y) => y * y - x ** 3, singular: (/** @type {number} */ t) => t === 0 },
};
/** The points of xy = 1 on the line x + cy = u: the real ones and the number of complex ones. @param {number} c @param {number} u */
export function above(c, u) { if (!c) return { real: /** @type {Pt[]} */ (u ? [[u, 1 / u]] : []), count: u ? 1 : 0 }; const D = u * u - 4 * c; return { real: /** @type {Pt[]} */ (D < 0 ? [] : [...new Set([(u - Math.sqrt(D)) / 2, (u + Math.sqrt(D)) / 2])].map((x) => [x, 1 / x])), count: D ? 2 : 1 }; }
export const EQUATIONS = ['x', 'y', 'z', 'xy', 'xz', 'yz'];
/** The components of the solutions of monomial equations in x, y, z: the smallest sets of variables that make all of them 0. @param {string[]} eqs */
export function components(eqs) { const sets = Array.from({ length: 8 }, (_, k) => ['x', 'y', 'z'].filter((_, i) => k & (1 << i))).filter((s) => eqs.every((e) => s.some((v) => e.includes(v)))); return sets.filter((s) => !sets.some((t) => t !== s && t.every((v) => s.includes(v)))); }
/** How often p divides n. @param {number} n @param {number} p */
export function val(n, p) { let k = 0; while (n % p === 0) { n /= p; k++; } return k; }

export const FIGURES = {
  // The ideals of Z/n, ordered by inclusion.
  lattice: {
    height: 300,
    desc: 'The ideals of the ring Z/n as boxes in rows, one for each divisor of n. A line connects an ideal with the next larger ones. The whole ring is at the top and the zero ideal at the bottom.',
    draw(fig) {
      const P = fig.plane(290, 124, 1, 250, 116, true), ni = fig.control('la-n', 18), no = fig.control('la-n-v'); let d = 18; const n = () => +ni.value, change = () => { goals.update(); draw(); }; ni.addEventListener('input', () => { d = n(); change(); });
      function draw() {
        fig.clear(); no.textContent = 'n = ' + n(); panel(P, 250, 116); const D = divisors(n()), L = factors(n()), at = (/** @type {number} */ e) => { const row = D.filter((x) => factors(x) === factors(e)); return /** @type {Pt} */ ([(row.indexOf(e) - (row.length - 1) / 2) * 130, 94 - (188 * factors(e)) / L]); };
        for (const a of D) for (const b of D) if (b % a === 0 && factors(b) === factors(a) + 1) P.path([at(a), at(b)], { stroke: 'var(--mute)', 'stroke-width': 1.5 });
        for (const e of D) { const [x, y] = at(e), c = corners(x - 42, y - 14, 84, 28), on = e === d; P.path(c, { close: 1, stroke: `var(--${on ? 'yellow' : 'line'})`, 'stroke-width': on ? 2.5 : 1.5, fill: 'var(--panel)' }); P.text([x, y], e === n() ? '(0)' : `(${e})`, THICK, 0, 5); P.tap('d' + e, `the ideal ${e === n() ? '0' : e}`, on, c, () => { d = e; change(); }); }
        fig.write(290, 264, d === 1 ? 'the quotient is the zero ring' : `the quotient is ℤ/${d}, with ${d} elements`, mid('yellow')); fig.write(290, 290, `${D.length} ideals`, THICK);
      }
      const setup = (/** @type {number} */ x) => () => { ni.value = x; d = x; }, twelve = () => n() !== 12 && `here $n=${n()}$.`;
      const goals = fig.goals({
        state: () => [n(), d],
        targets: [
          { goal: 'Take $n=12$. Find the ideal whose quotient has $4$ elements.', setup: setup(12), check: () => twelve() || d === 4 || `the quotient has $${d}$ element${d === 1 ? '' : 's'}.`, hint: 'In the quotient by $(d)$ we calculate modulo $d$.', why: 'The ideal $(4)=\\{0,4,8\\}$ has $3$ elements, and there are $12/3=4$ classes.' },
          { goal: 'Find an $n$ such that $\\mathbb Z/n$ has exactly three ideals.', setup: setup(18), check: () => divisors(n()).length === 3 || `there are $${divisors(n()).length}$ ideals.`, hint: 'The ideals belong to the divisors of $n$. Which numbers have three divisors?', why: 'The squares of primes: $4,9,25$. The three ideals are $(1)$, $(p)$ and $(0)$.' },
          { goal: 'Take $n=12$. Find an ideal whose quotient has $5$ elements.', setup: setup(12), impossible: true, check: () => twelve() || `the quotient has $${d}$ element${d === 1 ? '' : 's'}.`, why: 'All classes modulo an ideal have the same size, so the number of classes divides $12$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Zero divisors in F₃[x]/(f).
  products: {
    height: 300,
    desc: 'The multiplication table of the eight elements other than 0 of F₃[x]/(f). A cell is pink if the product is 0.',
    draw(fig) {
      const P = fig.plane(145, 145, 1, 135, 135, true), ui = fig.control('po-u', 0), uo = fig.control('po-u-v'), vi = fig.control('po-v', 2), vo = fig.control('po-v-v'), u = () => +ui.value, v = () => +vi.value, change = () => { goals.update(); draw(); }; for (const el of [ui, vi]) el.addEventListener('input', change);
      const name = (/** @type {number[]} */ [a, b]) => (b ? (b > 1 ? '2x' : 'x') : '') + (a ? (b ? ' + ' : '') + a : ''), zero = (/** @type {number[]} */ f, /** @type {number[]} */ g) => times(f, g, u(), v()).every((x) => !x), kind = () => quotient(u(), v()), divs = () => NONZERO.filter((f) => NONZERO.some((g) => zero(f, g)));
      function draw() {
        fig.clear(); uo.textContent = 'b = ' + u(); vo.textContent = 'c = ' + v(); panel(P, 135, 135); NONZERO.forEach((f, i) => { const y = 112 - 32 * i; P.text([-100, y], name(f), { ...TICK, ...(divs().includes(f) ? mid('pink') : {}) }, 0, 5); NONZERO.forEach((g, j) => { const x = -54 + 25 * j, z = zero(f, g); P.path(corners(x - 11, y - 14, 22, 28), { close: 1, stroke: `var(--${z ? 'pink' : 'line'})`, 'stroke-width': z ? 2 : 1, fill: z ? wash('pink', 40) : 'none' }); if (z) P.text([x, y], '0', THICK, 0, 5); }); });
        const l = lines(fig, 310), f = `x^2${u() ? ` + ${u() > 1 ? u() : ''}x` : ''}${v() ? ` + ${v()}` : ''}`; l(44, `𝔽_3[x]/(${f})`, BOLD); l(74, 'rows and columns: the elements'); l(98, 'in the same order'); l(138, `zero divisors: ${divs().length}`, bold(divs().length ? 'pink' : 'green')); l(168, { field: 'it is a field', product: 'it has zero divisors', nilpotent: 'it has a nilpotent element' }[kind()], BOLD);
      }
      const setup = () => { ui.value = 0; vi.value = 2; }, now = () => ({ field: 'this quotient is a field.', product: 'this quotient has zero divisors, but no nilpotent element other than $0$.', nilpotent: 'this quotient has a nilpotent element.' })[kind()];
      const goals = fig.goals({
        state: () => [u(), v()],
        targets: [
          { goal: 'Find a polynomial for which the quotient is a field.', setup, check: () => kind() === 'field' || now(), hint: 'The polynomial must have no root in $\\mathbb F_3$.', why: 'A polynomial of degree $2$ without a root is irreducible. So the ideal is maximal, and the quotient is a field with $9$ elements.' },
          { goal: 'Find a polynomial for which some element $z\\ne0$ of the quotient has $z^2=0$.', setup, check: () => kind() === 'nilpotent' || now(), hint: 'The polynomial must be a square.', why: 'For example $x^2+x+1=(x-1)^2$ over $\\mathbb F_3$. The element $x-1$ is not $0$, but its square is.' },
          { goal: 'Find a polynomial for which the quotient has no zero divisors, but is not a field.', setup, impossible: true, check: () => now(), why: 'In a finite ring without zero divisors the multiplication by $z\\ne0$ is injective, so it is surjective, and $z$ has an inverse. For infinite rings this is wrong: $\\mathbb Z$ is an example.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two basic open sets of Spec Z.
  cover: {
    height: 290,
    desc: 'Three rows of boxes for the primes 2, 3, 5, 7, 11: the points of D(f), of D(g), and of their union.',
    draw(fig) {
      const P = fig.plane(290, 105, 1, 250, 98, true), PS = [2, 3, 5, 7, 11], fi = fig.control('zc-f', 6), fo = fig.control('zc-f-v'), gi = fig.control('zc-g', 15), go = fig.control('zc-g-v'), f = () => +fi.value, g = () => +gi.value, h = () => gcd(f(), g()), change = () => { goals.update(); draw(); }; for (const el of [fi, gi]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); fo.textContent = 'f = ' + f(); go.textContent = 'g = ' + g(); panel(P, 250, 98); PS.forEach((p, i) => P.text([-85 + 72 * i, 78], `(${p})`, TICK, 0, 5)); [[`D(${f()})`, f()], [`D(${g()})`, g()], ['union', h()]].forEach(([s, n], j) => { const y = 40 - 54 * j; P.text([-190, y], /** @type {string} */ (s), THICK, 0, 5); PS.forEach((p, i) => { const on = /** @type {number} */ (n) % p !== 0; cell(P, -85 + 72 * i, y, 60, 42, on ? 'in' : 'out', on ? (j === 2 ? 'yellow' : 'green') : null); }); });
        const [r, s] = bezout(f(), g()), m = primes(h()), t = (/** @type {number} */ k) => (k < 0 ? `(${num(k)})` : String(k)); fig.write(290, 238, m.length ? `the union does not contain ${m.map((p) => `(${p})`).join(', ')}` : 'the union is the whole space', { ...THICK, ...mid(m.length ? 'pink' : 'green') }); fig.write(290, 268, `${t(r)} · ${f()} + ${t(s)} · ${g()} = ${h()}`);
      }
      const setup = () => { fi.value = 6; gi.value = 15; }, now = () => (h() > 1 ? `the union does not contain $${primes(h()).map((p) => `(${p})`).join(',\\ ')}$.` : 'the union is the whole space.');
      const goals = fig.goals({
        state: () => [f(), g()],
        targets: [
          { goal: 'Find $f$ and $g$ such that $D(f)\\cup D(g)$ contains all points except $(2)$.', setup, check: () => primes(h()).join() === '2' || now(), hint: 'A point is missing if both numbers are zero there.', why: 'The missing points are the primes that divide both numbers. So the greatest common divisor must be a power of $2$.' },
          { goal: 'Find $f$ and $g$ such that $D(f)\\cup D(g)$ is the whole space.', setup, check: () => h() === 1 || now(), hint: 'No prime may divide both numbers.', why: 'Then the ideal $(f,g)$ lies in no maximal ideal, so it is the whole ring.' },
          { goal: 'Find $f$ and $g$ such that $D(f)\\cup D(g)$ is the whole space, but $rf+sg=1$ has no solution with whole numbers $r,s$.', setup, impossible: true, check: () => (h() > 1 ? now() : 'below the figure there is a solution.'), why: 'If $D(f)$ and $D(g)$ cover the space, then $(f,g)$ is the whole ring, and it contains $1$. This holds for every ring and any number of functions.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Units and nilpotent elements of Z/n.
  nilpotents: {
    height: 290,
    desc: 'The elements of Z/n in a grid. Units are green, nilpotent elements yellow, all others grey.',
    draw(fig) {
      const P = fig.plane(290, 105, 1, 250, 98, true), ni = fig.control('ni-n', 12), no = fig.control('ni-n-v'); let x = 3; const n = () => +ni.value, change = () => { goals.update(); draw(); }; ni.addEventListener('input', () => { x = Math.min(x, n() - 1); change(); });
      const unit = (/** @type {number} */ a) => gcd(a, n()) === 1, nil = (/** @type {number} */ a) => primes(n()).every((p) => a % p === 0), all = () => Array.from({ length: n() }, (_, i) => i), what = (/** @type {number} */ a) => (nil(a) ? 'nilpotent' : unit(a) ? 'a unit' : 'neither'), count = () => all().filter(nil).length;
      function draw() {
        fig.clear(); no.textContent = 'n = ' + n(); panel(P, 250, 98); for (const a of all()) { const X = -216 + 54 * (a % 9), Y = 70 - 46 * Math.floor(a / 9), c = nil(a) ? 'yellow' : unit(a) ? 'green' : null; cell(P, X, Y, 48, 40, String(a), c); if (a === x) P.path(corners(X - 25, Y - 21, 50, 42), { close: 1, stroke: 'var(--ink)', 'stroke-width': 3 }); P.tap('a' + a, `the element ${a}, ${what(a)}`, a === x, corners(X - 24, Y - 20, 48, 40), () => { x = a; change(); }); }
        const y = mod(x + 1, n()); fig.write(290, 236, `x = ${x}: ${what(x)};  1 + x = ${y}: ${what(y)}`, THICK); fig.write(290, 266, `yellow: ${count()} nilpotent, green: ${all().filter(unit).length} units`, mid('mute'));
      }
      const setup = () => { ni.value = 12; x = 3; };
      const goals = fig.goals({
        state: () => [n(), x],
        targets: [
          { goal: 'Find an $n$ such that $\\mathbb Z/n$ has exactly $4$ nilpotent elements, with $0$.', setup, check: () => count() === 4 || `there are $${count()}$.`, hint: 'The nilpotent elements are the multiples of the product of all primes that divide $n$.', why: 'If $r$ is this product, there are $n/r$ nilpotent elements. For $n=8$ they are $0,2,4,6$.' },
          { goal: 'Find an $n$ that is not prime, such that $0$ is the only nilpotent element.', setup, check: () => (primes(n())[0] === n() ? 'this $n$ is prime.' : count() === 1 || `there are $${count()}$ nilpotent elements.`), hint: 'No square of a prime may divide $n$.', why: 'For example $n=6$. The ring $\\mathbb Z/6$ has zero divisors, but it is reduced.' },
          { goal: 'Find an $n$ and a nilpotent element $x$ such that $1+x$ is not a unit.', setup, impossible: true, check: () => (nil(x) ? '$x$ is nilpotent, but $1+x$ is a unit.' : '$x$ is not nilpotent.'), why: 'If $x^k=0$, then $(1+x)(1-x+x^2-\\dots\\pm x^{k-1})=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The tensor product of two cyclic groups.
  tensor: {
    height: 300,
    desc: 'A table with a row for each element a of Z/m and a column for each element b of Z/n. A cell shows a⊗b as a number modulo the greatest common divisor.',
    draw(fig) {
      const P = fig.plane(145, 145, 1, 135, 135, true), mi = fig.control('te-m', 4), mo = fig.control('te-m-v'), ni = fig.control('te-n', 6), no = fig.control('te-n-v'), m = () => +mi.value, n = () => +ni.value, g = () => gcd(m(), n()), change = () => { goals.update(); draw(); }; for (const el of [mi, ni]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); mo.textContent = 'm = ' + m(); no.textContent = 'n = ' + n(); panel(P, 135, 135); const X = (/** @type {number} */ b) => -84 + 29 * b, Y = (/** @type {number} */ a) => 86 - 29 * a; for (let b = 0; b < n(); b++) P.text([X(b), 116], String(b), TICK, 0, 5); for (let a = 0; a < m(); a++) { P.text([-116, Y(a)], String(a), TICK, 0, 5); for (let b = 0; b < n(); b++) { const v = (a * b) % g(); cell(P, X(b), Y(a), 26, 26, String(v), v ? 'yellow' : null); } }
        const l = lines(fig, 310); l(44, `ℤ/${m()} ⊗ ℤ/${n()} ≅ ${g() > 1 ? 'ℤ/' + g() : '0'}`, BOLD); l(80, 'row a, column b:'); l(106, `a ⊗ b = ab mod ${g()}`, bold('yellow')); l(146, `it has ${g()} element${g() > 1 ? 's' : ''}`, BOLD);
      }
      const setup = () => { mi.value = 4; ni.value = 6; }, now = () => `the tensor product has $${g()}$ element${g() > 1 ? 's' : ''}.`;
      const goals = fig.goals({
        state: () => [m(), n()],
        targets: [
          { goal: 'Find $m$ and $n$ such that $\\mathbb Z/m\\otimes\\mathbb Z/n=0$.', setup, check: () => g() === 1 || now(), hint: '$a\\otimes b$ is killed by $m$ and by $n$.', why: 'If $rm+sn=1$, then $a\\otimes b=(rm+sn)(a\\otimes b)=0$. Two groups that are not $0$ can have the tensor product $0$.' },
          { goal: 'Find $m$ and $n$ such that the tensor product has exactly $4$ elements.', setup, check: () => g() === 4 || now(), hint: 'It is $\\mathbb Z/\\gcd(m,n)$.', why: 'Both numbers must be divisible by $4$, for example $m=4$ and $n=8$.' },
          { goal: 'Find $m$ and $n$ such that the tensor product has more elements than $\\mathbb Z/m$.', setup, impossible: true, check: () => now(), why: '$a\\otimes b=ab\\,(1\\otimes1)$, so $1\\otimes1$ generates the product. And $m\\,(1\\otimes1)=0$. So there are at most $m$ elements.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Monomial ideals in two variables.
  stairs: {
    height: 300,
    desc: 'The monomials x^a y^b as cells of a grid. The monomials in the ideal are blue, its smallest generators yellow.',
    draw(fig) {
      const P = fig.plane(290, 112, 1, 250, 105, true); /** @type {number[][]} */ let gens = [], first = [], steps = 0; const restart = () => { gens = first.slice(); steps = 0; }, change = () => { goals.update(); draw(); }, M = () => minimal(gens); fig.press('mo-r', () => { restart(); change(); });
      function draw() {
        fig.clear(); panel(P, 250, 105); const m = M(); for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) { const x = -200 + 80 * a, y = -82 + 41 * b, g = m.some(([c, d]) => c === a && d === b), i = inIdeal(gens, [a, b]); cell(P, x, y, 74, 36, mono([a, b]), g ? 'yellow' : i ? 'blue' : null); P.tap(`m${a}${b}`, `the monomial ${mono([a, b])}${i ? ', in the ideal' : ''}`, i, corners(x - 37, y - 18, 74, 36), () => { if (i) return; gens = [...gens, [a, b]]; steps++; change(); }); }
        const d = colength(gens); fig.write(290, 244, gens.length ? `I = (${m.map(mono).join(', ')})` : 'I = (0)', { ...THICK, ...mid('yellow') }); fig.write(290, 272, `dimension of K[x, y]/I: ${d === Infinity ? 'infinite' : d}`);
      }
      const setup = (/** @type {number[][]} */ g) => () => { first = g; restart(); }, now = () => `$I$ needs $${M().length}$ generator${M().length === 1 ? '' : 's'}, and the quotient has ${colength(gens) === Infinity ? 'infinite dimension' : `the dimension $${colength(gens)}$`}.`;
      const goals = fig.goals({
        state: () => [gens, steps],
        targets: [
          { goal: 'Find an ideal $I$ that needs three generators, such that $K[x,y]/I$ has the dimension $4$.', setup: setup([]), check: () => (M().length === 3 && colength(gens) === 4) || now(), hint: 'The grey cells are a basis of the quotient. A power of $x$ and a power of $y$ must be in $I$.', why: 'For example $(x^3,\\,xy,\\,y^2)$. The monomials $1,x,x^2,y$ remain.' },
          { goal: 'Find an ideal that needs four generators.', setup: setup([]), check: () => M().length === 4 || now(), hint: 'No generator may divide another one. Choose them on a staircase.', why: 'For example $(x^3,\\,x^2y,\\,xy^2,\\,y^3)$. With longer staircases we can reach every number of generators, but never infinitely many.' },
          { goal: 'Start with $(x^3,\\,y^2)$. Add monomials one after another so that the ideal grows seven times.', setup: setup([[3, 0], [0, 2]]), impossible: true, check: () => `the ideal has grown $${steps}$ time${steps === 1 ? '' : 's'}, and $${colength(gens)}$ monomial${colength(gens) === 1 ? ' is' : 's are'} still outside.`, why: 'Only six monomials are outside $(x^3,y^2)$, and each step takes at least one of them. A chain of growing ideals must stop here.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which elements of Z/12 become zero in a localization.
  kernel: {
    height: 290,
    desc: 'The elements of Z/12 in two rows. An element is yellow if it becomes zero when we allow the powers of s as denominators.',
    draw(fig) {
      const P = fig.plane(290, 85, 1, 250, 78, true), si = fig.control('lo-s', 1), so = fig.control('lo-s-v'), s = () => +si.value, m = () => away(12, s()), zero = (/** @type {number} */ a) => a % m() === 0, change = () => { goals.update(); draw(); }; si.addEventListener('input', change);
      const power = (/** @type {number} */ a) => { let k = 0, v = a; while (v % 12) { v = (v * s()) % 12; k++; } return k; };
      function draw() {
        fig.clear(); so.textContent = 's = ' + s(); panel(P, 250, 78); for (let a = 0; a < 12; a++) cell(P, -200 + 80 * (a % 6), 38 - 76 * Math.floor(a / 6), 72, 56, String(a), zero(a) ? 'yellow' : null);
        const z = [1, 2, 3, 4, 6, 8, 9, 10, 5, 7, 11].find(zero); fig.write(290, 198, `yellow: ${m() === 1 ? 'all elements become 0' : 'the elements a with a/1 = 0'}`, mid('yellow')); fig.write(290, 226, z ? `for example ${s()}${power(z) > 1 ? `^${power(z)}` : ''} · ${z} = 0 in ℤ/12` : 'only 0 becomes 0'); fig.write(290, 256, `the new ring is ${m() === 1 ? '0' : 'ℤ/' + m()}`, THICK);
      }
      const setup = () => { si.value = 1; }, now = () => `$\\frac31${zero(3) ? '=' : '\\ne'}0$, $\\frac41${zero(4) ? '=' : '\\ne'}0$ and $\\frac11${zero(1) ? '=' : '\\ne'}0$.`;
      const goals = fig.goals({
        state: () => s(),
        targets: [
          { goal: 'Choose $s$ so that $\\frac31=0$, but $\\frac41\\ne0$.', setup, check: () => (zero(3) && !zero(4)) || now(), hint: 'A power of $s$ times $3$ must be $0$ in $\\mathbb Z/12$.', why: 'For $s=2$ we have $2^2\\cdot3=12=0$. We divide by $4$ and get $\\frac31=0$. The new ring is $\\mathbb Z/3$.' },
          { goal: 'Choose $s$ so that all elements become $0$.', setup, check: () => zero(1) || now(), hint: 'Then $\\frac11=0$. So a power of $s$ must be $0$.', why: '$6^2=36=0$ in $\\mathbb Z/12$. If we divide by a nilpotent element, nothing remains.' },
          { goal: 'Choose $s$ so that $\\frac31=0$ and $\\frac41=0$, but $\\frac11\\ne0$.', setup, impossible: true, check: () => now(), why: 'The elements that become $0$ form an ideal. If it contains $3$ and $4$, it contains $4-3=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Square roots in the 5-adic integers, digit by digit.
  digits: {
    height: 300,
    desc: 'Four columns with the digits 0 to 4. The chosen digits give the number x in base 5, with the lowest digit first. Green digits are right for the equation.',
    draw(fig) {
      const P = fig.plane(290, 112, 1, 250, 105, true); let eq = '-1', d = [0, 0, 0, 0]; const c = () => +eq, change = () => { goals.update(); draw(); }, btn = fig.choice('di-e', () => eq, (/** @type {string} */ v) => { eq = v; change(); }), x = () => d.reduce((s, v, i) => s + v * 5 ** i, 0), k = () => depth5(x(), c());
      function draw() {
        btn(); fig.clear(); panel(P, 250, 105); ['1', '5', '25', '125'].forEach((h, i) => { const X = -165 + 110 * i; P.text([X, 88], '· ' + h, TICK, 0, 5); for (let v = 0; v < 5; v++) { const Y = 56 - 35 * v, on = d[i] === v; cell(P, X, Y, 84, 31, String(v), on ? (i < k() ? 'green' : 'yellow') : null); P.tap(`d${i}${v}`, `the digit ${v} at ${h}`, on, corners(X - 42, Y - 15.5, 84, 31), () => { d = d.map((w, j) => (j === i ? v : w)); change(); }); } });
        fig.write(290, 244, `x = ${x()}, x^2 − (${num(c())}) = ${x() ** 2 - c()}`, THICK); fig.write(290, 272, k() ? `divisible by ${5 ** k()}: ${k()} digit${k() > 1 ? 's are' : ' is'} right` : 'not divisible by 5', mid(k() ? 'green' : 'pink'));
      }
      const setup = (/** @type {string} */ e) => () => { eq = e; d = [0, 0, 0, 0]; }, other = (/** @type {string} */ e) => eq !== e && 'this is the other equation.', now = () => `$x^2-(${c()})=${x() ** 2 - c()}$${k() ? ` is divisible by $${5 ** k()}$, but not by $${5 ** (k() + 1)}$` : ' is not divisible by $5$'}.`;
      const goals = fig.goals({
        state: () => [eq, d],
        targets: [
          { goal: 'Solve $x^2\\equiv-1\\pmod{125}$ with the first digit $2$.', setup: setup('-1'), check: () => other('-1') || (d[0] !== 2 ? 'the first digit is not $2$.' : k() >= 3 || now()), hint: 'Choose the digits from left to right. For each new digit try all five values.', why: '$57=2+1\\cdot5+2\\cdot25$, and $57^2+1=3250=26\\cdot125$. At each step exactly one digit is right.' },
          { goal: 'Find the other solution of $x^2\\equiv-1\\pmod{125}$.', setup: setup('-1'), check: () => other('-1') || (d[0] === 2 ? 'this is the first solution, or on the way to it.' : k() >= 3 || now()), hint: 'It is $-57$ modulo $125$.', why: '$68=3+3\\cdot5+2\\cdot25$. In the ring $\\mathbb Z_5$ the equation has exactly two solutions, $x$ and $-x$.' },
          { goal: 'Solve $x^2\\equiv2\\pmod5$.', setup: setup('2'), impossible: true, check: () => other('2') || now(), why: 'The squares modulo $5$ are $0,1,4$. If there is no first digit, there is no solution in $\\mathbb Z_5$ either.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The fibres of three families over a line.
  families: {
    height: 300,
    desc: 'A family of points over the t-axis, with the fibre over one value of t marked.',
    draw(fig) {
      const P = fig.plane(145, 130, 48, 2.5), ti = fig.control('fa-t', 4), to = fig.control('fa-t-v'); let f = 'square'; const t = () => +ti.value / 4, change = () => { goals.update(); draw(); }, btn = fig.choice('fa-f', () => f, (/** @type {string} */ v) => { f = v; change(); }); ti.addEventListener('input', change);
      const RING = { square: 'K[t, x]/(x^2 − t)', extra: 'K[t, x]/(tx, x^2 − x)', inverse: 'K[t, x]/(tx − 1)' }, key = () => /** @type {'square'} */ (f), dim = () => fibreDim(f, t()), pts = () => (f === 'square' ? (t() > 0 ? [Math.sqrt(t()), -Math.sqrt(t())] : t() ? [] : [0]) : f === 'extra' ? (t() ? [0] : [0, 1]) : t() && Math.abs(1 / t()) <= 2.5 ? [1 / t()] : []), blue = { stroke: 'var(--blue)', 'stroke-width': 3 };
      function draw() {
        btn(); fig.clear(); to.textContent = 't = ' + num(t(), 2); P.path([[t(), -2.5], [t(), 2.5]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        if (f === 'square') P.path(Array.from({ length: 63 }, (_, i) => { const x = (i - 31) / 20; return /** @type {Pt} */ ([x * x, x]); }), blue); else if (f === 'extra') { P.path([[-2.5, 0], [2.5, 0]], blue); P.dot([0, 1], 6, 'var(--blue)'); } else for (const s of [1, -1]) P.path(Array.from({ length: 43 }, (_, i) => { const x = 0.4 + i * 0.05; return /** @type {Pt} */ ([s * x, s / x]); }), blue);
        for (const x of pts()) P.dot([t(), x], 8, `var(--${f === 'square' && !t() ? 'pink' : 'yellow'})`);
        const l = lines(fig, 310); l(44, RING[key()], BOLD); l(70, 'across: t, up: x', { ...START, fill: 'var(--mute)' }); l(110, `the fibre over t = ${num(t(), 2)}`); l(136, `has the dimension ${dim()}`, bold('yellow')); l(166, f === 'square' && !t() ? 'one double point' : f === 'square' && t() < 0 ? 'two points that are not real' : dim() ? `${dim()} point${dim() > 1 ? 's' : ''}` : 'the fibre is empty'); l(206, f === 'extra' ? 'not flat over K[t]' : 'flat over K[t]', bold(f === 'extra' ? 'pink' : 'green'));
      }
      const setup = (/** @type {string} */ v) => () => { f = v; ti.value = 4; }, now = () => `the fibre has the dimension $${dim()}$.`;
      const goals = fig.goals({
        state: () => [f, t()],
        targets: [
          { goal: 'Find a family and a $t$ where the dimension of the fibre is larger than at all other $t$.', setup: setup('square'), check: () => (f === 'extra' && !t()) || (f === 'extra' ? 'in this family it is larger at another $t$.' : 'in this family it is nowhere larger.'), hint: 'One family has a point that lies outside the curve.', why: 'The element $x$ is not $0$, but $t\\,x=0$. It lives only over $t=0$. Such an element destroys flatness.' },
          { goal: 'Find a flat family with an empty fibre.', setup: setup('square'), check: () => (f === 'extra' ? 'this family is not flat.' : !dim() || now()), hint: 'A hyperbola has no point over $0$.', why: 'The ring $K[t,\\frac1t]$ is flat over $K[t]$, as every localization is. But it is not finitely generated as a module. The point moves away to infinity.' },
          { goal: 'In the family $x^2=t$, find a $t$ whose fibre does not have the dimension $2$.', setup: setup('square'), impossible: true, check: () => (f !== 'square' ? 'this is another family.' : now()), why: '$K[t,x]/(x^2-t)$ is a free module over $K[t]$ with the basis $1,x$. So each fibre has the basis $1,x$, also the double point over $t=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many generators the maximal ideal at a point of a curve needs.
  tangents: {
    height: 300,
    desc: 'A plane curve with a point on it. At a smooth point the tangent line is drawn, at a singular point the whole plane is shaded.',
    draw(fig) {
      const P = fig.plane(145, 145, 47, 2.75), ti = fig.control('ta-t', 3), to = fig.control('ta-t-v'); let c = 'node'; const t = () => +ti.value / 4, C = () => PLANE_CURVES[/** @type {'node'} */ (c)], bad = () => C().singular(t()), change = () => { goals.update(); draw(); }, btn = fig.choice('ta-c', () => c, (/** @type {string} */ v) => { c = v; change(); }); ti.addEventListener('input', change);
      function draw() {
        btn(); fig.clear(); const p = C().at(t()); to.textContent = `(${num(p[0], 2)}, ${num(p[1], 2)})`; if (bad()) P.cell(-2.75, -2.75, 5.5, 5.5, wash('pink', 18)); else { const [u, v] = C().dir(t()), hits = [(2.7 - p[0]) / u, (-2.7 - p[0]) / u, (2.7 - p[1]) / v, (-2.7 - p[1]) / v].filter(Number.isFinite), a = Math.min(...hits.filter((x) => x > 0)), b = Math.max(...hits.filter((x) => x < 0)); P.path([[p[0] + a * u, p[1] + a * v], [p[0] + b * u, p[1] + b * v]], { stroke: 'var(--green)', 'stroke-width': 2.5 }); }
        P.path(Array.from({ length: 129 }, (_, i) => C().at((i - 64) / 40)).filter(box(2.72)), { stroke: 'var(--blue)', 'stroke-width': 3 }); P.dot(p, 8, 'var(--yellow)'); const l = lines(fig, 310); l(50, C().name, BOLD); l(86, `𝔪/𝔪^2 has the dimension ${bad() ? 2 : 1}`, bold(bad() ? 'pink' : 'green')); l(116, `𝔪 needs ${bad() ? 'two generators' : 'one generator'}`); l(146, bad() ? 'the curve is singular here' : 'the curve is smooth here');
      }
      const setup = (/** @type {string} */ v) => () => { c = v; ti.value = 3; }, on = (/** @type {string} */ v) => c !== v && 'this is another curve.', now = () => 'here $\\mathfrak m$ needs one generator.';
      const goals = fig.goals({
        state: () => [c, t()],
        targets: [
          { goal: 'On $y^2=x^3+x^2$, find a point where $\\mathfrak m$ needs two generators.', setup: setup('node'), check: () => on('node') || bad() || now(), hint: 'Where does the curve cross itself?', why: 'At $(0,0)$ the equation has no linear part. So $x$ and $y$ are independent in $\\mathfrak m/\\mathfrak m^2$.' },
          { goal: 'On $y^2=x^3$, find a point where $\\mathfrak m$ needs two generators.', setup: setup('cusp'), check: () => on('cusp') || bad() || now(), hint: 'Look for the sharp corner.', why: 'At $(0,0)$ the equation $y^2-x^3$ has no linear part. The dimension of $\\mathfrak m/\\mathfrak m^2$ does not see the difference between a corner and a crossing.' },
          { goal: 'On $y=x^2$, find a point where $\\mathfrak m$ needs two generators.', setup: setup('parabola'), impossible: true, check: () => on('parabola') || now(), why: 'The ring is $K[x,y]/(y-x^2)\\cong K[x]$, and the ideal of the point $x=a$ is $(x-a)$. One generator is always enough.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Projections of a hyperbola to a line.
  projection: {
    height: 300,
    desc: 'The hyperbola xy = 1 and the line x + cy = u. The points where they meet are the points of the curve above u.',
    draw(fig) {
      const P = fig.plane(145, 145, 31, 4.2), ci = fig.control('no-c', 0), co = fig.control('no-c-v'), ui = fig.control('no-u', 2), uo = fig.control('no-u-v'), c = () => +ci.value, u = () => +ui.value, A = () => above(c(), u()), change = () => { goals.update(); draw(); }; for (const el of [ci, ui]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); co.textContent = 'c = ' + num(c()); uo.textContent = 'u = ' + num(u()); for (const s of [1, -1]) P.path(Array.from({ length: 61 }, (_, i) => { const x = 0.25 * 16 ** (i / 60); return /** @type {Pt} */ ([s * x, s / x]); }), { stroke: 'var(--blue)', 'stroke-width': 3 });
        const y = c() ? [Math.max(-4.2, Math.min(4.2, (u() - 4.2) / c())), Math.max(-4.2, Math.min(4.2, (u() + 4.2) / c()))] : [-4.2, 4.2]; P.path(y.map((v) => /** @type {Pt} */ ([u() - c() * v, v])), { stroke: 'var(--green)', 'stroke-width': 2.5 }); for (const p of A().real) if (box(4.2)(p)) P.dot(p, 8, 'var(--yellow)');
        const l = lines(fig, 310), k = (/** @type {number} */ x) => (Math.abs(x) === 1 ? '' : Math.abs(x)); l(44, `u = x${c() ? ` ${c() > 0 ? '+' : '−'} ${k(c())}y` : ''}`, bold('green')); l(80, `complex points above ${num(u())}: ${A().count}`, bold('yellow')); l(106, `real points: ${A().real.length}`); l(146, c() ? `x^2 − ux ${c() > 0 ? '+' : '−'} ${Math.abs(c())} = 0` : 'uy − 1 = 0', BOLD); l(172, c() ? 'x is integral over K[u]' : 'y is not integral over K[u]', bold(c() ? 'green' : 'pink'));
      }
      const setup = () => { ci.value = 0; ui.value = 2; }, now = () => `there ${A().count === 1 ? 'is' : 'are'} $${A().count}$ complex point${A().count === 1 ? '' : 's'} above $${u()}$.`;
      const goals = fig.goals({
        state: () => [c(), u()],
        targets: [
          { goal: 'Find a direction and a number $u$ with no complex point of the curve above it.', setup, check: () => !A().count || now(), hint: 'Project straight down, with $c=0$.', why: 'With $c=0$ we have $u=x$, and there is no point with $x=0$. The curve goes to infinity there.' },
          { goal: 'Find $c\\ne0$ and $u$ with exactly one complex point above $u$.', setup, check: () => (!c() ? '$c=0$.' : A().count === 1 || now()), hint: 'The green line must be a tangent. When has $x^2-ux+c=0$ a double root?', why: 'For $u^2=4c$, for example $c=1$ and $u=2$. In the ring of the fibre the point counts twice.' },
          { goal: 'Find $c\\ne0$ and $u$ with no complex point above $u$.', setup, impossible: true, check: () => (!c() ? '$c=0$.' : now()), why: '$x^2-ux+c=0$ always has a complex solution, and it is not $0$, because $c\\ne0$. So $y=\\frac1x$ exists. This is lying over.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Equations in three variables and the dimension of the solutions.
  equations: {
    height: 290,
    desc: 'Six equations in x, y, z as boxes. The components of the common solutions of the chosen ones are listed below.',
    draw(fig) {
      const P = fig.plane(290, 85, 1, 250, 78, true); /** @type {string[]} */ let on = []; const change = () => { goals.update(); draw(); }, C = () => components(on), NAME = ['the whole space', 'plane', 'line', 'point'], list = () => C().map((s) => (s.length ? `${NAME[s.length]} ${s.join(' = ')} = 0` : NAME[0])), dim = () => 3 - Math.min(...C().map((s) => s.length));
      function draw() {
        fig.clear(); panel(P, 250, 78); EQUATIONS.forEach((e, i) => { const x = -160 + 160 * (i % 3), y = 36 - 72 * Math.floor(i / 3), t = on.includes(e); cell(P, x, y, 140, 52, `${e} = 0`, t ? 'yellow' : null); P.tap(e, `the equation ${e} = 0`, t, corners(x - 70, y - 26, 140, 52), () => { on = t ? on.filter((v) => v !== e) : [...on, e]; change(); }); });
        const L = list(); fig.write(290, 196, `${on.length} equation${on.length === 1 ? '' : 's'}, dimension ${dim()}`, { ...THICK, ...mid('yellow') }); [0, 1, 2].forEach((i) => fig.write(290, 222 + 24 * i, L[i] ?? '\u00a0')); // always three lines, so that a phone reserves room for them
      }
      const setup = () => { on = []; }, sizes = () => C().map((s) => s.length).sort().join(), now = () => `$${on.length}$ equation${on.length === 1 ? '' : 's'} and ${list().length === 1 ? 'one component' : `$${list().length}$ components`}, of dimension $${dim()}$ at most.`;
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Find two equations whose solutions are a plane and a line that does not lie in it.', setup, check: () => (on.length === 2 && sizes() === '1,2') || now(), hint: 'Both equations must be true on the same coordinate plane.', why: 'For $xy=xz=0$ either $x=0$, or $y=z=0$. The components have different dimensions, and the dimension of the whole is the largest one, $2$.' },
          { goal: 'Find three equations whose solutions are three lines.', setup, check: () => (on.length === 3 && sizes() === '2,2,2') || now(), hint: 'The three coordinate axes.', why: '$xy=xz=yz=0$ means that at most one coordinate is not $0$. Three equations, but the dimension goes down only by $2$.' },
          { goal: 'Find two equations whose only common solution is the origin.', setup, impossible: true, check: () => (on.length === 2 ? now() : `you have chosen $${on.length}$ equations.`), why: 'By Krull\'s theorem each equation lowers the dimension of a component by at most $1$. So with two equations in three variables every component has at least the dimension $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The valuation of a sum.
  valuation: {
    height: 280,
    desc: 'Three columns for a, b and a + b. The number of squares in a column says how often the prime p divides the number.',
    draw(fig) {
      const P = fig.plane(290, 105, 1, 250, 98, true), ai = fig.control('va-a', 4), ao = fig.control('va-a-v'), bi = fig.control('va-b', 6), bo = fig.control('va-b-v'); let p = 2; const a = () => +ai.value, b = () => +bi.value, change = () => { goals.update(); draw(); }, btn = fig.choice('va-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }); for (const el of [ai, bi]) el.addEventListener('input', change);
      const V = () => [a(), b(), a() + b()].map((n) => val(n, p));
      function draw() {
        btn(); fig.clear(); ao.textContent = 'a = ' + a(); bo.textContent = 'b = ' + b(); panel(P, 250, 98); const v = V(); ['a = ' + a(), 'b = ' + b(), 'a + b = ' + (a() + b())].forEach((s, i) => { const x = -165 + 165 * i, c = ['blue', 'green', 'yellow'][i]; P.text([x, -80], s, THICK, 0, 5); P.path([[x - 60, -62], [x + 60, -62]], { stroke: 'var(--line)', 'stroke-width': 2 }); for (let j = 0; j < v[i]; j++) P.path(corners(x - 40, -58 + 24 * j, 80, 20), { close: 1, stroke: `var(--${c})`, 'stroke-width': 2, fill: wash(c, 35) }); });
        fig.write(290, 234, `v_${p}(a) = ${v[0]}, v_${p}(b) = ${v[1]}, v_${p}(a + b) = ${v[2]}`, THICK);
      }
      const setup = () => { p = 2; ai.value = 4; bi.value = 6; }, now = () => { const v = V(); return `$v(a)=${v[0]}$, $v(b)=${v[1]}$ and $v(a+b)=${v[2]}$.`; };
      const goals = fig.goals({
        state: () => [p, a(), b()],
        targets: [
          { goal: 'Find $a$ and $b$ such that $v(a+b)$ is larger than $v(a)$ and larger than $v(b)$.', setup, check: () => (V()[2] > Math.max(V()[0], V()[1])) || now(), hint: 'Take two numbers that are not divisible by $p$, but whose sum is.', why: 'For example $1+3=4$ with $p=2$. The remainders cancel. This needs $v(a)=v(b)$.' },
          { goal: 'Find $a$ and $b$ with $v(a)\\ne v(b)$ and $v(a+b)=2$.', setup, check: () => (V()[0] !== V()[1] && V()[2] === 2) || now(), hint: 'One of the two valuations must be $2$, and the other one larger.', why: 'For example $4+8=12$ with $p=2$. If the valuations are different, the smaller one wins.' },
          { goal: 'Find $a$ and $b$ such that $v(a+b)$ is smaller than $v(a)$ and smaller than $v(b)$.', setup, impossible: true, check: () => now(), why: 'If $p^k$ divides $a$ and $b$, then it divides $a+b$. So $v(a+b)\\ge\\min(v(a),v(b))$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The first Koszul homology of two monomials.
  koszul: {
    height: 300,
    desc: 'A grid of the monomials x^a y^b with two points f and g to drag, and their greatest common divisor.',
    draw(fig) {
      const P = fig.plane(145, 145, 48, 2.7, 2.7, true); let f = [3, 1], g = [2, 2]; const change = () => { goals.update(); draw(); }, h = () => [Math.min(f[0], g[0]), Math.min(f[1], g[1])], one = () => h().every((x) => !x), at = (/** @type {number[]} */ [a, b]) => /** @type {Pt} */ ([a - 2, b - 2]), ok = (/** @type {Pt} */ v) => box(2)(v) && (v[0] > -2 || v[1] > -2), over = (/** @type {number[]} */ u) => u.map((x, i) => x - h()[i]);
      function draw() {
        fig.clear(); panel(P, 2.7, 2.7); for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) P.dot(at([a, b]), 3, 'var(--mute)'); for (let a = 0; a < 5; a++) { P.text([a - 2, -2.5], a ? mono([a, 0]) : '1', TICK, 0, 5); if (a) P.text([-2.4, a - 2], mono([0, a]), TICK, 0, 5); }
        P.dot(at(h()), 13, 'none', { stroke: `var(--${one() ? 'green' : 'pink'})`, 'stroke-width': 3 }); P.drag('g', 'the monomial g', at(g), { ok, step: 1, color: 'var(--blue)' }, (/** @type {Pt} */ v) => { g = [v[0] + 2, v[1] + 2]; change(); }); P.drag('f', 'the monomial f', at(f), { ok, step: 1, r: 7 }, (/** @type {Pt} */ v) => { f = [v[0] + 2, v[1] + 2]; change(); });
        const l = lines(fig, 310); l(44, 'f = ' + mono(f), bold('yellow')); l(70, 'g = ' + mono(g), bold('blue')); l(100, 'common divisor h = ' + mono(h()), ink(one() ? 'green' : 'pink')); l(140, `relation: ${mono(over(g))} · f = ${mono(over(f))} · g`); l(180, one() ? 'H_1 = 0: a regular sequence' : `H_1 ≅ K[x, y]/(${mono(h())})`, bold(one() ? 'green' : 'pink')); l(210, `K[x, y]/(f, g): dimension ${colength([f, g]) === Infinity ? '∞' : colength([f, g])}`);
      }
      const setup = () => { f = [3, 1]; g = [2, 2]; };
      const goals = fig.goals({
        state: () => [f, g],
        targets: [
          { goal: 'Find a regular sequence $f,g$ for which $K[x,y]/(f,g)$ has the dimension $6$.', setup, check: () => (one() && colength([f, g]) === 6) || (one() ? `the dimension is $${colength([f, g]) === Infinity ? '\\infty' : colength([f, g])}$.` : 'the sequence is not regular.'), hint: 'One is a power of $x$, the other one a power of $y$.', why: '$x^2,y^3$ or $x^3,y^2$. The dimension is the product of the degrees, as in Bézout\'s theorem.' },
          { goal: 'Find $f$ and $g$ with $H_1\\cong K[x,y]/(xy)$, where neither of them is $xy$.', setup, check: () => (mono(f) === 'xy' || mono(g) === 'xy' ? 'one of them is $xy$.' : mono(h()) === 'xy' || `the common divisor is $${mono(h())}$.`), hint: 'The greatest common divisor must be $xy$.', why: 'For example $x^2y$ and $xy^2$, with the relation $y\\cdot f=x\\cdot g$. The Koszul complex knows only the relation $g\\cdot f=f\\cdot g$, and this is $xy$ times the first one.' },
          { goal: 'Find $f$ and $g$ without a common divisor, but with $H_1\\ne0$.', setup, impossible: true, check: () => (one() ? '$H_1=0$ here.' : 'they have a common divisor.'), why: 'If $uf=vg$ and $f,g$ have no common divisor, then $g$ divides $u$, because $K[x,y]$ has unique factorization. So every relation is a multiple of $g\\cdot f=f\\cdot g$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
