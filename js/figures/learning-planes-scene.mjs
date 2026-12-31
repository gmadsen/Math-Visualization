// ABOUTME: The figures of the statistical learning theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/learning-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { chart, nameDots } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const mute = { ...START, fill: 'var(--mute)' }, small = { fill: 'var(--mute)', 'font-size': 13 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
const pen = (/** @type {string} */ c, w = 3, dash = '') => ({ stroke: paint(c), 'stroke-width': w, ...(dash ? { 'stroke-dasharray': dash } : {}) });
/** The marks of the x axis below a chart. @param {any} K @param {number[]} xs @param {number} y */
const under = (K, xs, y) => xs.forEach((x) => K.text([x, y], num(x), small, 0, 17));
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6;
const span = (/** @type {number} */ a, /** @type {number} */ b, n = 160) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/**
 * A point that the reader moves in the coordinates of a chart: `move` gets the place, rounded to the steps and kept in the box.
 * @param {any} C @param {{ xs: Pt, ys: Pt, w: number, h: number }} box of the chart @param {string} key @param {string} label @param {Pt} z
 * @param {{ sx?: number, sy?: number, x?: Pt, y?: Pt, color?: string, say: (z: Pt) => string }} o x and y: the range; leave one out to keep that coordinate @param {(z: Pt) => void} move
 */
