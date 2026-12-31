// ABOUTME: The figures of the page on theta functions: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/theta-planes.mjs for the live figures.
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

const PI = Math.PI;
/** The terms 1, 2e^(πi·τ), 2e^(4πi·τ), … of θ(x + iy) up to n = N. @param {number} x @param {number} y @param {number} N @returns {Pt[]} */
export const terms = (x, y, N) => Array.from({ length: N + 1 }, (_, n) => { const r = (n ? 2 : 1) * Math.exp(-PI * n * n * y); return /** @type {Pt} */ ([r * Math.cos(PI * n * n * x), r * Math.sin(PI * n * n * x)]); });
/** The partial sum of θ. @param {number} x @param {number} y @param {number} [N] @returns {Pt} */
export const theta = (x, y, N = 24) => terms(x, y, N).reduce((s, t) => /** @type {Pt} */ ([s[0] + t[0], s[1] + t[1]]), /** @type {Pt} */ ([0, 0]));
/** The points (a, b) with whole numbers and αa² + βab + γb² = m. @param {number[]} Q @param {number} m */
export const solve = ([p, q, r], m) => { const out = /** @type {Pt[]} */ ([]), K = Math.ceil(Math.sqrt(2 * m)) + 1; for (let a = -K; a <= K; a++) for (let b = -K; b <= K; b++) if (p * a * a + q * a * b + r * b * b === m) out.push([a, b]); return out; };
/** The number of divisors of m with the remainder r modulo 4. @param {number} m @param {number} r */
export const divisors = (m, r) => { let c = 0; for (let d = 1; d <= m; d++) if (m % d === 0 && d % 4 === r) c++; return c; };
/** The coefficients of ∏(1 − qⁿ)ᵏ up to q^M. @param {number} k @param {number} M */
export const power = (k, M) => { const c = [1, ...Array(M).fill(0)]; for (let n = 1; n <= M; n++) for (let j = 0; j < k; j++) for (let i = M; i >= n; i--) c[i] -= c[i - n]; return c; };
/** Twice the energy and the charge of a set of places; the place i stands for i − 7/2, and all lower places are full. @param {boolean[]} S */
export const state = (S) => S.reduce((r, v, i) => { const s = 2 * i - 7; if (s > 0 && v) return { charge: r.charge + 1, energy: r.energy + s }; if (s < 0 && !v) return { charge: r.charge - 1, energy: r.energy - s }; return r; }, { charge: 0, energy: 0 });
/** How far each bead stands above its place in the lowest state with the same charge, from the top on. @param {boolean[]} S */
export const parts = (S) => { const n = state(S).charge; return S.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).reverse().map((i, j) => i - (3 + n - j)).filter((x) => x > 0); };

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

