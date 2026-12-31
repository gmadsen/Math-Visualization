// ABOUTME: The figures of the page on quadratic forms: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/genus-planes.mjs for the live figures.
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

/** @typedef {[number, number, number]} Form the form ax² + bxy + cy² */
const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [Math.abs(a), Math.abs(b)]; while (y) [x, y] = [y, x % y]; return x; };
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** The value of a form. @param {Form} f @param {number} x @param {number} y */
export const value = (f, x, y) => f[0] * x * x + f[1] * x * y + f[2] * y * y;
/** The form that the vectors v and w give in the lattice of f: the values of f on xv + yw. @param {Form} f @param {Pt} v @param {Pt} w @returns {Form} */
export const change = (f, v, w) => [value(f, v[0], v[1]), 2 * f[0] * v[0] * w[0] + f[1] * (v[0] * w[1] + v[1] * w[0]) + 2 * f[2] * v[1] * w[1], value(f, w[0], w[1])];
/** The reduced form of the class of a positive form. @param {Form} f @returns {Form} */
export const reduce = (f) => { let [a, b, c] = f; const D = b * b - 4 * a * c; for (;;) { const k = Math.ceil((b - a) / (2 * a)); b -= 2 * a * k; c = (b * b - D) / (4 * a); if (a > c) { [a, b, c] = [c, -b, a]; continue; } if (a === c && b < 0) b = -b; return [a, b || 0, c]; } };
/** All reduced forms with greatest common divisor 1 and the discriminant D < 0. @param {number} D @returns {Form[]} */
export const reduced = (D) => { const L = /** @type {Form[]} */ ([]); for (let a = 1; 3 * a * a <= -D; a++) for (let b = 1 - a; b <= a; b++) { const c = (b * b - D) / (4 * a); if (Number.isInteger(c) && c >= a && !(c === a && b < 0) && gcd(gcd(a, b), c) === 1) L.push([a, b || 0, c]); } return L; };
/** The numbers g, x, y with ax + by = g, the greatest common divisor. @param {number} a @param {number} b @returns {number[]} */
const bezout = (a, b) => { if (!b) return [Math.abs(a), Math.sign(a) || 1, 0]; const [g, x, y] = bezout(b, mod(a, b)); return [g, y, x - Math.floor(a / b) * y]; };
/** The product of two classes, as a reduced form. @param {Form} f @param {Form} g @returns {Form} */
export const compose = (f, g) => { const [a, b, c] = f, [p, q] = g, D = b * b - 4 * a * c, s = (b + q) / 2, [d, u, v] = bezout(a, p), [e, m, z] = bezout(d, Math.abs(s)), t = z * Math.sign(s), A = (a * p) / (e * e), B = mod((m * u * a * q + m * v * p * b + (t * (b * q + D)) / 2) / e, 2 * A); return reduce([A, B, (B * B - D) / (4 * A)]); };
/** The remainders modulo |D| without a common factor with D that the values of f have. @param {Form} f @returns {number[]} */
export const residues = (f) => { const n = 4 * f[0] * f[2] - f[1] * f[1], S = new Set(); for (const x of range(0, n - 1)) for (const y of range(0, n - 1)) { const r = value(f, x, y) % n; if (gcd(r, n) === 1) S.add(r); } return [...S].sort((a, b) => a - b); };
/** How x³ - x - 1 splits modulo p: the number of its roots. @param {number} p */
export const cubic = (p) => range(0, p - 1).filter((x) => mod(x ** 3 - x - 1, p) === 0).length;
/** Which form of discriminant -23 gives the prime p: 1 for x² + xy + 6y², 2 for 2x² + xy + 3y², 0 for none. @param {number} p */
export const which = (p) => { for (const [i, f] of /** @type {Form[]} */ ([[1, 1, 6], [2, 1, 3]]).entries()) for (const x of range(-14, 14)) for (const y of range(0, 7)) if (value(f, x, y) === p) return i + 1; return 0; };
export const PRIMES = range(2, 113).filter((n) => range(2, Math.floor(Math.sqrt(n))).every((d) => n % d));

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
/** The part of a polygon with |x| ≤ 140 and |y| ≤ 124. @param {Pt[]} Z @returns {Pt[]} */
const cut = (Z) => { for (const [i, s, m] of [[0, 1, 140], [0, -1, 140], [1, 1, 124], [1, -1, 124]]) Z = Z.flatMap((a, k) => { const b = Z[(k + 1) % Z.length], p = m - s * a[i], q = m - s * b[i], t = p / (p - q), c = /** @type {Pt} */ ([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); return p >= 0 ? (q >= 0 ? [a] : [a, c]) : q >= 0 ? [c] : []; }); return Z; };
/** A form in words, such as 2x² + xy + 3y². @param {number[]} f */
const words = ([a, b, c]) => { const t = (/** @type {number} */ n, /** @type {string} */ s) => `${Math.abs(n) === 1 ? '' : Math.abs(n)}${s}`; return `${a < 0 ? '−' : ''}${t(a, 'x²')}${b ? ` ${b < 0 ? '−' : '+'} ${t(b, 'xy')}` : ''}${c ? ` ${c < 0 ? '−' : '+'} ${t(c, 'y²')}` : ''}`; };
export const FIGURES = {
  // Which numbers can it reach?
  values: {
    height: 300, last: 250,
    desc: 'A grid of whole numbers x and y. At each point stands the value of the form.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let f = 'p', x = 1, y = 1; const change2 = () => { goals.update(); draw(); }, E = /** @type {Record<string, Form>} */ ({ p: [1, 0, 5], q: [2, 2, 3] }), showF = fig.choice('gn-f', () => f, (/** @type {string} */ v) => { f = v; change2(); }), val = () => value(E[f], x, y);
      function draw() {
        showF(); fig.clear(); frame(P, 142, 126); const U = 38, V = 36; for (const i of range(-3, 3)) for (const j of range(-3, 3)) { const on = i === x && j === y, z = /** @type {Pt} */ ([U * i, V * j]); P.path(corners(z[0] - 17, z[1] - 15, 34, 30), { close: 1, fill: on ? paint('yellow') : 'var(--inset)', stroke: paint(on ? 'yellow' : gcd(i, j) === 1 ? 'blue' : 'mute'), 'stroke-width': 1.4 }); P.text(z, String(value(E[f], i, j)), { ...SMALL, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); P.tap(`v${i + 3}${j + 3}`, `x = ${i}, y = ${j}`, on, corners(z[0] - 17, z[1] - 15, 34, 30), () => { x = i; y = j; change2(); }); }
        const l = lines(fig, 312); l(48, words(E[f]), bold('blue')); l(84, `x = ${neg(x)}, y = ${neg(y)}`, bold('yellow')); l(108, `value: ${val()}`, bold('yellow')); l(144, `modulo 5: ${val() % 5}`);
      }
      const start = () => { f = 'p'; x = 1; y = 1; };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), x, y],
        targets: [
          { goal: 'Find the value $21$ with $x^2+5y^2$.', setup: start, check: () => (f !== 'p' ? 'take $x^2+5y^2$.' : val() === 21 || `the value is $${val()}$.`), why: '$21=1^2+5\\cdot2^2$. The four points $(\\pm1,\\pm2)$ have this value. Outside of the picture there is also $21=4^2+5\\cdot1^2$.' },
          { goal: 'Find the value $7$ with one of the two forms.', setup: start, check: () => (val() === 7 || `the value is $${val()}$.`), why: '$2x^2+2xy+3y^2$ has the value $7$ at $(1,1)$.' },
          { goal: 'Find the value $7$ with $x^2+5y^2$.', setup: start, impossible: true, check: () => (f !== 'p' ? 'take $x^2+5y^2$.' : `the value is $${val()}$.`), why: 'Modulo $5$ the form is $x^2$. Its values have the remainders $0$, $1$ or $4$, but $7$ has the remainder $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One lattice, many forms.
  basis: {
    height: 300, last: 250,
    desc: 'A lattice of points with two movable vectors. The two vectors span a parallelogram.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let v = /** @type {Pt} */ ([1, 0]), w = /** @type {Pt} */ ([0, 1]); const change2 = () => { goals.update(); draw(); }, B = /** @type {Form} */ ([1, 0, 5]), f = () => change(B, v, w), det = () => v[0] * w[1] - v[1] * w[0], U = 25, H = U * Math.sqrt(5), X = (/** @type {Pt} */ q) => /** @type {Pt} */ ([U * q[0], H * q[1]]), lim = (/** @type {Pt} */ q) => Math.abs(q[0]) <= 5 && Math.abs(q[1]) <= 2 && (q[0] || q[1]);
      function draw() {
        fig.clear(); frame(P, 142, 126); const s = X(/** @type {Pt} */ ([v[0] + w[0], v[1] + w[1]])); if (det()) P.path(cut([[0, 0], X(v), s, X(w)]), { close: 1, fill: wash(det() === 1 ? 'green' : 'pink', 26), stroke: paint('mute'), 'stroke-width': 1 }); for (const i of range(-5, 5)) for (const j of range(-2, 2)) P.dot(X([i, j]), i || j ? 2.8 : 4.5, paint('mute')); P.path([[0, 0], X(v)], { stroke: paint('yellow'), 'stroke-width': 2.6 }); P.path([[0, 0], X(w)], { stroke: paint('orange'), 'stroke-width': 2.6 });
        const mover = (/** @type {string} */ k, /** @type {string} */ c, /** @type {() => Pt} */ get, /** @type {(q: Pt) => void} */ set) => P.drag(k, `the vector ${k}`, X(get()), { step: 1, r: 7, color: paint(c), ok: () => true, by: (/** @type {Pt} */ d) => { let q = /** @type {Pt} */ ([get()[0] + Math.sign(d[0]), get()[1] + Math.sign(d[1])]); if (!q[0] && !q[1]) q = [Math.sign(d[0]), Math.sign(d[1])]; return X(lim(q) ? q : get()); }, say: () => `${get()[0]}, ${get()[1]}` }, (/** @type {Pt} */ z) => { const q = /** @type {Pt} */ ([Math.round(z[0] / U) || 0, Math.round(z[1] / H) || 0]); if (!lim(q) || (q[0] === get()[0] && q[1] === get()[1])) return; set(q); change2(); }); mover('v', 'yellow', () => v, (q) => { v = q; }); mover('w', 'orange', () => w, (q) => { w = q; });
        const l = lines(fig, 312), g = f(); l(48, det() ? words(g) : 'no basis: one line', bold('blue')); l(84, `v = (${neg(v[0])}, ${neg(v[1])}), w = (${neg(w[0])}, ${neg(w[1])})`); l(108, `determinant: ${neg(det())}`, bold(det() === 1 ? 'green' : 'pink')); l(144, `b² − 4ac = ${neg(g[1] ** 2 - 4 * g[0] * g[2])}`, BOLD);
      }
      const start = () => { v = [1, 0]; w = [0, 1]; };
      const goals = fig.goals({
        state: () => [...v, ...w],
        targets: [
          { goal: 'Find two vectors with the determinant $1$ and $a=6$.', setup: start, check: () => (det() !== 1 ? 'the determinant is not $1$.' : f()[0] === 6 || `$a$ is $${f()[0]}$.`), why: '$a$ is the value of the old form at $v$, and $6=1^2+5\\cdot1^2$. For example, $v=(1,1)$ and $w=(0,1)$ give $6x^2+10xy+5y^2$.' },
          { goal: 'Find two vectors whose form has $b^2-4ac=-80$.', setup: start, check: () => (f()[1] ** 2 - 4 * f()[0] * f()[2] === -80 || `it is $${f()[1] ** 2 - 4 * f()[0] * f()[2]}$.`), why: 'The number $b^2-4ac$ is multiplied by the square of the determinant. So the determinant must be $2$ or $-2$, and such vectors do not reach all points of the lattice.' },
          { goal: 'Find two vectors with the determinant $1$ and $a=3$.', setup: start, impossible: true, check: () => (det() !== 1 ? 'the determinant is not $1$.' : `$a$ is $${f()[0]}$.`), why: '$x^2+5y^2=3$ has no solution in whole numbers. So $3x^2+2xy+2y^2$ is a different form, although it has the same $b^2-4ac=-20$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many forms are there?
  table: {
    height: 300, last: 250,
    desc: 'A triangle of possible forms: a grows upwards and b to the right. Filled places are reduced forms.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'gn-d', 8, () => change2()); const change2 = () => { goals.update(); draw(); }, n = () => 3 + 2 * S.v - (S.v % 2), L = () => reduced(-n());
      function draw() {
        S.show(`−${n()}`); fig.clear(); frame(P, 142, 126); const R = L(), U = 18, V = 27, at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([U * b, -106 + V * a]); P.path([at(0, 0), at(7.6, -7.6), at(7.6, 7.6)], { close: 1, fill: wash('blue', 12), stroke: paint('line'), 'stroke-width': 1.2 }); for (const a of range(1, 7)) { P.text([-134, at(a, 0)[1]], String(a), { ...SMALL, 'text-anchor': 'start' }, 0, 4); for (const b of range(1 - a, a)) if (!((b - n()) % 2)) { const on = R.some((f) => f[0] === a && f[1] === b); if (on) P.dot(at(a, b), 7, paint('green')); else P.dot(at(a, b), 2.2, paint('mute')); } } P.text([-134, 112], 'a', SMALL, 0, 0); P.text([0, -118], 'b = 0', { ...SMALL, 'text-anchor': 'middle' }, 0, 2);
        const l = lines(fig, 312); l(48, `D = −${n()}: ${pts(R.length, 'form')}`, bold('green')); R.slice(0, R.length > 8 ? 7 : 8).forEach((f, i) => l(84 + 23 * i, words(f))); if (R.length > 8) l(84 + 161, `and ${R.length - 7} more`);
      }
      const start = () => { S.v = 8; };
      const goals = fig.goals({
        state: () => [n()],
        targets: [
          { goal: 'Find $D\\lt-100$ with only one form.', setup: start, check: () => (n() <= 100 ? 'take $D\\lt-100$.' : L().length === 1 || `there are $${L().length}$ forms.`), why: '$D=-163$. There is no other such number below $-100$. This was conjectured by Gauss, and proved by Kurt Heegner, Alan Baker and Harold Stark.' },
          { goal: 'Find $D$ with exactly three forms.', setup: start, check: () => (L().length === 3 || `there ${L().length === 1 ? 'is one form' : `are $${L().length}$ forms`}.`), why: 'The first example is $D=-23$ with $x^2+xy+6y^2$ and $2x^2\\pm xy+3y^2$.' },
          { goal: 'Find $D$ without any form.', setup: start, impossible: true, check: () => (`there ${L().length === 1 ? 'is one form' : `are $${L().length}$ forms`}.`), why: 'There is always the form with $a=1$: $x^2+\\frac{|D|}4y^2$ for even $D$ and $x^2+xy+\\frac{1+|D|}4y^2$ for odd $D$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Multiply two forms.
  product: {
    height: 300, last: 250,
    desc: 'The classes of one discriminant as boxes, two chosen ones and their product.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let D = '23', i = 1, j = 0; const change2 = () => { goals.update(); draw(); }, L = () => reduced(-D), showD = fig.choice('gn-e', () => D, (/** @type {string} */ v) => { D = v; i = 1; j = 0; change2(); }), f = () => L()[i], g = () => L()[j], h = () => compose(f(), g()), k = () => L().findIndex((q) => q.join() === h().join());
      function draw() {
        showD(); fig.clear(); frame(P, 142, 126); const R = L(); for (const [c, x, t] of /** @type {[number, number, string][]} */ ([[0, -134, 'first'], [1, -42, 'second'], [2, 50, 'product']])) { P.text([x + 42, 108], t, { ...SMALL, 'text-anchor': 'middle' }, 0, 4); R.forEach((q, n) => { const on = n === [i, j, k()][c], z = corners(x, 58 - 42 * n, 84, 34), col = ['yellow', 'orange', 'green'][c]; P.path(z, { close: 1, fill: on ? paint(col) : 'var(--inset)', stroke: paint(on ? col : 'mute'), 'stroke-width': 1.5 }); P.text([x + 42, 75 - 42 * n], q.map(neg).join(', '), { ...SMALL, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); if (c < 2) P.tap(`${'fg'[c]}${n}`, `${t}: ${words(q)}`, on, z, () => { if (c) j = n; else i = n; change2(); }); }); }
        const l = lines(fig, 312), a = f(), b = g(); l(48, words(a), bold('yellow')); l(72, `times ${words(b)}`, bold('orange')); l(96, `is ${words(h())}`, bold('green')); l(132, `values at (1, 0): ${a[0]} and ${b[0]}`); l(156, `the product has the value ${a[0] * b[0]}`);
      }
      const start = () => { D = '23'; i = 1; j = 0; };
      const goals = fig.goals({
        state: () => [+D, i, j],
        targets: [
          { goal: 'Find two different forms with $a\\ne1$ whose product is the form with $a=1$.', setup: start, check: () => (!i || !j ? 'choose forms with $a\\ne1$.' : i === j ? 'choose two different forms.' : !k() || 'the product is another form.'), why: '$ax^2+bxy+cy^2$ and $ax^2-bxy+cy^2$ are inverse to each other.' },
          { goal: 'Find a form with $a\\ne1$ whose product with itself is the form with $a=1$.', setup: start, check: () => (i !== j ? 'choose the same form twice.' : !i ? 'choose a form with $a\\ne1$.' : !k() || 'the product is another form.'), why: 'This happens for the reduced forms with $b=0$, $b=a$ or $a=c$. For $D=-84$ all forms are of this kind.' },
          { goal: 'Take $D=-23$, and find such a form there.', setup: start, impossible: true, check: () => (D !== '23' ? 'take $D=-23$.' : i !== j ? 'choose the same form twice.' : !i ? 'choose a form with $a\\ne1$.' : 'the product is another form.'), why: 'There are three classes. A group with three elements has no element of order $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can remainders tell two forms apart?
  genus: {
    height: 300, last: 250,
    desc: 'The remainders modulo D that the values of two forms can have. Yellow for the first form, orange for the second.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let D = '20', i = 0, j = 1; const change2 = () => { goals.update(); draw(); }, L = () => reduced(-D), S = [0, 1].map((n) => slider(fig, `gn-${'gh'[n]}`, n, (/** @type {any} */ _) => change2())), pick = (/** @type {number} */ n) => Math.min(S[n].v, L().length - 1), showD = fig.choice('gn-k', () => D, (/** @type {string} */ v) => { D = v; change2(); }), A = () => residues(L()[pick(0)]), B = () => residues(L()[pick(1)]), same = () => A().join() === B().join(), both = () => A().filter((r) => B().includes(r)).length;
      function draw() {
        i = pick(0); j = pick(1); showD(); S.forEach((s, n) => { s.max = L().length - 1; s.show(String(pick(n) + 1)); }); fig.clear(); frame(P, 142, 126); const n = +D, a = A(), b = B(), U = range(1, n - 1).filter((r) => gcd(r, n) === 1); U.forEach((r, m) => { const x = -132 + 45 * (m % 6), y = 66 - 52 * Math.floor(m / 6), p = a.includes(r), q = b.includes(r); if (p) P.path(corners(x, y, q ? 19 : 38, 38), { close: 1, fill: paint('yellow'), stroke: paint('yellow'), 'stroke-width': 1 }); if (q) P.path(corners(p ? x + 19 : x, y, p ? 19 : 38, 38), { close: 1, fill: paint('orange'), stroke: paint('orange'), 'stroke-width': 1 }); P.path(corners(x, y, 38, 38), { close: 1, fill: 'none', stroke: paint(p || q ? 'mute' : 'line'), 'stroke-width': 1.2 }); P.text([x + 19, y + 19], String(r), { ...SMALL, fill: p || q ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); });
        const l = lines(fig, 312); l(48, words(L()[i]), bold('yellow')); l(72, words(L()[j]), bold('orange')); l(108, `remainders modulo ${n}: ${a.length} and ${b.length}`); l(132, i === j ? 'this is the same form' : same() ? 'the same remainders' : 'no common remainder', bold(i === j ? 'mute' : same() ? 'green' : 'pink')); l(168, `there are ${L().length} forms`);
      }
      const start = () => { D = '20'; S[0].v = 0; S[1].v = 1; };
      const goals = fig.goals({
        state: () => [+D, pick(0), pick(1)],
        targets: [
          { goal: 'Find two different forms with the same remainders.', setup: start, check: () => (i === j ? 'this is the same form.' : same() || 'the remainders are different.'), why: 'For $D=-23$ all three forms have the same remainders. So no congruence can tell us which of them represents a prime.' },
          { goal: 'Take $D=-56$, and find two forms without a common remainder.', setup: start, check: () => (D !== '56' ? 'take $D=-56$.' : i === j ? 'this is the same form.' : !same() || 'they have the same remainders.'), why: '$x^2+14y^2$ and $2x^2+7y^2$ have the same remainders, and so do $3x^2\\pm2xy+5y^2$. A form of the first pair and one of the second pair have none in common.' },
          { goal: 'Find two forms that have some remainders in common, but not all.', setup: start, impossible: true, check: () => (i === j ? 'this is the same form.' : both() ? 'they have all remainders in common.' : 'they have no common remainder.'), why: 'The remainders of the form with $a=1$ are a subgroup of $(\\mathbb Z/|D|)^\\times$, and the remainders of each other form are a coset of it. Two cosets are equal or have nothing in common.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which form gets the prime?
  primes: {
    height: 300, last: 250,
    desc: 'The first thirty primes in a table, coloured by the form of discriminant minus 23 that represents them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 5; const change2 = () => { goals.update(); draw(); }, w = () => which(p), r = () => cubic(p);
      function draw() {
        fig.clear(); frame(P, 142, 126); PRIMES.forEach((q, n) => { const x = -132 + 45 * (n % 6), y = 80 - 46 * Math.floor(n / 6), k = which(q), c = q === 23 ? 'orange' : ['mute', 'green', 'blue'][k], z = corners(x, y, 38, 36); P.path(z, { close: 1, fill: k ? paint(c) : 'var(--inset)', stroke: paint(q === p ? 'yellow' : c), 'stroke-width': q === p ? 4 : 1.3 }); P.text([x + 19, y + 18], String(q), { ...SMALL, fill: k ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); P.tap(`p${q}`, String(q), q === p, z, () => { p = q; change2(); }); });
        const l = lines(fig, 312); l(48, `p = ${p}, modulo 23: ${p % 23}`, bold('yellow')); l(84, ['no form', 'x² + xy + 6y²', '2x² + xy + 3y²'][w()], bold(['mute', p === 23 ? 'orange' : 'green', 'blue'][w()])); l(120, 'x³ − x − 1 modulo p:'); l(144, p === 23 ? '2 roots, one of them double' : r() ? pts(r(), 'root') : 'no root', BOLD);
      }
      const start = () => { p = 5; };
      const goals = fig.goals({
        state: () => [p],
        targets: [
          { goal: 'Find a prime for which $x^3-x-1$ has three roots modulo $p$.', setup: start, check: () => (r() === 3 || (r() ? (r() === 1 ? 'it has one root.' : 'it has two roots.') : 'it has no root.')), why: '$59$ and $101$. They are the primes in this table with $p=x^2+xy+6y^2$ and $p\\ne23$.' },
          { goal: 'Find two primes with the same remainder modulo $23$, one green and one blue. End with the green one.', setup: start, check: () => (w() !== 1 || p === 23 ? 'end with a green prime.' : PRIMES.some((q) => q !== p && q % 23 === p % 23 && which(q) === 2) || 'no blue prime in the table has the same remainder.'), why: '$59$ and $13$ both have the remainder $13$. So a rule modulo $23$ cannot tell the two forms apart.' },
          { goal: 'Find a prime $p\\ne23$ for which $x^3-x-1$ has exactly two roots modulo $p$.', setup: start, impossible: true, check: () => (p === 23 ? '$23$ does not count.' : r() ? (r() === 1 ? 'it has one root.' : 'it has three roots.') : 'it has no root.'), why: 'If two roots lie in $\\mathbb F_p$, then the third one does too, because the sum of the three roots is $0$. For $p=23$ two roots are equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
