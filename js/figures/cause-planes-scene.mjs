// ABOUTME: The figures of the causal inference page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/cause-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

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

/** Random numbers from the unit interval. @param {number} s */
function dice(s) { let x = s * 7919 + 13; const u = () => ((x = (x * 48271) % 2147483647) / 2147483647); for (let i = 0; i < 9; i++) u(); return u; }
/** Pairs (x, y) with the variances 1 and the correlation 0.6: what each of the three machines shows if one only looks. @param {number} n @returns {Pt[]} */
export function look(n) { const u = dice(4), g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); return Array.from({ length: n }, () => { const x = g(); return [x, 0.6 * x + 0.8 * g()]; }); }
/** The same pairs if x or y is set to c in the machine 'xy' (x causes y), 'yx' (y causes x) or 'z' (a hidden cause of both). @param {Pt} p @param {string} machine @param {string} what @param {number} c @returns {Pt} */
export const act = ([x, y], machine, what, c) => (what === 'x' ? [c, machine === 'xy' ? 0.6 * c + (y - 0.6 * x) : y] : what === 'y' ? [machine === 'yx' ? 0.6 * c + (x - 0.6 * y) : x, c] : [x, y]);
/** The effect of x on y in the second figure. */
export const TRUE = 0.5;
/** Triples: the common cause z and the resulting x and y, for the strengths a (z on x) and c (z on y). @param {number} n @param {number} a @param {number} c @returns {Pt[]} */
export function mixed(n, a, c) { const u = dice(6), g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); return Array.from({ length: n }, () => { const z = g(), x = a * z + Math.sqrt(1 - a * a) * g(); return [x, TRUE * x + c * z + 0.4 * g()]; }); }
/** The chance to recover with and without the drug, if the share s of a group is severely ill. @param {number} s */
export const withDrug = (s) => 0.9 * (1 - s) + 0.6 * s;
export const without = (/** @type {number} */ s) => 0.8 * (1 - s) + 0.4 * s;
/** The arrows of the drawing with the back doors. */
export const ARROWS = ['AX', 'AC', 'BC', 'BY', 'CX', 'CY', 'XM', 'MY'];
/** All paths from X to Y in the drawing that begin with an arrow into X (back doors) or not. @returns {{ dots: string, back: boolean }[]} */
export function paths() {
  const out = /** @type {{ dots: string, back: boolean }[]} */ ([]), go = (/** @type {string} */ p) => { const e = p[p.length - 1]; if (e === 'Y') { out.push({ dots: p, back: ARROWS.includes(p[1] + 'X') }); return; } for (const v of 'ABCMY') if (!p.includes(v) && (ARROWS.includes(e + v) || ARROWS.includes(v + e))) go(p + v); };
  go('X'); return out;
}
/** The dots that one can reach from v along the arrows, and v itself. @param {string} v @returns {string} */
const below = (v) => [...new Set(v + ARROWS.filter((a) => a[0] === v).map((a) => below(a[1])).join(''))].join('');
/** Is the path open if the dots in `held` are known? @param {string} p @param {string} held */
export const open = (p, held) => [...p].slice(1, -1).every((v, i) => (ARROWS.includes(p[i] + v) && ARROWS.includes(p[i + 2] + v) ? [...below(v)].some((w) => held.includes(w)) : !held.includes(v)));
/** Three slopes for x → m → y with a hidden cause of strength c on y and a direct arrow d: what one sees, the front door, the truth. @param {number} c @param {number} d */
export const slopes = (c, d) => ({ seen: 0.4 + 0.8 * c + d, front: 0.4, truth: 0.4 + d });
/** The numbers of people who always recover, are helped, are harmed, and never recover, if 70 of 100 recover with the drug and 50 without it. @param {number} r the harmed ones */
export const types = (r) => ({ always: 50 - r, helped: 20 + r, harmed: r, never: 30 - r });
/** The effect in the last figure: half are severely ill. */
export const EFFECT = 0.15;
/** One study with n patients: the difference of the shares, and the same within the groups, weighted by their sizes. @param {number} n @param {boolean} fair does a coin decide? @param {() => number} u @returns {Pt} */
export function study(n, fair, u) {
  for (;;) {
    const k = [[0, 0], [0, 0]], s = [[0, 0], [0, 0]]; for (let i = 0; i < n; i++) { const z = u() < 0.5 ? 1 : 0, x = u() < (fair ? 0.5 : z ? 0.8 : 0.2) ? 1 : 0; k[z][x]++; if (u() < (x ? withDrug(z) : without(z))) s[z][x]++; }
    if (k.flat().some((v) => !v)) continue;
    const r = (/** @type {number} */ x) => (s[0][x] + s[1][x]) / (k[0][x] + k[1][x]); return [r(1) - r(0), [0, 1].reduce((t, z) => t + ((k[z][0] + k[z][1]) / n) * (s[z][1] / k[z][1] - s[z][0] / k[z][0]), 0)];
  }
}
/** Forty studies. @param {number} n @param {boolean} fair */
export const studies = (n, fair) => { const u = dice(3); return Array.from({ length: 40 }, () => study(n, fair, u)); };

