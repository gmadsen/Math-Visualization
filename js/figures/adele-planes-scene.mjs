// ABOUTME: The figures of the page on adèles and idèles: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/adele-planes.mjs for the live figures.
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
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
export const PRIMES = [2, 3, 5];
/** The fraction with these exponents of 2, 3 and 5, as numerator and denominator. @param {number[]} e @returns {[number, number]} */
export const fraction = (e) => { let n = 1, d = 1; e.forEach((x, i) => { if (x > 0) n *= PRIMES[i] ** x; else d *= PRIMES[i] ** -x; }); return [n, d]; };
/** The exponent of p in the fraction n/d, and Infinity for 0. @param {number} n @param {number} d @param {number} p */
export const order = (n, d, p) => { if (!n) return Infinity; let k = 0; while (n % p === 0) { n /= p; k++; } while (d % p === 0) { d /= p; k--; } return k; };
/** The sizes of n/d at the real place and at 2, 3, 5. @param {number} n @param {number} d */
export const sizes = (n, d) => [Math.abs(n / d), ...PRIMES.map((p) => p ** -order(n, d, p))];
/** An adele: a real number and fractions at 2, 3 and 5, in units of 1/60. */
export const ADELE = { real: 3.35, parts: [45, 20, 24] };
/** What is left at the places if the rational number n/60 is taken away: the real number, and at 2, 3, 5 whether the difference is integral. @param {number} n */
export const reduce = (n) => ({ real: ADELE.real - n / 60, whole: ADELE.parts.map((x, i) => order(x - n, 60, PRIMES[i]) >= 0) });
/** The size of the difference between the whole number n and a/b at p. @param {number} n @param {number} a @param {number} b @param {number} p */
export const apart = (n, a, b, p) => p ** -order(n * b - a, b, p);
/** The sum of p^(−ks) for k from 0 to N − 1. @param {number} p @param {number} s @param {number} N */
export const shells = (p, s, N) => range(0, N - 1).reduce((t, k) => t + p ** (-k * s), 0);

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
/** A fraction in words, without common factors. @param {number} n @param {number} d */
const frac = (n, d) => { const g = gcd(n, d) || 1; return d / g === 1 ? neg(n / g) : `${neg(n / g)}/${d / g}`; };

