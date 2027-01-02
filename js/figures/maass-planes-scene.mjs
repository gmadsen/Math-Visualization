// ABOUTME: The figures of the page on Maass forms: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/maass-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), TAU = 2 * Math.PI;
/** The Bessel function K with the index ir at x, times e^(πr/2), from its integral. @param {number} r @param {number} x */
export const bessel = (r, x) => { const h = 0.05; let s = 0.5 * Math.exp((Math.PI * r) / 2 - x); for (let t = h; t < 12; t += h) { const e = (Math.PI * r) / 2 - x * Math.cosh(t); if (e < -36 && t > 1) break; s += Math.exp(e) * Math.cos(r * t); } return s * h; };
/** The equivalent point with |x| ≤ 1/2 and |z| ≥ 1. @param {number} x @param {number} y @returns {[number, number]} */
export const reduce = (x, y) => { for (;;) { x -= Math.round(x); const m = x * x + y * y; if (m >= 1 - 1e-13) return [x, y]; x = -x / m; y /= m; } };
const SIZE = 6, LOW = 0.5;
/** The coefficients a₁ = 1, a₂, …, a₆ of an even candidate that fits at the height 1/2. @param {number} r */
export const candidate = (r) => { const Q = 20, P = range(1, Q).map((j) => { const x = (j - 0.5) / (2 * Q); return [x, ...reduce(x, LOW)]; }), N = range(1, SIZE), W = P.map(([, , y]) => N.map((m) => Math.sqrt(y) * bessel(r, TAU * m * y))), M = N.slice(1).map((n) => { const R = N.map((m) => (2 / Q) * P.reduce((s, [x, u], i) => s + W[i][m - 1] * Math.cos(TAU * m * u) * Math.cos(TAU * n * x), 0) - (m === n ? Math.sqrt(LOW) * bessel(r, TAU * n * LOW) : 0)); return [...R.slice(1), -R[0]]; }), k = M.length; for (let i = 0; i < k; i += 1) { let p = i; for (let j = i; j < k; j += 1) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < k; j += 1) if (j !== i) { const c = M[j][i] / M[i][i]; for (let l = i; l <= k; l += 1) M[j][l] -= c * M[i][l]; } } return [1, ...M.map((R, i) => R[k] / R[i])]; };
/** The value of the candidate. @param {number} r @param {number[]} a @param {number} x @param {number} y */
const value = (r, a, x, y) => Math.sqrt(y) * a.reduce((s, c, i) => s + c * bessel(r, TAU * (i + 1) * y) * Math.cos(TAU * (i + 1) * x), 0);
const known = /** @type {Map<number, any>} */ (new Map());
/** Eight points z at the height 0.62, their equivalent points, and the values of the candidate there, with the largest value 1. @param {number} r */
export const compare = (r) => { let v = known.get(r); if (!v) { const a = candidate(r), z = range(1, 8).map((j) => /** @type {[number, number]} */ ([(j - 0.5) / 16, 0.62])), w = z.map(([x, y]) => reduce(x, y)), f = z.map(([x, y]) => value(r, a, x, y)), g = w.map(([x, y]) => value(r, a, x, y)), top = Math.max(...f.map(Math.abs), ...g.map(Math.abs)); v = { a, z, w, f: f.map((t) => t / top), g: g.map((t) => t / top), off: Math.max(...f.map((t, i) => Math.abs(t - g[i]))) / top }; known.set(r, v); } return v; };
/** The height at which the n-th wave of the form with the number r stops. @param {number} n @param {number} r */
export const wall = (n, r) => (n ? r / (TAU * n) : Infinity);
/** An upper bound for the first eigenvalue of a surface with two equal halves of the area 2πm, joined along a closed geodesic of the length l. @param {number} l @param {number} m */
export const neck = (l, m) => { const sh = 1 / Math.sinh(l / 2); return (2 * l) / Math.atan(sh) / (4 * Math.PI * m - 2 * l * sh); };
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };
/** For each R the numbers c² + d² with R − 1 < |ci + d| ≤ R and c, d without common divisor. */
const RINGS = range(1, 60).map((R) => { const o = /** @type {number[]} */ ([]); for (const c of range(-R, R)) for (const d of range(-R, R)) { const n = c * c + d * d; if (n <= R * R && n > (R - 1) ** 2 && gcd(Math.abs(c), Math.abs(d)) === 1) o.push(n); } return o; });
/** The sums over all pairs with |ci + d| ≤ 1, 2, …, 60, each pair up to its sign. @param {number} s */
export const sums = (s) => { let t = 0; return RINGS.map((o) => (t += o.reduce((u, n) => u + n ** -s, 0) / 2)); };
/** The coefficients with the numbers 1, p, p², …, p¹⁰, if the one of p is a. @param {number} a */
export const powers = (a) => { const o = [1, a]; for (let k = 2; k <= 10; k += 1) o.push(a * o[k - 1] - o[k - 2]); return o; };
export const limit = (/** @type {number} */ p) => p ** (7 / 64) + p ** (-7 / 64);
/** The numbers r of the cusp forms with r < 23.5. */
export const FORMS = [9.5337, 12.173, 13.7798, 14.3585, 16.1381, 16.6443, 17.7386, 18.1809, 19.4235, 19.4847, 20.1067, 21.3158, 21.4791, 22.1947, 22.7859, 23.2014, 23.2637];
export const count = (/** @type {number} */ R) => FORMS.filter((r) => r <= R).length;
export const weyl = (/** @type {number} */ R) => (R * R) / 12;
export const better = (/** @type {number} */ R) => (R * R) / 12 - ((2 * R) / Math.PI) * Math.log(R / (Math.E * Math.sqrt(Math.PI / 2))) - 131 / 144;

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
  // Does the function respect the symmetry?
  match: {
    height: 300, last: 250,
    desc: 'Points in the upper half-plane, their equivalent points, and the values of a function there.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'mz-r', 30, () => change()); const change = () => { goals.update(); draw(); }; const r = () => 13 + S.v / 20, X = () => compare(r());
      function draw() {
        S.show(dec(r(), 2)); fig.clear(); frame(P, 142, 126); const q = X(), u = 92, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-84 + u * x, -112 + u * y]); P.path([at(-0.5, 0), at(0.5, 0)], { stroke: paint('mute'), 'stroke-width': 2 }); for (const s of [-0.5, 0.5]) P.path([at(s, Math.sqrt(0.75)), at(s, 2.3)], { stroke: paint('mute') }); P.path(range(0, 30).map((i) => at(Math.cos(Math.PI * (1 / 3 + i / 90)), Math.sin(Math.PI * (1 / 3 + i / 90)))), { stroke: paint('mute'), 'stroke-width': 2 }); q.z.forEach((/** @type {number[]} */ z) => P.dot(at(z[0], z[1]), 3.6, paint('blue'))); q.w.forEach((/** @type {number[]} */ z) => P.dot(at(z[0], z[1]), 3.6, paint('yellow')));
        P.path([[-16, 4], [136, 4]], { stroke: paint('mute') }); q.f.forEach((/** @type {number} */ f, /** @type {number} */ i) => { const x = -14 + 19 * i; /** @type {const} */ ([[f, 'blue', 0], [q.g[i], 'yellow', 7.5]]).forEach(([v, c, d]) => P.path(corners(x + d, Math.min(4, 4 + 104 * v), 7, 104 * Math.abs(v)), { close: 1, fill: paint(c), stroke: 'none' })); });
        const l = lines(fig, 312); l(48, `r = ${dec(r(), 2)}`, BOLD); l(70, `eigenvalue: ${dec(0.25 + r() ** 2, 1)}`, START); l(104, 'largest difference:', START); l(126, `${dec(100 * q.off, 1)} %`, bold(q.off < 0.05 ? 'green' : 'pink'));
      }
      const start = () => { S.v = 30; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Take $r\\le15$, and bring the largest difference below $5$ %.', setup: start, check: () => (r() > 15 ? 'take a smaller $r$.' : X().off < 0.05 || `the largest difference is $${dec(100 * X().off, 1)}$ %.`), why: '$r=13.8$. Near this number there is a Maass form, the one with $r\\approx13.7798$.' },
          { goal: 'Take $r\\ge17$, and bring the largest difference below $5$ %.', setup: start, check: () => (r() < 17 ? 'take a larger $r$.' : X().off < 0.05 || `the largest difference is $${dec(100 * X().off, 1)}$ %.`), why: '$r=17.75$. The next even form has $r\\approx17.7386$.' },
          { goal: 'Take $14.5\\le r\\le17$, and bring the largest difference below $5$ %.', setup: start, impossible: true, check: () => (r() < 14.5 || r() > 17 ? 'take $r$ between $14.5$ and $17$.' : X().off < 0.05 || `the largest difference is $${dec(100 * X().off, 1)}$ %.`), why: 'There is no even form between $13.78$ and $17.73$. So no function of this shape can fit at all points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far does a wave go into the cusp?
  wave: {
    height: 300, last: 250,
    desc: 'A wave in the cusp of a surface.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = slider(fig, 'mz-n', 0, () => change()), S = slider(fig, 'mz-q', 10, () => change()); const change = () => { goals.update(); draw(); }; const end = () => wall(N.v, S.v);
      function draw() {
        N.show(String(N.v)); S.show(String(S.v)); fig.clear(); frame(P, 142, 126); const top = Math.log(12), X = (/** @type {number} */ t) => -128 + (256 * t) / top; P.path([[-128, 0], [132, 0]], { stroke: paint('mute') }); for (const y of [1, 2, 3, 5, 8, 12]) { P.path([[X(Math.log(y)), -92], [X(Math.log(y)), 100]], { stroke: paint('line') }); P.text([X(Math.log(y)), -109], String(y), SMALL, 0, 5); }
        const V = range(0, 400).map((i) => { const t = (top * i) / 400; return N.v ? bessel(S.v, TAU * N.v * Math.exp(t)) : Math.cos(S.v * t); }), m = Math.max(1e-9, ...V.map(Math.abs)), w = end(); P.path(V.map((v, i) => /** @type {Pt} */ ([X((top * i) / 400), (84 * v) / m])), { stroke: paint('blue'), 'stroke-width': 2.4 }); if (w > 1.02 && w < 12) P.path([[X(Math.log(w)), -92], [X(Math.log(w)), 100]], { stroke: paint('pink'), 'stroke-width': 2, 'stroke-dasharray': '5 5' });
        const l = lines(fig, 312); l(48, N.v ? `wall at y = ${dec(w, 2)}` : 'no wall', bold(N.v ? 'pink' : 'green'));
      }
      const start = () => { N.v = 0; S.v = 10; };
      const goals = fig.goals({
        state: () => [N.v, S.v],
        targets: [
          { goal: 'Take $n\\ge1$, and let the wall lie at $y=3$ or farther.', setup: start, check: () => (N.v === 0 ? 'take $n\\ge1$.' : end() >= 3 || `the wall is at $y=${dec(end(), 2)}$.`), why: '$n=1$ and $r=19$ or $20$. The wall lies at $y=\\frac r{2\\pi n}$.' },
          { goal: 'Take $r\\ge15$, and keep the wall below $y=1$.', setup: start, check: () => (S.v < 15 ? 'take a larger $r$.' : N.v === 0 ? 'there is no wall for $n=0$.' : end() < 1 || `the wall is at $y=${dec(end(), 2)}$.`), why: '$n=3$ and $r\\le18$. Then the wave is small in the whole cusp.' },
          { goal: 'Take $n=0$, and stop the wave with a wall.', setup: start, impossible: true, check: () => (N.v ? 'take $n=0$.' : end() < 1e9 || 'there is no wall.'), why: 'For $n=0$ the function does not depend on $x$. So nothing holds it back, and it runs into the cusp forever.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is the first eigenvalue small?
  neck: {
    height: 300, last: 250,
    desc: 'Two equal surfaces joined by a neck.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const L = slider(fig, 'mz-l', 30, () => change()), M = slider(fig, 'mz-m', 1, () => change()); const change = () => { goals.update(); draw(); }; const B = () => neck(L.v / 10, M.v);
      function draw() {
        L.show(dec(L.v / 10, 1)); M.show(String(M.v)); fig.clear(); frame(P, 142, 126); const h = 3 + 1.2 * L.v, R = 30 + 5 * M.v, c = 20 + R, half = range(0, 48).map((i) => { const t = (i / 48) * Math.PI, x = -c - R * Math.cos(t), y = R * Math.sin(t); return /** @type {Pt} */ ([x, x > -c ? Math.max(y, h) : y]); }).filter((p) => p[0] < -16), side = [...half, /** @type {Pt} */ ([0, h])], all = [...side, .../** @type {Pt[]} */ (side.map(([x, y]) => [-x, y])).reverse()], k = Math.min(1, 132 / (c + R)); P.path([...all, .../** @type {Pt[]} */ (all.map(([x, y]) => [x, -y])).reverse()].map(([x, y]) => /** @type {Pt} */ ([k * x, k * y])), { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 2.2 }); P.path([[0, -k * h], [0, k * h]], { stroke: paint('yellow'), 'stroke-width': 4 });
        const l = lines(fig, 312); l(48, 'first eigenvalue: at most', START); l(70, dec(B(), 3), bold(B() < 0.25 ? 'green' : 'pink')); l(104, `area: ${dec(4 * Math.PI * M.v, 1)}`, START);
      }
      const start = () => { L.v = 30; M.v = 1; };
      const goals = fig.goals({
        state: () => [L.v, M.v],
        targets: [
          { goal: 'Take $m=1$, and show that the first eigenvalue is below $\\frac14$.', setup: start, check: () => (M.v !== 1 ? 'take $m=1$.' : B() < 0.25 || `we only know that it is at most $${dec(B(), 3)}$.`), why: '$l\\le1.1$. Through a thin neck the two halves hardly feel each other.' },
          { goal: 'Take $l=3$, and show that the first eigenvalue is below $\\frac14$.', setup: start, check: () => (L.v !== 30 ? 'take $l=3$.' : B() < 0.25 || `we only know that it is at most $${dec(B(), 3)}$.`), why: '$m=5$ or $6$. The neck is not thin, but the halves are large.' },
          { goal: 'Bring the bound down to $0$.', setup: start, impossible: true, check: () => (B() <= 0 || `the bound is $${dec(B(), 3)}$.`), why: 'The eigenvalue $0$ belongs to the constant functions only. For $l\\to0$ the bound goes to $0$, but then the surface splits into two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the sum come to an end?
  sum: {
    height: 300, last: 250,
    desc: 'Partial sums of a series.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'mz-s', 12, () => change()), T = slider(fig, 'mz-t', 10, () => change()); const change = () => { goals.update(); draw(); }; const s = () => S.v / 10, A = () => sums(s()), now = () => A()[T.v - 1], grow = () => 1 - A()[Math.floor(T.v / 2) - 1] / now();
      function draw() {
        S.show(dec(s(), 1)); T.show(String(T.v)); fig.clear(); frame(P, 142, 126); const a = A(), m = Math.max(4, ...a), X = (/** @type {number} */ R) => -122 + 4.2 * R, Y = (/** @type {number} */ v) => -100 + (206 * v) / m; P.path([[-122, -100], [132, -100]], { stroke: paint('mute') }); for (const R of [1, 20, 40, 60]) P.text([X(R), -115], String(R), SMALL, 0, 4); P.path([[X(T.v), -100], [X(T.v), Y(now())]], { stroke: paint('yellow'), 'stroke-dasharray': '4 4' }); P.path(a.map((v, i) => /** @type {Pt} */ ([X(i + 1), Y(v)])), { stroke: paint('blue'), 'stroke-width': 2.6 }); P.dot([X(T.v), Y(now())], 6, paint('yellow'));
        const l = lines(fig, 312); l(48, `sum: ${dec(now(), 3)}`, bold('yellow')); l(82, 'share of the second half:', START); l(104, `${dec(100 * grow(), 1)} %`, bold(grow() < 0.01 ? 'green' : 'pink'));
      }
      const start = () => { S.v = 12; T.v = 10; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Take $s\\le1.6$, and bring the share of the second half below $1$ %.', setup: start, check: () => (S.v > 16 ? 'take a smaller $s$.' : grow() < 0.01 || `the share is $${dec(100 * grow(), 1)}$ %.`), why: '$s=1.5$ or $1.6$ and a large $R$. The closer $s$ is to $1$, the more terms we need.' },
          { goal: 'Bring the sum above $20$.', setup: start, check: () => (now() > 20 || `the sum is $${dec(now(), 3)}$.`), why: 'This needs $s\\lt1$ and a large $R$. Then the sum grows without limit.' },
          { goal: 'Take $s=1$, and bring the share of the second half below $10$ %.', setup: start, impossible: true, check: () => (S.v !== 10 ? 'take $s=1$.' : grow() < 0.1 || `the share is $${dec(100 * grow(), 1)}$ %.`), why: 'For $s=1$ each doubling of $R$ adds about $\\frac6\\pi\\ln2\\approx1.32$. So there is no limit. With more terms the share falls, but very slowly: for $R=60$ it is still $13.8$ %.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large do the coefficients become?
  hecke: {
    height: 300, last: 250,
    desc: 'Coefficients at the powers of a prime.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'mz-a', 15, () => change()); let p = 2; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('mz-p', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), a = () => A.v / 10, W = () => powers(a()), out = () => Math.abs(a()) > limit(p), over = () => W().some((v, k) => Math.abs(v) > k + 1 + 1e-9);
      function draw() {
        seen1(); A.show(neg(a())); fig.clear(); frame(P, 142, 126); const w = W(), m = Math.max(11, ...w.map(Math.abs)), X = (/** @type {number} */ k) => -124 + 24.5 * k, Y = (/** @type {number} */ v) => 4 + (104 * v) / m; P.path([[-132, 4], [134, 4]], { stroke: paint('mute') }); w.forEach((v, k) => { P.path(corners(X(k) - 7, Math.min(4, Y(v)), 14, Math.abs(Y(v) - 4)), { close: 1, fill: paint(Math.abs(v) > k + 1 + 1e-9 ? 'pink' : 'blue'), stroke: 'none' }); P.text([X(k), -115], String(k), SMALL, 0, 4); }); for (const s of [1, -1]) P.path([[X(0), Y(s)], [X(10), Y(11 * s)]], { stroke: paint('yellow'), 'stroke-dasharray': '5 4', 'stroke-width': 1.6 });
        const l = lines(fig, 312); l(48, `largest: ${big(Math.round(Math.max(...w.map(Math.abs)) * 10) / 10)}`, BOLD); l(82, `proved: at most ${dec(limit(p), 3)}`, START); l(104, out() ? 'a is excluded' : 'a is not excluded', bold(out() ? 'pink' : 'green'));
      }
      const start = () => { p = 2; A.v = 15; };
      const goals = fig.goals({
        state: () => [p, A.v],
        targets: [
          { goal: 'Find a number $a$ that is not excluded, so that a bar crosses a dashed line.', setup: start, check: () => (out() ? '$a$ is excluded.' : over() || 'no bar crosses a dashed line.'), why: 'This needs $|a|>2$. For $p=2$ there is no room for it in our steps, but for larger primes there is.' },
          { goal: 'Take a number $a$ that is not excluded, and bring a bar above $10\\,000$.', setup: start, check: () => (out() ? '$a$ is excluded.' : Math.max(...W().map(Math.abs)) > 10000 || 'no bar is so high.'), why: '$p=10\\,007$ and $a=3$ or $-3$, for example. Ramanujan’s conjecture says that this never happens for a cusp form.' },
          { goal: 'Take $|a|\\le2$, and let a bar cross a dashed line.', setup: start, impossible: true, check: () => (Math.abs(a()) > 2 ? 'take $a$ between $-2$ and $2$.' : over() || 'no bar crosses a dashed line.'), why: 'Write $a=2\\cos\\theta$. Then the bar with the number $k$ is $\\frac{\\sin(k+1)\\theta}{\\sin\\theta}$, and this is at most $k+1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many forms are there?
  count: {
    height: 300, last: 250,
    desc: 'A staircase and a smooth curve.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'mz-c', 120, () => change()); let k = 'a'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('mz-w', () => k, (/** @type {string} */ v) => { k = v; change(); }), r = () => S.v / 10, g = (/** @type {number} */ x) => (k === 'a' ? weyl(x) : better(x));
      function draw() {
        seen1(); S.show(dec(r(), 1)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => -126 + (256 * (x - 5)) / 18.5, Y = (/** @type {number} */ n) => -96 + (k === 'a' ? 4.5 : 12) * n; P.path([[-126, -96], [132, -96]], { stroke: paint('mute') }); for (const x of [5, 10, 15, 20]) P.text([X(x), -112], String(x), SMALL, 0, 4); const steps = [[X(5), Y(0)], ...FORMS.flatMap((x, i) => [[X(x), Y(i)], [X(x), Y(i + 1)]]), [X(23.5), Y(17)]]; P.path(/** @type {Pt[]} */ (steps), { stroke: paint('blue'), 'stroke-width': 2.4 }); P.path(range(0, 185).map((i) => /** @type {Pt} */ ([X(5 + i / 10), Y(g(5 + i / 10))])), { stroke: paint('yellow'), 'stroke-width': 2.4 }); P.dot([X(r()), Y(count(r()))], 5.5, paint('blue')); P.dot([X(r()), Y(g(r()))], 5.5, paint('yellow'));
        const l = lines(fig, 312); l(48, `forms up to r: ${count(r())}`, bold('blue')); l(70, `curve: ${dec(g(r()), 2)}`, bold('yellow'));
      }
      const start = () => { k = 'a'; S.v = 120; };
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take the full formula, and let the number of forms be larger than the curve by more than $0.75$.', setup: start, check: () => (k !== 'b' ? 'take the full formula.' : count(r()) - better(r()) > 0.75 || `the difference is $${dec(count(r()) - better(r()), 2)}$.`), why: 'For example $r=14.4$, $19.5$, $20.2$ or $23.4$. The staircase crosses the curve again and again.' },
          { goal: 'Take only the first term, and let the curve be higher than the number of forms by more than $25$.', setup: start, check: () => (k !== 'a' ? 'take the first term.' : weyl(r()) - count(r()) > 25 || `the difference is $${dec(weyl(r()) - count(r()), 2)}$.`), why: 'The first term alone is a bad guess for these numbers. The reason is the continuous part of the spectrum.' },
          { goal: 'Take only the first term, and let it be smaller than the number of forms.', setup: start, impossible: true, check: () => (k !== 'a' ? 'take the first term.' : weyl(r()) < count(r()) || 'the curve is higher.'), why: 'The second term $-\\frac{2r}\\pi\\ln r$ is large and negative. It loses against $\\frac{r^2}{12}$ only very slowly.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
