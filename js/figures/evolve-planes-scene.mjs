// ABOUTME: The figures of the page on semigroups of operators: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/evolve-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), sum = (/** @type {number[]} */ v) => v.reduce((s, x) => s + x, 0);
/** A function on the circle: waves cos(kx − p) with the frequency k, the height c and the phase p. @typedef {number[][]} Waves */
export const START_F = [[1, 1, 0.6], [2, 0.6, 2], [3, 0.5, 1]];
/** One step of the time t: `heat` makes each wave smaller by e^(−k²t), `shift` moves everything to the right, `odd` uses e^(−k²t²). @param {string} r @param {number} t @param {Waves} f */
export const step = (r, t, f) => f.map(([k, c, p]) => (r === 'shift' ? [k, c, p + k * t] : [k, c * Math.exp(-k * k * (r === 'heat' ? t : t * t)), p]));
export const value = (/** @type {Waves} */ f, /** @type {number} */ x) => sum(f.map(([k, c, p]) => c * Math.cos(k * x - p)));
export const top = (/** @type {(x: number) => number} */ f) => Math.max(...range(0, 359).map((i) => Math.abs(f((i * Math.PI) / 180))));
/** The largest distance between one long step and two short ones. @param {string} r @param {number} s @param {number} t */
export const gap = (r, s, t) => { const a = step(r, s, step(r, t, START_F)), b = step(r, s + t, START_F), d = top((x) => value(a, x) - value(b, x)); return d < 1e-9 ? 0 : d; };
/** Three functions with the period 1: a wave, a tent and a jump, and the derivative. @param {string} k @param {number} x */
export const shape = (k, x) => { const y = x - Math.floor(x); return k === 'wave' ? Math.sin(2 * Math.PI * y) : k === 'tent' ? 1 - Math.abs(4 * y - 2) : y >= 0.25 && y < 0.75 ? 1 : 0; };
export const slope = (/** @type {string} */ k, /** @type {number} */ x) => { const y = x - Math.floor(x); return k === 'wave' ? 2 * Math.PI * Math.cos(2 * Math.PI * y) : k === 'tent' ? (y < 0.5 ? 4 : -4) : 0; };
/** The quotient (f(x + h) − f(x))/h with h = 2^(−j): its size, and its distance from the derivative, as roots of mean squares. @param {string} k @param {number} j */
export const quotient = (k, j) => { const h = 2 ** -j, xs = range(0, 2047).map((i) => (i + 0.5) / 2048), q = (/** @type {number} */ x) => (shape(k, x + h) - shape(k, x)) / h, size = (/** @type {(x: number) => number} */ f) => Math.sqrt(sum(xs.map((x) => f(x) ** 2)) / 2048); return { q, size: size(q), error: size((x) => q(x) - slope(k, x)) }; };
/** What n steps do to the wave with the frequency k in the time t, if each step is 1 − tk²/n (forward) or 1/(1 + tk²/n) (backward). @param {string} w @param {number} n @param {number} t @param {number} k */
export const steps = (w, n, t, k) => (w === 'forward' ? (1 - (t * k * k) / n) ** n : (1 + (t * k * k) / n) ** -n);
export const worst = (/** @type {string} */ w, /** @type {number} */ n, /** @type {number} */ t) => Math.max(...range(1, 5).map((k) => Math.abs(steps(w, n, t, k) - Math.exp(-t * k * k))));
/** The size of the wave number k after the time t, if its rate is −k² turned by the angle a in degrees. @param {number} k @param {number} t @param {number} a */
export const factor = (k, t, a) => Math.exp(-k * k * t * (a === 90 ? 0 : Math.cos((a * Math.PI) / 180)));
/** Half of everything is lost in each unit of time; at the times 1, 2, 3 something is added. The amount at the time t. @param {number[]} p start, then the three pulses @param {number} t */
export const amount = (p, t) => sum(p.map((x, i) => (t >= i ? x * 2 ** (i - t) : 0)));
/** The solution of u' = F(u) with the start u0, and the time at which it becomes infinite. @param {string} k @param {number} u0 */
export const flow = (k, u0) => (k === 'sin' ? { end: Infinity, u: (/** @type {number} */ t) => 2 * Math.atan(Math.tan(u0 / 2) * Math.exp(t)) } : k === 'sq' ? { end: u0 ? 1 / u0 : Infinity, u: (/** @type {number} */ t) => u0 / (1 - u0 * t) } : { end: u0 > 1 ? Math.log(u0 / (u0 - 1)) : Infinity, u: (/** @type {number} */ t) => (u0 ? 1 / (1 + (1 / u0 - 1) * Math.exp(t)) : 0) });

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
  // Is one long step the same as two short ones?
  twice: {
    height: 300, last: 250,
    desc: 'A function on a circle and what becomes of it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let r = 'odd'; const S = slider(fig, 'ev-s', 3, () => change()), T = slider(fig, 'ev-t', 4, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('ev-r', () => r, (/** @type {string} */ v) => { r = v; change(); }), s = () => S.v / 10, t = () => T.v / 10, g = () => gap(r, s(), t()), h = () => top((x) => value(step(r, s() + t(), START_F), x));
      function draw() {
        seen1(); S.show(dec(s(), 1)); T.show(dec(t(), 1)); fig.clear(); frame(P, 142, 126); P.path([[-138, 0], [138, 0]], { stroke: paint('mute') }); const at = (/** @type {Waves} */ f) => range(0, 120).map((i) => /** @type {Pt} */ ([-132 + 2.2 * i, 52 * value(f, (i * Math.PI) / 60)])); P.path(at(START_F), { fill: 'none', stroke: paint('mute'), 'stroke-width': 1.8 }); P.path(at(step(r, s() + t(), START_F)), { fill: 'none', stroke: paint('blue'), 'stroke-width': 6, 'stroke-opacity': 0.6 }); P.path(at(step(r, s(), step(r, t(), START_F))), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.4 });
        const l = lines(fig, 312); l(48, 'one step: s + t', bold('blue')); l(70, 'two steps: first t, then s', bold('yellow')); l(104, `largest difference: ${g() ? dec(g(), 3) : '0'}`, bold(g() ? 'pink' : 'green')); l(126, `height at the end: ${dec(h(), 2)}`, START);
      }
      const start = () => { r = 'odd'; S.v = 3; T.v = 4; };
      const goals = fig.goals({
        state: () => [['heat', 'shift', 'odd'].indexOf(r), S.v, T.v],
        targets: [
          { goal: 'Take the heat with $s=t$, and let the height at the end be below $0.5$.', setup: start, check: () => (r !== 'heat' ? 'take the heat.' : S.v !== T.v ? 'choose equal times.' : h() < 0.5 || 'the height is still too large.'), why: 'For example $s=t=0.4$. The waves with the frequencies $2$ and $3$ have almost disappeared then.' },
          { goal: 'Take the rule with $t^2$ and one time $0$, such that the height at the end is below $0.5$.', setup: start, check: () => (r !== 'odd' ? 'take the rule with $t^2$.' : S.v && T.v ? 'no time is $0$.' : h() < 0.5 || 'the height is still too large.'), why: 'Here both ways agree, because one of the steps does nothing.' },
          { goal: 'Take the rule with $t^2$ and two times above $0$, such that both ways agree.', setup: start, impossible: true, check: () => (r !== 'odd' ? 'take the rule with $t^2$.' : !S.v || !T.v ? 'one time is $0$.' : 'the ways do not agree.'), why: '$(s+t)^2$ is larger than $s^2+t^2$. So one long step removes more than two short ones. This rule depends on when we look, and it is no semigroup.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the quotient have a limit?
  rate: {
    height: 300, last: 250,
    desc: 'A quotient of differences as a curve.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'jump'; const J = slider(fig, 'ev-j', 2, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('ev-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), X = () => quotient(k, J.v);
      function draw() {
        seen1(); J.show(String(J.v)); fig.clear(); frame(P, 142, 126); const x = X(), cut = (/** @type {number} */ y) => Math.max(-119, Math.min(119, y)), at = (/** @type {(x: number) => number} */ f, /** @type {number} */ u) => range(0, 512).map((i) => /** @type {Pt} */ ([-132 + (264 * i) / 512, cut(u * f((i + 0.5) / 512.5))])); P.path([[-138, 0], [138, 0]], { stroke: paint('mute') }); P.path(at((y) => shape(k, y), 50), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.4 }); if (k !== 'jump') P.path(at((y) => slope(k, y), 12), { fill: 'none', stroke: paint('green'), 'stroke-width': 6, 'stroke-opacity': 0.6 }); P.path(at(x.q, 12), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.4 });
        const l = lines(fig, 312); l(48, `h = 1/${2 ** J.v}`, BOLD); l(70, `size of the quotient: ${dec(x.size, 2)}`, bold('yellow')); if (k !== 'jump') l(104, `distance from f′: ${dec(x.error, 3)}`, bold('green')); else l(104, 'there is no f′ in the space', bold('pink'));
      }
      const start = () => { k = 'jump'; J.v = 2; };
      const goals = fig.goals({
        state: () => [['wave', 'tent', 'jump'].indexOf(k), J.v],
        targets: [
          { goal: 'Take the tent, and get a distance below $0.6$ from the derivative.', setup: start, check: () => (k !== 'tent' ? 'take the tent.' : X().error < 0.6 || 'the distance is too large.'), why: '$h\\le\\frac1{128}$. The derivative jumps, but it is a function in $L^2$. So the quotient has a limit in $L^2$.' },
          { goal: 'Take the jump, and make the size of the quotient larger than $15$.', setup: start, check: () => (k !== 'jump' ? 'take the jump.' : X().size > 15 || 'the size is too small.'), why: 'The quotient is $\\pm\\frac1h$ on two pieces of the length $h$. So its size is $\\sqrt{2/h}$, and this has no bound.' },
          { goal: 'Take the jump, and make the size of the quotient smaller than $1$.', setup: start, impossible: true, check: () => (k !== 'jump' ? 'take the jump.' : 'the size is at least $2$.'), why: 'The size $\\sqrt{2/h}$ only grows when $h$ becomes smaller. So the quotient has no limit in $L^2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How should a computer go forward?
  steps: {
    height: 300, last: 250,
    desc: 'Bars for five waves, exact and calculated in steps.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let w = 'forward'; const N = slider(fig, 'ev-n', 4, () => change()), T = slider(fig, 'ev-u', 10, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('ev-w', () => w, (/** @type {string} */ v) => { w = v; change(); }), t = () => T.v / 10, big = () => Math.max(...range(1, 5).map((k) => Math.abs(steps(w, N.v, t(), k)))), e = () => worst(w, N.v, t());
      function draw() {
        seen1(); N.show(String(N.v)); T.show(dec(t(), 1)); fig.clear(); frame(P, 142, 126); P.path([[-138, 0], [138, 0]], { stroke: paint('mute') }); for (const k of range(1, 5)) { const x = -104 + 52 * (k - 1), v = steps(w, N.v, t(), k), y = Math.max(-1.12, Math.min(1.12, v)) * 90, bar = (/** @type {number} */ a, /** @type {number} */ z, /** @type {string} */ c) => { if (Math.abs(z) > 0.5) P.path(corners(a, Math.min(0, z), 17, Math.abs(z)), { close: 1, fill: wash(c, 50), stroke: paint(c), 'stroke-width': 1.8 }); }; bar(x - 18, 90 * Math.exp(-t() * k * k), 'green'); bar(x + 1, y, Math.abs(v) > 1 ? 'pink' : 'yellow'); P.text([x, y < -12 ? 12 : -14], String(k), { ...SMALL, 'font-size': 14 }, 0, 5); }
        const l = lines(fig, 312), f = (/** @type {number} */ x) => (x > 9999 ? 'more than 9999' : dec(x, 3)); l(48, `largest number: ${f(big())}`, bold(big() > 1 ? 'pink' : 'yellow')); l(70, `largest error: ${f(e())}`, START);
      }
      const start = () => { w = 'forward'; N.v = 4; T.v = 10; };
      const goals = fig.goals({
        state: () => [w === 'forward' ? 0 : 1, N.v, T.v],
        targets: [
          { goal: 'Go forward to $t=1$, and keep all numbers between $-1$ and $1$.', setup: start, check: () => (w !== 'forward' ? 'go forward.' : T.v !== 10 ? 'take $t=1$.' : big() <= 1 || 'a number is too large.'), why: 'At least $13$ steps: for the frequency $5$ we need $\\frac{25}n\\le2$. For a finer picture with higher frequencies even this is not enough.' },
          { goal: 'Go backward to $t=1$ with a largest error below $0.02$.', setup: start, check: () => (w !== 'backward' ? 'go backward.' : T.v !== 10 ? 'take $t=1$.' : e() < 0.02 || 'the error is too large.'), why: '$9$ steps are enough, and this does not depend on the highest frequency.' },
          { goal: 'Go backward, and let a number become larger than $1$.', setup: start, impossible: true, check: () => (w !== 'backward' ? 'go backward.' : 'all numbers are between $0$ and $1$.'), why: '$\\frac1{1+tk^2/n}$ lies between $0$ and $1$ for all $t$, $k$ and $n$. So no state becomes larger.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which waves disappear?
  ray: {
    height: 300, last: 250,
    desc: 'Points on a ray in the complex plane.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'ev-a', 6, () => change()), T = slider(fig, 'ev-b', 2, () => change()); const change = () => { goals.update(); draw(); }; const a = () => 10 * A.v, t = () => T.v / 10, v = () => factor(5, t(), a());
      function draw() {
        A.show(`${a()}°`); T.show(dec(t(), 1)); fig.clear(); frame(P, 142, 126); P.path(corners(0, -125, 141, 250), { close: 1, fill: wash('pink', 14), stroke: 'none' }); axes(P, 138, 122); const g = (a() * Math.PI) / 180, at = (/** @type {number} */ k) => /** @type {Pt} */ ([-4.5 * k * k * Math.cos(g), -4.5 * k * k * Math.sin(g)]); P.path([[0, 0], at(5)], { stroke: paint('line'), 'stroke-width': 2 }); for (const k of range(1, 5)) { const f = factor(k, t(), a()); P.dot(at(k), 4 + 5 * Math.min(1, f), paint(f > 1.0001 ? 'pink' : f > 0.9999 ? 'yellow' : 'blue')); }
        const l = lines(fig, 312), y = v(); l(48, 'wave with the frequency 5:', START); l(70, y > 1e6 ? 'more than a million times as large' : `${y < 0.001 && y > 0 ? 'less than 0.1' : (y >= 10 ? big(Math.round(100 * y)) : dec(100 * y, 1))} % of its size`, bold(y > 1.0001 ? 'pink' : y > 0.9999 ? 'yellow' : 'blue')); l(104, !T.v ? 'nothing has changed yet' : a() < 90 ? 'all waves become smaller' : a() === 90 ? 'all waves keep their size' : 'all waves become larger', BOLD);
      }
      const start = () => { A.v = 6; T.v = 2; };
      const goals = fig.goals({
        state: () => [A.v, T.v],
        targets: [
          { goal: 'Take the angle $80^\\circ$, and bring the wave with the frequency $5$ below $5\\,\\%$.', setup: start, check: () => (a() !== 80 ? 'take the angle $80^\\circ$.' : v() < 0.05 || 'it is still too large.'), why: '$t\\ge0.7$. Each angle below $90^\\circ$ is enough, but the waves disappear more slowly.' },
          { goal: 'Let the wave with the frequency $5$ become more than a million times as large.', setup: start, check: () => (v() > 1e6 || 'it is not that large.'), why: 'For example heat that runs backward, $180^\\circ$, for the time $t=0.6$: the factor is $e^{15}$. So a tiny error in the data destroys everything.' },
          { goal: 'Take the angle $90^\\circ$, and bring the wave with the frequency $5$ below $90\\,\\%$.', setup: start, impossible: true, check: () => (a() !== 90 ? 'take the angle $90^\\circ$.' : 'it keeps its size.'), why: '$|e^{-ik^2t}|=1$ for all $t$. No wave becomes smaller, and so nothing becomes smoother.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What is left of what was added?
  pulses: {
    height: 300, last: 250,
    desc: 'A falling curve with three jumps.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'ev-p', 4, () => change()), B = slider(fig, 'ev-q', 0, () => change()), C = slider(fig, 'ev-v', 2, () => change()), D = slider(fig, 'ev-x', 0, () => change()); const change = () => { goals.update(); draw(); }; const p = () => [A.v, B.v, C.v, D.v], u = () => amount(p(), 4), total = () => sum(p());
      function draw() {
        [A, B, C, D].forEach((v) => v.show(String(v.v))); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ t) => -124 + 60 * t, m = Math.max(4, ...range(0, 3).map((i) => amount(p(), i))), Y = (/** @type {number} */ v) => -96 + (200 * v) / m, cols = ['blue', 'yellow', 'green', 'pink']; P.path([[-138, Y(0)], [138, Y(0)]], { stroke: paint('mute') }); for (const t of range(0, 4)) P.text([X(t), -113], String(t), { ...SMALL, 'font-size': 14 }, 0, 5); for (const i of range(0, 3)) { const ts = range(0, 40).map((q) => i + (q * (4 - i)) / 40), low = (/** @type {number} */ t) => sum(p().slice(0, i).map((x, k) => x * 2 ** (k - t))), high = (/** @type {number} */ t) => low(t) + p()[i] * 2 ** (i - t); if (p()[i]) P.path([...ts.map((t) => /** @type {Pt} */ ([X(t), Y(low(t))])), ...[...ts].reverse().map((t) => /** @type {Pt} */ ([X(t), Y(high(t))]))], { close: 1, fill: wash(cols[i], 45), stroke: paint(cols[i]), 'stroke-width': 1.8 }); }
        const l = lines(fig, 312), q = (/** @type {number} */ i) => frac(p()[i], 2 ** (4 - i)); l(48, 'left at the time 4:', START); l(70, `from the start: ${q(0)}`, bold('blue')); [1, 2, 3].forEach((i) => l(70 + 22 * i, `from the time ${i}: ${q(i)}`, bold(cols[i]))); l(170, `together: ${frac(16 * u(), 16)}`, BOLD);
      }
      const start = () => { A.v = 4; B.v = 0; C.v = 2; D.v = 0; };
      const goals = fig.goals({
        state: () => p(),
        targets: [
          { goal: 'Let exactly $1$ be left at the time $4$, if nothing is added later.', setup: start, check: () => (B.v || C.v || D.v ? 'something was added.' : u() === 1 || 'the amount is different.'), why: '$u_0=16$: after each unit of time half is left.' },
          { goal: 'Let exactly $3$ be left at the time $4$, with $u_0=0$ and only one of $p$, $q$, $r$ above $0$.', setup: start, check: () => (A.v ? 'take $u_0=0$.' : [B.v, C.v, D.v].filter(Boolean).length !== 1 ? 'exactly one of $p$, $q$, $r$ must be above $0$.' : u() === 3 || 'the amount is different.'), why: '$r=6$ or $q=12$. At the time $1$ one would need $p=24$.' },
          { goal: 'Let more be left at the time $4$ than was added in total.', setup: start, impossible: true, check: () => (!total() ? 'nothing was added.' : 'less is left.'), why: 'Each part only becomes smaller. In general: if the semigroup does not enlarge anything, the solution is at most as large as the start and all sources together.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How long does the solution live?
  burst: {
    height: 300, last: 250,
    desc: 'Solutions of an equation as curves over time.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'sq'; const U = slider(fig, 'ev-y', 4, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('ev-f', () => k, (/** @type {string} */ v) => { k = v; change(); }), u0 = () => U.v / 2, X = () => flow(k, u0());
      function draw() {
        seen1(); U.show(dec(u0(), 1)); fig.clear(); frame(P, 142, 126); const px = (/** @type {number} */ t) => -124 + 84 * t, py = (/** @type {number} */ u) => -92 + 42 * u, curve = (/** @type {{ end: number, u: (t: number) => number }} */ f, /** @type {Record<string, any>} */ st) => { const z = range(0, 600).map((i) => i / 200).filter((t) => t < f.end).map((t) => /** @type {Pt} */ ([px(t), py(f.u(t))])).filter((q) => q[1] < 121); if (z.length > 1) P.path(z, { fill: 'none', ...st }); }; P.path([[-138, py(0)], [138, py(0)]], { stroke: paint('mute') }); P.path([[px(0), -98], [px(0), 120]], { stroke: paint('mute') }); for (const t of range(0, 3)) P.text([px(t), -110], String(t), { ...SMALL, 'font-size': 14 }, 0, 5); for (const q of range(1, 6)) if (q !== U.v) curve(flow(k, q / 2), { stroke: paint('mute'), 'stroke-width': 1.5 }); const x = X(); if (x.end < 3.1) P.path([[px(x.end), -92], [px(x.end), 120]], { stroke: paint('pink'), 'stroke-dasharray': '5 5', 'stroke-width': 2 }); curve(x, { stroke: paint('yellow'), 'stroke-width': 4 });
        const l = lines(fig, 312); l(48, `start: ${dec(u0(), 1)}`, bold('yellow')); l(70, x.end === Infinity ? 'the solution lives forever' : `it ends at t = ${dec(x.end, 2)}`, bold(x.end === Infinity ? 'green' : 'pink'));
      }
      const start = () => { k = 'sq'; U.v = 4; };
      const goals = fig.goals({
        state: () => [['sq', 'low', 'sin'].indexOf(k), U.v],
        targets: [
          { goal: 'Take $F(u)=u^2-u$ and a start above $0$, and let the solution live forever.', setup: start, check: () => (k !== 'low' ? 'take $F(u)=u^2-u$.' : !U.v ? 'take a start above $0$.' : X().end === Infinity || 'the solution ends.'), why: '$u_0=0.5$ or $u_0=1$. Below $1$ the linear part $-u$ wins, and the solution goes to $0$. At $1$ it stays.' },
          { goal: 'Take $F(u)=u^2$, and let the solution end before $t=0.5$.', setup: start, check: () => (k !== 'sq' ? 'take $F(u)=u^2$.' : X().end < 0.5 || 'it lives longer.'), why: '$u_0\\ge2.5$. The solution is $\\frac{u_0}{1-u_0t}$, and it ends at $t=\\frac1{u_0}$.' },
          { goal: 'Take $F(u)=\\sin u$, and let the solution end.', setup: start, impossible: true, check: () => (k !== 'sin' ? 'take $F(u)=\\sin u$.' : 'it lives forever.'), why: '$|\\sin u|\\le1$, so $u$ grows at most by $1$ in each unit of time. So it cannot become infinite in a finite time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
