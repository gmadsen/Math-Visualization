// ABOUTME: The figures of the page on type theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/type-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, arrow, cell, corners, mid, onWash, paint, wash } from './plane-kit.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** A type is a letter or a function type. @typedef {string | [Type, Type]} Type */
/** @typedef {{ s: string, t: Type }} Term */
export const typeName = (/** @type {Type} */ t) => (typeof t === 'string' ? t : `${typeof t[0] === 'string' ? t[0] : `(${typeName(t[0])})`} → ${typeName(t[1])}`);
export const GIVEN = /** @type {Term[]} */ ([{ s: 'a', t: 'A' }, { s: 'f', t: ['A', 'B'] }, { s: 'g', t: ['B', 'B'] }, { s: 'h', t: ['A', ['B', 'C']] }]);
/** The first term applied to the second, or null if the types do not fit. @param {Term} x @param {Term} y @returns {Term | null} */
export function apply(x, y) { return typeof x.t === 'string' || typeName(x.t[0]) !== typeName(y.t) ? null : { s: `${x.s} ${y.s.includes(' ') ? `(${y.s})` : y.s}`, t: x.t[1] }; }
/** The number of elements of Π and of Σ for a family with these sizes. @param {number[]} n */
export const sizes = (n) => ({ pi: n.reduce((a, b) => a * b, 1), sigma: n.reduce((a, b) => a + b, 0) });
/** Three paths around a triangle; each says where it starts and ends and what it does to the points 0, 1, 2 above. */
export const PATHS = /** @type {Record<string, { from: number, to: number, by: number }>} */ ({ p: { from: 0, to: 1, by: 0 }, q: { from: 1, to: 2, by: 0 }, r: { from: 2, to: 0, by: 1 } });
/** One step along a path or back along it, or null if it does not start here. @param {[number, number]} z  place and point @param {string} s */
export function carry([place, x], s) { const { from, to, by } = PATHS[s[0]], back = s.length > 1; return place !== (back ? to : from) ? null : /** @type {[number, number]} */ ([back ? from : to, (x + (back ? 3 - by : by)) % 3]); }
/** The operation that we get on the other side of the swap; t = [0∘0, 0∘1, 1∘0, 1∘1]. @param {number[]} t */
export const swapped = (t) => [3, 2, 1, 0].map((i) => 1 - t[i]);
export const EDGES = /** @type {[number, number][]} */ ([[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]]);
/** The pieces of the picture, and the loops that are not filled. @param {boolean[]} E @param {boolean} full */
export function shape(E, full) {
  const c = [0, 1, 2, 3]; EDGES.forEach(([i, j], k) => { if (E[k]) { const [a, b] = [c[i], c[j]]; c.forEach((x, l) => { if (x === b) c[l] = a; }); } });
  const pieces = new Set(c).size; return { pieces, loops: E.filter(Boolean).length - 4 + pieces - (full ? 1 : 0) };
}

const plural = (/** @type {number} */ n, /** @type {string} */ s) => `${n} ${s}${n === 1 ? '' : 's'}`;

