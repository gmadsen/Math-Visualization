// ABOUTME: The figures of the page on Khovanov homology: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/resolve-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), sum = (/** @type {number[]} */ v) => v.reduce((s, x) => s + x, 0);
/** Three diagrams: two strands with three crossings, closed to a ring. The signs of the crossings from top to bottom. */
export const SIGNS = /** @type {Record<string, number[]>} */ ({ tre: [1, 1, 1], un: [1, 1, -1], mir: [-1, -1, -1] });
/** Does the choice b at a crossing with the sign s turn the two strands back? @param {number} s @param {number} b */
export const turns = (s, b) => (s > 0 ? b === 1 : b === 0);
/** The circles of a smoothing: each of the eight half strands (left or right, above crossing 0, 1, 2 or below all) with the number of its circle. @param {string} k @param {number[]} b */
export const circles = (k, b) => { const p = range(0, 7), root = (/** @type {number} */ i) => { let j = i; while (p[j] !== j) j = p[j]; return j; }, join = (/** @type {number} */ i, /** @type {number} */ j) => { const [x, y] = [root(i), root(j)]; p[Math.max(x, y)] = Math.min(x, y); }; SIGNS[k].forEach((s, c) => { if (turns(s, b[c])) { join(2 * c, 2 * c + 1); join(2 * c + 2, 2 * c + 3); } else { join(2 * c, 2 * c + 2); join(2 * c + 1, 2 * c + 3); } }); join(0, 6); join(1, 7); const r = [...new Set(range(0, 7).map(root))]; return { of: range(0, 7).map((i) => r.indexOf(root(i))), n: r.length }; };
/** The two ways around a square of a split after a merge, for the start x ⊗ y; the letter at most once may be X. The result is c times what is written in `w`. @param {string} e @param {number[]} s signs of the edges: first and second step of the one way, then of the other. */
export const square = (e, s) => ({ ways: [s[0] * s[1], s[2] * s[3]], c: s[0] * s[1] + s[2] * s[3], w: e === '11' ? '1 ⊗ X + X ⊗ 1' : e === 'XX' ? '' : 'X ⊗ X' });
const rank = (/** @type {number[][]} */ m, /** @type {number} */ p) => { const a = m.map((r) => r.map((x) => ((x % p) + p) % p)); let k = 0; const inv = (/** @type {number} */ x) => { let [r, e, b] = [1, p - 2, x]; while (e) { if (e % 2) r = (r * b) % p; b = (b * b) % p; e = Math.floor(e / 2); } return r; }; for (let c = 0; a.length && c < a[0].length && k < a.length; c++) { const q = a.findIndex((r, i) => i >= k && r[c]); if (q < 0) continue; [a[k], a[q]] = [a[q], a[k]]; const v = inv(a[k][c]); for (let i = k + 1; i < a.length; i++) if (a[i][c]) { const f = (a[i][c] * v) % p; a[i] = a[i].map((x, j) => (x + (p - f) * a[k][j]) % p); } k += 1; } return k; };
const memo = /** @type {Map<string, Record<string, number[]>>} */ (new Map());
/** For each pair "i,j": the dimension of the chain group and of its homology, over the field with p elements (10007 in place of the rational numbers). @param {string} k @param {number} p */
export const homology = (k, p) => { const key = `${k}${p}`, old = memo.get(key); if (old) return old; const minus = SIGNS[k].filter((s) => s < 0).length, shift = 3 - minus - 2 * minus, /** @type {{ b: number[], x: number[], i: number, j: number }[]} */ gens = [];
  for (const v of range(0, 7)) { const b = [v >> 2, (v >> 1) & 1, v & 1], n = circles(k, b).n; for (const u of range(0, 2 ** n - 1)) { const x = range(0, n - 1).map((c) => (u >> c) & 1); gens.push({ b, x, i: sum(b) - minus, j: n - 2 * sum(x) + sum(b) + shift }); } }
  const name = (/** @type {number[]} */ b, /** @type {number[]} */ x) => `${b.join('')}|${x.join('')}`, d = (/** @type {typeof gens[0]} */ g) => { const out = /** @type {Map<string, number>} */ (new Map()), A = circles(k, g.b); g.b.forEach((bit, c) => { if (bit) return; const nb = g.b.map((y, i) => (i === c ? 1 : y)), B = circles(k, nb), sg = sum(g.b.slice(0, c)) % 2 ? -1 : 1, x = Array(B.n).fill(0); range(0, 7).forEach((h) => { x[B.of[h]] = g.x[A.of[h]]; }); const here = [2 * c, 2 * c + 1, 2 * c + 2, 2 * c + 3], from = [...new Set(here.map((h) => A.of[h]))], to = [...new Set(here.map((h) => B.of[h]))], add = (/** @type {number[][]} */ l) => l.forEach((v) => { const y = [...x]; to.forEach((t, i) => { y[t] = v[i]; }); const q = name(nb, y); out.set(q, (out.get(q) ?? 0) + sg); }); if (from.length === 2) { const t = g.x[from[0]] + g.x[from[1]]; if (t < 2) add([[t]]); } else add(g.x[from[0]] ? [[1, 1]] : [[0, 1], [1, 0]]); }); return out; };
  /** @type {Record<string, number[]>} */ const res = {}, cell = (/** @type {number} */ i, /** @type {number} */ j) => gens.filter((g) => g.i === i && g.j === j), rk = (/** @type {number} */ i, /** @type {number} */ j) => { const a = cell(i, j), t = new Map(cell(i + 1, j).map((g, q) => [name(g.b, g.x), q])); return a.length && t.size ? rank(a.map((g) => { const r = Array(t.size).fill(0); d(g).forEach((v, q) => { r[/** @type {number} */ (t.get(q))] = v; }); return r; }), p) : 0; }; for (const g of gens) { const q = `${g.i},${g.j}`; if (!res[q]) { const n = cell(g.i, g.j).length; res[q] = [n, n - rk(g.i, g.j) - rk(g.i - 1, g.j)]; } } memo.set(key, res); return res; };
