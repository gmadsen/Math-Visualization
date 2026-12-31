// ABOUTME: The figures of the page on continued fractions: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/fraction-planes.mjs for the live figures.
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
/** @param {number} a @param {number} b @returns {number} */
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** The continued fraction of a / b. @param {number} a @param {number} b @returns {number[]} */
export const quotients = (a, b) => (b ? [Math.floor(a / b), ...quotients(b, a % b)] : []);
/** The convergents [p, q] of a list of partial quotients. @param {number[]} L @returns {Pt[]} */
export const convergents = (L) => { let a = /** @type {Pt} */ ([0, 1]), b = /** @type {Pt} */ ([1, 0]); return L.map((n) => { [a, b] = [b, [n * b[0] + a[0], n * b[1] + a[1]]]; return b; }); };
/** The point (q, p) with 1 <= q <= n for which |q a / b - p| is smallest; of several, the one with the smallest q and then p. @param {number} a @param {number} b @param {number} n @returns {Pt} */
export const nearest = (a, b, n) => { let best = /** @type {Pt} */ ([1, 0]), d = Infinity; for (const q of range(1, n)) for (const p of [Math.floor((q * a) / b), Math.floor((q * a) / b) + 1]) { const e = Math.abs(b * p - a * q); if (e < d) { d = e; best = [q, p]; } } return best; };
/** The numbers q^2 |x - p/q| for the first n convergents of x = [a; b, a, b, ...]. @param {number} a @param {number} b @param {number} n */
export const quality = (a, b, n) => { const L = range(0, n + 40).map((i) => (i % 2 ? b : a)), C = convergents(L.slice(0, n)); return range(0, n - 1).map((i) => { const t = L.slice(i + 1).reduceRight((s, v) => v + (s ? 1 / s : 0), 0); return 1 / (t + (i ? C[i - 1][1] / C[i][1] : 0)); }); };
/** The square root of D: the whole part and the period. @param {number} D @returns {{ first: number, period: number[] }} */
export const root = (D) => { const r = Math.floor(Math.sqrt(D)), P = /** @type {number[]} */ ([]); let m = 0, d = 1, a = r; do { m = d * a - m; d = (D - m * m) / d; a = Math.floor((r + m) / d); P.push(a); } while (a !== 2 * r); return { first: r, period: P }; };
/** The convergent before the end of the first period, a solution of x^2 - D y^2 = ±1. @param {number} D @returns {Pt} */
export const pell = (D) => { const { first, period } = root(D); return convergents([first, ...period.slice(0, -1)])[period.length - 1]; };
/** The exponents that the theorems give for a number of degree d. @param {number} d */
export const exponents = (d) => /** @type {Record<string, number>} */ ({ L: d, T: d / 2 + 1, S: 2 * Math.sqrt(d), D: Math.sqrt(2 * d), R: 2 });
/** Replace the number i of a triple by the other root. @param {number[]} t @param {number} i */
export const jump = (t, i) => t.map((v, j) => (j === i ? 3 * t[(i + 1) % 3] * t[(i + 2) % 3] - v : v));
/** The constant that belongs to a Markoff number. @param {number} m */
export const constant = (m) => Math.sqrt(9 - 4 / (m * m));

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: 28 }, (_, i) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / 14), z[1] + r * Math.sin((Math.PI * i) / 14)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */

/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */

/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

