// ABOUTME: The figures of the page on quantum information: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/qubit-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number, number]} V3 */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const RAD = Math.PI / 180, cos = (/** @type {number} */ d) => Math.cos(d * RAD), sin = (/** @type {number} */ d) => Math.sin(d * RAD);
/** The point of the sphere for the angle a from the north pole and the angle p round the axis, in degrees. @param {number} a @param {number} p @returns {V3} */
export const ball = (a, p) => [sin(a) * cos(p), sin(a) * sin(p), cos(a)];
const AXIS = /** @type {Record<string, [V3, number]>} */ ({ X: [[1, 0, 0], 180], Z: [[0, 0, 1], 180], H: [[Math.SQRT1_2, 0, Math.SQRT1_2], 180], T: [[0, 0, 1], 45] });
/** What a gate, or a part of it, does with a point of the sphere. @param {string} g @param {V3} v @param {number} part @returns {V3} */
export function gate(g, v, part = 1) { const [k, d] = AXIS[g], c = cos(d * part), s = sin(d * part), q = k[0] * v[0] + k[1] * v[1] + k[2] * v[2]; return [c * v[0] + s * (k[1] * v[2] - k[2] * v[1]) + (1 - c) * q * k[0], c * v[1] + s * (k[2] * v[0] - k[0] * v[2]) + (1 - c) * q * k[1], c * v[2] + s * (k[0] * v[1] - k[1] * v[0]) + (1 - c) * q * k[2]]; }
/** How strongly two qubits are entangled, from 0 to 1, for the amplitudes of 00, 01, 10, 11. @param {number[]} m */
export const tangle = (m) => (2 * Math.abs(m[0] * m[3] - m[1] * m[2])) / m.reduce((s, x) => s + x * x, 0);
/** The amplitudes in a search among n boxes after h half steps: first the sign, then the mirror at the mean. The marked box has the number 1. @param {number} n @param {number} h */
export function search(n, h) { let a = new Array(n).fill(1 / Math.sqrt(n)); for (let i = 0; i < h; i++) { if (i % 2 === 0) a[1] = -a[1]; else { const m = a.reduce((s, x) => s + x, 0) / n; a = a.map((x) => 2 * m - x); } } return a; }
/** Which qubit the two checks point at: 0, 1, 2 or -1. @param {number[]} f */
export const blame = (f) => { const a = f[0] !== f[1], b = f[1] !== f[2]; return a && b ? 1 : a ? 0 : b ? 2 : -1; };
/** The mean of the product for the singlet and two directions with the angle d between them. @param {number} d */
export const mean = (d) => -cos(d);
/** The number S for the angles of a0, a1, b0, b1. @param {number[]} t */
export const chsh = (t) => mean(t[0] - t[2]) + mean(t[0] - t[3]) + mean(t[1] - t[2]) - mean(t[1] - t[3]);

