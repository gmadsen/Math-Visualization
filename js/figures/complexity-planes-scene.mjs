// ABOUTME: The figures of the complexity theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/complexity-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { drawGraph } from './graph-kit.mjs';
import { THICK, cell, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The two running times. */
export const TIMES = { cube: (/** @type {number} */ n) => n ** 3, power: (/** @type {number} */ n) => 2 ** n };
export const NUMBERS = [14, 9, 21, 6, 17, 11];
export const total = (/** @type {boolean[]} */ on) => NUMBERS.reduce((s, x, i) => s + (on[i] ? x : 0), 0);
export const bits = (/** @type {number} */ x) => x.toString(2).length;
/** The clauses that describe the gates g = x ∧ y, h = ¬z, o = g ∧ h, as [name, sign] literals. @type {[string, boolean][][]} */
export const GATES = [
  [['g', false], ['x', true]], [['g', false], ['y', true]], [['g', true], ['x', false], ['y', false]],
  [['h', true], ['z', true]], [['h', false], ['z', false]],
  [['o', false], ['g', true]], [['o', false], ['h', true]], [['o', true], ['g', false], ['h', false]],
];
export const holds = (/** @type {[string, boolean][]} */ clause, /** @type {Record<string, boolean>} */ v) => clause.some(([s, sign]) => v[s] === sign);
/** Two formulas as lists of clauses. @type {Record<string, [string, boolean][][]>} */
export const FORMULAS = {
  first: [[['a', true], ['b', true]], [['a', false], ['c', true]], [['b', false], ['c', false]]],
  second: [[['a', true], ['b', true]], [['a', true], ['b', false]], [['a', false], ['b', true]], [['a', false], ['b', false]]],
};
/** The graph of a formula: a vertex for each literal, an edge between literals of different clauses that do not contradict each other. @param {[string, boolean][][]} F */
export function clauseGraph(F) {
  const at = F.flatMap((c, k) => c.map(([s, sign]) => ({ k, s, sign }))), E = /** @type {[number, number][]} */ ([]);
  at.forEach((p, i) => at.forEach((q, j) => { if (i < j && p.k !== q.k && !(p.s === q.s && p.sign !== q.sign)) E.push([i, j]); }));
  return { at, E };
}
/** The value of the game with moves first, second, first; the leaves are the results of the 8 ways to play. @param {boolean[]} leaves */
export function game(leaves) {
  const low = [0, 1, 2, 3].map((i) => leaves[2 * i] || leaves[2 * i + 1]), up = [0, 1].map((i) => low[2 * i] && low[2 * i + 1]);
  return { low, up, top: up[0] || up[1] };
}
/** The opposite of the diagonal. @param {boolean[][]} T */
export const flipped = (T) => T.map((r, i) => !r[i]);

const lit = (/** @type {string} */ s, /** @type {boolean} */ sign) => (sign ? s : `¬${s}`), bit = (/** @type {boolean} */ b) => (b ? '1' : '0'), big = (/** @type {number} */ x) => (x < 1e6 ? num(x, 0) : `${num(x / 10 ** Math.floor(Math.log10(x)), 1)} · 10^{${Math.floor(Math.log10(x))}}`);

export const FIGURES = {
  // n³ against 2ⁿ, with a budget of steps.
  growth: {
    height: 400,
    desc: 'Two curves over the input length n from 1 to 60: n cubed and 2 to the power n. Upwards stands the number of steps, where each line is a thousand times the line below. A horizontal line marks the number of steps that we can afford, and a vertical line the chosen n.',
    draw(fig) {
      const P = fig.plane(290, 150, 40, 6.6, 3.65, true), slider = fig.control('gr-n', 20); let n = 20, B = 9; const x = (/** @type {number} */ k) => -5 + (11.1 * k) / 60, y = (/** @type {number} */ s) => -3 + (6.2 * s) / 18;
      const change = () => { goals.update(); draw(); }, b = fig.choice('gr-b', () => B, (/** @type {string} */ k) => { B = +k; change(); }); slider.addEventListener('input', () => { n = +slider.value; change(); });
      function draw() {
        b(); slider.value = String(n); fig.control('gr-n-v').textContent = String(n); fig.clear();
        P.path([[x(0), y(0)], [x(60), y(0)]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.path([[x(0), y(0)], [x(0), y(18)]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        for (let s = 0; s <= 18; s += 3) { if (s) P.path([[x(0), y(s)], [x(60), y(s)]], { stroke: paint('line'), 'stroke-width': 1 }); P.text([x(0), y(s)], s ? `10^{${s}}` : '1', { 'font-size': 12, ...mid('mute') }, -19, 5); }
        for (let k = 10; k <= 60; k += 10) P.text([x(k), y(0)], String(k), { 'font-size': 12, ...mid('mute') }, 0, 20);
        const line = (/** @type {(n: number) => number} */ f) => Array.from({ length: 119 }, (_, i) => 1 + i / 2).map((k) => /** @type {Pt} */ ([x(k), y(Math.log10(f(k)))]));
        P.path([[x(0), y(B)], [x(60), y(B)]], { stroke: paint('yellow'), 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }); P.path([[x(n), y(0)], [x(n), y(18)]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        for (const [f, c, s, at] of /** @type {[(n: number) => number, string, string, Pt][]} */ ([[TIMES.cube, 'green', 'n^3', [55, 5.2]], [TIMES.power, 'pink', '2^n', [44, 13.2]]])) { P.path(line(f), { stroke: paint(c), 'stroke-width': 3 }); P.dot([x(n), y(Math.log10(f(n)))], 6, paint(c)); P.text([x(at[0]), y(at[1])], s, { ...THICK, ...mid(c) }, 0, c === 'pink' ? -8 : 21); }
        const can = (/** @type {number} */ s) => (s <= 10 ** B ? 'possible' : 'too many');
        fig.write(290, 328, `n = ${n}`, THICK); fig.write(290, 356, `n^3 = ${big(TIMES.cube(n))} steps: ${can(TIMES.cube(n))}`, mid('green')); fig.write(290, 384, `2^n ${n < 20 ? '=' : '≈'} ${big(TIMES.power(n))} steps: ${can(TIMES.power(n))}`, mid('pink'));
      }
      const setup = () => { n = 20; B = 9; };
      const goals = fig.goals({
        state: () => [n, B],
        targets: [
          { goal: 'From which $n$ on is $2^n$ always larger than $n^3$?', setup, check: () => n === 10 || (n < 10 ? 'for $n=9$ the cube is still larger.' : 'this is true, but it begins earlier.'), hint: '$10^3=1000$. Which power of $2$ is near it?', why: '$2^{10}=1024$ and $10^3=1000$. Then $2^n$ doubles in each step, and $n^3$ grows by a smaller and smaller factor.' },
          { goal: 'Find an $n\\ge10$ and a limit for which $2^n$ steps are possible, but $n^3$ steps are too many.', setup, impossible: true, check: () => (n < 10 ? 'take $n\\ge10$.' : TIMES.power(n) <= 10 ** B ? 'both are possible.' : TIMES.cube(n) <= 10 ** B ? '$2^n$ is too many, not $n^3$.' : 'both are too many.'), why: 'For $n\\ge10$ we have $n^3\\lt2^n$. Whatever the limit is, $n^3$ steps are possible whenever $2^n$ steps are.' },
          { goal: 'A computer that is $1000$ times faster allows $10^{12}$ steps. Find the largest $n$ for which $2^n$ steps are possible.', setup, check: () => (B !== 12 ? 'choose $10^{12}$ steps.' : n === 39 || (n < 39 ? 'a larger $n$ is possible too.' : 'these are too many steps.')), hint: 'With $10^9$ steps the largest $n$ is $29$.', why: 'A thousand times more steps bring only ten more in $n$, because $2^{10}$ is about $1000$. For $n^3$ the same step takes us from $n=1000$ to $n=10000$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // An instance, a witness, and the machine that checks it.
  witness: {
    height: 330,
    desc: 'Six numbers in a row: 14, 9, 21, 6, 17 and 11. The reader chooses some of them, and the figure adds them and compares the sum with a target. The choice is also written as six bits.',
    draw(fig) {
      const P = fig.plane(290, 112, 1, 262, 100, true); let on = NUMBERS.map((_, i) => i === 0), T = 38; const found = /** @type {Set<string>} */ (new Set());
      const code = () => on.map(bit).join(''), change = () => { if (total(on) === T) found.add(`${T}:${code()}`); goals.update(); draw(); }, b = fig.choice('wi-t', () => T, (/** @type {string} */ k) => { T = +k; change(); });
      function draw() {
        b(); fig.clear(); const s = total(on), ok = s === T;
        P.text([-262, 88], 'instance', { 'text-anchor': 'start', ...mid('mute') }, 0, 5); P.text([-262, -12], 'witness', { 'text-anchor': 'start', ...mid('mute') }, 0, 5);
        NUMBERS.forEach((x, i) => { cell(P, { key: `n${i}`, label: `the number ${x}`, on: on[i], box: corners(-262 + 88 * i, 18, 84, 50), s: String(x), color: 'yellow', act: () => { on = on.map((q, k) => (k === i ? !q : q)); change(); } }); cell(P, { on: on[i], box: corners(-262 + 88 * i, -78, 84, 46), s: bit(on[i]), color: 'blue' }); });
        fig.write(290, 240, `sum: ${NUMBERS.filter((_, i) => on[i]).join(' + ')}${on.filter(Boolean).length > 1 ? ' = ' : ''}${on.filter(Boolean).length === 1 ? '' : s}${ok ? '' : `, not ${T}`}`, { ...THICK, ...mid(ok ? 'green' : 'pink') }); fig.write(290, 268, `the witness has 6 bits, the instance ${NUMBERS.reduce((q, x) => q + bits(x), 0) + bits(T)} bits`, mid('blue')); fig.write(290, 296, 'a check takes at most 5 additions', mid('mute')); fig.write(290, 322, 'there are 2^6 = 64 possible witnesses', mid('mute'));
      }
      const setup = (/** @type {number} */ t) => () => { T = t; on = NUMBERS.map((_, i) => i === 0); found.clear(); }, need = (/** @type {number} */ t) => T !== t && `choose the target $${t}$.`, now = () => `the sum is $${total(on)}$.`;
      const goals = fig.goals({
        state: () => [T, on],
        targets: [
          { goal: 'Find a witness for the target $38$.', setup: setup(38), check: () => need(38) || total(on) === 38 || now(), hint: 'Begin with $21$.', why: 'It may take many trials to find such a choice. To check it we only add a few numbers. This difference is the idea of the class $\\mathsf{NP}$.' },
          { goal: 'Find two different witnesses for the target $38$.', setup: setup(38), check: () => need(38) || (total(on) === 38 ? [...found].filter((s) => s.startsWith('38')).length > 1 || 'this is the first one. Now find another one.' : now()), hint: 'One of them uses two numbers, the other one three.', why: '$21+17$ and $21+6+11$. For the answer “yes” one witness is enough, and it does not matter which one.' },
          { goal: 'Find a witness for the target $39$.', setup: setup(39), impossible: true, check: () => need(39) || now(), why: 'None of the $64$ choices has the sum $39$. But what could we show to someone who does not believe it? For the answer “no” we know no short proof that works for all lists of numbers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A small computation written as clauses.
  gates: {
    height: 440,
    desc: 'A circuit with the inputs x, y and z: g is x and y, h is not z, and the output o is g and h. Each of the six values can be changed. Below stand eight clauses for the three gates and one clause for the output, and each is marked as true or false.',
    draw(fig) {
      const P = fig.plane(290, 192, 1, 264, 188, true), at = /** @type {Record<string, Pt>} */ ({ x: [-225, 160], y: [-225, 94], z: [-225, 28], g: [15, 127], h: [15, 28], o: [225, 78] }), START = { x: true, y: false, z: false, g: true, h: true, o: true }; let v = /** @type {Record<string, boolean>} */ ({ ...START });
      const change = () => { goals.update(); draw(); }, all = () => [...GATES, /** @type {[string, boolean][]} */ ([['o', true]])], wrong = () => all().filter((c) => !holds(c, v)).length;
      function draw() {
        fig.clear();
        for (const [a, b] of [['x', 'g'], ['y', 'g'], ['z', 'h'], ['g', 'o'], ['h', 'o']]) P.path([[at[a][0] + 36, at[a][1]], [at[b][0] - 36, at[b][1]]], { stroke: paint(v[a] ? 'yellow' : 'mute'), 'stroke-width': v[a] ? 3 : 2 });
        for (const [s, z] of [['and', [-88, 127]], ['not', [-88, 28]], ['and', [128, 78]]]) { const p = /** @type {Pt} */ (z); P.path(corners(p[0] - 32, p[1] - 17, 64, 34), { close: 1, fill: 'var(--panel)', stroke: paint('violet'), 'stroke-width': 2 }); P.text(p, String(s), { 'font-size': 14, ...mid('violet') }, 0, 5); }
        for (const s of 'xyzgho') cell(P, { key: s, label: `${s} is ${bit(v[s])}`, on: v[s], box: corners(at[s][0] - 36, at[s][1] - 21, 72, 42), s: `${s} = ${bit(v[s])}`, color: 'yellow', size: 14, act: () => { v = { ...v, [s]: !v[s] }; change(); } });
        all().forEach((c, i) => { const ok = holds(c, v), x = -262 + 177 * (i % 3), y = -72 - 54 * Math.floor(i / 3); P.path(corners(x, y, 170, 46), { close: 1, stroke: paint(ok ? 'green' : 'pink'), 'stroke-width': ok ? 1.5 : 3, fill: wash(ok ? 'green' : 'pink', 12) }); P.text([x + 85, y + 23], c.map(([s, sign]) => lit(s, sign)).join(' ∨ '), { 'font-size': 14, ...THICK, ...onWash(ok ? 'green' : 'pink') }, 0, 5); });
        const w = wrong(); fig.write(290, 414, w ? `${w} clause${w === 1 ? ' is' : 's are'} false` : 'all clauses are true', { ...THICK, ...mid(w ? 'pink' : 'green') });
      }
      const setup = () => { v = { ...START }; }, right = () => GATES.every((c) => holds(c, v));
      const goals = fig.goals({
        state: () => v,
        targets: [
          { goal: 'Make all nine clauses true.', setup, check: () => !wrong() || `$${wrong()}$ ${wrong() === 1 ? 'clause is' : 'clauses are'} false.`, hint: 'Which inputs give the output $1$?', why: 'The inputs $x=1,y=1,z=0$ give the output $1$. The clauses are all true exactly when the values describe a correct computation with this output.' },
          { goal: 'Make the first eight clauses true, but let a gate have a wrong output.', setup, impossible: true, check: () => { const good = v.g === (v.x && v.y) && v.h === !v.z && v.o === (v.g && v.h); return right() ? 'the clauses are true, but all gates are right.' : good ? 'all gates are right.' : 'a gate is wrong, but a clause is false.'; }, why: 'Three clauses say exactly that $g$ is “$x$ and $y$”: if $g$ is $1$, then so are $x$ and $y$, and if both are $1$, then so is $g$. It is the same for the other gates.' },
          { goal: 'Let $x=0$, and make all clauses except one true.', setup, check: () => (v.x ? '$x$ is $1$.' : wrong() === 1 || `$${wrong()}$ clauses are false.`), hint: 'Let all gates be right.', why: 'If all gates are right, $x=0$ gives the output $0$, and the last clause is false. If we change a value to repair it, a clause of a gate becomes false.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Clauses as groups of vertices, a satisfying assignment as a clique.
  clique: {
    height: 400,
    desc: 'A graph made from a formula. Each clause gives a group of two vertices, one for each of its literals. Two vertices of different groups are joined unless one is the negation of the other. The reader chooses vertices, and the figure tells if they are all joined.',
    draw(fig) {
      const P = fig.plane(290, 150, 62, 3.6, 2.3, true); let f = 'first', S = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, b = fig.choice('cl-f', () => f, (/** @type {string} */ k) => { f = k; S = []; change(); }), G = () => clauseGraph(FORMULAS[f]);
      const places = () => /** @type {Pt[]} */ (f === 'first' ? [[-0.7, 1.8], [0.7, 1.8], [2.55, -0.5], [1.75, -1.6], [-1.75, -1.6], [-2.55, -0.5]] : [[-0.7, 1.8], [0.7, 1.8], [2.7, 0.7], [2.7, -0.7], [0.7, -1.8], [-0.7, -1.8], [-2.7, -0.7], [-2.7, 0.7]]);
      const apart = () => { const { E } = G(); let c = 0; S.forEach((i, k) => S.slice(k + 1).forEach((j) => { if (!E.some(([p, q]) => (p === i && q === j) || (p === j && q === i))) c++; })); return c; };
      function draw() {
        b(); fig.clear(); const { at, E } = G(), z = places(), k = FORMULAS[f].length;
        for (let i = 0; i < k; i++) P.path([z[2 * i], z[2 * i + 1]], { stroke: wash('violet', 30), 'stroke-width': 34 });
        drawGraph(P, z, E, { s: (i) => lit(at[i].s, at[i].sign), r: 15, reach: 0.4, color: (i) => (S.includes(i) ? 'yellow' : 'blue'), line: ([i, j]) => (S.includes(i) && S.includes(j) ? { color: 'yellow', width: 4 } : { color: 'line', width: 1.5 }), tap: (i) => { S = S.includes(i) ? S.filter((j) => j !== i) : [...S, i]; change(); }, on: (i) => S.includes(i), say: (i) => `clause ${at[i].k + 1}, ${lit(at[i].s, at[i].sign)}` });
        const c = apart(), names = [...new Set(S.map((i) => `${at[i].s} = ${bit(at[i].sign)}`))].sort().join(', ');
        fig.write(290, 326, `${S.length} vert${S.length === 1 ? 'ex' : 'ices'} chosen, ${c ? `${c} pair${c === 1 ? ' is' : 's are'} not joined` : S.length > 1 ? 'all are joined' : `${k} are needed`}`, { ...THICK, ...mid(c ? 'pink' : S.length === k ? 'green' : 'ink') }); fig.write(290, 354, !S.length ? 'tap the vertices' : c ? 'no values belong to this choice' : `this means ${names}`, mid(c ? 'pink' : 'yellow'));
      }
      const setup = (/** @type {string} */ k) => () => { f = k; S = []; }, need = (/** @type {string} */ k) => f !== k && `choose the ${k} formula.`, now = (/** @type {number} */ k) => (apart() ? 'two chosen vertices are not joined.' : `you have $${S.length}$ of $${k}$ vertices.`);
      const goals = fig.goals({
        state: () => [f, S],
        targets: [
          { goal: 'In the first graph, find three vertices that are all joined.', setup: setup('first'), check: () => need('first') || (S.length === 3 && !apart()) || now(3), hint: 'Each clause must give one vertex.', why: 'Each group gives one true literal, and no two of them contradict each other. So we can read off values that make the formula true.' },
          { goal: 'In the second graph, find four vertices that are all joined.', setup: setup('second'), impossible: true, check: () => need('second') || now(4), why: 'Four joined vertices would give values for $a$ and $b$ that make all four clauses true. But each choice of values makes one of the clauses false. So the question about the graph has the same answer as the question about the formula.' },
          { goal: 'In the second graph, find three vertices that are all joined.', setup: setup('second'), check: () => need('second') || (S.length === 3 && !apart()) || now(3), hint: 'Which clauses are true if $a=1$ and $b=1$?', why: 'For all values three of the four clauses are true. The size of the largest set of joined vertices is the largest number of clauses that can be true together.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A game of three moves, or a formula with three quantifiers.
  game: {
    height: 400,
    desc: 'A tree with three levels of moves and eight ends. You make the first and the third move, the opponent makes the second one. At each end stands who wins, and this can be changed. Each inner point shows who wins from there if both play well.',
    draw(fig) {
      const P = fig.plane(290, 150, 1, 270, 140, true), START = [false, true, false, false, false, false, true, false]; let L = [...START];
      const change = () => { goals.update(); draw(); }, x = (/** @type {number} */ d, /** @type {number} */ i) => -236 + (472 * (i + 0.5)) / 2 ** d, y = [112, 40, -32, -104];
      function draw() {
        fig.clear(); const { low, up, top } = game(L), rows = [[top], up, low, L];
        for (let d = 0; d < 3; d++) for (let i = 0; i < 2 ** (d + 1); i++) { const good = rows[d + 1][i], use = good === rows[d][i >> 1]; P.path([[x(d, i >> 1), y[d]], [x(d + 1, i), y[d + 1] + (d === 2 ? 24 : 0)]], { stroke: paint(use ? (good ? 'green' : 'pink') : 'line'), 'stroke-width': use ? 3 : 2 }); }
        rows.forEach((r, d) => r.forEach((good, i) => {
          const z = /** @type {Pt} */ ([x(d, i), y[d]]), c = good ? 'green' : 'pink';
          if (d === 3) { cell(P, { key: `e${i}`, label: `end ${i + 1}: ${good ? 'you win' : 'you lose'}`, on: good, box: corners(z[0] - 25, z[1] - 24, 50, 48), s: good ? '1' : '0', color: 'green', act: () => { L = L.map((q, k) => (k === i ? !q : q)); change(); } }); return; }
          P.dot(z, 14, 'var(--panel)'); P.dot(z, 14, wash(c, 20), { stroke: paint(c), 'stroke-width': 2.5 }); P.text(z, good ? '1' : '0', { ...THICK, 'font-size': 14 }, 0, 5);
        }));
        ['you', 'opponent', 'you'].forEach((s, d) => P.text([-270, (y[d] + y[d + 1]) / 2 + 26], s, { 'text-anchor': 'start', 'font-size': 13, ...mid(s === 'you' ? 'green' : 'pink') }, 0, 5));
        fig.write(290, 324, top ? 'you win if you play well' : 'the opponent wins if they play well', { ...THICK, ...mid(top ? 'green' : 'pink') }); fig.write(290, 352, `${L.filter(Boolean).length} of 8 ends are 1`, mid('mute')); fig.write(290, 380, `∃a ∀b ∃c φ(a, b, c) is ${top ? 'true' : 'false'}`, THICK);
      }
      const n = () => L.filter(Boolean).length, setup = () => { L = [...START]; };
      const goals = fig.goals({
        state: () => L,
        targets: [
          { goal: 'Let the first point be $1$, with as few ends $1$ as possible.', setup, check: () => (!game(L).top ? 'the first point is $0$.' : n() === 2 || `$${n()}$ ends are $1$.`), hint: 'You need a good answer to each move of the opponent.', why: 'You choose one first move. After it the opponent has two moves, and for each of them you need one good end.' },
          { goal: 'Let the first point be $0$, although five ends are $1$.', setup, impossible: true, check: () => (game(L).top ? 'the first point is $1$.' : `only $${n()}$ ${n() === 1 ? 'end is' : 'ends are'} $1$.`), why: 'For each of your two first moves the opponent needs an answer after which both ends are $0$. So at least four ends are $0$, and at most four can be $1$.' },
          { goal: 'Let the first point be $0$, with four ends $1$.', setup, check: () => (game(L).top ? 'the first point is $1$.' : n() === 4 || `$${n()}$ ${n() === 1 ? 'end is' : 'ends are'} $1$.`), hint: 'After each first move, one answer of the opponent must be deadly.', why: 'The opponent can win although half of the ends are good for you. It matters where they stand, not only how many there are.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Machines, their own codes, and a machine that contradicts all of them.
  diagonal: {
    height: 370,
    desc: 'A table with a row for each of the machines M1 to M4 and a column for the code of each machine. A cell shows if the machine accepts this code. A last row shows the machine D, which on the code of each machine gives the opposite of this machine.',
    draw(fig) {
      const P = fig.plane(290, 156, 1, 250, 150, true), START = [[true, false, true, false], [true, true, false, false], [false, true, false, true], [false, false, true, true]]; let T = START.map((r) => [...r]);
      const change = () => { goals.update(); draw(); }, X = (/** @type {number} */ j) => -158 + 102 * j, Y = (/** @type {number} */ i) => 68 - 46 * i - (i > 3 ? 14 : 0), D = () => flipped(T), same = (/** @type {number} */ i) => T[i].every((q, j) => q === D()[j]), agree = (/** @type {number} */ i) => T[i].filter((q, j) => q === D()[j]).length;
      function draw() {
        fig.clear(); const d = D();
        [1, 2, 3, 4].forEach((k, j) => P.text([X(j) + 47, 134], `⟨M_${k}⟩`, { 'font-size': 14, ...mid('mute') }, 0, 5));
        T.forEach((r, i) => { P.text([-205, Y(i) + 20], `M_${i + 1}`, THICK, 0, 5); r.forEach((q, j) => cell(P, { key: `c${i}${j}`, label: `M${i + 1} on the code of M${j + 1}: ${q ? 'accepts' : 'rejects'}`, on: i === j || q, box: corners(X(j), Y(i), 95, 40), s: bit(q), color: i === j ? 'yellow' : 'blue', act: () => { T = T.map((s, k) => s.map((t, l) => (k === i && l === j ? !t : t))); change(); } })); });
        P.text([-205, Y(4) + 20], 'D', { ...THICK, ...mid('pink') }, 0, 5); d.forEach((q, j) => cell(P, { on: true, box: corners(X(j), Y(4), 95, 40), s: bit(q), color: 'pink' }));
        const m = T.map((_, i) => agree(i)), k = Math.max(...m); fig.write(290, 334, `D and M_${m.indexOf(k) + 1} agree at ${k} of 4 places`, THICK); fig.write(290, 360, 'D differs from each M_i at ⟨M_i⟩', mid('pink'));
      }
      const setup = () => { T = START.map((r) => [...r]); };
      const goals = fig.goals({
        state: () => T,
        targets: [
          { goal: 'Let one of the machines $M_1,\\dots,M_4$ have the same row as $D$.', setup, impossible: true, check: () => ([0, 1, 2, 3].some(same) ? true : 'each row differs from the last one.'), why: '$D$ and $M_i$ always disagree on the code of $M_i$. If we change this cell, then $D$ changes too.' },
          { goal: 'Let $D$ agree with $M_2$ at three places.', setup, check: () => agree(1) === 3 || `they agree at $${agree(1)}$ ${agree(1) === 1 ? 'place' : 'places'}.`, hint: 'Change the row of $M_2$, but not at $\\langle M_2\\rangle$.', why: 'More is not possible. One difference is enough to show that $M_2$ does not decide the same language as $D$.' },
          { goal: 'Let $D$ reject all four codes.', setup, check: () => D().every((q) => !q) || `$D$ accepts $${D().filter(Boolean).length}$ of them.`, hint: 'Look at the yellow cells.', why: '$D$ rejects the code of each machine that accepts its own code. The yellow cells alone decide the row of $D$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
