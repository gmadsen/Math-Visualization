// ABOUTME: The figures of the page on Iwasawa theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/tower-planes.mjs for the live figures.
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
/** The place of a number with n digits to the base 3 among the 3^n leaves of a tree: numbers with the same last digits stand together. @param {number} x @param {number} n */
export const place = (x, n) => range(0, n - 1).reduce((s, i) => 3 * s + (Math.floor(x / 3 ** i) % 3), 0);
/** The polygon of a polynomial from the exponents of p in its coefficients: μ, λ and the pieces [number of zeros, size exponent]. @param {number[]} v */
export const polygon = (v) => { const mu = Math.min(...v), lambda = v.indexOf(mu), pieces = []; let i = 0; while (i < lambda) { let best = i + 1; for (const j of range(i + 1, lambda)) if ((v[j] - v[i]) / (j - i) <= (v[best] - v[i]) / (best - i)) best = j; pieces.push([i, best]); i = best; } return { mu, lambda, pieces }; };
/** The exponent of 3 in the order of the module Λ/(3^μ g, (1+T)^(3^n) − 1). @param {number} mu @param {string} g @param {number} n */
export const exponent = (mu, g, n) => mu * 3 ** n + { 1: 0, a: n + 1, b: n + 2, c: 2 * n + 1 }[/** @type {'a'} */ (g)];
/** @param {bigint} a @param {bigint} m */
const inverse = (a, m) => { let [r, s, x, y] = [m, ((a % m) + m) % m, 0n, 1n]; while (s) { const q = r / s; [r, s, x, y] = [s, r - q * s, y, x - q * y]; } return ((x % m) + m) % m; };
/** @type {[bigint, bigint][]} */ const numbers = [[1n, 1n]];
/** The number of Bernoulli with the index k, as a fraction. @param {number} k @returns {[bigint, bigint]} */
export const bernoulli = (k) => { const gcd = (/** @type {bigint} */ a, /** @type {bigint} */ b) => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; }; for (let m = numbers.length; m <= k; m += 1) { let s = 0n, t = 1n, c = 1n; for (let j = 0; j < m; j += 1) { const [a, b] = numbers[j]; [s, t] = [s * b + c * a * t, t * b]; const g = gcd(s, t); s /= g; t /= g; c = (c * BigInt(m + 1 - j)) / BigInt(j + 1); } const d = t * BigInt(m + 1), g = gcd(s, d); numbers[m] = [-s / g, d / g]; } return numbers[k]; };
/** The first three 7-adic digits of (1 − 7^(k−1)) ζ(1 − k), or nothing if 7 divides the denominator. @param {number} k */
export const digits = (k) => { const [a, b] = bernoulli(k), m = 343n, d = b * BigInt(k); let n = -a, e = d; while (n % 7n === 0n && e % 7n === 0n) { n /= 7n; e /= 7n; } if (e % 7n === 0n) return null; const v = Number(((((n * (1n - 7n ** BigInt(k - 1))) % m) * inverse(e, m)) % m + m) % m); return [v % 7, Math.floor(v / 7) % 7, Math.floor(v / 49)]; };
/** How many first digits agree? @param {number[]} x @param {number[]} y */
export const common = (x, y) => { const i = range(0, 2).find((j) => x[j] !== y[j]); return i === undefined ? 3 : i; };
export const PRIMES = [5, 7, 11, 13, 37, 59, 67, 101, 103, 131, 149, 157];
/** Does p divide the number of Bernoulli with the index k? @param {number} p @param {number} k */
export const divides = (p, k) => bernoulli(k)[0] % BigInt(p) === 0n;
/** The rank in the floor n of the module with the chosen factors T, T² + 3T + 3, T − 3, T + 3. @param {boolean[]} on @param {number} n */
export const rank = (on, n) => (on[0] ? 1 : 0) + (on[1] && n > 0 ? 2 : 0);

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
  // Which choices fit together?
  limit: {
    height: 300, last: 250,
    desc: 'A tree with three levels and a marked point in each level.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'iw-a', 1, () => change()), B = slider(fig, 'iw-b', 3, () => change()), C = slider(fig, 'iw-c', 5, () => change()); const change = () => { goals.update(); draw(); }; const ok1 = () => B.v % 3 === A.v, ok2 = () => C.v % 9 === B.v, ok = () => ok1() && ok2();
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); C.show(String(C.v)); fig.clear(); frame(P, 142, 126); const Z = (/** @type {number} */ x, /** @type {number} */ n) => /** @type {Pt} */ ([-130 + (260 * (place(x, n) + 0.5)) / 3 ** n, 130 - 65 * n]); for (const n of [1, 2]) for (const x of range(0, 3 ** (n + 1) - 1)) P.path([Z(x, n + 1), Z(x % 3 ** n, n)], { stroke: paint('line') }); for (const n of [1, 2, 3]) for (const x of range(0, 3 ** n - 1)) { P.dot(Z(x, n), 2.6, paint('mute')); if (n < 3) P.text([Z(x, n)[0] + (n === 1 ? 0 : x < 6 ? -12 : 12), Z(x, n)[1] + (n === 1 ? 17 : 13)], String(x), SMALL, 0, 4); }
        P.path([Z(C.v, 3), Z(C.v % 9, 2)], { stroke: paint(ok2() ? 'green' : 'pink'), 'stroke-width': 3 }); P.path([Z(B.v, 2), Z(B.v % 3, 1)], { stroke: paint(ok1() ? 'green' : 'pink'), 'stroke-width': 3 }); P.dot(Z(A.v, 1), 7, paint('yellow')); P.dot(Z(B.v, 2), 7, paint('yellow')); P.dot(Z(C.v, 3), 7, paint('yellow')); P.text([Z(C.v, 3)[0], Z(C.v, 3)[1] - 20], String(C.v), { ...NUM, 'font-size': 14, fill: paint('yellow') }, 0, 5);
        const l = lines(fig, 312); l(48, `${C.v} → ${C.v % 9} modulo 9`, bold(ok2() ? 'green' : 'pink')); l(72, `${B.v} → ${B.v % 3} modulo 3`, bold(ok1() ? 'green' : 'pink')); l(108, ok() ? 'the three fit together' : 'they do not fit together', bold(ok() ? 'green' : 'mute'));
      }
      const start = () => { A.v = 1; B.v = 3; C.v = 5; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Find three different numbers that fit together.', setup: start, check: () => (!ok() ? 'they do not fit together.' : A.v !== B.v && B.v !== C.v || 'two of them are equal.'), why: 'For example $17$, $8$ and $2$. Once we have chosen $c$, the other two are determined.' },
          { goal: 'Let $b=4$, and find a fitting $c$ other than $4$.', setup: start, check: () => (B.v !== 4 ? 'take $b=4$.' : !ok() ? 'they do not fit together.' : C.v !== 4 || 'here $c=4$.'), why: '$13$ or $22$. Above each number there are three numbers in the next level.' },
          { goal: 'Let $a=2$ and $c=10$, and make the three numbers fit together.', setup: start, impossible: true, check: () => (A.v !== 2 || C.v !== 10 ? 'take $a=2$ and $c=10$.' : 'they do not fit together.'), why: '$10$ gives $1$ modulo $9$, and then $1$ modulo $3$. So $a$ must be $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where are the zeros?
  polygon: {
    height: 300, last: 250,
    desc: 'Four points, with a polygon below them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = [2, 1, 0, 2].map((s, i) => slider(fig, `iw-v${i}`, s, () => change())); const change = () => { goals.update(); draw(); }; const v = () => S.map((s) => s.v), R = () => polygon(v());
      function draw() {
        S.forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const Z = (/** @type {number} */ i, /** @type {number} */ y) => /** @type {Pt} */ ([-84 + 60 * i, -72 + 52 * y]), { mu, lambda, pieces } = R(); for (const i of range(0, 3)) { P.path([Z(i, 0), Z(i, 3)], { stroke: paint('line') }); P.text([Z(i, 0)[0], -100], `a${'₀₁₂₃'[i]}`, { ...SMALL, 'font-size': 14 }, 0, 5); } for (const y of range(0, 3)) { P.path([Z(0, y), Z(3, y)], { stroke: paint('line') }); P.text([-112, Z(0, y)[1]], String(y), SMALL, 0, 4); } for (const [i, j] of pieces) P.path([Z(i, v()[i]), Z(j, v()[j])], { stroke: paint('yellow'), 'stroke-width': 3 }); v().forEach((y, i) => P.dot(Z(i, y), 7, paint(i === lambda ? 'green' : 'blue')));
        const l = lines(fig, 312); l(48, `μ = ${mu}, λ = ${lambda}`, bold('green')); pieces.forEach(([i, j], n) => { const a = v()[i] - v()[j], e = frac(a, j - i); l(84 + 24 * n, `${pts(j - i, 'zero')}, exponent ${e}`, bold('yellow')); }); if (!lambda) l(84, 'no zeros', START);
      }
      const start = () => { [2, 1, 0, 2].forEach((s, i) => { S[i].v = s; }); };
      const goals = fig.goals({
        state: () => v(),
        targets: [
          { goal: 'Make $\\mu=1$ and $\\lambda=2$.', setup: start, check: () => (R().mu === 1 && R().lambda === 2 || `here $\\mu=${R().mu}$ and $\\lambda=${R().lambda}$.`), why: 'The smallest exponent must be $1$, and $a_2$ must be the first coefficient that has it.' },
          { goal: 'Make three zeros of the same size.', setup: start, check: () => (R().lambda !== 3 ? `there are $${R().lambda}$ zeros.` : R().pieces.length === 1 || 'they have different sizes.'), why: 'For example the exponents $1,1,1,0$, as in $T^3+p$. All zeros have the exponent $\\frac13$.' },
          { goal: 'Keep the exponent $0$ for $a_2$, and make three zeros.', setup: start, impossible: true, check: () => (v()[2] !== 0 ? 'the exponent of $a_2$ must be $0$.' : `there are $${R().lambda}$ zeros.`), why: '$\\lambda$ is the first place with the smallest exponent. If $a_2$ is not divisible by $p$, then $\\lambda\\le2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How fast does the group grow?
  growth: {
    height: 300, last: 250,
    desc: 'Four bars for the floors zero to three.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let m = '0', k = 'a'; const S = slider(fig, 'iw-n', 1, () => change()); const change = () => { goals.update(); draw(); }; const e = (/** @type {number} */ n) => exponent(+m, k, n), showM = fig.choice('iw-m', () => m, (/** @type {string} */ v) => { m = v; change(); }), showK = fig.choice('iw-g', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(S.v)); showM(); showK(); fig.clear(); frame(P, 142, 126); P.path([[-130, -90], [130, -90]], { stroke: paint('mute') }); for (const n of range(0, 3)) { const x = -96 + 64 * n, h = 5.4 * e(n); if (h) P.path(corners(x - 20, -90, 40, h), { close: 1, fill: n === S.v ? paint('yellow') : wash('blue', 40), stroke: paint(n === S.v ? 'yellow' : 'blue') }); P.text([x, -74 + h], String(e(n)), { ...NUM, 'font-size': 15 }, 0, 5); P.text([x, -108], `n = ${n}`, { ...SMALL, 'font-size': 13 }, 0, 4); }
        const l = lines(fig, 312); l(48, `the group has 3${sup(e(S.v))} elements`, bold('yellow')); l(84, `μ = ${m}, λ = ${{ 1: 0, a: 1, b: 1, c: 2 }[/** @type {'a'} */ (k)]}`, BOLD);
      }
      const start = () => { m = '0'; k = 'a'; S.v = 1; };
      const goals = fig.goals({
        state: () => [+m, k.charCodeAt(0), S.v],
        targets: [
          { goal: 'Get a group with $3^{12}$ elements.', setup: start, check: () => (e(S.v) === 12 || `the group has $3^{${e(S.v)}}$ elements.`), why: '$\\mu=1$, $g=T-3$ and $n=2$: the exponent is $9+3$.' },
          { goal: 'Get $3^7$ elements with $\\mu=0$.', setup: start, check: () => (m !== '0' ? 'take $\\mu=0$.' : e(S.v) === 7 || `the group has $3^{${e(S.v)}}$ elements.`), why: '$g=T^2-3$ and $n=3$. Each floor adds $\\lambda=2$ to the exponent.' },
          { goal: 'Take $\\mu=0$, and let the exponent grow more from $n=2$ to $n=3$ than from $n=1$ to $n=2$.', setup: start, impossible: true, check: () => (m !== '0' ? 'take $\\mu=0$.' : 'both steps are equal.'), why: 'For large $n$ the exponent is $\\mu\\,3^n+\\lambda n+\\nu$. Without the first term all steps are equal. For our examples this is true from the beginning.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which zeta values are close to each other?
  digits: {
    height: 300, last: 250,
    desc: 'Two rows of three boxes with digits.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'iw-k', 1, () => change()), T = slider(fig, 'iw-l', 2, () => change()); const change = () => { goals.update(); draw(); }; const k = () => 2 * S.v, j = () => 2 * T.v, both = () => digits(k()) && digits(j()), same = () => { const x = digits(k()), y = digits(j()); return x && y ? common(x, y) : 0; };
      function draw() {
        S.show(String(k())); T.show(String(j())); fig.clear(); frame(P, 142, 126); [k(), j()].forEach((n, i) => { const d = digits(n), y = 34 - 84 * i; P.text([-104, y + 22], `${i ? 'l' : 'k'} = ${n}`, { ...SMALL, 'font-size': 15 }, 0, 5); for (const c of range(0, 2)) { const on = d && c < same(); P.path(corners(-58 + 62 * c, y, 54, 44), { close: 1, fill: on ? wash('green', 34) : 'none', stroke: paint(d ? (on ? 'green' : 'blue') : 'line') }); if (d) P.text([-31 + 62 * c, y + 22], String(d[c]), { ...NUM, 'font-size': 20 }, 0, 7); } }); ['1', '7', '49'].forEach((t, c) => P.text([-31 + 62 * c, 98], t, { ...SMALL, 'font-size': 13 }, 0, 4));
        const l = lines(fig, 312); if (both()) { l(48, `equal first digits: ${same()}`, bold('green')); l(84, `difference: ${Math.abs(k() - j())}`, BOLD); } else { l(48, 'an index divisible by 6:', bold('pink')); l(72, '7 is in the denominator', bold('pink')); }
      }
      const start = () => { S.v = 1; T.v = 2; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find two different indices with the same first digit.', setup: start, check: () => (!both() ? 'an index is divisible by $6$.' : k() === j() ? 'the indices are equal.' : same() > 0 || 'the first digits are different.'), why: 'For example $2$ and $8$. It works whenever the difference is divisible by $6$.' },
          { goal: 'Find two different indices with the same first two digits.', setup: start, check: () => (!both() ? 'an index is divisible by $6$.' : k() === j() ? 'the indices are equal.' : same() > 1 || `equal digits: $${same()}$.`), why: 'For example $2$ and $44$. The difference is $42=6\\cdot7$.' },
          { goal: 'Find two indices with the difference $42$, not divisible by $6$, whose first two digits are not the same.', setup: start, impossible: true, check: () => (!both() ? 'an index is divisible by $6$.' : Math.abs(k() - j()) !== 42 ? 'the difference is not $42$.' : 'the first two digits are the same.'), why: 'Kummer proved this: if $k\\equiv l$ modulo $(p-1)p^m$, the values agree modulo $p^{m+1}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which primes divide a Bernoulli number?
  irregular: {
    height: 300, last: 250,
    desc: 'A grid with one cell for each even index, some of them bright.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'iw-p', 0, () => change()), T = slider(fig, 'iw-i', 1, () => change()); const change = () => { goals.update(); draw(); }; const p = () => PRIMES[S.v], k = () => 2 * T.v, inside = () => k() <= p() - 3, hit = () => inside() && divides(p(), k());
      function draw() {
        S.show(String(p())); T.show(String(k())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ i) => [-132 + 24 * ((i - 1) % 11), 84 - 32 * Math.floor((i - 1) / 11)]; for (const i of range(1, 77)) { const [x, y] = at(i), used = 2 * i <= p() - 3, on = used && divides(p(), 2 * i); P.path(corners(x + 1.5, y + 1.5, 21, 29), { close: 1, fill: on ? paint('yellow') : used ? wash('blue', 26) : 'none', stroke: paint(on ? 'yellow' : 'line') }); if (on) P.text([x + 12, y + 16], String(2 * i), { ...NUM, 'font-size': 11, fill: 'var(--on-accent)' }, 0, 4); } const [x, y] = at(T.v); P.path(corners(x - 0.5, y - 0.5, 25, 33), { close: 1, fill: 'none', stroke: paint('green'), 'stroke-width': 3 });
        const l = lines(fig, 312), c = range(1, (p() - 3) / 2).filter((i) => divides(p(), 2 * i)).length; l(48, `p = ${p()}: ${c ? 'irregular' : 'regular'}`, bold(c ? 'yellow' : 'blue')); l(84, !inside() ? `k is larger than p − 3 = ${p() - 3}` : hit() ? `${p()} divides B(${k()})` : `${p()} does not divide B(${k()})`, bold(hit() ? 'yellow' : 'mute'));
      }
      const start = () => { S.v = 0; T.v = 1; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Take $p=37$ and find the $k$ for which $37$ divides $B_k$.', setup: start, check: () => (p() !== 37 ? 'take $p=37$.' : hit() || '$37$ does not divide this number.'), why: '$k=32$. The class number of $\\mathbb Q(\\zeta_{37})$ is $37$.' },
          { goal: 'Find a $p$ and a $k\\lt\\frac p2$ for which $p$ divides $B_k$.', setup: start, check: () => (!hit() ? '$p$ does not divide $B_k$.' : 2 * k() < p() || '$k$ is too large.'), why: 'For example $p=103$ and $k=24$, or $p=131$ and $k=22$.' },
          { goal: 'Find a $p$ that divides $B_2$.', setup: start, impossible: true, check: () => (k() !== 2 ? 'take $k=2$.' : '$B_2=\\frac16$.'), why: 'The numerator of $B_2=\\frac16$ is $1$. So the matching part of the class group is $0$ for every $p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many points can appear in the tower?
  ranks: {
    height: 300, last: 250,
    desc: 'Four bars for the floors zero to three.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let on = [false, false, false, false]; const change = () => { goals.update(); draw(); }; const r = (/** @type {number} */ n) => rank(on, n), lam = () => [1, 2, 1, 1].reduce((s, d, i) => s + (on[i] ? d : 0), 0); fig.press('iw-f', (/** @type {string} */ v) => { on = on.map((x, i) => (i === +v ? !x : x)); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path([[-130, -80], [130, -80]], { stroke: paint('mute') }); P.path([[-130, -80 + 34 * lam()], [130, -80 + 34 * lam()]], { stroke: paint('blue'), 'stroke-dasharray': '5 4' }); for (const n of range(0, 3)) { const x = -96 + 64 * n; if (r(n)) P.path(corners(x - 20, -80, 40, 34 * r(n)), { close: 1, fill: wash('yellow', 45), stroke: paint('yellow') }); P.text([x, -64], String(r(n)), { ...NUM, 'font-size': 15 }, 0, 5); P.text([x, -100], `n = ${n}`, { ...SMALL, 'font-size': 13 }, 0, 4); }
        const l = lines(fig, 312), f = ['T', '(T²+3T+3)', '(T−3)', '(T+3)'].filter((_, i) => on[i]); l(48, `f = ${f.length ? f.join(' · ') : '1'}`, BOLD); l(78, `λ = ${lam()}`, bold('blue')); l(102, `ranks: ${range(0, 3).map(r).join(', ')}, …`, bold('yellow'));
      }
      const start = () => { on = on.map(() => false); };
      const goals = fig.goals({
        state: () => on.map(Number),
        targets: [
          { goal: 'Get the rank $1$ for $n=0$ and the rank $3$ for all larger $n$.', setup: start, check: () => (r(0) === 1 && r(1) === 3 || `the ranks are $${r(0)},${r(1)},${r(2)},\\dots$`), why: 'The factors $T$ and $T^2+3T+3$. The zeros of the second one are $\\zeta-1$ with $\\zeta^3=1$, $\\zeta\\ne1$. They count from the floor $1$ on.' },
          { goal: 'Make $\\lambda=2$ and the rank $0$ in every floor.', setup: start, check: () => (lam() !== 2 ? `here $\\lambda=${lam()}$.` : r(3) === 0 || 'the rank is not $0$ everywhere.'), why: 'The factors $T-3$ and $T+3$. Their zeros are not of the form $\\zeta-1$. So only a finite part grows, and not the rank.' },
          { goal: 'Let the rank grow without end.', setup: start, impossible: true, check: () => (`the rank is at most $\\lambda=${lam()}$.`), why: 'The rank in each floor is a number of zeros of $f$, and $f$ has only $\\lambda$ zeros. So from some floor on no new points of infinite order appear.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
