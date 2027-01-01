// ABOUTME: The figures of the page on analytic number theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/sieve-planes.mjs for the live figures.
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
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return x; };
export const PRIMES = range(2, 500).filter((n) => range(2, Math.floor(Math.sqrt(n))).every((d) => n % d));
/** The prime p if n is a power of p, or 0. @param {number} n */
export const root = (n) => { const p = PRIMES.find((q) => n % q === 0) || 0; let m = n; while (p && m % p === 0) m /= p; return n > 1 && m === 1 ? p : 0; };
/** The number of primes up to x. @param {number} x */
export const pi = (x) => PRIMES.filter((p) => p <= x).length;
/** The sum of log p over the prime powers up to x. @param {number} x */
export const psi = (x) => range(2, Math.floor(x)).reduce((s, n) => s + (root(n) ? Math.log(root(n)) : 0), 0);
/** The integral of 1/log t from 2 to x. @param {number} x */
export const li = (x) => { const n = 400, h = (x - 2) / n; return range(0, n - 1).reduce((s, i) => s + h / Math.log(2 + h * (i + 0.5)), 0); };
/** The imaginary parts of the first zeros of zeta in the upper half-plane. */
export const ZEROS = [14.134725, 21.02204, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073, 48.005151, 49.773832, 52.970321, 56.446248, 59.347044, 60.831779, 65.112544, 67.079811, 69.546402, 72.067158, 75.704691, 77.14484, 79.337375, 82.910381, 84.735493, 87.425275, 88.809111, 92.491899, 94.651344, 95.870634, 98.831194, 101.317851];
/** The explicit formula for psi with the first k pairs of zeros. @param {number} x @param {number} k */
export const explicit = (x, k) => ZEROS.slice(0, k).reduce((s, g) => s - (2 * Math.sqrt(x) * (0.5 * Math.cos(g * Math.log(x)) + g * Math.sin(g * Math.log(x)))) / (0.25 + g * g), x - Math.log(2 * Math.PI) - 0.5 * Math.log(1 - 1 / (x * x)));
const STEPS = range(0, 280).map((i) => 2.05 + i / 10), TRUE = STEPS.map(psi);
/** The average distance between this formula and psi on the interval from 2 to 30. @param {number} k */
export const error = (k) => STEPS.reduce((s, x, i) => s + Math.abs(TRUE[i] - explicit(x, k)), 0) / STEPS.length;
/** The least value of a + b cos t + cos 2t. @param {number} a @param {number} b */
export const least = (a, b) => (b <= 4 ? a - 1 - (b * b) / 8 : a + 1 - b);
/** The number of primes up to x with the remainder r modulo q. @param {number} x @param {number} q @param {number} r */
export const inClass = (x, q, r) => PRIMES.filter((p) => p <= x && p % q === r).length;
/** How often n is counted at the level k: the sum of (-1)^j over the products d of j ≤ k of the primes 2, 3, 5, 7 that divide n. @param {number} n @param {number} k */
export const counted = (n, k) => { const m = [2, 3, 5, 7].filter((p) => n % p === 0).length, B = [1, m, (m * (m - 1)) / 2, (m * (m - 1) * (m - 2)) / 6, m === 4 ? 1 : 0]; return B.slice(0, k + 1).reduce((s, c, j) => s + (j % 2 ? -c : c), 0); };
/** The number of ways to write n as a sum of two primes, without order. @param {number} n */
export const pairs = (n) => PRIMES.filter((p) => p <= n / 2 && PRIMES.includes(n - p)).length;
export const ALPHA = /** @type {Record<string, number>} */ ({ g: (Math.sqrt(5) - 1) / 2, s: Math.SQRT2, r: 3 / 7 });
/** The mean of e(kna) for n = 1, …, N. @param {number} a @param {number} k @param {number} N @returns {Pt} */
export const mean = (a, k, N) => { const t = range(1, N).map((n) => 2 * Math.PI * k * n * a); return [t.reduce((s, x) => s + Math.cos(x), 0) / N, t.reduce((s, x) => s + Math.sin(x), 0) / N]; };
/** The order in which the classes modulo 3, 5, 7 are removed: the non-squares first. */
const ORDER = /** @type {Record<number, number[]>} */ ({ 3: [2, 0, 1], 5: [2, 3, 0, 4, 1], 7: [3, 5, 6, 0, 2, 4, 1] });
/** The numbers up to 100 that are left if w[i] classes are removed modulo 3, 5 and 7. @param {number[]} w */
export const left = (w) => range(1, 100).filter((n) => [3, 5, 7].every((p, i) => !ORDER[p].slice(0, w[i]).includes(n % p)));
/** The bound of the large sieve with Q = 7. @param {number[]} w */
export const bound = (w) => 149 / (1 + w[0] / (3 - w[0]) + w[1] / (5 - w[1]) + w[2] / (7 - w[2]));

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // Where does the staircase jump?
  jumps: {
    height: 300, last: 250,
    desc: 'A staircase that counts primes or prime powers up to sixty, with a smooth curve beside it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nt-x', 8, () => change()); let f = 'p'; const change = () => { goals.update(); draw(); }, x = () => S.v + 2, val = () => (f === 'p' ? pi(x()) : psi(x())), jump = () => (f === 'p' ? +(root(x()) === x()) : root(x()) ? Math.log(root(x())) : 0), showF = fig.choice('nt-f', () => f, (/** @type {string} */ v) => { f = v; change(); });
      function draw() {
        S.show(String(x())); showF(); fig.clear(); frame(P, 142, 126); const U = f === 'p' ? 11 : 3.7, X = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-134 + 4.4 * a, -114 + U * b]); P.path([X(0, 0), X(61, 0)], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path(range(2, 60).map((t) => X(t, f === 'p' ? li(t) : t)), { fill: 'none', stroke: paint('green'), 'stroke-width': 2 }); let y = 0; const O = /** @type {Pt[]} */ ([]), L = /** @type {Pt[]} */ ([X(0, 0)]); for (const n of range(2, 60)) { const z = f === 'p' ? pi(n) : psi(n); if (z - y > 1e-9) { L.push(X(n, y), X(n, z)); if (f === 's' && root(n) !== n) O.push(X(n, (y + z) / 2)); } y = z; } L.push(X(60, y)); P.path(L, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }); O.forEach((o) => P.dot(o, 3.6, paint('orange'))); P.path([X(x(), 0), X(x(), val())], { stroke: paint('yellow'), 'stroke-width': 1.6, 'stroke-dasharray': '4 4' }); P.dot(X(x(), val()), 5, paint('yellow'));
        const l = lines(fig, 312), p = root(x()); l(48, `x = ${x()}`, BOLD); l(84, `${f === 'p' ? 'π' : 'ψ'}(${x()}) = ${dec(val(), 2)}`, bold('blue')); l(108, f === 'p' ? `integral: ${dec(li(x()), 2)}` : `the line: ${x()}`, bold('green')); l(144, !jump() ? 'no jump here' : f === 'p' ? 'jump by 1: a prime' : p === x() ? `jump by log ${p}: a prime` : `jump by log ${p}: a power of ${p}`, bold(!jump() ? 'mute' : p === x() ? 'blue' : 'orange'));
      }
      const start = () => { S.v = 8; f = 'p'; };
      const goals = fig.goals({
        state: () => [x(), f.charCodeAt(0)],
        targets: [
          { goal: 'Take $\\psi$, and find a number $x$ with $\\psi(x)\\gt x$.', setup: start, check: () => (f !== 's' ? 'take $\\psi$.' : val() > x() || 'the staircase is below the line.'), why: 'The first such number is $19$: $\\psi(19)\\approx19.27$. The staircase crosses the line again and again.' },
          { goal: 'Take $\\psi$, and find a jump at a number that is not prime.', setup: start, check: () => (f !== 's' ? 'take $\\psi$.' : !jump() ? 'there is no jump here.' : root(x()) !== x() || '$x$ is a prime.'), why: '$\\psi$ also jumps at the powers of primes. At $8$, $16$ and $32$ it jumps only by $\\log2$.' },
          { goal: 'Take $\\psi$, and find a jump at a multiple of $6$.', setup: start, impossible: true, check: () => (f !== 's' ? 'take $\\psi$.' : x() % 6 ? '$x$ is not a multiple of $6$.' : 'there is no jump here.'), why: 'A multiple of $6$ has two different prime factors, so it is not a power of a prime.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can waves make a staircase?
  waves: {
    height: 300, last: 250,
    desc: 'The staircase of prime powers up to thirty, and a curve made from a line and waves.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nt-k', 1, () => change()), xs = range(0, 466).map((i) => 2 + 0.06 * i); const change = () => { goals.update(); draw(); };
      function draw() {
        S.show(String(S.v)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-140 + 9.1 * a, -112 + 7.6 * b]); let y = 0; const L = /** @type {Pt[]} */ ([X(1, 0)]); for (const n of range(2, 30)) { const z = psi(n); if (z > y) L.push(X(n, y), X(n, z)); y = z; } L.push(X(30.5, y)); P.path(L, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }); P.path(xs.map((x) => X(x, explicit(x, S.v))), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 1.8 }); P.dot(X(7, explicit(7, S.v)), 4.5, paint('orange'));
        const l = lines(fig, 312); l(48, pts(S.v, 'pair') + ' of zeros', bold('yellow')); l(84, `average error: ${dec(error(S.v), 3)}`, BOLD); if (S.v) l(108, `one pair fewer: ${dec(error(S.v - 1), 3)}`); l(144, `at x = 7: ${dec(explicit(7, S.v), 2)}`, bold('orange')); l(168, `ψ jumps from ${dec(psi(6), 2)} to ${dec(psi(7), 2)}`, bold('blue'));
      }
      const start = () => { S.v = 1; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Make the average error smaller than $0.25$.', setup: start, check: () => (error(S.v) < 0.25 || `it is $${error(S.v).toFixed(3)}$.`), why: 'From $22$ pairs on it is always smaller. More waves can follow the corners better.' },
          { goal: 'Find a pair that makes the average error larger.', setup: start, check: () => (!S.v ? 'add a pair.' : error(S.v) > error(S.v - 1) || 'the last pair made it smaller.'), why: 'For example, the pair number $13$. The error goes to $0$ only on average and in the long run.' },
          { goal: 'Bring the orange point to the upper end of the jump at $7$, up to an error of $0.5$.', setup: start, impossible: true, check: () => (Math.abs(explicit(7, S.v) - psi(7)) < 0.5 || `it is $${Math.abs(explicit(7, S.v) - psi(7)).toFixed(2)}$ below.`), why: 'At a jump the sum converges to the middle of the jump, as a Fourier series does.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which sum is never negative?
  trig: {
    height: 300, last: 250,
    desc: 'The graph of a plus b times cosine plus the cosine of the double angle, over one period.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'nt-a', 2, () => change()), B = slider(fig, 'nt-b', 2, () => change()), ts = range(0, 120).map((i) => (Math.PI * i) / 60); const change = () => { goals.update(); draw(); }, a = () => A.v, b = () => B.v, ok = () => least(a(), b()) > -1e-9;
      function draw() {
        A.show(String(a())); B.show(String(b())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ t, /** @type {number} */ y) => /** @type {Pt} */ ([-132 + 42 * t, -30 + 9 * y]), F = (/** @type {number} */ t) => a() + b() * Math.cos(t) + Math.cos(2 * t); P.path([[-138, -30], [138, -30]], { stroke: paint('mute'), 'stroke-width': 1.3 }); P.path(ts.map((t) => X(t, F(t))), { fill: 'none', stroke: paint(ok() ? 'green' : 'pink'), 'stroke-width': 2.6 }); for (const [t, s] of /** @type {[number, string][]} */ ([[0, '0'], [Math.PI, 'π'], [2 * Math.PI, '2π']])) P.text([X(t, 0)[0], -116], s, { ...SMALL, 'text-anchor': t > 6 ? 'end' : 'middle' }, 0, 0);
        const l = lines(fig, 312); l(48, `${a()} + ${b()} cos θ + cos 2θ`, BOLD); l(84, `least value: ${dec(least(a(), b()) + 0, 3)}`, bold(ok() ? 'green' : 'pink')); l(120, b() > a() ? 'b is larger than a' : 'b is not larger than a', bold(b() > a() ? 'green' : 'mute'));
      }
      const start = () => { A.v = 2; B.v = 2; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find a sum that is never negative, with $b\\gt a$.', setup: start, check: () => (b() <= a() ? '$b$ is not larger than $a$.' : ok() || 'the sum has negative values.'), why: '$3+4\\cos\\theta+\\cos2\\theta=2(1+\\cos\\theta)^2$ is the classical one.' },
          { goal: 'Find a sum with negative values, although $a\\ge b$.', setup: start, check: () => (a() < b() ? '$a$ is smaller than $b$.' : !ok() || 'the sum is never negative.'), why: 'For example $a=b=0$: $\\cos2\\theta$ alone has negative values.' },
          { goal: 'Take $a=2$, and find $b\\gt2$ for which the sum is never negative.', setup: start, impossible: true, check: () => (a() !== 2 ? 'take $a=2$.' : b() <= 2 ? 'take $b\\gt2$.' : 'the sum has negative values.'), why: 'With $c=\\cos\\theta$ the sum is $2c^2+bc+1$. For $b=3$ it is $(2c+1)(c+1)$, which is negative for $-1\\lt c\\lt-\\frac12$. For larger $b$ it is even smaller at $c=-\\frac34$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where do the primes go?
  classes: {
    height: 300, last: 250,
    desc: 'One bar for each remainder. The bars show how many primes have this remainder.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nt-y', 98, () => change()); let q = '4', r = 1; const change = () => { goals.update(); draw(); }, x = () => S.v + 2, Q = () => +q, n = () => inClass(x(), Q(), r), showQ = fig.choice('nt-q', () => q, (/** @type {string} */ v) => { q = v; r = 1; change(); });
      function draw() {
        S.show(String(x())); showQ(); fig.clear(); frame(P, 142, 126); const w = 264 / Q(); P.path([[-134, -92], [134, -92]], { stroke: paint('mute'), 'stroke-width': 1.3 }); for (const c of range(0, Q() - 1)) { const h = 3.8 * inClass(x(), Q(), c), on = c === r, k = gcd(c, Q()) === 1 ? 'blue' : 'pink', x0 = -132 + w * c + 2, z = corners(x0, -92, w - 4, Math.max(h, 0.5)); P.path(z, { close: 1, fill: paint(on ? 'yellow' : k), stroke: paint(on ? 'yellow' : k), 'stroke-width': 1 }); P.text([x0 + w / 2 - 2, -112], String(c), { ...SMALL, fill: paint(k === 'pink' ? 'pink' : 'ink'), 'text-anchor': 'middle' }, 0, 4); P.tap(`c${c}`, `remainder ${c}`, on, corners(x0, -122, w - 4, 236), () => { r = c; change(); }); }
        const l = lines(fig, 312), g = gcd(r, Q()); l(48, `primes up to ${x()}`); l(72, `with remainder ${r}: ${n()}`, bold('yellow')); l(108, g === 1 ? 'no common factor with q' : `common factor with q: ${g}`, bold(g === 1 ? 'blue' : 'pink'));
      }
      const start = () => { S.v = 98; q = '4'; r = 1; };
      const goals = fig.goals({
        state: () => [x(), +q, r],
        targets: [
          { goal: 'Take $q=4$, and find $x\\ge20$ with equally many primes in the classes $1$ and $3$.', setup: start, check: () => (q !== '4' ? 'take $q=4$.' : x() < 20 ? 'take a larger $x$.' : inClass(x(), 4, 1) === inClass(x(), 4, 3) || `there are $${inClass(x(), 4, 1)}$ and $${inClass(x(), 4, 3)}$ primes.`), why: 'This happens at $x=41$ and $42$, and again at $461$ and $462$. Class $3$ is ahead most of the time. For the first time class $1$ is ahead at $x=26861$.' },
          { goal: 'Take $x\\ge50$, and tap a class with exactly one prime.', setup: start, check: () => (x() < 50 ? 'take a larger $x$.' : n() === 1 || (n() ? `there are $${n()}$ primes.` : 'there is no prime.')), why: 'This prime divides $q$, for example $2$ in the class of $2$ modulo $4$.' },
          { goal: 'Tap a pink class with two primes.', setup: start, impossible: true, check: () => (gcd(r, Q()) === 1 ? 'this class is not pink.' : n() ? 'there is only one prime.' : 'there is no prime.'), why: 'All numbers in such a class have a common factor with $q$. A prime in the class must be this factor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Count, correct, correct again
  levels: {
    height: 300, last: 250,
    desc: 'The numbers from one to one hundred. Each cell shows how often the number is counted at the chosen level.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nt-l', 0, () => change()); const change = () => { goals.update(); draw(); }, k = () => S.v, sum = () => range(1, 100).reduce((s, n) => s + counted(n, k()), 0);
      function draw() {
        S.show(String(k())); fig.clear(); frame(P, 142, 126); for (const n of range(1, 100)) { const c = counted(n, k()), z = corners(-135 + 27 * ((n - 1) % 10), 97 - 24 * Math.floor((n - 1) / 10), 25, 22), good = counted(n, 4), col = c === 1 && good ? 'green' : c > 0 ? 'orange' : c < 0 ? 'pink' : ''; P.path(z, { close: 1, fill: col ? paint(col) : 'var(--inset)', stroke: paint(col || 'line'), 'stroke-width': 1 }); P.text([z[0][0] + 12.5, z[0][1] + 11], neg(c), { ...SMALL, fill: col ? 'var(--on-accent)' : 'var(--mute)', 'text-anchor': 'middle' }, 0, 5); }
        const l = lines(fig, 312); l(48, `level ${k()}`, BOLD); l(84, `sum of all cells: ${neg(sum())}`, bold('blue')); l(108, 'correct number: 22', bold('green')); l(144, sum() > 22 ? `too large by ${sum() - 22}` : sum() < 22 ? `too small by ${22 - sum()}` : 'the sum is correct', bold(sum() > 22 ? 'orange' : sum() < 22 ? 'pink' : 'green'));
      }
      const start = () => { S.v = 0; };
      const goals = fig.goals({
        state: () => [k()],
        targets: [
          { goal: 'Find a level with the correct sum.', setup: start, check: () => (sum() === 22 || `the sum is $${sum()}$.`), why: 'Level $3$ is enough here, because the first number that all four primes divide is $210$.' },
          { goal: 'Find a level whose sum is too small.', setup: start, check: () => (sum() < 22 || `the sum is $${sum()}$.`), why: 'Level $1$ subtracts too much. Numbers like $6$ are subtracted twice.' },
          { goal: 'Find an even level whose sum is too small.', setup: start, impossible: true, check: () => (k() % 2 ? 'this level is odd.' : `the sum is $${sum()}$.`), why: 'At an even level each cell is $0$ or more, and the $22$ correct cells contain $1$. So the sum is never too small.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many ways are there?
  comet: {
    height: 300, last: 250,
    desc: 'A dot for each even number up to two hundred. Its height is the number of ways to write it as a sum of two primes.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'nt-n', 8, () => change()); const change = () => { goals.update(); draw(); }, n = () => 2 * S.v + 4, c = () => pairs(n()), kind = (/** @type {number} */ m) => (m % 6 ? 'blue' : 'green');
      function draw() {
        S.show(String(n())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ m, /** @type {number} */ v) => /** @type {Pt} */ ([-136 + 1.34 * m, -112 + 15 * v]); P.path([[-138, -112], [138, -112]], { stroke: paint('mute'), 'stroke-width': 1.2 }); for (const i of range(0, 98)) { const m = 2 * i + 4; P.dot(X(m, pairs(m)), 3.4, paint(kind(m))); } P.path([X(n(), 0), X(n(), c())], { stroke: paint('yellow'), 'stroke-width': 1.6 }); P.dot(X(n(), c()), 5.5, paint('yellow'));
        const l = lines(fig, 312), L = PRIMES.filter((p) => p <= n() / 2 && PRIMES.includes(n() - p)); l(48, `n = ${n()}`, BOLD); l(84, c() === 1 ? 'one way' : `${c()} ways`, bold('yellow')); L.slice(0, 5).forEach((p, i) => l(108 + 23 * i, `${p} + ${n() - p}`)); if (L.length > 5) l(108 + 115, `and ${L.length - 5} more`); 
      }
      const start = () => { S.v = 8; };
      const goals = fig.goals({
        state: () => [n()],
        targets: [
          { goal: 'Find a number with at least $12$ ways.', setup: start, check: () => (c() >= 12 || `there ${c() === 1 ? 'is one way' : `are $${c()}$ ways`}.`), why: '$120$, $150$, $168$, $180$, $186$ and $198$. All of them are multiples of $6$.' },
          { goal: 'Find a blue number with at least $9$ ways.', setup: start, check: () => (n() % 6 === 0 ? 'this number is green.' : c() >= 9 || `there ${c() === 1 ? 'is one way' : `are $${c()}$ ways`}.`), why: '$170=2\\cdot5\\cdot17$ and $196=4\\cdot49$. The prime factors $5$ and $7$ help too, but less than $3$.' },
          { goal: 'Find an even number in the picture that is not a sum of two primes.', setup: start, impossible: true, check: () => `there ${c() === 1 ? 'is one way' : `are $${c()}$ ways`}.`, why: 'Goldbach conjectured in $1742$ that there is no such number above $2$. Computers have checked it up to $4\\cdot10^{18}$, but nobody has a proof that experts have accepted.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do the points balance?
  mean: {
    height: 300, last: 250,
    desc: 'Points on a circle, one for each multiple of a number. A yellow arrow shows their mean.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'nt-h', 0, () => change()), S = slider(fig, 'nt-m', 19, () => change()); let a = 'g'; const change = () => { goals.update(); draw(); }, k = () => K.v + 1, N = () => S.v + 1, m = () => mean(ALPHA[a], k(), N()), size = () => Math.hypot(...m()), showA = fig.choice('nt-c', () => a, (/** @type {string} */ v) => { a = v; change(); });
      function draw() {
        K.show(String(k())); S.show(String(N())); showA(); fig.clear(); frame(P, 142, 126); const R = 108, at = (/** @type {number} */ t) => /** @type {Pt} */ ([R * Math.cos(t), R * Math.sin(t)]); P.path(range(0, 71).map((i) => at((i * Math.PI) / 36)), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-width': 1.2 }); for (const n of range(1, N())) P.dot(at(2 * Math.PI * k() * n * ALPHA[a]), 4, paint('blue')); const z = m(), e = /** @type {Pt} */ ([R * z[0], R * z[1]]); P.path([[0, 0], e], { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot([0, 0], 3, paint('mute')); P.dot(e, 5.5, paint('yellow'));
        const l = lines(fig, 312); l(48, `N = ${N()}, k = ${k()}`, BOLD); l(84, 'length of the mean:'); l(108, dec(size(), 3), bold('yellow'));
      }
      const start = () => { K.v = 0; S.v = 19; a = 'g'; };
      const goals = fig.goals({
        state: () => [k(), N(), a.charCodeAt(0)],
        targets: [
          { goal: 'Find a mean of length $1$ with $N\\ge20$.', setup: start, check: () => (N() < 20 ? 'take a larger $N$.' : size() > 1 - 1e-9 || `the length is $${size().toFixed(3)}$.`), why: 'For $\\alpha=\\frac37$ and $k=7$ all numbers $kn\\alpha$ are whole. So all points are the same.' },
          { goal: 'Take $\\alpha=\\sqrt2$ and $N\\ge50$, and find a mean longer than $0.2$.', setup: start, check: () => (a !== 's' ? 'take $\\alpha=\\sqrt2$.' : N() < 50 ? 'take a larger $N$.' : size() > 0.2 || `the length is $${size().toFixed(3)}$.`), why: '$12\\sqrt2\\approx16.971$ is almost whole. So for $k=12$ the points move slowly around the circle.' },
          { goal: 'Take $\\alpha=\\sqrt2$, and find a mean of length $1$ with $N\\ge2$.', setup: start, impossible: true, check: () => (a !== 's' ? 'take $\\alpha=\\sqrt2$.' : N() < 2 ? 'take a larger $N$.' : `the length is $${size().toFixed(3)}$.`), why: 'The first two points would have to be the same. Then $k\\sqrt2$ would be a whole number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many can survive?
  remove: {
    height: 300, last: 250,
    desc: 'The numbers from one to one hundred. Some remainders modulo three, five and seven are removed.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = [3, 5, 7].map((p) => slider(fig, `nt-r${p}`, 0, () => change())); const change = () => { goals.update(); draw(); }, w = () => S.map((s) => s.v), z = () => left(w()).length;
      function draw() {
        S.forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const L = left(w()); for (const n of range(1, 100)) { const on = L.includes(n), sq = Number.isInteger(Math.sqrt(n)), c = corners(-135 + 27 * ((n - 1) % 10), 97 - 24 * Math.floor((n - 1) / 10), 25, 22); P.path(c, { close: 1, fill: on ? paint(sq ? 'yellow' : 'blue') : 'var(--inset)', stroke: paint(on ? (sq ? 'yellow' : 'blue') : 'line'), 'stroke-width': 1 }); P.text([c[0][0] + 12.5, c[0][1] + 11], String(n), { ...SMALL, fill: on ? 'var(--on-accent)' : 'var(--mute)', 'text-anchor': 'middle' }, 0, 5); }
        const l = lines(fig, 312); l(48, `survivors: ${z()}`, bold('blue')); l(84, `bound: ${dec(bound(w()), 1)}`, BOLD); l(120, `squares among them: ${L.filter((n) => Number.isInteger(Math.sqrt(n))).length}`, bold('yellow'));
      }
      const start = () => { S.forEach((s) => { s.v = 0; }); };
      const goals = fig.goals({
        state: () => w(),
        targets: [
          { goal: 'Leave at most $10$ survivors.', setup: start, check: () => (z() <= 10 || `there are $${z()}$.`), why: 'For example, remove two classes modulo $3$, three modulo $5$ and four modulo $7$.' },
          { goal: 'Remove as many classes as you can and keep all ten squares. Leave fewer than $25$ survivors.', setup: start, check: () => (left(w()).filter((n) => Number.isInteger(Math.sqrt(n))).length < 10 ? 'a square is gone.' : z() < 25 || `there are $${z()}$ survivors.`), why: 'We can remove the classes without squares: one modulo $3$, two modulo $5$ and three modulo $7$.' },
          { goal: 'Find a choice with more survivors than the bound.', setup: start, impossible: true, check: () => `there are $${z()}$ survivors, and the bound is $${bound(w()).toFixed(1)}$.`, why: 'The large sieve inequality below proves the bound for each choice of classes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
