// ABOUTME: The figures of the page on modularity and Fermat's last theorem: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/frey-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** @param {number} a @param {number} b @returns {number} */
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** The primes of n with their exponents. @param {number} n @returns {Pt[]} */
export const factor = (n) => { const r = /** @type {Pt[]} */ ([]); for (let p = 2; n > 1; p++) { let e = 0; while (n % p === 0) { n /= p; e++; } if (e) r.push([p, e]); } return r; };
/** The curve of a + b = c with coprime a, b and 16 | b: the primes of abc with their exponents in the minimal discriminant. @param {number} a @param {number} b @returns {Pt[]} */
export const curve = (a, b) => factor(a * b * (a + b)).map(([p, e]) => [p, 2 * e - (p === 2 ? 8 : 0)]);
/** The conductor: the product of the primes with an exponent larger than 0. @param {Pt[]} L */
export const conductor = (L) => L.reduce((s, [p, e]) => (e > 0 ? s * p : s), 1);
/** The solutions of y² + y = x³ - x² modulo p. @param {number} p @returns {Pt[]} */
export const points = (p) => range(0, p - 1).flatMap((x) => range(0, p - 1).filter((y) => (((y * y + y - x * x * x + x * x) % p) + p) % p === 0).map((y) => /** @type {Pt} */ ([x, y])));
/** The first n coefficients of q ∏ (1 - q^k)²(1 - q^11k)²; the coefficient of q^i has the index i. @param {number} n */
export const product = (n) => { let c = range(0, n).map((i) => (i === 1 ? 1 : 0)); for (const s of [1, 11]) for (let k = s; k <= n; k += s) for (let j = 0; j < 2; j++) c = c.map((v, i) => v - (i >= k ? c[i - k] : 0)); return c; };
/** The dimension of the cusp forms of weight 2 and level N, for N without a square factor. @param {number[]} P  the primes of N */
export const forms = (P) => { const n = (/** @type {number} */ d, /** @type {number} */ p) => range(0, p - 1).filter((x) => (d === 1 ? x * x + 1 : x * x + x + 1) % p === 0).length, f = (/** @type {(p: number) => number} */ g) => P.reduce((s, p) => s * g(p), 1); return Math.round(1 + f((p) => p + 1) / 12 - f((p) => n(1, p)) / 4 - f((p) => n(3, p)) / 3 - 2 ** P.length / 2) + 0; };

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

/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

