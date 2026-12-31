// ABOUTME: The figures of the page on algebraic curves: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/curve-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { add, circle, num, pol } from './plane-scene.mjs';
import { arrow } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
const range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {(t: number) => Pt} */ f, n = 240) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));
const tex = (/** @type {number} */ x, k = 2) => num(x, k).replace('−', '-');

/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The genus of a smooth plane curve of degree d: the number of monomials of degree at most d − 3. @param {number} d */
export const planeGenus = (d) => ((d - 1) * (d - 2)) / 2 + 0;
/** The value of ∏(x − e). @param {number} x @param {number[]} E */
export const poly = (x, E) => E.reduce((v, e) => v * (x - e), 1);
/** The orders of x^a (x−1)^b (x−2)^c y^m at the points of y² = x(x²−1)(x²−4) with x = −2, −1, 0, 1, 2 and at infinity. @param {number[]} k */
export const orders = ([a, b, c, m]) => [m, m, 2 * a + m, 2 * b + m, 2 * c + m, -2 * (a + b + c) - 5 * m + 0];
/** The function on y² = f(x), deg f = 2g + 1, whose only pole is at infinity and has the order n: [exponent of x, exponent of y], or null. @param {number} g @param {number} n @returns {[number, number] | null} */
export const monomial = (g, n) => (n % 2 === 0 ? [n / 2, 0] : n > 2 * g ? [(n - 2 * g - 1) / 2, 1] : null);
/** The dimension of the space of functions with a pole of order at most n at infinity. @param {number} g @param {number} n */
export const ell = (g, n) => Array.from({ length: n + 1 }, (_, i) => +(monomial(g, i) !== null)).reduce((s, x) => s + x, 0);
/** What forbids a divisor of degree d with ℓ(D) = l on a curve of genus g; '' if nothing does. @param {number} g @param {number} d @param {number} l */
export function forbidden(g, d, l) { const r = l - d + g - 1; return r < 0 ? 'partner' : d === 0 && l > 1 ? 'zero' : l > 0 && r > 0 && 2 * (l - 1) > d ? 'clifford' : ''; }
/** The quartic 144(x⁴ + y⁴) − 225(x² + y²) + 350x²y² + 81. @param {Pt} z */
export const quartic = ([x, y]) => 144 * (x ** 4 + y ** 4) - 225 * (x * x + y * y) + 350 * x * x * y * y + 81;
/** The offsets b that the figure offers for the lines y = b and y = x + b; two of each touch the quartic twice. */
const twice = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => [-1, 1].map((s) => Math.sqrt((-b + s * Math.sqrt(b * b - 4 * a * c)) / (2 * a)));
const [H1, H2] = twice(39556, -27900, 3969), [D2, D1] = twice(-35712, 55800, -4212).sort((p, q) => q - p);
/** @type {Record<string, number[]>} */
export const OFFSETS = { flat: [0, 0.1, 0.2, 0.3, H1, 0.52, 0.6, H2, 0.735, 0.85, 1, 1.1], slope: [0, 0.14, D1, 0.4, 0.55, 0.7, 0.85, 1, 1.1, D2, 1.3, 1.4] };
/** The real points in which a line meets the quartic, with their multiplicity. @param {string} way @param {number} b @returns {{ z: Pt, m: number }[]} */
export function meet(way, b) {
  const B = b * b, [p, q, r] = way === 'flat' ? [144, 350 * B - 225, 144 * B * B - 225 * B + 81] : [638, 257 * B - 450, 39.875 * B * B - 112.5 * B + 81], d = q * q - 4 * p * r, /** @type {{ z: Pt, m: number }[]} */ out = [];
  const roots = Math.abs(d) < 1e-6 ? [[-q / (2 * p), 2]] : d < 0 ? [] : [[(-q - Math.sqrt(d)) / (2 * p), 1], [(-q + Math.sqrt(d)) / (2 * p), 1]], put = (/** @type {number} */ u, /** @type {number} */ m) => out.push({ z: way === 'flat' ? [u, b] : [u - b / 2, u + b / 2], m });
  for (const [U, m] of roots) { if (Math.abs(U) < 1e-9) put(0, 2 * m); else if (U > 0) { put(-Math.sqrt(U), m); put(Math.sqrt(U), m); } }
  return out;
}
/** The right oval of the quartic; the other three are its turns by right angles. @returns {Pt[]} */
export function oval() {
  const top = Math.asin(Math.sqrt((4 * 12.25) / 62)) / 2, r = (/** @type {number} */ t, /** @type {number} */ s) => { const A = 144 + 15.5 * Math.sin(2 * t) ** 2; return Math.sqrt((225 + s * Math.sqrt(Math.max(0, 50625 - 324 * A))) / (2 * A)); };
  const arc = (/** @type {number} */ s) => range(-Math.PI / 2, Math.PI / 2, (u) => { const t = top * Math.sin(u); return pol(r(t, s), t); }, 60);
  return [...arc(1), ...arc(-1).reverse()];
}
/** The zeros of (x − r)(x − s)dx/y on y² = ∏(x − e): for each x the order at each point over it, and the number of points. @param {number} r @param {number} s @param {number[]} E */
export function zerosOf(r, s, E) { const over = (/** @type {number} */ x, /** @type {number} */ k) => ({ x, points: E.includes(x) ? 1 : 2, order: E.includes(x) ? 2 * k : k, real: poly(x, E) >= 0 }); return r === s ? [over(r, 2)] : [over(r, 1), over(s, 1)]; }
/** The curve y² = f(x) with deg f = n and distinct roots: branch points of (x, y) ↦ x, points over infinity, genus. @param {number} n */
export const double = (n) => { const all = n + (n % 2); return { all, over: n % 2 ? 1 : 2, g: all / 2 - 1 }; };
/** Pinch some of the six curves on a surface of genus 3: the pieces with their genus, and the nodes between them. @param {boolean[]} cut */
export function pinch(cut) {
  const ends = [[0, 0], [0, 1], [1, 2], [1, 2], [2, 3], [3, 3]], up = [0, 1, 2, 3], root = (/** @type {number} */ i) => { while (up[i] !== i) i = up[i]; return i; };
  ends.forEach(([a, b], i) => { if (!cut[i]) up[root(a)] = root(b); });
  const names = [...new Set(up.map((_, i) => root(i)))], at = (/** @type {number} */ i) => names.indexOf(root(i));
  // Each of the four pieces with three edges has the Euler number −1; a pinched curve closes two holes.
  const pieces = names.map((_, k) => { const own = [0, 1, 2, 3].filter((i) => at(i) === k), holes = ends.reduce((n, [a, b], i) => n + (cut[i] ? +(at(a) === k) + +(at(b) === k) : 0), 0); return { own, g: (2 + own.length - holes) / 2, holes }; });
  return { pieces, nodes: ends.flatMap(([a, b], i) => (cut[i] ? [{ i, a: at(a), b: at(b) }] : [])) };
}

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
    name: (/** @type {Pt} */ z, /** @type {string} */ s, /** @type {string} */ c, dx = 0, dy = -13) => P.text(at(z), s, { ...THICK, ...mid(c), class: 'halo' }, dx, dy),
    arrow: (/** @type {Pt} */ z, /** @type {Pt} */ v, /** @type {string} */ c) => arrow(P, at(z), v, paint(c)),
    /** @param {string} key @param {string} label @param {Pt} z @param {any} o @param {(z: Pt) => void} move */
    drag(key, label, z, { ok, say, c = 'yellow', ...o }, move) { const back = (/** @type {Pt} */ w) => /** @type {Pt} */ ([w[0] + ox, w[1] + oy]); P.drag(key, label, at(z), { ...o, color: paint(c), ok: (/** @type {Pt} */ w) => ok(back(w)), say: (/** @type {Pt} */ w) => say(back(w)) }, (/** @type {Pt} */ w) => move(back(w))); },
  };
}

