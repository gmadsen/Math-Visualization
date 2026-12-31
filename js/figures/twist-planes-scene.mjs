// ABOUTME: The figures of the page on mapping class groups: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/twist-planes.mjs for the live figures.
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
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
/** The greatest common divisor. @param {number} a @param {number} b */
export const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
/** @typedef {[number, number, number, number]} Mat a b over c d */
/** The twists along a and b and their inverses, on pairs (m, n). @type {Record<string, Mat>} */
export const TWISTS = { a: [1, 1, 0, 1], A: [1, -1, 0, 1], b: [1, 0, -1, 1], B: [1, 0, 1, 1] };
/** @param {Mat} M @param {Pt} v @returns {Pt} */
export const act = ([a, b, c, d], [m, n]) => [a * m + b * n + 0, c * m + d * n + 0];
/** @param {Mat} M @param {Mat} N @returns {Mat} */
export const times = ([a, b, c, d], [e, f, g, h]) => [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
/** Three maps of the torus. @type {Record<string, Mat>} */
export const MAPS = { r: times(TWISTS.a, TWISTS.b), s: TWISTS.a, c: times(TWISTS.a, TWISTS.B) };
/** The curve b after n steps of a map. @param {string} k @param {number} n @returns {Pt} */
export const steps = (k, n) => { let v = /** @type {Pt} */ ([0, 1]); for (let i = 0; i < n; i++) v = act(MAPS[k], v); return v; };
/** The straight closed curves (m, n) on the torus, cut into pieces inside the square from 0 to 1. @param {number} m @param {number} n @returns {[Pt, Pt][]} */
export const wrap = (m, n) => {
  const g = gcd(m, n), out = /** @type {[Pt, Pt][]} */ ([]); if (!g) return out; const [p, q] = [m / g, n / g], cuts = [...new Set([...range(0, Math.abs(p)).map((i) => i / Math.abs(p || 1)), ...range(0, Math.abs(q)).map((i) => i / Math.abs(q || 1))])];
  for (let c = 0; c < g; c++) { const t0 = (c + 0.5) / g, s = /** @type {Pt} */ (Math.abs(q) >= Math.abs(p) ? [t0 / Math.abs(q), 0] : [0, t0 / Math.abs(p)]), hits = [0, 1]; for (const [d, o] of [[p, s[0]], [q, s[1]]]) if (d) for (let j = Math.ceil(Math.min(o, o + d)); j <= Math.max(o, o + d); j++) hits.push((j - o) / d); const ts = [...new Set(hits.filter((t) => t >= 0 && t <= 1).map((t) => +t.toFixed(9)))].sort((x, y) => x - y); for (let i = 0; i + 1 < ts.length; i++) { const [t, u] = [ts[i], ts[i + 1]], h = (t + u) / 2, X = Math.floor(s[0] + p * h), Y = Math.floor(s[1] + q * h); out.push([[s[0] + p * t - X, s[1] + q * t - Y], [s[0] + p * u - X, s[1] + q * u - Y]]); } }
  return cuts.length ? out : out;
};
/** The inversion −1/z. @param {Pt} z @returns {Pt} */
export const flip = ([x, y]) => { const r = x * x + y * y; return [-x / r + 0, y / r]; };
/** Whether a shape lies in the standard region. @param {Pt} z */
export const inside = ([x, y]) => Math.abs(x) <= 0.5 + 1e-9 && x * x + y * y >= 1 - 1e-9;
/** The value of a form at the vector (m, n). @param {string} k @param {Pt} v */
export const value = (k, [m, n]) => (k === 'p' ? m * m + n * n : k === 'n' ? m * m - n * n : 2 * m * n) + 0;
/** What is known of the form made of e blocks −E8, h blocks H and p blocks +1. @param {number} e @param {number} h @param {number} p */
export const verdict = (e, h, p) => ({ rank: 8 * e + 2 * h + p, sign: p - 8 * e, even: p === 0, smooth: p > 0 || e === 0 || (e % 2 === 0 && h >= 3 * (e / 2)), why: p > 0 || e === 0 ? 'sum' : e % 2 ? 'rokhlin' : h === 0 ? 'definite' : h < 3 * (e / 2) ? 'few' : 'k3' });
/** Knots with the polynomial 1 + a(t − 2 + 1/t). @type {Record<string, { name: string, a: number }>} */
export const KNOTS = { u: { name: 'no knot', a: 0 }, t: { name: 'trefoil', a: 1 }, e: { name: 'figure eight', a: -1 }, f: { name: 'the knot 5₂', a: 2 } };
/** The Alexander polynomial at the point of the unit circle with the angle x. @param {number} a @param {number} x */
export const alexander = (a, x) => 1 - 4 * a * Math.sin(x / 2) ** 2;
/** Casson's invariant of the surgery with the coefficient 1/n. @param {string} k @param {number} n */
export const casson = (k, n) => n * KNOTS[k].a + 0;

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
/** The square of the torus with a curve on it. @param {any} P @param {Pt} o @param {number} U @param {Pt} v @param {any} style */
const torus = (P, o, U, v, style) => { const at = (/** @type {Pt} */ q) => /** @type {Pt} */ ([o[0] + U * q[0], o[1] + U * q[1]]); P.path([at([0, 0]), at([1, 0])], { stroke: paint('green'), 'stroke-width': 3 }); P.path([at([0, 1]), at([1, 1])], { stroke: paint('green'), 'stroke-width': 3 }); P.path([at([0, 0]), at([0, 1])], { stroke: paint('blue'), 'stroke-width': 3 }); P.path([at([1, 0]), at([1, 1])], { stroke: paint('blue'), 'stroke-width': 3 }); for (const [s, t] of wrap(...v)) P.path([at(s), at(t)], style); };

export const FIGURES = {
  // Closed curves on a torus.
  curve: {
    height: 300, last: 250,
    desc: 'On the left a grid with a vector from the center. On the right a square whose opposite sides are glued, and on it the closed curves that belong to the vector.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let v = /** @type {Pt} */ ([2, 1]); const U = 18, C = -72, change = () => { goals.update(); draw(); }, g = () => gcd(...v);
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const i of range(-3, 3)) for (const j of range(-3, 3)) P.dot([C + U * i, U * j], 2, paint('mute')); P.path([[C, 0], [C + U * v[0], U * v[1]]], { stroke: paint('yellow'), 'stroke-width': 3 }); torus(P, [6, -60], 120, v, { stroke: paint('yellow'), 'stroke-width': 2.4 });
        P.drag('v', 'the vector', [C + U * v[0], U * v[1]], { step: U, ok: () => true, by: (/** @type {Pt} */ e) => [C + U * clamp(v[0] + Math.sign(e[0]), -3, 3), U * clamp(v[1] + Math.sign(e[1]), -3, 3)], say: () => `(${neg(v[0])}, ${neg(v[1])})` }, (/** @type {Pt} */ w) => { const n = /** @type {Pt} */ ([clamp(Math.round((w[0] - C) / U), -3, 3) + 0, clamp(Math.round(w[1] / U), -3, 3) + 0]); if (n[0] === v[0] && n[1] === v[1]) return; v = n; change(); });
        const l = lines(fig, 312); l(48, `(m, n) = (${neg(v[0])}, ${neg(v[1])})`, BOLD); l(84, g() ? pts(g(), 'closed curve') : 'only a point', bold('yellow')); l(120, `meets a: ${pts(Math.abs(v[1]), 'time')}`, bold('green')); l(144, `meets b: ${pts(Math.abs(v[0]), 'time')}`, bold('blue'));
      }
      const start = () => { v = [2, 1]; };
      const goals = fig.goals({
        state: () => [...v],
        targets: [
          { goal: 'Find a single closed curve that meets $a$ three times and $b$ two times.', setup: start, check: () => ((Math.abs(v[1]) === 3 && Math.abs(v[0]) === 2) || `it meets $a$ ${pts(Math.abs(v[1]), 'time')} and $b$ ${pts(Math.abs(v[0]), 'time')}.`), hint: 'The first number counts how often the curve runs around in the direction of $a$.', why: 'There are two such curves, up to direction and sliding: $(2,3)$ and $(2,-3)$.' },
          { goal: 'Find a vector that gives three closed curves.', setup: start, check: () => (g() === 3 || (g() ? `it gives ${pts(g(), 'closed curve')}.` : 'it gives only a point.')), why: '$m$ and $n$ have the common divisor $3$. The curve closes after a third of the way, and we get three parallel copies.' },
          { goal: 'Find a single straight curve with $m$ and $n$ both $2$ or $-2$.', setup: start, impossible: true, check: () => (Math.abs(v[0]) === 2 && Math.abs(v[1]) === 2 ? 'these are two curves.' : 'take $m$ and $n$ equal to $2$ or $-2$.'), why: 'The straight line closes already after half of the way. A curve that runs twice around must cross itself.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Twists move curves.
  twist: {
    height: 300, last: 250,
    desc: 'A square whose opposite sides are glued, with a curve that changes when one twists along the curve a or the curve b.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let v = /** @type {Pt} */ ([0, 1]), word = 0; const change = () => { goals.update(); draw(); }; let full = false;
      fig.press('mg-t', (/** @type {string} */ k) => { if (k === 'x') { v = [0, 1]; word = 0; full = false; } else { const w = act(TWISTS[k], v); full = Math.max(...w.map(Math.abs)) > 9; if (!full) { v = w; word++; } } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); torus(P, [-100, -100], 200, v, { stroke: paint('yellow'), 'stroke-width': 2.4 }); P.text([0, -114], 'a', { ...NUM, 'font-size': 14, fill: paint('green') }, 0, 5); P.text([-114, 0], 'b', { ...NUM, 'font-size': 14, fill: paint('blue') }, 0, 5);
        const l = lines(fig, 312); l(48, `curve: (${neg(v[0])}, ${neg(v[1])})`, bold('yellow')); l(72, `twists: ${word}`); l(108, `meets a: ${pts(Math.abs(v[1]), 'time')}`, bold('green')); l(132, `meets b: ${pts(Math.abs(v[0]), 'time')}`, bold('blue')); if (full) l(168, 'one more twist is too long');
      }
      const start = () => { v = [0, 1]; word = 0; full = false; };
      const goals = fig.goals({
        state: () => [...v, word],
        targets: [
          { goal: 'Start with $b=(0,1)$, and turn it into $a$, that is, into $(1,0)$.', setup: start, check: () => ((v[0] === 1 && v[1] === 0) || `the curve is $(${v[0]},${v[1]})$.`), hint: 'Two twists are enough.', why: 'First $T_a$ gives $(1,1)$, then $T_b$ gives $(1,0)$. So there is a map of the torus that takes one curve to the other.' },
          { goal: 'Reach a curve that meets $a$ three times and $b$ two times.', setup: start, check: () => ((Math.abs(v[1]) === 3 && Math.abs(v[0]) === 2) || `the curve is $(${v[0]},${v[1]})$.`), hint: 'Go back from $(2,3)$ with the algorithm of Euclid.', why: 'Each twist subtracts or adds one number to the other one. This is the algorithm of Euclid, and it reaches each pair without a common divisor.' },
          { goal: 'Reach the vector $(2,0)$.', setup: start, impossible: true, check: () => `the curve is $(${v[0]},${v[1]})$.`, why: 'The twists have inverses with whole entries, so they do not change the greatest common divisor of $m$ and $n$. It is $1$ at the start.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What happens after many steps?
  steps: {
    height: 300, last: 250,
    desc: 'On the left bars for the length of a curve after each step of a map. On the right the curve on the square with glued sides.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'mg-n', 2, () => change()); let k = 's'; const change = () => { goals.update(); draw(); }, show = fig.choice('mg-m', () => k, (/** @type {string} */ v) => { k = v; change(); }), v = (/** @type {number} */ n = N.v) => steps(k, n), len = (/** @type {number} */ n = N.v) => Math.hypot(...v(n));
      function draw() {
        show(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); range(0, 6).forEach((i) => P.path(corners(-132 + 17 * i, -60, 14, 4 + 22 * Math.log(len(i))), { close: 1, fill: paint(i === N.v ? 'yellow' : 'blue'), stroke: 'none' })); P.path([[-134, -60], [-12, -60]], { stroke: paint('mute'), 'stroke-width': 1.6 }); for (const i of [0, 3, 6]) P.text([-125 + 17 * i, -78], String(i), SMALL, 0, 4); const w = v(), dense = Math.max(...w.map(Math.abs)) > 34; torus(P, [10, -60], 120, dense ? [0, 0] : w, { stroke: paint('yellow'), 'stroke-width': Math.max(0.7, 2.6 - 0.07 * Math.abs(w[0])) }); if (dense) { P.path(corners(10, -60, 120, 120), { close: 1, fill: wash('yellow', 40), stroke: 'none' }); P.text([70, 0], 'too dense', { ...NUM, 'font-size': 14, class: 'halo' }, 0, 5); }
        const l = lines(fig, 312); l(48, `curve: (${neg(w[0])}, ${neg(w[1])})`, bold('yellow')); l(72, `length: ${dec(len(), 2)}`); if (N.v) { l(108, 'longer than one step before'); l(132, `by the factor ${dec(len() / len(N.v - 1), 3)}`, bold('green')); } else l(108, 'this is the start');
      }
      const start = () => { k = 's'; N.v = 2; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), N.v],
        targets: [
          { goal: 'Find a map that takes the curve back to $(0,1)$ after some steps.', setup: start, check: () => (N.v === 0 ? 'take at least one step.' : (v()[0] === 0 && v()[1] === 1) || `the curve is $(${v()[0]},${v()[1]})$.`), why: 'The map $T_aT_b$ has order $6$: after six steps each point of the grid is back.' },
          { goal: 'Find a map that makes the curve longer than $100$.', setup: start, check: () => (len() > 100 || `the length is $${dec(len(), 2)}$.`), why: 'The matrix has the eigenvalue $\\frac{3+\\sqrt5}2\\approx2.618$. In the long run each step makes the curve longer by this factor.' },
          { goal: 'Take the map $T_aT_b$, and find a step at which the curve is longer than $2$.', setup: start, impossible: true, check: () => (k !== 'r' ? 'take the map $T_aT_b$.' : `the length is $${dec(len(), 2)}$.`), why: 'The curve runs through a circle of six vectors, and all of them have the length $1$ or $\\sqrt2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The space of shapes.
  shape: {
    height: 300, last: 250,
    desc: 'The upper half of the plane. A point in it gives a parallelogram, and glued it gives a torus. The standard region is shaded.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let z = /** @type {Pt} */ ([1.4, 0.4]), free = false, note = ''; const U = 50, B = -112, at = (/** @type {Pt} */ q) => /** @type {Pt} */ ([U * q[0], B + U * q[1]]), change = () => { goals.update(); draw(); };
      fig.press('mg-g', (/** @type {string} */ k) => { note = ''; const w = /** @type {Pt} */ (k === 's' ? flip(z) : [z[0] + (k === 't' ? 1 : -1), z[1]]); if (Math.abs(w[0]) > 1.8 || w[1] > 4) note = 'this leaves the picture'; else z = w; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const arc = range(0, 20).map((i) => { const t = Math.PI / 3 + (i * Math.PI) / 60; return at([Math.cos(t), Math.sin(t)]); }); P.path([...arc, [-25, 126], [25, 126]], { close: 1, fill: wash('green', 26), stroke: 'none' }); P.path(arc, { fill: 'none', stroke: paint('green'), 'stroke-width': 2 }); for (const s of [1, -1]) P.path([at([s / 2, Math.sqrt(3) / 2]), [25 * s, 126]], { stroke: paint('green'), 'stroke-width': 2 }); P.path([[-142, B], [142, B]], { stroke: paint('mute'), 'stroke-width': 1.6 }); P.path([at([0, 0]), at([1, 0]), at([z[0] + 1, z[1]]), at(z)], { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 1.8 }); 
        P.drag('z', 'the shape', at(z), { step: U / 10, ok: () => true, by: (/** @type {Pt} */ e) => at([clamp(z[0] + Math.sign(e[0]) / 10, -1.8, 1.8), clamp(z[1] + Math.sign(e[1]) / 10, 0.3, 4)]), say: () => `${dec(z[0], 2)} + ${dec(z[1], 2)}i` }, (/** @type {Pt} */ w) => { const n = /** @type {Pt} */ ([clamp(Math.round((w[0] / U) * 10) / 10, -1.8, 1.8) + 0, clamp(Math.round(((w[1] - B) / U) * 10) / 10, 0.3, 4)]); if (n[0] === z[0] && n[1] === z[1]) return; z = n; free = true; note = ''; change(); });
        const l = lines(fig, 312); l(48, `τ = ${dec(z[0], 3)} + ${dec(z[1], 3)}i`, bold('yellow')); l(84, inside(z) ? 'in the green region' : 'outside of the green region', bold(inside(z) ? 'green' : 'ink')); if (note) l(120, note);
      }
      const start = () => { z = [1.4, 0.4]; free = false; note = ''; };
      const goals = fig.goals({
        state: () => [...z, +free],
        targets: [
          { goal: 'Move the point into the green region with the buttons only.', setup: start, check: () => (free ? 'you have dragged the point. Start again, and use only the buttons.' : inside(z) || 'the point is not in the green region yet.'), hint: 'First bring the real part near to $0$, then use $-\\frac1\\tau$.', why: 'All these points give the same torus, only with other curves $a$ and $b$. Each torus has a shape in the green region.' },
          { goal: 'Drag the point to a shape that does not change under $\\tau\\mapsto-\\frac1\\tau$.', setup: start, check: () => (Math.hypot(flip(z)[0] - z[0], flip(z)[1] - z[1]) < 1e-9 || 'this shape changes.'), hint: '$\\tau^2=-1$.', why: 'This is $\\tau=i$, the square. It has a symmetry that other tori do not have: a quarter turn.' },
          { goal: 'Find a shape that does not change under $\\tau\\mapsto\\tau+1$.', setup: start, impossible: true, check: () => 'this map moves each point by $1$.', why: 'A twist has no fixed point in the space of shapes. A map of finite order always has one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The values of a form.
  values: {
    height: 300, last: 250,
    desc: 'A grid of points with the value of a form at each point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let v = /** @type {Pt} */ ([1, 0]), k = 'p'; const U = 36, change = () => { goals.update(); draw(); }, show = fig.choice('mg-q', () => k, (/** @type {string} */ x) => { k = x; change(); });
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); for (const i of range(-3, 3)) for (const j of range(-3, 3)) { const q = value(k, [i, j]), c = q > 0 ? 'blue' : q < 0 ? 'pink' : 'mute'; if (i !== v[0] || j !== v[1]) P.text([U * i, U * j], neg(q), { ...SMALL, 'font-size': 14, fill: paint(c) }, 0, 5); }
        P.drag('v', 'the vector', [U * v[0], U * v[1]], { step: U, ok: () => true, by: (/** @type {Pt} */ e) => [U * clamp(v[0] + Math.sign(e[0]), -3, 3), U * clamp(v[1] + Math.sign(e[1]), -3, 3)], say: () => `(${neg(v[0])}, ${neg(v[1])}), value ${neg(value(k, v))}` }, (/** @type {Pt} */ w) => { const n = /** @type {Pt} */ ([clamp(Math.round(w[0] / U), -3, 3) + 0, clamp(Math.round(w[1] / U), -3, 3) + 0]); if (n[0] === v[0] && n[1] === v[1]) return; v = n; change(); });
        const l = lines(fig, 312); l(48, `x = (${neg(v[0])}, ${neg(v[1])})`, BOLD); l(72, `Q(x, x) = ${neg(value(k, v))}`, bold('yellow')); l(108, k === 'h' ? 'all values are even' : 'there are odd values'); l(132, k === 'p' ? 'no negative values' : 'values of both signs');
      }
      const start = () => { v = [1, 0]; k = 'p'; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), ...v],
        targets: [
          { goal: 'Take the form of $S^2\\times S^2$. Find a vector with the value $6$.', setup: start, check: () => (k !== 'h' ? 'take the form of $S^2\\times S^2$.' : value(k, v) === 6 || `the value is $${value(k, v)}$.`), hint: 'The value is $2mn$.', why: 'The value of $(m,n)$ is $2mn$. So we need $mn=3$.' },
          { goal: 'Take the form of $\\mathbb{CP}^2\\#\\overline{\\mathbb{CP}^2}$. Find a vector different from $0$ with the value $0$.', setup: start, check: () => (k !== 'n' ? 'take the form of $\\mathbb{CP}^2\\#\\overline{\\mathbb{CP}^2}$.' : v[0] === 0 && v[1] === 0 ? 'this is the vector $0$.' : value(k, v) === 0 || `the value is $${value(k, v)}$.`), why: '$m^2-n^2=0$ for $m=\\pm n$. The form of $\\mathbb{CP}^2\\#\\mathbb{CP}^2$ has no such vector.' },
          { goal: 'Take the form of $S^2\\times S^2$, and find a vector with an odd value.', setup: start, impossible: true, check: () => (k !== 'h' ? 'take the form of $S^2\\times S^2$.' : `the value is $${value(k, v)}$.`), why: '$2mn$ is always even. The form with the values $m^2-n^2$ has odd values too, so the two forms are different.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which forms are smooth?
  blocks: {
    height: 300, last: 250,
    desc: 'Boxes for the blocks of a form, large ones for minus E8, middle ones for H and small ones for plus one.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), E = slider(fig, 'mg-e', 1, () => change()), H = slider(fig, 'mg-h', 0, () => change()), O = slider(fig, 'mg-o', 0, () => change()), change = () => { goals.update(); draw(); }, V = () => verdict(E.v, H.v, O.v), WHY = /** @type {Record<string, string>} */ ({ sum: 'a sum of simple pieces', rokhlin: 'forbidden by Rokhlin', definite: 'forbidden by Donaldson', few: 'forbidden: too few blocks H', k3: 'a K3 surface is a part of it' });
      function draw() {
        E.show(String(E.v)); H.show(String(H.v)); O.show(String(O.v)); fig.clear(); frame(P, 142, 126); const row = (/** @type {number} */ n, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ c, /** @type {string} */ t) => range(0, n - 1).forEach((i) => { P.path(corners(-132 + (w + 8) * i, y, w, h), { close: 1, fill: wash(c, 34), stroke: paint(c), 'stroke-width': 2 }); P.text([-132 + (w + 8) * i + w / 2, y + h / 2], t, { ...NUM, 'font-size': 15 }, 0, 5); }); row(E.v, 36, 80, 80, 'pink', '−E₈'); row(H.v, -36, 48, 48, 'blue', 'H'); row(O.v, -92, 32, 32, 'yellow', '+1'); if (!(E.v + H.v + O.v)) P.text([0, 0], 'no block: the sphere', { ...NUM, 'font-size': 14 }, 0, 5);
        const l = lines(fig, 312), q = V(); l(48, `rank: ${q.rank}`); l(72, `signature: ${neg(q.sign)}`); l(96, q.even ? 'even form' : 'odd form'); l(132, q.smooth ? 'smooth: yes' : 'smooth: no', bold(q.smooth ? 'green' : 'pink')); l(156, WHY[q.why]);
      }
      const start = () => { E.v = 1; H.v = 0; O.v = 0; };
      const goals = fig.goals({
        state: () => [E.v, H.v, O.v],
        targets: [
          { goal: 'Add one block to $-E_8$ so that the new form belongs to a smooth manifold.', setup: start, check: () => (E.v !== 1 ? 'keep exactly one block $-E_8$.' : H.v + O.v !== 1 ? 'add exactly one other block.' : V().smooth || 'there is no smooth manifold with this form.'), why: '$-E_8\\oplus(+1)$ is odd and takes both signs. Such a form can be written as a sum of blocks $+1$ and $-1$.' },
          { goal: 'Build an even form with at least one block $-E_8$ that belongs to a smooth manifold.', setup: start, check: () => (!E.v ? 'use $-E_8$.' : O.v ? 'the form is odd.' : V().smooth || 'there is no smooth manifold with this form.'), hint: 'Rokhlin asks for an even number of blocks $-E_8$.', why: 'Two blocks $-E_8$ and three blocks $H$ give the form of a K3 surface. This is the smallest example.' },
          { goal: 'Build an even form with the signature $-8$ that belongs to a smooth manifold.', setup: start, impossible: true, check: () => (O.v ? 'the form is odd.' : E.v !== 1 ? `the signature is $${V().sign}$.` : 'there is no smooth manifold with this form.'), why: 'By the theorem of Rokhlin the signature of a smooth simply connected manifold with an even form is divisible by $16$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A number from a knot.
  casson: {
    height: 300, last: 250,
    desc: 'The Alexander polynomial of a knot on the unit circle, with the parabola that touches it in the middle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'mg-c', 4, () => change()); let k = 'u'; const change = () => { goals.update(); draw(); }, show = fig.choice('mg-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = () => N.v - 3, a = () => KNOTS[k].a, lam = () => casson(k, n());
      function draw() {
        show(); N.show(neg(n())); fig.clear(); frame(P, 142, 126); const Y = (/** @type {number} */ y) => 30 + 16 * y, X = (/** @type {number} */ x) => (125 * x) / Math.PI; P.path([[-136, Y(0)], [136, Y(0)]], { stroke: paint('mute') }); P.path([[0, -122], [0, 122]], { stroke: paint('mute') }); const w = Math.min(Math.PI, Math.sqrt(Math.abs(8 / (a() || 0.1)))); P.path(range(0, 40).map((i) => { const x = -w + (w * i) / 20; return [X(x), Y(1 - a() * x * x)]; }).filter((q) => q[1] > -120 && q[1] < 120), { fill: 'none', stroke: paint('green'), 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }); P.path(range(0, 80).map((i) => { const x = -Math.PI + (Math.PI * i) / 40; return [X(x), Y(alexander(a(), x))]; }), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); P.dot([0, Y(1)], 5, paint('ink'));
        const l = lines(fig, 312), c = a(); l(48, KNOTS[k].name, BOLD); l(72, `Δ = ${c === 0 ? '1' : c === 1 ? 't − 1 + 1/t' : c === -1 ? '−t + 3 − 1/t' : '2t − 3 + 2/t'}`, bold('yellow')); l(96, `half of Δ″(1): ${neg(c)}`, bold('green')); l(132, `Casson number: ${neg(lam())}`, bold('blue')); l(156, `Rokhlin: ${Math.abs(lam() % 2)}`);
      }
      const start = () => { k = 'u'; N.v = 4; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), N.v],
        targets: [
          { goal: 'Find a knot and an $n$ that give the Casson number $-2$.', setup: start, check: () => (lam() === -2 || `the number is $${lam()}$.`), hint: 'The number is $n$ times half of $\\Delta^{\\prime\\prime}(1)$.', why: 'For example, $n=-2$ for the trefoil, or $n=2$ for the figure eight. The two spaces are different from $S^3$.' },
          { goal: 'Take the figure eight, and find a space whose Rokhlin number is $1$.', setup: start, check: () => (k !== 'e' ? 'take the figure eight.' : Math.abs(lam() % 2) === 1 || `the Casson number $${lam()}$ is even.`), why: 'The Casson number is odd. So this space is not the border of a smooth 4-manifold with the homology of a point.' },
          { goal: 'Take no knot, and find an $n$ with a Casson number different from $0$.', setup: start, impossible: true, check: () => (k !== 'u' ? 'take no knot.' : 'the number is $0$.'), why: 'Surgery with $\\frac1n$ on an unknotted circle gives $S^3$ again. And the Casson number of $S^3$ is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
