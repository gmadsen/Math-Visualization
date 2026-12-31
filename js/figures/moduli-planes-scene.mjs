// ABOUTME: The figures of the page on moduli spaces: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/moduli-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { add, circle, div, mul, num, pol, sub } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
const range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {(t: number) => Pt} */ f, n = 240) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));
const tex = (/** @type {number} */ x, k = 2) => num(x, k).replace('−', '-');

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The place of d after the change of coordinates that sends a, b, c to 0, 1, ∞. @param {number[]} p */
export const cross = ([a, b, c, d]) => ((d - a) * (b - c)) / ((d - c) * (b - a)) + 0;
/** 4a³ + 27b² for the curve y² = x³ + ax + b. @param {number} a @param {number} b */
export const bad = (a, b) => 4 * a ** 3 + 27 * b * b;
/** The j-invariant of y² = x³ + ax + b. @param {number} a @param {number} b */
export const jOf = (a, b) => (1728 * 4 * a ** 3) / bad(a, b) + 0;
/** Three families over the t-line: the factor before y², and the coefficients of the cubic. @type {Record<string, { say: string, tex: string, at: (t: number) => [number, number, number] }>} */
export const FAMILY = {
  move: { say: 'y² = x³ − 3x + t', tex: 'y^2=x^3-3x+t', at: (t) => [1, -3, t] },
  six: { say: 'y² = x³ + t', tex: 'y^2=x^3+t', at: (t) => [1, 0, t] },
  two: { say: 't y² = x³ − 3x + 1', tex: 't\\,y^2=x^3-3x+1', at: (t) => [t, -3, 1] },
};
/** The j-invariant of a member of a family, or null. @param {string} k @param {number} t */
export const jAt = (k, t) => { const [c, a, b] = FAMILY[k].at(t); return near(c, 0) || near(bad(a, b), 0) ? null : jOf(a, b); };
/** The permutations of the corners 0, 1, 2. @type {Record<string, number[]>} */
export const S3 = { e: [0, 1, 2], a: [1, 0, 2], b: [2, 1, 0], c: [0, 2, 1], r: [1, 2, 0], s: [2, 0, 1] };
const NAME = /** @type {Record<string, string>} */ ({ e: '1', a: '(1 2)', b: '(1 3)', c: '(2 3)', r: '(1 2 3)', s: '(1 3 2)' });
/** The corners of three triangles, and the permutations of the corners that come from a symmetry. @type {Record<string, { at: Pt[], say: string }>} */
export const SHAPE = { three: { at: [pol(1, Math.PI / 2), pol(1, (7 * Math.PI) / 6), pol(1, (11 * Math.PI) / 6)], say: 'three equal sides' }, two: { at: [[-0.6, -0.6], [0.6, -0.6], [0, 0.9]], say: 'two equal sides' }, none: { at: [[-1, -0.55], [0.9, -0.55], [0.35, 0.75]], say: 'three different sides' } };
/** Does the permutation keep all sides? @param {string} k @param {string} s */
export const fits = (k, s) => [[0, 1], [0, 2], [1, 2]].every(([i, j]) => { const d = (/** @type {number} */ x, /** @type {number} */ y) => Math.hypot(...sub(SHAPE[k].at[x], SHAPE[k].at[y])); return Math.abs(d(i, j) - d(S3[s][i], S3[s][j])) < 1e-9; });
/** The corners that we meet when we follow the first one round the loop. @param {string} s */
export const rounds = (s) => { const out = [0]; for (let i = S3[s][0]; i !== 0; i = S3[s][i]) out.push(i); return out; };
const ONE = /** @type {Pt} */ ([1, 0]);
/** λ, 1 − λ, 1/λ, 1/(1 − λ), (λ − 1)/λ, λ/(λ − 1). @param {Pt} l @returns {Pt[]} */
export const six = (l) => [l, sub(ONE, l), div(ONE, l), div(ONE, sub(ONE, l)), div(sub(l, ONE), l), div(l, sub(l, ONE))].map((z) => /** @type {Pt} */ ([z[0] + 0, z[1] + 0]));
/** The different ones among some points. @param {Pt[]} Z */
export const different = (Z) => Z.filter((z, i) => Z.findIndex((w) => Math.hypot(z[0] - w[0], z[1] - w[1]) < 1e-6) === i);
/** The j-invariant of y² = x(x − 1)(x − λ). @param {Pt} l @returns {Pt} */
export const jLambda = (l) => { const u = add(sub(mul(l, l), l), ONE), v = mul(l, sub(l, ONE)), q = div(mul(mul(u, u), u), mul(v, v)); return [256 * q[0], 256 * q[1]]; };
/** Two smooth curves of genus g[0], g[1] with n[0], n[1] marked points, joined at m nodes. @param {number[]} g @param {number[]} n @param {number} m */
export function joined(g, n, m) { return { genus: g[0] + g[1] + m - 1, marks: n[0] + n[1], stable: [0, 1].every((i) => 2 * g[i] - 2 + n[i] + m > 0), parts: [0, 1].map((i) => 3 * g[i] - 3 + n[i] + m) }; }

