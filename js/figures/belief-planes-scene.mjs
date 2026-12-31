// ABOUTME: The figures of the page on POMDPs: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/belief-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { mid, near, num, paint, plot, tex, THICK } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */
/** A line over the beliefs from 0 to 1: its values at 0 and at 1. @typedef {[number, number]} Line */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The mean numbers of steps to the treasure from the cells 1, 2 and 4, if one goes to the right with the chance p in each step. @param {number} p @returns {number[]} */
export function blind(p) { return [p ? 1 / p + 1 / (p * p) : Infinity, p ? 1 / (p * p) : Infinity, p < 1 ? 1 / (1 - p) : Infinity]; }
/** The same, if one goes n times to the right and then always to the left. @param {number} n @returns {number[]} */
export function counting(n) { return [n >= 2 ? 2 : Infinity, n >= 1 ? 1 : Infinity, n + 1]; }
/** The chance that the tiger is on the left, if there were d more growls on the left than on the right, each right with the chance q. @param {number} d @param {number} q */
export function belief(d, q) { return q === 1 ? (d > 0 ? 1 : d < 0 ? 0 : 0.5) : 1 / (1 + ((1 - q) / q) ** d); }
/** Listen until one side has k more growls, and then open the other door: the chance of being right and the mean number of times one listens. @param {number} k @returns {[number, number]} */
export function patience(k) { const P = belief(k, 0.85); return [P, (k * (2 * P - 1)) / 0.7]; }
/** The value of such a plan if one listening costs c. @param {number} k @param {number} c */
export function gain(k, c) { const [P, n] = patience(k); return 10 * P - 100 * (1 - P) - c * n; }
/** The lines that are the highest somewhere, from left to right. @param {Line[]} L @returns {Line[]} */
export function envelope(L) { const out = []; let cur = L.reduce((p, q) => (q[0] > p[0] + 1e-9 || (Math.abs(q[0] - p[0]) <= 1e-9 && q[1] > p[1]) ? q : p)); for (;;) { out.push(cur); let nb = 2, n = cur; for (const q of L) { const s = q[1] - q[0] - (cur[1] - cur[0]); if (s <= 1e-9) continue; const x = (cur[0] - q[0]) / s; if (x < nb - 1e-9 || (Math.abs(x - nb) <= 1e-9 && q[1] - q[0] > n[1] - n[0])) { nb = x; n = q; } } if (nb >= 1 - 1e-9) return out; cur = n; } }
/** All plans with one more step in front: open the left door, open the right door, or listen and go on by what one hears. After opening a door the tiger is put behind a random one. @param {Line[]} G @param {number} g the discount @returns {Line[]} */
export function longer(G, g) { const m = g * Math.max(...G.map((a) => (a[0] + a[1]) / 2)), R = /** @type {Line[]} */ ([[10 + m, -100 + m], [-100 + m, 10 + m]]); for (const x of G) for (const y of G) R.push([-1 + g * (0.15 * x[0] + 0.85 * y[0]), -1 + g * (0.85 * x[1] + 0.15 * y[1])]); return R; }
/** The value of the best line. @param {Line[]} G @param {number} b */
export function top(G, b) { return Math.max(...G.map((a) => a[0] * (1 - b) + a[1] * b)); }
/** The lines for T steps, without a discount. @param {number} T @returns {Line[]} */
export function exact(T) { let G = /** @type {Line[]} */ ([[0, 0]]); for (let t = 0; t < T; t++) G = envelope(longer(G, 1)); return G; }
/** The same, but one keeps only the best line at each of m equally spaced beliefs. The start is to listen for ever. @param {number} m @returns {Line[]} */
export function sampled(m) { const B = m === 1 ? [0.5] : Array.from({ length: m }, (_, i) => i / (m - 1)); let G = /** @type {Line[]} */ ([[-20, -20]]); for (let t = 0; t < 200; t++) { const R = [...G, ...longer(G, 0.95)]; const N = B.map((b) => R.reduce((p, q) => (q[0] * (1 - b) + q[1] * b > p[0] * (1 - b) + p[1] * b + 1e-12 ? q : p))); G = N.filter((a, i) => N.findIndex((c) => near(c[0], a[0]) && near(c[1], a[1])) === i); } return G; }

