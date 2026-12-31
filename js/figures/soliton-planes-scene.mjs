// ABOUTME: The figures of the page on integrable systems: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/soliton-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, lines, mid, near, num, paint, plot, tex, view } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Two solitons of the equation of Korteweg and de Vries, for the numbers a < b. At the time 0 they meet at 0. @param {number} x @param {number} t @param {number} a @param {number} b */
export function twoWaves(x, t, a, b) { const p = a * (x - 4 * a * a * t), q = b * (x - 4 * b * b * t), P = Math.tanh(p), Q = Math.tanh(q), sech = (/** @type {number} */ y) => 1 / Math.cosh(y) ** 2; return (2 * (b * b - a * a) * (b * b * sech(q) + a * a * sech(p) * Q * Q)) / (b - a * P * Q) ** 2; }
/** The flow of a 2 by 2 matrix (a, b; b, d) with a' = 2b², d' = −2b², b' = b(d − a), exact for h = 0 and otherwise in steps h of Euler. @param {number} t @param {number} h @returns {[number, number, number]} */
export function flow(t, h) { const T = 2 * t - Math.atanh(0.6); if (!h) return [Math.tanh(T), 1 / Math.cosh(T), -Math.tanh(T)]; let [a, b, d] = [-0.6, 0.8, 0.6]; for (let i = 0; i < Math.round(t / h); i++) [a, b, d] = [a + 2 * h * b * b, b + h * b * (d - a), d - 2 * h * b * b]; return [a, b, d]; }
/** The larger eigenvalue of (a, b; b, d). @param {number[]} m */
export const top = (m) => (m[0] + m[2]) / 2 + Math.hypot((m[0] - m[2]) / 2, m[1]);
/** The numbers kappa of the bound states for the hump V / cosh² x. @param {number} V @returns {number[]} */
export function bound(V) { const s = (Math.sqrt(1 + 4 * V) - 1) / 2, k = []; for (let n = 0; s - n > 1e-9; n++) k.push(s - n); return k; }
/** The part of a wave with the wave number k that the hump V / cosh² x sends back. @param {number} V @param {number} k */
export const back = (V, k) => { const c = Math.cos((Math.PI / 2) * Math.sqrt(1 + 4 * V)) ** 2; return c / (Math.sinh(Math.PI * k) ** 2 + c); };
/** Three particles of Toda, from the places −4, 0, 4 with the speeds v. Returns [time, places, speeds] at each tenth. @param {number[]} v @param {number} T @returns {[number, number[], number[]][]} */
export function toda(v, T) {
  let q = [-4, 0, 4], p = [...v]; const out = /** @type {[number, number[], number[]][]} */ ([[0, q, p]]), F = (/** @type {number[]} */ x) => { const a = Math.exp(x[0] - x[1]), b = Math.exp(x[1] - x[2]); return [-a, a - b, b]; }, h = 0.01;
  for (let i = 1; i <= Math.round(T / h); i++) { const f = F(q), w = p.map((x, j) => x + (h / 2) * f[j]); q = q.map((x, j) => x + h * w[j]); const g = F(q); p = w.map((x, j) => x + (h / 2) * g[j]); if (i % 10 === 0) out.push([i * h, q, p]); }
  return out;
}
/** Waves on a chain of pendulums, as multiples of a full turn: a kink, two kinks, a kink with its opposite and a breather. @param {string} k @param {number} x @param {number} t */
export function chain(k, x, t) {
  const v = 0.5, g = 1 / Math.sqrt(1 - v * v), w = 0.6, e = Math.sqrt(1 - w * w), y = k === 'one' ? Math.exp(g * (x - v * t)) : k === 'two' ? (v * Math.sinh(g * x)) / Math.cosh(g * v * t) : k === 'pair' ? Math.sinh(g * v * t) / (v * Math.cosh(g * x)) : (e * Math.sin(w * t)) / (w * Math.cosh(e * x));
  return (2 / Math.PI) * Math.atan(y);
}
/** How many full turns the chain makes from one end to the other. @param {string} k @param {number} t */
export const turns = (k, t) => Math.round(chain(k, 60, t) - chain(k, -60, t));

