// ABOUTME: The figures of the page on string theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/string-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { START, bold, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The guiding curve of a string with the length 1: a closed curve of the length 2, run through with speed 1. @param {string} k @param {number} u @returns {Pt} */
export function guide(k, u) {
  if (k === 'round' || k === 'twice') { const n = k === 'round' ? 1 : 2, r = 1 / (Math.PI * n); return [r * Math.cos(u / r), r * Math.sin(u / r)]; }
  const v = ((u % 2) + 2) % 2; if (k === 'line') return [Math.abs(v - 1) - 0.5, 0];
  const i = Math.floor(2 * v) % 4, s = v - i / 2; return /** @type {Pt} */ ([[0.25 - s, 0.25], [-0.25, 0.25 - s], [-0.25 + s, -0.25], [0.25, -0.25 + s]][i]);
}
/** The string at the time t: the point at s between 0 and 1 is the middle of two points of the curve. @param {string} k @param {number} t @param {number} s @returns {Pt} */
export const string = (k, t, s) => { const a = guide(k, t + s), b = guide(k, t - s); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
/** The spin for the energy 1, in units in which the largest value is 1: the area inside the curve, compared with a circle of the same length. */
export const SPIN = /** @type {Record<string, number>} */ ({ round: 1, twice: 0.5, square: Math.PI / 4, line: 0 });
/** All ways to write n as a sum, as lists of how often 1, 2, 3, 4 occur. @param {number} n @returns {string[]} */
export function sums(n) { const out = []; for (let d = 0; 4 * d <= n; d++) for (let c = 0; 4 * d + 3 * c <= n; c++) for (let b = 0; 4 * d + 3 * c + 2 * b <= n; b++) out.push([n - 4 * d - 3 * c - 2 * b, b, c, d].join('')); return out; }
/** The numbers of states with fermions in a space-time of dimension D (even): bosons at N = 0, 1/2, 1, ... and fermions at N = 0, 1, .... @param {number} D */
export function counts(D) {
  const m = D - 2, K = 8, mul = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const c = new Array(K).fill(0); a.forEach((x, i) => b.forEach((y, j) => { if (i + j < K) c[i + j] += x * y; })); return c; }, one = (/** @type {number} */ i, /** @type {number} */ s) => { const c = new Array(K).fill(0); if (s > 0) { c[0] = 1; if (i < K) c[i] = 1; } else for (let j = 0; j < K; j += i) c[j] = 1; return c; };
  let B = one(K, 1), F = one(K, 1); for (let r = 0; r < m; r++) { for (let i = 2; i < K; i += 2) { B = mul(B, one(i, -1)); F = mul(F, one(i, -1)); F = mul(F, one(i, 1)); } for (let i = 1; i < K; i += 2) B = mul(B, one(i, 1)); }
  const g = 2 ** (m / 2 - 1); return { B, F: F.filter((_, i) => i % 2 === 0).map((x) => x * g) };
}
/** The square of the energy of a closed string with momentum number n and winding number w on a circle of radius R. @param {number} n @param {number} w @param {number} R */
export const pair2 = (n, w, R) => (n / R) ** 2 + (w * R) ** 2;
/** How many kinds of strings between three branes have the length 0. @param {number[]} x */
export const free = (x) => x.reduce((s, a) => s + x.filter((b) => near(a, b)).length, 0);

