// ABOUTME: The figures of the sheaf cohomology page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/cohomology-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { circle, num, pol } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 }, THICK = { 'font-weight': 700 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` }), mid = (/** @type {string} */ c) => ({ fill: `var(--${c})` });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const tex = (/** @type {string} */ s) => s.replaceAll('−', '-');
/** A whole multiple of π. */
const pi = (/** @type {number} */ x) => (x ? num(x).replace(/1$/, '') + 'π' : '0');
const signed = (/** @type {number} */ x) => (x > 0 ? '+' : '') + num(x);
/** A panel without grid, in pixels: its frame. @param {any} P @param {number} a @param {number} b */
const panel = (P, a, b) => P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const HUE = ['yellow', 'blue', 'pink', 'green'];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The three differences h₁ − h₀, h₂ − h₁, h₀ − h₂ on the overlaps of three arcs, if hᵢ is a primitive with period p, moved by n[i]. @param {number[]} n @param {number} p */
export const jumps = (n, p) => [n[1] - n[0], n[2] - n[1], n[0] - n[2] - p];
/** Dimensions of H⁰ and H¹ of O(d) on the projective line. @param {number} d @returns {[number, number]} */
export const line = (d) => [Math.max(0, d + 1), Math.max(0, -d - 1)];
/** The rank of a matrix with small whole entries. @param {number[][]} m */
export function rank(m) {
  m = m.map((r) => [...r]); let k = 0;
  for (let c = 0; c < (m[0]?.length ?? 0); c++) {
    const i = m.findIndex((r, j) => j >= k && Math.abs(r[c]) > 1e-9); if (i < 0) continue;
    [m[k], m[i]] = [m[i], m[k]];
    for (let j = k + 1; j < m.length; j++) { const f = m[j][c] / m[k][c]; m[j] = m[j].map((x, q) => x - f * m[k][q]); }
    k++;
  }
  return k;
}
/**
 * The Čech complex of the constant sheaf for k open arcs of length L (multiples of 30°; 360 is the whole circle), with
 * evenly spread centres. The circle is cut into 48 cells, the multiples of 15° and the open pieces between them.
 * @param {number} k @param {number} L
 */
export function cech(k, L) {
  const has = (/** @type {number} */ i, /** @type {number} */ c) => { if (L >= 360) return true; const d = Math.abs((((c * 7.5 - (360 * i) / k) % 360) + 540) % 360 - 180); return d < L / 2 - 1e-9; };
  const cells = Array.from({ length: 48 }, (_, c) => c), sets = (/** @type {number} */ n) => Array.from({ length: 1 << k }, (_, s) => Array.from({ length: k }, (_, i) => i).filter((i) => (s >> i) & 1)).filter((s) => s.length === n).sort((a, b) => (a.join() < b.join() ? -1 : 1));
  /** The pieces of an intersection, as the number of the piece for each cell. @param {number[]} s */
  const pieces = (s) => {
    const inside = cells.map((c) => s.every((i) => has(i, c))), id = cells.map(() => -1); let n = 0;
    if (inside.every(Boolean)) return { id: cells.map(() => 0), n: 1 };
    const gap = inside.indexOf(false);
    for (let j = 1; j <= 48; j++) { const c = (gap + j) % 48; if (inside[c]) id[c] = inside[(c + 47) % 48] ? n - 1 : n++; }
    return { id, n };
  };
  const level = (/** @type {number} */ n) => { let at = 0; return sets(n).map((s) => { const p = pieces(s), o = { s, ...p, at }; at += p.n; return o; }); };
  const C = [1, 2, 3].map(level), dim = C.map((l) => l.reduce((s, x) => s + x.n, 0));
  const d = [0, 1].map((p) => C[p + 1].flatMap((big) => Array.from({ length: big.n }, (_, q) => {
    const row = Array(dim[p]).fill(0), c = big.id.indexOf(q);
    big.s.forEach((_, i) => { const face = big.s.filter((_, j) => j !== i).join(), f = /** @type {any} */ (C[p].find((x) => x.s.join() === face)); row[f.at + f.id[c]] += i % 2 ? -1 : 1; });
    return row;
  })));
  const r0 = rank(d[0]), r1 = rank(d[1]);
  return { covers: cells.every((c) => C[0].some((x) => x.id[c] >= 0)), dim, pairs: C[1].map((x) => x.n), h: [dim[0] - r0, dim[1] - r0 - r1], square: d[1].every((r) => d[0][0]?.every((_, j) => Math.abs(r.reduce((s, x, i) => s + x * d[0][i][j], 0)) < 1e-9)) };
}
/** The dimensions in 0 → O(d−k) → O(d) → O_Z → 0 on the projective line, Z being k points: H⁰, H⁰, H⁰, H¹, H¹, and the ranks of the four maps between them. @param {number} d @param {number} k */
export function sequence(d, k) {
  const [a, x] = line(d - k), [b, y] = line(d), r = b - a;
  return { dims: [a, b, k, x, y], ranks: [a, r, k - r, y] };
}
/** The degree i for which the monomial with these exponents gives a class in Hⁱ of the plane, or null. @param {number[]} a */
export const degree = (a) => (a.every((x) => x >= 0) ? 0 : a.every((x) => x < 0) ? 2 : null);
/** The dimension of H² of O(d) on the plane. @param {number} d */
export const top = (d) => (d > -3 ? 0 : ((-d - 1) * (-d - 2)) / 2);
/** The least and the largest h⁰ that a line bundle of degree d can have on a curve of genus g. @param {number} g @param {number} d @returns {[number, number]} */
export const sections = (g, d) => (d < 0 ? [0, 0] : d > 2 * g - 2 ? [d + 1 - g, d + 1 - g] : [Math.max(0, d + 1 - g), Math.floor(d / 2) + 1]);

/** The three arcs of 160° as pieces of the angle: where they begin, end and have their point. */
const ARCS = [0, 1, 2].map((i) => ({ a: 120 * i - 20, b: 120 * i + 140, m: 120 * i + 60 }));
/**
 * Three primitives over the three arcs, which the reader moves up and down.
 * @param {any} K the chart, over the angles −30 to 390 @param {number} unit pixels per unit @param {(t: number) => number} f @param {number[]} n the constants @param {number} step @param {number} most @param {(i: number, x: number) => void} set
 */
