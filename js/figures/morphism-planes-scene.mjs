// ABOUTME: The figures of the page on morphisms and fiber products: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/morphism-planes.mjs for the live figures.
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

/** The real zeros of t³ − mt² − c with their orders. @param {number} m @param {number} c @returns {{ t: number, k: number }[]} */
export function cubicZeros(m, c) {
  const f = (/** @type {number} */ t) => t ** 3 - m * t * t - c, turns = [0, (2 * m) / 3].sort((a, b) => a - b), cuts = [-6, ...turns, 6], /** @type {{ t: number, k: number }[]} */ out = [];
  if (near(m, 0) && near(c, 0)) return [{ t: 0, k: 3 }];
  if (!near(m, 0)) for (const t of turns) if (near(f(t), 0)) out.push({ t, k: 2 });
  for (let i = 1; i < cuts.length; i++) { let a = cuts[i - 1], b = cuts[i]; if (near(f(a), 0) || near(f(b), 0) || f(a) * f(b) > 0) continue; for (let j = 0; j < 60; j++) { const x = (a + b) / 2; if (f(a) * f(x) <= 0) b = x; else a = x; } out.push({ t: +((a + b) / 2).toFixed(9), k: 1 }); }
  return out.sort((a, b) => a.t - b.t);
}
/** The number of pairs (x, y) with the same image. @param {number[]} X the images of the points of X @param {number[]} Y */
export const pairs = (X, Y) => X.reduce((s, x) => s + Y.filter((y) => y === x).length, 0);
/** The real points of x² = s, y² = s − c. @param {number} s @param {number} c @returns {Pt[]} */
export function overS(s, c) { const both = (/** @type {number} */ q) => (q < 0 ? [] : q ? [-Math.sqrt(q), Math.sqrt(q)] : [0]); return both(s).flatMap((x) => both(s - c).map((y) => /** @type {Pt} */ ([x, y]))); }
/** The fiber of x² = a over the prime p. @param {number} p @param {number} a @returns {'two' | 'one' | 'double'} */
export function over(p, a) { const n = Array.from({ length: p }, (_, x) => x).filter((x) => (x * x - a) % p === 0).length; return p === 2 || a % p === 0 ? 'double' : n ? 'two' : 'one'; }
/** How many limits for t → 0 the arc tⁿ has in the line, the line with two origins and the projective line. @param {string} space @param {number} n */
export const limits = (space, n) => (space === 'proj' ? 1 : n < 0 ? 0 : n > 0 && space === 'two' ? 2 : 1);
const PRIMES = [2, 3, 5, 7, 11];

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



/** The terms of a polynomial with numbers in front, as text. @param {[number, string][]} T */
const sum = (T) => T.filter(([k]) => !near(k, 0)).map(([k, s], i) => `${k < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${near(Math.abs(k), 1) && s ? '' : num(Math.abs(k))}${s}`).join('') || '0';

