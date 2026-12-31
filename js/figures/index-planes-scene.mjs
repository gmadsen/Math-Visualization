// ABOUTME: The figures of the page on the index theorem: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/index-planes.mjs for the live figures.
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
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
/** The kernel and the cokernel of -i d/dx - a on a circle of length 2π, or on an interval without conditions at its ends. @param {string} s @param {number} a */
export const small = (s, a) => (s === 'i' ? { ker: 1, coker: 0 } : { ker: +Number.isInteger(a), coker: +Number.isInteger(a) });
/** Principal symbols of operators in the plane, as complex numbers. @type {Record<string, (x: number, y: number) => Pt>} */
export const SYMBOLS = {
  l: (x, y) => [-(x * x + y * y), 0], w: (x, y) => [y * y - x * x, 0], h: (_x, y) => [y * y, 0], c: (x, y) => [-y / 2, x / 2],
  b: (x, y) => [-y / 2, x / 2], a: (x, y) => [y / 2, x / 2], q: (x, y) => [(y * y - x * x) / 4, (-2 * x * y) / 4],
};
/** How often a symbol goes around 0 while the direction runs once around the circle. @param {string} o */
export const turns = (o) => { const f = (/** @type {number} */ i) => SYMBOLS[o](Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)); let s = 0; for (const i of range(0, 119)) { const [a, b] = f(i), [c, d] = f(i + 1); s += Math.atan2(a * d - b * c, a * c + b * d); } return Math.round(s / (2 * Math.PI)) + 0; };
/** The smallest and the largest dimension of the space of holomorphic sections, over all line bundles of degree d on curves of genus g. @param {number} g @param {number} d @returns {Pt} */
export const sections = (g, d) => (d < 0 ? [0, 0] : d > 2 * g - 2 ? [d + 1 - g, d + 1 - g] : [Math.max(0, d + 1 - g), Math.floor(d / 2) + 1]);
/** Kernel and cokernel of d + d*, of ∂̄ on functions and of ∂̄ on vector fields for genus g. @param {string} o @param {number} g @returns {Pt} */
export const pair = (o, g) => (o === 'e' ? [2, 2 * g] : o === 'f' ? [1, g] : g === 0 ? [3, 0] : g === 1 ? [1, 1] : [0, 3 * g - 3]);
/** Positive and negative squares of a sum of k copies of K3, m of S² × S² and c of CP². @param {number} k @param {number} m @param {number} c @returns {Pt} */
export const squares = (k, m, c) => [3 * k + m + c, 19 * k + m];
/** The eigenvalue and its multiplicity for the k-th level on the sphere, for a line bundle of degree d. @param {number} d @param {number} k @returns {Pt} */
export const level = (d, k) => [k * (k + d + 1), 2 * k + d + 1];
/** The sum of e^(-tλ) over the levels from k = a on. @param {number} d @param {number} t @param {number} a */
export const trace = (d, t, a) => range(a, 90).reduce((s, k) => s + level(d, k)[1] * Math.exp(-t * level(d, k)[0]), 0);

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
  // Kernel, conditions, and the difference.
  jump: {
    height: 300, last: 250,
    desc: 'A line with the eigenvalues of the operator, and boxes for the kernel and the conditions.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'ix-a', 5, () => change()); let s = 'c'; const change = () => { goals.update(); draw(); }, showS = fig.choice('ix-s', () => s, (/** @type {string} */ v) => { s = v; change(); }), a = () => (A.v - 4) / 4, m = () => small(s, a());
      function draw() {
        showS(); A.show(dec(a(), 2)); fig.clear(); frame(P, 142, 126); const y = 50, X = (/** @type {number} */ x) => 34 * x; P.path([[-138, y], [138, y]], { stroke: paint(s === 'i' ? 'yellow' : 'mute'), 'stroke-width': s === 'i' ? 5 : 1.6 }); P.path([[0, y - 12], [0, y + 12]], { stroke: paint('mute'), 'stroke-width': 1.6 }); P.text([0, y - 26], '0', SMALL, 0, 4); P.text([0, y + 44], s === 'i' ? 'each number is an eigenvalue' : 'eigenvalues n − a', SMALL, 0, 4);
        if (s === 'c') for (const n of range(-5, 5)) { const e = n - a(); if (Math.abs(X(e)) < 134) P.dot([X(e), y], e === 0 ? 8 : 5, paint(e === 0 ? 'yellow' : 'blue')); }
        const r = (/** @type {number} */ v, /** @type {number} */ n, /** @type {string} */ c, /** @type {string} */ t) => { P.text([-126, v + 13], t, { ...SMALL, 'text-anchor': 'start' }, 0, 4); if (n) P.path(corners(20, v, 26, 26), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.6 }); else P.text([33, v + 13], 'none', SMALL, 0, 4); }; r(-54, m().ker, 'yellow', 'kernel'); r(-98, m().coker, 'pink', 'conditions');
        const l = lines(fig, 312); l(48, `a = ${dec(a(), 2)}`, BOLD); l(84, `dimension of the kernel: ${m().ker}`, bold('yellow')); l(108, `conditions: ${m().coker}`, bold('pink')); l(144, `index: ${m().ker - m().coker}`, bold('green'));
      }
      const start = () => { s = 'c'; A.v = 5; };
      const goals = fig.goals({
        state: () => [s.charCodeAt(0), A.v],
        targets: [
          { goal: 'Take the circle. Find a number $a$ for which the kernel is not $0$.', setup: start, check: () => (s !== 'c' ? 'take the circle.' : m().ker > 0 || 'no eigenvalue is $0$.'), why: 'If $a$ is a whole number, then $e^{iax}$ is a function on the circle, and $D_ae^{iax}=0$.' },
          { goal: 'Find a space on which the index is $1$.', setup: start, check: () => (m().ker - m().coker === 1 || 'the index is $0$.'), why: 'On the interval $e^{iax}$ is allowed for each $a$, and there are no conditions.' },
          { goal: 'Take the circle. Find a number $a$ for which the index is not $0$.', setup: start, impossible: true, check: () => (s !== 'c' ? 'take the circle.' : 'the index is $0$.'), why: 'The kernel and the condition appear together, for the same wave $e^{inx}$ with $n=a$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where is the symbol zero?
  symbol: {
    height: 300, last: 250,
    desc: 'A plane with the point xi, eta. Lines through the origin show where the symbol is zero.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let o = 'w', v = /** @type {Pt} */ ([1, 0.5]); const U = 50, change = () => { goals.update(); draw(); }, showO = fig.choice('ix-o', () => o, (/** @type {string} */ x) => { o = x; change(); }), val = () => SYMBOLS[o](...v), zero = () => Math.hypot(...val()) < 1e-9, put = (/** @type {Pt} */ n) => { if (n[0] === v[0] && n[1] === v[1]) return; v = n; change(); };
      function draw() {
        showO(); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); if (o === 'w') for (const q of [1, -1]) P.path([[-120, -120 * q], [120, 120 * q]], { stroke: paint('pink'), 'stroke-width': 3 }); if (o === 'h') P.path([[-140, 0], [140, 0]], { stroke: paint('pink'), 'stroke-width': 3 }); P.text([130, -14], 'ξ', SMALL, 0, 4); P.text([-14, 114], 'η', SMALL, 0, 4);
        P.drag('v', 'the point', [U * v[0], U * v[1]], { step: U / 2, ok: () => true, by: (/** @type {Pt} */ e) => [U * clamp(v[0] + Math.sign(e[0]) / 2, -2.5, 2.5), U * clamp(v[1] + Math.sign(e[1]) / 2, -2, 2)], say: () => `${dec(v[0], 1)}, ${dec(v[1], 1)}` }, (/** @type {Pt} */ w) => put([clamp(Math.round((2 * w[0]) / U) / 2, -2.5, 2.5) + 0, clamp(Math.round((2 * w[1]) / U) / 2, -2, 2) + 0]));
        const l = lines(fig, 312), [a, b] = val(), all = !v[0] && !v[1]; l(48, `(ξ, η) = (${dec(v[0], 1)}, ${dec(v[1], 1)})`, bold('yellow')); l(84, `symbol: ${o === 'c' ? `${dec(a + 0, 2)} ${b < 0 ? '−' : '+'} ${dec(Math.abs(b), 2)} i` : dec(a + 0, 2)}`); l(120, zero() ? (all ? 'zero at the origin, as always' : 'zero in this direction') : 'not zero here', bold(zero() && !all ? 'pink' : 'green')); l(156, o === 'l' || o === 'c' ? 'elliptic' : 'not elliptic', BOLD);
      }
      const start = () => { o = 'w'; v = [1, 0.5]; };
      const goals = fig.goals({
        state: () => [o.charCodeAt(0), ...v],
        targets: [
          { goal: 'Take $\\partial_x^2-\\partial_y^2$. Find a direction different from $(0,0)$ with the symbol $0$.', setup: start, check: () => (o !== 'w' ? 'take this operator.' : !v[0] && !v[1] ? 'this is the origin.' : zero() || 'the symbol is not $0$.'), why: 'The symbol is $\\eta^2-\\xi^2$. It is $0$ on two lines.' },
          { goal: 'Take $\\frac12(\\partial_x+i\\partial_y)$, and find a point with the symbol $i$.', setup: start, check: () => (o !== 'c' ? 'take this operator.' : Math.hypot(val()[0], val()[1] - 1) < 1e-9 || 'this is another value.'), why: 'The symbol is $\\frac i2(\\xi+i\\eta)$. It is $i$ for $\\xi=2$ and $\\eta=0$, and takes each complex value exactly once.' },
          { goal: 'Take $\\partial_x^2+\\partial_y^2$. Find a direction different from $(0,0)$ with the symbol $0$.', setup: start, impossible: true, check: () => (o !== 'l' ? 'take this operator.' : !v[0] && !v[1] ? 'this is the origin.' : 'the symbol is not $0$.'), why: 'The symbol is $-(\\xi^2+\\eta^2)$, and this is negative for all other real points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One turn of the direction.
  turn: {
    height: 300, last: 250,
    desc: 'On the left a direction on the unit circle, on the right the symbol for this direction with its path.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'ix-t', 2, () => change()); let o = 'b'; const change = () => { goals.update(); draw(); }, showO = fig.choice('ix-p', () => o, (/** @type {string} */ v) => { o = v; change(); }), unit = (/** @type {number} */ t) => { const p = SYMBOLS[o](Math.cos((t * Math.PI) / 6), Math.sin((t * Math.PI) / 6)), m = Math.hypot(...p); return /** @type {Pt} */ ([p[0] / m, p[1] / m]); };
      function draw() {
        showO(); T.show(`${30 * T.v}°`); fig.clear(); frame(P, 142, 126); const R = 46; for (const [cx, c, f] of /** @type {[number, string, (t: number) => Pt][]} */ ([[-71, 'blue', (t) => [Math.cos((t * Math.PI) / 6), Math.sin((t * Math.PI) / 6)]], [71, 'yellow', unit]])) {
          P.path([[cx - R - 12, 0], [cx + R + 12, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); P.path([[cx, -R - 12], [cx, R + 12]], { stroke: paint('mute'), 'stroke-width': 1 }); ring(P, [cx, 0], R, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); const n = 10 * T.v, L = range(0, n).map((i) => { const p = f(i / 10), r = R + (c === 'yellow' && Math.abs(turns(o)) > 1 ? (8 * i) / 120 : 0); return /** @type {Pt} */ ([cx + r * p[0], r * p[1]]); }); if (n) P.path(L, { fill: 'none', stroke: paint(c), 'stroke-width': 3 }); const e = L[L.length - 1]; P.path([[cx, 0], e], { stroke: paint(c), 'stroke-width': 2 }); P.dot(e, 6, paint(c)); }
        P.text([-71, 84], 'direction (ξ, η)', SMALL, 0, 4); P.text([71, 84], 'symbol', SMALL, 0, 4); const l = lines(fig, 312), [a, b] = unit(T.v), t = (turns(o) * T.v) / 12; l(48, `direction: ${dec(T.v / 12, 2)} ${T.v === 12 ? 'turn' : 'turns'}`, bold('blue')); l(84, `symbol: ${dec(a + 0, 2)} ${b < -1e-9 ? '−' : '+'} ${dec(Math.abs(b), 2)} i`, bold('yellow')); l(108, `its path: ${dec(t + 0, 2)} ${Math.abs(t) === 1 ? 'turn' : 'turns'}`, bold('yellow'));
      }
      const start = () => { o = 'b'; T.v = 2; };
      const goals = fig.goals({
        state: () => [o.charCodeAt(0), T.v],
        targets: [
          { goal: 'Go once around the circle with an operator whose symbol makes two turns.', setup: start, check: () => (T.v < 12 ? 'go around the whole circle.' : Math.abs(turns(o)) === 2 || `the number of turns of the symbol is $${turns(o)}$.`), why: 'The symbol of the square is the square of the symbol. So the angle is doubled.' },
          { goal: 'Find an operator and a direction for which the symbol, drawn with length $1$, is the number $1$.', setup: start, check: () => (Math.hypot(unit(T.v)[0] - 1, unit(T.v)[1]) < 1e-9 || 'the symbol is another number.'), why: 'A symbol that goes around $0$ takes each direction at some time.' },
          { goal: 'Take $\\partial_x^2+\\partial_y^2$. Find a direction for which the symbol is the number $1$.', setup: start, impossible: true, check: () => (o !== 'l' ? 'take this operator.' : 'the symbol is $-1$.'), why: 'The symbol is $-(\\xi^2+\\eta^2)$. It stays at $-1$, and makes no turn.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Both sides of the equation.
  both: {
    height: 300, last: 250,
    desc: 'Two bars for the degree and for one minus the genus, and below the known dimensions of the kernel and the cokernel.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'ix-g', 2, () => change()), D = slider(fig, 'ix-d', 6, () => change()); const change = () => { goals.update(); draw(); }, g = () => G.v, d = () => D.v - 3, ind = () => d() + 1 - g(), k = () => sections(g(), d()), span = (/** @type {number} */ a, /** @type {number} */ b) => (a === b ? String(a) : `${a} to ${b}`);
      function draw() {
        G.show(String(g())); D.show(neg(d())); fig.clear(); frame(P, 142, 126); const U = 13, X0 = -40, bar = (/** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ b, /** @type {string} */ c) => { const [p, q] = [Math.min(a, b), Math.max(a, b)]; if (p !== q) P.path(corners(X0 + U * p, y, U * (q - p), 20), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.6 }); }; P.path([[X0, -6], [X0, 112]], { stroke: paint('mute'), 'stroke-width': 1.6 }); bar(86, 0, d(), 'blue'); bar(56, d(), ind(), 'green'); bar(20, 0, ind(), 'yellow');
        const [a, b] = k(), row = (/** @type {number} */ y, /** @type {number} */ m, /** @type {number} */ n, /** @type {string} */ t) => { P.text([-134, y + 8], t, { ...SMALL, 'text-anchor': 'start' }, 0, 4); range(0, n - 1).forEach((i) => P.path(corners(-58 + 19 * i, y, 15, 16), { close: 1, fill: i < m ? wash('ink', 40) : 'none', stroke: paint('ink'), 'stroke-width': 1.4 })); if (!n) P.text([-58, y + 8], '0', { ...SMALL, 'text-anchor': 'start' }, 0, 4); }; row(-56, a, b, 'kernel'); row(-94, a - ind(), b - ind(), 'cokernel');
        const l = lines(fig, 312); l(48, `degree: ${neg(d())}`, bold('blue')); l(72, `1 − g: ${neg(1 - g())}`, bold('green')); l(96, `sum: ${neg(ind())}`, bold('yellow')); l(132, `kernel: ${span(a, b)}`); l(156, `cokernel: ${span(a - ind(), b - ind())}`); l(180, a === b ? 'the same for each L' : 'depends on L and C', a === b ? undefined : bold('pink'));
      }
      const start = () => { G.v = 2; D.v = 6; };
      const goals = fig.goals({
        state: () => [G.v, D.v],
        targets: [
          { goal: 'Take genus $2$, and find a degree with the index $3$.', setup: start, check: () => (g() !== 2 ? 'take genus $2$.' : ind() === 3 || `the index is $${ind()}$.`), why: '$d+1-2=3$ gives $d=4$. This is larger than $2g-2$, so the cokernel is $0$, and there are three independent sections.' },
          { goal: 'Find a genus and a degree for which the dimension of the kernel is not determined.', setup: start, check: () => (k()[0] !== k()[1] || 'the kernel has always the same dimension.'), hint: 'Choose a degree between $0$ and $2g-2$.', why: 'Different $L$ of the same degree have different kernels. But the difference of kernel and cokernel is the same for all.' },
          { goal: 'Take genus $1$. Find a degree for which the index is not equal to the degree.', setup: start, impossible: true, check: () => (g() !== 1 ? 'take genus $1$.' : `both are $${d()}$.`), why: 'For $g=1$ the part from the Todd class is $1-g=0$. A torus has a flat metric.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three operators on a surface.
  count: {
    height: 300, last: 250,
    desc: 'Boxes for the kernel and the cokernel of an operator on a surface.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'ix-h', 2, () => change()); let o = 'e'; const change = () => { goals.update(); draw(); }, showO = fig.choice('ix-q', () => o, (/** @type {string} */ v) => { o = v; change(); }), p = () => pair(o, G.v);
      function draw() {
        showO(); G.show(String(G.v)); fig.clear(); frame(P, 142, 126); const [a, b] = p(), row = (/** @type {number} */ y, /** @type {number} */ n, /** @type {string} */ c, /** @type {string} */ t) => { P.text([-134, y + 40], t, { ...SMALL, 'text-anchor': 'start' }, 0, 4); if (!n) P.text([-134, y + 14], 'none', { ...SMALL, 'text-anchor': 'start' }, 0, 4); range(0, n - 1).forEach((i) => P.path(corners(-134 + 22 * i, y, 18, 26), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.5 })); }; row(30, a, 'yellow', 'kernel'); row(-60, b, 'pink', 'cokernel');
        const l = lines(fig, 312); l(48, `genus ${G.v}`, BOLD); l(84, `kernel: ${a}`, bold('yellow')); l(108, `cokernel: ${b}`, bold('pink')); l(144, `index: ${neg(a - b)}`, bold('green'));
      }
      const start = () => { o = 'e'; G.v = 2; };
      const goals = fig.goals({
        state: () => [o.charCodeAt(0), G.v],
        targets: [
          { goal: 'Take $d+d^*$, and find a surface with the index $-4$.', setup: start, check: () => (o !== 'e' ? 'take $d+d^*$.' : p()[0] - p()[1] === -4 || `the index is $${p()[0] - p()[1]}$.`), why: 'The index is the Euler characteristic $2-2g$. It is $-4$ for $g=3$.' },
          { goal: 'Find a genus for which all three operators have the same index.', setup: start, check: () => (G.v === 1 || `for $d+d^*$ and for $\\bar\\partial$ on functions the numbers are $${2 - 2 * G.v}$ and $${1 - G.v}$.`), why: 'The three numbers are $2-2g$, $1-g$ and $3-3g$. They are equal only for the torus, where all are $0$.' },
          { goal: 'Take $d+d^*$, and find a surface with an odd index.', setup: start, impossible: true, check: () => (o !== 'e' ? 'take $d+d^*$.' : `the index is $${p()[0] - p()[1]}$.`), why: 'The kernel has always the dimension $2$, and $\\dim H^1=2g$ is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is the number whole?
  spin: {
    height: 300, last: 250,
    desc: 'Boxes for the positive and the negative squares of a manifold of dimension four.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'ix-k', 0, () => change()), M = slider(fig, 'ix-m', 1, () => change()), C = slider(fig, 'ix-c', 1, () => change()); const change = () => { goals.update(); draw(); }, q = () => squares(K.v, M.v, C.v), sig = () => q()[0] - q()[1], has = () => C.v === 0;
      function draw() {
        for (const s of [K, M, C]) s.show(String(s.v)); fig.clear(); frame(P, 142, 126); const put = (/** @type {number} */ y, /** @type {number} */ n, /** @type {string} */ c, /** @type {string} */ t) => { P.text([-134, y + 16], t, { ...SMALL, 'text-anchor': 'start' }, 0, 4); if (!n) P.text([-134, y - 6], 'none', { ...SMALL, 'text-anchor': 'start' }, 0, 4); range(0, n - 1).forEach((i) => P.path(corners(-134 + 27 * (i % 10), y - 18 - 23 * Math.floor(i / 10), 23, 19), { close: 1, fill: wash(c, 45), stroke: paint(c), 'stroke-width': 1.3 })); }; put(92, q()[0], 'blue', 'positive squares'); put(12, q()[1], 'pink', 'negative squares');
        const l = lines(fig, 312); l(48, `signature: ${q()[0]} − ${q()[1]} = ${neg(sig())}`, BOLD); l(84, `−σ/8 = ${dec(-sig() / 8 + 0, 3)}`, bold('yellow')); l(120, has() ? 'has a spin structure' : 'has no spin structure', bold(has() ? 'green' : 'pink')); if (has()) l(144, `index of D: ${neg(-sig() / 8 + 0)}`, bold('green'));
      }
      const start = () => { K.v = 0; M.v = 1; C.v = 1; };
      const goals = fig.goals({
        state: () => [K.v, M.v, C.v],
        targets: [
          { goal: 'Find a manifold with a spin structure and with the index $2$.', setup: start, check: () => (!has() ? 'this one has no spin structure.' : sig() === -16 || `the index is $${-sig() / 8 + 0}$.`), why: 'One $K3$ has the signature $3-19=-16$. The pieces $S^2\\times S^2$ do not change it.' },
          { goal: 'Find a manifold <em>without</em> a spin structure for which $-\\frac\\sigma8$ is a whole number.', setup: start, check: () => (has() ? 'this one has a spin structure.' : sig() % 8 === 0 || 'the number is not whole.'), why: 'With eight $\\mathbb{CP}^2$ the signature is a multiple of $8$. So a whole number alone does not give a spin structure.' },
          { goal: 'Find a manifold with a spin structure and with an odd index.', setup: start, impossible: true, check: () => (!has() ? 'this one has no spin structure.' : `the index is $${-sig() / 8 + 0}$.`), why: 'Without $\\mathbb{CP}^2$ the signature is $-16$ times the number of the $K3$. In general Rokhlin showed that the index is even in dimension $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two sums and one difference.
  heat: {
    height: 300, last: 250,
    desc: 'Two columns of bars, one for each operator. The bars show the levels, and the first column has one more level.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'ix-e', 1, () => change()), T = slider(fig, 'ix-u', 1, () => change()); const change = () => { goals.update(); draw(); }, t = () => 1 / 2 ** (6 - T.v), one = () => trace(D.v, t(), 0), two = () => trace(D.v, t(), 1);
      function draw() {
        D.show(String(D.v)); T.show(T.v === 6 ? '1' : `1/${2 ** (6 - T.v)}`); fig.clear(); frame(P, 142, 126); P.path([[0, -108], [0, 92]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.text([-68, 108], 'D*D', SMALL, 0, 4); P.text([68, 108], 'DD*', SMALL, 0, 4); for (const k of range(0, 7)) { const [e, m] = level(D.v, k), w = 6.4 * m * Math.exp(-t() * e), y = -106 + 25 * k; if (w > 0.4) { P.path(corners(-3 - w, y, w, 18), { close: 1, fill: wash(k ? 'blue' : 'yellow', 55), stroke: paint(k ? 'blue' : 'yellow'), 'stroke-width': 1.4 }); if (k) P.path(corners(3, y, w, 18), { close: 1, fill: wash('blue', 55), stroke: paint('blue'), 'stroke-width': 1.4 }); } }
        const l = lines(fig, 312); l(48, `sum for D*D: ${dec(one(), 3)}`, bold('blue')); l(72, `sum for DD*: ${dec(two(), 3)}`, bold('blue')); l(108, `difference: ${dec(one() - two(), 3)}`, bold('yellow'));
      }
      const start = () => { D.v = 1; T.v = 1; };
      const goals = fig.goals({
        state: () => [D.v, T.v],
        targets: [
          { goal: 'Find a degree and a time for which the first sum is less than $1.5$.', setup: start, check: () => (one() < 1.5 || `the sum is $${one().toFixed(2)}$.`), why: 'For $d=0$ the kernel has dimension $1$. At $t=1$ the other terms are already small.' },
          { goal: 'Find a degree for which the difference is $4$.', setup: start, check: () => (D.v === 3 || `the difference is $${D.v + 1}$.`), why: 'The difference is $d+1$, the index of $\\bar\\partial_L$ on the sphere. So $d=3$.' },
          { goal: 'Take $d=2$. Find a time for which the difference is not $3$.', setup: start, impossible: true, check: () => (D.v !== 2 ? 'take $d=2$.' : 'the difference is $3$.'), why: 'All terms with $k\\ge1$ occur in both sums. Only the three terms with the eigenvalue $0$ are left.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
