// ABOUTME: The figures of the differential forms page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/form-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. `height`
// is that of the wide frame, `last` the lowest line of text a state can write.

import { add, box, num, pol, sub } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const pair = (/** @type {Pt} */ z) => `(${num(z[0])}, ${num(z[1])})`;
/** A whole number of thirds or a decimal. @param {number} x */
const third = (x) => (Math.abs(Math.abs(x) - 1 / 3) < 1e-9 ? (x < 0 ? '−' : '') + '1/3' : num(x));
const zero = (/** @type {number} */ x) => Math.abs(x) < 1e-9;

// ── Integrals along a straight step ──────────────────────────────────────
/** The integral of a 1-form along the segment from a to b. @type {Record<string, (a: Pt, b: Pt) => number>} */
export const STEP = {
  xdy: (a, b) => ((a[0] + b[0]) / 2) * (b[1] - a[1]),
  half: (a, b) => ((a[0] * a[0] + a[0] * b[0] + b[0] * b[0]) / 6) * (b[1] - a[1]),
  exact: (a, b) => b[0] * b[1] - a[0] * a[1],
};
const NAME = { xdy: 'x dy', half: '½x² dy', exact: 'y dx + x dy' };
/** The integral along the path through the points. @param {string} form @param {Pt[]} zs */
export const along = (form, zs) => zs.slice(1).reduce((s, b, i) => s + STEP[form](zs[i], b), 0);
/** The corners of a square with the lower left corner p and the side h, counterclockwise and closed. @param {Pt} p @param {number} h @returns {Pt[]} */
export const square = ([x, y], h) => [[x, y], [x + h, y], [x + h, y + h], [x, y + h], [x, y]];
/** A step with its arrowhead in the middle. @param {any} P @param {Pt} a @param {Pt} b @param {string} color @param {number} [w] */
function step(P, a, b, color, w = 3) {
  P.path([a, b], { stroke: color, 'stroke-width': w });
  const d = sub(b, a), n = Math.hypot(d[0], d[1]) * P.u;
  if (n > 14) arrow(P, a, [d[0] * (0.5 + 5 / n), d[1] * (0.5 + 5 / n)], color, undefined, w);
}

// ── Two-forms on space ───────────────────────────────────────────────────
/** The values of dx∧dy, dx∧dz and dy∧dz on two vectors. @param {number[]} v @param {number[]} w */
export const minors = (v, w) => [[0, 1], [0, 2], [1, 2]].map(([i, j]) => v[i] * w[j] - v[j] * w[i] + 0);

// ── A 1-form pulled back along a clock ───────────────────────────────────
/** The time t at the clock s: from t0 to h to t1, straight in both halves. @param {number[]} c @param {number} s */
export const clock = ([t0, h, t1], s) => (s < 0.5 ? t0 + 2 * s * (h - t0) : h + (2 * s - 1) * (t1 - h));
/** The coefficient of ds in the pullback of t² dt; `half` says which half s belongs to. @param {number[]} c @param {number} s @param {number} half */
export const pulled = (c, s, half) => clock(c, s) ** 2 * 2 * (half ? c[2] - c[1] : c[1] - c[0]);

// ── Triangles and squares that share edges ───────────────────────────────
/** How many of the edges between neighbours in a ring of triangles do not cancel. @param {number[]} signs */
export const clashes = (signs) => signs.filter((s, i) => s !== signs[(i + 1) % signs.length]).length;
/** The edges of a region of unit squares that no second square cancels, each with the region on its left. @param {Pt[]} cells the lower left corners @returns {[Pt, Pt][]} */
export function rim(cells) {
  const all = cells.flatMap((c) => { const q = square(c, 1); return q.slice(1).map((b, i) => /** @type {[Pt, Pt]} */ ([q[i], b])); });
  return all.filter(([a, b]) => !all.some(([c, d]) => c[0] === b[0] && c[1] === b[1] && d[0] === a[0] && d[1] === a[1]));
}
/** The integral of dω over the unit square at c. @type {Record<string, (c: Pt) => number>} */
export const INSIDE = { xdy: () => 1, half: ([x]) => x + 0.5 };

// ── Heights round a ring ─────────────────────────────────────────────────
/** The rises along the four edges of the ring. @type {Record<string, number[]>} */
export const RISES = { hill: [2, -1, -2, 1], turn: [1, 1, 1, 1] };
/** Which edges have the rise that the heights give. @param {string} form @param {number[]} hs */
export const fits = (form, hs) => RISES[form].map((r, i) => hs[(i + 1) % 4] - hs[i] === r);

/** How often each loop goes round the two holes. @type {Record<string, Pt>} */
export const LOOPS = { left: [1, 0], right: [0, 1], both: [1, 1], eight: [1, -1] };

