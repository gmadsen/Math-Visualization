// ABOUTME: The figures of the page on Lie algebras: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/liealg-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num, pol } from './plane-scene.mjs';
import { arrow } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** @typedef {number[]} M2 */
const times = (/** @type {M2} */ a, /** @type {M2} */ b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];
const on = (/** @type {M2} */ a, /** @type {Pt} */ p) => /** @type {Pt} */ ([a[0] * p[0] + a[1] * p[1] + 0, a[2] * p[0] + a[3] * p[1] + 0]);
/** Pairs of 2 × 2 matrices X, Y with their flows. @type {Record<string, { X: M2, Y: M2, fx: (t: number) => M2, fy: (t: number) => M2 }>} */
export const PAIR = {
  shears: { X: [0, 1, 0, 0], Y: [0, 0, 1, 0], fx: (t) => [1, t, 0, 1], fy: (t) => [1, 0, t, 1] },
  mixed: { X: [1, 0, 0, -1], Y: [0, 1, 0, 0], fx: (t) => [Math.exp(t), 0, 0, Math.exp(-t)], fy: (t) => [1, t, 0, 1] },
  stretch: { X: [1, 0, 0, 0], Y: [0, 0, 0, 1], fx: (t) => [Math.exp(t), 0, 0, 1], fy: (t) => [1, 0, 0, Math.exp(t)] },
};
/** XY − YX. @param {M2} X @param {M2} Y */
export const bracket = (X, Y) => { const a = times(X, Y), b = times(Y, X); return a.map((x, i) => x - b[i] + 0); };
/** The way along Y, along X, back along Y, back along X, each for the time t: its corners. @param {string} k @param {number} t @param {Pt} p */
export function way(k, t, p) { const { fx, fy } = PAIR[k], out = [p]; for (const m of [fy(t), fx(t), fy(-t), fx(-t)]) out.push(on(m, out[out.length - 1])); return out; }
/** The matrix of ad x for x = a e + b h + c f in the basis e, h, f. @param {number} a @param {number} b @param {number} c */
export const ad = (a, b, c) => [[2 * b, -2 * a, 0], [-c, 0, a], [0, 2 * c, -2 * b]].map((r) => r.map((x) => x + 0));
/** The trace of (ad x)². @param {number} a @param {number} b @param {number} c */
export const killing = (a, b, c) => { const m = ad(a, b, c); return m.reduce((s, r, i) => s + r.reduce((u, x, j) => u + x * m[j][i], 0), 0) + 0; };
/** A basis of the span of some vectors. @param {number[][]} V @returns {number[][]} */
function basis(V) { /** @type {number[][]} */ const B = []; for (const v0 of V) { let v = [...v0]; for (const b of B) { const i = b.findIndex((x) => Math.abs(x) > 1e-9), c = v[i] / b[i]; v = v.map((x, j) => x - c * b[j]); } if (v.some((x) => Math.abs(x) > 1e-9)) B.push(v); } return B; }
/** XY − YX for 3 × 3 matrices as lists of nine numbers. @param {number[]} x @param {number[]} y */
const bracket3 = (x, y) => Array.from({ length: 9 }, (_, n) => { const i = Math.floor(n / 3), j = n % 3; return [0, 1, 2].reduce((s, k) => s + x[3 * i + k] * y[3 * k + j] - y[3 * i + k] * x[3 * k + j], 0); });
const unit = (/** @type {number} */ n) => Array.from({ length: 9 }, (_, i) => +(i === n));
const spans = (/** @type {number[][]} */ A, /** @type {number[][]} */ B) => basis(A.flatMap((x) => B.map((y) => bracket3(x, y))));
/** The span of the matrix units n: is it closed under the bracket, which units are missing, and the dimensions of its two series. @param {number[]} S */
export function series(S) {
  const g = S.map(unit), d = spans(g, g), closed = basis([...g, ...d]).length === g.length, missing = closed ? [] : Array.from({ length: 9 }, (_, n) => n).filter((n) => !S.includes(n) && d.some((v) => Math.abs(v[n]) > 1e-9));
  const run = (/** @type {(x: number[][]) => number[][]} */ next) => { const out = [g.length]; let x = g; while (x.length) { x = next(x); out.push(x.length); if (out[out.length - 1] === out[out.length - 2]) break; } return out; };
  return { closed, missing, derived: run((x) => spans(x, x)), central: run((x) => spans(g, x)) };
}
const ends = (/** @type {number[]} */ s) => s[s.length - 1] === 0;
/** The numbers h_i − h_j for the six roots of sl_3. @type {[number, number][]} */
export const SIX = [[0, 1], [1, 2], [0, 2], [1, 0], [2, 1], [2, 0]];
/** The place in the plane of a diagonal matrix with trace 0. @param {number[]} h @returns {Pt} */
export const spot = ([p, q, r]) => [(p - q) / Math.SQRT2, (p + q - 2 * r) / Math.sqrt(6)];
export const GRID = Array.from({ length: 25 }, (_, n) => [Math.floor(n / 5) - 2, (n % 5) - 2]).map(([p, q]) => [p, q, 0 - p - q]).filter((h) => Math.abs(h[2]) < 3);
/** How often each V_n occurs if the weights −4, …, 4 occur w times; null if this is no representation of sl_2. @param {number[]} w @returns {number[] | null} */
export function split(w) { const at = (/** @type {number} */ n) => w[n + 4] ?? 0, m = [0, 1, 2, 3, 4].map((n) => at(n) - at(n + 2)); return m.every((x, n) => x >= 0 && at(n) === at(-n)) ? m : null; }
/** The three root systems of rank 2 with two directions. The first root of each is α. @type {Record<string, Pt[]>} */
export const RANK2 = {
  a: Array.from({ length: 6 }, (_, i) => pol(1.5, (i * Math.PI) / 3)),
  b: Array.from({ length: 8 }, (_, i) => pol(i % 2 ? 1.25 * Math.SQRT2 : 1.25, (i * Math.PI) / 4)),
  g: Array.from({ length: 12 }, (_, i) => pol(i % 2 ? Math.sqrt(3) : 1, (i * Math.PI) / 6)),
};
const dot = (/** @type {Pt} */ a, /** @type {Pt} */ b) => a[0] * b[0] + a[1] * b[1];
/** 2(β, α)/(α, α). @param {Pt} b @param {Pt} a */
export const cartan = (b, a) => Math.round((2e6 * dot(b, a)) / dot(a, a)) / 1e6 + 0;
/** The type of the diagram with three arms of p, q, r nodes, the centre counted in each; '' if it belongs to no root system. @param {number[]} k */
export function type(k) { const [p, q, r] = [...k].sort((x, y) => x - y), n = p + q + r - 2; return p === 1 ? `A_${n}` : p === 2 && q === 2 ? `D_${n}` : p === 2 && q === 3 && r < 6 ? `E_${n}` : ''; }
/** The determinant of its Cartan matrix. @param {number[]} k */
export const det = ([p, q, r]) => p * q + q * r + p * r - p * q * r;