export const FIGURES = {
  // Cut squares from a rectangle.
  squares: {
    height: 300, last: 250,
    desc: 'A rectangle that is filled with squares: first the largest ones that fit, then smaller ones.',
    draw(fig) {
      const HUE = ['blue', 'yellow', 'green', 'pink', 'violet', 'orange', 'cyan'], P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'kf-a', 16, () => change()), B = slider(fig, 'kf-b', 11, () => change()); const change = () => { goals.update(); draw(); }, L = () => quotients(A.v, B.v), last = () => L()[L().length - 1];
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const s = Math.min(256 / A.v, 190 / B.v); let x = (-s * A.v) / 2, y = (-s * B.v) / 2 + 14, w = A.v, h = B.v; const l0 = L(); l0.forEach((n, i) => { const e = Math.min(w, h), f = HUE[i % 7]; for (const j of range(0, n - 1)) { const z = /** @type {Pt} */ (i % 2 ? [x, y + j * e * s] : [x + j * e * s, y]); P.path(corners(...z, e * s, e * s), { close: 1, fill: wash(f, 34), stroke: paint(f), 'stroke-width': 1.5 }); if (e * s > 21) P.text([z[0] + (e * s) / 2, z[1] + (e * s) / 2], String(e), { ...NUM, 'font-size': e * s > 40 ? 16 : 12 }, 0, 5); } if (i % 2) { y += n * e * s; h -= n * e; } else { x += n * e * s; w -= n * e; } }); P.text([0, -106], `${A.v} by ${B.v}`, NUM, 0, 5);
        const l = lines(fig, 312); let a = A.v, b = B.v; l0.slice(0, 7).forEach((n, i) => { const r = a - n * b; l(48 + 24 * i, `${a} = ${n} · ${b} + ${r}`, bold(HUE[i % 7])); [a, b] = [b, r]; }); l(48 + 24 * l0.length + 12, `${A.v}/${B.v} = [${l0[0]}${l0.length > 1 ? `; ${l0.slice(1).join(', ')}` : ''}]`, BOLD);
      }
      const start = () => { A.v = 16; B.v = 11; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find a rectangle that needs exactly one square, then two, and then three.', setup: start, check: () => (L().filter((n) => n).join() === '1,2,3' || `the numbers are ${L().join(', ')}.`), hint: 'Begin at the end: three squares of side $1$, then two of side $3$.', why: 'The longer side divided by the shorter one is $\\frac{10}7=1+\\frac1{2+\\frac13}$. The numbers of squares are the numbers in the continued fraction.' },
          { goal: 'Find a rectangle that needs squares of six different sizes.', setup: start, check: () => (L().filter((n) => n).length >= 6 || `there are ${L().filter((n) => n).length === 1 ? 'only squares of one size' : `$${L().filter((n) => n).length}$ sizes`}.`), hint: 'The numbers of squares must be small. Try $21$ by $13$ or something like it.', why: 'Many steps with small numbers need sides like $13$ and $21$. These are Fibonacci numbers. Each step then takes away as little as possible.' },
          { goal: 'Find a rectangle that is not a square and that has exactly one smallest square.', setup: start, impossible: true, check: () => (A.v === B.v ? 'this rectangle is a square.' : `the smallest size occurs $${last()}$ times.`), why: 'The smallest squares fill a strip. If the strip were just one square, its side would be the side of the squares before, and we would have cut it off one step earlier. So the last number is at least $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which point is nearest to the line?
  slope: {
    height: 300, last: 250,
    desc: 'A grid of points and a line from the corner. Yellow points belong to the convergents. The green ring is the point nearest to the line left of the dashed border.',
    draw(fig) {
      const U = 15, P = fig.plane(152, 140, 1, 142, 126, true), Q = slider(fig, 'kf-n', 5, () => change()); let k = 22; const at = (/** @type {number} */ q, /** @type {number} */ p) => /** @type {Pt} */ ([-114 + U * q, -106 + U * p]), change = () => { goals.update(); draw(); }, C = () => convergents(quotients(k, 60)).filter(([p, q]) => p + q > 0 && q <= 14), N = () => nearest(k, 60, Q.v), keep = (/** @type {number} */ v) => Math.max(0, Math.min(60, Math.round(v))), hit = () => C().some(([p, q]) => q === N()[0] && p === N()[1]);
      function draw() {
        Q.show(String(Q.v)); fig.clear(); frame(P, 142, 126); const c = C(), n = N(); P.path([at(Q.v + 0.5, -0.7), at(Q.v + 0.5, 14.8)], { stroke: paint('mute'), 'stroke-dasharray': '5 4' }); P.path([at(0, 0), at(14.6, (14.6 * k) / 60)], { stroke: paint('blue'), 'stroke-width': 2 }); for (const q of range(1, 14)) for (const p of range(0, 14)) if (!c.some((z) => z[0] === p && z[1] === q)) P.dot(at(q, p), 2, paint('mute')); for (const [p, q] of c) P.dot(at(q, p), 5, paint('yellow')); ring(P, at(...n), 10, { stroke: paint('green'), 'stroke-width': 2.4 });
        P.drag('s', 'the slope α', at(14.6, (14.6 * k) / 60), { step: 1, r: 7, color: paint('blue'), ok: () => true, by: (/** @type {Pt} */ d) => at(14.6, (14.6 * keep(k + d[1])) / 60), say: () => `α = ${dec(k / 60)}` }, (/** @type {Pt} */ w) => { const v = keep(((w[1] + 106) / U / 14.6) * 60); if (v === k) return; k = v; change(); });
        const l = lines(fig, 312), q = quotients(k, 60); l(48, `α = ${dec(k / 60, 4)}`, bold('blue')); l(72, `= [${q[0]}${q.length > 1 ? `; ${q.slice(1).join(', ')}` : ''}]`, bold('blue')); l(108, 'convergents:'); l(132, c.map(([p, r]) => `${p}/${r}`).join(', '), bold('yellow')); l(168, `nearest up to q = ${Q.v}:`); l(192, `${n[1]}/${n[0]}, |qα − p| = ${dec(Math.abs((n[0] * k) / 60 - n[1]), 3)}`, bold('green'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ n) => () => { k = a; Q.v = n; };
      const goals = fig.goals({
        state: () => [k, Q.v],
        targets: [
          { goal: 'Take the border at $q=12$. Find a slope for which $\\frac57$ is the nearest point.', setup: start(22, 12), check: () => (Q.v !== 12 ? 'move the border to $12$.' : N().join() === '7,5' || `the nearest point is $\\frac{${N()[1]}}{${N()[0]}}$.`), hint: 'The line must pass very close to the point $(7,5)$.', why: 'For such a slope $\\frac57$ is a convergent. The other points up to $q=12$ are farther from the line.' },
          { goal: 'Take the border at $q=12$ and a slope different from $\\frac12$. Find one for which $\\frac12$ is the nearest point.', setup: start(22, 12), check: () => (Q.v !== 12 ? 'move the border to $12$.' : k === 30 ? 'the slope is $\\frac12$.' : N().join() === '2,1' || `the nearest point is $\\frac{${N()[1]}}{${N()[0]}}$.`), hint: 'Go very close to $\\frac12$.', why: 'Look at the list: after the number that leads to $\\frac12$ a large number follows. A large number means that the fraction before it is very good.' },
          { goal: 'Find a slope and a border for which the nearest point is not yellow.', setup: start(22, 5), impossible: true, check: () => (hit() ? 'the nearest point is a convergent.' : 'the nearest point is not a convergent.'), why: 'The nearest point is always a convergent. This follows from the theorem below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How good are the convergents?
  quality: {
    height: 300, last: 250,
    desc: 'Points show the number q² times the distance for each convergent. Dashed lines mark one half and one over the square root of 5.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'kf-c', 2, () => change()), B = slider(fig, 'kf-d', 1, () => change()); const change = () => { goals.update(); draw(); }, V = () => quality(A.v, B.v, 10), Y = (/** @type {number} */ v) => -98 + 196 * v, F = 1 / Math.sqrt(5);
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); P.path([[-104, Y(1.06)], [-104, Y(0)], [134, Y(0)]], { stroke: paint('ink') }); for (const [v, t, d] of /** @type {[number, string, number][]} */ ([[0.5, '1/2', -11], [F, '1/√5', 15], [1, '1', 0]])) { P.path([[-104, Y(v)], [134, Y(v)]], { stroke: paint(v === F ? 'pink' : 'mute'), 'stroke-dasharray': '5 4' }); P.text([-139, Y(v)], t, { ...SMALL, 'text-anchor': 'start', 'font-size': 11, ...(v === F ? { fill: paint('pink') } : {}) }, 0, d ? (d > 0 ? 10 : -1) : 4); }
        V().forEach((v, i) => { P.dot([-90 + 24 * i, Y(v)], 5, paint(v < F ? 'green' : v < 0.5 ? 'yellow' : 'blue')); P.text([-90 + 24 * i, Y(0)], String(i), { ...SMALL, 'font-size': 11 }, 0, 15); });
        const l = lines(fig, 312), v = V(); l(48, `x = [${A.v}; ${B.v}, ${A.v}, ${B.v}, …]`, BOLD); l(84, 'height of a point:'); l(108, 'q² · |x − p/q|', BOLD); l(144, `number 8: ${dec(v[8])}`); l(168, `number 9: ${dec(v[9])}`); l(204, 'green: below 1/√5', bold('green'));
      }
      const start = () => { A.v = 2; B.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find $a$ and $b$ for which no point from number $2$ on lies below $0.4$.', setup: start, check: () => (V().slice(2).every((v) => v >= 0.4) || 'some points are lower.'), hint: 'Small numbers make bad convergents.', why: 'This is the golden ratio $\\frac{1+\\sqrt5}2=[1;1,1,\\dots]$. Its points tend to $\\frac1{\\sqrt5}\\approx0.447$. No other number is so hard to approximate, except the ones that end with the same tail.' },
          { goal: 'Find $a$ and $b$ for which every second point lies below $0.15$, and the others lie above $0.7$.', setup: start, check: () => (((v) => [0, 1].some((s) => v.slice(2).every((x, i) => (i % 2 === s ? x < 0.15 : x > 0.7))))(V()) || 'not yet.'), hint: 'One of the numbers must be large and the other one small.', why: 'Before a large number the convergent is very good. Before a $1$ it is bad.' },
          { goal: 'Find $a$ and $b$ for which all points from number $2$ on lie above the pink line.', setup: start, impossible: true, check: () => (V().slice(2).every((v) => v > F) ? 'some points are on the other side in the exact values.' : 'some points are green.'), why: 'Of three convergents in a row at least one lies below $\\frac1{\\sqrt5}$. For the golden ratio every second point is below the line, but only by a little.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Look for the period.
  period: {
    height: 300, last: 250,
    desc: 'The continued fraction of the square root of D as a row of boxes: the whole part, and then the numbers that repeat.',
    draw(fig) {
      const LIST = range(2, 40).filter((n) => Math.sqrt(n) % 1), P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'kf-r', 5, () => change()); const change = () => { goals.update(); draw(); }, D = () => LIST[S.v], R = () => root(D()), n = () => R().period.length;
      function draw() {
        S.show(String(D())); fig.clear(); frame(P, 142, 126); const { first, period } = R(), L = [first, ...period], w = 28, x0 = (-w * L.length) / 2; P.text([0, 84], `√${D()} = ${dec(Math.sqrt(D()), 5)}…`, { ...NUM, 'font-size': 18 }, 0, 6); L.forEach((v, i) => { const c = i === 0 ? 'blue' : i === L.length - 1 ? 'pink' : 'yellow'; P.path(corners(x0 + w * i + 1, 4, w - 2, 34), { close: 1, fill: wash(c, 30), stroke: paint(c), 'stroke-width': 1.8 }); P.text([x0 + w * (i + 0.5), 21], String(v), NUM, 0, 5); }); P.path([[x0 + w + 2, -4], [x0 + w + 2, -12], [-x0 - 2, -12], [-x0 - 2, -4]], { stroke: paint('yellow'), 'stroke-width': 1.8, fill: 'none' }); P.text([x0 / 2 + w / 2 - x0 / 2, -12], n() > 1 ? 'repeats' : '', { ...SMALL, 'font-size': 13 }, 0, 18); const [x, y] = pell(D()); P.text([0, -76], `${x}² − ${D()} · ${y}² = ${neg(x * x - D() * y * y)}`, { ...NUM, ...mid('green') }, 0, 5);
        const l = lines(fig, 312); l(48, `length of the period: ${n()}`, bold('yellow')); l(84, `whole part: ${first}`, bold('blue')); l(108, `last number: ${period[n() - 1]}`, bold('pink')); l(144, 'the convergent before'); l(168, `the last number: ${x}/${y}`, bold('green'));
      }
      const start = () => { S.v = 5; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find a $D\\gt8$ for which the period has the length $1$.', setup: start, check: () => (D() <= 8 ? 'take a larger $D$.' : n() === 1 || `the length is $${n()}$.`), hint: 'Try numbers just above a square.', why: 'For $D=k^2+1$ we get $\\sqrt D=[k;2k,2k,\\dots]$, because $\\sqrt D-k=\\frac1{\\sqrt D+k}$.' },
          { goal: 'Find a $D\\gt10$ for which the smallest solution of $x^2-Dy^2=-1$ in positive whole numbers has $y\\gt1$.', setup: start, check: () => (D() <= 10 ? 'take a larger $D$.' : (n() % 2 === 1 && pell(D())[1] > 1) || (n() % 2 ? 'the smallest solution has $y=1$.' : 'the period is even, and the result is $1$.')), hint: 'The period must have an odd length larger than $1$.', why: 'The sign is $(-1)^n$, where $n$ is the length of the period. For $D=13$ and for $D=29$ the length is $5$.' },
          { goal: 'Find a $D$ for which the last number of the period is not twice the whole part.', setup: start, impossible: true, check: () => 'it is twice the whole part.', why: 'With the whole part $a_0$, the number $\\sqrt D+a_0$ has a continued fraction that repeats from the beginning. It begins with $2a_0$, and so this number comes back at the end of each period.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Too close for an algebraic number.
  gap: {
    height: 300, last: 250,
    desc: 'The first 24 decimals of a number with very rare ones. Two bars compare how near a fraction is and how near it may be.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'kf-m', 2, () => change()), G = slider(fig, 'kf-e', 4, () => change()); const change = () => { goals.update(); draw(); }, fac = (/** @type {number} */ n) => range(1, n).reduce((a, b) => a * b, 1), bad = () => N.v + 1 > G.v;
      function draw() {
        N.show(String(N.v)); G.show(String(G.v)); fig.clear(); frame(P, 142, 126); P.text([0, 112], 'the decimals of λ', { ...NUM, ...mid('mute') }, 0, 5); for (const i of range(1, 24)) { const one = [1, 2, 6, 24].includes(i), use = i <= fac(N.v), x = -120 + 20 * ((i - 1) % 12), y = i > 12 ? 48 : 74; P.path(corners(x, y, 20, 22), { close: 1, fill: use ? wash('yellow', 26) : 'var(--inset)', stroke: paint(use ? 'yellow' : 'line') }); P.text([x + 10, y + 11], one ? '1' : '0', { ...NUM, ...mid(one ? 'ink' : 'mute') }, 0, 5); }
        const bar = (/** @type {number} */ y, /** @type {number} */ v, /** @type {string} */ c, /** @type {string} */ t) => { P.path(corners(-120, y, 34 * v, 18), { close: 1, fill: wash(c, 34), stroke: paint(c), 'stroke-width': 1.6 }); P.text([-120, y + 18], t, { ...SMALL, 'font-size': 13, 'text-anchor': 'start' }, 0, -5); }; bar(-24, N.v + 1, 'yellow', 'zeros before the difference begins'); bar(-76, G.v, 'blue', `zeros that the degree ${G.v} allows`); P.text([0, -106], bad() ? 'too close' : 'allowed', { ...NUM, ...mid(bad() ? 'pink' : 'green') }, 0, 5);
        const l = lines(fig, 312); l(48, `fraction: first ${fac(N.v)} decimal${N.v === 1 ? '' : 's'}`, bold('yellow')); l(72, `q = 10${[...String(fac(N.v))].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')}`, bold('yellow')); l(108, `the difference: ${N.v === 1 ? '1 zero' : `${fac(N.v + 1) - 1} zeros`}`); l(144, `about 1/q${'⁰¹²³⁴⁵⁶⁷'[N.v + 1]}`, bold('yellow')); l(168, `Liouville: at least C/q${'⁰¹²³⁴⁵⁶⁷'[G.v]}`, bold('blue'));
      }
      const start = () => { N.v = 2; G.v = 4; };
      const goals = fig.goals({
        state: () => [N.v, G.v],
        targets: [
          { goal: 'Suppose that $\\lambda$ has the degree $4$. Find a fraction that is too close.', setup: start, check: () => (G.v !== 4 ? 'keep the degree $4$.' : bad() || 'this fraction is allowed.'), hint: 'Take more decimals.', why: 'With $4!=24$ decimals the difference is about $1/q^5$. A number of degree $4$ allows only $C/q^4$. The constant does not help, because the next fractions are even closer.' },
          { goal: 'Find the first fraction that excludes the degree $6$.', setup: start, check: () => (G.v !== 6 ? 'take the degree $6$.' : !bad() ? 'this fraction is allowed.' : N.v === 6 || 'there is an earlier one.'), why: 'We need $n+1\\gt6$. In the same way each degree $d$ is excluded from $n=d$ on.' },
          { goal: 'Find a degree that no fraction excludes.', setup: start, impossible: true, check: () => (bad() ? 'this fraction excludes it.' : 'take more decimals.'), why: 'The number of zeros grows by the factor $n+1$ from one fraction to the next, and $n+1$ gets larger than each degree. So $\\lambda$ has no degree. It is transcendental.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Better and better exponents.
  bounds: {
    height: 300, last: 250,
    desc: 'Five curves show the exponent that a theorem gives for each degree d. A border marks the chosen degree.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'kf-g', 4, () => change()), NAMES = /** @type {Record<string, string>} */ ({ L: 'Liouville 1844', T: 'Thue 1909', S: 'Siegel 1921', D: 'Dyson 1947', R: 'Roth 1955' }); let s = 'T'; const change = () => { goals.update(); draw(); }, show = fig.choice('kf-t', () => s, (/** @type {string} */ v) => { s = v; change(); }), d = () => G.v, X = (/** @type {number} */ x) => -128 + 15 * x, Y = (/** @type {number} */ y) => -108 + 13.5 * y;
      function draw() {
        show(); G.show(String(G.v)); fig.clear(); frame(P, 142, 126); P.path([[X(1), Y(16.6)], [X(1), Y(0)], [X(16.6), Y(0)]], { stroke: paint('ink') }); P.path([[X(d()), Y(0)], [X(d()), Y(16.6)]], { stroke: paint('mute'), 'stroke-dasharray': '5 4' }); for (const k of ['L', 'T', 'S', 'D', 'R'].sort((a, b) => Number(a === s) - Number(b === s))) { P.path(range(4, 32).map((i) => /** @type {Pt} */ ([X(i / 2), Y(exponents(i / 2)[k])])), { stroke: paint(k === s ? 'yellow' : 'blue'), 'stroke-width': k === s ? 3 : 1.6 }); P.text([X(16), Y(exponents(16)[k])], k, { ...NUM, 'font-size': 13, ...mid(k === s ? 'yellow' : 'blue') }, 16, k === 'T' ? 1 : k === 'S' ? 9 : 5); } for (const x of [2, 4, 8, 12, 16]) P.text([X(x), Y(0)], String(x), { ...SMALL, 'font-size': 11 }, 0, 13); P.dot([X(d()), Y(exponents(d())[s])], 6, paint('yellow')); P.text([X(3), Y(15.6)], 'exponent', { ...SMALL, 'text-anchor': 'start' }, 5, 4);
        const l = lines(fig, 312), e = exponents(d()); l(48, `degree d = ${d()}`, BOLD); ['L', 'T', 'S', 'D', 'R'].forEach((k, i) => l(84 + 24 * i, `${NAMES[k]}: ${dec(e[k], 2)}`, k === s ? bold('yellow') : START));
      }
      const start = () => { s = 'T'; G.v = 4; };
      const goals = fig.goals({
        state: () => [s, G.v],
        targets: [
          { goal: 'Find the first degree for which the exponent of Siegel is smaller than the one of Thue.', setup: start, check: () => (exponents(d()).S >= exponents(d()).T ? 'the exponent of Thue is not larger here.' : d() === 12 || 'there is a smaller degree.'), hint: 'Compare $2\\sqrt d$ with $\\frac d2+1$.', why: 'For $d=12$ we have $2\\sqrt{12}\\approx6.93$ and $\\frac{12}2+1=7$. In small degrees the simple form $2\\sqrt d$ is not better.' },
          { goal: 'Find a degree for which Liouville, Thue, Dyson and Roth give the same exponent.', setup: start, check: () => (d() === 2 || 'the exponents are different.'), why: 'For $d=2$ Liouville gives the exponent $2$ already. For quadratic numbers nothing remains to be improved.' },
          { goal: 'Find a degree and a theorem with an exponent smaller than $2$.', setup: start, impossible: true, check: () => (exponents(d())[s] < 2 - 1e-9 ? 'done' : 'the exponent is at least $2$.'), why: 'It cannot exist. By section 2 each irrational number has infinitely many fractions with a distance less than $1/q^2$. So $2$ is the end, and Roth reached it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Jump from solution to solution.
  tree: {
    height: 300, last: 250,
    desc: 'Three circles with the numbers of a solution. A tap on a circle replaces its number. The scale below shows a constant between the square root of 5 and 3.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Z = /** @type {Pt[]} */ ([[0, 78], [-78, -4], [78, -4]]), KEYS = ['x', 'y', 'z']; let t = [1, 1, 1], n = 0, big = false; const change = () => { goals.update(); draw(); }, m = () => Math.max(...t), X = (/** @type {number} */ v) => -112 + 280 * (v - 2.2);
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path(Z, { close: 1, stroke: paint('mute'), 'stroke-width': 1.6, fill: 'none' }); t.forEach((v, i) => { ring(P, Z[i], 32, { fill: 'var(--inset)', stroke: paint(v === m() ? 'yellow' : 'blue'), 'stroke-width': 2.4 }); P.text(Z[i], String(v), { ...NUM, 'font-size': v > 9999 ? 14 : 18, 'pointer-events': 'none' }, 0, 6); P.tap(KEYS[i], `the number ${v}: replace it by ${jump(t, i)[i]}`, false, corners(Z[i][0] - 32, Z[i][1] - 32, 64, 64), () => { const w = jump(t, i); if (w[i] > 99999) { big = true; change(); return; } big = false; t = w; n++; change(); }); }); if (big) P.text([0, 18], 'too large', { ...NUM, ...mid('pink') }, 0, 5);
        P.path([[X(2.2), -78], [X(3), -78]], { stroke: paint('ink'), 'stroke-width': 1.6 }); for (const [v, s] of /** @type {[number, string][]} */ ([[Math.sqrt(5), '√5'], [Math.sqrt(8), '√8'], [3, '3']])) { P.path([[X(v), -73], [X(v), -83]], { stroke: paint('ink') }); P.text([X(v), -83], s, SMALL, 0, 16); } P.dot([X(constant(m())), -78], 6, paint('yellow'));
        const l = lines(fig, 312); l(48, 'x² + y² + z² = 3xyz', BOLD); l(72, `${t[0]}, ${t[1]}, ${t[2]}`); l(96, `both sides: ${3 * t[0] * t[1] * t[2]}`); l(132, `largest: m = ${m()}`, bold('yellow')); l(156, '√(9 − 4/m²)'); l(180, `= ${m() > 60 ? (Math.floor(constant(m()) * 1e8) / 1e8).toFixed(8) : dec(constant(m()), 5)}`, bold('yellow')); l(216, `jumps: ${n}`);
      }
      const start = () => { t = [1, 1, 1]; n = 0; big = false; };
      const goals = fig.goals({
        state: () => [...t, n, big ? 1 : 0],
        targets: [
          { goal: 'Reach a solution with the largest number $29$.', setup: start, check: () => (m() === 29 || `the largest number is $${m()}$.`), hint: 'Go through $1,2,5$ and replace the $1$.', why: '$3\\cdot2\\cdot5-1=29$. So $2^2+5^2+29^2=870=3\\cdot2\\cdot5\\cdot29$.' },
          { goal: 'Reach a solution with the largest number $433$.', setup: start, check: () => (m() === 433 || `the largest number is $${m()}$.`), hint: 'It comes from $29$ and $5$.', why: '$3\\cdot5\\cdot29-2=433$. The constant is now $2.99999\\dots$, and it never reaches $3$.' },
          { goal: 'Reach a solution with a number that is divisible by $3$.', setup: start, impossible: true, check: () => 'none of the numbers is divisible by $3$.', why: 'If $3$ divides $x$, then it divides $y^2+z^2$, and so it divides $y$ and $z$ as well. Jumps keep this property in both directions. But each solution comes from $1,1,1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Powers of 2 and of 3.
  powers: {
    height: 300, last: 250,
    desc: 'A scale on which each step to the right doubles. Powers of 2 stand above the line, powers of 3 below it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), I = slider(fig, 'kf-i', 4, () => change()), J = slider(fig, 'kf-j', 3, () => change()); const change = () => { goals.update(); draw(); }, a = () => 2 ** I.v, b = () => 3 ** J.v, X = (/** @type {number} */ v) => -120 + 20 * Math.log2(v), diff = () => a() - b();
      function draw() {
        I.show(String(I.v)); J.show(String(J.v)); fig.clear(); frame(P, 142, 126); P.path([[-120, 20], [120, 20]], { stroke: paint('ink'), 'stroke-width': 1.6 }); for (const i of range(0, 12)) { const on = i === I.v; P.path([[X(2 ** i), 20], [X(2 ** i), on ? 50 : 34]], { stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 3 : 1.6 }); } for (const j of range(0, 7)) { const on = j === J.v; P.path([[X(3 ** j), 20], [X(3 ** j), on ? -10 : 6]], { stroke: paint(on ? 'blue' : 'mute'), 'stroke-width': on ? 3 : 1.6 }); } P.text([X(a()), 50], String(a()), { ...NUM, ...mid('yellow') }, 0, -8); P.text([X(b()), -10], String(b()), { ...NUM, ...mid('blue') }, 0, 18); P.text([0, 100], 'powers of 2', { ...NUM, ...mid('mute') }, 0, 5); P.text([0, -60], 'powers of 3', { ...NUM, ...mid('mute') }, 0, 5); P.text([0, -98], `difference ${neg(diff())}`, { ...NUM, 'font-size': 18 }, 0, 6);
        const l = lines(fig, 312); l(48, `2${'⁰¹²³⁴⁵⁶⁷⁸⁹'[I.v] ?? '¹' + '⁰¹²'[I.v - 10]} = ${a()}`, bold('yellow')); l(72, `3${'⁰¹²³⁴⁵⁶⁷'[J.v]} = ${b()}`, bold('blue')); l(108, `quotient: ${dec(a() / b(), 4)}`); l(132, `difference: ${neg(diff())}`, BOLD);
      }
      const start = () => { I.v = 4; J.v = 3; };
      const goals = fig.goals({
        state: () => [I.v, J.v],
        targets: [
          { goal: 'Find powers with the difference $5$ and $i\\ge4$.', setup: start, check: () => (I.v < 4 ? 'take $i\\ge4$.' : diff() === 5 || `the difference is $${diff()}$.`), why: '$32-27=5$. There is also $8-3=5$. It is known that there are no other ways.' },
          { goal: 'Find powers with the difference $13$ and $i\\ge5$.', setup: start, check: () => (I.v < 5 ? 'take $i\\ge5$.' : diff() === 13 || `the difference is $${diff()}$.`), hint: 'Look for a pair that is close on the scale.', why: '$256-243=13$. Such pairs come from good fractions for $\\log_23=1.58\\dots$: here it is $\\frac85$.' },
          { goal: 'Find powers with the difference $1$ and $i\\ge3$.', setup: start, impossible: true, check: () => (I.v < 3 ? 'take $i\\ge3$.' : `the difference is $${diff()}$.`), why: 'If $2^i=3^j+1$ and $i\\ge3$, then $3^j$ has the remainder $7$ modulo $8$. But powers of $3$ only have the remainders $1$ and $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