/** The alternating sums of both dimensions in one row j. @param {string} k @param {number} p @param {number} j */
export const euler = (k, p, j) => { const h = homology(k, p), at = (/** @type {number} */ i) => h[`${i},${j}`] ?? [0, 0]; return { row: range(-3, 3).map(at), sums: [0, 1].map((w) => sum(range(-3, 3).map((i) => (i % 2 ? -1 : 1) * at(i)[w]))) }; };
/** The square of (a + bX)/2 in the algebra with X² = t, as coefficients of 1 and X, times 4. @param {number} a @param {number} b @param {number} t */
export const squareOf = (a, b, t) => [a * a + t * b * b, 2 * a * b];
/** Coefficients of a product of numbers [n] = q^(n−1) + … + q^(1−n), from the highest power down, in steps of two. @param {number[]} f */
export const quantum = (f) => f.reduce((p, n) => { if (!n) return []; const r = Array(p.length + n - 1).fill(0); p.forEach((x, i) => range(0, n - 1).forEach((j) => { r[i + j] += x; })); return r; }, [1]);
export const webs = (/** @type {string} */ w, /** @type {number} */ n) => quantum(w === 'circle' ? [n] : w === 'two' ? [n, n] : [n, n - 1]);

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
  // How many circles remain?
  smooth: {
    height: 300, last: 250,
    desc: 'A closed braid with three crossings, or its smoothing.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'tre', w = 'knot', b = ['0', '0', '0']; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('kh-d', () => k, (/** @type {string} */ v) => { k = v; change(); }), seen2 = fig.choice('kh-w', () => w, (/** @type {string} */ v) => { w = v; change(); }), rows = ['kh-a', 'kh-b', 'kh-c'].map((id, i) => fig.choice(id, () => b[i], (/** @type {string} */ v) => { b[i] = v; w = 'circles'; change(); })), bits = () => b.map(Number), n = () => circles(k, bits()).n, ones = () => sum(bits());
      function draw() {
        seen1(); seen2(); rows.forEach((f) => f()); fig.clear(); frame(P, 142, 126); const X = [-72, -24], top = (/** @type {number} */ c) => 84 - 56 * c, C = circles(k, bits()), col = (/** @type {number} */ h) => (w === 'knot' ? 'blue' : ['blue', 'yellow', 'green'][C.of[h]]), line = (/** @type {Pt[]} */ p, /** @type {string} */ c) => P.path(p, { fill: 'none', stroke: paint(c), 'stroke-width': 4.5 });
        [0, 1].forEach((s) => { const o = s ? 24 : 72, h = s ? 96 : 114; line([[X[s], top(0)], [X[s], h - 8], [X[s] + 8, h], [o - 8, h], [o, h - 8], [o, 8 - h], [o - 8, -h], [X[s] + 8, -h], [X[s], 8 - h], [X[s], top(3)]], col(s)); });
        SIGNS[k].forEach((sg, c) => { const y = top(c), z = y - 56, t = range(0, 12).map((i) => i / 12), ease = (/** @type {number} */ u) => 0.5 - 0.5 * Math.cos(Math.PI * u); if (w === 'knot') { const a = t.map((u) => /** @type {Pt} */ ([X[0] + 48 * ease(u), y - 56 * u])), e = t.map((u) => /** @type {Pt} */ ([X[1] - 48 * ease(u), y - 56 * u])), over = sg > 0 ? e : a, under = sg > 0 ? a : e; line(under.slice(0, 5), 'blue'); line(under.slice(8), 'blue'); line(over, 'blue'); } else if (turns(sg, Number(b[c]))) { const arc = (/** @type {number} */ y0, /** @type {number} */ d) => range(0, 12).map((i) => /** @type {Pt} */ ([-48 - 24 * Math.cos((Math.PI * i) / 12), y0 - d * 21 * Math.sin((Math.PI * i) / 12)])); line(arc(y, 1), col(2 * c)); line(arc(z, -1), col(2 * c + 2)); } else { line([[X[0], y], [X[0], z]], col(2 * c)); line([[X[1], y], [X[1], z]], col(2 * c + 1)); } P.text([-112, y - 28], w === 'knot' ? '123'[c] : `${c + 1}: ${b[c]}`, { ...BOLD, 'font-size': 15 }, 0, 5); });
        const l = lines(fig, 312); l(48, `choice: ${b.join('')}`, BOLD); l(70, `number of ones: ${ones()}`, START); l(104, `circles: ${n()}`, bold('yellow'));
      }
      const start = () => { k = 'tre'; w = 'knot'; b = ['0', '0', '0']; };
      const goals = fig.goals({
        state: () => [['tre', 'un', 'mir'].indexOf(k), w === 'knot' ? 0 : 1, ...bits()],
        targets: [
          { goal: 'Take the trefoil, and get three circles.', setup: start, check: () => (k !== 'tre' ? 'take the trefoil.' : n() === 3 || `the number of circles is $${n()}$.`), why: 'The choice $111$: all strands turn back.' },
          { goal: 'Take the diagram of the circle, and get three circles.', setup: start, check: () => (k !== 'un' ? 'take the diagram of the circle.' : n() === 3 || `the number of circles is $${n()}$.`), why: 'The choice $110$. At the third crossing the strand that lay above lies below, so $0$ and $1$ change their roles.' },
          { goal: 'Take the trefoil, and get two circles with an odd number of ones.', setup: start, impossible: true, check: () => (k !== 'tre' ? 'take the trefoil.' : n() === 2 ? 'the number of ones is even.' : `the number of circles is $${n()}$.`), why: 'Each change at a crossing merges two circles or splits one. So the number of circles always changes by exactly $1$. For $000$ there are two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do the two ways cancel?
  square: {
    height: 300, last: 250,
    desc: 'A square with four arrows.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let e = '11', s = ['1', '1', '1', '1']; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('kh-e', () => e, (/** @type {string} */ v) => { e = v; change(); }), rows = ['kh-p', 'kh-q', 'kh-r', 'kh-s'].map((id, i) => fig.choice(id, () => s[i], (/** @type {string} */ v) => { s[i] = v; change(); })), X = () => square(e, s.map(Number)), minus = () => s.filter((x) => x === '-1').length;
      function draw() {
        seen1(); rows.forEach((f) => f()); fig.clear(); frame(P, 142, 126); const x = X(), V = /** @type {Pt[]} */ ([[-104, 0], [0, 78], [0, -78], [104, 0]]), edge = (/** @type {Pt} */ p, /** @type {Pt} */ q, /** @type {number} */ i) => { const on = s[i] === '-1', c = on ? 'pink' : 'green', d = [q[0] - p[0], q[1] - p[1]], a = /** @type {Pt} */ ([p[0] + 0.24 * d[0], p[1] + 0.24 * d[1]]), z = /** @type {Pt} */ ([p[0] + 0.76 * d[0], p[1] + 0.76 * d[1]]); P.path([a, z], { stroke: paint(c), 'stroke-width': 3 }); go(P, a, z, 0, c, 3); P.text([(a[0] + z[0]) / 2 + (d[0] * d[1] > 0 ? -16 : 8), (a[1] + z[1]) / 2 + 13 * (i % 2 ? 1 : 1)], on ? '−' : '+', { ...bold(c), 'font-size': 20 }, 0, 5); }; edge(V[0], V[1], 0); edge(V[1], V[3], 1); edge(V[0], V[2], 2); edge(V[2], V[3], 3); ['00', '10', '01', '11'].forEach((t, i) => { const two = i === 0 || i === 3, [a, y] = V[i]; for (const u of two ? [-9, 9] : [0]) ring(P, [a + u, y], two ? 7 : 13, { stroke: paint('blue'), 'stroke-width': 3 }); P.text([a - 8, y - 28], t, { ...START, 'font-size': 14 }, 0, 5); });
        const l = lines(fig, 312), g = (/** @type {number} */ c) => (!x.w ? '0' : `${c < 0 ? '−' : '+'}(${x.w})`); l(48, `upper way: ${g(x.ways[0])}`, START); l(70, `lower way: ${g(x.ways[1])}`, START); l(104, `sum: ${!x.w || !x.c ? '0' : `${neg(x.c)}·(${x.w})`}`, bold(!x.w || !x.c ? 'green' : 'pink'));
      }
      const start = () => { e = '11'; s = ['1', '1', '1', '1']; };
      const goals = fig.goals({
        state: () => [['11', '1X', 'X1', 'XX'].indexOf(e), ...s.map(Number)],
        targets: [
          { goal: 'Start with $1\\otimes1$, and get the sum $0$ with exactly three minus signs.', setup: start, check: () => (e !== '11' ? 'start with $1\\otimes1$.' : minus() !== 3 ? `there are $${minus()}$ minus signs.` : X().c === 0 || 'the sum is not $0$.'), why: 'With an odd number of minus signs the two ways have opposite signs.' },
          { goal: 'Get the sum $-2\\,X\\otimes X$.', setup: start, check: () => (X().w !== 'X ⊗ X' ? 'this start does not lead to $X\\otimes X$.' : X().c === -2 || `the sum is $${X().c}\\,X\\otimes X$.`), why: 'Start with $1\\otimes X$ or $X\\otimes1$, and take exactly one minus sign on each way.' },
          { goal: 'Start with $X\\otimes X$, and get a sum other than $0$.', setup: start, impossible: true, check: () => (e !== 'XX' ? 'start with $X\\otimes X$.' : 'the sum is $0$.'), why: 'The first step multiplies, and $X\\cdot X=0$. So both ways give $0$ for all signs.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What survives in the homology?
  table: {
    height: 300, last: 250,
    desc: 'A table of dimensions.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'tre', f = 'q'; const I = slider(fig, 'kh-i', 0, () => change()), J = slider(fig, 'kh-j', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('kh-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), seen2 = fig.choice('kh-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), j = () => 2 * J.v + 1, H = (/** @type {string} */ g) => homology(k, g === 'q' ? 10007 : 2), at = (/** @type {string} */ g) => H(g)[`${I.v},${j()}`] ?? [0, 0];
      function draw() {
        seen1(); seen2(); I.show(neg(I.v)); J.show(neg(j())); fig.clear(); frame(P, 142, 126); const h = H(f), x = (/** @type {number} */ i) => -6 + 34 * i, y = (/** @type {number} */ q) => 11 + 10.4 * q; for (const i of range(-3, 3)) P.text([x(i), -116], neg(i), { ...SMALL, 'font-size': 14 }, 0, 5); for (const q of [-9, -5, -1, 3, 7]) P.text([-130, y(q)], neg(q), { ...SMALL, 'font-size': 13 }, 0, 5); for (const i of range(-3, 3)) for (const o of range(-5, 4).map((q) => 2 * q + 1)) { const v = h[`${i},${o}`]; P.path(corners(x(i) - 16, y(o) - 9.4, 32, 18.8), { close: 1, fill: v && v[1] ? wash('yellow', 35) : 'none', stroke: paint(v ? 'blue' : 'line'), 'stroke-width': v ? 1.5 : 0.8 }); if (v) P.text([x(i), y(o)], v[1] ? `${v[1]}` : '0', { ...(v[1] ? NUM : SMALL), 'font-size': 14 }, 0, 5); } P.path(corners(x(I.v) - 17, y(j()) - 10.4, 34, 20.8), { close: 1, fill: 'none', stroke: paint('pink'), 'stroke-width': 3 });
        const l = lines(fig, 312), v = at(f); l(48, `i = ${neg(I.v)}, j = ${neg(j())}`, bold('pink')); l(82, `chain group: dimension ${v[0]}`, bold('blue')); l(104, `homology: dimension ${v[1]}`, bold('yellow'));
      }
      const start = () => { k = 'tre'; f = 'q'; I.v = 0; J.v = 2; };
      const goals = fig.goals({
        state: () => [['tre', 'un', 'mir'].indexOf(k), f === 'q' ? 0 : 1, I.v, J.v],
        targets: [
          { goal: 'Take the trefoil and $\\mathbb Q$, and find the place with $i=3$ where the homology is not $0$.', setup: start, check: () => (k !== 'tre' || f !== 'q' ? 'take the trefoil and $\\mathbb Q$.' : I.v !== 3 ? 'take $i=3$.' : at('q')[1] > 0 || 'the homology is $0$ there.'), why: '$j=9$: the three circles with the label $1$ each. The splits before give only elements that contain $X$.' },
          { goal: 'Take the trefoil, and find a place where the homology is $0$ over $\\mathbb Q$, but not over $\\mathbb F_2$.', setup: start, check: () => (k !== 'tre' ? 'take the trefoil.' : at('q')[1] ? 'it is not $0$ over $\\mathbb Q$.' : at('2')[1] > 0 || 'it is $0$ for both.'), why: '$i=2$ or $i=3$ with $j=7$. Over $\\mathbb Z$ the homology has an element $x\\ne0$ with $2x=0$ there.' },
          { goal: 'Take the diagram of the circle, and find homology at $i\\ne0$.', setup: start, impossible: true, check: () => (k !== 'un' ? 'take the diagram of the circle.' : I.v === 0 ? 'take $i\\ne0$.' : 'the homology is $0$ there.'), why: 'The homology depends only on the knot. A circle without crossings has the chain group $A$ at $i=0$ and nothing else.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does the polynomial forget?
  euler: {
    height: 300, last: 250,
    desc: 'Two rows of bars for the dimensions.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'tre', f = 'q'; const J = slider(fig, 'kh-m', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('kh-g', () => k, (/** @type {string} */ v) => { k = v; change(); }), seen2 = fig.choice('kh-h', () => f, (/** @type {string} */ v) => { f = v; change(); }), j = () => 2 * J.v + 1, X = () => euler(k, f === 'q' ? 10007 : 2, j()), hom = () => sum(X().row.map((v) => v[1]));
      function draw() {
        seen1(); seen2(); J.show(neg(j())); fig.clear(); frame(P, 142, 126); const e = X(); [0, 1].forEach((w) => { const y0 = w ? -94 : 22; P.path([[-132, y0], [132, y0]], { stroke: paint('mute') }); e.row.forEach((v, q) => { const i = q - 3, c = i % 2 ? 'pink' : 'green', x0 = 36 * i; if (v[w]) { P.path(corners(x0 - 13, y0, 26, 11 * v[w]), { close: 1, fill: wash(c, 50), stroke: paint(c), 'stroke-width': 1.8 }); P.text([x0, y0 + 11 * v[w] + 12], String(v[w]), { ...NUM, 'font-size': 15 }, 0, 5); } if (w) P.text([x0, y0 - 16], neg(i), { ...SMALL, 'font-size': 14 }, 0, 5); }); });
        const l = lines(fig, 312), t = (/** @type {number} */ w) => neg(e.sums[w]); l(48, `power of q: ${neg(j())}`, BOLD); l(82, `above, chain groups: ${t(0)}`, START); l(104, `below, homology: ${t(1)}`, START); l(126, e.sums[0] === e.sums[1] ? 'both sums are equal' : 'the sums differ', bold('green'));
      }
      const start = () => { k = 'tre'; f = 'q'; J.v = 2; };
      const goals = fig.goals({
        state: () => [['tre', 'un', 'mir'].indexOf(k), f === 'q' ? 0 : 1, J.v],
        targets: [
          { goal: 'Take the trefoil, and find a power with the sum $-1$.', setup: start, check: () => (k !== 'tre' ? 'take the trefoil.' : X().sums[1] === -1 || `the sum is $${X().sums[1]}$.`), why: '$j=9$. The polynomial is $q+q^3+q^5-q^9$.' },
          { goal: 'Find a place where the sum is $0$, but the homology is not.', setup: start, check: () => (X().sums[1] ? 'the sum is not $0$.' : hom() > 0 || 'the homology is $0$ too.'), why: 'Over $\\mathbb F_2$, for the trefoil with $j=7$ or its mirror image with $j=-7$. Two dimensions cancel in the sum.' },
          { goal: 'Let the two sums be different.', setup: start, impossible: true, check: () => ('the two sums are equal.'), why: 'A map of rank $r$ from one chain group to the next removes $r$ dimensions from both of them. In the alternating sum this cancels.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which elements are their own square?
  halves: {
    height: 300, last: 250,
    desc: 'Points of a plane and their squares.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const T = slider(fig, 'kh-t', 0, () => change()), A = slider(fig, 'kh-u', 1, () => change()), B = slider(fig, 'kh-v', 2, () => change()); const change = () => { goals.update(); draw(); }; const q = () => squareOf(A.v, B.v, T.v), own = () => q()[0] === 2 * A.v && q()[1] === 2 * B.v, h = (/** @type {number} */ x) => (x < 0 ? '−' : '') + frac(Math.abs(x), 2), g = (/** @type {number} */ x) => (x < 0 ? '−' : '') + frac(Math.abs(x), 4);
      function draw() {
        T.show(neg(T.v)); A.show(h(A.v)); B.show(h(B.v)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); for (const a of range(-2, 2)) for (const b of range(-2, 2)) P.dot([40 * a, 36 * b], 2.5, paint('mute')); for (const a of range(-4, 4)) for (const b of range(-4, 4)) { const s = squareOf(a, b, T.v); if (s[0] === 2 * a && s[1] === 2 * b) ring(P, [20 * a, 18 * b], 11, { stroke: paint('green'), 'stroke-width': 2.4 }); } const s = q(), to = /** @type {Pt} */ ([10 * s[0], 9 * s[1]]), me = /** @type {Pt} */ ([20 * A.v, 18 * B.v]), inside = Math.abs(to[0]) < 134 && Math.abs(to[1]) < 118; if (inside) P.dot(to, 6.5, paint('pink')); P.dot(me, 6.5, paint('yellow'));
        const l = lines(fig, 312), word = (/** @type {string} */ a, /** @type {string} */ b) => `(${a}) + (${b})X`; l(48, `e = ${word(h(A.v), h(B.v))}`, bold('yellow')); l(70, `e² = ${word(g(s[0]), g(s[1]))}`, bold('pink')); l(92, inside ? '' : 'e² lies outside of the picture', START); l(126, own() ? 'e is its own square' : 'e is not its own square', BOLD);
      }
      const start = () => { T.v = 0; A.v = 1; B.v = 2; };
      const goals = fig.goals({
        state: () => [T.v, A.v, B.v],
        targets: [
          { goal: 'Take $z=1$, and find an $e$ with $e^2=e$ that is neither $0$ nor $1$.', setup: start, check: () => (T.v !== 1 ? 'take $z=1$.' : B.v === 0 ? 'take an $e$ that contains $X$.' : own() || '$e^2$ is different from $e$.'), why: '$\\frac12+\\frac12X$ or $\\frac12-\\frac12X$. Their product is $0$, and their sum is $1$.' },
          { goal: 'Take $z=1$, and find an $e$ with $e^2=1$ that is neither $1$ nor $-1$.', setup: start, check: () => (T.v !== 1 ? 'take $z=1$.' : B.v === 0 ? 'take an $e$ that contains $X$.' : (q()[0] === 4 && q()[1] === 0) || '$e^2$ is different from $1$.'), why: '$e=X$ or $e=-X$. Multiplication by $X$ changes the sign of one of the two halves.' },
          { goal: 'Take $z=0$, and find an $e$ with $e^2=e$ that is neither $0$ nor $1$.', setup: start, impossible: true, check: () => (T.v !== 0 ? 'take $z=0$.' : '$e^2$ is different from $e$.'), why: 'For $e=a+bX$ with $b\\ne0$ we need $2ab=b$, so $a=\\frac12$. But $a^2=a$ fails: $\\frac14\\ne\\frac12$. This algebra does not fall into two parts.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What is the value of a graph?
  webs: {
    height: 300, last: 250,
    desc: 'A graph and the coefficients of its polynomial.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let w = 'circle'; const N = slider(fig, 'kh-n', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('kh-o', () => w, (/** @type {string} */ v) => { w = v; change(); }), X = () => webs(w, N.v);
      function draw() {
        seen1(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const c = X(), m = Math.max(5, ...c); if (w === 'theta') { const arc = (/** @type {number} */ s) => range(0, 24).map((i) => /** @type {Pt} */ ([-34 + 68 * (i / 24), 76 + s * 30 * Math.sin((Math.PI * i) / 24)])); P.path(arc(1), { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); P.path(arc(-1), { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); P.path([[-34, 76], [34, 76]], { stroke: paint('yellow'), 'stroke-width': 7 }); } else for (const x of w === 'two' ? [-36, 36] : [0]) ring(P, [x, 76], 28, { stroke: paint('blue'), 'stroke-width': 3 }); P.path([[-134, -92], [134, -92]], { stroke: paint('mute') }); c.forEach((v, i) => { const e = c.length - 1 - 2 * i, x0 = 13 * e, t = (96 * v) / m; P.path(corners(x0 - 10, -92, 20, t), { close: 1, fill: wash('green', 50), stroke: paint('green'), 'stroke-width': 1.8 }); P.text([x0, -92 + t + 12], String(v), { ...NUM, 'font-size': 15 }, 0, 5); P.text([x0, -109], neg(e), { ...SMALL, 'font-size': 13 }, 0, 5); });
        const l = lines(fig, 312); l(48, `N = ${N.v}`, BOLD); l(70, `value at q = 1: ${sum(c)}`, bold('green')); l(104, c.length ? `highest power: ${c.length - 1}` : 'the value is 0', START);
      }
      const start = () => { w = 'circle'; N.v = 2; };
      const goals = fig.goals({
        state: () => [['circle', 'two', 'theta'].indexOf(w), N.v],
        targets: [
          { goal: 'Get a polynomial with the value $12$ at $q=1$.', setup: start, check: () => (sum(X()) === 12 || `the value is $${sum(X())}$.`), why: 'The graph with a thick edge for $N=4$: $[4][3]$ becomes $4\\cdot3$.' },
          { goal: 'Get the polynomial with the coefficients $1,2,2,1$.', setup: start, check: () => (X().join() === '1,2,2,1' || 'these are not its coefficients.'), why: 'The graph with a thick edge for $N=3$: $[3][2]=q^3+2q+2q^{-1}+q^{-3}$.' },
          { goal: 'Get a polynomial that changes if $q$ and $q^{-1}$ change places.', setup: start, impossible: true, check: () => ('this one stays the same.'), why: 'Each $[n]$ is symmetric, and so are all sums and products of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many handles does a surface need?
  genus: {
    height: 300, last: 250,
    desc: 'Trefoils and mirror images in a row.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'kh-x', 2, () => change()), B = slider(fig, 'kh-y', 0, () => change()), G = slider(fig, 'kh-z', 1, () => change()); const change = () => { goals.update(); draw(); }; const s = () => 2 * (A.v - B.v), need = () => Math.abs(s()) / 2;
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); G.show(String(G.v)); fig.clear(); frame(P, 142, 126); const row = (/** @type {number} */ n, /** @type {number} */ y0, /** @type {string} */ c, /** @type {number} */ d) => range(0, n - 1).forEach((i) => { const o = [-104 + 52 * i, y0]; P.path(range(0, 90).map((q) => { const t = (2 * Math.PI * q) / 90, r = 7.5; return /** @type {Pt} */ ([o[0] + r * (Math.sin(t) + 2 * Math.sin(2 * t)) * d, o[1] + r * (Math.cos(t) - 2 * Math.cos(2 * t))]); }), { fill: 'none', stroke: paint(c), 'stroke-width': 2.6 }); }); row(A.v, 72, 'yellow', 1); row(B.v, 4, 'blue', -1); range(0, Math.min(A.v, B.v) - 1).forEach((i) => P.path([[-104 + 52 * i, 46], [-104 + 52 * i, 30]], { stroke: paint('green'), 'stroke-width': 4 })); P.path([[-134, -52], [134, -52]], { stroke: paint('line') }); range(0, G.v - 1).forEach((i) => ring(P, [-104 + 52 * i, -88], 15, { stroke: paint(G.v >= need() ? 'green' : 'pink'), 'stroke-width': 6 }));
        const l = lines(fig, 312); l(48, `s = ${neg(s())}`, bold('yellow')); l(70, `needed handles: at least ${need()}`, START); l(92, `chosen handles: ${G.v}`, START); l(126, G.v >= need() ? 'such a surface exists' : 'there is no such surface', bold(G.v >= need() ? 'green' : 'pink'));
      }
      const start = () => { A.v = 2; B.v = 0; G.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v, G.v],
        targets: [
          { goal: 'Take four knots in total, and find a surface without handles.', setup: start, check: () => (A.v + B.v !== 4 ? 'take four knots in total.' : G.v ? 'choose no handles.' : need() === 0 || 'such a surface does not exist.'), why: 'Two trefoils and two mirror images. A knot together with its mirror image always bounds a disk in the ball.' },
          { goal: 'Take five knots in total that need three handles, and choose this number.', setup: start, check: () => (A.v + B.v !== 5 ? 'take five knots in total.' : need() !== 3 ? `they need $${need()}$.` : G.v === 3 || 'choose three handles.'), why: 'Four of one kind and one of the other kind. One pair needs no handle.' },
          { goal: 'Take three trefoils and no mirror image, and find a surface with two handles.', setup: start, impossible: true, check: () => (A.v !== 3 || B.v ? 'take three trefoils and no mirror image.' : G.v !== 2 ? 'choose two handles.' : 'such a surface does not exist.'), why: 'Here $s=6$, and the theorem demands at least $\\frac{|s|}2=3$ handles.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
