// ABOUTME: The figures of the page on special relativity: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/spacetime-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.
// The speed of light is 1 everywhere, and an event is a pair (x, t).

import { bold, curve, lines, mid, near, num, pair, paint, plot, START, tex, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const gamma = (/** @type {number} */ v) => 1 / Math.sqrt(1 - v * v);
/** The event (x, t) in the frame that moves with the speed v. @param {number} v @param {Pt} z @returns {Pt} */
export const boost = (v, [x, t]) => [gamma(v) * (x - v * t), gamma(v) * (t - v * x)];
export const square = (/** @type {Pt} */ [x, t]) => x * x - t * t;
/** When light from the lamp at the place a reaches the right and the left end, −1 and 1 at the time 0, of a carriage with the speed v. @param {number} a @param {number} v @returns {Pt} */
export const hits = (a, v) => [(1 - a) / (1 - v), (1 + a) / (1 + v)];
/** Two speeds one after the other. @param {number} u @param {number} v */
export const both = (u, v) => (u + v) / (1 + u * v);

/** The boost of the plane with the velocity (a, b), as a matrix for (t, x, y): a body at rest gets this velocity. @param {Pt} w */
export function push([a, b]) {
  const s = a * a + b * b, g = gamma(Math.sqrt(s)), k = s < 1e-12 ? 0.5 : (g - 1) / s;
  return [[g, g * a, g * b], [g * a, 1 + k * a * a, k * a * b], [g * b, k * a * b, 1 + k * b * b]];
}
export const times = (/** @type {number[][]} */ A, /** @type {number[][]} */ B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
/** A ship gets the velocity u and then the velocity v, measured in the ship. The matrix is push(u) · push(v). It is one boost with the velocity w after a rotation by `turn`. @param {Pt} u @param {Pt} v @returns {{ w: Pt, turn: number }} */
export function chain(u, v) {
  const L = times(push(u), push(v)), w = /** @type {Pt} */ ([L[1][0] / L[0][0], L[2][0] / L[0][0]]), R = times(push([-w[0], -w[1]]), L);
  return { w, turn: Math.atan2(R[2][1], R[1][1]) };
}

/** The years of a traveller from (0, 0) over the event z to (0, 10). @param {Pt} z */
export const years = ([x, t]) => Math.sqrt(t * t - x * x) + Math.sqrt((10 - t) ** 2 - x * x);

export const SHED = 3, ROD = 5;
/** The places of the shed and of the rod at the time t, seen from the ground or from the rod. At the time 0 the middles meet. @param {string} from @param {number} v @param {number} t @returns {{ shed: Pt, rod: Pt }} */
export function places(from, v, t) {
  const g = gamma(v), S = SHED / (from === 'ground' ? 2 : 2 * g), R = ROD / (from === 'ground' ? 2 * g : 2), m = v * t;
  return from === 'ground' ? { shed: [-S, S], rod: [m - R, m + R] } : { shed: [-m - S, -m + S], rod: [-R, R] };
}
export const inside = (/** @type {Pt} */ a, /** @type {Pt} */ b) => a[0] >= b[0] - 1e-9 && a[1] <= b[1] + 1e-9;

export const energy = (/** @type {number} */ p) => Math.sqrt(1 + p * p);
/** The mass of two particles of mass 1 together. @param {number} p @param {number} q */
export const mass = (p, q) => Math.sqrt((energy(p) + energy(q)) ** 2 - (p + q) ** 2);

/** A signal of speed u goes to a friend who starts at the place 1 with the speed v; the friend answers with the speed u in the friend’s frame. The event of the answer, and the time at which it is back. @param {number} u @param {number} v */
export function answer(u, v) { const t = 1 / (u - v); return { at: /** @type {Pt} */ ([u * t, t]), back: t + (u * t * (1 - u * v)) / (u - v) }; }

// ---- figures ----

/** Light through the event z. @param {any} V @param {Pt} z @param {number} n */
const light = (V, [x, t], n) => { for (const s of [1, -1]) V.path([[x - n, t - s * n], [x + n, t + s * n]], { stroke: paint('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }); };

export const FIGURES = {
  // A lamp in a moving carriage, seen from the ground.
  flash: {
    height: 290, last: 238,
    desc: 'Places to the right, time upwards. Two blue lines are the ends of a carriage, and two orange lines are the light of a lamp in it. Dots show when the light reaches the ends.',
    draw(fig) {
      const V = view(fig, 145, 130, 32, [0, 2], 4.1, 3), s = fig.control('fl-v', 0), q = fig.control('fl-a', 0), so = fig.control('fl-v-v'), qo = fig.control('fl-a-v'), v = () => +s.value / 10, a = () => +q.value / 10, change = () => { goals.update(); draw(); }; for (const i of [s, q]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); so.textContent = num(v()); qo.textContent = num(a()); V.frame(); const [r, l] = hits(a(), v()), R = /** @type {Pt} */ ([1 + v() * r, r]), L = /** @type {Pt} */ ([-1 + v() * l, l]);
        V.region([[-1 - v(), -1], [1 - v(), -1], [1 + v() * 5, 5], [-1 + v() * 5, 5]], { fill: wash('blue', 12), stroke: 'none' });
        for (const e of [-1, 1]) V.path([[e - v(), -1], [e + 5 * v(), 5]], { stroke: paint('blue'), 'stroke-width': 3 }); V.path([[a(), 0], R], { stroke: paint('orange'), 'stroke-width': 2.5 }); V.path([[a(), 0], L], { stroke: paint('orange'), 'stroke-width': 2.5 });
        V.dot([a(), 0], 7, 'yellow'); V.dot(R, 7, 'green'); V.dot(L, 7, 'pink'); V.small([4.1, 0], 'place', -22, 17); V.small([v() < 0 ? 4.1 : -4.1, 5], 'time', v() < 0 ? -20 : 20, 16);
        const p = lines(fig, 312); p(46, `speed of the carriage: ${num(v())}`, bold('blue')); p(70, `lamp at ${num(a())}`, bold('yellow')); p(118, 'the light arrives'); p(142, `at the right end: time ${num(r)}`, bold('green')); p(166, `at the left end: time ${num(l)}`, bold('pink')); p(202, near(r, l) ? 'at the same time' : r < l ? 'first at the right end' : 'first at the left end');
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s.value = x; q.value = y; }, still = 'the carriage stands still.';
      const goals = fig.goals({
        state: () => [v(), a()],
        targets: [
          { goal: 'Put the lamp in the middle, at $0$. Let the light reach the right end first.', setup: start(3, 0), check: () => (a() !== 0 ? 'the lamp is not in the middle.' : hits(a(), v())[0] < hits(a(), v())[1] - 1e-9 || 'the light does not reach the right end first.'), hint: 'The right end must come towards the light.', why: 'If the carriage moves to the left, its right end comes towards the light. A person in the carriage still sees the light at both ends at the same time.' },
          { goal: 'Let the carriage move, and let the light reach both ends at the same time.', setup: start(5, 0), check: () => (v() === 0 ? still : near(...hits(a(), v())) || 'it reaches one end first.'), hint: 'Move the lamp towards the end that runs away from the light.', why: 'For the ground both arrivals are simultaneous now. But the lamp is not in the middle, so for a person in the carriage they are not.' },
          { goal: 'Put the lamp in the middle, let the carriage move, and let the light reach both ends at the same time.', setup: start(5, 0), impossible: true, check: () => (a() !== 0 ? 'the lamp is not in the middle.' : v() === 0 ? still : near(...hits(a(), v())) || 'it reaches one end first.'), why: 'For the ground the light has the same speed in both directions. One end runs away from it and the other one comes towards it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // An event with its coordinates in two frames.
  boost: {
    height: 290, last: 214,
    desc: 'Places to the right, time upwards. The green lines are the lines of equal place and of equal time for a frame that moves. A yellow event P can be moved.',
    draw(fig) {
      const V = view(fig, 145, 140, 40, [0, 0], 3.2, 3.1), s = fig.control('bo-v', 3), so = fig.control('bo-v-v'); /** @type {Pt} */ let z = [2, 1]; const v = () => +s.value / 10, change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); so.textContent = num(v()); V.frame(); const at = (/** @type {Pt} */ w) => boost(-v(), w), w = boost(v(), z);
        for (let k = -9; k <= 9; k++) { const c = { stroke: k ? wash('green', 45) : paint('green'), 'stroke-width': k ? 1 : 2.5 }; V.path([at([k, -12]), at([k, 12])], c); V.path([at([-12, k]), at([12, k])], c); }
        light(V, [0, 0], 4); V.drag('P', 'the event P', z, { step: 0.5, ok: (/** @type {Pt} */ y) => Math.abs(y[0]) <= 2.5 && Math.abs(y[1]) <= 2.5 }, (/** @type {Pt} */ y) => { z = y; change(); });
        V.small([3.2, 0], 'x', -10, -7); V.small([0, 3.1], 't', 11, 15);
        const l = lines(fig, 312); l(46, `speed of the frame S': ${num(v())}`, bold('green')); l(94, 'event P'); l(118, `in S: x = ${num(z[0])}, t = ${num(z[1])}`, bold('yellow')); l(142, `in S': x' = ${num(w[0])}, t' = ${num(w[1])}`, bold('green')); l(190, 'dashed: light through 0', bold('orange'));
      }
      const start = (/** @type {Pt} */ p, /** @type {number} */ k) => () => { z = p; s.value = k; }, is = (/** @type {Pt} */ p) => z[0] === p[0] && z[1] === p[1];
      const goals = fig.goals({
        state: () => [z, v()],
        targets: [
          { goal: 'Take the event $x=2$, $t=1$. Find the speed for which it happens at the time $t\'=0$.', setup: start([2, 1], 0), check: () => (!is([2, 1]) ? 'this is another event.' : near(boost(v(), z)[1], 0) || `$t'=${tex(boost(v(), z)[1])}$.`), hint: 'The strong green line that is less steep contains all events with $t\'=0$.', why: 'The line $t\'=0$ is $t=vx$. It passes through the event for $v=\\frac12$. In this frame the event happens at the same time as the event $0$.' },
          { goal: 'Take the event $x=1$, $t=2$. Find the speed for which it happens at the place $x\'=0$.', setup: start([1, 2], 0), check: () => (!is([1, 2]) ? 'this is another event.' : near(boost(v(), z)[0], 0) || `$x'=${tex(boost(v(), z)[0])}$.`), hint: 'Who is at $0$ at the time $0$ and at the place $1$ at the time $2$?', why: 'A body with the speed $\\frac12$ is at both events. In its own frame it does not move, so both happen at the same place.' },
          { goal: 'Find an event with $x=t\\ne0$ for which $x\'\\ne t\'$.', setup: start([1, 1], 3), impossible: true, check: () => { const w = boost(v(), z); return z[0] !== z[1] ? 'here $x\\ne t$.' : z[0] === 0 ? 'this is the event $0$.' : !near(w[0], w[1]) || `$x'=t'=${tex(w[0])}$.`; }, why: 'The events with $x=t$ are the path of light that starts at $0$ to the right. Light has the speed $1$ in every frame, so $x\'=t\'$ for the same events.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two speeds one after the other.
  speeds: {
    height: 300,
    desc: 'A curve that turns a number, the rapidity, into a speed below 1. Two speeds have two rapidities, and the sum of the rapidities belongs to the speed of the two together.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 4.6], [-0.3, 1.12]), s = fig.control('sp-u', 3), q = fig.control('sp-v', 4), so = fig.control('sp-u-v'), qo = fig.control('sp-v-v'), u = () => +s.value / 10, v = () => +q.value / 10, w = () => both(u(), v()), change = () => { goals.update(); draw(); }; for (const i of [s, q]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); so.textContent = num(u()); qo.textContent = num(v()); C.frame([1, 2, 3, 4], [0, 0.5, 1]); C.graph(Math.tanh, { stroke: paint('blue'), 'stroke-width': 2.5 });
        for (const [x, c] of /** @type {[number, string][]} */ ([[u(), 'yellow'], [v(), 'pink'], [w(), 'green']])) { const r = Math.atanh(x); C.path([[r, 0], [r, x]], { stroke: paint(c), 'stroke-width': 2.5 }); C.dot([r, x], c === 'green' ? 8 : 6, paint(c)); }
        C.names('rapidity', 'speed', [0.5, 1]);
        fig.write(290, 258, `u + v = ${num(u() + v())}`, mid('mute')); fig.write(290, 282, `real speed: ${num(w(), 4)}`, mid('green'));
      }
      const start = () => { s.value = 3; q.value = 4; }, now = () => `the speed is $${tex(w(), 4)}$.`;
      const goals = fig.goals({
        state: () => [u(), v()],
        targets: [
          { goal: 'Take two equal speeds. Make the real speed $0.8$.', setup: start, check: () => (u() !== v() ? 'the speeds are not equal.' : near(w(), 0.8) || now()), hint: 'Each of them is more than half of $0.8$.', why: '$\\frac{0.5+0.5}{1+0.25}=0.8$. In the figure, the two rapidities are added, and the curve gets flatter to the right.' },
          { goal: 'Make the real speed larger than $0.99$.', setup: start, check: () => w() > 0.99 || now(), hint: 'Take large speeds.', why: 'Two speeds of $0.9$ give about $0.9945$. We come nearer to $1$, but each step brings less.' },
          { goal: 'Make the real speed $1$ or larger.', setup: start, impossible: true, check: () => w() >= 1 || now(), why: 'For $u,v\\lt1$ we have $(1-u)(1-v)\\gt0$, so $u+v\\lt1+uv$. The quotient is below $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The number x² − t² of an event, and the places of the event for all speeds.
  interval: {
    height: 290, last: 238,
    desc: 'A yellow event P in the coordinates of a frame S, and a green point with its coordinates in the frame S prime. For every speed the green point stays on the blue curve on which x squared minus t squared is constant.',
    draw(fig) {
      const V = view(fig, 145, 140, 20, [0, 0], 6.5, 6.6), s = fig.control('in-v', 0), so = fig.control('in-v-v'); /** @type {Pt} */ let z = [3, 5]; const v = () => +s.value / 10, w = () => boost(v(), z), q = () => square(z), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); so.textContent = num(v()); V.frame(); light(V, [0, 0], 7); const k = q(), r = Math.sqrt(Math.abs(k)), e = Math.sign(k < 0 ? z[1] : z[0]) || 1;
        if (near(k, 0)) { if (z[0]) V.path([[0, 0], [7 * Math.sign(z[0]), 7 * Math.sign(z[1])]], { stroke: paint('blue'), 'stroke-width': 2.5 }); } else V.path(curve(-3.4, 3.4, (h) => (k < 0 ? [r * Math.sinh(h), e * r * Math.cosh(h)] : [e * r * Math.cosh(h), r * Math.sinh(h)])), { stroke: paint('blue'), 'stroke-width': 2.5 });
        const p = w(); if (V.inside(p)) V.dot(p, 6, 'green'); V.drag('P', 'the event P', z, { step: 1, ok: (/** @type {Pt} */ y) => Math.abs(y[0]) <= 5 && Math.abs(y[1]) <= 5 }, (/** @type {Pt} */ y) => { z = y; change(); });
        V.small([6.5, 0], "x, x'", -18, -7); V.small([0, 6.6], "t, t'", 18, 15);
        const l = lines(fig, 312); l(46, `in S: ${pair(z)}`, bold('yellow')); l(70, `speed of S': ${num(v())}`); l(94, `in S': ${pair(p)}`, bold('green')); l(118, V.inside(p) ? '' : 'outside of the picture'); l(154, `x² − t² = ${num(k)}`, bold('blue')); l(178, `x'² − t'² = ${num(square(p))}`, bold('blue')); l(214, near(k, 0) ? 'light can connect 0 and P' : (k < 0) === (z[1] > 0) || k > 0 ? (k < 0 ? 'a body can go from 0 to P' : 'nothing goes from 0 to P') : 'a body can go from P to 0');
      }
      const start = (/** @type {Pt} */ p, /** @type {number} */ k) => () => { z = p; s.value = k; };
      const goals = fig.goals({
        state: () => [z, v()],
        targets: [
          { goal: 'Take the event $x=3$, $t=5$. Find the speed for which $t\'$ is as small as possible.', setup: start([3, 5], 0), check: () => (z[0] !== 3 || z[1] !== 5 ? 'this is another event.' : near(v(), 0.6) || `$t'=${tex(w()[1], 3)}$ is not the smallest value.`), hint: 'Where is the lowest point of the blue curve?', why: 'For $v=\\frac35$ we have $x\'=0$ and $t\'=4$. This is the frame of a body that is at both events, and $4=\\sqrt{25-9}$ is the time that its own clock shows.' },
          { goal: 'Find an event with $x^2-t^2=0$, not $0$, and a speed for which $|t\'|$ is less than half of $|t|$.', setup: start([3, 5], 0), check: () => (z[0] === 0 && z[1] === 0 ? 'this is the event $0$.' : !near(q(), 0) ? `$x^2-t^2=${tex(q())}$.` : Math.abs(w()[1]) < Math.abs(z[1]) / 2 - 1e-9 || `$|t'|=${tex(Math.abs(w()[1]), 3)}$ and $|t|=${Math.abs(z[1])}$.`), hint: 'Follow the light with a high speed.', why: 'The green point slides along the line of light. For $x=t$ and $v=0.8$ both coordinates become a third. For light there is no smallest time, and no frame in which it rests.' },
          { goal: 'Find an event with $x^2-t^2\\lt0$ and a speed for which $t\'=0$.', setup: start([3, 5], 0), impossible: true, check: () => (q() >= 0 ? `$x^2-t^2=${tex(q())}$.` : near(w()[1], 0) || `$t'=${tex(w()[1], 3)}$.`), why: 'If $t\'=0$, then $x\'^2-t\'^2=x\'^2\\ge0$. But this number is the same in both frames.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two boosts in different directions, and the frame that is carried along.
  turn: {
    height: 324,
    desc: 'On the left a disk of velocities with two arrows u and v that can be moved, and the velocity of the two boosts together, in both orders. On the right a square that was carried along without being turned: it is turned at the end.',
    draw(fig) {
      const V = view(fig, 130, 118, 95, [0, 0], 1.15), W = view(fig, 440, 118, 60, [0, 0], 1.8), step = 0.2; let u = /** @type {Pt} */ ([0.6, 0]), v = /** @type {Pt} */ ([0.2, 0.4]); const change = () => { goals.update(); draw(); }, c = () => chain(v, u), d = () => chain(u, v), deg = () => (c().turn * 180) / Math.PI, len = (/** @type {Pt} */ z) => Math.hypot(...z);
      function draw() {
        fig.clear(); V.frame(2); W.frame(9); V.path(curve(0, 2 * Math.PI, (a) => [Math.cos(a), Math.sin(a)], 90), { stroke: paint('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4' });
        const a = c(), b = d(); if (len(b.w)) V.arrow([0, 0], b.w, 'violet'); if (len(a.w)) V.arrow([0, 0], a.w, 'green'); V.path([[0, 0], u], { stroke: paint('yellow'), 'stroke-width': 2 }); V.path([[0, 0], v], { stroke: paint('blue'), 'stroke-width': 2 });
        const ok = (/** @type {Pt} */ z) => len(z) < 0.95; V.drag('u', 'the velocity u', u, { step, ok }, (/** @type {Pt} */ z) => { u = z; change(); }); V.drag('v', 'the velocity v', v, { c: 'blue', step, ok }, (/** @type {Pt} */ z) => { v = z; change(); });
        const rot = (/** @type {Pt} */ [x, y], /** @type {number} */ t) => /** @type {Pt} */ ([x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]), S = /** @type {Pt[]} */ ([[-1, -1], [1, -1], [1, 1], [-1, 1]]);
        W.region(S, { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); W.region(S.map((z) => rot(z, a.turn)), { fill: wash('green', 25), stroke: paint('green'), 'stroke-width': 2.5 }); W.arrow([0, 0], rot([1, 0], a.turn), 'green');
        fig.write(290, 258, `v, then u seen from the ship: speed ${num(len(a.w), 3)}`, mid('green')); fig.write(290, 282, `u, then v seen from the ship: speed ${num(len(b.w), 3)}`, mid('violet')); fig.write(290, 306, `the green frame is turned by ${num(deg(), 1)}°`);
      }
      const start = () => { u = [0.6, 0]; v = [0.2, 0.4]; }, zero = () => (len(u) < 1e-9 || len(v) < 1e-9 ? 'one of the velocities is $0$.' : ''), now = () => `the turn is $${tex(deg(), 1)}°$.`;
      const goals = fig.goals({
        state: () => [u, v],
        targets: [
          { goal: 'Turn the frame by more than $25°$, to either side.', setup: start, check: () => Math.abs(deg()) > 25 || now(), hint: 'Take high speeds. Which angle between the two is good?', why: 'Neither boost turns anything by itself. But two boosts with high speeds in different directions leave a rotation behind.' },
          { goal: 'Take two velocities, both not $0$, such that the frame is not turned.', setup: start, check: () => zero() || near(deg(), 0, 1e-6) || now(), hint: 'Look at the case with only one direction.', why: 'Along one line two boosts are one boost, as in section 2. There is no rotation, and the order does not matter.' },
          { goal: 'Make the two speeds, green and violet, different.', setup: start, impossible: true, check: () => !near(len(c().w), len(d().w), 1e-9) || 'both speeds are the same.', why: 'The number $\\gamma$ of both together is $\\gamma_u\\gamma_v(1+u\\cdot v)$. It does not depend on the order. Only the direction does.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One twin stays, the other one travels.
  twins: {
    height: 290, last: 202,
    desc: 'Places to the right, time upwards. One twin stays at the place 0 for 10 years. The other one travels to a yellow event and back. Marks on both lines show the years on their own clocks.',
    draw(fig) {
      const V = view(fig, 145, 140, 24.5, [0, 5], 5.4, 5.3); /** @type {Pt} */ let z = [2, 5]; const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); V.frame(); V.path([[-5.4, 5.4], [0, 0], [5.4, 5.4]], { stroke: paint('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }); V.path([[-5.4, 4.6], [0, 10], [5.4, 4.6]], { stroke: paint('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4' });
        V.path([[0, 0], [0, 10]], { stroke: paint('blue'), 'stroke-width': 3 }); V.path([[0, 0], z, [0, 10]], { stroke: paint('pink'), 'stroke-width': 3 }); const a = Math.sqrt(z[1] ** 2 - z[0] ** 2), T = years(z); for (let k = 1; k < 10; k++) V.dot([0, k], 4, 'blue');
        for (let k = 1; k < T - 1e-6; k++) { const s = k <= a ? k / a : (k - a) / (T - a), p = k <= a ? [0, 0] : z, q = k <= a ? z : [0, 10]; V.dot([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])], 4, 'pink'); }
        V.drag('z', 'the turning point', z, { step: 0.5, ok: (/** @type {Pt} */ [x, t]) => Math.abs(x) < Math.min(t, 10 - t) - 1e-9 && t > 0 && t < 10 }, (/** @type {Pt} */ w) => { z = w; change(); }); V.small([5.4, 0], 'place', -20, -6); V.small([-5.4, 10.3], 'years', 24, 16);
        const l = lines(fig, 312); l(46, `turning point: ${pair(z)}`, bold('yellow')); l(94, 'at the end'); l(118, 'the twin at home is older by 10', bold('blue')); l(142, `the traveller by ${num(T, 3)}`, bold('pink')); l(190, 'a dot: one year on its own clock');
      }
      const start = () => { z = [2, 5]; }, now = () => `the traveller is older by $${tex(years(z), 3)}$ years.`;
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Let the traveller be older by exactly $8$ years at the end.', setup: start, check: () => near(years(z), 8) || now(), hint: 'Think of a right triangle with the sides $3$, $4$, $5$.', why: 'With the turning point $(3,5)$ both halves take $\\sqrt{25-9}=4$ years on the traveller\'s own clock.' },
          { goal: 'Let the traveller be older by less than $5$ years.', setup: start, check: () => years(z) < 5 || now(), hint: 'The path must be near the paths of light.', why: 'Near the speed of light almost no time passes for the traveller. The longer path in the picture is the shorter time.' },
          { goal: 'Let the traveller be older by more than $10$ years.', setup: start, impossible: true, check: () => years(z) > 10 + 1e-9 || now(), why: 'On each half the time on the traveller\'s clock is $\\sqrt{t^2-x^2}\\le t$. The sum is at most $10$, and it is $10$ only for the one who stays.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A long rod and a short shed.
  rod: {
    height: 290, last: 238,
    desc: 'A rod flies through a shed. Two bars show the places of the shed and of the rod at one time, seen from the ground or from the rod.',
    draw(fig) {
      const V = view(fig, 145, 90, 24.5, [0, 0], 5.4, 3), s = fig.control('ro-v', 3), so = fig.control('ro-v-v'), q = fig.control('ro-t', 0), qo = fig.control('ro-t-v'); let k = 'ground'; const v = () => +s.value / 10, t = () => +q.value / 4, P = () => places(k, v(), t()), change = () => { goals.update(); draw(); }, show = fig.choice('ro-k', () => k, (/** @type {string} */ x) => { k = x; change(); }); for (const i of [s, q]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); so.textContent = num(v()); qo.textContent = num(t()); V.frame(); const { shed, rod } = P(), clip = (/** @type {number} */ x) => Math.max(-5.4, Math.min(5.4, x));
        V.region([[clip(shed[0]), -1.6], [clip(shed[1]), -1.6], [clip(shed[1]), 1.6], [clip(shed[0]), 1.6]], { fill: wash('blue', 20), stroke: paint('blue'), 'stroke-width': 2.5 }); V.region([[clip(rod[0]), -0.4], [clip(rod[1]), -0.4], [clip(rod[1]), 0.4], [clip(rod[0]), 0.4]], { fill: paint('yellow'), stroke: 'none' });
        const l = lines(fig, 312), L = (/** @type {Pt} */ [a, b]) => num(b - a, 3), out = [rod[0] < shed[0] - 1e-9, rod[1] > shed[1] + 1e-9]; l(46, `shed: length ${L(shed)}`, bold('blue')); l(70, `rod: length ${L(rod)}`, bold('yellow')); l(118, out[0] || out[1] ? out[0] && out[1] ? 'the rod sticks out on both sides' : `the rod sticks out on the ${out[0] ? 'left' : 'right'}` : 'the whole rod is inside', bold(out[0] || out[1] ? 'pink' : 'green'));
        l(166, k === 'ground' ? 'the shed rests, the rod flies' : 'the rod rests, the shed flies'); l(190, 'at rest: shed 3, rod 5');
      }
      const start = (/** @type {string} */ x, /** @type {number} */ a) => () => { k = x; s.value = a; q.value = 0; }, full = () => inside(P().rod, P().shed);
      const goals = fig.goals({
        state: () => [k, v(), t()],
        targets: [
          { goal: 'Look from the ground. Find a speed and a time at which the whole rod is in the shed.', setup: start('ground', 3), check: () => (k !== 'ground' ? 'this is seen from the rod.' : full() || 'the rod sticks out.'), hint: 'The rod must be short enough.', why: 'With the speed $0.8$ the rod has the length $5\\cdot0.6=3$. For a moment both doors could be closed.' },
          { goal: 'Look from the rod, with the speed $0.8$. Find a time at which the left end of the rod is in the shed.', setup: start('rod', 8), check: () => (k !== 'rod' ? 'this is seen from the ground.' : v() !== 0.8 ? 'this is another speed.' : P().rod[0] >= P().shed[0] - 1e-9 && P().rod[0] <= P().shed[1] + 1e-9 || 'the left end is not in the shed.'), hint: 'From the rod, the shed flies to the left. Let time pass.', why: 'When the left end is in the shed, the right end has left it long ago. For the rod the two moments are not at the same time.' },
          { goal: 'Look from the rod. Find a time at which the whole rod is in the shed.', setup: start('rod', 8), impossible: true, check: () => (k !== 'rod' ? 'this is seen from the ground.' : full() || 'the rod sticks out.'), why: 'From here the rod has its full length $5$, and the shed is even shorter than $3$. There is no contradiction: that both ends are inside <em>at the same time</em> depends on the frame.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Energy and momentum of two particles, and their sum.
  mass: {
    height: 290, last: 214,
    desc: 'Momentum to the right, energy upwards. Two particles of mass 1 lie on a blue curve. Their sum is green, and a green dashed curve through it meets the energy axis at the mass of the two together.',
    draw(fig) {
      const V = view(fig, 145, 140, 30, [0, 3.5], 4.4, 4.1); let p = 0.5, q = 1; const change = () => { goals.update(); draw(); }, M = () => mass(p, q);
      function draw() {
        fig.clear(); V.frame(); V.path([[-7.6, 7.6], [0, 0], [7.6, 7.6]], { stroke: paint('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }); V.path(curve(-4.4, 4.4, (x) => [x, energy(x)]), { stroke: paint('blue'), 'stroke-width': 2.5 }); V.path(curve(-4.4, 4.4, (x) => [x, Math.hypot(M(), x)]), { stroke: paint('green'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
        const a = /** @type {Pt} */ ([p, energy(p)]), b = /** @type {Pt} */ ([q, energy(q)]), c = /** @type {Pt} */ ([p + q, a[1] + b[1]]); V.path([a, c, b], { stroke: paint('mute'), 'stroke-width': 1.5 }); V.dot([0, M()], 5, 'green'); V.dot(c, 8, 'green');
        const at = V.at([0, 0]), grip = (/** @type {string} */ key, /** @type {string} */ name, /** @type {Pt} */ z, /** @type {string} */ col, /** @type {(x: number) => void} */ set) => V.P.drag(key, name, V.at(z), { flat: true, step: 0.25, color: paint(col), ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 2, say: (/** @type {Pt} */ w) => `momentum ${num(w[0] - at[0])}` }, (/** @type {Pt} */ w) => { set(w[0]); change(); });
        grip('p', 'the first particle', a, 'yellow', (x) => { p = x; }); grip('q', 'the second particle', b, 'pink', (x) => { q = x; }); V.small([4.4, 0], 'momentum', -36, -6); V.small([0, 7.6], 'energy', 28, 15);
        const l = lines(fig, 312); l(46, `first: p = ${num(p)}, E = ${num(a[1], 3)}`, bold('yellow')); l(70, `second: p = ${num(q)}, E = ${num(b[1], 3)}`, bold('pink')); l(118, `sum: p = ${num(c[0])}, E = ${num(c[1], 3)}`, bold('green')); l(142, `mass of both together: ${num(M(), 3)}`, bold('green')); l(190, 'each particle alone: mass 1', bold('blue'));
      }
      const start = () => { p = 0.5; q = 1; }, now = () => `the mass is $${tex(M(), 3)}$.`;
      const goals = fig.goals({
        state: () => [p, q],
        targets: [
          { goal: 'Make the mass of both together $2.5$.', setup: start, check: () => near(M(), 2.5) || now(), hint: 'Let them fly against each other, with the total momentum $0$.', why: 'With the momenta $\\pm\\frac34$ each energy is $\\frac54$, and the total momentum is $0$. If they stick together, a body of mass $2.5$ rests there. The energy of motion has become mass.' },
          { goal: 'Let both particles move, and make the mass of both together $2$.', setup: start, check: () => (p === 0 || q === 0 ? 'one particle rests.' : near(M(), 2) || now()), hint: 'When does the sum of two arrows have the direction of each of them?', why: 'If both fly side by side with the same velocity, then in their own frame both rest. The mass is $1+1$.' },
          { goal: 'Make the mass of both together smaller than $2$.', setup: start, impossible: true, check: () => M() < 2 - 1e-9 || now(), why: 'In the frame with the total momentum $0$ the mass is the total energy, and each particle has at least the energy $1$ of its rest.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which of two events is first?
  order: {
    height: 290, last: 238,
    desc: 'Places to the right, time upwards. The event A is at 0, and the event B can be moved. The green line contains all events that are simultaneous with A for the frame S prime. The events that A can reach are washed orange.',
    draw(fig) {
      const V = view(fig, 145, 140, 40, [0, 0], 3.2, 3.1), s = fig.control('or-v', 0), so = fig.control('or-v-v'); /** @type {Pt} */ let z = [2, 1]; const v = () => +s.value / 10, w = () => boost(v(), z), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      const word = (/** @type {number} */ t) => (near(t, 0) ? 'at the same time' : t > 0 ? 'A is first' : 'B is first');
      function draw() {
        fig.clear(); so.textContent = num(v()); V.frame(); V.region([[0, 0], [3.1, 3.1], [-3.1, 3.1]], { fill: wash('orange', 20), stroke: 'none' }); light(V, [0, 0], 4); V.path([[-4, -4 * v()], [4, 4 * v()]], { stroke: paint('green'), 'stroke-width': 2.5 });
        V.dot([0, 0], 7, 'blue'); V.name([0, 0], 'A', 'blue', v() > 0 ? 14 : -14, 22); V.drag('B', 'the event B', z, { step: 0.5, ok: (/** @type {Pt} */ y) => Math.abs(y[0]) <= 2.5 && Math.abs(y[1]) <= 2.5 && (y[0] !== 0 || y[1] !== 0) }, (/** @type {Pt} */ y) => { z = y; change(); }); V.small([3.2, 0], 'x', -10, 17); V.small([0, 3.1], 't', 11, 15);
        const l = lines(fig, 312), q = square(z); l(46, `B: x = ${num(z[0])}, t = ${num(z[1])}`, bold('yellow')); l(70, `in S: ${word(z[1])}`); l(118, `speed of S': ${num(v())}`, bold('green')); l(142, `B: x' = ${num(w()[0])}, t' = ${num(w()[1])}`, bold('green')); l(166, `in S': ${word(w()[1])}`, bold('green')); l(214, q > 1e-9 ? 'no signal goes from A to B' : z[1] > 0 ? 'a signal can go from A to B' : 'a signal can go from B to A', bold('orange'));
      }
      const start = (/** @type {Pt} */ p, /** @type {number} */ k) => () => { z = p; s.value = k; }, later = () => (z[1] > 0 ? '' : 'in $S$ the event $A$ is not first.');
      const goals = fig.goals({
        state: () => [z, v()],
        targets: [
          { goal: 'Let $A$ be first in $S$ and $B$ be first in $S\'$.', setup: start([1, 2], 0), check: () => later() || w()[1] < -1e-9 || "in $S'$ the event $B$ is not first.", hint: 'The event $B$ must lie above the axis and below the green line.', why: 'No signal can go from $A$ to $B$, because it would have to be faster than light. So nobody is hurt if the two frames do not agree on the order.' },
          { goal: 'Take $B$ with $x\\ne0$. Let $A$ and $B$ happen at the same place in $S\'$.', setup: start([2, 1], 0), check: () => (z[0] === 0 ? 'here $x=0$.' : near(w()[0], 0) || `$x'=${tex(w()[0])}$.`), hint: 'Somebody must be able to be at both events.', why: 'This works exactly if a body can go from one event to the other. Then the order is the same in all frames.' },
          { goal: 'Let a signal be able to go from $A$ to $B$, and let $B$ be first in $S\'$.', setup: start([1, 2], 0), impossible: true, check: () => later() || (square(z) > 1e-9 ? 'no signal can go from $A$ to $B$.' : w()[1] < -1e-9 || "in $S'$ the event $A$ is first."), why: 'The green line has a slope between $-1$ and $1$. It never enters the orange region.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A signal to a moving friend and the answer.
  message: {
    height: 290, last: 214,
    desc: 'Places to the right, time upwards. A signal goes from 0 to a friend who moves away, and the friend answers. The answer comes back to the place 0 at the pink dot.',
    draw(fig) {
      const V = view(fig, 145, 140, 42, [1.5, 0.8], 3, 2.9), s = fig.control('me-u', 4), q = fig.control('me-v', 4), so = fig.control('me-u-v'), qo = fig.control('me-v-v'), u = () => +s.value / 2, v = () => +q.value / 10, change = () => { goals.update(); draw(); }; for (const i of [s, q]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); so.textContent = num(u()); qo.textContent = num(v()); V.frame(); const { at, back } = answer(u(), v()); light(V, [0, 0], 5); V.path([[1 - 3 * v(), -3], [1 + 4 * v(), 4]], { stroke: paint('blue'), 'stroke-width': 3 }); V.path([[0, -3], [0, 4]], { stroke: paint('yellow'), 'stroke-width': 3 });
        V.path([[0, 0], at], { stroke: paint('green'), 'stroke-width': 2.5 }); V.path([at, [0, back]], { stroke: paint('pink'), 'stroke-width': 2.5 }); V.dot([0, 0], 7, 'yellow'); if (V.inside(at)) V.dot(at, 6, 'blue'); if (V.inside([0, back])) V.dot([0, back], 7, 'pink'); V.small([4.5, 0], 'place', -22, 17); V.small([-1.5, 3.7], 'time', 20, 16);
        const l = lines(fig, 312); l(46, 'the signal starts at the time 0', bold('green')); l(82, `it reaches the friend at ${num(at[1])}`, bold('blue')); l(118, `the answer is back at ${num(back)}`, bold('pink')); l(142, V.inside([0, back]) ? '' : 'outside of the picture'); l(178, near(back, 0) ? 'exactly when the signal starts' : back < 0 ? 'before the signal starts' : 'after the signal starts');
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { s.value = a; q.value = b; }, now = () => `the answer is back at the time $${tex(answer(u(), v()).back)}$.`;
      const goals = fig.goals({
        state: () => [u(), v()],
        targets: [
          { goal: 'Let the answer be back before the signal starts.', setup: start(4, 4), check: () => answer(u(), v()).back < -1e-9 || now(), hint: 'Both the signal and the friend must be fast.', why: 'With such signals you could warn yourself about an accident that has already happened, and then avoid it. This is a contradiction. So we expect that no signal is faster than light.' },
          { goal: 'Let the answer be back exactly when the signal starts.', setup: start(4, 4), check: () => near(answer(u(), v()).back, 0) || now(), hint: 'Take a signal with twice the speed of light.', why: 'For the friend with $v=0.8$ the signal of the speed $2$ comes back at the start. A faster friend or a faster signal would bring the answer into the past.' },
          { goal: 'Take a signal that is not faster than light. Let the answer be back before the signal starts.', setup: start(2, 4), impossible: true, check: () => (u() > 1 ? 'this signal is faster than light.' : answer(u(), v()).back < -1e-9 || now()), why: 'Such a signal always goes up in the picture, in every frame, and so does the answer.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
