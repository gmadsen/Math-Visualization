// ABOUTME: The figures of the page on distributions and Sobolev spaces: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/sobolev-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';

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

/** The bump exp(1 − 1/(1 − x²)) on (−1, 1), with the value 1 at 0, and its derivative. @param {number} x */
export const bump = (x) => (Math.abs(x) < 1 - 1e-6 ? Math.exp(1 - 1 / (1 - x * x)) : 0);
/** @param {number} x */
export const slope = (x) => (Math.abs(x) < 1 - 1e-6 ? (bump(x) * -2 * x) / (1 - x * x) ** 2 : 0);
/** The integral of f from a to b, cut at 0 so that a jump or a corner there does no harm. @param {(x: number) => number} f @param {number} a @param {number} b */
export function integral(f, a, b, n = 2000) {
  const part = (/** @type {number} */ p, /** @type {number} */ q) => { const h = (q - p) / n; let t = 0; for (let i = 0; i < n; i++) t += f(p + (i + 0.5) * h); return t * h; };
  return a < 0 && b > 0 ? part(a, 0) + part(0, b) : part(a, b);
}
/** The smoothed functions |x| and step with their derivatives at x ≠ 0; ε = 0 gives the functions themselves. @param {string} k @param {number} e */
export function smoothed(k, e) {
  const r = (/** @type {number} */ x) => Math.sqrt(x * x + e * e);
  return k === 'abs' ? { f: r, d: (/** @type {number} */ x) => (r(x) ? x / r(x) : 0) } : { f: (/** @type {number} */ x) => (1 + (r(x) ? x / r(x) : 0)) / 2, d: (/** @type {number} */ x) => (e ? (e * e) / (2 * r(x) ** 3) : 0) };
}
/** Is the integral of r^s from 0 to 1 finite? */
const finite = (/** @type {number} */ s) => s > -1 + 1e-9;
/** For u = |x|^α on the unit ball of Rⁿ: are the integrals of |u|^p and |∇u|^p finite? @param {number} al @param {number} p @param {number} n */
export const power = (al, p, n) => ({ u: finite(al * p + n - 1), du: near(al, 0) || finite((al - 1) * p + n - 1) });
/** The inclusion of W^{k,p} in W^{l,q} on a good bounded domain of Rⁿ, with P = 6/p and Q = 6/q. @param {number} n @param {number} P @param {number} k @param {number} Q @param {number} l @returns {'compact' | 'edge' | 'same' | 'no'} */
export function inclusion(n, P, k, Q, l) {
  const a = 6 * k - n * P, b = 6 * l - n * Q;
  return l > k || b > a ? 'no' : l === k ? (P === Q ? 'same' : Q > P ? 'edge' : 'no') : b === a ? 'edge' : 'compact';
}
/** The integrals of v² and v'² for a broken line with the values v at equal distances over [0, 1]. @param {number[]} v */
export function norms(v) { const h = 1 / (v.length - 1); let a = 0, b = 0; for (let i = 1; i < v.length; i++) { a += (h / 3) * (v[i] ** 2 + v[i] * v[i - 1] + v[i - 1] ** 2); b += (v[i] - v[i - 1]) ** 2 / h; } return [a, b]; }
/** The area of the unit sphere times the potential of the charge 1 spread over the ball of radius e, at the distance r, and the share of the charge inside r. @param {number} n @param {number} e @param {number} r */
export function potential(n, e, r) {
  const far = r >= e, u = n === 1 ? (far ? r : (e + (r * r) / e) / 2) : n === 2 ? (far ? Math.log(r) : Math.log(e) + ((r * r) / (e * e) - 1) / 2) : far ? -1 / r : -(3 * e * e - r * r) / (2 * e ** 3);
  return { u, share: far ? 1 : (r / e) ** n };
}
/** The energy ½∫v'² − (load of v) of a broken line with the values v at 1/4, 1/2, 3/4; the load is 8 everywhere or 4 at the middle. @param {string} load @param {number[]} v */
export const energy = (load, v) => norms([0, ...v, 0])[1] / 2 - (load === 'even' ? 2 * (v[0] + v[1] + v[2]) : 4 * v[1]);
/** The best values. @type {Record<string, number[]>} */
export const BEST = { even: [0.75, 1, 0.75], point: [0.5, 1, 0.5] };

