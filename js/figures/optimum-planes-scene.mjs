// ABOUTME: The figures of the page on combinatorial optimization: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/optimum-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { arrow } from './plane-chart.mjs';
import { bold, lines, mid, near, num, pair, paint, plot, START, tex, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */
/** An inequality a·x ≤ b. @typedef {[number, number, number]} Row */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] * b[0] + a[1] * b[1];
/** The region of the first figure: x₁ + x₂ ≤ 4, x₁ ≤ 3, x₂ ≤ 3 and both numbers at least 0. @type {Row[]} */
export const SHAPE = [[1, 1, 4], [1, 0, 3], [0, 1, 3], [-1, 0, 0], [0, -1, 0]];
export const holds = (/** @type {Row[]} */ A, /** @type {Pt} */ x) => A.every((r) => dot(r, x) <= r[2] + 1e-9);
/** The corners of a bounded region a·x ≤ b in the plane, counterclockwise. @param {Row[]} A @returns {Pt[]} */
export function corners(A) {
  /** @type {Pt[]} */ const out = [];
  A.forEach((r, i) => A.slice(i + 1).forEach((s) => { const d = r[0] * s[1] - r[1] * s[0]; if (Math.abs(d) < 1e-12) return; const z = /** @type {Pt} */ ([(r[2] * s[1] - r[1] * s[2]) / d + 0, (r[0] * s[2] - r[2] * s[0]) / d + 0]); if (holds(A, z) && !out.some((w) => Math.hypot(w[0] - z[0], w[1] - z[1]) < 1e-9)) out.push(z); }));
  const m = out.reduce((s, z) => [s[0] + z[0] / out.length, s[1] + z[1] / out.length], [0, 0]);
  return out.sort((a, b) => Math.atan2(a[1] - m[1], a[0] - m[0]) - Math.atan2(b[1] - m[1], b[0] - m[0]));
}
/** The largest value of c·x on the region. @param {Row[]} A @param {Pt} c */
export const best = (A, c) => Math.max(...corners(A).map((z) => dot(c, z)));

/** What the workshop can make, and the prices that a buyer may offer. @type {Row[]} */
export const MAKE = [[1, 1, 4], [2, 1, 6], [-1, 0, 0], [0, -1, 0]];
/** @type {Row[]} */
export const PRICE = [[-1, -2, -3], [-1, -1, -2], [-1, 0, 0], [0, -1, 0]];
export const income = (/** @type {Pt} */ x) => 3 * x[0] + 2 * x[1], offer = (/** @type {Pt} */ y) => 4 * y[0] + 6 * y[1];

/** The network: edges with their capacities. @type {[string, string, number][]} */
export const NET = [['s', 'a', 3], ['s', 'b', 3], ['a', 'b', 2], ['a', 't', 2], ['b', 't', 2]];
export const value = (/** @type {number[]} */ f) => f[0] + f[1];
/** One more unit along a path of vertices, against an edge it is taken back; null if some edge has no room. @param {number[]} f @param {string} p @returns {number[] | null} */
export function send(f, p) {
  const g = f.slice();
  for (let i = 1; i < p.length; i++) { const k = NET.findIndex(([a, b]) => a + b === p[i - 1] + p[i]), j = NET.findIndex(([a, b]) => b + a === p[i - 1] + p[i]); if (k >= 0) g[k]++; else g[j]--; }
  return g.every((x, i) => x >= 0 && x <= NET[i][2]) ? g : null;
}
/** The capacity of the cut with these vertices on the side of s. @param {string[]} S */
export const cutSize = (S) => NET.reduce((n, [a, b, c]) => n + (S.includes(a) && !S.includes(b) ? c : 0), 0);

export const PAIRS = ['L1R1', 'L1R2', 'L2R1', 'L3R2', 'L4R2', 'L3R3', 'L3R4'];
const ends = (/** @type {string} */ e) => [e.slice(0, 2), e.slice(2)];
export const isMatching = (/** @type {string[]} */ M) => new Set(M.flatMap(ends)).size === 2 * M.length;
/** The edges with no end in C. @param {string[]} C */
export const open = (C) => PAIRS.filter((e) => !ends(e).some((v) => C.includes(v)));

/** Two systems with two numbers on the right side. @type {Record<string, (b: Pt) => Row[]>} */
export const SYSTEM = { good: ([p, q]) => [[1, 1, p], [1, 0, q], [-1, 0, 0], [0, -1, 0]], bad: ([p, q]) => [[1, 1, p], [1, -1, q], [-1, 0, 0], [0, -1, 0]] };
export const whole = (/** @type {Pt} */ z) => z.every((x) => near(x, Math.round(x)));

