// ABOUTME: The charts of the page on statistical decision theory as data: four modes (coin, rules, shrink, stop), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (risk-charts.mjs) uses the same call. Unit tests:
// scripts/test-risk-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'coin' | 'rules' | 'shrink' | 'stop'} Mode */
/**
 * @typedef {object} State
 * @property {number} n  coin: the number of tosses
 * @property {number} a  coin: the number of added heads, and of added tails
 * @property {number} w  rules: the prior probability of state 1
 * @property {number} q  rules: the probability that the signal is right
 * @property {number} d  shrink: the dimension
 * @property {number} c  shrink: how strongly the estimate is pulled to 0
 * @property {number} u  stop: the upper bound
 * @property {number} l  stop: the lower bound, without its sign
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The mean squared error of (X + a)/(n + 2a) for n tosses with the probability p. @param {number} n @param {number} a @param {number} p */
export const coinRisk = (n, a, p) => (n * p * (1 - p) + a * a * (1 - 2 * p) ** 2) / (n + 2 * a) ** 2;

/** The risks in state 1 and in state 2 of the four rules: always say 1, always say 2, follow the signal, say the opposite. @param {State} s @returns {{ id: string, name: string, at: V }[]} */
export const rules = ({ q }) => [{ id: 'A', name: 'A', at: [0, 1] }, { id: 'B', name: 'B', at: [1, 0] }, { id: 'F', name: 'F', at: [1 - q, 1 - q] }, { id: 'O', name: 'O', at: [q, q] }];
/** The mean risk of each rule under the prior. @param {State} s */
export const meanRisks = (s) => rules(s).map(({ at }) => s.w * at[0] + (1 - s.w) * at[1]);
/** The names of the rules with the smallest mean risk. @param {State} s */
export function best(s) { const m = meanRisks(s), low = Math.min(...m); return { low, names: rules(s).filter((_, i) => m[i] < low + 1e-9).map((r) => r.name) }; }

/** The mean of 1/|X|² for a normal vector X in dimension d ≥ 3 with the mean θ and the covariance matrix 1, by the mixture over Poisson numbers. @param {number} d @param {number} theta */
export function inverseSquare(d, theta) { const m = (theta * theta) / 2; let p = Math.exp(-m), sum = 0; for (let k = 0; k < 160; k++) { sum += p / (d - 2 + 2 * k); p *= m / (k + 1); } return sum; }
/** The risk of (1 − c/|X|²)X. @param {number} d @param {number} c @param {number} theta */
export const shrinkRisk = (d, c, theta) => d + (c * c - 2 * c * (d - 2)) * inverseSquare(d, theta);

/** The coin of the figure `stop` lands on heads with the probability HIGH or 1 − HIGH. */
export const HIGH = 0.6;
/** The two error probabilities and the mean numbers of tosses, by the gambler's ruin. `low` is the error if heads are rare. @param {State} s */
export function test2({ u, l }) {
  const up = (/** @type {number} */ r) => (1 - r ** l) / (1 - r ** (u + l)), r = HIGH / (1 - HIGH), low = up(r), high = 1 - up(1 / r), drift = 2 * HIGH - 1;
  return { low, high, nLow: ((1 - low) * l - low * u) / drift, nHigh: ((1 - high) * u - high * l) / drift };
}
/** A fixed run of the coin: heads minus tails after each toss, until a bound is met. @param {State} s @param {number} seed @param {number} p @param {number} most */
export function run({ u, l }, seed, p, most) { let x = seed, y = 0; const out = [0]; while (out.length <= most && y < u && y > -l) { x = (x * 16807) % 2147483647; y += x / 2147483647 < p ? 1 : -1; out.push(y); } return out; }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

