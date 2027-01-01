// ABOUTME: The figures of the page on wavelets: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/wavelet-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), sum = (/** @type {number[]} */ v) => v.reduce((s, x) => s + x, 0);
/** The signals of the first figure on the interval from 0 to 1. @param {string} k @param {number} x */
export const signal = (k, x) => (k === 'bump' ? Math.exp(-20 * (x - 0.5) ** 2) : x < (k === 'a' ? 3 / 8 : 1 / 3) ? 0.9 : 0.2);
/** The means of a signal on 2^j equal pieces, and the distance (root of the mean square) from the signal. @param {string} k @param {number} j */
export const means = (k, j) => { const n = 6144, c = n / 2 ** j, v = range(0, n - 1).map((i) => signal(k, (i + 0.5) / n)), m = range(0, 2 ** j - 1).map((i) => sum(v.slice(i * c, (i + 1) * c)) / c), e = Math.sqrt(sum(v.map((x, i) => (x - m[Math.floor(i / c)]) ** 2)) / n); return { m, error: e < 1e-9 ? 0 : e }; };
/** Haar coefficients of a jump from 0 to 1 at the place a/32: for each level 0, …, 4 the list of its cells. @param {number} a */
export const jump = (a) => range(0, 4).map((j) => range(0, 2 ** j - 1).map((k) => { const w = 2 ** -j, F = (/** @type {number} */ p, /** @type {number} */ q) => Math.max(0, q - Math.max(p, a / 32)); return 2 ** (j / 2) * (F(k * w, (k + 0.5) * w) - F((k + 0.5) * w, (k + 1) * w)); }));
/** The four numbers of an orthonormal filter with the angle t in degrees. @param {number} t */
export const filter = (t) => { const c = Math.cos((t * Math.PI) / 180), s = Math.sin((t * Math.PI) / 180), d = 2 * Math.SQRT2; return [1 - c + s, 1 + c + s, 1 + c - s, 1 - c - s].map((x) => x / d); };
/** The second moment of the difference filter: 0 if straight lines give no details. @param {number[]} h */
export const lineMoment = (h) => h.reduce((s, x, n) => s + (n % 2 ? -n * x : n * x), 0);
/** Six steps towards the solution of φ(x) = √2 Σ h_n φ(2x − n), from a box. The values on the cells of width 1/64. @param {number[]} h */
export const scaling = (h) => { let v = [1]; for (let i = 1; i <= 6; i++) { const w = Array(3 * 2 ** i).fill(0), s = 2 ** (i - 1); h.forEach((c, n) => v.forEach((y, k) => { const q = k + n * s; if (q < w.length) w[q] += Math.SQRT2 * c * y; })); v = w; } return v; };
/** One number for the mean, one for the coarse difference and two for the fine ones. @param {number[]} s */
export const pyramid = (s) => { const a = [(s[0] + s[1]) / 2, (s[2] + s[3]) / 2]; return [(a[0] + a[1]) / 2, (a[0] - a[1]) / 2, (s[0] - s[1]) / 2, (s[2] - s[3]) / 2]; };
/** Sixteen values of a jump at a or of a wave with the frequency a. @param {string} k @param {number} a */
export const sixteen = (k, a) => range(0, 15).map((i) => (k === 'jump' ? +(i >= a) : Math.cos((2 * Math.PI * a * i) / 16)));
export const haar = (/** @type {number[]} */ v) => { let a = v; /** @type {number[]} */ let d = []; while (a.length > 1) { const n = range(0, a.length / 2 - 1); d = [...n.map((i) => (a[2 * i] - a[2 * i + 1]) / Math.SQRT2), ...d]; a = n.map((i) => (a[2 * i] + a[2 * i + 1]) / Math.SQRT2); } return [...a, ...d]; };
export const fourier = (/** @type {number[]} */ v) => v.map((_, k) => Math.hypot(sum(v.map((x, i) => x * Math.cos((2 * Math.PI * k * i) / 16))), sum(v.map((x, i) => x * Math.sin((2 * Math.PI * k * i) / 16)))) / 4);
export const many = (/** @type {number[]} */ v) => v.filter((x) => Math.abs(x) > 1e-9).length;
const WAVES = [3, -5, 2, 6, -4, 1, -3, 5, -6, 4, -1, 2, -2, 6, -5, 3, 1, -4, 5, -2, 4, -6, 2, -3, 6, -1, -5, 3, -2, 4, -4, 1];
/** A signal with two jumps, with noise of the size s, and the same after all details below the limit t are removed. @param {number} s @param {number} t */
export const clean = (s, t) => { const f = range(0, 31).map((i) => (i < 8 ? 1 : i < 20 ? 4 : 2)), y = f.map((x, i) => x + (s * WAVES[i]) / 10), c = haar(y), d = c.map((x, i) => (i && Math.abs(x) < t ? 0 : x)); let a = [d[0]]; for (let n = 1; n < 32; n *= 2) a = a.flatMap((x, i) => [(x + d[n + i]) / Math.SQRT2, (x - d[n + i]) / Math.SQRT2]); const e = (/** @type {number[]} */ v) => Math.sqrt(sum(v.map((x, i) => (x - f[i]) ** 2)) / 32); return { f, y, a, left: d.slice(1).filter((x) => Math.abs(x) > 1e-9).length, before: e(y), after: e(a) }; };
const SAMPLES = /** @type {Record<string, number[]>} */ ({ line: range(0, 8).map((i) => 2 * i - 8), bow: range(0, 8).map((i) => 8 - (i - 4) ** 2), rough: [3, -4, 5, 1, -6, 2, 6, -3, 0] });
/** Nine numbers; the odd ones are predicted from their neighbours: from the left one alone, or by the mean of both. @param {string} k @param {string} p @param {boolean} whole */
export const lift = (k, p, whole) => { const s = SAMPLES[k], r = (/** @type {number} */ x) => (whole ? Math.floor(x) : x), even = [0, 2, 4, 6, 8].map((i) => s[i]), guess = [0, 1, 2, 3].map((i) => (p === 'left' ? even[i] : r((even[i] + even[i + 1]) / 2))), d = guess.map((g, i) => s[2 * i + 1] - g), up = (/** @type {number} */ i) => r(((d[i - 1] ?? d[i]) + (d[i] ?? d[i - 1])) / 4), a = even.map((x, i) => x + up(i)), e = a.map((x, i) => x - up(i)), o = d.map((x, i) => x + (p === 'left' ? e[i] : r((e[i] + e[i + 1]) / 2))); return { s, guess, d, a, back: range(0, 8).map((i) => (i % 2 ? o[(i - 1) / 2] : e[i / 2])) }; };
/** The products of the filter (a, b, c, b, a)/8 with the shifted filters (1, 2, 1)/2: without a shift, and with a shift by two places. @param {number} a @param {number} b @param {number} c */
export const pair = (a, b, c) => [(2 * b + 2 * c) / 16, (2 * a + b) / 16];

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
  // How many pieces do we need?
  coarse: {
    height: 300, last: 250,
    desc: 'A graph with a step function.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'bump'; const J = slider(fig, 'wt-j', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('wt-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), X = () => means(k, J.v);
      function draw() {
        seen1(); J.show(String(J.v)); fig.clear(); frame(P, 142, 126); const x = X(), n = 2 ** J.v, X0 = (/** @type {number} */ t) => -128 + 256 * t, Y = (/** @type {number} */ v) => -88 + 185 * v; P.path([[-136, Y(0)], [136, Y(0)]], { stroke: paint('mute') }); x.m.forEach((v, i) => P.path(corners(X0(i / n), Y(0), 256 / n, Math.max(0.5, Y(v) - Y(0))), { close: 1, fill: wash('yellow', 30), stroke: paint('yellow'), 'stroke-width': n > 32 ? 1 : 1.6 })); if (k === 'bump') P.path(range(0, 100).map((i) => /** @type {Pt} */ ([X0(i / 100), Y(signal(k, i / 100))])), { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); else { const c = k === 'a' ? 3 / 8 : 1 / 3; P.path([[X0(0), Y(0.9)], [X0(c), Y(0.9)], [X0(c), Y(0.2)], [X0(1), Y(0.2)]], { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); } P.text([X0(0), -106], '0', { ...SMALL, 'font-size': 14 }, 0, 5); P.text([X0(1), -106], '1', { ...SMALL, 'font-size': 14 }, 0, 5);
        const l = lines(fig, 312); l(48, `pieces: ${n}`, bold('yellow')); l(82, `distance: ${x.error ? dec(x.error, 4) : '0'}`, bold(x.error ? 'pink' : 'green'));
      }
      const start = () => { k = 'bump'; J.v = 1; };
      const goals = fig.goals({
        state: () => [['bump', 'a', 'b'].indexOf(k), J.v],
        targets: [
          { goal: 'Get the distance $0$.', setup: start, check: () => (X().error === 0 || `the distance is $${dec(X().error, 4)}$.`), why: 'The jump at $\\frac38$ with at least $8$ pieces. Then it lies on the border of two pieces.' },
          { goal: 'Take the bump, and get a distance below $0.03$.', setup: start, check: () => (k !== 'bump' ? 'take the bump.' : X().error < 0.03 || `the distance is $${dec(X().error, 4)}$.`), why: '$32$ pieces. Each doubling makes the distance about half as large.' },
          { goal: 'Take the jump at $\\frac13$, and get the distance $0$.', setup: start, impossible: true, check: () => (k !== 'b' ? 'take the jump at $\\frac13$.' : `the distance is $${dec(X().error, 4)}$.`), why: 'The borders are $\\frac k{2^j}$, and none of them is $\\frac13$. But the distance goes to $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which details see a jump?
  jump: {
    height: 300, last: 250,
    desc: 'A jump above five rows of cells.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'wt-a', 11, () => change()); const change = () => { goals.update(); draw(); }; const X = () => jump(A.v), n = () => many(X().flat());
      function draw() {
        A.show(`${frac(A.v, 32)}`); fig.clear(); frame(P, 142, 126); const x = X(), X0 = (/** @type {number} */ t) => -128 + 256 * t, a = A.v / 32; P.path([[X0(0), 62], [X0(a), 62], [X0(a), 108], [X0(1), 108]], { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); P.path([[X0(a), 50], [X0(a), -114]], { stroke: paint('blue'), 'stroke-dasharray': '4 5', 'stroke-width': 1.5 }); x.forEach((row, j) => row.forEach((v, k) => { const w = 256 / row.length, on = Math.abs(v) > 1e-9; P.path(corners(X0(0) + k * w, 16 - 32 * j, w - 1.5, 28), { close: 1, fill: on ? wash('yellow', Math.round(30 + 60 * Math.min(1, 2.2 * Math.abs(v)))) : 'none', stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 2 : 1 }); }));
        const l = lines(fig, 312); l(48, `details that are not 0: ${n()}`, bold('yellow')); l(70, 'of 31', START);
      }
      const start = () => { A.v = 11; };
      const goals = fig.goals({
        state: () => [A.v],
        targets: [
          { goal: 'Place the jump so that exactly one detail is not $0$.', setup: start, check: () => (n() === 1 || `there are $${n()}$.`), why: 'At $\\frac12$. In all smaller cells the signal is constant.' },
          { goal: 'Place the jump so that exactly three details are not $0$.', setup: start, check: () => (n() === 3 || `there are $${n()}$.`), why: 'At an odd multiple of $\\frac18$. Only cells that are longer than $\\frac18$ contain it in their inside.' },
          { goal: 'Place the jump so that two details in the same row are not $0$.', setup: start, impossible: true, check: () => ('at most one in each row is not $0$.'), why: 'The cells of a row do not overlap. So the jump lies inside at most one of them, and all others see a constant.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which four numbers give a smooth curve?
  filter: {
    height: 300, last: 250,
    desc: 'A curve over the interval from 0 to 3.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const T = slider(fig, 'wt-t', 12, () => change()); const change = () => { goals.update(); draw(); }; const t = () => 10 * T.v, h = () => filter(t()), z = (/** @type {number} */ x) => Math.abs(x) < 1e-9, line = () => z(lineMoment(h()));
      function draw() {
        T.show(`${t()}°`); fig.clear(); frame(P, 142, 126); const v = scaling(h()), X0 = (/** @type {number} */ x) => -126 + 84 * x, Y = (/** @type {number} */ y) => -40 + 62 * y; P.path([[-136, Y(0)], [136, Y(0)]], { stroke: paint('mute') }); for (const i of [0, 1, 2, 3]) P.text([X0(i), -113], String(i), { ...SMALL, 'font-size': 14 }, 0, 5); let run = /** @type {Pt[]} */ ([]); const end = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint(line() ? 'green' : 'blue'), 'stroke-width': 2.4 }); run = []; }; v.forEach((y, i) => { if (Y(y) > 121 || Y(y) < -100) end(); else run.push([X0(i / 64), Y(y)], [X0((i + 1) / 64), Y(y)]); }); end();
        const l = lines(fig, 312); h().forEach((x, i) => l(48 + 22 * i, `h${'₀₁₂₃'[i]} = ${dec(z(x) ? 0 : x, 3)}`, START)); l(148, line() ? 'lines give no details' : 'lines give details', bold(line() ? 'green' : 'pink'));
      }
      const start = () => { T.v = 12; };
      const goals = fig.goals({
        state: () => [T.v],
        targets: [
          { goal: 'Get the box: $h_2=h_3=0$.', setup: start, check: () => ((z(h()[2]) && z(h()[3])) || 'one of these numbers is not $0$.'), why: 'The angle $90^\\circ$. Then $h_0=h_1=\\frac1{\\sqrt2}$, and this is the wavelet of Haar.' },
          { goal: 'Let lines give no details.', setup: start, check: () => (line() || 'lines still give details.'), why: 'The angle $60^\\circ$ or its mirror image $300^\\circ$. This is the filter of Daubechies with four numbers. Its curve is continuous.' },
          { goal: 'Get a symmetric filter, $h_0=h_3$ and $h_1=h_2$, with four numbers other than $0$.', setup: start, impossible: true, check: () => (!z(h()[0] - h()[3]) || !z(h()[1] - h()[2]) ? 'the filter is not symmetric.' : 'two of the numbers are $0$.'), why: 'Shifted by two places, the filter must be orthogonal to itself: $h_0h_2+h_1h_3=0$. For a symmetric filter this is $2h_0h_1=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we go back from the differences?
  pyramid: {
    height: 300, last: 250,
    desc: 'Four numbers above, and their means and differences below.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'wt-p', 4, () => change()), B = slider(fig, 'wt-q', 2, () => change()), C = slider(fig, 'wt-r', 1, () => change()), D = slider(fig, 'wt-s', 5, () => change()); const change = () => { goals.update(); draw(); }; const s = () => [A.v, B.v, C.v, D.v], X = () => pyramid(s());
      function draw() {
        [A, B, C, D].forEach((v) => v.show(String(v.v))); fig.clear(); frame(P, 142, 126); const x = X(), v = s(), a = [(v[0] + v[1]) / 2, (v[2] + v[3]) / 2], at = (/** @type {number} */ c, /** @type {number} */ r) => /** @type {Pt} */ ([-96 + 64 * c, 92 - 76 * r]), t = (/** @type {number} */ q) => neg(Math.round(100 * q) / 100), box = (/** @type {Pt} */ p, /** @type {number} */ q, /** @type {string} */ c) => { P.path(corners(p[0] - 27, p[1] - 15, 54, 30), { close: 1, fill: wash(c, 40), stroke: paint(c), 'stroke-width': 1.8 }); P.text(p, t(q), { ...NUM, 'font-size': 17 }, 0, 5); }, join = (/** @type {Pt} */ p, /** @type {Pt} */ q) => P.path([[p[0], p[1] - 15], [q[0], q[1] + 15]], { stroke: paint('line'), 'stroke-width': 2 }); for (const i of [0, 1]) for (const c of [2 * i, 2 * i + 1]) { join(at(c, 0), at(i, 1)); join(at(c, 0), at(2 + i, 1)); } for (const c of [0, 1]) { join(at(c, 1), at(0, 2)); join(at(c, 1), at(1, 2)); } v.forEach((q, i) => box(at(i, 0), q, 'blue')); a.forEach((q, i) => box(at(i, 1), q, 'blue')); box(at(2, 1), x[2], 'yellow'); box(at(3, 1), x[3], 'yellow'); box(at(0, 2), x[0], 'blue'); box(at(1, 2), x[1], 'yellow');
        const l = lines(fig, 312), n = many(x.slice(1)); l(48, `mean: ${t(x[0])}`, bold('blue')); l(70, `coarse difference: ${t(x[1])}`, bold('yellow')); l(92, `fine differences: ${t(x[2])}, ${t(x[3])}`, bold('yellow')); l(126, `differences that are not 0: ${n}`, START);
      }
      const start = () => { A.v = 4; B.v = 2; C.v = 1; D.v = 5; };
      const goals = fig.goals({
        state: () => s(),
        targets: [
          { goal: 'Get the mean $3$ and the coarse difference $1$, with both fine differences $0$.', setup: start, check: () => (X()[2] || X()[3] ? 'a fine difference is not $0$.' : X()[0] !== 3 ? `the mean is $${X()[0]}$.` : X()[1] === 1 || `the coarse difference is $${X()[1]}$.`), why: '$4,4,2,2$. The two means of pairs are $3+1$ and $3-1$.' },
          { goal: 'Let only the second fine difference be other than $0$, with the mean $4$.', setup: start, check: () => (X()[1] || X()[2] || !X()[3] ? 'another difference is not $0$, or this one is.' : X()[0] === 4 || `the mean is $${X()[0]}$.`), why: 'For example $4,4,5,3$. The signal is constant except for the second half.' },
          { goal: 'Let all three differences be $0$, with numbers that are not all equal.', setup: start, impossible: true, check: () => (many(X().slice(1)) ? 'a difference is not $0$.' : 'all four numbers are equal.'), why: 'The first step back gives two equal means, the second one four equal numbers. In general the four results determine the four numbers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Who needs fewer coefficients?
  compare: {
    height: 300, last: 250,
    desc: 'A signal and two rows of bars for its coefficients.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'jump'; const A = slider(fig, 'wt-k', 4, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('wt-g', () => k, (/** @type {string} */ v) => { k = v; change(); }), v = () => sixteen(k, A.v), H = () => many(haar(v())), F = () => many(fourier(v()));
      function draw() {
        seen1(); A.show(String(A.v)); fig.clear(); frame(P, 142, 126); const q = v(), X0 = (/** @type {number} */ i) => -128 + 16 * i, bars = (/** @type {number[]} */ w, /** @type {number} */ y, /** @type {number} */ u, /** @type {string} */ c) => { P.path([[-134, y], [134, y]], { stroke: paint('mute') }); w.forEach((z, i) => { const t = u * Math.abs(z); if (Math.abs(z) > 1e-9) P.path(corners(X0(i) + 2, y, 12, Math.max(2.5, t)), { close: 1, fill: wash(c, 50), stroke: paint(c), 'stroke-width': 1.5 }); }); }; P.path([[-134, 84], [134, 84]], { stroke: paint('line') }); q.forEach((z, i) => P.dot([X0(i) + 8, 84 + 26 * z], 4.5, paint('blue'))); bars(haar(q), -18, 15, 'yellow'); bars(fourier(q), -112, 15, 'green');
        const l = lines(fig, 312); l(48, `Haar: ${H()} of 16 are not 0`, bold('yellow')); l(70, `Fourier: ${F()} of 16 are not 0`, bold('green'));
      }
      const start = () => { k = 'jump'; A.v = 4; };
      const goals = fig.goals({
        state: () => [k === 'jump' ? 0 : 1, A.v],
        targets: [
          { goal: 'Take the wave, and let Fourier need only one coefficient.', setup: start, check: () => (k !== 'wave' ? 'take the wave.' : F() === 1 || `Fourier needs $${F()}$.`), why: '$q=8$: the values are $1,-1,1,-1,\\dots$. For other $q$ there are two: the cosine consists of $e^{2\\pi iqn/16}$ and $e^{-2\\pi iqn/16}$.' },
          { goal: 'Take the jump, and let all $16$ Fourier coefficients be other than $0$.', setup: start, check: () => (k !== 'jump' ? 'take the jump.' : F() === 16 || `there are $${F()}$.`), why: 'Each odd $q$. Haar needs only $5$ then: the mean and one detail on each level.' },
          { goal: 'Take the jump, and let Fourier need fewer coefficients than Haar.', setup: start, impossible: true, check: () => (k !== 'jump' ? 'take the jump.' : `Haar needs $${H()}$ and Fourier $${F()}$.`), why: 'Haar needs at most one detail on each of its four levels, and the mean. The waves of Fourier are spread over the whole signal, so a jump needs at least half of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we remove the noise?
  clean: {
    height: 300, last: 250,
    desc: 'A signal with jumps, and a noisy copy of it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'wt-n', 2, () => change()), T = slider(fig, 'wt-l', 0, () => change()); const change = () => { goals.update(); draw(); }; const t = () => T.v / 4, X = () => clean(S.v, t());
      function draw() {
        S.show(String(S.v)); T.show(dec(t(), 2)); fig.clear(); frame(P, 142, 126); const x = X(), X0 = (/** @type {number} */ i) => -128 + 8 * i, Y = (/** @type {number} */ v) => -92 + 31 * v, stairs = (/** @type {number[]} */ v) => v.flatMap((y, i) => /** @type {Pt[]} */ ([[X0(i), Y(y)], [X0(i + 1), Y(y)]])); P.path([[-136, Y(0)], [136, Y(0)]], { stroke: paint('mute') }); P.path(stairs(x.f), { fill: 'none', stroke: paint('blue'), 'stroke-width': 5, 'stroke-opacity': 0.55 }); x.y.forEach((y, i) => P.dot([X0(i) + 4, Y(y)], 3.4, paint('mute'))); P.path(stairs(x.a), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.2 });
        const l = lines(fig, 312), e = (/** @type {number} */ q) => (q < 1e-9 ? '0' : dec(q, 3)); l(48, `details that are left: ${x.left}`, START); l(70, 'of 31', START); l(104, `error before: ${e(x.before)}`, START); l(126, `error after: ${e(x.after)}`, bold(x.after < x.before / 2 ? 'green' : 'yellow'));
      }
      const start = () => { S.v = 2; T.v = 0; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Take the noise $s=3$, and make the error less than half as large.', setup: start, check: () => (S.v !== 3 ? 'take $s=3$.' : X().after < X().before / 2 || 'the error is still too large.'), why: 'With a limit between $2.25$ and $3$ most details of the noise disappear. The largest details of the signal stay.' },
          { goal: 'Take the noise $s=1$, and choose a limit that makes the error larger than before.', setup: start, check: () => (S.v !== 1 ? 'take $s=1$.' : X().after > X().before || 'the error is not larger.'), why: 'If the limit is too high, details of the signal itself disappear.' },
          { goal: 'Take a noise $s\\ge1$, and get the error $0$.', setup: start, impossible: true, check: () => (S.v < 1 ? 'take $s\\ge1$.' : 'the error is not $0$.'), why: 'The large details that stay contain noise too, and nobody can tell which part of them is noise.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How good is the prediction?
  lift: {
    height: 300, last: 250,
    desc: 'Nine points. The odd ones are compared with a prediction.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'rough', p = 'left', w = 'no'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('wt-d', () => k, (/** @type {string} */ v) => { k = v; change(); }), seen2 = fig.choice('wt-h', () => p, (/** @type {string} */ v) => { p = v; change(); }), seen3 = fig.choice('wt-w', () => w, (/** @type {string} */ v) => { w = v; change(); }), X = () => lift(k, p, w === 'yes'), same = () => X().back.every((x, i) => Math.abs(x - X().s[i]) < 1e-9);
      function draw() {
        seen1(); seen2(); seen3(); fig.clear(); frame(P, 142, 126); const x = X(), X0 = (/** @type {number} */ i) => -112 + 28 * i, Y = (/** @type {number} */ v) => 11.5 * v; P.path([[-136, 0], [136, 0]], { stroke: paint('line') }); for (const i of [0, 1, 2, 3]) P.path(p === 'left' ? [[X0(2 * i), Y(x.s[2 * i])], [X0(2 * i + 1), Y(x.s[2 * i])]] : [[X0(2 * i), Y(x.s[2 * i])], [X0(2 * i + 2), Y(x.s[2 * i + 2])]], { stroke: paint('mute'), 'stroke-dasharray': '5 4', 'stroke-width': 1.8 }); x.guess.forEach((g, i) => { const q = X0(2 * i + 1); if (Math.abs(x.d[i]) > 1e-9) P.path([[q, Y(g)], [q, Y(x.s[2 * i + 1])]], { stroke: paint('yellow'), 'stroke-width': 4 }); ring(P, [q, Y(g)], 7, { stroke: paint('yellow'), 'stroke-width': 2 }); }); x.s.forEach((v, i) => P.dot([X0(i), Y(v)], 5.5, paint(i % 2 ? 'pink' : 'blue')));
        const l = lines(fig, 312), t = (/** @type {number[]} */ v) => v.map((q) => neg(Math.round(100 * q) / 100)).join(', '); l(48, `d: ${t(x.d)}`, bold('yellow')); l(70, `m: ${t(x.a)}`, bold('blue')); l(104, same() ? 'going back: no error' : 'going back: an error', bold(same() ? 'green' : 'pink'));
      }
      const start = () => { k = 'rough'; p = 'left'; w = 'no'; };
      const goals = fig.goals({
        state: () => [['line', 'bow', 'rough'].indexOf(k), p === 'left' ? 0 : 1, w === 'yes' ? 1 : 0],
        targets: [
          { goal: 'Get $d=0$ everywhere.', setup: start, check: () => (many(X().d) === 0 || 'some $d$ is not $0$.'), why: 'The line with the mean of both neighbors. Each point of a line lies in the middle between its neighbors.' },
          { goal: 'Take the mean of both neighbors, and let all $d$ be equal, but not $0$.', setup: start, check: () => (p !== 'mean' ? 'take the mean of both neighbors.' : !many(X().d) ? 'all $d$ are $0$.' : X().d.every((x) => x === X().d[0]) || 'they are different.'), why: 'The parabola: $d=1$ everywhere. Its bend is the same at all places.' },
          { goal: 'Round to whole numbers, and get an error when going back.', setup: start, impossible: true, check: () => (w !== 'yes' ? 'round to whole numbers.' : 'there is no error.'), why: 'When going back, we compute the same prediction from the same numbers and round it in the same way. What was subtracted is added again.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which filters fit together?
  pair: {
    height: 300, last: 250,
    desc: 'Bars for the numbers of two filters.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'wt-x', 1, () => change()), B = slider(fig, 'wt-y', 1, () => change()), C = slider(fig, 'wt-z', 4, () => change()); const change = () => { goals.update(); draw(); }; const X = () => pair(A.v, B.v, C.v), ok = () => X()[0] === 1 && X()[1] === 0;
      function draw() {
        [A, B, C].forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const bars = (/** @type {number[]} */ v, /** @type {number} */ y, /** @type {string} */ c) => { P.path([[-120, y], [120, y]], { stroke: paint('mute') }); v.forEach((z, i) => { const x0 = 44 * (i - (v.length - 1) / 2), t = 5.4 * z; if (z) P.path(corners(x0 - 15, Math.min(y, y + t), 30, Math.abs(t)), { close: 1, fill: wash(c, 50), stroke: paint(c), 'stroke-width': 1.8 }); P.text([x0, z < 0 ? y + 14 : y - 14], neg(z), { ...NUM, 'font-size': 15 }, 0, 5); }); }; bars([4, 8, 4], 60, 'blue'); bars([A.v, B.v, C.v, B.v, A.v], -72, 'yellow');
        const l = lines(fig, 312), x = X(); l(48, `same place: ${dec(x[0], 3)}`, bold(x[0] === 1 ? 'green' : 'pink')); l(70, `shifted by two: ${dec(x[1], 3)}`, bold(x[1] === 0 ? 'green' : 'pink')); l(104, ok() ? 'the filters fit together' : 'the filters do not fit together', BOLD);
      }
      const start = () => { A.v = 1; B.v = 1; C.v = 4; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Take $a=-1$, and let the filters fit together.', setup: start, check: () => (A.v !== -1 ? 'take $a=-1$.' : ok() || 'they do not fit together.'), why: '$b=2$ and $c=6$. This pair is used in the image format JPEG 2000, where nothing may be lost.' },
          { goal: 'Find a filter with $a=0$ that fits.', setup: start, check: () => (A.v ? 'take $a=0$.' : ok() || 'they do not fit together.'), why: '$b=0$ and $c=8$: the filter that only takes every second number. It fits, but it does not calculate any mean.' },
          { goal: 'Let the filters fit together, with $a$, $b$ and $c$ positive.', setup: start, impossible: true, check: () => (A.v <= 0 || B.v <= 0 || C.v <= 0 ? 'take positive numbers.' : 'they do not fit together.'), why: 'The shift by two places demands $2a+b=0$. So $a$ and $b$ have different signs, or both are $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
