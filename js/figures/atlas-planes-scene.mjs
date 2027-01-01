// ABOUTME: The figures of the page on algebraic spaces: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/atlas-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), whole = (/** @type {number} */ x) => Math.abs(x - Math.round(x)) < 1e-9;
/** The function ax² + bx, or a·sin(2πx) + b·cos(2πx). @param {string} k @param {number} a @param {number} b @param {number} x */
export const func = (k, a, b, x) => (k === 'poly' ? a * x * x + b * x : a * Math.sin(2 * Math.PI * x) + b * Math.cos(2 * Math.PI * x));
/** Is f(x + 1) = f(x) for all x? @param {string} k @param {number} a @param {number} b */
export const periodic = (k, a, b) => k !== 'poly' || (a === 0 && b === 0);
/** The points of the line that are equivalent to x, each with its multiplicity in the relation. @param {string} k @param {number} x */
export const partners = (k, x) => (k === 'same' ? [[x, 1]] : k === 'sign' ? (x === 0 ? [[0, 2]] : [[x, 1], [-x, 1]]) : range(-6, 6).map((n) => [x + n, 1]));
/** Are both projections of the relation étale? @param {string} k @param {boolean} hole */
export const etale = (k, hole) => k !== 'sign' || hole;
/** Is there a point x of the chart with x² = t in this field? @param {string} k @param {number} t */
export const lifts = (k, t) => t !== 0 && (k === 'c' || (t > 0 && (k === 'r' || Number.isInteger(Math.sqrt(t)))));
/** The map ax + b or ax² + b. @param {string} k @param {number} a @param {number} b @param {number} x */
export const image = (k, a, b, x) => (k === 'line' ? a * x : a * x * x) + b;
/** Do the images of x + n differ from the image of x by whole numbers, for all whole n? @param {string} k @param {number} a @param {number} b @param {number} x */
export const together = (k, a, b, x) => range(-3, 3).every((n) => whole(image(k, a, b, x + n) - image(k, a, b, x)));
/** Does the map send each class into one class? @param {string} k @param {number} a */
export const descends = (k, a) => (k === 'line' ? whole(a) : a === 0);
/** Degrees of the parts of the special fibers at P and Q. The curve that is replaced first has the fiber that breaks. @param {string} p @param {string} q @param {number} l @param {number} m */
export const pieces = (p, q, l, m) => [p, q].map((o) => (o === 'c' ? { broken: 'l', parts: [l - m, m] } : { broken: 'm', parts: [m - l, l] }));
/** The symmetries of a point, and the kind of the quotient. @param {string} k @param {number} x */
export const symmetries = (k, x) => (k === 'shift' || x !== 0 ? 1 : k === 'sign' ? 2 : Infinity);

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
  // Which functions do not change under a step of length 1?
  periodic: {
    height: 300, last: 250,
    desc: 'A graph, and the graph shifted by one step.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'poly'; const A = slider(fig, 'as-a', 1, () => change()), B = slider(fig, 'as-b', 0, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('as-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), f = (/** @type {number} */ x) => func(k, A.v, B.v, x), ok = () => periodic(k, A.v, B.v);
      function draw() {
        seen1(); A.show(neg(A.v)); B.show(neg(B.v)); fig.clear(); frame(P, 142, 126); axes(P, 138, 122); const u = 52, v = 26, curve = (/** @type {number} */ s, /** @type {string} */ c, /** @type {Record<string, string | number>} */ o) => { /** @type {Pt[]} */ let run = []; const end = () => { if (run.length > 1) P.path(run, { stroke: paint(c), ...o }); run = []; }; for (const i of range(-260, 260)) { const x = i / 100, y = f(x + s); if (y * v > 121 || y * v < -98) end(); else run.push([x * u, y * v]); } end(); }; curve(0, 'blue', { 'stroke-width': ok() ? 6 : 2.6 }); curve(1, 'yellow', { 'stroke-width': 2.4, 'stroke-dasharray': '7 5' }); for (const x of [-2, -1, 1, 2]) { P.path([[x * u, -5], [x * u, 5]], { stroke: paint('mute') }); P.text([x * u, -113], neg(x), { ...SMALL, 'font-size': 14 }, 0, 5); }
        const l = lines(fig, 312); l(48, `f(0) = ${neg(Math.round(f(0) * 1e6) / 1e6)}`, START); l(70, `f(1) = ${neg(Math.round(f(1) * 1e6) / 1e6)}`, START); l(104, ok() ? 'f(x+1) = f(x) for all x' : 'f(x+1) is not always f(x)', bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { k = 'poly'; A.v = 1; B.v = 0; };
      const goals = fig.goals({
        state: () => [k === 'poly' ? 0 : 1, A.v, B.v],
        targets: [
          { goal: 'Get a function with $f(x+1)=f(x)$ for all $x$, and with $f(0)=2$.', setup: start, check: () => (!ok() ? 'some values are different.' : Math.abs(f(0) - 2) < 1e-9 || `$f(0)=${Math.round(f(0))}$.`), why: 'For example $2\\cos(2\\pi x)$. It is not a polynomial, since it has infinitely many zeros.' },
          { goal: 'Take $f=2x^2+bx$, and get $f(0)=f(1)$.', setup: start, check: () => (k !== 'poly' ? 'take the polynomial.' : A.v !== 2 ? 'take $a=2$.' : f(1) === 0 || `$f(1)=${f(1)}$.`), why: '$2x^2-2x$. But $f(2)=4$, so the next step already leads to another value.' },
          { goal: 'Find a polynomial that is not constant, with $f(x+1)=f(x)$ for all $x$.', setup: start, impossible: true, check: () => (k !== 'poly' ? 'take the polynomial.' : ok() ? 'it is constant.' : 'some values are different.'), why: 'Then $f(x)-f(0)$ has the zeros $0,1,2,3,\\dots$, and a polynomial that is not $0$ has only finitely many zeros.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is the relation étale?
  relation: {
    height: 300, last: 250,
    desc: 'A square whose points are pairs, with the lines of a relation.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'shift', hole = false; const X = slider(fig, 'as-x', 4, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('as-r', () => k, (/** @type {string} */ v) => { k = v; change(); }), seen2 = fig.choice('as-u', () => (hole ? 'hole' : 'all'), (/** @type {string} */ v) => { hole = v === 'hole'; change(); }), x = () => X.v / 4, list = () => partners(k, x()).filter(([y]) => Math.abs(y) <= 2.0001 && !(hole && y === 0)), ok = () => etale(k, hole), lost = () => hole && X.v === 0;
      function draw() {
        seen1(); seen2(); X.show(frac(X.v, 4).replace('-', '−')); fig.clear(); frame(P, 142, 126); const u = 54, a = 2.15; P.path([[-a * u, 0], [a * u, 0]], { stroke: paint('line') }); P.path([[0, -a * u], [0, a * u]], { stroke: paint('line') }); const line = (/** @type {number} */ s, /** @type {number} */ n) => { const at = range(-215, 215).map((i) => i / 100).map((t) => [t, s * t + n]).filter(([, y]) => Math.abs(y) <= a); if (at.length > 1) P.path([at[0], at[at.length - 1]].map(([p, q]) => /** @type {Pt} */ ([p * u, q * u])), { stroke: paint('blue'), 'stroke-width': 2.6 }); }; line(1, 0); if (k === 'sign') line(-1, 0); if (k === 'shift') for (const n of [-4, -3, -2, -1, 1, 2, 3, 4]) line(1, n); P.path([[x() * u, -a * u], [x() * u, a * u]], { stroke: paint('yellow'), 'stroke-dasharray': '6 5', 'stroke-width': 1.8 }); if (hole) for (const q of k === 'shift' ? range(-2, 2) : [0]) for (const s of [/** @type {Pt} */ ([0, q * u]), /** @type {Pt} */ ([q * u, 0])]) P.dot(s, 5, paint('inset'), { stroke: paint('blue'), 'stroke-width': 1.8 }); if (!lost()) for (const [y, m] of list()) P.dot([x() * u, y * u], m > 1 ? 9 : 6.5, paint(m > 1 ? 'pink' : 'yellow'));
        const l = lines(fig, 312), c = list(), two = c.some(([, m]) => m > 1); l(48, lost() ? '0 is not in U' : k === 'shift' ? (hole && whole(x()) ? 'class of x: all x + n except 0' : 'class of x: all x + n') : `points in the class of x: ${c.length}`, START); l(70, two ? 'two lines meet here' : '', bold('pink')); l(104, ok() ? 'the relation is étale' : 'the relation is not étale', bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { k = 'shift'; hole = false; X.v = 4; };
      const goals = fig.goals({
        state: () => [['same', 'sign', 'shift'].indexOf(k), hole ? 1 : 0, X.v],
        targets: [
          { goal: 'Take $y=\\pm x$, and make the relation étale.', setup: start, check: () => (k !== 'sign' ? 'take $y=\\pm x$.' : ok() || 'two lines of the relation meet.'), why: 'Without $0$ the two lines do not meet. Over each $x$ there are two separate points.' },
          { goal: 'Find a class with only one point in a relation that is not étale.', setup: start, check: () => (ok() ? 'the relation is étale.' : list().length === 1 || 'the class has two points.'), why: 'The class of $0$ for $y=\\pm x$. The number of points falls from two to one there, as at a branch point.' },
          { goal: 'Take $y=\\pm x$ on the line without $0$, and find a class with only one point.', setup: start, impossible: true, check: () => (k !== 'sign' ? 'take $y=\\pm x$.' : !hole ? 'take away the point $0$.' : lost() ? 'the point $0$ is not in $U$.' : 'the class has two points.'), why: '$x=-x$ means $2x=0$, so $x=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the point come from the chart?
  lift: {
    height: 300, last: 250,
    desc: 'A parabola with a line at the height t.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'q'; const T = slider(fig, 'as-t', -3, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('as-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), ok = () => lifts(k, T.v);
      function draw() {
        seen1(); T.show(neg(T.v)); fig.clear(); frame(P, 142, 126); const t = T.v, u = 36, v = 11.5, s = Math.sqrt(Math.abs(t)), root = Number.isInteger(s) ? String(s) : `√${Math.abs(t)}`; P.path([[-138, 0], [138, 0]], { stroke: paint('line') }); P.path([[0, -122], [0, 122]], { stroke: paint('line') }); P.path(range(-32, 32).map((i) => /** @type {Pt} */ ([(i / 10) * u, (i / 10) ** 2 * v])), { stroke: paint('blue'), 'stroke-width': 2.6 }); P.dot([0, 0], 5, paint('inset'), { stroke: paint('blue'), 'stroke-width': 1.8 }); P.path([[-138, t * v], [138, t * v]], { stroke: paint('yellow'), 'stroke-width': 2 }); if (t > 0) for (const e of [-1, 1]) P.dot([e * s * u, t * v], 7, paint(ok() ? 'green' : 'pink'));
        const l = lines(fig, 312); l(48, t === 0 ? 't = 0 is not in the quotient' : `x = ${t < 0 ? `±${root === '1' ? '' : root}i` : `±${root}`}`, START); l(82, t === 0 ? '' : ok() ? 't comes from the chart' : 't does not come from the chart', bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { k = 'q'; T.v = -3; };
      const goals = fig.goals({
        state: () => [['q', 'r', 'c'].indexOf(k), T.v],
        targets: [
          { goal: 'Take $\\mathbb R$, and find a point that comes from the chart over $\\mathbb R$, but not over $\\mathbb Q$.', setup: start, check: () => (k !== 'r' ? 'take $\\mathbb R$.' : !ok() ? 'it does not come from the chart.' : !lifts('q', T.v) || 'it also comes from the chart over $\\mathbb Q$.'), why: 'For example $t=2$ with $x=\\sqrt2$. Its square root is real, but not rational.' },
          { goal: 'Let a negative $t$ come from the chart.', setup: start, check: () => (T.v >= 0 ? 'take a negative $t$.' : ok() || 'it does not come from the chart.'), why: 'Over $\\mathbb C$ each number has a square root.' },
          { goal: 'Take $\\mathbb C$, and find a point $t\\ne0$ that does not come from the chart.', setup: start, impossible: true, check: () => (k !== 'c' ? 'take $\\mathbb C$.' : T.v === 0 ? 'take $t\\ne0$.' : 'it comes from the chart.'), why: 'Over a field that is algebraically closed, the points of the quotient are exactly the classes of points of the chart.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the map respect the classes?
  descend: {
    height: 300, last: 250,
    desc: 'Two lines with points: a class above, its images below.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'line'; const A = slider(fig, 'as-m', 1, () => change()), B = slider(fig, 'as-n', 0, () => change()), X = slider(fig, 'as-p', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('as-g', () => k, (/** @type {string} */ v) => { k = v; change(); }), a = () => A.v / 2, b = () => B.v / 4, x = () => X.v / 4, f = (/** @type {number} */ z) => image(k, a(), b(), z), here = () => together(k, a(), b(), x()), ok = () => descends(k, a());
      function draw() {
        seen1(); A.show(frac(A.v, 2).replace('-', '−')); B.show(frac(B.v, 4).replace('-', '−')); X.show(frac(X.v, 4)); fig.clear(); frame(P, 142, 126); const u = 34, top = 62, low = -58; for (const h of [top, low]) { P.path([[-138, h], [138, h]], { stroke: paint('mute') }); for (const i of range(-4, 4)) P.path([[i * u, h - 5], [i * u, h + 5]], { stroke: paint('mute') }); } for (const n of range(-4, 4)) { const p = x() + n, q = f(p); if (Math.abs(p) > 4) continue; const good = whole(q - f(x())), c = n === 0 ? 'yellow' : good ? 'green' : 'pink'; if (Math.abs(q) <= 4.001) { P.path([[p * u, top - 8], [q * u, low + 9]], { stroke: paint(c), 'stroke-width': 1.5, 'stroke-opacity': 0.7 }); P.dot([q * u, low], n === 0 ? 7.5 : 6, paint(c)); } P.dot([p * u, top], n === 0 ? 7.5 : 6, paint(n === 0 ? 'yellow' : 'blue')); } for (const i of [-2, 0, 2]) { P.text([i * u * 0.985, top + 22], neg(i), { ...SMALL, 'font-size': 14 }, 0, 5); P.text([i * u * 0.985, low - 22], neg(i), { ...SMALL, 'font-size': 14 }, 0, 5); }
        const l = lines(fig, 312); l(48, here() ? 'this class goes into one class' : 'this class is torn apart', bold(here() ? 'green' : 'pink')); l(82, ok() ? 'f is a map of the quotient' : 'f is no map of the quotient', BOLD);
      }
      const start = () => { k = 'line'; A.v = 1; B.v = 0; X.v = 1; };
      const goals = fig.goals({
        state: () => [k === 'line' ? 0 : 1, A.v, B.v, X.v],
        targets: [
          { goal: 'Get a map of the quotient with $a=-1$ that sends the class of $0$ to the class of $\\frac12$.', setup: start, check: () => (!ok() ? 'it is no map of the quotient.' : a() !== -1 ? 'take $a=-1$.' : whole(b() - 0.5) || 'it sends $0$ to another class.'), why: '$f(x)=-x+\\frac12$. The value $b=-\\frac12$ gives the same map of the quotient, since the results differ by $1$. From $x+1$ to $x$ the value rises by exactly $1$.' },
          { goal: 'Take $ax^2+b$ with $a\\ne0$, and find a class that goes into one class.', setup: start, check: () => (k !== 'sq' ? 'take $ax^2+b$.' : !A.v ? 'take $a\\ne0$.' : here() || 'this class is torn apart.'), why: 'For example $a=1$ and $x=\\frac12$: the value changes by $2xn+n^2=n+n^2$. For other classes it goes wrong, so it is no map of the quotient.' },
          { goal: 'Take $ax+b$ with $a=\\frac12$, and get a map of the quotient.', setup: start, impossible: true, check: () => (k !== 'line' ? 'take $ax+b$.' : a() !== 0.5 ? 'take $a=\\frac12$.' : 'it is no map of the quotient.'), why: '$f(x+1)-f(x)=\\frac12$ is not a whole number, and $b$ cancels.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can all degrees be positive?
  hironaka: {
    height: 300, last: 250,
    desc: 'Two curves that meet twice, and bars for the degrees of fibers.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 'c', q = 'd'; const L = slider(fig, 'as-l', 2, () => change()), M = slider(fig, 'as-d', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('as-i', () => p, (/** @type {string} */ v) => { p = v; change(); }), seen2 = fig.choice('as-j', () => q, (/** @type {string} */ v) => { q = v; change(); }), Z = () => pieces(p, q, L.v, M.v), low = () => Math.min(...Z().map((z) => z.parts[0])), ok = () => low() > 0;
      function draw() {
        seen1(); seen2(); L.show(String(L.v)); M.show(String(M.v)); fig.clear(); frame(P, 142, 126); const arc = (/** @type {number} */ s, /** @type {string} */ c) => P.path(range(-50, 50).map((i) => /** @type {Pt} */ ([(i / 50) * 118, 74 + s * 30 * (1 - (i / 34) ** 2)])).filter(([, y]) => y > 30 && y < 118), { stroke: paint(c), 'stroke-width': 2.8 }); arc(1, 'blue'); arc(-1, 'yellow'); const e = (34 / 50) * 118; P.dot([-e, 74], 6, paint('ink')); P.dot([e, 74], 6, paint('ink')); P.text([-e - 22, 74], 'P', { ...START, 'font-size': 16 }, 0, 5); P.text([e + 22, 74], 'Q', { ...START, 'font-size': 16 }, 0, 5); P.text([0, 88], 'C', { ...bold('blue'), 'font-size': 16 }, 0, 5); P.text([0, 59], 'D', { ...bold('yellow'), 'font-size': 16 }, 0, 5); P.path([[0, -120], [0, 14]], { stroke: paint('line') }); Z().forEach((z, i) => { const y = -22 - 52 * i, u = 20, [s, r] = z.parts, c = z.broken === 'l' ? 'blue' : 'yellow', o = z.broken === 'l' ? 'yellow' : 'blue', w = Math.abs(s) * u; P.text([-128, y], i ? 'Q' : 'P', { ...START, 'font-size': 16 }, 0, 5); if (s) P.path(corners(s > 0 ? 0 : -w, y - 11, w, 22), { close: 1, fill: wash(s > 0 ? c : 'pink', 50), stroke: paint(s > 0 ? c : 'pink'), 'stroke-width': 1.8 }); P.path(corners(Math.max(0, s * u) + 3, y - 11, r * u - 3, 22), { close: 1, fill: wash(o, 50), stroke: paint(o), 'stroke-width': 1.8 }); });
        const l = lines(fig, 312); Z().forEach((z, i) => l(48 + 22 * i, `at ${i ? 'Q' : 'P'}: ${z.broken} = ${z.parts[0] < 0 ? `(${neg(z.parts[0])})` : z.parts[0]} + ${z.parts[1]}`, bold(z.broken === 'l' ? 'blue' : 'yellow'))); l(104, ok() ? 'all degrees are positive' : low() < 0 ? 'a degree is negative' : 'a degree is 0', bold(ok() ? 'green' : 'pink'));
      }
      const start = () => { p = 'c'; q = 'd'; L.v = 2; M.v = 2; };
      const goals = fig.goals({
        state: () => [p === 'c' ? 0 : 1, q === 'c' ? 0 : 1, L.v, M.v],
        targets: [
          { goal: 'Replace $C$ first at both points, and make all degrees positive.', setup: start, check: () => (p !== 'c' || q !== 'c' ? 'replace $C$ first at both points.' : ok() || 'a degree is not positive.'), why: 'Each pair with $l\\gt m$, for example $3$ and $2$.' },
          { goal: 'Use different orders at $P$ and $Q$, and make the new part at $P$ have the degree $3$.', setup: start, check: () => (p === q ? 'use different orders.' : Z()[0].parts[0] === 3 || `the degree is $${Z()[0].parts[0]}$.`), why: 'For example $l=4$ and $m=1$ with $C$ first at $P$. Then the new part at $Q$ has the degree $-3$.' },
          { goal: 'Use different orders, and make all degrees positive.', setup: start, impossible: true, check: () => (p === q ? 'use different orders.' : 'a degree is not positive.'), why: 'The degrees of the two new parts are $l-m$ and $m-l$. Their sum is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many symmetries does the point have?
  stabilizer: {
    height: 300, last: 250,
    desc: 'A line with a marked point and the points that the group reaches from it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'shift'; const X = slider(fig, 'as-z', 1, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('as-w', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = () => symmetries(k, X.v);
      function draw() {
        seen1(); X.show(neg(X.v)); fig.clear(); frame(P, 142, 126); const u = 38, x = X.v, y = 30; P.path([[-138, y], [138, y]], { stroke: paint('mute') }); for (const i of range(-3, 3)) { P.path([[i * u, y - 5], [i * u, y + 5]], { stroke: paint('mute') }); P.text([i * u, y - 24], neg(i), { ...SMALL, 'font-size': 14 }, 0, 5); } if (k === 'scale' && x) for (const s of [-1, 1]) P.path([[s * 7, y], [s * 138, y]], { stroke: paint('blue'), 'stroke-width': 6 }); if (k === 'scale' && x) P.dot([0, y], 5, paint('inset'), { stroke: paint('blue'), 'stroke-width': 1.8 }); if (k === 'shift') for (const i of range(-3, 3)) P.dot([i * u, y], 6, paint('blue')); if (k === 'sign') P.dot([-x * u, y], 6, paint('blue')); P.dot([x * u, y], 9, paint('yellow')); if (n() > 1) ring(P, [x * u, y], 17, { stroke: paint('pink'), 'stroke-width': 2.6 });
        const l = lines(fig, 312); l(48, `symmetries of the point: ${n() === Infinity ? '∞' : n()}`, bold(n() > 1 ? 'pink' : 'green')); l(82, k === 'shift' ? 'no point has more than one:' : 'the point 0 has more than one:', START); l(104, k === 'shift' ? 'an algebraic space' : k === 'sign' ? 'a Deligne–Mumford stack' : 'an Artin stack', BOLD);
      }
      const start = () => { k = 'shift'; X.v = 1; };
      const goals = fig.goals({
        state: () => [['shift', 'sign', 'scale'].indexOf(k), X.v],
        targets: [
          { goal: 'Find a point with exactly two symmetries.', setup: start, check: () => (n() === 2 || (n() === 1 ? 'it has only the identity.' : 'it has infinitely many.')), why: 'The point $0$ for $x\\mapsto\\pm x$: both maps leave it where it is.' },
          { goal: 'Find a point with infinitely many symmetries.', setup: start, check: () => (n() === Infinity || (n() === 1 ? 'it has only the identity.' : 'it has two.')), why: 'The point $0$ for $x\\mapsto cx$. Each number $c\\ne0$ leaves it where it is.' },
          { goal: 'Take the steps $x\\mapsto x+n$, and find a point with more than one symmetry.', setup: start, impossible: true, check: () => (k !== 'shift' ? 'take $x\\mapsto x+n$.' : 'it has only the identity.'), why: '$x+n=x$ means $n=0$. In characteristic $0$ no step has a fixed point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