const A30 = Math.sqrt(3) / 2;
const flat = (/** @type {V3} */ v) => /** @type {Pt} */ ([-v[0] * 0.5 + v[1] * A30, v[2] * 0.94 - (v[0] * A30 + v[1] * 0.5) * 0.34]), front = (/** @type {V3} */ v) => (v[0] * A30 + v[1] * 0.5) * 0.94 + v[2] * 0.34 >= -1e-9;
/** The sphere with its equator, axes and six names. @param {any} V */
function globe(V) {
  V.region([[-1.5, -1.45], [1.5, -1.45], [1.5, 1.45], [-1.5, 1.45]], { fill: 'var(--inset)', stroke: paint('line') }); const ring = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: 61 }, (_, i) => flat(ball(90, a + ((b - a) * i) / 60)));
  V.path(Array.from({ length: 121 }, (_, i) => /** @type {Pt} */ ([Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)])), { stroke: paint('mute'), 'stroke-width': 1.5 }); V.path(ring(-60, 120), { stroke: paint('mute'), 'stroke-width': 1 }); V.path(ring(120, 300), { stroke: paint('mute'), 'stroke-width': 1, 'stroke-dasharray': '3 4' });
  for (const [z, s] of /** @type {[Pt, string][]} */ ([[[0, 1.2], '|0⟩'], [[0, -1.2], '|1⟩'], [[-1.16, -0.72], '|+⟩'], [[1.16, 0.72], '|−⟩'], [[1.27, -0.25], '|i⟩'], [[-1.27, 0.25], '|−i⟩']])) V.small(z, s, 0, 5);
  for (const [a, b] of /** @type {[Pt, Pt][]} */ ([[flat([1, 0, 0]), [-0.98, -0.6]], [flat([-1, 0, 0]), [0.98, 0.6]]])) V.path([a, b], { stroke: paint('line'), 'stroke-width': 1 });
  for (const v of /** @type {V3[]} */ ([[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]])) V.dot(flat(v), 3, 'mute');
}

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // One qubit on its sphere.
  sphere: {
    height: 290, last: 238,
    desc: 'A sphere. At the top is the state 0, at the bottom the state 1. The yellow point is the state of the qubit.',
    draw(fig) {
      const V = view(fig, 145, 140, 86, [0, 0], 1.5, 1.45), s = ['a', 'p'].map((x, i) => fig.control(`sp-${x}`, [90, 0][i])), o = ['a', 'p'].map((x) => fig.control(`sp-${x}-v`)), a = () => +s[0].value, p = () => +s[1].value, p0 = () => cos(a() / 2) ** 2, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = `${a()}°`; o[1].textContent = `${p()}°`; globe(V); const v = ball(a(), p()), z = flat(v), f = front(v); V.path([[0, 0], z], { stroke: paint('yellow'), 'stroke-width': 3, ...(f ? {} : { 'stroke-dasharray': '4 4' }) }); V.dot(z, 7, 'yellow');
        const l = lines(fig, 312), pole = a() === 0 || a() === 180; l(46, `length of α: ${num(cos(a() / 2), 3)}`, bold('blue')); l(70, `length of β: ${num(sin(a() / 2), 3)}`, bold('green')); l(94, pole ? 'φ does not matter here' : `angle from α to β: ${p()}°`); l(142, `chance of 0: ${num(100 * p0(), 1)} %`, bold('blue')); l(166, `chance of 1: ${num(100 - 100 * p0(), 1)} %`, bold('green')); l(214, 'dashed: on the back side'); l(238, f ? 'the point is on the front side' : 'the point is on the back side');
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [a(), p()],
        targets: [
          { goal: 'Find a state for which the chance of $0$ is exactly $\\frac14$.', setup: start(90, 0), check: () => near(p0(), 0.25) || `the chance is $${tex(p0(), 3)}$.`, hint: 'The chance is the square of the length of $\\alpha$. So this length must be $\\frac12$.', why: 'For $\\theta=120^\\circ$ we get $\\cos^260^\\circ=\\frac14$. The angle in the qubit is half of the angle on the sphere.' },
          { goal: 'Find the state $\\frac1{\\sqrt2}(|0\\rangle+i|1\\rangle)$. Its name in the figure is $|i\\rangle$.', setup: start(60, 0), check: () => (a() !== 90 ? 'the lengths of $\\alpha$ and $\\beta$ are different.' : p() === 90 || `the angle from $\\alpha$ to $\\beta$ is $${p()}^\\circ$.`), hint: 'The number $i$ has the length $1$ and the angle $90^\\circ$.', why: 'Both lengths are $\\frac1{\\sqrt2}$, and the angle is $90^\\circ$. The point lies on the equator, a quarter round from $|+\\rangle$.' },
          { goal: 'Stay at $\\theta=90^\\circ$. Change the chance of $0$ by moving $\\varphi$ only.', setup: start(90, 45), impossible: true, check: () => (a() !== 90 ? 'you have moved $\\theta$.' : !near(p0(), 0.5) || 'the chance is still $\\frac12$.'), why: 'The chance depends on the lengths only. But the angle $\\varphi$ is still a real property of the qubit. The gates of the next section make it visible.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four gates as turns of the sphere.
  gates: {
    height: 290, last: 238,
    desc: 'The same sphere. Each gate turns it. The green path shows the last turn, and the yellow point is the state after it.',
    draw(fig) {
      const V = view(fig, 145, 140, 86, [0, 0], 1.5, 1.45), NAME = /** @type {[string, V3][]} */ ([['|0⟩', [0, 0, 1]], ['|1⟩', [0, 0, -1]], ['|+⟩', [1, 0, 0]], ['|−⟩', [-1, 0, 0]], ['|i⟩', [0, 1, 0]], ['|−i⟩', [0, -1, 0]]]), same = (/** @type {V3} */ a, /** @type {V3} */ b) => a.every((x, i) => near(x, b[i], 1e-6)); let word = '', v = /** @type {V3} */ ([0, 0, 1]), old = v; const at = (/** @type {number} */ i) => same(v, NAME[i][1]), change = () => { goals.update(); draw(); };
      fig.press('ga-g', (/** @type {string} */ g) => { if (g === 'new') { word = ''; v = old = [0, 0, 1]; } else { old = v; v = gate(g, v); word += g; } change(); });
      function draw() {
        fig.clear(); globe(V); const g = word.at(-1); if (g && !same(old, v)) V.path(Array.from({ length: 41 }, (_, i) => flat(gate(g, old, i / 40))), { stroke: paint('green'), 'stroke-width': 3 }); const z = flat(v); V.path([[0, 0], z], { stroke: paint('yellow'), 'stroke-width': 3, ...(front(v) ? {} : { 'stroke-dasharray': '4 4' }) }); V.dot(z, 7, 'yellow');
        const l = lines(fig, 312), n = NAME.find((x) => same(v, x[1])); l(46, word ? `gates: ${word.length > 10 ? '… ' : ''}${[...word.slice(-10)].join(' ')}` : 'no gate yet', bold('green')); l(94, `state: ${n ? n[0] : 'without a name'}`, bold('yellow')); l(118, `chance of 0: ${num(50 + 50 * v[2], 1)} %`); l(166, g && same(old, v) ? `${g} leaves this state alone` : g ? 'green: the last turn' : 'press a gate'); l(214, 'dashed: on the back side'); l(238, front(v) ? 'the point is on the front side' : 'the point is on the back side');
      }
      const start = (/** @type {string} */ w) => () => { word = w; v = [0, 0, 1]; old = v; for (const g of w) { old = v; v = gate(g, v); } };
      const goals = fig.goals({
        state: () => word,
        targets: [
          { goal: 'Go from $|0\\rangle$ to $|1\\rangle$ without the gate $X$.', setup: start(''), check: () => (word.includes('X') ? 'you have used $X$. Start again.' : at(1) || 'you are not at $|1\\rangle$.'), hint: 'First go to the equator with $H$.', why: 'For example $H$, $Z$, $H$. The gate $Z$ only changes a sign, and no measurement of $0$ and $1$ sees it. But the second $H$ makes it visible.' },
          { goal: 'Go from $|0\\rangle$ to $|i\\rangle$.', setup: start(''), check: () => at(4) || 'you are not at $|i\\rangle$.', hint: '$T$ turns by $45^\\circ$ round the vertical axis.', why: 'After $H$ the state is on the equator. Two turns by $45^\\circ$ bring it to $|i\\rangle$.' },
          { goal: 'Go from $|0\\rangle$ to $|i\\rangle$ without the gate $T$.', setup: start(''), impossible: true, check: () => (word.includes('T') ? 'you have used $T$. Start again.' : at(4) || 'you are not at $|i\\rangle$.'), why: '$X$, $Z$ and $H$ move the four states $|0\\rangle,|1\\rangle,|+\\rangle,|-\\rangle$ among themselves. In numbers: their matrices are real, so from $|0\\rangle$ no $i$ can appear.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four amplitudes of two qubits.
  pair: {
    height: 290, last: 238,
    desc: 'A table with two rows and two columns. The row is the value of the first qubit, the column that of the second one. The number in a cell is the amplitude, before it is divided by the length.',
    draw(fig) {
      const V = view(fig, 145, 140, 56, [0, 0], 2.3, 2.1); let m = [1, 0, 0, 1]; const len = () => m.reduce((s, x) => s + x * x, 0), some = () => m.filter((x) => x).length, change = () => { goals.update(); draw(); }, C = (/** @type {number} */ i) => /** @type {Pt} */ ([i % 2 ? 1.25 : -0.25, i < 2 ? 0.55 : -0.95]);
      function draw() {
        fig.clear(); V.region([[-2.3, -2.1], [2.3, -2.1], [2.3, 2.1], [-2.3, 2.1]], { fill: 'var(--inset)', stroke: paint('line') }); V.small([0.5, 1.78], 'second qubit', 0, 5); for (const i of [0, 1]) { V.small([i ? 1.25 : -0.25, 1.45], String(i), 0, 5); V.small([-1.3, i ? -0.95 : 0.55], String(i), 0, 5); } V.small([-1.75, 1.45], 'first', 0, 5);
        m.forEach((x, i) => { const [a, b] = C(i), c = x > 0 ? 'blue' : x < 0 ? 'orange' : 'line', Q = /** @type {Pt[]} */ ([[a - 0.68, b - 0.68], [a + 0.68, b - 0.68], [a + 0.68, b + 0.68], [a - 0.68, b + 0.68]]); V.region(Q, { fill: x ? wash(c, 22) : 'var(--panel)', stroke: paint(c), 'stroke-width': 1.5 }); V.P.text(V.at([a, b]), num(x), { ...THICK, fill: paint('ink') }, 0, 5); V.P.tap(`m${i}`, `amplitude of ${i >> 1}${i % 2}, ${x}`, x !== 0, Q, () => { do m[i] = m[i] === 1 ? -1 : m[i] === -1 ? 0 : 1; while (!len()); change(); }); });
        const l = lines(fig, 312), c = tangle(m), q = m[0] * m[3] - m[1] * m[2]; l(46, `ad − bc = ${num(q)}`, bold('blue')); l(70, `divide all numbers by ${near(Math.sqrt(len()), Math.round(Math.sqrt(len()))) ? Math.sqrt(len()) : `√${len()}`}`); l(118, `entanglement: ${num(c, 3)}`, bold(c ? 'green' : 'pink')); l(142, c > 1 - 1e-9 ? 'the strongest possible' : c ? 'entangled' : 'not entangled', bold(c ? 'green' : 'pink')); l(190, 'press a number to change it:'); l(214, '1, −1, 0, 1, …'); l(238, 'not all can be 0');
      }
      const start = (/** @type {number[]} */ a) => () => { m = [...a]; };
      const goals = fig.goals({
        state: () => m,
        targets: [
          { goal: 'Find a state that is not entangled, although none of the four numbers is $0$.', setup: start([1, 0, 0, 1]), check: () => (some() < 4 ? 'at least one number is $0$.' : tangle(m) === 0 || 'this state is entangled.'), hint: 'Try equal numbers.', why: 'With $1,1,1,1$ the state is $|+\\rangle|+\\rangle$: each qubit has its own state. The rule is $ad=bc$.' },
          { goal: 'Find a state with the entanglement $1$ in which none of the four numbers is $0$.', setup: start([1, 1, 1, 1]), check: () => (some() < 4 ? 'at least one number is $0$.' : tangle(m) > 1 - 1e-9 || 'the entanglement is $0$.'), hint: 'Now $ad$ and $bc$ must have different signs.', why: 'One sign is enough. This state is as strongly entangled as $\\frac1{\\sqrt2}(|00\\rangle+|11\\rangle)$. A gate on one of the two qubits turns one state into the other.' },
          { goal: 'Find a state with the entanglement $1$ in which exactly one of the four numbers is $0$.', setup: start([1, 1, 0, 1]), impossible: true, check: () => (some() !== 3 ? `$${4 - some()}$ of the numbers are $0$.` : tangle(m) > 1 - 1e-9 || `the entanglement is $${tex(tangle(m), 3)}$.`), why: 'With three numbers $\\pm1$ one of the products $ad$, $bc$ is $0$ and the other one is $\\pm1$. So the entanglement is $\\frac23$. Also with other numbers it cannot be $1$: then both rows would have the same length and stand at right angles, and with one $0$ this gives a second $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A superposition and a coin.
  boxes: {
    height: 324,
    desc: 'Four bars. The two on the left are the chances of the results plus 1 and minus 1 for the first box, the two on the right those for the second box.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-0.7, 6], [-0.46, 1.45], 46, 20), s = fig.control('bo-f', 30), o = fig.control('bo-f-v'), f = () => +s.value, p = () => (1 + sin(f())) / 2, change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = `${f()}°`; C.frame([], [0.5, 1]); C.line([[-0.6, 0], [6, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const bar = (/** @type {number} */ x, /** @type {number} */ h, /** @type {string} */ c, /** @type {string} */ t) => { if (h > 1e-9) C.line([[x, 0], [x, h]], { stroke: paint(c), 'stroke-width': 24, 'stroke-linecap': 'butt' }); C.small([x, -0.46], t, 0, -8); }; bar(1, p(), 'blue', '+1'); bar(2, 1 - p(), 'blue', '−1'); bar(4, 0.5, 'orange', '+1'); bar(5, 0.5, 'orange', '−1'); C.names('', 'chance', [0, 0.5, 1]); C.small([1.5, 1.45], 'box 1', 0, 16); C.small([4.5, 1.45], 'box 2', 0, 16);
        fig.write(290, 258, `box 1, always |+⟩: ${num(100 * p(), 1)} % and ${num(100 - 100 * p(), 1)} %`, mid('blue')); fig.write(290, 282, 'box 2, |0⟩ or |1⟩: 50 % and 50 %', mid('orange')); fig.write(290, 306, near(p(), 0.5) ? 'this measurement sees no difference' : 'this measurement sees a difference', mid(near(p(), 0.5) ? 'pink' : 'green'));
      }
      const start = (/** @type {number} */ x) => () => { s.value = x; };
      const goals = fig.goals({
        state: () => f(),
        targets: [
          { goal: 'Find a measurement that cannot tell the two boxes apart.', setup: start(30), check: () => near(p(), 0.5) || 'the bars are different.', hint: 'Ask only for $0$ or $1$. This is the direction of the poles.', why: 'If we measure $0$ and $1$, both boxes give each result half of the time. So the chances of $0$ and $1$ do not describe the state completely.' },
          { goal: 'Find the measurement that tells the boxes apart as well as possible.', setup: start(0), check: () => near(p(), 1) || 'the first box does not yet give always the same result.', hint: 'In which direction does the state $|+\\rangle$ point?', why: 'At $90^\\circ$ the first box gives $+1$ every time, and the second one only half of the time. One result $-1$ proves that it was the second box.' },
          { goal: 'Find a measurement for which the second box does not give $50\\,\\%$ and $50\\,\\%$.', setup: start(60), impossible: true, check: () => 'the orange bars are equal, as always.', why: 'The two states $|0\\rangle$ and $|1\\rangle$ lie opposite each other on the sphere. What one of them adds to the chance of $+1$, the other one takes away. The coin has no direction at all.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Joint results for the singlet.
  joint: {
    height: 290, last: 238,
    desc: 'A square with the area 1. Its left half stands for the pairs for which Alice gets plus 1, the right half for minus 1. In each half the green part stands for equal results and the pink part for opposite results.',
    draw(fig) {
      const V = view(fig, 145, 140, 200, [0, 0], 0.65, 0.58), s = ['a', 'b'].map((x, i) => fig.control(`jo-${x}`, [0, 60][i])), o = ['a', 'b'].map((x) => fig.control(`jo-${x}-v`)), a = () => +s[0].value, b = () => +s[1].value, p = () => (1 + mean(a() - b())) / 2, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = `${a()}°`; o[1].textContent = `${b()}°`; V.region([[-0.65, -0.58], [0.65, -0.58], [0.65, 0.58], [-0.65, 0.58]], { fill: 'var(--inset)', stroke: paint('line') }); const y0 = -0.42, h = 0.84, q = p(); for (const [x0, x1, r] of /** @type {[number, number, number][]} */ ([[-0.45, 0, 1], [0, 0.45, -1]])) for (const [u, w, c, t] of /** @type {[number, number, string, number][]} */ ([[0, q, 'green', r], [q, 1, 'pink', -r]])) if (w - u > 1e-9) { V.region([[x0, y0 + h * u], [x1, y0 + h * u], [x1, y0 + h * w], [x0, y0 + h * w]], { fill: wash(c, 25), stroke: paint(c), 'stroke-width': 1.5 }); if (w - u > 0.12) V.P.text(V.at([(x0 + x1) / 2, y0 + (h * (u + w)) / 2]), `Bob ${t > 0 ? '+1' : '−1'}`, { ...THICK, fill: paint('ink') }, 0, 5); }
        V.small([-0.225, 0.5], 'Alice +1', 0, 5); V.small([0.225, 0.5], 'Alice −1', 0, 5); const l = lines(fig, 312); l(46, `equal results: ${num(100 * q, 1)} %`, bold('green')); l(70, `opposite results: ${num(100 - 100 * q, 1)} %`, bold('pink')); l(118, `mean E of the product: ${num(2 * q - 1, 3)}`, bold('ink')); l(166, 'Alice alone, +1: 50 %'); l(190, 'Bob alone, +1: 50 %'); l(238, `angle between them: ${Math.abs(a() - b())}°`);
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Choose the directions so that the two results are always opposite.', setup: start(30, 90), check: () => near(p(), 0) || `the results are equal in $${tex(100 * p(), 1)}\\,\\%$ of all pairs.`, hint: 'How do the results agree if both measure in the same direction?', why: 'Equal directions give opposite results, for each direction. No matter which direction they agree on!' },
          { goal: 'Alice measures at $30^\\circ$. Turn Bob until the results are equal for three pairs out of four.', setup: start(30, 30), check: () => (a() !== 30 ? 'Alice has moved.' : near(p(), 0.75) || `they are equal in $${tex(100 * p(), 1)}\\,\\%$ of all pairs.`), hint: 'The chance is $\\frac{1-\\cos\\theta}2$ with the angle $\\theta$ between the directions, as we see below.', why: 'Now $\\cos\\theta=-\\frac12$, so the angle is $120^\\circ$, and Bob measures at $150^\\circ$.' },
          { goal: 'Turn Bob until Alice gets $+1$ for more than half of all pairs.', setup: start(0, 45), impossible: true, check: () => 'the left half of the square is still one half.', why: 'Bob changes how the two lists fit together, but not Alice’s own list. She cannot see what he does, before she compares her list with his. So nothing is sent.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four results fixed in advance.
  table: {
    height: 290, last: 238,
    desc: 'A table. The two numbers on the left are the results that Alice would get, the two at the top those of Bob. The cells contain the products.',
    draw(fig) {
      const V = view(fig, 145, 140, 56, [0, 0], 2.3, 2.1); let t = [1, -1, 1, 1]; const Q = (/** @type {number} */ x, /** @type {number} */ y, r = 0.6) => /** @type {Pt[]} */ ([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]), prod = () => [t[0] * t[2], t[0] * t[3], t[1] * t[2], t[1] * t[3]], S = () => { const p = prod(); return p[0] + p[1] + p[2] - p[3]; }, good = () => prod().filter((x, i) => (i === 3 ? -x : x) > 0).length, change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); V.region([[-2.3, -2.1], [2.3, -2.1], [2.3, 2.1], [-2.3, 2.1]], { fill: 'var(--inset)', stroke: paint('line') }); const P = prod(), pos = /** @type {Pt[]} */ ([[-1.15, -0.1], [-1.15, -1.4], [0.15, 1.2], [1.45, 1.2]]);
        t.forEach((x, i) => { const [a, b] = pos[i], c = i < 2 ? 'yellow' : 'blue'; V.region(Q(a, b, 0.5), { fill: wash(c, 20), stroke: paint(c), 'stroke-width': 1.5 }); V.P.text(V.at([a, b]), x > 0 ? '+1' : '−1', { ...THICK, fill: paint('ink') }, 0, 5); V.P.tap(`t${i}`, `${['first result of Alice', 'second result of Alice', 'first result of Bob', 'second result of Bob'][i]}, ${x}`, x > 0, Q(a, b, 0.5), () => { t[i] = -t[i]; change(); }); V.small(i < 2 ? [-1.95, b] : [a, 1.9], ['A₀', 'A₁', 'B₀', 'B₁'][i], 0, 5); });
        P.forEach((x, i) => { const ok = (i === 3 ? -x : x) > 0, a = i % 2 ? 1.45 : 0.15, b = i < 2 ? -0.1 : -1.4; V.region(Q(a, b), { fill: wash(ok ? 'green' : 'pink', 20), stroke: paint(ok ? 'green' : 'pink'), 'stroke-width': 1.5 }); V.P.text(V.at([a, b]), x > 0 ? '+1' : '−1', { ...THICK, fill: paint('ink') }, 0, 5); });
        const l = lines(fig, 312), g = (/** @type {number} */ x) => (x > 0 ? '1' : '(−1)'); l(46, `S = ${P.slice(0, 3).map(g).join(' + ')} − ${g(P[3])}`); l(70, `S = ${num(S())}`, bold('green')); l(118, 'green: adds 1 to S', bold('green')); l(142, 'pink: takes 1 from S', bold('pink')); l(190, 'yellow: Alice, blue: Bob'); l(214, 'press a yellow or blue number'); l(238, 'to change its sign');
      }
      const start = (/** @type {number[]} */ a) => () => { t = [...a]; };
      const goals = fig.goals({
        state: () => t,
        targets: [
          { goal: 'Change the results until $S=2$.', setup: start([1, 1, -1, -1]), check: () => S() === 2 || `now $S=${S()}$.`, hint: 'Three cells must be green.', why: 'Eight of the $16$ tables have $S=2$, and the other eight have $S=-2$.' },
          { goal: 'Make only the cell at the bottom on the right pink.', setup: start([1, -1, 1, 1]), check: () => { const p = prod(); return (p[0] === 1 && p[1] === 1 && p[2] === 1 && p[3] === 1) || `$${good()}$ cells are green.`; }, hint: 'The other three products must be $+1$. What follows for the fourth one?', why: 'If $A_0B_0$, $A_0B_1$ and $A_1B_0$ are $+1$, then all four numbers are equal, and $A_1B_1$ is $+1$, too. But then it takes $1$ away.' },
          { goal: 'Make all four cells green.', setup: start([1, 1, 1, 1]), impossible: true, check: () => good() === 4 || `$${good()}$ cells are green.`, why: 'The product of all four cells is $A_0^2A_1^2B_0^2B_1^2=1$. For four green cells it would be $1\\cdot1\\cdot1\\cdot(-1)=-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four directions for the singlet.
  angles: {
    height: 290, last: 238,
    desc: 'Four arrows from one point. The yellow ones are the two directions of Alice, the blue ones those of Bob.',
    draw(fig) {
      const V = view(fig, 145, 140, 50, [0, 0], 2.6, 2.6), s = ['a', 'b', 'c'].map((x, i) => fig.control(`an-${x}`, [90, 225, 210][i])), o = ['a', 'b', 'c'].map((x) => fig.control(`an-${x}-v`)), t = () => [0, ...s.map((/** @type {any} */ i) => +i.value)], S = () => chsh(t()), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); s.forEach((/** @type {any} */ i, /** @type {number} */ k) => { o[k].textContent = `${i.value}°`; }); V.region([[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]], { fill: 'var(--inset)', stroke: paint('line') }); const d = t(), dir = (/** @type {number} */ a, /** @type {number} */ r) => /** @type {Pt} */ ([r * sin(a), r * cos(a)]); d.forEach((a, i) => { V.arrow([0, 0], dir(a, 1), i < 2 ? 'yellow' : 'blue'); }); d.forEach((a, i) => V.name(dir(a, 1.3 + 0.36 * i), ['a₀', 'a₁', 'b₀', 'b₁'][i], i < 2 ? 'yellow' : 'blue', 0, 5));
        const l = lines(fig, 312), e = [mean(d[0] - d[2]), mean(d[0] - d[3]), mean(d[1] - d[2]), mean(d[1] - d[3])], q = S(); ['a₀ and b₀', 'a₀ and b₁', 'a₁ and b₀', 'a₁ and b₁'].forEach((n, i) => l(46 + 24 * i, `${n}: E = ${num(e[i], 3)}`)); l(166, `S = ${num(q, 3)}`, bold(Math.abs(q) > 2 + 1e-9 ? 'green' : 'pink')); l(190, Math.abs(q) > 2 + 1e-9 ? 'no tables can do this' : 'tables can do this, too', bold(Math.abs(q) > 2 + 1e-9 ? 'green' : 'pink')); l(238, 'a₀ stays at 0°, straight up');
      }
      const start = (/** @type {number[]} */ a) => () => { a.forEach((x, i) => { s[i].value = x; }); };
      const goals = fig.goals({
        state: () => t(),
        targets: [
          { goal: 'Find directions for which $S$ is larger than $2$ or smaller than $-2$.', setup: start([90, 225, 210]), check: () => Math.abs(S()) > 2 + 1e-9 || `now $S=${tex(S(), 3)}$.`, hint: 'Turn $b_1$ away from $b_0$.', why: 'So the results of the singlet cannot come from tables that were fixed in advance. Experiments have confirmed this.' },
          { goal: 'Now let $a_1$ be equal to $a_0$. Find the largest $S$ that is then possible.', setup: start([0, 135, 45]), check: () => (t()[1] % 360 !== 0 ? 'the directions of Alice are different.' : near(S(), 2) || `now $S=${tex(S(), 3)}$.`), hint: 'Two of the four terms cancel. What is left?', why: 'Then $S=2E(a_0,b_0)$, and this is at most $2$. So a violation needs two different directions on each side.' },
          { goal: 'Find directions with $S=3$.', setup: start([90, 225, 135]), impossible: true, check: () => S() >= 3 - 1e-9 || `now $S=${tex(S(), 3)}$.`, why: 'The setting at the start has already the largest value, $2\\sqrt2=2.828\\dots$ The theorem below shows that no shared state and no measurement can give more.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Grover's search, half step by half step.
  search: {
    height: 324,
    desc: 'One bar for each box. The orange bar belongs to the box that we look for. The dashed line is the mean of all bars.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.2, 16.8], [-1.15, 1.6], 46, 14), s = fig.control('se-h', 0), o = fig.control('se-h-v'); let k = '16'; const n = () => +k, h = () => +s.value, a = () => search(n(), h()), p = (x = h()) => search(n(), x)[1] ** 2, change = () => { goals.update(); draw(); }, show = fig.choice('se-n', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o.textContent = h() % 2 ? `${h() > 1 ? (h() - 1) / 2 : ''}½` : String(h() / 2); C.frame([], [-1, 1]); C.line([[0.3, 0], [16.7, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const A = a(), m = A.reduce((x, y) => x + y, 0) / n(); A.forEach((y, i) => C.line([[i + 1, 0], [i + 1, near(y, 0) ? 0.01 : y]], { stroke: paint(i === 1 ? 'orange' : 'blue'), 'stroke-width': 9, 'stroke-linecap': 'butt' })); C.line([[0.3, m], [n() + 0.7, m]], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }); C.names('', 'amplitude', [-1, 0, 1]);
        fig.write(290, 258, `chance to find the orange box: ${num(100 * p(), 1)} %`, mid('orange')); fig.write(290, 282, h() === 0 ? 'at the start all bars are equal' : h() % 2 ? 'just now: the sign of orange has changed' : 'just now: all bars mirrored at their mean', mid('ink')); fig.write(290, 306, `yellow: the mean, ${num(m, 3)}`, mid('yellow'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; s.value = x; };
      const goals = fig.goals({
        state: () => [k, h()],
        targets: [
          { goal: 'Take $4$ boxes. Find the orange box with certainty.', setup: start('4', 0), check: () => (n() !== 4 ? 'this is another number of boxes.' : near(p(), 1) || `the chance is $${tex(100 * p(), 1)}\\,\\%$.`), hint: 'One whole step has two halves.', why: 'One step is enough. Without quantum theory one would have to open up to three boxes.' },
          { goal: 'Take $16$ boxes. Reach a chance of more than $95\\,\\%$.', setup: start('16', 0), check: () => (n() !== 16 ? 'this is another number of boxes.' : p() > 0.95 || `the chance is $${tex(100 * p(), 1)}\\,\\%$.`), hint: 'Each whole step makes the orange bar longer, but not for ever.', why: 'After three steps the chance is $96.1\\,\\%$. With a fourth step it becomes smaller again. So one must know when to stop.' },
          { goal: 'Take $16$ boxes and at least four steps. Find a better chance than after three steps.', setup: start('16', 8), impossible: true, check: () => (n() !== 16 ? 'this is another number of boxes.' : h() < 8 ? 'these are less than four steps.' : p() > p(6) + 1e-9 || `the chance is only $${tex(100 * p(), 1)}\\,\\%$.`), why: 'The state turns by the same angle in each step. After three steps it is almost at the goal, and then it turns away. Only after nine steps, outside the range of the slider, it comes close again from the other side, and then even a little closer.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The code with three qubits.
  code: {
    height: 290, last: 238,
    desc: 'Three squares, the qubits. A pink square is a qubit that an error has flipped. Between two neighbours stands the result of a check.',
    draw(fig) {
      const V = view(fig, 145, 140, 56, [0, 0], 2.3, 2.05); let f = [0, 0, 0]; const Q = (/** @type {number} */ x) => /** @type {Pt[]} */ ([[x - 0.5, -0.1], [x + 0.5, -0.1], [x + 0.5, 0.9], [x - 0.5, 0.9]]), after = () => { const b = blame(f); return f.map((x, i) => (i === b ? 1 - x : x)); }, sum = (/** @type {number[]} */ g) => g.reduce((a, b) => a + b, 0), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); V.region([[-2.3, -2.05], [2.3, -2.05], [2.3, 2.05], [-2.3, 2.05]], { fill: 'var(--inset)', stroke: paint('line') }); f.forEach((x, i) => { const u = 1.5 * (i - 1); V.region(Q(u), { fill: wash(x ? 'pink' : 'blue', 22), stroke: paint(x ? 'pink' : 'blue'), 'stroke-width': 1.5 }); V.P.text(V.at([u, 0.4]), x ? 'X' : '–', { ...THICK, fill: paint('ink') }, 0, 5); V.small([u, 1.3], `qubit ${i + 1}`, 0, 5); V.P.tap(`q${i + 1}`, `qubit ${i + 1}, ${x ? 'flipped' : 'not flipped'}`, x === 1, Q(u), () => { f[i] = 1 - f[i]; change(); }); });
        for (const i of [0, 1]) { const u = 1.5 * i - 0.75, d = f[i] !== f[i + 1]; V.path([[u - 0.6, -0.25], [u - 0.6, -0.5], [u + 0.6, -0.5], [u + 0.6, -0.25]], { stroke: paint(d ? 'yellow' : 'mute'), 'stroke-width': 2 }); V.name([u, -0.95], d ? 'different' : 'equal', d ? 'yellow' : 'ink', 0, 5); V.small([u, -1.45], `check ${i + 1}`, 0, 5); }
        const l = lines(fig, 312), w = f.join(''), v = f.map((x) => 1 - x).join(''), b = blame(f), g = after(); l(46, `state: α|${w}⟩ + β|${v}⟩`, bold('blue')); l(94, 'the checks say:'); l(118, b < 0 ? 'nothing to repair' : `flip qubit ${b + 1} back`, bold('yellow')); l(166, `then: α|${g.join('')}⟩ + β|${g.map((x) => 1 - x).join('')}⟩`, bold(sum(g) ? 'pink' : 'green')); l(190, sum(g) ? 'this is wrong' : 'this is the right state', bold(sum(g) ? 'pink' : 'green')); l(238, 'press a qubit to flip it');
      }
      const start = (/** @type {number[]} */ a) => () => { f = [...a]; };
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Flip one qubit so that both checks say “different”.', setup: start([0, 0, 0]), check: () => (sum(f) !== 1 ? `$${sum(f)}$ qubits are flipped.` : blame(f) === 1 || 'only one check says “different”.'), hint: 'Which qubit takes part in both checks?', why: 'It is the middle one. Each of the three single errors gives other results, so the checks tell us which qubit to repair. They say nothing about $\\alpha$ and $\\beta$.' },
          { goal: 'Find an error for which the repair makes it worse.', setup: start([1, 0, 0]), check: () => (sum(f) === 2 ? true : sum(f) === 3 ? 'here nothing is repaired at all.' : 'here the state is right in the end.'), hint: 'Flip more than one qubit.', why: 'With two flipped qubits the checks look as if only the third one were flipped. It is flipped as well, and in the end $\\alpha$ and $\\beta$ have changed places.' },
          { goal: 'Find an error with exactly two flipped qubits that is repaired correctly.', setup: start([1, 1, 0]), impossible: true, check: () => (sum(f) !== 2 ? `the number of flipped qubits is $${sum(f)}$.` : sum(after()) === 0 || 'the result is wrong.'), why: 'The checks only compare. So an error and its opposite, in which the other qubits are flipped, look the same. The repair always chooses the smaller one of the two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
