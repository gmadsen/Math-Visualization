// ABOUTME: The figures of the page on arithmetic statistics: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/census-planes.mjs for the live figures.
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
/** The number of cubic fields with a discriminant of size at most 10², …, 10⁸: 'r' with three real embeddings, 'c' with one. @type {Record<string, number[]>} */
export const CUBIC = { r: [2, 27, 382, 4804, 54600, 592922, 6248290], c: [7, 127, 1520, 17041, 182417, 1905514, 19609185] };
/** The theorem of Davenport and Heilbronn: the main term for X, and the second term. @param {string} k @param {number} X */
export const cubic = (k, X) => (k === 'r' ? [0.06932561 * X, -0.147685 * X ** (5 / 6)] : [0.20797684 * X, -0.255798 * X ** (5 / 6)]);
/** The class groups of the imaginary quadratic fields with |d| ≤ 10², …, 10⁶. Counted by the part that belongs to p: trivial, cyclic with p elements, cyclic with p², (ℤ/p)², all others. Last: the mean number of elements with p·x = 0. @type {Record<string, number[][]>} */
export const CLASS = {
  3: [[26, 5, 0, 0, 0, 1.3226], [221, 72, 11, 0, 1, 1.5508], [2002, 761, 231, 5, 44, 1.698], [18892, 7747, 2615, 156, 982, 1.799], [182323, 80115, 26458, 2020, 13052, 1.8633]],
  5: [[29, 2, 0, 0, 0, 1.2581], [253, 50, 2, 0, 0, 1.682], [2426, 568, 49, 0, 0, 1.811], [23667, 5694, 932, 37, 62, 1.9108], [234205, 56744, 11245, 357, 1417, 1.9442]],
  7: [[30, 1, 0, 0, 0, 1.1935], [275, 30, 0, 0, 0, 1.5902], [2632, 399, 12, 0, 0, 1.8104], [25888, 4185, 312, 1, 6, 1.8906], [256276, 42285, 5120, 94, 193, 1.9548]],
};
/** What Cohen and Lenstra predict for the same five shares. @param {number} p */
export const predicted = (p) => { const t = range(1, 40).reduce((s, k) => s * (1 - p ** -k), 1), L = [t, t / (p - 1), t / (p * p - p), t / ((p * p - 1) * (p * p - p))]; return [...L, 1 - L.reduce((a, b) => a + b, 0)]; };
/** Curves of rank 1 and 2 with the shares x and y, in twentieths; the others have rank 0. Gives the mean of ℓ^rank and the mean rank. @param {number} l @param {number} x @param {number} y */
export const ranks = (l, x, y) => [1 + (x * (l - 1) + y * (l * l - 1)) / 20, (x + 2 * y) / 20];
/** @typedef {{ A: number, B: number, H: number, D: number, root: boolean }} Curve */
/** The curves y² = x³ + Ax + B with |A| ≤ 60, |B| ≤ 300 for which the height or the discriminant is at most 10^3.5, without repetitions. @type {Curve[]} */
let found = [];
export const curves = () => { if (!found.length) for (const A of range(-60, 60)) for (const B of range(-300, 300)) { const D = Math.abs(4 * A ** 3 + 27 * B * B), H = Math.max(4 * Math.abs(A) ** 3, 27 * B * B); if (D && Math.min(D, H) <= 3163 && ![2, 3].some((p) => A % p ** 4 === 0 && B % p ** 6 === 0)) found.push({ A, B, H, D, root: !B || range(1, Math.abs(B)).some((r) => B % r === 0 && [r, -r].some((s) => s ** 3 + A * s + B === 0)) }); } return found; };
/** For each monic polynomial of degree n over the field with q elements: has it no square factor? The coefficients are the digits of the index. @param {number} q @param {number} n @returns {boolean[]} */
export const squarefree = (q, n) => { const poly = (/** @type {number} */ i, /** @type {number} */ d) => [...range(0, d - 1).map((k) => Math.floor(i / q ** k) % q), 1], times = (/** @type {number[]} */ f, /** @type {number[]} */ g) => { const h = Array(f.length + g.length - 1).fill(0); f.forEach((a, i) => g.forEach((b, j) => { h[i + j] = (h[i + j] + a * b) % q; })); return h; }, F = Array(q ** n).fill(true); for (const d of range(1, Math.floor(n / 2))) for (const i of range(0, q ** d - 1)) { const g = poly(i, d), s = times(g, g); for (const j of range(0, q ** (n - 2 * d) - 1)) F[times(s, poly(j, n - 2 * d)).slice(0, n).reduce((t, a, k) => t + a * q ** k, 0)] = false; } return F; };
/** The mean number of zeros near the height x > 0, by the type of the family: 'u' unitary, 's' symplectic, 'e' and 'o' orthogonal, even and odd. @param {string} k @param {number} x */
export const density = (k, x) => { const s = x ? Math.sin(2 * Math.PI * x) / (2 * Math.PI * x) : 1; return k === 'u' ? 1 : k === 'e' ? 1 + s : 1 - s; };
/** The mean number of zeros from 0 to x. The odd type always has a zero at 0. @param {string} k @param {number} x */
export const zeros = (k, x) => (k === 'o' ? 1 : 0) + range(0, 199).reduce((s, i) => s + (density(k, (x * (i + 0.5)) / 200) * x) / 200, 0);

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
export const FIGURES = {
  // How fast does the count reach its limit?
  cubic: {
    height: 300, last: 250,
    desc: 'Points for the share of cubic fields, a line for their limit and a curve for the corrected formula.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ap-x', 2, () => change()); let k = 'r'; const change = () => { goals.update(); draw(); }, X = () => 10 ** (S.v + 2), N = () => CUBIC[k][S.v], main = () => cubic(k, X())[0], showK = fig.choice('ap-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(`10${'²³⁴⁵⁶⁷⁸'[S.v]}`); showK(); fig.clear(); frame(P, 142, 126); const c = cubic(k, 1)[0], at = (/** @type {number} */ e, /** @type {number} */ v) => /** @type {Pt} */ ([-110 + 37 * (e - 2), -92 + (175 * v) / c]); P.path([[-126, -92], [128, -92]], { stroke: paint('mute'), 'stroke-width': 1.3 }); P.path([[-126, 83], [128, 83]], { stroke: paint('yellow'), 'stroke-width': 2 }); P.path(range(0, 60).map((i) => { const e = 2 + i / 10, [m, s] = cubic(k, 10 ** e); return at(e, (m + s) / 10 ** e); }), { stroke: paint('green'), 'stroke-width': 1.8 }); CUBIC[k].forEach((n, i) => P.dot(at(i + 2, n / 10 ** (i + 2)), i === S.v ? 7 : 4, paint(i === S.v ? 'blue' : 'mute'))); range(2, 8).forEach((e) => P.text([at(e, 0)[0], -108], `10${'²³⁴⁵⁶⁷⁸'[e - 2]}`, { ...SMALL }, 0, 4));
        const l = lines(fig, 312), [m, s] = cubic(k, X()); l(48, `fields: ${big(N())}`, bold('blue')); l(84, `main term: ${big(Math.round(m))}`, bold('yellow')); l(108, `with correction: ${big(Math.round(m + s))}`, bold('green')); l(144, `count : main term = ${dec(N() / m, 2)}`, BOLD);
      }
      const start = () => { S.v = 2; k = 'r'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take the fields with three real embeddings and find the smallest $X$ for which the count is at least $80\\%$ of the main term.', setup: start, check: () => (k !== 'r' ? 'take three real embeddings.' : N() / main() < 0.8 ? 'the count is smaller.' : S.v === 5 || 'a smaller $X$ is enough.'), why: '$X=10^7$. Even among the first $54600$ fields of this kind the share is far from its limit.' },
          { goal: 'Take the fields with one real embedding and find an $X$ for which the main term is more than twice the count.', setup: start, check: () => (k !== 'c' ? 'take one real embedding.' : main() > 2 * N() || 'the main term is closer.'), why: '$X=100$: there are $7$ fields, and the main term is about $21$. Small samples mislead us here.' },
          { goal: 'Find an $X$ for which there are more fields than the main term says.', setup: start, impossible: true, check: () => `the count is only $${(N() / main()).toFixed(2)}$ times the main term.`, why: 'The correction is negative. For large $X$ it is small compared with the main term, but it does not disappear.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which class groups are common?
  class: {
    height: 300, last: 250,
    desc: 'Pairs of bars: counted shares and predicted shares.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ap-d', 1, () => change()); let k = '3'; const change = () => { goals.update(); draw(); }, R = () => CLASS[k][S.v], n = () => R().slice(0, 5).reduce((a, b) => a + b, 0), off = () => Math.abs(R()[0] / n() - predicted(+k)[0]), showK = fig.choice('ap-p', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(`10${'²³⁴⁵⁶'[S.v]}`); showK(); fig.clear(); frame(P, 142, 126); const Q = predicted(+k); P.path([[-132, -84], [132, -84]], { stroke: paint('mute'), 'stroke-width': 1.3 }); Q.forEach((q, i) => { const x = -106 + 53 * i, v = R()[i] / n(); if (v > 0.002) P.path(corners(x - 19, -84, 18, 185 * v), { close: 1, fill: paint('blue'), stroke: 'none' }); P.path(corners(x + 1, -84, 18, Math.max(1, 185 * q)), { close: 1, fill: paint('yellow'), stroke: 'none' }); P.text([x, -100], ['1', 'C', 'C', 'C × C', 'other'][i], { ...SMALL }, 0, 4); if (i === 1 || i === 2) P.text([x, -114], `${i === 1 ? k : +k * +k} el.`, { ...SMALL, 'font-size': 11 }, 0, 4); if (i === 3) P.text([x, -114], `${+k * +k} el.`, { ...SMALL, 'font-size': 11 }, 0, 4); });
        const l = lines(fig, 312); l(48, `fields: ${big(n())}`, BOLD); l(84, `trivial, counted: ${dec(R()[0] / n())}`, bold('blue')); l(108, `predicted: ${dec(Q[0])}`, bold('yellow')); l(144, `mean of |Cl[${k}]|: ${dec(R()[5], 2)}`, BOLD);
      }
      const start = () => { S.v = 1; k = '3'; };
      const goals = fig.goals({
        state: () => [S.v, +k],
        targets: [
          { goal: 'Take $p=3$ and find an $X$ for which the counted share of the trivial group differs from the prediction by less than $0.05$.', setup: start, check: () => (k !== '3' ? 'take $p=3$.' : off() < 0.05 || `the difference is $${off().toFixed(3)}$.`), why: '$X=10^6$. The shares move slowly toward the prediction.' },
          { goal: 'Take $p=5$ and find an $X$ for which the mean number of elements with $5x=0$ is at least $1.9$.', setup: start, check: () => (k !== '5' ? 'take $p=5$.' : R()[5] >= 1.9 || `the mean is $${R()[5].toFixed(2)}$.`), why: 'From $10^5$ on. The prediction for the limit is $2$, for each odd $p$.' },
          { goal: 'Find $p$ and $X$ in this figure for which this mean is larger than $2$.', setup: start, impossible: true, check: () => `the mean is $${R()[5].toFixed(2)}$.`, why: 'In these data the mean grows toward $2$ from below. Fields with small $|d|$ have small class groups, so they have fewer such elements. This is an observation, not a proof.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large can the average rank be?
  ranks: {
    height: 300, last: 250,
    desc: 'Three bars for the shares of the ranks and a bar for the mean size with its limit.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ap-r', 4, () => change()), T = slider(fig, 'ap-s', 0, () => change()); let k = '2'; const change = () => { goals.update(); draw(); }, ok = () => S.v + T.v <= 20, M = () => ranks(+k, S.v, T.v), fits = () => ok() && M()[0] <= +k + 1 + 1e-9, showK = fig.choice('ap-l', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(`${5 * S.v}%`); T.show(`${5 * T.v}%`); showK(); fig.clear(); frame(P, 142, 126); const w = [20 - S.v - T.v, S.v, T.v]; P.path([[-130, -84], [132, -84]], { stroke: paint('mute'), 'stroke-width': 1.3 }); w.forEach((v, i) => { const x = -100 + 46 * i; if (v > 0) P.path(corners(x - 15, -84, 30, 9 * v), { close: 1, fill: paint('blue'), stroke: 'none' }); P.text([x, -102], String(i), { ...SMALL }, 0, 4); }); P.text([-54, -116], 'rank', { ...SMALL }, 0, 4);
        const u = 180 / (+k + 1) / 1.1, m = M()[0], h = Math.min(195, u * m); P.path(corners(68, -84, 34, h), { close: 1, fill: paint(m <= +k + 1 + 1e-9 ? 'green' : 'pink'), stroke: 'none' }); P.path([[50, -84 + u * (+k + 1)], [120, -84 + u * (+k + 1)]], { stroke: paint('yellow'), 'stroke-width': 2.2 }); P.text([85, -102], 'mean size', { ...SMALL }, 0, 4);
        const l = lines(fig, 312); if (!ok()) l(48, 'more than 100% of the curves', bold('pink')); else { l(48, `mean size: ${dec(m, 2)}`, bold(fits() ? 'green' : 'pink')); l(72, `limit: ${+k + 1}`, bold('yellow')); l(108, `average rank: ${dec(M()[1], 2)}`, BOLD); }
      }
      const start = () => { S.v = 4; T.v = 0; k = '2'; };
      const goals = fig.goals({
        state: () => [S.v, T.v, +k],
        targets: [
          { goal: 'Take $\\ell=2$ and reach the average rank $1.5$ without breaking the limit.', setup: start, check: () => (k !== '2' ? 'take $\\ell=2$.' : !ok() ? 'the shares are too large.' : !fits() ? 'the mean size is above the limit.' : M()[1] > 1.499 || 'the average rank is smaller.'), why: 'Half of the curves have rank $1$, half have rank $2$. So the theorem for $\\ell=2$ allows an average rank of $1.5$.' },
          { goal: 'Take $\\ell=5$ and reach the average rank $1.05$ without breaking the limit.', setup: start, check: () => (k !== '5' ? 'take $\\ell=5$.' : !ok() ? 'the shares are too large.' : !fits() ? 'the mean size is above the limit.' : M()[1] > 1.049 || 'the average rank is smaller.'), why: '$95\\%$ have rank $1$ and $5\\%$ have rank $2$. The larger $\\ell$ is, the more expensive is a high rank.' },
          { goal: 'Take $\\ell=5$ and reach the average rank $1.1$ without breaking the limit.', setup: start, impossible: true, check: () => (k !== '5' ? 'take $\\ell=5$.' : !ok() ? 'the shares are too large.' : !fits() ? 'the mean size is above the limit.' : 'the average rank is smaller.'), why: 'For each rank $r$ we have $20r-15\\le5^r$. The mean of $5^r$ is at most $6$. So the average rank is at most $\\frac{21}{20}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the order of the sample matter?
  order: {
    height: 300, last: 250,
    desc: 'A window of curves as dots, with those up to a bound marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ap-b', 4, () => change()); let k = 'h'; const change = () => { goals.update(); draw(); }, X = () => 10 ** (1.5 + S.v / 4), L = () => curves().filter((c) => (k === 'h' ? c.H : c.D) <= X()), inside = (/** @type {Curve} */ c) => Math.abs(c.A) <= 12 && Math.abs(c.B) <= 22, out = () => L().filter((c) => !inside(c)).length, share = () => L().filter((c) => c.root).length / L().length, showK = fig.choice('ap-o', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(big(Math.round(X()))); showK(); fig.clear(); frame(P, 142, 126); P.path([[-134, 0], [134, 0]], { stroke: paint('line') }); P.path([[0, -120], [0, 120]], { stroke: paint('line') }); P.path(range(-60, 60).map((i) => { const b = (22 * i) / 60; return /** @type {Pt} */ ([-Math.cbrt((27 * b * b) / 4) * 10.6, b * 5.2]); }).filter((p) => p[0] > -134), { stroke: paint('mute'), 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }); for (const c of L()) if (inside(c)) P.dot([c.A * 10.6, c.B * 5.2], c.root ? 3 : 2.2, paint(c.root ? 'yellow' : 'blue'));
        const l = lines(fig, 312), n = L().length; l(48, `curves in the sample: ${n}`, BOLD); l(84, `with a root: ${Math.round(100 * share())}%`, bold('yellow')); l(120, `outside of the window: ${out()}`, bold(out() ? 'pink' : 'green'));
      }
      const start = () => { S.v = 4; k = 'h'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Order by height and find a bound for which less than $20\\%$ of the curves have a root.', setup: start, check: () => (k !== 'h' ? 'order by height.' : share() < 0.2 || 'the share is larger.'), why: 'With the bound $3162$ it is $18\\%$. In the limit it is $0\\%$. So a small sample shows many curves of a kind that is rare.' },
          { goal: 'Order by discriminant and find a bound for which at least $31\\%$ of the sample lies outside of the window.', setup: start, check: () => (k !== 'd' ? 'order by discriminant.' : out() >= 0.31 * L().length || 'fewer curves lie outside.'), why: 'Along the dashed curve the two parts of $4A^3+27B^2$ almost cancel. There $A$ and $B$ can be large although the discriminant is small.' },
          { goal: 'Order by discriminant with a bound of at least $1000$, so that no curve lies outside of the window.', setup: start, impossible: true, check: () => (k !== 'd' ? 'order by discriminant.' : X() < 999 ? 'take a larger bound.' : `$${out()}$ curves lie outside.`), why: 'A search in a window misses curves in this order. Our own list only goes to $|A|\\le60$ and $|B|\\le300$, so it can also miss some.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many polynomials have no square factor?
  poly: {
    height: 300, last: 250,
    desc: 'A grid of polynomials. The ones without a square factor are filled.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ap-n', 1, () => change()); let k = '2', cache = /** @type {Record<string, boolean[]>} */ ({}); const change = () => { goals.update(); draw(); }, q = () => +k, n = () => S.v, F = () => (cache[`${k} ${n()}`] ??= squarefree(q(), n())), c = () => F().filter(Boolean).length, showK = fig.choice('ap-q', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(n())); showK(); fig.clear(); frame(P, 142, 126); const N = F().length, w = q() ** Math.ceil(n() / 2), h = N / w, u = Math.min(250 / w, 220 / h, 40), g = u > 12 ? 2 : u > 6 ? 1 : 0.4; if (N <= 243) F().forEach((s, i) => { const x = (-w * u) / 2 + (i % w) * u, y = (h * u) / 2 - (Math.floor(i / w) + 1) * u; P.path(corners(x + g, y + g, u - 2 * g, u - 2 * g), { close: 1, fill: s ? paint('blue') : wash('pink', 45), stroke: 'none' }); }); else P.text([0, 0], 'too many to draw', { ...SMALL, 'font-size': 14 }, 0, 4);
        const l = lines(fig, 312); l(48, `polynomials: ${big(N)}`, BOLD); l(84, `without a square factor: ${big(c())}`, bold('blue')); l(108, `share: ${frac(c(), N)}`, bold('yellow'));
      }
      const start = () => { S.v = 1; k = '2'; };
      const goals = fig.goals({
        state: () => [S.v, +k],
        targets: [
          { goal: 'Find $q$ and $n$ for which the share is $\\frac23$.', setup: start, check: () => (3 * c() === 2 * F().length || 'the share is different.'), why: '$q=3$ and any $n\\ge2$. The share does not depend on $n$.' },
          { goal: 'Find $q$ and $n$ with exactly $100$ polynomials without a square factor.', setup: start, check: () => (c() === 100 || `here there are $${c()}$.`), why: '$q=5$ and $n=3$: $125-25=100$.' },
          { goal: 'Find $q$ and $n\\ge2$ for which the share is not $1-\\frac1q$.', setup: start, impossible: true, check: () => (n() < 2 ? 'take $n\\ge2$.' : `the share is $1-\\frac1{${q()}}$.`), why: 'The number is exactly $q^n-q^{n-1}$ for $n\\ge2$. There is no error term at all.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do the zeros avoid the center?
  zeros: {
    height: 300, last: 250,
    desc: 'A curve for the density of zeros near 0, with the area up to a point filled.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ap-h', 8, () => change()); let k = 'u'; const change = () => { goals.update(); draw(); }, x = () => S.v / 10, d = () => density(k, x()), m = () => zeros(k, x()), showK = fig.choice('ap-t', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(dec(x(), 1)); showK(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ t, /** @type {number} */ v) => /** @type {Pt} */ ([-116 + 118 * t, -88 + 90 * v]), C = (/** @type {number} */ e) => range(0, 80).map((i) => at((e * i) / 80, density(k, (e * i) / 80))); if (x()) P.path([at(0, 0), ...C(x()), at(x(), 0)], { close: 1, fill: wash('blue', 28), stroke: 'none' }); P.path([at(0, 0), at(2.05, 0)], { stroke: paint('mute'), 'stroke-width': 1.3 }); P.path([at(0, 1), at(2.05, 1)], { stroke: paint('line'), 'stroke-dasharray': '4 4', 'stroke-width': 1.3 }); P.path(C(2), { stroke: paint('blue'), 'stroke-width': 2.4 }); if (k === 'o') P.path([at(0, 0), at(0, 2.2)], { stroke: paint('pink'), 'stroke-width': 5 }); P.dot(at(x(), d()), 6, paint('yellow')); for (const t of [0, 1, 2]) P.text([at(t, 0)[0], -106], String(t), { ...SMALL }, 0, 4);
        const l = lines(fig, 312); l(48, `density at ${dec(x(), 1)}: ${dec(d(), 2)}`, bold('yellow')); l(84, `zeros from 0 to ${dec(x(), 1)}: ${dec(m(), 2)}`, bold('blue')); if (k === 'o') l(120, 'one zero is always at 0', bold('pink'));
      }
      const start = () => { S.v = 8; k = 'u'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Find a type and a place where the density is $2$.', setup: start, check: () => (Math.abs(d() - 2) < 1e-9 || `the density is $${d().toFixed(2)}$.`), why: 'The even orthogonal type at $0$. Here the zeros gather near the center.' },
          { goal: 'Find a type with a mean of more than one zero from $0$ to $0.5$.', setup: start, check: () => (Math.abs(x() - 0.5) > 1e-9 ? 'go to $0.5$.' : m() > 1 || `the mean is $${m().toFixed(2)}$.`), why: 'The odd orthogonal type. One zero always lies exactly at $0$.' },
          { goal: 'Take the symplectic type and find a place where the density is larger than $1.5$.', setup: start, impossible: true, check: () => (k !== 's' ? 'take the symplectic type.' : `the density is $${d().toFixed(2)}$.`), why: 'The density is $1-\\frac{\\sin2\\pi x}{2\\pi x}$. It is $0$ at $x=0$ and never larger than about $1.22$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
