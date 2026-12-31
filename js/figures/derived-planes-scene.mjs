// ABOUTME: The figures of the page on derived categories: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/derived-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { arrow } from './plane-chart.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** @param {number} a @param {number} b @returns {number} */
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** The cohomology of ℤ –2→ ℤ in the degrees 0 and 1, plus a piece ℤ –k→ ℤ from each degree in `on`: rank and torsion in each degree from −1 to 2. @param {number} k @param {number[]} on */
export const cohomology = (k, on) => range(-1, 2).map((d) => { const ends = on.filter((s) => s + 1 === d).length, starts = on.filter((s) => s === d).length; return { rank: k ? 0 : ends + starts, torsion: [...(d === 1 ? [2] : []), ...(k > 1 ? Array(ends).fill(k) : [])] }; });
/** The dimensions of the cohomology of a cone in the degrees −1, 0, 1, for a map X → Y whose cohomology has the dimension 2 in the degrees 0 and 1, by its ranks there. @param {number} r0 @param {number} r1 */
export const cone = (r0, r1) => [2 - r0, 2 - r0 + 2 - r1, 2 - r1];
/** Kernel and image of x ↦ nx on ℤ/m. @param {number} n @param {number} m */
export const times = (n, m) => ({ kernel: range(0, m - 1).filter((x) => mod(n * x, m) === 0), image: range(0, m - 1).filter((y) => range(0, m - 1).some((x) => mod(n * x, m) === y)) });
/** The dimensions of a complex in the degrees −2 to 2 whose cohomology has the dimensions h and whose four differentials have the rank 1, and of its two parts when it is cut after the degree n. @param {number[]} h @param {number} n */
export const cut = (h, n) => { const r = (/** @type {number} */ d) => +(d >= -2 && d <= 1), H = (/** @type {number} */ d) => h[d + 2], D = range(-2, 2); return { whole: D.map((d) => H(d) + r(d) + r(d - 1)), low: D.map((d) => (d < n ? H(d) + r(d) + r(d - 1) : d === n ? H(d) + r(d - 1) : 0)), high: D.map((d) => (d > n + 1 ? H(d) + r(d) + r(d - 1) : d === n + 1 ? H(d) + r(d) : 0)) }; };
/** The dimensions of H⁰ and H¹ of 𝒪(d) on the projective line: monomials xⁱyʲ with i + j = d, both exponents ≥ 0, or both < 0. @param {number} d */
export const line = (d) => [range(-12, 12).filter((i) => i >= 0 && d - i >= 0).length, range(-12, 12).filter((i) => i < 0 && d - i < 0).length];