const pair = (/** @type {Pt} */ z) => `(${num(z[0])}, ${num(z[1])})`;

/** The real curve y² = f(x), with y multiplied by k: a closed path for each oval, an open one for the last branch. @param {(x: number) => number} f @param {number[]} E its real roots, in order @param {number} end @param {number} k @returns {Pt[][]} */
function branches(f, E, end, k) {
  const X = [...E, end]; if (f(-end) > 0) X.unshift(-end);
  return X.slice(1).flatMap((b, i) => { const a = X[i]; if (b - a < 1e-9 || f((a + b) / 2) <= 0) return []; const half = range(-Math.PI / 2, Math.PI / 2, (t) => { const x = (a + b) / 2 + ((b - a) / 2) * Math.sin(t); return [x, k * Math.sqrt(Math.max(0, f(x)))]; }, 90), low = half.map(([x, y]) => /** @type {Pt} */ ([x, -y])).reverse(); return Math.abs(a) === end ? [half, low] : [b === end ? [...low, ...half] : [...half, ...low]]; });
}
const POWER = ['', '', '²', '³', '⁴', '⁵'], LINE = { stroke: paint('blue'), 'stroke-width': 2.5 };
const word = (/** @type {number} */ i, /** @type {number} */ j) => (i ? 'x' + POWER[i] : '') + (j ? 'y' + POWER[j] : '') || '1';

