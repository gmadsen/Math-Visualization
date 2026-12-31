// ABOUTME: The figures of the algebraic combinatorics page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/tableau-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** All partitions of n, each with decreasing parts, the largest first part first. @param {number} n @param {number} [most] @returns {number[][]} */
export const partitions = (n, most = n) => (n ? Array.from({ length: Math.min(n, most) }, (_, i) => Math.min(n, most) - i).flatMap((k) => partitions(n - k, k).map((p) => [k, ...p])) : [[]]);
/** The partitions that remain after taking a corner box away. @param {number[]} p */
export const smaller = (p) => p.flatMap((x, i) => (x > (p[i + 1] ?? 0) ? [p.map((y, j) => (j === i ? y - 1 : y)).filter((y) => y)] : []));
/** The hook lengths, row by row. @param {number[]} p */
export const hooks = (p) => p.map((x, r) => Array.from({ length: x }, (_, c) => x - c + p.filter((y, i) => i > r && y > c).length));
/** The number of standard tableaux, from the hooks. @param {number[]} p */
export const standard = (p) => { const n = p.reduce((a, b) => a + b, 0), f = Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1); return Math.round(f / hooks(p).flat().reduce((a, b) => a * b, 1)); };

/** The monomials of degree 3 in x, y, z as exponents, in the rows of a triangle. */
export const CUBES = [[3, 0, 0], [2, 1, 0], [2, 0, 1], [1, 2, 0], [1, 1, 1], [1, 0, 2], [0, 3, 0], [0, 2, 1], [0, 1, 2], [0, 0, 3]];
const kind = (/** @type {number} */ i) => [...CUBES[i]].sort().join('');
/** Whether the coefficients belong to a symmetric polynomial. @param {number[]} c */
export const symmetric = (c) => c.every((x, i) => c.every((y, j) => kind(i) !== kind(j) || x === y));

/** Whether [a, b, c] in the shape (2, 1), with c below a, is semistandard. @param {number[]} t */
export const semi = ([a, b, c]) => a <= b && a < c;
/** The place of its monomial in CUBES. @param {number[]} t */
export const weight = (t) => CUBES.findIndex((e) => e.every((x, i) => x === t.filter((y) => y === i + 1).length));

/**
 * Row insertion. Gives the two tableaux and the path of the last insertion.
 * @param {number[]} w @returns {{ P: number[][], Q: number[][], path: Pt[], moved: number[] }}
 */
export function insert(w) {
  const P = /** @type {number[][]} */ ([]), Q = /** @type {number[][]} */ ([]); let path = /** @type {Pt[]} */ ([]), moved = /** @type {number[]} */ ([]);
  w.forEach((v, i) => { let x = v, r = 0; path = []; moved = []; for (;;) { if (!P[r]) { P[r] = []; Q[r] = []; } const c = P[r].findIndex((y) => y > x); if (c < 0) { path.push([r, P[r].length]); P[r].push(x); Q[r].push(i + 1); return; } path.push([r, c]); const y = P[r][c]; P[r][c] = x; moved.push(y); x = y; r++; } });
  return { P, Q, path, moved };
}