export const FIGURES = {
  // Terms built by applying functions.
  terms: {
    height: 370,
    desc: 'On the left four given terms with their types: a in A, f from A to B, g from B to B, and h from A to the functions from B to C. On the right the terms that the reader has built. Choosing two terms applies the first one to the second, if the types fit.',
    draw(fig) {
      const P = fig.plane(290, 142, 1, 266, 138, true); let built = /** @type {Term[]} */ ([]), pick = -1, note = 'choose a function, then its argument';
      const change = () => { goals.update(); draw(); };
      fig.press('ty-r', () => { note = built.length ? 'choose a function, then its argument' : 'there is no new term to remove'; built = []; pick = -1; change(); });
      function tap(/** @type {number} */ i) {
        const all = [...GIVEN, ...built]; if (pick < 0) { pick = i; note = `${all[i].s} applied to … ?`; } else {
          const x = all[pick], y = all[i], z = apply(x, y);
          note = z ? (all.some((q) => q.s === z.s) ? `${z.s} is there already` : built.length > 3 ? 'the list is full, start again' : `new: ${z.s} : ${typeName(z.t)}`) : typeof x.t === 'string' ? `${x.s} is not a function` : `${x.s} needs type ${typeName(x.t[0])}, not ${typeName(y.t)}`;
          if (z && built.length < 4 && !all.some((q) => q.s === z.s)) built = [...built, z]; pick = -1;
        }
        change();
      }
      function draw() {
        fig.clear(); P.text([-133, 118], 'given', { 'font-size': 13, ...mid('mute') }, 0, 5); P.text([133, 118], 'built', { 'font-size': 13, ...mid('mute') }, 0, 5);
        [...GIVEN, ...built].forEach((x, i) => { const s = `${x.s} : ${typeName(x.t)}`; cell(P, { key: `t${i}`, label: s, on: i === pick || null, box: corners(i < 4 ? -262 : 4, 42 - 58 * (i % 4), 258, 52), s, color: i === pick ? 'yellow' : i < 4 ? 'blue' : 'green', act: () => tap(i), size: 14 }); });
        for (let i = built.length; i < 4; i++) P.path(corners(4, 42 - 58 * i, 258, 52), { close: 1, stroke: paint('line'), 'stroke-width': 1.5, fill: 'none', 'stroke-dasharray': '4 4' });
        fig.write(290, 320, note, THICK);
      }
      const setup = () => { built = []; pick = -1; note = 'choose a function, then its argument'; }, has = (/** @type {(x: Term) => boolean} */ t) => built.some(t) || (built.length ? 'no built term is of this kind.' : 'nothing is built yet.');
      const goals = fig.goals({
        state: () => built,
        targets: [
          { goal: 'Build a term of type $C$.', setup, check: () => has((x) => x.t === 'C'), hint: '$h$ needs an $A$ first. Then it needs a $B$.', why: 'You need $h\\,a$ and an element of $B$, for example $f\\,a$. A function with two arguments is a function whose value is again a function.' },
          { goal: 'Build a term of type $B$ in which $g$ appears twice.', setup, check: () => has((x) => x.t === 'B' && x.s.split('g').length === 3), hint: 'Begin with $f\\,a$.', why: 'The term is $g\\,(g\\,(f\\,a))$. We never asked which element it is. The types alone tell us that it is an element of $B$.' },
          { goal: 'Build a term of type $A$.', setup, impossible: true, check: () => has((x) => x.t === 'A'), why: 'We have $a$, but we cannot build another element of $A$: no function here has values in $A$, and functions with two arguments do not either. The types show this before we try anything.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A family of finite types over a type with three elements.
  family: {
    height: 360,
    desc: 'Three columns stand over the elements 1, 2 and 3 of a type A. Each column is a type with at most four elements, drawn as points. The figure counts the elements of the type of dependent functions, which is the product of the sizes, and of the type of dependent pairs, which is their sum. A line shows one dependent function: it takes one point from each column.',
    draw(fig) {
      const P = fig.plane(290, 140, 56, 4, 2.45, true), START = [2, 1, 4], X = [-2.4, 0, 2.4]; let n = [...START]; const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const { pi, sigma } = sizes(n);
        if (pi) P.path(X.map((x) => /** @type {Pt} */ ([x, -1.1])), { stroke: paint('yellow'), 'stroke-width': 4 });
        X.forEach((x, i) => {
          for (let k = 0; k < 4; k++) { const full = k < n[i], z = /** @type {Pt} */ ([x, -1.1 + k]); P.path(corners(x - 0.8, z[1] - 0.48, 1.6, 0.96), { close: 1, stroke: paint('line'), 'stroke-width': 1, fill: 'none' }); P.dot(z, full ? 10 : 4, paint(full ? 'blue' : 'line')); P.tap(`e${i}${k}`, `column ${i + 1}, place ${k + 1}: ${full ? 'an element' : 'empty'}`, full, corners(x - 0.8, z[1] - 0.48, 1.6, 0.96), () => { n = n.map((q, l) => (l === i ? (full ? k : k + 1) : q)); change(); }); }
          P.text([x, -1.95], `B(${i + 1})`, { ...THICK, ...mid('blue') }, 0, 5);
        });
        fig.write(290, 284, `Π: ${n.join(' · ')} = ${pi}`, { ...THICK, ...mid('yellow') }); fig.write(290, 312, `Σ: ${n.join(' + ')} = ${sigma}`, { ...THICK, ...mid('blue') }); fig.write(290, 340, pi ? 'the line is one element of Π' : 'Π has no element', mid('mute'));
      }
      const setup = () => { n = [...START]; }, now = () => { const { pi, sigma } = sizes(n); return `$\\Pi$ has $${pi}$ and $\\Sigma$ has $${sigma}$ element${sigma === 1 ? '' : 's'}.`; };
      const goals = fig.goals({
        state: () => n,
        targets: [
          { goal: 'Let $\\Pi$ and $\\Sigma$ both have exactly $6$ elements.', setup, check: () => (sizes(n).pi === 6 && sizes(n).sigma === 6) || now(), hint: 'Which three numbers have the sum $6$ and the product $6$?', why: 'The sizes are $1$, $2$ and $3$ in some order. For a pair we choose one column and one point in it. For a function we choose a point in every column.' },
          { goal: 'Let $\\Pi$ have an element, but $\\Sigma$ have none.', setup, impossible: true, check: now, why: 'If $\\Sigma$ has no element, then all columns are empty, and no function can choose a point. In logic: here “for all” gives “there is”, because $A$ has an element.' },
          { goal: 'Let $\\Pi$ have no element, but $\\Sigma$ have $5$.', setup, check: () => (!sizes(n).pi && sizes(n).sigma === 5) || now(), hint: 'One empty column is enough.', why: 'With one empty column no function can choose a point everywhere. In logic: “there is” does not give “for all”.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Carrying a point along paths.
  transport: {
    height: 370,
    desc: 'Four columns over the points a, b, c and again a. Each column has three points numbered 1 to 3. Lines show what the paths p from a to b, q from b to c and r from c to a do: p and q keep the number, and r sends 1 to 2, 2 to 3 and 3 to 1. A marked point moves along the paths.',
    draw(fig) {
      const P = fig.plane(290, 136, 60, 4, 2.2, true), X = [-3.2, -1.07, 1.07, 3.2], Y = [-0.7, 0.4, 1.5]; let z = /** @type {[number, number]} */ ([0, 0]), n = 0, usedR = false, note = '';
      const change = () => { goals.update(); draw(); }, says = (/** @type {string} */ s) => (s.length > 1 ? `${s[0]}^{−1}` : s);
      fig.press('tr-s', (/** @type {string} */ v) => {
        if (v === 'x') { note = n ? '' : 'you are at the start already'; z = [0, 0]; n = 0; usedR = false; change(); return; }
        const w = carry(z, v); if (!w) note = `${says(v)} starts at ${'abc'[v.length > 1 ? PATHS[v[0]].to : PATHS[v[0]].from]}, and you are at ${'abc'[z[0]]}`; else { z = w; n++; if (v[0] === 'r') usedR = true; note = ''; } change();
      });
      function draw() {
        fig.clear();
        ['p', 'q', 'r'].forEach((s, i) => { for (let k = 0; k < 3; k++) P.path([[X[i], Y[k]], [X[i + 1], Y[(k + PATHS[s].by) % 3]]], { stroke: paint(s === 'r' ? 'pink' : 'mute'), 'stroke-width': 2 }); arrow(P, [X[i], -1.5], [X[i + 1], -1.5], s === 'r' ? 'pink' : 'mute', { gap: 0.32, head: 0.24 }); P.text([(X[i] + X[i + 1]) / 2, -1.5], s, { ...THICK, ...mid(s === 'r' ? 'pink' : 'ink') }, 0, -9); });
        X.forEach((x, i) => { Y.forEach((y, k) => { const on = z[0] === i % 3 && z[1] === k; P.dot([x, y], 14, 'var(--panel)'); P.dot([x, y], 14, on ? wash('yellow', 45) : wash('blue', 12), { stroke: paint(on ? 'yellow' : 'blue'), 'stroke-width': on ? 5 : 2 }); P.text([x, y], String(k + 1), { ...THICK, 'font-size': 13 }, 0, 5); }); P.text([x, -1.5], 'abca'[i], { ...THICK, 'font-size': 16 }, 0, 5); });
        fig.write(290, 292, `point ${z[1] + 1} over ${'abc'[z[0]]}, after ${plural(n, 'step')}`, { ...THICK, ...mid('yellow') }); fig.write(290, 320, note || 'both columns over a are the same', mid(note ? 'pink' : 'mute'));
      }
      const setup = () => { z = [0, 0]; n = 0; usedR = false; note = ''; }, now = () => `you are at the point $${z[1] + 1}$ over $${'abc'[z[0]]}$.`;
      const goals = fig.goals({
        state: () => [z, n],
        targets: [
          { goal: 'Carry the point $1$ over $a$ to the point $2$ over $b$.', setup, check: () => (z[0] === 1 && z[1] === 1) || now(), hint: 'The path $p$ alone keeps the number. Which path changes it?', why: 'The shortest way goes around once and then along $p$. There are many paths from $a$ to $b$, and they carry the point $1$ to different points.' },
          { goal: 'Come back to $a$ at another point, without the path $r$.', setup, impossible: true, check: () => (usedR ? 'you used the path $r$. Start again.' : now()), why: 'With $p$ and $q$ alone you can only go to $b$ or $c$ and back on the same way. Each step back undoes the step before, so you come back to the point $1$.' },
          { goal: 'Carry the point $1$ over $a$ to the point $3$ over $a$ in only three steps.', setup, check: () => (z[0] === 0 && z[1] === 2 ? n === 3 || `these were $${n}$ steps.` : now()), hint: 'You can also go around in the other direction.', why: 'Backwards around the triangle each number goes down by one, and $1$ goes to $3$. Forwards you would need two rounds.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // An operation on a type with two elements, carried along the swap.
  carried: {
    height: 330,
    desc: 'On the left the table of an operation on the two elements 0 and 1. On the right the operation that we get by exchanging the names 0 and 1 everywhere, in the inputs and in the results.',
    draw(fig) {
      const P = fig.plane(290, 120, 1, 262, 116, true), START = [0, 0, 1, 1]; let t = [...START]; const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const u = swapped(t);
        [t, u].forEach((q, side) => {
          const x0 = side ? 72 : -196, c = side ? 'green' : 'blue'; P.text([x0 + 62, 92], side ? 'after the swap' : 'your operation', { 'font-size': 13, ...mid(c) }, 0, 5);
          for (let k = 0; k < 2; k++) { P.text([x0 + 31 + 64 * k, 56], String(k), { ...THICK, ...mid('mute') }, 0, 5); P.text([x0 - 26, 10 - 64 * k], String(k), { ...THICK, ...mid('mute') }, 0, 5); } P.text([x0 - 26, 56], '∘', { ...THICK, 'font-size': 18, ...mid('mute') }, 0, 5);
          q.forEach((v, i) => { const box = corners(x0 + 64 * (i % 2), -20 - 64 * Math.floor(i / 2), 60, 60), at = /** @type {const} */ ({ box, s: String(v), color: v ? c : 'mute' }); cell(P, side ? at : { ...at, key: `o${i}`, label: `${i >> 1} ∘ ${i % 2} = ${v}`, act: () => { t = t.map((w, l) => (l === i ? 1 - w : w)); change(); } }); });
        });
        P.text([0, 0], '→', { ...THICK, 'font-size': 22, ...mid('mute') }, 14, 6); const sym = (/** @type {number[]} */ q) => q[1] === q[2];
        fig.write(290, 262, `left: 0∘1 ${sym(t) ? '=' : '≠'} 1∘0`, onWash('blue')); fig.write(290, 290, `right: 0∘1 ${sym(u) ? '=' : '≠'} 1∘0`, onWash('green')); fig.write(290, 318, t.join() === u.join() ? 'both operations are the same' : 'the two operations are different', mid('mute'));
      }
      const setup = () => { t = [...START]; };
      const goals = fig.goals({
        state: () => t,
        targets: [
          { goal: 'Let the right table be “or”: the result is $0$ only for $0\\circ0$.', setup, check: () => swapped(t).join('') === '0111' || 'the right table is another one.', hint: 'What must stand on the left at $1\\circ1$?', why: 'The left table is “and”. If we exchange the names $0$ and $1$ everywhere, “and” becomes “or”. So the two operations are the same thing with other names.' },
          { goal: 'Let the left operation be an example of $x\\circ y=y\\circ x$ for all $x,y$, and the right one not.', setup, impossible: true, check: () => (t[1] === t[2] ? 'then the right one has this property too.' : 'the left operation does not have this property.'), why: 'The property speaks only about the operation, not about the names. So it goes along with the swap. By univalence this is true for every property that we can state in the theory.' },
          { goal: 'Let both tables be the same, and let $0\\circ0=1$.', setup, check: () => (t[0] !== 1 ? 'now $0\\circ0=0$.' : t.join() === swapped(t).join() || 'the tables are different.'), hint: 'If $0\\circ0=1$, what must $1\\circ1$ be? And how are $0\\circ1$ and $1\\circ0$ connected?', why: 'Then $1\\circ1=0$, and $0\\circ1$ and $1\\circ0$ are different. There are two such operations. The swap is a symmetry of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Steps around the circle, seen in the family of integers above it.
  circle: {
    height: 350,
    desc: 'Above, a circle with one marked point, the base, and an arrow around it, the loop. Below, the integers from −4 to 4 in a row. Each step along the loop carries the marked integer one place to the right, and each step back carries it one place to the left. Arcs show the steps so far.',
    draw(fig) {
      const P = fig.plane(290, 128, 58, 4.4, 2.2, true), X = (/** @type {number} */ k) => k * 0.96; let w = /** @type {number[]} */ ([]), note = ''; const change = () => { goals.update(); draw(); }, end = () => w.reduce((a, b) => a + b, 0);
      fig.press('ci-s', (/** @type {string} */ v) => { note = ''; if (v === 'x') { if (!w.length) note = 'there is no step to remove'; w = []; } else if (w.length > 7) note = 'at most eight steps'; else if (Math.abs(end() + +v) > 4) note = 'the picture ends here'; else w = [...w, +v]; change(); });
      function draw() {
        fig.clear(); const c = /** @type {Pt} */ ([0, 1.2]), ring = (/** @type {number} */ a) => /** @type {Pt} */ ([c[0] + 0.75 * Math.cos(a), c[1] + 0.75 * Math.sin(a)]);
        P.path(Array.from({ length: 73 }, (_, i) => ring((i * Math.PI) / 36)), { close: 1, stroke: paint('blue'), 'stroke-width': 3 }); arrow(P, [0.15, 1.95], [-0.17, 1.95], 'blue', { head: 0.34 }); P.dot(ring(-Math.PI / 2), 7, paint('ink')); P.text(ring(-Math.PI / 2), 'base', { 'font-size': 13 }, 30, 14); P.text([0, 1.2], 'loop', { ...THICK, ...mid('blue') }, 0, 5);
        let at = 0; w.forEach((s, i) => { const a = X(at), b = X(at + s), m = (a + b) / 2, h = 0.3 + 0.03 * i; P.path(Array.from({ length: 21 }, (_, j) => /** @type {Pt} */ ([m + ((a - b) / 2) * Math.cos((j * Math.PI) / 20), -1.35 + h * Math.sin((j * Math.PI) / 20)])), { stroke: paint(s > 0 ? 'green' : 'pink'), 'stroke-width': 2.5 }); at += s; });
        for (let k = -4; k <= 4; k++) { P.dot([X(k), -1.35], k === at ? 8 : 5, paint(k === at ? 'yellow' : 'mute')); P.text([X(k), -1.35], String(k).replace('-', '−'), { 'font-size': 13, ...(k === at ? { ...THICK, ...mid('yellow') } : mid('mute')) }, 0, 25); }
        fig.write(290, 280, w.length ? w.map((s) => (s > 0 ? '+' : '−')).join(' ') : 'no step yet', THICK); fig.write(290, 306, `${plural(w.length, 'step')}, from 0 to ${String(at).replace('-', '−')}`, mid('yellow')); fig.write(290, 332, note || 'the integer above the base', mid(note ? 'pink' : 'mute'));
      }
      const setup = () => { w = []; note = ''; }, now = () => `$${w.length}$ step${w.length === 1 ? '' : 's'} lead${w.length === 1 ? 's' : ''} to $${end()}$.`;
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Find a path with exactly $4$ steps that ends at $2$.', setup, check: () => (w.length === 4 && end() === 2) || now(), hint: 'One of the steps must go back.', why: 'A step and a step back cancel. So this path is equal to the path with only two steps.' },
          { goal: 'End at $-2$ after exactly $6$ steps.', setup, check: () => (w.length === 6 && end() === -2) || now(), hint: 'How many steps go forward, how many go back?', why: 'Two steps go forward and four go back. Their order does not matter for the end, and also not for the path up to equality.' },
          { goal: 'Come back to $0$ after exactly $3$ steps.', setup, impossible: true, check: now, why: 'Each step changes the number by $1$. After an odd number of steps it is odd, so it is not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A small space: points, edges and one triangle that can be filled.
  space: {
    height: 350,
    desc: 'Four points, joined by up to five edges, so that there are two triangles with a common edge. The left triangle can be filled if its three edges are there. The figure counts the pieces of the picture and the loops that are not filled.',
    draw(fig) {
      const P = fig.plane(290, 130, 74, 3.3, 1.7, true), at = /** @type {Pt[]} */ ([[-2.5, 0], [0, 1.35], [0, -1.35], [2.5, 0]]), START = [true, true, false, false, false]; let E = [...START], full = false, note = '';
      const change = () => { goals.update(); draw(); }, can = () => E[0] && E[1] && E[2];
      fig.press('sp-f', () => { note = ''; if (full) full = false; else if (can()) full = true; else note = 'draw its three edges first'; change(); });
      function draw() {
        fig.clear(); if (full) P.path([at[0], at[1], at[2]], { close: 1, stroke: 'none', fill: wash('green', 35) });
        EDGES.forEach(([i, j], k) => { P.path([at[i], at[j]], { stroke: paint(E[k] ? 'blue' : 'line'), 'stroke-width': E[k] ? 4 : 2, ...(E[k] ? {} : { 'stroke-dasharray': '5 5' }) }); const m = [(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2]; P.tap(`k${k}`, `edge ${'abcd'[i]}${'abcd'[j]}`, E[k], corners(m[0] - 0.55, m[1] - 0.45, 1.1, 0.9), () => { E = E.map((q, l) => (l === k ? !q : q)); note = ''; if (full && !can()) { full = false; note = 'the triangle is empty again'; } change(); }); });
        at.forEach((z, i) => { P.dot(z, 14, 'var(--panel)'); P.dot(z, 14, wash('yellow', 30), { stroke: paint('yellow'), 'stroke-width': 2.5 }); P.text(z, 'abcd'[i], { ...THICK, 'font-size': 14 }, 0, 5); });
        const { pieces, loops } = shape(E, full); fig.write(290, 278, `${plural(pieces, 'piece')}, ${plural(loops, 'open loop')}`, THICK); fig.write(290, 306, loops ? 'not a set' : pieces === 1 ? 'a set with one element' : `a set with ${pieces} elements`, mid(loops ? 'pink' : 'green')); fig.write(290, 334, note || (full ? 'the left triangle is filled' : 'no triangle is filled'), mid('mute'));
      }
      const setup = () => { E = [...START]; full = false; note = ''; }, now = () => { const s = shape(E, full); return `there ${s.pieces === 1 ? 'is one piece' : `are $${s.pieces}$ pieces`} and ${s.loops ? `$${s.loops}$` : 'no'} open loop${s.loops === 1 ? '' : 's'}.`; };
      const goals = fig.goals({
        state: () => [E, full],
        targets: [
          { goal: 'Make a set with exactly $2$ elements that has at least $3$ edges.', setup, check: () => { const s = shape(E, full); return E.filter(Boolean).length < 3 ? 'there are fewer than $3$ edges.' : (s.pieces === 2 && !s.loops) || now(); }, hint: 'Leave one point alone. What must happen to the loop of the others?', why: 'The points $a,b,c$ are all equal, and with the filled triangle they are equal in only one way. So together they count as one element.' },
          { goal: 'Put in all five edges and have no open loop.', setup, impossible: true, check: () => (E.every(Boolean) ? now() : 'some edge is missing.'), why: 'With all edges there are two triangles, and only one of them can be filled here. The other one stays an open loop.' },
          { goal: 'Make one piece with exactly one open loop, and use exactly four edges.', setup, check: () => { const s = shape(E, full); return E.filter(Boolean).length !== 4 ? 'the number of edges is not $4$.' : (s.pieces === 1 && s.loops === 1) || now(); }, hint: 'Do not fill the triangle.', why: 'Four points in one piece need only three edges. The fourth edge closes a loop. Up to equivalence this is the circle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
