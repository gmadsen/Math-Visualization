// ABOUTME: The figures of the algebraic de Rham cohomology page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/derham-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, circle, fmt, num, pol, sub } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A box with a text in it that the reader taps. @param {any} P @param {string} key @param {string} label @param {boolean | null} on @param {Pt[]} box @param {string} s @param {string} color @param {(() => void) | null} act */
function cell(P, key, label, on, box, s, color, act) {
  const lit = on !== false;
  P.path(box, { close: 1, stroke: paint(lit ? color : 'line'), 'stroke-width': lit ? 2.5 : 1.5, fill: lit ? wash(color, 16) : 'var(--inset)', ...(act ? {} : { 'stroke-dasharray': '4 4' }) });
  P.text([(box[0][0] + box[1][0]) / 2, (box[0][1] + box[2][1]) / 2], s, THICK, 0, 5);
  if (act) P.tap(key, label, on, box, act);
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Plane curves f = 0: points, and the coefficients of dx and dy in df. @type {Record<string, { say: string, tex: string, points: Pt[], df: (z: Pt) => Pt, closed: boolean }>} */
export const CURVES = {
  circle: { say: 'x^2 + y^2 = 1', tex: 'x^2+y^2=1', closed: true, points: Array.from({ length: 24 }, (_, i) => /** @type {Pt} */ (pol(1, (i * Math.PI) / 12).map((x) => (Math.abs(x) < 1e-12 ? 0 : x)))), df: ([x, y]) => [2 * x, 2 * y] },
  node: { say: 'y^2 = x^3 + x^2', tex: 'y^2=x^3+x^2', closed: false, points: Array.from({ length: 15 }, (_, i) => { const t = (i - 7) / 5; return /** @type {Pt} */ ([t * t - 1, t * (t * t - 1) + 0]); }), df: ([x, y]) => [-3 * x * x - 2 * x + 0, 2 * y] },
  cusp: { say: 'y^2 = x^3', tex: 'y^2=x^3', closed: false, points: Array.from({ length: 13 }, (_, i) => { const t = (i - 6) / 5; return /** @type {Pt} */ ([t * t, t ** 3]); }), df: ([x, y]) => [-3 * x * x + 0, 2 * y] },
};
/** The dimension of the space spanned by dx and dy modulo the relation a·dx + b·dy = 0. @param {Pt} v */
export const fibre = (v) => (abs(v) < 1e-9 ? 2 : 1);
/** Has x^n dx a primitive among the sums of powers of x, in characteristic p? @param {number} n @param {number} p */
export const hasPrimitive = (n, p) => (p ? (n + 1) % p !== 0 : n !== -1);
/** The number c with c·(1, τ) + c̄·(1, τ̄) = (m, n). @param {Pt} tau @param {Pt} v @returns {Pt} */
export const part = ([a, b], [m, n]) => [m / 2, (m * a - n) / (2 * b)];
/** The Betti numbers and the two symmetries of the Hodge numbers h[p][q] of a surface. @param {number[][]} h */
export function hodge(h) {
  const all = [0, 1, 2].flatMap((p) => [0, 1, 2].map((q) => [p, q]));
  return { b: [0, 1, 2, 3, 4].map((n) => all.reduce((s, [p, q]) => s + (p + q === n ? h[p][q] : 0), 0)), mirror: all.every(([p, q]) => h[p][q] === h[q][p]), serre: all.every(([p, q]) => h[p][q] === h[2 - p][2 - q]) };
}
/** On y² = x³ − x: the coefficients of d(xⁿy) in the forms x^k·dx/y. @param {number} n */
export const exact = (n) => { const c = [0, 0, 0, 0, 0]; c[n + 2] = n + 1.5; c[n] = -(n + 0.5); return c; };
/** Removes the term x^(n+2)·dx/y with a multiple of d(xⁿy). @param {number[]} c @param {number} n */
export const reduce = (c, n) => { const e = exact(n), k = c[n + 2] / e[n + 2]; return c.map((v, i) => { const w = v - k * e[i]; return Math.abs(w) < 1e-12 ? 0 : w; }); };
/** A number as a fraction with a small denominator. @param {number} v */
export function fraction(v) { for (let d = 1; d < 200; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return d === 1 ? num(v) : `${num(Math.round(v * d))}/${d}`; return num(v, 3); }
const signed = (/** @type {number} */ c, /** @type {string} */ s, /** @type {boolean} */ first) => (c ? `${c < 0 ? (first ? '−' : ' − ') : first ? '' : ' + '}${Math.abs(c) === 1 ? '' : Math.abs(c)}${s}` : '');
const turns = (/** @type {number} */ k) => (k ? `${Math.abs(k) === 0.5 ? (k < 0 ? '−' : '') : num(2 * k)}πi` : '0');

export const FIGURES = {
  // The differentials at a point of a plane curve.
  fibre: {
    height: 300,
    desc: 'A plane curve f = 0 and a point P on it. The relation df = 0 at P is a relation between dx and dy. If it is not trivial, one of them is a multiple of the other, and the curve is smooth at P.',
    draw(fig) {
      const P = fig.plane(150, 145, 57, 2.35); let c = 'cusp', i = 11; const K = () => CURVES[c], z = () => K().points[i], change = () => { goals.update(); draw(); }, b = fig.choice('ka-c', () => c, (/** @type {string} */ v) => { c = v; i = v === 'circle' ? 2 : 11; change(); }), v = () => K().df(z()), n = () => fibre(v());
      function draw() {
        b(); fig.clear(); const fine = c === 'circle' ? circle([0, 0], 1) : Array.from({ length: 161 }, (_, k) => { const t = ((k - 80) / 80) * (c === 'node' ? 1.5 : 1.25); return /** @type {Pt} */ (c === 'node' ? [t * t - 1, t * (t * t - 1)] : [t * t, t ** 3]); }); P.path(fine, { stroke: paint('blue'), 'stroke-width': 3 });
        const [a, d] = v(), p = z(), l0 = abs(v()); if (n() === 1) { const e = /** @type {Pt} */ ([-d / l0, a / l0]); P.path([[p[0] - 0.55 * e[0], p[1] - 0.55 * e[1]], [p[0] + 0.55 * e[0], p[1] + 0.55 * e[1]]], { stroke: paint('green'), 'stroke-width': 4 }); }
        P.text([2.35, 0], 'x', { ...THICK, 'font-style': 'italic', ...mid('mute') }, -10, -6); P.text([0, 2.35], 'y', { ...THICK, 'font-style': 'italic', ...mid('mute') }, 12, 16);
        P.drag('P', 'the point P', p, { step: 0.02, r: 8, ok: (/** @type {Pt} */ w) => near(w) !== i, by: (/** @type {Pt} */ s) => { const m = K().points.length, j = i + s[0] + s[1], k = K().closed ? (j + m) % m : Math.max(0, Math.min(m - 1, j)); return [...K().points[k], k]; } }, (/** @type {number[]} */ w) => { i = w[2] ?? near(/** @type {any} */ (w)); change(); });
        const l = lines(fig, 312); l(54, K().say, BOLD); l(84, `P = (${num(p[0])}, ${num(p[1])})`); l(124, 'the relation df = 0 at P:'); l(150, n() === 2 ? '0 = 0' : `${signed(+a.toFixed(2), ' dx', true)}${signed(+d.toFixed(2), ' dy', !+a.toFixed(2))} = 0`, bold(n() === 2 ? 'pink' : 'green')); l(190, 'dimension of the space of'); l(212, `differentials at P: ${n()}`, bold(n() === 2 ? 'pink' : 'green'));
      }
      const near = (/** @type {Pt} */ w) => K().points.reduce((a, q, k) => (abs(sub(q, w)) < abs(sub(K().points[a], w)) - 1e-9 ? k : a), 0);
      const setup = (/** @type {string} */ k) => () => { c = k; i = k === 'circle' ? 2 : 11; }, now = () => `the dimension at $P$ is $${n()}$.`;
      const goals = fig.goals({
        state: () => [c, i],
        targets: [
          { goal: 'On the circle, find a point where $dx=0$ and $dy\\ne0$.', setup: setup('circle'), check: () => (c === 'circle' ? (n() === 1 && Math.abs(v()[1]) < 1e-9) || 'the relation contains $dy$.' : 'choose the circle.'), hint: 'The coefficient of $dy$ must be $0$.', why: 'The tangent is vertical there. If we move along the curve, $x$ does not change to first order, so $dx=0$. But $dy$ is not $0$, and it generates the space.' },
          { goal: 'Find a point where the space has the dimension $2$.', setup: setup('circle'), check: () => n() === 2 || now(), hint: 'Try the other curves, and look for a point where both derivatives of $f$ are $0$.', why: 'At $(0,0)$ both derivatives of $f$ are $0$, so there is no relation between $dx$ and $dy$. The point is singular.' },
          { goal: 'Find such a point on the circle.', setup: setup('circle'), impossible: true, check: () => (c === 'circle' ? now() : 'choose the circle.'), why: 'The relation is $2x\\,dx+2y\\,dy=0$. Both coefficients are $0$ only at $(0,0)$, and this point is not on the circle. So the circle is smooth.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which sums of xⁿdx have a primitive?
  powers: {
    height: 230,
    desc: 'Nine cells for the forms x to the n times dx with n from −4 to 4. The lit cells are the terms of a form ω. Below each lit cell stands if this term has a primitive in the chosen characteristic.',
    draw(fig) {
      const P = fig.plane(290, 62, 1, 270, 54, true); let p = 0; /** @type {number[]} */ let on = [0]; const change = () => { goals.update(); draw(); }, b = fig.choice('pw-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), bad = () => on.filter((n) => !hasPrimitive(n, p)), sorted = () => [...on].sort((x, y) => x - y);
      const term = (/** @type {number} */ n) => (n === 0 ? 'dx' : n === 1 ? 'x dx' : `x^{${num(n)}} dx`);
      function draw() {
        b(); fig.clear(); for (let n = -4; n <= 4; n++) { const x = -261 + 58 * (n + 4), lit = on.includes(n), good = hasPrimitive(n, p); cell(P, 'n' + n, `x to the ${n} times dx`, lit, corners(x, -6, 52, 52), `x^{${num(n)}}`, good ? 'green' : 'pink', () => { on = lit ? on.filter((m) => m !== n) : [...on, n]; change(); }); if (lit) P.text([x + 26, -26], good ? 'yes' : 'no', { ...THICK, ...mid(good ? 'green' : 'pink') }, 0, 5); }
        const s = sorted(); fig.write(290, 146, !s.length ? 'ω = 0' : s.length > 4 ? `ω has ${s.length} terms` : `ω = ${s.map(term).join(' + ')}`, THICK); fig.write(290, 174, p ? `in characteristic ${p}, so ${p} = 0` : 'in characteristic 0', mid('mute')); fig.write(290, 204, bad().length ? 'ω has no primitive' : 'ω has a primitive', { ...THICK, ...mid(bad().length ? 'pink' : 'green') });
      }
      const setup = (/** @type {number} */ q) => () => { p = q; on = [0]; }, need = (/** @type {number} */ q) => p !== q && `choose the characteristic $${q}$.`;
      const goals = fig.goals({
        state: () => [p, sorted()],
        targets: [
          { goal: 'Characteristic $0$: find a form with a pole at $0$ that has a primitive.', setup: setup(0), check: () => need(0) || (on.some((n) => n < 0) && !bad().length) || (bad().length ? 'one of the terms has no primitive.' : 'the form has no pole.'), hint: 'What is the derivative of $\\frac1x$?', why: 'For example $x^{-2}dx=d(-x^{-1})$. A pole alone is not the problem.' },
          { goal: 'Characteristic $3$: find a form without a pole that has no primitive.', setup: setup(3), check: () => need(3) || (on.length > 0 && on.every((n) => n >= 0) && bad().length > 0) || (bad().length ? 'the form has a pole.' : 'the form has a primitive.'), hint: 'The primitive of $x^ndx$ needs a division by $n+1$.', why: '$x^2dx$ would be $d\\bigl(\\frac{x^3}3\\bigr)$, but we cannot divide by $3=0$. In characteristic $3$ the derivative of $x^3$ is $0$.' },
          { goal: 'Characteristic $0$: find a form with the term $x^{-1}dx$ that has a primitive.', setup: setup(0), impossible: true, check: () => need(0) || (on.includes(-1) ? 'the term $x^{-1}dx$ has no primitive.' : 'the term $x^{-1}dx$ is missing.'), why: 'The derivative of a sum of powers $x^m$ is a sum of terms $m\\,x^{m-1}dx$. For the exponent $-1$ we need $m=0$, and then the coefficient is $0$. So no other terms can help. The logarithm is not a sum of powers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Forms on the overlap of the two charts of the projective line.
  overlap: {
    height: 250,
    desc: 'Nine cells for the forms x to the m times dx/x with m from −4 to 4, on the projective line without 0 and ∞. The terms with m > 0 have no pole at 0, the terms with m < 0 have no pole at ∞. The term with m = 0 has a pole at both points.',
    draw(fig) {
      const P = fig.plane(290, 62, 1, 270, 54, true); /** @type {number[]} */ let on = [2]; const change = () => { goals.update(); draw(); }, C = (/** @type {number} */ m) => (m > 0 ? 'yellow' : m < 0 ? 'blue' : 'pink'), term = (/** @type {number} */ m) => (m === 0 ? 'dx/x' : m === 1 ? 'dx' : m === 2 ? 'x dx' : `x^{${num(m - 1)}} dx`), list = (/** @type {(m: number) => boolean} */ f) => { const s = on.filter(f).sort((x, y) => x - y); return !s.length ? '0' : s.length > 2 ? `${s.length} terms` : s.map(term).join(' + '); };
      function draw() {
        fig.clear(); for (let m = -4; m <= 4; m++) { const x = -261 + 58 * (m + 4), lit = on.includes(m); cell(P, 'm' + m, term(m), lit, corners(x, -6, 52, 52), m ? `x^{${num(m)}}` : '1', C(m), () => { on = lit ? on.filter((k) => k !== m) : [...on, m]; change(); }); }
        P.text([0, -30], 'each cell is multiplied by dx/x', { 'font-size': 13, ...mid('mute') }, 0, 5);
        fig.write(290, 142, `no pole at 0: ${list((m) => m > 0)}`, mid('yellow')); fig.write(290, 170, `no pole at ∞: ${list((m) => m < 0)}`, mid('blue')); fig.write(290, 198, `rest: ${list((m) => m === 0)}`, mid('pink')); fig.write(290, 228, on.includes(0) ? 'the class is not 0' : 'the class is 0', { ...THICK, ...mid(on.includes(0) ? 'pink' : 'green') });
      }
      const setup = () => { on = [2]; }, now = () => `the class is ${on.includes(0) ? 'not ' : ''}$0$.`, both = () => on.some((m) => m <= 0) && on.some((m) => m >= 0) && on.length > 0;
      const goals = fig.goals({
        state: () => [[...on].sort()],
        targets: [
          { goal: 'Find a form with poles at $0$ and at $\\infty$ whose class is $0$.', setup, check: () => (both() && !on.includes(0)) || (both() ? now() : 'the form has no pole at one of the two points.'), hint: 'Take a yellow and a blue term.', why: 'Each term lives on one of the two charts. So the form is a difference of a form on $U_0$ and a form on $U_\\infty$.' },
          { goal: 'Find a form with at least two terms whose class is not $0$.', setup, check: () => (on.length > 1 && on.includes(0)) || (on.includes(0) ? 'the form has only one term.' : now()), hint: 'One of the cells is different.', why: 'The term $\\frac{dx}x$ stays, whatever we add. Two forms have the same class exactly if they have the same coefficient there.' },
          { goal: 'Find a form without the term $\\frac{dx}x$ whose class is not $0$.', setup, impossible: true, check: () => (on.includes(0) ? 'the form contains $\\frac{dx}x$.' : now()), why: 'All other terms come from one of the two charts. So the classes form a space of dimension $1$, with the generator $\\frac{dx}x$. The coefficient is the residue at $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The integrals of c₀dx/x + c₁dx/(x − 1) around three circles.
  periods: {
    height: 330,
    desc: 'On the left the complex plane without 0 and 1, a yellow circle around 0, a blue circle around 1 and a green circle around both. On the right the two coefficients of a form. Below stand the integrals of the form along the three circles.',
    draw(fig) {
      const P = fig.plane(140, 118, 56, 2, 1.9, true), Q = fig.plane(430, 118, 27, 4.1); /** @type {Pt} */ let c = [1, 1]; const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); P.path(corners(-2, -1.9, 4, 3.8), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); const s = 0.75; for (const [x, r, k, up] of /** @type {[number, number, string, string][]} */ ([[-s, 0.5, 'yellow', 'γ_0'], [s, 0.5, 'blue', 'γ_1'], [0, 1.36, 'green', 'γ']])) { P.ring([x, 0], r, { stroke: paint(k), 'stroke-width': 3 }); const q = /** @type {Pt} */ ([x, -r]); P.path([[q[0] - 0.1, q[1] + 0.1], q, [q[0] - 0.1, q[1] - 0.1]].map((w) => /** @type {Pt} */ ([w[0] + 0.05, w[1]])), { stroke: paint(k), 'stroke-width': 3 }); P.text([x, r], up, { ...THICK, ...mid(k) }, 0, -9); }
        for (const [x, t] of /** @type {[number, string][]} */ ([[-s, '0'], [s, '1']])) { P.dot([x, 0], 4, paint('pink')); P.text([x, 0], t, { 'font-size': 13 }, 9, 5); }
        Q.text([3.6, 0], 'c_0', { ...THICK, ...mid('mute') }, 0, 19); Q.text([0, 3.65], 'c_1', { ...THICK, ...mid('mute') }, 16, 5); Q.drag('c', 'the point (c0, c1)', c, { step: 1, color: paint('pink'), say: (/** @type {Pt} */ v) => `(${num(v[0])}, ${num(v[1])})`, ok: (/** @type {Pt} */ v) => v.every((x) => Math.abs(x) <= 3) }, (/** @type {Pt} */ v) => { c = v; change(); });
        const w = signed(c[0], ' dx/x', true) + signed(c[1], ' dx/(x − 1)', !c[0]); fig.write(290, 256, `ω = ${w || '0'}`, THICK); fig.write(290, 284, `∫ over γ_0: ${turns(c[0])},   over γ_1: ${turns(c[1])}`); fig.write(290, 312, `∫ over γ: ${turns(c[0] + c[1])}`, { ...THICK, ...mid('green') });
      }
      const setup = () => { c = [1, 1]; }, now = () => `the three integrals are $${[c[0], c[1], c[0] + c[1]].map((k) => (k ? `${2 * k}\\pi i` : '0')).join(',\\ ')}$.`;
      const goals = fig.goals({
        state: () => [c],
        targets: [
          { goal: 'Find a form $\\omega\\ne0$ whose integral over the green circle is $0$.', setup, check: () => (c[0] !== 0 && c[0] + c[1] === 0) || now(), hint: 'The green circle goes once around both points.', why: 'The green circle is $\\gamma_0+\\gamma_1$ in homology. For $c_1=-c_0$ the two residues cancel. Such a form is $\\frac{dx}{x-1}-\\frac{dx}x=\\frac{dx}{x(x-1)}$. It has no pole at $\\infty$.' },
          { goal: 'Make the integral over $\\gamma_0$ equal to $-2\\pi i$ and the one over $\\gamma$ equal to $4\\pi i$.', setup, check: () => (c[0] === -1 && c[1] === 3) || now(), hint: 'First find $c_0$, then $c_1$.', why: 'The integrals over $\\gamma_0$ and $\\gamma_1$ can have any two values. So they give an isomorphism from the classes of forms to $\\mathbb C^2$.' },
          { goal: 'Find a form $\\omega\\ne0$ for which all three integrals are $0$.', setup, impossible: true, check: () => (c[0] || c[1] ? now() : '$\\omega=0$.'), why: 'The integrals over $\\gamma_0$ and $\\gamma_1$ are $2\\pi i\\,c_0$ and $2\\pi i\\,c_1$. If both are $0$, then $\\omega=0$. A form without periods has a primitive.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A real class on a torus and its part of type (1, 0).
  line: {
    height: 330,
    desc: 'On the left the number τ in the upper half plane, which gives the torus. On the right a class with the integer values m and n on the two circles of the torus. Below stands the number c for which the class is c dz plus its complex conjugate.',
    draw(fig) {
      const P = fig.plane(140, 118, 55, 2.35, 1.9, true), Q = fig.plane(430, 118, 27, 4.1); /** @type {Pt} */ let t = [0, 1]; /** @type {Pt} */ let v = [1, 1]; const change = () => { goals.update(); draw(); }, up = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], z[1] - 1.1]), c = () => part(t, v);
      function draw() {
        fig.clear(); P.path(corners(-2.35, -1.9, 4.7, 3.8), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (let i = -2; i <= 2; i++) P.path([[i, -1.1], [i, 1.9]], { stroke: paint('line'), 'stroke-width': 0.7 }); for (const y of [-0.1, 0.9]) P.path([[-2.35, y], [2.35, y]], { stroke: paint('line'), 'stroke-width': 0.7 }); P.path([[-2.35, -1.1], [2.35, -1.1]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        P.path([up([0, 0]), up([1, 0]), up([1 + t[0], t[1]]), up(t)].filter((z) => Math.abs(z[0]) <= 2.35).length === 4 ? [up([0, 0]), up([1, 0]), up([1 + t[0], t[1]]), up(t)] : [up([0, 0]), up([1, 0]), up(t)], { close: 1, stroke: paint('blue'), 'stroke-width': 1.5, fill: wash('blue', 12) }); for (const [x, s] of /** @type {[number, string][]} */ ([[0, '0'], [1, '1']])) P.text([x, -1.1], s, { 'font-size': 13, ...mid('mute') }, 0, 18);
        P.drag('τ', 'the number τ', up(t), { step: [0.5, 0.25], color: paint('yellow'), say: () => fmt(t), ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 2 && z[1] > -0.8 && z[1] < 1, by: (/** @type {Pt} */ d) => { const w = /** @type {Pt} */ ([t[0] + d[0] / 2, t[1] + d[1] / 2]); return up(Math.abs(w[0]) <= 2 && w[1] >= 0.5 && w[1] <= 2 ? w : t); } }, (/** @type {Pt} */ z) => { t = [z[0], Math.max(0.5, Math.min(2, Math.round((z[1] + 1.1) * 2) / 2))]; change(); });
        P.text(up(t), 'τ', THICK, t[0] < -1.5 ? 16 : -16, t[0] < -1.5 ? -8 : 5); Q.text([3.6, 0], 'm', { ...THICK, 'font-style': 'italic', ...mid('mute') }, 0, 18); Q.text([0, 3.65], 'n', { ...THICK, 'font-style': 'italic', ...mid('mute') }, -14, 5); Q.drag('v', 'the class (m, n)', v, { step: 1, color: paint('green'), say: (/** @type {Pt} */ w) => `(${num(w[0])}, ${num(w[1])})`, ok: (/** @type {Pt} */ w) => w.every((x) => Math.abs(x) <= 3) }, (/** @type {Pt} */ w) => { v = w; change(); });
        fig.write(290, 256, `τ = ${fmt(t)},   (m, n) = (${num(v[0])}, ${num(v[1])})`, THICK); fig.write(290, 284, 'the class is c dz + its conjugate'); fig.write(290, 312, `with c = ${fmt(c(), 3)}`, { ...THICK, ...mid('green') });
      }
      const setup = () => { t = [0, 1]; v = [1, 1]; }, tex = () => fmt(c(), 3).replace(/−/g, '-'), now = () => `$c=${tex()}$.`;
      const goals = fig.goals({
        state: () => [t, v],
        targets: [
          { goal: 'Make $c$ a real number, with $n\\ne0$.', setup, check: () => (v[1] !== 0 && v[0] !== 0 && Math.abs(c()[1]) < 1e-9) || (v[1] ? now() : '$n=0$.'), hint: 'Move $\\tau$ to the right.', why: 'If $c$ is real, the class is $c(dz+d\\bar z)=2c\\,dx$. Its values are $m=2c$ and $n=2c\\operatorname{Re}\\tau$. So we need $n=m\\operatorname{Re}\\tau$.' },
          { goal: 'Make $c$ purely imaginary, but not $0$.', setup, check: () => (v[0] === 0 && v[1] !== 0) || now(), hint: 'The first value is $m=c+\\bar c$.', why: 'Then $m=0$, and the class is a multiple of $dy$. The same class has another $c$ if we change the height of $\\tau$: the integers $m$ and $n$ do not know the complex structure, but $c$ does.' },
          { goal: 'Find a class $(m,n)\\ne(0,0)$ with $c=0$.', setup, impossible: true, check: () => (v[0] || v[1] ? now() : '$(m,n)=(0,0)$.'), why: 'The class is $c\\,dz+\\bar c\\,d\\bar z$. If $c=0$, then also $\\bar c=0$, and the class is $0$. So the line of $dz$ and the line of $d\\bar z$ together give the whole space, and neither of them contains a real class other than $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Hodge diamond of a surface.
  diamond: {
    height: 300,
    desc: 'The nine Hodge numbers of a surface in a diamond. The numbers at the top and at the bottom are 1. The rows give the Betti numbers. The figure tests the symmetry under complex conjugation, left and right, and the symmetry of Serre duality, a half turn.',
    draw(fig) {
      const P = fig.plane(150, 145, 1, 136, 136, true), start = () => [[1, 0, 0], [0, 0, 0], [0, 0, 1]]; let h = start(); const change = () => { goals.update(); draw(); }, H = () => hodge(h), good = () => H().mirror && H().serre;
      function draw() {
        fig.clear(); for (const p of [0, 1, 2]) for (const q of [0, 1, 2]) { const x = 54 * (p - q), y = 52 * (2 - p - q), fixed = p === q && p !== 1; cell(P, `h${p}${q}`, `the Hodge number h ${p} ${q}: ${h[p][q]}`, null, corners(x - 23, y - 21, 46, 42), String(h[p][q]), p === q ? 'green' : p + q === 2 ? 'violet' : 'blue', fixed ? null : () => { h = h.map((r, i) => r.map((v, j) => (i === p && j === q ? (v + 1) % 5 : v))); change(); }); }
        const r = H(), l = lines(fig, 316); l(60, `Betti numbers: ${r.b.join(', ')}`, BOLD); l(96, `left = right: ${r.mirror ? 'yes' : 'no'}`, bold(r.mirror ? 'green' : 'pink')); l(122, `same after a half turn: ${r.serre ? 'yes' : 'no'}`, bold(r.serre ? 'green' : 'pink')); l(162, 'violet: h^{0,2}, h^{2,0}', { ...START, ...mid('violet') }); l(188, 'blue: b_1 and b_3', { ...START, ...mid('blue') }); l(214, 'middle: h^{1,1}', { ...START, ...mid('green') });
      }
      const now = () => (good() ? `the Betti numbers are $${H().b.join(',\\ ')}$.` : `${H().mirror ? 'the half turn' : 'the reflection'} changes the diamond.`), setup = () => { h = start(); };
      const goals = fig.goals({
        state: () => [h],
        targets: [
          { goal: 'Make the diamond of the projective plane. Its Betti numbers are $1,0,1,0,1$.', setup, check: () => (good() && H().b.join() === '1,0,1,0,1') || now(), hint: 'The number in the middle belongs to $b_2$.', why: 'The class of a line generates $H^2$, and it has the type $(1,1)$. For every projective surface $h^{1,1}$ is at least $1$.' },
          { goal: 'Make a diamond with $b_1=4$, $b_2=6$ and $h^{2,0}=1$.', setup, check: () => (good() && H().b[1] === 4 && H().b[2] === 6 && h[2][0] === 1) || now(), hint: 'By the symmetries $b_1=2h^{1,0}$ and $b_2=2h^{2,0}+h^{1,1}$.', why: 'This is the diamond of a torus $\\mathbb C^2/\\Lambda$, with $h^{1,0}=2$ and $h^{1,1}=4$. The forms $dz_1,dz_2$ and their conjugates generate everything.' },
          { goal: 'Make a diamond with both symmetries in which $b_1$ is odd.', setup, impossible: true, check: () => now(), why: '$b_1=h^{1,0}+h^{0,1}=2h^{1,0}$ is even. So a compact complex surface with $b_1=1$, for example a Hopf surface, is not a projective variety.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Reducing a form on y² = x³ − x by exact forms.
  reduce: {
    height: 260,
    desc: 'Five cells with the coefficients of a form on the curve y² = x³ − x, as a sum of the forms x to the k times dx/y with k from 0 to 4. The buttons subtract a multiple of the exact forms d(y), d(xy) and d(x²y).',
    draw(fig) {
      const P = fig.plane(290, 62, 1, 220, 54, true); let from = 3, c = [0, 0, 0, 1, 0]; const load = (/** @type {number} */ n) => { from = n; c = c.map((_, k) => +(k === n)); }, change = () => { goals.update(); draw(); }, b = fig.choice('re-n', () => from, (/** @type {string} */ v) => { load(+v); change(); }); fig.press('re-d', (/** @type {string} */ v) => { c = reduce(c, +v); change(); });
      const only = (/** @type {number} */ n) => c.every((x, k) => (k === n ? x !== 0 : x === 0)), name = (/** @type {number} */ k) => (k === 0 ? 'dx/y' : k === 1 ? 'x dx/y' : `x^${k} dx/y`);
      function draw() {
        b(); fig.clear(); c.forEach((x, k) => { const X = -215 + 88 * k; cell(P, '', '', x !== 0, corners(X, -8, 78, 54), fraction(x), k < 2 ? 'green' : 'yellow', null); P.text([X + 39, -30], name(k), { 'font-size': 13, ...mid('mute') }, 0, 5); });
        fig.write(290, 146, `we start with ${name(from)}`, THICK); fig.write(290, 176, 'the class does not change', mid('mute')); const s = c.map((x, k) => (x ? `${x === 1 ? '' : `${fraction(x)} · `}${name(k)}` : '')).filter(Boolean).join(' + ').replace(/\+ −/g, '− '); fig.write(290, 206, s ? `now: ${s}` : 'now: 0', { ...THICK, ...mid(c.slice(2).some(Boolean) ? 'yellow' : 'green') });
      }
      const need = (/** @type {number} */ n) => from !== n && `start with $${n === 1 ? 'x' : `x^${n}`}\\,\\frac{dx}y$.`, now = () => (c.slice(2).some(Boolean) ? 'there is still a term with $x^2$ or higher.' : 'only the first two cells are left.');
      const goals = fig.goals({
        state: () => [from, c],
        targets: [
          { goal: 'Write $x^3\\frac{dx}y$ as a multiple of $x\\frac{dx}y$ plus an exact form.', setup: () => load(3), check: () => need(3) || only(1) || now(), hint: 'Which exact form contains $x^3\\frac{dx}y$?', why: '$d(xy)=\\bigl(\\frac52x^3-\\frac32x\\bigr)\\frac{dx}y$, so $x^3\\frac{dx}y$ has the same class as $\\frac35x\\frac{dx}y$.' },
          { goal: 'Write $x^4\\frac{dx}y$ as a multiple of $\\frac{dx}y$ plus an exact form.', setup: () => load(4), check: () => need(4) || only(0) || now(), hint: 'Two steps are needed. Begin with the highest power.', why: 'First $d(x^2y)$ gives $\\frac57x^2\\frac{dx}y$, then $d(y)$ gives $\\frac5{21}\\frac{dx}y$. In the same way we reduce every power of $x$.' },
          { goal: 'Remove $x\\frac{dx}y$ completely.', setup: () => load(1), impossible: true, check: () => need(1) || now(), why: 'Every $d(x^ny)$ has a term with $x^{n+2}$, so a combination of these forms always contains $x^2$ or a higher power. The classes of $\\frac{dx}y$ and $x\\frac{dx}y$ are independent, and $H^1$ has the dimension $2$, as for every torus.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
