// ABOUTME: The figures of the page on Markov decision processes: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/decision-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.
// All figures but the last use the same machine: it is good, worn or broken.

import { bold, lines, mid, near, num, paint, plot, tex, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {{ g: string, w: string }} Policy  what to do with a good and with a worn machine; a broken one is always repaired */
/** @typedef {{ g: number, w: number, b: number }} Values */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The income of a step. @param {string} s @param {string} a @param {number} [d] what the repair of a broken machine costs */
export const income = (s, a, d = 5) => (a === 'rest' ? 0 : a === 'repair' ? (s === 'b' ? -d : -1) : s === 'g' ? 4 : 2);
/** Where the machine goes; `lucky` says how the chance of one half falls. @param {string} s @param {string} a @param {boolean} lucky */
export const next = (s, a, lucky) => (a !== 'run' ? 'g' : s === 'g' ? (lucky ? 'g' : 'w') : lucky ? 'w' : 'b');
/** The value of an action if the values afterwards are V. @param {string} s @param {string} a @param {Values} V @param {number} y the discount factor @param {number} [d] */
export const worth = (s, a, V, y, d = 5) => income(s, a, d) + (a !== 'run' ? y * V.g : (y * (s === 'g' ? V.g + V.w : V.w + V.b)) / 2);
/** The exact values of a policy. @param {Policy} p @param {number} y @param {number} [d] @returns {Values} */
export function values(p, y, d = 5) {
  // V_w = m + n V_g, from the equation of the worn machine with V_b = −d + y V_g.
  const [m, n] = p.w === 'repair' ? [-1, y] : [(2 - (y * d) / 2) / (1 - y / 2), (y * y) / 2 / (1 - y / 2)], g = p.g === 'rest' ? 0 : (4 + (y * m) / 2) / (1 - y / 2 - (y * n) / 2);
  return { g, w: m + n * g, b: -d + y * g };
}
/** One step of value iteration. @param {Values} V @param {number} y @returns {Values} */
export const backup = (V, y) => ({ g: Math.max(worth('g', 'run', V, y), worth('g', 'rest', V, y)), w: Math.max(worth('w', 'run', V, y), worth('w', 'repair', V, y)), b: worth('b', 'repair', V, y) });
/** The best action for each state if the values afterwards are those of p; an action changes only if the new one is better. @param {Policy} p @param {number} y @returns {Policy} */
export function improve(p, y) {
  const V = values(p, y), pick = (/** @type {string} */ s, /** @type {string} */ old, /** @type {string} */ other) => (worth(s, other, V, y) > worth(s, old, V, y) + 1e-9 ? other : old);
  return { g: pick('g', p.g, p.g === 'run' ? 'rest' : 'run'), w: pick('w', p.w, p.w === 'run' ? 'repair' : 'run') };
}
/** The best values, for the factor y. @param {number} y */
export const best = (y) => { const a = values({ g: 'run', w: 'run' }, y), b = values({ g: 'run', w: 'repair' }, y); return a.w > b.w ? a : b; };
/** The largest distance of the values after k steps of value iteration from the best ones, for a start with the same number c in all states. @param {number} y @param {number} c @param {number} n */
export function errors(y, c, n) { const s = best(y); let V = { g: c, w: c, b: c }; const out = []; for (let k = 0; k <= n; k++) { out.push(Math.max(Math.abs(V.g - s.g), Math.abs(V.w - s.w), Math.abs(V.b - s.b))); V = backup(V, y); } return out; }
export const LUCK = /** @type {Record<string, string>} */ ({ a: '1100101101', b: '0010010010', c: '1001010001' });

// ---- figures ----

const NAME = /** @type {Record<string, string>} */ ({ g: 'good', w: 'worn', b: 'broken' }), SPOT = /** @type {Record<string, Pt>} */ ({ g: [-3.4, 2.6], w: [3.4, 2.6], b: [0, -2.7] });
const HUE = /** @type {Record<string, string>} */ ({ g: 'green', w: 'yellow', b: 'pink' });
const triple = (/** @type {Values} */ V, k = 2) => `${num(V.g, k)}, ${num(V.w, k)}, ${num(V.b, k)}`;

export const FIGURES = {
  // Ten steps with the machine.
  machine: {
    height: 290, last: 238,
    desc: 'Three circles for the states good, worn and broken, with arrows for the steps that are possible. The state now is filled, and the last step is a strong arrow.',
    draw(fig) {
      const V = view(fig, 145, 140, 22, [0, 0], 6, 5.6); let luck = 'a', s = 'g', t = 0, sum = 0, broke = false, did = '', said = 'the machine is new', /** @type {string[]} */ way = []; const change = () => { goals.update(); draw(); };
      const start = (l = luck) => () => { luck = l; s = 'g'; t = 0; sum = 0; broke = false; said = 'the machine is new'; way = []; }, show = fig.choice('ma-l', () => luck, (/** @type {string} */ x) => { start(x)(); change(); });
      fig.press('ma-a', (/** @type {string} */ a) => {
        if (a === 'new') start()(); else if (t === 10) said = 'ten steps are over: start again'; else if (s === 'b' && a !== 'repair') said = `a broken machine cannot ${a}`; else if (s === 'g' && a === 'repair') said = 'a good machine needs no repair'; else if (s === 'w' && a === 'rest') said = 'here only a good machine can rest';
        else { const to = next(s, a, LUCK[luck][t] === '1'), r = income(s, a); said = `${a}: ${r > 0 ? '+' : ''}${num(r)}, then ${NAME[to]}`; way = [s, to]; did = a; sum += r; s = to; t++; broke ||= s === 'b'; }
        change();
      });
      function draw() {
        fig.clear(); show(); V.P.path([[-6, -5.6], [6, -5.6], [6, 5.6], [-6, 5.6]], { close: 1, fill: 'var(--inset)', stroke: paint('line') });
        const link = (/** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ side) => { const [p, q] = [SPOT[a], SPOT[b]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = /** @type {Pt} */ ([(q[0] - p[0]) / l, (q[1] - p[1]) / l]), o = /** @type {Pt} */ ([-e[1] * side, e[0] * side]), on = way[0] === a && way[1] === b; V.arrow([p[0] + 1.6 * e[0] + o[0], p[1] + 1.6 * e[1] + o[1]], [e[0] * (l - 3.2), e[1] * (l - 3.2)], on ? 'blue' : 'mute'); };
        const loop = (/** @type {string} */ a, /** @type {Pt} */ d) => { const [x, y] = SPOT[a], on = way[0] === a && way[1] === a, zs = Array.from({ length: 41 }, (_, i) => { const w = -2.2 + (i * 4.4) / 40; return /** @type {Pt} */ ([x + d[0] * (1.75 + 0.75 * Math.cos(w)) + 0.75 * Math.sin(w) * d[1], y + d[1] * (1.75 + 0.75 * Math.cos(w)) - 0.75 * Math.sin(w) * d[0]]); }); V.path(zs, { stroke: paint(on ? 'blue' : 'mute'), 'stroke-width': on ? 4 : 2 }); };
        link('g', 'w', 0.45); link('w', 'g', 0.45); link('w', 'b', 0.35); link('b', 'g', 0.35); loop('g', [0, 1]); loop('w', [0, 1]);
        for (const k of ['g', 'w', 'b']) { V.dot(SPOT[k], 30, HUE[k], { fill: k === s ? `color-mix(in srgb, ${paint(HUE[k])} 35%, var(--panel))` : 'var(--panel)', stroke: paint(HUE[k]), 'stroke-width': k === s ? 4 : 2 }); V.P.text(V.at(SPOT[k]), NAME[k], { fill: paint('ink'), 'font-size': 14 }, 0, 5); }
        const l = lines(fig, 312); l(46, `step ${t} of 10`); l(70, `total income ${num(sum)}`, bold('blue')); l(118, `the machine is ${NAME[s]}`, bold(HUE[s])); l(166, said); l(214, broke ? 'it was broken at least once' : 'it was never broken', { ...bold('mute'), 'font-weight': 400 });
      }
      const goals = fig.goals({
        state: () => [luck, t, sum, s, broke],
        targets: [
          { goal: 'Take the first series of chances. Have a total income of at least $25$ after ten steps.', setup: start('a'), check: () => (luck !== 'a' ? 'this is another series.' : t < 10 ? `only $${t}$ of ten steps are done.` : sum >= 25 || `the total is $${tex(sum)}$.`), hint: 'A repair of the worn machine costs $1$. What does the broken one cost?', why: 'One good rule is: run the machine when it is good, and repair it as soon as it is worn. This gives $25$ here.' },
          { goal: 'Let the machine break at least once, and still have at least $15$ after ten steps.', setup: start('a'), check: () => (!broke ? 'it was never broken.' : t < 10 ? `only $${t}$ of ten steps are done.` : sum >= 15 || `the total is $${tex(sum)}$.`), hint: 'Let it break once, and be careful in all other steps.', why: 'One repair for $5$ is not the end. What matters is the whole sum, not a single bad step.' },
          { goal: 'Bring the machine from worn to good without a repair.', setup: start('b'), impossible: true, check: () => (way[0] === 'w' && way[1] === 'g' && did !== 'repair') || 'this has not happened.', why: 'From the state “worn” the action “run” leads only to “worn” or “broken”. The model says which steps are possible, and luck cannot change that.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The values of a fixed policy.
  value: {
    height: 290, last: 238,
    desc: 'Three bars: the values of the good, the worn and the broken machine for a rule that the reader chooses.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 250, [0, 3], [-10, 32]), q = fig.control('va-y', 10), qo = fig.control('va-y-v'); let g = 'run', w = 'run'; const y = () => +q.value / 20, change = () => { goals.update(); draw(); }, showG = fig.choice('va-g', () => g, (/** @type {string} */ x) => { g = x; change(); }), showW = fig.choice('va-w', () => w, (/** @type {string} */ x) => { w = x; change(); }); q.addEventListener('input', change); const F = () => values({ g, w }, y());
      function draw() {
        fig.clear(); showG(); showW(); qo.textContent = num(y()); const f = F(); C.frame([], [0, 10, 20]);
        for (const [i, k] of /** @type {[number, 'g' | 'w' | 'b'][]} */ ([[0, 'g'], [1, 'w'], [2, 'b']])) { C.line([[i + 0.2, 0], [i + 0.8, 0], [i + 0.8, f[k]], [i + 0.2, f[k]]], { close: 1, fill: `color-mix(in srgb, ${paint(HUE[k])} 45%, transparent)`, stroke: paint(HUE[k]), 'stroke-width': 2 }); C.small([i + 0.5, -10], NAME[k], 0, -6); }
        C.names('', 'value', [10, 20]);
        const l = lines(fig, 312), a = (/** @type {number} */ x) => num(x); l(46, `good: ${a(f.g)}`, bold('green')); l(70, `worn: ${a(f.w)}`, bold('yellow')); l(94, `broken: ${a(f.b)}`, bold('pink')); l(142, 'check for worn:'); l(166, w === 'run' ? `2 + ${a(y())} · (${a(f.w)} ${f.b < 0 ? '−' : '+'} ${a(Math.abs(f.b))}) / 2` : `−1 + ${a(y())} · ${a(f.g)}`, bold('blue')); l(190, `= ${a(worth('w', w, f, y()))}`, bold('blue'));
      }
      const start = (/** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ c) => () => { g = a; w = b; q.value = c; };
      const goals = fig.goals({
        state: () => [g, w, y()],
        targets: [
          { goal: 'Make the value of the good machine exactly $6$.', setup: start('run', 'repair', 4), check: () => near(F().g, 6, 1e-9) || `it is $${tex(F().g)}$.`, hint: 'The good machine must run. Change only $\\gamma$.', why: 'For $\\gamma=\\frac12$ the values are $6$, $2$ and $-2$. It does not even matter here whether you repair the worn machine. In section 3 we see why.' },
          { goal: 'Make the value of the worn machine negative, although it runs and brings $2$ at once.', setup: start('run', 'run', 10), check: () => (w !== 'run' ? 'the worn machine does not run.' : F().w < 0 || `the value is $${tex(F().w)}$.`), hint: 'After the income comes the danger of a repair. When is there nothing good afterwards?', why: 'If the good machine only rests, then nothing good comes after the repair for $5$. If the future counts enough, the danger weighs more than the $2$.' },
          { goal: 'Make the broken machine worth more than the good one.', setup: start('rest', 'run', 18), impossible: true, check: () => F().b > F().g || `$${tex(F().b)}$ is not more than $${tex(F().g)}$.`, why: 'The broken machine costs $5$ and is good one step later. So its value is $-5+\\gamma V(\\text{good})$. The value of the good machine is never negative here, so this is less.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two rules for the worn machine, for every discount factor.
  change: {
    height: 324,
    desc: 'Two curves over the discount factor: what a worn machine is worth on average per step if it runs and if it is repaired. The curves cross.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 0.95], [-1.5, 4.3], 60, 24), q = fig.control('ch-y', 6), e = fig.control('ch-d', 5), qo = fig.control('ch-y-v'), eo = fig.control('ch-d-v'), y = () => +q.value / 20, d = () => +e.value, change = () => { goals.update(); draw(); }; for (const i of [q, e]) i.addEventListener('input', change);
      const run = (x = y()) => values({ g: 'run', w: 'run' }, x, d()).w, fix = (x = y()) => values({ g: 'run', w: 'repair' }, x, d()).w;
      function draw() {
        fig.clear(); qo.textContent = num(y()); eo.textContent = num(d()); C.frame([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], [-1, 0, 1, 2, 3]); C.path([[y(), -1.5], [y(), 3.2]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
        C.graph((x) => (1 - x) * run(x), { stroke: paint('yellow'), 'stroke-width': 3 }); C.graph((x) => (1 - x) * fix(x), { stroke: paint('blue'), 'stroke-width': 3 }); C.dot([y(), (1 - y()) * run()], 6, paint('yellow')); C.dot([y(), (1 - y()) * fix()], 6, paint('blue'));
        C.names('discount factor γ', '(1 − γ) · value of worn', [-1, 1, 2, 3]);
        fig.write(290, 258, `always run it: ${num(run(), 3)}`, mid('yellow')); fig.write(290, 282, `always repair it: ${num(fix(), 3)}`, mid('blue')); fig.write(290, 306, near(run(), fix(), 1e-9) ? 'both are equally good' : run() > fix() ? 'to run it is better' : 'to repair it is better');
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { q.value = a; e.value = b; };
      const goals = fig.goals({
        state: () => [y(), d()],
        targets: [
          { goal: 'Let the repair of the broken machine cost $5$. Find the $\\gamma$ for which both rules are equally good.', setup: start(3, 5), check: () => (d() !== 5 ? 'the repair does not cost $5$.' : near(run(), fix(), 1e-9) || `the difference is $${tex(Math.abs(run() - fix()), 3)}$.`), hint: 'Go to the point where the curves cross.', why: 'At $\\gamma=\\frac12$ both values are $2$. Below, the income of today wins. Above, the good state of tomorrow wins.' },
          { goal: 'Take $\\gamma=0.4$. Make the repair of the worn machine the better rule.', setup: start(8, 5), check: () => (!near(y(), 0.4) ? 'this is another $\\gamma$.' : fix() > run() + 1e-9 || 'to run it is better.'), hint: 'What makes it more dangerous to go on with a worn machine?', why: 'If a broken machine is expensive, then even an impatient owner repairs in time. From a cost of $8$ on, this happens at $\\gamma=0.4$.' },
          { goal: 'Take $\\gamma=0$. Make the repair of the worn machine the better rule.', setup: start(0, 5), impossible: true, check: () => (y() !== 0 ? '$\\gamma$ is not $0$.' : fix() > run() + 1e-9 || `$${tex(fix())}$ is not better than $${tex(run())}$.`), why: 'For $\\gamma=0$ only the income of the first step counts, $2$ or $-1$. All later costs are multiplied by $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How fast value iteration comes near.
  steps: {
    height: 324,
    desc: 'Dots show the largest error of the values after each step of the iteration. A dashed curve above them is the bound that the theorem gives.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 20], [-9, 38], 46, 26), q = fig.control('st-k', 0), qo = fig.control('st-k-v'); let u = 'far', c = 'zero'; const y = () => (u === 'far' ? 0.9 : 0.5), k = () => +q.value, from = () => (c === 'zero' ? 0 : 30), E = () => errors(y(), from(), 20), change = () => { goals.update(); draw(); }, showU = fig.choice('st-u', () => u, (/** @type {string} */ x) => { u = x; change(); }), showC = fig.choice('st-c', () => c, (/** @type {string} */ x) => { c = x; change(); }); q.addEventListener('input', change); const bound = () => y() ** k() * E()[0];
      function draw() {
        fig.clear(); showU(); showC(); qo.textContent = String(k()); const e = E(); C.frame([5, 10, 15, 20], [0, 10, 20, 30]); C.graph((x) => y() ** x * e[0], { stroke: paint('orange'), 'stroke-width': 2, 'stroke-dasharray': '5 4' }); for (const [i, v] of e.entries()) C.dot([i, v], i === k() ? 8 : 4, paint(i === k() ? 'yellow' : 'blue')); C.names('steps k', 'largest error', [10, 20, 30]);
        fig.write(290, 258, `after ${k()} ${k() === 1 ? 'step' : 'steps'}: error ${num(e[k()], 3)}`, mid('yellow')); fig.write(290, 282, `bound ${num(bound(), 3)}`, mid('orange')); fig.write(290, 306, k() ? `error now : error before = ${num(e[k()] / e[k() - 1], 3)}` : 'this is the start', mid('blue'));
      }
      const start = (/** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ n) => () => { u = a; c = b; q.value = n; }, now = () => `the error is $${tex(E()[k()], 3)}$.`;
      const goals = fig.goals({
        state: () => [u, c, k()],
        targets: [
          { goal: 'Take $\\gamma=0.9$ and start with $0$. How many steps make the error smaller than $5$? Find the smallest number.', setup: start('far', 'zero', 0), check: () => (u !== 'far' || c !== 'zero' ? 'this is another iteration.' : E()[k()] >= 5 ? now() : E()[k() - 1] >= 5 || 'fewer steps are enough.'), hint: 'Follow the blue dots until they are below $5$.', why: 'The bound only promises this after $16$ steps. The bound is safe, but it is not exact.' },
          { goal: 'Find an iteration and a step after the start at which the error is exactly equal to the bound.', setup: start('far', 'high', 3), check: () => (k() === 0 ? 'this is the start.' : near(E()[k()], bound(), 1e-9) || `the error is $${tex(E()[k()], 3)}$, the bound is $${tex(bound(), 3)}$.`), hint: 'Try the other start, and look at the first steps.', why: 'After the first step from $0$ the largest error is that of the broken machine. It has only one action, and that leads surely to the good state, which had the largest error before. So the number $\\gamma$ in the theorem cannot be made smaller.' },
          { goal: 'Find a step at which the error is larger than the bound.', setup: start('near', 'zero', 1), impossible: true, check: () => E()[k()] > bound() + 1e-9 || `the error is $${tex(E()[k()], 3)}$, the bound is $${tex(bound(), 3)}$.`, why: 'Each step makes the largest error at least by the factor $\\gamma$ smaller, for every start. This is the theorem below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Better and better policies.
  improve: {
    height: 290, last: 214,
    desc: 'Four boxes for the four policies, each with its three values. The policy now is marked, and arrows show the improvements so far.',
    draw(fig) {
      const V = view(fig, 145, 140, 44, [0, 0], 3, 2.7), q = fig.control('im-y', 18), qo = fig.control('im-y-v'), ALL = /** @type {Record<string, Policy>} */ ({ a: { g: 'rest', w: 'run' }, b: { g: 'run', w: 'run' }, c: { g: 'rest', w: 'repair' }, d: { g: 'run', w: 'repair' } }), AT = /** @type {Record<string, Pt>} */ ({ a: [-1.5, 1.35], b: [1.5, 1.35], c: [-1.5, -1.35], d: [1.5, -1.35] }); let p = 'a', /** @type {string[]} */ way = ['a'], said = 'press “improve”'; const y = () => +q.value / 20, change = () => { goals.update(); draw(); };
      const key = (/** @type {Policy} */ z) => Object.keys(ALL).find((k) => ALL[k].g === z.g && ALL[k].w === z.w) ?? 'a', better = () => key(improve(ALL[p], y())), reset = (/** @type {string} */ x) => { p = x; way = [x]; said = 'press “improve”'; };
      const show = fig.choice('im-p', () => p, (/** @type {string} */ x) => { reset(x); change(); }); fig.press('im-go', () => { const z = better(); if (z === p) said = 'no change: no action is better'; else { p = z; way.push(z); said = `improvement number ${way.length - 1}`; } change(); }); q.addEventListener('input', () => { reset(way[0]); change(); });
      function draw() {
        fig.clear(); show(); qo.textContent = num(y()); V.P.path([[-3, -2.7], [3, -2.7], [3, 2.7], [-3, 2.7]], { close: 1, fill: 'var(--inset)', stroke: paint('line') });
        for (const k of 'abcd') { const [x, z] = AT[k], f = values(ALL[k], y()), on = k === p, small = { fill: paint('ink'), 'font-size': 13 }; V.region([[x - 1.35, z - 0.95], [x + 1.35, z - 0.95], [x + 1.35, z + 0.95], [x - 1.35, z + 0.95]], { fill: on ? wash('yellow', 16) : 'var(--panel)', stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 3 : 1.5 }); V.P.text([x, z], `good: ${ALL[k].g}`, small, 0, -17); V.P.text([x, z], `worn: ${ALL[k].w}`, small, 0, 3); V.P.text([x, z], triple(f, 1), { ...small, fill: paint('mute') }, 0, 25); }
        for (let i = 1; i < way.length; i++) { const [a, b] = [AT[way[i - 1]], AT[way[i]]], dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]), u = dx && dy ? 0 : 1; V.arrow([a[0] + dx * (u ? 1.2 : 1.15), a[1] + dy * (u ? 0.8 : 0.75)], [dx * (u ? 0.65 : 0.45), dy * (u ? 1.1 : 0.95)], 'blue'); }
        const f = values(ALL[p], y()), l = lines(fig, 312); l(46, 'values of this policy', bold('yellow')); l(70, `good ${num(f.g)}`); l(94, `worn ${num(f.w)}`); l(118, `broken ${num(f.b)}`); l(166, said, bold('blue')); l(190, `improvements so far: ${way.length - 1}`);
      }
      const start = (/** @type {string} */ a, /** @type {number} */ b) => () => { q.value = b; reset(a); }, end = () => better() === p;
      const top = () => { const s = best(y()), f = values(ALL[p], y()); return near(s.g, f.g, 1e-9) && near(s.w, f.w, 1e-9); };
      const goals = fig.goals({
        state: () => [p, way.length, y()],
        targets: [
          { goal: 'Take $\\gamma=0.9$ and start with the policy “good: rest, worn: run”. Improve it until nothing changes any more.', setup: start('a', 18), check: () => (!near(y(), 0.9) ? 'this is another $\\gamma$.' : way[0] !== 'a' ? 'this is another start.' : end() || 'it can still be improved.'), hint: 'Press “improve” several times.', why: 'After two improvements we are at the best policy. First the good machine starts to run. Only then is it worth something to get a good machine back by a repair.' },
          { goal: 'Start with the same policy, but choose $\\gamma$ so that one improvement is enough.', setup: start('a', 18), check: () => (way[0] !== 'a' ? 'this is another start.' : way.length !== 2 ? `there were $${way.length - 1}$ improvements.` : end() || 'it can still be improved.'), hint: 'For which $\\gamma$ is it best to run the worn machine too?', why: 'For $\\gamma\\le\\frac12$ no policy is better than to run the machine in both states. So after the first improvement nothing changes.' },
          { goal: 'Find a $\\gamma$ and a policy that “improve” does not change, although another policy has a larger value somewhere.', setup: start('b', 6), impossible: true, check: () => (!end() ? '“improve” changes this policy.' : !top() || 'this policy is a best one.'), why: 'If no single action can be improved, then the values satisfy the equation of section 3, and only the best values do that. So the method cannot get stuck.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A small income in each step or a large one later.
  late: {
    height: 324,
    desc: 'Two curves over time. One grows step by step to the value of a small income for ever, the other one jumps once, when a large income comes.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 40], [-5.5, 27.5]), q = fig.control('la-y', 90), e = fig.control('la-n', 3), qo = fig.control('la-y-v'), eo = fig.control('la-n-v'), y = () => +q.value / 100, n = () => +e.value, one = () => 1 / (1 - y()), two = () => 20 * y() ** n(), change = () => { goals.update(); draw(); }; for (const i of [q, e]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); qo.textContent = num(y()); eo.textContent = num(n()); C.frame([10, 20, 30, 40], [0, 10, 20]); C.path([[0, one()], [40, one()]], { stroke: paint('blue'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
        /** @type {Pt[]} */ const zs = []; for (let t = 0, s = 0; t <= 40; t++) { zs.push([t, s]); s += y() ** t; zs.push([t, s]); } C.path(zs, { stroke: paint('blue'), 'stroke-width': 2.5 }); C.path([[0, 0], [n(), 0], [n(), two()], [40, two()]], { stroke: paint('pink'), 'stroke-width': 2.5 }); C.names('step', 'sum so far', [10, 20]);
        fig.write(290, 258, `1 in every step, for ever: ${num(one())}`, mid('blue')); fig.write(290, 282, `20 once, in step ${n()}: ${num(two())}`, mid('pink')); fig.write(290, 306, near(one(), two(), 1e-9) ? 'both are equally good' : one() > two() ? 'the steady income is better' : 'the late income is better');
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { q.value = a; e.value = b; };
      const goals = fig.goals({
        state: () => [y(), n()],
        targets: [
          { goal: 'Take $\\gamma=0.9$. How late can the $20$ come and still be better? Find the largest step.', setup: start(90, 3), check: () => (!near(y(), 0.9) ? 'this is another $\\gamma$.' : two() <= one() ? 'the steady income is better.' : 20 * y() ** (n() + 1) <= one() || 'it can come even later.'), hint: 'Compare $20\\cdot0.9^n$ with $10$.', why: 'We have $0.9^6\\approx0.53$ and $0.9^7\\approx0.48$. So an income in step $6$ still counts more than half.' },
          { goal: 'Let the $20$ come in step $3$. Find a $\\gamma$ above $0.5$ for which the steady income is better.', setup: start(80, 3), check: () => (n() !== 3 ? 'this is another step.' : y() <= 0.5 ? '$\\gamma$ is not above $0.5$.' : one() > two() || 'the late income is better.'), hint: 'What does somebody with a lot of patience prefer?', why: 'For $\\gamma$ near $1$ the income of $1$ for ever has a very large value. A single $20$ can never be worth more than $20$.' },
          { goal: 'Let the $20$ come in step $10$. Find a $\\gamma$ for which the late income is better.', setup: start(90, 10), impossible: true, check: () => (n() !== 10 ? 'this is another step.' : two() > one() || `$${tex(two())}$ is not more than $${tex(one())}$.`), why: 'We would need $20\\gamma^{10}(1-\\gamma)\\gt1$. The left side is largest at $\\gamma=\\frac{10}{11}$, and there it is only about $0.70$. For a small $\\gamma$ the $20$ comes too late, and for a large one the steady income is worth too much.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
