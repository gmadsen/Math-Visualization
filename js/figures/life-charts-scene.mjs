// ABOUTME: The charts of the page on survival analysis as data: four modes (hazard, steps, cox, mix), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (life-charts.mjs) uses the same call. Unit tests:
// scripts/test-life-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'hazard' | 'steps' | 'cox' | 'mix'} Mode */
/**
 * @typedef {object} State
 * @property {number} k  hazard: the shape
 * @property {number} l  hazard: the scale
 * @property {number} i  steps: the first person who leaves the study, 0 for nobody
 * @property {number} j  steps: the second one
 * @property {number} b  cox: the coefficient β
 * @property {number} e  cox: the exponent of the clock
 * @property {number} f  mix: the share of frail persons
 * @property {number} g  mix: the hazard of a frail person
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The survival function exp(−(t/λ)^k) and its hazard. @param {State} s @param {number} t */
export const alive = ({ k, l }, t) => Math.exp(-((t / l) ** k));
/** @param {State} s @param {number} t */
export const hazard = ({ k, l }, t) => (k / l) * (t / l) ** (k - 1);

/** Person n of the figure `steps` is seen until the time n. */
export const PERSONS = 8;
/** The values of the Kaplan–Meier estimate just after the times 0, 1, …, 8. @param {number[]} leavers */
export function kaplanMeier(leavers) { const out = [1]; for (let t = 1; t <= PERSONS; t++) out.push(out[t - 1] * (leavers.includes(t) ? 1 : 1 - 1 / (PERSONS + 1 - t))); return out; }
export const leaving = (/** @type {State} */ { i, j }) => [...new Set([i, j])].filter(Boolean).sort((a, b) => a - b);

/** The ten persons of the figure `cox` in the order of their times 1, …, 10: the group, and whether the person died. */
export const TEN = [[1, 1], [0, 1], [1, 1], [1, 1], [0, 0], [1, 1], [0, 1], [1, 1], [0, 1], [0, 1]].map(([x, died], n) => ({ x, died: died === 1, t: n + 1 }));
/** The logarithm of Cox's partial likelihood, from the times on the clock t^e. @param {number} b @param {number} e */
export function logLik(b, e) { const P = TEN.map((p) => ({ ...p, t: p.t ** e })); return P.reduce((sum, p) => (p.died ? sum + b * p.x - Math.log(P.filter((q) => q.t >= p.t).reduce((v, q) => v + Math.exp(b * q.x), 0)) : sum), 0); }
/** The place of its top, by halving the interval where the slope changes its sign. @param {number} e */
export function top(e) { let lo = -5, hi = 5; for (let n = 0; n < 60; n++) { const m = (lo + hi) / 2; if (logLik(m + 1e-4, e) > logLik(m - 1e-4, e)) lo = m; else hi = m; } return (lo + hi) / 2; }

