// ABOUTME: The figures of the page on fixed-point theorems: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/fixpoint-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { arrow } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, span = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** The map x → 1/2 + s(x − 1/2) of [0, 1], cut off at 0 and 1. @param {number} s @param {number} x */
export const ramp = (s, x) => Math.max(0, Math.min(1, 0.5 + s * (x - 0.5)));
/** The limit of the orbit of x under this map, or null. @param {number} s @param {number} x */
export const goal = (s, x) => (x === 0.5 || Math.abs(s) < 1 ? 0.5 : s === 1 ? x : s > 1 ? (x < 0.5 ? 0 : 1) : null);
/** The map z → (1 − s) R z + (s, 0) of the closed disk, R the rotation by the angle a. @param {number} s @param {number} a @param {Pt} z @returns {Pt} */
export const whirl = (s, a, [x, y]) => [(1 - s) * (Math.cos(a) * x - Math.sin(a) * y) + s, (1 - s) * (Math.sin(a) * x + Math.cos(a) * y)];
/** Its fixed point, or null if each point is fixed. @param {number} s @param {number} a @returns {Pt | null} */
export const rest = (s, a) => { const p = 1 - (1 - s) * Math.cos(a), q = (1 - s) * Math.sin(a), n = p * p + q * q; return n < 1e-12 ? null : [(s * p) / n, (s * q) / n]; };
/** x → (√(1 − |x|²), x₁, x₂, …), or with the factors 1/2, 1/3, … if c. @param {number[]} x @param {boolean} c */
export const push = (x, c) => [Math.sqrt(Math.max(0, 1 - x.reduce((s, v) => s + v * v, 0))), ...x.slice(0, -1).map((v, i) => (c ? v / (i + 2) : v))];
/** The distance of two lists. @param {number[]} x @param {number[]} y */
export const apart = (x, y) => Math.hypot(...x.map((v, i) => v - y[i]));
/** The fixed points of x → dx + c on the circle of length 1, or null if each point is fixed. @param {number} d @param {number} c */
export const meets = (d, c) => { if (d === 1) return c % 1 === 0 ? null : []; const n = Math.abs(d - 1); return Array.from({ length: n }, (_, k) => { const x = (k - c) / (d - 1); return x - Math.floor(x + 1e-9); }).sort((x, y) => x - y); };
/** The fixed points of the set-valued map with the value l left of a, r right of a, and at a the segment between them if full. @param {number} l @param {number} r @param {number} a @param {boolean} full */
export const caught = (l, r, a, full) => [...(l < a ? [l] : []), ...(full && Math.min(l, r) <= a && a <= Math.max(l, r) ? [a] : []), ...(r > a ? [r] : [])];
/** A map of [0, 2] that is not continuous at 1. @param {number} x */
export const climb = (x) => (x < 1 ? (x + 1) / 2 : (x + 2) / 2);
/** The points of a triangle with sides in n parts, as [i, j, k] with i + j + k = n. @param {number} n */
export const grid = (n) => { const out = /** @type {number[][]} */ ([]); for (let k = 0; k <= n; k++) for (let j = 0; j <= n - k; j++) out.push([n - j - k, j, k]); return out; };
/** The small triangles, as triples of indices into grid(n). @param {number} n */
export const cells = (n) => { const G = grid(n), at = (/** @type {number} */ j, /** @type {number} */ k) => G.findIndex((p) => p[1] === j && p[2] === k), out = /** @type {number[][]} */ ([]); for (let k = 0; k < n; k++) for (let j = 0; j < n - k; j++) { out.push([at(j, k), at(j + 1, k), at(j, k + 1)]); if (j + k < n - 1) out.push([at(j + 1, k), at(j + 1, k + 1), at(j, k + 1)]); } return out; };
/** The small triangles whose corners have the labels 0, 1 and 2. @param {number} n @param {number[]} L */
export const full = (n, L) => cells(n).filter((c) => new Set(c.map((i) => L[i])).size === 3);
/** 1 + t + … + tⁿ/n!. @param {number} n @param {number} t */
export const partial = (n, t) => { let s = 1, u = 1; for (let k = 1; k <= n; k++) { u *= t / k; s += u; } return s; };

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Iteration of a map of an interval.
  cobweb: {
    height: 300, last: 250,
    desc: 'A square with the graph of a map of the interval from 0 to 1 in blue, and the diagonal. The yellow path goes from the start to the graph, across to the diagonal, and so on.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'fp-s', 4, () => change()); let x = 0.1; const change = () => { goals.update(); draw(); }, s = () => S.v / 8, W = 196, at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-90 + W * a, -88 + W * b]), f = (/** @type {number} */ t) => ramp(s(), t), lim = () => goal(s(), x), many = () => (s() === 1 ? Infinity : s() > 1 ? 3 : 1);
      function draw() {
        S.show(num(s())); fig.clear(); frame(P, 142, 126); const small = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }; P.path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { close: 1, fill: 'none', stroke: paint('line') }); P.text(at(1, 0), '1', small, 0, 18); P.text(at(0, 1), '1', small, -12, 5); P.text(at(0, 0), '0', small, -12, 5);
        P.path([at(0, 0), at(1, 1)], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.path(span(0, 1, 200).map((t) => at(t, f(t))), { stroke: paint('blue'), 'stroke-width': 3 }); const Z = [at(x, 0)]; let y = x; for (let i = 0; i < 40; i++) { const v = f(y); Z.push(at(y, v), at(v, v)); y = v; } P.path(Z, { stroke: paint('yellow'), 'stroke-width': 1.8 });
        for (const q of many() === 3 ? [0, 0.5, 1] : [0.5]) P.dot(at(q, q), 5, paint('green')); P.drag('x', 'the start', at(x, 0), { flat: true, step: W / 20, r: 8, ok: (/** @type {Pt} */ z) => z[0] > -92 && z[0] < 108, say: () => `x = ${num(x)}` }, (/** @type {Pt} */ z) => { const q = Math.round((20 * (z[0] + 90)) / W) / 20; if (q === x || q < 0 || q > 1) return; x = q; change(); });
        const l = lines(fig, 312), a = f(x), b = f(a), c = f(b), v = lim(); l(48, `slope in the middle: ${neg(s())}`, bold('blue')); l(84, `start ${num(x)}, then`, bold('yellow')); l(108, `${num(a, 3)}, ${num(b, 3)}, ${num(c, 3)}, …`, bold('yellow')); l(144, v === null ? 'the orbit has no limit' : `the orbit goes to ${num(v)}`, BOLD); l(180, many() === Infinity ? 'each point is fixed' : many() === 3 ? 'three fixed points' : 'one fixed point: 1/2', bold('green')); l(216, Math.abs(s()) < 1 ? 'f is a contraction' : 'f is not a contraction', { ...START, ...mid(Math.abs(s()) < 1 ? 'green' : 'pink') }); l(240, 'drag the yellow start');
      }
      const start = () => { S.v = 4; x = 0.1; };
      const goals = fig.goals({
        state: () => [S.v, x],
        targets: [
          { goal: 'Make a map with only one fixed point and an orbit that has no limit.', setup: start, check: () => (many() > 1 ? 'there is more than one fixed point.' : lim() === null || `the orbit goes to $${num(lim() ?? 0)}$.`), hint: 'The graph must go down steeply.', why: 'For the slope $-1$ the orbit jumps between two points, and for a steeper graph it ends in $0,1,0,1,\\dots$ So a fixed point can exist although the iteration does not find it. The condition that fails is $L\\lt1$. The space is complete, and $f$ maps it into itself.' },
          { goal: 'Make a map with more than one fixed point.', setup: start, check: () => many() > 1 || 'there is only one fixed point.', hint: 'The graph must meet the diagonal more than once.', why: 'This needs a slope of at least $1$. Two fixed points $p\\ne q$ satisfy $|f(p)-f(q)|=|p-q|$, and for a contraction the left side is smaller.' },
          { goal: 'Take a slope between $-1$ and $1$, and find a start whose orbit does not go to $\\frac12$.', setup: start, impossible: true, check: () => (Math.abs(s()) >= 1 ? 'the slope is not between $-1$ and $1$.' : 'the orbit goes to $\\frac12$.'), why: 'In each step the distance to $\\frac12$ is multiplied by $|s|$. After $n$ steps it is at most $|s|^n$, and this goes to $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A map of the disk.
  disk: {
    height: 300, last: 250,
    desc: 'The closed unit disk. Short grey strokes show in which direction the map moves the points. The yellow point x can be dragged, and an arrow leads to its image in blue.',
    draw(fig) {
      const U = 108, P = fig.plane(152, 140, U, 142 / U, 126 / U, true), S = slider(fig, 'fp-c', 3, () => change()), A = slider(fig, 'fp-a', 6, () => change()); let x = /** @type {Pt} */ ([-0.5, 0.3]); const change = () => { goals.update(); draw(); }, s = () => S.v / 8, a = () => (A.v * PI) / 12, f = (/** @type {Pt} */ z) => whirl(s(), a(), z), d = () => apart(x, f(x)), r = () => rest(s(), a()), edge = () => { const q = r(); return !q || Math.hypot(...q) > 0.9999; }, sh = (/** @type {Pt} */ z) => `(${neg(+z[0].toFixed(2) + 0)}, ${neg(+z[1].toFixed(2) + 0)})`;
      function draw() {
        S.show(`${S.v}/8`); A.show(`${15 * A.v}°`); fig.clear(); frame(P, 142 / U, 126 / U); P.path(span(0, 1, 72).slice(1).map((t) => /** @type {Pt} */ ([Math.cos(2 * PI * t), Math.sin(2 * PI * t)])), { close: 1, fill: wash('blue', 12), stroke: paint('blue'), 'stroke-width': 2 });
        for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) { const z = /** @type {Pt} */ ([i / 4.4, j / 4.4]); if (Math.hypot(...z) > 0.98) continue; const w = f(z); P.path([z, [z[0] + 0.16 * (w[0] - z[0]), z[1] + 0.16 * (w[1] - z[1])]], { stroke: paint('mute'), 'stroke-width': 1.6 }); P.dot(z, 1.8, paint('mute')); }
        const y = f(x); if (d() > 0.25) { const q = 1 - 0.09 / d(); arrow(P, x, [q * (y[0] - x[0]), q * (y[1] - x[1])], paint('green')); } P.dot(y, 6, paint('blue'), WHITE); P.drag('x', 'the point x', x, { step: 0.1, r: 8, ok: (/** @type {Pt} */ z) => Math.hypot(...z) < 1.03, say: () => sh(x) }, (/** @type {Pt} */ z) => { let q = /** @type {Pt} */ ([Math.round(10 * z[0]) / 10 + 0, Math.round(10 * z[1]) / 10 + 0]); if (Math.hypot(...q) > 1.0001 || (q[0] === x[0] && q[1] === x[1])) return; x = q; change(); });
        const l = lines(fig, 312), q = r(); l(48, `x = ${sh(x)}`, bold('yellow')); l(72, `f(x) = ${sh(y)}`, bold('blue')); l(108, `distance: ${d().toFixed(2)}`, BOLD); l(144, q ? (edge() ? 'fixed point on the edge' : 'fixed point inside the disk') : 'each point is fixed', bold('green')); l(192, 'grey: where the points go'); l(228, 'drag the yellow point');
      }
      const start = () => { S.v = 3; A.v = 6; x = [-0.5, 0.3]; };
      const goals = fig.goals({
        state: () => [S.v, A.v, ...x],
        targets: [
          { goal: 'Take the map from the start. Move $x$ so that the distance between $x$ and $f(x)$ is less than $0.1$.', setup: start, check: () => (S.v !== 3 || A.v !== 6 ? 'take $s=\\frac38$ and the angle $90^\\circ$.' : d() < 0.1) || `the distance is $${d().toFixed(2)}$.`, hint: 'The strokes turn around the fixed point.', why: 'For this map a point that moves so little lies close to the fixed point. The strokes turn around that point like water around a drain. In general a small distance does not say this.' },
          { goal: 'Choose the map so that a fixed point lies on the edge of the disk.', setup: start, check: () => edge() || 'the fixed point lies inside.', hint: 'Try the angle $0^\\circ$, or make $s$ as large as possible.', why: 'So it is important that the disk is closed. Without its edge, the map $x\\mapsto(1-s)x+(s,0)$ of the open disk has no fixed point for $0\\lt s\\lt1$.' },
          { goal: 'Choose the map so that no point of the disk is fixed.', setup: start, impossible: true, check: () => 'there is a fixed point.', why: 'This is Brouwer\'s theorem. It holds not only for these maps, but for each continuous map of the closed disk into itself.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sperner's lemma.
  sperner: {
    height: 300, last: 250,
    desc: 'A triangle that is cut into sixteen small triangles. Each of the fifteen corners has the label 1, 2 or 3. Small triangles with three different labels are green.',
    draw(fig) {
      const N = 4, G = grid(N), C = cells(N), P = fig.plane(152, 140, 1, 142, 126, true), first = [0, 0, 0, 1, 1, 0, 1, 1, 2, 2, 0, 1, 0, 1, 2]; let L = first.slice(), note = ''; const change = () => { goals.update(); draw(); }, at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([(-118 * p[0] + 118 * p[1]) / N, (-92 * (p[0] + p[1]) + 106 * p[2]) / N]), n = () => full(N, L).length, may = (/** @type {number} */ i) => [0, 1, 2].filter((k) => G[i][k] > 0), HUE = ['blue', 'yellow', 'pink'];
      function draw() {
        fig.clear(); frame(P, 142, 126); const F = full(N, L); for (const c of C) P.path(c.map((i) => at(G[i])), { close: 1, fill: F.includes(c) || F.some((q) => String(q) === String(c)) ? wash('green', 60) : 'none', stroke: paint('mute'), 'stroke-width': 1.2 });
        G.forEach((p, i) => { const z = at(p); P.tap(`p${i}`, `corner ${i + 1}, label ${L[i] + 1}`, false, corners(z[0] - 19, z[1] - 19, 38, 38), () => { const m = may(i); if (m.length < 2) note = 'here only one label is allowed'; else { note = ''; L = L.map((v, j) => (j === i ? m[(m.indexOf(v) + 1) % m.length] : v)); } change(); }); P.dot(z, 10, paint(HUE[L[i]]), { 'pointer-events': 'none' }); P.text(z, String(L[i] + 1), { ...NUM, fill: 'var(--on-accent)', 'pointer-events': 'none' }, 0, 5); });
        const l = lines(fig, 312); l(48, `green triangles: ${n()}`, bold('green')); l(84, 'on the lower side:'); l(108, 'only the labels 1 and 2'); l(144, 'on the other two sides:'); l(168, '1 and 3 on the left,'); l(192, '2 and 3 on the right'); l(228, note || 'tap a point: next label', note ? bold('pink') : START);
      }
      const start = () => { L = first.slice(); note = ''; };
      const goals = fig.goals({
        state: () => [...L],
        targets: [
          { goal: 'Label the points so that there is exactly one green triangle.', setup: start, check: () => n() === 1 || `there are $${n()}$ green triangles.`, hint: 'Change a point inside the triangle.', why: 'One is the smallest possible number. No labeling that respects the rules is without a green triangle.' },
          { goal: 'Label the points so that there are at least five green triangles.', setup: start, check: () => n() >= 5 || `there ${n() === 1 ? 'is $1$ green triangle' : `are $${n()}$ green triangles`}.`, hint: 'Neighbours should have different labels.', why: 'The number changes only by even amounts. It is always odd.' },
          { goal: 'Label the points so that the number of green triangles is even.', setup: start, impossible: true, check: () => `the number is $${n()}$, and this is odd.`, why: 'Think of each side of a small triangle with the labels $1$ and $2$ as a door. On the lower side of the large triangle the number of doors is odd. Each door leads into a small triangle, and only from a green triangle there is no second door out. So the paths through the doors join the green triangles in pairs, except for an odd number of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Maps of the unit ball of the space of sequences.
  shift: {
    height: 300, last: 250,
    desc: 'Bars show the first ten coordinates of a point x in the space of sequences. Yellow frames show the coordinates of its image T x.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), zero = () => Array(10).fill(0); let x = zero(), k = 's', note = ''; const change = () => { goals.update(); draw(); }, T = () => push([...x, 0], k === 'c'), d = () => apart([...x, 0], T()), size = (/** @type {number[]} */ v) => Math.hypot(...v), show = fig.choice('fp-k', () => k, (/** @type {string} */ v) => { k = v; x = zero(); note = ''; change(); });
      fig.press('fp-t', (/** @type {string} */ v) => { note = ''; if (v === '0') { if (!size(x)) note = 'x is already 0'; x = zero(); } else if (k === 's' && Math.abs(x[9]) > 1e-9) note = 'only ten coordinates fit here'; else { const y = T(); x = v === 't' ? y.slice(0, 10) : x.map((q, i) => (q + y[i]) / 2); } change(); });
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); const y = T(), w = 25, h = 184, b = -92; P.path([[-130, b], [130, b]], { stroke: paint('mute'), 'stroke-width': 1.2 }); x.forEach((v, i) => { const l = -125 + i * w; if (v > 0.002) P.path(corners(l + 3, b, w - 6, v * h), { close: 1, fill: paint('blue'), stroke: 'none' }); if (y[i] > 0.002) P.path(corners(l + 1, b, w - 2, y[i] * h), { close: 1, fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.5 }); P.text([l + w / 2, b], String(i + 1), { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }, 0, 18); });
        const l = lines(fig, 312), t = d(); l(48, k === 's' ? 'T moves all coordinates' : 'K moves all coordinates'); l(72, k === 's' ? 'by one place' : 'and makes them smaller'); l(108, `length of x: ${size(x).toFixed(3)}`, bold('blue')); l(132, `length of the image: ${size(y).toFixed(3)}`, bold('yellow')); l(168, `distance: ${t.toFixed(3)}`, bold(t < 0.01 ? 'green' : 'ink')); l(204, 'blue: x, yellow: the image'); if (note) l(240, note, bold('pink'));
      }
      const start = () => { x = zero(); k = 's'; note = ''; };
      const goals = fig.goals({
        state: () => [k, ...x],
        targets: [
          { goal: 'Take $T$ and find a point $x$ with the distance $\\sqrt2\\approx1.414$ from $T(x)$.', setup: start, check: () => (k !== 's' ? 'take the map $T$.' : Math.abs(d() - Math.SQRT2) < 1e-6 || `the distance is $${d().toFixed(3)}$.`), hint: 'Apply $T$ to $0$.', why: 'The point $(1,0,0,\\dots)$ goes to $(0,1,0,\\dots)$, then to $(0,0,1,0,\\dots)$ and so on. All these points have the distance $\\sqrt2$ from each other. So no subsequence converges.' },
          { goal: 'Take $K$ and find a point whose distance from its image is less than $0.01$.', setup: start, check: () => (k !== 'c' ? 'take the map $K$.' : d() < 0.01 || `the distance is $${d().toFixed(3)}$.`), hint: 'Go halfway to the image, again and again.', why: 'The points $K(x)$ lie in a compact set, because the coordinates with large numbers are very small. Schauder\'s theorem says that $K$ has a fixed point, and we have come close to it.' },
          { goal: 'Take $T$ and find a fixed point.', setup: start, impossible: true, check: () => (k !== 's' ? 'take the map $T$.' : `the distance is $${d().toFixed(3)}$.`), why: 'We have $|T(x)|=1$ for each $x$. So a fixed point has the length $1$, its first coordinate is $\\sqrt{1-1}=0$, then also the second one is $0$, and so on. But then the length is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Maps of the circle.
  circle: {
    height: 300, last: 250,
    desc: 'A square whose opposite sides are glued. The blue lines are the graph of a map of the circle, and the grey line is the diagonal. Green points mark where they meet.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'fp-d', 2, () => change()), C = slider(fig, 'fp-e', 2, () => change()), change = () => { goals.update(); draw(); }, W = 196, at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-90 + W * a, -88 + W * b]), c = () => C.v / 8, F = () => meets(D.v, c()), L = () => 1 - D.v;
      function draw() {
        D.show(neg(D.v)); C.show(`${C.v}/8`); fig.clear(); frame(P, 142, 126); const small = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }; P.path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { close: 1, fill: 'none', stroke: paint('line') }); P.text(at(1, 0), '1', small, 0, 18); P.text(at(0, 1), '1', small, -12, 5); P.text(at(0, 0), '0', small, -12, 5); P.path([at(0, 0), at(1, 1)], { stroke: paint('mute'), 'stroke-width': 1.8 });
        const cut = [0, 1]; if (D.v) for (let k = -5; k < 6; k++) { const x = (k - c()) / D.v; if (x > 1e-9 && x < 1 - 1e-9) cut.push(x); } cut.sort((x, y) => x - y); for (let i = 1; i < cut.length; i++) { const p = cut[i - 1], q = cut[i], m = D.v * ((p + q) / 2) + c(), k = Math.floor(m + 1e-9); P.path([at(p, D.v * p + c() - k), at(q, D.v * q + c() - k)], { stroke: paint('blue'), 'stroke-width': 3 }); }
        const Z = F(); for (const x of Z ?? []) P.dot(at(x, x), 6, paint('green'), WHITE);
        const l = lines(fig, 312), n = Z ? Z.length : 0; l(48, `f(x) = ${D.v === 0 ? '' : D.v === 1 ? 'x' : D.v === -1 ? '−x' : `${neg(D.v)}x`}${C.v ? `${D.v ? ' + ' : ''}${C.v}/8` : D.v ? '' : '0'}`, bold('blue')); l(72, `degree: ${neg(D.v)}`); l(108, Z ? `fixed points: ${n}` : 'each point is fixed', bold('green')); l(144, `Λ(f) = 1 − ${D.v < 0 ? `(${neg(D.v)})` : D.v} = ${neg(L())}`, BOLD); l(180, L() ? 'there must be a fixed point' : 'the theorem says nothing', bold(L() ? 'green' : 'pink')); l(216, 'grey: the diagonal');
      }
      const start = () => { D.v = 2; C.v = 2; };
      const goals = fig.goals({
        state: () => [D.v, C.v],
        targets: [
          { goal: 'Find a map with exactly four fixed points.', setup: start, check: () => F()?.length === 4 || (F() ? `there ${F()?.length === 1 ? 'is one' : F()?.length ? `are $${F()?.length}$` : 'is none'}.` : 'each point is fixed.'), hint: 'The graph can also go down.', why: 'For the degree $-3$ we have $\\Lambda(f)=4$. Each of the four points counts with the same sign, because the graph crosses the diagonal in the same direction each time.' },
          { goal: 'Find a map without a fixed point.', setup: start, check: () => F()?.length === 0 || (F() ? 'there is a fixed point.' : 'each point is fixed.'), hint: 'The graph must be parallel to the diagonal.', why: 'This is a rotation of the circle. Its degree is $1$ and $\\Lambda(f)=0$. The circle has a hole, and this makes such a map possible.' },
          { goal: 'Find a map with the degree $0$ and without a fixed point.', setup: start, impossible: true, check: () => (D.v ? `the degree is $${D.v}$.` : 'there is a fixed point.'), why: 'For the degree $0$ we have $\\Lambda(f)=1$. A graph that comes back at the same height must meet the diagonal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A set-valued map of an interval.
  jump: {
    height: 300, last: 250,
    desc: 'A square with the diagonal and the graph of a map with a jump. The gap in the graph can be filled with a vertical segment.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'fp-l', 2, () => change()), B = slider(fig, 'fp-r', 8, () => change()); let k = '0'; const change = () => { goals.update(); draw(); }, show = fig.choice('fp-g', () => k, (/** @type {string} */ v) => { k = v; change(); }), W = 196, at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-90 + W * a, -88 + W * b]), a = 0.45, l0 = () => A.v / 10, r0 = () => B.v / 10, on = () => k === '1', F = () => caught(l0(), r0(), a, on());
      function draw() {
        show(); A.show(num(l0())); B.show(num(r0())); fig.clear(); frame(P, 142, 126); const small = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }; P.path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { close: 1, fill: 'none', stroke: paint('line') }); P.text(at(1, 0), '1', small, 0, 18); P.text(at(0, 1), '1', small, -12, 5); P.text(at(a, 0), '0.45', small, 0, 18); P.path([at(0, 0), at(1, 1)], { stroke: paint('mute'), 'stroke-width': 1.8 });
        P.path([at(0, l0()), at(a, l0())], { stroke: paint('blue'), 'stroke-width': 4 }); P.path([at(a, r0()), at(1, r0())], { stroke: paint('blue'), 'stroke-width': 4 }); if (on()) P.path([at(a, l0()), at(a, r0())], { stroke: paint('yellow'), 'stroke-width': 5 }); for (const x of F()) P.dot(at(x, x), 7, paint('green'), WHITE);
        const l = lines(fig, 312), Z = F(); l(48, `left of the jump: ${num(l0())}`, bold('blue')); l(72, `right of the jump: ${num(r0())}`, bold('blue')); l(108, on() ? 'at the jump: all values' : 'at the jump: a gap', bold(on() ? 'yellow' : 'ink')); if (on()) l(132, `from ${num(Math.min(l0(), r0()))} to ${num(Math.max(l0(), r0()))}`, bold('yellow')); l(168, Z.length ? `fixed points: ${Z.map((x) => num(x)).join(', ')}` : 'no fixed point', bold(Z.length ? 'green' : 'pink')); l(204, 'grey: the diagonal');
      }
      const start = () => { A.v = 2; B.v = 8; k = '0'; };
      const goals = fig.goals({
        state: () => [A.v, B.v, k],
        targets: [
          { goal: 'Leave the gap open and make a map without a fixed point.', setup: start, check: () => (on() ? 'the gap is filled.' : !F().length || 'there is a fixed point.'), hint: 'The graph must jump over the diagonal from above.', why: 'The left value lies above the diagonal and the right value below it. The map is not continuous, so Brouwer\'s theorem does not apply.' },
          { goal: 'Fill the gap and make a map whose only fixed point is the jump.', setup: start, check: () => (!on() ? 'the gap is open.' : (F().length === 1 && F()[0] === a) || (F().length > 1 ? 'there is more than one fixed point.' : 'the fixed point is not at the jump.')), hint: 'The left value must be larger than $0.45$, and the right one smaller.', why: 'Now the point $0.45$ belongs to the set of its values. In a game this is the typical case: the player does not prefer any answer, and may mix them.' },
          { goal: 'Fill the gap and make a map without a fixed point.', setup: start, impossible: true, check: () => (!on() ? 'the gap is open.' : 'there is a fixed point.'), why: 'With the filled gap the graph is connected. It begins above the diagonal or on it, and it ends below or on it. So it must meet the diagonal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A budget for an orbit.
  budget: {
    height: 300, last: 250,
    desc: 'The interval from 0 to 2 with a falling line, the budget. A yellow point moves to the right, and each step costs its length.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let x0 = 0, x = 0, way = [0], note = ''; const change = () => { goals.update(); draw(); }, at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-110 + 110 * a, -78 + 86 * b]), near = () => (x < 1 ? 1 : 2);
      fig.press('fp-b', (/** @type {string} */ v) => { note = ''; if (v === '0') { if (way.length === 1) note = 'x is at the start'; x = x0; way = [x0]; } else if (x === 2) note = 'T(2) = 2: nothing moves'; else if (v === 't') { if (way.length > 30 || near() - x < 0.004 && x !== 1) note = 'the steps are too small to see'; else { x = climb(x); way = [...way, x]; } } else { x = near(); way = [...way, x]; } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const small = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }; P.path([at(0, 0), at(2, 0)], { stroke: paint('mute'), 'stroke-width': 1.5 }); for (const t of [0, 1, 2]) { P.path([at(t, 0), at(t, -0.05)], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.text(at(t, 0), String(t), small, 0, 34); } P.path([at(0, 2), at(2, 0)], { stroke: paint('blue'), 'stroke-width': 3 }); P.text(at(1, 1), 'φ', { ...NUM, ...mid('blue') }, 14, -8);
        way.forEach((t, i) => { if (i) P.path([at(way[i - 1], 0), at(t, 0)], { stroke: paint(i % 2 ? 'green' : 'orange'), 'stroke-width': 6 }); }); for (const t of way) if (t < 2) P.path([at(t, 0), at(t, 2 - t)], { stroke: paint('blue'), 'stroke-width': 1, 'stroke-dasharray': '3 3' }); P.dot(at(x, 0), 8, paint('yellow'), WHITE);
        const l = lines(fig, 312); l(48, `x = ${num(x, 3)}`, bold('yellow')); l(72, `T(x) = ${num(climb(x), 3)}`); l(108, `way so far: ${num(x - x0, 3)}`, bold('green')); l(132, `budget left: ${num(2 - x, 3)}`, bold('blue')); l(168, x === 2 ? 'x is a fixed point' : 'x is not a fixed point', bold(x === 2 ? 'green' : 'ink')); l(204, 'blue line: the budget φ'); if (note) l(240, note, bold('pink'));
      }
      const start = () => { x0 = 0; x = 0; way = [0]; note = ''; };
      const goals = fig.goals({
        state: () => [...way],
        targets: [
          { goal: 'Reach the point $1$.', setup: start, check: () => x === 1 || (x < 1 ? '$x$ is still smaller than $1$.' : '$x$ is already larger than $1$.'), hint: 'No number of steps is enough. Go to the limit.', why: 'The point $1$ is the limit of the orbit, but it is not a fixed point: $T(1)=\\frac32$. The map is not continuous at $1$. So the limit of an orbit need not be a solution.' },
          { goal: 'Reach a fixed point.', setup: start, check: () => x === 2 || '$T$ still moves $x$.', hint: 'After the first limit simply go on.', why: 'We needed two limits. In general one can need many more of them. That is why the proof does not follow an orbit, but uses an order.' },
          { goal: 'Make the way longer than the budget at the start.', setup: start, impossible: true, check: () => `the way is $${num(x - x0, 3)}$, and the budget at the start was $2$.`, why: 'Each step costs its length, and the budget never becomes negative. So the whole way is at most $\\varphi(x_0)=2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Iteration for a differential equation.
  picard: {
    height: 300, last: 250,
    desc: 'The exponential function on an interval from 0 to h in grey and the n-th approximation in blue.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'fp-n', 0, () => change()), H = slider(fig, 'fp-h', 2, () => change()), change = () => { goals.update(); draw(); }, h = () => H.v / 2, err = () => Math.exp(h()) - partial(N.v, h()), at = (/** @type {number} */ t, /** @type {number} */ y) => /** @type {Pt} */ ([-106 + 112 * t, -92 + 26.5 * y]);
      function draw() {
        N.show(num(N.v)); H.show(num(h())); fig.clear(); frame(P, 142, 126); const small = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }; P.path([at(0, 0), at(2, 0)], { stroke: paint('mute') }); P.path([at(0, 0), at(0, 8)], { stroke: paint('mute') }); for (const t of [0, 1, 2]) P.text(at(t, 0), String(t), small, 0, 18); for (const y of [2, 4, 6]) P.text(at(0, y), String(y), small, -13, 4); P.path([at(h(), 0), at(h(), 7.6)], { stroke: paint('line'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
        P.path(span(0, h(), 60).map((t) => at(t, Math.exp(t))), { stroke: paint('mute'), 'stroke-width': 6 }); P.path(span(0, h(), 60).map((t) => at(t, partial(N.v, t))), { stroke: paint('blue'), 'stroke-width': 3 });
        const l = lines(fig, 312), e = err(); l(48, `after ${N.v} ${N.v === 1 ? 'step' : 'steps'}`, bold('blue')); l(72, 'grey: the solution eᵗ'); l(108, `largest error: ${e >= 0.001 ? e.toFixed(3) : 'below 0.001'}`, BOLD); l(144, `L = h = ${num(h())}`, bold(h() < 1 ? 'green' : 'pink')); l(168, h() < 1 ? 'T is a contraction' : 'T is not a contraction', bold(h() < 1 ? 'green' : 'pink')); l(204, 'to the right: t');
      }
      const start = () => { N.v = 0; H.v = 2; };
      const goals = fig.goals({
        state: () => [N.v, H.v],
        targets: [
          { goal: 'Take $h=\\frac12$ and make the largest error smaller than $0.01$.', setup: start, check: () => (H.v !== 1 ? '$h$ is not $\\frac12$.' : err() < 0.01 || `the error is $${err().toFixed(3)}$.`), hint: 'Do more steps.', why: 'Here $T$ is a contraction with $L=\\frac12$. Each step makes the error at least two times smaller. In fact three steps are enough.' },
          { goal: 'Take an interval for which $T$ is not a contraction, and make the error smaller than $0.01$ all the same.', setup: start, check: () => (h() < 1 ? 'here $T$ is a contraction.' : err() < 0.01 || `the error is $${err().toFixed(3)}$.`), hint: 'Do as many steps as possible.', why: 'The condition of the theorem is sufficient, but not necessary. Here $n$ steps together have the factor $\\frac{h^n}{n!}$, and for large $n$ this is smaller than $1$.' },
          { goal: 'Reach the solution exactly after finitely many steps.', setup: start, impossible: true, check: () => 'there is still an error.', why: 'Each approximation is a polynomial, $1+t+\\dots+\\frac{t^n}{n!}$. The solution $e^t$ is not a polynomial.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
