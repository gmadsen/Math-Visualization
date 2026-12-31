// ABOUTME: The figures of the page on classical mechanics: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/mechanics-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { chart } from './plane-chart.mjs';
import { abs, bold, curve, cut, lines, mid, motion, near, num, paint, pair, plot, START, specks, sub, tex, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

const TAU = 2 * Math.PI;

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The spring with q' = p, p' = −q after the time t. @param {Pt} z @param {number} t @returns {Pt} */
export const spring = ([q, p], t) => [q * Math.cos(t) + p * Math.sin(t), p * Math.cos(t) - q * Math.sin(t)];

/** Two functions L of the velocity with their slope, the energy pv − L, and all velocities with a given slope. @type {Record<string, { L: (v: number) => number, p: (v: number) => number, all: (p: number) => number[] }>} */
export const LAGRANGE = {
  mass: { L: (v) => v * v, p: (v) => 2 * v, all: (p) => [p / 2] },
  pits: {
    L: (v) => (v * v - 1) ** 2 / 4, p: (v) => v ** 3 - v,
    // v³ − v = p: three solutions if |p| is below 2/√27, two if it is equal, one above.
    all(p) { const m = 2 / Math.sqrt(27); if (Math.abs(p) < m) return [0, 1, 2].map((k) => (2 / Math.sqrt(3)) * Math.cos((Math.acos(p / m) - TAU * k) / 3)); const w = Math.sqrt(p * p / 4 - 1 / 27); return [Math.cbrt(p / 2 + w) + Math.cbrt(p / 2 - w)]; },
  },
};
/** @param {string} k @param {number} v */
export const energyOf = (k, v) => v * LAGRANGE[k].p(v) - LAGRANGE[k].L(v);

/** A potential with two pits, at −1 and 1. @param {number} q */
export const pits = (q) => q ** 4 / 4 - q * q / 2;
export const pitsEnergy = (/** @type {Pt} */ [q, p]) => (p * p) / 2 + pits(q);
export const pitsField = (/** @type {number[]} */ [q, p]) => [p, q - q ** 3];

/** One step of size h for the spring: with the old values only, or with the new momentum. @param {string} way @param {Pt} z @param {number} h @returns {Pt} */
export const step = (way, [q, p], h) => (way === 'old' ? [q + h * p, p - h * q] : [q + h * (p - h * q), p - h * q]);
/** 100 steps from (1, 0). @param {string} way @param {number} h */
export const walk = (way, h) => { /** @type {Pt[]} */ const out = [[1, 0]]; for (let i = 0; i < 100; i++) out.push(step(way, out[i], h)); return out; };

/** The action of a broken line with the values v at the times 0, 1, 2, …: kinetic part and potential part. @param {string} kind @param {number[]} v @returns {[number, number]} */
export function action(kind, v) {
  let T = 0, V = 0;
  for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i]; T += (b - a) ** 2 / 2; V += kind === 'ball' ? (a + b) / 2 : (a * a + a * b + b * b) / 6; }
  return [T, V];
}

/** Two masses on a line with a spring between them: the state is (x₁, x₂, p₁, p₂). @type {Record<string, { V: (x: number, y: number) => number, F: (x: number, y: number) => Pt }>} */
export const PAIRS = {
  inner: { V: (x, y) => (y - x - 1.5) ** 2 / 2, F: (x, y) => [y - x - 1.5, -(y - x - 1.5)] },
  wall: { V: (x, y) => (y - x - 1.5) ** 2 / 2 + x * x / 2, F: (x, y) => [y - x - 1.5 - x, -(y - x - 1.5)] },
  wind: { V: (x, y) => (y - x - 1.5) ** 2 / 2 + (x + y) / 4, F: (x, y) => [y - x - 1.5 - 0.25, -(y - x - 1.5) - 0.25] },
};
export const pairMotion = (/** @type {string} */ k, /** @type {number} */ t) => motion(([x, y, a, b]) => [a, b, ...PAIRS[k].F(x, y)], [1, 3, 0.5, 0], t);

/** Three potentials with the largest q of the motion with the energy E. @type {Record<string, { V: (q: number) => number, F: (q: number) => number, top: (E: number) => number }>} */
export const WELLS = {
  spring: { V: (q) => q * q / 2, F: (q) => -q, top: (E) => Math.sqrt(2 * E) },
  steep: { V: (q) => q ** 4 / 4, F: (q) => -(q ** 3), top: (E) => (4 * E) ** 0.25 },
  pendulum: { V: (q) => 1 - Math.cos(q), F: (q) => -Math.sin(q), top: (E) => Math.acos(1 - E) },
};
/** The area inside the curve of the energy E, and the time of one round, which is ∮dq/p. @param {string} k @param {number} E */
export function round(k, E) {
  const { V, top } = WELLS[k], m = top(E), n = 400; let A = 0, T = 0;
  for (let i = 0; i < n; i++) { const s = ((i + 0.5) * Math.PI) / (2 * n), q = m * Math.sin(s), p = Math.sqrt(2 * (E - V(q))), dq = (m * Math.cos(s) * Math.PI) / (2 * n); A += 4 * p * dq; T += (4 * dq) / p; }
  return { A, T };
}

/** The speed of the second angle when the first one has the speed 1. @type {Record<string, number>} */
export const RATIO = { three: 1.5, root: Math.SQRT2, golden: (1 + Math.sqrt(5)) / 2 };
/** How far x is from the next whole number. @param {number} x */
export const toWhole = (x) => Math.abs(x - Math.round(x));

