// ABOUTME: The figures of the diffusion models page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/score-planes.mjs for the live figures.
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

/** A sum of bell curves: weight, mean and variance of each part. @typedef {[number, number, number][]} Mix */
/** @param {Mix} M @param {number} x */
export const density = (M, x) => M.reduce((s, [w, m, v]) => s + (w * Math.exp(-((x - m) ** 2) / (2 * v))) / Math.sqrt(2 * Math.PI * v), 0);
/** The score: the derivative of the logarithm of the density. @param {Mix} M @param {number} x */
export function score(M, x) { let a = -Infinity, s = 0, t = 0; const L = M.map(([w, m, v]) => Math.log(w) - (x - m) ** 2 / (2 * v) - Math.log(v) / 2); for (const l of L) a = Math.max(a, l); M.forEach(([, m, v], i) => { const e = Math.exp(L[i] - a); s += e; t -= (e * (x - m)) / v; }); return t / s; }
/** The data after the time t of the way to noise. @param {Mix} M @param {number} t @returns {Mix} */
export const melted = (M, t) => M.map(([w, m, v]) => [w, m * Math.exp(-t), v * Math.exp(-2 * t) + 1 - Math.exp(-2 * t)]);
/** The number of peaks of a density. @param {Mix} M */
export const peaks = (M) => { let n = 0; const xs = span(-4, 4, 1600), v = xs.map((x) => score(M, x)); for (let i = 1; i < v.length; i++) if (v[i - 1] > 1e-9 && v[i] <= 1e-9) n++; return n; };
/** Random numbers from the bell curve. @param {number} s */
function bell(s) { let x = s * 7919 + 13; const u = () => ((x = (x * 48271) % 2147483647) / 2147483647); for (let i = 0; i < 9; i++) u(); return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); }
/** Two equal peaks, for the walkers. @type {Mix} */
export const TWINS = [[0.5, -1.5, 0.36], [0.5, 1.5, 0.36]];
/** The data of the way back: 30 % on the left, 70 % on the right. @type {Mix} */
export const DATA = [[0.3, -1.5, 0.09], [0.7, 1.5, 0.09]];
/** The times at which the walkers are looked at. */
export const TIMES = [0, 0.4, 1.2, 2, 4, 8, 16, 32];
/** Walkers that begin at -1.5, follow the score of TWINS and get k times the right noise: their places at the TIMES. @param {number} k @param {number} [n] */
export function walkers(k, n = 400) {
  const r = bell(5), h = 0.04, x = Array.from({ length: n }, () => -1.5), out = [[...x]]; let t = 0;
  for (const T of TIMES.slice(1)) { for (; t < T - 1e-9; t += h) for (let i = 0; i < n; i++) x[i] += h * score(TWINS, x[i]) + (k ? k * Math.sqrt(2 * h) * r() : 0); out.push([...x]); }
  return out;
}
/** The way back from the time 3 to 0: each step adds x + c times the score, and noise of the strength k (1 is that of the way to noise). @param {number[]} x the starts @param {number} c @param {number} k @param {number} seed @returns {{ path: number[][], end: number[] }} path: every tenth step */
export function back(x, c, k, seed) {
  const r = bell(seed), h = 0.01, z = [...x], path = [[...z]];
  for (let i = 0; i < 300; i++) { const M = melted(DATA, 3 - i * h); for (let j = 0; j < z.length; j++) z[j] += h * (z[j] + c * score(M, z[j])) + (k ? Math.sqrt(2 * k * h) * r() : 0); if (i % 10 === 9) path.push([...z]); }
  return { path, end: z };
}
/** Starts from the standard bell curve. @param {number} n @param {number} seed */
export const starts = (n, seed) => { const r = bell(seed); return Array.from({ length: n }, r); };
/** The largest difference between the share of the numbers below x and the share of the distribution, for all x. @param {number[]} z @param {Mix} M */
export function misfit(z, M) { const s = [...z].sort((a, b) => a - b); let c = 0, i = 0, d = 0; for (let x = -4; x <= 4; x += 0.01) { c += 0.01 * density(M, x - 0.005); while (i < s.length && s[i] <= x) i++; d = Math.max(d, Math.abs(i / s.length - c)); } return d; }
/** The clean values of the guessing game. */
export const CLEAN = [-2, -1, 2];
/** The best guess for the clean value if x is seen and the noise has the standard deviation s. @param {number} x @param {number} s */
export const guess = (x, s) => x + s * s * score(CLEAN.map((c) => [1 / 3, c, s * s]), x);

