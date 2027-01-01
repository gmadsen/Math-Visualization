// ABOUTME: The figures of the page on quaternions and octonions: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/division-planes.mjs for the live figures.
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
/** The conjugate of an element of ℝ, ℂ, ℍ, 𝕆, …, given by 2ⁿ coordinates. @param {number[]} x */
export const bar = (x) => x.map((t, i) => (i ? -t : t));
/** The product by doubling, (a, b)(c, d) = (ac − d̄b, da + bc̄). @param {number[]} x @param {number[]} y @returns {number[]} */
export const times = (x, y) => { const n = x.length / 2; if (n < 1) return [x[0] * y[0]]; const [a, b, c, d] = [x.slice(0, n), x.slice(n), y.slice(0, n), y.slice(n)], p = times(a, c), q = times(bar(d), b), r = times(d, a), s = times(b, bar(c)); return [...p.map((t, i) => t - q[i]), ...r.map((t, i) => t + s[i])]; };
export const size2 = (/** @type {number[]} */ x) => x.reduce((s, t) => s + t * t, 0);
export const unit = (/** @type {number} */ n, /** @type {number} */ i) => range(0, n - 1).map((j) => (i === j ? 1 : 0));
/** (e₁ + e_b)(e_c ± e_d) with n coordinates. @param {number} n @param {number} b @param {number} c @param {number} d @param {number} s */
export const pair = (n, b, c, d, s) => times(unit(n, 1).map((t, i) => t + (i === b ? 1 : 0)), unit(n, c).map((t, i) => t + (i === d ? s : 0)));
/** The seven lines of the plane of Fano: e_a e_b = e_c for each [a, b, c], also in turn. @type {[number, number, number][]} */
export const LINES = [[1, 2, 4], [2, 3, 5], [3, 4, 6], [4, 5, 7], [5, 6, 1], [6, 7, 2], [7, 1, 3]];
/** The product of two units ±e₀, …, ±e₇ of the octonions in the names of Fano; a unit is [sign, index]. @param {[number, number]} x @param {[number, number]} y @returns {[number, number]} */
export const fano = ([s, a], [t, b]) => { if (!a || !b) return [s * t, a || b]; if (a === b) return [-s * t, 0]; for (const l of LINES) { const i = l.indexOf(a), j = l.indexOf(b); if (i >= 0 && j >= 0) return [s * t * ((j - i + 3) % 3 === 1 ? 1 : -1), l[3 - i - j]]; } return [0, 0]; };
/** n as a sum of k squares of whole numbers, the largest first, or null. @param {number} n @param {number} k @returns {number[] | null} */
export const squares = (n, k) => { if (k === 1) { const r = Math.round(Math.sqrt(n)); return r * r === n ? [r] : null; } for (let a = Math.floor(Math.sqrt(n)); a >= 0; a -= 1) { const rest = squares(n - a * a, k - 1); if (rest) return [a, ...rest]; } return null; };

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
  // What is the product of two arrows?
  product: {
    height: 300, last: 250,
    desc: 'Two arrows in the plane of i and j.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const K = ['hq-a', 'hq-b', 'hq-c', 'hq-d'], S0 = [2, 1, 1, 2], S = K.map((i, j) => slider(fig, i, S0[j], () => change())); const say = (/** @type {[string, number][]} */ L) => { const t = L.filter(([, v]) => Math.abs(v) > 1e-9).map(([n, v]) => `${v < 0 ? '−' : '+'} ${n && Math.abs(Math.abs(v) - 1) < 1e-9 ? '' : dec(Math.abs(v), 2)}${n}`).join(' '); return t ? t.replace(/^\+ /, '').replace(/^− /, '−') : '0'; }; const change = () => { goals.update(); draw(); }; const v = () => S.map((s) => s.v), p = () => [0, v()[0], v()[1], 0], q = () => [0, v()[2], v()[3], 0], zero = () => !size2(p()) || !size2(q());
      function draw() {
        S.forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const u = 19.5, [a, b, c, d] = v(), A = /** @type {Pt} */ ([u * a, u * b]), C = /** @type {Pt} */ ([u * c, u * d]); P.path([[-136, 0], [136, 0]], { stroke: paint('line') }); P.path([[0, -120], [0, 120]], { stroke: paint('line') }); P.text([128, -12], 'i', { ...SMALL, 'font-size': 15 }, 0, 5); P.text([12, 112], 'j', { ...SMALL, 'font-size': 15 }, 0, 5);
        const sh = 1; P.path([[0, 0], [sh * A[0], sh * A[1]], [sh * (A[0] + C[0]), sh * (A[1] + C[1])], [sh * C[0], sh * C[1]]], { close: 1, fill: wash('green', 20), stroke: 'none' });
        if (size2(p())) go(P, [0, 0], A, 0, 'blue', 4); if (size2(q())) go(P, [0, 0], C, 0, 'yellow', 4);
        const l = lines(fig, 312), x = times(p(), q()), y = times(q(), p()), T = (/** @type {number[]} */ z) => say([['', z[0]], ['k', z[3]]]); l(48, `p = ${say([['i', a], ['j', b]])}`, bold('blue')); l(70, `q = ${say([['i', c], ['j', d]])}`, bold('yellow')); l(106, `pq = ${T(x)}`, BOLD); l(128, `qp = ${T(y)}`, BOLD); l(164, `|p|² × |q|² = ${size2(p()) * size2(q())}`, START); l(186, `|pq|² = ${size2(x)}`, START);
      }
      const start = () => { S.forEach((s, i) => { s.v = S0[i]; }); };
      const goals = fig.goals({
        state: () => v(),
        targets: [
          { goal: 'Get $pq=qp$ with $p\\ne q$, both different from $0$.', setup: start, check: () => (zero() ? 'one arrow is $0$.' : p().join() === q().join() ? 'the arrows are equal.' : times(p(), q())[3] === 0 || '$pq$ and $qp$ are different.'), why: 'Both arrows lie on one line, for example $q=-p$ or $q=2p$. Then there is no area between them.' },
          { goal: 'Get $pq=-qp$ with both arrows different from $0$.', setup: start, check: () => (zero() ? 'one arrow is $0$.' : times(p(), q())[0] === 0 || 'the number without $k$ is not $0$.'), why: 'The arrows are perpendicular, for example $i$ and $j$. Then only the area remains, and it changes its sign.' },
          { goal: 'Get $pq=0$ with both arrows different from $0$.', setup: start, impossible: true, check: () => (zero() ? 'one arrow is $0$.' : size2(times(p(), q())) === 0 || 'the product is not $0$.'), why: 'We have $|pq|=|p|\\cdot|q|$. So a product is $0$ only if a factor is $0$. Arrows cannot be perpendicular and parallel at the same time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is everything back at its place?
  turn: {
    height: 300, last: 250,
    desc: 'A point on a circle, and a shape that turns twice as fast.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const T = slider(fig, 'hq-t', 2, () => change()); const change = () => { goals.update(); draw(); }; const deg = () => 45 * T.v, h = () => (deg() * Math.PI) / 360, home = () => T.v % 8 === 0;
      function draw() {
        T.show(`${deg()}°`); fig.clear(); frame(P, 142, 126); const Z = /** @type {Pt} */ ([-74, 0]), W = /** @type {Pt} */ ([72, 0]), R = 48; ring(P, Z, R, { stroke: paint('line'), 'stroke-width': 2 }); P.path(range(0, 64).map((i) => { const a = (h() * i) / 64; return /** @type {Pt} */ ([Z[0] + R * Math.cos(a), Z[1] + R * Math.sin(a)]); }), { stroke: paint('blue'), 'stroke-width': 4 }); P.dot([Z[0] + R, 0], 4, paint('mute')); P.dot([Z[0] - R, 0], 4, paint('mute')); P.text([Z[0] + R - 13, 0], '1', { ...SMALL, 'font-size': 14 }, 0, 5); P.text([Z[0] - R + 16, 0], '−1', { ...SMALL, 'font-size': 14 }, 0, 5); P.dot([Z[0] + R * Math.cos(h()), R * Math.sin(h())], 8, paint('blue')); P.text([Z[0], -76], 'q', { ...NUM, fill: paint('blue') }, 0, 5);
        const F = [[-38, -24], [38, -24], [38, 0], [-14, 0], [-14, 24], [-38, 24]], turn = (/** @type {number} */ x, /** @type {number} */ y) => { const a = 2 * h(); return /** @type {Pt} */ ([W[0] + x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); }; P.path(F.map(([x, y]) => /** @type {Pt} */ ([W[0] + x, y])), { close: 1, stroke: paint('mute'), 'stroke-dasharray': '4 4' }); P.path(F.map(([x, y]) => turn(x, y)), { close: 1, fill: wash('yellow', 30), stroke: paint('yellow'), 'stroke-width': 2.5 }); P.text([W[0], -76], 'shape', { ...NUM, fill: paint('yellow') }, 0, 5);
        const l = lines(fig, 312), c = Math.cos(h()), s = Math.sin(h()), part = (/** @type {number} */ x) => dec(Math.abs(x), 3); l(48, `q = ${Math.abs(s) < 1e-9 ? dec(c, 3) : Math.abs(c) < 1e-9 ? `${s < 0 ? '−' : ''}k` : `${dec(c, 3)} ${s < 0 ? '−' : '+'} ${part(s)} k`}`, bold('blue')); l(72, `the shape turns by ${deg()}°`, bold('yellow'));
      }
      const start = () => { T.v = 2; };
      const goals = fig.goals({
        state: () => [T.v],
        targets: [
          { goal: 'Get $q=-1$.', setup: start, check: () => (Math.abs(Math.cos(h()) + 1) < 1e-9 || '$q$ is different from $-1$.'), why: 'One full turn, $360^\\circ$. The shape is back, but $q$ is not. So $q$ and $-q$ give the same turn.' },
          { goal: 'Turn the shape into the position for $90^\\circ$, but with a negative real part of $q$.', setup: start, check: () => (T.v % 8 !== 2 ? 'the shape is in another position.' : Math.cos(h()) < 0 || 'the real part of $q$ is positive.'), why: '$450^\\circ$. This is the other quaternion with the same effect.' },
          { goal: 'Get $q=1$, while the shape is not in its first position.', setup: start, impossible: true, check: () => (Math.abs(Math.cos(h()) - 1) > 1e-9 ? '$q$ is different from $1$.' : !home() || 'the shape is in its first position.'), why: 'The turn is $v\\mapsto qvq^{-1}$. For $q=1$ nothing moves.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can a product of two numbers other than 0 be 0?
  zero: {
    height: 300, last: 250,
    desc: 'A row of boxes for the coordinates of a product.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'o', g = '+'; const C = slider(fig, 'hq-e', 3, () => change()), D = slider(fig, 'hq-f', 5, () => change()); const change = () => { goals.update(); draw(); }; const n = () => (k === 'o' ? 8 : 16), c = () => Math.min(C.v, n() - 1), d = () => Math.min(D.v, n() - 1), b = () => (k === 'o' ? 2 : 10), s = () => (g === '+' ? 1 : -1), X = () => pair(n(), b(), c(), d(), s()), low = (/** @type {number} */ x) => String(x).split('').map((t) => '₀₁₂₃₄₅₆₇₈₉'[+t]).join('');
      const seen1 = fig.choice('hq-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), seen2 = fig.choice('hq-g', () => g, (/** @type {string} */ v) => { g = v; change(); });
      function draw() {
        seen1(); seen2(); C.max = n() - 1; D.max = n() - 1; C.show(String(c())); D.show(String(d())); fig.clear(); frame(P, 142, 126); const x = X(), w = 31, row = n() === 8 ? [22] : [22, -36]; x.forEach((t, i) => { const X0 = -4 * w + w * (i % 8), y = row[i >> 3], col = t > 0 ? 'blue' : 'pink'; P.path(corners(X0 + 2, y - 13, w - 4, 26), { close: 1, fill: t ? paint(col) : 'none', stroke: paint(t ? col : 'line') }); P.text([X0 + w / 2, y], neg(t), { ...NUM, 'font-size': 14, fill: t ? 'var(--on-accent)' : paint('mute') }, 0, 5); P.text([X0 + w / 2, y + 23], i ? `e${low(i)}` : '1', { ...SMALL, 'font-size': 12 }, 0, 4); });
        const E = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ m) => { const z = times(unit(n(), i), unit(n(), j)).map((t) => t * m), f = z.findIndex((t) => t); return `${z[f] < 0 ? '−' : ''}${f ? `e${low(f)}` : '1'}`; }, l = lines(fig, 312);
        l(40, `x = e₁ + e${low(b())}`, BOLD); l(62, `y = e${low(c())} ${g === '+' ? '+' : '−'} e${low(d())}`, BOLD); l(92, `e₁ times y: ${E(1, c(), 1)}, ${E(1, d(), s())}`, START); l(114, `e${low(b())} times y: ${E(b(), c(), 1)}, ${E(b(), d(), s())}`, START); l(150, `|xy|² = ${size2(x)}`, bold('blue')); l(172, `|x|² × |y|² = ${2 * size2(unit(n(), c()).map((t, i) => t + (i === d() ? s() : 0)))}`, START);
      }
      const start = () => { k = 'o'; g = '+'; C.v = 3; D.v = 5; };
      const goals = fig.goals({
        state: () => [k, g, c(), d()],
        targets: [
          { goal: 'Sedenions: find $y\\ne0$ with $xy=0$.', setup: start, check: () => (k !== 's' ? 'choose the sedenions.' : c() === d() && g === '-' ? '$y$ is $0$.' : size2(X()) === 0 || 'the product is not $0$.'), why: 'For example $(e_1+e_{10})(e_4-e_{15})=0$. The four products cancel in pairs.' },
          { goal: 'Sedenions: find two different units $e_c$ and $e_d$, so that $|xy|^2$ is larger than $|x|^2|y|^2$.', setup: start, check: () => (k !== 's' ? 'choose the sedenions.' : c() === d() ? 'take two different units.' : size2(X()) > 4 || `$|xy|^2$ is $${size2(X())}$.`), why: 'Change the sign in a solution of goal 1. Then the products add up in place of canceling, and $|xy|^2=8$.' },
          { goal: 'Octonions: find $y\\ne0$ with $xy=0$.', setup: start, impossible: true, check: () => (k !== 'o' ? 'choose the octonions.' : c() === d() && g === '-' ? '$y$ is $0$.' : size2(X()) === 0 || 'the product is not $0$.'), why: 'In the octonions $|xy|=|x|\\cdot|y|$. If two of the four products cancel, then the other two add up.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do the brackets matter?
  fano: {
    height: 300, last: 250,
    desc: 'Seven points on seven lines with arrows.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'hq-m', 1, () => change()), B = slider(fig, 'hq-n', 1, () => change()), C = slider(fig, 'hq-o', 2, () => change()); const change = () => { goals.update(); draw(); }; const e = (/** @type {{ v: number }} */ s) => /** @type {[number, number]} */ ([1, s.v]), L = () => fano(fano(e(A), e(B)), e(C)), R = () => fano(e(A), fano(e(B), e(C))), three = () => new Set([A.v, B.v, C.v]).size === 3, low = (/** @type {number} */ x) => '₀₁₂₃₄₅₆₇'[x], name = (/** @type {[number, number]} */ [s, i]) => `${s < 0 ? '−' : ''}${i ? `e${low(i)}` : '1'}`;
      function draw() {
        [A, B, C].forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const y0 = -74, h = 178, a = h / Math.sqrt(3), V = /** @type {Record<number, Pt>} */ ({ 1: [-a, y0], 2: [a, y0], 3: [0, y0 + h], 4: [0, y0], 5: [a / 2, y0 + h / 2], 7: [-a / 2, y0 + h / 2], 6: [0, y0 + h / 3] }), on = [A.v, B.v, C.v], r = h / 3;
        for (const t of LINES) { const lit = three() && on.every((x) => t.includes(x)), st = { stroke: paint(lit ? 'yellow' : 'mute'), 'stroke-width': lit ? 4 : 1.6 }, tip = (/** @type {Pt} */ m, /** @type {number} */ w) => P.path([[m[0] + 8 * Math.cos(w), m[1] + 8 * Math.sin(w)], [m[0] + 7 * Math.cos(w + 2.5), m[1] + 7 * Math.sin(w + 2.5)], [m[0] + 7 * Math.cos(w - 2.5), m[1] + 7 * Math.sin(w - 2.5)]], { close: 1, fill: paint(lit ? 'yellow' : 'mute'), stroke: 'none' });
          if (t.includes(4) && t.includes(5)) { ring(P, V[6], r, st); [-30, 90, 210].forEach((w0) => { const w = ((w0 + 0) * Math.PI) / 180; if (w0 === 90) return; tip([V[6][0] + r * Math.cos(w), V[6][1] + r * Math.sin(w)], w + Math.PI / 2); }); }
          else { const line = /** @type {number[]} */ ([0, 1, 2].map((i) => [t[i], t[(i + 1) % 3], t[(i + 2) % 3]]).find((u) => Math.hypot(V[u[0]][0] - V[u[2]][0], V[u[0]][1] - V[u[2]][1]) > Math.max(Math.hypot(V[u[0]][0] - V[u[1]][0], V[u[0]][1] - V[u[1]][1]), Math.hypot(V[u[1]][0] - V[u[2]][0], V[u[1]][1] - V[u[2]][1])) + 1)); const [p, q, z] = line.map((i) => V[i]), w = Math.atan2(z[1] - p[1], z[0] - p[0]); P.path([p, z], st); tip([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], w); tip([(z[0] + q[0]) / 2, (z[1] + q[1]) / 2], w); } }
        for (const i of range(1, 7)) { const j = on.indexOf(i); ring(P, V[i], 12, { fill: j < 0 ? 'var(--inset)' : paint(['blue', 'green', 'pink'][j]), stroke: paint(j < 0 ? 'mute' : ['blue', 'green', 'pink'][j]), 'stroke-width': 2 }); P.text(V[i], String(i), { ...NUM, 'font-size': 14, fill: j < 0 ? 'var(--ink)' : 'var(--on-accent)' }, 0, 5); }
        const l = lines(fig, 312); l(40, `ab = ${name(fano(e(A), e(B)))}`, START); l(62, `ba = ${name(fano(e(B), e(A)))}`, START); l(98, `bc = ${name(fano(e(B), e(C)))}`, START); l(134, `(ab)c = ${name(L())}`, bold('yellow')); l(156, `a(bc) = ${name(R())}`, bold('yellow'));
      }
      const start = () => { A.v = 1; B.v = 1; C.v = 2; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Take three different units with $(ab)c=a(bc)$.', setup: start, check: () => (!three() ? 'take three different units.' : L().join() === R().join() || 'the results are different.'), why: 'Three points on one line, for example $e_1,e_2,e_4$. With $1$ they span a copy of the quaternions.' },
          { goal: 'Get $(ab)c=-a(bc)$.', setup: start, check: () => (L()[0] === -R()[0] && L()[1] === R()[1] || 'the results are equal.'), why: 'Three points that are not on one line, for example $e_1,e_2,e_3$.' },
          { goal: 'Use one unit twice, and get $(ab)c\\ne a(bc)$.', setup: start, impossible: true, check: () => (three() ? 'one unit must occur twice.' : L().join() !== R().join() || 'the results are equal.'), why: 'If only two different units occur, both lie on one line. In general any two octonions generate an associative algebra.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many square roots does a quaternion have?
  roots: {
    height: 300, last: 250,
    desc: 'A quaternion and its square.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = ['hq-u', 'hq-v', 'hq-w'].map((i, j) => slider(fig, i, [0, 5, 0][j], () => change())); const say = (/** @type {[string, number][]} */ L) => { const t = L.filter(([, v]) => Math.abs(v) > 1e-9).map(([n, v]) => `${v < 0 ? '−' : '+'} ${n && Math.abs(Math.abs(v) - 1) < 1e-9 ? '' : dec(Math.abs(v), 2)}${n}`).join(' '); return t ? t.replace(/^\+ /, '').replace(/^− /, '−') : '0'; }; const change = () => { goals.update(); draw(); }; const x = () => [...S.map((s) => s.v / 5), 0], X2 = () => times(x(), x()).map((t) => Math.round(t * 1e6) / 1e6), is = (/** @type {number[]} */ y) => X2().every((t, i) => Math.abs(t - y[i]) < 1e-9);
      function draw() {
        S.forEach((s) => s.show(dec(s.v / 5, 1))); fig.clear(); frame(P, 142, 126); const u = 66, [a, b, c] = x(); P.path([[-136, 0], [136, 0]], { stroke: paint('line') }); P.path([[0, -120], [0, 120]], { stroke: paint('line') }); ring(P, [0, 0], u, { stroke: paint('green'), 'stroke-width': 2, 'stroke-dasharray': '5 4' }); P.text([128, -12], 'i', { ...SMALL, 'font-size': 15 }, 0, 5); P.text([12, 112], 'j', { ...SMALL, 'font-size': 15 }, 0, 5); if (b || c) go(P, [0, 0], [u * b, u * c], 0, 'blue', 4); P.dot([u * b, u * c], 5, paint('blue'));
        const l = lines(fig, 312), y = X2(), N = (/** @type {number[]} */ z) => say([['', z[0]], ['i', z[1]], ['j', z[2]], ['k', z[3]]]); l(48, `x = ${N([a, b, c, 0])}`, bold('blue')); l(72, `x² = ${N(y)}`, BOLD); l(108, `2a · x = ${N(x().map((t) => Math.round(2e6 * a * t) / 1e6))}`, START); l(130, `|x|² = ${dec(size2(x()), 2)}`, START);
      }
      const start = () => { [0, 5, 0].forEach((v, i) => { S[i].v = v; }); };
      const goals = fig.goals({
        state: () => S.map((s) => s.v),
        targets: [
          { goal: 'Get $x^2=-1$ with an $x$ that contains both $i$ and $j$.', setup: start, check: () => (!x()[1] || !x()[2] ? '$i$ or $j$ is missing.' : is([-1, 0, 0, 0]) || '$x^2$ is not $-1$.'), why: 'For example $x=0.6\\,i+0.8\\,j$. Every point of the green circle works. With $k$ it becomes a whole sphere of square roots of $-1$.' },
          { goal: 'Get $x^2=2i$.', setup: start, check: () => (is([0, 2, 0, 0]) || '$x^2$ is different.'), why: '$x=1+i$ or $x=-1-i$, as in the complex numbers.' },
          { goal: 'Get $x^2=2i$ with an $x$ that contains $j$.', setup: start, impossible: true, check: () => (!x()[2] ? '$j$ is missing.' : is([0, 2, 0, 0]) || '$x^2$ is different.'), why: 'The square of $a+v$ with an arrow $v$ is $a^2-|v|^2+2av$. So if $x^2$ is not real, then $v$ has the direction of $i$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is a product of sums of squares a sum of squares?
  squares: {
    height: 300, last: 250,
    desc: 'Three rows of squares.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = '2'; const M = slider(fig, 'hq-r', 2, () => change()), N = slider(fig, 'hq-s', 5, () => change()); const change = () => { goals.update(); draw(); }; const K = () => +k, both = () => !!squares(M.v, K()) && !!squares(N.v, K()), all = () => squares(M.v * N.v, K());
      const seen1 = fig.choice('hq-z', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        seen1(); M.show(String(M.v)); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); [M.v, N.v, M.v * N.v].forEach((n, i) => { const q = squares(n, K()), y = [74, 22, -84][i], u = i < 2 ? 9 : 6, col = ['blue', 'yellow', 'green'][i]; if (!q) { P.text([0, y + 18], 'not possible', { ...SMALL, 'font-size': 14 }, 0, 5); return; } const t = q.filter((a) => a), W = t.reduce((s, a) => s + a * u + 12, -12); let x = -W / 2; for (const a of t) { for (const r of range(0, a - 1)) for (const c of range(0, a - 1)) P.path(corners(x + u * c, y + u * r, u - 1.2, u - 1.2), { close: 1, fill: paint(col), stroke: 'none' }); x += a * u + 12; } });
        const l = lines(fig, 312); [[`m = ${M.v}`, M.v, 'blue'], [`n = ${N.v}`, N.v, 'yellow'], [`mn = ${M.v * N.v}`, M.v * N.v, 'green']].forEach(([t, n, col], i) => { const q = squares(+n, K()); l(48 + 52 * i, String(t), bold(String(col))); l(70 + 52 * i, q ? `= ${q.map((a) => `${a}²`).join(' + ')}` : `is not a sum of ${k}`, START); });
      }
      const start = () => { k = '2'; M.v = 2; N.v = 5; };
      const goals = fig.goals({
        state: () => [k, M.v, N.v],
        targets: [
          { goal: 'Two squares: get $mn=65$, with $m$ and $n$ sums of two squares.', setup: start, check: () => (k !== '2' ? 'choose two squares.' : M.v * N.v !== 65 ? `$mn$ is $${M.v * N.v}$.` : both() || 'one of them is not a sum.'), why: '$5\\cdot13=(4+1)(9+4)=65=64+1$. With complex numbers: $(2+i)(3+2i)=4+7i$, and $16+49=65$ too.' },
          { goal: 'Three squares: $m$ and $n$ are sums of three squares, but $mn$ is not.', setup: start, check: () => (k !== '3' ? 'choose three squares.' : !both() ? 'one of them is not a sum.' : !all() || '$mn$ is a sum too.'), why: '$3\\cdot5=15$. So there cannot be a rule for three squares like the one for two.' },
          { goal: 'Two squares: $m$ and $n$ are sums of two squares, but $mn$ is not.', setup: start, impossible: true, check: () => (k !== '2' ? 'choose two squares.' : !both() ? 'one of them is not a sum.' : !all() || '$mn$ is a sum too.'), why: '$m=|z|^2$ and $n=|w|^2$ for complex numbers $z,w$ with whole coordinates. Then $mn=|zw|^2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
