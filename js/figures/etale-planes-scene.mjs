// ABOUTME: The figures of the étale cohomology page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/etale-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, circle, fmt, num, pol } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const HUES = ['blue', 'green', 'violet'];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The number of parts of the preimage of the disk round t of radius r under z ↦ zⁿ. @param {number} n @param {Pt} t @param {number} r */
export const parts = (n, t, r) => (abs(t) < r ? 1 : n);
/** The outlines of these parts. @param {number} n @param {Pt} t @param {number} r @returns {Pt[][]} */
export function outlines(n, t, r) {
  const m = 120, root = (/** @type {Pt} */ w, /** @type {number} */ arg) => /** @type {Pt} */ (pol(abs(w) ** (1 / n), arg / n)), at = (/** @type {number} */ i) => /** @type {Pt} */ ([t[0] + r * Math.cos((2 * Math.PI * i) / m), t[1] + r * Math.sin((2 * Math.PI * i) / m)]);
  let last = Math.atan2(at(0)[1], at(0)[0]); const args = Array.from({ length: m * n + 1 }, (_, i) => { const w = at(i); let a = Math.atan2(w[1], w[0]); while (a - last > Math.PI) a -= 2 * Math.PI; while (a - last < -Math.PI) a += 2 * Math.PI; last = a; return a; });
  if (parts(n, t, r) === 1) return [args.map((a, i) => root(at(i), a))];
  return Array.from({ length: n }, (_, k) => Array.from({ length: m }, (_, i) => root(at(i), args[i] + 2 * Math.PI * k)));
}
const LOG = /** @type {Record<number, number>} */ ({ 3: 2, 5: 2, 7: 3 });
/** The solutions of xⁿ = a in an algebraic closure of 𝔽_p: how many different ones, and where x ↦ x^p sends each. @param {number} p @param {number} n @param {number} a */
export function solutions(p, n, a) {
  if (a % p === 0) return { count: 1, next: [0] };
  let m = n; while (m % p === 0) m /= p;
  let s = 0, v = 1; while (v !== a % p) { v = (v * LOG[p]) % p; s++; }
  return { count: m, next: Array.from({ length: m }, (_, i) => (p * i + s) % m) };
}
/** The cycles of a permutation. @param {number[]} next */
export function cycles(next) { const seen = new Set(), out = /** @type {number[][]} */ ([]); next.forEach((_, i) => { if (seen.has(i)) return; const c = []; for (let j = i; !seen.has(j); j = next[j]) { seen.add(j); c.push(j); } out.push(c); }); return out; }
/** The largest power of p that divides n. @param {number} n @param {number} p */
const part = (n, p) => { let k = 1; while (n % (k * p) === 0) k *= p; return k; };
/** The n² points of order dividing n of an elliptic curve over ℂ, and which are left in characteristic p (all if p = 0): in the p-part one direction (ordinary) or none. @param {number} n @param {number} p @param {boolean} ordinary */
export function torsion(n, p, ordinary) { const q = p ? part(n, p) : 1, out = /** @type {[number, number, boolean][]} */ ([]); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out.push([i, j, j % q === 0 && (ordinary || i % q === 0)]); return out; }
/** The fixed points of x ↦ m·x + c on the circle ℝ/ℤ; null if every point is fixed. @param {number} m @param {number} c in tenths */
export function fixed(m, c) { if (m === 1) return c % 10 ? [] : null; const out = []; for (let k = -10; k <= 10; k++) { const x = (k - c / 10) / (m - 1); if (x > -1e-9 && x < 1 - 1e-9) out.push(Math.abs(x) < 1e-9 ? 0 : x); } return out.sort((x, y) => x - y); }
/** The number of points over the field with q^m elements of an elliptic curve with trace a. @param {number} q @param {number} a @param {number} m */
export function curve(q, a, m) { let s = 2, t = a; for (let i = 1; i < m; i++) [s, t] = [t, a * t - q * s]; return 1 + q ** m - t; }
/** The number of points over the field with q^m elements, if Frobenius has the eigenvalues q (u times) and −q (v times) in degree 2. @param {number} q @param {number} u @param {number} v @param {number} m */
export const surface = (q, u, v, m) => 1 + q ** m * (u + (-1) ** m * v) + q ** (2 * m);

