// ABOUTME: The figures of the page on harmonic analysis: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/harmonic-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';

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

const PI = Math.PI, range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Two functions of period 1 and the sum of the first m terms of their Fourier series. @type {Record<string, { f: (x: number) => number, sum: (x: number, m: number) => number }>} */
export const PERIODIC = {
  jump: { f: (x) => Math.sign(x), sum: (x, m) => { let s = 0; for (let k = 1; k < 2 * m; k += 2) s += Math.sin(2 * PI * k * x) / k; return (4 / PI) * s; } },
  tent: { f: (x) => 1 - 4 * Math.abs(x), sum: (x, m) => { let s = 0; for (let k = 1; k < 2 * m; k += 2) s += Math.cos(2 * PI * k * x) / (k * k); return (8 / PI ** 2) * s; } },
};
/** The first maximum of the sum to the right of the jump, and the largest distance from the tent. @param {number} m */
export const peak = (m) => ({ x: 1 / (4 * m), y: PERIODIC.jump.sum(1 / (4 * m), m), off: 1 - PERIODIC.tent.sum(0, m) });
const sinc = (/** @type {number} */ x) => (Math.abs(x) < 1e-12 ? 1 : Math.sin(PI * x) / (PI * x));
/** A box and a tent on [−a, a] with their Fourier transforms. @type {Record<string, { f: (x: number, a: number) => number, hat: (s: number, a: number) => number }>} */
export const BUMPS = {
  box: { f: (x, a) => +(Math.abs(x) <= a), hat: (s, a) => 2 * a * sinc(2 * a * s) },
  tent: { f: (x, a) => Math.max(0, 1 - Math.abs(x) / a), hat: (s, a) => a * sinc(a * s) ** 2 },
};
/** The convolution of the boxes of width a and b round 0, both of height 1. @param {number} x @param {number} a @param {number} b */
export const overlap = (x, a, b) => Math.max(0, Math.min(a / 2, x + b / 2) - Math.max(-a / 2, x - b / 2));
/** The Fourier transforms of a box on [−1/2, 1/2], of exp(−2π|x|) and of exp(−πx²). `power` is the largest k for which s^k times it is bounded. @type {Record<string, { name: string, hat: (s: number) => number, power: number, kind: string }>} */
export const DECAY = {
  box: { name: 'box', hat: sinc, power: 1, kind: 'f has jumps' }, corner: { name: 'e^{−2π|x|}', hat: (s) => 1 / (PI * (1 + s * s)), power: 2, kind: 'f has a corner' }, gauss: { name: 'e^{−πx²}', hat: (s) => Math.exp(-PI * s * s), power: Infinity, kind: 'f is smooth' },
};
/** Functions of width w with the spreads of |f|² and of |f^|². @type {Record<string, { f: (x: number) => number, hat: (s: number) => number, dx: number, ds: number }>} */
export const SPREAD = {
  gauss: { f: (x) => Math.exp(-PI * x * x), hat: (s) => Math.exp(-PI * s * s), dx: 1 / Math.sqrt(4 * PI), ds: 1 / Math.sqrt(4 * PI) },
  tent: { f: (x) => Math.max(0, 1 - Math.abs(x)), hat: (s) => sinc(s) ** 2, dx: Math.sqrt(0.1), ds: Math.sqrt(3) / (2 * PI) },
  wave: { f: (x) => Math.sqrt(2 * PI * Math.E) * x * Math.exp(-PI * x * x), hat: (s) => Math.sqrt(2 * PI * Math.E) * s * Math.exp(-PI * s * s), dx: Math.sqrt(3 / (4 * PI)), ds: Math.sqrt(3 / (4 * PI)) },
};
/** The sum of exp(−πtn²) over all whole n, and the same sum on the other side of Poisson's formula, with `terms` numbers on each side of 0. @param {number} t @param {number} [terms] */
export const theta = (t, terms = 40) => { const s = (/** @type {number} */ u) => { let v = 1; for (let n = 1; n <= terms; n++) v += 2 * Math.exp(-PI * u * n * n); return v; }; return [s(t), s(1 / t) / Math.sqrt(t)]; };
/** The error function, by its series or, for large x, by its continued fraction. @param {number} x @returns {number} */
export function erf(x) { if (x < 0) return -erf(-x); if (x > 2.5) { let c = 0; for (let k = 40; k > 0; k--) c = k / 2 / (x + c); return 1 - Math.exp(-x * x) / (Math.sqrt(PI) * (x + c)); } let s = x, t = x; for (let n = 1; n < 60; n++) { t *= (-x * x) / n; s += t / (2 * n + 1); } return (2 / Math.sqrt(PI)) * s; }
/** Where the temperature is 1 at the time 0; it is 0 elsewhere. @type {Record<string, Pt[]>} */
export const WARM = { one: [[-1, 1]], two: [[-2, -1], [1, 2]] };
/** The temperature at the time t. @param {string} k @param {number} x @param {number} t */
export const heat = (k, x, t) => WARM[k].reduce((s, [a, b]) => s + (t ? (erf((x - a) / Math.sqrt(4 * t)) - erf((x - b) / Math.sqrt(4 * t))) / 2 : +(x > a && x < b)), 0);
/** The number of maxima of the temperature at the time t. @param {string} k @param {number} t */
export const tops = (k, t) => { if (!t) return WARM[k].length; const v = range(-4, 4, 400).map((x) => heat(k, x, t)); return v.filter((y, i) => i && i < 400 && y > v[i - 1] + 1e-12 && y >= v[i + 1]).length; };
/** The different values of the character j ↦ exp(2πijk/n) as exponents j k mod n. @param {number} n @param {number} k */
export const values = (n, k) => [...new Set(Array.from({ length: n }, (_, j) => (j * k) % n))];

