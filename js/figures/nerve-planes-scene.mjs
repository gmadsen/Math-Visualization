// ABOUTME: The figures of the page on simplicial sets: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/nerve-planes.mjs for the live figures.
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

/** Does the list never fall? @param {number[]} f */
export const rising = (f) => f.every((v, i) => !i || f[i - 1] <= v);
/** The face without the entry i. @param {number[]} x @param {number} i */
export const face = (x, i) => x.filter((_, j) => j !== i);
/** The list with the entry i written twice. @param {number[]} x @param {number} i */
export const twice = (x, i) => [...x.slice(0, i + 1), ...x.slice(i)];
/** A triangle with one vertex whose sides d₂, d₀, d₁ are a, b or p (a point): the homology of the space that we get. @param {string} e2 @param {string} e0 @param {string} e1 */
export const glued = (e2, e0, e1) => { const used = ['a', 'b'].filter((x) => [e2, e0, e1].includes(x)), v = used.map((x) => (e2 === x ? 1 : 0) + (e0 === x ? 1 : 0) - (e1 === x ? 1 : 0)), n = v.map(Math.abs).filter(Boolean), g = n.length ? Math.min(...n) : 0; return { used, chi: 2 - used.length, rank: used.length - (g ? 1 : 0), torsion: g || 1, top: g ? 0 : 1 }; };
/** Holes and pieces of the graph with three points and the edges f, g, h, k, with or without the triangle. @param {string[]} E @param {boolean} T */
export const holes = (E, T) => { const c = E.length === 0 ? 3 : E.length === 1 || (E.length === 2 && E.includes('h') && E.includes('k')) ? 2 : 1; return E.length - (T ? 1 : 0) - 3 + c; };
/** The third edge of a triangle in the nerve of the numbers with addition: the horn without the side k, from the two others. @param {number} k @param {number} p @param {number} q */
export const third = (k, p, q) => (k === 1 ? p + q : q - p);
/** The height of the path A, M, C above the place x of the hole, for A = (−100, −60) and C = (100, −60). @param {[number, number]} M */
export const height = ([x, y]) => (x >= 0 ? -60 + ((y + 60) * 100) / (x + 100) : -60 + ((y + 60) * 100) / (100 - x));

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
  // Maps that keep the order.
  maps: {
    height: 300, last: 250,
    desc: 'On the left the numbers 0, 1, 2 from below to the top, on the right the numbers 0 to 3. Arrows show a map from left to right.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), first = [0, 1, 3]; let f = first.slice(); const change = () => { goals.update(); draw(); }, L = (/** @type {number} */ i) => /** @type {Pt} */ ([-86, -62 + 62 * i]), R = (/** @type {number} */ i) => /** @type {Pt} */ ([86, -84 + 56 * i]), ok = () => rising(f), hit = () => [...new Set(f)], miss = () => [0, 1, 2, 3].filter((v) => !f.includes(v)), same = () => [0, 1].filter((i) => f[i] === f[i + 1]).map((i) => `${i} and ${i + 1}`);
      function draw() {
        fig.clear(); frame(P, 142, 126); f.forEach((v, i) => { const bad = (i > 0 && f[i - 1] > v) || (i < 2 && f[i + 1] < v); go(P, L(i), R(v), 14, bad ? 'pink' : 'green', 2.2); });
        f.forEach((v, i) => { const p = L(i); P.tap(`p${i}`, `${i} goes to ${v}`, false, corners(p[0] - 22, p[1] - 22, 44, 44), () => { f = f.map((w, j) => (j === i ? (w + 1) % 4 : w)); change(); }); knob(P, p, String(i), true, 'blue'); }); [0, 1, 2, 3].forEach((v) => knob(P, R(v), String(v), f.includes(v), 'green'));
        const l = lines(fig, 312); l(48, `f(0), f(1), f(2) = ${f.join(', ')}`, bold('blue')); l(84, ok() ? 'f keeps the order' : 'f does not keep the order', bold(ok() ? 'green' : 'pink')); l(120, `missed: ${miss().join(', ')}`); l(144, `same value: ${ok() ? same().join('; ') || 'none' : '–'}`); l(192, 'tap a blue point:'); l(216, 'it goes one step up,'); l(240, 'and from 3 back to 0');
      }
      const start = () => { f = first.slice(); };
      const goals = fig.goals({
        state: () => [...f],
        targets: [
          { goal: 'Make a map that keeps the order and misses only the number $1$.', setup: start, check: () => (!ok() ? '$f$ does not keep the order.' : String(miss()) === '1' || `it misses $${miss().join(',')}$.`), hint: 'The three values are $0$, $2$ and $3$.', why: 'This is the map $d^1$. There is exactly one such map, because the order leaves no choice.' },
          { goal: 'Make a map that keeps the order and has exactly two different values.', setup: start, check: () => (!ok() ? '$f$ does not keep the order.' : hit().length === 2 || `there ${hit().length === 1 ? 'is $1$ value' : `are $${hit().length}$ values`}.`), hint: 'Two neighbours must go to the same number.', why: 'First $f$ puts two neighbours together. This is a map $s^j$ from $\\{0,1,2\\}$ to $\\{0,1\\}$. Then two of the four numbers are left out, with two maps $d^i$.' },
          { goal: 'Make a map that keeps the order, has three different values and misses two numbers.', setup: start, impossible: true, check: () => (!ok() ? '$f$ does not keep the order.' : hit().length < 3 ? 'two numbers have the same value.' : `it misses only $${miss()[0]}$.`), why: 'Three different values out of four miss exactly one number. So there are only four injective maps that keep the order: $d^0,d^1,d^2,d^3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Faces and degeneracies of a tetrahedron.
  faces: {
    height: 300, last: 250,
    desc: 'A tetrahedron with the vertices 0, 1, 2, 3. The part that belongs to the present list of vertices is green.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let x = [0, 1, 2, 3], note = ''; const change = () => { goals.update(); draw(); }, at = /** @type {Pt[]} */ ([[-104, -56], [22, -100], [108, -14], [-10, 96]]), set = () => [...new Set(x)], deg = () => set().length < x.length;
      fig.press('ss-d', (/** @type {string} */ v) => { const i = +v; note = ''; if (x.length === 1) note = 'a point has no faces'; else if (i >= x.length) note = `there is no entry ${i}`; else x = face(x, i); change(); });
      fig.press('ss-s', (/** @type {string} */ v) => { const i = +v; note = ''; if (i >= x.length) note = `there is no entry ${i}`; else if (x.length > 5) note = 'the list is long enough'; else x = twice(x, i); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const S = set(); if (S.length > 2) for (const t of [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]) if (t.every((v) => S.includes(v))) P.path(t.map((v) => at[v]), { close: 1, fill: wash('green', S.length === 4 ? 14 : 34), stroke: 'none' });
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const on = S.includes(i) && S.includes(j); P.path([at[i], at[j]], { stroke: paint(on ? 'green' : 'mute'), 'stroke-width': on ? 3 : 1.2, ...(i === 0 && j === 2 ? { 'stroke-dasharray': '5 5' } : {}) }); } at.forEach((p, i) => knob(P, p, String(i), S.includes(i), 'green'));
        const l = lines(fig, 312); l(48, `x = [${x.join(', ')}]`, bold('green')); l(72, `x is a ${x.length - 1}-simplex`); l(108, `different vertices: ${S.length}`); l(132, deg() ? 'x is degenerate' : 'x is not degenerate', bold(deg() ? 'pink' : 'green')); l(168, 'the entries have the numbers'); l(192, `0 to ${x.length - 1}`.replace('0 to 0', '0 only')); if (note) l(228, note, bold('pink'));
      }
      const start = () => { x = [0, 1, 2, 3]; note = ''; };
      const goals = fig.goals({
        state: () => [...x],
        targets: [
          { goal: 'Reach the edge $[1,3]$.', setup: start, check: () => String(x) === '1,3' || `now $x=[${x.join(',')}]$.`, hint: 'Leave out two entries. After the first step the numbers of the entries change.', why: 'You can leave out $0$ first and then $2$, or the other way round. The second way uses other numbers: $d_1d_0x=d_0d_2x$. This is one of the rules $d_id_j=d_{j-1}d_i$ for $i\\lt j$.' },
          { goal: 'Reach a $2$-simplex that has only two different vertices.', setup: start, check: () => (x.length === 3 && set().length === 2) || `$x$ is a $${x.length - 1}$-simplex with $${set().length}$ different ${set().length === 1 ? 'vertex' : 'vertices'}.`, hint: 'First make an edge. Then write one entry twice.', why: 'It is a triangle that is pressed flat to an edge. Such simplices are called degenerate. We keep them, because then the operations are always defined.' },
          { goal: 'Reach the list $[2,1]$.', setup: start, impossible: true, check: () => `now $x=[${x.join(',')}]$.`, why: 'Leaving out and doubling never change the order. A simplex has a direction: its vertices are always in the order $0,1,2,3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One triangle with glued sides.
  glue: {
    height: 300, last: 250,
    desc: 'A triangle with the vertices 0, 1, 2. Its sides carry the letter a or b, or they are dashed because they become a point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let e2 = 'a', e0 = 'b', e1 = 'a'; const change = () => { goals.update(); draw(); }, A = fig.choice('ss-e2', () => e2, (/** @type {string} */ v) => { e2 = v; change(); }), B = fig.choice('ss-e0', () => e0, (/** @type {string} */ v) => { e0 = v; change(); }), C = fig.choice('ss-e1', () => e1, (/** @type {string} */ v) => { e1 = v; change(); }), at = /** @type {Pt[]} */ ([[-100, -72], [0, 88], [100, -72]]), G = () => glued(e2, e0, e1);
      const group = () => { const g = G(), p = [...(g.rank ? [g.rank === 1 ? 'ℤ' : 'ℤ²'] : []), ...(g.torsion > 1 ? [`ℤ/${g.torsion}`] : [])]; return p.length ? p.join(' × ') : '0'; };
      function draw() {
        A(); B(); C(); fig.clear(); frame(P, 142, 126); P.path(at, { close: 1, fill: wash('green', 16), stroke: 'none' });
        for (const [i, j, e, ox, oy] of /** @type {[number, number, string, number, number][]} */ ([[0, 1, e2, -14, -8], [1, 2, e0, 14, -8], [0, 2, e1, 0, 20]])) { const m = /** @type {Pt} */ ([(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2]); if (e === 'p') P.path([at[i], at[j]], { stroke: paint('pink'), 'stroke-width': 2, 'stroke-dasharray': '4 5' }); else { go(P, at[i], at[j], 13, e === 'a' ? 'blue' : 'yellow', 3); P.text(m, e, { ...NUM, ...mid(e === 'a' ? 'blue' : 'yellow') }, ox, oy + 5); } }
        at.forEach((p, i) => knob(P, p, String(i), false, 'green')); const l = lines(fig, 312), g = G(); l(48, 'all vertices become one point'); l(84, `edges that remain: ${g.used.join(', ') || 'none'}`, bold('blue')); l(108, 'triangles: 1', bold('green')); l(144, `Euler number: 1 − ${g.used.length} + 1 = ${g.chi}`); l(180, `H₁ = ${group()}`, BOLD); l(204, `H₂ = ${g.top ? 'ℤ' : '0'}`, BOLD); l(240, 'dashed: the side is a point', mid('pink')['fill'] ? { ...START, ...mid('pink') } : START);
      }
      const start = () => { e2 = 'a'; e0 = 'b'; e1 = 'a'; };
      const goals = fig.goals({
        state: () => [e2, e0, e1],
        targets: [
          { goal: 'Glue the triangle so that $H_1=0$ and $H_2=\\mathbb Z$.', setup: start, check: () => (group() !== '0' ? `$H_1$ is not $0$.` : G().top === 1 || '$H_2$ is $0$.'), hint: 'Look for a sphere: the whole edge of the triangle becomes a point.', why: 'A triangle whose whole boundary becomes one point is a sphere. This simplicial set has only two simplices that are not degenerate: a point and a triangle.' },
          { goal: 'Glue the triangle so that $H_1$ has exactly two elements.', setup: start, check: () => (group() === 'ℤ/2' ? true : `$H_1$ is $${group().replaceAll('ℤ', '\\mathbb Z').replace('²', '^2').replace('×', '\\times')}$.`), hint: 'The same edge twice in the same direction, and the third side is a point.', why: 'Now $a$ is a loop, and $a$ twice is the boundary of the triangle. This is the projective plane.' },
          { goal: 'Glue the triangle so that $H_1$ has exactly three elements.', setup: start, impossible: true, check: () => (group() === 'ℤ/2' ? '$H_1$ has two elements.' : group() === '0' ? '$H_1$ has one element.' : '$H_1$ is infinite.'), why: 'The boundary is $d_0-d_1+d_2$. The minus sign belongs to the side from $0$ to $2$. So no letter can occur three times with the same sign. With $a,a,a$ we get $a-a+a=a$, and $H_1=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The nerve of a small category, piece by piece.
  build: {
    height: 300, last: 250,
    desc: 'Three objects 0, 1, 2 with arrows f from 0 to 1, g from 1 to 2, and two arrows h and k from 0 to 2. Green arrows and the green triangle belong to the picture that is built.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let E = /** @type {string[]} */ ([]), T = false, note = ''; const change = () => { goals.update(); draw(); }, at = /** @type {Pt[]} */ ([[-104, -52], [0, 96], [104, -52]]), has = (/** @type {string} */ e) => E.includes(e), arc = Array.from({ length: 31 }, (_, i) => /** @type {Pt} */ ([-104 + (208 * i) / 30, -52 - 52 * Math.sin((Math.PI * i) / 30)])), MID = /** @type {Record<string, Pt>} */ ({ f: [-52, 22], g: [52, 22], h: [0, -52], k: [0, -104] });
      const press = (/** @type {string} */ e) => { note = ''; if (has(e)) { E = E.filter((x) => x !== e); if (e !== 'k') T = false; } else E = [...E, e]; change(); };
      function draw() {
        fig.clear(); frame(P, 142, 126); if (T) P.path(at, { close: 1, fill: wash('green', 34), stroke: 'none' }); const c = (/** @type {string} */ e) => (has(e) ? 'green' : 'mute'), w = (/** @type {string} */ e) => (has(e) ? 3.5 : 1.5); go(P, at[0], at[1], 14, c('f'), w('f')); go(P, at[1], at[2], 14, c('g'), w('g')); go(P, at[0], at[2], 14, c('h'), w('h')); P.path(arc.slice(2, 26), { stroke: paint(c('k')), 'stroke-width': w('k') }); go(P, arc[25], at[2], 0, c('k'), w('k')); 
        P.tap('T', `the triangle, ${T ? 'filled' : 'open'}`, T, corners(-22, -24, 44, 44), () => { note = ''; if (T) T = false; else if (has('f') && has('g') && has('h')) T = true; else note = has('f') && has('g') && has('k') ? 'k is not the composite g∘f' : 'first put in f, g and h = g∘f'; change(); }); P.text([0, -2], T ? 'filled' : 'open', { ...NUM, 'font-size': 13, 'pointer-events': 'none' }, 0, 5);
        for (const e of ['f', 'g', 'h', 'k']) { const m = MID[e]; P.tap(e, `arrow ${e}, ${has(e) ? 'in' : 'out'}`, has(e), corners(m[0] - 20, m[1] - (e === 'k' ? 20 : 18), 40, e === 'k' ? 34 : 36), () => press(e)); P.path(corners(m[0] - 11, m[1] - 11, 22, 22), { close: 1, fill: 'var(--inset)', stroke: paint(c(e)), 'stroke-width': 1.5, 'pointer-events': 'none' }); P.text(m, e, { ...NUM, ...mid('ink'), 'pointer-events': 'none' }, 0, 5); } at.forEach((p, i) => knob(P, p, String(i), true, 'blue'));
        const l = lines(fig, 312); l(48, 'in this category h = g∘f,', BOLD); l(72, 'and k is another arrow'); l(108, `arrows: ${[...E].sort().join(', ') || 'none'}`, bold('green')); l(132, `triangles: ${T ? 1 : 0}`, bold('green')); l(168, `holes: ${holes(E, T)}`, BOLD); l(204, 'tap an arrow or the middle'); if (note) l(240, note, bold('pink'));
      }
      const start = () => { E = []; T = false; note = ''; };
      const goals = fig.goals({
        state: () => [...E].sort().concat(T ? ['T'] : []),
        targets: [
          { goal: 'Fill the triangle.', setup: start, check: () => T || 'the triangle is open.', hint: 'Its three sides must be there first.', why: 'A triangle of the nerve is a pair of arrows that can be composed. Its third side is the composite, here $h$. So a filled triangle is the same as an equation $h=g\\circ f$.' },
          { goal: 'Put in $f$, $g$ and $k$, but not $h$, so that there is one hole.', setup: start, check: () => (has('h') ? '$h$ is there.' : (has('f') && has('g') && has('k')) || 'one of the three arrows is missing.'), hint: 'Simply tap the three arrows.', why: 'The three arrows form a loop. In the nerve of this category no triangle fills it, because $k\\ne g\\circ f$.' },
          { goal: 'Fill the triangle without the arrow $h$.', setup: start, impossible: true, check: () => (T ? 'the arrow $h$ is there.' : 'the triangle is open.'), why: 'A triangle comes with all its faces. The face $d_1$ of the triangle $(f,g)$ is the composite $g\\circ f=h$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The nerve of a small ordered set.
  order: {
    height: 300, last: 250,
    desc: 'Four elements a, b, c, d on the corners of a square, joined by arrows from smaller to larger ones. A fifth element e in the middle can be added that is larger than all others. Then the triangles are filled.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Q = [['a', 'c'], ['b', 'c'], ['b', 'd'], ['a', 'd']], at = /** @type {Record<string, Pt>} */ ({ a: [-98, 0], c: [0, 98], b: [98, 0], d: [0, -98], e: [0, 0] }); let R = [true, true, true, false], top = '0'; const change = () => { goals.update(); draw(); }, show = fig.choice('ss-top', () => top, (/** @type {string} */ v) => { top = v; change(); }), n = () => R.filter(Boolean).length, on = () => top === '1', pieces = () => (on() ? 1 : Math.max(1, 4 - n())), hole = () => (!on() && n() === 4 ? 1 : 0);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); if (on()) { Q.forEach(([x, y], i) => { if (R[i]) P.path([at[x], at[y], at.e], { close: 1, fill: wash('green', 30), stroke: 'none' }); }); for (const x of ['a', 'b', 'c', 'd']) go(P, at[x], at.e, 14, 'yellow', 2); }
        Q.forEach(([x, y], i) => { const m = /** @type {Pt} */ ([(at[x][0] + at[y][0]) / 2, (at[x][1] + at[y][1]) / 2]); if (R[i]) go(P, at[x], at[y], 14, 'green', 3); else P.path([at[x], at[y]], { stroke: paint('mute'), 'stroke-width': 1.3, 'stroke-dasharray': '4 5' }); P.tap(`r${i}`, `${x} below ${y}: ${R[i] ? 'yes' : 'no'}`, R[i], corners(m[0] - 22, m[1] - 22, 44, 44), () => { R = R.map((v, j) => (j === i ? !v : v)); change(); }); }); for (const x of ['a', 'b', 'c', 'd', ...(on() ? ['e'] : [])]) knob(P, at[x], x, true, x === 'e' ? 'yellow' : 'blue');
        const l = lines(fig, 312), e = n() + (on() ? 4 : 0), t = on() ? n() : 0; l(48, 'an arrow: smaller to larger'); l(84, `points: ${on() ? 5 : 4}`, bold('blue')); l(108, `edges (x < y): ${e}`, bold('green')); l(132, `triangles (x < y < z): ${t}`, bold('green')); l(168, `pieces: ${pieces()}`, BOLD); l(192, `holes: ${hole()}`, BOLD); l(228, 'tap a side of the square');
      }
      const start = () => { R = [true, true, true, false]; top = '0'; };
      const goals = fig.goals({
        state: () => [...R, top],
        targets: [
          { goal: 'Make an order whose nerve has a hole.', setup: start, check: () => hole() === 1 || 'there is no hole.', hint: 'Use all four sides, and no element $e$.', why: 'An ordered set with only four elements gives a circle! Neither $a,b$ nor $c,d$ can be compared, so no side goes through the middle.' },
          { goal: 'Keep all four sides, but make the hole disappear.', setup: start, check: () => (n() < 4 ? 'a side is missing.' : !hole() || 'there is a hole.'), hint: 'Add the largest element.', why: 'Each chain $x\\lt y$ becomes a triangle $x\\lt y\\lt e$. The four triangles fill the square.' },
          { goal: 'Make a hole while the element $e$ is there.', setup: start, impossible: true, check: () => (on() ? 'there is no hole.' : 'the element $e$ is not there.'), why: 'The nerve of an order with a largest element can be shrunk to a point: move each point straight to $e$. The same is true for each category with an object $e$ to which each object has exactly one arrow.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Horns in the nerve of the numbers.
  horn: {
    height: 300, last: 250,
    desc: 'A triangle with the vertices 0, 1, 2. Two sides are given and carry a number. The third side is found with addition, or there is no solution.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'ss-p', 2, () => change()), B = slider(fig, 'ss-q', 3, () => change()); let k = '1', M = 'N'; const change = () => { goals.update(); draw(); }, showK = fig.choice('ss-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), showM = fig.choice('ss-m', () => M, (/** @type {string} */ v) => { M = v; change(); }), at = /** @type {Pt[]} */ ([[-100, -72], [0, 88], [100, -72]]), z = () => third(+k, A.v, B.v), ok = () => M === 'Z' || z() >= 0, num = (/** @type {number} */ v) => (v < 0 ? `−${-v}` : String(v));
      function draw() {
        showK(); showM(); A.show(num(A.v)); B.show(num(B.v)); fig.clear(); frame(P, 142, 126); if (ok()) P.path(at, { close: 1, fill: wash('green', 22), stroke: 'none' }); const S = [[1, 2], [0, 2], [0, 1]], given = [0, 1, 2].filter((i) => i !== +k), val = /** @type {Record<number, string>} */ ({ [+k]: ok() ? num(z()) : '?' }); if (k === '1') { val[2] = num(A.v); val[0] = num(B.v); } else { val[given.find((i) => i !== 1) ?? 0] = num(A.v); val[1] = num(B.v); }
        S.forEach(([i, j], s) => { const m = /** @type {Pt} */ ([(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2]), c = s !== +k ? 'blue' : ok() ? 'green' : 'pink', o = [[18, -8], [0, 20], [-18, -8]][s]; if (s === +k && !ok()) P.path([at[i], at[j]], { stroke: paint('pink'), 'stroke-width': 2.5, 'stroke-dasharray': '5 5' }); else go(P, at[i], at[j], 14, c, 3); P.text(m, val[s], { ...NUM, 'font-size': 17, ...mid(c) }, o[0], o[1] + 5); }); at.forEach((p, i) => knob(P, p, String(i), false, 'green'));
        const l = lines(fig, 312); l(48, 'blue: the two given sides', bold('blue')); l(84, 'rule: left + right = below'); l(120, k === '1' ? `${num(A.v)} + ${num(B.v)} = ${num(z())}` : k === '0' ? `${num(A.v)} + ? = ${num(B.v)}` : `? + ${num(A.v)} = ${num(B.v)}`, BOLD); l(144, ok() ? `the third side is ${num(z())}` : `no number of ℕ fits`, bold(ok() ? 'green' : 'pink')); l(180, `the horn is ${k === '1' ? 'inner' : 'outer'}`, BOLD); l(216, k === '1' ? 'sliders: left, right' : k === '0' ? 'sliders: left, below' : 'sliders: right, below');
      }
      const start = () => { A.v = 2; B.v = 3; k = '1'; M = 'N'; };
      const goals = fig.goals({
        state: () => [A.v, B.v, k, M],
        targets: [
          { goal: 'Take $\\mathbb N$ and an outer horn that can be filled, with the third side $4$.', setup: start, check: () => (M !== 'N' ? 'take $\\mathbb N$.' : k === '1' ? 'this horn is inner.' : z() === 4 || `the third side is ${ok() ? `$${z()}$` : 'missing'}.`), hint: 'The side below must be larger by $4$ than the other given side.', why: 'For an outer horn we must subtract. In $\\mathbb N$ this works only sometimes.' },
          { goal: 'Find a horn that cannot be filled.', setup: start, check: () => !ok() || `the third side is $${z()}$.`, hint: 'Choose an outer horn in $\\mathbb N$.', why: 'There is no natural number with $p+x=q$ if $p\\gt q$. So the nerve of $\\mathbb N$ is not a Kan complex.' },
          { goal: 'Find a horn in $\\mathbb Z$ that cannot be filled.', setup: start, impossible: true, check: () => (M !== 'Z' ? 'take $\\mathbb Z$.' : 'this horn can be filled.'), why: 'In $\\mathbb Z$ we can always subtract. In each group an equation $x+p=q$ has exactly one solution. So the nerve of a group is a Kan complex.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Composites of two paths.
  paths: {
    height: 300, last: 250,
    desc: 'A plane with a hole. The path f goes from A to B, the path g from B to C, both above the hole. The path h from A to C can be dragged.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = /** @type {Pt} */ ([-100, -60]), B = /** @type {Pt} */ ([0, 100]), C = /** @type {Pt} */ ([100, -60]), low = /** @type {Pt} */ ([0, -90]); let M = low; const change = () => { goals.update(); draw(); }, up = () => height(M) > 0;
      function draw() {
        fig.clear(); frame(P, 142, 126); if (up()) P.path([A, B, C, M], { close: 1, fill: wash('green', 26), stroke: 'none' }); ring(P, [0, 0], 9, { fill: paint('pink'), stroke: 'none' }); go(P, A, B, 13, 'blue', 2.6); go(P, B, C, 13, 'blue', 2.6); P.path([A, M, C], { stroke: paint('yellow'), 'stroke-width': 2.6 }); 
        P.text([-50, 20], 'f', { ...NUM, ...mid('blue') }, -28, -4); P.text([50, 20], 'g', { ...NUM, ...mid('blue') }, 28, -4); [A, B, C].forEach((p, i) => knob(P, p, 'ABC'[i], false, 'green'));
        P.drag('h', 'the middle of the path h', M, { step: 10, r: 10, ok: (/** @type {Pt} */ q) => Math.abs(q[0]) < 42 && q[1] > -106 && q[1] < 74, say: () => (up() ? 'h passes above the hole' : 'h passes below the hole') }, (/** @type {Pt} */ q) => { const d = [0, 1].map((i) => Math.sign(Math.round((q[i] - M[i]) / 10))), out = (/** @type {Pt} */ w) => Math.abs(w[0]) > 40 || w[1] < -100 || w[1] > 70; let p = /** @type {Pt} */ ([Math.round(q[0] / 10) * 10, Math.round(q[1] / 10) * 10]); if (!d[0] && !d[1]) return; while (!out(p) && Math.abs(height(p)) < 14) p = [p[0] + 10 * d[0], p[1] + 10 * d[1]]; if (out(p)) return; M = p; change(); });
        const l = lines(fig, 312); l(48, 'blue: the paths f and g', bold('blue')); l(72, 'yellow: a path h from A to C', bold('yellow')); l(96, 'pink: a hole', bold('pink')); l(132, up() ? 'there is a triangle' : 'there is no triangle', bold(up() ? 'green' : 'pink')); l(156, 'with the sides f, g, h'); l(192, up() ? 'h is a composite of f and g' : 'h is not a composite', BOLD); l(228, 'drag the yellow point');
      }
      const start = () => { M = low; };
      const goals = fig.goals({
        state: () => [...M],
        targets: [
          { goal: 'Drag $h$ so that it becomes a composite of $f$ and $g$.', setup: start, check: () => up() || 'the hole lies between $h$ and the other two paths.', hint: 'The path must pass above the hole.', why: 'There are infinitely many such paths $h$. Each of them is a composite of $f$ and $g$. None of them is better than the others.' },
          { goal: 'Now $h$ is a composite. Make it a path that is not one.', setup: () => { M = [0, 50]; }, check: () => !up() || '$h$ is still a composite.', hint: 'Go around the hole: drag the point to the side and then down.', why: 'The loop $f$, $g$ and back along $h$ goes once around the hole. A triangle with these sides would contract this loop, and this is not possible here.' },
          { goal: 'Make $h$ a composite that passes below the hole.', setup: start, impossible: true, check: () => (up() ? '$h$ passes above the hole.' : '$h$ is not a composite.'), why: 'Two composites of the same paths can always be deformed into each other. A path below the hole cannot be deformed into one above it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