function primitives(K, unit, f, n, step, most, set) {
  for (const c of [0, 120, 240, 360]) { const [x0, y0] = K.at([c - 20, 0]), [x1] = K.at([c + 20, 0]), h = 115; K.plane.cell(x0, y0 - h, x1 - x0, 2 * h, 'var(--mute)', 0.18); }
  ARCS.forEach(({ a, b, m }, i) => {
    K.line(Array.from({ length: 41 }, (_, j) => { const t = a + ((b - a) * j) / 40; return [t, f(t) + n[i]]; }), { stroke: `var(--${HUE[i]})`, 'stroke-width': 3.5 });
    const [px, base] = K.at([m, f(m)]), to = (/** @type {number} */ y) => Math.round((y - base) / unit / step) * step + 0;
    K.plane.drag('h' + i, `the branch h${i}`, K.at([m, f(m) + n[i]]), { vert: true, step: 0.01, r: 8, color: `var(--${HUE[i]})`, ok: (/** @type {Pt} */ z) => Math.abs(to(z[1])) <= most + 1e-6, by: (/** @type {Pt} */ d) => [px, base + unit * Math.max(-most, Math.min(most, n[i] + d[1] * step))], say: () => 'constant ' + num(n[i]) }, (/** @type {Pt} */ z) => { const y = to(z[1]); if (Math.abs(y - n[i]) > 1e-6) set(i, y); });
  });
}
const OVER = ['U_0 ∩ U_1:  h_1 − h_0', 'U_1 ∩ U_2:  h_2 − h_1', 'U_2 ∩ U_0:  h_0 − h_2'];
/** The marks under the chart of the angles. @param {any} K @param {number} y */
const angles = (K, y) => [0, 120, 240, 360].forEach((c) => K.text([c, y], c + '°', TICK, 0, 17));

