// ABOUTME: The figures of the page on homotopy theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/sphere-planes.mjs for the live figures.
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
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x)), sum = (/** @type {number[]} */ a) => a.reduce((s, x) => s + x, 0);
/** Where a broken line passes a height c + k with k whole: the place along the line and the direction. The corners never have such a height. @param {number[]} v @param {number} c @returns {{ t: number, h: number, sign: number }[]} */
export const hits = (v, c) => v.slice(1).flatMap((b, i) => { const a = v[i]; return range(-9, 9).map((k) => k + c).filter((h) => (a < h) !== (b < h)).map((h) => ({ t: i + (h - a) / (b - a), h, sign: b > a ? 1 : -1 })); });
/** The circle over a point of the sphere under the Hopf map: the points (z, w) with |z| = cos e, |w| = sin e and the angle f between them, projected from a pole into space. @param {number} e @param {number} f @returns {number[][]} */
export const fibre = (e, f) => range(0, 239).map((i) => { const t = (Math.PI * (i + 0.37)) / 120, w = 1 - Math.sin(e) * Math.sin(t + f); return [(Math.cos(e) * Math.cos(t)) / w, (Math.cos(e) * Math.sin(t)) / w, (Math.sin(e) * Math.cos(t + f)) / w]; });
/** The crossings of two closed polygons in space, seen from above: the place, which one is on top, and the sign. @param {number[][]} A @param {number[][]} B @returns {{ z: Pt, top: number, sign: number }[]} */
export function crossings(A, B) {
  const X = /** @type {{ z: Pt, top: number, sign: number }[]} */ ([]);
  A.forEach((a, i) => B.forEach((c, j) => {
    const b = A[(i + 1) % A.length], d = B[(j + 1) % B.length], r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], n = r[0] * q[1] - r[1] * q[0]; if (Math.abs(n) < 1e-12) return;
    const s = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / n, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / n; if (s < 0 || s >= 1 || u < 0 || u >= 1) return;
    const top = a[2] + s * (b[2] - a[2]) > c[2] + u * (d[2] - c[2]) ? 0 : 1; X.push({ z: [a[0] + s * r[0], a[1] + s * r[1]], top, sign: Math.sign(n) * (top ? -1 : 1) });
  }));
  return X;
}
/** Homotopy groups from degree 0 to 7 of the fibre, the space and the base of three fibrations. @type {Record<string, { names: string[], groups: string[][] }>} */
export const BUNDLES = {
  h: { names: ['S¹', 'S³', 'S²'], groups: [['0', 'Z', '0', '0', '0', '0', '0', '0'], ['0', '0', '0', 'Z', 'Z/2', 'Z/2', 'Z/12', 'Z/2'], ['0', '0', 'Z', 'Z', 'Z/2', 'Z/2', 'Z/12', 'Z/2']] },
  c: { names: ['Z', 'R', 'S¹'], groups: [['Z', '0', '0', '0', '0', '0', '0', '0'], ['0', '0', '0', '0', '0', '0', '0', '0'], ['0', 'Z', '0', '0', '0', '0', '0', '0']] },
  q: { names: ['S³', 'S⁷', 'S⁴'], groups: [['0', '0', '0', 'Z', 'Z/2', 'Z/2', 'Z/12', 'Z/2'], ['0', '0', '0', '0', '0', '0', '0', 'Z'], ['0', '0', '0', '0', 'Z', 'Z/2', 'Z/2', 'Z+Z/12']] },
};
/** The three arrows out of row n: groups at both ends, injective, surjective. In these fibrations each arrow from the fibre to the space is 0. @param {string} k @param {string} a @param {number} n */
export const arrowOf = (k, a, n) => { const [F, E, B] = BUNDLES[k].groups; return a === 'i' ? { from: F[n], to: E[n], inj: F[n] === '0', sur: E[n] === '0' } : a === 'p' ? { from: E[n], to: B[n], inj: true, sur: F[n - 1] === '0' } : { from: B[n], to: F[n - 1], inj: E[n] === '0', sur: true }; };
/** The group of the maps from the sphere of dimension n + k to the sphere of dimension n: rows n = 2 to 8, columns k = 0 to 6. */
export const SPHERES = [['Z', 'Z', '2', '2', '12', '2', '2'], ['Z', '2', '2', '12', '2', '2', '3'], ['Z', '2', '2', 'Z+12', '2+2', '2+2', '24+3'], ['Z', '2', '2', '24', '2', '2', '2'], ['Z', '2', '2', '24', '0', 'Z', '2'], ['Z', '2', '2', '24', '0', '0', '2'], ['Z', '2', '2', '24', '0', '0', '2']];
/** The square with a diagonal: do the numbers on the edges fit around the lower and the upper triangle? In a torus both pairs of sides point the same way; in the Klein bottle the top is turned around, in the projective plane top and left are. @param {string} k @param {number[]} v @param {number} m @returns {boolean[]} */
export const fits = (k, [a, b, c], m) => { const ok = (/** @type {number} */ x) => (m ? x % m === 0 : x === 0), t = k === 't' ? 1 : -1, l = k === 'p' ? -1 : 1; return [ok(a + b - c), ok(l * b + t * a - c)]; };
/** The powers of x that remain if y has the boundary x to the n; without y all remain. @param {number} n @param {number} top */
export const remain = (n, top) => range(0, top).filter((i) => !n || i < n);
/** @typedef {[number, number, number]} P3 */
/** A circle on the unit sphere through the lowest point. All planes contain the same tangent line; a is the angle with the tangent plane. @param {number} a @returns {P3[]} */
export const loopAt = (a) => range(0, 72).map((i) => { const f = (Math.PI * i) / 36, c = Math.sqrt(1 - 0.82 ** 2), l = [0.82, 0, c], h = [-c, 0, 0.82], s = Math.sin(a), m = [Math.cos(a) * h[0], s, Math.cos(a) * h[2]]; return /** @type {P3} */ ([0, 1, 2].map((j) => (j === 1 ? -1 : 0) + s * m[j] * (1 - Math.cos(f)) + s * l[j] * Math.sin(f))); });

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
  // Two maps in a square.
  slide: {
    height: 300, last: 250,
    desc: 'A rectangle with two smaller ones in it, f and g. Outside of them the map is constant. The small ones can be moved but cannot pass through each other.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 38; let k = '2', z = [[0, 1], [4, 1]]; const place = () => { z = k === '2' ? [[0, 1], [4, 1]] : [[0, 0], [4, 0]]; }, change = () => { goals.update(); draw(); }, show = fig.choice('hm-n', () => k, (/** @type {string} */ v) => { k = v; place(); change(); }), high = () => (k === '2' ? 2 : 4), free = (/** @type {number} */ i, /** @type {number[]} */ p) => { const q = z[1 - i], h = high(); return p[0] >= 0 && p[0] <= 4 && p[1] >= 0 && p[1] <= 4 - h && (Math.abs(p[0] - q[0]) >= 2 || Math.abs(p[1] - q[1]) >= h); }, swapped = () => z[0][0] >= z[1][0] + 2, stacked = () => Math.abs(z[0][0] - z[1][0]) < 2, center = (/** @type {number[]} */ p) => /** @type {Pt} */ ([(p[0] + 1 - 3) * U, (p[1] + high() / 2 - 2) * U]);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.path(corners(-3 * U, -2 * U, 6 * U, 4 * U), { close: 1, fill: wash('mute', 12), stroke: paint('ink'), 'stroke-width': 1.6 }); if (k === '1') P.path([[-3 * U, -104], [3 * U, -104]], { stroke: paint('mute'), 'stroke-width': 1.6 });
        z.forEach((p, i) => { const c = i ? 'yellow' : 'blue'; P.path(corners((p[0] - 3) * U, (p[1] - 2) * U, 2 * U, high() * U), { close: 1, fill: wash(c, 28), stroke: paint(c), 'stroke-width': 2.2 }); if (k === '1') P.path([[(p[0] - 3) * U, -104], [(p[0] - 1) * U, -104]], { stroke: paint(c), 'stroke-width': 5 }); P.text([center(p)[0], center(p)[1] + 20], 'fg'[i], { ...NUM, 'font-style': 'italic', 'font-size': 18 }, 0, 5); });
        z.forEach((p, i) => P.drag(`z${i}`, `the map ${'fg'[i]}`, center(p), { step: U, r: 7, color: paint(i ? 'yellow' : 'blue'), ok: () => true, by: (/** @type {Pt} */ d) => { const w = [p[0] + Math.sign(d[0]), p[1] + Math.sign(d[1])]; return center(free(i, w) ? w : p); }, say: () => `column ${p[0] + 1}, row ${p[1] + 1}` }, (/** @type {Pt} */ w) => {
          const t = [clamp(Math.round(w[0] / U + 2), 0, 4), clamp(Math.round(w[1] / U + 2 - high() / 2), 0, 4 - high())], old = String(z[i]); let c = z[i];
          for (let j = 0; j < 12; j++) { const n = [[c[0] + Math.sign(t[0] - c[0]), c[1]], [c[0], c[1] + Math.sign(t[1] - c[1])]].find((x) => String(x) !== String(c) && free(i, x)); if (!n) break; c = n; }
          if (String(c) !== old) { z[i] = c; change(); }
        }));
        const l = lines(fig, 312); l(48, stacked() ? (z[0][1] > z[1][1] ? 'f is above g' : 'g is above f') : swapped() ? 'first g, then f' : 'first f, then g', BOLD); l(84, k === '2' ? 'two directions to move in' : 'only one direction to move in'); l(108, 'outside: always the base point', { ...START, 'font-size': 14 });
      }
      const start = () => { k = '2'; place(); };
      const goals = fig.goals({
        state: () => [+k, ...z.flat()],
        targets: [
          { goal: 'Let $f$ and $g$ change places.', setup: start, check: () => (k !== '2' ? 'take a map from the square.' : swapped() || '$f$ is not on the right of $g$ yet.'), hint: 'Go around the other one.', why: 'Each position is a map from the square, and moving is a homotopy. So first $f$ and then $g$ gives the same class as first $g$ and then $f$.' },
          { goal: 'Put $f$ directly above or below $g$, in the same columns.', setup: start, check: () => (k !== '2' ? 'take a map from the square.' : z[0][0] === z[1][0] || 'they are not in the same columns.'), why: 'We can also join two maps one above the other. This gives the same class as side by side.' },
          { goal: 'Take a map from the interval, and let $f$ and $g$ change places.', setup: start, impossible: true, check: () => (k !== '1' ? 'take a map from the interval.' : '$g$ is in the way.'), why: 'On a line nobody can go around the other one. This is why $\\pi_1$ need not be commutative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A map from the circle to itself.
  degree: {
    height: 300, last: 250,
    desc: 'The graph of a map from the circle to the circle, drawn as a broken line that counts full turns. Marks show where the map meets a chosen point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), X = (/** @type {number} */ t) => -112 + 40 * t, Y = (/** @type {number} */ v) => 66 * (v - 0.5), V0 = [0, 0, 0.5, 0.5, 1, 1, 1]; let v = [...V0], c = '1'; const change = () => { goals.update(); draw(); }, show = fig.choice('hm-c', () => c, (/** @type {string} */ x) => { c = x; change(); }), H = () => hits(v, +c / 4), deg = () => v[6];
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); for (const i of range(-1, 2)) { P.path([[-112, Y(i)], [128, Y(i)]], { stroke: paint('line') }); P.text([-127, Y(i)], neg(i), { ...SMALL, 'font-size': 13 }, 0, 4); } for (const i of range(-1, 1)) P.path([[-112, Y(i + +c / 4)], [128, Y(i + +c / 4)]], { stroke: paint('violet'), 'stroke-width': 1.4, 'stroke-dasharray': '4 4' });
        P.path(v.map((y, i) => /** @type {Pt} */ ([X(i), Y(y)])), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 }); P.dot([X(0), Y(0)], 5, paint('blue'));
        range(1, 6).forEach((i) => { const s = i === 6 ? 1 : 0.5; P.drag(`v${i}`, i === 6 ? 'the end of the line' : `the corner ${i}`, [X(i), Y(v[i])], { step: 1, r: 7, color: paint('blue'), ok: () => true, by: (/** @type {Pt} */ d) => /** @type {Pt} */ ([X(i), Y(clamp(v[i] + s * Math.sign(d[1]), -1, 2))]), say: () => `height ${neg(v[i])}` }, (/** @type {Pt} */ w) => { const y = clamp(Math.round((w[1] / 66 + 0.5) / s) * s, -1, 2); if (y !== v[i]) { v = v.map((x, j) => (j === i ? y : x)); change(); } }); });
        for (const h of H()) P.dot([X(h.t), Y(h.h)], 4.5, paint(h.sign > 0 ? 'green' : 'pink'), { 'pointer-events': 'none' });
        const l = lines(fig, 312), n = H(), up = n.filter((h) => h.sign > 0).length; l(48, `degree: ${neg(deg())}`, BOLD); l(84, n.length ? `meets the point ${n.length === 1 ? 'once' : `${n.length} times`}` : 'never meets the point'); l(108, `forward: ${up}`, bold('green')); l(132, `backward: ${n.length - up}`, bold('pink')); l(168, `${up} − ${n.length - up} = ${neg(2 * up - n.length)}`);
      }
      const start = () => { v = [...V0]; c = '1'; };
      const goals = fig.goals({
        state: () => [+c, ...v],
        targets: [
          { goal: 'Make a map of degree $1$ that meets the point three times.', setup: start, check: () => (deg() !== 1 ? `the degree is $${neg(deg())}$.` : H().length === 3 || `it meets the point ${H().length === 1 ? 'once' : `$${H().length}$ times`}.`), hint: 'Let the line go back once on its way.', why: 'Two times forward and one time backward. With signs this is still $1$.' },
          { goal: 'Make a map that never meets the point.', setup: start, check: () => (!H().length || `it meets the point ${H().length === 1 ? 'once' : `$${H().length}$ times`}.`), hint: 'The line has to end at the height where it began.', why: 'The circle without a point is an interval, and an interval can be contracted. So this map can be deformed to a constant map, and its degree is $0$.' },
          { goal: 'Make a map of degree $2$ that meets the point only once.', setup: start, impossible: true, check: () => (deg() !== 2 ? `the degree is $${neg(deg())}$.` : `it meets the point $${H().length}$ times.`), why: 'The times forward minus the times backward are always the degree. So a map of degree $2$ meets the point at least two times.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two circles in space.
  hopf: {
    height: 300, last: 250,
    desc: 'Two closed curves in space, seen from above. They are the sets of all points that the Hopf map sends to a blue and to a yellow point of the sphere.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = 42, A = slider(fig, 'hm-e', 0, () => change()), B = slider(fig, 'hm-f', 3, () => change()), change = () => { goals.update(); draw(); }, lat = () => 15 * A.v - 45, same = () => A.v === 3 && B.v === 0, curves = () => [fibre(Math.PI / 4, 0), fibre((Math.PI * (3 + A.v)) / 24, (Math.PI * B.v) / 6)], C = () => { const [a, b] = curves(); return same() ? [] : crossings(a, b); };
      function draw() {
        A.show(`${neg(lat())}°`); B.show(`${30 * B.v}°`); fig.clear(); frame(P, 142, 126); const K = curves(), X = C();
        K.forEach((q, i) => { let run = /** @type {Pt[]} */ ([]); const flush = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint(i ? 'yellow' : 'blue'), 'stroke-width': 3 }); run = []; }; for (const p of [...q, q[0]]) { if (X.some((x) => x.top !== i && Math.hypot(x.z[0] - p[0], x.z[1] - p[1]) * S < 8)) flush(); else run.push([S * p[0], S * p[1]]); } flush(); });
        for (const x of X) { const r = Math.hypot(...x.z) || 1; P.text([S * x.z[0] * (1 + 17 / (S * r)), S * x.z[1] * (1 + 17 / (S * r))], x.sign > 0 ? '+' : '−', { ...NUM, 'font-size': 17 }, 0, 6); }
        const l = lines(fig, 312); if (same()) l(48, 'the two points are the same'); else { l(48, pts(X.length, 'crossing')); l(72, `signs: ${X.map((x) => (x.sign > 0 ? '+' : '−')).join(' ')}`); l(108, `half of the sum: ${neg(sum(X.map((x) => x.sign)) / 2)}`, BOLD); } l(144, 'blue: over the fixed point', { ...START, 'font-size': 14 }); l(166, 'yellow: over the moving point', { ...START, 'font-size': 14 });
      }
      const start = () => { A.v = 0; B.v = 3; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Make the two circles equally large, but different.', setup: start, check: () => (A.v !== 3 ? 'the yellow circle has another size.' : !same() || 'the circles are the same.'), hint: 'The blue point lies on the equator.', why: 'Both points lie on the equator now. Their circles lie on the same ring surface and run around it next to each other.' },
          { goal: 'Move the yellow point to the point opposite to the blue one.', setup: start, check: () => (A.v === 3 && B.v === 6 || 'this is not the opposite point.'), hint: 'Opposite to a point on the equator is another point on the equator.', why: 'The two points are as far apart as possible, and the circles are still linked.' },
          { goal: 'Find two different points whose circles are not linked.', setup: start, impossible: true, check: () => (same() ? 'the two points are the same.' : 'here they are linked.'), why: 'Half of the sum of the signs is the linking number. It does not change while the two points move and stay apart. And we can move two different points into any two other ones.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The groups of three spaces.
  exact: {
    height: 300, last: 250,
    desc: 'A table with the homotopy groups of the three spaces of a fibration, from degree 0 to 7. Three arrows leave the chosen row.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'hm-d', 1, () => change()); let k = 'h', a = 'p'; const change = () => { goals.update(); draw(); }, s1 = fig.choice('hm-b', () => k, (/** @type {string} */ v) => { k = v; change(); }), s2 = fig.choice('hm-a', () => a, (/** @type {string} */ v) => { a = v; change(); }), n = () => N.v, A = () => arrowOf(k, a, n()), iso = () => A().inj && A().sur, full = () => A().from !== '0' && A().to !== '0';
      function draw() {
        s1(); s2(); N.show(String(n())); fig.clear(); frame(P, 142, 126); const { names, groups } = BUNDLES[k], X = [-78, 14, 104], Y = (/** @type {number} */ i) => -108 + 26 * i; P.path(corners(-138, Y(n()) - 12, 276, 24), { close: 1, fill: wash('mute', 16), stroke: 'none' });
        X.forEach((x, i) => { P.text([x, 108], names[i], { ...NUM, 'font-size': 16 }, 0, 5); groups[i].forEach((g, j) => P.text([x, Y(j)], g, { ...NUM, 'font-size': 13, 'font-weight': g === '0' ? 400 : 700, ...(g === '0' ? mid('mute') : {}) }, 0, 5)); }); for (const j of range(0, 7)) P.text([-126, Y(j)], String(j), { ...SMALL, 'font-size': 13 }, 0, 5);
        /** @type {[string, Pt, Pt][]} */ ([['i', [X[0] + 22, Y(n())], [X[1] - 22, Y(n())]], ['p', [X[1] + 22, Y(n())], [X[2] - 26, Y(n())]], ['d', [X[2] - 22, Y(n()) - 10], [X[0] + 20, Y(n() - 1) + 4]]]).forEach(([m, p, q]) => go(P, p, q, 0, m === a ? 'yellow' : 'mute', m === a ? 2.6 : 1.4));
        const l = lines(fig, 312); l(48, { i: 'π(fibre) → π(space)', p: 'π(space) → π(base)', d: 'π(base) → π(fibre)' }[a] ?? '', BOLD); l(72, `from ${A().from} to ${A().to}`, bold('yellow')); l(108, `injective: ${A().inj ? 'yes' : 'no'}`); l(132, `surjective: ${A().sur ? 'yes' : 'no'}`); if (iso()) l(168, 'an isomorphism', bold('green'));
      }
      const start = () => { k = 'h'; a = 'p'; N.v = 1; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), a.charCodeAt(0), N.v],
        targets: [
          { goal: 'Find an isomorphism from a group of the space to a group of the base, where the groups are not $0$.', setup: start, check: () => (a !== 'p' ? 'take the arrow from the space to the base.' : !full() ? 'one of the two groups is $0$.' : iso() || 'this is not an isomorphism.'), hint: 'Take the first fibration and a larger degree.', why: 'The groups of the circle on both sides are $0$. So $\\pi_n(S^3)\\cong\\pi_n(S^2)$ for $n\\ge3$.' },
          { goal: 'Find an isomorphism that lowers the degree, between groups that are not $0$.', setup: start, check: () => (a !== 'd' ? 'take the arrow from the base to the fibre.' : !full() ? 'one of the two groups is $0$.' : iso() || 'this is not an isomorphism.'), hint: 'In which degree does the space have the group $0$, but not the base?', why: 'Here the space has the group $0$ in this degree and in the one below. So the arrow has no kernel and hits everything.' },
          { goal: 'In the first fibration, find a degree $n\\ge3$ in which the arrow from the space to the base is not an isomorphism.', setup: start, impossible: true, check: () => (k !== 'h' ? 'take the first fibration.' : a !== 'p' ? 'take the arrow from the space to the base.' : n() < 3 ? 'take a larger degree.' : 'this is an isomorphism.'), why: 'The neighbors of this arrow are $\\pi_n(S^1)$ and $\\pi_{n-1}(S^1)$. For $n\\ge3$ both are $0$, in every degree and not only in this table.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Spheres on a line.
  balloons: {
    height: 300, last: 250,
    desc: 'A line with a sphere at each whole number, and below it a circle with one sphere. Each sphere carries a number.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), V0 = [0, 0, 0, 1, 0, 0, 0]; let k = 'c', v = [...V0]; const change = () => { goals.update(); draw(); }, show = fig.choice('hm-x', () => k, (/** @type {string} */ x) => { k = x; v = [...V0]; change(); }), used = () => v.filter(Boolean).length, total = () => sum(v);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ i) => 38 * (i - 3), one = k === 's'; if (!one) P.path([[-142, 30], [142, 30]], { stroke: paint('ink'), 'stroke-width': 2 });
        for (const i of one ? [3] : range(0, 6)) { ring(P, [X(i), 48], 17, { fill: v[i] ? wash('yellow', 35) : 'var(--inset)', stroke: paint(v[i] ? 'yellow' : 'mute'), 'stroke-width': 2 }); P.text([X(i), 48], neg(v[i]), NUM, 0, 5); if (!one) P.dot([X(i), 30], 3, paint('ink')); P.tap(`b${i}`, `the sphere ${i + 1} has the number ${neg(v[i])}: take the next number`, false, corners(X(i) - 18, 30, 36, 36), () => { v = v.map((x, j) => (j === i ? (x === 2 ? -2 : x + 1) : x)); change(); }); }
        go(P, [0, 18], [0, -34], 0, 'mute', 1.6); if (!one) ring(P, [-24, -66], 24, { fill: 'none', stroke: paint('ink'), 'stroke-width': 2 }); const z = /** @type {Pt} */ ([one ? 0 : 24, -66]); ring(P, z, 23.9, { fill: total() ? wash('green', 35) : 'var(--inset)', stroke: paint(total() ? 'green' : 'mute'), 'stroke-width': 2 }); P.text(z, neg(total()), { ...NUM, 'font-size': 17 }, 0, 6); if (!one) P.dot([0, -66], 4, paint('ink'));
        const l = lines(fig, 312); l(48, 'above: an element of π₂'); l(72, used() ? `${pts(used(), 'number')} different from 0` : 'the element 0', bold(used() ? 'yellow' : 'ink')); l(108, 'below: its image in H₂'); l(132, `sum: ${neg(total())}`, bold(total() ? 'green' : 'ink'));
      }
      const start = () => { k = 'c'; v = [...V0]; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), ...v],
        targets: [
          { goal: 'Find an element that is not $0$ above, but is $0$ in homology.', setup: start, check: () => (!used() ? 'above there is $0$.' : total() === 0 || `the sum is $${neg(total())}$.`), hint: 'Use a positive and a negative number.', why: 'Homology cannot see at which place of the line a sphere sits. It knows only the sum.' },
          { goal: 'Get the sum $2$ with three spheres or more.', setup: start, check: () => (total() !== 2 ? `the sum is $${neg(total())}$.` : used() >= 3 || 'you use fewer than three spheres.'), why: 'Many elements above have the same image in homology.' },
          { goal: 'Take the sphere without the circle, and find an element that is not $0$ above, but is $0$ in homology.', setup: start, impossible: true, check: () => (k !== 's' ? 'take the sphere alone.' : !used() ? 'above there is $0$.' : `the sum is $${neg(total())}$.`), why: 'Without the circle there is only one sphere above. Then the sum is the number itself, and nothing gets lost.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can the map be filled in?
  extend: {
    height: 300, last: 250,
    desc: 'A square with a diagonal whose sides are glued in pairs. Each edge has a number: how often its image goes around. A triangle is green if the map can be filled in there.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = 78; let k = 't', m = 'z', v = [1, 0, 0]; const change = () => { goals.update(); draw(); }, s1 = fig.choice('hm-s', () => k, (/** @type {string} */ x) => { k = x; change(); }), s2 = fig.choice('hm-g', () => m, (/** @type {string} */ x) => { m = x; v = v.map((y) => (x === '2' ? Math.abs(y) % 2 : y)); change(); }), F0 = () => fits(k, v, m === '2' ? 2 : 0), good = () => F0().every(Boolean);
      function draw() {
        s1(); s2(); fig.clear(); frame(P, 142, 126); const q = /** @type {Pt[]} */ ([[-R, -R], [R, -R], [R, R], [-R, R]]), f = F0(); [[0, 1, 2], [0, 3, 2]].forEach((t, i) => P.path(t.map((j) => q[j]), { close: 1, fill: wash(f[i] ? 'green' : 'pink', 24), stroke: 'none' }));
        /** @type {[number, number, number, number, number][]} */ ([[0, 1, 0, 0, -20], k === 't' ? [3, 2, 0, 0, 20] : [2, 3, 0, 0, 20], [1, 2, 1, 22, 0], k === 'p' ? [3, 0, 1, -22, 0] : [0, 3, 1, -22, 0], [0, 2, 2, 0, 0]]).forEach(([a, b, e, dx, dy]) => { const c = ['blue', 'yellow', 'violet'][e], d = [(q[b][0] - q[a][0]) / (2 * R), (q[b][1] - q[a][1]) / (2 * R)], h = /** @type {Pt} */ ([(q[a][0] + q[b][0]) / 2, (q[a][1] + q[b][1]) / 2]), w = /** @type {Pt} */ ([h[0] + 16 * d[0], h[1] + 16 * d[1]]), g = /** @type {Pt} */ ([h[0] + 2 * d[0], h[1] + 2 * d[1]]); P.path([q[a], q[b]], { stroke: paint(c), 'stroke-width': 2.8 }); go(P, g, w, -4, c, 2.8); if (e < 2) P.text([h[0] + dx, h[1] + dy], 'ab'[e], { ...NUM, 'font-style': 'italic', 'font-size': 17 }, 0, 5); else P.text([22, 2], 'c', { ...NUM, 'font-style': 'italic', 'font-size': 17 }, 0, 5); });
        /** @type {[string, Pt][]} */ ([['blue', [-40, -R]], ['yellow', [R, -40]], ['violet', [-38, -38]]]).forEach(([c, z], i) => { ring(P, z, 14, { fill: 'var(--inset)', stroke: paint(c), 'stroke-width': 2 }); P.text(z, neg(v[i]), NUM, 0, 5); P.tap(`e${i}`, `the edge ${'abc'[i]} has the number ${neg(v[i])}: take the next number`, false, corners(z[0] - 16, z[1] - 16, 32, 32), () => { v = v.map((x, j) => (j !== i ? x : m === '2' ? 1 - x : x === 2 ? -2 : x + 1)); change(); }); });
        const l = lines(fig, 312); l(48, 'lower triangle:'); l(72, 'a + b = c', bold(f[0] ? 'green' : 'pink')); l(108, 'upper triangle:'); l(132, { t: 'b + a = c', k: 'b − a = c', p: '−b − a = c' }[k] ?? '', bold(f[1] ? 'green' : 'pink')); if (m === '2') l(168, 'only 0 and 1, with 1 + 1 = 0');
      }
      const start = () => { k = 't'; m = 'z'; v = [1, 0, 0]; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), m.charCodeAt(0), ...v],
        targets: [
          { goal: 'Fill in a map from the torus to the circle whose number $a$ is not $0$.', setup: start, check: () => (k !== 't' || m !== 'z' ? 'take the torus and the circle.' : !good() ? 'a triangle cannot be filled in.' : v[0] !== 0 || 'here $a=0$.'), hint: 'Both triangles ask for the same.', why: 'For each choice of $a$ and $b$ there is exactly one $c$ that fits. So these maps correspond to $H^1(T^2;\\mathbb Z)=\\mathbb Z^2$.' },
          { goal: 'Fill in a map from the projective plane to $K(\\mathbb Z/2,1)$ whose number $c$ is $1$.', setup: start, check: () => (k !== 'p' || m !== '2' ? 'take the projective plane and $K(\\mathbb Z/2,1)$.' : !good() ? 'a triangle cannot be filled in.' : v[2] === 1 || 'here $c=0$.'), why: 'The diagonal is a closed curve that cannot be contracted. The group $H^1(\\mathbb{RP}^2;\\mathbb Z/2)$ has two elements, and this is the one that is not $0$.' },
          { goal: 'Fill in a map from the projective plane to the circle whose number $c$ is not $0$.', setup: start, impossible: true, check: () => (k !== 'p' || m !== 'z' ? 'take the projective plane and the circle.' : !good() ? 'a triangle cannot be filled in.' : 'here $c=0$.'), why: 'The two triangles ask for $c=a+b$ and $c=-(a+b)$. So $2c=0$, and for whole numbers this means $c=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Groups of maps between spheres.
  stable: {
    height: 300, last: 250,
    desc: 'A table of the homotopy groups of spheres. The rows are the dimension n of the target, the columns the difference k of the dimensions. Green cells are stable.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'hm-r', 0, () => change()), K = slider(fig, 'hm-k', 0, () => change()), change = () => { goals.update(); draw(); }, n = () => N.v + 2, G = () => SPHERES[N.v][K.v], word = (/** @type {string} */ g) => g.split('+').map((x) => (x === 'Z' || x === '0' ? x : `Z/${x}`)).join(' + '), inf = () => G().includes('Z');
      function draw() {
        N.show(String(n())); K.show(String(K.v)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ k) => -114 + 36 * k, Y = (/** @type {number} */ i) => 88 - 29 * i; P.text([-128, 106], 'n', { ...SMALL, 'font-style': 'italic', 'font-size': 14 }, 0, 4); for (const k of range(0, 6)) P.text([X(k) + 18, 106], k ? String(k) : 'k = 0', { ...SMALL, 'font-size': 13 }, 0, 4);
        SPHERES.forEach((r, i) => { P.text([-128, Y(i) - 14], String(i + 2), { ...SMALL, 'font-size': 13 }, 0, 4); r.forEach((g, k) => { P.path(corners(X(k), Y(i) - 28, 36, 28), { close: 1, fill: i >= k ? wash('green', 20) : g.includes('Z') ? wash('yellow', 28) : 'var(--inset)', stroke: paint('line') }); P.text([X(k) + 18, Y(i) - 14], g, { ...NUM, 'font-size': g.length > 3 ? 11 : 12.5, 'font-weight': g.includes('Z') ? 700 : 400 }, 0, 4); }); }); P.path(corners(X(K.v), Y(N.v) - 28, 36, 28), { close: 1, fill: 'none', stroke: paint('ink'), 'stroke-width': 2.6 });
        const l = lines(fig, 312); l(48, `maps from dimension ${n() + K.v}`); l(72, `to dimension ${n()}`); l(108, word(G()), bold('yellow')); l(144, n() >= K.v + 2 ? 'stable: the same below' : 'not stable yet', bold(n() >= K.v + 2 ? 'green' : 'ink')); l(180, '12 means Z/12, and so on', { ...START, 'font-size': 14 });
      }
      const start = () => { N.v = 0; K.v = 0; };
      const goals = fig.goals({
        state: () => [N.v, K.v],
        targets: [
          { goal: 'Find an infinite group with $k\\gt0$.', setup: start, check: () => (K.v === 0 ? 'here $k=0$.' : inf() || 'this group is finite.'), hint: 'Look for a letter Z.', why: 'It sits in a row with an even $n$, and $k=n-1$. The next section explains why.' },
          { goal: 'Take $k=3$ and find the first row from which the group no longer changes.', setup: start, check: () => (K.v !== 3 ? 'take $k=3$.' : N.v < 3 ? 'further down the group still changes.' : N.v === 3 || 'the row above has the same group.'), why: 'From $n=k+2$ on the group is the same. Here this is $n=5$, and the stable group is $\\mathbb Z/24$.' },
          { goal: 'Find an infinite group with $k\\gt0$ and an odd $n$.', setup: start, impossible: true, check: () => (K.v === 0 ? 'here $k=0$.' : n() % 2 === 0 ? 'here $n$ is even.' : 'this group is finite.'), why: 'Serre proved in 1951 that for odd $n$ all groups with $k\\gt0$ are finite, also outside of this table.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which powers remain?
  kill: {
    height: 300, last: 250,
    desc: 'Two rows of points: the powers of x above and their products with y below. Arrows show the map d. Points that no arrow hits remain.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'hm-u', 1, () => change()), E = slider(fig, 'hm-y', 1, () => change()), change = () => { goals.update(); draw(); }, x = () => 2 * D.v, e = () => (E.v ? E.v + 1 : 0), y = () => x() * e() - 1, left = () => remain(e(), 6), SUP = '⁰¹²³⁴⁵⁶';
      const pow = (/** @type {number} */ i) => (i === 0 ? '1' : i === 1 ? 'x' : `x${SUP[i]}`);
      function draw() {
        D.show(String(x())); E.show(e() ? `dy = ${pow(e())}` : 'no y'); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ i) => -120 + 40 * i, on = left();
        if (e()) for (const i of range(0, 6 - e())) { go(P, [X(i), -48], [X(i + e()), 38], 15, 'pink', 2); P.text([X(i), -62], i ? `${pow(i)}y` : 'y', { ...NUM, 'font-style': 'italic' }, 0, 5); } for (const i of range(0, 6)) { const s = on.includes(i); ring(P, [X(i), 52], 15, { fill: s ? wash('green', 35) : 'var(--inset)', stroke: paint(s ? 'green' : 'mute'), 'stroke-width': s ? 2 : 1.2 }); P.text([X(i), 52], pow(i), { ...NUM, 'font-style': i ? 'italic' : 'normal' }, 0, 5); P.text([X(i), 86], String(i * x()), { ...SMALL, 'font-size': 13 }, 0, 4); } P.text([-104, 108], 'degree', { ...SMALL, 'font-size': 13 }, 0, 4);
        const l = lines(fig, 312); l(48, e() ? `degree of y: ${y()}` : 'only x, no y', bold(e() ? 'pink' : 'ink')); l(84, e() ? `${on.length} powers remain` : 'all powers remain', bold('green')); l(120, 'infinite homotopy groups:'); l(144, e() ? `in the degrees ${x()} and ${y()}` : `only in the degree ${x()}`);
      }
      const start = () => { D.v = 1; E.v = 1; };
      const goals = fig.goals({
        state: () => [D.v, E.v],
        targets: [
          { goal: 'Make a model of the sphere $S^4$: only $1$ and $x$ remain, and $x$ has the degree $4$.', setup: start, check: () => (D.v !== 2 ? `here $x$ has the degree $${x()}$.` : e() === 2 || (e() ? `here $${left().length}$ powers remain.` : 'here all powers remain.')), hint: 'Hit $x^2$ by an arrow.', why: 'Then $y$ has the degree $7$. So $\\pi_7(S^4)$ is infinite. This is the group $\\mathbb Z\\oplus\\mathbb Z/12$ from the table.' },
          { goal: 'Make a model of $\\mathbb{CP}^3$: only $1,x,x^2,x^3$ remain, and $x$ has the degree $2$.', setup: start, check: () => (D.v !== 1 ? `here $x$ has the degree $${x()}$.` : e() === 4 || (e() ? `here $${left().length}$ powers remain.` : 'here all powers remain.')), why: 'Now $y$ has the degree $7$. This fits: $S^7$ is a bundle of circles over $\\mathbb{CP}^3$.' },
          { goal: 'Remove $x^2$, but keep $x^3$.', setup: start, impossible: true, check: () => (e() !== 2 ? '$x^2$ is still there.' : '$x^3$ is gone too.'), why: 'If $x^2=dy$, then $x^3=d(xy)$. With a power all higher ones disappear too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A path of loops.
  sweep: {
    height: 300, last: 250,
    desc: 'A sphere with circles that all pass through its lowest point. The family of the circles so far is drawn, the last one in yellow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'hm-t', 0, () => change()); let k = 'o'; const change = () => { goals.update(); draw(); }, show = fig.choice('hm-w', () => k, (/** @type {string} */ v) => { k = v; change(); }), angle = (/** @type {number} */ s) => (Math.PI * (k === 'o' ? s : Math.min(s, 12 - s))) / 12, now = () => (1 - Math.cos(angle(S.v))) / 2, R = 108;
      function draw() {
        show(); S.show(`${S.v} / 12`); fig.clear(); frame(P, 142, 126); ring(P, ZERO, R, { fill: wash('blue', 8), stroke: paint('mute'), 'stroke-width': 1.4 }); const tilt = 0.3, px = (/** @type {P3} */ p) => /** @type {[number, number, number]} */ ([R * p[0], R * (p[1] * Math.cos(tilt) + p[2] * Math.sin(tilt)), p[2] * Math.cos(tilt) - p[1] * Math.sin(tilt)]), still = (/** @type {number} */ a) => Math.sin(a) < 1e-6;
        for (const s of range(0, S.v)) { const a = angle(s), last = s === S.v; if (still(a)) continue; const q = loopAt(a).map(px); let run = /** @type {Pt[]} */ ([]), front = q[0][2] <= 0; const flush = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint(last ? 'yellow' : 'blue'), 'stroke-width': last ? 3 : 1.4, ...(front ? {} : { 'stroke-dasharray': '3 4' }) }); }; for (const p of q) { const f = p[2] <= 0; if (f !== front) { flush(); run = run.slice(-1); front = f; } run.push([p[0], p[1]]); } flush(); }
        const b = px([0, -1, 0]), quiet = still(angle(S.v)); P.dot([b[0], b[1]], quiet ? 7 : 5, paint(quiet ? 'yellow' : 'ink'));
        const l = lines(fig, 312); l(48, quiet ? 'a constant loop' : 'the loop is a circle', BOLD); l(84, `swept so far: ${Math.round(100 * now())} %`, bold('yellow')); l(108, 'the way back counts minus', { ...START, 'font-size': 14 });
      }
      const start = () => { k = 'o'; S.v = 0; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), S.v],
        targets: [
          { goal: 'Sweep over the whole sphere.', setup: start, check: () => (now() > 0.999 || `you have $${Math.round(100 * now())}$ percent.`), why: 'The family begins and ends with the constant loop. So it is a closed path in the space of loops. As a map from $S^2$ to $S^2$ it has the degree $1$.' },
          { goal: 'Take the family that goes there and back, and follow it to its end.', setup: start, check: () => (k !== 'b' ? 'take the other family.' : S.v === 12 || 'the family is not at its end.'), why: 'The way back undoes the way there. In total it has swept over $0$ percent, and this closed path of loops can be contracted.' },
          { goal: 'Sweep over the whole sphere with the family that goes there and back.', setup: start, impossible: true, check: () => (k !== 'b' ? 'take the family that goes there and back.' : `you have $${Math.round(100 * now())}$ percent.`), why: 'In the middle of the time it has swept over half of the sphere, and then it turns around.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
