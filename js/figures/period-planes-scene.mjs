// ABOUTME: The figures of the page on Hodge theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/period-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** The number a for which 2 Re(a dz) has the periods m along 1 and n along t. @param {number} m @param {number} n @param {Pt} t @returns {Pt} */
export const part = (m, n, t) => [m / 2, (m * t[0] - n) / (2 * t[1])];
/** The energy of the form (1 + u cos 2πx + v sin 2πx) dx on a circle. @param {number} u @param {number} v */
export const energy = (u, v) => 1 + (u * u + v * v) / 2;
/** The Hodge number (p, q) of the product of two curves: the summands. @param {number} g @param {number} h @param {number} p @param {number} q @returns {Pt[]} */
export const product = (g, h, p, q) => { const d = (/** @type {number} */ k, /** @type {number} */ a, /** @type {number} */ b) => (a < 0 || b < 0 || a > 1 || b > 1 ? 0 : a === b ? 1 : k), r = /** @type {Pt[]} */ ([]); for (const a of [0, 1]) for (const b of [0, 1]) if (d(h, p - a, q - b) || (p - a >= 0 && q - b >= 0 && p - a < 2 && q - b < 2)) r.push([d(g, a, b), d(h, p - a, q - b)]); return r; };
/** The weights 0, 1, 2 in the first cohomology of a curve: genus g, d pairs of points glued, r points removed. @param {number} g @param {number} d @param {number} r */
export const weights = (g, d, r) => [d, 2 * g, Math.max(r - 1, 0)];
/** @param {Pt} z @param {Pt} w @returns {Pt} */ export const times = (z, w) => [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]];
/** @param {Pt} z @returns {Pt} */ const root = (z) => { const r = Math.hypot(...z), x = Math.sqrt(Math.max(0, (r + z[0]) / 2)), y = Math.sqrt(Math.max(0, (r - z[0]) / 2)); return [x, z[1] < 0 ? -y : y]; };
/** The mean of Gauss of 1 and z. @param {Pt} z @returns {Pt} */
export const mean = (z) => { let a = /** @type {Pt} */ ([1, 0]), b = z; for (let i = 0; i < 9; i++) { const s = root(times(a, b)), m = /** @type {Pt} */ ([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); a = m; b = s[0] * m[0] + s[1] * m[1] < 0 ? [-s[0], -s[1]] : s; } return a; };
/** The quotient of the periods of y² = x(x - 1)(x - s) for s = r e^(2πiu), continued from u = 0. @param {number} r @param {number} u  from 0 to 1 @returns {Pt} */
export const period = (r, u) => { const w = 2 * Math.PI * (u > 0.5 ? u - 1 : u), s = /** @type {Pt} */ ([r * Math.cos(w), r * Math.sin(w)]), a = mean(root([1 - s[0], -s[1]])), b = mean(root(s)), n = b[0] ** 2 + b[1] ** 2, q = times(a, [b[0] / n, -b[1] / n]); return [-q[1] + (u > 0.5 ? 2 : 0), q[0]]; };
/** How often a closed polygon goes around 0; null if it meets 0. @param {Pt[]} L @returns {number | null} */
export const winding = (L) => { let t = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], c = p[0] * q[1] - p[1] * q[0], d = p[0] * q[0] + p[1] * q[1]; if (c === 0 && d <= 0) return null; t += Math.atan2(c, d); } return Math.round(t / (2 * Math.PI)); };

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: 28 }, (_, i) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / 14), z[1] + r * Math.sin((Math.PI * i) / 14)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** A complex number for a text. @param {Pt} z @param {number} [k] */
const cx = (z, k = 2) => { const a = +z[0].toFixed(k), b = +z[1].toFixed(k); return b === 0 ? neg(a) : `${a ? `${neg(a)} ${b < 0 ? '−' : '+'} ` : b < 0 ? '−' : ''}${Math.abs(b) === 1 ? '' : Math.abs(b)}i`; };
/** A graph as a path. @param {any} P @param {(x: number) => number} f @param {(x: number, y: number) => Pt} at @param {number} n @param {any} style */
const graph = (P, f, at, n, style) => P.path(range(0, n).map((i) => at(i / n, f(i / n))), style);

