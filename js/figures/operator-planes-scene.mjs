// ABOUTME: The figures of the page on operator algebras: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/operator-planes.mjs for the live figures.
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
/** A real matrix of size 2 by its rows. @typedef {[number, number, number, number]} Mat */
/** @param {Mat} a @param {Mat} b @returns {Mat} */
export const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];
/** @param {Mat} a @returns {Mat} */
export const star = (a) => [a[0], a[2], a[1], a[3]];
/** The norm: the largest length of a v for |v| = 1. @param {Mat} a */
export const norm = (a) => { const [p, q, , s] = mul(star(a), a); return Math.sqrt(Math.max(0, (p + s) / 2 + Math.hypot((p - s) / 2, q))); };
/** The norm of the n-th power, to the power 1/n. @param {Mat} a @param {number} n */
export const rootNorm = (a, n) => { let b = a; for (let i = 1; i < n; i++) b = mul(b, a); return norm(b) ** (1 / n); };
/** The projection onto the line with the angle w (in degrees). @param {number} w @returns {Mat} */
export const projection = (w) => { const c = Math.cos((w * Math.PI) / 180), s = Math.sin((w * Math.PI) / 180); return [c * c, c * s, c * s, s * s]; };
/** Which entries a matrix may have that commutes with diag(d). @param {number[]} d @returns {boolean[][]} */
export const commutant = (d) => d.map((x) => d.map((y) => x === y));
/** The group elements of length at most n, and the elements outside that one generator reaches: Z, Z², the free group. @param {string} G @param {number} n @returns {Pt} */
export const ball = (G, n) => (G === 'Z' ? [2 * n + 1, 2] : G === 'S' ? [2 * n * n + 2 * n + 1, 4 * (n + 1)] : [2 * 3 ** n - 1, 4 * 3 ** n]);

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */

/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */

/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */

