// ABOUTME: The figures of the page on optimal control: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/steering-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, curve, lines, mid, near, num, pair, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The states (place, speed) of a car after each push: first the speed moves the car, then the push changes the speed. @param {Pt} z @param {number[]} u @returns {Pt[]} */
export function drive(z, u) { const out = [z]; for (const p of u) { const [x, v] = out[out.length - 1]; out.push([x + v, v + p]); } return out; }
const PUSHES = [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((c) => [a, b, c])));
/** What three pushes can do from z: 2 for the place 0 at rest, 1 for the place 0 with some speed only, 0 for neither. @param {Pt} z */
export const reach = (z) => Math.max(...PUSHES.map((u) => { const [x, v] = drive(z, u)[3]; return x ? 0 : v ? 1 : 2; }));
/** The cost ½∫(x² + x'²) from 0 to 1 plus s/2 times the square of the end, for the path that solves x'' = x from 1 to e, plus b sin(πt). @param {number} e @param {number} b @param {number} s */
export function toll(e, b, s) { const c = (e - Math.cosh(1)) / Math.sinh(1); return (e * (Math.sinh(1) + c * Math.cosh(1)) - c) / 2 + (b * b * (Math.PI ** 2 + 1)) / 4 + (s * e * e) / 2; }
export const bend = (/** @type {number} */ e, /** @type {number} */ b, /** @type {number} */ t) => Math.cosh(t) + ((e - Math.cosh(1)) / Math.sinh(1)) * Math.sinh(t) + b * Math.sin(Math.PI * t);
/** A car with the push u for the time t and then −u until it rests; if it never rests, `stop` is null. @param {Pt} z @param {number} u @param {number} t @returns {{ turn: Pt, stop: number | null, time: number }} */
export function park([x, v], u, t) { const w = v + u * t, y = x + v * t + (u * t * t) / 2; return w * u >= 0 ? { turn: [y, w], stop: y + (u * w * w) / 2, time: t + Math.abs(w) } : { turn: [y, w], stop: null, time: Infinity }; }
/** The cost ∫(3x² + r u²) of the rule u = −k x for x' = x + u and the start 1. @param {number} k @param {number} r */
export const bill = (k, r) => (k <= 1 ? Infinity : (3 + r * k * k) / (2 * (k - 1)));
export const best = (/** @type {number} */ r) => 1 + Math.sqrt(1 + 3 / r);
/** The prices of the cells, column by column from the left, each from the top row down. */
export const CELLS = [[1, 3, 4], [6, 5, 1], [2, 4, 1], [3, 2, 5]];
/** The least price of the rest of the way from the cell in the column c and the row r. @param {number} c @param {number} r @returns {number} */
export const rest = (c, r) => (c === 3 ? 0 : Math.min(...[r - 1, r, r + 1].filter((q) => q >= 0 && q < 3).map((q) => CELLS[c + 1][q] + rest(c + 1, q))));
/** The chances of the six results if a player stops at the first throw from a on, at the second one from b on, and takes the last. @param {number} n 2 or 3 throws @param {number} a @param {number} b */
export function dice(n, a, b) { const p = Array(6).fill(0); let left = 1; for (const s of n === 2 ? [a, 1] : [a, b, 1]) { for (let k = s; k <= 6; k++) p[k - 1] += left / 6; left *= (s - 1) / 6; } return p; }
export const mean = (/** @type {number[]} */ p) => p.reduce((s, x, i) => s + x * (i + 1), 0);

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Three pushes for a car.
  push: {
    height: 290, last: 238,
    desc: 'The place of a car to the right, its speed upwards. The yellow point is the start, and the blue path shows the states after each of the three pushes. If all starts are shown, green points can come to rest at 0, orange points can only pass through 0.',
    draw(fig) {
      const V = view(fig, 145, 140, 24, [0, 0], 5.4, 4.6), u = [0, 0, 0]; let k = 'path'; /** @type {Pt} */ let z = [-3, 0]; const change = () => { goals.update(); draw(); }, show = [0, 1, 2].map((i) => fig.choice(`pu-${i + 1}`, () => String(u[i]), (/** @type {string} */ v) => { u[i] = +v; change(); })), all = fig.choice('pu-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      const run = () => drive(z, u), end = () => run()[3];
      function draw() {
        fig.clear(); show.forEach((f) => f()); all(); V.frame(); V.small([5.4, 0], 'place', -20, 15); V.small([0, 4.6], 'speed', 24, 15);
        if (k === 'all') for (let x = -5; x <= 5; x++) for (let v = -3; v <= 3; v++) { const r = reach([x, v]); if (r) V.dot([x, v], 5, r === 2 ? 'green' : 'orange'); }
        const s = run(), e = end(); V.path(s, { stroke: paint('blue'), 'stroke-width': 2.5 }); s.slice(1).forEach((p, i) => { if (V.inside(p)) V.dot(p, i === 2 ? 7 : 4, 'blue'); }); V.dot([0, 0], 10, 'pink', { fill: 'none', stroke: paint('pink'), 'stroke-width': 2.5 });
        V.drag('z', 'the start of the car', z, { step: 1, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 5 && Math.abs(w[1]) <= 3 }, (/** @type {Pt} */ w) => { z = /** @type {Pt} */ (w.map(Math.round)); change(); });
        const l = lines(fig, 312); l(46, `start: place ${num(z[0])}, speed ${num(z[1])}`, bold('yellow')); l(94, `after 3 pushes: place ${num(e[0])},`, bold('blue')); l(118, `speed ${num(e[1])}`, bold('blue')); l(166, e[0] ? 'not at the mark 0' : e[1] ? 'at the mark, but not at rest' : 'at rest at the mark', bold(e[0] ? 'ink' : e[1] ? 'orange' : 'green')); if (k === 'all') { l(214, 'green: can come to rest at 0', bold('green')); l(238, 'orange: can only pass 0', bold('orange')); } else l(214, `fuel: ${u.reduce((a, b) => a + Math.abs(b), 0)}`);
      }
      const start = (/** @type {Pt} */ a, /** @type {number[]} */ b) => () => { z = a; b.forEach((v, i) => { u[i] = v; }); k = 'path'; }, from = (/** @type {number} */ x) => (z[0] !== x || z[1] !== 0 ? 'this is another start.' : end()[0] ? `the car is at the place $${tex(end()[0])}$.` : '');
      const goals = fig.goals({
        state: () => [k, z, u],
        targets: [
          { goal: 'Start at rest at the place $-3$. Be at the mark $0$ after three pushes. The speed there does not matter.', setup: start([-3, 0], [0, 0, 0]), check: () => from(-3) || true, hint: 'A push works on the place only from the next step on. So push early.', why: 'The first push counts twice for the place, the second one once, and the third one not at all. So the largest way from rest is $2+1=3$.' },
          { goal: 'Start at rest at the place $-2$. Be at the mark $0$ after three pushes, and at rest.', setup: start([-2, 0], [1, 0, 0]), check: () => from(-2) || end()[1] === 0 || `the speed is $${tex(end()[1])}$.`, hint: 'What was pushed forward must be pushed back.', why: 'The car needs $2u_1+u_2=2$ and $u_1+u_2+u_3=0$. The only way is $1,0,-1$: speed up, roll, brake.' },
          { goal: 'Start at rest at the place $-3$. Be at the mark $0$ after three pushes, and at rest.', setup: start([-3, 0], [1, 1, 0]), impossible: true, check: () => from(-3) || end()[1] === 0 || `the speed is $${tex(end()[1])}$.`, why: 'To come so far the car needs $u_1=u_2=1$. Then its speed is $2$, and one push cannot take it away. The condition at the end makes fewer starts possible. Show all starts to see which ones are lost.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The cheapest path without a limit on the control.
  path: {
    height: 324,
    desc: 'The time from 0 to 1 to the right, the place upwards. The blue path starts at 1. One slider moves its end, the other one bends it. The dashed path has the same end and no bend.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 1], [-0.7, 1.9], 56, 16), q = fig.control('pa-e', 18), b = fig.control('pa-b', 4), qo = fig.control('pa-e-v'), bo = fig.control('pa-b-v'); let s = 0; const e = () => +q.value / 20, B = () => +b.value / 10, change = () => { goals.update(); draw(); }, show = fig.choice('pa-s', () => String(s), (/** @type {string} */ v) => { s = +v; change(); }); for (const i of [q, b]) i.addEventListener('input', change);
      const cost = () => toll(e(), B(), s), low = () => { const c = 1 / Math.tanh(1); return toll(1 / Math.sinh(1) / (c + s), 0, s); };
      function draw() {
        fig.clear(); show(); qo.textContent = num(e()); bo.textContent = num(B()); C.frame([], [0, 1]); C.graph((t) => bend(e(), 0, t), { stroke: paint('mute'), 'stroke-width': 2, 'stroke-dasharray': '5 5' }); C.graph((t) => bend(e(), B(), t), { stroke: paint('blue'), 'stroke-width': 3 }); C.dot([0, 1], 6, paint('ink')); C.dot([1, e()], 6, paint('yellow')); C.names('time', 'place', [0, 1]);
        const x = (s * e() * e()) / 2; fig.write(290, 258, `cost on the way: ${num(cost() - x, 4)}`, mid('blue')); fig.write(290, 282, `cost at the end: ${num(x, 4)}`, mid('yellow')); fig.write(290, 306, `together: ${num(cost(), 4)}`, mid('ink'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => () => { q.value = x; b.value = y; s = z; };
      const goals = fig.goals({
        state: () => [e(), B(), s],
        targets: [
          { goal: 'Let the end cost nothing, $s=0$. Find the cheapest path.', setup: start(18, 4, 0), check: () => (s !== 0 ? 'this is another $s$.' : cost() < low() + 5e-4 || `the cost is $${tex(cost(), 4)}$, and less is possible.`), hint: 'First take the bend away. Then move the end.', why: 'The best end is near $0.65$. There the path is horizontal at the end. This is the condition at the end for $s=0$: the last bit of speed is not worth its price.' },
          { goal: 'Now the end is expensive, $s=4$. Find the cheapest path.', setup: start(13, 0, 4), check: () => (s !== 4 ? 'this is another $s$.' : cost() < low() + 5e-4 || `the cost is $${tex(cost(), 4)}$, and less is possible.`), hint: 'The end should be nearer to $0$, but not at $0$.', why: 'The best end is near $0.16$. There the speed is $-4\\cdot0.16$. One more step towards $0$ would cost on the way exactly as much as it saves at the end.' },
          { goal: 'Keep the end where it is, and make the path cheaper with a bend.', setup: start(10, -2, 1), impossible: true, check: () => cost() < toll(e(), 0, s) - 1e-12 || (B() === 0 ? 'there is no bend.' : `the bend costs $${tex(cost() - toll(e(), 0, s), 4)}$ more.`), why: 'The path without a bend satisfies the equation of Euler and Lagrange. Each bend $b$ adds $2.72\\,b^2$, whatever the end is.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Full power forward, then full power backward.
  switch: {
    height: 290, last: 238,
    desc: 'The place of a car to the right, its speed upwards. The yellow point is the start. The blue path is the first push, the orange path is the opposite push until the car rests.',
    draw(fig) {
      const V = view(fig, 145, 140, 36, [-1.5, 0], 3.6, 3.2), q = fig.control('sw-t', 10), qo = fig.control('sw-t-v'); let u = 1; /** @type {Pt} */ let z = [-4, 0]; const t = () => +q.value / 10, change = () => { goals.update(); draw(); }, show = fig.choice('sw-u', () => String(u), (/** @type {string} */ v) => { u = +v; change(); }); q.addEventListener('input', change);
      const run = () => park(z, u, t()), good = () => { const s = run().stop; return s !== null && near(s, 0, 1e-6); };
      function draw() {
        fig.clear(); show(); qo.textContent = num(t()); V.frame(); V.small([2.1, 0], 'place', -22, 15); V.small([0, 3.2], 'speed', -26, 15); const r = run(), go = (/** @type {Pt} */ p, /** @type {number} */ a, /** @type {number} */ T) => curve(0, T, (s) => [p[0] + p[1] * s + (a * s * s) / 2, p[1] + a * s], 80);
        V.path(go(z, u, t()), { stroke: paint('blue'), 'stroke-width': 3 }); V.path(go(r.turn, -u, r.stop === null ? 4 : Math.abs(r.turn[1])), { stroke: paint('orange'), 'stroke-width': 3 }); V.dot([0, 0], 10, 'pink', { fill: 'none', stroke: paint('pink'), 'stroke-width': 2.5 }); if ([-0.15, 0.15].every((e) => V.inside([r.turn[0] + e, r.turn[1] + e])) && t()) V.dot(r.turn, 4, 'ink'); if (r.stop !== null && V.inside([r.stop, 0])) V.dot([r.stop, 0], 6, 'orange');
        V.drag('z', 'the start of the car', z, { step: 0.5, ok: (/** @type {Pt} */ w) => w[0] >= -4.5 && w[0] <= 1.5 && Math.abs(w[1]) <= 2 }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312); l(46, `start: place ${num(z[0])}, speed ${num(z[1])}`, bold('yellow')); l(94, `push ${num(u)} for the time ${num(t())}`, bold('blue')); l(118, `then push ${num(-u)}`, bold('orange')); if (r.stop === null) { l(166, 'the car does not come to rest', bold('pink')); } else { l(166, `at rest at the place ${num(r.stop, 3)}`, bold(good() ? 'green' : 'orange')); l(190, `at the time ${num(r.time)}`, bold('ink')); } l(238, good() ? 'at rest at the mark' : 'not at rest at the mark', bold(good() ? 'green' : 'ink'));
      }
      const start = (/** @type {Pt} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => { z = a; u = b; q.value = c; }, there = (/** @type {number} */ x, /** @type {number} */ v) => (z[0] !== x || z[1] !== v ? 'this is another start.' : good() ? '' : 'the car is not at rest at the mark.');
      const goals = fig.goals({
        state: () => [z, u, t()],
        targets: [
          { goal: 'Start at the place $-4$ at rest. Come to rest at $0$.', setup: start([-4, 0], 1, 10), check: () => there(-4, 0) || true, hint: 'By symmetry, half of the way is for speeding up.', why: 'The car speeds up for the time $2$ and brakes for the time $2$. Together this is the time $4$.' },
          { goal: 'Start at the place $-0.5$ with the speed $-1$, away from the mark. Come to rest at $0$.', setup: start([-0.5, -1], 1, 5), check: () => there(-0.5, -1) || true, hint: 'The car must first stop, then come back.', why: 'The push $1$ for the time $2$ stops the car, turns it and brings it to $(-0.5,1)$. From there it brakes for the time $1$.' },
          { goal: 'Start at the place $-4$ at rest. Come to rest at $0$ in less than the time $4$.', setup: start([-4, 0], 1, 15), impossible: true, check: () => there(-4, 0) || run().time < 4 - 1e-9 || 'it takes the time $4$.', why: 'With pushes of at most $1$ the speed at the time $t$ is at most $t$. It is also at most $T-t$, because the car must rest at the time $T$. So the way is at most $\\frac{T^2}4$. This is less than $4$ for $T\\lt4$, whatever one does.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The value of each place in a corridor with two exits.
  value: {
    height: 324,
    desc: 'The place in a corridor to the right. The dashed lines are the costs of both plans, to leave on the left or on the right. The green curve is the smaller one of them: the least cost from each place.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 10], [-5, 24], 50, 16), s = ['a', 'b', 'x'].map((k, i) => fig.control(`va-${k}`, [2, 4, 5][i])), o = ['a', 'b', 'x'].map((k) => fig.control(`va-${k}-v`)), [a, b, x] = s.map((i) => () => +i.value), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      const V = (/** @type {number} */ y) => Math.min(a() + y, b() + 10 - y), kink = () => (10 + b() - a()) / 2;
      function draw() {
        fig.clear(); s.forEach((i, j) => { o[j].textContent = i.value; }); C.frame([], [0, 5, 10, 15]); C.graph((y) => a() + y, { stroke: paint('blue'), 'stroke-width': 1.8, 'stroke-dasharray': '6 5' }); C.graph((y) => b() + 10 - y, { stroke: paint('orange'), 'stroke-width': 1.8, 'stroke-dasharray': '6 5' }); C.path([[0, V(0)], ...(kink() > 0 && kink() < 10 ? [/** @type {Pt} */ ([kink(), V(kink())])] : []), [10, V(10)]], { stroke: paint('green'), 'stroke-width': 3.5 }); C.dot([x(), V(x())], 7, paint('yellow')); C.names('place', 'cost', [5, 10, 15]);
        const l = a() + x(), r = b() + 10 - x(); fig.write(290, 258, `left: ${x()} + ${a()} = ${l}, right: ${10 - x()} + ${b()} = ${r}`, mid('ink')); fig.write(290, 282, `V = ${Math.min(l, r)}: ${l === r ? 'both ways are equally good' : l < r ? 'go to the left' : 'go to the right'}`, mid('green')); fig.write(290, 306, kink() > 0 && kink() < 10 ? `the slope of V changes at ${num(kink())}` : 'V has no kink inside', mid('ink'));
      }
      const start = (/** @type {number} */ p, /** @type {number} */ q, /** @type {number} */ r) => () => [p, q, r].forEach((v, i) => { s[i].value = v; });
      const goals = fig.goals({
        state: () => [a(), b(), x()],
        targets: [
          { goal: 'Choose the prices so that both ways are equally good at the place $3$, and stand there.', setup: start(2, 4, 5), check: () => (x() !== 3 ? 'you stand at another place.' : kink() === 3 || `both ways are equally good at $${tex(kink())}$.`), hint: 'From $3$ the way to the right is longer by $4$.', why: 'The left exit must be more expensive by $4$. At this place the function $V$ has a kink. It has no derivative there, although nothing in the problem is rough.' },
          { goal: 'Choose the prices so that nobody inside goes to the right.', setup: start(2, 6, 9), check: () => kink() >= 10 || `from $${tex(kink())}$ on it is better to go to the right.`, hint: 'Even next to the right exit the way to the left must be cheaper.', why: 'If the right exit costs $10$ more than the left one, it pays to walk through the whole corridor. Then $V$ has no kink.' },
          { goal: 'Give $V$ a kink that points downwards, like the letter V.', setup: start(4, 4, 5), impossible: true, check: () => 'the slope of $V$ never jumps upwards.', why: 'The function $V$ is the smaller one of two straight lines. Where they cross, the smaller one always has its top. In general the smallest one of many plans can have kinks only in this direction, if the plans are smooth.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One gain for a state that runs away.
  gain: {
    height: 324,
    desc: 'The time to the right. The blue curve is the state, which starts at 1 and should go to 0. The orange curve is the push that the rule gives.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 3], [-6.4, 6.6], 56, 16), q = fig.control('ga-k', 15), qo = fig.control('ga-k-v'); let r = 1; const k = () => +q.value / 10, change = () => { goals.update(); draw(); }, show = fig.choice('ga-r', () => String(r), (/** @type {string} */ v) => { r = +v; change(); }); q.addEventListener('input', change);
      const x = (/** @type {number} */ t) => Math.exp((1 - k()) * t);
      function draw() {
        fig.clear(); show(); qo.textContent = num(k()); C.frame([], [-4, -2, 0, 2]); C.graph((t) => -k() * x(t), { stroke: paint('orange'), 'stroke-width': 3 }); C.graph(x, { stroke: paint('blue'), 'stroke-width': 3 }); C.names('time', 'state and push', [-4, -2, 0, 2]);
        const c = bill(k(), r); fig.write(290, 258, k() < 1 ? 'state: it runs away' : k() === 1 ? 'state: it stays at 1' : `state: it shrinks like e^{−${num(k() - 1)}t}`, mid('blue')); fig.write(290, 282, `first push: ${num(-k())}`, mid('orange')); fig.write(290, 306, c === Infinity ? 'cost: infinite' : `cost: ${num(c, 3)}`, mid('ink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { q.value = a; r = b; }, low = (/** @type {number} */ w) => (r !== w ? 'this is another $r$.' : near(k(), best(r), 1e-9) || (k() <= 1 ? 'the cost is infinite.' : `the cost is $${tex(bill(k(), r), 3)}$, and less is possible.`));
      const goals = fig.goals({
        state: () => [k(), r],
        targets: [
          { goal: 'Take $r=1$. Find the cheapest rule.', setup: start(15, 1), check: () => low(1), hint: 'Look at the cost when you move the slider.', why: 'The best number is $k=3$, with the cost $3$. A weaker rule leaves the state large for a long time. A stronger rule pushes too much.' },
          { goal: 'Now the push is expensive, $r=2.4$. Find the cheapest rule.', setup: start(10, 2.4), check: () => low(2.4), hint: 'It is not much smaller than before.', why: 'The best number is $k=2.5$. Even for an extremely expensive push it stays above $2$. The state runs away by itself, so pushing too little is the most expensive choice.' },
          { goal: 'Find a rule with $k\\le1$ and a finite cost.', setup: start(8, 1), impossible: true, check: () => (k() > 1 ? '$k$ is greater than $1$.' : bill(k(), r) < Infinity || 'the cost is infinite.'), why: 'With $u=-kx$ the state satisfies $\\dot x=(1-k)x$. For $k\\le1$ it does not become smaller, so the cost grows without end.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A road through four columns.
  road: {
    height: 290, last: 238,
    desc: 'Four columns of three cells with prices. The way starts on the left and goes through one cell in each column, at most one row up or down each time. Small green numbers are the least price of the rest of the way.',
    draw(fig) {
      const V = view(fig, 145, 140, 50, [0, 0], 2.64, 2.2), q = fig.control('ro-n', 0), qo = fig.control('ro-n-v'), S = [0, 0, 0, 0], n = () => +q.value, change = () => { goals.update(); draw(); }; q.addEventListener('input', change);
      const at = (/** @type {number} */ c, /** @type {number} */ r) => /** @type {Pt} */ ([-1.15 + 1.05 * c, 1.15 - 1.15 * r]), jump = () => [1, 2, 3].find((c) => Math.abs(S[c] - S[c - 1]) > 1), sum = (c = 0) => S.reduce((s, r, i) => s + (i < c ? 0 : CELLS[i][r]), 0);
      function draw() {
        fig.clear(); qo.textContent = String(n()); V.region([[-2.64, -2.2], [2.64, -2.2], [2.64, 2.2], [-2.64, 2.2]], { fill: 'var(--inset)', stroke: paint('line') }); const j = jump();
        V.path([[-2.2, 0], ...S.map((r, c) => at(c, r))], { stroke: paint(j ? 'pink' : 'yellow'), 'stroke-width': 3 }); V.dot([-2.2, 0], 7, 'yellow');
        CELLS.forEach((col, c) => col.forEach((p, r) => { const on = S[c] === r, [x, y] = at(c, r), box = /** @type {Pt[]} */ ([[x - 0.42, y - 0.46], [x + 0.42, y - 0.46], [x + 0.42, y + 0.46], [x - 0.42, y + 0.46]]); V.region(box, { fill: 'var(--panel)', stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 3 : 1 }); V.P.tap(`c${c}${r}`, `column ${c + 1}, row ${r + 1}, price ${p}`, on, box, () => { S[c] = r; change(); }); V.P.text(at(c, r), String(p), { ...THICK, fill: paint(on ? 'yellow' : 'ink') }, 0, c >= 4 - n() ? -3 : 5); if (c >= 4 - n()) V.P.text(at(c, r), `rest ${rest(c, r)}`, { fill: paint('green'), 'font-size': 12 }, 0, 15); }));
        const l = lines(fig, 312); l(70, j ? `column ${j} to column ${j + 1}:` : `prices: ${S.map((r, c) => CELLS[c][r]).join(' + ')}`, bold(j ? 'pink' : 'yellow')); l(94, j ? 'this step is too large' : `together: ${sum()}`, bold(j ? 'pink' : 'yellow')); l(142, 'a step goes one column on'); l(166, 'and at most one row up or down'); l(214, n() ? 'green: least price of the' : 'the slider computes from', bold(n() ? 'green' : 'ink')); l(238, n() ? 'rest, without the cell itself' : 'the end backwards', bold(n() ? 'green' : 'ink'));
      }
      const start = (/** @type {number[]} */ s) => () => { s.forEach((r, c) => { S[c] = r; }); q.value = 0; }, no = () => (jump() ? 'one step is too large.' : '');
      const goals = fig.goals({
        state: () => [S, n()],
        targets: [
          { goal: 'Find the cheapest way.', setup: start([0, 0, 0, 0]), check: () => no() || sum() === 7 || `this way costs $${sum()}$, and less is possible.`, hint: 'Move the slider to $4$. Then take in each column the cell for which price and rest together are smallest.', why: 'The way costs $7$. It does not start with the cheapest first cell. The rule “always take the cheapest next cell” gives $9$.' },
          { goal: 'You have already gone to the top cell in the first column. Make the best of it.', setup: start([0, 0, 0, 0]), check: () => (S[0] !== 0 ? 'you are in another cell of the first column.' : no() || sum() === 9 || `this way costs $${sum()}$, and less is possible.`), hint: 'The rest of this cell is $8$.', why: 'The numbers for the rest are also good after a mistake. They do not depend on how you came to a cell. This is why we compute a value for every cell and not only one best way.' },
          { goal: 'Find a cheapest way whose part from the second column on is not the cheapest one from there.', setup: start([1, 1, 1, 1]), impossible: true, check: () => no() || (sum() !== 7 ? 'this is not a cheapest way.' : sum(2) > rest(1, S[1]) || 'its rest is the cheapest one, too.'), why: 'If there were a cheaper rest, we could put it in the place of the old one. Then the whole way would become cheaper. But it was already the cheapest.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Stop, or throw the die again?
  dice: {
    height: 324,
    desc: 'Six columns for the results 1 to 6. The height is the chance to end with this result under the chosen rule. The dashed line marks the mean.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.4, 6.6], [-0.12, 0.6], 46, 10), s = ['a', 'b'].map((k, i) => fig.control(`di-${k}`, [6, 6][i])), o = ['a', 'b'].map((k) => fig.control(`di-${k}-v`)); let n = 2; const [a, b] = s.map((i) => () => +i.value), change = () => { goals.update(); draw(); }, show = fig.choice('di-n', () => String(n), (/** @type {string} */ v) => { n = +v; change(); }); for (const i of s) i.addEventListener('input', change);
      const p = () => dice(n, a(), b()), m = () => mean(p());
      function draw() {
        fig.clear(); show(); o[0].textContent = String(a()); o[1].textContent = n === 2 ? '–' : String(b()); C.frame([], [0, 0.2, 0.4]); p().forEach((h, i) => { C.line([[i + 0.65, 0], [i + 1.35, 0], [i + 1.35, h], [i + 0.65, h]], { close: 1, fill: wash('blue', 30), stroke: paint('blue'), 'stroke-width': 1.5 }); C.small([i + 1, -0.12], String(i + 1), 0, -4); }); C.line([[m(), 0], [m(), 0.5]], { stroke: paint('yellow'), 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }); C.names('', 'chance', [0.2, 0.4]);
        const w = (/** @type {number} */ k) => (k === 1 ? 'always stop' : k === 6 ? 'stop at 6' : `stop at ${k} to 6`); fig.write(290, 258, `first throw: ${w(a())}`, mid('blue')); fig.write(290, 282, n === 2 ? 'second throw: it is the last one' : `second throw: ${w(b())}`, mid('blue')); fig.write(290, 306, `mean result: ${num(m(), 3)}`, mid('yellow'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => () => { n = x; s[0].value = y; s[1].value = z; }, low = (/** @type {number} */ k, /** @type {number} */ v) => (n !== k ? 'this is another number of throws.' : m() > v - 1e-9 || `the mean is $${tex(m(), 3)}$, and more is possible.`);
      const goals = fig.goals({
        state: () => [n, a(), b()],
        targets: [
          { goal: 'You have two throws. Find the best rule for the first one.', setup: start(2, 6, 6), check: () => low(2, 4.25), hint: 'The second throw has the mean $3.5$.', why: 'Stop if the first throw is better than $3.5$. The mean becomes $\\frac12\\cdot5+\\frac12\\cdot3.5=4.25$.' },
          { goal: 'You have three throws. Find the best rules for the first and the second one.', setup: start(3, 6, 6), check: () => low(3, 14 / 3), hint: 'Begin at the end. After the first throw you are in the game with two throws.', why: 'In the game with two throws the mean is $4.25$. So now a $4$ is not good enough for the first throw. Stop only at $5$ or $6$. The mean is $\\frac13\\cdot5.5+\\frac23\\cdot4.25\\approx4.667$.' },
          { goal: 'Find rules for three throws with a mean of $5$ or more.', setup: start(3, 5, 5), impossible: true, check: () => low(3, 5), why: 'From the end backwards we get the best mean of each game: $3.5$, then $4.25$, then $4.667$. No rule is better, not even one that is more complicated than a border.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
