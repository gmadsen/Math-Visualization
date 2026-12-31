// ABOUTME: The figures of the page on polytopes and Ehrhart theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/polytope-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Six conditions a·x + b·y ≤ c. @type {{ s: string, h: [number, number, number] }[]} */
export const HALVES = [{ s: 'x ≥ −2', h: [-1, 0, 2] }, { s: 'x ≤ 2', h: [1, 0, 2] }, { s: 'y ≥ −2', h: [0, -1, 2] }, { s: 'y ≤ 2', h: [0, 1, 2] }, { s: 'x+y ≥ −2', h: [-1, -1, 2] }, { s: 'x+y ≤ 2', h: [1, 1, 2] }];
/** The part of a polygon with a·x + b·y ≤ c. @param {Pt[]} Q @param {[number, number, number]} h @returns {Pt[]} */
export const clip = (Q, [a, b, c]) => Q.flatMap((p, i) => { const q = Q[(i + 1) % Q.length], f = a * p[0] + b * p[1] - c, g = a * q[0] + b * q[1] - c, t = f / (f - g), cut = /** @type {Pt} */ ([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); return [...(f <= 1e-9 ? [p] : []), ...((f < -1e-9 && g > 1e-9) || (f > 1e-9 && g < -1e-9) ? [cut] : [])]; });
/** The region of the chosen conditions inside a big square. @param {number[]} S @param {number} [R] */
export const region = (S, R = 50) => S.reduce((Q, i) => clip(Q, HALVES[i].h), /** @type {Pt[]} */ ([[-R, -R], [R, -R], [R, R], [-R, R]]));
/** Whether the region is bounded. @param {number[]} S */
export const bounded = (S) => region(S).every((p) => Math.max(Math.abs(p[0]), Math.abs(p[1])) < 40);

const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [Math.abs(a), Math.abs(b)]; while (y) [x, y] = [y, x % y]; return x; };
/** The double area, the lattice points on the boundary and those inside of a lattice triangle or convex polygon. @param {Pt[]} Q */
export function lattice(Q) {
  const n = Q.length, two = Math.abs(Q.reduce((a, p, i) => a + p[0] * Q[(i + 1) % n][1] - Q[(i + 1) % n][0] * p[1], 0)), B = Q.reduce((a, p, i) => a + gcd(Q[(i + 1) % n][0] - p[0], Q[(i + 1) % n][1] - p[1]), 0);
  const turn = Q.reduce((a, p, i) => a + p[0] * Q[(i + 1) % n][1] - Q[(i + 1) % n][0] * p[1], 0) < 0 ? -1 : 1, X = Q.map((p) => p[0]), Y = Q.map((p) => p[1]), inside = /** @type {Pt[]} */ ([]);
  if (two) for (let x = Math.min(...X); x <= Math.max(...X); x++) for (let y = Math.min(...Y); y <= Math.max(...Y); y++) if (Q.every((p, i) => { const q = Q[(i + 1) % n]; return turn * ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) > 0; })) inside.push([x, y]);
  return { two, B, I: inside.length, inside };
}
/** Whether a point is in a convex polygon or on its boundary. @param {Pt[]} Q @param {Pt} z */
export const covers = (Q, [x, y]) => { const s = Q.map((p, i) => { const q = Q[(i + 1) % Q.length]; return Math.sign((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])); }); return s.every((v) => v >= 0) || s.every((v) => v <= 0); };

/** The polygons of sections 4 and 5. @type {Record<string, { name: string, Q: Pt[] }>} */
export const SHAPES = { a: { name: 'the small triangle', Q: [[0, 0], [1, 0], [0, 1]] }, b: { name: 'the square', Q: [[0, 0], [1, 0], [1, 1], [0, 1]] }, c: { name: 'the flat triangle', Q: [[0, 0], [2, 0], [0, 1]] }, d: { name: 'the slanted triangle', Q: [[0, 0], [2, 1], [1, 2]] } };
/** @param {string} k @param {number} t @returns {Pt[]} */
export const scaled = (k, t) => SHAPES[k].Q.map(([x, y]) => [t * x, t * y]);
/** The value of the Ehrhart polynomial at any integer. @param {string} k @param {number} t */
export const ehrhart = (k, t) => { const { two, B } = lattice(SHAPES[k].Q); return (two * t * t + B * t) / 2 + 1; };

