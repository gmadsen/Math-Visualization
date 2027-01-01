// ABOUTME: The figures of the page on surgery theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/handle-planes.mjs for the live figures.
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
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return x; };
/** The places in [0, 1) where the curve y = nx + 1/4 on the torus meets the circle y = 1/2. @param {number} n */
export const meets = (n) => range(0, Math.abs(n) - 1).map((j) => (n > 0 ? (0.25 + j) / n : (0.75 + j) / -n));
/** What a surgery on the round circle in the 3-sphere gives. @param {number} n */
export const result = (n) => (n === 0 ? 'S² × S¹' : Math.abs(n) === 1 ? 'the sphere S³' : `the lens space L(${Math.abs(n)}, 1)`);
/** A curve over [-1.5, 1.5] whose ends lie on two sides of the line y = 0 (k = 'd') or both below it. @param {string} k @param {number} A @param {number} x */
export const wave = (k, A, x) => (k === 'd' ? 0.3 * x : -0.7) + A * (1 - (x / 1.5) ** 2) * Math.sin(5 * x + 0.4);
/** The crossings of the curve with the line, as [x, sign]. @param {string} k @param {number} A @returns {[number, number][]} */
export const crossings = (k, A) => { const L = /** @type {[number, number][]} */ ([]), at = (/** @type {number} */ i) => -1.5 + i / 400; for (const i of range(0, 1199)) { const a = wave(k, A, at(i)), b = wave(k, A, at(i + 1)); if (a < 0 !== b < 0) L.push([at(i) + (a / (a - b)) / 400, b > a ? 1 : -1]); } return L; };
/** The tables of the handles: each row belongs to one handle. @type {Record<string, number[][]>} */
export const TABLES = { p: [[2, 1], [1, 1]], q: [[3, 2], [4, 3]], r: [[3, 1], [1, 1]] };
/** Add s times one row to the other one. @param {number[][]} M @param {number} i @param {number} s */
export const slide = (M, i, s) => M.map((r, k) => (k === i ? r.map((v, c) => v + s * M[1 - i][c]) : [...r]));
export const cancelled = (/** @type {number[][]} */ M) => M.every((r) => Math.abs(r[0]) + Math.abs(r[1]) === 1) && M[0][0] * M[1][0] === 0 && M[0][1] * M[1][1] === 0;
export const det = (/** @type {number[][]} */ M) => M[0][0] * M[1][1] - M[0][1] * M[1][0];
/** The product of the elements tᵃ + t⁻ᵃ − 1 with tⁿ = 1, as a list of n coefficients. @param {number} n @param {number[]} L */
export const product = (n, L) => L.reduce((p, a) => p.map((_, i) => p[(i - a + n * 8) % n] + p[(i + a) % n] - p[i]), range(0, n - 1).map((i) => (i ? 0 : 1)));
/** The ranks of the kernels in each degree at the start, with the dimension and the rank that no surgery removes. @type {Record<string, { n: number, K: number[], fix: number }>} */
export const KERNELS = { a: { n: 7, K: [0, 0, 1, 2, 2, 1, 0, 0], fix: 0 }, b: { n: 8, K: [0, 0, 1, 1, 2, 1, 1, 0, 0], fix: 0 }, e: { n: 8, K: [0, 0, 0, 0, 8, 0, 0, 0, 0], fix: 8 } };
/** One surgery on a sphere of dimension k. Gives the new ranks, or a sentence that says why not. @param {string} c @param {number[]} K @param {number} k @returns {number[] | string} */
export const kill = (c, K, k) => {
  const { n, fix } = KERNELS[c], low = K.findIndex((v) => v > 0), M = [...K]; if (low >= 0 && low < k && low * 2 <= n) return `do degree ${low} first`;
  if (2 * k > n) return 'degree 4 is above the middle'; if (2 * k === n && K[k] > 0) { if (K[k] <= fix) return 'no class with x · x = 0'; M[k] -= 2; return M; }
  if (K[k] > 0) { M[k] -= 1; M[n - k] -= 1; return M; } M[k + 1] += 1; M[n - k - 1] += 1; return Math.max(...M) > 10 ? 'there are enough classes' : M;
};
/** The 16 values of q, for x = 0, a, b, a + b in the rows and 0, c, d, c + d in the columns. @param {number[]} v the values at a, b, c, d */
export const values = (v) => { const h = (/** @type {number} */ x, /** @type {number} */ y) => [0, x, y, (x + y + 1) % 2]; return h(v[0], v[1]).map((r) => h(v[2], v[3]).map((s) => (r + s) % 2)); };
export const arf = (/** @type {number[]} */ v) => (v[0] * v[1] + v[2] * v[3]) % 2;
export const order = (/** @type {number} */ k) => 28 / gcd(28, k);
/** An arrow with a head. @param {any} P @param {Pt} a @param {Pt} b @param {string} col */
const arrow = (P, a, b, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], c = [b[0] - 13 * u[0], b[1] - 13 * u[1]]; P.path([a, c], { stroke: col, 'stroke-width': 3 }); P.path([b, [c[0] - 6 * u[1], c[1] + 6 * u[0]], [c[0] + 6 * u[1], c[1] - 6 * u[0]]], { close: 1, fill: col, stroke: 'none' }); };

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // What does the new disk close?
  framing: {
    height: 300, last: 250,
    desc: 'A torus, drawn as a square whose opposite sides belong together, with a circle and a closed curve on it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'su-n', 8, () => change()); const change = () => { goals.update(); draw(); }, n = () => S.v - 5;
      function draw() {
        S.show(neg(n())); fig.clear(); frame(P, 142, 126); const q = 98, X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-q + 2 * q * x, 8 - q + 2 * q * y]); P.path(corners(-q, 8 - q, 2 * q, 2 * q), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([X(0, 0.5), X(1, 0.5)], { stroke: paint('orange'), 'stroke-width': 2.4, 'stroke-dasharray': '7 5' });
        const cuts = [0, ...range(1, Math.abs(n())).map((j) => (n() > 0 ? (j - 0.25) / n() : (j - 0.75) / -n())), 1]; for (const i of range(0, cuts.length - 2)) { const [a, b] = [cuts[i], cuts[i + 1]], m = (a + b) / 2, base = Math.floor(n() * m + 0.25), y = (/** @type {number} */ x) => n() * x + 0.25 - base; P.path([X(a, y(a)), X(b, y(b))], { stroke: paint('yellow'), 'stroke-width': 2.4 }); } for (const x of meets(n())) P.dot(X(x, 0.5), 5, paint('blue')); P.text([0, -108], 'along the circle', { ...SMALL }, 0, 0);
        const l = lines(fig, 312), c = Math.abs(n()); l(48, `framing n = ${neg(n())}`, bold('yellow')); l(84, `${pts(c, 'common point')}`, bold('blue')); l(120, 'the result is'); l(144, result(n()), bold('green')); l(180, n() ? `H₁ has ${pts(c, 'element')}` : 'H₁ is infinite');
      }
      const start = () => { S.v = 8; };
      const goals = fig.goals({
        state: () => [n()],
        targets: [
          { goal: 'Do a surgery on $S^3$ and get $S^3$ again.', setup: start, check: () => (Math.abs(n()) === 1 || (n() ? `$H_1$ has $${Math.abs(n())}$ elements.` : '$H_1$ is infinite.')), why: 'The framings $1$ and $-1$. The new disk meets the old one in a single point, and the two pieces form a sphere again.' },
          { goal: 'Get a result with infinitely many elements in $H_1$.', setup: start, check: () => (n() === 0 || `$H_1$ has $${Math.abs(n())}$ elements.`), why: 'For $n=0$ both curves are parallel. Two disks with the same border form a sphere $S^2$, one for each point of a circle.' },
          { goal: 'Get $S^3$ with a framing different from $1$ and $-1$.', setup: start, impossible: true, check: () => (Math.abs(n()) === 1 ? 'this framing does not count.' : n() ? `$H_1$ has $${Math.abs(n())}$ elements.` : '$H_1$ is infinite.'), why: 'The common points count the elements of $H_1$, and $H_1(S^3)=0$ has only one element.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which crossings can we remove?
  whitney: {
    height: 300, last: 250,
    desc: 'A wavy curve and a straight line. Each crossing has a sign.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'su-a', 2, () => change()); let k = 'd'; const change = () => { goals.update(); draw(); }, A = () => S.v / 10, C = () => crossings(k, A()), showK = fig.choice('su-e', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(dec(A(), 1)); showK(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([88 * x, 62 * y]); P.path([[-138, 0], [138, 0]], { stroke: paint('blue'), 'stroke-width': 2.4 }); P.path(range(0, 200).map((i) => -1.5 + (3 * i) / 200).map((x) => X(x, wave(k, A(), x))), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.4 }); for (const e of [-1.5, 1.5]) P.dot(X(e, wave(k, A(), e)), 5, paint('yellow'));
        const c = C(); for (const [x, s] of c) { P.dot([88 * x, 0], 7.5, paint(s > 0 ? 'green' : 'pink')); P.text([88 * x, 0], s > 0 ? '+' : '−', { ...SMALL, 'font-size': 14, 'font-weight': 700, fill: 'var(--on-accent)' }, 0, 5); }
        const l = lines(fig, 312), p = c.filter(([, s]) => s > 0).length; l(48, c.length ? pts(c.length, 'crossing') : 'no crossing', BOLD); l(84, `plus: ${p}`, bold('green')); l(108, `minus: ${c.length - p}`, bold('pink')); l(144, `sum of the signs: ${2 * p - c.length}`, BOLD);
      }
      const start = () => { S.v = 2; k = 'd'; };
      const goals = fig.goals({
        state: () => [A(), k.charCodeAt(0)],
        targets: [
          { goal: 'The ends lie on different sides. Make at least $5$ crossings.', setup: start, check: () => (k !== 'd' ? 'choose different sides.' : C().length >= 5 || `there ${C().length === 1 ? 'is one crossing' : `are $${C().length}$ crossings`}.`), why: 'A larger wave brings new crossings, always a plus and a minus together. The sum of the signs stays $1$.' },
          { goal: 'Both ends lie below the line. Remove all crossings.', setup: () => { S.v = 12; k = 's'; }, check: () => (k !== 's' ? 'choose the same side.' : C().length === 0 || `there are $${C().length}$ crossings.`), why: 'The sum of the signs is $0$. So each plus has a minus as a partner, and both can vanish together.' },
          { goal: 'The ends lie on different sides. Remove all crossings.', setup: start, impossible: true, check: () => (k !== 'd' ? 'choose different sides.' : `there ${C().length === 1 ? 'is one crossing' : `are $${C().length}$ crossings`}.`), why: 'The sum of the signs is $1$ for every wave. So at least one crossing is left.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can all handles be cancelled?
  slides: {
    height: 300, last: 250,
    desc: 'Two arrows in a plane with whole coordinates. The arrows span a parallelogram.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'p', M = TABLES.p, steps = 0, note = ''; const change = () => { goals.update(); draw(); }, ok = () => cancelled(M), showK = fig.choice('su-m', () => k, (/** @type {string} */ v) => { k = v; M = TABLES[v]; steps = 0; note = ''; change(); });
      fig.press('su-p', (/** @type {string} */ v) => { const N = slide(M, +v[0] - 1, v[1] === '+' ? 1 : -1); if (Math.max(...N.flat().map(Math.abs)) > 4 || Math.abs(N[0][1] + N[1][1]) > 7) note = 'the arrow would leave the picture'; else { M = N; steps += 1; note = ''; } change(); });
      function draw() {
        showK(); fig.clear(); frame(P, 142, 126); const u = 17, X = (/** @type {number[]} */ p) => /** @type {Pt} */ ([u * p[0], u * p[1]]); for (const x of range(-8, 8)) for (const y of range(-7, 7)) P.dot(X([x, y]), 1.6, paint('mute')); P.path([[0, 0], X(M[0]), X([M[0][0] + M[1][0], M[0][1] + M[1][1]]), X(M[1])], { close: 1, fill: `color-mix(in srgb, ${paint('green')} 18%, transparent)`, stroke: 'none' }); arrow(P, [0, 0], X(M[0]), paint('yellow')); arrow(P, [0, 0], X(M[1]), paint('blue'));
        const l = lines(fig, 312), row = (/** @type {number[]} */ r) => `${neg(r[0])},  ${neg(r[1])}`; l(48, `row 1:  ${row(M[0])}`, bold('yellow')); l(72, `row 2:  ${row(M[1])}`, bold('blue')); l(108, `area: ${Math.abs(det(M))}`, bold('green')); l(144, note || pts(steps, 'slide'), note ? bold('pink') : START); if (ok()) l(180, 'all handles cancel', bold('green'));
      }
      const start = () => { k = 'p'; M = TABLES.p; steps = 0; note = ''; };
      const goals = fig.goals({
        state: () => [...M.flat(), steps],
        targets: [
          { goal: 'Take the first table. Reach two rows that contain only one $1$ or $-1$ and otherwise zeros.', setup: start, check: () => (k !== 'p' ? 'take the first table.' : ok() || 'some handles still meet in the wrong way.'), why: 'Subtract row $2$ from row $1$, and then row $1$ from row $2$. Each new handle now meets exactly one old handle, and only once.' },
          { goal: 'Do the same for the second table, with at most $4$ slides.', setup: start, check: () => (k !== 'q' ? 'take the second table.' : !ok() ? 'some handles still meet in the wrong way.' : steps <= 4 || `you used $${steps}$ slides.`), why: 'This is the Euclidean algorithm for the two rows. It works for each table with the determinant $1$ or $-1$.' },
          { goal: 'Do the same for the third table.', setup: start, impossible: true, check: () => (k !== 'r' ? 'take the third table.' : `the area is $${Math.abs(det(M))}$.`), why: 'A slide does not change the area, and here it is $2$. In the end it would be $1$. So the homology of the pair is not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which products are 1?
  units: {
    height: 300, last: 250,
    desc: 'A ring of numbers, the coefficients of a product.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'su-c', 2, () => change()), S = ['x', 'y', 'z'].map((n, i) => slider(fig, `su-${n}`, i ? 0 : 1, () => change())); const change = () => { goals.update(); draw(); }, n = () => N.v + 3, L = () => S.map((s) => s.v), real = () => L().filter((a) => a % n()).length, U = () => product(n(), L()), one = () => U().every((v, i) => v === (i ? 0 : 1));
      function draw() {
        N.show(String(n())); S.forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const p = U(); P.path(range(0, 72).map((i) => /** @type {Pt} */ ([82 * Math.sin((i * Math.PI) / 36), 82 * Math.cos((i * Math.PI) / 36)])), { fill: 'none', stroke: paint('line'), 'stroke-width': 1.4 }); p.forEach((v, i) => { const t = (2 * Math.PI * i) / n(), c = /** @type {Pt} */ ([82 * Math.sin(t), 82 * Math.cos(t)]); P.dot(c, 19, v ? paint(v > 0 ? 'blue' : 'pink') : 'var(--panel)'); P.text(c, neg(v), { ...SMALL, 'font-size': 15, 'font-weight': 700, fill: v ? 'var(--on-accent)' : 'var(--mute)' }, 0, 5); P.text([50 * Math.sin(t), 50 * Math.cos(t)], i ? `t${i > 1 ? '⁰¹²³⁴⁵⁶⁷'[i] : ''}` : '1', { ...SMALL }, 0, 4); });
        const l = lines(fig, 312); l(48, `${pts(real(), 'factor')} different from 1`, BOLD); l(84, one() ? 'the product is 1' : 'the product is not 1', bold(one() ? 'green' : 'mute')); l(120, `sum of the coefficients: ${neg(p.reduce((a, b) => a + b, 0))}`);
      }
      const start = () => { N.v = 2; S.forEach((s, i) => { s.v = i ? 0 : 1; }); };
      const goals = fig.goals({
        state: () => [n(), ...L()],
        targets: [
          { goal: 'Take $n=5$, and find factors different from $1$ with the product $1$.', setup: start, check: () => (n() !== 5 ? 'take $n=5$.' : !real() ? 'all factors are $1$.' : one() || 'the product is not $1$.'), why: '$(t+t^{-1}-1)(t^2+t^{-2}-1)=1$. So these two elements are units.' },
          { goal: 'Do the same for $n=7$.', setup: start, check: () => (n() !== 7 ? 'take $n=7$.' : !real() ? 'all factors are $1$.' : one() || 'the product is not $1$.'), why: 'Here one needs the three factors with $1$, $2$ and $3$.' },
          { goal: 'Find factors with the product $0$.', setup: start, impossible: true, check: () => (one() ? 'the product is $1$.' : 'some coefficients are not $0$.'), why: 'The sum of the coefficients of a product is the product of the sums. Each factor has the sum $1+1-1=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we remove everything?
  killing: {
    height: 300, last: 250,
    desc: 'Bars for the degrees 2 to 6. The height is the number of classes that are too many.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'a', K = [...KERNELS.a.K], steps = 0, note = ''; const change = () => { goals.update(); draw(); }, left = () => K.reduce((a, b) => a + b, 0), showK = fig.choice('su-k', () => k, (/** @type {string} */ v) => { k = v; K = [...KERNELS[v].K]; steps = 0; note = ''; change(); });
      fig.press('su-d', (/** @type {string} */ v) => { const R = kill(k, K, +v); if (typeof R === 'string') note = R; else { K = R; steps += 1; note = ''; } change(); });
      function draw() {
        showK(); fig.clear(); frame(P, 142, 126); const n = KERNELS[k].n, u = 18; P.path([[-128, -86], [128, -86]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const d of range(2, 6)) { const x = 50 * (d - 4), mid = 2 * d === n; for (const j of range(0, K[d] - 1)) P.path(corners(x - 17, -84 + u * j, 34, u - 3), { close: 1, fill: paint(mid ? 'orange' : 2 * d < n ? 'blue' : 'violet'), stroke: 'none' }); P.text([x, -108], String(d), { ...SMALL, 'font-size': 14 }, 0, 5); }
        const l = lines(fig, 312); l(48, `dimension ${n}`, BOLD); l(84, left() ? `${left()} classes are too many` : 'nothing is left', bold(left() ? 'yellow' : 'green')); l(120, note || (steps === 1 ? '1 surgery' : `${steps} surgeries`), note ? bold('pink') : START);
      }
      const start = () => { k = 'a'; K = [...KERNELS.a.K]; steps = 0; note = ''; };
      const goals = fig.goals({
        state: () => [...K, steps],
        targets: [
          { goal: 'Take the dimension $7$, and remove all classes.', setup: start, check: () => (k !== 'a' ? 'take the dimension $7$.' : left() === 0 || `$${left()}$ classes are left.`), why: 'One surgery in degree $2$ and two in degree $3$. The classes above the middle vanish together with their partners.' },
          { goal: 'Take the first example in dimension $8$, and remove all classes.', setup: start, check: () => (k !== 'b' ? 'take the first example in dimension $8$.' : left() === 0 || `$${left()}$ classes are left.`), why: 'After the degrees $2$ and $3$ there are two classes in the middle. One of them has $x\\cdot x=0$, and one surgery removes both.' },
          { goal: 'Take the second example in dimension $8$, and remove all classes.', setup: start, impossible: true, check: () => (k !== 'e' ? 'take the second example in dimension $8$.' : `$${left()}$ classes are left.`), why: 'The form on these eight classes is the form $E_8$ with the signature $8$. Surgery does not change the signature.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Zeros against ones
  arf: {
    height: 300, last: 250,
    desc: 'A table with 16 fields. Each field shows the value 0 or 1 of a function q.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let v = [0, 0, 0, 0]; const change = () => { goals.update(); draw(); }, ones = () => values(v).flat().filter(Boolean).length;
      fig.press('su-q', (/** @type {string} */ s) => { v = v.map((x, i) => (i === +s ? 1 - x : x)); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const u = 48, V = values(v), at = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ ([-78 + u * j, 46 - u * i]); V.forEach((r, i) => r.forEach((x, j) => { const [a, b] = at(i, j); P.path(corners(a, b, u - 4, u - 4), { close: 1, fill: x ? paint('pink') : 'var(--panel)', stroke: paint(x ? 'pink' : 'blue'), 'stroke-width': 1.5 }); P.text([a + 22, b + 22], String(x), { ...SMALL, 'font-size': 16, 'font-weight': 700, fill: x ? 'var(--on-accent)' : paint('blue') }, 0, 5); })); ['0', 'a', 'b', 'a+b'].forEach((s, i) => P.text([-105, 68 - u * i], s, { ...SMALL, 'font-size': 14 }, 0, 5)); ['0', 'c', 'd', 'c+d'].forEach((s, j) => P.text([-56 + u * j, 105], s, { ...SMALL, 'font-size': 14 }, 0, 5));
        const l = lines(fig, 312); l(48, `q(a) = ${v[0]},  q(b) = ${v[1]}`, BOLD); l(72, `q(c) = ${v[2]},  q(d) = ${v[3]}`, BOLD); l(108, `${16 - ones()} zeros`, bold('blue')); l(132, `${ones()} ones`, bold('pink')); l(168, `Arf invariant ${arf(v)}`, bold(arf(v) ? 'pink' : 'blue'));
      }
      const start = () => { v = [0, 0, 0, 0]; };
      const goals = fig.goals({
        state: () => v,
        targets: [
          { goal: 'Get more ones than zeros.', setup: start, check: () => (ones() > 8 || `there are $${ones()}$ ones.`), why: 'For example $q(a)=q(b)=1$ and $q(c)=q(d)=0$. Then there are $10$ ones.' },
          { goal: 'Take $q(a)=q(b)=1$, and get more zeros than ones.', setup: start, check: () => (!v[0] || !v[1] ? 'choose $q(a)=q(b)=1$.' : ones() < 8 || `there are $${ones()}$ ones.`), why: 'With $q(c)=q(d)=1$ too. The two pairs cancel each other: there are $6$ ones, as for $q(a)=\\dots=q(d)=0$.' },
          { goal: 'Get exactly as many ones as zeros.', setup: start, impossible: true, check: () => (`there are $${ones()}$ ones and $${16 - ones()}$ zeros.`), why: 'There are only the two cases $6$ and $10$. The majority is the Arf invariant.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many copies give the usual sphere?
  clock: {
    height: 300, last: 250,
    desc: '28 points on a circle, and a path that jumps from point to point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'su-s', 2, () => change()), T = slider(fig, 'su-t', 2, () => change()); const change = () => { goals.update(); draw(); }, k = () => S.v, m = () => T.v + 1, end = () => (k() * m()) % 28;
      function draw() {
        S.show(String(k())); T.show(String(m())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ i, r = 96) => /** @type {Pt} */ ([r * Math.sin((i * Math.PI) / 14), r * Math.cos((i * Math.PI) / 14)]); P.path(range(0, m()).map((j) => at(k() * j)), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 1.8 }); for (const i of range(0, 27)) P.dot(at(i), i ? 3.6 : 6, paint(i ? 'mute' : 'green')); P.dot(at(end()), 7, paint(end() ? 'yellow' : 'green')); for (const i of range(0, 3)) P.text(at(7 * i, 114), String(7 * i), { ...SMALL }, 0, 4);
        const l = lines(fig, 312); l(48, `sphere number ${k()}`, BOLD); l(84, `${m() === 1 ? '1 copy gives' : `${m()} copies give`} number ${end()}`, bold(end() ? 'yellow' : 'green')); l(120, end() ? 'an exotic sphere' : 'the usual sphere', bold(end() ? 'orange' : 'green'));
      }
      const start = () => { S.v = 2; T.v = 2; };
      const goals = fig.goals({
        state: () => [k(), m()],
        targets: [
          { goal: 'Find an exotic sphere for which $7$ copies give the usual sphere.', setup: start, check: () => (!k() ? 'number $0$ is the usual sphere.' : m() !== 7 ? 'take $7$ copies.' : end() === 0 || `you get number $${end()}$.`), why: 'The numbers $4,8,12,16,20,24$ work, because $7\\cdot4=28$.' },
          { goal: 'Find a sphere for which $28$ copies give the usual sphere, but no smaller number of copies.', setup: start, check: () => (m() !== 28 ? 'take $28$ copies.' : order(k()) === 28 || `$${order(k())}$ ${order(k()) === 1 ? 'copy is' : 'copies are'} enough.`), why: 'All numbers without a common factor with $28$ work, for example $1$, $3$ or $5$. The path visits all points.' },
          { goal: 'Find an exotic sphere for which $5$ copies give the usual sphere.', setup: start, impossible: true, check: () => (!k() ? 'number $0$ is the usual sphere.' : m() !== 5 ? 'take $5$ copies.' : `you get number $${end()}$.`), why: '$5k$ is a multiple of $28$ only if $k$ is one, because $5$ and $28$ have no common factor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
