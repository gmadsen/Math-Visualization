// ABOUTME: The figures of the page on the Sato–Tate law: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/trace-planes.mjs for the live figures.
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
const RAD = Math.PI / 180;
/** The primes up to n. @param {number} n */
export const primes = (n) => range(2, n).filter((k) => { for (let d = 2; d * d <= k; d++) if (k % d === 0) return false; return true; });
/** Curves y² = x³ + ax + b. The curves i and w have complex multiplication. @type {Record<string, { a: number, b: number, name: string }>} */
export const CURVES = { g: { a: 1, b: 1, name: 'x³ + x + 1' }, h: { a: -1, b: 1, name: 'x³ − x + 1' }, i: { a: -1, b: 0, name: 'x³ − x' }, w: { a: 0, b: 1, name: 'x³ + 1' } };
/** Whether the curve stays smooth modulo the prime p > 3. @param {string} c @param {number} p */
export const good = (c, p) => p > 3 && (4 * CURVES[c].a ** 3 + 27 * CURVES[c].b ** 2) % p !== 0;
/** The points modulo p, without the one at infinity. @param {string} c @param {number} p @returns {Pt[]} */
export const points = (c, p) => range(0, p - 1).flatMap((x) => range(0, p - 1).filter((y) => (x ** 3 + CURVES[c].a * x + CURVES[c].b - y * y) % p === 0).map((y) => /** @type {Pt} */ ([x, y])));
/** The trace p + 1 − N, from squares modulo p. @param {string} c @param {number} p */
export const trace = (c, p) => { const q = new Int8Array(p).fill(-1); q[0] = 0; for (let i = 1; i < p; i++) q[(i * i) % p] = 1; let s = 0; for (let x = 0; x < p; x++) s += q[((((x * x) % p) * x + CURVES[c].a * x + CURVES[c].b) % p + p) % p]; return s ? -s : 0; };
const P2 = primes(2000), SEEN = /** @type {Record<string, { p: number, t: number }[]>} */ ({});
/** The angles of all good primes up to 2000. @param {string} c */
export const angles = (c) => (SEEN[c] ??= P2.filter((p) => good(c, p)).map((p) => ({ p, t: Math.acos(trace(c, p) / (2 * Math.sqrt(p))) })));
/** The share of the angles below t in the law with the density (2/π) sin². @param {number} t */
export const below = (t) => t / Math.PI - Math.sin(2 * t) / (2 * Math.PI);
/** The shares of n equal pieces from 0 to 180 degrees. @param {number[]} ts @param {number} n */
export const shares = (ts, n) => { const h = Array(n).fill(0); for (const t of ts) h[Math.min(n - 1, Math.floor((t / Math.PI) * n + 1e-9))]++; return h.map((x) => (ts.length ? x / ts.length : 0)); };
/** What the law says for these pieces. @param {number} n */
export const law = (n) => range(0, n - 1).map((j) => below(((j + 1) * Math.PI) / n) - below((j * Math.PI) / n));
/** The mean of sin((n + 1)t)/sin t. @param {number[]} ts @param {number} n */
export const mean = (ts, n) => ts.reduce((s, t) => s + Math.sin((n + 1) * t) / Math.sin(t), 0) / ts.length;
/** Three sequences between 0 and 1. @param {string} k @param {number} n */
export const place = (k, n) => (k === 'f' ? (n % 5) / 5 : (k === 'r' ? n * Math.SQRT2 : Math.log10(n)) % 1);
/** The mean of the points k·x on the circle. @param {string} s @param {number} N @param {number} k @returns {Pt} */
export const centre = (s, N, k) => { let [a, b] = [0, 0]; for (let n = 1; n <= N; n++) { const t = 2 * Math.PI * k * place(s, n); a += Math.cos(t); b += Math.sin(t); } return [a / N, b / N]; };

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
const hist = (/** @type {any} */ P, /** @type {number[]} */ h, /** @type {number} */ top, /** @type {string} */ color) => { h.forEach((x, i) => { if (x) P.path(corners(-126 + 28 * i + 2, -90, 24, (190 * x) / top), { close: 1, fill: paint(color), stroke: 'none' }); }); P.path([[-130, -90], [130, -90]], { stroke: paint('mute'), 'stroke-width': 1.6 }); P.text([-124, -108], '0°', SMALL, 0, 4); P.text([0, -108], '90°', SMALL, 0, 4); P.text([118, -108], '180°', SMALL, 0, 4); };
/** The curve of the law over nine bars. @param {any} P @param {number} top */
const wave = (P, top) => P.path(range(0, 72).map((i) => [-126 + 3.5 * i, -90 + (190 * 2 * Math.sin((i * Math.PI) / 72) ** 2) / 9 / top]), { fill: 'none', stroke: paint('green'), 'stroke-width': 2.4, 'stroke-dasharray': '6 4' });

