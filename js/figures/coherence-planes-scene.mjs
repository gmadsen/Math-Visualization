// ABOUTME: The figures of the page on ∞-categories: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/coherence-planes.mjs for the live figures.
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

const PI = Math.PI;

/** The number of connected pieces of a graph with the points 0, …, n − 1. @param {number} n @param {number[][]} E */
export const pieces = (n, E) => { const r = Array.from({ length: n }, (_, i) => i), root = (/** @type {number} */ i) => { while (r[i] !== i) i = r[i]; return i; }; for (const [x, y] of E) r[root(x)] = root(y); return r.filter((v, i) => v === i).length; };
/** The number of independent loops of the graph. @param {number} n @param {number[][]} E */
export const loops = (n, E) => E.length - n + pieces(n, E);
/** What is missing so that the four triangles of a tetrahedron fit together. @param {number[]} n */
export const defect = (n) => n[0] - n[1] + n[2] - n[3];
/** The five possible homotopies between four arrows; the points stand on a square. */
export const SIDES = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]];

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
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Three paths, one after the other: every division of the time is a composite.
  brackets: {
    height: 300, last: 250,
    desc: 'A triangle of points (s, t) with s less than t. The yellow point says when the first path ends and when the second one ends. Two rings mark the two ways to set brackets. Below, a bar shows how the time is divided.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let s = 3, t = 5; const change = () => { goals.update(); draw(); }, L = 172, X = -92, Y = -56, at = (/** @type {number} */ u, /** @type {number} */ v) => /** @type {Pt} */ ([X + (u / 8) * L, Y + (v / 8) * L]), left = () => s === 2 && t === 4, right = () => s === 4 && t === 6, frac = (/** @type {number} */ n) => (n === 4 ? '1/2' : n % 2 ? `${n}/8` : `${n / 2}/4`);
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path([at(0, 0), at(0, 8), at(8, 8)], { close: 1, fill: wash('green', 18), stroke: paint('green'), 'stroke-width': 1.5 }); P.path([at(2, 4), at(4, 6)], { stroke: paint('green'), 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        ring(P, at(2, 4), 11, { stroke: paint('blue'), 'stroke-width': 2.5 }); ring(P, at(4, 6), 11, { stroke: paint('pink'), 'stroke-width': 2.5 }); P.text(at(4, 0), 's', { ...NUM }, 0, 10); P.text(at(0, 4), 't', { ...NUM }, -14, 5); 
        const W = 236, B = (/** @type {number} */ u) => -118 + (u / 8) * W; for (const [u, v, n, c] of /** @type {[number, number, string, string][]} */ ([[0, s, 'f', 'blue'], [s, t, 'g', 'yellow'], [t, 8, 'h', 'green']])) { P.path(corners(B(u), -114, B(v) - B(u), 24), { close: 1, fill: wash(c, 30), stroke: paint(c), 'stroke-width': 1.5 }); P.text([(B(u) + B(v)) / 2, -102], n, { ...NUM }, 0, 5); }
        P.drag('p', 'the division of the time', at(s, t), { step: L / 8, r: 7, ok: (/** @type {Pt} */ q) => q[0] > X && q[0] < X + L && q[1] > Y && q[1] < Y + L, say: () => `s = ${frac(s)}, t = ${frac(t)}` }, (/** @type {Pt} */ q) => { const u = Math.round(((q[0] - X) / L) * 8), v = Math.round(((q[1] - Y) / L) * 8); if (u < 1 || v > 7 || u >= v || (u === s && v === t)) return; s = u; t = v; change(); });
        const l = lines(fig, 312); l(48, `f ends at s = ${frac(s)}`, bold('blue')); l(72, `g ends at t = ${frac(t)}`, bold('yellow')); l(96, 'h ends at 1', bold('green')); l(132, left() ? 'this is h∘(g∘f)' : right() ? 'this is (h∘g)∘f' : 'another composite', BOLD); l(168, 'blue ring: h∘(g∘f)', { ...START, ...mid('blue') }); l(192, 'pink ring: (h∘g)∘f', { ...START, ...mid('pink') }); l(228, 'drag the yellow point');
      }
      const start = () => { s = 3; t = 5; };
      const goals = fig.goals({
        state: () => [s, t],
        targets: [
          { goal: 'First compose $f$ and $g$, and then the result with $h$. When do $f$ and $g$ end?', setup: start, check: () => left() || 'this is not $h\\circ(g\\circ f)$.', hint: 'Then $g\\circ f$ takes the first half of the time, and $f$ takes half of it.', why: 'In a composite of two paths each one gets half of the time. So here $f$ ends at $\\frac14$ and $g$ at $\\frac12$.' },
          { goal: 'Now compose $g$ and $h$ first, and then $f$ with the result.', setup: start, check: () => right() || 'this is not $(h\\circ g)\\circ f$.', hint: 'Now $f$ takes the first half of the time.', why: 'Here $f$ ends at $\\frac12$ and $g$ at $\\frac34$. The way through the triangle from one ring to the other changes one path into the other, step by step.' },
          { goal: 'Find a division of the time that belongs to both ways to set brackets.', setup: start, impossible: true, check: () => (left() ? 'this is only $h\\circ(g\\circ f)$.' : right() ? 'this is only $(h\\circ g)\\circ f$.' : 'this is neither of the two.'), why: 'The two points are different. So the composition of paths is not associative exactly. But the triangle has no hole: we can go from one ring to the other, and any two ways to do this can be deformed into each other.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The space of arrows between two objects.
  arrows: {
    height: 300, last: 250,
    desc: 'Four points on the corners of a square stand for four arrows from x to y. Lines between them stand for homotopies. Tap a line to add or remove it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let on = [true, false, false, false, false]; const change = () => { goals.update(); draw(); }, at = /** @type {Pt[]} */ ([[-92, 84], [92, 84], [92, -84], [-92, -84]]), E = () => SIDES.filter((_, i) => on[i]), c = () => pieces(4, E()), h = () => loops(4, E());
      function draw() {
        fig.clear(); frame(P, 142, 126); SIDES.forEach(([i, j], n) => { const m = /** @type {Pt} */ ([(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2]); P.path([at[i], at[j]], on[n] ? { stroke: paint('yellow'), 'stroke-width': 3 } : { stroke: paint('mute'), 'stroke-width': 1.3, 'stroke-dasharray': '4 5' }); P.tap(`e${n}`, `homotopy between f${i + 1} and f${j + 1}: ${on[n] ? 'yes' : 'no'}`, on[n], corners(m[0] - 22, m[1] - 22, 44, 44), () => { on = on.map((v, k) => (k === n ? !v : v)); change(); }); });
        at.forEach((p, i) => { ring(P, p, 15, { fill: paint('blue'), stroke: 'none' }); P.text(p, `f_${i + 1}`, { ...NUM, fill: 'var(--on-accent)' }, 0, 5); });
        const l = lines(fig, 312); l(48, 'blue: arrows from x to y', bold('blue')); l(72, 'yellow: homotopies', bold('yellow')); l(108, `homotopies: ${E().length}`); l(144, `arrows in h(C): ${c()}`, BOLD); l(168, `loops in Map(x, y): ${h()}`, bold('green')); l(204, 'tap a line');
      }
      const start = () => { on = [true, false, false, false, false]; };
      const goals = fig.goals({
        state: () => [...on],
        targets: [
          { goal: 'Choose homotopies so that there are exactly two arrows from $x$ to $y$ in $h(\\mathcal C)$.', setup: start, check: () => c() === 2 || `there ${c() === 1 ? 'is $1$ arrow' : `are $${c()}$ arrows`}.`, hint: 'You need exactly two pieces.', why: 'Homotopic arrows become equal in $h(\\mathcal C)$. So the arrows there are the pieces of the space $\\operatorname{Map}(x,y)$.' },
          { goal: 'Make a space that has one piece and a loop.', setup: start, check: () => (c() > 1 ? `there are $${c()}$ pieces.` : h() > 0 || 'there is no loop.'), hint: 'Three homotopies connect all points. Add one more.', why: 'In $h(\\mathcal C)$ there is only one arrow, and nothing shows the loop. The loop is a homotopy from an arrow to itself that is not trivial. The $\\infty$-category remembers it.' },
          { goal: 'Make a space that has three pieces and a loop.', setup: start, impossible: true, check: () => (c() !== 3 ? `there ${c() === 1 ? 'is $1$ piece' : `are $${c()}$ pieces`}.` : 'there is no loop.'), why: 'Three pieces with four points: only one homotopy is there, and it joins two different arrows. A single such line is no loop.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four triangles that must fit together.
  tetra: {
    height: 300, last: 250,
    desc: 'The surface of a tetrahedron, unfolded into the plane: a large triangle that is divided into four. The corners of the large triangle are all the vertex 3. Each of the four triangles carries a whole number.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), first = [1, 0, 0, 0]; let n = first.slice(); const change = () => { goals.update(); draw(); }, A = /** @type {Pt} */ ([-122, -100]), B = /** @type {Pt} */ ([122, -100]), C = /** @type {Pt} */ ([0, 108]), half = (/** @type {Pt} */ p, /** @type {Pt} */ q) => /** @type {Pt} */ ([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), V = [half(A, C), half(B, C), half(A, B)], T = [[V[1], V[2], B], [V[0], V[2], A], [V[0], V[1], C], V], num0 = (/** @type {number} */ v) => (v < 0 ? `−${-v}` : String(v)), ok = () => defect(n) === 0, used = () => n.filter(Boolean).length;
      function draw() {
        fig.clear(); frame(P, 142, 126); T.forEach((t, i) => { P.path(t, { close: 1, fill: wash(ok() ? 'green' : 'pink', i % 2 ? 14 : 28), stroke: paint('mute'), 'stroke-width': 1.5 }); });
        T.forEach((t, i) => { const m = /** @type {Pt} */ ([(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]); P.tap(`t${i}`, `the triangle opposite to ${i} has the number ${num0(n[i])}`, false, corners(m[0] - 22, m[1] - 22, 44, 44), () => { n = n.map((v, j) => (j === i ? (v === 2 ? -2 : v + 1) : v)); change(); }); P.text(m, num0(n[i]), { ...NUM, 'font-size': 18, 'pointer-events': 'none' }, 0, 6); });
        V.forEach((p, i) => knob(P, p, String(i), true, 'blue')); for (const p of [A, B, C]) knob(P, p, '3', false, 'blue');
        const l = lines(fig, 312), S = (/** @type {number} */ i) => (n[i] < 0 ? `(${num0(n[i])})` : num0(n[i])); l(48, 'n_i: the number of the triangle'); l(72, 'opposite to the vertex i'); l(108, 'n_0 − n_1 + n_2 − n_3 ='); l(132, `${num0(n[0])} − ${S(1)} + ${S(2)} − ${S(3)} = ${num0(defect(n))}`, BOLD); l(168, ok() ? 'the tetrahedron can be filled' : 'it cannot be filled', bold(ok() ? 'green' : 'pink')); l(204, 'tap a triangle: its number'); l(228, 'goes from −2 up to 2');
      }
      const start = () => { n = first.slice(); };
      const goals = fig.goals({
        state: () => [...n],
        targets: [
          { goal: 'Keep $n_0=1$ and $n_3=0$, and change the others so that the tetrahedron can be filled.', setup: start, check: () => (n[0] !== 1 || n[3] !== 0 ? 'the numbers $n_0$ and $n_3$ have changed.' : ok() || `the sum is $${defect(n)}$, and not $0$.`), hint: 'The sum with the signs must be $0$.', why: 'If three triangles are given, there is exactly one number for the last one. So each horn of the tetrahedron can be filled here.' },
          { goal: 'Fill the tetrahedron with four numbers that are all different from $0$.', setup: start, check: () => (used() < 4 ? 'there is a $0$.' : ok() || `the sum is $${defect(n)}$, and not $0$.`), hint: 'Four equal numbers are the simplest choice.', why: 'With $1,1,1,1$ we get $1-1+1-1=0$. The signs come from the order of the vertices.' },
          { goal: 'Fill the tetrahedron with exactly one number different from $0$.', setup: start, impossible: true, check: () => (used() !== 1 ? `${used() === 1 ? 'one number is' : used() ? `$${used()}$ numbers are` : 'no number is'} different from $0$.` : `the sum is $${defect(n)}$, and not $0$.`), why: 'Each single triangle has a filling. But if one of them is changed, it does not fit with the other three any more. This is what “coherent” means: the choices must fit together.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The homotopy pullback of two points of a circle.
  between: {
    height: 300, last: 250,
    desc: 'A circle with the point p on the right side and a point q that can be dragged. A yellow line shows a path from p to q along the circle, drawn as a spiral so that several turns can be seen.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'ic-n', 2, () => change()); let q = 4; const change = () => { goals.update(); draw(); }, R = 66, deg = () => 30 * q + 360 * (N.v - 2), pt = (/** @type {number} */ a, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.cos((a * PI) / 180), r * Math.sin((a * PI) / 180)]), show = (/** @type {number} */ v) => (v < 0 ? `−${-v}` : String(v));
      function draw() {
        N.show(show(N.v - 2)); fig.clear(); frame(P, 142, 126); P.path(Array.from({ length: 73 }, (_, i) => pt(5 * i, R)), { close: 1, stroke: paint('blue'), 'stroke-width': 3 }); const D = deg(), k = Math.max(2, Math.ceil(Math.abs(D) / 5)), rad = (/** @type {number} */ u) => R + 14 + (Math.abs(D) > 0 ? (30 * u * Math.abs(D)) / 720 : 0); if (D) { const S = Array.from({ length: k + 1 }, (_, i) => pt((D * i) / k, rad(i / k))); P.path(S, { stroke: paint('yellow'), 'stroke-width': 2.6 }); const e = pt(D - Math.sign(D) * 7, rad(1)); go(P, e, S[k], 0, 'yellow', 2.6); }
        knob(P, pt(0, R), 'p', false, 'blue'); P.drag('q', 'the point q', pt(30 * q, R), { step: 12, r: 10, ok: (/** @type {Pt} */ w) => Math.hypot(w[0], w[1]) > 24 && Math.hypot(w[0], w[1]) < 120, by: (/** @type {Pt} */ d) => { const o = pt(30 * q, R), u = -o[1] * d[0] + o[0] * d[1]; return pt(30 * (q + (u > 1 ? 1 : u < -1 ? -1 : 0)), R); }, say: () => `${30 * q} degrees` }, (/** @type {Pt} */ w) => { const v = (Math.round((Math.atan2(w[1], w[0]) * 180) / PI / 30) + 12) % 12; if (v === q) return; q = v; change(); }); P.text(pt(30 * q, R), 'q', { ...NUM, fill: 'var(--on-accent)', 'pointer-events': 'none' }, 0, 5);
        const l = lines(fig, 312); l(48, `from p to q: ${show(D)}°`, bold('yellow')); l(72, `full turns: ${show(N.v - 2)}`); l(108, 'ordinary pullback:'); l(132, q ? 'no point, because p ≠ q' : 'one point, because p = q', bold(q ? 'pink' : 'green')); l(168, 'homotopy pullback:'); l(192, 'one piece for each', bold('green')); l(216, 'number of full turns', bold('green'));
      }
      const start = () => { q = 4; N.v = 2; };
      const goals = fig.goals({
        state: () => [q, N.v],
        targets: [
          { goal: 'Move $q$ so that the ordinary pullback has a point.', setup: start, check: () => q === 0 || '$p$ and $q$ are different.', hint: 'The two points must be equal.', why: 'If we move $q$ only a little, the ordinary pullback becomes empty. The homotopy pullback does not change: it has a piece for each whole number in both cases.' },
          { goal: 'Find a path from $p$ to $q$ that is longer than one full turn and goes clockwise.', setup: start, check: () => (deg() >= 0 ? 'it does not go clockwise.' : deg() < -360 || 'it is not longer than one turn.'), hint: 'The angle must be below $-360^\\circ$.', why: 'Two paths from $p$ to $q$ can be deformed into each other, with fixed ends, exactly if their angles are equal. So the pieces are numbered by the whole numbers.' },
          { goal: 'Put $q$ at a place for which the homotopy pullback is empty.', setup: start, impossible: true, check: () => 'there is a path from $p$ to $q$.', why: 'The circle is connected, so there is always a path. The homotopy pullback of two points of a connected space is never empty.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The homotopy pushout of two points: the suspension.
  cones: {
    height: 300, last: 250,
    desc: 'Four points in a row, which can be joined by lines. They form the space X. Above and below there is one more point, and each point of X is joined to both of them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let J = [true, false, true]; const change = () => { goals.update(); draw(); }, x = /** @type {Pt[]} */ ([[-105, 0], [-35, 0], [35, 0], [105, 0]]), N = /** @type {Pt} */ ([0, 104]), S = /** @type {Pt} */ ([0, -104]), E = () => [0, 1, 2].filter((i) => J[i]).map((i) => [i, i + 1]), c = () => pieces(4, E());
      function draw() {
        fig.clear(); frame(P, 142, 126); J.forEach((v, i) => { if (v) for (const t of [N, S]) P.path([x[i], x[i + 1], t], { close: 1, fill: wash('green', 30), stroke: 'none' }); }); for (const p of x) for (const t of [N, S]) P.path([p, t], { stroke: paint('green'), 'stroke-width': 1.8 });
        J.forEach((v, i) => { P.path([x[i], x[i + 1]], v ? { stroke: paint('blue'), 'stroke-width': 4 } : { stroke: paint('mute'), 'stroke-width': 1.3, 'stroke-dasharray': '4 5' }); P.tap(`j${i}`, `line ${i + 1}: ${v ? 'yes' : 'no'}`, v, corners(x[i][0] + 13, -22, 44, 44), () => { J = J.map((w, j) => (j === i ? !w : w)); change(); }); });
        for (const p of x) ring(P, p, 7, { fill: paint('blue'), stroke: 'none' }); for (const p of [N, S]) ring(P, p, 7, { fill: paint('yellow'), stroke: 'none' });
        const l = lines(fig, 312); l(48, 'blue: the space X', bold('blue')); l(72, `pieces of X: ${c()}`, bold('blue')); l(108, 'ordinary pushout:'); l(132, 'one point', bold('pink')); l(168, 'homotopy pushout:'); l(192, `one piece, ${c() - 1} hole${c() === 2 ? '' : 's'}`, bold('green')); l(228, 'tap a line between points');
      }
      const start = () => { J = [true, false, true]; };
      const goals = fig.goals({
        state: () => [...J],
        targets: [
          { goal: 'Make a space $X$ whose homotopy pushout has no hole.', setup: start, check: () => c() === 1 || `there ${c() === 2 ? 'is $1$ hole' : `are $${c() - 1}$ holes`}.`, hint: 'All points of $X$ must be connected.', why: 'Now $X$ can be contracted to a point. The homotopy pushout does not notice the difference between $X$ and a point: it can be contracted too.' },
          { goal: 'Make a space $X$ whose homotopy pushout has three holes.', setup: start, check: () => c() === 4 || `there ${c() === 1 ? 'is no hole' : c() === 2 ? 'is $1$ hole' : `are $${c() - 1}$ holes`}.`, hint: 'Take all lines away.', why: 'Between two neighbouring points of $X$ there is one hole. In general the number of holes is the number of pieces of $X$ minus one.' },
          { goal: 'Make a homotopy pushout that is not connected.', setup: start, impossible: true, check: () => 'it is connected.', why: 'Each point of $X$ is joined to both yellow points. Only the empty space $X$ would give two pieces.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Maps from a space to a set.
  colours: {
    height: 300, last: 250,
    desc: 'Five points on a circle, which can be joined by lines to neighbours. Each point is blue or yellow. A line whose ends have different colours is pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let J = [true, true, false, true, false], K = [0, 1, 0, 0, 0]; const change = () => { goals.update(); draw(); }, at = [0, 1, 2, 3, 4].map((i) => /** @type {Pt} */ ([98 * Math.sin((2 * PI * i) / 5), 98 * Math.cos((2 * PI * i) / 5) - 8])), E = () => [0, 1, 2, 3, 4].filter((i) => J[i]).map((i) => [i, (i + 1) % 5]), c = () => pieces(5, E()), bad = () => E().filter(([i, j]) => K[i] !== K[j]).length, both = () => new Set(K).size === 2;
      function draw() {
        fig.clear(); frame(P, 142, 126); J.forEach((v, i) => { const j = (i + 1) % 5, m = /** @type {Pt} */ ([(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2]); P.path([at[i], at[j]], v ? { stroke: paint(K[i] === K[j] ? 'green' : 'pink'), 'stroke-width': 4 } : { stroke: paint('mute'), 'stroke-width': 1.3, 'stroke-dasharray': '4 5' }); P.tap(`j${i}`, `line ${i + 1}: ${v ? 'yes' : 'no'}`, v, corners(m[0] - 22, m[1] - 22, 44, 44), () => { J = J.map((w, k) => (k === i ? !w : w)); change(); }); });
        at.forEach((p, i) => { P.tap(`k${i}`, `point ${i + 1} is ${K[i] ? 'yellow' : 'blue'}`, false, corners(p[0] - 22, p[1] - 22, 44, 44), () => { K = K.map((w, k) => (k === i ? 1 - w : w)); change(); }); ring(P, p, 12, { fill: paint(K[i] ? 'yellow' : 'blue'), stroke: 'none', 'pointer-events': 'none' }); });
        const l = lines(fig, 312); l(48, `pieces of X: ${c()}`, BOLD); l(72, `maps X → {blue, yellow}: ${2 ** c()}`, BOLD); l(108, bad() ? 'the colours are no map:' : 'the colours are a map', bold(bad() ? 'pink' : 'green')); if (bad()) l(132, `they jump on ${bad()} line${bad() === 1 ? '' : 's'}`, bold('pink')); l(180, 'tap a point: its colour'); l(204, 'tap a line: yes or no');
      }
      const start = () => { J = [true, true, false, true, false]; K = [0, 1, 0, 0, 0]; };
      const goals = fig.goals({
        state: () => [...J, ...K],
        targets: [
          { goal: 'Join all five points to one piece, and choose colours that are a continuous map.', setup: start, check: () => (c() > 1 ? `there are $${c()}$ pieces.` : !bad() || 'on a pink line the colour jumps.'), hint: 'Then all points must have the same colour.', why: 'On a connected space a map to a set is constant. There are only two such maps here, one for each colour.' },
          { goal: 'Make a space $X$ with exactly $8$ maps, and choose a map that uses both colours.', setup: start, check: () => (c() !== 3 ? `there ${2 ** c() === 1 ? 'is $1$ map' : `are $${2 ** c()}$ maps`}.` : bad() ? 'on a pink line the colour jumps.' : both() || 'only one colour is used.'), hint: '$8=2^3$. How many pieces do you need?', why: 'We choose one colour for each piece. So the maps from $X$ to the set are the maps from the set of pieces $\\pi_0(X)$ to it.' },
          { goal: 'Make a space $X$ with exactly $6$ maps.', setup: start, impossible: true, check: () => `there are $${2 ** c()}$ maps.`, why: 'The number of maps is $2^c$, where $c$ is the number of pieces. And $6$ is no power of $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The pointwise formula for a left Kan extension.
  extend: {
    height: 300, last: 250,
    desc: 'Three blue points on the left, three yellow points on the right. Each green line is a point of the third set; it leads to one blue and one yellow point. Tap the middle of a possible line to add or remove it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Q = [[0, 0], [0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [2, 2]]; let on = [true, false, false, true, false, false, true]; const change = () => { goals.update(); draw(); }, A = (/** @type {number} */ i) => /** @type {Pt} */ ([-96, 84 - 84 * i]), B = (/** @type {number} */ i) => /** @type {Pt} */ ([96, 84 - 84 * i]), E = () => Q.filter((_, i) => on[i]).map(([i, j]) => [i, 3 + j]), c = () => pieces(6, E()), h = () => loops(6, E());
      const spot = (/** @type {number} */ k) => { const [i, j] = Q[k], a = A(i), b = B(j), u = i === j ? 0.5 : i < j ? 0.27 : 0.73; return /** @type {Pt} */ ([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]); };
      function draw() {
        fig.clear(); frame(P, 142, 126); Q.forEach(([i, j], k) => { P.path([A(i), B(j)], on[k] ? { stroke: paint('green'), 'stroke-width': 3.5 } : { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 5' }); }); Q.forEach(([i, j], k) => { const m = spot(k); P.tap(`q${k}`, `line from a${i + 1} to b${j + 1}: ${on[k] ? 'yes' : 'no'}`, on[k], corners(m[0] - 17, m[1] - 17, 34, 34), () => { on = on.map((v, n) => (n === k ? !v : v)); change(); }); P.path(corners(m[0] - 6, m[1] - 6, 12, 12), { close: 1, fill: on[k] ? paint('green') : 'var(--inset)', stroke: paint(on[k] ? 'green' : 'mute'), 'stroke-width': 1.5, 'pointer-events': 'none' }); });
        for (const i of [0, 1, 2]) { ring(P, A(i), 10, { fill: paint('blue'), stroke: 'none' }); ring(P, B(i), 10, { fill: paint('yellow'), stroke: 'none' }); }
        const l = lines(fig, 312); l(48, 'F(a): 3 points', bold('blue')); l(72, 'F(b): 3 points', bold('yellow')); l(96, `F(c): ${E().length} point${E().length === 1 ? '' : 's'}`, bold('green')); l(132, 'value at d in sets:'); l(156, `${c()} point${c() === 1 ? '' : 's'}`, BOLD); l(192, 'value at d in spaces:'); l(216, `${c()} piece${c() === 1 ? '' : 's'}, ${h()} loop${h() === 1 ? '' : 's'}`, BOLD);
      }
      const start = () => { on = [true, false, false, true, false, false, true]; };
      const goals = fig.goals({
        state: () => [...on],
        targets: [
          { goal: 'Make the value at $d$ connected, without a loop.', setup: start, check: () => (c() > 1 ? `there are $${c()}$ pieces.` : h() === 0 || 'there is a loop.'), hint: 'Six points need exactly five lines.', why: 'Now the value in spaces can be contracted to a point. So here both answers agree: one point.' },
          { goal: 'Find a set $F(c)$ for which the value in spaces has a loop.', setup: start, check: () => h() > 0 || 'there is no loop.', hint: 'Go from a blue point to a yellow one, back to another blue one, and return on another way.', why: 'The value in sets sees only the pieces. The value in spaces remembers that two points are identified for two different reasons.' },
          { goal: 'Make the value at $d$ connected with a set $F(c)$ of four points.', setup: start, impossible: true, check: () => (E().length !== 4 ? `$F(c)$ has $${E().length}$ ${E().length === 1 ? 'point' : 'points'}.` : `there are $${c()}$ pieces.`), why: 'Each line joins at most two pieces. We start with six pieces, so four lines leave at least two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
