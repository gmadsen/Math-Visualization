// ABOUTME: The figures of the page on cocartesian fibrations: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/family-planes.mjs for the live figures.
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
/** The points over the start of an arrow that the function f sends to y. f is a list of values 1, 2, 3. @param {number[]} f @param {number} y */
export const back = (f, y) => range(1, 3).filter((x) => f[x - 1] === y);
/** Is there an arrow from x to y over the base arrow? @param {string} k @param {number} x @param {number} y */
export const allowed = (k, x, y) => (k === 'double' ? y >= 2 * x : k === 'root' ? y * y >= x : y > x);
/** The smallest y with an arrow from x. @param {string} k @param {number} x */
export const least = (k, x) => (k === 'double' ? 2 * x : k === 'root' ? Math.ceil(Math.sqrt(x)) : x + 1);
/** Is there an arrow from x to the pair y? @param {string} k @param {number} x @param {number[]} y */
export const over = (k, x, y) => (k === 'or' ? y[0] >= x || y[1] >= x : k === 'sum' ? y[0] + y[1] >= x : y[0] >= x && y[1] >= 1);
/** The smallest pairs with an arrow from x, in the order by both coordinates. @param {string} k @param {number} x */
export const smallest = (k, x) => range(0, 4).flatMap((a) => range(0, 4).map((b) => [a, b])).filter((y) => over(k, x, y) && !(y[0] && over(k, x, [y[0] - 1, y[1]])) && !(y[1] && over(k, x, [y[0], y[1] - 1])));
export const F = [1, 1, 2, 3, 3], G = [1, 2, 2, 3];
/** The image of a set of numbers under a list of values. @param {number[]} f @param {number[]} A */
export const push = (f, A) => [...new Set(A.map((x) => f[x - 1]))].sort();
export const pull = (/** @type {number[]} */ f, /** @type {number[]} */ B) => f.map((_, i) => i + 1).filter((x) => B.includes(f[x - 1]));
/** Arrows from x = 0, 1, 2 to all y with f(x) ≤ y ≤ 3: their number, and whether they can be composed with the arrows of both chains. @param {number[]} f */
export const glue = (f) => ({ arrows: f.reduce((s, y) => s + 4 - y, 0), closed: f[0] <= f[1] && f[1] <= f[2] });
export const EDGES = /** @type {Record<string, number[]>} */ ({ a: [1, 2], b: [1, 2], c: [2, 3], d: [3, 3] });
/** Is this a map from the graph with one edge: the edge goes to e, its ends go to i and j? @param {string} e @param {number} i @param {number} j */
export const walk = (e, i, j) => EDGES[e][0] === i && EDGES[e][1] === j;
/** A group with six elements acts with m[0], …, m[3] orbits of the sizes 1, 2, 3, 6. @param {number[]} m */
export const action = (m) => { const s = [1, 2, 3, 6]; return { points: m.reduce((t, x, i) => t + x * s[i], 0), orbits: m.reduce((t, x) => t + x, 0), six: m.reduce((t, x, i) => t + x * s[i], 0) }; };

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
  // Can we also lift backwards?
  back: {
    height: 300, last: 250,
    desc: 'Two columns of points with an arrow from each point on the left.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'gf-f', 1, () => change()), B = slider(fig, 'gf-g', 1, () => change()), C = slider(fig, 'gf-h', 2, () => change()), Y = slider(fig, 'gf-y', 1, () => change()); const change = () => { goals.update(); draw(); }; const f = () => [A.v, B.v, C.v], n = () => back(f(), Y.v).length;
      function draw() {
        [A, B, C, Y].forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const arrow = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {string} */ c, /** @type {number} */ w, e = 11) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; go(P, /** @type {Pt} */ ([p[0] + e * t[0], p[1] + e * t[1]]), /** @type {Pt} */ ([q[0] - e * t[0], q[1] - e * t[1]]), 0, c, w); }; const L = (/** @type {number} */ x) => [-84, 110 - 52 * x + 30], R = (/** @type {number} */ y) => [84, 110 - 52 * y + 30]; for (const x of [1, 2, 3]) { const hit = f()[x - 1] === Y.v; arrow(L(x), R(f()[x - 1]), hit ? 'yellow' : 'blue', hit ? 3.4 : 2.2); } for (const x of [1, 2, 3]) { P.dot(L(x), 7, paint('blue')); P.dot(R(x), x === Y.v ? 9 : 7, paint(x === Y.v ? 'yellow' : 'blue')); P.text([L(x)[0] - 24, L(x)[1]], String(x), { ...START, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5); P.text([R(x)[0] + 24, R(x)[1]], String(x), { ...START, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5); } arrow([-84, -88], [84, -88], 'mute', 2); P.dot([-84, -88], 5, paint('mute')); P.dot([84, -88], 5, paint('mute')); P.text([-84, -108], 'a', { ...START, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5); P.text([84, -108], 'b', { ...START, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5); P.text([0, -106], 'e', { ...START, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5);
        const l = lines(fig, 312), one = new Set(f()).size === 3; l(48, `arrows that end at y: ${n()}`, bold('yellow')); l(82, one ? 'each end has exactly one' : 'not each end has exactly one', bold(one ? 'green' : 'pink'));
      }
      const start = () => { A.v = 1; B.v = 1; C.v = 2; Y.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v, Y.v],
        targets: [
          { goal: 'Let exactly one arrow end at each of the three points over $b$.', setup: start, check: () => (new Set(f()).size === 3 || 'some point has no arrow, or more than one.'), why: '$f$ is a bijection. Then we can lift $e$ backwards from each point in exactly one way.' },
          { goal: 'Let three arrows end at $y=3$.', setup: start, check: () => (Y.v !== 3 ? 'take $y=3$.' : n() === 3 || `${n() === 1 ? 'one arrow ends' : n() ? 'two arrows end' : 'no arrow ends'} there.`), why: 'All values of $f$ are $3$. The points $1$ and $2$ have no arrow at all then, but each point over $a$ still has one.' },
          { goal: 'Let two arrows over $e$ start at the same point over $a$.', setup: start, impossible: true, check: () => ('exactly one arrow starts at each point.'), why: 'The arrow from $x$ goes to $f(x)$, and a function has only one value. This is what makes the map a left fibration.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which lift is the best one?
  least: {
    height: 300, last: 250,
    desc: 'Two columns of numbers, with an arrow from the number x to y and z.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'double'; const X = slider(fig, 'gf-x', 2, () => change()), Y = slider(fig, 'gf-u', 3, () => change()), Z = slider(fig, 'gf-z', 9, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('gf-r', () => k, (/** @type {string} */ v) => { k = v; change(); }), lift = () => allowed(k, X.v, Y.v), other = () => allowed(k, X.v, Z.v), best = () => Y.v === least(k, X.v);
      function draw() {
        seen1(); X.show(String(X.v)); Y.show(String(Y.v)); Z.show(String(Z.v)); fig.clear(); frame(P, 142, 126); const arrow = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {string} */ c, /** @type {number} */ w, e = 11) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; go(P, /** @type {Pt} */ ([p[0] + e * t[0], p[1] + e * t[1]]), /** @type {Pt} */ ([q[0] - e * t[0], q[1] - e * t[1]]), 0, c, w); }; const at = (/** @type {number} */ s, /** @type {number} */ v) => [70 * s, -96 + 22 * v]; for (const v of range(0, 9)) { if (v < 5) P.dot(at(-1, v), 4, paint('mute')); P.dot(at(1, v), 4, paint(allowed(k, X.v, v) ? 'blue' : 'mute')); } if (other()) arrow(at(-1, X.v), at(1, Z.v), 'blue', 2.4, 9); if (lift()) arrow(at(-1, X.v), at(1, Y.v), 'yellow', 3.4, 9); if (lift() && other() && Y.v !== Z.v) P.path([[at(1, Y.v)[0] + 16, at(1, Y.v)[1]], [at(1, Z.v)[0] + 16, at(1, Z.v)[1]]], { stroke: paint(Y.v < Z.v ? 'green' : 'pink'), 'stroke-width': 4 }); P.dot(at(1, Z.v), 7, paint('blue')); P.dot(at(1, Y.v), 7, paint('yellow')); P.dot(at(-1, X.v), 7, paint('ink')); const t = (/** @type {number[]} */ p, /** @type {string} */ s, /** @type {number} */ d) => P.text([p[0] + d, p[1]], s, { ...BOLD, 'font-size': 16 }, 0, 5); t(at(-1, X.v), `x = ${X.v}`, -64); if (Y.v === Z.v) t(at(1, Y.v), 'y = z', 22); else { t(at(1, Y.v), 'y', 32); t(at(1, Z.v), 'z', 32); }
        const l = lines(fig, 312); l(48, lift() ? 'x → y exists' : 'x → y does not exist', lift() ? bold('yellow') : START); l(70, other() ? 'x → z exists' : 'x → z does not exist', other() ? bold('blue') : START); l(104, !lift() || !other() ? '' : Y.v <= Z.v ? 'x → z goes through y' : 'x → z does not go through y', bold(Y.v <= Z.v ? 'green' : 'pink')); l(138, lift() && best() ? 'x → y is cocartesian' : '', BOLD);
      }
      const start = () => { k = 'double'; X.v = 2; Y.v = 3; Z.v = 9; };
      const goals = fig.goals({
        state: () => [['double', 'root', 'more'].indexOf(k), X.v, Y.v, Z.v],
        targets: [
          { goal: 'Take the rule $y^2\\ge x$ and $x=3$, and find the cocartesian arrow.', setup: start, check: () => (k !== 'root' ? 'take $y^2\\ge x$.' : X.v !== 3 ? 'take $x=3$.' : !lift() ? 'there is no arrow to $y$.' : best() || 'there is a smaller $y$.'), why: '$y=2$, since $1^2\\lt3\\le2^2$. Each other arrow from $3$ goes through $2$.' },
          { goal: 'Find an arrow $x\\to y$, and a $z$ that shows that it is not cocartesian.', setup: start, check: () => (!lift() ? 'there is no arrow to $y$.' : !other() ? 'there is no arrow to $z$.' : Z.v < Y.v || 'this arrow goes through $y$.'), why: 'For example $x=2$, $y=6$, $z=4$ for the first rule. There is an arrow $2\\to4$, but no arrow $6\\to4$.' },
          { goal: 'Find two different cocartesian arrows from the same $x$.', setup: start, impossible: true, check: () => (lift() && best() ? 'this is one. You need a second one.' : 'this arrow is not cocartesian.'), why: 'If $x\\to y$ and $x\\to y^\\prime$ are both cocartesian, each goes through the other. So $y\\le y^\\prime\\le y$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is there a first lift?
  first: {
    height: 300, last: 250,
    desc: 'A grid of pairs, with the possible ends of an arrow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'or'; const X = slider(fig, 'gf-n', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('gf-s', () => k, (/** @type {string} */ v) => { k = v; change(); }), M = () => smallest(k, X.v);
      function draw() {
        seen1(); X.show(String(X.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number[]} */ y) => /** @type {Pt} */ ([-76 + 44 * y[0], -72 + 44 * y[1]]), m = M(), c = m.length === 1 ? 'green' : 'pink'; P.path([[-100, -92], [124, -92]], { stroke: paint('mute') }); P.path([[-100, -92], [-100, 120]], { stroke: paint('mute') }); for (const a of range(0, 4)) { P.text([at([a, 0])[0], -109], String(a), { ...SMALL, 'font-size': 14 }, 0, 5); P.text([-116, at([0, a])[1]], String(a), { ...SMALL, 'font-size': 14 }, 0, 5); for (const b of range(0, 4)) { const ok = over(k, X.v, [a, b]); if (ok) P.dot(at([a, b]), 7, paint('blue')); else ring(P, at([a, b]), 5, { stroke: paint('mute'), 'stroke-width': 1.6 }); } } for (const y of m) P.dot(at(y), 11, paint(c));
        const l = lines(fig, 312); l(48, `smallest ends: ${m.length}`, bold(c)); l(82, m.length === 1 ? 'there is a first lift' : 'there is no first lift', BOLD);
      }
      const start = () => { k = 'or'; X.v = 2; };
      const goals = fig.goals({
        state: () => [['or', 'sum', 'box'].indexOf(k), X.v],
        targets: [
          { goal: 'Take the rule $y_1+y_2\\ge x$, and get a first lift.', setup: start, check: () => (k !== 'sum' ? 'take $y_1+y_2\\ge x$.' : M().length === 1 || `there are $${M().length}$ smallest ends.`), why: '$x=0$: then $(0,0)$ is allowed, and it lies below all others.' },
          { goal: 'Get exactly four smallest ends.', setup: start, check: () => (M().length === 4 || (M().length === 1 ? 'there is one.' : `there are $${M().length}$.`)), why: '$y_1+y_2\\ge3$ has $(0,3),(1,2),(2,1),(3,0)$. None of them lies below another one.' },
          { goal: 'Take the rule $y_1\\ge x$ and $y_2\\ge1$, and find an $x$ without a first lift.', setup: start, impossible: true, check: () => (k !== 'box' ? 'take $y_1\\ge x$ and $y_2\\ge1$.' : 'there is a first lift.'), why: 'The pair $(x,1)$ is allowed, and it lies below all other allowed pairs.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where does a set go?
  images: {
    height: 300, last: 250,
    desc: 'Three columns of points with two functions, and a set and its images.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const I = slider(fig, 'gf-i', 3, () => change()), J = slider(fig, 'gf-j', 3, () => change()); const change = () => { goals.update(); draw(); }; const S = () => range(I.v, J.v), B = () => push(F, S()), D = () => push(G, B()), W = () => pull(F, B());
      function draw() {
        I.show(String(I.v)); J.show(String(J.v)); fig.clear(); frame(P, 142, 126); const arrow = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {string} */ c, /** @type {number} */ w, e = 11) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; go(P, /** @type {Pt} */ ([p[0] + e * t[0], p[1] + e * t[1]]), /** @type {Pt} */ ([q[0] - e * t[0], q[1] - e * t[1]]), 0, c, w); }; const col = (/** @type {number} */ c, /** @type {number} */ n, /** @type {number} */ v) => [-100 + 100 * c, 18 + 21 * (n + 1 - 2 * v)], on = [S(), B(), D()]; F.forEach((y, x) => arrow(col(0, 5, x + 1), col(1, 4, y), on[0].includes(x + 1) ? 'yellow' : 'line', on[0].includes(x + 1) ? 3 : 2)); G.forEach((y, x) => arrow(col(1, 4, x + 1), col(2, 3, y), on[1].includes(x + 1) ? 'yellow' : 'line', on[1].includes(x + 1) ? 3 : 2)); [5, 4, 3].forEach((n, c) => range(1, n).forEach((v) => { const p = col(c, n, v), h = on[c].includes(v); P.dot(p, 8, paint(h ? 'yellow' : 'mute')); if (c === 0 && W().includes(v) && !h) ring(P, p, 13, { stroke: paint('pink'), 'stroke-width': 2.4 }); P.text([p[0] + (c ? 20 : -26), p[1] + (c === 1 ? 15 : 0)], String(v), { ...START, 'text-anchor': 'middle', 'font-size': 15 }, 0, 5); })); ['X', 'Y', 'Z'].forEach((t, c) => P.text([-100 + 100 * c, -108], t, { ...START, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5));
        const l = lines(fig, 312), set = (/** @type {number[]} */ q) => (q.length ? `{${q.join(', ')}}` : 'empty'); l(48, `A = ${set(S())}`, bold('yellow')); l(70, `f(A) = ${set(B())}`, START); l(92, `g(f(A)) = ${set(D())}`, START); l(114, `(gf)(A) = ${set(push(F.map((y) => G[y - 1]), S()))}`, START); l(148, W().length > S().length ? 'other points with images in f(A)' : '', bold('pink'));
      }
      const start = () => { I.v = 3; J.v = 3; };
      const goals = fig.goals({
        state: () => [I.v, J.v],
        targets: [
          { goal: 'Choose a set $A$ with three points whose image $f(A)$ has two points.', setup: start, check: () => (S().length !== 3 ? 'take three points.' : B().length === 2 || 'the image has another size.'), why: '$\\{1,2,3\\}$ or $\\{3,4,5\\}$. Two points of $A$ have the same image.' },
          { goal: 'Choose a set $A$ with two points so that exactly one other point has its image in $f(A)$.', setup: start, check: () => (S().length !== 2 ? 'take two points.' : W().length === 3 || 'no other point has its image in $f(A)$.'), why: 'For example $\\{2,3\\}$: the point $1$ has the same image as $2$. So going back does not undo going forward.' },
          { goal: 'Let $g(f(A))$ and $(gf)(A)$ be different.', setup: start, impossible: true, check: () => ('both sets are equal.'), why: 'Both consist of all points $g(f(x))$ with $x$ in $A$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which arrows make a category?
  glue: {
    height: 300, last: 250,
    desc: 'Two chains of points with arrows from the left chain to the right one.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'gf-a', 0, () => change()), B = slider(fig, 'gf-b', 1, () => change()), C = slider(fig, 'gf-c', 3, () => change()); const change = () => { goals.update(); draw(); }; const f = () => [A.v, B.v, C.v], X = () => glue(f());
      function draw() {
        [A, B, C].forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const arrow = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {string} */ c, /** @type {number} */ w, e = 11) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; go(P, /** @type {Pt} */ ([p[0] + e * t[0], p[1] + e * t[1]]), /** @type {Pt} */ ([q[0] - e * t[0], q[1] - e * t[1]]), 0, c, w); }; const L = (/** @type {number} */ x) => [-76, -78 + 62 * x], R = (/** @type {number} */ y) => [76, -94 + 62 * y], bad = range(0, 1).find((x) => f()[x] > f()[x + 1]); for (const x of [0, 1]) arrow(L(x), L(x + 1), 'mute', 2); for (const y of [0, 1, 2]) arrow(R(y), R(y + 1), 'mute', 2); f().forEach((y, x) => range(y, 3).forEach((z) => arrow(L(x), R(z), z === y ? 'yellow' : 'blue', z === y ? 3.2 : 1.8))); if (bad !== undefined) { const p = L(bad), q = R(f()[bad + 1]); P.path([p, q].map((z) => /** @type {Pt} */ (z)), { stroke: paint('pink'), 'stroke-width': 3, 'stroke-dasharray': '6 5' }); } for (const x of [0, 1, 2]) { P.dot(L(x), 7, paint('blue')); P.text([-100, L(x)[1]], String(x), { ...START, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5); } for (const y of [0, 1, 2, 3]) { P.dot(R(y), 7, paint('blue')); P.text([100, R(y)[1]], String(y), { ...START, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5); }
        const l = lines(fig, 312), c = X().closed; l(48, `arrows over e: ${X().arrows}`, START); l(82, c ? 'this is a category' : 'an arrow is missing', bold(c ? 'green' : 'pink'));
      }
      const start = () => { A.v = 0; B.v = 1; C.v = 3; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v],
        targets: [
          { goal: 'Get a category with exactly six arrows over $e$.', setup: start, check: () => (!X().closed ? 'this is not a category.' : X().arrows === 6 || `there are $${X().arrows}$ arrows.`), why: 'For example the values $1,2,3$, with $3+2+1$ arrows. Also $2,2,2$ works.' },
          { goal: 'Get a category with $F(0)=2$ and exactly four arrows over $e$.', setup: start, check: () => (!X().closed ? 'this is not a category.' : A.v !== 2 ? 'take $F(0)=2$.' : X().arrows === 4 || `there are $${X().arrows}$ arrows.`), why: 'The values $2,3,3$, with $2+1+1$ arrows.' },
          { goal: 'Get a category with $F(0)\\gt F(1)$.', setup: start, impossible: true, check: () => (A.v <= B.v ? 'take $F(0)\\gt F(1)$.' : 'an arrow is missing.'), why: 'The arrows $0\\to1$ and $1\\to F(1)$ have the composite $0\\to F(1)$. So $F(0)\\le F(1)$: the rule $F$ must be a functor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What is a map from a single edge?
  walk: {
    height: 300, last: 250,
    desc: 'A small graph, with an edge and two points marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let e = 'a'; const I = slider(fig, 'gf-p', 2, () => change()), J = slider(fig, 'gf-q', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('gf-e', () => e, (/** @type {string} */ v) => { e = v; change(); }), ok = () => walk(e, I.v, J.v);
      function draw() {
        seen1(); I.show(String(I.v)); J.show(String(J.v)); fig.clear(); frame(P, 142, 126); const V = [[-90, -50], [30, -50], [30, 62]], bend = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number} */ h, /** @type {string} */ c, /** @type {number} */ w) => { const d = [q[0] - p[0], q[1] - p[1]], n = Math.hypot(d[0], d[1]), pt = (/** @type {number} */ t) => /** @type {Pt} */ ([p[0] + t * d[0] - (4 * h * t * (1 - t) * d[1]) / n, p[1] + t * d[1] + (4 * h * t * (1 - t) * d[0]) / n]); P.path(range(3, 21).map((i) => pt(i / 25)), { fill: 'none', stroke: paint(c), 'stroke-width': w }); go(P, pt(0.78), pt(0.9), 0, c, w); }, C = (/** @type {string} */ x) => (x === e ? 'green' : 'mute'), W = (/** @type {string} */ x) => (x === e ? 4 : 2.2); bend(V[0], V[1], 30, C('a'), W('a')); bend(V[0], V[1], -30, C('b'), W('b')); bend(V[1], V[2], 0, C('c'), W('c')); const o = [68, 84], r = 30; P.path(range(-8, 11).map((i) => { const t = (i * Math.PI) / 12 + 0.1; return /** @type {Pt} */ ([o[0] + r * Math.cos(t), o[1] + r * Math.sin(t)]); }), { fill: 'none', stroke: paint(C('d')), 'stroke-width': W('d') }); go(P, [o[0] - 14, o[1] - 26.5], [44, 62], 0, C('d'), W('d')); const T = (/** @type {number[]} */ p, /** @type {string} */ s) => P.text(/** @type {Pt} */ (p), s, { ...BOLD, 'text-anchor': 'middle', 'font-size': 16 }, 0, 5); T([-30, -4], 'a'); T([-30, -98], 'b'); T([46, 6], 'c'); T([114, 70], 'd'); V.forEach((p, i) => { const s = I.v === i + 1, t = J.v === i + 1; if (s) ring(P, p, 17, { stroke: paint('yellow'), 'stroke-width': 4 }); P.dot(p, 11.5, paint(t ? 'pink' : 'blue')); P.text(p, String(i + 1), { ...NUM, fill: 'var(--on-accent)', 'font-size': 15 }, 0, 5); });
        const l = lines(fig, 312), [s, t] = EDGES[e]; l(48, `the edge goes to ${e}: ${s} → ${t}`, bold('green')); l(70, `its start goes to ${I.v}`, bold('yellow')); l(92, `its end goes to ${J.v}`, bold('pink')); l(126, ok() ? 'this is a map of graphs' : 'this is not a map of graphs', BOLD);
      }
      const start = () => { e = 'a'; I.v = 2; J.v = 2; };
      const goals = fig.goals({
        state: () => [['a', 'b', 'c', 'd'].indexOf(e), I.v, J.v],
        targets: [
          { goal: 'Find a map that sends both ends to the same point.', setup: start, check: () => (I.v !== J.v ? 'the ends go to different points.' : ok() || 'this is not a map of graphs.'), why: 'The edge $d$, and both ends at $3$. A map may glue the two ends.' },
          { goal: 'Send the edge to $b$, and get a map.', setup: start, check: () => (e !== 'b' ? 'take the edge $b$.' : ok() || 'this is not a map of graphs.'), why: 'The start goes to $1$, and the end goes to $2$. The edge $a$ has the same ends, but gives another map.' },
          { goal: 'Send the edge to $c$, and get a map whose start goes to $3$.', setup: start, impossible: true, check: () => (e !== 'c' ? 'take the edge $c$.' : I.v !== 3 ? 'send the start to $3$.' : 'this is not a map of graphs.'), why: 'The edge $c$ starts at $2$. So the image of the edge decides where both ends go.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How large is a quotient?
  orbits: {
    height: 300, last: 250,
    desc: 'Circles of points of the sizes 1, 2, 3 and 6.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const M = [0, 1, 2, 3].map((i) => slider(fig, `gf-o${i}`, i % 2 ? 0 : 1, () => change())); const change = () => { goals.update(); draw(); }; const m = () => M.map((s) => s.v), X = () => action(m()), size = [1, 2, 3, 6];
      function draw() {
        M.forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); size.forEach((n, i) => range(0, m()[i] - 1).forEach((j) => { const o = [-102 + 68 * i, 56 - 100 * j], r = n === 1 ? 0 : 20, pts = range(0, n - 1).map((a) => /** @type {Pt} */ ([o[0] + r * Math.sin((2 * Math.PI * a) / n), o[1] + r * Math.cos((2 * Math.PI * a) / n)])); if (n > 1) P.path(pts, { close: 1, stroke: paint('blue'), 'stroke-width': 1.8 }); for (const q of pts) P.dot(q, 6, paint('blue')); P.text([o[0], o[1] - 42], n === 6 ? '1' : `1/${6 / n}`, { ...bold('yellow'), 'text-anchor': 'middle', 'font-size': 16 }, 0, 5); }));
        const l = lines(fig, 312), x = X(); l(48, `points: ${x.points}`, bold('blue')); l(70, `orbits: ${x.orbits}`, START); l(104, `mass: ${frac(x.six, 6)}`, bold('yellow'));
      }
      const start = () => { M.forEach((s, i) => { s.v = i % 2 ? 0 : 1; }); };
      const goals = fig.goals({
        state: () => m(),
        targets: [
          { goal: 'Get three orbits with the mass $1$.', setup: start, check: () => (X().orbits !== 3 ? 'take three orbits.' : X().six === 6 || `the mass is $${frac(X().six, 6)}$.`), why: 'One orbit each of the sizes $1,2,3$: $\\frac16+\\frac13+\\frac12=1$.' },
          { goal: 'Get two orbits with the mass $\\frac32$.', setup: start, check: () => (X().orbits !== 2 ? 'take two orbits.' : X().six === 9 || `the mass is $${frac(X().six, 6)}$.`), why: 'The sizes $3$ and $6$: $\\frac12+1$.' },
          { goal: 'Get six points with a mass other than $1$.', setup: start, impossible: true, check: () => (X().points !== 6 ? 'take six points.' : 'the mass is $1$.'), why: 'An orbit with $k$ points has $\\frac6k$ symmetries at each point. So its mass is $\\frac k6$, and the total mass is the number of points divided by $6$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