const SIGN = { 'font-size': 17, 'font-weight': 700 };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // A homotopy.
  homotopy: {
    height: 300, last: 250,
    desc: 'Two copies of a complex with the group of whole numbers in the degrees 0 and 1, one above the other. Blue arrows go down: the chain map f. The pink arrow goes from the upper right to the lower left: the map s.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'dh-a', 2, () => change()), M = slider(fig, 'dh-f', 3, () => change()), U = slider(fig, 'dh-s', 0, () => change()), change = () => { goals.update(); draw(); }, rest = () => M.v - A.v * U.v;
      function draw() {
        A.show(num(A.v)); M.show(num(M.v)); U.show(num(U.v)); fig.clear();
        for (const x of [-82, 82]) for (const y of [72, -52]) P.text([x, y], 'ℤ', SIGN, 0, 6);
        for (const y of [72, -52]) { arrow(P, [-62, y], [124, 0], paint('mute')); P.text([0, y], `d = ${num(A.v)}`, mid('mute'), 0, y > 0 ? -10 : 23); }
        for (const x of [-82, 82]) { arrow(P, [x, 54], [0, -88], paint('blue')); P.text([x, 10], num(M.v), thick('blue'), x > 0 ? 18 : -18, 5); }
        arrow(P, [66, 58], [-132, -96], paint('pink')); P.text([0, 10], `s = ${num(U.v)}`, thick('pink'), 36, 20);
        P.text([-82, -104], 'degree 0', mid('mute')); P.text([82, -104], 'degree 1', mid('mute'));
        const l = lines(fig, 312), k = mod(M.v, A.v); l(48, `f = multiplication by ${num(M.v)}`, bold('blue')); l(84, `ds + sd = ${num(A.v)} · ${U.v < 0 ? `(${num(U.v)})` : num(U.v)} = ${num(A.v * U.v)}`, bold('pink')); l(120, `f − (ds + sd) = ${num(rest())}`, bold(rest() ? 'yellow' : 'green')); l(156, rest() ? 's does not show that f ≃ 0' : 's shows that f ≃ 0', BOLD); l(204, `H^1 = ${A.v === 1 ? '0' : `ℤ/${A.v}`}`); l(228, A.v === 1 ? 'the cohomology is 0' : `f acts on H^1 as ${k ? `${k}, not 0` : '0'}`, bold(k ? 'yellow' : 'green'));
      }
      const setup = () => { A.v = 2; M.v = 3; U.v = 0; };
      const goals = fig.goals({
        state: () => [A.v, M.v, U.v],
        targets: [
          { goal: 'Take $d=2$ and $f=4$. Find an $s$ that shows $f\\simeq0$.', setup, check: () => (A.v !== 2 ? 'choose $d=2$.' : M.v !== 4 ? 'choose $f=4$.' : rest() === 0 || `$f-(ds+sd)=${rest()}$.`), hint: 'In both degrees $ds+sd$ is $2s$.', why: 'With $s=2$ we have $ds+sd=4=f$ in both degrees. In degree $0$ this is $sd$, and in degree $1$ it is $ds$.' },
          { goal: 'Make the identity $f=1$ homotopic to $0$.', setup, check: () => (M.v !== 1 ? 'choose $f=1$.' : rest() === 0 || `$f-(ds+sd)=${rest()}$.`), hint: 'Which $d$ can you choose, so that $d\\cdot s=1$?', why: 'For $d=1$ take $s=1$. This complex has no cohomology, and in the homotopy category it is isomorphic to $0$.' },
          { goal: 'Take $d=2$ and $f=3$. Find an $s$ that shows $f\\simeq0$.', setup, impossible: true, check: () => (A.v !== 2 ? 'choose $d=2$.' : M.v !== 3 ? 'choose $f=3$.' : `$f-(ds+sd)=${rest()}$.`), why: 'The number $2s$ is even. We also see it on cohomology: $f=3$ acts on $H^1=\\mathbb Z/2$ as the identity, and a map that is homotopic to $0$ acts as $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Adding pieces to a complex.
  pieces: {
    height: 300, last: 250,
    desc: 'Four columns for the degrees −1 to 2. The blue row is a fixed complex with the number 2. The other three rows are pieces that the reader can add: two copies of the whole numbers with an arrow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), X = (/** @type {number} */ d) => -44 + 76 * d; let k = 1, on = /** @type {number[]} */ ([]); const change = () => { goals.update(); draw(); }, show = fig.choice('dp-k', () => String(k), (/** @type {string} */ v) => { k = +v; change(); });
      const words = () => cohomology(k, on).map((h) => [...h.torsion.map((t) => `ℤ/${t}`), ...(h.rank ? [h.rank === 1 ? 'ℤ' : `ℤ^${h.rank}`] : [])].join(' ⊕ ') || '0'), same = () => words().join() === '0,0,ℤ/2,0';
      function draw() {
        show(); fig.clear();
        const row = (/** @type {number} */ s, /** @type {number} */ y, /** @type {string} */ t, /** @type {string} */ c) => { for (const d of [s, s + 1]) P.text([X(d), y], 'ℤ', { ...SIGN, ...mid(c) }, 0, 6); arrow(P, [X(s) + 14, y], [50, 0], paint(c)); P.text([X(s) + 36, y], t, thick(c), 0, -9); };
        row(0, 88, '2', 'blue');
        for (const s of [-1, 0, 1]) { const y = 28 - 52 * (s + 1), box = corners(X(s) - 18, y - 19, 112, 46), own = on.includes(s); P.path(box, { close: 1, fill: own ? wash('yellow', 12) : 'var(--inset)', stroke: paint(own ? 'yellow' : 'line'), 'stroke-width': own ? 2.5 : 1.5 }); row(s, y, String(k), own ? 'yellow' : 'mute'); P.tap('p' + (s + 1), `the piece in the degrees ${num(s)} and ${num(s + 1)}, ${own ? 'added' : 'not added'}`, own, box, () => { on = own ? on.filter((t) => t !== s) : [...on, s].sort(); change(); }); }
        for (const d of range(-1, 2)) P.text([X(d), -118], num(d), mid('mute'));
        const l = lines(fig, 312), W = words(), G = range(-1, 2).map((d) => +(d === 0 || d === 1) + on.filter((s) => s === d || s + 1 === d).length); l(30, 'chain groups and cohomology', BOLD); W.forEach((w, i) => l(66 + 34 * i, `degree ${num(i - 1)}: ${G[i] ? (G[i] > 1 ? `ℤ^${G[i]}` : 'ℤ') : '0'},  H = ${w}`, w === (i === 2 ? 'ℤ/2' : '0') ? START : bold('pink'))); l(216, on.length ? (same() ? 'the cohomology is the same' : 'the cohomology is different') : 'no piece added', bold(same() ? 'green' : 'pink')); l(240, 'tap a box to add or remove it');
      }
      const setup = () => { k = 1; on = []; };
      const goals = fig.goals({
        state: () => [k, on],
        targets: [
          { goal: 'Change the chain group in degree $2$, but keep the cohomology in every degree.', setup, check: () => (!on.includes(1) ? 'in degree $2$ the group is still $0$.' : same() || 'the cohomology is different now.'), hint: 'A piece $\\mathbb Z\\to\\mathbb Z$ has no cohomology if its map is an isomorphism.', why: 'The new piece has the number $1$. If you add only this piece, the chain groups are $\\mathbb Z,\\mathbb Z^2,\\mathbb Z$ in the degrees $0,1,2$, and before they were $\\mathbb Z,\\mathbb Z,0$. The inclusion of the old complex changes no cohomology.' },
          { goal: 'Make $H^2=\\mathbb Z/3$, and keep the other cohomology groups.', setup, check: () => words().join() === '0,0,ℤ/2,ℤ/3' || 'the four groups are not right yet.', hint: 'The cohomology of $\\mathbb Z\\xrightarrow{3}\\mathbb Z$ is $\\mathbb Z/3$, in the second degree.', why: 'The piece in the degrees $1$ and $2$ with the number $3$ adds $\\mathbb Z/3$ in degree $2$ and nothing in degree $1$.' },
          { goal: 'Add a piece with the number $3$ or $0$, and keep the cohomology in every degree.', setup, impossible: true, check: () => (k === 1 ? 'choose the number $3$ or $0$.' : !on.length ? 'add a piece.' : 'the cohomology is different now.'), why: 'The cohomology of a direct sum is the direct sum of the cohomologies. The number $3$ adds a $\\mathbb Z/3$, and the number $0$ adds $\\mathbb Z$ in two degrees.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A roof.
  roof: {
    height: 300, last: 250,
    desc: 'Three complexes in rows, with the degrees −1 and 0. In the middle the complex P with two copies of the whole numbers. A green arrow goes up from P to the finite group, a blue arrow goes down to the whole numbers in degree −1.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'dr-n', 4, () => change()), C = slider(fig, 'dr-c', 1, () => change()), change = () => { goals.update(); draw(); }, zero = () => C.v % N.v === 0, tor = () => gcd(C.v, N.v), a = -44, b = 74;
      function draw() {
        N.show(num(N.v)); C.show(num(C.v)); fig.clear();
        const rows = /** @type {[number, string, string, string][]} */ ([[88, `ℤ/${N.v}`, '0', `ℤ/${N.v}`], [4, 'P', 'ℤ', 'ℤ'], [-80, 'ℤ[1]', 'ℤ', '0']]);
        for (const [y, name, l, r] of rows) { P.text([-116, y], name, THICK, 0, 5); P.text([a, y], l, SIGN, 0, 6); P.text([b, y], r, SIGN, 0, 6); arrow(P, [a + 18, y], [b - a - (y > 50 ? 44 : 36), 0], paint('mute'), undefined, 2); }
        P.text([15, 4], num(N.v), mid('mute'), 0, -9); arrow(P, [b, 22], [0, 48], paint('green')); P.text([b, 46], 's', thick('green'), 16, 5); arrow(P, [a, -14], [0, -48], paint('blue')); P.text([a, -38], num(C.v), thick('blue'), -18, 5);
        P.text([a, -118], 'degree −1', mid('mute')); P.text([b, -118], 'degree 0', mid('mute'));
        const l = lines(fig, 312); l(48, 'green: s is a quasi-isomorphism', bold('green')); l(72, `blue: multiplication by ${num(C.v)}`, bold('blue')); l(120, `class of ${num(C.v)} in ℤ/${N.v}: ${C.v % N.v}`, BOLD); l(144, zero() ? 'the roof is the morphism 0' : 'the roof is not 0', bold(zero() ? 'mute' : 'yellow')); l(192, 'the group in the middle:'); l(216, `E ≅ ℤ${tor() === 1 ? '' : ` ⊕ ℤ/${tor()}`}`, bold('pink'));
      }
      const setup = () => { N.v = 4; C.v = 1; };
      const goals = fig.goals({
        state: () => [N.v, C.v],
        targets: [
          { goal: 'Take $n=4$. Find a roof that is not $0$, but whose double is $0$.', setup, check: () => (N.v !== 4 ? 'choose $n=4$.' : zero() ? 'this roof is $0$.' : (2 * C.v) % 4 === 0 || `its double has the class $${(2 * C.v) % 4}$.`), hint: 'The class of $2c$ in $\\mathbb Z/4$ must be $0$.', why: 'Here $c$ has the class $2$. The morphisms from $\\mathbb Z/4$ to $\\mathbb Z[1]$ form the group $\\mathbb Z/4$.' },
          { goal: 'Take $n=6$. Make $E\\cong\\mathbb Z\\oplus\\mathbb Z/3$.', setup, check: () => (N.v !== 6 ? 'choose $n=6$.' : tor() === 3 || `now $E\\cong\\mathbb Z${tor() === 1 ? '' : `\\oplus\\mathbb Z/${tor()}`}$.`), hint: 'The finite part has $\\gcd(c,n)$ elements.', why: 'For $c=3$ we have $\\gcd(3,6)=3$. The group $E$ is $\\mathbb Z^2$ modulo the vector $(c,-n)$.' },
          { goal: 'Take $n=5$. Make the roof different from $0$, and $E$ with elements of finite order besides $0$.', setup, impossible: true, check: () => (N.v !== 5 ? 'choose $n=5$.' : zero() ? 'this roof is $0$.' : '$E\\cong\\mathbb Z$ has no such elements.'), why: 'The number $5$ is prime. If $5$ does not divide $c$, then $\\gcd(c,5)=1$, and so $E\\cong\\mathbb Z$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The cone.
  cone: {
    height: 300, last: 250,
    desc: 'Points are basis vectors of the cohomology of X, of Y and of the cone, in columns for the degrees −1, 0 and 1. Green lines join a vector of X with its image in Y. The vectors that are left go down to the cone. Those of X move one column to the left.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'dc-a', 1, () => change()), B = slider(fig, 'dc-b', 1, () => change()), change = () => { goals.update(); draw(); }, X = (/** @type {number} */ d) => 8 + 92 * d, H = () => cone(A.v, B.v);
      function draw() {
        A.show(num(A.v)); B.show(num(B.v)); fig.clear(); [[90, 'X'], [28, 'Y'], [-72, 'cone']].forEach(([y, s]) => P.text([-122, +y], String(s), THICK, 0, 5)); for (const d of [-1, 0, 1]) P.text([X(d), -112], num(d), mid('mute')); P.path([[-138, -22], [138, -22]], { stroke: paint('line') });
        /** @type {[Pt, string][]} */ const dots = [];
        [A.v, B.v].forEach((r, d) => { for (const i of [0, 1]) { const p = /** @type {Pt} */ ([X(d) - 22 + 44 * i, 90]), q = /** @type {Pt} */ ([X(d) - 22 + 44 * i, 28]); if (i < r) { P.path([p, q], { stroke: paint('green'), 'stroke-width': 4 }); dots.push([p, 'green'], [q, 'green']); } else { const x = /** @type {Pt} */ ([X(d - 1) + 11 + 20 * i, -72]), y = /** @type {Pt} */ ([X(d) - 29 + 20 * i, -72]); P.path([p, x], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }); P.path([q, y], { stroke: paint('blue'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }); dots.push([p, 'yellow'], [x, 'yellow'], [q, 'blue'], [y, 'blue']); } } });
        for (const [z, c] of dots) P.dot(z, 7, paint(c));
        const l = lines(fig, 312), h = H(); l(48, 'green: pairs that cancel', bold('green')); l(72, 'yellow: vectors that f kills', bold('yellow')); l(96, 'blue: vectors that f misses', bold('blue')); h.forEach((x, i) => l(140 + 26 * i, `dimension of H^{${num(i - 1)}}(cone): ${x}`, BOLD)); l(236, h.some(Boolean) ? 'f is not a quasi-isomorphism' : 'f is a quasi-isomorphism', bold(h.some(Boolean) ? 'pink' : 'green'));
      }
      const setup = () => { A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Make the cohomology of the cone $0$ in every degree.', setup, check: () => H().every((x) => !x) || 'the cone still has cohomology.', hint: 'No vector may be killed or missed.', why: 'Then $f$ is an isomorphism on cohomology in both degrees. In general, $f$ is a quasi-isomorphism exactly if its cone has no cohomology.' },
          { goal: 'Give the cone cohomology of dimension $1$ in the degrees $0$ and $1$, and none in degree $-1$.', setup, check: () => H().join() === '0,1,1' || `the dimensions are $${H().join(', ')}$.`, hint: 'In degree $1$ one vector is killed and one is missed.', why: 'The rank in degree $0$ is $2$, and in degree $1$ it is $1$. The vector that $f$ kills in degree $1$ appears in degree $0$ of the cone.' },
          { goal: 'Give the cone cohomology in degree $0$ only.', setup, impossible: true, check: () => (!H()[1] ? 'there is none in degree $0$.' : 'there is also some in degree $-1$ or $1$.'), why: 'A vector in degree $0$ of the cone is missed in degree $0$ or killed in degree $1$. In this example $X$ and $Y$ have equal dimensions. So $f$ kills as many vectors as it misses in each degree, and there is one more in degree $-1$ or in degree $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A derived tensor product.
  tensor: {
    height: 300, last: 250,
    desc: 'Two rows with the elements of the integers modulo m. A line goes from each x in the upper row to nx in the lower row. Yellow points of the upper row go to 0. Blue points of the lower row are reached.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'dt-n', 4, () => change()), M = slider(fig, 'dt-m', 6, () => change()), change = () => { goals.update(); draw(); }, T = () => times(N.v, M.v), size = () => [T().kernel.length, M.v / T().image.length];
      function draw() {
        N.show(num(N.v)); M.show(num(M.v)); fig.clear(); const m = M.v, X = (/** @type {number} */ x) => (x - (m - 1) / 2) * 34, t = T(), [h, g] = size();
        for (const x of range(0, m - 1)) P.path([[X(x), 60], [X(mod(N.v * x, m)), -60]], { stroke: paint(t.kernel.includes(x) ? 'yellow' : 'mute'), 'stroke-width': t.kernel.includes(x) ? 3 : 1.5 });
        for (const x of range(0, m - 1)) { P.dot([X(x), 60], 7, paint(t.kernel.includes(x) ? 'yellow' : 'mute')); P.dot([X(x), -60], 7, paint(t.image.includes(x) ? 'blue' : 'mute')); P.text([X(x), 60], String(x), {}, 0, -14); P.text([X(x), -60], String(x), {}, 0, 25); }
        P.text([0, 104], `degree −1: ℤ/${m}`, THICK); P.text([0, -112], `degree 0: ℤ/${m}`, THICK);
        const l = lines(fig, 312), name = (/** @type {number} */ x) => (x === 1 ? '0' : `ℤ/${x}`); l(48, `yellow: ${N.v} · x = 0 in ℤ/${m}`, bold('yellow')); l(72, `blue: multiples of ${N.v} in ℤ/${m}`, bold('blue')); l(120, `H^{−1} = kernel ≅ ${name(h)}`, BOLD); l(144, `H^0 = ℤ/${m} modulo image ≅ ${name(g)}`, BOLD); l(192, 'without the resolution we get only'); l(216, `ℤ/${N.v} ⊗ ℤ/${m} ≅ ${name(g)}`.replace('ℤ/1 ⊗', '0 ⊗'), bold('green'));
      }
      const setup = () => { N.v = 4; M.v = 6; };
      const goals = fig.goals({
        state: () => [N.v, M.v],
        targets: [
          { goal: 'Take $m=6$. Make $H^{-1}$ a group with $3$ elements.', setup, check: () => (M.v !== 6 ? 'choose $m=6$.' : size()[0] === 3 || `it has $${size()[0]}$.`), hint: 'We need three numbers $x$ with $nx=0$ in $\\mathbb Z/6$.', why: 'For $n=3$ these are $0,2,4$. In general the group has $\\gcd(n,m)$ elements.' },
          { goal: 'Take $n\\ge2$. Make both cohomology groups $0$.', setup, check: () => (N.v < 2 ? 'choose $n\\ge2$.' : size().every((x) => x === 1) || `they have $${size()[0]}$ elements each.`), hint: 'Multiplication by $n$ must be a bijection of $\\mathbb Z/m$.', why: 'This happens exactly if $n$ and $m$ have no common factor. Then $\\mathbb Z/n\\otimes^L\\mathbb Z/m$ is isomorphic to $0$ in the derived category.' },
          { goal: 'Give the two cohomology groups different sizes.', setup, impossible: true, check: () => `both have $${size()[0]}$ elements.`.replace('$1$ elements', '$1$ element'), why: 'For a map of a finite group to itself, the kernel and the image have together $|\\ker|\\cdot|\\operatorname{im}|=m$. So the kernel has as many elements as the quotient by the image.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Cutting a complex.
  cut: {
    height: 300, last: 250,
    desc: 'A table with the columns for the degrees −2 to 2. First row: the dimensions of the cohomology of X, which the reader can switch between 0 and 1. The rows below give the dimensions of the chain groups of X, of its lower part L and of its upper part R.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'du-n', 0, () => change()); let h = [0, 1, 1, 0, 1]; const change = () => { goals.update(); draw(); }, low = () => h.slice(0, N.v + 3).some(Boolean), high = () => h.slice(N.v + 3).some(Boolean), any = () => h.some(Boolean), neg = () => h[0] + h[1] > 0, pos = () => h[3] + h[4] > 0;
      function draw() {
        N.show(num(N.v)); fig.clear(); const t = cut(h, N.v), X = (/** @type {number} */ i) => -90 + 47 * i;
        const row = (/** @type {string} */ name, /** @type {number} */ y, /** @type {number[]} */ v, /** @type {(i: number) => string} */ c) => { P.text([-120, y], name, THICK, 0, 5); v.forEach((x, i) => { P.path(corners(X(i), y - 17, 42, 34), { close: 1, fill: x && c(i) !== 'line' ? wash(c(i), 16) : 'var(--inset)', stroke: paint(x ? c(i) : 'line'), 'stroke-width': x ? 2 : 1 }); P.text([X(i) + 21, y], String(x), x ? THICK : mid('mute'), 0, 5); }); };
        const side = (/** @type {number} */ i) => (i - 2 <= N.v ? 'green' : 'blue'); row('H', 92, h, side); h.forEach((x, i) => P.tap('h' + i, `cohomology in degree ${num(i - 2)}, dimension ${x}`, !!x, corners(X(i), 75, 42, 34), () => { h = h.map((v, j) => (j === i ? 1 - v : v)); change(); }));
        row('X', 34, t.whole, () => 'mute'); row('L', -14, t.low, () => 'green'); row('R', -62, t.high, () => 'blue'); range(-2, 2).forEach((d, i) => P.text([X(i) + 21, -112], num(d), mid('mute')));
        const l = lines(fig, 312), D = (/** @type {number[]} */ v) => v.map((x, i) => (x ? num(i - 2) : '')).filter(Boolean).join(', ') || 'none'; l(40, 'degrees with cohomology:', BOLD); l(68, `X: ${D(h)}`); l(92, `L: ${D(h.map((x, i) => (i - 2 <= N.v ? x : 0)))}`, bold('green')); l(116, `R: ${D(h.map((x, i) => (i - 2 > N.v ? x : 0)))}`, bold('blue')); l(164, !any() ? 'X ≅ 0' : !neg() && !pos() ? 'X lies in the heart' : !pos() ? 'X lies in D^{≤0}, not in D^{≥0}' : !neg() ? 'X lies in D^{≥0}, not in D^{≤0}' : 'X lies in neither half', bold('yellow')); l(212, 'tap a cell in the row H'); l(236, 'to change the cohomology');
      }
      const setup = () => { h = [0, 1, 1, 0, 1]; N.v = 0; };
      const goals = fig.goals({
        state: () => [h, N.v],
        targets: [
          { goal: 'Make $X$ an object of the heart that is not $0$.', setup, check: () => (!any() ? 'this is the object $0$.' : (!neg() && !pos()) || 'there is cohomology outside of degree $0$.'), hint: 'The cohomology must be in degree $0$ only.', why: 'The chain groups in the other degrees are not $0$. But $X$ is isomorphic in $D(\\mathcal A)$ to the object $H^0(X)$, in degree $0$.' },
          { goal: 'Put $X$ into $D^{\\le0}$, but not into $D^{\\ge0}$.', setup, check: () => (pos() ? 'there is cohomology in a positive degree.' : neg() || 'there is no cohomology in a negative degree.'), hint: 'No cohomology in the degrees $1$ and $2$, but some below $0$.', why: 'Now the map from the lower part of $X$ for $n=0$ to $X$ is a quasi-isomorphism.' },
          { goal: 'Let $L$ and $X$ have the same cohomology, and let $R$ have some too.', setup, impossible: true, check: () => (!high() ? '$R$ has no cohomology.' : '$X$ has cohomology above $n$, and $L$ does not.'), why: 'The part $L$ keeps the cohomology up to the degree $n$, and $R$ keeps the rest. So each degree of $R$ is missing in $L$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Line bundles on the projective line.
  bundle: {
    height: 300, last: 250,
    desc: 'The points with whole coordinates (i, j) on the line i + j = b − a. Green points have two exponents that are not negative, pink points have two negative ones.',
    draw(fig) {
      const P = fig.plane(152, 140, 22, 6.2, 5.7, true), A = slider(fig, 'db-a', 0, () => change()), B = slider(fig, 'db-b', 2, () => change()), change = () => { goals.update(); draw(); }, d = () => B.v - A.v, H = () => line(d()), O = (/** @type {number} */ x) => (x ? `𝒪(${num(x)})` : '𝒪');
      function draw() {
        A.show(num(A.v)); B.show(num(B.v)); fig.clear(); P.path(corners(-0.5, -0.5, 6, 6), { close: 1, stroke: 'none', fill: wash('green', 14) }); P.path(corners(-5.5, -5.5, 5, 5), { close: 1, stroke: 'none', fill: wash('pink', 14) }); P.path(corners(-5.5, -5.5, 11, 11), { close: 1, stroke: paint('line') });
        for (const i of range(-5, 5)) for (const j of range(-5, 5)) if (i + j !== d()) P.dot([i, j], 1.8, paint('mute')); const lo = Math.max(-5, d() - 5), hi = Math.min(5, d() + 5); P.path([[lo - 0.4, d() - lo + 0.4], [hi + 0.4, d() - hi - 0.4]], { stroke: paint('yellow'), 'stroke-width': 2 }); for (const i of range(lo, hi)) { const j = d() - i, c = i >= 0 && j >= 0 ? 'green' : i < 0 && j < 0 ? 'pink' : 'mute'; P.dot([i, j], c === 'mute' ? 4 : 7, paint(c)); }
        const l = lines(fig, 312), [p, q] = H(); l(40, `E = ${O(A.v)}, F = ${O(B.v)}`, BOLD); l(64, `yellow line: i + j = ${num(d())}`, bold('yellow')); l(104, `dim Hom(E, F) = ${p}`, bold('green')); l(128, `dim Hom(E, F[1]) = ${q}`, bold('pink')); l(168, 'the other direction, by Serre:'); l(192, `dim Hom(F, E(−2)) = ${line(-d() - 2)[0]}`, bold('pink')); l(216, `dim Hom(F, E(−2)[1]) = ${line(-d() - 2)[1]}`, bold('green'));
      }
      const setup = () => { A.v = 0; B.v = 2; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find $E$ and $F$ with $\\operatorname{Hom}(E,F[i])=0$ for every $i$.', setup, check: () => H().every((x) => !x) || `the dimensions are $${H()[0]}$ and $${H()[1]}$.`, hint: 'The yellow line must miss both coloured regions.', why: 'For $b=a-1$ there is no monomial of either kind. For example, there is no morphism from $\\mathcal O(1)$ to any shift of $\\mathcal O$.' },
          { goal: 'Make $\\dim\\operatorname{Hom}(E,F[1])=2$.', setup, check: () => H()[1] === 2 || `it is $${H()[1]}$.`, hint: 'Now $F$ must be more negative than $E$.', why: 'For $b=a-3$ there are the two monomials $x^{-1}y^{-2}$ and $x^{-2}y^{-1}$.' },
          { goal: 'Make both $\\operatorname{Hom}(E,F)$ and $\\operatorname{Hom}(E,F[1])$ different from $0$.', setup, impossible: true, check: () => 'at least one of them is $0$.', why: 'Two exponents $\\ge0$ have a sum $\\ge0$, and two negative ones have a sum $\\le-2$. The sum is $b-a$ for all monomials, so only one of the two kinds can appear.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
