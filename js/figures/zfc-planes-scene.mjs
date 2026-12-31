// ABOUTME: The figures of the page on ZFC and ordinals: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/zfc-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, arrow, cell, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** A finite set of sets, written as its elements between braces in a fixed order. @param {string[]} e */
export const make = (e) => `{${[...new Set(e)].sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).join(',')}}`;
/** @param {string} s @returns {string[]} */
export function elements(s) {
  const out = /** @type {string[]} */ ([]); let depth = 0, from = 1;
  for (let i = 1; i < s.length - 1; i++) { if (s[i] === '{') depth++; if (s[i] === '}') depth--; if (s[i] === ',' && !depth) { out.push(s.slice(from, i)); from = i + 1; } }
  if (s.length > 2) out.push(s.slice(from, -1)); return out;
}
export const STEPS = {
  one: (/** @type {string} */ x) => make([x]),
  union: (/** @type {string} */ x) => make(elements(x).flatMap(elements)),
  power: (/** @type {string} */ x) => { const e = elements(x); return make(Array.from({ length: 2 ** e.length }, (_, m) => make(e.filter((__, i) => (m >> i) & 1)))); },
  next: (/** @type {string} */ x) => make([...elements(x), x]),
};
export const rank = (/** @type {string} */ s) => { let d = 0, m = 0; for (const c of s) { if (c === '{') m = Math.max(m, ++d); if (c === '}') d--; } return m - 1; };
export const leaves = (/** @type {string} */ s) => s.split('{}').length - 1;
/** The sets of the second figure, 0, 1, 2, 3 and {1}. */
export const FIVE = (() => { const o = '{}', a = STEPS.next(o), b = STEPS.next(a); return [o, a, b, STEPS.next(b), make([a])]; })();
/** Is the set of these sets transitive, and does ∈ compare any two of them? @param {boolean[]} on */
export function ordinal(on) {
  const A = FIVE.filter((_, i) => on[i]), hole = A.flatMap((s) => elements(s).filter((e) => !A.includes(e)).map((e) => [e, s]))[0], loose = A.flatMap((s, i) => A.slice(i + 1).filter((t) => !elements(s).includes(t) && !elements(t).includes(s)).map((t) => [s, t]))[0];
  return { hole, loose, size: A.length, transitive: !hole, ordered: !loose };
}
/** The sum of ordinals 0, 1, 2, …, ω (Infinity), as ω·w + n. @param {number[]} v */
export const sum = (v) => v.reduce((s, x) => (x === Infinity ? { w: s.w + 1, n: 0 } : { w: s.w, n: s.n + x }), { w: 0, n: 0 });
export const written = (/** @type {{ w: number, n: number }} */ { w, n }) => [w ? `ω${w > 1 ? `·${w}` : ''}` : '', n || !w ? String(n) : ''].filter(Boolean).join(' + ');
/** The rule n ↦ an + b, ω + n ↦ cn + d: two elements with the same value, and the first number without one. @param {number[]} r  a, b, c, d */
export function rule([a, b, c, d]) {
  const N = [...Array(60).keys()], left = N.map((n) => a * n + b), right = N.map((n) => c * n + d), twice = left.find((x) => right.includes(x));
  return { twice, missed: N.slice(0, 30).find((x) => !left.includes(x) && !right.includes(x)) };
}
/** The families of the figure on choices. Each set is a list of numbers or an interval, and says if it goes on to the left or right. @type {Record<string, { say: string, at?: number[], open?: [number, number], left?: boolean, right?: boolean }[]>} */
export const FAMILIES = {
  natural: [{ say: '{0, 2, 5}', at: [0, 2, 5] }, { say: '{3, 4, 5, …}', at: [3, 4, 5, 6, 7], right: true }, { say: '{1, 3, 5, …}', at: [1, 3, 5, 7], right: true }],
  whole: [{ say: '{…, −3, −2, −1}', at: [-7, -6, -5, -4, -3, -2, -1], left: true }, { say: '{−3, 3}', at: [-3, 3] }, { say: '{…, −4, −2, 1}', at: [-6, -4, -2, 1], left: true }],
  real: [{ say: '(0, 1)', open: [0, 1] }, { say: '(2, 5)', open: [2, 5] }, { say: '(−4, ∞)', open: [-4, Infinity], right: true }],
};
/** What a rule chooses from a set, or null. @type {Record<string, (s: { at?: number[], open?: [number, number], left?: boolean, right?: boolean }) => number | null>} */
export const RULES = {
  least: (s) => (s.left || !s.at ? null : Math.min(...s.at)),
  near: (s) => (s.at ? [...s.at].sort((x, y) => Math.abs(x) - Math.abs(y) || y - x)[0] : s.open && s.open[0] < 0 && s.open[1] > 0 ? 0 : null),
  middle: (s) => { if (s.left || s.right) return null; const m = s.at ? (Math.min(...s.at) + Math.max(...s.at)) / 2 : s.open ? (s.open[0] + s.open[1]) / 2 : 0; return s.at && !s.at.includes(m) ? null : m; },
};
/** The candidates for the size of the real numbers: the index of ℵ, and what we know. `limit`: it is the supremum of countably many smaller ones. */
export const ALEPHS = [{ s: '0' }, { s: '1' }, { s: '2' }, { s: '3' }, { s: 'ω', limit: true }, { s: 'ω+1' }];
/** Which axioms hold in V_α, for α = 3, ω, ω + 1, ω + ω and an inaccessible κ. */
export const STAGES = [{ s: '3', limit: false, infinite: false, good: false }, { s: 'ω', limit: true, infinite: false, good: true }, { s: 'ω+1', limit: false, infinite: true, good: false }, { s: 'ω+ω', limit: true, infinite: true, good: false }, { s: 'κ', limit: true, infinite: true, good: true }];
export const axioms = (/** @type {number} */ k) => ({ union: true, separation: true, pairing: STAGES[k].limit, power: STAGES[k].limit, infinity: STAGES[k].infinite, replacement: STAGES[k].good });