export const FIGURES = {
  // Split a class on a torus.
  split: {
    height: 300, last: 250,
    desc: 'A torus drawn as a parallelogram with the sides 1 and tau. Blue lines cross the sides m and n times. The corner tau can be moved.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), M = slider(fig, 'ho-m', 1, () => change()), N = slider(fig, 'ho-n', 0, () => change()); let t = /** @type {Pt} */ ([0.3, 1.2]); const U = 84, O = [-54, -88], at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([O[0] + U * x, O[1] + U * y]), change = () => { goals.update(); draw(); }, a = () => part(M.v, N.v, t), keep = (/** @type {Pt} */ z) => /** @type {Pt} */ ([Math.round(10 * Math.max(-0.5, Math.min(1, z[0]))) / 10, Math.round(10 * Math.max(0.6, Math.min(2, z[1]))) / 10]);
      function draw() {
        M.show(neg(M.v)); N.show(neg(N.v)); fig.clear(); frame(P, 142, 126); const Z = (/** @type {number} */ u, /** @type {number} */ v) => at(u + v * t[0], v * t[1]); P.path([Z(0, 0), Z(1, 0), Z(1, 1), Z(0, 1)], { close: 1, fill: wash('yellow', 9), stroke: paint('mute'), 'stroke-width': 1.4 });
        const m = M.v, n = N.v; if (m || n) for (const k of range(-5, 5)) { const c = k + 0.5, H = /** @type {Pt[]} */ ([]); if (m) for (const v of [0, 1]) { const u = (c - n * v) / m; if (u >= 0 && u <= 1) H.push([u, v]); } if (n) for (const u of [0, 1]) { const v = (c - m * u) / n; if (v >= 0 && v <= 1) H.push([u, v]); } if (H.length > 1) { const far = H.reduce((s, h) => (Math.hypot(h[0] - H[0][0], h[1] - H[0][1]) > Math.hypot(s[0] - H[0][0], s[1] - H[0][1]) ? h : s), H[0]); if (far !== H[0]) P.path([Z(...H[0]), Z(...far)], { stroke: paint('blue'), 'stroke-width': 2 }); } }
        go(P, Z(0, 0), Z(1, 0), 0, 'ink', 2.2); go(P, Z(0, 0), Z(0, 1), 7, 'yellow', 2.2); P.text(Z(1, 0), '1', NUM, 14, 5); P.text(Z(0, 0), '0', NUM, -14, 5); P.text(Z(0, 1), 'τ', { ...NUM, ...mid('yellow') }, -16, 0);
        P.drag('t', 'the number τ', Z(0, 1), { step: U / 10, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at(...keep([t[0] + d[0] / 10, t[1] + d[1] / 10])), say: () => cx(t) }, (/** @type {Pt} */ w) => { const z = keep([(w[0] - O[0]) / U, (w[1] - O[1]) / U]); if (z[0] === t[0] && z[1] === t[1]) return; t = z; change(); });
        const l = lines(fig, 312), z = a(); l(48, `τ = ${cx(t)}`, bold('yellow')); l(84, `period along 1: ${neg(m)}`); l(108, `period along τ: ${neg(n)}`); l(144, 'α dz and β times its conjugate:', BOLD); l(168, `α = ${cx(z)}`, bold('blue')); l(192, `β = ${cx([z[0], -z[1]])}`, bold('green')); l(228, 'blue lines: they count periods');
      }
      const start = (/** @type {number} */ m, /** @type {number} */ n) => () => { M.v = m; N.v = n; t = [0.3, 1.2]; };
      const goals = fig.goals({
        state: () => [M.v, N.v, ...t],
        targets: [
          { goal: 'Keep the periods $1$ and $0$. Move $\\tau$ until $\\alpha$ is real.', setup: start(1, 0), check: () => (M.v !== 1 || N.v !== 0 ? 'keep the periods $1$ and $0$.' : a()[1] === 0 || '$\\alpha$ is not real.'), hint: 'Make the parallelogram a rectangle.', why: 'If $\\tau$ is purely imaginary, then $\\alpha=\\beta=\\frac12$, and the class is $\\frac12(dz+d\\bar z)=dx$.' },
          { goal: 'Keep the periods $1$ and $0$. Move $\\tau$ until $\\alpha=\\frac12+\\frac12i$.', setup: start(1, 0), check: () => (M.v !== 1 || N.v !== 0 ? 'keep the periods $1$ and $0$.' : Math.abs(a()[1] - 0.5) < 1e-9 || 'the imaginary part of $\\alpha$ is not $\\frac12$.'), hint: 'The real and the imaginary part of $\\tau$ must be equal.', why: 'The periods did not change, so it is the same class of the same surface. But its two parts have changed, because the surface has another complex structure.' },
          { goal: 'Find periods, not both $0$, for which $\\alpha=0$.', setup: start(1, 0), impossible: true, check: () => (M.v === 0 && N.v === 0 ? 'one of the periods must not be $0$.' : '$\\alpha$ is not $0$.'), why: 'For real periods $\\beta=\\overline{\\alpha}$. If $\\alpha=0$, then also $\\beta=0$, and both periods are $0$. So no real class different from $0$ has only one part.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Find the form with the least energy.
  harmonic: {
    height: 300, last: 250,
    desc: 'The graph of a form on a circle of length 1. The dashed line at height 1 is the constant form with the same period.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ho-s', 0, () => change()), T = slider(fig, 'ho-t', 0, () => change()); const change = () => { goals.update(); draw(); }, u = () => (3 + S.v) / 5, v = () => (T.v - 4) / 5, E = () => energy(u(), v()), at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-114 + 228 * x, -46 + 38 * y]), f = (/** @type {number} */ x) => 1 + u() * Math.cos(2 * Math.PI * x) + v() * Math.sin(2 * Math.PI * x);
      function draw() {
        S.show(dec(S.v / 5, 1)); T.show(dec(T.v / 5, 1)); fig.clear(); frame(P, 142, 126); P.path([at(0, 0), ...range(0, 48).map((i) => at(i / 48, f(i / 48))), at(1, 0)], { close: 1, fill: wash('yellow', 22), stroke: 'none' }); P.path([at(0, 0), at(1, 0)], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([at(0, 1), at(1, 1)], { stroke: paint('blue'), 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }); graph(P, f, at, 48, { stroke: paint('yellow'), 'stroke-width': 2.4 }); P.text(at(0, 0), '0', SMALL, -8, 4); P.text(at(1, 0), '1', SMALL, 10, 4);
        const l = lines(fig, 312); l(48, 'yellow: the form ω + df', bold('yellow')); l(84, 'its period: 1', BOLD); l(120, `its energy: ${dec(E(), 2)}`, bold(E() < 1.0001 ? 'green' : 'pink')); l(156, 'dashed: the constant form', bold('blue')); l(180, 'energy 1'); l(216, 's, t: the parts of df');
      }
      const start = () => { S.v = 0; T.v = 0; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Make the energy as small as possible.', setup: start, check: () => (E() < 1.0001 || `it is $${E().toFixed(2)}$.`), hint: 'The graph should be flat.', why: 'The constant form has the energy $1$. Each wave adds half the square of its height. So the constant form is the only one with the least energy.' },
          { goal: 'Find another form with energy $1.5$ that has the same height at $x=0$ and $x=\\frac12$.', setup: start, check: () => (Math.abs(E() - 1.5) > 1e-9 ? `the energy is $${E().toFixed(2)}$.` : u() === 0 || 'the two heights are different.'), hint: 'The part with the cosine must disappear.', why: 'Now the form is $(1-\\sin2\\pi x)\\,dx$. Many forms have the energy $1.5$, but only one has the least energy.' },
          { goal: 'Change the period of the form.', setup: start, impossible: true, check: () => 'the period is $1$.', why: 'The integral of $df$ around the circle is $0$, because $f$ has the same value at both ends. So all these forms lie in one class.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Build a diamond from two curves.
  diamond: {
    height: 300, last: 250,
    desc: 'The Hodge diamond of a product of two curves, nine numbers in the form of a rhombus. One place is chosen.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'ho-g', 1, () => change()), H = slider(fig, 'ho-h', 1, () => change()); let c = /** @type {Pt} */ ([1, 1]); const change = () => { goals.update(); draw(); }, num = (/** @type {number} */ p, /** @type {number} */ q) => product(G.v, H.v, p, q).reduce((s, [a, b]) => s + a * b, 0), betti = (/** @type {number} */ n) => range(0, 2).reduce((s, p) => s + (n - p >= 0 && n - p < 3 ? num(p, n - p) : 0), 0);
      function draw() {
        G.show(String(G.v)); H.show(String(H.v)); fig.clear(); frame(P, 142, 126); for (const n of range(0, 4)) P.text([116, -92 + 46 * n], `b${'₀₁₂₃₄'[n]} = ${betti(n)}`, { ...SMALL, 'font-size': 13 }, -6, 5); for (const p of range(0, 2)) for (const q of range(0, 2)) { const x = -24 + 44 * (q - p), y = -92 + 46 * (p + q), on = c[0] === p && c[1] === q; ring(P, [x, y], 17, { fill: on ? wash('yellow', 40) : 'var(--inset)', stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 2.4 : 1.4 }); P.text([x, y], String(num(p, q)), { ...NUM, 'pointer-events': 'none' }, 0, 5); P.tap(`h${p}${q}`, `the place (${p}, ${q}): ${num(p, q)}`, on, corners(x - 19, y - 19, 38, 38), () => { c = [p, q]; change(); }); }
        const l = lines(fig, 312), L = product(G.v, H.v, ...c); l(48, `the place (${c[0]}, ${c[1]})`, bold('yellow')); l(72, L.map(([a, b]) => `${a}·${b}`).join(' + ')); l(96, `= ${num(...c)}`, bold('yellow')); l(132, `first curve:  1, ${G.v}, ${G.v}, 1`); l(156, `second curve: 1, ${H.v}, ${H.v}, 1`); l(192, 'right: the Betti numbers');
      }
      const start = () => { G.v = 1; H.v = 1; c = [1, 1]; };
      const goals = fig.goals({
        state: () => [G.v, H.v],
        targets: [
          { goal: 'Find two curves for which the second Betti number is $10$.', setup: start, check: () => (betti(2) === 10 || `it is $${betti(2)}$.`), hint: '$b_2=4gh+2$.', why: 'The genera are $1$ and $2$. The number $10$ splits into $2+6+2$.' },
          { goal: 'Find a product with $h^{1,0}=3$ and $h^{2,0}=0$.', setup: start, check: () => (num(1, 0) !== 3 ? `$h^{1,0}=${num(1, 0)}$.` : num(2, 0) === 0 || `$h^{2,0}=${num(2, 0)}$.`), hint: '$h^{2,0}$ is the product of the two genera.', why: 'One curve must have genus $0$. Then there is no holomorphic $2$-form, although there are three holomorphic $1$-forms.' },
          { goal: 'Find a product whose first Betti number is odd.', setup: start, impossible: true, check: () => `it is $${betti(1)}$.`, why: '$b_1=h^{1,0}+h^{0,1}$, and the two numbers are equal. This is true for each compact Kähler manifold.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two filtrations and their overlap.
  filtration: {
    height: 300, last: 250,
    desc: 'A row of boxes for the types (n, 0) to (0, n). Blue marks the filtration, yellow the conjugate one, green the boxes in both.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'ho-p', 1, () => change()), B = slider(fig, 'ho-q', 1, () => change()); let n = 2; const change = () => { goals.update(); draw(); }, show = fig.choice('ho-w', () => String(n), (/** @type {string} */ v) => { n = +v; change(); }), F = () => range(0, n).filter((a) => a >= A.v), Q = () => range(0, n).filter((a) => n - a >= B.v), both = () => F().filter((a) => Q().includes(a)), all = () => new Set([...F(), ...Q()]).size === n + 1;
      function draw() {
        show(); A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const w = 62; for (const a of range(0, n)) { const x = (n / 2 - a) * w, f = F().includes(a), g = Q().includes(a); P.path(corners(x - 27, -20, 54, 40), { close: 1, fill: f && g ? wash('green', 35) : 'var(--inset)', stroke: paint(f && g ? 'green' : 'mute'), 'stroke-width': 1.8 }); P.text([x, 0], `(${a},${n - a})`, NUM, 0, 5); if (f) P.path(corners(x - 27, 36, 54, 12), { close: 1, fill: paint('blue'), stroke: 'none' }); if (g) P.path(corners(x - 27, -48, 54, 12), { close: 1, fill: paint('yellow'), stroke: 'none' }); }
        P.text([0, 72], `F${'⁰¹²³⁴'[A.v]}`, { ...NUM, ...mid('blue') }, 0, 5); P.text([0, -72], `the conjugate of F${'⁰¹²³⁴'[B.v]}`, { ...NUM, ...mid('yellow') }, 0, 5);
        const l = lines(fig, 312), name = (/** @type {number[]} */ L) => (L.length ? L.map((a) => `(${a},${n - a})`).reverse().join(' ') : 'nothing'); l(48, `weight ${n}`, BOLD); l(84, 'in both:'); l(108, name(both()), bold('green')); l(144, 'in none:'); l(168, name(range(0, n).filter((a) => !F().includes(a) && !Q().includes(a))), bold('pink')); l(204, both().length || !all() ? 'not a direct sum' : 'direct sum of the two', bold(both().length || !all() ? 'mute' : 'green'));
      }
      const start = (/** @type {number} */ m) => () => { n = m; A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [n, A.v, B.v],
        targets: [
          { goal: 'Take weight $2$ and keep $p=1$. Find $q$ so that each box is in exactly one of the two.', setup: start(2), check: () => (n !== 2 || A.v !== 1 ? 'take weight $2$ and $p=1$.' : both().length ? 'some box is in both.' : all() || 'some box is in none.'), hint: 'Move the yellow bar away from the blue one.', why: 'With $q=2$ we get $F^1\\oplus\\overline{F^2}$. In general $q=n-p+1$ is the right number.' },
          { goal: 'Take weight $3$. Find $p$ and $q$ so that only $(2,1)$ is in both.', setup: start(3), check: () => (n !== 3 ? 'take weight $3$.' : both().length === 1 && both()[0] === 2 || 'the green boxes are not exactly $(2,1)$.'), hint: '$p=2$ keeps the types with $p\\ge2$.', why: 'So $H^{2,1}=F^2\\cap\\overline{F^1}$. In general $H^{p,q}=F^p\\cap\\overline{F^q}$ if $p+q$ is the weight.' },
          { goal: 'Take weight $1$. Find $p\\ge1$ and $q\\ge1$ so that some box is in both.', setup: start(1), impossible: true, check: () => (n !== 1 ? 'take weight $1$.' : A.v < 1 || B.v < 1 ? 'both numbers must be at least $1$.' : 'no box is in both.'), why: 'A box in both has a type $(a,b)$ with $a\\ge1$ and $b\\ge1$. But $a+b=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Move the types.
  types: {
    height: 300, last: 250,
    desc: 'The plane of the types (p, q). The types of the chosen Hodge structure are marked with their dimensions, and a line shows the weight.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'ho-k', 0, () => change()); let s = 'H'; const change = () => { goals.update(); draw(); }, show = fig.choice('ho-v', () => s, (/** @type {string} */ v) => { s = v; change(); }), T = () => /** @type {[number, number, number][]} */ ({ H: [[1, 0, 1], [0, 1, 1]], D: [[-1, 0, 1], [0, -1, 1]], S: [[2, 0, 1], [1, 1, 2], [0, 2, 1]] }[s]).map(([p, q, m]) => /** @type {[number, number, number]} */ ([p - K.v, q - K.v, m])), n = () => T()[0][0] + T()[0][1], U = 35;
      function draw() {
        show(); K.show(neg(K.v)); fig.clear(); frame(P, 142, 126); P.path([[-120, 0], [120, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[0, -118], [0, 118]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.text([126, 0], 'p', SMALL, 4, 5); P.text([0, 110], 'q', SMALL, 10, 0); for (const p of range(-3, 3)) for (const q of range(-3, 3)) P.dot([U * p, U * q], 1.8, paint('mute'));
        const c = (n() * U), cut = range(-24, 24).map((i) => /** @type {Pt} */ ([5 * i, c - 5 * i])).filter(([, y]) => Math.abs(y) <= 116); P.path([cut[0], cut[cut.length - 1]], { stroke: paint('blue'), 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }); for (const [p, q, m] of T()) knob(P, [U * p, U * q], String(m), true, 'yellow');
        const l = lines(fig, 312), one = { H: 'H', D: 'the dual of H', S: 'H tensor H' }[s]; l(48, `${one}${K.v ? `, twist ${neg(K.v)}` : ''}`, BOLD); l(84, 'types:', bold('yellow')); T().forEach(([p, q, m], i) => l(108 + 24 * i, `(${neg(p)}, ${neg(q)})  dimension ${m}`)); l(192, `weight ${neg(n())}`, bold('blue')); l(228, 'blue: p + q is the weight');
      }
      const start = (/** @type {string} */ v) => () => { s = v; K.v = 0; };
      const goals = fig.goals({
        state: () => [s, K.v],
        targets: [
          { goal: 'Take $H^*$. Twist it until it has the types of $H$.', setup: start('D'), check: () => (s !== 'D' ? 'take $H^*$.' : K.v === -1 || 'the types are not $(1,0)$ and $(0,1)$.'), hint: 'Each twist moves all types along the diagonal.', why: 'So $H^*\\otimes\\mathbb Q(-1)$ has the types of $H$. For an elliptic curve the two are really isomorphic, and the cup product gives the isomorphism.' },
          { goal: 'Find a structure of weight $0$ that has a type $(0,0)$.', setup: start('H'), check: () => (T().some(([p, q]) => p === 0 && q === 0) || 'there is no type $(0,0)$.'), hint: 'Two factors $H$ have weight $2$.', why: '$H\\otimes H\\otimes\\mathbb Q(1)$ has weight $0$, and the type $(0,0)$ has dimension $2$. Section 7 asks which rational vectors lie there.' },
          { goal: 'Twist $H$ until its weight is $0$.', setup: start('H'), impossible: true, check: () => (s !== 'H' ? 'take $H$.' : `the weight is $${n()}$.`), why: 'Each twist changes the weight by $2$, and $H$ has the odd weight $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Glue and remove points.
  weights: {
    height: 300, last: 250,
    desc: 'A closed surface with holes. Pink pairs of points are glued, small empty circles are removed points. Below are the dimensions of the three weights.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'ho-c', 1, () => change()), D = slider(fig, 'ho-d', 0, () => change()), R = slider(fig, 'ho-r', 0, () => change()); const change = () => { goals.update(); draw(); }, W = () => weights(G.v, D.v, R.v), b = () => W().reduce((x, y) => x + y, 0);
      function draw() {
        G.show(String(G.v)); D.show(String(D.v)); R.show(String(R.v)); fig.clear(); frame(P, 142, 126); P.path(range(0, 47).map((i) => /** @type {Pt} */ ([122 * Math.cos((Math.PI * i) / 24), 50 + 58 * Math.sin((Math.PI * i) / 24)])), { close: 1, fill: wash('blue', 12), stroke: paint('blue'), 'stroke-width': 2 });
        for (const i of range(1, G.v)) { const x = G.v === 1 ? 0 : i === 1 ? -26 : 26; P.path(range(0, 23).map((k) => /** @type {Pt} */ ([x + 17 * Math.cos((Math.PI * k) / 12), 50 + 8 * Math.sin((Math.PI * k) / 12)])), { close: 1, fill: 'var(--inset)', stroke: paint('blue'), 'stroke-width': 1.8 }); }
        for (const i of range(1, D.v)) { const x = i === 1 ? -78 : 78; P.path([[x, 34], [x, 66]], { stroke: paint('pink'), 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }); for (const y of [34, 66]) P.dot([x, y], 5, paint('pink'), WHITE); } for (const i of range(1, R.v)) ring(P, [-75 + 30 * i, 84], 5.5, { fill: 'var(--inset)', stroke: paint('yellow'), 'stroke-width': 2 });
        W().forEach((d, i) => { const x = -84 + 84 * i, c = ['pink', 'blue', 'yellow'][i]; P.path(corners(x - 30, -84, 60, 34), { close: 1, fill: d ? wash(c, 35) : 'var(--inset)', stroke: paint(d ? c : 'mute'), 'stroke-width': 1.8 }); P.text([x, -67], String(d), NUM, 0, 5); P.text([x, -104], `weight ${i}`, { ...SMALL, 'font-size': 13 }, 0, 5); });
        const l = lines(fig, 312); l(48, `dimension of H¹: ${b()}`, BOLD); l(84, 'weight 0, type (0,0)', bold('pink')); l(108, 'weight 1, (1,0) and (0,1)', bold('blue')); l(132, 'weight 2, type (1,1)', bold('yellow')); l(168, 'pink pairs: glued points'); l(192, 'empty circles: removed');
      }
      const start = () => { G.v = 1; D.v = 0; R.v = 0; };
      const goals = fig.goals({
        state: () => [G.v, D.v, R.v],
        targets: [
          { goal: 'Find a curve whose $H^1$ has dimension $1$ and weight $2$.', setup: start, check: () => (W()[2] === 1 && b() === 1 || `the dimensions are $${W().join(', ')}$.`), hint: 'Begin with a sphere.', why: 'A sphere without two points is $\\mathbb C^*$. Its $H^1$ is spanned by $\\frac{dz}z$, and the type is $(1,1)$.' },
          { goal: 'Find a curve whose $H^1$ has dimension $4$ and in which all three weights occur.', setup: start, check: () => (b() !== 4 ? `the dimension is $${b()}$.` : W().every((x) => x > 0) || 'not all weights occur.'), hint: 'Weight $1$ always has an even dimension.', why: 'Take genus $1$, one glued pair and two removed points: $1+2+1=4$.' },
          { goal: 'Remove exactly one point so that weight $2$ occurs.', setup: start, impossible: true, check: () => (R.v !== 1 ? 'remove exactly one point.' : 'weight $2$ does not occur.'), why: 'A form with a simple pole at only one point would have a residue there. But the sum of all residues on a compact curve is $0$. In topology: the loop around the only hole is the boundary of the other side.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does multiplication keep the lattice?
  lift: {
    height: 300, last: 250,
    desc: 'The lattice of the numbers a + b tau. The yellow point mu can be moved. The blue point is mu times tau. It is green if it lies in the lattice.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), TAU = /** @type {Record<string, Pt>} */ ({ i: [0, 1], r: [0, Math.SQRT2], g: [0.3, Math.cbrt(2)] }); let s = 'i', m = /** @type {Pt} */ ([1, 0]); const change = () => { goals.update(); draw(); }, show = fig.choice('ho-x', () => s, (/** @type {string} */ v) => { s = v; change(); }), U = 42, t = () => TAU[s], ok = () => s !== 'g' || m[1] === 0, z = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([a + b * t()[0], b * t()[1]]), at = (/** @type {Pt} */ w) => /** @type {Pt} */ ([U * w[0], U * w[1]]), keep = (/** @type {Pt} */ w) => /** @type {Pt} */ ([Math.max(-1, Math.min(1, Math.round(w[0]))), Math.max(-1, Math.min(1, Math.round(w[1])))]);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); for (const b of range(-3, 3)) for (const a of range(-5, 5)) { const w = at(z(a, b)); if (Math.abs(w[0]) < 136 && Math.abs(w[1]) < 120) P.dot(w, 2.6, paint('mute')); } const mu = at(z(...m)), im = at(times(z(...m), t())), zero = !m[0] && !m[1];
        P.path([[0, 0], at([1, 0]), at([1 + t()[0], t()[1]]), at(t())], { close: 1, fill: wash('blue', 8), stroke: paint('line') }); if (!zero) { go(P, [0, 0], mu, 0, 'yellow', 1.6); go(P, [0, 0], im, 6, ok() ? 'green' : 'pink', 1.6); P.dot(im, 6, paint(ok() ? 'green' : 'pink'), WHITE); P.text(im, 'μτ', { ...NUM, ...mid(ok() ? 'green' : 'pink') }, im[0] < 0 ? -18 : 18, im[1] > 0 ? -8 : 16); }
        P.drag('m', 'the number μ', mu, { step: U, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at(z(...keep([m[0] + d[0], m[1] + d[1]]))), say: () => `a = ${m[0]}, b = ${m[1]}` }, (/** @type {Pt} */ w) => { const b = w[1] / U / t()[1], v = keep([w[0] / U - Math.round(b) * t()[0], b]); if (v[0] === m[0] && v[1] === m[1]) return; m = v; change(); });
        const l = lines(fig, 312), lin = (/** @type {number} */ a, /** @type {number} */ b) => (b === 0 ? neg(a) : `${a ? `${neg(a)} ${b < 0 ? '−' : '+'} ` : b < 0 ? '−' : ''}${Math.abs(b) === 1 ? '' : Math.abs(b)}τ`); l(48, `τ = ${{ i: 'i', r: 'i√2', g: '0.3 + i\u2009∛2' }[s]}`, BOLD); l(84, `μ = ${lin(m[0], m[1])}`, bold('yellow')); l(120, 'μ · 1 is in the lattice'); l(144, ok() ? 'μ · τ is in the lattice:' : 'μ · τ is not in the lattice', bold(ok() ? 'green' : 'pink')); if (ok()) l(168, `μτ = ${s === 'g' ? lin(0, m[0]) : lin(s === 'i' ? -m[1] : -2 * m[1], m[0])}`, bold('green')); l(204, ok() ? 'multiplication by μ' : 'no multiplication by μ'); l(228, ok() ? 'gives a map E → E' : 'on the torus');
      }
      const start = (/** @type {string} */ v) => () => { s = v; m = [1, 0]; };
      const goals = fig.goals({
        state: () => [s, ...m],
        targets: [
          { goal: 'Take $\\tau=i$. Find a $\\mu$ that is not a real number and keeps the lattice.', setup: start('i'), check: () => (s !== 'i' ? 'take $\\tau=i$.' : !m[1] ? '$\\mu$ is real.' : ok()), hint: 'Move the yellow point up.', why: 'Multiplication by $i$ turns the square lattice into itself. The graph of this map is a curve in $E\\times E$.' },
          { goal: 'Take $\\tau=0.3+i\\sqrt[3]2$. Find a $\\mu\\ne0$ other than $1$ that keeps the lattice.', setup: start('g'), check: () => (s !== 'g' ? 'take the third $\\tau$.' : !m[0] && !m[1] ? '$\\mu$ must not be $0$.' : m[0] === 1 && !m[1] ? '$\\mu$ is $1$.' : ok() || '$\\mu\\tau$ is not in the lattice.'), hint: 'Try a real number.', why: '$\\mu=-1$ works. In general all whole numbers work, for each $\\tau$.' },
          { goal: 'Take $\\tau=0.3+i\\sqrt[3]2$. Find a $\\mu$ that is not real and keeps the lattice.', setup: start('g'), impossible: true, check: () => (s !== 'g' ? 'take the third $\\tau$.' : !m[1] ? '$\\mu$ is real.' : '$\\mu\\tau$ is not in the lattice.'), why: 'If $(a+b\\tau)\\tau=c+d\\tau$ with $b\\ne0$, then $\\tau$ solves a quadratic equation with whole coefficients. Then $|\\tau|^2=-\\frac cb$ would be rational, but here it is $0.09+\\sqrt[3]4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Follow the period.
  family: {
    height: 300, last: 250,
    desc: 'Left the plane of the parameter lambda with a circle around 0. Right the upper half plane with the path of tau.',
    draw(fig) {
      const PL = fig.plane(80, 140, 1, 70, 126, true), PR = fig.plane(224, 140, 1, 70, 126, true), W = slider(fig, 'ho-a', 3, () => change()), R = slider(fig, 'ho-b', 5, () => change()); const change = () => { goals.update(); draw(); }, r = () => R.v / 10, L = (/** @type {number} */ u) => /** @type {Pt} */ ([58 * r() * Math.cos(2 * Math.PI * u), 58 * r() * Math.sin(2 * Math.PI * u)]), T = (/** @type {number} */ u) => { const z = period(r(), u); return /** @type {Pt} */ ([-50 + 48 * z[0], -78 + 84 * z[1]]); };
      function draw() {
        const u = W.v / 24, z = period(r(), u); W.show(`${15 * W.v}°`); R.show(dec(r(), 1)); fig.clear(); frame(PL, 70, 126); frame(PR, 70, 126); PL.text([0, 104], 'λ', { ...NUM, ...mid('yellow') }, 0, 5); PR.text([0, 104], 'τ', { ...NUM, ...mid('blue') }, 0, 5); PL.path([[-66, 0], [66, 0]], { stroke: paint('line') });
        PL.path(range(0, 48).map((i) => L(i / 48)), { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }); if (W.v) PL.path(range(0, 2 * W.v).map((i) => L(i / 48)), { stroke: paint('yellow'), 'stroke-width': 2.4 }); for (const x of [0, 1]) { PL.dot([58 * x, 0], 4, paint('ink')); PL.text([58 * x, 0], String(x), { ...SMALL, class: 'halo' }, 0, x || r() > 0.45 ? 18 : 58 * r() + 16); }
        PR.path([[-66, -78], [66, -78]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const x of [0, 1, 2]) { PR.path([[-50 + 48 * x, -82], [-50 + 48 * x, -74]], { stroke: paint('mute') }); PR.text([-50 + 48 * x, -78], String(x), SMALL, 0, 20); } PR.path(range(0, 48).map((i) => T(i / 48)), { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }); if (W.v) PR.path(range(0, 2 * W.v).map((i) => T(i / 48)), { stroke: paint('blue'), 'stroke-width': 2.4 }); PL.dot(L(u), 6, paint('yellow'), WHITE); PR.dot(T(u), 6, paint('blue'), WHITE);
        const l = lines(fig, 312); l(48, 'y² = x(x − 1)(x − λ)', BOLD); l(84, `λ = ${cx([r() * Math.cos(2 * Math.PI * u), r() * Math.sin(2 * Math.PI * u)])}`, bold('yellow')); l(108, `τ = ${cx(z)}`, bold('blue')); l(144, 'periods of dx/y:'); l(168, 'ω₂ = τ · ω₁'); l(204, 'below the line: no τ');
      }
      const start = (/** @type {number} */ a) => () => { W.v = a; R.v = 5; };
      const goals = fig.goals({
        state: () => [W.v, R.v],
        targets: [
          { goal: 'Move $\\lambda$ once around $0$, back to its beginning.', setup: start(3), check: () => (W.v === 24 || 'the circle is not complete.'), hint: 'Take the angle $360^\\circ$.', why: 'The curve is the same as at the beginning, but $\\tau$ has become $\\tau+2$. The loops on the curve have been carried along, and they do not come back to themselves.' },
          { goal: 'Find a $\\lambda$ for which $\\tau$ has the real part $1$.', setup: start(3), check: () => (W.v === 12 || `the real part is $${period(r(), W.v / 24)[0].toFixed(2)}$.`), hint: 'Look at the negative $\\lambda$.', why: 'For negative $\\lambda$ we get $\\tau=1+iy$. The same lattice contains $\\tau-1=iy$. So this torus comes from a rectangle.' },
          { goal: 'Move $\\lambda$ so that $\\tau$ reaches the grey line at the bottom.', setup: start(3), impossible: true, check: () => '$\\tau$ is above the line.', why: 'If $\\tau$ were real, then $1$ and $\\tau$ would not span a lattice. This is a general rule: $\\mathrm{Im}\\,\\tau\\gt0$ says that the area of the torus is positive.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Integrate along a loop.
  loop: {
    height: 300, last: 250,
    desc: 'A closed path with four corners around or beside the point 0. Its corners can be moved.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let Z = /** @type {Pt[]} */ ([[1, 1], [-1, 1], [-1, -1], [1, -1]]); const U = 44, change = () => { goals.update(); draw(); }, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * z[0], U * z[1]]), n = () => winding(Z), keep = (/** @type {Pt} */ z, /** @type {Pt} */ old) => { const w = /** @type {Pt} */ ([Math.max(-2, Math.min(2, Math.round(z[0]))), Math.max(-2, Math.min(2, Math.round(z[1])))]); return (!w[0] && !w[1]) || Z.some((q) => q !== old && q[0] === w[0] && q[1] === w[1]) ? old : w; }, val = (/** @type {number} */ k) => (k === 0 ? '0' : `${k < 0 ? '−' : ''}2πi`);
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const a of range(-2, 2)) for (const b of range(-2, 2)) if (a || b) P.dot([U * a, U * b], 2, paint('mute')); Z.forEach((z, i) => { const w = Z[(i + 1) % 4]; if (z[0] !== w[0] || z[1] !== w[1]) go(P, at(z), at(w), 9, 'blue', 2); }); P.dot([0, 0], 6, paint('pink'), WHITE); P.text([0, 0], '0', { ...NUM, ...mid('pink'), class: 'halo' }, 13, 18);
        Z.forEach((z, i) => { P.drag(`c${i}`, `corner ${i + 1}`, at(z), { step: U, r: 9, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => { for (const k of [1, 2, 3]) { const v = keep([z[0] + k * d[0], z[1] + k * d[1]], z); if (v !== z) return at(v); } return at(z); }, say: () => `(${z[0]}, ${z[1]})` }, (/** @type {Pt} */ w) => { const v = keep([w[0] / U, w[1] / U], z); if (v[0] === Z[i][0] && v[1] === Z[i][1]) return; Z = Z.map((q, j) => (j === i ? v : q)); change(); }); P.text(at(z), String(i + 1), { ...NUM, 'font-size': 12, fill: 'var(--on-accent)', 'pointer-events': 'none' }, 0, 4); });
        const k = n(), l = lines(fig, 312); l(48, 'the path: 1 → 2 → 3 → 4 → 1', bold('yellow')); if (k === null) { l(84, 'it meets 0:', bold('pink')); l(108, 'no integral', bold('pink')); } else { l(84, `times around 0: ${neg(k)}`); l(108, `integral of dz/z: ${val(k)}`, bold('green')); } l(144, 'counted against the clock');
      }
      const start = () => { Z = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; };
      const goals = fig.goals({
        state: () => Z.flat(),
        targets: [
          { goal: 'Move the corners until the integral is $0$.', setup: start, check: () => (n() === null ? 'the path meets $0$.' : n() === 0 || `it is $${val(n() ?? 0).replace('π', '\\pi ')}$.`), hint: 'The path should not go around $0$.', why: 'Now the loop can be pulled together to a point without crossing $0$, and $\\frac{dz}z$ is closed.' },
          { goal: 'Move the corners until the integral is $-2\\pi i$.', setup: start, check: () => (n() === null ? 'the path meets $0$.' : n() === -1 || `it is $${val(n() ?? 0).replace('π', '\\pi ')}$.`), hint: 'Exchange two opposite corners.', why: 'The path goes around $0$ in the other direction.' },
          { goal: 'Move the corners until the integral is $\\pi i$.', setup: start, impossible: true, check: () => (n() === null ? 'the path meets $0$.' : `it is $${val(n() ?? 0).replace('π', '\\pi ')}$.`), why: 'For a closed path the integral is always a whole multiple of $2\\pi i$. The form has rational coefficients and the path is made of straight pieces, but the number is not rational.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