export const TOWNS = ['AB', 'BC', 'CA', 'AD', 'DE'];
/** Edges whose weights at both ends sum to less than 1. @param {Record<string, number>} w */
export const short = (w) => TOWNS.filter(([a, b]) => w[a] + w[b] < 1 - 1e-9);
export const total = (/** @type {number[]} */ w) => w.reduce((s, x) => s + x, 0);

/** The chance that a random line separates two arrows with the angle t, and what the pair counts in the relaxed problem. @param {number} t */
export const chance = (t) => t / Math.PI, counted = (/** @type {number} */ t) => (1 - Math.cos(t)) / 2;

// ---- figures ----

/** The fill of a chosen vertex: names stay readable on it. @param {string} c */
const on = (c) => `color-mix(in srgb, var(--${c}) 35%, var(--panel))`;
const HALF = ['0', '½', '1'];
const half = (/** @type {number} */ x) => HALF[2 * x];
/** The outline of a round target. @param {Pt} z @param {number} r @returns {Pt[]} */
const round = (z, r) => Array.from({ length: 16 }, (_, i) => /** @type {Pt} */ ([z[0] + r * Math.cos((i * Math.PI) / 8), z[1] + r * Math.sin((i * Math.PI) / 8)]));
const along = (/** @type {Pt} */ p, /** @type {Pt} */ q, /** @type {number} */ t) => /** @type {Pt} */ ([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
/** A panel for a graph, measured in pixels. @param {any} fig @param {number} w @param {number} h */
const board = (fig, w, h) => { const P = fig.plane(145, h / 2 + 15, 1, w / 2, h / 2, true); return { P, frame: () => P.path([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }) }; };
/** A vertex with its name. @param {any} P @param {Pt} z @param {string} s @param {string | null} c its colour if it is chosen */
const vertex = (P, z, s, c, r = 14) => { P.dot(z, r, c ? on(c) : 'var(--panel)', { stroke: c ? paint(c) : 'var(--ink)', 'stroke-width': c ? 4 : 2 }); P.text(z, s, { 'font-weight': 700, fill: 'var(--ink)' }, 0, 5); };
/** The part of a polygon where v·z ≥ m. @param {Pt[]} zs @param {Pt} v @param {number} m @returns {Pt[]} */
const better = (zs, v, m) => zs.flatMap((p, i) => { const q = zs[(i + 1) % zs.length], a = dot(v, p) - m, b = dot(v, q) - m, out = a >= 0 ? [p] : []; if (a * b < 0) out.push(along(p, q, a / (a - b))); return out; });

export const FIGURES = {
  // A linear function on a region with five corners: the part that is better than the chosen point.
  corner: {
    height: 290, last: 190,
    desc: 'A region with five corners in the plane, an arrow for the direction c and a point x with the line of all points of the same value. The part of the region with a larger value is green.',
    draw(fig) {
      const V = view(fig, 145, 140, 52, [2, 2], 2.5), s = [fig.control('co-1', 2), fig.control('co-2', 1)], out = [fig.control('co-1-v'), fig.control('co-2-v')]; /** @type {Pt} */ let x = [1, 1];
      const c = () => /** @type {Pt} */ ([+s[0].value, +s[1].value]), change = () => { goals.update(); draw(); }, ok = () => holds(SHAPE, x), v = () => dot(c(), x), top = () => best(SHAPE, c()), corner = () => corners(SHAPE).some((z) => near(z[0], x[0]) && near(z[1], x[1])), zero = () => c()[0] === 0 && c()[1] === 0; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); out.forEach((o, i) => { o.textContent = num(c()[i]); }); V.frame(); const Z = corners(SHAPE), [a, b] = c();
        V.region(Z, { fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 2.5 }); const G = zero() ? [] : better(Z, c(), v()); if (G.length > 2 && top() > v() + 1e-9) V.region(G, { fill: wash('green', 45), stroke: 'none' });
        if (!zero()) { V.path([[x[0] - 9 * b, x[1] + 9 * a], [x[0] + 9 * b, x[1] - 9 * a]], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }); const n = 0.75 / Math.hypot(a, b); if (V.inside([x[0] + a * n, x[1] + b * n])) V.arrow(x, [a * n, b * n], 'pink'); }
        V.drag('x', 'the point x', x, { step: 0.5, ok: (/** @type {Pt} */ z) => z[0] >= 0 && z[1] >= 0 && z[0] <= 4 && z[1] <= 4 }, (/** @type {Pt} */ z) => { x = z; change(); });
        V.small([4.5, 0], 'x_1', -14, -6); V.small([0, 4.5], 'x_2', 14, 15);
        const l = lines(fig, 312); l(46, `direction c = ${pair(c())}`, bold('pink')); l(82, `point x = ${pair(x)}`, bold('yellow')); l(106, ok() ? 'x is allowed' : 'x is not allowed', bold(ok() ? 'blue' : 'pink')); l(142, `value c · x = ${num(v())}`); l(178, zero() ? 'every point has the value 0' : top() > v() + 1e-9 ? 'green: better points' : 'no allowed point is better', bold('green'));
      }
      const start = (/** @type {number} */ p, /** @type {number} */ q) => () => { x = [1, 1]; s[0].value = p; s[1].value = q; }, not = 'the point is not allowed.', none = 'the direction is $0$.';
      const goals = fig.goals({
        state: () => [x, c()],
        targets: [
          { goal: 'Take the direction $c=(2,1)$. Find the best allowed point.', setup: start(2, 1), check: () => (c()[0] !== 2 || c()[1] !== 1 ? 'this is another direction.' : !ok() ? not : near(v(), top()) || 'there are better points.'), hint: 'Move the point until nothing green is left.', why: 'The point $(3,1)$ has the value $7$. The dashed line touches the region there and nowhere else.' },
          { goal: 'Find a direction $c\\ne0$ and a point that is not a corner, such that no allowed point is better.', setup: start(2, 1), check: () => (zero() ? none : !ok() ? not : corner() ? 'the point is a corner.' : near(v(), top()) || 'there are better points.'), hint: 'The dashed line must lie on a side of the region.', why: 'If the dashed line lies on a side, then all points of this side are equally good. The two corners at its ends are among them.' },
          { goal: 'Find a direction $c\\ne0$ and an allowed point that is not a corner, such that all other allowed points are worse.', setup: start(1, 0), impossible: true, check: () => (zero() ? none : !ok() ? not : corner() ? 'the point is a corner.' : top() > v() + 1e-9 ? 'there are better points.' : corners(SHAPE).filter((z) => near(dot(c(), z), top())).length < 2 || 'other points are equally good.'), why: 'A point that is not a corner is the middle of a short segment in the region. If one end of the segment is worse, the other end is better. If no end is better, both have the same value.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What a workshop can make, and prices for its supplies.
  prices: {
    height: 324,
    desc: 'On the left the amounts x that a workshop can make, on the right the prices y that are high enough. Below, the income for x and the cost of all supplies at the prices y.',
    draw(fig) {
      const X = view(fig, 135, 118, 46, [2, 2], 2.4, 2.4), Y = view(fig, 435, 118, 46, [2, 2], 2.4, 2.4); let x = /** @type {Pt} */ ([1, 1]), y = /** @type {Pt} */ ([3, 2]); const change = () => { goals.update(); draw(); };
      const okx = () => holds(MAKE, x), oky = () => holds(PRICE, y), box = (/** @type {Pt} */ z) => z[0] >= 0 && z[1] >= 0 && z[0] <= 4 && z[1] <= 4;
      function draw() {
        fig.clear(); X.frame(); Y.frame(); X.region(corners(MAKE), { fill: wash('blue', 16), stroke: paint('blue'), 'stroke-width': 2.5 }); Y.region([[0, 2], [1, 1], [3, 0], [4.4, 0], [4.4, 4.4], [0, 4.4]], { fill: wash('violet', 13), stroke: 'none' }); Y.path([[0, 4.4], [0, 2], [1, 1], [3, 0], [4.4, 0]], { stroke: paint('violet'), 'stroke-width': 2.5 });
        X.drag('x', 'the amounts x', x, { c: 'yellow', step: 0.5, ok: box }, (/** @type {Pt} */ z) => { x = z; change(); }); Y.drag('y', 'the prices y', y, { c: 'green', step: 0.5, ok: box }, (/** @type {Pt} */ z) => { y = z; change(); });
        X.small([4.4, 0], 'x_1', -13, -6); X.small([0, 4.4], 'x_2', 24, 15); Y.small([4.4, 0], 'y_1', -13, -6); Y.small([0, 4.4], 'y_2', 14, 15);
        fig.write(290, 258, `x = ${pair(x)}: ` + (okx() ? `income ${num(income(x))}` : 'not enough supplies'), mid(okx() ? 'yellow' : 'pink')); fig.write(290, 282, `y = ${pair(y)}: ` + (oky() ? `all supplies cost ${num(offer(y))}` : 'the prices are too low'), mid(oky() ? 'green' : 'pink')); fig.write(290, 306, okx() && oky() ? `difference ${num(offer(y) - income(x))}` : 'no difference to compare', mid('blue'));
      }
      const setup = () => { x = [1, 1]; y = [3, 2]; }, wrong = () => (!okx() ? 'the supplies are not enough for $x$.' : !oky() ? 'the prices are too low.' : '');
      const goals = fig.goals({
        state: () => [x, y],
        targets: [
          { goal: 'Find prices that prove that no plan brings more than $12$.', setup, check: () => (!oky() ? 'the prices are too low.' : offer(y) < 12 + 1e-9 || `they prove the bound $${tex(offer(y))}$.`), hint: 'Go down to the border of the region on the right.', why: 'All supplies cost at most $12$ at these prices, and each product is worth at most the supplies that it needs. So no plan can bring more than $12$.' },
          { goal: 'Find a plan $x$ and prices $y$ with the difference $0$.', setup, check: () => wrong() || near(offer(y), income(x)) || `the difference is $${tex(offer(y) - income(x))}$.`, hint: 'Look at the corners of both regions.', why: 'The plan $(2,2)$ brings $10$, and the prices $(1,1)$ prove that nothing brings more. So this plan is the best one, and these prices give the best bound.' },
          { goal: 'Find an allowed plan and allowed prices with a negative difference.', setup, impossible: true, check: () => wrong() || offer(y) < income(x) - 1e-9 || `the difference is $${tex(offer(y) - income(x))}$.`, why: 'Each product brings at most what its supplies cost, and the plan uses at most all supplies. So the income is never larger than the cost of all supplies.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A flow in a small network, and a cut.
  flow: {
    height: 290, last: 238,
    desc: 'A network with the vertices s, a, b and t. Each arrow shows how much flows through it and how much it can carry. The arrows that leave the chosen side of a cut are pink.',
    draw(fig) {
      const { P, frame } = board(fig, 264, 250), AT = /** @type {Record<string, Pt>} */ ({ s: [-105, 0], a: [0, 85], b: [0, -85], t: [105, 0] }); let f = [3, 0, 2, 1, 2], S = ['s'], said = ''; const change = () => { goals.update(); draw(); };
      fig.press('fl-p', (/** @type {string} */ p) => { if (p === 'none') { f = f.map(() => 0); said = 'the network is empty'; } else { const g = send(f, p); said = g ? `one more unit: ${[...p].join(' ')}` : `no room on ${[...p].join(' ')}`; f = g ?? f; } change(); });
      const flip = (/** @type {string} */ v) => () => { S = S.includes(v) ? S.filter((w) => w !== v) : [...S, v].sort(); said = ''; change(); }, name = () => ['s', ...S.filter((v) => v !== 's')].join(', ');
      function draw() {
        fig.clear(); frame();
        NET.forEach(([a, b, c], i) => { const p = AT[a], q = AT[b], n = Math.hypot(q[0] - p[0], q[1] - p[1]), out = S.includes(a) && !S.includes(b), z = along(p, q, 17 / n), e = along(p, q, 1 - 18 / n); arrow(P, z, [e[0] - z[0], e[1] - z[1]], paint(out ? 'pink' : f[i] ? 'blue' : 'mute'), undefined, 1.5 + 1.8 * f[i]); const m = along(p, q, 0.5), o = a === 'a' && b === 'b' ? [24, 0] : [Math.sign(m[0]) * 20, Math.sign(m[1]) * 14]; P.text([m[0] + o[0], m[1] + o[1]], `${f[i]} / ${c}`, { 'font-weight': 700, fill: 'var(--ink)' }, 0, 5); });
        for (const v of ['s', 'a', 'b', 't']) vertex(P, AT[v], v, S.includes(v) ? 'yellow' : null); for (const v of ['a', 'b']) P.tap(v, `vertex ${v}, ${S.includes(v) ? 'on the side of s' : 'on the side of t'}`, S.includes(v), round(AT[v], 22), flip(v));
        const l = lines(fig, 312); l(46, `flow from s to t: ${value(f)}`, bold('blue')); l(70, said); l(118, 'the side of s (yellow):'); l(142, name(), bold('yellow')); l(178, 'arrows that leave it (pink)'); l(202, `can carry ${cutSize(S)}`, bold('pink')); l(226, 'tap a or b to change the side');
      }
      const setup = () => { f = [3, 0, 2, 1, 2]; S = ['s']; said = ''; };
      const goals = fig.goals({
        state: () => [f, S],
        targets: [
          { goal: 'The flow is $3$, and each path along the arrows is full. Make the flow $4$.', setup, check: () => value(f) === 4 || `the flow is $${value(f)}$.`, hint: 'One button goes from $b$ to $a$, against the arrow. It takes one unit back there.', why: 'The path $s,b,a,t$ takes one unit away from the arrow from $a$ to $b$ and sends it to $t$ directly. The flow into and out of $a$ and $b$ stays balanced.' },
          { goal: 'Find a side of $s$ such that the arrows that leave it can carry only $4$.', setup, check: () => cutSize(S) === 4 || `they can carry $${cutSize(S)}$.`, hint: 'Which arrows are the narrow place of the network?', why: 'Everything that reaches $t$ comes from $a$ or $b$ through the last two arrows, and they can carry $2+2$.' },
          { goal: 'Make the flow $5$.', setup, impossible: true, check: () => value(f) === 5 || `the flow is $${value(f)}$.`, why: 'The arrows from $\\{s,a,b\\}$ to $t$ can carry only $4$. All that flows from $s$ to $t$ must pass there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Edges without common ends, and vertices that meet all edges.
  match: {
    height: 300, last: 226,
    desc: 'A graph with four vertices on the left, four on the right and seven edges. Edges can be chosen with the round marks on them, and vertices by tapping them.',
    draw(fig) {
      const { P, frame } = board(fig, 264, 262), AT = (/** @type {string} */ v) => /** @type {Pt} */ ([v[0] === 'L' ? -105 : 105, 90 - 60 * (+v[1] - 1)]), SPOT = /** @type {Record<string, number>} */ ({ L1R1: 0.6, L1R2: 0.27, L2R1: 0.27, L3R2: 0.68, L4R2: 0.22, L3R3: 0.75, L3R4: 0.6 }); let M = ['L1R1', 'L3R2'], C = /** @type {string[]} */ ([]); const change = () => { goals.update(); draw(); }, flip = (/** @type {string[]} */ A, /** @type {string} */ v) => (A.includes(v) ? A.filter((w) => w !== v) : [...A, v].sort());
      function draw() {
        fig.clear(); frame(); const free = open(C), twice = (/** @type {string} */ v) => M.filter((e) => ends(e).includes(v)).length > 1;
        for (const e of PAIRS) { const [p, q] = ends(e).map(AT), on = M.includes(e); P.path([p, q], { stroke: paint(on ? 'yellow' : free.includes(e) ? 'mute' : 'blue'), 'stroke-width': on ? 5 : 2 }); }
        for (const e of PAIRS) { const [p, q] = ends(e).map(AT), z = along(p, q, SPOT[e]), on = M.includes(e); P.dot(z, 7, on ? paint('yellow') : 'var(--panel)', { stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': 2 }); P.tap(e, `edge from ${e.slice(0, 2)} to ${e.slice(2)}`, on, round(z, 15), () => { M = flip(M, e); change(); }); }
        for (const v of ['L1', 'L2', 'L3', 'L4', 'R1', 'R2', 'R3', 'R4']) { if (twice(v)) P.ring(AT(v), 19, { stroke: paint('pink'), 'stroke-width': 3 }); vertex(P, AT(v), v, C.includes(v) ? 'blue' : null); P.tap(v, `vertex ${v}`, C.includes(v), round(AT(v), 19), () => { C = flip(C, v); change(); }); }
        const l = lines(fig, 312), g = isMatching(M); l(46, `edges chosen (yellow): ${M.length}`, bold('yellow')); l(70, g ? 'no two have a common end' : 'two of them have a common end', g ? START : bold('pink')); l(130, `vertices chosen (blue): ${C.length}`, bold('blue')); l(154, free.length ? `edges without a chosen end: ${free.length}` : 'every edge has a chosen end', free.length ? START : bold('green'));
      }
      const setup = () => { M = ['L1R1', 'L3R2']; C = []; }, pairs = () => (isMatching(M) ? '' : 'two of the chosen edges have a common end.');
      const goals = fig.goals({
        state: () => [M, C],
        targets: [
          { goal: 'Choose $3$ edges such that no two of them have a common end.', setup, check: () => pairs() || M.length === 3 || `there are $${M.length}$ edges.`, hint: 'No edge can be added to the two at the start. First give up one of them. $L_4$ has only one edge.', why: 'For example $L_1R_1$, $L_4R_2$ and $L_3R_3$. The choice at the start was not a mistake that one sees at once, but it blocked a third edge.' },
          { goal: 'Choose edges without common ends, and as many vertices, such that every edge has a chosen vertex as an end.', setup, check: () => pairs() || (open(C).length ? `$${open(C).length}$ edges have no chosen end.` : M.length === C.length || `there are $${M.length}$ edges and $${C.length}$ vertices.`), hint: 'Choose vertices with many edges.', why: 'With $R_1$, $R_2$ and $L_3$ every edge has a chosen end. So three edges are the best, and three vertices are too: each side proves it for the other one.' },
          { goal: 'Choose $4$ edges such that no two of them have a common end.', setup, impossible: true, check: () => pairs() || M.length === 4 || `there are $${M.length}$ edges.`, why: 'Every edge ends at $R_1$, $R_2$ or $L_3$. Among four edges two would share one of these three vertices.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Corners with whole and with broken coordinates.
  whole: {
    height: 290, last: 214,
    desc: 'The region of a system of inequalities with two numbers on the right side. Its corners are yellow if both coordinates are whole numbers and pink if not.',
    draw(fig) {
      const V = view(fig, 145, 140, 44, [2.4, 2.4], 3, 2.9), s = [fig.control('wh-1', 4), fig.control('wh-2', 1)], out = [fig.control('wh-1-v'), fig.control('wh-2-v')]; let k = 'bad'; const b = () => /** @type {Pt} */ ([+s[0].value, +s[1].value]), change = () => { goals.update(); draw(); }, show = fig.choice('wh-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), Z = () => corners(SYSTEM[k](b())), odd = () => Z().filter((z) => !whole(z)), real = () => best(SYSTEM[k](b()), [1, 0]); for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); out.forEach((o, i) => { o.textContent = num(b()[i]); }); V.frame(); V.region(Z(), { fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 2.5 });
        for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) if (holds(SYSTEM[k](b()), [i, j])) V.dot([i, j], 4, 'blue'); for (const z of Z()) V.dot(z, 7, whole(z) ? 'yellow' : 'pink');
        V.small([5.4, 0], 'x_1', -14, 18); V.small([0, 5.3], 'x_2', -13, 15); const l = lines(fig, 312), n = odd().length;
        l(46, `corners: ${Z().length}`, bold('yellow')); l(70, n ? `not whole: ${odd().map((z) => pair(z)).join(', ')}` : 'all of them are whole', n ? bold('pink') : START); l(118, 'largest x_1'); l(142, `with real numbers: ${num(real())}`); l(166, `with whole numbers: ${num(Math.floor(real() + 1e-9))}`);
      }
      const start = (/** @type {string} */ x, /** @type {number} */ p, /** @type {number} */ q) => () => { k = x; s[0].value = p; s[1].value = q; }, first = 'this is the second system.', second = 'this is the first system.';
      const goals = fig.goals({
        state: () => [k, b()],
        targets: [
          { goal: 'Take the second system. Make all corners whole.', setup: start('bad', 4, 1), check: () => (k !== 'bad' ? second : !odd().length || 'one corner is not whole.'), hint: 'Change one of the numbers by $1$.', why: 'The two lines meet at $x_1=\\frac{b_1+b_2}2$. This is whole if $b_1+b_2$ is even. For $b_2\\ge b_1$ they do not meet inside at all.' },
          { goal: 'Take the second system. Make the largest $x_1$ with real numbers different from the largest $x_1$ with whole numbers.', setup: start('bad', 4, 2), check: () => (k !== 'bad' ? second : !near(real(), Math.floor(real() + 1e-9)) || 'both are the same.'), hint: 'The best corner must not be whole.', why: 'The best corner has $x_1=\\frac{b_1+b_2}2$ with an odd sum. To allow only whole numbers costs $\\frac12$ here.' },
          { goal: 'Take the first system. Make a corner that is not whole.', setup: start('good', 4, 2), impossible: true, check: () => (k !== 'good' ? first : odd().length > 0 || 'all corners are whole.'), why: 'To find a corner we solve two of the equations. For this system we only add and subtract, and never divide by $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Weights on the edges of a cycle with five vertices.
  cycle: {
    height: 290, last: 202,
    desc: 'A cycle with five vertices. Each edge has the weight 0, one half or 1, and each vertex shows the sum of the weights of its two edges.',
    draw(fig) {
      const { P, frame } = board(fig, 264, 250), AT = Array.from({ length: 5 }, (_, i) => /** @type {Pt} */ ([95 * Math.sin((i * 2 * Math.PI) / 5), 95 * Math.cos((i * 2 * Math.PI) / 5) - 8])); let w = [1, 0, 0, 0, 0]; const change = () => { goals.update(); draw(); }, sum = (/** @type {number} */ i) => w[i] + w[(i + 4) % 5], broken = () => AT.filter((_, i) => sum(i) > 1).length;
      function draw() {
        fig.clear(); frame(); w.forEach((x, i) => P.path([AT[i], AT[(i + 1) % 5]], { stroke: paint(x ? 'yellow' : 'mute'), 'stroke-width': 2 + 5 * x }));
        w.forEach((x, i) => { const z = along(AT[i], AT[(i + 1) % 5], 0.5); P.dot(z, 13, x === 1 ? on('yellow') : 'var(--panel)', { stroke: paint(x ? 'yellow' : 'mute'), 'stroke-width': 2 }); P.text(z, half(x), { 'font-weight': 700, fill: 'var(--ink)' }, 0, 5); P.tap('e' + (i + 1), `edge ${i + 1}, weight ${half(x)}`, null, round(z, 21), () => { w = w.map((y, j) => (j === i ? (y + 0.5) % 1.5 : y)); change(); }); });
        AT.forEach((z, i) => { P.dot(z, 14, 'var(--inset)', { stroke: paint(sum(i) > 1 ? 'pink' : 'blue'), 'stroke-width': 2.5 }); P.text(z, num(sum(i)), { 'font-size': 13, 'font-weight': 700, fill: 'var(--ink)' }, 0, 5); });
        const l = lines(fig, 312); l(46, `sum of all weights: ${num(total(w))}`, bold('yellow')); l(94, 'sum at a vertex (in the circles)'); l(118, broken() ? `larger than 1 at ${broken()} ${broken() > 1 ? 'vertices' : 'vertex'}` : 'at most 1 at every vertex', bold(broken() ? 'pink' : 'blue')); l(166, 'tap a weight to change it');
      }
      const setup = () => { w = [1, 0, 0, 0, 0]; }, rule = () => (broken() ? 'at some vertex the sum is larger than $1$.' : ''), parts = () => w.some((x) => x === 0.5), now = () => `the sum of all weights is $${tex(total(w))}$.`;
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Use only the weights $0$ and $1$. Make the sum of all weights $2$, with at most $1$ at every vertex.', setup, check: () => (parts() ? 'some weight is $\\frac12$.' : rule() || total(w) === 2 || now()), hint: 'The two edges must not have a common end.', why: 'The edges with the weight $1$ form a matching with two edges.' },
          { goal: 'Make the sum of all weights larger than $2$, with at most $1$ at every vertex.', setup, check: () => rule() || total(w) > 2 || now(), hint: 'The weight $\\frac12$ is allowed.', why: 'The weight $\\frac12$ on each edge gives the sum $\\frac52$, and each vertex has exactly $1$.' },
          { goal: 'Do the same with the weights $0$ and $1$ only.', setup, impossible: true, check: () => (parts() ? 'some weight is $\\frac12$.' : rule() || total(w) > 2 || now()), why: 'Three edges without common ends would need six vertices, and the cycle has only five.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Weights on the vertices such that every edge gets at least 1, and the rounded weights.
  cover: {
    height: 290, last: 238,
    desc: 'A graph with the vertices A to E and five edges. Each vertex has the weight 0, one half or 1. Edges with a sum below 1 are pink. The vertices with at least one half have a green ring.',
    draw(fig) {
      const { P, frame } = board(fig, 264, 250), AT = /** @type {Record<string, Pt>} */ ({ A: [0, 15], B: [-92, 82], C: [-92, -52], D: [92, 15], E: [92, -75] }), K = Object.keys(AT); let w = /** @type {Record<string, number>} */ ({ A: 0, B: 0, C: 0, D: 1, E: 1 }); const change = () => { goals.update(); draw(); }, T = () => total(K.map((k) => w[k])), R = () => K.filter((k) => w[k] >= 0.5).length;
      function draw() {
        fig.clear(); frame(); const S = short(w); for (const e of TOWNS) P.path([AT[e[0]], AT[e[1]]], { stroke: paint(S.includes(e) ? 'pink' : 'blue'), 'stroke-width': S.includes(e) ? 3 : 2.5, ...(S.includes(e) ? { 'stroke-dasharray': '7 5' } : {}) });
        for (const k of K) { if (w[k] >= 0.5) P.ring(AT[k], 21, { stroke: paint('green'), 'stroke-width': 3 }); P.dot(AT[k], 16, w[k] === 1 ? on('yellow') : 'var(--panel)', { stroke: paint(w[k] ? 'yellow' : 'mute'), 'stroke-width': 2.5 }); P.text(AT[k], half(w[k]), { 'font-weight': 700, fill: 'var(--ink)' }, 0, 5); P.text(AT[k], k, { 'font-weight': 700, fill: 'var(--ink)' }, 0, k === 'E' || k === 'C' ? 38 : -26); P.tap(k, `vertex ${k}, weight ${half(w[k])}`, null, round(AT[k], 22), () => { w = { ...w, [k]: (w[k] + 0.5) % 1.5 }; change(); }); }
        const l = lines(fig, 312); l(46, `sum of all weights: ${num(T())}`, bold('yellow')); l(82, S.length ? `edges with less than 1: ${S.length}` : 'every edge has at least 1', bold(S.length ? 'pink' : 'blue')); l(130, 'rounded: weights from ½ on'); l(154, `become 1 (green): ${R()} ${R() === 1 ? 'vertex' : 'vertices'}`, bold('green')); l(202, 'tap a vertex to change it');
      }
      const setup = () => { w = { A: 0, B: 0, C: 0, D: 1, E: 1 }; }, rule = () => (short(w).length ? 'some edge has less than $1$.' : ''), now = () => `the sum of all weights is $${tex(T())}$.`;
      const goals = fig.goals({
        state: () => K.map((k) => w[k]),
        targets: [
          { goal: 'Use only $0$ and $1$. Give every edge at least $1$, with the sum $3$ of all weights.', setup, check: () => (K.some((k) => w[k] === 0.5) ? 'some weight is $\\frac12$.' : rule() || T() === 3 || now()), hint: 'The triangle needs two of its vertices. Which one also has a third edge?', why: 'For example $A$, $B$ and $D$. The triangle needs two vertices, and the edge $DE$ needs one more. So $3$ is the smallest number.' },
          { goal: 'Give every edge at least $1$, with a sum of all weights below $3$.', setup, check: () => rule() || T() < 3 || now(), hint: 'The weight $\\frac12$ is allowed. Where does it save something?', why: 'The triangle with $\\frac12$ at each vertex needs only $\\frac32$, and the edge $DE$ needs $1$ more. The sum is $\\frac52$.' },
          { goal: 'Give every edge at least $1$, such that the rounded weights have more than twice the sum.', setup, impossible: true, check: () => rule() || R() > 2 * T() + 1e-9 || `the rounded sum is $${R()}$, and the sum is $${tex(T())}$.`, why: 'Rounding changes a weight of at least $\\frac12$ to $1$. So each weight at most doubles, and the small ones become $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two unit arrows cut apart by a random line: the chance against the number in the relaxed problem.
  angle: {
    height: 324,
    desc: 'On the left two arrows of length 1 with an angle between them. The lines through the centre in the pink sectors separate them. On the right two curves over the angle: the chance of separation, a straight line, and the number that the pair counts.',
    draw(fig) {
      const V = view(fig, 125, 118, 88, [0, 0], 1.2), C = plot(fig, 422, 118, 300, 211, [0, 180], [-0.06, 1.12]), s = fig.control('an-t', 60 / 5), out = fig.control('an-t-v'), D = () => 5 * +s.value, t = () => (D() * Math.PI) / 180, change = () => { goals.update(); draw(); }, r = () => chance(t()) / counted(t()); s.addEventListener('input', change);
      const at = (/** @type {number} */ a, k = 1) => /** @type {Pt} */ ([k * Math.cos(a), k * Math.sin(a)]), arc = (/** @type {number} */ a, /** @type {number} */ b, n = 40) => Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n));
      function draw() {
        fig.clear(); out.textContent = `${D()}°`; V.frame(2); V.region([[0, 0], ...arc(0, t())], { fill: wash('pink', 30), stroke: 'none' }); V.region([[0, 0], ...arc(Math.PI, Math.PI + t())], { fill: wash('pink', 30), stroke: 'none' }); V.path(arc(0, 2 * Math.PI, 90), { stroke: paint('mute'), 'stroke-width': 1.2 }); V.arrow([0, 0], [1, 0], 'yellow'); V.arrow([0, 0], at(t()), 'green');
        C.frame([0, 45, 90, 135, 180], [0.5, 1]); C.graph((x) => x / 180, { stroke: paint('pink'), 'stroke-width': 2.5 }); C.graph((x) => counted((x * Math.PI) / 180), { stroke: paint('blue'), 'stroke-width': 2.5 }); C.dot([D(), chance(t())], 6, paint('pink')); C.dot([D(), counted(t())], 6, paint('blue')); C.names('angle', '', [0.5, 1]);
        fig.write(290, 258, `chance of a separation: ${num(chance(t()), 3)}`, mid('pink')); fig.write(290, 282, `the pair counts: ${num(counted(t()), 3)}`, mid('blue')); fig.write(290, 306, `chance : count = ${num(r(), 4)}`);
      }
      const setup = () => { s.value = 12; }, now = () => `the quotient is $${tex(r(), 4)}$.`;
      const goals = fig.goals({
        state: () => D(),
        targets: [
          { goal: 'Find an angle below $180°$ for which the chance is exactly what the pair counts.', setup, check: () => (D() === 180 ? 'the angle is $180°$.' : near(r(), 1) || now()), hint: 'The two curves meet there.', why: 'At $90°$ both are $\\frac12$. Below $90°$ the chance is larger, above $90°$ it is smaller.' },
          { goal: 'Make the quotient smaller than $0.88$.', setup, check: () => r() < 0.88 || now(), hint: 'The quotient is smallest a little below $135°$, not where the curves are farthest apart.', why: 'Near $134°$ the chance is only about $0.8786$ of what the pair counts. This is the worst angle.' },
          { goal: 'Make the quotient smaller than $0.87$.', setup, impossible: true, check: () => r() < 0.87 || now(), why: 'The smallest quotient over all angles is $0.8785\\ldots$ So every pair keeps on average more than $87\\%$ of its count.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
