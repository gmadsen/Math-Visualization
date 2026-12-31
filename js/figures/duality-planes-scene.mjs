// ABOUTME: The figures of the page on cohomology and duality: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/duality-planes.mjs for the live figures.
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
const mod = (/** @type {number} */ x, m = 1) => ((x % m) + m) % m;
/** A loop on the torus that goes p times to the right and q times up, with a wave of the size w. Whole numbers are not taken away. @param {number} p @param {number} q @param {number} w @returns {Pt[]} */
export const loop = (p, q, w) => span(0, 1, 720).map((t) => [0.7 + p * t + 0.15 * w * Math.sin(4 * PI * t), 0.2 + q * t + 0.1 * w * (1 - Math.cos(2 * PI * t)) + 0.05 * w * Math.sin(2 * PI * t)]);
/** Where a path crosses the lines x = ½ + n (k = 0) or y = ½ + n (k = 1), with the sign of the direction. @param {Pt[]} z @param {number} k @returns {{ z: Pt, s: number }[]} */
export function crossings(z, k) { const out = []; for (let i = 1; i < z.length; i++) { const a = z[i - 1][k] - 0.5, b = z[i][k] - 0.5, m = Math.floor(a), n = Math.floor(b); if (m === n) continue; const t = (Math.max(m, n) - a) / (b - a); out.push({ z: /** @type {Pt} */ ([z[i - 1][0] + t * (z[i][0] - z[i - 1][0]), z[i - 1][1] + t * (z[i][1] - z[i - 1][1])]), s: n > m ? 1 : -1 }); } return out; }
/** A path cut into pieces that lie in the square 0 ≤ x, y ≤ 1. @param {Pt[]} z @returns {Pt[][]} */
export function wrap(z) {
  const out = /** @type {Pt[][]} */ ([]); let run = /** @type {Pt[]} */ ([]), base = [0, 0];
  for (let i = 0; i < z.length - 1; i++) { const a = z[i], b = z[i + 1], T = [0, 1]; for (const k of [0, 1]) for (let n = Math.ceil(Math.min(a[k], b[k])); n <= Math.max(a[k], b[k]); n++) { const t = (n - a[k]) / (b[k] - a[k]); if (t > 1e-9 && t < 1 - 1e-9) T.push(t); } T.sort((x, y) => x - y);
    for (let j = 1; j < T.length; j++) { const at = (/** @type {number} */ t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], m = at((T[j - 1] + T[j]) / 2).map(Math.floor), u = at(T[j - 1]), v = at(T[j]); if (!run.length || m[0] !== base[0] || m[1] !== base[1]) { if (run.length > 1) out.push(run); base = m; run = [[u[0] - m[0], u[1] - m[1]]]; } run.push([v[0] - m[0], v[1] - m[1]]); } }
  if (run.length > 1) out.push(run); return out;
}
/** Three surfaces from a square with a diagonal: the sums round the lower and the upper triangle, for the numbers a, b, c on the edges. @type {Record<string, { name: string, up: (e: number[]) => number, says: string }>} */
export const GLUE = { T: { name: 'torus', up: ([a, b, c]) => a + b - c, says: 'a + b − c' }, K: { name: 'Klein bottle', up: ([a, b, c]) => a + c - b, says: 'a + c − b' }, P: { name: 'projective plane', up: ([a, b, c]) => a + b + c, says: 'a + b + c' } };
/** Is the function on the edges closed, and is it a difference of a function on the corners? @param {string} k @param {number[]} e @param {boolean} two  modulo 2 */
export function closed(k, e, two) { const zero = (/** @type {number} */ x) => (two ? mod(x, 2) === 0 : x === 0), low = e[0] + e[1] - e[2], up = GLUE[k].up(e); return { low, up, closed: zero(low) && zero(up), exact: k === 'P' ? zero(e[2]) && zero(e[0] + e[1]) : e.every(zero) }; }
/** The intersection number of two loops on the torus. @param {Pt} v @param {Pt} w */
export const dot = (v, w) => v[0] * w[1] - v[1] * w[0] + 0;
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
/** A loop (p, q) as straight parallel curves: the primitive direction and the numbers c with p′y − q′x = c. @param {Pt} v @param {number} shift */
export const parallel = (v, shift) => { const g = gcd(...v), d = /** @type {Pt} */ ([v[0] / g, v[1] / g]); return { d, c: Array.from({ length: g }, (_, j) => (j + shift) / g) }; };
/** The common points of two such families in the unit square. @param {ReturnType<typeof parallel>} A @param {ReturnType<typeof parallel>} B @returns {Pt[]} */
export function meet(A, B) {
  const D = dot(A.d, B.d), out = /** @type {Pt[]} */ ([]); if (!D) return out;
  for (const c of A.c) for (const e of B.c) { const had = /** @type {Pt[]} */ ([]); for (let m = -5; m <= 5; m++) for (let n = -5; n <= 5; n++) { const w = /** @type {Pt} */ ([0, 1].map((k) => mod((A.d[k] * (e + n) - B.d[k] * (c + m)) / -D))); if (!had.some((h) => Math.hypot(mod(h[0] - w[0] + 0.5) - 0.5, mod(h[1] - w[1] + 0.5) - 0.5) < 1e-6)) had.push(w); } out.push(...had); }
  return out;
}
/** Four spaces with their Betti numbers. @type {Record<string, { name: string, b: number[] }>} */
export const SPACES = { S1: { name: 'S¹', b: [1, 1] }, S2: { name: 'S²', b: [1, 0, 1] }, T2: { name: 'T²', b: [1, 2, 1] }, C2: { name: 'ℂP²', b: [1, 0, 1, 0, 1] } };
/** The Betti numbers of a product. @param {number[]} x @param {number[]} y */
export const times = (x, y) => { const out = Array(x.length + y.length - 1).fill(0); x.forEach((a, i) => y.forEach((b, j) => { out[i + j] += a * b; })); return out; };
/** Marked edges of a 3 × 3 torus: h(i, j) goes from (i, j) to the right, v(i, j) goes up. The number of marked edges of each square. @param {Set<string>} E */
export const odd = (E) => { const n = (/** @type {string} */ s) => (E.has(s) ? 1 : 0), out = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((n(`h${i}${j}`) + n(`h${i}${(j + 1) % 3}`) + n(`v${i}${j}`) + n(`v${(i + 1) % 3}${j}`)) % 2) out.push([i, j]); return out; };
/** The value of a closed function on the loop to the right and on the loop upwards, modulo 2. @param {Set<string>} E */
export const values = (E) => [[0, 1, 2].filter((i) => E.has(`h${i}0`)).length % 2, [0, 1, 2].filter((j) => E.has(`v0${j}`)).length % 2];
/** The integral of the form ρ(x)dx from 0 to x, up to a constant: a staircase with a step of the width 2d at each integer. @param {number} x @param {number} d */
export function stairs(x, d) { const n = Math.round(x), u = (x - n) / d; return n + (u <= -1 ? -0.5 : u >= 1 ? 0.5 : u / 2 + Math.sin(PI * u) / (2 * PI)); }
/** The groups on the page r of the spectral sequence for a circle bundle with the number n: 0, 1 for ℤ, or m for ℤ/m, for the columns 0, 2, … and the rows 0, 1. @param {number} top  the dimension of the base, 2 or 4 @param {number} n @param {number} r */
export function page(top, n, r) { const cols = span(0, top, top / 2), m = Math.abs(n), Z = 'ℤ', quot = m === 0 ? Z : m === 1 ? '0' : `ℤ/${m}`; return cols.map((p) => [r === 2 || p === 0 ? Z : quot, r === 2 || p === top || !n ? Z : '0']); }
/** The cohomology groups of the total space. @param {number} top @param {number} n */
export const total = (top, n) => { const E = page(top, n, 3); return Array.from({ length: top + 2 }, (_, k) => (k % 2 ? E[(k - 1) / 2][1] : k <= top ? E[k / 2][0] : '0')); };
/** The heights of the pushed copy at five places, and how often it meets the line. @param {number[]} h */
export const changes = (h) => h.slice(1).filter((x, i) => Math.sign(x) !== Math.sign(h[i])).length;

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** The unit square of a torus in a plane of pixels: opposite sides are glued. @param {any} P @param {number} s  the half side */
function torus(P, s) { const at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([(2 * z[0] - 1) * s, (2 * z[1] - 1) * s]); P.path(corners(-s, -s, 2 * s, 2 * s), { close: 1, fill: 'var(--inset)', stroke: paint('mute'), 'stroke-width': 1.5 }); return { at, path: (/** @type {Pt[]} */ z, /** @type {any} */ style) => { for (const run of wrap(z)) P.path(run.map(at), style); } }; }

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // How often does a loop cross two cuts?
  cuts: {
    height: 300, last: 250,
    desc: 'A square whose opposite sides are glued, so it is a torus. A blue vertical and a green horizontal circle are the two cuts. A yellow loop crosses them; pink points count +1, violet points count −1.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), Sp = slider(fig, 'du-p', 1, () => change()), Sq = slider(fig, 'du-q', 1, () => change()), Sw = slider(fig, 'du-w', 1, () => change()), change = () => { goals.update(); draw(); }, z = () => loop(Sp.v, Sq.v, Sw.v), sum = (/** @type {{ s: number }[]} */ X) => X.reduce((s, x) => s + x.s, 0) + 0;
      function draw() {
        Sp.show(num(Sp.v)); Sq.show(num(Sq.v)); Sw.show(num(Sw.v)); fig.clear(); const T = torus(P, 112), Z = z(), X = crossings(Z, 0), Y = crossings(Z, 1); P.path([T.at([0.5, 0]), T.at([0.5, 1])], { stroke: paint('blue'), 'stroke-width': 2.5 }); P.path([T.at([0, 0.5]), T.at([1, 0.5])], { stroke: paint('green'), 'stroke-width': 2.5 }); T.path(Z, { stroke: paint('yellow'), 'stroke-width': 2 }); if (!Sp.v && !Sq.v && !Sw.v) P.dot(T.at(Z[0]), 5, paint('yellow')); for (const c of [...X, ...Y]) P.dot(T.at([mod(c.z[0]), mod(c.z[1])]), 4.5, paint(c.s > 0 ? 'pink' : 'violet'), WHITE);
        const l = lines(fig, 300), count = (/** @type {{ s: number }[]} */ C, /** @type {string} */ up, /** @type {string} */ down) => { const a = C.filter((c) => c.s > 0).length; return `${a} ${up}, ${C.length - a} ${down}`; }; l(48, 'crossings of the blue cut:', bold('blue')); l(72, count(X, 'to the right', 'to the left')); l(96, `signed number: ${neg(sum(X))}`, BOLD); l(144, 'crossings of the green cut:', bold('green')); l(168, count(Y, 'upwards', 'downwards')); l(192, `signed number: ${neg(sum(Y))}`, BOLD); l(240, 'pink: +1, violet: −1');
      }
      const start = () => { Sp.v = 1; Sq.v = 1; Sw.v = 1; }, now = () => { const Z = z(); return [sum(crossings(Z, 0)), sum(crossings(Z, 1))]; };
      const goals = fig.goals({
        state: () => [Sp.v, Sq.v, Sw.v],
        targets: [
          { goal: 'Make the signed number $2$ for the blue cut and $-1$ for the green cut.', setup: start, check: () => { const [a, b] = now(); return (a === 2 && b === -1) || `the numbers are $${a}$ and $${b}$.`; }, hint: 'The signed numbers are $p$ and $q$.', why: 'The loop goes twice to the right and once down. The wave can add crossings, but always one of each sign.' },
          { goal: 'Cross the blue cut at least twice, with the signed number $0$.', setup: start, check: () => { const X = crossings(z(), 0); return sum(X) !== 0 ? `the signed number is $${sum(X)}$.` : X.length >= 2 || 'the loop does not cross the blue cut.'; }, hint: 'Do not go around the torus to the right. Use the wave.', why: 'The loop goes to the other side of the cut and comes back, twice. We can pull it off the cut, and then the crossings disappear in pairs.' },
          { goal: 'Take $p=1$. Make the signed number of the blue cut different from $1$.', setup: start, impossible: true, check: () => (Sp.v !== 1 ? 'take $p=1$.' : 'the signed number is $1$.'), why: 'Cut the torus open at the blue circle. A loop that starts at the left side and ends at the right side makes one more step to the right than to the left, whatever else it does.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function on the edges of three surfaces.
  numbers: {
    height: 300, last: 262,
    desc: 'A square with a diagonal. Its sides are glued in pairs, as the arrows show. Each edge carries a number. A triangle is green if the numbers fit together, and pink if not.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), S = ['a', 'b', 'c'].map((s, i) => slider(fig, `du-e${s}`, [1, 1, 1][i], () => change())); let k = 'T', two = false; const change = () => { goals.update(); draw(); }, showK = fig.choice('du-s', () => k, (/** @type {string} */ v) => { k = v; change(); }), showR = fig.choice('du-r', () => (two ? '2' : 'Z'), (/** @type {string} */ v) => { two = v === '2'; change(); }), e = () => S.map((s) => s.v), C = () => closed(k, e(), two), val = (/** @type {number} */ x) => (two ? mod(x, 2) : x);
      function draw() {
        showK(); showR(); S.forEach((s) => s.show(num(val(s.v)))); fig.clear(); frame(P, 126, 126); const s = 84, c = C(), zero = (/** @type {number} */ x) => val(x) === 0; P.path([[-s, -s], [s, -s], [s, s]], { close: 1, fill: wash(zero(c.low) ? 'green' : 'pink', 18), stroke: 'none' }); P.path([[-s, -s], [-s, s], [s, s]], { close: 1, fill: wash(zero(c.up) ? 'green' : 'pink', 18), stroke: 'none' });
        const side = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {string} */ h) => { P.path([a, b], { stroke: paint(h), 'stroke-width': 2.5 }); arrow(P, a, [0.58 * (b[0] - a[0]), 0.58 * (b[1] - a[1])], paint(h)); }, [x, y, d] = e().map(val); side([-s, -s], [s, -s], 'blue'); if (k === 'T') side([-s, s], [s, s], 'blue'); else side([s, s], [-s, s], 'blue'); side([s, -s], [s, s], 'yellow'); if (k === 'P') side([-s, s], [-s, -s], 'yellow'); else side([-s, -s], [-s, s], 'yellow'); side([-s, -s], [s, s], 'violet');
        for (const [z, v, h] of /** @type {[Pt, number, string][]} */ ([[[0, -s - 20], x, 'blue'], [[0, s + 20], x, 'blue'], [[s + 20, 0], y, 'yellow'], [[-s - 20, 0], y, 'yellow'], [[-16, 18], d, 'violet']])) P.text(z, neg(v), { ...NUM, ...mid(h) }, 0, 5); for (const z of corners(-s, -s, 2 * s, 2 * s)) P.dot(z, 4, paint('ink'));
        const l = lines(fig, 300), m = two ? ' (mod 2)' : ''; l(48, `the ${GLUE[k].name}`, BOLD); l(84, 'lower triangle:'); l(108, `a + b − c = ${neg(val(c.low))}${m}`, { ...START, ...mid(zero(c.low) ? 'green' : 'pink') }); l(144, 'upper triangle:'); l(168, `${GLUE[k].says} = ${neg(val(c.up))}${m}`, { ...START, ...mid(zero(c.up) ? 'green' : 'pink') }); l(216, c.closed ? 'closed' : 'not closed', bold(c.closed ? 'green' : 'pink')); if (c.closed) l(240, c.exact ? 'its class is 0' : 'its class is not 0');
      }
      const start = (/** @type {string} */ v) => () => { k = v; two = false; S.forEach((s) => { s.v = 1; }); }, need = (/** @type {string} */ v) => (k === v ? '' : `take the ${GLUE[v].name}.`);
      const goals = fig.goals({
        state: () => [k, two, ...e()],
        targets: [
          { goal: 'On the torus, find a closed function with $a=2$ and $b=-1$. Use integers.', setup: start('T'), check: () => need('T') || (two ? 'use integers.' : S[0].v !== 2 || S[1].v !== -1 ? 'the numbers $a$ and $b$ are different ones.' : C().closed || 'the triangles are not green.'), hint: 'The number on the diagonal must be the sum of the other two.', why: 'Both triangles give the same condition $c=a+b$. So we may choose $a$ and $b$ freely, and $H^1$ of the torus is $\\mathbb Z^2$. The numbers $a$ and $b$ are the values on the two circles.' },
          { goal: 'On the Klein bottle, find a closed function with $a\\ne0$. You may change the kind of numbers.', setup: start('K'), check: () => need('K') || (val(S[0].v) === 0 ? 'here $a=0$.' : C().closed || 'a triangle is not green.'), hint: 'Add the two conditions $c=a+b$ and $b=a+c$.', why: 'The conditions together say $2a=0$. For integers this means $a=0$. Modulo $2$ it is always true. So the cohomology depends on the numbers that we use.' },
          { goal: 'On the projective plane, find a closed function of integers whose class is not $0$.', setup: start('P'), impossible: true, check: () => need('P') || (two ? 'use integers.' : !C().closed ? 'a triangle is not green.' : 'its class is $0$.'), why: 'The conditions are $a+b=c$ and $a+b=-c$, so $c=0$ and $b=-a$. The projective plane has two different corners here. If the function $f$ has the value $a$ at one corner and $0$ at the other one, then our function is its difference. Modulo $2$ there is a closed function whose class is not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two loops and their intersection number.
  pair: {
    height: 300, last: 262,
    desc: 'On the left two loops on a torus as families of parallel lines, with their common points. On the right the two integer vectors that say how the loops go around; their ends can be dragged.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), Q = fig.plane(400, 90, 1, 78, 78, true), u = 31; let v = /** @type {Pt} */ ([1, 0]), w = /** @type {Pt} */ ([1, 1]), o = 1; const change = () => { goals.update(); draw(); }, show = fig.choice('du-o', () => String(o), (/** @type {string} */ x) => { o = Number(x); change(); }), n = () => o * dot(v, w) + 0;
      function draw() {
        show(); fig.clear(); const T = torus(P, 112), A = parallel(v, 0.3), B = parallel(w, 0.62); for (const [F, h] of /** @type {[ReturnType<typeof parallel>, string][]} */ ([[A, 'yellow'], [B, 'blue']])) for (const c of F.c) { const [p, q] = F.d, m = c / (p * p + q * q), a = /** @type {Pt} */ ([-q * m, p * m]); T.path([a, [a[0] + p, a[1] + q]], { stroke: paint(h), 'stroke-width': 2 }); } const X = meet(A, B); for (const z of X) P.dot(T.at(z), 5, paint(n() > 0 ? 'pink' : 'violet'), WHITE);
        frame(Q, 78, 78); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) Q.dot([i * u, j * u], 1.6, paint('mute')); for (const [k, z, h, name] of /** @type {[string, Pt, string, string][]} */ ([['v', v, 'yellow', 'v'], ['w', w, 'blue', 'w']])) { const e = /** @type {Pt} */ ([z[0] * u, z[1] * u]); arrow(Q, [0, 0], e, paint(h)); Q.drag(k, `the end of ${name}`, e, { step: u, r: 7, color: paint(h), ok: (/** @type {Pt} */ x) => Math.abs(x[0]) <= 2 * u && Math.abs(x[1]) <= 2 * u && (x[0] !== 0 || x[1] !== 0), say: (/** @type {Pt} */ x) => `${name} = (${Math.round(x[0] / u)}, ${Math.round(x[1] / u)})` }, (/** @type {Pt} */ x) => { const y = /** @type {Pt} */ ([Math.round(x[0] / u) + 0, Math.round(x[1] / u) + 0]); if (k === 'v') v = y; else w = y; change(); }); }
        const l = lines(fig, 312), s = (/** @type {Pt} */ z) => `(${neg(z[0])}, ${neg(z[1])})`; l(190, `yellow: v = ${s(v)}`, bold('yellow')); l(214, `blue: w = ${s(w)}`, bold('blue')); l(238, !X.length ? 'no common point' : `${X.length} common point${X.length > 1 ? 's' : ''}, ${X.length > 1 ? 'each ' : ''}${n() > 0 ? '+1' : '−1'}`); l(262, `v · w = ${neg(n())},   w · v = ${neg(-n() + 0)}`, BOLD);
      }
      const start = () => { v = [1, 0]; w = [1, 1]; o = 1; };
      const goals = fig.goals({
        state: () => [...v, ...w, o],
        targets: [
          { goal: 'Make $v\\cdot w=3$. Use the first orientation.', setup: start, check: () => (o < 0 ? 'use the first orientation.' : n() === 3 || `the number is $${n()}$.`), hint: 'The number is $ps-qr$ for $v=(p,q)$ and $w=(r,s)$. For example $2\\cdot1-1\\cdot(-1)=3$.', why: 'The two loops have three common points, and all of them have the same sign. No deformation of the loops can remove them.' },
          { goal: 'Reverse the orientation of the torus. Then make $v\\cdot w=1$ again.', setup: start, check: () => (o > 0 ? 'the orientation is not reversed.' : n() === 1 || `the number is $${n()}$.`), hint: 'The new orientation changes each sign. What happens if we exchange $v$ and $w$?', why: 'The new orientation changes the sign of every number $v\\cdot w$. Exchanging $v$ and $w$ changes it back, since $w\\cdot v=-v\\cdot w$.' },
          { goal: 'Take $v=(2,0)$. Find a $w$ with $v\\cdot w=1$.', setup: start, impossible: true, check: () => (v[0] !== 2 || v[1] !== 0 ? 'take $v=(2,0)$.' : `the number is $${n()}$.`), why: 'For $w=(r,s)$ the number is $2s$, so it is even. The class $(2,0)$ is twice another class. For a $v$ that is not a multiple of another class there is always such a $w$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Betti numbers of a product.
  product: {
    height: 300, last: 250,
    desc: 'A table. The columns belong to the Betti numbers of X, the rows to those of Y, and each cell contains the product of the two numbers. The cells on one diagonal are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'du-n', 1, () => change()); let x = 'S1', y = 'S1'; const change = () => { goals.update(); draw(); }, showX = fig.choice('du-x', () => x, (/** @type {string} */ v) => { x = v; change(); }), showY = fig.choice('du-y', () => y, (/** @type {string} */ v) => { y = v; change(); }), X = () => SPACES[x], Y = () => SPACES[y], b = () => times(X().b, Y().b), chi = () => b().reduce((s, v, i) => s + (i % 2 ? -v : v), 0);
      function draw() {
        showX(); showY(); S.show(num(S.v)); fig.clear(); frame(P, 142, 126); const m = X().b.length, n = Y().b.length, w = m > 3 ? 44 : 58, h = n > 3 ? 38 : 52, l0 = -(m * w) / 2 + 14, b0 = -(n * h) / 2 + 10, N = S.v;
        X().b.forEach((a, i) => { P.text([l0 + (i + 0.5) * w, b0 - 16], String(a), { ...NUM, ...mid('blue') }, 0, 5); Y().b.forEach((c, j) => { const on = i + j === N; P.path(corners(l0 + i * w, b0 + j * h, w, h), { close: 1, fill: on ? paint('yellow') : 'var(--panel)', stroke: paint('line') }); P.text([l0 + (i + 0.5) * w, b0 + (j + 0.5) * h], String(a * c), { ...NUM, fill: on ? 'var(--on-accent)' : paint('ink') }, 0, 5); }); }); Y().b.forEach((c, j) => P.text([l0 - 18, b0 + (j + 0.5) * h], String(c), { ...NUM, ...mid('green') }, 0, 5));
        const l = lines(fig, 312), T = X().b.map((a, i) => (Y().b[N - i] === undefined ? '' : `${a}·${Y().b[N - i]}`)).filter(Boolean); l(48, `blue: Betti numbers of ${X().name}`, bold('blue')); l(72, `green: Betti numbers of ${Y().name}`, bold('green')); l(108, `Betti numbers of ${X().name} × ${Y().name}:`); l(132, b().join(', '), BOLD); l(168, `b_{${N}} = ${T.length ? `${T.join(' + ')} = ${b()[N]}` : '0'}`, { ...BOLD, ...mid('yellow') }); l(204, `sum of all: ${b().reduce((s, v) => s + v, 0)}`); l(228, `with alternating signs: ${neg(chi())}`);
      }
      const start = () => { x = 'S1'; y = 'S1'; S.v = 1; };
      const goals = fig.goals({
        state: () => [x, y],
        targets: [
          { goal: 'Find a product with $b_1=0$ and $b_2=2$.', setup: start, check: () => { const B = b(); return (B[1] === 0 && B[2] === 2) || `here $b_1=${B[1]}$ and $b_2=${B[2]}$.`; }, hint: 'Take two spaces without a one-dimensional class.', why: 'For example $S^2\\times S^2$ has the Betti numbers $1,0,2,0,1$. The two classes in degree $2$ come from the two factors.' },
          { goal: 'Find a product with $b_1=3$ and $b_3=1$.', setup: start, check: () => { const B = b(); return (B[1] === 3 && B[3] === 1) || `here $b_1=${B[1]}$ and $b_3=${B[3] ?? 0}$.`; }, hint: 'It has the dimension $3$, and each of its three circles gives one class in degree $1$.', why: 'This is $T^2\\times S^1$, the torus of dimension $3$. Its Betti numbers $1,3,3,1$ are binomial coefficients.' },
          { goal: 'Find a product with the factor $S^1$ for which the sum with alternating signs is not $0$.', setup: start, impossible: true, check: () => (x !== 'S1' && y !== 'S1' ? 'one factor must be $S^1$.' : 'the sum is $0$.'), why: 'The sum with alternating signs is the Euler characteristic. If we put $t=-1$ into the product of the polynomials $\\sum b_kt^k$, we see that it is multiplicative: $\\chi(X\\times Y)=\\chi(X)\\chi(Y)$. And $\\chi(S^1)=1-1=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Marked edges and the dual path.
  dual: {
    height: 300, last: 250,
    desc: 'A torus made of nine squares. Edges can be marked with a tap. Across each marked edge a green piece of a path joins the centres of the two squares. Squares with an odd number of marked edges are pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), s = 108, a = 72; let E = new Set(['v00', 'v10']); const change = () => { goals.update(); draw(); }, at = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ ([i * a - s, j * a - s]), toggle = (/** @type {string} */ k) => () => { E = new Set(E); if (!E.delete(k)) E.add(k); change(); }, row = ['first', 'second', 'third'];
      function draw() {
        fig.clear(); frame(P, 126, 126); for (const [i, j] of odd(E)) P.path(corners(...at(i, j), a, a), { close: 1, fill: wash('pink', 24), stroke: 'none' }); for (let i = 0; i <= 3; i++) { P.path([at(i, 0), at(i, 3)], { stroke: paint('line'), 'stroke-width': 1.5 }); P.path([at(0, i), at(3, i)], { stroke: paint('line'), 'stroke-width': 1.5 }); }
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (const d of ['h', 'v']) { const k = `${d}${i}${j}`, on = E.has(k), h = d === 'h', twice = h ? j === 0 : i === 0; for (const [x, y, t] of /** @type {[number, number, string][]} */ ([[i, j, ''], ...(twice ? [[h ? i : 3, h ? 3 : j, 'x']] : [])])) { const p = at(x, y), q = h ? at(x + 1, y) : at(x, y + 1); if (on) P.path([p, q], { stroke: paint('yellow'), 'stroke-width': 4 }); P.tap(k + t, `${h ? 'horizontal' : 'vertical'} edge, column ${x + 1}, row ${y + 1}${twice ? ', glued to the opposite side' : ''}`, on, h ? corners(p[0] + 14, p[1] - 11, a - 28, 22) : corners(p[0] - 11, p[1] + 14, 22, a - 28), toggle(k)); }
          if (on) { const c = /** @type {Pt} */ (h ? [(i + 0.5) * a - s, j * a - s] : [i * a - s, (j + 0.5) * a - s]), step = /** @type {Pt} */ (h ? [0, a / 2] : [a / 2, 0]), go = (/** @type {Pt} */ z, /** @type {number} */ g) => P.path([z, [z[0] + g * step[0], z[1] + g * step[1]]], { stroke: paint('green'), 'stroke-width': 3 }); go(c, 1); go(twice ? (h ? [c[0], s] : [s, c[1]]) : c, -1); } }
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) P.dot([(i + 0.5) * a - s, (j + 0.5) * a - s], 3.5, paint('green')); for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) P.dot(at(i, j), 3, paint('mute'));
        const l = lines(fig, 300), n = odd(E).length, V = values(E); l(48, `marked edges: ${E.size}`, bold('yellow')); l(72, `pink squares: ${n}`, bold('pink')); l(108, n ? 'not closed: the green path' : E.size ? 'closed: the green path' : 'no edge is marked', n || !E.size ? START : { ...START, ...mid('green') }); if (E.size) l(132, n ? 'has ends in the pink squares' : 'has no ends', n ? START : { ...START, ...mid('green') }); if (!n) { l(168, 'marked edges, modulo 2:'); l(192, `on a circle to the right: ${V[0]}`); l(216, `on a circle upwards: ${V[1]}`); } l(240, 'tap an edge to mark it');
      }
      const start = () => { E = new Set(['v00', 'v10']); }, open = () => (odd(E).length ? 'there are pink squares.' : !E.size ? 'no edge is marked.' : '');
      const goals = fig.goals({
        state: () => [...E].sort(),
        targets: [
          { goal: 'Mark edges so that the green path has no ends and goes around the torus.', setup: start, check: () => open() || values(E).some(Boolean) || 'the green path does not go around the torus.', hint: 'The green path now goes through three squares of a row. Close it over the side.', why: 'Three marked edges make a green circle. A circle that crosses it once contains an odd number of marked edges. So the class of our function is not $0$.' },
          { goal: 'Mark edges so that the green path has no ends, but does not go around the torus.', setup: start, check: () => open() || values(E).every((v) => !v) || 'the green path goes around the torus.', hint: 'Mark all edges that meet in one corner.', why: 'The green path is the boundary of the region around some corners. If $f$ is $1$ at these corners and $0$ at the others, then exactly the marked edges have two different values of $f$ at their ends. So our function is the difference of $f$.' },
          { goal: 'Mark edges so that exactly one square is pink.', setup: start, impossible: true, check: () => { const n = odd(E).length; return n ? `there are $${n}$ pink squares.` : 'there is no pink square.'; }, why: 'Each edge belongs to two squares. So the sum over all squares is even, and the number of pink squares is even too. A path with only one end does not exist either.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A form that counts crossings.
  strip: {
    height: 300, last: 262,
    desc: 'On the left the plane, which covers the torus, with a vertical strip at each integer and a path from A to B. On the right the function that adds up the form from left to right: a staircase.',
    draw(fig) {
      const U = 66, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H), Q = fig.plane(430, 90, 1, 118, 76, true), S = slider(fig, 'du-d', 3, () => change()); let a = /** @type {Pt} */ ([-0.5, -0.5]), b = /** @type {Pt} */ ([0.25, 0.5]); const change = () => { goals.update(); draw(); }, d = () => S.v / 10, I = () => stairs(b[0], d()) - stairs(a[0], d()), whole = (/** @type {number} */ x) => Math.abs(x - Math.round(x)) < 1e-9, shut = () => whole(b[0] - a[0]) && whole(b[1] - a[1]), txt = (/** @type {number} */ x) => neg(+x.toFixed(2) + 0);
      function draw() {
        S.show(String(d())); fig.clear(); frame(P, W, H); for (let n = -2; n <= 2; n++) { const l = Math.max(-W, n - d()), r = Math.min(W, n + d()); P.cell(l, -H, r - l, 2 * H, wash('blue', 30)); P.path([[n, -H], [n, H]], { stroke: paint('blue'), 'stroke-width': 1.2 }); } for (const y of [-1, 0, 1]) P.path([[-W, y], [W, y]], { stroke: paint('line') }); if (a[0] !== b[0] || a[1] !== b[1]) arrow(P, a, [b[0] - a[0], b[1] - a[1]], paint('yellow'));
        for (const [k, z, h] of /** @type {[string, Pt, string][]} */ ([['a', a, 'green'], ['b', b, 'pink']])) P.drag(k, k === 'a' ? 'the start A' : 'the end B', z, { step: 0.25, r: 8, color: paint(h), ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 1.75 && Math.abs(w[1]) <= 1.5 && (k === 'a' ? w[0] !== b[0] || w[1] !== b[1] : w[0] !== a[0] || w[1] !== a[1]) }, (/** @type {Pt} */ w) => { if (k === 'a') a = w; else b = w; change(); });
        frame(Q, 118, 76); const at = (/** @type {number} */ x) => /** @type {Pt} */ ([x * 52, stairs(x, d()) * 26]); Q.path(span(-2.15, 2.15, 215).map(at), { stroke: paint('blue'), 'stroke-width': 2 }); for (const [z, h] of /** @type {[Pt, string][]} */ ([[a, 'green'], [b, 'pink']])) Q.dot(at(z[0]), 5, paint(h), WHITE);
        const l = lines(fig, 312); l(190, `B − A = (${txt(b[0] - a[0])}, ${txt(b[1] - a[1])})`); l(214, shut() ? 'a closed path on the torus' : 'not a closed path on the torus', { ...START, ...mid(shut() ? 'green' : 'ink') }); l(238, `integral = ${txt(I())}`, bold('yellow')); l(262, 'right: the sum from the left');
      }
      const start = () => { a = [-0.5, -0.5]; b = [0.25, 0.5]; S.v = 3; };
      const goals = fig.goals({
        state: () => [...a, ...b, S.v],
        targets: [
          { goal: 'Make a closed path on the torus with the integral $2$.', setup: start, check: () => (!shut() ? 'the path is not closed on the torus.' : Math.abs(I() - 2) < 1e-9 || `the integral is $${+I().toFixed(2)}$.`), hint: 'The end must be the start, moved by an integer vector.', why: 'The path crosses two strips completely, and each strip gives $1$. The width of the strip and the height of the end do not matter.' },
          { goal: 'Move at least $\\frac12$ to the right with the integral $0$.', setup: start, check: () => (b[0] - a[0] < 0.5 ? 'the path does not go so far to the right.' : Math.abs(I()) < 1e-9 || `the integral is $${+I().toFixed(2)}$.`), hint: 'The form is $0$ between the strips. Make the strips narrow.', why: 'Between two strips the form is zero, and the staircase is flat. So only the strips count. If they are very narrow, the integral just counts crossings.' },
          { goal: 'Make a closed path on the torus with the integral $\\frac12$.', setup: start, impossible: true, check: () => (!shut() ? 'the path is not closed on the torus.' : `the integral is $${+I().toFixed(2)}$.`), why: 'If we move by an integer $n$ to the right, the staircase climbs by exactly $n$. So the integral of this form over each closed path is an integer.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The spectral sequence of a circle bundle.
  pages: {
    height: 300, last: 250,
    desc: 'A table with two rows and with columns for the degrees 0, 2 and perhaps 4 of the base. Arrows go from the upper row two columns to the right and one row down. They are multiplication by n.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'du-m', 2, () => change()); let top = 2, r = 2; const change = () => { goals.update(); draw(); }, showB = fig.choice('du-b', () => String(top), (/** @type {string} */ v) => { top = Number(v); change(); }), showR = fig.choice('du-g', () => String(r), (/** @type {string} */ v) => { r = Number(v); change(); }), H = () => total(top, S.v);
      function draw() {
        showB(); showR(); S.show(num(S.v)); fig.clear(); frame(P, 142, 126); const E = page(top, S.v, r), w = 84, x0 = -50 - (top === 4 ? 24 : 0), at = (/** @type {number} */ i, /** @type {number} */ q) => /** @type {Pt} */ ([x0 + i * w * (top === 4 ? 0.98 : 1.2), q ? 52 : -34]);
        E.forEach((c, i) => { c.forEach((g, q) => { const z = at(i, q); P.path(corners(z[0] - 24, z[1] - 18, 48, 36), { close: 1, fill: g === '0' ? 'var(--inset)' : wash(q ? 'yellow' : 'blue', 22), stroke: paint(g === '0' ? 'line' : q ? 'yellow' : 'blue') }); P.text(z, g, { ...NUM, ...mid(g === '0' ? 'mute' : 'ink') }, 0, 5); }); P.text([at(i, 0)[0], -84], String(2 * i), { ...NUM, ...mid('mute') }, 0, 5); if (r === 2 && i) { const u = at(i - 1, 1), v = at(i, 0); arrow(P, [u[0] + 16, u[1] - 20], [v[0] - u[0] - 28, v[1] - u[1] + 41], paint('pink')); } }); for (const q of [0, 1]) P.text([-128, at(0, q)[1]], String(q), { ...NUM, ...mid('mute') }, 0, 5); P.text([0, -108], 'degree p of the base', { 'text-anchor': 'middle', 'font-size': 13, ...mid('mute') }, 0, 5); P.text([-60, 100], 'degree q of the circle', { 'text-anchor': 'middle', 'font-size': 13, ...mid('mute') }, 0, 5);
        const l = lines(fig, 312); l(48, r === 2 ? 'page 2' : 'page 3, the last one', BOLD); l(72, r === 2 ? `arrows: multiplication by ${neg(S.v)}` : 'kernels and quotients of the arrows', r === 2 ? { ...START, ...mid('pink') } : START); l(108, 'cohomology of the total space:'); const h = H().map((g, k) => `H^{${k}} = ${g}`); l(132, h.slice(0, 2).join(',   ')); l(156, h.slice(2, 4).join(',   ')); l(180, h.slice(4).join(',   ')); l(216, Math.abs(S.v) === 1 ? `the total space is S${top === 2 ? '³' : '⁵'}` : !S.v ? 'the total space is a product' : '', bold('green'));
      }
      const start = (/** @type {number} */ b) => () => { top = b; S.v = 2; r = 2; }, need = (/** @type {number} */ b) => (top === b ? '' : `take the base $${b === 2 ? 'S^2' : '\\mathbb{CP}^2'}$.`);
      const goals = fig.goals({
        state: () => [top, S.v],
        targets: [
          { goal: 'Take the base $\\mathbb{CP}^2$. Make a total space with the cohomology of the sphere $S^5$.', setup: start(4), check: () => need(4) || H().slice(1, 5).every((g) => g === '0') || 'there are other groups between the degrees $0$ and $5$.', hint: 'All arrows must be isomorphisms.', why: 'For $n=\\pm1$ the arrows cancel four of the six groups. The total space is the sphere $S^5\\subset\\mathbb C^3$, which maps to $\\mathbb{CP}^2$ with circles as fibres.' },
          { goal: 'Take the base $S^2$. Make $H^2=\\mathbb Z/3$.', setup: start(2), check: () => need(2) || H()[2] === 'ℤ/3' || 'the group $H^2$ is a different one.', hint: '$H^2$ is the quotient of $\\mathbb Z$ by the image of the arrow.', why: 'Multiplication by $\\pm3$ has the kernel $0$ and the quotient $\\mathbb Z/3$. The spectral sequence sees the torsion, which Betti numbers do not see.' },
          { goal: 'Take the base $S^2$. Make $H^1=\\mathbb Z$ and $H^2=0$.', setup: start(2), impossible: true, check: () => need(2) || (H()[1] !== 'ℤ' ? 'here $H^1=0$.' : 'here $H^2=\\mathbb Z$.'), why: 'The kernel of the arrow is $\\mathbb Z$ only for $n=0$. But then its image is $0$, and $H^2=\\mathbb Z$. Poincaré duality forbids this combination too: the total space is a closed orientable manifold of dimension $3$, so $b_1=b_2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Push a circle off itself.
  push: {
    height: 300, last: 250,
    desc: 'A blue circle on a surface, drawn as a horizontal line, and a yellow copy near it that can be bent at three points. On the projective plane, a disk with opposite boundary points glued, the copy starts above and must end below. On the torus it starts and ends at the same height.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), R = 112, t = PI / 12; let k = 'P', h = [30, 30, 30]; const change = () => { goals.update(); draw(); }, show = fig.choice('du-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), end = () => R * Math.sin(t), all = () => [end(), ...h, k === 'P' ? -end() : end()], n = () => changes(all());
      function draw() {
        show(); fig.clear(); const x1 = k === 'P' ? R * Math.cos(t) : R; if (k === 'P') P.path(span(0, 2 * PI, 90).map((u) => /** @type {Pt} */ ([R * Math.cos(u), R * Math.sin(u)])), { close: 1, fill: 'var(--inset)', stroke: paint('mute'), 'stroke-width': 1.5 }); else P.path(corners(-R, -R, 2 * R, 2 * R), { close: 1, fill: 'var(--inset)', stroke: paint('mute'), 'stroke-width': 1.5 }); P.path([[-R, 0], [R, 0]], { stroke: paint('blue'), 'stroke-width': 2.5 });
        const X = [-x1, -56, 0, 56, x1], Y = all(), path = /** @type {Pt[]} */ ([]); for (let i = 0; i < 4; i++) for (let j = 0; j <= 20; j++) { const u = j / 20; path.push([X[i] + u * (X[i + 1] - X[i]), Y[i] + ((1 - Math.cos(PI * u)) / 2) * (Y[i + 1] - Y[i])]); } P.path(path, { stroke: paint('yellow'), 'stroke-width': 2 }); for (let i = 1; i < path.length; i++) if (path[i - 1][1] * path[i][1] < 0) { const [a, b] = [path[i - 1], path[i]], u = a[1] / (a[1] - b[1]); P.dot([a[0] + u * (b[0] - a[0]), 0], 5, paint('pink'), WHITE); } for (const z of [path[0], path[path.length - 1]]) P.dot(z, 4.5, paint('green'));
        h.forEach((y, i) => P.drag(`h${i + 1}`, `handle ${i + 1}`, [X[i + 1], y], { step: 15, vert: true, r: 7, ok: (/** @type {Pt} */ w) => Math.abs(w[1]) <= 60 && w[1] !== 0, say: (/** @type {Pt} */ w) => `height ${w[1]}`, by: (/** @type {Pt} */ d) => { const v = d[1] || d[0], w = y + 15 * v; return w ? w : 15 * v; } }, (/** @type {any} */ w) => { const v = typeof w === 'number' ? w : w[1]; if (!v || Math.abs(v) > 60 || v === h[i]) return; h = h.map((q, j) => (j === i ? v : q)); change(); }));
        const l = lines(fig, 300); l(48, k === 'P' ? 'the projective plane:' : 'the torus:', BOLD); l(72, k === 'P' ? 'opposite points of the' : 'opposite sides of the'); l(96, k === 'P' ? 'boundary are glued' : 'square are glued'); l(132, 'green: the same point', { ...START, ...mid('green') }); l(156, k === 'P' ? 'the copy starts above and' : 'the copy starts and ends'); l(180, k === 'P' ? 'ends below the blue line' : 'above the blue line'); l(216, `common points: ${n()}`, bold('pink')); l(240, 'drag the yellow points');
      }
      const start = (/** @type {string} */ v) => () => { k = v; h = [30, 30, 30]; if (v === 'T') h = [30, -30, 30]; };
      const goals = fig.goals({
        state: () => [k, ...h],
        targets: [
          { goal: 'On the projective plane, make three common points.', setup: start('P'), check: () => (k !== 'P' ? 'take the projective plane.' : n() === 3 || 'there is only one common point.'), hint: 'Move the left or the middle point to the other side of the blue line.', why: 'Two new points have appeared together. The number stays odd.' },
          { goal: 'On the torus, make a copy without a common point.', setup: start('T'), check: () => (k !== 'T' ? 'take the torus.' : n() === 0 || `there are $${n()}$ common points.`), hint: 'Put all three points above the blue line.', why: 'On the torus the copy can stay on one side of the circle. So the intersection number of the circle with itself is $0$.' },
          { goal: 'On the projective plane, make a copy without a common point.', setup: start('P'), impossible: true, check: () => (k !== 'P' ? 'take the projective plane.' : n() === 1 ? 'there is a common point.' : `there are $${n()}$ common points.`), why: 'The copy starts above the line and ends below it. By the intermediate value theorem it must cross the line, and the number of crossings is odd. So the line meets itself once, modulo $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