const D3 = { w: 250, h: 240 }, XS = /** @type {Pt} */ ([-3.4, 3.4]);
/** The bars of a histogram as shares of the numbers z per unit, standing on the line y0 with the height factor k (below 0: hanging down). @param {any} C @param {number[]} z @param {string} color @param {number} k @param {number} [cap] */
const bars = (C, z, color, k, cap = 9) => { const b = 0.2; for (let x = -3.4; x < 3.3; x += b) { const n = z.filter((v) => v >= x && v < x + b).length / z.length / b; if (n) C.plane.path(corners(x, 0, b, k * Math.min(n, cap)).map(C.at), { close: 1, fill: wash(color, 30), stroke: paint(color), 'stroke-width': 0.8 }); } };
const part = (/** @type {number[]} */ z, /** @type {(v: number) => boolean} */ f) => z.filter(f).length / z.length;
const percent = (/** @type {number} */ v) => `${num(100 * v, 1)} %`;

/** @type {Record<string, { height: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // The score points uphill.
  uphill: {
    height: 300,
    desc: 'A density with a low peak on the left and a high one on the right. At the point x on the lower edge an arrow shows the score: its direction is uphill, and it is long where the density changes by a large factor. The height of the whole curve can be multiplied by 1, 2 or 3.',
    draw(fig) {
      const M = /** @type {Mix} */ ([[0.3, -1.5, 0.36], [0.7, 1.5, 0.36]]), D = { xs: XS, ys: /** @type {Pt} */ ([-0.4, 1.6]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let x = 0.6, c = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('up-c', () => c, (/** @type {string} */ v) => { c = +v; change(); }), s = () => score(M, x);
      function draw() {
        a(); fig.clear(); C.frame([-2, 0, 2], [0, 0.5, 1, 1.5]); under(C, [-2, 0, 2], -0.4); C.plane.path([[-3.4, 0], ...span(-3.4, 3.4, 160).map((v) => /** @type {Pt} */ ([v, c * density(M, v)])), [3.4, 0]].map((v) => C.at(/** @type {Pt} */ (v))), { close: 1, fill: wash('blue', 20), stroke: paint('blue'), 'stroke-width': 2 });
        C.line([[x, 0], [x, c * density(M, x)]], pen('mute', 1.5, '3 4')); const v = s(), l0 = Math.sign(v) * Math.min(1.6, 0.35 * Math.abs(v)); if (Math.abs(v) > 0.02) arrow(C.plane, [x, -0.2], [l0, 0], paint('pink'), C.at, 4);
        handle(C, D, 'x', 'the point x', [x, 0], { sx: 0.04, x: [-3, 3], say: () => `x = ${num(x)}` }, (z) => { x = +z[0].toFixed(2); change(); });
        const l = lines(fig, 312); l(46, `x = ${num(x)}`, bold('yellow')); l(70, `height of the curve: ${num(c * density(M, x), 3)}`, START); l(108, `score: ${num(v, 2)}`, bold('pink')); l(130, Math.abs(v) < 0.1 ? 'the curve is flat here' : v > 0 ? 'uphill is to the right' : 'uphill is to the left', bold('pink')); l(188, 'blue: the density,', mute); l(210, `multiplied by ${c}`, mute); l(236, 'pink: the score', mute);
      }
      const setup = () => { x = 0.6; c = 1; };
      const goals = fig.goals({
        state: () => [x, c],
        targets: [
          { goal: 'Find a point that is not near a peak, but where the score is almost $0$ (between $-0.1$ and $0.1$).', setup: () => { x = 1; c = 1; }, check: () => (Math.abs(x) > 1.2 ? 'this is near a peak.' : Math.abs(s()) < 0.1 || `the score is $${num(s(), 2)}$.`), hint: 'Between two peaks there is a lowest point.', why: 'At the bottom of the valley the score is $0$, too. A little to the left it points to the left, and a little to the right it points to the right.' },
          { goal: 'Find a point where the score points away from the higher peak.', setup, check: () => (Math.abs(s()) < 0.1 ? 'the score is almost $0$.' : (x < 1.5 ? s() < 0 : s() > 0) || 'it points towards the higher peak.'), hint: 'Go into the region of the smaller peak.', why: 'The score only knows the slope at its own place. It leads to the peak of this side, and not to the highest one.' },
          { goal: 'Change the score at $x=0.6$ with the buttons alone.', setup, impossible: true, check: () => (near(x, 0.6) ? `the score is still $${num(s(), 2)}$.` : 'put $x$ back to $0.6$.'), why: 'A factor $c$ becomes a constant $\\ln c$ in the logarithm, and a constant has the derivative $0$. So one can compute the score without knowing the total area.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Walkers that follow the score.
  walkers: {
    height: 300,
    desc: '400 walkers begin at the left peak of a density with two equal peaks. They follow the score, and in each step a random push is added. The bars show where they are after some time, and the blue curve shows the density.',
    draw(fig) {
      const D = { xs: XS, ys: /** @type {Pt} */ ([-0.12, 1.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let k = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('la-k', () => k, (/** @type {string} */ v) => { k = +v; change(); }), s = slider(fig, 'la-t', 3, (v) => `time ${num(TIMES[v])}`, change), memo = /** @type {Record<number, number[][]>} */ ({}), z = () => (memo[k] ??= walkers(k))[s.get()], right = () => part(z(), (v) => v > 0), mid = () => part(z(), (v) => Math.abs(v) < 0.5);
      function draw() {
        a(); s.show(); fig.clear(); C.frame([-2, 0, 2], [0, 0.5, 1]); under(C, [-2, 0, 2], -0.12); bars(C, z(), 'yellow', 1, 1.05); C.line(span(-3.4, 3.4, 160).map((v) => [v, density(TWINS, v)]), pen('blue', 3));
        const l = lines(fig, 312); l(46, `400 walkers, time ${num(TIMES[s.get()])}`, bold('yellow')); l(84, 'on the right side:', START); l(106, `${percent(right())}, should be 50 %`, BOLD); l(140, 'in the middle, |x| < 0.5:', START); l(162, `${percent(mid())}, should be 4.7 %`, BOLD); l(212, 'blue: the density', mute); l(236, 'bars: the walkers', mute);
      }
      const setup = () => { k = 1; s.set(3); };
      const goals = fig.goals({
        state: () => [k, s.get()],
        targets: [
          { goal: 'Let the bars follow the density: at least $42\\,\\%$ of the walkers on the right, and less than $8\\,\\%$ in the middle.', setup, check: () => (mid() >= 0.08 ? `there are $${num(100 * mid(), 1)}\\,\\%$ in the middle.` : right() >= 0.42 || `on the right there are $${num(100 * right(), 1)}\\,\\%$.`), hint: 'Be patient.', why: 'Within its peak each walker is at home after a short time. But a jump over the valley is rare. So it takes long until both sides have the right share.' },
          { goal: 'Find a case in which more than twice as many walkers as it should be are in the middle.', setup, check: () => mid() > 0.094 || `there are $${num(100 * mid(), 1)}\\,\\%$. It should be $4.7\\,\\%$.`, hint: 'Change the strength of the random pushes.', why: 'With pushes that are too strong the walkers also settle, but in a flatter density. The score and the noise must fit together.' },
          { goal: 'Without random pushes, bring a walker to the right side.', setup, impossible: true, check: () => (k ? 'choose no pushes.' : 'all are on the left.'), why: 'All of them begin at a peak, and there the score is almost $0$. The score alone never goes through a valley. It only leads to the nearest peak.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Data melt into a bell curve.
  melt: {
    height: 300,
    desc: 'Two data points become two bell curves that grow wider and move to the middle, until only one bell curve is left. The dashed curve is the standard bell curve.',
    draw(fig) {
      const D = { xs: XS, ys: /** @type {Pt} */ ([-0.12, 1.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let z = [-2, 2]; const change = () => { goals.update(); draw(); }, s = slider(fig, 'me-t', 3, (v) => `t = ${num(v / 10)}`, change), t = () => s.get() / 10, M = () => melted([[0.5, z[0], 1e-6], [0.5, z[1], 1e-6]], t()), humps = () => (t() ? peaks(M()) : z[0] === z[1] ? 1 : 2);
      function draw() {
        s.show(); fig.clear(); C.frame([-2, 0, 2], [0, 0.5, 1]); under(C, [-2, 0, 2], -0.12); C.line(span(-3.4, 3.4, 120).map((v) => [v, density([[1, 0, 1]], v)]), pen('mute', 2, '5 4'));
        if (t()) { const m = M(); C.plane.path([[-3.4, 0], ...span(-3.4, 3.4, 240).map((v) => /** @type {Pt} */ ([v, Math.min(1.08, density(m, v))])), [3.4, 0]].map((v) => C.at(/** @type {Pt} */ (v))), { close: 1, fill: wash('blue', 20), stroke: paint('blue'), 'stroke-width': 3 }); } else for (const v of z) C.line([[v, 0], [v, 0.9]], pen('blue', 4));
        z.forEach((v, i) => handle(C, D, `z${i}`, `data point ${i + 1}`, [v, 0], { sx: 0.5, x: [-3, 3], say: () => num(v) }, (q) => { z = z.map((o, j) => (j === i ? q[0] : o)); change(); }));
        const l = lines(fig, 312); l(46, `data: ${num(z[0])} and ${num(z[1])}`, bold('yellow')); l(70, `time t = ${num(t())}`, START); l(108, `factor e^{−t} = ${num(Math.exp(-t()), 3)}`, START); l(130, `variance 1 − e^{−2t} = ${num(1 - Math.exp(-2 * t()), 3)}`, START); l(166, humps() === 1 ? 'one peak' : 'two peaks', bold('blue')); l(212, 'blue: the melted data', mute); l(236, 'dashed: the bell curve', mute);
      }
      const setup = () => { z = [-2, 2]; s.set(3); };
      const goals = fig.goals({
        state: () => [z, s.get()],
        targets: [
          { goal: 'Do not move the data. Find the first time on the slider at which there is only one peak.', setup, check: () => (z[0] !== -2 || z[1] !== 2 ? 'put the data back to $-2$ and $2$.' : humps() > 1 ? 'there are two peaks.' : s.get() === 9 || 'this is already the case at an earlier time.'), hint: 'Go step by step.', why: 'Two equal bell curves melt into one peak when the distance of their centres is twice their standard deviation. Here this happens at $t=\\frac12\\ln5\\approx0.80$.' },
          { goal: 'Choose two data points with a distance of at least $1$ that have only one peak already at $t=0.2$.', setup: () => { z = [-2, 2]; s.set(2); }, check: () => (s.get() !== 2 ? 'choose $t=0.2$.' : Math.abs(z[0] - z[1]) < 1 ? 'the distance is too small.' : humps() === 1 || 'there are two peaks.'), hint: 'The smallest allowed distance is best.', why: 'Fine details of the data disappear first. Large structures live longer. On the way back it is the other way round: first the large structure appears, and then the details.' },
          { goal: 'Find a time at which the blue curve is exactly the standard bell curve.', setup, impossible: true, check: () => 'not exactly.', why: 'The variance of the noise part, $1-e^{-2t}$, is below $1$ at each time. The curves come very close to each other, but they are never equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The way back.
  back: {
    height: 300,
    desc: '1000 walkers start at the top with random places from the standard bell curve and go back in time, from t = 3 to t = 0. The bars below show where they end, and the blue curve below shows the data. The reader chooses how strongly the score pulls.',
    draw(fig) {
      const D = { xs: XS, ys: /** @type {Pt} */ ([-1.35, 3.1]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let c = 1; const change = () => { goals.update(); draw(); }, a = fig.choice('ba-c', () => c, (/** @type {string} */ v) => { c = +v; change(); }), memo = /** @type {Record<number, ReturnType<typeof back>>} */ ({}), run = () => (memo[c] ??= back(starts(1000, 12), c, 1, 2)), left = () => part(run().end, (v) => v < 0), off = () => misfit(run().end, DATA);
      function draw() {
        a(); fig.clear(); C.frame([-2, 0, 2], [1, 2, 3]); under(C, [-2, 0, 2], -1.35); const { path, end } = run(); for (let j = 0; j < 24; j++) { const p = path.map((r, i) => /** @type {Pt} */ ([r[j], 3 - i / 10])), n = p.findIndex((q) => Math.abs(q[0]) > 3.35); C.line(n < 0 ? p : p.slice(0, n), { stroke: wash('yellow', 60), 'stroke-width': 1.2 }); }
        bars(C, end, 'yellow', -1.25, 1.02); C.line(span(-3.4, 3.4, 200).map((v) => [v, -1.25 * density(DATA, v)]), pen('blue', 3)); C.line([[-3.4, 0], [3.4, 0]], pen('mute', 1.5));
        const l = lines(fig, 312); l(46, `the score is taken ${['0 times', 'once', 'twice', '3 times'][c]}`, bold('yellow')); l(84, `ends on the left: ${percent(left())}`, BOLD); l(106, 'in the data: 30 %', bold('blue')); l(140, off() < 0.06 ? 'the ends fit the data' : 'the ends do not fit', bold(off() < 0.06 ? 'green' : 'pink')); l(188, 'up: the time t, from 3 to 0', mute); l(212, 'yellow: the walkers', mute); l(236, 'below, in blue: the data', mute);
      }
      const setup = () => { c = 1; };
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Find out how often one must take the score so that the ends fit the data.', setup, check: () => off() < 0.06 || 'the ends do not fit.', hint: 'Try all buttons.', why: 'One needs it twice. One time would only undo the spreading of the noise. The other one makes up for the new random pushes on the way back.' },
          { goal: 'Let some walkers end farther away than $20$.', setup, check: () => Math.max(...run().end.map(Math.abs)) > 20 || `the farthest one is at $${num(Math.max(...run().end.map(Math.abs)), 1)}$.`, hint: 'Take away what holds them.', why: 'On the way to noise each walker is pulled to the middle. Backwards this becomes a push to the outside. Without the score nothing holds the walkers.' },
          { goal: 'Let the ends fit the data and have as many walkers on the left as on the right (up to $5\\,\\%$).', setup, impossible: true, check: () => (off() < 0.06 ? `on the left there are $${num(100 * left(), 1)}\\,\\%$.` : 'the ends do not fit the data.'), why: 'The data have $30\\,\\%$ on the left, and with the right score the ends have the distribution of the data. The score contains the shares of the peaks.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The best guess for a noisy value.
  guess: {
    height: 300,
    desc: 'There are three clean values, −2, −1 and 2, each with the same probability. Somebody adds noise. For each noisy value x across, the blue curve shows the best guess for the clean value. The pink line is the correction from the noisy value to the best guess.',
    draw(fig) {
      const D = { xs: XS, ys: /** @type {Pt} */ ([-3.4, 3.4]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys); let x = 1.4, s = 0.6; const change = () => { goals.update(); draw(); }, a = fig.choice('gu-s', () => s, (/** @type {string} */ v) => { s = +v; change(); }), g = () => guess(x, s), away = () => Math.min(...CLEAN.map((c) => Math.abs(c - g())));
      function draw() {
        a(); fig.clear(); C.frame([-2, 0, 2], []); under(C, [-2, 0, 2], -3.4); for (const c of CLEAN) { C.line([[-3.4, c], [3.4, c]], pen('green', 1.5, '5 4')); C.text([-3.4, c], num(c), { ...THICK, ...mid('green') }, 16, -5); } C.line([[-3.4, -3.4], [3.4, 3.4]], pen('mute', 1.5, '3 4')); C.line(span(-3.4, 3.4, 240).map((v) => [v, guess(v, s)]), pen('blue', 3)); C.line([[x, x], [x, g()]], pen('pink', 5)); C.dot([x, g()], 6, paint('blue'));
        handle(C, D, 'x', 'the noisy value', [x, x], { sx: 0.1, x: [-3, 3], say: () => `x = ${num(x)}` }, (z) => { x = +z[0].toFixed(1) + 0; change(); });
        const l = lines(fig, 312), v = CLEAN.map((c) => Math.exp(-((x - c) ** 2) / (2 * s * s))), t = v.reduce((p, q) => p + q); l(46, `noisy value: x = ${num(x)}`, bold('yellow')); l(70, `best guess: ${num(g(), 2)}`, bold('blue')); l(94, `correction: ${num(g() - x, 2)}`, bold('pink')); l(130, 'chances of −2, −1 and 2:', START); l(152, v.map((q) => percent(q / t)).join(', '), bold('green')); l(212, 'grey: guess = noisy value', mute); l(236, 'green: the clean values', mute);
      }
      const setup = () => { x = 1.4; s = 0.6; };
      const goals = fig.goals({
        state: () => [x, s],
        targets: [
          { goal: 'Let the noisy value be at least $1$, but the best guess below $0.5$.', setup, check: () => (x < 0.999 ? '$x$ is below $1$.' : g() < 0.5 || `the best guess is $${num(g(), 2)}$.`), hint: 'Take strong noise.', why: 'If the noise is strong, the noisy value says little. Then the best guess is close to the mean of all clean values, $-\\frac13$.' },
          { goal: 'Find a noisy value whose best guess is at least $1$ away from each clean value.', setup, check: () => away() > 0.999 || `the nearest clean value is only $${num(away(), 2)}$ away.`, hint: 'Look at the steep part of the curve.', why: 'The best guess is a mean. If $-1$ and $2$ are both possible, it lies between them, although it is not a clean value at all. With pictures this looks blurred. So one does not jump to the best guess at once, but makes many small steps.' },
          { goal: 'Find a noisy value whose best guess is larger than $2$.', setup, impossible: true, check: () => `the best guess is $${num(g(), 2)}$.`, why: 'A mean of $-2$, $-1$ and $2$ is never larger than the largest of them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Smooth paths with the same result.
  smooth: {
    height: 300,
    desc: 'Two walkers with chosen starts at the top, and 1000 others with random starts, go back in time. The reader chooses how strong the random pushes are. The score is always taken 1 + k times. Without pushes the paths are smooth. The bars below are the ends of all the walkers, the blue curve is the density of the data.',
    draw(fig) {
      const D = { xs: XS, ys: /** @type {Pt} */ ([-1.35, 3.3]), ...D3 }, C = chart(fig, 150, 137, D.w, D.h, D.xs, D.ys), many = starts(1000, 12); let k = 0, a = -1.5, b = 0.5, seed = 1; const memo = /** @type {Record<number, number[]>} */ ({}); const change = () => { goals.update(); draw(); }, pick = fig.choice('sm-k', () => k, (/** @type {string} */ v) => { k = +v; change(); }); fig.press('sm-go', () => { seed = (seed % 40) + 1; change(); });
      const two = () => back([a, b], 1 + k, k, seed), ends = () => two().end, crowd = () => (memo[k] ??= back(many, 1 + k, k, 2).end);
      function draw() {
        pick(); fig.clear(); C.frame([-2, 0, 2], [1, 2, 3]); under(C, [-2, 0, 2], -1.35); const few = back(many.slice(0, 18), 1 + k, k, 3).path, { path, end } = two(), track = (/** @type {number[][]} */ p, /** @type {number} */ j) => p.map((r, i) => /** @type {Pt} */ ([Math.max(-3.4, Math.min(3.4, r[j])), 3 - i / 10]));
        for (let j = 0; j < 18; j++) C.line(track(few, j), { stroke: wash('mute', 45), 'stroke-width': 1 }); bars(C, crowd(), 'yellow', -1.25, 1.02); C.line(span(-3.4, 3.4, 200).map((v) => [v, -1.25 * density(DATA, v)]), pen('blue', 3)); C.line([[-3.4, 0], [3.4, 0]], pen('mute', 1.5)); C.line(track(path, 0), pen('orange', 3)); C.line(track(path, 1), pen('green', 3)); C.dot([end[0], 0], 5, paint('orange')); C.dot([end[1], 0], 5, paint('green'));
        /** @type {[string, number, string, (v: number) => void][]} */ ([['a', a, 'orange', (v) => { a = v; }], ['b', b, 'green', (v) => { b = v; }]]).forEach(([key, v, color, set]) => handle(C, D, key, `the ${color} start`, [v, 3], { sx: 0.1, x: [-2.5, 2.5], color: paint(color), say: () => num(v) }, (z) => { set(+z[0].toFixed(1) + 0); change(); }));
        const l = lines(fig, 312); l(46, `orange: from ${num(a)} to ${num(end[0], 2)}`, bold('orange')); l(70, `green: from ${num(b)} to ${num(end[1], 2)}`, bold('green')); l(108, k ? `random pushes, k = ${k}` : 'no random pushes, k = 0', BOLD); l(130, k ? `the score is taken ${k + 1} times` : 'the score is taken once', START); l(166, 'all ends on the left:', START); l(188, `${percent(part(crowd(), (v) => v < 0))}, data: 30 %`, bold('yellow')); l(236, 'up: the time t, from 3 to 0', mute);
      }
      const setup = () => { k = 0; a = -1.5; b = 0.5; seed = 1; };
      const goals = fig.goals({
        state: () => [k, a, b, seed],
        targets: [
          { goal: 'Without random pushes, choose two starts with the distance $0.1$ whose ends are more than $1.5$ apart.', setup, check: () => (k ? 'choose $k=0$.' : !near(Math.abs(a - b), 0.1) ? 'the starts must have the distance $0.1$.' : Math.abs(ends()[0] - ends()[1]) > 1.5 || `the ends are $${num(Math.abs(ends()[0] - ends()[1]), 2)}$ apart.`), hint: 'Where do the paths divide into two groups? On the left there must be $30\\,\\%$ of all starts.', why: 'Near $-0.5$ the paths separate, because $30\\,\\%$ of the bell curve lie to the left of $-0.52$. There a tiny change of the start decides about the peak.' },
          { goal: 'Let the orange walker start at $-1.5$ and end at the right peak.', setup, check: () => (!near(a, -1.5) ? 'put the orange start at $-1.5$.' : ends()[0] > 0 || 'it ends on the left.'), hint: 'You need luck. Choose random pushes, and take new ones.', why: 'With random pushes the start hardly matters. Without them it decides everything. But the shares of all the ends are the same in both cases.' },
          { goal: 'Without random pushes, let the green walker start to the right of the orange one and end to the left of it.', setup, impossible: true, check: () => (k ? 'choose $k=0$.' : b <= a ? 'green must start to the right of orange.' : 'green ends to the right.'), why: 'The speed depends only on the place and the time. So two smooth paths that meet once would be equal for all times. They cannot cross.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