const RADII = [0.25, 0.5, 1, 2, 4], RNAME = ['1/4', '1/2', '1', '2', '4'];

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // A string with free ends and its guiding curve.
  rod: {
    height: 290, last: 238,
    desc: 'A dashed closed curve, and a blue string whose ends lie on it. Each point of the string is the middle between two points of the curve.',
    draw(fig) {
      const V = view(fig, 145, 140, 300, [0, 0], 0.42, 0.39), s = ['t', 'e'].map((x, i) => fig.control(`ro-${x}`, [3, 1][i])), o = ['t', 'e'].map((x) => fig.control(`ro-${x}-v`)); let k = 'square'; const t = () => +s[0].value / 12, E = () => +s[1].value, change = () => { goals.update(); draw(); }, show = fig.choice('ro-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), J = () => SPIN[k] * E() ** 2, scale = 0.95; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o[0].textContent = `${s[0].value}/12`; o[1].textContent = String(E()); V.region([[-0.42, -0.39], [0.42, -0.39], [0.42, 0.39], [-0.42, 0.39]], { fill: 'var(--inset)', stroke: paint('line') }); const f = (/** @type {Pt} */ z) => /** @type {Pt} */ ([scale * (k === 'line' ? 0.8 : 1) * z[0], scale * z[1]]);
        V.path(Array.from({ length: 201 }, (_, i) => f(guide(k, i / 100))), { stroke: paint('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }); V.path(Array.from({ length: 101 }, (_, i) => f(string(k, t(), i / 100))), { stroke: paint('blue'), 'stroke-width': 4 }); for (const e of [0, 1]) V.dot(f(string(k, t(), e)), 6, 'yellow');
        const l = lines(fig, 312); l(46, 'orange: the guiding curve', bold('orange')); l(70, 'blue: the string', bold('blue')); l(94, 'yellow: its ends', bold('yellow')); l(142, `energy E = ${E()}`); l(166, `spin J = ${num(J())}`, bold('green')); l(214, `J / E² = ${num(SPIN[k])}`); l(238, 'drawn at the same size for all E');
      }
      const start = (/** @type {string} */ a, /** @type {number} */ e) => () => { k = a; s[1].value = e; s[0].value = 3; };
      const goals = fig.goals({
        state: () => [k, E(), t()],
        targets: [
          { goal: 'Take the energy $2$. Find the string with the largest spin.', setup: start('square', 2), check: () => (E() !== 2 ? 'this is another energy.' : J() === 4 || `the spin is $${tex(J())}$, and more is possible.`), hint: 'The spin is proportional to the area inside the guiding curve.', why: 'With the circle, the string is a straight rod that turns. The spin is $E^2=4$. If the energy is doubled, the spin becomes four times as large.' },
          { goal: 'Find a string that moves, but has no spin.', setup: start('round', 2), check: () => k === 'line' || `the spin is $${tex(J())}$.`, hint: 'Which guiding curve has no area inside?', why: 'This string swings on a line. It becomes shorter until it is a point, and then it grows again. Look at some times!' },
          { goal: 'Find a string whose spin is larger than $E^2$.', setup: start('twice', 3), impossible: true, check: () => J() > E() ** 2 || `the spin is $${tex(J())}$, and $E^2=${E() ** 2}$.`, why: 'All guiding curves for one energy have the same length. Among all closed curves of the same length the circle has the largest area. The theorem below makes this exact.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // States of one direction at each level.
  tones: {
    height: 290, last: 238,
    desc: 'Four columns for the tones 1 to 4 of a string. Each blue box is one portion of energy in this tone. A portion of the tone n counts n.',
    draw(fig) {
      const V = view(fig, 145, 140, 56, [0, 0], 2.3, 2.05), Q = (/** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ y1, w = 0.42) => /** @type {Pt[]} */ ([[x - w, y0], [x + w, y0], [x + w, y1], [x - w, y1]]); let n = [0, 0, 1, 0], seen = new Set(), goal = 4; const N = () => n.reduce((s, x, i) => s + x * (i + 1), 0), change = () => { if (N() === goal) seen.add(n.join('')); goals.update(); draw(); };
      function draw() {
        fig.clear(); V.region([[-2.3, -2.05], [2.3, -2.05], [2.3, 2.05], [-2.3, 2.05]], { fill: 'var(--inset)', stroke: paint('line') }); V.small([-2.2, 1.6], 'portions', 28, 4);
        n.forEach((c, i) => { const x = i - 1.5; V.region(Q(x, -1.3, -1.24 + 0.54 * (4 - i)), { fill: 'var(--panel)', stroke: paint('line') }); for (let j = 0; j < c; j++) V.region(Q(x, -1.27 + 0.54 * j, -0.77 + 0.54 * j, 0.36), { fill: wash('blue', 35), stroke: paint('blue'), 'stroke-width': 1.5 }); V.P.tap(`c${i + 1}`, `tone ${i + 1}, ${c} portions`, c > 0, Q(x, -1.3, -1.24 + 0.54 * (4 - i)), () => { n[i] = c >= 4 - i ? 0 : c + 1; change(); }); V.small([x, -1.6], `tone ${i + 1}`, 0, 4); });
        const l = lines(fig, 312), p = n.map((c, i) => (c ? (c > 1 ? `${c}·${i + 1}` : String(i + 1)) : '')).filter(Boolean); l(46, p.length ? `level: ${p.join(' + ')}${p.length > 1 || p[0].includes('·') ? ` = ${N()}` : ''}` : 'level: 0', bold('blue')); l(94, `found at the level ${goal}: ${seen.size}`, bold('green')); l(118, [...seen].slice(0, 3).map((q) => [...q].map((c, i) => (+c ? Array(+c).fill(i + 1).join('+') : '')).filter(Boolean).join('+')).join(',  ')); l(142, [...seen].slice(3, 6).map((q) => [...q].map((c, i) => (+c ? Array(+c).fill(i + 1).join('+') : '')).filter(Boolean).join('+')).join(',  ')); l(190, 'press a column to add one;'); l(214, 'columns 1 to 4 have room for'); l(238, '4, 3, 2 and 1, then: empty');
      }
      const start = (/** @type {number} */ g, /** @type {number[]} */ m) => () => { goal = g; n = [...m]; seen = new Set(); if (N() === goal) seen.add(n.join('')); };
      const goals = fig.goals({
        state: () => [n, seen.size],
        targets: [
          { goal: 'Find all states at the level $4$.', setup: start(4, [0, 0, 1, 0]), check: () => seen.size === 5 || `you have found $${seen.size}$.`, hint: 'Write $4$ as a sum in all possible ways.', why: 'There are five: $4$, $3+1$, $2+2$, $2+1+1$ and $1+1+1+1$. These are the partitions of the number $4$. The next numbers are $7$, $11$ and $15$.' },
          { goal: 'Find a state at the level $6$ with only two portions, in the same tone.', setup: start(6, [2, 0, 0, 1]), check: () => (N() !== 6 ? `the level is $${N()}$.` : (n[2] === 2 && n[0] + n[1] + n[3] === 0) || 'this is another state at the level $6$.'), hint: 'Both portions count the same.', why: 'This is $3+3$. The numbers of portions say how the string moves, and the level only says how much energy it has.' },
          { goal: 'Find two different states at the level $1$.', setup: start(1, [0, 1, 0, 0]), impossible: true, check: () => seen.size >= 2 || `you have found $${seen.size}$.`, why: 'Only one portion of the first tone has the level $1$. So for each direction in which the string can swing there is exactly one state at the level $1$. We need this in the next section.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The masses of a string for each dimension.
  masses: {
    height: 290, last: 214,
    desc: 'Lines for the squares of the masses at the levels 0, 1, 2 and 3. All lines move down if the number of dimensions grows. The orange line stands for the mass 0.',
    draw(fig) {
      const C = plot(fig, 147, 140, 258, 230, [0, 1], [-2, 4], 44, 60), s = fig.control('ma-d', 10), o = fig.control('ma-d-v'), D = () => +s.value, a = () => (D() - 2) / 24, change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = String(D()); C.frame([], [-1, 1, 2, 3]); C.line([[-0.02, 0], [1.02, 0]], { stroke: paint('orange'), 'stroke-width': 2 }); for (let N = 0; N <= 3; N++) { const y = N - a(), z = near(y, 0); C.line([[0, y], [1, y]], { stroke: paint(z ? 'green' : y < 0 ? 'pink' : 'blue'), 'stroke-width': 3.5 }); C.text([1, y], `N = ${N}`, { ...THICK, fill: paint(z ? 'green' : y < 0 ? 'pink' : 'blue'), class: 'halo' }, 32, near(y, Math.round(y)) ? -6 : 5); } C.names('', 'mass²', [-1, 1, 2, 3]);
        const l = lines(fig, 312), y = 1 - a(); l(46, `lowest: mass² = ${num(-a(), 3)}`, bold(a() > 0 ? 'pink' : 'green')); l(70, 'orange line: the mass 0', bold('orange')); l(118, `N = 1: mass² = ${num(y, 3)}`, bold(near(y, 0) ? 'green' : 'blue')); l(142, `N = 1: ${D() - 2} states`); l(166, `needed with mass 0: ${D() - 2}`); l(190, `needed with a mass: ${D() - 1}`); l(214, near(y, 0) ? 'it fits' : 'it does not fit', bold(near(y, 0) ? 'green' : 'pink'));
      }
      const start = (/** @type {number} */ d) => () => { s.value = d; };
      const goals = fig.goals({
        state: () => D(),
        targets: [
          { goal: 'Find the number of dimensions for which the states with $N=1$ fit.', setup: start(10), check: () => D() === 26 || `for $D=${D()}$ the mass² is $${tex(1 - a(), 3)}$, and not $0$.`, hint: 'There are $D-2$ of them. So their mass must be $0$.', why: 'Only $D=26$ works. Before string theory nobody had seen a theory that tells us the number of dimensions of space-time.' },
          { goal: 'Find a number of dimensions for which no mass² is negative.', setup: start(26), check: () => D() === 2 || `the lowest one is $${tex(-a(), 3)}$.`, hint: 'The lowest mass² is $-\\frac{D-2}{24}$.', why: 'Only for $D=2$ the lowest mass² is $0$. But then the string has no direction in which it can swing.' },
          { goal: 'Find a number of dimensions for which $N=1$ fits and no mass² is negative.', setup: start(20), impossible: true, check: () => (!near(a(), 1) ? '$N=1$ does not fit.' : a() <= 0 || 'the lowest mass² is $-1$.'), why: 'The levels $0$ and $1$ always differ by $1$. If the mass² is $0$ for $N=1$, it is $-1$ for $N=0$. This state shows that the simple string is not stable. The next section repairs this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Bosons and fermions level by level.
  match: {
    height: 324,
    desc: 'Two columns of levels. On the left the numbers of bosons, on the right those of fermions, each at the height of its mass².',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 1], [-1.3, 3], 46, 20), s = fig.control('mt-d', 3), o = fig.control('mt-d-v'); let k = 'all'; const D = () => 2 * +s.value, a = () => (D() - 2) / 16, change = () => { goals.update(); draw(); }, show = fig.choice('mt-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), M = new Map(), get = () => { if (!M.has(D())) M.set(D(), counts(D())); return M.get(D()); }; s.addEventListener('input', change);
      const left = () => get().B.map((/** @type {number} */ n, /** @type {number} */ i) => [i / 2 - a(), n, i]).filter((/** @type {number[]} */ x) => x[0] < 2.1 && (k === 'all' || x[2] % 2 === 1)), right = () => get().F.map((/** @type {number} */ n, /** @type {number} */ i) => [i, n]).filter((/** @type {number[]} */ x) => x[0] < 2.1), same = () => { const L = left(), R = right(); return L.length === R.length && L.every((/** @type {number[]} */ x, /** @type {number} */ i) => near(x[0], R[i][0]) && x[1] === R[i][1]); };
      function draw() {
        fig.clear(); show(); o.textContent = String(D()); C.frame([], [-1, 1, 2]); C.line([[0.04, 0], [1, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const L = left(), R = right(); for (const [y, n, i] of L) { const hit = R.some((/** @type {number[]} */ x) => near(x[0], y) && x[1] === n), c = y < 0 ? 'pink' : hit ? 'green' : 'blue'; C.line([[0.2, y], [0.42, y]], { stroke: paint(c), 'stroke-width': 3.5 }); const q = i % 2 === 1 && y < 1.9; C.text([q ? 0.2 : 0.42, y], num(n), { ...THICK, fill: paint(c), class: 'halo' }, q ? -24 : 24, near(y, Math.round(y)) ? -5 : 5); }
        for (const [y, n] of R) { const hit = L.some((/** @type {number[]} */ x) => near(x[0], y) && x[1] === n), c = hit ? 'green' : 'orange'; C.line([[0.64, y], [0.86, y]], { stroke: paint(c), 'stroke-width': 3.5 }); C.text([0.86, y], num(n), { ...THICK, fill: paint(c), class: 'halo' }, 24, near(y, Math.round(y)) ? -5 : 5); } C.names('', 'mass²', [-1, 0, 1, 2]); C.small([0.31, 3], 'bosons', 0, 16); C.small([0.75, 3], 'fermions', 0, 16);
        fig.write(290, 258, `N = ½: ${D() - 2} states, mass² = ${num(0.5 - a(), 3)}`, mid('blue')); fig.write(290, 282, k === 'half' ? 'only N = ½, 3/2, … are kept' : `lowest boson: mass² = ${num(-a(), 3)}`, mid(k === 'half' ? 'ink' : 'pink')); fig.write(290, 306, same() ? 'bosons and fermions agree' : 'bosons and fermions do not agree', mid(same() ? 'green' : 'pink'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ d) => () => { k = v; s.value = d; }, first = () => { const L = left(), R = right(); return L[0][1] === R[0][1]; };
      const goals = fig.goals({
        state: () => [k, D()],
        targets: [
          { goal: 'Keep all bosons. Find the number of dimensions for which the $D-2$ states with $N=\\frac12$ have the mass $0$.', setup: start('all', 3), check: () => (k !== 'all' ? 'not all bosons are kept.' : D() === 10 || `their mass² is $${tex(0.5 - a(), 3)}$.`), hint: 'Move the number of dimensions, and look at the first line of the text.', why: 'Now $\\frac{D-2}{16}=\\frac12$ gives $D=10$. The state with the negative mass² $-\\frac12$ is still there.' },
          { goal: 'Make bosons and fermions agree at all levels.', setup: start('all', 5), check: () => same() || (k === 'all' ? 'there are bosons without a partner.' : 'the numbers or the masses are different.'), hint: 'Half of the bosons must go. Which half contains the state with the negative mass²?', why: 'The numbers are $8$, $128$ and $1152$ on both sides, and so on for ever. The state with the negative mass² is gone. This looks like a miracle, but Jacobi knew the formula behind it in 1829.' },
          { goal: 'Keep only half of the bosons. Find another dimension than $10$ in which there are equally many lightest bosons and lightest fermions.', setup: start('half', 4), impossible: true, check: () => (k !== 'half' ? 'all bosons are kept.' : D() === 10 ? 'this is $D=10$.' : first() || `there are $${left()[0][1]}$ bosons and $${right()[0][1]}$ fermions.`), why: 'There are $D-2$ bosons and $2^{(D-4)/2}$ fermions. For $D=4,6,8,10,12$ these are $2,4,6,8,10$ and $1,2,4,8,16$. Only for $D=10$ they agree, and later the second number is always larger.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Waves round a small circle.
  hidden: {
    height: 324,
    desc: 'To the right the number n of a wave round the circle, upwards its energy n divided by R. Waves below the yellow line can be made with the energy that we have. They are green.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 6], [-3.2, 11], 46, 24), s = ['r', 'e'].map((x, i) => fig.control(`hi-${x}`, [2, 5][i])), o = ['r', 'e'].map((x) => fig.control(`hi-${x}-v`)), R = () => RADII[+s[0].value], E = () => +s[1].value, seen = () => [0, 1, 2, 3, 4, 5, 6].filter((n) => n / R() <= E()).length, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = RNAME[+s[0].value]; o[1].textContent = String(E()); C.frame([], [4, 8]); C.line([[-0.3, 0], [6.3, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); C.line([[-0.3, E()], [6.3, E()]], { stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '7 5' }); for (let n = 0; n <= 6; n++) { const y = n / R(), ok = y <= E(); if (y <= 9.4) { C.line([[n, 0], [n, y]], { stroke: paint(ok ? 'green' : 'mute'), 'stroke-width': 2 }); C.dot([n, y], 6, paint(ok ? 'green' : 'mute')); } C.small([n, -3.2], String(n), 0, -8); } C.names('', 'energy', [0, 4, 8]);
        fig.write(290, 258, `the wave n = 1 needs the energy ${num(1 / R())}`, mid('ink')); fig.write(290, 282, `waves that we can make: n = 0 to ${seen() - 1}${seen() === 7 ? ' or more' : ''}`.replace('n = 0 to 0', 'only n = 0'), mid('green')); fig.write(290, 306, seen() === 1 ? 'the circle cannot be noticed' : 'the circle can be noticed', mid(seen() === 1 ? 'pink' : 'green'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { s[0].value = a; s[1].value = b; };
      const goals = fig.goals({
        state: () => [R(), E()],
        targets: [
          { goal: 'We have the energy $3$. Find a circle that we cannot notice.', setup: start(2, 3), check: () => (E() !== 3 ? 'this is another energy.' : seen() === 1 || `we can make the waves up to $n=${seen() - 1}$.`), hint: 'The first wave with $n\\ne0$ must need more than the energy $3$.', why: 'For $R=\\frac14$ the first wave needs the energy $4$. So with the energy $3$ this world looks as if the circle were not there.' },
          { goal: 'Now the circle has the radius $\\frac14$. How much energy do we need to notice it?', setup: start(0, 2), check: () => (R() !== 0.25 ? 'this is another circle.' : E() === 4 || (E() > 4 ? 'less energy is enough.' : 'this is not enough.')), hint: 'What does the wave $n=1$ need?', why: 'We need $\\frac1R=4$. So a large machine looks for small dimensions: more energy means smaller circles. Up to now none has been found.' },
          { goal: 'Find a circle for which we cannot even make the wave $n=0$.', setup: start(1, 1), impossible: true, check: () => seen() === 0 || 'the wave $n=0$ needs no energy at all.', why: 'The wave $n=0$ is the same everywhere on the circle. Its energy is $0$ for each $R$. So it is always there: these are the particles that we see in the large dimensions.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Momentum and winding on a circle.
  dual: {
    height: 324,
    desc: 'To the right the radius of the circle, from a quarter to 4, with equal steps for each factor 2. The pale curves belong to other states. The thick curve is the chosen state. For a state with much energy the scale on the left becomes larger.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-2, 2], [-3, 11], 78, 24), s = ['r', 'n', 'w'].map((x, i) => fig.control(`du-${x}`, [3, 1, 0][i])), o = ['r', 'n', 'w'].map((x) => fig.control(`du-${x}-v`)), R = () => RADII[+s[0].value], n = () => +s[1].value, w = () => +s[2].value, e = () => pair2(n(), w(), R()), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = RNAME[+s[0].value]; o[1].textContent = String(n()); o[2].textContent = String(w()); C.frame([], [4, 8]); C.line([[-2.2, 0], [2.1, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const top = 8.6, k = [1, 2, 4, 8, 16, 32].find((u) => Math.max(e(), 2 * n() * w()) <= top * u) || 32, G = (/** @type {number} */ a, /** @type {number} */ b, /** @type {any} */ st) => { /** @type {Pt[]} */ let r = []; for (let i = 0; i <= 200; i++) { const x = -2 + i / 50, y = pair2(a, b, 2 ** x) / k; if (y <= top) r.push([x, y]); else { if (r.length > 1) C.line(r, st); r = []; } } if (r.length > 1) C.line(r, st); };
        for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) if (a + b) G(a, b, { stroke: paint(b === 0 ? 'orange' : a === 0 ? 'blue' : 'mute'), 'stroke-width': 1, opacity: 0.55 }); G(n(), w(), { stroke: paint('green'), 'stroke-width': 3.5 }); const x = Math.log2(R()); C.line([[x, 0], [x, top]], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }); C.dot([x, e() / k], 7, paint('yellow')); C.names('', '', [0]); C.small([-2, 11], 'energy²', 8, 16, START); for (const v of [4, 8]) C.small([-2.712, v], num(v * k), 3, 5, START); RNAME.forEach((q, i) => C.small([i - 2, -3], i === 2 ? `R = ${q}` : q, 0, -8));
        fig.write(290, 258, `(${n()}/R)² + (${w()} · R)² = ${num(e(), 4)}`, mid('green')); fig.write(290, 282, `at ${R() === 1 ? 'the same radius' : `the radius ${RNAME[4 - +s[0].value]}`}: ${num(pair2(n(), w(), 1 / R()), 4)}`, mid('ink')); fig.write(290, 306, 'orange: only momentum, blue: only winding', mid('mute'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => { s[0].value = a; s[1].value = b; s[2].value = c; };
      const goals = fig.goals({
        state: () => [R(), n(), w()],
        targets: [
          { goal: 'On the circle with $R=2$ the state $n=3$, $w=1$ has the energy² $6.25$. Find a state with the same energy on the circle with $R=\\frac12$.', setup: start(3, 3, 1), check: () => (R() !== 0.5 ? 'this is another circle.' : near(e(), 6.25) || `the energy² is $${tex(e(), 4)}$.`), hint: 'What was cheap on the large circle is expensive on the small one, and the other way round.', why: 'We exchange $n$ and $w$: the state $n=1$, $w=3$. This works for all states. So the lists of energies for $R$ and $\\frac1R$ are the same!' },
          { goal: 'Take the state $n=1$, $w=1$. Find the radius with the smallest energy.', setup: start(4, 1, 1), check: () => (n() !== 1 || w() !== 1 ? 'this is another state.' : R() === 1 || `the energy² is $${tex(e(), 4)}$, and less is possible.`), hint: 'Look at the lowest point of the green curve.', why: 'At $R=1$ the energy² is $2$. This is the radius that is its own partner. At this point new particles without mass appear.' },
          { goal: 'Find a circle on which every state with $n$ or $w$ not $0$ has more energy² than $1$.', setup: start(1, 1, 0), impossible: true, check: () => Math.min(pair2(1, 0, R()), pair2(0, 1, R())) > 1 + 1e-9 || (R() <= 1 && !near(R(), 1) ? `the state $n=0$, $w=1$ has only $${tex(R() ** 2, 4)}$.` : `the state $n=1$, $w=0$ has ${R() === 1 ? 'exactly' : 'only'} $${tex(1 / R() ** 2, 4)}$.`), why: 'One of the numbers $\\frac1{R^2}$ and $R^2$ is always at most $1$. So a string always notices a circle, also a very small one, because it can be wound round it. This is different from section 5.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three branes and the strings between them.
  branes: {
    height: 290, last: 238,
    desc: 'Three vertical lines, the branes. Their yellow points can be dragged to the left and to the right. Between each two branes a string is stretched.',
    draw(fig) {
      const V = view(fig, 145, 140, 34, [0, 0], 3.8, 3.4), Y = [1.8, 0, -1.8]; let x = [-2, 0, 2]; const change = () => { goals.update(); draw(); }, groups = () => [...new Set(x)].map((a) => x.filter((b) => b === a).length).sort((a, b) => b - a);
      function draw() {
        fig.clear(); V.region([[-3.8, -3.4], [3.8, -3.4], [3.8, 3.4], [-3.8, 3.4]], { fill: 'var(--inset)', stroke: paint('line') }); for (let i = -3; i <= 3; i++) V.path([[i, -3.4], [i, 3.4]], { stroke: paint('line'), 'stroke-width': 0.7 }); x.forEach((a, i) => V.path([[a + 0.06 * (i - 1), -3.1], [a + 0.06 * (i - 1), 3.1]], { stroke: paint('blue'), 'stroke-width': 2.5 }));
        for (const [i, j, y] of [[0, 1, 0.9], [1, 2, -0.9], [0, 2, 2.6]]) if (x[i] !== x[j]) V.path(Array.from({ length: 41 }, (_, k) => /** @type {Pt} */ ([x[i] + ((x[j] - x[i]) * k) / 40, y + 0.14 * Math.sin((k * Math.PI) / 5)])), { stroke: paint('orange'), 'stroke-width': 2 });
        x.forEach((a, i) => V.drag(`b${i + 1}`, `the brane ${i + 1}`, [a, Y[i]], { step: 1, say: (/** @type {Pt} */ z) => num(z[0]), ok: (/** @type {Pt} */ z) => near(z[1], Y[i], 0.5) && Math.abs(z[0]) < 3.1 }, (/** @type {Pt} */ z) => { x[i] = Math.round(z[0]); change(); }));
        const l = lines(fig, 312), g = groups(), f = free(x); l(46, `places: ${x.map((a) => num(a)).join(', ')}`, bold('yellow')); l(94, 'kinds of strings: 9'); l(118, `with the mass 0: ${f}`, bold('green')); l(142, `with a mass: ${9 - f}`, bold('orange')); l(190, `group: ${g.map((k) => `U(${k})`).join(' × ')}`, bold('blue')); l(238, f === 9 ? 'all branes lie together' : f === 3 ? 'all branes are apart' : 'two branes lie together');
      }
      const start = (/** @type {number[]} */ a) => () => { x = [...a]; };
      const goals = fig.goals({
        state: () => x,
        targets: [
          { goal: 'Place the branes so that exactly five kinds of strings have the mass $0$.', setup: start([-2, 0, 2]), check: () => free(x) === 5 || `$${free(x)}$ kinds have the mass $0$.`, hint: 'A string from one brane to another one has the mass $0$ only if they lie at the same place.', why: 'Two branes lie together. They give $2\\cdot2$ kinds, and the third one gives $1$. These are the fields of the group $U(2)\\times U(1)$.' },
          { goal: 'Now get as many kinds with the mass $0$ as possible.', setup: start([-1, -1, 2]), check: () => free(x) === 9 || `$${free(x)}$ kinds have the mass $0$.`, hint: 'Bring the last brane to the others.', why: 'All $3\\cdot3=9$ kinds have the mass $0$, one for each entry of a matrix with three rows and columns. If we pull the branes apart, some fields get a mass, as by a Higgs field.' },
          { goal: 'Place the branes so that exactly seven kinds of strings have the mass $0$.', setup: start([0, 0, 1]), impossible: true, check: () => free(x) === 7 || `$${free(x)}$ kinds have the mass $0$.`, why: 'If the groups of branes at the same place have the sizes $a,b,\\dots$, the number is $a^2+b^2+\\dots$ For three branes this is $9$, $4+1$ or $1+1+1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
