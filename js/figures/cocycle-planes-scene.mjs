// ABOUTME: The figures of the page on group cohomology: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/cocycle-planes.mjs for the live figures.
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
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [Math.abs(a), Math.abs(b)]; while (y) [x, y] = [y, x % y]; return x; };
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** The turn by 360/m degrees in the basis 1, ζ of its lattice (for m = 2 the square lattice), as the matrix [a, b, c, d]: x + yζ goes to (ax + by) + (cx + dy)ζ. @type {Record<string, number[]>} */
export const TURNS = { 2: [-1, 0, 0, -1], 3: [0, -1, 1, -1], 4: [0, -1, 1, 0], 6: [0, -1, 1, 1] };
/** The point that z → ζz + b leaves fixed, in the same basis. @param {string} m @param {Pt} b @returns {Pt} */
export const center = (m, b) => { const [a, c, d, e] = TURNS[m], p = 1 - a, q = -c, r = -d, s = 1 - e, D = p * s - q * r; return [(s * b[0] - q * b[1]) / D, (p * b[1] - r * b[0]) / D]; };
/** The number of the group elements s(g) s(h) s(g + h)^(-1), as an element of Z/3, for the lifts s(1), s(2). In the group 9 the lifts are 1 + 3a and 2 + 3b in Z/9, in the group 3 they are (1, a) and (2, b) in the product. @param {string} E @param {number} a @param {number} b @param {number} g @param {number} h */
export const factor = (E, a, b, g, h) => { const s = (/** @type {number} */ x) => (E === '9' ? [0, 1 + 3 * a, 2 + 3 * b][x] : [0, a, b][x]), k = (g + h) % 3, v = s(g) + s(h) - s(k); return mod(E === '9' ? v / 3 : v, 3); };
/** The coboundary of a function f on Z/3 with values in Z/3, for the trivial action. @param {number[]} f @param {number} g @param {number} h */
export const coboundary = (f, g, h) => mod(f[h] - f[(g + h) % 3] + f[g], 3);
/** The numbers u with u^n = 1 modulo m. @param {number} n @param {number} m */
export const actions = (n, m) => range(1, m).filter((u) => gcd(u, m) === 1 && range(1, n).reduce((x) => (x * u) % m, 1) % m === 1 % m);
/** The sizes of H^0, H^odd and H^even for the cyclic group with n elements, whose generator multiplies Z/m by u. @param {number} n @param {number} m @param {number} u */
export const sizes = (n, m, u) => { const N = mod(range(0, n - 1).reduce((s, i) => s + range(1, i).reduce((x) => (x * u) % m, 1), 0), m), fixed = gcd(u - 1, m), kerN = gcd(N, m); return { fixed, odd: (kerN * fixed) / m, even: (fixed * kerN) / m, norm: N }; };
/** Four groups with a normal subgroup of n elements, given by their multiplication on 0, 1, …. @type {Record<string, { size: number, sub: number[], mul: (a: number, b: number) => number }>} */
export const GROUPS = {
  c4: { size: 4, sub: [0, 2], mul: (a, b) => (a + b) % 4 },
  v4: { size: 4, sub: [0, 2], mul: (a, b) => a ^ b },
  c6: { size: 6, sub: [0, 2, 4], mul: (a, b) => (a + b) % 6 },
  s3: { size: 6, sub: [0, 2, 4], mul: (a, b) => (a % 2 ? mod(a - b, 6) : (a + b) % 6) },
};
/** All homomorphisms from the subset `on` of a group to Z/m, as lists of values. @param {string} g @param {number[]} on @param {number} m @returns {number[][]} */
export const homs = (g, on, m) => { const { mul } = GROUPS[g], out = /** @type {number[][]} */ ([]); const go = (/** @type {number[]} */ f) => { if (f.length === on.length) { if (on.every((a, i) => on.every((b, j) => (f[i] + f[j]) % m === f[on.indexOf(mul(a, b))]))) out.push(f); return; } for (const v of range(0, m - 1)) go([...f, v]); }; go([]); return out; };
/** The three groups of the sequence for the trivial action on Z/m: maps from the quotient, maps from the group, maps from the subgroup that conjugation does not change, and how many of the last ones extend. @param {string} g @param {number} m */
export const stages = (g, m) => { const { size, sub, mul } = GROUPS[g], all = homs(g, range(0, size - 1), m), inv = (/** @type {number} */ a) => range(0, size - 1).find((b) => mul(a, b) === 0) ?? 0, low = homs(g, sub, m).filter((f) => range(0, size - 1).every((a) => sub.every((h, i) => f[i] === f[sub.indexOf(mul(mul(a, h), inv(a)))]))); return { top: all.filter((f) => sub.every((h) => f[h] === 0)).length, all: all.length, low: low.length, reach: new Set(all.map((f) => sub.map((h) => f[h]).join())).size }; };
/** The powers of the smallest number that produces all remainders 1 … p - 1. @param {number} p */
export const powers = (p) => { for (const g of range(1, p - 1)) { const l = [1]; while ((l[l.length - 1] * g) % p !== 1) l.push((l[l.length - 1] * g) % p); if (l.length === p - 1) return l; } return [1]; };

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
  // Fixed downstairs, and upstairs?
  fixed: {
    height: 300, last: 250,
    desc: 'The remainders modulo n on a circle, and below them whole numbers. The sign change reflects both.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'gc-n', 3, () => { c = 1; change(); }); let c = 1; const change = () => { goals.update(); draw(); }, n = () => N.v + 2, fix = () => mod(2 * c, n()) === 0, cls = () => (-2 * c) / n();
      function draw() {
        N.show(String(n())); fig.clear(); frame(P, 142, 126); const R = 92; ring(P, [0, 0], R, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([[-120, 0], [120, 0]], { stroke: paint('green'), 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }); for (const k of range(0, n() - 1)) { const t = (2 * Math.PI * k) / n(), z = /** @type {Pt} */ ([R * Math.cos(t), R * Math.sin(t)]), f = mod(2 * k, n()) === 0; ring(P, z, 13, { fill: k === c ? paint('yellow') : 'var(--inset)', stroke: paint(f ? 'green' : 'blue'), 'stroke-width': 2.2 }); P.text(z, String(k), { ...SMALL, fill: k === c ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); P.tap(`c${k}`, `the remainder ${k}`, k === c, range(0, 11).map((i) => /** @type {Pt} */ ([z[0] + 15 * Math.cos((i * Math.PI) / 6), z[1] + 15 * Math.sin((i * Math.PI) / 6)])), () => { c = k; change(); }); }
        const l = lines(fig, 312); l(48, `c = ${c} modulo ${n()}`, bold('yellow')); l(72, `−c = ${mod(-c, n())}: ${fix() ? 'fixed' : 'not fixed'}`, bold(fix() ? 'green' : 'pink')); l(108, `above it: b = ${c}, −b = ${neg(-c)}`); l(132, `difference: ${neg(-2 * c)}`); if (fix()) l(156, c ? `= ${neg(cls())} · ${n()}` : 'b is fixed too', bold('blue'));
      }
      const start = () => { N.v = 3; c = 1; };
      const goals = fig.goals({
        state: () => [N.v, c],
        targets: [
          { goal: 'Find $n$ and a remainder $c\\ne0$ that is fixed.', setup: start, check: () => (c === 0 ? 'this is $0$.' : fix() || `$-c$ is another remainder than $c$.`), why: '$-c\\equiv c$ means that $n$ divides $2c$. So $n$ is even and $c=\\frac n2$. In the picture this point lies on the mirror line.' },
          { goal: 'Find a fixed $c$ with a fixed number $b$ above it.', setup: start, check: () => (!fix() ? '$c$ is not fixed.' : c === 0 || 'the numbers above $c$ are not fixed.'), why: 'The only fixed whole number is $0$.' },
          { goal: 'Take $n=6$, and find two fixed remainders different from $0$, one after the other.', setup: start, impossible: true, check: () => (n() !== 6 ? 'take $n=6$.' : fix() && c ? 'this is one of them. Is there another one?' : 'this is not a fixed remainder different from $0$.'), why: '$2c$ must be a multiple of $6$. So $c$ is $0$ or $3$, and there is only one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is there a fixed point in the lattice?
  center: {
    height: 300, last: 250,
    desc: 'A lattice, a turn followed by a shift, and the point that this motion leaves fixed.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let m = '4', b = /** @type {Pt} */ ([1, 0]); const change = () => { goals.update(); draw(); }, showM = fig.choice('gc-m', () => m, (/** @type {string} */ v) => { m = v; b = [1, 0]; change(); }), c = () => center(m, b), ok = () => c().every((x) => Math.abs(x - Math.round(x)) < 1e-9), hex = () => m === '3' || m === '6', zeta = () => /** @type {Pt} */ (m === '3' ? [-0.5, Math.sqrt(3) / 2] : m === '6' ? [0.5, Math.sqrt(3) / 2] : [0, 1]);
      function draw() {
        showM(); fig.clear(); frame(P, 142, 126); const U = 34, X = (/** @type {Pt} */ q) => /** @type {Pt} */ ([U * (q[0] + zeta()[0] * q[1]), U * zeta()[1] * q[1]]); for (const i of range(-7, 7)) for (const j of range(-4, 4)) { const z = X([i, j]); if (Math.abs(z[0]) < 136 && Math.abs(z[1]) < 120) P.dot(z, i || j ? 2.6 : 4.5, paint(i || j ? 'mute' : 'blue')); } P.path([X([0, 0]), X(b)], { stroke: paint('yellow'), 'stroke-width': 2.4 }); const z = X(c()), T = TURNS[m], way = (/** @type {Pt} */ v) => { let q = /** @type {Pt} */ ([0, 0]); return range(1, +m).map(() => { const o = q; q = [T[0] * q[0] + T[1] * q[1] + v[0], T[2] * q[0] + T[3] * q[1] + v[1]]; return X(o); }); }; if (b[0] || b[1]) { P.path(way(b), { close: 1, fill: 'none', stroke: paint('blue'), 'stroke-width': 1.4, 'stroke-dasharray': '4 4' }); } ring(P, z, 8, { fill: 'none', stroke: paint(ok() ? 'green' : 'pink'), 'stroke-width': 3 });
        const lim = (/** @type {Pt} */ q) => way(q).every((y) => Math.abs(y[0]) <= 128 && Math.abs(y[1]) <= 112), near = (/** @type {Pt} */ w) => { const j = Math.round(w[1] / (U * zeta()[1])); return /** @type {Pt} */ ([Math.round(w[0] / U - zeta()[0] * j) || 0, j || 0]); };
        P.drag('b', 'the shift b', X(b), { step: 1, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => { const q = /** @type {Pt} */ (d[1] ? [b[0], b[1] + Math.sign(d[1])] : [b[0] + Math.sign(d[0]), b[1]]); return X(lim(q) ? q : b); }, say: () => `${b[0]}, ${b[1]}` }, (/** @type {Pt} */ w) => { const q = near(w); if (!lim(q) || (q[0] === b[0] && q[1] === b[1])) return; b = q; change(); });
        const l = lines(fig, 312); l(48, `turn by ${360 / +m}°, then shift by b`, BOLD); l(84, 'yellow: b', bold('yellow')); l(108, `fixed point: ${ok() ? 'in the lattice' : 'not in the lattice'}`, bold(ok() ? 'green' : 'pink')); l(144, 'blue: the path of the point 0', bold('blue'));
      }
      const start = () => { m = '4'; b = [1, 0]; };
      const goals = fig.goals({
        state: () => [+m, ...b],
        targets: [
          { goal: 'Take the turn by $90^\\circ$. Find a shift $b\\ne0$ with a fixed point in the lattice.', setup: start, check: () => (m !== '4' ? 'take the turn by $90^\\circ$.' : !b[0] && !b[1] ? 'this is $b=0$.' : ok() || 'the fixed point is not in the lattice.'), why: 'The fixed point $z$ satisfies $z=iz+b$, so $z=\\frac b{1-i}$. For $b=x+iy$ this lies in the lattice if $x+y$ is even.' },
          { goal: 'Take the turn by $120^\\circ$. Find a shift with a fixed point outside of the lattice.', setup: start, check: () => (m !== '3' ? 'take the turn by $120^\\circ$.' : !ok() || 'the fixed point lies in the lattice.'), why: 'The fixed point lies in the middle of a triangle. There are two kinds of triangles, and so there are two classes of such shifts.' },
          { goal: 'Take the turn by $60^\\circ$. Find a shift with a fixed point outside of the lattice.', setup: start, impossible: true, check: () => (m !== '6' ? 'take the turn by $60^\\circ$.' : 'the fixed point lies in the lattice.'), why: 'The fixed point is $\\frac b{1-\\zeta}$ with $\\zeta=e^{\\pi i/3}$. But $1-\\zeta=e^{-\\pi i/3}$ is a turn of the lattice itself. So the quotient always lies in the lattice.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Change the choice.
  section: {
    height: 300, last: 250,
    desc: 'Nine group elements in three columns, one chosen in each column, and a table of the errors.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let E = '9', a = 0, b = 0; const change = () => { goals.update(); draw(); }, showE = fig.choice('gc-e', () => E, (/** @type {string} */ v) => { E = v; a = 0; b = 0; change(); }), v = (/** @type {number} */ g, /** @type {number} */ h) => factor(E, a, b, g, h), zero = () => !v(1, 1) && !v(1, 2) && !v(2, 2), name = (/** @type {number} */ g, /** @type {number} */ k) => (E === '9' ? String(g + 3 * k) : `${g},${k}`);
      function draw() {
        showE(); fig.clear(); frame(P, 142, 126); for (const g of [0, 1, 2]) { P.text([-112 + 44 * g, -108], `over ${g}`, SMALL, 0, 4); for (const k of [0, 1, 2]) { const on = k === [0, a, b][g], z = /** @type {Pt} */ ([-130 + 44 * g, -84 + 62 * k]), o = corners(z[0], z[1], 36, 46); P.path(o, { close: 1, fill: on ? paint('yellow') : 'var(--inset)', stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': 1.6 }); P.text([z[0] + 18, z[1] + 23], name(g, k), { ...SMALL, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); if (g) P.tap(`e${g}${k}`, `${name(g, k)} over ${g}`, on, o, () => { if (g === 1) a = k; else b = k; change(); }); } }
        const x0 = 32, s = 32; for (const g of [0, 1, 2]) { P.text([x0 + s * g + 14, 66], String(g), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); P.text([x0 - 10, 38 - s * g], String(g), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); for (const h of [0, 1, 2]) { const w = v(g, h); P.path(corners(x0 + s * h, 24 - s * g, 28, 28), { close: 1, fill: wash(w ? 'pink' : 'green', 32), stroke: paint(w ? 'pink' : 'green'), 'stroke-width': 1.4 }); P.text([x0 + s * h + 14, 38 - s * g], String(w), { ...SMALL, ...BOLD, fill: 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); } } P.text([x0 + 46, 90], 'errors c(g, h)', SMALL, 0, 4);
        const l = lines(fig, 312); const pair = (/** @type {string} */ x) => (E === '9' ? x : `(${x})`); l(48, `s(1) = ${pair(name(1, a))}, s(2) = ${pair(name(2, b))}`, bold('yellow')); l(84, `c(1, 1) = ${v(1, 1)}, c(1, 2) = ${v(1, 2)}`); l(120, `c(1, 1) + c(1, 2) = ${(v(1, 1) + v(1, 2)) % 3} modulo 3`, bold('blue'));
      }
      const start = () => { E = '9'; a = 0; b = 0; };
      const goals = fig.goals({
        state: () => [+E, a, b],
        targets: [
          { goal: 'Take $\\mathbb Z/3\\times\\mathbb Z/3$, and find a choice with some error different from $0$.', setup: start, check: () => (E !== '3' ? 'take the product.' : !zero() || 'all errors are $0$.'), why: 'A bad choice gives errors, although a good choice exists. So the errors alone do not tell the two groups apart.' },
          { goal: 'Take $\\mathbb Z/3\\times\\mathbb Z/3$, and find a choice without errors that is not $(1,0),(2,0)$.', setup: start, check: () => (E !== '3' ? 'take the product.' : !zero() ? 'there are errors.' : !!a || 'this is the choice $(1,0),(2,0)$.'), why: 'Without errors $s$ is a homomorphism. Here $s(1)=(1,a)$ and $s(2)=(2,2a)$, and there are three of them.' },
          { goal: 'Take $\\mathbb Z/9$, and find a choice without errors.', setup: start, impossible: true, check: () => (E !== '9' ? 'take $\\mathbb Z/9$.' : 'there are errors.'), why: 'Three times $s(1)=1+3a$ is $3$ and not $0$. So $s$ is never a homomorphism. The sum $c(1,1)+c(1,2)$ stays $1$ for each choice.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is the coboundary zero?
  derive: {
    height: 300, last: 250,
    desc: 'A function on three elements, and the table of its coboundary.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = [0, 1, 2].map((i) => slider(fig, `gc-f${i}`, i === 1 ? 1 : 0, () => change())); const change = () => { goals.update(); draw(); }, f = () => S.map((s) => s.v), d = (/** @type {number} */ g, /** @type {number} */ h) => coboundary(f(), g, h), all = () => [0, 1, 2].flatMap((g) => [0, 1, 2].map((h) => d(g, h)));
      function draw() {
        S.forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); f().forEach((v, i) => { const x = -126 + 34 * i; P.path([[x, -70], [x + 28, -70]], { stroke: paint('mute'), 'stroke-width': 1.6 }); if (v) P.path(corners(x, -70, 28, 44 * v), { close: 1, fill: wash('yellow', 55), stroke: paint('yellow'), 'stroke-width': 1.4 }); P.text([x + 14, -84], String(i), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); }); P.text([-78, 74], 'the function φ', SMALL, 0, 4);
        const x0 = 26, s = 36; for (const g of [0, 1, 2]) { P.text([x0 + s * g + 16, 52], String(g), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); P.text([x0 - 11, 24 - s * g], String(g), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); for (const h of [0, 1, 2]) { const w = d(g, h); P.path(corners(x0 + s * h, 8 - s * g, 32, 32), { close: 1, fill: wash(w ? 'pink' : 'green', 32), stroke: paint(w ? 'pink' : 'green'), 'stroke-width': 1.4 }); P.text([x0 + s * h + 16, 24 - s * g], String(w), { ...SMALL, ...BOLD, fill: 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); } } P.text([x0 + 52, 74], 'dφ(g, h)', SMALL, 0, 4);
        const l = lines(fig, 312), z = all().filter((w) => w).length; l(48, `φ = (${f().join(', ')})`, bold('yellow')); l(84, z ? `${z} of 9 values of dφ are not 0` : 'dφ = 0', bold(z ? 'pink' : 'green')); l(120, `dφ(1, 1) = 2 φ(1) − φ(2) = ${d(1, 1)}`);
      }
      const start = () => { S.forEach((s, i) => { s.v = i === 1 ? 1 : 0; }); };
      const goals = fig.goals({
        state: () => f(),
        targets: [
          { goal: 'Find a function $\\varphi\\ne0$ with $d\\varphi=0$.', setup: start, check: () => (f().every((v) => !v) ? 'this is $\\varphi=0$.' : all().every((w) => !w) || '$d\\varphi$ is not $0$.'), why: '$\\varphi(g)+\\varphi(h)=\\varphi(g+h)$ says that $\\varphi$ is a homomorphism. There are three of them: $0$, $g$ and $2g$.' },
          { goal: 'Find a function whose coboundary has the same value $\\ne0$ everywhere.', setup: start, check: () => (all().every((w) => w && w === all()[0]) || 'the values are different, or they are $0$.'), why: 'If $\\varphi$ is a constant $c$, then $d\\varphi=c-c+c=c$. Adding a homomorphism to $\\varphi$ does not change this.' },
          { goal: 'Find a function with $\\varphi(0)\\ne0$ and $d\\varphi=0$.', setup: start, impossible: true, check: () => (!f()[0] ? 'take $\\varphi(0)\\ne0$.' : '$d\\varphi$ is not $0$.'), why: '$d\\varphi(0,0)=\\varphi(0)-\\varphi(0)+\\varphi(0)=\\varphi(0)$. So $\\varphi(0)$ must be $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The same two groups again and again.
  period: {
    height: 300, last: 250,
    desc: 'Bars for the number of elements of the cohomology groups in the degrees zero to six.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'gc-g', 1, () => change()), M = slider(fig, 'gc-k', 2, () => change()), U = slider(fig, 'gc-u', 1, () => change()); const change = () => { goals.update(); draw(); }, n = () => N.v + 1, m = () => M.v + 2, L = () => actions(n(), m()), u = () => L()[Math.min(U.v, L().length - 1)], s = () => sizes(n(), m(), u());
      function draw() {
        N.show(String(n())); M.show(String(m())); U.max = L().length - 1; U.show(String(u())); fig.clear(); frame(P, 142, 126); const t = s(), h = 14; P.path([[-134, -96], [134, -96]], { stroke: paint('mute'), 'stroke-width': 1.6 }); for (const i of range(0, 6)) { const v = i ? (i % 2 ? t.odd : t.even) : t.fixed, x = -130 + 38 * i; P.path(corners(x, -96, 30, h * v), { close: 1, fill: wash(i ? (i % 2 ? 'pink' : 'blue') : 'yellow', 50), stroke: paint(i ? (i % 2 ? 'pink' : 'blue') : 'yellow'), 'stroke-width': 1.4 }); P.text([x + 15, -110], String(i), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); }
        const l = lines(fig, 312); l(48, `the generator multiplies by ${u()}`, BOLD); l(84, `fixed: ${pts(t.fixed, 'element')}`, bold('yellow')); l(108, `odd degrees: ${pts(t.odd, 'element')}`, bold('pink')); l(132, `even degrees ≥ 2: ${pts(t.even, 'element')}`, bold('blue')); l(168, `norm: multiplies by ${t.norm}`); l(192, L().length === 1 ? 'here only u = 1 is possible' : `possible u: ${L().join(', ')}`);
      }
      const start = () => { N.v = 1; M.v = 2; U.max = 1; U.v = 1; };
      const goals = fig.goals({
        state: () => [n(), m(), u()],
        targets: [
          { goal: 'Find $n\\ge2$ for which all groups in the degrees $\\ge1$ have only one element.', setup: start, check: () => (n() < 2 ? 'take $n\\ge2$.' : s().odd === 1 && s().even === 1 || 'some groups are larger.'), why: 'This always happens if $n$ and $m$ have no common factor. Then we can divide by $n$ in $\\mathbb Z/m$, and each cocycle is a coboundary.' },
          { goal: 'Find an example with three elements in the degree $1$.', setup: start, check: () => (s().odd === 3 || `there ${s().odd === 1 ? 'is' : 'are'} $${s().odd}$.`), why: 'For example, $n=3$, $m=3$ and the trivial action. Then $H^1$ consists of the homomorphisms from $\\mathbb Z/3$ to $\\mathbb Z/3$.' },
          { goal: 'Find an example in which the odd degrees and the even degrees $\\ge2$ have different numbers of elements.', setup: start, impossible: true, check: () => ('the numbers are equal.'), why: 'For a finite $M$ the numbers of elements satisfy $|M|=|\\ker N|\\cdot|NM|$ and $|M|=|M^G|\\cdot|(\\sigma-1)M|$. So $\\frac{|\\ker N|}{|(\\sigma-1)M|}=\\frac{|M^G|}{|NM|}$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // From the subgroup to the group.
  stages: {
    height: 300, last: 250,
    desc: 'Three rows of points: maps from the quotient, maps from the group, maps from the subgroup. Some of the last ones extend.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let g = 'v4', k = '2'; const change = () => { goals.update(); draw(); }, showG = fig.choice('gc-h', () => g, (/** @type {string} */ v) => { g = v; change(); }), showK = fig.choice('gc-w', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = () => stages(g, +k);
      function draw() {
        showG(); showK(); fig.clear(); frame(P, 142, 126); const t = s(), row = (/** @type {number} */ y, /** @type {number} */ n, /** @type {number} */ full, /** @type {string} */ c, /** @type {string} */ name) => { P.text([-134, y + 26], name, { ...SMALL, 'text-anchor': 'start' }, 0, 4); for (const i of range(0, n - 1)) ring(P, [-120 + 34 * i, y], 10, { fill: i < full ? paint(c) : 'var(--inset)', stroke: paint(c), 'stroke-width': 2.2 }); }; row(66, t.top, t.top, 'yellow', 'from the quotient G/H'); row(-14, t.all, t.all, 'blue', 'from the group G'); row(-94, t.low, t.reach, 'green', 'from H, not changed by G');
        const l = lines(fig, 312); l(48, `from G/H: ${pts(t.top, 'map')}`, bold('yellow')); l(72, `from G: ${pts(t.all, 'map')}`, bold('blue')); l(96, `from H: ${pts(t.low, 'map')}`, bold('green')); l(132, `filled: ${t.reach === 1 ? 'this one extends' : `these ${t.reach} extend`} to G`);
      }
      const start = () => { g = 'v4'; k = '2'; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), +g[1], +k],
        targets: [
          { goal: 'Find an example in which some map from $H$ does not extend to $G$.', setup: start, check: () => (s().reach < s().low || 'all of them extend.'), why: '$G=\\mathbb Z/4$ and $M=\\mathbb Z/2$. A homomorphism $\\mathbb Z/4\\to\\mathbb Z/2$ sends $2$ to $0$. So the map $H\\to\\mathbb Z/2$ that is not $0$ does not extend.' },
          { goal: 'Take $M=\\mathbb Z/3$, and find a group for which only the map $0$ from $H$ is not changed by $G$.', setup: start, check: () => (k !== '3' ? 'take $M=\\mathbb Z/3$.' : g[1] === '4' ? '$H$ has only the map $0$ to $\\mathbb Z/3$ here. Take a group with $6$ elements.' : s().low === 1 || 'there are other such maps.'), why: 'In $S_3$ a reflection turns each rotation $h$ into $h^{-1}$. So it turns a map $f$ into $-f$, and $f=-f$ only for $f=0$.' },
          { goal: 'Find an example with fewer maps from $G$ than from $G/H$.', setup: start, impossible: true, check: () => ('there are at least as many maps from $G$.'), why: 'Each map from $G/H$ gives a map from $G$, and different maps give different maps. This is the inflation, and it is injective in degree $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which numbers are n-th powers?
  kummer: {
    height: 300, last: 250,
    desc: 'The remainders different from zero modulo p on a circle, in the order of the powers of one number. The n-th powers are filled.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = slider(fig, 'gc-r', 1, () => change()); let p = '7', a = 3; const change = () => { goals.update(); draw(); }, showP = fig.choice('gc-p', () => p, (/** @type {string} */ v) => { p = v; a = v === '2' ? 1 : powers(+v)[1]; change(); }), n = () => R.v + 1, L = () => powers(+p), ex = () => L().indexOf(a), d = () => gcd(n(), +p - 1);
      function draw() {
        showP(); R.show(String(n())); fig.clear(); frame(P, 142, 126); const l0 = L(), C = 92; ring(P, [0, 0], C, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); l0.forEach((x, i) => { const t = (2 * Math.PI * i) / l0.length, z = /** @type {Pt} */ ([C * Math.cos(t), C * Math.sin(t)]), on = i % d() === 0; ring(P, z, 14, { fill: on ? paint('green') : 'var(--inset)', stroke: paint(x === a ? 'yellow' : on ? 'green' : 'mute'), 'stroke-width': x === a ? 4 : 1.8 }); P.text(z, String(x), { ...SMALL, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); P.tap(`a${x}`, String(x), x === a, range(0, 11).map((j) => /** @type {Pt} */ ([z[0] + 16 * Math.cos((j * Math.PI) / 6), z[1] + 16 * Math.sin((j * Math.PI) / 6)])), () => { a = x; change(); }); });
        const l = lines(fig, 312); l(48, `n = ${n()}, modulo ${p}`, BOLD); l(84, `${a} is ${ex() % d() === 0 ? '' : 'not '}an n-th power`, bold(ex() % d() === 0 ? 'green' : 'pink')); l(120, `n-th powers: ${(+p - 1) / d()} of ${+p - 1}`, bold('green')); l(144, `classes: ${d()}`, bold('blue'));
      }
      const start = () => { p = '7'; a = 3; R.v = 1; };
      const goals = fig.goals({
        state: () => [+p, a, R.v],
        targets: [
          { goal: 'Find $p$, an $n\\ge2$ and a number $a\\ne1$, so that $a$ is an $n$-th power.', setup: start, check: () => (n() < 2 ? 'take $n\\ge2$.' : a === 1 ? 'take $a\\ne1$.' : ex() % d() === 0 || '$a$ is not an $n$-th power.'), why: 'We write $a=g^k$ with a number $g$ whose powers give all remainders. Then $a$ is an $n$-th power if the greatest common divisor of $n$ and $p-1$ divides $k$.' },
          { goal: 'Find $p$ and $n\\ge2$ for which each number is an $n$-th power.', setup: start, check: () => (n() < 2 ? 'take $n\\ge2$.' : d() === 1 || `there are $${d()}$ classes.`), why: 'This happens if $n$ and $p-1$ have no common factor.' },
          { goal: 'Take $n=2$, and find $p$ for which each number is a square.', setup: start, impossible: true, check: () => (n() !== 2 ? 'take $n=2$.' : 'only half of the numbers are squares.'), why: '$1$ and $-1$ have the same square, and they are different for $p\\gt2$. So there are at most $\\frac{p-1}2$ squares.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
