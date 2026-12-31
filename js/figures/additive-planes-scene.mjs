// ABOUTME: The figures of the page on additive number theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/additive-planes.mjs for the live figures.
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

const PI = Math.PI, range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** @param {number} a @param {number} b @returns {number} */
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** How often each number is the sum of two elements, where a + b and b + a count once. @param {number[]} A */
export const sums = (A) => { const c = /** @type {Record<string, number>} */ ({}); A.forEach((a, i) => A.slice(i).forEach((b) => { c[a + b] = (c[a + b] || 0) + 1; })); return c; };
/** A number m with m² + 1 divisible by p. */
export const ROOT = /** @type {Record<string, number>} */ ({ 13: 5, 17: 4, 29: 12 });
/** The points with whole coordinates and x² + y² = n. @param {number} n */
export const onCircle = (n) => { const r = Math.floor(Math.sqrt(n)); return range(-r, r).flatMap((x) => range(-r, r).filter((y) => x * x + y * y === n).map((y) => /** @type {Pt} */ ([x, y]))); };
/** The divisors of n with the remainder r modulo 4. @param {number} n @param {number} r */
export const divisors = (n, r) => range(1, n).filter((d) => n % d === 0 && d % 4 === r);
/** The smallest number of squares with the sum n, for n up to N. @param {number} N */
export const fewest = (N) => { const f = [0]; for (let n = 1; n <= N; n++) f[n] = 1 + Math.min(...range(1, Math.floor(Math.sqrt(n))).map((x) => f[n - x * x])); return f; };
/** The remainders modulo q that are sums of s powers with the exponent k. @param {number} k @param {number} q @param {number} s */
export const reach = (k, q, s) => { let R = new Set([0]); const P = new Set(range(0, q - 1).map((x) => range(1, k).reduce((v) => (v * x) % q, 1))); for (let i = 0; i < s; i++) R = new Set([...R].flatMap((r) => [...P].map((p) => (r + p) % q))); return R; };
/** The mean of the k-th powers of the shadows of a unit arrow on m directions. @param {number} m @param {number} k @param {number} t */
export const shadow = (m, k, t) => range(0, m - 1).reduce((s, j) => s + Math.cos(t - (PI * j) / m) ** k, 0) / m;
/** The partial sums of e(αx²) for x = 1, …, M. @param {number} al @param {number} M */
export const walk = (al, M) => { const w = [/** @type {Pt} */ ([0, 0])]; for (let x = 1; x <= M; x++) { const t = 2 * PI * ((al * x * x) % 1), [u, v] = w[x - 1]; w.push([u + Math.cos(t), v + Math.sin(t)]); } return w; };
const size = (/** @type {number} */ al, /** @type {number} */ M) => { let u = 0, v = 0; for (let x = 1; x <= M; x++) { const t = 2 * PI * ((al * x * x) % 1); u += Math.cos(t); v += Math.sin(t); } return Math.hypot(u, v); };
/** The mean length |S(a, q)|/q of the sum over the remainders. @param {number} a @param {number} q */
export const gauss = (a, q) => size(a / q, q) / q;
/** The fractions from 0 to 1 with denominators up to n. @param {number} n */
const farey = (n) => range(1, n).flatMap((c) => range(0, c).filter((a) => gcd(a, c) === 1).map((a) => /** @type {Pt} */ ([a, c]))).sort((x, y) => x[0] / x[1] - y[0] / y[1]);
/** The sum of the k-th powers up to n, and the first t terms of the formula for it. @param {number} k @param {number} n */
export const power = (k, n) => range(1, n).reduce((s, x) => s + x ** k, 0);
/** @param {number} k @param {number} n @param {number} t */
export const formula = (k, n, t) => [n ** (k + 1) / (k + 1), n ** k / 2, (k * n ** (k - 1)) / 12].slice(0, t).reduce((s, x) => s + x, 0);
/** The Bernoulli numbers. */
export const BER = (() => { const B = [1]; for (let m = 1; m <= 24; m++) { let s = 0, c = 1; for (let j = 0; j < m; j++) { s += c * B[j]; c = (c * (m + 1 - j)) / (j + 1); } B.push(m > 1 && m % 2 ? 0 : -s / (m + 1)); } return B; })();
/** The series of t/(eᵗ − 1) up to the degree K. @param {number} t @param {number} K */
export const series = (t, K) => { let s = 0, p = 1; for (let j = 0; j <= K; j++) { s += BER[j] * p; p *= t / (j + 1); } return s; };
const kernel = (/** @type {number} */ t) => (Math.abs(t) < 1e-9 ? 1 : t / Math.expm1(t));
/** 1/z plus the first N pairs of poles of π cot πz. @param {number} z @param {number} N */
export const poles = (z, N) => range(1, N).reduce((s, n) => s + (2 * z) / (z * z - n * n), 1 / z);
const cot = (/** @type {number} */ z) => PI / Math.tan(PI * z);
/** The sum of 1/k² for k < N, with the integral, the half term and K corrections. @param {number} N @param {number} K */
export const em = (N, K) => range(1, N - 1).reduce((s, k) => s + 1 / (k * k), 0) + 1 / N + 1 / (2 * N * N) + range(1, K).reduce((s, k) => s + BER[2 * k] / N ** (2 * k + 1), 0);

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: 28 }, (_, i) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / 14), z[1] + r * Math.sin((Math.PI * i) / 14)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