export const FIGURES = {
  // The branches of the logarithm of z^m over three sectors.
  branch: {
    height: 300,
    desc: 'The imaginary part of a logarithm of z^m, divided by 2π, over the angle of z. Three branches over three sectors are three pieces of lines, which can be moved up and down by whole numbers.',
    draw(fig) {
      const U = 230 / 9, K = chart(fig, 145, 130, 256, 230, [-30, 390], [-4.5, 4.5]), mi = fig.control('br-m', 1), mo = fig.control('br-m-v'); let n = [0, 1, -1];
      const m = () => +mi.value, change = () => { goals.update(); draw(); }, c = () => jumps(n, m()), sum = () => c()[0] + c()[1] + c()[2]; mi.addEventListener('input', change);
      function draw() {
        fig.clear(); mo.textContent = 'm = ' + num(m()); K.frame([], [-4, -2, 0, 2, 4]); primitives(K, U, (t) => (m() * t) / 360, n, 1, 2, (i, x) => { n = n.map((y, j) => (j === i ? x : y)); change(); }); angles(K, -4.5);
        const w = lines(fig, 310); w(40, m() === 1 ? 'f(z) = z' : m() ? `f(z) = z^{${num(m())}}` : 'f(z) = z^0 = 1', BOLD); w(72, 'the differences on the overlaps:'); c().forEach((x, i) => w(100 + 26 * i, `${OVER[i]} = ${num(x)}`, ink(x ? 'ink' : 'green'))); w(188, `their sum: ${num(sum())}`, BOLD); w(228, c().every((x) => !x) ? 'one logarithm on all of C^×' : 'the branches do not fit together', bold(c().every((x) => !x) ? 'green' : 'pink'));
      }
      const setup = (/** @type {number} */ k) => () => { mi.value = k; n = [0, 1, -1]; }, now = () => `the differences are $${c().map((x) => tex(num(x))).join(',\\ ')}$.`;
      const goals = fig.goals({
        state: () => [m(), n],
        targets: [
          { goal: 'Take $m=1$. Make the branches agree on the first two overlaps.', setup: setup(1), check: () => (m() !== 1 ? '$m$ is not $1$.' : (!c()[0] && !c()[1]) || now()), hint: 'Put the three pieces on one line.', why: 'The three pieces are one line now. After a full turn the line is one unit higher, so on the last overlap the difference is $-1$.' },
          { goal: 'Find a function $z^m$ and three branches that agree on all overlaps.', setup: setup(1), check: () => c().every((x) => !x) || now(), hint: 'The line must have the same height at $0^\\circ$ and at $360^\\circ$.', why: 'For $m=0$ the function is $1$. Its logarithm is a constant $2\\pi ik$.' },
          { goal: 'Take $m=1$. Make the three branches agree on all overlaps.', setup: setup(1), impossible: true, check: () => (m() !== 1 ? '$m$ is not $1$.' : now()), why: 'If we move one branch by $1$, then one difference grows by $1$ and another one becomes smaller by $1$. The sum of the three differences does not change. It is $-m$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three sets, their nerve, and a cochain on the overlaps.
  cochain: {
    height: 340,
    desc: 'Left, three overlapping disks. Right, the triangle whose corners are the disks and whose sides are the overlaps, with a number on each side. The triangle is filled if the three disks have a common point.',
    draw(fig) {
      const P = fig.plane(145, 130, 100, 1.2, 1.2, true), R = fig.plane(435, 130, 100, 1.2, 1.2, true), ids = ['co-a', 'co-b', 'co-c'], S = ids.map((id, i) => fig.control(id, i ? 0 : 1)), O = ids.map((id) => fig.control(id + '-v')); let g = 'hole';
      const change = () => { goals.update(); draw(); }, t = () => S.map((s) => +s.value), sum = () => { const [a, b, c] = t(); return b - c + a; }, cocycle = () => g === 'hole' || !sum(), trivial = () => cocycle() && !sum(), btn = fig.choice('co-g', () => g, (/** @type {string} */ v) => { g = v; change(); }); for (const s of S) s.addEventListener('input', change);
      const NAME = ['t_01', 't_12', 't_02'], LAB = ['t_{01}', 't_{12}', 't_{02}'], DIR = [210, 330, 90].map((d) => pol(1, (d * Math.PI) / 180));
      function draw() {
        btn(); fig.clear(); t().forEach((x, i) => { O[i].textContent = num(x); }); for (const Q of [P, R]) panel(Q, 1.2, 1.2);
        const far = g === 'hole' ? 0.6 : 0.42, r = g === 'hole' ? 0.56 : 0.6; DIR.forEach((d, i) => { const z = /** @type {Pt} */ ([d[0] * far, d[1] * far - 0.05]); P.path(circle(z, r, 60), { close: 1, stroke: `var(--${HUE[i]})`, 'stroke-width': 2, fill: wash(HUE[i], 16) }); P.text([d[0] * (far + 0.27), d[1] * (far + 0.27) - 0.05], 'U_' + i, { fill: `var(--${HUE[i]})`, 'font-weight': 700 }, 0, 5); });
        const at = DIR.map((d) => /** @type {Pt} */ ([d[0] * 0.8, d[1] * 0.8 - 0.15])); R.path(at, { close: 1, stroke: 'var(--ink)', 'stroke-width': 2, fill: g === 'hole' ? 'none' : wash('violet', 25) }); at.forEach((z, i) => { R.dot(z, 9, `var(--${HUE[i]})`); R.text([z[0] + 0.27 * DIR[i][0], z[1] + 0.27 * DIR[i][1]], String(i), { ...THICK, fill: `var(--${HUE[i]})` }, 0, 5); });
        t().forEach((x, i) => { const [a, b] = [[0, 1], [1, 2], [0, 2]][i], z = /** @type {Pt} */ ([(at[a][0] + at[b][0]) / 2, (at[a][1] + at[b][1]) / 2]); R.text([z[0] + [0, 0.24, -0.24][i], z[1] + [-0.2, 0.1, 0.1][i]], num(x), { 'font-weight': 700, 'font-size': 16 }, 0, 5); });
        fig.write(290, 276, `${LAB[1]} − ${LAB[2]} + ${LAB[0]} = ${num(sum())}`, THICK); fig.write(290, 302, g === 'hole' ? 'no triple overlap: every t is a cocycle' : cocycle() ? '0 on the triple overlap: a cocycle' : 'not 0 on the triple overlap: no cocycle', mid(cocycle() ? 'ink' : 'pink'));
        const [a, , c] = t(); fig.write(290, 328, trivial() ? `t = ds for s = (0, ${num(a)}, ${num(c)}): a coboundary` : 'no s with t = ds', { ...THICK, ...mid(trivial() ? 'green' : 'pink') });
      }
      const setup = (/** @type {string} */ v) => () => { g = v; S.forEach((s, i) => { s.value = i ? 0 : 1; }); }, not = (/** @type {string} */ v) => g !== v && 'this is the other cover.', now = () => `$${NAME[1].replace('_12', '_{12}')}-${NAME[2].replace('_02', '_{02}')}+${NAME[0].replace('_01', '_{01}')}=${tex(num(sum()))}$.`;
      const goals = fig.goals({
        state: () => [g, t()],
        targets: [
          { goal: 'Take the cover with a triple overlap. Find a cocycle whose three numbers are all different from $0$.', setup: setup('full'), check: () => not('full') || (sum() ? now() : t().every((x) => x) || 'one of the numbers is $0$.'), hint: '$t_{02}$ must be the sum of $t_{01}$ and $t_{12}$.', why: 'The way from $0$ to $2$ over $1$ gives the same number as the direct way. Then $s=(0,t_{01},t_{02})$ has these differences.' },
          { goal: 'Take the cover with a hole. Find a cocycle that is not a coboundary.', setup: () => { setup('hole')(); S[0].value = 0; }, check: () => not('hole') || (sum() ? true : 'it is a coboundary.'), hint: 'The differences of numbers $s_0,s_1,s_2$ round a circle have the sum $0$.', why: 'Every cochain is a cocycle here, because there is no triple overlap. But it is a coboundary only if the number $t_{12}-t_{02}+t_{01}$ is $0$. Up to the sign, this number is the class in $\\check H^1\\cong\\mathbb Z$.' },
          { goal: 'Take the cover with a triple overlap. Find a cocycle that is not a coboundary.', setup: setup('full'), impossible: true, check: () => not('full') || (sum() ? 'it is not a cocycle: ' + now() : 'it is a coboundary.'), why: 'The number that decides about a coboundary is the same one that must be $0$ for a cocycle. So $\\check H^1=0$ for this cover.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Laurent monomials and the sections of O(d) on the two charts of the projective line.
  laurent: {
    height: 260,
    desc: 'A row of the powers x^k for k from −6 to 6. The blue bar shows the powers that are sections of O(d) over U_0, the green bar those over U_1.',
    draw(fig) {
      const P = fig.plane(290, 85, 1, 250, 78, true), di = fig.control('la-d', 0), dou = fig.control('la-d-v'), d = () => +di.value, change = () => { goals.update(); draw(); }, X = (/** @type {number} */ k) => 38 * k; di.addEventListener('input', change);
      function draw() {
        fig.clear(); dou.textContent = 'd = ' + num(d()); panel(P, 250, 78); const [a, b] = line(d());
        P.cell(X(0) - 18, 30, 250 - X(0) + 18, 26, 'var(--blue)', 0.55); P.cell(-250, -4, X(d()) + 18 + 250, 26, 'var(--green)', 0.55);
        for (let k = -6; k <= 6; k++) { const u = k >= 0, v = k <= d(), both = u && v, none = !u && !v; if (both || none) P.path(corners(X(k) - 17, -56, 34, 32), { close: 1, stroke: `var(--${both ? 'yellow' : 'pink'})`, 'stroke-width': 2, fill: wash(both ? 'yellow' : 'pink', 22) }); P.text([X(k), -40], num(k), { 'font-size': 13, 'font-weight': both || none ? 700 : 400 }, 0, 5); }
        fig.write(145, 190, 'blue: sections over U_0', mid('blue')); fig.write(435, 190, 'green: sections over U_1', mid('green')); fig.write(145, 218, `in both: dim H^0 = ${a}`, { ...THICK, ...mid('yellow') }); fig.write(435, 218, `in neither: dim H^1 = ${b}`, { ...THICK, ...mid('pink') }); fig.write(290, 246, 'the numbers are the exponents k of x^k');
      }
      const setup = () => { di.value = 0; }, now = () => `for $d=${d()}$ the dimensions are $${line(d()).join('$ and $')}$.`;
      const goals = fig.goals({
        state: () => d(),
        targets: [
          { goal: 'Find $d$ with $\\dim H^0(\\mathbb P^1,\\mathcal O(d))=4$.', setup, check: () => line(d())[0] === 4 || now(), hint: 'The powers in both bars go from $0$ to $d$.', why: 'The powers $1,x,x^2,x^3$ are sections over both charts. They are the homogeneous polynomials of degree $3$ in two variables.' },
          { goal: 'Find $d$ for which $x^{-1}$ and $x^{-2}$ are a basis of $H^1(\\mathbb P^1,\\mathcal O(d))$.', setup, check: () => line(d())[1] === 2 || now(), hint: 'The green bar must end just before these two powers.', why: 'For $d=-3$ the blue bar begins at $0$ and the green bar ends at $-3$. The powers between them are not differences of sections.' },
          { goal: 'Find $d$ for which $H^0$ and $H^1$ are both different from $0$.', setup, impossible: true, check: () => now(), why: 'The bars overlap if $d\\ge0$, and there is a gap between them if $d\\le-2$. Both cannot happen. For $d=-1$ they meet without overlap, and all cohomology is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Frames of a band over the circle, and the signs between them.
  band: {
    height: 290,
    desc: 'A band over a circle, cut open, with three charts. In each chart an arrow shows the chosen frame. The arrows at the two ends show how the ends are glued.',
    draw(fig) {
      const P = fig.plane(290, 105, 1, 250, 98, true); let b = 'plain', e = [1, -1, 1];
      const change = () => { goals.update(); draw(); }, btn = fig.choice('ba-b', () => b, (/** @type {string} */ v) => { b = v; change(); }), tw = () => (b === 'plain' ? 1 : -1), g = () => [e[0] * e[1], e[1] * e[2], e[2] * e[0] * tw()], X = [-150, 0, 150];
      function draw() {
        btn(); fig.clear(); panel(P, 250, 98); P.cell(-210, -50, 420, 100, 'var(--mute)', 0.16); P.path([[-210, 0], [210, 0]], { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
        for (const x of [-210, -75, 75, 210]) P.cell(Math.max(-210, x - 20), -50, x === -210 || x === 210 ? 20 : 40, 100, 'var(--mute)', 0.3);
        arrow(P, [-210, -50], [0, 100], 'var(--violet)', undefined, 4); arrow(P, [210, -50 * tw()], [0, 100 * tw()], 'var(--violet)', undefined, 4);
        X.forEach((x, i) => { arrow(P, [x, 0], [0, 42 * e[i]], `var(--${HUE[i]})`, undefined, 4); P.text([x, 74], 'U_' + i, { ...THICK, ...mid(HUE[i]) }, 0, 5); P.tap('e' + i, `the frame over U${i}: ${e[i] > 0 ? 'up' : 'down'}`, null, corners(x - 50, -50, 100, 100), () => { e = e.map((y, j) => (j === i ? -y : y)); change(); }); });
        const G = g(); [[-75, 0], [75, 1], [-210, 2], [210, 2]].forEach(([x, i]) => P.text([x, -74], signed(G[i]), { ...THICK, ...mid(G[i] > 0 ? 'green' : 'pink'), 'font-size': 16 }, x === -210 ? 6 : x === 210 ? -6 : 0, 5));
        fig.write(290, 236, `g_{01} = ${num(G[0])},   g_{12} = ${num(G[1])},   g_{20} = ${num(G[2])}`); fig.write(290, 264, `their product: ${num(G[0] * G[1] * G[2])}`, THICK);
      }
      const setup = (/** @type {string} */ v) => () => { b = v; e = [1, -1, 1]; }, not = (/** @type {string} */ v) => b !== v && 'this is the other band.', now = () => `the signs are $${g().join(',\\ ')}$.`;
      const goals = fig.goals({
        state: () => [b, e],
        targets: [
          { goal: 'Take the cylinder. Choose the frames so that all three signs are $1$.', setup: setup('plain'), check: () => not('plain') || g().every((x) => x > 0) || now(), hint: 'All arrows must point in the same direction.', why: 'The signs were $-1,-1,1$. They were a coboundary: they came only from the choice of the frames. The band has a frame over the whole circle.' },
          { goal: 'Take the Möbius band. Choose the frames so that only $g_{12}$ is $-1$.', setup: setup('moebius'), check: () => not('moebius') || g().join() === '1,-1,1' || now(), hint: 'The violet arrows point in different directions. So at the ends the frames must point in different directions too.', why: 'A new frame over $U_i$ changes the sign on both overlaps of $U_i$. So the $-1$ can move to another overlap, but it does not go away.' },
          { goal: 'Take the Möbius band. Choose the frames so that all three signs are $1$.', setup: setup('moebius'), impossible: true, check: () => not('moebius') || now(), why: 'Each change of a frame changes two signs, so the product of the three signs stays $-1$. A Möbius band has no frame over the whole circle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function on the circle and its primitive.
  primitive: {
    height: 300,
    desc: 'Left, the graph of a function g on the circle, over the angle from 0 to 2π, with its positive and negative areas. Right, its primitive F with F(0) = 0.',
    draw(fig) {
      const K = chart(fig, 145, 130, 250, 220, [-0.3, 2 * Math.PI + 0.3], [-3.3, 3.3]), R = chart(fig, 435, 130, 250, 220, [-0.3, 2 * Math.PI + 0.3], [-8.8, 8.8]), ai = fig.control('pr-a', 1), ao = fig.control('pr-a-v'), bi = fig.control('pr-b', 2), bo = fig.control('pr-b-v'), a = () => +ai.value / 2, b = () => +bi.value / 2;
      const change = () => { goals.update(); draw(); }, g = (/** @type {number} */ t) => a() + b() * Math.cos(t), F = (/** @type {number} */ t) => a() * t + b() * Math.sin(t); for (const el of [ai, bi]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); ao.textContent = 'a = ' + num(a()); bo.textContent = 'b = ' + num(b()); K.frame([], [-2, 0, 2]); R.frame([], [-6, -3, 0, 3, 6]);
        for (const [s, c] of /** @type {[number, string][]} */ ([[1, 'green'], [-1, 'pink']])) K.line([[0, 0], ...Array.from({ length: 121 }, (_, i) => /** @type {Pt} */ ([(Math.PI * i) / 60, s * Math.max(0, s * g((Math.PI * i) / 60))])), [2 * Math.PI, 0]], { close: 1, stroke: 'none', fill: wash(c, 35) });
        K.graph(g, { stroke: 'var(--blue)', 'stroke-width': 3 }); R.graph(F, { stroke: 'var(--yellow)', 'stroke-width': 3 }); const end = F(2 * Math.PI); R.line([[2 * Math.PI, 0], [2 * Math.PI, end]], { stroke: 'var(--pink)', 'stroke-width': 5 }); R.dot([0, 0], 6, 'var(--yellow)'); R.dot([2 * Math.PI, end], 6, 'var(--yellow)');
        for (const [Q, y] of /** @type {[any, number][]} */ ([[K, -3.3], [R, -8.8]])) [[0, '0'], [Math.PI, 'π'], [2 * Math.PI, '2π']].forEach(([x, s], i) => Q.text([x, y], s, TICK, 0, 17));
        fig.write(145, 284, 'g(θ) = a + b cos θ', mid('blue')); fig.write(435, 284, `F(2π) − F(0) = ${pi(2 * a())}`, { ...THICK, ...mid(a() ? 'pink' : 'green') });
      }
      const setup = () => { ai.value = 1; bi.value = 2; }, now = () => (a() ? `$F(2\\pi)-F(0)=${tex(pi(2 * a())).replace('π', '\\pi')}$.` : b() ? '$F$ closes up.' : '$g=0$.');
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find $g\\ne0$ whose primitive $F$ is a function on the circle.', setup, check: () => (!a() && !!b()) || now(), hint: 'The green and the pink area must be equal.', why: 'If the integral of $g$ over the circle is $0$, then $F(2\\pi)=F(0)$. So $g\\,d\\theta=dF$ on the circle, and its class in $H^1$ is $0$.' },
          { goal: 'We start with $g_0=\\frac12+\\cos\\theta$. Find another $g$ such that $(g-g_0)\\,d\\theta$ is $dF$ for a function $F$ on the circle.', setup, check: () => (a() !== 0.5 ? `the integral of $g-g_0$ is $${tex(pi(2 * a() - 1)).replace('π', '\\pi')}$.` : b() !== 1 || 'this is $g_0$ itself.'), hint: 'The integrals of $g$ and $g_0$ must be equal.', why: 'Both forms have the integral $\\pi$. So they have the same class in $H^1$, although the functions are different.' },
          { goal: 'Find $g$ with $g(\\theta)>0$ for all $\\theta$ whose primitive is a function on the circle.', setup, impossible: true, check: () => (a() > Math.abs(b()) ? now() : '$g$ is not positive everywhere.'), why: 'If $g>0$, then $F$ grows all the time. After a full turn it cannot be back at its first value.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Local primitives of a closed form over three arcs, moved by real constants.
  glue: {
    height: 300,
    desc: 'Primitives of a closed form on the circle over three arcs, drawn over the angle. The three pieces can be moved up and down by thirds.',
    draw(fig) {
      const U = 230 / 4.4, K = chart(fig, 145, 130, 256, 230, [-30, 390], [-2.2, 2.2]); let w0 = 'angle', n = [0, 1, -1].map((x) => x / 3);
      const change = () => { goals.update(); draw(); }, btn = fig.choice('gl-w', () => w0, (/** @type {string} */ v) => { w0 = v; change(); }), p = () => (w0 === 'angle' ? 1 : 0), c = () => jumps(n, p()).map((x) => Math.round(3 * x)), third = (/** @type {number} */ x) => (x % 3 ? (x < 0 ? '−' : '') + Math.abs(x) + '/3' : num(x / 3)), f = (/** @type {number} */ t) => (p() ? t / 360 : 0.5 * Math.sin((t * Math.PI) / 180)), zero = () => c().every((x) => !x);
      function draw() {
        btn(); fig.clear(); K.frame([], [-2, -1, 0, 1, 2]); primitives(K, U, f, n, 1 / 3, 1, (i, x) => { n = n.map((y, j) => (j === i ? x : y)); change(); }); angles(K, -2.2);
        const w = lines(fig, 310), s = c()[0] + c()[1] + c()[2]; w(40, p() ? 'ω = dθ/2π, the integral is 1' : 'ω = d(½ sin θ), the integral is 0', BOLD); w(72, 'the differences on the overlaps:'); c().forEach((x, i) => w(100 + 26 * i, `${OVER[i]} = ${third(x)}`, ink(x ? 'ink' : 'green'))); w(188, `their sum: ${third(s)}`, BOLD); w(228, zero() ? 'one primitive on the circle' : 'the primitives do not fit together', bold(zero() ? 'green' : 'pink'));
      }
      const setup = (/** @type {string} */ v) => () => { w0 = v; n = [0, 1, -1].map((x) => x / 3); }, not = (/** @type {string} */ v) => w0 !== v && 'this is the other form.', now = () => `the differences are $${c().map((x) => tex(third(x))).join(',\\ ')}$.`;
      const goals = fig.goals({
        state: () => [w0, n],
        targets: [
          { goal: 'Take $\\omega=d(\\frac12\\sin\\theta)$. Move the pieces so that they form one function on the circle.', setup: setup('exact'), check: () => not('exact') || zero() || now(), hint: 'All three constants must be equal.', why: 'The form is exact, so there is a primitive on the whole circle. The differences are a coboundary, and we removed them.' },
          { goal: 'Take $\\omega=d\\theta/2\\pi$. Make the three differences equal.', setup: setup('angle'), check: () => not('angle') || (c()[0] === c()[1] && c()[1] === c()[2]) || now(), hint: 'The sum is always $-1$.', why: 'Each difference is $-\\frac13$. The cocycles $(-\\frac13,-\\frac13,-\\frac13)$ and $(0,0,-1)$ look different, but they have the same class.' },
          { goal: 'Take $\\omega=d\\theta/2\\pi$. Move the pieces so that they form one function on the circle.', setup: setup('angle'), impossible: true, check: () => not('angle') || now(), why: 'The sum of the three differences is minus the integral of $\\omega$ over the circle, whatever constants we take. Here it is $-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Covers of the circle by arcs and their Čech cohomology.
  arcs: {
    height: 300,
    desc: 'A circle with up to four open arcs of equal length, drawn as rings of different size around it.',
    draw(fig) {
      const P = fig.plane(145, 145, 100, 1.35, 1.35, true), ki = fig.control('ar-k', 3), ko = fig.control('ar-k-v'), li = fig.control('ar-l', 5), lo = fig.control('ar-l-v'), k = () => +ki.value, L = () => 30 * +li.value, C = () => cech(k(), L()), whole = () => L() === 360, change = () => { goals.update(); draw(); };
      for (const el of [ki, li]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); const o = C(), w = lines(fig, 310); ko.textContent = String(k()); lo.textContent = whole() ? 'the whole circle' : `${L()}°`; panel(P, 1.35, 1.35); P.ring([0, 0], 0.62, { stroke: 'var(--ink)', 'stroke-width': 3 });
        for (let i = 0; i < k(); i++) { const c = 90 - (360 * i) / k(), r = 0.76 + 0.14 * i; P.path(Array.from({ length: 61 }, (_, j) => pol(r, ((c + L() * (j / 60 - 0.5)) * Math.PI) / 180)), { stroke: `var(--${HUE[i]})`, 'stroke-width': 6, ...(whole() ? { close: 1 } : {}) }); }
        w(44, o.covers ? 'a cover of the circle' : 'not a cover', bold(o.covers ? 'ink' : 'pink')); if (!o.covers) return;
        w(76, `pieces of the sets: ${o.dim[0]}`); w(100, `pieces of the double overlaps: ${o.dim[1]}`); w(124, `pieces of the triple overlaps: ${o.dim[2]}`); w(164, `Ȟ^0 has rank ${o.h[0]}`); w(190, `Ȟ^1 has rank ${o.h[1]}`, bold(o.h[1] === 1 ? 'green' : 'pink')); w(230, o.h[1] === 1 ? 'this is H^1 of the circle' : 'this is not H^1 of the circle', ink(o.h[1] === 1 ? 'green' : 'pink'));
      }
      const setup = () => { ki.value = 3; li.value = 5; }, not = () => !C().covers && 'the sets do not cover the circle.';
      const goals = fig.goals({
        state: () => [k(), L()],
        targets: [
          { goal: 'Find a cover by two arcs that gives the right $\\check H^1$.', setup, check: () => not() || (k() !== 2 ? `there are $${k()}$ sets.` : C().h[1] === 1 || 'here $\\check H^1=0$.'), hint: 'Two arcs, each longer than a half circle, but not the whole circle.', why: 'The overlap of the two arcs has two pieces. This does no harm: each piece is an arc, and an arc has no higher cohomology.' },
          { goal: 'Find a cover that gives the wrong $\\check H^1$.', setup, check: () => not() || C().h[1] !== 1 || 'here $\\check H^1$ has rank $1$, which is right.', hint: 'The cover may contain a set that is not an arc.', why: 'If the whole circle is one of the sets, then every cocycle of this cover is a coboundary. The cohomology of the set itself is lost.' },
          { goal: 'Find a cover by arcs shorter than the whole circle that gives the wrong $\\check H^1$.', setup, impossible: true, check: () => not() || (whole() ? 'the sets are the whole circle.' : 'here $\\check H^1$ has rank $1$, which is right.'), why: 'An intersection of arcs is a union of separate arcs, so its higher cohomology is $0$. Leray\'s theorem says that such a cover always gives the right answer.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The long exact sequence of k points on the projective line.
  sequence: {
    height: 330,
    desc: 'Five columns of dots, one dot for each dimension of the five spaces in the long exact sequence. The part of a column that maps to 0 is blue, the rest is yellow and goes to the blue part of the next column.',
    draw(fig) {
      const P = fig.plane(290, 120, 1, 240, 112, true), di = fig.control('se-d', 1), dou = fig.control('se-d-v'), ki = fig.control('se-k', 3), ko = fig.control('se-k-v'), d = () => +di.value, k = () => +ki.value, S = () => sequence(d(), k()), change = () => { goals.update(); draw(); }, X = (/** @type {number} */ i) => -186 + 93 * i, Y = (/** @type {number} */ j) => -44 + 25 * j;
      for (const el of [di, ki]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); dou.textContent = 'd = ' + num(d()); ko.textContent = 'k = ' + k(); panel(P, 240, 112); const { dims, ranks } = S();
        dims.forEach((n, i) => { const out = ranks[i] ?? 0, stay = n - out; if (out) P.path([[X(i) + 9, Y(stay) - 9], [X(i) + 9, Y(n - 1) + 9], [X(i + 1) - 9, Y(out - 1) + 9], [X(i + 1) - 9, Y(0) - 9]], { close: 1, stroke: 'none', fill: wash(i === 2 ? 'pink' : 'yellow', 25) }); });
        dims.forEach((n, i) => { const stay = n - (ranks[i] ?? 0); for (let j = 0; j < n; j++) P.dot([X(i), Y(j)], 7, j < stay ? 'var(--blue)' : i === 2 ? 'var(--pink)' : 'var(--yellow)'); if (!n) P.text([X(i), Y(0)], '0', TICK, 0, 5); P.text([X(i), -78], i < 3 ? 'H^0' : 'H^1', { 'font-size': 14, 'font-weight': 700 }, 0, 5); P.text([X(i), -98], i === 2 ? `${k()} point${k() === 1 ? '' : 's'}` : `O(${num(i % 3 ? d() : d() - k())})`, { 'font-size': 13 }, 0, 5); });
        fig.write(290, 262, `values of sections: ${ranks[1]} of ${k()} dimension${k() === 1 ? '' : 's'}`); fig.write(290, 288, ranks[2] ? `δ has rank ${ranks[2]}: not all values are possible` : 'δ = 0: all values are possible', { ...THICK, ...mid(ranks[2] ? 'pink' : 'green') }); fig.write(290, 314, dims[0] ? `sections that are 0 at the points: dim ${dims[0]}` : 'only 0 vanishes at all the points');
      }
      const setup = () => { di.value = 1; ki.value = 3; }, all = () => !S().ranks[2], now = () => (all() ? 'all values are possible' : 'not all values are possible') + (S().dims[0] ? ', and there is a section $\\ne0$ that vanishes at all the points.' : ', and only $0$ vanishes at all the points.');
      const goals = fig.goals({
        state: () => [d(), k()],
        targets: [
          { goal: 'Find $d$ and $k\\ge3$ for which each choice of $k$ values belongs to exactly one section of $\\mathcal O(d)$.', setup, check: () => (k() < 3 ? '$k$ is smaller than $3$.' : (all() && !S().dims[0]) || now()), hint: 'Then $\\mathcal O(d-k)$ must have no cohomology at all.', why: '$d-k=-1$. A polynomial of degree at most $k-1$ is determined by its values at $k$ points, and all values are possible.' },
          { goal: 'Find $d$ and $k$ for which all values are possible, and each of them belongs to several sections.', setup, check: () => (all() && !!S().dims[0]) || now(), hint: 'Two such sections differ by a section of $\\mathcal O(d-k)$.', why: 'Here $d\\ge k$. Then $H^1(\\mathcal O(d-k))=0$, so $\\delta=0$, and $H^0(\\mathcal O(d-k))\\ne0$.' },
          { goal: 'Find $d$ and $k$ for which $H^1(\\mathcal O(d-k))=0$ and not all values are possible.', setup, impossible: true, check: () => (S().dims[3] ? '$H^1(\\mathcal O(d-k))\\ne0$.' : now()), why: 'The image of $H^0(\\mathcal O(d))$ is the kernel of $\\delta$, and $\\delta$ goes to $H^1(\\mathcal O(d-k))$. If this space is $0$, then all values are in the kernel.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Monomials of degree d in three variables, with negative exponents.
  monomials: {
    height: 330,
    desc: 'The monomials of degree d in three variables as points of a triangular lattice. The green points have no negative exponent, the violet points have only negative exponents.',
    draw(fig) {
      const P = fig.plane(145, 145, 14.5, 9, 9, true), di = fig.control('mo-d', -2), dou = fig.control('mo-d-v'), D = [90, 210, 330].map((t) => pol(1, (t * Math.PI) / 180)), at = (/** @type {number[]} */ a) => /** @type {Pt} */ ([0, 1].map((c) => a.reduce((s, x, i) => s + x * D[i][c], 0))), d = () => +di.value;
      /** The lattice points in the window. */
      const all = () => { const out = []; for (let a = -14; a <= 14; a++) for (let b = -14; b <= 14; b++) { const v = [a, b, d() - a - b], z = at(v); if (Math.abs(z[0]) <= 8.4 && Math.abs(z[1]) <= 8.4) out.push(v); } return out; };
      const near = (/** @type {Pt} */ z) => all().reduce((s, v) => { const q = at(v); return Math.hypot(q[0] - z[0], q[1] - z[1]) < Math.hypot(at(s)[0] - z[0], at(s)[1] - z[1]) - 1e-9 ? v : s; });
      let a = [0, -1, -1]; const change = () => { goals.update(); draw(); }, COL = (/** @type {number | null} */ g) => (g === 0 ? 'green' : g === 2 ? 'violet' : 'mute'); di.addEventListener('input', () => { a = near([0, 0]); change(); });
      const X = () => ['X_0', 'X_1', 'X_2'].map((s, i) => (a[i] ? s + (a[i] === 1 ? '' : `^{${num(a[i])}}`) : '')).filter(Boolean).join(' ') || '1', where = () => ['0', '1', '2', '01', '02', '12', '012'].filter((s) => a.every((x, i) => x >= 0 || s.includes(String(i))));
      function draw() {
        fig.clear(); dou.textContent = 'd = ' + num(d()); panel(P, 9, 9); const end = D.map((e) => /** @type {Pt} */ ([e[0] * 8.3, e[1] * 8.3])); end.forEach((e, i) => P.text(e, 'X_' + i, { ...THICK, 'font-size': 14 }, 0, 5));
        for (const v of all()) { const g = degree(v), q = at(v); if (end.every((e) => Math.hypot(e[0] - q[0], e[1] - q[1]) > 1.3)) P.dot(at(v), g === null ? 3 : 6, `var(--${COL(g)})`); }
        const z = at(a), step = (/** @type {Pt} */ [x, y]) => at(x ? [a[0], a[1] - x, a[2] + x] : y > 0 ? [a[0] + 1, a[1], a[2] - 1] : [a[0] - 1, a[1], a[2] + 1]), fits = (/** @type {Pt} */ q) => Math.abs(q[0]) <= 8.4 && Math.abs(q[1]) <= 8.4;
        P.drag('m', 'the monomial', z, { step: 0.01, r: 9, ok: fits, by: (/** @type {Pt} */ q) => (fits(step(q)) ? step(q) : z), say: () => a.map((x) => num(x)).join(', ') }, (/** @type {Pt} */ q) => { const v = near(q); if (v.join() !== a.join()) { a = v; change(); } });
        const w = lines(fig, 310), g = degree(a), I = where(); w(44, X(), bold('yellow')); w(76, `it is a section over ${I.length === 7 ? 'all charts' : 'these sets:'}`); if (I.length < 7) w(100, I.map((s) => `U_{${s}}`).join(', ')); w(136, g === null ? 'it gives no class' : `it gives a class in H^${g}`, bold(g === null ? 'pink' : COL(g))); w(180, `dim H^0 = ${d() < 0 ? 0 : ((d() + 1) * (d() + 2)) / 2}`, ink('green')); w(204, 'dim H^1 = 0'); w(228, `dim H^2 = ${top(d())}`, ink('violet'));
      }
      const setup = () => { di.value = -2; a = [0, -1, -1]; }, now = () => (degree(a) === null ? 'this monomial gives no class.' : `this monomial gives a class in $H^${degree(a)}$.`);
      const goals = fig.goals({
        state: () => [d(), a],
        targets: [
          { goal: 'Find a monomial that gives a class in $H^2$.', setup, check: () => degree(a) === 2 || now(), hint: 'All three exponents must be negative. What does this say about $d$?', why: 'The monomial is a section only over $U_0\\cap U_1\\cap U_2$. So it is not a difference of sections over the double overlaps. The exponents are at most $-1$, so $d\\le-3$.' },
          { goal: 'Find $d$ with $\\dim H^2(\\mathbb P^2,\\mathcal O(d))=3$.', setup, check: () => top(d()) === 3 || `$\\dim H^2=${top(d())}$.`, hint: 'Count the violet points.', why: 'For $d=-4$ the exponents are $-2,-1,-1$ in some order. Write each exponent as $-1-b$ with $b\\ge0$. Then the $b$ are the exponents of a monomial of degree $-d-3=1$, and there are three of these.' },
          { goal: 'Find a monomial that gives a class in $H^1$.', setup, impossible: true, check: () => now(), why: 'If one or two exponents are negative, there is an index $i$ with exponent $\\ge0$. The monomial is a section over $U_I$ exactly if it is one over $U_{I\\cup\\{i\\}}$. In the Čech complex these terms cancel in pairs.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What degree and genus say about the sections of a line bundle on a curve.
  curve: {
    height: 320,
    desc: 'A chart of the possible dimensions of the space of sections, over the degree of a line bundle on a curve of genus g. The chosen degree is yellow.',
    draw(fig) {
      const K = chart(fig, 145, 135, 256, 236, [-3.6, 9.6], [-0.8, 10.8]), gi = fig.control('cu-g', 2), go = fig.control('cu-g-v'), di = fig.control('cu-d', 0), dou = fig.control('cu-d-v'), g = () => +gi.value, d = () => +di.value, R = () => sections(g(), d()), change = () => { goals.update(); draw(); };
      for (const el of [gi, di]) el.addEventListener('input', change);
      function draw() {
        fig.clear(); go.textContent = 'g = ' + g(); dou.textContent = 'd = ' + num(d()); K.frame([], [0, 2, 4, 6, 8, 10]); if (g()) { const [x0, y0] = K.at([-0.5, -0.8]), [x1, y1] = K.at([2 * g() - 1.5, 10.8]); K.plane.cell(x0, y0, x1 - x0, y1 - y0, 'var(--violet)', 0.2); }
        for (let e = -3; e <= 9; e++) { const [a, b] = sections(g(), e); for (let h = a; h <= b; h++) K.dot([e, h], e === d() ? 7 : 4, e === d() ? 'var(--yellow)' : 'var(--blue)'); } for (const e of [-3, 0, 3, 6, 9]) K.text([e, -0.8], num(e), TICK, 0, 17);
        const w = lines(fig, 310), [a, b] = R(), r = d() + 1 - g(), say = (/** @type {number} */ x, /** @type {number} */ y) => (x === y ? `= ${x}` : `lies between ${x} and ${y}`); w(44, `h^0 − h^1 = d + 1 − g = ${num(r)}`, BOLD); w(84, `h^0 ${say(a, b)}`, bold('yellow')); w(110, `h^1 ${say(a - r, b - r)}`); w(150, d() < 0 ? 'd < 0: there are no sections' : d() > 2 * g() - 2 ? 'd > 2g − 2: h^1 = 0' : '0 ≤ d ≤ 2g − 2: it depends', ink(a === b ? 'green' : 'pink')); if (a !== b) w(174, 'on the curve and the bundle', ink('pink')); w(214, `the degree of ω is 2g − 2 = ${num(2 * g() - 2)}`);
      }
      const setup = () => { gi.value = 2; di.value = 0; }, now = () => (R()[0] === R()[1] ? `$h^0=${R()[0]}$ and $h^1=${R()[0] - (d() + 1 - g())}$.` : `$h^0$ is not determined by $g=${g()}$ and $d=${d()}$.`);
      const goals = fig.goals({
        state: () => [g(), d()],
        targets: [
          { goal: 'Take a genus $g\\ge2$. Find a degree for which every line bundle has exactly three independent sections.', setup, check: () => (g() < 2 ? '$g$ is smaller than $2$.' : (R()[0] === 3 && R()[1] === 3) || now()), hint: 'Choose $d>2g-2$. Then $h^0=d+1-g$.', why: 'For $d>2g-2$ the degree of $L^{-1}\\otimes\\omega$ is negative, so it has no sections. By duality $h^1(L)=0$, and Riemann-Roch gives $h^0$.' },
          { goal: 'Find $g$ and $d$ for which $h^0$ can have at least three different values.', setup, check: () => R()[1] - R()[0] >= 2 || now(), hint: 'Go to a larger genus and to the violet range.', why: 'In the range $0\\le d\\le2g-2$ both $L$ and $L^{-1}\\otimes\\omega$ can have sections. Then the degree does not decide.' },
          { goal: 'Find a line bundle with $d>2g-2$ and $h^1\\ne0$.', setup, impossible: true, check: () => (d() > 2 * g() - 2 ? now() : '$d$ is at most $2g-2$.'), why: '$H^1(L)$ is dual to $H^0(L^{-1}\\otimes\\omega)$. This bundle has degree $2g-2-d\\lt0$, and a section $\\ne0$ would have a divisor of negative degree without poles.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
