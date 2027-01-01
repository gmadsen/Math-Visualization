// ABOUTME: The figures of the page on Donaldson–Thomas and Gromov–Witten invariants: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/enumerate-planes.mjs for the live figures.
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
/** The generators x^i y^j of the ideal of all monomials outside a staircase with the given column heights. @param {number[]} h */
export const generators = (h) => range(0, h.length).filter((i) => (i === 0 || h[i - 1] > (h[i] ?? 0))).map((i) => [i, h[i] ?? 0]);
/** The hook lengths of the boxes of a staircase, column by column. @param {number[]} h */
export const hooks = (h) => h.flatMap((c, i) => range(0, c - 1).map((j) => c - j + h.filter((d, k) => k > i && d > j).length));
/** The real zeros of x³ − ax + c with their signs: 1 upwards, −1 downwards, 0 if the curve only touches. @param {number} a @param {number} c */
export const zeros = (a, c) => { const D = 4 * a ** 3 - 27 * c * c, r = Math.sqrt(Math.max(0, a) / 3); if (a === 0 && c === 0) return [{ x: 0, s: 1 }]; if (D < 0) { const w = Math.sqrt(-D / 108); return [{ x: Math.cbrt(-c / 2 + w) + Math.cbrt(-c / 2 - w), s: 1 }]; } const t = Math.acos(Math.max(-1, Math.min(1, -c / (2 * r ** 3)))) / 3, x = range(0, 2).map((k) => 2 * r * Math.cos(t - (2 * Math.PI * k) / 3)).sort((p, q) => p - q); if (D > 0) return x.map((z, i) => ({ x: z, s: i === 1 ? -1 : 1 })); return c > 0 ? [{ x: -2 * r, s: 1 }, { x: r, s: 0 }] : [{ x: -r, s: 0 }, { x: 2 * r, s: 1 }]; };
/** The number of piles of n boxes in a corner of space. @param {number} n */
export const piles = (n) => { const c = [1]; for (let m = 1; m <= n; m += 1) c.push(range(1, m).reduce((s, k) => s + c[m - k] * range(1, k).filter((d) => k % d === 0).reduce((t, d) => t + d * d, 0), 0) / m); return c[n]; };
/** The places of a pile from which a box can be taken. @param {number[][]} h */
export const loose = (h) => h.reduce((s, r, i) => s + r.filter((z, j) => z > 0 && (h[i + 1]?.[j] ?? 0) < z && (r[j + 1] ?? 0) < z).length, 0);
/** 64 times the sum of n_(d/k) / k³ over the divisors k of d, where only n₁ and n₂ are not 0. @param {number} a @param {number} b @param {number} d */
export const covers64 = (a, b, d) => range(1, d).filter((k) => d % k === 0).reduce((s, k) => s + (64 * (d / k === 1 ? a : d / k === 2 ? b : 0)) / k ** 3, 0);
export const exact = (/** @type {number} */ v) => 1 / (2 * Math.sinh(v / 2)) ** 2;
/** The first m terms of 1/v² − 1/12 + v²/240 − v⁴/6048. @param {number} v @param {number} m */
export const maps = (v, m) => [1 / v ** 2, -1 / 12, v ** 2 / 240, -(v ** 4) / 6048].slice(0, m).reduce((s, x) => s + x, 0);
/** The first m terms of x + 2x² + 3x³ + … for x = e^(−v). @param {number} v @param {number} m */
export const sheaves = (v, m) => range(1, m).reduce((s, n) => s + n * Math.exp(-n * v), 0);
/** The classes (a, b) with stable objects for m maps, up to a + b = 5: first if the order is not right, then if it is. @param {number} m @param {boolean} bound */
export const stable = (m, bound) => [[1, 0], [0, 1], ...(!bound || m === 0 ? [] : m === 1 ? [[1, 1]] : [[1, 1], [2, 1], [1, 2], [3, 2], [2, 3]])];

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
  // Which ideals have only the origin as zero?
  ideal: {
    height: 300, last: 250,
    desc: 'A grid of monomials, some of them marked as boxes of a staircase.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let h = [0, 0, 0, 0, 0], note = ''; const size = () => h.reduce((s, x) => s + x, 0); const change = () => { goals.update(); draw(); }; fig.press('qv-i', (/** @type {string} */ v) => { note = ''; if (v === 'z') h = [0, 0, 0, 0, 0]; else { const i = +v; if (h[i] > 3) note = 'the picture ends here'; else if (i && h[i - 1] <= h[i]) note = 'there is a gap to the left'; else h = h.map((x, k) => (k === i ? x + 1 : x)); } change(); }); const mono = (/** @type {number} */ i, /** @type {number} */ j) => `${i ? `x${i > 1 ? sup(i) : ''}` : ''}${j ? `y${j > 1 ? sup(j) : ''}` : ''}` || '1';
      function draw() {
        fig.clear(); frame(P, 142, 126); const gen = generators(h); for (const i of range(0, 5)) for (const j of range(0, 4)) { const x = -132 + 44 * i, y = -110 + 44 * j, on = (h[i] ?? 0) > j, g = gen.some(([a, b]) => a === i && b === j); P.path(corners(x + 1.5, y + 1.5, 41, 41), { close: 1, fill: on ? wash('yellow', 34) : g ? wash('green', 34) : 'none', stroke: paint(on ? 'yellow' : g ? 'green' : 'line') }); P.text([x + 22, y + 22], mono(i, j), { ...SMALL, 'font-size': 14, fill: on || g ? 'var(--ink)' : paint('mute') }, 0, 5); }
        const l = lines(fig, 312); l(48, `n = ${size()}`, bold('yellow')); l(72, `generators: ${gen.length}`, bold('green')); l(108, `(${gen.map(([a, b]) => mono(a, b)).join(', ')})`, BOLD); if (note) l(144, note, START);
      }
      const start = () => { h = [0, 0, 0, 0, 0]; note = ''; };
      const goals = fig.goals({
        state: () => [...h, note.length],
        targets: [
          { goal: 'Make the ideal $(x^2,y^2)$.', setup: start, check: () => (generators(h).length === 2 && h[0] === 2 && h[1] === 2 && h[2] === 0 || 'this is another ideal.'), why: 'The four boxes $1,x,y,xy$ remain. Two curves $x^2=0$ and $y^2=0$, both double lines, meet in one point that counts $2\\cdot2=4$ times.' },
          { goal: 'Make an ideal with $n=6$ and four generators.', setup: start, check: () => (size() !== 6 ? `here $n=${size()}$.` : generators(h).length === 4 || `there are $${generators(h).length}$ generators.`), why: '$(x^3,x^2y,xy^2,y^3)$: a staircase with three equal steps.' },
          { goal: 'Use at least one box, and make an ideal with a single generator.', setup: start, impossible: true, check: () => (size() === 0 ? 'use at least one box.' : `there are $${generators(h).length}$ generators.`), why: 'The staircase is finite. So some power of $x$ and some power of $y$ lie in the ideal, and both are generators. One equation alone describes a curve, not a point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which count does not change?
  signs: {
    height: 300, last: 250,
    desc: 'A curve that crosses a line, with a sign at each crossing.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'qv-a', -2, () => change()), C = slider(fig, 'qv-c', 3, () => change()); const change = () => { goals.update(); draw(); }; const Z = () => zeros(A.v, C.v), sum = () => Z().reduce((s, z) => s + z.s, 0);
      function draw() {
        A.show(neg(A.v)); C.show(neg(C.v)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const u = 46, w = 13, pt = range(0, 200).map((i) => { const x = -3 + (6 * i) / 200; return [u * x, w * (x ** 3 - A.v * x + C.v)]; }).filter(([, y]) => Math.abs(y) < 123); P.path(/** @type {Pt[]} */ (pt), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.6 }); Z().forEach(({ x, s }) => { const c = s > 0 ? 'green' : s < 0 ? 'pink' : 'yellow'; P.dot([u * x, 0], 7, paint(c)); P.text([u * x + (s < 0 ? 14 : -14), s < 0 ? -20 : 18], s > 0 ? '+1' : s < 0 ? '−1' : '0', { ...NUM, 'font-size': 14, fill: paint(c) }, 0, 5); });
        const l = lines(fig, 312); l(48, `zeros: ${Z().length}`, BOLD); l(72, `sum of the signs: ${sum()}`, bold('green'));
      }
      const start = () => { A.v = -2; C.v = 3; };
      const goals = fig.goals({
        state: () => [A.v, C.v],
        targets: [
          { goal: 'Make three zeros.', setup: start, check: () => (Z().length === 3 || (Z().length === 1 ? 'there is only $1$ zero.' : 'there are $2$ zeros.')), why: 'For example $a=3$ and $c=0$. The zeros count $+1$, $-1$ and $+1$.' },
          { goal: 'Make exactly two zeros.', setup: start, check: () => (Z().length === 2 || `the number of zeros is $${Z().length}$.`), why: '$a=3$ and $c=\\pm2$. The curve touches the line in one point. A small change gives two zeros with opposite signs there, or none.' },
          { goal: 'Make the sum of the signs different from $1$.', setup: start, impossible: true, check: () => ('the sum is $1$.'), why: 'For large negative $x$ the curve is below the line, for large positive $x$ above. So it crosses upwards once more than downwards.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many piles are there?
  pile: {
    height: 300, last: 250,
    desc: 'Boxes in a corner of a room, seen from above.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let h = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], i = '0', j = '0', note = ''; const change = () => { goals.update(); draw(); }; const size = () => h.flat().reduce((s, x) => s + x, 0), at = (/** @type {number} */ a, /** @type {number} */ b) => h[a]?.[b] ?? 0, showI = fig.choice('qv-x', () => i, (/** @type {string} */ v) => { i = v; note = ''; change(); }), showJ = fig.choice('qv-y', () => j, (/** @type {string} */ v) => { j = v; note = ''; change(); });
      fig.press('qv-b', (/** @type {string} */ v) => { const a = +i, b = +j, z = h[a][b]; note = ''; if (v === 'z') h = h.map((r) => r.map(() => 0)); else if (v === '+') { if (z > 2) note = 'the picture ends here'; else if ((a && h[a - 1][b] <= z) || (b && h[a][b - 1] <= z)) note = 'the box would not lie in a corner'; else h[a][b] = z + 1; } else if (z === 0) note = 'there is no box'; else if (at(a + 1, b) >= z || at(a, b + 1) >= z) note = 'another box leans on it'; else h[a][b] = z - 1; change(); });
      function draw() {
        showI(); showJ(); fig.clear(); frame(P, 142, 126); const s = 34, Q = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => /** @type {Pt} */ ([0.866 * s * (x - y), 8 - 0.5 * s * (x + y) + s * z]), face = (/** @type {Pt[]} */ p, /** @type {number} */ k, /** @type {string} */ c) => P.path(p, { close: 1, fill: `color-mix(in srgb, var(--${c}) ${k}%, var(--inset))`, stroke: 'var(--inset)' }); for (const a of range(0, 3)) { P.path([Q(a, 0, 0), Q(a, 3, 0)], { stroke: paint('line') }); P.path([Q(0, a, 0), Q(3, a, 0)], { stroke: paint('line') }); } const a0 = +i, b0 = +j; P.path([Q(a0, b0, 0), Q(a0 + 1, b0, 0), Q(a0 + 1, b0 + 1, 0), Q(a0, b0 + 1, 0)], { close: 1, fill: wash('yellow', 34), stroke: paint('yellow') });
        for (const t of range(0, 4)) for (const a of range(0, 2)) { const b = t - a; if (b < 0 || b > 2) continue; const c = a === a0 && b === b0 ? 'yellow' : 'blue'; for (const z of range(0, h[a][b] - 1)) { face([Q(a, b, z + 1), Q(a + 1, b, z + 1), Q(a + 1, b + 1, z + 1), Q(a, b + 1, z + 1)], 100, c); face([Q(a + 1, b, z), Q(a + 1, b + 1, z), Q(a + 1, b + 1, z + 1), Q(a + 1, b, z + 1)], 55, c); face([Q(a, b + 1, z), Q(a + 1, b + 1, z), Q(a + 1, b + 1, z + 1), Q(a, b + 1, z + 1)], 75, c); } }
        const l = lines(fig, 312); l(48, `n = ${size()}`, bold('blue')); l(72, `piles with n boxes: ${big(piles(size()))}`, BOLD); l(96, `boxes we can take: ${loose(h)}`, BOLD); if (note) l(132, note, START);
      }
      const start = () => { h = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; i = '0'; j = '0'; note = ''; };
      const goals = fig.goals({
        state: () => [...h.flat(), +i, +j, note.length],
        targets: [
          { goal: 'Make a pile of $4$ boxes that looks the same from all three directions.', setup: start, check: () => (size() !== 4 ? `there are $${size()}$ boxes.` : h[0][0] === 2 && h[0][1] === 1 && h[1][0] === 1 || 'it does not look the same from all directions.'), why: 'One box in the corner, and one box next to it in each of the three directions.' },
          { goal: 'Make a pile of $4$ boxes from which we can take only one box.', setup: start, check: () => (size() !== 4 ? `there are $${size()}$ boxes.` : loose(h) === 1 || `we can take $${loose(h)}$ boxes.`), why: 'A square plate of $2\\times2$ boxes, lying or standing. It belongs to an ideal such as $(x^2,y^2,z)$.' },
          { goal: 'Put two boxes on the place $(2,2)$ and fewer on $(1,2)$.', setup: start, impossible: true, check: () => (h[1][1] < 2 ? 'put two boxes on $(2,2)$.' : 'there are not fewer on $(1,2)$.'), why: 'The boxes are the monomials outside an ideal. If a multiple of a monomial is outside, the monomial itself is outside too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Why are the numbers fractions?
  covers: {
    height: 300, last: 250,
    desc: 'Circles that stand for curves, some of them covered several times.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let d = '1'; const A = slider(fig, 'qv-n', 1, () => change()), B = slider(fig, 'qv-m', 1, () => change()); const change = () => { goals.update(); draw(); }; const N = () => covers64(A.v, B.v, +d), showD = fig.choice('qv-d', () => d, (/** @type {string} */ v) => { d = v; change(); }), part = (/** @type {number} */ k) => (+d / k === 1 ? A.v : +d / k === 2 ? B.v : 0);
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); showD(); fig.clear(); frame(P, 142, 126); const K = range(1, +d).filter((k) => +d % k === 0); K.forEach((k, i) => { const y = 84 - 76 * i, c = k === 1 ? 'blue' : 'yellow'; for (const r of range(1, k)) ring(P, [-100, y], 10 + 5 * r, { fill: 'none', stroke: paint(c), 'stroke-width': 2 }); P.text([-58, y + 12], `degree ${+d / k}, ${k === 1 ? 'once' : `${k} times`}`, { ...SMALL, 'font-size': 14, 'text-anchor': 'start', fill: 'var(--ink)' }, 0, 5); P.text([-58, y - 12], `${part(k)} · 1/${k ** 3}`, { ...NUM, 'font-size': 15, 'text-anchor': 'start', fill: paint(c) }, 0, 5); });
        const l = lines(fig, 312); l(48, `N(${d}) = ${frac(N(), 64)}`, bold('green'));
      }
      const start = () => { d = '1'; A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [+d, A.v, B.v],
        targets: [
          { goal: 'Get $N_2=\\frac58$.', setup: start, check: () => (d !== '2' ? 'take the degree $2$.' : N() === 40 || `here $N_2=${frac(N(), 64)}$.`), why: '$n_1=5$ and $n_2=0$. There are no curves of degree $2$, only lines that are covered twice.' },
          { goal: 'Get $N_4=\\frac3{16}$.', setup: start, check: () => (d !== '4' ? 'take the degree $4$.' : N() === 12 || `here $N_4=${frac(N(), 64)}$.`), why: 'For example $n_1=4$ and $n_2=1$: $\\frac18+\\frac4{64}$.' },
          { goal: 'Take $n_1=1$ and make $N_2$ whole.', setup: start, impossible: true, check: () => (A.v !== 1 ? 'take $n_1=1$.' : d !== '2' ? 'take the degree $2$.' : `here $N_2=${frac(N(), 64)}$.`), why: '$N_2=n_2+\\frac18$. The double covers of the line always contribute $\\frac18$, and $n_2$ is whole.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do both sides give the same function?
  series: {
    height: 300, last: 250,
    desc: 'Three curves, an exact one and two approximations.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const V = slider(fig, 'qv-v', 8, () => change()), A = slider(fig, 'qv-g', 1, () => change()), B = slider(fig, 'qv-h', 1, () => change()); const change = () => { goals.update(); draw(); }; const v = () => V.v / 4, e1 = () => Math.abs(maps(v(), A.v) - exact(v())), e2 = () => Math.abs(sheaves(v(), B.v) - exact(v()));
      function draw() {
        V.show(String(v())); A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const Z = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-120 + 62 * x, -84 + 48 * y]), curve = (/** @type {(x: number) => number} */ f, /** @type {any} */ st) => P.path(range(0, 120).map((i) => 0.2 + (3.9 * i) / 120).filter((x) => f(x) < 4.2 && f(x) > -0.6).map((x) => Z(x, f(x))), { fill: 'none', ...st }); P.path([Z(0, 0), Z(4.15, 0)], { stroke: paint('mute') }); P.path([Z(0, 0), Z(0, 4.2)], { stroke: paint('mute') }); range(1, 4).forEach((x) => P.text([Z(x, 0)[0], -106], String(x), SMALL, 0, 4)); range(1, 4).forEach((y) => P.text([-131, Z(0, y)[1]], String(y), SMALL, 0, 4)); curve(exact, { stroke: paint('mute'), 'stroke-width': 7, opacity: 0.55 }); curve((x) => maps(x, A.v), { stroke: paint('blue'), 'stroke-width': 2.4 }); curve((x) => sheaves(x, B.v), { stroke: paint('yellow'), 'stroke-width': 2.4 }); P.path([Z(v(), 0), Z(v(), 4.2)], { stroke: paint('green'), 'stroke-dasharray': '4 4' });
        const l = lines(fig, 312); l(48, `exact value: ${dec(exact(v()), 4)}`, BOLD); l(84, `blue: ${dec(maps(v(), A.v), 4)}`, bold('blue')); l(108, `yellow: ${dec(sheaves(v(), B.v), 4)}`, bold('yellow'));
      }
      const start = () => { V.v = 8; A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [V.v, A.v, B.v],
        targets: [
          { goal: 'Take $v=\\frac12$, and let the blue sum be nearer than $0.01$ to the exact value.', setup: start, check: () => (V.v !== 2 ? 'take $v=\\frac12$.' : e1() < 0.01 || `the distance is $${dec(e1(), 3)}$.`), why: 'Two terms are enough: $4-\\frac1{12}$. For small $v$ the maps give the answer quickly, but the yellow sum needs many terms.' },
          { goal: 'Take $v=3$, and let the yellow sum be nearer than $0.001$ to the exact value.', setup: start, check: () => (V.v !== 12 ? 'take $v=3$.' : e2() < 0.001 || `the distance is $${dec(e2(), 4)}$.`), why: 'Two terms are enough, because $e^{-3}$ is already small. For large $v$ the ideals are better.' },
          { goal: 'Make the yellow sum larger than the exact value.', setup: start, impossible: true, check: () => ('it is smaller.'), why: 'All terms $n\\,e^{-nv}$ are positive, and their infinite sum is the exact value. So each finite sum is smaller.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does one leg contribute?
  hooks: {
    height: 300, last: 250,
    desc: 'A staircase of boxes with a number in each.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let h = [0, 0, 0, 0, 0], note = ''; const size = () => h.reduce((s, x) => s + x, 0); const change = () => { goals.update(); draw(); }; fig.press('qv-k', (/** @type {string} */ v) => { note = ''; if (v === 'z') h = [0, 0, 0, 0, 0]; else { const i = +v; if (h[i] > 3) note = 'the picture ends here'; else if (i && h[i - 1] <= h[i]) note = 'there is a gap to the left'; else h = h.map((x, k) => (k === i ? x + 1 : x)); } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); let k = 0; const H = hooks(h); for (const i of range(0, 4)) for (const j of range(0, 3)) { const x = -116 + 46 * i, y = -96 + 46 * j, on = h[i] > j; P.path(corners(x + 1.5, y + 1.5, 43, 43), { close: 1, fill: on ? wash('yellow', 34) : 'none', stroke: paint(on ? 'yellow' : 'line') }); } h.forEach((c, i) => range(0, c - 1).forEach((j) => { P.text([-93 + 46 * i, -73 + 46 * j], String(H[k]), { ...NUM, 'font-size': 18 }, 0, 6); k += 1; }));
        const l = lines(fig, 312), S = [...H].sort((a, b) => a - b), row = (/** @type {number[]} */ a) => a.map((x) => `(1−q${x > 1 ? sup(x) : ''})`).join(''); l(48, `boxes: ${size()}`, BOLD); if (S.length) { l(84, 'divide by', START); [0, 4, 8, 12, 16].forEach((a, i) => { if (S.length > a) l(106 + 22 * i, row(S.slice(a, a + 4)), bold('yellow')); }); } if (note) l(66, note, START);
      }
      const start = () => { h = [0, 0, 0, 0, 0]; note = ''; };
      const goals = fig.goals({
        state: () => [...h, note.length],
        targets: [
          { goal: 'Get the product $(1-q)^2(1-q^3)$.', setup: start, check: () => ([...hooks(h)].sort().join() === '1,1,3' || 'this is another product.'), why: 'Three boxes that form a corner. The hook of the corner box contains all three.' },
          { goal: 'Use four boxes with the hook lengths $1,2,2,3$.', setup: start, check: () => ([...hooks(h)].sort().join() === '1,2,2,3' || 'these are other hook lengths.'), why: 'The square of $2\\times2$ boxes.' },
          { goal: 'Use at least one box, but none with the hook length $1$.', setup: start, impossible: true, check: () => (size() === 0 ? 'use at least one box.' : 'there is a box with the hook length $1$.'), why: 'Take the last box of the last column. Nothing lies above it or to the right of it, so its hook is the box alone.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does a bound state exist?
  walls: {
    height: 300, last: 250,
    desc: 'Arrows in the upper half-plane.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let m = '0'; const A = slider(fig, 'qv-s', 9, () => change()), B = slider(fig, 'qv-t', 9, () => change()); const change = () => { goals.update(); draw(); }; const wall = () => A.v === B.v, bound = () => A.v > B.v, S = () => stable(+m, bound()), showM = fig.choice('qv-q', () => m, (/** @type {string} */ v) => { m = v; change(); }), count = () => (wall() ? 0 : m === '2' && bound() ? Infinity : S().length);
      function draw() {
        A.show(`${10 * A.v}°`); B.show(`${10 * B.v}°`); showM(); fig.clear(); frame(P, 142, 126); P.path([[-138, -84], [138, -84]], { stroke: paint('mute') }); const u = m === '2' && bound() ? 26 : 62, z = (/** @type {number} */ k) => [u * Math.cos((Math.PI * k) / 18), u * Math.sin((Math.PI * k) / 18)], [p, q] = [z(A.v), z(B.v)], O = /** @type {Pt} */ ([0, -84]); S().slice(2).reverse().forEach(([a, b]) => go(P, O, [a * p[0] + b * q[0], -84 + a * p[1] + b * q[1]], 0, a === 1 && b === 1 ? 'green' : 'violet', 2.4)); go(P, O, [p[0], -84 + p[1]], 0, 'blue', 3.4); go(P, O, [q[0], -84 + q[1]], 0, 'yellow', 3.4);
        const l = lines(fig, 312); if (wall()) { l(48, 'both directions are equal:', bold('pink')); l(72, 'we are on the wall', bold('pink')); } else { l(48, `stable: ${count() === Infinity ? 'infinitely many' : count()}`, bold('green')); l(84, bound() ? 'blue is to the left of yellow' : 'blue is to the right of yellow', START); }
      }
      const start = () => { m = '0'; A.v = 9; B.v = 9; };
      const goals = fig.goals({
        state: () => [+m, A.v, B.v],
        targets: [
          { goal: 'Make exactly three stable objects.', setup: start, check: () => (wall() ? 'leave the wall.' : count() === 3 || (count() === Infinity ? 'there are infinitely many.' : 'there are two.')), why: '$m=1$, and blue to the left of yellow. The bound state has the sum of both arrows.' },
          { goal: 'Take $m=2$ and make exactly two stable objects.', setup: start, check: () => (m !== '2' ? 'take $m=2$.' : wall() ? 'leave the wall.' : count() === 2 || 'there are infinitely many.'), why: 'Blue must be to the right of yellow. Then every bound state contains a part that pulls it apart.' },
          { goal: 'Take $m=1$ and make four stable objects.', setup: start, impossible: true, check: () => (m !== '1' ? 'take $m=1$.' : wall() ? 'leave the wall.' : `there are $${count()}$.`), why: 'For $m=1$ there is only one way to join blue and yellow. Larger sums fall apart into these three.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