/** The hazard of a robust person, and the factor by which the treatment changes the hazard of each person. */
export const ROBUST = 0.2, FACTOR = 0.5;
/** Survival and hazard of a whole group at the time t, if each person has a constant hazard. @param {State} s @param {number} t @param {boolean} treated */
export function group({ f, g }, t, treated) { const c = treated ? FACTOR : 1, a = f * Math.exp(-c * g * t), b = (1 - f) * Math.exp(-c * ROBUST * t); return { alive: a + b, hazard: (a * c * g + b * c * ROBUST) / (a + b), frail: a / (a + b) }; }
const LAST = 6;
/** The first and the last time on a grid at which the treated group has the larger hazard, or null. @param {State} s @returns {V | null} */
export function crossing(s) { const at = Array.from({ length: 600 }, (_, n) => (LAST * (n + 1)) / 600).filter((t) => group(s, t, true).hazard > group(s, t, false).hazard); return at.length ? [at[0], at[at.length - 1]] : null; }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  hazard: [{ x: [0, 5], y: [0, 4], title: 'hazard', every: { x: 1, y: 1 } }, { x: [0, 5], y: [0, 1.05], title: 'still alive', every: { x: 1, y: 0.5 } }],
  steps: [{ x: [0, 9], y: [0, 9], title: 'persons', every: { x: 2, y: 2 } }, { x: [0, 9], y: [0, 1.05], title: 'estimate', every: { x: 2, y: 0.5 } }],
  cox: [{ x: [0, 10.6], y: [0, 11], title: 'persons', every: { x: 2, y: 2 } }, { x: [-2.3, 3.3], y: [-22, -11], title: 'log likelihood', every: { x: 2, y: 2 } }],
  mix: [{ x: [0, LAST], y: [0, 4.2], title: 'hazard of the group', every: { x: 1, y: 1 } }, { x: [0, LAST], y: [0, 1.05], title: 'still alive', every: { x: 1, y: 0.5 } }],
};
/** The size the build draws each mode at. @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [640, 270];
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { hazard: [], steps: [], cox: [], mix: [] };
/** @typedef {{ key: 'k' | 'l' | 'i' | 'j' | 'b' | 'e' | 'f' | 'g', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  hazard: [{ key: 'k', label: 'shape $k$', min: 0.5, max: 3, step: 0.25, digits: 2 }, { key: 'l', label: 'scale $\\lambda$', min: 1, max: 3, step: 0.5, digits: 1 }],
  steps: [{ key: 'i', label: 'one leaves at', min: 0, max: PERSONS, step: 1, digits: 0 }, { key: 'j', label: 'another at', min: 0, max: PERSONS, step: 1, digits: 0 }],
  cox: [{ key: 'b', label: '$\\beta$', min: -2, max: 3, step: 0.1, digits: 1 }, { key: 'e', label: 'clock $m$', min: 0.5, max: 3, step: 0.25, digits: 2 }],
  mix: [{ key: 'f', label: 'share $f$', min: 0, max: 0.8, step: 0.1, digits: 1 }, { key: 'g', label: 'hazard $g$', min: 1, max: 5, step: 0.5, digits: 1 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ k: 0.5, l: 2, i: 2, j: 5, b: 0, e: 1, f: 0.3, g: 2 });
/** The state after a slider moved. @param {Mode} _mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (_mode, s, key, v) => ({ ...s, [key]: +v.toFixed(2) });
/** No point of these charts can be dragged. @param {Mode} _mode @param {State} s @param {string} _id @param {V} _z @returns {State} */
export const moved = (_mode, s, _id, _z) => s;
/** @param {Mode} _mode @param {State} s @param {string} _id @param {number} _by @param {number} _up @returns {State} */
export const nudged = (_mode, s, _id, _by, _up) => s;
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

