// ABOUTME: The figures of the first-order logic page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/logic-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, arrow, cell, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle, num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {string | ['→', any, any]} Formula */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Which quantifier binds each of the variables c, d (in R) and e (in P): 0 for ∀a, 1 for ∃b, null if it is free. P is in the scope of ∀ only if `wide`. @param {string[]} v  a, b, c, d, e @param {boolean} wide */
export const binders = ([a, b, c, d, e], wide) => [...[c, d].map((x) => (x === b ? 1 : x === a ? 0 : null)), wide && e === a ? 0 : null];
/** For a relation on 0, 1, 2, given as rows: is ∀x∃y R(x, y) true, and ∃y∀x R(x, y)? The rows without an arrow, and the full columns. @param {boolean[][]} R */
export function quantifiers(R) {
  const stuck = [0, 1, 2].filter((x) => !R[x].some(Boolean)), full = [0, 1, 2].filter((y) => R.every((r) => r[y]));
  return { stuck, full, each: !stuck.length, one: full.length > 0 };
}
/** What modus ponens gives from two formulas, or null. @param {Formula} f @param {Formula} g @returns {Formula | null} */
export const ponens = (f, g) => { for (const [a, b] of [[f, g], [g, f]]) if (Array.isArray(b) && show(b[1]) === show(a)) return b[2]; return null; };
/** @param {Formula} f @param {boolean} [inner] @returns {string} */
export const show = (f, inner = false) => (typeof f === 'string' ? f : inner ? `(${show(f)})` : `${show(f[1], true)} → ${show(f[2], true)}`);
/** @param {Formula} f @param {Record<string, boolean>} v @returns {boolean} */
export const truth = (f, v) => (typeof f === 'string' ? v[f] : !truth(f[1], v) || truth(f[2], v));
/** The premises of the two examples. @type {Record<string, Formula[]>} */
export const PREMISES = { chain: ['p', ['→', 'p', 'q'], ['→', 'p', ['→', 'q', 'r']]], back: [['→', 'p', 'q'], 'q'] };
/** The terms c, f(c), f(f(c)), … (from d with f(d) = c, if there is a witness) modulo fⁱ(c) = fʲ(c): the number of steps before the cycle, and its length; Infinity without an equation. @param {number[] | null} eq @param {boolean} witness */
export function termModel(eq, witness) {
  if (!eq) return { tail: Infinity, cycle: 0, size: Infinity, injective: true, onto: false };
  const [i, j] = [Math.min(...eq), Math.max(...eq)], tail = i + +witness;
  return { tail, cycle: j - i, size: tail + j - i, injective: tail === 0, onto: tail === 0 };
}
/** The sentences of the figure on sizes: does the sentence allow a model with n elements? n is a number, or Infinity for every infinite cardinal. */
export const SIZES = [
  { key: 'three', say: 'at least 3 elements', ok: (/** @type {number} */ n) => n >= 3 },
  { key: 'four', say: 'at most 4 elements', ok: (/** @type {number} */ n) => n <= 4 },
  { key: 'pairs', say: 'f makes pairs', ok: (/** @type {number} */ n) => n === Infinity || n % 2 === 0 },
  { key: 'top', say: 'always a larger one', ok: (/** @type {number} */ n) => n === Infinity },
];
/** Is there a y with all these bounds, between the numbers x? −1: x < y, 1: y < x, 0: no condition. On the integers there must be an integer between. @param {number[]} x @param {number[]} b @param {boolean} dense */
export function between(x, b, dense) {
  const low = Math.max(-Infinity, ...x.filter((_, i) => b[i] < 0)), high = Math.min(Infinity, ...x.filter((_, i) => b[i] > 0));
  return { low, high, some: dense ? low < high : high - low > 1 };
}
/** The formula without ∃ in a dense order: the pairs i < j that it asks for. @param {number[]} b */
export const eliminated = (b) => b.flatMap((p, i) => (p < 0 ? b.flatMap((q, j) => (q > 0 ? [[i, j]] : [])) : []));

const NAMES = ['a', 'b', 'c'], yes = (/** @type {boolean} */ t) => (t ? 'true' : 'false'), tint = (/** @type {boolean} */ t) => (t ? 'green' : 'pink');

