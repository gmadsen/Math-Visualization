// ABOUTME: The figures of the page on K-theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/bundle-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { arrow } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, span = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** The determinant of the matrix with the columns v and w. @param {number[]} v @param {number[]} w */
export const det = (v, w) => v[0] * w[1] - v[1] * w[0];
/** Finite commutative groups: their name and the orders of their simple factors. */
export const GROUPS = /** @type {Record<string, { name: string, parts: number[] }>} */ ({ a: { name: 'Z/4', parts: [2, 2] }, b: { name: 'Z/2 × Z/2', parts: [2, 2] }, c: { name: 'Z/6', parts: [2, 3] }, d: { name: 'Z/12', parts: [2, 2, 3] }, e: { name: 'Z/2 × Z/6', parts: [2, 2, 3] } });
/** The angles, in turns, of the two eigenvalues of diag(z, 1) R diag(1, z) R⁻¹, with z = e^{2πit} and the rotation R by the angle a. @param {number} a @param {number} t */
export const eigen = (a, t) => { const p = Math.acos(Math.max(-1, Math.min(1, Math.cos(a) ** 2 + Math.sin(a) ** 2 * Math.cos(2 * PI * t)))) / (2 * PI); return [t - p, t + p]; };
/** The complex vector bundles of rank n = 1, …, 5 on the sphere of dimension m = 1, …, 9: 0 for one bundle, −1 for a copy of the integers, k for a group with k elements. */
export const TABLE = [[0, -1, 0, 0, 0, 0, 0, 0, 0], [0, -1, 0, -1, 2, 2, 12, 2, 2], [0, -1, 0, -1, 0, -1, 6, 0, 12], [0, -1, 0, -1, 0, -1, 0, -1, 24], [0, -1, 0, -1, 0, -1, 0, -1, 0]];
/** Does the group no longer change if the rank n grows? @param {number} n @param {number} m */
export const stable = (n, m) => m <= 2 * n;
/** Rank, degree and second coefficient of the Chern character of a + bH + cH² on the projective plane. @param {number} a @param {number} b @param {number} c */
export const character = (a, b, c) => [a + b + c, b + 2 * c, b / 2 + 2 * c];
/** The product of two complex numbers. @param {Pt} a @param {Pt} b @returns {Pt} */
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
/** f(z) = (z − a)(z − b)/zᵐ at z = e^{2πit}. @param {Pt} a @param {Pt} b @param {number} m @param {number} t @returns {Pt} */
export const symbol = (a, b, m, t) => { const c = 2 * PI * t, z = /** @type {Pt} */ ([Math.cos(c), Math.sin(c)]); return mul(mul([z[0] - a[0], z[1] - a[1]], [z[0] - b[0], z[1] - b[1]]), [Math.cos(m * c), -Math.sin(m * c)]); };
/** Does a point lie on the unit circle (0), inside (1) or outside (−1)? @param {Pt} a */
export const side = (a) => { const r = a[0] ** 2 + a[1] ** 2 - 1; return Math.abs(r) < 1e-9 ? 0 : r < 0 ? 1 : -1; };
/** The index of the Toeplitz operator with the symbol f, or null if f has a zero on the circle. @param {Pt} a @param {Pt} b @param {number} m */
export const index = (a, b, m) => (side(a) && side(b) ? m - +(side(a) > 0) - +(side(b) > 0) : null);

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // A real bundle of rank 2 on the circle.
  glue: {
    height: 300, last: 250,
    desc: 'The plane with two arrows v and w. They show where the two basis vectors arrive after one round on the circle.',
    draw(fig) {
      const U = 44, P = fig.plane(152, 140, U, 142 / U, 126 / U, true); let v = /** @type {Pt} */ ([1, 0]), w = /** @type {Pt} */ ([0, -1]); const change = () => { goals.update(); draw(); }, D = () => det(v, w), sh = (/** @type {Pt} */ z) => `(${neg(z[0])}, ${neg(z[1])})`;
      function draw() {
        fig.clear(); frame(P, 142 / U, 126 / U); P.path([[-142 / U, 0], [142 / U, 0]], { stroke: paint('line'), 'stroke-width': 1 }); P.path([[0, -126 / U], [0, 126 / U]], { stroke: paint('line'), 'stroke-width': 1 }); for (const e of /** @type {Pt[]} */ ([[1, 0], [0, 1]])) P.path([[0, 0], e], { stroke: paint('mute'), 'stroke-width': 2, 'stroke-dasharray': '4 4' });
        arrow(P, [0, 0], v, paint('blue')); arrow(P, [0, 0], w, paint('yellow')); const drag = (/** @type {string} */ key, /** @type {Pt} */ u, /** @type {string} */ color, /** @type {(q: Pt) => void} */ set) => { const ok = (/** @type {Pt} */ z) => Math.abs(z[0]) < 2.6 && Math.abs(z[1]) < 2.3; P.drag(key, `the end of ${key}`, u, { step: 0.5, r: 8, color, ok, say: () => sh(u) }, (/** @type {Pt} */ z) => { const q = /** @type {Pt} */ ([Math.round(2 * z[0]) / 2 + 0, Math.round(2 * z[1]) / 2 + 0]); if (!ok(q) || (q[0] === u[0] && q[1] === u[1])) return; set(q); change(); }); }; drag('v', v, paint('blue'), (q) => { v = q; }); drag('w', w, paint('yellow'), (q) => { w = q; });
        const l = lines(fig, 312), d = D(); l(48, `(1, 0) arrives at v = ${sh(v)}`, bold('blue')); l(72, `(0, 1) arrives at w = ${sh(w)}`, bold('yellow')); l(108, `determinant: ${neg(d)}`, BOLD); l(144, d > 0 ? 'the bundle is trivial' : d ? 'the bundle is not trivial' : 'A is not invertible:', bold(d > 0 ? 'green' : 'pink')); if (!d) l(168, 'this gives no bundle', bold('pink')); l(204, 'dashed: the basis at the start'); l(228, 'drag the ends of v and w');
      }
      const start = () => { v = [1, 0]; w = [0, -1]; };
      const goals = fig.goals({
        state: () => [...v, ...w],
        targets: [
          { goal: 'Glue so that the bundle is trivial.', setup: start, check: () => D() > 0 || (D() ? 'the determinant is negative.' : 'the matrix is not invertible.'), hint: 'The determinant must be positive.', why: 'A matrix with positive determinant can be moved to the unit matrix without becoming singular on the way. On this way the two gluings are deformed into each other, and the bundle does not change.' },
          { goal: 'Let both basis vectors come back as their negatives.', setup: start, check: () => (v[0] === -1 && !v[1] && !w[0] && w[1] === -1) || 'the images must be $(-1,0)$ and $(0,-1)$.', hint: 'Turn both arrows by a half turn.', why: 'This bundle is a sum of two Möbius strips $L$. But it is trivial! While we go around the circle, we slowly turn the basis by a half turn. So $L\\oplus L\\cong\\varepsilon\\oplus\\varepsilon$, where $\\varepsilon$ is the trivial line bundle.' },
          { goal: 'Make a trivial bundle for which $v=(1,0)$ and $w$ points downwards.', setup: start, impossible: true, check: () => (v[0] !== 1 || v[1] ? '$v$ is not $(1,0)$.' : w[1] >= 0 ? '$w$ does not point downwards.' : 'the bundle is not trivial.'), why: 'For $v=(1,0)$ the determinant is the second coordinate of $w$. If it is negative, then the bundle is a sum $\\varepsilon\\oplus L$, and this is not trivial.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Differences of bundles on the sphere.
  pairs: {
    height: 300, last: 250,
    desc: 'A plane with integer points. To the right is the degree of a bundle, upwards its rank. E and F are bundles, and an arrow from the origin shows their difference.',
    draw(fig) {
      const U = 26, P = fig.plane(152, 140, U, 142 / U, 126 / U, true); let e = /** @type {Pt} */ ([2, 3]), f = /** @type {Pt} */ ([0, 1]), note = ''; const change = () => { goals.update(); draw(); }, ok = (/** @type {Pt} */ z) => (z[1] === 0 ? z[0] === 0 : z[1] > 0 && z[1] < 5 && Math.abs(z[0]) < 3), diff = () => /** @type {Pt} */ ([e[0] - f[0] + 0, e[1] - f[1] + 0]);
      fig.press('kt-add', (/** @type {string} */ s) => { const u = s !== 'F', x = s !== 'E'; if ((u && e[1] > 3) || (x && f[1] > 3)) note = 'rank 4 is the largest here'; else { note = ''; if (u) e = [e[0], e[1] + 1]; if (x) f = [f[0], f[1] + 1]; } change(); });
      function draw() {
        fig.clear(); frame(P, 142 / U, 126 / U); P.path([[-142 / U, 0], [142 / U, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[0, -126 / U], [0, 126 / U]], { stroke: paint('mute'), 'stroke-width': 1.2 });
        for (let x = -2; x < 3; x++) for (let y = 1; y < 5; y++) P.dot([x, y], 2.5, paint('mute')); const d = diff(); if (d[0] || d[1]) arrow(P, [0, 0], d, paint('green'));
        const drag = (/** @type {string} */ key, /** @type {Pt} */ u, /** @type {string} */ color, /** @type {(q: Pt) => void} */ set) => P.drag(key, `the bundle ${key}`, u, { step: 1, r: 9, color, ok: (/** @type {Pt} */ z) => ok([Math.round(z[0]) + 0, Math.round(z[1]) + 0]), say: () => `rank ${u[1]}, degree ${u[0]}`, by: (/** @type {Pt} */ s) => { const q = /** @type {Pt} */ ([u[0] + Math.sign(s[0]), u[1] + Math.sign(s[1])]); return q[1] === 0 ? [0, 0] : ok(q) ? q : u; } }, (/** @type {Pt} */ z) => { const q = /** @type {Pt} */ ([Math.round(z[0]) + 0, Math.round(z[1]) + 0]); if (!ok(q) || (q[0] === u[0] && q[1] === u[1])) return; note = ''; set(q); change(); }); drag('E', e, paint('blue'), (q) => { e = q; }); drag('F', f, paint('yellow'), (q) => { f = q; });
        const l = lines(fig, 312); l(48, `E: rank ${e[1]}, degree ${neg(e[0])}`, bold('blue')); l(72, `F: rank ${f[1]}, degree ${neg(f[0])}`, bold('yellow')); l(108, `[E] − [F]: rank ${neg(d[1])},`, bold('green')); l(132, `degree ${neg(d[0])}`, bold('green')); l(168, `reduced class: ${neg(d[0])}`, BOLD); l(204, 'to the right: degree, up: rank'); l(228, note || 'drag E and F', note ? bold('pink') : START);
      }
      const start = () => { e = [2, 3]; f = [0, 1]; note = ''; };
      const goals = fig.goals({
        state: () => [...e, ...f],
        targets: [
          { goal: 'Make the class with rank $0$ and degree $1$.', setup: start, check: () => (diff()[1] === 0 && diff()[0] === 1) || `the class has the rank $${diff()[1]}$ and the degree $${diff()[0]}$.`, hint: 'The two bundles must have the same rank.', why: 'This is the <strong>Bott class</strong> $\\beta=[H]-1$, where $H$ is a line bundle of degree $1$. It is not the class of a bundle: a bundle of rank $0$ is $0$.' },
          { goal: 'Change only the rank: make the class with rank $1$ and degree $2$.', setup: start, check: () => (diff()[1] === 1 && diff()[0] === 2) || `the class has the rank $${diff()[1]}$ and the degree $${diff()[0]}$.`, hint: 'Add a trivial line bundle to $F$.', why: 'The reduced class did not change. It forgets how many trivial line bundles we add, and here only the degree remains.' },
          { goal: 'Find two different bundles $E$ and $F$ with $[E]=[F]$.', setup: start, impossible: true, check: () => (diff()[0] || diff()[1] ? 'the classes are different.' : '$E$ and $F$ are isomorphic.'), why: 'On this sphere a complex bundle is determined by its rank and its degree, and the class knows both numbers. On other spaces two different bundles can have the same class. We see examples in section 3.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Classes of finite groups.
  chain: {
    height: 300, last: 250,
    desc: 'Two columns of tiles, one for the group A and one for the group B. Each tile is a simple factor, a group with 2 or with 3 elements.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let a = 'a', b = 'c', c = 'f'; const change = () => { goals.update(); draw(); }, A = fig.choice('kt-a', () => a, (/** @type {string} */ v) => { a = v; change(); }), B = fig.choice('kt-b', () => b, (/** @type {string} */ v) => { b = v; change(); }), C = fig.choice('kt-c', () => c, (/** @type {string} */ v) => { c = v; change(); }), all = () => c === 'g', same = () => all() || String(GROUPS[a].parts) === String(GROUPS[b].parts), cls = (/** @type {string} */ k) => { if (all()) return '0'; const n = GROUPS[k].parts.filter((x) => x === 2).length, m = GROUPS[k].parts.length - n; return `${n > 1 ? n : ''}[Z/2]${m ? ' + [Z/3]' : ''}`; };
      function draw() {
        A(); B(); C(); fig.clear(); frame(P, 142, 126);
        for (const [x, k, t] of /** @type {[number, string, string][]} */ ([[-62, a, 'A'], [62, b, 'B']])) { GROUPS[k].parts.forEach((p, i) => { const h = p === 2 ? 'blue' : 'green'; P.path(corners(x - 44, -84 + 56 * i, 88, 50), { close: 1, fill: all() ? 'none' : `color-mix(in srgb, var(--${h}) 24%, var(--inset))`, stroke: paint(all() ? 'line' : h), 'stroke-width': 2 }); P.text([x, -59 + 56 * i], `Z/${p}`, { ...NUM, ...mid(all() ? 'mute' : 'ink') }, 0, 5); }); P.text([x, -84], t, { ...NUM, ...mid('ink') }, 0, 24); }
        const l = lines(fig, 312); l(48, `A = ${GROUPS[a].name}`, BOLD); l(72, `[A] = ${cls(a)}`, bold('yellow')); l(108, `B = ${GROUPS[b].name}`, BOLD); l(132, `[B] = ${cls(b)}`, bold('yellow')); l(168, same() ? 'the classes are equal' : 'the classes are different', bold(same() ? 'green' : 'pink')); l(204, all() ? 'category: f. g. groups' : 'category: finite groups'); if (all()) l(228, 'each finite group has class 0'); else l(228, 'tiles: the simple factors');
      }
      const start = () => { a = 'a'; b = 'c'; c = 'f'; };
      const goals = fig.goals({
        state: () => [a, b, c],
        targets: [
          { goal: 'In the category of finite groups find two different groups with four elements and the same class.', setup: start, check: () => (all() ? 'take the category of finite groups.' : (a === 'a' && b === 'b') || (a === 'b' && b === 'a') || (a === b ? '$A$ and $B$ are the same group.' : 'the groups must have four elements.')), hint: 'One of them is cyclic, the other one is a product.', why: 'Both have a subgroup $\\mathbb Z/2$ with the quotient $\\mathbb Z/2$. So both classes are $2[\\mathbb Z/2]$. The group $K_0$ does not see how the pieces are put together.' },
          { goal: 'Make the class of $\\mathbb Z/12$ equal to $0$.', setup: start, check: () => (a !== 'd' && b !== 'd' ? 'choose $\\mathbb Z/12$.' : all() || 'its class is not $0$.'), hint: 'Change the category.', why: 'If $\\mathbb Z$ belongs to the category, then there is the exact sequence $0\\to\\mathbb Z\\xrightarrow{12}\\mathbb Z\\to\\mathbb Z/12\\to0$. So $[\\mathbb Z/12]=[\\mathbb Z]-[\\mathbb Z]=0$. The class depends on the category.' },
          { goal: 'In the category of finite groups find two groups with a different number of elements and the same class.', setup: start, impossible: true, check: () => (all() ? 'take the category of finite groups.' : same() ? 'the groups have the same number of elements.' : 'the classes are different.'), why: 'In an exact sequence $0\\to A\\to B\\to C\\to0$ of finite groups we have $|B|=|A|\\cdot|C|$. So the number of elements depends only on the class.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A deformation of a loop of matrices.
  twist: {
    height: 300, last: 250,
    desc: 'Left: the angles of the two eigenvalues, drawn upwards, while z goes once around the circle. Right: the unit circle with the two eigenvalues for the chosen z.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Q = fig.plane(430, 90, 1, 118, 76, true), A = slider(fig, 'kt-r', 0, () => change()), T = slider(fig, 'kt-t', 2, () => change()), change = () => { goals.update(); draw(); }, s = 190, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-64 + s * x, -90 + s * y]), ang = () => (A.v * PI) / 12, t = () => T.v / 8, eq = () => { const [x, y] = eigen(ang(), t()); return Math.abs(y - x) < 1e-6 || Math.abs(y - x - 1) < 1e-6; };
      function draw() {
        A.show(`${15 * A.v}°`); T.show(`${T.v}/8`); fig.clear(); frame(P, 142, 126); frame(Q, 118, 76); const small = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
        P.path(corners(-64, -90, s, s), { close: 1, fill: 'none', stroke: paint('line') }); for (const [k, u] of /** @type {[number, string][]} */ ([[0, '0'], [0.5, '1/2'], [1, '1']])) { P.text(at(k, 0), u, small, 0, 18); P.text(at(0, k), u, small, -20, 4); } P.path([at(t(), 0), at(t(), 1)], { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' });
        const e = eigen(ang(), t()); [1, 0].forEach((i) => P.path(span(0, 1, 80).map((x) => at(x, eigen(ang(), x)[i])), { stroke: paint(i ? 'yellow' : 'blue'), 'stroke-width': i ? 5 : 3 })); [1, 0].forEach((i) => P.dot(at(t(), e[i]), i ? 7 : 5, paint(i ? 'yellow' : 'blue'), WHITE));
        Q.path(span(0, 1, 60).map((x) => /** @type {Pt} */ ([56 * Math.cos(2 * PI * x), 56 * Math.sin(2 * PI * x)])), { stroke: paint('mute'), 'stroke-width': 1.5 }); [1, 0].forEach((i) => Q.dot([56 * Math.cos(2 * PI * e[i]), 56 * Math.sin(2 * PI * e[i])], i ? 8 : 5, paint(i ? 'yellow' : 'blue'), WHITE));
        const l = lines(fig, 312); l(192, A.v === 0 ? 'the loop diag(z, z)' : A.v === 6 ? 'the loop diag(z², 1)' : 'a loop between them', bold('green')); l(216, 'the determinant is z²', BOLD); l(240, eq() ? 'the eigenvalues are equal' : 'the eigenvalues are different');
      }
      const start = () => { A.v = 0; T.v = 2; };
      const goals = fig.goals({
        state: () => [A.v, T.v],
        targets: [
          { goal: 'Deform the loop $\\operatorname{diag}(z,z)$ into $\\operatorname{diag}(z^2,1)$.', setup: start, check: () => A.v === 6 || (A.v ? 'the loop is still on its way.' : 'this is the loop $\\operatorname{diag}(z,z)$.'), hint: 'Turn by $90^\\circ$.', why: 'At each stage the matrices are invertible. So both loops glue isomorphic bundles, and this proves $H\\oplus H\\cong H^2\\oplus1$.' },
          { goal: 'Turn by $90^\\circ$ and find a $z\\ne1$ for which both eigenvalues are equal.', setup: start, check: () => (A.v !== 6 ? 'the angle is not $90^\\circ$.' : T.v % 8 === 0 ? 'here $z=1$.' : eq() || 'the eigenvalues are different.'), hint: 'The eigenvalues are $z^2$ and $1$.', why: 'For $z=-1$ we have $z^2=1$. One eigenvalue goes twice around the circle, while the other one stays at $1$.' },
          { goal: 'Find a stage at which the determinant goes only once around the circle.', setup: start, impossible: true, check: () => 'the determinant is $z^2$, and it goes around twice.', why: 'The two rotations cancel in the determinant, so it is $z\\cdot z=z^2$ at each stage. In general the winding number of the determinant cannot change during a deformation.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Bundles on spheres.
  spheres: {
    height: 300, last: 250,
    desc: 'A table. The columns belong to the spheres of dimension 1 to 9, the rows to the ranks 1 to 5. Each cell shows the group of complex vector bundles of this rank on this sphere.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let c = [1, 2]; const change = () => { goals.update(); draw(); }, w = 27, h = 32, l0 = -108, b0 = -76, g = (n = c[0], m = c[1]) => TABLE[n - 1][m - 1], fin = () => g() > 0;
      function draw() {
        fig.clear(); frame(P, 142, 126); const small = { ...NUM, 'font-size': 13, ...mid('mute') };
        for (let m = 1; m < 10; m++) { P.text([l0 + (m - 0.5) * w, b0], String(m), small, 0, 18); for (let n = 1; n < 6; n++) { const z = g(n, m), x = l0 + (m - 1) * w, y = b0 + (n - 1) * h; P.tap(`c${n}-${m}`, `rank ${n}, sphere of dimension ${m}`, n === c[0] && m === c[1], corners(x, y, w, h), () => { c = [n, m]; change(); }); P.path(corners(x, y, w, h), { close: 1, fill: stable(n, m) ? `color-mix(in srgb, var(--${z ? 'green' : 'blue'}) ${z ? 34 : 14}%, var(--inset))` : z ? 'color-mix(in srgb, var(--orange) 34%, var(--inset))' : 'var(--panel)', stroke: paint('line'), 'pointer-events': 'none' }); P.text([x + w / 2, y + h / 2], z < 0 ? 'Z' : String(z), { ...NUM, 'font-size': 13, ...mid('ink'), 'pointer-events': 'none' }, 0, 5); } }
        for (let n = 1; n < 6; n++) P.text([l0, b0 + (n - 0.5) * h], String(n), small, -15, 5); P.text([l0 + 4.5 * w, b0], 'dimension of the sphere', { ...small, 'font-weight': 400 }, 0, 38); P.text([l0, b0 + 5 * h], 'rank', { ...small, 'font-weight': 400 }, -10, -10); P.path(corners(l0 + (c[1] - 1) * w, b0 + (c[0] - 1) * h, w, h), { close: 1, fill: 'none', stroke: paint('ink'), 'stroke-width': 3, 'pointer-events': 'none' });
        const l = lines(fig, 312), z = g(), s = stable(c[0], c[1]); l(48, `rank ${c[0]} on S^{${c[1]}}`, BOLD); l(72, z < 0 ? 'bundles: one for each integer' : z ? `${z} bundles, a finite group` : 'only the trivial bundle', bold(z < 0 ? 'green' : z ? 'orange' : 'blue')); l(108, s ? 'the group does not change' : 'for a larger rank'); l(132, s ? 'if the rank grows' : 'the group is different or equal'); l(168, 'green, blue: large ranks'); l(192, 'orange: finite groups'); l(228, 'tap a cell');
      }
      const start = () => { c = [1, 2]; };
      const goals = fig.goals({
        state: () => [...c],
        targets: [
          { goal: 'Find a bundle that is not trivial, but becomes trivial if we add enough trivial line bundles.', setup: start, check: () => fin() || (g() ? 'here the class in $K^0$ is not $0$.' : 'here each bundle is trivial.'), hint: 'Its class in $\\widetilde K^0$ is $0$. Look at the orange cells.', why: 'For large ranks the group is $\\mathbb Z$ or $0$, and a finite group has only the zero map to $\\mathbb Z$. So these bundles have the class $0$ in $\\widetilde K^0$, although they are not trivial. The simplest example has rank $2$ on $S^5$.' },
          { goal: 'Find the smallest rank for which all of $\\widetilde K^0(S^8)$ is visible.', setup: start, check: () => (c[1] !== 8 ? 'take the sphere of dimension $8$.' : c[0] === 4 || (c[0] < 4 ? 'this rank is too small.' : 'a smaller rank is enough.')), hint: 'The group must be $\\mathbb Z$, as for all larger ranks.', why: 'On $S^m$ the group does not change any more if the rank is at least $\\frac m2$. For $m=8$ this is the rank $4$.' },
          { goal: 'Find an odd sphere and a rank of at least half its dimension with a bundle that is not trivial.', setup: start, impossible: true, check: () => (c[1] % 2 === 0 ? 'the dimension is even.' : stable(c[0], c[1]) ? 'here each bundle is trivial.' : 'the rank is too small.'), why: 'This is a part of Bott\'s theorem: $\\widetilde K^0(S^m)=0$ for odd $m$. The green cells stand in every second column. This is the periodicity.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Chern character on the projective plane.
  chern: {
    height: 300, last: 250,
    desc: 'A plane with a lattice of points. To the right is the degree, upwards the second coefficient of the Chern character. The line bundles lie on a parabola.',
    draw(fig) {
      const U = 25, P = fig.plane(152, 140, U, 142 / U, 126 / U, true), A = slider(fig, 'kt-1', 1, () => change()), B = slider(fig, 'kt-h', 1, () => change()), C = slider(fig, 'kt-h2', 0, () => change()), change = () => { goals.update(); draw(); }, ch = () => character(A.v, B.v, C.v), term = (/** @type {number} */ x, /** @type {string} */ s) => (x ? ` ${x < 0 ? '−' : '+'} ${Math.abs(x) === 1 ? '' : Math.abs(x)}${s}` : '');
      function draw() {
        A.show(neg(A.v)); B.show(neg(B.v)); C.show(neg(C.v)); fig.clear(); frame(P, 142 / U, 126 / U); P.path([[-142 / U, 0], [142 / U, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[0, -126 / U], [0, 126 / U]], { stroke: paint('mute'), 'stroke-width': 1.2 });
        for (let x = -5; x < 6; x++) for (let y = -4.5; y < 5; y += 0.5) if (Number.isInteger(y - x / 2)) P.dot([x, y], 2.5, paint('mute')); P.path(span(-3.1, 3.1, 40).map((x) => /** @type {Pt} */ ([x, (x * x) / 2])), { stroke: paint('blue'), 'stroke-width': 2 }); for (let d = -3; d < 4; d++) P.dot([d, (d * d) / 2], 4.5, paint('blue')); const [r, x, y] = ch(); P.dot([x, y], 7, paint('yellow'), WHITE);
        const l = lines(fig, 312); l(48, `rank ${neg(r)}, degree ${neg(x)}`, bold('yellow')); l(84, `ch = ${neg(r)}${term(x, 'h')}${term(y, 'h²')}`, BOLD); l(120, 'blue: the line bundles', { ...START, ...mid('blue') }); l(144, 'grey: all possible classes'); l(180, 'to the right:'); l(204, 'the coefficient of h'); l(228, 'upwards: the coefficient of h²');
      }
      const start = () => { A.v = 1; B.v = 1; C.v = 0; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Make a class with $\\operatorname{ch}=h^2$.', setup: start, check: () => { const [r, x, y] = ch(); return (r === 0 && x === 0 && y === 1) || (r ? `the rank is $${r}$.` : x ? `the coefficient of $h$ is $${x}$.` : `the coefficient of $h^2$ is $${y}$.`); }, hint: 'Calculate $(H-1)^2$.', why: 'We have $\\operatorname{ch}(H-1)=h+\\frac12h^2$, because $h^3=0$. The square is $h^2$. So $H^2-2H+1$ has the character $h^2$.' },
          { goal: 'Make the class of the tangent bundle $T$. We know that $T\\oplus1\\cong H\\oplus H\\oplus H$.', setup: start, check: () => (A.v === -1 && B.v === 3 && C.v === 0) || 'this class is different from $[T]$.', hint: 'Solve the equation for $[T]$.', why: 'So $[T]=3H-1$ and $\\operatorname{ch}(T)=2+3h+\\frac32h^2$. The rank is $2$, as it must be.' },
          { goal: 'Make a class with $\\operatorname{ch}=h$.', setup: start, impossible: true, check: () => { const [r, x, y] = ch(); return r ? `the rank is $${r}$.` : x !== 1 ? `the coefficient of $h$ is $${x}$.` : `the coefficient of $h^2$ is $${y}$.`; }, why: 'The coefficients of $h$ and $h^2$ in $a+bH+cH^2$ are $b+2c$ and $\\frac b2+2c$. If the first one is odd, then the second one is not an integer. So not each integral cohomology class comes from $K^0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Row and column operations.
  shear: {
    height: 300, last: 250,
    desc: 'The plane with two arrows v and w and the parallelogram that they span. The buttons add one arrow to the other or subtract it.',
    draw(fig) {
      const U = 28, P = fig.plane(152, 140, U, 142 / U, 126 / U, true); let v = /** @type {Pt} */ ([2, 1]), w = /** @type {Pt} */ ([1, 1]), n = 0, note = ''; const change = () => { goals.update(); draw(); }, sum = (/** @type {Pt} */ a, /** @type {Pt} */ b, k = 1) => /** @type {Pt} */ ([a[0] + k * b[0] + 0, a[1] + k * b[1] + 0]), fits = (/** @type {Pt} */ a) => Math.max(Math.abs(a[0]), Math.abs(a[1])) <= 4, one = () => v[0] === 1 && !v[1] && !w[0] && w[1] === 1, sh = (/** @type {Pt} */ z) => `(${neg(z[0])}, ${neg(z[1])})`;
      fig.press('kt-s', (/** @type {string} */ s) => { const k = s[1] === '+' ? 1 : -1, a = s[0] === 'v' ? sum(v, w, k) : v, b = s[0] === 'w' ? sum(w, v, k) : w; if (!fits(a) || !fits(b) || !fits(sum(a, b))) note = 'this would leave the picture'; else { note = ''; v = a; w = b; n++; } change(); });
      function draw() {
        fig.clear(); frame(P, 142 / U, 126 / U); for (let k = -5; k < 6; k++) P.path([[k, -126 / U], [k, 126 / U]], { stroke: paint('line'), 'stroke-width': k ? 0.6 : 1.4 }); for (let k = -4; k < 5; k++) P.path([[-142 / U, k], [142 / U, k]], { stroke: paint('line'), 'stroke-width': k ? 0.6 : 1.4 });
        P.path([[0, 0], v, sum(v, w), w], { close: 1, fill: wash('green', 24), stroke: 'none' }); arrow(P, [0, 0], v, paint('blue')); arrow(P, [0, 0], w, paint('yellow'));
        const l = lines(fig, 312); l(48, `v = ${sh(v)}`, bold('blue')); l(72, `w = ${sh(w)}`, bold('yellow')); l(108, `determinant: ${neg(det(v, w))}`, bold('green')); l(144, `number of steps: ${n}`); l(180, one() ? 'this is the unit matrix' : 'not the unit matrix', one() ? bold('green') : START); if (note) l(216, note, bold('pink'));
      }
      const set = (/** @type {Pt} */ a, /** @type {Pt} */ b) => () => { v = a; w = b; n = 0; note = ''; }, check = () => one() || '$v$ is not $(1,0)$ or $w$ is not $(0,1)$.';
      const goals = fig.goals({
        state: () => [...v, ...w, n],
        targets: [
          { goal: 'Change this matrix into the unit matrix: $v=(1,0)$, $w=(0,1)$.', setup: set([2, 1], [1, 1]), check, hint: 'Subtract the shorter arrow from the longer one.', why: 'Each step multiplies the matrix by an elementary matrix. So the matrix we began with is a product of elementary matrices, and its class in $K_1(\\mathbb Z)$ is trivial.' },
          { goal: 'Now begin with a rotation by $90^\\circ$, and change it into the unit matrix.', setup: set([0, 1], [-1, 0]), check, hint: 'Three steps are enough. Begin with $v-w$.', why: 'Even a rotation is a product of shears! With three such steps for a number $u$ and three more for a rotation, one shows that $\\operatorname{diag}(u,u^{-1})$ is a product of elementary matrices.' },
          { goal: 'Now begin with a reflection, and change it into the unit matrix.', setup: set([1, 0], [0, -1]), impossible: true, check, why: 'A shear does not change the determinant. Here it is $-1$, and for the unit matrix it is $1$. So the reflection gives an element of $K_1(\\mathbb Z)$ that is not trivial. It is the only one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Index and winding number.
  winding: {
    height: 300, last: 250,
    desc: 'Left: the unit circle and two zeros a and b that can be moved. Right: the curve that the function describes around the point 0, while z goes once around the circle.',
    draw(fig) {
      const U = 62, P = fig.plane(152, 140, U, 142 / U, 126 / U, true), Q = fig.plane(430, 90, 1, 118, 76, true), M = slider(fig, 'kt-m', 0, () => change()); let a = /** @type {Pt} */ ([0.4, 0.2]), b = /** @type {Pt} */ ([-1.2, 0.8]); const change = () => { goals.update(); draw(); }, I = () => index(a, b, M.v), top = (/** @type {number} */ i) => (i === 0 ? 'kernel 0, cokernel 0' : i > 0 ? `kernel ${i}, cokernel 0` : `kernel 0, cokernel ${-i}`);
      function draw() {
        M.show(num(M.v)); fig.clear(); frame(P, 142 / U, 126 / U); frame(Q, 118, 76); P.path(span(0, 1, 72).slice(1).map((x) => /** @type {Pt} */ ([Math.cos(2 * PI * x), Math.sin(2 * PI * x)])), { close: 1, fill: wash('blue', 14), stroke: paint('blue'), 'stroke-width': 2 }); if (M.v) P.dot([0, 0], 5, paint('pink'));
        const Z = span(0, 1, 160).map((t) => symbol(a, b, M.v, t)), k = Math.min(108 / Math.max(...Z.map((z) => Math.abs(z[0]))), 68 / Math.max(...Z.map((z) => Math.abs(z[1])))); Q.path(Z.map((z) => /** @type {Pt} */ ([k * z[0], k * z[1]])), { stroke: paint('green'), 'stroke-width': 2.5 }); Q.dot([0, 0], 5, paint('ink'));
        const drag = (/** @type {string} */ key, /** @type {Pt} */ u, /** @type {(q: Pt) => void} */ set) => { const ok = (/** @type {Pt} */ z) => Math.abs(z[0]) < 2.1 && Math.abs(z[1]) < 1.7; P.drag(key, `the zero ${key}`, u, { step: 0.2, r: 10, color: paint('yellow'), ok, say: () => `${num(u[0])}, ${num(u[1])}` }, (/** @type {Pt} */ z) => { const q = /** @type {Pt} */ ([Math.round(5 * z[0]) / 5 + 0, Math.round(5 * z[1]) / 5 + 0]); if (!ok(q) || (q[0] === u[0] && q[1] === u[1])) return; set(q); change(); }); P.text(u, key, { ...NUM, fill: 'var(--on-accent)', 'pointer-events': 'none' }, 0, 5); }; drag('a', a, (q) => { a = q; }); drag('b', b, (q) => { b = q; });
        const l = lines(fig, 312), i = I(); if (i === null) { l(192, 'the curve goes through 0', bold('pink')); l(216, 'the operator has no index', bold('pink')); } else { l(192, `winding number: ${neg(-i + 0)}`, bold('green')); l(216, `index: ${neg(i)}`, BOLD); l(240, top(i)); }
      }
      const start = () => { M.v = 0; a = [0.4, 0.2]; b = [-1.2, 0.8]; };
      const goals = fig.goals({
        state: () => [M.v, ...a, ...b],
        targets: [
          { goal: 'Take $m=1$ and make the index $0$.', setup: start, check: () => (M.v !== 1 ? '$m$ is not $1$.' : I() === 0 || (I() === null ? 'the curve goes through $0$.' : `the index is $${I()}$.`)), hint: 'Exactly one zero must lie inside the circle.', why: 'One zero inside and one pole inside: the curve goes around $0$ zero times. Then $T_f$ is even invertible.' },
          { goal: 'Move a zero so that the curve goes through $0$.', setup: start, check: () => I() === null || 'the curve does not meet $0$.', hint: 'Put a zero onto the circle, for example at $1$.', why: 'Here $f$ is not invertible on the circle. If $m$ is fixed, this is the only way to change the index: a zero must cross the circle. As long as this does not happen, the index stays the same.' },
          { goal: 'Take $m=0$ and make the index positive.', setup: start, impossible: true, check: () => (M.v ? '$m$ is not $0$.' : I() === null ? 'the curve goes through $0$.' : `the index is $${I()}$.`), why: 'For $m=0$ the function $f$ is a polynomial. Then $T_f$ is the multiplication by $f$, and this map is injective. So the kernel is $0$, and the index is at most $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
