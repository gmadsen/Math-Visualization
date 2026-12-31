// ABOUTME: The figures of the Galois theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/galois-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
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

const cell = (/** @type {any} */ P, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ s, /** @type {string | null} */ c) => { P.path(corners(x - w / 2, y - h / 2, w, h), { close: 1, stroke: `var(--${c ?? 'line'})`, 'stroke-width': c ? 2 : 1, fill: c ? wash(c, 24) : 'none' }); if (s) P.text([x, y], s, c ? THICK : {}, 0, 5); };
/** An arrow in plane coordinates, with gaps at both ends. @param {any} P @param {Pt} a @param {Pt} b @param {string} c @param {number} gap @param {number} head */
const arrow = (P, a, b, c, gap, head) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], s = /** @type {Pt} */ ([a[0] + u[0] * gap, a[1] + u[1] * gap]), t = /** @type {Pt} */ ([b[0] - u[0] * gap, b[1] - u[1] * gap]), k = { stroke: `var(--${c})`, 'stroke-width': 2.5 }; P.path([s, t], k); P.path([[t[0] - head * (u[0] - u[1] * 0.6), t[1] - head * (u[1] + u[0] * 0.6)], t, [t[0] - head * (u[0] + u[1] * 0.6), t[1] - head * (u[1] - u[0] * 0.6)]], k); };

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };
/** The four roots of (x² − 2)(x² − 3), and the relations between them over Q. */
export const ROOTS4 = [Math.SQRT2, -Math.SQRT2, Math.sqrt(3), -Math.sqrt(3)];
export const RELATIONS = [['a+b=0', (/** @type {number[]} */ r) => r[0] + r[1]], ['c+d=0', (/** @type {number[]} */ r) => r[2] + r[3]], ['a^2=2', (/** @type {number[]} */ r) => r[0] ** 2 - 2], ['c^2=3', (/** @type {number[]} */ r) => r[2] ** 2 - 3]];
/** Which relations stay true if each root is replaced by its image. @param {number[]} p */
export const kept = (p) => RELATIONS.map(([, f]) => Math.abs(/** @type {any} */ (f)(p.map((i) => ROOTS4[i]))) < 1e-9);
/** The automorphism of the splitting field of xⁿ − 2 with α ↦ ζᵏα and ζ ↦ ζ or 1/ζ, as a permutation of the roots ζʲα. @param {number} n @param {number} k @param {boolean} flip */
export const auto = (n, k, flip) => Array.from({ length: n }, (_, j) => (k + (flip ? n - j : j)) % n);
/** The order of a permutation. @param {number[]} p */
export function order(p) { let q = p, n = 1; while (q.some((x, i) => x !== i)) { q = q.map((x) => p[x]); n++; } return n; }
/** Polynomials with their roots; `inside` are the roots that lie in the field Q(first root). */
export const FIELDS = {
  sqrt: { name: 'x^2 − 2', roots: [[Math.SQRT2, 0], [-Math.SQRT2, 0]], inside: [0, 1] },
  cube: { name: 'x^3 − 2', roots: [0, 1, 2].map((k) => /** @type {Pt} */ ([2 ** (1 / 3) * Math.cos((2 * Math.PI * k) / 3), 2 ** (1 / 3) * Math.sin((2 * Math.PI * k) / 3)])), inside: [0] },
  cos: { name: 'x^3 − 3x + 1', roots: [1, 2, 4].map((k) => /** @type {Pt} */ ([2 * Math.cos((2 * Math.PI * k) / 9), 0])), inside: [0, 1, 2] },
  fourth: { name: 'x^4 − 2', roots: [0, 1, 2, 3].map((k) => /** @type {Pt} */ ([2 ** 0.25 * Math.cos((Math.PI * k) / 2), 2 ** 0.25 * Math.sin((Math.PI * k) / 2)])), inside: [0, 2] },
  zeta: { name: 'x^4 + x^3 + x^2 + x + 1', roots: [1, 2, 3, 4].map((k) => /** @type {Pt} */ ([Math.cos((2 * Math.PI * k) / 5), Math.sin((2 * Math.PI * k) / 5)])), inside: [0, 1, 2, 3] },
};
/** The conjugates of (√2 + √3) + c(√2 − √3) for a whole number c, without repetition. @param {number} c */
export function conjugates(c) { const a = (1 + c) * Math.SQRT2, b = (1 - c) * Math.sqrt(3), out = /** @type {number[]} */ ([]); for (const x of [a + b, a - b, b - a, -a - b]) if (!out.some((y) => Math.abs(x - y) < 1e-9)) out.push(x); return out; }
/** The automorphisms of Q(√2, √3): the signs of 1, √2, √3, √6. */
export const SIGNS = { e: [1, 1, 1, 1], s: [1, -1, 1, -1], t: [1, 1, -1, -1], st: [1, -1, -1, 1] };
/** The group generated by some of them. @param {string[]} chosen */
export function generated(chosen) { const g = new Set(['e', ...chosen]); if (g.size > 2) for (const k of Object.keys(SIGNS)) g.add(k); return Object.keys(SIGNS).filter((k) => g.has(k)); }
/** The basis elements that all of them fix. @param {string[]} group */
export const fixed = (group) => [0, 1, 2, 3].filter((i) => group.every((k) => SIGNS[/** @type {'e'} */ (k)][i] === 1));
/** The orders of the derived series, until it stops. */
export const SERIES = { S3: [6, 3, 1], D4: [8, 2, 1], A4: [12, 4, 1], S4: [24, 12, 4, 1], A5: [60, 60], S5: [120, 60, 60] };
const TITLES = { S3: 'S_3', D4: 'D_4', A4: 'A_4', S4: 'S_4', A5: 'A_5', S5: 'S_5' };
/** The sizes of the conjugacy classes, the identity first. */
export const CLASSES = { A4: [1, 3, 4, 4], S4: [1, 3, 6, 6, 8], A5: [1, 12, 12, 15, 20] };
export const quintic = (/** @type {number} */ x, /** @type {number} */ a) => x ** 5 - a * x + 2;
/** The real roots of x⁵ − ax + 2, by bisection. @param {number} a */
export function realRoots(a) { const out = []; for (let i = -400; i < 400; i++) { let l = i / 100 + 0.005, r = l + 0.01; if (quintic(l, a) * quintic(r, a) < 0) { for (let k = 0; k < 50; k++) { const m = (l + r) / 2; if (quintic(l, a) * quintic(m, a) <= 0) r = m; else l = m; } out.push(l); } } return out; }
/** The number of k from 1 to n without a common divisor with n. @param {number} n */
export function phi(n) { let k = 0; for (let i = 1; i <= n; i++) if (gcd(i, n) === 1) k++; return k; }
export const powerOfTwo = (/** @type {number} */ n) => (n & (n - 1)) === 0;
/** n as a product of prime powers. @param {number} n */
export function factored(n) { const out = []; for (let p = 2; n > 1; p++) { let k = 0; while (n % p === 0) { n /= p; k++; } if (k) out.push(k > 1 ? `${p}^${k}` : `${p}`); } return out.join(' · '); }