const many = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 'es'}`, plus = (/** @type {number[]} */ p) => p.join('+') || '0';
/** The corners of a box of a diagram; the first box begins at (x, y), rows go down. @param {number} x @param {number} y @param {number} w @param {number} r @param {number} c */
const box = (x, y, w, r, c) => corners(x + c * w, y - (r + 1) * w, w, w), middle = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ r, /** @type {number} */ c) => /** @type {Pt} */ ([x + (c + 0.5) * w, y - (r + 0.5) * w]);
const sup = (/** @type {number[]} */ e) => e.map((k, i) => (k ? 'xyz'[i] + ['', '', '²', '³'][k] : '')).join('');
/** Where the monomials stand. @param {number} i @param {number} h distance of the rows @param {number} top @returns {Pt} */
const tri = (i, h, top) => { const [a, b, c] = CUBES[i]; return [(c - b) * 0.78, top - (3 - a) * h]; };

export const FIGURES = {
  // Growing a standard tableau.
  fill: {
    height: 340,
    desc: 'A diagram with three boxes in the first row and two in the second one. The reader puts the numbers 1 to 5 into it one after another.',
    draw(fig) {
      const P = fig.plane(290, 120, 74, 3.4, 1.6, true), S = [3, 2], W = 1.25; let L = /** @type {string[]} */ ([]), note = '';
      const change = () => { goals.update(); draw(); }, at = (/** @type {number} */ r, /** @type {number} */ c) => L.indexOf(`${r}${c}`) + 1;
      const put = (/** @type {number} */ r, /** @type {number} */ c) => { note = ''; const v = at(r, c); if (v && v === L.length) L = L.slice(0, -1); else if (v) note = 'only the last number can be taken out'; else if (c && !at(r, c - 1)) note = 'the box on the left is still empty'; else if (r && !at(r - 1, c)) note = 'the box above is still empty'; else L = [...L, `${r}${c}`]; change(); };
      function draw() {
        fig.clear(); S.forEach((n, r) => { for (let c = 0; c < n; c++) { const v = at(r, c), last = v > 0 && v === L.length, b = box(-1.5 * W, 1.25, W, r, c); P.path(b, { close: 1, stroke: paint(v ? 'blue' : 'mute'), 'stroke-width': v ? 2.5 : 1.2, fill: v ? wash('blue', last ? 34 : 16) : 'var(--inset)' }); if (v) P.text(middle(-1.5 * W, 1.25, W, r, c), String(v), { ...THICK, 'font-size': 20, ...onWash('blue') }, 0, 7); P.tap(`b${r + 1}${c + 1}`, `row ${r + 1}, column ${c + 1}: ${v || 'empty'}`, v > 0, b, () => put(r, c)); } });
        fig.write(290, 268, L.length === 5 ? 'a standard tableau' : `next number: ${L.length + 1}`, { ...THICK, ...mid(L.length === 5 ? 'green' : 'yellow') }); fig.write(290, 296, 'shape 3+2', THICK); fig.write(290, 324, note || 'tap the last number to take it out', mid('mute'));
      }
      const setup = () => { L = []; note = ''; }, done = () => L.length === 5 || `$${L.length}$ of $5$ numbers are placed.`;
      const goals = fig.goals({
        state: () => L,
        targets: [
          { goal: 'Make a standard tableau with the $5$ in the first row.', setup, check: () => (at(1, 1) === 5 ? 'the $5$ is in the second row.' : at(0, 2) && at(0, 2) !== 5 ? 'the last box of the first row is used already.' : done()), hint: 'The last number goes into the last box of the first row. Keep this box free.', why: 'If we take out the $5$, a standard tableau with the shape $2+2$ remains. There are two of these.' },
          { goal: 'Make a standard tableau with the $3$ in the second box of the second row.', setup, impossible: true, check: () => (at(1, 1) ? `there is a $${at(1, 1)}$ in this box.` : 'this box is still empty.'), why: 'The box on its left, the box above it, and the first box of all must contain smaller numbers. These are three numbers, so here we need at least $4$.' },
          { goal: 'Make a standard tableau with the $2$ in the second row and the $5$ in the second row.', setup, check: () => (at(1, 0) && at(1, 0) !== 2 ? 'the first box of the second row does not contain $2$.' : at(1, 1) && at(1, 1) !== 5 ? 'the $5$ will not be in the second row.' : done()), hint: 'Fill the first column first.', why: 'There is only one such tableau: $1,3,4$ in the first row and $2,5$ below. In all, the shape $3+2$ has five standard tableaux.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Hooks and the number of standard tableaux.
  hook: {
    height: 440,
    desc: 'A field of four times four places. The boxes of the diagram are blue and contain their hook lengths. The hook of the first box is drawn in yellow.',
    draw(fig) {
      const P = fig.plane(290, 160, 74, 3.4, 2.1, true), W = 0.98, X = -2 * W, Y = 2 * W; let p = [2, 1];
      const change = () => { goals.update(); draw(); }, n = () => p.reduce((a, b) => a + b, 0);
      const tap = (/** @type {number} */ r, /** @type {number} */ c) => { p = (p[r] ?? 0) > c ? p.map((x, i) => (i >= r ? Math.min(x, c) : x)).filter((x) => x) : Array.from({ length: Math.max(p.length, r + 1) }, (_, i) => (i <= r ? Math.max(p[i] ?? 0, c + 1) : p[i])); change(); };
      function draw() {
        fig.clear(); const H = hooks(p);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const h = H[r]?.[c], on = h !== undefined, hot = on && (r === 0 || c === 0), b = box(X, Y, W, r, c); P.path(b, { close: 1, stroke: paint(on ? (hot ? 'yellow' : 'blue') : 'line'), 'stroke-width': on ? 2.5 : 1, fill: on ? wash(hot ? 'yellow' : 'blue', 16) : 'none' }); if (on) P.text(middle(X, Y, W, r, c), String(h), { ...THICK, 'font-size': 18, ...onWash(hot ? 'yellow' : 'blue') }, 0, 6); P.tap(`h${r + 1}${c + 1}`, `row ${r + 1}, column ${c + 1}`, on, b, () => tap(r, c)); }
        const f = Array.from({ length: n() }, (_, i) => i + 1).reduce((a, b) => a * b, 1), q = H.flat().reduce((a, b) => a * b, 1); fig.write(290, 346, `shape ${plus(p)}: ${many(n(), 'box')}`, { ...THICK, ...mid('blue') }); fig.write(290, 374, n() > 9 ? `${n()}! divided by the hooks` : `${f} / ${q} = ${f / q}`, THICK); fig.write(290, 402, `${standard(p)} standard tableau${standard(p) === 1 ? '' : 'x'}`, { ...THICK, ...mid('green') }); fig.write(290, 430, 'yellow: the hook of the first box', mid('mute'));
      }
      const setup = (/** @type {number[]} */ s) => () => { p = s; }, now = () => `the shape has $${n()}$ box${n() === 1 ? '' : 'es'} and $${standard(p)}$ standard tableau${standard(p) === 1 ? '' : 'x'}.`;
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Find a shape with exactly $5$ standard tableaux.', setup: setup([2, 1]), check: () => standard(p) === 5 || now(), hint: 'You know one from the last figure.', why: 'In this field $3+2$ and $3+3$ work, and their mirror images $2+2+1$ and $2+2+2$. The largest number in $3+3$ can only stand in the last corner, so $3+3$ has as many tableaux as $3+2$.' },
          { goal: 'Find a shape with $6$ boxes and exactly $16$ standard tableaux.', setup: setup([3, 3]), check: () => (n() === 6 && standard(p) === 16) || now(), hint: 'The hooks should be as small as possible. A staircase has small hooks.', why: 'The staircase $3+2+1$ has the hooks $5,3,1,3,1,1$, and $720/45=16$. No other shape with six boxes has so many tableaux.' },
          { goal: 'Find a shape with $4$ boxes and at least $4$ standard tableaux.', setup: setup([2, 2]), impossible: true, check: () => (n() !== 4 ? `the shape has $${n()}$ box${n() === 1 ? '' : 'es'}.` : now()), why: 'The five shapes $4$, $3+1$, $2+2$, $2+1+1$ and $1+1+1+1$ have $1,3,2,3,1$ standard tableaux. The products of their hook lengths are $24,8,12,8,24$, so there are never more than $\\frac{24}8=3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Symmetric polynomials of degree 3.
  balance: {
    height: 420,
    desc: 'The ten monomials of degree 3 in x, y and z in a triangle. Each box shows the coefficient of its monomial. Boxes that disagree with a box of the same kind are pink.',
    draw(fig) {
      const P = fig.plane(290, 160, 74, 3.4, 2.05, true); let c = Array(10).fill(0); c[1] = 1;
      const change = () => { goals.update(); draw(); }, terms = () => c.filter((x) => x).length;
      function draw() {
        fig.clear(); CUBES.forEach((e, i) => { const [x, y] = tri(i, 1.02, 1.52), bad = c.some((v, j) => kind(i) === kind(j) && v !== c[i]), on = c[i] > 0, col = bad ? 'pink' : on ? 'green' : 'line', b = corners(x - 0.62, y - 0.42, 1.24, 0.84); P.path(b, { close: 1, stroke: paint(col), 'stroke-width': on || bad ? 2.5 : 1.2, fill: on ? wash(col, 16) : 'var(--inset)' }); P.text([x, y], sup(e), { 'font-size': 13, ...mid('mute') }, 0, -3); P.text([x, y], String(c[i]), { ...THICK, 'font-size': 14, ...(on ? onWash(col) : mid('mute')) }, 0, 12); P.tap(`m${i}`, `${sup(e)}: coefficient ${c[i]}`, on, b, () => { c = c.map((v, j) => (j === i ? (v + 1) % 4 : v)); change(); }); });
        const ok = symmetric(c); fig.write(290, 340, ok ? 'symmetric' : 'not symmetric', { ...THICK, ...mid(ok ? 'green' : 'pink') }); fig.write(290, 370, `${terms()} monomial${terms() === 1 ? '' : 's'} with a coefficient above 0`, { ...THICK, 'font-size': 14 }); fig.write(290, 400, 'a tap adds 1; after 3 comes 0', mid('mute'));
      }
      const setup = (/** @type {number[]} */ on) => () => { c = c.map((_, i) => +on.includes(i)); }, now = () => (symmetric(c) ? `it is symmetric and has $${terms()}$ monomial${terms() === 1 ? '' : 's'}.` : 'it is not symmetric.'), WANT = [0, 1, 1, 1, 3, 1, 0, 1, 1, 0];
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Make a symmetric polynomial in which $x^2y$ has the coefficient $1$, with as few monomials as possible.', setup: setup([1]), check: () => (c[1] !== 1 ? '$x^2y$ does not have the coefficient $1$.' : !symmetric(c) ? now() : terms() === 6 || 'it is symmetric, but there are more monomials than necessary.'), hint: 'Exchange two variables. Which monomial do you get from $x^2y$?', why: 'With $x^2y$ all six monomials with a square and another variable must occur. Their sum is called $m_{2+1}$.' },
          { goal: 'Make a symmetric polynomial with exactly five monomials.', setup: setup([0, 6, 9]), impossible: true, check: () => now(), why: 'There are three families: the $3$ cubes, the $6$ monomials like $x^2y$, and $xyz$ alone. Each family occurs completely or not at all. With $3$, $6$ and $1$ one cannot make $5$.' },
          { goal: 'Multiply out: $(x+y+z)(xy+yz+zx)$.', setup: setup([4]), check: () => c.every((v, i) => v === WANT[i]) || (symmetric(c) ? 'it is symmetric, but not this product.' : now()), hint: 'In how many ways do you get $xyz$? And $x^2y$?', why: 'The product is $m_{2+1}+3xyz$, since $xyz$ is $x\\cdot yz$, $y\\cdot zx$ and $z\\cdot xy$. A product of symmetric polynomials is symmetric again.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Schur polynomial of the shape 2+1, collected tableau by tableau.
  collect: {
    height: 384,
    desc: 'On the left a diagram with two boxes in the first row and one in the second one, filled with numbers from 1 to 3. In a triangle, the ten monomials of degree 3 with the number of tableaux that have been found for each of them.',
    draw(fig) {
      const P = fig.plane(290, 138, 74, 3.4, 1.8, true), W = 0.82; let t = [2, 1, 1], got = /** @type {string[]} */ ([]);
      const change = () => { if (semi(t) && !got.includes(t.join(''))) got = [...got, t.join('')].sort(); goals.update(); draw(); }, tally = (/** @type {number} */ i) => got.filter((g) => weight([...g].map(Number)) === i).length;
      function draw() {
        fig.clear(); const ok = semi(t), here = weight(t);
        [[0, 0], [0, 1], [1, 0]].forEach(([r, c], i) => { const b = box(-3.2, 1.7, W, r, c); P.path(b, { close: 1, stroke: paint(ok ? 'blue' : 'pink'), 'stroke-width': 2.5, fill: wash(ok ? 'blue' : 'pink', 16) }); P.text(middle(-3.2, 1.7, W, r, c), String(t[i]), { ...THICK, 'font-size': 19, ...onWash(ok ? 'blue' : 'pink') }, 0, 6); P.tap(`b${i + 1}`, `row ${r + 1}, column ${c + 1}: ${t[i]}`, null, b, () => { t = t.map((x, j) => (j === i ? (x % 3) + 1 : x)); change(); }); });
        CUBES.forEach((e, i) => { const [x, y] = tri(i, 0.85, 1.24), k = tally(i), on = k > 0; P.path(corners(x - 0.62, y - 0.38, 1.24, 0.76), { close: 1, stroke: paint(i === here ? 'yellow' : on ? 'green' : 'line'), 'stroke-width': i === here ? 3.5 : on ? 2.5 : 1.2, fill: on ? wash('green', 16) : 'none' }); P.text([x, y], sup(e), { 'font-size': 12, ...mid('mute') }, 0, -3); P.text([x, y], String(k), { ...THICK, 'font-size': 13, ...(on ? onWash('green') : mid('mute')) }, 0, 10); });
        fig.write(290, 306, ok ? 'a semistandard tableau' : t[0] > t[1] ? 'the first row decreases' : 'the first column does not increase', { ...THICK, ...mid(ok ? 'green' : 'pink') }); fig.write(290, 336, `${got.length} different one${got.length === 1 ? '' : 's'} found so far`, THICK); fig.write(290, 366, 'yellow: the monomial of this filling', mid('mute'));
      }
      const setup = () => { t = [2, 1, 1]; got = []; }, now = () => `$${got.length}$ tableau${got.length === 1 ? ' has' : 'x have'} been found.`;
      const goals = fig.goals({
        state: () => [t, got],
        targets: [
          { goal: 'Find a semistandard tableau with the monomial $x^3$.', setup, impossible: true, check: () => (weight(t) !== 0 ? 'this filling has another monomial.' : 'this filling is not semistandard.'), why: 'It would have the number $1$ in all three boxes. But in the first column the numbers must increase.' },
          { goal: 'Find two different semistandard tableaux with the monomial $xyz$.', setup, check: () => tally(4) === 2 || `$${tally(4)}$ such tableau${tally(4) === 1 ? ' has' : 'x have'} been found.`, hint: 'All three numbers occur once, and $1$ must be in the first box.', why: 'So $xyz$ has the coefficient $2$. If each number occurs once, semistandard means the same as standard.' },
          { goal: 'Find all eight semistandard tableaux.', setup, check: () => got.length === 8 || now(), hint: 'Go through the numbers in the first box: with a $1$ there are six, with a $2$ there are two.', why: 'Look at the triangle: the coefficients are symmetric. The definition does not show this at all, since it treats $1,2,3$ very differently.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Schensted's insertion.
  bump: {
    height: 440,
    desc: 'Above, the numbers 1 to 5 to choose from. Below on the left the tableau P, on the right the tableau Q. The boxes that the last insertion changed are yellow.',
    draw(fig) {
      const P = fig.plane(290, 160, 74, 3.65, 2.1, true); let w = [3, 1], note = '';
      const change = () => { goals.update(); draw(); };
      fig.press('bu-c', (/** @type {string} */ v) => { note = w.length ? '' : 'there is nothing to take back'; w = v === 'back' ? w.slice(0, -1) : []; change(); });
      function draw() {
        fig.clear(); const o = insert(w);
        for (let v = 1; v <= 5; v++) { const used = w.includes(v), x = (v - 3) * 0.95, b = corners(x - 0.4, 1.35, 0.8, 0.68); P.path(b, { close: 1, stroke: paint(used ? 'line' : 'blue'), 'stroke-width': used ? 1.2 : 2.5, fill: used ? 'none' : wash('blue', 16) }); P.text([x, 1.69], String(v), { ...THICK, 'font-size': 17, ...(used ? mid('mute') : onWash('blue')) }, 0, 6); P.tap(`i${v}`, `insert ${v}`, used, b, () => { if (used) note = `${v} is already in the tableau`; else { note = ''; w = [...w, v]; } change(); }); }
        for (const [T, X, s] of /** @type {[number[][], number, string][]} */ ([[o.P, -3.4, 'P'], [o.Q, 0.35, 'Q']])) { P.text([X + 0.1, 0.98], s, { ...THICK, 'font-size': 16, ...mid(s === 'P' ? 'blue' : 'violet') }, 0, 5); T.forEach((R, r) => R.forEach((v, c) => { const hot = s === 'P' ? o.path.some(([a, b]) => a === r && b === c) : v === w.length, col = hot ? 'yellow' : s === 'P' ? 'blue' : 'violet'; P.path(box(X, 0.72, 0.54, r, c), { close: 1, stroke: paint(col), 'stroke-width': hot ? 3 : 1.8, fill: wash(col, 16) }); P.text(middle(X, 0.72, 0.54, r, c), String(v), { ...THICK, 'font-size': 15, ...onWash(col) }, 0, 5); })); }
        const m = o.moved, sh = o.P.map((R) => R.length); fig.write(290, 346, `inserted: ${w.join(', ') || 'nothing yet'}`, { ...THICK, ...mid('blue') }); fig.write(290, 374, `shape ${plus(sh)}`, THICK); fig.write(290, 402, m.length ? `pushed down: ${m.join(', ')}` : 'nothing was pushed down', mid('yellow')); fig.write(290, 430, note || 'tap a number to insert it', mid('mute'));
      }
      const setup = (/** @type {number[]} */ s) => () => { w = s; note = ''; }, all = () => w.length === 5, left = () => `$${w.length}$ of $5$ numbers are inserted.`, o = () => insert(w);
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Begin with $3$, insert all five numbers, and get a first row with four boxes.', setup: setup([]), check: () => (w.length && w[0] !== 3 ? 'the first number is not $3$.' : !all() ? left() : o().P[0].length === 4 || `the first row has $${o().P[0].length}$ box${o().P[0].length === 1 ? '' : 'es'}.`), hint: 'The first row gets longer whenever the new number is larger than all numbers in it.', why: 'The only order is $3,1,2,4,5$. It contains the increasing part $1,2,4,5$ with four numbers. We will see that this is no accident.' },
          { goal: 'Insert all five numbers so that no row and no column has more than two boxes.', setup: setup([]), impossible: true, check: () => (!all() ? left() : 'some row or some column has more than two boxes.'), why: 'Such a shape has at most four boxes, but there are five numbers. Together with the theorem below this gives: in any order of five numbers there are three that increase or three that decrease.' },
          { goal: 'Insert all five numbers so that $P=Q$ and the shape is $3+2$.', setup: setup([]), check: () => (!all() ? left() : o().P.map((R) => R.length).join() !== '3,2' ? `the shape is $${plus(o().P.map((R) => R.length))}$.` : String(o().P) === String(o().Q) || '$P$ and $Q$ are different.'), hint: 'Exchange neighbours: begin with $2,1$.', why: 'For example $2,1,4,3,5$. One can prove: $P=Q$ happens exactly if the permutation is its own inverse, that is if it only exchanges some pairs and leaves the other numbers in their places.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Restriction from one symmetric group to the smaller one.
  branch: {
    height: 460,
    desc: 'All partitions of 1 to 5 as small diagrams, one row for each number. Lines join two diagrams that differ by one box. The chosen diagram is yellow, and the diagrams that remain after taking a box away are green.',
    draw(fig) {
      const P = fig.plane(290, 176, 74, 3.7, 2.36, true), L = [1, 2, 3, 4, 5].map((n) => partitions(n)); let s = '3+1';
      const change = () => { goals.update(); draw(); }, at = (/** @type {number} */ r, /** @type {number} */ i) => /** @type {Pt} */ ([(i - (L[r].length - 1) / 2) * 1.05, 1.95 - 0.97 * r]), S = () => s.split('+').map(Number), n = () => S().reduce((a, b) => a + b, 0);
      function draw() {
        fig.clear(); const low = smaller(S()).map(plus);
        L.forEach((row, r) => row.forEach((p, i) => { if (r) for (const q of smaller(p)) { const j = L[r - 1].findIndex((x) => plus(x) === plus(q)), hot = plus(p) === s; P.path([at(r, i), at(r - 1, j)], { stroke: paint(hot ? 'green' : 'line'), 'stroke-width': hot ? 3.5 : 1.3 }); } }));
        L.forEach((row, r) => row.forEach((p, i) => { const [x, y] = at(r, i), k = plus(p), on = k === s, col = on ? 'yellow' : low.includes(k) ? 'green' : 'mute', a = 0.125, X = x - (p[0] * a) / 2, Y = y + (p.length * a) / 2, b = corners(x - 0.42, y - 0.4, 0.84, 0.8); P.path(b, { close: 1, stroke: paint(col === 'mute' ? 'line' : col), 'stroke-width': on ? 3 : 1.2, fill: 'var(--panel)' }); p.forEach((m, q) => { for (let c = 0; c < m; c++) P.path(box(X, Y, a, q, c), { close: 1, stroke: paint('panel'), 'stroke-width': 0.8, fill: paint(col) }); }); P.tap(`p${k}`, `the partition ${k}`, on, b, () => { s = k; change(); }); }));
        const f = low.map((k) => standard(k.split('+').map(Number))); fig.write(290, 370, `shape ${s}: dimension ${standard(S())}`, { ...THICK, ...mid('yellow') }); fig.write(290, 398, n() > 1 ? `${standard(S())} = ${f.join(' + ')}` : 'the smallest group', { ...THICK, ...mid('green') }); fig.write(290, 430, `squares for n = ${n()}: ${L[n() - 1].reduce((a, p) => a + standard(p) ** 2, 0)} in all`, mid('mute'));
      }
      const setup = (/** @type {string} */ k) => () => { s = k; }, parts = () => smaller(S()).length;
      const goals = fig.goals({
        state: () => s,
        targets: [
          { goal: 'Find a partition of $4$ with a dimension larger than $1$ whose representation stays irreducible for $S_3$.', setup: setup('3+1'), check: () => (n() !== 4 ? 'this is not a partition of $4$.' : standard(S()) === 1 ? 'the dimension is $1$.' : parts() === 1 || `it falls into $${parts()}$ parts.`), hint: 'Only one box may be a corner that can be taken away.', why: 'A square has only one corner. The representation of $2+2$ and the one of $2+1$ both have dimension $2$.' },
          { goal: 'Find a partition with dimension $6$.', setup: setup('3+1'), check: () => standard(S()) === 6 || `the dimension is $${standard(S())}$.`, hint: 'The dimension is the sum of the dimensions of the green diagrams.', why: 'For $3+1+1$ we get $6=3+3$. The diagram is its own mirror image.' },
          { goal: 'Find a partition of $5$ whose representation falls into three parts for $S_4$.', setup: setup('3+2'), impossible: true, check: () => (n() !== 5 ? 'this is not a partition of $5$.' : `it falls into $${parts()}$ part${parts() === 1 ? '' : 's'}.`), why: 'Three corners need rows of three different lengths. The smallest such diagram is $3+2+1$, and it has six boxes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
