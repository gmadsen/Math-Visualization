// ABOUTME: The figures of the page on advanced complex analysis: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/growth-planes.mjs for the live figures.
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
/** log M(r) for r = e^s, where M(r) is the maximum of the absolute value on the circle with radius r: for z³, e^z and cos √z. @param {string} f @param {number} s */
export const growth = (f, s) => { const r = Math.exp(s), x = Math.sqrt(r); return f === 'p' ? 3 * s : f === 'e' ? r : x + Math.log((1 + Math.exp(-2 * x)) / 2); };
/** The slope of that curve. @param {string} f @param {number} s */
export const steep = (f, s) => { const r = Math.exp(s), x = Math.sqrt(r); return f === 'p' ? 3 : f === 'e' ? r : (x / 2) * Math.tanh(x); };
/** The solutions of e^z = w for the whole numbers k. @param {Pt} w @param {number} k @returns {Pt} */
export const logs = (w, k) => [Math.log(Math.hypot(...w)), Math.atan2(w[1], w[0]) + 2 * Math.PI * k];
/** 1 / z. @param {Pt} z @returns {Pt} */
export const inverse = (z) => { const n = z[0] * z[0] + z[1] * z[1]; return [z[0] / n, -z[1] / n]; };
/** f(z) = (e^(nz) - 1) / n on the disk around x with radius min(1 - |x|, π/n): that radius, and the radius of a disk around f(x) in the image. @param {number} n @param {number} x @returns {Pt} */
export const covered = (n, x) => { const r = Math.min(1 - Math.abs(x), Math.PI / n); return [r, (Math.exp(n * x) * (1 - Math.exp(-n * r))) / n]; };
/** The product of (1 - x/n), without or with the factors e^(x/n), for n up to N. @param {boolean} good @param {number} N @param {number} x */
export const product = (good, N, x) => { let p = 1; for (let n = 1; n <= N; n++) p *= (1 - x / n) * (good ? Math.exp(x / n) : 1); return p; };
/** The sum of 1 / (x - n)^k over the whole numbers n from -N to N. @param {number} k @param {number} N @param {number} x */
export const polesum = (k, N, x) => range(-N, N).reduce((s, n) => s + 1 / (x - n) ** k, 0);
/** Its limit. @param {number} k @param {number} x */
export const limitsum = (k, x) => (k === 1 ? Math.PI / Math.tan(Math.PI * x) : (Math.PI / Math.sin(Math.PI * x)) ** 2);
/** log M(e^s) for z², 1 + z, z + 1/z and e^z. @param {string} f @param {number} s */
export const circles = (f, s) => (f === 'q' ? 2 * s : f === 'l' ? Math.log(1 + Math.exp(s)) : f === 'j' ? Math.log(2 * Math.cosh(s)) : Math.exp(s));
/** The two parts for f = e^z on the circle with radius r: how near f comes to a, and how often f takes it, for a = 0, 1 or ∞. @param {string} a @param {number} r @returns {Pt} */
export const parts = (a, r) => { if (a !== '1') return [r / Math.PI, 0]; const M = 720; let m = 0; for (const i of range(0, M - 1)) { const t = ((i + 0.5) * 2 * Math.PI) / M, e = Math.exp(r * Math.cos(t)), y = r * Math.sin(t); m += Math.max(0, -Math.log(Math.hypot(e * Math.cos(y) - 1, e * Math.sin(y)))) / M; } return [m, range(1, Math.floor(r / (2 * Math.PI))).reduce((s, k) => s + 2 * Math.log(r / (2 * Math.PI * k)), Math.log(r))]; };
/** A point of the unit disk on one of three ways to the edge, for t between 0 and 1. @param {string} way @param {number} t @returns {Pt} */
export const walk = (way, t) => { if (way === 'r') return [t, 0]; if (way === 'i') return [0, t]; const a = Math.PI * (1 - t); return [0.5 + 0.5 * Math.cos(a), 0.5 * Math.sin(a)]; };
/** The absolute value of exp((z + 1) / (z - 1)). @param {Pt} z */
export const inner = ([x, y]) => Math.exp(-(1 - x * x - y * y) / ((1 - x) ** 2 + y * y));
/** The Bergman kernel of the unit disk on the diagonal, and the bound from the mean value, both times π. @param {number} x @returns {Pt} */
export const kernel = (x) => [1 / (1 - x * x) ** 2, 1 / (1 - x) ** 2];
/** z + μ z̄ for z on the unit circle at the angle t, with μ = m e^(ia). @param {number} m @param {number} a @param {number} t @returns {Pt} */
export const affine = (m, a, t) => [Math.cos(t) + m * Math.cos(a - t), Math.sin(t) + m * Math.sin(a - t)];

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // How fast does it grow?
  growth: {
    height: 300, last: 250,
    desc: 'The logarithm of the maximum on a circle, drawn against the logarithm of the radius.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = slider(fig, 'cx-r', 4, () => change()); let f = 'p'; const change = () => { goals.update(); draw(); }, showF = fig.choice('cx-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), s = () => R.v / 5, X = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-118 + 60 * a, -104 + 17 * b]);
      function draw() {
        showF(); const r = Math.exp(s()); R.show(dec(r, 1)); fig.clear(); frame(P, 142, 126); P.path([X(0, 0), X(4.2, 0)], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([X(0, 0), X(0, 13)], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.text([110, -92], 'log r', SMALL, 0, 4); P.text([-88, 112], 'log M', SMALL, 0, 4); P.path(range(0, 160).map((i) => i / 40).filter((a) => growth(f, a) <= 12.5).map((a) => X(a, growth(f, a))), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 });
        const y = growth(f, s()), k = steep(f, s()); if (y <= 12.5) { const n = 26 / Math.hypot(60, 17 * k), q = X(s(), y); P.path([[q[0] - 60 * n, q[1] - 17 * k * n], [q[0] + 60 * n, q[1] + 17 * k * n]].map(([a, b]) => /** @type {Pt} */ ([Math.max(-140, Math.min(140, a)), Math.max(-124, Math.min(124, b))])), { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot(q, 6, paint('yellow')); }
        const l = lines(fig, 312); l(48, `r = ${dec(r, 1)}`, BOLD); l(72, `log M(r) = ${dec(y, 2)}`, bold('blue')); l(108, `slope: ${dec(k, 2)}`, bold('yellow')); if (y > 12.5) l(144, 'the point lies above the picture');
      }
      const start = () => { f = 'p'; R.v = 4; };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), R.v],
        targets: [
          { goal: 'Find a function with the slope $r$ at each radius $r$, and take a radius larger than $5$.', setup: start, check: () => (f !== 'e' ? 'this function has another slope.' : Math.exp(s()) > 5 || 'take a larger radius.'), why: 'For $e^z$ we have $M(r)=e^r$, so $\\log M(r)=r=e^{\\log r}$. The slope is not bounded.' },
          { goal: 'Take $\\cos\\sqrt z$, and find a radius at which it grows faster than $z^3$.', setup: start, check: () => (f !== 'c' ? 'take $\\cos\\sqrt z$.' : steep(f, s()) > 3 || `the slope is only $${steep(f, s()).toFixed(2)}$.`), why: 'The slope is about $\\frac12\\sqrt r$. It grows slowly, but in the end it is larger than each number.' },
          { goal: 'Take $z^3$, and find a radius with a slope larger than $3$.', setup: start, impossible: true, check: () => (f !== 'p' ? 'take $z^3$.' : 'the slope is $3$.'), why: '$M(r)=r^3$ gives $\\log M=3\\log r$, a straight line. For each polynomial of degree $d$ the slope tends to $d$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which values does the exponential function take?
  value: {
    height: 300, last: 250,
    desc: 'On the left the value w, on the right the solutions z of the equation e to the z equals w.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let w = /** @type {Pt} */ ([1, 0.5]); const change = () => { goals.update(); draw(); }, sol = (/** @type {number} */ k) => logs(w, k), zero = () => Math.hypot(...w) < 1e-6;
      function draw() {
        fig.clear(); frame(P, 142, 126); const c = -74, U = 27; P.path([[c - 60, 0], [c + 60, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[c, -66], [c, 66]], { stroke: paint('mute'), 'stroke-width': 1.2 }); ring(P, [c, 0], U, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); P.text([c, 92], 'the value w', SMALL, 0, 4); P.text([72, 112], 'solutions z', SMALL, 0, 4);
        const O = 82, X = (/** @type {Pt} */ z) => /** @type {Pt} */ ([O + 17 * z[0], 6.2 * z[1]]); P.path([[12, 0], [138, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[O, -120], [O, 98]], { stroke: paint('mute'), 'stroke-width': 1.2 }); if (!zero()) for (const k of [-2, -1, 0, 1, 2]) { const q = X(sol(k)); if (q[0] > 16 && q[1] < 98) P.dot(q, 5.5, paint('blue')); }
        P.drag('w', 'the value w', [c + U * w[0], U * w[1]], { step: U / 4, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => { const g = (/** @type {number} */ x) => Math.max(-2, Math.min(2, x)); return [c + U * g(w[0] + Math.sign(d[0]) / 4), U * g(w[1] + Math.sign(d[1]) / 4)]; }, say: () => `${dec(w[0], 2)}, ${dec(w[1], 2)}` }, (/** @type {Pt} */ q) => { const g = (/** @type {number} */ x) => Math.max(-2, Math.min(2, Math.round((4 * x) / U) / 4)) || 0, n = /** @type {Pt} */ ([g(q[0] - c), g(q[1])]); if (n[0] === w[0] && n[1] === w[1]) return; w = n; change(); });
        const l = lines(fig, 312); l(48, `w = ${dec(w[0], 2)} ${w[1] < 0 ? '−' : '+'} ${dec(Math.abs(w[1]), 2)} i`, bold('yellow')); if (zero()) { l(84, 'no solution', bold('pink')); return; } const a = sol(0); l(84, `z = ${dec(a[0], 2)} ${a[1] < 0 ? '−' : '+'} ${dec(Math.abs(a[1]), 2)} i + 2πik`, bold('blue')); l(108, 'k = 0, ±1, ±2, …'); if (X(a)[0] <= 16) l(144, 'they lie left of the picture');
      }
      const start = () => { w = [1, 0.5]; };
      const goals = fig.goals({
        state: () => [...w],
        targets: [
          { goal: 'Find a value $w$ for which all solutions lie on the imaginary axis.', setup: start, check: () => (zero() ? '$w=0$ has no solution.' : Math.abs(sol(0)[0]) < 1e-6 || 'the real part of the solutions is not $0$.'), why: 'The real part of $z$ is $\\log|w|$. It is $0$ if $w$ lies on the unit circle.' },
          { goal: 'Find a value $w$ with solutions that have a real part smaller than $-1$.', setup: start, check: () => (zero() ? '$w=0$ has no solution.' : sol(0)[0] < -1 || `the real part is $${sol(0)[0].toFixed(2)}$.`), why: 'The closer $w$ is to $0$, the farther to the left the solutions lie. For $w=0$ they are gone.' },
          { goal: 'Find a value $w\\ne0$ without a solution.', setup: start, impossible: true, check: () => (zero() ? 'this is $0$.' : 'there are solutions.'), why: 'Each $w\\ne0$ has the solutions $\\log|w|+i\\arg w+2\\pi ik$. So $e^z$ omits only the value $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A closer and closer look at zero.
  near: {
    height: 300, last: 250,
    desc: 'A small disk around zero, enlarged, with solutions of the equation e to the one over z equals w.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), E = slider(fig, 'cx-e', 0, () => change()); let w = '1'; const change = () => { goals.update(); draw(); }, showW = fig.choice('cx-w', () => w, (/** @type {string} */ v) => { w = v; change(); }), eps = () => 2 ** (-E.v / 2), W = () => /** @type {Pt} */ (w === '1' ? [1, 0] : w === 'm' ? [-1, 0] : w === 'h' ? [100, 0] : [0, 0]), all = () => (w === '0' ? [] : range(-160, 160).map((k) => logs(W(), k)).filter((z) => Math.hypot(...z) > 1e-9).map(inverse)), out = () => all().filter((z) => Math.hypot(...z) >= eps()).length;
      function draw() {
        showW(); E.show(dec(eps(), 4)); fig.clear(); frame(P, 142, 126); const U = 112; ring(P, [0, 0], U, { fill: wash('blue', 12), stroke: paint('blue'), 'stroke-width': 2 }); for (const z of all()) if (Math.hypot(...z) < eps()) P.dot([(U * z[0]) / eps(), (U * z[1]) / eps()], 4, paint('yellow')); P.dot([0, 0], 5, 'var(--inset)', { stroke: paint('pink'), 'stroke-width': 2.4 });
        const l = lines(fig, 312); l(48, `disk with radius ${dec(eps(), 4)}`, bold('blue')); if (w === '0') l(84, 'no solution', bold('pink')); else { l(84, 'infinitely many solutions inside', bold('yellow')); l(108, `outside: ${out()}`); } l(144, 'pink: the singular point 0');
      }
      const start = () => { w = '1'; E.v = 0; };
      const goals = fig.goals({
        state: () => [w.charCodeAt(0), E.v],
        targets: [
          { goal: 'Take $w=1$, and make the disk so small that at least $10$ solutions lie outside.', setup: start, check: () => (w !== '1' ? 'take $w=1$.' : out() >= 10 || `only $${out()}$ lie outside.`), why: 'The solutions are $z=\\frac1{2\\pi ik}$ for $k\\ne0$. Only finitely many lie outside of a given disk. So infinitely many lie inside.' },
          { goal: 'Take $w=100$, and make the disk so small that a solution lies outside.', setup: start, check: () => (w !== 'h' ? 'take $w=100$.' : out() > 0 || 'all solutions lie inside.'), why: 'The largest solution is $\\frac1{\\log100}\\approx0.217$. All solutions of $e^{1/z}=100$ lie on a circle through $0$.' },
          { goal: 'Take $w=-1$, and make the disk so small that no solution lies inside.', setup: start, impossible: true, check: () => (w !== 'm' ? 'take $w=-1$.' : 'infinitely many lie inside.'), why: 'The solutions $\\frac1{(2k+1)\\pi i}$ tend to $0$. So each disk contains infinitely many of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A disk that is never too small.
  bloch: {
    height: 300, last: 250,
    desc: 'On the left the unit disk with a smaller disk in it, on the right a disk in the image.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'cx-n', 0, () => change()), X = slider(fig, 'cx-x', 5, () => change()); const change = () => { goals.update(); draw(); }, n = () => 1 + N.v / 2, x = () => (X.v - 5) / 10, v = () => covered(n(), x()), B = Math.sqrt(3) / 4;
      function draw() {
        N.show(dec(n(), 1)); X.show(dec(x(), 1)); fig.clear(); frame(P, 142, 126); const c = -74, U = 60, [r, R] = v(); P.text([c, 100], 'the disk |z| < 1', SMALL, 0, 4); P.text([70, 100], 'in the image', SMALL, 0, 4); ring(P, [c, 0], U, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.8 }); ring(P, [c + U * x(), 0], U * r, { fill: wash('blue', 25), stroke: paint('blue'), 'stroke-width': 1.8 }); P.dot([c + U * x(), 0], 4, paint('blue')); ring(P, [70, 0], 18 * R, { fill: wash('yellow', 25), stroke: paint('yellow'), 'stroke-width': 2 }); ring(P, [70, 0], 18 * B, { fill: 'none', stroke: paint('pink'), 'stroke-width': 1.8, 'stroke-dasharray': '4 3' });
        const l = lines(fig, 312); l(48, `n = ${dec(n(), 1)}`, BOLD); l(84, `blue disk around ${dec(x(), 1)}`, bold('blue')); l(108, `radius ${dec(r, 2)}`); l(144, 'yellow disk in the image', bold('yellow')); l(168, `radius ${dec(R, 3)}`); l(204, `pink: radius ${dec(B, 3)}`, bold('pink'));
      }
      const start = () => { N.v = 0; X.v = 5; };
      const goals = fig.goals({
        state: () => [N.v, X.v],
        targets: [
          { goal: 'Take the center $0$, and find $n$ for which the yellow disk is smaller than the pink one.', setup: start, check: () => (X.v !== 5 ? 'take the center $0$.' : v()[1] < B || `the radius is $${v()[1].toFixed(3)}$.`), why: '$f$ omits the value $-\\frac1n$. So the image contains no large disk around $f(0)=0$ if $n$ is large.' },
          { goal: 'Take $n=4$, and find a center with a yellow disk of a radius larger than $2$.', setup: start, check: () => (n() !== 4 ? 'take $n=4$.' : v()[1] > 2 || `the radius is $${v()[1].toFixed(3)}$.`), why: 'Far to the right the derivative $e^{4x}$ is large. There a small disk becomes a large one.' },
          { goal: 'Find $n$ for which the yellow disk is smaller than the pink one for each center.', setup: start, impossible: true, check: () => (v()[1] >= B ? 'this disk is not smaller.' : 'move the center to the right, and a larger disk appears.'), why: 'The theorem below says that this is impossible, for each holomorphic $f$ with $f\'(0)=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the product converge?
  zeros: {
    height: 300, last: 250,
    desc: 'The graph of a product with zeros at one, two, three and so on, for more and more factors.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'cx-k', 1, () => change()); let g = 'a'; const change = () => { goals.update(); draw(); }, showG = fig.choice('cx-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), n = () => 2 ** N.v, p = (/** @type {number} */ x, /** @type {number} */ m = n()) => product(g === 'b', m, x), at = () => p(-1);
      function draw() {
        showG(); N.show(String(n())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-70 + 46 * x, 46 * y]); P.path([[-140, 0], [140, 0]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([[-70, -122], [-70, 122]], { stroke: paint('mute'), 'stroke-width': 1.4 }); let run = /** @type {Pt[]} */ ([]); const end = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 }); run = []; }; for (const i of range(-30, 90)) { const x = i / 20, y = p(x); if (Math.abs(y) < 2.2) run.push(X(x, y)); else end(); } end(); for (const k of [1, 2, 3, 4]) { if (k <= n()) P.dot(X(k, 0), 4.5, paint('pink')); P.text([X(k, 0)[0], -115], String(k), SMALL, 0, 4); } if (at() < 2.2) P.dot(X(-1, at()), 5.5, paint('yellow'));
        const l = lines(fig, 312); l(48, pts(n(), 'factor'), BOLD); l(84, `value at −1: ${dec(at(), 4)}`, bold('yellow')); l(108, `with ${n() / 2 || 'no'} factor${n() === 2 ? '' : 's'}: ${dec(p(-1, n() / 2), 4)}`); l(144, 'pink: the zeros', bold('pink'));
      }
      const start = () => { g = 'a'; N.v = 1; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), N.v],
        targets: [
          { goal: 'Take the plain product, and make its value at $-1$ larger than $100$.', setup: start, check: () => (g !== 'a' ? 'take the plain product.' : at() > 100 || `the value is $${at().toFixed(1)}$.`), why: 'At $-1$ the plain product is $2\\cdot\\frac32\\cdot\\frac43\\cdots\\frac{N+1}N=N+1$. It does not converge.' },
          { goal: 'Take the corrected product, and find $N$ so that the last doubling changes the value at $-1$ by less than $0.01$.', setup: start, check: () => (g !== 'b' ? 'take the corrected product.' : Math.abs(at() - p(-1, n() / 2)) < 0.01 || 'the change is larger.'), why: 'The factor $(1+\\frac1n)e^{-1/n}$ differs from $1$ by about $\\frac1{2n^2}$. The sum of these numbers is finite, so the product converges.' },
          { goal: 'Take the corrected product, and find $N$ for which its value at $-1$ is larger than $1$.', setup: start, impossible: true, check: () => (g !== 'b' ? 'take the corrected product.' : `the value is $${at().toFixed(4)}$.`), why: '$1+t\\lt e^t$ for $t\\ne0$. So each factor $(1+\\frac1n)e^{-1/n}$ is smaller than $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function from its poles.
  poles: {
    height: 300, last: 250,
    desc: 'The graph of a sum of poles at the whole numbers, together with its limit.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'cx-p', 1, () => change()); let k = '1'; const change = () => { goals.update(); draw(); }, showK = fig.choice('cx-o', () => k, (/** @type {string} */ v) => { k = v; change(); }), S = (/** @type {number} */ x) => polesum(+k, N.v, x), T = (/** @type {number} */ x) => limitsum(+k, x);
      function draw() {
        showK(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const base = k === '1' ? 0 : -100, u = k === '1' ? 11 : 8, X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([52 * x, base + u * y]); P.path([[-140, base], [140, base]], { stroke: paint('mute'), 'stroke-width': 1.4 }); const plot = (/** @type {(x: number) => number} */ f, /** @type {any} */ st) => { for (const m of [-3, -2, -1, 0, 1, 2]) { let run = /** @type {Pt[]} */ ([]); const end = () => { if (run.length > 1) P.path(run, st); run = []; }; for (const i of range(1, 49)) { const x = m + i / 50, q = X(x, f(x)); if (Math.abs(q[0]) < 138 && Math.abs(q[1]) < 104) run.push(q); else end(); } end(); } }; plot(T, { fill: 'none', stroke: paint('mute'), 'stroke-width': 2, 'stroke-dasharray': '5 4' }); plot(S, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 }); for (const m of [-2, -1, 0, 1, 2]) P.text([52 * m, -115], neg(m), SMALL, 0, 4); P.dot(X(0.5, S(0.5)), 5.5, paint('yellow'));
        const l = lines(fig, 312); l(48, pts(2 * N.v + 1, 'pole'), BOLD); l(84, `sum at 1/2: ${dec(S(0.5), 3)}`, bold('yellow')); l(108, `limit at 1/2: ${dec(T(0.5) + 0, 3)}`); l(144, 'dashed: the limit');
      }
      const start = () => { k = '1'; N.v = 1; };
      const goals = fig.goals({
        state: () => [+k, N.v],
        targets: [
          { goal: 'Take the poles $\\frac1{z-n}$, and find $N$ for which the sum at $\\frac12$ is closer to its limit than $0.1$.', setup: start, check: () => (k !== '1' ? 'take $\\frac1{z-n}$.' : Math.abs(S(0.5) - T(0.5)) < 0.1 || `the distance is $${Math.abs(S(0.5) - T(0.5)).toFixed(3)}$.`), why: 'At $\\frac12$ almost all terms cancel, and $\\frac1{N+1/2}$ is left. The limit is $\\pi\\cot\\frac\\pi2=0$.' },
          { goal: 'Take the poles $\\frac1{(z-n)^2}$, and find $N$ for which the sum at $\\frac12$ is larger than $9.5$.', setup: start, check: () => (k !== '2' ? 'take $\\frac1{(z-n)^2}$.' : S(0.5) > 9.5 || `the sum is $${S(0.5).toFixed(3)}$.`), why: 'The limit is $\\frac{\\pi^2}{\\sin^2(\\pi/2)}=\\pi^2\\approx9.870$.' },
          { goal: 'Take the poles $\\frac1{(z-n)^2}$, and find $N$ for which the sum at $\\frac12$ is larger than $\\pi^2$.', setup: start, impossible: true, check: () => (k !== '2' ? 'take $\\frac1{(z-n)^2}$.' : `the sum is $${S(0.5).toFixed(3)}$.`), why: 'All terms are positive. So each finite sum is smaller than the limit $\\pi^2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Bounded on the edges, and inside?
  sector: {
    height: 300, last: 250,
    desc: 'A sector of the plane. In the green parts the function is bounded, in the pink parts it grows without a bound.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), W = slider(fig, 'cx-a', 8, () => change()), A = slider(fig, 'cx-b', 1, () => change()); const change = () => { goals.update(); draw(); }, w = () => 5 * W.v, a = () => A.v / 2, ok = (/** @type {number} */ t) => Math.cos((a() * t * Math.PI) / 180) <= 1e-9, crit = () => 90 / w();
      function draw() {
        W.show(`${2 * w()}°`); A.show(dec(a(), 1)); fig.clear(); frame(P, 142, 126); const O = /** @type {Pt} */ ([-50, 0]), r = 116, at = (/** @type {number} */ t, /** @type {number} */ q = r) => /** @type {Pt} */ ([O[0] + q * Math.cos((t * Math.PI) / 180), q * Math.sin((t * Math.PI) / 180)]); for (const i of range(-W.v * 2, W.v * 2 - 1)) { const t = 2.5 * i; P.path([O, at(t), at(t + 2.5)], { close: 1, fill: wash(ok(t + 1.25) ? 'green' : 'pink', 38), stroke: 'none', 'stroke-width': 0 }); } for (const t of [-w(), w()]) P.path([O, at(t)], { stroke: paint(ok(t) ? 'green' : 'pink'), 'stroke-width': 4 }); P.dot(O, 4, paint('mute'));
        const l = lines(fig, 312); l(48, `exponent a = ${dec(a(), 1)}`, BOLD); l(72, `opening of the sector: ${2 * w()}°`); l(108, `on the edges: ${ok(w()) ? 'bounded' : 'not bounded'}`, bold(ok(w()) ? 'green' : 'pink')); l(132, 'inside: not bounded', bold('pink')); l(168, `90° / ${dec(w(), 1)}° = ${dec(crit(), 2)}`);
      }
      const start = () => { W.v = 8; A.v = 1; };
      const goals = fig.goals({
        state: () => [W.v, A.v],
        targets: [
          { goal: 'Take the opening $180^\\circ$, and find an exponent for which $f$ is bounded on the edges.', setup: start, check: () => (w() !== 90 ? 'take the opening $180^\\circ$.' : ok(90) || '$f$ is not bounded on the edges.'), why: 'On the ray with the angle $\\theta$ we have $|f|=e^{r^a\\cos a\\theta}$. For $a=1$ the edges are the imaginary axis, and $|e^{iy}|=1$.' },
          { goal: 'Take a sector with the opening $60^\\circ$, and find an exponent for which $f$ is bounded on the edges.', setup: start, check: () => (w() !== 30 ? 'take the opening $60^\\circ$.' : ok(30) || '$f$ is not bounded on the edges.'), why: 'We need $\\cos(a\\cdot30^\\circ)\\le0$, so $a\\ge3$. In a narrow sector a function must grow faster to escape.' },
          { goal: 'Take the opening $90^\\circ$, and find an exponent smaller than $2$ for which $f$ is bounded on the edges.', setup: start, impossible: true, check: () => (w() !== 45 ? 'take the opening $90^\\circ$.' : a() >= 2 ? 'take an exponent smaller than $2$.' : '$f$ is not bounded on the edges.'), why: 'The theorem says: if the growth is slower than $e^{|z|^a}$ for some $a\\lt2$, and $f$ is bounded on the edges, then it is bounded inside.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three circles.
  circles: {
    height: 300, last: 250,
    desc: 'The logarithm of the maximum on circles between two given ones, with the chord between the ends.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'cx-s', 4, () => change()); let f = 'q'; const change = () => { goals.update(); draw(); }, showF = fig.choice('cx-h', () => f, (/** @type {string} */ v) => { f = v; change(); }), s = () => (S.v - 5) / 5, L = (/** @type {number} */ x) => circles(f, x), chord = (/** @type {number} */ x) => ((1 - x) * L(-1) + (1 + x) * L(1)) / 2, gap = () => chord(s()) - L(s());
      function draw() {
        showF(); S.show(dec(Math.exp(s()), 2)); fig.clear(); frame(P, 142, 126); const y0 = f === 'q' ? 0 : -84, u = f === 'q' ? 48 : 64, X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([112 * x, y0 + u * y]); P.path([[-138, y0], [138, y0]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([X(-1, L(-1)), X(1, L(1))], { stroke: paint('green'), 'stroke-width': 2.4, 'stroke-dasharray': '6 4' }); P.path(range(-20, 20).map((i) => X(i / 20, L(i / 20))), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 }); P.path([X(s(), L(s())), X(s(), chord(s()))], { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot(X(s(), chord(s())), 5, paint('green')); P.dot(X(s(), L(s())), 5.5, paint('yellow')); P.text([-104, f === 'q' ? -16 : y0 - 18], 'log r = −1', SMALL, 0, 4); P.text([108, f === 'q' ? -16 : y0 - 18], '1', SMALL, 0, 4);
        const l = lines(fig, 312); l(48, `r = ${dec(Math.exp(s()), 2)}`, BOLD); l(84, `log M(r) = ${dec(L(s()) + 0, 3)}`, bold('yellow')); l(108, `on the chord: ${dec(chord(s()) + 0, 3)}`, bold('green')); l(144, `difference: ${dec(Math.abs(gap()) < 1e-9 ? 0 : gap(), 3)}`);
      }
      const start = () => { f = 'q'; S.v = 4; };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), S.v],
        targets: [
          { goal: 'Find a function and a radius for which the curve lies more than $0.4$ below the chord.', setup: start, check: () => (gap() > 0.4 || `the difference is $${gap().toFixed(3)}$.`), why: 'For $z+\\frac1z$ the maximum $r+\\frac1r$ is small in the middle and large at both ends. For $e^z$ the curve $r=e^{\\log r}$ also lies far below its chord.' },
          { goal: 'Take $1+z$, and find a radius with a difference larger than $0.1$.', setup: start, check: () => (f !== 'l' ? 'take $1+z$.' : gap() > 0.1 || `the difference is $${gap().toFixed(3)}$.`), why: '$M(r)=1+r$. In the middle, at $r=1$, the difference is largest.' },
          { goal: 'Find a function and a radius for which the curve lies above the chord.', setup: start, impossible: true, check: () => (f === 'q' ? 'here the curve is the chord.' : 'the curve lies below the chord, or on it.'), why: 'The theorem below says that this is impossible, for each holomorphic function on a ring.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How often, and how near?
  count: {
    height: 300, last: 250,
    desc: 'A circle in the plane, the points where the exponential function takes a value, and two bars.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = slider(fig, 'cx-c', 5, () => change()); let a = '1'; const change = () => { goals.update(); draw(); }, showA = fig.choice('cx-v', () => a, (/** @type {string} */ v) => { a = v; change(); }), r = () => R.v, v = () => parts(a, r()), n = () => (a === '1' ? 2 * Math.floor(r() / (2 * Math.PI)) + 1 : 0);
      function draw() {
        showA(); R.show(String(r())); fig.clear(); frame(P, 142, 126); const c = -64, U = 2.5, o = /** @type {Pt} */ ([c, 22]); P.path([[c, -66], [c, 110]], { stroke: paint('mute'), 'stroke-width': 1.2 }); if (a !== '1') P.path(range(0, 36).map((i) => { const t = ((a === '0' ? 90 : -90) + 5 * i) * (Math.PI / 180); return /** @type {Pt} */ ([o[0] + U * r() * Math.cos(t), o[1] + U * r() * Math.sin(t)]); }), { fill: 'none', stroke: paint('green'), 'stroke-width': 7 }); ring(P, o, U * r(), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }); if (a === '1') for (const k of range(-4, 4)) if (Math.abs(2 * Math.PI * k) <= r()) P.dot([c, 22 + U * 2 * Math.PI * k], 4.5, paint('yellow'));
        const [m, N] = v(), h = 12; P.path([[40, -100], [132, -100]], { stroke: paint('mute'), 'stroke-width': 1.4 }); if (m > 0.02) P.path(corners(50, -100, 30, h * m), { close: 1, fill: wash('green', 55), stroke: paint('green'), 'stroke-width': 1.4 }); if (N > 0.02) P.path(corners(92, -100, 30, h * N), { close: 1, fill: wash('yellow', 55), stroke: paint('yellow'), 'stroke-width': 1.4 }); P.text([65, -114], 'near', SMALL, 0, 4); P.text([107, -114], 'often', SMALL, 0, 4);
        const l = lines(fig, 312); l(48, `radius ${r()}`, bold('blue')); l(72, `inside, the value is taken: ${n()} ×`, bold('yellow')); l(108, `near: ${dec(m, 2)}`, bold('green')); l(132, `often: ${dec(N, 2)}`, bold('yellow')); l(168, `sum: ${dec(m + N, 2)}, and r/π = ${dec(r() / Math.PI, 2)}`);
      }
      const start = () => { a = '1'; R.v = 5; };
      const goals = fig.goals({
        state: () => [a.charCodeAt(0), R.v],
        targets: [
          { goal: 'Take the value $1$, and find a circle that contains at least $7$ of its points.', setup: start, check: () => (a !== '1' ? 'take the value $1$.' : n() >= 7 || `there are only $${n()}$.`), why: 'The points are $2\\pi ik$. The circle must be larger than $6\\pi\\approx18.8$.' },
          { goal: 'Find a value and a circle for which the part "near" is larger than $5$.', setup: start, check: () => (v()[0] > 5 || `the part is $${v()[0].toFixed(2)}$.`), why: '$e^z$ never takes the values $0$ and $\\infty$, but on half of the circle it comes very near to them.' },
          { goal: 'Take the value $0$, and find a circle for which the part "often" is not $0$.', setup: start, impossible: true, check: () => (a !== '0' ? 'take the value $0$.' : '$e^z$ does not take the value $0$.'), why: '$e^z$ omits $0$. The whole sum comes from the points where $e^z$ is near to $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three ways to the edge.
  edge: {
    height: 300, last: 250,
    desc: 'The unit disk with a way to its edge, and the absolute value of a function along this way.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'cx-t', 3, () => change()); let w = 'i'; const change = () => { goals.update(); draw(); }, showW = fig.choice('cx-z', () => w, (/** @type {string} */ v) => { w = v; change(); }), t = () => 1 - 0.72 ** T.v, z = () => walk(w, t()), v = () => inner(z());
      function draw() {
        showW(); T.show(String(T.v)); fig.clear(); frame(P, 142, 126); const U = 100, X = (/** @type {Pt} */ q) => /** @type {Pt} */ ([-34 + U * q[0], U * q[1]]); ring(P, X([0, 0]), U, { fill: 'none', stroke: paint('mute'), 'stroke-width': 2 }); P.path(range(0, 60).map((i) => X(walk(w, (t() * i) / 60))), { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); P.path(range(0, 60).map((i) => X(walk(w, i / 60))), { fill: 'none', stroke: paint('blue'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); P.dot(X([1, 0]), 5, paint('pink')); P.dot(X(z()), 6, paint('yellow')); P.path(corners(104, -100, 22, 200), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); if (v() > 0.004) P.path(corners(104, -100, 22, 200 * v()), { close: 1, fill: wash('yellow', 60), stroke: paint('yellow'), 'stroke-width': 1.4 }); P.text([115, 112], '1', SMALL, 0, 4); P.text([115, -114], '|f|', SMALL, 0, 4);
        const l = lines(fig, 312), q = z(); l(48, `|z| = ${dec(Math.hypot(...q), 4)}`, bold('blue')); l(84, `|f(z)| = ${dec(v(), 4)}`, bold('yellow')); l(120, 'pink: the point 1', bold('pink'));
      }
      const start = () => { w = 'i'; T.v = 3; };
      const goals = fig.goals({
        state: () => [w.charCodeAt(0), T.v],
        targets: [
          { goal: 'Find a way to the edge on which $|f|$ becomes smaller than $0.001$.', setup: start, check: () => (v() < 0.001 || `$|f|=${v().toFixed(4)}$.`), why: 'On the straight way to $1$ we have $f(r)=\\exp(-\\frac{1+r}{1-r})$, and this tends to $0$.' },
          { goal: 'Find a way to the edge on which $|f|$ becomes larger than $0.95$.', setup: start, check: () => (v() > 0.95 || `$|f|=${v().toFixed(4)}$.`), why: 'At each point of the edge different from $1$ the limit of $|f|$ is $1$.' },
          { goal: 'Take the circle to $1$, and make $|f|$ smaller than $0.3$.', setup: start, impossible: true, check: () => (w !== 'c' ? 'take the circle.' : `$|f|=${v().toFixed(4)}$.`), why: 'On this circle $|f|=e^{-1}\\approx0.368$ everywhere. The circle touches the edge at $1$, and on this way the limit is not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large can the value at a point be?
  kernel: {
    height: 300, last: 250,
    desc: 'The unit disk with a point, the largest disk around it, and two bars.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), W = slider(fig, 'cx-u', 6, () => change()); const change = () => { goals.update(); draw(); }, x = () => W.v / 20, v = () => kernel(x()), sq = (/** @type {number} */ y) => y / Math.PI;
      function draw() {
        W.show(dec(x(), 2)); fig.clear(); frame(P, 142, 126); const U = 84, c = -48; ring(P, [c, 0], U, { fill: 'none', stroke: paint('mute'), 'stroke-width': 2 }); ring(P, [c + U * x(), 0], U * (1 - x()), { fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 1.8 }); P.dot([c, 0], 3.5, paint('mute')); P.dot([c + U * x(), 0], 5.5, paint('yellow')); const h = (/** @type {number} */ y) => Math.min(204, 30 * sq(y)); P.path([[56, -100], [138, -100]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path(corners(64, -100, 28, h(v()[0])), { close: 1, fill: wash('yellow', 55), stroke: paint('yellow'), 'stroke-width': 1.4 }); P.path(corners(102, -100, 28, h(v()[1])), { close: 1, fill: wash('blue', 45), stroke: paint('blue'), 'stroke-width': 1.4 });
        const l = lines(fig, 312); l(48, `|w| = ${dec(x(), 2)}`, BOLD); l(84, `bound: ${dec(sq(v()[1]), 3)}`, bold('blue')); l(108, `true maximum: ${dec(sq(v()[0]), 3)}`, bold('yellow')); if (30 * sq(v()[1]) > 204) l(144, 'the blue bar is cut off');
      }
      const start = () => { W.v = 6; };
      const goals = fig.goals({
        state: () => [W.v],
        targets: [
          { goal: 'Find a point where the true maximum is larger than $2$.', setup: start, check: () => (sq(v()[0]) > 2 || `the maximum is $${sq(v()[0]).toFixed(3)}$.`), why: 'The maximum is $\\frac1{\\pi(1-|w|^2)^2}$. It grows without a bound at the edge.' },
          { goal: 'Find a point where the bound is the true maximum.', setup: start, check: () => (W.v === 0 || 'the bound is larger.'), why: 'For $w=0$ the disk is the whole unit disk, and the constant function reaches the bound $\\frac1\\pi$.' },
          { goal: 'Find a point where the true maximum is smaller than $0.3$.', setup: start, impossible: true, check: () => (`the maximum is $${sq(v()[0]).toFixed(3)}$.`), why: 'The constant function $\\frac1{\\sqrt\\pi}$ has the norm $1$ and the square $\\frac1\\pi\\approx0.318$ at each point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // From a circle to an ellipse.
  ellipse: {
    height: 300, last: 250,
    desc: 'The unit circle, and the ellipse to which the map sends it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), M = slider(fig, 'cx-m', 1, () => change()), A = slider(fig, 'cx-q', 0, () => change()); const change = () => { goals.update(); draw(); }, m = () => M.v / 10, a = () => 30 * A.v, K = () => (1 + m()) / (1 - m()), curve = () => range(0, 71).map((i) => affine(m(), (a() * Math.PI) / 180, (i * Math.PI) / 36));
      function draw() {
        M.show(dec(m(), 1)); A.show(`${a()}°`); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const U = 62; ring(P, [0, 0], U, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }); P.path(curve().map((q) => /** @type {Pt} */ ([U * q[0], U * q[1]])), { close: 1, fill: wash('blue', 18), stroke: paint('blue'), 'stroke-width': 2.6 }); const t = (a() * Math.PI) / 360, L = U * (1 + m()), s = U * (1 - m()); P.path([[-L * Math.cos(t), -L * Math.sin(t)], [L * Math.cos(t), L * Math.sin(t)]], { stroke: paint('yellow'), 'stroke-width': 2.6 }); P.path([[s * Math.sin(t), -s * Math.cos(t)], [-s * Math.sin(t), s * Math.cos(t)]], { stroke: paint('green'), 'stroke-width': 2.6 });
        const l = lines(fig, 312); l(48, `|μ| = ${dec(m(), 1)}, angle ${a()}°`, BOLD); l(84, `long half axis: ${dec(1 + m(), 1)}`, bold('yellow')); l(108, `short half axis: ${dec(1 - m(), 1)}`, bold('green')); l(144, `ratio K = ${dec(K(), 2)}`, bold('blue'));
      }
      const start = () => { M.v = 1; A.v = 0; };
      const goals = fig.goals({
        state: () => [M.v, A.v],
        targets: [
          { goal: 'Find $\\mu$ for which the long axis is three times as long as the short one.', setup: start, check: () => (Math.abs(K() - 3) < 1e-9 || `the ratio is $${K().toFixed(2)}$.`), why: '$K=\\frac{1+|\\mu|}{1-|\\mu|}=3$ for $|\\mu|=\\frac12$.' },
          { goal: 'Find $\\mu\\ne0$ for which the long axis is vertical.', setup: start, check: () => (!M.v ? 'this is $\\mu=0$.' : a() === 180 || 'the long axis has another direction.'), why: 'The long axis has half the angle of $\\mu$. So $\\mu$ must have the angle $180^\\circ$.' },
          { goal: 'Take $|\\mu|=0.2$, and find an angle for which the ratio is larger than $2$.', setup: start, impossible: true, check: () => (M.v !== 2 ? 'take $|\\mu|=0.2$.' : `the ratio is $${K().toFixed(2)}$.`), why: 'The angle of $\\mu$ only turns the ellipse. The ratio depends on $|\\mu|$ alone, and here it is $1.5$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A hole that fills itself.
  shell: {
    height: 300, last: 250,
    desc: 'A square for the absolute values of z and w. A smaller square, the hole, is missing.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Z = slider(fig, 'cx-j', 2, () => change()), W = slider(fig, 'cx-l', 5, () => change()); const change = () => { goals.update(); draw(); }, z = () => Z.v / 10, w = () => W.v / 10, cross = () => z() <= 0.5, hits = () => cross() && w() <= 0.6;
      function draw() {
        Z.show(dec(z(), 1)); W.show(dec(w(), 1)); fig.clear(); frame(P, 142, 126); const U = 196, X = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([-94 + U * a, -92 + U * b]); P.path([X(0, 0), X(1, 0), X(1, 1), X(0, 1)], { close: 1, fill: wash('blue', 18), stroke: paint('blue'), 'stroke-width': 1.8 }); P.path([X(0, 0), X(0.5, 0), X(0.5, 0.6), X(0, 0.6)], { close: 1, fill: 'var(--inset)', stroke: paint('pink'), 'stroke-width': 2 }); P.path([X(z(), 0), X(z(), 1)], { stroke: paint('green'), 'stroke-width': 3 }); if (cross()) P.path([X(z(), 0), X(z(), 0.6)], { stroke: paint('pink'), 'stroke-width': 3, 'stroke-dasharray': '5 4' }); P.dot(X(z(), w()), 6, paint(hits() ? 'pink' : 'yellow')); P.text([4, -114], '|z|', SMALL, 0, 4); P.text([-120, 6], '|w|', SMALL, 0, 4);
        const l = lines(fig, 312); l(48, `|z| = ${dec(z(), 1)}`, bold('green')); l(72, cross() ? 'this disk meets the hole' : 'this disk avoids the hole'); l(108, `circle |w| = ${dec(w(), 1)}`, bold('yellow')); l(132, hits() ? 'it meets the hole' : 'it avoids the hole', bold(hits() ? 'pink' : 'green'));
      }
      const start = () => { Z.v = 2; W.v = 5; };
      const goals = fig.goals({
        state: () => [Z.v, W.v],
        targets: [
          { goal: 'Find a $z$ for which the whole disk of all $w$ avoids the hole.', setup: start, check: () => (!cross() || 'the disk meets the hole.'), why: 'For $|z|\\gt0.5$ the function $f(z,w)$ is holomorphic in $w$ on the whole disk $|w|\\lt1$. So the formula of Cauchy holds there.' },
          { goal: 'Find a $z$ whose disk meets the hole, and a circle in this disk that avoids it.', setup: start, check: () => (!cross() ? 'this disk avoids the hole.' : !hits() || 'the circle meets the hole.'), why: 'We can still write down the integral of Cauchy over this circle. It defines a function also inside of the hole.' },
          { goal: 'Take the circle $|w|=0.9$, and find a $z$ for which it meets the hole.', setup: start, impossible: true, check: () => (W.v !== 9 ? 'take the circle $|w|=0.9$.' : 'it avoids the hole.'), why: 'The hole lies in $|w|\\le0.6$. So this one circle works for all $z$ with $|z|\\lt1$, and the integral is holomorphic in $z$ too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
