// ABOUTME: The figures of the page on chaos: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/chaos-planes.mjs for the live figures.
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
/** One step of Runge and Kutta for the system of Lorenz. @param {number[]} s @param {number} h */
const step = (s, h) => { const f = (/** @type {number[]} */ [x, y, z]) => [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z], a = (/** @type {number[]} */ v, /** @type {number} */ k) => s.map((t, i) => t + k * v[i]), p = f(s), q = f(a(p, h / 2)), r = f(a(q, h / 2)), w = f(a(r, h)); return s.map((t, i) => t + (h / 6) * (p[i] + 2 * q[i] + 2 * r[i] + w[i])); };
const BASE = [-11.4, -10.5, 31.9];
/** The orbit at the times 0, 0.2, …, 32, with the step 0.2/n. @param {number[]} s @param {number} n */
const orbit = (s, n) => { const o = [s]; let z = s; for (let j = 0; j < 160; j += 1) { for (let i = 0; i < n; i += 1) z = step(z, 0.2 / n); o.push(z); } return o; };
const memo = /** @type {Map<string, number[][]>} */ (new Map()), run = (/** @type {number} */ e, /** @type {number} */ j) => { const k = `${e} ${j}`; let o = memo.get(k); if (!o) { o = orbit([BASE[0] + (e ? 10 ** -e : 0), BASE[1], BASE[2]], 4 * 2 ** j); memo.set(k, o); } return o; };
const far = (/** @type {number[][]} */ A, /** @type {number[][]} */ B) => A.map((a, i) => Math.hypot(...a.map((t, k) => t - B[i][k])));
/** The distances of two orbits: a start error 10⁻ᵏ, and the step 0.05/2ʲ against half of it. @param {number} k @param {number} j */
export const errors = (k, j) => ({ start: far(run(0, j), run(k, j)), solver: far(run(0, j), run(0, j + 1)) });
export const fails = (/** @type {number[]} */ d) => { const i = d.findIndex((x) => x > 1); return i < 0 ? 32 : i / 5; };
/** The parameters for which the top of the curve lies on a cycle of 2, 4, 8, … points, and their limits, for a·x(1 − x) and a·sin(πx). */
export const CASCADE = /** @type {Record<string, { a: number[], end: number }>} */ ({ q: { a: [3.2360679775, 3.4985616993, 3.5546408628, 3.5666673799, 3.5692435316, 3.5697952937, 3.5699134654], end: 3.5699456719 }, s: { a: [0.7777337661, 0.8463821717, 0.8614503509, 0.8646941807, 0.8653896734, 0.8655386616, 0.8655705719], end: 0.8655792689 } });
/** The distance from the n-th parameter to the limit, magnified m times by the factor c. @param {string} k @param {number} n @param {number} m @param {number} c */
export const zoom = (k, n, m, c) => ((CASCADE[k].end - CASCADE[k].a[n]) / (CASCADE[k].end - CASCADE[k].a[1])) * c ** m;
export const drift = (/** @type {string} */ k, /** @type {number} */ c) => zoom(k, 4, 3, c) / zoom(k, 1, 0, c);
/** The left ends of the strips after n steps of stretching and cutting, where each strip gets the width times a. @param {number} a @param {number} n */
export const strips = (a, n) => { let L = [0]; for (let i = 0; i < n; i += 1) L = [...L.map((x) => a * x), ...L.map((x) => 1 - a + a * x)]; return L; };
export const dimension = (/** @type {number} */ a) => 1 + Math.log(2) / Math.log(1 / a);
/** The corners of the n-th iterate of a map with straight pieces, given by its corners. @param {[number, number][]} F @param {number} n @returns {[number, number][]} */
export const iterate = (F, n) => { const f = (/** @type {number} */ x) => { const i = Math.max(1, F.findIndex((p) => x <= p[0])), [a, b] = [F[i - 1], F[i]]; return a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]); }; let G = F; for (let k = 1; k < n; k += 1) { const H = /** @type {[number, number][]} */ ([]); G.forEach((p, i) => { if (i) { const q = G[i - 1], cut = F.slice(1, -1).map((c) => (c[0] - q[1]) / (p[1] - q[1])).filter((t) => t > 1e-9 && t < 1 - 1e-9).sort((s, t) => s - t); for (const t of cut) { const y = q[1] + t * (p[1] - q[1]); H.push([q[0] + t * (p[0] - q[0]), f(y)]); } } H.push([p[0], f(p[1])]); }); G = H; } return G; };
/** The corners of the tent with the slope s, and the number of pieces on which the n-th iterate goes only up or only down. @param {number} s @returns {[number, number][]} */
export const tent = (s) => [[0, 0], [0.5, s / 2], [1, 0]];
export const laps = (/** @type {[number, number][]} */ G) => { let n = 0, d = 0; for (let i = 1; i < G.length; i += 1) { const e = Math.sign(G[i][1] - G[i - 1][1]); if (e && e !== d) { n += 1; d = e; } } return n; };
/** How often N points of the orbit of x under 4x(1 − x) lie in each tenth, as shares, and their mean. @param {number} x @param {number} N */
export const visits = (x, N) => { const c = Array(10).fill(0); let y = x, s = 0; for (let i = 0; i < N; i += 1) { c[Math.min(9, Math.floor(10 * y))] += 1; s += y; y = 4 * y * (1 - y); } return { share: c.map((t) => t / N), mean: s / N }; };
export const law = range(0, 9).map((i) => (2 / Math.PI) * (Math.asin(Math.sqrt((i + 1) / 10)) - Math.asin(Math.sqrt(i / 10))));
/** The speed of a rotor in turns per kick, after each of N kicks with the strength K. @param {number} K @param {number} p  speed at the start */
export const climb = (K, p, N = 1000) => { const out = [p]; let x = 0.4, y = p; for (let i = 0; i < N; i += 1) { y += (K / (2 * Math.PI)) * Math.sin(2 * Math.PI * x); x = (x + y) % 1; out.push(y); } return out; };
export const band = (/** @type {number[]} */ o) => Math.max(...o) - Math.min(...o);
/** Cycles of an interval map: the image of each corner 1, 2, … */
export const CYCLES = /** @type {Record<string, number[]>} */ ({ a: [2, 3, 1], b: [3, 4, 2, 1], c: [2, 3, 4, 1], d: [3, 5, 4, 2, 1] });
export const graph = (/** @type {string} */ k) => CYCLES[k].map((y, i) => /** @type {[number, number]} */ ([i + 1, y]));
/** The points x with fⁿ(x) = x that do not come back earlier. @param {string} k @param {number} n */
export const periodic = (k, n) => { const F = graph(k), zero = (/** @type {number} */ m) => { const G = iterate(F, m), out = /** @type {number[]} */ ([]); G.forEach((p, i) => { if (Math.abs(p[1] - p[0]) < 1e-9) out.push(p[0]); else if (i) { const q = G[i - 1], a = q[1] - q[0], b = p[1] - p[0]; if (Math.abs(a) > 1e-9 && a * b < 0) out.push(q[0] + ((p[0] - q[0]) * a) / (a - b)); } }); return out; }, old = range(1, n - 1).filter((d) => n % d === 0).flatMap(zero); return zero(n).filter((x) => !old.some((y) => Math.abs(x - y) < 1e-7)); };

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
  // How long is a forecast good?
  forecast: {
    height: 300, last: 250,
    desc: 'Two curves of errors that grow with time.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const K = slider(fig, 'mh-k', 6, () => change()), J = slider(fig, 'mh-j', 0, () => change()); const change = () => { goals.update(); draw(); }; const X = () => errors(K.v, J.v), T = () => { const x = X(); return [fails(x.start), fails(x.solver)]; };
      function draw() {
        K.show(`10⁻${[...String(K.v)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`); J.show(String(0.05 / 2 ** J.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ t, /** @type {number} */ d) => /** @type {Pt} */ ([-102 + 7.1 * t, 80 + 13 * Math.max(-14, Math.min(2, Math.log10(Math.max(d, 1e-14))))]), x = X(), t = T(); P.path([at(0, 1), at(32, 1)], { stroke: paint('mute'), 'stroke-dasharray': '5 5' }); P.path([[-102, -104], [128, -104]], { stroke: paint('line') }); P.text([-121, 80], '1', SMALL, 0, 5); P.text([-122, -50], '10⁻¹⁰', { ...SMALL, 'font-size': 11 }, 0, 5); for (const u of [0, 10, 20, 30]) P.text([-102 + 7.1 * u, -116], String(u), SMALL, 0, 5); x.solver.forEach((d, i) => i && P.path([at((i - 1) / 5, x.solver[i - 1]), at(i / 5, d)], { stroke: paint('yellow'), 'stroke-width': 2.5 })); x.start.forEach((d, i) => i && P.path([at((i - 1) / 5, x.start[i - 1]), at(i / 5, d)], { stroke: paint('blue'), 'stroke-width': 2.5 }));
        const l = lines(fig, 312), s = (/** @type {number} */ a) => (a === 32 ? 'longer than 32' : `until t = ${dec(a, 1)}`); l(48, 'error at the start:', bold('blue')); l(70, `good ${s(t[0])}`, START); l(102, 'step of the solver:', bold('yellow')); l(124, `good ${s(t[1])}`, START);
      }
      const start = () => { K.v = 6; J.v = 0; };
      const goals = fig.goals({
        state: () => [K.v, J.v],
        targets: [
          { goal: 'Keep both errors below $1$ until the time $15$.', setup: start, check: () => (Math.min(...T()) >= 15 || (T()[0] < 15 ? 'the error at the start grows too fast.' : 'the steps are too large.')), why: '$k\\ge7$, and the step $0.003125$ or a smaller one. Both are needed.' },
          { goal: 'Take the step $0.0125$, and let the error at the start win the race to $1$.', setup: start, check: () => (J.v !== 2 ? 'take the step $0.0125$.' : T()[0] < T()[1] || 'the error of the solver is faster.'), why: '$k\\le3$. Then a better solver would not help: the start is not known well enough.' },
          { goal: 'Take $k\\le5$, and keep both errors below $1$ until the time $20$.', setup: start, impossible: true, check: () => (K.v > 5 ? 'take $k\\le5$.' : Math.min(...T()) >= 20 || (T()[0] < 20 ? 'the error at the start grows too fast.' : 'the steps are too large.')), why: 'The error at the start grows about like $e^{0.9\\,t}$. Smaller steps do not change this. Each further digit of the start gives only about $2.5$ units of time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // By which factor does the picture repeat?
  doubling: {
    height: 300, last: 250,
    desc: 'Rows of marks, each row magnified once more.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const C = slider(fig, 'mh-c', 35, () => change()); let k = 'q'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('mh-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), c = () => C.v / 10, D = () => drift(k, c());
      function draw() {
        seen1(); C.show(dec(c(), 1)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ z) => 124 - 128 * z, good = Math.abs(D() - 1) < 0.1; for (const m of range(0, 3)) { const y = 84 - 50 * m; P.path([[-132, y], [132, y]], { stroke: paint('line'), 'stroke-width': 2 }); P.dot([124, y], 5, paint('mute')); range(0, 6).forEach((n) => { const x = X(zoom(k, n, m, c())); if (x > -134 && x < 120) { const on = n === m + 1; P.path([[x, y - 15], [x, y + 15]], { stroke: paint(on ? (good ? 'green' : 'pink') : 'blue'), 'stroke-width': on ? 5 : 2.5 }); } }); }
        const l = lines(fig, 312); l(48, 'last thick mark : first', START); l(70, dec(D(), 3), bold(good ? 'green' : 'pink'));
      }
      const start = () => { k = 'q'; C.v = 35; };
      const goals = fig.goals({
        state: () => [k, C.v],
        targets: [
          { goal: 'Parabola: bring the quotient between $0.9$ and $1.1$.', setup: start, check: () => (k !== 'q' ? 'take the parabola.' : Math.abs(D() - 1) < 0.1 || `the quotient is $${dec(D(), 3)}$.`), why: '$c=4.6$, $4.7$ or $4.8$. So each gap is about $4.7$ times as long as the next one.' },
          { goal: 'Sine curve: bring the quotient between $0.9$ and $1.1$.', setup: start, check: () => (k !== 's' ? 'take the sine curve.' : Math.abs(D() - 1) < 0.1 || `the quotient is $${dec(D(), 3)}$.`), why: '$c=4.6$, $4.7$ or $4.8$ again, although this is a quite different curve.' },
          { goal: 'Take $c\\le4$ or $c\\ge5.5$, and bring the quotient between $0.9$ and $1.1$.', setup: start, impossible: true, check: () => (c() > 4 && c() < 5.5 ? 'take another $c$.' : Math.abs(D() - 1) < 0.1 || `the quotient is $${dec(D(), 3)}$.`), why: 'Both families need nearly the same factor. The exact limit is $\\delta=4.6692\\dots$ for both of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How much is left after many folds?
  strips: {
    height: 300, last: 250,
    desc: 'A square with thin strips.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'mh-a', 8, () => change()), N = slider(fig, 'mh-n', 1, () => change()); const change = () => { goals.update(); draw(); }; const a = () => A.v / 20, W = () => (2 * a()) ** N.v;
      function draw() {
        A.show(dec(a(), 2)); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const w = a() ** N.v, S = 208; P.path(corners(-104, -104, S, S), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-width': 1.5 }); for (const x of strips(a(), N.v)) P.path(corners(-104 + S * x, -104, Math.max(0.6, S * w), S), { close: 1, fill: paint('blue'), stroke: 'none' });
        const l = lines(fig, 312); l(48, pts(2 ** N.v, 'strip'), bold('blue')); l(70, `total width: ${dec(W(), 4)}`, BOLD); l(106, 'dimension in the limit:', START); l(128, dec(dimension(a()), 3), bold('yellow'));
      }
      const start = () => { A.v = 8; N.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, N.v],
        targets: [
          { goal: 'Get the total width $0.25$ with the dimension $1.5$.', setup: start, check: () => (A.v !== 5 ? `the dimension is $${dec(dimension(a()), 3)}$.` : Math.abs(W() - 0.25) < 1e-9 || `the total width is $${dec(W(), 4)}$.`), why: '$a=\\frac14$ and $n=2$. Four strips with the width $\\frac1{16}$.' },
          { goal: 'Get a total width below $0.05$, but keep the dimension above $1.5$.', setup: start, check: () => (dimension(a()) < 1.501 ? 'the dimension is too small.' : W() < 0.05 || `the total width is $${dec(W(), 4)}$.`), why: '$a=0.3$ and $n=6$. The area goes to $0$, but the dimension in the limit is $1.576$.' },
          { goal: 'Get the dimension $2$ with a total width below $1$.', setup: start, impossible: true, check: () => (A.v !== 10 ? `the dimension is $${dec(dimension(a()), 3)}$.` : W() < 1 || 'the total width is $1$.'), why: 'The dimension is $2$ only for $a=\\frac12$. Then the strips fill the whole square in each step.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How fast do the folds multiply?
  laps: {
    height: 300, last: 250,
    desc: 'The graph of an iterated tent map.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'mh-s', 18, () => change()), N = slider(fig, 'mh-i', 2, () => change()); const change = () => { goals.update(); draw(); }; const s = () => S.v / 10, G = () => iterate(tent(s()), N.v), L = () => laps(G());
      function draw() {
        S.show(dec(s(), 1)); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-104 + 208 * x, -104 + 208 * y]); P.path(corners(-104, -104, 208, 208), { close: 1, fill: 'none', stroke: paint('line'), 'stroke-width': 1.5 }); P.path(G().map(([x, y]) => at(x, y)), { stroke: paint('blue'), 'stroke-width': N.v > 5 ? 1.5 : 2.5 });
        const l = lines(fig, 312), n = L(); l(48, `pieces up or down: ${n}`, bold('blue')); l(72, `s to the power n: ${dec(s() ** N.v, 2)}`, BOLD); l(108, `n-th root of ${n}:`, START); l(130, dec(n ** (1 / N.v), 3), bold('yellow'));
      }
      const start = () => { S.v = 18; N.v = 2; };
      const goals = fig.goals({
        state: () => [S.v, N.v],
        targets: [
          { goal: 'Get exactly $32$ pieces.', setup: start, check: () => (L() === 32 || `the number of pieces is $${L()}$.`), why: '$n=5$ and $s=1.9$ or $s=2$. These tents are so high that every piece is cut in each of these steps.' },
          { goal: 'Take $n=8$, and keep the number of pieces below $100$, but above $2$.', setup: start, check: () => (N.v !== 8 ? 'take $n=8$.' : (L() > 2 && L() < 100) || `the number of pieces is $${L()}$.`), why: '$1.1\\le s\\le1.5$. The lower the slope, the fewer pieces are cut.' },
          { goal: 'Get more than $2^n$ pieces.', setup: start, impossible: true, check: () => (L() > 2 ** N.v || `the number of pieces is $${L()}$, and $2^n=${2 ** N.v}$.`), why: 'In each step a piece is cut at most once, at the place where it crosses the height $\\frac12$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where does an orbit spend its time?
  visits: {
    height: 300, last: 250,
    desc: 'Ten bars and ten lines.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const X = slider(fig, 'mh-x', 20, () => change()), N = slider(fig, 'mh-m', 2, () => change()), NN = [10, 30, 100, 300, 1000, 3000, 10000]; const change = () => { goals.update(); draw(); }; const V = () => visits(X.v / 40, NN[N.v]), worst = () => Math.max(...V().share.map((t, i) => Math.abs(t - law[i])));
      function draw() {
        X.show(dec(X.v / 40, 3)); N.show(big(NN[N.v])); fig.clear(); frame(P, 142, 126); const v = V(), h = (/** @type {number} */ t) => Math.min(214, 640 * t); v.share.forEach((t, i) => { P.path(corners(-118 + 24 * i, -100, 20, h(t)), { close: 1, fill: paint('blue'), stroke: 'none' }); P.path([[-120 + 24 * i, -100 + h(law[i])], [-96 + 24 * i, -100 + h(law[i])]], { stroke: paint('yellow'), 'stroke-width': 4 }); }); P.path([[-122, -100], [124, -100]], { stroke: paint('mute') }); for (const [x, t] of /** @type {[number, string][]} */ ([[-120, '0'], [0, '½'], [120, '1']])) P.text([x, -114], t, SMALL, 0, 5);
        const l = lines(fig, 312); l(48, `mean of the orbit: ${dec(v.mean, 3)}`, BOLD); l(72, 'largest difference between', START); l(92, `bar and line: ${dec(100 * worst(), 1)} %`, bold('yellow'));
      }
      const start = () => { X.v = 20; N.v = 2; };
      const goals = fig.goals({
        state: () => [X.v, N.v],
        targets: [
          { goal: 'Bring every bar closer than $1$ % to its yellow line.', setup: start, check: () => (worst() < 0.01 || `the largest difference is $${dec(100 * worst(), 1)}$ %.`), why: 'With $10\\,000$ points almost every start works. Only $0.25$, $0.5$ and $0.75$ fail.' },
          { goal: 'Take $1000$ points or more, and get the mean $0.75$.', setup: start, check: () => (N.v < 4 ? 'take more points.' : Math.abs(V().mean - 0.75) < 0.0011 || `the mean is $${dec(V().mean, 3)}$.`), why: 'The start $0.25$ or $0.75$. The point $\\frac34$ stays at its place. This is one of the exceptional starts.' },
          { goal: 'Take $3000$ points or more and a start other than $\\frac14,\\frac12,\\frac34$, so that the first bar is below $15$ %.', setup: start, impossible: true, check: () => ([10, 20, 30].includes(X.v) ? 'take another start.' : N.v < 5 ? 'take more points.' : V().share[0] < 0.15 || 'the first bar is higher.'), why: 'For almost every start the share goes to $\\frac2\\pi\\arcsin\\sqrt{0.1}\\approx20.5$ %. The start does not matter, although two neighbouring orbits separate quickly.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can small kicks make the rotor fast?
  climb: {
    height: 300, last: 250,
    desc: 'The speed of a rotor after each kick.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const K = slider(fig, 'mh-g', 5, () => change()), Q = slider(fig, 'mh-p', 7, () => change()); const change = () => { goals.update(); draw(); }; const O = () => climb(K.v / 10, Q.v / 20);
      function draw() {
        K.show(dec(K.v / 10, 1)); Q.show(dec(Q.v / 20, 2)); fig.clear(); frame(P, 142, 126); const o = O(), top = Math.max(...o.map(Math.abs)), m = [1, 2, 5, 10].find((t) => top <= 4.9 * t) || 20, y = (/** @type {number} */ p) => (24 * p) / m; for (const i of range(-4, 4)) { P.path([[-108, y(m * i)], [130, y(m * i)]], { stroke: paint('line'), 'stroke-width': 1.5 }); P.text([-125, y(m * i)], neg(m * i), SMALL, 0, 5); } P.path(o.map((p, i) => /** @type {Pt} */ ([-108 + 0.238 * i, y(p)])), { stroke: paint('yellow'), 'stroke-width': 1.5 }); P.dot([-108, y(o[0])], 6, paint('blue'));
        const l = lines(fig, 312); l(48, `smallest speed: ${dec(Math.min(...o), 2)}`, START); l(70, `largest speed: ${dec(Math.max(...o), 2)}`, START); l(102, `difference: ${dec(band(o), 2)}`, bold('yellow'));
      }
      const start = () => { K.v = 5; Q.v = 7; };
      const goals = fig.goals({
        state: () => [K.v, Q.v],
        targets: [
          { goal: 'Start with a speed of at most $0.2$, and get a difference of more than $3$.', setup: start, check: () => (Q.v > 4 ? 'start more slowly.' : band(O()) > 3 || `the difference is $${dec(band(O()), 2)}$.`), why: 'For example $K=2.2$ with the speed $0.2$. Here the rotor climbs and falls like a walk that is led by chance.' },
          { goal: 'Take $K\\ge2$, and keep the difference below $1$.', setup: start, check: () => (K.v < 20 ? 'take stronger kicks.' : band(O()) < 1 || `the difference is $${dec(band(O()), 2)}$.`), why: 'For example $K=2$ with the speed $0.75$. This orbit stays on a small island around a regular motion.' },
          { goal: 'Take $K\\le0.9$, and get a difference of more than $1$.', setup: start, impossible: true, check: () => (K.v > 9 ? 'take weaker kicks.' : band(O()) > 1 || `the difference is $${dec(band(O()), 2)}$.`), why: 'Closed curves around the whole cylinder survive for these $K$, one between any two whole speeds and the next ones. An orbit cannot cross them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which periods does a cycle force?
  periods: {
    height: 300, last: 250,
    desc: 'A graph with straight pieces over a cycle, and an iterate.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = slider(fig, 'mh-u', 1, () => change()); let k = 'c'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('mh-y', () => k, (/** @type {string} */ v) => { k = v; change(); }), X = () => periodic(k, N.v);
      function draw() {
        seen1(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const m = CYCLES[k].length, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-100 + (204 * (x - 1)) / (m - 1), -100 + (204 * (y - 1)) / (m - 1)]), x = X(); for (const i of range(1, m)) { P.path([at(i, 1), at(i, m)], { stroke: paint('line') }); P.path([at(1, i), at(m, i)], { stroke: paint('line') }); P.text([at(i, 1)[0], -115], String(i), SMALL, 0, 5); P.text([-116, at(1, i)[1]], String(i), SMALL, 0, 5); } P.path([at(1, 1), at(m, m)], { stroke: paint('mute'), 'stroke-dasharray': '5 5', 'stroke-width': 2 }); P.path(iterate(graph(k), N.v).map(([a, b]) => at(a, b)), { stroke: paint('blue'), 'stroke-width': N.v > 4 ? 1.5 : 2.5 }); x.forEach((a) => P.dot(at(a, a), x.length > 30 ? 3.5 : 6, paint('green')));
        const l = lines(fig, 312); l(48, `cycle: ${[1, ...range(1, m).reduce((c) => [...c, CYCLES[k][(c[c.length - 1] ?? 1) - 1]], /** @type {number[]} */ ([]))].join(' → ')}`, START); l(72, `points of period ${N.v}: ${x.length}`, bold(x.length ? 'green' : 'pink')); l(94, x.length ? `${x.length / N.v} cycle${x.length === N.v ? '' : 's'}` : 'no such cycle', BOLD);
      }
      const start = () => { k = 'c'; N.v = 1; };
      const goals = fig.goals({
        state: () => [k, N.v],
        targets: [
          { goal: 'Find a cycle of length $4$ that does not force the period $3$.', setup: start, check: () => (k !== 'b' && k !== 'c' ? 'take a cycle of length $4$.' : N.v !== 3 ? 'look at $n=3$.' : X().length === 0 || 'here is a cycle of length $3$.'), why: '$1\\to3\\to2\\to4\\to1$. The other cycle of length $4$ does force the period $3$.' },
          { goal: 'Show that a cycle of length $5$ need not force the period $3$.', setup: start, check: () => (k !== 'd' ? 'take the cycle of length $5$.' : N.v !== 3 ? 'look at $n=3$.' : X().length === 0), why: 'This cycle forces all periods except $3$.' },
          { goal: 'Take the cycle of length $3$, and find a period that is missing.', setup: start, impossible: true, check: () => (k !== 'a' ? 'take the cycle of length $3$.' : X().length === 0 || `there is a cycle of length $${N.v}$.`), why: 'A cycle of length $3$ forces all periods, not only those up to $8$. Below the figure we prove it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
