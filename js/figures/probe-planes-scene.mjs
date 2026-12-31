// ABOUTME: The figures of the page on the functor of points: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/probe-planes.mjs for the live figures.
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
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** The greatest common divisor. @param {number} a @param {number} b @returns {number} */
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const pairs = (/** @type {number} */ n) => range(0, n - 1).flatMap((x) => range(0, n - 1).map((y) => /** @type {Pt} */ ([x, y])));
/** The points of an equation with coordinates in the ring of remainders modulo n: xy = 1, x² + y² = 1 or y² = x³. @param {string} k @param {number} n */
export const points = (k, n) => pairs(n).filter(([x, y]) => mod(k === 'h' ? x * y - 1 : k === 'c' ? x * x + y * y - 1 : y * y - x ** 3, n) === 0);
/** The solutions a + bε of x^m = 0 in the dual numbers over the field with p elements. @param {number} m @param {number} p */
export const doubled = (m, p) => pairs(p).filter(([a, b]) => mod(a ** m, p) === 0 && mod(m * a ** (m - 1) * b, p) === 0);
/** The points of the projective line over the remainders modulo n: pairs that generate the unit ideal, up to units. @param {number} n @returns {Pt[][]} */
export const projective = (n) => { const seen = new Set(), out = /** @type {Pt[][]} */ ([]); for (const [x, y] of pairs(n)) if (gcd(gcd(x, y), n) === 1 && !seen.has(x * n + y)) { const o = range(1, Math.max(1, n - 1)).filter((u) => gcd(u, n) === 1).map((u) => /** @type {Pt} */ ([(u * x) % n, (u * y) % n])); o.forEach((z) => seen.add(z[0] * n + z[1])); out.push(o); } return out; };
/** The points of d y² = x³ + a x + b modulo p, without the point at infinity. @param {number} a @param {number} b @param {number} d @param {number} p */
export const curve = (a, b, d, p) => pairs(p).filter(([x, y]) => mod(d * y * y - x ** 3 - a * x - b, p) === 0);
/** A rule on remainders. @param {string} k @param {number} x @param {number} n */
export const rule = (k, x, n) => (k === 's' ? (x * x) % n : k === 'p' ? (x + 1) % n : k === 'z' ? (x ? 1 % n : 0) : gcd(x, n) === 1 ? range(0, n - 1).find((y) => mod(x * y - 1, n) === 0) ?? 0 : 0);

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

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // The points of an equation in different rings.
  rings: {
    height: 300, last: 250,
    desc: 'A square grid of pairs (x, y) of remainders. The pairs that satisfy the equation are filled.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'xp-n', 7, () => change()), NAME = /** @type {Record<string, string>} */ ({ h: 'xy = 1', c: 'x² + y² = 1', k: 'y² = x³' }); let k = 'h'; const change = () => { goals.update(); draw(); }, show = fig.choice('xp-e', () => k, (/** @type {string} */ v) => { k = v; change(); }), C = () => points(k, N.v).length;
      function draw() {
        show(); const n = N.v, S = Math.min(188 / n, 38), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([S * (x - (n - 1) / 2) + 6, S * (y - (n - 1) / 2) + 3]), on = new Set(points(k, n).map(String)); N.show(String(n)); fig.clear(); frame(P, 142, 126); for (const z of pairs(n)) { P.path(corners(at(z)[0] - S / 2, at(z)[1] - S / 2, S, S), { close: 1, fill: on.has(String(z)) ? wash('yellow', 65) : 'var(--inset)', stroke: paint('line') }); } for (const i of range(0, n - 1)) if (n < 11 || i % 2 === 0) { P.text([at([i, 0])[0], at([0, 0])[1] - S / 2 - 8], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); P.text([at([0, 0])[0] - S / 2 - 8, at([0, i])[1]], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); }
        const l = lines(fig, 312); l(48, `X: ${NAME[k]}`, BOLD); l(84, `R = ℤ/${n}`, bold('blue')); l(108, range(2, n - 1).some((d) => n % d === 0) ? 'R is not a field' : 'R is a field'); l(144, `X(R) has ${pts(C(), 'point')}`, bold('yellow'));
      }
      const start = (/** @type {string} */ e, /** @type {number} */ n) => () => { k = e; N.v = n; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), N.v],
        targets: [
          { goal: 'Take $xy=1$. Find a ring that is not a field and in which there are exactly $4$ points.', setup: start('h', 7), check: () => (k !== 'h' ? 'take $xy=1$.' : C() !== 4 ? `there are $${C()}$ points.` : N.v !== 5 || 'this ring is a field.'), hint: 'The points are the numbers $x$ that have an inverse.', why: 'The point $(x,y)$ is known if we know $x$, and $x$ must be a unit. So $X(R)=R^\\times$. In $\\mathbb Z/8$ the units are $1,3,5,7$.' },
          { goal: 'Take $x^2+y^2=1$. Find a ring with exactly $8$ points.', setup: start('c', 5), check: () => (k !== 'c' ? 'take $x^2+y^2=1$.' : C() === 8 || `there are $${C()}$ points.`), why: 'Over the field with $p$ elements there are $p-1$ or $p+1$ points, for odd $p$. Which one it is depends on whether $-1$ is a square.' },
          { goal: 'Take $xy=1$. Find a ring with $n\\gt2$ and an odd number of points.', setup: start('h', 7), impossible: true, check: () => (k !== 'h' ? 'take $xy=1$.' : N.v <= 2 ? 'take a larger $n$.' : `there are $${C()}$ points.`), why: 'If $(x,y)$ is a point, then so is $(-x,-y)$. The two are different, because $2x=0$ would give $2=2xy=0$. So the points come in pairs.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A point and a doubled point.
  double: {
    height: 300, last: 250,
    desc: 'A square grid of dual numbers a + b ε. The solutions of the equation are filled. The bottom row holds the numbers without ε.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let m = 1, p = 5, dual = false; const change = () => { goals.update(); draw(); }, show = [fig.choice('xp-m', () => String(m), (/** @type {string} */ v) => { m = +v; change(); }), fig.choice('xp-p', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), fig.choice('xp-d', () => (dual ? 'e' : 'f'), (/** @type {string} */ v) => { dual = v === 'e'; change(); })], C = (/** @type {number} */ q) => (dual ? doubled(q, p).length : 1);
      function draw() {
        show.forEach((f) => f()); const n = p, S = Math.min(188 / n, 38), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([S * (x - (n - 1) / 2) + 6, S * (y - (n - 1) / 2) + 3]), on = new Set(doubled(m, p).map(String)); fig.clear(); frame(P, 142, 126); for (const z of pairs(n)) { const inside = dual || z[1] === 0; P.path(corners(at(z)[0] - S / 2, at(z)[1] - S / 2, S, S), { close: 1, fill: inside && on.has(String(z)) ? wash('yellow', 65) : inside ? wash('blue', 14) : 'var(--inset)', stroke: paint('line') }); } for (const i of range(0, n - 1)) if (n < 11 || i % 2 === 0) { P.text([at([i, 0])[0], at([0, 0])[1] - S / 2 - 8], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); P.text([at([0, 0])[0] - S / 2 - 8, at([0, i])[1]], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); } P.text([at([(n - 1) / 2, 0])[0], at([0, n - 1])[1] + S / 2 + 12], dual ? 'a + bε: a to the right, b up' : 'the field: b = 0', { ...SMALL, 'font-size': 13 }, 0, 4);
        const l = lines(fig, 312); l(48, `X: x${m > 1 ? '⁰¹²³'[m] : ''} = 0`, BOLD); l(84, dual ? `R = 𝔽${'₀₁₂₃₄₅₆₇'[p]}[ε], ε² = 0` : `R = 𝔽${'₀₁₂₃₄₅₆₇'[p]}`, bold('blue')); l(120, `X(R) has ${pts(C(m), 'point')}`, bold('yellow')); l(156, 'for comparison:'); l(180, `x = 0 has 1, x² = 0 has ${C(2)}`);
      }
      const start = () => { m = 1; p = 5; dual = false; };
      const goals = fig.goals({
        state: () => [m, p, dual ? 1 : 0],
        targets: [
          { goal: 'Find a ring in which $x=0$ and $x^2=0$ have different numbers of points.', setup: start, check: () => (C(2) !== 1 || 'both have one point here.'), hint: 'A field is not enough.', why: 'In the dual numbers $(b\\varepsilon)^2=b^2\\varepsilon^2=0$. So $x^2=0$ has the points $b\\varepsilon$, one for each $b$. The probe with $\\varepsilon$ sees the difference.' },
          { goal: 'Show $x^2=0$ with exactly $7$ points.', setup: start, check: () => (m !== 2 ? 'take $x^2=0$.' : C(2) === 7 || `there ${C(2) === 1 ? 'is $1$ point' : `are $${C(2)}$ points`}.`), why: 'There is one point for each number $b$ in the field with $7$ elements.' },
          { goal: 'Find a field in which $x^2=0$ has more than one point.', setup: start, impossible: true, check: () => (dual ? 'this ring is not a field, because $\\varepsilon$ has no inverse.' : 'there is one point.'), why: 'In a field a product is $0$ only if a factor is $0$. So $x^2=0$ gives $x=0$. No field can tell the two equations apart.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points over the dual numbers are tangent vectors.
  tangent: {
    height: 300, last: 250,
    desc: 'The curve y² = x³ + x² with a loop. An arrow v starts at a point of it.',
    draw(fig) {
      const U = 48, P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'xp-t', 1, () => change()), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * z[0] - 14, U * z[1]]); let v = /** @type {Pt} */ ([1, -1]); const change = () => { goals.update(); draw(); }, s = () => T.v / 2, X = () => /** @type {Pt} */ ([s() ** 2 - 1, s() * (s() ** 2 - 1)]), G = () => { const [x, y] = X(); return 2 * y * v[1] - (3 * x * x + 2 * x) * v[0]; }, on = () => Math.abs(G()) < 1e-9, zero = () => !v[0] && !v[1], node = () => Math.abs(X()[0]) < 1e-9, keep = (/** @type {Pt} */ q) => /** @type {Pt} */ (q.map((c) => Math.max(-1.5, Math.min(1.5, Math.round(c * 4) / 4 || 0)))), tip = () => { const [x, y] = at(X()); return /** @type {Pt} */ ([x + 34 * v[0], y + 34 * v[1]]); };
      function draw() {
        T.show(dec(s(), 2)); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); P.path(range(-52, 52).map((i) => { const t = i / 32; return at([t * t - 1, t * (t * t - 1)]); }), { stroke: paint('blue'), 'stroke-width': 2.2, fill: 'none' }); if (!zero()) go(P, at(X()), tip(), 0, on() ? 'green' : 'pink', 2.6); P.dot(at(X()), 6, paint('blue'));
        P.drag('v', 'the end of the arrow v', tip(), { step: 8.5, r: 7, color: paint(on() ? 'green' : 'pink'), ok: () => true, by: (/** @type {Pt} */ d) => { const q = keep([v[0] + d[0] / 4, v[1] + d[1] / 4]), [x, y] = at(X()); return /** @type {Pt} */ ([x + 34 * q[0], y + 34 * q[1]]); }, say: () => `v = (${v[0]}, ${v[1]})` }, (/** @type {Pt} */ w) => { const [x, y] = at(X()), q = keep([(w[0] - x) / 34, (w[1] - y) / 34]); if (q[0] === v[0] && q[1] === v[1]) return; v = q; change(); });
        const l = lines(fig, 312), z = X(); l(48, `P = (${dec(z[0])}, ${dec(z[1])})`, bold('blue')); l(72, `v = (${neg(v[0])}, ${neg(v[1])})`, bold(on() ? 'green' : 'pink')); l(108, 'f(P + εv) = c · ε'); l(132, `c = ${dec(G())}`, BOLD); l(168, on() ? 'P + εv is a point' : 'P + εv is not a point', bold(on() ? 'green' : 'pink')); l(192, 'over the dual numbers');
      }
      const start = () => { T.v = 1; v = [1, -1]; };
      const goals = fig.goals({
        state: () => [T.v, ...v],
        targets: [
          { goal: 'Find an arrow $v\\ne0$ for which $P+\\varepsilon v$ is a point.', setup: start, check: () => (zero() ? 'here $v=0$.' : on() || 'the number $c$ is not $0$.'), hint: 'Turn the arrow into the direction of the curve.', why: 'The rule $\\varepsilon^2=0$ keeps only the linear part of $f$. So $v$ lies in the tangent space at $P$. At a smooth point this means that $v$ is tangent to the curve.' },
          { goal: 'Find a point $P$ of the curve at which every arrow is allowed.', setup: start, check: () => (node() || 'at this point some arrows are not allowed.'), hint: 'Where does the curve meet itself?', why: 'At the crossing both partial derivatives of $f$ are $0$. So $c=0$ for all $v$. The tangent space is the whole plane, although the curve has the dimension $1$.' },
          { goal: 'Find a point $P$ of the curve at which only $v=0$ is allowed.', setup: start, impossible: true, check: () => (zero() ? 'other arrows are allowed here too.' : on() ? 'this arrow is allowed.' : 'another arrow is allowed.'), why: 'The condition is one linear equation for two numbers. It always has a solution $v\\ne0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is a matrix a point of GL₂?
  matrix: {
    height: 300, last: 250,
    desc: 'A matrix with four entries that can be changed, its determinant, and the row of all remainders with the inverse of the determinant marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'xp-r', 6, () => { m = m.map((x) => x % N.v); change(); }); let m = [2, 1, 1, 0]; const change = () => { goals.update(); draw(); }, det = () => mod(m[0] * m[3] - m[1] * m[2], N.v), inv = () => (gcd(det(), N.v) === 1 ? range(0, N.v - 1).find((t) => mod(t * det() - 1, N.v) === 0) ?? null : null);
      function draw() {
        const n = N.v, t = inv(), d = det(), ok = t !== null, s = Math.min(24, 250 / n); N.show(String(n)); fig.clear(); frame(P, 142, 126); m.forEach((x, i) => { const z = /** @type {Pt} */ ([i % 2 ? 26 : -26, i > 1 ? 24 : 72]); P.path(corners(z[0] - 21, z[1] - 19, 42, 38), { close: 1, fill: wash('blue', 30), stroke: paint('blue'), 'stroke-width': 1.8 }); P.text(z, String(x), { ...NUM, 'font-size': 19, 'pointer-events': 'none' }, 0, 7); P.tap(`m${i}`, `the entry ${i + 1} of the matrix is ${x}: add 1`, false, corners(z[0] - 21, z[1] - 19, 42, 38), () => { m = m.map((y, j) => (j === i ? (y + 1) % n : y)); change(); }); });
        P.text([0, -30], 'the remainders t, and t · det', { ...SMALL, 'font-size': 13 }, 0, 4); for (const i of range(0, n - 1)) { const x = s * (i - (n - 1) / 2), y = mod(i * d, n); for (const [w, h, on] of /** @type {[number, number, boolean][]} */ ([[i, -56, i === t], [y, -84, y === 1]])) { P.path(corners(x - s / 2, h - 13, s, 26), { close: 1, fill: on ? wash('yellow', 35) : 'var(--inset)', stroke: paint('line') }); P.text([x, h], String(w), { ...SMALL, 'font-size': 13, ...mid('ink') }, 0, 5); } }
        const l = lines(fig, 312); l(48, `R = ℤ/${n}`, bold('blue')); l(84, `det = ${d}`, BOLD); l(120, ok ? `t = ${t}, t · det = 1` : 'no t with t · det = 1', bold(ok ? 'yellow' : 'pink')); l(156, `${ok ? 'a' : 'not a'} point of GL₂(R)`, bold(ok ? 'green' : 'pink'));
      }
      const start = () => { N.v = 6; m = [2, 1, 1, 0]; };
      const goals = fig.goals({
        state: () => [N.v, ...m],
        targets: [
          { goal: 'Take $n=6$. Find a matrix with an inverse and no entry equal to $0$.', setup: start, check: () => (N.v !== 6 ? 'take $n=6$.' : m.includes(0) ? 'an entry is $0$.' : inv() !== null || 'the determinant has no inverse.'), hint: 'The determinant must be $1$ or $5$.', why: 'The inverse matrix is $t\\begin{pmatrix}d&-b\\\\-c&a\\end{pmatrix}$ with $t\\cdot\\det=1$. So we need only this one number $t$.' },
          { goal: 'Find a matrix with a determinant $\\ne0$ and no inverse.', setup: start, check: () => (det() === 0 ? 'the determinant is $0$.' : inv() === null || 'this matrix has an inverse.'), hint: 'The ring must not be a field.', why: 'Over a ring the condition $\\det\\ne0$ is not enough. The determinant must be a unit.' },
          { goal: 'Take a prime number $n$. Find a matrix with a determinant $\\ne0$ and no inverse.', setup: start, impossible: true, check: () => (range(2, N.v - 1).some((d) => N.v % d === 0) ? 'this $n$ is not prime.' : det() === 0 ? 'the determinant is $0$.' : 'this matrix has an inverse.'), why: 'Then $\\mathbb Z/n$ is a field, and each number $\\ne0$ is a unit.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which rules are maps of schemes?
  natural: {
    height: 300, last: 250,
    desc: 'Two rows of remainders. A rule is applied in the ring with n elements and then reduced, or first reduced and then applied. Numbers with different results are pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), RINGS = /** @type {Record<string, Pt>} */ ({ a: [6, 3], b: [6, 2], c: [8, 4], d: [9, 3] }), RULE = /** @type {Record<string, string>} */ ({ s: 'x²', p: 'x + 1', z: '0 or 1', i: '1/x or 0' }); let k = 's', g = 'a'; const change = () => { goals.update(); draw(); }, show = [fig.choice('xp-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), fig.choice('xp-g', () => g, (/** @type {string} */ v) => { g = v; change(); })], bad = () => { const [n, m] = RINGS[g]; return range(0, n - 1).filter((x) => rule(k, x, n) % m !== rule(k, x % m, m)); };
      function draw() {
        show.forEach((f) => f()); const [n, m] = RINGS[g], s = 24, X = (/** @type {number} */ i) => s * (i - (n - 1) / 2) + 14, wrong = bad(), rows = /** @type {[string, number, (x: number) => number][]} */ ([['x', 88, (x) => x], ['rule', 52, (x) => rule(k, x, n)], [`mod ${m}`, 16, (x) => rule(k, x, n) % m], [`mod ${m}`, -36, (x) => x % m], ['rule', -72, (x) => rule(k, x % m, m)]]); fig.clear(); frame(P, 142, 126); rows.forEach(([t, y, f], r) => { P.text([-116, y], t, { ...SMALL, 'font-size': 12 }, 0, 4); for (const x of range(0, n - 1)) { const w = wrong.includes(x), last = r === 2 || r === 4; P.path(corners(X(x) - s / 2, y - 14, s, 28), { close: 1, fill: last ? wash(w ? 'pink' : 'green', 40) : wash('blue', 14), stroke: paint('line') }); P.text([X(x), y], String(f(x)), { ...NUM, 'font-size': 14, 'pointer-events': 'none' }, 0, 5); } }); P.path([[-132, -10], [132, -10]], { stroke: paint('mute'), 'stroke-dasharray': '4 4' });
        const l = lines(fig, 312); l(48, `rule: ${RULE[k]}`, BOLD); l(72, `ℤ/${n} → ℤ/${m}`, bold('blue')); l(108, 'above: rule, then reduce'); l(132, 'below: reduce, then rule'); l(168, wrong.length ? `different for ${pts(wrong.length, 'number')}` : 'always the same result', bold(wrong.length ? 'pink' : 'green'));
      }
      const start = () => { k = 's'; g = 'a'; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), g.charCodeAt(0)],
        targets: [
          { goal: 'Find a rule and a reduction with different results for exactly two numbers.', setup: start, check: () => (bad().length === 2 || `there ${bad().length === 1 ? 'is $1$ such number' : `are $${bad().length}$ such numbers`}.`), hint: 'Try the third or the fourth rule.', why: 'So the rule does not fit together with the reduction. It gives a map $R\\to R$ for each ring $R$, but not a map of functors.' },
          { goal: 'Find a rule that uses no polynomial and still fits together with one of the reductions.', setup: start, check: () => (k === 's' || k === 'p' ? 'this rule is a polynomial.' : bad().length === 0 || 'the results differ.'), hint: 'If $n$ and $m$ have the same prime factors, then the same remainders have inverses.', why: 'Here it fits. But a map of functors must fit together with all homomorphisms between all rings, and this rule fails for $\\mathbb Z/6\\to\\mathbb Z/3$.' },
          { goal: 'Take a rule that is a polynomial. Find a reduction with different results.', setup: start, impossible: true, check: () => (k === 's' || k === 'p' ? 'the results are always the same.' : 'take one of the first two rules.'), why: 'A homomorphism respects sums and products and the numbers $0$ and $1$. So it respects each polynomial with whole coefficients.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The projective line over a ring.
  proj: {
    height: 300, last: 250,
    desc: 'A square grid of pairs (x, y) of remainders. Pairs that differ by a unit factor belong together; one such class is marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'xp-q', 5, () => { j = 0; change(); }); let j = 0; const change = () => { goals.update(); draw(); }, L = () => projective(N.v), name = (/** @type {Pt[]} */ o) => o.find(([x]) => x === 1) ?? o.find(([, y]) => y === 1) ?? o[0], odd = (/** @type {Pt[]} */ o) => !o.some(([x, y]) => x === 1 || y === 1), prime = () => !range(2, N.v - 1).some((d) => N.v % d === 0);
      fig.press('xp-j', () => { j = (j + 1) % L().length; change(); });
      function draw() {
        const n = N.v, all = L(), o = all[j], S = Math.min(188 / n, 38), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([S * (x - (n - 1) / 2) + 6, S * (y - (n - 1) / 2) + 3]), any = new Set(all.flat().map(String)), on = new Set(o.map(String)); N.show(String(n)); fig.clear(); frame(P, 142, 126); for (const z of pairs(n)) { P.path(corners(at(z)[0] - S / 2, at(z)[1] - S / 2, S, S), { close: 1, fill: on.has(String(z)) ? wash('yellow', 70) : any.has(String(z)) ? wash('blue', 26) : 'var(--inset)', stroke: paint('line') }); } for (const i of range(0, n - 1)) if (n < 11 || i % 2 === 0) { P.text([at([i, 0])[0], at([0, 0])[1] - S / 2 - 8], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); P.text([at([0, 0])[0] - S / 2 - 8, at([0, i])[1]], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); }
        const l = lines(fig, 312); l(48, `R = ℤ/${n}`, bold('blue')); l(84, `ℙ¹(R) has ${all.length} points`, BOLD); l(120, `this one: (${name(o).join(' : ')})`, bold('yellow')); l(144, o.some(([x]) => x === 1) ? 'x is a unit' : 'x is not a unit'); l(168, o.some(([, y]) => y === 1) ? 'y is a unit' : 'y is not a unit');
      }
      const start = () => { N.v = 5; j = 0; };
      const goals = fig.goals({
        state: () => [N.v, j],
        targets: [
          { goal: 'Find a ring that is not a field and has $12$ points.', setup: start, check: () => (prime() ? 'this ring is a field.' : L().length === 12 || `there are $${L().length}$ points.`), why: 'For a prime number $p$ there are $p+1$ points: the $p$ points $(x:1)$ and the point $(1:0)$. For other $n$ there are more than $n+1$.' },
          { goal: 'Find a point $(x:y)$ for which neither $x$ nor $y$ is a unit.', setup: start, check: () => (odd(L()[j]) || 'one of the two is a unit.'), hint: 'Take $n=6$ and go through the points.', why: 'The numbers $2$ and $3$ are no units in $\\mathbb Z/6$, but $3-2=1$. So $(2:3)$ is a point. It lies in neither of the two affine lines.' },
          { goal: 'Find such a point for a prime number $n$.', setup: start, impossible: true, check: () => (prime() ? 'one of the two is a unit.' : 'this $n$ is not prime.'), why: 'In a field each number except $0$ is a unit, and $(0,0)$ is not allowed. So the two affine lines cover all points with values in a field.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Pairs with the same image.
  fibre: {
    height: 300, last: 250,
    desc: 'A square grid of pairs (x, z) of remainders modulo p. The pairs with the same image s are filled.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = slider(fig, 'xp-c', 1, () => change()); let p = 7, g = 'c'; const change = () => { goals.update(); draw(); }, show = [fig.choice('xp-a', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), fig.choice('xp-b', () => g, (/** @type {string} */ v) => { g = v; change(); })], c = () => C.v % p, h = (/** @type {number} */ z) => (g === 'c' ? c() : g === 'l' ? z : (z * z) % p), T = () => (g === 'c' ? 1 : p), L = () => pairs(p).filter(([x, z]) => z < T() && (x * x) % p === h(z));
      function draw() {
        show.forEach((f) => f()); const n = p, S = Math.min(188 / n, 38), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([S * (x - (n - 1) / 2) + 6, S * (y - (n - 1) / 2) + 3]), on = new Set(L().map(String)); C.show(g === 'c' ? String(c()) : 'not used'); fig.clear(); frame(P, 142, 126); for (const z of pairs(n)) if (z[1] < T()) { P.path(corners(at(z)[0] - S / 2, at(z)[1] - S / 2, S, S), { close: 1, fill: on.has(String(z)) ? wash('yellow', 65) : 'var(--inset)', stroke: paint('line') }); } for (const i of range(0, n - 1)) if (n < 11 || i % 2 === 0) P.text([at([i, 0])[0], at([0, 0])[1] - S / 2 - 8], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); if (T() > 1) for (const i of range(0, n - 1)) if (n < 11 || i % 2 === 0) P.text([at([0, 0])[0] - S / 2 - 8, at([0, i])[1]], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); P.text([6, 113], T() > 1 ? 'x to the right, z up' : 'x to the right', { ...SMALL, 'font-size': 12 }, 0, 4);
        const l = lines(fig, 312); l(48, 'X → S: s = x²', bold('blue')); l(72, g === 'c' ? `S′ → S: the point s = ${c()}` : `S′ → S: s = ${g === 'l' ? 'z' : 'z²'}`, bold('green')); l(108, 'pairs with the same s:'); l(132, `x² = ${g === 'c' ? c() : g === 'l' ? 'z' : 'z²'}`, BOLD); l(168, pts(L().length, 'pair'), bold('yellow'));
      }
      const start = () => { p = 7; g = 'c'; C.v = 3; };
      const goals = fig.goals({
        state: () => [p, g.charCodeAt(0), C.v],
        targets: [
          { goal: 'Choose a point $s$ that gives exactly two pairs.', setup: start, check: () => (g !== 'c' ? 'take a point for $S^\\prime$.' : L().length === 2 || `there ${L().length === 1 ? 'is $1$ pair' : `are $${L().length}$ pairs`}.`), hint: 'The number $s$ must be a square, but not $0$.', why: 'The pairs are the points of $X$ that lie over $s$: the solutions of $x^2=s$ with a fixed number $s$.' },
          { goal: 'Find a map $S^\\prime\\to S$ for which there are more than $p$ pairs.', setup: start, check: () => (L().length > p || `there ${L().length === 1 ? 'is $1$ pair' : `are $${L().length}$ pairs`}, and $p=${p}$.`), why: 'The equation $x^2=z^2$ describes two lines, $x=z$ and $x=-z$. They meet in one point, so there are $2p-1$ pairs.' },
          { goal: 'Choose a point $s\\ne0$ that gives exactly one pair.', setup: start, impossible: true, check: () => (g !== 'c' ? 'take a point for $S^\\prime$.' : c() === 0 ? 'here $s=0$.' : `there are $${L().length}$ pairs.`), why: 'If $x$ is a solution, then so is $-x$. For $x\\ne0$ and odd $p$ these two are different.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two curves that become equal later.
  twist: {
    height: 300, last: 250,
    desc: 'A square grid of pairs modulo p. Blue cells are points of a cubic curve E, yellow cells points of its twist.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'xp-f', 1, () => change()), B = slider(fig, 'xp-h', 1, () => change()); let p = 7; const D = /** @type {Record<number, number>} */ ({ 5: 2, 7: 3, 11: 2 }); const change = () => { goals.update(); draw(); }, show = fig.choice('xp-i', () => String(p), (/** @type {string} */ v) => { p = +v; change(); }), a = () => A.v % p, b = () => B.v % p, disc = () => mod(4 * a() ** 3 + 27 * b() ** 2, p), E = () => curve(a(), b(), 1, p), W = () => curve(a(), b(), D[p], p), n1 = () => E().length + 1, n2 = () => W().length + 1;
      function draw() {
        show(); A.show(String(a())); B.show(String(b())); const n = p, S = Math.min(188 / n, 38), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([S * (x - (n - 1) / 2) + 6, S * (y - (n - 1) / 2) + 3]), e = new Set(E().map(String)), w = new Set(W().map(String)); fig.clear(); frame(P, 142, 126); for (const z of pairs(n)) { const s = String(z); P.path(corners(at(z)[0] - S / 2, at(z)[1] - S / 2, S, S), { close: 1, fill: e.has(s) && w.has(s) ? wash('green', 60) : e.has(s) ? wash('blue', 60) : w.has(s) ? wash('yellow', 65) : 'var(--inset)', stroke: paint('line') }); } for (const i of range(0, n - 1)) if (n < 11 || i % 2 === 0) { P.text([at([i, 0])[0], at([0, 0])[1] - S / 2 - 8], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); P.text([at([0, 0])[0] - S / 2 - 8, at([0, i])[1]], String(i), { ...SMALL, 'font-size': 11 }, 0, 4); }
        const l = lines(fig, 312), cub = `x³${a() ? ` + ${a() > 1 ? a() : ''}x` : ''}${b() ? ` + ${b()}` : ''}`; l(48, `E: y² = ${cub}`, bold('blue')); l(72, `E′: ${D[p]}y² = ${cub}`, bold('yellow')); if (disc()) { l(108, `E(𝔽) has ${n1()} points`, bold('blue')); l(132, `E′(𝔽) has ${n2()} points`, bold('yellow')); l(156, 'with the point at infinity'); l(192, 'green: on both curves', bold('green')); } else { l(108, 'not an elliptic curve:', bold('pink')); l(132, '4a³ + 27b² = 0', bold('pink')); }
      }
      const start = () => { p = 7; A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [p, A.v, B.v],
        targets: [
          { goal: 'Find a curve $E$ that has more than twice as many points as $E^\\prime$.', setup: start, check: () => (!disc() ? 'this is not an elliptic curve.' : n1() > 2 * n2() || `the numbers are $${n1()}$ and $${n2()}$.`), hint: 'Try different $a$ and $b$ for $p=7$.', why: 'So $E$ and $E^\\prime$ are not isomorphic over $\\mathbb F_p$. But the number $j$ is the same for both.' },
          { goal: 'Find an elliptic curve for which $E$ and $E^\\prime$ have the same number of points.', setup: start, check: () => (!disc() ? 'this is not an elliptic curve.' : n1() === n2() || `the numbers are $${n1()}$ and $${n2()}$.`), hint: 'For $p=11$ or $p=5$ try $a=0$. For $p=7$ try $b=0$.', why: 'Then both numbers are $p+1$. Such curves are called supersingular, for $p\\ge5$. Counting points does not show whether $E$ and $E^\\prime$ are isomorphic.' },
          { goal: 'Find an elliptic curve for which both numbers together are not $2p+2$.', setup: start, impossible: true, check: () => (!disc() ? 'this is not an elliptic curve.' : `the sum is $${n1() + n2()}$.`), why: 'For each $x$ let $c=x^3+ax+b$. If $c\\ne0$, then exactly one of $c$ and $c/d$ is a square, and it has two roots. If $c=0$, both curves have one point. So each $x$ gives two points in total. The two points at infinity complete the sum $2p+2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Glue with an automorphism.
  circle: {
    height: 300, last: 250,
    desc: 'A circle with several copies of a set above each place. After one turn the set is shifted by k. Points that are connected have the same color.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'xp-u', 4, () => change()), K = slider(fig, 'xp-w', 1, () => change()); const change = () => { goals.update(); draw(); }, k = () => K.v % N.v, comps = () => gcd(N.v, k()), HUE = ['yellow', 'blue', 'green', 'pink', 'violet', 'orange'];
      function draw() {
        const n = N.v, c = comps(); N.show(String(n)); K.show(String(k())); fig.clear(); frame(P, 142, 126); const R = (/** @type {number} */ h) => 44 + (64 * h) / n, at = (/** @type {number} */ t, /** @type {number} */ h) => /** @type {Pt} */ ([R(h) * Math.cos(t), R(h) * Math.sin(t)]); ring(P, [0, 0], 24, { stroke: paint('ink'), 'stroke-width': 2, fill: 'none' }); for (const i of range(0, n - 1)) { const to = (i + k()) % n; P.path(range(0, 48).map((q) => { const u = q / 48, w = u < 0.7 ? 0 : (u - 0.7) / 0.3, e = w * w * (3 - 2 * w); return at(2 * Math.PI * u + 0.9, i + (to - i) * e); }), { stroke: paint(HUE[i % c]), 'stroke-width': 2.2, fill: 'none' }); P.dot(at(0.9, i), 5, paint(HUE[i % c])); } P.text([0, 0], 'S', { ...NUM, 'font-size': 14 }, 0, 5);
        const l = lines(fig, 312); l(48, `each fibre: ${pts(n, 'point')}`, BOLD); l(72, `after one turn: shift by ${k()}`); l(108, `connected pieces: ${c}`, bold('yellow')); l(144, k() ? 'not the trivial family' : 'the trivial family', bold(k() ? 'pink' : 'green'));
      }
      const start = () => { N.v = 4; K.v = 1; };
      const goals = fig.goals({
        state: () => [N.v, K.v],
        targets: [
          { goal: 'Find a family that is not trivial and has exactly two pieces.', setup: start, check: () => (k() === 0 ? 'this is the trivial family.' : comps() === 2 || `the number of pieces is $${comps()}$.`), hint: 'The number $n$ must be even.', why: 'All fibres are the same, and still the family is not a product. The gluing has used a shift, an automorphism of the fibre.' },
          { goal: 'Find a trivial family with $5$ points in each fibre.', setup: start, check: () => (N.v !== 5 ? 'take $n=5$.' : k() === 0 || 'this family is not trivial.'), why: 'Without a shift each point comes back to itself. The family is $S$ times a set with five points.' },
          { goal: 'Find a family with $n\\gt1$ that is not trivial and has $n$ pieces.', setup: start, impossible: true, check: () => (N.v < 2 ? 'take a larger $n$.' : k() === 0 ? 'this is the trivial family.' : `there ${comps() === 1 ? 'is only $1$ piece' : `are only $${comps()}$ pieces`}.`), why: 'If there are $n$ pieces, then each piece meets each fibre in one point. So no point is shifted, and the family is trivial.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
