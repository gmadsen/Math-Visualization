// ABOUTME: The figures of the page on geometric invariant theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/stable-planes.mjs for the live figures.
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
/** Generators of the invariants of x ↦ ζx, y ↦ ζᵇy with ζⁿ = 1: the exponents that are no sum of two others. @param {number} n @param {number} b @returns {Pt[]} */
export const generators = (n, b) => { const I = /** @type {Pt[]} */ (range(0, n).flatMap((i) => range(0, n).map((j) => [i, j]))).filter(([i, j]) => i + j > 0 && (i + b * j) % n === 0), has = new Set(I.map(String)); return I.filter(([i, j]) => !I.some(([k, l]) => k <= i && l <= j && has.has(`${i - k},${j - l}`))); };
/** Is a point stable (2), only semistable (1) or unstable (0)? The numbers are the weights of its coordinates that are not 0. @param {number[]} W */
export const stable = (W) => (W.some((w) => w < 0) && W.some((w) => w > 0) ? 2 : W.includes(0) ? 1 : 0);
/** The weights in the plane. */
export const WEIGHTS = /** @type {Record<string, Pt>} */ ({ A: [2, 1], B: [-1, 2], C: [-2, -1], D: [0, -2], E: [1, -1] });
/** The same question for weights in the plane: 2 if 0 lies inside of their hull, 1 if it lies on the edge, 0 if it lies outside. @param {Pt[]} W */
export const hull = (W) => { const a = W.map(([x, y]) => Math.atan2(y, x)).sort((x, y) => x - y), g = Math.max(...a.map((x, i) => (i ? x - a[i - 1] : x - a[a.length - 1] + 2 * Math.PI))); return g > Math.PI + 1e-9 ? 0 : g > Math.PI - 1e-9 ? 1 : 2; };
/** The square of the length of (tx, y/t) for t² = 2ᵏ. @param {number} x @param {number} y @param {number} k */
export const size = (x, y, k) => x * x * 2 ** k + (y * y) / 2 ** k;
/** The corners of the triangle a, b ≥ 0, a + b ≤ 6 after the cuts a ≤ u and b ≤ v. @param {number} u @param {number} v @returns {Pt[]} */
export const polygon = (u, v) => { const L = /** @type {Pt[]} */ ([[0, 0], [Math.min(u, 6), 0], [Math.min(u, 6), Math.min(v, 6 - Math.min(u, 6))], [Math.min(u, Math.max(0, 6 - v)), Math.min(v, 6)], [0, Math.min(v, 6)]]); return L.filter((p, i) => !L.slice(0, i).some((q) => q[0] === p[0] && q[1] === p[1])); };
/** The points on the circle, as angles in degrees. @type {Record<string, number[]>} */
export const POINTS = { f: [0, 30, 60, 100, 200], p: [0, 0, 90, 90], t: [0, 0, 0, 120, 240] };
/** Moves a point of the circle with the map of the disk that sends the point with the angle q (in degrees) and the distance r to 0. @param {number} t @param {number} q @param {number} r @returns {Pt} */
export const move = (t, q, r) => { const c = (/** @type {number} */ x) => (x * Math.PI) / 180, [zx, zy, ax, ay] = [Math.cos(c(t)), Math.sin(c(t)), r * Math.cos(c(q)), r * Math.sin(c(q))], [nx, ny, dx, dy] = [zx - ax, zy - ay, 1 - (ax * zx + ay * zy), -(ax * zy - ay * zx)], d = dx * dx + dy * dy; return [(nx * dx + ny * dy) / d, (ny * dx - nx * dy) / d]; };
/** The center of mass of the moved points. @param {string} k @param {number} q @param {number} r */
export const center = (k, q, r) => { const Z = POINTS[k].map((t) => move(t, q, r)); return [0, 1].map((i) => Z.reduce((s, z) => s + z[i], 0) / Z.length); };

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
export const FIGURES = {
  // Which orbits are closed?
  orbits: {
    height: 300, last: 250,
    desc: 'A plane with the orbit of a point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'gv-x', 5, () => change()), T = slider(fig, 'gv-y', 4, () => change()); const change = () => { goals.update(); draw(); }, x = () => S.v - 3, y = () => T.v - 3;
      function draw() {
        S.show(neg(x())); T.show(neg(y())); fig.clear(); frame(P, 142, 126); P.path([[-138, 0], [138, 0]], { stroke: paint('line') }); P.path([[0, -122], [0, 122]], { stroke: paint('line') }); const u = 28, c = x() * y(), st = { stroke: paint('blue'), 'stroke-width': 2.4 };
        if (c) for (const s of [1, -1]) P.path(range(0, 40).map((i) => { const m = Math.abs(c), a = m / 4.2, X = a * (4.8 / a) ** (i / 40); return /** @type {Pt} */ ([s * X * u, (c / (s * X)) * u]); }), st); else if (x()) P.path([[-136, 0], [136, 0]], st); else if (y()) P.path([[0, -120], [0, 120]], st); if (!c && (x() || y())) ring(P, [0, 0], 6, { fill: 'var(--inset)', stroke: paint('pink'), 'stroke-width': 2.2 });
        P.dot([x() * u, y() * u], 6.5, paint('yellow')); const l = lines(fig, 312), z = !x() && !y(); l(48, `point (${neg(x())}, ${neg(y())})`, bold('yellow')); l(84, `invariant xy = ${neg(c)}`, BOLD); l(120, z ? 'the orbit is one point' : c ? 'the orbit is closed' : 'the orbit is not closed', bold(z || c ? 'green' : 'pink')); if (!z && !c) l(144, 'it comes close to 0', bold('pink'));
      }
      const start = () => { S.v = 5; T.v = 4; };
      const goals = fig.goals({
        state: () => [x(), y()],
        targets: [
          { goal: 'Find a point of the orbit of $(3,1)$, other than $(3,1)$ itself.', setup: start, check: () => ((x() === 3 && y() === 1) ? 'take another point.' : x() * y() === 3 || 'this point has another value of $xy$.'), why: '$(1,3)$, $(-1,-3)$ or $(-3,-1)$. All points with $xy=3$ form one orbit.' },
          { goal: 'Find a point whose orbit is not closed.', setup: start, check: () => (x() || y() ? !x() !== !y() || 'this orbit is closed.' : 'this orbit is one point, and so it is closed.'), why: 'Exactly one coordinate is $0$. The orbit is an axis without the point $0$.' },
          { goal: 'Find a point with $xy=0$, other than $(0,0)$, whose orbit is closed.', setup: start, impossible: true, check: () => (x() * y() ? 'here $xy$ is not $0$.' : x() || y() ? 'the orbit comes as close to $0$ as we like, but does not contain it.' : 'take another point than $(0,0)$.'), why: 'The points with $xy=0$ form three orbits: $0$ and the two axes without $0$. Only $0$ is closed.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many generators do we need?
  generators: {
    height: 300, last: 250,
    desc: 'A grid of monomials. The invariant ones are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'gv-n', 3, () => change()), T = slider(fig, 'gv-b', 1, () => change()); const change = () => { goals.update(); draw(); }, n = () => S.v, b = () => T.v, Q = () => generators(n(), b());
      function draw() {
        S.show(String(n())); T.show(String(b())); fig.clear(); frame(P, 142, 126); const G = Q(), at = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ ([-94 + 29 * i, -92 + 27 * j]); for (const i of range(0, 7)) { P.text([at(i, 0)[0], -114], String(i), { ...SMALL }, 0, 4); P.text([-122, at(0, i)[1]], String(i), { ...SMALL }, 0, 4); for (const j of range(0, 7)) { const on = (i + b() * j) % n() === 0, g = G.some((p) => p[0] === i && p[1] === j); if (g) ring(P, at(i, j), 9, { fill: wash('yellow', 30), stroke: paint('yellow'), 'stroke-width': 2 }); P.dot(at(i, j), on ? 4.5 : 1.8, paint(on ? (g ? 'yellow' : 'blue') : 'mute')); } }
        const l = lines(fig, 312), e = (/** @type {string} */ x, /** @type {number} */ k) => (k ? x + (k > 1 ? [...String(k)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('') : '') : ''); l(48, `generators: ${G.length}`, bold('yellow')); G.forEach(([i, j], k) => l(78 + 21 * k, `${e('x', i)}${i && j ? ' ' : ''}${e('y', j)}`, BOLD));
      }
      const start = () => { S.v = 3; T.v = 1; };
      const goals = fig.goals({
        state: () => [n(), b()],
        targets: [
          { goal: 'Take $n=5$ and find an action whose invariants have exactly $3$ generators.', setup: start, check: () => (n() !== 5 ? 'take $n=5$.' : Q().length === 3 || `there are ${Q().length} generators.`), why: '$b=4$. The generators are $x^5$, $xy$ and $y^5$, with one relation: $x^5\\cdot y^5=(xy)^5$.' },
          { goal: 'Take $n=6$ and find an action with as many generators as possible.', setup: start, check: () => (n() !== 6 ? 'take $n=6$.' : Q().length === 7 || 'more are possible.'), why: '$b=1$. All monomials of degree $6$ are generators, and there are $7$ of them.' },
          { goal: 'Find an action with a generator of a degree larger than $n$.', setup: start, impossible: true, check: () => `the largest degree is $${Math.max(...Q().map((p) => p[0] + p[1]))}$, and $n=${n()}$.`, why: 'Emmy Noether proved in 1916 that the invariants of a finite group with $n$ elements are generated in degrees up to $n$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which points are stable?
  stable: {
    height: 300, last: 250,
    desc: 'A line of weights with four coordinates switched on or off.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = [...'abcd'], W = [-2, -1, 0, 1]; let on = new Set('ab'), note = ''; const change = () => { goals.update(); draw(); }, A = () => W.filter((_, i) => on.has(N[i])), s = () => stable(A()); fig.press('gv-c', (/** @type {string} */ v) => { note = ''; if (!on.has(v)) on.add(v); else if (on.size > 1) on.delete(v); else note = 'one coordinate must stay'; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ w) => 35 + 70 * w; P.path([[-124, 0], [124, 0]], { stroke: paint('mute'), 'stroke-width': 1.6 }); P.path([[35, -34], [35, 58]], { stroke: paint('yellow'), 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }); const w = A(), lo = Math.min(...w), hi = Math.max(...w); if (hi > lo) P.path([[X(lo), 0], [X(hi), 0]], { stroke: paint('blue'), 'stroke-width': 7 }); W.forEach((x, i) => { knob(P, [X(x), 0], N[i], on.has(N[i]), 'blue'); P.text([X(x), -52], neg(x), { ...SMALL, 'font-size': 14 }, 0, 4); }); P.text([0, -92], 'weights', { ...SMALL }, 0, 4);
        const l = lines(fig, 312), M = [on.has('c') && 'c', on.has('a') && on.has('d') && 'a d²', on.has('b') && on.has('d') && 'b d'].filter(Boolean); l(48, ['unstable', 'semistable, but not stable', 'stable'][s()], bold(['pink', 'yellow', 'green'][s()])); l(84, 'invariants that are not 0:', START); l(108, M.length ? M.join(', ') : 'none', bold(M.length ? 'blue' : 'pink')); if (note) l(144, note, bold('mute'));
      }
      const start = () => { on = new Set('ab'); note = ''; };
      const goals = fig.goals({
        state: () => [...N.map((x) => +on.has(x)), note.length],
        targets: [
          { goal: 'Find a stable point for which only the invariant $ad^2$ is not $0$, and $c$ and $bd$ are $0$.', setup: start, check: () => ((on.has('a') && on.has('d') && on.size === 2) || (s() === 2 ? 'the point is stable, but other invariants are not $0$.' : 'the point is not stable.')), why: 'Only $a$ and $d$ are different from $0$. They have weights on both sides of $0$.' },
          { goal: 'Find a semistable point that is not stable and has exactly two coordinates different from $0$.', setup: start, check: () => (on.size !== 2 ? `there are ${on.size} such coordinates.` : s() === 1 || (s() ? 'this point is stable.' : 'this point is unstable.')), why: 'Take $c$ and one of the others. On one side of $0$ there is no weight. So the orbit is not closed: it comes close to the point where only $c$ is not $0$.' },
          { goal: 'Find an unstable point with $c\\ne0$.', setup: start, impossible: true, check: () => (!on.has('c') ? 'here $c$ is $0$.' : 'here the invariant $c$ is not $0$.'), why: 'The coordinate $c$ has the weight $0$. So $c$ itself is an invariant, and the point is semistable.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can an arrow prove that a point is unstable?
  hull: {
    height: 300, last: 250,
    desc: 'Five weights in the plane, the hull of the chosen ones, and an arrow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'gv-t', 0, () => change()); const N = Object.keys(WEIGHTS); let on = new Set('AB'), note = ''; const change = () => { goals.update(); draw(); }, W = () => N.filter((k) => on.has(k)).map((k) => WEIGHTS[k]), s = () => hull(W()), L = () => { const t = (S.v * Math.PI) / 12; return [Math.cos(t), Math.sin(t)]; }, v = (/** @type {Pt} */ w) => w[0] * L()[0] + w[1] * L()[1], good = () => W().every((w) => v(w) > 1e-9); fig.press('gv-w', (/** @type {string} */ k) => { note = ''; if (!on.has(k)) on.add(k); else if (on.size > 1) on.delete(k); else note = 'one coordinate must stay'; change(); });
      function draw() {
        S.show(`${15 * S.v}°`); fig.clear(); frame(P, 142, 126); const u = 48, at = (/** @type {Pt} */ w) => /** @type {Pt} */ ([w[0] * u, w[1] * u]), [c, d] = L(), H = [...W()], ctr = [0, 1].map((i) => H.reduce((x, w) => x + w[i], 0) / H.length); H.sort((p, q) => Math.atan2(p[1] - ctr[1], p[0] - ctr[0]) - Math.atan2(q[1] - ctr[1], q[0] - ctr[0])); const a = Math.min(132 / Math.max(Math.abs(d), 1e-9), 116 / Math.max(Math.abs(c), 1e-9)); P.path([[-d * a, c * a], [d * a, -c * a]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        const C = H.filter((p, i) => H.length < 4 || !range(0, H.length - 1).some((j) => range(j + 1, H.length - 1).some((k) => range(k + 1, H.length - 1).some((m) => { const T = [H[j], H[k], H[m]]; if (i === j || i === k || i === m) return false; const z = T.map((q, r) => { const e = T[(r + 1) % 3]; return (e[0] - q[0]) * (p[1] - q[1]) - (e[1] - q[1]) * (p[0] - q[0]); }); return z.every((x) => x >= 0) || z.every((x) => x <= 0); })))); if (C.length > 1) P.path(C.map(at), { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 2 });
        go(P, [0, 0], [46 * c, 46 * d], 0, paint('yellow'), 2.6); P.dot([0, 0], 4.5, paint('ink')); for (const k of N) knob(P, at(WEIGHTS[k]), k, on.has(k), v(WEIGHTS[k]) > 1e-9 ? 'green' : 'pink');
        const l = lines(fig, 312); l(48, ['0 lies outside of the hull', '0 lies on the edge of the hull', '0 lies inside of the hull'][s()], bold(['pink', 'yellow', 'green'][s()])); l(72, ['unstable', 'semistable, but not stable', 'stable'][s()], bold(['pink', 'yellow', 'green'][s()])); l(108, good() ? 'the arrow proves it' : 'the arrow proves nothing', bold(good() ? 'yellow' : 'mute')); if (note) l(144, note, bold('mute'));
      }
      const start = () => { S.v = 0; on = new Set('AB'); note = ''; };
      const goals = fig.goals({
        state: () => [S.v, ...N.map((k) => +on.has(k)), note.length],
        targets: [
          { goal: 'Take exactly $A$, $B$ and $E$ and find an arrow that proves that the point is unstable.', setup: start, check: () => ([...on].sort().join('') !== 'ABE' ? 'take $A$, $B$ and $E$.' : good() || 'one of the three weights is not on the side of the arrow.'), why: 'The arrow at $30^\\circ$ has a positive product with all three weights. An arrow near this one with whole coordinates, for example $(5,3)$, gives a map that sends all three coordinates to $0$.' },
          { goal: 'Find a stable point with exactly three coordinates different from $0$.', setup: start, check: () => (on.size !== 3 ? `there are ${on.size} such coordinates.` : s() === 2 || '$0$ does not lie inside of the triangle.'), why: 'For example $A$, $B$ and $D$. No line through $0$ has all three weights on one side.' },
          { goal: 'Find a point for which $0$ lies in the hull and an arrow proves that it is unstable.', setup: start, impossible: true, check: () => (good() ? '$0$ lies outside of the hull.' : s() ? 'the arrow proves nothing here.' : '$0$ lies outside of the hull, and the arrow proves nothing.'), why: 'If all products with the arrow are positive, they are positive on the whole hull. But $0$ has the product $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where is the shortest vector?
  shortest: {
    height: 300, last: 250,
    desc: 'A curve of lengths over the group, with a marked point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), X = [0, 1, 2, 4], S = slider(fig, 'gv-p', 3, () => change()), T = slider(fig, 'gv-q', 1, () => change()), U = slider(fig, 'gv-k', 6, () => change()); const change = () => { goals.update(); draw(); }, x = () => X[S.v], y = () => X[T.v], k = () => U.v - 6, f = (/** @type {number} */ j) => size(x(), y(), j), best = () => x() && y() && [-1, 1].every((d) => f(k()) < f(k() + d)) && x() * 2 ** k() === y();
      function draw() {
        S.show(String(x())); T.show(String(y())); U.show(k() % 2 ? `2^(${neg(k())}/2)` : k() < 0 ? `1/${2 ** (-k() / 2)}` : String(2 ** (k() / 2))); fig.clear(); frame(P, 142, 126); const z = !x() && !y(), at = (/** @type {number} */ j) => /** @type {Pt} */ ([20 * j, 11 * Math.log2(f(j)) - 26]); P.path([[-126, -104], [126, -104]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const j of [-4, -2, 0, 2, 4]) P.text([20 * j, -116], ['1/4', '1/2', '1', '2', '4'][j / 2 + 2], { ...SMALL }, 0, 4); if (!z) { P.path(range(-60, 60).map((i) => at(i / 10)), { stroke: paint('blue'), 'stroke-width': 2.4 }); P.dot(at(k()), 6.5, paint(best() ? 'green' : 'yellow')); }
        const l = lines(fig, 312), r = (/** @type {number} */ v) => dec(v, 2); l(48, `(tx, y/t) = (${r(x() * 2 ** (k() / 2))}, ${r(y() / 2 ** (k() / 2))})`, bold('yellow')); l(84, `length squared: ${r(z ? 0 : f(k()))}`, BOLD); l(120, z ? 'the orbit is one point' : best() ? 'this is the shortest vector' : x() && y() ? 'there is a shorter vector' : 'no vector is the shortest', bold(z || best() ? 'green' : x() && y() ? 'yellow' : 'pink'));
      }
      const start = () => { S.v = 3; T.v = 1; U.v = 6; };
      const goals = fig.goals({
        state: () => [S.v, T.v, U.v],
        targets: [
          { goal: 'Take $x=4$ and $y=1$ and find the shortest vector of the orbit.', setup: start, check: () => (x() !== 4 || y() !== 1 ? 'take $x=4$ and $y=1$.' : best() || 'there is a shorter vector.'), why: '$t=\\frac12$ gives $(2,2)$. Now both coordinates have the same size.' },
          { goal: 'Find a vector other than $0$ whose orbit has no shortest vector.', setup: start, check: () => (x() || y() ? !x() !== !y() || 'this orbit has a shortest vector.' : 'take a vector other than $0$.'), why: 'One coordinate is $0$. Then the length goes to $0$, but it never becomes $0$. This orbit is not closed.' },
          { goal: 'Find a shortest vector of an orbit whose two coordinates have different sizes.', setup: start, impossible: true, check: () => (best() ? 'this is a shortest vector, but its coordinates have the same size.' : !x() && !y() ? 'both coordinates are $0$.' : 'this is not a shortest vector.'), why: 'At the lowest point of the curve the derivative is $0$. It is $2|tx|^2-2|\\frac yt|^2$, up to a positive factor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does the quotient change?
  walls: {
    height: 300, last: 250,
    desc: 'A triangle with two cuts.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'gv-u', 4, () => change()), T = slider(fig, 'gv-v', 4, () => change()); const change = () => { goals.update(); draw(); }, u = () => S.v, v = () => T.v, V = () => polygon(u(), v()), wall = () => u() === 6 || v() === 6 || u() + v() === 6;
      function draw() {
        S.show(String(u())); T.show(String(v())); fig.clear(); frame(P, 142, 126); const at = (/** @type {Pt} */ p) => /** @type {Pt} */ ([-100 + 31 * p[0], -98 + 31 * p[1]]), L = V(); P.path([[0, 0], [6, 0], [0, 6]].map((p) => at(/** @type {Pt} */ (p))), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }); P.path(L.map(at), { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 2.4 }); if (u() < 7) P.path([at([u(), -0.5]), at([u(), 6.6])], { stroke: paint('yellow'), 'stroke-width': 1.6 }); if (v() < 7) P.path([at([-0.5, v()]), at([7, v()])], { stroke: paint('green'), 'stroke-width': 1.6 }); L.forEach((p) => P.dot(at(p), 4.5, paint('ink')));
        const l = lines(fig, 312); l(48, pts(L.length, 'side'), BOLD); l(84, L.length === 3 ? 'the plane' : L.length === 5 ? 'the plane, blown up in 2 points' : u() + v() <= 6 ? 'a product of two lines' : 'the plane, blown up in 1 point', bold('blue')); if (wall()) l(120, 'on a wall', bold('pink'));
      }
      const start = () => { S.v = 4; T.v = 4; };
      const goals = fig.goals({
        state: () => [u(), v()],
        targets: [
          { goal: 'Choose the cuts so that the quotient is a product of two lines and we are not on a wall.', setup: start, check: () => (u() + v() > 6 ? 'the third side of the triangle is still there.' : !wall() || 'we are on a wall.'), why: 'For $u+v\\lt6$ the two cuts meet inside of the triangle. The third side of the triangle has disappeared.' },
          { goal: 'Choose the cuts so that the quotient is the plane and we are not on a wall.', setup: start, check: () => (V().length !== 3 ? 'at least one cut changes the triangle.' : !wall() || 'we are on a wall.'), why: 'For $u\\gt6$ and $v\\gt6$ the cuts do not meet the triangle.' },
          { goal: 'Choose the cuts so that the polygon has $6$ sides.', setup: start, impossible: true, check: () => `there are ${V().length} sides.`, why: 'There are only five conditions, and each gives at most one side.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we balance the points?
  balance: {
    height: 300, last: 250,
    desc: 'Points on a circle and their center of mass.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'gv-d', 0, () => change()), T = slider(fig, 'gv-r', 0, () => change()); let k = 'f'; const change = () => { goals.update(); draw(); }, c = () => center(k, 15 * S.v, T.v / 10), d = () => Math.hypot(...c()), showK = fig.choice('gv-s', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(`${15 * S.v}°`); T.show(dec(T.v / 10, 1)); showK(); fig.clear(); frame(P, 142, 126); const R = 96, A = POINTS[k], m = c(); ring(P, [0, 0], R, { fill: 'none', stroke: paint('line'), 'stroke-width': 2 }); ring(P, [0, 0], 0.15 * R, { fill: wash('green', 25), stroke: paint('green'), 'stroke-width': 1.4 }); [...new Set(A)].forEach((t) => { const n = A.filter((s) => s === t).length, z = move(t, 15 * S.v, T.v / 10), q = /** @type {Pt} */ ([R * z[0], R * z[1]]); if (n > 1) disk(P, q, String(n), true, 'orange'); else P.dot(q, 6, paint('blue')); }); P.dot([R * m[0], R * m[1]], 5, paint('yellow'));
        const l = lines(fig, 312); l(48, pts(A.length, 'point'), BOLD); l(84, `center of mass: ${dec(d(), 2)}`, bold('yellow')); l(108, 'from the middle', START); l(144, d() < 0.15 ? 'balanced' : 'not balanced', bold(d() < 0.15 ? 'green' : 'pink'));
      }
      const start = () => { S.v = 0; T.v = 0; k = 'f'; };
      const goals = fig.goals({
        state: () => [S.v, T.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Balance the five different points.', setup: start, check: () => (k !== 'f' ? 'take the five different points.' : d() < 0.15 || 'the center of mass is not in the green circle.'), why: 'Five different points are stable. The map pushes the crowd on one side apart.' },
          { goal: 'Balance the two pairs.', setup: start, check: () => (k !== 'p' ? 'take the two pairs.' : d() < 0.15 || 'the center of mass is not in the green circle.'), why: 'The two pairs must lie on opposite sides. Exactly half of the points lie together. So this point is semistable, but not stable.' },
          { goal: 'Balance the five points of which three lie together.', setup: start, impossible: true, check: () => (k !== 't' ? 'take the points with a triple.' : `the distance is ${dec(d(), 2)}.`), why: 'The three points pull with the strength $3$, the other two with at most $2$. So the distance is never less than $\\frac15$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