export const FIGURES = {
  // A prime gives an angle.
  count: {
    height: 300, last: 250,
    desc: 'On the left all points of a curve modulo a prime. On the right a half circle with the angle that belongs to the number of points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Q = [5, 7, 11, 13, 17, 19, 23, 29], S = slider(fig, 'sx-p', 3, () => change()); let c = 'g'; const change = () => { goals.update(); draw(); }, show = fig.choice('sx-c', () => c, (/** @type {string} */ v) => { c = v; change(); }), p = () => Q[S.v], a = () => trace(c, p()), t = () => Math.acos(a() / (2 * Math.sqrt(p())));
      function draw() {
        show(); S.show(String(p())); fig.clear(); frame(P, 142, 126); const q = p(), U = 120 / q; P.path(corners(-136, -60, 120, 120), { close: 1, fill: 'none', stroke: paint('line') }); for (const [x, y] of points(c, q)) P.dot([-136 + U * (x + 0.5), -60 + U * (y + 0.5)], Math.min(5, 0.42 * U), paint('blue'));
        const C = /** @type {Pt} */ ([75, -26]), R = 48, on = (/** @type {number} */ s) => /** @type {Pt} */ ([C[0] + R * Math.cos(s), C[1] + R * Math.sin(s)]); P.path(range(0, 36).map((i) => on(5 * i * RAD)), { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.6 }); P.path([on(0), on(Math.PI)], { stroke: paint('mute') }); P.path([C, on(t())], { stroke: paint('yellow'), 'stroke-width': 3 }); P.path([on(t()), [on(t())[0], C[1]]], { stroke: paint('mute'), 'stroke-dasharray': '4 4' }); P.dot(on(t()), 5, paint('yellow')); P.dot([on(t())[0], C[1]], 4, paint('green')); P.text([C[0] + R, C[1] - 18], '2√p', SMALL, 0, 4); P.text([C[0] - R, C[1] - 18], '−2√p', SMALL, 0, 4); P.text([C[0], C[1] - 18], '0', SMALL, 0, 4);
        const l = lines(fig, 312); l(48, `points: N = ${points(c, q).length + 1}`, bold('blue')); l(72, `p + 1 = ${q + 1}`); l(96, `a = p + 1 − N = ${neg(a())}`, bold('green')); l(120, `2√p = ${dec(2 * Math.sqrt(q), 2)}`); l(156, `angle: ${dec(t() / RAD, 1)}°`, bold('yellow'));
      }
      const start = () => { c = 'g'; S.v = 3; };
      const goals = fig.goals({
        state: () => [c.charCodeAt(0), S.v],
        targets: [
          { goal: 'Take the curve $y^2=x^3-x$, and find a prime for which $N$ is exactly $p+1$.', setup: start, check: () => (c !== 'i' ? 'take the curve $y^2=x^3-x$.' : a() === 0 || `$a=${a()}$.`), why: 'Then $a=0$, and the angle is $90$ degrees. For this curve it happens for every second prime or so. Section 5 explains it.' },
          { goal: 'Find a curve and a prime with an angle below $30$ degrees.', setup: start, check: () => (t() < 30 * RAD || `the angle is $${dec(t() / RAD, 1)}$ degrees.`), hint: 'The curve must have far fewer points than $p+1$.', why: '$y^2=x^3+1$ has only $12$ points modulo $19$, and $a=8$ is almost $2\\sqrt{19}\\approx8.72$.' },
          { goal: 'Find a prime for which the angle is exactly $0$.', setup: start, impossible: true, check: () => `the angle is $${dec(t() / RAD, 1)}$ degrees.`, why: 'Then $a=2\\sqrt p$. But $a$ is a whole number, and $2\\sqrt p$ is not.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Boxes and means.
  spread: {
    height: 300, last: 250,
    desc: 'On the left the shares of a sequence in ten boxes. On the right the points of the sequence on a circle, turned k times as far, and their mean.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), M = [10, 20, 50, 100, 200, 500, 1000], N = slider(fig, 'sx-n', 1, () => change()), K = slider(fig, 'sx-k', 0, () => change()); let s = 'l'; const change = () => { goals.update(); draw(); }, show = fig.choice('sx-s', () => s, (/** @type {string} */ v) => { s = v; change(); }), n = () => M[N.v], k = () => K.v + 1, H = () => { const h = Array(10).fill(0); for (let i = 1; i <= n(); i++) h[Math.floor(10 * place(s, i) + 1e-9)]++; return h.map((x) => x / n()); }, off = () => Math.max(...H().map((x) => Math.abs(x - 0.1))), Z = () => centre(s, n(), k()), size = () => Math.hypot(...Z());
      function draw() {
        show(); N.show(String(n())); K.show(String(k())); fig.clear(); frame(P, 142, 126); H().forEach((h, i) => { if (h) P.path(corners(-134 + 13 * i, -80, 11, 520 * h), { close: 1, fill: paint('blue'), stroke: 'none' }); }); P.path([[-136, -80], [-4, -80]], { stroke: paint('mute'), 'stroke-width': 1.6 }); P.path([[-136, -28], [-4, -28]], { stroke: paint('green'), 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }); P.text([-134, -98], '0', SMALL, 0, 4); P.text([-6, -98], '1', SMALL, 0, 4);
        const C = /** @type {Pt} */ ([70, -20]), R = 56; ring(P, C, R, { fill: 'none', stroke: paint('line') }); for (const i of range(1, Math.min(n(), 200))) { const t = 2 * Math.PI * k() * place(s, i); P.dot([C[0] + R * Math.cos(t), C[1] + R * Math.sin(t)], 3, paint('blue')); } const z = Z(); P.path([C, [C[0] + R * z[0], C[1] + R * z[1]]], { stroke: paint('yellow'), 'stroke-width': 3 }); P.dot([C[0] + R * z[0], C[1] + R * z[1]], 5, paint('yellow')); P.dot(C, 2.5, paint('ink'));
        const l = lines(fig, 312); l(48, `largest deviation of a box: ${dec(off(), 3)}`, bold('blue')); l(84, `distance of the mean`); l(108, `from the center: ${dec(size(), 3)}`, bold('yellow'));
      }
      const start = () => { s = 'l'; N.v = 1; K.v = 0; };
      const goals = fig.goals({
        state: () => [s.charCodeAt(0), N.v, K.v],
        targets: [
          { goal: 'Find a sequence for which all ten boxes deviate by less than $0.01$ from $\\frac1{10}$.', setup: start, check: () => (off() < 0.01 || `one box deviates by $${dec(off(), 3)}$.`), hint: 'Try the other sequences, and more points.', why: 'The multiples of $\\sqrt2$ fill all boxes evenly. The means go to the center at the same time.' },
          { goal: 'Take the sequence $\\frac n5$. The mean lies in the center for most $k$. Find a $k$ for which it does not.', setup: start, check: () => (s !== 'f' ? 'take the sequence $\\frac n5$.' : size() > 0.5 || 'the mean lies in the center.'), hint: 'For which $k$ is $\\frac{kn}5$ always a whole number?', why: 'For $k=5$ all points lie at the same place. So the test with this $k$ finds out that the sequence has only five values.' },
          { goal: 'Take the sequence $n\\sqrt2$ with $1000$ points. Find a $k$ for which the mean is farther than $0.1$ from the center.', setup: start, impossible: true, check: () => (s !== 'r' ? 'take the sequence $n\\sqrt2$.' : n() !== 1000 ? 'take $1000$ points.' : `the distance is $${dec(size(), 3)}$.`), why: 'The numbers $kn\\sqrt2$ are never whole. The sum of the $1000$ points stays small, because it is a geometric series, and we divide it by $1000$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large is each layer?
  globe: {
    height: 300, last: 250,
    desc: 'A circle cut into twelve layers by the angle from the top, and bars for the share of each layer.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'sx-j', 2, () => change()), change = () => { goals.update(); draw(); }, L = law(12);
      function draw() {
        S.show(`${15 * S.v}° to ${15 * S.v + 15}°`); fig.clear(); frame(P, 142, 126); const C = /** @type {Pt} */ ([-70, 0]), R = 62, j = S.v, at = (/** @type {number} */ t, /** @type {number} */ s) => /** @type {Pt} */ ([C[0] + s * R * Math.sin(t * RAD), C[1] + R * Math.cos(t * RAD)]), arc = [0, 5, 10, 15].map((x) => 15 * j + x); P.path([...arc.map((t) => at(t, -1)), ...[...arc].reverse().map((t) => at(t, 1))], { close: 1, fill: wash('yellow', 60), stroke: 'none' }); ring(P, C, R, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.8 }); for (const i of range(1, 11)) P.path([at(15 * i, -1), at(15 * i, 1)], { stroke: paint('line') }); P.text([C[0], 78], 'trace 2', SMALL, 0, 4); P.text([C[0], -78], 'trace −2', SMALL, 0, 4);
        L.forEach((h, i) => P.path(corners(12 + 10.2 * i, -70, 8.6, 800 * h), { close: 1, fill: paint(i === j ? 'yellow' : 'blue'), stroke: 'none' })); P.path([[10, -70], [136, -70]], { stroke: paint('mute'), 'stroke-width': 1.6 }); P.text([14, -88], '0°', SMALL, 0, 4); P.text([73, -88], '90°', SMALL, 0, 4); P.text([124, -88], '180°', SMALL, 0, 4);
        const l = lines(fig, 312); l(48, `angle: ${15 * j}° to ${15 * j + 15}°`, BOLD); l(84, 'share of all matrices:'); l(108, `${dec(100 * L[j], 2)} percent`, bold('yellow'));
      }
      const start = () => { S.v = 2; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a layer that contains more than $16$ percent of all matrices.', setup: start, check: () => (L[S.v] > 0.16 || `this layer has $${dec(100 * L[S.v], 2)}$ percent.`), why: 'The two layers in the middle are the largest ones. There the trace is near to $0$.' },
          { goal: 'Find a layer that contains less than $1$ percent.', setup: start, check: () => (L[S.v] < 0.01 || `this layer has $${dec(100 * L[S.v], 2)}$ percent.`), hint: 'Where is $\\sin\\theta$ small?', why: 'Near to the two ends the spheres are very small. A trace near to $2$ or $-2$ is rare.' },
          { goal: 'Find a layer that is larger than the layer from $75$ to $90$ degrees.', setup: start, impossible: true, check: () => (S.v === 5 ? 'this is the same layer.' : S.v === 6 ? 'both layers are equally large.' : 'this layer is smaller.'), why: '$\\sin^2\\theta$ has its largest value at $90$ degrees, and it falls in the same way on both sides.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Real primes.
  bars: {
    height: 300, last: 250,
    desc: 'Bars for the angles of all primes up to a limit, and the curve of the law of Sato and Tate.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), M = [50, 100, 200, 500, 1000, 2000], X = slider(fig, 'sx-x', 2, () => change()), E = law(9); let c = 'g'; const change = () => { goals.update(); draw(); }, show = fig.choice('sx-d', () => c, (/** @type {string} */ v) => { c = v; change(); }), T = () => angles(c).filter((q) => q.p <= M[X.v]).map((q) => q.t), H = () => shares(T(), 9), off = () => Math.max(...H().map((x, i) => Math.abs(x - E[i])));
      function draw() {
        show(); X.show(String(M[X.v])); fig.clear(); frame(P, 142, 126); hist(P, H(), 0.45, 'blue'); wave(P, 0.45);
        const l = lines(fig, 312); l(48, `primes: ${T().length}`, bold('blue')); l(84, 'largest difference between'); l(108, `a bar and the law: ${dec(off(), 3)}`, bold('yellow'));
      }
      const start = () => { c = 'g'; X.v = 2; };
      const goals = fig.goals({
        state: () => [c.charCodeAt(0), X.v],
        targets: [
          { goal: 'Find a curve and a limit for which each bar differs by less than $0.02$ from the law.', setup: start, check: () => (off() < 0.02 || `the largest difference is $${dec(off(), 3)}$.`), hint: 'More primes help. The two curves are not equally good.', why: 'The theorem says that all differences go to $0$ for each such curve. It does not say how fast.' },
          { goal: 'Take $y^2=x^3+x+1$. Find a limit up to which no prime at all has an angle between $60$ and $80$ degrees.', setup: start, check: () => (c !== 'g' ? 'take the curve $y^2=x^3+x+1$.' : H()[3] === 0 || 'the fourth bar is not empty.'), hint: 'This is the fourth bar.', why: 'The law gives about $19$ percent for this bar. With so few primes chance is still strong. Up to $2000$ the bar is even a little too high.' },
          { goal: 'Find a limit for which all bars agree exactly with the law.', setup: start, impossible: true, check: () => `the largest difference is $${dec(off(), 3)}$.`, why: 'The height of a bar is a quotient of two whole numbers. For the bar in the middle the law gives $\\frac19+\\frac1\\pi\\sin20^\\circ$, and this number is not such a quotient.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Half of the primes are silent.
  half: {
    height: 300, last: 250,
    desc: 'Bars for the angles of the primes up to 2000 that leave a given remainder.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let [c, r] = ['g', 'a']; const change = () => { goals.update(); draw(); }, show = fig.choice('sx-e', () => c, (/** @type {string} */ v) => { c = v; change(); }), pick = fig.choice('sx-r', () => r, (/** @type {string} */ v) => { r = v; change(); }), T = () => angles(c).filter((q) => r === 'a' || q.p % (r[0] === 'f' ? 4 : 3) === +r[1]).map((q) => q.t), H = () => shares(T(), 9), zero = () => T().filter((t) => Math.abs(t - Math.PI / 2) < 1e-9).length;
      function draw() {
        show(); pick(); fig.clear(); frame(P, 142, 126); hist(P, H(), 1, 'blue'); wave(P, 1); P.path([[-130, -90 + 190 / 9], [130, -90 + 190 / 9]], { stroke: paint('pink'), 'stroke-width': 1.8, 'stroke-dasharray': '3 4' });
        const l = lines(fig, 312), n = T().length; l(48, `primes: ${n}`, bold('blue')); l(84, `with a = 0: ${zero()}`, bold('yellow')); l(108, `share: ${dec(zero() / n, 3)}`, bold('yellow'));
      }
      const start = () => { c = 'g'; r = 'a'; };
      const goals = fig.goals({
        state: () => [c.charCodeAt(0), r.charCodeAt(0), r.length > 1 ? +r[1] : 0],
        targets: [
          { goal: 'Take $y^2=x^3-x$. Find a class of primes in which every prime has $a=0$.', setup: start, check: () => (c !== 'i' ? 'take the curve $y^2=x^3-x$.' : zero() === T().length || `only $${zero()}$ of $${T().length}$ primes have $a=0$.`), hint: 'Try the remainders modulo $4$.', why: 'For $p=4k+3$ the number $-1$ is not a square modulo $p$. So exactly one of $x^3-x$ and $(-x)^3-(-x)$ is a square, if they are not $0$, and the two cases balance.' },
          { goal: 'Take $y^2=x^3+1$. Find a class for which all nine bars are below $0.15$.', setup: start, check: () => (c !== 'w' ? 'take the curve $y^2=x^3+1$.' : Math.max(...H()) < 0.15 || 'one bar is higher.'), hint: 'Leave out the primes with $a=0$.', why: 'For these primes all angles are equally likely. The bars follow the flat pink line, not the green curve.' },
          { goal: 'Take $y^2=x^3+x+1$. Find a class in which every prime has $a=0$.', setup: start, impossible: true, check: () => (c !== 'g' ? 'take the curve $y^2=x^3+x+1$.' : `only $${zero()}$ of $${T().length}$ primes have $a=0$.`), why: 'This curve has no complex multiplication. Then the primes with $a=0$ have the share $0$ in the long run, in each class of remainders too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Six tests.
  test: {
    height: 300, last: 250,
    desc: 'Six bars for the means of six test functions over the primes up to a limit.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), M = [50, 100, 200, 500, 1000, 2000], X = slider(fig, 'sx-y', 1, () => change()), K = slider(fig, 'sx-m', 0, () => change()); let c = 'g'; const change = () => { goals.update(); draw(); }, show = fig.choice('sx-f', () => c, (/** @type {string} */ v) => { c = v; change(); }), T = () => angles(c).filter((q) => q.p <= M[X.v]).map((q) => q.t), A = () => { const t = T(); return range(1, 6).map((n) => mean(t, n)); }, m = () => K.v + 1;
      function draw() {
        show(); X.show(String(M[X.v])); K.show(String(m())); fig.clear(); frame(P, 142, 126); const a = A(); a.forEach((v, i) => { const x = -105 + 42 * i; P.path(corners(x - 14, Math.min(0, 88 * v), 28, Math.abs(88 * v)), { close: 1, fill: paint(i + 1 === m() ? 'yellow' : 'blue'), stroke: 'none' }); P.text([x, -110], String(i + 1), { ...NUM, 'font-size': 14 }, 0, 5); }); P.path([[-130, 0], [130, 0]], { stroke: paint('mute'), 'stroke-width': 1.6 }); for (const y of [1, -1]) { P.path([[-130, 88 * y], [130, 88 * y]], { stroke: paint('line'), 'stroke-dasharray': '4 4' }); P.text([-134, 88 * y + 11], neg(y), { ...SMALL, 'text-anchor': 'start' }, 0, 4); }
        const l = lines(fig, 312); l(48, `primes: ${T().length}`); l(84, `mean for n = ${m()}: ${dec(a[m() - 1], 3)}`, bold('yellow')); l(120, `largest size: ${dec(Math.max(...a.map(Math.abs)), 3)}`, bold('blue'));
      }
      const start = () => { c = 'g'; X.v = 1; K.v = 0; };
      const goals = fig.goals({
        state: () => [c.charCodeAt(0), X.v, K.v],
        targets: [
          { goal: 'Take $y^2=x^3+x+1$, and make all six means smaller than $0.1$ in size.', setup: start, check: () => (c !== 'g' ? 'take the curve $y^2=x^3+x+1$.' : Math.max(...A().map(Math.abs)) < 0.1 || `the largest size is $${dec(Math.max(...A().map(Math.abs)), 3)}$.`), hint: 'Use more primes.', why: 'All means go to $0$. By the test of Weyl this is the same as the law of Sato and Tate.' },
          { goal: 'Find a curve and an $n$ for which the mean over the primes up to $2000$ is above $0.9$.', setup: start, check: () => (M[X.v] !== 2000 ? 'take the primes up to $2000$.' : A()[m() - 1] > 0.9 || `the mean is $${dec(A()[m() - 1], 3)}$.`), hint: 'Take a curve with complex multiplication.', why: 'For such a curve the mean for $n=4$ goes to $1$. The tests with $n=1,2,3$ do not notice the difference.' },
          { goal: 'Take $y^2=x^3+x+1$ and the primes up to $2000$. Find an $n$ up to $6$ for which the mean is larger than $0.1$ in size.', setup: start, impossible: true, check: () => (c !== 'g' ? 'take the curve $y^2=x^3+x+1$.' : M[X.v] !== 2000 ? 'take the primes up to $2000$.' : `the mean is $${dec(A()[m() - 1], 3)}$.`), why: 'The largest one of the six has the size $0.065$. In the long run all of them go to $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
