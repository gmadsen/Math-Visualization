// ABOUTME: The figures of the L-functions page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/lfunction-planes.mjs for the live figures.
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

const mod = (/** @type {number} */ x, /** @type {number} */ n) => ((x % n) + n) % n;
/** Numbers under a chart whose lowest value is y. @param {any} K @param {number[]} xs @param {number} y */
const under = (K, xs, y) => xs.forEach((x) => K.text([x, y], num(x), TICK, 0, 17));
/** Three significant digits, with 0 for a rounding error. @param {number} x */
const short = (x) => (Math.abs(x) < 1e-9 ? '0' : String(+x.toPrecision(3)).replace('-', '−'));
/** The parts of the graph of f with values from lo to hi. @param {any} K @param {(x: number) => number} f @param {number} a @param {number} b @param {number} lo @param {number} hi @param {any} style */
function graph(K, f, a, b, lo, hi, style) {
  /** @type {Pt[]} */ let run = []; const flush = () => { if (run.length > 1) K.line(run, style); run = []; };
  for (let i = 0; i <= 400; i++) { const x = a + ((b - a) * i) / 400, y = f(x); if (Number.isFinite(y) && y >= lo && y <= hi) run.push([x, y]); else flush(); }
  flush();
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
/** Is every prime divisor of n among the chosen ones? on[4] stands for all primes from 11 on. @param {number} n @param {boolean[]} on */
export function kept(n, on) { for (let p = 2; n > 1; p++) while (n % p === 0) { const i = [2, 3, 5, 7].indexOf(p); if (!on[i < 0 ? 4 : i]) return false; n /= p; } return true; }
/** The product of 1/(1 − p^(−s)) over the first k primes. @param {number} s @param {number} k */
export const product = (s, k) => PRIMES.slice(0, k).reduce((x, p) => x / (1 - p ** -s), 1);
/** 1 + 2^(−s) + … + N^(−s). @param {number} s @param {number} N */
export const partial = (s, N) => { let x = 0; for (let n = 1; n <= N; n++) x += n ** -s; return x; };
/** The partial sum without its growing part, for s ≠ 1. @param {number} s @param {number} N */
export const corrected = (s, N) => partial(s, N) - N ** (1 - s) / (1 - s) - N ** -s / 2;
/** ζ(s) for real s > −2, s ≠ 1, by the formula of Euler and Maclaurin. @param {number} s */
export const zeta = (s) => corrected(s, 30) + (s * 30 ** (-s - 1)) / 12 - (s * (s + 1) * (s + 2) * 30 ** (-s - 3)) / 720;
/** Curves y² + a₃y = x³ + a₂x² + a₄x + a₆, with their conductors. */
export const CURVES = [
  { name: 'y^2 + y = x^3 − x^2', N: 11, a: [-1, 1, 0, 0] },
  { name: 'y^2 = x^3 − x', N: 32, a: [0, 0, -1, 0] },
  { name: 'y^2 + y = x^3 − x', N: 37, a: [0, 1, -1, 0] },
  { name: 'y^2 + y = x^3 − x^2 − 10x − 20', N: 11, a: [-1, 1, -10, -20] },
];
/** The points of a curve modulo p, without the point at infinity. @param {number} c @param {number} p @returns {Pt[]} */
export function curvePoints(c, p) {
  const [a2, a3, a4, a6] = CURVES[c].a; /** @type {Pt[]} */ const out = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y + a3 * y - (x ** 3 + a2 * x * x + a4 * x + a6), p) === 0) out.push([x, y]);
  return out;
}
/** p + 1 minus the number of points. @param {number} c @param {number} p */
export const trace = (c, p) => p - curvePoints(c, p).length;
/** The coefficients a_0, …, a_M of q·∏(1 − q^(dn))^e over the pairs [d, e]. @param {[number, number][]} pairs @param {number} M */
export function etaProduct(pairs, M) {
  const a = Array(M + 1).fill(0); a[1] = 1;
  for (const [d, e] of pairs) for (let n = d; n <= M; n += d) for (let k = 0; k < e; k++) for (let i = M; i >= n; i--) a[i] -= a[i - n];
  return a.map((x) => x + 0);
}
/** The coefficients of the L-function of a curve, from the points modulo p. @param {number} c @param {number} M */
export function curveCoefficients(c, M) {
  const a = Array(M + 1).fill(1); a[0] = 0;
  for (let p = 2; p <= M; p++) {
    if (Array.from({ length: p - 2 }, (_, i) => i + 2).some((d) => p % d === 0)) continue;
    const t = trace(c, p), good = CURVES[c].N % p ? p : 0; let last = 1, now = t;
    for (let q = p; q <= M; q *= p) { for (let n = q; n <= M; n += q) if ((n / q) % p) a[n] *= now; [last, now] = [now, t * now - good * last]; }
  }
  return a.map((x) => x + 0);
}
/** Eigenforms: weight, level, sign of the functional equation, coefficients. */
export const FORMS = {
  delta: { name: 'Δ', k: 12, N: 1, w: 1, a: etaProduct([[1, 24]], 60) },
  f11: { name: 'f_{11}', k: 2, N: 11, w: 1, a: etaProduct([[1, 2], [11, 2]], 60) },
  f37: { name: 'f_{37}', k: 2, N: 37, w: -1, a: curveCoefficients(2, 60) },
};
/** f(it/√N), for t < 1 through the symmetry. @param {any} f @param {number} t @returns {number} */
export const onAxis = (f, t) => (t < 1 ? f.w * t ** -f.k * onAxis(f, 1 / t) : f.a.reduce((/** @type {number} */ x, /** @type {number} */ c, /** @type {number} */ n) => x + c * Math.exp((-2 * Math.PI * n * t) / Math.sqrt(f.N)), 0));
/** Λ(s) = ∫ f(it/√N) t^s dt/t, by the trapezoid rule in log t. @param {any} f @param {number} s */
export function lambda(f, s) { let x = 0; for (let i = -200; i <= 200; i++) x += onAxis(f, Math.exp(i / 50)) * Math.exp((s * i) / 50); return x / 50; }
/** The coefficients a_1, a_p, a_{p²}, … of 1/(1 − aX + pX²). @param {number} a @param {number} p @param {number} m */
export function powers(a, p, m) { const out = [1, a]; while (out.length <= m) out.push(a * out[out.length - 1] - p * out[out.length - 2]); return out; }
/** The Kronecker symbol (d/n) for a discriminant d and n ≥ 1. @param {number} d @param {number} n */
export function kronecker(d, n) {
  let x = 1;
  for (let p = 2; n > 1; p++) while (n % p === 0) {
    n /= p; if (d % p === 0) return 0;
    if (p === 2) x *= mod(d, 8) === 1 ? 1 : -1; else { let r = 1; for (let i = 0; i < (p - 1) / 2; i++) r = mod(r * d, p); x *= r === 1 ? 1 : -1; }
  }
  return x;
}
/** The class number for d < 0: the reduced forms ax² + bxy + cy² with b² − 4ac = d. @param {number} d */
export function classNumber(d) { let h = 0; for (let a = 1; 3 * a * a <= -d; a++) for (let b = -a + 1; b <= a; b++) { const c = (b * b - d) / (4 * a); if (Number.isInteger(c) && c >= a && !(c === a && b < 0)) h++; } return h; }
export const FIELDS = [-3, -4, -7, -8, -11, -15, -19, -20, -23, -24, -163];
const units = (/** @type {number} */ d) => (d === -3 ? 6 : d === -4 ? 4 : 2);
/** L(1, χ_d) by the class number formula. @param {number} d */
export const atOne = (d) => (2 * Math.PI * classNumber(d)) / (units(d) * Math.sqrt(-d));

