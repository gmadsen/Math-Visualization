// ABOUTME: The figures of the page on complex multiplication: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/multiplier-planes.mjs for the live figures.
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
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [Math.abs(a), Math.abs(b)]; while (y) [x, y] = [y, x % y]; return x; };
/** Five numbers τ, each with the trace t and the norm N in τ² = tτ − N. */
export const TAU = /** @type {Record<string, [number, number]>} */ ({ i: [0, 1], r: [0, 2], w: [-1, 1], e: [-1, 1.5], g: [0, Math.cbrt(4)] });
/** The coordinates of ατ in the basis 1, τ, for α = m + nτ. @param {string} k @param {number} m @param {number} n */
export const times = (k, m, n) => { const [t, N] = TAU[k]; return [-n * N, m + n * t]; };
/** Does multiplication by m + nτ map the lattice into itself? @param {string} k @param {number} m @param {number} n */
export const inside = (k, m, n) => times(k, m, n).every((x) => Math.abs(x - Math.round(x)) < 1e-9);
/** |m + nτ|². @param {string} k @param {number} m @param {number} n */
export const size = (k, m, n) => m * m + m * n * TAU[k][0] + n * n * TAU[k][1];
/** The reduced forms [a, b, c] with b² − 4ac = D. @param {number} D @returns {number[][]} */
export const forms = (D) => range(1, Math.floor(Math.sqrt(-D / 3))).flatMap((a) => range(-a + 1, a).filter((b) => mod(b * b - D, 4 * a) === 0).map((b) => [a, b, (b * b - D) / (4 * a)]).filter(([, b, c]) => c > a || (c === a && b >= 0)));
const free = (/** @type {number} */ n) => range(2, Math.floor(Math.sqrt(n))).every((d) => n % (d * d));
/** The discriminants of the quadratic fields from −3 to −163. */
export const DISC = range(3, 163).map((n) => -n).filter((D) => (mod(D, 4) === 1 ? free(-D) : D % 4 === 0 && free(-D / 4) && mod(D / 4, 4) !== 1));
/** The whole numbers j for the fields with one class. */
export const J = /** @type {Record<number, number>} */ ({ 3: 0, 4: 12 ** 3, 7: -(15 ** 3), 8: 20 ** 3, 11: -(32 ** 3), 19: -(96 ** 3), 43: -(960 ** 3), 67: -(5280 ** 3), 163: -(640320 ** 3) });
/** The solutions b mod 2N of b² = D mod 4N. @param {number} D @param {number} N */
export const roots = (D, N) => range(0, 2 * N - 1).filter((b) => mod(b * b - D, 4 * N) === 0);
/** The primes up to 199 without 23. */
export const PRIMES = range(2, 199).filter((p) => p !== 23 && range(2, Math.floor(Math.sqrt(p))).every((d) => p % d));
/** The zeros of x³ − x − 1 modulo p. @param {number} p */
export const zeros = (p) => range(0, p - 1).filter((x) => mod(x * x * x - x - 1, p) === 0);
/** The whole solutions of ax² + xy + cy² = p. @param {number} a @param {number} c @param {number} p */
export const points = (a, c, p) => range(-9, 9).flatMap((y) => range(-15, 15).filter((x) => a * x * x + x * y + c * y * y === p).map((x) => [x, y]));
/** The numbers m ≠ 1 modulo n for which mΦ = Φ. @param {number} n @param {number[]} F */
export const symmetry = (n, F) => range(2, n - 1).filter((m) => F.every((a) => F.includes((a * m) % n)));
/** The distance from e^(π√d) to the nearest whole number, for d = −D. @param {number} d */
export const gap = (d) => { const E = Math.exp(Math.PI * Math.sqrt(d)); return d > 40 ? 196884 / E : Math.abs(E - Math.round(E)); };
export const NEAR = [3, 7, 11, 19, 43, 67, 163];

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
  // Which multipliers respect the lattice?
  lattice: {
    height: 300, last: 250,
    desc: 'A grid of points and a second, turned and stretched grid on top of it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'cw-m', 1, () => change()), T = slider(fig, 'cw-n', 0, () => change()); let k = 'g'; const change = () => { goals.update(); draw(); }, m = () => S.v, n = () => T.v, ok = () => (m() || n()) && inside(k, m(), n()), showK = fig.choice('cw-t', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(neg(m())); T.show(neg(n())); showK(); fig.clear(); frame(P, 142, 126); const [t, N] = TAU[k], u = 21, X = t / 2, Y = Math.sqrt(N - (t * t) / 4), at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([u * (a + b * X), u * b * Y]), In = (/** @type {Pt} */ p) => Math.abs(p[0]) < 134 && Math.abs(p[1]) < 118, [r, s] = times(k, m(), n()); for (const a of range(-10, 10)) for (const b of range(-7, 7)) if (In(at(a, b))) P.dot(at(a, b), 2.2, paint('mute'));
        if (m() || n()) { P.path([at(0, 0), at(m(), n()), at(m() + r, n() + s), at(r, s)], { close: 1, fill: wash('yellow', 22), stroke: paint('yellow'), 'stroke-width': 1.6 }); for (const a of range(-12, 12)) for (const b of range(-12, 12)) { const [x, y] = [a * m() + b * r, a * n() + b * s], q = at(x, y); if (In(q)) P.dot(q, 3.8, paint([x, y].every((z) => Math.abs(z - Math.round(z)) < 1e-9) ? 'green' : 'pink')); } }
        const l = lines(fig, 312), term = !n() ? '' : `${Math.abs(n()) === 1 ? '' : Math.abs(n())}τ`; l(48, { i: 'τ² = −1', r: 'τ² = −2', w: 'τ² + τ + 1 = 0', e: '2τ² + 2τ + 3 = 0', g: 'τ² = −∛4' }[k] ?? '', BOLD); l(72, `α = ${!n() ? neg(m()) : !m() ? (n() < 0 ? '−' : '') + term : `${neg(m())} ${n() < 0 ? '−' : '+'} ${term}`}`, bold('yellow')); l(108, !m() && !n() ? 'every point goes to 0' : ok() ? 'αΛ lies in Λ' : 'αΛ does not lie in Λ', bold(!m() && !n() ? 'mute' : ok() ? 'green' : 'pink')); if (ok()) l(132, `index: |α|² = ${size(k, m(), n())}`, BOLD);
      }
      const start = () => { S.v = 1; T.v = 0; k = 'g'; };
      const goals = fig.goals({
        state: () => [m(), n(), k.charCodeAt(0)],
        targets: [
          { goal: 'Take $2\\tau^2+2\\tau+3=0$ and find a multiplier that is not a whole number.', setup: start, check: () => (k !== 'e' ? 'take $2\\tau^2+2\\tau+3=0$.' : !n() ? 'this is a whole number.' : !!ok() || '$\\alpha\\Lambda$ does not lie in $\\Lambda$.'), why: '$n=\\pm2$. Here $\\tau^2=-\\tau-\\frac32$ is not in $\\Lambda$, but $2\\tau^2$ is. The multipliers are the numbers $m+2n\\tau$.' },
          { goal: 'Take $\\tau^2=-1$ and find a multiplier other than $\\pm1$ with $\\alpha\\Lambda=\\Lambda$.', setup: start, check: () => (k !== 'i' ? 'take $\\tau^2=-1$.' : !n() ? 'this is a whole number.' : size(k, m(), n()) === 1 || 'the new lattice has fewer points.'), why: '$\\alpha=\\pm i$. The square lattice has a rotation by a quarter turn.' },
          { goal: 'Take $\\tau^2=-\\sqrt[3]4$ and find a multiplier that is not a whole number.', setup: start, impossible: true, check: () => (k !== 'g' ? 'take $\\tau^2=-\\sqrt[3]4$.' : !n() ? 'this is a whole number.' : '$\\alpha\\Lambda$ does not lie in $\\Lambda$.'), why: '$\\alpha\\tau=m\\tau+n\\tau^2$ contains the number $-n\\sqrt[3]4$. It is not a whole number for any $n\\ne0$. So only the whole numbers respect this lattice.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many different lattices are there?
  classes: {
    height: 300, last: 250,
    desc: 'The region above the unit circle between two vertical lines, with some points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'cw-d', 5, () => change()); const change = () => { goals.update(); draw(); }, D = () => DISC[S.v], f = () => forms(D());
      function draw() {
        S.show(neg(D())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([200 * x + 6, -112 + 34 * y]), A = range(0, 40).map((i) => { const x = -0.5 + i / 40; return at(x, Math.sqrt(1 - x * x)); }); P.path([at(-0.5, 6.85), ...A, at(0.5, 6.85)], { fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 1.5 }); for (const [a, b] of f()) P.dot(at(-b / (2 * a), Math.sqrt(-D()) / (2 * a)), 5, paint('yellow')); for (const y of [2, 4, 6]) { P.path([at(-0.62, y), at(-0.6, y)], { stroke: paint('mute') }); P.text([-130, at(0, y)[1]], String(y), { ...SMALL }, 0, 4); }
        const l = lines(fig, 312), h = f().length; l(48, `D = ${neg(D())}`, BOLD); l(72, h === 1 ? '1 lattice' : `${h} lattices`, bold('yellow')); if (h === 1) l(108, `j = ${big(J[-D()])}`, bold('green')); else { l(108, 'their numbers j solve', START); l(130, `an equation of degree ${h}`, START); }
      }
      const start = () => { S.v = 5; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a discriminant with exactly three lattices.', setup: start, check: () => (f().length === 3 || (f().length === 1 ? 'there is only one.' : `there are $${f().length}$.`)), why: 'For example $D=-23$. The three lattices belong to the forms $x^2+xy+6y^2$ and $2x^2\\pm xy+3y^2$.' },
          { goal: 'Find a discriminant below $-50$ with exactly one lattice.', setup: start, check: () => (D() >= -50 ? 'take a smaller $D$.' : f().length === 1 || `there are $${f().length}$.`), why: '$D=-67$ or $D=-163$. There are no others, see section 6.' },
          { goal: 'Find a discriminant without any lattice.', setup: start, impossible: true, check: () => (f().length === 1 ? 'there is one.' : `there are $${f().length}$.`), why: 'The numbers $\\mathcal O_K$ themselves form such a lattice. It is the highest point of the picture, at the height $\\frac{\\sqrt{|D|}}2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does the number D have a root?
  heegner: {
    height: 300, last: 250,
    desc: 'A circle with 2N points, some of them marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'cw-l', 5, () => change()); let d = '3'; const change = () => { goals.update(); draw(); }, N = () => S.v, D = () => -+d, bad = () => gcd(N(), D()) > 1, R = () => (bad() ? [] : roots(D(), N())), showD = fig.choice('cw-k', () => d, (/** @type {string} */ v) => { d = v; change(); });
      function draw() {
        S.show(String(N())); showD(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ b, /** @type {number} */ q) => { const a = Math.PI / 2 - (Math.PI * b) / N(); return /** @type {Pt} */ ([q * Math.cos(a), q * Math.sin(a)]); }; ring(P, [0, 0], 88, { fill: 'none', stroke: paint('line') }); const r = R(); for (const b of range(0, 2 * N() - 1)) { P.dot(at(b, 88), r.includes(b) ? 6.5 : 2.6, paint(r.includes(b) ? 'yellow' : 'mute')); if (r.includes(b)) P.text(at(b, 107), String(b), { ...SMALL, 'font-size': 13 }, 0, 4); } if (!r.includes(0)) P.text(at(0, 105), '0', { ...SMALL }, 0, 4); P.text([0, 0], `mod ${2 * N()}`, { ...SMALL, 'font-size': 14 }, 0, 4);
        const l = lines(fig, 312), Q = PRIMES.filter((p) => N() % p === 0); l(48, `D = ${neg(D())}, N = ${N()}`, BOLD); if (bad()) { l(84, 'N and D have', bold('mute')); l(106, 'a common factor', bold('mute')); } else { Q.forEach((p, i) => l(80 + 22 * i, `${p} ${roots(D(), p).length ? 'splits' : 'does not split'}`, bold(roots(D(), p).length ? 'green' : 'pink'))); l(92 + 22 * Q.length, r.length ? `${r.length} solutions` : 'no solution', bold(r.length ? 'yellow' : 'pink')); }
      }
      const start = () => { S.v = 5; d = '3'; };
      const goals = fig.goals({
        state: () => [S.v, +d],
        targets: [
          { goal: 'Take $N=11$ and find a $D$ with a solution.', setup: start, check: () => (N() !== 11 ? 'take $N=11$.' : bad() ? '$N$ and $D$ have a common factor.' : R().length > 0 || 'there is no solution.'), why: '$D=-7$ or $D=-8$. For example $9^2-(-7)=88=2\\cdot44$.' },
          { goal: 'Take $D=-7$ and find an $N$ with four solutions.', setup: start, check: () => (d !== '7' ? 'take $D=-7$.' : bad() ? '$N$ and $D$ have a common factor.' : R().length === 4 || `there are $${R().length}$ solutions.`), why: '$N=22$. Both $2$ and $11$ split, and each of them gives two choices.' },
          { goal: 'Take $D=-3$ and find an even $N$ with a solution.', setup: start, impossible: true, check: () => (d !== '3' ? 'take $D=-3$.' : N() % 2 ? 'take an even $N$.' : bad() ? '$N$ and $D$ have a common factor.' : 'there is no solution.'), why: '$b$ would be odd, so $b^2-1$ is a multiple of $8$. But $-3-1=-4$ is not. So $2$ does not split.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which primes make the equation split?
  split: {
    height: 300, last: 250,
    desc: 'An ellipse with the whole points on it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'cw-p', 2, () => change()); const change = () => { goals.update(); draw(); }, p = () => PRIMES[S.v], A = () => points(1, 6, p()), B = () => points(2, 3, p()), z = () => zeros(p());
      function draw() {
        S.show(String(p())); fig.clear(); frame(P, 142, 126); const first = A().length > 0, second = B().length > 0, u = 118 / Math.sqrt((24 * p()) / 23), E = (/** @type {number} */ a, /** @type {number} */ c, /** @type {string} */ col) => P.path(range(0, 120).map((i) => { const t = (Math.PI * i) / 60, x = Math.cos(t), y = Math.sin(t), q = Math.sqrt(p() / (a * x * x + x * y + c * y * y)); return /** @type {Pt} */ ([u * q * x, u * q * y]); }), { close: 1, fill: 'none', stroke: paint(col), 'stroke-width': 2 });
        if (u > 5) for (const x of range(-24, 24)) for (const y of range(-22, 22)) if (Math.abs(u * x) < 134 && Math.abs(u * y) < 118) P.dot([u * x, u * y], 1.6, paint('mute')); if (first || !second) E(1, 6, first ? 'green' : 'mute'); if (second || !first) E(2, 3, second ? 'yellow' : 'mute'); for (const [x, y] of first ? A() : B()) P.dot([u * x, u * y], 5, paint(first ? 'green' : 'yellow'));
        const l = lines(fig, 312), n = z().length; l(48, `p = ${p()}`, BOLD); l(72, first ? 'p = x² + xy + 6y²' : second ? 'p = 2x² + xy + 3y²' : 'on neither ellipse', bold(first ? 'green' : second ? 'yellow' : 'mute')); l(108, ['t³ − t − 1 has no zero', 't³ − t − 1 has one zero', '', 't³ − t − 1 has three zeros'][n], bold('blue')); if (n) l(130, `t = ${z().join(', ')}`, bold('blue'));
      }
      const start = () => { S.v = 2; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a prime for which $t^3-t-1$ has three zeros.', setup: start, check: () => (z().length === 3 || (z().length ? 'it has one zero.' : 'it has no zero.')), why: '$59$ is the first one, then $101,167,173$. These primes are exactly the numbers $p=x^2+xy+6y^2$.' },
          { goal: 'Find a prime above $100$ for which $t^3-t-1$ has no zero.', setup: start, check: () => (p() < 100 ? 'take a larger prime.' : !z().length || (z().length === 1 ? 'it has one zero.' : 'it has three zeros.')), why: 'For example $127$ or $131$. These primes have the form $2x^2+xy+3y^2$.' },
          { goal: 'Find a prime $p=x^2+xy+6y^2$ for which $t^3-t-1$ has exactly one zero.', setup: start, impossible: true, check: () => (!A().length ? 'it does not have this form.' : 'it has three zeros.'), why: 'For such a prime the ideal $\\mathfrak p$ is generated by one number. So multiplication by $\\mathfrak p$ moves no lattice, and its Frobenius moves none of the three zeros.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which choices have a symmetry?
  types: {
    height: 300, last: 250,
    desc: 'The corners of a regular polygon on a circle, one of each mirror pair is marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let n = '7', c = [1, 5, 3], last = ''; const change = () => { goals.update(); draw(); }, q = () => +n, F = () => c.slice(0, (q() - 1) / 2).sort((a, b) => a - b), Y = () => symmetry(q(), F()), showN = fig.choice('cw-f', () => n, (/** @type {string} */ v) => { if (v !== n) { n = v; c = v === '7' ? [1, 5, 3] : [1, 2]; } last = ''; change(); }); fig.press('cw-s', (/** @type {string} */ v) => { const i = +v; if (i >= (q() - 1) / 2) last = 'there are only two pairs'; else { c[i] = q() - c[i]; last = ''; } change(); });
      function draw() {
        showN(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ a, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.cos((2 * Math.PI * a) / q()), r * Math.sin((2 * Math.PI * a) / q())]); ring(P, [0, 0], 84, { fill: 'none', stroke: paint('line'), 'stroke-width': 1.4 }); for (const a of range(1, (q() - 1) / 2)) P.path([at(a, 84), at(-a, 84)], { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); P.dot(at(0, 84), 3, paint('mute')); for (const a of range(1, q() - 1)) { const on = F().includes(a); P.dot(at(a, 84), on ? 8 : 4.5, paint(on ? 'yellow' : 'mute')); P.text(at(a, 107), String(a), on ? { ...SMALL, 'font-size': 15, fill: paint('yellow'), 'font-weight': 700 } : { ...SMALL, 'font-size': 13 }, 0, 4); }
        const l = lines(fig, 312), y = Y(); l(48, `Φ = {${F().join(', ')}}`, bold('yellow')); l(84, y.length ? `${y.map((m) => `${m}Φ`).join(' = ')} = Φ` : 'mΦ ≠ Φ for all m ≠ 1', BOLD); l(108, y.length ? 'not simple' : 'simple', bold(y.length ? 'pink' : 'green')); if (last) l(140, last, bold('mute'));
      }
      const start = () => { n = '7'; c = [1, 5, 3]; last = ''; };
      const goals = fig.goals({
        state: () => [q(), ...F(), last.length],
        targets: [
          { goal: 'Take $n=7$ and find a type that contains $1$ and is not simple.', setup: start, check: () => (n !== '7' ? 'take $n=7$.' : !F().includes(1) ? 'it does not contain $1$.' : Y().length > 0 || 'this type is simple.'), why: '$\\Phi=\\{1,2,4\\}$. These are the squares modulo $7$. The type comes from the smaller field $\\mathbb Q(\\sqrt{-7})$, and the variety splits into three equal elliptic curves, up to a map with a finite kernel.' },
          { goal: 'Take $n=7$ and find a simple type that contains $2$ and $6$.', setup: start, check: () => (n !== '7' ? 'take $n=7$.' : !F().includes(2) || !F().includes(6) ? 'take $2$ and $6$.' : !Y().length || 'this type is not simple.'), why: '$\\{2,3,6\\}$ or $\\{2,4,6\\}$. Six of the eight types are simple.' },
          { goal: 'Take $n=5$ and find a type that is not simple.', setup: start, impossible: true, check: () => (n !== '5' ? 'take $n=5$.' : 'this type is simple.'), why: 'The field $\\mathbb Q(\\zeta_5)$ contains only one other field besides $\\mathbb Q$, namely $\\mathbb Q(\\sqrt5)$. It is real, so it has no types.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How close is this number to a whole number?
  near: {
    height: 300, last: 250,
    desc: 'Seven points on a scale of powers of ten.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'cw-h', 1, () => change()); const change = () => { goals.update(); draw(); }, d = () => NEAR[S.v];
      function draw() {
        S.show(neg(-d())); fig.clear(); frame(P, 142, 126); const y = (/** @type {number} */ e) => 108 + 15 * e, x = (/** @type {number} */ i) => -76 + 33 * i; for (const e of [0, -3, -6, -9, -12]) { P.path([[-94, y(e)], [134, y(e)]], { stroke: paint('line') }); P.text([-116, y(e)], e ? `10${sup(e)}` : '1', { ...SMALL, 'font-size': 13 }, 0, 4); } NEAR.forEach((q, i) => { P.dot([x(i), y(Math.log10(gap(q)))], i === S.v ? 7 : 4.5, paint(i === S.v ? 'yellow' : 'blue')); P.text([x(i), -108], String(q), { ...SMALL }, 0, 4); }); P.text([-116, -108], '|D|', { ...SMALL, 'font-size': 13 }, 0, 4);
        const l = lines(fig, 312), g = gap(d()), e = Math.floor(Math.log10(g)); l(48, `j = ${big(J[d()])}`, bold('green')); l(72, `744 − j = ${big(d() === 163 ? 262537412640768744n : 744 - J[d()])}`, BOLD); l(108, 'distance to a whole number:', START); l(130, g > 0.01 ? dec(g, 3) : `${dec(g / 10 ** e, 1)} · 10${sup(e)}`, bold('yellow'));
      }
      const start = () => { S.v = 1; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find the first $D$ for which the distance is less than $\\frac1{1000}$.', setup: start, check: () => (gap(d()) >= 0.001 ? 'the distance is larger.' : d() === 43 || 'there is an earlier one.'), why: '$D=-43$. We have $e^{\\pi\\sqrt{43}}=884736743.99977\\dots$' },
          { goal: 'Find a $D$ for which the distance is less than one billionth.', setup: start, check: () => (gap(d()) < 1e-9 || 'the distance is larger.'), why: '$D=-163$. We have $e^{\\pi\\sqrt{163}}=262537412640768743.99999999999925\\dots$' },
          { goal: 'Find a $D$ for which $e^{\\pi\\sqrt{|D|}}$ is a whole number.', setup: start, impossible: true, check: () => 'the distance is not $0$.', why: 'By a theorem of Gelfond and Schneider this number is transcendental for each $D$. So it is never a whole number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