/** The real points of c y² = x³ + ax + b for |x| ≤ w. @param {number} c @param {number} a @param {number} b @param {number} w @returns {Pt[][]} */
function real(c, a, b, w) {
  const f = (/** @type {number} */ x) => (x ** 3 + a * x + b) / c, n = 480, /** @type {Pt[][]} */ out = []; let /** @type {number[]} */ X = [];
  const root = (/** @type {number} */ p, /** @type {number} */ q) => { for (let i = 0; i < 40; i++) { const h = (p + q) / 2; if (f(h) >= 0 === f(p) >= 0) p = h; else q = h; } return p; };
  const end = () => { if (X.length > 1) { const y = (/** @type {number} */ x) => Math.sqrt(Math.max(0, f(x))); out.push([...X.map((x) => /** @type {Pt} */ ([x, y(x)])).reverse(), ...X.map((x) => /** @type {Pt} */ ([x, -y(x)]))]); if (X[0] > -w + 1e-6 && X[X.length - 1] < w - 1e-6) { const Z = out[out.length - 1]; Z.push(Z[0]); } } X = []; };
  // A curve that is open to the left starts in the middle of its list, so its two halves are drawn apart.
  for (let i = 0; i <= n; i++) { const x = -w + (2 * w * i) / n, h = (2 * w) / n; if (f(x) >= 0) { if (!X.length && i) X.push(root(x, x - h)); X.push(x); } else if (X.length) { X.push(root(x - h, x)); end(); } } end();
  return out.flatMap((Z) => (Math.abs(Z[Math.floor(Z.length / 2)][0] + w) < 1e-6 ? [Z.slice(0, Z.length / 2), Z.slice(Z.length / 2)] : [Z]));
}
const cubic = (/** @type {number} */ a, /** @type {number} */ b) => { const t = (/** @type {number} */ c, /** @type {string} */ s) => (c ? ` ${c < 0 ? '−' : '+'} ${Math.abs(c) === 1 && s ? '' : num(Math.abs(c))}${s}` : ''); return `y² = x³${t(a, 'x')}${t(b, '')}`; };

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
  // Four points on a line and the one number that is left.
  cross: {
    height: 290, last: 238,
    desc: 'Four points a, b, c, d on a line. A change of coordinates sends a to 0, b to 1 and c to infinity. The second line shows where d goes, the number λ.',
    draw(fig) {
      const V = view(fig, 290, 102, 42, [0, 0], 5, 2.3), FIRST = [-3, -1, 3, 1], HUE = ['blue', 'green', 'violet', 'yellow'], N = 'abcd'; let p = [...FIRST]; const change = () => { goals.update(); draw(); }, apart = () => new Set(p).size === 4, L = () => cross(p);
      function draw() {
        fig.clear(); const l = apart() ? L() : NaN, seen = Math.abs(l) <= 4.3;
        V.P.path([[-4.8, 1], [4.8, 1]], { stroke: paint('mute'), 'stroke-width': 1.5 }); V.P.path([[-4.8, -1], [4.8, -1]], { stroke: paint('mute'), 'stroke-width': 1.5 }); for (let x = -4; x <= 4; x++) for (const y of [1, -1]) V.P.path([[x, y - 0.08], [x, y + 0.08]], { stroke: paint('mute'), 'stroke-width': 1 });
        if (apart()) { const to = [0, 1, 4.8, l]; p.forEach((x, i) => { if (i < 3 || seen) V.P.path([[x, 1], [to[i], -1]], { stroke: paint(HUE[i]), 'stroke-width': i === 3 ? 2.5 : 1.2, 'stroke-dasharray': i === 3 ? '' : '5 4' }); }); }
        V.dot([0, -1], 5, 'blue'); V.dot([1, -1], 5, 'green'); V.P.text([0, -1], '0', THICK, 0, 19); V.P.text([1, -1], '1', THICK, 0, 19); V.P.text([4.8, -1], '∞', THICK, -4, 19); if (seen) { V.dot([l, -1], 7, 'yellow'); V.P.text([l, -1], 'λ', thick('yellow'), 0, 37); }
        for (const x of new Set(p)) V.P.text([x, 1], [...N].filter((_, i) => p[i] === x).join(', '), THICK, 0, -16);
        p.forEach((x, i) => V.drag(N[i], `the point ${N[i]}`, [x, 1], { flat: true, step: 1, c: HUE[i], r: 9 - i, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) < 4.01, say: (/** @type {Pt} */ z) => num(z[0]) }, (/** @type {Pt} */ z) => { p = p.map((y, j) => (j === i ? z[0] : y)); change(); }));
        fig.write(290, 214, apart() ? `λ = ${num(l, 3)}` : 'two of the points are equal', thick(apart() ? 'yellow' : 'pink')); fig.write(290, 238, apart() ? (seen ? 'a goes to 0, b to 1, c to ∞' : 'λ is outside of the picture') : 'we need four different points', {});
      }
      const setup = () => { p = [...FIRST]; }, now = () => (apart() ? `$\\lambda=${tex(L(), 3)}$.` : 'two of the points are equal.');
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Make $\\lambda=2$.', setup, check: () => (apart() && near(L(), 2)) || now(), hint: 'It is enough to move $d$.', why: 'If $a,b,c$ stay where they are, each number except $0$ and $1$ belongs to exactly one place of $d$. So $\\lambda$ is a good coordinate.' },
          { goal: 'Find four other points with $\\lambda=4$. At least two of them must move.', setup, check: () => (!(apart() && near(L(), 4)) ? now() : p.filter((x, i) => x !== FIRST[i]).length > 1 || 'fewer than two points have moved.'), hint: 'Move all four points by the same distance, or reflect them.', why: 'The number $\\lambda$ does not change if we change the coordinate on the line. Two quadruples have the same $\\lambda$ exactly if a map $x\\mapsto\\frac{px+q}{rx+s}$ sends one to the other.' },
          { goal: 'Make $\\lambda=1$ with four different points.', setup, impossible: true, check: () => now(), why: 'The change of coordinates is a bijection of the projective line. It sends $b$ to $1$, so it sends no other point to $1$. In the same way $\\lambda$ is never $0$ or $\\infty$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The plane of the coefficients a and b.
  weights: {
    height: 330, last: 290,
    desc: 'Left: the plane of the pairs (a, b). The pink curve contains the pairs for which y² = x³ + ax + b is singular. The green curve contains the pairs with the same j as the yellow point. Right: the real points of the curve of the yellow point.',
    draw(fig) {
      const V = view(fig, 150, 132, 27, [0, 0], 4.4, 4.4), W = view(fig, 430, 132, 27, [0, 0], 4.4, 4.4); let /** @type {Pt} */ z = [-3, 1]; const change = () => { goals.update(); draw(); }, off = () => near(bad(...z), 0), j = () => jOf(...z), parts = () => (bad(...z) < 0 ? 2 : 1);
      function draw() {
        fig.clear(); V.frame(); W.frame(); const [a, b] = z; V.path(range(-1.6, 1.6, (t) => [-3 * t * t, 2 * t ** 3]), { stroke: paint('pink'), 'stroke-width': 2.5 });
        if (!off()) V.path(range(-9, 9, (t) => [t * t * a, t ** 3 * b], 1800), { stroke: paint('green'), 'stroke-width': 2 }); for (const Z of real(1, a, b, 4.4)) W.path(Z, { stroke: paint(off() ? 'pink' : 'blue'), 'stroke-width': 2.5 });
        V.drag('z', 'the pair (a, b)', z, { step: 0.5, r: 8, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 4.01 && Math.abs(w[1]) < 3.51, say: (/** @type {Pt} */ w) => `a = ${num(w[0])}, b = ${num(w[1])}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        fig.write(290, 268, cubic(a, b), thick('blue')); fig.write(290, 290, off() ? 'singular: no elliptic curve' : `j = ${num(j(), 1)}, real part in ${parts() === 2 ? 'two pieces' : 'one piece'}`, thick(off() ? 'pink' : 'green'));
      }
      const setup = () => { z = [-3, 1]; }, now = () => (off() ? 'the curve is singular.' : `$j=${tex(j(), 1)}$.`);
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Make $j=1728$.', setup, check: () => (!off() && near(j(), 1728)) || now(), hint: 'In the formula for $j$ the term $27b^2$ must vanish.', why: 'We have $j=1728$ exactly if $b=0$ and $a\\ne0$. These are the curves $y^2=x^3+ax$.' },
          { goal: 'Find another pair $(a,b)$ with $j=2304$.', setup, check: () => (!off() && near(j(), 2304) && (z[1] !== 1 || z[0] !== -3)) || (near(j(), 2304) ? 'this is the pair from the start.' : now()), hint: 'It lies on the green curve.', why: 'For $u=i$ the pair $(u^4a,u^6b)$ is $(a,-b)$. The two curves are isomorphic over $\\mathbb C$, although their real parts are different.' },
          { goal: 'Make a curve with $j\\lt1728$ whose real part has two pieces.', setup, impossible: true, check: () => (off() || parts() === 1 ? 'the real part is one piece, or the curve is singular.' : now()), why: 'There are two pieces if the cubic has three real roots, that is, if $4a^3+27b^2\\lt0$. Then $4a^3\\le4a^3+27b^2\\lt0$, so the quotient is at least $1$, and $j\\ge1728$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A family gives a map to the j-line.
  map: {
    height: 330, last: 290,
    desc: 'A family of curves that depends on t. Left: the real points of the curve that belongs to the chosen t. Right: the number j for each t, with the chosen t in yellow. One square in the direction of j is 2000.',
    draw(fig) {
      const V = view(fig, 150, 132, 33, [0, 0], 3.6, 3.6), W = view(fig, 430, 132, 33, [0, 0], 3.6, 3.6), S = slider(fig, 'ma-t', 2, () => change()); let k = 'move'; const change = () => { goals.update(); draw(); }, show = fig.choice('ma-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), t = () => S.v / 2, J = () => jAt(k, t());
      function draw() {
        show(); S.show(num(t())); fig.clear(); V.frame(); W.frame(); const [c, a, b] = FAMILY[k].at(t()), j = J(); if (j !== null) for (const Z of real(c, a, b, 3.6)) V.path(Z, { stroke: paint('blue'), 'stroke-width': 2.5 }); else if (c) for (const Z of real(c, a, b, 3.6)) V.path(Z, { stroke: paint('pink'), 'stroke-width': 2.5 });
        for (const [p, q] of k === 'move' ? [[-3.6, -2], [-2, 2], [2, 3.6]] : [[-3.6, 0], [0, 3.6]]) W.path(range(p + 1e-3, q - 1e-3, (x) => [x, (jAt(k, x) ?? 0) / 2000], 600), { stroke: paint('green'), 'stroke-width': 2.5 }); for (const x of k === 'move' ? [-2, 2] : [0]) W.P.ring([x, k === 'two' ? 1.152 : 0], 5 / 33, { stroke: paint('pink'), 'stroke-width': 2 });
        if (j !== null) W.dot([t(), j / 2000], 7, 'yellow');
        fig.write(290, 268, `${FAMILY[k].say} for t = ${num(t())}`, thick('blue')); fig.write(290, 290, j === null ? 'no elliptic curve' : `j = ${num(j, 1)}`, thick(j === null ? 'pink' : 'green'));
      }
      const setup = (/** @type {string} */ q) => () => { k = q; S.v = 2; }, need = (/** @type {string} */ q) => k !== q && `choose $${FAMILY[q].tex}$.`, now = () => (J() === null ? 'for this $t$ there is no elliptic curve.' : `$j=${tex(/** @type {number} */ (J()), 1)}$.`);
      const goals = fig.goals({
        state: () => [k, S.v],
        targets: [
          { goal: 'Take $y^2=x^3-3x+t$. Find another $t$ whose curve is isomorphic to the curve for $t=1$.', setup: setup('move'), check: () => need('move') || (t() === -1) || (t() === 1 ? 'this is $t=1$ itself.' : now()), hint: 'The curves must have the same $j$.', why: 'The map $t\\mapsto j(t)$ is even, so $t$ and $-t$ go to the same point of the $j$-line.' },
          { goal: 'Find a family for which $j(t)$ is constant.', setup: setup('move'), check: () => k !== 'move' || 'here $j(t)$ is not constant.', hint: 'Try the other two families.', why: 'Both other families have this property. All their curves are isomorphic over $\\mathbb C$, but $t$ still stands in the equation. In the next section we will see that this is a problem.' },
          { goal: 'Take $y^2=x^3+t$. Find $t\\ne0$ whose curve is not isomorphic to the curve for $t=1$.', setup: setup('six'), impossible: true, check: () => need('six') || (t() === 1 ? 'this is $t=1$ itself.' : now()), why: 'Choose a complex number $u$ with $u^6=t$. Then $(x,y)\\mapsto(u^2x,u^3y)$ sends the curve $y^2=x^3+1$ to $y^2=x^3+t$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A family of triangles over a loop.
  glue: {
    height: 320, last: 270,
    desc: 'A family of equal triangles over a loop. Each ring belongs to one corner. At the top the triangles are glued by a permutation of the corners. The blue path follows corner 1 round the loop until it comes back.',
    draw(fig) {
      const P = fig.plane(150, 145, 90, 1.5, 1.5, true), Q = fig.plane(430, 82, 58, 1.3, 1.25, true), R = [1.2, 0.82, 0.44], CUT = 0.55; let k = 'three', s = 'e'; const change = () => { goals.update(); draw(); }, show = fig.choice('gl-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), pick = fig.choice('gl-s', () => s, (/** @type {string} */ v) => { s = v; change(); }), good = () => fits(k, s);
      const at = (/** @type {number} */ r, /** @type {number} */ t) => pol(r, Math.PI / 2 - t), disk = (/** @type {any} */ O, /** @type {Pt} */ z, /** @type {number} */ i) => { O.ring(z, 10 / (O === P ? 90 : 58), { stroke: paint(i ? 'violet' : 'yellow'), 'stroke-width': 3, fill: 'var(--panel)' }); O.text(z, `${i + 1}`, { 'font-weight': 700, 'font-size': 13 }, 0, 4.5); };
      function draw() {
        show(); pick(); fig.clear(); const T = SHAPE[k].at, on = good() ? rounds(s) : [];
        const track = (/** @type {number} */ i) => { const st = { stroke: paint(on.includes(i) ? 'blue' : 'mute'), 'stroke-width': on.includes(i) ? 3 : 1.5 }; P.path(range(CUT, 2 * Math.PI - CUT, (t) => at(R[i], t)), st); if (good()) P.path(range(-CUT, CUT, (t) => { const h = (t + CUT) / (2 * CUT), w = h * h * (3 - 2 * h); return at(R[i] + (R[S3[s][i]] - R[i]) * w, t); }, 40), st); };
        for (const i of [0, 1, 2].sort((x, y) => +on.includes(x) - +on.includes(y))) track(i);
        R.forEach((r, i) => { disk(P, at(r, Math.PI), i); });
        Q.path(T, { close: 1, stroke: paint('violet'), 'stroke-width': 2.5, fill: wash('violet', 14) }); T.forEach((z, i) => disk(Q, z, i));
        const l = lines(fig, 312), n = on.length; l(174, SHAPE[k].say, bold('violet')); l(198, `gluing: ${NAME[s]}`, BOLD); l(222, good() ? 'this is a symmetry' : 'this is no symmetry,', bold(good() ? 'green' : 'pink')); l(246, good() ? `corner 1 is back after ${n} round${n > 1 ? 's' : ''}` : 'so we cannot glue', bold(good() ? 'blue' : 'pink')); l(270, good() ? (s === 'e' ? 'the constant family' : 'not the constant family') : 'choose another one');
      }
      const setup = (/** @type {string} */ q) => () => { k = q; s = 'e'; }, need = (/** @type {string} */ q) => k !== q && `choose the triangle with ${SHAPE[q].say}.`, now = () => (good() ? `corner $1$ is back after $${rounds(s).length}$ ${rounds(s).length > 1 ? 'rounds' : 'round'}.` : 'this permutation is no symmetry of the triangle.');
      const goals = fig.goals({
        state: () => [k, s],
        targets: [
          { goal: 'Take three equal sides. Make corner $1$ come back only after three rounds.', setup: setup('three'), check: () => need('three') || (good() && rounds(s).length === 3) || now(), hint: 'Glue with a rotation.', why: 'The triangle over each point of the loop is the same. But if we walk round once, it comes back turned by $120^\\circ$.' },
          { goal: 'Take exactly two equal sides. Make a family that is not constant.', setup: setup('two'), check: () => need('two') || (good() && s !== 'e') || (good() ? 'this is the constant family.' : now()), hint: 'This triangle has one symmetry besides $1$.', why: 'The reflection exchanges the corners $1$ and $2$. In the glued family we cannot say which of the two equal corners is the first one.' },
          { goal: 'Take three different sides. Make a family that is not constant.', setup: setup('none'), impossible: true, check: () => need('none') || (good() ? 'this is the constant family.' : now()), why: 'This triangle has no symmetry except $1$. So there is only one way to glue. An object without automorphisms has no twisted families of this kind.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The six values of λ that belong to one curve.
  six: {
    height: 320, last: 246,
    desc: 'The complex plane with λ and the five other numbers that we get from the same curve if we put its three roots in another order. The points 0 and 1 are not allowed.',
    draw(fig) {
      const V = view(fig, 150, 132, 43, [0.5, 0], 2.7, 2.4), W = Math.sqrt(3) / 2; let /** @type {Pt} */ z = [1.5, 0.75]; const change = () => { goals.update(); draw(); }, n = () => different(six(z)).length;
      function draw() {
        fig.clear(); V.frame(); const thin = { stroke: paint('violet'), 'stroke-width': 1.2 }; V.path(circle([0, 0], 1), thin); V.path(circle([1, 0], 1), thin); V.path([[0.5, -2.4], [0.5, 2.4]], thin); for (const x of [0, 1]) V.P.ring(V.at([x, 0]), 5 / 43, { stroke: paint('pink'), 'stroke-width': 2.5, fill: 'var(--inset)' });
        for (const w of different(six(z)).slice(1)) V.dot(w, 6, 'blue'); V.drag('z', 'the number λ', z, { step: 0.25, r: 8, ok: (/** @type {Pt} */ w) => [w, sub(w, ONE)].every((v) => Math.hypot(...v) > 0.499 && Math.hypot(...v) < 2.001), say: (/** @type {Pt} */ w) => `λ = ${num(w[0])} + ${num(w[1])}i` }, (/** @type {Pt} */ w) => { z = Math.hypot(w[0] - 0.5, Math.abs(w[1]) - W) < 0.13 ? [0.5, Math.sign(w[1]) * W] : w; change(); });
        const l = lines(fig, 312), j = jLambda(z), c = (/** @type {Pt} */ [x, y], k = 2) => (Math.abs(y) < 0.005 ? num(x, k) : `${num(x, k)} ${y < 0 ? '−' : '+'} ${num(Math.abs(y), k)}i`); l(60, `λ = ${c(z)}`, bold('yellow')); l(102, `${n()} different values`, bold('blue')); l(126, 'for the same curve'); l(168, `j = ${c(/** @type {Pt} */ (j.map((x) => +x.toFixed(6))), 0)}`, bold('green')); l(210, `automorphisms: ${12 / n()}`, BOLD);
      }
      const setup = () => { z = [1.5, 0.75]; }, now = () => `there are $${n()}$ different values.`;
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Make exactly three different values.', setup, check: () => n() === 3 || now(), hint: 'Look on the real axis.', why: 'The values are $-1$, $2$ and $\\frac12$. If one root is in the middle between the two others, we get the curve $y^2=x^3-x$ with $j=1728$ and four automorphisms.' },
          { goal: 'Make exactly two different values.', setup, check: () => n() === 2 || now(), hint: 'The point must lie on all three violet lines.', why: 'The values are $e^{\\pm\\pi i/3}$. The roots $0,1,\\lambda$ are the corners of a triangle with equal sides. This is $j=0$, with six automorphisms.' },
          { goal: 'Make exactly four different values.', setup, impossible: true, check: () => now(), why: 'The six changes of the order form the group $S_3$, and it acts on the numbers $\\lambda$. The number of values divides the order of the group, and $4$ does not divide $6$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two curves joined at nodes.
  parts: {
    height: 300, last: 250,
    desc: 'A curve with two smooth parts. Each circle is one part with its genus. A line between the circles is a node, a point in which the parts meet. A short line that ends in a dot is a marked point.',
    draw(fig) {
      const P = fig.plane(290, 85, 1, 200, 76, true), K = ['g0', 'g1', 'n0', 'n1'], /** @type {any[]} */ S = K.map((k, i) => slider(fig, 'pa-' + k, +(i === 0), () => change())); let m = '1'; const change = () => { goals.update(); draw(); }, show = fig.choice('pa-m', () => m, (/** @type {string} */ v) => { m = v; change(); }), g = () => [S[0].v, S[1].v], n = () => [S[2].v, S[3].v], X = () => joined(g(), n(), +m);
      function draw() {
        show(); S.forEach((s) => s.show(s.v)); fig.clear(); const x = X(), M = +m;
        for (let i = 0; i < M; i++) { const h = (i - (M - 1) / 2) * 62; P.path(range(-1, 1, (t) => [80 * t, h * (1 - t * t)], 80).filter((z) => Math.hypot(80 - Math.abs(z[0]), z[1]) > 28), { stroke: paint('blue'), 'stroke-width': 3 }); }
        [0, 1].forEach((i) => { const d = i ? 1 : -1, k = n()[i], fine = 2 * g()[i] - 2 + k + M > 0; for (let q = 0; q < k; q++) { const t = k === 1 ? 0 : (q ? 0.6 : -0.6), e = /** @type {Pt} */ ([d * (80 + 70 * Math.cos(t)), 70 * Math.sin(t)]); P.path([[d * (80 + 28 * Math.cos(t)), 28 * Math.sin(t)], e], { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot(e, 6, paint('yellow')); } P.ring([d * 80, 0], 28, { stroke: paint(fine ? 'green' : 'pink'), 'stroke-width': 3, fill: 'var(--panel)' }); P.text([d * 80, 0], `${g()[i]}`, THICK, 0, 5); });
        fig.write(290, 182, `total genus ${x.genus}, marked points: ${x.marks}`, THICK); fig.write(290, 206, x.stable ? 'stable' : 'not stable: a pink part has too few points', thick(x.stable ? 'green' : 'pink')); fig.write(290, 230, x.stable ? `parameters: ${x.parts[0]} + ${x.parts[1]} = ${x.parts[0] + x.parts[1]}` : 'it has infinitely many automorphisms', {}); fig.write(290, 250, x.stable ? `smooth curves have ${3 * x.genus - 3 + x.marks}` : ' ', {});
      }
      const setup = () => { S.forEach((s, i) => { s.v = +(i === 0); }); m = '1'; }, two = () => X().genus === 2 && X().marks === 0, now = () => (!two() ? `the total genus is $${X().genus}$, and there ${X().marks === 1 ? 'is $1$ marked point' : `are $${X().marks}$ marked points`}.` : !X().stable ? 'the curve is not stable.' : `the curve is stable, with $${X().parts[0] + X().parts[1]}$ ${X().parts[0] + X().parts[1] === 1 ? 'parameter' : 'parameters'} and $${m}$ ${m === '1' ? 'node' : 'nodes'}.`);
      const goals = fig.goals({
        state: () => [m, ...S.map((s) => s.v)],
        targets: [
          { goal: 'Make a stable curve of total genus $2$ without marked points whose parts both have the genus $0$.', setup, check: () => (two() && X().stable && g()[0] + g()[1] === 0) || now(), hint: 'Each part needs three points. Here the points can only be nodes.', why: 'Three points on a projective line can always be moved to $0,1,\\infty$. So this curve has no parameter. It is a single point of the space of stable curves of genus $2$.' },
          { goal: 'Make a stable curve of total genus $2$ without marked points that has exactly two parameters.', setup, check: () => (two() && X().stable && X().parts[0] + X().parts[1] === 2) || now(), hint: 'The smooth curves have three parameters. Each node takes one away.', why: 'Two elliptic curves meet in one point. Each of them has the parameter $j$. These curves form a surface in the space of stable curves, which has the dimension $3$.' },
          { goal: 'Make a stable curve of total genus $2$ without marked points and with exactly two nodes.', setup, impossible: true, check: () => (m !== '2' ? 'there must be two nodes.' : now()), why: 'With two nodes the genus is $g_1+g_2+1$. So one part has the genus $0$, and it has only the two nodes. It is not stable. A stable curve of genus $2$ with two nodes exists only with one part, a projective line that meets itself twice, or with a part that meets itself once.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