const RATIO = /** @type {Record<string, number>} */ ({ a: 1, b: 1.5, c: Math.SQRT2 }), RNAME = /** @type {Record<string, string>} */ ({ a: '1', b: '3/2', c: '√2' }), STEP = /** @type {Record<string, number>} */ ({ exact: 0, 0.25: 0.25, 0.1: 0.1, 0.05: 0.05, 0.01: 0.01 });

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // A path on a torus.
  torus: {
    height: 290, last: 238,
    desc: 'A square. Its left and right sides are the same line, and also its lower and upper sides. The blue path goes on at the opposite side when it reaches an edge.',
    draw(fig) {
      const V = view(fig, 145, 140, 200, [0, 0], 0.62, 0.6), s = fig.control('to-t', 1), o = fig.control('to-t-v'); let k = 'b'; const t = () => +s.value / 4, w = () => RATIO[k], frac = (/** @type {number} */ x) => x - Math.floor(x + 1e-9), gap = () => { const f = (/** @type {number} */ x) => Math.abs(x - Math.round(x)); return Math.hypot(f(t()), f(w() * t())); }, change = () => { goals.update(); draw(); }, show = fig.choice('to-w', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o.textContent = num(t()); const P = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x - 0.5, y - 0.5]); V.region([[-0.62, -0.6], [0.62, -0.6], [0.62, 0.6], [-0.62, 0.6]], { fill: 'var(--inset)', stroke: paint('line') }); V.region([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], { fill: 'var(--panel)', stroke: paint('mute') });
        const cuts = [0, t()]; for (let i = 1; i < t(); i++) cuts.push(i); for (let i = 1; i < w() * t(); i++) cuts.push(i / w()); cuts.sort((a, b) => a - b); for (let i = 1; i < cuts.length; i++) { const [a, b] = [cuts[i - 1], cuts[i]]; if (b - a < 1e-9) continue; const m = (a + b) / 2, X = Math.floor(m), Y = Math.floor(w() * m); V.path([P(a - X, w() * a - Y), P(b - X, w() * b - Y)], { stroke: paint('blue'), 'stroke-width': 2 }); }
        V.dot(P(0, 0), 6, 'green'); V.dot(P(frac(t()), frac(w() * t())), 7, 'yellow'); const l = lines(fig, 312); l(46, `rounds to the right: ${num(t())}`); l(70, `rounds upwards: ${num(w() * t(), 3)}`); l(118, 'green: the start', bold('green')); l(142, 'yellow: the state now', bold('yellow')); l(190, near(gap(), 0) && t() > 0 ? 'the state is back at the start' : `distance to the start: ${num(gap(), 3)}`, bold(near(gap(), 0) && t() > 0 ? 'green' : 'ink')); l(238, `upwards ${RNAME[k]} times as fast`);
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; s.value = x; };
      const goals = fig.goals({
        state: () => [k, t()],
        targets: [
          { goal: 'Take the ratio $\\frac32$. Find the first time at which the state is back at the start.', setup: start('b', 1), check: () => (k !== 'b' ? 'this is another ratio.' : t() === 2 || (near(gap(), 0) && t() > 0 ? 'it was there before.' : 'the state is not at the start.')), hint: 'Both numbers of rounds must be whole.', why: 'After $2$ rounds to the right and $3$ rounds upwards. For each ratio of whole numbers the path closes at some time.' },
          { goal: 'Take the ratio $\\sqrt2$. Come closer to the start than $0.05$.', setup: start('c', 4), check: () => (k !== 'c' ? 'this is another ratio.' : t() > 0 && gap() < 0.05 ? true : `the distance is $${tex(gap(), 3)}$.`), hint: 'Look for a whole number whose product with $\\sqrt2=1.41421\\dots$ is almost whole.', why: 'After $12$ rounds, $12\\sqrt2=16.97\\dots$ The path comes as close to the start as one likes, and also to each other point of the torus.' },
          { goal: 'Take the ratio $\\sqrt2$. Come back to the start exactly.', setup: start('c', 20), impossible: true, check: () => (k !== 'c' ? 'this is another ratio.' : t() > 0 && near(gap(), 0) ? true : `the distance is $${tex(gap(), 3)}$.`), why: 'Then $\\sqrt2$ would be a quotient of two whole numbers. So this path never closes. In the end it fills the torus densely.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two waves that meet.
  waves: {
    height: 324,
    desc: 'The height of the water along a canal. Two humps move to the right. The higher one is faster. The dashed lines show the places at which each hump would be if it were alone from the beginning on.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-12, 12], [-3, 10.4], 46, 20), s = ['k', 't'].map((x, i) => fig.control(`wa-${x}`, [6, -8][i])), o = ['k', 't'].map((x) => fig.control(`wa-${x}-v`)), b = () => +s[0].value / 4, t = () => +s[1].value / 20, M = new Map(), get = () => memo(M, `${b()}/${t()}`, () => Array.from({ length: 481 }, (_, i) => /** @type {Pt} */ ([-12 + i / 20, twoWaves(-12 + i / 20, t(), 1, b())]))), tops = () => { const p = get(); return p.filter((q, i) => i > 0 && i < p.length - 1 && q[1] > p[i - 1][1] && q[1] >= p[i + 1][1] && q[1] > 0.05); }, high = () => Math.max(...get().map((q) => q[1])), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = num(b()); o[1].textContent = num(t()); C.frame([], [2, 4, 6, 8]); C.line([[-12, 0], [12, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const d = 0.5 * Math.log((b() + 1) / (b() - 1)), a = 4 * t() + d, c = 4 * b() * b() * t() - d / b(); for (const [x, q] of /** @type {[number, string][]} */ ([[a, 'orange'], [c, 'yellow']])) if (Math.abs(x) < 12) C.line([[x, 0], [x, 8.6]], { stroke: paint(q), 'stroke-width': 1.3, 'stroke-dasharray': '4 5' }); C.path(get(), { stroke: paint('blue'), 'stroke-width': 3 }); C.names('place', 'height', [0, 2, 4, 6, 8]);
        fig.write(290, 258, `heights: 2 and ${num(2 * b() * b())}, now highest: ${num(high())}`, mid('blue')); fig.write(290, 282, `speeds: 4 and ${num(4 * b() * b())}`, mid('ink')); fig.write(290, 306, 'dashed: the places without the other wave', mid('mute'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [b(), t()],
        targets: [
          { goal: 'Make the high wave four times as fast as the low one.', setup: start(6, -8), check: () => b() === 2 || `the high one is $${tex(b() * b())}$ times as fast.`, hint: 'The speed is $4\\kappa^2$.', why: 'The speed grows with the square of $\\kappa$, and the height, too. A wave that is four times as high is four times as fast and half as wide.' },
          { goal: 'Take $\\kappa=2$. Find a time at which there is only one hump.', setup: start(8, -8), check: () => (b() !== 2 ? 'this is another $\\kappa$.' : tops().length === 1 || 'there are two humps.'), hint: 'They meet at the time $0$.', why: 'At the time $0$ both waves are one hump with the height $6$. This is less than the $8$ of the high wave alone! Then both come out again with the old heights.' },
          { goal: 'Find a time at which the water is higher than the high wave was before.', setup: start(7, -6), impossible: true, check: () => high() > 2 * b() * b() + 1e-6 || `the highest point is $${tex(high())}$, and before it was $${tex(2 * b() * b())}$.`, why: 'For ordinary waves the heights are added. Here they are not. At the time $0$ the height in the middle is $2(\\kappa^2-1)$, the difference of the two heights.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A flow of matrices, exact or in steps.
  lax: {
    height: 324,
    desc: 'To the right the time. The blue and the orange curve are the two entries on the diagonal, the green curve is the other entry. The pink lines are the two eigenvalues.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 3], [-1.75, 2.1], 54, 24), s = fig.control('la-t', 0), o = fig.control('la-t-v'); let k = 'exact'; const t = () => +s.value / 4, M = new Map(), at = (/** @type {number} */ x) => memo(M, `${k}/${x}`, () => flow(x, STEP[k])), change = () => { goals.update(); draw(); }, show = fig.choice('la-h', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change);
      const err = () => Math.abs(top(at(t())) - 1);
      function draw() {
        fig.clear(); show(); o.textContent = num(t()); C.frame([], [-1, 1]); C.line([[0, 0], [3, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const h = STEP[k] || 0.05, n = Math.round(3 / h), G = (/** @type {(m: number[]) => number} */ f, /** @type {string} */ c, /** @type {any} */ st = {}) => C.path(Array.from({ length: n + 1 }, (_, i) => /** @type {Pt} */ ([i * h, f(at(i * h))])), { stroke: paint(c), 'stroke-width': 2.5, ...st }); G((m) => m[1], 'green', { 'stroke-width': 1.5 }); G((m) => m[0], 'blue'); G((m) => m[2], 'orange'); G((m) => top(m), 'pink', { 'stroke-dasharray': '6 4' }); G((m) => m[0] + m[2] - top(m), 'pink', { 'stroke-dasharray': '6 4' }); C.line([[t(), -1.6], [t(), 1.6]], { stroke: paint('yellow'), 'stroke-width': 1.5 }); C.names('time', 'values', [-1, 0, 1]);
        const m = at(t()); fig.write(290, 258, `entries: ${num(m[0], 3)}, ${num(m[2], 3)} and beside: ${num(m[1], 3)}`, mid('ink')); fig.write(290, 282, `eigenvalues: ${num(top(m), 4)} and ${num(m[0] + m[2] - top(m), 4)}`, mid('pink')); fig.write(290, 306, k === 'exact' ? 'this is the exact flow' : `computed in ${Math.round(t() / STEP[k])} steps of ${k}`, mid(k === 'exact' ? 'green' : 'mute'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; s.value = x; };
      const goals = fig.goals({
        state: () => [k, t()],
        targets: [
          { goal: 'Take the exact flow. Wait until the entry beside the diagonal is smaller than $0.05$.', setup: start('exact', 0), check: () => (k !== 'exact' ? 'this is not the exact flow.' : at(t())[1] < 0.05 || `it is $${tex(at(t())[1], 3)}$.`), hint: 'Move the time to the right.', why: 'Now the matrix is almost diagonal, and the eigenvalues $1$ and $-1$ can be read from the diagonal. The flow has solved the eigenvalue problem.' },
          { goal: 'Go to the time $3$. Choose steps for which the eigenvalue $1$ is wrong by less than $0.02$, but not zero.', setup: start('0.25', 12), check: () => (t() !== 3 ? 'this is another time.' : k === 'exact' ? 'the exact flow makes no error.' : err() < 0.02 || `the error is $${tex(err(), 3)}$.`), hint: 'Smaller steps make a smaller error.', why: 'The eigenvalues do not move in the true flow. That they move here is an error of the computation, and it goes away with smaller steps. A real change would stay.' },
          { goal: 'Take the exact flow. Find a time at which an eigenvalue has changed.', setup: start('exact', 4), impossible: true, check: () => (k !== 'exact' ? 'this is not the exact flow.' : err() > 1e-6 || 'the eigenvalues are still $1$ and $-1$.'), why: 'All three entries change, but the eigenvalues do not. The theorem below says why.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What comes out of a hump.
  hump: {
    height: 324,
    desc: 'The curve is the hump, turned downwards. The green lines are the bound states of a particle in this well. Each of them becomes one soliton.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-4, 4], [-13.5, 4.5], 52, 20), s = fig.control('hu-v', 4), o = fig.control('hu-v-v'), v = () => +s.value, k = () => bound(v()), pure = () => back(v(), 0.3) < 1e-12, change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = String(v()); C.frame([], [-12, -8, -4]); C.line([[-4, 0], [4, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); C.graph((/** @type {number} */ x) => -v() / Math.cosh(x) ** 2, { stroke: paint('blue'), 'stroke-width': 3 }); for (const q of k()) { const x = Math.acosh(Math.sqrt(v()) / q); C.line([[-x, -q * q], [x, -q * q]], { stroke: paint('green'), 'stroke-width': 2.5 }); } C.names('place', 'energy', [-12, -8, -4, 0]);
        fig.write(290, 258, `solitons: ${k().length}, heights ${k().map((q) => num(2 * q * q)).join(', ')}`, mid('green')); fig.write(290, 282, `sent back at k = 0.3: ${num(100 * back(v(), 0.3), 1)} %`, mid('ink')); fig.write(290, 306, pure() ? 'only solitons come out' : 'small waves come out, too', mid(pure() ? 'green' : 'mute'));
      }
      const start = (/** @type {number} */ x) => () => { s.value = x; };
      const goals = fig.goals({
        state: () => v(),
        targets: [
          { goal: 'Find a hump that becomes exactly two solitons and nothing else.', setup: start(4), check: () => (k().length !== 2 ? `the number of solitons is $${k().length}$.` : pure() || 'small waves come out, too.'), hint: 'No part of a wave may be sent back.', why: 'For the height $6=2\\cdot3$ the bound states have $\\kappa=2$ and $\\kappa=1$. This is the start of the figure in section 2 at the time $0$!' },
          { goal: 'Find a hump that becomes one soliton and small waves.', setup: start(6), check: () => (k().length !== 1 ? `the number of solitons is $${k().length}$.` : !pure() || 'here only a soliton comes out.'), hint: 'Try a low hump.', why: 'The hump with the height $1$ is too low to be a soliton with this width. A lower and wider soliton comes out, and the rest runs away to the left as small waves.' },
          { goal: 'Find a hump from which no soliton comes.', setup: start(3), impossible: true, check: () => k().length === 0 || `the number of solitons is $${k().length}$.`, why: 'On a line each well has at least one bound state, however flat it is. So a hump above the water always contains a soliton. A dent in the water contains none.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three particles of Toda.
  toda: {
    height: 324,
    desc: 'To the right the time, upwards the places of three particles. They push each other away, but only if they are near each other.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 14], [-34, 41], 50, 24), s = [1, 2, 3].map((i) => fig.control(`td-${i}`, [1, 0, -1][i - 1])), o = [1, 2, 3].map((i) => fig.control(`td-${i}-v`)), v = () => s.map((/** @type {any} */ i) => +i.value), M = new Map(), get = () => memo(M, v().join(), () => toda(v(), 14)), end = () => get().at(-1)[2], change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); v().forEach((/** @type {number} */ x, /** @type {number} */ i) => { o[i].textContent = num(x); }); C.frame([], [-20, 20]); C.line([[0, 0], [14, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); [0, 1, 2].forEach((i) => C.path(get().map((q) => /** @type {Pt} */ ([q[0], q[1][i]])), { stroke: paint(['blue', 'green', 'orange'][i]), 'stroke-width': 2.5 })); C.names('time', 'place', [-20, 0, 20]);
        fig.write(290, 258, `at the start: ${v().map((/** @type {number} */ x) => num(x)).join(', ')}`, mid('ink')); fig.write(290, 282, `at the end: ${end().map((/** @type {number} */ x) => num(x)).join(', ')}`, mid('yellow')); fig.write(290, 306, 'speeds of blue, green, orange', mid('mute'));
      }
      const start = (/** @type {number[]} */ a) => () => { a.forEach((x, i) => { s[i].value = x; }); }, eq = (/** @type {number} */ a, /** @type {number} */ b) => near(a, b, 0.03);
      const goals = fig.goals({
        state: () => v(),
        targets: [
          { goal: 'Choose three different speeds that all stay the same until the end.', setup: start([1, 0, -1]), check: () => (new Set(v()).size < 3 ? 'some speeds are equal.' : end().every((/** @type {number} */ x, /** @type {number} */ i) => eq(x, v()[i])) || 'some speeds change.'), hint: 'The particles must not come near each other.', why: 'The upper particle must be the fastest one, and the lower one the slowest. Then nobody meets.' },
          { goal: 'Let green start with the speed $1$. It should be at rest at the end.', setup: start([2, 1, -1]), check: () => (v()[1] !== 1 ? 'green starts with another speed.' : eq(end()[1], 0) || `at the end green has the speed $${tex(end()[1])}$.`), hint: 'At the end the speeds are the same three numbers, but in order.', why: 'One other particle must bring the speed $0$, and the third one must not be faster than $0$. Then $0$ is the middle number.' },
          { goal: 'Choose the speeds so that blue is the fastest of the three at the end.', setup: start([2, 0, 1]), impossible: true, check: () => (end()[0] > end()[1] + 0.03 && end()[0] > end()[2] + 0.03) || 'at the end blue is not faster than the others.', why: 'Blue is always below the others. If it were the fastest, it would come near them again and be pushed back. At the end the speeds are in order from the lowest to the highest particle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Waves on a chain of pendulums.
  chain: {
    height: 324,
    desc: 'The angle of the pendulums along a chain, counted in full turns. All values that are whole numbers mean that the pendulum hangs down.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-10, 10], [-1.3, 1.75], 46, 20), s = fig.control('ch-t', -8), o = fig.control('ch-t-v'); let k = 'one'; const t = () => (+s.value * Math.PI) / 6 / 0.6, flat = () => Array.from({ length: 41 }, (_, i) => chain(k, i / 2 - 10, t())).every((x) => Math.abs(x) < 1e-9), change = () => { goals.update(); draw(); }, show = fig.choice('ch-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o.textContent = num(t(), 1); C.frame([], [-1, 1]); C.line([[-10, 0], [10, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); C.graph((/** @type {number} */ x) => chain(k, x, t()), { stroke: paint('blue'), 'stroke-width': 3 }); C.names('place', 'turns', [-1, 0, 1]);
        const n = turns(k, t()); fig.write(290, 258, `turns from left to right: ${n}`, mid('green')); fig.write(290, 282, `so the energy is at least ${8 * Math.abs(n)}`, mid('ink')); fig.write(290, 306, flat() ? 'now all pendulums hang down' : 'some pendulums are out of place', mid('mute'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; s.value = x; };
      const goals = fig.goals({
        state: () => [k, t()],
        targets: [
          { goal: 'Find a wave that makes two turns from left to right.', setup: start('one', -8), check: () => turns(k, t()) === 2 || `the number of turns is $${turns(k, t())}$.`, hint: 'Try the other waves.', why: 'Two kinks come towards each other and fly apart again. Kinks with the same sense of turning push each other away.' },
          { goal: 'Find a wave and a time at which all pendulums hang down.', setup: start('two', 2), check: () => flat() || 'some pendulums are out of place.', hint: 'It needs a wave without turns.', why: 'The breather swings up and down at its place, and between them it is flat for a moment. A kink and its opposite are flat when they pass through each other. All the energy is in the speed of the pendulums then.' },
          { goal: 'Take one kink. Find a time at which the number of turns is not $1$.', setup: start('one', 0), impossible: true, check: () => (k !== 'one' ? 'this is another wave.' : turns(k, t()) !== 1 || 'there is still one turn.'), why: 'At the far ends the pendulums hang down. To take the turn out, one would have to lift infinitely many of them over the top. So the kink is protected by its shape, not by a formula.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};

/** Keeps results that are asked for again. @template T @param {Map<string, T>} m @param {string} k @param {() => T} f @returns {T} */
function memo(m, k, f) { let v = m.get(k); if (v === undefined) { if (m.size > 80) m.clear(); v = f(); m.set(k, v); } return v; }