/** The kicked rotor with q and p in turns, n kicks from z, not reduced to one turn. @param {number} K @param {Pt} z @param {number} [n] */
export function kicked(K, z, n = 600) { /** @type {Pt[]} */ const out = [z]; for (let i = 0; i < n; i++) { const [q, p] = out[i], r = p + (K / TAU) * Math.sin(TAU * q); out.push([q + r, r]); } return out; }
const spread = (/** @type {number[]} */ v) => Math.max(...v) - Math.min(...v);

export const EXTRA = 9 / 32;
/** The path round a centre from (1, 0) with the velocity (0, v): 1/r = 1/P + (1 − 1/P)cos(cφ). @param {string} k @param {number} v */
export function path(k, v) { const e = k === 'extra' ? EXTRA : 0, P = v * v - 2 * e, c = Math.sqrt(Math.max(0, 1 - (2 * e) / (v * v))); return { P, c, falls: P <= 1e-9, leaves: P >= 2 - 1e-9, circle: near(P, 1), closes: k === 'newton' ? P < 2 - 1e-9 : near(P, 1) }; }

// ---- figures ----

export const FIGURES = {
  // Two masses on equal springs, as points of the (q, p) plane and as graphs.
  state: {
    height: 300,
    desc: 'On the left the plane with the coordinates q and p and two moving points, A and B. On the right the position of each of them as a graph over time.',
    draw(fig) {
      const V = view(fig, 125, 118, 36, [0, 0], 2.9), C = plot(fig, 422, 118, 300, 210, [0, TAU], [-3, 2.6]), s = fig.control('st-t', 1), out = fig.control('st-t-v'); /** @type {Pt} */ let A = [1, 0], B = /** @type {Pt} */ ([-1, 1]);
      const t = () => (+s.value * Math.PI) / 4, change = () => { goals.update(); draw(); }, now = () => [spring(A, t()), spring(B, t())]; s.addEventListener('input', change);
      const NAMES = ['0', 'π/4', 'π/2', '3π/4', 'π', '5π/4', '3π/2', '7π/4', '2π'];
      function draw() {
        fig.clear(); out.textContent = NAMES[+s.value]; V.frame(); C.frame([], [-2, -1, 0, 1, 2]);
        const [a, b] = now(); C.line([[t(), -3], [t(), 2.6]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
        for (const [z, e, c] of /** @type {[Pt, Pt, string][]} */ ([[A, a, 'yellow'], [B, b, 'blue']])) {
          V.path(curve(0, t(), (x) => spring(z, x)), { stroke: paint(c), 'stroke-width': 2.5 }); if (t() > 0) V.dot(e, 6, c); C.graph((x) => spring(z, x)[0], { stroke: paint(c), 'stroke-width': 2 }); C.dot([t(), e[0]], 5, paint(c));
        }
        const ok = (/** @type {Pt} */ o) => (/** @type {Pt} */ z) => Math.abs(z[0]) <= 1.5 && Math.abs(z[1]) <= 1.5 && abs(sub(z, o)) > 1e-9;
        V.drag('A', 'the starting state A', A, { ok: ok(B) }, (/** @type {Pt} */ z) => { A = z; change(); }); V.drag('B', 'the starting state B', B, { c: 'blue', ok: ok(A) }, (/** @type {Pt} */ z) => { B = z; change(); });
        V.small([2.9, 0], 'q', -9, -6); V.small([0, 2.9], 'p', 11, 15); C.names('time', 'q', [-2, -1, 1, 2]);
        fig.write(290, 258, `A: ${pair(A)}, now ${pair(a)}`, mid('yellow')); fig.write(290, 282, `B: ${pair(B)}, now ${pair(b)}`, mid('blue'));
      }
      const setup = () => { A = [1, 0]; B = [-1, 1]; s.value = 1; }, half = 'the time is not $\\frac\\pi2$.';
      const goals = fig.goals({
        state: () => [A, B, +s.value],
        targets: [
          { goal: 'Let both start at the same place $q$ and be at different places at the time $\\frac\\pi2$.', setup, check: () => (+s.value !== 2 ? half : A[0] !== B[0] ? 'they start at different places.' : !near(now()[0][0], now()[1][0]) || 'they are at the same place.'), hint: 'They need different momenta.', why: 'The place at the start does not decide where the mass will be. One also has to know the momentum.' },
          { goal: 'Let both start at different places and meet at the time $\\frac\\pi2$.', setup, check: () => (+s.value !== 2 ? half : A[0] === B[0] ? 'they start at the same place.' : near(now()[0][0], now()[1][0]) || 'they are at different places.'), hint: 'A quarter of a round carries the momentum to the position.', why: 'They meet, but they pass each other: their momenta are different at this moment.' },
          { goal: 'Let both have the same $q$ and the same $p$ at some time.', setup, impossible: true, check: () => abs(sub(...now())) < 1e-9 || `the states are $${tex(abs(sub(...now())))}$ apart.`, why: 'From a common state we could follow the motion backwards. The equations give only one past, so the two would have been together from the start.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The tangent of L at a velocity: its slope is the momentum, its height at 0 is minus the energy.
  legendre: {
    height: 290, last: 214,
    desc: 'The graph of a function L of the velocity v with a tangent. The slope of the tangent is the momentum p. It meets the vertical axis at the height −H.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 250, [-2, 2], [-2.6, 2.6], 0, 0), Q = 264 / 16; let k = 'mass', v = 0.5; const change = () => { goals.update(); draw(); }, show = fig.choice('le-k', () => k, (/** @type {string} */ x) => { k = x; change(); }), p = () => LAGRANGE[k].p(v), H = () => energyOf(k, v), all = () => LAGRANGE[k].all(p());
      function draw() {
        fig.clear(); show(); C.frame([-2, -1, 0, 1, 2], [-2, -1, 0, 1, 2]); C.line([[0, -2.6], [0, 2.6]], { stroke: paint('mute') }); const box = /** @type {[Pt, Pt]} */ ([[-2, 2], [-2.6, 2.6]]), L = LAGRANGE[k].L;
        for (const r of cut(curve(-2, 2, (x) => [x, L(x)]), ...box)) C.line(r, { stroke: paint('blue'), 'stroke-width': 2.5 }); for (const r of cut([[-2, L(v) + p() * (-2 - v)], [2, L(v) + p() * (2 - v)]], ...box)) C.line(r, { stroke: paint('pink'), 'stroke-width': 2 });
        C.dot([0, -H()], 6, paint('green')); for (const w of all()) if (Math.abs(w - v) > 1e-6) C.plane.dot(C.at([w, L(w)]), 6, paint('inset'), { stroke: paint('yellow'), 'stroke-width': 2.5 });
        const z = C.at([v, L(v)]); C.plane.drag('v', 'the velocity', z, { flat: true, step: Q, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 6 * Q + 1e-6, say: () => `v = ${num(v)}` }, (/** @type {Pt} */ w) => { v = Math.round(w[0] / Q) / 4; change(); });
        for (const y of [-2, -1, 1, 2]) C.small([-2, y], num(y), 5, 5, START); C.small([2, 0], 'v', -10, -6); C.small([0, 2.6], 'L', 12, 16);
        const l = lines(fig, 312); l(46, `velocity v = ${num(v)}`, bold('yellow')); l(70, `L(v) = ${num(L(v), 3)}`, bold('blue')); l(106, `slope p = ${num(p(), 3)}`, bold('pink')); l(142, `H = pv − L = ${num(H(), 3)}`, bold('green')); l(178, `velocities with this slope: ${all().length}`); l(202, all().map((x) => num(x)).join(',  '));
      }
      const start = (/** @type {string} */ x, /** @type {number} */ w) => () => { k = x; v = w; }, other = 'this is the other function.';
      const goals = fig.goals({
        state: () => [k, v],
        targets: [
          { goal: 'Take $L=v^2$. Make $H=1$.', setup: start('mass', 0.5), check: () => (k !== 'mass' ? other : near(H(), 1) || `$H=${tex(H(), 3)}$.`), hint: 'The tangent must meet the vertical axis at the height $-1$.', why: 'With $p=2v$ we get $H=2v\\cdot v-v^2=v^2$. A mass of $2$ has the energy $v^2$, if no force acts.' },
          { goal: 'Take the function with two pits. Find a momentum that belongs to three velocities.', setup: start('pits', 1.5), check: () => (k !== 'pits' ? other : all().length === 3 || 'only one velocity has this slope.'), hint: 'At the bottom of both pits the slope is $0$.', why: 'Between the pits the graph bends down, so the slope goes down there and takes the same values again. The momentum does not tell the velocity.' },
          { goal: 'Take $L=v^2$. Find a momentum that belongs to two velocities.', setup: start('mass', 0.5), impossible: true, check: () => (k !== 'mass' ? other : all().length > 1 || 'only one velocity has this slope.'), why: 'The slope $2v$ always grows with $v$. So each momentum belongs to one velocity, and we can use $p$ instead of $v$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A ball in a landscape with two pits, and the same motion in the (q, p) plane.
  well: {
    height: 330, last: 238,
    desc: 'Above, a landscape with two pits and a ball. Below, the plane of the position q and the momentum p with the path of the ball. The dashed curve is the curve of the energy 0.',
    draw(fig) {
      const C = chart(fig, 145, 62, 264, 104, [-2, 2], [-0.4, 0.9]), V = view(fig, 145, 226, 66, [0, 0], 2, 1.45), s = fig.control('we-t', 0), out = fig.control('we-t-v'); /** @type {Pt} */ let z = [0.5, 0]; const t = () => +s.value / 2, change = () => { goals.update(); draw(); }, E = () => pitsEnergy(z), way = (/** @type {number} */ T) => /** @type {Pt[]} */ (motion(pitsField, z, T, 0.05)); s.addEventListener('input', change);
      const sides = () => { const W = way(40).map((w) => w[0]); return [Math.min(...W) < -1e-6, Math.max(...W) > 1e-6]; }, rest = () => abs(pitsField(z)) < 1e-9;
      function draw() {
        fig.clear(); out.textContent = num(t()); C.frame([-2, -1, 0, 1, 2], [0]); const e = /** @type {Pt} */ (way(t()).at(-1)), box = /** @type {[Pt, Pt]} */ ([[-2, 2], [-0.4, 0.9]]);
        for (const r of cut([[-2, E()], [2, E()]], ...box)) C.line(r, { stroke: paint('green'), 'stroke-width': 2 }); for (const r of cut(curve(-2, 2, (q) => [q, pits(q)]), ...box)) C.line(r, { stroke: paint('mute'), 'stroke-width': 2.5 }); C.dot([e[0], pits(e[0])], 7, paint('blue'));
        V.frame(); for (const k of [1, -1]) V.path(curve(-Math.SQRT2, Math.SQRT2, (q) => [q, k * Math.sqrt(Math.max(0, -2 * pits(q)))], 300), { stroke: paint('pink'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        V.path(way(24), { stroke: paint('blue'), 'stroke-width': 1.2 }); V.path(way(t()), { stroke: paint('blue'), 'stroke-width': 3.5 }); if (t() > 0) V.dot(e, 6, 'blue'); V.drag('z', 'the starting state', z, { step: 0.25, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 1.5 && Math.abs(w[1]) <= 1 }, (/** @type {Pt} */ w) => { z = w; change(); });
        V.small([2, 0], 'q', -9, -6); V.small([0, 1.45], 'p', 11, 15);
        const l = lines(fig, 312); l(46, 'start', bold('yellow')); l(70, `q = ${num(z[0])}, p = ${num(z[1])}`); l(106, `energy ${num(E(), 3)}`, bold('green')); l(154, `after the time ${num(t())}`, bold('blue')); l(178, `q = ${num(e[0])}, p = ${num(e[1])}`); l(202, `energy ${num(pitsEnergy(e), 3)}`); l(226, 'dashed: energy 0', bold('pink'));
      }
      const setup = (/** @type {Pt} */ w) => () => { z = w; s.value = 0; };
      const goals = fig.goals({
        state: () => [z, +s.value],
        targets: [
          { goal: 'Let the ball start with $p=0$ on the right side and reach the left side.', setup: setup([0.5, 0]), check: () => (z[1] !== 0 ? 'the momentum at the start is not $0$.' : z[0] <= 0 ? 'the start is not on the right side.' : sides()[0] || 'the ball never passes the hill.'), hint: 'It must start higher than the top of the hill at $q=0$.', why: 'The energy at the start is above $0$, the height of the hill. So some speed is left when the ball passes the top.' },
          { goal: 'Find a state on neither of the two bottoms, $q=\\pm1$, in which the ball stays at rest.', setup: setup([0.5, 0.5]), check: () => (!rest() ? 'the ball moves.' : z[0] === 0 || 'the ball lies at the bottom of a pit.'), hint: 'At rest the ball needs $p=0$ and no slope under it.', why: 'On the top of the hill the force is $0$. But the smallest push makes the ball leave this place.' },
          { goal: 'Let the ball start on the left side with an energy below $0$ and reach the right side.', setup: setup([-0.5, 0]), impossible: true, check: () => (z[0] >= 0 ? 'the start is not on the left side.' : E() > -1e-9 ? 'the energy is not below $0$.' : sides()[1] || 'the ball stays on the left side.'), why: 'The energy does not change, and at $q=0$ it would be $\\frac{p^2}2\\ge0$. In the lower picture the path cannot cross the dashed curve.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The spring computed in 100 steps by two rules.
  steps: {
    height: 324,
    desc: 'On the left 100 computed states of a spring in the plane of q and p. On the right the energy after each step, where the energy at the start is 1.',
    draw(fig) {
      const V = view(fig, 125, 118, 52.5, [0, 0], 2), C = plot(fig, 422, 118, 300, 210, [0, 100], [0, 3]), s = fig.control('sp-h', 4), out = fig.control('sp-h-v'); let k = 'old'; const H = () => +s.value / 20, change = () => { goals.update(); draw(); }, show = fig.choice('sp-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), E = () => walk(k, H()).map(([q, p]) => q * q + p * p), off = () => Math.max(...E().map((x) => Math.abs(x - 1))); s.addEventListener('input', change);
      const big = (/** @type {number} */ x) => (x > 1000 ? 'more than 1000' : num(x, 3)), area = () => (k === 'old' ? (1 + H() ** 2) ** 100 : 1);
      function draw() {
        fig.clear(); show(); out.textContent = num(H()); V.frame(); C.frame([0, 50, 100], [1, 2]); const W = walk(k, H()), e = E();
        V.path(curve(0, TAU, (a) => [Math.cos(a), Math.sin(a)]), { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); V.region(specks(W.filter(V.inside), 0.035), { fill: paint('blue'), stroke: 'none' }); V.dot([1, 0], 6, 'yellow');
        for (const r of cut(e.map((x, i) => [i, x]), [0, 100], [0, 3])) C.line(r, { stroke: paint('green'), 'stroke-width': 2 }); C.names('steps', '', [1, 2]); C.small([0, 0], 'energy', 0, -7, START); V.small([2, 0], 'q', -9, -6); V.small([0, 2], 'p', 11, 15);
        fig.write(290, 258, `energy after 100 steps: times ${big(e[100])}`, mid('green')); fig.write(290, 282, `largest error of the energy: ${big(off())}`, mid('green')); fig.write(290, 306, `area after 100 steps: times ${big(area())}`, mid('blue'));
      }
      const start = (/** @type {string} */ x, /** @type {number} */ v) => () => { k = x; s.value = v; }, first = 'this is the second rule.', second = 'this is the first rule.';
      const goals = fig.goals({
        state: () => [k, +s.value],
        targets: [
          { goal: 'Take the first rule. Keep the energy after $100$ steps below twice the energy at the start.', setup: start('old', 4), check: () => (k !== 'old' ? first : E()[100] < 2 || 'the energy is too large.'), hint: 'Make the steps smaller.', why: 'Each step multiplies $q^2+p^2$ by $1+h^2$. For small $h$ this is slow, but it never stops, and the points move away from the circle for ever.' },
          { goal: 'Take the second rule. Make the energy wrong by more than a fifth at some step.', setup: start('new', 4), check: () => (k !== 'new' ? second : off() > 0.2 || `the largest error is $${tex(off(), 3)}$.`), hint: 'Make the steps larger.', why: 'The error goes up and down, but it does not grow. The points stay on the curve $q^2+p^2-hqp=1$, an ellipse near the circle.' },
          { goal: 'Take the second rule. Keep the energy exactly the same in all $100$ steps.', setup: start('new', 4), impossible: true, check: () => (k !== 'new' ? second : off() < 1e-9 || `the largest error is $${tex(off(), 4)}$.`), why: 'The rule preserves areas, and the points stay on an ellipse. But the ellipse is not the circle. To preserve areas is not the same as to preserve the energy.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The action of a broken line between two fixed ends.
  action: {
    height: 290, last: 214,
    desc: 'A broken line that shows a position over the time from 0 to 4. The ends are fixed at 0, and the three points between them can be moved up and down.',
    draw(fig) {
      const V = view(fig, 145, 140, 50, [2, 1], 2.4, 2.5); let k = 'ball', v = [1, 1, 1]; const change = () => { goals.update(); draw(); }, show = fig.choice('ac-k', () => k, (/** @type {string} */ x) => { k = x; change(); }), all = () => [0, ...v, 0], S = () => { const [a, b] = action(k, all()); return a - b; };
      function draw() {
        fig.clear(); show(); V.frame(); V.path(all().map((y, i) => [i, y]), { stroke: paint('blue'), 'stroke-width': 3 }); for (const x of [0, 4]) V.dot([x, 0], 6, 'mute');
        v.forEach((y, i) => V.drag(`q${i + 1}`, `the position at the time ${i + 1}`, [i + 1, y], { vert: true, step: 0.25, ok: (/** @type {Pt} */ w) => w[1] >= -1 && w[1] <= 3, say: (/** @type {Pt} */ w) => `q = ${num(w[1])}` }, (/** @type {Pt} */ w) => { v = v.map((o, j) => (j === i ? w[1] : o)); change(); }));
        V.small([4.4, 0], 'time', -18, 18); V.small([0, 3.5], 'q', 11, 15); const [a, b] = action(k, all()), l = lines(fig, 312);
        l(46, 'kinetic energy, summed'); l(70, `over the time: ${num(a, 3)}`); l(106, 'potential energy, summed'); l(130, `over the time: ${num(b, 3)}`); l(178, 'the action is the difference', bold('green')); l(202, num(S(), 4), bold('green'));
      }
      const start = (/** @type {string} */ x, /** @type {number[]} */ w) => () => { k = x; v = w; }, other = 'this is the other potential.', now = () => `the action is $${tex(S(), 4)}$.`;
      const goals = fig.goals({
        state: () => [k, v],
        targets: [
          { goal: 'Take the ball with $V=q$. Make the action $-2.5$.', setup: start('ball', [1, 1, 1]), check: () => (k !== 'ball' ? other : near(S(), -2.5) || now()), hint: 'If you move one point, watch whether the action goes down. A thrown ball rises, turns and falls.', why: 'The points $\\frac32,2,\\frac32$ lie on the parabola $q=2t-\\frac{t^2}2$. This is the motion of a thrown ball with $\\ddot q=-1$.' },
          { goal: 'Take the ball. Make the action smaller than $-\\frac83$.', setup: start('ball', [1, 1, 1]), impossible: true, check: () => (k !== 'ball' ? other : S() < -8 / 3 || now()), why: 'The real motion has the action $-\\frac83$. Any other curve between the same ends has a larger one: for a deviation $u$ the action grows by $\\int\\frac{\\dot u^2}2\\,dt$.' },
          { goal: 'Take the spring with $V=\\frac{q^2}2$. The mass can rest at $q=0$, and this motion has the action $0$. Make the action smaller than $0$.', setup: start('spring', [0, 0, 0]), check: () => (k !== 'spring' ? other : S() < -1e-9 || now()), hint: 'Move all three points to the same side.', why: 'So the real motion does not always have the smallest action. It is only a point where the action does not change to first order.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two masses on a line, the same system shifted, and the total momentum.
  shift: {
    height: 330, last: 238,
    desc: 'Above, two masses on a line with a spring between them, and the same two masses shifted. Below, the total momentum as a graph over time.',
    draw(fig) {
      const V = view(fig, 145, 60, 31, [1.25, 0], 4.25, 1.6), C = plot(fig, 145, 226, 264, 170, [0, 4], [-2.2, 1.6]), s = fig.control('sh-s', 1), so = fig.control('sh-s-v'), q = fig.control('sh-t', 0), qo = fig.control('sh-t-v'); let k = 'inner'; const d = () => +s.value / 2, t = () => +q.value / 4, change = () => { goals.update(); draw(); }, show = fig.choice('sh-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change); q.addEventListener('input', change);
      const now = () => /** @type {number[]} */ (pairMotion(k, t()).at(-1)), P = () => now()[2] + now()[3], jump = () => { const [x, y] = now(); return PAIRS[k].V(x + d(), y + d()) - PAIRS[k].V(x, y); };
      function draw() {
        fig.clear(); show(); so.textContent = num(d()); qo.textContent = num(t()); V.frame(); C.frame([0, 1, 2, 3, 4], [-1, 0, 1]); const [x, y] = now();
        for (const [h, e, c] of /** @type {[number, number, string][]} */ ([[0.75, 0, 'yellow'], [-0.75, d(), 'blue']])) {
          if (h < 0 && d() === 0) continue; V.path([[x + e, h], [y + e, h]], { stroke: paint('mute'), 'stroke-width': 2, 'stroke-dasharray': '6 3' }); if (k === 'wall') { V.path([[-3, h], [x + e, h]], { stroke: paint('pink'), 'stroke-width': 2, 'stroke-dasharray': '6 3' }); V.path([[-3, h - 0.5], [-3, h + 0.5]], { stroke: paint('pink'), 'stroke-width': 5 }); }
          if (k === 'wind') for (const z of [x, y]) V.arrow([z + e, h], [-0.9, 0], 'pink'); for (const z of [x, y]) V.dot([z + e, h], 8, c);
        }
        const W = pairMotion(k, 4), n = W.length - 1; C.line(W.map((w, i) => [(4 * i) / n, w[2] + w[3]]), { stroke: paint('green'), 'stroke-width': 2.5 }); C.dot([t(), P()], 6, paint('green')); C.names('time', 'total momentum', [-1, 1]);
        const l = lines(fig, 312); l(46, `the masses at ${num(x)} and ${num(y)}`, bold('yellow')); l(70, `shifted by ${num(d())}`, bold('blue')); l(106, 'the shift changes the energy'); l(130, `by ${num(jump(), 3)}`, bold(near(jump(), 0) ? 'green' : 'pink')); l(178, 'total momentum', bold('green')); l(202, `at the start 0.5, now ${num(P(), 3)}`, bold('green'));
      }
      const start = (/** @type {string} */ x) => () => { k = x; s.value = 1; q.value = 0; }, other = 'these are other forces.';
      const goals = fig.goals({
        state: () => [k, +s.value, +q.value],
        targets: [
          { goal: 'Find forces and a time for which the total momentum has changed, and a shift that changes the energy.', setup: start('inner'), check: () => (near(P(), 0.5) ? 'the total momentum is the same as at the start.' : !near(jump(), 0) || 'the shift does not change the energy.'), hint: 'The spring between the masses pulls both of them with opposite forces. What else can act?', why: 'A force from outside tells the places apart: with the wall or in the wind the energy depends on where the system is.' },
          { goal: 'Take the spring to the wall. Find a shift, not $0$, that does not change the energy.', setup: start('wall'), check: () => (k !== 'wall' ? other : d() === 0 ? 'the shift is $0$.' : near(jump(), 0) || `the energy changes by $${tex(jump(), 3)}$.`), hint: 'At the time $0$ the first mass is at $1$. The spring to the wall is relaxed at $0$. Where does it have the same energy again?', why: 'This one shift goes from $1$ to $-1$. A symmetry means more: every shift, also a very small one, must preserve the energy.' },
          { goal: 'Take only the spring between the masses. Change the total momentum.', setup: start('inner'), impossible: true, check: () => (k !== 'inner' ? other : !near(P(), 0.5, 1e-6) || 'the total momentum is the same as at the start.'), why: 'The energy depends only on the distance $x_2-x_1$. So the forces on the two masses are opposite, and their sum is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The area inside a curve of equal energy, and the time of one round.
  period: {
    height: 300,
    desc: 'On the left a curve of equal energy in the plane of q and p with the region inside it. On the right the area of this region as a function of the energy, with its tangent.',
    draw(fig) {
      const V = view(fig, 125, 118, 36, [0, 0], 2.9, 2.9), C = plot(fig, 422, 118, 300, 209, [0, 2], [0, 16]), s = fig.control('pe-e', 4), out = fig.control('pe-e-v'); let k = 'spring'; const E = () => +s.value / 8, change = () => { goals.update(); draw(); }, show = fig.choice('pe-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), R = () => round(k, E()); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.textContent = num(E(), 3); V.frame(); C.frame([0, 0.5, 1, 1.5, 2], [5, 10, 15]); const { A, T } = R(), m = WELLS[k].top(E()), half = curve(-Math.PI / 2, Math.PI / 2, (x) => { const q = m * Math.sin(x); return [q, Math.sqrt(Math.max(0, 2 * (E() - WELLS[k].V(q))))]; }, 120);
        V.region([...half, ...half.slice().reverse().map(([q, p]) => /** @type {Pt} */ ([q, -p]))], { fill: wash('blue', 30), stroke: paint('blue'), 'stroke-width': 2.5 });
        for (const r of cut(curve(0.004, 1.996, (x) => [x, round(k, x).A], 80), [0, 2], [0, 16])) C.line([...(r[0][0] < 0.01 ? [/** @type {Pt} */ ([0, 0])] : []), ...r], { stroke: paint('blue'), 'stroke-width': 2.5 }); for (const r of cut([[0, A - T * E()], [2, A + T * (2 - E())]], [0, 2], [0, 16])) C.line(r, { stroke: paint('pink'), 'stroke-width': 2 }); C.dot([E(), A], 6, paint('yellow'));
        V.small([2.9, 0], 'q', -9, -6); V.small([0, 2.9], 'p', 11, 15); C.names('energy', 'area', [5, 10, 15]);
        fig.write(290, 258, `energy ${num(E(), 3)}, area inside ${num(A)}`, mid('blue')); fig.write(290, 282, `time of one round: ${num(T)} (slope)`, mid('pink'));
      }
      const start = (/** @type {string} */ x, /** @type {number} */ v) => () => { k = x; s.value = v; }, other = 'this is another potential.', now = () => `one round takes $${tex(R().T)}$.`;
      const goals = fig.goals({
        state: () => [k, +s.value],
        targets: [
          { goal: 'Take the pendulum. Make one round take longer than $9$.', setup: start('pendulum', 4), check: () => (k !== 'pendulum' ? other : R().T > 9 || now()), hint: 'Near the top the pendulum is slow.', why: 'A small swing takes about $2\\pi\\approx6.28$. With the energy $2$ the pendulum would need for ever to reach the top.' },
          { goal: 'Take $V=\\frac{q^4}4$. Make one round take less time than for the spring.', setup: start('steep', 1), check: () => (k !== 'steep' ? other : R().T < TAU || now()), hint: 'Far out this potential is steeper than the spring.', why: 'Large swings are fast here, and small swings are slow. The area grows like $E^{3/4}$, so its slope falls.' },
          { goal: 'Take the spring. Change the time of one round.', setup: start('spring', 4), impossible: true, check: () => (k !== 'spring' ? other : Math.abs(R().T - TAU) > 1e-3 || 'one round still takes $2\\pi$.'), why: 'The curves are circles with the area $2\\pi E$. The slope is $2\\pi$ for each energy.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two angles that grow with constant speeds.
  torus: {
    height: 290, last: 190,
    desc: 'A square whose opposite sides are the same line. A point moves on a straight line, leaves on one side and comes back on the other one.',
    draw(fig) {
      const V = view(fig, 145, 140, 240, [0.5, 0.5], 0.5), s = fig.control('to-n', 3), out = fig.control('to-n-v'); let k = 'three'; const n = () => +s.value, change = () => { goals.update(); draw(); }, show = fig.choice('to-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), gap = () => toWhole(n() * RATIO[k]); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.textContent = String(n()); V.frame(0.25); const w = RATIO[k];
        for (let i = 0; i < n(); i++) { let x = 0, y = (i * w) % 1; while (x < 1 - 1e-9) { const d = Math.min(1 - x, (1 - y) / w); V.path([[x, y], [x + d, y + d * w]], { stroke: paint('blue'), 'stroke-width': 1.6 }); x += d; y = y + d * w > 1 - 1e-9 ? 0 : y + d * w; } }
        const e = (n() * w) % 1; for (const x of [0, 1]) for (const y of [0, 1]) V.dot([x, y], 6, 'yellow'); for (const x of [0, 1]) V.dot([x, near(e, 1, 1e-9) ? 0 : e], 6, 'green');
        const l = lines(fig, 312); l(46, 'start: the corners', bold('yellow')); l(82, `turns of the first angle: ${n()}`, bold('green')); l(106, `of the second one: ${num(n() * w, 3)}`, bold('green')); l(154, 'missing to a whole number'); l(178, near(gap(), 0) ? '0, the path is closed' : num(gap(), 3), bold(near(gap(), 0) ? 'green' : 'pink'));
      }
      const start = (/** @type {string} */ x, /** @type {number} */ v) => () => { k = x; s.value = v; }, now = () => `the second angle misses a whole number by $${tex(gap(), 3)}$ turns.`;
      const goals = fig.goals({
        state: () => [k, +s.value],
        targets: [
          { goal: 'Take the speed $\\frac32$ and close the path.', setup: start('three', 3), check: () => (k !== 'three' ? 'this is another speed.' : near(gap(), 0) || now()), hint: 'Both angles must have made whole turns.', why: 'After two turns of the first angle the second one has made three. Then everything repeats.' },
          { goal: 'Take the speed $\\sqrt2$. Come back to the start up to less than $0.04$ turns.', setup: start('root', 3), check: () => (k !== 'root' ? 'this is another speed.' : gap() < 0.04 || now()), hint: 'Look for a good fraction near $\\sqrt2\\approx1.414$, like $\\frac75$. There are better ones.', why: 'The fraction $\\frac{17}{12}$ is near to $\\sqrt2$. With more turns one can come as near as one wants, and the path comes near to every point of the square.' },
          { goal: 'Take the speed $\\sqrt2$ and close the path.', setup: start('root', 3), impossible: true, check: () => (k !== 'root' ? 'this is another speed.' : near(gap(), 0) || now()), why: 'If $n\\sqrt2=m$ with whole numbers, then $\\sqrt2=\\frac mn$ would be a fraction.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A rotor that gets a kick once in each unit of time.
  kicked: {
    height: 290, last: 238,
    desc: 'A square with the angle q from 0 to 1 and the momentum p from −1/2 to 1/2, both in turns. The points are the states of a rotor after each of 600 kicks.',
    draw(fig) {
      const V = view(fig, 145, 140, 214, [0.5, 0], 0.56), s = fig.control('ki-k', 2), out = fig.control('ki-k-v'); /** @type {Pt} */ let z = [0.5, 0.35]; const K = () => +s.value / 4, change = () => { goals.update(); draw(); }, W = () => kicked(K(), z), wide = () => spread(W().map((w) => w[1])), turn = () => spread(W().map((w) => w[0])); s.addEventListener('input', change);
      function draw() {
        fig.clear(); out.textContent = num(K()); V.frame(0.25); const w = W(); V.region(specks(w.map(([q, p]) => [q - Math.floor(q), p - Math.floor(p + 0.5)]), 0.005), { fill: paint('blue'), stroke: 'none' });
        V.drag('z', 'the starting state', z, { step: 0.05, ok: (/** @type {Pt} */ x) => x[0] > 0.04 && x[0] < 0.96 && Math.abs(x[1]) < 0.46 }, (/** @type {Pt} */ x) => { z = [+x[0].toFixed(2), +x[1].toFixed(2)]; change(); }); V.small([1, 0], 'q', 7, -5); V.small([0, 0.5], 'p', -7, 13);
        const l = lines(fig, 312); l(46, `strength of the kicks ${num(K())}`); l(70, `start ${pair(z)}`, bold('yellow')); l(118, 'the momentum moves', bold('blue')); l(142, `between ${num(Math.min(...w.map((x) => x[1])))} and ${num(Math.max(...w.map((x) => x[1])))}`, bold('blue')); l(190, turn() < 1 ? 'the angle swings to and fro' : 'the angle goes round'); l(226, 'after 600 kicks');
      }
      const start = (/** @type {number} */ v, /** @type {Pt} */ w) => () => { s.value = v; z = w; };
      const goals = fig.goals({
        state: () => [+s.value, z],
        targets: [
          { goal: 'Take the strength $\\frac12$. Find a start from which the angle only swings to and fro, without going round.', setup: start(2, [0.5, 0.35]), check: () => (K() !== 0.5 ? 'the strength is not $\\frac12$.' : turn() < 1e-9 ? 'this state does not move.' : turn() < 1 || 'the angle goes round.'), hint: 'Start with a small momentum near $q=\\frac12$.', why: 'The points lie on a closed curve round the state $(\\frac12,0)$, which does not move. Without kicks there are no such curves.' },
          { goal: 'Find a strength and a start for which the momentum moves over more than one whole turn.', setup: start(2, [0.5, 0.35]), check: () => wide() > 1 || `it moves over $${tex(wide())}$ turns.`, hint: 'Make the kicks stronger, and start where the points fill a region and not a curve.', why: 'The points no longer follow a curve. They fill a region, and nothing stops the momentum any more.' },
          { goal: 'Do the same with the strength $\\frac12$.', setup: start(2, [0.5, 0.35]), impossible: true, check: () => (K() !== 0.5 ? 'the strength is not $\\frac12$.' : wide() > 1 || `the momentum moves over $${tex(wide())}$ turns.`), why: 'Some of the curves that go round from left to right are still there. The motion is continuous and carries each of these curves to itself, so no point can get from one side to the other one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Paths round a centre for three forces.
  kepler: {
    height: 290, last: 214,
    desc: 'A path round a centre, seen from above. The body starts at the point (1, 0) and moves upwards at the start.',
    draw(fig) {
      const V = view(fig, 145, 140, 32, [0, 0], 4), s = fig.control('ke-v', 4), out = fig.control('ke-v-v'); let k = 'newton'; const v = () => +s.value / 4, change = () => { goals.update(); draw(); }, show = fig.choice('ke-k', () => k, (/** @type {string} */ x) => { k = x; change(); }), O = () => path(k, v()), state = () => (k === 'spring' ? 'closed' : O().falls ? 'falls' : O().leaves ? 'leaves' : O().closes ? 'closed' : 'open'); s.addEventListener('input', change);
      const TEXT = /** @type {Record<string, string>} */ ({ closed: 'the path is closed', falls: 'the body falls to the centre', leaves: 'the body never comes back', open: 'the path is not closed' });
      function draw() {
        fig.clear(); show(); out.textContent = num(v()); V.frame(); const { P, c, falls, leaves } = O(); /** @type {(a: number) => Pt} */ let f = (a) => [Math.cos(a), v() * Math.sin(a)]; let end = TAU;
        if (k !== 'spring') {
          // With a momentum too small for the extra force the path is a spiral: 1/r grows without limit.
          const w = v() * v() - 2 * EXTRA, b = Math.sqrt(Math.max(0, -w)) / v(), u = (/** @type {number} */ a) => (!falls ? 1 / P + (1 - 1 / P) * Math.cos(c * a) : near(w, 0) ? 1 + (a * a) / (2 * v() * v()) : 1 / w + (1 - 1 / w) * Math.cosh(b * a));
          f = (a) => [Math.cos(a) / u(a), Math.sin(a) / u(a)]; end = falls ? 14 : leaves ? Math.acos(-1 / (P - 1)) / c - 1e-3 : k === 'newton' ? TAU : 5 * TAU;
        }
        V.path(curve(0, end, f, 900), { stroke: paint('blue'), 'stroke-width': 2 }); if (state() === 'open') for (let i = 0; i * (Math.PI / c) * 2 + Math.PI / c < end; i++) { const z = f(Math.PI / c + (i * TAU) / c); if (V.inside(z)) V.dot(z, 4, 'pink'); }
        V.dot([0, 0], 7, 'yellow'); V.arrow([1, 0], [0, v()], 'green'); V.dot([1, 0], 5, 'green');
        const l = lines(fig, 312); l(46, `speed at the start ${num(v())}`, bold('green')); l(94, TEXT[state()], bold(state() === 'closed' ? 'blue' : 'pink')); if (state() === 'closed' || state() === 'open') { const r = k === 'spring' ? v() : P / (2 - P); l(130, `smallest distance ${num(Math.min(1, r))}`); l(154, `largest distance ${num(Math.max(1, r))}`); } if (state() === 'open') l(202, `pink: ${1 > P ? 'nearest' : 'farthest'} points`, bold('pink'));
      }
      const start = (/** @type {string} */ x, /** @type {number} */ w) => () => { k = x; s.value = w; }, other = 'this is another force.', now = () => TEXT[state()] + '.';
      const goals = fig.goals({
        state: () => [k, +s.value],
        targets: [
          { goal: 'Take the force of gravity, $V=-\\frac1r$. Let the body leave for ever.', setup: start('newton', 4), check: () => (k !== 'newton' ? other : state() === 'leaves' || now()), hint: 'The energy $\\frac{v^2}2-1$ must not be negative.', why: 'For $v\\ge\\sqrt2$ the energy is at least $0$, and the path is one branch of a hyperbola (for $v=\\sqrt2$ a parabola).' },
          { goal: 'Take gravity with the extra term. Find a closed path.', setup: start('extra', 4), check: () => (k !== 'extra' ? other : state() === 'closed' || now()), hint: 'Which path is closed for every attracting force, if the speed is right?', why: 'A circle is always closed. The other paths here that stay near the centre without falling into it are not closed: their farthest points move round.' },
          { goal: 'Take the force of gravity. Find a path that is not closed, but stays near the centre for ever.', setup: start('newton', 4), impossible: true, check: () => (k !== 'newton' ? other : state() === 'open' || now()), why: 'With an energy below $0$ the path is an ellipse with the centre of the force in one focus. A conserved vector points along its long axis, so the axis cannot turn.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