const HUES = ['blue', 'green', 'violet', 'orange', 'yellow'], NAMES = ['0', '1', '2', '3', '{1}'], called = (/** @type {string} */ s) => NAMES[FIVE.indexOf(s)];

export const FIGURES = {
  // Sets as boxes in boxes, made from the empty set.
  build: {
    height: 310,
    desc: 'A set is drawn as a box, and its elements are the boxes directly inside it. The empty set is an empty box. Buttons replace the set x by the set with the only element x, by the union of its elements, by the set of its subsets, or by x with x added as an element.',
    draw(fig) {
      const P = fig.plane(290, 112, 1, 262, 96, true); let x = '{}', note = 'choose a step';
      const change = () => { goals.update(); draw(); };
      fig.press('bu-s', (/** @type {string} */ k) => {
        if (k === 'back') { note = x === '{}' ? 'this is already the empty set' : 'back to the empty set'; x = '{}'; change(); return; }
        const big = k === 'power' && elements(x).length > 2, y = big ? '' : STEPS[/** @type {keyof typeof STEPS} */ (k)](x);
        if (big || leaves(y) > 8 || rank(y) > 4) note = 'the next set is too large for the picture'; else { note = y === x ? 'this step gives the same set' : 'the box was replaced'; x = y; }
        change();
      });
      function draw() {
        fig.clear();
        const wide = (/** @type {string} */ s) => { const e = elements(s); return e.length ? e.reduce((t, q) => t + wide(q), 0) + 0.22 * (e.length + 1) : 1; }, u = Math.min(110, 520 / wide(x));
        const put = (/** @type {string} */ s, /** @type {number} */ l, /** @type {number} */ d) => {
          const w = wide(s) * u, h = 184 - 34 * d, c = HUES[rank(s)]; P.path(corners(l, -h / 2, w, h), { close: 1, stroke: paint(c), 'stroke-width': 2, fill: wash(c, 9) });
          let q = l + 0.22 * u; const e = elements(s); if (!e.length) P.text([l + w / 2, 0], '∅', { 'font-size': 14, ...onWash(c) }, 0, 5); for (const t of e) { put(t, q, d + 1); q += wide(t) * u + 0.22 * u; }
        };
        put(x, (-wide(x) * u) / 2, 0); const n = elements(x).length;
        fig.write(290, 244, `x has ${n} element${n === 1 ? '' : 's'}`, THICK); fig.write(290, 272, FIVE.includes(x) && x !== FIVE[4] ? `x is the set that we call ${called(x)} below` : 'elements are the boxes directly inside', mid('mute')); fig.write(290, 300, note, mid('yellow'));
      }
      const setup = () => { x = '{}'; note = 'choose a step'; };
      const goals = fig.goals({
        state: () => x,
        targets: [
          { goal: 'Build the set $\\{\\emptyset,\\{\\emptyset\\}\\}$.', setup, check: () => x === FIVE[2] || (x === '{}' ? 'this is the empty set.' : 'this is another set.'), hint: 'What are the subsets of $\\{\\emptyset\\}$?', why: 'The set of subsets of $\\emptyset$ is $\\{\\emptyset\\}$, with one element. The set of subsets of $\\{\\emptyset\\}$ has two elements. So the empty set and the steps are enough to get sets with several elements.' },
          { goal: 'Build a set that is an element of itself.', setup, impossible: true, check: () => 'none of the inner boxes is equal to the whole box.', why: 'The box of an element is always smaller than the box around it. For all sets this is a consequence of the axiom of regularity.' },
          { goal: 'Build a set with four elements, one of which is $\\{\\{\\emptyset\\}\\}$.', setup, check: () => { const e = elements(x); return e.length !== 4 ? `the set has $${e.length}$ ${e.length === 1 ? 'element' : 'elements'}.` : e.includes(FIVE[4]) || 'this element is missing.'; }, hint: 'Which set has $\\{\\{\\emptyset\\}\\}$ as a subset?', why: 'One way is to take the four subsets of $\\{\\emptyset,\\{\\emptyset\\}\\}$: they are $\\emptyset$, $\\{\\emptyset\\}$, $\\{\\{\\emptyset\\}\\}$ and the set itself. There are other ways.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which sets of small sets are ordinals?
  ordinals: {
    height: 380,
    desc: 'Five sets as points: 0, 1, 2, 3 and the set with the only element 1. An arrow leads from an element to each set that contains it. The reader chooses some of the points as the elements of a set A.',
    draw(fig) {
      const P = fig.plane(290, 148, 74, 3.3, 1.95, true), at = /** @type {Pt[]} */ ([[-2.8, -0.2], [-1, -0.2], [1, -0.2], [2.8, -0.2], [-1, -1.45]]); let on = [false, true, false, true, false];
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear();
        for (const [i, j, b] of [[0, 1, 0], [1, 2, 0], [2, 3, 0], [0, 2, 0.45], [1, 3, 0.45], [0, 3, 0.78], [1, 4, 0]]) arrow(P, at[i], at[j], on[i] && on[j] ? 'yellow' : 'mute', { bend: b, gap: 0.33, head: 0.2, width: on[i] && on[j] ? 3 : 1.5 });
        at.forEach((z, i) => { const c = on[i] ? 'yellow' : 'blue'; P.dot(z, 17, 'var(--panel)'); P.dot(z, 17, wash(c, 20), { stroke: paint(c), 'stroke-width': on[i] ? 3 : 2 }); P.text(z, NAMES[i], { ...THICK, 'font-size': 14 }, 0, 5); P.tap(`v${i}`, `${NAMES[i]} as an element of A`, on[i], corners(z[0] - 0.42, z[1] - 0.42, 0.84, 0.84), () => { on = on.map((q, k) => (k === i ? !q : q)); change(); }); });
        const r = ordinal(on); fig.write(290, 306, `A = {${NAMES.filter((_, i) => on[i]).join(', ')}}`, THICK); fig.write(290, 334, r.hole ? `${called(r.hole[0])} is in ${called(r.hole[1])}, but not in A` : 'A is transitive', mid(r.hole ? 'pink' : 'green')); fig.write(290, 362, r.loose ? `no arrow joins ${called(r.loose[0])} and ${called(r.loose[1])}` : r.size > 1 ? 'arrows compare all elements' : 'there is nothing to compare', mid(r.loose ? 'pink' : 'green'));
      }
      const setup = () => { on = [false, true, false, true, false]; }, now = () => { const r = ordinal(on); return r.hole ? '$A$ is not transitive.' : r.loose ? 'two elements cannot be compared.' : `$A$ is an ordinal with $${r.size}$ ${r.size === 1 ? 'element' : 'elements'}.`; };
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Let $A$ be an ordinal with four elements.', setup, check: () => { const r = ordinal(on); return (r.transitive && r.ordered && r.size === 4) || now(); }, hint: 'Which elements must be there if $3$ is one?', why: 'This is the ordinal $4=\\{0,1,2,3\\}$. Each ordinal has exactly the smaller ordinals as elements.' },
          { goal: 'Let $A$ be transitive, but not an ordinal.', setup, check: () => { const r = ordinal(on); return (r.transitive && !r.ordered) || now(); }, hint: 'Use $\\{1\\}$.', why: 'Every element of an element of $A$ is in $A$. But neither is $0$ an element of $\\{1\\}$, nor $\\{1\\}$ an element of $0$. So $\\in$ is not an order on $A$.' },
          { goal: 'Let $A$ be an ordinal with the element $\\{1\\}$.', setup, impossible: true, check: () => (on[4] ? now() : '$\\{1\\}$ is not in $A$.'), why: 'If $\\{1\\}$ is in $A$, then so is $1$, and then also $0$. But $0$ and $\\{1\\}$ cannot be compared. Every element of an ordinal is itself an ordinal, and $\\{1\\}$ is none.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A sum of three ordinals, drawn as points one after the other.
  sums: {
    height: 300,
    desc: 'Three blocks beside each other. Each block is empty or contains one point, two points or infinitely many points that come closer and closer together. Points with infinitely many points before them are marked.',
    draw(fig) {
      const P = fig.plane(290, 104, 1, 262, 88, true), KINDS = [0, 1, 2, Infinity]; let v = [Infinity, 1, 2]; const name = (/** @type {number} */ x) => (x === Infinity ? 'ω' : String(x));
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear();
        v.forEach((x, i) => {
          const l = -262 + 176 * i, far = v.slice(0, i).includes(Infinity), c = far ? 'yellow' : 'blue'; P.path(corners(l, 4, 170, 78), { close: 1, stroke: paint('line'), 'stroke-width': 1.5, fill: 'var(--inset)' });
          const X = x === Infinity ? Array.from({ length: 16 }, (_, k) => 10 + 150 * (1 - 0.78 ** k)) : x === 2 ? [55, 115] : x ? [85] : [];
          X.forEach((q, k) => { const h = x === Infinity ? 30 * 0.88 ** k : 30; P.path([[l + q, 43 - h], [l + q, 43 + h]], { stroke: paint(c), 'stroke-width': x === Infinity ? Math.max(1.2, 4 * 0.88 ** k) : 4 }); });
          cell(P, { key: `b${i}`, label: `block ${i + 1}: ${name(x)}`, box: corners(l, -72, 170, 50), s: name(x), color: 'violet', act: () => { v = v.map((q, k) => (k === i ? KINDS[(KINDS.indexOf(q) + 1) % 4] : q)); change(); } });
        });
        const s = sum(v); fig.write(290, 226, `${v.map(name).join(' + ')} = ${written(s)}`, THICK); const k = far(); fig.write(290, 254, k === 0 ? 'there are no yellow points' : k === Infinity ? 'there are infinitely many yellow points' : k === 1 ? 'there is one yellow point' : `there are ${k} yellow points`, mid('yellow')); fig.write(290, 282, s.w && !s.n || !s.w && !s.n ? 'there is no last point' : 'there is a last point', mid('mute'));
      }
      const far = () => v.reduce((t, x, i) => t + (v.slice(0, i).includes(Infinity) ? x : 0), 0), setup = () => { v = [Infinity, 1, 2]; }, now = () => `the sum is $${written(sum(v)).replace(/ω/g, '\\omega').replace('·', '\\cdot')}$.`;
      const goals = fig.goals({
        state: () => v,
        targets: [
          { goal: 'Use no empty block, and get the sum $\\omega$.', setup, check: () => (v.includes(0) ? 'a block is empty.' : (sum(v).w === 1 && sum(v).n === 0) || now()), hint: 'Where can finitely many points stand without being noticed?', why: 'Points before $\\omega$ only move the others: we count them first and then go on. So $1+\\omega=\\omega$.' },
          { goal: 'Let exactly one point have infinitely many points before it.', setup, check: () => far() === 1 || 'look at the yellow points.', hint: 'It must be the last point.', why: 'This is $\\omega+1$. It has a last point, and $\\omega$ has none. So $\\omega+1\\ne1+\\omega$.' },
          { goal: 'Let the last block be one point, and let the sum be $\\omega$.', setup, impossible: true, check: () => (v[2] !== 1 ? 'the last block is not one point.' : now()), why: 'Then the sum has a last point. In $\\omega$ every point has a next one, so no block before it can help.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two copies of the natural numbers, one after the other, sent to one copy.
  counting: {
    height: 370,
    desc: 'Above, the ordinal omega plus omega: the numbers 0, 1, 2 and so on, and after all of them omega, omega plus 1 and so on. Below, the natural numbers. Two rules send the points above to numbers below, and four buttons change the rules.',
    draw(fig) {
      const P = fig.plane(290, 136, 1, 262, 126, true), START = [1, 0, 1, 0]; let r = [...START]; const X = (/** @type {number} */ k) => -240 + 43.6 * k, top = (/** @type {number} */ n, /** @type {number} */ i) => -246 + 262 * i + 225 * (1 - 0.72 ** n);
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const { twice, missed } = rule(r);
        [0, 1].forEach((i) => { const c = i ? 'orange' : 'blue', a = r[2 * i], b = r[2 * i + 1]; for (let n = 0; n < 12; n++) { const y = a * n + b; if (y < 12) P.path([[top(n, i), 78], [X(y), 6]], { stroke: paint(c), 'stroke-width': Math.max(1, 2.2 * 0.9 ** n) }); P.dot([top(n, i), 78], Math.max(1.5, 6 * 0.82 ** n), paint(c)); } P.text([top(0, i), 78], i ? 'ω' : '0', { 'font-size': 14, ...THICK, ...mid(c) }, 0, -12); });
        for (let y = 0; y < 12; y++) { const hit = [0, 1].map((i) => (y - r[2 * i + 1]) % r[2 * i] === 0 && y >= r[2 * i + 1]), k = +hit[0] + +hit[1]; P.dot([X(y), 6], 6, paint(k > 1 ? 'pink' : k ? 'green' : 'mute')); P.text([X(y), 6], String(y), { 'font-size': 13, ...mid(k > 1 ? 'pink' : k ? 'green' : 'mute') }, 0, 22); }
        [0, 1].forEach((i) => { const c = i ? 'orange' : 'blue', l = -262 + 268 * i; [0, 1].forEach((j) => { const k = 2 * i + j; cell(P, { key: `r${k}`, label: `${i ? 'second' : 'first'} rule, ${j ? 'added number' : 'factor'} ${r[k]}`, box: corners(l + 130 * j, -114, 124, 50), s: j ? `+ ${r[k]}` : `${r[k]} · n`, color: c, act: () => { r = r.map((q, m) => (m === k ? (j ? (q + 1) % 3 : (q % 3) + 1) : q)); change(); } }); }); });
        const f = (/** @type {number} */ i) => `${r[2 * i] > 1 ? r[2 * i] : ''}n${r[2 * i + 1] ? ` + ${r[2 * i + 1]}` : ''}`; fig.write(290, 292, `n ↦ ${f(0)},  ω + n ↦ ${f(1)}`, THICK); fig.write(290, 320, twice === undefined ? 'different points go to different numbers' : `${twice} is used twice`, mid(twice === undefined ? 'green' : 'pink')); fig.write(290, 348, missed === undefined ? 'every number is used' : `${missed} is not used`, mid(missed === undefined ? 'green' : 'mute'));
      }
      const setup = () => { r = [...START]; };
      const goals = fig.goals({
        state: () => r,
        targets: [
          { goal: 'Find a bijection.', setup, check: () => { const { twice, missed } = rule(r); return twice !== undefined ? `$${twice}$ is used twice.` : missed === undefined || `$${missed}$ is not used.`; }, hint: 'Use even and odd numbers.', why: 'So $\\omega+\\omega$ and $\\omega$ are different as ordinals, but they have the same number of elements.' },
          { goal: 'Send different points to different numbers, but leave infinitely many numbers free.', setup, check: () => { const { twice } = rule(r); return twice !== undefined ? `$${twice}$ is used twice.` : r[0] * r[2] === 9 || 'only finitely many numbers are free.'; }, hint: 'Use only two of the three remainders on division by $3$.', why: 'There would even be room for a third copy of $\\omega$. An infinite set can have the same size as a part of itself.' },
          { goal: 'Find a rule that sends larger points to larger numbers.', setup, impossible: true, check: () => 'a point after $\\omega$ gets a smaller number than some point before it.', why: 'All of $0,1,2,\\dots$ come before $\\omega$, so their numbers would have to be smaller than the number of $\\omega$. But below a natural number there is only room for finitely many.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Rules that choose an element from each set of a family.
  choice: {
    height: 320,
    desc: 'Three number lines from minus 7 to 7, each with one set of a family. A rule tries to choose one element from each set. The chosen element is ringed, and beside a set from which the rule chooses nothing stands a remark.',
    draw(fig) {
      const P = fig.plane(290, 122, 1, 262, 112, true); let f = 'natural', q = 'middle'; const X = (/** @type {number} */ t) => 31 * t, Y = (/** @type {number} */ i) => 62 - 74 * i;
      const change = () => { goals.update(); draw(); }, a = fig.choice('ch-f', () => f, (/** @type {string} */ k) => { f = k; change(); }), b = fig.choice('ch-r', () => q, (/** @type {string} */ k) => { q = k; change(); }), picks = () => FAMILIES[f].map((s) => RULES[q](s)), works = () => picks().filter((x) => x !== null).length;
      function draw() {
        a(); b(); fig.clear(); const z = picks();
        FAMILIES[f].forEach((s, i) => {
          const y = Y(i), x = z[i], end = 243; P.path([[-end, y], [end, y]], { stroke: paint('line'), 'stroke-width': 1.5 }); P.path([[0, y - 6], [0, y + 6]], { stroke: paint('mute'), 'stroke-width': 1.5 });
          P.text([-262, y], s.say, { 'text-anchor': 'start', ...THICK, 'font-size': 14 }, 0, -14); P.text([100, y], x === null ? 'no choice' : `chosen: ${num(x)}`, { 'text-anchor': 'start', 'font-size': 14, ...mid(x === null ? 'pink' : 'green') }, 0, -14);
          if (s.at) for (const t of s.at) P.dot([X(t), y], 5, paint('blue'));
          if (s.open) { const [l, r] = [s.open[0], Math.min(s.open[1], 243 / 31)]; P.path([[X(l), y], [X(r), y]], { stroke: paint('blue'), 'stroke-width': 5 }); for (const t of s.open) if (t < 8) P.dot([X(t), y], 5, 'var(--panel)', { stroke: paint('blue'), 'stroke-width': 2 }); }
          if (x !== null) P.dot([X(x), y], 9, 'none', { stroke: paint('yellow'), 'stroke-width': 3 });
        });
        const k = works(); fig.write(290, 272, k === 3 ? 'the rule is a choice function here' : `the rule works for ${k} of 3 sets`, { ...THICK, ...mid(k === 3 ? 'green' : 'pink') }); fig.write(290, 300, { least: 'rule: the smallest element', near: 'rule: nearest to 0, and x before −x', middle: 'rule: the middle between the two ends' }[q] ?? '', mid('yellow'));
      }
      const setup = (/** @type {string} */ k) => () => { f = k; q = 'middle'; }, need = (/** @type {string} */ k, /** @type {string} */ s) => f !== k && `choose the ${s}.`, now = () => `the rule works for $${works()}$ of $3$ sets.`;
      const goals = fig.goals({
        state: () => [f, q],
        targets: [
          { goal: 'Find a rule that works for the sets of natural numbers and also for the sets of integers.', setup: setup('natural'), check: () => (f === 'real' ? 'choose natural numbers or integers.' : q === 'near' ? f === 'whole' || 'it works here. Now look at the integers.' : works() === 3 ? 'it works here, but not for the integers.' : now()), hint: 'A set of integers may have no smallest element. But how near to $0$ can it get?', why: 'The absolute values are natural numbers, and among them there is always a smallest one. So for all nonempty sets of integers we can choose with one rule, and we need no axiom.' },
          { goal: 'Find one of the three rules that works for all three intervals of real numbers.', setup: setup('real'), impossible: true, check: () => need('real', 'intervals') || now(), why: 'For intervals there are better rules, for example the middle if there are two ends, and otherwise the left end plus $1$. But no known rule works for all nonempty sets of real numbers. The axiom of choice says that a choice function exists, without giving a rule.' },
          { goal: 'Find a family and a rule that works for exactly two of the three sets.', setup: setup('natural'), check: () => works() === 2 || now(), hint: 'Which intervals have a middle?', why: 'The middle exists for the intervals with two ends. For the third one we need another idea.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where can the size of the real numbers stand?
  continuum: {
    height: 330,
    desc: 'The first infinite cardinals in a row: aleph 0, 1, 2, 3, dots, aleph omega, omega plus 1. The reader chooses one of them as the size of the set of real numbers, and the figure says if the axioms allow it.',
    draw(fig) {
      const P = fig.plane(290, 112, 1, 262, 96, true), X = [-262, -194, -126, -58, 66, 158], W = (/** @type {number} */ i) => (i < 4 ? 62 : i === 4 ? 86 : 104); let k = 0;
      const change = () => { goals.update(); draw(); }, fine = () => k > 0 && !ALEPHS[k].limit;
      function draw() {
        fig.clear(); P.text([35, 14], '…', { ...THICK, ...mid('mute') }, 0, 5);
        for (let i = 1; i < k; i++) if (i < 4 || k > 4) P.path(corners(X[i] + 4, 48, W(i) - 8, 12), { close: 1, stroke: 'none', fill: wash('blue', 60) }); if (k > 4) P.text([35, 54], '…', mid('blue'), 0, 5);
        ALEPHS.forEach((a, i) => cell(P, { key: `a${i}`, label: `aleph ${a.s}`, on: i === k, box: corners(X[i], -12, W(i), 52), s: `ℵ_{${a.s}}`, color: fine() ? 'green' : 'pink', act: () => { k = i; change(); } }));
        P.text([X[k] + W(k) / 2, -40], '|ℝ|', { ...THICK, ...mid(fine() ? 'green' : 'pink') }, 0, 5);
        const n = k === 0 ? 0 : k < 4 ? k - 1 : Infinity; fig.write(290, 232, !k ? 'not possible: ℝ is uncountable' : ALEPHS[k].limit ? 'not possible, by the theorem of König' : 'the axioms do not exclude this', { ...THICK, ...mid(fine() ? 'green' : 'pink') }); fig.write(290, 260, !k ? 'ℕ and ℝ would have the same size' : n ? `${n === Infinity ? 'infinitely many cardinals lie' : n === 1 ? 'one cardinal lies' : `${n} cardinals lie`} between ℕ and ℝ` : 'no cardinal lies between ℕ and ℝ', mid('blue')); fig.write(290, 288, !fine() ? 'the axioms exclude this size' : k === 1 ? 'the continuum hypothesis is true' : 'the continuum hypothesis is false', mid('mute')); fig.write(290, 316, 'tap a cardinal', mid('yellow'));
      }
      const setup = () => { k = 0; }, no = () => 'the axioms exclude this size.';
      const goals = fig.goals({
        state: () => k,
        targets: [
          { goal: 'Let exactly one infinite cardinal lie between $|\\mathbb N|$ and $|\\mathbb R|$.', setup, check: () => k === 2 || (fine() ? 'the number of cardinals between them is another one.' : no()), hint: 'Which cardinals are smaller than $\\aleph_2$?', why: 'Cohen showed in 1963 that $|\\mathbb R|=\\aleph_2$ does not contradict the axioms. The set of real numbers would then have uncountable subsets that are smaller than itself.' },
          { goal: 'Let infinitely many cardinals lie between $|\\mathbb N|$ and $|\\mathbb R|$.', setup, check: () => (k > 4 ? true : fine() ? 'only finitely many lie between them.' : no()), hint: 'Try the right end.', why: 'The axioms hardly limit the size of $\\mathbb R$ from above. For example $\\aleph_{\\omega+1}$ is possible.' },
          { goal: 'Let $|\\mathbb R|$ be the supremum of countably many smaller cardinals.', setup, impossible: true, check: () => (ALEPHS[k].limit ? '$\\aleph_\\omega$ is such a supremum, but it is not possible as $|\\mathbb R|$.' : k ? `$\\aleph_{${ALEPHS[k].s.replace('ω', '\\omega')}}$ is not such a supremum.` : '$\\aleph_0$ is not possible.'), why: 'By König the cofinality of $2^{\\aleph_0}$ is uncountable. Among all sizes this is the only kind that is excluded, besides $\\aleph_0$ and the finite ones.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far must we go up to find a model of the axioms?
  stages: {
    height: 400,
    desc: 'The universe of sets as a wide funnel that opens upwards, cut off at the height alpha. Beside it stand six axioms, each marked as true or false in the part below the cut. The height can be 3, omega, omega plus 1, omega plus omega or an inaccessible cardinal kappa.',
    draw(fig) {
      const P = fig.plane(290, 146, 1, 262, 130, true), H = [-70, -36, -8, 40, 108]; let k = 0;
      const change = () => { goals.update(); draw(); }, b = fig.choice('st-a', () => k, (/** @type {string} */ s) => { k = +s; change(); }), LIST = /** @type {[keyof ReturnType<typeof axioms>, string][]} */ ([['union', 'union'], ['separation', 'separation'], ['pairing', 'pairing'], ['power', 'power set'], ['infinity', 'infinity'], ['replacement', 'replacement']]);
      function draw() {
        b(); fig.clear(); const w = (/** @type {number} */ y) => ((y + 122) * 116) / 236, h = H[k], O = -146;
        P.path([[O - w(h), h], [O, -122], [O + w(h), h]], { close: 1, stroke: paint('blue'), 'stroke-width': 2.5, fill: wash('blue', 14) }); P.path([[O - w(h), h], [O - w(120), 120]], { stroke: paint('line'), 'stroke-width': 2 }); P.path([[O + w(h), h], [O + w(120), 120]], { stroke: paint('line'), 'stroke-width': 2 });
        P.text([O, h], `V_{${STAGES[k].s}}`, { ...THICK, ...mid('blue') }, 0, k > 2 ? 22 : -9);
        const t = axioms(k); LIST.forEach(([a, s], i) => { const c = t[a] ? 'green' : 'pink', y = 84 - 42 * i; P.path(corners(0, y, 262, 36), { close: 1, stroke: paint(c), 'stroke-width': t[a] ? 1.5 : 3, fill: wash(c, 12) }); P.text([10, y + 18], s, { 'text-anchor': 'start', 'font-size': 14, ...THICK, ...onWash(c) }, 0, 5); P.text([238, y + 18], t[a] ? '✓' : '✗', { ...THICK, ...onWash(c) }, 0, 5); });
        const n = Object.values(t).filter((x) => !x).length; fig.write(290, 318, n ? `${n} axiom${n === 1 ? ' fails' : 's fail'}` : 'all axioms hold: this is a model of ZFC', { ...THICK, ...mid(n ? 'pink' : 'green') }); fig.write(290, 346, ['a finite set', 'all sets that are finite, with finite elements …', 'here ω is an element', 'here ω + n is an element for each n', 'the axioms do not prove that κ exists'][k], mid('mute'));
      }
      const setup = () => { k = 0; }, bad = () => Object.entries(axioms(k)).filter(([, x]) => !x).map(([a]) => a), now = () => `$${bad().length}$ of the axioms fail.`;
      const goals = fig.goals({
        state: () => k,
        targets: [
          { goal: 'Find a height at which only the axiom of infinity fails.', setup, check: () => bad().join() === 'infinity' || now(), hint: 'All sets there must be finite.', why: '$V_\\omega$ contains only finite sets. So the axiom of infinity does not follow from the other axioms.' },
          { goal: 'Find a height at which the axiom of power sets holds, but the axiom of pairing fails.', setup, impossible: true, check: () => { const a = axioms(k); return a.power === a.pairing ? `both ${a.power ? 'hold' : 'fail'}.` : true; }, why: 'Both ask for a set that lies one or a few steps higher. If there is no last step before $\\alpha$, both hold. If there is a last step, both fail for the sets that appear in it.' },
          { goal: 'Find a height at which only replacement fails.', setup, check: () => bad().join() === 'replacement' || now(), hint: 'Each step must have a next one, and $\\omega$ must lie below.', why: 'In $V_{\\omega+\\omega}$ the rule $n\\mapsto\\omega+n$ is defined on the set $\\omega$. But its values lie higher and higher, and no set of $V_{\\omega+\\omega}$ contains them all.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
