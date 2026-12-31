// ABOUTME: The figures of the page on analytic continuation: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/germ-planes.mjs for the live figures.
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
const plus = (/** @type {number[]} */ a, /** @type {number[]} */ b) => /** @type {Pt} */ ([a[0] + b[0], a[1] + b[1]]);
const times = (/** @type {number[]} */ a, /** @type {number[]} */ b) => /** @type {Pt} */ ([a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]);
const over = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const n = b[0] ** 2 + b[1] ** 2; return /** @type {Pt} */ ([(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]); };
/** The singular points of 1/(1 − z) and of 1/(1 + z²). */
export const POLES = /** @type {Record<string, number[][]>} */ ({ p: [[1, 0]], q: [[0, 1], [0, -1]] });
/** The value of one of these functions. @param {string} f @param {number[]} z */
export const value = (f, z) => over([1, 0], f === 'p' ? [1 - z[0], -z[1]] : plus([1, 0], times(z, z)));
/** The radius of convergence of its power series around c: the distance to the nearest singular point. @param {string} f @param {number[]} c */
export const radius = (f, c) => Math.min(...POLES[f].map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
/** The first n + 1 terms of this series at z. A term of 1/(p − z) is (z − c)^k / (p − c)^(k+1), and 1/(1 + z²) is a sum of two such fractions. @param {string} f @param {number[]} c @param {number[]} z @param {number} n */
export const taylor = (f, c, z, n) => { let s = /** @type {Pt} */ ([0, 0]); POLES[f].forEach((p, j) => { const d = [p[0] - c[0], p[1] - c[1]], q = over([z[0] - c[0], z[1] - c[1]], d); let t = over(f === 'p' ? [1, 0] : [0, j ? -0.5 : 0.5], d); for (let k = 0; k <= n; k++) { s = plus(s, t); t = times(t, q); } }); return s; };
/** The root of z that lies nearest to the root w. @param {number[]} z @param {number[]} w */
export const root = (z, w) => { const r = Math.sqrt(Math.hypot(z[0], z[1])), t = Math.atan2(z[1], z[0]) / 2, u = /** @type {Pt} */ ([r * Math.cos(t), r * Math.sin(t)]); return u[0] * w[0] + u[1] * w[1] < 0 ? /** @type {Pt} */ ([-u[0], -u[1]]) : u; };
/** How often a closed polygon runs around p, or null if it meets p. @param {number[][]} L @param {number[]} p */
export const winding = (L, p) => { let t = 0; for (let i = 0; i < L.length; i++) { const a = [L[i][0] - p[0], L[i][1] - p[1]], b = [L[(i + 1) % L.length][0] - p[0], L[(i + 1) % L.length][1] - p[1]], c = a[0] * b[1] - a[1] * b[0], d = a[0] * b[0] + a[1] * b[1]; if (Math.abs(c) < 1e-9 && d <= 1e-9) return null; t += Math.atan2(c, d); } return Math.round(t / (2 * Math.PI)); };
/** Three functions for the reflection: z², iz and z² + i. @param {string} f @param {number[]} z */
export const image = (f, z) => (f === 'i' ? /** @type {Pt} */ ([-z[1] || 0, z[0]]) : plus(times(z, z), [0, f === 'a' ? 1 : 0]));
/** The absolute value of the sum of z^k, or of z^(2^k), at the radius 1 − 2^(−m) and the angle of j/16 of a turn. @param {string} f @param {number} j @param {number} m */
export const ray = (f, j, m) => { const r = 1 - 2 ** -m, e = (/** @type {number} */ n) => (Math.PI * (j * n % 16)) / 8; if (f === 'g') return 1 / Math.hypot(1 - r * Math.cos(e(1)), r * Math.sin(e(1))); let z = [0, 0]; for (let k = 0; k < 20; k++) { const n = 2 ** k; z = plus(z, [r ** n * Math.cos(e(n)), r ** n * Math.sin(e(n))]); } return Math.hypot(z[0], z[1]); };
/** The sum of n^(−s) up to N, and what is left if the integral of x^(−s) from 1 to N is taken away. @param {number} s @param {number} N */
export const strip = (s, N) => { const a = sum(range(1, N).map((n) => n ** -s)); return { a, d: a - (s === 1 ? Math.log(N) : (N ** (1 - s) - 1) / (1 - s)) }; };
const expo = (/** @type {number[]} */ z) => /** @type {Pt} */ ([Math.exp(z[0]) * Math.cos(z[1]), Math.exp(z[0]) * Math.sin(z[1])]);
/** The zeta function by the formula of Euler and Maclaurin, for s ≠ 1. @param {number[]} s */
export const zeta = (s) => {
  const N = 40, L = Math.log(N), p = (/** @type {number} */ n) => expo([-s[0] * Math.log(n), -s[1] * Math.log(n)]); let z = /** @type {Pt} */ ([0, 0]); for (let n = 1; n < N; n++) z = plus(z, p(n)); const q = expo([-s[0] * L, -s[1] * L]); z = plus(z, plus(over([N * q[0], N * q[1]], [s[0] - 1, s[1]]), [q[0] / 2, q[1] / 2]));
  let t = times(s, [q[0] / N, q[1] / N]); [1 / 6, -1 / 30, 1 / 42, -1 / 30, 5 / 66, -691 / 2730, 7 / 6, -3617 / 510, 43867 / 798].forEach((b, i) => { const k = 2 * (i + 1); let f = 1; for (let j = 2; j <= k; j++) f *= j; z = plus(z, [(t[0] * b) / f, (t[1] * b) / f]); t = times(times(t, [s[0] + k - 1, s[1]]), [(s[0] + k) / N ** 2, s[1] / N ** 2]); }); return z;
};
/** The logarithm of the gamma function: Stirling's series after ten steps to the right. @param {number[]} z */
const logGamma = (z) => { const log = (/** @type {number[]} */ w) => /** @type {Pt} */ ([Math.log(Math.hypot(w[0], w[1])), Math.atan2(w[1], w[0])]); let c = /** @type {Pt} */ ([0, 0]); for (let k = 0; k < 10; k++) c = plus(c, log([z[0] + k, z[1]])); const w = /** @type {Pt} */ ([z[0] + 10, z[1]]); let g = plus(times([w[0] - 0.5, w[1]], log(w)), [Math.log(2 * Math.PI) / 2 - w[0], -w[1]]); const v = over([1, 0], w), v2 = times(v, v); let u = v; for (const b of [1 / 12, -1 / 360, 1 / 1260, -1 / 1680]) { g = plus(g, [u[0] * b, u[1] * b]); u = times(u, v2); } return plus(g, [-c[0], -c[1]]); };
/** The completed zeta function π^(−s/2) Γ(s/2) ζ(s) times e^(π|t|/4), or null at its poles 0 and 1. At −2, −4, … a pole of Γ meets a zero of ζ; there the value is taken from 1 − s. @param {number[]} s @returns {Pt | null} */
export const lambda = (s) => { if (s[1] === 0 && (s[0] === 0 || s[0] === 1)) return null; if (s[1] === 0 && s[0] < 0 && s[0] % 2 === 0) return lambda([1 - s[0], 0]); const g = logGamma([s[0] / 2, s[1] / 2]), l = Math.log(Math.PI) / 2; return times(expo([g[0] - s[0] * l + (Math.PI * Math.abs(s[1])) / 4, g[1] - s[1] * l]), zeta(s)); };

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
/** A complex number in words. @param {number[]} z @param {number} [k] */
const num = (z, k = 2) => { const a = +z[0].toFixed(k) || 0, b = +z[1].toFixed(k) || 0; return b === 0 ? neg(a) : `${a === 0 ? '' : neg(a)}${a === 0 ? (b < 0 ? '−' : '') : b < 0 ? ' − ' : ' + '}${Math.abs(b) === 1 ? '' : Math.abs(b)}i`; };
/** The part of a disk that lies in the frame, with its border inside the frame. @param {any} P @param {Pt} c @param {number} r @param {string} color @param {number} k @param {number} w @param {number} h */
const cut = (P, c, r, color, k, w, h) => { const L = range(0, 120).map((i) => /** @type {Pt} */ ([c[0] + r * Math.cos((Math.PI * i) / 60), c[1] + r * Math.sin((Math.PI * i) / 60)])), on = (/** @type {Pt} */ z) => Math.abs(z[0]) <= w && Math.abs(z[1]) <= h; if (k) P.path(L.map((z) => /** @type {Pt} */ ([clamp(z[0], -w, w), clamp(z[1], -h, h)])), { close: 1, fill: wash(color, k), stroke: 'none' }); let run = /** @type {Pt[]} */ ([]); for (const z of [...L, null]) { if (z && on(z)) run.push(z); else { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint(color), 'stroke-width': 2 }); run = []; } } };
const HALO = { ...SMALL, class: 'halo' };
/** A small cross at a singular point. @param {any} P @param {Pt} z */
const cross = (P, z) => { for (const s of [1, -1]) P.path([[z[0] - 6, z[1] - 6 * s], [z[0] + 6, z[1] + 6 * s]], { stroke: paint('pink'), 'stroke-width': 3 }); };

