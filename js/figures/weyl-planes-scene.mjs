// ABOUTME: The figures of the page on D-modules: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/weyl-planes.mjs for the live figures.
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
/** An operator is a table c with c[a][b] the coefficient of x^a ∂^b. */
export const SIZE = 5, ONE = () => range(0, SIZE - 1).map((a) => range(0, SIZE - 1).map((b) => (a + b ? 0 : 1)));
/** x times the operator. @param {number[][]} c */
export const timesX = (c) => c.map((r, a) => r.map((_, b) => (a ? c[a - 1][b] : 0)));
/** ∂ times the operator: ∂ x^a = x^a ∂ + a x^(a−1). @param {number[][]} c */
export const timesD = (c) => c.map((r, a) => r.map((_, b) => (b ? c[a][b - 1] : 0) + (a + 1 < SIZE ? (a + 1) * c[a + 1][b] : 0)));
/** The operator applied to x^n, as a list of coefficients. @param {number[][]} c @param {number} n */
export const apply = (c, n) => { const out = Array(n + SIZE).fill(0); c.forEach((r, a) => r.forEach((k, b) => { if (k && b <= n) out[n - b + a] += k * range(0, b - 1).reduce((p, i) => p * (n - i), 1); })); return out; };
/** The modules of the third figure: the powers x^i ξ^j that are leading terms of the equations. */
export const MODULES = { 0: [], d: [[0, 1]], x: [[1, 0]], e: [[1, 1]], a: [[0, 2]], b: [[0, 0]] };
/** The pairs (i, j) with i + j ≤ k that are not divisible by a leading term. @param {number[][]} lead @param {number} k */
export const standard = (lead, k) => range(0, k).flatMap((i) => range(0, k - i).map((j) => [i, j])).filter(([i, j]) => !lead.some(([a, b]) => i >= a && j >= b));
/** The values of two solutions of (x∂ − p/4)(x∂ − q/4)u = 0 at the end of a walk of n quarter turns on the unit circle; the second one is without the factor i for p = q. @param {number} p @param {number} q @param {number} n */
export const walk = (p, q, n) => { const t = (Math.PI * n) / 2, e = (/** @type {number} */ k) => [Math.cos((k * t) / 4), Math.sin((k * t) / 4)]; return { u: e(p), v: p === q ? e(q).map((z) => z * t) : e(q) }; };
/** Do both solutions have their old values after n whole turns? @param {number} p @param {number} q @param {number} n */
export const back = (p, q, n) => p !== q && (p * n) % 4 === 0 && (q * n) % 4 === 0;
/** The loops around 0 and 1 on mK + n iK′, and the same loops backwards. */
export const LOOPS = { a: (/** @type {number[]} */ [m, n]) => [m + 2 * n, n], A: (/** @type {number[]} */ [m, n]) => [m - 2 * n, n], b: (/** @type {number[]} */ [m, n]) => [m, n - 2 * m], B: (/** @type {number[]} */ [m, n]) => [m, n + 2 * m] };
/** The roots of the polynomials of Bernstein and Sato, in twelfths. */
export const ROOTS = { 1: [-12], 2: [-12, -6], 3: [-12, -8, -4], q: [-18, -12], c: [-14, -12, -10], n: [-12, -12] };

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
  // Does the order matter?
  order: {
    height: 300, last: 250,
    desc: 'A table of numbers, the coefficients of an operator.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let c = ONE(), nx = 0, nd = 0, note = ''; const change = () => { goals.update(); draw(); }; const poly = () => apply(c, 3), factor = () => poly()[3]; fig.press('dw-o', (/** @type {string} */ v) => { note = ''; if (v === '0') { c = ONE(); nx = nd = 0; } else if (v === 'x' && nx < 4) { c = timesX(c); nx += 1; } else if (v === 'd' && nd < 4) { c = timesD(c); nd += 1; } else note = 'the table ends here'; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const a of range(0, 4)) for (const b of range(0, 4)) { const x = -88 + 44 * a, y = -84 + 38 * b, k = c[a][b]; P.path(corners(x, y, 42, 36), { close: 1, fill: k ? wash('yellow', 34) : 'none', stroke: paint(k ? 'yellow' : 'line') }); if (k) P.text([x + 21, y + 18], String(k), { ...NUM, 'font-size': 17 }, 0, 6); } for (const i of range(0, 4)) { P.text([-67 + 44 * i, -100], i ? `x${i > 1 ? sup(i) : ''}` : '1', { ...SMALL, 'font-size': 14 }, 0, 5); P.text([-108, -66 + 38 * i], i ? `∂${i > 1 ? sup(i) : ''}` : '1', { ...SMALL, 'font-size': 14 }, 0, 5); }
        const l = lines(fig, 312), e = 3 + nx - nd, k = e < 0 ? 0 : poly()[e]; l(48, `steps with x: ${nx}`, BOLD); l(72, `steps with ∂: ${nd}`, BOLD); l(108, `P x³ = ${k === 0 ? '0' : `${k === 1 && e ? '' : k}${e === 0 ? '' : e === 1 ? ' x' : ` x${sup(e)}`}`}`, bold('yellow')); if (note) l(144, note, START);
      }
      const start = () => { c = ONE(); nx = nd = 0; note = ''; };
      const goals = fig.goals({
        state: () => [nx, nd, note.length, ...c.flat()],
        targets: [
          { goal: 'Make the operator $x\\partial+1$.', setup: start, check: () => (nx === 1 && nd === 1 && c[0][0] === 1 || 'this is another operator.'), why: 'First $x$, then $\\partial$. By the product rule $\\partial(xu)=x\\,\\partial u+u$. The other order gives $x\\partial$.' },
          { goal: 'Find a $P$ with $Px^3=12x^3$.', setup: start, check: () => (nx !== nd ? 'the power of $x$ has changed.' : factor() === 12 || `the factor is $${factor()}$.`), why: 'For example $x$, $\\partial$, $\\partial$, $x$: the factors are $4$ and $3$.' },
          { goal: 'Use $\\partial$ at least once, and get $Px^3=x^3$.', setup: start, impossible: true, check: () => (nd === 0 ? 'use $\\partial$.' : nx !== nd ? 'the power of $x$ has changed.' : `the factor is $${factor()}$.`), why: 'Each $\\partial$ multiplies by the exponent. To get back to $x^3$, some $\\partial$ must go from $x^4$ to $x^3$ or from $x^3$ to $x^2$. This gives a factor $4$ or $3$, and the other factors are whole numbers.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where can we get with x and ∂?
  ladder: {
    height: 300, last: 250,
    desc: 'A row of points for powers of x, one of them marked, with arrows between neighbours.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = '0', n = 2, zero = false, note = ''; const change = () => { goals.update(); draw(); }; const al = () => +k / 12, showK = fig.choice('dw-a', () => k, (/** @type {string} */ v) => { k = v; n = 2; zero = false; note = ''; change(); }); fig.press('dw-s', (/** @type {string} */ v) => { note = ''; if (v === '0') { n = 2; zero = false; } else if (zero) note = 'from 0 we only get 0'; else if (v === 'x') { if (n < 3) n += 1; else note = 'the picture ends here'; } else if (al() + n === 0) zero = true; else if (n > -4) n -= 1; else note = 'the picture ends here'; change(); });
      function draw() {
        showK(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ i) => 20 + 34 * i; for (const i of range(-4, 3)) { const e = al() + i, on = !zero && i === n, name = k === '0' ? neg(i) : k === '6' ? `${neg(2 * i + 1)}/2` : `${neg(3 * i + 1)}/3`; if (i < 3) { go(P, [X(i), 22], [X(i + 1), 22], 3, 'blue', 2); if (al() + i + 1 !== 0) go(P, [X(i + 1), -22], [X(i), -22], 3, 'green', 2); else P.text([(X(i) + X(i + 1)) / 2, -22], '×', { ...NUM, 'font-size': 20, fill: paint('pink') }, 0, 7); } P.dot([X(i), 0], on ? 9 : 5, paint(on ? 'yellow' : e >= 0 && k === '0' ? 'ink' : 'mute')); P.text([X(i), k === '0' || i % 2 === 0 ? -52 : -72], name, { ...SMALL, 'font-size': 13 }, 0, 5); } P.text([0, 62], 'x: to the right', { ...SMALL, 'font-size': 14, fill: paint('blue') }, 0, 5); P.text([0, -102], '∂: to the left', { ...SMALL, 'font-size': 14, fill: paint('green') }, 0, 5);
        const l = lines(fig, 312), name = k === '0' ? neg(n) : k === '6' ? `${neg(2 * n + 1)}/2` : `${neg(3 * n + 1)}/3`; l(48, zero ? 'we are at 0' : `exponent: ${name}`, bold(zero ? 'pink' : 'yellow')); if (note) l(84, note, START);
      }
      const start = () => { k = '0'; n = 2; zero = false; note = ''; };
      const goals = fig.goals({
        state: () => [+k, n, +zero, note.length],
        targets: [
          { goal: 'Get to $0$.', setup: start, check: () => (zero || 'we are not at $0$.'), why: 'Take $\\alpha=0$ and apply $\\partial$ three times to $x^2$. The derivative of the constant is $0$.' },
          { goal: 'Get to a negative exponent.', setup: start, check: () => (zero ? 'we are at $0$.' : al() + n < 0 || 'the exponent is not negative.'), why: 'For $\\alpha=\\frac12$ or $\\alpha=\\frac13$ no exponent is $0$. So $\\partial$ never gives $0$, and we can go to the left as far as we like.' },
          { goal: 'Take $\\alpha=0$ and get to a negative exponent.', setup: start, impossible: true, check: () => (k !== '0' ? 'take $\\alpha=0$.' : zero ? 'we are at $0$.' : 'the exponent is not negative.'), why: 'The polynomials are closed under $x$ and $\\partial$. The step from $x^0$ to the left has the factor $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large is a module?
  count: {
    height: 300, last: 250,
    desc: 'A triangle of points, some of them marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = '0'; const S = slider(fig, 'dw-k', 3, () => change()); const change = () => { goals.update(); draw(); }; const M = () => MODULES[/** @type {'0'} */ (k)], N = () => standard(M(), S.v).length, showK = fig.choice('dw-m', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(S.v)); showK(); fig.clear(); frame(P, 142, 126); const Z = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Pt} */ ([-96 + 34 * i, -92 + 32 * j]), good = standard(M(), S.v); for (const i of range(0, 6)) for (const j of range(0, 6 - i)) { const on = good.some(([a, b]) => a === i && b === j); P.dot(Z(i, j), on ? 8 : 3, paint(on ? 'yellow' : 'mute')); } P.path([Z(S.v + 0.5, 0), Z(0, S.v + 0.5)].map(([x, y], i) => /** @type {Pt} */ (i ? [x - 10, y + 9] : [x + 10, y - 9])), { stroke: paint('blue'), 'stroke-dasharray': '5 4' }); P.text([30, -114], 'power of x', { ...SMALL, 'font-size': 13 }, 0, 5); P.text([-126, 108], '∂', { ...SMALL, 'font-size': 15 }, 0, 5);
        const l = lines(fig, 312); l(48, `yellow points: ${N()}`, bold('yellow')); l(84, k === 'b' ? 'this module is 0' : k === '0' ? 'grows like k²/2' : k === 'd' || k === 'x' ? 'k + 1' : '2k + 1', BOLD);
      }
      const start = () => { k = '0'; S.v = 3; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), S.v],
        targets: [
          { goal: 'Find a module with exactly $6$ yellow points for $k=5$.', setup: start, check: () => (S.v !== 5 ? 'take $k=5$.' : N() === 6 || `there are $${N()}$ yellow points.`), why: '$\\mathcal D/\\mathcal D\\partial$, the polynomials in $x$, or $\\mathcal D/\\mathcal Dx$.' },
          { goal: 'Find a module with exactly $13$ yellow points.', setup: start, check: () => (N() === 13 || `there are $${N()}$ yellow points.`), why: '$k=6$ and the equation $x\\partial-\\frac12$ or $\\partial^2-x$. An equation of degree $2$ gives $2k+1$.' },
          { goal: 'Find a module other than $0$ with at most $k$ yellow points.', setup: start, impossible: true, check: () => (k === 'b' ? 'this module is $0$.' : `there are $${N()}$ yellow points, and $k=${S.v}$.`), why: 'This is the inequality of Bernstein. In $\\mathcal D/(\\mathcal Dx+\\mathcal D\\partial)$ we have $1=\\partial x-x\\partial=0$, so nothing remains.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do the solutions come back?
  circuit: {
    height: 300, last: 250,
    desc: 'Two dials, each with the path of a point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'dw-p', 1, () => change()), T = slider(fig, 'dw-q', 0, () => change()), W = slider(fig, 'dw-t', 1, () => change()); const change = () => { goals.update(); draw(); }; const four = (/** @type {number} */ q) => frac(q, 4), log = () => S.v === T.v;
      function draw() {
        S.show(four(S.v)); T.show(four(T.v)); W.show(String(W.v)); fig.clear(); frame(P, 142, 126); const C = [-70, 70], r = 54, k = log() ? r / (8 * Math.PI) : r; C.forEach((x, i) => { ring(P, [x, 0], r, { fill: 'none', stroke: paint('line') }); const col = i ? 'yellow' : 'blue', at = (/** @type {number} */ n) => { const w = walk(S.v, T.v, n), z = i ? w.v : w.u, m = i ? k : r; return /** @type {Pt} */ ([x + m * z[0], m * z[1]]); }; P.path(range(0, 40 * W.v).map((j) => at(j / 10)), { fill: 'none', stroke: paint(col), 'stroke-width': 2.5 }); P.dot(at(0), 4, paint('mute')); P.dot(at(4 * W.v), 7, paint(col)); P.text([x, 84], i ? 'u₂' : 'u₁', { ...SMALL, 'font-size': 15, fill: paint(col) }, 0, 5); });
        const l = lines(fig, 312), ok = W.v > 0 && back(S.v, T.v, W.v); l(48, S.v ? (S.v === 4 ? 'u₁ = x' : `u₁: x to the power ${four(S.v)}`) : 'u₁ = 1', bold('blue')); l(72, log() ? 'u₂ = −i · u₁ · log x' : T.v ? (T.v === 4 ? 'u₂ = x' : `u₂: x to the power ${four(T.v)}`) : 'u₂ = 1', bold('yellow')); if (W.v) l(108, ok ? 'both have their old values' : 'not both have their old values', bold(ok ? 'green' : 'pink'));
      }
      const start = () => { S.v = 1; T.v = 0; W.v = 1; };
      const goals = fig.goals({
        state: () => [S.v, T.v, W.v],
        targets: [
          { goal: 'Choose $\\alpha,\\beta$ so that both solutions are back after two turns, but not after one.', setup: start, check: () => (W.v !== 2 ? 'walk two turns.' : !back(S.v, T.v, 2) ? 'they are not both back.' : !back(S.v, T.v, 1) || 'they were back after one turn.'), why: 'For example $\\alpha=\\frac12$ and $\\beta=0$. After one turn $x^{1/2}$ has the other sign.' },
          { goal: 'Find a solution that is not back after four turns.', setup: start, check: () => (W.v !== 4 ? 'walk four turns.' : !back(S.v, T.v, 4) || 'both are back.'), why: '$\\alpha=\\beta$. Each turn adds $2\\pi i$ to $\\log x$.' },
          { goal: 'Find a solution with $\\alpha\\ne\\beta$ that is not back after four turns.', setup: start, impossible: true, check: () => (log() ? 'here $\\alpha=\\beta$.' : W.v !== 4 ? 'walk four turns.' : 'both are back.'), why: 'For $\\alpha\\ne\\beta$ the solutions are the powers $x^\\alpha$ and $x^\\beta$. Four turns multiply them by $e^{8\\pi i\\alpha}=1$ and $e^{8\\pi i\\beta}=1$, because $4\\alpha$ and $4\\beta$ are whole.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do two loops do?
  loops: {
    height: 300, last: 250,
    desc: 'A grid of points with a marked one and the steps that led to it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let z = [1, 0], path = [[1, 0]], note = ''; const change = () => { goals.update(); draw(); }; fig.press('dw-l', (/** @type {string} */ v) => { note = ''; if (v === '0') { z = [1, 0]; path = [z]; } else { const w = LOOPS[/** @type {'a'} */ (v)](z); if (Math.abs(w[0]) > 9 || Math.abs(w[1]) > 8) note = 'this would leave the picture'; else { z = w; path = [...path, w].slice(-7); } } change(); }); const is = (/** @type {number} */ m, /** @type {number} */ n) => z[0] === m && z[1] === n;
      function draw() {
        fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const u = 14, at = (/** @type {number[]} */ [m, n]) => /** @type {Pt} */ ([u * m, u * n]); for (const m of range(-9, 9)) for (const n of range(-8, 8)) P.dot(at([m, n]), m % 2 && n % 2 === 0 ? 3 : 1.5, paint(m % 2 && n % 2 === 0 ? 'blue' : 'mute')); P.path(path.map(at), { fill: 'none', stroke: paint('yellow'), 'stroke-dasharray': '4 4' }); P.dot(at(z), 8, paint('yellow'));
        const l = lines(fig, 312), [m, n] = z, a = m === 0 ? '' : `${m === 1 ? '' : m === -1 ? '−' : neg(m)}K`, b = n === 0 ? '' : `${Math.abs(n) === 1 ? '' : Math.abs(n)} iK′`; l(48, `u = ${a}${b ? `${n < 0 ? ' − ' : ' + '}${b.trim()}` : ''}`, bold('yellow')); if (note) l(84, note, START);
      }
      const start = () => { z = [1, 0]; path = [z]; note = ''; };
      const goals = fig.goals({
        state: () => [...z, path.length, note.length],
        targets: [
          { goal: 'Turn $K$ into $5K-2iK^\\prime$.', setup: start, check: () => (is(5, -2) || 'this is another solution.'), why: 'Once around $1$, then once backwards around $0$.' },
          { goal: 'Turn $K$ into $-7K+4iK^\\prime$.', setup: start, check: () => (is(-7, 4) || 'this is another solution.'), why: 'Twice backwards around $1$, then once backwards around $0$. In the other order the result is different: the two loops do not commute.' },
          { goal: 'Turn $K$ into $-K$.', setup: start, impossible: true, check: () => ('this is another solution.'), why: 'The number of $iK^\\prime$ always stays even. So the number of $K$ changes by multiples of $4$. We start with $1$ and never get $-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where does the integral stop making sense?
  roots: {
    height: 300, last: 250,
    desc: 'A number line from −2 to 0 with marked points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = '1'; const S = slider(fig, 'dw-r', -3, () => change()); const change = () => { goals.update(); draw(); }; const R = () => ROOTS[/** @type {'1'} */ (k)], top = () => Math.max(...R()), ok = () => S.v > top(), root = () => R().includes(S.v), F = (/** @type {number} */ r) => frac(r, 12), B = () => (new Set(R()).size < R().length ? '(s + 1)²' : [...R()].reverse().map((r) => `(s + ${F(-r)})`).join('')), showK = fig.choice('dw-f', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(F(S.v).replace('-', '−')); showK(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ s) => 120 + 10 * s; P.text([0, 76], `b(s) = ${B()}`, { ...NUM, 'font-size': 15 }, 0, 6); P.path(corners(X(top()), -14, 120 - X(top()) + 10, 28), { close: 1, fill: wash('green', 34), stroke: 'none' }); P.path([[-130, 0], [130, 0]], { stroke: paint('mute') }); [[-24, '−2'], [-12, '−1'], [0, '0']].forEach(([s, t]) => { const x = X(+s); P.path([[x, -18], [x, -24]], { stroke: paint('mute') }); P.text([x, -38], String(t), SMALL, 0, 4); }); R().forEach((r) => P.dot([X(r), 0], 7, paint('yellow'))); P.path([[X(S.v), -24], [X(S.v), 32]], { stroke: paint('blue'), 'stroke-width': 3 }); P.text([X(S.v), 42], 's', { ...SMALL, 'font-size': 14, fill: paint('blue') }, 0, 5);
        const l = lines(fig, 312); l(48, ok() ? 'the integral is finite' : 'the integral is infinite', bold(ok() ? 'green' : 'pink')); if (root()) l(84, 's is a root of b', bold('yellow'));
      }
      const start = () => { k = '1'; S.v = -3; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), S.v],
        targets: [
          { goal: 'Choose the curve with a cusp, $x^2+y^3$, and find the largest $s$ for which the integral is infinite.', setup: start, check: () => (k !== 'c' ? 'take $x^2+y^3$.' : ok() ? 'the integral is finite.' : S.v === top() || 'there is a larger $s$.'), why: '$s=-\\frac56$. This is the largest root of $b$.' },
          { goal: 'Find an $f$ and an $s\\gt-\\frac12$ for which the integral is infinite.', setup: start, check: () => (S.v <= -6 ? '$s$ is too small.' : !ok() || 'the integral is finite.'), why: '$f=x^3$ and $-\\frac12\\lt s\\le-\\frac13$. The faster $f$ goes to $0$, the sooner the integral becomes infinite.' },
          { goal: 'Find an $f$ for which $-1$ is not a root of $b$.', setup: start, impossible: true, check: () => ('here $b(-1)=0$.'), why: 'Put $s=-1$ into the equation $P(s)f^{s+1}=b(s)f^s$. On the left $P(-1)$ acts on the constant $1$, so we get a polynomial. On the right there is $\\frac{b(-1)}f$. This is a polynomial only if $b(-1)=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
