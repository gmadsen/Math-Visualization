// ABOUTME: The figures of the page on quantum groups: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/strand-planes.mjs for the live figures.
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
/** The q-number [m] for q = e^(πik/12), exactly 0 where it is 0. @param {number} m @param {number} k */
export const number = (m, k) => (k === 0 ? m : (m * k) % 12 === 0 ? 0 : Math.sin((Math.PI * m * k) / 12) / Math.sin((Math.PI * k) / 12));
/** All words of three letters v and w. */
export const WORDS = range(0, 7).map((n) => [4, 2, 1].map((b) => (n & b ? 'w' : 'v')).join(''));
/** One crossing at place i (0 or 1) for q = 2, or its inverse (d = −1). @param {Record<string, number>} s @param {number} i @param {number} d */
export const cross = (s, i, d) => { const out = /** @type {Record<string, number>} */ ({}), add = (/** @type {string} */ w, /** @type {number} */ c) => { out[w] = (out[w] ?? 0) + c; if (!out[w]) delete out[w]; }; for (const [w, c] of Object.entries(s)) { const swap = w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2); if (w[i] === w[i + 1]) add(w, d > 0 ? 2 * c : c / 2); else { add(swap, c); if (d > 0 && w[i] === 'v') add(w, 1.5 * c); if (d < 0 && w[i] === 'w') add(w, -1.5 * c); } } return out; };
/** The operator of a braid as a text that two braids share exactly if their operators are equal. @param {number[][]} B */
export const operator = (B) => WORDS.map((w) => { const s = B.reduce((t, [i, d]) => cross(t, i, d), /** @type {Record<string, number>} */ ({ [w]: 1 })); return WORDS.map((x) => s[x] ?? 0).join(); }).join(' ');
/** The strings of the crystal of V_m ⊗ V_n: lists of points. @param {number} m @param {number} n */
export const strings = (m, n) => range(0, Math.min(m, n)).map((k) => [...range(0, m - k).map((i) => [i, k]), ...range(k + 1, n).map((j) => [m - k, j])]);
/** The invariant of two strands with n crossings: exponents of q with their coefficients. @param {number} n */
export const invariant = (n) => { const c = /** @type {Record<number, number>} */ ({}), s = n % 2 ? -1 : 1; for (const [e, a] of [[2 - n, 1], [-n, 1], [-n - 2, 1], [-3 * n, s]]) c[e] = (c[e] ?? 0) + a; const out = /** @type {Record<number, number>} */ ({}); for (let e = Math.max(...Object.keys(c).map(Number)); e >= -60; e--) { const a = c[e] ?? 0; if (!a) continue; out[e - 1] = a; c[e - 2] = (c[e - 2] ?? 0) - a; } return out; };
/** One row of the ice model with four columns: the matrix of the weights a, b, c. @param {number} a @param {number} b @param {number} c */
export const row = (a, b, c) => range(0, 15).map((x) => range(0, 15).map((y) => [0, 1].reduce((sum, h0) => { let L = [h0 ? 0 : 1, h0 ? 1 : 0]; for (const k of [0, 1, 2, 3]) { const p = (x >> k) & 1, q = (y >> k) & 1, N = [0, 0]; for (const h of [0, 1]) for (const g of [0, 1]) if (h + p === g + q) N[g] += L[h] * (h === g ? (h === p ? a : b) : c); L = N; } return sum + L[h0]; }, 0)));
/** The largest entry of AB − BA in size. @param {number[][]} A @param {number[][]} B */
export const gap = (A, B) => Math.max(...A.flatMap((_, i) => A.map((__, j) => Math.abs(A.reduce((s, ___, k) => s + A[i][k] * B[k][j] - B[i][k] * A[k][j], 0)))));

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
  // When are the two tables equal?
  copy: {
    height: 300, last: 250,
    desc: 'Two tables with two rows and two columns.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'uq-a', 2, () => change()), T = slider(fig, 'uq-b', 2, () => change()); const change = () => { goals.update(); draw(); }; const a = () => S.v, b = () => T.v, same = () => a() * b() === 0 && a() * a() === a() && b() * b() === b();
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); const table = (/** @type {number} */ x, /** @type {number[]} */ c, /** @type {string} */ name, /** @type {'blue' | 'yellow'} */ col) => { c.forEach((v, i) => { const X = x + 50 * (i % 2), Y = i < 2 ? 14 : -36; P.path(corners(X, Y, 46, 46), { close: 1, fill: v ? wash(col, 30) : 'none', stroke: paint(col) }); P.text([X + 23, Y + 23], neg(v), { ...NUM, 'font-size': 17 }, 0, 5); }); ['1', 's'].forEach((t, i) => { P.text([x + 23 + 50 * i, 72], t, { ...SMALL, 'font-size': 14 }, 0, 4); P.text([x - 11, 37 - 50 * i], t, { ...SMALL, 'font-size': 14 }, 0, 4); }); P.text([x + 48, 100], name, { ...SMALL, 'font-size': 15, fill: paint(col) }, 0, 4); }; table(-122, [a(), 0, 0, b()], 'Δ(h)', 'blue'); table(24, [a() * a(), a() * b(), a() * b(), b() * b()], 'h ⊗ h', 'yellow');
        const l = lines(fig, 312), t = [[a(), '1'], [b(), 's']].filter(([c]) => c); l(48, `h = ${t.length ? t.map(([c, n], i) => `${i ? (Number(c) < 0 ? ' − ' : ' + ') : Number(c) < 0 ? '−' : ''}${Math.abs(Number(c)) === 1 && n === 's' ? '' : Math.abs(Number(c))}${n === 's' ? 's' : ''}`).join('') : '0'}`, BOLD); l(84, `ε(h) = ${neg(a() + b())}`, bold('pink')); l(120, same() ? 'the tables are equal' : 'the tables are different', bold(same() ? 'green' : 'mute'));
      }
      const start = () => { S.v = 2; T.v = 2; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find an $h\\ne0$ with $\\Delta(h)=h\\otimes h$.', setup: start, check: () => (!a() && !b() ? '$h$ is $0$.' : same() || 'the tables are different.'), why: '$h=1$ or $h=s$. These are the elements of the group.' },
          { goal: 'Find an $h$ with $\\varepsilon(h)=1$ for which the tables are different.', setup: start, check: () => (a() + b() !== 1 ? `$\\varepsilon(h)$ is $${a() + b()}$.` : !same() || 'the tables are equal.'), why: 'For example $h=2-s$. So $\\varepsilon(h)=1$ alone does not find the group.' },
          { goal: 'Find an $h$ with two coefficients different from $0$ and with equal tables.', setup: start, impossible: true, check: () => (a() * b() === 0 ? 'one coefficient is $0$.' : 'the tables are different.'), why: '$\\Delta(h)$ has the entry $0$ outside the diagonal, and $h\\otimes h$ has the entry $ab$ there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does a ladder break?
  ladder: {
    height: 300, last: 250,
    desc: 'A column of points with arrows up and down between neighbours.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'uq-n', 2, () => change()), T = slider(fig, 'uq-k', 1, () => change()); const change = () => { goals.update(); draw(); }; const n = () => S.v, k = () => T.v, zeroF = () => range(1, n()).filter((m) => number(m, k()) === 0);
      function draw() {
        S.show(String(n())); T.show(`${15 * k()}°`); fig.clear(); frame(P, 142, 126); const gap0 = 216 / n(), at = (/** @type {number} */ j) => /** @type {Pt} */ ([0, 108 - gap0 * j]), show = (/** @type {number} */ x) => dec(x, 2); for (const j of range(1, n())) { const f = number(j, k()), e = number(n() - j + 1, k()), a = at(j - 1), b = at(j), lab = { ...NUM, 'font-size': 13 }; if (f) go(P, [-13, a[1]], [-13, b[1]], 8, 'blue', 2.4); if (e) go(P, [13, b[1]], [13, a[1]], 8, 'yellow', 2.4); P.text([-52, (a[1] + b[1]) / 2], show(f), { ...lab, fill: paint(f ? 'blue' : 'pink') }, 0, 4); P.text([52, (a[1] + b[1]) / 2], show(e), { ...lab, fill: paint(e ? 'yellow' : 'pink') }, 0, 4); } for (const j of range(0, n())) { P.dot(at(j), 5.5, 'var(--ink)'); P.text([108, at(j)[1]], `v${'₀₁₂₃₄₅₆'[j]}`, { ...SMALL, 'font-size': 14 }, 0, 4); } P.text([-52, -118], 'F', { ...SMALL, 'font-size': 13, fill: paint('blue') }, 0, 3); P.text([52, -118], 'E', { ...SMALL, 'font-size': 13, fill: paint('yellow') }, 0, 3);
        const l = lines(fig, 312), z = zeroF(); l(48, `q = cos ${15 * k()}° + i sin ${15 * k()}°`, BOLD); l(84, `[2] = ${show(number(2, k()))}, [3] = ${show(number(3, k()))}`, START); l(120, z.length ? 'the ladder breaks' : 'the ladder holds', bold(z.length ? 'pink' : 'green'));
      }
      const start = () => { S.v = 2; T.v = 1; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find $n$ and an angle for which $Fv_2=0$, with $n\\ge3$.', setup: start, check: () => (n() < 3 ? 'take a larger $n$.' : number(3, k()) === 0 || '$Fv_2$ is not $0$.'), why: '$[3]=0$ for the angles $60^\\circ$ and $120^\\circ$. Then $q^6=1$.' },
          { goal: 'Find an angle for which the ladder with $n=2$ breaks.', setup: start, check: () => (n() !== 2 ? 'take $n=2$.' : zeroF().length > 0 || 'the ladder holds.'), why: '$90^\\circ$, so $q=i$ and $[2]=q+q^{-1}=0$.' },
          { goal: 'Find an angle for which the ladder with $n=1$ breaks.', setup: start, impossible: true, check: () => (n() !== 1 ? 'take $n=1$.' : 'the ladder holds.'), why: 'The only number in this ladder is $[1]=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When are two braids the same operator?
  strands: {
    height: 300, last: 250,
    desc: 'Three strands from top to bottom that cross each other.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let B = /** @type {number[][]} */ ([]), last = ''; const change = () => { goals.update(); draw(); }; const target = operator([[0, 1], [1, 1], [0, 1]]), one = operator([]), op = () => operator(B); fig.press('uq-s', (/** @type {string} */ v) => { if (B.length > 5) last = 'the figure stops at 6 crossings'; else { B = [...B, [v[0] === '1' ? 0 : 1, v[1] === '+' ? 1 : -1]]; last = ''; } change(); }); fig.press('uq-c', () => { last = B.length ? '' : 'there is no crossing yet'; B = B.slice(0, -1); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const C = /** @type {const} */ (['blue', 'yellow', 'green']), X = [-56, 0, 56], h = 36; let who = [0, 1, 2], y = 108; ['blue', 'yellow', 'green'].forEach((_, i) => P.path([[X[i], 120], [X[i], 108]], { stroke: paint(C[i]), 'stroke-width': 4 })); for (const [i, d] of B) { const o = 2 - 2 * i, a = who[i], b = who[i + 1], line = (/** @type {number} */ c, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {boolean} */ over) => { const m = (/** @type {number} */ t) => /** @type {Pt} */ ([x0 + (x1 - x0) * t, y - h * t]); if (over) P.path([m(0), m(1)], { stroke: paint(C[c]), 'stroke-width': 4 }); else { P.path([m(0), m(0.36)], { stroke: paint(C[c]), 'stroke-width': 4 }); P.path([m(0.64), m(1)], { stroke: paint(C[c]), 'stroke-width': 4 }); } }; line(a, X[i], X[i + 1], d > 0); line(b, X[i + 1], X[i], d < 0); P.path([[X[o], y], [X[o], y - h]], { stroke: paint(C[who[o]]), 'stroke-width': 4 }); who = who.map((w, j) => (j === i ? b : j === i + 1 ? a : w)); y -= h; } who.forEach((w, i) => P.path([[X[i], y], [X[i], -120]], { stroke: paint(C[w]), 'stroke-width': 4 }));
        const l = lines(fig, 312), s = B.reduce((t, [i, d]) => cross(t, i, d), /** @type {Record<string, number>} */ ({ vww: 1 })); l(48, 'v ⊗ w ⊗ w goes to', START); ['vww', 'wvw', 'wwv'].forEach((w, i) => l(72 + 22 * i, `${neg(s[w] ?? 0)} · ${w.split('').join(' ⊗ ')}`, bold(s[w] ? 'yellow' : 'mute'))); l(148, last || (B.length && op() === one ? 'the identity' : B.length && op() === target ? 'the operator R₁R₂R₁' : ''), bold(last ? 'mute' : 'green'));
      }
      const start = () => { B = []; last = ''; };
      const goals = fig.goals({
        state: () => [B.length, last.length, ...B.flat()],
        targets: [
          { goal: 'Reach the operator $R_1R_2R_1$ with $R_2$ as the first crossing.', setup: start, check: () => (!B.length || B[0][0] !== 1 || B[0][1] !== 1 ? 'the first crossing is not $R_2$.' : op() === target || 'this is another operator.'), why: '$R_2R_1R_2$ is the same operator. This is the equation of Yang and Baxter.' },
          { goal: 'Reach the identity with four crossings, but not with a crossing directly followed by its inverse at the start.', setup: start, check: () => (B.length !== 4 ? `there are $${B.length}$ crossings.` : B[0][0] === B[1][0] && B[0][1] === -B[1][1] ? 'the first two crossings cancel.' : op() === one || 'this is not the identity.'), why: 'For example $R_1$, $R_2$, $R_2^{-1}$, $R_1^{-1}$. The inner pair cancels first, and then the outer pair.' },
          { goal: 'Reach the identity with one or more crossings $R_1$, $R_2$ and without inverses.', setup: start, impossible: true, check: () => (!B.length ? 'there is no crossing.' : B.some(([, d]) => d < 0) ? 'there is an inverse.' : 'this is not the identity.'), why: 'As an $8\\times8$ matrix each of the two has the determinant $q^4$ in size. For $q=2$ this is $16$, so a product of them never has the determinant $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which modules are inside a tensor product?
  crystal: {
    height: 300, last: 250,
    desc: 'A grid of points, joined to hooks.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'uq-m', 3, () => change()), T = slider(fig, 'uq-l', 1, () => change()); const change = () => { goals.update(); draw(); }; const m = () => S.v, n = () => T.v, Z = () => strings(m(), n()), sizes = () => Z().map((s) => s.length - 1);
      function draw() {
        S.show(String(m())); T.show(String(n())); fig.clear(); frame(P, 142, 126); const u = 38, at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([-u * m() / 2 + u * p[0], u * n() / 2 - u * p[1]]), C = /** @type {const} */ (['blue', 'yellow', 'green', 'pink', 'orange', 'violet']); Z().forEach((s, k) => { for (const i of range(1, s.length - 1)) go(P, at(s[i - 1]), at(s[i]), 7, C[k], 2.6); s.forEach((p, i) => P.dot(at(p), i ? 4.5 : 7, paint(C[k]))); });
        const l = lines(fig, 312); l(48, `V${'₀₁₂₃₄₅'[m()]} ⊗ V${'₀₁₂₃₄₅'[n()]}: ${(m() + 1) * (n() + 1)} points`, BOLD); sizes().forEach((d, k) => l(76 + 20 * k, `V${[...String(d)].map((x) => '₀₁₂₃₄₅₆₇₈₉'[+x]).join('')}: ${d + 1} ${d ? 'points' : 'point'}`, bold(C[k])));
      }
      const start = () => { S.v = 3; T.v = 1; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find a product with exactly four summands.', setup: start, check: () => (sizes().length === 4 || `there are $${sizes().length}$.`), why: 'The smaller one of $m$ and $n$ must be $3$.' },
          { goal: 'Find a product with $m,n\\ge1$ that contains $V_0$.', setup: start, check: () => (!m() || !n() ? 'take $m,n\\ge1$.' : sizes().includes(0) || '$V_0$ is not there.'), why: '$m=n$. The one point is the corner of the innermost hook.' },
          { goal: 'Find a product that contains $V_1$ and $V_2$.', setup: start, impossible: true, check: () => (sizes().includes(1) ? '$V_2$ is not there.' : sizes().includes(2) ? '$V_1$ is not there.' : 'both are not there.'), why: 'The summands are $V_{m+n},V_{m+n-2},\\dots$ So their numbers are all even or all odd.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which polynomial belongs to the knot?
  twist: {
    height: 300, last: 250,
    desc: 'Two strands with crossings, closed to a ring, and bars for the coefficients of a polynomial.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'uq-t', 10, () => change()); const change = () => { goals.update(); draw(); }; const n = () => S.v - 6, J = () => Object.entries(invariant(n())).map(([e, c]) => [Number(e), c]).filter(([, c]) => c).sort((a, b) => b[0] - a[0]), text = () => J().map(([e, c], i) => `${c < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${Math.abs(c) === 1 && e ? '' : Math.abs(c)}${e === 0 ? '' : e === 1 ? 'q' : `q${sup(e)}`}`).join('');
      function draw() {
        S.show(neg(n())); fig.clear(); frame(P, 142, 126); const N = Math.abs(n()), y = 74, w = N ? 180 / N : 180, C = /** @type {const} */ (['blue', 'yellow']); let who = [0, 1]; const odd = N % 2 === 1, col = (/** @type {number} */ c) => paint(odd ? 'blue' : C[c]), W = { 'stroke-width': 3.4 }; for (const i of range(0, N - 1)) { const x = -90 + w * i, line = (/** @type {number} */ c, /** @type {number} */ s, /** @type {boolean} */ over) => { const p = (/** @type {number} */ t) => /** @type {Pt} */ ([x + w * t, y + s * 15 * (1 - 2 * t)]); if (over) P.path([p(0), p(1)], { stroke: col(c), ...W }); else { P.path([p(0), p(0.36)], { stroke: col(c), ...W }); P.path([p(0.64), p(1)], { stroke: col(c), ...W }); } }; line(who[0], 1, n() > 0); line(who[1], -1, n() < 0); who = [who[1], who[0]]; } if (!N) { P.path([[-90, y + 15], [90, y + 15]], { stroke: col(0), ...W }); P.path([[-90, y - 15], [90, y - 15]], { stroke: col(1), ...W }); } const ring0 = (/** @type {number} */ s, /** @type {number} */ c, /** @type {number} */ r) => P.path([[-90, y + s * 15], [-90 - r, y + s * 15], [-90 - r, y - 32 - r], [90 + r, y - 32 - r], [90 + r, y + s * 15], [90, y + s * 15]], { stroke: col(c), ...W }); ring0(1, 0, 34); ring0(-1, 1, 14);
        const Y = -58, X = (/** @type {number} */ e) => 6.6 * e; P.path([[-134, Y], [134, Y]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const [e, c] of J()) P.path(corners(X(e) - 4.5, Y, 9, 26 * c), { close: 1, fill: paint(c > 0 ? 'green' : 'pink'), stroke: 'none' }); for (const e of [-18, -9, 0, 9, 18]) P.text([X(e), Y - 46], neg(e), SMALL, 0, 4);
        const l = lines(fig, 312), t = text(), cut = t.length > 30 ? t.lastIndexOf(' ', 30) - 1 : t.length, k = t.lastIndexOf(' ', cut); l(48, odd ? 'one knot' : 'two rings', BOLD); if (t.length <= 28) l(84, t, bold('green')); else { const z = Math.max(t.lastIndexOf(' + ', 28), t.lastIndexOf(' − ', 28)); l(84, t.slice(0, z), bold('green')); l(106, t.slice(z + 1), bold('green')); } if (k < -9) l(130, '', START);
      }
      const start = () => { S.v = 10; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find the $n$ with the polynomial $q^2+q^6-q^8$.', setup: start, check: () => (n() === -3 || 'this is another polynomial.'), why: '$n=-3$. The knot is a trefoil. For $n=3$ we get its mirror image, with $q^{-1}$ in place of $q$.' },
          { goal: 'Find an $n$ with the polynomial $1$.', setup: start, check: () => (J().length === 1 && J()[0][0] === 0 && J()[0][1] === 1 || 'this is another polynomial.'), why: '$n=1$ or $n=-1$. This is a ring with a twist, so not knotted.' },
          { goal: 'Find an odd $n$ other than $1$ and $-1$ with the polynomial $1$.', setup: start, impossible: true, check: () => (n() % 2 === 0 ? 'take an odd $n$.' : Math.abs(n()) === 1 ? 'take another $n$.' : 'this is another polynomial.'), why: 'So none of these knots can be untied. We also see that all are different.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When do two rows commute?
  ice: {
    height: 300, last: 250,
    desc: 'A square with an ellipse and one point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'uq-x', 4, () => change()), T = slider(fig, 'uq-y', 6, () => change()); const change = () => { goals.update(); draw(); }; const A = row(1, 1, 1), a = () => S.v, b = () => T.v, D = () => (a() ** 2 + b() ** 2 - 49) / (2 * a() * b()), big = () => gap(A, row(a(), b(), 7));
      function draw() {
        S.show(String(a())); T.show(String(b())); fig.clear(); frame(P, 142, 126); const u = 25, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-112 + u * x, -100 + u * y]); P.path([at(9, 0), at(0, 0), at(0, 8.6)], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path(range(0, 60).map((i) => { const t = (Math.PI / 2) * (i / 60), c = Math.cos(t), s = Math.sin(t), r = 7 / Math.sqrt(c * c - c * s + s * s); return at(r * c, r * s); }), { stroke: paint('blue'), 'stroke-width': 2.2, fill: 'none' }); for (const x of range(1, 8)) for (const y of range(1, 8)) P.dot(at(x, y), 1.6, paint('mute')); P.dot(at(a(), b()), 7, paint(big() === 0 ? 'green' : 'pink')); P.text(at(8.9, -0.55), 'a', { ...SMALL, 'font-size': 14 }, 0, 4); P.text(at(-0.55, 8.5), 'b', { ...SMALL, 'font-size': 14 }, 0, 4);
        const l = lines(fig, 312); l(48, `(a, b, c) = (${a()}, ${b()}, 7)`, BOLD); l(84, `δ = ${dec(D(), 3)}`, bold('blue')); l(108, `largest entry of`, START); l(128, `AB − BA: ${big()}`, bold(big() === 0 ? 'green' : 'pink'));
      }
      const start = () => { S.v = 4; T.v = 6; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find weights with $a\\ne b$ for which the two rows commute.', setup: start, check: () => (a() === b() ? '$a$ and $b$ are equal.' : big() === 0 || 'they do not commute.'), why: '$(8,3)$, $(3,8)$, $(8,5)$ or $(5,8)$. All these points lie on the ellipse.' },
          { goal: 'Find weights with $\\delta=1$.', setup: start, check: () => (Math.abs(D() - 1) < 1e-9 || `$\\delta$ is not $1$.`), why: '$a$ and $b$ differ by $7$: $(8,1)$ or $(1,8)$. The rows do not commute, because $\\delta$ is not $\\frac12$.' },
          { goal: 'Find a point on the ellipse for which the rows do not commute.', setup: start, impossible: true, check: () => (Math.abs(D() - 0.5) > 1e-9 ? 'the point is not on the ellipse.' : 'they commute.'), why: 'On the ellipse $\\delta=\\frac12$, the same value as for the first row. Then the rows commute. This follows from the equation of Yang and Baxter.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
