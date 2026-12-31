// ABOUTME: The figures of the graphical models page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/graph-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const mute = { ...START, fill: 'var(--mute)' }, small = { fill: 'var(--mute)', 'font-size': 13 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
const pen = (/** @type {string} */ c, w = 3, dash = '') => ({ stroke: paint(c), 'stroke-width': w, ...(dash ? { 'stroke-dasharray': dash } : {}) });
/** The marks of the x axis below a chart. @param {any} K @param {number[]} xs @param {number} y */
const under = (K, xs, y) => xs.forEach((x) => K.text([x, y], num(x), small, 0, 17));
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6;
const span = (/** @type {number} */ a, /** @type {number} */ b, n = 160) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/**
 * A point that the reader moves in the coordinates of a chart: `move` gets the place, rounded to the steps and kept in the box.
 * @param {any} C @param {{ xs: Pt, ys: Pt, w: number, h: number }} box of the chart @param {string} key @param {string} label @param {Pt} z
 * @param {{ sx?: number, sy?: number, x?: Pt, y?: Pt, color?: string, say: (z: Pt) => string }} o x and y: the range; leave one out to keep that coordinate @param {(z: Pt) => void} move
 */
function handle(C, { xs, ys, w, h }, key, label, z, { sx = 1, sy = 1, x, y, color = 'var(--yellow)', say }, move) {
  const fit = (/** @type {number} */ v, /** @type {Pt | undefined} */ r, /** @type {number} */ s, /** @type {number} */ old) => (r ? Math.max(r[0], Math.min(r[1], Math.round(v / s) * s)) + 0 : old);
  const to = (/** @type {Pt} */ v) => /** @type {Pt} */ ([fit(v[0], x, sx, z[0]), fit(v[1], y, sy, z[1])]);
  const back = (/** @type {Pt} */ p) => /** @type {Pt} */ ([xs[0] + (p[0] / w + 0.5) * (xs[1] - xs[0]), ys[0] + (p[1] / h + 0.5) * (ys[1] - ys[0])]);
  const set = (/** @type {Pt} */ v) => { const u = to(v); if (!near(u[0], z[0]) || !near(u[1], z[1])) move(u); };
  C.plane.drag(key, label, C.at(z), { step: 0.01, color, ok: () => true, say: () => say(z), by: (/** @type {Pt} */ d) => C.at(to([z[0] + sx * d[0], z[1] + sy * d[1]])) }, (/** @type {Pt} */ p) => set(back(p)));
}
/** A slider with its value beside it. @param {any} fig @param {string} id @param {number} start @param {(n: number) => string} say @param {() => void} change */
function slider(fig, id, start, say, change) {
  const s = fig.control(id, start), out = fig.control(`${id}-v`);
  s.addEventListener('input', change);
  return { get: () => +s.value, set: (/** @type {number} */ v) => { s.value = String(v); }, show: () => { out.textContent = say(+s.value); } };
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Random numbers in [0, 1), always the same for one seed. @param {number} seed */
export function dice(seed) { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** The three shapes with three yes-or-no variables A, M, B: names, arrows, and the joint probability of (a, m, b). @type {Record<string, { names: string[], arrows: number[][], p: (a: number, m: number, b: number) => number }>} */
export const SHAPES = (() => {
  const yes = (/** @type {number} */ p, /** @type {number} */ x) => (x ? p : 1 - p);
  return {
    fork: { names: ['ice cream', 'hot day', 'sunburn'], arrows: [[1, 0], [1, 2]], p: (a, m, b) => yes(0.3, m) * yes(m ? 0.8 : 0.2, a) * yes(m ? 0.5 : 0.1, b) },
    chain: { names: ['clouds', 'rain', 'wet road'], arrows: [[0, 1], [1, 2]], p: (a, m, b) => yes(0.4, a) * yes(a ? 0.6 : 0.1, m) * yes(m ? 0.9 : 0.2, b) },
    collider: { names: ['rain', 'wet lawn', 'sprinkler'], arrows: [[0, 1], [2, 1]], p: (a, m, b) => yes(0.2, a) * yes(0.3, b) * yes(a ? (b ? 0.99 : 0.9) : b ? 0.8 : 0.1, m) },
  };
})();
/** The probability of a = 1 if b is known, and m too unless it is null. @param {string} s @param {number | null} m @param {number | null} b */
export function given(s, m, b) { let u = 0, v = 0; for (const a of [0, 1]) for (const k of m === null ? [0, 1] : [m]) for (const l of b === null ? [0, 1] : [b]) { const p = SHAPES[s].p(a, k, l); v += p; if (a) u += p; } return u / v; }
/** The arrows of the network with the variables A, B, C, D, E, F = 0, …, 5. */
export const NET = [[2, 0], [2, 1], [0, 3], [3, 1], [0, 4], [1, 4], [4, 5]];
/** Is b separated from a by the known set? The test with ancestors: keep the ancestors of a, b and the set, connect parents of a common child, and look for a way round the set. @param {number[][]} E @param {number} n @param {number} a @param {number} b @param {number[]} Z */
export function separated(E, n, a, b, Z) {
  const keep = new Set([a, b, ...Z]); for (let i = 0; i < n; i++) for (const [p, c] of E) if (keep.has(c)) keep.add(p);
  const F = E.filter(([, c]) => keep.has(c)), G = [...F]; for (const [p, c] of F) for (const [q, d] of F) if (c === d && p < q) G.push([p, q]);
  const seen = new Set([a]), todo = [a]; while (todo.length) { const x = todo.pop(); for (const [p, q] of G) for (const [u, v] of [[p, q], [q, p]]) if (u === x && !seen.has(v) && !Z.includes(v)) { seen.add(v); todo.push(v); } } return !seen.has(b);
}
/** The three paths from A to B: is each one open? @param {number[]} Z the known variables */
export const openPaths = (Z) => [!Z.includes(2), !Z.includes(3), Z.includes(4) || Z.includes(5)];
/** The neighbours of the square i in an n × n board. @param {number} i @param {number} [n] */
export const beside = (i, n = 4) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([r, c]) => [Math.floor(i / n) + r, (i % n) + c]).filter(([r, c]) => r >= 0 && c >= 0 && r < n && c < n).map(([r, c]) => r * n + c);
/** The number of neighbouring pairs with the same colour. @param {number[]} x @param {number} [n] */
export const equalPairs = (x, n = 4) => x.reduce((s, c, i) => s + beside(i, n).filter((j) => j > i && x[j] === c).length, 0);
/** The chance that the square i has the colour 1 if all the others are known. @param {number[]} x @param {number} i @param {number} w the weight of an equal pair */
export function local(x, i, w) { const k = beside(i).filter((j) => x[j]).length, m = beside(i).length; return w ** k / (w ** k + w ** (m - k)); }
/** Removes the vertices in the given order; the neighbours of a removed one are connected. Returns the lines, the new lines and the numbers of variables in the tables. @param {number[][]} E @param {number[]} order */
export function remove(E, order) { let L = E.map((e) => [...e]); /** @type {number[][]} */ let fresh = []; const sizes = []; for (const v of order) { const N = L.filter((e) => e.includes(v)).map(([a, b]) => (a === v ? b : a)); sizes.push(N.length + 1); L = L.filter((e) => !e.includes(v)); fresh = fresh.filter((e) => !e.includes(v)); N.forEach((a, i) => N.slice(i + 1).forEach((b) => { if (!L.some((e) => e.includes(a) && e.includes(b))) { L.push([a, b]); fresh.push([a, b]); } })); } return { left: L, fresh, sizes }; }
export const STAR = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5]], RING = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]];
/** The chances of 1 at each vertex, summed over all cases. h: weight of 1 against 0, w: weight of an equal pair. @param {number[][]} E @param {number[]} h @param {number} w */
export function exact(E, h, w) { const n = h.length, u = Array(n).fill(0); let Z = 0; for (let s = 0; s < 2 ** n; s++) { let p = 1; for (let i = 0; i < n; i++) if ((s >> i) & 1) p *= h[i]; for (const [a, b] of E) if (((s >> a) & 1) === ((s >> b) & 1)) p *= w; Z += p; for (let i = 0; i < n; i++) if ((s >> i) & 1) u[i] += p; } return u.map((x) => x / Z); }
/** The same by messages: each vertex tells each neighbour what it has heard from the others, t times at once. @param {number[][]} E @param {number[]} h @param {number} w @param {number} t */
export function beliefs(E, h, w, t) {
  const D = [...E, ...E.map(([a, b]) => [b, a])]; let m = D.map(() => 1); // the weight of 1 against 0 in the message from a to b
  for (let k = 0; k < t; k++) m = D.map(([a, b]) => { const r = h[a] * D.reduce((p, [c, d], i) => (d === a && c !== b ? p * m[i] : p), 1); return (w * r + 1) / (r + w); });
  return h.map((x, i) => { const r = x * D.reduce((p, [, d], j) => (d === i ? p * m[j] : p), 1); return r / (1 + r); });
}
export const PATH = [[0, 1], [1, 2], [2, 3]], LOOP = [...PATH, [3, 0]];
/** The lower bound for the coin with p(x, 1) = 0.12 and p(x, 0) = 0.28. @param {number} q */
export const elbo = (q) => (q > 0 ? q * Math.log(0.12 / q) : 0) + (q < 1 ? (1 - q) * Math.log(0.28 / (1 - q)) : 0);
/** The divergence of two independent normal variables with the spread s from a pair with the correlation r. @param {number} s @param {number} r */
export const round = (s, r) => (2 * s * s / (1 - r * r) - 2 + Math.log((1 - r * r) / s ** 4)) / 2;
/** Gibbs sampling for two bits that differ with the probability d: the first bit after each of the n rounds. @param {number} d @param {number} n @param {number} seed */
export function gibbs(d, n, seed) { const r = dice(seed), out = []; let x = 1, y = 1; for (let i = 0; i < n; i++) { x = r() < d ? 1 - y : y; y = r() < d ? 1 - x : x; out.push(x); } return out; }

