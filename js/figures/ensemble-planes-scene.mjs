// ABOUTME: The figures of the page on statistical mechanics: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/ensemble-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.
// Temperatures are measured as energies: Boltzmann's constant is 1.

import { bold, curve, lines, mid, near, num, paint, plot, tex, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const LF = [0]; for (let i = 1; i <= 4000; i++) LF.push(LF[i - 1] + Math.log(i));
/** The logarithm of n over k. @param {number} n @param {number} k */
export const logChoose = (n, k) => LF[n] - LF[k] - LF[n - k];
/** The logarithm of the number of ways to put q units into n places. @param {number} n @param {number} q */
export const logWays = (n, q) => logChoose(n + q - 1, q);
/** The logarithm of the number of ways for two bodies with 8s and 12s places and 20s units together, if the first one has q units. @param {number} s @param {number} q */
export const both = (s, q) => logWays(8 * s, q) + logWays(12 * s, 20 * s - q);
/** The chance of the upper level with the energy 1 and g states, against one state with the energy 0. @param {number} g @param {number} T */
export const upper = (g, T) => { const w = g * Math.exp(-1 / T); return w / (1 + w); };
export const entropy = (/** @type {number[]} */ p) => -p.reduce((s, x) => s + (x > 1e-12 ? x * Math.log(x) : 0), 0);
/** The mean number of particles in one state for x = (ε − μ)/T. @param {string} k @param {number} x */
export const filled = (k, x) => 1 / (Math.exp(x) + (k === 'fermi' ? 1 : k === 'bose' ? -1 : 0));
/** The chances for 0, 1 and 2 particles in one state. @param {string} k @param {number} x */
export function counts(k, x) { const y = Math.exp(-x); return k === 'fermi' ? [1 / (1 + y), y / (1 + y), 0] : k === 'bose' ? [1 - y, (1 - y) * y, (1 - y) * y * y] : [Math.exp(-y), Math.exp(-y) * y, (Math.exp(-y) * y * y) / 2]; }

/** All solutions of m = tanh((m + h)/T), in order. @param {number} T @param {number} h */
export function means(T, h) {
  const f = (/** @type {number} */ m) => Math.tanh((m + h) / T) - m, out = [], N = 4001;
  for (let i = 0; i < N; i++) { let a = -1.0003 + (2.0006 * i) / N, b = a + 2.0006 / N; if (f(a) * f(b) > 0) continue; for (let j = 0; j < 50; j++) { const c = (a + b) / 2; if (f(a) * f(c) <= 0) b = c; else a = c; } out.push(Math.abs(a) < 1e-6 ? 0 : a); }
  return out;
}

export const SIDE = 24;
/** The Ising model on a square with 24 × 24 places, opposite sides glued: 300 rounds of new choices at the temperature T, always with the same random numbers. @param {number} T @param {boolean} mixed @param {number} [rounds] @param {number} [seed] */
export function magnet(T, mixed, rounds = 300, seed = 11) {
  let r = seed; const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647), n = SIDE, s = Array.from({ length: n * n }, () => (mixed && rnd() < 0.5 ? -1 : 1));
  for (let k = 0; k < rounds; k++) for (let i = 0; i < n * n; i++) { const x = i % n, y = (i - x) / n, a = s[y * n + ((x + 1) % n)] + s[y * n + ((x + n - 1) % n)] + s[((y + 1) % n) * n + x] + s[((y + n - 1) % n) * n + x]; s[i] = rnd() < 1 / (1 + Math.exp((-2 * a) / T)) ? 1 : -1; }
  return s;
}
/** The mean magnetisation of the infinite square lattice below the critical temperature (Onsager, Yang). @param {number} T */
export const onsager = (T) => { const s = Math.sinh(2 / T); return s > 1 ? (1 - s ** -4) ** 0.125 : 0; };

/** The coupling between every second spin: exact on a line, nearly on a square lattice. @param {number} d @param {number} K */
export const coarser = (d, K) => Math.log(Math.cosh(2 * d * K)) / 2;

/** The chances of the mean of n spins, each coupled to all others, divided by the largest chance: pairs of the mean and its size. @param {number} n @param {number} T @param {number} h @returns {Pt[]} */
export function crowd(n, T, h) { const w = Array.from({ length: n + 1 }, (_, k) => { const m = (2 * k) / n - 1; return logChoose(n, k) + (n * (m * m / 2 + h * m)) / T; }), top = Math.max(...w); return w.map((x, k) => [(2 * k) / n - 1, Math.exp(x - top)]); }