const TOSSES = 60;
/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  coin: [{ x: [0, 1], y: [0, 0.55], title: 'risk times n, for each p', every: { x: 0.25, y: 0.25 } }],
  rules: [{ x: [0, 1.15], y: [0, 1.15], square: true, title: 'risk in state 1, risk in state 2 (up)', every: { x: 0.5, y: 0.5 } }],
  shrink: [{ x: [0, 8], y: [0, 14], title: 'risk, for each distance of the mean from 0', every: { x: 2, y: 2 } }],
  stop: [{ x: [0, TOSSES], y: [-13, 13], title: 'heads minus tails', every: { x: 10, y: 4 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'rules' ? [420, 340] : [640, 300]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { coin: [], rules: ['A', 'B', 'F', 'O'].map((id) => ({ id, chart: 0, bare: true })), shrink: [], stop: [] };
/** @typedef {{ key: 'n' | 'a' | 'w' | 'q' | 'd' | 'c' | 'u' | 'l', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  coin: [{ key: 'n', label: 'tosses $n$', min: 1, max: 25, step: 1, digits: 0 }, { key: 'a', label: 'added $k$', min: 0, max: 4, step: 0.5, digits: 1 }],
  rules: [{ key: 'w', label: 'prior $\\pi$', min: 0.05, max: 0.95, step: 0.05, digits: 2 }, { key: 'q', label: 'signal $q$', min: 0.55, max: 0.95, step: 0.05, digits: 2 }],
  shrink: [{ key: 'd', label: 'dimension $d$', min: 3, max: 10, step: 1, digits: 0 }, { key: 'c', label: '$c$', min: 0, max: 20, step: 1, digits: 0 }],
  stop: [{ key: 'u', label: 'upper $a$', min: 1, max: 12, step: 1, digits: 0 }, { key: 'l', label: 'lower $b$', min: 1, max: 12, step: 1, digits: 0 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ n: 16, a: 1, w: 0.9, q: 0.7, d: 5, c: 1, u: 4, l: 4 });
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
const pct = (/** @type {number} */ x) => `${(100 * x).toFixed(1)}\\%`;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'coin') { const side = coinRisk(s.n, s.a, 0), mid = coinRisk(s.n, s.a, 0.5); return `The risk of the yellow rule is $${side.toFixed(4)}$ at $p=0$ and $${mid.toFixed(4)}$ at $p=\\tfrac12$. For the blue rule it is $0$ and $${(1 / (4 * s.n)).toFixed(4)}$.`; }
  if (mode === 'rules') { const { low, names } = best(s); return names.length === 1 ? `The best rule for this prior is ${names[0]}. Its mean risk is $${num(low)}$.` : `For this prior ${names.join(' and ')} are equally good. The mean risk is $${num(low)}$.`; }
  if (mode === 'shrink') return `The risk of the yellow rule is $${num(shrinkRisk(s.d, s.c, 0))}$ at the distance $0$ and $${num(shrinkRisk(s.d, s.c, 4))}$ at the distance $4$. For the blue rule it is always $${s.d}$.`;
  const t = test2(s); return `Wrong if heads are rare: $${pct(t.low)}$, after $${num(t.nLow, 1)}$ tosses on average. Wrong if heads are frequent: $${pct(t.high)}$, after $${num(t.nHigh, 1)}$ tosses.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  coin: [
    {
      goal: 'Choose $n$ and $k$ so that the risk of the yellow rule is the same for every $p$.',
      check: (s) => Math.abs(4 * s.a * s.a - s.n) < 1e-9 || (4 * s.a * s.a < s.n ? 'the risk is larger in the middle.' : 'the risk is larger at the ends.'),
      why: 'This happens for $k=\\tfrac12\\sqrt n$. Then the terms with $p$ in the formula cancel.',
      hint: 'Keep $n=16$ and move $k$.',
    },
    {
      goal: 'At $p=\\tfrac12$, get at most half of the risk of the blue rule.',
      check: (s) => 2 * coinRisk(s.n, s.a, 0.5) <= 1 / (4 * s.n) || `it is $${num(100 * 4 * s.n * coinRisk(s.n, s.a, 0.5), 0)}\\%$ of it.`,
      why: 'Added tosses pull the estimate to $\\tfrac12$. This helps if $p$ is close to $\\tfrac12$, and it hurts if $p$ is close to $0$ or $1$.',
      hint: 'Take few tosses and a large $k$.',
    },
    {
      goal: 'Make the risk of the yellow rule smaller than that of the blue rule for every $p$.',
      impossible: true,
      check: () => 'at $p=0$ it is not smaller.',
      why: 'At $p=0$ all tosses are tails, and the blue rule says $0$. Its risk there is $0$, and no risk is smaller than that.',
    },
  ],
  rules: [
    {
      goal: 'Choose $\\pi$ and $q$ so that F is the only best rule.',
      check: (s) => { const { names } = best(s); return (names.length === 1 && names[0] === 'F') || (names.includes('F') ? 'F is among the best, but not alone.' : `the best rule is ${names[0]}.`); },
      why: 'You follow the signal if it is more reliable than your prior knowledge: $q\\gt\\pi$ and $q\\gt1-\\pi$.',
      hint: 'Make the signal better or the prior less sure.',
    },
    {
      goal: 'Find a case in which two rules are equally good and have the mean risk $0.1$ or less.',
      check: (s) => { const { low, names } = best(s); return names.length < 2 ? 'one rule is better than all others.' : low < 0.1 + 1e-9 || `the mean risk is $${num(low)}$.`; },
      why: 'Then the line lies along an edge of the region. All points of the edge are equally good. This happens for $q=\\pi$ or $q=1-\\pi$.',
      hint: 'Take $q$ equal to $\\pi$.',
    },
    {
      goal: 'Choose $\\pi$ and $q$ so that O is a best rule.',
      impossible: true,
      check: (s) => `the mean risk of O is $${num(meanRisks(s)[3])}$, and $${num(best(s).low)}$ is possible.`,
      why: 'Rule O has the risk $q$ in both states, and F has $1-q$. Here $q\\gt\\tfrac12$. So F is better than O in each state, and also for every prior.',
    },
  ],
  shrink: [
    {
      goal: 'Get the risk $2$ at the distance $0$.',
      check: (s) => s.c === s.d - 2 || `it is $${num(shrinkRisk(s.d, s.c, 0))}$.`,
      why: 'For $c=d-2$ the risk at $0$ is $d-(d-2)=2$, in every dimension. This is also the best $c$ for all other distances.',
      hint: 'Fix $d$ and move $c$.',
    },
    {
      goal: 'Make the risk of the yellow rule larger than that of the blue rule at every distance.',
      check: (s) => s.c > 2 * (s.d - 2) || (s.c === 0 || s.c === 2 * (s.d - 2) ? 'both risks are the same.' : 'it is smaller.'),
      why: 'For $c\\gt2(d-2)$ the number $c^2-2c(d-2)$ is positive. Then the estimate is pulled too strongly.',
      hint: 'Take a small dimension and a large $c$.',
    },
    {
      goal: 'Get a risk below $2$ at some distance.',
      impossible: true,
      check: (s) => `the smallest risk is $${num(s.c < 2 * (s.d - 2) ? shrinkRisk(s.d, s.c, 0) : s.d)}$.`,
      why: 'The smallest value of $c^2-2c(d-2)$ is $-(d-2)^2$, and the mean of $\\tfrac1{|X|^2}$ is at most $\\tfrac1{d-2}$. So the risk is at least $d-(d-2)=2$.',
    },
  ],
  stop: [
    {
      goal: 'Make both error probabilities at most $5\\%$.',
      check: (s) => { const t = test2(s); return (t.low <= 0.05 && t.high <= 0.05) || `they are $${pct(t.low)}$ and $${pct(t.high)}$.`; },
      why: 'With $a=b=8$ both are $3.8\\%$, after $37$ tosses on average. A test with a fixed number of tosses needs $67$ for $5\\%$.',
      hint: 'Move both bounds away from $0$.',
    },
    {
      goal: 'If heads are rare, be wrong with at most $1\\%$ and need at most $20$ tosses on average.',
      check: (s) => { const t = test2(s); return t.low > 0.01 ? `the error probability is $${pct(t.low)}$.` : t.nLow <= 20 || `it takes $${num(t.nLow, 1)}$ tosses.`; },
      why: 'A high upper bound makes this error rare. A low lower bound ends the test soon if heads are rare. The price is the other error.',
      hint: 'The two bounds need not be equal.',
    },
    {
      goal: 'Make both error probabilities at most $5\\%$, with at most $30$ tosses on average in both cases.',
      impossible: true,
      check: (s) => { const t = test2(s); return t.low > 0.05 || t.high > 0.05 ? `the errors are $${pct(t.low)}$ and $${pct(t.high)}$.` : `the test takes $${num(Math.max(t.nLow, t.nHigh), 1)}$ tosses.`; },
      why: 'No test can do this. Abraham Wald showed that errors of $5\\%$ need at least $32.7$ tosses on average here.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
const range = (/** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => i / n);
/** Starts of the four fixed runs. */
const SEEDS = [48514, 40595, 8919, 72271];
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode].map((c) => ({ ...c, title: c.title })), w, h, measure), { curve, mark, strokes, px } = fig;
  const DASH = ';stroke-dasharray:5 4';
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const spots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  /** Many separate lines as one stroke. @param {string} id @param {[V, V][]} pairs @param {string} css */
  const lines = (id, pairs, css) => strokes.push({ id, chart: 0, css, d: pairs.map(([a, b]) => { const p = px(0, a), q = px(0, b); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  /** Closed polygons as one stroke. @param {string} id @param {V[][]} all @param {string} css */
  const loops = (id, all, css) => strokes.push({ id, chart: 0, css, d: all.filter((zs) => zs.length > 2).map((zs) => `${zs.map((z, i) => { const p = px(0, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')}Z`).join('') });
  /** @type {{ id: string, text: string, at: V }[]} */
  const said = [];
  const wide = (/** @type {string} */ c) => `stroke:var(--${c});stroke-width:2.5`;
  if (mode === 'coin') {
    curve('plain', 0, range(80).map((p) => /** @type {V} */ ([p, s.n * coinRisk(s.n, 0, p)])), wide('blue'), false);
    curve('added', 0, range(80).map((p) => /** @type {V} */ ([p, s.n * coinRisk(s.n, s.a, p)])), wide('yellow'), false);
  } else if (mode === 'rules') {
    const R = rules(s), { low } = best(s), m = s.w, z = /** @type {V[]} */ ([]);
    loops('region', [[R[0].at, R[2].at, R[1].at, R[3].at]], 'stroke:var(--blue);stroke-width:2;fill:color-mix(in srgb, var(--blue) 20%, transparent)');
    // The line of all points with the smallest mean risk, inside of the frame.
    for (const x of [0, 1.15]) { const y = (low - m * x) / (1 - m); if (y >= 0 && y <= 1.15) z.push([x, y]); }
    for (const y of [0, 1.15]) { const x = (low - (1 - m) * y) / m; if (x > 1e-9 && x < 1.15 - 1e-9) z.push([x, y]); }
    curve('line', 0, z, 'stroke:var(--pink);stroke-width:2.5', false);
    spots('dots', R.map((r) => r.at), 'yellow', 9);
    said.push(...R.map(({ id, name, at }) => ({ id, text: name, at })));
  } else if (mode === 'shrink') {
    curve('plain', 0, [[0, s.d], [8, s.d]], wide('blue'), false);
    const top = 14, zs = range(160).map((u) => /** @type {V} */ ([8 * u, shrinkRisk(s.d, s.c, 8 * u)])), first = zs.findIndex((z) => z[1] <= top);
    if (first > 0) { const [a, b] = [zs[first - 1], zs[first]], t = (a[1] - top) / (a[1] - b[1]); zs.splice(0, first, [a[0] + t * (b[0] - a[0]), top]); }
    curve('pulled', 0, first < 0 ? [] : zs, wide('yellow'), false);
  } else {
    lines('bounds', [[[0, s.u], [TOSSES, s.u]], [[0, -s.l], [TOSSES, -s.l]]], 'stroke:var(--pink);stroke-width:2.5'); lines('zero', [[[0, 0], [TOSSES, 0]]], 'stroke:var(--line);stroke-width:1');
    const ends = /** @type {V[]} */ ([]);
    [[SEEDS[0], HIGH, 'green'], [SEEDS[1], HIGH, 'green'], [SEEDS[2], 1 - HIGH, 'blue'], [SEEDS[3], 1 - HIGH, 'blue']].forEach(([seed, p, c], i) => { const ys = run(s, Number(seed), Number(p), TOSSES); curve(`run${i}`, 0, ys.map((y, k) => /** @type {V} */ ([k, y])), `stroke:var(--${c});stroke-width:2`, false); ends.push([ys.length - 1, ys[ys.length - 1]]); });
    spots('ends', ends, 'yellow', 7);
  }
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t) => /** @type {[number, number]} */ ([8 * t.length, 17]));
  // The name of a rule stands beside its point, on the side with the most room between the lines.
  if (said.length) {
    const near = strokes.filter((x) => x.id !== 'dots').flatMap((x) => { const ps = [...x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]), all = x.id === 'region' ? [...ps, ps[0]] : ps; return all.slice(1).flatMap((p, i) => range(60).map((t) => [all[i][0] + (p[0] - all[i][0]) * t, all[i][1] + (p[1] - all[i][1]) * t])); });
    const spotsAt = said.map(({ at }) => px(0, at)), done = /** @type {{ x: number, y: number, w: number, h: number }[]} */ ([]), c = out.charts[0].plot;
    for (const { id, text, at } of said) {
      const [a, b] = size(text, 14), [x0, y0] = px(0, at); let most = -Infinity, cx = 0, cy = 0;
      for (const far of [15, 20, 26]) for (let k = 0; k < 16; k++) {
        const x = x0 + far * Math.cos((k * Math.PI) / 8), y = y0 + far * Math.sin((k * Math.PI) / 8); let room = Math.min(x - a / 2 - c.x, c.x + c.w - x - a / 2, y - b / 2 - c.y, c.y + c.h - y - b / 2);
        for (const p of near) room = Math.min(room, Math.max(Math.abs(p[0] - x) - a / 2, Math.abs(p[1] - y) - b / 2 + 2));
        for (const p of spotsAt) room = Math.min(room, Math.max(Math.abs(p[0] - x) - a / 2, Math.abs(p[1] - y) - b / 2 + 2) - 5);
        for (const o of done) room = Math.min(room, Math.max(Math.abs(x - o.x - o.w / 2) - (a + o.w) / 2, Math.abs(y - o.y - o.h / 2) - (b + o.h) / 2));
        const score = Math.min(room, 4) - far / 20; if (score > most) { most = score; cx = x; cy = y; }
      }
      const box = { x: cx - a / 2, y: cy - b / 2, w: a, h: b }; done.push(box); out.labels.push({ id, text, color: 'ink', cx, cy, box, ok: true });
    }
  }
  return out;
}