function handle(C, { xs, ys, w, h }, key, label, z, { sx = 1, sy = 1, x, y, color = 'var(--yellow)', say }, move) {
  const fit = (/** @type {number} */ v, /** @type {Pt | undefined} */ r, /** @type {number} */ s, /** @type {number} */ old) => (r ? Math.max(r[0], Math.min(r[1], Math.round(v / s) * s)) + 0 : old);
  const to = (/** @type {Pt} */ v) => /** @type {Pt} */ ([fit(v[0], x, sx, z[0]), fit(v[1], y, sy, z[1])]);
  const back = (/** @type {Pt} */ p) => /** @type {Pt} */ ([xs[0] + (p[0] / w + 0.5) * (xs[1] - xs[0]), ys[0] + (p[1] / h + 0.5) * (ys[1] - ys[0])]);
  const set = (/** @type {Pt} */ v) => { const u = to(v); if (!near(u[0], z[0]) || !near(u[1], z[1])) move(u); };
  C.plane.drag(key, label, C.at(z), { step: 0.01, color, ok: () => true, say: () => say(z), by: (/** @type {Pt} */ d) => C.at(to([z[0] + sx * d[0], z[1] + sy * d[1]])) }, (/** @type {Pt} */ p) => set(back(p)));
}
/** A slider with its value beside it. @param {any} fig @param {string} id @param {number} start @param {(n: number) => string} say @param {() => void} change */
function slider(fig, id, start, say, change) {
  const s = fig.control(id, start), out = fig.control(`${id}-v`);
  s.addEventListener('input', change);
  return { get: () => +s.value, set: (/** @type {number} */ v) => { s.value = String(v); }, show: () => { out.textContent = say(+s.value); } };
}

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Random numbers in [0, 1), always the same for one seed. @param {number} seed */
export function dice(seed) { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** m examples: x uniform on [0, 1], label 1 with probability 0.2 for x below 0.5 and 0.8 from there on. @param {number} seed @param {number} m @returns {Pt[]} */
export function sample(seed, m) { const r = dice(seed * 1000 + m); return Array.from({ length: m }, () => { const x = r(); return [x, r() < (x < 0.5 ? 0.2 : 0.8) ? 1 : 0]; }); }
/** The true risk of the rule "1 from a on". @param {number} a */
export const risk = (a) => 0.2 + 0.6 * Math.abs(a - 0.5);
/** Its share of errors on a sample. @param {Pt[]} s @param {number} a */
export const share = (s, a) => s.reduce((n, [x, y]) => n + (x >= a - 1e-9 !== (y === 1) ? 1 : 0), 0) / s.length;
export const CUTS = Array.from({ length: 101 }, (_, i) => i / 100);
/** The smallest share of errors, a rule that has it, and the largest distance from the true risk. @param {Pt[]} s */
export function best(s) { const v = CUTS.map((a) => share(s, a)), low = Math.min(...v); return { low, at: CUTS[v.indexOf(low)], off: Math.max(...CUTS.map((a, i) => Math.abs(v[i] - risk(a)))) }; }
/** The shares of errors of k rules that guess, on m examples. @param {number} seed @param {number} k @param {number} m */
export function guesses(seed, k, m) { const r = dice(seed * 10000 + k + 7 * m); return Array.from({ length: k }, () => { let n = 0; for (let i = 0; i < m; i++) if (r() < 0.5) n++; return n / m; }); }
const cross = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {Pt} */ c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** The half-plane {z : n·z > t} that separates the points with label 1 from the others with the widest gap, or null. @param {Pt[]} ps @param {boolean[]} on @returns {{ n: Pt, t: number } | null} */
export function halfPlane(ps, on) {
  const P = ps.filter((_, i) => on[i]), Q = ps.filter((_, i) => !on[i]); if (!P.length || !Q.length) return { n: [0, 1], t: P.length ? -99 : 99 };
  // The widest gap lies between two points, or between a point and a line through two points of the other side.
  /** @type {Pt[]} */ const ns = []; for (const p of P) for (const q of Q) ns.push([p[0] - q[0], p[1] - q[1]]); for (const G of [P, Q]) for (const a of G) for (const b of G) if (a !== b) ns.push([a[1] - b[1], b[0] - a[0]]);
  let top = 1e-9, out = null;
  for (const v of ns) { const l = Math.hypot(...v); if (l < 1e-9) continue; const n = /** @type {Pt} */ ([v[0] / l, v[1] / l]), f = (/** @type {Pt} */ z) => n[0] * z[0] + n[1] * z[1], a = Math.min(...P.map(f)), b = Math.max(...Q.map(f)); if (a - b > top) { top = a - b; out = { n, t: (a + b) / 2 }; } }
  return out;
}
/** The smallest box around the points with label 1, if it holds no other point. @param {Pt[]} ps @param {boolean[]} on @returns {[number, number, number, number] | null} */
export function boxOf(ps, on) {
  const P = ps.filter((_, i) => on[i]); if (!P.length) return [9, 9, 9, 9]; const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), b = /** @type {[number, number, number, number]} */ ([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
  return ps.some((p, i) => !on[i] && p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3]) ? null : b;
}
/** How many of the 2^n labelings the class makes. @param {Pt[]} ps @param {(ps: Pt[], on: boolean[]) => any} rule */
export const labelings = (ps, rule) => Array.from({ length: 2 ** ps.length }, (_, k) => (rule(ps, ps.map((__, i) => Boolean((k >> i) & 1))) ? 1 : 0)).reduce((s, x) => s + x, 0);
/** The largest number of labelings of m points. */
export const GROWTH = {
  ray: { name: 'rules “1 from a on”', d: 1, of: (/** @type {number} */ m) => m + 1 },
  interval: { name: 'intervals', d: 2, of: (/** @type {number} */ m) => 1 + (m * (m + 1)) / 2 },
  half: { name: 'half-planes', d: 3, of: (/** @type {number} */ m) => 2 * (1 + (m - 1) + ((m - 1) * (m - 2)) / 2) },
};
/** The rules of a class on n points in a row, as rows of signs. @param {string} k @param {number} n @returns {number[][]} */
export function rules(k, n) { const row = (/** @type {(i: number) => boolean} */ f) => Array.from({ length: n }, (_, i) => (f(i) ? 1 : -1)); if (k === 'const') return [row(() => true), row(() => false)]; if (k === 'all') return Array.from({ length: 2 ** n }, (_, b) => row((i) => Boolean((b >> i) & 1))); return Array.from({ length: n }, (_, a) => [row((i) => i >= a), row((i) => i < a)]).flat(); }
/** The best agreement of a class with the signs, and a rule that has it. @param {number[][]} F @param {number[]} s @returns {{ v: number, f: number[] }} */
export function agree(F, s) { let v = -2, f = F[0]; for (const g of F) { let t = 0; for (let i = 0; i < s.length; i++) t += s[i] * g[i]; if (t / s.length > v + 1e-9) { v = t / s.length; f = g; } } return { v, f }; }
/** The average of the best agreement over all signs. @param {string} k @param {number} n */
export const complexity = (k, n) => (k === 'all' ? 1 : rules('all', n).reduce((t, s) => t + agree(rules(k, n), s).v, 0) / 2 ** n);
const KNOTS = Array.from({ length: 15 }, (_, i) => (i + 0.5) / 15), wave = (/** @type {number} */ x) => Math.sin(2 * Math.PI * x), NOISE = 0.3;
/** Polynomials of degree 0 to 9 that are orthonormal on the 15 places. */
const LEGS = (() => { /** @type {{ a: number, b: number }[]} */ const rec = []; let p = KNOTS.map(() => 0), q = KNOTS.map(() => 1 / Math.sqrt(15)), b = 0; for (let k = 0; k < 9; k++) { const a = q.reduce((t, y, i) => t + KNOTS[i] * y * y, 0), r = q.map((y, i) => (KNOTS[i] - a) * y - b * p[i]), c = Math.hypot(...r); rec.push({ a, b: c }); p = q; q = r.map((y) => y / c); b = c; }
  return (/** @type {number} */ x) => { const out = [1 / Math.sqrt(15)]; let o = 0, c = 0; for (const { a, b: n } of rec) { const y = out[out.length - 1]; out.push(((x - a) * y - c * o) / n); o = y; c = n; } return out; }; })();
const AT = KNOTS.map(LEGS);
/** The coefficients of the best polynomial for values at the 15 places. @param {number[]} ys */
const coefs = (ys) => Array.from({ length: 10 }, (_, k) => ys.reduce((t, y, i) => t + y * AT[i][k], 0));
const TRUE = coefs(KNOTS.map(wave));
/** The square of the bias and the variance, averaged over the 15 places, for polynomials of degree d. @param {number} d */
export const parts = (d) => ({ bias: KNOTS.reduce((t, x, i) => t + (wave(x) - TRUE.slice(0, d + 1).reduce((s, c, k) => s + c * AT[i][k], 0)) ** 2, 0) / 15, variance: ((d + 1) * NOISE * NOISE) / 15 });
/** The weight w that makes (w − z)² + λw² or (w − z)² + λ|w| smallest. @param {string} k @param {number} l @param {number} z */
export const shrink = (k, l, z) => (k === 'square' ? z / (1 + l) : Math.sign(z) * Math.max(0, Math.abs(z) - l / 2)) + 0;

const D3 = { w: 250, h: 240 };
/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void, last?: number }>} */
export const FIGURES = {
  // The risk on a sample and the true risk of a threshold.
  gap: {
    height: 300,
    desc: 'The share of errors of the rule that says 1 from a on, as a function of a: the true risk (blue) is smallest at a = 0.5, and the risk on a small sample (yellow) jumps up and down around it. The points of the sample stand below the curves, green for the label 1 and pink for 0.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.12, 1.05]), ys: /** @type {Pt} */ ([-0.16, 1.02]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let m = 10, seed = 1, a = 0.2; const change = () => { goals.update(); draw(); }, b = fig.choice('ga-m', () => m, (/** @type {string} */ v) => { m = +v; change(); }), s = () => sample(seed, m), H = () => share(s(), a); fig.press('ga-go', () => { seed = (seed % 40) + 1; change(); });
      function draw() {
        b(); fig.clear(); C.frame([0, 0.5, 1], [0, 0.2, 0.4, 0.6, 0.8, 1]); under(C, [0, 0.5, 1], -0.16); const S = s(), xs = S.map((p) => p[0]).sort((u, v) => u - v), z = /** @type {Pt[]} */ ([]); let last = 0; for (const x of [...xs, 1]) { const v = share(S, x); z.push([last, v], [x, v]); last = x; if (x === xs[xs.length - 1]) { const e = share(S, 1.01); z.push([x, e], [1, e]); break; } }
        C.line(span(0, 1, 40).map((x) => /** @type {Pt} */ ([x, risk(x)])), pen('blue', 3)); C.line(z, pen('yellow', 2.5)); for (const [x, y] of S) C.dot([x, y ? -0.05 : -0.11], m > 10 ? 2.5 : 4.5, paint(y ? 'green' : 'pink')); C.line([[a, 0], [a, risk(a)]], pen('mute', 1.5, '4 4'));
        handle(C, D, 'a', 'the threshold a', [a, risk(a)], { sx: 0.01, x: [0, 1], color: 'var(--blue)', say: () => `threshold ${num(a)}` }, (p) => { a = p[0]; change(); });
        const l = lines(fig, 312); l(46, `a = ${num(a)}`, BOLD); l(70, 'the rule says 1 from a on', START); l(110, `true risk: ${num(risk(a), 3)}`, bold('blue')); l(134, `errors on the sample: ${num(H(), 3)}`, bold('yellow')); l(158, `the smallest possible: ${num(best(S).low, 3)}`, START); l(198, 'sample: green 1, pink 0', START); l(236, 'across: a', mute);
      }
      const setup = () => { m = 10; seed = 1; a = 0.2; }, low = () => near(H(), best(s()).low);
      const goals = fig.goals({
        state: () => [m, seed, a],
        targets: [
          { goal: 'Take $10$ examples and find a threshold with the fewest errors on the sample.', setup, check: () => (m !== 10 ? 'take $10$ examples.' : low() || `this rule has the share $${num(H(), 3)}$ of errors, and $${num(best(s()).low, 3)}$ is possible.`), hint: 'The yellow curve must be as low as possible.', why: 'This is what a computer does: it knows only the sample. Several thresholds can be equally good for the sample, and often $0.5$ is not one of them.' },
          { goal: 'With $10$ examples, find a sample and a threshold with the fewest errors on it, but with a true risk of $0.3$ or more.', setup, check: () => (m !== 10 ? 'take $10$ examples.' : !low() ? 'another threshold has fewer errors on this sample.' : risk(a) >= 0.3 - 1e-9 || `the true risk is $${num(risk(a), 3)}$.`), hint: 'Where is the yellow curve lowest? If all these places lie near $0.5$, take new examples.', why: 'By chance a small sample can favour a bad threshold. On the sample we cannot see this.' },
          { goal: 'Find a threshold with a true risk below $0.2$.', setup, impossible: true, check: () => `the true risk is $${num(risk(a), 3)}$.`, why: 'Even at $a=0.5$ one of five labels is wrong, because the labels are random. No rule can predict this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Many rules that guess.
  luck: {
    height: 300,
    desc: 'Many rules that only guess, tested on the same number of examples. The bars show how many rules have which share of errors. All have the true risk 0.5, but with many rules and few examples some look good by chance.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.13, 1.04], [0, 1.08]); let k = 1, m = 20, seed = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('lu-k', () => k, (/** @type {string} */ v) => { k = +v; change(); }), b = fig.choice('lu-m', () => m, (/** @type {string} */ v) => { m = +v; change(); }); fig.press('lu-go', () => { seed = (seed % 40) + 1; change(); });
      /** @type {Map<string, number[]>} */ const kept = new Map(), G = () => { const key = [seed, k, m].join(); let g = kept.get(key); if (!g) kept.set(key, (g = guesses(seed, k, m))); return g; }, lo = () => Math.min(...G()), hi = () => Math.max(...G());
      function draw() {
        a(); b(); fig.clear(); C.frame([0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]); under(C, [0, 0.25, 0.5, 0.75, 1], 0); const n = Array(21).fill(0); G().forEach((v) => { n[Math.round(v * 20 - 1e-6)]++; });
        n.forEach((c, i) => { if (c) C.plane.path(corners(i / 20 - 0.02, 0, 0.04, Math.max(c / k, 0.008)).map(C.at), { close: 1, stroke: 'none', fill: paint('blue') }); }); C.line([[0.5, 0], [0.5, 1.08]], pen('mute', 1.5, '4 4')); C.line([[lo(), 0], [lo(), 0.9]], pen('yellow', 3));
        const l = lines(fig, 312); l(46, `${k} ${k > 1 ? 'rules' : 'rule'}, ${m} examples`, BOLD); l(86, 'fewest errors of a rule:', START); l(108, num(lo(), 3), bold('yellow')); l(144, 'most errors of a rule:', START); l(166, num(hi(), 3), BOLD); l(202, 'true risk of each rule: 0.5', bold('blue')); l(236, 'across: share of errors', mute);
      }
      const setup = () => { k = 1; m = 20; seed = 1; };
      const goals = fig.goals({
        state: () => [k, m, seed],
        targets: [
          { goal: 'Find a rule with at most $0.2$ of errors on the examples.', setup, check: () => lo() <= 0.2 + 1e-9 || `the best rule has $${num(lo(), 3)}$.`, hint: 'Who tries more often is lucky more often.', why: 'Among $1000$ rules some are lucky on all but a few of the $20$ examples. If we choose the best rule, we choose the luck.' },
          { goal: 'Take $1000$ rules and make all shares lie between $0.4$ and $0.6$.', setup, check: () => (k !== 1000 ? 'take $1000$ rules.' : (lo() >= 0.4 - 1e-9 && hi() <= 0.6 + 1e-9) || `they lie between $${num(lo(), 3)}$ and $${num(hi(), 3)}$.`), hint: 'More examples leave less room for luck.', why: 'With $500$ examples no rule is far from its true risk. Below we compute how many examples are enough.' },
          { goal: 'Find a setting in which the best rule has a true risk below $0.5$.', setup, impossible: true, check: () => `it has $${num(lo(), 3)}$ on the examples, and the true risk $0.5$.`, why: 'Each rule guesses. On new examples the best one is wrong half of the time, as all others.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four points and a class of rules.
  split: {
    height: 300,
    desc: 'Four points A, B, C and D with labels. A half-plane or a rectangle must contain exactly the points with the label 1. Half-planes never make all 16 labelings of four points. Rectangles do it if each point lies farthest out in one of the four directions.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3, 3]), ys: /** @type {Pt} */ ([-3, 3]), w: 240, h: 240 }, C = chart(fig, 150, 137, 240, 240, D.xs, D.ys); let k = 'half', on = [false, false, false, false], d = /** @type {Pt} */ ([0, -0.5]); const change = () => { goals.update(); draw(); }, P = () => /** @type {Pt[]} */ ([[-2, -1.5], [2, -1.5], [0, 2], d]), rule = () => (k === 'half' ? halfPlane : boxOf);
      const a = fig.choice('sp-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); fig.press('sp-l', (/** @type {string} */ v) => { on = on.map((x, i) => (i === +v ? !x : x)); change(); }); const count = () => labelings(P(), rule()), ok = () => Boolean(rule()(P(), on));
      function draw() {
        a(); fig.clear(); C.frame([], []); const ps = P(), r = rule()(ps, on); /** @type {Pt[][]} */ const cut = [];
        if (r && k === 'rect' && r[0] < 9) { const z = corners(r[0] - 0.12, r[1] - 0.12, r[2] - r[0] + 0.24, r[3] - r[1] + 0.24); C.plane.path(z.map(C.at), { close: 1, fill: wash('green', 20), ...pen('green', 2) }); cut.push([...z, z[0]].map(C.at)); }
        if (r && k === 'half') { const f = (/** @type {Pt} */ z) => r.n[0] * z[0] + r.n[1] * z[1] - r.t, B = corners(-3, -3, 6, 6), /** @type {Pt[]} */ z = [], /** @type {Pt[]} */ edge = []; B.forEach((p, i) => { const q = B[(i + 1) % 4], u = f(p), v = f(q); if (u > 0) z.push(p); if (u > 0 !== v > 0) { const c = /** @type {Pt} */ ([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]); z.push(c); edge.push(c); } }); if (z.length) C.plane.path(z.map(C.at), { close: 1, stroke: 'none', fill: wash('green', 20) }); if (edge.length === 2) { C.line(edge, pen('green', 2)); cut.push(edge.map(C.at)); } }
        ps.forEach((p, i) => { if (i < 3) C.dot(p, 7, paint(on[i] ? 'green' : 'pink')); }); handle(C, D, 'd', 'the point D', d, { sx: 0.25, sy: 0.25, x: [-2.75, 2.75], y: [-2.75, 2.75], color: `var(--${on[3] ? 'green' : 'pink'})`, say: () => `point D at ${num(d[0])}, ${num(d[1])}` }, (z) => { if (ps.slice(0, 3).every((p) => Math.hypot(p[0] - z[0], p[1] - z[1]) > 0.6)) { d = z; change(); } });
        nameDots(C.plane, 120, 120, ps.map((p, i) => [C.at(p), i < 3 ? 8 : 10]), ps.map((p, i) => [C.at(p), 'ABCD'[i], THICK]), cut);
        const l = lines(fig, 312), names = on.flatMap((x, i) => (x ? ['ABCD'[i]] : [])); l(46, k === 'half' ? 'class: half-planes' : 'class: rectangles', BOLD); l(86, `label 1: ${names.join(', ') || 'no point'}`, bold('green')); l(110, `label 0: ${on.flatMap((x, i) => (x ? [] : ['ABCD'[i]])).join(', ') || 'no point'}`, bold('pink')); l(150, r ? 'a rule of the class does it' : 'no rule of the class does it', r ? START : bold('pink')); l(190, `possible: ${count()} of 16 labelings`, BOLD); l(236, k === 'half' ? 'the rule says 1 in the half-plane' : 'the rule says 1 in the rectangle', mute);
      }
      const setup = () => { k = 'half'; on = [false, false, false, false]; d = [0, -0.5]; };
      const goals = fig.goals({
        state: () => [k, ...on, ...d],
        targets: [
          { goal: 'Take half-planes, and find labels that no half-plane can make.', setup, check: () => (k !== 'half' ? 'take half-planes.' : !ok() || 'a half-plane makes these labels.'), hint: 'A half-plane that contains $A$, $B$ and $C$ also contains the triangle between them.', why: 'If $D$ lies in the triangle, its label cannot differ from the three others. Now try rectangles with the same labels.' },
          { goal: 'Take rectangles, and move $D$ so that all $16$ labelings are possible.', setup, check: () => (k !== 'rect' ? 'take rectangles.' : count() === 16 || `only $${count()}$ labelings are possible.`), hint: 'A rectangle around $A$, $B$ and $C$ must be able to leave out $D$.', why: '$A$ lies on the left, $B$ on the right, $C$ at the top and $D$ at the bottom. So a rectangle can leave out each of them.' },
          { goal: 'Take half-planes, and move $D$ so that all $16$ labelings are possible.', setup, impossible: true, check: () => (k !== 'half' ? 'take half-planes.' : `only $${count()}$ labelings are possible here.`), why: 'Either one of the four points lies in the triangle of the others, or two of the lines between them cross. In both cases some labels fail. We prove it below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many labelings a class makes.
  grow: {
    height: 300,
    desc: 'The number of labelings of m points on a scale of powers of 2. All labelings give the straight blue line. The yellow curve, the labelings that the class can make, follows this line up to a certain m and then bends away for ever.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-2.6, 20.8], [0, 21]); let k = 'interval'; const change = () => { goals.update(); draw(); }, a = fig.choice('gr-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'gr-m', 1, (v) => `m = ${v}`, change), G = () => /** @type {any} */ (GROWTH)[k], N = () => G().of(s.get());
      function draw() {
        a(); s.show(); const m = s.get(); fig.clear(); C.frame([5, 10, 15, 20], [0, 5, 10, 15, 20]); under(C, [5, 10, 15, 20], 0); const ms = Array.from({ length: 20 }, (_, i) => i + 1); C.line(ms.map((x) => /** @type {Pt} */ ([x, x])), pen('blue', 3)); C.line(ms.map((x) => /** @type {Pt} */ ([x, Math.log2(G().of(x))])), pen('yellow', 3)); C.line([[m, 0], [m, m]], pen('mute', 1.5, '4 4')); C.dot([m, m], 6, paint('blue')); C.dot([m, Math.log2(N())], 6, paint('yellow'));
        const l = lines(fig, 312), p = (100 * N()) / 2 ** m; l(46, G().name, BOLD); l(70, `${m} ${m > 1 ? 'points' : 'point'}`, START); l(110, `all labelings: ${2 ** m}`, bold('blue')); l(134, `possible: ${N()}`, bold('yellow')); l(158, `this is ${p >= 1 ? num(p, 1) : p >= 0.01 ? num(p, 3) : 'less than 0.01'} %`, START); l(212, 'across: m', mute); l(236, 'up: the power of 2', mute);
      }
      const setup = () => { k = 'interval'; s.set(1); };
      const goals = fig.goals({
        state: () => [k, s.get()],
        targets: [
          { goal: 'Take intervals, and find the smallest $m$ for which some labels are not possible.', setup, check: () => (k !== 'interval' ? 'take intervals.' : N() === 2 ** s.get() ? 'here all labels are possible.' : s.get() === 3 || 'this happens already for a smaller $m$.'), hint: 'Which labels of three points on a line does no interval make?', why: 'For three points an interval cannot contain the first and the third without the second. The other $7$ labelings are possible.' },
          { goal: 'Take half-planes, and bring the possible part below $1\\,\\%$.', setup, check: () => (k !== 'half' ? 'take half-planes.' : N() / 2 ** s.get() < 0.01 || `it is $${num((100 * N()) / 2 ** s.get(), 2)}\\,\\%$.`), hint: 'Move the slider to the right.', why: 'For $15$ points half-planes make $212$ of $32768$ labelings. The one number grows like $m^2$, the other like $2^m$.' },
          { goal: 'Find a class here and an $m\\ge4$ for which all labels are possible.', setup, impossible: true, check: () => (s.get() < 4 ? 'take $m\\ge4$.' : `only $${N()}$ of $${2 ** s.get()}$ labelings are possible.`), why: 'The curves of the three classes leave the line after $m=1$, $2$ and $3$. After that they never come back.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A band around the true risk.
  band: {
    height: 300,
    desc: 'The true risk of the rules with a threshold a (blue), a band of the width ε on both sides, and the risk on a sample (yellow). If the yellow curve stays in the band, the lowest point of the yellow curve has a true risk at most 2ε above the best one.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.12, 1.07]), ys: /** @type {Pt} */ ([-0.04, 1.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let m = 10, seed = 2, e = 0.1; const change = () => { goals.update(); draw(); }, a = fig.choice('ba-m', () => m, (/** @type {string} */ v) => { m = +v; change(); }); fig.press('ba-go', () => { seed = (seed % 40) + 1; change(); }); let key = '', B = best(sample(2, 10)); const now = () => { const s = `${seed} ${m}`; if (s !== key) { key = s; B = best(sample(seed, m)); } return B; }, inside = () => now().off <= e + 1e-9;
      function draw() {
        a(); fig.clear(); C.frame([0, 0.5, 1], [0, 0.2, 0.4, 0.6, 0.8, 1]); under(C, [0, 0.5, 1], -0.04); const S = sample(seed, m), b = now(), xs = span(0, 1, 100); C.plane.path([...xs.map((x) => /** @type {Pt} */ ([x, risk(x) + e])), ...xs.map((x) => /** @type {Pt} */ ([x, Math.max(0, risk(x) - e)])).reverse()].map(C.at), { close: 1, stroke: 'none', fill: wash('blue', 25) }); C.line(xs.map((x) => /** @type {Pt} */ ([x, risk(x)])), pen('blue', 3)); C.line(CUTS.flatMap((x, i) => { const v = share(S, x); return i ? [[CUTS[i - 1], v], [x, v]] : [[x, v]]; }), pen('yellow', 2.5)); C.line([[b.at, b.low], [b.at, risk(b.at)]], pen('green', 2.5)); C.dot([b.at, b.low], 5, paint('yellow')); C.dot([b.at, risk(b.at)], 5, paint('green'));
        handle(C, D, 'e', 'the width of the band', [1, 0.5 + e], { sy: 0.01, y: [0.52, 1], color: 'var(--blue)', say: () => `width ${num(e)}` }, (z) => { e = +(z[1] - 0.5).toFixed(2); change(); });
        const l = lines(fig, 312); l(46, `ε = ${num(e)}, ${m} examples`, bold('blue')); l(82, inside() ? 'the yellow curve is in the band' : 'yellow leaves the band', inside() ? BOLD : bold('pink')); l(106, `largest distance: ${num(b.off, 3)}`, START); l(146, 'the rule chosen by the sample:', START); l(168, `on the sample: ${num(b.low, 3)}`, bold('yellow')); l(190, `true risk: ${num(risk(b.at), 3)}`, bold('green')); l(212, `best true risk + 2ε: ${num(0.2 + 2 * e)}`, START); l(236, 'across: the threshold a', mute);
      }
      const setup = () => { m = 10; seed = 2; e = 0.1; };
      const goals = fig.goals({
        state: () => [m, seed, e],
        targets: [
          { goal: 'Take $10$ examples. Make the band just wide enough: yellow stays in it, and $\\varepsilon$ is at most $0.02$ more than necessary.', setup, check: () => (m !== 10 ? 'take $10$ examples.' : !inside() ? 'the yellow curve leaves the band.' : e <= now().off + 0.02 || 'the band is wider than necessary.'), hint: 'Drag the blue point at the right end.', why: 'The band must be wide enough for all thresholds at once. This is more than for a single threshold.' },
          { goal: 'Find a sample that stays in a band with $\\varepsilon\\le0.05$.', setup, check: () => (e > 0.05 + 1e-9 ? 'make the band narrower.' : inside() || `the largest distance is $${num(now().off, 3)}$.`), hint: 'Take more examples.', why: 'With $1000$ examples this is no luck. It happens for almost each sample.' },
          { goal: 'Yellow stays in the band, but the chosen rule has a true risk of more than $0.2+2\\varepsilon$.', setup, impossible: true, check: () => (!inside() ? 'the yellow curve leaves the band.' : `the true risk is $${num(risk(now().at), 3)}$, and $0.2+2\\varepsilon=${num(0.2 + 2 * e)}$.`), why: 'The chosen rule loses at most $\\varepsilon$ from the sample to the truth, and the best rule also at most $\\varepsilon$. So together at most $2\\varepsilon$. We write this down below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Rules that follow random signs.
  noise: {
    height: 300,
    desc: 'Eight points on a line with signs, shown as bars up and down, and the rule of the class that agrees best with them (yellow). A class with all rules always agrees completely. Two constant rules agree only a little.',
    draw(fig) {
      const N = 8, C = chart(fig, 150, 137, 250, 240, [-0.9, 8.1], [-1.6, 1.6]), START_SIGNS = [1, 1, -1, 1, -1, -1, 1, -1]; let k = 'step', s = START_SIGNS, seed = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('no-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); fig.press('no-go', () => { seed++; const r = dice(seed); s = s.map(() => (r() < 0.5 ? 1 : -1)); change(); });
      /** @type {Record<string, number>} */ const mean = {}; const F = /** @type {Record<string, number[][]>} */ ({ const: rules('const', N), step: rules('step', N), all: rules('all', N) }), A = () => agree(F[k], s), M = () => (mean[k] ??= complexity(k, N));
      function draw() {
        a(); fig.clear(); C.frame([], [-1, 0, 1]); const { v, f } = A(); s.forEach((x, i) => { const box = corners(i + 0.05, -1.55, 0.9, 3.1); C.plane.path(corners(i + 0.25, Math.min(0, x), 0.5, 1).map(C.at), { close: 1, stroke: 'none', fill: wash('blue', 60) }); C.text([i + 0.5, x > 0 ? -0.3 : 0.18], x > 0 ? '+' : '−', { fill: 'var(--ink)', 'font-size': 16 }, 0, 0); C.plane.tap(`s${i}`, `the sign of point ${i + 1}`, x > 0, box.map(C.at), () => { s = s.map((y, j) => (i === j ? -y : y)); change(); }); });
        for (let i = 0; i < N; ) { let j = i; while (j < N && f[j] === f[i]) j++; C.line([[i + 0.05, f[i]], [j - 0.05, f[i]]], pen('yellow', 4)); i = j; }
        const right = f.filter((x, i) => x === s[i]).length, l = lines(fig, 312); l(46, k === 'const' ? 'class: 1 and −1' : k === 'step' ? 'class: one change of sign' : 'class: all rules', BOLD); l(86, 'the best rule (yellow):', START); l(108, `right at ${right}, wrong at ${N - right}`, bold('yellow')); l(132, `agreement: ${right - (N - right)}/8 = ${num(v, 3)}`, bold('yellow')); l(172, 'average over all 256 signs:', START); l(194, num(M(), 3), bold('blue')); l(236, 'tap a point to change its sign', mute);
      }
      const setup = () => { k = 'step'; s = START_SIGNS; };
      const goals = fig.goals({
        state: () => [k, ...s],
        targets: [
          { goal: 'Take the rules with one change of sign. Find signs of both kinds for which the agreement is $1$.', setup, check: () => (k !== 'step' ? 'take the rules with one change of sign.' : new Set(s).size < 2 ? 'both signs must occur.' : A().v > 1 - 1e-9 || `the agreement is $${num(A().v, 3)}$.`), hint: 'The signs may change only once from left to right.', why: 'For such signs the class has a rule that is right everywhere. Only $14$ of the $254$ choices with both signs are of this kind.' },
          { goal: 'Now find signs for which these rules have the agreement $\\frac14$.', setup, check: () => (k !== 'step' ? 'take the rules with one change of sign.' : A().v < 0.25 + 1e-9 || `the agreement is $${num(A().v, 3)}$.`), hint: 'Which signs are the hardest for a rule that changes only once?', why: 'If the signs change all the time, a rule with one change can be right at only five of the eight points.' },
          { goal: 'Find signs for which these rules have the agreement $0$.', setup, impossible: true, check: () => (k !== 'step' ? 'take the rules with one change of sign.' : `the agreement is $${num(A().v, 3)}$.`), why: 'The two constant rules have the agreement $0$ only if there are four signs of each kind. Then we change the value at the first point. The agreement becomes $\\frac14$ or $-\\frac14$, and the opposite rule has the other value.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Polynomials of different degrees.
  wiggle: {
    height: 300,
    desc: 'A curve (blue), measured at 15 places with random errors. Six samples give six polynomials of the chosen degree (grey), and yellow is their mean over all samples. For a small degree the yellow curve is far from the blue one. For a large degree the grey curves differ very much.',
    draw(fig) {
      const C = chart(fig, 150, 137, 250, 240, [-0.13, 1.03], [-2, 2]); let seed = 1; const change = () => { goals.update(); draw(); }, s = slider(fig, 'wi-d', 1, (v) => `degree ${v}`, change); fig.press('wi-go', () => { seed = (seed % 40) + 1; change(); }); const P = () => parts(s.get()), sum = (/** @type {number} */ d) => parts(d).bias + parts(d).variance, xs = span(1 / 30, 29 / 30, 120), L = xs.map(LEGS), curve = (/** @type {number[]} */ c, /** @type {number} */ d) => xs.map((x, i) => /** @type {Pt} */ ([x, Math.max(-2, Math.min(2, L[i].slice(0, d + 1).reduce((t, y, k) => t + y * c[k], 0)))]));
      function draw() {
        s.show(); const d = s.get(), r = dice(seed + 500); fig.clear(); C.frame([0, 0.5, 1], [-2, -1, 0, 1, 2].slice(1, 4)); under(C, [0, 0.5, 1], -2); for (let j = 0; j < 6; j++) C.line(curve(coefs(KNOTS.map((x) => wave(x) + NOISE * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()))), d), pen('mute', 1.2)); C.line(xs.map((x) => /** @type {Pt} */ ([x, wave(x)])), pen('blue', 3)); C.line(curve(TRUE, d), pen('yellow', 3, '7 4'));
        const p = P(), l = lines(fig, 312); l(46, `polynomials of degree ${d}`, BOLD); l(86, `bias²: ${p.bias < 1e-4 ? 'below 0.0001' : num(p.bias, 4)}`, bold('yellow')); l(110, `variance: ${num(p.variance, 4)}`, BOLD); l(134, `sum: ${num(p.bias + p.variance, 4)}`, START); l(174, 'grey: six samples', START); l(198, 'yellow: mean over all samples', START); l(236, 'blue: the true curve', mute);
      }
      const setup = () => { s.set(1); };
      const goals = fig.goals({
        state: () => [s.get()],
        targets: [
          { goal: 'Find the degree with the smallest sum.', setup, check: () => s.get() === 3 || 'another degree has a smaller sum.', hint: 'Try each degree from $0$ to $5$.', why: 'Degree $3$ follows the curve well enough. More degrees change the bias very little, and each of them costs variance.' },
          { goal: 'Make the variance more than $100$ times as large as the square of the bias.', setup, check: () => P().variance > 100 * P().bias || 'the bias is still too large, compared with the variance.', hint: 'Choose a large degree.', why: 'Now the mean of all samples is almost exactly right. But the curve from a single sample is further off than for degree $3$, and we have only one sample.' },
          { goal: 'Find a degree with a smaller bias and a smaller variance than degree $3$.', setup, impossible: true, check: () => `this degree has ${P().bias < parts(3).bias ? 'no smaller variance' : 'no smaller bias'}.`, why: 'A larger degree makes the variance larger, by the same amount for each step. A smaller degree makes the bias larger.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A weight that is pulled towards 0.
  shrink: {
    height: 300,
    desc: 'The weight w that is best with a penalty, as a function of the weight z that is best without one. The penalty λw² divides z by 1 + λ. The penalty λ|w| pulls z towards 0 by λ/2 and gives exactly 0 if z is small.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3.9, 3.5]), ys: /** @type {Pt} */ ([-3.5, 3.5]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 'square', z = 2; const change = () => { goals.update(); draw(); }, a = fig.choice('sh-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), s = slider(fig, 'sh-l', 2, (v) => `λ = ${num(v / 2)}`, change), l0 = () => s.get() / 2, W = () => shrink(k, l0(), z);
      function draw() {
        a(); s.show(); fig.clear(); C.frame([-2, -1, 0, 1, 2], [-2, -1, 0, 1, 2]); under(C, [-2, -1, 0, 1, 2], -3.5); C.line([[-3, -3], [3, 3]], pen('blue', 1.5, '5 4')); C.line(span(-3, 3, 240).map((x) => /** @type {Pt} */ ([x, shrink(k, l0(), x)])), pen('yellow', 3)); C.line([[z, z], [z, W()]], pen('mute', 1.5, '4 4'));
        handle(C, D, 'z', 'the weight z without penalty', [z, W()], { sx: 0.25, x: [-3, 3], say: () => `z = ${num(z)}` }, (p) => { z = p[0]; change(); });
        const l = lines(fig, 312); l(46, k === 'square' ? 'penalty λw^{2}' : 'penalty λ|w|', BOLD); l(86, `without penalty: z = ${num(z)}`, bold('blue')); l(110, `with penalty: w = ${num(W(), 3)}`, bold('yellow')); l(150, `(w − z)^{2}: ${num((W() - z) ** 2, 3)}`, START); l(174, `penalty: ${num(l0() * (k === 'square' ? W() ** 2 : Math.abs(W())), 3)}`, START); l(236, 'across: z, up: w', mute);
      }
      const setup = () => { k = 'square'; z = 2; s.set(2); };
      const goals = fig.goals({
        state: () => [k, z, s.get()],
        targets: [
          { goal: 'Take the penalty $\\lambda w^2$ and pull $z=2$ to $w=0.5$.', setup, check: () => (k !== 'square' ? 'take the penalty $\\lambda w^2$.' : z !== 2 ? 'set $z=2$.' : near(W(), 0.5) || `now $w=${num(W(), 3)}$.`), hint: 'The weight is divided by $1+\\lambda$.', why: 'With $\\lambda=3$ we get $w=\\frac2{1+3}$.' },
          { goal: 'Get $w=0$ for some $z\\ne0$.', setup, check: () => (z === 0 ? 'take $z\\ne0$.' : W() === 0 || `now $w=${num(W(), 3)}$.`), hint: 'Try the other penalty.', why: 'With $\\lambda|w|$ each $z$ with $|z|\\le\\frac\\lambda2$ becomes exactly $0$. Such a weight disappears from the rule.' },
          { goal: 'Do this with the penalty $\\lambda w^2$.', setup, impossible: true, check: () => (k !== 'square' ? 'take the penalty $\\lambda w^2$.' : z === 0 ? 'take $z\\ne0$.' : `now $w=${num(W(), 3)}$.`), why: 'We have $w=\\frac z{1+\\lambda}$. This is small for large $\\lambda$, but never $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