export const FIGURES = {
  // Towers of repeated sums.
  sums: {
    height: 300, last: 250,
    desc: 'The numbers 0 to 7 as buttons in a row. Above them the numbers 0 to 14 with one box for each pair of chosen numbers that has this sum. Sums that occur more than once are pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let A = [0, 1, 2, 5]; const change = () => { goals.update(); draw(); }, C = () => sums(A), D = () => Object.keys(C()).length;
      function draw() {
        fig.clear(); frame(P, 142, 126); const c = C(); for (const s of range(0, 14)) { const x = -126 + 18 * s; range(1, c[s] || 0).forEach((k) => P.path(corners(x - 7, -52 + 18 * (k - 1), 14, 14), { close: 1, fill: paint(c[s] > 1 ? 'pink' : 'blue'), stroke: 'none' })); P.text([x, -68], String(s), { ...SMALL, ...mid(c[s] ? 'ink' : 'mute') }, 0, 4); } P.path([[-138, -56], [138, -56]], { stroke: paint('mute') });
        for (const a of range(0, 7)) { const on = A.includes(a), z = /** @type {Pt} */ ([-119 + 34 * a, -104]); P.tap(`a${a}`, `the number ${a}`, on, corners(z[0] - 16, z[1] - 16, 32, 32), () => { A = on ? A.filter((b) => b !== a) : [...A, a].sort((u, v) => u - v); change(); }); knob(P, z, String(a), on, 'yellow'); }
        const l = lines(fig, 312), n = A.length; l(48, `A = {${A.join(', ')}}`, bold('yellow')); l(72, `|A| = ${n}`); l(108, `pairs: ${(n * (n + 1)) / 2}`); l(132, `different sums: ${D()}`, BOLD); l(168, 'one box for each pair'); l(192, 'pink: a sum that occurs', bold('pink')); l(216, 'more than once', bold('pink'));
      }
      const start = () => { A = [0, 1, 2, 5]; };
      const goals = fig.goals({
        state: () => [...A],
        targets: [
          { goal: 'Choose four numbers with only $7$ different sums.', setup: start, check: () => (A.length !== 4 ? 'choose four numbers.' : D() === 7 || `there are $${D()}$ different sums.`), hint: 'Take equal steps.', why: 'In $a,a+d,a+2d,a+3d$ each sum depends only on the total number of steps, from $0$ to $6$. A set with equal steps repeats as many sums as possible.' },
          { goal: 'Choose four numbers for which all $10$ sums are different.', setup: start, check: () => (A.length !== 4 ? 'choose four numbers.' : D() === 10 || `there are $${D()}$ different sums.`), hint: 'All differences must be different too. Try $0$, $1$ and two larger numbers.', why: 'If $a+b=c+d$, then $a-c=d-b$. So repeated sums are the same as repeated differences. A set without them is called a Sidon set.' },
          { goal: 'Choose four numbers with only $6$ different sums.', setup: start, impossible: true, check: () => (A.length !== 4 ? 'choose four numbers.' : `there are $${D()}$ different sums.`), why: 'Let $a\\lt b\\lt c\\lt d$. Then $a+a\\lt a+b\\lt a+c\\lt a+d\\lt b+d\\lt c+d\\lt d+d$. These are $7$ different sums already.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A lattice whose points have squares divisible by p.
  lattice: {
    height: 300, last: 250,
    desc: 'Points with whole coordinates. The points of the lattice are green, the other ones are small. The user moves the yellow point.',
    draw(fig) {
      const U = 20, P = fig.plane(152, 140, 1, 142, 126, true); let p = '29', z = /** @type {Pt} */ ([1, 1]); const change = () => { goals.update(); draw(); }, show = fig.choice('an-p', () => p, (/** @type {string} */ v) => { p = v; change(); }), at = (/** @type {Pt} */ w) => /** @type {Pt} */ ([U * w[0], U * w[1]]), keep = (/** @type {Pt} */ w) => /** @type {Pt} */ ([Math.max(-6, Math.min(6, Math.round(w[0]))), Math.max(-5, Math.min(5, Math.round(w[1])))]), has = (/** @type {Pt} */ w) => mod(w[0] - ROOT[p] * w[1], +p) === 0, n = () => z[0] ** 2 + z[1] ** 2;
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); for (const x of range(-6, 6)) for (const y of range(-5, 5)) { const on = has([x, y]); P.dot(at([x, y]), on ? 5 : 1.8, paint(on ? 'green' : 'mute')); } if (n()) P.path([[0, 0], at(z)], { stroke: paint('yellow'), 'stroke-width': 2 });
        P.drag('z', 'the point (x, y)', at(z), { step: U, r: 7, color: paint('yellow'), ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 130 && Math.abs(w[1]) < 112, by: (/** @type {Pt} */ d) => at(keep([z[0] + d[0], z[1] + d[1]])), say: () => `x = ${z[0]}, y = ${z[1]}` }, (/** @type {Pt} */ w) => { const v = keep([w[0] / U, w[1] / U]); if (v[0] === z[0] && v[1] === z[1]) return; z = v; change(); });
        const l = lines(fig, 312), m = ROOT[p]; l(48, `p = ${p}, m = ${m}`, BOLD); l(72, `${m}^{2} + 1 = ${m * m + 1} = ${(m * m + 1) / +p} · ${p}`); l(108, `x = ${neg(z[0])}, y = ${neg(z[1])}`, bold('yellow')); l(132, `x^{2} + y^{2} = ${n()}`, bold('yellow')); l(156, has(z) ? `= ${n() / +p} · ${p}` : `not divisible by ${p}`, bold(has(z) ? 'green' : 'mute')); l(192, `green: x − ${m}y is`, bold('green')); l(216, `divisible by ${p}`, bold('green'));
      }
      const start = (/** @type {string} */ v) => () => { p = v; z = [1, 1]; };
      const goals = fig.goals({
        state: () => [p, ...z],
        targets: [
          { goal: 'Take $p=13$. Find a point with $x^2+y^2=13$.', setup: start('29'), check: () => (p !== '13' ? 'take $p=13$.' : n() === 13 || `the sum is $${n()}$.`), hint: 'Look at the green points near $0$. Other points of the circle work too.', why: '$13=2^2+3^2$. There are eight such points. Four of them are green, and the other four are green for $m=-5$.' },
          { goal: 'Take $p=29$. Find a point with $x^2+y^2=29$.', setup: start('13'), check: () => (p !== '29' ? 'take $p=29$.' : n() === 29 || `the sum is $${n()}$.`), hint: 'Take the green point next to $0$.', why: '$29=5^2+2^2$. The circle around $0$ with the radius $\\sqrt{2p}$ is always large enough to contain a green point different from $0$.' },
          { goal: 'Take $p=17$. Find a green point different from $0$ with $x^2+y^2\\lt17$.', setup: start('13'), impossible: true, check: () => (p !== '17' ? 'take $p=17$.' : !n() ? 'this is the point $0$.' : !has(z) ? 'this point is not green.' : `the sum is $${n()}$.`), why: 'For a green point $x\\equiv my$, so $x^2+y^2\\equiv(m^2+1)y^2\\equiv0$ modulo $p$. A positive multiple of $17$ is not smaller than $17$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points on a circle and divisors.
  circle: {
    height: 300, last: 250,
    desc: 'Points with whole coordinates and the circle around 0 whose radius is the square root of n. The points on the circle are yellow.',
    draw(fig) {
      const U = 21, P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'an-n', 5, () => change()); const change = () => { goals.update(); draw(); }, r = () => onCircle(N.v).length, at = (/** @type {Pt} */ w) => /** @type {Pt} */ ([U * w[0], U * w[1]]);
      function draw() {
        N.show(String(N.v)); fig.clear(); frame(P, 142, 126); for (const x of range(-6, 6)) for (const y of range(-5, 5)) P.dot(at([x, y]), 2, paint('mute')); const R = U * Math.sqrt(N.v); P.path(range(0, 71).map((i) => /** @type {Pt} */ ([R * Math.cos((PI * i) / 36), R * Math.sin((PI * i) / 36)])), { close: 1, stroke: paint('blue'), 'stroke-width': 1.8 }); for (const z of onCircle(N.v)) P.dot(at(z), 5.5, paint('yellow'), WHITE);
        const l = lines(fig, 312), a = divisors(N.v, 1), b = divisors(N.v, 3); l(48, `n = ${N.v}`, bold('blue')); l(72, `points on the circle: ${r()}`, bold('yellow')); l(108, 'divisors with remainder 1:'); l(132, a.join(', '), bold('green')); l(156, 'divisors with remainder 3:'); l(180, b.join(', ') || 'none', bold('pink')); l(216, `4 · (${a.length} − ${b.length}) = ${4 * (a.length - b.length)}`, BOLD);
      }
      const start = () => { N.v = 5; };
      const goals = fig.goals({
        state: () => [N.v],
        targets: [
          { goal: 'Find a circle with $12$ points.', setup: start, check: () => (r() === 12 || `there are $${r()}$ points.`), hint: 'You need three divisors with the remainder $1$.', why: '$25$ has the divisors $1,5,25$. The points are $(\\pm5,0)$, $(0,\\pm5)$, $(\\pm3,\\pm4)$ and $(\\pm4,\\pm3)$.' },
          { goal: 'Find an $n$ with the remainder $1$ modulo $4$ and no points.', setup: start, check: () => (N.v % 4 !== 1 ? 'the remainder modulo $4$ is not $1$.' : r() === 0 || `there are $${r()}$ points.`), hint: 'It is not a prime number.', why: '$21=3\\cdot7$. The prime $3$ divides it exactly once, and $3$ has the remainder $3$. So the rule modulo $4$ is enough for primes, but not for all numbers.' },
          { goal: 'Find a circle with exactly $6$ points.', setup: start, impossible: true, check: () => `there are $${r()}$ points.`, why: 'A quarter turn sends the points of the circle to points of the circle, and none of them stays where it is. So they come in groups of four.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many squares does a number need?
  table: {
    height: 300, last: 250,
    desc: 'A table with the numbers from 0 to 63 in rows of eight. The colour says how many squares are needed: blue for at most two, green for three, pink for four. The chosen number has a yellow border.',
    draw(fig) {
      const W = 34, H = 27, P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'an-t', 23, () => change()), f = fewest(63); const change = () => { goals.update(); draw(); };
      function draw() {
        N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const box = (/** @type {number} */ n) => corners(-136 + W * (n % 8), 82 - H * Math.floor(n / 8) + (n < 0 ? H : 0), W - 2, H - 2);
        range(0, 7).forEach((r) => P.text([-120 + W * r, 116], String(r), SMALL, 0, 4)); for (const n of range(0, 63)) { P.path(box(n), { close: 1, fill: wash(f[n] < 3 ? 'blue' : f[n] === 3 ? 'green' : 'pink', f[n] === 4 ? 45 : 22), stroke: 'none' }); P.text([-120 + W * (n % 8), 94.5 - H * Math.floor(n / 8)], String(n), { ...SMALL, ...mid('ink') }, 0, 4); } P.path(box(N.v), { close: 1, stroke: paint('yellow'), 'stroke-width': 2.6 });
        const S = (() => { const o = []; let n = N.v; while (n > 0) { const x = range(1, Math.floor(Math.sqrt(n))).reverse().find((y) => f[n - y * y] === f[n] - 1) || 1; o.push(`${x}^{2}`); n -= x * x; } return o.join(' + ') || '0^{2}'; })();
        const l = lines(fig, 312); l(48, `${N.v} = ${S}`, bold('yellow')); l(84, 'smallest number of squares:'); l(108, String(Math.max(1, f[N.v])), BOLD); l(144, 'blue: 1 or 2', bold('blue')); l(168, 'green: 3', bold('green')); l(192, 'pink: 4', bold('pink')); l(228, 'above: remainder modulo 8');
      }
      const start = () => { N.v = 23; };
      const goals = fig.goals({
        state: () => [N.v],
        targets: [
          { goal: 'Find a number that needs four squares, but does not have the remainder $7$ modulo $8$.', setup: start, check: () => (f[N.v] < 4 ? 'this number needs fewer squares.' : N.v % 8 !== 7 || 'the remainder is $7$.'), hint: 'Take a pink number and multiply it by $4$.', why: '$28=4\\cdot7$ and $60=4\\cdot15$. If $4n$ is a sum of three squares, then all three numbers are even, and we can divide them by $2$. So $n$ is a sum of three squares too.' },
          { goal: 'Find an odd number that needs exactly three squares.', setup: start, check: () => (N.v % 2 === 0 ? 'this number is even.' : f[N.v] === 3 || (f[N.v] < 3 ? 'this number needs fewer squares.' : 'this number needs four squares.')), hint: 'Look at the column of $3$.', why: 'A number with the remainder $3$ modulo $4$ is never a sum of two squares. If it does not have the remainder $7$ modulo $8$, three squares are enough. Numbers such as $21=3\\cdot7$ need three squares because of section 2.' },
          { goal: 'Find a number that needs five squares.', setup: start, impossible: true, check: () => (f[N.v] === 4 ? 'four squares are enough.' : 'fewer than five squares are enough.'), why: 'Lagrange proved that four squares are always enough, for all numbers and not only for this table. The next section shows how.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two sets that must meet.
  meet: {
    height: 300, last: 250,
    desc: 'Two rows of the remainders from 0 to p − 1. In the upper row the remainders of the squares are marked, in the lower row those of −1 − b². The chosen ones are yellow, with a line between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'an-a', 0, () => change()), B = slider(fig, 'an-b', 0, () => change()); let p = '7'; const change = () => { goals.update(); draw(); }, show = fig.choice('an-q', () => p, (/** @type {string} */ v) => { p = v; change(); }), a = () => (A.v * A.v) % +p, b = () => mod(-1 - B.v * B.v, +p), t = () => A.v ** 2 + B.v ** 2 + 1;
      function draw() {
        show(); A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const q = +p, X = (/** @type {number} */ r) => (24 * (2 * r + 1 - q)) / 2, S = range(0, q - 1).map((x) => (x * x) % q), T = range(0, q - 1).map((x) => mod(-1 - x * x, q));
        P.path([[X(a()), 40], [X(b()), -40]], { stroke: paint(a() === b() ? 'green' : 'yellow'), 'stroke-width': 2.6 }); for (const r of range(0, q - 1)) { disk(P, [X(r), 52], String(r), S.includes(r), r === a() ? 'yellow' : 'blue'); disk(P, [X(r), -52], String(r), T.includes(r), r === b() ? 'yellow' : 'violet'); } P.text([0, 92], 'remainders of a^{2}', { ...NUM, ...mid('blue') }, 0, 5); P.text([0, -92], 'remainders of −1 − b^{2}', { ...NUM, ...mid('violet') }, 0, 5);
        const l = lines(fig, 312); l(48, `p = ${p}`, BOLD); l(72, `each row: ${(q + 1) / 2} of ${q} marked`); l(108, `a^{2} = ${A.v ** 2}: remainder ${a()}`, bold('blue')); l(132, `−1 − b^{2} = −${1 + B.v ** 2}:`, bold('violet')); l(156, `remainder ${b()}`, bold('violet')); l(192, `a^{2} + b^{2} + 1 = ${t()}`, BOLD); l(216, t() % q ? `not divisible by ${p}` : `= ${t() / q} · ${p}`, bold(t() % q ? 'mute' : 'green'));
      }
      const start = (/** @type {string} */ v) => () => { p = v; A.v = 0; B.v = 0; };
      const goals = fig.goals({
        state: () => [p, A.v, B.v],
        targets: [
          { goal: 'Take $p=7$. Find $a$ and $b$ with the same remainder in both rows.', setup: start('11'), check: () => (p !== '7' ? 'take $p=7$.' : a() === b() || 'the remainders are different.'), hint: 'The rows have the marked numbers $2$ and $4$ in common.', why: 'Then $a^2+b^2+1$ is divisible by $7$. This is $a^2+b^2+1^2+0^2$, a sum of four squares.' },
          { goal: 'Take $p=11$. Find $a$ and $b$ with $a^2+b^2+1=11$.', setup: start('7'), check: () => (p !== '11' ? 'take $p=11$.' : t() === 11 || `the sum is $${t()}$.`), hint: 'Which two squares have the sum $10$?', why: '$11=1^2+3^2+1^2+0^2$. In general the first sum we find is a larger multiple of $p$, and then we make it smaller.' },
          { goal: 'Take $p=7$ and $a=0$. Find a $b$ with the same remainder.', setup: start('11'), impossible: true, check: () => (p !== '7' ? 'take $p=7$.' : A.v !== 0 ? 'take $a=0$.' : 'the remainders are different.'), why: 'Then $b^2\\equiv-1$ modulo $7$. This has a solution only for $p=2$ and for primes with the remainder $1$ modulo $4$. So for four squares we need both $a$ and $b$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Pay a number with cubes.
  coins: {
    height: 300, last: 250,
    desc: 'A strip of n boxes in rows of ten. The boxes are filled with blocks of 27, blocks of 8 and single ones.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'an-c', 0, () => change()), E = slider(fig, 'an-e', 0, () => change()); let n = '23'; const change = () => { goals.update(); draw(); }, show = fig.choice('an-w', () => n, (/** @type {string} */ v) => { n = v; change(); }), left = () => +n - 27 * T.v - 8 * E.v, s = () => T.v + E.v + left();
      function draw() {
        show(); T.show(String(T.v)); E.show(String(E.v)); fig.clear(); frame(P, 142, 126); const ok = left() >= 0; range(0, +n - 1).forEach((i) => { const c = !ok ? 'pink' : i < 27 * T.v ? 'violet' : i < 27 * T.v + 8 * E.v ? (Math.floor((i - 27 * T.v) / 8) % 2 ? 'cyan' : 'blue') : 'yellow'; P.path(corners(-125 + 25 * (i % 10), 60 - 25 * Math.floor(i / 10), 22, 22), { close: 1, fill: wash(c, 55), stroke: paint(c) }); });
        const l = lines(fig, 312); l(48, `n = ${n}`, BOLD); l(84, `blocks of 27: ${T.v}`, bold('violet')); l(108, `blocks of 8: ${E.v}`, bold('blue')); l(132, ok ? `single ones: ${left()}` : 'the blocks are too large', bold(ok ? 'yellow' : 'pink')); if (ok) l(168, `number of cubes: ${s()}`, BOLD);
      }
      const start = (/** @type {string} */ v) => () => { n = v; T.v = 0; E.v = 0; };
      const goals = fig.goals({
        state: () => [n, T.v, E.v],
        targets: [
          { goal: 'Take $n=23$. Use only $9$ cubes.', setup: start('50'), check: () => (n !== '23' ? 'take $n=23$.' : left() < 0 ? 'the blocks are too large.' : s() === 9 || `these are $${s()}$ cubes.`), hint: '$27$ is too large. Use as many blocks of $8$ as possible.', why: '$23=2\\cdot8+7\\cdot1$. The number is just below $3\\cdot8$ and below $27$, so it needs many ones.' },
          { goal: 'Take $n=50$. Use only $8$ cubes.', setup: start('23'), check: () => (n !== '50' ? 'take $n=50$.' : left() < 0 ? 'the blocks are too large.' : s() === 8 || `these are $${s()}$ cubes.`), hint: 'The largest block is not always useful.', why: '$50=6\\cdot8+2$. With one block of $27$ we need at least $10$ cubes: $27+2\\cdot8+7$. So it is not always best to take the largest cube first.' },
          { goal: 'Take $n=23$. Use only $8$ cubes.', setup: start('50'), impossible: true, check: () => (n !== '23' ? 'take $n=23$.' : left() < 0 ? 'the blocks are too large.' : `these are $${s()}$ cubes.`), why: 'With $0$, $1$ or $2$ blocks of $8$ we need $23$, $16$ or $9$ cubes. There is no other way. So some numbers need $9$ cubes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which remainders can s powers reach?
  remainders: {
    height: 300, last: 250,
    desc: 'A ring with the remainders modulo 9 or modulo 16. Those that are sums of s powers are filled.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'an-s', 2, () => change()); let k = '3'; const change = () => { goals.update(); draw(); }, show = fig.choice('an-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), m = () => (k === '3' ? 9 : 16), R = () => reach(+k, m(), S.v), all = () => R().size === m();
      function draw() {
        show(); S.show(String(S.v)); fig.clear(); frame(P, 142, 126); const r = R(), one = reach(+k, m(), 1); range(0, m() - 1).forEach((i) => { const a = PI / 2 - (2 * PI * i) / m(); knob(P, [96 * Math.cos(a), 96 * Math.sin(a)], String(i), r.has(i), one.has(i) ? 'yellow' : 'blue'); }); P.text([0, 10], `x^{${k}} modulo ${m()}`, NUM, 0, 5); P.text([0, -14], `${S.v} ${S.v === 1 ? 'power' : 'powers'}`, NUM, 0, 5);
        const l = lines(fig, 312); l(48, k === '3' ? 'cubes modulo 9' : 'fourth powers modulo 16', BOLD); l(72, 'yellow: one power', bold('yellow')); l(96, [...one].sort((a, b) => a - b).join(', '), bold('yellow')); l(132, 'blue: other sums that occur', bold('blue')); l(168, `reached: ${r.size} of ${m()}`, bold(all() ? 'green' : 'pink')); if (!all()) { const M = range(0, m() - 1).filter((i) => !r.has(i)); l(204, 'missing:'); l(228, M.length > 7 ? `${M.slice(0, 6).join(', ')}, …, ${M[M.length - 1]}` : M.join(', '), BOLD); }
      }
      const start = (/** @type {string} */ v, /** @type {number} */ s) => () => { k = v; S.v = s; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take cubes. Find the smallest $s$ that reaches all remainders.', setup: start('4', 2), check: () => (k !== '3' ? 'take cubes.' : !all() ? 'some remainders are missing.' : S.v === 4 || 'a smaller number is enough.'), hint: 'Which remainders are the last ones to be reached?', why: 'With three cubes the remainders $4$ and $5$ are missing. So infinitely many numbers need at least four cubes: $4,5,13,14,22,\\dots$' },
          { goal: 'Take fourth powers. Find the smallest $s$ that reaches all remainders.', setup: start('3', 2), check: () => (k !== '4' ? 'take fourth powers.' : !all() ? 'some remainders are missing.' : S.v === 15 || 'a smaller number is enough.'), hint: 'A fourth power has only the remainders $0$ and $1$.', why: 'Each fourth power adds at most $1$ to the remainder. So the remainder $15$ needs $15$ of them.' },
          { goal: 'Take three cubes and reach the remainder $4$.', setup: start('3', 2), impossible: true, check: () => (k !== '3' ? 'take cubes.' : S.v !== 3 ? 'take $s=3$.' : 'the remainder $4$ is missing.'), why: 'A cube has the remainder $0$, $1$ or $-1$ modulo $9$. Three of them give a number from $-3$ to $3$, and neither $4$ nor $4-9=-5$ is among them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sums of powers of shadows.
  shadows: {
    height: 300, last: 250,
    desc: 'An arrow from 0 with a green curve. In each direction the distance of the curve from 0 is the sum of the powers of the shadows. Lines show the chosen directions. A dashed circle shows the mean value.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'an-r', 4, () => change()); let m = '2', k = '2'; const change = () => { goals.update(); draw(); }, show = fig.choice('an-m', () => m, (/** @type {string} */ v) => { m = v; change(); }), pick = fig.choice('an-j', () => k, (/** @type {string} */ v) => { k = v; change(); }), t = () => (PI * T.v) / 24, mean = () => ({ 2: 1 / 2, 4: 3 / 8, 6: 5 / 16 })[k] || 1, same = () => +m > +k / 2, rad = (/** @type {number} */ u) => (62 * shadow(+m, +k, u)) / mean(), dir = (/** @type {number} */ r, /** @type {number} */ u) => /** @type {Pt} */ ([r * Math.cos(u), r * Math.sin(u)]);
      function draw() {
        show(); pick(); T.show(`${7.5 * T.v}°`); fig.clear(); frame(P, 142, 126); for (const j of range(0, +m - 1)) { const u = (PI * j) / +m; P.path([dir(-122, u), dir(122, u)], { stroke: paint('violet'), 'stroke-width': 1.4 }); P.dot(dir(104 * Math.cos(t() - u), u), 4, paint('violet')); } P.path(range(0, 71).map((i) => dir(62, (PI * i) / 36)), { close: 1, stroke: paint('mute'), 'stroke-dasharray': '4 4' }); P.path(range(0, 143).map((i) => dir(rad((PI * i) / 72), (PI * i) / 72)), { close: 1, stroke: paint('green'), 'stroke-width': 2.6 });
        go(P, [0, 0], dir(104, t()), 0, 'yellow', 2.4); P.dot(dir(rad(t()), t()), 5, paint('green'), WHITE); const l = lines(fig, 312), c = range(0, +m - 1).map((j) => Math.cos(t() - (PI * j) / +m)); l(48, `${m} directions, power ${k}`, BOLD); l(72, 'shadows of the arrow:', bold('violet')); l(96, c.map((x) => dec(x, 2)).join(', '), bold('violet')); l(132, 'sum of their powers:', bold('green')); l(156, dec(+m * shadow(+m, +k, t()), 3), bold('green')); l(192, `mean over all arrows: ${dec(+m * mean(), 3)}`); l(228, 'green: this sum all around', bold('green'));
      }
      const start = (/** @type {string} */ a, /** @type {string} */ b) => () => { m = a; k = b; T.v = 4; };
      const goals = fig.goals({
        state: () => [m, k, T.v],
        targets: [
          { goal: 'Take the power $4$. Find a number of directions for which the green curve is a circle.', setup: start('2', '4'), check: () => (k !== '4' ? 'take the power $4$.' : same() || 'the curve is not a circle.'), hint: 'Two directions are not enough.', why: 'For three directions the sum of the fourth powers is $\\frac98$ for each arrow of length $1$. So $\\frac98(x^2+y^2)^2$ is a sum of three fourth powers of $x$ and $y$ combined.' },
          { goal: 'Take the power $6$. Find a number of directions for which the green curve is a circle.', setup: start('2', '4'), check: () => (k !== '6' ? 'take the power $6$.' : same() || 'the curve is not a circle.'), hint: 'You need more directions than for the power $4$.', why: 'For the power $2k$ one needs at least $k+1$ directions in the plane. The number grows, but it is finite for each exponent.' },
          { goal: 'Take two directions and the power $4$. Turn the arrow until its sum is $\\frac32$.', setup: start('2', '2'), impossible: true, check: () => (m !== '2' || k !== '4' ? 'take two directions and the power $4$.' : `the sum is $${dec(2 * shadow(2, 4, t()), 3)}$.`), why: 'The sum is $\\cos^4t+\\sin^4t$. It is never larger than $\\cos^2t+\\sin^2t=1$, and it goes down to $\\frac12$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Add twelve arrows.
  walk: {
    height: 300, last: 250,
    desc: 'A path of twelve steps of the same length. Step number x points in the direction with the angle 2π times α times x². The yellow arrow goes from the start to the end.',
    draw(fig) {
      const M = 12, P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'an-al', 7, () => change()); const change = () => { goals.update(); draw(); }, al = () => A.v / 60, W = () => walk(al(), M), f = () => { const e = W()[M]; return Math.hypot(e[0], e[1]); }, name = () => { const g = gcd(A.v, 60); return A.v ? `${A.v / g}/${60 / g}` : '0'; };
      function draw() {
        A.show(name()); fig.clear(); frame(P, 142, 126); const w = W().map((z) => /** @type {Pt} */ ([10 * z[0], 10 * z[1]])); P.path([[-134, 0], [134, 0]], { stroke: paint('line') }); P.path([[0, -118], [0, 118]], { stroke: paint('line') }); P.path(w, { stroke: paint('blue'), 'stroke-width': 2 }); w.slice(1, -1).forEach((z) => P.dot(z, 2.4, paint('blue'))); if (f() > 1) go(P, [0, 0], w[M], 0, 'yellow', 2.4); P.dot(w[M], 4.5, paint('yellow'), WHITE); P.dot([0, 0], 4, paint('ink'));
        const l = lines(fig, 312); l(48, `α = ${name()}`, BOLD); l(84, 'step x turns by α · x^{2}', bold('blue')); l(108, 'full turns', bold('blue')); l(144, 'distance start to end:', bold('yellow')); l(168, `|f(α)| = ${dec(f(), 2)}`, bold('yellow')); l(204, 'at most 12 steps');
      }
      const start = () => { A.v = 7; };
      const goals = fig.goals({
        state: () => [A.v],
        targets: [
          { goal: 'Find an $\\alpha$ for which all steps point in the same direction.', setup: start, check: () => (f() > 11.99 || `the distance is $${dec(f(), 2)}$.`), hint: 'Then $\\alpha x^2$ must be a whole number for all $x$.', why: 'For $\\alpha=0$ each step points to the right, so $f(0)=12$. This is the largest possible value.' },
          { goal: 'Find an $\\alpha$ for which the path returns to its start.', setup: start, check: () => (f() < 0.01 || `the distance is $${dec(f(), 2)}$.`), hint: 'Try to make the steps point left and right in turn.', why: 'For $\\alpha=\\frac12$ the step $x$ points to the right if $x$ is even and to the left if $x$ is odd. The fractions $\\frac16$ and $\\frac56$ work too.' },
          { goal: 'Find an $\\alpha$ with $|f(\\alpha)|\\gt12$.', setup: start, impossible: true, check: () => `the distance is $${dec(f(), 2)}$.`, why: 'There are twelve steps of length $1$. The way back to the start cannot be longer than the path.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Peaks at the fractions.
  peaks: {
    height: 300, last: 250,
    desc: 'The graph of the length of the sum of 60 steps, divided by 60, for α from 0 to 1. It has a high peak at both ends and smaller ones at some fractions. A yellow line marks the chosen fraction.',
    draw(fig) {
      const L = farey(8), P = fig.plane(152, 140, 1, 142, 126, true), G = range(0, 260).map((i) => Math.max(...range(0, 11).map((j) => size((i + (j - 6) / 12) / 260, 60))) / 60), A = slider(fig, 'an-f', 9, () => change()); const change = () => { goals.update(); draw(); }, z = () => L[A.v], h = () => gauss(z()[0], z()[1]), name = () => (z()[1] === 1 ? String(z()[0]) : `${z()[0]}/${z()[1]}`);
      function draw() {
        A.show(name()); fig.clear(); frame(P, 142, 126); const x = -130 + (260 * z()[0]) / z()[1], y = (/** @type {number} */ v) => -92 + 196 * v; P.path([[-134, -92], [134, -92]], { stroke: paint('mute') }); for (const [t, s] of /** @type {[number, string][]} */ ([[0, '0'], [1 / 4, '1/4'], [1 / 2, '1/2'], [3 / 4, '3/4'], [1, '1']])) P.text([-130 + 260 * t, -110], s, SMALL, 0, 4); P.path([[x, -92], [x, 116]], { stroke: paint('yellow'), 'stroke-dasharray': '4 3', 'stroke-width': 1.6 }); P.path(G.map((v, i) => /** @type {Pt} */ ([-130 + i, y(v)])), { stroke: paint('blue'), 'stroke-width': 1.8 }); P.dot([x, y(h())], 5, paint('yellow'), WHITE);
        const l = lines(fig, 312), q = z()[1]; l(48, `α = ${name()}`, bold('yellow')); l(72, `denominator q = ${q}`); l(108, 'height for long sums:', bold('yellow')); l(132, h() < 1e-9 ? '0' : dec(h(), 3), bold('yellow')); l(168, `1/√q = ${dec(1 / Math.sqrt(q), 3)}`); l(204, 'blue: |f(α)|/60', bold('blue'));
      }
      const start = () => { A.v = 9; };
      const goals = fig.goals({
        state: () => [A.v],
        targets: [
          { goal: 'Find the highest peak between $0$ and $1$, not at the ends.', setup: start, check: () => (z()[1] === 1 ? 'this is an end.' : z()[1] === 4 || 'there is a higher peak.'), hint: 'It is higher than $\\frac1{\\sqrt q}$.', why: 'At $\\frac14$ and $\\frac34$ the height is $\\frac1{\\sqrt2}$. Squares have only the remainders $0$ and $1$ modulo $4$, so the steps have only two directions.' },
          { goal: 'Find a fraction where the height is $0$.', setup: start, check: () => (h() < 1e-9 || `the height is $${dec(h(), 3)}$.`), hint: 'The denominator is even.', why: 'For $q=2$ and $q=6$, and for all $q$ with the remainder $2$ modulo $4$, the steps of one period cancel. A small denominator does not always give a peak.' },
          { goal: 'Find a fraction with the denominator $7$ whose height is larger than for the denominator $5$.', setup: start, impossible: true, check: () => (z()[1] !== 7 ? 'take the denominator $7$.' : `the height is $${dec(h(), 3)}$.`), why: 'For each odd $q$ the height is exactly $\\frac1{\\sqrt q}$, for all numerators. And $\\frac1{\\sqrt7}\\lt\\frac1{\\sqrt5}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A sum compared with an area.
  stairs: {
    height: 300, last: 250,
    desc: 'Steps of the heights 1 to the k, 2 to the k and so on up to n to the k, and the curve x to the k. The boxes reach above the curve.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'an-h', 5, () => change()), T = slider(fig, 'an-u', 1, () => change()); let k = '2'; const change = () => { goals.update(); draw(); }, show = fig.choice('an-i', () => k, (/** @type {string} */ v) => { k = v; change(); }), d = () => power(+k, N.v) - formula(+k, N.v, T.v), exact = () => Math.abs(d()) < 1e-6;
      function draw() {
        show(); N.show(String(N.v)); T.show(String(T.v)); fig.clear(); frame(P, 142, 126); const n = N.v, X = (/** @type {number} */ x) => -120 + (240 * x) / n, Y = (/** @type {number} */ x) => -100 + 205 * (x / n) ** +k; for (const j of range(1, n)) P.path([[X(j - 1), -100], [X(j), -100], [X(j), Y(j)], [X(j - 1), Y(j)]], { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 1.4 }); P.path(range(0, 60).map((i) => /** @type {Pt} */ ([X((n * i) / 60), Y((n * i) / 60)])), { stroke: paint('yellow'), 'stroke-width': 2.4 }); for (const j of range(1, n)) P.text([X(j - 0.5), -113], String(j), SMALL, 0, 4);
        const l = lines(fig, 312), G = +k + 1, TX = [`n^{${G}}/${G}`, k === '1' ? ' + n/2' : ` + n^{${k}}/2`, k === '1' ? ' + 1/12' : k === '2' ? ' + n/6' : ' + n^{2}/4'].slice(0, T.v).join(''); l(48, `1^{${k}} + … + ${n}^{${k}} = ${power(+k, n)}`, bold('blue')); l(84, 'terms of the formula:', bold('yellow')); l(108, TX, BOLD); l(132, `= ${dec(formula(+k, n, T.v), 3)}`, BOLD); l(168, exact() ? 'exactly the sum' : `sum minus formula: ${dec(d(), 3)}`, bold(exact() ? 'green' : 'pink')); l(204, 'blue: the sum', bold('blue')); l(228, `yellow: the curve x^{${k}}`, bold('yellow'));
      }
      const start = (/** @type {string} */ v) => () => { k = v; N.v = 5; T.v = 1; };
      const goals = fig.goals({
        state: () => [k, N.v, T.v],
        targets: [
          { goal: 'Take the exponent $1$. Find the number of terms for which the formula is exact.', setup: start('2'), check: () => (k !== '1' ? 'take the exponent $1$.' : exact() || 'the formula is not exact.'), hint: 'Try different numbers of terms.', why: '$1+2+\\dots+n=\\frac{n^2}2+\\frac n2$. Here the third number would be wrong: a constant term never occurs, because the sum is $0$ for $n=0$.' },
          { goal: 'Take the exponent $3$. Find the smallest number of terms for which the formula is exact.', setup: start('2'), check: () => (k !== '3' ? 'take the exponent $3$.' : exact() || 'the formula is not exact.'), hint: 'Each term corrects the one before.', why: '$1^3+\\dots+n^3=\\frac{n^4}4+\\frac{n^3}2+\\frac{n^2}4=\\bigl(\\frac{n(n+1)}2\\bigr)^2$. So the sum of the cubes is the square of $1+2+\\dots+n$.' },
          { goal: 'Take only one term. Find an exponent and an $n$ for which it is exact.', setup: start('2'), impossible: true, check: () => (T.v !== 1 ? 'take one term.' : 'the formula is too small.'), why: 'The first term is the area under the curve. All boxes reach above the curve, so the sum is always larger than this area.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function and its series.
  series: {
    height: 300, last: 250,
    desc: 'The graph of t over e to the t minus 1 in blue and the partial sum of its series up to the degree K in green. Two dashed lines stand at plus and minus 2π. Yellow marks the chosen t.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'an-d', 1, () => change()), T = slider(fig, 'an-x', 4, () => change()); const change = () => { goals.update(); draw(); }, t = () => T.v / 2, e = (/** @type {number} */ k) => Math.abs(series(t(), k) - kernel(t()));
      function draw() {
        K.show(String(K.v)); T.show(neg(t())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => 14 * x, Y = (/** @type {number} */ y) => -40 + 16 * y, c = (/** @type {(x: number) => number} */ f) => range(-90, 90).map((i) => /** @type {Pt} */ ([X(i / 10), Y(f(i / 10))])).filter((z) => z[1] > -98 && z[1] < 122); P.path([[-134, -40], [134, -40]], { stroke: paint('mute') }); P.path([[0, -118], [0, 118]], { stroke: paint('line') }); for (const s of [-1, 1]) { P.path([[X(2 * PI * s), -100], [X(2 * PI * s), 118]], { stroke: paint('pink'), 'stroke-dasharray': '5 4' }); P.text([X(2 * PI * s), -112], s < 0 ? '−2π' : '2π', { ...NUM, 'font-size': 13, ...mid('pink') }, 0, 4); }
        P.path(c(kernel), { stroke: paint('blue'), 'stroke-width': 5, 'stroke-opacity': 0.55 }); P.path(c((x) => series(x, K.v)), { stroke: paint('green'), 'stroke-width': 2.2 }); P.dot([X(t()), Y(kernel(t()))], 5, paint('yellow'), WHITE); const l = lines(fig, 312), b = BER[K.v]; l(48, `t = ${neg(t())}`, bold('yellow')); l(72, `t/(e^{t} − 1) = ${dec(kernel(t()), 4)}`, bold('blue')); l(108, `series up to degree ${K.v}:`, bold('green')); l(132, dec(series(t(), K.v), 4), bold('green')); l(156, `error: ${e(K.v).toFixed(4)}`); l(192, `B_{${K.v}} = ${['1', '−1/2', '1/6', '0', '−1/30', '0', '1/42', '0', '−1/30', '0', '5/66', '0', '−691/2730'][K.v]}`, BOLD); if (b === 0) l(216, 'the last term is 0', bold('pink'));
      }
      const start = () => { K.v = 1; T.v = 4; };
      const goals = fig.goals({
        state: () => [K.v, T.v],
        targets: [
          { goal: 'Take $t=2$. Make the error smaller than $0.001$.', setup: start, check: () => (T.v !== 4 ? 'take $t=2$.' : e(K.v) < 0.001 || `the error is $${e(K.v).toFixed(4)}$.`), hint: 'Increase the degree.', why: 'With the degree $6$ the error is about $0.0002$. Inside the dashed lines the series converges, and it is faster the closer $t$ is to $0$.' },
          { goal: 'Find a $t$ for which the degree $12$ gives a larger error than the degree $2$.', setup: start, check: () => (K.v !== 12 ? 'take the degree $12$.' : e(12) > e(2) || 'the error is smaller than for the degree $2$.'), hint: 'Go outside the dashed lines.', why: 'The function has poles at $t=\\pm2\\pi i$, because $e^t=1$ there. So the series converges only for $|t|\\lt2\\pi$, although we see nothing special on the real line.' },
          { goal: 'Find an odd degree $K\\gt1$ whose last term is not $0$.', setup: start, impossible: true, check: () => (K.v % 2 === 0 || K.v === 1 ? 'take an odd degree larger than $1$.' : 'the last term is $0$.'), why: 'The function $\\frac t{e^t-1}+\\frac t2$ does not change if we replace $t$ by $-t$. So $B_1=-\\frac12$ is the only odd Bernoulli number that is not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function built from its poles.
  poles: {
    height: 300, last: 250,
    desc: 'The graph of π times the cotangent of πz in blue, with a pole at each whole number, and in green the sum with only some of the poles. Yellow marks the chosen z.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'an-l', 0, () => change()), Z = slider(fig, 'an-z', 2, () => change()); const change = () => { goals.update(); draw(); }, z = () => (Z.v + 0.5) / 5, d = () => Math.abs(poles(z(), N.v) - cot(z())), half = () => Z.v === 2;
      function draw() {
        N.show(String(N.v)); Z.show(dec(z(), 1)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => 52 * x, Y = (/** @type {number} */ y) => 10 * y, c = (/** @type {(x: number) => number} */ f, /** @type {any} */ s) => { let r = /** @type {Pt[]} */ ([]); const end = () => { if (r.length > 1) P.path(r, s); r = []; }; for (const i of range(-254, 254)) { const x = i / 100 + 0.001, y = f(x); if (Math.abs(y) < 11 && !(r.length && Math.abs(Y(y) - r[r.length - 1][1]) > 80)) r.push([X(x), Y(y)]); else end(); } end(); };
        P.path([[-134, 0], [134, 0]], { stroke: paint('mute') }); for (const n of [-2, -1, 1, 2]) P.text([X(n), 0], neg(n), SMALL, n < 0 ? 14 : 10, 14); c(cot, { stroke: paint('blue'), 'stroke-width': 5, 'stroke-opacity': 0.55 }); c((x) => poles(x, N.v), { stroke: paint('green'), 'stroke-width': 2.2 }); P.dot([X(z()), Y(Math.max(-11.5, Math.min(11.5, cot(z()))))], 5, paint('yellow'), WHITE);
        const l = lines(fig, 312); l(48, `z = ${dec(z(), 1)}`, bold('yellow')); l(72, `π cot πz = ${dec(cot(z()), 3)}`, bold('blue')); l(108, N.v ? `poles from −${N.v} to ${N.v}:` : 'only the pole at 0:', bold('green')); l(132, dec(poles(z(), N.v), 3), bold('green')); l(168, `difference: ${dec(d(), 3)}`, BOLD);
      }
      const start = () => { N.v = 0; Z.v = 2; };
      const goals = fig.goals({
        state: () => [N.v, Z.v],
        targets: [
          { goal: 'Take $z=0.5$. Make the difference smaller than $0.2$.', setup: start, check: () => (!half() ? 'take $z=0.5$.' : d() < 0.2 || `the difference is $${dec(d(), 3)}$.`), hint: 'Add more poles.', why: 'Here the difference is $\\frac2{2N+1}$. So it goes to $0$, but slowly.' },
          { goal: 'Take only the pole at $0$. Find a $z$ where the difference is larger than $5$.', setup: start, check: () => (N.v ? 'take no other pole.' : d() > 5 || `the difference is $${dec(d(), 3)}$.`), hint: 'Go near a pole that is missing.', why: 'Near $z=1$ the function behaves like $\\frac1{z-1}$. Without this term the sum cannot follow it. Near $z=2$ the same happens with $\\frac1{z-2}$.' },
          { goal: 'Take $z=0.5$. Find a number of poles for which the difference is exactly $0$.', setup: start, impossible: true, check: () => (!half() ? 'take $z=0.5$.' : `the difference is $${dec(d(), 3)}$.`), why: 'The difference is $\\frac2{2N+1}$, and this is never $0$. Only the infinite sum is equal to the function.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Corrections that help and corrections that harm.
  errors: {
    height: 300, last: 250,
    desc: 'The error of the formula on a scale of powers of ten, for K = 0 to 10 corrections. The points go down first and then up again for small N. The yellow point is the chosen K.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'an-y', 2, () => change()), K = slider(fig, 'an-v', 0, () => change()), Z2 = (PI * PI) / 6; const change = () => { goals.update(); draw(); }, e = (/** @type {number} */ k) => Math.abs(em(N.v, k) - Z2), sci = (/** @type {number} */ x) => { if (x >= 0.001) return dec(x, 4); const n = Math.floor(Math.log10(x)); return `${dec(x / 10 ** n, 1)} · 10^{${neg(n)}}`; };
      function draw() {
        N.show(String(N.v)); K.show(String(K.v)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ k) => -96 + 22 * k, Y = (/** @type {number} */ v) => 70 + 14 * Math.max(-12, Math.min(3, Math.log10(v))); for (const g of [0, -3, -6, -9]) { P.path([[-106, 70 + 14 * g], [134, 70 + 14 * g]], { stroke: paint('line') }); P.text([-122, 70 + 14 * g], g ? `10^{−${-g}}` : '1', SMALL, 0, 4); } P.path(range(0, 10).map((k) => /** @type {Pt} */ ([X(k), Y(e(k))])), { stroke: paint('blue'), 'stroke-width': 1.6 }); for (const k of range(0, 10)) { P.dot([X(k), Y(e(k))], k === K.v ? 7 : 4, paint(k === K.v ? 'yellow' : 'blue'), WHITE); P.text([X(k), -114], String(k), SMALL, 0, 4); }
        const l = lines(fig, 312); l(48, `N = ${N.v}, K = ${K.v}`, BOLD); l(84, 'the formula gives'); l(108, dec(em(N.v, K.v), 9), bold('yellow')); l(132, `π^{2}/6 = ${dec(Z2, 9)}`, bold('green')); l(168, `error: ${sci(e(K.v))}`, bold('yellow')); l(204, 'below: the number K'); l(228, 'left: size of the error');
      }
      const start = () => { N.v = 2; K.v = 0; };
      const goals = fig.goals({
        state: () => [N.v, K.v],
        targets: [
          { goal: 'Make the error smaller than $10^{-8}$.', setup: start, check: () => (e(K.v) < 1e-8 || `the error is larger.`), hint: 'Take a larger $N$ and then some corrections.', why: 'With $N=5$ we add only four terms of the series and a few corrections. The series alone would need about $10^8$ terms.' },
          { goal: 'Take $N=1$. Find a $K\\gt0$ for which the next correction makes the error larger.', setup: start, check: () => (N.v !== 1 ? 'take $N=1$.' : !K.v ? 'take $K\\gt0$.' : K.v === 10 ? 'take a smaller $K$.' : e(K.v + 1) > e(K.v) || 'the next correction still helps.'), hint: 'Look at where the points go up.', why: 'The numbers $B_{2k}$ grow faster than each power. So for a fixed $N$ the corrections become smaller first, and then larger without end.' },
          { goal: 'Take $N=1$. Make the error smaller than $0.01$.', setup: start, impossible: true, check: () => (N.v !== 1 ? 'take $N=1$.' : `the error is $${e(K.v) > 99 ? 'very large' : dec(e(K.v), 4)}$.`), why: 'For $N=1$ the smallest error is about $0.0116$, at $K=2$. More corrections do not help here. One must take a larger $N$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