const cap = (/** @type {number} */ x) => (Number.isFinite(x) ? num(x) : 'never');
/** The part of a line inside the picture, from bottom to ceiling. @param {Line} a @param {number} lo @param {number} hi @returns {Pt[]} */
function part(a, lo, hi) { return Array.from({ length: 201 }, (_, i) => /** @type {Pt} */ ([i / 200, a[0] + ((a[1] - a[0]) * i) / 200])).filter((z) => z[1] >= lo && z[1] <= hi); }

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Three cells that look the same.
  same: {
    height: 324,
    desc: 'Four cells in a row. The treasure is in the third. The bars over the other three show how many steps one needs from there on average.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.4, 4.6], [-3, 14], 50, 20), s = ['p', 'n'].map((x, i) => fig.control(`sa-${x}`, [10, 1][i])), o = ['p', 'n'].map((x) => fig.control(`sa-${x}-v`)); let k = 'p'; const p = () => +s[0].value / 20, n = () => +s[1].value, E = () => (k === 'p' ? blind(p()) : counting(n())), mean = () => E().reduce((a, b) => a + b, 0) / 3, change = () => { goals.update(); draw(); }, show = fig.choice('sa-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o[0].textContent = `${num(100 * p())} %`; o[1].textContent = String(n()); C.frame([], [5, 10]); C.line([[0.4, 0], [4.6, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const e = E(); [1, 2, 4].forEach((x, i) => { C.line([[x, 0], [x, Math.min(e[i], 11.5)]], { stroke: paint(Number.isFinite(e[i]) ? 'blue' : 'pink'), 'stroke-width': 30, 'stroke-linecap': 'butt' }); C.small([x, -3], `cell ${x}`, 0, -7); }); C.small([3, -3], 'treasure', 0, -7); C.dot([3, 1.4], 8, paint('yellow')); C.names('', 'steps', [0, 5, 10]);
        fig.write(290, 258, `from 1, 2 and 4: ${e.map(cap).join(', ')}`, mid('blue')); fig.write(290, 282, `mean: ${Number.isFinite(mean()) ? num(mean()) : 'from one cell one never arrives'}`, mid(Number.isFinite(mean()) ? 'ink' : 'pink')); fig.write(290, 306, k === 'p' ? 'only the first slider counts now' : 'only the second slider counts now', mid('mute'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x, /** @type {number} */ y) => () => { k = v; s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [k, p(), n()],
        targets: [
          { goal: 'Go by chance, and get a mean below $3$.', setup: start('p', 10, 1), check: () => (k !== 'p' ? 'here you count.' : mean() < 3 || (Number.isFinite(mean()) ? `the mean is $${tex(mean())}$.` : 'from one cell one never arrives.')), hint: 'The treasure is to the right for two of the three cells.', why: 'With $70\\,\\%$ or $75\\,\\%$ to the right. If one sees the state, the best rule never needs chance. Here it helps.' },
          { goal: 'Now count your steps, and get a mean of $2$.', setup: start('n', 10, 1), check: () => (k !== 'n' ? 'here you go by chance.' : near(mean(), 2) || (Number.isFinite(mean()) ? `the mean is $${tex(mean())}$.` : 'from one cell one never arrives.')), hint: 'After how many steps to the right can you be sure that you began in cell $4$?', why: 'Who went to the right twice and did not find the treasure is in cell $4$. So the steps of the past say where one is. Memory replaces what one cannot see.' },
          { goal: 'Go by chance, and get a mean of $2$ or less.', setup: start('p', 14, 2), impossible: true, check: () => (k !== 'p' ? 'here you count.' : mean() <= 2 || (Number.isFinite(mean()) ? `the mean is $${tex(mean())}$.` : 'from one cell one never arrives.')), why: 'The best chance, about $72\\,\\%$, gives $2.94$. Without memory one must do the same in all cells, and this cannot be right for all of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Growls behind the doors.
  growl: {
    height: 324,
    desc: 'To the right the growls, upwards the chance that the tiger is behind the left door.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-0.5, 10.4], [-0.32, 1.36], 50, 14), s = fig.control('gr-q', 17), o = fig.control('gr-q-v'); let w = '', full = false; const q = () => +s.value / 20, d = (/** @type {string} */ x) => [...x].reduce((a, c) => a + (c === 'l' ? 1 : -1), 0), b = () => belief(d(w), q()), change = () => { goals.update(); draw(); }; s.addEventListener('input', change); fig.press('gr-g', (/** @type {string} */ v) => { full = v !== '0' && w.length >= 10; if (v === '0') w = ''; else if (!full) w += v; change(); });
      function draw() {
        fig.clear(); o.textContent = `${num(100 * q())} %`; C.frame([], [0.5, 1]); C.line([[0, 0], [10.4, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const p = Array.from({ length: w.length + 1 }, (_, i) => /** @type {Pt} */ ([i, belief(d(w.slice(0, i)), q())])); if (p.length > 1) C.line(p, { stroke: paint('blue'), 'stroke-width': 2.5 }); p.forEach((z) => C.dot(z, 5, paint('blue'))); C.names('growls', 'tiger left', [0, 0.5, 1]);
        const L = [...w].filter((c) => c === 'l').length; fig.write(290, 258, `heard: ${L} on the left, ${w.length - L} on the right`, mid('ink')); fig.write(290, 282, `chance that the tiger is left: ${num(b(), 4)}`, mid('blue')); fig.write(290, 306, full ? 'ten growls are enough: start again' : `each growl is right with the chance ${num(q())}`, mid('mute'));
      }
      const start = (/** @type {string} */ x, /** @type {number} */ y) => () => { w = x; s.value = y; full = false; }, ok = () => q() === 0.85;
      const goals = fig.goals({
        state: () => [w, q()],
        targets: [
          { goal: 'Take $85\\,\\%$. Become so sure that the chance for the left side is above $0.99$, with as few growls as possible.', setup: start('', 17), check: () => (!ok() ? 'the growls are right with another chance.' : b() <= 0.99 ? `the chance is $${tex(b(), 4)}$.` : w.length === 3 || 'this is possible with fewer growls: start again.'), hint: 'Only growls on the left.', why: 'Three growls. The odds, $\\frac{b}{1-b}$, are multiplied by $\\frac{0.85}{0.15}=5.67$ each time: $5.67^3=182$.' },
          { goal: 'Take $85\\,\\%$. Hear five growls, so that you know only as much as after one growl on the left.', setup: start('', 17), check: () => (!ok() ? 'the growls are right with another chance.' : w.length !== 5 ? 'these are not five growls.' : near(b(), 0.85) || `the chance is $${tex(b(), 4)}$.`), hint: 'A growl on the right cancels one on the left.', why: 'Three on the left and two on the right, in any order. Only the difference counts. So one does not need to remember all growls, only one number.' },
          { goal: 'Hear three growls that are right with $85\\,\\%$, and have the chance $0.5$ again.', setup: start('lr', 17), impossible: true, check: () => (!ok() ? 'the growls are right with another chance.' : w.length !== 3 ? 'these are not three growls.' : near(b(), 0.5) || `the chance is $${tex(b(), 4)}$.`), why: 'With three growls one side has more than the other. The difference is odd and cannot be $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How long to listen.
  listen: {
    height: 324,
    desc: 'Five bars, one for each plan. The number below is the lead that one side must have. The height is the mean win.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.4, 5.6], [-19, 20], 50, 20), s = ['c', 'k'].map((x, i) => fig.control(`li-${x}`, [2, 1][i])), o = ['c', 'k'].map((x) => fig.control(`li-${x}-v`)), c = () => +s[0].value / 2, k = () => +s[1].value, g = (/** @type {number} */ x) => gain(x, c()), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = num(c()); o[1].textContent = String(k()); C.frame([], [-10, 10]); C.line([[0.4, 0], [5.6, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); for (let i = 1; i <= 5; i++) { C.line([[i, 0], [i, Math.max(g(i), -14.5)]], { stroke: paint(i === k() ? 'yellow' : 'blue'), 'stroke-width': 26, 'stroke-linecap': 'butt' }); C.small([i, -19], String(i), 0, -7); } C.names('', 'mean win', [-10, 0, 10]);
        const [P, n] = patience(k()); fig.write(290, 258, `lead ${k()}: right with the chance ${num(P, 4)}`, mid('yellow')); fig.write(290, 282, `mean number of growls: ${num(n)}`, mid('yellow')); fig.write(290, 306, `mean win: ${num(g(k()))}`, mid('yellow'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; }, best = () => [1, 2, 3, 4, 5].every((x) => g(x) <= g(k()) + 1e-9);
      const goals = fig.goals({
        state: () => [c(), k()],
        targets: [
          { goal: 'Listening costs $1$. Choose the best plan.', setup: start(2, 1), check: () => (c() !== 1 ? 'listening has another price.' : best() || 'another plan wins more.'), hint: 'Look for the highest bar.', why: 'Wait for a lead of $3$. One listens $4.24$ times on average and wins $5.16$. With a longer wait one would hardly become surer, but pay more.' },
          { goal: 'Find a price for which a lead of $2$ is the best plan and still wins something.', setup: start(2, 2), check: () => (k() !== 2 ? 'the plan must wait for a lead of $2$.' : !best() ? 'another plan wins more.' : g(2) > 0 || `it wins $${tex(g(2))}$.`), hint: 'Make listening a little dearer.', why: 'At the price $2$. Then the third growl of lead is not worth its price any more.' },
          { goal: 'Find a price for which one wins something with a lead of $1$.', setup: start(4, 1), impossible: true, check: () => (k() !== 1 ? 'the plan must wait for a lead of $1$.' : g(1) > 0 || `it wins $${tex(g(1))}$.`), why: 'After one growl one is wrong with the chance $0.15$, and this costs $15$ on average. The win of $8.5$ is not enough, even if listening is free. One has to pay for a second growl or go away.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four plans and their lines.
  plans: {
    height: 324,
    desc: 'To the right the chance that the tiger is on the left, upwards the mean win. Each plan is a line. The thick line is the best value.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-0.04, 1], [-28, 23], 50, 20), s = ['b', 'c'].map((x, i) => fig.control(`pl-${x}`, [10, 2][i])), o = ['b', 'c'].map((x) => fig.control(`pl-${x}-v`)); const b = () => +s[0].value / 20, c = () => +s[1].value, L = () => /** @type {Line[]} */ ([[10, -20], [-20, 10], [0, 0], [5.5 - c(), 5.5 - c()]]), W = ['open the left door', 'open the right door', 'go away', 'listen, then open'], K = ['green', 'violet', 'mute', 'orange'], v = () => L().map((a) => a[0] * (1 - b()) + a[1] * b()), best = () => v().findIndex((x) => near(x, Math.max(...v()))), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = num(b()); o[1].textContent = String(c()); C.frame([], [-20, -10, 10]); C.line([[0, 0], [1, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); C.line(Array.from({ length: 201 }, (_, i) => /** @type {Pt} */ ([i / 200, top(L(), i / 200)])), { stroke: paint('blue'), 'stroke-width': 6 }); L().forEach((a, i) => C.line([[0, a[0]], [1, a[1]]], { stroke: paint(K[i]), 'stroke-width': 1.8, 'stroke-dasharray': i === 3 ? '7 4' : '' })); C.dot([b(), Math.max(...v())], 7, paint('yellow')); C.names('tiger left', 'mean win', [-20, -10, 0, 10]);
        fig.write(290, 258, `best now: ${W[best()]}`, mid(K[best()])); fig.write(290, 282, `it wins ${num(Math.max(...v()))} on average`, mid('yellow')); fig.write(290, 306, 'green: left, violet: right, orange: listen', mid('mute'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [b(), c()],
        targets: [
          { goal: 'Listening costs $2$. Find a belief for which one should open the left door without listening.', setup: start(10, 2), check: () => (c() !== 2 ? 'listening has another price.' : best() === 0 || `the best is to ${best() === 1 ? 'open the right door' : best() === 2 ? 'go away' : 'listen'}.`), hint: 'The tiger should probably be on the right.', why: 'For a chance of at most $0.2$. Then a growl helps too little, and it is not worth its price.' },
          { goal: 'The chance is $0.5$. How much must listening cost, so that one should go away?', setup: start(10, 2), check: () => (b() !== 0.5 ? 'the chance is not $0.5$.' : best() === 2 || 'to go away is not the best.'), hint: 'The dashed line must lie below $0$.', why: 'With a price of $6$ or more. One growl brings $5.5$, because without it one would win nothing. This is the <em>value of the information</em>.' },
          { goal: 'Find a belief and a price for which one wins more than $10$ on average.', setup: start(2, 0), impossible: true, check: () => Math.max(...v()) > 10 + 1e-9 || `one wins $${tex(Math.max(...v()))}$.`, why: 'If one knew the place of the tiger, one would win $10$. The best value is never above the straight line between its two ends. So uncertainty never helps.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines for longer plans.
  many: {
    height: 324,
    desc: 'To the right the chance that the tiger is on the left, upwards the value. Each line is a plan that is the best one somewhere.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-0.04, 1], [-31, 28], 50, 20), s = fig.control('ma-t', 1), o = fig.control('ma-t-v'), T = () => +s.value, M = new Map(), get = (t = T()) => /** @type {Line[]} */ (memo(M, t, () => exact(t))), mean = (t = T()) => top(get(t), 0.5), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = String(T()); C.frame([], [-20, -10, 10]); C.line([[0, 0], [1, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); for (const a of get()) { const p = part(a, -23, 18); if (p.length > 1) C.line([p[0], p[p.length - 1]], { stroke: paint('violet'), 'stroke-width': 1 }); } C.line(Array.from({ length: 201 }, (_, i) => /** @type {Pt} */ ([i / 200, top(get(), i / 200)])), { stroke: paint('blue'), 'stroke-width': 3.5 }); C.dot([0.5, mean()], 6, paint('yellow')); C.names('tiger left', 'value', [-20, -10, 0, 10]);
        const all = 3 ** (2 ** T() - 1); fig.write(290, 258, `all plans: ${all < 1e7 ? all : `about 10 to the power ${Math.floor(Math.log10(3) * (2 ** T() - 1))}`}`, mid('mute')); fig.write(290, 282, `needed: ${get().length} lines`, mid('violet')); fig.write(290, 306, `value at the chance 0.5: ${num(mean())}`, mid('yellow'));
      }
      const start = (/** @type {number} */ x) => () => { s.value = x; };
      const goals = fig.goals({
        state: () => T(),
        targets: [
          { goal: 'Find the smallest number of steps for which one can expect to win something from the chance $0.5$.', setup: start(1), check: () => (mean() <= 0 ? `the value is $${tex(mean())}$.` : T() === 3 || 'it is possible with fewer steps.'), hint: 'One growl is not enough here.', why: 'With $3$ steps: listen twice, and open a door if both growls agree. Otherwise listen again and win nothing.' },
          { goal: 'Find a number of steps that is worth less than one step less.', setup: start(2), check: () => (T() > 1 && mean() < mean(T() - 1) - 1e-9 && T() !== 2) || (T() === 2 ? 'this is true, but find another one.' : `it is worth $${tex(mean())}$, and one step less $${T() > 1 ? tex(mean(T() - 1)) : '0'}$.`), hint: 'In each step one must do something, and listening costs $1$.', why: 'With $4$ steps the value is $2.42$, with $3$ it is $2.72$. Here one is not allowed to go away. So an additional step can be a burden.' },
          { goal: 'Find a number of steps greater than $1$ for which one needs all plans.', setup: start(3), impossible: true, check: () => (T() > 1 && get().length === 3 ** (2 ** T() - 1)) || `one needs $${get().length}$ lines.`, why: 'For example, no good plan says: open the left door if it growls there twice. Such plans are nowhere the best. A computer throws them away in each round, or it would soon have more plans than there are atoms.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines at a few beliefs only.
  few: {
    height: 324,
    desc: 'To the right the chance that the tiger is on the left, upwards the value. The orange line is the true best value, the blue one uses a few beliefs only.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-0.04, 1], [-42, 50], 50, 20), s = fig.control('fe-m', 3), o = fig.control('fe-m-v'), m = () => +s.value, M = new Map(), get = (n = m()) => /** @type {Line[]} */ (memo(M, n, () => sampled(n))), E = () => /** @type {Line[]} */ (memo(M, 0, endless)), v = (n = m()) => top(get(n), 0.5), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = String(m()); C.frame([], [-20, 20]); C.line([[0, 0], [1, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); const c = (/** @type {Line[]} */ G) => Array.from({ length: 201 }, (_, i) => /** @type {Pt} */ ([i / 200, top(G, i / 200)])); C.line(c(E()), { stroke: paint('orange'), 'stroke-width': 5 }); C.line(c(get()), { stroke: paint('blue'), 'stroke-width': 2.5 }); for (let i = 0; i < m(); i++) { const b = m() === 1 ? 0.5 : i / (m() - 1); C.dot([b, top(get(), b)], 5, paint('yellow')); } C.names('tiger left', 'value', [-20, 0, 20]);
        fig.write(290, 258, `true value at 0.5: ${num(top(E(), 0.5))}`, mid('orange')); fig.write(290, 282, `with ${m()} beliefs: ${num(v())}`, mid('blue')); fig.write(290, 306, `lines kept: ${get().length}`, mid('mute'));
      }
      const start = (/** @type {number} */ x) => () => { s.value = x; };
      const goals = fig.goals({
        state: () => m(),
        targets: [
          { goal: 'Get within $0.1$ of the true value at the chance $0.5$.', setup: start(3), check: () => top(E(), 0.5) - v() < 0.1 || `the difference is $${tex(top(E(), 0.5) - v())}$.`, hint: 'Take more beliefs.', why: 'A few well chosen beliefs are enough. Each of them brings its best line, and a line is good for a whole range of beliefs around it.' },
          { goal: 'Find a number of beliefs that is worse at the chance $0.5$ than one belief less.', setup: start(3), check: () => (m() > 3 && v() < v(m() - 1) - 1e-6) || 'it is not worse.', hint: 'The beliefs also change their places. Go on step by step.', why: 'It matters which beliefs one takes, not only how many. Good are those that one really meets after some growls: $0.5$, $0.85$, $0.97$ and so on. If one keeps the old beliefs, adds new ones and goes on from the old lines, then the result does not become worse at the old beliefs.' },
          { goal: 'Find a number of beliefs for which the blue line is somewhere above the orange one.', setup: start(4), impossible: true, check: () => Array.from({ length: 101 }, (_, i) => i / 100).some((b) => top(get(), b) > top(E(), b) + 1e-3) || 'it is nowhere above.', why: 'Each blue line is what a real plan wins. No plan wins more than the best one. So the method can be too careful, but it never promises too much.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};

/** The best lines for a world without end with the discount 0.95. Thirteen beliefs are enough for them: a round with all plans changes nothing any more (tested). @returns {Line[]} */
export function endless() { return sampled(13); }

/** @param {Map<any, any>} m @param {any} k @param {() => any} f */
function memo(m, k, f) { if (!m.has(k)) m.set(k, f()); return m.get(k); }