export const FIGURES = {
  // A map from the line to the plane pulls functions back.
  back: {
    height: 330, last: 238,
    desc: 'Above: the curve of the points (t², t³) in the plane and the line g = 0. Below: the line with the coordinate t. The zeros of the function g(t², t³) are marked.',
    draw(fig) {
      const V = view(fig, 145, 115, 62, [0.9, 0], 2.2, 1.7), L = view(fig, 145, 285, 62, [0, 0], 2.2, 0.35), M = fig.control('ba-m', 2), C = fig.control('ba-c', 1), om = fig.control('ba-m-v'), oc = fig.control('ba-c-v'), m = () => +M.value / 2, c = () => +C.value / 2, Z = () => cubicZeros(m(), c()), k0 = () => Z().find((z) => near(z.t, 0))?.k ?? 0, change = () => { goals.update(); draw(); }; for (const s of [M, C]) s.addEventListener('input', change);
      function draw() {
        fig.clear(); om.textContent = num(m()); oc.textContent = num(c()); V.frame(); L.frame(); V.path(range(-1.6, 1.6, (t) => [t * t, t ** 3]), { stroke: paint('blue'), 'stroke-width': 2.5 }); V.line([-m(), 1], c(), { stroke: paint('yellow'), 'stroke-width': 2.5 });
        for (const { t, k } of Z()) { const z = /** @type {Pt} */ ([t * t, t ** 3]); if (V.inside(z)) V.dot(z, 3 + 2.5 * k, 'green'); if (Math.abs(t) <= 2.2) L.dot([t, 0], 3 + 2.5 * k, 'green'); }
        const l = lines(fig, 312); l(40, 'on the plane', bold('yellow')); l(64, `g = ${sum([[1, 'y'], [-m(), 'x'], [-c(), '']])}`, bold('yellow')); l(106, 'on the line', bold('green')); l(130, sum([[1, 't³'], [-m(), 't²'], [-c(), '']]), bold('green')); l(172, 'its real zeros'); Z().forEach(({ t, k }, i) => l(196 + 21 * i, `t = ${num(t)}, order ${k}`));
      }
      const setup = () => { M.value = 2; C.value = 1; }, now = () => (k0() ? `at $t=0$ the zero has the order $${k0()}$.` : '$g(t^2,t^3)$ is not $0$ at $t=0$.');
      const goals = fig.goals({
        state: () => [m(), c()],
        targets: [
          { goal: 'Make a zero of order $3$ at $t=0$.', setup, check: () => k0() === 3 || now(), hint: 'The line must go through $(0,0)$. Which slope is special?', why: 'The function $y$ becomes $t^3$. In the plane the line $y=0$ is the tangent of the curve at its cusp.' },
          { goal: 'Make a zero at $t=1$ and a zero at $t=0$.', setup, check: () => (k0() > 0 && Z().some((z) => near(z.t, 1))) || (k0() ? 'there is no zero at $t=1$.' : now()), hint: 'The line must go through $(0,0)$ and $(1,1)$.', why: 'The function $y-x$ becomes $t^3-t^2=t^2(t-1)$.' },
          { goal: 'Make a zero of order $1$ at $t=0$.', setup, impossible: true, check: () => now(), why: 'If $g$ is $0$ at $(0,0)$, it has no constant term. Then every term of $g(t^2,t^3)$ contains $t^2$. The map sends the functions that are $0$ at $(0,0)$ to functions that are $0$ at $t=0$, but it does not reach $t$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The closed subscheme f = 0 of the line.
  closed: {
    height: 280, last: 214,
    desc: 'The graph of f = xᵃ(x − 1)ᵇ(x + 1)ᶜ. The zeros on the axis are the points of the closed subscheme f = 0.',
    draw(fig) {
      const V = view(fig, 145, 130, 58, [0, 0], 2.3, 1.95), S = ['a', 'b', 'c'].map((k, i) => fig.control(`cl-${k}`, [1, 2, 0][i])), O = ['a', 'b', 'c'].map((k) => fig.control(`cl-${k}-v`)), e = () => S.map((s) => +s.value), dim = () => e().reduce((s, x) => s + x, 0), pts = () => e().filter((x) => x).length, change = () => { goals.update(); draw(); }; for (const s of S) s.addEventListener('input', change);
      const AT = [0, 1, -1], P = ['x', '(x − 1)', '(x + 1)'], UP = ['', '', '²', '³'];
      function draw() {
        fig.clear(); O.forEach((o, i) => { o.textContent = e()[i]; }); V.frame(); V.path(range(-2.3, 2.3, (x) => [x, x ** e()[0] * (x - 1) ** e()[1] * (x + 1) ** e()[2]], 600), { stroke: paint('blue'), 'stroke-width': 2.5 }); e().forEach((k, i) => { if (k) V.dot([AT[i], 0], 3 + 3 * k, 'green'); });
        const l = lines(fig, 312); l(40, `f = ${e().map((k, i) => (k ? P[i] + UP[k] : '')).join('') || '1'}`, bold('blue')); l(82, `points: ${pts()}`, bold('green')); l(106, `dim K[x]/(f) = ${dim()}`, bold('yellow')); l(148, dim() === 0 ? 'the empty scheme' : dim() === pts() ? 'reduced' : 'not reduced', bold(dim() === pts() ? 'mute' : 'pink'));
      }
      const setup = () => S.forEach((s, i) => { s.value = [1, 2, 0][i]; }), now = () => `there ${pts() === 1 ? 'is $1$ point' : `are $${pts()}$ points`}, and the dimension is $${dim()}$.`;
      const goals = fig.goals({
        state: () => e(),
        targets: [
          { goal: 'Find a subscheme with only one point and with the dimension $3$.', setup, check: () => (pts() === 1 && dim() === 3) || now(), hint: 'Use only one of the three factors.', why: 'The ring is for example $K[x]/(x^3)$. A function on it knows $f(0)$, $f\'(0)$ and $f\'\'(0)$.' },
          { goal: 'Find a reduced subscheme with three points.', setup, check: () => (pts() === 3 && dim() === 3) || now(), hint: 'Each factor may appear once.', why: 'The ring is $K[x]/(x^3-x)\\cong K\\times K\\times K$: a function is given by its three values.' },
          { goal: 'Find a subscheme with more points than its dimension.', setup, impossible: true, check: () => now(), why: 'For $n$ points there is a polynomial with any given $n$ values. So the ring $K[x]/(f)$ maps onto $K^n$, and its dimension is at least $n$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A fiber product of finite sets.
  pairs: {
    height: 330,
    desc: 'Three points of X on the left and three points of Y below, each with one of three colours: its image in S. The square of a pair is filled if both points have the same colour.',
    draw(fig) {
      const P = fig.plane(290, 145, 1, 150, 135, true), COLOR = ['yellow', 'blue', 'pink'], NAME = ['yellow', 'blue', 'pink']; let X = [0, 0, 1], Y = [0, 1, 2]; const change = () => { goals.update(); draw(); }, n = () => pairs(X, Y);
      function draw() {
        fig.clear(); const cx = (/** @type {number} */ i) => -50 + 70 * i, cy = (/** @type {number} */ j) => 90 - 70 * j;
        X.forEach((s, j) => Y.forEach((t, i) => P.path(corners(cx(i) - 30, cy(j) - 30, 60, 60), { close: 1, stroke: paint(s === t ? COLOR[s] : 'line'), 'stroke-width': s === t ? 2.5 : 1.2, fill: s === t ? wash(COLOR[s], 30) : 'var(--inset)' })));
        const dot = (/** @type {Pt} */ z, /** @type {number} */ s, /** @type {string} */ key, /** @type {string} */ label, /** @type {() => void} */ go) => { P.dot(z, 15, paint(COLOR[s])); P.tap(key, `${label}: ${NAME[s]}`, null, corners(z[0] - 24, z[1] - 24, 48, 48), go); };
        X.forEach((s, j) => dot([-120, cy(j)], s, 'x' + j, `point ${j + 1} of X`, () => { X = X.map((v, k) => (k === j ? (v + 1) % 3 : v)); change(); })); Y.forEach((s, i) => dot([cx(i), -105], s, 'y' + i, `point ${i + 1} of Y`, () => { Y = Y.map((v, k) => (k === i ? (v + 1) % 3 : v)); change(); }));
        fig.write(290, 302, `pairs with the same image: ${n()} of 9`, { ...THICK, ...mid('green') }); fig.write(290, 326, COLOR.map((_, s) => X.filter((v) => v === s).length + '·' + Y.filter((v) => v === s).length).join(' + ') + ` = ${n()}`);
      }
      const setup = () => { X = [0, 0, 1]; Y = [0, 1, 2]; }, now = () => `there ${n() === 1 ? 'is $1$ pair' : `are $${n()}$ pairs`}.`;
      const goals = fig.goals({
        state: () => [X, Y],
        targets: [
          { goal: 'Make exactly six pairs.', setup, check: () => n() === 6 || now(), hint: 'All points of $X$ can have the same colour.', why: 'For example $3\\cdot2=6$. Over each point of $S$ the pairs form a full rectangle.' },
          { goal: 'Make no pair at all.', setup, check: () => n() === 0 || now(), hint: 'No colour may appear on both sides.', why: 'The images of $X$ and $Y$ in $S$ have no common point. The fiber product is empty.' },
          { goal: 'Make exactly seven pairs.', setup, impossible: true, check: () => now(), why: 'The number is $\\sum_sx_sy_s$, where $x_s$ and $y_s$ count the points of the colour $s$. If one side has a single colour, we get a multiple of $3$. If both sides have at least two colours, we get at most $2\\cdot2+1\\cdot1=5$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The fiber product of two double covers of the line.
  product: {
    height: 290, last: 262,
    desc: 'The real points (x, y) with x² = y² + c, and the points among them that lie over one value of s.',
    draw(fig) {
      const V = view(fig, 145, 140, 52, [0, 0], 2.5, 2.5), C = fig.control('pr-c', 2), S = fig.control('pr-s', 4), oc = fig.control('pr-c-v'), os = fig.control('pr-s-v'), c = () => +C.value / 2, s = () => +S.value / 2, Z = () => overS(s(), c()), change = () => { goals.update(); draw(); }; for (const x of [C, S]) x.addEventListener('input', change);
      function draw() {
        fig.clear(); oc.textContent = num(c()); os.textContent = num(s()); V.frame(); const style = { stroke: paint('blue'), 'stroke-width': 2.5 }, r = Math.sqrt(Math.abs(c())); if (c()) for (const k of [-1, 1]) V.path(range(-1.9, 1.9, (t) => (c() > 0 ? [k * r * Math.cosh(t * 1.2), r * Math.sinh(t * 1.2)] : [r * Math.sinh(t * 1.2), k * r * Math.cosh(t * 1.2)]), 400), style); else for (const k of [-1, 1]) V.path([[-2.5, -2.5 * k], [2.5, 2.5 * k]], style);
        for (const z of Z()) V.dot(z, 7, 'yellow'); if (!c()) V.P.ring(V.at([0, 0]), 0.28, { stroke: paint('pink'), 'stroke-width': 2.5 });
        const l = lines(fig, 312); l(40, `X: s = x²`); l(64, `Y: s = y²${c() ? (c() > 0 ? ' + ' : ' − ') + num(Math.abs(c())) : ''}`); l(100, 'X ×_S Y', bold('blue')); l(124, `x² − y² = ${num(c())}`, bold('blue')); l(148, c() ? 'smooth' : 'singular at (0, 0)', bold(c() ? 'green' : 'pink')); l(190, `over s = ${num(s())}`, bold('yellow')); l(214, `${Z().length} real ${Z().length === 1 ? 'point' : 'points'}`, bold('yellow'));
      }
      const setup = () => { C.value = 2; S.value = 4; }, now = () => (c() ? 'the curve is smooth.' : 'the curve is singular, but $c=0$.');
      const goals = fig.goals({
        state: () => [c(), s()],
        targets: [
          { goal: 'Both lines $X$ and $Y$ are smooth. Make a fiber product that is not smooth.', setup, check: () => c() === 0 || now(), hint: 'Each of the two maps has one value of $s$ with only one point over it. Make these two values equal.', why: 'The curve $x^2=y^2$ consists of two lines through $(0,0)$. There both maps have the derivative $0$.' },
          { goal: 'Take a smooth fiber product. Find $s$ with exactly two real points over it.', setup, check: () => (!c() ? '$c$ is $0$.' : Z().length === 2 || `there are $${Z().length}$ real points.`), hint: 'For $X$ there is only one point over $s=0$, and for $Y$ only one over $s=c$. Try the larger one of these two values.', why: 'One map has two points over $s$ and the other one has one point. The numbers are multiplied: $2\\cdot1=2$.' },
          { goal: 'Find $c\\ne0$ for which the fiber product is singular.', setup, impossible: true, check: () => now(), why: 'At a singular point both derivatives $2x$ and $-2y$ of $x^2-y^2-c$ are $0$. So the point is $(0,0)$, and there $c=x^2-y^2=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three families over the line.
  fiber: {
    height: 290, last: 190,
    desc: 'The real points of the fiber over t of one of three families in the plane with the coordinates x and y.',
    draw(fig) {
      const V = view(fig, 145, 140, 52, [0, 0], 2.5, 2.5), T = fig.control('fi-t', 2), ot = fig.control('fi-t-v'), t = () => +T.value / 2; let k = 'node'; const change = () => { goals.update(); draw(); }, show = fig.choice('fi-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); T.addEventListener('input', change);
      const say = () => /** @type {[string, string, string]} */ (k === 'node' ? [`xy = ${num(t())}`, t() ? 'one curve, smooth' : 'two lines that cross', t() ? 'green' : 'pink'] : k === 'double' ? [t() ? `x² = ${near(Math.abs(t()), 1) ? (t() < 0 ? '−' : '') : num(t())}y` : 'x² = 0', t() ? 'one curve, smooth' : 'a line, counted twice', t() ? 'green' : 'pink'] : [t() ? `${near(Math.abs(t()), 1) ? (t() < 0 ? '−' : '') : num(t())}x = 0` : '0 = 0', t() ? 'one line' : 'the whole plane', t() ? 'green' : 'pink']);
      function draw() {
        show(); fig.clear(); ot.textContent = num(t()); V.frame(k === 'jump' && !t() ? wash('blue', 25) : undefined); const style = { stroke: paint('blue'), 'stroke-width': 2.5 };
        if (k === 'node') { if (t()) for (const s of [-1, 1]) V.path(range(-1.6, 1.6, (u) => [s * Math.sqrt(Math.abs(t())) * Math.exp(u), s * Math.sign(t()) * Math.sqrt(Math.abs(t())) * Math.exp(-u)], 400), style); else { V.path([[-2.5, 0], [2.5, 0]], style); V.path([[0, -2.5], [0, 2.5]], style); } }
        else if (k === 'double') { if (t()) V.path(range(-2.5, 2.5, (x) => [x, (x * x) / t()], 800), style); else V.path([[0, -2.5], [0, 2.5]], { ...style, 'stroke-width': 7 }); }
        else if (t()) V.path([[0, -2.5], [0, 2.5]], style);
        const l = lines(fig, 312), [eq, word, c] = say(); l(46, `t = ${num(t())}`, bold('yellow')); l(88, 'the fiber', bold('blue')); l(112, eq, bold('blue')); l(154, word, bold(c));
      }
      const setup = () => { k = 'node'; T.value = 2; }, now = () => `the fiber is: ${say()[1]}.`;
      const goals = fig.goals({
        state: () => [k, t()],
        targets: [
          { goal: 'Find a fiber that is a line as a set, but not as a scheme.', setup, check: () => (k === 'double' && t() === 0) || now(), hint: 'One of the families consists of parabolas.', why: 'The fiber of $x^2=ty$ over $0$ is $\\operatorname{Spec}K[x,y]/(x^2)$. The parabolas become steeper, and their two sides come together.' },
          { goal: 'Find a fiber that has a larger dimension than the others.', setup, check: () => (k === 'jump' && t() === 0) || now(), hint: 'For which $t$ does an equation disappear?', why: 'For $t=0$ the equation $tx=0$ says nothing. The fiber is the whole plane.' },
          { goal: 'Find $t\\ne0$ for which the fiber of $xy=t$ consists of two lines.', setup, impossible: true, check: () => (k !== 'node' ? 'this is another family.' : t() ? now() : '$t$ is $0$.'), why: 'If $xy-t=(ax+by+c)(a\'x+b\'y+c\')$, then the squares $x^2$ and $y^2$ must cancel. So the factors are, up to numbers, $x+c$ and $y+c\'$. No terms with $x$ or $y$ alone means $c=c\'=0$, and then $t=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // x² = a over the primes p.
  family: {
    height: 290, last: 262,
    desc: 'A table with a column for each prime 2, 3, 5, 7, 11 and a row for each number a from 0 to 6. The marked cell shows the fiber of x² = a over p. The cells keep the colour of what was found there.',
    draw(fig) {
      const V = view(fig, 145, 130, 34, [2, 3], 2.6, 3.6); let z = /** @type {Pt} */ ([1, 1]), seen = new Set(['1,1']); const p = () => PRIMES[z[0]], a = () => z[1], k = () => over(p(), a()), change = () => { seen.add(z.join()); goals.update(); draw(); }, C = { two: 'green', one: 'blue', double: 'pink' };
      function draw() {
        fig.clear(); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const on = seen.has(`${i},${j}`), kind = over(PRIMES[i], j); V.region([[i - 0.45, j - 0.45], [i + 0.45, j - 0.45], [i + 0.45, j + 0.45], [i - 0.45, j + 0.45]], { fill: on ? wash(C[kind], 35) : 'var(--inset)', stroke: paint(on ? C[kind] : 'line'), 'stroke-width': on ? 2 : 1 }); }
        PRIMES.forEach((q, i) => V.P.text(V.at([i, -0.6]), String(q), mid('mute'), 0, 17)); for (let j = 0; j < 7; j++) V.P.text(V.at([-0.6, j]), String(j), mid('mute'), -8, 5);
        V.drag('z', 'the cell', z, { step: 1, ok: (/** @type {Pt} */ w) => w[0] >= 0 && w[0] <= 4 && w[1] >= 0 && w[1] <= 6, say: (/** @type {Pt} */ w) => `p = ${PRIMES[w[0]]}, a = ${w[1]}` }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312), roots = Array.from({ length: p() }, (_, x) => x).filter((x) => (x * x - a()) % p() === 0); l(40, `p = ${p()}, a = ${a()}`, bold('yellow')); l(76, `x² = ${a() % p()} modulo ${p()}`); l(100, roots.length ? `x = ${roots.join(' or ')}` : 'no solution'); l(142, { two: 'two points', one: 'one point, field with', double: 'one point,' }[k()], bold(C[k()])); if (k() !== 'two') l(166, k() === 'one' ? `${p() ** 2} elements` : 'counted twice', bold(C[k()])); l(238, '→ prime p,  ↑ a', { ...START, ...mid('mute') });
      }
      const setup = () => { z = [1, 1]; seen = new Set(['1,1']); }, now = () => `the fiber over $p=${p()}$ for $a=${a()}$ is: ${{ two: 'two points', one: 'one point with a larger field', double: 'one point, counted twice' }[k()]}.`;
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Take $p=5$. Find a fiber that is one point with a field of $25$ elements.', setup, check: () => (p() === 5 && k() === 'one') || now(), hint: 'The squares modulo $5$ are $0,1,4$.', why: 'The polynomials $x^2-2$ and $x^2-3$ have no root modulo $5$. So $\\mathbb F_5[x]/(x^2-a)$ is a field with $25$ elements for $a=2$ and $a=3$.' },
          { goal: 'Find a point that counts twice, with $p\\ne2$ and $a\\ne0$.', setup, check: () => (k() === 'double' && p() !== 2 && a() !== 0) || (k() === 'double' ? (p() === 2 ? '$p$ is $2$.' : '$a$ is $0$.') : now()), hint: 'Modulo $p$ the number $a$ must be $0$.', why: 'If $p$ divides $a$, the equation becomes $x^2=0$ modulo $p$.' },
          { goal: 'Take $p=2$. Find a fiber with two points.', setup, impossible: true, check: () => (p() !== 2 ? 'this is another prime.' : now()), why: 'Modulo $2$ we have $a^2=a$, so $x^2-a=(x-a)^2$. The two roots are always equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many limits does an arc have?
  arc: {
    height: 280, last: 190,
    desc: 'The points (t, tⁿ) for t other than 0. The vertical direction is one of three spaces, and it is drawn so that infinity lies at the ends. The limits for t to 0 are marked.',
    draw(fig) {
      const V = view(fig, 145, 130, 58, [0, 0], 2.2, 1.9), N = fig.control('ar-n', 1), on = fig.control('ar-n-v'), n = () => +N.value; let k = 'line'; const change = () => { goals.update(); draw(); }, show = fig.choice('ar-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), L = () => limits(k, n()); N.addEventListener('input', change);
      const h = (/** @type {number} */ y) => (1.55 * y) / Math.sqrt(1 + y * y);
      function draw() {
        show(); fig.clear(); on.textContent = num(n()); V.P.path([[-2.2, -1.9], [2.2, -1.9], [2.2, 1.9], [-2.2, 1.9]], { close: 1, fill: 'var(--inset)', stroke: paint('line') }); V.path([[-2.2, 0], [2.2, 0]], { stroke: paint('line'), 'stroke-width': 1 }); V.path([[0, -1.55], [0, 1.55]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        for (const s of [-1, 1]) V.path(range(0.004, 2.2, (t) => [s * t, h((s * t) ** n())], 500), { stroke: paint('blue'), 'stroke-width': 2.5 });
        for (const y of [-1.55, 1.55]) { if (k === 'proj') V.dot([0, y], n() < 0 ? 8 : 4, n() < 0 ? 'green' : 'mute'); else V.P.ring(V.at([0, y]), 0.08, { stroke: paint(n() < 0 ? 'pink' : 'mute'), 'stroke-width': 2, fill: 'var(--inset)' }); }
        if (n() >= 0) { const y = h(n() ? 0 : 1); if (k === 'two') { V.dot([0, 0.14], n() ? 7 : 4, n() ? 'green' : 'mute'); V.dot([0, -0.14], n() ? 7 : 4, n() ? 'green' : 'mute'); if (!n()) V.dot([0, y], 7, 'green'); } else V.dot([0, y], 8, 'green'); } else if (k === 'two') { V.dot([0, 0.14], 4, 'mute'); V.dot([0, -0.14], 4, 'mute'); }
        const l = lines(fig, 312); l(46, `the arc ${n() === 0 ? '1' : n() === 1 ? 't' : `t^{${num(n())}}`}`, bold('blue')); l(88, `limits for t → 0: ${L()}`, bold(L() === 1 ? 'green' : 'pink')); l(130, k === 'proj' ? 'both ends are the point ∞' : 'the ends do not belong'); l(154, k === 'proj' ? 'of the projective line' : 'to the space');
      }
      const setup = () => { k = 'line'; N.value = 1; }, now = () => `the arc has $${L()}$ ${L() === 1 ? 'limit' : 'limits'}.`;
      const goals = fig.goals({
        state: () => [k, n()],
        targets: [
          { goal: 'Find an arc with two limits.', setup, check: () => L() === 2 || now(), hint: 'One of the spaces has two points in the same place.', why: 'Every neighbourhood of each of the two origins contains the points $t$ for small $t\\ne0$.' },
          { goal: 'Find an arc in the line that has no limit.', setup, check: () => (k !== 'line' ? 'this is another space.' : L() === 0 || now()), hint: 'The arc must leave the line.', why: 'The arc $t^{-1}$ goes to infinity, and the line has no point there.' },
          { goal: 'Find an arc in the projective line that has no limit.', setup, impossible: true, check: () => (k !== 'proj' ? 'this is another space.' : now()), why: 'We write the arc as $[t^n:1]$. If $n\\lt0$, this is the same as $[1:t^{-n}]$, and its limit is $[1:0]=\\infty$. In general we multiply by a power of $t$ until both entries have no pole and one of them is not $0$ at $t=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
