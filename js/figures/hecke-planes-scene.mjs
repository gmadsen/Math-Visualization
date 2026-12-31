// ABOUTME: The figures of the page on Hecke operators: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/hecke-planes.mjs for the live figures.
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
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); }, mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** The sum of the k-th powers of the divisors of n. @param {number} k @param {number} n */
export function sigma(k, n) { let s = 0; for (let d = 1; d <= n; d++) if (n % d === 0) s += d ** k; return s; }
/** @param {number[]} a @param {number[]} b */
const times = (a, b) => a.map((_, n) => { let s = 0; for (let i = 0; i <= n; i++) s += a[i] * b[n - i]; return s; });
const E4 = range(0, 10, 10).map((n) => (n ? 240 * sigma(3, n) : 1));
/** Ramanujan's function for 0 ≤ n ≤ 10. */
export const TAU = [0, 1, -24, 252, -1472, 4830, -6048, -16744, 84480, -113643, -115920];
/** The coefficients a₀ … a₁₀ of three modular forms and their weights. @type {Record<string, { k: number, a: number[] }>} */
export const FORMS = { delta: { k: 12, a: TAU }, eis: { k: 4, a: E4 }, cube: { k: 12, a: times(E4, times(E4, E4)) } };
/** The coefficient cₙ of T_p f for a list of known coefficients of weight k; null if the list is too short. @param {number[]} a @param {number} k @param {number} p @param {number} n */
export const hecke = (a, k, p, n) => (p * n >= a.length ? null : a[p * n] + (n % p ? 0 : p ** (k - 1) * a[n / p]));
/** The coefficient cᵣ of T_m f for any m and r ≥ 1; a[i] is a_{i+1}. @param {number[]} a @param {number} k @param {number} m */
export const apply = (a, k, m) => Array.from({ length: Math.floor(a.length / m) }, (_, i) => { const r = i + 1, g = gcd(r, m); let s = 0; for (let d = 1; d <= g; d++) if (g % d === 0) s += d ** (k - 1) * a[(m * r) / (d * d) - 1]; return s; });
/** a₂a₃ − a₆ for (1 − t)·G + t·Δ, where G has the coefficients σ₁₁(n). @param {number} t */
export const defect = (t) => { const a = (/** @type {number} */ n) => (1 - t) * sigma(11, n) + t * TAU[n]; return a(2) * a(3) - a(6); };
/** The sublattices of index p of ℤτ + ℤ that contain v = x + yτ: numbers b, and p for the one with pτ. @param {number} p @param {Pt} v */
export const sublattices = (p, [x, y]) => range(0, p, p).filter((b) => mod(b === p ? y : x - b * y, p) === 0);
/** A point of the upper half-plane moved into the fundamental domain. @param {Pt} z @returns {Pt} */
export function reduce([x, y]) { for (let i = 0; i < 60; i++) { x -= Math.floor(x + 0.5 + 1e-9); const n = x * x + y * y; if (n > 1 - 1e-9) { if (n < 1 + 1e-9 && x > 1e-9) x = -x; break; } x = -x / n; y /= n; } return [Math.abs(x) < 1e-9 ? 0 : x, y]; }
/** The p + 1 points of T_p. @param {number} p @param {Pt} z @returns {Pt[]} */
export const points = (p, [x, y]) => [[p * x, p * y], ...range(0, p - 1, p - 1).map((b) => /** @type {Pt} */ ([(x + b) / p, y / p]))];
/** Three matrices of SL₂(ℤ). @type {Record<string, (z: Pt) => Pt>} */
export const MOVES = { one: (z) => z, shift: ([x, y]) => [x + 1, y], turn: ([x, y]) => { const n = x * x + y * y; return [-x / n || 0, y / n]; } };
const same = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
/** The points of a list without repetition. @param {Pt[]} Z @returns {Pt[]} */
export const distinct = (Z) => Z.filter((z, i) => Z.findIndex((w) => same(w, z)) === i);
/** From the basis (ω₁, ω₂) to a sublattice of index 2: (2ω₁, ω₂) for i = 2, else (ω₁ + iω₂, 2ω₂). @param {[Pt, Pt]} B @param {number} i @returns {[Pt, Pt]} */
export const down = ([u, v], i) => (i === 2 ? [[2 * u[0], 2 * u[1]], v] : [[u[0] + i * v[0], u[1] + i * v[1]], [2 * v[0], 2 * v[1]]]);
/** Does the lattice with this basis contain the point? @param {[Pt, Pt]} B @param {Pt} z */
export const holds = ([u, v], z) => { const d = u[0] * v[1] - u[1] * v[0]; return mod(z[0] * v[1] - z[1] * v[0], d) === 0 && mod(u[0] * z[1] - u[1] * z[0], d) === 0; };
const FIRST = /** @type {[Pt, Pt]} */ ([[0, 1], [1, 0]]), BOX = range(0, 3, 3).flatMap((x) => range(0, 3, 3).map((y) => /** @type {Pt} */ ([x, y])));
/** The number of chains with two steps that lead to the same lattice as (i, j). @param {number} i @param {number} j */
export const chains = (i, j) => { const name = (/** @type {[Pt, Pt]} */ B) => BOX.filter((z) => holds(B, z)).join(' '), end = name(down(down(FIRST, i), j)); let n = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) n += +(name(down(down(FIRST, a), b)) === end); return n; };
/** T_p on x·E₄³ + y·c·Δ, where E₄³ = E₁₂ + c·Δ. @param {number} p @param {Pt} z @returns {Pt} */
export const twelve = (p, [x, y]) => { const e = 1 + p ** 11, d = TAU[p]; return [e * x, -e * x + d * (x + y)]; };
const parallel = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.abs(a[0] * b[1] - a[1] * b[0]) < 1e-9;
/** aₙ of weight 2 from a₂, a₃ and a₅, for n without other prime factors. @param {number[]} A @param {number} n */
export function built([a2, a3, a5], n) { let r = 1; for (const [p, a] of [[2, a2], [3, a3], [5, a5]]) { let u = 0, v = 1; while (n % p === 0) { [u, v] = [v, a * v - p * u]; n /= p; } r *= v; } return r; }
/** The map with the eigenvalue 2 on the horizontal line and −1 on the line at the angle phi. @param {number} phi @param {Pt} z @returns {Pt} */
export const skew = (phi, [x, y]) => { const c = phi === 90 ? 0 : 1 / Math.tan((phi * PI) / 180); return [2 * x - 3 * c * y, -y]; };
const dot = (/** @type {Pt} */ a, /** @type {Pt} */ b) => a[0] * b[0] + a[1] * b[1];
/** Primes p with τ(p). */
export const PRIMES = [[2, -24], [3, 252], [5, 4830], [7, -16744], [11, 534612], [13, -577738], [17, -6905934], [19, 10661420], [23, 18643272], [29, 128406630], [31, -52843168], [37, -182213314], [41, 308120442], [43, -17125708], [47, 2687348496]];
/** The angle θ with τ(p) = 2p^{11/2} cos θ. @param {number} i */
export const angle = (i) => Math.acos(PRIMES[i][1] / (2 * PRIMES[i][0] ** 5.5));
/** τ(p^r) divided by p^{11r/2}. @param {number} i @param {number} r */
export const share = (i, r) => Math.sin((r + 1) * angle(i)) / Math.sin(angle(i));
/** A number in front of a name. @param {number} x */
const times1 = (x) => (Math.abs(x) === 1 ? (x < 0 ? '−' : '') : `${num(x)}·`);
/** A number with spaces between groups of three digits. @param {number} x */
const big = (x) => (x < 0 ? '−' : '') + String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+$)/g, ' ');

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Mixtures of two forms of weight 12.
  mix: {
    height: 270, last: 226,
    desc: 'The difference a₂a₃ − a₆ for the form (1 − t)G + tΔ, as a function of t. The yellow point belongs to the chosen t.',
    draw(fig) {
      const P = fig.plane(152, 130, 1, 142, 118, true), T = slider(fig, 'mi-t', 2, () => change()), X = (/** @type {number} */ t) => -36 + 72 * t, Y = (/** @type {number} */ v) => 80 * v - 64; const change = () => { goals.update(); draw(); }, t = () => T.v / 4, a = (/** @type {number} */ n) => (1 - t()) * sigma(11, n) + t() * TAU[n], q = (/** @type {number} */ s) => defect(s) / 366705408;
      function draw() {
        T.show(num(t())); fig.clear(); P.path([[-126, Y(0)], [126, Y(0)]], { stroke: paint('mute') }); P.path([[X(0), -112], [X(0), 112]], { stroke: paint('line') }); for (const n of [-1, 1, 2]) P.text([X(n), Y(0)], num(n), { ...mid('mute'), class: 'halo' }, 0, 20); P.text([X(0), Y(0)], '0', { ...mid('mute'), class: 'halo' }, -11, 20); P.text([126, Y(0)], 't', THICK, -4, -10); P.path(range(-1, 2, 80).map((s) => [X(s), Y(q(s))]), { stroke: paint('blue'), 'stroke-width': 3 }); P.dot([X(t()), Y(q(t()))], 8, paint('yellow'));
        const l = lines(fig, 312), d = defect(t()); l(40, t() === 1 ? 'f = Δ' : !t() ? 'f = G' : `f = ${times1(1 - t())}G ${t() < 0 ? '−' : '+'} ${times1(Math.abs(t()))}Δ`, BOLD); l(76, `a₂ = ${num(a(2))}`); l(100, `a₃ = ${num(a(3))}`); l(124, `a₂ · a₃ = ${big(a(2) * a(3))}`); l(148, `a₆ = ${big(a(6))}`); l(184, `difference: ${big(d)}`, bold(d ? 'pink' : 'green')); l(208, d ? 'the rule is false' : 'the rule is true', bold(d ? 'pink' : 'green'));
      }
      const setup = () => { T.v = 2; };
      const goals = fig.goals({
        state: () => T.v,
        targets: [
          { goal: 'Make the rule $a_2a_3=a_6$ true for a form that is a cusp form.', setup, check: () => (defect(t()) ? 'the rule is false.' : t() === 1 || 'the form has the constant term of $G$.'), hint: 'A cusp form has the constant term $0$.', why: 'For $t=1$ the form is $\\Delta$, and $-24\\cdot252=-6048$.' },
          { goal: 'Make the rule true for a form that is not a cusp form.', setup, check: () => (defect(t()) ? 'the rule is false.' : t() === 0 || 'this is the cusp form $\\Delta$.'), hint: 'Which form has no part of $\\Delta$?', why: 'For $t=0$ we get $a_n=\\sigma_{11}(n)$. The divisors of $6$ are the products of a divisor of $2$ and a divisor of $3$. So $\\sigma_{11}(2)\\,\\sigma_{11}(3)=\\sigma_{11}(6)$.' },
          { goal: 'Make the rule true for a form that contains both $G$ and $\\Delta$.', setup, impossible: true, check: () => (!t() || t() === 1 ? 'this form has only one part.' : 'the rule is false.'), why: 'The difference is $-t(1-t)\\cdot2073\\cdot176896$. The last two factors are the differences of the numbers $a_2$ and $a_3$ of the two forms. So only $t=0$ and $t=1$ give $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sublattices of index p.
  sub: {
    height: 270, last: 214,
    desc: 'The points x + yτ with whole numbers x and y; 1 points to the right and τ points up. The blue points form the sublattice of index p that contains the yellow point.',
    draw(fig) {
      const P = fig.plane(152, 130, 27, 4.5), M = 4; let p = 3, v = /** @type {Pt} */ ([1, 1]); const change = () => { goals.update(); draw(); }, show = fig.choice('su-p', () => String(p), (/** @type {string} */ s) => { p = +s; change(); }), S = () => sublattices(p, v), name = (/** @type {number} */ b) => (b === p ? 'Λ_{∞}' : `Λ_{${b}}`), zero = () => !v[0] && !v[1];
      function draw() {
        show(); fig.clear(); const s = S(), one = s.length === 1; for (let x = -M; x <= M; x++) for (let y = -M; y <= M; y++) { const on = one ? sublattices(p, [x, y]).includes(s[0]) : mod(x, p) === 0 && mod(y, p) === 0; P.dot([x, y], on ? 6 : 3, paint(on ? 'blue' : 'mute')); }
        P.drag('v', 'the point v', v, { step: 1, r: 10, ok: (/** @type {Pt} */ [x, y]) => Math.abs(x) <= M && Math.abs(y) <= M, say: () => `x = ${v[0]}, y = ${v[1]}` }, (/** @type {Pt} */ w) => { v = w; change(); });
        const l = lines(fig, 312), [x, y] = v, im = `${Math.abs(y) === 1 ? '' : Math.abs(y)}τ`; l(40, `v = ${zero() ? '0' : !y ? num(x) : !x ? (y < 0 ? '−' : '') + im : `${num(x)} ${y < 0 ? '−' : '+'} ${im}`}`, bold('yellow')); if (one) { l(88, `v lies in ${name(s[0])}`, bold('blue')); l(112, 'and in no other sublattice'); l(136, `of index ${p}`); l(172, s[0] === p ? `Λ_{∞} = ℤ·${p}τ + ℤ` : `${name(s[0])} = ℤ(τ${s[0] ? ` + ${s[0]}` : ''}) + ℤ·${p}`); } else { l(88, `v lies in all ${p + 1} sublattices`, bold('blue')); l(112, `of index ${p}`); l(148, `blue: the lattice ${p}Λ`); l(172, 'that they have in common'); } l(208, `number of sublattices: ${p + 1}`, BOLD);
      }
      const setup = () => { p = 3; v = [1, 1]; };
      const goals = fig.goals({
        state: () => [p, v],
        targets: [
          { goal: 'Take $p=5$. Find a point of $\\Lambda_2$ with $y=2$.', setup, check: () => (p !== 5 ? 'choose $p=5$.' : v[1] !== 2 ? 'the point needs $y=2$.' : S()[0] === 2 || `it lies in $\\Lambda_{${S()[0]}}$.`), hint: '$\\Lambda_2$ contains $\\tau+2$ and $5$. So it contains $2(\\tau+2)$.', why: 'The point $x+y\\tau$ lies in $\\Lambda_b$ exactly if $x-by$ is divisible by $p$. Here $x-4$ must be divisible by $5$. So $x=4$ or $x=-1$.' },
          { goal: 'Find a point $v\\ne0$ that lies in all sublattices of index $p$.', setup, check: () => (zero() ? '$0$ is not allowed.' : S().length > 1 || 'it lies in only one of them.'), hint: 'Both $x$ and $y$ must be divisible by the same number.', why: 'The points of $p\\Lambda$ lie in every sublattice $\\Lambda\'$ of index $p$. For the group $\\Lambda/\\Lambda\'$ has $p$ elements, so $pv$ is $0$ in it.' },
          { goal: 'Find a point that lies in exactly two sublattices of index $p$.', setup, impossible: true, check: () => (S().length > 1 ? `it lies in all $${p + 1}$.` : 'it lies in only one.'), why: 'Let $v$ not be in $p\\Lambda$. A sublattice of index $p$ contains $p\\Lambda$, and it contains $\\mathbb Zv$. But $\\mathbb Zv+p\\Lambda$ already has the index $p$. So it is the only one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The p + 1 points in the upper half-plane.
  points: {
    height: 300, last: 250,
    desc: 'The upper half-plane with the set F, which has a yellow frame. Yellow: the point γτ. Small pink points: the p + 1 points that T_p uses. Violet: the same points, moved into F.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 45, at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([U * x, -108 + U * y]); let p = 2, k = 'one', z = /** @type {Pt} */ ([-0.25, 1.25]); const change = () => { goals.update(); draw(); }, a = fig.choice('po-p', () => String(p), (/** @type {string} */ s) => { p = +s; change(); }), b = fig.choice('po-g', () => k, (/** @type {string} */ s) => { k = s; change(); });
      const w = () => MOVES[k](z), reds = (/** @type {Pt} */ q) => points(p, q).map(reduce), self = () => reds(z).some((q) => same(q, reduce(z))), kept = () => { const A = distinct(reds(z)), B = distinct(reds(w())); return A.length === B.length && A.every((q) => B.some((r) => same(q, r))); };
      function draw() {
        a(); b(); fig.clear(); const arc = range(PI / 3, (2 * PI) / 3, 24).map((t) => at([Math.cos(t), Math.sin(t)])), top = 226 / U; P.path([at([0.5, top]), ...arc, at([-0.5, top])], { stroke: paint('yellow'), 'stroke-width': 2, fill: wash('yellow', 12) }); P.path([[-138, -108], [138, -108]], { stroke: paint('mute'), 'stroke-width': 1.5 }); for (const x of [-1, 0, 1]) P.text(at([x, 0]), num(x), mid('mute'), 0, 15); P.text(at([0.5, top]), 'F', { ...THICK, ...mid('yellow') }, 14, 12);
        const q = w(); for (const r of points(p, q)) if (Math.abs(r[0]) < 2.9 && r[1] < 5) P.dot(at(r), 4, paint('pink')); for (const r of distinct(reds(q))) P.dot(at(r), 7, paint('violet')); if (k !== 'one') P.dot(at(q), 9, paint('yellow'));
        else P.drag('z', 'the point τ', at(z), { step: U / 4, r: 9, ok: (/** @type {Pt} */ d) => Math.abs(d[0]) <= U + 1 && d[1] >= -108 + U / 2 - 1 && d[1] <= -108 + 1.5 * U + 1, say: () => `x = ${num(z[0])}, y = ${num(z[1])}` }, (/** @type {Pt} */ d) => { z = [Math.round((4 * d[0]) / U) / 4 || 0, Math.round((4 * (d[1] + 108)) / U) / 4]; change(); });
        const l = lines(fig, 312), sign = `${num(q[0])} + ${num(q[1])}i`; l(40, `${k === 'one' ? 'τ' : k === 'shift' ? 'τ + 1' : '−1/τ'} = ${sign}`, bold('yellow')); l(76, `pink: ${p === 2 ? '2z, z/2, (z + 1)/2' : '3z, z/3, (z + 1)/3, (z + 2)/3'}`, bold('pink')); l(100, `for z = ${sign}`, bold('pink')); l(136, 'violet: moved into F', bold('violet')); l(160, `different violet points: ${distinct(reds(q)).length}`, bold('violet')); l(196, k === 'one' ? 'now choose another matrix' : kept() ? 'same violet points as for τ' : 'other violet points', BOLD); l(232, self() ? 'τ belongs to one of them' : 'τ belongs to none of them');
      }
      const setup = () => { p = 2; k = 'one'; z = [-0.25, 1.25]; };
      const goals = fig.goals({
        state: () => [p, k, z],
        targets: [
          { goal: 'Take $p=2$. Find a $\\tau$ that belongs to one of its own violet points.', setup, check: () => (p !== 2 ? 'choose $p=2$.' : self() || 'none of the three points can be moved to $\\tau$.'), hint: 'Try a point that has a special place in $F$.', why: 'For $\\tau=i$ the lattice $\\mathbb Zi+\\mathbb Z$ has a sublattice of index $2$ of the same shape: multiply it by $1+i$. The point is $\\frac{i+1}2$, and $-1/\\frac{i+1}2=-1+i$.' },
          { goal: 'Take $p=3$. Find a $\\tau$ with at most two different violet points.', setup, check: () => (p !== 3 ? 'choose $p=3$.' : distinct(reds(z)).length <= 2 || `there are $${distinct(reds(z)).length}$.`), hint: 'Again a point with a special place helps.', why: 'For $\\tau=i$ multiplication by $i$ maps the lattice to itself. It permutes the four sublattices of index $3$ in pairs, and the two in a pair have the same shape.' },
          { goal: 'Choose a matrix $\\gamma$ and $\\tau$ such that $\\gamma\\tau$ has other violet points than $\\tau$.', setup, impossible: true, check: () => (k === 'one' ? 'choose another matrix.' : kept() ? 'they are the same.' : true), why: '$\\tau$ and $\\gamma\\tau$ belong to the same lattice, up to a factor. So they have the same sublattices, up to this factor, and these give the violet points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The rule for the coefficients.
  coef: {
    height: 330,
    desc: 'The upper row stands for the known coefficients a₀ to a₁₀ of a modular form, the lower row for the coefficients c₀ to c₁₀ of its image under T_p. Lines lead to the chosen coefficient from those that it uses.',
    draw(fig) {
      const P = fig.plane(290, 95, 1, 270, 84, true); let f = 'eis', p = 2, n = 2; const change = () => { goals.update(); draw(); }, a = fig.choice('co-f', () => f, (/** @type {string} */ s) => { f = s; change(); }), b = fig.choice('co-p', () => String(p), (/** @type {string} */ s) => { p = +s; change(); }), F = () => FORMS[f], c = (/** @type {number} */ i) => hecke(F().a, F().k, p, i), X = (/** @type {number} */ i) => -240 + 48 * i, ratio = (/** @type {number} */ i) => { const v = c(i), w = F().a[i]; return v === null || !w ? null : v / w; }, two = () => n > 0 && n % p === 0 && c(n) !== null;
      function draw() {
        a(); b(); fig.clear(); const k = F().k, A = F().a, v = c(n), from = [...(p * n <= 10 ? [p * n] : []), ...(n && n % p === 0 ? [n / p] : [])];
        for (const i of new Set(from)) P.path([[X(i), 30], [X(n), -30]], { stroke: paint(i === p * n ? 'blue' : 'green'), 'stroke-width': 3 });
        for (let i = 0; i <= 10; i++) for (const y of [48, -48]) { const up = y > 0, on = up ? from.includes(i) : i === n, box = corners(X(i) - 20, y - 18, 40, 36), known = up || c(i) !== null, col = on ? (up ? (i === p * n ? 'blue' : 'green') : 'yellow') : known ? 'mute' : 'line'; P.path(box, { close: 1, stroke: paint(col), 'stroke-width': on ? 3 : 1.5, fill: 'var(--inset)' }); P.text([X(i), y], known ? String(i) : '?', { ...THICK, ...mid(on ? col : 'ink') }, 0, 5); if (!up) P.tap('c' + i, `coefficient number ${i} of the image`, null, box, () => { n = i; change(); }); }
        const u = n / p, whole = n % p === 0; fig.write(290, 212, `c_{${n}} = a_{${p * n}}${whole ? ` + ${p}^{${k - 1}} · a_{${u}}` : ''}`, THICK); fig.write(290, 240, p * n > 10 ? `a_{${p * n}} is not in the list` : `a_{${p * n}} = ${big(A[p * n])}`, thick('blue')); if (whole) fig.write(290, 264, `${p}^{${k - 1}} · a_{${u}} = ${big(p ** (k - 1) * A[u])}`, thick('green')); fig.write(290, 292, v === null ? 'so this coefficient is unknown' : `c_{${n}} = ${big(v)}`, thick('yellow')); const r = ratio(n); fig.write(290, 318, r === null ? (v === null ? '' : `a_{${n}} = 0`) : `c_{${n}} : a_{${n}} = ${Number.isInteger(r) ? big(r) : num(r, 1)}`, THICK);
      }
      const setup = () => { f = 'eis'; p = 2; n = 2; };
      const goals = fig.goals({
        state: () => [f, p, n],
        targets: [
          { goal: 'Take $p=2$. Find another known coefficient $c_n$ with $n\\ge1$ that uses two different coefficients of $f$.', setup, check: () => (p !== 2 ? 'choose $p=2$.' : n === 2 ? 'this is the first one. Find another.' : two() || (c(n) === null ? 'it is not known.' : 'it uses only one.')), hint: 'The number $n$ must be divisible by $p$.', why: 'For $p=2$ the number $n$ must be even, and $2n\\le10$. So only $n=2$ and $n=4$ are left.' },
          { goal: 'Find a form and a prime for which the quotients $c_0:a_0$ and $c_1:a_1$ are different. Show $c_1$.', setup, check: () => (n !== 1 ? 'choose $c_1$.' : ratio(0) === null ? 'for this form $a_0=0$.' : ratio(0) !== ratio(1) || 'they are equal.'), hint: 'One of the three forms is a mixture of the other kinds.', why: 'For $E_4^3$ the first quotient is $1+p^{11}$, and the second one is $a_p:a_1$, which is much smaller. For the other two forms all quotients are equal, if $a_n\\ne0$. We come back to this in section 5.' },
          { goal: 'Find a known coefficient $c_n$ with $n\\gt5$.', setup, impossible: true, check: () => (n <= 5 ? 'choose $n\\gt5$.' : 'it is unknown.'), why: 'It needs $a_{pn}$, and $pn\\ge2n\\gt10$. An operator $T_p$ makes a list of known coefficients shorter by the factor $p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two operators, one after the other.
  order: {
    height: 330,
    desc: 'Four rows. First the numbers a₁ to a₁₂, which you can change; then the list after the first operator, after both operators, and after the single operator whose number is the product.',
    draw(fig) {
      const P = fig.plane(290, 130, 1, 270, 118, true); let a = [1, 0, 2, 0, 1, 0, 0, 2, 0, 0, 0, 1], w = '23'; const start = [...a], change = () => { goals.update(); draw(); }, b = fig.choice('or-w', () => w, (/** @type {string} */ s) => { w = s; change(); }), m = () => +w[0], n = () => +w[1], both = () => apply(apply(a, 2, m()), 2, n()), once = () => apply(a, 2, m() * n()), equal = () => both().join() === once().join();
      function draw() {
        b(); fig.clear(); const rows = [a, apply(a, 2, m()), both(), once()], cols = ['yellow', 'mute', 'blue', 'violet'];
        rows.forEach((r, j) => { const y = 84 - 58 * j; for (let i = 0; i < 12; i++) { const known = i < r.length, l = -262 + 44 * i, box = corners(l, y - 18, 38, 36); P.path(box, { close: 1, stroke: paint(known ? cols[j] : 'line'), 'stroke-width': known ? 2.5 : 1, fill: 'var(--inset)' }); P.text([l + 19, y], known ? String(r[i]) : '?', { ...THICK, ...mid(known ? 'ink' : 'mute') }, 0, 5); if (!j) P.tap('a' + (i + 1), `number ${i + 1} of the list, now ${a[i]}`, null, box, () => { a[i] = (a[i] + 1) % 3; change(); }); } });
        fig.write(290, 274, `yellow: f, then T_{${m()}}f`, thick('yellow')); fig.write(290, 298, `blue: T_{${n()}}(T_{${m()}}f), violet: T_{${m() * n()}}f`, thick('blue')); fig.write(290, 322, equal() ? 'the last two rows agree' : `blue − violet: ${both().map((x, i) => x - once()[i]).join(', ')}`, thick(equal() ? 'green' : 'pink'));
      }
      const setup = () => { a = [...start]; w = '23'; };
      const goals = fig.goals({
        state: () => [w, a],
        targets: [
          { goal: 'Make the last two rows different.', setup, check: () => !equal() || 'they agree.', hint: 'Use the same operator twice.', why: 'We have $T_2T_2f=T_4f+2f$ in weight $2$. So the difference of the two rows is twice the beginning of the first row.' },
          { goal: 'Use $T_2$ twice. Make the last two rows equal, but not all numbers in the first row $0$.', setup, check: () => (w !== '22' ? 'use $T_2$ twice.' : !a.some((x) => x) ? 'all numbers are $0$.' : equal() || 'they are different.'), hint: 'The difference is $2a_1,2a_2,2a_3$.', why: 'With $a_1=a_2=a_3=0$ the known parts of the two rows agree. For a longer list we would see a difference again: the first $a_n\\ne0$ makes it.' },
          { goal: 'Use $T_2$ and $T_3$, in any order. Make the last two rows different.', setup, impossible: true, check: () => (w === '22' ? 'use $T_2$ and $T_3$.' : equal() ? 'they agree.' : true), why: 'Both rows have the same coefficients: $a_{6n}$, and $2a_{3n/2}$ if $2$ divides $n$, and $3a_{2n/3}$ if $3$ divides $n$, and $6a_{n/6}$ if $6$ divides $n$. This formula does not change if we exchange $2$ and $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Chains of sublattices of index 2.
  chains: {
    height: 270, last: 214,
    desc: 'The grey points form the lattice Λ, the points with a blue ring the sublattice Λ′ of index 2, and the yellow points the sublattice Λ″ of Λ′ with index 2.',
    draw(fig) {
      const P = fig.plane(152, 130, 27, 4.5); let i = 0, j = 0; const change = () => { goals.update(); draw(); }, a = fig.choice('ch-a', () => String(i), (/** @type {string} */ s) => { i = +s; change(); }), b = fig.choice('ch-b', () => String(j), (/** @type {string} */ s) => { j = +s; change(); }), end = () => down(down(FIRST, i), j), n = () => chains(i, j);
      function draw() {
        a(); b(); fig.clear(); const B = down(FIRST, i), C = end(); for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const z = /** @type {Pt} */ ([x, y]); if (holds(B, z)) P.path(range(0, 2 * PI, 24).map((t) => [x + 0.33 * Math.cos(t), y + 0.33 * Math.sin(t)]), { stroke: paint('blue'), 'stroke-width': 2 }); P.dot(z, holds(C, z) ? 6 : 3, paint(holds(C, z) ? 'yellow' : 'mute')); }
        const l = lines(fig, 312), twoL = n() > 1; l(40, 'Λ: all points'); l(64, 'Λ′: blue rings, index 2', bold('blue')); l(88, 'Λ″: yellow, index 4 in Λ', bold('yellow')); l(136, `chains that lead to this Λ″: ${n()}`, BOLD); l(172, twoL ? 'Λ″ = 2Λ' : 'Λ″ is not 2Λ', bold(twoL ? 'green' : 'pink')); l(208, `1 in Λ″: ${holds(C, [1, 0]) ? 'yes' : 'no'}, τ in Λ″: ${holds(C, [0, 1]) ? 'yes' : 'no'}`);
      }
      const setup = () => { i = 0; j = 0; };
      const goals = fig.goals({
        state: () => [i, j],
        targets: [
          { goal: 'Arrive at $2\\Lambda$, the points with two even coordinates.', setup, check: () => n() > 1 || 'the yellow points are not $2\\Lambda$.', hint: 'The three choices for the second step give three lattices. Try them all.', why: 'Every $\\Lambda\'$ contains $2\\Lambda$, with the index $2$. So $2\\Lambda$ is one of the three sublattices of each $\\Lambda\'$, and three chains lead to it.' },
          { goal: 'Arrive at a lattice $\\Lambda\'\'$ that contains the point $1$, the first point to the right of $0$.', setup, check: () => holds(end(), [1, 0]) || 'it does not contain $1$.', hint: 'Already $\\Lambda\'$ must contain it.', why: 'Then $\\Lambda\'\'=\\mathbb Z\\cdot4\\tau+\\mathbb Z$. Only one chain leads to it, through $\\mathbb Z\\cdot2\\tau+\\mathbb Z$.' },
          { goal: 'Find a lattice $\\Lambda\'\'$ to which exactly two chains lead.', setup, impossible: true, check: () => `the number of chains is $${n()}$.`, why: 'If two different lattices $\\Lambda\'$ contain $\\Lambda\'\'$, then $\\Lambda\'\'$ lies in their intersection $2\\Lambda$. Both have the index $4$, so $\\Lambda\'\'=2\\Lambda$, and then there are three chains.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Eigenvectors in weight 12.
  space: {
    height: 270, last: 226,
    desc: 'The plane of all forms xE₄³ + yΔ₀. The yellow arrow is the chosen form f, the blue arrow shows the direction of its image under T_p, but not the length.',
    draw(fig) {
      const P = fig.plane(152, 130, 46, 2.6), Q = [2, 3, 5]; let p = 2, z = /** @type {Pt} */ ([1, 0.5]); const change = () => { goals.update(); draw(); }, show = fig.choice('sp-p', () => String(p), (/** @type {string} */ s) => { p = +s; change(); }), zero = () => !z[0] && !z[1], good = (/** @type {number} */ q) => !zero() && parallel(z, twelve(q, z));
      function draw() {
        show(); fig.clear(); P.text([2.2, 0], 'E₄³', { ...THICK, class: 'halo' }, 4, 13); P.text([0, 2.25], 'Δ₀', { ...THICK, class: 'halo' }, -16, 5);
        if (!zero()) { const w = twelve(p, z), r = Math.hypot(...w), len = 1.6, u = /** @type {Pt} */ ([(len * w[0]) / r, (len * w[1]) / r]); P.path([[0, 0], u], { stroke: paint('blue'), 'stroke-width': 6 }); arrow(P, u, [u[0] * 0.2, u[1] * 0.2], paint('blue')); P.path([[0, 0], z], { stroke: paint('yellow'), 'stroke-width': 3 }); }
        P.drag('z', 'the form f', z, { step: 0.5, r: 9, ok: (/** @type {Pt} */ [x, y]) => Math.abs(x) <= 1.5 && Math.abs(y) <= 1.5, say: () => `x = ${num(z[0])}, y = ${num(z[1])}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312), ok = good(p); l(40, zero() ? 'f = 0' : !z[1] ? `f = ${times1(z[0])}E₄³` : !z[0] ? `f = ${times1(z[1])}Δ₀` : `f = ${times1(z[0])}E₄³ ${z[1] < 0 ? '−' : '+'} ${times1(Math.abs(z[1]))}Δ₀`, bold('yellow')); l(64, `constant term: ${num(z[0])}`); l(100, `blue: the direction of T_{${p}}f`, bold('blue')); if (zero()) l(136, 'f = 0 has no direction', BOLD); else { l(136, ok ? 'the same line as f' : 'another line than f', bold(ok ? 'green' : 'pink')); if (ok) l(160, `T_{${p}}f = ${big(z[0] ? 1 + p ** 11 : TAU[p])} · f`, bold('green')); l(196, Q.filter(good).length ? `f is an eigenvector of T_{2}, T_{3}, T_{5}` : 'f is no eigenvector of T_{2}, T_{3}, T_{5}'); }
      }
      const setup = () => { p = 2; z = [1, 0.5]; };
      const goals = fig.goals({
        state: () => [p, z],
        targets: [
          { goal: 'Find a cusp form $f\\ne0$ whose image lies on the same line.', setup, check: () => (zero() ? 'take $f\\ne0$.' : z[0] ? 'a cusp form has the constant term $0$.' : good(p) || 'the image has another direction.'), hint: '$E_4^3$ has the constant term $1$, and $\\Delta_0$ has the constant term $0$.', why: 'The multiples of $\\Delta$ are all cusp forms of weight $12$. $T_p$ sends cusp forms to cusp forms, so $T_p\\Delta$ is a multiple of $\\Delta$.' },
          { goal: 'Find a form with a constant term different from $0$ whose image lies on the same line.', setup, check: () => (!z[0] ? 'the constant term is $0$.' : good(p) || 'the image has another direction.'), hint: 'The blue arrow nearly always points to the same line. Put $f$ there.', why: 'This is the line of $E_{12}=E_4^3-\\Delta_0$. The number is $1+p^{11}$, which is much larger than $|\\tau(p)|$. So the part in this direction wins in most images.' },
          { goal: 'Find a form $f$ that is an eigenvector of $T_2$, but not of $T_3$.', setup, impossible: true, check: () => (!good(2) ? 'it is no eigenvector of $T_2$.' : good(3) ? 'it is an eigenvector of $T_3$ too.' : true), why: '$T_2$ and $T_3$ commute. If $T_2f=\\lambda f$, then $T_2(T_3f)=T_3(T_2f)=\\lambda\\,T_3f$. So $T_3f$ lies in the same eigenspace of $T_2$, and here this is only the line of $f$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // All coefficients from those at primes.
  table: {
    height: 290,
    desc: 'The coefficients with the numbers 1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15 and 16 of a normalized eigenform of weight 2. Yellow: the three that you choose. All others follow.',
    draw(fig) {
      const P = fig.plane(290, 118, 1, 270, 106, true), N = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16], A = [2, 3, 5].map((p, i) => slider(fig, 'ta-' + p, [1, 1, 0][i], () => change())), change = () => { goals.update(); draw(); }, v = () => A.map((s) => s.v), a = (/** @type {number} */ n) => built(v(), n);
      function draw() {
        A.forEach((s) => s.show(num(s.v))); fig.clear(); N.forEach((n, i) => { const x = -262 + 90 * (i % 6), y = i < 6 ? 6 : -98, own = [2, 3, 5].includes(n); P.path(corners(x, y, 76, 84), { close: 1, stroke: paint(own ? 'yellow' : n === 1 ? 'mute' : 'blue'), 'stroke-width': 2.5, fill: 'var(--inset)' }); P.text([x + 38, y + 62], 'a' + String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]), mid('mute'), 0, 5); P.text([x + 38, y + 26], num(a(n)), { ...THICK, ...mid(own ? 'yellow' : 'ink'), 'font-size': 18 }, 0, 6); });
        fig.write(290, 252, 'a_{4} = a_{2}² − 2, a_{8} = a_{2}a_{4} − 2a_{2}', THICK); fig.write(290, 278, 'a_{9} = a_{3}² − 3, a_{12} = a_{3}a_{4}', THICK);
      }
      const setup = () => { A[0].v = 1; A[1].v = 1; A[2].v = 0; };
      const goals = fig.goals({
        state: v,
        targets: [
          { goal: 'Make $a_8=3$.', setup, check: () => a(8) === 3 || `$a_8=${a(8)}$.`, hint: 'Only $a_2$ matters: $a_8=a_2^3-4a_2$.', why: 'For $a_2=-1$ we get $a_4=-1$ and $a_8=(-1)(-1)-2(-1)=3$.' },
          { goal: 'Make $a_{12}=1$ and $a_{10}=2$.', setup, check: () => (a(12) !== 1 ? `$a_{12}=${a(12)}$.` : a(10) === 2 || `$a_{10}=${a(10)}$.`), hint: '$a_{12}=a_3a_4$ and $a_{10}=a_2a_5$.', why: 'From $a_3a_4=1$ we get $a_3=a_4=-1$, because $a_4=1$ is impossible for a whole number $a_2$. So $a_2=\\pm1$, and $a_5=\\pm2$ with the same sign.' },
          { goal: 'Make $a_4=0$.', setup, impossible: true, check: () => `$a_4=${a(4)}$.`, why: '$a_4=a_2^2-2$, and no whole number has the square $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Self-adjoint or not.
  adjoint: {
    height: 300, last: 250,
    desc: 'A plane with two lines of eigenvectors of a map T: the green line has the eigenvalue 2, the violet line has the eigenvalue −1. The yellow arrow is u, the blue arrow is v.',
    draw(fig) {
      const P = fig.plane(152, 140, 38, 3.3), W = slider(fig, 'ad-w', 4, () => change()); let u = /** @type {Pt} */ ([2, 1]), v = /** @type {Pt} */ ([-1, 2]); const change = () => { goals.update(); draw(); }, phi = () => 15 * W.v, l1 = () => dot(skew(phi(), u), v), l2 = () => dot(u, skew(phi(), v)), equal = () => Math.abs(l1() - l2()) < 1e-9, zero = () => !dot(u, u) || !dot(v, v);
      function draw() {
        W.show(`${phi()}°`); fig.clear(); const f = (phi() * PI) / 180, d = /** @type {Pt} */ ([3.1 * Math.cos(f), 3.1 * Math.sin(f)]); P.path([[-3.1, 0], [3.1, 0]], { stroke: paint('green'), 'stroke-width': 4 }); P.path([[-d[0], -d[1]], d], { stroke: paint('violet'), 'stroke-width': 4 });
        for (const [w, c] of /** @type {[Pt, string][]} */ ([[u, 'yellow'], [v, 'blue']])) P.path([[0, 0], w], { stroke: paint(c), 'stroke-width': 3 });
        const opt = (/** @type {() => Pt} */ g) => ({ step: 1, r: 9, ok: (/** @type {Pt} */ [x, y]) => Math.abs(x) <= 2 && Math.abs(y) <= 2, say: () => `x = ${g()[0]}, y = ${g()[1]}` }); P.drag('v', 'the vector v', v, { ...opt(() => v), color: paint('blue') }, (/** @type {Pt} */ w) => { v = w; change(); }); P.drag('u', 'the vector u', u, opt(() => u), (/** @type {Pt} */ w) => { u = w; change(); });
        const l = lines(fig, 312); l(48, `angle of the lines: ${phi()}°`, BOLD); l(84, `u = (${num(u[0])}, ${num(u[1])})`, bold('yellow')); l(108, `v = (${num(v[0])}, ${num(v[1])})`, bold('blue')); l(148, `⟨Tu, v⟩ = ${num(l1() || 0)}`, BOLD); l(172, `⟨u, Tv⟩ = ${num(l2() || 0)}`, BOLD); l(208, equal() ? 'equal' : 'different', bold(equal() ? 'green' : 'pink')); l(238, phi() === 90 ? 'T is self-adjoint' : 'T is not self-adjoint');
      }
      const setup = () => { W.v = 4; u = [2, 1]; v = [-1, 2]; };
      const goals = fig.goals({
        state: () => [W.v, u, v],
        targets: [
          { goal: 'Keep an angle different from $90^\\circ$. Make both numbers equal, with $u$ and $v$ different from $0$.', setup, check: () => (phi() === 90 ? 'the angle is $90^\\circ$.' : zero() ? 'take $u$ and $v$ different from $0$.' : equal() || 'they are different.'), hint: 'Put $u$ and $v$ on one line.', why: 'For $v=cu$ both numbers are $c\\,\\langle Tu,u\\rangle$. So one pair of vectors is not a test. A map is self-adjoint if the numbers are equal for all pairs.' },
          { goal: 'Put $u$ on the green line and $v$ on the violet line, both not $0$, so that $\\langle u,v\\rangle\\ne0$.', setup, check: () => (zero() ? 'take $u$ and $v$ different from $0$.' : u[1] ? '$u$ is not on the green line.' : !same(skew(phi(), v), [-v[0], -v[1]]) ? '$v$ is not on the violet line.' : dot(u, v) !== 0 || 'the inner product is $0$.'), hint: 'For $45^\\circ$ the violet line goes through grid points.', why: 'Then $\\langle Tu,v\\rangle=2\\langle u,v\\rangle$ and $\\langle u,Tv\\rangle=-\\langle u,v\\rangle$. These numbers are different. So for a self-adjoint map eigenvectors with different eigenvalues must be orthogonal.' },
          { goal: 'Take the angle $90^\\circ$. Make the two numbers different.', setup, impossible: true, check: () => (phi() !== 90 ? 'choose the angle $90^\\circ$.' : 'they are equal.'), why: 'Then $Tu=(2u_1,-u_2)$, and both numbers are $2u_1v_1-u_2v_2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The two numbers α and β of an Euler factor.
  roots: {
    height: 330,
    desc: 'Left: the unit circle with the numbers α and β, divided by p to the power 11/2. Right: the coefficients of Δ at the powers of p, divided by p to the power 11r/2, as bars for r from 0 to 6.',
    draw(fig) {
      const L = fig.plane(145, 140, 84, 1.5), R = fig.plane(435, 140, 1, 126, 126, true), I = slider(fig, 'ro-p', 1, () => change()); const change = () => { goals.update(); draw(); }, i = () => I.v, p = () => PRIMES[i()][0], th = () => angle(i());
      function draw() {
        I.show(String(p())); fig.clear(); L.path(range(0, 2 * PI, 90).map((t) => [Math.cos(t), Math.sin(t)]), { stroke: paint('mute'), 'stroke-width': 1.5 }); L.path([[-1.4, 0], [1.4, 0]], { stroke: paint('line') }); const c = Math.cos(th()), s = Math.sin(th()); L.path([[c, s], [c, -s]], { stroke: paint('line'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); for (const [y, col, name, dy] of /** @type {[number, string, string, number][]} */ ([[s, 'yellow', 'α', -10], [-s, 'blue', 'β', 20]])) { L.path([[0, 0], [c, y]], { stroke: paint(col), 'stroke-width': 2.5 }); L.dot([c, y], 7, paint(col)); L.text([c, y], name, thick(col), 12 * Math.sign(c || 1), dy); }
        R.path([[-118, 0], [118, 0]], { stroke: paint('mute') }); for (let r = 0; r <= 6; r++) { const x = -105 + 35 * r, h = 48 * share(i(), r); if (Math.abs(h) > 0.8) R.path(corners(x - 11, Math.min(0, h), 22, Math.abs(h)), { close: 1, stroke: 'none', fill: paint(h > 0 ? 'green' : 'pink') }); R.text([x, 0], String(r), { ...THICK, class: 'halo' }, 0, h >= 0 ? 18 : -8); }
        fig.write(290, 286, `p = ${p()}: τ(p) = ${big(PRIMES[i()][1])} `, THICK); fig.write(290, 312, `= 2p^{11/2} · ${num(c, 3)}`, THICK);
      }
      const setup = () => { I.v = 1; };
      const goals = fig.goals({
        state: () => I.v,
        targets: [
          { goal: 'Find a prime for which $\\alpha$ and $\\beta$ are close together: the angle between them must be less than $70^\\circ$.', setup, check: () => (2 * th() * 180) / PI < 70 || `the angle is $${num((2 * Math.min(th(), PI - th()) * 180) / PI, 0)}^\\circ$.`, hint: 'Go to larger primes.', why: 'For $p=47$ the coefficient $\\tau(47)$ is about $86$ percent of the largest value that is possible.' },
          { goal: 'Find a prime for which $\\tau(p^2)$ is nearly $0$, compared with $p^{11}$: less than $0.05$.', setup, check: () => Math.abs(share(i(), 2)) < 0.05 || `the bar for $r=2$ has the height $${num(share(i(), 2), 2)}$.`, hint: '$\\tau(p^2)=\\tau(p)^2-p^{11}$. So $\\cos\\theta$ must be close to $\\pm\\frac12$.', why: 'For $p=11$ and $p=19$ the angle $\\theta$ is close to $60^\\circ$. Then $\\alpha^2+\\alpha\\beta+\\beta^2$ is close to $0$.' },
          { goal: 'Find a prime for which $\\alpha$ and $\\beta$ are two different real numbers.', setup, impossible: true, check: () => 'they are not real.', why: 'This would mean $|\\tau(p)|\\gt2p^{11/2}$. Deligne proved in 1974 that this never happens. It had been a conjecture of Ramanujan since 1916.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