export const FIGURES = {
  // From a sum to a curve.
  abc: {
    height: 300, last: 250,
    desc: 'Three numbers with a + b = c. Below are the primes that divide them, each with its exponent in the discriminant.',
    draw(fig) {
      const AL = [1, 3, 5, 7, 9, 11, 13, 15, 17, 25, 27, 49, 81, 125, 243], BL = [16, 32, 48, 64, 80, 96, 128, 240, 256, 512], P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'mf-a', 4, () => change()), B = slider(fig, 'mf-b', 0, () => change()); const change = () => { goals.update(); draw(); }, a = () => AL[A.v], b = () => BL[B.v], good = () => gcd(a(), b()) === 1, L = () => curve(a(), b()), N = () => conductor(L()), power = (/** @type {number} */ n) => factor(n).map(([p, e]) => `${p}${e > 1 ? [...String(e)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('') : ''}`).join('·') || '1';
      function draw() {
        A.show(String(a())); B.show(String(b())); fig.clear(); frame(P, 142, 126); P.text([0, 92], `${a()} + ${b()} = ${a() + b()}`, { ...NUM, 'font-size': 19, ...mid('yellow') }, 0, 6); P.text([0, 62], `${power(a())}  +  ${power(b())}  =  ${power(a() + b())}`, NUM, 0, 5); if (!good()) P.text([0, -20], 'the numbers have a common factor', { ...NUM, ...mid('pink') }, 0, 5); else { const l = L(), w = 46; P.text([0, 26], 'primes', { ...NUM, ...mid('mute') }, 0, 5); P.text([0, -92], 'exponents in the discriminant', { ...NUM, ...mid('mute') }, 0, 5); l.forEach(([p, e], i) => { const x = (i - (l.length - 1) / 2) * w, five = e % 5 === 0; P.text([x, -2], String(p), NUM, 0, 5); P.path(corners(x - 19, -56, 38, 38), { close: 1, fill: e ? wash(five ? 'green' : 'blue', 30) : 'var(--inset)', stroke: paint(e ? (five ? 'green' : 'blue') : 'mute'), 'stroke-width': 1.8 }); P.text([x, -37], String(e), NUM, 0, 5); }); }
        const l = lines(fig, 312); if (good()) { l(48, 'y² = x(x − a)(x + b)', BOLD); l(72, 'signs chosen as in the text', START); l(108, 'the conductor:'); l(132, `N = ${N()}`, bold('yellow')); l(168, 'product of the primes with'); l(192, 'an exponent larger than 0'); l(228, 'green: divisible by 5', bold('green')); } else l(48, 'choose other numbers', bold('pink'));
      }
      const start = () => { A.v = 4; B.v = 0; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find a curve with the conductor $42$.', setup: start, check: () => (!good() ? 'the numbers have a common factor.' : N() === 42 || `the conductor is $${N()}$.`), hint: 'You need only the primes $2$, $3$ and $7$. Try $49$.', why: '$49+32=81$ is $7^2+2^5=3^4$. The three numbers are large, but the curve has only the bad primes $2,3,7$.' },
          { goal: 'Find a curve with an exponent that is divisible by $5$ and larger than $0$.', setup: start, check: () => (!good() ? 'the numbers have a common factor.' : L().some(([, e]) => e > 0 && e % 5 === 0) || 'there is none.'), hint: 'A fifth power gives the exponent $10$.', why: 'The number $243=3^5$ gives the exponent $10$ at $3$, and $512=2^9$ gives $2\\cdot9-8=10$ at $2$.' },
          { goal: 'Find a curve for which all exponents are divisible by $5$.', setup: start, impossible: true, check: () => (!good() ? 'the numbers have a common factor.' : 'some exponent is not divisible by $5$.'), why: 'It is not only that the lists are short. Such numbers would solve an equation $x^5+16y^5=z^5$. By the methods of this page there is no solution in positive whole numbers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Count points and compare.
  count: {
    height: 300, last: 250,
    desc: 'The points of the curve y² + y = x³ - x² modulo the prime ℓ in a square grid.',
    draw(fig) {
      const PR = [2, 3, 5, 7, 13, 17, 19], C = product(20), P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mf-p', 3, () => change()); const change = () => { goals.update(); draw(); }, p = () => PR[S.v], n = () => points(p()).length + 1;
      function draw() {
        S.show(String(p())); fig.clear(); frame(P, 142, 126); const u = 216 / p(), at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-108 + u * (x + 0.5), -112 + u * (y + 0.5)]), r = Math.min(7, u / 2.4); for (const i of range(0, p())) { P.path([[-108 + u * i, -112], [-108 + u * i, 104]], { stroke: paint('line') }); P.path([[-108, -112 + u * i], [108, -112 + u * i]], { stroke: paint('line') }); } for (const z of points(p())) P.dot(at(...z), r, paint('yellow')); P.text([0, 114], 'and one point at infinity', { ...SMALL, 'font-size': 13 }, 0, 4);
        const l = lines(fig, 312); l(48, 'y² + y = x³ − x²', BOLD); l(72, `modulo ${p()}`); l(108, `points: ${n() - 1} + 1 = ${n()}`, bold('yellow')); l(144, `ℓ + 1 − points = ${neg(p() + 1 - n())}`, bold('blue')); l(180, 'in the infinite product:'); l(204, `${neg(C[p()])} is the coefficient of q${[...String(p())].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')}`, bold('green'));
      }
      const start = () => { S.v = 3; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a prime for which the curve has exactly $\\ell+1$ points.', setup: start, check: () => (n() === p() + 1 || `it has $${n()}$ points, and $\\ell+1=${p() + 1}$.`), hint: 'The blue number must be $0$.', why: 'Modulo $19$ there are $20$ points. And in the product the term with $q^{19}$ is missing.' },
          { goal: 'Find the prime for which the blue number is largest.', setup: start, check: () => (p() === 13 || `it is $${p() + 1 - n()}$.`), why: 'Modulo $13$ there are only $10$ points, so the number is $4$. It is always between $-2\\sqrt\\ell$ and $2\\sqrt\\ell$.' },
          { goal: 'Find a prime for which the number of points is not divisible by $5$.', setup: start, impossible: true, check: () => `it is $${n()}$.`, why: 'The point $(0,0)$ has order $5$ on this curve, also modulo $\\ell$. So $5$ divides the order of the group for each prime $\\ell\\ne11$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which roots are needed?
  roots: {
    height: 300, last: 250,
    desc: 'A line from 0 to v with marks at the whole numbers. The points divide it into p equal parts. Green points lie on whole numbers.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), V = slider(fig, 'mf-v', 3, () => change()); let p = 5; const change = () => { goals.update(); draw(); }, show = fig.choice('mf-l', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), on = (/** @type {number} */ j) => (j * V.v) % p === 0, whole = () => range(1, p - 1).filter(on).length;
      function draw() {
        show(); V.show(String(V.v)); fig.clear(); frame(P, 142, 126); const v = V.v, X = (/** @type {number} */ x) => -116 + (232 * x) / v; P.path([[X(0), 20], [X(v), 20]], { stroke: paint('ink'), 'stroke-width': 1.8 }); for (const k of range(0, v)) { P.path([[X(k), 12], [X(k), 28]], { stroke: paint('ink'), 'stroke-width': 1.4 }); if (v < 10 || k % 2 === 0) P.text([X(k), 20], String(k), { ...SMALL, 'font-size': 13 }, 0, 28); } for (const j of range(0, p - 1)) { P.path([[X((j * v) / p), 20], [X((j * v) / p), 62]], { stroke: paint(on(j) ? 'green' : 'pink'), 'stroke-width': 1.6 }); P.dot([X((j * v) / p), 62], 6, paint(on(j) ? 'green' : 'pink'), WHITE); } P.text([0, 98], `point number j: u to the power j/${p}`, { ...NUM, 'font-size': 13 }, 0, 5); P.text([0, -40], 'how often ℓ divides them', { ...NUM, ...mid('mute') }, 0, 5); P.text([0, -86], v % p ? 'the p-torsion shows the prime ℓ' : 'the p-torsion does not show ℓ', { ...NUM, ...mid(v % p ? 'pink' : 'green') }, 0, 5);
        const l = lines(fig, 312); l(48, `u is divisible by ℓ${v === 1 ? '' : `${[...String(v)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')}`}`, BOLD); l(72, 'and not by a higher power'); l(108, `whole: ${whole() + 1} of ${p} points`, bold('green')); l(144, v % p ? `${v}/${p} is not whole:` : `${v}/${p} = ${v / p} is whole:`, bold(v % p ? 'pink' : 'green')); l(168, v % p ? 'ramified at ℓ' : 'unramified at ℓ', bold(v % p ? 'pink' : 'green'));
      }
      const start = (/** @type {number} */ q, /** @type {number} */ v) => () => { p = q; V.v = v; };
      const goals = fig.goals({
        state: () => [p, V.v],
        targets: [
          { goal: 'Take $p=5$. Find a $v$ for which the $5$-torsion does not show the prime $\\ell$.', setup: start(5, 3), check: () => (p !== 5 ? 'take $p=5$.' : V.v % 5 === 0 || 'some points are not at whole numbers.'), hint: 'All points must be green.', why: 'If $5$ divides $v$, we need no new root of $\\ell$. The number $10$ is the exponent that a solution of $a^5+b^5=c^5$ would give at a prime that divides $abc$ once.' },
          { goal: 'Take $v=6$. Find a $p$ for which the $p$-torsion does not show $\\ell$.', setup: start(5, 6), check: () => (V.v !== 6 ? 'take $v=6$.' : 6 % p === 0 || 'some points are not at whole numbers.'), hint: 'Which of the primes divides $6$?', why: 'The $3$-torsion does not show the prime $\\ell$, but the $5$-torsion and the $7$-torsion of the same curve do. So different $p$ see different things.' },
          { goal: 'Find $p$ and $v$ for which some points after the first one are green and others are pink.', setup: start(5, 3), impossible: true, check: () => (whole() ? 'all points are green.' : 'only the first point is green.'), why: 'The point number $j$ is whole if $p$ divides $jv$. Since $p$ is prime and $0\\lt j\\lt p$, this means that $p$ divides $v$, and then all points are whole.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lower the level.
  level: {
    height: 300, last: 250,
    desc: 'The primes of the conductor in boxes, each with its exponent in the discriminant. Removed primes are grey.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), LIST = /** @type {Record<string, Pt[]>} */ ({ f: [[2, 2], [3, 10], [7, 10], [13, 10]], r: [[3, 10], [7, 2], [37, 2]] }); let s = 'f', off = /** @type {number[]} */ ([]), last = 0; const change = () => { goals.update(); draw(); }, show = fig.choice('mf-e', () => s, (/** @type {string} */ v) => { s = v; off = []; last = 0; change(); }), left = () => LIST[s].filter(([p]) => !off.includes(p)).map(([p]) => p), N = () => left().reduce((a, b) => a * b, 1), full = () => LIST[s].filter(([p, e]) => e % 5 === 0 && !off.includes(p)).length === 0;
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.text([0, 92], s === 'f' ? 'a⁵ + b⁵ = c⁵ with abc = 2·3·7·13' : '243 + 16 = 259', { ...NUM, ...mid('yellow') }, 0, 5); LIST[s].forEach(([p, e], i) => { const x = (i - (LIST[s].length - 1) / 2) * 64, gone = off.includes(p), can = e % 5 === 0; P.path(corners(x - 26, -14, 52, 60), { close: 1, fill: gone ? 'var(--inset)' : wash(can ? 'green' : 'blue', 28), stroke: paint(gone ? 'mute' : can ? 'green' : 'blue'), 'stroke-width': 2, 'stroke-dasharray': gone ? '5 4' : '' }); P.text([x, 24], String(p), { ...NUM, 'font-size': 18, 'pointer-events': 'none', ...mid(gone ? 'mute' : 'ink') }, 0, 6); P.text([x, 0], `exp. ${e}`, { ...SMALL, 'font-size': 13, 'pointer-events': 'none', ...mid(gone ? 'mute' : 'ink') }, 0, 5); P.tap(`p${p}`, `the prime ${p}: ${gone ? 'removed' : 'in the level'}`, gone, corners(x - 26, -14, 52, 60), () => { last = p; if (can) off = gone ? off.filter((v) => v !== p) : [...off, p]; change(); }); });
        P.text([0, -48], `level ${left().join(' · ')}${left().length > 1 ? ` = ${N()}` : ''}`, NUM, 0, 5); const no = LIST[s].find(([p, e]) => p === last && e % 5); if (no) P.text([0, -88], `${last} stays: 5 does not divide ${no[1]}`, { ...NUM, ...mid('pink') }, 0, 5);
        const l = lines(fig, 312), d = forms(left()); l(48, 'p = 5'); l(84, 'cusp forms of weight 2'); l(108, `and level ${N()}:`); l(132, `dimension ${d}`, bold(d ? 'blue' : 'pink')); l(168, full() ? 'no more primes to remove' : 'green primes can go', bold('green')); if (!d) l(204, 'there is no form', bold('pink'));
      }
      const start = (/** @type {string} */ v) => () => { s = v; off = []; last = 0; };
      const goals = fig.goals({
        state: () => [s, ...off, last],
        targets: [
          { goal: 'Take the solution of Fermat\'s equation. Lower the level as far as possible.', setup: start('f'), check: () => (s !== 'f' ? 'take the first curve.' : full() || 'one more prime can go.'), hint: 'Tap the green primes.', why: 'The level $2$ is left, and there are no cusp forms of weight $2$ and level $2$. But the theorem says that one exists. So the solution cannot exist.' },
          { goal: 'Take the true sum $243+16=259$. Lower the level as far as possible.', setup: start('r'), check: () => (s !== 'r' ? 'take the second curve.' : full() || 'one more prime can go.'), hint: 'Tap the green prime.', why: 'The level $7\\cdot37=259$ is left. There are many forms of this level, so there is no contradiction. This must be so, because the curve exists.' },
          { goal: 'Take the solution of Fermat\'s equation. Lower the level to $1$.', setup: start('f'), impossible: true, check: () => (s !== 'f' ? 'take the first curve.' : 'the prime $2$ is still there.'), why: 'If $2^k$ is the power of $2$ in $abc$, the exponent of $2$ in the discriminant is $10k-8$. It is never divisible by $5$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which theorems are needed?
  chain: {
    height: 300, last: 250,
    desc: 'A map of the proof. Statements are boxes. Five round buttons stand for theorems that lead from one statement to the next.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), NAMES = /** @type {[string, Pt][]} */ ([['W', [-92, 70]], ['M', [0, 70]], ['T', [92, 70]], ['R', [-46, -10]], ['G', [84, -10]]]); let on = /** @type {string[]} */ ([]); const change = () => { goals.update(); draw(); }, has = (/** @type {string} */ k) => on.includes(k), low = () => ['W', 'M', 'T', 'R'].every(has), end = () => low() && has('G');
      const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {string} */ t, /** @type {boolean} */ lit, c = 'yellow') => { P.path(corners(x - w / 2, y - 14, w, 28), { close: 1, fill: lit ? wash(c, 32) : 'var(--inset)', stroke: paint(lit ? c : 'mute'), 'stroke-width': 1.8 }); P.text([x, y], t, { ...NUM, 'font-size': 13, ...mid(lit ? 'ink' : 'mute') }, 0, 4); };
      function draw() {
        fig.clear(); frame(P, 142, 126); const line = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {boolean} */ lit) => go(P, a, b, 0, lit ? 'yellow' : 'mute', lit ? 2.2 : 1.4); line([-92, 90], [-92, 48], has('W')); line([0, 90], [0, 48], has('M')); line([92, 90], [92, 48], has('T')); P.path([[-92, 20], [-46, 6]], { stroke: paint(has('W') ? 'yellow' : 'mute'), 'stroke-width': 1.6 }); P.path([[0, 20], [-46, 6]], { stroke: paint(has('M') ? 'yellow' : 'mute'), 'stroke-width': 1.6 }); P.path([[92, 20], [-46, 6]], { stroke: paint(has('T') ? 'yellow' : 'mute'), 'stroke-width': 1.6 }); line([-46, 6], [-46, -34], low()); line([84, 4], [84, -34], has('G')); line([-46, -62], [-20, -88], end()); line([84, -62], [50, -88], end());
        box(0, 105, 200, 'a solution and its curve E', true); box(-92, 34, 84, 'modular', has('W')); box(0, 34, 84, 'irreducible', has('M')); box(92, 34, 84, 'few primes', has('T')); box(-46, -48, 136, 'a form of level 2', low()); box(84, -48, 92, 'no such form', has('G')); box(15, -103, 136, 'contradiction', end(), 'green');
        for (const [k, z] of NAMES) { knob(P, z, k, has(k), 'blue'); P.tap(k, `the theorem ${k}`, has(k), corners(z[0] - 16, z[1] - 16, 32, 32), () => { on = has(k) ? on.filter((v) => v !== k) : [...on, k]; change(); }); }
        const l = lines(fig, 312), row = (/** @type {number} */ y, /** @type {string} */ k, /** @type {string} */ t) => l(y, `${k}: ${t}`, has(k) ? bold('blue') : START); row(48, 'W', 'Wiles and Taylor'); row(72, 'M', 'Mazur and Serre'); row(96, 'T', 'Tate'); row(120, 'R', 'Ribet'); row(144, 'G', 'the genus of X₀(2) is 0'); l(180, `theorems in use: ${on.length}`, BOLD); l(216, end() ? 'the solution cannot exist' : low() ? 'a form must exist' : 'no contradiction yet', bold(end() ? 'green' : 'mute'));
      }
      const start = () => { on = []; };
      const goals = fig.goals({
        state: () => [...on].sort().map((k) => k.charCodeAt(0)),
        targets: [
          { goal: 'Use theorems until there is a contradiction.', setup: start, check: () => (end() || 'the two last boxes are not both yellow.'), hint: 'Tap the letters.', why: 'All five are needed. One side says that a form of level $2$ exists, and the other side says that there is none. This is the proof of Fermat\'s last theorem.' },
          { goal: 'Show that a form of level $2$ must exist, with as few theorems as possible.', setup: start, check: () => (!low() ? 'the box is not yellow yet.' : on.length === 4 || 'one theorem is not needed for this.'), hint: 'Four are enough.', why: 'Up to here no contradiction is visible. A large theory leads to one simple question: is there such a form?' },
          { goal: 'Reach the contradiction without the theorem of Wiles and Taylor.', setup: start, impossible: true, check: () => (has('W') ? 'you use this theorem.' : 'there is no contradiction.'), why: 'Ribet\'s theorem needs a curve that is modular. From 1986 to 1994 everything else was known, and just this part was missing.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Count the lifts of a character.
  lifts: {
    height: 300, last: 250,
    desc: 'Nine points on a circle: the numbers modulo 27 that are 1 modulo 3. Yellow ones are possible images.',
    draw(fig) {
      const PR = [5, 7, 11, 13, 17, 19, 31, 37], P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mf-q', 1, () => change()); const change = () => { goals.update(); draw(); }, q = () => PR[S.v], ok = (/** @type {number} */ j) => (j * (q() - 1)) % 9 === 0, n = () => range(0, 8).filter(ok).length;
      function draw() {
        S.show(String(q())); fig.clear(); frame(P, 142, 126); ring(P, [0, 0], 78, { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const j of range(0, 8)) { const w = Math.PI / 2 - (2 * Math.PI * j) / 9, u = range(1, j).reduce((a) => (a * 4) % 27, 1); P.dot([78 * Math.cos(w), 78 * Math.sin(w)], 8, paint(ok(j) ? 'yellow' : 'inset'), { stroke: paint(ok(j) ? 'yellow' : 'mute'), 'stroke-width': 1.6 }); P.text([103 * Math.cos(w), 103 * Math.sin(w)], String(u), { ...NUM, ...mid(ok(j) ? 'yellow' : 'mute') }, 0, 5); } P.text([0, 0], 'modulo 27', { ...NUM, ...mid('mute') }, 0, 5);
        const l = lines(fig, 312); let e = 0, m = q() - 1; while (m % 3 === 0) { m /= 3; e++; } l(48, `ℓ = ${q()}`, BOLD); l(84, `ℓ − 1 = ${q() - 1}${e ? ` = ${3 ** e} · ${m}` : ''}`); l(120, `we need t${[...String(q() - 1)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')} = 1`, bold('yellow')); l(144, `possible t: ${n()}`, bold('yellow')); l(180, 'from point to point:'); l(204, 'multiply by 4');
      }
      const start = () => { S.v = 1; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find an $\\ell$ for which there is only one lift.', setup: start, check: () => (n() === 1 || `there are $${n()}$.`), hint: '$3$ must not divide $\\ell-1$.', why: 'Then only $t=1$ is possible. The character is rigid: if we allow ramification only at this $\\ell$, it has no other lifts.' },
          { goal: 'Find an $\\ell$ for which all nine numbers are possible.', setup: start, check: () => (n() === 9 || `there are $${n()}$.`), hint: '$9$ must divide $\\ell-1$.', why: 'Such primes are what Taylor and Wiles added in their proof. We will meet them in the next section.' },
          { goal: 'Find an $\\ell$ with exactly two lifts.', setup: start, impossible: true, check: () => `there ${n() === 1 ? 'is' : 'are'} $${n()}$.`, why: 'The numbers $t$ with $t^{\\ell-1}=1$ form a subgroup of a group with $9$ elements. So their number is $1$, $3$ or $9$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Compare two dimensions.
  bars: {
    height: 300, last: 250,
    desc: 'Two towers of blocks. The left one stands for the dimension of the power series ring, the right one for the dimension of the ring of modular forms.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'mf-g', 4, () => change()), Q = slider(fig, 'mf-r', 2, () => change()); const change = () => { goals.update(); draw(); };
      function draw() {
        G.show(String(G.v)); Q.show(String(Q.v)); fig.clear(); frame(P, 142, 126); const g = G.v, r = Q.v, low = g < r; for (const [x, n, c, t] of /** @type {[number, number, string, string][]} */ ([[-72, g, 'blue', 'power series'], [72, r, 'yellow', 'modular side']])) { for (const i of range(0, n)) { P.path(corners(x - 34, -92 + 26 * i, 68, 22), { close: 1, fill: wash(c, 30), stroke: paint(c), 'stroke-width': 1.6 }); P.text([x, -81 + 26 * i], i ? `${c === 'blue' ? 'x' : 'y'}${'₀₁₂₃₄₅'[i]}` : 'p', { ...NUM, 'font-size': 14 }, 0, 5); } P.text([x, -108], t, { ...SMALL, 'font-size': 13 }, 0, 5); }
        go(P, [-32, -20], [32, -20], 0, low ? 'pink' : 'ink', 2); P.text([0, -20], low ? 'not onto' : g === r ? 'equal' : 'onto', { ...NUM, 'font-size': 14, ...mid(low ? 'pink' : g === r ? 'green' : 'ink') }, 0, -10); P.text([0, 104], `${g + 1} ${low ? '<' : g === r ? '=' : '>'} ${r + 1}`, { ...NUM, 'font-size': 18 }, 0, 6);
        const l = lines(fig, 312); l(48, `dimension of the first: ${g + 1}`, bold('blue')); l(72, `dimension of the second: ${r + 1}`, bold('yellow')); if (low) { l(108, 'no map can be onto', bold('pink')); } else if (g === r) { l(108, 'nothing can get lost:', bold('green')); l(132, 'R = T', bold('green')); } else { l(108, 'something may get lost:', BOLD); l(132, 'R could be larger than T'); }
      }
      const start = (/** @type {number} */ g, /** @type {number} */ r) => () => { G.v = g; Q.v = r; };
      const goals = fig.goals({
        state: () => [G.v, Q.v],
        targets: [
          { goal: 'Take $r=3$. Find $g$ so that $R=T$ is forced.', setup: start(5, 3), check: () => (Q.v !== 3 ? 'take $r=3$.' : G.v === 3 || (G.v < 3 ? 'then no map can be onto.' : 'something may get lost.')), hint: 'The two dimensions must be equal.', why: 'If something were lost, the dimension would drop below $4$. But the ring on the right has the dimension $4$.' },
          { goal: 'Find numbers with $g\\gt r$. What can we say about $R$ and $T$?', setup: start(2, 2), check: () => (G.v > Q.v || '$g$ is not larger than $r$.'), why: 'Now $R$ could be larger than $T$. Then there would be a deformation that does not come from a modular form, and the proof would fail.' },
          { goal: 'Take $r=4$. Find $g\\lt4$ for which the map can be onto.', setup: start(2, 4), impossible: true, check: () => (Q.v !== 4 ? 'take $r=4$.' : G.v >= 4 ? 'take $g\\lt4$.' : 'the map is not onto.'), why: 'A quotient of a ring never has a larger dimension than the ring itself.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
