// ABOUTME: The figures of the page on geometric measure theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/rough-planes.mjs for the live figures.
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
/** The total variation of a step function that is 0 outside. @param {number[]} h */
export const variation = (h) => [...h, 0].reduce((s, x, i) => s + Math.abs(x - (h[i - 1] ?? 0)), 0);
/** The stairs from (0, 1) to (1, 0) with n steps, the corners cut by the share c. @param {number} n @param {number} c @returns {[number, number][]} */
export const stairs = (n, c) => range(0, n - 1).flatMap((i) => { const x = i / n, y = 1 - i / n, k = c / n; return /** @type {[number, number][]} */ ([[x, y], [x + 1 / n - k, y], [x + 1 / n, y - k]]); }).concat([[1, 0]]);
export const long = (/** @type {number[][]} */ p) => p.slice(1).reduce((s, z, i) => s + Math.hypot(z[0] - p[i][0], z[1] - p[i][1]), 0);
/** The five points: the place, and the directions of the straight pieces that end there; the circle has none. @type {Record<string, { at: [number, number], rays: number[] }>} */
export const POINTS = { c: { at: [-2.7, 1], rays: [] }, k: { at: [-2.4, -2], rays: [0, 90] }, e: { at: [-0.6, -2], rays: [180] }, y: { at: [1.4, 1], rays: [90, 210, 330] }, x: { at: [1.4, -1.3], rays: [45, 135, 225, 315] } };
/** Length of the set inside the disk of radius r ≤ 1 around such a point, divided by 2r. The circle has the radius 1.2. @param {string} p @param {number} r */
export const density = (p, r) => (p === 'c' ? (2.4 * Math.asin(r / 2.4)) / r : POINTS[p].rays.length / 2);
/** The pieces of the line on which the dust with 4ⁿ squares casts its shadow, for light with the slope s: starts and the length of one. @param {number} n @param {number} s */
export const shadow = (n, s) => { const c = 1 / Math.hypot(1, s); let S = [0], w = 1; for (let k = 0; k < n; k += 1) { w /= 4; S = S.flatMap((a) => [[0, 0], [3, 0], [0, 3], [3, 3]].map(([i, j]) => a + w * (i * c + j * s * c))); } return { starts: S.sort((a, b) => a - b), one: w * (1 + s) * c }; };
/** The length of a union of pieces of equal length. @param {{ starts: number[], one: number }} x */
export const union = ({ starts, one }) => starts.reduce((t, a, i) => t + Math.min(one, i + 1 < starts.length ? starts[i + 1] - a : one), 0);
/** The square with |x|, |y| ≤ 1 below the height t, and the length of the line of height t: for the distance f = r and for f = |x| + |y|. @param {number} t */
export const below = (t) => (t <= 1 ? { area: Math.PI * t * t, line: 2 * Math.PI * t } : { area: Math.PI * t * t - 4 * (t * t * Math.acos(1 / t) - Math.sqrt(t * t - 1)), line: 4 * t * (Math.PI / 2 - 2 * Math.acos(1 / t)) });
export const tilted = (/** @type {number} */ t) => (t <= 1 ? { area: 2 * t * t, line: 4 * Math.SQRT2 * t } : { area: 4 - 2 * (2 - t) ** 2, line: 4 * Math.SQRT2 * (2 - t) });
/** Steepness, largest height, and the measures below and at the height t. @type {Record<string, { steep: number, top: number, at: (t: number) => { area: number, line: number } }>} */
export const HILLS = { r: { steep: 1, top: Math.SQRT2, at: below }, s: { steep: Math.SQRT2, top: 2, at: tilted }, d: { steep: 2, top: 2 * Math.SQRT2, at: (t) => below(t / 2) } };
/** The boundary at A, B, C and the mass of a[AB] + b[BC] + c[AC] in the triangle with the sides 4, 3, 5. @param {number} a @param {number} b @param {number} c */
export const flow = (a, b, c) => ({ ends: [-a - c, a - b, b + c], mass: 4 * Math.abs(a) + 3 * Math.abs(b) + 5 * Math.abs(c) });
/** The length of the net on the corners (±1, ±h) with the inner points (±s, 0). @param {number} s @param {number} h */
export const net = (s, h) => 4 * Math.hypot(1 - s, h) + 2 * s;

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
  // How much does a function go up and down?
  jumps: {
    height: 300, last: 250,
    desc: 'A function that is constant on three pieces and jumps between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'gq-a', 1, () => change()), B = slider(fig, 'gq-b', 1, () => change()), C = slider(fig, 'gq-c', 1, () => change()); const change = () => { goals.update(); draw(); }; const h = () => [A.v, B.v, C.v], V = () => variation(h()), top = () => Math.max(...h());
      function draw() {
        [A, B, C].forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const x = [-138, -84, -28, 28, 84, 138], y = (/** @type {number} */ v) => -92 + 48 * v, H = [0, ...h(), 0]; P.path([[-138, y(0)], [138, y(0)]], { stroke: paint('line') }); H.forEach((v, i) => P.path([[x[i], y(v)], [x[i + 1], y(v)]], { stroke: paint('blue'), 'stroke-width': 4 })); H.slice(1).forEach((v, i) => { if (v !== H[i]) { const lo = Math.min(v, H[i]), up = Math.max(v, H[i]); P.path([[x[i + 1], y(lo)], [x[i + 1], y(up)]], { stroke: paint('pink'), 'stroke-width': 3, 'stroke-dasharray': '5 4' }); } });
        const l = lines(fig, 312), J = H.slice(1).map((v, i) => Math.abs(v - H[i])); l(48, `jumps: ${J.join(' + ')}`, bold('pink')); l(72, `variation: ${V()}`, BOLD); l(108, `largest value: ${top()}`, bold('blue'));
      }
      const start = () => { A.v = 1; B.v = 1; C.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Get the variation $8$ with no value above $3$.', setup: start, check: () => (top() > 3 ? 'one value is larger.' : V() === 8 || `the variation is $${V()}$.`), why: 'For example the values $2$, $0$ and $2$, or $3$, $2$ and $3$. Each time the function goes down and up again, the variation grows.' },
          { goal: 'Use three different values that are not $0$, and get the variation $6$.', setup: start, check: () => (new Set(h()).size < 3 || h().includes(0) ? 'use three different values other than $0$.' : V() === 6 || `the variation is $${V()}$.`), why: 'For example $1$, $3$ and $2$. The function goes up to $3$ and then down. So the variation is $2\\cdot3$.' },
          { goal: 'Get a variation smaller than twice the largest value.', setup: start, impossible: true, check: () => (top() === 0 ? 'use a value other than $0$.' : `the variation is $${V()}$.`), why: 'The function begins at $0$, gets to its largest value $M$ and ends at $0$. It must go up by $M$ and down by $M$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do short distances mean nearly equal length?
  stairs: {
    height: 300, last: 250,
    desc: 'Stairs along the diagonal of a square.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = slider(fig, 'gq-n', 2, () => change()), C = slider(fig, 'gq-k', 0, () => change()); const change = () => { goals.update(); draw(); }; const p = () => stairs(N.v, C.v / 8), L = () => long(p()), gap = () => (1 - (C.v / 8) ** 2) / (2 * N.v);
      function draw() {
        N.show(String(N.v)); C.show(`${C.v}/8`); fig.clear(); frame(P, 142, 126); const at = (/** @type {number[]} */ z) => /** @type {Pt} */ ([-106 + 212 * z[0], -106 + 212 * z[1]]); P.path([at([0, 0]), ...p().map(at)], { close: 1, fill: wash('blue', 26), stroke: 'none' }); P.path([at([0, 1]), at([0, 0]), at([1, 0])], { fill: 'none', stroke: paint('line') }); P.path(p().map(at), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); P.path([at([0, 1]), at([1, 0])], { stroke: paint('green'), 'stroke-dasharray': '6 5', 'stroke-width': 2 });
        const l = lines(fig, 312); l(48, `length: ${dec(L(), 3)}`, bold('yellow')); l(72, 'diagonal: 1.414', bold('green')); l(108, `area in between: ${dec(gap(), 3)}`, START);
      }
      const start = () => { N.v = 2; C.v = 0; };
      const goals = fig.goals({
        state: () => [N.v, C.v],
        targets: [
          { goal: 'Get the area in between below $0.05$, and keep the length $2$.', setup: start, check: () => (C.v > 0 ? 'do not cut the corners.' : gap() < 0.05 || `the area is $${dec(gap(), 3)}$.`), why: 'Eleven steps or more. The stairs come as close to the diagonal as we like, but their length stays $2$.' },
          { goal: 'Get a length below $1.5$.', setup: start, check: () => (L() < 1.5 || `the length is $${dec(L(), 3)}$.`), why: 'Cut the corners by at least $\\frac78$. Here the number of steps has no influence.' },
          { goal: 'Get a length below that of the diagonal.', setup: start, impossible: true, check: () => (`the length is $${dec(L(), 3)}$.`), why: 'The diagonal is the shortest way between its ends. In general: if sets come closer to a limit, the limit can lose length, but it cannot gain any.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do we see if we zoom in?
  zoom: {
    height: 300, last: 250,
    desc: 'A set of curves, and a view through a magnifying glass.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 'c'; const K = slider(fig, 'gq-r', 0, () => change()); const change = () => { goals.update(); draw(); }; const r = () => 2 ** -K.v, D = () => density(p, r()), show = fig.choice('gq-p', () => p, (/** @type {string} */ v) => { p = v; change(); });
      function draw() {
        K.show(K.v ? `1/${2 ** K.v}` : '1'); show(); fig.clear(); frame(P, 142, 126); const k = 20, W = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-70 + k * x, k * y + 8]), st = { stroke: paint('blue'), 'stroke-width': 2.6 }, dir = (/** @type {number} */ a) => [Math.cos((Math.PI * a) / 180), Math.sin((Math.PI * a) / 180)]; ring(P, W(-1.5, 1), 1.2 * k, { fill: 'none', ...st }); P.path([W(-2.4, -0.8), W(-2.4, -2), W(-0.6, -2)], { fill: 'none', ...st }); for (const q of ['y', 'x']) for (const a of POINTS[q].rays) { const [x, y] = POINTS[q].at, d = dir(a), m = q === 'y' ? 1.2 : 1; P.path([W(x, y), W(x + m * d[0], y + m * d[1])], st); } const [x0, y0] = POINTS[p].at; ring(P, W(x0, y0), Math.max(3, k * r()), { fill: wash('yellow', 30), stroke: paint('yellow') });
        const R = 52, O = /** @type {Pt} */ ([78, 0]); ring(P, O, R, { fill: wash('yellow', 12), stroke: paint('yellow'), 'stroke-width': 2 }); if (p === 'c') { const m = 2 * Math.asin(r() / 2.4); P.path(range(-20, 20).map((i) => { const a = (m * i) / 20; return [O[0] + (R * 1.2 * (1 - Math.cos(a))) / r(), O[1] + (R * 1.2 * Math.sin(a)) / r()]; }), { fill: 'none', ...st, 'stroke-width': 3.4 }); } else for (const a of POINTS[p].rays) { const d = dir(a); P.path([O, [O[0] + R * d[0], O[1] + R * d[1]]], { ...st, 'stroke-width': 3.4 }); } P.dot(O, 5, paint('yellow'));
        const l = lines(fig, 312); l(48, `length in the disk: ${dec(2 * r() * D(), 4)}`, bold('blue')); l(72, `divided by 2r: ${dec(D(), 4)}`, bold('yellow'));
      }
      const start = () => { p = 'c'; K.v = 0; };
      const goals = fig.goals({
        state: () => ['ckeyx'.indexOf(p), K.v],
        targets: [
          { goal: 'Take $r=\\frac18$, and find a point with the quotient $\\frac12$.', setup: start, check: () => (K.v !== 3 ? 'take $r=\\frac18$.' : D() === 0.5 || `the quotient is $${dec(D(), 4)}$.`), why: 'The end of a line. Half of the disk is empty at every scale.' },
          { goal: 'Take $r=\\frac1{16}$, and find a point with the quotient $1$ that does not look like a straight line.', setup: start, check: () => (K.v !== 4 ? 'take $r=\\frac1{16}$.' : p === 'k' || (p === 'c' ? 'this already looks like a straight line.' : `the quotient is $${D()}$.`)), why: 'The corner. The length is right, but there is no tangent. Such points are allowed, as long as all of them together have the length $0$.' },
          { goal: 'Find a disk around the point on the circle in which the quotient is smaller than $1$.', setup: start, impossible: true, check: () => (p !== 'c' ? 'take the point on the circle.' : `the quotient is $${dec(D(), 4)}$.`), why: 'The curve goes from the centre to the edge of the disk in both directions. Each way has at least the length $r$. So the quotient is at least $1$, and it tends to $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How long is the shadow of a dust?
  shadow: {
    height: 300, last: 250,
    desc: 'A dust of small squares and its shadow on a line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = slider(fig, 'gq-m', 1, () => change()), S = slider(fig, 'gq-s', 0, () => change()); const change = () => { goals.update(); draw(); }; const X = () => shadow(N.v, S.v / 8), L = () => union(X());
      function draw() {
        N.show(String(N.v)); S.show(dec(S.v / 8, 3)); fig.clear(); frame(P, 142, 126); const u = 120, s = S.v / 8, c = 1 / Math.hypot(1, s), e = 14 + u * s * c, O = /** @type {Pt} */ ([-98, -44]), d = [c, s * c], q = (/** @type {number} */ t) => /** @type {Pt} */ ([O[0] + e * d[1] + u * t * d[0], O[1] - e * d[0] + u * t * d[1]]); let Q = [[0, 0]], w = 1; for (let k = 0; k < N.v; k += 1) { w /= 4; Q = Q.flatMap(([x, y]) => [[0, 0], [3, 0], [0, 3], [3, 3]].map(([i, j]) => [x + w * i, y + w * j])); } const r = Math.max(1.9, u * w); for (const [x, y] of Q) P.path(corners(O[0] + u * (x + w / 2) - r / 2, O[1] + u * (y + w / 2) - r / 2, r, r), { close: 1, fill: paint('blue'), stroke: 'none' }); const { starts, one } = X(); P.path([q(-0.06), q(1.42)], { stroke: paint('mute') }); let a = starts[0], b = a + one; const put = () => P.path([q(a), q(b)], { stroke: paint('yellow'), 'stroke-width': 6 }); for (const t of starts) { if (t > b + 1e-9) { put(); a = t; } b = Math.max(b, t + one); } put();
        const l = lines(fig, 312); l(48, `squares: ${4 ** N.v}`, bold('blue')); l(72, `length of the shadow: ${dec(L(), 3)}`, bold('yellow'));
      }
      const start = () => { N.v = 1; S.v = 0; };
      const goals = fig.goals({
        state: () => [N.v, S.v],
        targets: [
          { goal: 'Get a shadow shorter than $0.1$.', setup: start, check: () => (L() < 0.1 || `its length is $${dec(L(), 3)}$.`), why: 'For example $n=4$ and the slope $0$. The shadow is then a Cantor set that halves its length in each step.' },
          { goal: 'Take $n=4$, and get a shadow without gaps.', setup: start, check: () => (N.v !== 4 ? 'take $n=4$.' : S.v === 4 || 'the shadow has gaps.'), why: 'The slope $\\frac12$. This is an exception: here the shadows of the four parts fit together without gaps and without overlaps.' },
          { goal: 'Take $n=4$, and get a shadow longer than $1.4$.', setup: start, impossible: true, check: () => (N.v !== 4 ? 'take $n=4$.' : `its length is $${dec(L(), 3)}$.`), why: 'The shadow lies in the shadow of the whole square. For larger $n$ it only loses parts. At the slope $1$ the square has a shadow of length $1.414$, but the shadow of the dust has many gaps there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we find the area from the lines of equal height?
  levels: {
    height: 300, last: 250,
    desc: 'A square with lines of equal height.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let f = 's'; const T = slider(fig, 'gq-t', 5, () => change()); const change = () => { goals.update(); draw(); }; const H = () => HILLS[f], t = () => (H().top * T.v) / 20, M = () => H().at(t()), I = () => H().steep * M().area, show = fig.choice('gq-f', () => f, (/** @type {string} */ v) => { f = v; change(); });
      function draw() {
        T.show(dec(t(), 2)); show(); fig.clear(); frame(P, 142, 126); const u = 108, lev = (/** @type {number} */ z, /** @type {any} */ st) => { if (f === 's') { if (z <= 1) P.path([[u * z, 0], [0, u * z], [-u * z, 0], [0, -u * z]], { close: 1, fill: 'none', ...st }); else if (z < 1.999) for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) P.path([[a * u, b * u * (z - 1)], [a * u * (z - 1), b * u]], st); return; } const q = f === 'd' ? z / 2 : z; if (q <= 1) { if (q > 0) ring(P, [0, 0], u * q, { fill: 'none', ...st }); } else if (q < 1.413) { const m = Math.acos(1 / q); for (const k of range(0, 3)) P.path(range(0, 12).map((i) => { const a = (Math.PI / 2) * k + m + ((Math.PI / 2 - 2 * m) * i) / 12; return [u * q * Math.cos(a), u * q * Math.sin(a)]; }), { fill: 'none', ...st }); } }; for (let z = 0.25; z < H().top; z += 0.25) lev(z, { stroke: paint(z <= t() + 1e-9 ? 'blue' : 'line'), 'stroke-width': 1.4 }); P.path(corners(-u, -u, 2 * u, 2 * u), { close: 1, fill: 'none', stroke: paint('mute') }); lev(t(), { stroke: paint('yellow'), 'stroke-width': 4 });
        const l = lines(fig, 312); l(48, `line: length ${dec(M().line, 2)}`, bold('yellow')); l(72, `sum of the lengths: ${dec(I(), 2)}`, bold('blue')); l(108, `steepness: ${f === 's' ? '1.414' : H().steep}`, BOLD); l(132, `area inside: ${dec(M().area, 2)}`, START);
      }
      const start = () => { f = 's'; T.v = 5; };
      const goals = fig.goals({
        state: () => ['rsd'.indexOf(f), T.v],
        targets: [
          { goal: 'Find a line longer than $6$.', setup: start, check: () => (M().line > 6 || `its length is $${dec(M().line, 2)}$.`), why: 'For the distance $f=r$ the circle with the radius near $1$. It just fits into the square.' },
          { goal: 'Get the sum $8$, twice the area of the square.', setup: start, check: () => (Math.abs(I() - 8) < 1e-6 || `the sum is $${dec(I(), 2)}$.`), why: '$f=2r$ and the largest height. The hill is twice as steep, so it has twice as many lines.' },
          { goal: 'Take $f=|x|+|y|$, and get a sum above $5.66$.', setup: start, impossible: true, check: () => (f !== 's' ? 'take $|x|+|y|$.' : `the sum is $${dec(I(), 2)}$.`), why: 'The steepness is $\\sqrt2$ everywhere. So the sum is $\\sqrt2$ times the area, and the area is at most $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which paths have the same boundary?
  flow: {
    height: 300, last: 250,
    desc: 'A triangle whose sides carry arrows with numbers.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'gq-u', 0, () => change()), B = slider(fig, 'gq-v', 0, () => change()), C = slider(fig, 'gq-w', 1, () => change()); const change = () => { goals.update(); draw(); }; const X = () => flow(A.v, B.v, C.v), is = (/** @type {string} */ s) => X().ends.join() === s;
      function draw() {
        [A, B, C].forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const V = /** @type {Pt[]} */ ([[-92, -72], [92, -72], [92, 66]]), E = /** @type {[number, number, number][]} */ ([[0, 1, A.v], [1, 2, B.v], [0, 2, C.v]]); for (const [a, b, m] of E) { const [p, q] = m < 0 ? [V[b], V[a]] : [V[a], V[b]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; if (!m) P.path([p, q], { stroke: paint('line'), 'stroke-dasharray': '4 5' }); else { P.path([p, q], { stroke: paint('blue'), 'stroke-width': 2.5 * Math.abs(m) }); const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; P.path([[c[0] + 12 * e[0], c[1] + 12 * e[1]], [c[0] - 8 * e[0] - 9 * e[1], c[1] - 8 * e[1] + 9 * e[0]], [c[0] - 8 * e[0] + 9 * e[1], c[1] - 8 * e[1] - 9 * e[0]]], { close: 1, fill: paint('blue'), stroke: 'none' }); } } X().ends.forEach((n, i) => { if (n) P.dot(V[i], 15, paint(n > 0 ? 'green' : 'pink')); else ring(P, V[i], 15, { fill: 'var(--inset)', stroke: paint('mute'), 'stroke-width': 1.6 }); P.text(V[i], n > 0 ? `+${n}` : neg(n), { ...NUM, 'font-size': 14, fill: n ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); P.text([V[i][0] + (i === 0 ? -28 : 28), V[i][1]], 'ABC'[i], { ...SMALL, 'font-size': 15, fill: 'var(--ink)' }, 0, 5); });
        const l = lines(fig, 312), S = X().ends.map((n, i) => (n ? `${n > 0 ? '+' : '−'}${Math.abs(n) > 1 ? Math.abs(n) : ''}${'ABC'[i]}` : '')).filter(Boolean).join(' '); l(48, `boundary: ${S || '0'}`, BOLD); l(72, `mass: ${X().mass}`, bold('blue'));
      }
      const start = () => { A.v = 0; B.v = 0; C.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Get the same boundary $C-A$ with the mass $7$.', setup: start, check: () => (!is('-1,0,1') ? 'the boundary is different.' : X().mass === 7 || `the mass is $${X().mass}$.`), why: 'Go from $A$ to $B$ and then to $C$. At $B$ the end of one piece and the start of the other cancel. But the direct way has the mass $5$.' },
          { goal: 'Get the boundary $0$ with a mass larger than $0$.', setup: start, check: () => (!is('0,0,0') ? 'the boundary is not $0$.' : X().mass > 0 || 'the mass is $0$.'), why: 'Go once around: $1$, $1$ and $-1$. A closed curve has no boundary.' },
          { goal: 'Get a boundary with a single point.', setup: start, impossible: true, check: () => (X().ends.filter(Boolean).length === 0 ? 'there is no boundary point.' : `there are $${X().ends.filter(Boolean).length}$ points.`), why: 'Each arrow adds $+1$ at its tip and $-1$ at its start. So the sum of all numbers is $0$, and a single point cannot remain.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which net is the shortest?
  film: {
    height: 300, last: 250,
    desc: 'Four points connected by a net with two inner points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'gq-x', 0, () => change()), H = slider(fig, 'gq-h', 10, () => change()); const change = () => { goals.update(); draw(); }; const s = () => S.v / 10, h = () => H.v / 10, L = () => net(s(), h()), ang = () => (360 / Math.PI) * Math.atan2(h(), 1 - s());
      function draw() {
        S.show(dec(s(), 1)); H.show(dec(h(), 1)); fig.clear(); frame(P, 142, 126); const u = 108, a = u * s(); for (const g of [1, -1]) for (const k of [1, -1]) P.path([[g * a, 0], [g * u, k * u * h()]], { stroke: paint('blue'), 'stroke-width': 3 }); if (a) P.path([[-a, 0], [a, 0]], { stroke: paint('blue'), 'stroke-width': 3 }); for (const g of [1, -1]) { P.dot([g * a, 0], 6, paint('yellow')); for (const k of [1, -1]) P.dot([g * u, k * u * h()], 6, paint('green')); }
        const l = lines(fig, 312); l(48, `length: ${dec(L(), 3)}`, bold('blue')); if (S.v === 0) l(72, 'four lines meet in one point', bold('yellow')); else { l(82, 'angle between the two', START); l(102, `lines to the corners: ${dec(ang(), 0)}°`, bold('yellow')); }
      }
      const start = () => { S.v = 0; H.v = 10; };
      const goals = fig.goals({
        state: () => [S.v, H.v],
        targets: [
          { goal: 'Take $h=1$, and get a length below $5.47$.', setup: start, check: () => (H.v !== 10 ? 'take $h=1$.' : L() < 5.47 || `the length is $${dec(L(), 3)}$.`), why: '$s=0.4$. The cross has the length $5.657$. The best place is $s=1-\\frac1{\\sqrt3}\\approx0.423$.' },
          { goal: 'Take $h=0.5$, and get a length below $3.74$.', setup: start, check: () => (H.v !== 5 ? 'take $h=0.5$.' : L() < 3.74 || `the length is $${dec(L(), 3)}$.`), why: '$s=0.7$. Here too, the three angles at each inner point are almost equal to $120^\\circ$.' },
          { goal: 'Take $h=1$, and get a length below $5.46$.', setup: start, impossible: true, check: () => (H.v !== 10 ? 'take $h=1$.' : `the length is $${dec(L(), 3)}$.`), why: 'The smallest length is $2+2\\sqrt3\\approx5.464$. There the three pulls at an inner point cancel, and this happens exactly if all angles are $120^\\circ$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