const pair = (/** @type {number} */ n) => (n < 2 ? 0 : (n * (n - 1)) / 2);
/** The three rows of the table and their sum for t = 0, …, 4. @param {number} a @param {number} b */
export const table = (a, b) => { const T = [0, 1, 2, 3, 4], rows = [T.map((t) => pair(t + 2)), T.map((t) => a * pair(t + 1)), T.map((t) => b * pair(t))]; return { rows, sum: T.map((_, i) => rows[0][i] + rows[1][i] + rows[2][i]) }; };

const many = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 's'}`, half = (/** @type {number} */ n) => (n % 2 ? `${n}/2` : String(n / 2));
/** A cube corner as a point of the picture. @param {number[]} v */
const view = ([x, y, z]) => /** @type {Pt} */ ([(x - 0.5) * 2.1 + (y - 0.5) * 1.15, (z - 0.5) * 2.1 + (y - 0.5) * 0.85]);
const CUBE = Array.from({ length: 8 }, (_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);

export const FIGURES = {
  // Conditions that cut out a region.
  halves: {
    height: 530,
    desc: 'A plane with the region that satisfies the chosen conditions in blue, and its corners in yellow. Below it there are six boxes with conditions to choose from.',
    draw(fig) {
      const P = fig.plane(290, 220, 34, 7.7, 6.35, true), D = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0], p[1] + 2]); let S = [0, 3];
      const change = () => { goals.update(); draw(); }, count = () => region(S).length;
      function draw() {
        fig.clear(); const ok = bounded(S), Q = region(S, 50), show = [[1, 0, 7.6], [-1, 0, 7.6], [0, 1, 4.3], [0, -1, 4.3]].reduce((q, h) => clip(q, /** @type {[number, number, number]} */ (h)), Q);
        P.path([D([-7.5, 0]), D([7.5, 0])], { stroke: paint('line'), 'stroke-width': 1.2 }); P.path([D([0, -4.3]), D([0, 4.3])], { stroke: paint('line'), 'stroke-width': 1.2 }); P.path(show.map(D), { close: 1, stroke: ok ? paint('blue') : 'none', 'stroke-width': 3, fill: wash('blue', 18) });
        for (const p of Q) if (Math.max(Math.abs(p[0]), Math.abs(p[1])) < 40) P.dot(D(p), 6, paint('yellow'));
        HALVES.forEach((H, i) => { const on = S.includes(i), x = ((i >> 1) - 1) * 4.7, y = i % 2 ? -5.45 : -3.95, b = corners(x - 2.2, y, 4.4, 1.3); P.path(b, { close: 1, stroke: paint(on ? 'blue' : 'line'), 'stroke-width': on ? 3 : 1.5, fill: on ? wash('blue', 16) : 'var(--inset)' }); P.text([x, y + 0.65], H.s, { ...THICK, 'font-size': 14, ...(on ? onWash('blue') : mid('mute')) }, 0, 5); P.tap(`h${i + 1}`, `the condition ${H.s}`, on, b, () => { S = on ? S.filter((j) => j !== i) : [...S, i].sort(); change(); }); });
        fig.write(290, 458, ok ? `bounded, with ${many(count(), 'corner')}` : 'not bounded', { ...THICK, ...mid(ok ? 'green' : 'pink') }); fig.write(290, 486, `${many(S.length, 'condition')} chosen`, THICK); fig.write(290, 514, 'tap a condition to choose it', mid('mute'));
      }
      const setup = (/** @type {number[]} */ s) => () => { S = s; }, now = () => (bounded(S) ? `the region is bounded and has $${count()}$ corners.` : 'the region is not bounded.');
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Choose conditions so that the region is bounded and has exactly five corners.', setup: setup([0, 3]), check: () => (bounded(S) && count() === 5) || now(), hint: 'Take a square and cut off one of its corners.', why: 'Each condition gives one side, if it is really needed. So a pentagon needs five conditions.' },
          { goal: 'Choose three conditions so that the region is a triangle.', setup: setup([0, 1]), check: () => (S.length !== 3 ? 'choose exactly three conditions.' : (bounded(S) && count() === 3) || now()), hint: 'Two of the sides can be parallel to the axes. The third one must be slanted.', why: 'Three conditions are the smallest number that can enclose a region in the plane.' },
          { goal: 'Choose three conditions so that the region is bounded and has four corners.', setup: setup([0, 1, 2]), impossible: true, check: () => (S.length !== 3 ? 'choose exactly three conditions.' : now()), why: 'Each side of the region lies on the line of one condition, and different sides on different lines. So three conditions give at most three sides.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Cutting the corners of a cube.
  cut: {
    height: 390,
    desc: 'A cube, seen from the side. Edges at the back are dashed. Corners that the reader has cut off are replaced by small triangles.',
    draw(fig) {
      const P = fig.plane(290, 145, 80, 3, 1.75, true); let C = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, V = () => 8 + 2 * C.length, E = () => 12 + 3 * C.length, F = () => 6 + C.length, to = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ t) => view(CUBE[i].map((x, a) => x + t * (CUBE[j][a] - x)));
      function draw() {
        fig.clear(); const back = 2;
        for (let i = 0; i < 8; i++) for (const a of [1, 2, 4]) { const j = i ^ a; if (j < i) continue; const dim = i === back || j === back; P.path([to(i, j, C.includes(i) ? 0.32 : 0), to(i, j, C.includes(j) ? 0.68 : 1)], { stroke: paint(dim ? 'mute' : 'ink'), 'stroke-width': dim ? 1.5 : 2.5, ...(dim ? { 'stroke-dasharray': '5 5' } : {}) }); }
        CUBE.forEach((_, i) => { const on = C.includes(i), T = [1, 2, 4].map((a) => to(i, i ^ a, 0.32)), z = view(CUBE[i]); if (on) P.path(T, { close: 1, stroke: paint('blue'), 'stroke-width': 2.5, fill: wash('blue', 24), ...(i === back ? { 'stroke-dasharray': '5 5' } : {}) }); else P.dot(z, 7, paint('yellow'), { stroke: paint('panel'), 'stroke-width': 2 }); P.tap(`v${i + 1}`, `the corner ${i + 1}`, on, circle(z, 0.32, 16), () => { C = on ? C.filter((j) => j !== i) : [...C, i]; change(); }); });
        fig.write(290, 310, `${V()} corners, ${E()} edges, ${F()} faces`, { ...THICK, ...mid('yellow') }); fig.write(290, 340, `${V()} − ${E()} + ${F()} = ${V() - E() + F()}`, { ...THICK, ...mid('green') }); fig.write(290, 370, 'tap a corner to cut it off', mid('mute'));
      }
      const setup = () => { C = []; }, now = () => `there are $${V()}$ corners, $${E()}$ edges and $${F()}$ faces.`;
      const goals = fig.goals({
        state: () => C,
        targets: [
          { goal: 'Cut the cube so that it has exactly $10$ faces.', setup, check: () => F() === 10 || now(), hint: 'What does each cut add?', why: 'Four cuts, each with one new face. Each cut also adds $2$ corners and $3$ edges. So corners minus edges plus faces changes by $2-3+1=0$.' },
          { goal: 'Cut the cube so that it has exactly $15$ corners.', setup, impossible: true, check: () => now(), why: 'At each corner exactly three edges meet, before and after the cuts. Each edge has two ends, so three times the number of corners is twice the number of edges. Hence the number of corners is even.' },
          { goal: 'Cut the cube so that it has exactly $36$ edges.', setup, check: () => E() === 36 || now(), hint: 'The cube has $12$ edges, and each cut adds $3$.', why: 'All eight corners are cut off. The six squares have become octagons, and there are eight triangles: $24-36+14=2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Pick's theorem on a triangle.
  dots: {
    height: 440,
    desc: 'A lattice of points and a triangle whose three corners can be moved. Lattice points inside are green, those on the boundary are yellow.',
    draw(fig) {
      const P = fig.plane(290, 165, 68, 4.1, 2.35, true), W = 3, H = 2; let Q = /** @type {Pt[]} */ ([[-3, -2], [1, -2], [-3, 1]]);
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const L = lattice(Q); for (let x = -W; x <= W; x++) for (let y = -H; y <= H; y++) P.dot([x, y], 3, paint('mute'));
        P.path(Q, { close: 1, stroke: paint('blue'), 'stroke-width': 2.5, fill: wash('blue', 14) });
        if (L.two) for (let x = -W; x <= W; x++) for (let y = -H; y <= H; y++) { const p = /** @type {Pt} */ ([x, y]); if (L.inside.some((q) => q[0] === x && q[1] === y)) P.dot(p, 6.5, paint('green')); else if (covers(Q, p)) P.dot(p, 6.5, paint('yellow')); }
        Q.forEach((z, i) => P.drag('ABC'[i], `the corner ${'ABC'[i]}`, z, { step: 1, color: paint('blue'), r: 10, ok: (w) => Math.abs(w[0]) <= W && Math.abs(w[1]) <= H }, (w) => { Q = Q.map((q, j) => (j === i ? w : q)); change(); }));
        fig.write(290, 358, L.two ? `inside: ${L.I}, on the boundary: ${L.B}` : 'the corners lie on a line', { ...THICK, ...mid('yellow') }); fig.write(290, 388, L.two ? `${L.I} + ${half(L.B)} − 1 = ${half(2 * L.I + L.B - 2)}` : 'there is no triangle', THICK); fig.write(290, 418, `area: ${half(L.two)}`, { ...THICK, ...mid('green') });
      }
      const setup = (/** @type {Pt[]} */ q) => () => { Q = q; }, now = () => { const L = lattice(Q); return L.two ? `there are $${L.I}$ points inside and $${L.B}$ on the boundary, and the area is $${L.two % 2 ? `\\frac{${L.two}}2` : L.two / 2}$.` : 'the corners lie on a line.'; }, A = /** @type {Pt[]} */ ([[-3, -2], [1, -2], [-3, 1]]);
      const goals = fig.goals({
        state: () => Q,
        targets: [
          { goal: 'Make a triangle with exactly one point inside and no lattice points on the boundary except the corners.', setup: setup(A), check: () => { const L = lattice(Q); return (L.I === 1 && L.B === 3) || now(); }, hint: 'Take a point as the centre. Try the corners $(-1,-1)$, $(1,0)$, $(0,1)$ around $(0,0)$.', why: 'The area is $1+\\frac32-1=\\frac32$, whatever this triangle looks like.' },
          { goal: 'Make a triangle with no point inside and $8$ on the boundary.', setup: setup(A), check: () => { const L = lattice(Q); return (L.two > 0 && L.I === 0 && L.B === 8) || now(); }, hint: 'Make it very flat, with a long side along the lattice.', why: 'The area is $0+4-1=3$. For example one side has length $6$, and the opposite corner lies one step away from it.' },
          { goal: 'Make a triangle that contains only its corners as lattice points and has an area larger than $\\frac12$.', setup: setup(A), impossible: true, check: () => now(), why: 'With $0$ points inside and $3$ on the boundary the formula gives $0+\\frac32-1=\\frac12$. Such a triangle can be very long and thin, but its area is always $\\frac12$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Growing polygons.
  grow: {
    height: 440,
    desc: 'A lattice of points and a polygon that has been enlarged by the factor t. The lattice points in the polygon, with the boundary, are green.',
    draw(fig) {
      const P = fig.plane(290, 168, 36, 7.4, 4.4, true), N = fig.control('gr-t', 1); let k = 'a', t = 1;
      const b = fig.choice('gr-s', () => k, (/** @type {string} */ v) => { k = v; change(); }), change = () => { goals.update(); draw(); }, L = (/** @type {string} */ s) => { const l = lattice(scaled(s, t)); return l.I + l.B; };
      N.addEventListener('input', () => { t = +N.value; change(); });
      function draw() {
        fig.clear(); N.value = String(t); fig.control('gr-t-v').textContent = String(t); const wide = k === 'c' ? 2 * t : t, o = /** @type {Pt} */ ([-Math.round(wide / 2), -Math.round(t / 2)]), Q = scaled(k, t);
        for (let x = -7; x <= 7; x++) for (let y = -4; y <= 4; y++) { const on = covers(Q, [x - o[0], y - o[1]]); if (!on) P.dot([x, y], 2, paint('mute')); }
        P.path(Q.map(([x, y]) => /** @type {Pt} */ ([x + o[0], y + o[1]])), { close: 1, stroke: paint('blue'), 'stroke-width': 2.5, fill: wash('blue', 14) });
        for (let x = -7; x <= 7; x++) for (let y = -4; y <= 4; y++) if (covers(Q, [x - o[0], y - o[1]])) P.dot([x, y], 4.5, paint('green'));
        fig.write(290, 360, `t = ${t}: ${L(k)} lattice points`, { ...THICK, ...mid('green') }); fig.write(290, 390, `the square: ${L('b')}, the flat triangle: ${L('c')}`, { ...THICK, 'font-size': 14 }); fig.write(290, 420, SHAPES[k].name, mid('mute')); b();
      }
      const setup = (/** @type {string} */ s) => () => { k = s; t = 1; };
      const goals = fig.goals({
        state: () => [k, t],
        targets: [
          { goal: 'Enlarge the small triangle until it contains exactly $28$ lattice points.', setup: setup('a'), check: () => (k !== 'a' ? 'choose the small triangle.' : L('a') === 28 || `it contains $${L('a')}$.`), hint: 'In each step a new slanted row is added.', why: 'The numbers are $3,6,10,15,21,28$. They are given by $\\frac12t^2+\\frac32t+1$, and for $t=6$ this is $28$.' },
          { goal: 'Find a $t$ for which the square and the flat triangle contain different numbers of lattice points.', setup: setup('b'), impossible: true, check: () => `both contain $${L('b')}$.`, why: 'Both have area $1$ and four lattice points on the boundary. We will see in a moment that these two numbers decide everything. Here they give $t^2+2t+1$ for both.' },
          { goal: 'Find a polygon and a $t$ with exactly $36$ lattice points.', setup: setup('a'), check: () => L(k) === 36 || `there are $${L(k)}$.`, hint: 'The square with the factor $t$ contains $(t+1)^2$ points.', why: 'The square and the flat triangle have $36$ points for $t=5$. For the small triangle one would need $t=7$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Negative factors count the points inside.
  mirror: {
    height: 450,
    desc: 'A lattice of points and an enlarged polygon. For a positive t its boundary is solid and all its points are counted. For a negative t the boundary is dashed and only the points inside are counted.',
    draw(fig) {
      const P = fig.plane(290, 175, 36, 7.4, 4.6, true), N = fig.control('mi-t', 1); let k = 'd', t = 1;
      const b = fig.choice('mi-s', () => k, (/** @type {string} */ v) => { k = v; change(); }), change = () => { goals.update(); draw(); };
      N.addEventListener('input', () => { t = +N.value; change(); });
      function draw() {
        fig.clear(); N.value = String(t); fig.control('mi-t-v').textContent = String(t).replace('-', '−'); const m = Math.abs(t), Q = scaled(k, m), w = Math.max(...Q.map((q) => q[0])), o = /** @type {Pt} */ ([-Math.round(w / 2), -Math.round(Math.max(...Q.map((q) => q[1])) / 2)]), l = lattice(Q), on = (/** @type {number} */ x, /** @type {number} */ y) => (t < 0 ? l.inside.some((q) => q[0] === x - o[0] && q[1] === y - o[1]) : m ? covers(Q, [x - o[0], y - o[1]]) : !x && !y);
        for (let x = -7; x <= 7; x++) for (let y = -4; y <= 4; y++) if (!on(x, y)) P.dot([x, y], 2, paint('mute'));
        if (m) P.path(Q.map(([x, y]) => /** @type {Pt} */ ([x + o[0], y + o[1]])), { close: 1, stroke: paint(t < 0 ? 'pink' : 'blue'), 'stroke-width': 2.5, fill: wash(t < 0 ? 'pink' : 'blue', 14), ...(t < 0 ? { 'stroke-dasharray': '7 5' } : {}) });
        for (let x = -7; x <= 7; x++) for (let y = -4; y <= 4; y++) if (on(x, y)) P.dot([x, y], 4.5, paint('green'));
        const v = ehrhart(k, t); fig.write(290, 370, `L(${String(t).replace('-', '−')}) = ${v}`, { ...THICK, ...mid('yellow') }); fig.write(290, 400, t < 0 ? `${many(v, 'green point')} inside, for the factor ${m}` : t ? `${many(v, 'green point')}, for the factor ${m}` : 'one point is left', { ...THICK, 'font-size': 14, ...mid('green') }); fig.write(290, 430, SHAPES[k].name, mid('mute')); b();
      }
      const setup = (/** @type {string} */ s) => () => { k = s; t = 1; }, now = () => `$L(${t})=${ehrhart(k, t)}$.`;
      const goals = fig.goals({
        state: () => [k, t],
        targets: [
          { goal: 'Take the slanted triangle. Find a negative $t$ with $L(t)=10$.', setup: setup('d'), check: () => (k !== 'd' ? 'choose the slanted triangle.' : t >= 0 ? '$t$ is not negative.' : ehrhart(k, t) === 10 || now()), hint: 'Count only the points inside of the triangle. How large must it be?', why: 'The value $L(-3)=10$ comes from the formula $\\frac32t^2+\\frac32t+1$. And there are $10$ points inside the triangle with the factor $3$. Nobody told the formula what “inside” means.' },
          { goal: 'Take the slanted triangle. Find a $t$ with $L(t)=0$.', setup: setup('d'), impossible: true, check: () => (k !== 'd' ? 'choose the slanted triangle.' : now()), why: 'This triangle has a point inside, and so has each larger one. So all values are at least $1$.' },
          { goal: 'Take the small triangle. Find a negative $t$ with $L(t)=0$.', setup: setup('a'), check: () => (k !== 'a' ? 'choose the small triangle.' : t >= 0 ? '$t$ is not negative.' : ehrhart(k, t) === 0 || now()), hint: 'For which factors has this triangle no point inside?', why: 'Here $L(t)=\\frac12(t+1)(t+2)$, with the zeros $-1$ and $-2$. With the factors $1$ and $2$ the small triangle has no lattice point inside. With the factor $3$ it has one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The numerator of the Ehrhart series.
  star: {
    height: 420,
    desc: 'A table with the columns t = 0 to 4. The first row holds 1, 3, 6, 10, 15. The second and third rows hold the same numbers, shifted by one and by two places and multiplied by the two chosen numbers. The last row is the sum.',
    draw(fig) {
      const P = fig.plane(290, 145, 74, 3.65, 1.9, true), N = ['st-a', 'st-b'].map((id, i) => fig.control(id, i)); let h = [0, 1];
      const change = () => { goals.update(); draw(); }, B = () => h[0] - h[1] + 3, two = () => 1 + h[0] + h[1];
      N.forEach((e, i) => e.addEventListener('input', () => { h = h.map((x, j) => (j === i ? +e.value : x)); change(); }));
      function draw() {
        ['st-a', 'st-b'].forEach((id, i) => { N[i].value = String(h[i]); fig.control(`${id}-v`).textContent = String(h[i]); }); fig.clear(); const T = table(h[0], h[1]), x = (/** @type {number} */ c) => -1.1 + 1.02 * c, C = ['blue', 'violet', 'orange'], y = (/** @type {number} */ r) => 0.95 - 0.66 * r;
        P.text([-2.75, 1.6], 't', { 'font-size': 15, ...mid('mute') }, 0, 5); for (let c = 0; c < 5; c++) P.text([x(c), 1.6], String(c), { 'font-size': 15, ...mid('mute') }, 0, 5);
        T.rows.forEach((R, r) => { P.text([-2.75, y(r)], ['1 times', `${h[0]} times`, `${h[1]} times`][r], { ...THICK, 'font-size': 14, ...mid(C[r]) }, 0, 5); R.forEach((v, c) => P.text([x(c), y(r)], c < r ? '·' : String(v), { 'font-size': 16, ...mid(v ? C[r] : 'mute') }, 0, 5)); });
        P.path([[-3.45, y(2) - 0.36], [3.45, y(2) - 0.36]], { stroke: paint('mute'), 'stroke-width': 1.5 }); P.text([-2.75, y(3) - 0.08], 'sum', { ...THICK, 'font-size': 15 }, 0, 5); T.sum.forEach((v, c) => P.text([x(c), y(3) - 0.08], String(v), { ...THICK, 'font-size': 17 }, 0, 5));
        fig.write(290, 318, `area ${half(two())}`, { ...THICK, ...mid('blue') }); fig.write(290, 348, `points inside: ${h[1]}`, { ...THICK, ...mid('green') }); fig.write(290, 378, `points on the boundary: ${B()}`, { ...THICK, ...mid(B() < 3 ? 'pink' : 'yellow') }); fig.write(290, 408, B() < 3 ? 'no polygon has so few' : 'at least 3, as it must be', mid('mute'));
      }
      const setup = (/** @type {number[]} */ v) => () => { h = v; }, now = () => `the area is $${two() % 2 ? `\\frac{${two()}}2` : two() / 2}$, with $${h[1]}$ inside and $${B()}$ on the boundary.`;
      const goals = fig.goals({
        state: () => h,
        targets: [
          { goal: 'Make the sums $1,4,10,19,31$ of the slanted triangle.', setup: setup([0, 0]), check: () => table(h[0], h[1]).sum.join() === '1,4,10,19,31' || `the sums are $${table(h[0], h[1]).sum.join(',')}$.`, hint: 'Look at the column $t=1$ first. Then at $t=2$.', why: 'So $h^*=(1,1,1)$. The sum $3$ of these numbers is twice the area.' },
          { goal: 'Find the numbers of a lattice polygon with one point inside and area $\\frac52$.', setup: setup([0, 0]), check: () => (h[1] === 1 && two() === 5) || now(), hint: 'The last number counts the points inside. All three together give twice the area.', why: 'Here $h^*=(1,3,1)$, and there are $5$ points on the boundary. An example is the pentagon with the corners $(1,0)$, $(1,1)$, $(0,1)$, $(-1,0)$, $(0,-1)$.' },
          { goal: 'Find the numbers of a lattice polygon with two points inside and area $\\frac32$.', setup: setup([0, 0]), impossible: true, check: () => (h[1] === 2 && two() === 3 ? 'these numbers belong to no polygon.' : now()), why: 'We would need $h^*=(1,0,2)$, and then only one lattice point would lie on the boundary. But a polygon has at least three corners.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
