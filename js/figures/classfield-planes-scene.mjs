// ABOUTME: The figures of the page on class field theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/classfield-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { arrow } from './plane-chart.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n, gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
/** The numbers modulo n that are prime to n. @param {number} n */
export const units = (n) => range(1, n).filter((a) => gcd(a, n) === 1);
/** The closed paths of a → pa on the units modulo n. @param {number} n @param {number} p */
export function paths(n, p) { const out = /** @type {number[][]} */ ([]), done = new Set(); for (const a of units(n)) { if (done.has(a)) continue; const c = []; for (let x = a; !done.has(x); x = mod(p * x, n)) { done.add(x); c.push(x); } out.push(c); } return out; }
/** The reduced forms [a, b, c] with b² − 4ac = −d, one for each ideal class. @param {number} d @returns {number[][]} */
export function forms(d) { const out = []; for (let a = 1; 3 * a * a <= d; a++) for (let b = -a + 1; b <= a; b++) { const c = (b * b + d) / (4 * a); if (Number.isInteger(c) && c >= a && !(c === a && b < 0) && gcd(gcd(a, b), c) === 1) out.push([a, b, c]); } return out; }
/** Is the lattice of the form its own mirror image? @param {number[]} f */
export const mirror = ([a, b, c]) => b === 0 || b === a || a === c;
/** How the prime p decomposes in K = Q(√−5) and in H = K(i): the number of prime ideals, and whether those of K are principal. @param {number} p */
export function tower(p) { const r = p % 20, ram = p === 2 || p === 5, two = !ram && [1, 3, 7, 9].includes(r), good = p === 5 || (p !== 2 && ![3, 7].includes(r)), k = two ? 2 : 1; return { ram, k, good, h: good ? 2 * k : k }; }
/** Whole numbers x, y ≥ 0 with m = x² + 5y², or null. @param {number} m */
export function square5(m) { for (let y = 0; 5 * y * y <= m; y++) { const x = Math.sqrt(m - 5 * y * y); if (Number.isInteger(x)) return [x, y]; } return null; }
/** The residues modulo 20 with the sign +1 for the three quadratic fields. @type {Record<string, number[]>} */
export const PLUS = { i: [1, 9, 13, 17], r: [1, 9, 11, 19], k: [1, 3, 7, 9] };
/** a + bi modulo m, as a text that names the residue class. @param {Pt} z @param {Pt} m */
const residue = ([a, b], [u, v]) => { const n = u * u + v * v; return mod(a * u + b * v, n) + ',' + mod(b * u - a * v, n); };
/** The four generators of the ideal (z). @param {Pt} z @returns {Pt[]} */
const four = ([a, b]) => [[a, b], [-b, a], [-a, -b], [b, -a]];
/** The ray class of the ideal (z) modulo m as an exponent of the class of g, or −1 if z is not prime to m. @param {Pt} z @param {Pt} m @param {Pt} g */
export function ray(z, m, g) { const S = four(z).map((w) => residue(w, m)); let p = /** @type {Pt} */ ([1, 0]); for (let k = 0; k < 12; k++) { if (S.includes(residue(p, m))) return k; p = [p[0] * g[0] - p[1] * g[1], p[0] * g[1] + p[1] * g[0]]; } return -1; }
/** The subgroup of the units modulo n that the given numbers generate. @param {number} n @param {number[]} gens */
export function generated(n, gens) { const H = [1]; for (const a of H) for (const g of gens) { const x = mod(a * g, n); if (!H.includes(x)) H.push(x); } return H.sort((a, b) => a - b); }
const phi = (/** @type {number} */ d) => units(d).length;
/** The conductors of the characters modulo n, with each one as often as it occurs; only the even characters if `even`. @param {number} n @param {boolean} even */
export function conductors(n, even) { const all = range(1, n).filter((d) => n % d === 0), count = /** @type {Record<number, number>} */ ({}); for (const d of all) count[d] = (even && d > 2 ? phi(d) / 2 : phi(d)) - all.filter((e) => e < d && d % e === 0).reduce((s, e) => s + count[e], 0); return all.flatMap((d) => Array(count[d]).fill(d)); }
/** The prime factorisation of a product, as pairs [p, exponent]. @param {number[]} v */
export function factors(v) { const e = /** @type {Record<number, number>} */ ({}); for (let x of v) for (let p = 2; x > 1; p++) while (x % p === 0) { e[p] = (e[p] ?? 0) + 1; x /= p; } return Object.entries(e).map(([p, k]) => [+p, k]); }

