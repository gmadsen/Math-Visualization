// ABOUTME: The figures of the page on toric varieties: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/cone-planes.mjs for the live figures.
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
export const det = (/** @type {number[]} */ u, /** @type {number[]} */ v) => u[0] * v[1] - u[1] * v[0];
/** Which coordinates of (1 : tᵃ : tᵇ) stay different from 0 when t goes to 0? @param {number} a @param {number} b */
export const limit = (a, b) => { const m = Math.min(0, a, b); return [0, a, b].map((x) => (x === m ? 1 : 0)); };
/** The lattice points u = (x, y) with 0 ≤ y ≤ 6 and a x + b y ≥ 0 that are no sum of two others. @param {number} a @param {number} b */
export const generators = (a, b) => { const S = range(0, 6).flatMap((y) => range(-7, 7).map((x) => [x, y])).filter(([x, y]) => (x || y) && a * x + b * y >= 0), has = (/** @type {number} */ x, /** @type {number} */ y) => y >= 0 && (x !== 0 || y !== 0) && a * x + b * y >= 0; return S.filter(([x, y]) => !S.some(([p, q]) => (p !== x || q !== y) && has(x - p, y - q))); };
/** The eight points around 0, in cyclic order. */
export const EIGHT = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
/** The cones of dimension 2 between neighbours of a cyclic list of rays. @param {number[][]} R */
export const cones = (R) => (R.length < 2 ? [] : R.map((u, i) => /** @type {number[][]} */ ([u, R[(i + 1) % R.length]])).filter(([u, v]) => det(u, v) > 0));
/** Insert the sum of ray k and the next one. @param {number[][]} R @param {number} k */
export const blow = (R, k) => { const v = R[(k + 1) % R.length]; return [...R.slice(0, k + 1), [R[k][0] + v[0], R[k][1] + v[1]], ...R.slice(k + 1)]; };
/** The number D² for each ray of a smooth complete fan. @param {number[][]} R */
export const squares = (R) => R.map((u, i) => { const p = R[(i + R.length - 1) % R.length], q = R[(i + 1) % R.length], j = u[0] ? 0 : 1; return -(p[j] + q[j]) / u[j]; });
/** The polygon x, y ≥ 0, x + y ≤ d, y ≤ d − e: its lattice points. @param {number} d @param {number} e */
export const sections = (d, e) => range(0, d - e).flatMap((y) => range(0, d - y).map((x) => [x, y]));
/** The convex hull of some points, counterclockwise, only true corners. @param {number[][]} A */
export const hull = (A) => { const S = [...A].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (/** @type {number[][]} */ L) => { const h = /** @type {number[][]} */ ([]); for (const p of L) { while (h.length > 1 && det([h[h.length - 1][0] - h[h.length - 2][0], h[h.length - 1][1] - h[h.length - 2][1]], [p[0] - h[h.length - 1][0], p[1] - h[h.length - 1][1]]) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); }; return S.length < 3 ? S : [...half(S), ...half(S.reverse())]; };
/** Is 0 inside the polygon with these corners? @param {number[][]} H */
export const inside = (H) => H.length > 2 && H.every((u, i) => det(u, H[(i + 1) % H.length]) > 0);
/** The number of lattice points on the boundary. @param {number[][]} H */
export const rim = (H) => H.reduce((n, u, i) => { const v = H[(i + 1) % H.length]; return n + gcd(v[0] - u[0], v[1] - u[1]); }, 0);
/** The corners v of the dual polygon: v · m = −1 on an edge. @param {number[][]} H */
export const dual = (H) => H.map((u, i) => { const v = H[(i + 1) % H.length], d = det(u, v); return [(u[1] - v[1]) / d, (v[0] - u[0]) / d]; });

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
  // Where does the curve end?
  limit: {
    height: 300, last: 250,
    desc: 'A plane of whole points with three rays and one arrow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'tv-a', 2, () => change()), T = slider(fig, 'tv-b', 1, () => change()); const change = () => { goals.update(); draw(); }; const grid = (/** @type {number} */ u, /** @type {Pt} */ c = [0, 0]) => { for (let x = -Math.floor((136 + c[0]) / u); c[0] + x * u <= 136; x++) for (let y = -Math.floor((120 + c[1]) / u); c[1] + y * u <= 120; y++) P.dot([c[0] + x * u, c[1] + y * u], 1.6, paint('mute')); }; const L = () => limit(S.v, T.v), n = () => L().filter(Boolean).length;
      function draw() {
        S.show(neg(S.v)); T.show(neg(T.v)); fig.clear(); frame(P, 142, 126); const u = 34, X = /** @type {Pt[]} */ ([[142, 0], [142, 126], [0, 126], [-142, 126], [-142, -126], [-126, -126], [142, -126]]); if (S.v > 0 && T.v > 0) P.path([[0, 0], X[0], X[1], X[2]], { close: 1, fill: wash('yellow', 22), stroke: 'none' }); else if (T.v > S.v && S.v < 0) P.path([[0, 0], X[2], X[3], X[4], X[5]], { close: 1, fill: wash('yellow', 22), stroke: 'none' }); else if (S.v > T.v && T.v < 0) P.path([[0, 0], X[5], X[6], X[0]], { close: 1, fill: wash('yellow', 22), stroke: 'none' }); grid(u); for (const q of [X[0], X[2], X[5]]) P.path([[0, 0], q], { stroke: paint('blue'), 'stroke-width': 2.4 }); if (S.v || T.v) go(P, [0, 0], [u * S.v, u * T.v], 0, 'yellow', 3.4); P.dot([0, 0], 4, 'var(--ink)');
        const l = lines(fig, 312), e = (/** @type {number} */ k) => (k === 0 ? '1' : k === 1 ? 't' : `t${sup(k)}`); l(48, `(1 : ${e(S.v)} : ${e(T.v)})`, BOLD); l(84, `limit: (${L().join(' : ')})`, bold('yellow')); l(120, ['a corner of the triangle', 'on one line, not a corner', 'the point does not move'][n() - 1], START);
      }
      const start = () => { S.v = 2; T.v = 1; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find $a,b$ with the limit $(0:1:0)$.', setup: start, check: () => (L().join() === '0,1,0' || `the limit is $(${L().join(':')})$.`), why: '$a$ must be smaller than $0$ and smaller than $b$. These $(a,b)$ fill one of the three regions.' },
          { goal: 'Find $a,b$ with the limit $(0:1:1)$.', setup: start, check: () => (L().join() === '0,1,1' || `the limit is $(${L().join(':')})$.`), why: '$a=b\\lt0$. These points lie on the ray through $(-1,-1)$.' },
          { goal: 'Find $a,b$ with the limit $(0:0:0)$.', setup: start, impossible: true, check: () => `the limit is $(${L().join(':')})$.`, why: 'This is not a point of the projective plane. We may divide by the smallest power of $t$, and then one coordinate is $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many generators do we need?
  dual: {
    height: 300, last: 250,
    desc: 'A plane of whole points. A region is shaded and some points are large.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'tv-p', 5, () => change()), T = slider(fig, 'tv-q', 2, () => change()); const change = () => { goals.update(); draw(); }; const grid = (/** @type {number} */ u, /** @type {Pt} */ c = [0, 0]) => { for (let x = -Math.floor((136 + c[0]) / u); c[0] + x * u <= 136; x++) for (let y = -Math.floor((120 + c[1]) / u); c[1] + y * u <= 120; y++) P.dot([c[0] + x * u, c[1] + y * u], 1.6, paint('mute')); }; const g = () => gcd(S.v, T.v), v = () => [S.v / g(), T.v / g()], G = () => generators(v()[0], v()[1]);
      function draw() {
        S.show(String(S.v)); T.show(neg(T.v)); fig.clear(); frame(P, 142, 126); const u = 25, O = /** @type {Pt} */ ([0, -75]), [a, b] = v(), at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([O[0] + u * x, O[1] + u * y]); const k = Math.min(b ? 142 / Math.abs(b) : 999, 201 / a); P.path([O, [142, O[1]], [142, 126], ...(b > 0 && k < 201 / a ? /** @type {Pt[]} */ ([[-142, 126]]) : []), [O[0] - b * k, O[1] + a * k]], { close: 1, fill: wash('blue', 24), stroke: 'none' }); grid(u, O); for (const [x, y] of G()) P.dot(at(x, y), 7, paint('yellow')); P.dot(O, 4, 'var(--ink)');
        const l = lines(fig, 312), n = G().length; l(48, `v₂ = (${a}, ${neg(b)})`, BOLD); l(84, `generators: ${n}`, bold('yellow')); l(120, `determinant: ${a}`, bold('blue')); l(144, a === 1 ? 'v₁, v₂ are a basis' : 'v₁, v₂ are not a basis', START);
      }
      const start = () => { S.v = 5; T.v = 2; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find a cone with exactly two generators.', setup: start, check: () => (G().length === 2 || `there are $${G().length}$ generators.`), why: 'For example $v_2=(1,0)$. Two generators have no relation, so the ring is a polynomial ring, and $U_\\sigma=\\mathbb C^2$.' },
          { goal: 'Find a cone with exactly five generators and the determinant $4$.', setup: start, check: () => (v()[0] !== 4 ? `the determinant is $${v()[0]}$.` : G().length === 5 || `there are $${G().length}$ generators.`), why: 'For example $v_2=(4,3)$ or $(4,-1)$.' },
          { goal: 'Find a cone with two generators and a determinant larger than $1$.', setup: start, impossible: true, check: () => (v()[0] === 1 ? 'the determinant is $1$.' : `there are $${G().length}$ generators.`), why: 'If two elements generate all points $u$ of the lattice in the dual cone, they are a basis of $M$. Then $v_1$ and $v_2$ are a basis of $N$, and the determinant is $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which rays give a compact surface?
  orbits: {
    height: 300, last: 250,
    desc: 'Rays from the center of a square to some of eight points around it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let on = [true, false, true, false, false, false, false, false]; const change = () => { goals.update(); draw(); }; const grid = (/** @type {number} */ u, /** @type {Pt} */ c = [0, 0]) => { for (let x = -Math.floor((136 + c[0]) / u); c[0] + x * u <= 136; x++) for (let y = -Math.floor((120 + c[1]) / u); c[1] + y * u <= 120; y++) P.dot([c[0] + x * u, c[1] + y * u], 1.6, paint('mute')); }; fig.press('tv-r', (/** @type {string} */ k) => { on[+k] = !on[+k]; change(); }); const R = () => EIGHT.filter((_, i) => on[i]), C = () => cones(R()), full = () => R().length > 2 && C().length === R().length, smooth = () => C().every(([a, b]) => det(a, b) === 1);
      function draw() {
        fig.clear(); frame(P, 142, 126); const u = 96, far = (/** @type {number[]} */ v) => /** @type {Pt} */ ([v[0] * u, v[1] * u]); for (const [a, b] of C()) P.path([[0, 0], far(a), far(b)], { close: 1, fill: wash(det(a, b) === 1 ? 'green' : 'pink', 24), stroke: 'none' }); EIGHT.forEach((v, i) => { if (on[i]) P.path([[0, 0], far(v)], { stroke: paint('blue'), 'stroke-width': 3 }); P.dot(far(v), on[i] ? 6 : 3, paint(on[i] ? 'blue' : 'mute')); }); P.dot([0, 0], 5, paint('yellow'));
        const l = lines(fig, 312), n = C().length; l(48, 'open orbits: 1', bold('yellow')); l(72, `orbits of dimension 1: ${R().length}`, bold('blue')); l(96, `fixed points: ${n}`, BOLD); l(126, full() ? 'compact' : 'not compact', bold(full() ? 'green' : 'mute')); l(150, smooth() ? 'smooth' : 'not smooth', bold(smooth() ? 'green' : 'pink'));
      }
      const start = () => { on = [true, false, true, false, false, false, false, false]; };
      const goals = fig.goals({
        state: () => [...on.map(Number)],
        targets: [
          { goal: 'Make a compact smooth surface with exactly five fixed points.', setup: start, check: () => (!full() ? 'it is not compact.' : !smooth() ? 'it is not smooth.' : C().length === 5 || `there are $${C().length}$ fixed points.`), why: 'For example the rays through $(1,0)$, $(1,1)$, $(0,1)$, $(-1,0)$ and $(0,-1)$.' },
          { goal: 'Make a compact surface with three fixed points that is not smooth.', setup: start, check: () => (!full() ? 'it is not compact.' : C().length !== 3 ? `there are $${C().length}$ fixed points.` : !smooth() || 'it is smooth.'), why: 'For example the rays through $(1,1),(-1,1),(0,-1)$. The first two are not a basis of the lattice.' },
          { goal: 'Make a compact surface with two fixed points.', setup: start, impossible: true, check: () => (!full() ? 'it is not compact.' : `there are $${C().length}$ fixed points.`), why: 'A cone has an angle of less than $180^\\circ$. So we need at least three cones to fill the plane.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What happens to the numbers when we blow up?
  squares: {
    height: 300, last: 250,
    desc: 'A fan with a number at the end of each ray.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const START0 = { p: [[1, 0], [0, 1], [-1, -1]], q: [[1, 0], [0, 1], [-1, 0], [0, -1]], h: [[1, 0], [0, 1], [-1, 2], [0, -1]] }; let k = /** @type {'p' | 'q' | 'h'} */ ('p'), R = START0.p, last = ''; const change = () => { goals.update(); draw(); }; let pos = 0; const at = () => pos, D = () => squares(R), sum = () => D().reduce((a, b) => a + b, 0), showK = fig.choice('tv-f', () => k, (/** @type {string} */ v) => { k = /** @type {'p' | 'q' | 'h'} */ (v); R = START0[k]; pos = 0; last = ''; change(); }); fig.press('tv-u', (/** @type {string} */ v) => { last = ''; if (v === 'n') pos = (pos + 1) % R.length; else if (R.length > 6) last = 'the figure stops at 7 rays'; else R = blow(R, pos); change(); });
      function draw() {
        const i = at(); showK(); fig.clear(); frame(P, 142, 126); const u = 15, out = (/** @type {number[]} */ v, /** @type {number} */ r) => { const h = Math.hypot(v[0], v[1]); return /** @type {Pt} */ ([(r * v[0]) / h, (r * v[1]) / h]); }, tight = (/** @type {number[]} */ v, /** @type {number[]} */ w) => (v[0] * w[0] + v[1] * w[1]) / Math.hypot(...v) / Math.hypot(...w) > 0.95, a = out(R[i], 88), b = out(R[(i + 1) % R.length], 88); P.path([[0, 0], a, b], { close: 1, fill: wash('yellow', 30), stroke: 'none' }); for (const x of range(-6, 6)) for (const y of range(-6, 6)) if (x * x + y * y < 37) P.dot([u * x, u * y], 1.6, paint('mute')); R.forEach((v, j) => { P.path([[0, 0], out(v, 88)], { stroke: paint('blue'), 'stroke-width': 2 }); P.dot([u * v[0], u * v[1]], 4.5, paint('blue')); P.text(out(v, j && tight(R[j - 1], v) ? 120 : 106), neg(D()[j]), { ...NUM, 'font-size': 15, class: 'halo', fill: paint(D()[j] === -1 ? 'pink' : 'green') }, 0, 5); }); P.dot([0, 0], 4, 'var(--ink)');
        const l = lines(fig, 312); l(48, `rays: ${R.length}`, bold('blue')); l(72, `sum of the numbers: ${neg(sum())}`, BOLD); l(108, `new ray: (${neg(R[i][0] + R[(i + 1) % R.length][0])}, ${neg(R[i][1] + R[(i + 1) % R.length][1])})`, bold('yellow')); if (last) l(144, last, bold('mute'));
      }
      const start = () => { pos = 0; k = 'p'; R = START0.p; last = ''; };
      const goals = fig.goals({
        state: () => [pos, k.charCodeAt(0), R.length, last.length, ...D()],
        targets: [
          { goal: 'Start with $\\mathbb P^2$ and get the numbers $0,0,-1,-1,-1$, in cyclic order.', setup: start, check: () => (k !== 'p' ? 'start with $\\mathbb P^2$.' : R.length !== 5 ? `there are $${R.length}$ rays.` : D().filter((x) => x === 0).length === 2 || 'these are other numbers.'), why: 'Blow up two different fixed points of $\\mathbb P^2$. The line through both has the number $1-2=-1$.' },
          { goal: 'Reach the number $-2$, starting with $\\mathbb P^2$.', setup: start, check: () => (k !== 'p' ? 'start with $\\mathbb P^2$.' : D().includes(-2) || 'there is no $-2$ yet.'), why: 'Blow up a point, and then a fixed point on the new curve. The new curve has first $-1$ and then $-2$.' },
          { goal: 'Reach six rays with numbers whose sum is $0$.', setup: start, impossible: true, check: () => (R.length !== 6 ? `there are $${R.length}$ rays.` : `the sum is $${sum()}$.`), why: 'Each blow-up adds one ray and changes the sum by $-1-1-1=-3$. So the sum is always $12-3r$ for $r$ rays, and $-6$ for six rays.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does the area count?
  polygon: {
    height: 300, last: 250,
    desc: 'A triangle of whole points, its top may be cut off.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'tv-d', 2, () => { if (T.v > S.v) T.v = S.v; change(); }), T = slider(fig, 'tv-e', 0, () => { if (T.v > S.v) T.v = S.v; change(); }); const change = () => { goals.update(); draw(); }; const d = () => S.v, e = () => T.v, q = () => d() ** 2 - e() ** 2, n = () => sections(d(), e()).length;
      function draw() {
        S.show(String(d())); T.show(String(e())); fig.clear(); frame(P, 142, 126); const u = 33, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-100 + u * x, -100 + u * y]); P.path([at(0, 0), at(d(), 0), at(e(), d() - e()), at(0, d() - e())], { close: 1, fill: wash('blue', 26), stroke: paint('blue'), 'stroke-width': 2 }); if (e()) P.path([at(0, d() - e()), at(e(), d() - e()), at(0, d())], { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-dasharray': '5 5' }); for (const x of range(0, 6)) for (const y of range(0, 6)) P.dot(at(x, y), 1.6, paint('mute')); for (const [x, y] of sections(d(), e())) P.dot(at(x, y), 5, paint('yellow'));
        const l = lines(fig, 312); l(48, `D = ${d()}H${e() ? ` − ${e() === 1 ? '' : e()}E` : ''}`, BOLD); l(84, `points: ${n()}`, bold('yellow')); l(108, `2 · area = ${q()}`, bold('blue'));
      }
      const start = () => { S.v = 2; T.v = 0; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find a polygon with $D^2=5$.', setup: start, check: () => (q() === 5 || `$D^2$ is $${q()}$.`), why: '$d=3$, $e=2$. Two generic curves of degree $3$ with a double point at the same place meet in $5$ other points.' },
          { goal: 'Find a polygon with exactly $9$ points.', setup: start, check: () => (n() === 9 || `there are $${n()}$ points.`), why: '$d=3$ and $e=1$, or $d=4$ and $e=3$. For example the curves of degree $3$ through one point have $10-1$ free coefficients.' },
          { goal: 'Find a polygon with $D^2=2$.', setup: start, impossible: true, check: () => `$D^2$ is $${q()}$.`, why: '$D^2=d^2-e^2=(d-e)(d+e)$. Both factors are even or both are odd, so the product is odd or a multiple of $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do a polygon and its dual have in common?
  twelve: {
    height: 300, last: 250,
    desc: 'Two polygons side by side, with the points on their edges.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let on = [true, false, true, false, true, false, true, false]; const change = () => { goals.update(); draw(); }; fig.press('tv-s', (/** @type {string} */ k) => { on[+k] = !on[+k]; change(); }); const H = () => hull(EIGHT.filter((_, i) => on[i])), good = () => inside(H()), n = () => (good() ? rim(H()) : 0), m = () => (good() ? rim(dual(H())) : 0);
      function draw() {
        fig.clear(); frame(P, 142, 126); const side = (/** @type {number[][]} */ A, /** @type {Pt} */ c, /** @type {number} */ u, /** @type {number} */ R, /** @type {'blue' | 'yellow'} */ col) => { const at = (/** @type {number[]} */ v) => /** @type {Pt} */ ([c[0] + u * v[0], c[1] + u * v[1]]); if (A.length > 1) P.path(A.map(at), { close: A.length > 2 ? 1 : undefined, fill: A.length > 2 ? wash(col, 24) : 'none', stroke: paint(col), 'stroke-width': 2 }); for (const x of range(-R, R)) for (const y of range(-R, R)) { const edge = A.some((p, i) => { const q = A[(i + 1) % A.length]; return det([q[0] - p[0], q[1] - p[1]], [x - p[0], y - p[1]]) === 0 && (x - p[0]) * (x - q[0]) + (y - p[1]) * (y - q[1]) <= 0; }); P.dot(at([x, y]), edge ? 5 : 1.6, paint(edge ? col : 'mute')); } P.dot(c, 4, 'var(--ink)'); }; side(H(), [-88, 6], 38, 1, 'blue'); if (good()) side(dual(H()), [56, 6], 28, 2, 'yellow'); P.text([-88, 102], 'Δ', { ...SMALL, 'font-size': 15 }, 0, 4); P.text([56, 102], 'Δ°', { ...SMALL, 'font-size': 15 }, 0, 4);
        const l = lines(fig, 312); if (!good()) l(48, '0 is not inside', bold('mute')); else { l(48, `on the edge of Δ: ${n()}`, bold('blue')); l(72, `on the edge of Δ°: ${m()}`, bold('yellow')); l(108, `sum: ${n() + m()}`, BOLD); }
      }
      const start = () => { on = [true, false, true, false, true, false, true, false]; };
      const goals = fig.goals({
        state: () => [...on.map(Number)],
        targets: [
          { goal: 'Find a polygon for which both numbers are equal.', setup: start, check: () => (!good() ? '$0$ is not inside.' : n() === m() || 'the numbers are different.'), why: 'Both are $6$. An example is the hexagon with all points except $(1,1)$ and $(-1,-1)$.' },
          { goal: 'Find a polygon with only $3$ points on its edge.', setup: start, check: () => (!good() ? '$0$ is not inside.' : n() === 3 || `there are $${n()}$ points.`), why: 'For example the triangle with the corners $(1,0)$, $(0,1)$ and $(-1,-1)$. Its dual is a large triangle with $9$ points on the edge.' },
          { goal: 'Find a polygon with $0$ inside for which the sum is not $12$.', setup: start, impossible: true, check: () => (!good() ? '$0$ is not inside.' : 'the sum is $12$.'), why: 'The sum is always $12$. Below the figure we prove it with the numbers of section 4.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
