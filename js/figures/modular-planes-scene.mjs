// ABOUTME: The figures of the modular forms page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/modular-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. The
// values of E4, E6, Δ and j come from modular.mjs, which sums the q-series at
// the point given and uses no transformation law.

import { abs, add, box, circle, div, fmt, mul, num, pol, sub } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';
import { E4, E6, S, T, T_INV, act, delta, j, nome, power, reduction, times, wordsUpTo } from './modular.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number, number, number]} Mat */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 }, THICK = { 'font-weight': 700 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
const near = (/** @type {Pt} */ a, /** @type {Pt} */ b, e = 1e-6) => abs(sub(a, b)) < e;

/** The part |x| ≤ a, 0 ≤ y ≤ h of the upper half-plane on a plane of its own. @param {any} fig @param {number} cx @param {number} cy @param {number} u @param {number} a @param {number} h */
function half(fig, cx, cy, u, a, h) {
  const P = fig.plane(cx, cy, u, a, h / 2, true), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([x, y - h / 2]);
  return {
    P, at, back: (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([Math.round(100 * x) / 100, Math.round(100 * (y + h / 2)) / 100]),
    inside: ([x, y]) => Math.abs(x) <= a && y >= 0 && y <= h,
    frame(/** @type {number[]} */ ticks) {
      P.path([[-a, -h / 2], [a, -h / 2], [a, h / 2], [-a, h / 2]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); P.path([[-a, -h / 2], [a, -h / 2]], { stroke: 'var(--mute)', 'stroke-width': 2 });
      for (const x of ticks) P.text([x, -h / 2], num(x), TICK, 0, 17);
    },
    /** A line through points of the half-plane, cut at the frame. */
    line(/** @type {Pt[]} */ zs, /** @type {any} */ style) {
      /** @type {Pt[]} */ let run = [];
      for (const z of [...zs, null]) { if (z && Math.abs(z[0]) <= a + 1e-9 && z[1] >= 0 && z[1] <= h + 1e-9) run.push(at(z)); else { if (run.length > 1) P.path(run, style); run = []; } }
    },
  };
}
const arc = (/** @type {number} */ from, /** @type {number} */ to, n = 40) => Array.from({ length: n + 1 }, (_, i) => pol(1, ((from + ((to - from) * i) / n) * Math.PI) / 180));
const climb = (/** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ y1, n = 60) => /** @type {Pt[]} */ (Array.from({ length: n + 1 }, (_, i) => [x, y0 * (y1 / y0) ** (i / n)]));
const R3 = Math.sqrt(3) / 2;
/** The edge of the standard domain up to the height h. @param {number} h */
const rim = (h) => [climb(-0.5, R3, h), arc(120, 60), climb(0.5, R3, h)];
/** The domain F, washed. @param {ReturnType<typeof half>} H @param {number} h */
const domain = (H, h) => H.P.path([[-0.5, h], ...arc(120, 60), [0.5, h]].map((z) => H.at(/** @type {Pt} */ (z))), { close: 1, stroke: 'var(--violet)', 'stroke-width': 1.5, fill: wash('violet', 22) });

// ── Bases of the lattice of whole a + bi ─────────────────────────────────
export const area = (/** @type {Pt} */ a, /** @type {Pt} */ b) => a[0] * b[1] - a[1] * b[0];

// ── Weight 12 ────────────────────────────────────────────────────────────
/** Coefficients of q⁰ … q³. */
export const CUBE = [1, 720, 179280, 16954560], SQUARE = [1, -1008, 220752, 16519104];

/** The first n numbers τ(1), τ(2), …: the coefficients of q Π (1 − qᵏ)²⁴. @param {number} n */
export function tau(n) {
  let p = Array(n).fill(0n); p[0] = 1n;
  for (let k = 1; k < n; k++) for (let r = 0; r < 24; r++) for (let i = n - 1; i >= k; i--) p[i] -= p[i - k];
  return p;
}
const TAU = tau(64), t = (/** @type {number} */ n) => TAU[n - 1];
const long = (/** @type {bigint} */ x) => String(x).replace('-', '−').replace(/\B(?=(\d{3})+$)/g, '\u202f');
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };

// ── Functions for the weight ─────────────────────────────────────────────
/** @type {Record<string, { name: string, f: (z: Pt) => Pt }>} */
export const FORMS = {
  e4: { name: 'E_4', f: (z) => /** @type {Pt} */ (E4(z)) }, e6: { name: 'E_6', f: (z) => /** @type {Pt} */ (E6(z)) },
  delta: { name: 'Δ', f: (z) => /** @type {Pt} */ (delta(z)) }, sum: { name: 'E_4 + E_6', f: (z) => add(/** @type {Pt} */ (E4(z)), /** @type {Pt} */ (E6(z))) },
};
/** f(−1/z)/f(z), or null where f(z) = 0. @param {string} k @param {Pt} z @returns {Pt | null} */
export function ratio(k, z) { const v = FORMS[k].f(z); return abs(v) < 1e-9 ? null : div(FORMS[k].f(/** @type {Pt} */ (act(S, z))), v); }

/** ω times the unit u, n times over: the points that a lattice sends to each other when it is turned. @param {Pt} w @param {number} n */
export const orbit = (w, n) => Array.from({ length: n }, (_, i) => mul(w, pol(1, (2 * Math.PI * i) / n)));
/** The directions of ω⁻ᵏ for the points of an orbit. @param {Pt} w @param {number} n @param {number} k */
export const turned = (w, n, k) => orbit(w, n).map((z) => { const p = /** @type {Pt} */ (power([z[0], -z[1]], k)), a = abs(p); return /** @type {Pt} */ ([p[0] / a, p[1] / a]); });

// ── |f(iy)|² yᵏ⁻² ────────────────────────────────────────────────────────
/** @param {string} f @param {number} y */
export const height = (f, y) => (f === 'delta' ? abs(/** @type {Pt} */ (delta([0, y]))) ** 2 * y ** 10 : abs(/** @type {Pt} */ (E4([0, y]))) ** 2 * y ** 2);
/** Its integral from 1 to Y (Simpson). @param {string} f @param {number} Y */
export function below(f, Y) { const n = 200, h = (Y - 1) / n; let s = 0; for (let i = 0; i <= n; i++) s += height(f, 1 + i * h) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); return (s * h) / 3; }

const small = (/** @type {Pt} */ q) => { const f = (/** @type {number} */ x) => (Math.abs(x) < 5e-8 ? '0' : num(x, Math.abs(x) < 0.01 ? 6 : 4)); return !+q[1].toFixed(7) ? f(q[0]) : !+q[0].toFixed(7) ? f(q[1]) + 'i' : f(q[0]) + (q[1] < 0 ? ' − ' : ' + ') + f(Math.abs(q[1])) + 'i'; };
const large = (/** @type {Pt} */ v) => fmt(v, Math.abs(v[0]) > 100 ? 0 : 1);

export const FIGURES = {
  // Bases of one lattice and their ratio.
  bases: {
    height: 320,
    desc: 'Left, the lattice of all a + bi with whole a and b, and two movable numbers of it. Right, the upper half-plane with the ratio of the two numbers.',
    draw(fig) {
      const P = fig.plane(145, 135, 46, 2.7, 2.7, true), H = half(fig, 435, 135, 40, 3, 3); let a = /** @type {Pt} */ ([1, 0]), b = /** @type {Pt} */ ([0, 1]);
      const change = () => { goals.update(); draw(); }, D = () => area(a, b), tauOf = () => div(b, a);
      function draw() {
        fig.clear(); P.path([[-2.7, -2.7], [2.7, -2.7], [2.7, 2.7], [-2.7, 2.7]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); H.frame([-2, -1, 0, 1, 2]);
        const c = add(a, b), quad = Math.max(Math.abs(c[0]), Math.abs(c[1])) <= 2.7 ? [[0, 0], a, c, b] : [[0, 0], a, sub(a, b), sub([0, 0], b)];
        P.path(quad, { close: 1, stroke: 'var(--violet)', 'stroke-width': 1.5, fill: D() ? wash('violet', 25) : 'none' });
        for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) P.dot([x, y], 3, 'var(--mute)');
        arrow(P, [0, 0], b, 'var(--blue)'); arrow(P, [0, 0], a, 'var(--yellow)');
        const o = { ok: (/** @type {Pt} */ z) => box(2)(z) && (z[0] !== 0 || z[1] !== 0), step: 1 };
        P.drag('b', 'the number ω₂', b, { ...o, color: 'var(--blue)' }, (/** @type {Pt} */ z) => { b = z; change(); }); P.drag('a', 'the number ω₁', a, { ...o, r: 7 }, (/** @type {Pt} */ z) => { a = z; change(); });
        H.line([[-3, 1], [3, 1]], { stroke: 'var(--line)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }); H.P.text(H.at([-3, 1]), 'height 1', TICK, 32, -5);
        if (D() > 0) H.P.dot(H.at(tauOf()), 8, 'var(--green)');
        fig.write(145, 282, 'ω_1 = ' + fmt(a), { ...THICK, fill: 'var(--yellow)' }); fig.write(145, 306, 'ω_2 = ' + fmt(b), { ...THICK, fill: 'var(--blue)' });
        fig.write(435, 282, D() > 0 ? 'τ = ω_2/ω_1 = ' + fmt(tauOf()) : D() ? 'ω_2/ω_1 lies below the axis' : 'ω_2/ω_1 is real', { ...THICK, fill: 'var(--green)' }); fig.write(435, 306, Math.abs(D()) === 1 ? 'a basis of the lattice' : D() ? `area ${Math.abs(D())}: not a basis` : 'not a basis');
      }
      const setup = () => { a = [1, 0]; b = [0, 1]; }, no = () => (Math.abs(D()) !== 1 ? 'these two numbers do not generate the whole lattice.' : D() < 0 && '$\\omega_2/\\omega_1$ lies below the real axis. Swap the two numbers.'), now = () => '$\\tau=' + fmt(tauOf()).replace('−', '-') + '$.';
      const goals = fig.goals({
        state: () => [a, b],
        targets: [
          { goal: 'Find a basis of the lattice with $\\tau=1+i$.', setup, check: () => no() || near(tauOf(), [1, 1]) || now(), hint: 'Leave $\\omega_1$ where it is.', why: '$1$ and $1+i$ generate the same lattice as $1$ and $i$. So $\\tau$ and $\\tau+1$ belong to the same lattice.' },
          { goal: 'Find a basis of the lattice for which $\\tau$ has the height $\\frac12$.', setup, check: () => no() || Math.abs(tauOf()[1] - 0.5) < 1e-9 || now(), hint: 'The height of $\\tau$ is the area divided by $|\\omega_1|^2$.', why: 'With $\\omega_1=1+i$ we have $|\\omega_1|^2=2$. For example, $\\omega_2=i$ gives $\\tau=\\frac{1+i}2$.' },
          { goal: 'Find a basis of the lattice for which $\\tau$ is higher than $1$.', setup, impossible: true, check: () => no() || now(), why: 'For a basis the area is $1$, so the height of $\\tau$ is $1/|\\omega_1|^2$. No number of the lattice, except $0$, is shorter than $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Words in S and T.
  words: {
    height: 260,
    desc: 'A point of the upper half-plane that the maps S and T move, and the set F between −1/2 and 1/2 above the unit circle.',
    draw(fig) {
      const H = half(fig, 145, 115, 45, 3.2, 2.4), FAR = /** @type {Mat} */ ([S, T_INV, S, T, T].reduce((m, k) => /** @type {Mat} */ (times(/** @type {Mat} */ (m), /** @type {Mat} */ (k))))), I = /** @type {Mat} */ ([1, 0, 0, 1]); let m = I, n = 0; /** @type {Pt | null} */ let last = null;
      const z = () => /** @type {Pt} */ (act(m, [0, 1])), change = () => { goals.update(); draw(); };
      fig.press('wo-m', (/** @type {string} */ v) => {
        if (v === 'back') { goal(); change(); return; }
        const k = /** @type {Mat} */ (times(v === 'S' ? S : v === 'T' ? T : T_INV, m)); if (Math.abs(act(k, [0, 1])[0]) > 3.1 || Math.max(...k.map(Math.abs)) > 99) return;
        last = z(); m = k; n++; change();
      });
      let goal = () => { m = I; n = 0; last = null; };
      function draw() {
        fig.clear(); const w = lines(fig, 320), [, , c, d] = m; H.frame([-3, -2, -1, 0, 1, 2, 3]); domain(H, 2.4); H.line(arc(180, 0, 80), { stroke: 'var(--line)', 'stroke-width': 1 });
        if (last) { H.P.ring(H.at(last), 6 / 45, { stroke: 'var(--mute)' }); arrow(H.P, H.at(last), sub(z(), last), 'var(--mute)', undefined, 1.5); }
        H.P.dot(H.at([0, 1]), 3, 'var(--ink)'); H.P.text(H.at([0, 1]), 'i', TICK, 10, -4); H.P.dot(H.at(z()), 8, 'var(--yellow)');
        w(52, 'z = ' + fmt(z(), 3), bold('yellow')); w(76, `height of z: ${c * c + d * d === 1 ? '1' : '1/' + (c * c + d * d)}`); w(116, 'z = γi with the matrix γ:'); w(140, `${num(m[0])}, ${num(m[1])} and ${num(c)}, ${num(d)}`, BOLD); w(180, 'moves so far: ' + n);
      }
      const at = (/** @type {Mat} */ k) => { goal = () => { m = k; n = 0; last = null; }; goal(); }, now = () => 'the height is $\\frac1{' + (m[2] ** 2 + m[3] ** 2) + '}$.';
      const goals = fig.goals({
        state: () => m,
        targets: [
          { goal: 'Start at $i$. Reach a point with the height $\\frac15$.', setup: () => at(I), check: () => m[2] ** 2 + m[3] ** 2 === 5 || now(), hint: 'First go to the side, and then use $S$.', why: 'For example, $i\\to i+2\\to-\\frac1{i+2}=\\frac{-2+i}5$. The matrix has the lower row $1,2$, and $1^2+2^2=5$.' },
          { goal: 'Bring the yellow point back to $i$.', setup: () => at(FAR), check: () => near(z(), [0, 1]) || 'the point is at $' + fmt(z(), 3).replace('−', '-') + '$.', hint: 'If the point is inside the unit circle, $S$ lifts it. If it is too far to the side, use $T$ or $T^{-1}$.', why: 'Use $T$ and $T^{-1}$ to come between $-\\frac12$ and $\\frac12$, then $S$, and repeat. The height grows with each $S$, until the point is not inside the circle any more.' },
          { goal: 'Start at $i$. Reach a point with the height $\\frac13$.', setup: () => at(I), impossible: true, check: () => now(), why: 'The height of $\\gamma i$ is $\\frac1{c^2+d^2}$, where $c,d$ is the lower row of $\\gamma$. But $3$ is not a sum of two squares.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A point and its partner in the standard domain.
  partner: {
    height: 260,
    desc: 'The tiles of the modular group in the upper half-plane, a movable point z, and the point of the set F in the same orbit.',
    draw(fig) {
      const H = half(fig, 145, 115, 62, 2.2, 2.2), START_Z = /** @type {Pt} */ ([1.2, 0.4]); let z = START_Z;
      const TILES = wordsUpTo(5).flatMap((m) => rim(12).map((side) => side.map((p) => /** @type {Pt} */ (act(m, p)))));
      const end = () => reduction(z), inF = () => Math.abs(z[0]) <= 0.5 + 1e-9 && abs(z) >= 1 - 1e-9, edge = () => Math.abs(z[0]) > 0.5 - 1e-9 || abs(z) < 1 + 1e-9, change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const w = lines(fig, 320), r = end(), e = /** @type {Pt} */ (r.end); H.frame([-2, -1, 0, 1, 2]);
        for (const side of TILES) H.line(side, { stroke: 'var(--line)', 'stroke-width': 1 }); domain(H, 2.2); H.P.text(H.at([-0.36, 2]), 'F', { ...TICK, 'font-weight': 700 }, 0, 6);
        if (H.inside(e)) H.P.dot(H.at(e), 8, 'var(--green)');
        H.P.drag('z', 'the point z', H.at(z), { ok: (/** @type {Pt} */ q) => { const p = H.back(q); return Math.abs(p[0]) <= 2 && p[1] >= 0.1 && p[1] <= 2.1; }, step: 0.1, r: 7, say: () => fmt(z) }, (/** @type {Pt} */ q) => { z = H.back(q); change(); });
        w(52, 'z = ' + fmt(z), bold('yellow')); w(84, 'partner in F:'); w(108, 'w = ' + fmt(e, 3), bold('green')); w(140, `moves from z to w: ${r.moves.length}`); w(172, H.inside(e) ? '' : 'w is above the picture');
      }
      const setup = () => { z = START_Z; }, now = () => 'the partner is $' + fmt(end().end, 3).replaceAll('−', '-') + '$.';
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a point below the height $0.9$ whose partner is exactly $i$.', setup, check: () => (z[1] >= 0.9 ? 'this point is too high.' : near(end().end, [0, 1]) || now()), hint: 'Which points does $S$ send to $\\pm1+i$?', why: 'For example, $\\frac{1+i}2=-\\frac1{-1+i}$. The orbit of $i$ has infinitely many points near the real axis.' },
          { goal: 'Find a point $z$ in $F$, the edge included, whose partner is another point.', setup, check: () => (!inF() ? '$z$ is not in $F$.' : !near(end().end, z) || 'the partner is $z$ itself.'), hint: 'What does $T$ do with the left side of $F$?', why: '$T$ sends the left side of $F$ to the right side, and $S$ turns the arc round $i$. Of two such edge points we choose the left one as the partner.' },
          { goal: 'Find a point $z$ in $F$, but not on its edge, whose partner is another point.', setup, impossible: true, check: () => (!inF() ? '$z$ is not in $F$.' : edge() ? '$z$ is on the edge of $F$.' : 'the partner is $z$ itself.'), why: 'If $|z|\\gt1$ and $|\\operatorname{Re}z|\\lt\\frac12$, then $|cz+d|\\gt1$ for whole $c\\ne0$ and $d$ without a common divisor. So every other point of the orbit is lower than $z$, or as high and moved by a whole number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // f(−1/z)/f(z) against z^k on the unit circle.
  weight: {
    height: 330,
    desc: 'Left, a point z of the unit circle and the point −1/z. Right, the quotient of the values of f at these points, and the power z to the k.',
    draw(fig) {
      const H = half(fig, 145, 125, 88, 1.5, 1.5), Q = fig.plane(435, 125, 78, 1.45, 1.45, true), ti = fig.control('wt-t', 75), to = fig.control('wt-t-v'), ki = fig.control('wt-k', 2), ko = fig.control('wt-k-v'); let f = 'e4';
      const change = () => { goals.update(); draw(); }, btn = fig.choice('wt-f', () => f, (v) => { f = v; change(); }), z = () => pol(1, (+ti.value * Math.PI) / 180), k = () => +ki.value;
      for (const el of [ti, ki]) el.addEventListener('input', change);
      const pow = () => pol(1, (k() * +ti.value * Math.PI) / 180), fits = () => { const r = ratio(f, z()); return !r || near(r, pow()); };
      function draw() {
        btn(); fig.clear(); to.textContent = ti.value + '°'; ko.textContent = 'k = ' + k(); const r = ratio(f, z()), p = pow(), O = /** @type {Pt} */ ([0, 0]);
        H.frame([-1, 0, 1]); H.line(arc(180, 0, 80), { stroke: 'var(--line)', 'stroke-width': 1.5 }); H.P.dot(H.at(/** @type {Pt} */ (act(S, z()))), 7, 'var(--blue)'); H.P.dot(H.at(z()), 7, 'var(--violet)');
        const low = +ti.value > 81 && +ti.value < 99; H.P.text(H.at(z()), 'z', { ...THICK, fill: 'var(--violet)' }, 0, -14); H.P.text(H.at(/** @type {Pt} */ (act(S, z()))), '−1/z', { ...THICK, fill: 'var(--blue)' }, 0, low ? 26 : -14);
        Q.path([[-1.45, -1.45], [1.45, -1.45], [1.45, 1.45], [-1.45, 1.45]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); Q.ring(O, 1, { stroke: 'var(--line)' }); Q.path([[-1.45, 0], [1.45, 0]], { stroke: 'var(--line)', 'stroke-width': 1 }); Q.path([[0, -1.45], [0, 1.45]], { stroke: 'var(--line)', 'stroke-width': 1 });
        const seen = r && Math.max(Math.abs(r[0]), Math.abs(r[1])) <= 1.3;
        if (r && seen) { arrow(Q, O, r, 'var(--green)', undefined, 7); } arrow(Q, O, p, 'var(--yellow)', undefined, 2.5);
        fig.write(435, 268, !r ? 'f(z) = 0 here' : 'green: f(−1/z)/f(z) = ' + fmt(r), { fill: 'var(--green)' }); fig.write(435, 292, `yellow: z^{${k()}} = ` + fmt(p), { fill: 'var(--yellow)' });
        fig.write(145, 268, 'f = ' + FORMS[f].name, THICK); fig.write(145, 292, 'z = ' + fmt(z(), 3), { fill: 'var(--violet)' }); fig.write(290, 320, !r ? 'nothing to compare' : near(r, p) ? 'the two arrows agree' : 'the two arrows differ', THICK);
      }
      const setup = (/** @type {string} */ g) => () => { f = g; ti.value = 75; ki.value = 2; }, not = (/** @type {string} */ g) => f !== g && 'this is another function.', want = (/** @type {number} */ w) => k() === w || (fits() ? 'it fits, but only for this angle.' : 'the two arrows differ.');
      const goals = fig.goals({
        state: () => [f, +ti.value, k()],
        targets: [
          { goal: 'Take $f=E_4$. Find a $k$ for which the arrows agree at every angle.', setup: setup('e4'), check: () => not('e4') || want(4), hint: 'Move $k$ until the arrows agree. Then move $z$ to test it.', why: '$E_4(-1/z)=z^4E_4(z)$ for all $z$ in the upper half-plane. The number $4$ is the weight of $E_4$.' },
          { goal: 'Take $f=\\Delta$. Find a $k$ for which the arrows agree at every angle.', setup: setup('delta'), check: () => not('delta') || want(12), hint: 'The weight can be larger than the weight of $E_4$ and $E_6$.', why: '$\\Delta(-1/z)=z^{12}\\Delta(z)$. We can make $\\Delta$ from $E_4^3$ and $E_6^2$, and both have the weight $12$.' },
          { goal: 'Take $f=E_4+E_6$. Find a $k$ for which the arrows agree at every angle.', setup: setup('sum'), impossible: true, check: () => not('sum') || (fits() ? 'it fits, but only for this angle.' : 'the two arrows differ.'), why: 'The two parts need different powers: $z^4E_4(z)+z^6E_6(z)$. We can add modular forms only if they have the same weight.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The terms ω⁻ᵏ of a lattice sum that a rotation of the lattice exchanges.
  orbit: {
    height: 310,
    desc: 'Left, a lattice with a movable point and the points that a rotation of the lattice makes of it. Right, the directions of their powers ω to the −k.',
    draw(fig) {
      const P = fig.plane(145, 135, 40, 3.2, 3.2, true), Q = fig.plane(435, 135, 88, 1.4, 1.4, true), ki = fig.control('or-k', 3), ko = fig.control('or-k-v'); let l = 'i', w = /** @type {Pt} */ ([2, 1]);
      const change = () => { goals.update(); draw(); }, setL = (/** @type {string} */ v) => { l = v; w = v === 'i' ? [2, 1] : [2, 0]; }, btn = fig.choice('or-l', () => l, (v) => { setL(v); change(); }), n = () => (l === 'i' ? 4 : 6), k = () => +ki.value, H3 = R3;
      ki.addEventListener('input', change);
      const put = (/** @type {Pt} */ [a, b]) => /** @type {Pt} */ (l === 'i' ? [a, b] : [a + b / 2, b * H3]), back = (/** @type {Pt} */ [x, y]) => { const b = l === 'i' ? Math.round(y) : Math.round(y / H3); return /** @type {Pt} */ ([Math.round(l === 'i' ? x : x - b / 2), b]); };
      const own = (/** @type {Pt} */ c) => { const r = abs(put(c)); return r > 0.5 && r < 2.9; }, total = () => turned(put(w), n(), k()).reduce((s, d) => add(s, d), /** @type {Pt} */ ([0, 0])), none = () => abs(total()) < 1e-6;
      function draw() {
        btn(); fig.clear(); ko.textContent = 'k = ' + k(); P.path([[-3.2, -3.2], [3.2, -3.2], [3.2, 3.2], [-3.2, 3.2]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        for (let a = -6; a <= 6; a++) for (let b = -3; b <= 3; b++) { const z = put([a, b]); if (Math.abs(z[0]) <= 3.05 && Math.abs(z[1]) <= 3.05) P.dot(z, a || b ? 3 : 5, a || b ? 'var(--mute)' : 'var(--ink)'); }
        const at = put(w); orbit(at, n()).slice(1).forEach((z) => P.dot(z, 7, 'var(--blue)'));
        const by = (/** @type {Pt} */ e) => { const c = add(w, e); return put(own(c) ? c : w); };
        P.drag('w', 'the lattice point ω', at, { ok: (/** @type {Pt} */ q) => own(back(q)) && near(put(back(q)), q), step: l === 'i' ? 1 : [0.5, H3], by, say: fmt }, (/** @type {Pt} */ q) => { w = back(q); change(); });
        Q.path([[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); Q.ring([0, 0], 1, { stroke: 'var(--line)' });
        const ds = turned(at, n(), k()); ds.slice(1).forEach((d) => arrow(Q, [0, 0], d, 'var(--blue)')); arrow(Q, [0, 0], ds[0], 'var(--yellow)', undefined, 2);
        const kinds = ds.filter((d, i) => ds.findIndex((e) => near(d, e)) === i).length;
        fig.write(145, 284, `${n()} points of the lattice`); fig.write(435, 284, kinds === 1 ? `all ${n()} arrows ω^{−${k()}} agree` : `${kinds} different arrows ω^{−${k()}}`); fig.write(290, 306, none() ? 'their sum is 0' : 'their sum is not 0', THICK);
      }
      const setup = (/** @type {string} */ v) => () => { setL(v); ki.value = 3; }, not = (/** @type {string} */ v) => l !== v && 'this is the other lattice.', now = () => (none() ? 'the sum is $0$.' : 'the sum is not $0$.');
      const goals = fig.goals({
        state: () => [l, w, k()],
        targets: [
          { goal: 'Take the square lattice. Find an even $k$ for which the arrows add up to $0$.', setup: setup('i'), check: () => not('i') || (k() % 2 ? '$k$ is odd.' : none() || now()), hint: 'The four points are $\\omega,i\\omega,-\\omega,-i\\omega$. What is $i^k$?', why: 'For $k=6$ we have $i^{-6}=-1$, so $\\omega$ and $i\\omega$ give opposite terms. This happens for every $\\omega$, so $E_6(i)=0$.' },
          { goal: 'Take the lattice of triangles. Find an even $k$ for which the arrows add up to $0$.', setup: setup('rho'), check: () => not('rho') || (k() % 2 ? '$k$ is odd.' : none() || now()), hint: 'A turn by $60^\\circ$ changes $\\omega^{-k}$ by the angle $k\\cdot60^\\circ$.', why: 'For $k=4$ and $k=8$ the arrows point in three directions with angles of $120^\\circ$ between them. So $E_4(\\rho)=0$ for $\\rho=e^{2\\pi i/3}$.' },
          { goal: 'Find an odd $k$ for which the arrows do not add up to $0$.', setup: setup('i'), impossible: true, check: () => (k() % 2 ? now() : '$k$ is even.'), why: 'With $\\omega$ also $-\\omega$ lies in the lattice, and for odd $k$ the two terms cancel. So the sum over any lattice is $0$ for odd $k$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which points do q and j tell apart?
  labels: {
    height: 320,
    desc: 'Left, a fixed point z and a movable point w of the upper half-plane. Right, their values q in the unit disk.',
    draw(fig) {
      const H = half(fig, 145, 125, 58, 2.3, 2.5), D = fig.plane(435, 125, 66, 1.1, 1.1, true), Z = /** @type {Pt} */ ([1, 1]); let w = /** @type {Pt} */ ([0.5, 1.5]);
      const change = () => { goals.update(); draw(); }, q = (/** @type {Pt} */ z) => /** @type {Pt} */ (nome(z)), J = (/** @type {Pt} */ z) => /** @type {Pt} */ (j(z)), sameQ = () => abs(sub(q(w), q(Z))) < 1e-9, sameJ = () => abs(sub(J(w), J(Z))) < 1e-3;
      function draw() {
        fig.clear(); H.frame([-2, -1, 0, 1, 2]); domain(H, 2.5); D.ring([0, 0], 1, { fill: 'var(--inset)', stroke: 'var(--mute)' }); D.dot([0, 0], 3, 'var(--ink)');
        // The disk is drawn with |q|^(1/4): the values themselves are too close to 0.
        const place = (/** @type {Pt} */ z) => pol(Math.exp((-Math.PI * z[1]) / 2), 2 * Math.PI * z[0]);
        D.dot(place(Z), 9, 'var(--blue)'); D.dot(place(w), 5, 'var(--yellow)'); H.P.dot(H.at(Z), 9, 'var(--blue)'); H.P.text(H.at(Z), 'z', { ...THICK, fill: 'var(--blue)' }, 15, -8);
        H.P.drag('w', 'the point w', H.at(w), { ok: (/** @type {Pt} */ p) => { const v = H.back(p); return Math.abs(v[0]) <= 2 && v[1] >= 0.25 && v[1] <= 2.25; }, step: 0.25, r: 7, say: () => fmt(w) }, (/** @type {Pt} */ p) => { w = H.back(p); change(); });
        fig.write(145, 266, 'z = 1 + i', { ...THICK, fill: 'var(--blue)' }); fig.write(145, 290, 'q = ' + small(q(Z))); fig.write(145, 314, 'j = ' + large(J(Z)));
        fig.write(435, 266, 'w = ' + fmt(w), { ...THICK, fill: 'var(--yellow)' }); fig.write(435, 290, 'q = ' + small(q(w))); fig.write(435, 314, 'j = ' + large(J(w)));
      }
      const setup = () => { w = [0.5, 1.5]; }, own = () => near(w, Z) && '$w$ is $z$ itself.';
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Find a $w\\ne z$ with the same $q$.', setup, check: () => own() || sameQ() || 'the values of $q$ are different.', hint: '$q=e^{2\\pi iz}$. Which step does not change it?', why: '$e^{2\\pi i(z+1)}=e^{2\\pi iz}$. So $q$ does not change if we move the point by a whole number to the side.' },
          { goal: 'Find a $w$ with the same $j$ and another $q$.', setup, check: () => own() || (!sameJ() ? 'the values of $j$ are different.' : !sameQ() || 'the values of $q$ are also the same.'), hint: 'Use $S$. What is $-1/z$ for $z=1+i$?', why: '$S$ sends $1+i$ to $\\frac{-1+i}2$. The two points belong to the same orbit, and $j$ gives one value to each orbit. But $q$ knows only $T$.' },
          { goal: 'Find a $w$ with the same $q$ and another $j$.', setup, impossible: true, check: () => own() || (!sameQ() ? 'the values of $q$ are different.' : 'the values of $j$ are also the same.'), why: 'If $q$ is the same, then $w=z+n$ with a whole number $n$. This is the point $T^nz$ of the same orbit, so $j$ is the same. We can write $j$ as a series in $q$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Combinations of E4³ and E6².
  combine: {
    height: 300,
    desc: 'The plane of the pairs (a, b) with two lines: where the constant coefficient of a·E4³ + b·E6² is 0, and where the coefficient of q is 0.',
    draw(fig) {
      const P = fig.plane(145, 135, 16, 7.6); let c = /** @type {Pt} */ ([2, 1]);
      const co = () => CUBE.map((x, i) => c[0] * x + c[1] * SQUARE[i]), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const w = lines(fig, 320), [p, q, r] = co();
        P.path([[-7.6, 7.6], [7.6, -7.6]], { stroke: 'var(--pink)', 'stroke-width': 2 }); P.path([[-7.6, (-7.6 * 5) / 7], [7.6, (7.6 * 5) / 7]], { stroke: 'var(--violet)', 'stroke-width': 2 });
        P.text([7.6, 0], 'a', { fill: 'var(--mute)' }, -9, -5); P.text([0, 7.6], 'b', { fill: 'var(--mute)' }, 11, 15);
        P.drag('c', 'the pair (a, b)', c, { ok: box(7), step: 1, say: (/** @type {Pt} */ z) => `a = ${num(z[0])}, b = ${num(z[1])}` }, (/** @type {Pt} */ z) => { c = z; change(); });
        w(44, 'f = aE_4^3 + bE_6^2', BOLD); w(68, `a = ${num(c[0])}, b = ${num(c[1])}`, ink('yellow')); w(108, 'constant coefficient: ' + num(p), ink('pink')); w(132, 'coefficient of q: ' + num(q), ink('violet')); w(156, 'coefficient of q^2: ' + num(r)); w(200, !c[0] && !c[1] ? 'f = 0' : !p ? 'f is a cusp form' : 'f is not a cusp form', BOLD);
      }
      const setup = () => { c = [2, 1]; }, zero = () => !c[0] && !c[1] && 'this is $f=0$.', now = () => { const [p, q] = co(); return 'the coefficients begin with $' + p + '$ and $' + q + '$.'; };
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Make the constant coefficient $0$ and the coefficient of $q$ equal to $1728$.', setup, check: () => { const [p, q] = co(); return (!p && q === 1728) || now(); }, hint: 'Both series begin with $1$.', why: '$E_4^3-E_6^2=1728q+\\dots$. If we divide this by $1728$, we get $\\Delta$.' },
          { goal: 'Make the coefficient of $q$ equal to $0$, with $f\\ne0$.', setup, check: () => zero() || !co()[1] || now(), hint: 'You need $720a=1008b$. Divide by $144$.', why: '$720\\cdot7=1008\\cdot5$. For $a=7$, $b=5$ the series begins with $12+0\\cdot q$, so $f$ is not a cusp form.' },
          { goal: 'Make the constant coefficient and the coefficient of $q$ both $0$, with $f\\ne0$.', setup, impossible: true, check: () => zero() || now(), why: 'The two lines meet only at $a=b=0$. So a form of weight $12$ is known completely if we know its first two coefficients.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // τ(m)τ(n) against τ(mn).
  multiply: {
    height: 290,
    desc: 'A grid of the pairs (m, n) from 1 to 8 with a movable pair, and the coefficients of Δ with the numbers m, n and mn.',
    draw(fig) {
      const P = fig.plane(145, 130, 27, 4.5, 4.5, true), at = (/** @type {Pt} */ [m, n]) => /** @type {Pt} */ ([m - 4.5, n - 4.5]); let c = /** @type {Pt} */ ([2, 2]);
      const change = () => { goals.update(); draw(); }, same = () => t(c[0]) * t(c[1]) === t(c[0] * c[1]), prime = () => gcd(c[0], c[1]) === 1;
      function draw() {
        fig.clear(); const w = lines(fig, 320), [m, n] = c; P.path([[-4.5, -4.5], [4.5, -4.5], [4.5, 4.5], [-4.5, 4.5]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        for (let k = 1; k <= 8; k++) { P.path([[k - 4.5, -4.5], [k - 4.5, 4.5]], { stroke: 'var(--line)', 'stroke-width': 0.8 }); P.path([[-4.5, k - 4.5], [4.5, k - 4.5]], { stroke: 'var(--line)', 'stroke-width': 0.8 }); P.text([k - 4.5, -4.5], num(k), TICK, 0, 17); P.text([-4.5, k - 4.5], num(k), TICK, 9, 14); }
        P.drag('c', 'the pair (m, n)', at(c), { ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 3.5 && Math.abs(z[1]) <= 3.5 && !Number.isInteger(z[0]) && !Number.isInteger(z[1]), step: 0.5, by: (/** @type {Pt} */ d) => at([Math.min(8, Math.max(1, m + d[0])), Math.min(8, Math.max(1, n + d[1]))]), say: () => `m = ${m}, n = ${n}` }, (/** @type {Pt} */ z) => { c = [Math.round(z[0] + 4.5), Math.round(z[1] + 4.5)]; change(); });
        w(44, `m = ${m}, n = ${n}`, bold('yellow')); w(84, `τ(${m}) = ${long(t(m))}`); w(108, `τ(${n}) = ${long(t(n))}`); w(148, `τ(${m}) · τ(${n}) = ${long(t(m) * t(n))}`); w(172, `τ(${m * n}) = ${long(t(m * n))}`); w(212, same() ? 'the two numbers agree' : 'the two numbers differ', BOLD);
      }
      const setup = () => { c = [2, 2]; }, now = () => (same() ? 'here $\\tau(m)\\tau(n)=\\tau(mn)$.' : 'here $\\tau(m)\\tau(n)\\ne\\tau(mn)$.');
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Find $m,n\\ge2$ with $\\tau(m)\\,\\tau(n)=\\tau(mn)$.', setup, check: () => (Math.min(...c) < 2 ? 'one of the numbers is $1$.' : same() || now()), hint: 'Try numbers that have less in common.', why: 'For example, $\\tau(2)\\,\\tau(3)=-24\\cdot252=-6048=\\tau(6)$. If $m$ and $n$ have no common divisor, the two sides agree.' },
          { goal: 'Find $m\\ne n$ with $\\tau(m)\\,\\tau(n)\\ne\\tau(mn)$.', setup, check: () => (c[0] === c[1] ? '$m$ and $n$ are equal.' : !same() || now()), hint: 'Which pairs have a common divisor?', why: 'For powers of the same prime there is a correction: $\\tau(2)\\,\\tau(4)=\\tau(8)+2^{11}\\tau(2)$.' },
          { goal: 'Find $m$ and $n$ without a common divisor other than $1$, but with $\\tau(m)\\,\\tau(n)\\ne\\tau(mn)$.', setup, impossible: true, check: () => (!prime() ? '$m$ and $n$ have a common divisor.' : now()), why: 'Ramanujan saw this in his tables in 1916, and Mordell proved it a year later. The reason is the Hecke operators.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The integrand of ⟨f, f⟩ above i.
  tail: {
    height: 300,
    desc: 'The function |f(iy)|² y to the k − 2 for y from 1 to 6, with the area below it up to a movable height Y.',
    draw(fig) {
      const C = chart(fig, 150, 130, 270, 210, [1, 6], [0, 1.08]), inp = fig.control('ta-y', 4), out = fig.control('ta-y-v'); let f = 'e4';
      const change = () => { goals.update(); draw(); }, btn = fig.choice('ta-f', () => f, (v) => { f = v; change(); }), Y = () => 1 + +inp.value / 4, part = () => below(f, Y()) / below(f, 2), rel = (y) => height(f, y) / height(f, 1);
      inp.addEventListener('input', change);
      function draw() {
        btn(); fig.clear(); out.textContent = 'Y = ' + num(Y()); const w = lines(fig, 325), top = height(f, f === 'e4' ? 6 : 1), g = (/** @type {number} */ y) => height(f, y) / top; C.frame([2, 3, 4, 5], [0]);
        const zs = /** @type {Pt[]} */ (Array.from({ length: 81 }, (_, i) => { const y = 1 + ((Y() - 1) * i) / 80; return [y, g(y)]; })); if (Y() > 1) C.line([[1, 0], ...zs, [Y(), 0]], { close: 1, stroke: 'none', fill: wash('green', 38) });
        C.graph(g, { stroke: 'var(--yellow)', 'stroke-width': 2.5 }); C.line([[Y(), 0], [Y(), 1.08]], { stroke: 'var(--mute)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }); for (const y of [1, 2, 3, 4, 5, 6]) C.text([y, 0], num(y), TICK, y === 1 ? 4 : y === 6 ? -4 : 0, 17);
        w(48, f === 'e4' ? 'f = E_4, k = 4' : 'f = Δ, k = 12', BOLD); w(72, 'yellow: |f(iy)|^2 y^{k−2}', ink('yellow')); w(112, 'value at Y, compared with y = 1:'); const v = rel(Y()); w(136, v < 1e-4 ? 'less than 0.0001' : num(v, v < 0.01 ? 4 : 2)); w(172, 'green area up to Y, compared'); w(196, 'with the area up to 2: ' + num(part(), 3), bold('green'));
      }
      const setup = (/** @type {string} */ g) => () => { f = g; inp.value = g === 'e4' ? 4 : 1; }, not = (/** @type {string} */ g) => f !== g && 'this is the other form.', now = () => 'the area is $' + num(part(), 3) + '$ times the area up to $2$.';
      const goals = fig.goals({
        state: () => [f, +inp.value],
        targets: [
          { goal: 'Take $E_4$. Make the green area more than $10$ times as large as the area up to $2$.', setup: setup('e4'), check: () => not('e4') || part() > 10 || now(), hint: 'For large $y$, $E_4(iy)$ is close to $1$. How does $y^2$ grow?', why: 'The area grows like $\\frac13Y^3$, without a limit. So the integral up to infinity does not exist for $E_4$.' },
          { goal: 'Take $\\Delta$. Choose a height $Y$ at which the yellow function is less than $\\frac1{1000}$ of its value at $1$.', setup: setup('delta'), check: () => not('delta') || rel(Y()) < 1e-3 || 'the value at $Y$ is $' + num(rel(Y()), 4) + '$ of the value at $1$.', hint: '$\\Delta(iy)$ is about $e^{-2\\pi y}$.', why: 'The square $e^{-4\\pi y}$ falls much faster than $y^{10}$ grows. This is because the series of $\\Delta$ has no constant coefficient.' },
          { goal: 'Take $\\Delta$. Make the green area more than twice as large as the area up to $2$.', setup: setup('delta'), impossible: true, check: () => not('delta') || now(), why: 'Almost the whole area lies below the height $2$. What comes later adds less than one percent, however far we go.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
