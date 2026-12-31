// ABOUTME: The figures of the page on elementary topos theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/topos-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.


/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The world with three stages: where the points of the stages 0 and 1 go. */
export const NEXT = [[0, 0, 1, 2], [0, 1, 1]];
/** After how many steps the point i of the stage k is in S; Infinity if never. @param {boolean[][]} S @param {number} k @param {number} i @returns {number} */
export const wait = (S, k, i) => (S[k][i] ? 0 : k === 2 ? Infinity : 1 + wait(S, k + 1, NEXT[k][i]));
/** The arrows [stage, point] that leave S. @param {boolean[][]} S */
export const leaks = (S) => NEXT.flatMap((r, k) => r.flatMap((j, i) => (S[k][i] && !S[k + 1][j] ? [[k, i]] : [])));
/** Truth values as numbers of steps, 0 is true: p ⇒ q. @param {number} p @param {number} q */
export const implies = (p, q) => (p >= q ? 0 : q);
/** p ∧ q is the later one, p ∨ q the earlier one, ¬p is p ⇒ false. */
export const both = Math.max, either = Math.min, not = (/** @type {number} */ p) => implies(p, Infinity);
/** The subobjects of A = (today → tomorrow) with two points tomorrow; to[i] is 0, 1, or 2 for a point that is absent. @param {number[]} to */
export const subs = (to) => { const out = /** @type {{ day: boolean[], next: boolean[] }[]} */ ([]); for (let m = 0; m < 4; m++) for (let s = 0; s < 1 << to.length; s++) { const next = [!!(m & 1), !!(m & 2)], day = to.map((_, i) => !!((s >> i) & 1)); if (day.every((d, i) => !d || (to[i] < 2 && next[to[i]]))) out.push({ day, next }); } return out; };
/** The diamond d < a, b < c: what lies below each point, itself included. */
export const BELOW = { a: ['a', 'd'], b: ['b', 'd'], c: ['c', 'a', 'b', 'd'], d: ['d'] };
/** Is S closed downwards? @param {string[]} S */
export const sieve = (S) => S.every((x) => /** @type {Record<string, string[]>} */ (BELOW)[x].every((y) => S.includes(y)));
/** The edges of the small graph, from and to. */
export const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]];
/** The truth value of an edge: 1 in S, 2 both ends, 3 only the start, 4 only the end, 5 neither. @param {boolean[]} V @param {boolean[]} E @param {number} e */
export const grade = (V, E, e) => { const [a, b] = EDGES[e].map((v) => V[v]); return E[e] ? 1 : a && b ? 2 : a ? 3 : b ? 4 : 5; };
/** Where the turn by k steps sends the point i of the hexagon; 6 is the fixed point. @param {number} k @param {number} i */
export const turn = (k, i) => (i === 6 ? 6 : (i + k) % 6);
/** Is S (seven points) a union of orbits? @param {number} k @param {boolean[]} S */
export const stable = (k, S) => S.every((s, i) => !s || S[turn(k, i)]);
/** The function f: five points to three points; nothing goes to the last one. */
export const SEND = [0, 0, 1, 1, 1];
/** Image of S, and the points whose whole fibre lies in S. @param {boolean[]} S */
export const some = (S) => [0, 1, 2].map((y) => SEND.some((v, x) => v === y && S[x])), all = (/** @type {boolean[]} */ S) => [0, 1, 2].map((y) => SEND.every((v, x) => v !== y || S[x]));
/** The preimage of T. @param {boolean[]} T */
export const pre = (T) => SEND.map((y) => T[y]);
/** Is the first set part of the second? @param {boolean[]} P @param {boolean[]} Q */
export const within = (P, Q) => P.every((p, i) => !p || Q[i]);

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: 28 }, (_, i) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / 14), z[1] + r * Math.sin((Math.PI * i) / 14)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
const steps = (/** @type {number} */ t) => (t === Infinity ? '∞' : String(t));
const setOf = (/** @type {string[]} */ names, /** @type {boolean[]} */ S) => (S.some(Boolean) ? `{${names.filter((_, i) => S[i]).join(', ')}}` : '∅');
const flip = (/** @type {boolean[]} */ S, /** @type {number} */ i) => S.map((s, j) => (j === i ? !s : s));

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // A map of two variables as a map into an exponential.
  curry: {
    height: 300, last: 250,
    desc: 'A table with three rows and two columns, filled with the numbers 0 and 1. An arrow leads from each row to the same row in the list of all four rows.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const first = [[0, 1], [1, 1], [0, 1]]; let M = first.map((r) => r.slice()); const change = () => { goals.update(); draw(); }, code = (/** @type {number[]} */ r) => 2 * r[0] + r[1], hit = () => new Set(M.map(code)).size, Y = [62, 6, -50], Z = [78, 26, -26, -78];
      function draw() {
        fig.clear(); frame(P, 142, 126); ['a', 'b'].forEach((t, j) => P.text([-88 + 40 * j, 96], t, SMALL, 0, 4));
        Z.forEach((y, k) => { const on = M.some((r) => code(r) === k); P.path(corners(62, y - 17, 64, 34), { close: 1, fill: on ? wash('green', 25) : 'none', stroke: paint(on ? 'green' : 'mute'), 'stroke-width': 1.5 }); P.text([94, y], `${k >> 1} ${k & 1}`, { ...NUM, ...mid('ink') }, 0, 5); });
        M.forEach((r, i) => { P.text([-122, Y[i]], String(i + 1), SMALL, 0, 5); go(P, [-26, Y[i]], [62, Z[code(r)]], 1, 'green'); r.forEach((v, j) => { const x = -106 + 40 * j; P.tap(`m${i}-${j}`, `row ${i + 1}, column ${'ab'[j]}: ${v}`, v === 1, corners(x, Y[i] - 18, 36, 36), () => { M = M.map((s, k) => s.map((u, l) => (k === i && l === j ? 1 - u : u))); change(); }); P.path(corners(x, Y[i] - 18, 36, 36), { close: 1, fill: v ? wash('blue', 30) : 'none', stroke: paint('blue'), 'stroke-width': 1.5, 'pointer-events': 'none' }); P.text([x + 18, Y[i]], String(v), { ...NUM, ...mid('ink'), 'pointer-events': 'none' }, 0, 5); }); });
        const l = lines(fig, 312); l(48, 'left: the values f(x, a), f(x, b)', bold('blue')); l(72, 'for x = 1, 2, 3'); l(108, 'right: all functions'); l(132, 'from {a, b} to {0, 1}', bold('green')); l(168, `functions that occur: ${hit()}`, BOLD); l(204, 'tap a number to change it');
      }
      const start = () => { M = first.map((r) => r.slice()); };
      const goals = fig.goals({
        state: () => M.flat(),
        targets: [
          { goal: 'Make a table for which all three arrows end at the same function.', setup: start, check: () => hit() === 1 || `there are $${hit()}$ different functions.`, hint: 'The three rows must be equal.', why: 'Now $f(x,y)$ does not depend on $x$. This is the same as a constant map from $X$ to the functions.' },
          { goal: 'Make a table for which the three arrows end at three different functions.', setup: start, check: () => hit() === 3 || (hit() === 1 ? 'there is only one function.' : 'there are only $2$ different functions.'), hint: 'The rows must all be different.', why: 'Each table gives one map from $\\{1,2,3\\}$ to the four functions, and each such map gives one table. Both numbers are the same: $2^{3\\cdot2}=4^3=64$.' },
          { goal: 'Make a table for which each of the four functions occurs.', setup: start, impossible: true, check: () => `$${4 - hit()}$ ${hit() === 3 ? 'function does' : 'functions do'} not occur.`, why: 'There are only three rows. A map from three points cannot hit four points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sets through time.
  time: {
    height: 300, last: 250,
    desc: 'Four points at stage 0, three at stage 1 and two at stage 2, with arrows from each point to the next stage. Points of S are green. A pink arrow leaves S. The number in a point says after how many steps it is in S.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), none = () => [[false, false, false, false], [false, false, false], [false, false]]; let S = none(); const change = () => { goals.update(); draw(); }, at = [[84, 34, -16, -66], [59, 9, -41], [47, -28]], X = [-100, 0, 100], z = (/** @type {number} */ k, /** @type {number} */ i) => /** @type {Pt} */ ([X[k], at[k][i]]), ok = () => !leaks(S).length, vals = () => S[0].map((_, i) => wait(S, 0, i));
      function draw() {
        fig.clear(); frame(P, 142, 126); const bad = leaks(S); NEXT.forEach((r, k) => r.forEach((j, i) => { const b = bad.some((q) => q[0] === k && q[1] === i); go(P, z(k, i), z(k + 1, j), 14, b ? 'pink' : 'mute', b ? 3 : 1.6); }));
        S.forEach((s, k) => { P.text([X[k], -106], `stage ${k}`, SMALL, 0, 5); s.forEach((v, i) => { const p = z(k, i); P.tap(`t${k}-${i}`, `stage ${k}, point ${i + 1}, ${v ? 'in S' : 'not in S'}`, v, corners(p[0] - 20, p[1] - 20, 40, 40), () => { S = S.map((r, m) => (m === k ? flip(r, i) : r)); change(); }); knob(P, p, ok() ? steps(wait(S, k, i)) : '', v, 'green'); }); });
        const l = lines(fig, 312); l(48, 'green: the points of S', bold('green')); l(84, ok() ? 'S is a subobject' : 'S is not a subobject:', bold(ok() ? 'green' : 'pink')); if (!ok()) l(108, 'a pink arrow leaves S', bold('pink')); else { l(120, 'the number in a point:'); l(144, 'how many steps until S'); l(168, '∞: never'); } l(216, 'tap a point');
      }
      const start = () => { S = none(); };
      const goals = fig.goals({
        state: () => S.flat(),
        targets: [
          { goal: 'Make a subobject for which some point has the number $2$.', setup: start, check: () => (!ok() ? 'an arrow leaves $S$.' : vals().includes(2) || 'no point has the number $2$.'), hint: 'Only points of stage $0$ can have it. Begin with stage $2$.', why: 'This point is neither in $S$ now nor after one step, but after two steps. Its truth value is neither true nor false.' },
          { goal: 'Make a subobject for which three different numbers occur at stage $0$.', setup: start, check: () => (!ok() ? 'an arrow leaves $S$.' : new Set(vals()).size >= 3 || `at stage $0$ there ${new Set(vals()).size === 1 ? 'is only $1$ number' : 'are only $2$ different numbers'}.`), hint: 'Leave out one point of stage $2$ completely.', why: 'At stage $0$ there are four possible truth values: $0,1,2,\\infty$. A set without time has only two.' },
          { goal: 'Make a subobject with two points that have the number $1$, one at stage $0$ and the other one the next point after it.', setup: start, impossible: true, check: () => (!ok() ? 'an arrow leaves $S$.' : 'there are no such points.'), why: 'If a point is in $S$ after one step, then its next point is in $S$ now and has the number $0$. With each step a number $t\\ge1$ becomes $t-1$. This rule is a part of the object $\\Omega$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The operations on truth values.
  logic: {
    height: 300, last: 250,
    desc: 'Six columns with the levels never, 2, 1 and 0 from below to the top. They show the truth values of p, q, p and q, p or q, p implies q, and not p.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'tp-p', 0, () => change()), B = slider(fig, 'tp-q', 3, () => change()), change = () => { goals.update(); draw(); }, t = (/** @type {number} */ v) => (v === 3 ? Infinity : v), p = () => t(A.v), q = () => t(B.v), h = (/** @type {number} */ v) => (v === Infinity ? 0 : 3 - v), say = (/** @type {number} */ v) => (v === Infinity ? 'false (∞)' : v ? `${v}` : 'true (0)'), old = () => either(not(p()), q());
      function draw() {
        A.show(steps(p())); B.show(steps(q())); fig.clear(); frame(P, 142, 126); const y = (/** @type {number} */ k) => -72 + 54 * k; ['∞', '2', '1', '0'].forEach((s, k) => { P.path([[-108, y(k)], [132, y(k)]], { stroke: paint('line'), 'stroke-width': 1 }); P.text([-124, y(k)], s, SMALL, 0, 4); });
        /** @type {[string, number, string][]} */ ([['p', p(), 'blue'], ['q', q(), 'yellow'], ['p∧q', both(p(), q()), 'green'], ['p∨q', either(p(), q()), 'green'], ['p⇒q', implies(p(), q()), 'green'], ['¬p', not(p()), 'green']]).forEach(([s, v, c], i) => { const x = -102 + 39 * i; P.path(corners(x + 4, y(0), 26, Math.max(4, 54 * h(v))), { close: 1, fill: paint(c), stroke: 'none' }); P.text([x + 17, y(0)], s, { ...NUM, 'font-size': 13, ...mid('ink') }, 0, 24); });
        const l = lines(fig, 312); l(48, 'top: true, bottom: false'); l(84, `p ∨ ¬p: ${say(either(p(), not(p())))}`, bold(either(p(), not(p())) ? 'pink' : 'green')); l(108, `¬¬p: ${say(not(not(p())))}`, BOLD); l(144, `p ⇒ q: ${say(implies(p(), q()))}`, bold('green')); l(168, `¬p ∨ q: ${say(old())}`, BOLD); l(204, 'a number t: true after t steps');
      }
      const start = () => { A.v = 0; B.v = 3; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Choose $p$ such that $p\\lor\\neg p$ is not true.', setup: start, check: () => either(p(), not(p())) > 0 || '$p\\lor\\neg p$ is true.', hint: 'Take a value between true and false.', why: 'Here $p$ is not true now, but it will be true later. So $\\neg p$ is false. Neither $p$ nor $\\neg p$ holds now.' },
          { goal: 'Choose $p$ and $q$ such that $p\\Rightarrow q$ is true, but $\\neg p\\lor q$ is not.', setup: start, check: () => (implies(p(), q()) ? '$p\\Rightarrow q$ is not true.' : old() > 0 || 'both are true.'), hint: 'The statement $q$ should become true before $p$, but not at once.', why: 'As soon as $p$ is true, $q$ is true too. So the implication holds. But now neither $\\neg p$ nor $q$ is true.' },
          { goal: 'Choose $p$ and $q$ such that $p\\land(p\\Rightarrow q)$ stands higher than $q$.', setup: start, impossible: true, check: () => 'it does not stand higher than $q$.', why: 'From $p$ and $p\\Rightarrow q$ we can conclude $q$. This rule holds in each topos. In fact $p\\Rightarrow q$ is the highest value $u$ for which $p\\land u$ does not stand higher than $q$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // All subobjects of a small object.
  power: {
    height: 300, last: 250,
    desc: 'On the left up to three points of today with arrows to two points of tomorrow. On the right a small picture for each subobject, with its points in green.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let to = [0, 0, 1]; const change = () => { goals.update(); draw(); }, n = () => subs(to).length, day = () => to.filter((v) => v < 2).length, D = [60, 0, -60], N = [36, -36];
      function draw() {
        fig.clear(); frame(P, 142, 126); to.forEach((v, i) => { const p = /** @type {Pt} */ ([-114, D[i]]); if (v < 2) go(P, p, [-46, N[v]], 14, 'blue'); P.tap(`a${i}`, `point ${i + 1} of today: ${v === 2 ? 'absent' : v ? 'goes to the lower point' : 'goes to the upper point'}`, v < 2, corners(-134, D[i] - 20, 40, 40), () => { to = to.map((w, j) => (j === i ? (w + 1) % 3 : w)); change(); }); ring(P, p, 12, { fill: v < 2 ? paint('blue') : 'none', stroke: paint(v < 2 ? 'blue' : 'mute'), 'stroke-width': 2, ...(v < 2 ? {} : { 'stroke-dasharray': '3 3' }), 'pointer-events': 'none' }); }); N.forEach((y) => ring(P, [-46, y], 12, { fill: paint('yellow'), stroke: 'none' })); P.text([-114, -106], 'today', SMALL, 0, 5); P.text([-46, -106], 'tomorrow', SMALL, 0, 5);
        subs(to).forEach((s, k) => { const x = 6 + 44 * (k % 3), y = 80 - 38 * Math.floor(k / 3); P.path(corners(x, y, 40, 34), { close: 1, fill: 'none', stroke: paint('line') }); const mark = (/** @type {Pt} */ z, /** @type {boolean} */ on) => ring(P, z, on ? 4 : 2, { fill: paint(on ? 'green' : 'mute'), stroke: 'none' }); to.forEach((v, i) => { if (v < 2) mark([x + 11, y + 27 - 10 * i], s.day[i]); }); s.next.forEach((on, i) => mark([x + 29, y + 23 - 12 * i], on)); });
        const l = lines(fig, 312); l(48, `points of A today: ${day()}`, bold('blue')); l(72, 'points of A tomorrow: 2', bold('yellow')); l(108, `subobjects of A: ${n()}`, bold('green')); l(132, `sets of points of A: ${2 ** (day() + 2)}`, BOLD); l(168, 'a small picture: a subobject,'); l(192, 'its points are large and green'); l(228, 'tap a point of today');
      }
      const start = () => { to = [0, 0, 1]; };
      const goals = fig.goals({
        state: () => [...to],
        targets: [
          { goal: 'Change $A$ so that it has exactly $9$ subobjects.', setup: start, check: () => n() === 9 || `there are $${n()}$.`, hint: 'You can also remove points.', why: 'If $k$ points of today go to one point of tomorrow, then there are $1+2^k$ possibilities for these points together: without the point of tomorrow nothing is allowed, with it everything. Here we get $(1+2)(1+2)=9$.' },
          { goal: 'Change $A$ so that each set of points is a subobject.', setup: start, check: () => n() === 2 ** (day() + 2) || `there are $${2 ** (day() + 2)}$ sets of points, but only $${n()}$ subobjects.`, hint: 'Which points cause a condition?', why: 'Without points of today there are no arrows and no conditions. Then $A$ behaves like a set with two points.' },
          { goal: 'Keep all three points of today and make exactly $16$ subobjects.', setup: start, impossible: true, check: () => (day() < 3 ? 'a point of today is missing.' : `there are $${n()}$.`), why: 'If all three go to the same point, we get $(1+8)(1+1)=18$. Otherwise we get $(1+4)(1+2)=15$. There is no other case.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sieves on the top of a diamond.
  sieves: {
    height: 300, last: 250,
    desc: 'Four points: d at the bottom, a and b above it, and c at the top, with arrows upwards. Points of the sieve S are green.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let S = /** @type {string[]} */ ([]); const change = () => { goals.update(); draw(); }, at = /** @type {Record<string, Pt>} */ ({ a: [-84, 0], b: [84, 0], c: [0, 88], d: [0, -88] }), below = /** @type {Record<string, string[]>} */ (BELOW), ok = () => sieve(S), over = (/** @type {string} */ x) => below[x].filter((y) => S.includes(y)), top = (/** @type {string} */ x) => S.includes(x), name = (/** @type {string[]} */ s, /** @type {string} */ x) => (!s.length ? 'empty' : s.length === below[x].length ? 'maximal' : `{${[...s].sort().join(', ')}}`);
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const [x, y] of [['d', 'a'], ['d', 'b'], ['a', 'c'], ['b', 'c']]) { const b = S.includes(y) && !S.includes(x); go(P, at[x], at[y], 14, b ? 'pink' : 'mute', b ? 3 : 1.8); } for (const x of ['a', 'b', 'c', 'd']) { const p = at[x]; P.tap(`s${x}`, `${x}, ${S.includes(x) ? 'in S' : 'not in S'}`, S.includes(x), corners(p[0] - 22, p[1] - 22, 44, 44), () => { S = S.includes(x) ? S.filter((y) => y !== x) : [...S, x]; change(); }); knob(P, p, x, S.includes(x), 'green'); }
        const l = lines(fig, 312); l(48, `S = ${S.length ? `{${[...S].sort().join(', ')}}` : '∅'}`, bold('green')); l(84, ok() ? 'S is a sieve on c' : 'S is not a sieve:', bold(ok() ? 'green' : 'pink')); if (!ok()) l(108, 'something below is missing', bold('pink')); else { l(120, `restricted to a: ${name(over('a'), 'a')}`); l(144, `restricted to b: ${name(over('b'), 'b')}`); l(168, `restricted to d: ${name(over('d'), 'd')}`); } l(216, 'tap a point');
      }
      const start = () => { S = []; };
      const goals = fig.goals({
        state: () => [...S].sort(),
        targets: [
          { goal: 'Make a sieve on $c$ that is maximal on $a$, but not on $b$.', setup: start, check: () => (!ok() ? '$S$ is not a sieve.' : !top('a') ? 'it is not maximal on $a$.' : !top('b') || 'it is maximal on $b$ too.'), hint: 'The restriction to $a$ consists of all points of $S$ that lie below $a$ or are $a$.', why: 'This sieve is a truth value at $c$. It says: true as soon as we go to $a$, but on $b$ only after a further step to $d$.' },
          { goal: 'Make a sieve on $c$ that is not maximal, but is maximal on $a$ and on $b$.', setup: start, check: () => (!ok() ? '$S$ is not a sieve.' : top('c') ? 'it is maximal.' : (top('a') && top('b')) || `it is not maximal on $${top('a') ? 'b' : 'a'}$.`), hint: 'Only $c$ may be missing.', why: 'So a statement can be true everywhere below $c$ without being true at $c$. If we do not want this, we need sheaves: there $a$ and $b$ may cover $c$.' },
          { goal: 'Make a sieve on $c$ that is not empty, but is empty on $d$.', setup: start, impossible: true, check: () => (!ok() ? '$S$ is not a sieve.' : !S.length ? '$S$ is empty.' : 'it is not empty on $d$.'), why: 'The point $d$ lies below all others. If anything is in $S$, then $d$ is in $S$ too. So $c$ has exactly six sieves: $\\varnothing$, $\\{d\\}$, $\\{a,d\\}$, $\\{b,d\\}$, $\\{a,b,d\\}$ and the maximal one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The five truth values of an edge.
  graph: {
    height: 300, last: 250,
    desc: 'A directed graph with four nodes and five edges. Nodes and edges of the subgraph S are green. The number on an edge is its truth value from 1 to 5.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), off = (/** @type {number} */ n) => Array(n).fill(false); let V = off(4), E = off(5), note = ''; const change = () => { goals.update(); draw(); }, at = /** @type {Pt[]} */ ([[-92, 84], [92, 84], [92, -84], [-92, -84]]), kinds = () => new Set(EDGES.map((_, e) => grade(V, E, e))), HUE = ['', 'green', 'yellow', 'blue', 'orange', 'mute'];
      function draw() {
        fig.clear(); frame(P, 142, 126); EDGES.forEach(([a, b], e) => { const g = grade(V, E, e), m = /** @type {Pt} */ ([(at[a][0] + at[b][0]) / 2, (at[a][1] + at[b][1]) / 2]); go(P, at[a], at[b], 14, HUE[g], g === 1 ? 4 : 2); P.tap(`e${e}`, `edge from ${a + 1} to ${b + 1}, value ${g}`, E[e], corners(m[0] - 20, m[1] - 20, 40, 40), () => { note = ''; if (!V[a] || !V[b]) note = 'first put both ends into S'; else E = flip(E, e); change(); }); P.path(corners(m[0] - 11, m[1] - 11, 22, 22), { close: 1, fill: 'var(--inset)', stroke: paint(HUE[g]), 'stroke-width': 1.5, 'pointer-events': 'none' }); P.text(m, String(g), { ...NUM, ...mid('ink'), 'pointer-events': 'none' }, 0, 5); });
        at.forEach((p, i) => { P.tap(`v${i}`, `node ${i + 1}, ${V[i] ? 'in S' : 'not in S'}`, V[i], corners(p[0] - 20, p[1] - 20, 40, 40), () => { note = ''; V = flip(V, i); if (!V[i]) E = E.map((x, e) => x && !EDGES[e].includes(i)); change(); }); knob(P, p, '', V[i], 'green'); });
        const l = lines(fig, 312); l(48, '1: the edge is in S', bold('green')); l(72, '2: only its two ends are in S', bold('yellow')); l(96, '3: only its start is in S', bold('blue')); l(120, '4: only its end is in S', bold('orange')); l(144, '5: nothing is in S'); l(180, `different values: ${kinds().size}`, BOLD); l(216, note || 'tap nodes and numbers', note ? bold('pink') : START);
      }
      const start = () => { V = off(4); E = off(5); note = ''; };
      const goals = fig.goals({
        state: () => [...V, ...E],
        targets: [
          { goal: 'Make a subgraph for which some edge has the value $2$.', setup: start, check: () => kinds().has(2) || 'no edge has the value $2$.', hint: 'Two nodes are enough.', why: 'Both ends belong to $S$, but the edge does not. That is why the object $\\Omega$ has two different edges from “in” to “in”.' },
          { goal: 'Make a subgraph for which four different values occur.', setup: start, check: () => kinds().size >= 4 || `there ${kinds().size === 1 ? 'is only $1$ value' : `are only $${kinds().size}$ different values`}.`, hint: 'Take three nodes and one edge.', why: 'The edges are now of four kinds. The map from the graph to $\\Omega$ sends each edge to the edge of $\\Omega$ with its number, and this map determines $S$.' },
          { goal: 'Put all five edges into $S$, but leave out a node.', setup: start, impossible: true, check: () => (E.every(Boolean) ? 'all nodes are in $S$.' : 'not all edges are in $S$.'), why: 'With an edge also its start and its end belong to $S$. In this graph each node is the end of an edge.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Stable sets of a group action.
  orbits: {
    height: 300, last: 250,
    desc: 'Six points on a circle that are turned, and one point beside them that stays where it is. Points of S are green. A pink arrow leaves S.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let S = Array(7).fill(false), k = '2'; const change = () => { goals.update(); draw(); }, show = fig.choice('tp-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), at = (/** @type {number} */ i) => /** @type {Pt} */ (i === 6 ? [112, 0] : [-32 + 86 * Math.cos((Math.PI * (90 - 60 * i)) / 180), 86 * Math.sin((Math.PI * (90 - 60 * i)) / 180)]), n = () => S.filter(Boolean).length, ok = () => stable(+k, S), rest = () => S.map((s) => !s);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); for (let i = 0; i < 6; i++) { const j = turn(+k, i), b = S[i] && !S[j]; if (+k < 3 || i < j || b) { if (+k === 3 && !b) P.path([at(i), at(j)], { stroke: paint('mute'), 'stroke-width': 1.6 }); } if (+k < 3 || b) go(P, at(i), at(j), 14, b ? 'pink' : 'mute', b ? 3 : 1.6); }
        for (let i = 0; i < 7; i++) { const p = at(i); P.tap(`g${i}`, `point ${i + 1}, ${S[i] ? 'in S' : 'not in S'}`, S[i], corners(p[0] - 20, p[1] - 20, 40, 40), () => { S = flip(S, i); change(); }); knob(P, p, String(i + 1), S[i], 'green'); }
        const l = lines(fig, 312), yes = (/** @type {boolean} */ b) => (b ? 'yes' : 'no'); l(48, `points in S: ${n()}`, bold('green')); l(84, `S stable: ${yes(ok())}`, bold(ok() ? 'green' : 'pink')); l(108, `the rest stable: ${yes(stable(+k, rest()))}`, bold(stable(+k, rest()) ? 'green' : 'pink')); l(144, `orbits: ${+k + 1}`, BOLD); l(180, +k === 3 ? 'a line: two points change places' : 'an arrow: where a point goes'); l(204, 'the point 7 stays'); l(240, 'tap a point');
      }
      const start = () => { S = Array(7).fill(false); k = '2'; };
      const goals = fig.goals({
        state: () => [k, ...S],
        targets: [
          { goal: 'Make a stable set $S$ with exactly three points.', setup: start, check: () => (!ok() ? '$S$ is not stable.' : n() === 3 || `$S$ has $${n()}$ ${n() === 1 ? 'point' : 'points'}.`), hint: 'Follow the arrows from one point.', why: 'A stable set contains with a point also its whole orbit. So it is a union of orbits.' },
          { goal: 'Take the rotation by $180^\\circ$ and make a stable set with five points.', setup: start, check: () => (k !== '3' ? 'this is not the rotation by $180^\\circ$.' : !ok() ? '$S$ is not stable.' : n() === 5 || `$S$ has $${n()}$ ${n() === 1 ? 'point' : 'points'}.`), hint: 'There are three orbits with two points and one orbit with one point.', why: 'Two pairs and the fixed point. For the rotation by $60^\\circ$ only the sizes $0,1,6,7$ are possible.' },
          { goal: 'Make a stable set $S$ such that the set of all other points is not stable.', setup: start, impossible: true, check: () => (!ok() ? '$S$ is not stable.' : 'the rest is stable too.'), why: 'If a point outside went into $S$, then we could rotate back, and a point of $S$ would leave $S$. A group contains the inverse of each element. So here each subobject has a complement.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Image, preimage and the points whose whole fibre lies in S.
  adjoint: {
    height: 300, last: 250,
    desc: 'Five points of X above and three points of Y below, with arrows from X to Y. No arrow ends at the last point c. Points of S are green, points of T are yellow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let S = [true, false, false, false, false], T = [false, false, false]; const change = () => { goals.update(); draw(); }, x = (/** @type {number} */ i) => /** @type {Pt} */ ([-112 + 50 * i, 70]), y = (/** @type {number} */ i) => /** @type {Pt} */ ([[-87, 13, 113][i], -66]), X = ['1', '2', '3', '4', '5'], Y = ['a', 'b', 'c'];
      function draw() {
        fig.clear(); frame(P, 142, 126); SEND.forEach((v, i) => go(P, x(i), y(v), 14, 'mute')); S.forEach((s, i) => { const p = x(i); P.tap(`x${i}`, `point ${X[i]}, ${s ? 'in S' : 'not in S'}`, s, corners(p[0] - 20, p[1] - 20, 40, 40), () => { S = flip(S, i); change(); }); knob(P, p, X[i], s, 'green'); }); T.forEach((s, i) => { const p = y(i); P.tap(`y${i}`, `point ${Y[i]}, ${s ? 'in T' : 'not in T'}`, s, corners(p[0] - 20, p[1] - 20, 40, 40), () => { T = flip(T, i); change(); }); knob(P, p, Y[i], s, 'yellow'); }); P.text([-112, 104], 'X', SMALL, 0, 5); P.text([-112, -104], 'Y', SMALL, 0, 5);
        const l = lines(fig, 312), yes = (/** @type {boolean[]} */ A, /** @type {boolean[]} */ B) => (within(A, B) ? 'yes' : 'no'); l(48, `S = ${setOf(X, S)}`, bold('green')); l(72, `∃S = ${setOf(Y, some(S))},  ∀S = ${setOf(Y, all(S))}`); l(102, `T = ${setOf(Y, T)}`, bold('yellow')); l(126, `f*T = ${setOf(X, pre(T))}`); l(162, `S ⊂ f*T: ${yes(S, pre(T))},  ∃S ⊂ T: ${yes(some(S), T)}`, BOLD); l(192, `f*T ⊂ S: ${yes(pre(T), S)},  T ⊂ ∀S: ${yes(T, all(S))}`, BOLD); l(228, 'tap points of X and Y');
      }
      const start = () => { S = [true, false, false, false, false]; T = [false, false, false]; };
      const goals = fig.goals({
        state: () => [...S, ...T],
        targets: [
          { goal: 'Choose $S$ such that $\\exists S=\\{a,b\\}$ and $\\forall S=\\{c\\}$.', setup: start, check: () => (setOf(Y, some(S)) !== '{a, b}' ? `now $\\exists S$ is $${setOf(Y, some(S)).replace('∅', '\\varnothing').replace('{', '\\{').replace('}', '\\}')}$.` : setOf(Y, all(S)) === '{c}' || 'all points over $a$ or all points over $b$ are in $S$.'), hint: 'Take a point over $a$ and a point over $b$, but not all of them.', why: 'The set $\\exists S$ contains each $y$ with some point of $S$ over it. The set $\\forall S$ contains each $y$ such that all points over it are in $S$. Over $c$ there are no points, so the condition is true.' },
          { goal: 'Choose a set $T\\ne\\varnothing$ such that $f^*T$ is empty.', setup: start, check: () => (!T.some(Boolean) ? '$T$ is empty.' : !pre(T).some(Boolean) || '$f^*T$ is not empty.'), hint: 'Which point has no arrow?', why: 'If $f$ is not surjective, $f^*$ forgets something. For a surjective $f$, different sets $T$ have different preimages.' },
          { goal: 'Choose $S$ and $T$ such that $S\\subset f^*T$ is right, but $\\exists S\\subset T$ is wrong.', setup: start, impossible: true, check: () => (within(S, pre(T)) ? 'both are right.' : '$S\\subset f^*T$ is wrong.'), why: 'Both say the same: each point of $S$ goes into $T$. In the same way $f^*T\\subset S$ and $T\\subset\\forall S$ say the same. So $\\exists$ is the left adjoint of $f^*$, and $\\forall$ is the right adjoint.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