/** The box round (ox, oy), 2a wide and 2b high. @param {any} fig @param {number} cx @param {number} cy @param {number} u @param {Pt} o @param {number} a @param {number} b */
function view(fig, cx, cy, u, [ox, oy], a, b, P = fig.plane(cx, cy, u, a, b, true)) {
  const at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0] - ox, z[1] - oy]), inside = (/** @type {Pt} */ z) => Math.abs(z[0] - ox) <= a + 1e-9 && Math.abs(z[1] - oy) <= b + 1e-9;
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
  // A test function and two functionals.
  pair: {
    height: 300, last: 230,
    desc: 'A smooth bump φ with the height 1. The figure shows the number that a functional T gives for φ: the area under φ to the right of 0, or the value φ(0).',
    draw(fig) {
      const V = view(fig, 145, 130, 58, [0, 0], 2.4, 1.6), W = slider(fig, 'pa-w', 2, () => change()); let a = 1, k = 'step'; const change = () => { goals.update(); draw(); }, show = fig.choice('pa-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      const w = () => W.v / 4, phi = (/** @type {number} */ x) => bump((x - a) / w()), all = () => integral(phi, a - w(), a + w()), T = () => (k === 'step' ? (a + w() <= 0 ? 0 : integral(phi, Math.max(0, a - w()), a + w())) : phi(0));
      function draw() {
        show(); W.show(num(w())); fig.clear(); V.frame(); if (k === 'step' && a + w() > 0) { const from = Math.max(0, a - w()); V.region([[from, 0], ...range(from, a + w(), (x) => [x, phi(x)]), [a + w(), 0]], { stroke: 'none', fill: wash('green', 35) }); }
        V.path(range(-2.4, 2.4, (x) => [x, phi(x)], 600), { stroke: paint('blue'), 'stroke-width': 3 }); if (k === 'point') V.dot([0, phi(0)], 7, 'green'); V.drag('a', 'the centre of φ', [a, 0], { step: 0.25, flat: true, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 1.5, say: (/** @type {Pt} */ z) => num(z[0]) }, (/** @type {Pt} */ z) => { a = z[0]; change(); });
        const l = lines(fig, 312); l(54, 'the bump φ', bold('blue')); l(78, `centre ${num(a)}, half width ${num(w())}`); l(102, `area under φ: ${num(all(), 3)}`); l(146, k === 'step' ? 'T(φ) = area to the right of 0' : 'T(φ) = φ(0)', bold('green')); l(170, `T(φ) = ${num(T(), 3)}`, bold('green'));
      }
      const setup = (/** @type {string} */ q) => () => { k = q; a = 1; W.v = 2; }, not = (/** @type {string} */ q) => k !== q && 'choose the other functional.', now = () => `$T(\\varphi)=${tex(T(), 3)}$.`;
      const goals = fig.goals({
        state: () => [k, a, W.v],
        targets: [
          { goal: 'Take the area to the right of $0$. Make $T(\\varphi)$ equal to half of the area under $\\varphi$.', setup: setup('step'), check: () => not('step') || near(a, 0) || now(), hint: 'The bump is symmetric.', why: 'The number is $\\int H\\varphi\\,dx$, where $H$ is $0$ to the left of $0$ and $1$ to the right. So this functional comes from the function $H$.' },
          { goal: 'Take $T(\\varphi)=\\varphi(0)$. Make a bump with an area smaller than $0.5$ and $T(\\varphi)=1$.', setup: setup('point'), check: () => not('point') || (near(T(), 1) && all() < 0.5) || (near(T(), 1) ? 'the area is too large.' : now()), hint: 'Which point of the bump has the height $1$?', why: 'The value at one point does not notice how narrow the bump is.' },
          { goal: 'Take $T(\\varphi)=\\varphi(0)$. Put the centre at $0$ and make $T(\\varphi)$ smaller than $1$ by a narrow bump.', setup: setup('point'), impossible: true, check: () => not('point') || (near(a, 0) ? now() : 'the centre is not at $0$.'), why: 'The value stays $1$. For a function $f$ the numbers $\\int f\\varphi\\,dx$ would go to $0$, because the bumps live on smaller and smaller intervals. So no function gives this functional.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Corners and jumps under the integral.
  weak: {
    height: 350, last: 262,
    desc: 'Above: a function f, |x| or a step, or a smooth function close to it, and a bump φ. Below: the derivative of f at each point where it exists. The figure compares −∫fφ′ with ∫f′φ.',
    draw(fig) {
      const V = view(fig, 145, 92, 58, [0, 0.5], 2.4, 1.5), D = view(fig, 145, 262, 58, [0, 0], 2.4, 1.25), E = slider(fig, 'we-e', 0, () => change()); let a = 1, k = 'abs'; const change = () => { goals.update(); draw(); }, show = fig.choice('we-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      const e = () => [0, 0.1, 0.25, 0.5, 1][E.v], F = () => smoothed(k, e()), phi = (/** @type {number} */ x) => bump((x - a) / 0.75), left = () => +(-integral((x) => F().f(x) * slope((x - a) / 0.75) / 0.75, a - 0.75, a + 0.75)).toFixed(4) + 0, right = () => +integral((x) => F().d(x) * phi(x), a - 0.75, a + 0.75).toFixed(4) + 0;
      const both = (/** @type {any} */ v, /** @type {(x: number) => number} */ g, /** @type {string} */ c) => { const st = { stroke: paint(c), 'stroke-width': 3 }; if (e()) v.path(range(-2.4, 2.4, (x) => [x, g(x)], 960), st); else { v.path(range(-2.4, -1e-6, (x) => [x, g(x)]), st); v.path(range(1e-6, 2.4, (x) => [x, g(x)]), st); } };
      function draw() {
        show(); E.show(num(e())); fig.clear(); V.frame(); D.frame(); V.region([[a - 0.75, 0], ...range(a - 0.75, a + 0.75, (x) => [x, phi(x)]), [a + 0.75, 0]], { stroke: paint('yellow'), 'stroke-width': 1.5, fill: wash('yellow', 14) }); both(V, F().f, 'blue'); both(D, F().d, 'green');
        V.drag('a', 'the centre of φ', [a, 0], { step: 0.25, flat: true, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 1.5, say: (/** @type {Pt} */ z) => num(z[0]) }, (/** @type {Pt} */ z) => { a = z[0]; change(); });
        const l = lines(fig, 312), same = Math.abs(left() - right()) < 0.002; l(40, `f = ${k === 'abs' ? (e() ? '√(x² + ε²)' : '|x|') : e() ? 'a smooth step' : 'the step H'}`, bold('blue')); l(64, 'the bump φ', bold('yellow')); l(106, `−∫ f φ′ dx = ${num(left(), 3)}`); l(130, `∫ f′ φ dx = ${num(right(), 3)}`, bold('green')); l(172, same ? 'the numbers agree' : 'the numbers differ', bold(same ? 'mute' : 'pink'));
      }
      const setup = (/** @type {string} */ q) => () => { k = q; a = 1; E.v = 0; }, need = (/** @type {string} */ q) => (k !== q && 'choose the other function.') || (e() > 0 && 'put $\\varepsilon$ back to $0$.'), now = () => `the numbers are $${tex(left(), 3)}$ and $${tex(right(), 3)}$.`;
      const goals = fig.goals({
        state: () => [k, a, E.v],
        targets: [
          { goal: 'Take $f=|x|$, $\\varepsilon=0$. Make $-\\int f\\varphi\'\\,dx=0$.', setup: setup('abs'), check: () => need('abs') || Math.abs(left()) < 1e-3 || now(), hint: 'The derivative is $-1$ on one side and $1$ on the other side.', why: 'For the centre $0$ the two sides cancel. The number does not depend on a value of $f\'$ at the corner, because one point does not change an integral.' },
          { goal: 'Take the step, $\\varepsilon=0$. Find a bump for which the two numbers differ.', setup: setup('step'), check: () => need('step') || Math.abs(left() - right()) > 0.002 || now(), hint: 'The derivative of the step is $0$ at every point except $0$.', why: '$-\\int H\\varphi\'\\,dx=-\\int_0^\\infty\\varphi\'\\,dx=\\varphi(0)$. The derivative at the single points has lost the jump. The first number still knows it. For a small $\\varepsilon\\gt0$ the derivative is a high and narrow hill at $0$, and the numbers agree.' },
          { goal: 'Take $f=|x|$, $\\varepsilon=0$. Find a bump for which the two numbers differ.', setup: setup('abs'), impossible: true, check: () => need('abs') || now(), why: 'We integrate by parts on both sides of $0$. The boundary terms at $0$ are $f(0)\\varphi(0)$ with both signs, and they cancel, because $f$ has no jump. So a corner does no harm.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which powers of |x| have a derivative in L^p?
  power: {
    height: 290, last: 230,
    desc: 'The function u = |x|^α on the unit ball, as a function of the distance r from 0, and the function r^(n−1)|u′|^p, whose integral from 0 to 1 decides if ∇u is in L^p.',
    draw(fig) {
      const V = view(fig, 145, 130, 105, [0.5, 1], 0.62, 1.1), A = slider(fig, 'po-a', 2, () => change()), P = slider(fig, 'po-p', 2, () => change()); let n = 1; const change = () => { goals.update(); draw(); }, show = fig.choice('po-n', () => n, (/** @type {string} */ v) => { n = +v; change(); });
      const al = () => A.v / 4, p = () => P.v, R = () => power(al(), p(), n), g = (/** @type {number} */ r) => (near(al(), 0) ? 0 : Math.abs(al()) ** p() * r ** ((al() - 1) * p() + n - 1)), near0 = (/** @type {(r: number) => number} */ f) => range(0, 1, (t) => { const r = 1e-4 + (1 - 1e-4) * t ** 3; return /** @type {Pt} */ ([r, f(r)]); }, 500);
      function draw() {
        show(); A.show(num(al())); P.show(num(p())); fig.clear(); V.frame(); const G = near0(g).filter((z) => V.inside(z)); if (G.length > 1) V.region([[G[0][0], 0], ...G, [G[G.length - 1][0], 0]], { stroke: 'none', fill: wash(R().du ? 'green' : 'pink', 22) }); V.path(near0(g), { stroke: paint(R().du ? 'green' : 'pink'), 'stroke-width': 2 }); V.path(near0((r) => r ** al()), { stroke: paint('blue'), 'stroke-width': 3 });
        const l = lines(fig, 312), yes = (/** @type {boolean} */ b) => (b ? 'finite' : 'infinite'); l(54, `u = |x|^{${num(al())}}`, bold('blue')); l(78, al() < 0 ? 'u is not bounded' : 'u is bounded'); l(120, `∫ |u|^p: ${yes(R().u)}`, { ...START, ...mid(R().u ? 'green' : 'pink') }); l(146, `∫ |∇u|^p: ${yes(R().du)}`, bold(R().du ? 'green' : 'pink')); l(188, R().u && R().du ? 'u is in W^{1,p}' : 'u is not in W^{1,p}', BOLD);
      }
      const setup = (/** @type {number} */ a, /** @type {number} */ q, /** @type {number} */ m) => () => { A.v = a; P.v = q; n = m; }, inW = () => R().u && R().du, now = () => `$u$ is ${al() < 0 ? 'not bounded' : 'bounded'} and ${inW() ? 'lies' : 'does not lie'} in $W^{1,p}$.`;
      const goals = fig.goals({
        state: () => [A.v, P.v, n],
        targets: [
          { goal: 'Take $n=1$ and $p=2$. Find a power $\\alpha\\gt0$ for which $u$ is not in $W^{1,2}$.', setup: setup(4, 2, 1), check: () => (n !== 1 && 'choose $n=1$.') || (p() !== 2 && 'choose $p=2$.') || (al() > 0 && !inW()) || now(), hint: 'The graph must be steep at $0$.', why: 'For $\\alpha=\\frac12$ we have $|u\'|^2=\\frac14r^{-1}$, and its integral is infinite. The integral of $r^s$ from $0$ to $1$ is finite exactly for $s\\gt-1$.' },
          { goal: 'Find a function in $W^{1,2}$ that is not bounded.', setup: setup(2, 2, 1), check: () => (p() !== 2 && 'choose $p=2$.') || (al() < 0 && inW()) || now(), hint: 'We need $\\alpha\\lt0$. Try a larger dimension.', why: 'In dimension $3$ the function $|x|^{-1/4}$ works: $(\\alpha-1)p+n-1=-\\frac12\\gt-1$. The factor $r^{n-1}$ comes from the area of the sphere of radius $r$. It is small near $0$.' },
          { goal: 'Take $n=2$ and $p\\ge2$. Find such a function that is not bounded and lies in $W^{1,p}$.', setup: setup(2, 2, 2), impossible: true, check: () => (n !== 2 && 'choose $n=2$.') || (p() < 2 && 'choose $p\\ge2$.') || now(), why: 'For $\\alpha\\lt0$ and $p\\ge n$ we get $(\\alpha-1)p+n-1\\lt-p+n-1\\le-1$. So no negative power works. For $p\\gt n$ this is true for all functions, as we will see in the next section.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The diagram of the Sobolev inclusions.
  embed: {
    height: 330, last: 238,
    desc: 'A diagram of Sobolev spaces: 1/p from left to right and the number k of derivatives upwards. The yellow point is the space W^{k,p}. The green points are the spaces that contain it with a compact inclusion, the blue points those that contain it without this property.',
    draw(fig) {
      const P = fig.plane(150, 150, 1, 125, 120, true); let n = 3, /** @type {Pt} */ s = [3, 1], /** @type {Pt} */ t = [3, 0]; const change = () => { goals.update(); draw(); }, show = fig.choice('em-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), at = (/** @type {Pt} */ [x, k]) => /** @type {Pt} */ ([-125 + 34 * x + 12, -80 + 56 * k]), I = () => inclusion(n, s[0], s[1], t[0], t[1]);
      const from = (/** @type {Pt} */ z) => /** @type {Pt} */ ([Math.round((z[0] + 113) / 34), Math.round((z[1] + 80) / 56)]), ok = (/** @type {Pt} */ w) => w[0] >= 1 && w[0] <= 6 && w[1] >= 0 && w[1] <= 3, name = (/** @type {Pt} */ [x, k]) => (k ? `W^{${k},${num(6 / x)}}` : `L^{${num(6 / x)}}`), exact = (/** @type {number} */ x) => (6 % x ? (x === 4 ? '3/2' : '6/5') : `${6 / x}`), full = (/** @type {Pt} */ [x, k]) => (k ? `W^{${k},${exact(x)}}` : `L^{${exact(x)}}`), num1 = (/** @type {Pt} */ [x, k]) => (6 * k - n * x) / 6;
      function draw() {
        show(); fig.clear(); P.path([at([0, 0]), at([6.4, 0])], { stroke: paint('mute'), 'stroke-width': 1 }); P.path([at([0, 0]), at([0, 3.3])], { stroke: paint('mute'), 'stroke-width': 1 });
        const /** @type {Pt[]} */ L = []; for (let x = 0; x <= 6; x += 0.05) { const k = s[1] - (n * (s[0] - x)) / 6; if (k >= 0 && k <= s[1] + 1e-9) L.push(at([x, k])); } if (L.length > 1) P.path(L, { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' });
        for (let k = 0; k <= 3; k++) { P.text(at([0, k]), `${k}`, { 'font-size': 13, ...mid('mute') }, -9, 5); for (let x = 1; x <= 6; x++) { const i = inclusion(n, s[0], s[1], x, k); P.dot(at([x, k]), i === 'no' ? 3 : 6, paint(i === 'no' ? 'mute' : i === 'compact' ? 'green' : 'blue')); } } for (let x = 1; x <= 6; x++) P.text(at([x, 0]), exact(x), { 'font-size': 13, ...mid('mute') }, 0, 24);
        const grab = (/** @type {string} */ key, /** @type {string} */ label, /** @type {Pt} */ z, /** @type {string} */ c, /** @type {(w: Pt) => void} */ set) => P.drag(key, label, at(z), { step: 1, r: 9, color: paint(c), say: (/** @type {Pt} */ w) => name(from(w)), ok: (/** @type {Pt} */ w) => ok(from(w)), by: (/** @type {Pt} */ d) => { const w = /** @type {Pt} */ ([z[0] + d[0], z[1] + d[1]]); return at(ok(w) ? w : z); } }, (/** @type {Pt} */ w) => { const q = from(w); if (q[0] === z[0] && q[1] === z[1]) return; set(q); change(); });
        grab('t', 'the larger space', t, 'pink', (w) => { t = w; }); grab('s', 'the space W^{k,p}', s, 'yellow', (w) => { s = w; });
        const l = lines(fig, 312), i = I(); l(40, `yellow: ${full(s)}`, bold('yellow')); l(64, `k − n/p = ${num(num1(s))}`); l(100, `pink: ${full(t)}`, bold('pink')); l(124, `l − n/q = ${num(num1(t))}`); l(166, i === 'no' ? 'not contained' : i === 'same' ? 'the same space' : 'yellow ⊂ pink', bold(i === 'no' ? 'pink' : 'green')); l(190, i === 'compact' ? 'and the inclusion is compact' : i === 'edge' ? 'but not compact' : ''); l(226, '→ 1/p (numbers: p), ↑ k', { ...START, 'font-size': 13, ...mid('mute') });
      }
      const setup = (/** @type {number} */ m) => () => { n = m; s = [3, 1]; t = [3, 0]; }, now = () => ({ no: 'the yellow space is not contained in the pink one.', same: 'the two spaces are the same.', edge: 'the inclusion holds, but it is not compact.', compact: 'the inclusion holds and is compact.' })[I()];
      const goals = fig.goals({
        state: () => [n, s, t],
        targets: [
          { goal: 'Take $n=3$. Find the largest $q$ with $W^{1,2}\\subset L^q$.', setup: setup(3), check: () => (n !== 3 && 'choose $n=3$.') || ((s[0] !== 3 || s[1] !== 1) && 'put the yellow point back to $W^{1,2}$.') || (t[0] === 1 && t[1] === 0) || now(), hint: 'Move the pink point to the left on the lowest line.', why: 'The number $k-\\frac np=1-\\frac32=-\\frac12$ must be at least $0-\\frac3q$. This gives $q\\le6$. We have paid one derivative and got a better exponent.' },
          { goal: 'Take $n=2$. Find an inclusion of $W^{2,p}$ in $W^{1,q}$ with $q\\gt p$ that is not compact.', setup: setup(2), check: () => (n !== 2 && 'choose $n=2$.') || (s[1] === 2 && t[1] === 1 && t[0] < s[0] && I() === 'edge') || (s[1] !== 2 ? 'the yellow point must have $k=2$.' : t[1] !== 1 ? 'the pink point must have one derivative.' : now()), hint: 'The pink point must lie on the dashed line.', why: 'On the dashed line both numbers are equal. Here a bump can become narrower and higher without a change of the two norms, and such a sequence has no limit in the larger space.' },
          { goal: 'Find an inclusion of the yellow space in a space with more derivatives.', setup: setup(3), impossible: true, check: () => (t[1] > s[1] ? now() : 'the pink point must lie higher than the yellow one.'), why: 'We can take a function with exactly $k$ derivatives in $L^p$, for example with a corner or a jump in the last one. A better exponent never gives a new derivative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Why a boundary value needs a derivative.
  trace: {
    height: 300, last: 190,
    desc: 'A broken line v on [0, 1] with v(0) = 1 and v(1) = 0. The figure computes the integrals of v² and of v′².',
    draw(fig) {
      const V = view(fig, 145, 130, 200, [0.5, 0.5], 0.6, 0.58); let /** @type {number[]} */ v = [1, 1, 1]; const change = () => { goals.update(); draw(); }, N = () => norms([1, ...v, 0]);
      function draw() {
        fig.clear(); V.frame(); const Z = /** @type {Pt[]} */ ([[0, 1], ...v.map((y, i) => [(i + 1) / 4, y]), [1, 0]]); V.region([[0, 0], ...Z.slice(0, 4), [1, 0]], { stroke: 'none', fill: wash('blue', 14) }); V.path(Z, { stroke: paint('blue'), 'stroke-width': 3 }); V.dot([0, 1], 6, 'pink'); V.dot([1, 0], 5, 'blue');
        v.forEach((y, i) => V.drag('v' + i, `the value at ${i + 1}/4`, [(i + 1) / 4, y], { step: [0.25, 0.1], vert: true, r: 8, ok: (/** @type {Pt} */ z) => z[1] > -0.01 && z[1] < 1.01, say: (/** @type {Pt} */ z) => num(z[1]) }, (/** @type {Pt} */ z) => { v = v.map((x, j) => (j === i ? +z[1].toFixed(1) + 0 : x)); change(); }));
        const l = lines(fig, 312), [a, b] = N(); l(60, 'v(0) = 1', bold('pink')); l(100, `A = ∫ v² dx = ${num(a, 3)}`, BOLD); l(126, `B = ∫ v′² dx = ${num(b, 2)}`, BOLD); l(166, `4AB = ${num(4 * a * b, 2)}`);
      }
      const setup = () => { v = [1, 1, 1]; }, now = () => `$A=${tex(N()[0], 3)}$ and $B=${tex(N()[1])}$.`;
      const goals = fig.goals({
        state: () => [v],
        targets: [
          { goal: 'Make $A$ smaller than $0.12$.', setup, check: () => N()[0] < 0.12 || now(), hint: 'Move the points down.', why: 'With more points we could make $A$ as small as we like, although $v(0)=1$. So the integral of $v^2$ does not control the value at the end.' },
          { goal: 'Make $B$ smaller than $1.1$.', setup, check: () => N()[1] < 1.1 || now(), hint: 'Avoid steep parts.', why: 'The straight line has $B=1$, and this is the smallest value, because $1=\\bigl(\\int v\'\\,dx\\bigr)^2\\le\\int v\'^2\\,dx$.' },
          { goal: 'Make $A$ smaller than $0.2$ and at the same time $B$ smaller than $1.2$.', setup, impossible: true, check: () => now(), why: '$1=v(0)^2=-\\int_0^12vv\'\\,dx\\le2\\sqrt{A}\\sqrt{B}$, so $4AB\\ge1$. But $4\\cdot0.2\\cdot1.2=0.96$. A small $A$ costs a large $B$. Both integrals together control the value at the end.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The potential of a charge.
  charge: {
    height: 300, last: 232,
    desc: 'The potential of the charge 1 that is spread evenly over the ball with radius ε, along a line through the centre, and dashed the potential of a point charge. A sphere of radius r shows how much of the charge is inside.',
    draw(fig) {
      const low = view(fig, 145, 130, 50, [0, -1], 2.7, 2.2), high = view(fig, 145, 130, 50, [0, 1], 2.7, 2.2, low.P), E = slider(fig, 'ch-e', 4, () => change()), R = slider(fig, 'ch-r', 2, () => change()); let n = 3; const change = () => { goals.update(); draw(); }, show = fig.choice('ch-n', () => n, (/** @type {string} */ v) => { n = +v; change(); }), e = () => E.v / 4, r = () => R.v / 4, O = () => potential(n, e(), r());
      function draw() {
        show(); E.show(num(e())); R.show(num(r())); fig.clear(); const V = n === 1 ? high : low, lo = n === 1 ? -1.2 : -3.2, hi = lo + 4.4; V.frame(); V.region([[-e(), lo], [e(), lo], [e(), hi], [-e(), hi]], { stroke: 'none', fill: wash('yellow', 14) }); for (const x of [-r(), r()]) V.path([[x, lo], [x, hi]], { stroke: paint('green'), 'stroke-width': 2 }); if (n > 1) for (const q of [-1, 1]) V.path(range(0.05, 2.7, (x) => [q * x, potential(n, 0, x).u], 500), { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }); else V.path(range(-2.7, 2.7, (x) => [x, Math.abs(x)], 540), { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' });
        V.path(range(-2.7, 2.7, (x) => [x, potential(n, e(), Math.abs(x)).u], 540), { stroke: paint('blue'), 'stroke-width': 3 });
        const l = lines(fig, 312), o = O(), p = potential(n, 0, r()); l(40, `the ball of radius ε = ${num(e())}`, bold('yellow')); l(64, `the sphere of radius r = ${num(r())}`, bold('green')); l(106, `charge inside the sphere: ${num(o.share, 3)}`); l(148, 'at the distance r, times ω:'); l(172, `potential of the ball: ${num(o.u, 3)}`, bold('blue')); l(196, `of a point charge: ${num(p.u, 3)}`, { ...START, ...mid('mute') });
      }
      const setup = () => { n = 3; E.v = 4; R.v = 2; }, same = () => near(O().u, potential(n, 0, r()).u), now = () => `the charge inside is $${tex(O().share, 3)}$, and the potentials are ${same() ? 'equal' : 'different'}.`;
      const goals = fig.goals({
        state: () => [n, E.v, R.v],
        targets: [
          { goal: 'Take $n=3$. Make the two potentials equal at the distance $r$.', setup, check: () => (n !== 3 && 'choose $n=3$.') || same() || now(), hint: 'The sphere must contain all of the charge.', why: 'Outside of the ball the potential knows only the total charge. So for $\\varepsilon\\to0$ the potentials go to $E$, and the density of the charge goes to $\\delta_0$.' },
          { goal: 'Take $n=3$. Find a sphere that contains $\\frac18$ of the charge, with $\\varepsilon\\ne1$.', setup, check: () => (n !== 3 && 'choose $n=3$.') || (near(O().share, 0.125) && !near(e(), 1)) || (near(e(), 1) ? '$\\varepsilon=1$.' : now()), hint: 'The volume of a ball grows with $r^3$.', why: 'For $r=\\frac\\varepsilon2$ the smaller ball has $\\frac18$ of the volume. The slope of the potential at $r$ is the charge inside, divided by the area of the sphere.' },
          { goal: 'Find a sphere with $r\\ge\\varepsilon$ on which the two potentials are different.', setup, impossible: true, check: () => (r() < e() ? 'here $r\\lt\\varepsilon$.' : now()), why: 'By the theorem of Gauss the slope at $r$ is the charge inside divided by the area of the sphere. For $r\\ge\\varepsilon$ the charge inside is always $1$, so both potentials have the same slope. We choose the constant so that they agree.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The energy of a loaded string.
  energy: {
    height: 300, last: 230,
    desc: 'A string over [0, 1], fixed at both ends, as a broken line v with three points. The figure computes the energy J(v) for a load that is spread evenly or hangs at the middle.',
    draw(fig) {
      const V = view(fig, 145, 130, 105, [0.5, 1], 0.62, 1.1); let k = 'even', /** @type {number[]} */ v = [0.5, 0.5, 0.5]; const change = () => { goals.update(); draw(); }, show = fig.choice('en-k', () => k, (/** @type {string} */ q) => { k = q; change(); }), J = () => energy(k, v), B = () => norms([0, ...v, 0])[1], best = () => energy(k, BEST[k]);
      function draw() {
        show(); fig.clear(); V.frame(); const Z = /** @type {Pt[]} */ ([[0, 0], ...v.map((y, i) => [(i + 1) / 4, y]), [1, 0]]); V.path(Z, { stroke: paint('blue'), 'stroke-width': 3 }); for (const x of [0, 1]) V.dot([x, 0], 5, 'blue');
        v.forEach((y, i) => V.drag('v' + i, `the value at ${i + 1}/4`, [(i + 1) / 4, y], { step: 0.25, vert: true, r: 8, ok: (/** @type {Pt} */ z) => z[1] > -0.01 && z[1] < 2.01, say: (/** @type {Pt} */ z) => num(z[1]) }, (/** @type {Pt} */ z) => { v = v.map((x, j) => (j === i ? z[1] : x)); change(); }));
        const l = lines(fig, 312); l(54, k === 'even' ? 'load 8 at every point' : 'load 4 at the middle', bold('yellow')); l(96, `½ ∫ v′² dx = ${num(B() / 2, 3)}`); l(120, `work of the load: ${num(B() / 2 - J(), 3)}`); l(162, `J(v) = ${num(J(), 3)}`, bold(near(J(), best()) ? 'green' : 'blue'));
      }
      const setup = (/** @type {string} */ q) => () => { k = q; v = [0.5, 0.5, 0.5]; }, need = (/** @type {string} */ q) => k !== q && 'choose the other load.', now = () => `$J(v)=${tex(J(), 3)}$.`;
      const goals = fig.goals({
        state: () => [k, v],
        targets: [
          { goal: 'Take the even load. Make $J(v)=-2.5$.', setup: setup('even'), check: () => need('even') || near(J(), -2.5) || now(), hint: 'The solution is a parabola with the height $1$.', why: 'The three points lie on $u=4x(1-x)$, and this is the solution of $-u\'\'=8$. With more points the smallest energy goes to $-\\frac83$.' },
          { goal: 'Take the load at the middle. Make $J(v)$ as small as possible.', setup: setup('point'), check: () => need('point') || near(J(), -2) || now(), hint: 'Between the ends and the middle there is no load. What is the shape of the string there?', why: 'The string is straight on both sides, and $J=-2$. Here the right side of the equation is $4\\delta_{1/2}$, which is no function. The energy still makes sense, because the value at a point is continuous on $H^1$ in dimension $1$.' },
          { goal: 'Take the load at the middle. Make $J(v)$ smaller than $-2$.', setup: setup('point'), impossible: true, check: () => need('point') || now(), why: 'Let $u$ be the solution. For $v=u+w$ we get $J(v)=J(u)+\\frac12\\int w\'^2dx$, because the terms with one $w$ cancel by the weak equation. So $J(v)\\ge J(u)$, with equality only for $w=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