export const FIGURES = {
  // Four sizes of one number.
  product: {
    height: 300, last: 250,
    desc: 'Four bars for the sizes of a fraction at the real place and at the primes 2, 3 and 5. Bars up mean large, bars down mean small.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = [2, 1, 0].map((v, i) => slider(fig, `ae-${'abc'[i]}`, v + 3, () => change())), change = () => { goals.update(); draw(); }, e = () => S.map((x) => x.v - 3), q = () => fraction(e()), z = () => sizes(...q());
      function draw() {
        S.forEach((x, i) => x.show(neg(e()[i]))); fig.clear(); frame(P, 142, 126); P.path([[-128, 8], [128, 8]], { stroke: paint('mute'), 'stroke-width': 1.6 }); const [n, d] = q(), K = 6, O = 8; z().forEach((v, i) => { const x = -96 + 64 * i, h = K * Math.log2(v); if (Math.abs(h) > 1e-9) P.path(corners(x - 18, O + Math.min(0, h), 36, Math.abs(h)), { close: 1, fill: paint(i ? 'blue' : 'yellow'), stroke: 'none' }); else P.path([[x - 18, O], [x + 18, O]], { stroke: paint('green'), 'stroke-width': 4 }); P.text([x, -108], i ? `at ${PRIMES[i - 1]}` : 'real', { ...NUM, 'font-size': 13 }, 0, 4); });
        const l = lines(fig, 312), w = z(); l(48, `number: ${frac(n, d)}`, BOLD); l(84, `real size: ${frac(n, d)}`, bold('yellow')); PRIMES.forEach((p, i) => { const t = e()[i]; l(108 + 24 * i, `size at ${p}: ${t > 0 ? `1/${p ** t}` : p ** -t}`, bold('blue')); }); l(192, `product: ${dec(w.reduce((a, b) => a * b, 1), 6)}`, bold('green'));
      }
      const start = () => { S.forEach((x, i) => { x.v = [5, 4, 3][i]; }); };
      const goals = fig.goals({
        state: () => [...S.map((x) => x.v)],
        targets: [
          { goal: 'Find a number that is small at the real place and at $2$: both sizes are below $1$.', setup: start, check: () => ((z()[0] < 1 && z()[1] < 1) || (z()[0] >= 1 ? 'the real size is not below $1$.' : 'the size at $2$ is not below $1$.')), hint: 'Put a power of $2$ above, and something larger below.', why: 'The denominator makes the number small at the real place. But at the primes in the denominator it is large.' },
          { goal: 'Find a number that has the size $1$ at $2$ and at $3$, but not at $5$.', setup: start, check: () => (z()[1] !== 1 ? 'the size at $2$ is not $1$.' : z()[2] !== 1 ? 'the size at $3$ is not $1$.' : z()[3] !== 1 || 'the size at $5$ is $1$.'), why: 'It is a power of $5$. A prime sees only its own power in the number.' },
          { goal: 'Find a number for which all four sizes are below $1$.', setup: start, impossible: true, check: () => `$${z().filter((v) => v < 1).length}$ of the four sizes are below $1$.`, why: 'The product of all sizes is $1$: a factor $p$ makes the real size $p$ times larger, and the size at $p$ smaller by the same factor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is it an adèle?
  tuple: {
    height: 300, last: 250,
    desc: 'A row of cells for the primes. The first four cells can be changed by a click, all later ones follow one rule.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Q = [2, 3, 5, 7, 11, 13, 17, 19]; let k = 'u', e = [0, 0, 0, 0]; const change = () => { goals.update(); draw(); }, show = fig.choice('ae-t', () => k, (/** @type {string} */ v) => { k = v; change(); }), rule = () => ({ u: 0, p: 1, i: -1 })[k] ?? 0, bad = () => e.filter((x) => x < 0).length, name = (/** @type {number} */ p, /** @type {number} */ x) => (x > 0 ? String(p) : x < 0 ? `1/${p}` : '1');
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); Q.forEach((p, i) => { const x = -132 + 66 * (i % 4), y = i < 4 ? 14 : -92, v = i < 4 ? e[i] : rule(), C = /** @type {Pt[]} */ (corners(x + 3, y, 60, 60)); P.text([x + 33, y + 70], `at ${p}`, { ...SMALL, 'font-size': 13 }, 0, 4); P.path(C, { close: 1, fill: wash(v < 0 ? 'pink' : 'green', 26), stroke: paint(v < 0 ? 'pink' : 'green'), 'stroke-width': i < 4 ? 2.2 : 1.2, ...(i < 4 ? {} : { 'stroke-dasharray': '4 4' }) }); P.text([x + 33, y + 30], name(p, v), { ...NUM, 'font-size': 17, 'pointer-events': 'none' }, 0, 6); if (i < 4) P.tap(`t${i}`, `the number at ${p}: ${name(p, v)}`, v < 0, C, () => { e = e.map((w, j) => (j === i ? (w === 1 ? -1 : w + 1) : w)); change(); }); });
        const l = lines(fig, 312); l(48, `not integral at ${bad()} of the first four`); l(84, 'all later primes:'); l(108, rule() < 0 ? 'none is integral' : 'all are integral', bold(rule() < 0 ? 'pink' : 'green')); l(144, rule() < 0 ? 'this is not an adèle' : 'this is an adèle', bold(rule() < 0 ? 'pink' : 'green'));
      }
      const start = () => { k = 'u'; e = [0, 0, 0, 0]; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), ...e],
        targets: [
          { goal: 'Find an adèle that is not integral at exactly three primes.', setup: start, check: () => (rule() < 0 ? 'this is not an adèle.' : bad() === 3 || `it is not integral at $${bad()}$ of the primes.`), hint: 'Click the cells.', why: 'Three exceptions are allowed, and so are a million. Only infinitely many are too many.' },
          { goal: 'Find a tuple that is not an adèle, though it is integral at the first four primes.', setup: start, check: () => (bad() ? 'it is not integral at one of the first four primes.' : rule() < 0 || 'this is an adèle.'), hint: 'Change the rule.', why: 'What happens at the first few primes does not matter. The condition is about almost all primes.' },
          { goal: 'Take the rule $\\frac1p$ for the later primes. Change the first cells so that the tuple becomes an adèle.', setup: start, impossible: true, check: () => (k !== 'i' ? 'take the rule $\\frac1p$.' : 'infinitely many later numbers are not integral.'), why: 'We can repair only finitely many places by hand. Infinitely many bad ones remain.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Into the box.
  lattice: {
    height: 300, last: 250,
    desc: 'Four rows for the places. Each row shows what remains of an adèle if a rational number is taken away.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = ['a', 'b', 'c', 'n'].map((x) => slider(fig, `ae-l${x}`, 0, () => change())), change = () => { goals.update(); draw(); }, n = () => 15 * S[0].v + 20 * S[1].v + 12 * S[2].v + 60 * (S[3].v - 1), R = () => reduce(n()), good = () => R().whole.filter(Boolean).length, box = () => R().real >= -1e-9 && R().real < 1 - 1e-9;
      function draw() {
        S.forEach((x, i) => x.show(i < 3 ? `${x.v}/${[4, 3, 5][i]}` : neg(x.v - 1))); fig.clear(); frame(P, 142, 126); const { real, whole } = R(), X = (/** @type {number} */ x) => 24 * x - 6; P.text([-130, 88], 'real', { ...NUM, 'font-size': 14, 'text-anchor': 'start' }, 0, 5); P.path(corners(X(0), 76, 24, 24), { close: 1, fill: wash('green', 34), stroke: 'none' }); P.path([[-88, 88], [132, 88]], { stroke: paint('mute'), 'stroke-width': 1.6 }); for (const x of range(-3, 5)) { P.path([[X(x), 84], [X(x), 92]], { stroke: paint('mute') }); P.text([X(x), 66], neg(x), SMALL, 0, 4); } P.dot([X(real), 88], 6, paint(box() ? 'green' : 'yellow'));
        PRIMES.forEach((p, i) => { const y = 22 - 46 * i; P.text([-130, y], `at ${p}`, { ...NUM, 'font-size': 14, 'text-anchor': 'start' }, 0, 5); P.path(corners(-84, y - 16, 216, 32), { close: 1, fill: wash(whole[i] ? 'green' : 'pink', 24), stroke: paint(whole[i] ? 'green' : 'pink') }); P.text([24, y], `${frac(ADELE.parts[i], 60)} − (${frac(n(), 60)}) = ${frac(ADELE.parts[i] - n(), 60)}`, { ...NUM, 'font-size': 14 }, 0, 5); });
        const l = lines(fig, 312); l(48, `rational number: ${frac(n(), 60)}`, BOLD); l(84, `integral at ${good()} of 3 primes`, bold(good() === 3 ? 'green' : 'pink')); l(120, `real part left: ${dec(real, 3)}`, bold(box() ? 'green' : 'yellow'));
      }
      const start = () => { S.forEach((x) => { x.v = 0; }); S[3].v = 1; };
      const goals = fig.goals({
        state: () => [...S.map((x) => x.v)],
        targets: [
          { goal: 'Take away a rational number so that the difference is integral at all three primes.', setup: start, check: () => (good() === 3 || `it is integral at $${good()}$ of the primes.`), hint: 'Each of the three fractions changes only one of the primes.', why: '$\\frac34$ repairs the place $2$ and is integral at $3$ and $5$. So the three places do not disturb each other.' },
          { goal: 'Now move the real part into the box from $0$ to $1$ too.', setup: start, check: () => (good() < 3 ? 'first make it integral at all three primes.' : box() || `the real part is $${dec(R().real, 3)}$.`), hint: 'Whole numbers are integral at all primes.', why: 'The adèle is now a point of the box: a real number from $0$ to $1$, and an integral number at each prime.' },
          { goal: 'Find a second rational number, not $\\frac{149}{60}$, that moves the adèle into the box.', setup: start, impossible: true, check: () => (good() < 3 || !box() ? 'the adèle is not in the box.' : 'this is $\\frac{149}{60}$.'), why: 'The difference of two such numbers would be integral at all primes, so a whole number. And it would lie between $-1$ and $1$. So it is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we make it simple?
  idele: {
    height: 300, last: 250,
    desc: 'An idèle with its sizes at the real place and at 2, 3 and 5, multiplied by a rational number.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), X0 = [2, -1, 1], S = [0, 1, 2].map((i) => slider(fig, `ae-m${i}`, 3, () => change())); let g = 1; const change = () => { goals.update(); draw(); }, show = fig.choice('ae-g', () => (g > 0 ? 'p' : 'm'), (/** @type {string} */ v) => { g = v === 'p' ? 1 : -1; change(); }), e = () => S.map((x) => x.v - 3), q = () => fraction(e()), E = () => X0.map((x, i) => x + e()[i]), real = () => (-10 * g * q()[0]) / q()[1], units = () => E().filter((x) => x === 0).length, norm = () => Math.abs(real()) * PRIMES.reduce((t, p, i) => t * p ** -E()[i], 1), power = (/** @type {number} */ p, /** @type {number} */ x) => (x === 0 ? '1' : x > 0 ? String(p ** x) : `1/${p ** -x}`);
      function draw() {
        show(); S.forEach((x, i) => x.show(neg(e()[i]))); fig.clear(); frame(P, 142, 126); const [n, d] = q(); ['real', ...PRIMES.map((p) => `at ${p}`)].forEach((t, i) => { const y = 84 - 56 * i, ok = i ? E()[i - 1] === 0 : real() > 0; P.text([-130, y], t, { ...NUM, 'font-size': 14, 'text-anchor': 'start' }, 0, 5); P.path(corners(-76, y - 20, 208, 40), { close: 1, fill: wash(ok ? 'green' : 'pink', 24), stroke: paint(ok ? 'green' : 'pink') }); P.text([28, y], i ? `${power(PRIMES[i - 1], E()[i - 1])} · unit` : frac(-10 * g * n, d), { ...NUM, 'font-size': 15 }, 0, 5); });
        const l = lines(fig, 312); l(48, `rational factor: ${frac(g * n, d)}`, BOLD); l(84, `units at ${units()} of 3 primes`, bold(units() === 3 ? 'green' : 'pink')); l(120, `norm: ${dec(norm(), 6)}`, bold('yellow'));
      }
      const start = () => { g = 1; S.forEach((x) => { x.v = 3; }); };
      const goals = fig.goals({
        state: () => [g, ...S.map((x) => x.v)],
        targets: [
          { goal: 'Multiply by a rational number so that the idèle has a unit at each of the three primes.', setup: start, check: () => (units() === 3 || `there are units at $${units()}$ of the primes.`), hint: 'Which powers do we have to cancel?', why: 'A rational number can cancel all powers of primes at the same time. This works because each whole number is a product of primes.' },
          { goal: 'Now make the real number positive too.', setup: start, check: () => (units() < 3 ? 'first make units at the three primes.' : real() > 0 || 'the real number is negative.'), hint: '$-1$ is a unit at each prime.', why: 'Each class of idèles contains exactly one of this form: a positive real number, and a unit at each prime.' },
          { goal: 'Change the norm of the idèle.', setup: start, impossible: true, check: () => `the norm is $${dec(norm(), 6)}$.`, why: 'The norm of a product is the product of the norms, and by the product formula a rational number has the norm $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Near to two numbers at once.
  near: {
    height: 300, last: 250,
    desc: 'Two targets, one for the prime 2 and one for the prime 3. The smaller the ring in which the point lies, the nearer the whole number is to the center.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'ae-n', 1, () => change()), T = [[1, 3, 2], [1, 2, 3]], change = () => { goals.update(); draw(); }, D = () => T.map(([a, b, p]) => apart(N.v, a, b, p));
      function draw() {
        N.show(String(N.v)); fig.clear(); frame(P, 142, 126); T.forEach(([a, b, p], i) => { const C = /** @type {Pt} */ ([-71 + 142 * i, -10]), m = i ? 4 : 6, R = (/** @type {number} */ k) => 62 * (1 - k / (m + 1)), k = Math.round(-Math.log(D()[i]) / Math.log(p)); for (const j of range(0, m)) ring(P, C, R(j), { fill: wash(i ? 'violet' : 'blue', 10), stroke: paint(i ? 'violet' : 'blue'), 'stroke-width': 1.4 }); P.dot(C, 3, paint('ink')); const t = 2.4 * N.v + i, r = R(Math.min(k, m)) - 31 / (m + 1); P.dot([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)], 5, paint('yellow')); P.text([C[0], 78], `${a}/${b} at ${p}`, { ...NUM, 'font-size': 14 }, 0, 5); });
        const l = lines(fig, 312), [x, y] = D(); l(48, `n = ${N.v}`, BOLD); l(84, `distance to 1/3 at 2: ${x === 1 ? 1 : `1/${Math.round(1 / x)}`}`, bold('blue')); l(108, `distance to 1/2 at 3: ${y === 1 ? 1 : `1/${Math.round(1 / y)}`}`, bold('violet'));
      }
      const start = () => { N.v = 1; };
      const goals = fig.goals({
        state: () => [N.v],
        targets: [
          { goal: 'Find a whole number whose distance to $\\frac13$ at $2$ is at most $\\frac1{32}$.', setup: start, check: () => (D()[0] <= 1 / 32 || `the distance is $\\frac1{${Math.round(1 / D()[0])}}$.`), hint: 'The numerator of $n-\\frac13$ is $3n-1$.', why: '$3n-1$ is divisible by $32$. There is such a number for each power of $2$.' },
          { goal: 'Find a whole number that has the distance at most $\\frac18$ at $2$, and at most $\\frac19$ at $3$.', setup: start, check: () => (D()[0] > 1 / 8 ? 'at $2$ the distance is too large.' : D()[1] <= 1 / 9 || 'at $3$ the distance is too large.'), hint: 'Look at the numbers of the first condition in steps of $8$.', why: 'This is the Chinese remainder theorem: conditions for different primes do not disturb each other.' },
          { goal: 'Find a whole number with the distance $0$ to $\\frac13$ at $2$.', setup: start, impossible: true, check: () => `the distance is $\\frac1{${Math.round(1 / D()[0])}}$.`, why: 'The distance is $0$ only if the numbers are equal, and $\\frac13$ is not a whole number. But the whole numbers come as near to it as we like.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One factor from one prime.
  shell: {
    height: 300, last: 250,
    desc: 'The numbers that are integral at p, cut into shells: the units, p times the units, and so on. Bars show what each shell adds to the integral.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ae-s', 1, () => change()), N = slider(fig, 'ae-k', 0, () => change()); let p = 2; const change = () => { goals.update(); draw(); }, show = fig.choice('ae-p', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), s = () => (S.v + 1) / 2, n = () => N.v + 1, full = () => 1 / (1 - p ** -s()), part = () => shells(p, s(), n());
      function draw() {
        show(); S.show(dec(s(), 1)); N.show(String(n())); fig.clear(); frame(P, 142, 126); const Y = (/** @type {number} */ v) => -104 + (208 * v) / 3.5; P.path([[-126, Y(0)], [126, Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.6 }); let t = 0; range(0, n() - 1).forEach((k) => { const h = p ** (-k * s()), x = -122 + 24.5 * k; P.path(corners(x, Y(t), 20, (208 * h) / 3.5), { close: 1, fill: paint(k % 2 ? 'violet' : 'blue'), stroke: 'none' }); t += h; if (k + 1 < n()) P.path([[x + 20, Y(t)], [x + 24.5, Y(t)]], { stroke: paint('mute') }); }); P.path([[-126, Y(full())], [126, Y(full())]], { stroke: paint('green'), 'stroke-width': 2, 'stroke-dasharray': '6 4' });
        const l = lines(fig, 312); l(48, `${pts(n(), 'shell')}: ${dec(part(), 5)}`, bold('blue')); l(84, 'all shells together:'); l(108, dec(full(), 5), bold('green')); const m = full() - part(); l(144, `still missing: ${m < 1e-5 ? 'less than 0.00001' : dec(m, 5)}`);
      }
      const start = () => { p = 2; S.v = 1; N.v = 0; };
      const goals = fig.goals({
        state: () => [p, S.v, N.v],
        targets: [
          { goal: 'Take $p=2$ and $s=1$. Come nearer than $0.01$ to the sum of all shells.', setup: start, check: () => (p !== 2 || s() !== 1 ? 'take $p=2$ and $s=1$.' : full() - part() < 0.01 || `$${dec(full() - part(), 4)}$ is missing.`), hint: 'Take more shells.', why: 'The part that is missing becomes half as large with each shell.' },
          { goal: 'Find $p$ and $s$ for which all shells together give less than $1.05$.', setup: start, check: () => (full() < 1.05 || `they give $${dec(full(), 3)}$.`), hint: 'Large primes and large $s$ make small terms.', why: 'Then almost everything comes from the units. The product over all primes converges for $s\\gt1$, because the factors are near to $1$ for large primes.' },
          { goal: 'Reach the green line with finitely many shells.', setup: start, impossible: true, check: () => 'something is still missing.', why: 'Each further shell adds a positive number. The green line is the sum of the whole geometric series.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
