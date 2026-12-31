// ABOUTME: The figures of the page on convex geometry: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/body-planes.mjs for the live figures.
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
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
const dot = (/** @type {number[]} */ p, /** @type {number[]} */ q) => p[0] * q[0] + p[1] * q[1], det = (/** @type {number[]} */ p, /** @type {number[]} */ q) => p[0] * q[1] - p[1] * q[0], unit = (/** @type {number} */ deg) => /** @type {Pt} */ ([Math.cos(deg * RAD), Math.sin(deg * RAD)]);
/** The corners of the convex hull, against the clock. @param {number[][]} S @returns {Pt[]} */
export function hull(S) {
  const P = [...S].sort((p, q) => p[0] - q[0] || p[1] - q[1]), half = (/** @type {number[][]} */ L) => { const H = /** @type {number[][]} */ ([]); for (const p of L) { while (H.length > 1 && det([H[H.length - 1][0] - H[H.length - 2][0], H[H.length - 1][1] - H[H.length - 2][1]], [p[0] - H[H.length - 2][0], p[1] - H[H.length - 2][1]]) <= 1e-9) H.pop(); H.push(p); } H.pop(); return H; };
  return /** @type {Pt[]} */ ([...half(P), ...half([...P].reverse())]);
}
/** @param {number[][]} K */
export const area = (K) => K.reduce((s, p, i) => s + det(p, K[(i + 1) % K.length]), 0) / 2;
/** The support function: the largest value of the product with u. @param {number[][]} K @param {number[]} u */
export const support = (K, u) => Math.max(...K.map((p) => dot(p, u)));
/** x A + y B for two convex polygons. @param {number[][]} A @param {number} x @param {number[][]} B @param {number} y */
export const mix = (A, x, B, y) => hull(A.flatMap((p) => B.map((q) => [x * p[0] + y * q[0], x * p[1] + y * q[1]])));
/** The polar body of a polygon with 0 inside: one corner for each edge. @param {number[][]} K @returns {Pt[]} */
export const polar = (K) => K.map((p, i) => { const q = K[(i + 1) % K.length], d = det(p, q); return [(q[1] - p[1]) / d, (p[0] - q[0]) / d]; });
/** Polygons around 0. @type {Record<string, number[][]>} */
export const SHAPES = { square: [[-1, -1], [1, -1], [1, 1], [-1, 1]], disk: range(0, 47).map((i) => unit(7.5 * i)), up: [[-1.2, -0.7], [1.2, -0.7], [0, 1.4]], down: [[0, -1.4], [1.2, 0.7], [-1.2, 0.7]], flat: [[-2, -0.125], [2, -0.125], [2, 0.125], [-2, 0.125]], tall: [[-0.125, -2], [0.125, -2], [0.125, 2], [-0.125, 2]], small: [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], rod: [[-1, 0], [1, 0]] };
/** Is there a convex polytope with v corners and f faces? The theorem of Steinitz. @param {number} v @param {number} f */
export const exists = (v, f) => f <= 2 * v - 4 && v <= 2 * f - 4;
/** The largest second half axis of an ellipse in a polygon around 0, if the first one has the length a and the angle t; 0 if it does not fit. @param {number[][]} K @param {number} a @param {number} t in degrees */
export const second = (K, a, t) => { let b = Infinity; const e = unit(t), n = unit(t + 90); for (const y of polar(K)) { const r = 1 - (a * dot(y, e)) ** 2, s = Math.abs(dot(y, n)); if (r < -1e-9) return 0; if (s > 1e-9) b = Math.min(b, Math.sqrt(Math.max(r, 0)) / s); } return b; };
/** A plane in the space of dimension n: the n points in which the coordinates of the space become the products. Kind 'c' is spanned by two axes, 'b' gives the regular polygon, a number gives an arbitrary plane. @param {number} n @param {string} kind @param {number} seed @returns {Pt[]} */
export function plane2(n, kind, seed) {
  if (kind === 'c') return range(0, n - 1).map((i) => [+(i === 0), +(i === 1)]); if (kind === 'b') return range(0, n - 1).map((i) => { const u = unit((180 * i) / n), s = Math.sqrt(2 / n); return [s * u[0], s * u[1]]; });
  let x = 7 + 131 * seed; const next = () => { x = (x * 16807) % 2147483647; return x / 2147483647; }, normal = () => Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next()); for (let i = 0; i < 5; i++) next();
  const u = range(1, n).map(normal), w = range(1, n).map(normal), len = (/** @type {number[]} */ a) => Math.sqrt(a.reduce((s, t) => s + t * t, 0)), l = len(u), e = u.map((t) => t / l), c = e.reduce((s, t, i) => s + t * w[i], 0), r = w.map((t, i) => t - c * e[i]), m = len(r); return e.map((t, i) => [t, r[i] / m]);
}
/** The section of the cube with the sides from -1 to 1 by a plane, and the quotient of its largest and smallest radius. @param {Pt[]} v */
export function section(v) { const K = hull(v.flatMap((p) => [p, [-p[0], -p[1]]])), S = polar(K), big = Math.max(...S.map((p) => Math.hypot(...p))), small = 1 / Math.max(...K.map((p) => Math.hypot(...p))); return { S, big, small, ratio: big / small }; }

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
const UP = /** @type {Record<string, string>} */ ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }), high = (/** @type {number} */ e) => [...String(e)].map((c) => UP[c]).join(''), pow = (/** @type {string} */ x, /** @type {number} */ e) => (!e ? '' : e === 1 ? x : x + high(e));
/** A sum of terms as text. @param {[string, number][]} l */
const terms = (l) => l.map(([m, c], i) => `${c < 0 ? '−' : i ? '+' : ''}${c < 0 || i ? (i ? ' ' : '') : ''}${Math.abs(c) === 1 && m ? '' : Math.abs(c)}${m}`).join(' ') || '0';
const poly = (/** @type {Poly} */ p, /** @type {string} */ x) => terms([...p].sort((a, b) => a[0] - b[0]).map(([e, c]) => [pow(x, e), c]));
/** A part of a closed curve from the time a to the time b. @param {Curve} K @param {number} a @param {number} b @param {Pt} o @returns {Pt[]} */
const part = (K, a, b, o) => range(0, Math.max(2, Math.round(b - a))).map((i, _, l) => { const t = (((a + ((b - a) * i) / (l.length - 1)) % M) + M) % M, k = Math.floor(t), u = K.P[k], v = K.P[(k + 1) % M]; return /** @type {Pt} */ ([o[0] + u[0] + (t - k) * (v[0] - u[0]), o[1] + u[1] + (t - k) * (v[1] - u[1])]); });
const GAP = 8;
/** The time that the curve needs from a crossing to the distance r. @param {Curve} K @param {number} t @param {number} dir @param {number} r */
const away = (K, t, dir, r) => { const z = part(K, t, t + 0.001, [0, 0])[0]; let s = 0; while (s < 60) { s += 0.5; const q = part(K, t + dir * s, t + dir * s + 0.001, [0, 0])[0]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) >= r) break; } return s; };
/** The arcs of a diagram with gaps at the lower passages; 2 in the list makes a double point. @param {any} P @param {Curve} K @param {number[]} over @param {Pt} o @param {(arc: number) => string} color */
const diagram = (P, K, over, o, color) => K.order.forEach((e, k) => { const f = K.order[(k + 1) % K.order.length], b = f.t + (k === K.order.length - 1 ? M : 0), low = (/** @type {{ i: number, w: number }} */ x) => over[x.i] !== 2 && over[x.i] !== x.w; P.path(part(K, e.t + (low(e) ? away(K, e.t, 1, GAP) : 0), b - (low(f) ? away(K, f.t, -1, GAP) : 0), o), { stroke: paint(color(k)), 'stroke-width': 3.4, fill: 'none', 'pointer-events': 'none' }); });
/** An arrow head on a curve, to show the direction. @param {any} P @param {Curve} K @param {Pt} o @param {number} t */
const heading = (P, K, o, t) => { const [a, b] = [part(K, t, t + 0.001, o)[0], part(K, t + 3, t + 3.001, o)[0]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; P.path([[a[0] + 6 * u[0], a[1] + 6 * u[1]], [a[0] - 5 * u[0] + 5 * u[1], a[1] - 5 * u[1] - 5 * u[0]], [a[0] - 5 * u[0] - 5 * u[1], a[1] - 5 * u[1] + 5 * u[0]]], { close: 1, fill: paint('ink'), stroke: 'none', 'pointer-events': 'none' }); };
/** The places at which one can tap the crossings. @param {any} P @param {Curve} K @param {Pt} o @param {(i: number) => string} say @param {(i: number) => void} act */
const taps = (P, K, o, say, act) => K.X.forEach((c, i) => { const z = /** @type {Pt} */ ([o[0] + c.z[0], o[1] + c.z[1]]); ring(P, z, 15, { fill: 'none', stroke: paint('mute'), 'stroke-dasharray': '3 3', 'pointer-events': 'none' }); P.tap(`x${i}`, say(i), false, corners(z[0] - 15, z[1] - 15, 30, 30), () => act(i)); });
const ZERO = /** @type {Pt} */ ([0, 0]), signs = (/** @type {number} */ n) => (n > 0 ? `+${n}` : neg(n));

export const FIGURES = {
  // A line through a point.
  line: {
    height: 300, last: 250,
    desc: 'A convex polygon, a point that can be moved, and a line through the point that can be turned.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 40, K = /** @type {Pt[]} */ ([[-2, -1], [0, -2], [2, -1], [1, 1.5], [-1.5, 1.5]]), T = slider(fig, 'cv-t', 2, () => change()); let z = /** @type {Pt} */ ([0, 0]); const change = () => { goals.update(); draw(); }, at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]), side = () => { const n = unit(15 * T.v + 90), v = K.map((p) => dot(p, n) - dot(z, n)); return [Math.min(...v), Math.max(...v)]; }, cuts = () => side()[0] < -1e-9 && side()[1] > 1e-9, touches = () => !cuts() && (side()[0] > -1e-9 && side()[0] < 1e-9 || Math.abs(side()[1]) < 1e-9), place = () => { const d = K.map((p, i) => { const q = K[(i + 1) % 5]; return det([q[0] - p[0], q[1] - p[1]], [z[0] - p[0], z[1] - p[1]]); }), m = Math.min(...d); return m > 1e-9 ? 'inside' : m > -1e-9 ? 'on the border' : 'outside'; };
      function draw() {
        T.show(`${15 * T.v}°`); fig.clear(); frame(P, 142, 126); P.path(K.map(at), { close: 1, fill: wash('blue', 28), stroke: paint('blue'), 'stroke-width': 2.2 }); const u = unit(15 * T.v), w = at(z), c = cuts() ? 'pink' : 'green', ends = [1, -1].map((s) => { const t = Math.min(...[0, 1].map((i) => (Math.abs(u[i]) < 1e-9 ? Infinity : ((i ? 126 : 142) - s * Math.sign(u[i]) * w[i]) / Math.abs(u[i])))); return /** @type {Pt} */ ([w[0] + s * t * u[0], w[1] + s * t * u[1]]); }); P.path(ends, { stroke: paint(c), 'stroke-width': 2.4 });
        P.drag('p', 'the point', w, { step: U / 2, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at([clamp(z[0] + d[0] / 2, -3, 3), clamp(z[1] + d[1] / 2, -2.5, 2.5)]), say: () => `(${neg(z[0])}, ${neg(z[1])}), ${place()}` }, (/** @type {Pt} */ q) => { const n = /** @type {Pt} */ ([clamp(Math.round(q[0] / 20) / 2, -3, 3), clamp(Math.round(q[1] / 20) / 2, -2.5, 2.5)]); if (n[0] === z[0] && n[1] === z[1]) return; z = n; change(); });
        const l = lines(fig, 312); l(48, `the point is ${place()}`, bold('yellow')); l(84, cuts() ? 'the line cuts the body' : touches() ? 'the line touches the body' : 'the line misses the body', bold(c));
      }
      const start = () => { z = [0, 0]; T.v = 2; };
      const goals = fig.goals({
        state: () => [T.v, ...z],
        targets: [
          { goal: 'Put the point outside, and find a line through it that misses the body.', setup: start, check: () => (place() !== 'outside' ? `the point is ${place()}.` : cuts() ? 'the line cuts the body.' : !touches() || 'the line still touches the body.'), hint: 'Turn the line slowly.', why: 'For each point outside there is such a line. If we move it a little toward the body, it separates the point from the body.' },
          { goal: 'Put the point on the border, and find a line through it that does not cut the body.', setup: start, check: () => (place() !== 'on the border' ? `the point is ${place()}.` : !cuts() || 'the line cuts the body.'), hint: 'Try a corner. There many lines work.', why: 'The body lies on one side of this line. We call it a supporting line. Each point of the border has one, and a corner has many.' },
          { goal: 'Put the point inside, and find a line through it that does not cut the body.', setup: start, impossible: true, check: () => (place() !== 'inside' ? `the point is ${place()}.` : 'the line cuts the body.'), why: 'There is a small disk around the point that lies in the body. Each line through the point goes into this disk on both sides.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do the values determine the body?
  support: {
    height: 300, last: 250,
    desc: 'A blue square that stands on a corner, and a yellow polygon with five movable points. Lines touch both bodies in four or in eight directions.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 28, B = /** @type {Pt[]} */ ([[3, 0], [0, 3], [-3, 0], [0, -3]]), Z0 = [[2, 1], [-1, 2], [-2, -1], [1, -2], [0, 0]]; let z = Z0.map((p) => [...p]), k = '4'; const change = () => { goals.update(); draw(); }, show = fig.choice('cv-n', () => k, (/** @type {string} */ v) => { k = v; change(); }), at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]), K = () => hull(z), D = (/** @type {string} */ m) => range(0, +m - 1).map((i) => unit((360 / +m) * i)), same = (/** @type {string} */ m) => D(m).filter((u) => Math.abs(support(K(), u) - support(B, u)) < 1e-9).length, equal = () => K().length === 4 && K().every((p) => B.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9));
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); const L = (/** @type {Pt} */ u, /** @type {number} */ h, /** @type {string} */ c) => { const w = 1.1, p = [h * u[0], h * u[1]]; P.path([at([p[0] - w * u[1], p[1] + w * u[0]]), at([p[0] + w * u[1], p[1] - w * u[0]])], { stroke: paint(c), 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }); };
        P.path(B.map(at), { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 2 }); P.path(K().map(at), { close: 1, fill: wash('yellow', 18), stroke: paint('yellow'), 'stroke-width': 2.2 }); for (const u of D(k)) { const h = support(K(), u), g = support(B, u), e = Math.abs(h - g) < 1e-9; if (!e) L(u, g, 'blue'); L(u, h, e ? 'green' : 'yellow'); }
        z.forEach((p, i) => P.drag(`z${i}`, `the point ${i + 1}`, at(p), { step: U, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at([clamp(p[0] + d[0], -3, 3), clamp(p[1] + d[1], -3, 3)]), say: () => `(${neg(p[0])}, ${neg(p[1])})` }, (/** @type {Pt} */ w) => { const n = [clamp(Math.round(w[0] / U), -3, 3), clamp(Math.round(w[1] / U), -3, 3)], y = z.map((q, j) => (j === i ? n : q)); if (String(n) === String(p) || hull(y).length < 3) return; z = y; change(); }));
        const l = lines(fig, 312); l(48, `${k} directions`); l(84, `equal values: ${same(k)} of ${k}`, bold(same(k) === +k ? 'green' : 'yellow')); l(120, equal() ? 'the bodies are equal' : 'the bodies are different', BOLD);
      }
      const start = () => { z = Z0.map((p) => [...p]); k = '4'; };
      const goals = fig.goals({
        state: () => [+k, ...z.flat()],
        targets: [
          { goal: 'Make a different body with the same values in the four directions.', setup: start, check: () => (k !== '4' ? 'take four directions.' : same('4') < 4 ? `only ${same('4')} of the four values are equal.` : !equal() || 'the two bodies are equal.'), hint: 'The yellow body has to reach the four outer lines.', why: 'Four numbers are not enough. They only say in which box the body lies.' },
          { goal: 'Make a body that has the same values in all eight directions.', setup: start, check: () => (k !== '8' ? 'take eight directions.' : same('8') === 8 || `only ${same('8')} of the eight values are equal.`), hint: 'Use the corners of the blue square.', why: 'The four new lines are the sides of the blue square. So the yellow body lies in it and reaches all its corners.' },
          { goal: 'Make a different body that has the same values in all eight directions.', setup: start, impossible: true, check: () => (k !== '8' ? 'take eight directions.' : same('8') < 8 ? `only ${same('8')} of the eight values are equal.` : 'the two bodies are equal.'), why: 'The four new lines keep the body inside the blue square. To reach the four old lines it needs all corners of the square. So it is the square.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Adding two bodies.
  sum: {
    height: 300, last: 250,
    desc: 'The sum of a square and a second body. Sides that come from the square are blue, those from the second body yellow, common ones green.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 36, S = slider(fig, 'cv-s', 2, () => change()); let k = 'disk'; const change = () => { goals.update(); draw(); }, show = fig.choice('cv-b', () => k, (/** @type {string} */ v) => { k = v; change(); }), A = SHAPES.square, s = () => S.v / 4, B = () => SHAPES[k], M = () => mix(A, 1, B(), s()), b2 = () => (k === 'rod' ? 0 : k === 'disk' ? Math.PI : area(B())), total = () => (k === 'disk' ? 4 + 8 * s() + Math.PI * s() ** 2 : area(M()));
      function draw() {
        show(); S.show(dec(s(), 2)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]), K = M(), dir = (/** @type {number[][]} */ Q) => Q.map((p, i) => { const q = Q[(i + 1) % Q.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; }), has = (/** @type {number[][]} */ Q, /** @type {number[]} */ u) => dir(Q).some((v) => Math.hypot(v[0] - u[0], v[1] - u[1]) < 1e-6);
        P.path(K.map(at), { close: 1, fill: wash('mute', 14), stroke: 'none' }); P.path(A.map(at), { close: 1, fill: wash('blue', 26), stroke: paint('blue'), 'stroke-width': 1.2 }); const D = dir(K); K.forEach((p, i) => { const a = has(A, D[i]), b = S.v > 0 && has(B(), D[i]) ; P.path([at(p), at(K[(i + 1) % K.length])], { stroke: paint(a && b ? 'green' : a ? 'blue' : 'yellow'), 'stroke-width': 3 }); });
        const l = lines(fig, 312), v = 2 * s() * ((total() - 4 - s() ** 2 * b2()) / (2 * s() || 1)); l(48, `area of the sum: ${dec(total(), 2)}`, BOLD); l(84, 'square: 4', bold('blue')); l(108, `second body: ${dec(s() ** 2 * b2(), 2)}`, bold('yellow')); l(132, `mixed part: ${dec(v, 2)}`, bold('green'));
      }
      const start = () => { k = 'disk'; S.v = 2; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), S.v],
        targets: [
          { goal: 'Make the sum exactly four times as large as the square.', setup: start, check: () => (Math.abs(total() - 16) < 1e-6 || `the area is $${dec(total(), 2)}$.`), hint: 'Add the square to itself.', why: 'The square plus itself is a square with sides that are twice as long.' },
          { goal: 'Take a second body with the area $0$, and make the sum at least twice as large as the square.', setup: start, check: () => (b2() ? 'this body has an area.' : total() >= 8 - 1e-9 || `the area is $${dec(total(), 2)}$.`), why: 'The whole growth is the mixed part. It sees the width of the square in the direction across the rod.' },
          { goal: 'Add a second body with $s\\gt0$, and get less than the sum of the two areas.', setup: start, impossible: true, check: () => (S.v === 0 ? 'take $s\\gt0$.' : 'the mixed part is not negative.'), why: 'The mixed part is never negative. For example, we can place both bodies in the sum next to each other without an overlap.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The root of the area.
  mean: {
    height: 300, last: 250,
    desc: 'On the left a body between two bodies A and B. On the right the root of its area as a curve over t, and the straight line between the two ends.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'cv-m', 0, () => change()), PAIR = /** @type {Record<string, string[]>} */ ({ sd: ['square', 'disk'], ss: ['square', 'small'], tt: ['up', 'down'], bb: ['flat', 'tall'] }); let k = 'sd'; const change = () => { goals.update(); draw(); }, show = fig.choice('cv-p', () => k, (/** @type {string} */ v) => { k = v; change(); }), body = (/** @type {number} */ t) => mix(SHAPES[PAIR[k][0]], 1 - t, SHAPES[PAIR[k][1]], t), root = (/** @type {number} */ t) => Math.sqrt(area(body(t))), t = () => T.v / 10, chord = (/** @type {number} */ x) => (1 - x) * root(0) + x * root(1), gap = () => root(t()) - chord(t());
      function draw() {
        show(); T.show(dec(t(), 1)); fig.clear(); frame(P, 142, 126); P.path(body(t()).map((p) => /** @type {Pt} */ ([-78 + 28 * p[0], 28 * p[1]])), { close: 1, fill: wash('green', 28), stroke: paint('green'), 'stroke-width': 2.2 }); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([10 + 118 * x, -100 + 88 * y]); P.path([at(0, 2.45), at(0, 0), at(1, 0)], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([at(0, chord(0)), at(1, chord(1))], { stroke: paint('blue'), 'stroke-width': 2, 'stroke-dasharray': '5 4' }); P.path(range(0, 40).map((i) => at(i / 40, root(i / 40))), { stroke: paint('yellow'), 'stroke-width': 2.6, fill: 'none' }); P.dot(at(t(), chord(t())), 4, paint('blue')); P.dot(at(t(), root(t())), 5, paint('yellow')); P.text(at(0, 0), 't = 0', { ...SMALL, 'font-size': 13 }, 14, 18); P.text(at(1, 0), '1', { ...SMALL, 'font-size': 13 }, 0, 18);
        const l = lines(fig, 312); l(48, `root of the area: ${dec(root(t()), 2)}`, bold('yellow')); l(72, `straight line: ${dec(chord(t()), 2)}`, bold('blue')); l(108, `difference: ${dec(Math.abs(gap()) < 5e-4 ? 0 : gap(), 3)}`, BOLD);
      }
      const start = () => { k = 'sd'; T.v = 0; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), k.charCodeAt(1), T.v],
        targets: [
          { goal: 'Find two bodies and a $t$ between $0$ and $1$ for which both values are equal.', setup: start, check: () => (T.v === 0 || T.v === 10 ? 'take a $t$ between $0$ and $1$.' : Math.abs(gap()) < 1e-6 || 'the curve lies above the straight line.'), hint: 'Take two bodies of the same shape.', why: 'Both bodies are squares. Then the body between them is a square too, and its side changes evenly.' },
          { goal: 'Find a body whose root is more than twice as large as the value on the straight line.', setup: start, check: () => (root(t()) > 2 * chord(t()) || `the quotient is $${dec(root(t()) / chord(t()), 2)}$.`), hint: 'Take two thin bodies that are very different.', why: 'A flat box and a tall box, each with the area $1$. In the middle we get a large square.' },
          { goal: 'Find two bodies and a $t$ for which the root lies below the straight line.', setup: start, impossible: true, check: () => 'the root is not below the line.', why: 'The inequality of Brunn and Minkowski forbids it, for all pairs of bodies and not only for these four.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which numbers are possible?
  count: {
    height: 300, last: 250,
    desc: 'A grid of numbers: across the number of corners, up the number of faces. Yellow points belong to a polytope.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 25, at = (/** @type {number} */ v, /** @type {number} */ f) => /** @type {Pt} */ ([-100 + U * (v - 4), -84 + U * (f - 4)]), NAMES = /** @type {Record<string, string>} */ ({ '4,4': 'the tetrahedron', '5,5': 'the pyramid over a square', '6,5': 'the prism over a triangle', '5,6': 'two tetrahedra, glued', '8,6': 'like the cube', '6,8': 'like the octahedron', '6,6': 'like the pyramid over a pentagon' }); let z = [6, 6]; const change = () => { goals.update(); draw(); }, E = () => z[0] + z[1] - 2, ok = () => exists(z[0], z[1]);
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const v of range(4, 12)) { P.text([at(v, 4)[0], -110], String(v), { ...SMALL, 'font-size': 13 }, 0, 4); if (v < 13) P.text([-126, at(4, v)[1]], String(v), { ...SMALL, 'font-size': 13 }, 0, 4); for (const f of range(4, 12)) if (exists(v, f)) P.dot(at(v, f), 5, paint('yellow')); else P.dot(at(v, f), 2.5, paint('mute')); }
        P.drag('z', 'the numbers of corners and faces', at(z[0], z[1]), { step: 1, r: 9, color: paint(ok() ? 'green' : 'pink'), ok: () => true, by: (/** @type {Pt} */ d) => at(clamp(z[0] + d[0], 4, 12), clamp(z[1] + d[1], 4, 12)), say: () => `${z[0]} corners, ${z[1]} faces, ${ok() ? 'possible' : 'not possible'}` }, (/** @type {Pt} */ w) => { const n = [clamp(Math.round((w[0] + 100) / U) + 4, 4, 12), clamp(Math.round((w[1] + 84) / U) + 4, 4, 12)]; if (n[0] === z[0] && n[1] === z[1]) return; z = n; change(); });
        const l = lines(fig, 312); l(48, `corners V = ${z[0]}`); l(72, `faces F = ${z[1]}`); l(96, `edges E = ${E()}`, BOLD); l(132, ok() ? 'there is a polytope' : 'there is no polytope', bold(ok() ? 'green' : 'pink')); if (ok() && NAMES[String(z)]) l(156, NAMES[String(z)]);
      }
      const start = () => { z = [6, 6]; };
      const goals = fig.goals({
        state: () => [...z],
        targets: [
          { goal: 'Find a polytope with $12$ edges and only triangles as faces.', setup: start, check: () => (E() !== 12 ? `here $E=${E()}$.` : !ok() ? 'there is no such polytope.' : 3 * z[1] === 24 || 'some faces have more than three sides.'), hint: 'If all faces are triangles, then $3F=2E$.', why: 'An example is the octahedron, with $V=6$ and $F=8$. The cube has the same number of edges, with $V=8$ and $F=6$.' },
          { goal: 'Find a polytope with $9$ corners and exactly three edges at each corner.', setup: start, impossible: true, check: () => (z[0] !== 9 ? `here $V=${z[0]}$.` : !ok() ? 'there is no such polytope.' : 'at some corner more than three edges meet.'), why: 'If three edges meet at each corner, then $3V=2E$. So $V$ is even.' },
          { goal: 'Find a polytope with $7$ edges.', setup: start, impossible: true, check: () => (E() !== 7 ? `here $E=${E()}$.` : 'there is no such polytope.'), why: 'We need $V+F=9$, so $V=4$ or $F=4$. But only the tetrahedron has four corners, and only it has four faces. It has six edges.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The largest ellipse.
  john: {
    height: 300, last: 250,
    desc: 'A square or a rhombus with an ellipse in it. The first axis can be chosen, the second one is as long as possible.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'cv-a', 2, () => change()), L = slider(fig, 'cv-l', 3, () => change()), KS = /** @type {Record<string, { K: Pt[], u: number }>} */ ({ q: { K: [[-90, -90], [90, -90], [90, 90], [-90, 90]], u: 90 }, r: { K: [[130, 0], [0, 78], [-130, 0], [0, -78]], u: 130 / Math.SQRT2 } }); let k = 'q'; const change = () => { goals.update(); draw(); }, show = fig.choice('cv-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), a = () => (KS[k].u * (L.v + 3)) / 10, b = () => second(KS[k].K, a(), 15 * T.v), part = () => (Math.PI * a() * b()) / area(KS[k].K), best = () => Math.abs(part() - Math.PI / 4) < 1e-6;
      function draw() {
        show(); T.show(`${15 * T.v}°`); L.show(dec(a() / 90, 2)); fig.clear(); frame(P, 142, 126); P.path(KS[k].K, { close: 1, fill: wash('blue', 20), stroke: paint('blue'), 'stroke-width': 2.2 }); const e = unit(15 * T.v), n = unit(15 * T.v + 90), A = a(), B = b(), at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x * e[0] + y * n[0], x * e[1] + y * n[1]]); if (B) P.path(range(0, 71).map((i) => at(A * Math.cos((Math.PI * i) / 36), B * Math.sin((Math.PI * i) / 36))), { close: 1, fill: wash(best() ? 'green' : 'yellow', 30), stroke: paint(best() ? 'green' : 'yellow'), 'stroke-width': 2.4 }); P.path([at(-A, 0), at(A, 0)], { stroke: paint(B ? 'yellow' : 'pink'), 'stroke-width': 2 });
        const l = lines(fig, 312); if (B) { l(48, `area of the body: ${dec(area(KS[k].K) / 8100, 2)}`); l(72, `area of the ellipse: ${dec((Math.PI * A * B) / 8100, 2)}`, bold(best() ? 'green' : 'yellow')); l(108, `quotient: ${dec(part(), 3)}`, BOLD); } else { l(48, 'the first axis is too long', bold('pink')); l(72, 'no ellipse fits'); }
      }
      const start = () => { k = 'q'; T.v = 2; L.v = 3; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), T.v, L.v],
        targets: [
          { goal: 'Find the largest ellipse in the square.', setup: start, check: () => (k !== 'q' ? 'take the square.' : best() || (b() ? `the quotient is only $${dec(part(), 3)}$.` : 'the first axis is too long.')), hint: 'It touches all four sides in the middle.', why: 'It is the round disk. The quotient of the areas is $\\pi/4\\approx0.785$.' },
          { goal: 'Find the largest ellipse in the rhombus.', setup: start, check: () => (k !== 'r' ? 'take the rhombus.' : best() || (b() ? `the quotient is only $${dec(part(), 3)}$.` : 'the first axis is too long.')), hint: 'Which direction is the long one?', why: 'The quotient is $\\pi/4$ again. For a linear map turns the square into the rhombus, and it takes the largest ellipse to the largest ellipse.' },
          { goal: 'Find an ellipse in the square whose quotient is larger than $0.8$.', setup: start, impossible: true, check: () => (k !== 'q' ? 'take the square.' : b() ? `the quotient is $${dec(part(), 3)}$.` : 'the first axis is too long.'), why: 'The largest one has the quotient $\\pi/4$. All other ellipses are smaller, also those with angles that the slider does not have.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A body and its polar.
  polar: {
    height: 300, last: 250,
    desc: 'A yellow polygon with six corners, symmetric about the center, and its polar body in violet. Three corners can be moved.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 42, Z0 = [[1.5, 0], [0.5, 1], [-0.5, 1.5]]; let z = Z0.map((p) => [...p]); const at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]), K = (y = z) => hull(y.flatMap((p) => [p, [-p[0], -p[1]]])), fair = (/** @type {number[][]} */ y) => { const H = K(y); return H.length > 3 && area(H) > 0.5 && polar(H).every((p) => Math.abs(p[0]) <= 3.2 && Math.abs(p[1]) <= 2.8); }, change = () => { goals.update(); draw(); }, prod = () => area(K()) * area(polar(K()));
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path(polar(K()).map(at), { close: 1, fill: wash('violet', 24), stroke: paint('violet'), 'stroke-width': 2.2 }); P.path(K().map(at), { close: 1, fill: wash('yellow', 26), stroke: paint('yellow'), 'stroke-width': 2.2 }); P.dot([0, 0], 3, paint('ink'));
        z.forEach((p, i) => { P.drag(`z${i}`, `the corner ${i + 1}`, at(p), { step: U / 2, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at([clamp(p[0] + d[0] / 2, -2, 2), clamp(p[1] + d[1] / 2, -2, 2)]), say: () => `(${neg(p[0])}, ${neg(p[1])})` }, (/** @type {Pt} */ w) => { const n = [clamp(Math.round((2 * w[0]) / U) / 2, -2, 2), clamp(Math.round((2 * w[1]) / U) / 2, -2, 2)], y = z.map((q, j) => (j === i ? n : q)); if (String(n) === String(p) || !fair(y)) return; z = y; change(); }); });
        const l = lines(fig, 312); l(48, `area of the body: ${dec(area(K()), 2)}`, bold('yellow')); l(72, `area of the polar: ${dec(area(polar(K())), 2)}`, bold('violet')); l(108, `product: ${dec(prod(), 3)}`, BOLD); l(144, `corners: ${K().length} and ${polar(K()).length}`);
      }
      const start = () => { z = Z0.map((p) => [...p]); };
      const goals = fig.goals({
        state: () => [...z.flat()],
        targets: [
          { goal: 'Get the product $8$.', setup: start, check: () => (Math.abs(prod() - 8) < 1e-9 || `the product is $${dec(prod(), 3)}$.`), hint: 'Make a body with only four corners.', why: 'Each parallelogram with this center has the product $8$. For the square with the sides $2$ it is $4\\cdot2$.' },
          { goal: 'Get the product $9$.', setup: start, check: () => (Math.abs(prod() - 9) < 1e-9 || `the product is $${dec(prod(), 3)}$.`), hint: 'Put one corner at the sum or the difference of the two others.', why: 'A linear map turns the regular hexagon into this body. Linear maps do not change the product.' },
          { goal: 'Get a product smaller than $8$.', setup: start, impossible: true, check: () => (prod() < 8 - 1e-9 || `the product is $${dec(prod(), 3)}$.`), why: 'Kurt Mahler proved in 1939 that in the plane the product of a body with a center and its polar is at least $8$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A plane through a cube.
  section: {
    height: 300, last: 250,
    desc: 'The section of a cube of dimension n by a plane, between the largest circle in it and the smallest circle around it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'cv-d', 0, () => change()), W = slider(fig, 'cv-w', 0, () => { k = 'r'; change(); }); let k = 'c'; const change = () => { goals.update(); draw(); }, show = fig.choice('cv-q', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = () => N.v + 3, X = () => section(plane2(n(), k, W.v)), off = () => 100 * (X().ratio - 1);
      function draw() {
        show(); N.show(String(n())); W.show(k === 'r' ? `number ${W.v + 1}` : 'none'); fig.clear(); frame(P, 142, 126); const { S, big, small } = X(), U = 116 / big; ring(P, ZERO, 116, { fill: 'none', stroke: paint('mute'), 'stroke-dasharray': '4 4', 'stroke-width': 1.4 }); P.path(S.map((p) => /** @type {Pt} */ ([U * p[0], U * p[1]])), { close: 1, fill: wash('yellow', 26), stroke: paint('yellow'), 'stroke-width': 2.4 }); ring(P, ZERO, U * small, { fill: 'none', stroke: paint('green'), 'stroke-width': 1.8 });
        const l = lines(fig, 312); l(48, `the section has ${S.length} sides`); l(84, `outer radius: ${dec(big, 2)}`); l(108, `inner radius: ${dec(small, 2)}`, bold('green')); l(144, `outer : inner = ${dec(big / small, 3)}`, BOLD);
      }
      const start = () => { k = 'c'; N.v = 0; W.v = 0; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), N.v, W.v],
        targets: [
          { goal: 'Find a section whose outer radius is less than $5$ percent larger than the inner one.', setup: start, check: () => (off() < 5 || `it is $${dec(off(), 1)}$ percent larger.`), hint: 'Take the best plane and a larger dimension.', why: 'The section is a regular polygon with $2n$ sides. For large $n$ it looks like a circle.' },
          { goal: 'Take $n=12$ and a plane by chance. Find one whose section has a quotient below $1.4$.', setup: start, check: () => (n() !== 12 ? 'take $n=12$.' : k !== 'r' ? 'take a plane by chance.' : X().ratio < 1.4 || `the quotient is $${dec(X().ratio, 3)}$.`), hint: 'Try several planes.', why: 'Some planes by chance give a rather round section. But for $n=12$ most of them are no rounder than a square.' },
          { goal: 'Take $n=3$ and find a section that is less than $10$ percent away from a circle.', setup: start, impossible: true, check: () => (n() !== 3 ? 'take $n=3$.' : `it is $${dec(off(), 1)}$ percent larger.`), why: 'A section through the center of the ordinary cube has at most six sides. The regular hexagon is the best one, with $15.5$ percent.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
