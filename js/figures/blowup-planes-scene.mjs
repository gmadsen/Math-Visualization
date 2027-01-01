// ABOUTME: The figures of the page on resolution of singularities: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/blowup-planes.mjs for the live figures.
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
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return x; };
/** The curves of the first figure as lists of terms [c, i, j] for c·xⁱyʲ, with their branches y(x). @type {Record<string, { terms: [number, number, number][], y: (x: number) => number[] }>} */
export const CURVES = {
  s: { terms: [[1, 0, 1], [1, 1, 0], [-1, 3, 0]], y: (x) => [x ** 3 - x] },
  n: { terms: [[1, 0, 2], [-1, 2, 0], [-1, 3, 0]], y: (x) => (x < -1 ? [] : [x * Math.sqrt(1 + x), -x * Math.sqrt(1 + x)]) },
  c: { terms: [[1, 0, 2], [-1, 3, 0]], y: (x) => (x < 0 ? [] : [x ** 1.5, -(x ** 1.5)]) },
  t: { terms: [[1, 0, 2], [-1, 4, 0]], y: (x) => [x * x, -x * x] },
};
/** How often the line y = mx meets the curve at the origin. @param {string} k @param {number} m */
export const contact = (k, m) => { const c = [0, 0, 0, 0, 0]; for (const [a, i, j] of CURVES[k].terms) c[i + j] += a * m ** j; return c.findIndex((v) => Math.abs(v) > 1e-12); };
/** The point with the parameter t on the curve, and its slope m = y/x. @type {Record<string, (t: number) => [number, number, number]>} */
export const MOVE = { p: (t) => [t, t * t, t], n: (t) => [t * t - 1, t * (t * t - 1), t], c: (t) => [t * t, t ** 3, t], t: (t) => [t, t * t, t] };
/** The multiplicities at the blow-ups of the curve yᵃ = xᵇ: the sides of the squares of the Euclidean algorithm, as [side, left, bottom]. @param {number} a @param {number} b @returns {[number, number, number][]} */
export const squares = (a, b) => { const L = /** @type {[number, number, number][]} */ ([]); let [w, h, x, y] = [b, a, 0, 0]; while (w > 0 && h > 0) { const s = Math.min(w, h); L.push([s, x, y]); if (w >= h) { x += s; w -= s; } else { y += s; h -= s; } } return L; };
/** The numbers up to N that are not sums of copies of a and b. @param {number} a @param {number} b @param {number} N */
export const gaps = (a, b, N) => range(0, N).filter((n) => !range(0, Math.floor(n / a)).some((i) => (n - a * i) % b === 0));
/** A tree with three arms of p, q, r curves, the center counted in each one: its determinant and its name. @param {number[]} A */
export const tree = (A) => { const [p, q, r] = [...A].sort((x, y) => x - y), det = q * r + p * r + p * q - p * q * r, n = p + q + r - 2, name = det < 0 ? '' : det === 0 ? 'on the edge' : p === 1 ? `A${n}` : q === 2 ? `D${n}` : `E${n}`; return { det, n, name, order: det <= 0 ? 0 : p === 1 ? q + r : (4 * p * q * r) / det }; };
/** The curves in a good resolution of f: the multiplicity N of f, and the number k + 1 from the area. @type {Record<string, [number, number][]>} */
export const DIVISORS = { n: [[1, 1], [2, 2]], l: [[1, 1], [3, 2]], c: [[1, 1], [2, 2], [3, 3], [6, 5]], q: [[1, 1], [2, 2], [4, 3], [5, 4], [10, 7]] };
export const threshold = (/** @type {string} */ k) => Math.min(...DIVISORS[k].map(([N, a]) => a / N));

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // How often does a line meet the curve?
  contact: {
    height: 300, last: 250,
    desc: 'A curve through the origin, and a line through the origin that can be turned.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'rz-m', 14, () => change()); let k = 'n'; const change = () => { goals.update(); draw(); }, m = () => (S.v - 8) / 4, c = () => contact(k, m()), showK = fig.choice('rz-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(dec(m(), 2)); showK(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([72 * x, 72 * y]), inside = (/** @type {number} */ y) => Math.abs(y) < 1.72; P.path([X(-1.94, 0), X(1.94, 0)], { stroke: paint('line'), 'stroke-width': 1 }); P.path([X(0, -1.72), X(0, 1.72)], { stroke: paint('line'), 'stroke-width': 1 });
        const from = k === 'n' ? -1 : k === 'c' ? 0 : -1.94; for (const b of range(0, CURVES[k].y(1).length - 1)) P.path(range(0, 240).map((i) => from + ((1.94 - from) * i) / 240).map((x) => [x, CURVES[k].y(x)[b]]).filter(([, y]) => inside(y)).map(([x, y]) => X(x, y)), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.4 }); const e = Math.min(1.94, 1.72 / Math.max(Math.abs(m()), 0.01)); P.path([X(-e, -e * m()), X(e, e * m())], { stroke: paint('yellow'), 'stroke-width': 2 }); P.dot([0, 0], 5, paint('orange'));
        const l = lines(fig, 312); l(48, `slope m = ${dec(m(), 2)}`, bold('yellow')); l(84, 'at the origin the line'); l(108, `counts as ${pts(c(), 'point')}`, bold(c() > (k === 's' ? 1 : 2) ? 'orange' : 'blue')); l(144, c() > (k === 's' ? 1 : 2) ? 'a tangent line' : 'not a tangent line', c() > (k === 's' ? 1 : 2) ? bold('orange') : START);
      }
      const start = () => { S.v = 14; k = 'n'; };
      const goals = fig.goals({
        state: () => [m(), k.charCodeAt(0)],
        targets: [
          { goal: 'Take the loop, and find a line that counts as $3$ points.', setup: start, check: () => (k !== 'n' ? 'take the loop.' : c() === 3 || `it counts as $${c()}$.`), why: 'The lines $y=x$ and $y=-x$. The curve has two tangent directions at the origin.' },
          { goal: 'Find a line that counts as $4$ points.', setup: start, check: () => (c() === 4 || (c() === 1 ? 'it counts as one point.' : `it counts as $${c()}$ points.`)), why: 'It is the line $y=0$ for the two parabolas $y=\\pm x^2$. Both of them touch this line.' },
          { goal: 'Take the cusp, and find a line that counts as only $1$ point.', setup: start, impossible: true, check: () => (k !== 'c' ? 'take the cusp.' : `it counts as $${c()}$.`), why: 'With $y=mx$ the equation $y^2-x^3=0$ becomes $x^2(m^2-x)=0$. So the origin always counts at least twice.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What if we also write down the slope?
  blowup: {
    height: 300, last: 250,
    desc: 'Left: a curve in the plane with a moving point. Right: the same curve with the slope of the point as height.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'rz-t', 26, () => change()); let k = 'p'; const change = () => { goals.update(); draw(); }, t = () => (S.v - 15) / 10, z = () => MOVE[k](t()), at0 = () => Math.abs(z()[0]) < 1e-9, showK = fig.choice('rz-c', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(dec(t(), 1)); showK(); fig.clear(); frame(P, 142, 126); const Q = 40, L = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-71 + Q * x, -6 + Q * y]), R = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([71 + Q * x, -6 + Q * y]), B = { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.2 }, ts = range(-190, 190).map((i) => i / 100), ok = (/** @type {number[]} */ p) => Math.abs(p[0]) <= 1.68 && Math.abs(p[1]) <= 2.4;
        P.path([[0, -126], [0, 126]], { stroke: paint('line'), 'stroke-width': 1.4 }); for (const G of [L, R]) { P.path([G(-1.7, 0), G(1.7, 0)], { stroke: paint('line'), 'stroke-width': 1 }); } P.path([L(0, -2.6), L(0, 2.6)], { stroke: paint('line'), 'stroke-width': 1 }); P.path([R(0, -2.6), R(0, 2.6)], { stroke: paint('orange'), 'stroke-width': 2.2 }); P.text([-71, 108], 'position (x, y)', { ...SMALL }, 0, 0); P.text([71, 108], 'with slope (x, m)', { ...SMALL }, 0, 0);
        const curve = (/** @type {(p: [number, number, number]) => number[]} */ f, /** @type {(x: number, y: number) => Pt} */ G) => { let A = /** @type {Pt[]} */ ([]); for (const s of [...ts, NaN]) { const p = f(MOVE[k](s)); if (ok(p)) A.push(G(p[0], p[1])); else { if (A.length > 1) P.path(A, B); A = []; } } }; curve((p) => [p[0], p[1]], L); curve((p) => [p[0], p[2]], R); if (k === 't') { curve((p) => [p[0], -p[1]], L); curve((p) => [p[0], -p[2]], R); }
        const [x, y, m] = z(), e = Math.min(1.68, 2.4 / Math.max(0.01, Math.abs(m))); P.path([L(-e, -e * m), L(e, e * m)], { stroke: paint('yellow'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); if (ok([x, y])) P.dot(L(x, y), 5.5, paint('yellow')); if (ok([x, m])) P.dot(R(x, m), 5.5, paint('yellow'));
        const l = lines(fig, 312); l(48, `x = ${dec(x, 2)}, y = ${dec(y, 2)}`); l(72, `slope m = ${dec(m, 2)}`, bold('yellow')); l(108, at0() ? 'the point is on the orange line' : 'not on the orange line', bold(at0() ? 'orange' : 'mute'));
      }
      const start = () => { S.v = 26; k = 'p'; };
      const goals = fig.goals({
        state: () => [t(), k.charCodeAt(0)],
        targets: [
          { goal: 'Take a curve whose new version crosses the orange line in two different points.', setup: start, check: () => (k === 'n' || 'the new curve meets the orange line in only one point.'), why: 'The loop goes through the origin twice, with the slopes $1$ and $-1$. The slopes separate the two visits.' },
          { goal: 'Take a curve whose new version still has a singular point.', setup: start, check: () => (k === 't' || 'the new curve is smooth.'), why: 'The two parabolas have the same tangent line. So their new versions $m=x$ and $m=-x$ still meet. After one more step they are separated.' },
          { goal: 'Take the loop, and bring the point to the orange line at the slope $0$.', setup: start, impossible: true, check: () => (k !== 'n' ? 'take the loop.' : at0() ? `the slope is $${dec(z()[2], 1)}$.` : Math.abs(z()[2]) < 1e-9 ? 'the slope is $0$, but $x$ is not $0$.' : 'the point is not on the orange line.'), why: 'The new curve is $m^2=x+1$. At $x=0$ only $m=1$ and $m=-1$ are possible.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many steps until it is smooth?
  euclid: {
    height: 300, last: 250,
    desc: 'A rectangle that is cut into squares, always the largest possible one.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'rz-a', 1, () => change()), B = slider(fig, 'rz-b', 1, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v + 2, b = () => B.v + 2, one = () => gcd(a(), b()) === 1, big = () => squares(a(), b()).filter(([s]) => s > 1);
      function draw() {
        A.show(String(a())); B.show(String(b())); fig.clear(); frame(P, 142, 126); const d = Math.min(264 / b(), 226 / a()), x0 = (-d * b()) / 2, y0 = (-d * a()) / 2; for (const [s, x, y] of squares(a(), b())) { P.path(corners(x0 + d * x + 1, y0 + d * y + 1, d * s - 2, d * s - 2), { close: 1, fill: s > 1 ? paint('blue') : 'var(--inset)', stroke: paint(s > 1 ? 'blue' : 'green'), 'stroke-width': 1.5 }); P.text([x0 + d * (x + s / 2), y0 + d * (y + s / 2)], String(s), { ...SMALL, 'font-size': 15, fill: s > 1 ? 'var(--on-accent)' : paint('green') }, 0, 5); }
        const l = lines(fig, 312), L = big().map(([s]) => s); l(48, `rectangle ${b()} by ${a()}`, BOLD); l(84, one() ? 'multiplicities until it is smooth:' : `common factor ${gcd(a(), b())}`, one() ? START : bold('pink')); l(108, one() ? L.join(', ') : 'the curve has several branches', bold(one() ? 'blue' : 'pink')); if (one()) l(144, pts(L.length, 'blow-up'), bold('green'));
      }
      const start = () => { A.v = 1; B.v = 1; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find a curve with one branch that needs exactly $4$ blow-ups until it is smooth.', setup: start, check: () => (!one() ? '$a$ and $b$ have a common factor.' : big().length === 4 || `it needs $${big().length}$.`), why: 'For example $y^2=x^9$ with the multiplicities $2,2,2,2$. Each blow-up makes the exponent $9$ smaller by $2$.' },
          { goal: 'Find a curve with one branch and the multiplicities $4,3$.', setup: start, check: () => (!one() ? '$a$ and $b$ have a common factor.' : big().map(([s]) => s).join() === '4,3' || `the multiplicities are $${big().map(([s]) => s).join(',')}$.`), why: '$y^4=x^7$. After the first blow-up it becomes $m^4=x^3$, and then the multiplicity is $3$.' },
          { goal: 'Find a curve whose multiplicity becomes larger in some step.', setup: start, impossible: true, check: () => (!one() ? '$a$ and $b$ have a common factor.' : `the multiplicities are $${big().map(([s]) => s).join(',')}$.`), why: 'After a square is cut off, the rest is a smaller rectangle. So the next square cannot be larger. This is why the process ends.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which powers are missing?
  gaps: {
    height: 300, last: 250,
    desc: 'A row of numbers. The numbers that are missing in the ring of the curve are pink.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'rz-p', 0, () => change()), B = slider(fig, 'rz-q', 0, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v + 2, b = () => B.v + 3, one = () => gcd(a(), b()) === 1, G = () => gaps(a(), b(), 41);
      function draw() {
        A.show(String(a())); B.show(String(b())); fig.clear(); frame(P, 142, 126); const g = G(); for (const n of range(0, 41)) { const z = corners(-135 + 38.7 * (n % 7), 78 - 38 * Math.floor(n / 7), 35, 33), miss = g.includes(n), gen = n === a() || n === b(); P.path(z, { close: 1, fill: miss ? 'var(--inset)' : paint(gen ? 'yellow' : 'blue'), stroke: paint(miss ? 'pink' : gen ? 'yellow' : 'blue'), 'stroke-width': 1.4 }); P.text([z[0][0] + 17.5, z[0][1] + 16.5], String(n), { ...SMALL, 'font-size': 13, fill: miss ? paint('pink') : 'var(--on-accent)' }, 0, 5); }
        const l = lines(fig, 312); l(48, `x and y are powers ${a()} and ${b()}`, BOLD); l(84, one() ? `missing: ${pts(g.length, 'power')}` : 'missing: infinitely many powers', bold('pink')); if (one()) l(108, g.length ? `the largest one: ${g[g.length - 1]}` : 'nothing is missing'); else l(108, `only multiples of ${gcd(a(), b())} are there`);
      }
      const start = () => { A.v = 0; B.v = 0; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find a curve with exactly $3$ missing powers.', setup: start, check: () => (!one() ? 'infinitely many powers are missing.' : G().length === 3 || `there ${G().length === 1 ? 'is one missing power' : `are $${G().length}$ missing powers`}.`), why: '$(t^2,t^7)$ and $(t^3,t^4)$. In general there are $\\frac{(a-1)(b-1)}2$ missing powers.' },
          { goal: 'Find a curve whose largest missing power is $t^7$.', setup: start, check: () => (!one() ? 'infinitely many powers are missing.' : G()[G().length - 1] === 7 || `the largest missing power is $t^{${G()[G().length - 1]}}$.`), why: '$(t^3,t^5)$ and $(t^2,t^9)$. The largest one is always $ab-a-b$.' },
          { goal: 'Find $a$ and $b$ with a common factor for which only finitely many powers are missing.', setup: start, impossible: true, check: () => (one() ? '$a$ and $b$ have no common factor.' : 'infinitely many powers are missing.'), why: 'If $d$ divides $a$ and $b$, all sums are multiples of $d$. Then the point $(t^a,t^b)$ goes around the curve $d$ times.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which trees can occur?
  tree: {
    height: 300, last: 250,
    desc: 'A tree of circles with three arms. Each circle is a curve, and touching curves are joined.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = ['x', 'y', 'z'].map((n, i) => slider(fig, `rz-${n}`, i, () => change())); const change = () => { goals.update(); draw(); }, A = () => S.map((s) => s.v + 1), T = () => tree(A());
      function draw() {
        S.forEach((s) => s.show(String(s.v + 1))); fig.clear(); frame(P, 142, 126); const d = 18.5, dirs = /** @type {Pt[]} */ ([[-1, 0], [1, 0], [0, 1]]), [p, q, r] = A(), v = T(), col = paint(v.det > 0 ? 'green' : v.det === 0 ? 'orange' : 'pink'), c = /** @type {Pt} */ ([(d * (p - q)) / 2, -40]); [p, q, r].forEach((n, i) => { const at = (/** @type {number} */ j) => /** @type {Pt} */ ([c[0] + d * j * dirs[i][0], c[1] + d * j * dirs[i][1]]); if (n > 1) P.path([c, at(n - 1)], { stroke: paint('mute'), 'stroke-width': 2 }); for (const j of range(1, n - 1)) P.dot(at(j), 6, col); }); P.dot(c, 7.5, paint('yellow'));
        const l = lines(fig, 312); l(48, pts(v.n, 'curve'), BOLD); l(84, `determinant: ${neg(v.det)}`, bold(v.det > 0 ? 'green' : v.det === 0 ? 'orange' : 'pink')); l(120, v.det > 0 ? `type ${v.name}, group of order ${v.order}` : 'cannot be shrunk to a point', v.det > 0 ? bold('green') : bold(v.det ? 'pink' : 'orange'));
      }
      const start = () => { S.forEach((s, i) => { s.v = i; }); };
      const goals = fig.goals({
        state: () => A(),
        targets: [
          { goal: 'Find a tree with the determinant $1$.', setup: start, check: () => (T().det === 1 || `the determinant is $${T().det}$.`), why: 'The arms $2,3,5$ give the type $E_8$. It is the only tree with this determinant.' },
          { goal: 'Find a tree of the type $D$ with $8$ curves.', setup: start, check: () => (T().name === 'D8' || (T().det > 0 ? `the type is $${T().name[0]}_{${T().n}}$.` : 'this tree cannot be shrunk.')), why: 'The arms $2,2,6$. Two short arms with $2$ curves always give a positive determinant, however long the third arm is.' },
          { goal: 'Find a tree with a positive determinant whose three arms all have at least $3$ curves.', setup: start, impossible: true, check: () => (Math.min(...A()) < 3 ? 'there is a shorter arm.' : `the determinant is $${T().det}$.`), why: 'The determinant is $pqr\\left(\\frac1p+\\frac1q+\\frac1r-1\\right)$. For $p,q,r\\ge3$ the sum of the three fractions is at most $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is the integral finite?
  integral: {
    height: 300, last: 250,
    desc: 'Pairs of bars, one pair for each curve in the resolution. The integral is finite if each lower bar is shorter than the upper one.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'rz-s', 25, () => change()); let k = 'n'; const change = () => { goals.update(); draw(); }, s = () => S.v / 50, D = () => DIVISORS[k], fine = () => D().every(([N, a]) => N * s() < a - 1e-9), showK = fig.choice('rz-f', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(dec(s(), 2)); showK(); fig.clear(); frame(P, 142, 126); D().forEach(([N, a], i) => { const y = 92 - 46 * i, u = 21, good = N * s() < a - 1e-9; P.path(corners(-104, y, u * a, 13), { close: 1, fill: paint('blue'), stroke: 'none' }); if (s()) P.path(corners(-104, y - 16, Math.min(u * N * s(), 242), 13), { close: 1, fill: paint(good ? 'green' : 'pink'), stroke: 'none' }); P.text([-122, y - 1], i ? `E${'₀₁₂₃₄₅'[i]}` : 'C', { ...SMALL, 'font-size': 14 }, 0, 5); });
        const l = lines(fig, 312), bad = D().findIndex(([N, a]) => N * s() >= a - 1e-9); l(48, `s = ${dec(s(), 2)}`, BOLD); l(84, fine() ? 'the integral is finite' : 'the integral is infinite', bold(fine() ? 'green' : 'pink')); if (!fine()) l(108, bad ? `because of the curve E${'₀₁₂₃₄₅'[bad]}` : 'because of the curve C itself');
      }
      const start = () => { S.v = 25; k = 'n'; };
      const goals = fig.goals({
        state: () => [s(), k.charCodeAt(0)],
        targets: [
          { goal: 'Take the cusp, and find $s\\gt0.8$ with a finite integral.', setup: start, check: () => (k !== 'c' ? 'take the cusp.' : s() <= 0.8 ? 'take a larger $s$.' : fine() || 'the integral is infinite.'), why: '$s=0.82$. The integral is finite exactly for $s\\lt\\frac56$, because of the last curve $E_3$.' },
          { goal: 'Find a function with an infinite integral for $s=0.7$.', setup: start, check: () => (s() !== 0.7 ? 'take $s=0.7$.' : !fine() || 'the integral is finite.'), why: 'For three lines the limit is $\\frac23$, and for $y^2=x^5$ it is $\\frac7{10}$. At the limit itself the integral is infinite.' },
          { goal: 'Take the cusp and $s=0.9$, and get a finite integral.', setup: start, impossible: true, check: () => (k !== 'c' ? 'take the cusp.' : s() !== 0.9 ? 'take $s=0.9$.' : 'the integral is infinite.'), why: 'At $E_3$ we need $6s\\lt5$, but $6\\cdot0.9=5.4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