export const FIGURES = {
  // The integral of a 1-form along a path of three straight steps.
  path: {
    height: 300,
    desc: 'A path of three straight steps from A to B with two movable corners, and what each step adds to the integral.',
    draw(fig) {
      const P = fig.plane(145, 145, 52, 2.6), A = /** @type {Pt} */ ([-1, -1]), B = /** @type {Pt} */ ([2, 2]); let form = 'xdy'; /** @type {Pt[]} */ let c = [[0, 0], [1, 1]];
      const change = () => { goals.update(); draw(); }, btn = fig.choice('pt-f', () => form, (v) => { form = v; change(); }), zs = () => [A, ...c, B], total = () => along(form, zs());
      function draw() {
        btn(); fig.clear(); const all = zs(), ok = box(2), color = ['var(--blue)', 'var(--green)', 'var(--violet)'];
        all.slice(1).forEach((b, i) => step(P, all[i], b, color[i]));
        P.dot(A, 6, 'var(--ink)'); P.dot(B, 6, 'var(--ink)'); P.text(A, 'A', { 'font-weight': 700 }, -14, 14); P.text(B, 'B', { 'font-weight': 700 }, 14, -6);
        c.forEach((z, i) => P.drag('c' + i, i ? 'the second corner' : 'the first corner', z, { ok, step: 1, say: pair }, (/** @type {Pt} */ w) => { c = c.map((q, j) => (j === i ? w : q)); change(); }));
        const w = lines(fig, 320); w(48, 'ω = ' + NAME[form], BOLD);
        all.slice(1).forEach((b, i) => w(92 + 26 * i, `step ${i + 1} adds ${num(STEP[form](all[i], b))}`, { ...START, fill: color[i] })); w(182, 'integral from A to B: ' + num(total()), BOLD);
      }
      const setup = (/** @type {string} */ f) => () => { form = f; c = [[0, 0], [1, 1]]; }, not = (/** @type {string} */ f) => form !== f && 'this is the other form.', now = () => 'the integral is $' + num(total()) + '$.';
      const goals = fig.goals({
        state: () => [form, c],
        targets: [
          { goal: 'Take $x\\,dy$. Make the integral $6$.', setup: setup('xdy'), check: () => not('xdy') || zero(total() - 6) || now(), hint: 'A step to the right adds nothing. Where do you climb at the best price?', why: 'Climb by $3$ only where $x=2$. Then the integral is $2\\cdot3=6$. Longer ways can give the same number.' },
          { goal: 'Take $x\\,dy$. Make the integral negative.', setup: setup('xdy'), check: () => not('xdy') || total() < 0 || now(), hint: 'What does a step upwards add where $x$ is negative?', why: 'If you climb where $x$ is negative, $x\\,dy$ gives negative numbers. So the integral of $x\\,dy$ depends on the path, and not only on $A$ and $B$.' },
          { goal: 'Take $y\\,dx+x\\,dy$. Find a path whose integral is not $3$.', setup: setup('exact'), impossible: true, check: () => not('exact') || now(), why: 'This form is $d(xy)$. Each step adds the change of the function $xy$, so every path from $A$ to $B$ adds up to $2\\cdot2-(-1)(-1)=3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One covector as a family of lines, and a vector that crosses them.
  covector: {
    height: 300,
    desc: 'Parallel lines on which a one-form takes the values 0, 1, 2 and so on, and an arrow that crosses some of them.',
    draw(fig) {
      const P = fig.plane(145, 145, 46, 3), W = { sum: [2, 1], diff: [1, -1] }; let form = 'sum'; /** @type {Pt} */ let v = [1, 1];
      const change = () => { goals.update(); draw(); }, btn = fig.choice('cv-f', () => form, (s) => { form = s; change(); }), a = () => W[form], val = () => a()[0] * v[0] + a()[1] * v[1];
      function draw() {
        btn(); fig.clear(); const [p, q] = a();
        for (let k = -9; k <= 9; k++) { // The part of p x + q y = k inside the box.
          const ends = /** @type {Pt[]} */ ([[-3, (k + 3 * p) / q], [3, (k - 3 * p) / q], [(k + 3 * q) / p, -3], [(k - 3 * q) / p, 3]]).filter((z) => Math.abs(z[0]) <= 3 && Math.abs(z[1]) <= 3).sort((s, t) => s[0] - t[0]);
          if (ends.length > 1) P.path([ends[0], ends[ends.length - 1]], { stroke: k ? 'var(--violet)' : 'var(--pink)', 'stroke-width': k ? 1 : 2.5 });
        }
        for (let k = -4; k <= 5; k += form === 'sum' ? 2 : 1) { const x = (k + 2.6 * q) / p; if (Math.abs(x) <= 2.8) P.text([x, -2.6], num(k), { fill: k ? 'var(--violet)' : 'var(--pink)', 'font-size': 13 }, 0, 5); }
        arrow(P, [0, 0], v, 'var(--green)'); P.drag('v', 'the tip of the arrow v', v, { ok: box(2.5), say: pair }, (/** @type {Pt} */ z) => { v = z; change(); });
        const w = lines(fig, 320); w(48, form === 'sum' ? 'ω = 2dx + dy' : 'ω = dx − dy', BOLD); w(80, 'pink: ω = 0', ink('pink')); w(104, 'violet: ω = 1, 2, −1, …', ink('violet')); w(148, 'v = ' + pair(v), ink('green')); w(180, 'ω(v) = ' + num(val()), BOLD);
      }
      const setup = (/** @type {string} */ f) => () => { form = f; v = [1, 1]; if (f === 'diff') v = [2, 1]; }, not = (/** @type {string} */ f) => form !== f && 'this is the other form.', now = () => '$\\omega(v)=' + num(val()) + '$.';
      const goals = fig.goals({
        state: () => [form, v],
        targets: [
          { goal: 'Take $2dx+dy$. Find an arrow with $\\omega(v)=-3$.', setup: setup('sum'), check: () => not('sum') || val() === -3 || now(), hint: 'The tip must lie on the line with the number $-3$.', why: 'All arrows from $0$ to this line have the value $-3$. For example, $v=(-1,-1)$ gives $2\\cdot(-1)-1$.' },
          { goal: 'Take $dx-dy$. Find an arrow that is not $0$, with $\\omega(v)=0$.', setup: setup('diff'), check: () => not('diff') || (!v[0] && !v[1] ? 'this arrow is $0$.' : val() === 0 || now()), hint: 'Which direction crosses no line?', why: 'Arrows along the lines have the value $0$. They form the kernel of $\\omega$, a subspace of dimension $1$.' },
          { goal: 'Find an arrow with $\\omega(v)=2$ and also $\\omega(-v)=2$.', setup: setup('sum'), impossible: true, check: () => '$\\omega(v)=' + num(val()) + '$ and $\\omega(-v)=' + num(-val()) + '$.', why: 'A one-form is linear, so $\\omega(-v)=-\\omega(v)$. It knows the direction in which you go.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A parallelogram in space, seen from above and from the front.
  shadows: {
    height: 350,
    desc: 'Two views of a parallelogram in space with the sides v and w: from above, in the coordinates x and y, and from the front, in x and z.',
    draw(fig) {
      const P = fig.plane(145, 130, 30, 4.2), Q = fig.plane(425, 130, 30, 4.2); let v = [1, 0, 0], w = [1, 1, 1]; const change = () => { goals.update(); draw(); }, m = () => minors(v, w);
      function draw() {
        fig.clear(); const color = (/** @type {number} */ s) => (s > 0 ? 'green' : 'pink'), say = (/** @type {number[]} */ u) => '(' + u.map((x) => num(x)).join(', ') + ')';
        [[P, 1, 'y', m()[0]], [Q, 2, 'z', m()[1]]].forEach(([R, j, name, area]) => {
          const a = /** @type {Pt} */ ([v[0], v[j]]), b = /** @type {Pt} */ ([w[0], w[j]]);
          R.path([[0, 0], a, add(a, b), b], { close: 1, stroke: 'var(--mute)', 'stroke-width': 1.5, fill: area ? wash(color(area), 32) : 'none' }); arrow(R, [0, 0], a, 'var(--yellow)'); arrow(R, [0, 0], b, 'var(--blue)');
          R.text([4.2, 0], 'x', { fill: 'var(--mute)' }, -9, -7); R.text([0, 4.2], name, { fill: 'var(--mute)' }, 11, 16);
          const go = (/** @type {number[]} */ u, /** @type {Pt} */ z) => u.map((x, i) => (i === 0 ? z[0] : i === j ? z[1] : x));
          R.drag('w' + name, `the tip of w, coordinates x and ${name}`, b, { ok: box(2), step: 1, color: 'var(--blue)', say: () => 'w = ' + say(w) }, (/** @type {Pt} */ z) => { w = go(w, z); change(); });
          R.drag('v' + name, `the tip of v, coordinates x and ${name}`, a, { ok: box(2), step: 1, r: 7, say: () => 'v = ' + say(v) }, (/** @type {Pt} */ z) => { v = go(v, z); change(); });
        });
        const [a, b, c] = m(); fig.write(145, 282, 'from above: dx∧dy = ' + num(a), { 'font-weight': 700 }); fig.write(425, 282, 'from the front: dx∧dz = ' + num(b), { 'font-weight': 700 }); fig.write(145, 310, 'v = ' + say(v), { fill: 'var(--yellow)' }); fig.write(425, 310, 'w = ' + say(w), { fill: 'var(--blue)' }); fig.write(290, 338, 'not visible here: dy∧dz = ' + num(c), { 'font-weight': 700 });
      }
      const setup = () => { v = [1, 0, 0]; w = [1, 1, 1]; }, now = () => { const [a, b, c] = m(); return 'the three values are $' + num(a) + ',\\ ' + num(b) + ',\\ ' + num(c) + '$.'; };
      const goals = fig.goals({
        state: () => [v, w],
        targets: [
          { goal: 'Make the parallelogram flat in both pictures, but with $dy\\wedge dz=1$.', setup, check: () => { const [a, b, c] = m(); return (!a && !b && c === 1) || now(); }, hint: 'Both pictures show $x$. What if $v$ and $w$ have no $x$?', why: 'With $v=(0,1,0)$ and $w=(0,0,1)$ we see the parallelogram from its edge in both pictures. Only a view along the $x$-axis shows it.' },
          { goal: 'Make $dx\\wedge dy=-2$, and the other two values $0$.', setup, check: () => { const [a, b, c] = m(); return (a === -2 && !b && !c) || now(); }, hint: 'Let the parallelogram lie in the plane $z=0$.', why: 'In the plane $z=0$ the two other shadows are flat. The sign is negative if the way from $v$ to $w$ is clockwise.' },
          { goal: 'Make all three values $0$, but do not let $v$ and $w$ point along one line.', setup, impossible: true, check: () => { const [a, b, c] = m(); return !a && !b && !c ? 'all values are $0$, but $v$ and $w$ lie on one line.' : now(); }, why: 'The three values are the components of the cross product, up to a sign. It is $0$ only if $v$ and $w$ are linearly dependent.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The integral round a small square, divided by its area.
  square: {
    height: 300,
    desc: 'A square with its boundary run counterclockwise, the part of each side in the integral, and the integral divided by the area.',
    draw(fig) {
      const P = fig.plane(145, 145, 51, 2.65), inp = fig.control('sq-h', 1), out = fig.control('sq-h-v'); let form = 'half'; /** @type {Pt} */ let p = [1, 0];
      const change = () => { goals.update(); draw(); }, btn = fig.choice('sq-f', () => form, (v) => { form = v; change(); }), h = () => 2 ** (1 - inp.value), loop = () => along(form, square(p, h())), q = () => loop() / h() ** 2;
      inp.addEventListener('input', () => change());
      function draw() {
        btn(); fig.clear(); out.textContent = 'h = ' + num(h(), 3); const zs = square(p, h()), color = ['var(--mute)', 'var(--green)', 'var(--mute)', 'var(--violet)'], sides = ['bottom', 'right', 'top', 'left'];
        P.path(zs, { close: 1, stroke: 'none', fill: wash('blue', 25) }); zs.slice(1).forEach((b, i) => step(P, zs[i], b, color[i]));
        P.drag('p', 'the lower left corner p', p, { ok: (/** @type {Pt} */ z) => box(2)(z) && z[0] <= 1.5 && z[1] <= 1.5, r: 7, say: pair }, (/** @type {Pt} */ z) => { p = z; change(); });
        const w = lines(fig, 320); w(44, 'ω = ' + NAME[form], BOLD); w(68, 'p = ' + pair(p), ink('yellow'));
        zs.slice(1).forEach((b, i) => w(104 + 24 * i, `${sides[i]}: ${num(STEP[form](zs[i], b), 3)}`, { ...START, fill: color[i] === 'var(--mute)' ? 'var(--ink)' : color[i] })); w(212, 'round the square: ' + num(loop(), 4)); w(244, 'divided by the area: ' + num(q(), 3), BOLD);
      }
      const setup = (/** @type {string} */ f) => () => { form = f; p = [1, 0]; inp.value = 1; }, not = (/** @type {string} */ f) => form !== f && 'this is the other form.', now = () => 'the quotient is $' + num(q(), 3) + '$.';
      const goals = fig.goals({
        state: () => [form, p, +inp.value],
        targets: [
          { goal: 'Take $\\tfrac12x^2\\,dy$ and leave $p$ at $x=1$. Bring the quotient closer than $0.2$ to $1$.', setup: setup('half'), check: () => not('half') || (p[0] !== 1 ? '$p$ is not at $x=1$ now.' : Math.abs(q() - 1) < 0.2 || now()), hint: 'Which control makes the square smaller?', why: 'The quotient is $x+\\tfrac h2$ at the corner $x$. For $h\\to0$ it goes to $x$, here $1$.' },
          { goal: 'Take $\\tfrac12x^2\\,dy$. Make the quotient negative.', setup: setup('half'), check: () => not('half') || q() < 0 || now(), hint: 'The two sides that count are the left and the right one. When does the left one win?', why: 'The square must lie mostly where $x\\lt0$. There $\\tfrac12x^2$ is larger on the left side, and we go down that side.' },
          { goal: 'Take $y\\,dx+x\\,dy$. Find a square whose quotient is not $0$.', setup: setup('exact'), impossible: true, check: () => not('exact') || now(), why: 'The form is $d(xy)$. The sum round a closed path is the change of $xy$ from the start back to the start, so it is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // y dx on the parabola, pulled back to the interval [0, 1] of a clock s.
  clock: {
    height: 300,
    desc: 'Left, the time t as a function of the clock s, with a movable middle point. Right, the coefficient of the pulled-back form with the area below it.',
    draw(fig) {
      const T = chart(fig, 145, 130, 250, 220, [0, 1], [-0.5, 1.5]), G = chart(fig, 425, 130, 250, 220, [0, 1], [-4.4, 4.4]); let way = 'on', h = 0.5;
      const change = () => { goals.update(); draw(); }, btn = fig.choice('ck-w', () => way, (v) => { way = v; change(); }), c = () => (way === 'on' ? [0, h, 1] : [1, h, 0]), total = () => (way === 'on' ? 1 : -1) / 3;
      const dips = () => (way === 'on' ? h > 1 || h < 0 : h < 0 || h > 1);
      function draw() {
        btn(); fig.clear(); T.frame([0.5], [0, 1]); G.frame([0.5], [-2, 0, 2, 4]);
        for (const Q of [T, G]) { const y = Q === T ? -0.5 : -4.4; for (const s of [0, 0.5, 1]) Q.text([s, y], num(s), TICK, 5 - 10 * s, 17); }
        T.line([[0, c()[0]], [0.5, h], [1, c()[2]]], { stroke: 'var(--blue)', 'stroke-width': 3 }); T.text([0, 1.5], 't', { fill: 'var(--mute)' }, 14, 15); T.text([1, -0.5], 's', { fill: 'var(--mute)' }, -12, -8); G.text([1, -4.4], 's', { fill: 'var(--mute)' }, -12, -8);
        for (const half of [0, 1]) {
          const zs = /** @type {Pt[]} */ (Array.from({ length: 41 }, (_, i) => { const s = (half + i / 40) / 2; return [s, pulled(c(), Math.min(s, half ? 1 : 0.5 - 1e-12), half)]; }));
          // Above and below the axis in two colours.
          for (const [k, sign] of /** @type {[string, number][]} */ ([['green', 1], ['pink', -1]])) { const area = zs.map(([s, y]) => /** @type {Pt} */ ([s, sign * Math.max(0, sign * y)])); if (area.some(([, y]) => y)) G.line([[zs[0][0], 0], ...area, [zs[40][0], 0]], { close: 1, stroke: 'none', fill: wash(k, 40) }); }
          G.line(zs, { stroke: 'var(--yellow)', 'stroke-width': 2.5 });
        }
        const one = 220 / 2, z = T.at([0.5, h]);
        T.plane.drag('h', 'the time t at the middle of the clock', z, { ok: (/** @type {Pt} */ q) => Math.abs(q[1] / one) <= 0.75 + 1e-9, step: one / 4, vert: true, say: () => 't = ' + num(h) }, (/** @type {Pt} */ q) => { h = Math.round((q[1] / one + 0.5) * 4) / 4; change(); });
        fig.write(145, 286, 'time t at s = ½: ' + num(h)); fig.write(425, 286, 'area, pink counts −: ' + third(total()), { 'font-weight': 700 });
      }
      const setup = () => { way = 'on'; h = 0.5; }, on = () => way !== 'on' && 'the clock runs from $t=1$ to $t=0$ now.';
      const goals = fig.goals({
        state: () => [way, h],
        targets: [
          { goal: 'Let $t$ go from $0$ to $1$. Make the coefficient negative for some $s$.', setup, check: () => on() || dips() || 'the coefficient is nowhere negative.', hint: 'On which part of the way must $t$ go back?', why: 'Where $t$ goes back, $dt$ is a negative multiple of $ds$. The parabola is run twice there, once forwards and once back, and these parts cancel. The integral is still $\\tfrac13$.' },
          { goal: 'Make the integral $-\\tfrac13$.', setup, check: () => zero(total() + 1 / 3) || 'the integral is $\\tfrac13$.', hint: 'Go along the parabola from its other end.', why: 'If we run the curve the other way, the integral changes its sign.' },
          { goal: 'Let $t$ go from $0$ to $1$. Make the integral different from $\\tfrac13$.', setup, impossible: true, check: () => on() || 'the integral is $\\tfrac13$.', why: 'By substitution, $\\int_0^1t(s)^2\\,t\'(s)\\,ds=\\tfrac13t(1)^3-\\tfrac13t(0)^3$. Only the ends count, not the clock.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four triangles round a point, each with its own orientation.
  triangles: {
    height: 300,
    desc: 'A square of four triangles that meet in the middle. Each triangle has an orientation, and arrows run along its three sides.',
    draw(fig) {
      const P = fig.plane(145, 145, 72, 1.9, 1.9, true), K = /** @type {Pt[]} */ ([[1.7, -1.7], [1.7, 1.7], [-1.7, 1.7], [-1.7, -1.7]]), O = /** @type {Pt} */ ([0, 0]); let signs = [1, -1, 1, 1];
      const change = () => { goals.update(); draw(); }, bad = () => clashes(signs);
      function draw() {
        fig.clear();
        signs.forEach((s, i) => { // Triangle i has the corners 0, K[i], K[i + 1].
          const a = K[i], b = K[(i + 1) % 4], mid = /** @type {Pt} */ ([(a[0] + b[0]) / 3, (a[1] + b[1]) / 3]), into = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0] + 0.17 * (mid[0] - z[0]), z[1] + 0.17 * (mid[1] - z[1])]), color = s > 0 ? 'var(--green)' : 'var(--violet)';
          P.path([O, a, b], { close: 1, stroke: 'var(--line)', 'stroke-width': 1, fill: wash(s > 0 ? 'green' : 'violet', 16) });
          const t = [O, a, b].map(into), way = s > 0 ? t : [t[0], t[2], t[1]]; way.forEach((z, k) => step(P, z, way[(k + 1) % 3], color, 2.5)); P.text(mid, s > 0 ? '+' : '−', { 'font-weight': 700, 'font-size': 20, fill: color }, 0, 7);
          P.tap('t' + i, `triangle ${i + 1}: ${s > 0 ? 'counterclockwise' : 'clockwise'}`, s < 0, [O, a, b], () => { signs = signs.map((x, k) => (k === i ? -x : x)); change(); });
        });
        // The inner edge from 0 to K[i + 1] lies between the triangles i and i + 1.
        signs.forEach((s, i) => { const same = s === signs[(i + 1) % 4]; P.path([O, K[(i + 1) % 4]], same ? { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' } : { stroke: 'var(--pink)', 'stroke-width': 4 }); });
        const w = lines(fig, 320); w(56, '+ counterclockwise', ink('green')); w(80, '− clockwise', ink('violet')); w(128, `inner edges that cancel: ${4 - bad()} of 4`, BOLD); w(160, 'dashed: the two arrows cancel'); w(184, 'pink: they run the same way', ink('pink'));
      }
      const setup = () => { signs = [1, -1, 1, 1]; }, now = () => '$' + (4 - bad()) + '$ of the $4$ inner edges cancel.';
      const goals = fig.goals({
        state: () => signs,
        targets: [
          { goal: 'Make all inner edges cancel, so that the outer boundary runs clockwise.', setup, check: () => bad() ? now() : signs[0] < 0 || 'all inner edges cancel, but the outer boundary runs counterclockwise.', hint: 'Two neighbours cancel on their common edge if they turn the same way.', why: 'All four triangles have the same orientation. What is left of the $12$ arrows is the boundary of the square, run once.' },
          { goal: 'Make no inner edge cancel.', setup, check: () => bad() === 4 || now(), hint: 'Neighbours must turn in opposite ways.', why: 'With the signs $+,-,+,-$ the two arrows on each inner edge have the same direction. They count twice.' },
          { goal: 'Make exactly three of the four inner edges cancel.', setup, impossible: true, check: () => now(), why: 'Go once round the middle. At each pink edge the sign changes, and at the end you are back at the first sign. So the number of pink edges is even.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Stokes on a region of unit squares.
  cells: {
    height: 275,
    desc: 'Twelve squares that can be chosen, the boundary of the chosen region with arrows, and two sums.',
    draw(fig) {
      const P = fig.plane(150, 140, 66, 2.05, 1.55, true), key = (/** @type {Pt} */ c) => c.join(), ALL = /** @type {Pt[]} */ ([-2, -1, 0, 1].flatMap((x) => [-1.5, -0.5, 0.5].map((y) => [x, y]))); let form = 'xdy'; let on = new Set(['0,-0.5', '1,-0.5']);
      const change = () => { goals.update(); draw(); }, btn = fig.choice('ce-f', () => form, (v) => { form = v; change(); }), cells = () => ALL.filter((c) => on.has(key(c))), inside = () => cells().reduce((s, c) => s + INSIDE[form](c), 0), edge = () => rim(cells()).reduce((s, [a, b]) => s + STEP[form](a, b), 0);
      function draw() {
        btn(); fig.clear();
        for (const c of ALL) { const yes = on.has(key(c)), v = INSIDE[form](c); P.path(square(c, 1), { close: 1, stroke: 'var(--line)', 'stroke-width': 1, fill: yes ? wash(v > 0 ? 'green' : 'pink', 30) : 'var(--inset)' }); P.text(add(c, [0.5, 0.5]), num(v), { fill: yes ? 'var(--ink)' : 'var(--mute)', 'font-weight': yes ? 700 : 400 }, 0, 5); P.tap(key(c), `square ${pair(c)}, value ${num(v)}`, yes, square(c, 1).slice(0, 4), () => { on = new Set(on); if (!on.delete(key(c))) on.add(key(c)); change(); }); }
        for (const [a, b] of rim(cells())) step(P, a, b, 'var(--yellow)');
        for (const x of [-2, -1, 0, 1, 2]) P.text([x, -1.5], num(x), TICK, 0, 19);
        const w = lines(fig, 320); w(48, 'ω = ' + NAME[form], BOLD); w(72, 'dω = ' + (form === 'xdy' ? 'dx∧dy' : 'x dx∧dy')); w(120, 'numbers in the region,'); w(142, 'the integral of dω: ' + num(inside()), BOLD); w(182, 'yellow arrows,', ink('yellow')); w(204, 'the integral of ω: ' + num(edge()), bold('yellow'));
      }
      const setup = (/** @type {string} */ f) => () => { form = f; on = new Set(['0,-0.5', '1,-0.5']); }, not = (/** @type {string} */ f) => form !== f && 'this is the other form.', now = () => 'the integral round the boundary is $' + num(edge()) + '$.';
      const goals = fig.goals({
        state: () => [form, [...on].sort()],
        targets: [
          { goal: 'Take $x\\,dy$. Choose a region whose boundary integral is $5$.', setup: setup('xdy'), check: () => not('xdy') || zero(edge() - 5) || now(), hint: 'Each square adds the same number.', why: 'For $x\\,dy$ the integral round the boundary is the area. So we can measure a field by walking round it.' },
          { goal: 'Take $\\tfrac12x^2\\,dy$. Choose a region, not empty, whose boundary integral is $0$.', setup: setup('half'), check: () => not('half') || (!on.size ? 'the region is empty.' : zero(edge()) || now()), hint: 'Which squares have opposite numbers?', why: 'Here $d\\omega=x\\,dx\\wedge dy$. The parts left and right of $x=0$ can balance, for example two squares with $\\tfrac12$ and $-\\tfrac12$.' },
          { goal: 'Choose a region where the two integrals differ.', setup: setup('half'), impossible: true, check: () => 'both integrals are $' + num(inside()) + '$.', why: 'For one square they agree. If we add a square, its number is added to the first sum. In the second sum the common edges cancel. This is the theorem of Stokes.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can heights be chosen that explain the rises along a ring?
  stairs: {
    height: 300,
    desc: 'A ring of four places with a height at each one, and a given rise along each of the four ways between them.',
    draw(fig) {
      const P = fig.plane(145, 145, 80, 1.75, 1.75, true), at = (/** @type {number} */ i) => pol(1.3, Math.PI / 4 + (i * Math.PI) / 2); let form = 'hill', hs = [0, 0, 0, 0], k = 1;
      const change = () => { goals.update(); draw(); }, btn = fig.choice('st-f', () => form, (v) => { form = v; change(); }), ok = () => fits(form, hs), good = () => ok().filter((x) => x).length;
      fig.press('st-d', (/** @type {string} */ d) => { hs = hs.map((h, i) => (i === k ? Math.max(-4, Math.min(4, h + +d)) : h)); change(); });
      function draw() {
        btn(); fig.clear(); P.ring([0, 0], 0.32, { stroke: 'var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4', fill: 'var(--inset)' }); P.text([0, 0], 'hole', { fill: 'var(--mute)', 'font-size': 13 }, 0, 5);
        RISES[form].forEach((r, i) => { const a = at(i), b = at((i + 1) % 4), d = sub(b, a), n = Math.hypot(d[0], d[1]), e = /** @type {Pt} */ ([(d[0] / n) * 0.34, (d[1] / n) * 0.34]), color = ok()[i] ? 'var(--green)' : 'var(--pink)', mid = /** @type {Pt} */ ([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5]); arrow(P, add(a, e), sub(sub(d, e), e), color); P.text(add(mid, [mid[0] * 0.3, mid[1] * 0.26]), (r > 0 ? '+' : '') + num(r), { fill: color, 'font-weight': 700 }, 0, 5); });
        hs.forEach((h, i) => { const z = at(i); P.ring(z, 0.26, { stroke: i === k ? 'var(--yellow)' : 'var(--mute)', 'stroke-width': i === k ? 3.5 : 1.5, fill: 'var(--panel)' }); P.text(z, num(h), { 'font-weight': 700, 'font-size': 18 }, 0, 6); P.tap('h' + i, `place ${i + 1}, height ${num(h)}`, i === k, Array.from({ length: 12 }, (_, j) => add(z, pol(0.3, (j * Math.PI) / 6))), () => { k = i; draw(); }); });
        const sum = RISES[form].reduce((s, r) => s + r, 0), w = lines(fig, 320); w(60, 'in the circles: heights'); w(84, 'on the arrows: rises'); w(128, `rises that fit: ${good()} of 4`, BOLD); w(168, 'all rises, once round: ' + num(sum));
      }
      const setup = (/** @type {string} */ f) => () => { form = f; hs = [0, 0, 0, 0]; k = 1; }, not = (/** @type {string} */ f) => form !== f && 'these are the other rises.', now = () => '$' + good() + '$ of the $4$ rises fit.';
      const goals = fig.goals({
        state: () => [form, hs],
        targets: [
          { goal: 'Take the first rises. Choose heights so that all four fit.', setup: setup('hill'), check: () => not('hill') || good() === 4 || now(), hint: 'Leave one height as it is, and walk round from there.', why: 'The height at one place decides all others. The way back fits too, because the rises add up to $0$.' },
          { goal: 'Take the second rises. Choose heights so that three of them fit.', setup: setup('turn'), check: () => not('turn') || good() === 3 || now(), hint: 'Walk round from one place, and stop before the last way.', why: 'On a part of the ring there is no problem. The heights $0,1,2,3$ fit on three ways. On the fourth way we would have to go from $3$ to $0$ with the rise $+1$.' },
          { goal: 'Take the second rises. Choose heights so that all four fit.', setup: setup('turn'), impossible: true, check: () => not('turn') || now(), why: 'If all rises come from heights, their sum once round is $0$. Here it is $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A plane with two holes: closed forms and four loops.
  holes: {
    height: 245,
    desc: 'A plane with two holes and a closed path round them. The form has a number for each hole.',
    draw(fig) {
      const P = fig.plane(150, 130, 62, 2.2, 1.6, true), A = fig.control('ho-a', 1), B = fig.control('ho-b', 0), av = fig.control('ho-a-v'), bv = fig.control('ho-b-v'); let loop = 'left';
      const change = () => { goals.update(); draw(); }, btn = fig.choice('ho-l', () => loop, (v) => { loop = v; change(); }), a = () => +A.value, b = () => +B.value, I = (/** @type {string} */ l) => LOOPS[l][0] * a() + LOOPS[l][1] * b();
      for (const c of [A, B]) c.addEventListener('input', () => change());
      const oval = (/** @type {number} */ cx, /** @type {number} */ rx, /** @type {number} */ ry) => Array.from({ length: 81 }, (_, i) => /** @type {Pt} */ ([cx + rx * Math.cos((i * Math.PI) / 40), ry * Math.sin((i * Math.PI) / 40)]));
      const curve = { left: oval(-1, 0.75, 0.9), right: oval(1, 0.75, 0.9), both: oval(0, 1.95, 1.25), eight: Array.from({ length: 121 }, (_, i) => { const t = (i * Math.PI) / 60; return /** @type {Pt} */ ([1.85 * Math.cos(t), -1.8 * Math.sin(t) * Math.cos(t)]); }) };
      function draw() {
        btn(); fig.clear(); av.textContent = 'a = ' + num(a()); bv.textContent = 'b = ' + num(b()); P.path([[-2.2, -1.6], [2.2, -1.6], [2.2, 1.6], [-2.2, 1.6]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        for (const [x, s, c] of /** @type {[number, string, string][]} */ ([[-1, 'a', 'blue'], [1, 'b', 'pink']])) { P.ring([x, 0], 0.27, { stroke: `var(--${c})`, 'stroke-width': 2, fill: 'var(--panel)' }); P.text([x, 0], s, { fill: `var(--${c})`, 'font-weight': 700 }, 0, 5); }
        const zs = curve[loop], n = zs.length - 1; P.path(zs, { stroke: 'var(--yellow)', 'stroke-width': 3 }); for (const f of loop === 'eight' ? [0.1, 0.6] : [0.12, 0.62]) { const i = Math.round(f * n), d = sub(zs[i + 1], zs[i]), m = 14 / (P.u * Math.hypot(d[0], d[1])); arrow(P, zs[i], [d[0] * m, d[1] * m], 'var(--yellow)', undefined, 4); }
        const w = lines(fig, 320); w(48, 'integral of ω round', BOLD); [['left', 'the left hole'], ['right', 'the right hole'], ['both', 'both holes'], ['eight', 'the figure eight']].forEach(([l, s], i) => w(76 + 26 * i, `${s}: ${num(I(l))}`, l === loop ? bold('yellow') : START));
      }
      const setup = () => { A.value = 1; B.value = 0; loop = 'left'; }, none = () => !a() && !b();
      const goals = fig.goals({
        state: () => [a(), b(), loop],
        targets: [
          { goal: 'Find a form with the integral $0$ round both holes together, but not round each one.', setup, check: () => none() ? 'this form has the integral $0$ everywhere.' : I('both') === 0 || 'round both holes the integral is $' + num(I('both')) + '$.', hint: 'The two holes must work against each other.', why: 'With $b=-a$ the two holes cancel. One loop with the integral $0$ does not prove that a form is exact.' },
          { goal: 'Find a form that is not exact, but has the integral $0$ along the figure eight.', setup, check: () => none() ? 'this form is exact.' : I('eight') === 0 || 'along the figure eight the integral is $' + num(I('eight')) + '$.', hint: 'The figure eight goes round the two holes in opposite directions.', why: 'The figure eight counts $a-b$. So it does not see the forms with $a=b$.' },
          { goal: 'Find a form with $a$ and $b$ not both $0$, for which all four integrals are $0$.', setup, impossible: true, check: () => none() ? 'here $a=b=0$.' : 'some of the four integrals are not $0$.', why: 'The first two integrals are $a$ and $b$ themselves. A closed form on this space is exact exactly if both are $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