/** The box round (ox, oy), 2a wide and 2b high. @param {any} fig @param {number} cx @param {number} cy @param {number} u @param {Pt} o @param {number} a @param {number} b */
function view(fig, cx, cy, u, [ox, oy], a, b) {
  const P = fig.plane(cx, cy, u, a, b, true), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0] - ox, z[1] - oy]), inside = (/** @type {Pt} */ z) => Math.abs(z[0] - ox) <= a + 1e-9 && Math.abs(z[1] - oy) <= b + 1e-9;
  return {
    P, at, inside,
    frame(fill = 'var(--inset)') {
      P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill, stroke: paint('line') });
      for (let x = Math.ceil(ox - a); x <= ox + a; x++) P.path([[x - ox, -b], [x - ox, b]], { stroke: paint(x ? 'line' : 'mute'), 'stroke-width': x ? 0.7 : 1 });
      for (let y = Math.ceil(oy - b); y <= oy + b; y++) P.path([[-a, y - oy], [a, y - oy]], { stroke: paint(y ? 'line' : 'mute'), 'stroke-width': y ? 0.7 : 1 });
    },
    /** A curve, cut off at the box. @param {Pt[]} zs @param {any} style */
    path(zs, style) { /** @type {Pt[]} */ let run = []; for (const z of zs) { if (inside(z)) run.push(at(z)); else { if (run.length > 1) P.path(run, style); run = []; } } if (run.length > 1) P.path(run, style); },
    region: (/** @type {Pt[]} */ zs, /** @type {any} */ style) => P.path(zs.map(at), { close: 1, ...style }),
    /** The part in the box of the line p·z = c. @param {Pt} p @param {number} c @param {any} style */
    line(p, c, style) { const d = c - p[0] * ox - p[1] * oy, /** @type {Pt[]} */ E = []; if (!near(p[1], 0)) for (const x of [-a, a]) { const y = (d - p[0] * x) / p[1]; if (Math.abs(y) <= b) E.push([x, y]); } if (!near(p[0], 0)) for (const y of [-b, b]) { const x = (d - p[1] * y) / p[0]; if (Math.abs(x) < a) E.push([x, y]); } if (E.length > 1) P.path([E[0], E[E.length - 1]], style); },
    dot: (/** @type {Pt} */ z, /** @type {number} */ r, /** @type {string} */ c) => P.dot(at(z), r, paint(c)),
    /** @param {string} key @param {string} label @param {Pt} z @param {any} o @param {(z: Pt) => void} move */
    drag(key, label, z, { ok, say, c = 'yellow', ...o }, move) { const back = (/** @type {Pt} */ w) => /** @type {Pt} */ ([w[0] + ox, w[1] + oy]); P.drag(key, label, at(z), { ...o, color: paint(c), ok: (/** @type {Pt} */ w) => ok(back(w)), say: (/** @type {Pt} */ w) => say(back(w)) }, (/** @type {Pt} */ w) => move(back(w))); },
  };
}
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // A loop of two flows does not close.
  loop: {
    height: 320, last: 262,
    desc: 'A point p in the plane goes along Y, along X, back along Y and back along X. The pink point is the end of the way. The green arrow is the vector [X, Y]p.',
    draw(fig) {
      const V = view(fig, 150, 145, 40, [0, 0], 3.2, 3.2), TIME = /** @type {Record<string, number>} */ ({ 2: 0.5, 4: 0.25, 8: 0.125 }); let k = 'shears', n = '2', /** @type {Pt} */ p = [1, 1]; const change = () => { goals.update(); draw(); }, show = fig.choice('lo-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), time = fig.choice('lo-t', () => n, (/** @type {string} */ v) => { n = v; change(); });
      const W = () => way(k, TIME[n], p), gap = () => { const w = W(); return /** @type {Pt} */ ([w[4][0] - p[0], w[4][1] - p[1]]); }, C = () => on(bracket(PAIR[k].X, PAIR[k].Y), p), zero = (/** @type {Pt} */ z) => Math.hypot(...z) < 1e-9, off = () => Math.hypot(gap()[0] / TIME[n] ** 2 - C()[0], gap()[1] / TIME[n] ** 2 - C()[1]);
      function draw() {
        show(); time(); fig.clear(); V.frame(); const w = W(), t = TIME[n], { fx, fy } = PAIR[k], c = C(), g = gap(), at = (/** @type {Pt} */ z) => `(${num(z[0])}, ${num(z[1])})`;
        [fy, fx, fy, fx].forEach((f, i) => V.path(Array.from({ length: 25 }, (_, j) => on(f(((i < 2 ? 1 : -1) * t * j) / 24), w[i])), { stroke: paint(i % 2 ? 'violet' : 'blue'), 'stroke-width': 3, 'stroke-dasharray': i < 2 ? '' : '6 4' }));
        if (!zero(c)) arrow(V.P, V.at(p), c, paint('green')); if (!zero(g)) V.dot(w[4], 6, 'pink');
        V.drag('p', 'the point p', p, { step: 0.5, r: 7, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) < 1.01 && Math.abs(z[1]) < 1.01, say: at }, (/** @type {Pt} */ z) => { p = z; change(); });
        const l = lines(fig, 312); l(48, `p = ${at(p)}`, bold('yellow')); l(90, zero(g) ? 'the way closes' : 'the way does not close', bold(zero(g) ? 'green' : 'pink')); l(114, `end − p = ${at(/** @type {Pt} */ (g.map((x) => +x.toFixed(3))))}`); l(156, '(end − p) / t²'); l(180, `= ${at(/** @type {Pt} */ (g.map((x) => x / t ** 2)))}`, bold('pink')); l(222, '[X, Y]p'); l(246, `= ${at(c)}`, bold('green'));
      }
      const setup = () => { k = 'shears'; n = '2'; p = [1, 1]; }, need = () => k !== 'shears' && 'choose the two shears.';
      const goals = fig.goals({
        state: () => [k, n, p],
        targets: [
          { goal: 'Find two flows and a point $p\\ne0$ for which the way closes.', setup, check: () => (zero(p) ? 'here $p=0$.' : zero(gap()) || 'the way does not close.'), hint: 'Which two of the motions do not disturb each other?', why: 'For the two stretches the order does not matter: the matrices commute, and $[X,Y]=0$. For a stretch and a shear the way closes only if $p$ lies on the horizontal axis. There $[X,Y]p=0$, although $[X,Y]\\ne0$.' },
          { goal: 'Take the two shears and $p=(1,1)$. Make the pink vector $\\frac{\\text{end}-p}{t^2}$ differ from $[X,Y]p$ by less than $0.25$.', setup, check: () => need() || (p[0] !== 1 || p[1] !== 1 ? 'move $p$ to $(1,1)$.' : off() < 0.25 || `the difference is $${num(off())}$.`), hint: 'Take a shorter time.', why: 'The gap is $t^2\\,[X,Y]p$ plus terms with $t^3$ and higher powers. After the division by $t^2$ these terms go to $0$ with $t$.' },
          { goal: 'Take the two shears and a point $p\\ne0$. Make the way close.', setup, impossible: true, check: () => need() || (zero(p) ? 'here $p=0$.' : 'the way does not close.'), why: 'The whole way is a matrix with determinant $1$ and trace $2+t^4$. If it kept a vector $p\\ne0$, then $1$ would be an eigenvalue, both eigenvalues would be $1$, and the trace would be $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The matrix of ad x on sl_2.
  adjoint: {
    height: 290, last: 206,
    desc: 'The matrix of ad x in the basis e, h, f for x = a e + b h + c f. The column under e contains the coefficients of [x, e], and so on.',
    draw(fig) {
      const P = fig.plane(150, 130, 1, 125, 105, true), S = ['a', 'b', 'c'].map((q, i) => slider(fig, 'ad-' + q, +(i === 1), () => change())); const change = () => { goals.update(); draw(); }, v = () => /** @type {[number, number, number]} */ (S.map((s) => s.v)), D = () => v()[1] ** 2 + v()[0] * v()[2], zero = () => v().every((q) => q === 0);
      const says = () => { const s = v().map((c, i) => [c, 'ehf'[i]]).filter(([c]) => c).map(([c, q], i) => `${+c < 0 ? (i ? '− ' : '−') : i ? '+ ' : ''}${Math.abs(+c) === 1 ? '' : Math.abs(+c)}${q}`).join(' '); return s || '0'; }, root = () => { const d = D(), r = Math.sqrt(Math.abs(d)); return `${near(r, Math.round(r)) ? 2 * Math.round(r) : num(2 * r)}`; };
      function draw() {
        S.forEach((s) => s.show(num(s.v))); fig.clear(); const m = ad(...v()), w = 58; for (let i = 0; i < 3; i++) { P.text([-52 + i * w, 88], 'ehf'[i], THICK, 0, 5); P.text([-104, 46 - i * w], 'ehf'[i], THICK, 0, 5); for (let j = 0; j < 3; j++) { const x = m[i][j]; P.path(corners(-52 + j * w - 26, 46 - i * w - 26, 52, 52), { close: 1, stroke: paint(x ? 'blue' : 'line'), 'stroke-width': x ? 2.5 : 1.5, fill: x ? wash('blue', 16) : 'var(--inset)' }); P.text([-52 + j * w, 46 - i * w], num(x), x ? THICK : mid('mute'), 0, 5); } }
        const l = lines(fig, 312), d = D(); l(48, `x = ${says()}`, bold('yellow')); l(90, 'eigenvalues of ad x:'); l(114, zero() || !d ? '0, 0, 0' : d > 0 ? `0, ${root()}, −${root()}` : `0, ${root()}i, −${root()}i`, bold('blue')); l(156, `B(x, x) = ${num(killing(...v()))}`, bold(d > 0 ? 'green' : d < 0 ? 'pink' : 'mute')); l(198, zero() ? 'ad x = 0' : d ? 'ad x has a basis of eigenvectors' : '(ad x)³ = 0');
      }
      const setup = () => { S.forEach((s, i) => { s.v = +(i === 1); }); };
      const goals = fig.goals({
        state: v,
        targets: [
          { goal: 'Find $x\\ne0$ for which all eigenvalues of $\\operatorname{ad}x$ are $0$.', setup, check: () => (zero() ? 'here $x=0$.' : D() === 0 || 'there are other eigenvalues.'), hint: 'What are the eigenvalues for $x=e$?', why: 'The eigenvalues are $0$ and $\\pm2\\sqrt{b^2+ac}$. They vanish exactly if the matrix $x$ has the determinant $-(b^2+ac)=0$, so $x^2=0$.' },
          { goal: 'Make $B(x,x)=-8$.', setup, check: () => killing(...v()) === -8 || `$B(x,x)=${num(killing(...v())).replace('−', '-')}$.`, hint: 'You need $b^2+ac=-1$.', why: 'For example $x=e-f$. This matrix generates the rotations of the plane, and its eigenvalues are $\\pm i$. The eigenvalues of $\\operatorname{ad}x$ are $0$ and $\\pm2i$.' },
          { goal: 'Find $x$ for which $0$ is no eigenvalue of $\\operatorname{ad}x$.', setup, impossible: true, check: () => '$0$ is an eigenvalue.', why: 'For $x\\ne0$ we have $\\operatorname{ad}x(x)=[x,x]=0$. So $x$ itself is an eigenvector for $0$. This holds in every Lie algebra.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Subalgebras of 3 × 3 matrices and their two series.
  series: {
    height: 300, last: 234,
    desc: 'A 3 by 3 matrix. In the chosen cells every number is allowed, in the other cells only 0. The figure tests if the matrices of this form are closed under the bracket, and computes the dimensions of the two series.',
    draw(fig) {
      const P = fig.plane(150, 130, 1, 115, 105, true), FIRST = [1, 5]; let /** @type {number[]} */ s = [...FIRST]; const change = () => { goals.update(); draw(); }, X = () => series(s), name = (/** @type {number} */ n) => `E_{${Math.floor(n / 3) + 1}${(n % 3) + 1}}`;
      function draw() {
        fig.clear(); const x = X(), w = 62; for (let n = 0; n < 9; n++) { const c = /** @type {Pt} */ ([((n % 3) - 1) * w, (1 - Math.floor(n / 3)) * w]), yes = s.includes(n), miss = x.missing.includes(n), box = corners(c[0] - 28, c[1] - 28, 56, 56); P.path(box, { close: 1, stroke: paint(yes ? 'blue' : miss ? 'pink' : 'line'), 'stroke-width': yes || miss ? 2.5 : 1.5, 'stroke-dasharray': miss ? '5 4' : '', fill: yes ? wash('blue', 16) : 'var(--inset)' }); P.text(c, yes ? '∗' : miss ? '?' : '0', yes ? { ...THICK, 'font-size': 20 } : mid(miss ? 'pink' : 'mute'), 0, yes ? 9 : 5); P.tap('n' + n, `row ${Math.floor(n / 3) + 1}, column ${(n % 3) + 1}`, yes, box, () => { s = yes ? s.filter((q) => q !== n) : [...s, n].sort((a, b) => a - b); change(); }); }
        const l = lines(fig, 312); l(48, `dimension ${s.length}`, bold('blue')); if (!x.closed) { l(90, 'not closed:', bold('pink')); l(114, 'a bracket needs the cells'); l(138, x.missing.map(name).join(', '), bold('pink')); return; }
        l(90, 'closed: a Lie algebra', bold('green')); l(132, `derived series: ${x.derived.join(', ')}`); l(156, ends(x.derived) ? 'solvable' : 'not solvable', bold(ends(x.derived) ? 'green' : 'pink')); l(198, `central series: ${x.central.join(', ')}`); l(222, ends(x.central) ? 'nilpotent' : 'not nilpotent', bold(ends(x.central) ? 'green' : 'pink'));
      }
      const setup = () => { s = [...FIRST]; }, open = () => !X().closed && 'this is not closed under the bracket.';
      const goals = fig.goals({
        state: () => s,
        targets: [
          { goal: 'Make a nilpotent Lie algebra in which not all brackets are $0$.', setup, check: () => open() || (!ends(X().central) ? 'it is not nilpotent.' : X().derived[1] > 0 || 'all brackets are $0$.'), hint: 'Complete the choice from the start.', why: 'We have $[E_{12},E_{23}]=E_{13}$, and $E_{13}$ commutes with both. This is the Lie algebra of Heisenberg, with the relation of position and momentum in quantum mechanics.' },
          { goal: 'Make a solvable Lie algebra that is not nilpotent.', setup, check: () => open() || (!ends(X().derived) ? 'it is not solvable.' : !ends(X().central) || 'it is nilpotent.'), hint: 'Two cells are enough. Take one on the diagonal.', why: 'For example $[E_{11},E_{12}]=E_{12}$. In the central series the bracket with $E_{11}$ gives $E_{12}$ again and again. In the derived series $E_{12}$ is alone after one step.' },
          { goal: 'Make a solvable Lie algebra that contains $E_{12}$ and $E_{21}$.', setup, impossible: true, check: () => (!(s.includes(1) && s.includes(3)) ? 'the two cells are not both chosen.' : open() || 'it is not solvable.'), why: 'It contains $h=[E_{12},E_{21}]=E_{11}-E_{22}$ too. But $[h,E_{12}]=2E_{12}$ and $[h,E_{21}]=-2E_{21}$. So these three elements stay in every term of the derived series.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The six roots of sl_3.
  roots: {
    height: 320, last: 246,
    desc: 'The plane of the diagonal matrices h with trace 0. The six arrows are the roots of sl_3. A root is green if its value at h is positive, pink if it is negative and grey if it is 0.',
    draw(fig) {
      const P = fig.plane(150, 142, 41, 3.1, 3, true), FIRST = [1, 0, -1]; let h = [...FIRST]; const change = () => { goals.update(); draw(); }, val = (/** @type {number[]} */ [i, j]) => h[i] - h[j] + 0, zeros = () => SIX.filter((r) => val(r) === 0).length;
      function draw() {
        fig.clear(); for (const r of SIX.slice(0, 3)) { const a = spot([0, 1, 2].map((i) => +(i === r[0]) - +(i === r[1]))), u = [-a[1] * 2, a[0] * 2]; P.path([[-u[0], -u[1]], [u[0], u[1]]], { stroke: paint('violet'), 'stroke-width': 1, 'stroke-dasharray': '4 4' }); }
        for (const r of SIX) { const a = spot([0, 1, 2].map((i) => +(i === r[0]) - +(i === r[1]))), v = val(r); arrow(P, [0, 0], /** @type {Pt} */ ([0.86 * a[0], 0.86 * a[1]]), paint(v > 0 ? 'green' : v < 0 ? 'pink' : 'mute')); }
        for (const q of GRID) { const z = spot(q), me = q.every((x, i) => x === h[i]), w = 0.35; P.dot(z, me ? 8 : 3, paint(me ? 'yellow' : 'mute')); P.tap('h' + q.join('_').replaceAll('-', 'm'), `h = diag(${q.map((x) => num(x)).join(', ')})`, me, corners(z[0] - w, z[1] - w, 2 * w, 2 * w), () => { h = q; change(); }); }
        const l = lines(fig, 312), z = zeros(); l(48, 'h = diag', bold('yellow')); l(72, `(${h.map((x) => num(x)).join(', ')})`, bold('yellow')); SIX.slice(0, 3).forEach((r, i) => { const v = val(r); l(114 + 24 * i, `α_{${r[0] + 1}${r[1] + 1}}(h) = ${num(v)}`, bold(v > 0 ? 'green' : v < 0 ? 'pink' : 'mute')); }); l(204, `roots with the value 0: ${z}`, BOLD); l(228, `dimension of ker ad h: ${2 + z}`);
      }
      const setup = () => { h = [...FIRST]; }, now = () => `$${zeros()}$ roots have the value $0$.`;
      const goals = fig.goals({
        state: () => h,
        targets: [
          { goal: 'Find $h\\ne0$ for which exactly two roots have the value $0$.', setup, check: () => zeros() === 2 || now(), hint: 'Two diagonal entries must be equal.', why: 'If $h_i=h_j$, then $\\alpha_{ij}(h)=\\alpha_{ji}(h)=0$. The point $h$ lies on one of the three broken lines, and $h$ commutes with $E_{ij}$ and $E_{ji}$.' },
          { goal: 'Make $\\alpha_{12}(h)=\\alpha_{23}(h)=2$.', setup, check: () => (val([0, 1]) === 2 && val([1, 2]) === 2) || `$\\alpha_{12}(h)=${val([0, 1])}$ and $\\alpha_{23}(h)=${val([1, 2])}$.`, hint: 'The three entries go down in steps of $2$, and their sum is $0$.', why: 'So $h=\\operatorname{diag}(2,0,-2)$. The values at the roots $\\alpha_{12}$ and $\\alpha_{23}$ determine all others, for example $\\alpha_{13}=\\alpha_{12}+\\alpha_{23}$.' },
          { goal: 'Find $h$ for which exactly four roots have the value $0$.', setup, impossible: true, check: () => now(), why: 'If two of the numbers $\\alpha_{12},\\alpha_{23},\\alpha_{13}$ are $0$, then all three are, because $\\alpha_{13}=\\alpha_{12}+\\alpha_{23}$. Then $h=0$, and all six roots have the value $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The weights of a representation of sl_2.
  weights: {
    height: 260, last: 220,
    desc: 'The weights from −4 to 4. The number of dots over a weight is the dimension of its eigenspace. If the dots belong to a representation, lines join the dots of each irreducible part.',
    draw(fig) {
      const P = fig.plane(290, 88, 1, 215, 76, true), FIRST = [0, 0, 1, 0, 1, 0, 1, 0, 0]; let w = [...FIRST]; const change = () => { goals.update(); draw(); }, D = () => split(w), dim = () => w.reduce((s, x) => s + x, 0), count = () => (D() ?? []).reduce((s, x) => s + x, 0);
      const says = () => { const m = D(); return m ? [4, 3, 2, 1, 0].filter((n) => m[n]).map((n) => `${m[n] > 1 ? m[n] : ''}V_${n}`).join(' + ') || '0' : ''; };
      function draw() {
        fig.clear(); const m = D(), x = (/** @type {number} */ n) => n * 46, y = (/** @type {number} */ i) => -22 + 32 * i;
        if (m) for (const odd of [0, 1]) { let i = 0; for (const n of [4, 3, 2, 1, 0]) if (n % 2 === odd) for (let q = 0; q < m[n]; q++, i++) if (n) P.path([[x(-n), y(i)], [x(n), y(i)]], { stroke: paint(odd ? 'violet' : 'blue'), 'stroke-width': 2.5 }); }
        P.path([[-207, -42], [207, -42]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        w.forEach((c, i) => { const n = i - 4; for (let q = 0; q < c; q++) P.dot([x(n), y(q)], 8, paint(!m ? 'pink' : n % 2 ? 'violet' : 'blue')); P.text([x(n), -42], num(n), THICK, 0, 20); P.tap('w' + i, `weight ${num(n)}, ${c} times`, c > 0, corners(x(n) - 21, -72, 42, 146), () => { w = w.map((u, j) => (j === i ? (u + 1) % 4 : u)); change(); }); });
        fig.write(290, 192, m ? says() : 'no representation has these weights', thick(m ? 'green' : 'pink')); fig.write(290, 216, `dimension ${dim()}`, {});
      }
      const setup = () => { w = [...FIRST]; }, bad = () => !D() && 'no representation has these weights.';
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Make the weights of $V_1\\otimes V_1$. They are all sums of a weight of $V_1$ and a weight of $V_1$.', setup, check: () => bad() || says() === 'V_2 + V_0' || 'these are the weights of another representation.', hint: 'The weights of $V_1$ are $1$ and $-1$. There are four sums.', why: 'The sums are $2,0,0,-2$. If we take away the weights $2,0,-2$ of $V_2$, then the weight $0$ remains. So $V_1\\otimes V_1\\cong V_2\\oplus V_0$.' },
          { goal: 'Make a representation of dimension $6$ with exactly two irreducible parts.', setup, check: () => bad() || (dim() !== 6 ? `the dimension is $${dim()}$.` : count() === 2 || `there are $${count()}$ parts.`), hint: '$V_n$ has the dimension $n+1$.', why: 'For the dimensions of the parts we have $6=5+1=4+2=3+3$. This gives $V_4\\oplus V_0$, $V_3\\oplus V_1$ and $V_2\\oplus V_2$.' },
          { goal: 'Make a representation with the weight $3$ and without the weight $1$.', setup, impossible: true, check: () => bad() || (w[7] === 0 ? 'the weight $3$ does not occur.' : 'the weight $1$ occurs.'), why: 'The weight $3$ lies in some part $V_n$ with odd $n\\ge3$. The weights of $V_n$ go down from $n$ to $-n$ in steps of $2$, so $1$ is among them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two roots in a root system of rank 2.
  pair: {
    height: 320, last: 254,
    desc: 'A root system in the plane. The blue arrow is the root α, the yellow one is the chosen root β. The violet ring is the mirror image of β in the line that is perpendicular to α.',
    draw(fig) {
      const P = fig.plane(150, 145, 56, 2.1, 2.1, true); let k = 'a', b = 1; const change = () => { goals.update(); draw(); }, show = fig.choice('pr-k', () => k, (/** @type {string} */ v) => { k = v; b = 1; change(); }), R = () => RANK2[k], N = () => [cartan(R()[b], R()[0]), cartan(R()[0], R()[b])], same = () => b === 0 || 2 * b === R().length, angle = () => { const t = (360 * b) / R().length; return Math.min(t, 360 - t); };
      function draw() {
        show(); fig.clear(); const r = R(), a = r[0], z = r[b], n = N(), s = /** @type {Pt} */ ([z[0] - n[0] * a[0], z[1] - n[0] * a[1]]); P.path([[0, -2], [0, 2]], { stroke: paint('violet'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' });
        r.forEach((q, i) => arrow(P, [0, 0], q, paint(i === b ? 'yellow' : i === 0 ? 'blue' : 'mute'), undefined, i === b || i === 0 ? 3.5 : 2)); if (Math.hypot(s[0] - z[0], s[1] - z[1]) > 0.01 || near(z[0], 0)) P.ring(s, 0.16, { stroke: paint('violet'), 'stroke-width': 2.5 });
        r.forEach((q, i) => { const w = 0.24; P.tap('r' + i, `root ${i + 1}`, i === b, corners(q[0] - w, q[1] - w, 2 * w, 2 * w), () => { b = i; change(); }); });
        const l = lines(fig, 312); l(60, `angle of α and β: ${angle()}°`, bold('yellow')); l(102, `n(β, α) = ${num(n[0])}`, bold('blue')); l(126, `n(α, β) = ${num(n[1])}`, bold('blue')); l(150, `product: ${num(n[0] * n[1])}`, BOLD); l(192, 'mirror image of β:'); l(216, n[0] === 0 ? 'β itself' : b === 0 ? '−α' : `β ${n[0] < 0 ? '+' : '−'} ${Math.abs(n[0]) === 1 ? '' : Math.abs(n[0])}α`, bold('violet'));
      }
      const setup = () => { k = 'a'; b = 1; };
      const goals = fig.goals({
        state: () => [k, b],
        targets: [
          { goal: 'Find $\\beta$ that is its own mirror image.', setup, check: () => N()[0] === 0 || `$n(\\beta,\\alpha)=${N()[0]}$.`, hint: 'It must lie on the broken line. Not every root system has such a root.', why: 'Then $\\alpha$ and $\\beta$ are perpendicular, and $n(\\beta,\\alpha)=0$. In $A_2$ the angles are only $60^\\circ$, $120^\\circ$ and $180^\\circ$.' },
          { goal: 'Find $\\beta$ with $n(\\beta,\\alpha)=-3$.', setup, check: () => N()[0] === -3 || `$n(\\beta,\\alpha)=${N()[0]}$.`, hint: 'You need a long root and an angle near $180^\\circ$.', why: 'This happens in $G_2$ with the angle $150^\\circ$. The mirror image is $\\beta+3\\alpha$, and $\\beta,\\beta+\\alpha,\\beta+2\\alpha,\\beta+3\\alpha$ are all roots.' },
          { goal: 'Find $\\beta\\ne\\pm\\alpha$ for which the product of the two numbers is at least $4$.', setup, impossible: true, check: () => (same() ? 'here $\\beta=\\pm\\alpha$.' : `the product is $${N()[0] * N()[1]}$.`), why: 'The product is $4\\cos^2\\theta$ with the angle $\\theta$ of the two roots. For $\\beta\\ne\\pm\\alpha$ it is less than $4$. So only the whole numbers $0,1,2,3$ are possible.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Diagrams with three arms.
  arms: {
    height: 290, last: 248,
    desc: 'A diagram with three arms that meet in one node. The figure computes the determinant of its Cartan matrix and tells which root system it belongs to.',
    draw(fig) {
      const P = fig.plane(290, 85, 1, 205, 78, true), FIRST = [2, 2, 1], S = ['p', 'q', 'r'].map((s, i) => slider(fig, 'ar-' + s, FIRST[i], () => change())); const change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), size = () => v()[0] + v()[1] + v()[2] - 2;
      function draw() {
        S.forEach((s) => s.show(s.v)); fig.clear(); const k = v(), t = type(k), c = /** @type {Pt} */ ([-46, -50]), w = 46, st = { stroke: paint(t ? 'green' : 'pink'), 'stroke-width': 3 }, dir = [[-1, 0], [1, 0], [0, 1]]; const at = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ ([c[0] + dir[i][0] * w * j, c[1] + dir[i][1] * w * j]);
        k.forEach((n, i) => { if (n > 1) P.path([c, at(i, n - 1)], st); }); k.forEach((n, i) => { for (let j = 1; j < n; j++) P.ring(at(i, j), 10, { ...st, fill: 'var(--panel)' }); }); P.ring(c, 10, { ...st, fill: paint('yellow') });
        fig.write(290, 200, `${size()} node${size() > 1 ? 's' : ''}, determinant ${num(det(k))}`, THICK); fig.write(290, 224, t ? `root system ${t}` : 'no root system', thick(t ? 'green' : 'pink')); fig.write(290, 246, `1/p + 1/q + 1/r = ${num(k.reduce((s, x) => s + 1 / x, 0), 3)}`, {});
      }
      const setup = () => { S.forEach((s, i) => { s.v = FIRST[i]; }); }, now = () => `the determinant is $${det(v())}$, with $${size()}$ nodes.`;
      const goals = fig.goals({
        state: v,
        targets: [
          { goal: 'Make a diagram with the determinant $1$.', setup, check: () => det(v()) === 1 || now(), hint: 'The arms have three different lengths.', why: 'This is $E_8$, with the arms $2,3,5$. It is the largest diagram with three arms of different lengths that belongs to a root system.' },
          { goal: 'Make a diagram with five nodes and the determinant $4$.', setup, check: () => (size() === 5 && det(v()) === 4) || now(), hint: 'Two arms have the length $2$.', why: 'This is $D_5$, the diagram of $\\mathfrak{so}_{10}$. All diagrams $D_n$ have the determinant $4$, and $A_n$ has the determinant $n+1$.' },
          { goal: 'Make a diagram of a root system in which all three arms have the length $3$ or more.', setup, impossible: true, check: () => (Math.min(...v()) < 3 ? 'one arm is shorter than $3$.' : now()), why: 'Then $\\frac1p+\\frac1q+\\frac1r\\le1$, so the determinant $pqr\\,(\\frac1p+\\frac1q+\\frac1r-1)$ is not positive. But the Cartan matrix of a root system comes from a scalar product, and its determinant is positive.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
