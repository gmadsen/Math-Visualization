// ABOUTME: The figures of the page on Shimura varieties: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/datum-planes.mjs for the live figures.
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
/** The matrix J with J² = −1 that sends (1, 0) to (p, r), as its two columns. @param {number} p @param {number} r */
export const quarter = (p, r) => [[p, r], [-(1 + p * p) / r, -p]];
/** The 24 points of order 5 on the curve of the square lattice, as pairs modulo 5. What counts as the same as (1, 0), if the curve alone, a group or a point is remembered? @param {string} what @param {number} a @param {number} b */
export const same = (what, a, b) => what === 'c' || [[1, 0], [0, 1], [4, 0], [0, 4]].some(([x, y]) => (what === 'p' ? [1] : [1, 2, 3, 4]).some((k) => (k * x) % 5 === a && (k * y) % 5 === b));
/** A basis of the lattice with the products 1, b, c that is as short as possible, in coordinates. @param {number} b @param {number} c */
export const shortest = (b, c) => { const h = Math.sqrt(c - b * b), dot = (/** @type {number[]} */ u, /** @type {number[]} */ v) => u[0] * v[0] + u[1] * v[1]; let u = [1, 0], v = [b, h]; for (let i = 0; i < 50; i += 1) { const k = Math.round(dot(u, v) / dot(u, u) - 1e-9); v = [v[0] - k * u[0], v[1] - k * u[1]]; if (dot(v, v) > dot(u, u) - 1e-9) break; [u, v] = [v, u]; } return { u, v, dot: Math.abs(dot(u, v)) < 1e-9 ? 0 : dot(u, v), uu: dot(u, u), vv: dot(v, v) }; };
/** The eigenvalues of T₃ and T₁₇ on the four basis vectors, for the two forms of level 26. */
export const EIGEN = { 3: [1, 1, -3, -3], 17: [-3, -3, -3, -3] }, ARROWS = [[0, 1], [1, 0], [0, 2], [2, 3], [3, 1]];
/** The number of classes of positive forms ax² + bxy + cy² with 4ac − b² = n, with the usual weights. @param {number} n */
export const hurwitz = (n) => range(1, Math.floor(Math.sqrt(n / 3))).reduce((s, a) => s + range(1 - a, a).reduce((t, b) => { const c = (b * b + n) / (4 * a); return t + (!Number.isInteger(c) || c < a || (a === c && b < 0) ? 0 : a === c && b === 0 ? 1 / 2 : a === b && b === c ? 1 / 3 : 1); }, 0), 0);
/** The sum of x^i y^j with i + j = k − 2, where x + y = t and xy = p. @param {number} k @param {number} t @param {number} p */
export const symmetric = (k, t, p) => { let a = 1, b = t; for (let i = 0; i < k - 3; i += 1) [a, b] = [b, t * b - p * a]; return b; };
/** The possible t for p. @param {number} p */
export const traces = (p) => range(-7, 7).filter((t) => t * t < 4 * p);
/** The trace of T_p on the cusp forms of weight k, from the numbers of curves. @param {number} k @param {number} p */
export const heckeTrace = (k, p) => Math.round(-1 - traces(p).reduce((s, t) => s + (symmetric(k, t, p) * hurwitz(4 * p - t * t)) / 2, 0));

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
  // What does multiplication by i look like?
  quarter: {
    height: 300, last: 250,
    desc: 'Arrows from the origin and the curve that the tip of one of them runs through.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'sj-p', 3, () => change()), T = slider(fig, 'sj-r', 7, () => change()); const change = () => { goals.update(); draw(); }; const p = () => (S.v - 2) / 2, r = () => (T.v - 4) / 2;
      function draw() {
        S.show(neg(p())); T.show(neg(r())); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const u = 28, l = lines(fig, 312), at = (/** @type {number[]} */ v) => /** @type {Pt} */ ([u * v[0], u * v[1]]);
        if (r() === 0) { go(P, [0, 0], at([1, 0]), 0, 'blue', 3); l(48, 'for r = 0 there is no J', bold('pink')); return; }
        const [a, b] = quarter(p(), r()); P.path(range(0, 71).map((i) => { const t = (Math.PI * i) / 36; return at([Math.cos(t) + Math.sin(t) * a[0], Math.sin(t) * a[1]]); }), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-dasharray': '4 4' }); go(P, [0, 0], at(a), 0, 'yellow', 3); go(P, [0, 0], at(b), 0, 'green', 3); go(P, [0, 0], at([1, 0]), 0, 'blue', 3); go(P, [0, 0], at([0, 1]), 0, 'blue', 3);
        l(48, `J e₁ = (${a.map((x) => dec(x, 2)).join(', ')})`, bold('yellow')); l(72, `J e₂ = (${b.map((x) => dec(x, 2)).join(', ')})`, bold('green')); l(108, `τ = ${dec(-p() / r(), 2)} ${r() > 0 ? '+' : '−'} ${dec(1 / Math.abs(r()), 2)} i`, BOLD); l(132, r() > 0 ? 'in the upper half-plane' : 'in the lower half-plane', START);
      }
      const start = () => { S.v = 3; T.v = 7; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Make $J$ the usual quarter turn.', setup: start, check: () => (r() === 0 ? 'for $r=0$ there is no $J$.' : p() === 0 && r() === 1 || 'the dashed curve is not a circle, or its direction is wrong.'), why: '$p=0$ and $r=1$, so $\\tau=i$. For $r=-1$ the curve is a circle too, but $J$ turns in the other direction.' },
          { goal: 'Find the $J$ that belongs to $\\tau=1+i$.', setup: start, check: () => (r() === 0 ? 'for $r=0$ there is no $J$.' : p() === -1 && r() === 1 || 'this is another $\\tau$.'), why: '$p=-1$ and $r=1$. Then $e_2=\\tau e_1$: indeed $e_1+Je_1=(1,0)+(-1,1)=e_2$.' },
          { goal: 'Find a $J$ that sends $e_1$ to a multiple of $e_1$.', setup: start, impossible: true, check: () => (r() === 0 ? 'for $r=0$ there is no $J$ with $J^2=-1$.' : 'the yellow arrow points in another direction.'), why: 'From $Je_1=pe_1$ we get $J^2e_1=p^2e_1$. This is never $-e_1$ for a real number $p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When are two curves with extra data the same?
  level: {
    height: 300, last: 250,
    desc: 'A square with a grid of 25 points, some of them marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'c'; const A = slider(fig, 'sj-a', 1, () => change()), B = slider(fig, 'sj-b', 1, () => change()); const change = () => { goals.update(); draw(); }; const o = () => A.v + B.v === 0, eq = () => same(k, A.v, B.v), showK = fig.choice('sj-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); showK(); fig.clear(); frame(P, 142, 126); P.path(corners(-100, -100, 200, 200), { close: 1, fill: 'none', stroke: paint('mute') }); for (const a of range(0, 4)) for (const b of range(0, 4)) { const z = /** @type {Pt} */ ([-100 + 40 * a, -100 + 40 * b]), blue = a + b > 0 && same(k, a, b); P.dot(z, blue ? 7 : 3, paint(blue ? 'blue' : 'mute')); } ring(P, [-60, -100], 12, { fill: 'none', stroke: paint('green'), 'stroke-width': 3 }); ring(P, [-100 + 40 * A.v, -100 + 40 * B.v], 16, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 });
        const l = lines(fig, 312); l(48, 'P = 1/5', bold('green')); l(72, `Q = (${A.v} + ${B.v}i)/5`, bold('yellow')); if (o()) l(108, 'Q = 0 does not have order 5', bold('pink')); else l(108, eq() ? 'the same object' : 'two different objects', bold(eq() ? 'blue' : 'pink'));
      }
      const start = () => { k = 'c'; A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), A.v, B.v],
        targets: [
          { goal: 'Remember the point, and find a $Q$ that gives a different object, although it gives the same object if we remember only the group.', setup: start, check: () => (o() ? 'take a point of order $5$.' : k !== 'p' ? 'remember the point.' : eq() ? 'these two are the same.' : same('g', A.v, B.v) || 'the groups are different too.'), why: 'For example $Q=\\frac25$. The group contains $\\frac15,\\frac25,\\frac35,\\frac45$, but no symmetry of the curve sends $\\frac15$ to $\\frac25$.' },
          { goal: 'Remember the point, and find a $Q$ other than $\\pm P$ that gives the same object.', setup: start, check: () => (o() ? 'take a point of order $5$.' : k !== 'p' ? 'remember the point.' : !eq() ? 'these two are different.' : B.v !== 0 || 'this is $P$ or $-P$.'), why: '$Q=\\frac i5$ or $Q=\\frac{4i}5$. Multiplication by $i$ sends the curve to itself and $P$ to $Q$.' },
          { goal: 'Remember only the curve, and make the two objects different.', setup: start, impossible: true, check: () => (k !== 'c' ? 'remember only the curve.' : o() ? 'take a point of order $5$.' : 'they are the same.'), why: 'If we forget the point, both objects are the curve $E$ itself. Only the extra data can tell them apart.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does the torus split into two curves?
  gram: {
    height: 300, last: 250,
    desc: 'Points of a lattice in the plane with a basis of two arrows.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'sj-o', 4, () => change()), T = slider(fig, 'sj-c', 3, () => change()); const change = () => { goals.update(); draw(); }; const b = () => (S.v - 4) / 2, c = () => T.v / 2, ok = () => c() - b() * b() > 0, R = () => shortest(b(), c()), splits = () => ok() && R().dot === 0, hex = () => ok() && Math.abs(R().uu - R().vv) < 1e-9 && Math.abs(2 * Math.abs(R().dot) - R().uu) < 1e-9;
      function draw() {
        S.show(neg(b())); T.show(String(c())); fig.clear(); frame(P, 142, 126); const l = lines(fig, 312), u = 42; if (!ok()) { l(48, `c − b² = ${neg(c() - b() * b())}`, bold('pink')); l(72, 'not positive: no torus', bold('pink')); return; }
        const h = Math.sqrt(c() - b() * b()), at = (/** @type {number[]} */ v) => /** @type {Pt} */ ([u * v[0], u * v[1]]); for (const n of range(-6, 6)) for (const m of range(-16, 16)) { const z = at([m + n * b(), n * h]); if (Math.abs(z[0]) < 138 && Math.abs(z[1]) < 122) P.dot(z, 2.8, paint('mute')); }
        if (splits()) { const { u: x, v: y } = R(); P.path([[0, 0], x, [x[0] + y[0], x[1] + y[1]], y].map(at), { close: 1, fill: wash('green', 34), stroke: paint('green') }); } go(P, [0, 0], at([1, 0]), 0, 'blue', 3); go(P, [0, 0], at([b(), h]), 0, 'yellow', 3);
        l(48, `c − b² = ${c() - b() * b()}`, BOLD); l(84, splits() ? 'a product of two curves' : 'not a product', bold(splits() ? 'green' : 'mute')); if (hex()) l(108, 'six shortest vectors', bold('violet'));
      }
      const start = () => { S.v = 4; T.v = 3; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Make a product of two curves $\\mathbb C/(\\mathbb Z+\\mathbb Zi)$ with $b\\ne0$.', setup: start, check: () => (!ok() ? '$c-b^2$ must be positive.' : b() === 0 ? 'here $b=0$.' : !splits() ? 'the torus does not split.' : Math.abs(R().uu - R().vv) < 1e-9 || 'it splits into two different curves.'), why: '$b=\\pm1$ and $c=2$. The basis $b_1,\\ b_2\\mp b_1$ consists of perpendicular vectors of length $1$.' },
          { goal: 'Make a lattice with six shortest vectors.', setup: start, check: () => (!ok() ? '$c-b^2$ must be positive.' : hex() || 'this lattice has fewer.'), why: 'For example $b=\\frac12$ and $c=1$. This torus is not a product. It is the Jacobian of a curve of genus $2$.' },
          { goal: 'Find a torus with a whole number $b$ that does not split.', setup: start, impossible: true, check: () => (!ok() ? '$c-b^2$ must be positive.' : b() % 1 !== 0 ? '$b$ is not whole.' : 'it splits.'), why: 'The vector $b_2-b\\,b_1$ is perpendicular to $b_1$, because $b_1\\cdot b_1=1$. If $b$ is whole, these two vectors are a basis of the lattice.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can both numbers be small?
  embed: {
    height: 300, last: 250,
    desc: 'Points in a plane, one of them marked, between two curves.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'sj-x', 1, () => change()), T = slider(fig, 'sj-y', 0, () => change()); const change = () => { goals.update(); draw(); }; const q = Math.sqrt(2), x = () => S.v + T.v * q, y = () => S.v - T.v * q, zero = () => S.v === 0 && T.v === 0, norm = () => S.v * S.v - 2 * T.v * T.v;
      function draw() {
        S.show(neg(S.v)); T.show(neg(T.v)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const u = 14; for (const s of [1, -1]) for (const e of [1, -1]) P.path(range(0, 40).map((i) => { const t = (124 / u / (u / 124)) ** (i / 40) * (u / 124); return /** @type {Pt} */ ([s * u * t, e * u / t]); }), { fill: 'none', stroke: paint('pink') }); for (const a of range(-20, 20)) for (const b of range(-20, 20)) { const z = /** @type {Pt} */ ([u * (a + b * q), u * (a - b * q)]); if (Math.abs(z[0]) < 138 && Math.abs(z[1]) < 122) P.dot(z, 2.8, paint('mute')); }
        const z = /** @type {Pt} */ ([u * x(), u * y()]); P.path([[z[0], 0], z, [0, z[1]]], { fill: 'none', stroke: paint('yellow'), 'stroke-dasharray': '4 4' }); P.dot(z, 7, paint('yellow')); const l = lines(fig, 312), m = Math.abs(T.v), s = zero() ? '0' : `${S.v ? neg(S.v) : ''}${T.v ? `${T.v < 0 ? (S.v ? ' − ' : '−') : S.v ? ' + ' : ''}${m > 1 ? m : ''}√2` : ''}`; l(48, s, bold('yellow')); l(84, `across: ${dec(x(), 3)}`, BOLD); l(108, `up: ${dec(y(), 3)}`, BOLD); l(144, `product: ${neg(norm())}`, bold('pink'));
      }
      const start = () => { S.v = 1; T.v = 0; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find a number other than $0$ between $-0.2$ and $0.2$.', setup: start, check: () => (zero() ? 'this is $0$.' : Math.abs(x()) < 0.2 || `the number is $${dec(x(), 3)}$.`), why: '$3-2\\sqrt2\\approx0.172$, or its negative. Its other value $3+2\\sqrt2\\approx5.828$ is large.' },
          { goal: 'Find a number larger than $3$ that has an inverse in $\\mathbb Z[\\sqrt2]$.', setup: start, check: () => (x() <= 3 ? 'the number is not larger than $3$.' : Math.abs(norm()) === 1 || `the product is $${norm()}$, so the inverse is not in the ring.`), why: '$3+2\\sqrt2=(1+\\sqrt2)^2$, with the inverse $3-2\\sqrt2$. Such points lie on the pink curves.' },
          { goal: 'Find a number other than $0$ for which both values are between $-1$ and $1$.', setup: start, impossible: true, check: () => (zero() ? 'this is $0$.' : `the values are $${dec(x(), 3)}$ and $${dec(y(), 3)}$.`), why: 'The product of the two values is the whole number $a^2-2b^2$, and it is not $0$. So it is at least $1$ in size, and both values cannot be smaller than $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which maps commute with a Hecke operator?
  blocks: {
    height: 300, last: 250,
    desc: 'Four circles with numbers, connected by arrows.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = '3', on = [false, false, false, false, false]; const change = () => { goals.update(); draw(); }; const T = () => EIGEN[/** @type {3 | 17} */ (+k)], fits = (/** @type {number} */ i) => T()[ARROWS[i][0]] === T()[ARROWS[i][1]], many = () => on.filter((x) => x).length, ok = () => on.every((x, i) => !x || fits(i)), cross = () => on[2] || on[4], showK = fig.choice('sj-t', () => k, (/** @type {string} */ v) => { k = v; change(); }); fig.press('sj-f', (/** @type {string} */ v) => { on = on.map((x, i) => (i === +v ? !x : x)); change(); });
      function draw() {
        showK(); fig.clear(); frame(P, 142, 126); const Z = /** @type {Pt[]} */ ([[-82, 58], [-82, -58], [82, 58], [82, -58]]); P.text([-82, 104], 'form f', { ...SMALL, 'font-size': 14, fill: paint('blue') }, 0, 5); P.text([82, 104], 'form g', { ...SMALL, 'font-size': 14, fill: paint('yellow') }, 0, 5); Z.forEach((z, i) => { ring(P, z, 23, { fill: wash(i < 2 ? 'blue' : 'yellow', 24), stroke: paint(i < 2 ? 'blue' : 'yellow') }); P.text(z, neg(T()[i]), { ...NUM, 'font-size': 18 }, 0, 6); P.text([z[0] + (i < 2 ? -38 : 38), z[1]], `e${'₁₂₃₄'[i]}`, { ...SMALL, 'font-size': 14 }, 0, 5); });
        ARROWS.forEach(([a, b], i) => { if (!on[i]) return; const d = i === 0 ? 9 : i === 1 ? -9 : 0; go(P, [Z[a][0] + d, Z[a][1]], [Z[b][0] + d, Z[b][1]], 25, fits(i) ? 'green' : 'pink', 3); });
        const l = lines(fig, 312); if (!many()) l(48, 'F = 0', START); else if (ok()) l(48, 'F commutes with T', bold('green')); else l(48, 'F does not commute with T', bold('pink')); l(84, k === '3' ? 'T tells f and g apart' : 'T does not tell f and g apart', START);
      }
      const start = () => { k = '3'; on = on.map(() => false); };
      const goals = fig.goals({
        state: () => [+k, ...on.map(Number)],
        targets: [
          { goal: 'Let $F$ commute with $T_3$ and have three arrows.', setup: start, check: () => (k !== '3' ? 'take $T_3$.' : !ok() ? '$F$ does not commute with $T_3$.' : many() === 3 || `there are $${many()}$ arrows.`), why: '$e_1\\to e_2$, $e_2\\to e_1$ and $e_3\\to e_4$. All of them stay inside one form.' },
          { goal: 'Let $F$ have an arrow between the two forms, and commute with $T$.', setup: start, check: () => (!cross() ? 'no arrow goes from one form to the other.' : ok() || '$F$ does not commute with $T$.'), why: 'This works with $T_{17}$, because it has the same eigenvalue $-3$ for both forms.' },
          { goal: 'Let $F$ have an arrow from one form to the other, and commute with $T_3$.', setup: start, impossible: true, check: () => (k !== '3' ? 'take $T_3$.' : !cross() ? 'no arrow goes from one form to the other.' : '$F$ does not commute with $T_3$.'), why: 'Let $Tv=\\lambda v$. Then $T(Fv)=F(Tv)=\\lambda Fv$. So $F$ sends every eigenvector to an eigenvector with the same eigenvalue, or to $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do the curves over a finite field know about modular forms?
  count: {
    height: 300, last: 250,
    desc: 'A bar chart with one bar for each possible t.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = '4'; const S = slider(fig, 'sj-q', 2, () => change()); const change = () => { goals.update(); draw(); }; const p = () => [5, 7, 11, 13][S.v], sum = () => heckeTrace(+k, p()), showK = fig.choice('sj-w', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(p())); showK(); fig.clear(); frame(P, 142, 126); P.path([[-136, -86], [136, -86]], { stroke: paint('mute') }); range(-7, 7).forEach((t) => { const x = 18 * t; if (t % 2 === 0) P.text([x, -104], neg(t), SMALL, 0, 4); if (!traces(p()).includes(t)) return; const s = -symmetric(+k, t, p()); P.path(corners(x - 7, -86, 14, 42 * hurwitz(4 * p() - t * t)), { close: 1, fill: paint(s > 0 ? 'blue' : s < 0 ? 'pink' : 'mute'), stroke: 'none' }); });
        const l = lines(fig, 312), w = traces(p()).reduce((s, t) => s + hurwitz(4 * p() - t * t) / 2, 0); l(48, `curves, with weights: ${dec(w, 3)}`, BOLD); l(84, 'trace of T on cusp forms:', START); l(108, big(sum()), bold('yellow'));
      }
      const start = () => { k = '4'; S.v = 2; };
      const goals = fig.goals({
        state: () => [+k, S.v],
        targets: [
          { goal: 'Calculate the coefficient $4830$ of $q^5$ in the form $\\Delta$ of weight $12$.', setup: start, check: () => (sum() === 4830 || `the result is $${big(sum())}$.`), why: '$p=5$ and $k=12$. We have only counted elliptic curves over the field with five elements.' },
          { goal: 'Get a negative number.', setup: start, check: () => (sum() < 0 || `the result is $${big(sum())}$.`), why: 'For example $p=7$ and $k=12$ gives $-16744$.' },
          { goal: 'Get a number other than $0$ for the weight $10$.', setup: start, impossible: true, check: () => (k !== '10' ? 'take the weight $10$.' : 'the result is $0$.'), why: 'There is no cusp form of weight $10$ for $\\mathrm{SL}_2(\\mathbb Z)$, except $0$. So the contributions of all curves must cancel, for every $p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
