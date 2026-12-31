// ABOUTME: The figures of the page on Frobenius and reciprocity: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/frobenius-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num, pol } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
/** All primes up to n. @param {number} n */
export function primesTo(n) { const out = []; for (let p = 2; p <= n; p++) { let is = true; for (let d = 2; d * d <= p && is; d++) is = p % d !== 0; if (is) out.push(p); } return out; }
/** The polynomials: coefficients from the constant term up, the leading 1 left out, and the primes that divide the discriminant. @type {Record<string, { say: string, tex: string, low: number[], bad: number[] }>} */
export const POLY = {
  five: { say: 'x² − 5', tex: 'x^2-5', low: [-5, 0], bad: [2, 5] },
  two: { say: 'x² − 2', tex: 'x^2-2', low: [-2, 0], bad: [2] },
  cubic: { say: 'x³ − x − 1', tex: 'x^3-x-1', low: [-1, -1, 0], bad: [23] },
  radical: { say: 'x³ − 2', tex: 'x^3-2', low: [-2, 0, 0], bad: [2, 3] },
  eighth: { say: 'x⁴ + 1', tex: 'x^4+1', low: [1, 0, 0, 0], bad: [2] },
  fourth: { say: 'x⁴ − 2', tex: 'x^4-2', low: [-2, 0, 0, 0], bad: [2] },
};
const mod = (/** @type {number} */ a, /** @type {number} */ p) => ((a % p) + p) % p;
/** Divides f by the monic g modulo p; the coefficients go from the constant term up. @param {number[]} f @param {number[]} g @param {number} p */
function divide(f, g, p) { const r = f.map((c) => mod(c, p)), d = g.length - 1, q = Array.from({ length: Math.max(0, f.length - d) }, () => 0); for (let i = f.length - 1; i >= d; i--) { const c = r[i]; q[i - d] = c; if (c) for (let j = 0; j <= d; j++) r[i - d + j] = mod(r[i - d + j] - c * g[j], p); } return { q, zero: r.every((c) => c === 0) }; }
/** The monic irreducible factors of a polynomial of degree at most 4 modulo a small prime. @param {string} k @param {number} p @returns {number[][]} */
export function factors(k, p) {
  let f = [...POLY[k].low, 1]; const /** @type {number[][]} */ out = [];
  for (let a = 0; a < p; a++) for (;;) { const { q, zero } = divide(f, [mod(-a, p), 1], p); if (f.length < 2 || !zero) break; out.push([mod(-a, p), 1]); f = q; }
  if (f.length === 5) for (let b = 0; b < p && f.length === 5; b++) for (let c = 0; c < p; c++) { const { q, zero } = divide(f, [c, b, 1], p); if (zero) { out.push([c, b, 1]); f = q; break; } }
  if (f.length > 1) out.push(f.map((c) => mod(c, p)));
  return out;
}
/** The degrees of the factors modulo p, for a prime that does not divide the discriminant: the number of zeros in the field with p^k elements is read from x^(p^k) − x. @param {string} k @param {number} p @returns {number[]} */
export function shape(k, p) {
  const low = POLY[k].low, n = low.length;
  const times = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const c = Array.from({ length: 2 * n - 1 }, () => 0); a.forEach((x, i) => b.forEach((y, j) => { c[i + j] = (c[i + j] + x * y) % p; })); for (let i = 2 * n - 2; i >= n; i--) for (let j = 0; j < n; j++) c[i - n + j] = mod(c[i - n + j] - c[i] * low[j], p); return c.slice(0, n); };
  const power = (/** @type {number[]} */ a, /** @type {number} */ e) => { let r = low.map((_, i) => +(i === 0)); for (let b = a, m = e; m; m = Math.floor(m / 2), b = times(b, b)) if (m % 2) r = times(r, b); return r; };
  // Frobenius is linear on K[x]/f; its fixed space has one dimension for each factor.
  const x = low.map((_, i) => +(i === 1)), xp = power(x, p), M = low.map((_, i) => { let r = low.map((__, j) => +(j === 0)); for (let j = 0; j < i; j++) r = times(r, xp); return r.map((v, j) => mod(v - +(i === j), p)); });
  let rank = 0; const inv = (/** @type {number} */ a) => { let r = 1, b = a; for (let e = p - 2; e > 0; e = Math.floor(e / 2), b = (b * b) % p) if (e % 2) r = (r * b) % p; return r; };
  for (let col = 0; col < n; col++) { const i = M.findIndex((row, j) => j >= rank && row[col]); if (i < 0) continue; [M[rank], M[i]] = [M[i], M[rank]]; const c = inv(M[rank][col]); M[rank] = M[rank].map((v) => (v * c) % p); for (let j = 0; j < n; j++) if (j !== rank && M[j][col]) { const t = M[j][col]; M[j] = M[j].map((v, l) => mod(v - t * M[rank][l], p)); } rank++; }
  const parts = n - rank, first = xp.every((v, i) => v === x[i]); if (first) return low.map(() => 1); if (parts === 1) return [n]; if (n === 3) return [1, 2]; const twice = power(xp, p); if (n === 4 && parts === 3) return [1, 1, 2]; return twice.every((v, i) => v === x[i]) ? [2, 2] : [1, 3];
}
const lcm = (/** @type {number[]} */ L) => L.reduce((a, b) => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return (a * b) / x; }, 1);
const SIZE = /** @type {Record<string, number>} */ ({ five: 2, two: 2, cubic: 6, radical: 6, eighth: 4, fourth: 8 });
/** Ramification e, degree f and number r of the prime ideals over p in the field of all roots. @param {string} k @param {number} p */
export function above(k, p) {
  const special = /** @type {Record<string, [number, number]>} */ ({ 'cubic 23': [2, 1], 'radical 2': [3, 2], 'radical 3': [6, 1], 'eighth 2': [4, 1] })[`${k} ${p}`], [e, f] = special ?? [1, lcm(shape(k, p))];
  return { e, f, r: SIZE[k] / (e * f) };
}
/** The orbit of g^k under x ↦ x^p in the field with q elements, as exponents. @param {number} q @param {number} p @param {number} k */
export function orbit(q, p, k) { const out = [k]; for (let j = (k * p) % (q - 1); j !== k; j = (j * p) % (q - 1)) out.push(j); return out; }
/** The six permutations of 0, 1, 2 with their names. @type {Record<string, number[]>} */
export const S3 = { e: [0, 1, 2], a: [1, 0, 2], b: [2, 1, 0], c: [0, 2, 1], r: [1, 2, 0], s: [2, 0, 1] };
const NAME = /** @type {Record<string, string>} */ ({ e: '1', a: '(1 2)', b: '(1 3)', c: '(2 3)', r: '(1 2 3)', s: '(1 3 2)' });
/** First g, then f. @param {number[]} f @param {number[]} g */
const after = (f, g) => g.map((x) => f[x]);
/** The decomposition groups of one ideal over p in the field of x³ − 2. @type {Record<number, string[]>} */
export const FIXES = { 5: ['e', 'c'], 7: ['e', 'r', 's'], 31: ['e'], 2: ['e', 'a', 'b', 'c', 'r', 's'] };
/** The ideals over p are the classes σD; where σ sends each of them. @param {number} p @param {string} s @returns {number[]} */
export function moves(p, s) {
  const same = (/** @type {string[]} */ A, /** @type {string[]} */ B) => A.every((x) => B.includes(x)), name = (/** @type {number[]} */ f) => /** @type {string} */ (Object.keys(S3).find((k) => S3[k].join() === f.join())), coset = (/** @type {string} */ g) => FIXES[p].map((d) => name(after(S3[g], S3[d]))), /** @type {string[][]} */ all = [];
  for (const g of Object.keys(S3)) { const c = coset(g); if (!all.some((x) => same(x, c))) all.push(c); }
  return all.map((c) => all.findIndex((x) => same(x, coset(name(after(S3[s], S3[c[0]]))))));
}
/** The types of factorization with the share of the group elements that have this cycle type. @type {Record<string, [number[], number][]>} */
export const TYPES = { cubic: [[[1, 1, 1], 1 / 6], [[1, 2], 1 / 2], [[3], 1 / 3]], eighth: [[[1, 1, 1, 1], 1 / 4], [[2, 2], 3 / 4], [[4], 0]], fourth: [[[1, 1, 1, 1], 1 / 8], [[1, 1, 2], 1 / 4], [[2, 2], 3 / 8], [[4], 1 / 4]] };
const /** @type {Record<string, string[]>} */ seen = {}, MANY = primesTo(5000);
/** The shares of the types among the primes up to n that do not divide the discriminant. @param {string} k @param {number} n */
export function shares(k, n) { seen[k] ??= MANY.map((p) => (POLY[k].bad.includes(p) ? '' : shape(k, p).join())); const S = seen[k].filter((s, i) => s && MANY[i] <= n); return TYPES[k].map(([t]) => S.filter((s) => s === t.join()).length / S.length); }
/** For each class a modulo m, prime to m: do all primes in it split completely, none, or some? @param {string} k @param {number} m @returns {[number, 'all' | 'none' | 'some'][]} */
export function classes(k, m) {
  const one = POLY[k].low.map(() => 1).join(), /** @type {Map<number, Set<boolean>>} */ C = new Map(); shares5(k); MANY.forEach((p, i) => { if (m % p && seen[k][i]) { const a = p % m; if (!C.has(a)) C.set(a, new Set()); C.get(a)?.add(seen[k][i] === one); } });
  return [...C].sort((x, y) => x[0] - y[0]).map(([a, s]) => [a, s.size > 1 ? 'some' : s.has(true) ? 'all' : 'none']);
}
const shares5 = (/** @type {string} */ k) => { seen[k] ??= MANY.map((p) => (POLY[k].bad.includes(p) ? '' : shape(k, p).join())); };
/** The two quadratic forms of discriminant −23. @param {string} k @param {number} x @param {number} y */
export const form = (k, x, y) => (k === 'main' ? x * x + x * y + 6 * y * y : 2 * x * x + x * y + 3 * y * y);
const isPrime = (/** @type {number} */ n) => n > 1 && Array.from({ length: Math.max(0, Math.floor(Math.sqrt(n)) - 1) }, (_, i) => i + 2).every((d) => n % d);
/** How many roots x³ − x − 1 has modulo p. @param {number} p */
export const roots = (p) => Array.from({ length: p }, (_, x) => x).filter((x) => mod(x ** 3 - x - 1, p) === 0).length;
/** The first coefficients of q ∏(1 − qⁿ)(1 − q^{23n}). @param {number} N */
export function eta(N) { let c = Array.from({ length: N + 1 }, (_, i) => +(i === 0)); const by = (/** @type {number} */ m) => { for (let i = N; i >= m; i--) c[i] -= c[i - m]; }; for (let n = 1; n <= N; n++) { by(n); if (23 * n <= N) by(23 * n); } return [0, ...c.slice(0, N)]; }