export const FIGURES = {
  // How far does the series reach?
  disk: {
    height: 300, last: 250,
    desc: 'A plane with the singular points of a function, a centre and the largest disk around it without a singular point. A second point can be moved in and out of the disk.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 40, N = slider(fig, 'ct-n', 3, () => change()); let f = 'q', c = /** @type {Pt} */ ([0, 0]), z = /** @type {Pt} */ ([0.5, 0.5]); const change = () => { goals.update(); draw(); }, show = fig.choice('ct-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), at = (/** @type {number[]} */ p) => /** @type {Pt} */ ([U * p[0], U * p[1]]), snap = (/** @type {Pt} */ w) => /** @type {Pt} */ ([clamp(Math.round((4 * w[0]) / U) / 4, -3, 3) || 0, clamp(Math.round((4 * w[1]) / U) / 4, -2.5, 2.5) || 0]), R = () => radius(f, c), far = () => Math.hypot(z[0] - c[0], z[1] - c[1]), inside = () => far() < R() - 1e-9, n = () => 5 * (N.v + 1), hit = () => R() < 1e-9;
      const point = (/** @type {string} */ key, /** @type {string} */ label, /** @type {Pt} */ p, /** @type {string} */ color, /** @type {(q: Pt) => void} */ set) => P.drag(key, label, at(p), { step: 10, r: 7, color: paint(color), ok: () => true, by: (/** @type {Pt} */ d) => at(snap(at([p[0] + d[0] / 4, p[1] + d[1] / 4]))), say: () => num(p) }, (/** @type {Pt} */ w) => { const q = snap(w); if (q[0] === p[0] && q[1] === p[1]) return; set(q); change(); });
      function draw() {
        show(); N.show(String(n())); fig.clear(); frame(P, 142, 126); axes(P, 142, 126); if (!hit()) cut(P, at(c), U * R(), 'blue', 20, 142, 126); P.text(at([1, 0]), '1', HALO, f === 'p' ? 12 : 0, 17); P.text(at([0, 1]), 'i', HALO, -12, 5); for (const p of POLES[f]) cross(P, at(p));
        point('c', 'the centre', c, 'blue', (q) => { c = q; }); point('z', 'the point z', z, 'yellow', (q) => { z = q; });
        const l = lines(fig, 312), pole = POLES[f].some((p) => p[0] === z[0] && p[1] === z[1]), t = hit() ? [0, 0] : taylor(f, c, z, n() - 1), big = Math.hypot(t[0], t[1]) > 999; l(48, hit() ? 'the centre is singular' : `centre ${num(c)}, radius ${dec(R(), 2)}`, bold(hit() ? 'pink' : 'blue')); l(84, pole ? 'z is a singular point' : `f(z) = ${num(value(f, z), 3)}`, bold(pole ? 'pink' : 'yellow')); if (!hit()) { l(108, `${n()} terms: ${big ? 'very large' : num(t, 3)}`); l(144, inside() ? 'z lies in the disk' : far() > R() + 1e-9 ? 'z lies outside the disk' : 'z lies on the border', bold(inside() ? 'green' : 'pink')); }
      }
      const start = () => { f = 'q'; c = [0, 0]; z = [0.5, 0.5]; N.v = 3; };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), ...c, ...z, N.v],
        targets: [
          { goal: 'Take $\\frac1{1+z^2}$ and put $z$ on $2$. Find a centre whose disk contains $z$.', setup: start, check: () => (f !== 'q' ? 'take the other function.' : z[0] !== 2 || z[1] ? 'put $z$ on $2$.' : inside() || 'this disk does not contain $z$.'), hint: 'Move the centre in the direction of $z$.', why: 'With the centre $0$ the series can never reach the point $2$. With another centre it does, and it belongs to the same function.' },
          { goal: 'Put $z$ into the disk, more than $2$ away from the centre.', setup: start, check: () => (hit() ? 'the centre is a singular point.' : !inside() ? '$z$ is not in the disk.' : far() > 2 || `the distance is $${dec(far(), 2)}$.`), hint: 'How does the disk become larger?', why: 'The disk becomes larger if the centre moves away from the singular points.' },
          { goal: 'Find a centre whose disk contains a singular point.', setup: start, impossible: true, check: () => (hit() ? 'the centre is a singular point, and there is no series.' : `the nearest singular point has the distance $${dec(R(), 2)}$, and this is the radius.`), why: 'In the disk the sum of the series is holomorphic. At a singular point the function tends to infinity. So the disk always ends there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A walk with disks.
  chain: {
    height: 300, last: 250,
    desc: 'A plane with a pink cross at 0 and a chain of disks. Each new disk has its centre in the disk before it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 44, Z0 = () => [{ c: /** @type {Pt} */ ([1, 0]), w: /** @type {Pt} */ ([1, 0]) }]; let L = Z0(), p = /** @type {Pt} */ ([1, 0]); const change = () => { goals.update(); draw(); }, at = (/** @type {number[]} */ q) => /** @type {Pt} */ ([U * q[0], U * q[1]]), last = () => L[L.length - 1], same = () => p[0] === last().c[0] && p[1] === last().c[1], fit = (/** @type {number[]} */ q) => { const { c } = last(); return Math.abs(q[0]) <= 2.5 && Math.abs(q[1]) <= 2.25 && Math.hypot(q[0] - c[0], q[1] - c[1]) < Math.hypot(c[0], c[1]) - 1e-9; };
      fig.press('ct-b', (/** @type {string} */ v) => { if (v === 'back') { if (L.length > 1) L = L.slice(0, -1); p = last().c; } else if (!same()) L = [...L, { c: p, w: root(p, last().w) }]; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); axes(P, 142, 126); const s = last(); L.slice(0, -1).slice(-8).forEach(({ c }) => cut(P, at(c), U * Math.hypot(c[0], c[1]), 'mute', 0, 142, 126)); cut(P, at(s.c), U * Math.hypot(s.c[0], s.c[1]), 'blue', 22, 142, 126); P.path([...L.map((x) => at(x.c)), at(p)], { fill: 'none', stroke: paint('green'), 'stroke-width': 2.4 }); L.forEach(({ c }) => P.dot(at(c), 4, paint('green'))); cross(P, [0, 0]); P.text(at([1, 0]), '1', HALO, 9, 17); P.text(at([-1, 0]), '−1', HALO, -9, 17);
        P.drag('p', 'the point in the last disk', at(p), { step: 11, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => { const q = [p[0] + d[0] / 4, p[1] + d[1] / 4]; return at(fit(q) ? q : p); }, say: () => num(p) }, (/** @type {Pt} */ w) => { const q = /** @type {Pt} */ ([Math.round((4 * w[0]) / U) / 4 || 0, Math.round((4 * w[1]) / U) / 4 || 0]); if (!fit(q) || (q[0] === p[0] && q[1] === p[1])) return; p = q; change(); });
        const l = lines(fig, 312); l(48, pts(L.length, 'disk'), bold('blue')); l(84, `at the centre ${num(s.c)}:`); l(108, `value ${num(s.w)}`, bold('green')); l(144, same() ? 'first move the yellow point' : `at the yellow point: ${num(root(p, s.w))}`, same() ? undefined : bold('yellow'));
      }
      const start = () => { L = Z0(); p = [1, 0]; };
      const goals = fig.goals({
        state: () => [L.length, ...last().c, ...last().w, ...p],
        targets: [
          { goal: 'Come to the centre $-1$ with the value $-i$.', setup: start, check: () => (last().c[0] !== -1 || last().c[1] ? 'the last centre is not $-1$.' : last().w[1] < -0.5 || 'the value is $i$.'), hint: 'There are two ways around $0$.', why: 'Below $0$ the angle goes from $0$ to $-180$ degrees, and the root has half of this angle. Above $0$ we get $i$.' },
          { goal: 'Come back to the centre $1$ with the value $-1$.', setup: start, check: () => (last().c[0] !== 1 || last().c[1] ? 'the last centre is not $1$.' : last().w[0] < 0 || 'the value is $1$.'), hint: 'Go all the way around $0$.', why: 'We are at the old place, but with a new series: it is the old one with the opposite sign.' },
          { goal: 'Come to the centre $-1$ with the value $1$.', setup: start, impossible: true, check: () => (last().c[0] !== -1 || last().c[1] ? 'the last centre is not $-1$.' : `the value is $${last().w[1] > 0 ? 'i' : '-i'}$.`), why: 'In the first disk the square of the function is $z$. This equation stays true in each new disk. So the value at $-1$ is a number with the square $-1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What changes on a round trip?
  loop: {
    height: 300, last: 250,
    desc: 'A closed path with a fixed start and four movable corners, and two singular points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 60, S = [0, -1.75], Z0 = [[1, -1.25], [0.75, -0.75], [-0.75, -0.75], [-1, -1.25]]; let f = 'r', z = Z0.map((q) => [...q]); const change = () => { goals.update(); draw(); }, show = fig.choice('ct-g', () => f, (/** @type {string} */ v) => { f = v; change(); }), at = (/** @type {number[]} */ q) => /** @type {Pt} */ ([U * q[0], U * q[1]]), L = () => [S, ...z], wind = () => [winding(L(), [-1, 0]), winding(L(), [1, 0])], bad = () => wind().some((w) => w === null), diff = () => (wind()[1] ?? 0) - (wind()[0] ?? 0), both = () => (wind()[1] ?? 0) + (wind()[0] ?? 0), moved = () => (f === 'r' ? both() % 2 !== 0 : diff() !== 0), turns = (/** @type {number | null} */ w) => (w ? `${pts(Math.abs(w), 'time')} ${w > 0 ? '↺' : '↻'}` : 'not at all');
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.path([[-142, 0], [142, 0]], { stroke: paint('line') }); const Q = L().map(at); Q.forEach((q, i) => { const r = Q[(i + 1) % Q.length], d = Math.hypot(r[0] - q[0], r[1] - q[1]); P.path([q, r], { stroke: paint('green'), 'stroke-width': 2.6 }); if (d > 34) { const m = /** @type {Pt} */ ([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]), e = /** @type {Pt} */ ([m[0] + (9 * (r[0] - q[0])) / d, m[1] + (9 * (r[1] - q[1])) / d]); go(P, m, e, 0, 'green'); } });
        for (const x of [-1, 1]) { cross(P, at([x, 0])); P.text(at([x, 0]), x < 0 ? '−1' : '1', HALO, 0, 23); } P.dot(at(S), 6, paint('ink'));
        z.forEach((q, i) => P.drag(`z${i}`, `the corner ${i + 1}`, at(q), { step: 15, r: 6.5, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at([clamp(q[0] + d[0] / 4, -2, 2), clamp(q[1] + d[1] / 4, -1.75, 1.75)]), say: () => num(q) }, (/** @type {Pt} */ w) => { const n = [clamp(Math.round(w[0] / 15) / 4, -2, 2) || 0, clamp(Math.round(w[1] / 15) / 4, -1.75, 1.75) || 0]; if (n[0] === q[0] && n[1] === q[1]) return; z = z.map((v, j) => (j === i ? n : v)); change(); }));
        const l = lines(fig, 312), [a, b] = wind(); if (bad()) { l(48, 'the path meets a singular point', bold('pink')); return; } l(48, `around −1: ${turns(a)}`); l(72, `around 1: ${turns(b)}`); l(108, 'after the round trip:'); l(132, !moved() ? 'the old value' : f === 'r' ? 'the old value times −1' : `the old value ${diff() > 0 ? '+' : '−'} ${Math.abs(diff()) * 2}πi`, bold(moved() ? 'pink' : 'green'));
      }
      const start = () => { f = 'r'; z = Z0.map((q) => [...q]); };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), ...z.flat()],
        targets: [
          { goal: 'Take the root. Find a round trip that changes its value.', setup: start, check: () => (f !== 'r' ? 'take the root.' : bad() ? 'the path meets a singular point.' : moved() || 'the value is the old one.'), hint: 'Go around one of the two points.', why: 'Around one of the points the root of $z^2-1$ changes its sign.' },
          { goal: 'Take the logarithm. Find a path around both points that brings back the old value.', setup: start, check: () => (f !== 'l' ? 'take the logarithm.' : bad() ? 'the path meets a singular point.' : !wind()[0] || !wind()[1] ? 'the path does not go around both points.' : !moved() || 'the value has changed.'), hint: 'Go around both points in the same direction.', why: 'One point adds $2\\pi i$, and the other one takes $2\\pi i$ away. So outside a disk with both points this function has a single value.' },
          { goal: 'Take the root. Go around each of the two points exactly once, and change the value.', setup: start, impossible: true, check: () => (f !== 'r' ? 'take the root.' : bad() ? 'the path meets a singular point.' : wind().some((w) => Math.abs(w ?? 0) !== 1) ? 'the path does not go around each point once.' : 'the value is the old one.'), why: 'Each point changes the sign once, in either direction. Two changes cancel.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function and its mirror image.
  mirror: {
    height: 300, last: 250,
    desc: 'On the left a point and its mirror image under the real line. On the right the values of a function at both points, and the mirror image of the first value.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 44, V = 19; let f = 'q', z = /** @type {Pt} */ ([0.75, 0.5]); const change = () => { goals.update(); draw(); }, show = fig.choice('ct-h', () => f, (/** @type {string} */ v) => { f = v; change(); }), A = (/** @type {number[]} */ q) => /** @type {Pt} */ ([-71 + U * q[0], U * q[1]]), B = (/** @type {number[]} */ q) => /** @type {Pt} */ ([71 + V * q[0], V * q[1]]), bar = (/** @type {number[]} */ q) => /** @type {Pt} */ ([q[0], -q[1] || 0]), v = () => image(f, z), u = () => image(f, bar(z)), fits = () => { const m = bar(v()), k = u(); return Math.hypot(m[0] - k[0], m[1] - k[1]) < 1e-9; };
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.path([[0, -126], [0, 126]], { stroke: paint('line') }); for (const x of [-71, 71]) { P.path([[x - 64, 0], [x + 64, 0]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path([[x, -90], [x, 90]], { stroke: paint('line') }); } P.text([-71, 104], 'z', NUM, 0, 5); P.text([71, 104], 'f(z)', NUM, 0, 5);
        P.path([A(z), A(bar(z))], { stroke: paint('mute'), 'stroke-dasharray': '4 4' }); P.path([B(v()), B(bar(v()))], { stroke: paint('mute'), 'stroke-dasharray': '4 4' }); P.dot(A(bar(z)), 6, paint('blue')); P.dot(B(v()), 6, paint('yellow')); P.dot(B(u()), 6, paint('blue')); ring(P, B(bar(v())), 10, { fill: 'none', stroke: paint(fits() ? 'green' : 'pink'), 'stroke-width': 2.4 });
        P.drag('z', 'the point z', A(z), { step: 11, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => A([clamp(z[0] + d[0] / 4, -1.25, 1.25), clamp(z[1] + d[1] / 4, 0, 1.25)]), say: () => num(z) }, (/** @type {Pt} */ w) => { const q = /** @type {Pt} */ ([clamp(Math.round((4 * (w[0] + 71)) / U) / 4, -1.25, 1.25) || 0, clamp(Math.round((4 * w[1]) / U) / 4, 0, 1.25) || 0]); if (q[0] === z[0] && q[1] === z[1]) return; z = q; change(); });
        const l = lines(fig, 312); l(48, `z = ${num(z)}`); l(72, `yellow value: ${num(v(), 3)}`, bold('yellow')); l(96, `blue value: ${num(u(), 3)}`, bold('blue')); l(132, fits() ? 'the values are mirror images' : 'the values are not mirror images', bold(fits() ? 'green' : 'pink'));
      }
      const start = () => { f = 'q'; z = [0.75, 0.5]; };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), ...z],
        targets: [
          { goal: 'Take $f(z)=z^2$. Find a point $z$ that is not on the real line and has a real value.', setup: start, check: () => (f !== 'q' ? 'take $z^2$.' : !z[1] ? '$z$ lies on the real line.' : Math.abs(v()[1]) < 1e-9 || 'the value is not real.'), hint: 'When is a square negative?', why: 'If the value is real, it is its own mirror image. So $z$ and $\\bar z$ have the same value.' },
          { goal: 'Take $f(z)=iz$. Find a point $z$ at which the values are mirror images.', setup: start, check: () => (f !== 'i' ? 'take $iz$.' : fits() || 'the values are not mirror images.'), hint: 'The mirror image of $iz$ is $-i\\bar z$.', why: 'It works only at $0$. This function is not real on the real line, so the reflection gives another function, $-iz$.' },
          { goal: 'Take $f(z)=z^2$. Find a point at which the values are not mirror images.', setup: start, impossible: true, check: () => (f !== 'q' ? 'take $z^2$.' : 'the values are mirror images.'), why: '$z^2$ is real on the real line. The function $\\overline{f(\\bar z)}$ is holomorphic and agrees with $f$ there, so it is $f$ everywhere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A wall of singular points.
  ray: {
    height: 300, last: 250,
    desc: 'A disk with a ray, and bars for the absolute value of a sum at points of the ray that come nearer and nearer to the border.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), J = slider(fig, 'ct-j', 3, () => change()), M = slider(fig, 'ct-m', 0, () => change()); let f = 'g'; const change = () => { goals.update(); draw(); }, show = fig.choice('ct-k', () => f, (/** @type {string} */ v) => { f = v; change(); }), m = () => M.v + 1, val = () => ray(f, J.v, m());
      function draw() {
        show(); J.show(`${J.v}/16 of a turn`); M.show(`1 − 1/${2 ** m()}`); fig.clear(); frame(P, 142, 126); const C = -72, R = 60, e = (Math.PI * J.v) / 8, r = 1 - 2 ** -m(); ring(P, [C, 0], R, { fill: wash('blue', 16), stroke: paint('blue'), 'stroke-width': 2 }); for (let j = 0; j < 16; j++) { const t = (Math.PI * j) / 8; P.path([[C + (R - 4) * Math.cos(t), (R - 4) * Math.sin(t)], [C + (R + 4) * Math.cos(t), (R + 4) * Math.sin(t)]], { stroke: paint('mute'), 'stroke-width': 1.4 }); }
        P.path([[C, 0], [C + R * Math.cos(e), R * Math.sin(e)]], { stroke: paint('yellow'), 'stroke-width': 2 }); P.dot([C + R * r * Math.cos(e), R * r * Math.sin(e)], 6, paint('yellow')); P.text([C + R, 0], '1', SMALL, 12, 5);
        const H = 14, S = 15; P.path([[8, -100], [136, -100]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (let i = 1; i <= m(); i++) { const v = ray(f, J.v, i), x = 12 + 10 * (i - 1); P.path(corners(x, -100, 8, S * Math.min(v, H)), { close: 1, fill: paint(v > H ? 'pink' : i === m() ? 'yellow' : 'blue'), stroke: 'none' }); }
        const l = lines(fig, 312); l(48, 'absolute value of the sum:'); l(72, dec(val(), 2), bold(val() > H ? 'pink' : 'yellow')); if (val() > H) l(108, 'the bar is cut off');
      }
      const start = () => { f = 'g'; J.v = 3; M.v = 0; };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), J.v, M.v],
        targets: [
          { goal: 'Take the sum of all powers. Find a direction and a radius with a value above $10$.', setup: start, check: () => (f !== 'g' ? 'take all powers.' : val() > 10 || `the value is $${dec(val(), 2)}$.`), hint: 'The sum is $\\frac1{1-z}$.', why: 'Only the direction of the point $1$ leads to a singular point. In all other directions the function goes on beyond the border.' },
          { goal: 'Take the powers $1,2,4,8,\\dots$ and a direction that is an odd number of sixteenths of a turn. Find a value above $5$.', setup: start, check: () => (f !== 'l' ? 'take the powers $1,2,4,8,\\dots$' : J.v % 2 === 0 ? 'this number of sixteenths is even.' : val() > 5 || `the value is $${dec(val(), 2)}$.`), hint: 'Go nearer to the border.', why: 'From the fifth term on all powers lie on the positive real line, so nothing cancels. The value grows, but slowly.' },
          { goal: 'Take the powers $1,2,4,8,\\dots$ and the radius $1-\\frac1{4096}$. Find a direction with a value below $3$.', setup: start, impossible: true, check: () => (f !== 'l' ? 'take the powers $1,2,4,8,\\dots$' : m() !== 12 ? 'take the radius $1-\\frac1{4096}$.' : `the value is $${dec(val(), 2)}$.`), why: 'In all sixteen directions the late terms are positive and add up. The same happens for each number of $2^m$-th parts of a turn, and these directions come near to every point of the border.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What the integral leaves.
  strip: {
    height: 300, last: 250,
    desc: 'Bars of the heights 1, 1/2 to the s, 1/3 to the s and so on, with the curve x to the minus s. The parts of the bars above the curve are coloured.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'ct-s', 7, () => change()), N = slider(fig, 'ct-t', 3, () => change()), change = () => { goals.update(); draw(); }, s = () => (S.v + 1) / 4, n = () => N.v + 1, V = () => strip(s(), n());
      function draw() {
        S.show(dec(s(), 2)); N.show(String(n())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ x) => -122 + (244 * (x - 1)) / n(), Y = (/** @type {number} */ y) => -100 + 200 * y; for (const i of range(1, n())) { const h = i ** -s(), t = i === n(); P.path(corners(X(i), Y(0), X(i + 1) - X(i), 200 * h), { close: 1, fill: t ? wash('green', 46) : wash('blue', 20), stroke: 'none' }); if (!t) P.path([[X(i), Y(h)], [X(i + 1), Y(h)], ...range(0, 6).map((k) => /** @type {Pt} */ ([X(i + 1 - k / 6), Y((i + 1 - k / 6) ** -s())]))], { close: 1, fill: wash('green', 46), stroke: 'none' }); }
        P.path([[-122, -100], [122, -100]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path(range(0, 90).map((k) => { const x = 1 + (n() * k) / 90; return /** @type {Pt} */ ([X(x), Y(x ** -s())]); }), { fill: 'none', stroke: paint('yellow'), 'stroke-width': 2.4 }); P.text([X(1), -100], '1', SMALL, 0, 17); P.text([X(n() + 1), -100], String(n() + 1), SMALL, 0, 17);
        const l = lines(fig, 312), { a, d } = V(); l(48, `sum of all bars: ${dec(a, 3)}`, bold('blue')); l(72, `integral from 1 to ${n()}: ${dec(a - d, 3)}`, bold('yellow')); l(108, `difference: ${dec(d, 3)}`, bold('green'));
      }
      const start = () => { S.v = 7; N.v = 3; };
      const goals = fig.goals({
        state: () => [S.v, N.v],
        targets: [
          { goal: 'Find numbers $s$ and $N$ for which the sum is above $8$ but the difference is below $0.65$.', setup: start, check: () => (V().a <= 8 ? `the sum is $${dec(V().a, 2)}$.` : V().d < 0.65 || `the difference is $${dec(V().d, 3)}$.`), hint: 'Look between $0$ and $1$.', why: 'For $s\\lt1$ the sum grows without bound, and so does the integral. But their difference stays bounded.' },
          { goal: 'Take $s=1$. Find a difference below $0.6$.', setup: start, check: () => (s() !== 1 ? 'take $s=1$.' : V().d < 0.6 || `the difference is $${dec(V().d, 3)}$.`), hint: 'Take many bars.', why: 'For $s=1$ the difference tends to the constant $\\gamma\\approx0.5772$ of Euler.' },
          { goal: 'Find a difference above $1$.', setup: start, impossible: true, check: () => `the difference is $${dec(V().d, 3)}$.`, why: 'Move all green pieces into the first column. They lie above each other without overlap, and together they have at most the height $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The half turn of zeta.
  zeta: {
    height: 300, last: 250,
    desc: 'The plane with the line of the real part one half, a movable point and its image under the half turn around one half.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 24, V = 4; let s = /** @type {Pt} */ ([2, 6]); const change = () => { goals.update(); draw(); }, at = (/** @type {number[]} */ q) => /** @type {Pt} */ ([U * (q[0] - 0.5), V * q[1]]), t = () => /** @type {Pt} */ ([1 - s[0], -s[1] || 0]), pole = () => !s[1] && s[0] === 1, big = (/** @type {Pt | null} */ z) => (z ? num(z, 3) : 'infinite');
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path(corners(at([0, 0])[0], -126, U, 252), { close: 1, fill: wash('blue', 20), stroke: 'none' }); P.path([[-142, 0], [142, 0]], { stroke: paint('line') }); P.path([[0, -126], [0, 126]], { stroke: paint('blue'), 'stroke-width': 1.8 }); for (const x of [-4, -2, 3, 5]) { P.path([[at([x, 0])[0], -110], [at([x, 0])[0], 126]], { stroke: paint('line') }); P.text([at([x, 0])[0], -119], neg(x), SMALL, 0, 4); } for (const y of [10, 20, -10, -20]) { P.path([[-106, V * y], [142, V * y]], { stroke: paint('line') }); P.text([-140, V * y], `${neg(y)}i`, { ...SMALL, 'font-size': 11, 'text-anchor': 'start' }, 0, 4); }
        P.path([at(s), at(t())], { stroke: paint('mute'), 'stroke-dasharray': '4 4' }); P.dot(at(t()), 6.5, paint('green'));
        P.drag('s', 'the number s', at(s), { step: V, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => at([clamp(s[0] + d[0] / 2, -4, 5), clamp(s[1] + d[1], -26, 26)]), say: () => num(s) }, (/** @type {Pt} */ w) => { const q = /** @type {Pt} */ ([clamp(Math.round(2 * (w[0] / U + 0.5)) / 2, -4, 5) || 0, clamp(Math.round(w[1] / V), -26, 26) || 0]); if (q[0] === s[0] && q[1] === s[1]) return; s = q; change(); });
        const l = lines(fig, 312); l(48, `s = ${num(s)}`, bold('yellow')); l(72, `ζ(s) = ${pole() ? 'infinite' : num(zeta(s), 3)}`); l(108, `Λ(s) = ${big(lambda(s))}`, bold('yellow')); l(132, `Λ(1 − s) = ${big(lambda(t()))}`, bold('green'));
      }
      const start = () => { s = [2, 6]; };
      const goals = fig.goals({
        state: () => [...s],
        targets: [
          { goal: 'Put $s$ on the blue line in the middle, and find a positive value of $\\Lambda$.', setup: start, check: () => (s[0] !== 0.5 ? 'the real part of $s$ is not $\\frac12$.' : (lambda(s) ?? [0])[0] > 0 || 'here $\\Lambda$ is negative.'), hint: 'Begin at $\\frac12$ and go up.', why: 'On this line $\\Lambda$ is real. It is negative at $\\frac12$, so it changes its sign on the way. There is a zero of $\\zeta$ in between: the first one is near $\\frac12+14.13\\,i$.' },
          { goal: 'Find a real number $s$ with $\\zeta(s)=0$.', setup: start, check: () => (s[1] ? '$s$ is not real.' : pole() ? 'at $1$ the function has a pole.' : Math.abs(zeta(s)[0]) < 1e-6 || `here $\\zeta(s)=${dec(zeta(s)[0], 3)}$.`), hint: 'Look at the left.', why: '$\\zeta$ is $0$ at $-2,-4,-6,\\dots$ These are the trivial zeros. There the gamma function is infinite, so $\\Lambda$ does not vanish.' },
          { goal: 'Find a number $s$ at which $\\Lambda(s)$ and $\\Lambda(1-s)$ are different.', setup: start, impossible: true, check: () => (lambda(s) ? 'both values are equal.' : 'both values are infinite.'), why: 'The integral formula for $\\Lambda$ does not change if $s$ and $1-s$ change places. The proof is in the text below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