export const FIGURES = {
  // Euler factors of zeta, on or off, and the terms of the series that remain.
  factors: {
    height: 290,
    desc: 'Five boxes for the Euler factors at 2, 3, 5, 7 and at all larger primes, and below them the numbers 1 to 30. A number is green if its term is in the series.',
    draw(fig) {
      const P = fig.plane(290, 118, 1, 250, 110, true); let on = [true, true, true, true, true]; const change = () => { goals.update(); draw(); }, has = (/** @type {number} */ n) => kept(n, on);
      function draw() {
        fig.clear(); panel(P, 250, 110);
        ['2', '3', '5', '7', '≥ 11'].forEach((s, i) => { const x = -240 + 98 * i, c = corners(x, 56, 88, 42); P.path(c, { close: 1, stroke: `var(--${on[i] ? 'yellow' : 'line'})`, 'stroke-width': on[i] ? 2.5 : 1.5, fill: 'var(--panel)' }); if (on[i]) P.cell(x, 56, 88, 42, wash('yellow', 24)); P.text([x + 44, 77], s, { ...THICK, ...(on[i] ? {} : { fill: 'var(--mute)' }) }, 0, 5); P.tap('p' + i, `the factor at ${s}, ${on[i] ? 'on' : 'off'}`, on[i], c, () => { on[i] = !on[i]; change(); }); });
        for (let n = 1; n <= 30; n++) { const x = -240 + 48 * ((n - 1) % 10), y = 4 - 48 * Math.floor((n - 1) / 10), t = has(n); P.path(corners(x + 2, y - 2, 44, 40), { close: 1, stroke: `var(--${t ? 'green' : 'line'})`, 'stroke-width': t ? 2 : 1, fill: t ? wash('green', 22) : 'none' }); P.text([x + 24, y + 18], String(n), t ? THICK : { fill: 'var(--mute)' }, 0, 5); }
        const v = [2, 3, 5, 7].reduce((x, p, i) => (on[i] ? x / (1 - p ** -2) : x), on[4] ? zeta(2) / product(2, 4) : 1);
        fig.write(290, 252, 'green: a_n = 1, grey: a_n = 0', mid('green')); fig.write(290, 280, `the value at s = 2 is ${num(v, 3)}`, THICK);
      }
      const setup = () => { on = [true, true, true, true, true]; }, say = (/** @type {number[]} */ ...ns) => ns.map((n) => `$a_{${n}}=${has(n) ? 1 : 0}$`).join(', ') + '.';
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Choose the factors so that $a_{12}=1$, but $a_{10}=0$ and $a_{14}=0$.', setup, check: () => (has(12) && !has(10) && !has(14)) || say(12, 10, 14), hint: 'Which primes divide $12$? Which ones divide $10$ and $14$?', why: 'The factors at $2$ and $3$ are on, and those at $5$ and $7$ are off. The term $n^{-s}$ appears exactly if all prime divisors of $n$ are on.' },
          { goal: 'Choose the factors so that exactly the odd numbers remain.', setup, check: () => (!on[0] && on.slice(1).every(Boolean)) || (on[0] ? '$a_2=1$.' : 'an odd number is missing.'), hint: 'One switch is enough.', why: 'Without the factor at $2$ all even terms disappear, infinitely many of them. The new function is $(1-2^{-s})\\,\\zeta(s)$.' },
          { goal: 'Choose the factors so that $a_2=1$ and $a_3=1$, but $a_6=0$.', setup, impossible: true, check: () => say(2, 3, 6), why: 'In a product over the primes $a_6=a_2\\,a_3$. In general $a_{mn}=a_m\\,a_n$ if $m$ and $n$ have no common divisor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Finite products against zeta.
  product: {
    height: 300,
    desc: 'The graph of zeta for s > 1 and the graph of a product over finitely many primes.',
    draw(fig) {
      const K = chart(fig, 145, 130, 256, 230, [0.4, 4.1], [0, 8.4]), si = fig.control('pr-s', 20), so = fig.control('pr-s-v'), ki = fig.control('pr-k', 1), ko = fig.control('pr-k-v'), s = () => +si.value / 10, k = () => +ki.value, change = () => { goals.update(); draw(); }; for (const el of [si, ki]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); so.textContent = 's = ' + num(s(), 1); ko.textContent = k() ? `up to ${PRIMES[k() - 1]}` : 'none'; K.frame([1, 2, 3, 4], [0, 2, 4, 6, 8]); under(K, [1, 2, 3, 4], 0); K.line([[1, 0], [1, 8]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        graph(K, zeta, 1.01, 4.1, 0, 8, { stroke: 'var(--blue)', 'stroke-width': 3 }); graph(K, (x) => product(x, k()), 0.4, 4.1, 0, 8, { stroke: 'var(--yellow)', 'stroke-width': 3 }); const v = product(s(), k()); if (v <= 7.8) K.dot([s(), v], 7, 'var(--yellow)'); if (s() > 1 && zeta(s()) <= 7.8) K.dot([s(), zeta(s())], 5, 'var(--blue)');
        const w = lines(fig, 310); w(50, `at s = ${num(s(), 1)}`, BOLD); w(84, `finite product: ${num(v, 3)}`, bold('yellow')); w(112, s() > 1 ? `ζ(s) = ${num(zeta(s()), 3)}` : 'the series diverges', bold('blue')); if (s() > 1) w(140, `difference: ${num(zeta(s()) - v, 3)}`);
      }
      const setup = (/** @type {number} */ x) => () => { si.value = x; ki.value = 1; }, at = (/** @type {number} */ x) => +si.value !== x && `here $s=${num(s(), 1)}$.`;
      const goals = fig.goals({
        state: () => [s(), k()],
        targets: [
          { goal: 'At $s=2$, make a finite product that differs from $\\zeta(2)$ by less than $0.05$.', setup: setup(20), check: () => at(20) || zeta(2) - product(2, k()) < 0.05 || `the difference is $${num(zeta(2) - product(2, k()), 3)}$.`, hint: 'Take more primes.', why: 'Four primes are enough, because $\\sum\\frac1{n^2}$ converges quickly. $\\zeta(2)=\\frac{\\pi^2}6$.' },
          { goal: 'At $s=1$, make a finite product that is larger than $5$.', setup: setup(20), check: () => at(10) || product(1, k()) > 5 || `the product is $${num(product(1, k()), 3)}$.`, hint: 'Move $s$ to $1$ first.', why: 'At $s=1$ the products grow without a bound, because the series $\\sum\\frac1n$ diverges. This proves that there are infinitely many primes.' },
          { goal: 'At $s=2$, make a finite product that is larger than $\\zeta(2)$.', setup: setup(20), impossible: true, check: () => at(20) || `the product is smaller by $${num(zeta(2) - product(2, k()), 3)}$.`, why: 'The finite product is the sum of $n^{-2}$ over some of the numbers $n$. All terms are positive, so the full sum is larger.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points of a cubic curve modulo p.
  count: {
    height: 300,
    desc: 'The points of a cubic curve over the field with p elements, in a square of p times p cells.',
    draw(fig) {
      const P = fig.plane(145, 145, 1, 130, 130, true); let c = 0, p = 2; const change = () => { goals.update(); draw(); }, bc = fig.choice('ct-c', () => String(c), (/** @type {string} */ v) => { c = +v; change(); }), bp = fig.choice('ct-p', () => p, (/** @type {string} */ v) => { p = +v; change(); }), n = () => curvePoints(c, p).length + 1, bad = () => CURVES[c].N % p === 0;
      function draw() {
        bc(); bp(); fig.clear(); panel(P, 130, 130); const w = 236 / p; for (let i = 0; i <= p; i++) { P.path([[-118 + w * i, -118], [-118 + w * i, 118]], { stroke: 'var(--line)', 'stroke-width': 1 }); P.path([[-118, -118 + w * i], [118, -118 + w * i]], { stroke: 'var(--line)', 'stroke-width': 1 }); }
        for (const [x, y] of curvePoints(c, p)) P.dot([-118 + w * (x + 0.5), -118 + w * (y + 0.5)], Math.min(9, w / 2 - 2), 'var(--yellow)');
        const l = lines(fig, 310); l(44, CURVES[c].name, BOLD); l(70, `modulo ${p}`); l(110, `points in the square: ${n() - 1}`, ink('yellow')); l(136, `with the point at infinity: ${n()}`); l(176, `a_{${p}} = ${p + 1} − ${n()} = ${num(trace(c, p))}`, bold('green')); l(210, bad() ? `${p} divides the conductor ${CURVES[c].N}` : `the conductor is ${CURVES[c].N}`, bad() ? ink('pink') : START);
      }
      const setup = (/** @type {number} */ i) => () => { c = i; p = 2; }, now = () => `there are $${n()}$ points, so $a_{${p}}=${num(trace(c, p)).replace('−', '-')}$.`;
      const goals = fig.goals({
        state: () => [c, p],
        targets: [
          { goal: 'Find a curve and a prime $p$ that does not divide the conductor, with $a_p=1$.', setup: setup(0), check: () => (bad() ? `$${p}$ divides the conductor.` : trace(c, p) === 1 || now()), hint: 'There must be exactly $p$ points, with the point at infinity.', why: 'For $y^2+y=x^3-x^2$ and $p=5$ there are $5$ points. So $a_5=5+1-5=1$.' },
          { goal: 'Take $y^2=x^3-x$. Find a prime $p\\gt3$ with $a_p=0$.', setup: setup(1), check: () => (c !== 1 ? 'this is another curve.' : p <= 3 ? 'this prime is too small.' : trace(1, p) === 0 || now()), hint: 'Look at the primes that leave the remainder $3$ when you divide by $4$.', why: 'For $p\\equiv3\\pmod 4$ the number $-1$ is not a square. So for $x\\ne0,\\pm1$ exactly one of $x$ and $-x$ gives two points, and there are $p+1$ points in all.' },
          { goal: 'Find a curve and a prime with at least $2(p+1)$ points.', setup: setup(0), impossible: true, check: () => `there are $${n()}$ points, and $2(p+1)=${2 * (p + 1)}$.`, why: 'Hasse proved $|a_p|\\le2\\sqrt p$ for $p$ that does not divide the conductor. So there are at most $p+1+2\\sqrt p$ points, and $2\\sqrt p\\lt p+1$. For the other primes $|a_p|\\le1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The two roots of an Euler factor of degree 2.
  roots: {
    height: 300,
    desc: 'The complex plane with the circle of radius √2 and the two roots of X² − aX + 2.',
    draw(fig) {
      const P = fig.plane(145, 145, 36, 3.6), ai = fig.control('ro-a', 0), ao = fig.control('ro-a-v'), a = () => +ai.value, change = () => { goals.update(); draw(); }; ai.addEventListener('input', change);
      const roots = () => { const D = a() ** 2 - 8; return /** @type {Pt[]} */ (D < 0 ? [[a() / 2, Math.sqrt(-D) / 2], [a() / 2, -Math.sqrt(-D) / 2]] : [[(a() + Math.sqrt(D)) / 2, 0], [(a() - Math.sqrt(D)) / 2, 0]]); }, ok = () => a() ** 2 < 8;
      function draw() {
        fig.clear(); ao.textContent = 'a₂ = ' + num(a()); P.path(Array.from({ length: 91 }, (_, i) => /** @type {Pt} */ ([Math.SQRT2 * Math.cos((i * Math.PI) / 45), Math.SQRT2 * Math.sin((i * Math.PI) / 45)])), { stroke: 'var(--blue)', 'stroke-width': 2.5 }); for (const z of roots()) P.dot(z, 8, `var(--${ok() ? 'yellow' : 'pink'})`);
        const v = powers(a(), 2, 4), l = lines(fig, 310); l(44, 'the coefficients at powers of 2', BOLD); [1, 2, 4, 8, 16].forEach((n, i) => l(72 + 26 * i, `a_{${n}} = ${num(v[i])}`, i === 1 ? bold('yellow') : START)); l(214, ok() ? 'both roots lie on the circle' : 'the roots leave the circle', bold(ok() ? 'green' : 'pink'));
      }
      const setup = () => { ai.value = 0; }, v = (/** @type {number} */ i) => powers(a(), 2, 4)[i];
      const goals = fig.goals({
        state: () => a(),
        targets: [
          { goal: 'Choose $a_2$ so that $a_4=-1$.', setup, check: () => v(2) === -1 || `$a_4=${v(2)}$.`, hint: '$a_4=a_2^2-2$.', why: '$a_2^2=1$ has two solutions. The sign of $a_2$ is lost in $a_4$, but it comes back in $a_8$.' },
          { goal: 'Choose $a_2\\ne0$ so that $a_8=0$.', setup, check: () => (!a() ? '$a_2=0$.' : v(3) === 0 || `$a_8=${v(3)}$.`), hint: '$a_8=a_2^3-4a_2$.', why: '$a_2=\\pm2$. The roots are $\\pm1\\pm i$, with the angle $45^\\circ$, and the coefficients $a_{2^j}$ change their sign in a period.' },
          { goal: 'Choose $a_2$ with $|a_2|\\le2\\sqrt2$ so that the two roots have different absolute values.', setup, impossible: true, check: () => (ok() ? 'both roots have the absolute value $\\sqrt2$.' : '$|a_2|\\gt2\\sqrt2$.'), why: 'If $a_2^2\\lt8$, the roots are conjugate complex numbers with the product $2$. So both have the absolute value $\\sqrt2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The integrand of the Mellin transform on a logarithmic scale.
  mellin: {
    height: 300,
    desc: 'The function f(it/√N) t^s over log t, as a yellow graph, and the same for k − s as a dashed blue graph. One is the mirror image of the other, up to the sign.',
    draw(fig) {
      const K = chart(fig, 145, 130, 256, 230, [-3.2, 3.2], [-1.15, 1.15]), ji = fig.control('me-s', 2), jo = fig.control('me-s-v'); let id = 'delta'; const f = () => FORMS[/** @type {'delta'} */ (id)], change = () => { goals.update(); draw(); }, btn = fig.choice('me-f', () => id, (/** @type {string} */ v) => { id = v; change(); }), s = () => f().k / 2 + +ji.value / 2; ji.addEventListener('input', change);
      function draw() {
        btn(); fig.clear(); jo.textContent = 's = ' + num(s(), 1); K.frame([-2, 0, 2], [0]); under(K, [-2, 0, 2], -1.15); const U = Array.from({ length: 129 }, (_, i) => -3.2 + i / 20), ax = U.map((u) => onAxis(f(), Math.exp(u))), top = Math.max(...U.map((u, i) => Math.abs(ax[i] * Math.exp(s() * u)))), g = (/** @type {number} */ z) => U.map((u, i) => /** @type {Pt} */ ([u, (ax[i] * Math.exp(z * u)) / top]));
        K.line([...g(s()), [3.2, 0], [-3.2, 0]], { stroke: 'none', fill: wash('yellow', 22) }); K.line(g(f().k - s()), { stroke: 'var(--blue)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }); K.line(g(s()), { stroke: 'var(--yellow)', 'stroke-width': 3 });
        const l = lines(fig, 310); l(44, `${f().name}: weight ${f().k}, level ${f().N}`, BOLD); l(70, `the sign is w = ${num(f().w)}`); l(112, `Λ(${num(s(), 1)}) = ${short(lambda(f(), s()))}`, bold('yellow')); l(138, `Λ(${num(f().k - s(), 1)}) = ${short(lambda(f(), f().k - s()))}`, bold('blue')); l(178, 'Λ is the area under the graph'); l(204, 'across: log t', { ...START, fill: 'var(--mute)' });
      }
      const setup = (/** @type {string} */ v) => () => { id = v; ji.value = 2; };
      const goals = fig.goals({
        state: () => [id, s()],
        targets: [
          { goal: 'Take $\\Delta$. Choose $s$ so that the yellow graph is its own mirror image.', setup: setup('delta'), check: () => (id !== 'delta' ? 'this is another form.' : +ji.value === 0 || 'the yellow graph and the blue graph are different.'), hint: 'The blue graph belongs to $12-s$. When are both numbers equal?', why: 'At the centre $s=6$ the function $t^6\\,\\Delta(it)$ does not change if we replace $t$ by $\\frac1t$.' },
          { goal: 'Find a form and an $s$ with $\\Lambda(s)=0$.', setup: setup('f11'), check: () => Math.abs(lambda(f(), s())) < 1e-9 || `$\\Lambda(s)$ is not $0$ here.`, hint: 'The positive and the negative area must be equal. Which form has the sign $-1$?', why: 'For $f_{37}$ the sign is $-1$. At the centre $s=1$ the functional equation says $\\Lambda(1)=-\\Lambda(1)$.' },
          { goal: 'Find a form and an $s$ with $|\\Lambda(s)|\\ne|\\Lambda(k-s)|$.', setup: setup('delta'), impossible: true, check: () => 'here $|\\Lambda(s)|=|\\Lambda(k-s)|$.', why: 'The substitution $t\\mapsto\\frac1t$ turns one integral into the other one, up to the sign $w$. This is the functional equation.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Partial sums of zeta on both sides of s = 1.
  series: {
    height: 300,
    desc: 'The graph of zeta for real s, and the graph of the sum of the first N terms, with or without its growing part.',
    draw(fig) {
      const K = chart(fig, 145, 130, 256, 230, [-0.6, 3.1], [-5, 9]), si = fig.control('se-s', 20), so = fig.control('se-s-v'), ni = fig.control('se-n', 3), no = fig.control('se-n-v'); let way = 'sum'; const s = () => +si.value / 10, N = () => +ni.value, change = () => { goals.update(); draw(); }, btn = fig.choice('se-w', () => way, (/** @type {string} */ v) => { way = v; change(); }); for (const el of [si, ni]) el.addEventListener('input', change);
      const f = (/** @type {number} */ x) => (way === 'sum' ? partial(x, N()) : Math.abs(x - 1) < 1e-6 ? NaN : corrected(x, N())), pole = () => +si.value === 10;
      function draw() {
        btn(); fig.clear(); so.textContent = 's = ' + num(s(), 1); no.textContent = 'N = ' + N(); K.frame([0, 1, 2, 3], [-4, 0, 4, 8]); under(K, [0, 1, 2, 3], -5); K.line([[1, -5], [1, 9]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        for (const [a, b] of [[-0.6, 0.995], [1.005, 3.1]]) graph(K, zeta, a, b, -5, 9, { stroke: 'var(--blue)', 'stroke-width': 4 }); if (way === 'sum') graph(K, f, -0.6, 3.1, -5, 9, { stroke: 'var(--yellow)', 'stroke-width': 3 }); else for (const [a, b] of [[-0.6, 0.995], [1.005, 3.1]]) graph(K, f, a, b, -5, 9, { stroke: 'var(--yellow)', 'stroke-width': 2 });
        const v = f(s()); if (Number.isFinite(v) && v < 8.6 && v > -4.6) K.dot([s(), v], 7, 'var(--yellow)');
        const l = lines(fig, 310); l(50, `at s = ${num(s(), 1)}`, BOLD); l(84, Number.isFinite(v) ? `${way === 'sum' ? 'the sum' : 'corrected sum'}: ${num(v, 3)}` : 'not defined', bold('yellow')); l(112, pole() ? 'ζ has a pole here' : `ζ(s) = ${num(zeta(s()), 3)}`, bold('blue')); if (!pole()) l(140, `difference: ${num(v - zeta(s()), 3)}`);
      }
      const setup = () => { way = 'sum'; si.value = 20; ni.value = 3; }, gap = () => Math.abs(f(s()) - zeta(s())), at = (/** @type {number} */ x) => +si.value !== x && `here $s=${num(s(), 1).replace('−', '-')}$.`, say = () => `the difference is $${num(gap(), 3)}$.`;
      const goals = fig.goals({
        state: () => [s(), N(), way],
        targets: [
          { goal: 'At $s=2$, make a sum without correction that differs from $\\zeta(2)$ by less than $0.1$.', setup, check: () => at(20) || (way !== 'sum' ? 'this is the corrected sum.' : gap() < 0.1 || say()), hint: 'Take more terms.', why: 'The rest of the series is about $\\int_N^\\infty x^{-2}\\,dx=\\frac1N$. So we need about ten terms.' },
          { goal: 'At $s=\\frac12$, come closer to $\\zeta(\\frac12)$ than $0.01$.', setup, check: () => at(5) || gap() < 0.01 || say(), hint: 'The sum grows like $2\\sqrt N$. Remove the growing part.', why: 'The corrected sum converges for $s\\gt-1$, also where the series diverges. Its limit is $\\zeta(\\frac12)\\approx-1.460$.' },
          { goal: 'At $s=\\frac12$, make a sum without correction that differs from $\\zeta(\\frac12)$ by less than $2$.', setup, impossible: true, check: () => at(5) || (way !== 'sum' ? 'this is the corrected sum.' : say()), why: 'All terms are positive and the first one is $1$, so the sum is at least $1$. But $\\zeta(\\frac12)\\approx-1.46$ is negative. Here $\\zeta$ is not the value of the series.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Point counts of curves against coefficients of forms.
  match: {
    height: 270,
    desc: 'A table with the primes 2, 3, 5, 7, 11, 13. The first row shows the numbers a_p of a curve, the second row the coefficients of a modular form.',
    draw(fig) {
      const P = fig.plane(290, 95, 1, 250, 88, true), PS = [2, 3, 5, 7, 11, 13], F = /** @type {Record<string, number[]>} */ ({ 11: FORMS.f11.a, 32: etaProduct([[4, 2], [8, 2]], 13), 37: [0, 1, -2, -3, 2, -2, 6, -1, 0, 6, 4, -5, -6, -2] }); let c = 2, N = '11'; const change = () => { goals.update(); draw(); }, bc = fig.choice('ma-c', () => String(c), (/** @type {string} */ v) => { c = +v; change(); }), bn = fig.choice('ma-n', () => N, (/** @type {string} */ v) => { N = v; change(); }), fits = () => PS.filter((p) => trace(c, p) === F[N][p]).length;
      function draw() {
        bc(); bn(); fig.clear(); panel(P, 250, 88); P.text([-205, 62], 'p', TICK, 0, 5); P.text([-205, 14], 'E', { ...THICK, fill: 'var(--blue)' }, 0, 5); P.text([-205, -44], 'f', { ...THICK, fill: 'var(--violet)' }, 0, 5);
        PS.forEach((p, i) => { const x = -140 + 70 * i, a = trace(c, p), b = F[N][p], same = a === b; P.text([x, 62], String(p), THICK, 0, 5); [a, b].forEach((v, j) => { const y = 14 - 58 * j; P.path(corners(x - 31, y - 21, 62, 42), { close: 1, stroke: `var(--${same ? 'green' : 'line'})`, 'stroke-width': same ? 2.5 : 1.5, fill: same ? wash('green', 24) : 'none' }); P.text([x, y], num(v), THICK, 0, 5); }); });
        fig.write(290, 216, `E: ${CURVES[c].name}`, mid('blue')); fig.write(290, 244, fits() === 6 ? `the form of level ${N} fits E` : `${fits()} of 6 numbers agree`, { ...THICK, ...mid(fits() === 6 ? 'green' : 'mute') });
      }
      const setup = (/** @type {number} */ i, /** @type {string} */ n) => () => { c = i; N = n; }, now = () => (fits() === 6 ? `the form of level $${N}$ fits this curve.` : `only $${fits()}$ of $6$ numbers agree.`);
      const goals = fig.goals({
        state: () => [c, N],
        targets: [
          { goal: 'Take the curve $y^2+y=x^3-x$. Find its form.', setup: setup(2, '11'), check: () => (c !== 2 ? 'this is another curve.' : fits() === 6 || now()), hint: 'The level of the form is the conductor of the curve.', why: 'The form has the level $37$. It is $f_{37}$ of section 6.' },
          { goal: 'The form of level $11$ fits the curve $y^2+y=x^3-x^2$. Find another curve that it fits.', setup: setup(2, '11'), check: () => (N !== '11' ? 'this is another form.' : c === 0 ? 'this is the first curve.' : fits() === 6 || now()), hint: 'Two curves in the list have the conductor $11$.', why: 'There is a homomorphism between these two curves that is not $0$. Curves with such a homomorphism over $\\mathbb Q$ have the same number of points modulo each $p$ that does not divide the conductor. By a theorem of Faltings the converse is also true.' },
          { goal: 'Find a curve in the list that has no form.', setup: setup(1, '11'), impossible: true, check: () => (fits() === 6 ? now() : now().replace('.', '') + ' for this form. Try the other forms.'), why: 'The modularity theorem says that every elliptic curve over $\\mathbb Q$ has a form.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Dirichlet's class number formula, by partial sums.
  classes: {
    height: 300,
    desc: 'The partial sums of L(1, χ) for an imaginary quadratic field, as a graph over the number of terms, and a horizontal line at the value of the class number formula.',
    draw(fig) {
      const K = chart(fig, 145, 130, 256, 230, [0, 200], [0, 2.4]), di = fig.control('cl-d', 2), dou = fig.control('cl-d-v'), d = () => FIELDS[+di.value], change = () => { goals.update(); draw(); }; di.addEventListener('input', change);
      function draw() {
        fig.clear(); dou.textContent = 'd = ' + num(d()); K.frame([0, 100, 200], [0, 1, 2]); under(K, [0, 100, 200], 0); const v = atOne(d()); /** @type {Pt[]} */ const S = []; let x = 0; for (let n = 1; n <= 200; n++) { x += kronecker(d(), n) / n; S.push([n, x]); } K.line(S, { stroke: 'var(--yellow)', 'stroke-width': 2 }); K.line([[0, v], [200, v]], { stroke: 'var(--blue)', 'stroke-width': 2, 'stroke-dasharray': '6 4' });
        const l = lines(fig, 310); l(44, `d = ${num(d())}, w = ${units(d())}`, BOLD); l(80, `sum of 200 terms: ${num(x, 3)}`, bold('yellow')); l(106, `L(1, χ) = ${num(v, 3)}`, bold('blue')); l(146, `h = ${classNumber(d())}`, bold('green')); l(180, 'across: number of terms', { ...START, fill: 'var(--mute)' });
      }
      const setup = () => { di.value = 2; }, now = () => `$h=${classNumber(d())}$ and $L(1,\\chi)\\approx${num(atOne(d()), 3)}$.`;
      const goals = fig.goals({
        state: () => d(),
        targets: [
          { goal: 'Find a field with the class number $3$.', setup, check: () => classNumber(d()) === 3 || now(), hint: 'The value $L(1,\\chi)$ is large for a large class number.', why: 'For $d=-23$ the first characters are $\\chi(2)=\\chi(3)=\\chi(4)=1$. So the sum starts with large steps.' },
          { goal: 'Find a field with $L(1,\\chi)\\lt0.3$.', setup, check: () => atOne(d()) < 0.3 || now(), hint: 'We need a small $h$ and a large $|d|$.', why: 'For $d=-163$ we have $h=1$. Here $\\chi(p)=-1$ for all primes $p\\lt41$. It is the last $d\\lt0$ with $h=1$.' },
          { goal: 'Find a field with $L(1,\\chi)=0$.', setup, impossible: true, check: () => now(), why: 'The class number is at least $1$, so $L(1,\\chi)\\gt0$. Dirichlet used $L(1,\\chi)\\ne0$ to prove that there are infinitely many primes in arithmetic progressions.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