const D3 = { w: 250, h: 240 }, SQ = { w: 240, h: 240 }, percent = (/** @type {number} */ v) => `${num(100 * v, 1)} %`;
/** A drawing with arrows: `at` names the dots, `color` paints them, `mark` says which are known, `glow` which arrows are drawn thick. @param {any} C @param {Record<string, Pt>} at @param {string[]} arrows @param {{ color?: (v: string) => string, held?: string, glow?: (a: string) => string | null, faint?: string }} [o] */
function graph(C, at, arrows, { color = () => 'mute', held = '', glow = () => null, faint = '' } = {}) {
  const R = 15, px = (/** @type {string} */ v) => /** @type {Pt} */ (C.at(at[v]));
  for (const a of arrows) { const p = px(a[0]), q = px(a[1]), d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], g = glow(a); arrow(C.plane, [p[0] + R * e[0], p[1] + R * e[1]], [(d - 2 * R) * e[0], (d - 2 * R) * e[1]], paint(g ?? 'mute'), undefined, g ? 4.5 : 2); }
  for (const v of Object.keys(at)) { const c = paint(color(v)); C.dot(at[v], R, c); C.dot(at[v], held.includes(v) ? 9.5 : R - 2.5, 'var(--inset)'); if (held.includes(v)) C.plane.path(corners(px(v)[0] - 19, px(v)[1] - 19, 38, 38), { close: 1, fill: 'none', stroke: paint('green'), 'stroke-width': 3 }); C.text(at[v], v, { 'font-weight': 700, 'font-size': held.includes(v) ? 13 : 15, ...(faint.includes(v) ? mid('mute') : {}) }, 0, 5); }
}

