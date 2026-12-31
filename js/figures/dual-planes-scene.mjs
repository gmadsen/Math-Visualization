// ABOUTME: The figures of the page on mirror symmetry: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/dual-planes.mjs for the live figures.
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

const PI = Math.PI, range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** @param {number} a @param {number} b @returns {number} */
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** The corners of the convex hull, counterclockwise. @param {Pt[]} Q @returns {Pt[]} */
export const hull = (Q) => { const S = [...Q].sort((p, q) => p[0] - q[0] || p[1] - q[1]), cr = (/** @type {Pt} */ o, /** @type {Pt} */ p, /** @type {Pt} */ q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]); const half = (/** @type {Pt[]} */ L) => { const h = /** @type {Pt[]} */ ([]); for (const p of L) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); }; return S.length < 3 ? S : [...half(S), ...half([...S].reverse())]; };
/** Is 0 strictly inside the polygon? @param {Pt[]} H */
export const inside = (H) => H.length > 2 && H.every((p, i) => { const q = H[(i + 1) % H.length]; return p[0] * q[1] - p[1] * q[0] > 0; });
/** The number of points with whole coordinates on the boundary. @param {Pt[]} H */
export const rim = (H) => H.reduce((s, p, i) => { const q = H[(i + 1) % H.length]; return s + gcd(q[0] - p[0], q[1] - p[1]); }, 0);
/** The corners of the dual polygon: all y with x·y ≥ −1 on the polygon. @param {Pt[]} H @returns {Pt[]} */
export const dual = (H) => H.map((p, i) => { const q = H[(i + 1) % H.length], D = p[0] * q[1] - p[1] * q[0]; return /** @type {Pt} */ ([(p[1] - q[1]) / D + 0, (q[0] - p[0]) / D + 0]); });
const whole = (/** @type {Pt[]} */ H) => H.every((p) => p.every((v) => Math.abs(v - Math.round(v)) < 1e-9));
/** The numbers of the quintic for the degrees 1 to 6. */
export const QUINTIC = ['2875', '609250', '317206375', '242467530000', '229305888887625', '248249742118022000'];
/** The coefficient of the series for the degree d: the sum of k³nₖ over the divisors k of d. @param {number} d */
export const coeff = (d) => range(1, d).filter((k) => d % k === 0).reduce((s, k) => s + BigInt(k ** 3) * BigInt(QUINTIC[k - 1]), 0n);
/** K(m), the complete elliptic integral, by the arithmetic-geometric mean. @param {number} m */
export const period = (m) => { let a = 1, b = Math.sqrt(1 - m); for (let i = 0; i < 40; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return PI / (2 * a); };
/** The number of points in which two closed lines of a torus cross. @param {Pt} p @param {Pt} q */
export const cross = (p, q) => p[0] * q[1] - p[1] * q[0];
/** The images of (1, 0) and (0, 1) under the shears of the word, the first letter first. @param {string} w @returns {[Pt, Pt]} */
export const shear = (w) => /** @type {[Pt, Pt]} */ ([[1, 0], [0, 1]].map((z) => [...w].reduce((v, c) => (c === 'A' ? [v[0] + v[1], v[1]] : [v[0], v[1] - v[0] + 0]), z)));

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

export const FIGURES = {
  // A polygon and its dual.
  polygon: {
    height: 300, last: 250,
    desc: 'Points with whole coordinates. The chosen points span a yellow polygon. If 0 lies inside, the dual polygon is drawn in blue.',
    draw(fig) {
      const U = 27, P = fig.plane(152, 140, 1, 142, 126, true); let Q = /** @type {Pt[]} */ ([[1, 0], [0, 1], [-1, 0], [0, -1]]); const change = () => { goals.update(); draw(); }, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * z[0], U * z[1]]), H = () => hull(Q), good = () => inside(H()), refl = () => good() && whole(dual(H())), a = () => rim(H()), b = () => rim(dual(H()).map((p) => /** @type {Pt} */ ([Math.round(p[0]), Math.round(p[1])])));
      function draw() {
        fig.clear(); frame(P, 142, 126); const h = H(), D = good() ? dual(h) : []; if (D.length) P.path(D.map(at), { close: 1, fill: wash('blue', 14), stroke: paint('blue'), 'stroke-width': 2, 'stroke-dasharray': whole(D) ? '' : '5 4' }); if (h.length > 1) P.path(h.map(at), { close: 1, fill: wash('yellow', 16), stroke: paint('yellow'), 'stroke-width': 2.4 });
        for (const x of range(-4, 4)) for (const y of range(-4, 4)) { const z = /** @type {Pt} */ ([x, y]), small = Math.abs(x) < 3 && Math.abs(y) < 3 && (x || y), on = Q.some((p) => p[0] === x && p[1] === y); P.dot(at(z), on ? 6 : small ? 3 : 1.6, paint(on ? 'yellow' : small ? 'ink' : 'mute')); if (small) P.tap(`p${x + 2}${y + 2}`, `the point (${x}, ${y})`, on, corners(U * x - 13, U * y - 13, 26, 26), () => { Q = on ? Q.filter((p) => p[0] !== x || p[1] !== y) : [...Q, z]; change(); }); } P.dot([0, 0], 4, paint('pink'));
        const l = lines(fig, 312); l(48, 'yellow: your polygon', bold('yellow')); if (!good()) { l(72, '0 is not inside', bold('pink')); return; } l(72, `points on its boundary: ${a()}`, bold('yellow')); l(108, 'blue: the dual polygon', bold('blue')); if (whole(D)) { l(132, `points on its boundary: ${b()}`, bold('blue')); l(168, `together: ${a() + b()}`, BOLD); } else { l(132, 'its corners are not', bold('pink')); l(156, 'all whole points', bold('pink')); } l(204, 'pink: the point 0', bold('pink'));
      }
      const start = () => { Q = [[1, 0], [0, 1], [-1, 0], [0, -1]]; };
      const goals = fig.goals({
        state: () => [...Q.map((p) => 10 * p[0] + p[1])],
        targets: [
          { goal: 'Find a polygon for which both polygons have whole corners and the dual one has $9$ points on its boundary.', setup: start, check: () => (!good() ? 'the point $0$ must lie inside.' : !refl() ? 'the dual polygon has a corner that is not whole.' : b() === 9 || `it has $${b()}$ points.`), hint: 'The smaller the yellow polygon, the larger the blue one. Use only three points.', why: 'The triangle with the corners $(1,0)$, $(0,1)$ and $(-1,-1)$ has only its corners on the boundary. Its dual is a large triangle with $9$ points.' },
          { goal: 'Find a polygon with whole corners whose dual has a corner that is not whole.', setup: start, check: () => (!good() ? 'the point $0$ must lie inside.' : !refl() || 'all corners of the dual polygon are whole.'), hint: 'Take a large polygon, for example one with $(2,1)$ and $(-1,2)$ as corners.', why: 'A corner of the dual is not whole if the line through a side of the polygon is too far away from $0$. In the plane this happens exactly if there are other whole points inside besides $0$.' },
          { goal: 'Both polygons have whole corners. Find a case in which the two numbers do not add up to $12$.', setup: start, impossible: true, check: () => (!good() ? 'the point $0$ must lie inside.' : !refl() ? 'the dual polygon has a corner that is not whole.' : 'the sum is $12$.'), why: 'There are only $16$ such polygons, up to a change of coordinates, and for each of them the sum is $12$. There is also a proof without this list.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Remove what comes from smaller degrees.
  peel: {
    height: 300, last: 250,
    desc: 'A list of the divisors of the degree d with the numbers that the curves of these degrees contribute. The ones that are removed are pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'mi-d', 1, () => { off = []; change(); }); let off = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, d = () => D.v, K = () => range(1, d() - 1).filter((k) => d() % k === 0), c3 = () => BigInt(d() ** 3), left = () => off.reduce((s, k) => s - BigInt(k ** 3) * BigInt(QUINTIC[k - 1]), coeff(d())), ok = () => left() % c3() === 0n, big = (/** @type {bigint} */ v) => String(v).replace(/\B(?=(\d{3})+$)/g, ' ');
      function draw() {
        D.show(String(d())); fig.clear(); frame(P, 142, 126); const k = K(); P.text([0, 100], `curves of degree ${d()}`, NUM, 0, 5); P.path(corners(-126, 54, 252, 32), { close: 1, fill: wash('yellow', 26), stroke: paint('yellow'), 'stroke-width': 1.6 }); P.text([0, 70], `${d() ** 3} · (number of degree ${d()})`, NUM, 0, 5);
        k.forEach((j, i) => { const gone = off.includes(j), y = 10 - 44 * i; P.path(corners(-126, y - 16, 252, 32), { close: 1, fill: wash(gone ? 'pink' : 'blue', gone ? 10 : 26), stroke: paint(gone ? 'pink' : 'blue'), 'stroke-width': 1.6, 'stroke-dasharray': gone ? '5 4' : '' }); P.tap(`k${j}`, `degree ${j}: ${gone ? 'removed' : 'counted'}`, gone, corners(-126, y - 16, 252, 32), () => { off = gone ? off.filter((v) => v !== j) : [...off, j]; change(); }); P.text([0, y], `${gone ? 'removed: ' : ''}${j ** 3} · ${big(BigInt(QUINTIC[j - 1]))}`, { ...NUM, fill: gone ? paint('mute') : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); }); if (!k.length) P.text([0, 10], 'no smaller degrees', { ...NUM, ...mid('mute') }, 0, 5);
        const l = lines(fig, 312); l(48, `coefficient of q^{${d()}}:`, BOLD); l(72, big(coeff(d())), bold('blue')); l(108, 'what is left:'); l(132, big(left()), bold('yellow')); l(168, `divided by ${d()}^{3} = ${d() ** 3}:`); const all = off.length === k.length; l(192, ok() ? big(left() / c3()) : 'not a whole number', bold(!ok() ? 'pink' : all ? 'green' : 'mute')); if (ok() && !all) l(216, 'smaller degrees still count');
      }
      const start = (/** @type {number} */ v) => () => { D.v = v; off = []; };
      const goals = fig.goals({
        state: () => [D.v, ...off],
        targets: [
          { goal: 'Take the degree $2$. Find the number of conics.', setup: start(1), check: () => (d() !== 2 ? 'take $d=2$.' : off.length === 1 || 'the lines are still counted.'), hint: 'Remove what the lines contribute.', why: 'The result is $609250$. It agrees with the number that Katz had found with the methods of algebraic geometry in 1986.' },
          { goal: 'Take the degree $4$. Remove as much as is necessary to get the number of curves.', setup: start(1), check: () => (d() !== 4 ? 'take $d=4$.' : off.length === 2 || 'smaller degrees are still counted.'), hint: 'Which degrees divide $4$?', why: '$242467530000$ is the number for the degree $4$. The series contains lines that are covered four times and conics that are covered twice.' },
          { goal: 'Take the degree $3$. Get a whole number without removing the lines.', setup: start(1), impossible: true, check: () => (d() !== 3 ? 'take $d=3$.' : off.length ? 'the lines are removed.' : 'this is not a whole number.'), why: '$27\\cdot n_3+2875$ is divisible by $27$ only if $2875$ is. But $2875=27\\cdot106+13$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two periods of an elliptic curve.
  ratio: {
    height: 300, last: 250,
    desc: 'The graph of the two periods K(λ) in blue and K(1 − λ) in green for λ between 0 and 1. Yellow marks the chosen λ.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), L = slider(fig, 'mi-l', 12, () => change()); const change = () => { goals.update(); draw(); }, x = () => L.v / 40, r = () => period(1 - x()) / period(x()), q = () => Math.exp(-PI * r());
      function draw() {
        L.show(dec(x(), 3)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ v) => -122 + 244 * v, Y = (/** @type {number} */ v) => -96 + 52 * v; P.path([[-134, -96], [134, -96]], { stroke: paint('mute') }); for (const [v, s] of /** @type {[number, string][]} */ ([[0, '0'], [0.5, '1/2'], [1, '1']])) P.text([X(v), -112], s, SMALL, 0, 4); P.path([[X(x()), -96], [X(x()), 116]], { stroke: paint('yellow'), 'stroke-dasharray': '4 3', 'stroke-width': 1.5 });
        for (const [c, f] of /** @type {[string, (v: number) => number][]} */ ([['blue', period], ['green', (v) => period(1 - v)]])) { P.path(range(1, 249).map((i) => /** @type {Pt} */ ([X(i / 250), Y(f(i / 250))])).filter((z) => z[1] < 120), { stroke: paint(c), 'stroke-width': 2.4 }); P.dot([X(x()), Y(f(x()))], 5, paint(c), WHITE); }
        const l = lines(fig, 312); l(48, `λ = ${dec(x(), 3)}`, bold('yellow')); l(84, `K(λ) = ${dec(period(x()), 4)}`, bold('blue')); l(108, `K(1 − λ) = ${dec(period(1 - x()), 4)}`, bold('green')); l(144, `quotient t = ${dec(r(), 4)}`, BOLD); l(180, `q = e^{−πt} = ${q().toFixed(6)}`, bold('yellow')); l(204, `λ/16 = ${(x() / 16).toFixed(6)}`);
      }
      const start = () => { L.v = 12; };
      const goals = fig.goals({
        state: () => [L.v],
        targets: [
          { goal: 'Find the $\\lambda$ for which both periods are equal.', setup: start, check: () => (Math.abs(r() - 1) < 1e-9 || (r() > 1 ? 'the green period is larger.' : 'the blue period is larger.')), hint: 'The figure is symmetric.', why: 'For $\\lambda=\\frac12$ the quotient is $t=1$. This elliptic curve belongs to the square lattice.' },
          { goal: 'Find a $\\lambda$ for which $q$ and $\\frac\\lambda{16}$ differ by less than $0.0001$.', setup: start, check: () => (Math.abs(q() - x() / 16) < 1e-4 || 'the difference is larger.'), hint: 'Go near the point where the curve is no longer smooth.', why: 'For small $\\lambda$ we have $q=\\frac\\lambda{16}+8\\bigl(\\frac\\lambda{16}\\bigr)^2+84\\bigl(\\frac\\lambda{16}\\bigr)^3+\\cdots$. All these coefficients are whole numbers. The quintic has a similar series.' },
          { goal: 'Find a $\\lambda$ between $0$ and $1$ for which $q\\gt1$.', setup: start, impossible: true, check: () => `here $q$ is $${q().toFixed(4)}$.`, why: 'Both periods are positive, so $t\\gt0$ and $q=e^{-\\pi t}\\lt1$. This is important, because $q$ is the variable of a power series that counts curves.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Turn one circle around.
  flip: {
    height: 300, last: 250,
    desc: 'Two rectangles. The left one, in yellow, has the sides a and b. The right one, in blue, has the sides a and 1/b.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'mi-a', 2, () => change()), B = slider(fig, 'mi-b', 3, () => change()), LIST = [1 / 2, 2 / 3, 1, 3 / 2, 2], NAME = ['1/2', '2/3', '1', '3/2', '2'], INV = ['2', '3/2', '1', '2/3', '1/2']; const change = () => { goals.update(); draw(); }, a = () => LIST[A.v], b = () => LIST[B.v];
      function draw() {
        A.show(NAME[A.v]); B.show(NAME[B.v]); fig.clear(); frame(P, 142, 126); const U = 50; for (const [x, h, c, n] of /** @type {[number, number, string, string][]} */ ([[-68, b(), 'yellow', NAME[B.v]], [70, 1 / b(), 'blue', INV[B.v]]])) { const w = U * a(), t = U * h; P.path(corners(x - w / 2, -t / 2, w, t), { close: 1, fill: wash(c, 20), stroke: paint(c), 'stroke-width': 2.4 }); P.text([x, -t / 2], NAME[A.v], { ...NUM, ...mid(c) }, 0, 18); P.text([x, 0], n, { ...NUM, ...mid('ink') }, 0, 5); } P.text([-68, 108], 'torus', { ...NUM, ...mid('yellow') }, 0, 5); P.text([70, 108], 'its mirror', { ...NUM, ...mid('blue') }, 0, 5);
        const l = lines(fig, 312), s = (/** @type {number} */ v) => dec(v, 3); l(48, 'the torus:', bold('yellow')); l(72, `area a · b = ${s(a() * b())}`); l(96, `shape b/a = ${s(b() / a())}`); l(132, 'its mirror:', bold('blue')); l(156, `area a/b = ${s(a() / b())}`); l(180, `shape 1/(ab) = ${s(1 / (a() * b()))}`); l(216, 'numbers: the sides');
      }
      const start = (/** @type {number} */ u, /** @type {number} */ v) => () => { A.v = u; B.v = v; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Make the mirror a square, but not the torus itself.', setup: start(2, 4), check: () => (Math.abs(a() * b() - 1) > 1e-9 ? 'the mirror is not a square.' : Math.abs(a() - b()) > 1e-9 || 'the torus is a square too.'), hint: 'The mirror has the sides $a$ and $\\frac1b$.', why: 'The mirror is a square exactly if the torus has the area $1$. Its shape does not matter. So the shape of the mirror comes from the area of the torus.' },
          { goal: 'Change the shape of the torus, but keep its area $1$, until the mirror has the area $4$.', setup: start(2, 2), check: () => (Math.abs(a() * b() - 1) > 1e-9 ? 'the torus does not have the area $1$.' : Math.abs(a() / b() - 4) < 1e-9 || `the mirror has the area $${dec(a() / b(), 3)}$.`), hint: 'The area of the mirror is $\\frac ab$.', why: 'With $a=2$ and $b=\\frac12$ the torus is long and flat. Its mirror is a square with the area $4$. The shape of the torus became the area of the mirror.' },
          { goal: 'Find a torus with the area $1$ whose mirror is not a square.', setup: start(2, 4), impossible: true, check: () => (Math.abs(a() * b() - 1) > 1e-9 ? 'the area is not $1$.' : 'the mirror is a square.'), why: 'The mirror has the sides $a$ and $\\frac1b$. If $ab=1$, then these are equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two closed lines on a torus.
  crossing: {
    height: 300, last: 250,
    desc: 'A square whose opposite sides are glued, with two closed lines. The yellow line has the direction (r, d), the blue one the direction (r′, d′). Green points mark where they cross.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), LIST = /** @type {Pt[]} */ ([[0, 1], [1, -2], [1, -1], [1, 0], [1, 1], [1, 2], [2, 1], [2, 3], [3, 1]]), A = slider(fig, 'mi-e', 0, () => change()), B = slider(fig, 'mi-f', 4, () => change()); const change = () => { goals.update(); draw(); }, a = () => LIST[A.v], b = () => LIST[B.v], n = () => cross(a(), b()), show = (/** @type {Pt} */ p) => `(${p[0]}, ${neg(p[1])})`;
      function draw() {
        A.show(show(a())); B.show(show(b())); fig.clear(); frame(P, 142, 126); const S = 216, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([S * (z[0] - 0.5), S * (z[1] - 0.5)]), fr = (/** @type {number} */ v) => v - Math.floor(v + 1e-12); P.path(corners(-S / 2, -S / 2, S, S), { close: 1, fill: wash('violet', 7), stroke: paint('mute') });
        for (const [v, c, o] of /** @type {[Pt, string, Pt][]} */ ([[a(), 'yellow', [0.13, 0.21]], [b(), 'blue', [0, 0.07]]])) { const T = [0, 1]; for (const j of [0, 1]) if (v[j]) for (let m = -4; m < 5; m++) { const t = (m - o[j]) / v[j]; if (t > 1e-9 && t < 1 - 1e-9) T.push(t); } T.sort((p, q) => p - q); T.slice(1).forEach((t, i) => { const s = T[i], mx = o[0] + (v[0] * (s + t)) / 2, my = o[1] + (v[1] * (s + t)) / 2, fx = Math.floor(mx), fy = Math.floor(my); P.path([at([o[0] + v[0] * s - fx, o[1] + v[1] * s - fy]), at([o[0] + v[0] * t - fx, o[1] + v[1] * t - fy])], { stroke: paint(c), 'stroke-width': 2.4 }); }); }
        const D = n(), dx = -0.13, dy = -0.14; if (D) { const m = Math.abs(D), seen = new Set(); for (const i of range(-6, 6)) for (const j of range(-6, 6)) { const x = dx + i, y = dy + j, s = (x * b()[1] - y * b()[0]) / D; if (s < -1e-9 || s > 1 - 1e-9) continue; const z = /** @type {Pt} */ ([fr(0.13 + a()[0] * s), fr(0.21 + a()[1] * s)]), k = z.map((v) => v.toFixed(5)).join(); if (seen.has(k) || seen.size >= m) continue; seen.add(k); P.dot(at(z), 6, paint('green'), WHITE); } }
        const l = lines(fig, 312); l(48, `yellow: (r, d) = ${show(a())}`, bold('yellow')); l(72, `blue: (r′, d′) = ${show(b())}`, bold('blue')); l(108, `crossings: ${Math.abs(D)}`, bold('green')); l(144, `r · d′ − d · r′ = ${neg(D)}`, BOLD); l(180, 'on the other side:'); l(204, D > 0 ? `${D} ${D === 1 ? 'map' : 'maps'} yellow → blue` : D < 0 ? `${-D} ${D === -1 ? 'map' : 'maps'} blue → yellow` : 'the same slope', bold('ink'));
      }
      const start = (/** @type {number} */ u, /** @type {number} */ v) => () => { A.v = u; B.v = v; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find two lines that cross in exactly $3$ points.', setup: start(0, 4), check: () => (Math.abs(n()) === 3 || `there ${Math.abs(n()) === 1 ? 'is' : 'are'} $${Math.abs(n())}$.`), hint: 'Compute $rd\'-dr\'$ for some pairs.', why: 'The number of points is $|rd\'-dr\'|$. On the other side it is the dimension of a space of maps between two bundles, or between a bundle and the sheaf of a point. At first sight the two numbers have nothing to do with each other.' },
          { goal: 'Take the vertical line $(0,1)$ as the yellow one, and a blue line that crosses it exactly twice.', setup: start(3, 4), check: () => (a()[0] !== 0 ? 'take the vertical line.' : Math.abs(n()) === 2 || `there ${Math.abs(n()) === 1 ? 'is' : 'are'} $${Math.abs(n())}$.`), hint: 'The blue line must go around twice in the horizontal direction.', why: 'The vertical line belongs to a point $x$ of the elliptic curve. A vector bundle of the rank $r$ has a space of the dimension $r$ over this point, so there are $r$ crossings.' },
          { goal: 'Take the vertical line $(0,1)$ and a line $(1,d)$ that crosses it more than once.', setup: start(3, 4), impossible: true, check: () => (a()[0] && b()[0] ? 'take the vertical line.' : a()[0] !== 1 && b()[0] !== 1 ? 'take a line $(1,d)$.' : 'they cross once.'), why: 'The line $(1,d)$ goes around only once in the horizontal direction. It belongs to a line bundle, and a line bundle has a space of the dimension $1$ over each point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Count parameters and conditions.
  balance: {
    height: 300, last: 250,
    desc: 'Two rows of small boxes. The yellow row counts the parameters of a map of degree d, the blue row the conditions that it lies in a hypersurface of degree e.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), E = slider(fig, 'mi-h', 2, () => change()), D = slider(fig, 'mi-c', 0, () => change()); let n = '4'; const change = () => { goals.update(); draw(); }, show = fig.choice('mi-n', () => n, (/** @type {string} */ v) => { n = v; change(); }), e = () => E.v + 1, d = () => D.v + 1, par = () => (+n + 1) * (d() + 1) - 4, con = () => e() * d() + 1;
      function draw() {
        show(); E.show(String(e())); D.show(String(d())); fig.clear(); frame(P, 142, 126); for (const [y, k, c, s] of /** @type {[number, number, string, string][]} */ ([[34, par(), 'yellow', 'parameters'], [-66, con(), 'blue', 'conditions']])) { P.text([0, y + 34], `${s}: ${k}`, { ...NUM, ...mid(c) }, 0, 5); for (const i of range(0, k - 1)) P.path(corners(-130 + 9 * i, y - 14, 7.5, 28), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1 }); }
        const l = lines(fig, 312), x = par() - con(); l(48, `P^{${n}}, equation of degree ${e()}`, BOLD); l(72, `curves of degree ${d()}`); l(108, `${+n + 1} · ${d() + 1} − 4 = ${par()}`, bold('yellow')); l(132, `${e()} · ${d()} + 1 = ${con()}`, bold('blue')); l(168, `difference: ${neg(x)}`, bold(x ? 'pink' : 'green')); l(192, x > 0 ? 'we expect whole families' : x < 0 ? 'we expect no curves' : 'we expect finitely many');
      }
      const start = () => { E.v = 2; D.v = 0; n = '4'; };
      const goals = fig.goals({
        state: () => [+n, E.v, D.v],
        targets: [
          { goal: 'Take the space $\\mathbb P^4$. Find a degree $e$ for which we expect finitely many curves.', setup: start, check: () => (n !== '4' ? 'take $\\mathbb P^4$.' : par() === con() || (par() > con() ? 'there are more parameters than conditions.' : 'there are more conditions than parameters.')), hint: 'Compare $5d+1$ with $ed+1$.', why: 'The degree must be $e=5$, and then the balance holds for each $d$. A quintic in $\\mathbb P^4$ is a Calabi–Yau manifold. This is why it has a number for each degree.' },
          { goal: 'Take the space $\\mathbb P^3$. Find a degree $e$ and a degree $d$ for which we expect finitely many curves.', setup: start, check: () => (n !== '3' ? 'take $\\mathbb P^3$.' : par() === con() || (par() > con() ? 'there are more parameters than conditions.' : 'there are more conditions than parameters.')), hint: 'We need $4d=ed+1$.', why: 'These are the lines on a cubic surface. There are $27$ of them. In $\\mathbb P^3$ this is the only case.' },
          { goal: 'Take the quintic, so $e=5$ in $\\mathbb P^4$. Find a degree $d$ for which we expect no curves.', setup: start, impossible: true, check: () => (n !== '4' ? 'take $\\mathbb P^4$.' : e() !== 5 ? 'take $e=5$.' : 'we expect finitely many curves.'), why: 'There are $5(d+1)-4=5d+1$ parameters and $5d+1$ conditions. These numbers are equal for each $d$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Go around singular fibres.
  shears: {
    height: 300, last: 250,
    desc: 'A lattice with two arrows. At the start the yellow arrow is (1, 0) and the blue arrow is (0, 1). Each step applies one of two shears to both arrows.',
    draw(fig) {
      const U = 24, P = fig.plane(152, 140, 1, 142, 126, true); let w = '', full = false, none = false; const change = () => { goals.update(); draw(); }, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([U * z[0], 14 + U * z[1]]), V = () => shear(w), key = () => V().join(), big = (/** @type {string} */ t) => { const [p, q] = shear(t); return [p, q].some((z) => z.some((v) => Math.abs(v) > 3)) || Math.abs(p[0] + q[0]) > 5 || Math.abs(p[1] + q[1]) > 4; };
      const press = (/** @type {string} */ c) => { full = w.length > 11 || big(w + c); if (!full) w += c; change(); };
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const x of range(-5, 5)) for (const y of range(-3, 4)) P.dot(at([x, y]), 1.8, paint('mute')); const [p, q] = V(); P.path([at([0, 0]), at(p), at([p[0] + q[0], p[1] + q[1]]), at(q)], { close: 1, fill: wash('violet', 14), stroke: 'none' }); go(P, at([0, 0]), at(p), 0, 'yellow', 2.6); go(P, at([0, 0]), at(q), 0, 'blue', 2.6);
        for (const [x, t, f] of /** @type {[number, string, () => void][]} */ ([[-92, 'A', () => press('A')], [0, 'B', () => press('B')], [92, 'undo', () => { full = false; none = !w; w = w.slice(0, -1); change(); }]])) { const c = corners(x - 40, -118, 80, 28); P.path(c, { close: 1, fill: 'var(--inset)', stroke: paint('line'), 'stroke-width': 1.5 }); P.text([x, -104], t, { ...NUM, 'pointer-events': 'none' }, 0, 5); P.tap(`s${t}`, t === 'undo' ? 'undo the last step' : `apply the shear ${t}`, false, c, f); }
        const l = lines(fig, 312), s = (/** @type {Pt} */ z) => `(${neg(z[0])}, ${neg(z[1])})`; l(48, `steps: ${w.length}`, BOLD); l(72, w || 'none yet'); l(108, `yellow: ${s(p)}`, bold('yellow')); l(132, `blue: ${s(q)}`, bold('blue')); l(168, 'A: (x, y) → (x + y, y)'); l(192, 'B: (x, y) → (x, y − x)'); if (none) l(228, 'there is no step to undo', bold('pink')); none = false; if (full) l(228, w.length > 11 ? 'at most 12 steps: undo' : 'too long for the figure: undo', bold('pink'));
      }
      const start = () => { w = ''; full = false; };
      const goals = fig.goals({
        state: () => [...w].map((c) => (c === 'A' ? 1 : 2)),
        targets: [
          { goal: 'Turn both arrows into the opposite directions.', setup: start, check: () => (key() === '-1,0,0,-1' || 'the arrows are not $(-1,0)$ and $(0,-1)$.'), hint: 'Use $A$ and $B$ in turn.', why: 'After $6$ steps each arrow points backwards. The product of these six shears is the matrix $-1$.' },
          { goal: 'Take at least one step and bring both arrows back to the start.', setup: start, check: () => (!w ? 'take a step.' : key() === '1,0,0,1' || 'the arrows are not $(1,0)$ and $(0,1)$.'), hint: 'What happens if you repeat the solution of goal 1?', why: 'After $12$ steps all is as before. So $12$ singular fibres can stand together on a sphere, and nothing remains outside.' },
          { goal: 'Take at least one step, but fewer than $12$, and bring both arrows back.', setup: start, impossible: true, check: () => (!w ? 'take a step.' : w.length > 11 ? 'you have taken $12$ steps.' : key() === '1,0,0,1' || 'the arrows are not at the start.'), why: 'There is a map from these matrices to the whole numbers modulo $12$ that turns products into sums and sends both $A$ and $B$ to $1$. So a product that is the identity has $12$, $24$, $36$, … factors.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
