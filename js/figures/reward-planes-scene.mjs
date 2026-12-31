// ABOUTME: The figures of the page on reinforcement learning: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/reward-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Repeatable numbers between 0 and 1. @param {number} s */
export function chance(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** The mean win in each of 500 rounds, over 400 players with three machines that win with the chances 0.3, 0.5 and 0.7. A player tries a random machine with the chance e. @param {number} e @returns {number[]} */
export function machines(e) { const g = chance(3), P = [0.3, 0.5, 0.7], T = 500, R = 400, sum = new Array(T).fill(0); for (let k = 0; k < R; k++) { const n = [0, 0, 0], v = [0, 0, 0]; for (let t = 0; t < T; t++) { let a = 0; if (g() < e) a = Math.floor(3 * g()); else { const b = Math.max(...v), c = [0, 1, 2].filter((i) => v[i] === b); a = c[Math.floor(c.length * g())]; } const w = g() < P[a] ? 1 : 0; n[a]++; v[a] += (w - v[a]) / n[a]; sum[t] += P[a]; } } return sum.map((x) => x / R); }
/** The means after n journeys from the middle of five places, and undefined where nobody has been. The win is 1 at the right end. @param {number} n @returns {(number | undefined)[]} */
export function journeys(n) { const g = chance(8), c = [0, 0, 0, 0, 0], s = [0, 0, 0, 0, 0]; for (let k = 0; k < n; k++) { let x = 2; const seen = new Set(); while (x >= 0 && x < 5) { seen.add(x); x += g() < 0.5 ? -1 : 1; } for (const i of seen) { c[i]++; if (x === 5) s[i]++; } } return c.map((m, i) => (m ? s[i] / m : undefined)); }
/** The values after t steps of the journey C D C D E that ends with the win 1, again and again, with the step size 1/2: first the rule that learns in each step, then the one that waits for the end. @param {number} t @returns {[number[], number[]]} */
export function ride(t) { const a = new Array(5).fill(0.5), b = new Array(5).fill(0.5), J = [2, 3, 2, 3, 4]; for (let i = 0; i < t; i++) { const x = J[i % 5], end = i % 5 === 4; a[x] += ((end ? 1 : a[J[(i % 5) + 1]]) - a[x]) / 2; if (end) for (const y of [2, 3, 4]) b[y] += (1 - b[y]) / 2; } return [a, b]; }
/** The cliff: 6 by 3 cells, start and end at the two lower corners, the cells between them are the cliff. Learn with 'q' or 's' and the chance e of a random step. The result is the best path without chance, and the mean win of a journey while learning, over the last 1000 of 5000 journeys. @param {string} k @param {number} e @returns {[Pt[], number]} */
export function cliff(k, e) {
  const g = chance(21), W = 6, H = 3, Q = Array.from({ length: W * H }, () => [0, 0, 0, 0]), D = [[1, 0], [0, 1], [-1, 0], [0, -1]], id = (/** @type {Pt} */ z) => z[1] * W + z[0], end = (/** @type {Pt} */ z) => z[0] === W - 1 && !z[1];
  const go = (/** @type {Pt} */ z, /** @type {number} */ a) => { const y = /** @type {Pt} */ ([Math.min(W - 1, Math.max(0, z[0] + D[a][0])), Math.min(H - 1, Math.max(0, z[1] + D[a][1]))]); return !y[1] && y[0] > 0 && y[0] < W - 1 ? /** @type {[Pt, number]} */ ([[0, 0], -50]) : /** @type {[Pt, number]} */ ([y, -1]); };
  const best = (/** @type {Pt} */ z) => { const q = Q[id(z)], m = Math.max(...q); return q.findIndex((v) => v === m); }, pick = (/** @type {Pt} */ z) => (g() < e ? Math.floor(4 * g()) : best(z)); let total = 0;
  for (let n = 0; n < 5000; n++) { let z = /** @type {Pt} */ ([0, 0]), a = pick(z); for (let t = 0; t < 400 && !end(z); t++) { const [y, r] = go(z, a), b = pick(y), al = 1 / (2 + n / 200), next = end(y) ? 0 : k === 'q' ? Math.max(...Q[id(y)]) : Q[id(y)][b]; Q[id(z)][a] += (k === 'q' ? 0.5 : al) * (r + next - Q[id(z)][a]); if (n >= 4000) total += r; z = y; a = b; } }
  const path = [/** @type {Pt} */ ([0, 0])]; while (!end(path[path.length - 1]) && path.length < 30) path.push(go(path[path.length - 1], best(path[path.length - 1]))[0]); return [path, total / 1000];
}
/** The factor for w in one mean step of the size 1/10, if the part d of the learning happens in the place with the value w and the rest in the place with 2w. The two places follow each other without any win. @param {number} d @param {number} c */
export function factor(d, c) { return 1 + 0.1 * (d * (2 * c - 1) + (1 - d) * 2 * (c - 2)); }

const TRIES = [0, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5, 0.7, 1], COUNTS = [1, 2, 3, 5, 8, 12, 20, 40, 80, 150, 300, 600, 1000], NAMES = 'ABCDE';

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Try or trust.
  tries: {
    height: 324,
    desc: 'To the right the rounds, upwards the mean win per round of 400 players. The orange dashed line is the best machine.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 500], [0.15, 0.92], 50, 20), s = fig.control('ex-e', 0), o = fig.control('ex-e-v'), M = new Map(), e = () => TRIES[+s.value], get = () => memo(M, e(), () => machines(e())), late = () => get().slice(400).reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 0) / 100, all = () => get().reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 0) / 500, change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = num(e()); C.frame([], [0.3, 0.5]); C.line([[0, 0.7], [500, 0.7]], { stroke: paint('orange'), 'stroke-width': 1.8, 'stroke-dasharray': '7 4' }); const m = get(); C.line(Array.from({ length: 100 }, (_, i) => /** @type {Pt} */ ([5 * i + 2.5, m.slice(5 * i, 5 * i + 5).reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 0) / 5])), { stroke: paint('blue'), 'stroke-width': 2.5 }); C.names('round', 'mean win', [0.3, 0.5, 0.7]);
        fig.write(290, 258, `mean win in all 500 rounds: ${num(all(), 3)}`, mid('blue')); fig.write(290, 282, `in the last 100 rounds: ${num(late(), 3)}`, mid('blue')); fig.write(290, 306, 'orange: always the best machine, 0.7', mid('orange'));
      }
      const start = (/** @type {number} */ x) => () => { s.value = x; };
      const goals = fig.goals({
        state: () => e(),
        targets: [
          { goal: 'Get more than $0.65$ in all $500$ rounds.', setup: start(0), check: () => all() > 0.65 || `the mean win is $${tex(all(), 3)}$.`, hint: 'Try other machines sometimes, but not often.', why: 'With $\\varepsilon=0.1$ or a little less one finds the best machine soon enough and does not lose much by trying.' },
          { goal: 'The players should not learn anything from what they see.', setup: start(3), check: () => e() === 1 || 'the curve still rises.', hint: 'When does a player never use what the machines have shown?', why: 'With $\\varepsilon=1$ each machine is chosen by chance, always. The players know the best machine very well, but they do not use it. The mean win is $0.5$.' },
          { goal: 'Never try by chance ($\\varepsilon=0$), and get more than $0.6$ in the last $100$ rounds.', setup: start(0), impossible: true, check: () => (e() ? 'here the players try by chance.' : late() > 0.6 || `the mean win is $${tex(late(), 3)}$.`), why: 'Many players win early with a bad machine and stay with it for ever. They never find out what they miss. What one does not try one does not learn.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Means of whole journeys.
  whole: {
    height: 324,
    desc: 'Five places from left to right, upwards the value. Orange points are the true values, blue bars the means after the journeys.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.4, 5.6], [-0.3, 1.3], 50, 20), s = fig.control('mc-n', 0), o = fig.control('mc-n-v'), n = () => COUNTS[+s.value], v = () => journeys(n()), off = () => { const x = v(); return x.some((a) => a === undefined) ? Infinity : Math.max(...x.map((a, i) => Math.abs(/** @type {number} */ (a) - (i + 1) / 6))); }, change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = String(n()); C.frame([], [0.5, 1]); C.line([[0.4, 0], [5.6, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const x = v(); x.forEach((a, i) => { if (a) C.line([[i + 1, 0], [i + 1, a]], { stroke: paint('blue'), 'stroke-width': 26, 'stroke-linecap': 'butt' }); C.dot([i + 1, (i + 1) / 6], 6, paint('orange')); C.small([i + 1, -0.3], NAMES[i], 0, -7); }); C.names('', 'value', [0, 0.5, 1]);
        const none = NAMES.split('').filter((_, i) => x[i] === undefined).join(', '); fig.write(290, 258, `after ${n()} ${n() === 1 ? 'journey' : 'journeys'}: ${x.map((a) => (a === undefined ? '?' : num(a))).join(', ')}`, mid('blue')); fig.write(290, 282, none ? `never visited: ${none}` : `largest error: ${num(off(), 3)}`, mid('ink')); fig.write(290, 306, 'orange: the true values', mid('orange'));
      }
      const start = (/** @type {number} */ x) => () => { s.value = x; };
      const goals = fig.goals({
        state: () => n(),
        targets: [
          { goal: 'Make the largest error smaller than $0.05$.', setup: start(0), check: () => off() < 0.05 || (off() < 9 ? `the largest error is $${tex(off(), 3)}$.` : 'some places were never visited.'), hint: 'Take many journeys.', why: 'The mean comes closer to the true value like one over the root of the number of journeys. For ten times the accuracy one needs a hundred times as many.' },
          { goal: 'Find a number of journeys for which the mean of $C$ is worse than with fewer journeys.', setup: start(1), check: () => { const f = (/** @type {number} */ i) => Math.abs((journeys(COUNTS[i])[2] ?? 9) - 0.5); return (COUNTS.some((_, i) => i < +s.value && f(i) < f(+s.value) - 1e-9)) || 'no smaller number on the slider gives a better mean.'; }, hint: 'Move the slider step by step, and watch the bar of $C$.', why: 'More data help only on average. By luck a few journeys can be better than many. But one cannot rely on this, and one does not know when it happens.' },
          { goal: 'Take one journey only, and get a value between $0$ and $1$, but neither $0$ nor $1$.', setup: start(3), impossible: true, check: () => (n() !== 1 ? 'these are more journeys.' : v().some((a) => a !== undefined && a > 0 && a < 1) || 'each visited place has the value $0$ or $1$.'), why: 'One journey ends with $0$ or with $1$, and all places on it get this number. A single journey tells little, and it says the same about each place.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One journey, two ways to learn.
  ride: {
    height: 324,
    desc: 'Five places from left to right, upwards the value. The blue points learn in each step, the orange rings wait for the end of the journey.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.4, 5.6], [-0.05, 1.3], 50, 20), s = fig.control('ri-t', 0), o = fig.control('ri-t-v'), t = () => +s.value, J = [2, 3, 2, 3, 4], change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = String(t()); C.frame([], [0.5, 1]); const [a, b] = ride(t()), at = t() % 5 === 0 ? (t() ? 5 : 2) : J[t() % 5]; if (at < 5) C.line([[at + 1, 0.38], [at + 1, 1.04]], { stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '4 4' }); b.forEach((x, i) => C.dot([i + 1, x], 9, paint('orange'))); a.forEach((x, i) => { C.dot([i + 1, x], 5, paint('blue')); C.small([i + 1, -0.05], NAMES[i], 0, -7); }); C.names('', 'value', [0.5, 1]);
        const T = (/** @type {number[]} */ x) => x.slice(2).map((y) => num(y, 3)).join(', '); fig.write(290, 258, `C, D, E in each step: ${T(a)}`, mid('blue')); fig.write(290, 282, `C, D, E at the end: ${T(b)}`, mid('orange')); fig.write(290, 306, t() === 0 ? 'the first journey starts at C' : at === 5 ? `journey ${t() / 5} has ended with the win 1` : `journey ${Math.floor(t() / 5) + 1}: now at ${NAMES[at]}`, mid('yellow'));
      }
      const start = (/** @type {number} */ x) => () => { s.value = x; };
      const goals = fig.goals({
        state: () => t(),
        targets: [
          { goal: 'Stop right after the first journey.', setup: start(0), check: () => t() === 5 || 'this is another time.', hint: 'The journey is $C,D,C,D,E$ and then the end.', why: 'The orange rule has changed $C$, $D$ and $E$. The blue one has changed only $E$. The news of the win has gone back by one place.' },
          { goal: 'Stop at the first moment at which $C$ is above $0.5$ for the blue rule.', setup: start(0), check: () => { const f = (/** @type {number} */ x) => ride(x)[0][2] > 0.5; return (f(t()) && !f(t() - 1)) || (f(t()) ? 'it was already above before.' : 'it is still $0.5$.'); }, hint: 'The news must first reach $D$. This happens in the second journey.', why: 'After $11$ steps: at the start of the third journey the step from $C$ to $D$ finds a better value. No end of a journey is needed for this.' },
          { goal: 'Stop during the first journey, before its end, at a moment at which one of the rules has learned something.', setup: start(4), impossible: true, check: () => (t() < 1 || t() > 4 ? 'this is not during the first journey.' : ride(t()).some((x) => x.some((y) => !near(y, 0.5))) || 'all values are still $0.5$.'), why: 'The orange rule waits for the end. The blue rule compares each place with the next one, and all are $0.5$. Without a win and without a difference there is nothing to learn.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Eight journeys, two answers.
  eight: {
    height: 324,
    desc: 'Two bars for the values of A and B. The blue number is the square error against the journeys, the green ones are the mean surprises.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.4, 2.6], [-0.3, 1.3], 50, 20), s = ['a', 'b'].map((x, i) => fig.control(`ei-${x}`, [4, 4][i])), o = ['a', 'b'].map((x) => fig.control(`ei-${x}-v`)), a = () => +s[0].value / 8, b = () => +s[1].value / 8, E = () => a() ** 2 + 6 * (1 - b()) ** 2 + 2 * b() ** 2, da = () => b() - a(), db = () => 0.75 - b(), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = num(a(), 3); o[1].textContent = num(b(), 3); C.frame([], [0.5, 1]); C.line([[0.4, 0], [2.6, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); [a(), b()].forEach((x, i) => { if (x) C.line([[i + 1, 0], [i + 1, x]], { stroke: paint(i ? 'violet' : 'yellow'), 'stroke-width': 40, 'stroke-linecap': 'butt' }); C.small([i + 1, -0.3], 'AB'[i], 0, -7); }); C.names('', 'value', [0, 0.5, 1]);
        fig.write(290, 258, `square error against the journeys: ${num(E(), 3)}`, mid('blue')); fig.write(290, 282, `mean surprise at A: ${num(da(), 3)}, at B: ${num(db(), 3)}`, mid('green')); fig.write(290, 306, 'a surprise: win + next value − value', mid('mute'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; }, least = () => near(E(), 1.5), calm = () => near(da(), 0) && near(db(), 0);
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Make the square error as small as possible.', setup: start(4, 4), check: () => least() || `it is $${tex(E(), 3)}$, and a smaller one is possible.`, hint: 'The only journey through $A$ ended with $0$.', why: '$A$ gets $0$ and $B$ gets $\\frac34$. These are the means of the journeys, so this is what waiting for the end gives.' },
          { goal: 'Make both mean surprises $0$.', setup: start(0, 6), check: () => calm() || `they are $${tex(da(), 3)}$ and $${tex(db(), 3)}$.`, hint: 'After $A$ always came $B$. So how much is $A$ worth?', why: 'Now $A$ also gets $\\frac34$. This is what learning step by step gives. It uses that one always goes from $A$ to $B$, and it knows $B$ from eight journeys.' },
          { goal: 'Make the square error as small as possible and both mean surprises $0$ at the same time.', setup: start(2, 6), impossible: true, check: () => (least() && calm()) || `the square error is $${tex(E(), 3)}$, the surprises are $${tex(da(), 3)}$ and $${tex(db(), 3)}$.`, why: 'The first needs $0$ for $A$, the second $\\frac34$. Both answers come from the same data! The first fits the past best. The second is better for the future, if really only the present place matters.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The path beside the cliff.
  edge: {
    height: 290, last: 262,
    desc: 'Six by three cells. The start is at the lower left, the end at the lower right, and between them is a cliff. The blue line is the path that was learned.',
    draw(fig) {
      const V = view(fig, 145, 140, 44, [0, 0], 3.08, 1.62), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0] - 2.5, z[1] - 1]), s = fig.control('ed-e', 1), o = fig.control('ed-e-v'); let k = 'q'; const M = new Map(), e = () => +s.value / 20, get = () => /** @type {[Pt[], number]} */ (memo(M, `${k}/${e()}`, () => cliff(k, e()))), close = () => get()[0].filter((z) => z[1] === 1).length > 2, change = () => { goals.update(); draw(); }, show = fig.choice('ed-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o.textContent = num(e()); V.region([[-3.08, -1.62], [3.08, -1.62], [3.08, 1.62], [-3.08, 1.62]], { fill: 'var(--inset)', stroke: paint('line') }); const [p, m] = get();
        for (let x = 0; x < 6; x++) for (let y = 0; y < 3; y++) { const z = at([x, y]), c = !y && x > 0 && x < 5; V.region([[z[0] - 0.48, z[1] - 0.48], [z[0] + 0.48, z[1] - 0.48], [z[0] + 0.48, z[1] + 0.48], [z[0] - 0.48, z[1] + 0.48]], { fill: c ? wash('pink', 40) : wash('mute', 10), stroke: paint('line') }); }
        V.path(p.map(at), { stroke: paint('blue'), 'stroke-width': 4 }); V.dot(at([0, 0]), 8, 'yellow'); V.dot(at([5, 0]), 8, 'green');
        const l = lines(fig, 312); l(46, `steps of the path: ${p.length - 1}`, bold('blue')); l(70, close() ? 'it goes along the cliff' : 'it stays away from the cliff', bold('blue')); l(118, `mean win while learning: ${num(m, 1)}`); l(166, 'yellow: start, green: end'); l(190, 'pink: the cliff, costs 50'); l(214, 'and leads back to the start'); l(238, 'each other step costs 1'); l(262, `random steps: ${num(100 * e())} %`);
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; s.value = x; };
      const goals = fig.goals({
        state: () => [k, e()],
        targets: [
          { goal: 'Find settings for which the learned path stays away from the cliff.', setup: start('q', 2), check: () => !close() || 'the path goes along the cliff.', hint: 'Which rule takes its own random steps into account?', why: 'The second rule learns the value of what it really does, and it sometimes steps aside by chance. Near a cliff this is expensive. So it prefers the longer way.' },
          { goal: 'Take $15\\,\\%$ random steps. Which rule wins more while it learns? Choose it.', setup: start('q', 3), check: () => (e() !== 0.15 ? 'this is another share of random steps.' : k === 's' || `the mean win is $${tex(get()[1], 1)}$. Compare it with the other rule.`), hint: 'Look at the mean win for both.', why: 'The second rule falls less often. The first one knows the shortest path, but it falls down again and again while it still takes random steps.' },
          { goal: 'Take the rule with the best next action, and find a share of random steps for which its path stays away from the cliff.', setup: start('q', 6), impossible: true, check: () => (k !== 'q' ? 'this is the other rule.' : !close() || 'the path goes along the cliff.'), why: 'This rule always asks: what if from now on I do only the best? Then the cliff is no danger, and the shortest path with $7$ steps is the best one, whatever one does while learning.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One number for two places.
  blow: {
    height: 324,
    desc: 'To the right the learning steps, upwards the number w. The true value of both places is 0, so w should go to 0.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 60], [-1.9, 4.6], 46, 20), s = ['d', 'c'].map((x, i) => fig.control(`bl-${x}`, [10, 18][i])), o = ['d', 'c'].map((x) => fig.control(`bl-${x}-v`)), d = () => +s[0].value / 20, c = () => +s[1].value / 20, f = () => factor(d(), c()), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = `${num(100 * d())} %`; o[1].textContent = num(c()); C.frame([], [1, 2, 3]); C.line([[0, 0], [60, 0]], { stroke: paint('orange'), 'stroke-width': 2, 'stroke-dasharray': '7 4' }); const p = Array.from({ length: 61 }, (_, i) => /** @type {Pt} */ ([i, f() ** i])).filter((z) => z[1] < 3.6); C.line(p, { stroke: paint(f() > 1 + 1e-9 ? 'pink' : 'blue'), 'stroke-width': 3 }); C.dot([0, 1], 6, paint('yellow')); C.names('learning steps', 'w', [0, 1, 2, 3]);
        fig.write(290, 258, `in each step w becomes ${num(f(), 3)} · w`, mid(f() > 1 + 1e-9 ? 'pink' : 'blue')); fig.write(290, 282, near(f(), 1) ? 'w does not change' : f() > 1 ? 'w grows without end' : 'w goes to the true value 0', mid(f() > 1 + 1e-9 ? 'pink' : 'blue')); fig.write(290, 306, 'orange: the true value', mid('orange'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [d(), c()],
        targets: [
          { goal: 'Make $w$ grow without end.', setup: start(10, 18), check: () => f() > 1 + 1e-9 || 'it does not grow.', hint: 'Learn nearly always at the first place.', why: 'At the first place one moves $w$ towards $\\gamma\\cdot2w$, which is larger. But then $2w$ grows too, twice as fast. Nobody corrects this if one hardly learns at the second place.' },
          { goal: 'Learn only at the first place ($100\\,\\%$), and let $w$ go to $0$.', setup: start(20, 18), check: () => (d() !== 1 ? 'you also learn at the second place.' : f() < 1 - 1e-9 || 'it does not go to $0$.'), hint: 'Change the other slider.', why: 'With $\\gamma\\lt\\frac12$ the aim $2\\gamma w$ is smaller than $w$. But then the future hardly counts.' },
          { goal: 'Learn as one travels, $50\\,\\%$ at each place, and make $w$ grow.', setup: start(10, 14), impossible: true, check: () => (d() !== 0.5 ? 'this is another part.' : f() > 1 + 1e-9 || 'it does not grow.'), why: 'Who really travels is at both places equally often. Then the second place corrects what the first one spoils. The theorem below says that this is always so.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What a baseline does.
  base: {
    height: 324,
    desc: 'To the right the number b, upwards the push of one trial. The green line is for the first action, the violet one for the second. The dashed line is their mean.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-1.2, 20], [-13, 13], 50, 20), s = fig.control('ba-b', 0), o = fig.control('ba-b-v'); let k = '2'; const p = () => +k / 4, b = () => +s.value / 2, g1 = (x = b()) => (10 - x) * (1 - p()), g2 = (x = b()) => -(12 - x) * p(), m = () => p() * g1() + (1 - p()) * g2(), v = () => p() * (1 - p()) * (g1() - g2()) ** 2, change = () => { goals.update(); draw(); }, show = fig.choice('ba-p', () => k, (/** @type {string} */ x) => { k = x; change(); }); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o.textContent = num(b()); C.frame([], [-5, 5]); C.line([[0, 0], [20, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); C.line([[0, m()], [20, m()]], { stroke: paint('orange'), 'stroke-width': 1.8, 'stroke-dasharray': '7 4' }); C.line([[0, g1(0)], [20, g1(20)]], { stroke: paint('green'), 'stroke-width': 2 }); C.line([[0, g2(0)], [20, g2(20)]], { stroke: paint('violet'), 'stroke-width': 2 }); C.dot([b(), g1()], 7, paint('green')); C.dot([b(), g2()], 7, paint('violet')); C.names('b', 'push', [-5, 0, 5]);
        fig.write(290, 258, `first action: ${num(g1())}, second: ${num(g2())}`, mid('ink')); fig.write(290, 282, `mean of the push: ${num(m(), 3)}`, mid('orange')); fig.write(290, 306, `variance of the push: ${num(v())}`, mid('ink'));
      }
      const start = (/** @type {string} */ x, /** @type {number} */ y) => () => { k = x; s.value = y; };
      const goals = fig.goals({
        state: () => [k, b()],
        targets: [
          { goal: 'Both actions have the chance $\\frac12$. Find $b$ so that each single trial pushes in the right direction.', setup: start('2', 0), check: () => (k !== '2' ? 'the chances are not $\\frac12$.' : (g1() < 0 && g2() < 0) || `the pushes are $${tex(g1())}$ and $${tex(g2())}$.`), hint: 'The first action is the worse one. So its chance should always go down.', why: 'With $b$ between $10$ and $12$ the first action is worse than expected and the second better than expected. Each trial says the right thing. With $b=0$ each win speaks for the action that was taken, also for the bad one.' },
          { goal: 'The first action has the chance $\\frac14$. Make the variance $0$.', setup: start('1', 0), check: () => (k !== '1' ? 'the first action has another chance.' : near(v(), 0) || `the variance is $${tex(v())}$.`), hint: 'The two lines must meet.', why: 'At $b=10.5$. This is $\\frac34\\cdot10+\\frac14\\cdot12$. For two actions there is always such a point. In general one takes for $b$ the value of the place, which is often nearly as good.' },
          { goal: 'Both actions have the chance $\\frac12$. Change the mean of the push by moving $b$.', setup: start('2', 10), impossible: true, check: () => (k !== '2' ? 'the chances are not $\\frac12$.' : !near(m(), -0.5) || 'the mean is $-0.5$, as before.'), why: 'A number $b$ that does not depend on the action adds the same amount for both. On average the changes of the chances cancel, because the chances always have the sum $1$. So $b$ is free, and one uses it to make the variance small.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};

/** @param {Map<any, any>} m @param {any} k @param {() => any} f */
function memo(m, k, f) { if (!m.has(k)) m.set(k, f()); return m.get(k); }
