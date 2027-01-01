// ABOUTME: The figures of the page on numerical analysis: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/accuracy-planes.mjs for the live figures.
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
/** A number with only d digits. @param {number} x @param {number} d */
export const round = (x, d) => Number(x.toPrecision(d));
/** √(n+1) − √n on a machine with d digits: both roots, their difference, 1 / (sum of the roots), and the true value. @param {number} n @param {number} d */
export const twoWays = (n, d) => { const a = round(Math.sqrt(n + 1), d), b = round(Math.sqrt(n), d); return { a, b, minus: Number((a - b).toFixed(Math.max(0, d - 1 - Math.floor(Math.log10(a))))), sum: round(1 / round(a + b, d), d), exact: 1 / (Math.sqrt(n + 1) + Math.sqrt(n)) }; };
/** The number of correct digits. @param {number} x @param {number} y @param {number} d */
export const good = (x, y, d) => (x === y ? d : Math.max(0, Math.min(d, Math.floor(-Math.log10(Math.abs(x - y) / Math.abs(y)) + 1e-9))));
export const cubic = (/** @type {number} */ x) => x ** 3 - 2 * x + 2;
export const slope = (/** @type {number} */ x) => 3 * x * x - 2;
/** The zero of x³ − 2x + 2. */
export const ZERO = -1.7692923542386314;
/** The first n steps of Newton's method. @param {number} x @param {number} n */
export const newton = (x, n) => { const X = [x]; for (let k = 0; k < n; k += 1) X.push(X[k] - cubic(X[k]) / slope(X[k])); return X; };
/** @type {Record<string, { f: (x: number) => number, exact: number }>} */
export const INTEGRANDS = { '3': { f: (x) => x ** 3, exact: 1 / 4 }, '4': { f: (x) => x ** 4, exact: 1 / 5 }, r: { f: (x) => Math.sqrt(Math.max(0, x)), exact: 2 / 3 } };
/** The rule with trapezoids or with parabolas on n equal pieces of [0, 1]. @param {(x: number) => number} f @param {number} n @param {boolean} para */
export const rule = (f, n, para) => range(0, n - 1).reduce((s, i) => s + (para ? (f(i / n) + 4 * f((i + 0.5) / n) + f((i + 1) / n)) / 6 : (f(i / n) + f((i + 1) / n)) / 2), 0) / n;
/** The explicit scheme for the heat equation after n steps, from a single 1 in the middle of 15 places. @param {number} l @param {number} n */
export const heat = (l, n) => { let u = range(0, 14).map((i) => (i === 7 ? 1 : 0)); for (let k = 0; k < n; k += 1) u = u.map((x, i) => x + l * ((u[i - 1] ?? 0) - 2 * x + (u[i + 1] ?? 0))); return u; };
/** The energy ½∫v′² − 8∫v of the broken line with the heights c at ¼, ½, ¾. @param {number[]} c */
export const energy = (c) => { const v = [0, ...c, 0]; return range(0, 3).reduce((s, i) => s + 2 * (v[i + 1] - v[i]) ** 2 - (v[i] + v[i + 1]), 0); };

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
  // Where do the digits go?
  digits: {
    height: 300, last: 250,
    desc: 'Four numbers written in digits, some digits right and some wrong.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const K = slider(fig, 'nq-n', 2, () => change()), D = slider(fig, 'nq-d', 8, () => change()); const change = () => { goals.update(); draw(); }; const W = () => twoWays(10 ** K.v, D.v), bad = () => good(W().minus, W().exact, D.v), ok = () => good(W().sum, W().exact, D.v);
      function draw() {
        K.show(big(10 ** K.v)); D.show(String(D.v)); fig.clear(); frame(P, 142, 126); const w = W(), rows = /** @type {[string, number, number][]} */ ([['√(n+1)', w.a, D.v], ['√n', w.b, D.v], ['first way: difference', w.minus, bad()], ['second way: 1/sum', w.sum, ok()]]); rows.forEach(([name, x, n], i) => { const y = 92 - 56 * i, s = x === 0 ? '0' : x.toPrecision(D.v).includes('e') ? x.toFixed(D.v + 4).slice(0, D.v + 6) : x.toPrecision(D.v); P.text([-128, y + 12], name, { ...SMALL, 'font-size': 14, 'text-anchor': 'start', fill: 'var(--ink)' }, 0, 5); let seen = 0, on = false; [...s].forEach((c, k) => { if (/[1-9]/.test(c)) on = true; if (on && c !== '.') seen += 1; P.text([-122 + 13 * k, y - 10], c, { ...NUM, 'font-size': 18, fill: i < 2 ? 'var(--ink)' : paint(!on || seen <= n ? 'green' : 'pink') }, 0, 6); }); });
        const l = lines(fig, 312); l(48, 'correct digits', BOLD); l(72, `first way: ${bad()}`, bold(bad() < D.v - 2 ? 'pink' : 'green')); l(96, `second way: ${ok()}`, bold('green'));
      }
      const start = () => { K.v = 2; D.v = 8; };
      const goals = fig.goals({
        state: () => [K.v, D.v],
        targets: [
          { goal: 'Make the first way give $0$.', setup: start, check: () => (W().minus === 0 || `the first way still gives $${bad()}$ correct digits.`), why: 'For example $n=10^8$ with $8$ digits. Both roots are rounded to the same number.' },
          { goal: 'Take $n=10^4$, and get at least $5$ correct digits with the first way.', setup: start, check: () => (K.v !== 4 ? 'take $n=10^4$.' : bad() >= 5 || `there are $${bad()}$ correct digits.`), why: 'We need about ten digits for the roots. The first five of them are equal and disappear.' },
          { goal: 'Make the second way wrong by more than $1\\%$.', setup: start, impossible: true, check: () => (`it gives $${ok()}$ correct digits.`), why: 'The second way rounds four times, and no two numbers that are almost equal are subtracted. Each rounding changes the result by at most $0.05\\%$, already with $4$ digits.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the jump along the tangent lead to the zero?
  newton: {
    height: 300, last: 250,
    desc: 'A curve with a few of its tangents, and points that jump along the line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'nq-x', 15, () => change()), N = slider(fig, 'nq-k', 1, () => change()); const change = () => { goals.update(); draw(); }; const X = () => newton(A.v / 10, N.v), end = () => /** @type {number} */ (X().at(-1)), err = () => Math.abs(end() - ZERO);
      function draw() {
        A.show(neg(A.v / 10)); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const u = 44, v = 11, sh = 22, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([sh + u * x, v * y]), W = 139, H = 123, seg = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {any} */ st) => { let lo = 0, hi = 1; [[a[0], b[0] - a[0], W], [a[1], b[1] - a[1], H]].forEach(([p, d, m]) => { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > m) hi = -1; return; } const s = [(-m - p) / d, (m - p) / d].sort((x, y) => x - y); lo = Math.max(lo, s[0]); hi = Math.min(hi, s[1]); }); if (hi > lo) P.path([[a[0] + lo * (b[0] - a[0]), a[1] + lo * (b[1] - a[1])], [a[0] + hi * (b[0] - a[0]), a[1] + hi * (b[1] - a[1])]], st); };
        P.path([[-W, 0], [W, 0]], { stroke: paint('mute') }); P.path(range(-400, 300).map((i) => i / 100).map((x) => at(x, cubic(x))).filter((p) => Math.abs(p[0]) < W && Math.abs(p[1]) < H), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 }); const x = X(); x.slice(0, -1).forEach((t, i) => { seg(at(t, 0), at(t, cubic(t)), { stroke: paint('mute'), 'stroke-dasharray': '4 4' }); seg(at(t, cubic(t)), at(x[i + 1], 0), { stroke: paint('yellow'), 'stroke-width': 1.8 }); }); P.dot(at(ZERO, 0), 8, paint('green')); x.forEach((t, i) => { const p = at(t, 0); if (Math.abs(p[0]) < W - 6) P.dot(p, i === x.length - 1 ? 6 : 4, paint('yellow')); });
        const l = lines(fig, 312); l(48, `x${'₀₁₂₃₄₅₆₇₈'[N.v]} = ${neg(Number(end().toFixed(6)))}`, bold('yellow')); l(72, `distance to the zero:`, START); l(94, err() < 1e-15 ? 'less than 10⁻¹⁵' : err() < 1e-3 ? `about 10${sup(Math.round(Math.log10(err())))}` : dec(err(), 4), bold('green'));
      }
      const start = () => { A.v = 15; N.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, N.v],
        targets: [
          { goal: 'Get closer than $10^{-6}$ to the zero.', setup: start, check: () => (err() < 1e-6 || 'the distance is still larger.'), why: 'For example $x_0=-2$ and three steps. Near the zero the number of correct digits doubles in each step.' },
          { goal: 'Find a start to which the method comes back after two steps.', setup: start, check: () => (N.v === 2 && Math.abs(end() - A.v / 10) < 1e-9 || (N.v !== 2 ? 'do exactly two steps.' : 'it does not come back.')), why: 'From $0$ the tangent leads to $1$, and from $1$ back to $0$. The method goes around forever and never finds the zero.' },
          { goal: 'Start at $-2$ or further to the left, and get to a point on the right side of the zero.', setup: start, impossible: true, check: () => (A.v > -20 ? 'start at $-2$ or further to the left.' : 'the point is not on the right side.'), why: 'To the left of the zero the curve is increasing and bends downwards, so it lies below each of its tangents. Therefore the tangent reaches the line before the curve does. The points come closer, but always from the left.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How fast does the error fall?
  area: {
    height: 300, last: 250,
    desc: 'The area under a curve, covered by pieces.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let f = '4', r = 't'; const N = slider(fig, 'nq-p', 1, () => change()); const change = () => { goals.update(); draw(); }; const G = () => INTEGRANDS[f], val = (/** @type {number} */ n) => rule(G().f, n, r === 's'), err = (/** @type {number} */ n) => { const e = val(n) - G().exact; return Math.abs(e) < 1e-14 ? 0 : e; }, ratio = () => (err(2 * N.v) === 0 ? 0 : err(N.v) / err(2 * N.v)), showF = fig.choice('nq-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), showR = fig.choice('nq-r', () => r, (/** @type {string} */ v) => { r = v; change(); });
      function draw() {
        N.show(String(N.v)); showF(); showR(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-118 + 236 * x, -104 + 208 * y]), g = G().f, n = N.v, para = (/** @type {number} */ i, /** @type {number} */ t) => { const a = g(i / n), m = g((i + 0.5) / n), b = g((i + 1) / n); return r === 's' ? a * (1 - t) * (1 - 2 * t) + 4 * m * t * (1 - t) + b * t * (2 * t - 1) : a + (b - a) * t; }; for (const i of range(0, n - 1)) { const top = range(0, 12).map((k) => at((i + k / 12) / n, para(i, k / 12))); P.path([at(i / n, 0), ...top, at((i + 1) / n, 0)], { close: 1, fill: wash('yellow', 30), stroke: paint('yellow'), 'stroke-width': 1.4 }); } P.path(range(0, 100).map((i) => at((i / 100) ** 2, g((i / 100) ** 2))), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 }); P.path([at(0, 0), at(1, 0)], { stroke: paint('mute') }); P.text([at(0, 0)[0], -118], '0', SMALL, 0, 4); P.text([at(1, 0)[0], -118], '1', SMALL, 0, 4);
        const l = lines(fig, 312), e = err(n), show = (/** @type {number} */ x) => (x === 0 ? '0' : Math.abs(x) >= 1e-4 ? dec(x, 5).replace('-', '−') : `about ${x < 0 ? '−' : ''}10${sup(Math.round(Math.log10(Math.abs(x))))}`); l(48, `area: ${dec(val(n), 5)}`, bold('yellow')); l(72, `error: ${show(e)}`, bold('pink')); if (e !== 0) { l(108, `with ${2 * n} pieces the error`, START); l(130, `is ${dec(ratio(), 1)} times smaller`, BOLD); }
      }
      const start = () => { f = '4'; r = 't'; N.v = 1; };
      const goals = fig.goals({
        state: () => [f === '3' ? 3 : f === '4' ? 4 : 5, r === 's' ? 1 : 0, N.v],
        targets: [
          { goal: 'Get the error $0$.', setup: start, check: () => (err(N.v) === 0 || 'there is an error.'), why: 'Parabolas give the exact area under $x^3$, even with a single piece. The errors in the left half and in the right half cancel.' },
          { goal: 'Make twice as many pieces divide the error by $16$.', setup: start, check: () => (Math.abs(ratio() - 16) < 0.05 || `the error is divided by $${dec(ratio(), 1)}$.`), why: 'Parabolas for $x^4$. The error is a number times $n^{-4}$. For $\\sqrt x$ this fails, because the curve is vertical at $0$.' },
          { goal: 'Cover $x^4$ with trapezoids so that their area is too small.', setup: start, impossible: true, check: () => (f !== '4' ? 'take $x^4$.' : r !== 't' ? 'take trapezoids.' : 'the area is too large.'), why: 'The curve of $x^4$ bends upwards. So each straight line between two of its points lies above the curve.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far does the solution move?
  lines: {
    height: 300, last: 250,
    desc: 'Two lines that cross at a small or a large angle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'nq-a', 5, () => change()), S = slider(fig, 'nq-s', 1, () => change()); const change = () => { goals.update(); draw(); }; const phi = () => (Math.PI * A.v) / 18, move = () => S.v / 10 / Math.sin(phi());
      function draw() {
        A.show(`${10 * A.v}°`); S.show(dec(S.v / 10, 1)); fig.clear(); frame(P, 142, 126); const k = 70, u = [Math.cos(phi()), Math.sin(phi())], n = [u[1], -u[0]], line = (/** @type {number} */ x, /** @type {any} */ st) => { const t = Math.min(122 / Math.max(u[1], 1e-9), ...[138 - k * x, 138 + k * x].map((w) => w / Math.max(u[0], 1e-9))); const t1 = Math.min(122 / u[1], (138 - k * x) / Math.max(u[0], 1e-9)), t2 = Math.min(122 / u[1], (138 + k * x) / Math.max(u[0], 1e-9)); if (t > 0) P.path([[k * x + t1 * u[0], t1 * u[1]], [k * x - t2 * u[0], -t2 * u[1]]], st); }; P.path([[-138, 0], [138, 0]], { stroke: paint('blue'), 'stroke-width': 2.6 }); line(0, { stroke: paint('mute'), 'stroke-dasharray': '5 5', 'stroke-width': 2 }); line(move(), { stroke: paint('yellow'), 'stroke-width': 2.6 }); if (S.v) P.path([[0, 0], [(k * S.v * n[0]) / 10, (k * S.v * n[1]) / 10]], { stroke: paint('pink'), 'stroke-width': 5 }); P.dot([0, 0], 6, paint('mute')); P.dot([k * move(), 0], 7, paint('green'));
        const l = lines(fig, 312); l(48, `shift of the line: ${dec(S.v / 10, 1)}`, bold('pink')); l(72, `shift of the solution: ${dec(move(), 2)}`, bold('green')); l(108, `condition number: ${dec(1 / Math.tan(phi() / 2), 1)}`, BOLD);
      }
      const start = () => { A.v = 5; S.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, S.v],
        targets: [
          { goal: 'Shift the line by $0.1$, and the solution by more than $0.5$.', setup: start, check: () => (S.v !== 1 ? 'shift the line by $0.1$.' : move() > 0.5 || `the solution moves by $${dec(move(), 2)}$.`), why: 'The lines have to be almost parallel, with an angle of $10^\\circ$. The old solution still fits both equations up to $0.1$, but it is far from the new one.' },
          { goal: 'Shift the line by $0.3$, and the solution by less than $0.31$.', setup: start, check: () => (S.v !== 3 ? 'shift the line by $0.3$.' : move() < 0.31 || `the solution moves by $${dec(move(), 2)}$.`), why: 'The lines have to be almost perpendicular. Then the condition number is near $1$.' },
          { goal: 'Shift the line by $0.1$ or more, and the solution by less than the line.', setup: start, impossible: true, check: () => (S.v < 1 ? 'shift the line.' : 'the solution moves at least as far.'), why: 'The new solution lies on the shifted line, and the old one on the line before. The distance of two points on parallel lines is at least the distance of the lines.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does the calculation explode?
  steps: {
    height: 300, last: 250,
    desc: 'Fifteen bars that show the temperature along a rod.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const L = slider(fig, 'nq-l', 12, () => change()), N = slider(fig, 'nq-t', 0, () => change()); const change = () => { goals.update(); draw(); }; const U = () => heat(L.v / 20, N.v), top = () => Math.max(...U()), low = () => Math.min(...U());
      function draw() {
        L.show(dec(L.v / 20, 2)); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const cap = (/** @type {number} */ x) => Math.max(-62, Math.min(150, 130 * x)); P.path([[-138, -50], [138, -50]], { stroke: paint('mute') }); U().forEach((x, i) => { const a = -131 + 17.6 * i, y = cap(x); if (Math.abs(y) > 0.3) P.path(corners(a, y > 0 ? -50 : -50 + y, 15, Math.abs(y)), { close: 1, fill: paint(x < 0 ? 'pink' : 'yellow'), stroke: 'none' }); });
        const l = lines(fig, 312), f = (/** @type {number} */ x) => (Math.abs(x) > 999 ? `${x < 0 ? '−' : ''}${big(Math.round(Math.abs(x)))}` : dec(x, 3).replace('-', '−')); l(48, `largest: ${f(top())}`, bold('yellow')); l(72, `smallest: ${f(low())}`, bold(low() < 0 ? 'pink' : 'yellow')); if (top() > 1.5 || low() < -0.5) l(108, 'the bars leave the picture', START);
      }
      const start = () => { L.v = 12; N.v = 0; };
      const goals = fig.goals({
        state: () => [L.v, N.v],
        targets: [
          { goal: 'Make a temperature below $0$.', setup: start, check: () => (low() < -1e-12 || 'no temperature is below $0$.'), why: '$\\lambda=0.6$ and one step. In the middle we get $1-2\\lambda=-0.2$. Real heat never does this.' },
          { goal: 'Get all temperatures between $0$ and $0.2$.', setup: start, check: () => (low() < -1e-12 ? 'some temperature is below $0$.' : top() <= 0.2 || `the largest temperature is $${dec(top(), 2)}$.`), why: 'For example $\\lambda=0.25$ and ten steps. Smaller steps in time need more steps, but they are safe.' },
          { goal: 'Take $\\lambda\\le\\frac12$, and get a temperature above $1$.', setup: start, impossible: true, check: () => (L.v > 10 ? 'take $\\lambda\\le\\frac12$.' : 'no temperature is above $1$.'), why: 'The new value is $(1-2\\lambda)\\,u_j+\\lambda\\,u_{j-1}+\\lambda\\,u_{j+1}$. For $\\lambda\\le\\frac12$ these weights are not negative, and their sum is $1$. So it is a mean, and a mean never exceeds the largest value.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which broken line is the best one?
  energy: {
    height: 300, last: 250,
    desc: 'A curve, and a broken line with three corners.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'nq-u', 1, () => change()), B = slider(fig, 'nq-v', 1, () => change()), C = slider(fig, 'nq-w', 1, () => change()); const change = () => { goals.update(); draw(); }; const c = () => [A.v / 4, B.v / 4, C.v / 4], E = () => energy(c());
      function draw() {
        [A, B, C].forEach((s) => s.show(String(s.v / 4))); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-122 + 244 * x, -96 + 136 * y]); P.path([at(0, 0), at(1, 0)], { stroke: paint('mute') }); P.path(range(0, 60).map((i) => at(i / 60, (4 * i * (60 - i)) / 3600)), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 }); const v = [0, ...c(), 0]; P.path(v.map((y, i) => at(i / 4, y)), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); v.slice(1, 4).forEach((y, i) => P.dot(at((i + 1) / 4, y), 6, paint('yellow'))); ['0', '¼', '½', '¾', '1'].forEach((s, i) => P.text([at(i / 4, 0)[0], -114], s, SMALL, 0, 4));
        const l = lines(fig, 312); l(48, `energy: ${dec(E(), 3).replace('-', '−')}`, bold('yellow')); l(72, 'energy of the curve: −2.667', bold('blue'));
      }
      const start = () => { A.v = 1; B.v = 1; C.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Find the broken line with the smallest energy.', setup: start, check: () => (E() < -2.49 || `the energy is $${dec(E(), 3)}$, and it can be smaller.`), why: '$\\frac34$, $1$ and $\\frac34$, with the energy $-2.5$. In one dimension the best broken line even meets the curve at its corners.' },
          { goal: 'Get the energy $-2.25$ with three equal heights.', setup: start, check: () => (A.v !== B.v || B.v !== C.v ? 'make the three heights equal.' : Math.abs(E() + 2.25) < 1e-9 || `the energy is $${dec(E(), 3)}$.`), why: 'All heights are $\\frac34$. This is the best broken line with equal heights, but not the best of all.' },
          { goal: 'Get an energy below that of the blue curve.', setup: start, impossible: true, check: () => (`the energy is $${dec(E(), 3)}$.`), why: 'The blue curve is the solution, and it has the smallest energy of all functions that are $0$ at both ends. The broken lines are some of these functions.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