/** A chart in a plane of pixels: the box from (l, b) with the size w × h shows x0 ≤ x ≤ x1 and y0 ≤ y ≤ y1. @param {any} P @param {number[]} box @param {Pt} X @param {Pt} Y */
function chart(P, [l, b, w, h], [x0, x1], [y0, y1]) {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([l + ((x - x0) / (x1 - x0)) * w, b + ((y - y0) / (y1 - y0)) * h]);
  const cut = (/** @type {Pt} */ [x, y], /** @type {Pt} */ [u, v]) => { const c = v > y1 ? y1 : v < y0 ? y0 : v, t = Math.abs(v - y) < 1e-12 ? 0 : (c - y) / (v - y); return at(x + t * (u - x), c); };
  return {
    at,
    /** The frame with the numbers xs below it and ys on its left. @param {number[]} xs @param {number[]} ys */
    frame(xs, ys) { P.path(corners(l, b, w, h), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (const x of xs) { P.path([at(x, y0), at(x, y1)], { stroke: paint(x ? 'line' : 'mute'), 'stroke-width': x ? 0.7 : 1 }); P.text([at(x, y0)[0], b], num(x), { ...mid('mute'), 'font-size': 12 }, 0, 14); } for (const y of ys) { P.path([at(x0, y), at(x1, y)], { stroke: paint(y ? 'line' : 'mute'), 'stroke-width': y ? 0.7 : 1 }); P.text([l, at(x0, y)[1]], num(y), { ...mid('mute'), 'font-size': 12 }, -12, 4); } },
    /** The graph of f, cut off at the frame. @param {(x: number) => number} f @param {any} style @param {Pt} [part] */
    graph(f, style, [a, c] = [x0, x1]) { const Z = range(a, c, 480).map((x) => /** @type {Pt} */ ([x, f(x)])), ok = (/** @type {Pt} */ z) => z[1] >= y0 - 1e-9 && z[1] <= y1 + 1e-9; /** @type {Pt[]} */ let run = []; Z.forEach((z, i) => { if (ok(z)) { if (!run.length && i && !ok(Z[i - 1])) run.push(cut(z, Z[i - 1])); run.push(at(...z)); } else { if (run.length) run.push(cut(Z[i - 1], z)); if (run.length > 1) P.path(run, style); run = []; } }); if (run.length > 1) P.path(run, style); },
    /** The area between the graph of f and the axis over [a, c]. @param {(x: number) => number} f @param {Pt} part @param {any} style */
    area(f, [a, c], style) { P.path([at(a, 0), ...range(a, c, 240).map((x) => at(x, f(x))), at(c, 0)], { close: 1, ...style }); },
  };
}
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // The sum of the first terms of a Fourier series, near a jump or a corner.
  series: {
    height: 300, last: 246,
    desc: 'One period of a function in grey and the sum of the first m terms of its Fourier series in blue. The pink point is the first maximum to the right of the jump, or the point with the largest error.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = chart(P, [-116, -100, 244, 220], [-0.5, 0.5], [-1.4, 1.4]), M = slider(fig, 'se-m', 1, () => change()); let k = 'jump'; const change = () => { goals.update(); draw(); }, show = fig.choice('se-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        show(); M.show(M.v); fig.clear(); C.frame([-0.5, 0, 0.5], [-1, 0, 1]); const m = M.v, q = peak(m), g = { stroke: paint('mute'), 'stroke-width': 3 }, F = PERIODIC[k]; if (k === 'jump') { C.graph(() => -1, g, [-0.5, 0]); C.graph(() => 1, g, [0, 0.5]); } else C.graph(F.f, g);
        C.graph((x) => F.sum(x, m), { stroke: paint('blue'), 'stroke-width': 2.5 }); P.dot(k === 'jump' ? C.at(q.x, q.y) : C.at(0, 1 - q.off), 6, paint('pink'));
        const l = lines(fig, 312); l(48, `${m} term${m > 1 ? 's' : ''}`, bold('blue')); l(72, k === 'jump' ? `last: sin(2π·${2 * m - 1}x)` : `last: cos(2π·${2 * m - 1}x)`);
        if (k === 'jump') { l(120, 'first maximum:'); l(144, `height ${num(q.y, 3)}`, bold('pink')); l(168, `at x = ${num(q.x, 3)}`, bold('pink')); } else { l(120, 'largest error:'); l(144, num(q.off, 3), bold('pink')); l(168, 'at x = 0', bold('pink')); }
        l(216, 'mean square error:'); const err = k === 'jump' ? 1 - range(1, m, m - 1 || 1).slice(0, m).reduce((s, j) => s + 8 / (PI * (2 * j - 1)) ** 2, 0) : 1 / 3 - range(1, m, m - 1 || 1).slice(0, m).reduce((s, j) => s + 32 / (PI * (2 * j - 1)) ** 4, 0); l(240, err < 1e-4 ? 'less than 0.0001' : num(err, 4), BOLD);
      }
      const setup = () => { k = 'jump'; M.v = 1; };
      const goals = fig.goals({
        state: () => [k, M.v],
        targets: [
          { goal: 'Take the function with the jump. Bring the first maximum closer than $0.03$ to the jump.', setup, check: () => (k !== 'jump' ? 'choose the jump.' : peak(M.v).x < 0.03 || `the maximum is at $x=${peak(M.v).x.toFixed(3)}$.`), hint: 'Take more terms.', why: 'The maximum is at $x=\\frac1{4m}$. So the peak becomes narrower and narrower and moves to the jump. For each fixed $x\\ne0$ the sums converge.' },
          { goal: 'Make the largest error less than $0.03$.', setup, check: () => (k === 'jump' ? 'near the jump the error is about $1$.' : peak(M.v).off < 0.03 || `the largest error is $${peak(M.v).off.toFixed(3)}$.`), hint: 'Which function has no jump?', why: 'The coefficients of the tent are of the size $\\frac1{k^2}$, and their sum converges. So the series converges uniformly, that is, with the same error bound for all $x$.' },
          { goal: 'Take the function with the jump. Make the first maximum lower than $1.1$.', setup, impossible: true, check: () => (k !== 'jump' ? 'choose the jump.' : `the height is $${peak(M.v).y.toFixed(3)}$.`), why: 'The height goes down only to $\\frac2\\pi\\int_0^\\pi\\frac{\\sin t}t\\,dt\\approx1.179$. This is the Gibbs phenomenon: more terms make the peak narrower, but not lower.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Fourier transform as an area.
  transform: {
    height: 330, last: 234,
    desc: 'Above: the function f in grey and f(x) cos(2πsx) in blue, with its area. Below: the Fourier transform of f. The yellow point has the coordinate s, and its height is the area above.',
    draw(fig) {
      const P = fig.plane(152, 158, 1, 142, 146, true), A = chart(P, [-116, 24, 252, 116], [-3, 3], [-1.2, 1.2]), W = slider(fig, 'tr-a', 2, () => change()); let k = 'box', s = 1; const change = () => { goals.update(); draw(); }, show = fig.choice('tr-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), a = () => W.v / 2, H = () => BUMPS[k].hat(s, a());
      const B = chart(P, [-116, -128, 252, 124], [-3, 3], [-1, 3.2]);
      function draw() {
        show(); W.show(num(a())); fig.clear(); const { f, hat } = BUMPS[k], w = a(), g = (/** @type {number} */ x) => f(x, w) * Math.cos(2 * PI * s * x); A.frame([-2, 0, 2], [-1, 0, 1]); A.area(g, [-w, w], { fill: wash('blue', 28), stroke: 'none' }); A.graph((x) => f(x, w), { stroke: paint('mute'), 'stroke-width': 1.5 }, [-w, w]); A.graph(g, { stroke: paint('blue'), 'stroke-width': 2.5 }, [-w, w]);
        B.frame([-2, 0, 2], [0, 1, 2, 3]); B.graph((x) => hat(x, w), { stroke: paint('violet'), 'stroke-width': 2.5 }); const z = B.at(s, H());
        P.path([B.at(s, 0), z], { stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '4 4' });
        P.drag('s', 'the frequency s', z, { flat: true, step: 42 / 4, r: 8, ok: (/** @type {Pt} */ q) => Math.abs(q[0] - B.at(0, 0)[0]) < 106, say: () => `s = ${num(s)}` }, (/** @type {Pt} */ q) => { s = Math.round(((q[0] - B.at(0, 0)[0]) / 42) * 4) / 4; change(); });
        const l = lines(fig, 312), v = H(); l(48, k === 'box' ? `a box on [−${num(w)}, ${num(w)}]` : `a tent on [−${num(w)}, ${num(w)}]`, BOLD); l(84, 'blue: f(x) cos(2πsx)', bold('blue')); l(108, `its area: ${num(v, 3)}`, bold('blue')); l(180, 'below: the transform', bold('violet')); l(204, `s = ${num(s)}`, bold('yellow')); l(228, `value ${num(v, 3)}`, bold('yellow'));
      }
      const setup = () => { k = 'box'; W.v = 2; s = 0.25; }; setup(); W.v = 2;
      const goals = fig.goals({
        state: () => [k, W.v, s],
        targets: [
          { goal: 'Find a frequency $s$ with $\\hat f(s)=0$.', setup, check: () => Math.abs(H()) < 1e-9 || `$\\hat f(s)=${H().toFixed(3)}$.`, hint: 'The positive and the negative area must cancel.', why: 'For the box on $[-a,a]$ this happens if $2as$ is a whole number different from $0$. Then whole periods of the wave fit into the box. For the tent it happens if $as$ is a whole number different from $0$.' },
          { goal: 'Make $\\hat f(s)=3$.', setup, check: () => Math.abs(H() - 3) < 1e-9 || `$\\hat f(s)=${H().toFixed(3)}$.`, hint: 'For which $s$ is the wave constant?', why: 'We have $\\hat f(0)=\\int f\\,dx$, the area of the whole box. And $|\\hat f(s)|\\le\\int|f|\\,dx$ for all $s$.' },
          { goal: 'Take the tent. Make $\\hat f(s)\\lt0$.', setup, impossible: true, check: () => (k !== 'tent' ? 'choose the tent.' : `$\\hat f(s)=${H().toFixed(3)}$.`), why: 'The tent on $[-a,a]$ is, up to a factor, the convolution of a box with itself, as the next section shows. So its transform is a square, and never negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The convolution of two boxes.
  convolution: {
    height: 330, last: 252,
    desc: 'Above: the box f in blue, the box g moved by x in yellow, and their overlap. Below: the convolution. The pink point has the coordinate x, and its height is the area of the overlap.',
    draw(fig) {
      const P = fig.plane(152, 158, 1, 142, 146, true), A = chart(P, [-116, 24, 252, 116], [-4, 4], [0, 1.4]), B = chart(P, [-116, -128, 252, 124], [-4, 4], [0, 3.3]), S = ['a', 'b'].map((q) => slider(fig, 'co-' + q, 1, () => change())); let x = -0.5; const change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), N = () => overlap(x, v()[0], v()[1]);
      function draw() {
        S.forEach((s) => s.show(s.v)); fig.clear(); const [a, b] = v(), n = N(); A.frame([-3, 0, 3], [0, 1]); const box = (/** @type {number} */ l, /** @type {number} */ r, /** @type {number} */ y, /** @type {any} */ st) => { const p = A.at(l, 0), q = A.at(r, y); P.path(corners(p[0], p[1], q[0] - p[0], q[1] - p[1]), { close: 1, ...st }); };
        if (n > 0) box(Math.max(-a / 2, x - b / 2), Math.min(a / 2, x + b / 2), 1, { fill: wash('pink', 35), stroke: 'none' }); box(-a / 2, a / 2, 1, { stroke: paint('blue'), 'stroke-width': 2.5, fill: 'none' }); box(x - b / 2, x + b / 2, 1, { stroke: paint('yellow'), 'stroke-width': 2.5, 'stroke-dasharray': '6 4', fill: 'none' });
        B.frame([-3, 0, 3], [0, 1, 2, 3]); B.graph((t) => overlap(t, a, b), { stroke: paint('violet'), 'stroke-width': 2.5 }); const u = 252 / 8;
        P.drag('x', 'the shift x', B.at(x, n), { flat: true, step: u / 2, r: 8, color: paint('pink'), ok: (/** @type {Pt} */ q) => Math.abs(q[0] - B.at(0, 0)[0]) < 2.51 * u, say: () => `x = ${num(x)}` }, (/** @type {Pt} */ q) => { x = Math.round(((q[0] - B.at(0, 0)[0]) / u) * 2) / 2; change(); });
        const l = lines(fig, 312); l(48, `f: a box of width ${a}`, bold('blue')); l(72, `g(x − y): a box of width ${b}`, bold('yellow')); l(96, `round x = ${num(x)}`, bold('yellow')); l(132, `area of the overlap: ${num(n)}`, bold('pink')); l(180, 'below: f ∗ g', bold('violet')); l(204, `not 0 for |x| < ${num((a + b) / 2)}`); l(246, `integral of f ∗ g: ${a} · ${b} = ${a * b}`);
      }
      const setup = () => { S.forEach((s) => { s.v = 1; }); x = -0.5; }, now = () => `$(f*g)(x)=${N()}$.`;
      const goals = fig.goals({
        state: () => [v(), x],
        targets: [
          { goal: 'Make $(f*g)(x)=2$.', setup, check: () => N() === 2 || now(), hint: 'The overlap must have the width $2$.', why: 'Both boxes must have a width of at least $2$. The value is the area below the product $f(y)\\,g(x-y)$.' },
          { goal: 'Make $f*g$ different from $0$ exactly for $|x|\\lt2$.', setup, check: () => v()[0] + v()[1] === 4 || `now it is different from $0$ for $|x|\\lt${(v()[0] + v()[1]) / 2}$.`, hint: 'Which sum must the two widths have?', why: 'The boxes overlap exactly if $|x|\\lt\\frac{a+b}2$. So the widths add. In general, $f*g$ can be different from $0$ only at sums of a point of $f$ and a point of $g$.' },
          { goal: 'Take $f$ with the width $1$. Make $(f*g)(x)=2$.', setup, impossible: true, check: () => (v()[0] !== 1 ? 'give $f$ the width $1$.' : now()), why: 'We have $|(f*g)(x)|\\le\\max|g|\\cdot\\int|f|\\,dy$, and here this is $1$. A convolution is a mean value of $g$ with the weights $f$, if $\\int f\\,dy=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Smooth functions have transforms that decay fast.
  decay: {
    height: 290, last: 222,
    desc: 'The graph of s^k times the Fourier transform of f for 0 ≤ s ≤ 8. It leaves the frame if it is not bounded.',
    draw(fig) {
      const P = fig.plane(152, 135, 1, 142, 121, true), C = chart(P, [-116, -96, 252, 210], [0, 8], [-1.25, 1.25]), K = slider(fig, 'de-k', 0, () => change()); let f = 'box'; const change = () => { goals.update(); draw(); }, show = fig.choice('de-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), D = () => DECAY[f], state = () => (K.v < D().power ? 'goes to 0' : K.v === D().power ? 'bounded, no limit 0' : 'not bounded');
      function draw() {
        show(); K.show(K.v); fig.clear(); C.frame([0, 2, 4, 6, 8], [-1, 0, 1]); const k = K.v, d = D(); C.graph((s) => s ** k * d.hat(s), { stroke: paint('violet'), 'stroke-width': 2.5 });
        const l = lines(fig, 312), c = k < d.power ? 'green' : k === d.power ? 'yellow' : 'pink'; l(48, `f = ${d.name}`, BOLD); l(72, d.kind); l(120, k ? `s${k > 1 ? `^${k}` : ''} · transform of f` : 'transform of f', bold('violet')); l(144, 'for large s:'); l(168, state(), bold(c)); l(216, d.power === Infinity ? 'every power is allowed' : `largest power: ${d.power}`);
      }
      const setup = () => { f = 'box'; K.v = 0; };
      const goals = fig.goals({
        state: () => [f, K.v],
        targets: [
          { goal: 'Find $f$ and $k$ so that $s^k\\hat f(s)$ is not bounded.', setup, check: () => K.v > D().power || 'it is bounded.', hint: 'Take the box and make $k$ larger.', why: 'The transform of the box is $\\frac{\\sin\\pi s}{\\pi s}$. It is only of the size $\\frac1s$. The reason is the jump of the box.' },
          { goal: 'Take the function with the corner. Find the largest $k$ for which $s^k\\hat f(s)$ is bounded.', setup, check: () => (f !== 'corner' ? 'choose the function with the corner.' : K.v === 2 || (K.v < 2 ? 'a larger $k$ is possible.' : 'it is not bounded.')), hint: 'The transform is $\\frac1{\\pi(1+s^2)}$.', why: 'For $k=2$ the limit is $\\frac1\\pi$. A corner is weaker than a jump, so the transform decays with one power more.' },
          { goal: 'Take $f=e^{-\\pi x^2}$. Make $s^k\\hat f(s)$ unbounded.', setup, impossible: true, check: () => (f !== 'gauss' ? 'choose $e^{-\\pi x^2}$.' : 'it goes to $0$.'), why: 'The transform is $e^{-\\pi s^2}$ again, and it decays faster than each power of $\\frac1s$. This belongs to the fact that all derivatives of $f$ exist and are integrable.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The spreads of a function and of its transform.
  spread: {
    height: 330, last: 246,
    desc: 'Above: |f|² in blue. Below: the square of the absolute value of its transform in violet. Both curves are scaled so that their highest point is at 1. The bars have the half-width of the spread.',
    draw(fig) {
      const P = fig.plane(152, 158, 1, 142, 146, true), A = chart(P, [-116, 24, 252, 116], [-3, 3], [0, 1.2]), B = chart(P, [-116, -128, 252, 116], [-3, 3], [0, 1.2]), W = slider(fig, 'sp-w', 2, () => change()); let k = 'gauss'; const change = () => { goals.update(); draw(); }, show = fig.choice('sp-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), w = () => W.v / 2, D = () => [SPREAD[k].dx * w(), SPREAD[k].ds / w()], Q = () => D()[0] * D()[1] * 4 * PI;
      function draw() {
        show(); W.show(num(w())); fig.clear(); const F = SPREAD[k], u = w(), [dx, ds] = D(); for (const [C, f, d, c] of /** @type {[any, (x: number) => number, number, string][]} */ ([[A, (x) => F.f(x / u) ** 2, dx, 'blue'], [B, (s) => F.hat(s * u) ** 2, ds, 'violet']])) { C.frame([-2, 0, 2], [0, 1]); const l = C.at(-d, 0), r = C.at(d, 1); P.path(corners(l[0], l[1], r[0] - l[0], r[1] - l[1]), { close: 1, fill: wash(c, 22), stroke: 'none' }); C.graph(f, { stroke: paint(c), 'stroke-width': 2.5 }); }
        const l = lines(fig, 312), q = Q(); l(48, 'above: |f(x)|², scaled', bold('blue')); l(72, `Δx = ${num(dx, 3)}`, bold('blue')); l(180, 'below: |transform|², scaled', bold('violet')); l(204, `Δs = ${num(ds, 3)}`, bold('violet')); l(120, `4π · Δx · Δs = ${num(q, 3)}`, bold(near(q, 1) ? 'green' : 'pink')); l(240, near(q, 1) ? 'as small as possible' : 'larger than 1');
      }
      const setup = () => { k = 'tent'; W.v = 2; }, now = () => `$\\Delta x=${D()[0].toFixed(3)}$ and $\\Delta s=${D()[1].toFixed(3)}$.`; setup();
      const goals = fig.goals({
        state: () => [k, W.v],
        targets: [
          { goal: 'Make $\\Delta s\\lt0.1$.', setup, check: () => D()[1] < 0.1 || now(), hint: 'Make $f$ wide.', why: 'If we stretch $f$ by the factor $w$, then $\\hat f$ becomes narrower by the same factor. The product $\\Delta x\\cdot\\Delta s$ does not change.' },
          { goal: 'Make $4\\pi\\cdot\\Delta x\\cdot\\Delta s=1$.', setup, check: () => near(Q(), 1) || `the number is $${Q().toFixed(3)}$.`, hint: 'The width does not matter. Try the other functions.', why: 'Only the functions $c\\,e^{-bx^2}$ with $b\\gt0$ reach the bound, up to shifts of $x$ and $s$.' },
          { goal: 'Make $\\Delta x$ and $\\Delta s$ both less than $0.25$.', setup, impossible: true, check: now, why: 'Then the product would be less than $0.0625$. But it is never less than $\\frac1{4\\pi}\\approx0.0796$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Poisson's formula for a Gaussian function.
  poisson: {
    height: 330, last: 252,
    desc: 'Above: the function f(x) = exp(−πtx²) with its values at the whole numbers. Below: its Fourier transform with its values at the whole numbers. The two sums are equal.',
    draw(fig) {
      const P = fig.plane(152, 158, 1, 142, 146, true), A = chart(P, [-116, 24, 252, 116], [-4.5, 4.5], [0, 2.2]), B = chart(P, [-116, -128, 252, 116], [-4.5, 4.5], [0, 2.2]), T = slider(fig, 'po-t', 0, () => change()); const change = () => { goals.update(); draw(); }, t = () => 2 ** T.v, used = (/** @type {number} */ u, /** @type {number} */ c) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((n) => c * Math.exp(-PI * u * n * n) > 0.001).length;
      function draw() {
        const u = t(); T.show(u < 1 ? `1/${1 / u}` : num(u)); fig.clear(); const c = 1 / Math.sqrt(u), [L, R] = theta(u); for (const [C, f, q] of /** @type {[any, (x: number) => number, string][]} */ ([[A, (x) => Math.exp(-PI * u * x * x), 'blue'], [B, (s) => c * Math.exp((-PI * s * s) / u), 'violet']])) { C.frame([-4, -2, 0, 2, 4], [0, 1, 2]); C.graph(f, { stroke: paint(q), 'stroke-width': 1.5 }); for (let n = -4; n <= 4; n++) if (f(n) > 0.001) { P.path([C.at(n, 0), C.at(n, f(n))], { stroke: paint(q), 'stroke-width': 4 }); P.dot(C.at(n, f(n)), 5, paint(q)); } }
        const l = lines(fig, 312); l(48, `above: f with t = ${u < 1 ? `1/${1 / u}` : u}`, bold('blue')); l(72, `values above 0.001: ${used(u, 1)}`); l(96, `sum: ${num(L, 6)}`, bold('blue')); l(180, 'below: its transform', bold('violet')); l(204, `values above 0.001: ${used(1 / u, c)}`); l(228, `sum: ${num(R, 6)}`, bold('violet'));
      }
      const setup = () => { T.v = -1; }; setup();
      const goals = fig.goals({
        state: () => T.v,
        targets: [
          { goal: 'Find $t$ for which only one value of the transform is above $0.001$.', setup, check: () => used(1 / t(), 1 / Math.sqrt(t())) === 1 || `there are $${used(1 / t(), 1 / Math.sqrt(t()))}$ such values.`, hint: 'Make $f$ wide. Then its transform is narrow.', why: 'So for small $t$ the sum on the left is almost exactly $\\frac1{\\sqrt t}$, although many terms count. The formula changes a slow sum into a fast one.' },
          { goal: 'Find $t$ for which both sums have the same terms.', setup, check: () => t() === 1 || 'the terms are different.', hint: 'Which of these functions is its own transform?', why: 'For $t=1$ we have $\\hat f=f$. For all $t\\gt0$ the formula says $\\vartheta(t)=\\frac1{\\sqrt t}\\,\\vartheta(\\frac1t)$ with $\\vartheta(t)=\\sum_ne^{-\\pi tn^2}$.' },
          { goal: 'Find $t$ for which the two sums are different.', setup, impossible: true, check: () => 'the sums are equal.', why: 'Both sums are the value at $0$ of the same function of period $1$: on the left it is written as $\\sum_nf(x+n)$, and on the right as a Fourier series.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Heat on a line.
  heat: {
    height: 290, last: 234,
    desc: 'The temperature on a line at the time 0 in grey and at the time t in blue.',
    draw(fig) {
      const P = fig.plane(152, 135, 1, 142, 121, true), C = chart(P, [-116, -96, 252, 210], [-4, 4], [0, 1.2]), T = slider(fig, 'he-t', 0, () => change()); let k = 'one'; const change = () => { goals.update(); draw(); }, show = fig.choice('he-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), t = () => T.v / 8;
      function draw() {
        show(); T.show(num(t(), 3)); fig.clear(); C.frame([-3, 0, 3], [0, 1]); for (const [a, b] of WARM[k]) { const p = C.at(a, 0), q = C.at(b, 1); P.path(corners(p[0], p[1], q[0] - p[0], q[1] - p[1]), { close: 1, stroke: paint('mute'), 'stroke-width': 1.5, fill: wash('mute', 14) }); } if (t()) C.graph((x) => heat(k, x, t()), { stroke: paint('blue'), 'stroke-width': 3 });
        const l = lines(fig, 312), h = heat(k, 4, t()); l(48, `time t = ${num(t(), 3)}`, bold('blue')); l(96, `temperature at 0: ${num(heat(k, 0, t()), 3)}`); l(120, `at 4: ${h && h < 0.0005 ? 'less than 0.0005, not 0' : num(h, 3)}`); l(168, `maxima: ${tops(k, t())}`, BOLD); l(204, 'total heat: 2'); l(228, t() ? 'the curve is smooth' : 'there are jumps', bold(t() ? 'green' : 'pink'));
      }
      const setup = () => { k = 'one'; T.v = 0; };
      const goals = fig.goals({
        state: () => [k, T.v],
        targets: [
          { goal: 'Take one warm piece. Make the temperature at $0$ less than $\\frac12$.', setup, check: () => (k !== 'one' ? 'choose one warm piece.' : heat(k, 0, t()) < 0.5 || `it is $${heat(k, 0, t()).toFixed(3)}$.`), hint: 'Wait.', why: 'The heat flows to both sides. For large $t$ the temperature at $0$ is about $\\frac2{\\sqrt{4\\pi t}}$, the total heat times $K_t(0)$.' },
          { goal: 'Take two warm pieces. Find a time with only one maximum.', setup, check: () => (k !== 'two' ? 'choose two warm pieces.' : tops(k, t()) === 1 || 'there are two maxima.'), hint: 'Wait until the two hills have grown together.', why: 'High frequencies die out first: the wave with the frequency $s$ gets the factor $e^{-4\\pi^2s^2t}$. So the details vanish, and the coarse form remains.' },
          { goal: 'Find a time $t\\gt0$ at which the temperature at $4$ is still $0$.', setup, impossible: true, check: () => (t() ? 'the temperature at $4$ is positive.' : 'choose $t\\gt0$.'), why: 'The kernel $K_t(x)$ is positive for all $x$. So each warm point has an influence everywhere at once, but far away it is very small.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Characters of the group Z/n.
  characters: {
    height: 300, last: 234,
    desc: 'The values of a character of the group Z/n on the unit circle. The lines go from the value at j to the value at j + 1. The numbers say how often a value occurs.',
    draw(fig) {
      const P = fig.plane(150, 135, 92, 1.32, 1.32, true), N = slider(fig, 'ch-n', 6, () => change()), K = slider(fig, 'ch-k', 1, () => change()); const change = () => { goals.update(); draw(); }, V = () => values(N.v, K.v % N.v), zero = () => K.v % N.v === 0;
      function draw() {
        N.show(N.v); K.show(K.v); fig.clear(); const n = N.v, k = K.v % n, e = (/** @type {number} */ j) => /** @type {Pt} */ ([Math.cos((2 * PI * j) / n), Math.sin((2 * PI * j) / n)]); P.ring([0, 0], 1, { stroke: paint('line') }); for (let j = 0; j < n; j++) P.dot(e(j), 3, paint('mute')); if (k) P.path(Array.from({ length: n + 1 }, (_, j) => e(j * k)), { stroke: paint('blue'), 'stroke-width': 2 });
        const v = V(); for (const j of v) { const z = e(j); P.dot(z, 7, paint('yellow')); P.text([1.2 * z[0], 1.2 * z[1]], String(n / v.length), THICK, 0, 5); }
        const l = lines(fig, 312); l(48, `the group ℤ/${n}`, BOLD); l(72, `χ(j) = exp(2πi·${K.v}j/${n})`, bold('blue')); l(120, `different values: ${v.length}`, bold('yellow')); l(144, `each value occurs ${n / v.length === 1 ? 'once' : `${n / v.length} times`}`); l(192, 'sum of all values:'); l(216, zero() ? String(n) : '0', bold(zero() ? 'pink' : 'green'));
      }
      const setup = () => { N.v = 6; K.v = 1; };
      const goals = fig.goals({
        state: () => [N.v, K.v],
        targets: [
          { goal: 'Take $\\mathbb Z/6$. Find a character with exactly three values.', setup, check: () => (N.v !== 6 ? 'choose $n=6$.' : V().length === 3 || `there are $${V().length}$ values.`), hint: 'The number of values is $6$ divided by the largest common divisor of $k$ and $6$.', why: 'For $k=2$ or $k=4$ the character is $1$ at $0$ and $3$. So it belongs to the quotient group $\\mathbb Z/3$.' },
          { goal: 'Find a character with only real values that is not constant.', setup, check: () => (zero() ? 'this character is constant.' : V().length === 2 || 'some values are not real.'), hint: 'The only real numbers of absolute value $1$ are $1$ and $-1$.', why: 'We need $k=\\frac n2$ or a number that differs from it by a multiple of $n$. So $n$ must be even. Then $\\chi(j)=(-1)^j$.' },
          { goal: 'Find a character that is not constant and whose values have a sum other than $0$.', setup, impossible: true, check: () => (zero() ? 'this character is constant.' : 'the sum is $0$.'), why: 'Let $S$ be the sum and $\\chi(a)\\ne1$. If we replace $j$ by $j+a$, the sum does not change, but each term gets the factor $\\chi(a)$. So $S=\\chi(a)\\,S$ and $S=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
