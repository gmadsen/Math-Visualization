// ABOUTME: The figures of the page on group schemes: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/torsor-planes.mjs for the live figures.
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
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [Math.abs(a), Math.abs(b)]; while (y) [x, y] = [y, x % y]; return x; };
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
const power = (/** @type {number} */ x, /** @type {number} */ n, /** @type {number} */ m) => range(1, n).reduce((r) => (r * x) % m, 1 % m);
/** The elements of G(Z/m) as remainders: 'a' all of them, 'm' the ones with an inverse, '2' and '3' the solutions of x^2 = 1 and x^3 = 1. @param {string} G @param {number} m */
export const points = (G, m) => range(0, m - 1).filter((x) => (G === 'a' ? true : G === 'm' ? gcd(x, m) === 1 : power(x, +G, m) === 1 % m));
/** The different solutions of x^n = 1 in an algebraically closed field of characteristic p (0 for none), and how often each occurs. @param {number} n @param {number} p */
export const roots = (n, p) => { let q = 1; if (p) while (n % (q * p) === 0) q *= p; return { count: n / q, times: q }; };
/** The coefficients of (x + y)^d in characteristic p (0: the whole numbers). @param {number} d @param {number} p */
export const row = (d, p) => { let r = [1]; for (let i = 0; i < d; i++) r = [1, ...r.slice(1).map((v, j) => v + r[j]), 1]; return r.map((v) => (p ? v % p : v)); };
/** The remainder a^p, and the factor of b ε in (a + b ε)^p, minus what the equation wants: 'c' is x^p = x, 'm' is x^p = 1, 'l' is x^p = 0. True for a solution. @param {string} G @param {number} p @param {number} a @param {number} b */
export const probe = (G, p, a, b) => { const A = power(a, p, p), B = mod(p * power(a, p - 1, p) * b, p); return G === 'c' ? A === a && B === b : A === (G === 'm' ? 1 : 0) && B === 0; };
/** The factor of ε after we put (1, 0) + ε v into x² + y² ('s'), or (1, 1) + ε v into x y ('h'), modulo p. @param {string} C @param {number} p @param {Pt} v */
export const slope = (C, p, v) => { const c = C === 's' ? 2 * v[0] : v[0] + v[1]; return p ? mod(c, p) : c; };
/** The angles of the solutions of x^n = a for a real number a that is not 0. @param {number} n @param {number} a */
export const fibre = (n, a) => range(0, n - 1).map((k) => (2 * Math.PI * k + (a < 0 ? Math.PI : 0)) / n);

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
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // One rule, many groups.
  points: {
    height: 300, last: 250,
    desc: 'All remainders modulo m as boxes. The ones that belong to the group are coloured.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), M = slider(fig, 'gh-m', 5, () => change()); let G = '2'; const change = () => { goals.update(); draw(); }, showG = fig.choice('gh-g', () => G, (/** @type {string} */ v) => { G = v; change(); }), m = () => M.v + 2, L = () => points(G, m());
      function draw() {
        showG(); M.show(String(m())); fig.clear(); frame(P, 142, 126); const on = L(); for (const x of range(0, m() - 1)) { const c = x % 5, r = Math.floor(x / 5), z = /** @type {Pt} */ ([-126 + 52 * c, 60 - 54 * r]), y = on.includes(x); P.path(corners(z[0], z[1], 44, 44), { close: 1, fill: y ? paint('green') : 'var(--inset)', stroke: paint(y ? 'green' : 'mute'), 'stroke-width': 1.6 }); P.text([z[0] + 22, z[1] + 22], String(x), { ...SMALL, fill: y ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); }
        const l = lines(fig, 312); l(48, `the ring of remainders modulo ${m()}`, BOLD); l(84, `the group has ${pts(on.length, 'element')}`, bold('green')); l(108, G === 'a' ? 'operation: x + y' : 'operation: x · y'); l(132, G === 'a' ? 'condition: none' : G === 'm' ? 'condition: x has an inverse' : `condition: x${G === '2' ? '²' : '³'} = 1`);
      }
      const start = () => { M.v = 5; G = '2'; };
      const goals = fig.goals({
        state: () => [m(), G.charCodeAt(0)],
        targets: [
          { goal: 'Take $\\mu_2$, and find a ring in which it has more than two elements.', setup: start, check: () => (G !== '2' ? 'take $\\mu_2$.' : L().length > 2 || `there ${L().length === 1 ? 'is' : 'are'} only $${L().length}$.`), why: 'For example, $1,3,5,7$ all have the square $1$ modulo $8$. In a field $(x-1)(x+1)=0$ leaves only $1$ and $-1$. In a general ring there can be more solutions.' },
          { goal: 'Take $\\mu_3$, and find a ring in which it has three elements.', setup: start, check: () => (G !== '3' ? 'take $\\mu_3$.' : L().length === 3 || `there ${L().length === 1 ? 'is' : 'are'} $${L().length}$.`), why: 'For example, $1,2,4$ modulo $7$. The group with the name $\\mu_3$ has one element over some rings and three over others.' },
          { goal: 'Take $\\mu_2$, and find a ring in which it has exactly three elements.', setup: start, impossible: true, check: () => (G !== '2' ? 'take $\\mu_2$.' : `there ${L().length === 1 ? 'is' : 'are'} $${L().length}$.`), why: 'If $x$ is a solution, then $-x$ is one too, and it is different from $x$ for $m\\gt2$. So the solutions form pairs. For $m=2$ there is only one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many roots of one?
  clock: {
    height: 300, last: 250,
    desc: 'The solutions of an equation x to the n equals one on a circle. The number at each point tells how often it occurs.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'gh-n', 5, () => change()); let p = '0'; const change = () => { goals.update(); draw(); }, showP = fig.choice('gh-p', () => p, (/** @type {string} */ v) => { p = v; change(); }), n = () => N.v + 1, s = () => roots(n(), +p);
      function draw() {
        showP(); N.show(String(n())); fig.clear(); frame(P, 142, 126); const { count, times } = s(), R = 88; ring(P, [0, 0], R, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); for (const k of range(0, count - 1)) { const t = (2 * Math.PI * k) / count, z = /** @type {Pt} */ ([R * Math.cos(t), R * Math.sin(t)]); ring(P, z, 14, { fill: paint(times > 1 ? 'orange' : 'green'), stroke: paint(times > 1 ? 'orange' : 'green'), 'stroke-width': 1.6 }); P.text(z, `${times}×`, { ...SMALL, fill: 'var(--on-accent)', 'text-anchor': 'middle' }, 0, 5); }
        const l = lines(fig, 312); l(48, `characteristic ${p}`, BOLD); l(84, `equation: x to the power ${n()} is 1`); l(108, pts(count, 'solution'), bold(times > 1 ? 'orange' : 'green')); l(132, times > 1 ? `each one occurs ${times} times` : 'each one occurs once'); l(156, `${count} · ${times} = ${n()}`);
      }
      const start = () => { N.v = 5; p = '0'; };
      const goals = fig.goals({
        state: () => [n(), +p],
        targets: [
          { goal: 'Find $n\\ge2$ and a characteristic with only one solution.', setup: start, check: () => (n() < 2 ? 'take $n\\ge2$.' : s().count === 1 || `there are $${s().count}$ solutions.`), why: 'This happens if $n$ is a power of $p$. Then $x^n-1=(x-1)^n$ in characteristic $p$.' },
          { goal: 'Find an example with three solutions, each of which occurs $4$ times.', setup: start, check: () => ((s().count === 3 && s().times === 4) || `${s().count === 1 ? 'there is one solution' : `there are $${s().count}$ solutions`}, and each occurs ${s().times === 1 ? 'once' : `$${s().times}$ times`}.`), why: '$n=12$ in characteristic $2$: $x^{12}-1=(x^3-1)^4$.' },
          { goal: 'Take $n=6$, and find a characteristic in which each solution occurs $6$ times.', setup: start, impossible: true, check: () => (n() !== 6 ? 'take $n=6$.' : `here each solution occurs ${s().times === 1 ? 'once' : `$${s().times}$ times`}.`), why: 'The number of times is always a power of $p$, and $6$ is not a power of a prime.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which powers respect the sum?
  hopf: {
    height: 300, last: 250,
    desc: 'The coefficients of a power of x plus y, in a row of boxes.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'gh-d', 1, () => change()); let p = '0'; const change = () => { goals.update(); draw(); }, showP = fig.choice('gh-q', () => p, (/** @type {string} */ v) => { p = v; change(); }), d = () => D.v + 1, r = () => row(d(), +p), mid = () => r().slice(1, -1).filter((v) => v).length;
      function draw() {
        showP(); D.show(String(d())); fig.clear(); frame(P, 142, 126); const L = r(), s = 40; L.forEach((v, i) => { const c = i % 5, w = Math.floor(i / 5), end = i === 0 || i === L.length - 1, x = -126 + 52 * c, y = 60 - 72 * w; P.path(corners(x, y, s + 4, s), { close: 1, fill: v ? paint(end ? 'yellow' : 'blue') : 'var(--inset)', stroke: paint(v ? (end ? 'yellow' : 'blue') : 'mute'), 'stroke-width': 1.6 }); P.text([x + 22, y + 20], String(v), { ...SMALL, fill: v ? 'var(--on-accent)' : 'var(--ink)', 'text-anchor': 'middle' }, 0, 5); P.text([x + 22, y - 12], `${i}`, { ...SMALL, 'text-anchor': 'middle' }, 0, 4); });
        const l = lines(fig, 312); l(48, `power ${d()}, ${p === '0' ? 'characteristic 0' : `modulo ${p}`}`, BOLD); l(84, 'yellow: the two ends', bold('yellow')); l(108, `other terms: ${mid()}`, bold('blue')); l(144, mid() ? 'not a homomorphism' : 'a homomorphism', bold(mid() ? 'pink' : 'green'));
      }
      const start = () => { D.v = 1; p = '0'; };
      const goals = fig.goals({
        state: () => [d(), +p],
        targets: [
          { goal: 'Find $d\\ge2$ and a characteristic, so that only the two ends stay.', setup: start, check: () => (d() < 2 ? 'take $d\\ge2$.' : !mid() || `there ${mid() === 1 ? 'is one other term' : `are $${mid()}$ other terms`}.`), why: 'This happens if $d$ is a power of $p$: $(x+y)^p=x^p+y^p$ in characteristic $p$. So $x\\mapsto x^p$ is a homomorphism of $\\mathbb G_a$.' },
          { goal: 'Take $p=2$, and find $d\\ge2$ for which no coefficient is $0$.', setup: start, check: () => (p !== '2' ? 'take $p=2$.' : d() < 2 ? 'take $d\\ge2$.' : r().every((v) => v) || 'some coefficients are $0$.'), why: 'For $d=3$ and $d=7$ all are $1$. We write $d$ with the digits $0$ and $1$ to the base $2$. All coefficients are odd if all digits are $1$.' },
          { goal: 'Take characteristic $0$, and find $d\\ge2$ for which only the two ends stay.', setup: start, impossible: true, check: () => (p !== '0' ? 'take characteristic $0$.' : 'the other terms are not $0$.'), why: 'The coefficient of $x^{d-1}y$ is $d$, and this is not $0$. So in characteristic $0$ only the multiples $x\\mapsto cx$ are homomorphisms of $\\mathbb G_a$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two probes for one group.
  probe: {
    height: 300, last: 250,
    desc: 'A square of boxes, one for each a plus b epsilon. The bottom row holds the numbers of the field. Solutions are green.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = '3', G = 'c'; const change = () => { goals.update(); draw(); }, showP = fig.choice('gh-c', () => p, (/** @type {string} */ v) => { p = v; change(); }), showG = fig.choice('gh-k', () => G, (/** @type {string} */ v) => { G = v; change(); }), cells = () => range(0, +p - 1).flatMap((b) => range(0, +p - 1).map((a) => ({ a, b, on: probe(G, +p, a, b) }))), low = () => cells().filter((c) => c.on && !c.b).length, all = () => cells().filter((c) => c.on).length;
      function draw() {
        showP(); showG(); fig.clear(); frame(P, 142, 126); const s = 196 / +p, x0 = -74, y0 = -88; for (const { a, b, on } of cells()) P.path(corners(x0 + a * s + 2, y0 + b * s + 2, s - 4, s - 4), { close: 1, fill: on ? paint('green') : 'var(--inset)', stroke: paint(on ? 'green' : b ? 'mute' : 'yellow'), 'stroke-width': b ? 1.4 : 2.2 }); for (const i of range(0, +p - 1)) { P.text([x0 + (i + 0.5) * s, -106], String(i), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); P.text([x0 - 14, y0 + (i + 0.5) * s], String(i), { ...SMALL, 'text-anchor': 'middle' }, 0, 4); } P.text([134, -114], 'a', SMALL, 0, 0); P.text([-114, y0 + 98], 'b', SMALL, 0, 4);
        const l = lines(fig, 312), e = p === '2' ? 'x²' : p === '3' ? 'x³' : 'x⁵'; l(48, `${e} = ${G === 'c' ? 'x' : G === 'm' ? '1' : '0'}`, BOLD); l(72, `characteristic ${p}`); l(108, `in the field: ${pts(low(), 'solution')}`, bold('yellow')); l(132, `with ε: ${pts(all(), 'solution')}`, bold('green'));
      }
      const start = () => { p = '3'; G = 'c'; };
      const goals = fig.goals({
        state: () => [+p, G.charCodeAt(0)],
        targets: [
          { goal: 'Find a group that has only one element in the field, but more elements with $\\varepsilon$.', setup: start, check: () => (low() > 1 ? `there are $${low()}$ solutions in the field.` : all() > 1), why: '$\\mu_p$ and $\\alpha_p$ look trivial over the field. The probe with $\\varepsilon$ finds $p$ elements: $1+b\\varepsilon$ for $\\mu_p$ and $b\\varepsilon$ for $\\alpha_p$.' },
          { goal: 'Find a group with $5$ elements in the field.', setup: start, check: () => (low() === 5 || `there ${low() === 1 ? 'is' : 'are'} $${low()}$.`), why: 'The equation $x^5=x$ has the solutions $0,1,2,3,4$ in characteristic $5$. With $\\varepsilon$ there are no more. This is the constant group $\\mathbb Z/5$.' },
          { goal: 'Take $\\mu_p$, and find $p$ with a second solution in the field.', setup: start, impossible: true, check: () => (G !== 'm' ? 'take $\\mu_p$.' : 'there is only one solution in the field.'), why: '$x^p-1=(x-1)^p$ in characteristic $p$. In a field this is $0$ only for $x=1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which directions stay on the curve?
  tangent: {
    height: 300, last: 250,
    desc: 'A curve through the neutral element, and an arrow v that can be moved.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let C = 's', p = '0', v = /** @type {Pt} */ ([1, 1]); const change = () => { goals.update(); draw(); }, showC = fig.choice('gh-e', () => C, (/** @type {string} */ x) => { C = x; change(); }), showP = fig.choice('gh-f', () => p, (/** @type {string} */ x) => { p = x; change(); }), s = () => slope(C, +p, v), U = 34, at = () => /** @type {Pt} */ (C === 's' ? [1, 0] : [1, 1]), X = (/** @type {Pt} */ q) => /** @type {Pt} */ ([U * q[0] - 34, U * q[1] - 17]);
      function draw() {
        showC(); showP(); fig.clear(); frame(P, 142, 126); { const [x, y] = X([0, 0]); P.path([[-142, y], [142, y]], { stroke: paint('line') }); P.path([[x, -126], [x, 126]], { stroke: paint('line') }); } if (C === 's') P.path(range(0, 60).map((i) => X([Math.cos((i * Math.PI) / 30), Math.sin((i * Math.PI) / 30)])), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }); else P.path(range(0, 60).map((i) => { const x = 0.26 * (5 / 0.26) ** (i / 60); return X([x, 1 / x]); }).filter((z) => z[0] < 138 && z[1] < 122), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }); const o = X(at()), e = X([at()[0] + v[0], at()[1] + v[1]]); P.path([o, e], { stroke: paint('yellow'), 'stroke-width': 2.6 }); P.dot(o, 5, paint('blue')); const lim = (/** @type {Pt} */ q) => Math.max(...q.map(Math.abs)) <= 2;
        P.drag('v', 'the direction v', e, { step: 1, r: 7, color: paint(s() ? 'pink' : 'green'), ok: () => true, by: (/** @type {Pt} */ d) => { const q = /** @type {Pt} */ ([v[0] + Math.sign(d[0]), v[1] + Math.sign(d[1])]), u = lim(q) ? q : v; return X([at()[0] + u[0], at()[1] + u[1]]); }, say: () => `${v[0]}, ${v[1]}` }, (/** @type {Pt} */ w) => { const q = /** @type {Pt} */ ([Math.round((w[0] + 34) / U - at()[0]) || 0, Math.round((w[1] + 17) / U - at()[1]) || 0]); if (!lim(q) || (q[0] === v[0] && q[1] === v[1])) return; v = q; change(); });
        const l = lines(fig, 312); l(48, C === 's' ? 'x² + y² = 1 at (1, 0)' : 'x · y = 1 at (1, 1)', bold('blue')); l(84, `v = (${neg(v[0])}, ${neg(v[1])})`, bold('yellow')); const m = C === 's' ? 2 * v[0] : v[0] + v[1]; l(108, `left side: 1 ${m < 0 ? '−' : '+'} ${Math.abs(m)} · ε`); l(132, p === '0' ? 'characteristic 0' : `characteristic ${p}`); l(168, s() ? 'v is not allowed' : 'v is allowed', bold(s() ? 'pink' : 'green'));
      }
      const start = () => { C = 's'; p = '0'; v = [1, 1]; };
      const goals = fig.goals({
        state: () => [C.charCodeAt(0), +p, ...v],
        targets: [
          { goal: 'Take the circle in characteristic $0$, and find a direction $v\\ne0$ that is allowed.', setup: start, check: () => (C !== 's' ? 'take the circle.' : p !== '0' ? 'take characteristic $0$.' : !v[0] && !v[1] ? 'this is $v=0$.' : !s() || 'the equation is not satisfied.'), why: 'Only the vertical directions are allowed. They form the usual tangent line of the circle at $(1,0)$.' },
          { goal: 'Take the circle, and find a characteristic in which each direction is allowed.', setup: start, check: () => (C !== 's' ? 'take the circle.' : p === '2' || 'the direction $(1,0)$ is not allowed here.'), why: 'In characteristic $2$ we have $x^2+y^2-1=(x+y+1)^2$. The curve is a doubled line, and its tangent space has the dimension $2$.' },
          { goal: 'Take the curve $xy=1$, and find a characteristic in which each direction is allowed.', setup: start, impossible: true, check: () => (C !== 'h' ? 'take the curve $xy=1$.' : 'the direction $(1,0)$ is not allowed here.'), why: 'The coefficient of $\\varepsilon$ is $v_1+v_2$. For $v=(1,0)$ it is $1$, and $1\\ne0$ in each field. The group $\\mathbb G_m$ has a tangent line in each characteristic.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A group without a first element?
  torsor: {
    height: 300, last: 250,
    desc: 'The solutions of an equation x to the n equals a in the complex plane. Real solutions lie on the horizontal line.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'gh-r', 1, () => change()); let a = '-1'; const change = () => { goals.update(); draw(); }, showA = fig.choice('gh-a', () => a, (/** @type {string} */ x) => { a = x; change(); }), n = () => N.v + 1, L = () => fibre(n(), +a), real = () => L().filter((t) => Math.abs(Math.sin(t)) < 1e-9).length;
      function draw() {
        N.show(String(n())); showA(); fig.clear(); frame(P, 142, 126); const R = +a === 8 || +a === -8 ? 8 ** (1 / n()) : 1, u = n() === 1 ? 14 : 34, C = R * u; P.path([[-138, 0], [138, 0]], { stroke: paint('green'), 'stroke-width': 1.6 }); ring(P, [0, 0], C, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }); L().forEach((t, i) => { const z = /** @type {Pt} */ ([C * Math.cos(t), C * Math.sin(t)]); P.path([[0, 0], z], { stroke: paint('mute'), 'stroke-width': 1 }); P.dot(z, 7, paint(Math.abs(Math.sin(t)) < 1e-9 ? 'green' : 'blue')); });
        const l = lines(fig, 312), up = ['', '', '²', '³', '⁴', '⁵', '⁶'][n()]; l(48, `x${up} = ${neg(+a)}`, BOLD); l(84, `in ℂ: ${pts(n(), 'solution')}`, bold('blue')); l(108, `in ℝ: ${pts(real(), 'solution')}`, bold('green')); l(144, real() ? 'a first element exists' : 'no first element in ℝ', bold(real() ? 'green' : 'pink'));
      }
      const start = () => { N.v = 1; a = '-1'; };
      const goals = fig.goals({
        state: () => [n(), +a],
        targets: [
          { goal: 'Find $n\\ge3$ and $a$ without a real solution.', setup: start, check: () => (n() < 3 ? 'take $n\\ge3$.' : !real() || `there ${real() === 1 ? 'is one real solution' : 'are two real solutions'}.`), why: 'For even $n$ and $a\\lt0$ there is no real solution. The $n$ solutions are still permuted by $\\mu_n$, but none of them is defined over $\\mathbb R$.' },
          { goal: 'Find $n\\ge2$ and $a\\lt0$ with a real solution.', setup: start, check: () => (n() < 2 ? 'take $n\\ge2$.' : +a > 0 ? 'take $a\\lt0$.' : !!real() || 'there is no real solution.'), why: 'For odd $n$ each real number has a real $n$-th root. So each such equation has a first element over $\\mathbb R$.' },
          { goal: 'Take $n=4$, and find $a$ with exactly one real solution.', setup: start, impossible: true, check: () => (n() !== 4 ? 'take $n=4$.' : `there are $${real()}$.`), why: 'If $x$ is a real solution, then $-x$ is another one, because $\\mu_4(\\mathbb R)=\\{1,-1\\}$. The real solutions are either empty or a copy of this group.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