export const FIGURES = {
  // A formula with five places for variables: who binds whom?
  scope: {
    height: 250,
    desc: 'A formula with a quantifier for all, a quantifier exists, a relation R with two places and a predicate P with one place. Each place holds a variable. An arc leads from each bound variable to its quantifier, and free variables are marked.',
    draw(fig) {
      const P = fig.plane(290, 95, 1, 262, 84, true), B = 38; let v = ['x', 'x', 'x', 'y', 'z'], wide = false;
      const change = () => { goals.update(); draw(); }, b = fig.choice('sc-w', () => (wide ? 'wide' : 'narrow'), (/** @type {string} */ k) => { wide = k === 'wide'; change(); }), bound = () => binders(v, wide), free = () => [...new Set(v.slice(2).filter((_, i) => bound()[i] === null))].sort();
      const parts = () => (wide ? ['∀', 0, '(', '∃', 1, 'R(', 2, ',', 3, ')', '→', 'P(', 4, ')', ')'] : ['(', '∀', 0, '∃', 1, 'R(', 2, ',', 3, ')', ')', '→', 'P(', 4, ')']);
      const WIDTH = /** @type {Record<string, number>} */ ({ 'R(': 42, 'P(': 42, '→': 42, '∀': 34, '∃': 34 });
      function draw() {
        b(); fig.clear(); const w = parts(), len = w.map((t) => (typeof t === 'number' ? B : WIDTH[t] ?? 17)); let x = -len.reduce((s, l) => s + l, 0) / 2; /** @type {number[]} */ const at = [], ends = /** @type {number[]} */ ([]);
        w.forEach((t, i) => { const c = x + len[i] / 2; if (typeof t === 'number') at[t] = c; else P.text([c, 0], t, { 'font-size': 16 }, 0, 6); if (t === ')') ends.push(x + len[i]); x += len[i]; });
        const colour = (/** @type {number} */ i) => (i === 0 ? 'blue' : i === 1 ? 'yellow' : bound()[i - 2] === null ? 'pink' : ['blue', 'yellow'][/** @type {number} */ (bound()[i - 2])]);
        for (const [q, y, end] of [[0, -46, wide ? ends[2] : ends[0]], [1, -36, ends[0]]]) { const from = at[q] - B / 2 - 30, c = paint(q ? 'yellow' : 'blue'); P.path([[from, y + 6], [from, y], [end, y], [end, y + 6]], { stroke: c, 'stroke-width': 2.5 }); }
        P.text([at[0] - 49, -46], 'reach', { 'font-size': 12, 'text-anchor': 'start', ...mid('mute') }, 0, 17);
        bound().forEach((q, i) => { if (q === null) return; const from = at[i + 2], to = at[q], top = 20 + 0.15 * (from - to); P.path(Array.from({ length: 41 }, (_, k) => { const t = k / 40; return /** @type {Pt} */ ([from + (to - from) * t, B / 2 + 4 * top * t * (1 - t) * 0.72]); }), { stroke: paint(q ? 'yellow' : 'blue'), 'stroke-width': 2.5 }); });
        v.forEach((s, i) => cell(P, { key: `v${i}`, label: `${['the variable of ∀', 'the variable of ∃', 'first place of R', 'second place of R', 'the place of P'][i]}: ${s}`, box: corners(at[i] - B / 2, -B / 2, B, B), s, color: colour(i), size: 18, act: () => { v = v.map((u, k) => (k === i ? { x: 'y', y: 'z', z: 'x' }[u] : u)); change(); } }));
        const f = free(); fig.write(290, 208, f.length ? `free: ${f.join(', ')}` : 'no variable is free', { ...THICK, ...mid(f.length ? 'pink' : 'green') }); fig.write(290, 236, f.length ? 'this formula is not a sentence' : 'this formula is a sentence');
      }
      const now = () => `${free().map((x) => `$${x}$`).join(' and ')} ${free().length > 1 ? 'are' : 'is'} free.`, start = () => { v = ['x', 'x', 'x', 'y', 'z']; wide = false; };
      const goals = fig.goals({
        state: () => [v, wide],
        targets: [
          { goal: 'Let one variable of $R$ belong to $\\forall$ and the other one to $\\exists$.', setup: start, check: () => (bound().slice(0, 2).sort().join() === '0,1') || 'the two variables of $R$ do not belong to different quantifiers.', hint: 'The two quantifiers need different variables. If both have $x$, the nearer one wins.', why: 'An occurrence belongs to the nearest quantifier with the same variable that reaches it. So $\\forall x\\,\\exists x\\,R(x,x)$ says the same as $\\exists x\\,R(x,x)$.' },
          { goal: 'Leave the brackets as they are, and make a sentence.', setup: start, impossible: true, check: () => (wide ? 'choose the first brackets.' : now()), why: 'Here $\\forall$ reaches only as far as the bracket. So the variable of $P$ is free, whatever we call it. If it is called $x$, the same letter is bound in one place and free in another.' },
          { goal: 'Now make a sentence with the other brackets.', setup: start, check: () => (wide ? !free().length || now() : 'choose the other brackets.'), hint: 'Which quantifier reaches $P$?', why: 'The brackets decide how far a quantifier reaches. $\\forall x$ now reaches $P$, but $\\exists$ still does not.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A relation on three elements, and two orders of the quantifiers.
  relation: {
    height: 320,
    desc: 'On the left three elements a, b and c with arrows between them, where an arrow from x to y means R(x, y). On the right the same relation as a table with three rows and three columns. Below stand the truth values of the two sentences: for all x there is y with R(x, y), and there is y such that for all x R(x, y).',
    draw(fig) {
      const G = fig.plane(140, 122, 52, 2.3, 2.2, true), T = fig.plane(430, 122, 52, 2.6, 2.2, true), at = /** @type {Pt[]} */ ([[0, 1.05], [-1.2, -0.95], [1.2, -0.95]]), start = () => [[false, true, false], [false, false, false], [false, true, false]]; let R = start();
      const change = () => { goals.update(); draw(); }, Q = () => quantifiers(R);
      function draw() {
        fig.clear(); const q = Q(), mark = q.full[0];
        R.forEach((r, x) => r.forEach((on, y) => {
          const c = y === mark ? 'green' : 'blue';
          if (on && x !== y) arrow(G, at[x], at[y], c, { bend: 0.16, gap: 0.36, head: 0.24 });
          if (on && x === y) { const o = /** @type {Pt} */ (x === 0 ? [0, 1.68] : [at[x][0] * 1.4, at[x][1] - 0.48]); G.ring(o, 0.33, { stroke: paint(c), 'stroke-width': 2.5 }); }
          cell(T, { key: `r${x}${y}`, label: `R(${NAMES[x]}, ${NAMES[y]}): ${yes(on)}`, on, box: corners(-1.3 + y, 0.35 - x, 0.92, 0.92), s: on ? 'R' : '', color: c, act: () => { R = R.map((s, i) => s.map((t, j) => (i === x && j === y ? !t : t))); change(); } });
        }));
        at.forEach((z, i) => { const dead = q.stuck.includes(i); G.dot(z, 14, dead ? wash('pink', 30) : 'var(--panel2)', { stroke: paint(dead ? 'pink' : i === mark ? 'green' : 'mute'), 'stroke-width': 2.5 }); G.text(z, NAMES[i], THICK, 0, 5); });
        NAMES.forEach((s, i) => { T.text([-1.7, 0.81 - i], s, { ...THICK, ...mid(q.stuck.includes(i) ? 'pink' : 'ink') }, 0, 5); T.text([-0.84 + i, 1.55], s, { ...THICK, ...mid(i === mark ? 'green' : 'ink') }, 0, 5); });
        T.text([-1.85, 1.55], 'x \\ y', { 'font-size': 12, ...mid('mute') }, 0, 5);
        fig.write(290, 268, `∀x ∃y R(x, y): ${yes(q.each)}${q.each ? '' : `, there is no y for x = ${NAMES[q.stuck[0]]}`}`, { ...THICK, ...mid(tint(q.each)) }); fig.write(290, 298, `∃y ∀x R(x, y): ${yes(q.one)}${q.one ? `, take y = ${NAMES[mark]}` : ''}`, { ...THICK, ...mid(tint(q.one)) });
      }
      const say = () => `$\\forall x\\,\\exists y\\,R(x,y)$ is ${yes(Q().each)}, and $\\exists y\\,\\forall x\\,R(x,y)$ is ${yes(Q().one)}.`, setup = () => { R = start(); }, loops = () => R.some((r, i) => r[i]), n = () => R.flat().filter(Boolean).length;
      const goals = fig.goals({
        state: () => R,
        targets: [
          { goal: 'Make $\\forall x\\,\\exists y\\,R(x,y)$ true and $\\exists y\\,\\forall x\\,R(x,y)$ false.', setup, check: () => (Q().each && !Q().one) || say(), hint: 'Each row needs a cell, but no column may be full.', why: 'In the first sentence $y$ comes after $x$, so each $x$ may have its own $y$. In the second one the same $y$ must be good for all $x$.' },
          { goal: 'Make $\\exists y\\,\\forall x\\,R(x,y)$ true and $\\forall x\\,\\exists y\\,R(x,y)$ false.', setup, impossible: true, check: () => say(), why: 'If one $y$ is good for all $x$, then each $x$ has a $y$, namely this one. So $\\exists y\\,\\forall x$ implies $\\forall x\\,\\exists y$ in every structure, for every formula in place of $R$.' },
          { goal: 'Make $\\forall x\\,\\exists y\\,R(x,y)$ true with three arrows and without loops, so that no element has two arrows into it.', setup, check: () => (!Q().each ? say() : loops() ? 'there is a loop.' : n() > 3 ? 'there are more than three arrows.' : new Set(R.map((r) => r.indexOf(true))).size === 3 || 'one element has two arrows into it.'), hint: 'Follow the arrows. Where can the last one go?', why: 'The arrows form a circle. On a finite set there is always a circle if every element has an arrow out of it. If $R$ is an order, circles are forbidden. So an order in which every element has a larger one is always infinite.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Derivations with modus ponens, beside the truth values of the lines.
  proof: {
    height: 300,
    desc: 'On the left the premises and on the right the lines derived so far. Two chosen lines give a new one by modus ponens. Below are the truth values of p, q and r, and each line shows if it is true for these values.',
    draw(fig) {
      const P = fig.plane(290, 126, 1, 232, 116, true); let set = 'chain'; /** @type {Formula[]} */ let got = []; let pick = -1, note = 'choose two lines'; /** @type {Record<string, boolean>} */ let v = { p: true, q: false, r: true };
      const change = () => { goals.update(); draw(); }, load = (/** @type {string} */ k) => { set = k; got = []; pick = -1; note = 'choose two lines'; v = { p: true, q: k === 'back', r: k === 'chain' }; }, b = fig.choice('pf-s', () => set, (/** @type {string} */ k) => { load(k); change(); });
      const all = () => [...PREMISES[set], ...got], premises = () => PREMISES[set].every((f) => truth(f, v)), has = (/** @type {string} */ s) => all().some((f) => show(f) === s);
      fig.press('pf-r', () => { note = got.length ? 'choose two lines' : 'there is no derived line to remove'; got = []; pick = -1; change(); });
      const tap = (/** @type {number} */ i) => {
        if (pick < 0 || pick === i) { pick = pick === i ? -1 : i; note = pick < 0 ? 'choose two lines' : 'choose the second line'; } else {
          const f = ponens(all()[pick], all()[i]); pick = -1; if (!f) note = 'modus ponens does not fit these two lines'; else if (has(show(f))) note = `${show(f)} is already there`; else { got = [...got, f]; note = `new line: ${show(f)}`; }
        }
        change();
      };
      function draw() {
        b(); fig.clear(); P.text([-116, 100], 'premises', mid('mute'), 0, 5); P.text([116, 100], 'derived', mid('mute'), 0, 5);
        all().forEach((f, i) => { const first = i < PREMISES[set].length, k = first ? i : i - PREMISES[set].length, t = truth(f, v), x = first ? -230 : 6, y = 44 - 46 * k; P.path(corners(x, y, 224, 40), { close: 1, stroke: paint(i === pick ? 'yellow' : tint(t)), 'stroke-width': i === pick ? 4 : 2, fill: wash(tint(t), 14) }); P.text([x + 92, y + 20], show(f), THICK, 0, 5); P.text([x + 199, y + 20], t ? 'true' : 'false', { 'font-size': 12, ...onWash(tint(t)) }, 0, 5); P.tap(`l${i}`, `line ${i + 1}: ${show(f)}, ${yes(t)}`, i === pick, corners(x, y, 224, 40), () => tap(i)); });
        ['p', 'q', 'r'].forEach((s, i) => cell(P, { key: `v${s}`, label: `${s} is ${yes(v[s])}`, on: v[s], box: corners(-230 + 158 * i, -114, 144, 40), s: `${s}: ${yes(v[s])}`, color: v[s] ? 'green' : 'pink', act: () => { v = { ...v, [s]: !v[s] }; change(); } }));
        fig.write(290, 264, note, mid(/not|no derived|already/.test(note) ? 'pink' : 'yellow')); fig.write(290, 290, premises() ? 'all premises are true for these values' : 'not all premises are true for these values', mid(premises() ? 'green' : 'mute'));
      }
      const need = (/** @type {string} */ k) => set !== k && `choose the ${k === 'chain' ? 'first' : 'second'} premises.`;
      const goals = fig.goals({
        state: () => [set, got, v],
        targets: [
          { goal: 'Derive $r$ from $p$, $p\\to q$ and $p\\to(q\\to r)$.', setup: () => load('chain'), check: () => need('chain') || has('r') || '$r$ is not derived yet.', hint: 'Use $p$ twice.', why: 'The lines $q$ and $q\\to r$ come first, and they give $r$. This is a formal proof: each line is a premise or comes from two earlier lines.' },
          { goal: 'Make all premises true and a derived line false.', setup: () => { load('chain'); got = ['q']; }, impossible: true, check: () => need('chain') || (!got.length ? 'derive a line first.' : !premises() ? 'not all premises are true.' : 'all derived lines are true.'), why: 'If $\\varphi$ and $\\varphi\\to\\psi$ are true, then $\\psi$ is true. So each step keeps the truth, and by induction all lines are true. The next theorem says this for all proofs.' },
          { goal: 'The premises are $p\\to q$ and $q$. Show that $p$ does not follow.', setup: () => load('back'), check: () => need('back') || (!premises() ? 'not all premises are true.' : !v.p || '$p$ is true for these values.'), hint: 'Change the truth values, not the lines.', why: 'With $p$ false and $q$ true both premises are true, but $p$ is not. Each derived line would be true too, so no derivation can give $p$, however long it is.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The model made of the terms c, f(c), f(f(c)), …
  terms: {
    height: 330,
    desc: 'A row of cells for the terms c, f(c), f of f(c) and so on. Two chosen terms become equal in the theory. Below stands the model whose elements are the terms, where equal terms are one element, and arrows show the function f.',
    draw(fig) {
      const P = fig.plane(290, 118, 1, 262, 108, true); /** @type {number[] | null} */ let eq = null; let pick = -1, d = false, note = 'choose two terms to make them equal';
      const change = () => { goals.update(); draw(); }, name = (/** @type {number} */ n) => (n < 0 ? 'd' : n === 0 ? 'c' : n === 1 ? 'f(c)' : `f^{${n}}(c)`), tex = (/** @type {number} */ n) => (n === 0 ? 'c' : n === 1 ? 'f(c)' : `f^{${n}}(c)`), M = () => termModel(eq, d), start = () => { eq = null; pick = -1; d = false; note = 'choose two terms to make them equal'; };
      const b = fig.choice('te-d', () => d, (/** @type {string} */ k) => { d = k === 'true'; change(); });
      fig.press('te-r', () => { note = eq ? 'choose two terms to make them equal' : 'there is no equation to remove'; eq = null; pick = -1; change(); });
      const tap = (/** @type {number} */ n) => { if (pick < 0) { pick = n; note = `choose the term that is equal to ${name(n)}`; } else if (pick === n) { pick = -1; note = 'choose two terms to make them equal'; } else { eq = [Math.min(pick, n), Math.max(pick, n)]; pick = -1; note = `the theory says ${name(eq[0])} = ${name(eq[1])}`; } change(); };
      function draw() {
        b(); fig.clear(); const m = M();
        for (let n = 0; n <= 5; n++) { const lit = n === pick || !!eq?.includes(n); cell(P, { key: `t${n}`, label: `the term ${n ? `f applied ${n} times to c` : 'c'}`, on: lit, box: corners(-262 + 88 * n, 62, 84, 44), s: name(n), color: 'yellow', size: 14, act: () => tap(n) }); }
        // The elements: a row, then a circle.
        const first = d ? -1 : 0, tail = Math.min(m.tail, 7), step = 64, row = eq ? tail : 6 + +d, r = eq ? 17 + 6.4 * m.cycle : 0, left = eq ? -((tail - 1) * step + (tail ? step : 0) + 2 * r) / 2 : -((row - 1) * step + 30) / 2, cy = -28;
        const spot = (/** @type {number} */ k) => /** @type {Pt} */ (k < row ? [left + k * step, cy] : [left + row * step + r - r * Math.cos((2 * Math.PI * (k - row)) / m.cycle), cy + r * Math.sin((2 * Math.PI * (k - row)) / m.cycle)]), n = eq ? m.size : row;
        for (let k = 0; k < n; k++) { const last = k === n - 1; if (last && !eq) continue; const to = last ? row : k + 1; if (to === k) { P.path(circle([spot(k)[0] + 15, cy], 13), { stroke: paint('blue'), 'stroke-width': 2.5 }); continue; } arrow(P, spot(k), spot(to), 'blue', { gap: 13, head: 11, bend: eq && k >= row ? 4 : 0 }); }
        for (let k = 0; k < n; k++) { const s = first + k, c = s < 0 ? 'orange' : 'green'; P.dot(spot(k), 7, paint(c)); if (s <= 0 || !eq && s < 3 || eq && s === Math.min(...eq)) P.text(spot(k), name(s), THICK, k >= row ? -18 : 0, k >= row ? 25 : -14); }
        if (!eq) P.text([spot(n - 1)[0] + 26, cy], '…', { 'font-size': 20 }, 0, 4);
        fig.write(290, 256, note, mid(note.startsWith('there is no') ? 'pink' : 'yellow')); fig.write(290, 284, m.size === Infinity ? 'the model is infinite' : `the model has ${m.size} element${m.size === 1 ? '' : 's'}`, THICK); const pre = d || m.onto; fig.write(290, 312, `∃x f(x) = c is ${yes(pre)} in the model`, mid(tint(pre)));
      }
      const goals = fig.goals({
        state: () => [eq, d],
        targets: [
          { goal: 'Make a model with three elements. Use no new constant.', setup: start, check: () => (d ? 'the constant $d$ is there.' : M().size === 3 || (eq ? `the model has $${M().size}$ element${M().size === 1 ? '' : 's'}.` : 'the model is infinite.')), hint: 'Which term must be equal to an earlier one?', why: 'If $f^3(c)$ is equal to one of the terms $c$, $f(c)$, $f^2(c)$, all later terms are old ones too. The equation gives the model, and there is nothing else to choose.' },
          { goal: 'Make $\\exists x\\,f(x)=c$ true, but keep the model infinite.', setup: start, check: () => (M().size < Infinity ? 'the model is finite.' : d || 'no element goes to $c$.'), hint: 'The theory needs a name for the element that we look for.', why: 'A theory can say $\\exists x\\,f(x)=c$ without a term for this $x$. Then the terms alone are not a model of it. The new constant $d$ with $f(d)=c$ is a witness.' },
          { goal: 'Let every element be a value of $f$, but let $f$ send two elements to the same one.', setup: start, impossible: true, check: () => (M().onto ? '$f$ is injective.' : M().injective ? '$f$ is injective, and one element is not a value.' : 'the first element is not a value of $f$.'), why: 'Every element comes from the first one by $f$. If the first one is a value too, the terms form one circle, and $f$ is a bijection. Other structures can have such an $f$, but in them some elements have no name. The model of terms has only elements with names.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // c > 0, c > 1, … in the natural numbers and in a larger model.
  nonstandard: {
    height: 318,
    desc: 'A row of natural numbers and, in the second model, a second row of elements that are larger than all of them. The point c can be moved. The sentences c > 0, c > 1 and so on are tested for its place.',
    draw(fig) {
      const P = fig.plane(290, 110, 50, 5.2, 2.1, true), slider = fig.control('ns-n', 3); let big = false, n = 3; /** @type {Pt} */ let c = [2, 0];
      const change = () => { goals.update(); draw(); }, b = fig.choice('ns-m', () => (big ? 'big' : 'N'), (/** @type {string} */ k) => { big = k === 'big'; if (!big && c[1]) c = [8, 0]; change(); }); slider.addEventListener('input', () => { n = +slider.value; change(); });
      const all = () => n === 9, broken = () => (c[1] ? 0 : Math.max(0, (all() ? Infinity : n) - c[0])), X = (/** @type {number} */ k) => k - 4.6, place = (/** @type {Pt} */ z) => /** @type {Pt} */ (z[1] ? [z[0], -0.9] : [X(z[0]), 1.1]), name = (/** @type {Pt} */ z) => (z[1] ? (z[0] ? `ω ${z[0] < 0 ? '−' : '+'} ${Math.abs(z[0])}` : 'ω') : String(z[0]));
      function draw() {
        b(); slider.value = String(n); fig.control('ns-n-v').textContent = all() ? 'all of them' : `c > 0, …, c > ${n - 1}`.replace('c > 0, …, c > 0', 'c > 0').replace('c > 0, …, c > 1', 'c > 0, c > 1'); fig.clear();
        P.path([[X(0), 1.1], [X(8), 1.1]], { stroke: paint('line'), 'stroke-width': 2 }); for (let k = 0; k <= 8; k++) { const bad = !c[1] && k >= c[0] && (all() || k < n), asked = all() || k < n; P.dot([X(k), 1.1], 5, paint(bad ? 'pink' : asked ? 'green' : 'mute')); P.text([X(k), 1.1], String(k), { 'font-size': 13, ...mid(bad ? 'pink' : asked ? 'green' : 'mute') }, 0, 27); } P.text([X(8.75), 1.1], '…', { 'font-size': 20 }, 0, 4);
        if (big) { P.path([[-3.4, -0.9], [3.4, -0.9]], { stroke: paint('line'), 'stroke-width': 2 }); for (let k = -3; k <= 3; k++) { P.dot([k, -0.9], 5, paint('blue')); if (k % 2 === 0) P.text([k, -0.9], name([k, 1]), { 'font-size': 13, ...mid('blue') }, 0, 27); } for (const x of [-3.9, 3.9]) P.text([x, -0.9], '…', { 'font-size': 20 }, 0, 4); }
        P.drag('c', 'the place of c', place(c), { step: 1, say: () => name(c), color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => (d[1] ? (big ? (d[1] < 0 ? [Math.max(-3, Math.min(3, Math.round(place(c)[0]))), 1] : [Math.max(0, Math.min(8, Math.round(place(c)[0] + 4.6))), 0]) : c) : c[1] ? [Math.max(-3, Math.min(3, c[0] + d[0])), 1] : [Math.max(0, Math.min(8, c[0] + d[0])), 0]).concat('at') }, (/** @type {any[]} */ w) => { const z = /** @type {Pt} */ (w[2] ? [w[0], w[1]] : big && w[1] < 0 ? [Math.max(-3, Math.min(3, w[0])), 1] : [Math.max(0, Math.min(8, w[0] + 5)), 0]); if (z[0] !== c[0] || z[1] !== c[1]) { c = z; change(); } });
        P.text(place(c), 'c', { ...THICK, ...mid('yellow') }, 0, -16);
        const k = broken(); fig.write(290, 246, big ? 'the second row comes after all numbers' : 'the row of the natural numbers', mid('mute')); fig.write(290, 274, `c = ${name(c)}`, THICK); fig.write(290, 302, !k ? 'all chosen sentences are true' : k === Infinity ? `c > ${c[0]} is false, and so are all later ones` : k === 1 ? `c > ${c[0]} is false` : `c > ${c[0]}${k === 2 ? ' and' : ', …,'} c > ${n - 1} are false`, { ...THICK, ...mid(k ? 'pink' : 'green') });
      }
      const start = (/** @type {number} */ m) => () => { big = false; n = m; c = [2, 0]; }, now = () => (broken() ? `$c>${c[0]}$ is false.` : 'choose more sentences.');
      const goals = fig.goals({
        state: () => [big, n, c],
        targets: [
          { goal: 'Make the first seven sentences true in $\\mathbb N$.', setup: start(7), check: () => (big ? 'choose $\\mathbb N$.' : n < 7 || all() ? 'choose seven sentences.' : !broken() || now()), hint: 'Move $c$ to the right.', why: 'For every finite part of the sentences there is a number that is large enough. So every finite part is satisfiable.' },
          { goal: 'Make all sentences true in $\\mathbb N$.', setup: start(9), impossible: true, check: () => (big ? 'choose $\\mathbb N$.' : all() ? now() : 'choose all sentences.'), why: 'If $c$ is the number $m$, the sentence $c\\gt m$ is false. Each finite part has a solution, but there is no common one in $\\mathbb N$.' },
          { goal: 'Make all sentences true in another model.', setup: start(9), check: () => (!all() ? 'choose all sentences.' : !big ? 'choose the larger model.' : !broken() || now()), hint: 'Is there an element that is larger than each number?', why: 'Compactness promises such a model. It has the same true sentences as $\\mathbb N$, and $c$ is larger than each number of the first row. The figure shows only one part of it: there are many rows like the second one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which sizes can the models of some sentences have?
  sizes: {
    height: 270,
    desc: 'Four sentences that can be switched on. Below them cells for the sizes 1 to 8 and for the first three infinite cardinals. A size is lit if the chosen sentences have a model of this size.',
    draw(fig) {
      const P = fig.plane(290, 112, 1, 250, 102, true); /** @type {string[]} */ let on = ['three'];
      const SHOWN = [1, 2, 3, 4, 5, 6, 7, 8, Infinity], change = () => { goals.update(); draw(); }, fits = (/** @type {number} */ n) => SIZES.every((s) => !on.includes(s.key) || s.ok(n)), list = () => SHOWN.filter(fits);
      function draw() {
        fig.clear(); SIZES.forEach((s, i) => { const lit = on.includes(s.key); cell(P, { key: s.key, label: s.say, on: lit, box: corners(i % 2 ? 6 : -250, i < 2 ? 56 : 8, 244, 42), s: s.say, color: 'yellow', size: 13, act: () => { on = lit ? on.filter((k) => k !== s.key) : [...on, s.key]; change(); } }); });
        ['1', '2', '3', '4', '5', '6', '7', '8', 'ℵ_0', 'ℵ_1', 'ℵ_2'].forEach((s, i) => { const lit = fits(i < 8 ? i + 1 : Infinity); cell(P, { on: lit, box: corners(-250 + 45 * i + (i > 7 ? 4 : 0), -86, 42, 42), s, color: i < 8 ? 'green' : 'blue' }); });
        P.text([-250, -18], 'sizes of the models', { 'text-anchor': 'start', ...mid('mute') }, 0, 5);
        const l = list(); fig.write(290, 246, !l.length ? 'the chosen sentences have no model' : l.length === 1 && l[0] < 9 ? `every model has ${l[0]} elements` : l.length === 1 ? 'every model is infinite' : l[l.length - 1] === Infinity ? 'there are finite and infinite models' : 'every model is finite', { ...THICK, ...mid(l.length ? 'green' : 'pink') });
      }
      const now = () => { const l = list(); return !l.length ? 'there is no model.' : l[l.length - 1] === Infinity ? (l.length > 1 ? 'there are finite and infinite models.' : 'there are models in every infinite size.') : `the sizes are $${l.join(',\\ ')}$.`; }, setup = () => { on = ['three']; };
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Let every model have exactly $4$ elements.', setup, check: () => list().join() === '4' || now(), hint: 'Which sentence excludes $3$?', why: 'One finite size can always be described: we say that there are at least $n$ and at most $n$ elements.' },
          { goal: 'Let every model be infinite.', setup, check: () => (list().length === 1 && list()[0] === Infinity) || now(), hint: 'One sentence is enough.', why: 'In a finite strict order we cannot go up forever, so some element has no larger one. So a single sentence can exclude all finite sizes.' },
          { goal: 'Let there be models of the size $\\aleph_0$, but none of the size $\\aleph_1$.', setup, impossible: true, check: () => now(), why: 'No choice of sentences can do this, also not one with other sentences than these four. If a theory in a countable language has an infinite model, it has models in all infinite sizes. This is the theorem of this section.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is there a y with these bounds?
  dense: {
    height: 354,
    desc: 'Three numbers x1, x2 and x3 on parallel lines, each with a condition for y: larger than the number, smaller, or none. The lowest line shows all y that satisfy the conditions. The order is that of the rational numbers or of the integers.',
    draw(fig) {
      const P = fig.plane(290, 134, 40, 6.6, 3.3, true), X = (/** @type {number} */ k) => k + 1.6, rows = [2.05, 0.65, -0.75], low = -2; let x = [-1, 2, 3], b = [-1, 1, 0], dense = true;
      const change = () => { goals.update(); draw(); }, o = fig.choice('de-o', () => (dense ? 'Q' : 'Z'), (/** @type {string} */ k) => { dense = k === 'Q'; change(); }), B = () => between(x, b, dense), pairs = () => eliminated(b), holds = () => pairs().every(([i, j]) => x[i] < x[j]);
      const bound = (/** @type {number} */ i) => (b[i] < 0 ? `x_${i + 1} < y` : b[i] > 0 ? `y < x_${i + 1}` : 'none');
      function draw() {
        o(); fig.clear(); const L = X(-4.4), R = X(4.6);
        rows.forEach((y, i) => { P.path([[L, y], [R, y]], { stroke: paint('line'), 'stroke-width': 2 }); if (b[i]) P.path([[X(x[i]), y], [b[i] < 0 ? R : L, y]], { stroke: paint('blue'), 'stroke-width': 5 }); cell(P, { key: `b${i}`, label: `the condition for x${i + 1}: ${b[i] < 0 ? 'y is larger' : b[i] > 0 ? 'y is smaller' : 'none'}`, on: b[i] !== 0, box: corners(-6.5, y - 0.42, 2.9, 0.84), s: bound(i), color: 'blue', act: () => { b = b.map((q, k) => (k === i ? { '-1': 1, 1: 0, 0: -1 }[q] : q)); change(); } }); });
        const { low: a, high: c, some } = B(); P.text([-5.05, low], 'all y', { ...THICK, ...mid(tint(some)) }, 0, 5); P.path([[L, low], [R, low]], { stroke: paint('line'), 'stroke-width': 2 });
        if (some && dense) P.path([[a === -Infinity ? L : X(a), low], [c === Infinity ? R : X(c), low]], { stroke: paint('green'), 'stroke-width': 6 });
        for (let k = -4; k <= 4; k++) { const hit = !dense && k > a && k < c; if (!dense) P.dot([X(k), low], hit ? 7 : 4, paint(hit ? 'green' : 'mute')); if (k % 2 === 0) P.text([X(k), low], num(k), { 'font-size': 13, ...mid('mute') }, 0, 25); }
        if (dense) for (const e of [a, c]) if (some && Number.isFinite(e)) P.dot([X(e), low], 5, 'var(--panel)', { stroke: paint('green'), 'stroke-width': 2.5 });
        rows.forEach((y, i) => { P.drag(`x${i + 1}`, `the number x${i + 1}`, [X(x[i]), y], { flat: true, step: 0.2, say: () => num(x[i]), ok: () => true, by: (/** @type {Pt} */ d) => [X(Math.max(-4, Math.min(4, x[i] + d[0]))), y], r: 8 }, (/** @type {Pt} */ w) => { const k = Math.max(-4, Math.min(4, Math.round(w[0] - 1.6))); if (k !== x[i]) { x = x.map((q, j) => (j === i ? k : q)); change(); } }); P.text([X(x[i]), y], `x_${i + 1}`, { ...THICK, 'font-size': 14 }, 0, -11); });
        const parts = b.map((q, i) => (q ? bound(i) : '')).filter(Boolean), p = pairs(); fig.write(290, 280, parts.length ? `∃y (${parts.join(' ∧ ')}) is ${yes(some)}` : 'there is no condition for y', { ...THICK, ...mid(tint(some)) });
        fig.write(290, 308, p.length ? `without y: ${p.map(([i, j]) => `x_${i + 1} < x_${j + 1}`).join(' ∧ ')}` : 'without y: always true', THICK); fig.write(290, 336, p.length ? `this is ${yes(holds())}` : dense ? 'the rational numbers have no ends' : 'the integers have no ends', mid(p.length ? tint(holds()) : 'mute'));
      }
      const start = (/** @type {boolean} */ q, /** @type {number[]} */ c) => () => { dense = q; x = [-1, 2, 3]; b = c; }, key = (/** @type {number[][]} */ p) => p.map((q) => q.join('')).join();
      const goals = fig.goals({
        state: () => [x, b, dense],
        targets: [
          { goal: 'Choose the conditions so that the formula without $y$ is $x_1\\lt x_2\\land x_1\\lt x_3$.', setup: start(true, [-1, 1, 0]), check: () => key(pairs()) === '01,02' || (pairs().length ? `the formula is $${pairs().map(([i, j]) => `x_${i + 1}\\lt x_${j + 1}`).join('\\land ')}$.` : 'the formula is always true.'), hint: '$y$ lies above $x_1$ and below the other two.', why: 'Between the largest lower bound and the smallest upper bound there must be room. This means that each lower bound is smaller than each upper bound.' },
          { goal: 'Three lower bounds: place $x_1,x_2,x_3$ so that there is no $y$.', setup: start(true, [-1, -1, -1]), impossible: true, check: () => (b.some((q) => q >= 0) ? 'every number must be a lower bound.' : 'there is a larger $y$.'), why: 'The order has no largest element. So there is always a $y$ above the largest $x_i$, and the formula is true for all $x_1,x_2,x_3$. This is where we use that there is no end.' },
          { goal: 'On the integers: let $x_1\\lt x_2$ be true, but let there be no $y$ with $x_1\\lt y\\lt x_2$.', setup: start(false, [-1, 1, 0]), check: () => (dense ? 'choose the integers.' : b.join() !== '-1,1,0' ? 'the conditions must be $x_1\\lt y$ and $y\\lt x_2$.' : x[0] >= x[1] ? '$x_1\\lt x_2$ is false.' : !B().some || 'there is a $y$ between them.'), hint: 'Move the two numbers close together.', why: 'For neighbours such as $1$ and $2$ there is no integer between them. So the rule fails, and here we need that the order is dense.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
