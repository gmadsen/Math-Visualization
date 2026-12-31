// ABOUTME: The figures of the representation theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/representation-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, add, circle, fmt, mul, num, pol, sub } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 }, THICK = { 'font-weight': 700 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` }), mid = (/** @type {string} */ c) => ({ fill: `var(--${c})` });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {Pt} */ a, /** @type {Pt} */ b, e = 1e-6) => abs(sub(a, b)) < e;
const mod = (/** @type {number} */ x, /** @type {number} */ n) => ((x % n) + n) % n;
const list = (/** @type {number[]} */ v) => `(${v.map((x) => num(x)).join(', ')})`;
const tex = (/** @type {string} */ s) => s.replaceAll('−', '-');
const zero = (/** @type {number} */ x) => Math.abs(x) < 1e-9;
/** A panel without grid, in pixels: its frame. @param {any} P @param {number} a @param {number} b */
const panel = (P, a, b) => P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** Values that the reader drags up and down at the places 1, 2, 3 … of a chart. @param {any} K @param {number} unit pixels per unit @param {number[]} v @param {Pt} range @param {string[]} names @param {(i: number, x: number) => void} set */
function values(K, unit, v, [lo, hi], names, set) {
  v.forEach((x, i) => {
    const [px, py] = K.at([i + 1, 0]), top = K.at([i + 1, x])[1], w = 26;
    K.plane.cell(px - w / 2, Math.min(py, top), w, Math.abs(top - py), 'var(--blue)', 0.45);
    K.plane.drag('x' + (i + 1), names[i], K.at([i + 1, x]), { vert: true, step: 0.01, r: 8, ok: (/** @type {Pt} */ z) => { const y = Math.round((z[1] - py) / unit); return y >= lo && y <= hi; }, by: (/** @type {Pt} */ d) => [px, py + unit * Math.max(lo, Math.min(hi, x + d[1]))], say: () => num(x) }, (/** @type {Pt} */ z) => { const y = Math.round((z[1] - py) / unit) + 0; if (y !== x) set(i, y); });
  });
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The dimension of the space spanned by the six rearrangements of (a, b, c). @param {number[]} v */
export const spanOfLetters = (v) => (v.every((x) => x === v[0]) ? (v[0] ? 1 : 0) : v[0] + v[1] + v[2] === 0 ? 2 : 3);
/** Multiplicities of 1, ε and V in a class function of S₃, given on e, (12), (123). @param {number[]} f */
export const partsS3 = ([a, b, c]) => [(a + 3 * b + 2 * c) / 6, (a - 3 * b + 2 * c) / 6, (a - c) / 3];
/** @type {Record<string, { order: number, classes: string[], sizes: number[], rows: number[][], names: string[], last: number[] }>} */
export const TABLES = {
  s4: { order: 24, classes: ['e', '(12)', '(12)(34)', '(123)', '(1234)'], sizes: [1, 6, 3, 8, 6], names: ['1', 'ε', 'V', 'εV'], rows: [[1, 1, 1, 1, 1], [1, -1, 1, 1, -1], [3, 1, -1, 0, -1], [3, -1, -1, 0, 1]], last: [2, 0, 2, -1, 0] },
  d4: { order: 8, classes: ['1', 'r^2', 'r', 's', 'sr'], sizes: [1, 1, 2, 2, 2], names: ['1', 'α', 'β', 'αβ'], rows: [[1, 1, 1, 1, 1], [1, 1, 1, -1, -1], [1, 1, -1, 1, -1], [1, 1, -1, -1, 1]], last: [2, -2, 0, 0, 0] },
};
/** The inner product of two rows of a table with real values. @param {string} t @param {number[]} f @param {number[]} g */
export const inner = (t, f, g) => TABLES[t].sizes.reduce((s, n, i) => s + n * f[i] * g[i], 0) / TABLES[t].order;
/** The coefficient of the character j ↦ i^{jk} in a function on Z/4. @param {number[]} f @param {number} k @returns {Pt} */
export const fourier = (f, k) => f.reduce((s, x, j) => add(s, pol(x / 4, (-Math.PI / 2) * j * k)), /** @type {Pt} */ ([0, 0]));
/** The eight symmetries of the square as permutations of its corners 0–3 (in order round it). */
export const SQUARE = [0, 1, 2, 3].flatMap((k) => [[0, 1, 2, 3].map((i) => (i + k) % 4), [0, 1, 2, 3].map((i) => mod(k - i, 4))]);
/** The colouring c after the symmetry g. @param {number[]} g @param {number[]} c */
const moved = (g, c) => g.map((i) => c[i]);
/** The orbit and the stabiliser of a colouring. @param {number[]} c */
export function orbit(c) {
  /** @type {Map<string, number[]>} */ const all = new Map(); const fix = [];
  for (const g of SQUARE) { const d = moved(g, c); all.set(d.join(''), d); if (d.join('') === c.join('')) fix.push(g); }
  return { orbit: [...all.values()], fix };
}
/** Induction to S₃: for each subgroup, its irreducible representations and their multiplicities in 1, ε, V. */
export const INDUCED = /** @type {Record<string, { name: string, index: number, w: { name: string, m: number[] }[] }>} */ ({
  one: { name: '{e}', index: 6, w: [{ name: '1', m: [1, 1, 2] }] },
  two: { name: '⟨(12)⟩', index: 3, w: [{ name: '1', m: [1, 0, 1] }, { name: 'sign', m: [0, 1, 1] }] },
  three: { name: '⟨(123)⟩', index: 2, w: [{ name: '1', m: [1, 1, 0] }, { name: 'ω', m: [0, 0, 1] }, { name: 'ω^2', m: [0, 0, 1] }] },
});
/** The hook lengths of a partition, row by row. @param {number[]} p */
export const hooks = (p) => p.map((n, r) => Array.from({ length: n }, (_, c) => n - c + p.filter((m) => m > c).length - r - 1));
const factorial = (/** @type {number} */ n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
const total = (/** @type {number[]} */ p) => p.reduce((s, x) => s + x, 0);
/** The dimension of the representation of Sₙ with the partition p. @param {number[]} p */
export const dimension = (p) => factorial(total(p)) / hooks(p).flat().reduce((s, h) => s * h, 1);
/** The partitions with one box less. @param {number[]} p */
export const smaller = (p) => p.flatMap((n, r) => (n > (p[r + 1] ?? 0) ? [p.map((m, i) => (i === r ? m - 1 : m)).filter((m) => m)] : []));
const binomial = (/** @type {number} */ n, /** @type {number} */ k) => (k < 0 || k > n ? 0 : factorial(n) / factorial(k) / factorial(n - k));
/** How often V_n lies in the k-th tensor power of V_1. @param {number} k @param {number} n */
export const inPower = (k, n) => ((k - n) % 2 || n > k ? 0 : binomial(k, (k - n) / 2) - binomial(k, (k - n) / 2 - 1));
/** Weyl's density times the characters of the k-th power of V_1 and of V_n. @param {number} k @param {number} n @param {number} t */
export const integrand = (k, n, t) => (2 / Math.PI) * Math.sin(t) * (2 * Math.cos(t)) ** k * Math.sin((n + 1) * t);
/** The highest weights in V_m ⊗ V_n. @param {number} m @param {number} n */
export const clebsch = (m, n) => Array.from({ length: Math.min(m, n) + 1 }, (_, r) => m + n - 2 * r);

const ROW = ['yellow', 'blue', 'pink', 'green', 'violet'];

export const FIGURES = {
  // Turns as a representation of the cyclic group of order 6.
  turn: {
    height: 300, last: 204,
    desc: 'A circle with the vector v and its images under the powers of a turn by the angle θ.',
    draw(fig) {
      const P = fig.plane(150, 145, 80, 1.82, 1.7, true), ti = fig.control('re-t', 2), to = fig.control('re-t-v'), t = () => +ti.value, good = () => (6 * t()) % 24 === 0, order = () => { let n = 1; while ((n * t()) % 24) n++; return n; }, change = () => { goals.update(); draw(); };
      ti.addEventListener('input', change);
      function draw() {
        fig.clear(); to.textContent = `θ = ${15 * t()}°`; const w = lines(fig, 316), at = (/** @type {number} */ k, r = 1) => pol(r, (Math.PI / 12) * t() * k); panel(P, 1.82, 1.7); P.ring([0, 0], 1, { stroke: 'var(--line)' });
        for (let k = 0; k < 6; k++) if (t()) P.path([at(k), at(k + 1)], { stroke: 'var(--blue)', 'stroke-width': 1.5 });
        /** @type {Map<number, number[]>} */ const names = new Map(); for (let k = 0; k <= 6; k++) { const a = (k * t()) % 24; names.set(a, [...(names.get(a) ?? []), k]); }
        for (const [a, ks] of names) { const s = ks.length > 3 ? '0 to 6' : ks.join(', '), last = ks.includes(6), z = pol(1, (Math.PI / 12) * a); P.dot(z, ks[0] ? 6 : 8, ks[0] === 0 ? 'var(--yellow)' : last ? 'var(--pink)' : 'var(--blue)'); P.text(z, s, { 'font-size': 13, fill: ks[0] === 0 ? 'var(--yellow)' : last ? 'var(--pink)' : 'var(--ink)' }, (10 + 3.5 * s.length) * z[0], 5 - 17 * z[1]); }
        w(44, `ρ(g) = the turn by ${15 * t()}°`, BOLD); w(76, 'the point k is ρ(g)^k v'); w(116, `ρ(g)^6 = the turn by ${90 * t()}°`, ink(good() ? 'yellow' : 'pink')); w(140, good() ? 'this is the identity:' : 'this is not the identity:'); w(164, good() ? 'a representation of C_6' : 'no representation of C_6', bold(good() ? 'green' : 'pink')); if (good()) w(204, `ρ(G) has ${order()} element${order() === 1 ? '' : 's'}`);
      }
      const setup = () => { ti.value = 2; }, not = () => !good() && `$\\rho(g)^6$ is the turn by $${90 * t()}^\\circ$, and this is not the identity.`;
      const goals = fig.goals({
        state: () => t(),
        targets: [
          { goal: 'Find a representation of $C_6$ for which $\\rho(g^k)\\ne1$ for $k=1,\\dots,5$.', setup, check: () => not() || order() === 6 || `$\\rho(g)^{${order()}}$ is the identity already.`, hint: 'The six points must be the corners of a hexagon.', why: 'The turn by $60^\\circ$, or by $300^\\circ$, has order $6$. Such a representation is called faithful: different elements of the group have different matrices.' },
          { goal: 'Find a representation of $C_6$ that is not faithful, with $\\rho(g)\\ne1$.', setup, check: () => not() || (order() === 1 ? '$\\rho(g)=1$.' : order() < 6 || 'this one is faithful.'), hint: 'The rule asks only for $\\rho(g)^6=1$. The order of $\\rho(g)$ may be smaller than $6$.', why: 'The order of $\\rho(g)$ must divide $6$. It can be $2$ or $3$, and then several elements of the group have the same matrix.' },
          { goal: 'Find a representation of $C_6$ for which $\\rho(g^2)$ is a turn by $90^\\circ$ or $270^\\circ$.', setup, impossible: true, check: () => not() || `$\\rho(g^2)$ is the turn by $${(30 * t()) % 360}^\\circ$.`, why: '$(g^2)^3=1$, so three times this turn must be the identity. But three quarter turns are not. A representation must respect every equation of the group.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The permutation representation on three letters.
  letters: {
    height: 330,
    desc: 'Left, the three coordinates of a vector v as movable points. Right, the six vectors that we get by permuting the coordinates, seen along the line of the constant vectors.',
    draw(fig) {
      const U = 230 / 7, K = chart(fig, 145, 130, 230, 230, [0, 3.7], [-3.5, 3.5]), P = fig.plane(435, 130, 21, 5.5, 5.5, true); let v = [2, 1, 0];
      const change = () => { goals.update(); draw(); }, dim = () => spanOfLetters(v), AX = [90, 210, 330].map((d) => pol(Math.sqrt(2 / 3), (d * Math.PI) / 180)), flat = (/** @type {number[]} */ u) => u.reduce((s, x, i) => add(s, [x * AX[i][0], x * AX[i][1]]), /** @type {Pt} */ ([0, 0]));
      const ORDER = [[0, 1, 2], [1, 0, 2], [1, 2, 0], [2, 1, 0], [2, 0, 1], [0, 2, 1]];
      function draw() {
        fig.clear(); K.frame([], [-3, -2, -1, 0, 1, 2, 3]); values(K, U, v, [-3, 3], ['the first coordinate', 'the second coordinate', 'the third coordinate'], (i, x) => { v = v.map((y, j) => (j === i ? x : y)); change(); });
        panel(P, 5.5, 5.5); AX.forEach((a, i) => { P.path([[0, 0], [a[0] * 5.2, a[1] * 5.2]], { stroke: 'var(--line)', 'stroke-width': 1 }); P.text([a[0] * 5.4, a[1] * 5.4], 'e_' + (i + 1), TICK, i ? 0 : 14, i ? 12 : 8); });
        const pts = ORDER.map((o) => flat(o.map((i) => v[i]))); P.path([...pts].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])), { close: 1, stroke: 'var(--green)', 'stroke-width': 1.5, fill: wash('green', 12) }); pts.forEach((z, i) => P.dot(z, i ? 5 : 8, i ? 'var(--green)' : 'var(--yellow)'));
        const m = (v[0] + v[1] + v[2]) / 3; fig.write(145, 274, `v = ${list(v)}`, { ...THICK, fill: 'var(--yellow)' }); fig.write(435, 274, `average of the coordinates: ${num(m)}`); fig.write(290, 312, dim() ? `the images span a space of dimension ${dim()}` : 'v = 0', { ...THICK, 'font-size': 14 });
      }
      const setup = () => { v = [2, 1, 0]; }, now = () => (dim() ? `the images of $v$ span a space of dimension $${dim()}$.` : '$v=0$.');
      const goals = fig.goals({
        state: () => v,
        targets: [
          { goal: 'Find a vector whose images span only a line.', setup, check: () => dim() === 1 || now(), hint: 'Every image must be a multiple of $v$. Which vectors do not change at all?', why: 'The constant vectors $(c,c,c)$ form an invariant line. On the right we look along this line, so all of them are at the centre.' },
          { goal: 'Find a vector whose images span a plane.', setup, check: () => dim() === 2 || now(), hint: 'What do all images of $v$ have in common?', why: 'All images of $v$ have the same sum of coordinates. If this sum is $0$, they stay in the plane $x_1+x_2+x_3=0$. So $\\mathbb C^3$ is the sum of an invariant line and an invariant plane.' },
          { goal: 'Find a vector that is not constant, whose images span only a line.', setup, impossible: true, check: () => now(), why: 'If $x_1\\ne x_2$, then the span contains $v-(1\\,2)v=(x_1-x_2)(1,-1,0)$, and with it $(0,1,-1)$. So it contains the whole plane $x_1+x_2+x_3=0$. This plane is irreducible.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Invariant lines of a mirror and of a shear.
  invariant: {
    height: 320,
    desc: 'The plane with a movable line L through 0 and its image under a mirror, or its images under the powers of a shear.',
    draw(fig) {
      const P = fig.plane(145, 145, 37, 3.4); let g = 'mirror', d = /** @type {Pt} */ ([1, 2]);
      const change = () => { goals.update(); draw(); }, btn = fig.choice('ma-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), act = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ (g === 'mirror' ? [y, x] : [x + y, y]), cross = (/** @type {Pt} */ a, /** @type {Pt} */ b) => a[0] * b[1] - a[1] * b[0], fixed = () => zero(cross(d, act(d))), isW = () => zero(cross(d, g === 'mirror' ? [1, 1] : [1, 0]));
      const through = (/** @type {Pt} */ v, /** @type {any} */ style) => { const k = 3.4 / Math.max(Math.abs(v[0]), Math.abs(v[1])); P.path([[-v[0] * k, -v[1] * k], [v[0] * k, v[1] * k]], style); };
      function draw() {
        btn(); fig.clear(); const w = lines(fig, 310), mirror = g === 'mirror';
        if (mirror) { through([1, 1], { stroke: 'var(--violet)', 'stroke-width': 3 }); if (!isW()) through([1, -1], { stroke: 'var(--green)', 'stroke-width': 3 }); }
        let v = d; for (let k = 0; k < (mirror ? 1 : 4); k++) { v = act(v); if (!fixed()) through(v, { stroke: 'var(--pink)', 'stroke-width': 2, 'stroke-dasharray': '6 4', opacity: 1 - 0.2 * k }); }
        through(d, { stroke: 'var(--yellow)', 'stroke-width': 2.5 }); P.drag('d', 'a point of the line L', d, { ok: (/** @type {Pt} */ z) => Math.max(Math.abs(z[0]), Math.abs(z[1])) <= 3 && abs(z) > 0.1, step: 0.5 }, (/** @type {Pt} */ z) => { d = z; change(); });
        w(40, mirror ? 'g(x, y) = (y, x)' : 'g(x, y) = (x + y, y)', BOLD); w(72, 'yellow: the line L', ink('yellow')); w(96, fixed() ? 'gL = L: L is invariant' : mirror ? 'dashed: the line gL' : 'dashed: gL, g^2L, g^3L, g^4L', fixed() ? bold('yellow') : ink('pink'));
        if (mirror) { w(136, 'violet: the invariant line W', ink('violet')); w(168, isW() ? 'L = W is no complement' : 'green: the kernel of the average', ink('green')); w(192, isW() ? '' : 'of the projections to W', ink('green')); w(216, isW() ? '' : 'along L and along gL', ink('green')); }
      }
      const setup = (/** @type {string} */ v) => () => { g = v; d = [1, 2]; }, not = (/** @type {string} */ v) => g !== v && 'this is the other map.';
      const goals = fig.goals({
        state: () => [g, d],
        targets: [
          { goal: 'Take the mirror. Find an invariant line $L$ that is not the violet line $W$.', setup: setup('mirror'), check: () => not('mirror') || (isW() ? 'this is $W$ itself.' : fixed() || '$gL$ is another line.'), hint: 'A mirror moves every point, except those on its axis. Which line goes to itself, but not point by point?', why: 'The mirror sends $(1,-1)$ to $(-1,1)$, its opposite. The average of the two projections has this line as its kernel, whatever $L$ you begin with.' },
          { goal: 'Take the shear. Find an invariant line.', setup: setup('shear'), check: () => not('shear') || fixed() || '$gL$ is another line.', hint: 'The images of $L$ come closer and closer to one line.', why: '$g(x,0)=(x,0)$, so the $x$-axis is invariant.' },
          { goal: 'Take the shear. Find a second invariant line.', setup: setup('shear'), impossible: true, check: () => not('shear') || (fixed() ? 'this is the $x$-axis.' : '$gL$ is another line.'), why: 'If $y\\ne0$, then $g(x,y)-(x,y)=(y,0)$ is not on the line through $(x,y)$. So the $x$-axis has no invariant complement. The powers of $g$ form an infinite group, and we cannot average over it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which matrices commute with the symmetries of a triangle?
  commute: {
    height: 320,
    desc: 'A triangle with the corners 1, 2, 3 and its image under a linear map T. The images of the two basis vectors are movable.',
    draw(fig) {
      const P = fig.plane(145, 145, 40, 3.3); let G = 's3', a = /** @type {Pt} */ ([1, 0.5]), b = /** @type {Pt} */ ([0.5, 1.5]);
      const change = () => { goals.update(); draw(); }, btn = fig.choice('sc-g', () => G, (/** @type {string} */ v) => { G = v; change(); }), T = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([x * a[0] + y * b[0], x * a[1] + y * b[1]]), PTS = [90, 210, 330].map((t) => pol(1, (t * Math.PI) / 180));
      const turns = () => zero(b[0] + a[1]) && zero(b[1] - a[0]), mirrors = () => zero(a[1]) && zero(b[0]), scalar = () => mirrors() && zero(b[1] - a[0]), none = () => near(a, [0, 0]) && near(b, [0, 0]), all = () => turns() && (G === 'c3' || mirrors());
      function draw() {
        btn(); fig.clear(); const w = lines(fig, 310), im = PTS.map(T);
        P.path(PTS, { close: 1, stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); P.path(im, { close: 1, stroke: 'var(--green)', 'stroke-width': 2, fill: wash('green', 14) });
        /** @type {Pt[]} */ const taken = [a, b]; im.forEach((z, i) => { const at = add(z, z.map((x) => (0.42 * x) / (abs(z) || 1))); if (taken.some((q) => abs(sub(q, at)) < 0.5)) return; taken.push(at); P.text(at, String(i + 1), { fill: 'var(--green)', 'font-weight': 700 }, 0, 5); }); PTS.forEach((z, i) => { P.dot(z, 3, 'var(--mute)'); const at = /** @type {Pt} */ ([z[0] * 0.65, z[1] * 0.65]); if (taken.every((q) => abs(sub(q, at)) > 0.45)) P.text(at, String(i + 1), TICK, 0, 5); });
        P.path([[0, 0], a], { stroke: 'var(--yellow)', 'stroke-width': 1.5 }); P.path([[0, 0], b], { stroke: 'var(--blue)', 'stroke-width': 1.5 }); const ok = (/** @type {Pt} */ z) => Math.max(Math.abs(z[0]), Math.abs(z[1])) <= 2;
        P.drag('b', 'the image of the second basis vector', b, { ok, step: 0.5, color: 'var(--blue)' }, (/** @type {Pt} */ z) => { b = z; change(); }); P.drag('a', 'the image of the first basis vector', a, { ok, step: 0.5, r: 7 }, (/** @type {Pt} */ z) => { a = z; change(); });
        w(40, `T(1, 0) = ${list(a)}`, bold('yellow')); w(64, `T(0, 1) = ${list(b)}`, bold('blue')); w(104, `T commutes with the turns: ${turns() ? 'yes' : 'no'}`); if (G === 's3') w(128, `T commutes with the mirrors: ${mirrors() && turns() ? 'yes' : 'no'}`); w(168, all() ? 'T is an intertwiner' : 'T is not an intertwiner', bold(all() ? 'green' : 'pink')); w(200, 'green: the image of the triangle', ink('green'));
      }
      const setup = (/** @type {string} */ v) => () => { G = v; a = [1, 0.5]; b = [0.5, 1.5]; }, not = (/** @type {string} */ v) => (G !== v ? 'this is the other group.' : none() ? '$T=0$.' : !all() && '$T$ does not commute with the whole group.'), one = () => near(a, [1, 0]) && near(b, [0, 1]);
      const goals = fig.goals({
        state: () => [G, a, b],
        targets: [
          { goal: 'Take the group $S_3$. Find a matrix $T$ that commutes with all its elements, with $T\\ne0$ and $T\\ne1$.', setup: setup('s3'), check: () => not('s3') || (one() ? '$T=1$.' : true), hint: 'The green triangle must have all symmetries of the grey one.', why: 'The matrices $T=\\lambda\\cdot1$ commute with every matrix. Here they are the only ones.' },
          { goal: 'Take only the turns, the group $C_3$. Find an intertwiner $T\\ne0$ that is not a multiple of $1$.', setup: setup('c3'), check: () => not('c3') || (scalar() ? '$T$ is a multiple of $1$.' : true), hint: 'Which other maps commute with a turn?', why: 'Every turn commutes with the turns. Over $\\mathbb R$ the plane is irreducible for $C_3$, but Schur\'s second statement fails, since a turn has no real eigenvalue. Over $\\mathbb C$ the plane splits into two lines.' },
          { goal: 'Take the group $S_3$. Find an intertwiner $T\\ne0$ that is not a multiple of $1$.', setup: setup('s3'), impossible: true, check: () => not('s3') || '$T$ is a multiple of $1$.', why: 'The mirror at the vertical axis fixes $(0,1)$. So it must also fix $T(0,1)$, and $T(0,1)=\\lambda\\,(0,1)$. By the turns the same holds for the other corners, and $T=\\lambda\\cdot1$. This is Schur\'s lemma, seen in one example.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Class functions on the group S₃.
  classes: {
    height: 320,
    desc: 'A class function on the group of permutations of three letters: three movable values, on the identity, the transpositions and the 3-cycles. Beside it, its products with the three irreducible characters.',
    draw(fig) {
      const U = 23, K = chart(fig, 145, 130, 240, 230, [0.3, 3.7], [-3.5, 6.5]); let f = [1, 2, 1];
      const change = () => { goals.update(); draw(); }, parts = () => partsS3(f), norm = () => (f[0] ** 2 + 3 * f[1] ** 2 + 2 * f[2] ** 2) / 6, real = () => parts().every((m) => m >= -1e-9 && zero(m - Math.round(m)));
      const third = (/** @type {number} */ x) => { const n = Math.round(6 * x), g = [6, 3, 2, 1].find((k) => n % k === 0) ?? 1; return g === 6 ? num(n / 6) : `${num(n / g)}/${6 / g}`; };
      const show = () => { const s = parts().map((m, i) => { const n = Math.round(m); return n ? `${n === 1 ? '' : n}${['1', 'ε', 'V'][i] === '1' && n > 1 ? '·1' : ['1', 'ε', 'V'][i]}` : ''; }).filter(Boolean); return s.join(' ⊕ ') || 'the representation 0'; };
      function draw() {
        fig.clear(); const w = lines(fig, 310), m = parts(); K.frame([], [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6]); values(K, U, f, [-3, 6], ['the value at e', 'the value at the transpositions', 'the value at the 3-cycles'], (i, x) => { f = f.map((y, j) => (j === i ? x : y)); change(); });
        ['e', '(12)', '(123)'].forEach((s, i) => K.text([i + 1, -3.5], s, { 'font-size': 13 }, 0, 18));
        w(40, `f = ${list(f)}`, bold('yellow')); w(76, `⟨f, 1⟩ = ${third(m[0])}`); w(100, `⟨f, ε⟩ = ${third(m[1])}`); w(124, `⟨f, χ_V⟩ = ${third(m[2])}`); w(160, `⟨f, f⟩ = ${third(norm())}`); w(200, real() ? 'f is the character of' : 'no representation', bold(real() ? 'green' : 'pink')); w(224, real() ? show() : 'has the character f', bold(real() ? 'green' : 'pink'));
      }
      const setup = () => { f = [1, 2, 1]; };
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Find the character of $\\mathbf 1\\oplus V$.', setup, check: () => (f[0] === 3 && f[1] === 1 && f[2] === 0) || `$f=${tex(list(f))}$.`, hint: 'The three products must be $1$, $0$ and $1$. Or add the rows $(1,1,1)$ and $(2,0,-1)$.', why: '$(3,1,0)$ is also the number of letters that $e$, $(1\\,2)$ and $(1\\,2\\,3)$ fix. So it is the character of the permutation representation on three letters.' },
          { goal: 'Find a class function with $\\langle f,f\\rangle=1$ that is not the character of a representation.', setup, check: () => (!zero(norm() - 1) ? '$\\langle f,f\\rangle$ is not $1$.' : !real() || 'this is an irreducible character.'), hint: 'We need $f(e)^2+3f(12)^2+2f(123)^2=6$. The signs are free.', why: 'For example $f=(2,0,1)$. Its products $\\frac23,\\frac23,\\frac13$ are not whole numbers, but the sum of their squares is $1$. For the character of a representation the products are the multiplicities.' },
          { goal: 'Find the character of a representation of dimension $2$ with $\\langle f,f\\rangle=3$.', setup, impossible: true, check: () => (f[0] !== 2 ? `the dimension is $f(e)=${tex(num(f[0]))}$.` : !zero(norm() - 3) ? '$\\langle f,f\\rangle$ is not $3$.' : 'no representation has this character.'), why: '$\\langle f,f\\rangle$ is the sum of the squares of the multiplicities. $3=1+1+1$, so the representation would contain $\\mathbf 1$, $\\varepsilon$ and $V$ once each, and its dimension would be $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Eigenvalues of g on V⊗V, V⊗V* and Λ²V.
  product: {
    height: 310,
    desc: 'Left, the unit circle with the two movable eigenvalues of g on a representation V of dimension 2. Right, the eigenvalues of g on V tensor V, on V tensor the dual of V, or on the alternating square.',
    draw(fig) {
      const L = fig.plane(145, 130, 90, 1.35, 1.35, true), R = fig.plane(435, 130, 90, 1.35, 1.35, true); let a = 2, b = 5, k = 'square';
      const change = () => { goals.update(); draw(); }, btn = fig.choice('te-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), at = (/** @type {number} */ t, r = 1) => pol(r, (Math.PI / 12) * t), chi = () => add(at(a), at(b)), all = () => (k === 'square' ? [2 * a, a + b, b + a, 2 * b] : k === 'dual' ? [0, a - b, b - a, 0] : [a + b]).map((t) => mod(t, 24)), trace = () => all().reduce((s, t) => add(s, at(t)), /** @type {Pt} */ ([0, 0]));
      const back = (/** @type {Pt} */ z) => mod(Math.round((Math.atan2(z[1], z[0]) * 12) / Math.PI), 24), move = (/** @type {string} */ key, /** @type {string} */ label, /** @type {number} */ t, /** @type {string} */ color, /** @type {number} */ r, /** @type {(t: number) => void} */ set) => L.drag(key, label, at(t), { ok: (/** @type {Pt} */ z) => abs(z) > 0.2, step: 0.001, color, r, say: () => `${15 * t}°`, by: (/** @type {Pt} */ d) => at(t + (d[0] ? -d[0] : d[1])) }, (/** @type {Pt} */ z) => { const v = back(z); if (v === t) return; set(v); change(); });
      const NAME = { square: 'V ⊗ V', dual: 'V ⊗ V*', wedge: 'Λ^2V' };
      function draw() {
        btn(); fig.clear(); for (const P of [L, R]) { panel(P, 1.35, 1.35); P.path([[-1.35, 0], [1.35, 0]], { stroke: 'var(--line)', 'stroke-width': 1 }); P.path([[0, -1.35], [0, 1.35]], { stroke: 'var(--line)', 'stroke-width': 1 }); P.ring([0, 0], 1); P.text([1, 0], '1', TICK, 9, 15); }
        /** @type {Map<number, number>} */ const n = new Map(); for (const t of all()) n.set(t, (n.get(t) ?? 0) + 1); for (const [t, m] of n) { R.dot(at(t), 8, 'var(--green)'); if (m > 1) R.text(at(t), '×' + m, { fill: 'var(--green)', 'font-weight': 700 }, -23 * at(t)[0], 5 + 21 * at(t)[1]); }
        move('b', 'the second eigenvalue', b, 'var(--blue)', 10, (t) => { b = t; }); move('a', 'the first eigenvalue', a, 'var(--yellow)', a === b ? 6 : 8, (t) => { a = t; });
        fig.write(145, 284, `trace on V: ${fmt(chi())}`, THICK); fig.write(435, 284, `trace on ${NAME[/** @type {keyof typeof NAME} */ (k)]}: ${fmt(trace())}`, { ...THICK, fill: 'var(--green)' });
      }
      const setup = (/** @type {string} */ v) => () => { k = v; a = 2; b = 5; }, not = (/** @type {string} */ v) => k !== v && 'this is another representation.', now = () => `the trace is $${tex(fmt(trace()))}$.`;
      const goals = fig.goals({
        state: () => [a, b, k],
        targets: [
          { goal: 'Take $\\Lambda^2V$. Let $g$ act on it as the identity, but not on $V$.', setup: setup('wedge'), check: () => not('wedge') || (a === 0 && b === 0 ? '$g$ is the identity on $V$.' : mod(a + b, 24) === 0 || now()), hint: 'The green point is the product of the yellow and the blue one.', why: '$\\Lambda^2V$ is a line, and $g$ acts on it by the determinant. The product $\\lambda\\mu$ is $1$ if $\\mu=\\lambda^{-1}$.' },
          { goal: 'Take $V\\otimes V$. Find a $g$ whose trace on it is $0$.', setup: setup('square'), check: () => not('square') || abs(trace()) < 1e-9 || now(), hint: 'The four products are $\\lambda^2,\\lambda\\mu,\\mu\\lambda,\\mu^2$. Their sum is a square.', why: '$\\lambda^2+2\\lambda\\mu+\\mu^2=(\\lambda+\\mu)^2$, so the trace is $\\chi_V(g)^2$. It is $0$ if $\\mu=-\\lambda$.' },
          { goal: 'Take $V\\otimes V^*$. Find a $g$ whose trace on it is negative.', setup: setup('dual'), impossible: true, check: () => not('dual') || now(), why: 'On $V^*$ the eigenvalues are $\\lambda^{-1}=\\overline\\lambda$ and $\\mu^{-1}=\\overline\\mu$. So the trace on $V\\otimes V^*$ is $\\chi_V(g)\\,\\overline{\\chi_V(g)}=|\\chi_V(g)|^2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The missing row of a character table.
  table: {
    height: 340,
    desc: 'A character table with five columns. The last of its five rows is unknown: tapping an entry raises it by 1, from 2 it goes back to −2.',
    draw(fig) {
      const P = fig.plane(290, 130, 1, 200, 118, true); let t = 's4', v = [0, 0, 0, 0, 0];
      const change = () => { goals.update(); draw(); }, btn = fig.choice('ta-g', () => t, (/** @type {string} */ x) => { t = x; v = [0, 0, 0, 0, 0]; change(); }), T = () => TABLES[t], pr = () => T().rows.map((r) => inner(t, v, r)), norm = () => inner(t, v, v), ok = () => pr().every(zero) && zero(norm() - 1), X = (/** @type {number} */ i) => -138 + 66 * i;
      function draw() {
        btn(); fig.clear(); panel(P, 200, 118); P.cell(-200, 72, 400, 46, wash('violet', 12)); T().classes.forEach((c, i) => { P.text([X(i) + 33, 100], c, { 'font-size': 13, 'font-weight': 700 }, 0, 5); P.text([X(i) + 33, 82], '×' + T().sizes[i], { 'font-size': 12, fill: 'var(--mute)' }, 0, 5); });
        T().rows.forEach((r, j) => { const y = 55 - 34 * j; P.path([[-200, y - 17], [200, y - 17]], { stroke: 'var(--line)', 'stroke-width': 1 }); P.text([-169, y], T().names[j], THICK, 0, 5); r.forEach((x, i) => P.text([X(i) + 33, y], num(x), {}, 0, 5)); });
        P.text([-169, -97], 'χ', { ...THICK, fill: 'var(--yellow)' }, 0, 5); v.forEach((x, i) => { P.path(corners(X(i) + 3, -115, 60, 32), { close: 1, stroke: 'var(--yellow)', 'stroke-width': 1.5, fill: wash('yellow', 14) }); P.text([X(i) + 33, -99], num(x), { ...THICK, fill: 'var(--yellow)' }, 0, 5); P.tap('c' + i, `the entry of the last row at ${T().classes[i]}: ${num(x)}`, null, corners(X(i) + 3, -115, 60, 32), () => { v = v.map((y, j) => (j === i ? (y === 2 ? -2 : y + 1) : y)); change(); }); });
        fig.write(290, 276, 'products of χ with the rows above:'); fig.write(290, 300, pr().map((x) => num(x)).join(', ')); fig.write(290, 326, `⟨χ, χ⟩ = ${num(norm())}`, { ...THICK, fill: ok() ? 'var(--green)' : 'var(--ink)' });
      }
      const setup = (/** @type {string} */ x) => () => { t = x; v = [0, 0, 0, 0, 0]; }, not = (/** @type {string} */ x) => (t !== x ? 'this is the other group.' : !pr().every(zero) ? '$\\chi$ is not orthogonal to all rows above.' : !zero(norm() - 1) ? `$\\langle\\chi,\\chi\\rangle=${tex(num(norm()))}$.` : v[0] <= 0 && 'the first entry must be positive, since it is a dimension.');
      const goals = fig.goals({
        state: () => [t, v],
        targets: [
          { goal: 'Complete the table of $S_4$.', setup: setup('s4'), check: () => not('s4') || true, hint: 'The squares of the first column have the sum $24$. Then use that the other columns are orthogonal to the first one.', why: '$24-1-1-9-9=4$, so the dimension is $2$. For the column $(1\\,2\\,3)$ we need $1+1+0+0+2x=0$, so $x=-1$. No matrices were needed.' },
          { goal: 'Complete the table of $D_4$, the group of the eight symmetries of a square.', setup: setup('d4'), check: () => not('d4') || true, hint: 'Begin again with the first column.', why: 'The representation has dimension $2$, and $r^2$ has the trace $-2$. It is the action on the plane of the square: $r^2$ is the turn by $180^\\circ$, and the mirrors have the trace $0$.' },
          { goal: 'Take $S_4$. Find another row that would complete the table.', setup: setup('s4'), impossible: true, check: () => not('s4') || 'this is the row $(2,0,2,-1,0)$.', why: 'The class functions form a space of dimension $5$. The functions orthogonal to four independent rows form a line. On it $\\langle\\chi,\\chi\\rangle=1$ holds for two functions with real values, $\\chi$ and $-\\chi$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Functions on four places, under the cyclic shift.
  shift: {
    height: 340,
    desc: 'Left, a function f on four places in a circle, with movable values. Right, its three parts under the cyclic shift: the constant part, the alternating part and the rest.',
    draw(fig) {
      const U = 230 / 7, K = chart(fig, 145, 130, 250, 230, [-0.1, 4.6], [-3.5, 3.5]), R = chart(fig, 435, 130, 250, 230, [-0.1, 4.6], [-3.5, 3.5]); let f = [2, 1, 0, 1];
      const change = () => { goals.update(); draw(); }, c0 = () => fourier(f, 0)[0], c2 = () => fourier(f, 2)[0], rest = () => [(f[0] - f[2]) / 2, (f[1] - f[3]) / 2], c1 = () => fourier(f, 1), c3 = () => fourier(f, 3);
      function draw() {
        fig.clear(); K.frame([], [-3, -2, -1, 0, 1, 2, 3]); R.frame([], [-3, -2, -1, 0, 1, 2, 3]); values(K, U, f, [-3, 3], ['f(0)', 'f(1)', 'f(2)', 'f(3)'], (i, x) => { f = f.map((y, j) => (j === i ? x : y)); change(); });
        const [p, q] = rest(), parts = /** @type {[string, number[]][]} */ ([['violet', [1, 1, 1, 1].map((x) => x * c0())], ['pink', [1, -1, 1, -1].map((x) => x * c2())], ['green', [p, q, -p, -q]]]);
        for (let i = 0; i < 4; i++) { for (const C of [K, R]) C.text([i + 1, -3.5], String(i), TICK, 0, 17); parts.forEach(([color, v], j) => { const [x, y0] = R.at([i + 1, 0]), y = R.at([i + 1, v[i]])[1]; R.plane.cell(x - 18 + 12 * j, Math.min(y, y0), 11, Math.max(2, Math.abs(y - y0)), `var(--${color})`); }); }
        fig.write(145, 284, `f = ${list(f)}`, { ...THICK, fill: 'var(--blue)' }); fig.write(145, 308, `violet: constant, c_0 = ${num(c0())}`, mid('violet')); fig.write(145, 332, `pink: alternating, c_2 = ${num(c2())}`, mid('pink')); fig.write(435, 284, 'green: the rest', mid('green')); fig.write(435, 308, `c_1 = ${fmt(c1())}`, mid('green')); fig.write(435, 332, `c_3 = ${fmt(c3())}`, mid('green'));
      }
      const setup = () => { f = [2, 1, 0, 1]; }, none = () => f.every((x) => !x) && '$f=0$.', now = () => `$c_0=${tex(num(c0()))}$, $c_1=${tex(fmt(c1()))}$, $c_2=${tex(num(c2()))}$, $c_3=${tex(fmt(c3()))}$.`;
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Find an $f\\ne0$ that has only an alternating part.', setup, check: () => none() || (zero(c0()) && abs(c1()) < 1e-9) || now(), hint: 'The shift must send $f$ to $-f$.', why: 'The functions $(x,-x,x,-x)$ form an invariant line. The shift acts on it by $-1$, the value of the character $\\chi_2$ at $g$.' },
          { goal: 'Find an $f\\ne0$ without a constant and without an alternating part.', setup, check: () => none() || (zero(c0()) && zero(c2())) || now(), hint: 'If we shift $f$ by two places, it should become $-f$.', why: '$f=(x,y,-x,-y)$. These functions form a space of dimension $2$. Over $\\mathbb R$ it is irreducible, over $\\mathbb C$ it is the sum of the lines of $\\chi_1$ and $\\chi_3$.' },
          { goal: 'Find a function with real values for which $c_1\\ne0$ and $c_3=0$.', setup, impossible: true, check: () => now(), why: '$\\chi_3=\\overline{\\chi_1}$. So for real $f$ the number $c_3$ is the complex conjugate of $c_1$. The two parts always appear together.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Colourings of the corners of a square.
  colours: {
    height: 320,
    desc: 'Left, a square whose four corners can be coloured by tapping, with the mirror axes that keep the colouring. Right, all colourings that we get from it by the eight symmetries of the square.',
    draw(fig) {
      const P = fig.plane(145, 130, 100, 1.2, 1.2, true), R = fig.plane(435, 130, 100, 1.2, 1.2, true), C = /** @type {Pt[]} */ ([[-1, 1], [1, 1], [1, -1], [-1, -1]]); let c = [1, 0, 0, 0];
      const change = () => { goals.update(); draw(); }, info = () => orbit(c), sq = (/** @type {any} */ Q, /** @type {Pt} */ m, /** @type {number} */ s, /** @type {number[]} */ col, /** @type {number} */ r) => { const at = C.map((z) => /** @type {Pt} */ ([m[0] + s * z[0], m[1] + s * z[1]])); Q.path(at, { close: 1, stroke: 'var(--mute)', 'stroke-width': 1.5 }); at.forEach((z, i) => { Q.dot(z, r, col[i] ? 'var(--yellow)' : 'var(--panel)', { stroke: 'var(--ink)', 'stroke-width': 1.5 }); }); };
      // The mirror k − i keeps the corner i with 2i = k, or swaps the ends of a side.
      const AXIS = [[C[0], C[2]], [[0, 1], [0, -1]], [C[1], C[3]], [[-1, 0], [1, 0]]], isMirror = (/** @type {number[]} */ g) => mod(g[1] - g[0], 4) === 3, side = () => info().fix.some((g) => isMirror(g) && g[0] % 2 === 1), corner = () => info().fix.some((g) => isMirror(g) && g[0] % 2 === 0);
      function draw() {
        fig.clear(); const { orbit: o, fix } = info(); for (const Q of [P, R]) panel(Q, 1.2, 1.2);
        for (const g of fix) if (isMirror(g)) { const [x, y] = AXIS[g[0]]; P.path([[x[0] * 1.15, x[1] * 1.15], [y[0] * 1.15, y[1] * 1.15]], { stroke: 'var(--violet)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }); }
        sq(P, [0, 0], 0.72, c, 15); C.forEach((z, i) => P.tap('k' + i, `the corner ${i + 1}: ${c[i] ? 'yellow' : 'white'}`, !!c[i], circle([z[0] * 0.72, z[1] * 0.72], 0.3, 20), () => { c = c.map((x, j) => (j === i ? 1 - x : x)); change(); }));
        const at = o.length === 1 ? [[0, 0]] : o.length === 2 ? [[-0.6, 0], [0.6, 0]] : [[-0.6, 0.6], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6]]; o.forEach((d, i) => sq(R, /** @type {Pt} */ (at[i]), 0.32, d, 7));
        fig.write(145, 278, `stabiliser: ${fix.length} element${fix.length === 1 ? '' : 's'}`, mid('violet')); fig.write(435, 278, `orbit: ${o.length} colouring${o.length === 1 ? '' : 's'}`, mid('yellow')); fig.write(290, 306, `${o.length} · ${fix.length} = 8, the number of symmetries`, THICK);
      }
      const setup = () => { c = [1, 0, 0, 0]; }, now = () => `the orbit has $${info().orbit.length}$ element${info().orbit.length === 1 ? '' : 's'}.`;
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Find a colouring whose orbit has exactly two elements.', setup, check: () => info().orbit.length === 2 || now(), hint: 'Then four of the eight symmetries must keep the colouring.', why: 'Opposite corners have the same colour. The two mirrors through corners, the turn by $180^\\circ$ and the identity keep this colouring. The other four symmetries swap the colours.' },
          { goal: 'Find a colouring that is kept by a mirror through the middle of two sides, but by no mirror through two corners.', setup, check: () => (!side() ? 'no mirror through the middle of two sides keeps it.' : !corner() || 'a mirror through two corners keeps it too.'), hint: 'Such a mirror swaps two pairs of neighbours.', why: 'Two neighbours are yellow, the other two are white. The stabiliser has two elements, so the orbit has four.' },
          { goal: 'Find a colouring whose orbit has exactly three elements.', setup, impossible: true, check: () => now(), why: 'The size of the orbit times the size of the stabiliser is $8$. So the size of an orbit is a divisor of $8$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Dimensions whose squares fill the order of a group.
  squares: {
    height: 260,
    desc: 'Squares with the side lengths 1, 2 and 3 for the dimensions of the irreducible representations; the sum of their areas should be 12, the order of the group.',
    draw(fig) {
      const P = fig.plane(290, 60, 1, 210, 48, true), in1 = fig.control('sq-1', 6), o1 = fig.control('sq-1-v'), in2 = fig.control('sq-2', 1), o2 = fig.control('sq-2-v'), in3 = fig.control('sq-3', 0), o3 = fig.control('sq-3-v');
      const n = () => [+in1.value, +in2.value, +in3.value], sum = () => n()[0] + 4 * n()[1] + 9 * n()[2], count = () => n()[0] + n()[1] + n()[2], change = () => { goals.update(); draw(); }, U = 22;
      for (const el of [in1, in2, in3]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); const [a, b, c] = n(); o1.textContent = String(a); o2.textContent = String(b); o3.textContent = String(c); panel(P, 210, 48); let x = -200;
        const block = (/** @type {number} */ d, /** @type {number} */ y, /** @type {string} */ color) => { for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) P.path(corners(x + U * i, y + U * j, U, U), { close: 1, stroke: `var(--${color})`, 'stroke-width': 1.5, fill: wash(color, 22) }); };
        for (let i = 0; i < c; i++) { block(3, -33, 'pink'); x += 3 * U + 10; } for (let i = 0; i < b; i++) { block(2, -22, 'green'); x += 2 * U + 8; } for (let i = 0; i < a; i++) { block(1, i % 2 ? -26 : 4, 'yellow'); if (i % 2) x += U + 6; }
        fig.write(290, 142, `${a} · 1^2 + ${b} · 2^2 + ${c} · 3^2 = ${sum()}`, THICK); fig.write(290, 170, `${count()} irreducible representations, so ${count()} classes`); fig.write(290, 202, sum() === 12 ? 'the squares fill the order 12' : `the order is 12: ${sum() < 12 ? `${12 - sum()} missing` : `${sum() - 12} too many`}`, { ...THICK, fill: sum() === 12 ? 'var(--green)' : 'var(--pink)' });
      }
      const setup = () => { in1.value = 6; in2.value = 1; in3.value = 0; }, now = () => (sum() !== 12 ? `the squares have the sum $${sum()}$, not $12$.` : `there are $${count()}$ classes.`);
      const goals = fig.goals({
        state: () => n(),
        targets: [
          { goal: 'A group of order $12$ has $4$ conjugacy classes. Find the dimensions of its irreducible representations.', setup, check: () => (sum() === 12 && count() === 4) || now(), hint: 'Four numbers, and the sum of their squares is $12$.', why: '$1+1+1+9=12$. This is the group $A_4$, the group of the turns of a tetrahedron. The representation of dimension $3$ is its action on the space.' },
          { goal: 'A group of order $12$ has $6$ conjugacy classes. Find the dimensions.', setup, check: () => (sum() === 12 && count() === 6) || now(), hint: 'If one dimension were $3$, the others would have squares with the sum $3$.', why: '$1+1+1+1+4+4=12$. The symmetries of a regular hexagon form such a group.' },
          { goal: 'Find dimensions for a group of order $12$ with $5$ conjugacy classes.', setup, impossible: true, check: () => now(), why: 'With one $3$, the four others would have squares with the sum $3$. Without a $3$, let $b$ be the number of the $2$s. Then $(5-b)+4b=12$, so $3b=7$. So no group of order $12$ has $5$ conjugacy classes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Induction and restriction between a subgroup and S₃.
  induce: {
    height: 320,
    desc: 'Left, the irreducible representations of a subgroup H; right, those of the group of permutations of three letters. A line joins W and V as many times as W lies in the restriction of V.',
    draw(fig) {
      const P = fig.plane(290, 125, 1, 200, 112, true); let h = 'one', s = 'w0';
      const change = () => { goals.update(); draw(); }, btn = fig.choice('in-h', () => h, (/** @type {string} */ v) => { h = v; s = 'w0'; change(); }), H = () => INDUCED[h], V = ['1', 'ε', 'V'], left = (/** @type {number} */ i) => /** @type {Pt} */ ([-125, -12 + (H().w.length - 1) * 32 - 64 * i]), right = (/** @type {number} */ i) => /** @type {Pt} */ ([125, 52 - 64 * i]), k = () => +s[1], isW = () => s[0] === 'w', m = () => (isW() ? H().w[k()].m : H().w.map((w) => w.m[k()]));
      const sum = () => m().map((x, i) => (x ? `${x > 1 ? x : ''}${isW() ? V[i] : H().w[i].name === '1' && x > 1 ? '·1' : H().w[i].name}` : '')).filter(Boolean).join(' ⊕ ');
      function draw() {
        btn(); fig.clear(); panel(P, 200, 112); P.text([-125, 92], 'H = ' + H().name, THICK, 0, 5); P.text([125, 92], 'G = S_3', THICK, 0, 5);
        H().w.forEach((w, i) => w.m.forEach((x, j) => { const on = isW() ? k() === i : k() === j; for (let q = 0; q < x; q++) { const d = x === 1 ? 0 : 8 * q - 4; P.path([add(left(i), [0, d]), add(right(j), [0, d])], { stroke: on ? 'var(--yellow)' : 'var(--mute)', 'stroke-width': on ? 3 : 1.2 }); } }));
        const node = (/** @type {Pt} */ z, /** @type {string} */ key, /** @type {string} */ name, /** @type {string} */ what) => { const on = s === key; P.dot(z, 22, on ? 'var(--yellow)' : 'var(--panel)', { stroke: on ? 'var(--yellow)' : 'var(--mute)', 'stroke-width': 1.5 }); P.text(z, name, { ...THICK, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'font-size': name.length > 3 ? 13 : 15 }, 0, 5); P.tap(key, `${what} ${name}`, on, circle(z, 24, 24), () => { s = key; change(); }); };
        H().w.forEach((w, i) => node(left(i), 'w' + i, w.name, 'the representation of H called')); V.forEach((v, i) => node(right(i), 'v' + i, v, 'the representation of G called'));
        fig.write(290, 270, isW() ? `Ind W = ${sum()}` : `Res ${V[k()]} = ${sum()}`, { ...THICK, fill: 'var(--yellow)' }); fig.write(290, 298, isW() ? `dimension ${H().index}, the number of cosets of H` : `dimension ${k() === 2 ? 2 : 1}`);
      }
      const setup = () => { h = 'one'; s = 'w0'; }, now = () => (isW() ? `$\\operatorname{Ind}W$ is ${sum().replaceAll('⊕', 'plus')}.` : 'choose a representation $W$ of $H$ on the left.'), is = (/** @type {number[]} */ v) => isW() && v.every((x, i) => x === m()[i]);
      const goals = fig.goals({
        state: () => [h, s],
        targets: [
          { goal: 'Find a subgroup $H$ and a representation $W$ of $H$ for which $\\operatorname{Ind}W$ is irreducible.', setup, check: () => (isW() && total(m()) === 1) || now(), hint: 'The dimension of $\\operatorname{Ind}W$ is the number of cosets of $H$. What are the possible dimensions of an irreducible representation?', why: 'For $H=\\langle(1\\,2\\,3)\\rangle$ and $W=\\omega$ the induced representation is $V$. This is a way to construct $V$ from a representation of dimension $1$.' },
          { goal: 'Find an $H$ and a $W$ with $\\operatorname{Ind}W=\\mathbf 1\\oplus V$.', setup, check: () => is([1, 0, 1]) || now(), hint: 'The dimension must be $3$.', why: 'Induction from the trivial representation of $H$ gives the permutation representation on the cosets of $H$. For $H=\\langle(1\\,2)\\rangle$ there are three cosets, which $S_3$ permutes like the three letters.' },
          { goal: 'Find an $H$ and an irreducible $W$ with $\\operatorname{Ind}W=V\\oplus V$.', setup, impossible: true, check: () => now(), why: 'By reciprocity $W$ would lie twice in $V$, restricted to $H$. $V$ has dimension $2$, so every element of $H$ would act on $V$ as a multiple of $1$. This holds only for $H=\\{e\\}$, and there $\\operatorname{Ind}W$ also contains $\\mathbf 1$ and $\\varepsilon$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Partitions, hook lengths and dimensions.
  young: {
    height: 320, last: 270,
    desc: 'A Young diagram with at most six boxes. Each box shows its hook length. The boxes that can be added or removed can be tapped.',
    draw(fig) {
      const U = 38, P = fig.plane(145, 130, 1, 118, 118, true), N = 6; let p = [2, 1];
      const change = () => { goals.update(); draw(); }, name = (/** @type {number[]} */ q) => `(${q.join(', ')})`, conj = () => Array.from({ length: p[0] }, (_, c) => p.filter((m) => m > c).length);
      function draw() {
        fig.clear(); const w = lines(fig, 290), h = hooks(p), n = total(p), box = (/** @type {number} */ r, /** @type {number} */ c) => corners(-114 + U * c, 114 - U * (r + 1), U, U); panel(P, 118, 118);
        h.forEach((row, r) => row.forEach((x, c) => { P.path(box(r, c), { close: 1, stroke: 'var(--yellow)', 'stroke-width': 1.5, fill: wash('yellow', 14) }); P.text([-114 + U * (c + 0.5), 114 - U * (r + 0.5)], String(x), THICK, 0, 5); }));
        p.forEach((m, r) => { if (m > (p[r + 1] ?? 0) && n > 1) P.tap(`${r},${m - 1}`, `remove the last box of row ${r + 1}`, null, box(r, m - 1), () => { p = p.map((x, i) => (i === r ? x - 1 : x)).filter((x) => x); change(); }); });
        if (n < N) for (let r = 0; r <= p.length; r++) { const m = p[r] ?? 0; if (r && m >= p[r - 1]) continue; P.path(box(r, m), { close: 1, stroke: 'var(--mute)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); P.text([-114 + U * (m + 0.5), 114 - U * (r + 0.5)], '+', { fill: 'var(--mute)' }, 0, 5); P.tap(`${r},${m}`, `add a box to row ${r + 1}`, null, box(r, m), () => { p = r < p.length ? p.map((x, i) => (i === r ? x + 1 : x)) : [...p, 1]; change(); }); }
        const f = h.flat().reduce((s, x) => s * x, 1); w(36, `λ = ${name(p)}, n = ${n}`, bold('yellow')); w(66, `product of the hook lengths: ${f}`); w(90, `dim V_λ = ${factorial(n)}/${f} = ${dimension(p)}`, BOLD);
        if (n > 1) { w(126, 'without one corner box:'); const s = smaller(p); s.forEach((q, i) => w(150 + 24 * i, `${name(q)} of dimension ${dimension(q)}`, ink('green'))); w(150 + 24 * s.length, `the sum is ${s.reduce((t, q) => t + dimension(q), 0)}`); }
      }
      const setup = () => { p = [2, 1]; }, now = () => `$\\lambda=${name(p)}$ is a partition of $${total(p)}$, with the dimension $${dimension(p)}$.`;
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Find a partition of $4$ with $V_\\lambda\\otimes\\varepsilon\\cong V_\\lambda$.', setup, check: () => (total(p) === 4 && conj().join() === p.join()) || now(), hint: 'Tensoring with $\\varepsilon$ reflects the diagram in its diagonal.', why: '$(2,2)$ is its own reflection. The character $(2,0,2,-1,0)$ of this representation is $0$ on all odd permutations, so multiplication by $\\varepsilon$ does not change it.' },
          { goal: 'Find a partition of $6$ with a representation of dimension $16$.', setup, check: () => (total(p) === 6 && dimension(p) === 16) || now(), hint: 'It is the largest dimension for $S_6$. A single row or a single column gives the smallest one.', why: '$(3,2,1)$ has the hook lengths $5,3,1,3,1,1$, with the product $45$, and $720/45=16$. This is also $5+6+5$, the sum over the three ways to remove a corner box.' },
          { goal: 'Find an irreducible representation of $S_5$ of dimension $3$.', setup, impossible: true, check: () => now(), why: 'The seven partitions of $5$ give the dimensions $1,4,5,6,5,4,1$. There is no other irreducible representation. You can check it: $1+16+25+36+25+16+1=120$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The chain of a highest weight vector.
  chain: {
    height: 260,
    desc: 'The vectors v, Fv, F²v up to F⁵v in a row with their weights. F leads to the right, E to the left, with a factor that depends on the highest weight λ.',
    draw(fig) {
      const P = fig.plane(290, 85, 1, 230, 78, true), li = fig.control('hw-l', 2), lo = fig.control('hw-l-v'), l = () => +li.value / 2, change = () => { goals.update(); draw(); }, f = (/** @type {number} */ k) => k * (l() - k + 1), stop = () => (Number.isInteger(l()) && l() >= 0 ? l() + 1 : 0), X = (/** @type {number} */ k) => -190 + 76 * k;
      li.addEventListener('input', change);
      function draw() {
        fig.clear(); lo.textContent = 'λ = ' + num(l()); panel(P, 230, 78); const s = stop();
        for (let k = 0; k < 6; k++) {
          const off = s && k >= s, c = off ? 'var(--mute)' : 'var(--yellow)'; P.dot([X(k), 0], 7, c); P.text([X(k), 50], num(l() - 2 * k), { 'font-size': 13, 'font-weight': 700, fill: c }, 0, 5); P.text([X(k), -58], k ? (k > 1 ? `F^${k}v` : 'Fv') : 'v', { 'font-size': 13, fill: c }, 0, 5);
          if (k) { arrow(P, [X(k - 1) + 10, 9], [56, 0], 'var(--blue)', undefined, 1.5); if (f(k)) arrow(P, [X(k) - 10, -9], [-56, 0], 'var(--green)', undefined, 1.5); P.text([X(k) - 38, -28], num(f(k)), { 'font-size': 13, fill: f(k) ? 'var(--green)' : 'var(--pink)', 'font-weight': f(k) ? 400 : 700 }, 0, 5); }
        }
        fig.write(290, 188, 'blue: F; green: E with its factor'); fig.write(290, 216, s ? `E sends ${s > 1 ? `F^${s}v` : 'Fv'} to 0` : 'E sends no F^kv with k ≥ 1 to 0', { ...THICK, fill: s ? 'var(--pink)' : 'var(--ink)' }); fig.write(290, 242, s ? `with ${s > 1 ? `F^${s}v` : 'Fv'} = 0 we get V_${s - 1}, of dimension ${s}` : 'the chain never ends', THICK);
      }
      const setup = () => { li.value = 2; }, now = () => (stop() ? `the first $k\\ge1$ with $EF^kv=0$ is $k=${stop()}$.` : '$EF^kv\\ne0$ for all $k\\ge1$.');
      const goals = fig.goals({
        state: () => l(),
        targets: [
          { goal: 'Choose $\\lambda$ so that the chain can end after exactly four vectors.', setup, check: () => stop() === 4 || now(), hint: 'If $F^4v=0$, then also $EF^4v=0$. The factor is $4(\\lambda-3)$.', why: 'For $\\lambda=3$ the vectors $v,Fv,F^2v,F^3v$ have the weights $3,1,-1,-3$. This is $V_3$.' },
          { goal: 'Choose $\\lambda$ so that the chain cannot end.', setup, check: () => !stop() || now(), hint: 'The factor $k(\\lambda-k+1)$ must not be $0$ for any $k\\ge1$.', why: 'If $\\lambda$ is not one of the numbers $0,1,2,\\dots$, then all vectors $F^kv$ are different from $0$ and have different weights. So the representation has infinite dimension.' },
          { goal: 'Find a negative $\\lambda$ for which the chain can end.', setup, impossible: true, check: () => (l() >= 0 ? '$\\lambda$ is not negative.' : now()), why: 'For $\\lambda\\lt0$ and $k\\ge1$ we have $\\lambda-k+1\\lt0$, so the factor is negative. In finite dimension a highest weight is never negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Weights of a tensor product.
  weights: {
    height: 370,
    desc: 'Left, the products of the weight vectors of V_m and V_n as a grid, coloured in L-shaped strips. Right, the same weights sorted into rows, one row for each irreducible part.',
    draw(fig) {
      const L = fig.plane(150, 150, 1, 140, 140, true), R = fig.plane(440, 150, 1, 125, 140, true), mi = fig.control('cg-m', 2), mo = fig.control('cg-m-v'), ni = fig.control('cg-n', 1), no = fig.control('cg-n-v'), m = () => +mi.value, n = () => +ni.value, change = () => { goals.update(); draw(); };
      for (const el of [mi, ni]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); mo.textContent = 'm = ' + m(); no.textContent = 'n = ' + n(); panel(L, 140, 140); panel(R, 125, 140); const all = clebsch(m(), n()), X = (/** @type {number} */ i) => -76 + 48 * i, Y = (/** @type {number} */ j) => 76 - 48 * j;
        for (let i = 0; i <= m(); i++) L.text([X(i), 121], num(m() - 2 * i), TICK, 0, 5); for (let j = 0; j <= n(); j++) L.text([-122, Y(j)], num(n() - 2 * j), TICK, 0, 5);
        all.forEach((top, r) => {
          const strip = /** @type {Pt[]} */ ([]); for (let j = 0; j <= n() - r; j++) strip.push([r, j]); for (let i = r + 1; i <= m(); i++) strip.push([i, n() - r]); const c = `var(--${ROW[r]})`;
          L.path(strip.map(([i, j]) => [X(i), Y(j)]), { stroke: c, 'stroke-width': 3, opacity: 0.6 }); for (const [i, j] of strip) { L.dot([X(i), Y(j)], 11.5, 'var(--panel)', { stroke: c, 'stroke-width': 2 }); L.text([X(i), Y(j)], num(m() + n() - 2 * i - 2 * j), { 'font-size': 12, fill: c }, 0, 5); }
          const y = 104 - 50 * r; if (top) R.path([[-10.5 * top, y], [10.5 * top, y]], { stroke: c, 'stroke-width': 2 }); for (let w = -top; w <= top; w += 2) R.dot([10.5 * w, y], 4, c); R.text([-108, y], 'V_' + top, { fill: c, 'font-weight': 700, 'font-size': 14 }, 0, 5);
        });
        fig.write(290, 320, `V_${m()} ⊗ V_${n()} = ${all.map((x) => 'V_' + x).join(' ⊕ ')}`, THICK); fig.write(290, 348, `${m() + 1} · ${n() + 1} = ${all.map((x) => x + 1).join(' + ')}`);
      }
      const setup = () => { mi.value = 2; ni.value = 1; }, now = () => `the parts are $${clebsch(m(), n()).map((x) => 'V_' + x).join(',')}$.`;
      const goals = fig.goals({
        state: () => [m(), n()],
        targets: [
          { goal: 'Find $m\\ge1$ and $n$ for which $V_m\\otimes V_n$ contains the trivial representation $V_0$.', setup, check: () => (m() ? clebsch(m(), n()).includes(0) || now() : '$m=0$.'), hint: 'The last part is $V_{|m-n|}$.', why: '$V_m\\otimes V_n$ contains $V_0$ exactly if $m=n$. This also follows from Schur\'s lemma, because $V_m\\cong V_m^*$.' },
          { goal: 'Find $m$ and $n$ with $V_m\\otimes V_n=V_5\\oplus V_3\\oplus V_1$.', setup, check: () => clebsch(m(), n()).join() === '5,3,1' || now(), hint: 'The largest weight is $m+n$, and the dimension is $(m+1)(n+1)=12$.', why: '$m+n=5$ and $|m-n|=1$. So $\\{m,n\\}=\\{2,3\\}$.' },
          { goal: 'Find $m$ and $n$ for which $V_m\\otimes V_n$ contains $V_2$ and $V_3$.', setup, impossible: true, check: () => now(), why: 'All weights of $V_m\\otimes V_n$ are $m+n$ minus an even number. So they are all even or all odd, and $V_2$ and $V_3$ cannot both be there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Weyl's integral for the group SU(2).
  area: {
    height: 310,
    desc: 'The graph of the density of Weyl times the character of the k-th tensor power of V_1 times the character of V_n, over the angles from 0 to π, with its positive and negative areas.',
    draw(fig) {
      const K = chart(fig, 145, 130, 256, 236, [0, Math.PI], [-1.1, 1.1]), ki = fig.control('pw-k', 2), ko = fig.control('pw-k-v'), ni = fig.control('pw-n', 0), no = fig.control('pw-n-v'), k = () => +ki.value, n = () => +ni.value, change = () => { goals.update(); draw(); };
      for (const el of [ki, ni]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); ko.textContent = 'k = ' + k(); no.textContent = 'n = ' + n(); const w = lines(fig, 310), M = 240, F = Array.from({ length: M + 1 }, (_, i) => integrand(k(), n(), (Math.PI * i) / M)), top = Math.max(...F.map(Math.abs)); K.frame([], [0]);
        for (const [s, c] of /** @type {[number, string][]} */ ([[1, 'green'], [-1, 'pink']])) K.line([[0, 0], ...F.map((y, i) => [(Math.PI * i) / M, s * Math.max(0, (s * y) / top)]), [Math.PI, 0]], { close: 1, stroke: 'none', fill: wash(c, 35) });
        K.line(F.map((y, i) => [(Math.PI * i) / M, y / top]), { stroke: 'var(--ink)', 'stroke-width': 2 }); [[0, '0'], [Math.PI / 2, 'π/2'], [Math.PI, 'π']].forEach(([x, s], i) => K.text([x, -1.1], s, TICK, 6 - 6 * i, 17));
        const a = inPower(k(), n()); w(44, `density · χ_1^${k()} · χ_${n()}`, BOLD); w(84, 'green: positive area', ink('green')); w(108, 'pink: negative area', ink('pink')); w(148, `green minus pink: ${a}`, BOLD); w(180, k() ? `a product of ${k()} factor${k() === 1 ? '' : 's'} V_1` : 'the empty product V_0'); w(204, `contains V_${n()} ${a === 1 ? 'once' : a ? `${a} times` : 'not at all'}`, BOLD);
      }
      const setup = () => { ki.value = 2; ni.value = 0; }, now = () => `for $k=${k()}$, $n=${n()}$ the integral is $${inPower(k(), n())}$.`;
      const goals = fig.goals({
        state: () => [k(), n()],
        targets: [
          { goal: 'Find a power of $V_1$ that contains the trivial representation $V_0$ exactly twice.', setup, check: () => (n() === 0 && inPower(k(), 0) === 2) || now(), hint: 'Take $n=0$ and change $k$.', why: '$V_1\\otimes V_1=V_2\\oplus V_0$. So $V_1^{\\otimes4}=(V_2\\oplus V_0)\\otimes(V_2\\oplus V_0)$, and here $V_2\\otimes V_2$ and $V_0\\otimes V_0$ contain $V_0$ once each.' },
          { goal: 'Find $k$ and $n$ with $n\\le k$ for which $V_1^{\\otimes k}$ does not contain $V_n$.', setup, check: () => (n() > k() ? '$n$ is larger than $k$.' : inPower(k(), n()) === 0 || now()), hint: 'Look for a graph whose green and pink parts are mirror images.', why: 'If $k-n$ is odd, then $\\theta\\mapsto\\pi-\\theta$ changes the sign of the function. The two areas are equal.' },
          { goal: 'Find an odd $k$ for which $V_1^{\\otimes k}$ contains $V_0$.', setup, impossible: true, check: () => (n() ? 'take $n=0$.' : k() % 2 === 0 ? '$k$ is even.' : now()), why: 'The matrix $-1$ lies in $\\mathrm{SU}(2)$. It acts on $V_1^{\\otimes k}$ as $(-1)^k$, so for odd $k$ no vector except $0$ is fixed by the whole group.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