const UP = ['', '', '²', '³', '⁴'];
/** A polynomial modulo p as text. @param {number[]} f */
const poly = (f) => f.map((c, i) => [c, i]).reverse().filter(([c]) => c).map(([c, i]) => (i ? `${c === 1 ? '' : c}x${UP[i]}` : `${c}`)).join(' + ');
const typed = (/** @type {number[]} */ t) => t.join(' + ');
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string | number} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // The factors of a polynomial modulo p.
  factor: {
    height: 260, last: 206,
    desc: 'A polynomial modulo a prime p. Each block is one irreducible factor, and its length is the degree of the factor.',
    draw(fig) {
      const P = fig.plane(290, 60, 1, 220, 44, true), S = slider(fig, 'fa-p', 2, () => change()); let k = 'cubic'; const change = () => { goals.update(); draw(); }, show = fig.choice('fa-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), p = () => PRIMES[S.v], F = () => factors(k, p()), bad = () => POLY[k].bad.includes(p()), T = () => F().map((f) => f.length - 1);
      function draw() {
        show(); S.show(p()); fig.clear(); const n = POLY[k].low.length, w = 88; let x = (-n * w) / 2; for (const t of T()) { P.path(corners(x + 3, -24, t * w - 6, 48), { close: 1, stroke: paint(t === 1 ? 'green' : t === n ? 'pink' : 'blue'), 'stroke-width': 2.5, fill: wash(t === 1 ? 'green' : t === n ? 'pink' : 'blue', 14) }); P.text([x + (t * w) / 2, 0], `${t}`, THICK, 0, 5); x += t * w; }
        fig.write(290, 130, `${POLY[k].say} modulo ${p()}`, THICK); const parts = F().map((f) => (F().length > 1 ? `(${poly(f)})` : poly(f))), half = Math.ceil(parts.length / 2); fig.write(290, 155, parts.slice(0, half).join(' '), mid('blue')); fig.write(290, 177, parts.length > 1 ? parts.slice(half).join(' ') : 'does not factor', mid('blue')); fig.write(290, 203, bad() ? 'p divides the discriminant' : `type ${typed(T())}`, { ...THICK, ...mid(bad() ? 'pink' : 'green') });
      }
      const setup = (/** @type {string} */ q) => () => { k = q; S.v = 2; }, now = () => (bad() ? '$p$ divides the discriminant.' : `the type is $${T().join('+')}$.`);
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take $x^3-x-1$. Find a prime with three factors of degree $1$.', setup: setup('cubic'), check: () => (k !== 'cubic' && 'choose $x^3-x-1$.') || (!bad() && T().length === 3) || now(), hint: 'It is rare. Try the large primes.', why: 'Modulo $59$ there are the three roots $4$, $13$ and $42$. About one prime in six is of this kind, as we will see in section 6.' },
          { goal: 'Take $x^3-x-1$. Find a prime for which it does not factor.', setup: setup('cubic'), check: () => (k !== 'cubic' && 'choose $x^3-x-1$.') || T().length === 1 || now(), hint: 'Start with the small primes.', why: 'A polynomial of degree $3$ without a root modulo $p$ is irreducible, because in a product one of the factors would have the degree $1$.' },
          { goal: 'Take $x^4+1$. Find a prime for which it does not factor.', setup: setup('eighth'), impossible: true, check: () => (k !== 'eighth' && 'choose $x^4+1$.') || now(), why: 'For each $p$ one of the numbers $-1$, $2$, $-2$ is a square modulo $p$, because the product of two numbers that are no squares is a square. And $x^4+1=(x^2)^2-(-1)=(x^2+1)^2-2x^2=(x^2-1)^2+2x^2$. In each case we get a difference of two squares.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The prime ideals over p.
  above: {
    height: 290, last: 212,
    desc: 'The prime ideals over p in the field of all roots of a polynomial. Each frame is one ideal. It has f columns and e rows of cells. All cells together are the degree of the field.',
    draw(fig) {
      const P = fig.plane(150, 130, 1, 125, 105, true), S = slider(fig, 'ab-p', 2, () => change()); let k = 'cubic'; const change = () => { goals.update(); draw(); }, show = fig.choice('ab-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), p = () => PRIMES[S.v], A = () => above(k, p());
      function draw() {
        show(); S.show(p()); fig.clear(); const { e, f, r } = A(), c = r > 5 ? 28 : 30, w = f * c + 8, g = 5, full = r * w + (r - 1) * g; for (let i = 0; i < r; i++) { const x = -full / 2 + i * (w + g), y = (-e * c - 8) / 2; P.path(corners(x, y, w, e * c + 8), { close: 1, stroke: paint(e > 1 ? 'pink' : 'green'), 'stroke-width': 2, fill: 'var(--inset)' }); for (let a = 0; a < f; a++) for (let b = 0; b < e; b++) P.path(corners(x + 4 + a * c + 2, y + 4 + b * c + 2, c - 4, c - 4), { close: 1, stroke: 'none', fill: wash(e > 1 ? 'pink' : 'green', 40) }); }
        const l = lines(fig, 312); l(48, `the field of ${POLY[k].say}`, BOLD); l(72, `degree ${SIZE[k]}, prime p = ${p()}`); l(114, `r = ${r} ${r > 1 ? 'prime ideals' : 'prime ideal'}`, bold(e > 1 ? 'pink' : 'green')); l(138, `f = ${f} (columns)`); l(162, `e = ${e} (rows)`); l(204, e > 1 ? 'p is ramified' : f === 1 ? 'p splits completely' : r === 1 ? 'p is inert' : 'p splits, but not completely', bold(e > 1 ? 'pink' : 'green'));
      }
      const setup = (/** @type {string} */ q) => () => { k = q; S.v = 2; }, need = (/** @type {string} */ q) => k !== q && `choose the field of $${POLY[q].tex}$.`, now = () => { const { e, f, r } = A(); return `$r=${r}$, $f=${f}$, $e=${e}$.`; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take the field of $x^3-x-1$. Find a prime with exactly two prime ideals.', setup: setup('cubic'), check: () => need('cubic') || A().r === 2 || now(), hint: 'We need $f=3$. How does $x^3-x-1$ factor then?', why: 'If $x^3-x-1$ is irreducible modulo $p$, then a root generates the field with $p^3$ elements. So $f=3$ and $r=2$.' },
          { goal: 'Take the field of $x^3-2$. Find a prime with only one prime ideal.', setup: setup('radical'), check: () => need('radical') || A().r === 1 || now(), hint: 'Look at the primes that divide the discriminant.', why: 'For $p=2$ the number $\\sqrt[3]2$ gives $e=3$, and the cube roots of $1$ give $f=2$. For $p=3$ even $e=6$.' },
          { goal: 'Take the field of $x^3-x-1$. Find a prime with only one prime ideal.', setup: setup('cubic'), impossible: true, check: () => need('cubic') || now(), why: 'For $p=23$ there are three ideals. For all other primes $e=1$, so we would need $f=6$. In section 4 we will see that $f$ is the order of an element of the Galois group. This group is $S_3$, and it has no element of order $6$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // x ↦ x^p on a finite field.
  orbit: {
    height: 320, last: 214,
    desc: 'The elements of a finite field except 0, as powers of one element g, in a circle. The map x ↦ x^p sends the chosen element to the next one of its cycle, and after some steps it comes back.',
    draw(fig) {
      const P = fig.plane(150, 142, 92, 1.38, 1.38, true), Q = /** @type {Record<string, [number, number, number]>} */ ({ 8: [8, 2, 3], 9: [9, 3, 2], 16: [16, 2, 4] }); let q = '16', k = 1; const change = () => { goals.update(); draw(); }, show = fig.choice('or-q', () => q, (/** @type {string} */ v) => { q = v; k = 1; change(); }), n = () => Q[q][0] - 1, O = () => orbit(Q[q][0], Q[q][1], k), at = (/** @type {number} */ i, r = 1) => /** @type {Pt} */ (pol(r, Math.PI / 2 - (2 * Math.PI * i) / n()));
      function draw() {
        show(); fig.clear(); P.ring([0, 0], 1, { stroke: paint('line') }); const o = O(); if (o.length > 1) o.forEach((i, j) => { const a = at(i), b = at(o[(j + 1) % o.length]), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], h = /** @type {Pt} */ ([a[0] + 0.62 * (b[0] - a[0]), a[1] + 0.62 * (b[1] - a[1])]); P.path([a, b], { stroke: paint('blue'), 'stroke-width': 2.5 }); P.path([[h[0] + 0.1 * u[0], h[1] + 0.1 * u[1]], [h[0] - 0.06 * u[0] - 0.075 * u[1], h[1] - 0.06 * u[1] + 0.075 * u[0]], [h[0] - 0.06 * u[0] + 0.075 * u[1], h[1] - 0.06 * u[1] - 0.075 * u[0]]], { close: 1, stroke: 'none', fill: paint('blue') }); });
        for (let i = 0; i < n(); i++) { const on = o.includes(i); P.dot(at(i), i === k ? 9 : 6, paint(i === k ? 'yellow' : on ? 'blue' : 'mute')); P.text(at(i, 1.21), i === 0 ? '1' : i === 1 ? 'g' : `g^{${i}}`, { 'font-size': 13, ...(on ? THICK : mid('mute')) }, 0, 5); const z = at(i), s = 0.17; P.tap('g' + i, i ? `g to the ${i}` : '1', i === k, [[z[0] - s, z[1] - s], [z[0] + s, z[1] - s], [z[0] + s, z[1] + s], [z[0] - s, z[1] + s]], () => { k = i; change(); }); }
        const l = lines(fig, 312), [N, p, f] = Q[q]; l(60, `the field with ${N} = ${p}${UP[f]} elements`, BOLD); l(84, `Frobenius: x ↦ x${UP[p]}`, bold('blue')); l(126, `x = ${k === 0 ? '1' : k === 1 ? 'g' : `g^{${k}}`}`, bold('yellow')); l(150, `length of the cycle: ${o.length}`, bold('blue')); l(192, `x is a root of an irreducible`); l(214, `polynomial of degree ${o.length} modulo ${p}`);
      }
      const setup = () => { q = '16'; k = 1; }, now = () => `the length is $${O().length}$.`, need = () => q !== '16' && 'choose the field with $16$ elements.';
      const goals = fig.goals({
        state: () => [q, k],
        targets: [
          { goal: 'Take the field with $16$ elements. Find an element that Frobenius does not move.', setup, check: () => need() || O().length === 1 || now(), hint: 'Which elements satisfy $x^2=x$?', why: 'Only $0$ and $1$ satisfy $x^2=x$. They are the smaller field $\\mathbb F_2$. In general the solutions of $x^p=x$ are exactly the $p$ elements of $\\mathbb F_p$.' },
          { goal: 'Take the field with $16$ elements. Find a cycle of length $2$.', setup, check: () => need() || O().length === 2 || now(), hint: 'We need $x^4=x$, so $x^3=1$.', why: 'The elements $g^5$ and $g^{10}$ satisfy $x^3=1$. They are the two roots of $x^2+x+1$. Together with $0$ and $1$ they form the field with $4$ elements.' },
          { goal: 'Take the field with $16$ elements. Find a cycle of length $3$.', setup, impossible: true, check: () => need() || now(), why: 'After four steps every element comes back, because $x^{16}=x$. So the length of each cycle divides $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Galois group moves the prime ideals.
  move: {
    height: 300, last: 230,
    desc: 'The prime ideals over p in the field of the roots of x³ − 2, in a circle. The arrows show where the chosen element σ of the Galois group sends them. A ring stands for an ideal that σ keeps.',
    draw(fig) {
      const P = fig.plane(150, 138, 85, 1.5, 1.5, true); let p = 5, s = 'a'; const change = () => { goals.update(); draw(); }, show = fig.choice('mo-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), pick = fig.choice('mo-s', () => s, (/** @type {string} */ v) => { s = v; change(); }), M = () => moves(p, s), at = (/** @type {number} */ i, r = 1) => /** @type {Pt} */ (M().length === 1 ? [0, r - 1] : pol(r, Math.PI / 2 - (2 * Math.PI * i) / M().length));
      function draw() {
        show(); pick(); fig.clear(); const m = M(), keep = m.filter((j, i) => i === j).length; m.forEach((j, i) => { if (i === j) { P.ring(at(i), 0.17, { stroke: paint('green'), 'stroke-width': 3 }); return; } const a = at(i), b = at(j), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], o = m[j] === i ? 0.05 : 0, q = (/** @type {number} */ t) => /** @type {Pt} */ ([a[0] + t * d * u[0] - o * u[1], a[1] + t * d * u[1] + o * u[0]]), t = 1 - 0.13 / d, e = q(t), f = q(t - 0.17 / d); P.path([q(0.12 / d), f], { stroke: paint('blue'), 'stroke-width': 2.5 }); P.path([e, [f[0] - 0.08 * u[1], f[1] + 0.08 * u[0]], [f[0] + 0.08 * u[1], f[1] - 0.08 * u[0]]], { close: 1, stroke: 'none', fill: paint('blue') }); });
        m.forEach((_, i) => { P.dot(at(i), 7, paint('yellow')); P.text(at(i, 1.34), `P_${i + 1}`, THICK, 0, 5); });
        const l = lines(fig, 312), D = FIXES[p]; l(48, `p = ${p}: ${m.length} prime ideal${m.length > 1 ? 's' : ''}`, bold('yellow')); l(90, `σ = ${NAME[s]}`, bold('blue')); l(114, `σ keeps ${keep} of them`, bold(keep ? 'green' : 'mute')); l(156, 'the elements that keep P_1:'); l(180, D.length > 3 ? 'all six' : D.map((d) => NAME[d]).join(', '), bold('green'));
      }
      const setup = (/** @type {number} */ q, t = 'a') => () => { p = q; s = t; }, need = (/** @type {number} */ q) => p !== q && `choose $p=${q}$.`, now = () => (s === 'e' ? 'this is $\\sigma=1$.' : `$\\sigma$ keeps $${M().filter((j, i) => i === j).length}$ of the ideals.`);
      const goals = fig.goals({
        state: () => [p, s],
        targets: [
          { goal: 'Take $p=5$. Find $\\sigma\\ne1$ with $\\sigma(\\mathfrak P_1)=\\mathfrak P_1$.', setup: setup(5), check: () => need(5) || (s !== 'e' && M()[0] === 0) || (s === 'e' ? now() : '$\\mathfrak P_1$ moves.'), hint: 'Try the elements that exchange two roots.', why: 'Here $f=2$, and the group of the elements that keep $\\mathfrak P_1$ has the order $2$. Each of the three ideals has its own group.' },
          { goal: 'Take $p=7$. Find an element that exchanges the two ideals.', setup: setup(7, 'r'), check: () => need(7) || M()[0] === 1 || now(), hint: 'The elements of order $3$ keep both ideals.', why: 'Every element that exchanges two roots also exchanges the two ideals. The group can carry each ideal over $p$ to each other one.' },
          { goal: 'Take $p=31$. Find $\\sigma\\ne1$ that keeps one of the ideals.', setup: setup(31), impossible: true, check: () => need(31) || now(), why: 'There are six ideals and six elements, and the group can carry $\\mathfrak P_1$ to each ideal. So each element does it for exactly one of them, and only $\\sigma=1$ keeps $\\mathfrak P_1$. The prime $31$ splits completely.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How often does each type occur?
  count: {
    height: 300, last: 240,
    desc: 'For each type of factorization a bar with its share among the primes up to N. The line on each bar is the share of the elements of the Galois group with this cycle type.',
    draw(fig) {
      const P = fig.plane(290, 101, 1, 190, 92, true), UPTO = [30, 50, 100, 200, 500, 1000, 2000, 5000], S = slider(fig, 'co-n', 1, () => change()); let k = 'cubic'; const change = () => { goals.update(); draw(); }, show = fig.choice('co-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), N = () => UPTO[S.v], H = () => shares(k, N()), far = () => Math.max(...H().map((h, i) => Math.abs(h - TYPES[k][i][1])));
      function draw() {
        show(); S.show(N()); fig.clear(); const T = TYPES[k], h = H(), w = 94, H0 = 150; P.path([[-190, -66], [190, -66]], { stroke: paint('mute'), 'stroke-width': 1.5 }); T.forEach(([t, d], i) => { const x = (i - (T.length - 1) / 2) * w; if (h[i]) P.path(corners(x - 26, -66, 52, H0 * h[i]), { close: 1, stroke: paint('blue'), 'stroke-width': 2, fill: wash('blue', 28) }); P.path([[x - 36, -66 + H0 * d], [x + 36, -66 + H0 * d]], { stroke: paint('yellow'), 'stroke-width': 3 }); P.text([x, -66], t.join('+'), { ...THICK, 'font-size': 12 }, 0, 19); });
        fig.write(290, 214, `primes up to ${N()}: ${h.map((x) => num(x, 2)).join(' · ')}`, { ...THICK, ...mid('blue') }); fig.write(290, 237, `in the group: ${T.map(([, d]) => num(d, 2)).join(' · ')}`, mid('yellow'));
      }
      const setup = (/** @type {string} */ q) => () => { k = q; S.v = 1; }, need = (/** @type {string} */ q) => k !== q && `choose $${POLY[q].tex}$.`;
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take $x^4-2$. Make each share differ from the share in the group by less than $0.02$.', setup: setup('fourth'), check: () => need('fourth') || far() < 0.02 || `the largest difference is $${num(far(), 3)}$.`, hint: 'Count more primes.', why: 'The Galois group of $x^4-2$ has $8$ elements. Two of them move the four roots in one cycle, two keep two roots, three exchange the roots in two pairs, and one is $1$.' },
          { goal: 'Take $x^3-x-1$. Find an $N$ for which the type $1+1+1$ does occur.', setup: setup('cubic'), check: () => need('cubic') || H()[0] > 0 || 'this type does not occur yet.', hint: 'The first such prime is $59$.', why: 'Only one element of the six in $S_3$ is the identity. So the type is rare, but its share goes to $\\frac16$ and there are infinitely many such primes.' },
          { goal: 'Take $x^4+1$. Find an $N$ for which the type $4$ occurs.', setup: setup('eighth'), impossible: true, check: () => need('eighth') || 'the share of the type $4$ is $0$.', why: 'The Galois group has four elements, and every element except $1$ has the order $2$. No element moves the four roots in one cycle, so this type never occurs.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the class of p modulo m decide?
  wheel: {
    height: 320, last: 222,
    desc: 'The classes modulo m that are prime to m, in a circle. Green: all primes of this class up to 5000 split completely. Pink: none of them does. Yellow: some do and some do not.',
    draw(fig) {
      const P = fig.plane(150, 142, 92, 1.38, 1.38, true), S = slider(fig, 'wh-m', 7, () => change()); let k = 'five'; const change = () => { goals.update(); draw(); }, show = fig.choice('wh-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), m = () => S.v, C = () => classes(k, m()), some = () => C().filter(([, s]) => s === 'some').length, HUE = { all: 'green', none: 'pink', some: 'yellow' };
      function draw() {
        show(); S.show(m()); fig.clear(); P.ring([0, 0], 1, { stroke: paint('line') }); const c = C(); for (const [a, s] of c) { const t = Math.PI / 2 - (2 * Math.PI * a) / m(); P.dot(/** @type {Pt} */ (pol(1, t)), 7, paint(HUE[s])); P.text(/** @type {Pt} */ (pol(1.21, t)), `${a}`, { 'font-size': 13 }, 0, 5); }
        const l = lines(fig, 312), n = (/** @type {string} */ s) => c.filter((x) => x[1] === s).length; l(48, `${POLY[k].say}, classes modulo ${m()}`, BOLD); l(90, `all primes split: ${n('all')}`, bold('green')); l(114, `no prime splits: ${n('none')}`, bold('pink')); l(138, `some do, some do not: ${n('some')}`, bold('yellow')); l(180, n('some') ? 'the class of p' : 'the class of p modulo m'); l(204, n('some') ? 'does not decide' : 'decides if p splits', BOLD);
      }
      const setup = (/** @type {string} */ q) => () => { k = q; S.v = 7; }, need = (/** @type {string} */ q) => k !== q && `choose $${POLY[q].tex}$.`, now = () => `$${some()}$ ${some() === 1 ? 'class is' : 'classes are'} yellow.`;
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take $x^2-5$. Find a number $m$ for which the class of $p$ decides.', setup: setup('five'), check: () => need('five') || some() === 0 || now(), hint: 'Which number appears in the polynomial?', why: 'The number $5$ is a square modulo $p$ exactly if $p$ is a square modulo $5$, that is, for $p\\equiv1$ or $4$. This is quadratic reciprocity. All multiples of $5$ work too.' },
          { goal: 'Take $x^2-2$. Find a number $m$ for which the class of $p$ decides.', setup: setup('two'), check: () => need('two') || some() === 0 || now(), hint: 'A power of $2$ is a good idea.', why: 'The number $2$ is a square modulo $p$ exactly for $p\\equiv1$ or $7$ modulo $8$. The reason is that $\\sqrt2=\\zeta+\\zeta^{-1}$ for a primitive eighth root $\\zeta$ of $1$.' },
          { goal: 'Take $x^3-x-1$. Find a number $m$ for which the class of $p$ decides.', setup: setup('cubic'), impossible: true, check: () => need('cubic') || now(), why: 'This works for no $m$, also not for a large one. If the class decided, the field of the roots would lie in the field of the $m$-th roots of $1$, and its Galois group would be commutative. But $S_3$ is not commutative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two quadratic forms know the cubic.
  form: {
    height: 320, last: 232,
    desc: 'The lattice of the pairs (x, y) of whole numbers. The yellow point is a pair, and a quadratic form gives a number for it. The coloured points are the pairs for which this number is a prime.',
    draw(fig) {
      const P = fig.plane(150, 140, 24, 5.4, 4.4, true); let k = 'main', /** @type {Pt} */ z = [1, 0]; const change = () => { goals.update(); draw(); }, show = fig.choice('fo-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), v = () => form(k, z[0], z[1]), prime = () => isPrime(v()), n = () => roots(v());
      function draw() {
        show(); fig.clear(); P.path(corners(-5.4, -4.4, 10.8, 8.8), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); P.path([[-5.4, 0], [5.4, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); P.path([[0, -4.4], [0, 4.4]], { stroke: paint('mute'), 'stroke-width': 1 });
        for (let x = -5; x <= 5; x++) for (let y = -4; y <= 4; y++) { const q = form(k, x, y), is = isPrime(q); P.dot([x, y], is ? 5 : 2.5, paint(!is ? 'mute' : roots(q) === 3 ? 'green' : roots(q) ? 'violet' : 'pink')); }
        P.drag('z', 'the pair (x, y)', z, { step: 1, r: 8, say: (/** @type {Pt} */ w) => `(${num(w[0])}, ${num(w[1])})`, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 5 && Math.abs(w[1]) <= 4 }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312); l(48, k === 'main' ? 'x² + xy + 6y²' : '2x² + xy + 3y²', BOLD); l(72, `(x, y) = (${num(z[0])}, ${num(z[1])})`, bold('yellow')); l(96, `the value is ${v()}`); l(138, prime() ? `p = ${v()} is a prime` : 'this is not a prime', BOLD); if (prime()) { l(162, 'roots of x³ − x − 1'); l(184, `modulo ${v()}: ${n()}`, bold(n() === 3 ? 'green' : n() ? 'violet' : 'pink')); }
      }
      const setup = (/** @type {string} */ q) => () => { k = q; z = [1, 0]; }, need = (/** @type {string} */ q) => k !== q && 'choose the other form.', now = () => (prime() ? `modulo $${v()}$ there ${n() === 1 ? 'is $1$ root' : `are $${n()}$ roots`}.` : `$${v()}$ is not a prime.`);
      const goals = fig.goals({
        state: () => [k, z],
        targets: [
          { goal: 'Take $x^2+xy+6y^2$. Find a prime modulo which $x^3-x-1$ has three roots.', setup: setup('main'), check: () => need('main') || (prime() && n() === 3) || now(), hint: 'Look for a green point.', why: 'For example $(5,2)$ gives $25+10+24=59$. All primes that this form gives, except $23$, split completely.' },
          { goal: 'Take $2x^2+xy+3y^2$. Find a prime larger than $30$ modulo which $x^3-x-1$ has no root.', setup: setup('other'), check: () => need('other') || (prime() && n() === 0 && v() > 30) || (prime() && n() === 0 ? `the prime $${v()}$ is too small.` : now()), hint: 'Look for a pink point far from the centre.', why: 'All primes that this form gives are of this kind. The primes with exactly one root are given by neither of the two forms.' },
          { goal: 'Take $x^2+xy+6y^2$. Find a prime modulo which $x^3-x-1$ has no root.', setup: setup('main'), impossible: true, check: () => need('main') || now(), why: 'This form belongs to the prime ideals $(\\alpha)$ of the ring of integers in $\\mathbb Q(\\sqrt{-23})$, and its values are the norms of the numbers $\\alpha$. By class field theory exactly these ideals split completely in the field of the roots.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
