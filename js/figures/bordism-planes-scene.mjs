// ABOUTME: The figures of the page on cobordism: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/bordism-planes.mjs for the live figures.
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
/** The pieces: how many circles each one uses and makes, and its Euler characteristic. @type {Record<string, [number, number, number]>} */
export const PIECES = { split: [1, 2, -1], join: [2, 1, -1], cap: [1, 0, 1], cup: [0, 1, 1] };
/** The numbers of circles at all levels of a surface that starts with one circle. @param {string[]} L */
export const levels = (L) => L.reduce((c, p) => [...c, c[c.length - 1] - PIECES[p][0] + PIECES[p][1]], [1]);
export const euler = (/** @type {string[]} */ L) => L.reduce((s, p) => s + PIECES[p][2], 0);
/** Can this piece come next? There are at most five pieces and four circles. @param {string[]} L @param {string} p */
export const fits = (L, p) => { const c = levels(L)[L.length]; return L.length < 5 && c >= PIECES[p][0] && c - PIECES[p][0] + PIECES[p][1] <= 4; };
export const choose = (/** @type {number} */ n, /** @type {number} */ k) => range(1, k).reduce((b, i) => (b * (n - k + i)) / i, 1);
/** The Stiefel-Whitney classes of the projective space of dimension n: 1 if the class with this index is not zero. @param {number} n */
export const classes = (n) => range(0, n).map((i) => choose(n + 1, i) % 2);
/** The number that belongs to a product of classes of the total degree n. @param {number} n @param {number[]} S */
export const product = (n, S) => S.reduce((x, i) => x * classes(n)[i], 1);
/** The points x with 3x - x³ = c, for c between -4 and 4. @param {number} c */
export const points = (c) => { const f = (/** @type {number} */ x) => 3 * x - x ** 3 - c, roots = /** @type {number[]} */ ([]); for (const [a, b] of [[-3, -1], [-1, 1], [1, 3]]) { if (f(a) === 0 && !roots.includes(a)) roots.push(a); if (f(a) * f(b) < 0) { let [l, r] = [a, b]; for (let i = 0; i < 50; i++) { const m = (l + r) / 2; if (f(l) * f(m) <= 0) r = m; else l = m; } roots.push((l + r) / 2); } if (f(b) === 0 && !roots.includes(b)) roots.push(b); } return roots; };
/** The sum of a copies of the projective plane, b copies with the other orientation and h copies of S² × S². @param {number} a @param {number} b @param {number} h */
export const four = (a, b, h) => ({ sign: a - b, euler: 2 + a + b + 2 * h, p1: 3 * (a - b) });
/** The number of circles in a level of the saddle, if the four ends are joined outside: s for the sides, t for above and below, x for crossing. @param {string} out @param {boolean} after */
export const circles = (out, after) => (out === 's' ? (after ? 2 : 1) : out === 't' ? (after ? 1 : 2) : 1);
/** The two numbers after g handles in the theory with the factors u and v, and the value of the closed surface. @param {number} u @param {number} v @param {number} g */
export const field = (u, v, g) => ({ state: [u ** g, v ** g], value: u ** (g - 1) + v ** (g - 1) });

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
  // Which surfaces can you build?
  pieces: {
    height: 300, last: 250,
    desc: 'A surface that is built from below out of tubes, pairs of pants and disks.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let L = /** @type {string[]} */ ([]), note = ''; const change = () => { goals.update(); draw(); }, c = () => levels(L), out = () => c()[L.length];
      fig.press('cb-p', (/** @type {string} */ v) => { note = ''; if (v === 'undo') { if (L.length) L.pop(); else note = 'there is nothing to remove'; } else if (fits(L, v)) L.push(v); else note = L.length === 5 ? 'there is no room left' : PIECES[v][0] > out() ? 'there are not enough circles' : 'at most four circles fit'; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const H = 44, r = 15, C = c(), X = (/** @type {number} */ n, /** @type {number} */ i) => 64 * (i - (n - 1) / 2), Y = (/** @type {number} */ l) => -108 + H * l, W = { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }, ease = (/** @type {number} */ t) => t * t * (3 - 2 * t);
        const side = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ l) => P.path(range(0, 12).map((k) => /** @type {Pt} */ ([a + (b - a) * ease(k / 12), Y(l) + (H * k) / 12])), W), bow = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ l, /** @type {number} */ up) => P.path(range(0, 16).map((k) => /** @type {Pt} */ ([a + ((b - a) * k) / 16, (up > 0 ? Y(l) : Y(l + 1)) + up * 0.62 * H * Math.sin((Math.PI * k) / 16)])), W);
        L.forEach((p, l) => { const n = C[l], m = C[l + 1], [u] = PIECES[p]; for (const i of range(0, n - u - 1)) { side(X(n, i) - r, X(m, i) - r, l); side(X(n, i) + r, X(m, i) + r, l); } const a = X(n, n - 1), b = X(m, m - 1); if (p === 'split') { side(a - r, b - 64 - r, l); side(a + r, b + r, l); bow(b - 64 + r, b - r, l, -1); } if (p === 'join') { side(a - 64 - r, b - r, l); side(a + r, b + r, l); bow(a - 64 + r, a - r, l, 1); } if (p === 'cap') bow(a - r, a + r, l, 1); if (p === 'cup') bow(b - r, b + r, l, -1); });
        C.forEach((n, l) => { for (const i of range(0, n - 1)) { const e = l === 0 || l === L.length; P.path(range(0, 23).map((k) => /** @type {Pt} */ ([X(n, i) + r * Math.cos((Math.PI * k) / 12), Y(l) + 4.5 * Math.sin((Math.PI * k) / 12)])), { close: 1, fill: 'none', stroke: paint(l === 0 ? 'green' : e ? 'yellow' : 'mute'), 'stroke-width': e ? 2.4 : 1 }); } });
        const l = lines(fig, 312); l(48, 'circles below: 1', bold('green')); l(72, `circles above: ${out()}`, bold('yellow')); l(108, `Euler characteristic: ${neg(euler(L))}`, BOLD); l(144, note || (L.length ? pts(L.length, 'piece') : 'no piece yet: only a circle'), note ? bold('pink') : START);
      }
      const start = () => { L = []; note = ''; };
      const goals = fig.goals({
        state: () => [...L.map((p) => p.charCodeAt(1)), L.length],
        targets: [
          { goal: 'Go from one circle to three circles.', setup: start, check: () => (out() === 3 || `there ${out() === 1 ? 'is one circle' : `are $${out()}$ circles`} above.`), why: 'Three circles above and one circle below bound this surface together. So they are cobordant.' },
          { goal: 'End with no circle, and get the Euler characteristic $-1$.', setup: start, check: () => (out() ? 'there are still circles above.' : euler(L) === -1 || `the Euler characteristic is $${euler(L)}$.`), why: 'For example split, join, cap. This is a torus with a disk cut out. Its boundary is one circle, like the boundary of a disk.' },
          { goal: 'End with two circles, and get the Euler characteristic $-2$.', setup: start, impossible: true, check: () => (out() !== 2 ? 'there must be two circles above.' : `the Euler characteristic is $${euler(L)}$.`), why: 'Each piece changes the number of circles by one and the Euler characteristic by one. So their sum always stays odd, as at the start: $1+0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which product is not zero?
  numbers: {
    height: 300, last: 250,
    desc: 'Cells for the Stiefel-Whitney classes of a projective space. The classes that are not zero are lit.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'cb-n', 2, () => { S = []; note = ''; change(); }); let S = /** @type {number[]} */ ([]), note = ''; const change = () => { goals.update(); draw(); }, n = () => N.v + 1, sum = () => S.reduce((a, b) => a + b, 0), w = () => product(n(), S), full = () => sum() === n();
      fig.press('cb-c', () => { note = S.length ? '' : 'nothing is chosen'; S = []; change(); });
      function draw() {
        N.show(String(n())); fig.clear(); frame(P, 142, 126); const c = classes(n()), d = 270 / Math.max(n(), 5); for (const i of range(1, n())) { const x = -135 + d * (i - 1) + (270 - d * n()) / 2, on = S.filter((j) => j === i).length, z = corners(x + 2, 10, d - 4, 52); P.path(z, { close: 1, fill: c[i] ? paint('blue') : 'var(--inset)', stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 3 : 1 }); P.text([x + d / 2, 36], String(c[i]), { ...SMALL, 'font-size': 15, fill: c[i] ? 'var(--on-accent)' : 'var(--mute)' }, 0, 5); P.text([x + d / 2, 78], `w${'₀₁₂₃₄₅₆₇₈₉'[Math.floor(i / 10)] === '₀' ? '' : '₁'}${'₀₁₂₃₄₅₆₇₈₉'[i % 10]}`, { ...SMALL }, 0, 0); if (on > 1) P.text([x + d / 2, -8], `×${on}`, { ...SMALL, fill: paint('yellow') }, 0, 5); P.tap(`w${i}`, `class ${i}`, on > 0, corners(x + 1, -14, d - 2, 106), () => { note = ''; if (sum() + i > n()) note = 'the degree would be too large'; else S = [...S, i].sort((a, b) => a - b); change(); }); }
        P.path(corners(-135, -78, 270, 16), { close: 1, fill: 'var(--inset)', stroke: paint('line'), 'stroke-width': 1 }); if (sum()) P.path(corners(-135, -78, (270 * sum()) / n(), 16), { close: 1, fill: paint('yellow'), stroke: 'none' }); P.text([0, -98], `degree ${sum()} of ${n()}`, { ...SMALL }, 0, 5);
        const l = lines(fig, 312); l(48, `projective space, n = ${n()}`, BOLD); l(84, full() ? `the number is ${w()}` : 'the degree is still too small', bold(full() ? (w() ? 'green' : 'pink') : 'mute')); if (note) l(120, note, bold('pink'));
      }
      const start = () => { N.v = 2; S = []; note = ''; };
      const goals = fig.goals({
        state: () => [n(), ...S],
        targets: [
          { goal: 'Take $n=4$, and find a number that is $1$ without using $w_4$.', setup: start, check: () => (n() !== 4 ? 'take $n=4$.' : S.includes(4) ? '$w_4$ is used.' : !full() ? 'the degree is not $4$ yet.' : w() === 1 || 'the number is $0$.'), why: '$w_1^4=a^4$, so the number is $1$. So $\\mathbb{RP}^4$ is not a boundary.' },
          { goal: 'Take an even $n$, and find a number that is $0$.', setup: start, check: () => (n() % 2 ? '$n$ is odd.' : !full() ? 'the degree is not $n$ yet.' : w() === 0 || 'the number is $1$.'), why: 'For example $w_2^2$ for $n=4$. One number that is $0$ says nothing. For a boundary all of them must be $0$.' },
          { goal: 'Take an odd $n$, and find a number that is $1$.', setup: start, impossible: true, check: () => (n() % 2 === 0 ? '$n$ is even.' : !full() ? 'the degree is not $n$ yet.' : 'the number is $0$.'), why: 'For odd $n$ we have $(1+a)^{n+1}=(1+a^2)^{(n+1)/2}$. So only classes with an even index can be nonzero, and their degrees never add up to an odd number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two finite sets, one curve
  levels: {
    height: 300, last: 250,
    desc: 'A curve between two horizontal lines. It meets the lines in a few points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'cb-a', 1, () => change()), B = slider(fig, 'cb-b', 13, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v / 2 - 4, b = () => B.v / 2 - 4, p = () => points(a()), q = () => points(b()), touch = (/** @type {number} */ c) => Math.abs(c) === 2;
      function draw() {
        A.show(dec(a(), 1)); B.show(dec(b(), 1)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x, /** @type {number} */ c) => /** @type {Pt} */ ([46 * x, 26 * c]), lo = Math.min(a(), b()), hi = Math.max(a(), b()), f = (/** @type {number} */ x) => 3 * x - x ** 3; let R = /** @type {Pt[]} */ ([]); const E = [...new Set([...p(), ...q()])].sort((s, t) => s - t), xs = [...range(0, 260).map((i) => -2.6 + i / 50), ...E].sort((s, t) => s - t); for (const x of xs) { if (f(x) >= lo - 1e-6 && f(x) <= hi + 1e-6) R.push(X(x, f(x))); else { if (R.length > 1) P.path(R, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.4 }); R = []; } } if (R.length > 1) P.path(R, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.4 });
        for (const [c, col, Z] of /** @type {[number, string, number[]][]} */ ([[a(), 'green', p()], [b(), 'blue', q()]])) { P.path([X(-3, c), X(3, c)], { stroke: paint(col), 'stroke-width': 1.4 }); for (const x of Z) { P.dot(X(x, c), 5.5, paint(col)); if (!touch(c)) P.text(X(x, c), Math.abs(x) < 1 ? '+' : '−', { ...SMALL, 'font-size': 15, fill: paint(col) }, 11, c === hi ? -8 : 17); } }
        const l = lines(fig, 312); l(48, `green line: ${pts(p().length, 'point')}`, bold('green')); l(72, `blue line: ${pts(q().length, 'point')}`, bold('blue')); if (touch(a()) || touch(b())) l(108, 'a line touches the curve', bold('pink'));
      }
      const start = () => { A.v = 1; B.v = 13; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Get three points on the green line and one point on the blue line.', setup: start, check: () => (touch(a()) || touch(b()) ? 'a line touches the curve.' : (p().length === 3 && q().length === 1) || `there are $${p().length}$ and $${q().length}$ points.`), why: 'The curve joins two of the green points with each other, and the third one with the blue point.' },
          { goal: 'Get exactly two points on one of the lines.', setup: start, check: () => (p().length === 2 || q().length === 2 || `there are $${p().length}$ and $${q().length}$ points.`), why: 'This happens only where the line touches the curve. We exclude such levels, because the set of points changes there.' },
          { goal: 'Get two lines that don’t touch the curve, with an even number of points on one of them.', setup: start, impossible: true, check: () => (touch(a()) || touch(b()) ? 'a line touches the curve.' : `there are $${p().length}$ and $${q().length}$ points.`), why: 'The signs always add up to $-1$. A curve that joins two points of the same line has a plus at one end and a minus at the other end.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far is it from a boundary?
  forms: {
    height: 300, last: 250,
    desc: 'A square table with colored cells on the diagonal: green for plus one, pink for minus one, and blue blocks.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'cb-u', 2, () => change()), B = slider(fig, 'cb-v', 1, () => change()), H = slider(fig, 'cb-h', 0, () => change()); const change = () => { goals.update(); draw(); }, M = () => four(A.v, B.v, H.v);
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); H.show(String(H.v)); fig.clear(); frame(P, 142, 126); const m = A.v + B.v + 2 * H.v, d = Math.min(230 / Math.max(m, 1), 40), at = (/** @type {number} */ i, /** @type {number} */ j) => corners(-115 + d * j, 115 - d * (i + 1), d, d); for (const i of range(0, m - 1)) for (const j of range(0, m - 1)) { const k = i - A.v - B.v, h = k >= 0 && i !== j && Math.floor(k / 2) === Math.floor((j - A.v - B.v) / 2) && j >= A.v + B.v, e = i === j && k < 0 ? (i < A.v ? 1 : -1) : h ? 1 : 0, z = at(i, j); P.path(z, { close: 1, fill: e ? paint(h ? 'blue' : e > 0 ? 'green' : 'pink') : 'var(--inset)', stroke: paint('line'), 'stroke-width': 0.8 }); if (d > 18) P.text([z[0][0] + d / 2, z[0][1] + d / 2], neg(e), { ...SMALL, fill: e ? 'var(--on-accent)' : 'var(--mute)' }, 0, 4); } if (!m) P.text([0, 0], 'the table is empty', { ...SMALL }, 0, 0);
        const l = lines(fig, 312), f = M(); l(48, `signature: ${neg(f.sign)}`, bold('yellow')); l(72, `Pontryagin number: ${neg(f.p1)}`); l(108, `Euler characteristic: ${f.euler}`, BOLD); l(144, f.sign ? 'not a boundary' : 'a boundary', bold(f.sign ? 'pink' : 'green'));
      }
      const start = () => { A.v = 2; B.v = 1; H.v = 0; };
      const goals = fig.goals({
        state: () => [A.v, B.v, H.v],
        targets: [
          { goal: 'Build a boundary with the Euler characteristic $6$.', setup: start, check: () => (M().sign ? `the signature is $${M().sign}$.` : M().euler === 6 || `the Euler characteristic is $${M().euler}$.`), why: 'Two copies of each orientation, or one copy of each and one $S^2\\times S^2$, or two copies of $S^2\\times S^2$.' },
          { goal: 'Build a manifold that is cobordant to $\\mathbb{CP}^2$ and has the Euler characteristic $7$.', setup: start, check: () => (M().sign !== 1 ? `the signature is $${M().sign}$.` : M().euler === 7 || `the Euler characteristic is $${M().euler}$.`), why: 'For example three copies of $\\mathbb{CP}^2$ and two copies with the other orientation.' },
          { goal: 'Build a boundary with an odd Euler characteristic.', setup: start, impossible: true, check: () => (M().sign ? `the signature is $${M().sign}$.` : `the Euler characteristic is $${M().euler}$.`), why: 'The signature is $a-b$ and the Euler characteristic is $2+a+b+2h$. Both have the same parity.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does one surgery change?
  saddle: {
    height: 300, last: 250,
    desc: 'A level curve of a saddle in the middle. Its four ends are joined by arcs outside.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = slider(fig, 'cb-l', 2, () => change()); let o = 's'; const change = () => { goals.update(); draw(); }, c = () => (C.v < 5 ? C.v - 5 : C.v - 4), after = () => c() > 0, showO = fig.choice('cb-o', () => o, (/** @type {string} */ v) => { o = v; change(); });
      function draw() {
        C.show(neg(c())); showO(); fig.clear(); frame(P, 142, 126); const R = 62, k = 130 * Math.abs(c()), t0 = Math.asinh(Math.sqrt(Math.max(0, (R * R) / 1 - k / 2)) / Math.sqrt(k)), J = { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.8 }, O = { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }, e = [Math.sqrt(k) * Math.cosh(t0), Math.sqrt(k) * Math.sinh(t0)], ends = /** @type {Pt[]} */ ([]); P.path(corners(-70, -70, 140, 140), { close: 1, fill: 'var(--inset)', stroke: paint('line'), 'stroke-width': 1 });
        for (const s of [-1, 1]) P.path(range(0, 24).map((i) => { const t = t0 * (i / 12 - 1), u = s * Math.sqrt(k) * Math.cosh(t), w = Math.sqrt(k) * Math.sinh(t); return /** @type {Pt} */ (after() ? [u, w] : [w, u]); }), J); const [p, q] = after() ? e : [e[1], e[0]]; ends.push([p, q], [-p, q], [-p, -q], [p, -q]);
        const arc = (/** @type {Pt} */ a, /** @type {Pt[]} */ m, /** @type {Pt} */ b) => P.path(range(0, 24).map((i) => { const t = i / 24, B = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3], Q = [a, m[0], m[1], b]; return /** @type {Pt} */ ([0, 1].map((d) => Q.reduce((x, z, j) => x + B[j] * z[d], 0))); }), O);
        if (o === 's') { arc(ends[0], [[142, 130], [142, -130]], ends[3]); arc(ends[1], [[-142, 130], [-142, -130]], ends[2]); } if (o === 't') { arc(ends[0], [[130, 128], [-130, 128]], ends[1]); arc(ends[3], [[130, -128], [-130, -128]], ends[2]); } const round = (/** @type {Pt[]} */ Z) => range(1, 4).reduce((L) => [L[0], ...range(0, L.length - 2).flatMap((i) => [0.25, 0.75].map((t) => /** @type {Pt} */ ([L[i][0] + t * (L[i + 1][0] - L[i][0]), L[i][1] + t * (L[i + 1][1] - L[i][1])]))), L[L.length - 1]], Z); if (o === 'x') { P.path(round([ends[0], [108, 108], [128, 40], [128, -116], [-60, -122], ends[2]]), O); P.path(round([ends[1], [-108, 108], [-128, 40], [-124, -92], [74, -96], ends[3]]), O); }
        const l = lines(fig, 312), n = circles(o, after()); l(48, `level ${neg(c())}: ${pts(n, 'circle')}`, bold('yellow')); l(84, `before: ${pts(circles(o, false), 'circle')}`); l(108, `after: ${pts(circles(o, true), 'circle')}`);
      }
      const start = () => { C.v = 2; o = 's'; };
      const goals = fig.goals({
        state: () => [c(), o.charCodeAt(0)],
        targets: [
          { goal: 'Find a level with two circles.', setup: start, check: () => (circles(o, after()) === 2 || 'this level is one circle.'), why: 'Join the ends at the sides and take a level above $0$, or join them above and below and take a level below $0$.' },
          { goal: 'Find a way to join the ends so that one circle becomes one circle again.', setup: start, check: () => ((circles(o, false) === 1 && circles(o, true) === 1) || 'the number of circles changes.'), why: 'The surface that is traced out contains a Möbius strip. So this can’t happen if the surface is oriented.' },
          { goal: 'Find a way to join the ends so that there are two circles before and after.', setup: start, impossible: true, check: () => `there ${circles(o, false) === 1 ? 'is one circle' : 'are two circles'} before and ${circles(o, true) === 1 ? 'one circle' : 'two circles'} after.`, why: 'Two circles before means that each yellow arc is closed by its own blue arc. After the surgery the new arcs connect the two circles.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does a field theory compute?
  theory: {
    height: 300, last: 250,
    desc: 'A closed surface with some holes, cut into pieces. Two numbers are written below each cut.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'cb-g', 2, () => change()), U = slider(fig, 'cb-s', 0, () => change()), V = slider(fig, 'cb-t', 1, () => change()); const change = () => { goals.update(); draw(); }, u = () => U.v + 1, v = () => V.v + 1, val = () => field(u(), v(), G.v).value, show = () => (G.v ? String(val()) : dec(val(), 3));
      function draw() {
        G.show(String(G.v)); U.show(String(u())); V.show(String(v())); fig.clear(); frame(P, 142, 126); const g = G.v, d = g ? Math.min(52, 208 / g) : 0, x0 = (-d * g) / 2, y = 44, W = { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }, top = /** @type {Pt[]} */ ([...range(0, 10).map((i) => /** @type {Pt} */ ([x0 - 24 * Math.cos((Math.PI * i) / 20), 24 * Math.sin((Math.PI * i) / 20)])), ...range(1, 12 * g).map((i) => /** @type {Pt} */ ([x0 + (d * i) / 12, 24 + 5 * (1 - Math.cos((Math.PI * i) / 6))])), ...range(1, 10).map((i) => /** @type {Pt} */ ([x0 + d * g + 24 * Math.sin((Math.PI * i) / 20), 24 * Math.cos((Math.PI * i) / 20)]))]); P.path([...top.map(([a, b]) => /** @type {Pt} */ ([a, y + b])), ...[...top].reverse().map(([a, b]) => /** @type {Pt} */ ([a, y - b]))], { ...W, close: 1 });
        for (const i of range(0, g - 1)) { const m = x0 + d * (i + 0.5); P.path(range(0, 23).map((k) => /** @type {Pt} */ ([m + 0.24 * d * Math.cos((Math.PI * k) / 12), y + 7 * Math.sin((Math.PI * k) / 12)])), { ...W, close: 1 }); } for (const i of range(0, g)) { const x = x0 + d * i, s = field(u(), v(), i).state; P.path([[x, y + 24], [x, y - 24]], { stroke: paint('orange'), 'stroke-width': 1.3, 'stroke-dasharray': '3 4' }); P.text([x, -28], String(s[0]), { ...SMALL, fill: paint('green') }, 0, 5); P.text([x, -56], String(s[1]), { ...SMALL, fill: paint('yellow') }, 0, 5); } P.text([0, -96], 'the numbers after each cut', { ...SMALL }, 0, 0);
        const l = lines(fig, 312); l(48, pts(g, 'hole'), BOLD); l(84, `last cut: ${u() ** g} and ${v() ** g}`); l(108, `divide by ${u()} and by ${v()}, add`); l(144, `value: ${show()}`, bold('blue'));
      }
      const start = () => { G.v = 2; U.v = 0; V.v = 1; };
      const goals = fig.goals({
        state: () => [G.v, u(), v()],
        targets: [
          { goal: 'Find a theory that gives the surface with two holes the value $5$.', setup: start, check: () => (G.v !== 2 ? 'take two holes.' : val() === 5 || `the value is $${val()}$.`), why: 'For two holes the value is $u+v$. So $1+4$ and $2+3$ work.' },
          { goal: 'Find a theory that gives the sphere the value $1$.', setup: start, check: () => (G.v ? 'take no holes.' : Math.abs(val() - 1) < 1e-9 || `the value is $${val().toFixed(3)}$.`), why: 'For the sphere the value is $\\frac1u+\\frac1v$, and $\\frac12+\\frac12=1$.' },
          { goal: 'Find a theory that gives the torus the value $3$.', setup: start, impossible: true, check: () => (G.v !== 1 ? 'take one hole.' : `the value is $${val()}$.`), why: 'For the torus both numbers are divided by the same factors again: $\\frac uu+\\frac vv=2$. This is the dimension of the space of the circle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
