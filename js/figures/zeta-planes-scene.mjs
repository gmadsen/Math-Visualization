// ABOUTME: The figures of the page on zeta values: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/zeta-planes.mjs for the live figures.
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
/** The product of 1 − x²/k² for k ≤ N. @param {number} x @param {number} N */
export const product = (x, N) => range(1, N).reduce((p, k) => p * (1 - (x * x) / (k * k)), 1);
/** The sum of 1/kˢ for k ≤ N. @param {number} s @param {number} N */
export const partial = (s, N) => range(1, N).reduceRight((t, k) => t + k ** -s, 0);
/** The alternating sum 1 − 2⁻ˢ + 3⁻ˢ − …, by Euler's transformation. @param {number} s */
export const eta = (s) => { let D = range(1, 50).map((k) => k ** -s), t = 0; for (let n = 1; D.length; n++) { t += D[0] / 2 ** n; D = D.slice(1).map((x, i) => D[i] - x); } return t; };
/** The zeta function on the real line, s ≠ 1. @param {number} s */
export const zeta = (s) => eta(s) / (1 - 2 ** (1 - s));
/** The least common multiples of 1, …, n for n ≤ 17. */
export const LCM = range(0, 17).map((n) => range(1, n).reduce((l, k) => { let [a, b] = [l, k]; while (b) [a, b] = [b, a % b]; return (l / a) * k; }, 1));
const APERY = (() => { const b = [1, 5]; for (let n = 1; n < 24; n++) b.push(((34 * n ** 3 + 51 * n * n + 27 * n + 5) * b[n] - n ** 3 * b[n - 1]) / (n + 1) ** 3); return b; })();
/** A common denominator q and the distance of q·ζ(3) from a whole number that approximates it: k = 'a' for Apéry's fractions, 'p' for the plain sums. @param {string} k @param {number} n @returns {[number, number]} */
export const distance = (k, n) => { const c = LCM[n] ** 3; return k === 'p' ? [c, c * (1.2020569031595942 - partial(3, n))] : [2 * c * APERY[n], 2 * c * APERY[n] * range(n + 1, 23).reduceRight((t, j) => t + 6 / (j ** 3 * APERY[j] * APERY[j - 1]), 0)]; };
/** The gamma function on the real line, Infinity at its poles. @param {number} x @returns {number} */
export const gamma = (x) => { if (x <= 0 && Number.isInteger(x)) return Infinity; if (x < 8) return gamma(x + 1) / x; return Math.sqrt((2 * Math.PI) / x) * (x / Math.E) ** x * Math.exp(1 / (12 * x) - 1 / (360 * x ** 3) + 1 / (1260 * x ** 5)); };
/** The factor in front of ζ(s). @param {number} s */
export const factor = (s) => Math.PI ** (-s / 2) * gamma(s / 2);
/** The completed zeta function, s ≠ 0, 1. @param {number} s @returns {number} */
export const xi = (s) => (s < 0.5 ? xi(1 - s) : factor(s) * zeta(s));
/** The sums of 1/(mᵃnᵇ) with m, n ≤ N: above the diagonal (m > n), on it, below it. @param {number} a @param {number} b @param {number} N */
export const pieces = (a, b, N) => { const t = [0, 0, 0]; for (const m of range(1, N)) for (const n of range(1, N)) t[m > n ? 0 : m === n ? 1 : 2] += m ** -a * n ** -b; return t; };
/** The logarithm of |k + e^(iθ)| if it is positive, and 0 otherwise. @param {number} k @param {number} t */
export const height = (k, t) => Math.max(0, Math.log(Math.max(1e-300, k * k + 1 + 2 * k * Math.cos(t))) / 2);
/** The Mahler measure of k + x + y: the mean of this height. @param {number} k */
export const mahler = (k) => range(0, 3999).reduce((s, i) => s + height(k, ((i + 0.5) * Math.PI) / 4000), 0) / 4000;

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
/** A number, with a power of ten if it is very large or very small. @param {number} x */
const sci = (x) => { if (x >= 0.001 && x < 1e6) return x < 10 ? dec(x, 4) : big(Math.round(x)); const e = Math.floor(Math.log10(x)); return `${dec(x / 10 ** e, 1)} · 10${sup(e)}`; };
/** The graph of f from a to b, cut off outside of the heights lo and hi. @param {any} P @param {(x: number) => number} f @param {(x: number, y: number) => Pt} at @param {number} a @param {number} b @param {number} lo @param {number} hi @param {any} style */
const graph = (P, f, at, a, b, lo, hi, style) => { let L = /** @type {Pt[]} */ ([]); const end = () => { if (L.length > 1) P.path(L, style); L = []; }; for (const i of range(0, 320)) { const x = a + ((b - a) * i) / 320, p = at(x, f(x)); if (p[1] >= lo && p[1] <= hi) L.push(p); else end(); } end(); };
export const FIGURES = {
  // How much of the sum does the product contain?
  product: {
    height: 300, last: 250,
    desc: 'A wave and the graph of a finite product with the same zeros near 0.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zv-n', 3, () => change()); const change = () => { goals.update(); draw(); }, N = () => S.v, T = () => partial(2, N()), LIM = Math.PI ** 2 / 6;
      function draw() {
        S.show(String(N())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([26 * x, -34 + 128 * y]), f = (/** @type {number} */ x) => (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1); P.path([[-138, -34], [138, -34]], { stroke: paint('line') }); P.path(range(-130, 130).map((i) => at(i / 25, f(i / 25))), { stroke: paint('yellow'), 'stroke-width': 2 }); graph(P, (x) => product(x, N()), at, -5.2, 5.2, -98, 120, { stroke: paint('blue'), 'stroke-width': 2.4 });
        for (const k of range(1, Math.min(5, N()))) for (const s of [1, -1]) P.dot(at(s * k, 0), 4.5, paint('blue')); for (const k of [-4, -2, 0, 2, 4]) P.text([26 * k, -116], neg(k), { ...SMALL }, 0, 4);
        const l = lines(fig, 312); l(48, `zeros of the product: ${2 * N()}`, bold('blue')); l(84, `sum: ${dec(T(), 4)}`, BOLD); l(108, `π²/6: ${dec(LIM, 4)}`, bold('yellow')); l(144, `difference: ${dec(LIM - T(), 4)}`, BOLD);
      }
      const start = () => { S.v = 3; };
      const goals = fig.goals({
        state: () => [N()],
        targets: [
          { goal: 'Find the smallest $N$ for which the sum differs from $\\frac{\\pi^2}6$ by less than $0.1$.', setup: start, check: () => (LIM - T() >= 0.1 ? `the difference is $${(LIM - T()).toFixed(3)}$.` : N() === 10 || 'a smaller $N$ is enough.'), why: '$N=10$. The difference is about $\\frac1N$. So $100$ terms give only two correct digits. This is why nobody could guess the value.' },
          { goal: 'Find a product with exactly eight zeros.', setup: start, check: () => (N() === 4 || `it has $${2 * N()}$ zeros.`), why: '$N=4$: the zeros are $\\pm1,\\pm2,\\pm3,\\pm4$. The coefficient of $x^2$ is $-(1+\\frac14+\\frac19+\\frac1{16})$.' },
          { goal: 'Find an $N$ for which the sum is larger than $\\frac{\\pi^2}6$.', setup: start, impossible: true, check: () => 'the sum is smaller.', why: 'All terms are positive. So each finite sum is smaller than the value of the infinite sum.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which numbers belong to the powers of π?
  even: {
    height: 300, last: 250,
    desc: 'Points for the partial sums, divided by the value of the full sum.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zv-s', 3, () => change()), T = slider(fig, 'zv-t', 4, () => change()); const change = () => { goals.update(); draw(); }, s = () => S.v, N = () => T.v, q = () => Math.PI ** s() / partial(s(), N()), lim = () => Math.PI ** s() / zeta(s());
      function draw() {
        S.show(String(s())); T.show(String(N())); fig.clear(); frame(P, 142, 126); const z = zeta(s()), at = (/** @type {number} */ n, /** @type {number} */ v) => /** @type {Pt} */ ([-122 + 8.2 * n, -84 + 440 * (v - 0.6)]); P.path([[-132, -84], [132, -84]], { stroke: paint('mute'), 'stroke-width': 1.3 }); P.path([[-132, 92], [132, 92]], { stroke: paint('yellow'), 'stroke-width': 2 }); for (const n of range(1, 30)) P.dot(at(n, partial(s(), n) / z), n === N() ? 6.5 : 3, paint(n === N() ? 'blue' : n < N() ? 'blue' : 'mute')); for (const n of [1, 10, 20, 30]) P.text([at(n, 0)[0], -102], String(n), { ...SMALL }, 0, 4); P.text([-126, 107], 'full sum', { ...SMALL, ...mid('yellow'), 'text-anchor': 'start' }, 0, 4);
        const l = lines(fig, 312), p = `π${sup(s())}`, w = Math.round(lim()), whole = Math.abs(lim() - w) < 1e-6 * w; l(48, `sum: ${dec(partial(s(), N()), 5)}`, bold('blue')); l(84, `${p} : sum = ${dec(q(), 2)}`, BOLD); l(120, `${p} : full sum = ${whole ? w : `${dec(lim(), 2)}…`}`, bold(whole ? 'green' : 'yellow'));
      }
      const start = () => { S.v = 3; T.v = 4; };
      const goals = fig.goals({
        state: () => [s(), N()],
        targets: [
          { goal: 'Find $s$ for which $\\pi^s$ divided by the full sum is $945$.', setup: start, check: () => (s() === 6 || `it is about $${lim().toFixed(1)}$.`), why: '$s=6$, so $\\zeta(6)=\\frac{\\pi^6}{945}$.' },
          { goal: 'Take $s=2$ and find the smallest $N$ for which $\\pi^2$ divided by the sum is less than $6.5$.', setup: start, check: () => (s() !== 2 ? 'take $s=2$.' : q() >= 6.5 ? `it is $${q().toFixed(2)}$.` : N() === 8 || 'a smaller $N$ is enough.'), why: '$N=8$. From here on the nearest whole number is $6$.' },
          { goal: 'Take $s=2$ and find an $N$ for which $\\pi^2$ divided by the sum is less than $6$.', setup: start, impossible: true, check: () => (s() !== 2 ? 'take $s=2$.' : 'the quotient is larger than $6$.'), why: 'The sum is always smaller than $\\frac{\\pi^2}6$. So the quotient is always larger than $6$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which fractions prove that ζ(3) is irrational?
  odd: {
    height: 300, last: 250,
    desc: 'Two rows of points on a logarithmic scale: one goes up, the other goes down.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zv-i', 1, () => change()); let k = 'p'; const change = () => { goals.update(); draw(); }, n = () => S.v, D = () => distance(k, n()), showK = fig.choice('zv-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(n())); showK(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ i, /** @type {number} */ v) => /** @type {Pt} */ ([-122 + 15.2 * i, -26 + 8.4 * Math.log10(v)]); P.path([[-138, -26], [138, -26]], { stroke: paint('yellow'), 'stroke-width': 2 }); P.text([134, -14], '1', { ...SMALL, ...mid('yellow') }, 0, 4); for (const h of ['p', 'a']) for (const i of range(1, 16)) P.dot(at(i, distance(h, i)[1]), h === k && i === n() ? 7 : 3.4, paint(h !== k ? 'mute' : h === 'a' ? 'green' : 'pink')); for (const i of [1, 5, 10, 15]) P.text([at(i, 1)[0], -118], String(i), { ...SMALL }, 0, 4);
        const l = lines(fig, 312), [q, d] = D(); l(48, k === 'a' ? "Apéry's fraction" : 'the sum of n terms', bold(k === 'a' ? 'green' : 'pink')); l(84, `q = ${sci(q)}`, BOLD); l(108, `distance: ${sci(d)}`, bold(k === 'a' ? 'green' : 'pink')); l(144, d < 1 ? 'smaller than 1' : 'not smaller than 1', bold(d < 1 ? 'green' : 'pink'));
      }
      const start = () => { S.v = 1; k = 'p'; };
      const goals = fig.goals({
        state: () => [n(), k.charCodeAt(0)],
        targets: [
          { goal: 'Take Apéry’s fractions and find the smallest $n$ for which the distance is less than $\\frac1{1000}$.', setup: start, check: () => (k !== 'a' ? 'take the fractions of Apéry.' : D()[1] >= 0.001 ? 'the distance is larger.' : n() === 4 || 'a smaller $n$ is enough.'), why: '$n=4$. So if $\\zeta(3)$ were a fraction, its denominator would be larger than $1000$. For larger $n$ this excludes all denominators, one after another.' },
          { goal: 'Take the plain sums and find the largest $n$ for which the distance is less than $1$.', setup: start, check: () => (k !== 'p' ? 'take the plain sums.' : D()[1] >= 1 ? 'the distance is not smaller than $1$.' : n() === 2 || 'a larger $n$ is possible.'), why: '$n=2$. The sums come closer to $\\zeta(3)$, but their denominators grow much faster.' },
          { goal: 'Take the plain sums and find a distance less than $\\frac1{10}$.', setup: start, impossible: true, check: () => (k !== 'p' ? 'take the plain sums.' : D()[1] < 1000 ? `the distance is $${D()[1].toFixed(2)}$.` : 'the distance is larger than $1000$.'), why: 'The distance is $0.2$ for $n=1$, and later it is always larger than $1000$. The plain sums prove nothing about $\\zeta(3)$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which operation gives a value?
  three: {
    height: 300, last: 250,
    desc: 'The graph of zeta on the real line. The part that the chosen operation reaches is blue.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zv-x', 12, () => change()); let k = 'sum'; const change = () => { goals.update(); draw(); }, s = () => (S.v - 8) / 2, from = () => ({ sum: 1, alt: 0, has: -9 })[k] ?? 0, ok = () => s() !== 1 && s() > from(), showK = fig.choice('zv-o', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(neg(s())); showK(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([30 * x, 38 * (y - 0.2)]), on = { stroke: paint('blue'), 'stroke-width': 2.8 }, off = { stroke: paint('mute'), 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }; P.path([at(-4.6, 0), at(4.6, 0)], { stroke: paint('line') }); P.path([at(0, -3), at(0, 3.4)], { stroke: paint('line') }); P.path([at(1, -3), at(1, 3.4)], { stroke: paint('pink'), 'stroke-width': 1.3, 'stroke-dasharray': '3 5' });
        graph(P, zeta, at, 1.02, 4.5, -120, 120, on); graph(P, zeta, at, 0.02, 0.98, -120, 120, k === 'sum' ? off : on); graph(P, zeta, at, -4.5, 0, -120, 120, k === 'has' ? on : off); for (const x of [-4, -2, 2, 4]) P.text([30 * x, -26], neg(x), { ...SMALL }, 0, 4); if (ok()) P.dot(at(s(), zeta(s())), 6.5, paint('yellow')); else ring(P, at(s(), s() === 1 ? 0 : zeta(s())), 6, { fill: 'var(--inset)', stroke: paint('pink'), 'stroke-width': 2.2 });
        const l = lines(fig, 312); l(48, { sum: 'ordinary sum', alt: 'alternating sum, divided', has: 'sum of differences, divided' }[k] ?? '', BOLD); l(84, ok() ? 'it converges' : s() === 1 && k !== 'sum' ? 'we would divide by 0' : 'it diverges', bold(ok() ? 'green' : 'pink')); l(120, ok() ? `ζ(${neg(s())}) = ${dec(zeta(s()), 4)}` : `no value for s = ${neg(s())}`, bold(ok() ? 'yellow' : 'pink'));
      }
      const start = () => { S.v = 12; k = 'sum'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Find $s$ and an operation that gives a value where the ordinary sum diverges, but the sum of differences is not needed.', setup: start, check: () => (k !== 'alt' ? 'take another operation.' : !ok() ? 'this sum diverges too.' : s() < 1 || 'here the ordinary sum converges.'), why: 'The alternating sum converges for $s=\\frac12$. It gives $\\zeta(\\frac12)\\approx-1.46$. This value is negative, although all terms of the ordinary sum are positive.' },
          { goal: 'Find an $s$ with $\\zeta(s)=0$.', setup: start, check: () => (!ok() ? 'there is no value here.' : Math.abs(zeta(s())) < 1e-6 || `the value is $${zeta(s()).toFixed(3)}$.`), why: 'With the sum of differences we find $\\zeta(-2)=\\zeta(-4)=0$. All negative even numbers are zeros, as we will see below.' },
          { goal: 'Find an operation that gives a value for $s=1$.', setup: start, impossible: true, check: () => (s() === 1 ? 'this operation gives no value.' : 'take $s=1$.'), why: 'Near $s=1$ the function grows beyond all bounds. So no operation that agrees with $\\zeta$ near $1$ can give a value there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do s and 1 − s have in common?
  mirror: {
    height: 300, last: 250,
    desc: 'The graph of the completed function with two points that are mirror images.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zv-m', 14, () => change()); const change = () => { goals.update(); draw(); }, s = () => -4 + S.v / 2, pole = () => s() === 0 || s() === 1;
      function draw() {
        S.show(neg(s())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([26 * (x - 0.5), 24 * (y + 0.6)]), st = { stroke: paint('green'), 'stroke-width': 2.4 }; P.path([at(-4.8, 0), at(5.8, 0)], { stroke: paint('line') }); P.path([[0, -122], [0, 122]], { stroke: paint('mute'), 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }); graph(P, xi, at, -4.7, -0.02, -120, 120, st); graph(P, xi, at, 0.02, 0.98, -120, 120, st); graph(P, xi, at, 1.02, 5.7, -120, 120, st); for (const x of [-4, -2, 0, 1, 3, 5]) P.text([at(x, 0)[0] + (x === 0 ? -8 : x === 1 ? 8 : 0), -4], neg(x), { ...SMALL }, 0, 4);
        if (!pole()) { P.dot(at(1 - s(), xi(s())), 6, paint('pink')); P.dot(at(s(), xi(s())), 6, paint('yellow')); } const l = lines(fig, 312), T = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ c) => { const z = x === 1 ? 'pole' : dec(zeta(x), 4), f = factor(x); l(y, `ζ(${neg(x)}) = ${z}`, bold(c)); l(y + 21, `factor: ${f === Infinity ? 'pole' : dec(f, 4)}`, { ...START, ...mid(c) }); }; T(s(), 48, 'yellow'); T(1 - s(), 104, 'pink'); l(162, pole() ? 'the product has a pole' : `both products: ${dec(xi(s()), 4)}`, bold('green'));
      }
      const start = () => { S.v = 14; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find an $s\\ne2$ for which $\\xi(s)=\\xi(2)$.', setup: start, check: () => (s() === 2 ? 'this is $s=2$ itself.' : s() === -1 || 'the product has another value.'), why: '$s=-1$. So $\\zeta(2)=\\frac{\\pi^2}6$ and $\\zeta(-1)=-\\frac1{12}$ contain the same information.' },
          { goal: 'Find the $s$ that is its own mirror image.', setup: start, check: () => (s() === 0.5 || `the mirror image is $${1 - s()}$.`), why: '$s=\\frac12$. In the complex plane the point $\\frac12+it$ goes to $\\frac12-it$. So the line of all these points is its own image.' },
          { goal: 'Find a real $s$ with $\\xi(s)=0$.', setup: start, impossible: true, check: () => (pole() ? 'here the product has a pole.' : `the product is $${xi(s()).toFixed(3)}$.`), why: 'For $s\\gt1$ all factors are positive, and by symmetry the same is true for $s\\lt0$. Between $0$ and $1$ the product is negative. All zeros of $\\xi$ are complex numbers that are not real.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How can we multiply two sums?
  stuffle: {
    height: 300, last: 250,
    desc: 'A square of points. The part above the diagonal, the diagonal and the part below can be switched off.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'zv-a', 3, () => change()), B = slider(fig, 'zv-b', 2, () => change()), S = slider(fig, 'zv-c', 4, () => change()); let on = new Set('udl'), note = ''; const change = () => { goals.update(); draw(); }, a = () => A.v, b = () => B.v, N = () => S.v, T = () => pieces(a(), b(), N()), K = ['u', 'd', 'l'], C = ['blue', 'yellow', 'green']; fig.press('zv-p', (/** @type {string} */ v) => { note = ''; if (!on.has(v)) on.add(v); else if (on.size > 1) on.delete(v); else note = 'one part must stay'; change(); });
      function draw() {
        A.show(String(a())); B.show(String(b())); S.show(String(N())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ n, /** @type {number} */ m) => /** @type {Pt} */ ([-108 + 18.5 * n, -108 + 17.5 * m]); for (const m of range(1, 12)) for (const n of range(1, 12)) { const i = m > n ? 0 : m === n ? 1 : 2, x = m <= N() && n <= N() && on.has(K[i]); P.dot(at(n, m), x ? 2.2 + 5.6 * (m ** -a() * n ** -b()) ** 0.25 : 1.3, paint(x ? C[i] : 'mute')); } for (const k of [1, 6, 12]) { P.text([at(k, 1)[0], -110], String(k), { ...SMALL }, 0, 4); P.text([-112, at(1, k)[1]], String(k), { ...SMALL }, 0, 4); }
        const l = lines(fig, 312), t = T(); ['above the diagonal', 'on the diagonal', 'below the diagonal'].forEach((s, i) => l(48 + 24 * i, `${s}: ${dec(t[i], 4)}`, on.has(K[i]) ? bold(C[i]) : bold('mute'))); l(132, `parts that are on: ${dec(K.reduce((x, k, i) => x + (on.has(k) ? t[i] : 0), 0), 4)}`, BOLD); if (note) l(162, note, bold('mute'));
      }
      const start = () => { A.v = 3; B.v = 2; S.v = 4; on = new Set('udl'); note = ''; };
      const goals = fig.goals({
        state: () => [a(), b(), N(), ...K.map((k) => +on.has(k)), note.length],
        targets: [
          { goal: 'Find $a$, $b$ and $N$ for which the two triangles together are larger than the diagonal.', setup: start, check: () => (T()[0] + T()[2] > T()[1] || 'the diagonal is larger.'), why: '$a=b=2$ and $N\\ge6$. In the limit $2\\,\\zeta(2,2)=\\zeta(2)^2-\\zeta(4)\\approx1.62$.' },
          { goal: 'Show only the part that becomes $\\zeta(6)$ if $N$ goes to infinity.', setup: start, check: () => (on.size !== 1 || !on.has('d') ? 'another part is on.' : a() + b() === 6 || `this part becomes $\\zeta(${a() + b()})$.`), why: 'On the diagonal $m=n$, so the terms are $\\frac1{n^{a+b}}$. We need $a+b=6$.' },
          { goal: 'Find $a\\ne b$ for which both triangles have the same sum.', setup: start, impossible: true, check: () => (a() === b() ? 'here $a=b$.' : 'the sums are different.'), why: 'Compare the points $(m,n)$ and $(n,m)$. If the exponents are different, the term is always larger if the smaller number has the larger exponent.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What is the mean height?
  jensen: {
    height: 300, last: 250,
    desc: 'The graph of a height over the circle. The area below it is filled, and a line shows its mean.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zv-q', 4, () => change()); const change = () => { goals.update(); draw(); }, k = () => S.v / 4, m = () => mahler(k()), lg = () => Math.log(k());
      function draw() {
        S.show(neg(k())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ t, /** @type {number} */ v) => /** @type {Pt} */ ([39 * t, -86 + 130 * v]), G = range(-120, 120).map((i) => { const t = (i * Math.PI) / 120; return at(t, height(k(), t)); }); P.path([at(-Math.PI, 0), ...G, at(Math.PI, 0)], { close: 1, fill: wash('blue', 28), stroke: 'none' }); P.path([at(-Math.PI, 0), at(Math.PI, 0)], { stroke: paint('mute'), 'stroke-width': 1.3 }); P.path(G, { stroke: paint('blue'), 'stroke-width': 2.4 }); P.path([at(-Math.PI, m()), at(Math.PI, m())], { stroke: paint('yellow'), 'stroke-width': 2 }); [['−π', -Math.PI], ['0', 0], ['π', Math.PI]].forEach(([s, t]) => P.text([at(+t, 0)[0], -104], String(s), { ...SMALL }, 0, 4));
        const l = lines(fig, 312); l(48, `mean: ${dec(m(), 4)}`, bold('yellow')); l(84, k() ? `log k = ${dec(lg(), 4)}` : 'log 0 is not defined', BOLD); l(120, k() >= 2 ? 'both are equal' : k() ? 'the mean is larger' : '', bold(k() >= 2 ? 'green' : 'mute'));
      }
      const start = () => { S.v = 4; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find the smallest $k$ on the slider for which the mean is exactly $\\log k$.', setup: start, check: () => (k() < 2 ? 'the mean is larger than $\\log k$.' : k() === 2 || 'a smaller $k$ is possible.'), why: '$k=2$. For $k\\ge2$ we have $|k+x|\\ge1$ on the whole circle, and Jensen’s formula gives $\\log k$.' },
          { goal: 'Find a $k\\gt1$ for which the mean is larger than $\\log k$.', setup: start, check: () => (k() <= 1 ? 'take a larger $k$.' : k() < 2 || 'here they are equal.'), why: 'For $1\\lt k\\lt2$ the number $|k+x|$ is smaller than $1$ on a part of the circle. There the height is $0$ and not negative. This makes the mean larger.' },
          { goal: 'Find a $k$ for which the mean is negative.', setup: start, impossible: true, check: () => 'the mean is not negative.', why: 'The height is never negative. For every polynomial with whole coefficients that is not $0$ the Mahler measure is at least $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