/** Points on a circle, the first at the top and then clockwise. @param {number} k @param {number} n @param {number} r @returns {Pt} */
const seat = (k, n, r) => [r * Math.sin((2 * Math.PI * k) / n), r * Math.cos((2 * Math.PI * k) / n)];
const HUE = ['blue', 'pink', 'green', 'violet', 'yellow', 'orange'];
/** a + bi as text. @param {Pt} z */
const gauss = ([a, b]) => (b ? (a ? `${num(a)} ${b > 0 ? '+' : '−'} ` : b < 0 ? '−' : '') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'i' : num(a));

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Multiplication by p on the units modulo n.
  paths: {
    height: 300, last: 250,
    desc: 'The numbers modulo n that are prime to n, on a circle. An arrow goes from each number a to p times a. The arrows form closed paths, each in its own colour. A number with an arrow to itself has a second ring.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'cp-p', 1, () => change()); let n = 5; const change = () => { goals.update(); draw(); }, show = fig.choice('cp-n', () => String(n), (/** @type {string} */ v) => { n = +v; change(); }), p = () => PRIMES[S.v], C = () => (n % p() ? paths(n, p()) : []);
      function draw() {
        show(); S.show(num(p())); fig.clear(); const U = units(n), c = C(), at = (/** @type {number} */ a) => seat(U.indexOf(a), U.length, 98);
        c.forEach((path, i) => { const col = paint(HUE[i % 6]); if (path.length > 1) path.forEach((a, j) => { const A = at(a), B = at(path[(j + 1) % path.length]), d = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / d, ny = (B[0] - A[0]) / d, w = Math.min(14, d / 6), pt = (/** @type {number} */ t) => /** @type {Pt} */ ([A[0] + (B[0] - A[0]) * t + nx * w * 4 * t * (1 - t), A[1] + (B[1] - A[1]) * t + ny * w * 4 * t * (1 - t)]), e = 19 / d, z = range(0, 20).map((k) => pt(e + ((1 - 2 * e) * k) / 20)); P.path(z.slice(0, 18), { stroke: col, 'stroke-width': 2.2 }); arrow(P, z[17], [z[20][0] - z[17][0], z[20][1] - z[17][1]], col, undefined, 2.2); }); });
        for (const a of U) { const i = c.findIndex((path) => path.includes(a)), col = i < 0 ? 'line' : HUE[i % 6]; P.dot(at(a), 15, 'var(--inset)', { stroke: paint(col), 'stroke-width': 2.2 }); if (i >= 0 && c[i].length === 1) P.ring(at(a), 20, { stroke: paint(col), 'stroke-width': 1.4 }); P.text(at(a), String(a), THICK, 0, 5); }
        const l = lines(fig, 312), one = c.length === 1; l(48, `p = ${p()}, n = ${n}`, BOLD);
        if (!c.length) { l(96, 'p divides n:', bold('pink')); l(120, 'multiplication by p is not'); l(144, 'a bijection here'); } else { l(72, `p leaves the remainder ${p() % n}`); l(120, `${c.length} closed path${one ? '' : 's'}`, bold('green')); l(144, `${one ? 'it has' : 'each has'} ${c[0].length} number${c[0].length === 1 ? '' : 's'}`); l(192, `prime ideals over p: ${c.length}`, bold('blue')); }
      }
      const setup = (/** @type {number} */ m, /** @type {number} */ i) => () => { n = m; S.v = i; }, need = (/** @type {number} */ m) => n !== m && `choose $n=${m}$.`, now = () => (C().length ? `there ${C().length === 1 ? 'is one closed path' : `are ${C().length} closed paths`}.` : `$${p()}$ divides $${n}$.`);
      const goals = fig.goals({
        state: () => [n, S.v],
        targets: [
          { goal: 'Take $n=5$. Find a prime with only one closed path.', setup: setup(5, 4), check: () => need(5) || C().length === 1 || now(), hint: 'The powers of $p$ must give all four numbers.', why: 'The powers of $2$ modulo $5$ are $2,4,3,1$, and those of $3$ are $3,4,2,1$. So each prime $p\\equiv2$ or $3$ modulo $5$ stays prime in $\\mathbb Q(\\zeta_5)$.' },
          { goal: 'Take $n=12$. Find a prime for which each number is a path of its own.', setup: setup(12, 2), check: () => need(12) || C().length === 4 || now(), hint: 'Multiplication by $p$ must change nothing.', why: 'This happens exactly if $p\\equiv1$ modulo $12$, for example for $13$, $37$ and $61$. These primes split completely in $\\mathbb Q(\\zeta_{12})$.' },
          { goal: 'Take $n=8$. Find a prime with only one closed path.', setup: setup(8, 1), impossible: true, check: () => need(8) || now(), why: 'Each odd number has the square $1$ modulo $8$. So a path has at most two numbers, and there are at least two paths. No prime stays prime in $\\mathbb Q(\\zeta_8)$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Ideal classes as lattices.
  lattice: {
    height: 320, last: 272,
    desc: 'Left: one point for each ideal class of an imaginary quadratic field, inside a strip above an arc of the circle with radius 1. Right: the lattice of the chosen class. The two arrows are a basis with the shortest possible vectors.',
    draw(fig) {
      const D = [3, 4, 7, 8, 11, 15, 19, 20, 23, 24, 31, 35, 39, 40, 43, 47], U = 86, P = fig.plane(74, 140, U, 64 / U, 126 / U, true), L = fig.plane(218, 140, 1, 76, 126, true), S = slider(fig, 'cl-d', 7, () => { k = 0; change(); }); let k = 0; const change = () => { goals.update(); draw(); }, d = () => D[S.v], F = () => forms(d()), tau = (/** @type {number[]} */ f) => /** @type {Pt} */ ([-f[1] / (2 * f[0]), Math.sqrt(d()) / (2 * f[0])]), mid0 = 2.2, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], z[1] - mid0]);
      function draw() {
        const m = d() % 4 ? d() : d() / 4; S.show(`−${d()}`); fig.clear(); const all = F(), f = all[k], t = tau(f), arcs = range(0, 24).map((i) => at([Math.cos((Math.PI * (60 + 2.5 * i)) / 180), Math.sin((Math.PI * (60 + 2.5 * i)) / 180)]));
        const top = mid0 + 1.4; P.path([...arcs, at([-0.5, top]), at([0.5, top])], { close: 1, fill: wash('blue', 10), stroke: 'none' }); P.path([at([0.5, top]), ...arcs, at([-0.5, top])], { stroke: paint('mute'), 'stroke-width': 1.5 });
        const s = 34 / Math.sqrt(Math.min(t[1], 1.75)), g = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([s * (x + y * t[0]), s * y * t[1]]), IN = (/** @type {Pt} */ z) => Math.abs(z[0]) < 72 && Math.abs(z[1]) < 122; L.path(corners(-76, -126, 152, 252), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
        const cell = [g(0, 0), g(1, 0), g(1, 1), g(0, 1)]; if (cell.every(IN)) L.path(cell, { close: 1, fill: wash('yellow', 16), stroke: 'none' }); for (const y of range(-8, 8)) for (const x of range(-12, 12)) if (IN(g(x, y))) L.dot(g(x, y), 3, paint('mute')); arrow(L, [0, 0], g(1, 0), paint('blue'), undefined, 2.5); arrow(L, [0, 0], g(0, 1), paint('green'), undefined, 2.5);
        all.forEach((v, i) => { const z = at(tau(v)); P.dot(z, i === k ? 7 : 5, paint(i === k ? 'yellow' : 'violet')); const h = 14 / U; P.tap('c' + i, `ideal class ${i + 1} of ${all.length}`, null, [[z[0] - h, z[1] - h], [z[0] + h, z[1] - h], [z[0] + h, z[1] + h], [z[0] - h, z[1] + h]], () => { k = i; change(); }); });
        const l = lines(fig, 312), h = all.length; l(48, `K = ℚ(√−${m})`, BOLD); l(72, `${h} ideal class${h === 1 ? '' : 'es'}`, bold('violet')); l(120, k ? `the ideal (${f[0]}, ${half(f[1])})` : 'the ideal (1)', bold('yellow')); l(168, 'the lattice is'); l(192, mirror(f) ? 'its own mirror image' : 'not its own mirror image', bold(mirror(f) ? 'green' : 'pink')); l(240, h > 1 ? 'tap a point to choose a class' : 'every ideal is principal');
      }
      const half = (/** @type {number} */ b) => { const m = d() % 4 ? d() : d() / 4; if (d() % 4) return `(${num(-b)} + √−${m})/2`; return b ? `${num(-b / 2)} + √−${m}` : `√−${m}`; };
      const setup = () => { S.v = 7; k = 0; }, prime = () => PRIMES.includes(d());
      const goals = fig.goals({
        state: () => [S.v, k],
        targets: [
          { goal: 'Find a field with exactly three ideal classes.', setup, check: () => F().length === 3 || `now there ${F().length === 1 ? 'is $1$ class' : `are $${F().length}$ classes`}.`, hint: 'Move the slider to the right.', why: '$\\mathbb Q(\\sqrt{-23})$ and $\\mathbb Q(\\sqrt{-31})$ have three classes. A group with three elements is cyclic, so each class but the class of $(1)$ has the order $3$.' },
          { goal: 'Find a lattice that is not its own mirror image.', setup, check: () => !mirror(F()[k]) || 'this lattice is its own mirror image.', hint: 'The point must not lie on the edge of the grey border or on the middle line.', why: 'The mirror image belongs to the conjugate ideal. The product of an ideal and its conjugate is generated by a whole number. So the mirror image is the inverse class, and here the class is not its own inverse.' },
          { goal: 'Find a field with the discriminant $D=-p$, where $p$ is a prime, and with exactly two classes.', setup, impossible: true, check: () => (!prime() ? `$${d()}$ is not a prime.` : `now there ${F().length === 1 ? 'is $1$ class' : `are $${F().length}$ classes`}.`), why: 'In a group with two elements each one is its own inverse. So we would need a second lattice that is its own mirror image. For $D=-p$ there is none, as we show below. So the number of classes is odd.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A prime number in the tower Q, K = Q(√−5), H = K(i).
  tower: {
    height: 300, last: 250,
    desc: 'Three levels: the prime number p in ℚ at the bottom, the prime ideals over it in K in the middle, those in H at the top. Lines join each prime ideal with those over it. Green stands for a principal ideal of K, pink for one that is not principal.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ct-p', 1, () => change()), p = () => PRIMES[S.v]; const change = () => { goals.update(); draw(); };
      function draw() {
        S.show(num(p())); fig.clear(); const T = tower(p()), c = T.good ? 'green' : 'pink', K = T.k === 2 ? [-46, 46] : [0], Y = [-88, 0, 88], up = T.h / T.k;
        ['ℚ', 'K', 'H'].forEach((s, i) => { P.path([[-100, Y[i]], [128, Y[i]]], { stroke: paint('line'), 'stroke-width': 1.2 }); P.text([-122, Y[i]], s, { 'font-size': 18, 'font-weight': 700 }, 0, 6); });
        for (const x of K) { for (const s of T.ram ? [-3, 3] : [0]) P.path([[s, Y[0]], [x + s, Y[1]]], { stroke: paint('mute'), 'stroke-width': 2 }); const V = up === 2 ? [x - 22, x + 22] : [x]; for (const v of V) { P.path([[x, Y[1]], [v, Y[2]]], { stroke: paint('mute'), 'stroke-width': 2 }); P.dot([v, Y[2]], 9, paint('violet')); } P.dot([x, Y[1]], 10, paint(c)); } P.dot([0, Y[0]], 17, 'var(--inset)', { stroke: paint('yellow'), 'stroke-width': 2.5 }); P.text([0, Y[0]], String(p()), THICK, 0, 5);
        const l = lines(fig, 312), q = square5(p()), two = square5(2 * p()); l(48, `${p()} in K:`, BOLD); l(72, T.ram ? 'the square of a prime ideal' : T.k === 2 ? 'two prime ideals' : 'it stays prime'); l(108, T.good ? (T.k === 2 ? 'they are principal' : 'it is principal') : T.k === 2 ? 'they are not principal' : 'it is not principal', bold(c)); if (T.k === 2 || T.ram) l(132, T.good && q ? `${p()} = ${q[0]}^{2} + 5 · ${q[1]}^{2}` : two ? `2 · ${p()} = ${two[0]}^{2} + 5 · ${two[1]}^{2}` : '');
        l(180, `prime ideals in H: ${T.h}`, bold('violet')); l(204, T.h === 4 ? 'p splits completely in H' : T.good ? 'the ideal of K splits' : `the ideal${T.k === 2 ? 's' : ''} of K stay${T.k === 2 ? '' : 's'} prime`);
      }
      const setup = (/** @type {number} */ i) => () => { S.v = i; }, now = () => { const T = tower(p()); return `$${p()}$ has $${T.k}$ prime ideal${T.k === 1 ? '' : 's'} in $K$ and $${T.h}$ in $H$.`; };
      const goals = fig.goals({
        state: () => S.v,
        targets: [
          { goal: 'Find a prime number that splits completely in $H$.', setup: setup(1), check: () => tower(p()).h === 4 || now(), hint: 'It must have the form $x^2+5y^2$.', why: 'For $29=3^2+5\\cdot2^2$ the prime ideals of $K$ are $(3\\pm2\\sqrt{-5})$. They are principal, so they split in $H$. The same is true for $41$ and $61$.' },
          { goal: 'Find a prime number that splits in $K$, but whose prime ideals in $K$ stay prime in $H$.', setup: setup(0), check: () => (tower(p()).k === 2 && tower(p()).h === 2) || now(), hint: 'Look for pink points.', why: 'For $p=3$ the prime ideals are $(3,1\\pm\\sqrt{-5})$. A generator would have the norm $3$, but $x^2+5y^2=3$ has no solution. So they are not principal.' },
          { goal: 'Find a prime number that stays prime in $K$ and in $H$.', setup: setup(4), impossible: true, check: () => now(), why: 'If $p$ stays prime in $K$, its prime ideal is $(p)$, and this is principal. So it splits in $H$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Artin map for three quadratic fields, modulo 20.
  artin: {
    height: 320, last: 272,
    desc: 'Above: eight prime numbers, each with its sign for the chosen field. The chosen ones have a filled box. Below: the eight remainders modulo 20 that are prime to 20. Green boxes have the sign plus, pink ones minus. A yellow frame shows the remainder of the product of the chosen primes.',
    draw(fig) {
      const Q = [3, 7, 11, 13, 17, 19, 23, 29], R = [1, 3, 7, 9, 11, 13, 17, 19], NAME = /** @type {Record<string, string>} */ ({ i: 'ℚ(i)', r: 'ℚ(√5)', k: 'ℚ(√−5)' }), P = fig.plane(152, 142, 1, 142, 128, true); let f = 'k', on = /** @type {number[]} */ ([3]); const change = () => { goals.update(); draw(); }, show = fig.choice('ca-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), sign = (/** @type {number} */ m, g = f) => PLUS[g].includes(m % 20), rest = () => on.reduce((a, b) => (a * b) % 20, 1);
      function draw() {
        show(); fig.clear(); const box = (/** @type {number} */ i, /** @type {number} */ y) => corners(-134 + 68 * (i % 4), y - 50 * Math.floor(i / 4), 62, 44), mid = (/** @type {Pt[]} */ b) => /** @type {Pt} */ ([(b[0][0] + b[1][0]) / 2, (b[0][1] + b[2][1]) / 2]); P.text([-134, 116], 'prime numbers', START, 0, 0); P.text([-134, -10], 'remainders modulo 20', START, 0, 0);
        Q.forEach((q, i) => { const b = box(i, 62), s = sign(q), has = on.includes(q); P.path(b, { close: 1, fill: has ? wash('yellow', 26) : 'var(--inset)', stroke: paint(has ? 'yellow' : 'line'), 'stroke-width': has ? 2.5 : 1.2 }); P.text(mid(b), String(q), THICK, -10, 5); P.text(mid(b), s ? '+' : '−', { ...thick(s ? 'ok-ink' : 'bad-ink'), 'font-size': 18 }, 15, 6); P.tap('q' + q, `the prime ${q}, sign ${s ? 'plus' : 'minus'}${has ? ', chosen' : ''}`, null, b, () => { on = has ? on.filter((x) => x !== q) : [...on, q].sort((x, y) => x - y); change(); }); });
        R.forEach((r, i) => { const b = box(i, -64), s = sign(r), here = rest() === r; P.path(b, { close: 1, fill: wash(s ? 'green' : 'pink', 18), stroke: paint(here ? 'yellow' : s ? 'green' : 'pink'), 'stroke-width': here ? 4 : 1.2 }); P.text(mid(b), String(r), here ? THICK : {}, 0, 5); });
        const l = lines(fig, 312), n = on.reduce((a, b) => a * b, 1), minus = on.filter((q) => !sign(q)).length; l(48, on.length ? `product: ${n}` : 'no prime chosen: 1', BOLD); l(72, `remainder ${rest()} modulo 20`, bold('yellow')); l(108, `primes with the sign −: ${minus}`); (/** @type {string[]} */ (['i', 'r', 'k'])).forEach((g, i) => l(156 + 24 * i, `${NAME[g]}: ${sign(rest(), g) ? '+1' : '−1'}`, g === f ? bold(sign(rest(), g) ? 'green' : 'pink') : START)); l(252, 'tap the prime numbers');
      }
      const setup = (/** @type {string} */ g, /** @type {number[]} */ v) => () => { f = g; on = v; }, need = (/** @type {string} */ g, /** @type {string} */ s) => f !== g && `choose $${s}$.`, now = () => `the remainder is $${rest()}$.`;
      const goals = fig.goals({
        state: () => [f, on],
        targets: [
          { goal: 'Take $\\mathbb Q(\\sqrt{-5})$. Choose two primes with the sign $-$ whose product has the remainder $1$.', setup: setup('k', [3]), check: () => need('k', '\\mathbb Q(\\sqrt{-5})') || (on.length !== 2 ? 'choose exactly two primes.' : on.some((q) => sign(q)) ? 'one of them has the sign $+$.' : rest() === 1 || now()), hint: 'Multiply the last digits.', why: '$13\\cdot17=221=11\\cdot20+1$. The signs are multiplied too: $(-1)(-1)=+1$, and this is the sign of the remainder $1$.' },
          { goal: 'Make a product with the sign $+1$ for all three fields, but not with the remainder $1$.', setup: setup('i', [7]), check: () => (rest() === 1 ? 'the remainder is $1$.' : ['i', 'r', 'k'].every((g) => sign(rest(), g)) || 'one of the three signs is $-1$.'), hint: 'Which remainder is green for each field?', why: 'It is the remainder $9$, for example $29$ or $3\\cdot23$. Since $9=3^2$, every homomorphism to $\\{\\pm1\\}$ sends it to $+1$. The three fields do not see the difference between $1$ and $9$. The field $\\mathbb Q(\\zeta_{20})$ does.' },
          { goal: 'Make a product with the remainder $1$ and the sign $-1$ for one of the fields.', setup: setup('r', [3]), impossible: true, check: () => (rest() !== 1 ? now() : 'the remainder is $1$, and all signs are $+1$.'), why: 'The sign of a product depends only on its remainder modulo $20$. This is the statement of the reciprocity law for these three fields.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Ray classes of the Gaussian integers.
  ray: {
    height: 320, last: 272,
    desc: 'The Gaussian integers a + bi with a and b between −4 and 4. Points of the same colour generate ideals in the same ray class. Small grey points are not prime to m. The yellow point is z, and yellow rings mark the other generators iz, −z and −iz of the same ideal.',
    draw(fig) {
      const M = /** @type {Record<string, { m: Pt, g: Pt, h: number }>} */ ({ a: { m: [2, 1], g: [1, 0], h: 1 }, b: { m: [3, 0], g: [1, 1], h: 2 }, c: { m: [3, 2], g: [1, 1], h: 3 }, d: { m: [5, 0], g: [1, 1], h: 4 } }), P = fig.plane(152, 140, 28, 142 / 28, 126 / 28); let k = 'b', z = /** @type {Pt} */ ([2, 1]); const change = () => { goals.update(); draw(); }, show = fig.choice('cr-m', () => k, (/** @type {string} */ v) => { k = v; change(); }), cls = (/** @type {Pt} */ w) => ray(w, M[k].m, M[k].g), COL = ['green', 'pink', 'blue', 'violet'], norm = () => z[0] ** 2 + z[1] ** 2, one = () => four(z).find((w) => residue(w, M[k].m) === residue([1, 0], M[k].m));
      function draw() {
        show(); fig.clear(); for (const a of range(-4, 4)) for (const b of range(-4, 4)) if (a || b) { const c = cls([a, b]); if (c < 0) P.dot([a, b], 2.5, paint('mute')); else P.dot([a, b], 6.5, paint(COL[c])); }
        for (const w of four(z).slice(1)) P.ring(w, 11 / 28, { stroke: paint('yellow'), 'stroke-width': 2.5 }); P.ring(z, 12 / 28, { stroke: paint('yellow'), 'stroke-width': 3.5 });
        P.drag('z', 'the number z', z, { step: 1, r: 8, color: paint('yellow'), ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 4.01 && Math.abs(w[1]) < 4.01 && Math.hypot(...w) > 0.5, say: (/** @type {Pt} */ w) => `z = ${gauss(w)}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312), c = cls(z), h = M[k].h, u = one(); l(48, `m = ${gauss(M[k].m)}: ${h} ray class${h === 1 ? '' : 'es'}`, BOLD); l(96, `z = ${gauss(z)}, norm ${norm()}`, bold('yellow')); l(120, c < 0 ? 'not prime to m' : c === 0 ? 'the trivial class' : 'not the trivial class', bold(c < 0 ? 'mute' : COL[c])); if (u) { l(168, 'generator with the remainder 1:'); l(192, gauss(u), bold('green')); } else if (c > 0) { l(168, 'no generator of (z) has'); l(192, 'the remainder 1 modulo m'); } l(240, 'drag the yellow point');
      }
      const setup = (/** @type {string} */ v, /** @type {Pt} */ w) => () => { k = v; z = w; }, need = (/** @type {string} */ v, /** @type {string} */ s) => k !== v && `choose $m=${s}$.`, now = () => (cls(z) < 0 ? '$z$ is not prime to $m$.' : cls(z) ? 'this is not the trivial class.' : 'this is the trivial class.');
      const goals = fig.goals({
        state: () => [k, z],
        targets: [
          { goal: 'Take $m=3$. Find a number $z$ whose norm is a prime number and whose class is trivial.', setup: setup('b', [2, 1]), check: () => need('b', '3') || (!PRIMES.includes(norm()) ? `the norm $${norm()}$ is not a prime number.` : cls(z) === 0 || now()), hint: 'One of $z$, $iz$, $-z$, $-iz$ must have the remainder $1$ modulo $3$.', why: 'For $z=3+2i$ the generator $-iz=2-3i$ has the remainder $2$, and $iz=-2+3i$ has the remainder $1$. So the prime ideal $(3+2i)$ splits completely in the quadratic extension of $\\mathbb Q(i)$ that belongs to $m=3$, as we see below.' },
          { goal: 'Take $m=3+2i$. Find a number in the trivial class whose norm is larger than $1$.', setup: setup('c', [1, 1]), check: () => need('c', '3+2i') || (norm() === 1 ? 'the norm is $1$.' : cls(z) === 0 || now()), hint: 'Look for the green points.', why: 'There are three classes, because modulo $3+2i$ there are $12$ remainders that are prime to $m$, and the four units $\\pm1,\\pm i$ give the same ideal.' },
          { goal: 'Take $m=2+i$. Find a number that is prime to $m$ and not in the trivial class.', setup: setup('a', [1, 1]), impossible: true, check: () => need('a', '2+i') || now(), why: 'Modulo $2+i$ there are only four remainders that are prime to $m$, and the units $1,i,-1,-i$ represent all of them. So each ideal has a generator with the remainder $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Subgroups of the units modulo n and their fields.
  field: {
    height: 300, last: 250,
    desc: 'The numbers modulo n that are prime to n, on a circle. Green ones belong to the subgroup U that is generated by the chosen numbers. Chosen numbers have a yellow ring. Beside the circle stands the field that belongs to U.',
    draw(fig) {
      const NAME = /** @type {Record<string, string>} */ ({ '5:1,4': 'ℚ(√5)', '7:1,6': 'ℚ(cos 2π/7)', '7:1,2,4': 'ℚ(√−7)', '8:1,7': 'ℚ(√2)', '8:1,5': 'ℚ(i)', '8:1,3': 'ℚ(√−2)', '12:1,11': 'ℚ(√3)', '12:1,5': 'ℚ(i)', '12:1,7': 'ℚ(√−3)' });
      const P = fig.plane(152, 140, 1, 142, 126, true); let n = 12, on = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, show = fig.choice('ce-n', () => String(n), (/** @type {string} */ v) => { n = +v; on = []; change(); }), U = () => generated(n, on), deg = () => phi(n) / U().length, real = () => U().includes(n - 1), name = () => (U().length === 1 ? `ℚ(ζ_{${n}})` : deg() === 1 ? 'ℚ' : NAME[`${n}:${U().join()}`]);
      function draw() {
        show(); fig.clear(); const all = units(n), H = U(); P.ring([0, 0], 92, { stroke: paint('line'), 'stroke-width': 1.2 });
        all.forEach((a, i) => { const z = seat(i, all.length, 92), g = H.includes(a); P.dot(z, 19, g ? wash('green', 30) : 'var(--inset)', { stroke: paint(g ? 'green' : 'mute'), 'stroke-width': g ? 3 : 1.5 }); if (on.includes(a)) P.ring(z, 25, { stroke: paint('yellow'), 'stroke-width': 3 }); P.text(z, String(a), THICK, 0, 5); if (a > 1) P.tap('a' + a, `the number ${a}${on.includes(a) ? ', chosen' : g ? ', in U' : ''}`, null, corners(z[0] - 24, z[1] - 24, 48, 48), () => { on = on.includes(a) ? on.filter((x) => x !== a) : [...on, a]; change(); }); });
        const l = lines(fig, 312); l(48, `n = ${n}, U has ${H.length} element${H.length === 1 ? '' : 's'}`, bold('green')); l(96, `field: ${name()}`, bold('blue')); l(120, `degree ${all.length}/${H.length} = ${deg()}`); l(144, real() ? 'all its numbers are real' : 'it has numbers that are not real'); l(192, 'p splits completely if p ≡'); l(216, `${H.join(', ')} modulo ${n}`, bold('green'));
      }
      const setup = (/** @type {number} */ m) => () => { n = m; on = []; }, need = (/** @type {number} */ m) => n !== m && `choose $n=${m}$.`;
      const goals = fig.goals({
        state: () => [n, on],
        targets: [
          { goal: 'Take $n=12$. Find the field of degree $2$ whose numbers are all real.', setup: setup(12), check: () => need(12) || (deg() !== 2 ? `the degree is $${deg()}$.` : real() || 'this field has numbers that are not real.'), hint: 'Complex conjugation is $\\zeta\\mapsto\\zeta^{-1}$. It must lie in $U$.', why: 'Complex conjugation belongs to $-1\\equiv11$. The field of $U=\\{1,11\\}$ is $\\mathbb Q(\\sqrt3)$. So $3$ is a square modulo $p$ exactly if $p\\equiv\\pm1$ modulo $12$, for primes $p\\gt3$.' },
          { goal: 'Take $n=7$. Find a field of degree $3$.', setup: setup(7), check: () => need(7) || deg() === 3 || `the degree is $${deg()}$.`, hint: 'The subgroup must have two elements.', why: 'The only element of order $2$ is $6\\equiv-1$. The field is generated by $\\zeta_7+\\zeta_7^{-1}=2\\cos\\frac{2\\pi}7$. The primes $13$ and $29$ split completely in it.' },
          { goal: 'Take $n=7$. Find a field of degree $4$.', setup: setup(7), impossible: true, check: () => need(7) || `the degree is $${deg()}$.`, why: 'The degree is the index of $U$ in a group with $6$ elements. So it divides $6$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Conductors of Dirichlet characters.
  conductor: {
    height: 300, last: 250,
    desc: 'One box for each character modulo n, with its conductor. Boxes with the conductor n are violet, the box of the trivial character is grey, all others are blue.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'cc-n', 5, () => change()); let k = 'all'; const change = () => { goals.update(); draw(); }, show = fig.choice('cc-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = () => S.v, V = () => conductors(n(), k === 'even');
      function draw() {
        show(); S.show(num(n())); fig.clear(); const v = V(), rows = Math.ceil(v.length / 4);
        v.forEach((d, i) => { const w = Math.min(4, v.length - 4 * Math.floor(i / 4)), x = 66 * ((i % 4) - (w - 1) / 2), y = 66 * ((rows - 1) / 2 - Math.floor(i / 4)), c = d === 1 ? 'mute' : d === n() ? 'violet' : 'blue'; P.path(corners(x - 28, y - 28, 56, 56), { close: 1, fill: wash(c, 20), stroke: paint(c), 'stroke-width': 2 }); P.text([x, y], String(d), { ...THICK, 'font-size': 18 }, 0, 6); });
        const l = lines(fig, 312), F = factors(v), N = v.reduce((a, b) => a * b, 1); l(48, `${v.length} character${v.length === 1 ? '' : 's'} modulo ${n()}`, BOLD); l(72, `the degree is ${v.length}`); l(120, 'product of the conductors:'); l(144, F.length ? F.map(([p, e]) => (e > 1 ? `${p}^{${e}}` : p)).join(' · ') : '1', bold('violet')); if (N < 1e7 && (F.length > 1 || (F.length && F[0][1] > 1))) l(168, `= ${N}`, bold('violet')); l(216, k === 'even' ? 'only χ with χ(−1) = 1' : 'all characters');
      }
      const setup = () => { S.v = 5; k = 'all'; }, N = () => V().reduce((a, b) => a * b, 1);
      const goals = fig.goals({
        state: () => [S.v, k],
        targets: [
          { goal: 'Make the product $49$.', setup, check: () => N() === 49 || `the product is $${N().toLocaleString('en').replace(/,/g, '\\,')}$.`, hint: 'We need two characters with the conductor $7$.', why: 'The three even characters modulo $7$ have the conductors $1,7,7$. Their field is the cubic field $\\mathbb Q(\\cos\\frac{2\\pi}7)$, and its discriminant is $49$.' },
          { goal: 'Show all characters. Find a number $n$ that is not the conductor of any of them.', setup, check: () => (k !== 'all' ? 'show all characters.' : !V().includes(n()) || `there is a box with the conductor $${n()}$.`), hint: 'Try even numbers.', why: 'This happens for $n=6,10,14$. If $m$ is odd, the numbers prime to $2m$ and the numbers prime to $m$ form the same group. So $\\mathbb Q(\\zeta_{2m})=\\mathbb Q(\\zeta_m)$.' },
          { goal: 'Find two characters with the conductor $1$.', setup, impossible: true, check: () => `only one box has the conductor $1$.`, why: 'A character with the conductor $1$ has the value $1$ for all numbers. So it is the trivial one. In the language of fields: every other subfield of $\\mathbb Q(\\zeta_n)$ has a discriminant that is not $\\pm1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