/** Points on a circle, and arrows that show where a permutation sends them. @param {any} P @param {number[]} next @param {(i: number) => string} hue @param {number} [r] */
function ringOf(P, next, hue, r = 9) {
  const at = (/** @type {number} */ i) => /** @type {Pt} */ (pol(1, (2 * Math.PI * i) / next.length)); P.path(circle([0, 0], 1), { close: 1, stroke: paint('line'), 'stroke-width': 1.5 });
  next.forEach((j, i) => { if (i === j) return; const u = at(i), v = at(j), d = /** @type {Pt} */ ([v[0] - u[0], v[1] - u[1]]), l = abs(d), o = /** @type {Pt} */ ([(-d[1] / l) * 0.06, (d[0] / l) * 0.06]), k = 0.13 / l; arrow(P, [u[0] + k * d[0] + o[0], u[1] + k * d[1] + o[1]], [(1 - 2 * k) * d[0], (1 - 2 * k) * d[1]], paint('mute'), undefined, 2); });
  next.forEach((_, i) => P.dot(at(i), r, paint(hue(i))));
}

export const FIGURES = {
  // z ↦ zⁿ over a disk.
  cover: {
    height: 290,
    desc: 'Left, the plane of z with the preimage of a disk under the map z to the power n. Right, the plane of t with the disk and its centre. If the disk contains 0, the preimage is one piece.',
    draw(fig) {
      const Z = fig.plane(136, 128, 56, 2.25), W = fig.plane(444, 128, 47, 2.7); let n = 2, r = 1.1, t = /** @type {Pt} */ ([1.5, 0]); const k = () => parts(n, t, r), change = () => { goals.update(); draw(); }, b = fig.choice('co-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), c = fig.choice('co-r', () => r, (/** @type {string} */ v) => { r = +v; change(); });
      function draw() {
        b(); c(); fig.clear(); const out = outlines(n, t, r), one = k() === 1;
        out.forEach((zs, i) => Z.path(zs, { close: 1, stroke: paint(one ? 'pink' : HUES[i]), 'stroke-width': 2.5, fill: wash(one ? 'pink' : HUES[i], 22) }));
        W.path(circle(t, r), { close: 1, stroke: paint(one ? 'pink' : 'mute'), 'stroke-width': 2.5, fill: wash(one ? 'pink' : 'mute', 22) }); for (const P of [Z, W]) P.cross([0, 0], paint('pink'));
        if (abs(t)) for (let i = 0; i < n; i++) Z.dot(/** @type {Pt} */ (pol(abs(t) ** (1 / n), (Math.atan2(t[1], t[0]) + 2 * Math.PI * i) / n)), 6, paint('yellow')); else Z.dot([0, 0], 8, paint('yellow'));
        W.drag('t', 'the centre t', t, { step: 0.25, r: 8, ok: (/** @type {Pt} */ w) => Math.max(Math.abs(w[0]), Math.abs(w[1])) <= 1.5 }, (/** @type {Pt} */ w) => { t = w; change(); });
        fig.write(290, 282, one ? 'the preimage is one piece' : `the preimage has ${n} pieces`, { ...THICK, ...mid(one ? 'pink' : 'green') });
      }
      const setup = () => { n = 2; r = 1.1; t = [1.5, 0]; };
      const goals = fig.goals({
        state: () => [n, r, t],
        targets: [
          { goal: 'Find a disk whose preimage under $z\\mapsto z^3$ has three pieces.', setup, check: () => (n !== 3 ? 'choose $n=3$.' : k() === 3 || 'the preimage is one piece.'), hint: 'The disk must not contain $0$.', why: 'Over this disk there are three branches of $\\sqrt[3]t$. Each piece is mapped to the disk by a homeomorphism.' },
          { goal: 'Find a disk with a centre $t\\ne0$ whose preimage is one piece.', setup, check: () => (abs(t) ? k() === 1 || `the preimage has $${n}$ pieces.` : '$t=0$.'), hint: 'The disk may be large.', why: 'The disk contains $0$, so we can go around $0$ inside it. This exchanges the branches. A smaller disk around the same $t$ has $n$ pieces.' },
          { goal: 'Find a disk with the centre $t=0$ whose preimage has $n$ pieces.', setup, impossible: true, check: () => (abs(t) ? 'the centre is not $0$.' : 'the preimage is one piece.'), why: 'Every disk around $0$ contains a circle around $0$, and this circle exchanges the branches. So no neighbourhood of $0$ is small enough. The map is not a covering there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The solutions of xⁿ = a over a finite field.
  roots: {
    height: 282,
    desc: 'The different solutions of x to the n equals a in an algebraic closure of the field with p elements, drawn as points on a circle. Arrows show where the map x to x to the p sends each solution. A solution in the field itself is a point without an arrow.',
    draw(fig) {
      const P = fig.plane(145, 138, 100, 1.36, 1.36, true); let p = 5; const change = () => { goals.update(); draw(); }, b = fig.choice('ro-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), n = fig.control('ro-n', 4), a = fig.control('ro-a', 2), nv = fig.control('ro-n-v'), av = fig.control('ro-a-v'), N = () => +n.value, A = () => +a.value % p, S = () => solutions(p, N(), A()), inField = () => S().next.filter((j, i) => j === i).length, good = () => S().count === N();
      n.addEventListener('input', change); a.addEventListener('input', change);
      function draw() {
        b(); nv.textContent = `n = ${N()}`; av.textContent = `a = ${A()}`; fig.clear(); const { count, next } = S();
        if (count === 1) P.dot([0, 0], count === N() ? 9 : 12, paint(count === N() ? 'yellow' : 'pink')); else ringOf(P, next, (i) => (count !== N() ? 'pink' : next[i] === i ? 'yellow' : 'blue'), count === N() ? 9 : 12);
        const l = lines(fig, 312), c = cycles(next).map((x) => x.length).sort((x, y) => x - y), f = inField(); l(44, `x^{${N()}} = ${A()} in characteristic ${p}`, BOLD); l(82, `different solutions: ${count}`, bold(good() ? 'green' : 'pink')); l(106, good() ? 'as many as the degree' : `fewer than the degree ${N()}`, START); l(144, `solutions in F_${p}: ${f}`, bold('yellow')); l(182, 'cycles of x ↦ x^p:', START); l(206, `length${c.length > 1 ? 's' : ''} ${c.join(', ')}`, BOLD);
      }
      const setup = () => { p = 5; n.value = 4; a.value = 2; };
      const goals = fig.goals({
        state: () => [p, N(), A()],
        targets: [
          { goal: 'Find an equation with $a\\ne0$ and fewer than $n$ different solutions.', setup, check: () => (!A() ? '$a=0$.' : !good() || 'there are $n$ different solutions.'), hint: 'The derivative of $x^n$ is $nx^{n-1}$. When is it $0$?', why: 'Here $p$ divides $n$. In characteristic $p$ we have $x^p-b^p=(x-b)^p$, so solutions fall together.' },
          { goal: 'Find an equation with $n$ different solutions of which exactly two lie in $\\mathbb F_p$, and $n\\gt2$.', setup, check: () => (!good() ? 'the solutions are not different.' : N() <= 2 ? '$n$ is not greater than $2$.' : inField() === 2 || `$${inField()}$ solutions lie in $\\mathbb F_{${p}}$.`), hint: 'Try $n=4$ and $p=7$.', why: 'The map $x\\mapsto x^p$ fixes exactly the elements of $\\mathbb F_p$. It permutes the other solutions.' },
          { goal: 'Find an equation with $a\\ne0$, with $n$ not divisible by $p$, and with fewer than $n$ different solutions.', setup, impossible: true, check: () => (!A() ? '$a=0$.' : N() % p === 0 ? '$p$ divides $n$.' : 'there are $n$ different solutions.'), why: 'A double solution would also be a zero of the derivative $nx^{n-1}$. Since $n\\ne0$ in $\\mathbb F_p$, this zero is $x=0$. But $0^n\\ne a$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The covers of the punctured line that belong to the classes k in ℤ/n.
  kummer: {
    height: 282,
    desc: 'The n points over t = 1 of the cover x to the n equals t to the k, on a circle. Arrows show where a walk of t once around 0 takes each point. Points of one connected piece have one colour.',
    draw(fig) {
      const P = fig.plane(145, 138, 100, 1.36, 1.36, true), n = fig.control('ku-n', 6), k = fig.control('ku-k', 1), nv = fig.control('ku-n-v'), kv = fig.control('ku-k-v'), N = () => +n.value, K = () => +k.value % N(), next = () => Array.from({ length: N() }, (_, i) => (i + K()) % N()), C = () => cycles(next()).length, change = () => { goals.update(); draw(); };
      n.addEventListener('input', change); k.addEventListener('input', change);
      function draw() {
        nv.textContent = `n = ${N()}`; kv.textContent = `k = ${K()}`; fig.clear(); const cs = cycles(next()); ringOf(P, next(), (i) => ['blue', 'yellow', 'green', 'violet', 'orange', 'cyan', 'pink'][cs.findIndex((c) => c.includes(i))] ?? 'mute');
        const l = lines(fig, 312); l(44, `x^{${N()}} = ${K() ? (K() === 1 ? 't' : `t^{${K()}}`) : 1}`, BOLD); l(82, `one walk around 0: ${K()} step${K() === 1 ? '' : 's'}`, START); l(120, `connected pieces: ${cs.length}`, bold(cs.length === 1 ? 'green' : 'yellow')); l(144, `points of each over t = 1: ${N() / cs.length}`, START);
      }
      const setup = () => { n.value = 6; k.value = 1; }, now = () => `there ${C() === 1 ? 'is' : 'are'} $${C()}$ piece${C() === 1 ? '' : 's'}.`;
      const goals = fig.goals({
        state: () => [N(), K()],
        targets: [
          { goal: '$n=6$: find a cover with exactly three connected pieces.', setup, check: () => (N() !== 6 ? 'choose $n=6$.' : C() === 3 || now()), hint: 'The walk must take each point back after two rounds.', why: 'For $k=3$ we have $x^6-t^3=(x^2-t)(x^2-\\zeta t)(x^2-\\zeta^2t)$ with a root of unity $\\zeta$ of order $3$.' },
          { goal: '$n=6$: find a connected cover with $k\\ne1$.', setup, check: () => (N() !== 6 ? 'choose $n=6$.' : K() === 1 ? '$k=1$.' : C() === 1 || now()), hint: '$k$ and $6$ must have no common factor.', why: 'For $k=5$ the walk goes backwards. The classes $1$ and $5$ both generate the group $\\mathbb Z/6$.' },
          { goal: '$n=5$: find a cover with exactly two connected pieces.', setup, impossible: true, check: () => (N() !== 5 ? 'choose $n=5$.' : now()), why: 'All pieces have the same number of points over $t=1$, and $5$ is prime. So there is one piece, or there are five.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The fixed points of x ↦ mx + c on the circle.
  circle: {
    height: 290,
    desc: 'The graph of the map x to mx + c on the circle, drawn in a square, and the diagonal. The points where the graph meets the diagonal are the fixed points.',
    draw(fig) {
      const C = chart(fig, 150, 142, 262, 262, [-0.05, 1.05], [-0.05, 1.05]); let m = 2; const change = () => { goals.update(); draw(); }, b = fig.choice('ci-m', () => m, (/** @type {string} */ v) => { m = +v; change(); }), inp = fig.control('ci-c', 3), cv = fig.control('ci-c-v'), c = () => +inp.value, F = () => fixed(m, c()); inp.addEventListener('input', change);
      function draw() {
        b(); cv.textContent = `c = ${num(c() / 10)}`; fig.clear(); C.frame([], []); C.line([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); C.line([[0, 0], [1, 1]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        const y = (/** @type {number} */ x) => m * x + c() / 10; if (!m) C.line([[0, y(0)], [1, y(0)]], { stroke: paint('blue'), 'stroke-width': 3 });
        else for (let k = -5; k <= 5; k++) { const xs = [(k - c() / 10) / m, (k + 1 - c() / 10) / m].sort((u, v) => u - v), u = Math.max(0, xs[0]), v = Math.min(1, xs[1]); if (v - u > 1e-9) C.line([[u, y(u) - k], [v, y(v) - k]], { stroke: paint('blue'), 'stroke-width': 3 }); }
        const f = F(); f?.forEach((x) => C.dot([x, x], 7, paint(m < 1 ? 'green' : 'pink')));
        const l = lines(fig, 312), t = (/** @type {number} */ v) => num(v); l(46, `f(x) = ${m ? `${m === 1 ? '' : m === -1 ? '−' : num(m)}x + ` : ''}${num(c() / 10)}`, BOLD); l(84, `fixed points: ${f ? f.length : 'all points'}`, bold(!f || f.length ? (m < 1 ? 'green' : 'pink') : 'mute')); l(108, m === 1 ? 'no sign: the lines are parallel' : `sign of each: ${m < 1 ? '+1' : '−1'}`, START); l(146, 'trace on H^0: 1', START); l(170, `trace on H^1: ${t(m)}`, START); l(208, `1 − ${m < 0 ? `(${t(m)})` : t(m)} = ${t(1 - m)}`, bold('yellow'));
      }
      const setup = () => { m = 2; inp.value = 3; };
      const goals = fig.goals({
        state: () => [m, c()],
        targets: [
          { goal: 'Find a map without fixed points.', setup, check: () => F()?.length === 0 || (F() ? `there ${F()?.length === 1 ? 'is' : 'are'} $${F()?.length}$.` : 'every point is fixed.'), hint: 'The graph must be parallel to the diagonal.', why: 'For $m=1$ the map is a rotation. The traces are $1$ and $1$, and their difference is $0$.' },
          { goal: 'Find a map with exactly three fixed points of sign $+1$.', setup, check: () => (F()?.length === 3 && m < 1) || `the signed number is $${num(1 - m)}$.`, hint: 'The sign is $+1$ if the graph falls or is flatter than the diagonal.', why: 'For $m=-2$ we have $1-m=3$. The graph falls and crosses the diagonal three times.' },
          { goal: 'Find a map with $m=3$ without fixed points.', setup, impossible: true, check: () => (m !== 3 ? 'choose $m=3$.' : `there are $${F()?.length}$.`), why: 'The number $c$ moves the fixed points, but their signed number stays $1-3=-2$. It depends only on the action on cohomology.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The numbers of points of an elliptic curve from one eigenvalue.
  counts: {
    height: 290,
    desc: 'The circle of radius the square root of q in the complex plane with the two eigenvalues α and its conjugate of Frobenius on H^1. Their sum is a whole number a. The numbers of points over the fields with q, q squared and q cubed elements follow from them.',
    draw(fig) {
      const P = fig.plane(145, 142, 48, 2.8); let q = 5, a = 1; const top = () => Math.floor(2 * Math.sqrt(q)), change = () => { goals.update(); draw(); }, b = fig.choice('cn-q', () => q, (/** @type {string} */ v) => { q = +v; a = Math.max(-top(), Math.min(top(), a)); change(); }), at = (/** @type {number} */ k) => /** @type {Pt} */ ([k / 2, Math.sqrt(q - (k * k) / 4)]), n = (/** @type {number} */ m) => curve(q, a, m);
      const near = (/** @type {Pt} */ w) => { const r = abs(w) || 1; return Math.max(-top(), Math.min(top(), Math.round((2 * w[0] * Math.sqrt(q)) / r))); };
      function draw() {
        b(); fig.clear(); P.path(circle([0, 0], Math.sqrt(q)), { close: 1, stroke: paint('green'), 'stroke-width': 2 }); const z = at(a); P.path([z, [z[0], -z[1]]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); P.dot([z[0], -z[1]], 7, paint('blue'));
        P.drag('α', 'the eigenvalue α', z, { step: 0.02, r: 9, ok: (/** @type {Pt} */ w) => near(w) !== a, say: () => `a = ${num(a)}`, by: (/** @type {Pt} */ d) => [0, 0, Math.max(-top(), Math.min(top(), a + d[0] + d[1]))] }, (/** @type {number[]} */ w) => { a = w[2] ?? near(/** @type {any} */ (w)); change(); });
        const l = lines(fig, 312); l(40, `|α| = √${q}`, bold('green')); l(66, `a = α + ᾱ = ${num(a)}`.replace('ᾱ', 'α′'), bold('yellow')); l(90, "α′: the conjugate of α", START); [1, 2, 3].forEach((m, i) => l(132 + 30 * i, `points over F_{${q ** m}}: ${n(m)}`, BOLD)); l(228, `P^1 has ${1 + q}, ${1 + q * q}, ${1 + q ** 3}`, START);
      }
      const setup = () => { q = 5; a = 1; }, need = () => q !== 5 && 'choose $q=5$.';
      const goals = fig.goals({
        state: () => [q, a],
        targets: [
          { goal: '$q=5$: find a curve with $9$ points over $\\mathbb F_5$.', setup, check: () => need() || n(1) === 9 || `it has $${n(1)}$ points.`, hint: 'The number of points is $1+q-a$.', why: '$a=-3$. If $\\alpha$ is on the left, the curve has more points than the projective line.' },
          { goal: '$q=5$: make the number of points over $\\mathbb F_{25}$ as large as possible.', setup, check: () => need() || a === 0 || `it has $${n(2)}$ points. There is a better choice.`, hint: 'You need $\\alpha^2+\\overline\\alpha^2$ to be as small as possible. Where is $\\alpha$ then?', why: 'For $a=0$ we have $\\alpha=i\\sqrt5$ and $\\alpha^2=-5$. So there are $1+25+10=36$ points over $\\mathbb F_{25}$, although there are only $6$ over $\\mathbb F_5$.' },
          { goal: '$q=5$: find a curve with $11$ points over $\\mathbb F_5$.', setup, impossible: true, check: () => need() || `it has $${n(1)}$ points.`, why: 'We would need $a=-5$. But $|a|=|\\alpha+\\overline\\alpha|\\le2\\sqrt5\\lt4.5$. So an elliptic curve over $\\mathbb F_5$ has at most $10$ points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which eigenvalues in degree 2 give the point counts of a surface?
  surface: {
    height: 262,
    desc: 'The eigenvalues of Frobenius on a surface without odd cohomology, on a number line: 1 in degree 0, some copies of q and −q in degree 2, and q squared in degree 4. Two cells hold the numbers of copies.',
    draw(fig) {
      const P = fig.plane(290, 96, 1, 262, 90, true); let q = 2, u = 1, v = 0; const change = () => { goals.update(); draw(); }, b = fig.choice('su-q', () => q, (/** @type {string} */ w) => { q = +w; change(); }), n = (/** @type {number} */ m) => surface(q, u, v, m), X = (/** @type {number} */ x) => -100 + 36 * x;
      function draw() {
        b(); fig.clear(); P.path([[-250, 0], [250, 0]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        for (const x of [-q, 0, 1, q, q * q]) { P.path([[X(x), -5], [X(x), 5]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.text([X(x), 0], num(x), { 'font-size': 13, ...mid('mute') }, 0, 20); }
        const pile = (/** @type {number} */ x, /** @type {number} */ k, /** @type {string} */ c) => { for (let i = 0; i < k; i++) P.dot([X(x), 14 + 18 * i], 7, paint(c)); }; pile(1, 1, 'blue'); pile(q, u, 'yellow'); pile(-q, v, 'yellow'); pile(q * q, 1, 'violet');
        /** @type {[string, number, number, () => void][]} */ ([['plus', u, 60, () => { u = (u + 1) % 5; }], ['minus', v, -120, () => { v = (v + 1) % 5; }]]).forEach(([key, k, x, act]) => { const box = corners(x, -84, 60, 44); P.path(box, { close: 1, stroke: paint(k ? 'yellow' : 'line'), 'stroke-width': 2.5, fill: k ? wash('yellow', 16) : 'var(--inset)' }); P.text([x + 30, -62], String(k), THICK, 0, 5); P.text([x - 34, -62], key === 'plus' ? `${q}:` : `−${q}:`, THICK, 0, 5); P.tap(key, `copies of the eigenvalue ${key === 'plus' ? '' : 'minus '}${q}, now ${k}`, null, box, () => { act(); change(); }); });
        fig.write(290, 216, `points over F_{${q}}: ${n(1)}`, THICK); fig.write(290, 242, `points over F_{${q * q}}: ${n(2)}`, THICK);
      }
      const setup = () => { q = 2; u = 1; v = 0; }, need = () => q !== 2 && 'choose $q=2$.', is = (/** @type {number} */ x, /** @type {number} */ y) => need() || (n(1) === x && n(2) === y) || `the numbers are $${n(1)}$ and $${n(2)}$.`;
      const goals = fig.goals({
        state: () => [q, u, v],
        targets: [
          { goal: '$q=2$: a surface has $9$ points over $\\mathbb F_2$ and $25$ over $\\mathbb F_4$. Find the eigenvalues in degree $2$.', setup, check: () => is(9, 25), hint: 'Subtract $1+q^2$ from the first number.', why: 'The eigenvalue $2$ appears twice. This is $\\mathbb P^1\\times\\mathbb P^1$ with $3\\cdot3=9$ and $5\\cdot5=25$ points. So $b_2=2$.' },
          { goal: '$q=2$: a surface has $5$ points over $\\mathbb F_2$ and $25$ over $\\mathbb F_4$. Find the eigenvalues in degree $2$.', setup, check: () => is(5, 25), hint: 'The contributions over $\\mathbb F_2$ cancel.', why: 'The eigenvalues are $2$ and $-2$. This is a quadric whose two families of lines are exchanged by Frobenius. Over $\\mathbb F_4$ it is $\\mathbb P^1\\times\\mathbb P^1$.' },
          { goal: '$q=2$: find eigenvalues with $7$ points over $\\mathbb F_2$ and $25$ over $\\mathbb F_4$.', setup, impossible: true, check: () => is(7, 25), why: 'Let $u$ and $v$ be the numbers of copies of $2$ and $-2$. The first number gives $u-v=1$, and the second gives $u+v=2$. No whole numbers do this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The points of order dividing n of an elliptic curve.
  torsion: {
    height: 290,
    desc: 'The n squared points of order dividing n of a complex elliptic curve, drawn in a parallelogram whose opposite sides are glued. In characteristic p some of them are missing; these are drawn as rings.',
    draw(fig) {
      const P = fig.plane(146, 142, 130, 1.05, 1.02, true); let p = 3, o = true; const change = () => { goals.update(); draw(); }, b = fig.choice('to-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), c = fig.choice('to-o', () => o, (/** @type {string} */ v) => { o = v === 'true'; change(); }), n = fig.control('to-n', 3), nv = fig.control('to-n-v'), N = () => +n.value, T = () => torsion(N(), p, o), count = () => T().filter((t) => t[2]).length; n.addEventListener('input', change);
      function draw() {
        b(); c(); nv.textContent = `n = ${N()}`; fig.clear(); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-0.93 + 1.4 * x + 0.42 * y, -0.8 + 1.6 * y]);
        P.path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { close: 1, stroke: paint('mute'), 'stroke-width': 1.5, fill: wash('mute', 8) });
        for (const [i, j, on] of T()) { const z = at(i / N(), j / N()); if (on) P.dot(z, 7, paint('yellow')); else P.path(circle(z, 0.045), { close: 1, stroke: paint('pink'), 'stroke-width': 1.5 }); }
        const l = lines(fig, 312), all = count() === N() * N(); l(44, p ? `characteristic ${p}` : 'over ℂ', BOLD); l(68, p ? (o ? 'an ordinary curve' : 'a supersingular curve') : 'a torus', START); l(112, `points of order dividing ${N()}: ${count()}`, bold('yellow')); l(136, `n^2 = ${N() * N()}`, START); l(174, all ? 'all points are there' : `${N() * N() - count()} are missing`, bold(all ? 'green' : 'pink'));
      }
      const setup = () => { p = 3; o = true; n.value = 3; }, now = () => (count() === 1 ? 'there is only the point $O$.' : `there are $${count()}$ points.`);
      const goals = fig.goals({
        state: () => [p, o, N()],
        targets: [
          { goal: 'Characteristic $3$: find an $n$ with all $n^2$ points.', setup, check: () => (p !== 3 ? 'choose $p=3$.' : count() === N() ** 2 || now()), hint: 'Try numbers that $3$ does not divide.', why: 'If $p$ does not divide $n$, there are $n^2$ points in characteristic $p$ too. They form the group $(\\mathbb Z/n)^2$, as on a torus.' },
          { goal: 'Characteristic $2$: find a curve and an $n$ with exactly $18$ points.', setup, check: () => (p !== 2 ? 'choose $p=2$.' : count() === 18 || now()), hint: '$18=2\\cdot3^2$.', why: 'For $n=6$ all $9$ points of order dividing $3$ are there. An ordinary curve has $2$ points of order dividing $2$ in characteristic $2$, and a supersingular curve has only $1$.' },
          { goal: 'Characteristic $3$: find an $n$ that $3$ divides, with all $n^2$ points.', setup, impossible: true, check: () => (p !== 3 ? 'choose $p=3$.' : N() % 3 ? '$3$ does not divide $n$.' : now()), why: 'In characteristic $p$ there are at most $p$ points of order dividing $p$, and not $p^2$. This is one reason for the condition $\\ell\\ne p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
