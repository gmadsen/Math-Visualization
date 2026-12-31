// ABOUTME: The figures of the page on game theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/payoff-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The points of both players for the rows 1, 2, 3 and the columns A, B, C. */
export const GAME = [[[4, 1], [1, 3], [5, 2]], [[3, 2], [2, 4], [1, 3]], [[1, 5], [0, 1], [0, 0]]];
/** Is the row or column k strictly worse than another one that is left? @param {string[]} gone @param {string} k */
export function worse(gone, k) {
  const R = [0, 1, 2].filter((i) => !gone.includes(String(i + 1))), C = [0, 1, 2].filter((i) => !gone.includes('ABC'[i])), r = '123'.indexOf(k), c = 'ABC'.indexOf(k);
  return r >= 0 ? R.some((i) => i !== r && C.every((j) => GAME[i][j][0] > GAME[r][j][0])) : C.some((j) => j !== c && R.every((i) => GAME[i][j][1] > GAME[i][c][1]));
}
/** Three games with two choices each: the points of player 1 and of player 2, row by row. @type {Record<string, [number[], number[]]>} */
export const SQUARE = { date: [[3, 0, 0, 2], [2, 0, 0, 3]], coins: [[1, -1, -1, 1], [-1, 1, 1, -1]], crime: [[3, 0, 5, 1], [3, 5, 0, 1]] };
export const pay = (/** @type {number[]} */ m, /** @type {number} */ p, /** @type {number} */ q) => p * (q * m[0] + (1 - q) * m[1]) + (1 - p) * (q * m[2] + (1 - q) * m[3]);
/** What each player could win by another choice. @param {string} g @param {number} p @param {number} q @returns {Pt} */
export const regret = (g, p, q) => { const [a, b] = SQUARE[g]; return [Math.max(pay(a, 1, q), pay(a, 0, q)) - pay(a, p, q), Math.max(pay(b, p, 1), pay(b, p, 0)) - pay(b, p, q)]; };
/** The chance of a goal in percent: the shooter goes left with the chance p, the keeper with the chance q. */
export const KICK = [25, 85, 95, 55];
export const floor = (/** @type {number} */ p) => Math.min(pay(KICK, p, 1), pay(KICK, p, 0));
export const roof = (/** @type {number} */ q) => Math.max(pay(KICK, 1, q), pay(KICK, 0, q));
/** What each group can earn alone: 1, 2, 3, then 12, 13, 23, 123. @type {Record<string, number[]>} */
export const GROUPS = { band: [2, 2, 0, 8, 8, 6, 12], gloves: [0, 0, 0, 0, 12, 12, 12], vote: [0, 0, 0, 12, 12, 12, 12] };
export const NAMES = ['1', '2', '3', '12', '13', '23', '123'];
/** The value of Shapley: the mean of what each player adds, over all six orders. @param {number[]} v */
export function shapley(v) { const w = (/** @type {number[]} */ s) => (s.length ? v[NAMES.indexOf([...s].sort().join(''))] : 0), out = [0, 0, 0]; for (const o of [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]) o.forEach((k, i) => { out[k - 1] += (w(o.slice(0, i + 1)) - w(o.slice(0, i))) / 6; }); return out; }
/** My gain in an auction if the thing is worth 6 to me: I win if my bid b is higher than the other bid r. @param {string} rule @param {number} b @param {number} r */
export const gain = (rule, b, r) => (b <= r ? 0 : rule === 'own' ? 6 - b : 6 - r);

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Strike out rows and columns that are worse than others.
  strike: {
    height: 290, last: 238,
    desc: 'A table with three rows and three columns. In each cell stand the points of player 1 in blue and of player 2 in orange. Rows and columns that were struck out are pale.',
    draw(fig) {
      const V = view(fig, 145, 140, 50, [0, 0], 2.64, 2.3); /** @type {string[]} */ let G = []; let last = ''; const change = () => { goals.update(); draw(); }, press = (/** @type {string} */ k) => { if (G.includes(k)) { G = []; last = 'all'; } else if (worse(G, k)) { G = [...G, k]; last = ''; } else last = k; change(); };
      const at = (/** @type {number} */ r, /** @type {number} */ c) => /** @type {Pt} */ ([-0.95 + 1.3 * c, 0.85 - 1.05 * r]), box = (/** @type {Pt} */ [x, y], a = 0.58, b = 0.45) => /** @type {Pt[]} */ ([[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]]), left = () => { const r = [0, 1, 2].filter((i) => !G.includes(String(i + 1))), c = [0, 1, 2].filter((i) => !G.includes('ABC'[i])); return r.length === 1 && c.length === 1 ? `${r[0] + 1}${'ABC'[c[0]]}` : ''; };
      function draw() {
        fig.clear(); V.region([[-2.64, -2.3], [2.64, -2.3], [2.64, 2.3], [-2.64, 2.3]], { fill: 'var(--inset)', stroke: paint('line') });
        for (let i = 0; i < 3; i++) for (const [k, z, a, c] of /** @type {[string, Pt, number, string][]} */ ([[String(i + 1), [-2.1, at(i, 0)[1]], 0.38, 'blue'], ['ABC'[i], [at(0, i)[0], 1.75], 0.58, 'orange']])) { const on = G.includes(k), b = box(z, a, a === 0.38 ? 0.45 : 0.36); V.region(b, { fill: on ? 'none' : 'var(--panel)', stroke: paint(on ? 'line' : c), 'stroke-width': 1.5 }); V.P.tap(k, `${a === 0.38 ? 'row' : 'column'} ${k}`, on, b, () => press(k)); V.P.text(V.at(z), k, { ...THICK, fill: paint(on ? 'mute' : c) }, 0, 5); }
        GAME.forEach((r, i) => r.forEach(([a, b], j) => { const off = G.includes(String(i + 1)) || G.includes('ABC'[j]), z = at(i, j), one = left() === `${i + 1}${'ABC'[j]}`; V.region(box(z), { fill: off ? 'none' : 'var(--panel)', stroke: paint(one ? 'green' : 'line'), 'stroke-width': one ? 3 : 1 }); if (off) return; V.P.text(V.at(z), String(a), { ...THICK, fill: paint('blue') }, -13, 5); V.P.text(V.at(z), String(b), { ...THICK, fill: paint('orange') }, 13, 5); }));
        const l = lines(fig, 312); l(46, 'blue: points of player 1', bold('blue')); l(70, 'orange: points of player 2', bold('orange')); l(118, G.length ? `struck out: ${G.join(', ')}` : 'nothing is struck out yet', bold('ink')); if (left()) l(166, `left: row ${left()[0]}, column ${left()[1]}`, bold('green')); else if (last === 'all') l(166, 'everything is back'); else if (last) { l(166, `${'123'.includes(last) ? 'row' : 'column'} ${last} stays: no other one`, bold('pink')); l(190, 'is better in every case', bold('pink')); } else l(166, 'press a row or a column'); if (G.length) l(238, 'press a pale one to start again');
      }
      const start = (/** @type {string[]} */ g = []) => () => { G = [...g]; last = ''; };
      const goals = fig.goals({
        state: () => G,
        targets: [
          { goal: 'Strike out rows and columns until one cell is left.', setup: start(), check: () => !!left() || `$${G.length}$ of $4$ are struck out.`, hint: 'Compare two rows by the blue numbers and two columns by the orange numbers.', why: 'Row 2 and column B are left. Each step is safe: nobody would choose what is worse in every case. But player 2 must know that player 1 thinks in this way, and so on.' },
          { goal: 'Begin with a column, and strike out until one cell is left.', setup: start(['3']), check: () => (!G.length ? 'nothing is struck out.' : '123'.includes(G[0]) ? 'you began with a row.' : !!left() || 'more than one cell is left.'), hint: 'Press a pale row or column to start again. Then compare B and C.', why: 'In another order we come to the same cell. This is always so, if we strike out only what is worse in <em>every</em> case.' },
          { goal: 'Strike out so that another cell is left, not row 2 with column B.', setup: start(), impossible: true, check: () => (!left() ? 'more than one cell is left.' : left() !== '2B' || 'the same cell is left.'), why: 'In this cell each player has the best answer to the other one. A best answer is never worse in every case than something else. So its row and its column can never be struck out.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The square of all mixed choices.
  square: {
    height: 290, last: 238,
    desc: 'A square. To the right the chance p with which player 1 takes the first choice, upwards the chance q for player 2. The blue line shows the best answers of player 1, the orange line those of player 2.',
    draw(fig) {
      const V = view(fig, 145, 140, 190, [0.5, 0.5], 0.66); let g = 'date'; /** @type {Pt} */ let z = [0.5, 0.5]; const change = () => { goals.update(); draw(); }, show = fig.choice('sq-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), R = () => regret(g, z[0], z[1]), ok = () => R().every((x) => x < 1e-9);
      function draw() {
        fig.clear(); show(); V.region([[-0.16, -0.16], [1.16, -0.16], [1.16, 1.16], [-0.16, 1.16]], { fill: 'var(--inset)', stroke: paint('line') }); V.region([[0, 0], [1, 0], [1, 1], [0, 1]], { fill: 'none', stroke: paint('mute') }); const [a, b] = SQUARE[g], e = 0.012;
        // Best answers change where the gain of the first choice changes its sign.
        const s = (/** @type {number} */ q) => pay(a, 1, q) - pay(a, 0, q), t = (/** @type {number} */ p) => pay(b, p, 1) - pay(b, p, 0), zero = (/** @type {(x: number) => number} */ f) => (f(0) * f(1) < 0 ? f(0) / (f(0) - f(1)) : null), q0 = zero(s), p0 = zero(t), side = (/** @type {number} */ x) => (x > 0 ? 1 : 0);
        V.path(q0 === null ? [[side(s(0.5)), 0], [side(s(0.5)), 1]] : [[side(s(0)), 0], [side(s(0)), q0], [side(s(1)), q0], [side(s(1)), 1]], { stroke: paint('blue'), 'stroke-width': 4 }); V.path(p0 === null ? [[0, side(t(0.5)) + e], [1, side(t(0.5)) + e]] : [[0, side(t(0)) + e], [p0, side(t(0)) + e], [p0, side(t(1)) - e], [1, side(t(1)) - e]], { stroke: paint('orange'), 'stroke-width': 3 });
        V.small([0, 0], '0', -10, 15); V.small([1, 0], 'p = 1', 0, 17); V.small([0, 1], 'q = 1', 0, -9);
        V.drag('z', 'the choices of both players', z, { step: 0.1, ok: (/** @type {Pt} */ w) => w.every((x) => x > -0.01 && x < 1.01) }, (/** @type {Pt} */ w) => { z = /** @type {Pt} */ (w.map((x) => Math.round(x * 10) / 10)); change(); });
        const l = lines(fig, 312), [x, y] = R(); l(46, `p = ${num(z[0])}, q = ${num(z[1])}`, bold('yellow')); l(94, `player 1 gets ${num(pay(a, ...z))}`, bold('blue')); l(118, x < 1e-9 ? 'and cannot do better' : `and could get ${num(pay(a, ...z) + x)}`, bold('blue')); l(166, `player 2 gets ${num(pay(b, ...z))}`, bold('orange')); l(190, y < 1e-9 ? 'and cannot do better' : `and could get ${num(pay(b, ...z) + y)}`, bold('orange')); l(238, ok() ? 'nobody wants to change' : 'somebody wants to change', bold(ok() ? 'green' : 'pink'));
      }
      const start = (/** @type {string} */ a, /** @type {Pt} */ b) => () => { g = a; z = b; }, on = (/** @type {string} */ k) => (g === k ? '' : 'this is another game.');
      const goals = fig.goals({
        state: () => [g, z],
        targets: [
          { goal: 'In the game “evening”, find a point where nobody wants to change and both choices are sure.', setup: start('date', [0.5, 0.5]), check: () => on('date') || (!z.every((x) => x === 0 || x === 1) ? 'a choice is not sure.' : ok() || 'somebody wants to change.'), hint: 'The best answers must meet. Try the corners.', why: 'There are two such points: both go to the concert, or both go to the match. Each player likes another one better. The theory does not say which one will happen.' },
          { goal: 'In the game “coins”, find a point where nobody wants to change.', setup: start('coins', [1, 1]), check: () => on('coins') || ok() || 'somebody wants to change.', hint: 'Look where the two lines cross.', why: 'Only the middle works. At every other point one of the players can use what the other one does. Here chance is not a weakness: it is the only thing that the other player cannot use.' },
          { goal: 'In the game “crime”, both stay silent, and nobody wants to change.', setup: start('crime', [0.5, 0.5]), impossible: true, check: () => on('crime') || (z[0] !== 1 || z[1] !== 1 ? 'not both stay silent.' : ok() || 'both want to change.'), why: 'To talk is better for each one, whatever the other one does. So only $p=q=0$ is stable, and both get $1$ and not $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A penalty kick: what each side can make sure.
  kick: {
    height: 324,
    desc: 'Two charts with the chance of a goal in percent. On the left it depends on the chance p with which the shooter goes left, for both choices of the keeper. On the right it depends on the chance q with which the keeper goes left, for both choices of the shooter.',
    draw(fig) {
      const A = plot(fig, 147, 118, 258, 210, [0, 1], [10, 118], 34, 14), B = plot(fig, 433, 118, 258, 210, [0, 1], [10, 118], 34, 14), s = ['p', 'q'].map((k, i) => fig.control(`ki-${k}`, [8, 7][i])), o = ['p', 'q'].map((k) => fig.control(`ki-${k}-v`)), [p, q] = s.map((i) => () => +i.value / 10), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = num(p()); o[1].textContent = num(q()); for (const C of [A, B]) C.frame([], [40, 60, 80]);
        A.graph((x) => pay(KICK, x, 1), { stroke: paint('orange'), 'stroke-width': 2.5 }); A.graph((x) => pay(KICK, x, 0), { stroke: paint('orange'), 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }); B.graph((x) => pay(KICK, 1, x), { stroke: paint('blue'), 'stroke-width': 2.5 }); B.graph((x) => pay(KICK, 0, x), { stroke: paint('blue'), 'stroke-width': 2.5, 'stroke-dasharray': '6 4' });
        A.line([[p(), 10], [p(), floor(p())]], { stroke: paint('yellow'), 'stroke-width': 2 }); A.dot([p(), floor(p())], 6, paint('yellow')); B.line([[q(), 10], [q(), roof(q())]], { stroke: paint('green'), 'stroke-width': 2 }); B.dot([q(), roof(q())], 6, paint('green')); A.names('', 'shooter: p', [40, 60, 80]); B.names('', 'keeper: q', [40, 60, 80]);
        fig.write(290, 258, `the shooter makes sure of ${num(floor(p()))} percent`, mid('yellow')); fig.write(290, 282, `the keeper allows at most ${num(roof(q()))} percent`, mid('green')); fig.write(290, 306, 'line: the other goes left, dashed: right', mid('ink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { s[0].value = a; s[1].value = b; };
      const goals = fig.goals({
        state: () => [p(), q()],
        targets: [
          { goal: 'You are the shooter. The keeper may know your $p$. Make sure of as much as possible.', setup: start(8, 7), check: () => near(floor(p()), 67) || `you are sure of $${tex(floor(p()))}$ percent, and more is possible.`, hint: 'The keeper takes the lower one of the two orange lines.', why: 'At $p=0.4$ both lines give $67$. The keeper cannot use the knowledge of $p$ any more. The shooter goes left less often, because on the left the guess of the keeper matters more: $25$ against $85$, and on the right only $55$ against $95$.' },
          { goal: 'You are the keeper. The shooter may know your $q$. Allow as little as possible.', setup: start(4, 9), check: () => near(roof(q()), 67) || `you allow $${tex(roof(q()))}$ percent, and less is possible.`, hint: 'The shooter takes the higher one of the two blue lines.', why: 'At $q=0.3$ the shooter gets $67$ on both sides. It is the same number as for the shooter! This is no accident.' },
          { goal: 'Find $p$ and $q$ so that the shooter makes sure of more than the keeper allows.', setup: start(5, 5), impossible: true, check: () => floor(p()) > roof(q()) + 1e-9 || `$${tex(floor(p()))}$ is not more than $${tex(roof(q()))}$.`, why: 'If the shooter uses $p$ and the keeper uses $q$, there is one chance of a goal. It is at least the first number and at most the second one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two cars at a narrow bridge.
  bridge: {
    height: 324,
    desc: 'The chance p that the other driver goes, to the right. The blue line is what I get if I go, the orange line what I get if I wait. The four points at the ends are the numbers of the table.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 1], [-13.5, 6], 44, 18), q = fig.control('br-p', 8), qo = fig.control('br-p-v'); let c = 1; const p = () => +q.value / 10, change = () => { goals.update(); draw(); }, show = fig.choice('br-c', () => String(c), (/** @type {string} */ v) => { c = +v; change(); }); q.addEventListener('input', change);
      const go = (x = p()) => 2 * (1 - x) - c * x, wait = (x = p()) => 1 - x, same = () => near(go(), wait());
      function draw() {
        fig.clear(); show(); qo.textContent = num(p()); C.frame([], [-8, -4, 0]); C.graph(go, { stroke: paint('blue'), 'stroke-width': 3 }); C.graph(wait, { stroke: paint('orange'), 'stroke-width': 3 }); for (const [x, f, k] of /** @type {[number, (x: number) => number, string][]} */ ([[0, go, 'blue'], [1, go, 'blue'], [0, wait, 'orange'], [1, wait, 'orange']])) C.dot([x, f(x)], 5, paint(k));
        C.line([[p(), -9.6], [p(), 3.4]], { stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }); if (same()) C.dot([p(), go()], 8, paint('green')); C.names('', 'my points', [-8, -4, 0]); C.small([0, -13.5], 'p = 0', 22, -8); C.small([1, -13.5], 'p = 1', -22, -8);
        fig.write(290, 258, `I go: ${num(p())} · (−${c}) + ${num(1 - p())} · 2 = ${num(go())}`, mid('blue')); fig.write(290, 282, `I wait: ${num(p())} · 0 + ${num(1 - p())} · 1 = ${num(wait())}`, mid('orange')); fig.write(290, 306, same() ? 'both are equally good for me' : go() > wait() ? 'to go is better for me' : 'to wait is better for me', mid(same() ? 'green' : 'ink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { q.value = a; c = b; }, at = (/** @type {number} */ k) => (c !== k ? 'this is another price of a crash.' : same() || (go() > wait() ? 'to go is better.' : 'to wait is better.'));
      const goals = fig.goals({
        state: () => [p(), c],
        targets: [
          { goal: 'A crash costs $1$. How often must the other driver go, so that my two choices are equally good?', setup: start(8, 1), check: () => at(1), hint: 'If the other one waits, I should go. If the other one goes, I should wait. Look between.', why: 'At $p=\\frac12$ I get $\\frac12$ in both cases. If I also go with the chance $\\frac12$, the other one has no reason to change either.' },
          { goal: 'Now a crash costs $9$. Guess first: does the other driver go more often or less often? Then find the $p$ with equal choices.', setup: start(5, 9), check: () => at(9), hint: 'Going has become more dangerous for me. It must be less likely that the other one goes.', why: 'Now $p=\\frac1{10}$. A crash happens with the chance $\\frac1{100}$ and not $\\frac14$. The mean loss by crashes is smaller than before, although each one is worse.' },
          { goal: 'Find a price of the crash for which it is better to go, whatever the other driver does.', setup: start(9, 4), impossible: true, check: () => (p() !== 1 ? 'look at the case $p=1$, too.' : go() > wait() || `if the other one goes, I get $-${c}$ by going and $0$ by waiting.`), why: 'If the other one goes for sure, my going always means a crash. Waiting gives $0$, and this is better for each price above $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sharing twelve coins among three players.
  share: {
    height: 324,
    desc: 'Six columns for the groups of one or two players. The height of a column is what the group gets together in the chosen split. The line across it is what the group could earn alone. A column that is too low is pink.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.4, 6.6], [-4.6, 16.5], 46, 10), s = ['a', 'b'].map((k, i) => fig.control(`sh-${k}`, [4, 4][i])), o = ['a', 'b'].map((k) => fig.control(`sh-${k}-v`)); let g = 'band'; const change = () => { if (+s[0].value + +s[1].value > 12) s[1].value = 12 - +s[0].value; goals.update(); draw(); }, show = fig.choice('sh-g', () => g, (/** @type {string} */ v) => { g = v; change(); }); for (const i of s) i.addEventListener('input', change);
      const x = () => { const a = +s[0].value, b = +s[1].value; return [a, b, 12 - a - b]; }, sum = (/** @type {string} */ n) => [...n].reduce((t, k) => t + x()[+k - 1], 0), bad = () => NAMES.slice(0, 6).filter((n, i) => sum(n) < GROUPS[g][i]);
      function draw() {
        fig.clear(); show(); s.forEach((i, j) => { o[j].textContent = i.value; }); C.frame([], [0, 4, 8, 12]);
        NAMES.slice(0, 6).forEach((n, i) => { const v = GROUPS[g][i], h = sum(n), c = h < v ? 'pink' : 'green'; C.line([[i + 0.68, 0], [i + 1.32, 0], [i + 1.32, h], [i + 0.68, h]], { close: 1, fill: wash(c, 22), stroke: paint(c), 'stroke-width': 1.5 }); C.line([[i + 0.56, v], [i + 1.44, v]], { stroke: paint('yellow'), 'stroke-width': 3.5 }); C.small([i + 1, -4.6], n.split('').join('+'), 0, -8); });
        C.names('', 'coins', [4, 8, 12]); const b = bad(); fig.write(290, 258, `split: ${x().join(', ')}`, mid('ink')); fig.write(290, 282, 'yellow line: what the group earns alone', mid('yellow')); fig.write(290, 306, b.length ? `better off alone: ${b.map((n) => (n.length === 1 ? n : `${n[0]} and ${n[1]}`)).slice(0, 2).join('; ')}${b.length > 2 ? '; …' : ''}` : 'no group wants to leave', mid(b.length ? 'pink' : 'green'));
      }
      const start = (/** @type {string} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => { g = a; s[0].value = b; s[1].value = c; }, on = (/** @type {string} */ k) => (g !== k ? 'this is another game.' : !bad().length || 'some group would leave.');
      const goals = fig.goals({
        state: () => [g, x()],
        targets: [
          { goal: 'Take the band. Find a split for which no group wants to leave.', setup: start('band', 4, 6), check: () => on('band'), hint: 'Players 1 and 3 can earn 8 together. So player 2 cannot get more than 4.', why: 'There are several such splits. All of them together are the <em>core</em> of the game.' },
          { goal: 'Take the gloves. Find a split for which no group wants to leave.', setup: start('gloves', 4, 4), check: () => on('gloves'), hint: 'Players 1 and 3 earn 12 without player 2. What is left for player 2?', why: 'Only $0,0,12$ works. Players 1 and 2 have the same thing to offer, and there is one of them too many. Each one would work for less than the other.' },
          { goal: 'Take the vote. Find a split for which no group wants to leave.', setup: start('vote', 4, 4), impossible: true, check: () => on('vote'), why: 'Each pair needs $12$. The three pairs together contain each player twice, so they get $2\\cdot12=24$. But they need $3\\cdot12=36$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One bid against another one.
  bid: {
    height: 324,
    desc: 'The highest bid of the others to the right, my gain upwards. The thing is worth 6 to me. The blue line is my gain with my bid, the dashed line is my gain with the honest bid 6.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 10], [-5.8, 9.4], 44, 16), s = ['b', 'r'].map((k, i) => fig.control(`bi-${k}`, [6, 3][i])), o = ['b', 'r'].map((k) => fig.control(`bi-${k}-v`)), [b, r] = s.map((i) => () => +i.value); let k = 'own'; const change = () => { goals.update(); draw(); }, show = fig.choice('bi-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); for (const i of s) i.addEventListener('input', change);
      const g = (x = b()) => gain(k, x, r());
      function draw() {
        fig.clear(); show(); s.forEach((i, j) => { o[j].textContent = i.value; }); C.frame([], [-4, 0, 4]); const line = (/** @type {number} */ x, /** @type {any} */ st) => { if (x > 0) C.path([[0, k === 'own' ? 6 - x : 6], [x, 6 - x]], st); if (x < 10) C.path([[x, 0], [10, 0]], st); if (x > 0 && x < 10 && x !== 6) C.path([[x, 6 - x], [x, 0]], { ...st, 'stroke-width': 1, 'stroke-dasharray': '2 4' }); };
        line(b(), { stroke: paint('blue'), 'stroke-width': 4 }); line(6, { stroke: paint('orange'), 'stroke-width': 2, 'stroke-dasharray': '7 5' }); C.dot([r(), g()], 7, paint('yellow')); C.names('bid of the others', 'my gain', [-4, 4]);
        fig.write(290, 258, b() > r() ? `I win and pay ${k === 'own' ? b() : r()}` : 'I do not win', mid('ink')); fig.write(290, 282, `my gain: ${num(g())}`, mid('yellow')); fig.write(290, 306, `with the honest bid 6: ${num(g(6))}`, mid('orange'));
      }
      const start = (/** @type {string} */ a, /** @type {number} */ x, /** @type {number} */ y) => () => { k = a; s[0].value = x; s[1].value = y; }, on = (/** @type {string} */ v) => (k === v ? '' : 'this is the other rule.');
      const goals = fig.goals({
        state: () => [k, b(), r()],
        targets: [
          { goal: 'The winner pays their own bid, and the others bid $3$. Find the bid with the largest gain.', setup: start('own', 6, 3), check: () => on('own') || (r() !== 3 ? 'the others do not bid $3$.' : g() === 2 || `the gain is $${g()}$, and more is possible.`), hint: 'Bid just enough to win.', why: 'The bid $4$ wins and brings $6-4=2$. The honest bid brings nothing. But to bid $4$ you had to know the other bid!' },
          { goal: 'The winner pays the second bid. Find a case in which you lose something because you bid too much.', setup: start('second', 6, 3), check: () => on('second') || g() < 0 || 'you lose nothing here.', hint: 'You must win, but the second bid must be more than $6$.', why: 'If the second bid is $7$ and you bid $8$, you pay $7$ for something that is worth $6$. The honest bid $6$ would have been safe.' },
          { goal: 'The winner pays the second bid. Find a bid that brings more than the honest bid $6$, for some bid of the others.', setup: start('second', 4, 5), impossible: true, check: () => on('second') || g() > g(6) || `the gain is $${tex(g())}$, and the honest bid brings $${tex(g(6))}$.`, why: 'My bid only decides whether I win, not what I pay. I want to win exactly if the price is less than $6$, and the honest bid does this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