/** What a screen reader says about moving points: there are none. @param {Mode} _mode @param {State} _s */
export const describe = (_mode, _s) => '';
const num = (/** @type {number} */ x, n = 2) => String(+x.toFixed(n));
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'hazard') return `The hazard is $${num(hazard(s, 1))}$ at $t=1$ and $${num(hazard(s, 2))}$ at $t=2$. After the time $\\lambda=${num(s.l)}$, $${num(100 * alive(s, s.l), 1)}\\%$ are alive.`;
  if (mode === 'steps') { const L = leaving(s), v = kaplanMeier(L); return `${L.length === 0 ? 'Nobody leaves.' : L.length === 1 ? `Person ${L[0]} leaves.` : `Persons ${L[0]} and ${L[1]} leave.`} The yellow curve is at $${num(v[4], 3)}$ after the time $4$ and at $${num(v[8], 3)}$ after the time $8$.`; }
  if (mode === 'cox') return `At $\\beta=${num(s.b, 1)}$ the logarithm of the likelihood is $${logLik(s.b, s.e).toFixed(2)}$. A person of the yellow group has $${num(Math.exp(s.b))}$ times the hazard.`;
  const c = crossing(s), a = group(s, 1, false), b = group(s, 1, true); return `At $t=1$ the hazard is $${num(a.hazard)}$ without and $${num(b.hazard)}$ with treatment. ${c === null ? 'Up to $t=6$ the treated group has the smaller hazard.' : `${c[1] > LAST - 0.02 ? `From $t=${num(c[0], 1)}$ on` : `From $t=${num(c[0], 1)}$ to $t=${num(c[1], 1)}$`} the treated group has the larger hazard.`}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  hazard: [
    {
      goal: 'Make the chance to survive one more unit of time the same at every age.',
      check: (s) => s.k === 1 || (s.k < 1 ? 'the hazard falls, so the old have the better chance.' : 'the hazard rises, so the young have the better chance.'),
      why: 'For $k=1$ the hazard is constant, and $S(t)=e^{-t/\\lambda}$. Such a thing does not age. Radioactive atoms are like this.',
      hint: 'The hazard must be constant.',
    },
    {
      goal: 'Make the hazard rise with the time, and let at least $80\\%$ be alive at $t=1$.',
      check: (s) => (s.k <= 1 ? 'the hazard does not rise.' : alive(s, 1) >= 0.8 || `$${num(100 * alive(s, 1), 1)}\\%$ are alive at $t=1$.`),
      why: 'With a large $k$ hardly anybody dies early, and then nearly all die in a short time. Machines that wear out are like this.',
      hint: 'Make $k$ and $\\lambda$ large.',
    },
    {
      goal: 'Let more than $40\\%$ be alive at the time $t=\\lambda$.',
      impossible: true,
      check: (s) => `$${num(100 * alive(s, s.l), 1)}\\%$ are alive.`,
      why: 'At $t=\\lambda$ the exponent is $1^k=1$ for every $k$. So the share is always $\\tfrac1e\\approx36.8\\%$.',
    },
  ],
  steps: [
    {
      goal: 'Make the yellow curve end above $0$.',
      check: (s) => kaplanMeier(leaving(s))[8] > 0 || 'it ends at $0$.',
      why: 'If the last person leaves, we do not know when this person dies. So the estimate stays where it is, and one can say nothing about later times.',
      hint: 'Which event brings the curve down to $0$?',
    },
    {
      goal: 'Bring the yellow curve to at least $0.7$ after the time $4$.',
      check: (s) => kaplanMeier(leaving(s))[4] >= 0.7 - 1e-9 || `it is at $${num(kaplanMeier(leaving(s))[4], 3)}$.`,
      why: 'Two of the first four persons must leave, but not $1$ and $2$, and not $1$ and $3$. A death counts more if fewer people are left.',
      hint: 'Both persons must leave before the time $5$.',
    },
    {
      goal: 'Bring the yellow curve below the blue one at some time.',
      impossible: true,
      check: () => 'it is nowhere below.',
      why: 'If a person leaves instead of dying, one factor $1-\\tfrac1n$ is missing in the product. The other factors stay. So the product can only grow.',
    },
  ],
  cox: [
    {
      goal: 'Find the $\\beta$ with the largest likelihood.',
      check: (s) => logLik(s.b, s.e) > logLik(top(s.e), s.e) - 0.012 || (s.b < top(s.e) ? 'the curve still rises to the right.' : 'the curve still rises to the left.'),
      why: 'This $\\beta$ is the estimate. The persons of the yellow group have about $e^\\beta$ times the hazard of the others.',
      hint: 'Move $\\beta$ until the point is at the top.',
    },
    {
      goal: 'Find another $\\beta$ that explains the data as well as $\\beta=0$, up to $0.1$.',
      check: (s) => (Math.abs(s.b) < 0.3 ? 'this is too close to $0$.' : Math.abs(logLik(s.b, s.e) - logLik(0, s.e)) <= 0.1 || `the values are $${logLik(s.b, s.e).toFixed(2)}$ and $${logLik(0, s.e).toFixed(2)}$.`),
      why: 'All values in between are at least as good. With ten persons the data say little: “no effect” and a large effect are both possible.',
      hint: 'Look on the other side of the top.',
    },
    {
      goal: 'Move the top of the curve with the clock $m$.',
      impossible: true,
      check: () => 'the curve stays the same.',
      why: 'The likelihood uses only the order of the times. A clock that runs faster or slower does not change who dies first.',
    },
  ],
  mix: [
    {
      goal: 'Give the treated group the larger hazard at some time up to $6$.',
      check: (s) => crossing(s) !== null || 'its hazard is smaller all the time.',
      why: 'Without treatment the frail persons die early, and the robust ones remain. With treatment more frail persons are still alive, and they have a high hazard. When they are dead, too, the order changes back. The treatment helps every person all the time.',
      hint: 'Take many frail persons with a high hazard.',
    },
    {
      goal: 'Make the hazard of the treated group half of the other one at all times.',
      check: (s) => s.f === 0 || 'the quotient changes with the time.',
      why: 'If all persons are alike, the group has the hazard of each person. As soon as they differ, the groups change with the time.',
      hint: 'When are all persons alike?',
    },
    {
      goal: 'Let fewer persons be alive in the treated group at some time.',
      impossible: true,
      check: () => 'more of the treated are alive at each time $t\\gt0$.',
      why: 'The treatment halves the hazard of every person. So for each person the chance to be alive is larger at each time, and also for the whole group.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
const range = (/** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => i / n);
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode], w, h, measure), { curve, strokes, px } = fig;
  const wide = (/** @type {string} */ c) => `stroke:var(--${c});stroke-width:2.5`;
  /** Separate lines and round spots in chart k. @param {string} id @param {number} k @param {[V, V][]} pairs @param {string} css */
  const bars = (id, k, pairs, css) => strokes.push({ id, chart: k, css, d: pairs.map(([a, b]) => { const p = px(k, a), q = px(k, b); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  /** @param {string} id @param {number} k @param {V[]} at @param {string} color @param {number} size */
  const dots = (id, k, at, color, size) => strokes.push({ id, chart: k, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(k, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}l0.1,0`; }).join('') });
  /** The part of a graph below the upper edge. @param {string} id @param {number} k @param {(t: number) => number} fn @param {number} last @param {number} high @param {string} css */
  const graph = (id, k, fn, last, high, css) => curve(id, k, range(400).map((u) => /** @type {V} */ ([last * u, fn(last * u)])).filter((z) => z[1] <= high), css, false);
  if (mode === 'hazard') {
    graph('hazard', 0, (t) => hazard(s, t), 5, 4, wide('pink')); graph('alive', 1, (t) => alive(s, t), 5, 2, wide('yellow'));
    bars('scale', 1, [[[s.l, 0], [s.l, 1.05]]], 'stroke:var(--mute);stroke-width:1.5;stroke-dasharray:5 4'); dots('at', 1, [[s.l, alive(s, s.l)]], 'yellow', 9);
  } else if (mode === 'steps') {
    const L = leaving(s), all = Array.from({ length: PERSONS }, (_, n) => n + 1), step = (/** @type {number[]} */ v) => v.flatMap((y, t) => /** @type {V[]} */ ([[t, y], [t === PERSONS ? 9 : t + 1, y]]));
    bars('lives', 0, all.map((n) => [[0, n], [n, n]]), 'stroke:var(--mute);stroke-width:2.5'); dots('deaths', 0, all.filter((n) => !L.includes(n)).map((n) => [n, n]), 'yellow', 9);
    bars('leavers', 0, L.map((n) => [[n, n - 0.4], [n, n + 0.4]]), 'stroke:var(--pink);stroke-width:3');
    curve('nobody', 1, step(kaplanMeier([])), 'stroke:var(--blue);stroke-width:4.5', false); const v = kaplanMeier(L); curve('estimate', 1, step(v), 'stroke:var(--yellow);stroke-width:2.2', false);
    bars('left', 1, L.map((n) => [[n, Math.max(0, v[n] - 0.05)], [n, Math.min(1.05, v[n] + 0.05)]]), 'stroke:var(--pink);stroke-width:3');
  } else if (mode === 'cox') {
    const at = (/** @type {typeof TEN[number]} */ p) => 10 * (p.t / 10) ** s.e;
    for (const [x, c] of /** @type {[number, string][]} */ ([[1, 'yellow'], [0, 'blue']])) { const P = TEN.filter((p) => p.x === x); bars(`lives${x}`, 0, P.map((p) => [[0, p.t], [at(p), p.t]]), `stroke:var(--${c});stroke-width:2.5`); dots(`deaths${x}`, 0, P.filter((p) => p.died).map((p) => [at(p), p.t]), c, 9); }
    bars('leavers', 0, TEN.filter((p) => !p.died).map((p) => [[at(p), p.t - 0.45], [at(p), p.t + 0.45]]), 'stroke:var(--pink);stroke-width:3');
    curve('lik', 1, range(100).map((u) => /** @type {V} */ ([-2 + 5 * u, logLik(-2 + 5 * u, s.e)])), wide('green'), false); dots('beta', 1, [[s.b, logLik(s.b, s.e)]], 'yellow', 11);
  } else {
    for (const [k, key, high] of /** @type {[number, 'hazard' | 'alive', number][]} */ ([[0, 'hazard', 4.2], [1, 'alive', 1.05]])) { graph(`plain${k}`, k, (t) => group(s, t, false)[key], LAST, high, wide('blue')); graph(`treated${k}`, k, (t) => group(s, t, true)[key], LAST, high, wide('yellow')); }
  }
  return fig.finish();
}
