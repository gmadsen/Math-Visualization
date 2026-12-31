// ABOUTME: The figures of the page on variational methods: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/path-planes.mjs for the live figures.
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
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
const sum = (/** @type {number[]} */ a) => a.reduce((s, x) => s + x, 0);
/** The energy of a string over the places 0 to 6 with the heights 0, u, 0 and the weights g. @param {number[]} u @param {number[]} g */
export const energy = (u, g) => { const w = [0, ...u, 0]; return sum(w.slice(1).map((x, i) => (x - w[i]) ** 2 / 2)) + sum(u.map((x, i) => g[i] * x)); };
/** Its derivatives with respect to the heights. @param {number[]} u @param {number[]} g */
export const slope = (u, g) => { const w = [0, ...u, 0]; return u.map((x, i) => 2 * x - w[i] - w[i + 2] + g[i]); };
/** The time of a slide without friction along a polygon that starts at rest, in units in which the cycloid needs the time 1. The points are [x, depth], the end is [π, 2]. @param {number[][]} L */
export const slide = (L) => sum(L.slice(1).map((q, i) => (2 * Math.hypot(q[0] - L[i][0], q[1] - L[i][1])) / (Math.sqrt(L[i][1]) + Math.sqrt(q[1])))) / (Math.PI * Math.SQRT2);
/** The factors of a² and b² in the action of the path a sin(πt/T) + b sin(2πt/T) for T = πl, in units of π/4. @param {number} l */
export const factors = (l) => [1 / l - l, 4 / l - l];
/** The energy of a zigzag with n teeth and the slope s on the interval from 0 to 1: the integral of (u′² − 1)², and of u² if `both`. @param {number} n @param {number} s @param {boolean} both */
export const zigzag = (n, s, both) => (s * s - 1) ** 2 + (both ? (s * s) / (12 * n * n) : 0);
/** The energy of a straight change from −1 to 1 over the width w: the integral of e u′² + (1 − u²)²/e. @param {number} e @param {number} w */
export const wall = (e, w) => (4 * e) / w + (8 * w) / (15 * e);
/** A landscape with the valleys (−1, 0) and (1, 0) and two passes. @param {number[]} z */
export const land = ([x, y]) => (1 - x * x) ** 2 * (0.75 - 0.17 * y + 0.4 * (y * y - 1.44) ** 2) + 0.1 * y * y;
/** The highest point of a polygon in the landscape, and its height. @param {number[][]} L */
export const top = (L) => { let m = -1, z = L[0]; for (let i = 1; i < L.length; i++) for (let k = 0; k <= 60; k++) { const p = [0, 1].map((j) => L[i - 1][j] + (k / 60) * (L[i][j] - L[i - 1][j])), h = land(p); if (h > m) { m = h; z = p; } } return { h: m, z }; };
/** The heights of the two passes: they lie on the line x = 0. */
export const PASS = [1, -1].map((s) => Math.min(...range(1, 1900).map((i) => land([0, (s * i) / 1000]))));
/** The radii of the necks of the soap films between two rings of radius 1 at the distance d: the wide one first, none if d is too large. @param {number} d */
export const necks = (d) => { const f = (/** @type {number} */ c) => c * Math.cosh(d / (2 * c)) - 1, m = d / 2 / 1.1996786402577; if (f(m) > 0) return []; return [1, 0.02 * d].map((e) => { let a = m, b = e; for (let i = 0; i < 80; i++) { const c = (a + b) / 2; if (f(c) <= 0) a = c; else b = c; } return a; }); };
/** The area of a film with the neck c, divided by π. @param {number} d @param {number} c */
export const film = (d, c) => c * (d + c * Math.sinh(d / c));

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
  // A string with weights.
  string: {
    height: 300, last: 250,
    desc: 'A string between two fixed ends with five points that can be moved up and down. An arrow at a point shows in which direction the energy falls.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = /** @type {Record<string, number[]>} */ ({ e: [1, 1, 1, 1, 1], m: [0, 0, 3, 0, 0], z: [0, 0, 0, 0, 0] }); let g = 'e', u = [0, 0, 0, 0, 0]; const change = () => { goals.update(); draw(); }, show = fig.choice('vm-g', () => g, (/** @type {string} */ v) => { g = v; change(); }), X = (/** @type {number} */ i) => 42 * (i - 2), Y = (/** @type {number} */ h) => 18 + 18 * h, D = () => slope(u, G[g]), free = () => D().filter((d) => Math.abs(d) > 1e-9).length, J = () => energy(u, G[g]), low = () => -G[g].reduce((s, x, i) => s + (x * G[g].reduce((r, y, j) => r + (y * (Math.min(i, j) + 1) * (5 - Math.max(i, j))) / 6, 0)) / 2, 0);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.path([[X(-1), Y(0)], [X(5), Y(0)]], { stroke: paint('line'), 'stroke-width': 1.4 }); P.path([[X(-1), Y(0)], ...u.map((h, i) => /** @type {Pt} */ ([X(i), Y(h)])), [X(5), Y(0)]], { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); for (const i of [-1, 5]) P.dot([X(i), Y(0)], 5, paint('ink'));
        const d = D(); u.forEach((h, i) => { if (Math.abs(d[i]) > 1e-9) { const s = -Math.sign(d[i]); go(P, [X(i), Y(h) + 8 * s], [X(i), Y(h) + s * (12 + clamp(5 * Math.abs(d[i]), 7, 16))], 0, 'pink'); } P.drag(`u${i}`, `the point ${i + 1}`, [X(i), Y(h)], { step: 9, r: 7, color: paint(Math.abs(d[i]) > 1e-9 ? 'yellow' : 'green'), ok: () => true, by: (/** @type {Pt} */ e) => [X(i), Y(clamp(h + Math.sign(e[1]) / 2, -6, 3))], say: () => `height ${neg(h)}` }, (/** @type {Pt} */ w) => { const n = clamp(Math.round((w[1] - 18) / 9) / 2, -6, 3); if (n === h) return; u = u.map((x, j) => (j === i ? n : x)); change(); }); });
        const l = lines(fig, 312), f = free(); l(48, `energy: ${dec(J(), 2)}`, bold('blue')); l(84, f ? `${pts(f, 'point')} not in balance` : 'all points are in balance', bold(f ? 'pink' : 'green'));
      }
      const start = () => { g = 'e'; u = [0, 0, 0, 0, 0]; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), ...u],
        targets: [
          { goal: 'Take equal weights, and bring all points into balance.', setup: start, check: () => (g !== 'e' ? 'take equal weights.' : !free() || `there ${free() === 1 ? 'is still $1$ point' : `are still $${free()}$ points`} not in balance.`), hint: 'Follow the arrows. A point is in balance if it lies half a unit below the mean of its neighbours.', why: 'No small movement of a single point lowers the energy now. All derivatives are $0$, and the points lie on a parabola.' },
          { goal: 'Put the whole weight in the middle, and bring all points into balance.', setup: start, check: () => (g !== 'm' ? 'put the weight in the middle.' : !free() || `there ${free() === 1 ? 'is still $1$ point' : `are still $${free()}$ points`} not in balance.`), hint: 'What does a string without weight look like between two points?', why: 'Where no weight pulls, the string is straight. It bends only at the weight.' },
          { goal: 'Take equal weights, and find a position with an energy below $-8.75$.', setup: start, impossible: true, check: () => (g !== 'e' ? 'take equal weights.' : `the energy is $${dec(J(), 2)}$.`), why: 'The value $-8.75$ belongs to the position in balance. Each movement away from this position adds a sum of squares to the energy, so it is the minimum.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The fastest slide.
  fall: {
    height: 300, last: 250,
    desc: 'A path from the upper left to the lower right corner with five points that can be moved up and down, and the fastest path as a dashed curve.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Z0 = [3, 7, 10, 13, 17]; let k = [...Z0]; const change = () => { goals.update(); draw(); }, L = (q = k) => [[0, 0], ...q.map((v, i) => [(Math.PI * (i + 1)) / 6, v / 10]), [Math.PI, 2]], at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([80 * p[0] - 125.6, 104 - 80 * p[1]]), T = () => slide(L()), off = () => 100 * (T() - 1), line = slide([[0, 0], [Math.PI, 2]]);
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path(range(0, 60).map((i) => { const t = (Math.PI * i) / 60; return at([t - Math.sin(t), 1 - Math.cos(t)]); }), { fill: 'none', stroke: paint('green'), 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }); P.path(L().map(at), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); for (const p of [[0, 0], [Math.PI, 2]]) P.dot(at(p), 5, paint('ink'));
        k.forEach((v, i) => P.drag(`k${i}`, `the point ${i + 1}`, at(L()[i + 1]), { step: 8, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at([L()[i + 1][0], clamp(v - Math.sign(d[1]), 1, 27) / 10]), say: () => `${v / 10} below the start` }, (/** @type {Pt} */ w) => { const n = clamp(Math.round((104 - w[1]) / 8), 1, 27); if (n === v) return; k = k.map((x, j) => (j === i ? n : x)); change(); }));
        const l = lines(fig, 312); l(48, `time: ${dec(100 * T(), 1)}`, bold('yellow')); l(72, 'dashed curve: 100', bold('green')); l(96, `straight line: ${dec(100 * line, 1)}`); l(132, `${dec(off(), 1)} % longer than the best`);
      }
      const start = () => { k = [...Z0]; };
      const goals = fig.goals({
        state: () => [...k],
        targets: [
          { goal: 'Find a path whose time is less than $4$ percent longer than the best one.', setup: start, check: () => (off() < 4 || `it is $${dec(off(), 1)}$ percent longer.`), hint: 'Fall steeply at the beginning.', why: 'It pays to become fast early, even if the path becomes longer.' },
          { goal: 'Pass below the end point on the way, and still be faster than on the straight line.', setup: start, check: () => (Math.max(...k) <= 20 ? 'the path does not go below the end point.' : T() < line || 'this path is slower.'), hint: 'The end point lies $2$ units below the start.', why: 'The way up at the end costs little time, because the body is still fast there.' },
          { goal: 'Be faster than the dashed curve.', setup: start, impossible: true, check: () => `the time is $${dec(100 * T(), 1)}$.`, why: 'The dashed curve is the solution of the problem. The Euler–Lagrange equation gives it as the candidate, and one can prove that it is really the fastest path.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Is the resting path the minimum?
  wave: {
    height: 300, last: 250,
    desc: 'On the left the plane of the numbers a and b, green where the action is positive and pink where it is negative. On the right the path that belongs to the chosen point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'vm-l', 1, () => change()); let z = /** @type {Pt} */ ([0, 0]); const change = () => { goals.update(); draw(); }, l0 = () => 0.5 + T.v / 4, J = () => { const [A, B] = factors(l0()); return A * z[0] ** 2 + B * z[1] ** 2; }, C = -72, S = 56, U = 16, sign = (/** @type {number} */ x) => (x > 1e-9 ? '+' : x < -1e-9 ? '−' : '0');
      function draw() {
        const l1 = l0(), [A, B] = factors(l1), box = (/** @type {Pt[]} */ q, /** @type {string} */ c) => P.path(q.map(([x, y]) => /** @type {Pt} */ ([C + x, y])), { close: 1, fill: wash(c, 24), stroke: 'none' }); T.show(`${dec(l1, 2)} π`); fig.clear(); frame(P, 142, 126);
        box([[-S, -S], [S, -S], [S, S], [-S, S]], A < -1e-9 && B < 1e-9 ? 'pink' : 'green'); if (A < -1e-9 && B > 1e-9) { const k = Math.sqrt(-A / B); for (const s of [1, -1]) { P.path((k <= 1 ? [[0, 0], [S, k * S], [S, -k * S]] : [[0, 0], [S / k, S], [S, S], [S, -S], [S / k, -S]]).map(([x, y]) => /** @type {Pt} */ ([C + s * x, y])), { close: 1, fill: 'var(--inset)', stroke: 'none' }); P.path((k <= 1 ? [[0, 0], [S, k * S], [S, -k * S]] : [[0, 0], [S / k, S], [S, S], [S, -S], [S / k, -S]]).map(([x, y]) => /** @type {Pt} */ ([C + s * x, y])), { close: 1, fill: wash('pink', 30), stroke: 'none' }); } }
        P.path([[C - S, 0], [C + S, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.path([[C, -S], [C, S]], { stroke: paint('mute'), 'stroke-width': 1.2 }); P.text([C + S, 0], 'a', { ...NUM, 'font-size': 14 }, 8, 5); P.text([C, S], 'b', { ...NUM, 'font-size': 14 }, 0, -7);
        const X = (/** @type {number} */ t) => 12 + (118 * t * l1) / 2.5, Y = (/** @type {number} */ y) => 17 * y; P.path([[8, 0], [134, 0]], { stroke: paint('line'), 'stroke-width': 1.4 }); P.path(range(0, 48).map((i) => { const t = i / 48; return /** @type {Pt} */ ([X(t), Y(z[0] * Math.sin(Math.PI * t) + z[1] * Math.sin(2 * Math.PI * t))]); }), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.8 }); for (const t of [0, 1]) P.dot([X(t), 0], 4, paint('ink')); P.text([X(1), 0], 'T', { ...SMALL, 'font-size': 13 }, 0, 20);
        P.drag('z', 'the numbers a and b', [C + U * z[0], U * z[1]], { step: 1, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => [C + U * clamp(z[0] + d[0], -3, 3), U * clamp(z[1] + d[1], -3, 3)], say: () => `a = ${neg(z[0])}, b = ${neg(z[1])}` }, (/** @type {Pt} */ w) => { const n = /** @type {Pt} */ ([clamp(Math.round((w[0] - C) / U), -3, 3) || 0, clamp(Math.round(w[1] / U), -3, 3) || 0]); if (n[0] === z[0] && n[1] === z[1]) return; z = n; change(); });
        const l = lines(fig, 312), v = J(); l(48, `a = ${neg(z[0])}, b = ${neg(z[1])}`); l(72, `action: ${dec(v, 2)}`, bold(v < -1e-9 ? 'pink' : v > 1e-9 ? 'green' : 'yellow')); l(108, `sign in the direction a: ${sign(A)}`); l(132, `sign in the direction b: ${sign(B)}`);
      }
      const start = () => { z = [0, 0]; T.v = 1; };
      const goals = fig.goals({
        state: () => [T.v, ...z],
        targets: [
          { goal: 'Find a time $T$ and a path whose action is negative.', setup: start, check: () => (J() < -1e-9 || `the action is $${dec(J(), 2)}$.`), hint: 'Take a longer time.', why: 'The resting path has the action $0$. So it is not the minimum for this $T$. But all its first derivatives are still $0$.' },
          { goal: 'Find a path with $a=0$ whose action is negative.', setup: start, check: () => (z[0] ? 'here $a$ is not $0$.' : J() < -1e-9 || `the action is $${dec(J(), 2)}$.`), why: 'For $T\\gt2\\pi$ the second direction becomes negative too.' },
          { goal: 'Take $T=0.75\\,\\pi$, and find a path with a negative action.', setup: start, impossible: true, check: () => (T.v !== 1 ? 'take $T=0.75\\,\\pi$.' : `the action is $${dec(J(), 2)}$.`), why: 'For $T\\lt\\pi$ both signs are positive. The same holds for all further directions $\\sin\\frac{k\\pi t}T$. So the resting path is the minimum.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A minimum that is missing.
  teeth: {
    height: 300, last: 250,
    desc: 'A zigzag line over an interval. The number of its teeth and its slope can be chosen.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'vm-n', 0, () => change()), S = slider(fig, 'vm-s', 2, () => change()); let k = 'b'; const change = () => { goals.update(); draw(); }, show = fig.choice('vm-j', () => k, (/** @type {string} */ v) => { k = v; change(); }), n = () => N.v + 1, s = () => S.v / 4, J = () => zigzag(n(), s(), k === 'b');
      function draw() {
        show(); N.show(String(n())); S.show(dec(s(), 2)); fig.clear(); frame(P, 142, 126); P.path([[-120, -90], [120, -90]], { stroke: paint('line'), 'stroke-width': 1.6 }); const h = (120 * s()) / n(); P.path(range(0, 2 * n()).map((i) => /** @type {Pt} */ ([-120 + (120 * i) / n(), -90 + (i % 2 ? h : 0)])), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); for (const [x, t] of /** @type {[number, string][]} */ ([[-120, '0'], [120, '1']])) P.text([x, -90], t, { ...SMALL, 'font-size': 13 }, 0, 20);
        const l = lines(fig, 312), a = (s() * s() - 1) ** 2, b = (s() * s()) / (12 * n() * n()); l(48, `slope part: ${dec(a, 4)}`, bold('blue')); if (k === 'b') l(72, `height part: ${dec(b, 4)}`, bold('green')); l(108, `value: ${dec(J(), 4)}`, bold('yellow'));
      }
      const start = () => { k = 'b'; N.v = 0; S.v = 2; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), N.v, S.v],
        targets: [
          { goal: 'Take both parts, and find a value below $0.01$.', setup: start, check: () => (k !== 'b' ? 'take both parts.' : J() < 0.01 || `the value is $${dec(J(), 4)}$.`), hint: 'Which slope costs nothing?', why: 'With the slopes $1$ and $-1$ the first part is $0$. More teeth make the line lower, so the second part becomes small.' },
          { goal: 'Take only the slope part, and find a function with the value $0$.', setup: start, check: () => (k !== 's' ? 'take only the slope part.' : J() === 0 || `the value is $${dec(J(), 4)}$.`), why: 'Now each number of teeth gives a minimum. There are many minima.' },
          { goal: 'Take both parts, and find a function with the value $0$.', setup: start, impossible: true, check: () => (k !== 'b' ? 'take both parts.' : `the value is $${dec(J(), 4)}$.`), why: 'If the second part is $0$, then $u=0$ everywhere. But then the slope is $0$, and the first part is $1$. So there is no minimum, although the values come as near to $0$ as we like.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The price of a change.
  wall: {
    height: 300, last: 250,
    desc: 'A curve that is −1 on the left and 1 on the right, with a straight piece between them whose width can be chosen.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), W = slider(fig, 'vm-w', 0, () => change()), E = /** @type {Record<string, number>} */ ({ a: 0.2, b: 0.1, c: 0.05 }); let k = 'a'; const change = () => { goals.update(); draw(); }, show = fig.choice('vm-e', () => k, (/** @type {string} */ v) => { k = v; change(); }), w = () => (W.v + 1) / 20, J = () => wall(E[k], w());
      function draw() {
        show(); W.show(dec(w(), 2)); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => 226 * (x - 0.5), Y = (/** @type {number} */ y) => 80 * y, a = 0.5 - w() / 2, b = 0.5 + w() / 2; P.path([[X(a), -110], [X(b), -110], [X(b), 110], [X(a), 110]], { close: 1, fill: wash('pink', 18), stroke: 'none' }); for (const y of [-1, 1]) P.path([[X(0), Y(y)], [X(1), Y(y)]], { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); P.path([[X(0), 0], [X(1), 0]], { stroke: paint('line'), 'stroke-width': 1.2 }); P.path([[X(0), Y(-1)], [X(a), Y(-1)], [X(b), Y(1)], [X(1), Y(1)]], { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); P.text([-126, 80], '1', { ...SMALL, 'font-size': 13 }, 0, 5); P.text([-126, -80], '−1', { ...SMALL, 'font-size': 13 }, -1, 5);
        const l = lines(fig, 312), e = E[k]; l(48, `slope part: ${dec((4 * e) / w(), 2)}`, bold('blue')); l(72, `height part: ${dec((8 * w()) / (15 * e), 2)}`, bold('pink')); l(108, `energy: ${dec(J(), 2)}`, bold('yellow'));
      }
      const start = () => { k = 'a'; W.v = 0; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), W.v],
        targets: [
          { goal: 'Take $\\varepsilon=0.2$, and find a width with an energy below $3$.', setup: start, check: () => (k !== 'a' ? 'take $\\varepsilon=0.2$.' : J() < 3 || `the energy is $${dec(J(), 2)}$.`), hint: 'Make both parts equally large.', why: 'A steep change costs much slope. A slow change stays too long between the two values.' },
          { goal: 'Take $\\varepsilon=0.05$, and find a width with an energy below $3$.', setup: start, check: () => (k !== 'c' ? 'take $\\varepsilon=0.05$.' : J() < 3 || `the energy is $${dec(J(), 2)}$.`), hint: 'The change has to become steeper.', why: 'The best width is always about $2.7\\,\\varepsilon$, and the energy is the same as before. So for small $\\varepsilon$ the energy counts only the number of changes.' },
          { goal: 'Find a width with an energy below $2.6$.', setup: start, impossible: true, check: () => `the energy is $${dec(J(), 2)}$.`, why: 'Each change from $-1$ to $1$ costs at least $\\frac83$, with any shape and any $\\varepsilon$. The proof is in the text below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Over the mountain.
  pass: {
    height: 300, last: 250,
    desc: 'A landscape from above, brighter where it is higher, with two valleys. A path with three movable points leads from one valley to the other.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 60, at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]), Z0 = [[-0.5, 0], [0, 0], [0.5, 0]]; let z = Z0.map((p) => [...p]); const change = () => { goals.update(); draw(); }, L = () => [[-1, 0], ...z, [1, 0]], M = () => top(L()), south = () => { const Q = L(), y = /** @type {number[]} */ ([]); for (let i = 1; i < Q.length; i++) { const [p, q] = [Q[i - 1], Q[i]]; if (p[0] * q[0] <= 0 && p[0] !== q[0]) y.push(p[1] + ((q[1] - p[1]) * p[0]) / (p[0] - q[0])); } return y.length > 0 && y.every((v) => v < 0); };
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const i of range(0, 13)) for (const j of range(0, 11)) { const x = -140 + 20 * i, y = -120 + 20 * j, h = land([(x + 10) / U, (y + 10) / U]); P.path(corners(x, y, 20, 20), { close: 1, fill: wash('violet', Math.round(clamp(42 * h, 0, 70))), stroke: 'none', 'shape-rendering': 'crispEdges' }); }
        P.path(L().map(at), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 }); const { h, z: m } = M(); ring(P, at(m), 10, { fill: 'none', stroke: paint('pink'), 'stroke-width': 2.6 }); for (const x of [-1, 1]) P.dot(at([x, 0]), 6, paint('green'));
        z.forEach((p, i) => P.drag(`z${i}`, `the point ${i + 1} of the path`, at(p), { step: 15, r: 6.5, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at([clamp(p[0] + d[0] / 4, -2, 2), clamp(p[1] + d[1] / 4, -1.75, 1.75)]), say: () => `(${neg(p[0])}, ${neg(p[1])})` }, (/** @type {Pt} */ w) => { const n = [clamp(Math.round(w[0] / 15) / 4, -2, 2) || 0, clamp(Math.round(w[1] / 15) / 4, -1.75, 1.75) || 0]; if (n[0] === p[0] && n[1] === p[1]) return; z = z.map((q, j) => (j === i ? n : q)); change(); }));
        const l = lines(fig, 312); l(48, 'highest point of the path:'); l(72, dec(h, 2), bold('pink')); l(108, 'both valleys: 0', bold('green'));
      }
      const start = () => { z = Z0.map((p) => [...p]); };
      const goals = fig.goals({
        state: () => [...z.flat()],
        targets: [
          { goal: 'Find a path whose highest point lies below $0.9$.', setup: start, check: () => (M().h < 0.9 || `the highest point is at $${dec(M().h, 2)}$.`), hint: 'Go around the mountain in the middle.', why: 'The path uses the lower one of two passes. At a pass the ground is flat: it rises along the ridge and falls into both valleys.' },
          { goal: 'Take the way below the mountain in the picture. Find a path there whose highest point lies below $1.2$.', setup: start, check: () => (!south() ? 'the path does not pass below the mountain.' : M().h < 1.2 || `the highest point is at $${dec(M().h, 2)}$.`), hint: 'Try the points $1.75$ units apart, not too near to the mountain.', why: 'There is a second pass, and it is higher. It is a point with all derivatives $0$ too.' },
          { goal: 'Find a path whose highest point lies below $0.65$.', setup: start, impossible: true, check: () => `the highest point is at $${dec(M().h, 2)}$.`, why: 'Each path has to cross the ridge between the two valleys, and its lowest point has the height $0.69$. So this is the smallest possible maximum.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A curve with a hinge.
  hinge: {
    height: 300, last: 250,
    desc: 'Two pieces of a curve on a straight line. They are joined by a hinge at the top, and the triangle below the hinge changes with the angle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), T = slider(fig, 'vm-a', 2, () => change()), R = /** @type {Record<string, Pt>} */ ({ p: [3, 4], q: [2.75, 4.25] }); let k = 'p'; const change = () => { goals.update(); draw(); }, show = fig.choice('vm-p', () => k, (/** @type {string} */ v) => { k = v; change(); }), deg = () => 30 + 10 * T.v, tri = () => (R[k][0] * R[k][1] * Math.sin((deg() * Math.PI) / 180)) / 2, cap = (/** @type {number} */ c) => { const s = 0.3 * c, r = (c * c) / (8 * s) + s / 2, f = 2 * Math.asin(c / 2 / r); return { s, r, f, area: (r * r * (f - Math.sin(f))) / 2 }; }, caps = () => R[k].reduce((s, c) => s + cap(c).area, 0), part = () => tri() / ((R[k][0] * R[k][1]) / 2);
      function draw() {
        show(); T.show(`${deg()}°`); fig.clear(); frame(P, 142, 126); const [b, c] = R[k], U = 27, g = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos((deg() * Math.PI) / 180)), x = (b * b - c * c + g * g) / (2 * g), y = Math.sqrt(Math.max(0, b * b - x * x)), m = (Math.min(0, x) + Math.max(g, x)) / 2, at = (/** @type {number} */ u, /** @type {number} */ v) => /** @type {Pt} */ ([U * (u - m), -84 + U * v]), A = [x, y];
        const arc = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d], { s, r, f } = cap(d); return range(0, 24).map((i) => { const t = -f / 2 + (f * i) / 24, a = r * Math.sin(t), h = r * Math.cos(t) - (r - s); return at((p[0] + q[0]) / 2 + (a * (q[0] - p[0])) / d + h * n[0], (p[1] + q[1]) / 2 + (a * (q[1] - p[1])) / d + h * n[1]); }); };
        for (const [p, q] of [[[0, 0], A], [A, [g, 0]]]) P.path(arc(p, q), { close: 1, fill: wash('blue', 26), stroke: 'none' }); P.path([at(0, 0), at(A[0], A[1]), at(g, 0)], { close: 1, fill: wash(part() > 0.9999 ? 'green' : 'yellow', 32), stroke: 'none' }); P.path([[-136, -84], [136, -84]], { stroke: paint('mute'), 'stroke-width': 1.6 }); for (const [p, q] of [[[0, 0], A], [A, [g, 0]]]) P.path(arc(p, q), { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); P.dot(at(A[0], A[1]), 6, paint('yellow'));
        const l = lines(fig, 312); l(48, `triangle: ${dec(tri(), 2)}`, bold(part() > 0.9999 ? 'green' : 'yellow')); l(72, `blue parts: ${dec(caps(), 2)}`, bold('blue')); l(108, `whole area: ${dec(tri() + caps(), 2)}`, BOLD);
      }
      const start = () => { k = 'p'; T.v = 2; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), T.v],
        targets: [
          { goal: 'Make the area as large as possible.', setup: start, check: () => (part() > 0.9999 || (deg() < 90 ? 'a larger angle gives more area.' : 'a smaller angle gives more area.')), hint: 'Only the triangle changes.', why: 'The length of the curve and the blue parts have not changed. The triangle is largest for a right angle.' },
          { goal: 'Move the hinge to the other place. Make the triangle half as large as it can be there.', setup: start, check: () => (k !== 'q' ? 'move the hinge to the other place.' : Math.abs(part() - 0.5) < 1e-6 || `the quotient is $${dec(part(), 2)}$.`), hint: 'The area is $\\frac12bc\\sin\\alpha$.', why: '$\\sin30^\\circ=\\sin150^\\circ=\\frac12$. For each place of the hinge the right angle is best.' },
          { goal: 'Find an angle that is not $90$ degrees and has the largest area.', setup: start, impossible: true, check: () => (deg() === 90 ? 'this is $90$ degrees.' : `the triangle reaches only $${dec(100 * part(), 1)}$ percent of its largest area.`), why: 'The two sides of the triangle are fixed, and $\\sin\\alpha\\lt1$ for all other angles between $0$ and $180$ degrees.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A soap film between two rings.
  film: {
    height: 300, last: 250,
    desc: 'Two rings with a soap film between them, seen from the side.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'vm-d', 2, () => change()); let k = 'w'; const change = () => { goals.update(); draw(); }, show = fig.choice('vm-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), d = () => (D.v + 1) / 5, C = () => necks(d()), c = () => C()[k === 'w' ? 0 : 1], S = () => film(d(), c());
      function draw() {
        show(); D.show(dec(d(), 1)); fig.clear(); frame(P, 142, 126); const U = 84, h = d() / 2, r = c(), oval = (/** @type {number} */ x) => range(0, 40).map((i) => /** @type {Pt} */ ([U * x + 13 * Math.cos((Math.PI * i) / 20), U * Math.sin((Math.PI * i) / 20)]));
        if (r) { const line = (/** @type {number} */ s) => range(0, 40).map((i) => { const x = -h + (2 * h * i) / 40; return /** @type {Pt} */ ([U * x, s * U * r * Math.cosh(x / r)]); }); P.path([...line(1), ...line(-1).reverse()], { close: 1, fill: wash('blue', 28), stroke: 'none' }); for (const s of [1, -1]) P.path(line(s), { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 }); } else for (const x of [-h, h]) P.path(oval(x), { close: 1, fill: wash('blue', 34), stroke: 'none' });
        for (const x of [-h, h]) P.path(oval(x), { close: 1, fill: 'none', stroke: paint('yellow'), 'stroke-width': 3 });
        const l = lines(fig, 312); if (r) { l(48, `neck: ${dec(r, 2)}`); l(72, `area of the film: ${dec(S(), 2)} π`, bold('blue')); l(96, 'two disks: 2 π', bold('yellow')); l(132, S() < 2 ? 'the film is smaller' : 'the disks are smaller', BOLD); } else { l(48, 'no film from ring to ring', bold('pink')); l(72, 'two disks: 2 π', bold('yellow')); }
      }
      const start = () => { k = 'w'; D.v = 2; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), D.v],
        targets: [
          { goal: 'Find a wide film whose area is larger than that of the two disks.', setup: start, check: () => (k !== 'w' ? 'take the wide film.' : !c() ? 'here there is no film.' : S() > 2 || `the area is $${dec(S(), 2)}\\,\\pi$.`), hint: 'Pull the rings apart, but not too far.', why: 'The film is still a solution of the equation, and it is smaller than all films near to it. But the two disks are better.' },
          { goal: 'Find a distance at which there is no film between the rings.', setup: start, check: () => (!c() || 'there is a film.'), why: 'For a distance above $1.33$ the equation has no solution that ends at both rings. A real film breaks and becomes two disks.' },
          { goal: 'Find a distance at which the narrow film is smaller than the wide one.', setup: start, impossible: true, check: () => (!c() ? 'here there is no film.' : `the narrow one has the area $${dec(film(d(), C()[1]), 2)}\\,\\pi$, the wide one $${dec(film(d(), C()[0]), 2)}\\,\\pi$.`), why: 'The narrow film is a solution too, but it is not even a minimum among the films near to it. In section 6 such a point was a pass.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
