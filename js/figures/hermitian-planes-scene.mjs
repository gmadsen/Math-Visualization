// ABOUTME: The figures of the page on Kähler geometry: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/hermitian-planes.mjs for the live figures.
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
/** A matrix with the square −1, by its first row (a, −b). @param {number} a @param {number} b @returns {[[number, number], [number, number]]} */
export const turner = (a, b) => [[a, -b], [(1 + a * a) / b, -a]];
/** The flow of ω = f dx₁∧dy₁ + g dx₂∧dy₂ through the surfaces of two boxes: the unit box for x₁, y₁, x₂ and the one for x₂, y₂, x₁. A coefficient is 1, 1 + x₁² or 1 + x₂². */
const mass = (/** @type {string} */ k, /** @type {string} */ own, /** @type {number} */ end) => (k === '0' ? 1 : k === own ? 4 / 3 : 1 + end * end);
export const flow = (/** @type {string} */ f, /** @type {string} */ g) => ({ first: [mass(f, '1', 0), mass(f, '1', 1)], second: [mass(g, '2', 0), mass(g, '2', 1)] });
/** The even Betti numbers of a manifold of complex dimension 4 with 1, c and d new classes in the degrees 0, 2 and 4. @param {number} c @param {number} d */
export const betti = (c, d) => [1, 1 + c, 1 + c + d, 1 + c, 1];
/** The function with φ″ = m(1 + A cos x) − 1 on a period, with equal ends, continued with this period, and the jump of its slope at the seam. @param {number} m @param {number} A */
export const potential = (m, A) => { const T = 2 * Math.PI; return { at: (/** @type {number} */ x) => { const u = ((x % T) + T) % T; return ((m - 1) * u * (u - T)) / 2 + m * A * (1 - Math.cos(u)); }, jump: -(m - 1) * T }; };
/** The polygons of five surfaces: the projective plane, a product of two lines, and the plane with one, two and three points blown up. */
export const SURFACES = /** @type {Record<string, [number, number][]>} */ ({ p: [[-1, -1], [2, -1], [-1, 2]], q: [[-1, -1], [1, -1], [1, 1], [-1, 1]], a: [[0, -1], [2, -1], [-1, 2], [-1, 0]], b: [[0, -1], [1, -1], [1, 0], [-1, 2], [-1, 0]], c: [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]] });
export const center = (/** @type {[number, number][]} */ V) => { let A = 0, x = 0, y = 0; V.forEach((p, i) => { const q = V[(i + 1) % V.length], c = p[0] * q[1] - p[1] * q[0]; A += c / 2; x += ((p[0] + q[0]) * c) / 6; y += ((p[1] + q[1]) * c) / 6; }); return [x / A, y / A]; };
/** The mean of the height in the direction with the angle t over the polygon. @param {string} k @param {number} t */
export const mean = (k, t) => { const [x, y] = center(SURFACES[k]); return x * Math.cos(t) + y * Math.sin(t); };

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
  // What can a multiplication by i look like?
  quarter: {
    height: 300, last: 250,
    desc: 'A circle, an ellipse and two arrows.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'kg-a', 5, () => change()), T = slider(fig, 'kg-b', 15, () => change()); const change = () => { goals.update(); draw(); }; const J = () => turner(S.v / 10, T.v / 10), w = () => [J()[0][0], J()[1][0]];
      function draw() {
        S.show(dec(S.v / 10, 1)); T.show(dec(T.v / 10, 1)); fig.clear(); frame(P, 142, 126); const u = 17.5, [x, y] = w(), at = (/** @type {number} */ t) => /** @type {Pt} */ ([u * (Math.cos(t) + Math.sin(t) * x), u * Math.sin(t) * y]); axes(P, 138, 122); ring(P, [0, 0], u, { fill: 'none', stroke: paint('mute'), 'stroke-dasharray': '4 4' }); P.path(range(0, 120).map((i) => at((Math.PI * i) / 60)), { fill: 'none', stroke: paint('green'), 'stroke-width': 2 }); go(P, [0, 0], [u, 0], 0, 'blue', 3.4); go(P, [0, 0], [u * x, u * y], 0, 'yellow', 3.4);
        const l = lines(fig, 312), M = J(); l(48, `first row of J: ${dec(M[0][0], 2)}, ${dec(M[0][1], 2)}`, START); l(70, `second row: ${dec(M[1][0], 2)}, ${dec(M[1][1], 2)}`, START); l(104, `v = (1, 0)`, bold('blue')); l(126, `Jv = (${dec(x, 2)}, ${dec(y, 2)})`, bold('yellow'));
      }
      const start = () => { S.v = 5; T.v = 15; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Make $J$ the turn by a right angle.', setup: start, check: () => (S.v === 0 && T.v === 10 || 'the green curve is not the circle.'), why: '$a=0$ and $b=1$. This is the multiplication by $i$ on $\\mathbb C$.' },
          { goal: 'Let $Jv$ be $(1,2)$.', setup: start, check: () => (Math.hypot(w()[0] - 1, w()[1] - 2) < 1e-9 || `it is $(${dec(w()[0], 2)},${dec(w()[1], 2)})$.`), why: '$a=1$ and $b=1$. Here $J$ changes lengths, but still $J(Jv)=-v$.' },
          { goal: 'Let $Jv$ lie on the line through $v$.', setup: start, impossible: true, check: () => (Math.abs(w()[1]) < 1e-9 || 'it does not lie on this line.'), why: 'If $Jv=cv$ with a real number $c$, then $-v=J(Jv)=c^2v$. But $c^2$ is never $-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does anything flow out of a box?
  flow: {
    height: 300, last: 250,
    desc: 'Two boxes with numbers at the bottom and at the top.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let f = '0', g = '1'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('kg-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), seen2 = fig.choice('kg-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), R = () => flow(f, g), out = () => { const r = R(); return [r.first[1] - r.first[0], r.second[1] - r.second[0]]; }, bad = () => out().filter((t) => Math.abs(t) > 1e-9).length;
      function draw() {
        seen1(); seen2(); fig.clear(); frame(P, 142, 126); const r = R(), o = out(); [r.first, r.second].forEach((v, i) => { const x = i ? 12 : -126, E = (/** @type {number} */ y) => /** @type {Pt[]} */ ([[x, y], [x + 78, y], [x + 110, y + 30], [x + 32, y + 30]]), c = Math.abs(o[i]) > 1e-9 ? 'pink' : 'green', low = E(-66), high = E(44); low.forEach((p, j) => P.path([p, high[j]], { stroke: paint('mute'), ...(j === 3 ? { 'stroke-dasharray': '4 4' } : {}) })); P.path(low, { close: 1, fill: wash('blue', 30), stroke: paint('blue') }); P.path(high, { close: 1, fill: wash(c, 30), stroke: paint(c) }); P.text([x + 55, -51], dec(v[0], 2), NUM, 0, 5); P.text([x + 55, 59], dec(v[1], 2), NUM, 0, 5); P.text([x + 50, -94], i ? 'bottom: x₁ = 0' : 'bottom: x₂ = 0', { ...SMALL, 'font-size': 13 }, 0, 4); P.text([x + 50, 100], i ? 'top: x₁ = 1' : 'top: x₂ = 1', { ...SMALL, 'font-size': 13 }, 0, 4); });
        const l = lines(fig, 312); l(48, `left box: ${dec(o[0], 2)}`, bold(o[0] ? 'pink' : 'green')); l(70, `right box: ${dec(o[1], 2)}`, bold(Math.abs(o[1]) > 1e-9 ? 'pink' : 'green')); l(104, bad() ? 'ω is not closed' : 'ω is closed', BOLD);
      }
      const start = () => { f = '0'; g = '1'; };
      const goals = fig.goals({
        state: () => [+f, +g],
        targets: [
          { goal: 'Make $\\omega$ closed, with $f$ and $h$ both not constant.', setup: start, check: () => (f === '0' || g === '0' ? 'a function is constant.' : bad() === 0 || 'something flows out.'), why: '$f=1+x_1^2$ and $h=1+x_2^2$. Each coefficient may change only in its own plane.' },
          { goal: 'Let something flow out of both boxes.', setup: start, check: () => (bad() === 2 || `it flows out of ${bad() ? 'one box' : 'no box'}.`), why: '$f=1+x_2^2$ and $h=1+x_1^2$. This is a good metric with lengths and angles, but it is not a Kähler metric.' },
          { goal: 'Take $f=1+x_2^2$, and make $\\omega$ closed.', setup: start, impossible: true, check: () => (f !== '2' ? 'take another $f$.' : bad() === 0 || 'something flows out.'), why: 'The area at the top of the left box is larger than at the bottom, and $h$ plays no role for this box. So $\\partial f/\\partial x_2$ must be $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which shapes are possible?
  diamond: {
    height: 300, last: 250,
    desc: 'Nine numbers in the shape of a diamond.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'kg-q', 0, () => change()), B = slider(fig, 'kg-p', 0, () => change()), C = slider(fig, 'kg-h', 1, () => change()); const change = () => { goals.update(); draw(); }; const b1 = () => 2 * A.v, b2 = () => 2 * B.v + C.v;
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); C.show(String(C.v)); fig.clear(); frame(P, 142, 126); const rows = [[1], [A.v, A.v], [B.v, C.v, B.v], [A.v, A.v], [1]], col = ['ink', 'yellow', 'blue', 'yellow', 'ink']; rows.forEach((r, i) => r.forEach((n, j) => { const z = /** @type {Pt} */ ([-36 + 64 * (j - (r.length - 1) / 2), 92 - 46 * i]); ring(P, z, 19, { fill: i === 0 || i === 4 ? 'none' : wash(/** @type {'blue'} */ (col[i]), 26), stroke: i === 0 || i === 4 ? paint('mute') : paint(/** @type {'blue'} */ (col[i])), 'stroke-width': 1.6 }); P.text(z, String(n), { ...NUM, 'font-size': 18 }, 0, 6); })); [1, b1(), b2(), b1(), 1].forEach((n, i) => P.text([112, 92 - 46 * i], `= ${n}`, { ...NUM, 'font-size': 17 }, 0, 6));
        const l = lines(fig, 312); l(48, `b₁ = ${b1()}`, bold('yellow')); l(70, `b₂ = ${b2()}`, bold('blue')); l(104, `Euler number: ${neg(2 - 2 * b1() + b2())}`, START);
      }
      const start = () => { A.v = 0; B.v = 0; C.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Get $b_1=4$ and $b_2=6$, with $h^{2,0}=1$.', setup: start, check: () => (B.v !== 1 ? 'choose $c=1$.' : b1() === 4 && b2() === 6 || `here $b_1=${b1()}$ and $b_2=${b2()}$.`), why: '$a=2$, $c=1$, $h=4$. These are the numbers of a torus $\\mathbb C^2/\\Lambda$.' },
          { goal: 'Get the Euler number $24$, with $b_1=0$ and $h^{2,0}=1$.', setup: start, check: () => (B.v !== 1 ? 'choose $c=1$.' : b1() !== 0 ? 'choose $a=0$.' : b2() === 22 || `the Euler number is $${2 + b2()}$.`), why: '$h=20$. These are the numbers of a K3 surface, for example $x^4+y^4+z^4+w^4=0$ in $\\mathbb P^3$.' },
          { goal: 'Get $b_1=3$.', setup: start, impossible: true, check: () => (b1() === 3 || `here $b_1=${b1()}$.`), why: 'Conjugation exchanges $H^{1,0}$ and $H^{0,1}$. So $b_1$ is even for each compact Kähler manifold.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How do the Betti numbers grow?
  strings: {
    height: 300, last: 250,
    desc: 'Rows of points, joined by arrows.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'kg-c', 0, () => change()), B = slider(fig, 'kg-d', 0, () => change()); const change = () => { goals.update(); draw(); }; const b = () => betti(A.v, B.v);
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ i) => -108 + 54 * i, rows = [0, ...Array(A.v).fill(1), ...Array(B.v).fill(2)], n = b(); rows.forEach((s, r) => { const y = 92 - 27 * r; for (const i of range(s, 3 - s)) go(P, [X(i), y], [X(i + 1), y], 8, 'mute', 1.8); for (const i of range(s, 4 - s)) P.dot([X(i), y], 7, paint(i === s ? 'yellow' : 'blue')); }); P.path([[-134, -88], [134, -88]], { stroke: paint('line') }); n.forEach((v, i) => P.text([X(i), -102], String(v), { ...NUM, 'font-size': 17 }, 0, 6));
        const l = lines(fig, 312); l(48, 'Betti numbers in the', START); l(68, 'degrees 0, 2, 4, 6, 8:', START); l(92, n.join(', '), BOLD);
      }
      const start = () => { A.v = 0; B.v = 0; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Get the numbers $1,2,3,2,1$.', setup: start, check: () => (b().join() === '1,2,3,2,1' || `here they are $${b().join(',')}$.`), why: 'One new class in degree $2$ and one in degree $4$. These are the numbers of $\\mathbb P^2\\times\\mathbb P^2$.' },
          { goal: 'Get the number $7$ in the middle, and $4$ beside it.', setup: start, check: () => (b()[2] === 7 && b()[1] === 4 || `here they are $${b().join(',')}$.`), why: 'Three new classes in degree $2$ and three in degree $4$.' },
          { goal: 'Let the number in the middle be smaller than its neighbours.', setup: start, impossible: true, check: () => (b()[2] < b()[1] || `here they are $${b().join(',')}$.`), why: 'Each row that starts in degree $0$ or $2$ passes through the middle. So the even Betti numbers grow up to the middle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which volumes can we prescribe?
  volume: {
    height: 300, last: 250,
    desc: 'A prescribed density on a circle and the function that solves the equation.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const M = slider(fig, 'kg-m', 7, () => change()), A = slider(fig, 'kg-s', 3, () => change()); const change = () => { goals.update(); draw(); }; const m = () => M.v / 10, a = () => A.v / 10, Q = () => potential(m(), a()), top = () => m() * (1 + a());
      function draw() {
        M.show(dec(m(), 1)); A.show(dec(a(), 1)); fig.clear(); frame(P, 142, 126); const T = 2 * Math.PI, X = (/** @type {number} */ x) => -130 + (260 * (x + Math.PI)) / (2 * T), q = Q(); for (const x of [0, T]) P.path([[X(x), -118], [X(x), 118]], { stroke: paint('line'), 'stroke-dasharray': '4 4' }); P.path([[-130, 30], [130, 30]], { stroke: paint('mute') }); P.path([[-130, 58], [130, 58]], { stroke: paint('mute'), 'stroke-dasharray': '3 5' }); const S = range(0, 240).map((i) => -Math.PI + (2 * T * i) / 240); P.path(S.map((x) => /** @type {Pt} */ ([X(x), 30 + 28 * m() * (1 + a() * Math.cos(x))])), { stroke: paint('yellow'), 'stroke-width': 2.6 }); P.path(S.map((x) => /** @type {Pt} */ ([X(x), -76 + 14 * q.at(x)])), { stroke: paint('blue'), 'stroke-width': 2.6 }); for (const x of [0, T]) P.dot([X(x), -76], 6, paint(Math.abs(q.jump) < 1e-9 ? 'green' : 'pink'));
        const l = lines(fig, 312); l(48, `total: ${dec(m(), 1)} · 2π`, bold('yellow')); l(70, `largest density: ${dec(top(), 2)}`, START); l(104, `jump of the slope: ${dec(q.jump, 2)}`, bold(Math.abs(q.jump) < 1e-9 ? 'green' : 'pink'));
      }
      const start = () => { M.v = 7; A.v = 3; };
      const goals = fig.goals({
        state: () => [M.v, A.v],
        targets: [
          { goal: 'Get a smooth $\\varphi$ for a density that is somewhere $1.5$ or larger.', setup: start, check: () => (M.v !== 10 ? 'the slope of $\\varphi$ jumps.' : top() >= 1.5 - 1e-9 || `the largest density is $${dec(top(), 2)}$.`), why: '$m=1$ and $A\\ge0.5$. The shape of the density is free.' },
          { goal: 'Let the slope jump by more than $2$, up or down.', setup: start, check: () => (Math.abs(Q().jump) > 2 || `the jump is $${dec(Q().jump, 2)}$.`), why: 'For example $m=0.6$ or $m=1.4$. The jump is $2\\pi(1-m)$.' },
          { goal: 'Take $m=1.2$, and get a smooth $\\varphi$.', setup: start, impossible: true, check: () => (M.v !== 12 ? 'take $m=1.2$.' : 'the slope of $\\varphi$ jumps.'), why: 'The integral of $\\varphi^{\\prime\\prime}$ over the circle is $0$. So the total of $1+\\varphi^{\\prime\\prime}$ is always $2\\pi$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is the polygon in balance?
  balance: {
    height: 300, last: 250,
    desc: 'A polygon with its center and a direction.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'p'; const T = slider(fig, 'kg-t', 0, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('kg-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), t = () => (T.v * Math.PI) / 12, v = () => mean(k, t());
      function draw() {
        seen1(); T.show(`${15 * T.v}°`); fig.clear(); frame(P, 142, 126); const u = 48, at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([-14 + u * p[0], -20 + u * p[1]]); for (const x of range(-2, 3)) for (const y of range(-2, 2)) { const z = at([x, y]); if (Math.abs(z[0]) < 136 && Math.abs(z[1]) < 120) P.dot(z, 2.4, paint('mute')); } P.path(SURFACES[k].map(at), { close: 1, fill: wash('blue', 24), stroke: paint('blue'), 'stroke-width': 2.2 }); go(P, at([0, 0]), at([1.35 * Math.cos(t()), 1.35 * Math.sin(t())]), 0, 'yellow', 3); P.dot(at([0, 0]), 5, 'var(--ink)'); const c = center(SURFACES[k]); P.dot(at(c), 6.5, paint(Math.hypot(...c) < 1e-9 ? 'green' : 'pink'));
        const l = lines(fig, 312); l(48, `center: (${dec(c[0], 3)}, ${dec(c[1], 3)})`, bold(Math.hypot(...c) < 1e-9 ? 'green' : 'pink')); l(82, 'mean height in the', START); l(102, `yellow direction: ${dec(v(), 3)}`, bold('yellow'));
      }
      const start = () => { k = 'p'; T.v = 0; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), T.v],
        targets: [
          { goal: 'Take the polygon with one cut corner, and find a direction with the mean height $0$.', setup: start, check: () => (k !== 'a' ? 'take one cut corner.' : Math.abs(v()) < 1e-9 || `the mean is $${dec(v(), 3)}$.`), why: '$135$° or $315$°, across the line of symmetry. But this is only one line of directions.' },
          { goal: 'Take the polygon with two cut corners, and bring the mean height above $0.05$.', setup: start, check: () => (k !== 'b' ? 'take two cut corners.' : v() > 0.05 || `the mean is $${dec(v(), 3)}$.`), why: 'For example $120$°. The center is $(-\\frac2{21},\\frac4{21})$, so the polygon leans to this side.' },
          { goal: 'Take the polygon with three cut corners, and find a direction with a mean other than $0$.', setup: start, impossible: true, check: () => (k !== 'c' ? 'take three cut corners.' : Math.abs(v()) > 1e-9 || 'the mean is $0$.'), why: 'This polygon does not change if we turn it around $0$ by half a turn. So its center is $0$, and each mean height is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
