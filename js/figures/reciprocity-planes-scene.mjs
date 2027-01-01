// ABOUTME: The figures of the page on the Langlands program: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/reciprocity-planes.mjs for the live figures.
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
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** The primes up to 113. */
export const PRIMES = range(2, 113).filter((p) => range(2, Math.floor(Math.sqrt(p))).every((d) => p % d));
/** The coefficients up to q^M of q · ∏ (1 − qⁿ)ᵏ (1 − q^(Nn))ᵏ. @param {number} N @param {number} k @param {number} M */
export const product = (N, k, M) => { const c = range(0, M).map((i) => (i === 1 ? 1 : 0)); for (const s of [1, N]) for (let n = s; n <= M; n += s) for (let r = 0; r < k; r++) for (let i = M; i >= n; i--) c[i] -= c[i - n]; return c; };
/** The coefficients of the form of level 23 and of the form of level 11. */
export const F23 = product(23, 1, 113), F11 = product(11, 2, 37);
/** The zeros of x³ − x − 1 modulo p. @param {number} p */
export const zeros = (p) => range(0, p - 1).filter((x) => mod(x * x * x - x - 1, p) === 0);
/** The coefficients 1, a, … of 1 / (1 − 2 cos(t) x + x²). @param {number} t @param {number} n */
export const series = (t, n) => { const c = [1, 2 * Math.cos(t)]; for (let i = 2; i <= n; i++) c.push(2 * Math.cos(t) * c[i - 1] - c[i - 2]); return c; };
/** May N send the eigenvalue pᵃ to pᵇ? @param {number} a @param {number} b */
export const allowed = (a, b) => b === a + 1;
/** The values at the odd prime p of the four characters modulo 8. @param {string} k @param {number} p */
export const chi = (k, p) => ({ 1: 1, i: p % 4 === 1 ? 1 : -1, r: p % 8 === 1 || p % 8 === 7 ? 1 : -1, s: p % 8 === 1 || p % 8 === 3 ? 1 : -1 }[k] ?? 0);
/** The local signs of a number a ≠ 0 with |a| < 23: for 2, 3, 5, 7, 11, 13, 17, 19 and for the sign. @param {number} a */
export const signs = (a) => { let u = Math.abs(a); while (u % 2 === 0) u /= 2; if (a < 0) u = -u; return [mod(u, 4) === 1 ? 1 : -1, ...[3, 5, 7, 11, 13, 17, 19].map((p) => { let k = 0, x = Math.abs(a); while (x % p === 0) { x /= p; k++; } return p % 4 === 3 && k % 2 ? -1 : 1; }), Math.sign(a)]; };
/** The solutions of y² + y = x³ − x² modulo p. @param {number} p */
export const curve = (p) => range(0, p - 1).flatMap((x) => range(0, p - 1).filter((y) => mod(y * y + y - x * x * x + x * x, p) === 0).map((y) => [x, y]));
/** The angles of the eigenvalues of Symᵏ. @param {number} t @param {number} k */
export const power = (t, k) => range(0, k).map((i) => (k - 2 * i) * t);
/** The bound for |α| that Symᵏ gives. @param {number} p @param {number} k */
export const bound = (p, k) => p ** (1 / (2 * k));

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
const big = (/** @type {number | bigint} */ x) => String(x).replace('-', '−').replace(/\B(?=(\d{3})+$)/g, ' '), frac = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return a === 0 ? '0' : b / x === 1 ? String(a / x) : `${a / x}/${b / x}`; };
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
const sup = (/** @type {number | string} */ n) => [...String(n)].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])).join('');
export const FIGURES = {
  // Do two different recipes give the same numbers?
  zeros: {
    height: 300, last: 250,
    desc: 'A circle with p points, some of them marked, and a coefficient next to it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'lp-p', 2, () => change()); const change = () => { goals.update(); draw(); }, p = () => PRIMES[S.v], z = () => zeros(p());
      function draw() {
        S.show(String(p())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ b, /** @type {number} */ q) => { const a = Math.PI / 2 - (2 * Math.PI * b) / p(); return /** @type {Pt} */ ([q * Math.cos(a), q * Math.sin(a)]); }; ring(P, [0, 0], 86, { fill: 'none', stroke: paint('line') }); for (const x of range(0, p() - 1)) { const on = z().includes(x); P.dot(at(x, 86), on ? 6.5 : p() > 60 ? 1.8 : 2.8, paint(on ? 'yellow' : 'mute')); if (on || !x) P.text(at(x, 107), String(x), { ...SMALL, 'font-size': 13 }, 0, 4); } P.text([0, 0], `mod ${p()}`, { ...SMALL, 'font-size': 14 }, 0, 4);
        const l = lines(fig, 312), c = F23[p()], n = z().length; l(48, `p = ${p()}`, BOLD); l(72, n === 1 ? '1 zero' : `${n} zeros`, bold('yellow')); l(108, `coefficient of qᵖ: ${neg(c)}`, bold('blue')); if (p() === 23) l(142, 'p = 23 is an exception', bold('mute')); else l(142, n === c + 1 ? 'zeros = coefficient + 1' : 'they do not fit', bold(n === c + 1 ? 'green' : 'pink'));
      }
      const start = () => { S.v = 2; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a prime with the coefficient $2$.', setup: start, check: () => (F23[p()] === 2 || `the coefficient is $${F23[p()]}$.`), why: '$p=59$ or $p=101$. For these primes the polynomial has three zeros.' },
          { goal: 'Find a prime above $50$ with the coefficient $-1$.', setup: start, check: () => (p() < 50 ? 'take a larger prime.' : F23[p()] === -1 || `the coefficient is $${F23[p()]}$.`), why: 'For example $p=71$. The polynomial has no zero modulo such a prime.' },
          { goal: 'Find a prime other than $23$ for which the number of zeros is not the coefficient plus $1$.', setup: start, impossible: true, check: () => (p() === 23 ? 'take another prime.' : 'both numbers fit.'), why: 'This is a theorem. It holds for all primes except $23$, and it is an example of the idea of this page.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which numbers follow from the first one?
  factor: {
    height: 300, last: 250,
    desc: 'A row of bars above and below a line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'lp-t', 5, () => change()); const change = () => { goals.update(); draw(); }, t = () => (S.v * Math.PI) / 24, c = () => series(t(), 7), eq = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) < 1e-9;
      function draw() {
        S.show(`${dec(S.v * 7.5, 1)}°`); fig.clear(); frame(P, 142, 126); const u = 104 / Math.max(3, ...c().map(Math.abs)); c().forEach((v, i) => { const x = -112 + 32 * i; if (Math.abs(v) > 1e-9) P.path(corners(x - 11, 0, 22, u * v), { close: 1, fill: paint(v > 0 ? 'blue' : 'pink'), stroke: 'none' }); P.text([x, v > 0 ? -12 : 12], String(i), { ...SMALL }, 0, 4); }); P.path([[-134, 0], [134, 0]], { stroke: paint('mute'), 'stroke-width': 1.4 });
        const l = lines(fig, 312), f = (/** @type {number} */ x) => dec(Math.abs(x) < 1e-9 ? 0 : x, 2); l(48, 'α = eⁱᵗ, β = 1/α', START); l(84, `a(p) = ${f(c()[1])}`, bold('yellow')); l(108, `a(p²) = ${f(c()[2])}`, BOLD); l(132, `a(p³) = ${f(c()[3])}`, BOLD);
      }
      const start = () => { S.v = 5; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find an angle with $a(p^2)=0$.', setup: start, check: () => (eq(c()[2], 0) || '$a(p^2)$ is not $0$.'), why: '$t=60^\\circ$ or $120^\\circ$. Because $a(p^2)=a(p)^2-1$, we need $a(p)=\\pm1$.' },
          { goal: 'Find an angle for which $a(p),a(p^2),a(p^3),\\dots$ is the sequence $0,-1,0,1,0,\\dots$', setup: start, check: () => (eq(c()[1], 0) || '$a(p)$ is not $0$.'), why: '$t=90^\\circ$, so $\\alpha=i$ and $\\beta=-i$. The one number $a(p)=0$ determines all others.' },
          { goal: 'Find an angle with $a(p^2)\\lt-1$.', setup: start, impossible: true, check: () => '$a(p^2)$ is not less than $-1$.', why: '$a(p^2)=a(p)^2-1$, and a square is not negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When can there be a second matrix?
  chain: {
    height: 300, last: 250,
    desc: 'Three points on a line of exponents, with arrows between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = [0, 1, 2].map((i) => slider(fig, `lp-e${i}`, [0, 0, 2][i], () => { arrows = arrows.filter(([a, b]) => allowed(S[a].v, S[b].v)); last = ''; change(); })), D = [[0, 1], [1, 2]]; let arrows = /** @type {number[][]} */ ([]), last = ''; const change = () => { goals.update(); draw(); }; fig.press('lp-k', (/** @type {string} */ k) => { const [a, b] = D[+k], on = arrows.some(([x]) => x === a); last = ''; if (on) arrows = arrows.filter(([x]) => x !== a); else if (allowed(S[a].v, S[b].v)) arrows = [...arrows, [a, b]]; else last = 'this arrow is not allowed'; change(); });
      function draw() {
        S.forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ i) => /** @type {Pt} */ ([-100 + 100 * i, -70 + 32 * (S[i].v + 1)]); for (const y of range(-1, 4)) { const Y = -70 + 32 * (y + 1); P.path([[-112, Y], [134, Y]], { stroke: paint('line') }); P.text([-128, Y], y === 0 ? '1' : y === 1 ? 'p' : `p${sup(y)}`, { ...SMALL, 'font-size': 13 }, 0, 4); } for (const [a, b] of arrows) go(P, at(a), at(b), 16, 'yellow', 3); [0, 1, 2].forEach((i) => { disk(P, at(i), `e${'₁₂₃'[i]}`, true, 'blue'); });
        const l = lines(fig, 312), n = arrows.length; l(48, `F: ${S.map((s) => (s.v === 0 ? '1' : s.v === 1 ? 'p' : `p${sup(s.v)}`)).join(', ')}`, bold('blue')); l(84, ['N = 0', 'N ≠ 0, N² = 0', 'N² ≠ 0, N³ = 0'][n], bold('yellow')); l(120, `blocks: ${['1 + 1 + 1', '2 + 1', '3'][n]}`, BOLD); if (last) l(150, last, bold('mute'));
      }
      const start = () => { S.forEach((s, i) => { s.v = [0, 0, 2][i]; }); arrows = []; last = ''; };
      const goals = fig.goals({
        state: () => [...S.map((s) => s.v), arrows.length, last.length],
        targets: [
          { goal: 'Make $N\\ne0$.', setup: start, check: () => (arrows.length > 0 || '$N$ is $0$.'), why: 'The arrow goes from an eigenvalue $\\lambda$ to the eigenvalue $p\\lambda$.' },
          { goal: 'Make $N^2\\ne0$.', setup: start, check: () => (arrows.length === 2 || '$N^2$ is $0$.'), why: 'The eigenvalues are $\\lambda,p\\lambda,p^2\\lambda$. This is one block of size $3$.' },
          { goal: 'Take three equal eigenvalues and make $N\\ne0$.', setup: start, impossible: true, check: () => (S[0].v !== S[1].v || S[1].v !== S[2].v ? 'the eigenvalues are not equal.' : '$N$ is $0$.'), why: '$N$ sends an eigenvector with the eigenvalue $\\lambda$ to $0$ or to one with the eigenvalue $p\\lambda$. Here there is no such eigenvector.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many primes tell two characters apart?
  tell: {
    height: 300, last: 250,
    desc: 'A table with signs. Two rows are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'lp-q', 8, () => change()); let u = '1', v = 'i'; const change = () => { goals.update(); draw(); }, Q = PRIMES.slice(1, 13), K = ['1', 'i', 'r', 's'], p = () => Q[S.v], eq = () => chi(u, p()) === chi(v, p()), showU = fig.choice('lp-u', () => u, (/** @type {string} */ x) => { u = x; change(); }), showV = fig.choice('lp-v', () => v, (/** @type {string} */ x) => { v = x; change(); });
      function draw() {
        S.show(String(p())); showU(); showV(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ i) => -100 + 20 * i, Y = (/** @type {number} */ j) => 62 - 42 * j; P.path(corners(X(S.v) - 10, -92, 20, 196), { close: 1, fill: wash('yellow', 26), stroke: 'none' }); K.forEach((k, j) => { P.text([-126, Y(j)], `χ${['₁', '₂', '₃', '₄'][j]}`, { ...SMALL, 'font-size': 15, fill: paint(k === u || k === v ? 'yellow' : 'mute') }, 0, 4); Q.forEach((q, i) => { const s = chi(k, q); P.dot([X(i), Y(j)], k === u || k === v ? 7 : 4, paint(s > 0 ? 'green' : 'pink')); }); }); Q.forEach((q, i) => P.text([X(i), 92], String(q), { ...SMALL }, 0, 4));
        const l = lines(fig, 312), n = Q.filter((q) => chi(u, q) === chi(v, q)).length; l(48, `p = ${p()}`, BOLD); l(72, eq() ? 'the two values agree' : 'the two values differ', bold(eq() ? 'green' : 'pink')); l(108, `they agree at ${n} of 12 primes`, BOLD);
      }
      const start = () => { S.v = 8; u = '1'; v = 'i'; };
      const goals = fig.goals({
        state: () => [S.v, u.charCodeAt(0), v.charCodeAt(0)],
        targets: [
          { goal: 'Find a prime at which all four characters agree.', setup: start, check: () => (K.every((k) => chi(k, p()) === 1) || 'they do not all agree.'), why: '$p=17$ or $p=41$. These primes leave the remainder $1$ modulo $8$.' },
          { goal: 'Find a prime at which $\\chi_1$ and $\\chi_4$ agree, but $\\chi_2$ is different.', setup: start, check: () => (chi('s', p()) !== 1 ? '$\\chi_1$ and $\\chi_4$ do not agree.' : chi('i', p()) === -1 || '$\\chi_2$ is the same.'), why: '$p=3$, $11$ or $19$. These primes leave the remainder $3$ modulo $8$.' },
          { goal: 'Choose two different characters that agree at all $12$ primes.', setup: start, impossible: true, check: () => (u === v ? 'choose two different characters.' : 'they differ at some prime.'), why: 'Two different ones differ for half of all remainders modulo $8$. In general, two different irreducible representations always differ at infinitely many primes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many signs can be negative?
  product: {
    height: 300, last: 250,
    desc: 'Nine signs in a row, for eight primes and for the real numbers.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'lp-a', 22, () => change()), of = (/** @type {number} */ i) => (i < 22 ? i - 22 : i - 21); const change = () => { goals.update(); draw(); }, a = () => of(S.v), s = () => signs(a()), n = () => s().filter((x) => x < 0).length;
      function draw() {
        S.show(neg(a())); fig.clear(); frame(P, 142, 126); ['2', '3', '5', '7', '11', '13', '17', '19', 'ℝ'].forEach((t, i) => { const X = -116 + 29 * i, on = s()[i] < 0; P.dot([X, 0], 11.5, paint(on ? 'pink' : 'green'), {}); P.text([X, 0], on ? '−' : '+', { ...NUM, 'font-size': 18, fill: 'var(--on-accent)' }, 0, 5); P.text([X, -34], t, { ...SMALL, 'font-size': 14 }, 0, 4); });
        const l = lines(fig, 312); l(48, `a = ${neg(a())}`, BOLD); l(84, `negative signs: ${n()}`, bold('pink')); l(120, 'the product of all signs is 1', bold('green'));
      }
      const start = () => { S.v = 22; };
      const goals = fig.goals({
        state: () => [a()],
        targets: [
          { goal: 'Find an $a$ with exactly four negative signs.', setup: start, check: () => (n() === 4 || `there are $${n()}$.`), why: '$a=-21$. The signs for $2$, $3$ and $7$ and the sign of $a$ are negative.' },
          { goal: 'Find a positive $a$ with exactly two negative signs.', setup: start, check: () => (a() < 0 ? 'take a positive $a$.' : n() === 2 || `there are $${n()}$.`), why: 'For example $a=3$. The signs for $3$ and for $2$ are negative.' },
          { goal: 'Find an $a$ with exactly one negative sign.', setup: start, impossible: true, check: () => `there are $${n()}$.`, why: 'The product of all signs is $1$. So this character of the ideles is trivial on all rational numbers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can one series count all solutions?
  curve: {
    height: 300, last: 250,
    desc: 'A square of p times p points, the solutions of an equation are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'lp-c', 2, () => change()); const change = () => { goals.update(); draw(); }, p = () => PRIMES[S.v], n = () => curve(p()).length + 1;
      function draw() {
        S.show(String(p())); fig.clear(); frame(P, 142, 126); const u = 210 / p(), at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-105 + u * (x + 0.5), -105 + u * (y + 0.5)]); P.path(corners(-105, -105, 210, 210), { close: 1, fill: 'none', stroke: paint('line') }); if (p() < 20) for (const x of range(0, p() - 1)) for (const y of range(0, p() - 1)) P.dot(at(x, y), 1.6, paint('mute')); for (const [x, y] of curve(p())) P.dot(at(x, y), Math.max(3, Math.min(6.5, 0.32 * u)), paint('yellow'));
        const l = lines(fig, 312), c = F11[p()]; l(48, `p = ${p()}`, BOLD); l(72, `points: ${n() - 1} + 1 = ${n()}`, bold('yellow')); l(108, `coefficient of qᵖ: ${neg(c)}`, bold('blue')); if (p() === 11) l(142, 'p = 11 is an exception', bold('mute')); else l(142, `${p()} + 1 ${c < 0 ? '+' : '−'} ${Math.abs(c)} = ${p() + 1 - c}`, bold('green'));
      }
      const start = () => { S.v = 2; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a prime with exactly $p+1$ points.', setup: start, check: () => (p() === 11 ? 'take another prime.' : n() === p() + 1 || `there are $${n()}$ points, and $p+1=${p() + 1}$.`), why: '$p=19$ or $p=29$. There the coefficient is $0$.' },
          { goal: 'Find a prime above $20$ with fewer than $p-4$ points.', setup: start, check: () => (p() < 20 ? 'take a larger prime.' : n() < p() - 4 || `there are $${n()}$ points.`), why: '$p=31$ has the coefficient $7$ and $25$ points. The coefficient cannot be larger than $2\\sqrt{31}=11.1\\dots$' },
          { goal: 'Find a prime other than $11$ for which the number of points is not a multiple of $5$.', setup: start, impossible: true, check: () => (p() === 11 ? 'take another prime.' : `there are $${n()}$ points.`), why: 'The curve has five rational points that form a group. They stay different modulo each $p\\ne11$. So the number of points is always a multiple of $5$, and the coefficients satisfy $a_p\\equiv p+1$ modulo $5$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What happens to the eigenvalues?
  power: {
    height: 300, last: 250,
    desc: 'A circle with the eigenvalues of a symmetric power.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'lp-s', 5, () => change()), T = slider(fig, 'lp-n', 1, () => change()); const change = () => { goals.update(); draw(); }, t = () => (S.v * Math.PI) / 24, k = () => T.v, tr = () => power(t(), k()).reduce((a, x) => a + Math.cos(x), 0);
      function draw() {
        S.show(`${dec(S.v * 7.5, 1)}°`); T.show(String(k())); fig.clear(); frame(P, 142, 126); axes(P, 126, 116); ring(P, [0, 0], 92, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); const seen = /** @type {Record<string, number>} */ ({}); for (const a of power(t(), k())) { const x = 92 * Math.cos(a), y = 92 * Math.sin(a), q = `${Math.round(x)},${Math.round(y)}`; seen[q] = (seen[q] ?? 0) + 1; P.dot([x, y], 6, paint('blue')); } for (const [q, n] of Object.entries(seen)) if (n > 1) { const [x, y] = q.split(',').map(Number); P.text([x * 0.8, y * 0.8 + (Math.abs(y) < 5 ? 12 : 0)], `${n}×`, { ...SMALL, 'font-size': 14 }, 0, 4); } P.path([[(92 * tr()) / (k() + 1), -8], [(92 * tr()) / (k() + 1), 8]], { stroke: paint('yellow'), 'stroke-width': 4 });
        const l = lines(fig, 312), v = tr(); l(48, `size of the matrix: ${k() + 1}`, BOLD); l(84, `trace: ${dec(Math.abs(v) < 1e-9 ? 0 : v, 2)}`, bold('yellow')); l(108, `largest possible: ${k() + 1}`, START);
      }
      const start = () => { S.v = 5; T.v = 1; };
      const goals = fig.goals({
        state: () => [S.v, k()],
        targets: [
          { goal: 'Take $\\operatorname{Sym}^2$ and find an angle with the trace $-1$.', setup: start, check: () => (k() !== 2 ? 'take $\\operatorname{Sym}^2$.' : Math.abs(tr() + 1) < 1e-9 || 'the trace is not $-1$.'), why: '$t=90^\\circ$. The eigenvalues are $-1,1,-1$.' },
          { goal: 'Take $\\operatorname{Sym}^3$ and find an angle that is not $90^\\circ$ with the trace $0$.', setup: start, check: () => (k() !== 3 ? 'take $\\operatorname{Sym}^3$.' : S.v === 12 ? 'take an angle that is not $90^\\circ$.' : Math.abs(tr()) < 1e-9 || 'the trace is not $0$.'), why: '$t=45^\\circ$ or $135^\\circ$. The four eigenvalues form a square.' },
          { goal: 'Find an angle and a power with $n\\ge1$ for which the trace is larger than $n+1$.', setup: start, impossible: true, check: () => 'the trace is not larger.', why: 'All $n+1$ eigenvalues have the absolute value $1$, so their sum is at most $n+1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How do all powers together give a sharp bound?
  bound: {
    height: 300, last: 250,
    desc: 'Two circles around 0 with a ring between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'lp-m', 1, () => change()); let q = '7'; const change = () => { goals.update(); draw(); }, k = () => S.v, b = () => bound(+q, k()), showQ = fig.choice('lp-b', () => q, (/** @type {string} */ v) => { q = v; change(); });
      function draw() {
        S.show(String(k())); showQ(); fig.clear(); frame(P, 142, 126); const u = 43; ring(P, [0, 0], u * b(), { fill: wash('pink', 34), stroke: paint('pink'), 'stroke-width': 1.6 }); ring(P, [0, 0], u / b(), { fill: 'var(--inset)', stroke: paint('pink'), 'stroke-width': 1.6 }); ring(P, [0, 0], u, { fill: 'none', stroke: paint('green'), 'stroke-width': 2.4 }); P.dot([0, 0], 3, paint('mute'));
        const l = lines(fig, 312); l(48, `p = ${q}, n = ${k()}`, BOLD); l(84, `|α| ≤ ${dec(b())}`, bold('pink')); l(108, `|α| ≥ ${dec(1 / b())}`, bold('pink')); l(144, 'conjecture: |α| = 1', bold('green'));
      }
      const start = () => { S.v = 1; q = '7'; };
      const goals = fig.goals({
        state: () => [k(), +q],
        targets: [
          { goal: 'Take $p=2$ and find the first $n$ for which the bound is less than $1.1$.', setup: start, check: () => (q !== '2' ? 'take $p=2$.' : b() >= 1.1 ? 'the bound is larger.' : k() === 4 || 'there is a smaller $n$.'), why: '$n=4$. We have $2^{1/8}=1.09\\dots$' },
          { goal: 'Take $p=7$ and find an $n$ for which the bound is less than $1.2$.', setup: start, check: () => (q !== '7' ? 'take $p=7$.' : b() < 1.2 || 'the bound is larger.'), why: '$n\\ge6$. We have $7^{1/12}=1.17\\dots$' },
          { goal: 'Find an $n$ for which the ring has disappeared.', setup: start, impossible: true, check: () => 'the ring is still there.', why: '$p^{1/(2n)}$ is larger than $1$ for each $n$. But if we know the bound for all $n$ at once, only $|\\alpha|=1$ is left.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