export const FIGURES = {
  // Permutations of four roots and the relations between them.
  permute: {
    height: 290,
    desc: 'The roots a = √2, b = −√2, c = √3, d = −√3 with their images under a permutation, and four equations between the roots that stay true or become false.',
    draw(fig) {
      const P = fig.plane(290, 125, 1, 250, 118, true); let p = [0, 1, 2, 3], sel = -1; const N = 'abcd', change = () => { goals.update(); draw(); }, k = () => kept(p), good = () => k().every(Boolean), same = () => p.every((x, i) => x === i); fig.press('pe-r', () => { p = [0, 1, 2, 3]; sel = -1; change(); });
      function draw() {
        fig.clear(); panel(P, 250, 118); const V = ['√2', '−√2', '√3', '−√3']; P.text([-190, 78], 'root', TICK, 0, 5); P.text([-190, 36], 'image', TICK, 0, 5);
        for (let i = 0; i < 4; i++) { const x = -110 + 92 * i; P.text([x, 102], N[i], THICK, 0, 5); P.text([x, 78], V[i], {}, 0, 5); P.path([[x, 68], [x, 61]], { stroke: 'var(--mute)', 'stroke-width': 1.5 }); cell(P, x, 36, 78, 40, V[p[i]], sel === i ? 'yellow' : p[i] === i ? null : 'blue'); P.tap('i' + i, `the image of ${N[i]} is ${V[p[i]]}`, sel === i, corners(x - 39, 16, 78, 40), () => { if (sel < 0) sel = i; else { [p[sel], p[i]] = [p[i], p[sel]]; p = p.slice(); sel = -1; } change(); }); }
        k().forEach((t, i) => { cell(P, -180 + 120 * i, -54, 114, 62, '', t ? 'green' : 'pink'); P.text([-180 + 120 * i, -40], /** @type {string} */ (RELATIONS[i][0]), {}, 0, 5); P.text([-180 + 120 * i, -70], t ? 'true' : 'false', THICK, 0, 5); });
        fig.write(290, 274, good() ? 'all four equations are true for the images' : 'some equations become false', { ...THICK, ...mid(good() ? 'green' : 'pink') });
      }
      const setup = () => { p = [0, 1, 2, 3]; sel = -1; }, now = () => (good() ? `all equations stay true, and $${p.filter((x, i) => x === i).length}$ roots stay where they are.` : 'some equations become false.');
      const goals = fig.goals({
        state: () => [p, sel],
        targets: [
          { goal: 'Move all four roots so that all equations stay true.', setup, check: () => (good() && p.every((x, i) => x !== i)) || now(), hint: 'If $a$ goes to $b$, where must $b$ go?', why: 'We exchange $\\sqrt2$ with $-\\sqrt2$ and $\\sqrt3$ with $-\\sqrt3$. The equations cannot tell the difference.' },
          { goal: 'Find a permutation that keeps $a+b=0$ and $c+d=0$, but not $a^2=2$.', setup, check: () => (k()[0] && k()[1] && !k()[2]) || (same() ? 'nothing has moved.' : 'look at the first three equations.'), hint: 'The pair $a,b$ must stay a pair.', why: 'We exchange the two pairs. The sums are still $0$, but the image of $a$ is $\\sqrt3$ or $-\\sqrt3$, and its square is $3$.' },
          { goal: 'Find a permutation that sends $a$ to $\\sqrt3$ and keeps all equations true.', setup, impossible: true, check: () => (p[0] !== 2 ? '$a$ does not go to $\\sqrt3$.' : now()), why: '$a^2=2$ must stay true, and $(\\sqrt3)^2=3$. A root can only go to a root of the same irreducible polynomial.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The automorphisms of the splitting field of xⁿ − 2.
  roots: {
    height: 300,
    desc: 'The roots of xⁿ − 2 in the complex plane, with arrows from each root to its image under an automorphism.',
    draw(fig) {
      const P = fig.plane(145, 145, 82, 1.6), ki = fig.control('ro-k', 0), ko = fig.control('ro-k-v'); let n = 4, flip = false; const k = () => +ki.value % n, change = () => { goals.update(); draw(); }, btn = fig.choice('ro-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), btn2 = fig.choice('ro-f', () => flip, (/** @type {string} */ v) => { flip = v === 'true'; change(); }); ki.addEventListener('input', change); const p = () => auto(n, k(), flip), still = () => p().filter((x, i) => x === i).length;
      function draw() {
        btn(); btn2(); fig.clear(); ki.max = String(n - 1); if (+ki.value > n - 1) ki.value = String(n - 1); ko.textContent = 'k = ' + k(); const at = (/** @type {number} */ j) => /** @type {Pt} */ ([1.19 * Math.cos((2 * Math.PI * j) / n), 1.19 * Math.sin((2 * Math.PI * j) / n)]), q = p(); q.forEach((x, i) => { if (x === i) P.dot(at(i), 13, 'none', { stroke: 'var(--green)', 'stroke-width': 3 }); else if (q[x] !== i || i < x) { arrow(P, at(i), at(x), 'yellow', 0.13, 0.13); if (q[x] === i) arrow(P, at(x), at(i), 'yellow', 0.13, 0.13); } }); for (let j = 0; j < n; j++) P.dot(at(j), 6, 'var(--blue)');
        const l = lines(fig, 310), z = n === 4 ? 'i' : 'ω'; l(44, `the roots of x^${n} − 2`, BOLD); l(80, `α goes to ${k() ? (k() > 1 ? `${z}^${k()}` : z) : ''}α`, ink('yellow')); l(106, `${z} goes to ${flip ? (n === 4 ? '−i' : 'ω^2') : z}`, ink('yellow')); l(146, still() ? `green: ${still()} root${still() > 1 ? 's stay' : ' stays'}` : 'all roots move', bold(still() ? 'green' : 'yellow')); l(176, `order ${order(q)}`, BOLD); l(206, `the group has ${2 * n} elements`);
      }
      const setup = (/** @type {number} */ m) => () => { n = m; flip = false; ki.value = 0; }, other = (/** @type {number} */ m) => n !== m && `this is the polynomial $x^${n}-2$.`, now = () => `${still()} root${still() === 1 ? '' : 's'} ${still() === 1 ? 'stays' : 'stay'}, and the order is $${order(p())}$.`;
      const goals = fig.goals({
        state: () => [n, k(), flip],
        targets: [
          { goal: 'For $x^4-2$, find an automorphism that is not the identity, but fixes a real root.', setup: setup(4), check: () => other(4) || (still() > 0 && still() < 4 && p()[0] === 0) || now(), hint: 'If $\\alpha$ stays, what can still move?', why: '$\\alpha\\mapsto\\alpha$ and $i\\mapsto-i$. This is complex conjugation. It fixes the field $\\mathbb Q(\\alpha)$, and exchanges the two roots that are not real.' },
          { goal: 'For $x^3-2$, find an automorphism of order $3$.', setup: setup(3), check: () => other(3) || order(p()) === 3 || now(), hint: 'It must move all three roots in a circle.', why: '$\\alpha\\mapsto\\omega\\alpha$ and $\\omega\\mapsto\\omega$. The six automorphisms give all six permutations of the roots.' },
          { goal: 'For $x^4-2$, find an automorphism that fixes exactly one root.', setup: setup(4), impossible: true, check: () => other(4) || now(), why: 'The roots are $\\pm\\alpha$ and $\\pm i\\alpha$. If a root stays, then its negative stays too. So only $8$ of the $24$ permutations of the roots come from automorphisms.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One root adjoined: how many automorphisms are there?
  adjoin: {
    height: 300,
    desc: 'The roots of a polynomial in the complex plane. The chosen root α is yellow. Green roots lie in the field Q(α), grey ones do not.',
    draw(fig) {
      const P = fig.plane(145, 145, 62, 2.15); let f = 'sqrt'; const F = () => FIELDS[/** @type {'sqrt'} */ (f)], change = () => { goals.update(); draw(); }, btn = fig.choice('ad-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), n = () => F().roots.length, m = () => F().inside.length;
      function draw() {
        btn(); fig.clear(); F().roots.forEach((r, i) => P.dot(r, i ? 8 : 10, `var(--${i ? (F().inside.includes(i) ? 'green' : 'mute') : 'yellow'})`)); const l = lines(fig, 310); l(44, F().name, BOLD); l(80, `degree of ℚ(α): ${n()}`, bold('yellow')); l(110, `roots in ℚ(α): ${m()}`, bold('green')); l(140, `automorphisms of ℚ(α): ${m()}`, BOLD); l(180, m() === n() ? 'Galois over ℚ' : 'not Galois over ℚ', bold(m() === n() ? 'green' : 'pink'));
      }
      const setup = () => { f = 'sqrt'; }, now = () => `the degree is $${n()}$, and there ${m() === 1 ? 'is' : 'are'} $${m()}$ automorphism${m() === 1 ? '' : 's'}.`;
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Find a field $\\mathbb Q(\\alpha)\\ne\\mathbb Q$ whose only automorphism is the identity.', setup, check: () => m() === 1 || now(), hint: 'The root $\\alpha$ can go only to a root in the same field.', why: '$\\mathbb Q(\\sqrt[3]2)$ consists of real numbers, and the other two roots of $x^3-2$ are not real. So $\\alpha$ must stay.' },
          { goal: 'Find a field of degree $3$ with three automorphisms.', setup, check: () => (n() === 3 && m() === 3) || now(), hint: 'All three roots must be real.', why: 'If $\\alpha$ is a root of $x^3-3x+1$, then $\\alpha^2-2$ is one too. Here $\\alpha=2\\cos40^\\circ$, and $2\\cos80^\\circ=\\alpha^2-2$.' },
          { goal: 'Find a field $\\mathbb Q(\\alpha)$ with more automorphisms than its degree.', setup, impossible: true, check: () => now(), why: 'An automorphism is determined by the image of $\\alpha$, and this is a root of the minimal polynomial. It has only as many roots as its degree.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Conjugates of a linear combination.
  conjugates: {
    height: 210,
    desc: 'A number line with the different images of the number θ under the four automorphisms of Q(√2, √3).',
    draw(fig) {
      const P = fig.plane(290, 80, 1, 250, 70, true), ci = fig.control('co-c', 1), co = fig.control('co-c-v'), c = () => +ci.value, C = () => conjugates(c()), change = () => { goals.update(); draw(); }; ci.addEventListener('input', change);
      const coef = (/** @type {number} */ k, /** @type {string} */ r) => (Math.abs(k) === 1 ? r : Math.abs(k) + r), name = () => { const a = 1 + c(), b = 1 - c(); return !a ? coef(b, '√3') : !b ? coef(a, '√2') : `${a < 0 ? '−' : ''}${coef(a, '√2')} ${b < 0 ? '−' : '+'} ${coef(b, '√3')}`; };
      function draw() {
        fig.clear(); co.textContent = 'c = ' + num(c()); panel(P, 250, 70); P.path([[-235, 0], [235, 0]], { stroke: 'var(--mute)', 'stroke-width': 1.5 }); for (let x = -10; x <= 10; x += 5) { P.path([[21 * x, -5], [21 * x, 5]], { stroke: 'var(--mute)' }); P.text([21 * x, -28], num(x), TICK, 0, 5); } for (const x of C()) P.dot([21 * x, 0], 8, `var(--${C().length === 4 ? 'yellow' : 'pink'})`); fig.write(290, 176, `θ = ${name()}`, { ...THICK, ...mid('yellow') }); fig.write(290, 200, `${C().length} different images, degree ${C().length}`);
      }
      const setup = (/** @type {number} */ v) => () => { ci.value = v; }, now = () => `there are $${C().length}$ different images.`;
      const goals = fig.goals({
        state: () => c(),
        targets: [
          { goal: 'Find a $c$ for which $\\theta$ generates the whole field $\\mathbb Q(\\sqrt2,\\sqrt3)$.', setup: setup(1), check: () => C().length === 4 || now(), hint: 'The whole field has the degree $4$.', why: 'If the four automorphisms give four different images, then only the identity fixes $\\theta$. Then $\\mathbb Q(\\theta)$ is the whole field.' },
          { goal: 'Find a $c$ for which $\\theta$ generates only $\\mathbb Q(\\sqrt3)$.', setup: setup(0), check: () => c() === -1 || now(), hint: 'The part with $\\sqrt2$ must disappear.', why: 'For $c=-1$ we get $\\theta=2\\sqrt3$. Only $c=1$ and $c=-1$ are bad. For all other rational $c$ the four images are different.' },
          { goal: 'Find a $c$ for which $\\theta$ has exactly three different images.', setup: setup(1), impossible: true, check: () => now(), why: 'The number of images is the degree of $\\mathbb Q(\\theta)$, and this divides $4$, the degree of the whole field.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Subgroups and fixed fields of Q(√2, √3).
  pairs: {
    height: 300,
    desc: 'Three automorphisms of Q(√2, √3) that can be chosen, the subgroup they generate, and the basis elements 1, √2, √3, √6 that the subgroup fixes.',
    draw(fig) {
      const P = fig.plane(290, 125, 1, 250, 118, true); /** @type {string[]} */ let on = []; const change = () => { goals.update(); draw(); }, H = () => generated(on), F = () => fixed(H()), B = ['1', '√2', '√3', '√6'], L = { s: ['s', '√2 → −√2', '√3 → √3'], t: ['t', '√2 → √2', '√3 → −√3'], st: ['st', '√2 → −√2', '√3 → −√3'] };
      const name = () => (F().length === 4 ? 'ℚ(√2, √3)' : F().length === 1 ? 'ℚ' : `ℚ(${B[F()[1]]})`);
      function draw() {
        fig.clear(); panel(P, 250, 118); Object.entries(L).forEach(([k, [a, b, c]], i) => { const x = -160 + 160 * i, sel = on.includes(k); cell(P, x, 62, 146, 88, '', sel ? 'yellow' : H().includes(k) ? 'blue' : null); P.text([x, 88], a, THICK, 0, 5); P.text([x, 62], b, {}, 0, 5); P.text([x, 36], c, {}, 0, 5); P.tap(k, `the automorphism ${k}${sel ? ', chosen' : ''}`, sel, corners(x - 73, 18, 146, 88), () => { on = sel ? on.filter((v) => v !== k) : [...on, k]; change(); }); });
        P.text([0, -10], 'fixed elements of the basis:', TICK, 0, 5); B.forEach((b, i) => cell(P, -165 + 110 * i, -65, 96, 56, b, F().includes(i) ? 'green' : null)); fig.write(290, 266, `subgroup {${H().join(', ')}}: ${H().length} element${H().length > 1 ? 's' : ''}`, { ...THICK, ...mid('yellow') }); fig.write(290, 292, `fixed field ${name()}, degree ${F().length} over ℚ`, { ...THICK, ...mid('green') });
      }
      const setup = () => { on = []; }, now = () => `the subgroup has $${H().length}$ element${H().length > 1 ? 's' : ''}, and the fixed field has the degree $${F().length}$.`;
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Find the subgroup with the fixed field $\\mathbb Q(\\sqrt6)$.', setup, check: () => (F().length === 2 && F()[1] === 3) || now(), hint: '$\\sqrt6=\\sqrt2\\cdot\\sqrt3$. When does the product stay the same?', why: '$st$ changes both signs, so it fixes the product. It fixes neither $\\sqrt2$ nor $\\sqrt3$.' },
          { goal: 'Find a subgroup whose fixed field is $\\mathbb Q$.', setup, check: () => F().length === 1 || now(), hint: 'No square root may survive.', why: 'We need all four automorphisms. The larger the subgroup, the smaller the field.' },
          { goal: 'Find a subgroup whose fixed field has the degree $3$ over $\\mathbb Q$.', setup, impossible: true, check: () => now(), why: 'The degree of the fixed field is $4$ divided by the order of the subgroup. Also from the fields we see it: the degree must divide $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Derived series.
  series: {
    height: 300,
    desc: 'A bar for each group in the derived series. The length of a bar shows how many elements are left.',
    draw(fig) {
      const P = fig.plane(290, 125, 1, 250, 118, true), si = fig.control('se-k', 0), so = fig.control('se-k-v'); let g = 'S3'; const S = () => SERIES[/** @type {'S3'} */ (g)], k = () => +si.value, at = (/** @type {number} */ i) => S()[Math.min(i, S().length - 1)], change = () => { goals.update(); draw(); }, btn = fig.choice('se-g', () => g, (/** @type {string} */ v) => { g = v; change(); }); si.addEventListener('input', change);
      function draw() {
        btn(); fig.clear(); so.textContent = 'steps: ' + k(); panel(P, 250, 118); const N = TITLES[/** @type {'S3'} */ (g)]; for (let i = 0; i <= k(); i++) { const y = 90 - 45 * i, w = 12 + (300 * Math.log(at(i))) / Math.log(120), one = at(i) === 1, stuck = i > 0 && at(i) === at(i - 1) && !one; P.text([-205, y], ['start', 'step 1', 'step 2', 'step 3', 'step 4'][i], TICK, 0, 5); P.path(corners(-160, y - 14, w, 28), { close: 1, stroke: `var(--${one ? 'green' : stuck ? 'pink' : 'blue'})`, 'stroke-width': 2, fill: wash(one ? 'green' : stuck ? 'pink' : 'blue', 28) }); P.text([-160 + w + 32, y], String(at(i)), THICK, 0, 5); }
        const end = at(k()) === 1, stop = k() > 0 && at(k()) === at(k() - 1) && !end; fig.write(290, 266, `${N}: ${at(k())} element${at(k()) > 1 ? 's' : ''} left`, THICK); fig.write(290, 292, end ? 'the group is solvable' : stop ? 'no further progress: not solvable' : 'take one more step', { ...THICK, ...mid(end ? 'green' : stop ? 'pink' : 'mute') });
      }
      const setup = (/** @type {string} */ v) => () => { g = v; si.value = 0; }, now = () => `after $${k()}$ step${k() === 1 ? '' : 's'} there ${at(k()) === 1 ? 'is' : 'are'} $${at(k())}$ element${at(k()) === 1 ? '' : 's'} left.`;
      const goals = fig.goals({
        state: () => [g, k()],
        targets: [
          { goal: 'Find a group that needs exactly three steps to reach $1$ element. Show all three steps.', setup: setup('S3'), check: () => (k() === 3 && at(3) === 1 && at(2) > 1) || now(), hint: 'It is the group of the general equation of degree $4$.', why: '$S_4\\supset A_4\\supset V\\supset1$ with the orders $24,12,4,1$. $V$ consists of the identity and the three products of two exchanges: $(1\\,2)(3\\,4)$, $(1\\,3)(2\\,4)$ and $(1\\,4)(2\\,3)$. The quotients have the orders $2,3,4$ and are abelian.' },
          { goal: 'Find a group in which a step changes nothing.', setup: setup('S3'), check: () => (k() > 0 && at(k()) > 1 && at(k()) === at(k() - 1)) || now(), hint: 'Look at five letters.', why: 'Every element of $A_5$ is a product of commutators. So $A_5$ is its own commutator subgroup, and all later steps give $A_5$ again.' },
          { goal: 'Take enough steps in $S_5$ to reach $1$ element.', setup: setup('S5'), impossible: true, check: () => (g !== 'S5' ? 'this is another group.' : now()), why: 'The first step gives $A_5$, and from there on nothing changes. $S_5$ is not solvable.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Unions of conjugacy classes.
  classes: {
    height: 260,
    desc: 'The conjugacy classes of a group as boxes with their sizes. The chosen classes are yellow, and their sizes are added.',
    draw(fig) {
      const P = fig.plane(290, 85, 1, 250, 78, true); let g = 'A4', on = [true, false, false, false, false]; const C = () => CLASSES[/** @type {'A4'} */ (g)], N = () => C().reduce((a, b) => a + b), sum = () => C().reduce((a, c, i) => a + (on[i] ? c : 0), 0), start = () => { on = [true, false, false, false, false]; }, change = () => { goals.update(); draw(); }, btn = fig.choice('cl-g', () => g, (/** @type {string} */ v) => { g = v; start(); change(); });
      const inner = () => sum() > 1 && sum() < N() && N() % sum() === 0;
      function draw() {
        btn(); fig.clear(); panel(P, 250, 78); C().forEach((c, i) => { const x = (i - (C().length - 1) / 2) * 94; cell(P, x, 0, 84, 100, '', on[i] ? 'yellow' : null); P.text([x, i ? 0 : 14], String(c), THICK, 0, 5); if (!i) P.text([x, -16], 'e', {}, 0, 5); P.tap('c' + i, `the class with ${c} element${c > 1 ? 's' : ''}`, on[i], corners(x - 42, -50, 84, 100), () => { if (!i) return; on = on.map((v, j) => (j === i ? !v : v)); change(); }); });
        const s = sum(); fig.write(290, 202, `${C().filter((_, i) => on[i]).join(' + ')} = ${s}`, { ...THICK, ...mid('yellow') }); fig.write(290, 230, N() % s === 0 ? `${s} divides ${N()}` : `${s} does not divide ${N()}`, mid(N() % s === 0 ? 'green' : 'pink'));
      }
      const setup = (/** @type {string} */ v) => () => { g = v; start(); }, other = (/** @type {string} */ v) => g !== v && 'this is another group.', now = () => `the sum is $${sum()}$, and the group has $${N()}$ elements.`;
      const goals = fig.goals({
        state: () => [g, on],
        targets: [
          { goal: 'In $A_4$, find classes that together with the identity could form a normal subgroup, not $1$ and not the whole group.', setup: setup('A4'), check: () => other('A4') || inner() || now(), hint: 'The sum must divide $12$.', why: '$1+3=4$. This is really a subgroup, $V$: the identity and the three products of two exchanges, such as $(1\\,2)(3\\,4)$.' },
          { goal: 'In $S_4$, find classes whose sum is half of the group.', setup: setup('S4'), check: () => other('S4') || sum() === 12 || now(), hint: 'You need $11$ more elements.', why: '$1+3+8=12$. This is the subgroup $A_4$ of the even permutations.' },
          { goal: 'In $A_5$, find classes that together with the identity could form a normal subgroup, not $1$ and not the whole group.', setup: setup('A5'), impossible: true, check: () => other('A5') || now(), why: 'No sum of $1$ and some of $12,12,15,20$ divides $60$, except $1$ and $60$. So $A_5$ has no other normal subgroup. It is a simple group.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The real roots of a quintic.
  quintic: {
    height: 300,
    desc: 'The graph of x⁵ − ax + 2 with its real roots.',
    draw(fig) {
      const K = chart(fig, 145, 130, 256, 230, [-2.9, 2.2], [-14, 18]), ai = fig.control('qu-a', 0), ao = fig.control('qu-a-v'), a = () => 2 * +ai.value, R = () => realRoots(a()), change = () => { goals.update(); draw(); }; ai.addEventListener('input', change);
      function draw() {
        fig.clear(); ao.textContent = 'a = ' + a(); K.frame([-2, -1, 1, 2], [-10, 0, 10]); for (const x of [-2, -1, 0, 1, 2]) K.text([x, -14], num(x), TICK, 0, 17); const pts = Array.from({ length: 221 }, (_, i) => /** @type {Pt} */ ([(i - 110) / 50, quintic((i - 110) / 50, a())])).filter(([, y]) => y >= -14 && y <= 18); K.line(pts, { stroke: 'var(--blue)', 'stroke-width': 3 }); for (const x of R()) K.dot([x, 0], 7, 'var(--yellow)');
        const l = lines(fig, 320); l(44, `y = x^5 ${a() ? `− ${a()}x ` : ''}+ 2`, bold('blue')); l(84, `real roots: ${R().length}`, bold('yellow')); l(110, `other roots: ${5 - R().length}`); l(150, R().length === 3 ? 'the group is S_5' : 'this test says nothing', bold(R().length === 3 ? 'pink' : 'mute'));
      }
      const setup = () => { ai.value = 0; }, now = () => `there ${R().length === 1 ? 'is' : 'are'} $${R().length}$ real root${R().length === 1 ? '' : 's'}.`;
      const goals = fig.goals({
        state: () => a(),
        targets: [
          { goal: 'Find an $a$ for which the polynomial has exactly three real roots.', setup, check: () => R().length === 3 || now(), hint: 'The valley of the graph must go below the axis.', why: 'The other two roots are complex conjugates, and conjugation exchanges them. For a polynomial of prime degree that is irreducible, this is enough for the group $S_5$.' },
          { goal: 'Find an $a$ for which there is a root larger than $1.5$.', setup, check: () => R().some((x) => x > 1.5) || now(), hint: 'Make $a$ larger.', why: 'We can compute this root as precisely as we like. Solving “by radicals” is another question: it asks for a formula.' },
          { goal: 'Find an $a$ for which all five roots are real.', setup, impossible: true, check: () => now(), why: 'Between two real roots the derivative is $0$. But $5x^4-a$ has at most two real zeros, so there are at most three real roots.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The construction of a square root.
  height: {
    height: 290,
    desc: 'A half circle over a segment of length a + b. The vertical line at the point between a and b has the length h, the square root of ab.',
    draw(fig) {
      const ai = fig.control('he-a', 3), ao = fig.control('he-a-v'), bi = fig.control('he-b', 1), bo = fig.control('he-b-v'), a = () => +ai.value, b = () => +bi.value, change = () => { goals.update(); draw(); }; for (const el of [ai, bi]) el.addEventListener('input', change); const P = fig.plane(290, 130, 25, 10, 4.8, true);
      function draw() {
        fig.clear(); ao.textContent = 'a = ' + a(); bo.textContent = 'b = ' + b(); panel(P, 10, 4.8); const r = (a() + b()) / 2, h = Math.sqrt(a() * b()), y0 = -4, x0 = a() - r, T = [/** @type {Pt} */ ([-r, y0]), /** @type {Pt} */ ([x0, y0 + h]), /** @type {Pt} */ ([r, y0])];
        P.path(Array.from({ length: 61 }, (_, i) => /** @type {Pt} */ ([r * Math.cos((Math.PI * i) / 60), y0 + r * Math.sin((Math.PI * i) / 60)])), { stroke: 'var(--mute)', 'stroke-width': 2 }); P.path(T, { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); P.path([[-r, y0], [x0, y0]], { stroke: 'var(--blue)', 'stroke-width': 4 }); P.path([[x0, y0], [r, y0]], { stroke: 'var(--green)', 'stroke-width': 4 }); P.path([[x0, y0], [x0, y0 + h]], { stroke: 'var(--yellow)', 'stroke-width': 4 }); P.dot(T[1], 6, 'var(--yellow)');
        fig.write(290, 270, `h^2 = ab = ${a() * b()}, so h ${Number.isInteger(h) ? `= ${h}` : `= √${a() * b()} ≈ ${num(h, 2)}`}`, { ...THICK, ...mid('yellow') });
      }
      const setup = () => { ai.value = 3; bi.value = 1; }, now = () => `$h^2=${a() * b()}$, and the radius is $${num((a() + b()) / 2, 1)}$.`;
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Construct a segment of the length $\\sqrt5$.', setup, check: () => a() * b() === 5 || now(), hint: 'We need $ab=5$.', why: 'With $b=1$ we get the square root of every length $a$ that we already have.' },
          { goal: 'Construct $h=4$ with $a\\ne b$.', setup, check: () => (a() * b() === 16 && a() !== b()) || (a() * b() === 16 ? 'here $a=b$.' : now()), hint: 'We need $ab=16$.', why: '$2\\cdot8=16$. The two small triangles are similar, so $\\frac ah=\\frac hb$.' },
          { goal: 'Choose $a$ and $b$ so that $h$ is larger than the radius of the half circle.', setup, impossible: true, check: () => now(), why: 'No point of the half circle is higher than the radius. So $\\sqrt{ab}\\le\\frac{a+b}2$ for all lengths $a$ and $b$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Regular polygons.
  ngon: {
    height: 300,
    desc: 'A regular polygon with n sides in a circle, with φ(n) and its prime factors.',
    draw(fig) {
      const P = fig.plane(145, 145, 120, 1.12, 1.12, true), ni = fig.control('ng-n', 6), no = fig.control('ng-n-v'), n = () => +ni.value, ok = () => powerOfTwo(phi(n())), change = () => { goals.update(); draw(); }; ni.addEventListener('input', change);
      function draw() {
        fig.clear(); no.textContent = 'n = ' + n(); panel(P, 1.12, 1.12); const at = (/** @type {number} */ k) => /** @type {Pt} */ ([Math.cos((2 * Math.PI * k) / n()), Math.sin((2 * Math.PI * k) / n())]), c = ok() ? 'green' : 'pink'; P.path(Array.from({ length: 73 }, (_, k) => /** @type {Pt} */ ([Math.cos((Math.PI * k) / 36), Math.sin((Math.PI * k) / 36)])), { stroke: 'var(--mute)' }); P.path(Array.from({ length: n() }, (_, k) => at(k)), { close: 1, stroke: `var(--${c})`, 'stroke-width': 2.5, fill: wash(c, 14) }); for (let k = 0; k < n(); k++) P.dot(at(k), 3.5, `var(--${gcd(k, n()) === 1 ? 'yellow' : 'mute'})`);
        const l = lines(fig, 310); l(44, `n = ${n()} = ${factored(n())}`, BOLD); l(80, `yellow: φ(n) = ${phi(n())} corners`, ink('yellow')); l(106, `φ(n) = ${phi(n()) > 1 ? factored(phi(n())) : 1}`); l(146, ok() ? 'a power of 2:' : 'not a power of 2:', bold(c)); l(172, ok() ? 'can be constructed' : 'cannot be constructed', bold(c));
      }
      const setup = () => { ni.value = 6; }, now = () => `$n=${n()}$ ${ok() ? 'can' : 'cannot'} be constructed.`;
      const goals = fig.goals({
        state: () => n(),
        targets: [
          { goal: 'Find an odd $n\\gt5$ for which the polygon can be constructed.', setup, check: () => (n() % 2 === 0 ? 'this $n$ is even.' : n() <= 5 ? 'this $n$ is too small.' : ok() || now()), hint: 'All prime factors must be $3$, $5$ or $17$, and each may occur only once.', why: 'Up to $60$ these are $15$, $17$ and $51$. Gauss found the polygon with $17$ sides when he was $18$ years old.' },
          { goal: 'Find an $n$ whose prime factors are only $2$ and $5$, but the polygon cannot be constructed.', setup, check: () => (!/^(2(\^\d)?( · )?)?(5(\^\d)?)?$/.test(factored(n())) ? 'this $n$ has another prime factor.' : !ok() || now()), hint: 'Use a prime factor twice.', why: 'For example $\\varphi(25)=20=2^2\\cdot5$. The factor $5$ may occur only once.' },
          { goal: 'Find a multiple of $7$ for which the polygon can be constructed.', setup, impossible: true, check: () => (n() % 7 ? '$n$ is not a multiple of $7$.' : now()), why: 'If $7$ divides $n$, then $\\varphi(7)=6$ divides $\\varphi(n)$. So $\\varphi(n)$ is not a power of $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
