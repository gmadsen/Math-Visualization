// ABOUTME: The figures of the sheaves page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/sheaf-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A box the reader taps. @param {any} P @param {string} key @param {string} label @param {Pt[]} box @param {string} s @param {string} color @param {() => void} act @param {boolean | null} [on] */
function cell(P, key, label, box, s, color, act, on = null) {
  P.path(box, { close: 1, stroke: paint(color), 'stroke-width': 2.5, fill: color === 'line' ? 'var(--inset)' : wash(color, 16) });
  if (s) P.text([(box[0][0] + box[1][0]) / 2, (box[0][1] + box[2][1]) / 2], s, THICK, 0, 5);
  P.tap(key, label, on, box, act);
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The given pieces: values at 0, 1, 2, 3 on U_1 = (0, 3), and at 4, 5, 6, 7 on U_3 = (4, 7). */
export const LEFT = [0.5, 1, 0, 1], RIGHT = [0, 1.5, 1, 1.5];
/** Does the piece with the values s at 2, 3, 4, 5 agree with the left and the right piece? @param {number[]} s */
export const agrees = (s) => [s[0] === LEFT[2] && s[1] === LEFT[3], s[2] === RIGHT[0] && s[3] === RIGHT[1]];
/** The two sheaf axioms for the cover {a}, {b} of two points; m counts the sections over the whole space with given restrictions. @param {number[][]} m */
export const axioms = (m) => ({ locality: m.flat().every((n) => n <= 1), gluing: m.flat().every((n) => n >= 1) });
/** Two pairs of functions. @type {Record<string, { f: (t: number) => number, g: (t: number) => number, say: string[] }>} */
export const PAIRS = { abs: { f: Math.abs, g: (t) => t, say: ['f(t) = |t|', 'g(t) = t'] }, poly: { f: (t) => t * t, g: (t) => t, say: ['f(t) = t^2', 'g(t) = t'] } };
/** Are |t| and t equal on (x − r, x + r)? Two different polynomials never are. @param {string} pair @param {number} x @param {number} r */
export const equalOn = (pair, x, r) => pair === 'abs' && x - r >= -1e-9;
/** The runs of neighbouring cells. @param {boolean[]} on @returns {[number, number][]} */
export function runs(on) { /** @type {[number, number][]} */ const out = []; on.forEach((v, i) => { if (!v) return; if (i && on[i - 1]) out[out.length - 1][1] = i; else out.push([i, i]); }); return out; }
/** Has t² − 1 a zero in (x − r, x + r)? @param {number} x @param {number} r */
export const zeroIn = (x, r) => [-1, 1].some((z) => Math.abs(z - x) < r - 1e-9);
/** ℤ^r with k_p copies of ℤ/p, for p = 2, 3, 5, 7: the dimensions of the fibres at these primes. @param {number} r @param {number[]} k */
export const fibres = (r, k) => k.map((n) => r + n);
export const PRIMES = [2, 3, 5, 7];

const sum = (/** @type {string[]} */ parts) => parts.filter(Boolean).join(' ⊕ ') || '0';
const copies = (/** @type {string} */ s, /** @type {number} */ n) => (n ? `${s}${n > 1 ? `^${n}` : ''}` : '');

export const FIGURES = {
  // Three pieces of a function.
  glue: {
    height: 262,
    desc: 'Three functions over three overlapping intervals: s_1 over (0, 3), s_2 over (2, 5), s_3 over (4, 7). The pieces s_1 and s_3 are fixed. The values of s_2 at 2, 3, 4 and 5 can be moved. On each overlap the two pieces are compared.',
    draw(fig) {
      const C = chart(fig, 290, 110, 532, 204, [0, 7], [-1.2, 2.2]); let s = [1, 1, 0, 0.5]; const ok = () => agrees(s), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); C.frame([1, 2, 3, 4, 5, 6], [0]); const [a, b] = ok();
        /** @type {[number, boolean][]} */ ([[2, a], [4, b]]).forEach(([x, good]) => C.line([[x, -1.2], [x + 1, -1.2], [x + 1, 2.2], [x, 2.2]], { close: 1, stroke: 'none', fill: wash(good ? 'green' : 'pink', 16) }));
        C.line(LEFT.map((v, i) => [i, v]), { stroke: paint('blue'), 'stroke-width': 5 }); C.line(RIGHT.map((v, i) => [i + 4, v]), { stroke: paint('violet'), 'stroke-width': 5 }); C.line(s.map((v, i) => [i + 2, v]), { stroke: paint('yellow'), 'stroke-width': 2.5 });
        /** @type {[number, string, string][]} */ ([[0, 'blue', 's_1'], [2, 'yellow', 's_2'], [4, 'violet', 's_3']]).forEach(([x, c, name], i) => { const y = -0.5 - 0.25 * (i % 2); C.line([[x, y], [x + 3, y]], { stroke: paint(c), 'stroke-width': 3 }); C.text([[1, 3.5, 6][i], y], name, { ...THICK, ...mid(c) }, 0, i % 2 ? -9 : 14); });
        s.forEach((v, i) => C.plane.drag('s' + (i + 2), `the value of s 2 at ${i + 2}`, C.at([i + 2, v]), { step: 30, vert: true, r: 8, ok: (/** @type {Pt} */ w) => w[1] >= -45 && w[1] <= 61, say: () => num(v) }, (/** @type {Pt} */ w) => { s = s.map((u, j) => (j === i ? (w[1] + 30) / 60 : u)); change(); }));
        fig.write(290, 234, `U_1 ∩ U_2: ${a ? 'equal' : 'not equal'}. U_2 ∩ U_3: ${b ? 'equal' : 'not equal'}.`, {}); fig.write(290, 257, a && b ? 'the pieces give one function on (0, 7)' : 'there is no common function', { ...THICK, ...mid(a && b ? 'green' : 'pink') });
      }
      const setup = () => { s = [1, 1, 0, 0.5]; };
      const goals = fig.goals({
        state: () => s,
        targets: [
          { goal: 'Change $s_2$ so that $s_1$ and $s_2$ have a common continuation to $(0,5)$. Leave $s_2$ and $s_3$ in conflict.', setup, check: () => (!ok()[0] ? '$s_1$ and $s_2$ are not equal on $(2,3)$.' : !ok()[1] || '$s_2$ and $s_3$ are equal now.'), hint: 'Only the values on the first overlap matter for this.', why: 'Now $s_1$ and $s_2$ agree on $(2,3)$. Together they are one continuous function on $(0,5)$. The conflict on $(4,5)$ does not matter there.' },
          { goal: 'Change $s_2$ so that all three pieces are parts of one function on $(0,7)$.', setup, check: () => (ok()[0] ? ok()[1] || '$s_2$ and $s_3$ are not equal on $(4,5)$.' : '$s_1$ and $s_2$ are not equal on $(2,3)$.'), hint: 'Repair one overlap after the other.', why: 'It is enough that the pieces agree on each overlap. The common function is continuous, because it is continuous near each point.' },
          { goal: 'Make all three pieces parts of one function $s$ on $(0,7)$ with $s(1)=2$.', setup, impossible: true, check: () => (ok()[0] && ok()[1] ? 'the common function has $s(1)=1$.' : 'the pieces do not agree yet.'), why: 'The point $1$ lies in $U_1$, so $s(1)=s_1(1)=1$. Every point lies in one of the intervals. So the pieces leave no freedom for the common function.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The axioms on a space with two points.
  twopoints: {
    height: 262,
    desc: 'A table with three columns for the elements of F(a) and three rows for the elements of F(b). In each cell stand the elements of F(X) that restrict to this pair, as dots. At the start there is one dot in each cell of the diagonal.',
    draw(fig) {
      const P = fig.plane(150, 128, 1, 138, 122, true), first = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; let m = first(); const A = () => axioms(m), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); P.text([30, 106], 'element of F({a})', mid('mute'), 0, 5);
        for (let j = 0; j < 3; j++) { P.text([-30 + 60 * j, 80], String(j), THICK, 0, 5); P.text([-84, 38 - 60 * j], String(j), THICK, 0, 5); }
        P.text([-108, 80], 'F({b})', mid('mute'), 0, 5);
        m.forEach((row, i) => row.forEach((n, j) => {
          const x = -57 + 60 * j, y = 11 - 60 * i;
          cell(P, `m${j}${i}`, `sections with the restrictions ${j} and ${i}, now ${n}`, corners(x, y, 54, 54), '', n === 1 ? 'green' : n ? 'pink' : 'line', () => { m = m.map((r, a) => r.map((v, b) => (a === i && b === j ? (v + 1) % 3 : v))); change(); });
          (n === 2 ? [-10, 10] : n ? [0] : []).forEach((d) => P.dot([x + 27 + d, y + 27], 6, paint(n === 2 ? 'pink' : 'green')));
        }));
        const l = lines(fig, 316), { locality, gluing } = A(); l(42, `F(X) has ${m.flat().reduce((a, b) => a + b, 0)} elements`, BOLD); l(84, 'locality: no cell', START); l(106, 'with two dots', START); l(130, locality ? 'yes' : 'no', bold(locality ? 'green' : 'pink')); l(168, 'gluing: no', START); l(190, 'empty cell', START); l(214, gluing ? 'yes' : 'no', bold(gluing ? 'green' : 'pink'));
      }
      const setup = () => { m = first(); };
      const goals = fig.goals({
        state: () => m,
        targets: [
          { goal: 'Make a presheaf for which gluing holds and locality does not.', setup, check: () => (!A().gluing ? 'there is an empty cell: this pair cannot be glued.' : !A().locality || 'locality holds.'), hint: 'Every cell needs a dot, and one of them needs two.', why: 'Two dots in one cell are two different elements of $F(X)$ with the same restrictions. So a section is not known from its parts.' },
          { goal: 'Make $F$ a sheaf.', setup, check: () => (A().gluing ? A().locality || 'locality does not hold.' : 'there is an empty cell: this pair cannot be glued.'), hint: 'Each pair must come from exactly one element of $F(X)$.', why: 'Now $F(X)$ is the set of all pairs, $F(\\{a\\})\\times F(\\{b\\})$. An element of $F(X)$ is a value at $a$ and a value at $b$, with no condition.' },
          { goal: 'Make $F$ a sheaf for which $F(X)$ has exactly $3$ elements.', setup, impossible: true, check: () => (A().gluing && A().locality ? '$F(X)$ has $9$ elements.' : 'this is not a sheaf.'), why: 'The parts $F(\\{a\\})$ and $F(\\{b\\})$ have $3$ elements each. So there are $9$ pairs, and a sheaf needs exactly one element for each of them. The parts determine the whole.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When do two functions have the same germ?
  germs: {
    height: 290,
    desc: 'The graphs of two functions f and g for t from −2 to 2, with a point x on the axis and the interval U around it. On U the two functions are compared.',
    draw(fig) {
      const C = chart(fig, 150, 142, 280, 260, [-2, 2], [-2, 2]); let k = 'abs', j = -10, r = 1; const x = () => j / 10, change = () => { goals.update(); draw(); };
      const b = fig.choice('ge-p', () => k, (/** @type {string} */ v) => { k = v; change(); }), c = fig.choice('ge-r', () => r, (/** @type {string} */ v) => { r = +v; change(); }), on = () => equalOn(k, x(), r), germ = () => k === 'abs' && j > 0, value = () => Math.abs(PAIRS[k].f(x()) - PAIRS[k].g(x())) < 1e-9;
      function draw() {
        b(); c(); fig.clear(); C.frame([-1, 0, 1], [-1, 0, 1]); const { f, g, say } = PAIRS[k];
        C.line([[x() - r, -2], [x() + r, -2], [x() + r, 2], [x() - r, 2]], { close: 1, stroke: 'none', fill: wash(on() ? 'green' : 'pink', 16) });
        C.line(Array.from({ length: 161 }, (_, i) => /** @type {Pt} */ ([(i - 80) / 40, f((i - 80) / 40)])).filter((p) => p[1] <= 2.0001), { stroke: paint('blue'), 'stroke-width': 6 }); C.line([[-2, g(-2)], [2, g(2)]], { stroke: paint('violet'), 'stroke-width': 2.5 });
        for (const t of [-1, 1]) C.text([t, -2], num(t), { 'font-size': 13, ...mid('mute') }, 0, -6);
        C.plane.drag('x', 'the point x', C.at([x(), 0]), { step: 7, flat: true, r: 8, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 70.5, say: () => num(x()) }, (/** @type {Pt} */ w) => { j = Math.round(w[0] / 7) + 0; change(); });
        const l = lines(fig, 312); l(34, say[0], bold('blue')); l(58, say[1], bold('violet')); l(94, `x = ${num(x())}`, bold('yellow')); l(118, `U = (${num(x() - r)}, ${num(x() + r)})`, START); l(154, `f(x) = g(x): ${value() ? 'yes' : 'no'}`, START); l(180, `f = g on U: ${on() ? 'yes' : 'no'}`, START); l(216, 'same germ at x:', START); l(240, germ() ? 'yes' : 'no', bold(germ() ? 'green' : 'pink'));
      }
      const setup = (/** @type {string} */ p) => () => { k = p; j = -10; r = 1; }, need = (/** @type {string} */ p) => k !== p && `choose $${p === 'abs' ? '|t|' : 't^2'}$ and $t$.`;
      const goals = fig.goals({
        state: () => [k, j, r],
        targets: [
          { goal: 'The functions $|t|$ and $t$: find $x$ and $U$ so that the germs at $x$ are equal, but $f\\ne g$ somewhere in $U$.', setup: setup('abs'), check: () => need('abs') || (!germ() ? 'the germs at $x$ are different.' : !on() || 'the functions are equal on this $U$.'), hint: 'The germs are equal if some smaller interval around $x$ is good enough.', why: 'For $x\\gt0$ there is an interval around $x$ without negative numbers. The germ does not care about the interval $U$ that we started with.' },
          { goal: 'The functions $|t|$ and $t$: find $x$ with $f(x)=g(x)$ and different germs.', setup: setup('abs'), check: () => need('abs') || (!value() ? '$f(x)\\ne g(x)$.' : !germ() || 'the germs are equal.'), hint: 'Which point has bad points as close as you like?', why: 'At $0$ both functions have the value $0$. But every interval around $0$ contains negative numbers, and there $|t|\\ne t$. A germ knows more than a value.' },
          { goal: 'The functions $t^2$ and $t$: find $x$ with equal germs.', setup: setup('poly'), impossible: true, check: () => need('poly') || (value() ? 'the values are equal here, but not the germs.' : 'even the values are different.'), why: 'On an interval where $t^2=t$, the polynomial $t^2-t$ would have infinitely many zeros. It has only two. So two polynomials with the same germ at one point are equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Surjective on every stalk, but not on sections.
  lift: {
    height: 236,
    desc: 'A line with two marked points p and q and an open interval U with movable ends. The section to lift has the value 2 at p and −1 at q. A lift is a locally constant function on U with these values at the marked points in U.',
    draw(fig) {
      const P = fig.plane(290, 82, 50, 5.4, 1.5, true); let a = -4, b = 4, cut = false; const has = (/** @type {number} */ z) => a < z && z < b, both = () => has(-2) && has(2), good = () => !both() || cut, change = () => { goals.update(); draw(); }, c = fig.choice('li-c', () => cut, (/** @type {string} */ v) => { cut = v === 'true'; change(); });
      function draw() {
        c(); fig.clear(); P.path([[-5.2, 0], [5.2, 0]], { stroke: paint('mute'), 'stroke-width': 1.5 }); const col = good() ? 'green' : 'pink';
        const parts = cut && has(0) ? [[a, 0], [0, b]] : [[a, b]];
        for (const [u, v] of parts) { P.path([[u, 0], [v, 0]], { stroke: paint(col), 'stroke-width': 7 }); const in2 = u < -2 && v > -2, in1 = u < 2 && v > 2, s = in2 && in1 ? '?' : in2 ? '2' : in1 ? '−1' : 'any number'; if ((v - u) * 50 > 9 * s.length + 20) P.text([(u + v) / 2, 0], s, { ...THICK, ...mid(col) }, 0, -24); }
        if (cut && has(0)) P.ring([0, 0], 0.12, { stroke: paint('ink'), 'stroke-width': 2, fill: 'var(--panel)' });
        for (const [z, s] of /** @type {[number, string][]} */ ([[-2, 'p: 2'], [2, 'q: −1']])) { P.dot([z, 0], 7, paint(has(z) ? 'blue' : 'mute')); P.text([z, 0], s, { ...THICK, ...mid(has(z) ? 'ink' : 'mute') }, 0, 36); }
        const end = (/** @type {string} */ key, /** @type {number} */ z, /** @type {(w: number) => boolean} */ ok, /** @type {(w: number) => void} */ set) => P.drag(key, `the ${key} end of U`, [z, 0], { step: 0.5, flat: true, r: 9, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 5 && Math.abs(w[0]) !== 2 && ok(w[0]), by: (/** @type {Pt} */ d) => { let w = z; const s = 0.5 * Math.sign(d[0] + d[1]); do w += s; while (Math.abs(w) === 2); return [Math.abs(w) <= 5 && ok(w) ? w : z, 0]; } }, (/** @type {Pt} */ w) => { set(w[0]); change(); });
        end('left', a, (w) => w < b, (w) => { a = w; }); end('right', b, (w) => w > a, (w) => { b = w; });
        fig.write(290, 186, `U contains ${both() ? 'p and q' : has(-2) ? 'p, but not q' : has(2) ? 'q, but not p' : 'neither p nor q'}`, {}); fig.write(290, 212, good() ? 'there is a lift over U' : 'there is no lift over U', { ...THICK, ...mid(col) });
      }
      const setup = () => { a = -4; b = 4; cut = false; };
      const goals = fig.goals({
        state: () => [a, b, cut],
        targets: [
          { goal: 'Find an open set $U$ that contains $q$ and has a lift. Do not remove $0$.', setup, check: () => (cut ? 'put $0$ back into $U$.' : !has(2) ? '$U$ does not contain $q$.' : good() || 'there is no lift.'), hint: 'Move the left end so that $p$ is no longer in $U$.', why: 'Near $q$ the constant function $-1$ is a lift. In the same way there is a lift near $p$, and near every other point. So the map is surjective on all stalks.' },
          { goal: 'Find an open set $U$ that contains $p$ and $q$ and has a lift.', setup, check: () => (both() ? good() || 'there is no lift.' : '$U$ must contain $p$ and $q$.'), hint: 'A locally constant function may have different values on different parts of $U$.', why: 'Without $0$ the set $U$ has two parts. On the left we take $2$ and on the right $-1$.' },
          { goal: 'Find an interval $U$, without a gap, that contains $p$ and $q$ and has a lift.', setup, impossible: true, check: () => (cut && has(0) ? '$U$ has a gap at $0$.' : both() ? 'there is no lift.' : '$U$ must contain $p$ and $q$.'), why: 'A locally constant function on an interval is constant. It cannot be $2$ at $p$ and $-1$ at $q$. So there are lifts near each point, but none on the whole line.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The constant presheaf and the constant sheaf.
  components: {
    height: 222,
    desc: 'Nine neighbouring pieces of a line. The chosen pieces form an open set U, and neighbouring pieces are connected. Over each connected part of U stands a number that can be chosen freely.',
    draw(fig) {
      const P = fig.plane(290, 70, 1, 256, 64, true); let on = Array.from({ length: 9 }, (_, i) => i === 1 || i === 2), change = () => { goals.update(); draw(); }; const R = () => runs(on);
      function draw() {
        fig.clear(); on.forEach((v, i) => cell(P, 'u' + (i + 1), `piece ${i + 1}`, corners(-252 + 56 * i, -52, 56, 44), '', 'line', () => { on = on.map((w, j) => (j === i ? !w : w)); change(); }, v));
        R().forEach(([a, b], i) => { const x0 = -252 + 56 * a, x1 = -252 + 56 * (b + 1); P.path([[x0 + 4, -30], [x1 - 4, -30]], { stroke: paint('green'), 'stroke-width': 9 }); P.text([(x0 + x1) / 2, 16], `n_${i + 1}`, { ...THICK, ...mid('green') }, 0, 5); });
        const k = R().length; fig.write(290, 154, `U has ${k} connected part${k === 1 ? '' : 's'}`, {}); fig.write(290, 180, `constant functions: ${k ? 'ℤ' : '0'}`, { ...THICK, ...mid('blue') }); fig.write(290, 206, `locally constant functions: ${k ? copies('ℤ', k) : '0'}`, { ...THICK, ...mid('green') });
      }
      const setup = () => { on = on.map((_, i) => i === 1 || i === 2); }, size = () => on.filter(Boolean).length;
      const goals = fig.goals({
        state: () => on,
        targets: [
          { goal: 'Choose $U$ so that the locally constant functions are $\\mathbb Z^3$.', setup, check: () => R().length === 3 || `$U$ has $${R().length}$ connected part${R().length === 1 ? '' : 's'}.`, hint: 'You need two gaps.', why: 'On each connected part the function is constant, and the three numbers are independent.' },
          { goal: 'Choose $U$ with at least five pieces so that every locally constant function is constant.', setup, check: () => (size() < 5 ? `$U$ has only $${size()}$ pieces.` : R().length === 1 || '$U$ has more than one part.'), hint: 'What must $U$ not have?', why: 'On a connected set the two answers are the same. The constant presheaf goes wrong only on sets with several parts.' },
          { goal: 'Choose a $U$ that is not empty, with a constant function on $U$ that is not locally constant.', setup, impossible: true, check: () => (size() ? 'here every constant function is locally constant.' : '$U$ is empty.'), why: 'A constant function is constant near each point. So the constant functions are always a part of the locally constant ones. The sheaf only adds what was missing.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Invertible at a point means invertible nearby.
  units: {
    height: 290,
    desc: 'The graph of the function f(t) = t² − 1 for t from −2 to 2, with a point x on the axis and the interval U around it. The zeros of f are −1 and 1.',
    draw(fig) {
      const C = chart(fig, 150, 142, 280, 260, [-2, 2], [-2, 3]); let j = 7, r = 1; const x = () => j / 10, f = (/** @type {number} */ t) => t * t - 1, change = () => { goals.update(); draw(); }, c = fig.choice('un-r', () => r, (/** @type {string} */ v) => { r = +v; change(); }), inv = () => !zeroIn(x(), r), unit = () => Math.abs(j) !== 10;
      function draw() {
        c(); fig.clear(); C.frame([-1, 0, 1], [-1, 0, 1]); C.line([[-2, 2], [2, 2]], { stroke: paint('line'), 'stroke-width': 0.7 }); C.line([[x() - r, -2], [x() + r, -2], [x() + r, 3], [x() - r, 3]], { close: 1, stroke: 'none', fill: wash(inv() ? 'green' : 'pink', 16) });
        C.line(Array.from({ length: 81 }, (_, i) => /** @type {Pt} */ ([(i - 40) / 20, f((i - 40) / 20)])), { stroke: paint('blue'), 'stroke-width': 3 }); for (const z of [-1, 1]) C.dot([z, 0], 6, paint('pink')); for (const t of [-1, 1]) C.text([t, -2], num(t), { 'font-size': 13, ...mid('mute') }, 0, -6);
        C.plane.drag('x', 'the point x', C.at([x(), 0]), { step: 7, flat: true, r: 8, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 70.5, say: () => num(x()) }, (/** @type {Pt} */ w) => { j = Math.round(w[0] / 7) + 0; change(); });
        const l = lines(fig, 312); l(40, 'f(t) = t^2 − 1', bold('blue')); l(72, `x = ${num(x())}, f(x) = ${num(f(x()))}`, bold('yellow')); l(96, `U = (${num(x() - r)}, ${num(x() + r)})`, START); l(136, '1/f is a function on U:', START); l(160, inv() ? 'yes' : 'no', bold(inv() ? 'green' : 'pink')); l(200, 'the germ of f at x', START); l(222, 'has an inverse:', START); l(246, unit() ? 'yes' : 'no', bold(unit() ? 'green' : 'pink'));
      }
      const setup = () => { j = 7; r = 1; };
      const goals = fig.goals({
        state: () => [j, r],
        targets: [
          { goal: 'Choose $r=1$, and find an interval $U$ of length $2$ on which $f$ has an inverse.', setup, check: () => (r !== 1 ? 'choose $r=1$.' : inv() || '$f$ has a zero in $U$.'), hint: 'The interval is open. It may end at a zero.', why: 'On $(-1,1)$ the function $\\frac1{t^2-1}$ is defined and smooth. It is not bounded, but this does not matter.' },
          { goal: 'Choose $r=\\frac14$, and find $x$ with $f(x)\\ne0$ so that $f$ has no inverse on $U$.', setup, check: () => (r !== 0.25 ? 'choose $r=\\frac14$.' : !unit() ? '$f(x)=0$.' : !inv() || '$f$ has an inverse on $U$.'), hint: 'Go close to a zero.', why: 'This $U$ is still too large. A smaller interval around $x$ avoids the zero. So the germ of $f$ at $x$ has an inverse.' },
          { goal: 'Find $x$ with $f(x)\\ne0$ where the germ of $f$ has no inverse.', setup, impossible: true, check: () => (unit() ? 'the germ has an inverse.' : '$f(x)=0$.'), why: '$f$ is continuous. If $f(x)\\ne0$, then $f$ has no zero in some interval around $x$, and $\\frac1f$ is a function there. So the germs without an inverse are exactly those with the value $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A finitely generated module on Spec ℤ.
  tilde: {
    height: 222,
    desc: 'Four columns for the primes 2, 3, 5 and 7 and one for the generic point. The cells hold the number of copies of ℤ/p in the module M and, in the last column, the number of copies of ℤ. Below each cell stands the dimension of the fibre at this point.',
    draw(fig) {
      const P = fig.plane(290, 74, 1, 262, 68, true); let r = 0, k = [1, 0, 0, 0]; const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const X = (/** @type {number} */ j) => -206 + 104 * j, d = fibres(r, k);
        PRIMES.forEach((p, j) => {
          P.text([X(j), 52], `(${p})`, THICK, 0, 5); cell(P, 'k' + p, `copies of Z modulo ${p}, now ${k[j]}`, corners(X(j) - 42, -18, 84, 48), String(k[j]), k[j] ? 'green' : 'line', () => { k = k.map((v, i) => (i === j ? (v + 1) % 3 : v)); change(); });
          P.text([X(j), -48], String(d[j]), { ...THICK, ...mid(d[j] ? 'yellow' : 'mute') }, 0, 5);
        });
        P.text([X(4), 52], '(0)', THICK, 0, 5); cell(P, 'r', `copies of Z, now ${r}`, corners(X(4) - 42, -18, 84, 48), String(r), r ? 'blue' : 'line', () => { r = (r + 1) % 3; change(); }); P.text([X(4), -48], String(r), { ...THICK, ...mid(r ? 'yellow' : 'mute') }, 0, 5);
        const M = [copies('ℤ', r), ...PRIMES.map((p, i) => (k[i] ? (k[i] > 1 ? `(ℤ/${p})^${k[i]}` : `ℤ/${p}`) : ''))].filter((t) => t); fig.write(290, 164, `M = ${sum(M.slice(0, 3))}${M.length > 3 ? ' ⊕' : ''}`, THICK); fig.write(290, 186, M.length > 3 ? sum(M.slice(3)) : ' ', THICK); fig.write(290, 208, 'below the cells: dimension of the fibre', mid('mute'));
      }
      const setup = () => { r = 0; k = [1, 0, 0, 0]; };
      const goals = fig.goals({
        state: () => [r, k],
        targets: [
          { goal: 'Find $M$ whose fibres have the dimension $1$ at $(3)$ and $(5)$ and $0$ at the other three points.', setup, check: () => (r === 0 && k.join() === '0,1,1,0') || 'the dimensions are different.', hint: 'Which module lives only at one prime?', why: '$M=\\mathbb Z/3\\oplus\\mathbb Z/5\\cong\\mathbb Z/15$. The sheaf $\\widetilde M$ has only two stalks that are not $0$.' },
          { goal: 'Find $M$ whose fibres have the dimension $2$ at $(7)$ and $1$ at the other four points.', setup, check: () => (r === 1 && k.join() === '0,0,0,1') || 'the dimensions are different.', hint: 'A copy of $\\mathbb Z$ adds $1$ at all points.', why: '$M=\\mathbb Z\\oplus\\mathbb Z/7$. At $(7)$ the fibre is larger than nearby. So $\\widetilde M$ is not a vector bundle.' },
          { goal: 'Find $M$ whose fibre has the dimension $1$ at $(0)$ and $0$ at $(5)$.', setup, impossible: true, check: () => (r !== 1 ? `at $(0)$ the dimension is $${r}$.` : `at $(5)$ the dimension is $${1 + k[2]}$.`), why: 'The dimension at $(0)$ is the number $r$ of copies of $\\mathbb Z$. Each copy gives $\\mathbb Z/5$ in the fibre at $(5)$. For a finitely generated module the dimension at a special point is never smaller than at the generic point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