const half = (/** @type {number} */ n) => (n % 2 ? `${n}/2` : String(n / 2)), dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k));
export const FIGURES = {
  // The sum as a path of arrows.
  path: {
    height: 300, last: 250,
    desc: 'The complex plane with a path of arrows from 0. The first arrow is 1, the next ones are the terms of the theta series for n = 1, 2, 3 and so on. The yellow point is the sum.',
    draw(fig) {
      const U = 48, P = fig.plane(152, 140, 1, 142, 126, true), X = slider(fig, 'th-x', 5, () => change()), Y = slider(fig, 'th-y', 1, () => change()); const change = () => { goals.update(); draw(); }, x = () => X.v / 12, y = () => Y.v / 10, frac = (/** @type {number} */ n) => { const g = [12, 6, 4, 3, 2, 1].find((d) => n % d === 0 && 12 % d === 0) ?? 1; return 12 / g === 1 ? String(n / 12) : `${n / g}/${12 / g}`; }, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * (z[0] - 1), U * z[1]]);
      function draw() {
        X.show(frac(X.v)); Y.show(dec(y(), 1)); fig.clear(); frame(P, 142, 126); P.path([[-142, 0], [142, 0]], { stroke: paint('line') }); P.path([[-U, -126], [-U, 126]], { stroke: paint('line') }); for (const k of [-1, 1, 2, 3]) { P.path([[U * (k - 1), -3], [U * (k - 1), 3]], { stroke: paint('mute') }); P.text([U * (k - 1), -112], neg(k), SMALL, 0, 4); }
        let z = /** @type {Pt} */ ([0, 0]); terms(x(), y(), 8).forEach((t, n) => { const w = /** @type {Pt} */ ([z[0] + t[0], z[1] + t[1]]); if (Math.hypot(t[0], t[1]) > 0.3) go(P, at(z), at(w), 0, n % 2 ? 'pink' : 'blue', 2.4); else P.path([at(z), at(w)], { stroke: paint(n % 2 ? 'pink' : 'blue'), 'stroke-width': 2.4 }); z = w; }); const s = theta(x(), y()); P.dot(at(s), 6, paint('yellow'), WHITE);
        const l = lines(fig, 312); l(48, `τ = ${frac(X.v)} + ${Y.v === 10 ? '' : dec(y(), 1)}i`, BOLD); l(84, 'the sum:', bold('yellow')); l(108, `${dec(s[0])} ${s[1] < -0.0005 ? '−' : '+'} ${dec(Math.abs(s[1]))}i`, bold('yellow')); l(144, `its absolute value: ${dec(Math.hypot(s[0], s[1]))}`); l(192, 'blue: n even', bold('blue')); l(216, 'pink: n odd', bold('pink'));
      }
      const start = () => { X.v = 5; Y.v = 1; };
      const goals = fig.goals({
        state: () => [X.v, Y.v],
        targets: [
          { goal: 'Find a number $x$ for which all arrows point to the right.', setup: start, check: () => X.v % 24 === 0 || 'some arrows have another direction.', hint: 'The arrow number $n$ has the angle $\\pi n^2x$.', why: 'For $x=0$ and for $x=2$ all angles are multiples of a full turn. Then the sum has the largest absolute value for this $y$.' },
          { goal: 'Find an $x$ for which the pink arrows point to the left and the blue ones to the right.', setup: start, check: () => X.v === 12 || 'the arrows do not point so.', hint: '$n^2$ is odd exactly if $n$ is odd.', why: 'For $x=1$ the term number $n$ has the sign $(-1)^n$. For small $y$ almost everything cancels.' },
          { goal: 'Make the sum exactly $0$.', setup: () => { X.v = 11; Y.v = 1; }, impossible: true, check: () => { const s = theta(x(), y()), r = Math.hypot(s[0], s[1]); return `the absolute value is $${r < 0.01 ? r.toFixed(4) : r.toFixed(3)}$.`; }, why: 'It gets very small for $x=1$, but it is never $0$. Section 5 shows why: the theta function is a product of numbers that are not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The period 2.
  period: {
    height: 300, last: 250,
    desc: 'The real part of theta of x plus iy as a blue curve for x from 0 to 4, and the same curve moved to the right, in yellow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'th-s', 2, () => change()), Y = slider(fig, 'th-h', 2, () => change()); const change = () => { goals.update(); draw(); }, s = () => S.v / 4, y = () => Y.v / 10, at = (/** @type {number} */ x, /** @type {number} */ v) => /** @type {Pt} */ ([-112 + 60 * x, -52 + 46 * v]), quarter = (/** @type {number} */ n) => (n % 4 === 0 ? String(n / 4) : n % 2 === 0 ? `${n / 2}/2` : `${n}/4`), gap = () => { let m = 0; for (let i = 0; i <= 80; i++) m = Math.max(m, Math.abs(theta(i / 40, y())[0] - theta(i / 40 - s(), y())[0])); return m; }, wave = () => theta(0, y())[0] - 1;
      function draw() {
        S.show(quarter(S.v)); Y.show(dec(y(), 1)); fig.clear(); frame(P, 142, 126); P.path([at(0, 0), at(4, 0)], { stroke: paint('mute') }); P.path([at(0, 1), at(4, 1)], { stroke: paint('line'), 'stroke-dasharray': '4 5' }); for (const k of [0, 1, 2, 3, 4]) { P.path([at(k, 0), at(k, -0.06)], { stroke: paint('mute') }); P.text([-112 + 60 * k, -112], String(k), SMALL, 0, 4); } for (const k of [1, 2, 3]) P.text(at(0, k), String(k), SMALL, -12, 4);
        const C = (/** @type {number} */ d) => Array.from({ length: 161 }, (_, i) => at(i / 40, theta(i / 40 - d, y())[0])); P.path(C(0), { stroke: paint('blue'), 'stroke-width': 5 }); P.path(C(s()), { stroke: paint('yellow'), 'stroke-width': 2 });
        const l = lines(fig, 312), d = gap(); l(48, 'blue: real part of θ(x + iy)', bold('blue')); l(72, `yellow: moved by ${quarter(S.v)}`, bold('yellow')); l(108, d < 1e-6 ? 'the curves are equal' : 'largest distance:', bold(d < 1e-6 ? 'green' : 'pink')); if (d >= 1e-6) l(132, d < 0.001 ? 'below 0.001' : dec(d), bold('pink')); l(168, 'largest value of |θ − 1|:'); l(192, dec(wave()), BOLD); l(228, 'dashed: the height 1');
      }
      const start = () => { S.v = 2; Y.v = 2; };
      const goals = fig.goals({
        state: () => [S.v, Y.v],
        targets: [
          { goal: 'Move the curve by $s\\gt0$ so that it falls on itself.', setup: start, check: () => (S.v === 0 ? 'the curve has not moved.' : S.v === 8 || 'the two curves are different.'), hint: 'All the numbers $\\pi n^2s$ must be multiples of $2\\pi$.', why: 'So $\\theta(\\tau+2)=\\theta(\\tau)$. The term with $n=1$ alone already needs the period $2$.' },
          { goal: 'Choose $y$ so that $|\\theta-1|$ is always smaller than $0.2$.', setup: start, check: () => wave() < 0.2 || `the largest value is $${wave().toFixed(3)}$.`, hint: 'The term with $n=1$ has the size $2e^{-\\pi y}$.', why: 'Far up in the upper half-plane only the term $1$ remains. The others fall like $e^{-\\pi n^2y}$, and this is very fast.' },
          { goal: 'Find a height $y$ for which the curve falls on itself when it is moved by $1$.', setup: () => { S.v = 4; Y.v = 2; }, impossible: true, check: () => (S.v !== 4 ? 'the curve is not moved by $1$.' : 'the two curves are different.'), why: 'When $x$ grows by $1$, the term with $n=1$ changes its sign. For large $y$ the difference is small, but it is never $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Cut the two sums: truncation error or missing factor.
  cut: {
    height: 300, last: 250,
    desc: 'Two bars that are put together from the terms of two sums, up to the term number N. The upper one belongs to t, the lower one to 1/t. A button decides if the lower sum is divided by the square root of t.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), LIST = [0.1, 0.2, 0.5, 1, 2, 5], NAME = ['1/10', '1/5', '1/2', '1', '2', '5'], T = slider(fig, 'th-t', 0, () => change()), N = slider(fig, 'th-n', 1, () => change()); let k = '1'; const change = () => { goals.update(); draw(); }, show = fig.choice('th-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), t = () => LIST[T.v], f = () => (k === '1' ? 1 / Math.sqrt(t()) : 1), A = () => theta(0, t(), N.v)[0], B = () => f() * theta(0, 1 / t(), N.v)[0], d = () => Math.abs(A() - B());
      function draw() {
        show(); T.show(NAME[T.v]); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const U = 72, X = -122; for (const v of [0, 1, 2, 3]) { P.path([[X + U * v, -84], [X + U * v, 92]], { stroke: paint('line') }); P.text([X + U * v, -84], String(v), SMALL, 0, 18); }
        for (const [y0, tt, g, c] of /** @type {[number, number, number, string][]} */ ([[24, t(), 1, 'blue'], [-62, 1 / t(), f(), 'yellow']])) { let x = X; terms(0, tt, N.v).forEach((z, n) => { const w = z[0] * g * U; if (w > 0.4) P.path(corners(x, y0, w, 46), { close: 1, fill: wash(c, n % 2 ? 22 : 46), stroke: paint(c), 'stroke-width': 1 }); if (w > 14) P.text([x + w / 2, y0 + 23], String(n), NUM, 0, 5); x += w; }); }
        const l = lines(fig, 312); l(48, 'upper bar: e^{−πn²t}', bold('blue')); l(72, `sum: ${A().toFixed(4)}`, bold('blue')); l(108, 'lower bar: e^{−πn²/t}', bold('yellow')); l(132, k === '1' ? 'divided by √t' : 'without the factor'); l(156, `sum: ${B().toFixed(4)}`, bold('yellow')); l(192, 'terms from −N to N'); l(228, `difference: ${d() < 0.0001 ? 'below 0.0001' : d().toFixed(4)}`, bold(d() < 0.001 ? 'green' : 'pink'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ i) => () => { T.v = i; N.v = 1; k = v; };
      const goals = fig.goals({
        state: () => [T.v, N.v, k],
        targets: [
          { goal: 'Take $t=\\frac1{10}$ and the factor. Make the difference smaller than $0.001$.', setup: start('1', 0), check: () => (T.v !== 0 ? 'take $t=\\frac1{10}$.' : k !== '1' ? 'the factor is missing.' : d() < 0.001 || `the difference is $${d().toFixed(4)}$.`), hint: 'Which of the two bars still grows if $N$ grows?', why: 'The lower sum is complete with a single term. The upper one needs all terms up to $n=4$. The difference came only from the cut.' },
          { goal: 'Take the factor away. Find a $t$ for which the sums agree all the same.', setup: start('0', 0), check: () => (k !== '0' ? 'the factor is still there.' : d() < 0.001 || `the difference is $${d().toFixed(4)}$.`), hint: 'When are $t$ and $\\frac1t$ equal?', why: 'For $t=1$ both sums are the same, and $\\sqrt t=1$. So a test at this one place cannot find the missing factor.' },
          { goal: 'Take $t=\\frac1{10}$ without the factor, and make the difference smaller than $0.001$.', setup: start('0', 0), impossible: true, check: () => (T.v !== 0 ? 'take $t=\\frac1{10}$.' : k !== '0' ? 'the factor is there.' : `the difference is $${d().toFixed(4)}$.`), why: 'A larger $N$ removes only the error of the cut. The sums go to $\\sqrt{10}$ and to $1$, nearly. This difference does not go away: here a factor is missing.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sums of two squares.
  circle: {
    height: 300, last: 250,
    desc: 'The points with whole coordinates in the plane, and the circle around 0 with the radius square root of m. The points on the circle are yellow.',
    draw(fig) {
      const U = 16.6, P = fig.plane(152, 140, U, 142 / U, 126 / U, true), M = slider(fig, 'th-m', 5, () => change()); const change = () => { goals.update(); draw(); }, m = () => M.v, on = () => solve([1, 0, 1], m());
      function draw() {
        M.show(String(m())); fig.clear(); frame(P, 142 / U, 126 / U); for (let a = -8; a <= 8; a++) for (let b = -7; b <= 7; b++) P.dot([a, b], 1.8, paint('mute')); const r = Math.sqrt(m()); if (r) P.path(Array.from({ length: 73 }, (_, i) => /** @type {Pt} */ ([r * Math.cos((PI * i) / 36), r * Math.sin((PI * i) / 36)])), { close: 1, stroke: paint('blue'), 'stroke-width': 1.8 }); for (const z of on()) P.dot(z, 5, paint('yellow'), WHITE);
        const l = lines(fig, 312), a = divisors(m(), 1), b = divisors(m(), 3); l(48, `a^{2} + b^{2} = ${m()}`, bold('blue')); l(72, `solutions: ${on().length}`, bold('yellow')); l(120, 'divisors of m with remainder'); l(144, `1 modulo 4: ${m() ? a : '–'}`); l(168, `3 modulo 4: ${m() ? b : '–'}`); if (m()) l(204, `4 · (${a} − ${b}) = ${4 * (a - b)}`, bold('green'));
      }
      const start = () => { M.v = 5; };
      const goals = fig.goals({
        state: () => [M.v],
        targets: [
          { goal: 'Find a number $m$ with $12$ solutions.', setup: start, check: () => on().length === 12 || `there ${on().length === 1 ? 'is $1$ solution' : `are $${on().length}$ solutions`}.`, hint: 'It needs three more divisors with the remainder $1$ than with the remainder $3$.', why: 'For example $25=0^2+5^2=3^2+4^2$. The divisors $1,5,25$ all have the remainder $1$. The number $50$ works as well.' },
          { goal: 'Find an $m$ with the remainder $1$ modulo $4$ that has no solution.', setup: start, check: () => (m() % 4 !== 1 ? `$${m()}$ has the remainder $${m() % 4}$.` : on().length === 0 || `there ${on().length === 1 ? 'is $1$ solution' : `are $${on().length}$ solutions`}.`), hint: 'It must have as many divisors of one kind as of the other.', why: '$21=3\\cdot7$, $33$ and $57$ are such numbers. For $21$ the divisors $1,21$ have the remainder $1$, and $3,7$ have the remainder $3$.' },
          { goal: 'Find an $m$ with exactly $6$ solutions.', setup: start, impossible: true, check: () => `there ${on().length === 1 ? 'is $1$ solution' : `are $${on().length}$ solutions`}.`, why: 'A quarter turn sends solutions to solutions. For $m\\gt0$ this puts them into groups of four, so their number is divisible by $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Beads on half-integers: the proof of the triple product.
  beads: {
    height: 300, last: 250,
    desc: 'Eight places in a column, with the numbers from 7/2 at the top down to −7/2. Each one is full or empty. A line separates the positive from the negative places. All lower places are full, all higher ones are empty.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), low = [true, true, true, true, false, false, false, false]; let S = low.slice(); const change = () => { goals.update(); draw(); }, y = (/** @type {number} */ i) => -105 + 30 * i, st = () => state(S), name = (/** @type {number} */ i) => `${2 * i < 7 ? '−' : ''}${Math.abs(2 * i - 7)}/2`;
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path([[-120, 0], [120, 0]], { stroke: paint('mute'), 'stroke-dasharray': '5 4' }); const n = st().charge, L = parts(S);
        S.forEach((v, i) => { const base = i < 4 + n; ring(P, [-20, y(i)], 11, { fill: v ? paint(i > 3 ? 'yellow' : 'blue') : 'var(--inset)', stroke: paint(v ? (i > 3 ? 'yellow' : 'blue') : 'mute'), 'stroke-width': 2 }); P.text([-70, y(i)], name(i), NUM, 0, 5); P.tap(`b${i}`, `place ${name(i)}: ${v ? 'full' : 'empty'}`, v, corners(-42, y(i) - 15, 44, 30), () => { S = S.map((w, j) => (j === i ? !w : w)); change(); }); if (base) P.path(corners(34, y(i) - 7, 14, 14), { close: 1, fill: wash('green', 40), stroke: paint('green'), 'stroke-width': 1.2 }); });
        const l = lines(fig, 312); l(48, 'charge: full above the line'); l(72, 'minus empty below it'); l(96, `charge n = ${neg(n)}`, bold('blue')); l(132, `energy: ${half(st().energy)}`, bold('yellow')); l(156, `lowest for this n: ${half(n * n)}`, bold('green')); l(192, `steps up: ${L.length ? L.join(' + ') : 'none'}`, BOLD); l(228, 'green: the lowest state');
      }
      const start = () => { S = low.slice(); };
      const goals = fig.goals({
        state: () => [...S],
        targets: [
          { goal: 'Make a state with the charge $1$ and the smallest possible energy.', setup: start, check: () => (st().charge !== 1 ? `the charge is $${st().charge}$.` : st().energy === 1 || 'there is a state with less energy.'), hint: 'Fill one place above the line.', why: 'The lowest state with the charge $n$ fills the first $n$ places above the line. Its energy is $\\frac12+\\frac32+\\dots+\\frac{2n-1}2=\\frac{n^2}2$.' },
          { goal: 'Make a state with the charge $2$ and the energy $4$.', setup: start, check: () => (st().charge !== 2 ? `the charge is $${st().charge}$.` : st().energy === 8 || 'the energy is not $4$.'), hint: 'The lowest state has the energy $2$. Move beads up by two steps in all.', why: 'Each state comes from the lowest one with the same charge: move the top bead up, then the next one by at most as many steps, and so on. There are two ways to do this here: $2$ and $1+1$.' },
          { goal: 'Make a state with the charge $2$ and the energy $1$.', setup: start, impossible: true, check: () => (st().charge !== 2 ? `the charge is $${st().charge}$.` : 'the energy is not $1$.'), why: 'The smallest energy for the charge $2$ is $\\frac{2^2}2=2$. This is why the exponents $\\frac{n^2}2$ occur in the theta function.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Powers of the eta function.
  powers: {
    height: 300, last: 250,
    desc: 'Twenty-one bars: the coefficients of the k-th power of the product of 1 minus q to the n, from q^0 to q^20. Positive ones go up and are blue, negative ones go down and are pink. The heights grow with the logarithm.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'th-k', 4, () => change()); const change = () => { goals.update(); draw(); }, k = () => K.v + 1, c = () => power(k(), 20), zero = () => c().filter((v) => v === 0).length;
      function draw() {
        K.show(String(k())); fig.clear(); frame(P, 142, 126); const A = c(), top = Math.log(1 + Math.max(...A.map(Math.abs))); P.path([[-126, 0], [126, 0]], { stroke: paint('mute') }); A.forEach((v, i) => { const x = -120 + 12 * i, h = (92 * Math.log(1 + Math.abs(v))) / Math.max(top, 1.6); if (v) P.path(corners(x - 4, v > 0 ? 0 : -h, 8, h), { close: 1, fill: paint(v > 0 ? 'blue' : 'pink'), stroke: 'none' }); else P.dot([x, 0], 2, paint('mute')); if (i % 5 === 0) P.text([x, -112], String(i), SMALL, 0, 4); });
        const l = lines(fig, 312); l(48, `the power k = ${k()}`, BOLD); l(84, 'the first coefficients:'); l(108, A.slice(0, 5).map((v) => neg(v)).join(', '), bold('blue')); l(144, `zeros among the 21 bars: ${zero()}`); l(180, 'τ → τ + 1 multiplies η^k'); l(204, k() === 24 ? 'by 1' : `by a turn of ${15 * k()}°`, bold(k() === 24 ? 'green' : 'pink')); l(240, 'numbers below: exponents');
      }
      const start = () => { K.v = 4; };
      const goals = fig.goals({
        state: () => [K.v],
        targets: [
          { goal: 'Find a power for which all coefficients are $0$, $1$ or $-1$.', setup: start, check: () => c().every((v) => Math.abs(v) < 2) || 'there is a larger coefficient.', hint: 'Try the smallest power.', why: 'For $k=1$ the exponents with a coefficient different from $0$ are $0,1,2,5,7,12,15,\\dots$, the numbers $\\frac{n(3n-1)}2$. This is Euler’s theorem from section 5.' },
          { goal: 'Find a power $k\\gt1$ for which at least $15$ of the bars are zero.', setup: start, check: () => (k() === 1 ? 'here $k=1$.' : zero() >= 15 || `there are $${zero()}$ zeros.`), hint: 'Try small powers.', why: 'For $k=3$ Jacobi found $\\prod(1-q^n)^3=1-3q+5q^3-7q^6+9q^{10}-\\cdots$. The exponents are $0,1,3,6,10,\\dots$.' },
          { goal: 'Find a power $k\\lt24$ of $\\eta$ that does not change under $\\tau\\mapsto\\tau+1$.', setup: start, impossible: true, check: () => (k() === 24 ? 'here $k=24$.' : `it is multiplied by a turn of $${15 * k()}^\\circ$.`), why: 'Each factor $\\eta$ gives a turn of $15^\\circ$, because of the $\\frac1{24}$ in its definition. Only $24$ of them give a full turn.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three lattices.
  lattice: {
    height: 300, last: 250,
    desc: 'The points of a lattice in the plane and a circle around 0. The points on the circle are yellow.',
    draw(fig) {
      const U = 29, P = fig.plane(152, 140, U, 142 / U, 126 / U, true), M = slider(fig, 'th-l', 1, () => change()), FORM = /** @type {Record<string, number[]>} */ ({ q: [1, 0, 1], h: [2, 2, 2], r: [1, 0, 2] }), BASE = /** @type {Record<string, number[]>} */ ({ q: [1, 0, 0, 1], h: [Math.SQRT2, 0, Math.SQRT1_2, Math.sqrt(1.5)], r: [1, 0, 0, Math.SQRT2] }); let k = 'q'; const change = () => { goals.update(); draw(); }, show = fig.choice('th-g', () => k, (/** @type {string} */ v) => { k = v; change(); }), m = () => M.v + 1, on = () => solve(FORM[k], m()), at = (/** @type {Pt} */ [a, b]) => { const B = BASE[k]; return /** @type {Pt} */ ([a * B[0] + b * B[2], a * B[1] + b * B[3]]); };
      function draw() {
        show(); M.show(String(m())); fig.clear(); frame(P, 142 / U, 126 / U); for (let a = -8; a <= 8; a++) for (let b = -6; b <= 6; b++) { const z = at([a, b]); if (Math.abs(z[0]) < 4.8 && Math.abs(z[1]) < 4.1) P.dot(z, 2.4, paint('mute')); } const r = Math.sqrt(m()); P.path(Array.from({ length: 73 }, (_, i) => /** @type {Pt} */ ([r * Math.cos((PI * i) / 36), r * Math.sin((PI * i) / 36)])), { close: 1, stroke: paint('blue'), 'stroke-width': 1.8 }); for (const z of on()) P.dot(at(z), 5, paint('yellow'), WHITE);
        const l = lines(fig, 312), C = [1, 2, 3, 4, 5, 6].map((j) => solve(FORM[k], j).length); l(48, `|v|^{2} = ${m()}`, bold('blue')); l(72, `points on the circle: ${on().length}`, bold('yellow')); l(120, 'points with |v|^{2} = 1, …, 6:'); l(144, C.join(', '), BOLD); l(180, 'area of a cell:'); l(204, k === 'q' ? '1' : k === 'h' ? '√3' : '√2', bold('green'));
      }
      const start = () => { k = 'q'; M.v = 1; };
      const goals = fig.goals({
        state: () => [k, M.v],
        targets: [
          { goal: 'Take the lattice of triangles. Find a circle with $12$ points.', setup: start, check: () => (k !== 'h' ? 'choose the lattice of triangles.' : on().length === 12 || `there are $${on().length}$ points.`), hint: 'All its $|v|^2$ are even. Go up to $14$.', why: 'A turn by $60^\\circ$ sends the lattice to itself. So the number of points on each circle is divisible by $6$.' },
          { goal: 'Find a lattice and a circle with exactly $2$ points.', setup: start, check: () => on().length === 2 || `there are $${on().length}$ points.`, hint: 'The lattice should not have many symmetries.', why: 'In the lattice of rectangles only $v$ and $-v$ have the length $1$. In the other two lattices each number is divisible by $4$ or by $6$.' },
          { goal: 'Find a lattice and a circle with exactly $3$ points.', setup: start, impossible: true, check: () => `there are $${on().length}$ points.`, why: 'With $v$ also $-v$ lies on the circle, and $v\\ne-v$. So the number of points is always even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