// ---- figures ----

const area = (/** @type {any} */ C, /** @type {Pt[]} */ zs, /** @type {any} */ style) => C.line(zs, { close: 1, ...style });
const memo = (/** @type {Map<string, any>} */ M, /** @type {string} */ k, /** @type {() => any} */ f) => { if (!M.has(k)) M.set(k, f()); return M.get(k); };

export const FIGURES = {
  // Two bodies share units of energy.
  share: {
    height: 324,
    desc: 'A hill over the share of the energy that the first body has. The height says how many ways there are for this share. A dot marks the chosen share.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 1], [-0.32, 1.35]), q = fig.control('sh-q', 14), qo = fig.control('sh-q-v'); let s = 1; const x = () => +q.value / 20, u = () => Math.round(20 * s * x()), top = () => both(s, 8 * s), rel = (/** @type {number} */ k) => Math.exp(both(s, k) - top()), change = () => { goals.update(); draw(); }, show = fig.choice('sh-s', () => String(s), (/** @type {string} */ v) => { s = +v; change(); }); q.addEventListener('input', change);
      const gain = () => logWays(8 * s, u() + 1) - logWays(8 * s, u()), loss = () => logWays(12 * s, 20 * s - u()) - logWays(12 * s, 20 * s - u() - 1);
      function draw() {
        fig.clear(); show(); qo.textContent = `${num(100 * x())} percent`; C.frame([0.2, 0.4, 0.6, 0.8, 1], [0, 0.5, 1]); const n = 20 * s, zs = /** @type {Pt[]} */ (Array.from({ length: n + 1 }, (_, k) => [k / n, rel(k)]));
        area(C, [[0, 0], ...zs, [1, 0]], { fill: wash('green', 22), stroke: 'none' }); C.line(zs, { stroke: paint('green'), 'stroke-width': 2.5 }); C.dot([x(), rel(u())], 7, paint('yellow')); C.names('share of A', 'ways', [0.5, 1]);
        const r = rel(u()); fig.write(290, 258, `A: ${u()} units in ${8 * s} places, B: ${n - u()} in ${12 * s}`, mid('yellow')); fig.write(290, 282, r > 5e-4 ? `ways: ${num(r, 3)} of the largest number` : `ways: 10^{${num(Math.floor(Math.log10(Math.E) * (both(s, u()) - top())))}} of the largest number`, mid('green')); fig.write(290, 306, u() === n ? 'B has no unit left' : `one unit from B to A: A +${num(gain(), 3)}, B −${num(loss(), 3)}`, mid('ink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { s = a; q.value = b; };
      const goals = fig.goals({
        state: () => [s, u()],
        targets: [
          { goal: 'Find the share with the largest number of ways.', setup: start(1, 14), check: () => x() === 0.4 || `there are only $${tex(rel(u()), 3)}$ times as many ways as for the best share.`, hint: 'A has $8$ of the $20$ places.', why: 'At $40$ percent both bodies have the same energy per place. Here a unit that goes over brings A about as much as it costs B.' },
          { goal: 'Take the share $50$ percent. Choose the size so that it has less than one millionth of the ways of the best share.', setup: start(1, 10), check: () => (x() !== 0.5 ? 'this is another share.' : rel(u()) < 1e-6 || `it has $${tex(rel(u()), 3)}$ times as many ways.`), hint: 'What does the hill do if there are more places?', why: 'With $2000$ places the hill is so narrow that $50$ percent practically never happens. A cup of water has about $10^{25}$ places. This is why the energy of a body seems to be a fixed number.' },
          { goal: 'Find a share for which a unit from B to A gives more ways, and a unit from A to B also gives more ways.', setup: start(1, 4), impossible: true, check: () => { const k = u(), n = 20 * s, a = k < n && both(s, k + 1) > both(s, k) + 1e-12, b = k > 0 && both(s, k - 1) > both(s, k) + 1e-12; return (a && b) || (a ? 'only a unit from B to A gives more ways.' : b ? 'only a unit from A to B gives more ways.' : 'both give fewer ways.'); }, why: 'The more units a body has, the less one more unit brings. So the logarithm of the number of ways has only one top, and the hill has no valley.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One state below and g states above.
  levels: {
    height: 290, last: 238,
    desc: 'The chances of two levels over the temperature. The chance of the lower level falls and the chance of the upper level grows. A dashed curve is the chance of one single upper state.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 240, [0, 3], [-0.12, 1.15]), q = fig.control('lv-t', 5), qo = fig.control('lv-t-v'); let g = 1; const T = () => +q.value / 10, p = () => upper(g, T()), change = () => { goals.update(); draw(); }, show = fig.choice('lv-g', () => String(g), (/** @type {string} */ v) => { g = +v; change(); }); q.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); qo.textContent = num(T()); C.frame([1, 2, 3], [0, 0.5, 1]); const f = (/** @type {number} */ t) => (t < 0.02 ? 0 : upper(g, t));
        C.graph((t) => 1 - f(t), { stroke: paint('blue'), 'stroke-width': 2.5 }); C.graph(f, { stroke: paint('yellow'), 'stroke-width': 2.5 }); if (g > 1) C.graph((t) => f(t) / g, { stroke: paint('orange'), 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        C.dot([T(), 1 - p()], 6, paint('blue')); C.dot([T(), p()], 6, paint('yellow')); C.names('T', 'chance', [0.5, 1]);
        const l = lines(fig, 312); l(46, `temperature T = ${num(T())}`); l(94, 'lower level: 1 state', bold('blue')); l(118, `chance ${num(1 - p(), 3)}`, bold('blue')); l(166, `upper level: ${g} ${g === 1 ? 'state' : 'states'}`, bold('yellow')); l(190, `chance ${num(p(), 3)}`, bold('yellow')); l(214, `each upper state: ${num(p() / g, 3)}`, bold('orange')); l(238, `mean energy ${num(p(), 3)}`);
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { g = a; q.value = b; };
      const goals = fig.goals({
        state: () => [g, T()],
        targets: [
          { goal: 'Take $4$ upper states. Find a temperature at which both levels have nearly the same chance, up to $0.03$.', setup: start(1, 5), check: () => (g !== 4 ? 'there is another number of upper states.' : Math.abs(p() - 0.5) < 0.015 || `the chances are $${tex(1 - p(), 3)}$ and $${tex(p(), 3)}$.`), hint: 'Where do the yellow and the blue curve cross?', why: 'Each upper state has $e^{-1/T}$ times the chance of the lower state. The levels are equal for $4e^{-1/T}=1$, so $T=\\frac1{\\ln4}\\approx0.72$. There are more states above, and this makes up for the higher energy.' },
          { goal: 'Take $1$ upper state. Heat until its chance is above $0.4$.', setup: start(1, 5), check: () => (g !== 1 ? 'there is another number of upper states.' : p() > 0.4 || `its chance is $${tex(p(), 3)}$.`), hint: 'This needs a temperature above the difference of the energies.', why: 'We need $e^{-1/T}\\gt\\frac23$, so $T\\gt2.47$. For very high temperatures both states have the chance $\\frac12$, and the energy no longer matters.' },
          { goal: 'Find a case in which one single upper state has a larger chance than the lower state.', setup: start(4, 20), impossible: true, check: () => p() / g > 1 - p() || `one upper state has $${tex(p() / g, 3)}$ and the lower state $${tex(1 - p(), 3)}$.`, why: 'The quotient of the two chances is $e^{-1/T}$. This is below $1$ for every temperature $T\\gt0$. Only the number of the upper states can make the upper <em>level</em> more likely.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // All distributions on three states.
  mix: {
    height: 290, last: 238,
    desc: 'A triangle of all distributions on three states. A yellow point is one distribution. A dashed line through it shows the distributions with the same mean energy, and a green curve shows the distributions of Boltzmann.',
    draw(fig) {
      const V = view(fig, 145, 140, 178, [10 / 21, 10 / 21], 0.675), q = 1 / 21; /** @type {Pt} */ let z = [12 / 21, 0]; const P = () => [1 - z[0] - z[1], z[0], z[1]], U = () => z[0] + 2 * z[1], S = () => entropy(P()), G = (/** @type {number} */ x) => /** @type {Pt} */ ([x / (1 + x + x * x), (x * x) / (1 + x + x * x)]), k = (/** @type {number} */ x) => Math.round(21 * x), change = () => { goals.update(); draw(); };
      const on = () => { const p = P(); return near(p[1] * p[1], p[0] * p[2]) && Math.min(...p) > 1e-9; }, best = () => { let a = -30, b = 30; for (let i = 0; i < 60; i++) { const c = (a + b) / 2, g = G(Math.exp(c)); if (g[0] + 2 * g[1] < U()) a = c; else b = c; } const g = G(Math.exp(a)); return entropy([1 - g[0] - g[1], g[0], g[1]]); };
      function draw() {
        fig.clear(); V.frame(2); V.region([[0, 0], [1, 0], [0, 1]], { fill: wash('blue', 12), stroke: paint('mute'), 'stroke-width': 1.5 }); const u = U(), a = /** @type {Pt} */ (u <= 1 ? [u, 0] : [2 - u, u - 1]);
        V.path([[0, u / 2], a], { stroke: paint('pink'), 'stroke-width': 2, 'stroke-dasharray': '6 5' }); V.path([[0, 0], ...curve(-7, 7, (c) => G(Math.exp(c)), 120), [0, 1]], { stroke: paint('green'), 'stroke-width': 2.5 });
        V.drag('p', 'the distribution', z, { step: q, ok: (/** @type {Pt} */ [x, y]) => x > -1e-9 && y > -1e-9 && x + y < 1 + 1e-9, say: (/** @type {Pt} */ w) => `chances ${k(1 - w[0] - w[1])}, ${k(w[0])} and ${k(w[1])} of 21` }, (/** @type {Pt} */ w) => { z = /** @type {Pt} */ ([k(w[0]) / 21, k(w[1]) / 21]); change(); }); V.small([1.151, 0], 'p₁', -10, 21); V.small([0, 1.151], 'p₂', 22, 14);
        const l = lines(fig, 312), p = P(); l(46, 'chances, in parts of 21'); l(70, `energy 0: ${k(p[0])}`, bold('yellow')); l(94, `energy 1: ${k(p[1])}`, bold('yellow')); l(118, `energy 2: ${k(p[2])}`, bold('yellow')); l(166, `mean energy: ${k(u)}/21`, bold('pink')); l(190, `entropy: ${num(S(), 4)}`, bold('green')); l(214, 'largest for this mean energy:'); l(238, num(best(), 4));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { z = [a / 21, b / 21]; }, at = (/** @type {number} */ a, /** @type {number} */ b) => k(z[0]) === a && k(z[1]) === b, other = () => `the mean energy is $\\frac{${k(U())}}{21}$.`;
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Keep the mean energy $\\frac{12}{21}$. Make the entropy as large as possible.', setup: start(12, 0), check: () => (k(U()) !== 12 ? other() : at(6, 3) || `the entropy is $${tex(S(), 4)}$, and it can be larger.`), hint: 'Move along the dashed line: one step up and two steps to the left.', why: 'The chances are $\\frac{12}{21},\\frac6{21},\\frac3{21}$. Each one is half of the one before. This is the distribution of Boltzmann with $e^{-1/T}=\\frac12$.' },
          { goal: 'Find a point on the green curve for which the energy $2$ has the largest chance.', setup: start(7, 7), check: () => (!on() ? 'the point is not on the green curve.' : (P()[2] > P()[0] + 1e-9 && P()[2] > P()[1] + 1e-9) || 'the energy $2$ has not the largest chance.'), hint: 'Look at the upper part of the curve. The points on it have constant quotients of the chances.', why: 'For example $\\frac3{21},\\frac6{21},\\frac{12}{21}$. Here $e^{-1/T}=2$, so $T$ is negative. Such states exist only if the energy has an upper bound. They are hotter than all states with positive $T$.' },
          { goal: 'Find another distribution with the mean energy $\\frac{12}{21}$ that has at least the entropy of $\\frac{12}{21},\\frac6{21},\\frac3{21}$.', setup: start(6, 3), impossible: true, check: () => (k(U()) !== 12 ? other() : at(6, 3) ? 'this is the same distribution.' : S() >= entropy([12 / 21, 6 / 21, 3 / 21]) - 1e-9 || `the entropy is only $${tex(S(), 4)}$.`), why: 'The theorem below says that the largest entropy belongs to exactly one distribution. On the dashed line the entropy is a curve with one top.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The mean number of particles in one state.
  fill: {
    height: 290, last: 238,
    desc: 'Three curves for the mean number of particles in one state. All fall to the right. The curve of the fermions stays below 1, and the curve of the bosons grows without end near 0.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 240, [-3, 4], [-0.45, 4]), q = fig.control('fi-x', 4), qo = fig.control('fi-x-v'); let k = 'fermi'; const x = () => +q.value / 4, ok = () => k !== 'bose' || x() > 0, n = () => filled(k, x()), change = () => { goals.update(); draw(); }, show = fig.choice('fi-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); q.addEventListener('input', change); const hue = /** @type {Record<string, string>} */ ({ fermi: 'blue', bose: 'yellow', few: 'mute' });
      function draw() {
        fig.clear(); show(); qo.textContent = num(x()); C.frame([-2, -1, 0, 1, 2, 3, 4], [0, 1, 2, 3]); for (const [j, a] of /** @type {[string, number][]} */ ([['few', -3], ['fermi', -3], ['bose', 0.05]])) C.path(curve(a, 4, (y) => [y, filled(j, y)], 200), { stroke: paint(hue[j]), 'stroke-width': j === k ? 3.5 : 1.8 });
        if (ok() && n() <= 4) C.dot([x(), n()], 6, paint('green')); C.names('x', 'mean', [1, 2, 3]);
        const l = lines(fig, 312), p = ok() ? counts(k, x()) : [], name = /** @type {Record<string, string>} */ ({ fermi: 'fermions', bose: 'bosons', few: 'classical particles' })[k]; l(46, name, bold(k === 'few' ? 'ink' : hue[k])); l(70, `x = (ε − μ)/T = ${num(x())}`);
        if (ok()) { l(118, `chance for 0 particles: ${num(p[0], 3)}`); l(142, `for 1 particle: ${num(p[1], 3)}`); l(166, `for 2 particles: ${num(p[2], 3)}`); l(214, `mean number: ${num(n(), 3)}`, bold('green')); if (n() > 4) l(238, 'this is above the picture'); } else { l(118, 'not possible: the weights'); l(142, 'do not get smaller, so their'); l(166, 'sum is infinite', bold('pink')); }
      }
      const start = (/** @type {string} */ a, /** @type {number} */ b) => () => { k = a; q.value = b; }, no = 'this $x$ is not possible for bosons.';
      const goals = fig.goals({
        state: () => [k, x()],
        targets: [
          { goal: 'Take fermions. Make the mean number exactly $\\frac12$.', setup: start('fermi', 4), check: () => (k !== 'fermi' ? 'these are not fermions.' : near(n(), 0.5) || `the mean is $${tex(n(), 3)}$.`), hint: 'Both chances, for $0$ and for $1$ particle, must be $\\frac12$.', why: 'This happens for $\\varepsilon=\\mu$, at every temperature. States below $\\mu$ are mostly full, and states above $\\mu$ are mostly empty.' },
          { goal: 'Take bosons. Make the mean number larger than $3$.', setup: start('bose', 8), check: () => (k !== 'bose' ? 'these are not bosons.' : !ok() ? no : n() > 3 || `the mean is $${tex(n(), 3)}$.`), hint: 'Move the energy of the state close to $\\mu$, but stay above it.', why: 'For $x=\\frac14$ the mean is $3.52$. When $\\varepsilon$ goes down to $\\mu$, the number grows without end. This is the beginning of a condensate.' },
          { goal: 'Find an $x$ for which the mean number of bosons is smaller than that of fermions.', setup: start('bose', 6), impossible: true, check: () => (x() <= 0 ? no : filled('bose', x()) < filled('fermi', x()) || `bosons have $${tex(filled('bose', x()), 3)}$ and fermions $${tex(filled('fermi', x()), 3)}$.`), why: 'The two numbers are $\\frac1{e^x-1}$ and $\\frac1{e^x+1}$. The first denominator is smaller. For large $x$ both are close to $e^{-x}$, the number for classical particles.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Ising model on a small square.
  magnet: {
    height: 290, last: 238,
    desc: 'A square with 24 by 24 small arrows after 300 rounds. Cells whose arrow points down are yellow, and the others are dark. At low temperature almost all are the same. At high temperature they are mixed.',
    draw(fig) {
      const V = view(fig, 145, 140, 10, [12, 12], 12), q = fig.control('mg-t', 6), qo = fig.control('mg-t-v'); let k = 'up'; const M = new Map(), T = () => 1 + +q.value / 4, s = () => /** @type {number[]} */ (memo(M, `${k} ${q.value}`, () => magnet(T(), k === 'mixed'))), m = () => s().reduce((a, b) => a + b, 0) / (SIDE * SIDE), four = () => 1 / (1 + Math.exp(8 / T())), change = () => { goals.update(); draw(); }, show = fig.choice('mg-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); q.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); qo.textContent = num(T()); V.frame(50); const c = s(); /** @type {Pt[]} */ const zs = [];
        for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) { if (c[y * SIDE + x] > 0) continue; let e = x; while (e + 1 < SIDE && c[y * SIDE + e + 1] < 0) e++; zs.push([0, y], [x, y], [e + 1, y], [e + 1, y + 1], [x, y + 1], [x, y], [0, y]); x = e; }
        if (zs.length) V.region(zs, { fill: paint('yellow'), stroke: 'none' });
        const l = lines(fig, 312); l(46, `temperature T = ${num(T())}`); l(70, 'yellow: the arrow points down', bold('yellow')); l(94, 'mean of all arrows, m:', bold('green')); l(118, num(m(), 3), bold('green')); l(142, `in an infinite square: ${T() < 2.27 ? '±' : ''}${num(onsager(T()), 3)}`); l(190, 'all 4 neighbours point up:'); l(214, `the arrow points down with`); l(238, `the chance ${num(four(), four() < 0.001 ? 5 : 3)}`);
      }
      const start = (/** @type {string} */ a, /** @type {number} */ b) => () => { k = a; q.value = b; }, now = () => `the mean is $${tex(m(), 3)}$.`;
      const goals = fig.goals({
        state: () => [k, T()],
        targets: [
          { goal: 'Start with all arrows up. Find the highest temperature here at which the mean is still above $0.8$.', setup: start('up', 9), check: () => (k !== 'up' ? 'this is the mixed start.' : T() === 2.25 || (m() > 0.8 ? 'it is still above $0.8$ at a higher temperature.' : now())), hint: 'The change is sudden. Go down step by step.', why: 'At $T=2.25$ most arrows still agree, and at $T=2.5$ the order is gone. In an infinite square the border is at $T_c=\\frac2{\\ln(1+\\sqrt2)}\\approx2.27$.' },
          { goal: 'Start with mixed arrows. Find a temperature at which almost all arrows agree at the end, with the mean above $0.95$ or below $-0.95$.', setup: start('mixed', 10), check: () => (k !== 'mixed' ? 'this is the other start.' : Math.abs(m()) > 0.95 || now()), hint: 'Cool the square. If two regions remain, try a temperature nearby.', why: 'No arrow knows what the others far away do. Still they agree at the end. Whether up or down wins is decided by chance.' },
          { goal: 'Find a temperature at which an arrow with four neighbours up points down with a chance above $\\frac12$.', setup: start('up', 12), impossible: true, check: () => four() > 0.5 || `the chance is $${tex(four(), 3)}$.`, why: 'To agree with the neighbours always costs less energy. So the chance is below $\\frac12$, and it comes near $\\frac12$ only for very high temperatures.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Every spin feels the mean of all others.
  mean: {
    height: 290, last: 238,
    desc: 'A straight line and an S-shaped curve. They cross in one point or in three points. The crossings are the possible values of the mean.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 240, [-1.15, 1.15], [-1.15, 1.15], 26, 4), t = fig.control('mf-t', 12), q = fig.control('mf-h', 0), to = fig.control('mf-t-v'), qo = fig.control('mf-h-v'), T = () => +t.value / 10, h = () => +q.value / 10, all = () => means(T(), h()), change = () => { goals.update(); draw(); }; for (const i of [t, q]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); to.textContent = num(T()); qo.textContent = num(h()); C.frame([-1, 0, 1], [-1, 0, 1]); C.graph((m) => m, { stroke: paint('mute'), 'stroke-width': 2 }); C.graph((m) => Math.tanh((m + h()) / T()), { stroke: paint('blue'), 'stroke-width': 3 }, 300);
        const a = all(), ok = (/** @type {number} */ i) => a.length === 1 || i !== 1; a.forEach((m, i) => C.dot([m, m], 6, paint(ok(i) ? 'green' : 'pink'))); C.names('m', '', [-1, 1]);
        const l = lines(fig, 312); l(46, `T = ${num(T())}, field h = ${num(h())}`); l(94, 'curve: tanh((m + h)/T)', bold('blue')); l(118, 'line: m'); l(166, `${a.length === 1 ? 'one solution' : 'three solutions'}`, bold('green')); a.forEach((m, i) => l(190 + 24 * i, `m = ${num(m, 3)}${ok(i) ? '' : ', not stable'}`, bold(ok(i) ? 'green' : 'pink')));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { t.value = a; q.value = b; }, now = () => (all().length === 1 ? 'there is one solution.' : 'there are three solutions.');
      const goals = fig.goals({
        state: () => [T(), h()],
        targets: [
          { goal: 'Without a field, $h=0$, find a temperature with three solutions.', setup: start(14, 0), check: () => (h() !== 0 ? 'there is a field.' : all().length === 3 || now()), hint: 'The slope of the curve at $0$ is $\\frac1T$. When does it cross the line again?', why: 'For $T\\lt1$ the curve is steeper than the line at $0$. So there are two more solutions, $m$ and $-m$. The arrows agree although no field tells them to.' },
          { goal: 'Take $T=0.5$. Find a field so strong that only one solution is left.', setup: start(5, 0), check: () => (T() !== 0.5 ? 'this is another temperature.' : all().length === 1 || now()), hint: 'The field moves the curve to the side.', why: 'At $|h|\\approx0.27$ two of the solutions meet and vanish. A magnet that points against the field keeps its direction up to this field, and then it turns over suddenly.' },
          { goal: 'Take a temperature of $1$ or more and find a field with three solutions.', setup: start(10, 2), impossible: true, check: () => (T() < 1 ? 'the temperature is below $1$.' : all().length === 3 || now()), why: 'The slope of the curve is at most $\\frac1T\\le1$, and it has this value at one point only. So the difference between the line and the curve grows from left to right, and it is $0$ only once.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Leave out every second spin, again and again.
  flow: {
    height: 290, last: 238,
    desc: 'A curve that gives the new coupling for each old coupling, and the diagonal. A staircase between them shows what happens when the step is repeated.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 240, [0, 1.2], [-0.12, 1.2], 30, 20), s = fig.control('fl-k', 6), q = fig.control('fl-n', 1), so = fig.control('fl-k-v'), qo = fig.control('fl-n-v'); let d = 1; const K = () => +s.value / 10, n = () => +q.value, run = () => { const out = [K()]; for (let i = 0; i < n(); i++) out.push(coarser(d, out[i])); return out; }, change = () => { goals.update(); draw(); }, show = fig.choice('fl-d', () => String(d), (/** @type {string} */ v) => { d = +v; change(); }); for (const i of [s, q]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); so.textContent = num(K()); qo.textContent = num(n()); C.frame([0.2, 0.4, 0.6, 0.8, 1, 1.2], [0, 0.5, 1]); C.graph((x) => x, { stroke: paint('mute'), 'stroke-width': 2 }); C.graph((x) => coarser(d, x), { stroke: paint('blue'), 'stroke-width': 3 });
        const a = run(); /** @type {Pt[]} */ const zs = [[K(), 0]]; for (let i = 1; i < a.length; i++) zs.push([a[i - 1], a[i]], [a[i], a[i]]); C.path(zs.map(([x, y]) => [Math.min(x, 9), Math.min(y, 9)]), { stroke: paint('yellow'), 'stroke-width': 2.5 }); C.dot([K(), 0], 6, paint('yellow')); const e = a[a.length - 1]; if (n() && e <= 1.15) C.dot([e, e], 6, paint('green')); C.names('', "K'", [0.5, 1]); C.small([1.1, -0.12], 'K', 0, -5);
        const l = lines(fig, 312); l(46, d === 1 ? 'arrows on a line' : 'arrows on a square lattice', bold('blue')); l(70, `K' = ½ ln cosh ${2 * d}K`, bold('blue')); l(118, `start: K = ${num(K())}`, bold('yellow')); l(142, `after ${n()} ${n() === 1 ? 'step' : 'steps'}: K = ${e > 1000 ? 'more than 1000' : num(e, 4)}`, bold('green')); l(190, `each arrow left stands for`); l(214, `${num((2 ** d) ** n())} old arrows`);
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => { d = a; s.value = b; q.value = c; }, last = () => /** @type {number} */ (run().at(-1));
      const goals = fig.goals({
        state: () => [d, K(), n()],
        targets: [
          { goal: 'On the square lattice, start below $K=0.5$ and let the coupling grow above $1$.', setup: start(2, 2, 1), check: () => (d !== 2 ? 'these are arrows on a line.' : K() >= 0.5 ? 'the start is not below $0.5$.' : last() > 1 || `at the end $K=${tex(last(), 4)}$.`), hint: 'Where does the curve lie above the diagonal? Then take many steps.', why: 'The curve crosses the diagonal at $K^*\\approx0.305$. From $0.4$ the coupling grows: seen from far away, the arrows agree more and more. From $0.3$ it goes to $0$.' },
          { goal: 'On the line, start with $K=1$ and bring the coupling below $0.1$.', setup: start(1, 10, 1), check: () => (d !== 1 ? 'this is the square lattice.' : K() !== 1 ? 'this is another start.' : last() < 0.1 || `at the end $K=${tex(last(), 4)}$.`), hint: 'Be patient. Three steps are not quite enough.', why: 'After $4$ steps the coupling is about $0.013$. One arrow then stands for $16$ old ones. Seen from far away, the arrows on a line do not know each other.' },
          { goal: 'On the line, find a start above $0$ from which the coupling grows.', setup: start(1, 12, 1), impossible: true, check: () => (d !== 1 ? 'this is the square lattice.' : K() === 0 ? 'the start is $0$.' : n() === 0 ? 'there was no step.' : last() > K() || `it falls from $${tex(K())}$ to $${tex(last(), 4)}$.`), why: 'We have $\\cosh2K\\lt e^{2K}$, so $K\'=\\frac12\\ln\\cosh2K\\lt K$. The curve is always below the diagonal. On a line there is no magnet at any temperature above $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The distribution of the mean of n spins.
  wells: {
    height: 324,
    desc: 'The chances of all values of the mean of many arrows, drawn as a curve. It has one hill or two hills. With more arrows the hills are narrower.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-1, 1], [-0.32, 1.35]), t = fig.control('we-t', 15), to = fig.control('we-t-v'); let n = 100, h = 0; const T = () => +t.value / 10, change = () => { goals.update(); draw(); }, shows = [fig.choice('we-n', () => String(n), (/** @type {string} */ v) => { n = +v; change(); }), fig.choice('we-h', () => String(h), (/** @type {string} */ v) => { h = +v; change(); })]; t.addEventListener('input', change);
      const zs = () => crowd(n, T(), h), tops = (z = zs()) => z.filter(([, y], i) => y > 1e-6 && (i === 0 || y > z[i - 1][1] + 1e-12) && (i === n || y >= z[i + 1][1] - 1e-12)).map((x) => x[0]), top = (z = zs()) => z.reduce((a, b) => (b[1] > a[1] + 1e-9 ? b : a))[0], far = (z = zs()) => { let a = 0, b = 0; for (const [m, y] of z) { b += y; if (Math.abs(m) >= 0.5 - 1e-9) a += y; } return a / b; };
      function draw() {
        fig.clear(); for (const f of shows) f(); to.textContent = num(T()); C.frame([-0.5, 0, 0.5, 1], [0, 0.5, 1]); const z = zs(), a = tops(z), f = far(z);
        area(C, [[-1, 0], ...z, [1, 0]], { fill: wash('green', 22), stroke: 'none' }); C.line(z, { stroke: paint('green'), 'stroke-width': 2.5 }); C.names('mean m', 'chance', [0.5, 1]);
        fig.write(290, 258, a.length === 1 ? `one hill, at ${num(a[0], 2)}` : `two hills, at ${a.map((x) => num(x, 2)).join(' and ')}`, mid('green')); fig.write(290, 282, `${n} arrows, T = ${num(T())}, field ${num(h)}`, mid('ink')); fig.write(290, 306, f > 5e-4 ? `chance that |m| is 0.5 or more: ${num(f, 3)}` : f > 0 ? `chance that |m| is 0.5 or more: 10^{${num(Math.floor(Math.log10(f)))}}` : 'chance that |m| is 0.5 or more: 0', mid('yellow'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => { n = a; t.value = b; h = c; };
      const goals = fig.goals({
        state: () => [n, T(), h],
        targets: [
          { goal: 'Take $T=1.5$ and no field. Make the chance that $|m|$ is $0.5$ or more smaller than one millionth.', setup: start(20, 15, 0), check: () => (T() !== 1.5 || h !== 0 ? 'this is another temperature or another field.' : far() < 1e-6 || `the chance is $${tex(far(), 4)}$.`), hint: 'What happens to the hill if there are more arrows?', why: 'From $100$ to $500$ arrows the logarithm of the chance gets more than four times as large. For more and more arrows it is nearly proportional to their number. This is what a large deviation principle says.' },
          { goal: 'Without a field, make two equally high hills.', setup: start(100, 15, 0), check: () => (h !== 0 ? 'there is a field.' : tops().length === 2 || 'there is only one hill.'), hint: 'Below which temperature had the curve of section 5 three crossings?', why: 'With finitely many arrows this happens already at $T=1$. Below $T=1$ the two hills lie near the two stable solutions of section 5, and the valley between them near $0$ is the solution that is not stable.' },
          { goal: 'Take a positive field. Find a temperature for which the highest hill is on the negative side.', setup: start(100, 8, 0.05), impossible: true, check: () => (h <= 0 ? 'there is no field.' : top() < 0 || `the highest point is at $${tex(top())}$.`), why: 'The chances of $m$ and $-m$ have the quotient $e^{2nhm/T}$. For $h\\gt0$ and $m\\gt0$ this is above $1$. A small hill on the negative side is possible, but it is always the lower one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
