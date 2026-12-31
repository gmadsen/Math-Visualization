// ABOUTME: The figures of the page on gauge theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/gauge-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** By how many steps of 30 degrees an arrow turns from one corner to its neighbour. @param {string} k @param {Pt} a @param {Pt} b */
export const turn = (k, a, b) => (k === 'flat' ? b[0] - a[0] + b[1] - a[1] : a[0] * (b[1] - a[1]));
/** The turn along a whole path. @param {string} k @param {Pt[]} W */
export const along = (k, W) => W.slice(1).reduce((s, b, i) => s + turn(k, W[i], b), 0);
/** The product of two quaternions. @param {number[]} a @param {number[]} b */
export const times = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]].map((x) => x + 0);
export const inverse = (/** @type {number[]} */ q) => [q[0], -q[1], -q[2], -q[3]].map((x) => x + 0);
/** The turn by the angle t round the axis n. @param {number[]} n @param {number} t */
export const spin = (n, t) => [Math.cos(t / 2), ...n.map((x) => x * Math.sin(t / 2))];
export const move = (/** @type {number[]} */ q, /** @type {number[]} */ p) => times(times(q, [0, ...p]), inverse(q)).slice(1);
/** The angle in degrees that is left after the turns by a, b, −a, −b. @param {number[]} m the second axis @param {number} a @param {number} b */
export function defect(m, a, b) { const X = [1, 0, 0], q = times(spin(m, -b), times(spin(X, -a), times(spin(m, b), spin(X, a)))); return (2 * Math.atan2(Math.hypot(q[1], q[2], q[3]), Math.abs(q[0])) * 180) / Math.PI; }
/** The four edges of the square after the element h at the corner c: the edge into c and the edge out of c change. @param {number[][]} U @param {number} c @param {number[]} h */
export const regauge = (U, c, h) => U.map((u, i) => (i === c ? times(inverse(h), u) : i === (c + 3) % 4 ? times(u, h) : u));
export const LOOP = [[0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0], [0, 1, 0, 0]], UNIT = { i: [0, 1, 0, 0], j: [0, 0, 1, 0], k: [0, 0, 0, 1] };
export const around = (/** @type {number[][]} */ U) => U.reduce(times);
/** The name of one of the eight quaternions ±1, ±i, ±j, ±k. @param {number[]} q */
export const called = (q) => { const n = q.findIndex((x) => Math.abs(x) > 0.5); return (q[n] < 0 ? '−' : '') + ['1', 'i', 'j', 'k'][n]; };
/** The field f(r) = r^p / (r^p + s^p), and its action, in units of 8π². @param {number} p @param {number} s @param {number} t the logarithm of r to the base 2 */
export const profile = (p, s, t) => 1 / (1 + (s / 2 ** t) ** p);
export const density = (/** @type {number} */ p, /** @type {number} */ s, /** @type {number} */ t) => { const f = profile(p, s, t), g = f * (1 - f); return 3 * ((p * g) ** 2 / 2 + 2 * g * g); };
export const total = (/** @type {number} */ p) => p / 4 + 1 / p;
/** The signs of the four crossings if the first ring is above, and the linking number. */
export const SIGNS = [-1, 1, -1, 1];
export const linking = (/** @type {boolean[]} */ above) => above.reduce((s, a, i) => s + (a ? 1 : -1) * SIGNS[i], 0) / 2;
/** The length of the edge of a set of cells. @param {string[]} C */
export const edge = (C) => C.reduce((s, c) => { const [x, y] = c.split(',').map(Number); return s + [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !C.includes(`${x + a},${y + b}`)).length; }, 0);
/** Three forms on pairs of whole numbers. @type {Record<string, (z: Pt) => number>} */
export const FORM = { plus: ([x, y]) => x * x + y * y, minus: ([x, y]) => x * x - y * y, hyper: ([x, y]) => 2 * x * y };

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Carry an arrow over the corners of a grid.
  carry: {
    height: 290, last: 238,
    desc: 'A grid with four by four corners. A blue path runs from corner to corner. The orange arrow stands at the start and the yellow arrow, which was carried along the path, at the end.',
    draw(fig) {
      const V = view(fig, 145, 140, 58, [1.5, 1.5], 2.2, 1.98); let k = 'curved', W = /** @type {Pt[]} */ ([[0, 0]]), far = false; const change = () => { goals.update(); draw(); }, show = fig.choice('ca-k', () => k, (/** @type {string} */ v) => { k = v; W = [[0, 0]]; far = false; change(); }), end = () => /** @type {Pt} */ (W.at(-1)), n = () => along(k, W), home = () => W.length > 1 && end()[0] === 0 && end()[1] === 0, deg = () => ((n() % 12) + 12) % 12;
      const press = (/** @type {Pt} */ z) => { const e = end(); if (z[0] === e[0] && z[1] === e[1]) { W = [[0, 0]]; far = false; } else if (Math.abs(z[0] - e[0]) + Math.abs(z[1] - e[1]) === 1) { W = [...W, z]; far = false; } else far = true; change(); };
      function draw() {
        fig.clear(); show(); V.region([[-0.7, -0.48], [3.7, -0.48], [3.7, 3.48], [-0.7, 3.48]], { fill: 'var(--inset)', stroke: paint('line') }); for (let i = 0; i < 4; i++) { V.path([[i, 0], [i, 3]], { stroke: paint('line'), 'stroke-width': 1 }); V.path([[0, i], [3, i]], { stroke: paint('line'), 'stroke-width': 1 }); } V.path(W, { stroke: paint('blue'), 'stroke-width': 3 });
        for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const r = 0.3, on = end()[0] === x && end()[1] === y; V.dot([x, y], 4, 'mute'); V.P.tap(`${x}${y}`, `the corner ${x}, ${y}`, on, [[x - r - 1.5, y - r - 1.5], [x + r - 1.5, y - r - 1.5], [x + r - 1.5, y + r - 1.5], [x - r - 1.5, y + r - 1.5]], () => press([x, y])); }
        const v = (/** @type {number} */ s) => /** @type {Pt} */ ([0.42 * Math.cos((s * Math.PI) / 6), 0.42 * Math.sin((s * Math.PI) / 6)]); V.arrow([0, 0], v(0), 'orange'); V.arrow(end(), v(n()), 'yellow'); V.dot(end(), 5, 'yellow');
        const l = lines(fig, 312); l(46, `steps: ${W.length - 1}`, bold('blue')); l(70, `turned by ${num(30 * n())}°`, bold('yellow')); l(118, home() ? 'back at the start' : W.length === 1 ? 'the arrow is at the start' : 'not at the start', bold(home() ? 'green' : 'ink')); l(166, far ? 'this is not a neighbour' : 'press a corner beside the', bold(far ? 'pink' : 'ink')); l(190, far ? 'of the yellow point' : 'yellow point to go there', bold(far ? 'pink' : 'ink')); l(238, 'press the point: start again');
      }
      const start = (/** @type {string} */ a, /** @type {Pt[]} */ b = [[0, 0]]) => () => { k = a; W = [...b]; far = false; }, on = (/** @type {string} */ a) => (k === a ? '' : 'this is the other rule.');
      const goals = fig.goals({
        state: () => [k, W],
        targets: [
          { goal: 'Take rule B. Carry the arrow to the corner at the top on the right, so that it points to the left there.', setup: start('curved'), check: () => on('curved') || (end()[0] !== 3 || end()[1] !== 3 ? 'you are not at this corner.' : deg() === 6 || `the arrow is turned by $${30 * n()}^\\circ$.`), hint: 'Under rule B only steps upwards turn the arrow: by $30^\\circ$ times the number of the column, $0,1,2,3$ from the left.', why: 'Go up once in the columns 1, 2 and 3: $30+60+90=180$. Other short ways give other angles, from $0^\\circ$ to $270^\\circ$, and with detours still more are possible. The result depends on the way!' },
          { goal: 'Take rule B. Come back to the start with the arrow turned by $90^\\circ$.', setup: start('curved'), check: () => on('curved') || (!home() ? 'you are not back at the start.' : deg() === 3 || `the arrow is turned by $${30 * n()}^\\circ$.`), hint: 'Try a loop round one cell first. Then a larger one.', why: 'A loop turns the arrow by $30^\\circ$ for each cell inside, to the left if we go round to the left. So we need three cells (or nine, if we go round to the right). The turn of a loop is an area!' },
          { goal: 'Take rule A. Come back to the start with an arrow that points in another direction.', setup: start('flat', [[0, 0], [1, 0], [1, 1]]), impossible: true, check: () => on('flat') || (!home() ? 'you are not back at the start.' : deg() !== 0 || 'the arrow points as before.'), why: 'Under rule A the turn is $30^\\circ$ times (column plus row) of the place where we are. On a loop each step to the right is followed by a step to the left somewhere, and each step up by a step down.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four turns of a sphere.
  square: {
    height: 290, last: 238,
    desc: 'A sphere. A point is moved by four turns: by a round the first axis, by b round the second axis, back by a and back by b. The four arcs have different colours. The yellow point is the end.',
    draw(fig) {
      const V = view(fig, 145, 140, 92, [0, 0], 1.3, 1.25), s = ['a', 'b'].map((x, i) => fig.control(`sq-${x}`, [6, 6][i])), o = ['a', 'b'].map((x) => fig.control(`sq-${x}-v`)); let k = 'two'; const [a, b] = s.map((i) => () => (+i.value * Math.PI) / 36), change = () => { goals.update(); draw(); }, show = fig.choice('sq-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); for (const i of s) i.addEventListener('input', change);
      const Y = () => (k === 'two' ? [0, 1, 0] : [1, 0, 0]), D = () => defect(Y(), a(), b()), eye = (/** @type {number[]} */ p) => { const c = Math.cos(0.5), z = Math.sin(0.5), x = c * p[0] - z * p[1], y = z * p[0] + c * p[1]; return [-x, 0.94 * p[2] - 0.342 * y, 0.94 * y + 0.342 * p[2]]; }, flat = (/** @type {number[]} */ e) => /** @type {Pt} */ ([e[0], e[1]]);
      function draw() {
        fig.clear(); show(); s.forEach((i, j) => { o[j].textContent = `${5 * +i.value}°`; }); V.region([[-1.3, -1.25], [1.3, -1.25], [1.3, 1.25], [-1.3, 1.25]], { fill: 'var(--inset)', stroke: paint('line') }); V.path(Array.from({ length: 73 }, (_, i) => /** @type {Pt} */ ([Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)])), { stroke: paint('mute'), 'stroke-width': 1.5 });
        for (const y of [-0.5, 0, 0.5]) V.path(Array.from({ length: 37 }, (_, i) => { const t = (i * Math.PI) / 36, r = Math.sqrt(1 - y * y); return /** @type {Pt} */ ([-r * Math.cos(t), 0.94 * y - 0.34 * r * Math.sin(t)]); }), { stroke: paint('line'), 'stroke-width': 1 });
        let p = [0.35, 0.45, Math.sqrt(1 - 0.35 ** 2 - 0.45 ** 2)]; const first = flat(eye(p)); for (const [n, t, c] of /** @type {[number[], number, string][]} */ ([[[1, 0, 0], a(), 'blue'], [Y(), b(), 'green'], [[1, 0, 0], -a(), 'pink'], [Y(), -b(), 'orange']])) { const q = p, z = Array.from({ length: 25 }, (_, i) => eye(move(spin(n, (t * i) / 24), q))); for (let i = 0; i < 24; ) { const back = z[i][2] + z[i + 1][2] < 0; let j = i + 1; while (j < 24 && z[j][2] + z[j + 1][2] < 0 === back) j++; V.path(z.slice(i, j + 1).map(flat), { stroke: paint(c), 'stroke-width': back ? 1.5 : 3, 'stroke-dasharray': back ? '3 4' : 'none' }); i = j; } p = move(spin(n, t), q); }
        V.dot(first, 5, 'ink'); V.dot(flat(eye(p)), 7, 'yellow');
        const l = lines(fig, 312), d = D(); l(46, `1. turn by ${5 * +s[0].value}°`, bold('blue')); l(70, `2. turn by ${5 * +s[1].value}°`, bold('green')); l(94, '3. first turn back', bold('pink')); l(118, '4. second turn back', bold('orange')); l(166, `what is left: ${num(d)}°`, bold('yellow')); l(190, `a · b in degrees: ${num((a() * b() * 180) / Math.PI)}°`); l(214, 'white: start, yellow: end'); l(238, 'dashed: on the back side');
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x, /** @type {number} */ y) => () => { k = v; s[0].value = x; s[1].value = y; }, on = (/** @type {string} */ v) => (k === v ? '' : 'these are the other axes.');
      const goals = fig.goals({
        state: () => [k, a(), b()],
        targets: [
          { goal: 'Two different axes: choose the angles so that a turn by exactly $120^\\circ$ is left.', setup: start('two', 6, 6), check: () => on('two') || near(D(), 120, 1e-6) || `a turn by $${tex(D())}^\\circ$ is left.`, hint: 'Try the largest angles.', why: 'For two turns by $90^\\circ$ a turn by $120^\\circ$ is left. It moves three axes of a cube in a circle. For large angles the product $ab$ is no good rule: it would give $141^\\circ$.' },
          { goal: 'Two different axes: take two equal angles, not $0$, so that less than half a degree is left.', setup: start('two', 6, 6), check: () => on('two') || (s[0].value !== s[1].value && +s[0].value !== +s[1].value ? 'the angles are not equal.' : !a() ? 'the angles are $0$.' : D() < 0.5 || `$${tex(D())}^\\circ$ are left.`), hint: 'If both angles are halved, only about a quarter is left.', why: 'For $5^\\circ$ and $5^\\circ$ about $0.44^\\circ$ are left, very near to $ab$. For small squares the rest is proportional to the <em>area</em>.' },
          { goal: 'The same axis twice: choose the angles so that something is left.', setup: start('one', 10, 8), impossible: true, check: () => on('one') || D() > 1e-6 || 'nothing is left.', why: 'Turns round one axis can be done in any order. So the first turn and its way back cancel, and the second one as well.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Change the frames at the corners of a square.
  regauge: {
    height: 290, last: 238,
    desc: 'A square with the corners 1 to 4. On each edge stands one of the matrices plus or minus 1, i, j, k. Pressing a corner changes the frame there and the two edges beside it.',
    draw(fig) {
      const V = view(fig, 145, 140, 58, [0, 0], 2.2, 1.98), at = (/** @type {number} */ c) => /** @type {Pt} */ ([[-1.3, 1.2], [1.3, 1.2], [1.3, -1.2], [-1.3, -1.2]][c]); let U = LOOP.map((u) => [...u]), h = 'i'; const change = () => { goals.update(); draw(); }, show = fig.choice('re-h', () => h, (/** @type {string} */ v) => { h = v; change(); });
      function draw() {
        fig.clear(); show(); V.region([[-2.2, -1.98], [2.2, -1.98], [2.2, 1.98], [-2.2, 1.98]], { fill: 'var(--inset)', stroke: paint('line') });
        U.forEach((u, c) => { const a = at(c), b = at((c + 1) % 4), d = /** @type {Pt} */ ([Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]), one = called(u) === '1'; V.arrow([a[0] + 0.45 * d[0], a[1] + 0.45 * d[1]], [b[0] - a[0] - 0.9 * d[0], b[1] - a[1] - 0.9 * d[1]], one ? 'green' : 'mute'); V.name([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], called(u), one ? 'green' : 'blue', d[1] ? (c === 1 ? 22 : -22) : 0, d[1] ? 5 : c === 0 ? -14 : 24); });
        for (let c = 0; c < 4; c++) { const [x, y] = at(c), r = 0.36, box = /** @type {Pt[]} */ ([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]); V.region(box, { fill: 'var(--panel)', stroke: paint('yellow'), 'stroke-width': 2 }); V.P.tap(`c${c + 1}`, `the corner ${c + 1}`, false, box, () => { U = regauge(U, c, UNIT[/** @type {'i'} */ (h)]); change(); }); V.P.text(at(c), String(c + 1), { ...THICK, fill: paint('ink') }, 0, 5); }
        const l = lines(fig, 312), p = around(U); l(46, 'the way 1, 2, 3, 4, 1:'); l(70, `${U.map((u) => (called(u).length > 1 ? `(${called(u)})` : called(u))).join(' · ')} = ${called(p)}`, bold('blue')); l(118, `trace: ${num(2 * p[0])}`, bold('yellow')); l(142, `edges with 1: ${U.filter((u) => called(u) === '1').length}`, bold('green')); l(190, 'press a corner to change'); l(214, `the frame there by ${h}`); l(238, 'four times the same: as before');
      }
      const start = (/** @type {number[][]} */ u = LOOP) => () => { U = u.map((x) => [...x]); h = 'i'; }, ones = () => U.filter((u) => called(u) === '1').length;
      const goals = fig.goals({
        state: () => U,
        targets: [
          { goal: 'Change the frames so that three edges carry the matrix $1$.', setup: start(), check: () => ones() >= 3 || `$${ones()}$ ${ones() === 1 ? 'edge carries' : 'edges carry'} the matrix $1$.`, hint: 'Begin with the edge from 1 to 2 and press only the corner 2. Then go on to the corner 3.', why: 'We can go from corner to corner and choose each frame so that the edge behind us becomes $1$. Only the last edge is not free. It now carries the whole loop.' },
          { goal: 'Change the frames so that the product of the whole way is $-i$ and not $i$.', setup: start(), check: () => called(around(U)) === '−i' || `the product is $${called(around(U)).replace('−', '-')}$.`, hint: 'Which corner is both the start and the end of the way?', why: 'Only the corner 1 matters. With $h=j$ the product becomes $j^{-1}\\,i\\,j=-i$. The matrix is another one, but its trace is still $0$.' },
          { goal: 'Change the frames so that all four edges carry the matrix $1$.', setup: start(), impossible: true, check: () => ones() === 4 || `$${ones()}$ ${ones() === 1 ? 'edge carries' : 'edges carry'} the matrix $1$.`, why: 'Then the product would be $1$, with the trace $2$. But no change of frames changes the trace, and it is $0$. So this loop has something real in it, which no choice can remove.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Fields with the charge 1 on the space of dimension four.
  knot: {
    height: 324,
    desc: 'To the right the distance r from the centre, in powers of two. The orange curve is the function f, which goes from 0 to 1. The blue area is the action of the field.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-5, 5], [-0.5, 1.5], 46, 20), s = ['p', 's'].map((k, i) => fig.control(`kn-${k}`, [6, 3][i])), o = ['p', 's'].map((k) => fig.control(`kn-${k}-v`)), p = () => +s[0].value / 2, e = () => +s[1].value - 3, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change); const size = () => ['1/4', '1/2', '1', '2', '4', '8'][e() + 2];
      function draw() {
        fig.clear(); o[0].textContent = num(p()); o[1].textContent = size(); C.frame([-4, -2, 0, 2, 4], [0, 1]); /** @type {Pt[]} */ const z = Array.from({ length: 201 }, (_, i) => { const t = -5 + i / 20; return [t, density(p(), 2 ** e(), t) * 0.7]; }); C.line([[-5, 0], ...z, [5, 0]], { close: 1, fill: wash('blue', 30), stroke: paint('blue'), 'stroke-width': 1.5 }); C.graph((t) => profile(p(), 2 ** e(), t), { stroke: paint('orange'), 'stroke-width': 3 }); C.names('', 'f', [1]); for (const [t, n] of /** @type {[number, string][]} */ ([[-4, '1/16'], [-2, '1/4'], [0, 'r = 1'], [2, '4'], [4, '16']])) C.small([t, -0.5], n, 0, -8);
        fig.write(290, 258, 'orange: f grows from 0 to 1, charge 1', mid('orange')); fig.write(290, 282, `action (blue area): ${num(total(p()), 4)} · 8π²`, mid('blue')); fig.write(290, 306, near(p(), 2) ? 'the field satisfies F = ± ∗F' : 'the field does not satisfy F = ± ∗F', mid(near(p(), 2) ? 'green' : 'pink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { s[0].value = a; s[1].value = b; };
      const goals = fig.goals({
        state: () => [p(), e()],
        targets: [
          { goal: 'Take the size $1$. Choose the steepness $p$ so that the action is as small as possible.', setup: start(7, 3), check: () => (e() !== 0 ? 'this is another size.' : p() === 2 || `the action is $${tex(total(p()), 4)}\\cdot8\\pi^2$, and less is possible.`), hint: 'A steep curve and a flat curve both cost more.', why: 'For $p=2$ the action is exactly $8\\pi^2$, and $f=\\frac{r^2}{r^2+1}$. This field is the <em>instanton</em> of Belavin, Polyakov, Schwartz and Tyupkin.' },
          { goal: 'Make the field as narrow as you can, still with the smallest action.', setup: start(5, 3), check: () => (p() !== 2 ? 'the action can be smaller.' : e() === -2 || 'a smaller size is possible.'), hint: 'What does the size do to the blue area?', why: 'The size $\\frac14$ has the same action $8\\pi^2$ as every other size. In dimension four the action does not feel a change of scale. So there are instantons of all sizes, and they can shrink to a point.' },
          { goal: 'Find a field of this kind with an action below $8\\pi^2$.', setup: start(3, 2), impossible: true, check: () => total(p()) < 1 - 1e-9 || `the action is $${tex(total(p()), 4)}\\cdot8\\pi^2$.`, why: 'Here the action is $\\bigl(\\frac p4+\\frac1p\\bigr)8\\pi^2$. It is $8\\pi^2$ plus the square $\\frac{(p-2)^2}{4p}\\,8\\pi^2$. The theorem below says it for all fields with the charge $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two rings with four crossings.
  rings: {
    height: 290, last: 190,
    desc: 'Two closed curves, a wide blue one and a tall orange one, cross at four places. At each crossing one of them is above. Pressing a crossing changes this. Beside each crossing stands its sign.',
    draw(fig) {
      const V = view(fig, 145, 140, 58, [0, 0], 2.2, 1.98), A = 1.9, B = 0.95, c = (A * B) / Math.hypot(A, B), X = /** @type {Pt[]} */ ([[c, c], [-c, c], [-c, -c], [c, -c]]); let up = [true, true, true, true]; const change = () => { goals.update(); draw(); }, el = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ s, /** @type {number} */ t) => Array.from({ length: 49 }, (_, i) => { const w = s + ((t - s) * i) / 48; return /** @type {Pt} */ ([a * Math.cos(w), b * Math.sin(w)]); });
      const sign = (/** @type {number} */ i) => (up[i] ? 1 : -1) * SIGNS[i];
      function draw() {
        fig.clear(); V.region([[-2.2, -1.98], [2.2, -1.98], [2.2, 1.98], [-2.2, 1.98]], { fill: 'var(--inset)', stroke: paint('line') });
        // Each ring is drawn in four arcs that keep away from the crossings where it lies below.
        const ang = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ i) => { const [x, y] = X[((i % 4) + 4) % 4], w = Math.atan2(y / b, x / a); return w < 0 ? w + 2 * Math.PI : w; };
        for (const [a, b, col, own] of /** @type {[number, number, string, boolean][]} */ ([[A, B, 'blue', true], [B, A, 'orange', false]])) for (let i = 0; i < 4; i++) { const s = ang(a, b, i), t = ang(a, b, i + 1) + (i === 3 ? 2 * Math.PI : 0), g = (/** @type {number} */ j, /** @type {number} */ w) => (up[((j % 4) + 4) % 4] === own ? 0 : 0.2 / Math.hypot(a * Math.sin(w), b * Math.cos(w))); V.path(el(a, b, s + g(i, s), t - g(i + 1, t)), { stroke: paint(col), 'stroke-width': 4 }); }
        V.arrow([0.12, B], [-0.24, 0], 'blue'); V.arrow([B, -0.12], [0, 0.24], 'orange');
        X.forEach(([x, y], i) => { const r = 0.4; V.P.tap(`x${i}`, `crossing ${i + 1}, ${up[i] ? 'blue' : 'orange'} is above`, up[i], [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], () => { up[i] = !up[i]; change(); }); V.name([x, y], sign(i) > 0 ? '+1' : '−1', sign(i) > 0 ? 'green' : 'pink', 26 * Math.sign(x), y > 0 ? -16 : 26); });
        const l = lines(fig, 312), k = linking(up); l(46, `signs: ${[0, 1, 2, 3].map((i) => (sign(i) > 0 ? '+1' : '−1')).join(', ')}`); l(70, `linking number: ${num(k)}`, bold('yellow')); l(118, up.every((x) => x) ? 'blue is above everywhere' : up.some((x) => x) ? 'each is above somewhere' : 'orange is above everywhere'); l(166, 'press a crossing to change'); l(190, 'which ring is above');
      }
      const start = (/** @type {boolean[]} */ u) => () => { up = [...u]; }, now = () => `the linking number is $${tex(linking(up))}$.`;
      const goals = fig.goals({
        state: () => up,
        targets: [
          { goal: 'Change crossings until the linking number is $2$.', setup: start([true, true, true, true]), check: () => linking(up) === 2 || now(), hint: 'All four signs must be $+1$.', why: 'Now the blue ring goes twice through the orange one. No motion of the rings can take them apart.' },
          { goal: 'Find a picture with the linking number $0$ in which each ring is above somewhere.', setup: start([true, false, true, false]), check: () => (linking(up) !== 0 ? now() : (up.some((x) => x) && up.some((x) => !x)) || 'one ring is above everywhere.'), hint: 'Two signs must be $+1$ and two $-1$.', why: 'Here two crossings next to each other have opposite signs, and the same ring is above at both. So one can pull this part away, and then the rest comes apart, too.' },
          { goal: 'Find a picture with the linking number $\\frac12$.', setup: start([true, false, true, true]), impossible: true, check: () => linking(up) === 0.5 || now(), why: 'With blue above everywhere the number is $0$: we can lift the blue ring away. Each change of a crossing changes one sign from $\\pm1$ to $\\mp1$, and so half of the sum by $\\pm1$. So it is always a whole number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A loop round some cells.
  cells: {
    height: 290, last: 238,
    desc: 'Four by four cells. The chosen cells are blue, and the yellow line runs round them.',
    draw(fig) {
      const V = view(fig, 145, 140, 52, [2, 2], 2.45, 2.2); let k = 'half', C = ['1,1', '2,1', '1,2', '2,2']; const w = () => (k === 'half' ? 0.5 : 0.8), change = () => { goals.update(); draw(); }, show = fig.choice('ce-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), mean = () => w() ** C.length;
      function draw() {
        fig.clear(); show(); V.region([[-0.45, -0.2], [4.45, -0.2], [4.45, 4.2], [-0.45, 4.2]], { fill: 'var(--inset)', stroke: paint('line') });
        for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const id = `${x},${y}`, on = C.includes(id), box = /** @type {Pt[]} */ ([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]]); V.region(box, { fill: on ? wash('blue', 30) : 'var(--panel)', stroke: paint('line') }); V.P.tap(`${x}${y}`, `the cell ${x + 1}, ${y + 1}`, on, box.map(V.at), () => { C = on ? C.filter((c) => c !== id) : [...C, id]; change(); }); }
        for (const id of C) { const [x, y] = id.split(',').map(Number); for (const [a, b, p, q] of /** @type {[number, number, Pt, Pt][]} */ ([[1, 0, [x + 1, y], [x + 1, y + 1]], [-1, 0, [x, y], [x, y + 1]], [0, 1, [x, y + 1], [x + 1, y + 1]], [0, -1, [x, y], [x + 1, y]]])) if (!C.includes(`${x + a},${y + b}`)) V.path([p, q], { stroke: paint('yellow'), 'stroke-width': 4, 'stroke-linecap': 'round' }); }
        const l = lines(fig, 312); l(46, `cells inside: ${C.length}`, bold('blue')); l(70, `length of the loop: ${edge(C)}`, bold('yellow')); l(118, 'mean of the loop:'); l(142, `${num(w())}^{${C.length}} = ${num(mean(), 4)}`, bold('green')); l(190, 'press a cell to take it in'); l(214, 'or to leave it out'); if (!C.length) l(238, 'there is no loop now', bold('pink'));
      }
      const start = (/** @type {string[]} */ c) => () => { k = 'half'; C = [...c]; }, on = () => (k === 'half' ? '' : 'this is another value of $w$.');
      const goals = fig.goals({
        state: () => [k, [...C].sort()],
        targets: [
          { goal: 'Take $w=0.5$. The loop has the length $8$. Find a loop with the same length but a larger mean.', setup: start(['1,1', '2,1', '1,2', '2,2']), check: () => on() || (edge(C) !== 8 ? `the length is $${edge(C)}$.` : mean() > 0.0625 + 1e-9 || `the mean is $${tex(mean(), 4)}$, as at the start.`), hint: 'The mean does not depend on the length. On what does it depend?', why: 'Three cells in a row or in a corner have the length $8$, and the mean is $\\frac18$ and not $\\frac1{16}$. Only the area counts. (Two separate cells also have the length $8$ together. They are two loops, and the mean is $\\frac14$.)' },
          { goal: 'Take $w=0.5$. Find a shorter loop with the same mean as the loop round four cells in a row.', setup: start(['0,1', '1,1', '2,1', '3,1']), check: () => on() || (C.length !== 4 ? `the mean is $${tex(mean(), 4)}$ and not $0.0625$.` : edge(C) < 10 || `the length is $${edge(C)}$.`), hint: 'You need four cells with a short edge.', why: 'The square has the length $8$ and not $10$, and the same four cells inside.' },
          { goal: 'Add cells to the square of the start, and leave none of its cells out, so that the mean becomes larger.', setup: start(['1,1', '2,1', '1,2', '2,2']), impossible: true, check: () => on() || (!['1,1', '2,1', '1,2', '2,2'].every((c) => C.includes(c)) ? 'a cell of the square is missing.' : mean() > 0.0625 + 1e-9 || `the mean is $${tex(mean(), 4)}$.`), why: 'Each new cell brings one more factor $w\\lt1$. So the mean of a large loop becomes extremely small. This is the area law.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Forms on pairs of whole numbers.
  forms: {
    height: 290, last: 190,
    desc: 'The points with whole coordinates in the plane. The yellow point can be dragged. Points at which the chosen form has the same value as at the yellow point are blue.',
    draw(fig) {
      const V = view(fig, 145, 140, 32, [0, 0], 4, 3.6); let k = 'plus'; /** @type {Pt} */ let z = [1, 1]; const q = () => FORM[k](z), change = () => { goals.update(); draw(); }, show = fig.choice('fo-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        fig.clear(); show(); V.frame(); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) V.dot([x, y], FORM[k]([x, y]) === q() ? 6 : 2.5, FORM[k]([x, y]) === q() ? 'blue' : 'mute'); V.small([4, 0], 'x', -10, -8); V.small([0, 3.6], 'y', 12, 16);
        V.drag('z', 'the point', z, { step: 1, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 3.1 && Math.abs(w[1]) < 3.1 }, (/** @type {Pt} */ w) => { z = /** @type {Pt} */ (w.map((x) => Math.round(x))); change(); });
        const l = lines(fig, 312); l(46, `x = ${num(z[0])}, y = ${num(z[1])}`, bold('yellow')); l(94, { plus: 'x² + y²', minus: 'x² − y²', hyper: '2xy' }[k] + ` = ${num(q())}`, bold('blue')); l(142, 'blue points have the same value'); l(190, k === 'plus' ? 'this form is definite' : 'this form is not definite', bold(k === 'plus' ? 'green' : 'ink'));
      }
      const start = (/** @type {string} */ v, /** @type {Pt} */ w) => () => { k = v; z = w; }, on = (/** @type {string} */ v) => (k === v ? '' : 'this is another form.');
      const goals = fig.goals({
        state: () => [k, z],
        targets: [
          { goal: 'Take $x^2+y^2$. Find a point with the value $1$, and see how many there are.', setup: start('plus', [1, 1]), check: () => on('plus') || q() === 1 || `the value is $${q()}$.`, hint: 'One number must be $0$.', why: 'There are four, two pairs $\\pm e$. In general a sum of $n$ squares has $n$ pairs. This count is used in the proof of Donaldson.' },
          { goal: 'Take $x^2-y^2$. Find a point with the value $-3$.', setup: start('minus', [1, 1]), check: () => on('minus') || q() === -3 || `the value is $${q()}$.`, hint: '$x^2-y^2=(x-y)(x+y)$.', why: 'At $(1,2)$ the value is $1-4=-3$. This form has both signs, and it has odd values.' },
          { goal: 'Take $2xy$. Find a point with an odd value.', setup: start('hyper', [1, 2]), impossible: true, check: () => on('hyper') || q() % 2 !== 0 || `the value $${q()}$ is even.`, why: 'All values are even. So this form is not $x^2-y^2$ in other coordinates, although both have one plus and one minus sign. They belong to different spaces.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