/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // The norm of an operator.
  ellipse: {
    height: 300, last: 250,
    desc: 'The unit circle and its image under a matrix a, an ellipse. Two arrows are the images of the two basis vectors.',
    draw(fig) {
      const U = 34, P = fig.plane(152, 140, 1, 142, 126, true); let z = /** @type {Pt[]} */ ([[2, 0], [1, 1]]); const change = () => { goals.update(); draw(); }, a = () => /** @type {Mat} */ ([z[0][0], z[1][0], z[0][1], z[1][1]]), at = (/** @type {Pt} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]), keep = (/** @type {Pt} */ p) => /** @type {Pt} */ (p.map((v) => Math.max(-2, Math.min(2, Math.round(v * 2) / 2)))), sq = () => norm(mul(a(), a())), same = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-9;
      function draw() {
        fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const m = a(); ring(P, [0, 0], U, { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path(range(0, 59).map((i) => { const c = Math.cos((Math.PI * i) / 30), s = Math.sin((Math.PI * i) / 30); return at([m[0] * c + m[1] * s, m[2] * c + m[3] * s]); }), { close: 1, fill: wash('green', 16), stroke: paint('green'), 'stroke-width': 2 }); z.forEach((p, i) => { if (Math.hypot(...p) > 0.4) go(P, [0, 0], at(p), 0, i ? 'yellow' : 'blue', 2.2); });
        z.forEach((p, i) => P.drag(`c${i}`, `the image of the ${i ? 'second' : 'first'} basis vector`, at(p), { step: U / 2, r: 7, color: paint(i ? 'yellow' : 'blue'), ok: () => true, by: (/** @type {Pt} */ d) => at(keep([p[0] + d[0] / 2, p[1] + d[1] / 2])), say: () => `(${p[0]}, ${p[1]})` }, (/** @type {Pt} */ w) => { const v = keep([w[0] / U, w[1] / U]); if (v[0] === p[0] && v[1] === p[1]) return; z = z.map((x, j) => (j === i ? v : x)); change(); }));
        const l = lines(fig, 312), n = norm(m); l(48, `a = (${neg(m[0])}  ${neg(m[1])} ; ${neg(m[2])}  ${neg(m[3])})`, BOLD); l(84, `‖a‖ = ${dec(n)}`, bold('green')); l(108, `‖a‖² = ${dec(n * n)}`); l(132, `‖a*a‖ = ${dec(norm(mul(star(m), m)))}`); l(168, `‖a²‖ = ${dec(sq())}`, bold('pink'));
      }
      const start = () => { z = [[2, 0], [1, 1]]; };
      const goals = fig.goals({
        state: () => z.flat(),
        targets: [
          { goal: 'Find a matrix $a\\ne0$ with $a^2=0$.', setup: start, check: () => (norm(a()) < 1e-9 ? 'this is $a=0$.' : sq() < 1e-9 || '$a^2$ is not $0$.'), hint: 'Send one basis vector to $0$ and the other one into the same direction as the first.', why: 'So a product of operators can be $0$ although no factor is. The norm of $a^2$ says little about $a$. But $\\|a^*a\\|$ always tells us the norm.' },
          { goal: 'Find a matrix with $\\|a^2\\|=\\|a\\|^2$ and two different arrows that are not perpendicular.', setup: start, check: () => (same(sq(), norm(a()) ** 2) ? (Math.abs(z[0][0] * z[1][0] + z[0][1] * z[1][1]) > 1e-9 && z[0].join() !== z[1].join()) || 'the arrows are equal or perpendicular.' : 'the two numbers are different.'), hint: 'Try a symmetric matrix: the upper right entry equals the lower left one.', why: 'Here is one reason: if $a^*=a$, then $a^2=a^*a$. It also holds for all $a$ with $a^*a=aa^*$, as we will see in section 2.' },
          { goal: 'Find a matrix with $\\|a^*a\\|\\ne\\|a\\|^2$.', setup: start, impossible: true, check: () => 'the two numbers are equal.', why: 'For $|v|=1$ we have $|av|^2=\\langle a^*av,v\\rangle\\le\\|a^*a\\|$, so $\\|a\\|^2\\le\\|a^*a\\|$. And $\\|a^*a\\|\\le\\|a^*\\|\\,\\|a\\|=\\|a\\|^2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Powers find the spectrum.
  radius: {
    height: 300, last: 250,
    desc: 'Points for the numbers: norm of the n-th power, to the power 1/n. A dashed line shows the spectral radius.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = slider(fig, 'oa-r', 4, () => change()), C = slider(fig, 'oa-c', 3, () => change()); const change = () => { goals.update(); draw(); }, r = () => R.v / 4, a = () => /** @type {Mat} */ ([r(), C.v, 0, r() / 2]), Y = (/** @type {number} */ v) => -98 + 34 * v;
      function draw() {
        R.show(dec(r(), 2)); C.show(String(C.v)); fig.clear(); frame(P, 142, 126); P.path([[-116, Y(6.3)], [-116, Y(0)], [134, Y(0)]], { stroke: paint('ink') }); for (const v of [2, 4, 6]) { P.path([[-120, Y(v)], [-112, Y(v)]], { stroke: paint('ink') }); P.text([-122, Y(v)], String(v), SMALL, -7, 4); } P.path([[-116, Y(r())], [134, Y(r())]], { stroke: paint('pink'), 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }); for (const n of range(1, 12)) { P.dot([-116 + 20 * n, Y(rootNorm(a(), n))], 5, paint('blue')); P.text([-116 + 20 * n, Y(0)], String(n), { ...SMALL, 'font-size': 11 }, 0, 15); }
        const l = lines(fig, 312); l(48, `a = (${dec(r(), 2)}  ${C.v} ; 0  ${dec(r() / 2, 3)})`, BOLD); l(84, `spectrum: ${dec(r(), 2)} and ${dec(r() / 2, 3)}`, bold('pink')); l(120, `‖a‖ = ${dec(norm(a()))}`, bold('blue')); l(144, `n = 12: ${dec(rootNorm(a(), 12))}`, bold('blue')); l(180, 'height of a point:'); l(204, '‖aⁿ‖ to the power 1/n');
      }
      const start = () => { R.v = 4; C.v = 3; };
      const goals = fig.goals({
        state: () => [R.v, C.v],
        targets: [
          { goal: 'Find a matrix whose norm is more than eight times its spectral radius.', setup: start, check: () => (norm(a()) > 8 * r() || 'the quotient of the two numbers is smaller.'), hint: 'Make $c$ large and $r$ small.', why: 'The norm sees the large entry $c$ at once. But in high powers it does not matter, and the points move towards the pink line.' },
          { goal: 'Find a matrix for which the norm equals the spectral radius.', setup: start, check: () => (Math.abs(norm(a()) - r()) < 1e-9 || 'the first point is above the line.'), why: 'For $c=0$ the matrix is diagonal, so $a^*a=aa^*$. For such elements the norm is always the spectral radius.' },
          { goal: 'Find a matrix with a point below the dashed line.', setup: start, impossible: true, check: () => (range(1, 12).some((n) => rootNorm(a(), n) < r() - 1e-9) ? 'done' : 'all points are on or above the line.'), why: 'If $\\lambda$ is in the spectrum of $a$, then $\\lambda^n$ is in the spectrum of $a^n$, and so $|\\lambda|^n\\le\\|a^n\\|$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Put an operator into a function.
  calculus: {
    height: 300, last: 250,
    desc: 'The graph of a function f over a line. Two points of the spectrum are marked, with their values.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'oa-s', 1, () => change()), T = slider(fig, 'oa-t', 6, () => change()), FN = /** @type {Record<string, [string, (x: number) => number]>} */ ({ q: ['t²', (x) => x * x], m: ['|t|', Math.abs], w: ['√t', Math.sqrt] }); let k = 'm'; const change = () => { goals.update(); draw(); }, show = fig.choice('oa-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), sp = () => /** @type {Pt} */ ([(S.v - 4) / 2, (T.v - 4) / 2]), f = (/** @type {number} */ x) => FN[k][1](x), okay = () => sp().every((x) => k !== 'w' || x >= 0), same = () => okay() && sp().every((x) => Math.abs(f(x) - x) < 1e-9), at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([54 * x, -86 + 46 * y]);
      function draw() {
        show(); const s = sp(); S.show(neg(s[0])); T.show(neg(s[1])); fig.clear(); frame(P, 142, 126); P.path([at(-2.5, 0), at(2.5, 0)], { stroke: paint('ink') }); P.path([at(0, -0.6), at(0, 4.5)], { stroke: paint('ink') }); for (const x of [-2, -1, 1, 2]) P.text(at(x, 0), neg(x), { ...SMALL, 'font-size': 12 }, 0, 32); P.path(range(k === 'w' ? 0 : -42, 42).map((i) => at((i / 42) * 2.1, f((i / 42) * 2.1))), { stroke: paint('yellow'), 'stroke-width': 2.4, fill: 'none' }); s.forEach((x, i) => { if (k !== 'w' || x >= 0) { P.path([at(x, 0), at(x, f(x))], { stroke: paint('green'), 'stroke-dasharray': '4 3' }); P.dot(at(x, f(x)), 5, paint('green')); } P.path([at(x - 0.1, -0.12 - 0.17 * i), at(x + 0.1, -0.12 - 0.17 * i)], { stroke: paint('blue'), 'stroke-width': 4 }); P.dot(at(x, 0), 5, paint('blue')); });
        const l = lines(fig, 312); l(48, `spectrum of a: ${s[0] === s[1] ? neg(s[0]) : `${neg(Math.min(...s))}, ${neg(Math.max(...s))}`}`, bold('blue')); l(84, `f(t) = ${FN[k][0]}`, bold('yellow')); if (okay()) { const v = s.map(f); l(120, `spectrum of f(a): ${Math.abs(v[0] - v[1]) < 1e-9 ? dec(v[0]) : `${dec(Math.min(...v))}, ${dec(Math.max(...v))}`}`, bold('green')); l(156, same() ? 'f(a) = a' : 'f(a) is not a', BOLD); } else { l(120, 'f(a) is not defined:', bold('pink')); l(144, '√t needs a spectrum ≥ 0', bold('pink')); }
      }
      const start = () => { S.v = 1; T.v = 6; k = 'm'; };
      const goals = fig.goals({
        state: () => [S.v, T.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Find an $a$ with two different points in the spectrum for which $a^2=a$.', setup: start, check: () => (k !== 'q' ? 'take $f(t)=t^2$.' : sp()[0] === sp()[1] ? 'the spectrum has just one point.' : same() || '$f(a)$ is not $a$.'), hint: 'Which numbers satisfy $t^2=t$?', why: 'The spectrum is $\\{0,1\\}$. An element with $a^*=a$ and $a^2=a$ is called a projection. The equation $f(a)=a$ only has to hold on the spectrum.' },
          { goal: 'Find an $a$ for which $\\sqrt a$ exists and $\\sqrt a=a$ is false.', setup: start, check: () => (k !== 'w' ? 'take $f(t)=\\sqrt t$.' : !okay() ? '$\\sqrt a$ does not exist.' : !same() || '$\\sqrt a=a$ is true here.'), hint: 'The spectrum must not contain negative numbers.', why: 'We need only that $f$ is continuous on the spectrum. What $f$ does at other places does not matter.' },
          { goal: 'Find an $a$ for which $|a|$ has a negative number in its spectrum.', setup: start, impossible: true, check: () => 'the spectrum of $f(a)$ has no negative number.', why: 'The spectrum of $f(a)$ consists of the values $f(\\lambda)$ for $\\lambda$ in the spectrum of $a$. And $|\\lambda|$ is never negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Arrows turn around.
  maps: {
    height: 300, last: 250,
    desc: 'Three points of X on the left and the points of Y on the right. An arrow goes from each point of X to a point of Y. Bars show a function on Y and the function that it gives on X.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), VAL = [3, 1, 4, 2]; let n = 2, m = [0, 0, 0]; const change = () => { goals.update(); draw(); }, show = fig.choice('oa-y', () => String(n), (/** @type {string} */ v) => { n = +v; m = m.map((i) => i % n); change(); }), onto = () => new Set(m).size === n, inj = () => new Set(m).size === 3, X = (/** @type {number} */ i) => /** @type {Pt} */ ([-70, 66 - 58 * i]), Y = (/** @type {number} */ j) => /** @type {Pt} */ ([56, n === 2 ? 38 - 60 * j : 84 - 48 * j]);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.text([-70, 108], 'X', NUM, 0, 5); P.text([56, 112], 'Y', NUM, 0, 5); m.forEach((j, i) => go(P, X(i), Y(j), 14, 'ink', 1.8)); for (const j of range(0, n - 1)) { const used = m.includes(j); knob(P, Y(j), 'abcd'[j], used, 'yellow'); P.path(corners(74, Y(j)[1] - 7, 14 * VAL[j], 14), { close: 1, fill: wash('yellow', 40), stroke: paint('yellow') }); } m.forEach((j, i) => { knob(P, X(i), String(i + 1), true, 'blue'); P.path(corners(-88 - 11 * VAL[j], X(i)[1] - 7, 11 * VAL[j], 14), { close: 1, fill: wash('blue', 40), stroke: paint('blue') }); P.tap(`x${i}`, `the point ${i + 1}, it goes to ${'abcd'[j]}: take the next point`, false, corners(X(i)[0] - 18, X(i)[1] - 18, 36, 36), () => { m = m.map((v, q) => (q === i ? (v + 1) % n : v)); change(); }); });
        const l = lines(fig, 312); l(48, `C(Y): ${n} numbers`, bold('yellow')); l(72, 'C(X): 3 numbers', bold('blue')); l(108, `h is ${onto() ? '' : 'not '}onto`); l(132, `so h* is ${onto() ? '' : 'not '}injective`, BOLD); l(168, `h is ${inj() ? '' : 'not '}injective`); l(192, `so h* is ${inj() ? '' : 'not '}onto`, BOLD);
      }
      const start = (/** @type {number} */ q) => () => { n = q; m = [0, 0, 0]; };
      const goals = fig.goals({
        state: () => [n, ...m],
        targets: [
          { goal: 'Let $Y$ have $2$ points. Make $h^*$ injective.', setup: start(2), check: () => (n !== 2 ? 'take the space with $2$ points.' : onto() || 'the values at one point of $Y$ are forgotten.'), hint: 'Each point of $Y$ must be hit.', why: 'If $f\\circ h=0$ and each point of $Y$ is hit, then $f=0$. So $C(Y)$ sits inside $C(X)$ as a subalgebra.' },
          { goal: 'Let $Y$ have $4$ points. Make $h^*$ map onto $C(X)$.', setup: start(4), check: () => (n !== 4 ? 'take the space with $4$ points.' : inj() || 'two points of $X$ always get the same value.'), hint: 'Different points must go to different points.', why: 'Now $X$ is a part of $Y$, and $h^*$ restricts functions to this part. Each function on $X$ is such a restriction.' },
          { goal: 'Let $Y$ have $4$ points. Make $h^*$ injective.', setup: start(4), impossible: true, check: () => (n !== 4 ? 'take the space with $4$ points.' : 'at least one point of $Y$ is not hit.'), why: 'Three arrows cannot reach four points. On the side of the algebras: $C(Y)$ has the dimension $4$ and $C(X)$ the dimension $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Project and project again.
  lines: {
    height: 300, last: 250,
    desc: 'Two lines through the center, one horizontal, and a vector v. It is projected to the lines in turn, again and again.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), W = slider(fig, 'oa-w', 3, () => change()); const change = () => { goals.update(); draw(); }, w = () => 15 * W.v, p = projection(0), q = () => projection(w()), pq = () => mul(p, q()), comm = () => { const a = pq(), b = mul(q(), p); return a.every((v, i) => Math.abs(v - b[i]) < 1e-9); }, idem = () => { const a = pq(), b = mul(a, a); return a.every((v, i) => Math.abs(v - b[i]) < 1e-9); }, ap = (/** @type {Mat} */ m, /** @type {Pt} */ v) => /** @type {Pt} */ ([m[0] * v[0] + m[1] * v[1], m[2] * v[0] + m[3] * v[1]]);
      function draw() {
        W.show(`${w()}°`); fig.clear(); frame(P, 142, 126); const c = Math.cos((w() * Math.PI) / 180), s = Math.sin((w() * Math.PI) / 180), t = Math.min(138 / Math.max(c, 1e-9), 122 / Math.max(s, 1e-9)); P.path([[-138, 0], [138, 0]], { stroke: paint('blue'), 'stroke-width': 2.4 }); P.path([[-t * c, -t * s], [t * c, t * s]], { stroke: paint('yellow'), 'stroke-width': 2.4 }); let v = /** @type {Pt} */ ([58, 104]); go(P, [0, 0], v, 0, 'ink', 2); for (const i of range(0, 7)) { const u = ap(i % 2 ? p : q(), v); if (Math.hypot(u[0] - v[0], u[1] - v[1]) > 1) P.path([v, u], { stroke: paint('green'), 'stroke-width': 1.8 }); v = u; P.dot(v, i === 1 ? 5 : 3, paint('green')); } P.text([58, 104], 'v', NUM, 12, 2);
        const l = lines(fig, 312); l(48, 'p: onto the blue line', bold('blue')); l(72, 'q: onto the yellow line', bold('yellow')); l(108, `‖pq‖ = ${dec(norm(pq()))}`, bold('green')); l(132, comm() ? 'pq = qp' : 'pq is not qp', BOLD); l(156, `pq is ${idem() ? 'a' : 'not a'} projection`, BOLD); l(192, w() ? 'the lines meet only in 0:' : 'the lines are equal:'); l(216, w() ? '(pq)ⁿ tends to 0' : '(pq)ⁿ = p');
      }
      const start = () => { W.v = 3; };
      const goals = fig.goals({
        state: () => [W.v],
        targets: [
          { goal: 'Find two different lines with $pq=qp$.', setup: start, check: () => (w() === 0 ? 'the lines are equal.' : comm() || '$pq$ and $qp$ are different.'), why: 'For perpendicular lines $pq=qp=0$. In general $pq$ is a projection exactly if $p$ and $q$ commute, and then it is the projection onto the common part.' },
          { goal: 'Find two different lines with $\\|pq\\|\\gt0.9$.', setup: start, check: () => (w() === 0 ? 'the lines are equal.' : norm(pq()) > 0.9 || `it is $${dec(norm(pq()))}$.`), why: 'The common part of the two lines is still just $0$. The product $pq$ is far from the projection onto it. But the powers $(pq)^n$ tend to it, only slowly.' },
          { goal: 'Find lines for which $pq\\ne qp$ and $pq$ is a projection.', setup: start, impossible: true, check: () => (comm() ? '$p$ and $q$ commute.' : '$pq$ is not a projection.'), why: 'A projection satisfies $a^*=a$. And $(pq)^*=q^*p^*=qp$. So if $pq$ is a projection, then $pq=qp$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Take the commutant twice.
  commute: {
    height: 300, last: 250,
    desc: 'On the left the matrices that commute with d, on the right the matrices that commute with all of these. Filled cells may have any value; cells with the same letter have the same value.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), HUE = ['blue', 'yellow', 'green', 'pink']; let d = [1, 1, 2, 3]; const change = () => { goals.update(); draw(); }, K = () => new Set(d).size, dim = () => commutant(d).flat().filter(Boolean).length;
      function draw() {
        fig.clear(); frame(P, 142, 126); const c = commutant(d), S = 26, box = (/** @type {number} */ x0, /** @type {string} */ t, /** @type {(i: number, j: number) => string} */ g) => { P.text([x0 + 2 * S, 42], t, { ...NUM, 'font-size': 17 }, 0, 5); for (const i of range(0, 3)) for (const j of range(0, 3)) { const s = g(i, j); P.path(corners(x0 + S * j, 0 - S * i, S, S), { close: 1, fill: s ? wash(HUE[d[i] - 1], 38) : 'var(--inset)', stroke: paint('line') }); P.text([x0 + S * (j + 0.5), S / 2 - S * i], s || '0', { ...NUM, ...mid(s ? 'ink' : 'mute') }, 0, 5); } }; d.forEach((v, i) => { const x = -66 + 44 * i; P.path(corners(x - 18, 72, 36, 36), { close: 1, fill: wash(HUE[v - 1], 40), stroke: paint(HUE[v - 1]), 'stroke-width': 1.8 }); P.text([x, 90], String(v), { ...NUM, 'pointer-events': 'none' }, 0, 6); P.tap(`d${i}`, `the entry ${i + 1} of d is ${v}: change it`, false, corners(x - 18, 72, 36, 36), () => { d = d.map((q, k) => (k === i ? (q % 4) + 1 : q)); change(); }); });
        box(-122, "S′", (i, j) => (c[i][j] ? '✱' : '')); box(18, 'S″', (i, j) => (i === j ? 'abcd'[d[i] - 1] : '')); P.text([0, -112], 'cells with ✱ are free', { ...SMALL, 'font-size': 13 }, 0, 5);
        const l = lines(fig, 312); l(48, `S = {d}, d = diag(${d.join(', ')})`, BOLD); l(84, `dimension of S′: ${dim()}`, bold('blue')); l(108, `dimension of S″: ${K()}`, bold('yellow')); l(144, 'S″: all polynomials in d'); l(168, 'S‴ = S′');
      }
      const start = () => { d = [1, 1, 2, 3]; };
      const goals = fig.goals({
        state: () => d,
        targets: [
          { goal: 'Make the commutant $S^\\prime$ have the dimension $8$.', setup: start, check: () => (dim() === 8 || `it is $${dim()}$.`), hint: 'Use two values, each of them twice.', why: 'Now $S^\\prime$ consists of two blocks of size $2$, and $4+4=8$. The second commutant has the dimension $2$: one number for each block.' },
          { goal: 'Make $S^{\\prime\\prime}$ contain only the multiples of $1$.', setup: start, check: () => (K() === 1 || `its dimension is $${K()}$.`), why: 'If $d$ is a multiple of $1$, everything commutes with it. And only the multiples of $1$ commute with all matrices.' },
          { goal: 'Make the dimension of $S^\\prime$ smaller than $4$.', setup: start, impossible: true, check: () => `it is $${dim()}$.`, why: 'All diagonal matrices commute with $d$, and they alone have the dimension $4$. If the four entries are different, there is nothing else.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Dimensions between 0 and 1.
  halving: {
    height: 300, last: 250,
    desc: 'A bar that is cut into equal cells. Some of them are filled, and their share is the trace of a projection.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'oa-n', 1, () => change()), K = slider(fig, 'oa-k', 16, () => change()); const change = () => { goals.update(); draw(); }, size = () => 2 ** N.v, k = () => Math.round((K.v / 32) * size()), t = () => k() / size();
      function draw() {
        N.show(String(N.v)); K.show(`${k()} of ${size()}`); fig.clear(); frame(P, 142, 126); for (const n of range(0, 5)) { const s = 2 ** n, on = n === N.v; for (const i of range(0, s - 1)) P.path(corners(-120 + (240 / s) * i, 72 - 30 * n, 240 / s, 20), { close: 1, fill: on && i < k() ? wash('yellow', 55) : 'var(--inset)', stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 1.4 : 1 }); } P.path([[-40, 98], [-40, -84]], { stroke: paint('pink'), 'stroke-dasharray': '5 4', 'stroke-width': 1.8 }); P.text([-40, 98], '1/3', { ...NUM, ...mid('pink') }, 0, -5); P.path([[-120, -100], [120, -100]], { stroke: paint('ink') }); P.dot([-120 + 240 * t(), -100], 6, paint('yellow')); P.text([-120, -100], '0', SMALL, 0, 18); P.text([120, -100], '1', SMALL, 0, 18);
        const l = lines(fig, 312); l(48, `matrices of size ${size()}`, BOLD); l(84, `rank of p: ${k()}`); l(108, `τ(p) = ${k()}/${size()} = ${dec(t(), 5)}`, bold('yellow')); l(144, `distance to 1/3: ${dec(Math.abs(t() - 1 / 3), 5)}`, bold('pink'));
      }
      const start = () => { N.v = 1; K.v = 16; };
      const goals = fig.goals({
        state: () => [N.v, K.v],
        targets: [
          { goal: 'Find a projection with $\\tau(p)=\\frac38$ in the smallest possible matrices.', setup: start, check: () => (Math.abs(t() - 3 / 8) > 1e-9 ? 'this is not $\\frac38$.' : N.v === 3 || 'smaller matrices are enough.'), hint: '$8=2^3$.', why: 'In matrices of size $8$ it has the rank $3$. In matrices of size $16$ the same projection has the rank $6$, but the trace does not change.' },
          { goal: 'Find a projection whose trace differs from $\\frac13$ by less than $0.02$.', setup: start, check: () => (Math.abs(t() - 1 / 3) < 0.02 || `the distance is $${dec(Math.abs(t() - 1 / 3), 5)}$.`), hint: 'Take $n=5$.', why: 'With each step the distance can be halved. In the limit algebra of this section there is a projection with the trace $\\frac13$ exactly.' },
          { goal: 'Find a projection with $\\tau(p)=\\frac13$.', setup: start, impossible: true, check: () => 'it is not $\\frac13$.', why: 'In matrices of size $2^n$ the trace of a projection is $\\frac k{2^n}$. This is never $\\frac13$, because $3$ does not divide $2^n$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A part as large as the whole.
  hotel: {
    height: 300, last: 250,
    desc: 'Two rows of numbers 0 to 11. Arrows from the upper to the lower row show the operator v.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'oa-d', 1, () => change()), S = slider(fig, 'oa-e', 1, () => change()); const change = () => { goals.update(); draw(); }, X = (/** @type {number} */ i) => -121 + 22 * i, hit = (/** @type {number} */ j) => j >= S.v && (j - S.v) % D.v === 0, miss = () => (D.v > 1 ? Infinity : S.v);
      function draw() {
        D.show(String(D.v)); S.show(String(S.v)); fig.clear(); frame(P, 142, 126); P.text([0, 98], 'range of p = 1', { ...NUM, ...mid('blue') }, 0, 5); P.text([0, -98], 'range of q', { ...NUM, ...mid('yellow') }, 0, 5); for (const i of range(0, 11)) { const j = D.v * i + S.v; if (j <= 11) go(P, [X(i), 58], [X(j), -58], 9, 'ink', 1.5); } for (const i of range(0, 11)) { P.dot([X(i), 58], 7, paint('blue')); P.text([X(i), 58], String(i), { ...SMALL, 'font-size': 12 }, 0, -13); P.dot([X(i), -58], 7, paint(hit(i) ? 'yellow' : 'inset'), { stroke: paint(hit(i) ? 'yellow' : 'mute'), 'stroke-width': 1.6 }); P.text([X(i), -58], String(i), { ...SMALL, 'font-size': 12 }, 0, 21); }
        const l = lines(fig, 312), m = miss(); l(48, `v: eₙ goes to e with the index`, START); l(72, `${D.v > 1 ? `${D.v}n` : 'n'}${S.v ? ` + ${S.v}` : ''}`, BOLD); l(108, 'v*v = 1'); l(132, m ? 'vv* = q, not 1' : 'vv* = 1', bold('yellow')); l(168, `q leaves out ${m === Infinity ? 'infinitely many' : m} number${m === 1 ? '' : 's'}`); l(204, 'p and q are equivalent', bold('green'));
      }
      const start = () => { D.v = 1; S.v = 1; };
      const goals = fig.goals({
        state: () => [D.v, S.v],
        targets: [
          { goal: 'Find a $v$ for which $q$ leaves out exactly three numbers.', setup: start, check: () => (miss() === 3 || `it leaves out ${miss() === Infinity ? 'infinitely many' : `$${miss()}$`}.`), hint: 'Shift by three.', why: 'The whole space is equivalent to a part of it with codimension $3$. This cannot happen in a space of finite dimension.' },
          { goal: 'Find a $v$ for which both $q$ and $1-q$ have an infinite range.', setup: start, check: () => (miss() === Infinity || '$1-q$ has a finite range.'), why: 'Then $1\\sim q$ and $1\\sim1-q$. So the space is as large as each of its two halves. For the dimension this means $\\infty=\\infty+\\infty$.' },
          { goal: 'Find a $v$ of this kind with $v^*v\\ne1$.', setup: start, impossible: true, check: () => 'here $v^*v=1$.', why: 'Different basis vectors go to different basis vectors. So $v$ keeps all lengths, and $\\langle v^*vx,x\\rangle=|vx|^2=|x|^2$ for all $x$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which matrices are positive?
  cone: {
    height: 300, last: 250,
    desc: 'A disc in the plane of x and y. Points in it give positive matrices.',
    draw(fig) {
      const U = 34, P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'oa-h', 2, () => change()); let z = /** @type {Pt} */ ([1, 1.5]); const change = () => { goals.update(); draw(); }, r = () => Math.hypot(...z), t = () => T.v, eig = () => /** @type {Pt} */ ([t() - r(), t() + r()]), keep = (/** @type {Pt} */ p) => /** @type {Pt} */ (p.map((v) => Math.max(-3, Math.min(3, Math.round(v * 2) / 2)))), pos = () => eig()[0] > -1e-9, at = (/** @type {Pt} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]);
      function draw() {
        T.show(String(t())); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); if (t()) ring(P, [0, 0], U * t(), { fill: wash('green', 22), stroke: paint('green'), 'stroke-width': 2 }); P.path([[0, 0], at(z)], { stroke: paint('yellow'), 'stroke-width': 1.8 }); P.text([132, 0], 'x', NUM, 0, -8); P.text([0, 114], 'y', NUM, 12, 5);
        P.drag('z', 'the point (x, y)', at(z), { step: U / 2, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at(keep([z[0] + d[0] / 2, z[1] + d[1] / 2])), say: () => `x = ${z[0]}, y = ${z[1]}` }, (/** @type {Pt} */ w) => { const v = keep([w[0] / U, w[1] / U]); if (v[0] === z[0] && v[1] === z[1]) return; z = v; change(); });
        const l = lines(fig, 312), [x, y] = z; l(48, `a = (${neg(t() + x)}  ${neg(y)} ; ${neg(y)}  ${neg(t() - x)})`, BOLD); l(84, `spectrum: ${dec(eig()[0])}, ${dec(eig()[1])}`, bold('yellow')); l(120, pos() ? 'a is positive' : 'a is not positive', bold(pos() ? 'green' : 'pink')); l(156, 'green disc: all positive'); l(180, `matrices with t = ${t()}`);
      }
      const start = () => { T.v = 2; z = [1, 1.5]; };
      const goals = fig.goals({
        state: () => [T.v, ...z],
        targets: [
          { goal: 'Find a matrix with two positive numbers on the diagonal that is not positive.', setup: start, check: () => (t() + z[0] <= 0 || t() - z[0] <= 0 ? 'a number on the diagonal is not positive.' : !pos() || 'this matrix is positive.'), hint: 'Make $y$ large.', why: 'The other entries matter too. The matrix is positive if both $t\\pm x\\ge0$ and $t^2-x^2-y^2\\ge0$, where the last number is the determinant.' },
          { goal: 'Find a positive matrix $\\ne0$ with $0$ in its spectrum and $y\\ne0$.', setup: start, check: () => (!pos() ? 'this matrix is not positive.' : z[1] === 0 ? '$y$ is $0$.' : Math.abs(eig()[0]) < 1e-9 || '$0$ is not in the spectrum.'), hint: 'The point must lie on the circle.', why: 'On the circle one of the two numbers in the spectrum is $0$. These matrices are multiples of projections onto a line.' },
          { goal: 'Find a positive matrix with a negative number on the diagonal.', setup: start, impossible: true, check: () => (!pos() ? 'this matrix is not positive.' : 'no number on the diagonal is negative.'), why: 'The first number on the diagonal is $\\langle ae_1,e_1\\rangle$. If $a=b^*b$, this is $|be_1|^2\\ge0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points of a noncommutative space.
  states: {
    height: 300, last: 250,
    desc: 'A disc of states. The coordinates of the point are the expected values of two observables a and b.',
    draw(fig) {
      const U = 100, P = fig.plane(152, 140, 1, 142, 126, true); let z = /** @type {Pt} */ ([0.6, 0.3]); const change = () => { goals.update(); draw(); }, r = () => Math.hypot(...z), set = (/** @type {Pt} */ p) => { if (Math.hypot(...p) <= 0.93) return /** @type {Pt} */ (p.map((v) => Math.round(v * 20) / 20 || 0)); const w = (Math.round((Math.atan2(p[1], p[0]) * 36) / Math.PI) * Math.PI) / 36; return /** @type {Pt} */ ([Math.cos(w), Math.sin(w)].map((v) => (Math.abs(v) < 1e-9 ? 0 : v))); }, pure = () => r() > 1 - 1e-9, at = (/** @type {Pt} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]);
      function draw() {
        fig.clear(); frame(P, 142, 126); ring(P, [0, 0], U, { fill: wash('blue', 16), stroke: paint('blue'), 'stroke-width': 2.4 }); axes(P, 142, 126); P.path([at(z), [U * z[0], 0]], { stroke: paint('green'), 'stroke-dasharray': '4 3', 'stroke-width': 1.8 }); P.path([at(z), [0, U * z[1]]], { stroke: paint('pink'), 'stroke-dasharray': '4 3', 'stroke-width': 1.8 }); P.text([128, 0], 'φ(a)', { ...NUM, 'font-size': 13 }, -2, -8); P.text([0, 112], 'φ(b)', { ...NUM, 'font-size': 13 }, 20, 3);
        P.drag('z', 'the state', at(z), { step: 5, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at(set([z[0] + d[0] * (pure() ? 0.1 : 0.05), z[1] + d[1] * (pure() ? 0.1 : 0.05)])), say: () => `φ(a) = ${dec(z[0], 2)}, φ(b) = ${dec(z[1], 2)}` }, (/** @type {Pt} */ w) => { const v = set([w[0] / U, w[1] / U]); if (Math.abs(v[0] - z[0]) + Math.abs(v[1] - z[1]) < 1e-9) return; z = v; change(); });
        const l = lines(fig, 312); l(48, 'a = (1  0 ; 0  −1)', bold('green')); l(72, `φ(a) = ${dec(z[0], 2)}`, bold('green')); l(108, 'b = (0  1 ; 1  0)', bold('pink')); l(132, `φ(b) = ${dec(z[1], 2)}`, bold('pink')); l(168, pure() ? 'φ is pure' : 'φ is a mixture', bold(pure() ? 'yellow' : 'mute')); l(204, `spread of a: ${dec(1 - z[0] ** 2, 2)}`); l(228, `spread of b: ${dec(1 - z[1] ** 2, 2)}`);
      }
      const start = () => { z = [0.6, 0.3]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a pure state in which $a$ has no spread.', setup: start, check: () => (!pure() ? 'the state is not pure.' : Math.abs(z[1]) < 1e-9 || `the spread of $a$ is $${dec(1 - z[0] ** 2, 2)}$.`), hint: 'Go to the end of the horizontal axis.', why: 'Then $\\varphi(a)=\\pm1$ is a number in the spectrum of $a$. But the spread of $b$ is as large as possible.' },
          { goal: 'Find a state with $\\varphi(a)=\\varphi(b)=0$.', setup: start, check: () => (r() < 1e-9 || 'one of the numbers is not $0$.'), why: 'This is the center, $\\varphi=\\frac12\\operatorname{tr}$. It is a mixture in many ways: each diameter of the disc shows it as the middle of two pure states.' },
          { goal: 'Find a pure state in which neither $a$ nor $b$ has a spread.', setup: start, impossible: true, check: () => (!pure() ? 'the state is not pure.' : 'one of the spreads is larger than $0$.'), why: 'The two spreads are $1-\\varphi(a)^2$ and $1-\\varphi(b)^2$. On the circle their sum is $2-1=1$. In a commutative algebra this would be possible: there a pure state is a point, and each function has a value there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large is the space of a state?
  gns: {
    height: 300, last: 250,
    desc: 'Four points with bars for their weights. Points with the weight 0 are grey.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let w = [1, 1, 1, 0], no = false; const change = () => { goals.update(); draw(); no = false; }, sum = () => w.reduce((a, b) => a + b, 0), dim = () => w.filter((v) => v).length;
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path([[-124, -60], [124, -60]], { stroke: paint('ink') }); w.forEach((v, i) => { const x = -84 + 56 * i; if (v) P.path(corners(x - 18, -60, 36, 34 * v), { close: 1, fill: wash('yellow', 45), stroke: paint('yellow'), 'stroke-width': 1.8 }); P.text([x, -60 + 34 * v], v ? `${v}/${sum()}` : '0', { ...NUM, ...mid(v ? 'ink' : 'mute') }, 0, -9); knob(P, [x, -86], String(i + 1), v > 0, 'blue'); P.tap(`w${i}`, `the point ${i + 1} with the weight ${v} of ${sum()}: change it`, v > 0, corners(x - 20, -106, 40, 150), () => { const q = w.map((u, j) => (j === i ? (u + 1) % 4 : u)); if (!q.some((u) => u)) no = true; else w = q; change(); }); }); P.text([0, 98], 'weights of the points', { ...NUM, ...mid('mute') }, 0, 5);
        const l = lines(fig, 312); l(48, 'A = C({1, 2, 3, 4})', BOLD); l(84, `φ(f) = ${w.map((v, i) => (v ? `${v === sum() ? '' : `${v}/${sum()} `}f(${i + 1})` : '')).filter(Boolean).slice(0, 2).join(' + ')}${dim() > 2 ? ' + …' : ''}`); l(120, `f counts as 0: ${dim() === 4 ? 'only f = 0' : `f = 0 at ${w.map((v, i) => (v ? i + 1 : 0)).filter(Boolean).join(', ')}`}`); l(156, `dimension of the space: ${dim()}`, bold('yellow')); if (no) l(192, 'one weight must stay', bold('pink'));
      }
      const start = () => { w = [1, 1, 1, 0]; no = false; };
      const goals = fig.goals({
        state: () => [...w, no ? 1 : 0],
        targets: [
          { goal: 'Find a state for which the space has the dimension $1$.', setup: start, check: () => (dim() === 1 || `the dimension is $${dim()}$.`), hint: 'Only one point may have a weight.', why: 'This is a pure state, $f\\mapsto f(x)$. The algebra acts on a line by the numbers $f(x)$. So there is no smaller part on which it acts.' },
          { goal: 'Find a state for which no function $f\\ne0$ acts as $0$, with weights that are not all equal.', setup: start, check: () => (dim() < 4 ? 'a function can live at the points with the weight $0$.' : new Set(w).size > 1 || 'the weights are equal.'), hint: 'All points need a weight.', why: 'The state is faithful: $\\varphi(f^*f)=0$ only for $f=0$. Then $A$ sits inside the operators on the space. The weights change only the inner product.' },
          { goal: 'Find a state for which the space is $0$.', setup: start, impossible: true, check: () => `the dimension is $${dim()}$.`, why: 'We have $\\varphi(1)=1$, so the vector of $1$ has the length $1$. It is not $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large is the border?
  folner: {
    height: 300, last: 250,
    desc: 'Elements of a group that need at most n steps, as points. Pink points are reached with one more step.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'oa-m', 2, () => change()); let G = 'S'; const change = () => { goals.update(); draw(); }, show = fig.choice('oa-g', () => G, (/** @type {string} */ v) => { G = v; change(); }), rate = () => { const [a, b] = ball(G, N.v); return b / a; };
      function draw() {
        show(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const n = N.v, dot = (/** @type {Pt} */ z, /** @type {number} */ r, /** @type {boolean} */ out) => P.dot(z, r, paint(out ? 'pink' : 'blue')); if (G === 'Z') for (const i of range(-n - 1, n + 1)) dot([9.6 * i, 0], 4, Math.abs(i) > n); else if (G === 'S') { for (const i of range(-n - 1, n + 1)) for (const j of range(-n - 1, n + 1)) if (Math.abs(i) + Math.abs(j) <= n + 1) dot([8.6 * i, 8.6 * j], 3, Math.abs(i) + Math.abs(j) > n); } else { const D = Math.min(n + 1, 5), walk = (/** @type {Pt} */ z, /** @type {number} */ from, /** @type {number} */ k, /** @type {number} */ len) => { if (k === D) return; for (const [i, d] of /** @type {Pt[]} */ ([[1, 0], [0, 1], [-1, 0], [0, -1]]).entries()) if (i !== from) { const q = /** @type {Pt} */ ([z[0] + len * d[0], z[1] + len * d[1]]); P.path([z, q], { stroke: paint('mute'), 'stroke-width': 1.2 }); walk(q, (i + 2) % 4, k + 1, len * 0.48); dot(q, [6, 5, 3.6, 2.4, 1.6][k], k + 1 > n); } }; walk([0, 0], -1, 0, 60); dot([0, 0], 6, false); }
        const l = lines(fig, 312), [a, b] = ball(G, n); l(48, `at most ${n} step${n === 1 ? '' : 's'}: ${a}`, bold('blue')); l(72, `one more step: ${b}`, bold('pink')); l(108, `quotient: ${dec(b / a, G === 'F' ? 5 : 3)}`, BOLD); if (G === 'F' && n > 4) { l(144, 'the picture shows only'); l(168, 'words up to the length 5'); }
      }
      const start = (/** @type {string} */ g, /** @type {number} */ n) => () => { G = g; N.v = n; };
      const goals = fig.goals({
        state: () => [G.charCodeAt(0), N.v],
        targets: [
          { goal: 'Take $\\mathbb Z$. Make the quotient smaller than $0.1$.', setup: start("Z", 2), check: () => (G !== 'Z' ? 'take $\\mathbb Z$.' : rate() < 0.1 || `it is $${dec(rate())}$.`), hint: 'Take more steps.', why: 'The border always has two elements, and the set grows. So the quotient tends to $0$. The group $\\mathbb Z$ is amenable.' },
          { goal: 'Take $\\mathbb Z^2$. Make the quotient smaller than $0.25$.', setup: start("S", 2), check: () => (G !== 'S' ? 'take $\\mathbb Z^2$.' : rate() < 0.25 || `it is $${dec(rate())}$.`), why: 'The border grows like $4n$ and the set like $2n^2$. So the quotient tends to $0$ here too, only more slowly.' },
          { goal: 'Take the free group. Make the quotient smaller than $2$.', setup: start("F", 2), impossible: true, check: () => (G !== 'F' ? 'take $F_2$.' : `it is $${dec(rate(), 5)}$.`), why: 'With each step the number of new elements is multiplied by $3$. So the last layer is always larger than everything inside it. In general balls alone do not decide the question. But for this group no other finite sets have small borders either, so it is not amenable.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