const D3 = { w: 250, h: 240 }, WEB = { xs: /** @type {Pt} */ ([-5, 5]), ys: /** @type {Pt} */ ([-4.8, 4.8]), ...D3 };
/** An arrow between two vertices that ends before the disk. @param {any} C @param {Pt} p @param {Pt} q @param {string} color @param {number} w */
function join(C, p, q, color, w) { const n = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / n, (q[1] - p[1]) / n]; arrow(C.plane, [p[0] + 0.6 * u[0], p[1] + 0.6 * u[1]], [(n - 1.6) * u[0], (n - 1.6) * u[1]], color, C.at, w); }
/** A vertex with its letter; `fill` marks it. @param {any} C @param {Pt} z @param {string} s @param {string} [fill] */
function vertex(C, z, s, fill) { C.dot(z, fill ? 17 : 14, paint(fill ?? 'ink')); C.dot(z, 12, 'var(--inset)'); C.text(z, s, { 'font-weight': 700, fill: paint(fill ?? 'ink') }, 0, 5); }
/** The square round a vertex that can be tapped. @param {any} C @param {Pt} z */
const spot = (C, [x, y]) => corners(x - 0.8, y - 0.8, 1.6, 1.6).map(C.at);
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // Three shapes.
  middle: {
    height: 300,
    desc: 'Three variables A, M and B with arrows between them. The arrows start from M, run through M, or end in M. The figure compares the chance of A if B is true with the chance if B is false, with and without knowledge of M.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, WEB.xs, WEB.ys), Z = /** @type {Pt[]} */ ([[-3, 2], [0, -1.6], [3, 2]]); let s = 'fork', m = 'open'; const change = () => { goals.update(); draw(); }, a = fig.choice('mi-s', () => s, (/** @type {string} */ v) => { s = v; change(); }), b = fig.choice('mi-m', () => m, (/** @type {string} */ v) => { m = v; change(); });
      const M = () => (m === 'open' ? null : +(m === 'yes')), says = () => Math.abs(given(s, M(), 1) - given(s, M(), 0)) > 1e-9;
      function draw() {
        a(); b(); fig.clear(); const S = SHAPES[s]; C.plane.path(corners(-5, -4.8, 10, 9.6).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); for (const [i, j] of S.arrows) join(C, Z[i], Z[j], paint('mute'), 3); Z.forEach((z, i) => { vertex(C, z, 'AMB'[i], i === 1 && m !== 'open' ? 'yellow' : undefined); C.text(z, S.names[i], THICK, 0, i === 1 ? 32 : -22); }); if (m !== 'open') C.text(Z[1], m === 'yes' ? 'it is true' : 'it is false', small, 0, 50);
        const l = lines(fig, 312); l(46, `chance of “${S.names[0]}”`, BOLD); l(74, `if “${S.names[2]}”: ${num(given(s, M(), 1), 3)}`, bold('blue')); l(98, `if not: ${num(given(s, M(), 0), 3)}`, bold('green')); l(136, says() ? 'so B tells something about A' : 'so B tells nothing about A', bold(says() ? 'pink' : 'yellow')); l(212, 'arrow: this variable influences', mute); l(236, 'that one', mute);
      }
      const setup = () => { s = 'fork'; m = 'open'; };
      const goals = fig.goals({
        state: () => [s, m],
        targets: [
          { goal: 'Take the hot day in the middle, and make sunburn tell nothing about ice cream.', setup, check: () => (s !== 'fork' ? 'take “from the middle”.' : !says() || 'sunburn still tells something.'), hint: 'What do you need to know so that the sunburn is no news any more?', why: 'If we know whether the day is hot, the sunburn adds nothing. Without this knowledge it does: sunburn makes a hot day more probable, and so also ice cream.' },
          { goal: 'Take the wet lawn in the middle, and make the sprinkler tell something about the rain.', setup, check: () => (s !== 'collider' ? 'take “into the middle”.' : says() || 'the sprinkler tells nothing yet.'), hint: 'Look at the lawn.', why: 'If the lawn is wet and the sprinkler was on, the wet lawn is explained, and rain becomes less probable. Here knowledge of the middle <em>creates</em> a dependence.' },
          { goal: 'Take the rain in the middle, look at it, and make the wet road tell something about the clouds.', setup, impossible: true, check: () => (s !== 'chain' ? 'take “through the middle”.' : m === 'open' ? 'the rain must be known.' : 'the wet road tells nothing.'), why: 'The clouds act on the road only through the rain. If the rain is known, nothing more can come through.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Open and closed paths.
  paths: {
    height: 300,
    desc: 'A network with the variables A to F. Three paths lead from A to B: through C with both arrows going out from C, through D in one direction, and through E with both arrows going into E. F is a consequence of E. The reader chooses which variables are known; open paths are green.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, WEB.xs, WEB.ys), Z = /** @type {Pt[]} */ ([[-3.8, 0.4], [3.8, 0.4], [0, 3.8], [0, 1.5], [0, -1.1], [0, -3.8]]), WAY = [0, 0, 1, 1, 2, 2, 3]; let K = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, free = () => separated(NET, 6, 0, 1, K);
      function draw() {
        fig.clear(); const O = openPaths(K); C.plane.path(corners(-5, -4.8, 10, 9.6).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); NET.forEach(([i, j], e) => join(C, Z[i], Z[j], paint(O[WAY[e]] ? 'green' : 'mute'), O[WAY[e]] ? 4 : 2)); Z.forEach((z, i) => vertex(C, z, 'ABCDEF'[i], K.includes(i) ? 'yellow' : i < 2 ? 'blue' : undefined)); for (const i of [2, 3, 4, 5]) C.plane.tap(`n${i}`, `is ${'ABCDEF'[i]} known?`, K.includes(i), spot(C, Z[i]), () => { K = K.includes(i) ? K.filter((x) => x !== i) : [...K, i].sort(); change(); });
        const l = lines(fig, 312); l(46, K.length ? `known: ${K.map((i) => 'ABCDEF'[i]).join(', ')}` : 'nothing is known', bold('yellow')); ['C', 'D', 'E'].forEach((s, i) => l(80 + 24 * i, `path through ${s}: ${O[i] ? 'open' : 'closed'}`, O[i] ? bold('green') : START)); l(166, free() ? 'A and B are independent' : 'A and B can be dependent', BOLD); l(212, 'tap C, D, E or F:', mute); l(236, 'known or not known', mute);
      }
      const setup = () => { K = []; };
      const goals = fig.goals({
        state: () => K,
        targets: [
          { goal: 'Close all three paths.', setup, check: () => free() || 'at least one path is open.', hint: 'Which paths are open if nothing is known?', why: 'Knowing $C$ and $D$ closes the first two paths. The third one is closed as long as we know nothing about $E$ and $F$.' },
          { goal: 'Keep $C$ and $D$ known and $E$ unknown, and open a path.', setup, check: () => (!K.includes(2) || !K.includes(3) ? '$C$ and $D$ must be known.' : K.includes(4) ? '$E$ must not be known.' : !free() || 'all paths are closed.'), hint: 'From which other variable can one guess $E$?', why: 'F is a consequence of $E$. So $F$ tells something about $E$, and this is enough to open the path.' },
          { goal: 'Let $E$ be known, and close all paths.', setup, impossible: true, check: () => (K.includes(4) ? 'the path through $E$ is open.' : '$E$ must be known.'), why: 'If the common effect $E$ is known, its two causes explain each other away. The path has no other variable that could close it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Coloured squares.
  grid: {
    height: 300,
    desc: 'A board of 4 × 4 squares, each blue or pink. Each pair of neighbours with the same colour multiplies the weight of the picture by w. One square is marked; its chance to be blue depends only on its four neighbours.',
    draw(fig) {
      const C = chart(fig, 150, 137, 240, 240, [0, 4], [0, 4]), W = [1, 1.5, 2, 3, 5], START0 = [0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0, 1, 1], I = 5; let x = START0; const change = () => { goals.update(); draw(); }, s = slider(fig, 'gr-w', 2, (v) => `w = ${num(W[v])}`, change), w = () => W[s.get()], c = () => local(x, I, w()), kept = () => beside(I).every((j) => x[j] === START0[j]);
      function draw() {
        s.show(); fig.clear(); x.forEach((v, i) => { const q = corners(i % 4, 3 - Math.floor(i / 4), 1, 1).map(C.at); C.plane.path(q, { close: 1, fill: `color-mix(in srgb, var(--${v ? 'blue' : 'pink'}) 65%, var(--panel))`, stroke: 'var(--panel)', 'stroke-width': 3 }); }); C.plane.path(corners(1.06, 2.06, 0.88, 0.88).map(C.at), { close: 1, fill: 'none', stroke: paint('ink'), 'stroke-width': 4 }); x.forEach((v, i) => C.plane.tap(`q${i}`, `square ${i + 1}: ${v ? 'blue' : 'pink'}`, null, corners(i % 4, 3 - Math.floor(i / 4), 1, 1).map(C.at), () => { x = x.map((o, j) => (j === i ? 1 - o : o)); change(); }));
        const l = lines(fig, 312), e = equalPairs(x), k = beside(I).filter((j) => x[j]).length; l(46, `equal pairs: ${e} of 24`, BOLD); l(70, 'one colour everywhere is', START); l(92, `${num(w() ** (24 - e), 0)} times as probable`, START); l(130, 'marked square:', BOLD); l(152, `${k} blue and ${4 - k} pink neighbours`, START); l(176, `chance of blue: ${num(c(), 3)}`, bold('blue')); l(236, 'tap a square: other colour', mute);
      }
      const setup = () => { x = START0; s.set(2); };
      const goals = fig.goals({
        state: () => [x, s.get()],
        targets: [
          { goal: 'Make the chance of blue in the marked square larger than $0.95$.', setup, check: () => c() > 0.95 || `it is $${num(c(), 3)}$.`, hint: 'Colour the neighbours, and choose a strong preference for equal pairs.', why: 'With $k$ blue neighbours the chance is $\\frac{w^k}{w^k+w^{4-k}}$. All other squares do not matter.' },
          { goal: 'Use both colours, and get $22$ equal pairs.', setup, check: () => (x.every((v) => v === x[0]) ? 'use both colours.' : equalPairs(x) === 22 || `there are $${equalPairs(x)}$ equal pairs.`), hint: 'Where does a single square have the fewest neighbours?', why: 'One square in a corner has only two neighbours. Any other picture with both colours has more unequal pairs.' },
          { goal: 'Change the chance of the marked square, but leave its four neighbours and $w=2$ as they are at the start.', setup, impossible: true, check: () => (s.get() !== 2 ? 'put $w$ back to $2$.' : kept() ? `the chance is still $${num(c(), 3)}$.` : 'put the four neighbours back.'), why: 'In the quotient of the two weights every pair without the marked square cancels. Only the four neighbours are left.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Remove the variables one by one.
  order: {
    height: 300,
    desc: 'A network of six variables, a star or a ring. If a variable is removed, its neighbours are connected by new lines. The size of the table that this needs is the number of the neighbours plus one.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, WEB.xs, WEB.ys), rim = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => /** @type {Pt} */ ([3.7 * Math.sin((2 * Math.PI * i) / n), 3.7 * Math.cos((2 * Math.PI * i) / n)])), SETS = /** @type {Record<string, { z: Pt[], e: number[][] }>} */ ({ star: { z: [[0, 0], ...rim(5)], e: STAR }, ring: { z: rim(6), e: RING } }); let g = 'star', o = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, a = fig.choice('or-g', () => g, (/** @type {string} */ v) => { g = v; o = []; change(); }); fig.press('or-go', () => { o = []; change(); });
      const most = () => Math.max(0, ...remove(SETS[g].e, o).sizes);
      function draw() {
        a(); fig.clear(); const { z, e } = SETS[g], r = remove(e, o); C.plane.path(corners(-5, -4.8, 10, 9.6).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); for (const [i, j] of e) if (o.includes(i) || o.includes(j)) C.line([z[i], z[j]], pen('line', 1.5, '3 5')); for (const l of r.left) C.line([z[l[0]], z[l[1]]], r.fresh.includes(l) ? pen('pink', 3) : pen('mute', 3));
        z.forEach((p, i) => { if (o.includes(i)) { C.text(p, 'ABCDEF'[i], small, 0, 5); return; } vertex(C, p, 'ABCDEF'[i]); C.plane.tap(`n${i}`, `sum over ${'ABCDEF'[i]}`, null, spot(C, p), () => { o = [...o, i]; change(); }); });
        const l = lines(fig, 312); l(46, o.length ? `order: ${o.map((i) => 'ABCDEF'[i]).join(', ')}` : 'nothing is summed yet', BOLD); if (o.length) { l(80, 'variables in each table:', START); l(102, r.sizes.join(', '), bold('blue')); l(136, `largest table: 2^{${most()}} = ${2 ** most()} numbers`, bold('yellow')); } if (o.length === 6) l(174, 'all variables are summed', START); l(212, 'tap a variable to sum over it', mute); l(236, 'pink: a new line', mute);
      }
      const setup = () => { g = 'star'; o = []; };
      const goals = fig.goals({
        state: () => [g, o],
        targets: [
          { goal: 'Take the star, and sum over all variables with tables of at most $2$ variables.', setup, check: () => (g !== 'star' ? 'take the star.' : most() > 2 ? `one table has $${most()}$ variables. Start again.` : o.length === 6 || `$${6 - o.length}$ variables are left.`), hint: 'The one in the middle has five neighbours. When does it have only one?', why: 'The leaves come first. If one starts in the middle, one table has all six variables.' },
          { goal: 'Take the ring, and sum over all variables with tables of at most $3$ variables.', setup, check: () => (g !== 'ring' ? 'take the ring.' : most() > 3 ? `one table has $${most()}$ variables. Start again.` : o.length === 6 || `$${6 - o.length}$ variables are left.`), hint: 'Each order works here.', why: 'After each step a smaller ring is left, with one new line. So each variable always has only two neighbours.' },
          { goal: 'Take the ring, and sum over all variables with tables of at most $2$ variables.', setup, impossible: true, check: () => (g !== 'ring' ? 'take the ring.' : o.length ? `the first table has already $${remove(RING, o).sizes[0]}$ variables.` : 'sum over a variable.'), why: 'In a ring each variable has two neighbours. So already the first table has three variables.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Neighbours talk.
  messages: {
    height: 300,
    desc: 'Four yes-or-no variables a, b, c, d in a chain or a ring. Neighbours like to be equal. Some have a hint for yes or for no. The figure compares the true chances with the ones that the variables find by sending messages for some rounds.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, WEB.xs, WEB.ys), Z = /** @type {Pt[]} */ ([[-2.6, 2.4], [2.6, 2.4], [2.6, -2.4], [-2.6, -2.4]]), W = 6, H = [1, 3, 1 / 3]; let g = 'path', h = [1, 0, 0, 0]; const change = () => { goals.update(); draw(); }, a = fig.choice('me-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), s = slider(fig, 'me-t', 0, (v) => (v === 1 ? '1 round' : `${v} rounds`), change);
      const E = () => (g === 'path' ? PATH : LOOP), P = () => exact(E(), h.map((i) => H[i]), W), Q = () => beliefs(E(), h.map((i) => H[i]), W, s.get()), off = () => { const p = P(), q = Q(); return Math.max(...p.map((x, i) => Math.abs(x - q[i]))); };
      function draw() {
        a(); s.show(); fig.clear(); C.plane.path(corners(-5, -4.8, 10, 9.6).map(C.at), { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); for (const [i, j] of E()) C.line([Z[i], Z[j]], pen('mute', 4)); Z.forEach((z, i) => { vertex(C, z, 'abcd'[i], h[i] ? (h[i] === 1 ? 'blue' : 'pink') : undefined); C.text(z, ['no hint', 'hint: yes', 'hint: no'][h[i]], small, 0, i < 2 ? -22 : 32); C.plane.tap(`n${i}`, `the hint at ${'abcd'[i]}`, null, spot(C, z), () => { h = h.map((v, j) => (i === j ? (v + 1) % 3 : v)); change(); }); });
        const l = lines(fig, 312), p = P(), q = Q(); l(46, 'chance of yes:', BOLD); fig.write(340, 70, 'true', bold('green')); fig.write(400, 70, 'by messages', bold('yellow')); p.forEach((x, i) => { l(94 + 22 * i, 'abcd'[i], BOLD); fig.write(340, 94 + 22 * i, num(x, 3), START); fig.write(400, 94 + 22 * i, num(q[i], 3), Math.abs(x - q[i]) > 5e-4 ? bold('pink') : START); }); l(192, `largest error: ${num(off(), 3)}`, BOLD); l(236, 'tap a variable to change its hint', mute);
      }
      const setup = () => { g = 'path'; h = [1, 0, 0, 0]; s.set(0); }, wrong = () => off() > 1e-9;
      const goals = fig.goals({
        state: () => [g, h, s.get()],
        targets: [
          { goal: 'Take the chain, with one hint, at $a$. Get all four chances right with as few rounds as possible.', setup, check: () => (g !== 'path' ? 'take the chain.' : !h[0] || h[1] || h[2] || h[3] ? 'there must be one hint, at $a$.' : wrong() ? 'not all chances are right.' : s.get() === 3 || 'it works with fewer rounds.'), hint: 'In each round the news goes one step further. How far is it from $a$ to $d$?', why: 'The news from $a$ needs three rounds to $d$. After that nothing changes any more.' },
          { goal: 'Take the ring and $12$ rounds, and find hints for which the messages are wrong by more than $0.08$.', setup: () => { setup(); h = [0, 0, 0, 0]; }, check: () => (g !== 'ring' ? 'take the ring.' : s.get() !== 12 ? 'take $12$ rounds.' : off() > 0.08 || `the largest error is $${num(off(), 3)}$.`), hint: 'In a ring a hint comes back to its sender, who believes that it is something new. How many hints do you need?', why: 'Already one hint is enough. It runs round the ring and is counted again and again, so the messages are too sure.' },
          { goal: 'Take the chain and $12$ rounds, and find hints for which the messages are wrong.', setup, impossible: true, check: () => (g !== 'path' ? 'take the chain.' : s.get() !== 12 ? 'take $12$ rounds.' : 'all four are right.'), why: 'In a chain no news can come back to its sender. Each hint is counted exactly once.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A bound from below.
  bound: {
    height: 300,
    desc: 'The lower bound as a function of the guess q for the chance of z = 1. The curve touches the line at the height log p(x) exactly at the true chance 0.3. The gap between the line and the curve is the divergence.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.16, 1.04]), ys: /** @type {Pt} */ ([-2.5, -0.5]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), top = Math.log(0.4); let q = 0.8; const change = () => { goals.update(); draw(); }, gap = () => Math.max(0, top - elbo(q));
      function draw() {
        fig.clear(); C.frame([0, 0.5, 1], []); under(C, [0, 0.5, 1], -2.5); for (const y of [-2, -1.5, -1]) { C.line([[0, y], [1.04, y]], pen('line', 1)); C.text([0, y], num(y), small, -18, 5); } C.line([[0, top], [1.04, top]], pen('green', 2.5)); C.line([...span(0, 0.02, 20), ...span(0.02, 0.98, 100), ...span(0.98, 1, 20)].map((x) => [x, elbo(x)]), pen('blue', 3)); C.line([[q, elbo(q)], [q, top]], pen('pink', 5)); handle(C, D, 'q', 'the guess q', [q, elbo(q)], { sx: 0.01, x: [0, 1], say: () => `q = ${num(q)}` }, (z) => { q = +z[0].toFixed(2); change(); });
        const l = lines(fig, 312); l(46, `your guess: q = ${num(q)}`, bold('yellow')); l(80, `lower bound: ${num(elbo(q), 3)}`, bold('blue')); l(104, `gap: ${num(gap(), 3)}`, bold('pink')); l(128, `log p(x) = ${num(top, 3)}`, bold('green')); l(212, 'across: the guess q', mute); l(236, 'green: log p(x)', mute);
      }
      const setup = () => { q = 0.8; };
      const goals = fig.goals({
        state: () => q,
        targets: [
          { goal: 'Close the gap.', setup, check: () => gap() < 1e-6 || `it is $${num(gap(), 3)}$.`, hint: 'Which $q$ is the true chance of $z=1$ after $x$ is seen?', why: 'The true chance is $\\frac{0.12}{0.12+0.28}=0.3$. There the bound is equal to $\\log p(x)$.' },
          { goal: 'Make the gap larger than $1$.', setup, check: () => gap() > 1 || `it is $${num(gap(), 3)}$.`, hint: 'Be very sure of the wrong thing.', why: 'The worst guess is $q=1$, with the gap $\\log\\frac1{0.3}\\approx1.2$. The other extreme, $q=0$, costs only $\\log\\frac1{0.7}\\approx0.36$.' },
          { goal: 'Bring the blue curve above the green line.', setup, impossible: true, check: () => `the bound is $${num(elbo(q), 3)}$, the line is at $${num(top, 3)}$.`, why: 'The gap is a Kullback–Leibler divergence, and this is never negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Round against tilted.
  tilt: {
    height: 300,
    desc: 'The distribution p of two normal variables with a correlation, drawn as two tilted ellipses, and a round distribution q with the same mean and the spread s, drawn as two circles.',
    draw(fig) {
      const C = chart(fig, 150, 137, 240, 240, [-2.6, 2.6], [-2.6, 2.6]); const change = () => { goals.update(); draw(); }, a = slider(fig, 'ti-r', 8, (v) => `ρ = ${num(v / 10)}`, change), b = slider(fig, 'ti-s', 8, (v) => `s = ${num((v + 2) / 10)}`, change), R = () => a.get() / 10, s = () => (b.get() + 2) / 10, best = () => Math.sqrt(1 - R() ** 2), KL = () => Math.max(0, round(s(), R()));
      function draw() {
        a.show(); b.show(); fig.clear(); C.frame([-2, -1, 0, 1, 2], [0]); under(C, [-2, -1, 0, 1, 2], -2.6); const r = R(), t = span(0, 2 * Math.PI, 120); for (const k of [2, 1]) { C.line(t.map((x) => [k * Math.cos(x), k * (r * Math.cos(x) + Math.sqrt(1 - r * r) * Math.sin(x))]), { ...pen('blue', 3), fill: wash('blue', 14) }); C.line(t.map((x) => [k * s() * Math.cos(x), k * s() * Math.sin(x)]), pen('yellow', 3)); }
        const l = lines(fig, 312); l(46, `correlation of p: ρ = ${num(r)}`, bold('blue')); l(70, 'spread of each variable: 1', START); l(108, `spread of q: s = ${num(s())}`, bold('yellow')); l(146, `divergence: ${num(KL(), 3)}`, BOLD); l(188, 'inner and outer curve:', mute); l(212, 'one and two times the spread', mute); l(236, 'blue: p, yellow: q', mute);
      }
      const setup = () => { a.set(8); b.set(8); };
      const goals = fig.goals({
        state: () => [a.get(), b.get()],
        targets: [
          { goal: 'Take $\\rho=0.8$, and find the best spread $s$ for the round distribution.', setup, check: () => (a.get() !== 8 ? 'take $\\rho=0.8$.' : Math.abs(s() - best()) < 1e-6 || `there is a better one than $${num(s())}$.`), hint: 'Look at the divergence for each $s$.', why: 'The best spread is $\\sqrt{1-\\rho^2}=0.6$. But each of the two variables has the spread $1$. So $q$ is too narrow.' },
          { goal: 'Find the correlation for which $s=0.8$ is the best spread.', setup, check: () => (b.get() !== 6 ? 'take $s=0.8$.' : Math.abs(s() - best()) < 1e-6 || `for $\\rho=${num(R())}$ another $s$ is better.`), hint: '$1-\\rho^2=0.64$.', why: 'For $\\rho=0.6$ we have $\\sqrt{1-0.36}=0.8$.' },
          { goal: 'Take $\\rho=0.8$, and make the divergence smaller than $0.5$.', setup, impossible: true, check: () => (a.get() !== 8 ? 'take $\\rho=0.8$.' : `it is $${num(KL(), 3)}$.`), why: 'Even the best spread leaves $\\frac12\\log\\frac1{1-\\rho^2}\\approx0.511$. A round distribution cannot be tilted.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Runs of the sampler.
  runs: {
    height: 300,
    desc: 'Gibbs sampling for two bits x and y that differ only with the probability d. The curve is the share of x = 1 among the rounds so far, in 200 rounds. The true value is one half.',
    draw(fig) {
      const N = 200, D = { xs: /** @type {Pt} */ ([-32, 205]), ys: /** @type {Pt} */ ([-0.05, 1.05]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), DS = { a: 0, b: 0.02, c: 0.2, d: 0.5 }; let k = /** @type {keyof typeof DS} */ ('b'), seed = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('ru-d', () => k, (/** @type {keyof typeof DS} */ v) => { k = v; change(); }); fig.press('ru-go', () => { seed++; change(); });
      const X = () => gibbs(DS[k], N, seed), share = () => X().reduce((s, x) => s + x, 0) / N, turns = () => { const x = X(); return x.filter((v, i) => i && v !== x[i - 1]).length; };
      function draw() {
        a(); fig.clear(); C.frame([0, 100, 200], [0]); under(C, [0, 100, 200], -0.05); for (const y of [0.5, 1]) { C.line([[0, y], [205, y]], y === 0.5 ? pen('green', 2, '6 4') : pen('line', 1)); C.text([0, y], num(y), small, -15, 5); } const x = X(); let s = 0; x.forEach((v, i) => { if (v) C.line([[i, -0.028], [i + 1, -0.028]], pen('yellow', 5)); }); C.line(x.map((v, i) => { s += v; return [i + 1, s / (i + 1)]; }), pen('blue', 3));
        const l = lines(fig, 312); l(46, `run number ${seed}`, BOLD); l(80, `share of x = 1: ${num(share(), 3)}`, bold('blue')); l(104, 'true value: 0.5', bold('green')); l(138, `x has changed ${turns()} ${turns() === 1 ? 'time' : 'times'}`, START); l(188, 'yellow below: x = 1', mute); l(212, 'across: the rounds', mute); l(236, 'up: the share of x = 1 so far', mute);
      }
      const setup = () => { k = 'b'; seed = 1; };
      const goals = fig.goals({
        state: () => [k, seed],
        targets: [
          { goal: 'Take $d=0.02$, and find a run whose share is wrong by more than $0.2$.', setup, check: () => (k !== 'b' ? 'take $d=0.02$.' : Math.abs(share() - 0.5) > 0.2 || `it is wrong by $${num(Math.abs(share() - 0.5), 3)}$.`), hint: 'Take a few new runs.', why: 'If the bits differ rarely, $x$ copies $y$ and $y$ copies $x$, for a long time. So $200$ rounds are worth only a few independent ones.' },
          { goal: 'Take $d=0.5$, and find a run whose share is wrong by less than $0.03$.', setup, check: () => (k !== 'd' ? 'take $d=0.5$.' : Math.abs(share() - 0.5) < 0.03 || `it is wrong by $${num(Math.abs(share() - 0.5), 3)}$.`), hint: 'Here every round is a new throw of a coin.', why: 'For independent throws the typical error is $\\frac1{2\\sqrt{200}}\\approx0.035$.' },
          { goal: 'Take $d=0$, and find a run in which $x$ changes.', setup, impossible: true, check: () => (k !== 'a' ? 'take $d=0$.' : 'it never changes.'), why: 'Each bit always copies the other one. The chain can never leave its start, and the share stays $1$, for any number of rounds.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