export const FIGURES = {
  // The genus of a plane curve, counted with monomials.
  triangle: {
    height: 290, last: 238,
    desc: 'A dot at (i, j) stands for the monomial xⁱyʲ. All dots with i + j at most d are shown. The green ones have i + j at most d − 3.',
    draw(fig) {
      const V = view(fig, 145, 140, 36, [3, 3], 3.6, 3.6), D = fig.control('tr-d', 3), N = fig.control('tr-n', 0), od = fig.control('tr-d-v'), on = fig.control('tr-n-v'), d = () => +D.value, n = () => +N.value, p = () => planeGenus(d()), g = () => p() - n(), change = () => { goals.update(); draw(); }; for (const s of [D, N]) s.addEventListener('input', change);
      function draw() {
        fig.clear(); od.textContent = d(); on.textContent = n(); V.frame(); /** @type {string[]} */ const list = [];
        for (let t = 0; t <= 6; t++) for (let j = 0; j <= t; j++) { const i = t - j, green = t <= d() - 3; if (green) list.push(word(i, j)); V.dot([i, j], green ? 8 : t <= d() ? 4.5 : 2, green ? 'green' : t <= d() ? 'mute' : 'line'); }
        const l = lines(fig, 312); l(46, `degree d = ${d()}`); l(70, `green monomials: ${p()}`, bold('green')); l(94, list.length > 6 ? `${list.slice(0, 5).join(', ')}, …` : list.join(', '), bold('green')); l(136, `nodes: ${n()}`); l(172, g() < 0 ? 'too many nodes:' : `genus ${p()} − ${n()} = ${g()}`, bold(g() < 0 ? 'pink' : 'yellow')); if (g() < 0) l(196, 'the curve falls into pieces', bold('pink'));
      }
      const setup = () => { D.value = 3; N.value = 0; }, now = () => (g() < 0 ? 'a curve in one piece cannot have so many nodes.' : `the genus is $${g()}$.`);
      const goals = fig.goals({
        state: () => [d(), n()],
        targets: [
          { goal: 'Find a smooth plane curve of genus $3$.', setup, check: () => (n() ? 'the curve has a node.' : g() === 3 || now()), hint: 'Which triangle has three green dots?', why: 'The green monomials are $1,x,y$. A smooth plane curve of degree $4$ has the genus $3$.' },
          { goal: 'Find a plane curve of genus $2$. It may have nodes.', setup, check: () => g() === 2 || now(), hint: 'Start with a larger genus, and add nodes.', why: 'A curve of degree $4$ with one node, or a curve of degree $5$ with four nodes.' },
          { goal: 'Find a smooth plane curve of genus $2$.', setup, impossible: true, check: () => (n() ? 'the curve has a node.' : now()), why: 'The triangles have $0,0,1,3,6,10,\\dots$ green dots. So a curve of genus $2$ never lies in the plane without a node or another singular point. It does lie in projective space of dimension $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three roots of a polynomial move, and the curve y² = f(x) gets a singular point.
  roots: {
    height: 280, last: 214,
    desc: 'The real points of y² = (x² − 4)(x − a)(x − b)(x − c). The three roots a, b, c can be moved.',
    draw(fig) {
      const V = view(fig, 145, 130, 42, [0, 0], 3.2, 2.8); let r = [-1, 0, 1]; const change = () => { goals.update(); draw(); }, same = () => new Set(r).size, f = (/** @type {number} */ x) => poly(x, [-2, 2, ...r]);
      const kind = () => { const [a, b, c] = r; return a === c ? 'cusp' : a === b ? 'cross' : b === c ? 'point' : ''; };
      function draw() {
        fig.clear(); V.frame(); for (const Z of branches(f, [-2, ...r, 2], 3.2, 0.32)) V.path(Z, LINE); if (kind() === 'point') V.dot([r[1], 0], 5, 'blue');
        for (const x of [-2, 2]) V.dot([x, 0], 5, 'mute');
        ['a', 'b', 'c'].forEach((k, i) => V.drag(k, `the root ${k}`, [r[i], 0], { flat: true, step: 0.5, c: ['yellow', 'green', 'pink'][i], r: 9 - i, ok: (/** @type {Pt} */ z) => (i ? z[0] >= r[i - 1] : z[0] >= -1.5) && (i < 2 ? z[0] <= r[i + 1] : z[0] <= 1.5), say: (/** @type {Pt} */ z) => `x = ${num(z[0])}` }, (/** @type {Pt} */ z) => { r = r.map((x, j) => (j === i ? z[0] : x)); change(); }));
        const l = lines(fig, 312), k = kind(); l(40, `a = ${num(r[0])}`, bold('yellow')); l(64, `b = ${num(r[1])}`, bold('green')); l(88, `c = ${num(r[2])}`, bold('pink')); l(130, k ? 'not smooth:' : 'smooth', bold(k ? 'pink' : 'green')); if (k) l(154, { cusp: 'the curve has a sharp point', cross: 'the curve crosses itself', point: 'it has a single real point' }[k], bold('pink'));
      }
      const setup = () => { r = [-1, 0, 1]; }, now = () => (kind() ? { cusp: 'the curve has a sharp point.', cross: 'the curve crosses itself.', point: 'the curve has a single real point.' }[kind()] : 'the curve is smooth.');
      const goals = fig.goals({
        state: () => r,
        targets: [
          { goal: 'Make a curve that crosses itself.', setup, check: () => kind() === 'cross' || now(), hint: 'Two ovals, or an oval and a branch, must meet. The curve is there where $f\\ge0$.', why: 'Near the double root $a$ we have $f\\approx k(x-a)^2$ with $k\\gt0$. So the curve looks like the two lines $y=\\pm\\sqrt k\\,(x-a)$.' },
          { goal: 'Let one oval shrink to a single point.', setup, check: () => kind() === 'point' || now(), hint: 'An oval lies over an interval between two roots.', why: 'Now $f\\approx-k(x-b)^2$ near the double root. The two lines $y=\\pm i\\sqrt k\\,(x-b)$ are not real, but they cross too.' },
          { goal: 'Give two roots the same value, and keep the curve smooth.', setup, impossible: true, check: () => (same() === 3 ? 'the roots are different.' : now()), why: 'At a double root $e$ both derivatives of $y^2-f(x)$ are $0$: the derivative $2y$ because $y=0$, and the derivative $-f\'(e)$ because the root is double.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The divisor of a function on a curve of genus 2.
  divisor: {
    height: 280, last: 214,
    desc: 'The real points of y² = x(x² − 1)(x² − 4). At the five points on the x-axis and at infinity stands the order of the function that is chosen with the sliders.',
    draw(fig) {
      const V = view(fig, 145, 130, 42, [0, 0], 3.2, 2.8), S = ['a', 'b', 'c', 'm'].map((k, i) => fig.control(`di-${k}`, i ? 0 : 1)), O = ['a', 'b', 'c', 'm'].map((k) => fig.control(`di-${k}-v`)), E = [-2, -1, 0, 1, 2], k = () => S.map((s) => +s.value), o = () => orders(k()), change = () => { goals.update(); draw(); }; for (const s of S) s.addEventListener('input', change);
      const color = (/** @type {number} */ n) => (n > 0 ? 'green' : n < 0 ? 'pink' : 'mute'), curve = branches((x) => poly(x, E), E, 3.2, 0.5);
      function draw() {
        fig.clear(); O.forEach((x, i) => { x.textContent = num(k()[i]); }); V.frame(); for (const Z of curve) V.path(Z, LINE);
        E.forEach((e, i) => { const n = o()[i]; V.dot([e, 0], 6, color(n)); V.path([[e, -0.15], [e, -1.7]], { stroke: paint('line'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }); V.name([e, -2], num(n), color(n), -11, 5); });
        const l = lines(fig, 312); [...E.map((e) => `P${e < 0 ? '₋' : ''}${'₀₁₂'[Math.abs(e)]}`), 'P_∞'].forEach((s, i) => l(40 + 24 * i, `${s}:  ${num(o()[i])}`, bold(color(o()[i])))); l(196, `sum of the orders: ${num(o().reduce((s, x) => s + x, 0))}`);
      }
      const setup = () => S.forEach((s, i) => { s.value = i ? 0 : 1; }), now = () => `the orders are $${o().map((x) => tex(x)).join(',\\,')}$.`;
      const goals = fig.goals({
        state: () => k(),
        targets: [
          { goal: 'Find a function whose only pole is at infinity and has the order $4$.', setup, check: () => (o().slice(0, 5).every((x) => x >= 0) && o()[5] === -4) || now(), hint: 'Each factor $x-e$ gives a double pole at infinity.', why: 'For example $x(x-1)$. It has two double zeros on the axis.' },
          { goal: 'Find a function with simple zeros at $P_0$, $P_{-1}$, $P_{-2}$ and simple poles at the other three points.', setup, check: () => o().join() === '1,1,1,-1,-1,-1' || now(), hint: 'Start with $y$. It has a simple zero at all five points on the axis.', why: 'The function is $\\frac{y}{(x-1)(x-2)}$. So $P_0+P_{-1}+P_{-2}$ and $P_1+P_2+P_\\infty$ are linearly equivalent.' },
          { goal: 'Find a function with a simple zero at $P_0$, a simple pole at $P_1$, and nothing else.', setup, impossible: true, check: () => now(), why: 'The six orders of these functions are all even or all odd. And no other function on the curve does it: with one simple pole it would be an isomorphism of the curve with the projective line, as we will see.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which functions have a pole only at infinity?
  poles: {
    height: 240,
    desc: 'A row of eleven cells for the orders 0 to 10 of a pole at infinity. A cell shows the function with a pole of this order, if there is one. The cells up to n are green.',
    draw(fig) {
      const Q = fig.plane(290, 62, 1, 280, 52, true), G = fig.control('po-g', 2), N = fig.control('po-n', 2), og = fig.control('po-g-v'), on = fig.control('po-n-v'), g = () => +G.value, n = () => +N.value, L = () => ell(g(), n()), R = () => n() + 1 - g(), change = () => { goals.update(); draw(); }; for (const s of [G, N]) s.addEventListener('input', change);
      function draw() {
        fig.clear(); og.textContent = g(); on.textContent = n();
        for (let i = 0; i <= 10; i++) { const m = monomial(g(), i), X = -272 + i * 50, a = i <= n(); Q.path(corners(X, -14, 44, 44), { close: 1, stroke: paint(m && a ? 'green' : 'line'), 'stroke-width': m && a ? 2.5 : 1.5, fill: m && a ? wash('green', 20) : 'var(--inset)', ...(m ? {} : { 'stroke-dasharray': '4 4' }) }); if (m) Q.text([X + 22, 8], word(m[0], m[1]), a ? THICK : mid('mute'), 0, 5); Q.text([X + 22, -34], String(i), mid('mute'), 0, 5); }
        fig.write(290, 148, `y² = f(x) with deg f = ${2 * g() + 1}`); fig.write(290, 180, `ℓ(nP_∞) = ${L()}`, { ...THICK, ...mid('green') }); fig.write(290, 210, `n + 1 − g = ${num(R())}`, { ...THICK, ...mid(R() === L() ? 'green' : 'yellow') });
      }
      const setup = () => { G.value = 2; N.value = 2; }, now = () => `$\\ell(nP_\\infty)=${L()}$ and $n+1-g=${R()}$.`;
      const goals = fig.goals({
        state: () => [g(), n()],
        targets: [
          { goal: 'Genus $3$: find the largest $n$ for which $\\ell(nP_\\infty)$ and $n+1-g$ are different.', setup, check: () => (g() !== 3 ? 'choose the genus $3$.' : (n() === 4) || now()), hint: 'Try $n$ below and above $2g-2$.', why: 'It is $n=4=2g-2$. There are the functions $1,x,x^2$, but $n+1-g=2$.' },
          { goal: 'Genus $2$: find a pole of odd order.', setup, check: () => (g() !== 2 ? 'choose the genus $2$.' : (n() % 2 === 1 && monomial(2, n()) !== null) || 'no function has a pole of exactly this order.'), hint: 'Which function changes its sign when $y$ becomes $-y$?', why: 'The function $y$ has a pole of order $2g+1=5$, and $xy$ has one of order $7$. The orders $1$ and $3$ do not occur. There are exactly $g$ gaps.' },
          { goal: 'Find $n\\gt2g-2$ for which $\\ell(nP_\\infty)$ and $n+1-g$ are different.', setup, impossible: true, check: () => (n() <= 2 * g() - 2 ? '$n$ is at most $2g-2$.' : now()), why: 'All $g$ gaps lie below $2g$. If $n\\ge2g-1$, then the $n+1$ numbers $0,\\dots,n$ contain all of them, and $n+1-g$ numbers are left.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A divisor D and its partner K − D on a curve of genus 4.
  ladder: {
    height: 290, last: 262,
    desc: 'A chart for a curve of genus 4: the degree of a divisor D and the number ℓ(D). The blue dots are the pairs that occur on some curve. The partner K − D is pink.',
    draw(fig) {
      const G = 4, V = view(fig, 145, 135, 34, [3, 3], 3.7, 3.4); let z = /** @type {Pt} */ ([1, 0]); const change = () => { goals.update(); draw(); }, w = () => /** @type {Pt} */ ([2 * G - 2 - z[0], z[1] - z[0] + G - 1]), why = () => forbidden(G, z[0], z[1]);
      function draw() {
        fig.clear(); V.frame(); for (let d = 0; d <= 6; d++) for (let l = 0; l <= 5; l++) V.dot([d, l], forbidden(G, d, l) ? 1.8 : 5, forbidden(G, d, l) ? 'mute' : 'blue');
        const p = w(); if (!why()) { V.dot(p, 8, 'pink'); V.path([z, p], { stroke: paint('pink'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); }
        V.drag('D', 'the divisor D', z, { step: 1, ok: (/** @type {Pt} */ q) => q[0] >= 0 && q[0] <= 6 && q[1] >= 0 && q[1] <= 5, say: (/** @type {Pt} */ q) => `degree ${q[0]}, ℓ = ${q[1]}` }, (/** @type {Pt} */ q) => { z = q; change(); });
        const l = lines(fig, 312); l(40, 'D', bold('yellow')); l(64, `degree ${z[0]}, ℓ(D) = ${z[1]}`, bold('yellow')); l(106, 'K − D', bold('pink')); l(130, `degree ${p[0]}, ℓ(K − D) = ${num(p[1])}`, bold('pink')); const y = why(); l(172, y ? 'this does not occur:' : 'this occurs', bold(y ? 'pink' : 'green')); if (y) l(196, { partner: 'ℓ(K − D) is negative', zero: 'degree 0 gives at most 1', clifford: 'too many functions' }[y]);
        l(238, '→ degree,  ↑ ℓ', mid2());
      }
      const mid2 = () => ({ ...START, ...mid('mute') }), setup = () => { z = [1, 0]; }, now = () => `the degree is $${z[0]}$ and $\\ell(D)=${z[1]}$.`;
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a divisor with $\\ell(D)=2$ that has the same two numbers as its partner.', setup, check: () => (w()[0] === z[0] && z[1] === 2) || now(), hint: 'The degrees add up to $2g-2=6$.', why: 'The degree is $g-1=3$. Then Riemann–Roch says $\\ell(D)=\\ell(K-D)$. If no divisor of degree $2$ has $\\ell=2$, the functions of $L(D)$ give a map of degree $3$ to the projective line.' },
          { goal: 'Find the smallest degree with $\\ell(D)=2$ that occurs.', setup, check: () => (z[0] === 2 && z[1] === 2) || (why() ? 'this pair does not occur.' : now()), hint: 'A point at $\\ell=2$ must be blue.', why: 'The degree is $2$. This happens only on special curves. The partner is $(4,3)$.' },
          { goal: 'Find a divisor of degree $2$ with $\\ell(D)=3$ that occurs.', setup, impossible: true, check: () => (z[0] === 2 && z[1] === 3 ? 'this pair does not occur.' : now()), why: 'The theorem of Clifford, below, allows at most $\\frac d2+1=2$. A curve of genus $0$ has such a divisor, but no curve of higher genus.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines that meet a plane quartic.
  quartic: {
    height: 290, last: 190,
    desc: 'A smooth plane curve of degree 4 with four real ovals, and a line that can be moved. The common points are marked.',
    draw(fig) {
      const V = view(fig, 145, 140, 100, [0, 0], 1.3, 1.3), B = fig.control('qu-b', 5), ob = fig.control('qu-b-v'), O = oval(), turned = [0, 1, 2, 3].map((k) => O.map((z) => { let w = z; for (let i = 0; i < k; i++) w = [-w[1], w[0]]; return w; })); let way = 'flat';
      const change = () => { goals.update(); draw(); }, b = () => { const i = +B.value; return Math.sign(i) * OFFSETS[way][Math.abs(i)]; }, M = () => meet(way, b()), k = () => M().reduce((s, p) => s + p.m, 0), show = fig.choice('qu-w', () => way, (/** @type {string} */ v) => { way = v; change(); }); B.addEventListener('input', change);
      function draw() {
        show(); fig.clear(); ob.textContent = num(b()); V.frame(); for (const Z of turned) V.path(Z, LINE); V.line(way === 'flat' ? [0, 1] : [-1, 1], b(), { stroke: paint('yellow'), 'stroke-width': 2.5 }); for (const { z, m } of M()) V.dot(z, m > 1 ? 8 : 5.5, m > 1 ? 'green' : 'pink');
        const l = lines(fig, 312), two = M().filter((p) => p.m === 2).length; l(46, way === 'flat' ? `y = ${num(b())}` : `y = x ${b() < 0 ? '−' : '+'} ${num(Math.abs(b()))}`, bold('yellow')); l(94, `real points: ${M().length}`); if (two) l(118, M().length === 1 ? 'it counts twice' : two === M().length ? 'each of them counts twice' : `of these ${two} count${two === 1 ? 's' : ''} twice`, bold('green')); l(154, `not real: ${4 - k()}`, bold('mute')); l(178, 'together always 4');
      }
      const setup = () => { way = 'flat'; B.value = 5; }, now = () => `there ${M().length === 1 ? 'is $1$ real common point' : `are $${M().length}$ real common points`}.`;
      const goals = fig.goals({
        state: () => [way, +B.value],
        targets: [
          { goal: 'Find a line with four different real common points.', setup, check: () => M().length === 4 || now(), hint: 'Try a line that cuts through two ovals.', why: 'These four points are the zeros of one regular form. Every line gives such a form.' },
          { goal: 'Find a line that touches the curve at two different points.', setup, check: () => (M().length === 2 && M().every((p) => p.m === 2)) || (M().length === 2 ? 'the line crosses the curve at these two points.' : now()), hint: 'Move the line slowly from four common points to none.', why: 'Such a line is called a bitangent. The form has two double zeros. Over $\\mathbb C$ a smooth plane curve of degree $4$ has $28$ bitangents, if we count a line that touches with order $4$ too. On this curve all of them are real.' },
          { goal: 'Find a line with five common points.', setup, impossible: true, check: () => now(), why: 'On a line the equation of the curve becomes a polynomial of degree $4$ in one variable. It has four roots, if we count them with multiplicity and include the complex ones and the point at infinity.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The zeros of a regular form on a hyperelliptic curve.
  forms: {
    height: 280, last: 262,
    desc: 'The real points of y² = x(x² − 1)(x² − 4)(x² − 9), a curve of genus 3. Two numbers r and s on the x-axis can be moved. The zeros of the form (x − r)(x − s)dx/y are marked.',
    draw(fig) {
      const E = [-3, -2, -1, 0, 1, 2, 3], V = view(fig, 145, 130, 36, [0, 0], 3.75, 3.2), curve = branches((x) => poly(x, E), E, 3.75, 0.3); let r = [-1.5, 0.5]; const change = () => { goals.update(); draw(); }, Z = () => zerosOf(r[0], r[1], E), sum = () => Z().reduce((n, p) => n + p.points, 0);
      function draw() {
        fig.clear(); V.frame(); for (const C of curve) V.path(C, LINE); for (const p of Z()) if (p.real) { const y = 0.3 * Math.sqrt(poly(p.x, E)); if (y) V.path([[p.x, -y], [p.x, y]], { stroke: paint('green'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); for (const s of p.points === 1 ? [0] : [-y, y]) V.dot([p.x, s], p.points === 1 ? 14 : 6, 'green'); }
        ['r', 's'].forEach((k, i) => V.drag(k, `the number ${k}`, [r[i], 0], { flat: true, step: 0.5, c: i ? 'pink' : 'yellow', r: 9 - 2 * i, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 3, say: (/** @type {Pt} */ z) => `x = ${num(z[0])}` }, (/** @type {Pt} */ z) => { r = r.map((x, j) => (j === i ? z[0] : x)); change(); }));
        const l = lines(fig, 312); l(40, `r = ${num(r[0])}`, bold('yellow')); l(64, `s = ${num(r[1])}`, bold('pink')); let y = 106; l(y, 'zeros of the form', bold('green')); for (const p of Z()) { y += 24; l(y, `over x = ${num(p.x)}:`); y += 24; l(y, `${p.points === 1 ? '1 point' : p.real ? '2 real points' : '2 complex points'}, order ${p.order}`); } l(238, 'sum of the orders: 4');
      }
      const setup = () => { r = [-1.5, 0.5]; }, now = () => `the form has $${sum()}$ zeros${Z().every((p) => p.real) ? '' : ', not all of them real'}.`;
      const goals = fig.goals({
        state: () => r,
        targets: [
          { goal: 'Find a form with four different real zeros.', setup, check: () => (sum() === 4 && Z().every((p) => p.real)) || now(), hint: 'Over $r$ and $s$ there must be real points of the curve.', why: 'Each of the numbers $r$ and $s$ gives two points $(r,\\pm y)$ and $(s,\\pm y)$.' },
          { goal: 'Find a form with only one zero.', setup, check: () => sum() === 1 || now(), hint: 'Over which $x$ is there only one point?', why: 'If $r=s$ is a root of $f$, the only zero is the point $(r,0)$. Its order is $4=2g-2$.' },
          { goal: 'Find a form with a zero at a point $(x,y)$, $y\\ne0$, but none at $(x,-y)$.', setup, impossible: true, check: () => (Z().some((p) => p.points === 2) ? 'the zeros come in pairs.' : 'all zeros have $y=0$.'), why: 'Every regular form on this curve is $h(x)\\frac{dx}y$ with a polynomial $h$ of degree at most $2$. Whether $h(x)$ is $0$ does not depend on $y$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // y² = f(x) near infinity.
  infinity: {
    height: 290, last: 238,
    desc: 'Left: the real points of y² = f(x), where f has n different real roots. Right: the same curve near infinity, in the coordinates u = 1/x and v, for u between −1/2 and 1/2. This part is stretched.',
    draw(fig) {
      const A = view(fig, 74, 120, 25, [0, 0], 2.7, 3.6), C = view(fig, 220, 120, 45, [0, 0], 1.5, 2), N = fig.control('in-n', 3), on = fig.control('in-n-v'), n = () => +N.value, E = () => Array.from({ length: n() }, (_, i) => -2 + (4 * i) / (n() - 1)), change = () => { goals.update(); draw(); }, T = () => double(n()); N.addEventListener('input', change);
      function draw() {
        fig.clear(); on.textContent = n(); const e = E(), odd = n() % 2, f = (/** @type {number} */ x) => poly(x, e); let top = 0; for (let x = -2; x <= 2; x += 0.02) top = Math.max(top, f(x)); A.frame(); for (const Z of branches(f, e, 2.7, 2.2 / Math.sqrt(top))) A.path(Z, LINE); for (const x of e) A.dot([x, 0], 4.5, 'yellow');
        C.frame(); const h = (/** @type {number} */ u) => e.reduce((v, r) => v * (1 - (r * u) / 3), odd ? u : 1); if (odd) C.path([...range(0, 1, (t) => [1.5 * t * t, -Math.sqrt(Math.max(0, h(1.5 * t * t)))], 90).reverse(), ...range(0, 1, (t) => [1.5 * t * t, Math.sqrt(Math.max(0, h(1.5 * t * t)))], 90)], LINE); else for (const s of [-1, 1]) C.path(range(-1.5, 1.5, (u) => [u, s * Math.sqrt(h(u))]), LINE); for (const v of odd ? [0] : [-1, 1]) C.dot([0, v], 7, odd ? 'yellow' : 'green');
        A.P.text([0, -3.6], 'the curve', mid('mute'), 0, 18); C.P.text([0, -2], '|u| ≤ 1/2, stretched', mid('mute'), 0, 18); const l = lines(fig, 312), t = T(); l(40, `degree of f: ${n()}`); l(76, `over infinity: ${t.over} ${t.over === 1 ? 'point' : 'points'}`, bold(odd ? 'yellow' : 'green')); l(118, `branch points: ${n()}${odd ? ' + 1' : ''} = ${t.all}`, bold('yellow')); l(142, odd ? 'infinity is one of them' : 'infinity is none of them'); l(184, `genus ${t.all}/2 − 1 = ${t.g}`, BOLD);
      }
      const setup = () => { N.value = 3; }, now = () => `the genus is $${T().g}$, with $${T().over}$ ${T().over === 1 ? 'point' : 'points'} at infinity.`;
      const goals = fig.goals({
        state: () => [n()],
        targets: [
          { goal: 'Find a curve of genus $2$ with one point at infinity.', setup, check: () => (T().g === 2 && T().over === 1) || now(), hint: 'It needs six branch points. One of them is infinity.', why: 'The degree is $5$. Near infinity the curve looks like $v^2=u$, and over $u=0$ there is only one point.' },
          { goal: 'Find a curve of genus $3$ with two points at infinity.', setup, check: () => (T().g === 3 && T().over === 2) || now(), hint: 'All eight branch points are roots of $f$.', why: 'The degree is $8$. Near infinity $v^2$ is close to $1$, so $v$ is close to $1$ or to $-1$.' },
          { goal: 'Find a curve with an odd number of branch points.', setup, impossible: true, check: () => `there are $${T().all}$ branch points.`, why: 'If the number of roots is odd, infinity is a branch point too. The formula of Riemann and Hurwitz gives the same result: $2g-2=-4+b$ is even, so $b$ is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Curves on a surface of genus 3 are pinched to points.
  pinch: {
    height: 370,
    desc: 'A surface of genus 3 with six closed curves that can be pinched to points. Below it a graph: a dot for each piece, with its genus, and a line for each node.',
    draw(fig) {
      const P = fig.plane(290, 75, 1, 270, 66, true), Q = fig.plane(290, 218, 1, 270, 62, true); let cut = Array(6).fill(false); const change = () => { goals.update(); draw(); }, T = () => pinch(cut);
      const edge = (/** @type {number} */ x) => { const c = Math.abs(x) > 85 ? 170 : 0, q = Math.abs(x) - c; return Math.abs(x) > 170 ? 55 * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - 170) / 90) ** 2)) : 40 + 15 * Math.cos((q * Math.PI) / 85); };
      const bow = (/** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ y1) => range(0, Math.PI, (t) => [x + 7 * Math.sin(t), y0 + ((y1 - y0) * (1 - Math.cos(t))) / 2], 24), flat = (/** @type {number} */ x0, /** @type {number} */ x1) => bow(0, x0, x1).map(([a, b]) => /** @type {Pt} */ ([b, a]));
      /** @type {[Pt[], Pt[], string, Pt][]} */ const CURVES = [[flat(-260, -202), corners(-264, -22, 62, 44), 'left of the first hole', [-231, 0]], [bow(-85, -25, 25), corners(-107, -40, 44, 80), 'between the first and the second hole', [-85, 0]], [bow(0, 14, 55), corners(-26, 12, 52, 48), 'above the second hole', [0, 35]], [bow(0, -55, -14), corners(-26, -60, 52, 48), 'below the second hole', [0, -35]], [bow(85, -25, 25), corners(63, -40, 44, 80), 'between the second and the third hole', [85, 0]], [flat(202, 260), corners(202, -22, 62, 44), 'right of the third hole', [231, 0]]];
      function draw() {
        fig.clear(); const up = range(-260, 260, (x) => [x, edge(x)], 200); P.path([...up, ...up.map(([x, y]) => /** @type {Pt} */ ([x, -y])).reverse()], { close: 1, fill: wash('violet', 14), stroke: paint('violet'), 'stroke-width': 2.5 });
        for (const x of [-170, 0, 170]) P.path(range(0, 2 * Math.PI, (t) => [x + 32 * Math.cos(t), 14 * Math.sin(t)], 48), { close: 1, fill: 'var(--panel)', stroke: paint('violet'), 'stroke-width': 2.5 });
        CURVES.forEach(([Z, box, name, z], i) => { P.path(Z, { stroke: paint(cut[i] ? 'pink' : 'blue'), 'stroke-width': cut[i] ? 2 : 4, ...(cut[i] ? { 'stroke-dasharray': '3 4' } : {}) }); if (cut[i]) P.dot(z, 8, paint('pink')); P.tap('c' + i, `the curve ${name}: ${cut[i] ? 'pinched' : 'not pinched'}`, cut[i], box, () => { cut = cut.map((c, j) => (j === i ? !c : c)); change(); }); });
        const { pieces, nodes } = T(), at = pieces.map((p) => p.own.reduce((s, i) => s + [-165, -55, 55, 165][i], 0) / p.own.length), style = { stroke: paint('pink'), 'stroke-width': 2.5 };
        nodes.forEach(({ i, a, b }) => { if (a === b) { const t = [Math.PI, 0, Math.PI / 2, -Math.PI / 2, 0, 0][i], c = add([at[a], 0], pol(29, t)); Q.path(circle(c, 15, 40), style); } else if (i === 2 || i === 3) { const s = i === 2 ? 1 : -1, both = nodes.some((n) => n.i === 5 - i); Q.path(range(0, 1, (t) => [at[a] + (at[b] - at[a]) * t, both ? s * 90 * t * (1 - t) : 0], 30), style); } else Q.path([[at[a], 0], [at[b], 0]], style); });
        pieces.forEach((p, k) => { Q.path(circle([at[k], 0], 17, 40), { close: 1, fill: 'var(--panel)', stroke: paint('green'), 'stroke-width': 2.5 }); Q.text([at[k], 0], String(p.g), { ...THICK, ...mid('green') }, 0, 5); });
        fig.write(290, 306, `pieces: ${pieces.length}, nodes: ${nodes.length}`); fig.write(290, 332, `genus of the pieces: ${pieces.map((p) => p.g).join(', ')}`, { ...THICK, ...mid('green') }); fig.write(290, 358, `parameters left: 6 − ${nodes.length} = ${6 - nodes.length}`);
      }
      const setup = () => { cut = Array(6).fill(false); }, now = () => { const { pieces, nodes } = T(); return `there ${pieces.length === 1 ? 'is $1$ piece' : `are $${pieces.length}$ pieces`} with the genus $${pieces.map((p) => p.g).join(',\\,')}$, and $${nodes.length}$ ${nodes.length === 1 ? 'node' : 'nodes'}.`; };
      const goals = fig.goals({
        state: () => cut,
        targets: [
          { goal: 'Make two pieces of genus $1$ and $2$ that meet in one point.', setup, check: () => (T().nodes.length === 1 && T().pieces.length === 2) || now(), hint: 'Which curve cuts the surface into two parts?', why: 'The curve between two holes separates the surface. The genus of the two pieces adds up to $3$.' },
          { goal: 'Make a single piece of genus $0$.', setup, check: () => (T().pieces.length === 1 && T().pieces[0].g === 0) || now(), hint: 'Each hole must disappear, but the surface must not fall apart.', why: 'Three nodes, one for each hole. If we pull them apart, we get a sphere. So the piece is a sphere on which three pairs of points are glued together.' },
          { goal: 'Make all pieces have the genus $0$ with fewer than three nodes.', setup, impossible: true, check: () => now(), why: 'The genus is the sum of the genera of the pieces and the number of closed ways in the graph: $3=\\sum g_i+\\delta-\\nu+1$ for $\\delta$ nodes and $\\nu$ pieces. If all $g_i$ are $0$, then $\\delta=\\nu+2\\ge3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
