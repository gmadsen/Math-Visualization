// ABOUTME: The figures of the page on mathematics and cryptography: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/cipher-planes.mjs for the live figures.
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
export const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return x; };
/** The remainder of a to the power e modulo n. @param {number} a @param {number} e @param {number} n */
export const power = (a, e, n) => range(1, e).reduce((x) => (x * a) % n, 1 % n);
/** The path 1, a, a², … modulo n up to the first repetition, and the number where it closes. @param {number} a @param {number} n */
export const path = (a, n) => { const L = [1]; let x = a % n; while (!L.includes(x)) { L.push(x); x = (x * a) % n; } return { L, back: x }; };
export const units = (/** @type {number} */ n) => range(1, n - 1).filter((a) => gcd(a, n) === 1);
/** What the messages 0, …, 32 become with the exponent e modulo 33. @param {number} e */
export const table = (e) => range(0, 32).map((m) => power(m, e, 33));
/** The smallest d for which the exponents e and d undo each other modulo 33, or 0. @param {number} e */
export const undo = (e) => range(1, 10).find((d) => (e * d) % 10 === 1) || 0;
/** The powers of 2 modulo 101. */
export const POWERS = range(0, 100).map((x) => power(2, x, 101));
/** @typedef {[number, number] | null} Point a point of the curve y² = x³ + 2x + 2 modulo 17; null is the point O */
const mod = (/** @type {number} */ a) => ((a % 17) + 17) % 17, inv = (/** @type {number} */ a) => range(1, 16).find((b) => mod(a * b) === 1) || 0;
/** The slope of the line through two points, or of the tangent; null if the line is vertical. @param {[number, number]} P @param {[number, number]} Q */
export const slope = (P, Q) => (P[0] !== Q[0] ? mod((Q[1] - P[1]) * inv(mod(Q[0] - P[0]))) : mod(P[1] + Q[1]) === 0 ? null : mod((3 * P[0] ** 2 + 2) * inv(mod(2 * P[1]))));
/** The sum of two points. @param {Point} P @param {Point} Q @returns {Point} */
export const add = (P, Q) => { if (!P) return Q; if (!Q) return P; const s = slope(P, Q); if (s === null) return null; const x = mod(s * s - P[0] - Q[0]); return [x, mod(s * (P[0] - x) - P[1])]; };
/** The multiples 0P, …, 18P of the point P = (5, 1). */
export const MULTIPLES = range(1, 18).reduce((L) => [...L, add(L[L.length - 1], [5, 1])], /** @type {Point[]} */ ([null]));
/** Twelve samples (a, u): the noise of a sample is the noise level times u, rounded. */
const SAMPLES = [[2, 1], [5, -0.6], [7, 0.3], [9, -1], [11, 0.7], [13, 0], [16, -0.4], [18, 0.9], [20, -0.8], [23, 0.5], [25, -0.2], [27, 0.6]], SECRET = 11;
/** The distance from a·g to b on the circle of 29 numbers, between -14 and 14, for each sample (a, b) with the noise level E. @param {number} g @param {number} E @returns {Pt[]} */
export const misses = (g, E) => SAMPLES.map(([a, u]) => { const d = ((((a * SECRET + Math.round(E * u) - a * g) % 29) + 29 + 14) % 29) - 14; return [a, d]; });
export const fits = (/** @type {number} */ g, /** @type {number} */ E) => misses(g, E).every(([, d]) => Math.abs(d) <= E);
/** Schnorr's protocol with powers of 2 modulo 23 and the secret 7: does the answer s fit to the first message 2^r and the question c? @param {number} r @param {number} c @param {number} s */
export const accept = (r, c, s) => power(2, s, 23) === (power(2, r, 23) * power(13, c, 23)) % 23;
/** The statements of the last figure, with the box each one belongs to: proved, assumed or depending on the program. @type {[string[], string][]} */
export const CLAIMS = [[['RSA decryption gives back', 'the message.'], 'p'], [['Nobody can factor a large', 'RSA number quickly.'], 'a'], [['The running time of the', 'program tells nothing', 'about the key.'], 'i'], [['Alice and Bob compute', 'the same number.'], 'p'], [['A pad of random digits,', 'used once, hides', 'each message.'], 'p'], [['Nobody can compute discrete', 'logarithms quickly', 'in this group.'], 'a'], [['Nobody can guess the random', 'numbers of the program.'], 'i'], [['If LWE is hard, then the', 'cipher built from LWE', 'is secure.'], 'p']];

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
  // Where do the powers go?
  powers: {
    height: 300, last: 250,
    desc: 'The remainders modulo n on a circle, and arrows from each power of a to the next.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'kc-n', 6, () => change()), A = slider(fig, 'kc-a', 1, () => change()); const change = () => { goals.update(); draw(); }, n = () => N.v + 2, a = () => A.v + 2, U = () => units(n()).length;
      function draw() {
        N.show(String(n())); A.show(String(a())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ m, R = 94) => /** @type {Pt} */ ([R * Math.sin((2 * Math.PI * m) / n()), R * Math.cos((2 * Math.PI * m) / n())]), { L, back } = path(a(), n()), S = [...L, back]; for (const i of range(0, S.length - 2)) if (S[i] !== S[i + 1]) { const [p, q] = [at(S[i]), at(S[i + 1])], d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], z = (/** @type {number} */ t, /** @type {number} */ w) => /** @type {Pt} */ ([q[0] - t * u[0] - w * u[1], q[1] - t * u[1] + w * u[0]]); P.path([p, z(12, 0)], { stroke: paint('yellow'), 'stroke-width': 1.5 }); P.path([z(7, 0), z(16, 4.2), z(16, -4.2)], { close: 1, fill: paint('yellow'), stroke: 'none' }); } for (const m of range(0, n() - 1)) { const u = gcd(m, n()) === 1 || n() === 1; P.dot(at(m), L.includes(m) ? 6 : 4.5, paint(u ? 'blue' : 'pink')); P.text(at(m, 112), String(m), { ...SMALL, fill: L.includes(m) ? 'var(--ink)' : 'var(--mute)' }, 0, 4); }
        const l = lines(fig, 312); l(48, `n = ${n()}, a = ${a()}`, BOLD); l(84, pts(U(), 'unit'), bold('blue')); l(108, pts(L.length, 'different power'), bold('yellow')); l(144, back === 1 ? 'the powers come back to 1' : 'the powers never come back to 1', bold(back === 1 ? 'green' : 'pink'));
      }
      const start = () => { N.v = 6; A.v = 1; };
      const goals = fig.goals({
        state: () => [n(), a()],
        targets: [
          { goal: 'Find $n\\ge8$ that is not a prime and $a$ whose powers reach all units.', setup: start, check: () => (n() < 8 ? 'take a larger $n$.' : units(n()).length === n() - 1 ? '$n$ is a prime.' : (path(a(), n()).back === 1 && path(a(), n()).L.length === U()) || 'the powers do not reach all units.'), why: 'For example $n=10$ and $a=3$, or $n=14$ and $a=3$. The numbers $n$ for which this works are $2$, $4$, and $p^k$ and $2p^k$ with an odd prime $p$.' },
          { goal: 'Find powers that never come back to $1$.', setup: start, check: () => (path(a(), n()).back !== 1 || 'they come back to $1$.'), why: 'This happens whenever $a$ and $n$ have a common factor. Each power of $a$ keeps this factor.' },
          { goal: 'Take $n=15$, and find $a$ whose powers reach all $8$ units.', setup: start, impossible: true, check: () => (n() !== 15 ? 'take $n=15$.' : gcd(a(), 15) > 1 ? '$a$ is not a unit.' : `there are only $${path(a(), n()).L.length}$ different powers.`), why: 'Modulo $3$ we have $a^2=1$, and modulo $5$ we have $a^4=1$. So $a^4=1$ modulo $15$, and there are at most $4$ different powers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we undo the power?
  lock: {
    height: 300, last: 250,
    desc: 'The messages from zero to thirty-two. Each cell shows what the message becomes.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), E = slider(fig, 'kc-e', 1, () => change()); const change = () => { goals.update(); draw(); }, e = () => E.v + 1, T = () => table(e()), D = () => new Set(T()).size, same = () => T().filter((c, m) => c === m).length;
      function draw() {
        E.show(String(e())); fig.clear(); frame(P, 142, 126); const t = T(); for (const m of range(0, 32)) { const z = corners(-137 + 25 * (m % 11), 40 - 76 * Math.floor(m / 11), 24, 70), twice = t.filter((c) => c === t[m]).length > 1, col = twice ? 'pink' : 'blue'; P.path(z, { close: 1, fill: 'var(--inset)', stroke: paint('line'), 'stroke-width': 1 }); P.path(corners(z[0][0], z[0][1], 24, 34), { close: 1, fill: paint(col), stroke: paint(col), 'stroke-width': 1 }); P.text([z[0][0] + 12, z[0][1] + 52], String(m), t[m] === m ? { ...SMALL, fill: 'var(--green)', 'font-weight': 700 } : { ...SMALL, fill: 'var(--mute)' }, 0, 4); P.text([z[0][0] + 12, z[0][1] + 17], String(t[m]), { ...SMALL, fill: 'var(--on-accent)', 'font-weight': 700 }, 0, 4); }
        const l = lines(fig, 312); l(48, `n = 33, e = ${e()}`, BOLD); l(84, D() === 33 ? 'all results are different' : `only ${D()} different results`, bold(D() === 33 ? 'blue' : 'pink')); l(108, `unchanged: ${same()} of 33`, bold('green')); l(144, undo(e()) ? `d = ${undo(e())} undoes the power` : 'no exponent undoes this', bold(undo(e()) ? 'ink' : 'pink'));
      }
      const start = () => { E.v = 1; };
      const goals = fig.goals({
        state: () => [e()],
        targets: [
          { goal: 'Find $e\\gt1$ that leaves all messages as they are.', setup: start, check: () => (e() === 1 ? 'take a larger $e$.' : same() === 33 || `only $${same()}$ messages stay the same.`), why: '$e=11$ and $e=21$. Adding $10$ to the exponent changes nothing, because $10$ is a multiple of $3-1$ and of $11-1$.' },
          { goal: 'Find an odd $e$ for which two messages give the same result.', setup: start, check: () => (e() % 2 === 0 ? '$e$ is even.' : D() < 33 || 'all results are different.'), why: '$e=5$ and $e=15$. They have the common factor $5$ with $11-1=10$.' },
          { goal: 'Find an even $e$ for which all results are different.', setup: start, impossible: true, check: () => (e() % 2 ? '$e$ is odd.' : `there are only $${D()}$ different results.`), why: 'For even $e$ the messages $1$ and $32=-1$ both become $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can you read the exponent?
  secret: {
    height: 300, last: 250,
    desc: 'The powers of two modulo one hundred and one. Two of them are marked, with their exponents.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'kc-x', 5, () => change()), B = slider(fig, 'kc-y', 11, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v + 1, b = () => B.v + 1, K = () => power(POWERS[a()], b(), 101);
      function draw() {
        A.show(String(a())); B.show(String(b())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-133 + 2.64 * x, -118 + 2.3 * y]); for (const x of range(1, 100)) P.dot(X(x, POWERS[x]), 2.6, paint('mute')); for (const [x, c] of /** @type {[number, string][]} */ ([[a(), 'blue'], [b(), 'green']])) { P.path([X(x, 0), X(x, POWERS[x])], { stroke: paint(c), 'stroke-width': 1.4, 'stroke-dasharray': '4 4' }); P.dot(X(x, POWERS[x]), 5.5, paint(c)); }
        const l = lines(fig, 312); l(48, `Alice sends ${POWERS[a()]}`, bold('blue')); l(72, `Bob sends ${POWERS[b()]}`, bold('green')); l(108, `Alice computes ${K()}`, bold('yellow')); l(132, `Bob computes ${power(POWERS[b()], a(), 101)}`, bold('yellow'));
      }
      const start = () => { A.v = 5; B.v = 11; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Alice sends $3$. Find her secret number.', setup: start, check: () => (POWERS[a()] === 3 || `Alice sends $${POWERS[a()]}$.`), why: '$2^{69}\\equiv3$. The dots show no pattern that helps, so one has to try the exponents. With $100$ exponents this is easy.' },
          { goal: 'Find $b\\gt1$ for which the common number is the same as the number that Alice sends.', setup: start, check: () => (b() === 1 ? 'take a larger $b$.' : K() === POWERS[a()] || `the numbers are $${K()}$ and $${POWERS[a()]}$.`), why: 'We need $ab\\equiv a$ modulo $100$. For example $a=50$ and $b=3$, or $a=20$ and $b=6$.' },
          { goal: 'Find secret numbers for which Alice and Bob compute different numbers.', setup: start, impossible: true, check: () => 'both compute the same number.', why: 'Alice computes $(2^b)^a$ and Bob computes $(2^a)^b$. Both are $2^{ab}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How do dots add up?
  curve: {
    height: 300, last: 250,
    desc: 'The points of an elliptic curve over the field with seventeen elements, and a line of small dots through two of them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), J = slider(fig, 'kc-j', 1, () => change()), K = slider(fig, 'kc-k', 2, () => change()); const change = () => { goals.update(); draw(); }, j = () => J.v + 1, k = () => K.v + 1, p = () => /** @type {[number, number]} */ (MULTIPLES[j()]), q = () => /** @type {[number, number]} */ (MULTIPLES[k()]), sum = () => add(p(), q()), name = (/** @type {Point} */ z) => (z ? `(${z[0]}, ${z[1]})` : 'O');
      function draw() {
        J.show(String(j())); K.show(String(k())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-128 + 16 * x, -112 + 14 * y]), s = slope(p(), q()), R = sum(); for (const i of range(0, 16)) P.dot(s === null ? X(p()[0], i) : X(i, mod(p()[1] + s * (i - p()[0]))), 2.4, paint('orange')); for (const z of MULTIPLES) if (z) P.dot(X(z[0], z[1]), 4.4, paint('blue')); if (R) { P.path([X(R[0], mod(-R[1])), X(R[0], R[1])], { stroke: paint('green'), 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }); P.dot(X(R[0], mod(-R[1])), 4.4, paint('orange')); } P.dot(X(...p()), 6, paint('yellow')); P.dot(X(...q()), 6, paint('yellow')); if (R) P.dot(X(R[0], R[1]), 6, paint('green'));
        const l = lines(fig, 312); l(48, `${j()}P = ${name(p())}`, bold('yellow')); l(72, `${k()}P = ${name(q())}`, bold('yellow')); l(108, `sum: ${name(R)}`, bold('green')); l(144, s === null ? 'the line is vertical' : j() === k() ? 'the tangent is used' : 'the line through two points', bold('orange'));
      }
      const start = () => { J.v = 1; K.v = 2; };
      const goals = fig.goals({
        state: () => [j(), k()],
        targets: [
          { goal: 'Find two points with the sum $O$.', setup: start, check: () => (sum() === null || `the sum is $${name(sum())}$.`), why: 'The line is vertical. The two points have the same $x$, and $j+k=19$.' },
          { goal: 'Add a point to itself, and get $P=(5,1)$.', setup: start, check: () => (j() !== k() ? 'take the same point twice.' : name(sum()) === '(5, 1)' || `the sum is $${name(sum())}$.`), why: '$10P+10P=20P=P$, because $19P=O$. So we can divide by $2$ in this group.' },
          { goal: 'Add a point to itself, and get $O$.', setup: start, impossible: true, check: () => (j() !== k() ? 'take the same point twice.' : `the sum is $${name(sum())}$.`), why: 'The group has $19$ elements, and $19$ is odd. By Lagrange no element has the order $2$. In the picture: no point has $y=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can you find the secret?
  noise: {
    height: 300, last: 250,
    desc: 'Twelve samples. The height of a dot is the distance between the sample and the guess. A band shows the noise level.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), E = slider(fig, 'kc-l', 3, () => change()), G = slider(fig, 'kc-g', 0, () => change()); const change = () => { goals.update(); draw(); }, M = () => misses(G.v, E.v), out = () => M().filter(([, d]) => Math.abs(d) > E.v).length;
      function draw() {
        E.show(String(E.v)); G.show(String(G.v)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ a, /** @type {number} */ d) => /** @type {Pt} */ ([-134 + 9.2 * a, 7.9 * d]), h = 7.9 * E.v + 3; P.path(corners(-140, -h, 280, 2 * h), { close: 1, fill: 'color-mix(in srgb, var(--green) 20%, transparent)', stroke: paint('green'), 'stroke-width': 1 }); P.path([[-140, 0], [140, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); for (const [a, d] of M()) { const col = paint(Math.abs(d) <= E.v ? 'green' : 'pink'); P.path([X(a, 0), X(a, d)], { stroke: col, 'stroke-width': 1.4 }); P.dot(X(a, d), 5, col); }
        const l = lines(fig, 312); l(48, `noise level ${E.v}`, bold('green')); l(72, `guess: ${G.v}`, BOLD); l(108, out() ? `${pts(out(), 'dot')} outside the band` : 'all dots are in the band', bold(out() ? 'pink' : 'green'));
      }
      const start = () => { E.v = 3; G.v = 0; };
      const goals = fig.goals({
        state: () => [E.v, G.v],
        targets: [
          { goal: 'Take the noise level $3$, and find a guess that fits all samples.', setup: start, check: () => (E.v !== 3 ? 'take the noise level $3$.' : !out() || `$${out()}$ dots are outside.`), why: 'The secret number is $11$. We had to try at most $29$ guesses. For all other guesses the dots look random.' },
          { goal: 'Find a noise level and a wrong guess that fits all samples.', setup: start, check: () => (out() ? `$${out()}$ dots are outside.` : G.v !== 11 || '$11$ is the secret number.'), why: 'From the noise level $12$ on several guesses fit. Then the samples do not determine the secret. At level $14$ all guesses fit.' },
          { goal: 'Take the noise level $0$, and find a wrong guess that fits all samples.', setup: start, impossible: true, check: () => (E.v ? 'take the noise level $0$.' : out() ? `$${out()}$ dots are outside.` : '$11$ is the secret number.'), why: 'Without noise one sample $b\\equiv as$ is enough. We can divide by $a$ modulo the prime $29$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does an answer reveal?
  proof: {
    height: 300, last: 250,
    desc: 'A grid of questions and answers. Accepted answers are green, rejected answers are pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = slider(fig, 'kc-r', 3, () => change()), C = slider(fig, 'kc-c', 4, () => change()), S = slider(fig, 'kc-s', 0, () => change()); let seen = /** @type {Record<string, [number, number]>} */ ({}), old = 3; const note = () => { if (R.v !== old) { seen = {}; old = R.v; } seen[`${C.v}/${S.v}`] = [C.v, S.v]; }, change = () => { note(); goals.update(); draw(); }, ok = () => accept(R.v, C.v, S.v), found = () => Object.values(seen).filter(([c, s]) => accept(R.v, c, s)), key = () => new Set(found().map(([c]) => c)).size > 1;
      function draw() {
        note(); R.show(String(R.v)); C.show(String(C.v)); S.show(String(S.v)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ c, /** @type {number} */ s) => /** @type {Pt} */ ([-120 + 24 * c, -106 + 21 * s]); for (const c of range(0, 10)) for (const s of range(0, 10)) P.dot(X(c, s), 2.2, paint('mute')); for (const [c, s] of Object.values(seen)) P.dot(X(c, s), 5, paint(accept(R.v, c, s) ? 'green' : 'pink')); P.path(corners(X(C.v, S.v)[0] - 9, X(C.v, S.v)[1] - 9, 18, 18), { close: 1, fill: 'none', stroke: paint('yellow'), 'stroke-width': 2 });
        const l = lines(fig, 312); l(48, `first message: ${power(2, R.v, 23)}`, BOLD); l(84, `left side: ${power(2, S.v, 23)}`); l(108, `right side: ${(power(2, R.v, 23) * power(13, C.v, 23)) % 23}`); l(144, ok() ? 'accepted' : 'rejected', bold(ok() ? 'green' : 'pink')); l(180, `accepted so far: ${found().length}`, bold('green'));
      }
      const start = () => { seen = {}; R.v = 3; C.v = 4; S.v = 0; old = 3; };
      const goals = fig.goals({
        state: () => [R.v, C.v, S.v],
        targets: [
          { goal: 'Find an accepted answer to the question $c=4$.', setup: start, check: () => (C.v !== 4 ? 'take $c=4$.' : ok() || 'this answer is rejected.'), why: 'Without the secret we had to try up to $11$ answers. Peggy computes the answer at once.' },
          { goal: 'Keep $r$, and find accepted answers to two different questions.', setup: start, check: () => (key() || (found().length ? 'there is an accepted answer to only one question.' : 'there is no accepted answer yet.')), why: 'The green dots lie on a line modulo $11$. Its slope is $\\frac{s_1-s_2}{c_1-c_2}=7$, and this is the secret.' },
          { goal: 'Keep $r$, and find two accepted answers to the same question.', setup: start, impossible: true, check: () => (ok() ? 'this is one accepted answer.' : 'this answer is rejected.'), why: 'The powers $2^0,\\dots,2^{10}$ are all different modulo $23$. So only one $s$ gives the right side.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Proved, assumed or promised?
  claims: {
    height: 300, last: 250,
    desc: 'A statement about cryptography, and eight dots that show which statements are in the right box.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'kc-i', 0, () => change()); let box = /** @type {string[]} */ (Array(8).fill('')); const change = () => { goals.update(); draw(); }, i = () => S.v, good = () => CLAIMS.filter(([, b], m) => box[m] === b).length, showB = fig.choice('kc-b', () => box[i()], (/** @type {string} */ v) => { box[i()] = v; change(); });
      function draw() {
        S.show(String(i() + 1)); showB(); fig.clear(); frame(P, 142, 126); P.text([0, 96], `statement ${i() + 1}`, { ...SMALL }, 0, 0); CLAIMS[i()][0].forEach((t, m) => P.text([0, 58 - 25 * m], t, { ...SMALL, 'font-size': 16, fill: 'var(--ink)' }, 0, 0)); for (const m of range(0, 7)) { const z = /** @type {Pt} */ ([-112 + 32 * m, -76]); P.dot(z, 8, box[m] ? paint(box[m] === CLAIMS[m][1] ? 'green' : 'pink') : paint('line')); if (m === i()) P.path(corners(z[0] - 13, z[1] - 13, 26, 26), { close: 1, fill: 'none', stroke: paint('yellow'), 'stroke-width': 2 }); }
        const l = lines(fig, 312), v = box[i()]; l(48, v ? (v === CLAIMS[i()][1] ? 'the right box' : 'not this box') : 'no box yet', bold(v ? (v === CLAIMS[i()][1] ? 'green' : 'pink') : 'mute')); l(84, `${good()} of 8 are right`, BOLD);
      }
      const start = () => { S.v = 0; box = Array(8).fill(''); };
      const goals = fig.goals({
        state: () => [i(), good(), ...box.map((b) => (b ? b.charCodeAt(0) : 0))],
        targets: [
          { goal: 'Put all eight statements into the right box.', setup: start, check: () => (good() === 8 || `$${good()}$ of $8$ are right.`), why: 'Four statements are theorems. Two are assumptions about all possible programs of an attacker. Two are promises about one program that we use.' },
          { goal: 'Find a statement that says that a cipher is secret, needs no assumption, and is proved. Put it into its box.', setup: start, check: () => (i() !== 4 ? 'this is not the statement.' : box[4] === 'p' || 'choose its box.'), why: 'Claude Shannon proved it in $1949$. But the pad must be as long as the message, random, and used only once.' },
          { goal: 'Find such a statement about RSA or about the exchange of Diffie and Hellman.', setup: start, impossible: true, check: () => 'this statement does not say it.', why: 'The public data determine the secret there. An attacker with unlimited time finds it by trying everything. So secrecy always needs an assumption about the time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