/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Three machines with the same look.
  machines: {
    height: 300,
    desc: 'A cloud of pairs x and y from one of three hidden machines. If one only looks, all three show the same cloud. The reader can set x or y to a chosen value and see whether the other number follows.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3.9, 3.2]), ys: /** @type {Pt} */ ([-3.2, 3.2]), ...SQ }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), P = look(120), KIND = ['yx', 'z', 'xy']; let m = 0, e = 'look', v = 2; const change = () => { goals.update(); draw(); }, a = fig.choice('ma-m', () => m + 1, (/** @type {string} */ s) => { m = +s - 1; change(); }), b = fig.choice('ma-e', () => e, (/** @type {string} */ s) => { e = s; change(); }), mean = (/** @type {number} */ i, w = m) => P.reduce((s, p) => s + act(p, KIND[w], e, v)[i], 0) / P.length;
      function draw() {
        a(); b(); fig.clear(); C.frame([-2, 0, 2], [-2, 0, 2]); under(C, [-2, 0, 2], -3.2); C.line([[0, -3.2], [0, 3.2]], pen('mute', 1));
        if (e === 'x') C.line([[v, -3.2], [v, 3.2]], pen('green', 2, '4 4')); if (e === 'y') C.line([[-3.9, v], [3.2, v]], pen('green', 2, '4 4'));
        for (const p of P) { const q = act(p, KIND[m], e, v); if (Math.abs(q[0]) < 3.1 && Math.abs(q[1]) < 3.1) C.dot(q, 3, paint('blue')); } C.dot([mean(0), mean(1)], 7, paint('ink')); C.dot([mean(0), mean(1)], 5.5, paint('pink'));
        if (e !== 'look') handle(C, D, 'v', `the value of ${e}`, e === 'x' ? [v, -2.9] : [2.9, v], { sx: 0.5, sy: 0.5, ...(e === 'x' ? { x: [-2.5, 2.5] } : { y: [-2.5, 2.5] }), color: 'var(--green)', say: () => `${e} = ${num(v)}` }, (z) => { v = (e === 'x' ? z[0] : z[1]) + 0; change(); });
        const l = lines(fig, 312); l(46, `machine ${m + 1}`, BOLD); l(70, e === 'look' ? 'you only look' : `you set ${e} to ${num(v)}`, bold('green')); l(108, `mean of x: ${num(mean(0), 2)}`, bold(e === 'x' ? 'green' : 'pink')); l(130, `mean of y: ${num(mean(1), 2)}`, bold(e === 'y' ? 'green' : 'pink')); l(188, 'blue: 120 trials', mute); l(212, 'pink: their mean', mute); l(236, 'across: x, up: y', mute);
      }
      const setup = () => { m = 0; e = 'look'; v = 2; };
      const goals = fig.goals({
        state: () => [m, e, v],
        targets: [
          { goal: 'Find the machine in which $y$ follows if you set $x$. Set $x$ to $2$ there.', setup, check: () => (e !== 'x' ? 'set $x$.' : !near(v, 2) ? 'set $x$ to $2$.' : mean(1) > 0.8 || 'here $y$ does not follow.'), hint: 'Do the same experiment with all three machines.', why: 'In this machine $x$ is a cause of $y$. In the other two $x$ and $y$ also go together as long as you only look, but not when you set $x$.' },
          { goal: 'Find the machine in which neither number follows the other one. Show the experiment that separates it from machine $1$.', setup, check: () => (m !== 1 ? 'this is another machine.' : e !== 'y' ? 'machine $1$ gives the same result in this experiment.' : Math.abs(v) > 0.9 || 'set $y$ to a value farther from $0$.'), hint: 'In machine 1 it is $x$ that follows.', why: 'If you set $y$, then $x$ follows in machine $1$, but not here. Here a hidden third number moves both.' },
          { goal: 'Only look, and find a machine whose cloud is different from the others.', setup, impossible: true, check: () => (e === 'look' ? 'the clouds are the same.' : 'you may only look.'), why: 'All three machines give the pairs $(x,y)$ with exactly the same probabilities. More data of the same kind do not help either.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The slope one sees and the slope one gets.
  surgery: {
    height: 300,
    desc: 'A cloud of pairs x and y with a common cause z. The yellow line shows how y changes with x in the data, the green line how y changes if somebody sets x. The reader chooses how strongly z acts on x and on y.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-3.9, 3.2]), ys: /** @type {Pt} */ ([-3.2, 3.2]), ...SQ }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), change = () => { goals.update(); draw(); }, a = slider(fig, 'su-a', 3, (v) => num(v / 5), change), c = slider(fig, 'su-c', 3, (v) => num(v / 5), change), A = () => a.get() / 5, B = () => c.get() / 5, seen = () => TRUE + A() * B();
      function draw() {
        a.show(); c.show(); fig.clear(); C.frame([-2, 0, 2], [-2, 0, 2]); under(C, [-2, 0, 2], -3.2); C.line([[0, -3.2], [0, 3.2]], pen('mute', 1)); for (const q of mixed(140, A(), B())) if (Math.abs(q[0]) < 3.1 && Math.abs(q[1]) < 3.1) C.dot(q, 2.8, paint('blue'));
        for (const [s, col, w, dash] of /** @type {[number, string, number, string][]} */ ([[TRUE, 'green', 5, ''], [seen(), 'yellow', 3, '8 4']])) { const x = Math.min(3.1, 3.1 / Math.max(1e-9, Math.abs(s))); C.line([[-x, -s * x], [x, s * x]], pen(col, w, dash)); }
        const l = lines(fig, 312); l(46, `z acts on x: ${num(A())}`, START); l(70, `z acts on y: ${num(B())}`, START); l(108, `slope in the data: ${num(seen(), 2)}`, bold('yellow')); l(132, `slope if you set x: ${num(TRUE)}`, bold('green')); l(166, near(seen(), TRUE) ? 'both are the same' : 'the data mislead', bold(near(seen(), TRUE) ? 'green' : 'pink')); l(212, 'blue: the data', mute); l(236, 'across: x, up: y', mute);
      }
      const setup = () => { a.set(3); c.set(3); };
      const goals = fig.goals({
        state: () => [a.get(), c.get()],
        targets: [
          { goal: 'Let $x$ and $y$ look unrelated in the data (slope between $-0.05$ and $0.05$), although $x$ acts on $y$.', setup, check: () => Math.abs(seen()) < 0.051 || `the slope is $${num(seen(), 2)}$.`, hint: 'The two effects of $z$ must have opposite signs.', why: 'The common cause hides the effect. So “no connection in the data” does not mean “no effect”.' },
          { goal: 'Let the data show the opposite of the truth: a slope below $-0.2$.', setup, check: () => seen() < -0.2 || `the slope is $${num(seen(), 2)}$.`, hint: 'Make both effects of $z$ strong.', why: 'The slope in the data is $0.5+ac$, where $a$ and $c$ are the strengths of $z$. If $ac$ is below $-0.5$, the sign turns around.' },
          { goal: 'Let $z$ act on only one of the two numbers and still make the data mislead.', setup, impossible: true, check: () => (A() && B() ? '$z$ acts on both.' : 'the slopes are the same.'), why: 'With $a=0$ or $c=0$ the wrong part $ac$ is $0$. Only a common cause of both misleads. If a coin decides about $x$, then $a=0$. This is why experiments with a coin are so valuable.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Better in each group, worse in total.
  simpson: {
    height: 300,
    desc: 'Across: which share of a group of patients is severely ill. Up: how many recover. The upper line belongs to patients with the drug, the lower one to those without. The reader moves one point on each line.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.13, 1.06]), ys: /** @type {Pt} */ ([0.3, 1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let s = 0.3, t = 0.5; const change = () => { goals.update(); draw(); }, gain = () => withDrug(s) - without(t), two = (/** @type {number} */ v) => +v.toFixed(2);
      function draw() {
        fig.clear(); C.frame([0, 0.5, 1], [0.4, 0.6, 0.8]); under(C, [0, 0.5, 1], 0.3); C.line([[0, 0.9], [1, 0.6]], pen('green', 3)); C.line([[0, 0.8], [1, 0.4]], pen('blue', 3)); const g = gain(); C.line([[s, withDrug(s)], [t, withDrug(s)]], pen('mute', 1.5, '3 4')); C.line([[t, withDrug(s)], [t, without(t)]], pen(g < -1e-9 ? 'pink' : 'yellow', 4));
        handle(C, D, 't', 'the patients without the drug', [t, without(t)], { sx: 0.05, x: [0, 1], color: 'var(--blue)', say: () => `${num(100 * t)} percent severely ill` }, (z) => { t = two(z[0]); change(); }); handle(C, D, 's', 'the patients with the drug', [s, withDrug(s)], { sx: 0.05, x: [0, 1], color: 'var(--green)', say: () => `${num(100 * s)} percent severely ill` }, (z) => { s = two(z[0]); change(); });
        const l = lines(fig, 312); l(46, `with drug: ${num(100 * s)} % severe`, bold('green')); l(68, `recovered: ${percent(withDrug(s))}`, START); l(102, `without: ${num(100 * t)} % severe`, bold('blue')); l(124, `recovered: ${percent(without(t))}`, START); l(160, `difference: ${num(100 * g, 1)} points`, bold(g < -1e-9 ? 'pink' : 'yellow')); l(212, 'across: the share of severe cases', mute); l(236, 'up: the share that recovers', mute);
      }
      const setup = () => { s = 0.3; t = 0.5; };
      const goals = fig.goals({
        state: () => [s, t],
        targets: [
          { goal: 'Let the drug look bad: fewer patients recover with it than without it, at least $5$ points fewer.', setup, check: () => gain() < -0.0499 || `the difference is $${num(100 * gain(), 1)}$ points.`, hint: 'Who gets the drug? Give it mostly to severe cases.', why: 'The drug helps the mild cases and the severe ones. But if severe cases get it more often than mild ones, they pull the result down. This is the paradox of Simpson.' },
          { goal: 'Let the drug look useless: exactly the same share recovers in both groups.', setup, check: () => near(gain(), 0) || `the difference is $${num(100 * gain(), 1)}$ points.`, hint: 'For example, $5\\,\\%$ of the patients without the drug are severe cases.', why: 'The difference in the mixture is just large enough to hide the effect. One must compare patients who are equally ill.' },
          { goal: 'Let both groups have the same share of severe cases, and let the drug look bad.', setup, impossible: true, check: () => (near(s, t) ? 'the drug looks good.' : 'the shares are different.'), why: 'If both points stand one above the other, the upper line always wins. A fair comparison cannot turn the sign around.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Open and closed back doors.
  paths: {
    height: 300,
    desc: 'A drawing with arrows: X acts on Y through M. There are three further variables A, B and C, and four paths from X to Y that begin with an arrow into X. The reader taps the variables that are known. Open back doors are pink.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([0, 10]), ys: /** @type {Pt} */ ([0, 10]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), at = /** @type {Record<string, Pt>} */ ({ A: [1.4, 8.6], B: [8.6, 8.6], C: [5, 6.1], X: [1.4, 3.6], Y: [8.6, 3.6], M: [5, 1.5] }), all = paths(), back = all.filter((p) => p.back); let held = ''; const change = () => { goals.update(); draw(); }, opened = () => back.filter((p) => open(p.dots, held)), through = () => open('XMY', held);
      const word = (/** @type {string} */ p) => [...p].map((v, i) => (i ? (ARROWS.includes(p[i - 1] + v) ? ' → ' : ' ← ') : '') + v).join('');
      function draw() {
        fig.clear(); C.frame([], []); const o = opened(), on = (/** @type {string} */ a) => o.some((p) => p.dots.includes(a) || p.dots.includes(a[1] + a[0]));
        graph(C, at, ARROWS, { color: (v) => (v === 'X' ? 'blue' : v === 'Y' ? 'yellow' : held.includes(v) ? 'green' : 'mute'), held, glow: (a) => (on(a) ? 'pink' : 'XMY'.includes(a) && through() ? 'blue' : null) });
        for (const v of 'ABCM') { const p = C.at(at[v]); C.plane.tap(v, `${v}${held.includes(v) ? ', known' : ''}`, held.includes(v), corners(p[0] - 22, p[1] - 22, 44, 44), () => { held = held.includes(v) ? held.replace(v, '') : [...held, v].sort().join(''); change(); }); }
        const l = lines(fig, 312); l(46, held ? `known: ${[...held].join(', ')}` : 'nothing is known', bold('green')); l(74, `open back doors: ${o.length} of 4`, BOLD); back.forEach((p, i) => l(100 + 22 * i, `${word(p.dots)}`, open(p.dots, held) ? bold('pink') : mute)); l(200, through() ? 'X → M → Y is open' : 'X → M → Y is closed', through() ? bold('blue') : mute); l(236, 'tap a dot: it becomes known', mute);
      }
      const setup = () => { held = ''; };
      const goals = fig.goals({
        state: () => held,
        targets: [
          { goal: 'Close all four back doors, and leave the way $X\\to M\\to Y$ open.', setup, check: () => (opened().length ? 'a back door is open.' : through() || 'the way through $M$ is closed.'), hint: 'If $C$ is known, one new path opens. Close it at another dot.', why: 'With $C$ and one of $A$, $B$ all back doors are closed. $C$ alone is not enough: it is a common result of $A$ and $B$, and to know it connects them.' },
          { goal: 'Close all paths, also the way through $M$.', setup, check: () => (opened().length ? 'a back door is open.' : !through() || 'the way through $M$ is open.'), hint: 'Begin like in goal 1.', why: 'Now $X$ and $Y$ look independent, although $X$ acts on $Y$. Whoever also holds $M$ fixed takes away the effect that they want to measure.' },
          { goal: 'Close all four back doors with only one known variable.', setup, impossible: true, check: () => (held.length > 1 ? 'only one variable may be known.' : 'a back door is open.'), why: 'The path $X\\leftarrow C\\to Y$ can only be closed at $C$. But if $C$ is known, the path over $A$, $C$ and $B$ opens.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The front door.
  door: {
    height: 300,
    desc: 'X acts on M and M on Y. A hidden cause U acts on X and on Y. Three bars show the slope in the data, the result of the front door formula, and the true effect. The reader chooses the strength of U and whether there is also a direct arrow from X to Y.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([0, 10]), ys: /** @type {Pt} */ ([0, 10]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), at = /** @type {Record<string, Pt>} */ ({ U: [5, 9], X: [1.3, 6.2], M: [5, 6.2], Y: [8.7, 6.2] }); let d = 0; const change = () => { goals.update(); draw(); }, c = slider(fig, 'do-c', 8, (v) => num((v - 5) / 5), change), a = fig.choice('do-d', () => d, (/** @type {string} */ v) => { d = +v; change(); }), S = () => slopes((c.get() - 5) / 5, d);
      function draw() {
        a(); c.show(); fig.clear(); C.frame([], []); const s = S(); graph(C, at, ['UX', ...(c.get() === 5 ? [] : ['UY']), 'XM', 'MY'], { color: (v) => (v === 'X' ? 'blue' : v === 'Y' ? 'yellow' : v === 'M' ? 'violet' : 'mute'), faint: 'U' });
        if (d) { const p = /** @type {Pt[]} */ (span(0, 1, 24).map((t) => [1.9 + 6.2 * t, 5.5 - 3.4 * t * (1 - t) * 1.4])); C.line(p.slice(0, -2), pen('orange', 2.5)); arrow(C.plane, C.at(p[21]), [C.at(p[24])[0] - C.at(p[21])[0], C.at(p[24])[1] - C.at(p[21])[1]], paint('orange'), undefined, 2.5); }
        [[s.seen, 'pink'], [s.front, 'violet'], [s.truth, 'green']].forEach(([v, col], i) => { const y = 3.1 - 1.15 * i, x = 3 + 3.6 * /** @type {number} */ (v); C.plane.path(corners(Math.min(3, x), y - 0.35, Math.abs(x - 3), 0.7).map(C.at), { close: 1, fill: paint(/** @type {string} */ (col)), stroke: 'none' }); }); C.line([[3, 0.2], [3, 3.7]], pen('mute', 1.5));
        const l = lines(fig, 312); l(46, `U acts on Y: ${num((c.get() - 5) / 5)}`, START); l(70, d ? 'X also acts directly on Y' : 'X acts only through M', d ? bold('orange') : START); l(108, `slope in the data: ${num(s.seen, 2)}`, bold('pink')); l(132, `front door: ${num(s.front, 2)}`, bold('violet')); l(156, `true effect: ${num(s.truth, 2)}`, bold('green')); l(212, 'U is hidden: nobody measures it', mute); l(236, 'bars: the three numbers', mute);
      }
      const setup = () => { c.set(8); d = 0; };
      const goals = fig.goals({
        state: () => [c.get(), d],
        targets: [
          { goal: 'Let the slope in the data be negative, while the front door still finds the true effect.', setup, check: () => (S().seen >= -1e-9 ? 'the slope is not negative.' : near(S().front, S().truth) || 'the front door is wrong.'), hint: 'Turn the sign of the hidden cause.', why: 'The hidden cause spoils the comparison of $X$ and $Y$. But it does not touch the step from $X$ to $M$, and for the step from $M$ to $Y$ one can compare people with the same $X$.' },
          { goal: 'Find a case in which the front door gives a wrong answer.', setup, check: () => !near(S().front, S().truth) || 'it is right.', hint: 'It only sees what goes through $M$.', why: 'With the direct arrow a part of the effect goes past $M$, and the formula misses it. Nothing in the data warns us. We must know from other sources that there is no such arrow.' },
          { goal: 'Leave the direct arrow out, and find a strength of the hidden cause that makes the front door wrong.', setup, impossible: true, check: () => (d ? 'take the direct arrow away.' : 'it is right.'), why: 'The theorem of this section says so: if everything goes through $M$ and $U$ does not act on $M$, the formula is exact, however strong $U$ is.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four types of people.
  types: {
    height: 300,
    desc: 'A hundred people of four types: those who always recover, those whom the drug helps, those whom it harms, and those who never recover. The reader changes the number of harmed people. The result of a trial stays the same: 70 of 100 recover with the drug and 50 without it.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.6, 9.6]), ys: /** @type {Pt} */ ([-0.6, 9.6]), ...SQ }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let q = 'yes'; const change = () => { goals.update(); draw(); }, s = slider(fig, 'ty-r', 2, (v) => `${5 * v}`, change), a = fig.choice('ty-q', () => q, (/** @type {string} */ v) => { q = v; change(); }), n = () => types(5 * s.get()), chance = () => (q === 'yes' ? n().helped / 70 : n().helped / 50);
      function draw() {
        s.show(); a(); fig.clear(); C.frame([], []); const t = n(), row = /** @type {[string, number][]} */ ([['blue', t.always], ['green', t.helped], ['pink', t.harmed], ['mute', t.never]]); let i = 0; const fits = q === 'yes' ? ['blue', 'green'] : ['green', 'mute'];
        for (const [c, k] of row) for (let j = 0; j < k; j++, i++) { const z = /** @type {Pt} */ ([i % 10, 9 - Math.floor(i / 10)]); C.dot(z, 8, paint(c)); if (!fits.includes(c)) C.dot(z, 6.2, 'var(--inset)'); }
        const l = lines(fig, 312); l(46, `always recover: ${t.always}`, bold('blue')); l(68, `helped: ${t.helped}`, bold('green')); l(90, `harmed: ${t.harmed}`, bold('pink')); l(112, `never recover: ${t.never}`, BOLD); l(146, 'the trial: 70 of 100 with drug,', START); l(168, '50 of 100 without it', START); l(202, 'chance that the drug decides', bold('yellow')); l(224, `for this person: ${percent(chance())}`, bold('yellow'));
      }
      const setup = () => { s.set(2); q = 'yes'; };
      const goals = fig.goals({
        state: () => [s.get(), q],
        targets: [
          { goal: 'Somebody took the drug and recovered. Let the chance that this is due to the drug be at least $\\frac12$.', setup, check: () => (q !== 'yes' ? 'choose the person who took the drug.' : chance() >= 0.5 || `the chance is $${num(100 * chance(), 1)}\\,\\%$.`), hint: 'The full dots fit to this person. Which of them were helped?', why: 'More harmed people mean more helped ones, since the trial must stay the same. The trial does not show how many of each there are.' },
          { goal: 'Somebody got no drug and did not recover. Let it be certain that the drug would have helped.', setup: () => { s.set(2); q = 'no'; }, check: () => (q !== 'no' ? 'choose the person without the drug.' : near(chance(), 1) || `the chance is $${num(100 * chance(), 1)}\\,\\%$.`), hint: 'Then nobody may belong to the type that never recovers.', why: 'With $30$ harmed people the type “never” is empty. Everybody who did not recover without the drug would have recovered with it.' },
          { goal: 'Somebody took the drug and recovered. Let the chance that this is due to the drug be below $25\\,\\%$.', setup, impossible: true, check: () => (q !== 'yes' ? 'choose the person who took the drug.' : `the chance is $${num(100 * chance(), 1)}\\,\\%$.`), why: 'At least $70-50=20$ people are helped, whatever the types are. So the chance is at least $\\frac{20}{70}\\approx28.6\\,\\%$. The trial gives limits, but not the exact number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Forty studies.
  studies: {
    height: 300,
    desc: 'Forty studies of the same drug, each with the chosen number of patients. The upper dots are the simple differences between the patients with and without the drug, the lower dots the differences after adjustment for the severity of the illness. The green line is the true effect.',
    draw(fig) {
      const D = { xs: /** @type {Pt} */ ([-0.45, 0.6]), ys: /** @type {Pt} */ ([0, 3]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), SIZE = [50, 100, 200, 400, 800, 1600, 3200]; let who = 'doctor'; const change = () => { goals.update(); draw(); }, s = slider(fig, 'st-n', 1, (v) => `${SIZE[v]}`, change), a = fig.choice('st-w', () => who, (/** @type {string} */ v) => { who = v; change(); }), memo = /** @type {Record<string, Pt[]>} */ ({}), R = () => (memo[who + s.get()] ??= studies(SIZE[s.get()], who === 'coin')), worst = (/** @type {number} */ i) => Math.max(...R().map((r) => Math.abs(r[i] - EFFECT))), avg = (/** @type {number} */ i) => R().reduce((t, r) => t + r[i], 0) / 40;
      function draw() {
        s.show(); a(); fig.clear(); C.frame([-0.4, 0, 0.4], []); under(C, [-0.4, 0, 0.4], 0); C.line([[0, 0], [0, 3]], pen('mute', 1.5)); C.line([[EFFECT, 0], [EFFECT, 3]], pen('green', 3)); R().forEach((r, i) => { const h = ((i * 17) % 40) / 40 - 0.5; for (const [j, y, c] of /** @type {[number, number, string][]} */ ([[0, 2.15, 'pink'], [1, 0.8, 'blue']])) C.dot([Math.max(-0.43, Math.min(0.58, r[j])), y + 0.8 * h], 3.2, paint(c)); });
        const l = lines(fig, 312); l(46, `40 studies, ${SIZE[s.get()]} patients each`, BOLD); l(84, `simple: ${num(avg(0), 3)} on average`, bold('pink')); l(106, `farthest off: ${num(worst(0), 3)}`, START); l(140, `adjusted: ${num(avg(1), 3)} on average`, bold('blue')); l(162, `farthest off: ${num(worst(1), 3)}`, START); l(200, `true effect: ${EFFECT}`, bold('green')); l(236, 'across: the estimated effect', mute);
      }
      const setup = () => { s.set(1); who = 'doctor'; };
      const goals = fig.goals({
        state: () => [s.get(), who],
        targets: [
          { goal: 'Doctors decide who gets the drug. Bring all $40$ adjusted results to within $0.06$ of the truth.', setup, check: () => (who !== 'doctor' ? 'let the doctors decide.' : worst(1) < 0.06 || `the farthest one is off by $${num(worst(1), 3)}$.`), hint: 'Take more patients.', why: 'The adjusted results scatter around the truth, and more patients make the scattering smaller.' },
          { goal: 'Now bring all $40$ simple results to within $0.06$ of the truth.', setup, check: () => worst(0) < 0.06 || `the farthest one is off by $${num(worst(0), 3)}$.`, hint: 'More patients alone are not enough. Who decides?', why: 'If a coin decides, severe and mild cases are equally frequent in both groups. Then the simple difference is right, and one does not even have to know who is severely ill.' },
          { goal: 'Let the doctors decide, and take so many patients that the simple results are right on average (up to $0.05$).', setup, impossible: true, check: () => (who !== 'doctor' ? 'let the doctors decide.' : `on average they are $${num(avg(0), 3)}$.`), why: 'The simple results come closer and closer to $-0.06$, the wrong number. More data only make us more certain of the wrong answer.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
