// ABOUTME: The figures of the large deviations page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/rare-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const mute = { ...START, fill: 'var(--mute)' }, small = { fill: 'var(--mute)', 'font-size': 13 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
const pen = (/** @type {string} */ c, w = 3, dash = '') => ({ stroke: paint(c), 'stroke-width': w, ...(dash ? { 'stroke-dasharray': dash } : {}) });
/** The marks of the x axis below a chart. @param {any} K @param {number[]} xs @param {number} y */
const under = (K, xs, y) => xs.forEach((x) => K.text([x, y], num(x), small, 0, 17));
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6;
const span = (/** @type {number} */ a, /** @type {number} */ b, n = 160) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/**
 * A point that the reader moves in the coordinates of a chart: `move` gets the place, rounded to the steps and kept in the box.
 * @param {any} C @param {{ xs: Pt, ys: Pt, w: number, h: number }} box of the chart @param {string} key @param {string} label @param {Pt} z
 * @param {{ sx?: number, sy?: number, x?: Pt, y?: Pt, color?: string, say: (z: Pt) => string }} o x and y: the range; leave one out to keep that coordinate @param {(z: Pt) => void} move
 */
function handle(C, { xs, ys, w, h }, key, label, z, { sx = 1, sy = 1, x, y, color = 'var(--yellow)', say }, move) {
  const fit = (/** @type {number} */ v, /** @type {Pt | undefined} */ r, /** @type {number} */ s, /** @type {number} */ old) => (r ? Math.max(r[0], Math.min(r[1], Math.round(v / s) * s)) + 0 : old);
  const to = (/** @type {Pt} */ v) => /** @type {Pt} */ ([fit(v[0], x, sx, z[0]), fit(v[1], y, sy, z[1])]);
  const back = (/** @type {Pt} */ p) => /** @type {Pt} */ ([xs[0] + (p[0] / w + 0.5) * (xs[1] - xs[0]), ys[0] + (p[1] / h + 0.5) * (ys[1] - ys[0])]);
  const set = (/** @type {Pt} */ v) => { const u = to(v); if (!near(u[0], z[0]) || !near(u[1], z[1])) move(u); };
  C.plane.drag(key, label, C.at(z), { step: 0.01, color, ok: () => true, say: () => say(z), by: (/** @type {Pt} */ d) => C.at(to([z[0] + sx * d[0], z[1] + sy * d[1]])) }, (/** @type {Pt} */ p) => set(back(p)));
}
/** A slider with its value beside it. @param {any} fig @param {string} id @param {number} start @param {(n: number) => string} say @param {() => void} change */
function slider(fig, id, start, say, change) {
  const s = fig.control(id, start), out = fig.control(`${id}-v`);
  s.addEventListener('input', change);
  return { get: () => +s.value, set: (/** @type {number} */ v) => { s.value = String(v); }, show: () => { out.textContent = say(+s.value); } };
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const HALF = Math.log(2), xlnx = (/** @type {number} */ x) => (x > 0 ? x * Math.log(x) : 0);
/** Three distributions: mean, variance, logarithm of the mean of e^{θX}, and the rate function. The coin shows 0 or 1. */
export const LAWS = {
  normal: { name: 'the normal distribution', mean: 0, variance: 1, top: Infinity, log: (/** @type {number} */ t) => (t * t) / 2, rate: (/** @type {number} */ x) => (x * x) / 2 },
  coin: { name: 'a fair coin (0 or 1)', mean: 0.5, variance: 0.25, top: Infinity, log: (/** @type {number} */ t) => Math.log((1 + Math.exp(t)) / 2), rate: (/** @type {number} */ x) => (x < 0 || x > 1 ? Infinity : HALF + xlnx(x) + xlnx(1 - x)) },
  wait: { name: 'waiting times, density e^{−x}', mean: 1, variance: 1, top: 1, log: (/** @type {number} */ t) => (t < 1 ? -Math.log(1 - t) : Infinity), rate: (/** @type {number} */ x) => (x > 0 ? x - 1 - Math.log(x) : Infinity) },
};
/** The natural logarithm of the probability of k or more heads in n throws of a fair coin. @param {number} n @param {number} k */
export function logTail(n, k) { let c = -n * HALF; for (let i = 1; i <= k; i++) c += Math.log((n - i + 1) / i); let s = 1, t = 1; for (let i = k + 1; i <= n; i++) { t *= (n - i + 1) / i; s += t; } return c + Math.log(s); }
/** The relative entropy of a distribution on three numbers from the uniform one. @param {number[]} v */
export const entropy = (v) => Math.log(3) + v.reduce((s, x) => s + xlnx(x), 0);
/** The shares of the numbers 1, 2 and 3 for a point of the triangle, and the point for the shares. @param {Pt} z */
export const shares = (z) => { const c = (z[1] + 0.75) / Math.sqrt(3), b = (1 + z[0] - c) / 2; return [1 - b - c, b, c]; };
export const spot = (/** @type {number[]} */ v) => /** @type {Pt} */ ([v[1] - v[0], -0.75 + Math.sqrt(3) * v[2]]);
/** The logarithm of the largest eigenvalue for a coin that keeps its side with probability s. @param {number} s @param {number} t */
export const pressure = (s, t) => { const u = Math.exp(t), a = s * (1 + u); return Math.log((a + Math.sqrt(a * a - 4 * (2 * s - 1) * u)) / 2); };
/** Its rate function, by a search for the best θ. @param {number} s @param {number} x */
export function sticky(s, x) { if (x <= 0 || x >= 1) return -Math.log(s); let a = -40, b = 40; for (let i = 0; i < 100; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (p * x - pressure(s, p) < q * x - pressure(s, q)) a = p; else b = q; } return ((a + b) / 2) * x - pressure(s, (a + b) / 2) + 0; }
/** The cost ½∫φ'² of the path through the heights at equal times from 0 to 1. @param {number[]} h */
export const cost = (h) => h.slice(1).reduce((s, y, i) => s + (y - h[i]) ** 2, 0) * (h.length - 1) / 2;
/** The mean time until |X| = 1 for dX = −X dt + √ε dW from 0. @param {number} e */
export function exitTime(e) { const N = 4000, h = 1 / N; let inner = 0, sum = 0; for (let i = 0; i < N; i++) { const y = (i + 0.5) * h; inner += Math.exp(-(((i + 0.25) * h) ** 2) / e) * (h / 2); sum += Math.exp((y * y) / e) * inner * h; inner += Math.exp(-(((i + 0.75) * h) ** 2) / e) * (h / 2); } return (2 / e) * sum; }
/** Random numbers in [0, 1), always the same for one seed. @param {number} seed */
export function dice(seed) { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** One path of this process in steps of 0.02 up to the time 40 or until it leaves (−1, 1). @param {number} e @param {number} seed @returns {Pt[]} */
export function wander(e, seed) { const r = dice(seed), out = /** @type {Pt[]} */ ([[0, 0]]); let x = 0; for (let i = 1; i <= 2000 && Math.abs(x) < 1; i++) { x += -0.02 * x + Math.sqrt(0.02 * e) * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); if (Math.abs(x) >= 1) x = Math.sign(x); out.push([i * 0.02, x]); } return out; }
const ten = (/** @type {number} */ ln) => { const v = ln / Math.LN10; if (v > -3) return num(Math.exp(ln), 4); const k = Math.floor(v), m = 10 ** (v - k); return m >= 9.95 ? `1 · 10^{${k + 1}}`.replace('-', '−') : `${num(m, 1)} · 10^{${k}}`.replace('-', '−'); };

const D3 = { w: 250, h: 240 };
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // The tail of a coin on a scale of powers of 10.
  tail: {
    height: 300,
    desc: 'The probability that a fair coin shows at least a share x of heads in n throws, on a scale of powers of 10 (blue). It lies below the straight line e to the minus n I(x) (yellow), and runs almost parallel to it.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-42, 306], [-27.5, 1]); let x = 0.7; const change = () => { goals.update(); draw(); }, a = fig.choice('ta-x', () => x, (/** @type {string} */ v) => { x = +v; change(); }), s = slider(fig, 'ta-n', 4, (v) => `n = ${10 * v}`, change), n = () => 10 * s.get(), I = () => LAWS.coin.rate(x), L = (/** @type {number} */ m) => logTail(m, Math.round(x * m));
      function draw() {
        a(); s.show(); fig.clear(); C.frame([0, 100, 200, 300], [-25, -20, -15, -10, -5, 0]); under(C, [0, 100, 200, 300], -27.5); C.line([[0, 0], [300, (-300 * I()) / Math.LN10]], pen('yellow', 3)); C.line(Array.from({ length: 30 }, (_, i) => /** @type {Pt} */ ([10 * i + 10, L(10 * i + 10) / Math.LN10])), pen('blue', 3)); const m = n(); C.dot([m, (-m * I()) / Math.LN10], 5, paint('yellow')); C.dot([m, L(m) / Math.LN10], 5, paint('blue'));
        const l = lines(fig, 312), q = Math.exp(L(m) + m * I()); l(46, `${num(x * m)} or more heads in ${m} throws`, BOLD); l(86, `probability: ${ten(L(m))}`, bold('blue')); l(110, `e^{−nI}: ${ten(-m * I())}`, bold('yellow')); l(144, `quotient: ${num(q, 3)}`, START); l(168, `times √n: ${num(q * Math.sqrt(m), 3)}`, START); l(202, `−(ln P)/n: ${num(-L(m) / m, 4)}, I: ${num(I(), 4)}`, START); l(236, 'across: n, up: the power of 10', mute);
      }
      const setup = () => { x = 0.7; s.set(4); };
      const goals = fig.goals({
        state: () => [x, s.get()],
        targets: [
          { goal: 'For $x=0.7$, find the smallest $n$ with a probability below $10^{-6}$.', setup, check: () => (x !== 0.7 ? 'take $x=0.7$.' : L(n()) >= -6 * Math.LN10 ? 'the probability is still larger.' : n() === 10 || L(n() - 10) >= -6 * Math.LN10 || 'a smaller $n$ is enough.'), hint: 'The blue curve must be below the line of the power $-6$.', why: 'Each ten throws more multiply the probability by about $e^{-10\\,I(0.7)}\\approx0.44$.' },
          { goal: 'For $x=0.7$, bring $-\\frac1n\\ln P$ closer than $0.01$ to $I$.', setup, check: () => (x !== 0.7 ? 'take $x=0.7$.' : -L(n()) / n() - I() < 0.01 || `the difference is $${num(-L(n()) / n() - I(), 4)}$.`), hint: 'This happens only for many throws.', why: 'The quotient of the two curves falls only like $\\frac1{\\sqrt n}$. After the logarithm and the division by $n$ it disappears, but slowly.' },
          { goal: 'Bring the blue point above the yellow one.', setup, impossible: true, check: () => 'the blue point is below the yellow one.', why: 'The probability is at most $e^{-n\\,I(x)}$ for each $n$, not only in the limit. This is the first half of the proof below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The best exponent in the bound.
  touch: {
    height: 300,
    desc: 'The exponent θx − Λ(θ) as a function of θ. Each θ > 0 gives a bound for the probability, and the highest point of the curve gives the best one. Its height is the rate I(x).',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.5, 3.1]), ys: /** @type {Pt} */ ([-0.6, 0.6]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), X = /** @type {Record<string, number>} */ ({ normal: 1, coin: 0.8, wait: 2 }); let k = 'coin', t = 0.5; const change = () => { goals.update(); draw(); }, a = fig.choice('to-k', () => k, (/** @type {string} */ v) => { k = v; t = Math.min(t, end()); change(); }), law = () => /** @type {any} */ (LAWS)[k], end = () => (k === 'wait' ? 0.75 : k === 'normal' ? 2.35 : 3), G = (/** @type {number} */ u) => u * X[k] - law().log(u);
      function draw() {
        a(); fig.clear(); C.frame([0, 1, 2, 3], [-0.4, -0.2, 0, 0.2, 0.4]); under(C, [0, 1, 2, 3], -0.6); const z = span(-0.05, 3.1, 300).filter((u) => G(u) > -0.6).map((u) => /** @type {Pt} */ ([u, G(u)])); C.line(z, pen('blue', 3)); C.line([[t, 0], [t, G(t)]], pen('mute', 1.5, '4 4'));
        handle(C, D, 't', 'the number θ', [t, G(t)], { sx: 0.05, x: [0, end()], say: () => `θ = ${num(t)}` }, (p) => { t = +p[0].toFixed(2); change(); });
        const l = lines(fig, 312), g = G(t); l(46, law().name, BOLD); l(70, `mean ${num(law().mean)}, x = ${X[k]}`, START); l(110, `θ = ${num(t)}`, bold('yellow')); l(134, `exponent θx − Λ(θ) = ${num(g, 4)}`, bold('yellow')); l(168, 'bound for n = 100:', START); l(190, g > 1e-9 ? ten(-100 * g) : 'none (it is 1 or more)', BOLD); l(236, 'across: θ', mute);
      }
      const setup = () => { k = 'coin'; t = 0.5; };
      const goals = fig.goals({
        state: () => [k, t],
        targets: [
          { goal: 'For the coin, find a $\\theta$ whose exponent is at least $0.192$.', setup, check: () => (k !== 'coin' ? 'take the coin.' : G(t) >= 0.192 || `the exponent is $${num(G(t), 4)}$.`), hint: 'Where is the curve highest?', why: 'The best place is $\\theta=\\ln\\frac{0.8}{0.2}\\approx1.386$. There the slope of $\\Lambda$ is $0.8$.' },
          { goal: 'For the waiting times, find the best $\\theta$.', setup, check: () => (k !== 'wait' ? 'take the waiting times.' : near(t, 0.5) || `the exponent is $${num(G(t), 4)}$, and more is possible.`), hint: 'We have $\\Lambda(\\theta)=-\\ln(1-\\theta)$. When is its slope $2$?', why: '$\\frac1{1-\\theta}=2$ gives $\\theta=\\frac12$. The rate is $1-\\ln2\\approx0.307$.' },
          { goal: 'For the coin, find a $\\theta$ whose exponent is $0.2$ or more.', setup, impossible: true, check: () => (k !== 'coin' ? 'take the coin.' : `the exponent is $${num(G(t), 4)}$.`), why: 'The largest exponent is $I(0.8)\\approx0.1927$. Cramér\'s theorem says that this is no weakness of the method: the probability really does not fall faster.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three rate functions and their parabolas.
  shapes: {
    height: 300,
    desc: 'The rate function I (yellow) of a distribution and the parabola (x − μ)²/(2σ²) (dashed). Both are 0 at the mean and have the same bend there. Farther away they can be very different.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-2.75, 5.15]), ys: /** @type {Pt} */ ([-0.12, 3.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 'normal', x = 1; const law = () => /** @type {any} */ (LAWS)[k], change = () => { goals.update(); draw(); }, R = () => law().rate(x), P = (/** @type {number} */ y) => (y - law().mean) ** 2 / (2 * law().variance), a = fig.choice('ha-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        a(); fig.clear(); C.frame([-2, -1, 0, 1, 2, 3, 4, 5], [0, 1, 2, 3]); under(C, [-2, -1, 0, 1, 2, 3, 4, 5], -0.12); const cut = (/** @type {(y: number) => number} */ f, /** @type {any} */ s) => C.line(span(-2.4, 5.1, 1500).filter((y) => f(y) <= 3.05).map((y) => /** @type {Pt} */ ([y, f(y)])), s); cut(P, pen('mute', 2, '5 4')); cut(law().rate, pen('yellow', 3));
        handle(C, D, 'x', 'the value x', [x, 0], { sx: 0.1, x: [-2, 5], color: 'var(--green)', say: () => `x = ${num(x)}` }, (p) => { x = +p[0].toFixed(1) + 0; change(); }); if (R() <= 3.05) { C.line([[x, 0], [x, R()]], pen('green', 1.5, '4 4')); C.dot([x, R()], 5, paint('yellow')); }
        const l = lines(fig, 312), r = R(); l(46, law().name, BOLD); l(70, `mean μ = ${num(law().mean)}, σ^{2} = ${num(law().variance)}`, START); l(110, `x = ${num(x)}`, bold('green')); l(134, `rate I(x): ${r === Infinity ? '∞' : num(r, 3)}`, bold('yellow')); l(158, `(x − μ)^{2}/(2σ^{2}): ${num(P(x), 3)}`, START); if (r === Infinity) l(192, 'the mean of the data is never x', START); if (k === 'normal') l(192, 'both curves are the same here', START); l(236, 'dashed: the parabola', mute);
      }
      const setup = () => { k = 'normal'; x = 1; };
      const goals = fig.goals({
        state: () => [k, x],
        targets: [
          { goal: 'Find a distribution and an $x$ whose rate is finite and more than twice the value of the parabola.', setup, check: () => (R() === Infinity ? 'the rate is infinite here.' : R() > 2 * P(x) && P(x) > 0) || `the rate is $${num(R(), 3)}$, and the parabola has $${num(P(x), 3)}$.`, hint: 'Waiting times cannot be negative. What does a very small mean cost?', why: 'For waiting times the rate goes to $\\infty$ near $x=0$. A mean near $0$ needs many very short times at once.' },
          { goal: 'Find a distribution and an $x$ whose rate is less than half of the value of the parabola.', setup, check: () => R() < 0.5 * P(x) || `the rate is $${num(R(), 3)}$, and the parabola has $${num(P(x), 3)}$.`, hint: 'Take the same distribution, and look on the other side.', why: 'Large waiting times are much more probable than large values of a normal variable. So for large $x$ the parabola promises too much.' },
          { goal: 'Find an $x$ other than the mean with the rate $0$.', setup, impossible: true, check: () => (near(x, law().mean) ? 'this is the mean.' : `the rate is $${R() === Infinity ? '\\infty' : num(R(), 4)}$.`), why: 'A rate of $0$ would mean that the probability does not fall exponentially. For these distributions this happens only at the mean.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Distributions on three numbers.
  triangle: {
    height: 300,
    desc: 'Each point of the triangle is a distribution on the numbers 1, 2 and 3. The centre is the fair one. The yellow curve joins the distributions with the same relative entropy as the chosen one. The green part holds those with a mean of 2.5 or more.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-1.25, 1.25]), ys: /** @type {Pt} */ ([-1.05, 1.35]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), V = [spot([1, 0, 0]), spot([0, 1, 0]), spot([0, 0, 1])]; let z = /** @type {Pt} */ ([0.35, -0.4]); const change = () => { goals.update(); draw(); }, S = () => shares(z).map((x) => Math.max(0, x)), H = () => entropy(S()), mean = () => S()[0] + 2 * S()[1] + 3 * S()[2];
      function draw() {
        fig.clear(); C.frame([], []); C.plane.path(V.map(C.at), { close: 1, fill: 'none', ...pen('mute', 2) }); C.plane.path([spot([0.25, 0, 0.75]), spot([0, 0.5, 0.5]), V[2]].map(C.at), { close: 1, fill: wash('green', 25), ...pen('green', 2) });
        const h = H(), O = spot([1 / 3, 1 / 3, 1 / 3]); /** @type {Pt[]} */ let run = []; const flush = () => { if (run.length > 1) C.line(run, pen('yellow', 2.5)); run = []; }; for (let i = 0; i <= 240; i++) { const c = Math.cos((i * Math.PI) / 120), s = Math.sin((i * Math.PI) / 120), at = (/** @type {number} */ r) => /** @type {Pt} */ ([O[0] + r * c, O[1] + r * s]); let a = 0, b = 2; for (let j = 0; j < 40; j++) { const m = (a + b) / 2, v = shares(at(m)); if (Math.min(...v) >= 0 && entropy(v) <= h) a = m; else b = m; } if (Math.min(...shares(at(a))) > 1e-6) run.push(at(a)); else flush(); } flush();
        C.dot(O, 5, paint('blue')); V.forEach((v, i) => C.text(v, String(i + 1), THICK, [-16, 16, 0][i], i < 2 ? 20 : -17)); handle(C, D, 'v', 'the distribution ν', z, { sx: 0.025, sy: 0.025, x: [-1, 1], y: [-0.75, 0.975], say: () => S().map((x) => num(x, 2)).join(', ') }, (p) => { if (Math.min(...shares(p)) > -1e-9) { z = p; change(); } });
        const l = lines(fig, 312), v = S(); l(46, 'shares of the numbers 1, 2, 3:', START); l(70, v.map((x) => num(x, 3)).join(', '), bold('yellow')); l(104, `mean: ${num(mean(), 3)}`, bold('green')); l(138, `relative entropy H = ${num(h, 4)}`, bold('yellow')); l(172, 'e^{−100H}, for 100 throws:', START); l(194, ten(-100 * h), BOLD); l(236, 'blue: the fair distribution μ', mute);
      }
      const setup = () => { z = [0.35, -0.4]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a distribution with a mean of $2.5$ or more and with $H\\le0.21$.', setup, check: () => (mean() < 2.5 - 1e-9 ? `the mean is $${num(mean(), 3)}$.` : H() <= 0.21 || `now $H=${num(H(), 4)}$.`), hint: 'Let the yellow curve grow from the centre until it touches the green part.', why: 'The best point has the shares $0.116$, $0.268$ and $0.616$, with $H\\approx0.197$. If many throws have a mean of $2.5$ or more, they almost always look like this.' },
          { goal: 'Now find the distribution with the smallest $H$ for which the number $3$ never comes.', setup, check: () => (S()[2] > 1e-9 ? 'the number $3$ still has a positive share.' : H() < 0.406 || `now $H=${num(H(), 4)}$.`), hint: 'Move along the side from $1$ to $2$.', why: 'It has the shares $\\frac12$, $\\frac12$ and $0$, with $H=\\ln\\frac32$. This is right: the probability of $n$ throws without a $3$ is $\\bigl(\\frac23\\bigr)^n=e^{-n\\ln\\frac32}$.' },
          { goal: 'Find a distribution with a mean of $2.5$ or more and with $H\\lt0.19$.', setup, impossible: true, check: () => (mean() < 2.5 - 1e-9 ? `the mean is $${num(mean(), 3)}$.` : `now $H=${num(H(), 4)}$.`), why: 'The curve for $H=0.19$ does not reach the green part. The smallest value there is $0.197$. By Sanov\'s theorem this is the rate for the mean $2.5$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A coin that remembers.
  sticky: {
    height: 300,
    desc: 'The rate function for the share of heads of a coin that keeps its side with probability s (yellow), and that of independent throws (blue). For s above 0.5 the yellow curve is lower, and for s below 0.5 it is higher. Both are 0 at the share 0.5.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.13, 1.03]), ys: /** @type {Pt} */ ([-0.05, 2.45]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let x = 0.8; const change = () => { goals.update(); draw(); }, s = slider(fig, 'st-s', 7, (v) => `s = ${num(v / 10)}`, change), S = () => s.get() / 10, R = () => sticky(S(), x), free = () => LAWS.coin.rate(x);
      function draw() {
        s.show(); fig.clear(); C.frame([0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1, 1.5, 2]); under(C, [0, 0.25, 0.5, 0.75, 1], -0.05); const xs = span(0, 1, 100); C.line(xs.map((y) => /** @type {Pt} */ ([y, LAWS.coin.rate(y)])), pen('blue', 3)); C.line(xs.map((y) => /** @type {Pt} */ ([y, sticky(S(), y)])), pen('yellow', 3));
        handle(C, D, 'x', 'the share x of heads', [x, R()], { sx: 0.05, x: [0, 1], say: () => `share ${num(x)}` }, (p) => { x = +p[0].toFixed(2) + 0; change(); });
        const l = lines(fig, 312); l(46, `keeps its side with s = ${num(S())}`, BOLD); l(80, `share of heads x = ${num(x)}`, START); l(114, `rate: ${num(R(), 4)}`, bold('yellow')); l(138, `independent throws: ${num(free(), 4)}`, bold('blue')); l(172, 'e^{−nI} for n = 100:', START); l(194, ten(-100 * R()), bold('yellow')); l(236, 'across: the share of heads', mute);
      }
      const setup = () => { s.set(7); x = 0.8; };
      const goals = fig.goals({
        state: () => [s.get(), x],
        targets: [
          { goal: 'Take the share $0.8$, and bring the rate below $0.05$.', setup, check: () => (!near(x, 0.8) ? 'take the share $0.8$.' : R() < 0.05 || `the rate is $${num(R(), 4)}$.`), hint: 'Let the coin keep its side more often.', why: 'If the coin keeps its side often, all runs are long. It is enough that the runs of heads are somewhat longer than usual. So the probability falls much more slowly.' },
          { goal: 'Take the share $0.8$, and make the rate more than twice as large as for independent throws.', setup, check: () => (!near(x, 0.8) ? 'take the share $0.8$.' : R() > 2 * free() || `the rate is $${num(R(), 4)}$, and for independent throws it is $${num(free(), 4)}$.`), hint: 'What happens if the coin likes to change its side?', why: 'A coin that changes its side often shows almost exactly one half of heads. A share of $0.8$ needs many exceptions.' },
          { goal: 'Find an $s$ for which the rate is $0$ at another share than $0.5$.', setup, impossible: true, check: () => (near(x, 0.5) ? 'this is the share $0.5$.' : `here the rate is $${num(R(), 4)}$.`), why: 'The two sides play the same role, and the coin forgets its start. So for each $s$ here the share goes to $\\frac12$. The memory changes only how fast.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The cost of a path.
  path: {
    height: 300,
    desc: 'A path from height 0 at time 0 to height 1 at time 1 through three points that the reader moves. Its cost is half the integral of the square of its slope. The straight line has the smallest cost, one half.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.14, 1.06]), ys: /** @type {Pt} */ ([-1.15, 1.65]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let h = [0.75, 0, 1.25]; const change = () => { goals.update(); draw(); }, all = () => [0, ...h, 1], K = () => cost(all());
      function draw() {
        fig.clear(); C.frame([0, 0.25, 0.5, 0.75, 1], [-1, -0.5, 0, 0.5, 1, 1.5]); under(C, [0, 0.25, 0.5, 0.75, 1], -1.15); const p = all(); C.line([[0, 0], [1, 1]], pen('mute', 1.5, '5 4')); C.line(p.map((y, i) => /** @type {Pt} */ ([i / 4, y])), pen('yellow', 3)); C.dot([0, 0], 5, paint('blue')); C.dot([1, 1], 5, paint('blue'));
        h.forEach((y, i) => handle(C, D, 'abc'[i], `the height at the time ${num((i + 1) / 4)}`, [(i + 1) / 4, y], { sy: 0.05, y: [-1, 1.5], say: () => `height ${num(y)} at ${num((i + 1) / 4)}` }, (z) => { h = h.map((v, j) => (i === j ? +z[1].toFixed(2) + 0 : v)); change(); }));
        const l = lines(fig, 312); l(46, 'slopes of the four parts:', START); l(70, p.slice(1).map((y, i) => num(4 * (y - p[i]), 1)).join(', '), BOLD); l(110, `cost ½ ∫ φ′^{2} dt = ${num(K(), 3)}`, bold('yellow')); l(150, 'for ε = 0.1 the probability', START); l(172, `is about e^{−${num(10 * K(), 1)}}, on this scale`, START); l(236, 'across: time', mute);
      }
      const setup = () => { h = [0.75, 0, 1.25]; };
      const goals = fig.goals({
        state: () => h,
        targets: [
          { goal: 'Bring the cost to $0.51$ or less.', setup, check: () => K() <= 0.51 + 1e-9 || `the cost is $${num(K(), 3)}$.`, hint: 'The end is fixed. Which path never goes too fast?', why: 'The straight line has the slope $1$ everywhere, and the cost $\\frac12$.' },
          { goal: 'Let the path be at $-0.5$ at the time $0.5$, with a cost of at most $2.51$.', setup, check: () => (!near(h[1], -0.5) ? 'move the middle point to $-0.5$.' : K() <= 2.51 + 1e-9 || `the cost is $${num(K(), 3)}$.`), hint: 'The best path has two straight parts.', why: 'The slopes are $-1$ and $3$, each for half of the time. The cost is $\\frac12\\bigl(\\frac12\\cdot1+\\frac12\\cdot9\\bigr)=2.5$.' },
          { goal: 'Bring the cost below $\\frac12$.', setup, impossible: true, check: () => `the cost is $${num(K(), 3)}$.`, why: 'By the inequality of Cauchy and Schwarz $1=\\bigl(\\int_0^1\\varphi\'\\,dt\\bigr)^2\\le\\int_0^1\\varphi\'^2\\,dt$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A particle that leaves a valley.
  escape: {
    height: 300,
    desc: 'A particle is pulled back to 0 and pushed by small random forces of the strength ε. The picture shows one path up to the time 40, or until it reaches 1 or −1. For small ε the mean time until this happens is enormous.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-5.5, 41.5], [-1.25, 1.25]); let seed = 1; const change = () => { goals.update(); draw(); }, s = slider(fig, 'es-e', 8, (v) => `ε = ${num(v / 20)}`, change), E = () => s.get() / 20; fig.press('es-go', () => { seed = (seed % 60) + 1; change(); }); const P = () => wander(E(), seed), out = (/** @type {Pt[]} */ p) => Math.abs(p[p.length - 1][1]) >= 1;
      function draw() {
        s.show(); fig.clear(); C.frame([0, 10, 20, 30, 40], [-1, -0.5, 0, 0.5, 1]); under(C, [0, 10, 20, 30, 40], -1.25); const p = P(); for (const y of [-1, 1]) C.line([[0, y], [40, y]], pen('pink', 2)); C.line(p.filter((_, i) => i % 5 === 0 || i === p.length - 1), pen('yellow', 1.5)); if (out(p)) C.dot(p[p.length - 1], 6, paint('pink'));
        const l = lines(fig, 312), m = exitTime(E()); l(46, `strength ε = ${num(E())}`, BOLD); l(86, 'this path', START); l(108, out(p) ? `leaves at the time ${num(p[p.length - 1][0], 1)}` : 'does not leave before 40', bold(out(p) ? 'pink' : 'yellow')); l(148, 'mean time until it leaves:', START); l(170, m > 1e5 ? ten(Math.log(m)) : num(m, m > 100 ? 0 : 1), BOLD); l(202, `ε · ln(mean time): ${num(E() * Math.log(m), 3)}`, START); l(236, 'across: time', mute);
      }
      const setup = () => { s.set(8); seed = 1; };
      const goals = fig.goals({
        state: () => [s.get(), seed],
        targets: [
          { goal: 'Make the mean time larger than $1000$.', setup, check: () => exitTime(E()) > 1000 || `it is $${num(exitTime(E()), 1)}$.`, hint: 'Make the random forces weaker.', why: 'The particle must now be lucky for a long time against the pull. The mean time grows roughly like $e^{1/\\varepsilon}$.' },
          { goal: 'Find a path that leaves before the time $40$, although the mean time is larger than $60$.', setup, check: () => (exitTime(E()) <= 60 ? `the mean time is only $${num(exitTime(E()), 1)}$.` : out(P()) || 'this path does not leave.'), hint: 'Take new paths until one is lucky.', why: 'Look at the end of the path. However long the particle has waited, the last run from near $0$ to the edge is quick. Such a run is the cheapest way out.' },
          { goal: 'Choose $\\varepsilon$ so that the mean time is infinite.', setup, impossible: true, check: () => `the mean time is finite: about $${exitTime(E()) > 1e5 ? 'e^{' + num(Math.log(exitTime(E())), 1) + '}' : num(exitTime(E()), 0)}$.`, why: 'For each $\\varepsilon\\gt0$ there is a positive probability to leave in the next unit of time, wherever the particle is. So it leaves at some time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
