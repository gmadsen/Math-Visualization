// ABOUTME: The figures of the page on algebraic K-theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/quillen-planes.mjs for the live figures.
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
const val = (/** @type {number} */ a, /** @type {number} */ p) => { let k = 0, x = Math.abs(a); while (x && x % p === 0) { x /= p; k++; } return k; };
/** The class in ℤ/3 of a sum of n[i] ideals of the class i. @param {number[]} n */
export const sum = (n) => mod(n[1] + 2 * n[2], 3);
/** One step with the rows u, v of a 2 × 2 matrix. @param {string} k @param {number[][]} m */
export const step = (k, [u, v]) => { const s = k[1] === '+' ? 1 : -1; return k[0] === 'u' ? [[u[0] + s * v[0], u[1] + s * v[1]], v] : [u, [v[0] + s * u[0], v[1] + s * u[1]]]; };
/** The tame symbol of a and b at p, a number from 1 to p − 1. @param {number} a @param {number} b @param {number} p */
export const tame = (a, b, p) => { const m = val(a, p), n = val(b, p), A = mod(a / p ** m, p), B = mod(b / p ** n, p), pow = (/** @type {number} */ x, /** @type {number} */ e) => { let r = 1; for (let i = 0; i < mod(e, p - 1); i++) r = (r * x) % p; return r; }; return mod((m * n) % 2 ? -pow(A, n) * pow(B, -m) : pow(A, n) * pow(B, -m), p); };
/** The powers of the prime ideals p₂, p₃, p₃′, p₅, p₇, p₇′ in the number x + y√−5. @param {number} x @param {number} y */
export const powers = (x, y) => { const N = x * x + 5 * y * y, two = (/** @type {number} */ p, /** @type {number} */ r) => { const k = Math.min(x ? val(x, p) : 9, y ? val(y, p) : 9), e = val(N, p) - 2 * k, on = mod(x / p ** k + (r * y) / p ** k, p) === 0; return [k + (on ? e : 0), k + (on ? 0 : e)]; }; return [val(N, 2), ...two(3, -1), val(N, 5), ...two(7, 3)]; };
/** What is left of the norm without the primes 2, 3, 5, 7. @param {number} x @param {number} y */
export const rest = (x, y) => [2, 3, 5, 7].reduce((n, p) => n / p ** val(n, p), x * x + 5 * y * y);
/** The groups Kₙ(ℤ) for n = 0, …, 23: z = 1 if there is a part ℤ, c = the order of the finite part, or 0 if only a conjecture says that it is trivial. */
export const KZ = [[1, 1], [0, 2], [0, 2], [0, 48], [0, 1], [1, 1], [0, 1], [0, 240], [0, 1], [1, 2], [0, 2], [0, 1008], [0, 0], [1, 1], [0, 1], [0, 480], [0, 0], [1, 2], [0, 2], [0, 528], [0, 0], [1, 1], [0, 691], [0, 65520]];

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
  // Which sums are free?
  sum: {
    height: 300, last: 250,
    desc: 'A grid with the rank across and the class up, and a path that adds one ideal at a time.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = [0, 1, 2].map((i) => slider(fig, `qk-n${i}`, i ? 0 : 2, () => change())); const change = () => { goals.update(); draw(); }, n = () => S.map((s) => s.v), r = () => n()[0] + n()[1] + n()[2], yes = () => r() > 0 && !sum(n());
      function draw() {
        S.forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-92 + 24 * x, -66 + 66 * y]); for (const x of range(0, 9)) { for (const y of [0, 1, 2]) P.dot(at(x, y), 3, paint('mute')); P.text([at(x, 0)[0], -92], String(x), { ...SMALL }, 0, 4); } ['1', 'a', 'a²'].forEach((t, y) => P.text([-118, at(0, y)[1]], t, { ...SMALL, 'font-size': 15 }, 0, 4)); P.text([18, -112], 'rank', { ...SMALL, 'font-size': 13 }, 0, 4);
        let x = 0, y = 0; n().forEach((k, i) => { for (let j = 0; j < k; j++) { const q = mod(y + i, 3); go(P, at(x, y), at(x + 1, q), 5, ['blue', 'yellow', 'orange'][i], 2.4); x++; y = q; } }); P.dot(at(x, y), 7, paint(!r() ? 'mute' : yes() ? 'green' : 'pink'));
        const l = lines(fig, 312); l(48, n().map((k, i) => (k ? ['O', 'A', 'B'][i] + (k > 1 ? sup(k) : '') : '')).filter(Boolean).join(' ⊕ ') || '0', BOLD); l(84, `rank: ${r()}`, bold('blue')); l(106, `class: ${['1', 'a', 'a²'][sum(n())]}`, bold('yellow')); l(142, !r() ? 'the module 0' : yes() ? `free: it is O${r() > 1 ? sup(r()) : ''}` : 'not free', bold(!r() ? 'mute' : yes() ? 'green' : 'pink'));
      }
      const start = () => { S.forEach((s, i) => { s.v = i ? 0 : 2; }); };
      const goals = fig.goals({
        state: () => n(),
        targets: [
          { goal: 'Build a free module of rank $2$ without the summand $\\mathcal O$.', setup: start, check: () => (n()[0] ? 'there is a summand $\\mathcal O$.' : r() !== 2 ? 'the rank is not $2$.' : yes() || 'it is not free.'), why: '$\\mathfrak a\\oplus\\mathfrak b\\cong\\mathcal O^2$, although neither $\\mathfrak a$ nor $\\mathfrak b$ is free. The product of the two ideals is $(2)$.' },
          { goal: 'Build a module of rank $4$ with the class $a^2$ and without the summand $\\mathfrak b$.', setup: start, check: () => (r() !== 4 ? 'the rank is not $4$.' : n()[2] ? 'there is a summand $\\mathfrak b$.' : sum(n()) === 2 || 'the class is not $a^2$.'), why: '$\\mathcal O^2\\oplus\\mathfrak a^2$. It is isomorphic to $\\mathcal O^3\\oplus\\mathfrak b$, because rank and class agree.' },
          { goal: 'Take one summand $\\mathfrak a$ and none of the kind $\\mathfrak b$, and build a free module.', setup: start, impossible: true, check: () => (n()[1] !== 1 || n()[2] ? 'take $\\mathfrak a$ once and $\\mathfrak b$ not at all.' : 'it is not free.'), why: 'The class is always $a$, whatever number of summands $\\mathcal O$ we add. So $\\mathfrak a$ does not become free if we add free modules.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which matrices can we reach by adding rows?
  shear: {
    height: 300, last: 250,
    desc: 'Two arrows from 0 and the parallelogram between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let m = [[2, 3], [1, 2]], last = ''; const change = () => { goals.update(); draw(); }, key = () => m.flat().join(); fig.press('qk-s', (/** @type {string} */ v) => { const q = step(v, m); if (Math.max(...q.flat().map(Math.abs)) > 6) last = 'the picture ends at 6'; else { m = q; last = ''; } change(); }); fig.press('qk-r', () => { last = key() === '2,3,1,2' ? 'this is the first matrix' : ''; m = [[2, 3], [1, 2]]; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([18 * p[0], 18 * p[1]]), [u, v] = m, w = [u[0] + v[0], u[1] + v[1]]; for (const x of range(-7, 7)) for (const y of range(-6, 6)) P.dot(at([x, y]), 1.8, paint('mute')); if (Math.max(Math.abs(w[0]) - 1, Math.abs(w[1])) <= 6.5) P.path([at([0, 0]), at(u), at(w), at(v)], { close: 1, fill: wash('green', 26), stroke: 'none' }); go(P, [0, 0], at(u), 0, 'yellow', 3); go(P, [0, 0], at(v), 0, 'blue', 3); P.dot([0, 0], 4, paint('ink'));
        const l = lines(fig, 312); l(48, `u = (${u.map(neg).join(', ')})`, bold('yellow')); l(72, `v = (${v.map(neg).join(', ')})`, bold('blue')); l(108, `determinant: ${u[0] * v[1] - u[1] * v[0]}`, bold('green')); if (last) l(142, last, bold('mute'));
      }
      const start = () => { m = [[2, 3], [1, 2]]; last = ''; };
      const goals = fig.goals({
        state: () => [...m.flat(), last.length],
        targets: [
          { goal: 'Reach $u=(1,0)$ and $v=(0,1)$.', setup: start, check: () => (key() === '1,0,0,1' || 'these are other rows.'), why: 'Take $u-v$, then $v-u$, then $u-v$. This is the algorithm of Euclid, applied to the first column.' },
          { goal: 'Reach $u=(0,-1)$ and $v=(1,0)$, a quarter turn.', setup: start, check: () => (key() === '0,-1,1,0' || 'these are other rows.'), why: 'From $(1,0),(0,1)$ take $u-v$, then $v+u$, then $u-v$. Three shears together give a rotation.' },
          { goal: 'Reach $u=(0,1)$ and $v=(1,0)$.', setup: start, impossible: true, check: () => 'these are other rows.', why: 'This matrix has the determinant $-1$, but no step changes the determinant.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does a symbol remember?
  symbol: {
    height: 300, last: 250,
    desc: 'Three clocks for the primes 3, 5 and 7, each with one marked value.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'qk-a', 12, () => change()), T = slider(fig, 'qk-b', 13, () => change()), of = (/** @type {number} */ i) => (i < 10 ? i - 10 : i - 9); const change = () => { goals.update(); draw(); }, a = () => of(S.v), b = () => of(T.v), w = (/** @type {number} */ p) => tame(a(), b(), p);
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); [3, 5, 7].forEach((p, i) => { const c = /** @type {Pt} */ ([-92 + 92 * i, 6]); ring(P, c, 30, { fill: 'none', stroke: paint('line'), 'stroke-width': 1.4 }); for (const x of range(1, p - 1)) { const t = Math.PI / 2 - (2 * Math.PI * (x - 1)) / (p - 1), on = x === w(p), q = (/** @type {number} */ r) => /** @type {Pt} */ ([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); P.dot(q(30), on ? 6.5 : 3, paint(on ? (x === 1 ? 'green' : 'yellow') : 'mute')); P.text(q(on ? 47 : 42), String(x), { ...SMALL, 'font-size': on ? 14 : 11 }, 0, 4); } P.text(c, `p = ${p}`, { ...SMALL, 'font-size': 13 }, 0, 4); });
        const l = lines(fig, 312); l(48, `the symbol {${neg(a())}, ${neg(b())}}`, BOLD); [3, 5, 7].forEach((p, i) => l(84 + 23 * i, `at ${p}: ${w(p)}${w(p) === 1 ? ', trivial' : ''}`, bold(w(p) === 1 ? 'green' : 'yellow')));
      }
      const start = () => { S.v = 12; T.v = 13; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find a pair with values other than $1$ at both $3$ and $7$.', setup: start, check: () => (w(3) === 1 ? 'the value at $3$ is $1$.' : w(7) !== 1 || 'the value at $7$ is $1$.'), why: 'For example $\\{3,-7\\}$ or $\\{-3,7\\}$. At $7$ the first one has the value $3$, and at $3$ it has the value $\\frac1{-7}=2$.' },
          { goal: 'Take $a=6$ and find a $b\\ge2$ for which all three values are $1$.', setup: start, check: () => (a() !== 6 ? 'take $a=6$.' : b() < 2 ? 'take $b\\ge2$.' : [3, 5, 7].every((p) => w(p) === 1) || 'one of the values is not $1$.'), why: 'For example $b=4$. At $3$ the value is $\\frac14$, and this is $1$ modulo $3$. At $5$ and $7$ nothing happens, because neither number is divisible by these primes.' },
          { goal: 'Take $b=1-a$ and find a pair that is not trivial at all three primes.', setup: start, impossible: true, check: () => (b() !== 1 - a() ? 'take $b=1-a$.' : 'all three values are $1$.'), why: 'If $p$ divides $a$, then $1-a$ leaves the remainder $1$, so the value is $1$. The same holds if $p$ divides $1-a$. This is the relation of Steinberg.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do two arrows give together?
  zigzag: {
    height: 300, last: 250,
    desc: 'Three columns of blocks that show a space X inside a quotient of Y.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'qk-w', 1, () => change()), T = slider(fig, 'qk-x', 2, () => change()), U = slider(fig, 'qk-u', 0, () => change()); const change = () => { goals.update(); draw(); }, w = () => S.v, x = () => T.v, u = () => Math.min(U.v, x());
      function draw() {
        S.show(String(w())); T.show(String(x())); U.show(String(u())); fig.clear(); frame(P, 142, 126); const col = (/** @type {number} */ X, /** @type {string[]} */ L) => L.forEach((c, i) => P.path(corners(X, -78 + 30 * i, 52, 26), { close: 1, fill: c ? wash(c, 60) : 'none', stroke: paint(c || 'mute'), 'stroke-width': 1.4 })), Y = range(0, 5).map((i) => (i < w() ? 'pink' : i < w() + u() ? 'green' : i < w() + x() ? 'yellow' : '')); col(-120, Y.slice(w(), w() + x())); col(-26, Y); col(68, range(0, 5).map((i) => (i < w() + u() ? 'blue' : ''))); if (!x()) P.text([-94, -66], '0', { ...SMALL, 'font-size': 16 }, 0, 4); [['X', -94], ['Y', 0], ['Y', 94]].forEach(([t, c]) => P.text([+c, -102], String(t), { ...SMALL, 'font-size': 15 }, 0, 4));
        const l = lines(fig, 312); l(48, `0 → X: value ${u()}`, bold('green')); l(72, `X → Y: value ${w()}`, bold('pink')); l(108, `0 → Y: value ${w() + u()}`, bold('blue')); l(142, `dim X = ${x()}, dim Y = 6`, START);
      }
      const start = () => { S.v = 1; T.v = 2; U.v = 0; };
      const goals = fig.goals({
        state: () => [w(), x(), u()],
        targets: [
          { goal: 'Reach the value $4$ for $0\\to Y$ with a subspace $U$ of dimension $1$.', setup: start, check: () => (u() !== 1 ? 'the dimension of $U$ is not $1$.' : w() + u() === 4 || 'the value is not $4$.'), why: '$\\dim W=3$. The values of the two arrows add up.' },
          { goal: 'Make the blue subspace equal to $Y$.', setup: start, check: () => (w() + u() === 6 || 'it is smaller than $Y$.'), why: '$\\dim W=3$ and $U=X$ of dimension $3$. The dimension of $Y$ is the sum of the dimensions of $W$ and $Y/W$.' },
          { goal: 'Make the blue subspace smaller than $W$.', setup: start, impossible: true, check: () => 'it contains $W$.', why: 'The blue subspace consists of all vectors in $Z$ whose image in $X=Z/W$ lies in $U$. The vectors of $W$ have the image $0$, so they all belong to it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which combinations come from a number?
  divisor: {
    height: 300, last: 250,
    desc: 'Six columns with the powers of six prime ideals in a number.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'qk-p', 5, () => change()), T = slider(fig, 'qk-q', 0, () => change()); const change = () => { goals.update(); draw(); }, x = () => S.v, y = () => T.v, v = () => powers(x(), y()), is = (/** @type {string} */ s) => (x() || y()) && rest(x(), y()) === 1 && v().join('') === s;
      function draw() {
        S.show(neg(x())); T.show(neg(y())); fig.clear(); frame(P, 142, 126); const c = (/** @type {number} */ i) => -100 + 40 * i; P.path([[-126, -86], [126, -86]], { stroke: paint('mute'), 'stroke-width': 1.4 }); ['p₂', 'p₃', 'p₃′', 'p₅', 'p₇', 'p₇′'].forEach((t, i) => P.text([c(i), -104], t, { ...SMALL, 'font-size': 14 }, 0, 4)); if (x() || y()) v().forEach((k, i) => range(0, k - 1).forEach((j) => P.path(corners(c(i) - 14, -84 + 30 * j, 28, 26), { close: 1, fill: paint(['yellow', 'blue', 'blue', 'green', 'orange', 'orange'][i]), stroke: 'none' })));
        const l = lines(fig, 312), t = `${y() < 0 ? '−' : '+'} ${Math.abs(y()) === 1 ? '' : Math.abs(y())}√−5`; l(48, !y() ? neg(x()) : !x() ? t.replace('+ ', '').replace('− ', '−') : `${neg(x())} ${t}`, BOLD); if (!x() && !y()) l(84, 'take a number other than 0', bold('mute')); else { l(84, `norm: ${x() * x() + 5 * y() * y()}`, bold('yellow')); l(120, rest(x(), y()) === 1 ? 'no other primes' : `other primes: norm ${rest(x(), y())}`, START); }
      }
      const start = () => { S.v = 5; T.v = 0; };
      const goals = fig.goals({
        state: () => [x(), y()],
        targets: [
          { goal: 'Find a number that gives $\\mathfrak p_2\\mathfrak p_3$ and nothing else.', setup: start, check: () => (is('110000') || 'it gives something else.'), why: '$1+\\sqrt{-5}$ or its negative, with the norm $6$. So the class of $\\mathfrak p_3$ is the inverse of the class of $\\mathfrak p_2$.' },
          { goal: 'Find a number that gives $\\mathfrak p_3^2$ and nothing else.', setup: start, check: () => (is('020000') || 'it gives something else.'), why: '$2-\\sqrt{-5}$ or its negative, with the norm $9$. So the class of $\\mathfrak p_3$ has order $2$.' },
          { goal: 'Find a number that gives $\\mathfrak p_2$ and nothing else.', setup: start, impossible: true, check: () => 'it gives something else.', why: 'Its norm would be $2$, but $x^2+5y^2=2$ has no whole solution. So $\\mathfrak p_2$ is not generated by one element, and it gives a nonzero element of $K_0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which groups are infinite?
  integers: {
    height: 300, last: 250,
    desc: 'A table with the numbers from 0 to 23 in three rows of eight.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'qk-k', 1, () => change()); const change = () => { goals.update(); draw(); }, k = () => S.v;
      function draw() {
        S.show(String(k())); fig.clear(); frame(P, 142, 126); KZ.forEach(([z, c], n) => { const X = -132 + 33 * (n % 8), Y = 24 - 50 * Math.floor(n / 8), on = n === k(); P.path(corners(X + 2, Y, 29, 40), { close: 1, fill: z ? wash('yellow', 55) : c > 1 ? wash('blue', 50) : 'none', stroke: paint(on ? 'ink' : 'line'), 'stroke-width': on ? 3 : 1.2 }); P.text([X + 16.5, Y + 20], String(n), { ...SMALL, 'font-size': 14, fill: paint('ink') }, 0, 4); });
        const l = lines(fig, 312), [z, c] = KZ[k()]; l(48, `n = ${k()}`, BOLD); l(84, z ? (c > 1 ? `ℤ ⊕ ℤ/${c}` : 'ℤ') : c > 1 ? `ℤ/${big(c)}` : '0', bold(z ? 'yellow' : c > 1 ? 'blue' : 'mute')); if (!c) l(108, 'if a conjecture is true', bold('mute'));
      }
      const start = () => { S.v = 1; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find the group with an element of order $691$.', setup: start, check: () => (k() === 22 || 'this group has no such element.'), why: '$K_{22}(\\mathbb Z)$. The prime $691$ is also in the numerator of the Bernoulli number $B_{12}=-\\frac{691}{2730}$.' },
          { goal: 'Find the first infinite group with $n\\ge2$.', setup: start, check: () => (k() < 2 ? 'take a larger $n$.' : !KZ[k()][0] ? 'this group is finite.' : k() === 5 || 'there is an earlier one.'), why: '$n=5$. The infinite groups are $n=0$ and $n=5,9,13,17,\\dots$' },
          { goal: 'Find an even $n\\ge2$ with an infinite group.', setup: start, impossible: true, check: () => (k() < 2 || k() % 2 ? 'take an even $n\\ge2$.' : 'this group is finite.'), why: 'Armand Borel proved in 1974 that $K_n(\\mathbb Z)$ is finite for all even $n\\ge2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
