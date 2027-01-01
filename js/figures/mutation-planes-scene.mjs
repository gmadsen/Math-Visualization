// ABOUTME: The figures of the page on cluster algebras: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/mutation-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
/** The matrix of a quiver after the mutation at k. @param {number[][]} B @param {number} k */
export const mutate = (B, k) => B.map((r, i) => r.map((b, j) => (i === k || j === k ? 0 - b : b + Math.max(0, r[k]) * Math.max(0, B[k][j]) - Math.max(0, -r[k]) * Math.max(0, -B[k][j]))));
/** The sequence with x(n−1) x(n+1) = x(n)^b + 1, from 1, 1 on. @param {number} b @param {number} n */
export const sequence = (b, n) => { const s = [1n, 1n]; while (s.length < n) s.push((s[s.length - 1] ** BigInt(b) + 1n) / s[s.length - 2]); return s.slice(0, n); };
/** Laurent polynomials in two variables as maps from exponents "i,j" to coefficients. @typedef {Map<string, number>} Poly */
/** @param {Poly} p @param {Poly} q @returns {Poly} */
export const times = (p, q) => { const out = new Map(); for (const [a, c] of p) for (const [b, d] of q) { const [i, j] = a.split(',').map(Number), [k, l] = b.split(',').map(Number), e = `${i + k},${j + l}`; out.set(e, (out.get(e) ?? 0) + c * d); } return out; };
const top = (/** @type {Poly} */ p) => [...p.keys()].map((e) => e.split(',').map(Number)).reduce((a, b) => (b[0] > a[0] || (b[0] === a[0] && b[1] > a[1]) ? b : a));
/** The exact quotient p / q. @param {Poly} p @param {Poly} q @returns {Poly} */
export const over = (p, q) => { const rest = new Map(p), out = new Map(), [k, l] = top(q), c = /** @type {number} */ (q.get(`${k},${l}`)); for (let step = 0; rest.size; step++) { if (step > 999) throw new Error('no exact quotient'); const [i, j] = top(rest), d = /** @type {number} */ (rest.get(`${i},${j}`)) / c; out.set(`${i - k},${j - l}`, d); for (const [e, x] of times(new Map([[`${i - k},${j - l}`, d]]), q)) { const y = (rest.get(e) ?? 0) - x; if (y) rest.set(e, y); else rest.delete(e); } } return out; };
/** The variable number n ≥ 1 of the sequence, as a polynomial in the first two. @param {number} b @param {number} n */
export const variable = (b, n) => { /** @type {Poly[]} */ const s = [new Map([['1,0', 1]]), new Map([['0,1', 1]])]; while (s.length < n) { let p = new Map([['0,0', 1]]); for (let i = 0; i < b; i++) p = times(p, s[s.length - 1]); p.set('0,0', (p.get('0,0') ?? 0) + 1); s.push(over(p, s[s.length - 2])); } return s[n - 1]; };
/** Do two diagonals of a polygon cross inside? @param {number[]} d @param {number[]} e */
export const cross = ([a, b], [c, d]) => (a < c && c < b && b < d) || (c < a && a < d && d < b);
/** The nine diagonals of a hexagon with the corners 0, …, 5. */
export const DIAGONALS = range(0, 5).flatMap((i) => range(i + 2, 5).filter((j) => j - i < 5).map((j) => [i, j]));
/** The triangulation after the diagonal number k was exchanged. @param {number[][]} T @param {number} k */
export const flip = (T, k) => T.map((d, i) => (i === k ? /** @type {number[]} */ (DIAGONALS.find((e) => String(e) !== String(d) && T.every((f, j) => j === k || (String(f) !== String(e) && !cross(e, f))))) : d));

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: r > 20 ? 72 : 28 }, (_, i, n = r > 20 ? 36 : 14) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / n), z[1] + r * Math.sin((Math.PI * i) / n)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
const big = (/** @type {number | bigint} */ x) => String(x).replace('-', '−').replace(/\B(?=(\d{3})+$)/g, ' '), frac = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return a === 0 ? '0' : b / x === 1 ? String(a / x) : `${a / x}/${b / x}`; };
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
const sup = (/** @type {number | string} */ n) => [...String(n)].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])).join('');
export const FIGURES = {
  // Which quivers can we reach?
  quiver: {
    height: 300, last: 250,
    desc: 'Three numbered points with arrows between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const START0 = [[0, 1, 0], [-1, 0, 1], [0, -1, 0]], Z = /** @type {Pt[]} */ ([[-92, -58], [0, 74], [92, -58]]); let B = START0, n = 0; const change = () => { goals.update(); draw(); }; const text = () => [[0, 1], [1, 2], [0, 2]].filter(([i, j]) => B[i][j]).map(([i, j]) => (B[i][j] > 0 ? `${i + 1} → ${j + 1}` : `${j + 1} → ${i + 1}`)), is = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => B[0][1] === a && B[1][2] === b && B[0][2] === c; fig.press('zc-m', (/** @type {string} */ v) => { if (v === '0') { B = START0; n = 0; } else { B = mutate(B, +v - 1); n += 1; } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) if (B[i][j]) go(P, B[i][j] > 0 ? Z[i] : Z[j], B[i][j] > 0 ? Z[j] : Z[i], 15, 'blue', 3); Z.forEach((z, i) => disk(P, z, String(i + 1), true, 'yellow'));
        const l = lines(fig, 312); l(48, `mutations: ${n}`, BOLD); text().forEach((t, i) => l(84 + 24 * i, t, bold('blue')));
      }
      const start = () => { B = START0; n = 0; };
      const goals = fig.goals({
        state: () => [n, ...B.flat()],
        targets: [
          { goal: 'Turn all arrows around: reach $1\\leftarrow2\\leftarrow3$.', setup: start, check: () => (is(-1, -1, 0) || 'the arrows are different.'), why: 'Mutate at $1$ and at $3$. At an end point of the quiver only the arrows at this point turn around.' },
          { goal: 'Reach the circle $1\\to2\\to3\\to1$.', setup: start, check: () => (is(1, 1, -1) || (is(-1, -1, 1) ? 'this circle goes the other way.' : 'the arrows are different.')), why: 'For example mutate at $1$, $3$ and $2$. A mutation in the middle of a path adds an arrow.' },
          { goal: 'Reach a quiver with two arrows between the same two points.', setup: start, impossible: true, check: () => 'there is at most one arrow between two points.', why: 'There are only finitely many quivers here, and none of them has a double arrow. In section 4 we see why.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Are all numbers whole?
  pair: {
    height: 300, last: 250,
    desc: 'Two disks with numbers, and bars for the numbers so far.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let b = 1, L = 1n, R = 1n, /** @type {bigint[]} */ seen = [1n, 1n], last = '', note = '', turns = 0; const again = () => { L = 1n; R = 1n; seen = [1n, 1n]; last = ''; note = ''; turns = 0; }; const change = () => { goals.update(); draw(); }; const showB = fig.choice('zc-b', () => String(b), (/** @type {string} */ v) => { b = +v; again(); change(); }); fig.press('zc-p', (/** @type {string} */ v) => { note = ''; if (v === '0') again(); else { const other = v === 'l' ? R : L, old = v === 'l' ? L : R, next = (other ** BigInt(b) + 1n) / old; if (next > 99999999n) note = 'the next number is too long'; else { if (v === 'l') L = next; else R = next; if (v === last) { seen = seen.slice(0, -1); last = ''; turns = 0; } else { seen = [...seen, next]; last = v; turns += 1; } } } change(); });
      function draw() {
        showB(); fig.clear(); frame(P, 142, 126); for (const [x, t, v] of /** @type {[number, string, bigint][]} */ ([[-70, 'x', L], [70, 'y', R]])) { P.path(corners(x - 56, 52, 112, 40), { close: 1, fill: wash(t === 'x' ? 'blue' : 'yellow', 26), stroke: paint(t === 'x' ? 'blue' : 'yellow') }); P.text([x, 72], big(v), { ...NUM, 'font-size': 17 }, 0, 5); P.text([x, 106], t, { ...SMALL, 'font-size': 15 }, 0, 4); } P.path([[-130, -104], [130, -104]], { stroke: paint('mute') }); const S = seen.slice(-10); S.forEach((v, i) => P.path(corners(-126 + 26 * i, -104, 20, 6 + 7 * Math.log2(Number(v))), { close: 1, fill: paint('green'), stroke: 'none' }));
        const l = lines(fig, 312); l(48, `b = ${b}`, BOLD); l(72, 'the numbers so far:', START); seen.slice(-6).forEach((v, i) => l(96 + 19 * i, big(v), bold('green'))); if (note) l(222, note, bold('mute'));
      }
      const start = () => { b = 1; again(); };
      const goals = fig.goals({
        state: () => [b, Number(L), Number(R), seen.length, last.length],
        targets: [
          { goal: 'Reach the number $13$.', setup: start, check: () => (L === 13n || R === 13n || `the numbers are $${L}$ and $${R}$.`), why: 'Take $b=2$: the numbers are $1,1,2,5,13,\\dots$' },
          { goal: 'Return to $x=y=1$ without changing the same number twice in a row.', setup: start, check: () => (turns < 2 ? 'make some steps first.' : (L === 1n && R === 1n) || `the numbers are $${L}$ and $${R}$.`), why: 'For $b=1$ the numbers are $1,1,2,3,2,1,1,\\dots$, so this takes five steps.' },
          { goal: 'Reach a number that is not whole.', setup: start, impossible: true, check: () => 'both numbers are whole.', why: 'Each new number is a quotient, but every division works without a remainder. This is the subject of section 3.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do the new variables look like?
  newton: {
    height: 300, last: 250,
    desc: 'Points of a grid with numbers on some of them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zc-n', 3, () => change()); let b = 1; const change = () => { goals.update(); draw(); }; const V = () => variable(b, S.v), low = () => [0, 1].map((k) => Math.max(0, ...[...V().keys()].map((e) => -Number(e.split(',')[k])))), most = () => Math.max(...V().values()), showB = fig.choice('zc-c', () => String(b), (/** @type {string} */ v) => { b = +v; change(); });
      function draw() {
        S.show(String(S.v)); showB(); fig.clear(); frame(P, 142, 126); const u = 18, at = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ ([u * i - 9, u * j - 27]); for (const i of range(-6, 7)) for (const j of range(-4, 8)) P.dot(at(i, j), 1.5, paint('mute')); P.path([at(-7, 0), at(8, 0)], { stroke: paint('mute') }); P.path([at(0, -5), at(0, 8.3)], { stroke: paint('mute') }); for (const [e, c] of V()) { const [i, j] = e.split(',').map(Number); ring(P, at(i, j), 9, { fill: paint(i < 0 || j < 0 ? 'yellow' : 'blue'), stroke: 'none' }); P.text(at(i, j), String(c), { ...NUM, 'font-size': 12, fill: 'var(--on-accent)' }, 0, 4); }
        const d = low(), l = lines(fig, 312); l(48, `terms: ${V().size}`, BOLD); l(72, `largest coefficient: ${most()}`, BOLD); l(108, `denominator: ${[0, 1].filter((k) => d[k]).map((k) => `x${'₁₂'[k]}${d[k] > 1 ? sup(d[k]) : ''}`).join('') || '1'}`, bold('yellow'));
      }
      const start = () => { S.v = 3; b = 1; };
      const goals = fig.goals({
        state: () => [b, S.v],
        targets: [
          { goal: 'Find a variable with the denominator $x_1^2x_2$.', setup: start, check: () => (low()[0] === 2 && low()[1] === 1 || 'the denominator is different.'), why: '$b=2$ and $n=4$.' },
          { goal: 'Find a variable with a coefficient that is larger than $5$.', setup: start, check: () => (most() > 5 || `the largest coefficient is $${most()}$.`), why: '$b=2$ and $n\\ge6$.' },
          { goal: 'Find a variable with a negative coefficient.', setup: start, impossible: true, check: () => 'all coefficients are positive.', why: 'For quivers Kyungyong Lee and Ralf Schiffler proved that this never happens. Nothing in the rule makes it obvious: a quotient of polynomials with positive coefficients can have negative ones, for example $\\frac{1+x^3}{1+x}=1-x+x^2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which triangulations are there?
  hexagon: {
    height: 300, last: 250,
    desc: 'A hexagon that is cut into triangles by three numbered diagonals.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const START0 = [[0, 2], [2, 5], [3, 5]]; let T = START0, n = 0; const change = () => { goals.update(); draw(); }; const fan = () => range(0, 5).find((c) => T.every((d) => d.includes(c))), tri = () => T.every((d) => d[1] - d[0] !== 3); fig.press('zc-f', (/** @type {string} */ v) => { if (v === '0') { T = START0; n = 0; } else { T = flip(T, +v - 1); n += 1; } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ i, r = 98) => /** @type {Pt} */ ([r * Math.sin((Math.PI * i) / 3), r * Math.cos((Math.PI * i) / 3)]); P.path(range(0, 5).map((i) => at(i)), { close: 1, fill: wash('blue', 14), stroke: paint('blue'), 'stroke-width': 2.4 }); range(0, 5).forEach((i) => P.text(at(i, 113), String(i), { ...SMALL, 'font-size': 14 }, 0, 5)); T.forEach(([i, j]) => P.path([at(i), at(j)], { stroke: paint('yellow'), 'stroke-width': 2.6 })); T.forEach(([i, j], k) => { const a = at(i), c = at(j), s = j - i === 3 ? 0.36 : 0.5; disk(P, [a[0] + s * (c[0] - a[0]), a[1] + s * (c[1] - a[1])], String(k + 1), true, 'yellow'); });
        const l = lines(fig, 312); l(48, `flips: ${n}`, BOLD); T.forEach(([i, j], k) => l(84 + 22 * k, `${k + 1}: from ${i} to ${j}`, bold('yellow')));
      }
      const start = () => { T = START0; n = 0; };
      const goals = fig.goals({
        state: () => [n, ...T.flat()],
        targets: [
          { goal: 'Make the three diagonals meet in the corner $0$.', setup: start, check: () => (fan() === 0 || (fan() === undefined ? 'they do not all end in the same corner.' : `they meet in the corner $${fan()}$.`)), why: 'Flip $2$ and then $3$.' },
          { goal: 'Make the three diagonals form a triangle.', setup: start, check: () => (tri() || 'one of the diagonals goes to the opposite corner.'), why: 'For example flip $1$ and then $2$.' },
          { goal: 'Find a triangulation in which no triangle has two sides of the hexagon.', setup: start, impossible: true, check: () => 'there is a corner at which no diagonal ends.', why: 'There are $6$ sides and only $4$ triangles. So some triangle has two sides.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which objects fit together?
  strip: {
    height: 300, last: 250,
    desc: 'Nine points in three rows with arrows, two of them chosen.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zc-x', 0, () => change()), T = slider(fig, 'zc-y', 1, () => change()), O = [[0, 2], [0, 3], [0, 4], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 5]]; const change = () => { goals.update(); draw(); }; const X = () => O[S.v], Y = () => O[T.v], same = () => S.v === T.v, ext = () => (cross(X(), Y()) ? 1 : 0), third = () => O.filter((d) => String(d) !== String(X()) && String(d) !== String(Y()) && !cross(d, X()) && !cross(d, Y())), pairs = () => (same() || ext() ? [] : third()), full = () => pairs().length;
      function draw() {
        S.show(X().join('')); T.show(Y().join('')); fig.clear(); frame(P, 142, 126); const at = (/** @type {number[]} */ [i, j]) => /** @type {Pt} */ ([-118 + 39 * (i + j - 2), -66 + 62 * (j - i - 2)]); for (const d of O) for (const e of [[d[0], d[1] + 1], [d[0] + 1, d[1]]]) if (O.some((o) => String(o) === String(e))) go(P, at(d), at(e), 14, 'mute', 1.6); for (const d of O) { const me = d === X() || d === Y(), good = pairs().includes(d); disk(P, at(d), d.join(''), me || good, me ? 'yellow' : 'green'); }
        const l = lines(fig, 312); l(48, `X = ${X().join('')}, Y = ${Y().join('')}`, bold('yellow')); if (same()) l(84, 'X and Y are equal', START); else l(84, `dim Ext¹(X, Y) = ${ext()}`, bold(ext() ? 'pink' : 'green')); if (full()) l(108, `both fit together with: ${full()}`, bold('green'));
      }
      const start = () => { S.v = 0; T.v = 1; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find two objects from the middle row with $\\mathrm{Ext}^1(X,Y)\\ne0$.', setup: start, check: () => (X()[1] - X()[0] !== 3 || Y()[1] - Y()[0] !== 3 ? 'not both are in the middle row.' : ext() === 1 || 'this is $0$.'), why: 'Any two different ones. They are the three long diagonals of the hexagon.' },
          { goal: 'Find $X\\ne Y$ that fit together, such that both objects that complete them are in the middle row.', setup: start, check: () => (same() ? '$X$ and $Y$ are equal.' : ext() ? '$X$ and $Y$ do not fit together.' : pairs().every((d) => d[1] - d[0] === 3) || 'one of them is in another row.'), why: 'For example $02$ and $35$. The other two are $03$ and $25$, the diagonals of one quadrilateral.' },
          { goal: 'Find $X\\ne Y$ that fit together, such that only one object completes them.', setup: start, impossible: true, check: () => (same() ? '$X$ and $Y$ are equal.' : ext() ? '$X$ and $Y$ do not fit together.' : 'there are two such objects.'), why: 'Without the third diagonal there is a quadrilateral, and it has two diagonals. So there are always exactly two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many minors must we check?
  minors: {
    height: 300, last: 250,
    desc: 'A plane with two curves and a point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'zc-a', 7, () => change()), T = slider(fig, 'zc-d', 7, () => change()); const change = () => { goals.update(); draw(); }; const a = () => S.v - 6, d = () => T.v - 6, det = () => a() * d() - 6, all = () => a() > 0 && d() > 0 && det() > 0;
      function draw() {
        S.show(neg(a())); T.show(neg(d())); fig.clear(); frame(P, 142, 126); axes(P, 128, 116); const u = 17, k = 6.7; for (const s of [1, -1]) { const c = range(0, 40).map((i) => { const x = (6 / k) * (k * k / 6) ** (i / 40); return /** @type {Pt} */ ([s * u * x, (s * u * 6) / x]); }); P.path([...c, [s * u * k, s * u * k]], { close: 1, fill: wash(s > 0 ? 'green' : 'pink', 26), stroke: 'none' }); P.path(c, { stroke: paint(s > 0 ? 'green' : 'pink'), 'stroke-width': 2.2, fill: 'none' }); } P.text([122, -14], 'a', { ...SMALL, 'font-size': 15 }, 0, 4); P.text([-12, 108], 'd', { ...SMALL, 'font-size': 15 }, 0, 4); P.dot([u * a(), u * d()], 6.5, paint('yellow'));
        const l = lines(fig, 312); l(48, `a = ${neg(a())}, b = 2, c = 3, d = ${neg(d())}`, BOLD); l(84, `ad − bc = ${neg(det())}`, bold(det() > 0 ? 'green' : 'pink')); l(108, all() ? 'all five are positive' : 'not all five are positive', bold(all() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 7; T.v = 7; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Make all five numbers $a,b,c,d$ and $ad-bc$ positive.', setup: start, check: () => (all() || 'not all are positive.'), why: 'For example $a=3$, $d=4$. The point must be in the green region.' },
          { goal: 'Find $ad-bc\\gt0$, but not all five numbers positive.', setup: start, check: () => (det() <= 0 ? '$ad-bc$ is not positive.' : !all() || 'all five are positive.'), why: 'The pink region: $a$ and $d$ are both negative. So it is not enough to check $b$, $c$ and $ad-bc$.' },
          { goal: 'Find $a\\gt0$ and $ad-bc\\gt0$, but $d\\le0$.', setup: start, impossible: true, check: () => (a() <= 0 ? '$a$ is not positive.' : det() <= 0 ? '$ad-bc$ is not positive.' : '$d$ is positive.'), why: '$ad=(ad-bc)+bc$ is positive, because $b$ and $c$ are. So if $a$, $b$, $c$ and $ad-bc$ are positive, $d$ is too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
