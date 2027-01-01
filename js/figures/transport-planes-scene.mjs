// ABOUTME: The figures of the page on optimal transport: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/transport-planes.mjs for the live figures.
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
/** What one loaf costs from each of two bakeries to each of three shops, and how many loaves they have and want. */
export const COST = [[1, 2, 4], [3, 1, 2]], HAVE = [5, 2], WANT = [3, 3, 1];
/** The cost of a plan. @param {number[][]} p */
export const cost = (p) => p.reduce((s, r, i) => s + r.reduce((t, x, j) => t + x * COST[i][j], 0), 0);
/** Move one loaf around the rectangle of the columns j and k: the first bakery sends one more to j and one less to k. @param {number[][]} p @param {number} j @param {number} k */
export const around = (p, j, k) => p.map((r, i) => r.map((x, c) => x + (c === j ? 1 : c === k ? -1 : 0) * (i ? -1 : 1)));
/** The best prices for the shops, if the bakeries ask 0 and p. @param {number} p */
export const prices = (p) => WANT.map((_, j) => Math.min(COST[0][j], COST[1][j] - p));
/** What the carrier earns with these prices. @param {number} p */
export const earned = (p) => HAVE[1] * p + prices(p).reduce((s, x, j) => s + x * WANT[j], 0);
/** Distances between three equal blocks at 0, 1, 2 and three at s, s + w, s + 2w (w ≥ 0). @param {number} s @param {number} w */
export const distances = (s, w) => { const d = [0, 1, 2].map((i) => Math.abs(s + w * i - i)), at = [0, 1, 2].map((i) => s + w * i); return { one: d.reduce((a, b) => a + b, 0) / 3, two: Math.sqrt(d.reduce((a, b) => a + b * b, 0) / 3), total: 1 - range(-9, 12).reduce((t, x) => t + Math.min([0, 1, 2].filter((y) => y === x).length, at.filter((y) => Math.abs(y - x) < 1e-9).length), 0) / 3 }; };
/** The mean cost |x − Tx|² of x ↦ A R x for the normal distribution, A = diag(a, 1), R the turn by t. @param {number} a @param {number} t */
export const turned = (a, t) => 2 + a * a + 1 - 2 * (a + 1) * Math.cos(t);
/** The density of a normal distribution. @param {number} x @param {number} m @param {number} s */
export const bell = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
/** One step of length τ for the width s of a normal distribution: the minimum of (r − s)²/(2τ) − log r. @param {number} s @param {number} tau */
export const step = (s, tau) => (s + Math.sqrt(s * s + 4 * tau)) / 2;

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
  // What is the cheapest way to deliver?
  plan: {
    height: 300, last: 250,
    desc: 'A table with two rows and three columns of numbers.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const START0 = [[1, 3, 1], [2, 0, 0]]; let p = START0, note = ''; const change = () => { goals.update(); draw(); }; const split = () => WANT.some((_, j) => p[0][j] && p[1][j]); fig.press('ox-m', (/** @type {string} */ v) => { note = ''; if (v === '0') p = START0; else { const q = around(p, +v[0] - 1, +v[1] - 1); if (q.flat().some((x) => x < 0)) note = 'a number would be negative'; else { const d = cost(q) - cost(p); p = q; note = `change of the cost: ${d > 0 ? '+' : ''}${neg(d)}`; } } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); ['A', 'B'].forEach((t, i) => { const y = 30 - 76 * i; P.text([-126, y + 31], t, { ...NUM, 'font-size': 16 }, 0, 5); [0, 1, 2].forEach((j) => { const x = -106 + 64 * j, n = p[i][j]; P.path(corners(x, y, 58, 62), { close: 1, fill: n ? wash('blue', 16 + 14 * n) : 'none', stroke: paint('blue') }); P.text([x + 29, y + 33], String(n), { ...NUM, 'font-size': 20 }, 0, 6); P.text([x + 29, y + 9], `cost ${COST[i][j]}`, { ...SMALL, fill: 'var(--ink)' }, 0, 4); }); P.text([112, y + 31], `= ${HAVE[i]}`, { ...SMALL, 'font-size': 15 }, 0, 5); }); [0, 1, 2].forEach((j) => { P.text([-77 + 64 * j, 108], `shop ${j + 1}`, SMALL, 0, 4); P.text([-77 + 64 * j, -70], `= ${WANT[j]}`, { ...SMALL, 'font-size': 15 }, 0, 5); });
        const l = lines(fig, 312); l(48, `cost of the plan: ${cost(p)}`, bold('yellow')); if (note) l(84, note, START); l(120, split() ? 'a shop has two suppliers' : 'each shop has one supplier', bold(split() ? 'pink' : 'green'));
      }
      const start = () => { p = START0; note = ''; };
      const goals = fig.goals({
        state: () => [...p.flat(), note.length],
        targets: [
          { goal: 'Find the cheapest plan.', setup: start, check: () => (cost(p) === 10 || `the cost is $${cost(p)}$, and there is a cheaper plan.`), why: 'The cost is $10$. Each further move makes the plan more expensive, or a number would be negative. In section 2 we prove that no plan is cheaper.' },
          { goal: 'Find the cheapest plan in which shop $3$ gets everything from $A$.', setup: start, check: () => (!p[0][2] ? 'shop $3$ does not get its bread from $A$.' : cost(p) === 11 || `the cost is $${cost(p)}$, and there is a cheaper one.`), why: 'The cost is $11$. Then $B$ sends both loaves to shop $2$.' },
          { goal: 'Find a plan in which each shop has only one supplier.', setup: start, impossible: true, check: () => (split() ? 'a shop has two suppliers.' : 'done'), why: 'The shops want $3,3,1$ loaves. No choice of shops wants exactly $2$ loaves, so $B$ cannot serve whole shops only.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How much can a carrier earn?
  prices: {
    height: 300, last: 250,
    desc: 'A curve made of straight pieces with a top, a horizontal line and a point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ox-p', 5, () => change()); const change = () => { goals.update(); draw(); }; const p = () => S.v - 4, v = () => earned(p()), q = () => prices(p());
      function draw() {
        S.show(neg(p())); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([40 * (x + 1.5), -74 + 15.5 * y]); P.path([at(-4.7, 0), at(1.7, 0)], { stroke: paint('mute') }); for (const x of range(-4, 1)) P.text([at(x, 0)[0], -94], neg(x), SMALL, 0, 4); P.path([at(-4.7, 10), at(1.7, 10)], { stroke: paint('yellow'), 'stroke-width': 1.8, 'stroke-dasharray': '6 5' }); P.path(range(-4, 1).map((x) => at(x, earned(x))), { stroke: paint('blue'), 'stroke-width': 2.6, fill: 'none' }); P.text(at(-4, 11), 'cost 10', { ...SMALL, fill: paint('yellow') }, 0, 5); P.dot(at(p(), v()), 7, paint('green'));
        const l = lines(fig, 312); l(48, `prices of the shops: ${q().map(neg).join(', ')}`, BOLD); l(84, `the carrier earns ${neg(v())}`, bold('green'));
      }
      const start = () => { S.v = 5; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Let the carrier earn as much as the cheapest plan costs.', setup: start, check: () => (v() === 10 || `the carrier earns $${neg(v())}$.`), why: '$p=-1$, with the prices $1,2,3$ for the shops. So no plan can cost less than $10$.' },
          { goal: 'Find $p$ for which shop $3$ pays $4$.', setup: start, check: () => (q()[2] === 4 || `shop $3$ pays $${neg(q()[2])}$.`), why: '$p\\le-2$. Then only $A$ is as cheap as the carrier for shop $3$. But $B$ gets too much money back, and the carrier earns less.' },
          { goal: 'Let the carrier earn more than $10$.', setup: start, impossible: true, check: () => (v() === 10 ? 'this is exactly $10$.' : `the carrier earns $${neg(v())}$.`), why: 'The offer must not be more expensive than driving oneself, for each loaf. So the sum cannot be larger than the cost of any plan.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far apart are two distributions?
  blocks: {
    height: 300, last: 250,
    desc: 'Three blue blocks above a line and three yellow ones below it, joined by lines.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ox-s', 12, () => change()), T = slider(fig, 'ox-w', 4, () => change()); const change = () => { goals.update(); draw(); }; const s = () => (S.v - 8) / 2, w = () => T.v / 2, d = () => distances(s(), w());
      function draw() {
        S.show(neg(s())); T.show(dec(w(), 1)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => -43 + 19 * (x - 1); P.path([[-136, 24], [136, 24]], { stroke: paint('mute') }); P.path([[-136, -44], [136, -44]], { stroke: paint('mute') }); for (const x of range(-3, 10)) { P.path([[X(x), 21], [X(x), 27]], { stroke: paint('mute') }); P.path([[X(x), -47], [X(x), -41]], { stroke: paint('mute') }); } const many = [0, 1, 2].map((i) => [0, 1, 2].filter((j) => j < i && Math.abs(w() * (i - j)) < 1e-9).length); [0, 1, 2].forEach((i) => { P.path(corners(X(i) - 8, 24, 16, 26), { close: 1, fill: paint('blue'), stroke: 'var(--inset)' }); P.path(corners(X(s() + w() * i) - 8, -70 - 26 * many[i] + (many[i] ? 6 * many[i] : 0), 16, many[i] ? 20 : 26), { close: 1, fill: paint('yellow'), stroke: 'var(--inset)' }); P.path([[X(i), 20], [X(s() + w() * i), -40]], { stroke: paint('green'), 'stroke-width': 2 }); });
        const l = lines(fig, 312), D = d(); l(48, `W₁ = ${dec(D.one, 3)}`, bold('green')); l(72, `W₂ = ${dec(D.two, 3)}`, bold('green')); l(108, `different mass: ${dec(D.total, 3)}`, BOLD);
      }
      const start = () => { S.v = 12; T.v = 4; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find two distributions with no common mass, but $W_1=\\frac12$.', setup: start, check: () => (d().total < 1 - 1e-9 ? 'some mass is at the same place.' : Math.abs(d().one - 0.5) < 1e-9 || `$W_1$ is $${dec(d().one, 3)}$.`), why: 'Move all blocks by $\\frac12$. The common mass says only whether the places are equal, and not how near they are.' },
          { goal: 'Find a different distribution with the same center, and $W_1=\\frac23$.', setup: start, check: () => (Math.abs(s() + w() - 1) > 1e-9 ? 'the center is not at the middle blue block.' : Math.abs(d().one - 2 / 3) < 1e-9 || `$W_1$ is $${dec(d().one, 3)}$.`), why: 'Distance $2$ with the start $-1$, or distance $0$ with the start $1$: all three blocks in the middle.' },
          { goal: 'Find a distribution with $W_2\\lt W_1$.', setup: start, impossible: true, check: () => (Math.abs(d().two - d().one) < 1e-9 ? 'they are equal.' : '$W_2$ is larger.'), why: 'The square of a mean is at most the mean of the squares. So $W_1\\le W_2$ for all distributions.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which map to the ellipse is the cheapest?
  turn: {
    height: 300, last: 250,
    desc: 'A circle of points and an oval, each point joined to its image.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ox-a', 4, () => change()), T = slider(fig, 'ox-t', 4, () => change()); const change = () => { goals.update(); draw(); }; const a = () => 1 + S.v / 2, t = () => (T.v * Math.PI) / 6, c = () => turned(a(), t());
      function draw() {
        S.show(dec(a(), 1)); T.show(`${30 * T.v}°`); fig.clear(); frame(P, 142, 126); axes(P, 134, 116); const u = 40, from = (/** @type {number} */ f) => /** @type {Pt} */ ([u * Math.cos(f), u * Math.sin(f)]), to = (/** @type {number} */ f) => /** @type {Pt} */ ([u * a() * Math.cos(f + t()), u * Math.sin(f + t())]); P.path(range(0, 71).map((i) => to((Math.PI * i) / 36)), { close: 1, fill: wash('yellow', 12), stroke: paint('yellow'), 'stroke-width': 2 }); ring(P, [0, 0], u, { fill: 'none', stroke: paint('blue'), 'stroke-width': 2 }); for (const i of range(0, 11)) { const f = (Math.PI * (2 * i + 1)) / 12, p = from(f), q = to(f); P.path([p, q], { stroke: paint('green'), 'stroke-width': 1.5 }); P.dot(p, 3.6, paint('blue')); P.dot(q, 3.6, paint('yellow')); }
        const l = lines(fig, 312); l(48, `cost: ${dec(c(), 2)}`, bold('green')); l(84, T.v % 12 === 0 ? 'nothing turns' : `first a turn by ${30 * T.v}°`, START);
      }
      const start = () => { S.v = 4; T.v = 4; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Reach the ellipse with $a=2$ at the cost $1$.', setup: start, check: () => (a() !== 2 ? 'this is another ellipse.' : Math.abs(c() - 1) < 1e-9 || `the cost is $${dec(c(), 2)}$.`), why: 'Without a turn. Then each point only moves to the side, by as much as necessary.' },
          { goal: 'Find a map at the cost $4$ that does not change the distribution.', setup: start, check: () => (a() !== 1 ? 'the distribution changes.' : Math.abs(c() - 4) < 1e-9 || `the cost is $${dec(c(), 2)}$.`), why: '$a=1$ and a turn by $90^\\circ$ or $270^\\circ$. It costs something and achieves nothing.' },
          { goal: 'Reach the ellipse with $a=2$ with a turn that is not $0^\\circ$, at the cost $1$ or less.', setup: start, impossible: true, check: () => (a() !== 2 ? 'this is another ellipse.' : T.v % 12 === 0 ? 'there is no turn.' : `the cost is $${dec(c(), 2)}$.`), why: 'The cost is $2+a^2+1-2(a+1)\\cos t$. It is smallest for $\\cos t=1$, and only there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What lies between two distributions?
  between: {
    height: 300, last: 250,
    desc: 'A hump over a line, or two humps.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'ox-u', 3, () => change()); let k = 'm'; const change = () => { goals.update(); draw(); }; const t = () => T.v / 12, f = (/** @type {number} */ x) => (k === 'm' ? (1 - t()) * bell(x, -2, 0.5) + t() * bell(x, 2, 1) : bell(x, -2 + 4 * t(), 0.5 + 0.5 * t())), one = () => k === 'd' || T.v === 0 || T.v === 12, showK = fig.choice('ox-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        T.show(frac(T.v, 12)); showK(); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => 27 * x, Y = (/** @type {number} */ y) => -88 + 230 * y, curve = (/** @type {(x: number) => number} */ g) => range(0, 130).map((i) => /** @type {Pt} */ ([X(-5 + i / 13), Y(g(-5 + i / 13))])); P.path([[-136, -88], [136, -88]], { stroke: paint('mute') }); for (const x of range(-4, 4)) P.text([X(x), -104], neg(x), SMALL, 0, 4); P.path(curve((x) => bell(x, -2, 0.5)), { stroke: paint('blue'), 'stroke-width': 1.6, 'stroke-dasharray': '5 5', fill: 'none' }); P.path(curve((x) => bell(x, 2, 1)), { stroke: paint('blue'), 'stroke-width': 1.6, 'stroke-dasharray': '5 5', fill: 'none' }); P.path([[X(-5), Y(0)], ...curve(f), [X(5), Y(0)]], { close: 1, fill: wash('yellow', 26), stroke: 'none' }); P.path(curve(f), { stroke: paint('yellow'), 'stroke-width': 2.8, fill: 'none' });
        const l = lines(fig, 312); l(48, one() ? 'one hump' : 'two humps', bold('yellow')); l(84, `center: ${dec(-2 + 4 * t(), 2)}`, BOLD);
      }
      const start = () => { T.v = 3; k = 'm'; };
      const goals = fig.goals({
        state: () => [T.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Find a single hump with the center $0$.', setup: start, check: () => (!one() ? 'there are two humps.' : T.v === 6 || `the center is at $${dec(-2 + 4 * t(), 2)}$.`), why: 'Move the mass, with $t=\\frac12$. Every point has then done half of its way.' },
          { goal: 'Mix the two such that both humps have the same height.', setup: start, check: () => (k !== 'm' ? 'the mass is moved and not mixed.' : T.v === 8 || (T.v < 8 ? 'the left hump is higher.' : 'the right hump is higher.')), why: '$t=\\frac23$. The left hump is narrower by the factor $2$, so it needs only half of the mass.' },
          { goal: 'Mix the two such that there is only one hump, and $0\\lt t\\lt1$.', setup: start, impossible: true, check: () => (k !== 'm' ? 'the mass is moved and not mixed.' : T.v % 12 === 0 ? 'take $t$ between $0$ and $1$.' : 'there are two humps.'), why: 'Mixing makes one hump lower and the other one higher. Between them there is almost no mass at any time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can spreading heat be a descent?
  steps: {
    height: 300, last: 250,
    desc: 'Two curves that rise to the right, one smooth and one with corners.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let tau = 2, W = [0.5]; const change = () => { goals.update(); draw(); }; const time = () => tau * (W.length - 1), width = () => W[W.length - 1], exact = (/** @type {number} */ t) => Math.sqrt(0.25 + 2 * t), off = () => Math.abs(width() - exact(time())); let note = ''; const showT = fig.choice('ox-h', () => String(tau), (/** @type {string} */ v) => { tau = +v; W = [0.5]; note = ''; change(); }); fig.press('ox-n', (/** @type {string} */ v) => { note = ''; if (v === '0') W = [0.5]; else if (time() + tau > 4) note = 'the figure ends at the time 4'; else W = [...W, step(width(), tau)]; change(); });
      function draw() {
        showT(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ t, /** @type {number} */ s) => /** @type {Pt} */ ([-118 + 60 * t, -90 + 62 * s]); P.path([at(-0.1, 0), at(4.2, 0)], { stroke: paint('mute') }); P.path([at(0, 0), at(0, 3.3)], { stroke: paint('mute') }); for (const t of range(0, 4)) P.text([at(t, 0)[0], -105], String(t), SMALL, 0, 4); P.path(range(0, 80).map((i) => at(i / 20, exact(i / 20))), { stroke: paint('blue'), 'stroke-width': 2, fill: 'none' }); if (W.length > 1) P.path(W.map((s, i) => at(tau * i, s)), { stroke: paint('yellow'), 'stroke-width': 2, fill: 'none' }); W.forEach((s, i) => P.dot(at(tau * i, s), 4.6, paint('yellow')));
        const l = lines(fig, 312); l(48, `time ${dec(time(), 2)}`, BOLD); l(72, `width of the steps: ${dec(width(), 3)}`, bold('yellow')); l(96, `width of the heat: ${dec(exact(time()), 3)}`, bold('blue')); if (note) l(132, note, START);
      }
      const start = () => { tau = 2; W = [0.5]; note = ''; };
      const goals = fig.goals({
        state: () => [tau, W.length, note.length],
        targets: [
          { goal: 'Reach the time $2$ with an error below $0.1$.', setup: start, check: () => (time() !== 2 ? `the time is $${dec(time(), 2)}$.` : off() < 0.1 || `the error is $${dec(off(), 3)}$.`), why: 'Take $\\tau=\\frac14$ and eight steps. The smaller $\\tau$ is, the better is the result.' },
          { goal: 'Reach a width above $2.5$.', setup: start, check: () => (width() > 2.5 || `the width is $${dec(width(), 3)}$.`), why: 'For example four steps with $\\tau=1$. The steps follow the heat, but too slowly.' },
          { goal: 'Find a step that makes the width smaller.', setup: start, impossible: true, check: () => 'each step makes the width larger.', why: 'For a smaller width the term $-\\log r$ grows, and the distance to the old distribution grows too. So this is never the minimum.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
