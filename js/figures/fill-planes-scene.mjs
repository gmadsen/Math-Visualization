// ABOUTME: The figures of the page on model categories: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/fill-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return x; };
/** For each point of B the points of X that a filler can take there. @param {number[]} i  A → B @param {number[]} u  A → X @param {number[]} v  B → Y @param {number[]} p  X → Y */
export const fillers = (i, u, v, p) => v.map((y, b) => p.map((_, x) => x).filter((x) => p[x] === y && i.every((c, a) => c !== b || u[a] === x)));
export const FIBRES = [0, 0, 0, 1];
/** Can we follow the path from 0 to e upstairs, if we start on the middle line, which ends at c? @param {string} k  'bar' at 4 or 'ramp' from 4 to 6 @param {number} c @param {number} e */
export const follow = (k, c, e) => e <= c || (k === 'ramp' && c >= 4);
/** Multiplication by n on the numbers modulo m: the kernel and the image. @param {number} n @param {number} m */
export const times = (n, m) => ({ kernel: range(0, m - 1).filter((x) => (n * x) % m === 0), image: [...new Set(range(0, m - 1).map((x) => (n * x) % m))].sort((a, b) => a - b) });
/** k arcs between a points and b points, the arc i from i mod a to i mod b: pieces and loops. @param {number} a @param {number} b @param {number} k */
export const arcs = (a, b, k) => { const c = range(0, a + b - 1); for (const i of range(0, k - 1)) { const [s, t] = [c[i % a], c[a + (i % b)]]; c.forEach((x, j) => { if (x === s) c[j] = t; }); } const pieces = new Set(c).size; return { pieces, loops: k - a - b + pieces }; };
/** A walk with the letters f, g from x to y and F, G back: where it ends, and the number of half turns around the circle. @param {string} w */
export const word = (w) => ({ at: w.length % 2 ? 'y' : 'x', half: [...w].reduce((s, c) => s + (c === 'f' || c === 'G' ? 1 : -1), 0) });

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
  // How many diagonal maps are there?
  lift: {
    height: 300, last: 250,
    desc: 'Four sets of points and the maps of a square.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const I = slider(fig, 'mq-i', 2, () => change()), U = slider(fig, 'mq-u', 2, () => change()), V = slider(fig, 'mq-v', 3, () => change()); const change = () => { goals.update(); draw(); }; const X = () => fillers([0, I.v - 1], [0, U.v - 1], [0, 0, V.v - 1], FIBRES), n = () => X().reduce((s, x) => s * x.length, 1);
      function draw() {
        I.show(String(I.v)); U.show(String(U.v)); V.show(String(V.v)); fig.clear(); frame(P, 142, 126); const A = /** @type {Pt[]} */ ([[-114, 102], [-80, 70]]), B = /** @type {Pt[]} */ ([[-114, -40], [-80, -40], [-46, -40]]), Y = /** @type {Pt[]} */ ([[34, -102], [76, -102], [112, -102]]), E = /** @type {Pt[]} */ ([[34, 92], [34, 52], [34, 12], [76, 12]]), t = [0, 0, V.v - 1];
        for (const i of [0, 1]) P.path([E[3 * i], Y[i]], { stroke: paint('line'), 'stroke-width': 2 }); go(P, A[0], B[0], 9, 'mute'); go(P, A[1], B[I.v - 1], 9, 'mute'); go(P, A[0], E[0], 9, 'mute'); go(P, A[1], E[U.v - 1], 9, 'mute'); t.forEach((y, b) => go(P, B[b], Y[y], 9, 'mute')); if (n()) X().forEach((x, b) => go(P, B[b], E[x[0]], 9, 'green', 2.6));
        for (const [Q, c] of /** @type {[Pt[], string][]} */ ([[A, 'blue'], [B, 'blue'], [E, 'yellow'], [Y, 'yellow']])) Q.forEach((z) => P.dot(z, 7, paint(c))); P.text([-132, 72], 'A', { ...NUM, fill: paint('blue') }, 0, 5); P.text([-132, -64], 'B', { ...NUM, fill: paint('blue') }, 0, 5); P.text([116, 62], 'X', { ...NUM, fill: paint('yellow') }, 0, 5); P.text([116, -72], 'Y', { ...NUM, fill: paint('yellow') }, 0, 5);
        const l = lines(fig, 312); l(48, 'choices for the points of B:', START); l(70, X().map((x) => x.length).join(' · '), BOLD); l(102, n() === 1 ? '1 diagonal map' : `${n()} diagonal maps`, bold(n() ? 'green' : 'pink'));
      }
      const start = () => { I.v = 2; U.v = 2; V.v = 3; };
      const goals = fig.goals({
        state: () => [I.v, U.v, V.v],
        targets: [
          { goal: 'Get exactly $9$ diagonal maps.', setup: start, check: () => (n() === 9 || `the number of diagonal maps is $${n()}$.`), why: '$i=1$, $u=1$ and $v=1$. Two points of $B$ are free, and each has three choices.' },
          { goal: 'Let each point of $B$ have a point of $X$ above its image, but let there be no diagonal map.', setup: start, check: () => (V.v === 3 ? 'there is nothing above the image of the third point.' : n() === 0 || `the number of diagonal maps is $${n()}$.`), why: '$i=1$ and $u=2$. Two points of $A$ go to the same point of $B$, but to different points of $X$.' },
          { goal: 'Let $A\\to B$ be injective, take $v=1$ or $v=2$, and get no diagonal map.', setup: start, impossible: true, check: () => (I.v === 1 ? '$A\\to B$ is not injective.' : V.v === 3 ? 'take $v=1$ or $v=2$.' : n() === 0 || `the number of diagonal maps is $${n()}$.`), why: 'Each point from $A$ has its value already, and for each other point we can choose one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we follow a path upstairs?
  path: {
    height: 300, last: 250,
    desc: 'Lines over an interval and a path in the interval.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const C = slider(fig, 'mq-c', 5, () => change()), T = slider(fig, 'mq-e', 3, () => change()); let k = 'bar'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('mq-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), ok = () => follow(k, C.v, T.v);
      function draw() {
        seen1(); C.show(String(C.v)); T.show(String(T.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([22 * x - 110, y]), top = 84, mid = 16, low = -92, S = { stroke: paint('blue'), 'stroke-width': 5 }; P.path([at(0, top), at(10, top)], S); P.path([at(0, mid), at(C.v, mid)], S); P.path(k === 'bar' ? [at(4, mid), at(4, top)] : [at(4, mid), at(6, top)], S); P.path([at(0, low), at(10, low)], { stroke: paint('mute'), 'stroke-width': 3 }); P.path([at(0, low), at(T.v, low)], { stroke: paint('yellow'), 'stroke-width': 6 }); P.dot(at(T.v, low), 7, paint('yellow'));
        const e = T.v, R = e <= C.v ? [at(0, mid), at(e, mid)] : ok() ? [at(0, mid), at(4, mid), ...(e <= 6 ? [at(e, mid + ((e - 4) * (top - mid)) / 2)] : [at(6, top), at(e, top)])] : [at(0, mid), at(C.v, mid)]; P.path(R, { stroke: paint(ok() ? 'green' : 'pink'), 'stroke-width': 9 }); P.dot(at(0, mid), 8, paint('yellow')); P.dot(R[R.length - 1], 8, paint(ok() ? 'green' : 'pink')); P.path([at(ok() ? e : C.v, 0), at(ok() ? e : C.v, low + 12)], { stroke: paint('mute'), 'stroke-dasharray': '4 5' });
        const l = lines(fig, 312); l(48, `path below: from 0 to ${e}`, bold('yellow')); l(72, ok() ? 'we can follow it' : `we are stuck at ${C.v}`, bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { k = 'bar'; C.v = 5; T.v = 3; };
      const goals = fig.goals({
        state: () => [k, C.v, T.v],
        targets: [
          { goal: 'The middle line ends before $10$. Follow the path up to $10$.', setup: start, check: () => (C.v === 10 ? 'the middle line must end earlier.' : T.v !== 10 ? 'let the path go to $10$.' : ok() || `we are stuck at $${C.v}$.`), why: 'With the ramp we can go up while we go on, if the middle line reaches the ramp.' },
          { goal: 'Take the ramp, and get stuck.', setup: start, check: () => (k !== 'ramp' ? 'take the ramp.' : !ok() || 'we can follow the path.'), why: 'The middle line ends before the ramp begins at $4$. The line on top lies over the whole interval, but this does not help.' },
          { goal: 'Take the bar. The middle line ends before $10$. Follow the path up to $10$.', setup: start, impossible: true, check: () => (k !== 'bar' ? 'take the bar.' : C.v === 10 ? 'the middle line must end earlier.' : T.v !== 10 ? 'let the path go to $10$.' : ok() || `we are stuck at $${C.v}$.`), why: 'On the bar we would have to stand still below while we climb. But the path below never stops.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does the tensor product forget?
  tensor: {
    height: 300, last: 250,
    desc: 'Two rings of numbers and a multiplication between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = slider(fig, 'mq-n', 2, () => change()), M = slider(fig, 'mq-m', 5, () => change()); const change = () => { goals.update(); draw(); }; const X = () => times(N.v, M.v), one = () => X().kernel.length, zero = () => M.v / X().image.length;
      function draw() {
        N.show(String(N.v)); M.show(String(M.v)); fig.clear(); frame(P, 142, 126); const q = X(), m = M.v, at = (/** @type {number} */ s, /** @type {number} */ i) => /** @type {Pt} */ ([s * 72 + 50 * Math.sin((2 * Math.PI * i) / m), 4 + 50 * Math.cos((2 * Math.PI * i) / m)]); for (const i of range(0, m - 1)) { const a = q.kernel.includes(i), b = q.image.includes(i); ring(P, at(-1, i), 6.5, { fill: a ? paint('green') : 'none', stroke: paint(a ? 'green' : 'mute'), 'stroke-width': 1.5 }); ring(P, at(1, i), 6.5, { fill: b ? paint('blue') : 'none', stroke: paint(b ? 'blue' : 'mute'), 'stroke-width': 1.5 }); } go(P, [-18, 4], [20, 4], 2, 'ink', 2); P.text([0, 20], `· ${N.v}`, NUM, 0, 5); P.text([-72, 92], 'degree 1', SMALL, 0, 5); P.text([72, 92], 'degree 0', SMALL, 0, 5);
        const l = lines(fig, 312); l(48, `H₀: ${zero()} element${zero() === 1 ? '' : 's'}`, bold('blue')); l(70, `H₁: ${one()} element${one() === 1 ? '' : 's'}`, bold('green'));
      }
      const start = () => { N.v = 2; M.v = 5; };
      const goals = fig.goals({
        state: () => [N.v, M.v],
        targets: [
          { goal: 'Take $n=6$, and give $H_1$ exactly $3$ elements.', setup: start, check: () => (N.v !== 6 ? 'take $n=6$.' : one() === 3 || `$H_1$ has $${one()}$ elements.`), why: '$m=3$, $9$ or $15$. Then $3$ is the greatest common divisor of $n$ and $m$.' },
          { goal: 'Take $n=4$, and let all numbers modulo $m$ lie in $H_1$.', setup: start, check: () => (N.v !== 4 ? 'take $n=4$.' : one() === M.v || `only $${one()}$ of them lie in $H_1$.`), why: '$m=2$ or $m=4$. Then the multiplication by $4$ is zero.' },
          { goal: 'Give $H_0$ and $H_1$ different numbers of elements.', setup: start, impossible: true, check: () => (zero() !== one() || `both have $${one()}$.`), why: 'Both have $\\gcd(n,m)$ elements. For a map of a finite group to itself, kernel and cokernel have the same size.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What is lost if we glue at once?
  glue: {
    height: 300, last: 250,
    desc: 'Points on the left and on the right, connected by arcs.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'mq-a', 2, () => change()), B = slider(fig, 'mq-b', 2, () => change()), K = slider(fig, 'mq-s', 2, () => change()); const change = () => { goals.update(); draw(); }; const X = () => arcs(A.v, B.v, K.v);
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); K.show(String(K.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ s, /** @type {number} */ i, /** @type {number} */ n) => /** @type {Pt} */ ([s * 96, 64 * ((n - 1) / 2 - i)]), E = range(0, K.v - 1).map((i) => `${i % A.v},${i % B.v}`); E.forEach((e, i) => { const same = E.filter((x) => x === e).length, j = E.slice(0, i).filter((x) => x === e).length, [s, t] = e.split(',').map(Number), p = at(-1, s, A.v), q = at(1, t, B.v), h = (j - (same - 1) / 2) * 42; P.path(range(0, 20).map((r) => { const w = r / 20; return /** @type {Pt} */ ([p[0] + w * (q[0] - p[0]), p[1] + w * (q[1] - p[1]) + 4 * h * w * (1 - w)]); }), { stroke: paint('green'), 'stroke-width': 3 }); }); for (const i of range(0, A.v - 1)) P.dot(at(-1, i, A.v), 9, paint('blue')); for (const i of range(0, B.v - 1)) P.dot(at(1, i, B.v), 9, paint('yellow'));
        const l = lines(fig, 312), x = X(); l(48, 'glued at once:', START); l(70, pts(x.pieces, 'point'), BOLD); l(106, 'glued with arcs:', START); l(128, pts(x.pieces, 'piece'), BOLD); l(150, pts(x.loops, 'loop'), bold('green'));
      }
      const start = () => { A.v = 2; B.v = 2; K.v = 2; };
      const goals = fig.goals({
        state: () => [A.v, B.v, K.v],
        targets: [
          { goal: 'Get one piece with $3$ loops.', setup: start, check: () => (X().pieces !== 1 ? `the number of pieces is $${X().pieces}$.` : X().loops === 3 || `the number of loops is $${X().loops}$.`), why: 'For example $a=b=1$ and $s=4$. If we glue at once, we only see one point.' },
          { goal: 'Get $3$ pieces with $3$ loops together.', setup: start, check: () => (X().pieces !== 3 ? `the number of pieces is $${X().pieces}$.` : X().loops === 3 || `the number of loops is $${X().loops}$.`), why: '$a=b=3$ and $s=6$: three circles.' },
          { goal: 'Take at most as many arcs as there are points on the right, and get a loop.', setup: start, impossible: true, check: () => (K.v > B.v ? 'there are too many arcs.' : X().loops > 0 || 'there is no loop.'), why: 'Here each arc has its own point on the right. So $S\\to B$ is injective, and then gluing at once is correct.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which points does the corner contain?
  corner: {
    height: 300, last: 250,
    desc: 'A grid of points with an L-shaped part.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'mq-p', 1, () => change()), C = slider(fig, 'mq-q', 1, () => change()); const change = () => { goals.update(); draw(); }; const miss = () => (4 - A.v) * (5 - C.v);
      function draw() {
        A.show(String(A.v)); C.show(String(C.v)); fig.clear(); frame(P, 142, 126); for (const x of range(0, 3)) for (const y of range(0, 4)) { const a = x < A.v, c = y < C.v, k = a && c ? 'green' : a ? 'blue' : c ? 'yellow' : ''; ring(P, [-66 + 44 * x, -88 + 44 * y], 13, { fill: k ? paint(k) : 'none', stroke: paint(k || 'mute'), 'stroke-width': 2 }); }
        const l = lines(fig, 312), g = A.v * C.v; l(48, `A × D: ${5 * A.v}`, bold('blue')); l(70, `B × C: ${4 * C.v}`, bold('yellow')); l(92, `in both: ${g}`, bold('green')); l(128, `corner: ${20 - miss()} of 20`, BOLD); l(150, `missing: ${miss()}`, START);
      }
      const start = () => { A.v = 1; C.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, C.v],
        targets: [
          { goal: 'Let exactly $10$ points be missing.', setup: start, check: () => (miss() === 10 || `the number of missing points is $${miss()}$.`), why: '$A$ has $2$ points and $C$ is empty. Then the corner is $A\\times D$.' },
          { goal: 'Let $C$ have $3$ points, and let the corner be everything.', setup: start, check: () => (C.v !== 3 ? 'give $C$ three points.' : miss() === 0 || `the number of missing points is $${miss()}$.`), why: '$A=B$. If one of the two maps is an isomorphism, the corner map is one too.' },
          { goal: 'Let exactly $7$ points be missing.', setup: start, impossible: true, check: () => (miss() === 7 || `the number of missing points is $${miss()}$.`), why: 'The missing points are the pairs of a point outside $A$ and a point outside $C$. Their number is a product of a number up to $4$ and a number up to $5$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What happens if we may go back?
  back: {
    height: 300, last: 250,
    desc: 'Two points, two arrows between them, and the walk so far.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let w = '', note = ''; const change = () => { goals.update(); draw(); }; const X = () => word(w), SHOW = /** @type {Record<string, string>} */ ({ f: 'f', g: 'g', F: 'f⁻¹', G: 'g⁻¹' });
      fig.press('mq-w', (/** @type {string} */ v) => { note = ''; if (v === '0') w = ''; else if ((v === 'f' || v === 'g') !== (X().at === 'x')) note = X().at === 'x' ? 'at x only f and g begin' : 'at y only f⁻¹ and g⁻¹ begin'; else if (w.length > 7) note = 'at most 8 letters'; else w += v; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const half = (/** @type {number} */ s) => range(0, 24).map((i) => /** @type {Pt} */ ([-62 * Math.cos((Math.PI * i) / 24), 36 + 62 * s * Math.sin((Math.PI * i) / 24)])), x = X(); P.path(half(1), { stroke: paint('blue'), 'stroke-width': 4 }); P.path(half(-1), { stroke: paint('yellow'), 'stroke-width': 4 }); P.path([[-4, 106], [8, 98], [-4, 90]], { stroke: paint('blue'), 'stroke-width': 3 }); P.path([[-4, -18], [8, -26], [-4, -34]], { stroke: paint('yellow'), 'stroke-width': 3 }); P.text([-24, 112], 'f', { ...NUM, fill: paint('blue') }, 0, 5); P.text([-24, -40], 'g', { ...NUM, fill: paint('yellow') }, 0, 5); disk(P, [-62, 36], 'x', x.at === 'x', 'green'); disk(P, [62, 36], 'y', x.at === 'y', 'green');
        P.path([[-124, -84], [124, -84]], { stroke: paint('mute'), 'stroke-width': 2 }); for (const i of range(-4, 4)) { P.path([[28 * i, -90], [28 * i, -78]], { stroke: paint('mute'), 'stroke-width': 2 }); P.text([28 * i, -108], neg(i), SMALL, 0, 5); } P.dot([14 * x.half, -84], 7, paint('green'));
        const l = lines(fig, 312); l(48, 'letters, first one on the left:', START); l(72, w ? [...w].map((c) => SHOW[c]).join(' ') : 'none', BOLD); l(104, `turns: ${dec(x.half / 2, 1)}`, bold('green')); if (note) l(136, note, bold('pink'));
      }
      const start = () => { w = ''; note = ''; };
      const goals = fig.goals({
        state: () => [w],
        targets: [
          { goal: 'Be at $x$ after exactly $4$ letters, with $0$ turns.', setup: start, check: () => (w.length !== 4 ? 'use exactly $4$ letters.' : X().half === 0 || `the number of turns is $${X().half / 2}$.`), why: 'For example $f$, $f^{-1}$, $g$, $g^{-1}$. Neighbours cancel, and this walk is the identity of $x$.' },
          { goal: 'Be at $x$ with $-2$ turns.', setup: start, check: () => (X().at !== 'x' ? 'you are at $y$.' : X().half === -4 || `the number of turns is $${X().half / 2}$.`), why: '$g$, $f^{-1}$, $g$, $f^{-1}$. No letters cancel here.' },
          { goal: 'Be at $x$ after an odd number of letters.', setup: start, impossible: true, check: () => (w.length % 2 === 0 ? 'the number of letters is even.' : X().at === 'x' || 'you are at $y$.'), why: 'Each letter goes from $x$ to $y$ or back.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
